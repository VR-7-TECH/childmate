// Authenticated staff workspace. All record values go through DOM text and field properties.
const icons={home:'M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z',leads:'M15 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M19 6v7M15.5 9.5h7',roll:'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M8 2v5M16 2v5M3 10h18M9 16l2 2 4-5',fees:'M20 8V6H5a2 2 0 0 1 0-4h12v4M3 4v15a2 2 0 0 0 2 2h15v-4M21 10h-5a2 2 0 0 0 0 5h5z',text:'M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-6 4V5a2 2 0 0 1 2-2M8 8h8M8 13h5',report:'M4 3v18h17M9 16v-5M14 16V5M19 16V8',arrow:'M4 12h16m-6-6 6 6-6 6',copy:'M9 8h12v13H9zM15 5V3H3v13h3',close:'M6 6l12 12M6 18 18 6',reset:'M3 11a9 9 0 1 1 1 6M3 4v7h7',tick:'M4 13l5 5L20 6',print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6z'};
const artwork='<svg class="art" aria-hidden="true" viewBox="0 0 340 200" preserveAspectRatio="xMaxYMax meet"><g stroke="#a8e4c1" fill="none" stroke-width="2" stroke-linecap="round"><path stroke-dasharray="4 7" d="M10 116Q83 120 74 75t-22-8Q47 103 116 65L154 45"/><path d="M275 50h20m-10-10v20M95 25h12m-6-6v12"/></g><g transform="translate(204 94)"><g stroke="#ffce55" stroke-width="7" stroke-linecap="round">'+Array.from({length:12},(_,i)=>'<path transform="rotate('+i*30+')" d="M0-61V-75"/>').join('')+'</g><circle r="50" fill="#ffdb68"/><path d="M-22-4q4-9 9 0M12-4q4-9 9 0M-13 10q11 17 25 0" stroke="#113f3e" stroke-width="4" stroke-linecap="round" fill="none"/><g fill="#ff9857"><ellipse cx="-28" cy="7" rx="8" ry="5"/><ellipse cx="27" cy="7" rx="8" ry="5"/></g></g><path d="M74 202Q185 108 240 129T351 83v130Z" fill="#48a586"/><path d="M-8 203Q68 130 147 151T283 203Z" fill="#9de5bd"/><path d="M180 205Q275 128 347 139v67Z" fill="#e3efb1"/><g fill="#103f3e"><circle cx="120" cy="176" r="3"/><circle cx="92" cy="187" r="2"/><circle cx="315" cy="158" r="3"/><circle cx="293" cy="179" r="2"/></g></svg>';
Object.assign(icons,{
  students:'M2 8l10-5 10 5-10 5L2 8Zm5 3v6q5 5 10 0v-6M22 8v8',
  notices:'M3 9h5l12-5v16L8 15H3zM8 9v6m-4 0 2 6h4l-2-6',
  accounts:'M12 2 3 5v6c0 6 5 9 9 11 4-2 9-5 9-11V5Zm-4 10 3 3 5-6',
  alerts:'M5 11a7 7 0 0 1 14 0q0 4 2 6H3q2-2 2-6M10 20q2 3 4 0M12 2v2',
  exit:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
  add:'M12 4v16M4 12h16',
  edit:'M5 14 16 3l5 5L10 19l-6 1Zm9-9 5 5',
  key:'M10 15a6 6 0 1 1-2-4L18 2h4v4h-3v3h-3Z',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2'
});
const courses=['Day Care','Play Group','Nursery','LKG','UKG'];
const stages=['New','Contacted','Tour planned','Visited','Enrolled','Closed'];
const marks=['Present','Absent','Unmarked'];
const roles={admin:'Administrator',staff:'Staff',parent:'Parent'};
const officialClock={timeZone:'Asia/Kolkata'};
const dateText=(s,long=false)=>s ? new Date(s+'T12:00Z').toLocaleDateString('en-IN',{...officialClock,year:'numeric',month:long?'long':'short',day:'numeric',weekday:long?'long':undefined}):'';
const when=s=>s?new Date(s).toLocaleString('en-IN',{...officialClock,day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}):'';
const inIndia=s=>new Intl.DateTimeFormat('sv-SE',officialClock).format(new Date(s));
const rs=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2}).format(n/100);
const sum=a=>a.reduce((t,n)=>t+n,0);
const plural=(n,s,m=s+'s')=>n+' '+(n===1?s:m);
function node(name,attrs={},...parts){
  const el=document.createElement(name);
  for(const [k,v] of Object.entries(typeof attrs==='string'?{class:attrs}:attrs)){
    if(v==null||v===false)continue;
    if(k.startsWith('on'))el.addEventListener(k.slice(2),v);
    else el.setAttribute(k,v===true?'':String(v));
  }
  for(const p of parts.flat(Infinity)){
    if(p!==undefined&&p!==null&&p!==false)el.append(p instanceof Node?p:document.createTextNode(String(p)));
  }
  return el;
}
const box=(cls,...p)=>node('div',cls,...p), p=(...a)=>node('p',{},...a), b=(...a)=>node('b',{},...a);
const small=(...a)=>node('small',{},...a), h2=(...a)=>node('h2',{},...a);
const row=(...a)=>box('row',...a),buttons=(...a)=>box('buttons',...a);
const card=(...a)=>node('section','box',...a), badge=(t,c='')=>node('span','badge '+c,t);
const empty=(text,icon='home')=>box('blankState',ico(icon),p(text));
const formValue=v=>String(v||'').trim();
const field=(label,el)=>node('label',{},label,el);
const input=(name,label,value='',attrs={})=>field(label,node('input',{name,value,type:'text',maxLength:80,autocomplete:'off',...attrs}));
const textarea=(name,label,value='',attrs={})=>field(label,node('textarea',{name,rows:4,maxLength:2000,...attrs},value));
const choice=(name,label,options,value,onchange,attrs={})=>field(label,node('select',{name,onchange,...attrs},options.map(o=>{
  const [k,t]=Array.isArray(o)?o:[o,o];return node('option',{value:k,selected:k===value},t);
})));
const checkbox=(name,label,checked,value='on')=>node('label','check',node('input',{type:'checkbox',name,checked,value}),label);
const note=(t,c='note')=>box(c,t);
const datum=(v,l)=>box('id',node('span','dot',ico(v)),l);
const intro=(name,desc,...actions)=>box('row intro',box('wrapbox',node('h1',{},name),p(desc)),buttons(...actions));
const mini=arr=>box('mini',arr.map(([l,v])=>box('',small(l),node('span','value',v))));
const bar=(n,total,label)=>node('progress',{max:Math.max(total,1),value:Math.min(total,n),'aria-label':label});
const metric=(icon,title,n,msg,num,total,c='')=>box('box metric '+c,datum(icon,title),node('strong','amount',n),small(msg),bar(num,total,title));
const alpha=(a,b)=>String(a.name).localeCompare(String(b.name),'en-IN');
const desc=(a,b)=>String(b.created).localeCompare(String(a.created));
function ico(id){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  for(const [k,v] of Object.entries({class:'i',viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
  const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',icons[id]);svg.append(path);return svg;
}
function illustration(){
  // Static local SVG artwork only. No user or API content is parsed as markup.
  const art=document.createElement('template');art.innerHTML=artwork;return art.content;
}
const btn=(title,fn,cls='',icon='',a11y='')=>node('button',{type:'button',class:cls,onclick:fn,'aria-label':a11y||undefined},icon?ico(icon):null,title);
const add=(title,fn)=>btn(title,fn,'primary','add');
const table=(head,rows)=>node('table',{},node('thead',{},node('tr',{},head.map(s=>node('th',{scope:'col'},s)))),node('tbody',{},rows.map(arr=>node('tr',{},arr.map(s=>node('td',{},s))))));
const status=(t)=>badge(t,t==='New'?'warm':t==='Enrolled'||t==='Present'?'':t==='Closed'||t==='Unmarked'?'neutral':t==='Absent'?'hot':'cool');
const errText=e=>e?.message||'Could not complete this action. Please try again.';
const isOpen=l=>l.stage!=='Enrolled'&&l.stage!=='Closed';

export function mount(root,api){
  const admin=api.user.role==='admin', page=box('cm-office');
  const sections={home:'Overview',leads:'Enquiries',students:'Students',roll:'Attendance',fees:'Fees',text:'Messages',notices:'Notices',report:'Reports'};
  if(admin)sections.accounts='Accounts';
  const nav=node('nav',{'aria-label':'School office'}),main=node('main',{id:'cm-school-main',tabindex:-1});
  const msg=box('toast'),modal=node('dialog',{'aria-labelledby':'cm-dialog-title'}),print=box('print'),warn=node('div',{class:'failure',role:'alert'});
  const refreshBtn=btn('Refresh',()=>refresh({withToast:true}),'','reset');
  let destroyed=false,busy=false,state,current=api.startAt==='alerts'?'alerts':'home',timer,opener;
  let roster,profiles,ledger,inbox,marksMap,byId;
  const notify=t=>{clearTimeout(timer);msg.textContent=t;timer=setTimeout(()=>{msg.textContent=''},4300)};
  const pilot=api.pilot?box('pilot-note',b(api.temporaryDatabase?'Temporary pilot · 30-day database. ':'School pilot. '),'Use fictional information only.'):null;
  msg.setAttribute('role','status');
  const logo=node('a',{class:'brand',href:api.publicUrl,target:'_blank',rel:'noopener noreferrer','aria-label':'Childmate Play School website'},node('i',{}));
  page.append(node('a',{class:'skip',href:'#cm-school-main'},'Skip to content'),
    node('aside',{},logo,box('mobileName','School office'),nav,node('footer',{},p('Kuntloor · Hyderabad',node('br'),'All times in India'))),
    box('shell',pilot,node('header',{},row(box('cluster',badge(roles[api.user.role]),node('b','accountName',api.user.name)),buttons(
      refreshBtn, btn('Alerts',()=>go('alerts'),'','alerts'),btn('Password',()=>aux(api.changePassword),'link'),btn('Sign out',()=>aux(api.logout),'link','exit')
    ))),warn,main,print),modal,msg);
  root.replaceChildren(page);
  const options={leadStage:'',leadQuery:'',studCourse:'',studQ:'',studStatus:'active',feeQ:'',feeStatus:'',accountRole:'',accountQ:'',attCourse:'',attDay:'',recipient:'',noticeCourse:''};
  const resetFocus=()=>{main.focus({preventScroll:true});window.scrollTo(0,0)};
  const go=k=>{if(!state||busy)return;current=k;render();resetFocus();if(k==='alerts')refresh()};
  const jump=(k,t,icon='',cls='link')=>btn(t,()=>go(k),cls,icon);
  const allCourses=[['','All programmes'],...courses];
  const historyName=id=>byId.get(id)?.name||'Former student';
  const userName=id=>state.users.find(u=>u.id===id)?.name;
  const courseName=c=>c||'Undecided';
  const isDue=l=>isOpen(l)&&((l.next&&l.next<=state.today)||(!l.next&&l.stage==='New')||(!l.next&&l.preferred&&l.preferred<=state.today));
  const queue=()=>state.leads.filter(isDue).sort((a,b)=>(a.next||a.preferred||state.today).localeCompare(b.next||b.preferred||state.today)||String(a.created).localeCompare(b.created));
  const mark=(id,day)=>marksMap.get(day)?.get(id)||'Unmarked';
  const total=(list,d,m)=>list.filter(s=>mark(s.id,d)===m).length;
  const ledgerOf=id=>ledger.get(id)||{rows:[],billed:0,paid:0,balance:0};
  const financials=()=>{const values=[...ledger.values()];return {billed:sum(values.map(f=>f.billed)),paid:sum(values.map(f=>f.paid)),due:sum(values.map(f=>Math.max(0,f.balance))),credits:sum(values.map(f=>Math.max(0,-f.balance)))}};
  const recentVisits=()=>state.visits.filter(v=>inIndia(v.created)===state.today).length;
  function sync(s){
    state=s;
    roster=s.students.filter(k=>k.active).sort(alpha);
    profiles=[...s.students].sort(alpha);byId=new Map(profiles.map(k=>[k.id,k]));
    ledger=new Map();inbox=new Map();marksMap=new Map();
    s.fees.forEach(f=>{const a=ledgerOf(f.student);a.rows.push(f);a[f.kind==='Charge'?'billed':'paid']+=Math.round(f.amount*100);a.balance=a.billed-a.paid;ledger.set(f.student,a)});
    s.attendance.forEach(a=>{if(!marksMap.has(a.date))marksMap.set(a.date,new Map());marksMap.get(a.date).set(a.student,a.status)});
    [...s.messages].sort((a,b)=>desc(b,a)).forEach(m=>{if(!inbox.has(m.student))inbox.set(m.student,[]);inbox.get(m.student).push(m)});
    if(!options.attDay)options.attDay=state.today;
    if(!byId.has(options.recipient))options.recipient=[...s.messages].sort(desc).find(m=>byId.has(m.student))?.student||roster[0]?.id||profiles[0]?.id||'';
  }
  function drawMenu(){
    nav.replaceChildren(...Object.entries(sections).map(([id,label])=>{
      const t=jump(id,label,id,'');
      if(current===id)t.setAttribute('aria-current','page');
      const n=id==='leads'?state.leads.filter(l=>l.stage==='New').length:0;
      if(n>0){t.append(' ',node('span','tabcount',n));t.setAttribute('aria-label',label+' '+n+' new')}
      return t;
    }));
  }
  const views={home,leads,students,roll:attendance,fees,text:messages,notices,report:reports,accounts,alerts};
  function render(){
    if(destroyed||!state)return;
    drawMenu();main.replaceChildren(...views[current]());
    if(current==='text'){const thread=main.querySelector('.inbox');if(thread)thread.scrollTop=thread.scrollHeight}
    print.replaceChildren(...printView());
  }
  function lock(v){busy=v;refreshBtn.disabled=v;main.setAttribute('aria-busy',String(v));}
  async function aux(fn){
    if(busy)return;
    try{await fn.call(api)}catch(e){warn.textContent=errText(e)}
  }
  async function refresh({withToast=false,afterWrite=false}={}){
    if(destroyed||busy)return;
    lock(true);warn.textContent='';
    try{
      const s=await api.get();if(destroyed)return;
      sync(s);render();
      if(withToast)notify('School records refreshed');
    }catch(e){
      warn.replaceChildren(afterWrite?'Saved, but the page could not refresh. ':'',errText(e),' ',btn('Try again',()=>refresh(),'link'));
      if(!state)main.replaceChildren(intro('School office','Your records are unavailable. Refresh to try again.'));
    }finally{lock(false)}
  }
  function closeDialog(){
    if(modal.open)modal.close();modal.replaceChildren();
  }
  function display(title,...contents){
    if(destroyed)return;
    if(!modal.open)opener=document.activeElement;
    modal.replaceChildren(box('row',node('h2',{id:'cm-dialog-title'},title),btn('',()=>{if(!busy)closeDialog()},'icon','close','Close dialog')),...contents);
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;const initial=modal.querySelector('[autofocus],input:not([type=checkbox]):not([readonly]),textarea:not([readonly]),select')||modal.querySelector('button');
    initial?.focus({preventScroll:true});
  }
  modal.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
  const dialogAction=(title,fields,confirm,handler,{danger=false,onBack=null}={})=>{
    const failure=node('div',{class:'failure',role:'alert',tabindex:-1});
    const submit=node('button',{type:'submit',class:danger?'danger':'primary'},confirm);
    const form=node('form',{class:'form',autocomplete:'off'},fields,failure,buttons(btn(onBack?'Back':'Cancel',()=>{if(!busy)(onBack||closeDialog)()}),submit));
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if(busy||submit.disabled)return;
      const data=new FormData(form);
      submit.disabled=true;failure.textContent='';
      try{await handler(Object.fromEntries(data),data)}
      catch(e){failure.textContent=errText(e);failure.focus()}
      finally{submit.disabled=false}
    });
    display(title,form);
    return form;
  };
  function confirm(title,content,action,fields,success,opts={}){
    return dialogAction(title,[content],opts.label||'Confirm',()=>write(action,fields,success,opts),opts);
  }
  async function write(action,fields,success,{after,restore}={}){
    if(busy||destroyed)return;
    lock(true);warn.textContent='';
    let result;
    try{result=await api.post(action,fields);if(result?.ok===false)throw new Error('This change was not saved. Refresh and try again.')}
    finally{lock(false)}
    if(destroyed)return;
    closeDialog();let focusId=restore||opener?.id;const scroll=window.scrollY;
    if(after)after(result);
    await refresh({afterWrite:true});
    if(destroyed)return;
    if(result?.url){invitation(result.url);return}
    const anchor=focusId?document.getElementById(focusId):null;
    (anchor&&page.contains(anchor)?anchor:main).focus({preventScroll:true});
    window.scrollTo(0,scroll);notify(success)
  }
  function filterSelect(key,label,items){
    const field=choice(key,label,items,options[key],e=>{
      options[key]=e.target.value;render();main.querySelector('[name="'+key+'"]')?.focus({preventScroll:true});
    });
    return field;
  }
  function search(key,label,placeholder){
    const el=input(key,label,options[key],{type:'search',placeholder,oninput:e=>{
      const target=e.target,sel=target.selectionStart;options[key]=target.value;render();
      const s=main.querySelector('[name="'+key+'"]');s?.focus({preventScroll:true});s?.setSelectionRange(sel,sel)
    }});
    el.classList.add('search');return el;
  }
  const includes=(query,...values)=>values.join(' ').toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  function stats(){
    const {paid,due,billed}=financials(),n=roster.length,v=total(roster,state.today,'Present'),pending=total(roster,state.today,'Unmarked');
    const leads=state.leads.filter(isOpen).length;
    return box('grid stats',
      metric('roll','Present today',v+' / '+n,pending+' unmarked · '+(n-v-pending)+' absent',v,n),
      metric('leads','Open enquiries',leads,state.leads.filter(l=>l.stage==='New').length+' new · '+queue().length+' due',leads,state.leads.length,'sky'),
      metric('fees','Payments recorded',rs(paid),rs(due)+' outstanding',paid,billed,'sun'));
  }
  function classList(){
    if(!roster.length)return empty('Add a student to start the class register.','students');
    return courses.filter(c=>roster.some(k=>k.course===c)).map(c=>{
      const kids=roster.filter(k=>k.course===c),n=total(kids,state.today,'Present');
      return box('classRow',row(b(c),small(n+' of '+kids.length+' present')),bar(n,kids.length,c+' present'));
    });
  }
  function firstSteps(){
    if(!admin)return null;
    const families=state.users.some(a=>a.role==='parent'&&a.active&&a.claimed);
    const staff=state.users.some(a=>a.role==='staff'&&a.active&&a.claimed);
    if(families&&staff&&state.alerts.subscribers>0)return null;
    const instructions=[
      ['Add a student','students',roster.length>0],
      ['Invite a parent','accounts',families],
      ['Invite staff','accounts',staff],
      ['Set up a school device','alerts',state.alerts.subscribers>0]
    ];
    return card(row(h2('Set up your school'),small(instructions.filter(a=>a[2]).length+' of 4 complete')),
      p('Create one account per person. Check the student and guardian before sending a private invitation. An invitation counts when the recipient activates it.'),
      box('launch-steps',instructions.map(([label,view,done],i)=>btn((done?'✓ ':i+1+'. ')+label,()=>go(view),done?'done':''))));
  }
  function home(){
    const follow=queue(),n=follow.length,open=total(roster,state.today,'Unmarked');
    const action=n?btn('Review next enquiry',()=>editLead(follow[0]),'yellow','arrow'):roster.length?jump('roll','Open register','roll','yellow'):jump('students','View students','students','yellow');
    return [
      intro('School overview',dateText(state.today,true)+' · Kuntloor',jump('report','View report','report','')),
      box('banner',box('',box('cap','Today at Childmate'),h2(n?plural(n,'follow-up')+(n===1?' is':' are')+' due':'No follow-ups due'),
        p(!roster.length?'Add your first class to start taking attendance.':open?plural(open,'attendance entry','attendance entries')+' still to mark.':'Today’s attendance is complete.'),action),illustration()),
      ...(admin?[firstSteps()].filter(Boolean):[]),
      stats(),
      box('grid split',
        card(row(h2('Follow-up queue'),jump('leads','All enquiries','arrow')),box('list',n?follow.slice(0,4).map(l=>leadItem(l,true)):empty('New family enquiries and due follow-ups will appear here.','leads'))),
        card(row(h2('Class register'),jump('roll','Attendance','arrow')),classList())),
      box('grid split',
        card(row(h2('School notices'),jump('notices','All notices','arrow')),box('list',state.notices.length?[...state.notices].sort(desc).slice(0,3).map(n=>box('item',box('',b(n.title),p(n.course||'All programmes',' · ',n.date?dateText(n.date):when(n.created))))):empty('Share events and updates with families.','notices'))),
        card(row(h2('Website activity'),jump('alerts','Manage alerts','arrow')),mini([['Recent visits today',recentVisits()],['Subscribed devices',state.alerts.subscribers]]),small('From the last 100 recorded visits. Visits are not unique visitors.')) )
    ];
  }
  function leadItem(l,short=false){
    const due=l.next||l.preferred;
    const call=String(l.phone||'').replace(/[^+0-9]/g,'');
    return box('item',box('wrapbox',b(l.name||'Family enquiry'),p(courseName(l.course),' · ',l.topic),small(
      !short&&call?[node('a',{href:'tel:'+call},l.phone),' · ']:null,
      due&&isOpen(l)?(l.next?'Follow up ':'Preferred ')+dateText(due):when(l.created)
    )),buttons(status(l.stage),isDue(l)&&l.stage!=='New'?badge('Due','hot'):null,btn('Review',()=>editLead(l),'','','Review enquiry from '+l.name)));
  }
  function leads(){
    const shown=state.leads.filter(l=>(!options.leadStage||(options.leadStage==='due'?isDue(l):l.stage===options.leadStage))&&includes(options.leadQuery,l.name,l.phone,l.course,l.topic)).sort((a,b)=>Number(isDue(b))-Number(isDue(a))||desc(a,b));
    return [intro('Admissions enquiries','Track website requests, phone calls and walk-ins.',add('Add enquiry',()=>editLead())),
      card(h2('Enquiry stages'),mini(stages.map(s=>[s,state.leads.filter(l=>l.stage===s).length]))),
      card(box('filters',search('leadQuery','Find an enquiry','Parent, phone or topic'),filterSelect('leadStage','Stage',[['','All stages'],['due','Due for review'],...stages]),badge(plural(shown.length,'enquiry','enquiries'),'cool')),
        box('list',shown.length?shown.map(l=>leadItem(l)):empty('No matching enquiries.','leads')))];
  }
  function editLead(l={}){
    dialogAction(l.id?'Review enquiry':'Add enquiry',[
      l.created?small('Received '+when(l.created)):null,
      input('name','Parent or guardian',l.name,{required:true}),
      input('phone','Phone number',l.phone,{type:'tel',minlength:7,maxlength:18,required:true,pattern:'[+0-9 \\-]{7,18}',title:'7 to 18 characters using digits, +, spaces or hyphens'}),
      input('topic','Enquiry topic',l.topic??'Admissions',{required:true}),
      box('pair',choice('course','Programme',[['','Undecided'],...courses],l.course),choice('stage','Stage',stages,l.stage||'New')),
      box('pair',input('preferred','Preferred visit (optional)',l.preferred,{type:'date'}),input('next','Follow-up date (optional)',l.next,{type:'date'})),
      textarea('note','Staff notes (optional)',l.note,{maxLength:500,rows:3}),
      small('Enrolled is a tracking label. Create the student record separately in Students.')
    ],'Save enquiry',a=>write('lead',{...(l.id?{id:l.id}:{}),...a},'Enquiry saved'));
  }
  function students(){
    const shown=profiles.filter(k=>(!options.studCourse||k.course===options.studCourse)&&(!options.studStatus||k.active===(options.studStatus==='active'))&&includes(options.studQ,k.name,k.course));
    return [intro('Student register','Manage class lists and open a student’s records.',add('Add student',()=>editStudent())),
      card(box('filters',search('studQ','Find a student','Name or programme'),filterSelect('studCourse','Programme',allCourses),filterSelect('studStatus','Enrolment',[['active','Active'],['inactive','Inactive'],['','All students']])),
        small(plural(shown.length,'student')),box('list',shown.length?shown.map(k=>box('item',box('wrapbox',b(k.name),p(k.course,' · ',k.active?mark(k.id,state.today)+' today':'Inactive')),
          buttons(btn('Message',()=>showThread(k),'','','Message family of '+k.name),btn('Fees',()=>feeDetails(k),'','','Fees for '+k.name),btn('Edit',()=>editStudent(k),'','edit','Edit '+k.name)))):empty('No matching students. Add a student or change the filters.','students')))];
  }
  function editStudent(k={}){
    dialogAction(k.id?'Edit student':'Add student',[
      input('name','Student name',k.name,{required:true}),
      choice('course','Programme',courses,k.course),
      checkbox('active','Active student',k.active??true),
      small('Inactive students leave the attendance list. Their existing records remain in the school office.'),
      admin&& !k.id?note('After saving, use Accounts to invite a parent and link the student.'):null
    ],'Save student',a=>write('student',{...(k.id?{id:k.id}:{}),...a,active:a.active==='on'},'Student saved'));
  }
  function attendance(){
    const d=options.attDay,list=roster.filter(k=>!options.attCourse||k.course===options.attCourse);
    const unmarked=list.filter(k=>mark(k.id,d)==='Unmarked');
    const chooseDay=input('registerDay','Register date',d,{type:'date',max:state.today,required:true,onchange:e=>{
      if(!e.target.value||!e.target.checkValidity()){e.target.reportValidity();e.target.value=d;return}
      options.attDay=e.target.value;render();main.querySelector('[name=registerDay]').focus({preventScroll:true});
    }});
    function markRemaining(){
      confirm('Complete the register?',p('Mark '+plural(unmarked.length,'remaining student')+' present for '+(options.attCourse||'all programmes')+' on '+dateText(d)+'. Existing marks stay unchanged.'),'attendance',{date:d,entries:unmarked.map(k=>({student:k.id,status:'Present'}))},'Register updated',{label:'Mark present'});
    }
    return [intro('Attendance','Each mark saves immediately. Choose Unmarked to clear an entry.'),
      card(box('filters',filterSelect('attCourse','Programme',allCourses),chooseDay,unmarked.length?btn('Mark remaining present',markRemaining,'primary'):list.length?badge('Register complete'):null),
        mini(marks.map(s=>[s,total(list,d,s)]))),
      card(h2(dateText(d,true)),box('list',list.length?list.map((k,i)=>{
        const bar=box('attendance');bar.setAttribute('role','group');bar.setAttribute('aria-label','Attendance for '+k.name);
        marks.forEach((s,j)=>{
          const value=mark(k.id,d)===s;
          const action=btn(s,async()=>{
            if(busy||value)return;
            action.disabled=true;
            try{await write('attendance',{date:d,entries:[{student:k.id,status:s}]},k.name+' · '+s,{restore:action.id})}
            catch(e){warn.textContent=errText(e);notify('Attendance was not saved. '+errText(e));action.disabled=false}
          },['','abs','blank'][j]);
          action.id='cm-mark-'+i+'-'+j;action.setAttribute('aria-pressed',String(value));bar.append(action);
        });
        return box('item',box('wrapbox',b(k.name),p(k.course)),bar);
      }):empty('No active students in this selection.','roll')))];
  }
  function amountDue(n){return badge(n>0?rs(n)+' due':n<0?rs(-n)+' credit':'No balance',n>0?'warm':'')}
  function fees(){
    const f=financials();
    const list=profiles.filter(k=>{const n=ledgerOf(k.id).balance;return includes(options.feeQ,k.name,k.course)&&(!options.feeStatus||(options.feeStatus==='due'?n>0:options.feeStatus==='credit'?n<0:n===0))});
    return [intro('Fee ledger','Manual records only. No online payment is taken.',admin&&profiles.length?add('Record entry',()=>feeForm()):null),
      card(h2('All recorded fees'),mini([['Charges',rs(f.billed)],['Payments',rs(f.paid)],['Outstanding',rs(f.due)],['Account credits',rs(f.credits)]]),!admin?small('Only administrators can record entries.'):null),
      card(box('filters',search('feeQ','Find a student','Name or programme'),filterSelect('feeStatus','Balance',[['','All accounts'],['due','Outstanding'],['paid','Zero balance'],['credit','Credit']])),
        box('list',list.length?list.map(k=>{const a=ledgerOf(k.id);return box('item',box('wrapbox',b(k.name),p(k.course,k.active?'':' · Inactive',' · ',rs(a.paid)+' paid')),buttons(amountDue(a.balance),btn('Details',()=>feeDetails(k),'','','Details for '+k.name)))})
          :empty('No matching accounts. Student records appear here after enrolment.','fees')))];
  }
  function feeDetails(k){
    const a=ledgerOf(k.id);
    display('Fee history',box('form',row(b(k.name+' · '+k.course),amountDue(a.balance)),small('Manual ledger · No funds move through this portal.'),
      box('log',a.rows.length?[...a.rows].sort((a,b)=>b.date.localeCompare(a.date)).map(r=>box('item',box('wrapbox',b(r.kind),p(dateText(r.date)),r.note?small(r.note):null),b(rs(Math.round(r.amount*100))))):empty('No charges or payments recorded.','fees')),
      buttons(btn('Message',()=>{closeDialog();showThread(k)}),admin?add('Record entry',()=>feeForm({student:k.id})):null)));
  }
  function feeForm(previous={}){
    dialogAction('Record fee entry',[
      note('Manual ledger only. Use Payment only after the school has received the money.','warning'),
      choice('student','Student',[['','Choose student'],...profiles.map(k=>[k.id,k.name+' · '+k.course+(k.active?'':' · Inactive')])],previous.student||'',null,{required:true}),
      box('pair',choice('kind','Entry type',['Charge','Payment'],previous.kind),input('amount','Amount in rupees',previous.amount,{type:'number',inputmode:'decimal',min:'0.01',step:'0.01',required:true})),
      input('date','Entry date',previous.date||state.today,{type:'date',max:state.today,required:true}),
      textarea('note','Description visible to family (optional)',previous.note,{maxLength:500,rows:3})
    ],'Review entry',a=>{
      const k=byId.get(a.student),n=Math.round(Number(a.amount)*100);
      if(!k||!Number.isSafeInteger(n)||n<1)throw Error('Choose a student and enter a positive amount.');
      const prior=ledgerOf(k.id).balance;
      confirm('Confirm '+a.kind.toLowerCase(),box('form',box('confirm',b(k.name+' · '+k.course),a.kind+' · '+rs(n),dateText(a.date),a.note),
        row('Current balance',amountDue(prior)),row('After entry',amountDue(prior+(a.kind==='Charge'?n:-n))),
        note('This adds an entry to the family’s fee history. No money will be collected.','warning')),
        'fee',{...a,amount:n/100},'Fee entry recorded',{label:'Confirm '+a.kind.toLowerCase(),onBack:()=>feeForm(a)});
    });
  }
  function showThread(k){options.recipient=k.id;go('text')}
  function messages(){
    const introLine=intro('Parent messages','Private portal conversations with all linked guardians of a student.');
    if(!profiles.length)return [introLine,card(empty('Add a student before starting a conversation.','text'))];
    const k=byId.get(options.recipient)||profiles[0];
    const thread=inbox.get(k.id)||[];
    const records=[...profiles].sort((a,b)=>String(inbox.get(b.id)?.at(-1)?.created||'').localeCompare(String(inbox.get(a.id)?.at(-1)?.created||'')));
    const selector=choice('recipient','Choose conversation',records.map(s=>[s.id,s.name+' · '+s.course+(s.active?'':' · Inactive')]),k.id,e=>{
      options.recipient=e.target.value;render();main.querySelector('[name=recipient]').focus({preventScroll:true});
    });
    const log=box('inbox',thread.length?thread.map(m=>box('bubble '+(m.role==='parent'?'':'school'),
      b(m.author||roles[m.role]||'School'),small(' · '+when(m.created)),node('p','story',m.body))):empty('No messages in this conversation.','text'));
    log.tabIndex=0;log.setAttribute('role','region');log.setAttribute('aria-label','Message history for '+k.name);
    return [introLine,card(box('filters',selector,btn('Write message',()=>compose(k),'primary','text')),log,small('Refresh to check for replies.'))];
  }
  function compose(k,body=''){
    dialogAction('Message family',[note('This goes to all linked guardians of '+k.name+' ('+k.course+').'),textarea('body','Message',body,{required:true,rows:6})],'Review message',a=>{
      if(!formValue(a.body))throw Error('Enter a message.');
      confirm('Send to all guardians?',box('stack',b(k.name+' · '+k.course),box('story note',a.body)),'message',{student:k.id,body:a.body.trim()},'Message posted to the family portal',{label:'Send message',onBack:()=>compose(k,a.body)})
    });
  }
  function notices(){
    const list=[...state.notices].sort(desc).filter(n=>!options.noticeCourse||!n.course||options.noticeCourse===n.course);
    return [intro('School notices','Publish updates or dated events for all families or one programme.',add('New notice',()=>addNotice())),
      card(box('filters',filterSelect('noticeCourse','Audience',allCourses)),box('list',list.length?list.map(n=>node('article','item',box('wide stack',row(box('wrapbox',h2(n.title),small('Published '+when(n.created))),badge(n.course||'All families','cool')),
        n.date?b('Event · '+dateText(n.date,true)):null,node('p','story',n.body),buttons(btn('Remove notice',()=>confirm('Remove this notice?',box('stack',b(n.title),p('Families will no longer see this update in the portal.')),'removeNotice',{id:n.id},'Notice removed',{label:'Remove notice',danger:true}),'link','','Remove notice '+n.title))))):empty('No notices for this audience.','notices')))];
  }
  function addNotice(a={}){
    dialogAction('New school notice',[input('title','Title',a.title,{required:true,maxLength:100}),
      choice('course','Audience',[['','All families'],...courses],a.course),input('date','Event date (optional)',a.date,{type:'date'}),
      textarea('body','Notice',a.body,{required:true,rows:5}),small('The notice will be visible immediately. Avoid individual student details.')],
      'Review notice',data=>confirm('Publish notice?',box('stack',b(data.title),small((data.course||'All families')+(data.date?' · '+dateText(data.date):'')),box('story note',data.body)),'notice',data,'Notice published',{label:'Publish',onBack:()=>addNotice(data)}));
  }
  function accounts(){
    if(!admin)return [intro('Access restricted','Only administrators can manage accounts.')];
    const list=state.users.filter(u=>(!options.accountRole||u.role===options.accountRole)&&includes(options.accountQ,u.name,u.username,...(u.students||[]).map(historyName))).sort(alpha);
    return [intro('School accounts','Invite parents and colleagues. Check each family link before granting access.',add('Invite user',()=>manageAccount())),
      card(box('filters',search('accountQ','Find account','Name, username or student'),filterSelect('accountRole','Role',[['','All roles'],...Object.entries(roles)])),
        box('list',list.length?list.map(u=>box('item',box('wrapbox',b(u.name),p('@'+u.username+' · '+roles[u.role]),u.role==='parent'?small((u.students||[]).map(historyName).join(', ')||'No linked students'):null),
          buttons(!u.active?badge('Disabled','hot'):u.claimed?badge('Active'):badge('Setup pending','warm'),u.id===api.user.id?badge('You','cool'):[
            btn('Manage',()=>manageAccount(u),'','','Manage account for '+u.name),
            u.active?btn('New link',()=>confirm('Replace setup link?',box('stack',b(u.name+' · @'+u.username),note('This resets access and invalidates the previous setup link. Verify the recipient before sharing a new link.','warning')),'reinvite',{id:u.id},'New link created',{label:'Reset access',danger:true}),'link','','New link for '+u.name):null
          ]))):empty('No matching accounts.','accounts')))];
  }
  function manageAccount(u=null,prefill={}){
    const old=!!u,role=old?u.role:prefill.role||'parent';
    const checked=prefill.students||u?.students||[];
    const records=profiles.filter(k=>k.active||checked.includes(k.id));
    const picker=node('fieldset',{},node('legend',{},'Linked students'),records.length?records.map(k=>checkbox('students',k.name+' · '+k.course+(k.active?'':' · Inactive'),checked.includes(k.id),k.id)):p('Create a student first to invite their parent.'));
    const explanation=note('');
    const adjust=r=>{picker.hidden=r!=='parent';picker.disabled=picker.hidden;explanation.textContent=r==='parent'?'Parents can see the fee history, attendance and conversations of all linked children. Verify guardianship before sharing.':r==='admin'?'Administrators can see school records, record fees, and manage other users.': 'Staff can read school and fee records, manage classes, contact families and update enquiries.'};
    adjust(role);
    dialogAction(old?'Manage access':'Invite user',[
      old?[b(u.name+' · @'+u.username),badge(roles[role],'cool'),checkbox('active','Account enabled',prefill.active??u.active)]:[
        input('name','Full name',prefill.name,{required:true}),input('username','Username',prefill.username,{required:true,minlength:3,maxlength:48,pattern:'[a-z0-9][a-z0-9._\\-]{2,47}',autocapitalize:'none',spellcheck:'false',title:'Use 3–48 lowercase letters, numbers, dots, underscores or hyphens. Begin with a letter or number.'}),
        small('3–48 lowercase letters, numbers, dots, underscores or hyphens. Start with a letter or number.'),
        choice('role','Access level',Object.entries(roles),role,e=>adjust(e.target.value))
      ],explanation,picker
    ],'Review access',(a,fd)=>{
      const r=old?u.role:a.role,studentIds=r==='parent'?fd.getAll('students'):[];
      if(r==='parent'&&!studentIds.length)throw Error('Link at least one student to this parent.');
      const data=old?{id:u.id,active:a.active==='on',students:studentIds}:{name:a.name.trim(),username:a.username.trim(),role:r,students:studentIds};
      const removing=old&&!data.active;
      confirm(old?'Change access?':'Create private invitation?',box('stack',
        b((old?u.name:data.name)+' · @'+(old?u.username:data.username)),badge(roles[r],'cool'),
        r==='parent'?p('Students · '+studentIds.map(id=>historyName(id)+' ('+byId.get(id)?.course+')').join(', ')):null,
        note(old?(removing?'This account will be disabled.':'This account will have access with the settings shown above.'):'A private setup link valid for 48 hours will be shown once. Share it directly with the verified recipient.','warning')),
        old?'access':'invite',data,old?'Account access updated':'Invitation created',
        {label:old?(removing?'Disable account':'Save access'):'Create invitation',danger:removing,onBack:()=>manageAccount(u,data)});
    });
  }
  function invitation(url){
    const area=node('textarea',{readonly:true,rows:4,spellcheck:false,wrap:'soft'});area.value=String(url);
    const feedback=node('span',{class:'copyNote',role:'status'});
    display('Private setup link',box('form',note('This link is valid for 48 hours. Share it privately with the verified recipient only. It will disappear when this window closes.','warning'),
      field('One-time link',area),feedback,buttons(btn('Done',closeDialog),btn('Copy link',async()=>{
        try{await navigator.clipboard.writeText(area.value);feedback.textContent='Setup link copied. Share it privately.'}
        catch{area.focus();area.select();feedback.textContent='Link selected. Use your device’s Copy command.'}
      },'primary','copy'))));
  }
  let pushResult='',pushInfo,shown=false;
  const updateHistory=()=>{if(current==='alerts'&&!modal.open&&!document.hidden)refresh()};
  const deviceEvent=e=>{
    if(e.data?.type==='childmate-alert-click'){updateHistory();return}
    if(e.data?.type!=='childmate-notification-shown')return;
    shown=true;
    pushResult='This browser displayed a Childmate alert. Check your notification centre.';
    if(pushInfo?.isConnected)pushInfo.textContent=pushResult;
  };
  function alerts(){
    pushInfo=node('p',{role:'status'},pushResult);
    async function toggle(fn){
      if(busy)return;lock(true);
      shown=false;
      const disabling=fn===api.disablePush;
      pushInfo.textContent=disabling?'Turning off alerts…':fn===api.enablePush?'Choose Allow when prompted. Then we’ll send a test…':'Sending a test…';
      try{
        await fn.call(api);
        if(!shown)pushResult=disabling?'Alerts are off on this device.':'Test sent. Check this device’s notifications. If it hasn’t appeared, check your phone settings before sending another test.';
      }
      catch(e){pushResult=errText(e)}
      finally{lock(false)}
      pushInfo.textContent=pushResult;
      await refresh();
    }
    const statusText=node('span',{role:'status'},'Checking this device…');
    const enable=btn('Enable on this device',()=>toggle(api.enablePush),'primary','alerts');
    const test=btn('Send test alert',()=>toggle(api.testPush));
    const disable=btn('Disable on this device',()=>toggle(api.disablePush));
    const guidance=p('Use your own phone. Tap Enable on this device, then Allow. We’ll send one test notification to this browser.');
    const install=box('tip',small('On Android, open the portal in Chrome. On iPhone, use Safari → Share → Add to Home Screen. Open the saved app, sign in and choose Alerts.'));
    if(api.deviceStatus)api.deviceStatus().then(mode=>{
      const enabled=mode==='enabled';
      enable.hidden=enabled||mode==='unsupported';
      test.hidden=disable.hidden=!enabled;
      guidance.hidden=mode!=='off';
      install.hidden=enabled;
      if(enabled)test.classList.add('primary');
      statusText.textContent=({
        enabled:'This device is registered. You can send another test below.',
        off:'Alerts are off on this device. Enable them below to receive website visits.',
        blocked:'Notifications are blocked. Allow them for this site in your phone or browser settings, then return and tap Enable on this device.',
        unsupported:'This browser does not support push alerts. On iPhone, open the portal from your Home Screen.'
      })[mode]||'Refresh to check this device again.';
    }).catch(()=>{statusText.textContent='Could not check this device. Refresh and try again.'});
    return [intro('Website alerts','Get a notification when someone visits the school website.'),
      card(h2('Notifications'),api.deviceStatus?box('tip',statusText):null,
        guidance,buttons(enable,test,disable),pushInfo,install,
        mini([['Subscribed devices',state.alerts.subscribers],['Visits today in recent history',recentVisits()]]),
        small('The device count covers the whole school. Disable alerts before sharing your phone.')),
      card(h2('School WhatsApp'),p(state.alerts.whatsapp||'No number on file'),
        state.alerts.configured?small('From the receiving phone, send START to the school’s authorised API sender to open a daily alert window. Send STOP to opt out. Free usage and rate limits apply.'):
          small('Automatic alerts require a separate WhatsApp Business API sender. Use browser alerts while setup is pending. Families can still message the school from the website.')),
      card(h2('Recent site visits'),p('Up to 100 visits. To avoid duplicate alerts, repeat openings in the same tab count once every 30 minutes.'),
        box('log',state.visits.length?[...state.visits].sort(desc).map(v=>box('item',datum('clock','Website visit'),small(when(v.created)))):empty('No visits recorded yet.','alerts')))];
  }
  function printView(){
    const {paid,billed,due,credits}=financials();
    const reportRows=courses.map(c=>{
      const selected=roster.filter(k=>k.course===c);
      return [c,selected.length,...marks.map(m=>total(selected,state.today,m))];
    });
    return [h2('Childmate Play School · Office summary'),p('Kuntloor · '+dateText(state.today,true)+(api.pilot?' · School pilot':'')+' · Staff only'),
      h2('Attendance today'),table(['Programme','Active',...marks],reportRows),h2('Admissions'),table(['Stage','Enquiries'],stages.map(stage=>[stage,state.leads.filter(l=>l.stage===stage).length])),
      p(plural(queue().length,'follow-up')+' due'),h2('All recorded fees'),table(['Charges','Payments','Outstanding','Credits'],[[rs(billed),rs(paid),rs(due),rs(credits)]]),
      h2('Recent website activity'),p(plural(recentVisits(),'visit')+' today among the last 100 events. Repeat visits are included.')];
  }
  function reports(){
    const f=financials();
    return [intro('Office reports','Attendance for '+dateText(state.today)+'. Enquiry and fee totals cover the available records.',btn('Print summary',()=>window.print(),'primary','print')),
      stats(),
      box('grid split',
        card(h2('Admissions by stage'),box('list',stages.map(s=>box('item',b(s),badge(state.leads.filter(l=>l.stage===s).length,'cool'))))),
        card(h2('Attendance by class'),classList())),
      card(h2('Fee totals'),mini([['Charges',rs(f.billed)],['Payments',rs(f.paid)],['Outstanding',rs(f.due)],['Credits',rs(f.credits)]])),
      card(row(h2('Recent visits'),jump('alerts','Visit history','arrow')),p(plural(recentVisits(),'visit')+' today among the last 100 events. Repeat visits are included.'))];
  }
  main.replaceChildren(intro('School office','Loading school records…'));
  if(api.deviceStatus){
    window.addEventListener('childmate-visit',updateHistory);
    navigator.serviceWorker?.addEventListener?.('message',deviceEvent);
  }
  refresh();
  return ()=>{
    window.removeEventListener('childmate-visit',updateHistory);
    if(api.deviceStatus)navigator.serviceWorker?.removeEventListener?.('message',deviceEvent);
    destroyed=true;clearTimeout(timer);closeDialog();page.remove();state=null
  };
}
