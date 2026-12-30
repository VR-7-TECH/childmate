'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const icon=name=>'<svg class="ic '+name+'" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
const t=(en,local)=>telugu?local:en, say=pair=>t(...pair);
const heading=str=>'<h2 id="dialogTitle">'+str+'</h2>';
const action=(key,label,glyph='arrow-right',kind='primary')=>'<button type="button" class="btn '+kind+'" data-do="'+key+'">'+label+icon(glyph)+'</button>';
const more=(key,label,glyph)=>'<button type="button" class="rowitem" data-do="'+key+'">'+icon(glyph)+label+icon('chevron-right')+'</button>';
const linkTo=(href,text,ico='arrow-up-right',download=false,style='outline')=>'<a class="btn '+style+'" href="'+href+'" '+(download?'download':'target="_blank" rel="noopener noreferrer"')+'>'+icon(ico)+text+'</a>';
const indiaDay=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata',day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date());
const friendly=iso=>new Date(iso+'T12:00:00Z').toLocaleDateString(t('en-IN','te-IN'),{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const dial=$('#modal'), panel=$('#panel'),nav=$('#nav'), burger=$('#burger');
const heroShots=[['hero','A girl smiles as she builds a tower of wooden blocks.','చెక్క బొమ్మలతో గోపురం కడుతూ నవ్వుతున్న చిన్నారి.'],...[1,4,0].map(i=>[photos[i][0],photos[i][3],photos[i][4]])];
let telugu=false, course=2, heroIndex=0, galleryIndex=0, mode='', lastFocus;
const resetNavigation=()=>{
 nav.classList.remove('open');burger.setAttribute('aria-expanded','false');burger.innerHTML=icon('menu');
};
burger.onclick=()=>{
 if(nav.classList.contains('open'))return resetNavigation();
 nav.classList.add('open');burger.setAttribute('aria-expanded','true');burger.innerHTML=icon('x');nav.querySelector('a').focus({preventScroll:true});
};
document.addEventListener('click',event=>{
 if(nav.classList.contains('open')&&!event.composedPath().includes(burger)){
  if(nav.classList.contains('open')&&nav.contains(event.target)&&event.target.closest('button'))burger.focus();
  resetNavigation();
 }
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&nav.classList.contains('open')){resetNavigation();burger.focus()}
 if(dial.open&&mode==='gallery'&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();photoStep(e.key==='ArrowRight'?1:-1)}
});
document.addEventListener('focusin',e=>{if(nav.classList.contains('open')&&!$('.bar').contains(e.target))resetNavigation()});
matchMedia('(min-width:976px)').addEventListener('change',resetNavigation);
function releaseMedia(){
 const video=panel.querySelector('video');
 if(!video)return;
 video.pause();
 video.removeAttribute('src');
 video.replaceChildren();
 video.load();
}
function display(markup,k,wide=false){
 if(!dial.open)lastFocus=document.activeElement;
 releaseMedia();mode=k;panel.innerHTML=markup;dial.classList.toggle('wide',wide);
 if(!dial.open)dial.showModal();
 dial.scrollTop=0;$('.close').focus({preventScroll:true});
}
function close(){dial.close()}
$('.close').onclick=close;
dial.addEventListener('click',e=>{if(e.target===dial)close()});
dial.addEventListener('close',()=>{if(dial.open)return;releaseMedia();panel.replaceChildren();mode='';if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})});
function updateHero(delta=0){
 heroIndex=(heroIndex+delta+heroShots.length)%heroShots.length;
 const item=heroShots[heroIndex],img=$('#hero-photo');
 img.srcset=heroIndex?'':'assets/hero-sm.webp 800w,assets/hero.webp 1448w';
 img.src='assets/'+item[0]+'.webp';img.alt=t(item[1],item[2]);
 if(delta)$('#hero-caption').textContent=img.alt;
}
all('[data-hero]').forEach(el=>el.onclick=()=>updateHero(Number(el.dataset.hero)));
function swipe(box,move){
 let x,y;
 box.addEventListener('touchstart',e=>{if(e.touches.length!==1){x=null;return}x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
 box.addEventListener('touchend',e=>{if(x==null)return;const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>55&&Math.abs(dy)<Math.abs(dx)/2)move(dx<0?1:-1);x=null},{passive:true});
}
swipe($('.imagebox'),updateHero);
function renderCourse(){
 const p=programmes[course],photo=photos[[4,7,3,5,1][course]];
 all('#programmes button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===course)));
 $('#details').innerHTML='<h3>'+say(p.full||p.name)+'</h3><p>'+say(p.text)+'</p><aside><b>'+t('Try this at home','ఇంట్లో ఇలా ప్రయత్నించండి')+'</b>'+say(p.idea)+'</aside>'+action('ask:availability:'+course,t('Ask about ','వివరాలు • ')+say(p.name));
 $('#progimg').src='assets/'+photo[0]+'.webp';$('#progimg').alt=t(photo[3],photo[4]);
}
function render(){
 document.documentElement.lang=t('en-IN','te-IN');
 all('[data-te]').forEach(el=>{if(!el.dataset.en)el.dataset.en=el.innerHTML;if(telugu)el.textContent=el.dataset.te;else el.innerHTML=el.dataset.en});
 $('#lang span').textContent=t('తెలుగు','English');$('#lang span').lang=t('te','en');
 $('#lang').setAttribute('aria-label',t('తెలుగులో చదవండి','Read in English'));
 [['.close','Close','మూసివేయి'],['#burger','Menu','మెనూ'],['.floating','Ask Childmate on WhatsApp','వాట్సాప్‌లో అడగండి'],['[data-hero="-1"]','Previous photo','ముందు ఫొటో'],['[data-hero="1"]','Next photo','తర్వాతి ఫొటో'],['[data-do="qr"]','Instagram QR code','ఇన్‌స్టాగ్రామ్ క్యూఆర్ కోడ్'],['#nav','Main','ప్రధాన మెనూ'],['#programmes','Programmes','తరగతులు']].forEach(([q,en,te])=>$(q).setAttribute('aria-label',t(en,te)));
 $('#programmes').innerHTML=programmes.map((p,i)=>'<button data-do="programme:'+i+'" aria-controls="details">'+say(p.name)+'</button>').join('');renderCourse();
 $('#gallery').innerHTML=[1,3,5,6,4].map(i=>{
 const [file,en,te,d,td]=photos[i];
 return '<button data-do="gallery:'+i+'"><img class="cover" loading="lazy" src="assets/'+file+'.webp" alt="'+t(d,td)+'"><span>'+t(en,te)+icon('expand')+'</span></button>'
 }).join('');
 const opened=all('#faqs details').map(el=>el.open);
 $('#faqs').innerHTML=faqs.map(([q,a,key],i)=>'<details '+(opened[i]?'open':'')+'><summary>'+say(q)+icon('plus')+'</summary><p>'+say(a)+'</p>'+action('ask:'+key,say(topics[key][0]),'arrow-right','txt')+'</details>').join('');
 updateHero();
}
$('#lang').onclick=()=>{telugu=!telugu;render()};
$('#year').textContent=new Date().getFullYear();
function gallery(i){
 galleryIndex=i;
 display(heading(t('Campus gallery','మా స్కూల్ ఫొటోలు'))+'<img class="slide-view" alt=""><div class="row showctrl"><div aria-live="polite" id="caption"></div><div class="arrows"><button class="circle" id="previous" aria-label="'+t('Previous photo','ముందు ఫొటో')+'">'+icon('arrow-left')+'</button><span id="count"></span><button class="circle" id="next" aria-label="'+t('Next photo','తర్వాతి ఫొటో')+'">'+icon('arrow-right')+'</button></div></div>','gallery',true);
 $('#previous').onclick=()=>photoStep(-1);$('#next').onclick=()=>photoStep(1);
 swipe($('.slide-view'),photoStep);photoStep(0);
}
function photoStep(step){
 galleryIndex=(galleryIndex+photos.length+step)%photos.length;
 const [file,en,te,d,td]=photos[galleryIndex];
 $('.slide-view').src='assets/'+file+'.webp';$('.slide-view').alt=t(d,td);
 $('#caption').innerHTML='<h3>'+t(en,te)+'</h3><p>'+t(d,td)+'</p>';
 $('#count').textContent=(galleryIndex+1)+' / '+photos.length;
}
function film(){
 display(heading(t('Childmate school film','చైల్డ్ మేట్ స్కూల్ వీడియో'))+
 '<video playsinline controls preload="metadata" poster="media/poster.webp" aria-label="'+t('Childmate Play School, Telugu school film with English captions','చైల్డ్ మేట్ ప్లే స్కూల్ వీడియో, ఆంగ్ల సబ్‌టైటిల్స్')+'" src="media/school.mp4"><track src="media/english.vtt" kind="captions" label="English" srclang="en" default><track src="media/descriptions.vtt" kind="descriptions" label="Visual descriptions" srclang="en"></video>'+
 '<p class="note">'+t('2025–26 school film • Telugu with English captions. The film mentions Class 2. Please check with Kuntloor for this year’s classes and places.','2025–26 వీడియో • తెలుగు ఆడియో, ఆంగ్ల సబ్‌టైటిల్స్. వీడియోలో రెండో తరగతి ప్రస్తావన ఉంది. ప్రస్తుత తరగతులు, ఖాళీల గురించి కుంట్లూరు స్కూల్‌ను అడగండి.')+'</p>'+
 '<details class="trscript"><summary>'+t('English transcript & scene descriptions','ఆంగ్లంలో వీడియో వివరాలు')+icon('plus')+'</summary><div lang="en">'+transcript+'</div></details><div class="row">'+action('tour',t('Schedule a Tour','సందర్శన కోసం'),'calendar-days')+linkTo('media/school.mp4',t('Open video','వీడియో తెరవండి'),'play')+'</div>','film',true);
 $('video').play().catch(()=>{});
}
const resourcesLink=()=>'<button class="txt back" data-do="portal">'+icon('arrow-left')+t('All parent resources','అన్ని వివరాలు')+'</button>';
const schoolPortal="https://childmate-kuntloor-a5md.onrender.com/";
function portal(){
 display(heading(t('Parent Portal','తల్లిదండ్రుల కోసం'))+'<p>'+t('Sign in to check attendance, fees and messages. New to the portal? Ask the school office for a private invitation. Weekly resources below are open to everyone.','హాజరు, ఫీజు వివరాలు, సందేశాల కోసం మీ ఖాతాతో లాగిన్ అవ్వండి. కొత్త ఖాతా కోసం పాఠశాల కార్యాలయాన్ని సంప్రదించండి. కింది వివరాలు అందరికీ అందుబాటులో ఉంటాయి.')+'</p><div class="row">'+linkTo('portal.html?for=parent',t('Sign in to Parent Portal','తల్లిదండ్రుల లాగిన్'),'users-round',false,'primary')+'</div>'+resources.map(([key,g,en,te])=>more(key,t(en,te),g)).join('')+more('help',t('Ask on WhatsApp','వాట్సాప్‌లో అడగండి'),'chat'),'portal');
}
function mealPlan(){
 display(heading(t('Weekly meal plan','వారపు ఆహార పట్టిక'))+'<div class="choices" id="week" role="group" aria-label="'+t('Day','వారం')+'">'+meals.map(([name],i)=>'<button data-day="'+i+'">'+say(name)+'</button>').join('')+'</div><div id="menu-day" aria-live="polite"></div><p class="note">'+t('The school chart also lists one boiled egg and milk daily. Check with the school about packing food and any allergies or substitutions.','ఆహార పట్టికలో ప్రతిరోజూ ఒక ఉడికించిన గుడ్డు, పాలు కూడా ఉన్నాయి. ఏవి పంపాలి, అలర్జీలు, ప్రత్యామ్నాయాల గురించి స్కూల్‌ను సంప్రదించండి.')+'</p><div class="row">'+action('chart',t('Full chart','పూర్తి పట్టిక'),'image')+action('ask:food',t('Ask about meals','భోజనం వివరాలు'),'chat','outline')+'</div>'+resourcesLink(),'menu');
 const showDay=i=>{
  all('[data-day]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.day)===i)));
  $('#menu-day').innerHTML='<h3>'+say(meals[i][0])+'</h3><div class="food">'+[[t('Breakfast','అల్పాహారం'),1],[t('Snack','చిరుతిండి'),2],[t('Lunch','మధ్యాహ్న భోజనం'),3]].map(([label,n])=>'<div><b>'+label+'</b>'+say(meals[i][n])+'</div>').join('')+'</div>';
 };
 all('[data-day]').forEach(b=>b.onclick=()=>showDay(+b.dataset.day));
 const day=new Date(indiaDay()+'T12:00:00Z').getUTCDay();showDay(day?day-1:0);
}
function poster(key){
 const [title,file,desc]={
 qr:[t('Childmate on Instagram','ఇన్‌స్టాగ్రామ్‌లో చైల్డ్ మేట్'),'instagram','Instagram QR code for @childmate_playschool'],
 chart:[t('School diet chart','పాఠశాల ఆహార పట్టిక'),'meal-plan','Breakfast, snacks and lunch for Monday to Saturday. The full text is in Weekly meal plan.'],
 flyer:[t('Admissions at Kuntloor','కుంట్లూరులో అడ్మిషన్లు'),'admissions','Admissions year-round for Day Care, Play Group, Nursery, LKG and UKG. Air-conditioned digital classrooms, CCTV and transport.'],
 opening:[t('The Kuntloor opening','కుంట్లూరు ప్రారంభోత్సవం'),'brand','Invitation to the Childmate Play School opening on 7 June 2025 at 4 pm in Kuntloor with chief guest Sri Etala Rajender.'],
 }[key];
 const path='assets/'+file+'.webp';
 display(heading(title)+'<img class="poster" alt="'+desc+'" src="'+path+'"><div class="row">'+(key==='qr'?linkTo($('.top .insta').href,'@childmate_playschool','insta',false,'socials'):key==='chart'?action('menu',t('Read by day','రోజువారీ పట్టిక'),'calendar-days'):key==='flyer'?action('ask:availability',t('Ask about places','ఖాళీల గురించి అడగండి'),'chat'):'')+linkTo(path,t('Full size','పూర్తి చిత్రం'),'expand')+linkTo(path,t('Save','డౌన్‌లోడ్'),'download',true)+'</div>','poster',key==='chart'||key==='flyer');
}


function calendar(){
 let chosen=indiaDay(), cursor=new Date(chosen+'T12:00:00Z');cursor.setUTCDate(1);
 display(heading(t('School calendar','స్కూల్ క్యాలెండర్'))+
 '<p>'+t('Pick a day to request a family tour. Dates are shown in India time. The school confirms availability.','స్కూల్ సందర్శన కోసం రోజు ఎంచుకోండి. భారత కాలమానం ప్రకారం తేదీలు. స్కూల్ నుంచి నిర్ధారణ కోసం వేచి ఉండండి.')+
 '</p><div class="row barcal"><button id="earlier" aria-label="'+t('Previous month','గత నెల')+'" class="circle">'+icon('chevron-left')+'</button><h3 id="month" aria-live="polite"></h3><button id="later" aria-label="'+t('Next month','తదుపరి నెల')+'" class="circle">'+icon('chevron-right')+'</button></div><div class="cal"></div><p id="chosen" class="note" aria-live="polite"></p><div class="row"><button class="btn primary" id="request-date">'+t('Request this date','ఈ తేదీని అభ్యర్థించండి')+icon('arrow-right')+'</button>'+action('ask:calendar',t('Ask for term dates','సెలవుల వివరాలు'),'calendar-days','outline')+'</div>'+resourcesLink(),'calendar');
 const draw=()=>{
  $('#month').textContent=cursor.toLocaleDateString(t('en-IN','te-IN'),{year:'numeric',month:'long',timeZone:'UTC'});
  const year=cursor.getUTCFullYear(),m=cursor.getUTCMonth(),today=indiaDay();
  const count=new Date(Date.UTC(year,m+1,0)).getUTCDate();
  let cells=t(['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],['ఆది','సోమ','మం','బుధ','గురు','శుక్ర','శని']).map(s=>'<span>'+s+'</span>').join('')+'<i></i>'.repeat(cursor.getUTCDay());
  for(let d=1;d<=count;d++){
   const iso=new Date(Date.UTC(year,m,d)).toISOString().slice(0,10);
   cells+='<button data-date="'+iso+'" aria-label="'+friendly(iso)+'" aria-pressed="'+(iso===chosen)+'" '+(iso===today?'aria-current="date"':'')+(iso<today?' disabled':'')+'>'+d+'</button>';
  }
  $('.cal').innerHTML=cells;
  $('#earlier').disabled=cursor.toISOString().slice(0,7)<=today.slice(0,7);
  $('#later').disabled=year>=Number(today.slice(0,4))+2&&m===11;
  const sync=()=>{
   $('#chosen').textContent=chosen?friendly(chosen):t('Select a date above.','ఒక తేదీ ఎంచుకోండి.');
   $('#request-date').disabled=!chosen;
  };
  all('[data-date]').forEach(el=>el.onclick=()=>{
   chosen=el.dataset.date;all('[data-date]').forEach(x=>x.setAttribute('aria-pressed',String(x===el)));sync();
  });sync();
 };
 function change(n){cursor.setUTCMonth(cursor.getUTCMonth()+n);chosen='';draw()}
 $('#later').onclick=()=>change(1);$('#earlier').onclick=()=>change(-1);
 $('#request-date').onclick=()=>enquiry('visit',null,chosen);draw();
}
function enquiry(topic='availability',interest=null,preferred=''){
 const visit=topic==='visit';
 display(heading(t('Enquire at Childmate','వివరాలు తెలుసుకోండి'))+
 '<label for="intent">'+t('How can we help?','మీకు ఏ వివరాలు కావాలి?')+'</label><select id="intent">'+Object.keys(topics).map(k=>'<option value="'+k+'">'+say(topics[k][0])+'</option>').join('')+'</select>'+
 '<div class="two"><div><label for="coursepick">'+t('Programme','తరగతి')+'</label><select id="coursepick"><option value="">'+t('Not sure yet','ఇంకా నిర్ణయించలేదు')+'</option>'+programmes.map((p,i)=>'<option value="'+i+'">'+say(p.name)+'</option>').join('')+'</select></div>'+
 '<div id="datewrap"><label for="visitdate">'+t('Preferred date (optional)','తేదీ (ఐచ్ఛికం)')+'</label><input type="date" id="visitdate" min="'+indiaDay()+'"></div></div>'+
 '<div id="timewrap"><label for="timepick">'+t('Preferred time','మీకు అనుకూలమైన సమయం')+'</label><select id="timepick">'+[[t('Flexible','ఏ సమయమైనా')],[t('Morning','ఉదయం')],[t('Afternoon','మధ్యాహ్నం')]].map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></div>'+
 '<div class="box" id="draft" aria-live="polite"></div><div class="row"><a class="btn whatsapp" id="sendwa" target="_blank" rel="noopener noreferrer">'+icon('chat')+t('Open WhatsApp','వాట్సాప్ తెరవండి')+'</a><a class="btn outline" id="email">'+icon('mail')+t('Email','ఇమెయిల్')+'</a><button class="circle" id="copy" aria-label="'+t('Copy message','సందేశాన్ని కాపీ చేయండి')+'">'+icon('copy')+'</button></div><p class="note" id="status" role="status"></p><p class="note">'+t('Prefer to call?','కాల్ చేయండి')+' <a href="tel:+919666222590"><b>+91 9666 222 590</b></a></p>','ask');
 const intent=$('#intent'),date=$('#visitdate'),coursepick=$('#coursepick'),time=$('#timepick'),wa=$('#sendwa'),email=$('#email');
 intent.value=topics[topic]?topic:'availability';coursepick.value=interest??'';if(visit)date.value=preferred;
 function refresh(){
  const key=intent.value,visiting=key==='visit',p=programmes[coursepick.value];
  $('#dialogTitle').textContent=visiting?t('Schedule a Tour','సందర్శన కోసం'):t('Enquire at Childmate','వివరాలు తెలుసుకోండి');
  $('#datewrap').hidden=$('#timewrap').hidden=!visiting;
  const day=visiting&&date.value&&date.validity.valid?friendly(date.value):'';
  const request=day?t('Could we visit the Kuntloor campus on '+day+'? Please confirm if that date works.',day+'న కుంట్లూరు స్కూల్‌కు రావచ్చా? దయచేసి తెలియజేయండి.'):say(topics[key][1]);
  const slot=visiting&&time.value!=='0'?t(' Preferred time — ',' సమయం — ')+time.selectedOptions[0].textContent+'.':'';
  const message=t('Hello Childmate Kuntloor! ','నమస్తే చైల్డ్ మేట్ కుంట్లూరు! ')+(p?t('I’m interested in '+say(p.name)+'. ',say(p.name)+' గురించి తెలుసుకోవాలనుకుంటున్నాను. '):'')+request+slot;
  $('#draft').textContent=message;
  $('#status').textContent=t('Tap Send in your app to notify the school.','స్కూల్‌కు తెలియజేయడానికి మీ యాప్‌లో పంపండి.')+(visiting?t(' Wait for the school to confirm your visit.',' సందర్శన నిర్ధారణ కోసం వేచి ఉండండి.'):'');
  wa.href='https://wa.me/919666222590?text='+encodeURIComponent(message);
  email.href='mailto:Childmatehyd@gmail.com?subject='+encodeURIComponent('Childmate Kuntloor | '+say(topics[key][0]))+'&body='+encodeURIComponent(message);
 }
 panel.querySelectorAll('select,input').forEach(input=>{input.oninput=input.onchange=refresh});
 [wa,email].forEach(el=>el.onclick=e=>{if(intent.value==='visit'&&!date.reportValidity())e.preventDefault()});
 $('#copy').onclick=async()=>{
  if(intent.value==='visit'&&!date.reportValidity())return;
  try{await navigator.clipboard.writeText($('#draft').textContent);$('#status').textContent=t('Copied. Paste into your messaging app and send it to the school.','సందేశం కాపీ అయింది. మీ యాప్‌లో పేస్ట్ చేసి స్కూల్‌కు పంపండి.')}
  catch{const range=document.createRange();range.selectNodeContents($('#draft'));window.getSelection().removeAllRanges();window.getSelection().addRange(range);$('#status').textContent=t('Message selected. Choose Copy to save it.','సందేశం ఎంచుకున్నారు. కాపీ చేయండి.')}
 };refresh();
}
function help(){
 display(heading(t('Ask Childmate','మీ ప్రశ్న అడగండి'))+
 '<p>'+t('Pick a question for a quick answer, or write to our Kuntloor team.','సమాధానం కోసం ఒక ప్రశ్న ఎంచుకోండి. లేదా మా బృందానికి సందేశం పంపండి.')+'</p>'+
 '<div id="questions-list">'+faqs.map(([q],i)=>more('question:'+i,say(q),'message-circle')).join('')+'</div>'+
 '<div class="row">'+action('ask:other',t('Chat on WhatsApp','వాట్సాప్‌లో అడగండి'),'chat','whatsapp')+linkTo('tel:+919666222590',t('Call school','కాల్ చేయండి'),'phone')+'</div>','help');
}
function answer(n){
 const [q,a,topic]=faqs[n];display(heading(say(q))+'<p>'+say(a)+'</p><div class="row">'+action('ask:'+topic,say(topics[topic][0]),'chat','whatsapp')+action('help',t('All questions','అన్ని ప్రశ్నలు'),'arrow-left','outline')+'</div>','answer');
}
function resource(key){
 const [,,en,te]=resources.find(f=>f[0]===key);
 const [body,k,button]={
 fees:[t('Fees depend on the programme and any care or transport you need. Ask for the current fee breakdown, payment schedule and any available concessions.','తరగతి, డే కేర్, రవాణాను బట్టి ఫీజు మారవచ్చు. ప్రస్తుత ఫీజు, చెల్లింపు తేదీలు, రాయితీల గురించి అడగండి.'),'fees',t('Request fee details','ఫీజు వివరాలు అడగండి')],
 bus:[t('School transport is available. Share your neighbourhood with the office to check the nearest stop, timings and charges. Please keep your child’s exact address out of the first message.','స్కూల్ వాహన సౌకర్యం ఉంది. దగ్గరి స్టాప్, సమయాలు, ఛార్జీల కోసం మీ ప్రాంతం పేరు మాత్రమే చెప్పండి.'),'transport',t('Check my route','మా రూట్ అడగండి')],
 playtime:[t('From aiming a ball at a hoop to telling stories with puppets, there are lots of ways to play. Ask the team which games, group activities and clubs are running for your child’s class.','బంతి ఆట నుంచి బొమ్మలతో కథలు చెప్పడం వరకు ఎన్నో కార్యక్రమాలు ఉన్నాయి. మీ చిన్నారి తరగతికి ఏ ఆటలు, క్లబ్‌లు ఉన్నాయో అడగండి.'),'clubs',t('Ask about activities','కార్యక్రమాల వివరాలు')],
 staff:[t('The Kuntloor office can arrange a conversation with your class teacher. Choose your programme and ask for a call.','కుంట్లూరు ఆఫీస్ ద్వారా టీచర్‌తో మాట్లాడవచ్చు. మీ తరగతిని ఎంచుకుని కాల్ కోరండి.'),'teacher',t('Request a teacher call','టీచర్ కాల్ కోరండి')]
 }[key];
 const contacts=key==='staff'?'<p><b>'+t('School office','స్కూల్ ఆఫీస్')+'</b></p><div class="row">'+linkTo('tel:+919666222590','+91 9666 222 590','phone')+linkTo('tel:+918885171426','+91 8885 171 426','phone')+'</div>':'';
 display(heading(t(en,te))+'<p>'+body+'</p>'+contacts+'<div class="row">'+action('ask:'+k,button,'chat')+(key==='bus'?linkTo($('.top .address').href,t('Get directions','స్కూల్ దారి'),'map-pin'):key==='fees'?linkTo('Childmate.pdf',t('Brochure','బ్రోచర్'),'download',true):key==='playtime'?action('gallery:7',t('View photos','ఫొటోలు'),'images','outline'):'')+'</div>'+resourcesLink(),key);
}
function privacy(){
 display(heading(t('Privacy','గోప్యత'))+'<p>'+t('This site prepares enquiries in your browser. To alert the school to visits, it records the time a page opens, without a name, phone number or visitor profile. Visit times are cleared after about seven days. A tab remembers its last alert for 30 minutes to avoid repeats. Hosting providers may process connection logs.','విచారణ సందేశం మీ బ్రౌజర్‌లో తయారవుతుంది. సందర్శనల గురించి స్కూల్‌కు తెలియజేయడానికి పేరు, ఫోన్ నంబర్, వ్యక్తిగత వివరాలు లేకుండా పేజీ తెరిచిన సమయం మాత్రమే నమోదవుతుంది. సుమారు ఏడు రోజుల తర్వాత ఈ సమాచారం తొలగిస్తాము. మళ్లీ అలర్ట్ రాకుండా 30 నిమిషాల పాటు ట్యాబ్‌లో సమయం గుర్తుంటుంది. హోస్టింగ్ సంస్థలు కనెక్షన్ వివరాలు నమోదు చేయవచ్చు.')+'</p><p class="note" role="status" id="visit-receipt" hidden></p><p>'+t('The separate school portal uses a sign-in cookie. Staff can access school records. Parents see only linked children and shared notices. Records are hosted in Singapore. Ask the school office to correct a record or change who has access. Use only fictional details in the demo.','స్కూల్ పోర్టల్‌లో లాగిన్ కోసం కుకీ వాడతాము. సిబ్బందికి స్కూల్ రికార్డులు అందుబాటులో ఉంటాయి. తల్లిదండ్రులకు వారి ఖాతాతో అనుసంధానించిన పిల్లల వివరాలు, నోటీసులు మాత్రమే కనిపిస్తాయి. రికార్డులు సింగపూర్‌లో నిల్వ చేస్తాము. వివరాలు లేదా ఖాతా అనుమతులు మార్చడానికి పాఠశాల కార్యాలయాన్ని సంప్రదించండి. డెమోలో కల్పిత వివరాలనే వాడండి.')+'</p><p>'+t('When you open a draft, your chosen app receives its contents. Tap Send for the school to receive it. WhatsApp, email, Instagram and Google Maps apply their own privacy rules. Keep health details, photos and student documents out of enquiries.','సందేశాన్ని తెరిచినప్పుడు సమాచారం మీరు ఎంచుకున్న యాప్‌కు వెళ్తుంది. మీరు పంపిన తర్వాతే స్కూల్‌కు అందుతుంది. వాట్సాప్, ఇమెయిల్, ఇన్‌స్టాగ్రామ్, గూగుల్ మ్యాప్స్‌కి వేర్వేరు గోప్యతా విధానాలు ఉంటాయి. ఆరోగ్య వివరాలు, ఫొటోలు, పత్రాలు పంపవద్దు.')+'</p><p>'+t('The cover portrait is illustrative. The campus gallery shows the Kuntloor school.','ముఖచిత్రం ఉదాహరణ కోసం. గ్యాలరీలో కుంట్లూరు స్కూల్ ఫొటోలు ఉన్నాయి.')+'</p>'+linkTo('mailto:Childmatehyd@gmail.com','Childmatehyd@gmail.com','mail'),'privacy');showVisitReceipt();
}
document.addEventListener('click',e=>{
 const item=e.target.closest('[data-do]');if(!item)return;
 const [k,arg,idx]=item.dataset.do.split(':');
 switch(k){
 case 'programme':course=+arg;renderCourse();break;
 case 'gallery':gallery(+arg);break;
 case 'tour':enquiry('visit');break;
 case 'ask':enquiry(arg,idx);break;
 case 'film':film();break;
 case 'portal':portal();break;
 case 'menu':mealPlan();break;
 case 'qr':case 'chart':case 'flyer':case 'opening':poster(k);break;
 case 'calendar':calendar();break;
 case 'help':help();break;
 case 'question':answer(+arg);break;
 case 'privacy':privacy();break;
 case 'bus':case 'fees':case 'staff':case 'playtime':resource(k);break;
 }
});
render();


// An empty public event. No user data, credentials or referring URLs.
let visitAcknowledged=false;
function showVisitReceipt(){
 const item=document.getElementById('visit-receipt');
 if(item&&visitAcknowledged){
  item.textContent=t('The school received an anonymous visit time from this tab.','ఈ ట్యాబ్ నుండి సందర్శన సమయం మాత్రమే స్కూల్‌కు అందింది.');
  item.hidden=false;
 }
}
// Only retry the public readiness read during a slow server start.
// The visit itself is posted at most once per page load.
async function waitForOffice(){
 const until=Date.now()+105000;
 for(let attempt=0;attempt<11&&Date.now()<until;attempt++){
  if(attempt){
   if(document.hidden||!navigator.onLine)return false;
   await new Promise(resolve=>setTimeout(resolve,Math.min(1500*2**(attempt-1),12000)));
   if(document.hidden||!navigator.onLine||Date.now()>=until)return false;
  }
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),8500);
  try{
   const r=await fetch(schoolPortal+'readyz',{credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',cache:'no-store',redirect:'error',signal:controller.signal});
   if(r.status===200&&/^text\/plain(?:;|$)/i.test(r.headers.get('content-type')||'')&&(await r.text()).trim()==='Ready')return true;
  }catch{}finally{clearTimeout(timer)}
 }
 return false;
}
// Re-arm just one foreground event if the page was interrupted before posting.
function deferVisit(){
 if(document.visibilityState!=='visible'){
  document.addEventListener('visibilitychange',registerVisit,{once:true});return true;
 }
 if(!navigator.onLine){
  window.addEventListener('online',registerVisit,{once:true});return true;
 }
 return false;
}
async function registerVisit(){
 if(!location.href.startsWith('https://vr-7-tech.github.io/childmate/')||deferVisit())return;
 const key='childmate-last-open',now=Date.now();
 try{
  const last=Number(sessionStorage.getItem(key));
  if(last>0&&last<=now&&now-last<1800000)return;
  sessionStorage.removeItem(key);
 }catch{}
 const ready=await waitForOffice();
 if(deferVisit()||!ready)return;
 fetch(schoolPortal+'api/visit',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',headers:{'Content-Type':'application/json'},body:'{}',keepalive:true})
 .then(async r=>{
  if(!r.ok||(await r.json()).ok!==true)return;
  visitAcknowledged=true;showVisitReceipt();
  try{sessionStorage.setItem(key,String(now))}catch{}
 }).catch(()=>{});
}
registerVisit();
