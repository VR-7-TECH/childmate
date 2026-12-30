'use strict'
// No caching of any school records, requests or credentials.
self.addEventListener('push',event=>{
 let data
 try {data=event.data.json()}catch{return}
 event.waitUntil((async()=>{
  await self.registration.showNotification('Childmate Play School',{body:data.body,icon:'/icon192.png',data:{url:'/?for=staff&open=alerts'}})
  // Report display to this browser's open portal only. No personal data or tracking.
  const windows=await clients.matchAll({type:'window',includeUncontrolled:true})
  for(const tab of windows){
   if(new URL(tab.url).pathname==='/')tab.postMessage({type:'childmate-notification-shown'})
  }
 })())
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
   const target=new URL('/?for=staff&open=alerts',self.location.origin).href
   // Do not navigate an existing form away from unsaved work.
   const open=list.find(w=>w.url===target)
   if(!open)return clients.openWindow(target)
   open.postMessage({type:'childmate-alert-click'})
   return open.focus()
 }))
})
