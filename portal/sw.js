'use strict'
// No caching of any school records, requests or credentials.
self.addEventListener('push',event=>{
 let data
 try {data=event.data.json()}catch{return}
 event.waitUntil(self.registration.showNotification('Childmate Play School',{body:data.body,icon:'/favicon.svg'}))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
   const open=list.find(w=>w.url.startsWith(self.location.origin+'/'))
   return open?open.focus():clients.openWindow('/')
 }))
})
