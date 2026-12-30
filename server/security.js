'use strict'
const {scrypt,timingSafeEqual}=require('node:crypto')
const {promisify}=require('node:util')
const {token,digest,requireThat,allowed,accountName,text,revoke,audit}=require('./records')
const cookie=require('cookie')
const derive=promisify(scrypt)
const code=v=>typeof v==='string'&&/^[\w-]{43}$/.test(v)
let active=0
async function hash(password,salt=token()){
 requireThat(active<2,'Sign-in is busy. Please try again shortly.',429)
 active++
 try{
  const k=await derive(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})
  return salt+':'+k.toString('base64url')
 }finally{active--}
}
function checkNew(p){requireThat(typeof p==='string'&&p.length>=12&&p.length<=128&&p.trim().length>=12,'Choose a password of 12–128 characters.')}
async function verify(entered,stored){
 const p=typeof entered==='string'&&entered.length<=128?entered:''
 const val=await hash(p,stored?.split(':')[0])
 requireThat(stored&&val.length===stored.length&&timingSafeEqual(Buffer.from(val),Buffer.from(stored)),'Incorrect username or password.',401)
}
function gate(){
 const cache=new Map()
 return function(bucket,key,max,ms){
  const now=Date.now(),id=bucket+':'+digest(String(key))
  if(cache.size>10000)for(const [k,v] of cache)if(v.until<=now)cache.delete(k)
  const v=cache.get(id)
  if(!v||v.until<=now){requireThat(cache.size<30000,'Please try again later.',429);cache.set(id,{n:1,until:now+ms})}
  else requireThat(++v.n<=max,'Too many attempts. Please try later.',429)
 }
}
function registerAuth(app,db,origin,config,limit){
 const secure=origin.startsWith('https:'), key=secure?'__Host-cm':'cm_local'
 const options={path:'/',httpOnly:true,sameSite:'strict',secure}
 const read=req=>digest(cookie.parse(req.headers.cookie||'')[key]||'')
 const view=a=>({id:a.id,username:a.username,name:a.name,role:a.role})
 const logIn=async(t,a)=>{
  const session=token()
  await t.rows('INSERT INTO sessions(token,owner) VALUES($1,$2)',[digest(session),a.id])
  return {session,user:view(a)}
 }
 const send=(res,{session,user})=>{
  res.cookie(key,session,{...options,maxAge:12*3600000});res.json({user})
 }
 const grant=async(t,raw,locking)=>{
  const bad='This setup link has expired or was already used. Ask an administrator for a new one.'
  requireThat(code(raw),bad,410)
  const h=digest(raw)
  const initial=config.SETUP_HASH===h&&Date.parse(config.SETUP_UNTIL)>Date.now()
  if(initial){
   if(locking)await t.rows("SELECT key FROM settings WHERE key='push' FOR UPDATE")
   requireThat(!await t.one('SELECT id FROM accounts LIMIT 1'),bad,410)
   return {initial:true,role:'admin'}
  }
  const a=await t.one('SELECT id,role,username FROM accounts WHERE active AND invite=$1 AND password IS NULL AND deadline>now()'+(locking?' FOR UPDATE':''),[h])
  requireThat(a,bad,410);return a
 }
 app.post('/api/invitation',async(req,res)=>{
  limit('inspect',req.ip,60,60000)
  const {initial,username,role}=await grant(db,req.body.code,false)
  res.json({initial:!!initial,username,role})
 })
 app.post('/api/activate',async(req,res)=>{
  limit('activate',req.ip,20,300000)
  const b=req.body
  await grant(db,b.code,false)
  checkNew(b.password)
  const encoded=await hash(b.password)
  const r=await db.tx(async t=>{
   let a=await grant(t,b.code,true)
   if(a.initial){
    a=await t.one("INSERT INTO accounts(id,name,username,role,password) VALUES($1,$2,$3,'admin',$4) RETURNING *",[token(),text(b.name,80),accountName(b.username),encoded])
   }else a=await t.one('UPDATE accounts SET invite=NULL,deadline=NULL,password=$2 WHERE id=$1 RETURNING *',[a.id,encoded])
   await audit(t,a.id,'activate');return logIn(t,a)
  })
  send(res,r)
 })
 app.post('/api/login',async(req,res)=>{
  const name=accountName(req.body.username)
  limit('login',req.ip,45,600000);limit('user',name,12,600000)
  const user=await db.one('SELECT * FROM accounts WHERE username=$1 AND active',[name])
  await verify(req.body.password,user?.password)
  const r=await db.tx(async t=>{
   const a=await t.one('SELECT * FROM accounts WHERE id=$1 AND active AND password=$2 FOR UPDATE',[user.id,user.password])
   requireThat(a,'Sign in again.',401)
   return logIn(t,a)
  })
  send(res,r)
 })
 app.post('/api/logout',async(req,res)=>{
  await db.rows('DELETE FROM sessions WHERE token=$1',[read(req)])
  res.clearCookie(key,options);res.json({ok:true})
 })
 async function auth(t,req,touch=true){
  const a=await t.one("SELECT a.id,a.name,a.role,a.username FROM sessions s JOIN accounts a ON s.owner=a.id WHERE s.token=$1 AND a.active AND s.touched>now()-interval '30 minutes' AND s.born>now()-interval '12 hours'"+(touch?' FOR UPDATE OF a':''),[read(req)])
  requireThat(a,'Please sign in again.',401)
  if(touch)await t.rows('UPDATE sessions SET touched=now() WHERE token=$1',[read(req)])
  return view(a)
 }
 app.post('/api/password',async(req,res)=>{
  const current=await auth(db,req,false)
  limit('password',current.id,8,600000)
  const a=await db.one('SELECT password FROM accounts WHERE id=$1',[current.id])
  await verify(req.body.old,a.password);checkNew(req.body.password)
  const encoded=await hash(req.body.password)
  const r=await db.tx(async t=>{
   const u=await auth(t,req)
   allowed(u.id===current.id)
   await t.rows('UPDATE accounts SET password=$2 WHERE id=$1',[u.id,encoded])
   await revoke(t,u.id);await audit(t,u.id,'password')
   return logIn(t,u)
  })
  send(res,r)
 })
 return auth
}
module.exports={registerAuth,gate}
