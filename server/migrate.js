'use strict'
// One dedicated, empty destination DB. Call before schema bootstrap and HTTP listen.
// Pools remain owned by the caller. No credentials or record contents are logged.
const tables = ['settings','accounts','sessions','students','guardians','leads','attendance',
  'fees','messages','notices','visits','audit','retries','subscriptions','alert_state']
const marker = 'childmate_transfer_v1'
const sequences = ['visits_id_seq','audit_id_seq']
const expected = [...tables,...sequences]
const ordered = expected.slice().sort().join(',')
const check = ok => { if (!ok) throw Error('Precondition failed') }
const rows = async (db,sql,args=[]) => (await db.query(sql,args)).rows
async function begin(db) {
  await db.query('BEGIN')
  await db.query("SET LOCAL search_path = public")
  await db.query("SET LOCAL lock_timeout = '12s'")
  await db.query("SET LOCAL TIME ZONE 'UTC'")
  await db.query("SET LOCAL row_security = off")
}
async function inspect(db,tag,mode) {
  // Hosting providers may install extension-owned views in public. Ignore only
  // catalog-confirmed extension members with names outside the app schema.
  const relations=await rows(db,`SELECT c.relname,c.relkind,EXISTS (
    SELECT 1 FROM pg_catalog.pg_depend d WHERE d.classid='pg_class'::regclass
     AND d.objid=c.oid AND d.objsubid=0 AND d.deptype='e'
     AND d.refclassid='pg_extension'::regclass) AS extension_owned
    FROM pg_catalog.pg_class c WHERE c.relnamespace='public'::regnamespace
      AND c.relkind IN ('r','p','f','v','m','S')`)
  const names=[]
  for(const {relname,relkind,extension_owned} of relations){
    if(extension_owned){ check(relname!==marker && !expected.includes(relname)); continue }
    check(relkind===(sequences.includes(relname)?'S':'r'))
    names.push(relname)
  }
  if (names.includes(marker)) {
    const proof=await rows(db,'SELECT tag,kind FROM '+marker)
    check(proof.length===1 && proof[0].tag===tag && proof[0].kind===mode)
    check(names.filter(x=>x!==marker).sort().join(',')===ordered)
    return true
  }
  check(names.sort().join(',')===(mode==='frozen'?ordered:''))
  return false
}
async function mark(db,tag,mode) {
  await db.query('CREATE TABLE '+marker+' (tag text PRIMARY KEY,kind text NOT NULL)')
  await db.query('INSERT INTO '+marker+' VALUES($1,$2)',[tag,mode])
}
async function signature(db) {
  const cols=await rows(db,`SELECT c.relname AS t, a.attname AS n, format_type(a.atttypid,a.atttypmod) AS typ, a.attnotnull AS nn
      FROM pg_catalog.pg_class c JOIN pg_catalog.pg_attribute a ON a.attrelid=c.oid
      WHERE c.relnamespace='public'::regnamespace AND c.relname=ANY($1::text[]) AND a.attnum>0 AND NOT a.attisdropped
      ORDER BY c.relname COLLATE "C",a.attnum`,[tables])
  return JSON.stringify(cols)
}
async function copy(src,dst,t) {
  // Whitelisted identifiers only. Text JSON preserves microseconds and bigint values.
  await src.query('DECLARE cm_read NO SCROLL CURSOR FOR SELECT to_jsonb(r)::text AS j FROM '+t+' r')
  let count=0
  for (;;) {
    const page=(await rows(src,'FETCH FORWARD 250 FROM cm_read')).map(x=>x.j)
    if (!page.length) break
    const stored=await rows(dst,'INSERT INTO '+t+' SELECT * FROM jsonb_populate_recordset(NULL::'+t+', $1::jsonb) RETURNING to_jsonb('+t+')::text AS j',['['+page.join(',')+']'])
    const saved=stored.map(x=>x.j).sort()
    check(saved.length===page.length && page.sort().every((x,i)=>x===saved[i]))
    count+=page.length
  }
  await src.query('CLOSE cm_read')
  check((await rows(dst,'SELECT count(*)::text AS n FROM '+t))[0].n===String(count))
  if (t==='visits'||t==='audit') {
    const seq=t+'_id_seq'
    const read='SELECT last_value::text AS v,is_called AS used FROM '+seq
    const [s]=await rows(src,read)
    await dst.query('SELECT setval($1::regclass,$2::bigint,$3::boolean)',[seq,s.v,s.used])
    const [d]=await rows(dst,read)
    check(d.v===s.v && d.used===s.used)
  }
}
async function freeze(db,tag) {
  // Stale instances must never resume writing when transaction locks are released.
  await db.query(`CREATE FUNCTION public.childmate_transfer_locked() RETURNS trigger
    LANGUAGE plpgsql SET search_path TO pg_catalog AS $$
      BEGIN RAISE EXCEPTION 'Storage moved' USING ERRCODE='55000'; END $$`)
  for (const t of tables) await db.query('CREATE TRIGGER cm_moved BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE ON '+t+' FOR EACH STATEMENT EXECUTE FUNCTION public.childmate_transfer_locked()')
  await mark(db,tag,'frozen')
}
// Allow a sleeping endpoint time to accept a connection. Never replay SQL,
// switch databases, or retry a rejected password or certificate.
async function connectDestination(target) {
  const transient = new Set(['ECONNRESET','ETIMEDOUT','ECONNREFUSED','EAI_AGAIN','57P03','08006'])
  for (let attempt=0;;attempt++) {
    try { return await target.connect() }
    catch (e) {
      if (attempt>=2 || (!transient.has(e.code) &&
          !/^(timeout exceeded when trying to connect|Connection terminated due to connection timeout)$/i.test(e.message))) throw e
      await new Promise(resolve=>setTimeout(resolve,1000*(attempt+1)))
    }
  }
}
async function migrate({source,target,schema,tag}) {
  let src,dst,stage='destination check'
  try {
    check(typeof tag==='string' && /^[a-zA-Z0-9_-]{8,128}$/.test(tag))
    dst=await connectDestination(target)
    await begin(dst)
    await dst.query('SELECT pg_advisory_xact_lock(1098167,1)')
    if (await inspect(dst,tag,'complete')) {
      await dst.query('COMMIT')
      return 'already complete'
    }
    stage='source check'
    src=await source.connect()
    await begin(src)
    await src.query('LOCK TABLE '+tables.join(',')+' IN EXCLUSIVE MODE')
    const frozen=await inspect(src,tag,'frozen')
    if (frozen) {
      const fenced=await rows(src,`SELECT DISTINCT tgrelid FROM pg_catalog.pg_trigger
       WHERE tgname='cm_moved' AND tgfoid='public.childmate_transfer_locked()'::regprocedure
       AND tgenabled IN ('O','A') AND tgrelid IN
       (SELECT oid FROM pg_catalog.pg_class WHERE relnamespace='public'::regnamespace AND relname=ANY($1::text[]))`,[tables])
      check(fenced.length===tables.length)
    }
    stage='schema'
    // Do not seed the destination. alert_state has an existing source row.
    const ddl=schema.replace(/^INSERT INTO alert_state\b[^;]*;/m,'')
    check(ddl!==schema && !/\bINSERT\b/i.test(ddl))
    await dst.query(ddl)
    check(await signature(src)===await signature(dst))
    for (const t of tables) { stage='copy '+t; await copy(src,dst,t) }
    stage='handoff'
    await mark(dst,tag,'complete')
    if (!frozen) await freeze(src,tag)
    // If a COMMIT acknowledgement is lost, retry against the same DB pair and tag.
    // The source is frozen before the new data can be visible, never the reverse.
    stage='source commit'
    await src.query('COMMIT')
    src.release(); src=null
    stage='destination commit'
    await dst.query('COMMIT')
    return 'complete'
  } catch {
    await Promise.allSettled([src,dst].filter(Boolean).map(c=>c.query('ROLLBACK')))
    throw Error('Database transfer stopped during '+stage+'. Check the configured pair before retrying.')
  } finally {
    if (src) src.release()
    if (dst) dst.release()
  }
}
module.exports=migrate
