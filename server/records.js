'use strict'
const {randomBytes,randomUUID,createHash}=require('node:crypto')
const token=()=>randomBytes(32).toString('base64url')
const digest=s=>createHash('sha256').update(s).digest('hex')
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata'}).format(new Date())
function requireThat(ok,message='Invalid request.',status=400){if(!ok)throw Object.assign(new Error(message),{safe:true,status})}
const allowed=test=>requireThat(test,'You do not have access to this record.',403)
function text(s,n,optional=false){
 if(optional&&s==null)return ''
 requireThat(typeof s==='string' && s.trim().length<=n && (optional||s.trim()) && !s.includes('\0'),'Check the required fields and their lengths.')
 return s.trim()
}
function choose(v,options){requireThat(options.includes(v),'Choose a valid option.');return v}
function date(s,optional=false){
 if(optional&&!s)return ''
 requireThat(typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s,'Enter a valid date.')
 return s
}
const course=(s,optional=false)=>optional&&!s?'':choose(s,['Day Care','Play Group','Nursery','LKG','UKG'])
const boolean=v=>choose(v,[true,false])
const accountName=v=>{const s=text(v,48).toLowerCase();requireThat(/^[a-z0-9][a-z0-9._-]{2,47}$/.test(s),'Choose a username of 3–48 characters starting with a letter or number.');return s}
const phone=v=>{const p=text(v,18);requireThat(/^\+?[\d -]{7,18}$/.test(p)&&p.replace(/\D/g,'').length>=7,'Enter a contact number with at least 7 digits.');return p}
const newLead=b=>[text(b.name,80),phone(b.phone),course(b.course,true),text(b.topic||'Admissions',80),date(b.preferred,true)]
async function audit(t,actor,action,target=''){await t.rows('INSERT INTO audit(actor,action,target) VALUES($1,$2,$3)',[actor,action,target])}
async function getState(t,u,alerts){
 const parent=u.role==='parent', admin=u.role==='admin'
 const roster=parent?await t.rows('SELECT s.* FROM students s JOIN guardians g ON s.id=g.student WHERE s.active AND g.owner=$1 ORDER BY s.name',[u.id]):await t.rows('SELECT * FROM students ORDER BY name')
 const ids=roster.map(s=>s.id), courses=roster.map(s=>s.course)
 // Student scoping is enforced in SQL, including messages and printable records.
 const attendance=await t.rows('SELECT student,date,status FROM attendance WHERE student=ANY($1::text[]) ORDER BY date DESC',[ids])
 const fees=await t.rows('SELECT id,student,date,kind,paise,note FROM fees WHERE student=ANY($1::text[]) ORDER BY date DESC,created DESC',[ids])
 const messages=await t.rows('SELECT m.id,m.student,m.body,a.name AS author,a.role,m.created FROM messages m JOIN accounts a ON m.sender=a.id WHERE m.student=ANY($1::text[]) ORDER BY created',[ids])
 const notices=await t.rows("SELECT * FROM notices WHERE $1 OR course='' OR course=ANY($2::text[]) ORDER BY created DESC",[!parent,courses])
 const out={students:roster,today:today(),attendance,fees:fees.map(({paise,...r})=>({...r,amount:paise/100})),messages,notices}
 if(parent)return out
 const users=admin?await t.rows('SELECT id,name,username,role,active,password IS NOT NULL AS claimed FROM accounts ORDER BY name'):[]
 const links=admin?await t.rows('SELECT owner,student FROM guardians'):[]
 for(const a of users)a.students=links.filter(x=>x.owner===a.id).map(x=>x.student)
 return {...out,users,leads:await t.rows('SELECT * FROM leads ORDER BY created DESC'),visits:await t.rows('SELECT created FROM visits ORDER BY id DESC LIMIT 100'),alerts:await alerts(t)}
}
async function revoke(t,id){
 await t.rows('DELETE FROM sessions WHERE owner=$1',[id])
 await t.rows('DELETE FROM subscriptions WHERE owner=$1',[id])
}
async function assign(t,id,role,links){
 if(role!=='parent')return
 requireThat(Array.isArray(links)&&links.length&&links.length<=20,'Select at least one student for the parent.')
 const ids=Array.from(new Set(links.map(k=>text(k,48))))
 await t.rows('DELETE FROM guardians WHERE owner=$1',[id])
 for(const s of ids){
  requireThat(await t.one('SELECT id FROM students WHERE id=$1',[s]),'Unknown student.')
  await t.rows('INSERT INTO guardians(owner,student) VALUES($1,$2)',[id,s])
 }
}
async function action(t,user,key,b,origin){
 const id=b.id?text(b.id,48):randomUUID(), admin=user.role==='admin',parent=user.role==='parent'
 allowed(!parent||key==='message')
 const roster=async s=>{
  const child=text(s,48)
  const ok=await t.one('SELECT id FROM students WHERE id=$1 AND (NOT $2 OR (active AND id IN (SELECT student FROM guardians WHERE owner=$3)))',[child,parent,user.id])
  allowed(ok);return child
 }
 const saved=async(sql,data)=>requireThat(await t.one(sql+' RETURNING id',data),'This record could not be found.',404)
 const result={ok:true,id}
 switch(key){
 case 'student':{
  const data=[id,text(b.name,80),course(b.course),boolean(b.active)]
  await saved(b.id?'UPDATE students SET name=$2,course=$3,active=$4 WHERE id=$1':'INSERT INTO students(id,name,course,active) VALUES($1,$2,$3,$4)',data)
  break
 }
 case 'lead':{
  const data=[id,...newLead(b),choose(b.stage,['New','Contacted','Tour planned','Visited','Enrolled','Closed']),text(b.note,500,true),date(b.next,true)]
  await saved(b.id?'UPDATE leads SET name=$2,phone=$3,course=$4,topic=$5,preferred=$6,stage=$7,note=$8,next=$9 WHERE id=$1':'INSERT INTO leads(id,name,phone,course,topic,preferred,stage,note,next) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',data)
  break
 }
 case 'attendance':{
  const day=date(b.date)
  requireThat(day<=today()&&Array.isArray(b.entries)&&b.entries.length>0&&b.entries.length<=600,'Choose today or an earlier date and at least one student.')
  for(const entry of b.entries){
   const s=await roster(entry.student),status=choose(entry.status,['Present','Absent','Unmarked'])
   if(status==='Unmarked')await t.rows('DELETE FROM attendance WHERE student=$1 AND date=$2',[s,day])
   else await t.rows('INSERT INTO attendance(student,date,status) VALUES($1,$2,$3) ON CONFLICT(student,date) DO UPDATE SET status=excluded.status',[s,day,status])
  }
  break
 }
 case 'fee':{
  allowed(admin)
  const amount=Number(b.amount)
  requireThat(/^\d+(\.\d{1,2})?$/.test(String(b.amount))&&amount>0&&amount<=1000000,'Use a positive amount of up to ₹10,00,000 with at most two decimal places.')
  await t.rows('INSERT INTO fees(id,student,date,kind,paise,note) VALUES($1,$2,$3,$4,$5,$6)',[id,await roster(b.student),date(b.date),choose(b.kind,['Charge','Payment']),Math.round(amount*100),text(b.note,500,true)])
  break
 }
 case 'message':
  await t.rows('INSERT INTO messages(id,student,body,sender) VALUES($1,$2,$3,$4)',[id,await roster(b.student),text(b.body,2000),user.id]);break
 case 'notice':
  await t.rows('INSERT INTO notices(id,title,body,course,date) VALUES($1,$2,$3,$4,$5)',[id,text(b.title,100),text(b.body,2000),course(b.course,true),date(b.date,true)]);break
 case 'removeNotice':
  await saved('DELETE FROM notices WHERE id=$1',[id]);break
 case 'invite':case 'reinvite':case 'access':{
  allowed(admin&&user.id!==id)
  const code=token(),until=new Date(Date.now()+48*3600000).toISOString()
  if(key==='invite'){
   const role=choose(b.role,['staff','admin','parent'])
   await t.rows('INSERT INTO accounts(id,name,username,role,invite,deadline) VALUES($1,$2,$3,$4,$5,$6)',[id,text(b.name,80),accountName(b.username),role,digest(code),until])
   await assign(t,id,role,b.students)
  }else{
   const a=await t.one('SELECT * FROM accounts WHERE id=$1 FOR UPDATE',[id])
   requireThat(a,'No such account.',404)
   await revoke(t,id)
   if(key==='access'){
    const enabled=boolean(b.active)
    await t.rows('UPDATE accounts SET active=$2,invite=CASE WHEN $2 THEN invite ELSE NULL END WHERE id=$1',[id,enabled])
    if(enabled||b.students?.length)await assign(t,id,a.role,b.students)
    break
   }
   await t.rows('UPDATE accounts SET active=true,invite=$2,password=NULL,deadline=$3 WHERE id=$1',[id,digest(code),until])
  }
  result.url=origin+'/#activate='+code
  break
 }
 default:requireThat(false,'No such action.',404)
 }
 await audit(t,user.id,key,id)
 return result
}
module.exports={token,digest,requireThat,allowed,text,accountName,action,getState,revoke,audit,newLead,today}
