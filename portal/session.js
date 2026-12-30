const $=s=>document.querySelector(s),root=$('#portal'),form=$('#gate'),submit=$('#enter'),info=$('#message'),change=$('#change')
let session,cleanup,timer,toastTimer,returnToLogin=false
const invitation=new URLSearchParams(location.hash.slice(1)).get('activate')
if(location.hash)history.replaceState(null,'',location.pathname)
function flash(msg){$('#flash').textContent=msg;$('#flash').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#flash').hidden=true,6500)}
function exit(){
 if(returnToLogin)return
 returnToLogin=true;clearInterval(timer);cleanup?.();root.replaceChildren();change.close()
 location.replace('/')
}
async function request(path,body){
 const options={cache:'no-store',credentials:'same-origin'}
 if(body)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json','X-Request-ID':crypto.randomUUID()},body:JSON.stringify(body)})
 const res=await fetch('/api/'+path,options)
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('The school portal is starting. Try again in a moment.')
 const r=await res.json()
 if(!res.ok){
  if(res.status===401&&session?.user&&path!=='password')exit()
  throw Error(r.message||'Please try again later.')
 }
 return r
}
async function push(enable){
 if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))throw Error('Use a supported browser. On iPhone, add this portal to the Home Screen, then open it there.')
 if(enable&&(await Notification.requestPermission())!=='granted')throw Error('Notifications are blocked. Allow notifications in your browser settings.')
 await navigator.serviceWorker.register('/sw.js')
 const registration=await navigator.serviceWorker.ready
 let s=await registration.pushManager.getSubscription()
 if(!enable){
  if(s){await request('push',{unsubscribe:true,endpoint:s.endpoint});await s.unsubscribe()}
  flash('Notifications disabled on this device.');return
 }
 if(!session.publicKey)throw Error('Notifications are unavailable on this installation.')
 if(!s){
  const key=Uint8Array.from(atob(session.publicKey.replace(/-/g,'+').replace(/_/g,'/')),v=>v.charCodeAt(0))
  s=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
 }
 await request('push',{subscription:s.toJSON()})
 flash('Notifications enabled on this device. Disable them before sharing the device.')
}
async function testPush(){
 if(!('serviceWorker'in navigator)||!('PushManager'in window))throw Error('Open this portal in a supported browser first.')
 const registration=await navigator.serviceWorker.getRegistration('/')
 const sub=await registration?.pushManager?.getSubscription()
 if(!sub)throw Error('Enable notifications on this device first.')
 await request('push/test',{endpoint:sub.endpoint})
 flash('Test sent. Check this device’s notifications.')
}
let last,checking=false
async function poll(){
 if(checking||document.hidden||!session?.user||returnToLogin)return
 checking=true
 try{
  if(session.user.role==='parent'){
   const c=await request('session')
   if(!c.user||c.user.id!==session.user.id)exit()
  }else{
   const r=await request('pulse')
   if(last&&r.latest!==last.latest)flash('New website visit. Open Alerts and refresh to view the time.')
   if(last&&r.enquiry!==last.enquiry)flash('A new admissions enquiry is available.')
   last=r
  }
 }catch{}finally{checking=false}
}
const openDashboard=async()=>{
 const {user,pilot,publicUrl}=session
 const family=user.role==='parent',page=family?await import('./parent.js'):await import('./staff.js')
 const api={
  user,pilot,temporaryDatabase:session.temporaryDatabase,publicUrl,get:()=>request('records'),post:(action,data)=>request('record/'+action,data),
  logout:async()=>{await request('logout',{});exit()},
  changePassword:()=>{change.querySelector('form').reset();$('#change-note').textContent='';change.showModal()},
  enablePush:()=>push(true),disablePush:()=>push(false),testPush
 }
 document.title=family?'Childmate | Parent Portal':'Childmate | School Office'
 root.replaceChildren()
 cleanup=page.mount(root,api)
 await poll()
 timer=setInterval(poll,family?60000:18000)
 document.addEventListener('visibilitychange',poll)
}
$('#cancel').onclick=()=>change.close()
change.querySelector('form').onsubmit=async e=>{
 e.preventDefault()
 const btn=e.submitter;btn.disabled=true
 try{
  await request('password',{old:$('#old').value,password:$('#newpw').value})
  change.close();change.querySelector('form').reset();flash('Your password was changed.')
 }catch(e){$('#change-note').textContent=e.message}finally{btn.disabled=false}
}
$('#reveal').onclick=()=>{
 const p=$('#password')
 p.type=p.type==='password'?'text':'password'
 $('#reveal').textContent=p.type==='password'?'Show':'Hide'
}
form.onsubmit=async e=>{
 e.preventDefault()
 submit.disabled=true;info.textContent='Please wait…'
 try{
  const data={username:$('#username').value,password:$('#password').value}
  if(invitation)Object.assign(data,{code:invitation,name:$('#name').value})
  await request(invitation?'activate':'login',data)
  form.reset();location.replace('/')
 }catch(e){info.textContent=e.message;submit.disabled=false}
}
async function init(){
 session=await request('session')
 if(session.user){
  if(invitation)throw Error('A different session is already open here. Sign out on the school portal, then reopen the invitation.')
  return openDashboard()
 }
 $('#pilot').hidden=!session.pilot
 if(!session.temporaryDatabase)$('#pilot').textContent='School pilot · Use sample information only.'
 if(invitation){
  const r=await request('invitation',{code:invitation})
  $('#title').textContent='Set up your account'
  $('#kind').textContent='CHILDMATE  /  '+r.role.toUpperCase()
  $('#explain').textContent='Use a private password of at least 12 characters. Save your username and password for your next visit.'
  if(r.initial){$('#profile').hidden=false;$('#name').required=true;$('#username').placeholder='Choose a username'}
  else{$('#username').value=r.username;$('#username').readOnly=true}
  $('#password').autocomplete='new-password';$('#password').minLength=12
  submit.textContent='Activate account'
 }
 info.textContent='';form.hidden=false
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
init().catch(e=>{
 info.textContent=e.message
 const retry=document.createElement('a');retry.href='/';retry.textContent='Return to sign in'
 info.after(retry)
})
