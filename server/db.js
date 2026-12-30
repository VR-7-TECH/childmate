'use strict'
const fs=require('node:fs'), path=require('node:path')
const schema=fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8')
async function connect(config) {
 let pg,db
 if(config.DATABASE_URL){
  const {Pool}=require('pg')
  const url=new URL(config.DATABASE_URL)
  if(!url.hostname.startsWith('dpg-')&&!['localhost','127.0.0.1'].includes(url.hostname)){
   url.searchParams.set('sslmode','verify-full')
  }
  pg=new Pool({connectionString:url.toString(),max:5,connectionTimeoutMillis:13000,idleTimeoutMillis:30000})
  pg.on('error',()=>console.error('Idle database connection closed'))
  await pg.query(schema)
 }else if(!config.RENDER&&config.LOCAL_DATABASE){
  const {PGlite}=require('@electric-sql/pglite')
  db=new PGlite(config.LOCAL_DATABASE)
  await db.exec(schema)
 }else throw Error('Missing database configuration')
 const queries=client=>({
  async rows(sql,params=[]){return (await client.query(sql,params)).rows},
  async one(sql,params=[]){return (await client.query(sql,params)).rows[0]}
 })
 return {
  ...queries(pg||db),
  async tx(fn){
   if(db)return db.transaction(t=>fn(queries(t)))
   const c=await pg.connect()
   try{await c.query('BEGIN');const r=await fn(queries(c));await c.query('COMMIT');return r}
   catch(e){await c.query('ROLLBACK');throw e}
   finally{c.release()}
  },
  close:()=>pg?pg.end():db.close()
 }
}
module.exports=connect
