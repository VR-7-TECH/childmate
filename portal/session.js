const $=s=>document.querySelector(s),root=$('#portal'),form=$('#gate'),submit=$('#enter'),info=$('#message'),change=$('#change')
let session,cleanup,timer,toastTimer,returnToLogin=false
const invitation=new URLSearchParams(location.hash.slice(1)).get('activate')
const search=new URLSearchParams(location.search)
const wantAlerts=search.get('open')==='alerts'
const staffIntro=search.get('for')==='staff'||wantAlerts
const route=wantAlerts?'/?for=staff&open=alerts':staffIntro?'/?for=staff':'/?for=parent'
if(location.hash)history.replaceState(null,'',location.pathname)
if(!invitation){
 $('#roles').hidden=false
 $(staffIntro?'#staffLogin':'#parentLogin').setAttribute('aria-current','page')
 $('#title').textContent=staffIntro?'Staff dashboard':'Parent portal'
 $('#explain').textContent=wantAlerts?'Sign in to enable website alerts on this device. First visit? Activate your staff account with your private setup link.':staffIntro?'Manage your class, follow up on enquiries and reply to families.':'Check attendance, view fee records and send a message to the school.'
 document.title='Childmate | '+$('#title').textContent
 $('#example').href='/try.html?view='+(staffIntro?'staff':'parent')
 $('#example').textContent=staffIntro?'Try the staff demo ↗':'Try the parent demo ↗'
 $('#explore').hidden=wantAlerts
}
function flash(msg){$('#flash').textContent=msg;$('#flash').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#flash').hidden=true,6500)}
function exit(){
 if(returnToLogin)return
 returnToLogin=true;clearInterval(timer);cleanup?.();root.replaceChildren();change.close()
 location.replace(session?.user?.role==='parent'?'/?for=parent':'/?for=staff')
}
async function request(path,body,signal){
 const options={cache:'no-store',credentials:'same-origin',signal}
 if(body)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json','X-Request-ID':crypto.randomUUID()},body:JSON.stringify(body)})
 const res=await fetch('/api/'+path,options)
 if(!res.headers.get('content-type')?.includes('application/json'))throw Object.assign(Error('The school portal is starting. Try again in a moment.'),{status:res.status,unexpected:true})
 const r=await res.json()
 if(!res.ok){
  if(res.status===401&&session?.user&&path!=='password')exit()
  throw Object.assign(Error(r.message||'Please try again later.'),{status:res.status})
 }
 return r
}
// A sleeping host may serve its own HTML page. Only repeat the opening read.
async function initialSession(){
 for(let attempt=0;attempt<3;attempt++){
  const controller=new AbortController()
  const deadline=setTimeout(()=>controller.abort(),10000)
  try{
   const value=await request('session',undefined,controller.signal)
   if(!value||!Object.hasOwn(value,'user')||typeof value.pilot!=='boolean')throw Error('Unexpected session response')
   return value
  }catch(error){
   if(error.status&&![502,503,504].includes(error.status)&&!(error.unexpected&&error.status===200))throw error
   if(attempt===2)throw Error('We couldn’t reach the school portal. Check your connection and try again.')
  }finally{clearTimeout(deadline)}
  info.textContent='Still connecting. Trying again…'
  await new Promise(resolve=>setTimeout(resolve,1200*(attempt+1)))
 }
}
async function readyWorker(){
 let timeout
 try{
  return await Promise.race([
   navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready),
   new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('The notification service is taking too long. Refresh and try again.')),15000)})
  ])
 }finally{clearTimeout(timeout)}
}
async function push(enable){
 if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))throw Error('Open this page in Chrome on Android. On iPhone, add the portal to the Home Screen in Safari and open the saved app.')
 if(enable&&Notification.permission!=='granted'){
  const permission=await Notification.requestPermission()
  if(permission==='denied')throw Error('Notifications are blocked. Allow them in your browser settings and try again.')
  if(permission!=='granted')throw Error('Permission was not granted. Choose Enable on this device and tap Allow.')
 }
 const registration=await readyWorker()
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
 // Test only the browser that explicitly opted in. The server also checks ownership.
 await sendDeviceTest(s.endpoint)
}
async function deviceStatus(){
 if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))return 'unsupported'
 if(Notification.permission==='denied')return 'blocked'
 if(Notification.permission!=='granted')return 'off'
 const registration=await navigator.serviceWorker.getRegistration('/')
 const sub=await registration?.pushManager?.getSubscription()
 if(!sub)return 'off'
 return (await request('push/status',{endpoint:sub.endpoint})).registered?'enabled':'off'
}
async function testPush(){
 if(!('serviceWorker'in navigator)||!('PushManager'in window))throw Error('Open this portal in a supported browser first.')
 const registration=await navigator.serviceWorker.getRegistration('/')
 const sub=await registration?.pushManager?.getSubscription()
 if(!sub)throw Error('Enable notifications on this device first.')
 await sendDeviceTest(sub.endpoint)
}
async function sendDeviceTest(endpoint){
 await request('push/test',{endpoint})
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
   if(last&&r.latest!==last.latest){
    flash('New website visit. Open Alerts to view the time.')
    window.dispatchEvent(new Event('childmate-visit'))
   }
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
  enablePush:()=>push(true),disablePush:()=>push(false),testPush,deviceStatus,startAt:wantAlerts?'alerts':'home'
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
  const result=await request(invitation?'activate':'login',data)
  const next=invitation?(result.user.role==='admin'?'/?for=staff&open=alerts':'/'):route
  form.reset();location.replace(next)
 }catch(e){info.textContent=e.message;submit.disabled=false}
}
async function init(){
 session=await initialSession()
 if(session.user){
  if(invitation)throw Error('A different session is already open here. Sign out on the school portal, then reopen the invitation.')
  return openDashboard()
 }
 $('#pilot').hidden=!session.pilot
 if(invitation){
  const r=await request('invitation',{code:invitation})
  $('#title').textContent=r.initial?'Set up the school office':'Set up your account'
  $('#kind').textContent='CHILDMATE  /  '+r.role.toUpperCase()
  $('#explain').textContent='Use a private password of at least 12 characters. Save your username and password for your next visit.'
  if(r.initial){
   $('#profile').hidden=false;$('#name').required=true;$('#username').placeholder='Choose a username'
   $('#explain').textContent='Create your private school sign-in with a password of at least 12 characters. Save these details. Next, you can enable and test website alerts on this device.'
  }
  else{$('#username').value=r.username;$('#username').readOnly=true}
  $('#passlabel').textContent='Choose a password'
  $('#password').autocomplete='new-password';$('#password').minLength=12
  submit.textContent='Activate account'
 }
 info.textContent='';form.hidden=false
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
async function start(){
 info.textContent='Connecting securely…'
 try{await init()}catch(e){
  info.textContent=e.message
  const retry=document.createElement('button')
  retry.type='button';retry.className='violet';retry.textContent='Try again'
  retry.onclick=()=>{retry.remove();start()}
  info.after(retry)
  if(invitation&&!document.querySelector('#backSignIn')){
   const back=document.createElement('a')
   back.id='backSignIn';back.href='/';back.textContent='Return to sign in'
   retry.after(back)
  }
 }
}
start()
