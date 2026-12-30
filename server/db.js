'use strict'
const fs=require('node:fs'), path=require('node:path')
const {createHash}=require('node:crypto')
const schema=fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8')

function pgOptions(connection,destination=false){
 const url=new URL(connection)
 if(!['postgres:','postgresql:'].includes(url.protocol))throw Error('Use a PostgreSQL database')
 if(destination){
  // A direct endpoint is required for the one-time transaction, cursors and source locks.
  const name=url.hostname.split('.')[0]
  if(!/^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(url.hostname)||name.endsWith('-pooler')||
    !url.username||!url.password||!/^\/[a-zA-Z0-9_-]+$/.test(url.pathname)||url.hash||
    (url.port&&url.port!=='5432'))throw Error('Expected a direct Neon connection')
  // Never allow a connection string to turn off TLS or override files, hosts, or ports.
  url.search=''
  url.searchParams.set('sslmode','verify-full')
 }else if(!/^dpg-[a-z0-9-]+$/.test(url.hostname)&&!['localhost','127.0.0.1'].includes(url.hostname)){
  url.searchParams.set('sslmode','verify-full')
 }
 return {connectionString:url.toString(),max:5,enableChannelBinding:destination,connectionTimeoutMillis:17000,idleTimeoutMillis:22000}
}
function openPool(url,neon=false){
 const {Pool}=require('pg')
 const pool=new Pool(pgOptions(url,neon))
 pool.on('error',()=>console.error('Idle database connection closed'))
 return pool
}
async function connect(config) {
 let pg,db
 if(config.NEON_DATABASE_URL){
  const url=new URL(config.NEON_DATABASE_URL)
  const tag=createHash('sha256').update('childmate-kuntloor-v1/'+url.hostname+url.pathname).digest('hex')
  pg=openPool(config.NEON_DATABASE_URL,true)
  let source
  try{
   if(config.DATABASE_URL)source=openPool(config.DATABASE_URL)
   const result=await require('./migrate')({source,target:pg,schema,tag})
   console.log('Childmate database transfer verified:',result)
  }catch(e){
   await pg.end()
   if(/^Database transfer stopped during [a-z_ ]+\./.test(e.message))console.error(e.message.split('.')[0])
   throw Error('Database migration could not be verified')
  }finally{if(source)await source.end()}
  await pg.query(schema)
 }else if(config.DATABASE_URL){
  pg=openPool(config.DATABASE_URL)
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
module.exports.pgOptions=pgOptions
