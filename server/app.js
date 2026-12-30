'use strict'
const express=require('express'), helmet=require('helmet'), path=require('node:path')
const connect=require('./db')
const {registerAuth,gate}=require('./security')
const {requireThat,allowed,getState,action,token,digest,text,newLead}=require('./records')
const {createNotifications}=require('./notifications')
const publicUrl='https://vr-7-tech.github.io/childmate/'
async function create(config=process.env, injectedDb){
 const origin=config.RENDER_EXTERNAL_URL||config.APP_ORIGIN
 if(!origin||new URL(origin).origin!==origin||(!origin.startsWith('https://')&&!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)))throw Error('Invalid APP_ORIGIN')
 const db=injectedDb||await connect(config),app=express(),pilot=config.PILOT!=='false',limit=gate()
 const pubOrigin=new URL(config.PUBLIC_URL||publicUrl).origin
 const pushKeys=require('web-push').generateVAPIDKeys()
 await db.rows("INSERT INTO settings(key,value) VALUES('push',$1) ON CONFLICT DO NOTHING",[JSON.stringify(pushKeys)])
 const keys=JSON.parse((await db.one("SELECT value FROM settings WHERE key='push'")).value)
 const state=async(t=db)=>(await t.one('SELECT value FROM alert_state WHERE id=1')).value
 // A late delivery update cannot reinstate consent or overwrite a newer alert.
 const setReceipt=(previous,receipt)=>db.rows(
  "UPDATE alert_state SET value=jsonb_set(value,'{receipt}',$1::jsonb) WHERE id=1 AND value=$2::jsonb",
  [JSON.stringify(receipt),JSON.stringify(previous)])
 const notify=createNotifications({db,getState:state,setReceipt,setState:async v=>db.rows('UPDATE alert_state SET value=$1::jsonb WHERE id=1',[JSON.stringify(v)]),remove:async id=>db.rows('DELETE FROM subscriptions WHERE id=$1',[id])},{env:{...config,VAPID_PUBLIC_KEY:keys.publicKey,VAPID_PRIVATE_KEY:keys.privateKey,VAPID_SUBJECT:publicUrl}})
 if(config.RENDER)app.set('trust proxy',1)
 app.disable('x-powered-by')
 app.use(helmet({contentSecurityPolicy:{useDefaults:false,directives:{
  defaultSrc:["'self'"],scriptSrc:["'self'"],styleSrc:["'self'","'unsafe-inline'"],objectSrc:["'none'"],frameAncestors:["'none'"],formAction:["'self'"],baseUri:["'none'"],imgSrc:["'self'",'data:']
 }},referrerPolicy:{policy:'no-referrer'},strictTransportSecurity:origin.startsWith('https:')?{maxAge:31536000}:false}))
 app.use((req,res,next)=>{
  res.set('Cache-Control','no-store').set('X-Robots-Tag','noindex, nofollow, noarchive').set('Permissions-Policy','camera=(), microphone=(), geolocation=()')
  next()
 })
 // Server starts listening only after schema and database checks pass. Do not wake
 // an idle database on each of the platform's frequent health probes.
 app.get('/healthz',(req,res)=>res.send('Ready'))
 // The school launch page can wait for both the web host and the database.
 // Share a single read across simultaneous opens. Never send account data.
 let readyUntil=0, probing
 app.get('/readyz',async(req,res)=>{
  res.vary('Origin')
  if(req.get('Origin')!==pubOrigin)return res.sendStatus(403)
  res.set({'Access-Control-Allow-Origin':pubOrigin,'Cross-Origin-Resource-Policy':'cross-origin'})
  res.type('text/plain')
  if(Date.now()>=readyUntil){
   probing??=db.one('SELECT 1 AS available').then(row=>{
    if(row?.available!==1)throw Error('Unavailable')
    readyUntil=Date.now()+15000
   }).finally(()=>{probing=null})
   try{await probing}catch{return res.status(503).send('Starting')}
  }
  res.send('Ready')
 })
 notify.register(app,express)
 app.use(express.json({limit:'64kb',inflate:false}))
 const announce=async(kind,created)=>{
  const all=await db.rows("SELECT s.id,s.sub FROM subscriptions s JOIN accounts a ON a.id=s.owner WHERE a.active AND a.role IN ('admin','staff')")
  await notify.notify({created,kind},all)
 }
 const trigger=(k,d)=>announce(k,d).catch(()=>console.error('Alert could not be dispatched'))
 app.use(['/api/visit','/api/enquiry'],(req,res,next)=>{
  allowed(req.get('Origin')===pubOrigin)
  res.set({'Access-Control-Allow-Origin':pubOrigin,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type','Cross-Origin-Resource-Policy':'cross-origin','Vary':'Origin'})
  if(req.method==='OPTIONS')return res.sendStatus(204)
  requireThat(req.method==='POST'&&req.is('application/json')&&req.body,'Expected JSON.',415)
  next()
 })
 app.post('/api/visit',async (req,res)=>{
  limit('visit',req.ip,24,60000);limit('all','visits',180,60000)
  const {created}=await db.one('INSERT INTO visits DEFAULT VALUES RETURNING created')
  res.json({ok:true})
  trigger('visit',created)
 })
 app.post('/api/enquiry',async(req,res)=>{
  requireThat(!pilot&&config.PUBLIC_INTAKE==='true','Use the school website to contact the office on WhatsApp.',409)
  limit('enquiry',req.ip,5,600000)
  requireThat(req.body.consent===true&&!req.body.website)
  const data=newLead(req.body)
  const added=await db.one("INSERT INTO leads(id,name,phone,course,topic,preferred,stage,note,next) VALUES($1,$2,$3,$4,$5,$6,'New','','') RETURNING created",[token(),...data])
  res.json({ok:true});trigger('enquiry',added.created)
 })
 app.use('/api',(req,res,next)=>{
  if(req.method!=='GET'){
   allowed(req.get('Origin')===origin)
   requireThat(req.is('application/json')&&req.body&&!Array.isArray(req.body),'Expected JSON.',415)
  }
  next()
 })
 const auth=registerAuth(app,db,origin,config,limit)
 app.get('/api/session',async(req,res)=>{
  let user=null
  try{user=await auth(db,req,false)}catch(e){if(e.status!==401)throw e}
  res.json({user,pilot,temporaryDatabase:Boolean(config.RENDER&&!config.NEON_DATABASE_URL),publicUrl,publicKey:user&&user.role!=='parent'?notify.publicKey:undefined})
 })
 const alerts=async t=>({subscribers:Number((await t.one('SELECT count(*) AS n FROM subscriptions')).n),
  configured:!!notify.configured,
  whatsapp:(config.WHATSAPP_RECIPIENT==='918885171426'?'+91 8885 171 426 · ':'')+notify.status(await state(t))})
 app.get('/api/records',async(req,res)=>{
  const data=await db.tx(async t=>getState(t,await auth(t,req),alerts))
  res.json(data)
 })
 app.post('/api/record/:key',async(req,res)=>{
  const data=await db.tx(async t=>{
   const u=await auth(t,req)
   limit('write',u.id,85,60000)
   const nonce=text(req.get('X-Request-ID'),80)
   requireThat(await t.one('INSERT INTO retries(owner,key) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING key',[u.id,nonce]),'Already saved. Refresh to see the change.',409)
   return action(t,u,req.params.key,req.body,origin)
  })
  res.json(data)
 })
 app.get('/api/pulse',async(req,res)=>{
  const u=await auth(db,req,false);allowed(u.role!=='parent')
  const recent=await db.one('SELECT (SELECT max(id) FROM visits) AS latest,(SELECT max(created) FROM leads) AS enquiry')
  res.json(recent)
 })
 app.post('/api/push',async(req,res)=>{
  await db.tx(async t=>{
   const u=await auth(t,req);allowed(u.role!=='parent')
   limit('push',u.id,15,60000)
   if(req.body.unsubscribe){
    await t.rows('DELETE FROM subscriptions WHERE owner=$1 AND id=$2',[u.id,digest(text(req.body.endpoint,2048))]);return
   }
   let sub
   try{sub=notify.validate(req.body.subscription)}catch{requireThat(false,'This browser does not support our notification service.')}
   const id=digest(sub.endpoint)
   const count=await t.one('SELECT count(*) AS n FROM subscriptions WHERE owner=$1 AND id<>$2',[u.id,id])
   requireThat(+count.n<8,'Device limit reached. Remove an older device first.')
   await t.rows('INSERT INTO subscriptions(id,owner,sub) VALUES($1,$2,$3::jsonb) ON CONFLICT(id) DO UPDATE SET owner=excluded.owner,sub=excluded.sub',[id,u.id,JSON.stringify(sub)])
  })
  res.json({ok:true})
 })
 app.post('/api/push/status',async(req,res)=>{
  const u=await auth(db,req,false);allowed(u.role!=='parent')
  limit('push-status',u.id,30,60000)
  const id=digest(text(req.body.endpoint,2048))
  const registered=await db.one('SELECT id FROM subscriptions WHERE owner=$1 AND id=$2',[u.id,id])
  res.json({registered:!!registered})
 })
 app.post('/api/push/test',async(req,res)=>{
  const u=await auth(db,req)
  allowed(u.role!=='parent')
  limit('test',u.id,3,60000)
  const id=digest(text(req.body.endpoint,2048))
  const item=await db.one('SELECT id,sub FROM subscriptions WHERE owner=$1 AND id=$2',[u.id,id])
  requireThat(item,'Enable notifications on this device first.',409)
  requireThat(await notify.testPush(item),'The test could not be sent. Enable alerts again or try later.',503)
  res.json({ok:true})
 })
 app.use('/api',(req,res)=>res.status(404).json({message:'Not found.'}))
 app.use(express.static(path.join(__dirname,'..','portal'),{index:'index.html',etag:false,cacheControl:false}))
 app.use((e,req,res,next)=>{
  if(res.headersSent)return next(e)
  if(e.safe)return res.status(e.status).json({message:e.message})
  if(e.code==='23505')return res.status(409).json({message:'This username or record already exists.'})
  if(e.status===400||e.status===413||e instanceof TypeError)return res.status(400).json({message:'Invalid input.'})
  console.error('Server request failed',String(e.code||'internal').slice(0,15))
  res.status(503).json({message:'Service temporarily unavailable. Please try again.'})
 })
 const clean=async()=>{
  await db.rows("DELETE FROM sessions WHERE born<now()-interval '12 hours' OR touched<now()-interval '30 minutes'")
  await db.rows("DELETE FROM visits WHERE created<now()-interval '7 days'")
  await db.rows("DELETE FROM retries WHERE created<now()-interval '2 days'")
 }
 await clean()
 const cleanup=setInterval(()=>clean().catch(()=>{}),3600000);cleanup.unref()
 return {app,db,close:async()=>{clearInterval(cleanup);await db.close()}}
}
module.exports=create
if(require.main===module)create().then(({app})=>app.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('Childmate portal ready'))).catch(e=>{console.error('Cannot start portal. Check database and origin settings.',e.code||'configuration');process.exitCode=1})
