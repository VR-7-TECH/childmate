// No session, storage, notification registrations or school API calls in this entry point.
import {mount as family} from './parent.js'
import {mount as office} from './staff.js'

const root = document.querySelector('#stage')
const help = document.querySelector('#help')
const explain = () => help.showModal()
document.querySelector('#guide').onclick = explain
document.querySelector('#done').onclick = () => help.close()
const viewers = {
  staff: {role:'staff', name:'Meera', id:'teacher'},
  parent: {role:'parent', name:'Priya', id:'family'}
}
const now = Date.now()
const day = offset => new Date(now + 19800000 + offset*86400000).toISOString().slice(0,10)
const stamp = minutes => new Date(now - minutes*60000).toISOString()
const students = [
  ['Aarav','Nursery'], ['Adya','Day Care'], ['Dhruv','UKG'], ['Ira','Play Group'],
  ['Kabir','LKG'], ['Maya','Nursery'], ['Rohan','LKG'], ['Tara','Play Group']
].map(([name,course],i)=>({id:'child'+i,name,course,active:true}))
const linked = students[0].id
const records = {
  today:day(0), students, users:[],
  attendance: students.flatMap(({id},i) =>
    Array.from({length:18},(_,offset)=>({student:id,date:day(-offset),
      status:(offset+i)%13===4?'Absent':'Present'}))
      .filter((row,j)=>j===0?i<6:new Date(row.date).getUTCDay()!==0)),
  fees:students.flatMap(({id},i)=>[
    {student:id,date:day(-14),kind:'Charge',amount:3500,note:'Monthly fee'},
    {student:id,date:day(-10),kind:'Payment',amount:i%3?3500:2500,note:'Payment recorded'}
  ]),
  notices:[
    {id:'story',title:'Bring a favourite story',body:'We’ll be sharing stories in a circle. Children can bring a picture book or tell a story from home.',course:'Nursery',date:day(2),created:stamp(75)},
    {id:'art',title:'Our garden in colour',body:'Look for the paper flowers by the classroom door. Ask your child which colours they picked for their petals.',course:'',date:'',created:stamp(1450)}
  ],
  messages:[
    {student:linked,role:'staff',author:'Meera',body:'Aarav counted all six cones today. He wanted to try it again in Telugu!',created:stamp(21)},
    {student:linked,role:'parent',author:'Priya',body:'We’ll try counting the steps on our walk home.',created:stamp(13)}
  ],
  leads:[
    {id:'tour',name:'Ananya',phone:'0000000000',topic:'Classroom tour',course:'Nursery',stage:'New',preferred:day(1),next:'',note:'',created:stamp(15)},
    {id:'daycare',name:'Ravi',phone:'0000000000',topic:'Day care timings',course:'Day Care',stage:'Contacted',preferred:'',next:day(2),note:'Asked about afternoon activities.',created:stamp(425)}
  ],
  visits:[5,22,66,108,151].map(minutes=>({created:stamp(minutes)})),
  alerts:{subscribers:0,configured:false,whatsapp:'Demo only. No messages will be sent.'}
}

function snapshot(role) {
  if(role==='staff') return structuredClone(records)
  const familyStudents = students.filter(s=>s.id===linked && s.active)
  const shared = {today:records.today,students:familyStudents,
    notices: records.notices.filter(n=>!n.course || familyStudents.some(s=>n.course===s.course))}
  for (const k of ['messages','attendance','fees']) {
    shared[k] = records[k].filter(r=>r.student===linked && familyStudents.length)
  }
  return structuredClone(shared)
}

let sequence = 0
function update(role,action,fields) {
  const id = fields.id || 'practice'+(++sequence)
  if(role==='parent' && (action!=='message' || fields.student!==linked))
    throw Error('Open Staff to edit sample records.')
  switch(action){
    case 'student':
    case 'lead': {
      if(!fields.name?.trim()) throw Error('Enter a sample name.')
      const list = action==='student'?students:records.leads
      const old = list.find(item=>item.id===id)
      if(old) Object.assign(old,fields)
      else list.push({...fields,id,created:stamp(0)})
      break
    }
    case 'attendance':
      for (const {student,status} of fields.entries) {
        records.attendance = records.attendance.filter(r=>r.student!==student || r.date!==fields.date)
        if(status!=='Unmarked') records.attendance.push({student,status,date:fields.date})
      }
      break
    case 'message':
      records.messages.push({id,student:fields.student,role,author:viewers[role].name,body:fields.body,created:stamp(0)})
      break
    case 'notice':
      records.notices.unshift({...fields,id,created:stamp(0)})
      break
    case 'removeNotice':
      records.notices = records.notices.filter(item=>item.id!==id)
      break
    default: throw Error('This action requires a school sign-in.')
  }
  return {ok:true,id}
}

// The real dashboard announces delivery. The demo must never imply an external send.
new MutationObserver(() => {
  const status = root.querySelector('#pf-delivery')
  if(!status?.textContent) return
  const label = status.closest('[lang]')?.lang === 'te'
    ? 'సందేశం ఈ డెమోలో మాత్రమే కనిపిస్తుంది.'
    : 'Sample message added. Switch to Staff and open Messages to reply.'
  if(status.textContent !== label) status.textContent = label
}).observe(root, {childList:true, subtree:true})

const choices = [...document.querySelectorAll('button[data-view]')]
let unmount
function switchTo(role) {
  if(document.body.dataset.panel===role) return
  unmount?.()
  document.body.dataset.panel=role
  document.title = 'Childmate · '+(role==='parent'?'Parent':'Staff')+' demo'
  for (const el of choices) el.setAttribute('aria-pressed', String(el.dataset.view===role))
  history.replaceState(null,'','?view='+role)
  const mount = role==='staff'?office:family
  unmount=mount(root,{
    user:viewers[role], pilot:false, publicUrl:'https://vr-7-tech.github.io/childmate/',
    get:async()=>snapshot(role),post:async(action,fields)=>update(role,action,fields),
    enablePush:explain,disablePush:explain,testPush:explain,changePassword:explain,logout:explain
  })
  window.scrollTo(0,0)
}
for (const el of choices) el.onclick=()=>switchTo(el.dataset.view)
switchTo(new URLSearchParams(location.search).get('view')==='staff'?'staff':'parent')
