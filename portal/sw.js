'use strict'
// No caching of any school records, requests or credentials.
self.addEventListener('push',event=>{
 let data
 try {data=event.data.json()}catch{return}
 event.waitUntil(self.registration.showNotification('Childmate Play School',{body:data.body,icon:'/icon192.png',data:{url:'/?for=staff&open=alerts'}}))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
   const target=new URL('/?for=staff&open=alerts',self.location.origin).href
   // Do not navigate an existing form away from unsaved work.
   const open=list.find(w=>w.url===target)
   return open?open.focus():clients.openWindow(target)
 }))
})
