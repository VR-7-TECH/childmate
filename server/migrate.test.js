'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const base = fs.existsSync(path.join(__dirname,'schema.sql')) ? __dirname : path.resolve(__dirname,'../../server')
const {PGlite} = require(path.join(base,'node_modules','@electric-sql','pglite'))
const schema = fs.readFileSync(path.join(base,'schema.sql'),'utf8')
const migrate = require('./migrate')
const tag = 'test-service-neon'
const pool = (db,intercept=()=>{}) => ({
 async connect(){return {
  async query(sql,params) {
   intercept(sql)
   return sql.startsWith('CREATE TABLE IF NOT EXISTS settings') ? db.exec(sql) : db.query(sql,params)
  },release(){}
 }}
})
const read = async (db,sql) => (await db.query(sql)).rows
const seed = `
INSERT INTO settings VALUES ('push','{"public":"sample"}');
INSERT INTO accounts VALUES ('a','Office','testoffice','admin','hash',null,null,true),('b','Guardian','guardian','parent',null,'unique','2027-01-02 05:00:00.001555+05:30',true);
INSERT INTO sessions VALUES ('sessionhash','a','2026-11-01 15:00:00.992331-06',now());
INSERT INTO students VALUES ('c','బాలుడు','Nursery',true);
INSERT INTO guardians VALUES ('b','c');
INSERT INTO leads VALUES ('d','Parent','1111111111','LKG','Test','2026-09-01','New','','',now());
INSERT INTO attendance VALUES ('c','2026-09-02','Present');
INSERT INTO fees VALUES ('fee','c','2026-08-31','Payment',101,'note',now());
INSERT INTO messages VALUES ('m','c','Hello "world" 😁','a',now());
INSERT INTO notices VALUES ('n','An event','Body','Nursery','2026-09-02',now());
INSERT INTO visits(created) SELECT now() FROM generate_series(1,510);
DELETE FROM visits WHERE id>500;
SELECT setval('visits_id_seq',9007199254740992);
INSERT INTO visits DEFAULT VALUES;
INSERT INTO audit (actor,action,target) VALUES ('a','update','c');
SELECT setval('audit_id_seq',130,false);
INSERT INTO retries VALUES ('a','request',now());
INSERT INTO subscriptions VALUES ('sub','a','{"type":"fake","key":"test"}');
UPDATE alert_state SET value='{"optedIn":false,"at":123}';
`
test('PostgreSQL handoff', {timeout:90000}, async t=>{
 const a=new PGlite('memory://'), b=new PGlite('memory://')
 const source=pool(a),target=pool(b)
 const transfer=overrides=>migrate({schema,tag,source,target,...overrides})
 const empty=async()=>assert.deepEqual(await read(b,"SELECT to_regclass('public.settings')::text AS s"),[{s:null}])
 try {
  await a.exec(schema+seed)
  await t.test('a cold connection can recover, permanent errors fail immediately',async()=>{
   let attempts=0
   const sleepy={async connect(){
    if(++attempts===1)throw Object.assign(Error('temporary'),{code:'57P03'})
    return target.connect()
   }}
   await assert.rejects(transfer({source:null,target:sleepy}),/source check/)
   assert.equal(attempts,2)
   let rejected=0
   const denied={async connect(){rejected++;throw Object.assign(Error('private'),{code:'28P01'})}}
   await assert.rejects(transfer({source:null,target:denied}),/destination check/)
   assert.equal(rejected,1)
   await empty()
  })
  await t.test('empty destination fails closed when source is missing',async()=>{
   await assert.rejects(transfer({source:null}),/source check/)
   await empty()
  })
  await t.test('existing destination is never touched',async()=>{
   await b.exec('CREATE TABLE other(n integer); INSERT INTO other VALUES(1)')
   await assert.rejects(transfer(),/destination check/)
   assert.deepEqual(await read(b,'SELECT n FROM other'),[{n:1}])
   await b.exec('DROP TABLE other')
  })
  await t.test('host extension members are ignored but custom views and sequences block migration',async()=>{
   await b.exec('CREATE VIEW cm_ext_stats AS SELECT 1 AS x')
   await assert.rejects(transfer(),/destination check/)
   await b.exec('ALTER EXTENSION plpgsql ADD VIEW cm_ext_stats; CREATE SEQUENCE local_sequence')
   await assert.rejects(transfer(),/destination check/)
   await b.exec('DROP SEQUENCE local_sequence')
   await a.exec('CREATE VIEW cm_ext_stats AS SELECT 1 AS x; ALTER EXTENSION plpgsql ADD VIEW cm_ext_stats')
   await assert.rejects(transfer({source:null}),/source check/)
  })
  await t.test('unknown source columns or tables fail before handoff',async()=>{
   await a.exec('ALTER TABLE students ADD COLUMN another text')
   await assert.rejects(transfer(),/schema/)
   await empty()
   await a.exec('ALTER TABLE students DROP COLUMN another; CREATE TABLE extra (val integer)')
   await assert.rejects(transfer(),/source check/)
   await a.exec('DROP TABLE extra')
  })
  await t.test('transaction rollback on copy failure hides context and preserves writes',async()=>{
   let locked=false
   const checkedSource=pool(a,sql=>{if(sql.startsWith('LOCK TABLE ') && sql.endsWith('IN EXCLUSIVE MODE')) locked=true})
   const broken=pool(b,sql=>{if(sql.startsWith('INSERT INTO subscriptions')) throw Error('private contents here')})
   await assert.rejects(transfer({source:checkedSource,target:broken}),e=>e.message.includes('copy subscriptions')&&!e.message.includes('private contents'))
   assert.ok(locked)
   await empty()
   await a.query("UPDATE students SET name='చిన్నారి' WHERE id='c'")
  })
  await t.test('failed destination commit keeps source data and rejects stale writes',async()=>{
   const broken=pool(b,sql=>{if(sql==='COMMIT') throw Error('disconnect')})
   await assert.rejects(transfer({target:broken}),/destination commit/)
   await empty()
   assert.equal((await read(a,'SELECT name FROM students'))[0].name,'చిన్నారి')
   await assert.rejects(a.query("INSERT INTO students VALUES ('x','Invalid','UKG',true)"),e=>e.code==='55000')
   await assert.rejects(transfer({tag:'another-target'}),/source check/)
  })
  await t.test('same-pair retry completes with all tables, native precision, PKs, relationships and sequences',async()=>{
   assert.equal(await transfer(),'complete')
   const list=await read(a,"SELECT tablename AS name FROM pg_tables WHERE schemaname='public' AND tablename!='childmate_transfer_v1'")
   assert.equal(list.length,15)
   for(const {name} of list){
    const sql='SELECT to_jsonb(x)::text AS j FROM '+name+' x ORDER BY 1'
    assert.deepEqual(await read(a,sql),await read(b,sql),name)
   }
   assert.equal((await read(b,'INSERT INTO visits DEFAULT VALUES RETURNING id::text AS id'))[0].id,'9007199254740994')
   assert.equal((await read(b,"INSERT INTO audit(actor,action) VALUES ('a','test') RETURNING id::text AS id"))[0].id,'130')
   await assert.rejects(b.query("INSERT INTO guardians VALUES ('b','missing')"),e=>e.code==='23503')
  })
  await t.test('restart is independent of source, never recopies or changes destination',async()=>{
   await b.query("UPDATE students SET name='Revised' WHERE id='c'")
   await b.exec(schema)
   assert.equal(await transfer({source:null}),'already complete')
   await assert.rejects(transfer({tag:'different-new-tag'}),/destination check/)
   assert.equal((await read(b,'SELECT name FROM students'))[0].name,'Revised')
  })
 } finally {await a.close();await b.close()}
})
