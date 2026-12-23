'use strict';
const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
let telugu=false;
const t=(en,te)=>telugu?te:en;
const say=pair=>t(...pair);
const programmes=[
  {name:['Day Care','డే కేర్'],
   text:['Care beyond the classroom, with time for rest, familiar routines and play. Tell us the hours you need and ask how we can help your child settle in.','ఆట, విశ్రాంతి, చిన్నారికి అలవాటైన దినచర్యకు అనువుగా సంరక్షణ. మీకు ఏ సమయాల్లో డే కేర్ అవసరమో చెప్పండి. మీ చిన్నారి అలవాటు పడేందుకు ఎలా సహాయపడగలమో కలిసి మాట్లాడుకుందాం.'],
   idea:['Let a favourite teddy join your evening routine. Can your little one show teddy how to get ready for bed?','బొమ్మను కూడా నిద్రకు సిద్ధం చేద్దామా అని మీ చిన్నారిని అడగండి. నిద్రపోయే ముందు ఏం చేస్తారో బొమ్మకు చూపించనివ్వండి.']},
  {name:['Play Group','ప్లే గ్రూప్'],
   text:['A first taste of playing alongside other children. Simple games and shared toys give little ones a chance to try new words, take turns and make friends.','తోటి పిల్లలతో కలసి ఆడుకునే తొలి అనుభవం. బొమ్మలు పంచుకుంటూ, తమ వంతు కోసం ఆగుతూ పిల్లలు కొత్త మాటలు నేర్చుకుంటారు. స్నేహితులను సంపాదించుకుంటారు.'],
   idea:['Roll a soft ball back and forth. Say “my turn” and “your turn”, then let your child lead the game.','మెత్తని బంతిని ఒకరి నుంచి మరొకరికి దొర్లించండి. “నా వంతు”, “నీ వంతు” అంటూ ఆడండి. తర్వాత మీ చిన్నారినే ఆట నడిపించనివ్వండి.']},
  {name:['Nursery','నర్సరీ'],
   text:['Children start noticing patterns in colours, sounds and shapes. Drawing and pretend play give them ways to show what they see and find words for it.','పిల్లలు రంగులు, శబ్దాలు, ఆకారాల్లో పోలికలు గమనిస్తారు. బొమ్మలు వేస్తూ, పాత్రలు పోషిస్తూ తాము చూసిన వాటిని తమ మాటల్లో చెబుతారు.'],
   idea:['Pick a colour and go on a colour hunt together. How many things in your kitchen match that colour?','ఒక రంగును ఎంచుకోండి. మీ వంటగదిలో ఆ రంగులో ఎన్ని వస్తువులు కనిపిస్తాయో ఇద్దరూ కలిసి వెతకండి.']},
  {name:['LKG','ఎల్‌కేజీ'],full:['Lower Kindergarten','లోయర్ కిండర్‌గార్టెన్'],
   text:['Stories become a chance to listen for letter sounds. Sorting and counting help children connect early number ideas to things they can see and touch.','కథలు వింటూ పిల్లలు అక్షరాల శబ్దాలను గుర్తించడం నేర్చుకుంటారు. వస్తువులను వేరు చేసి లెక్కిస్తూ సంఖ్యలను అర్థం చేసుకుంటారు.'],
   idea:['Set the table together. Ask how many plates you need and what happens if one more friend joins you.','ఇద్దరూ కలిసి భోజనానికి పళ్లాలు పెట్టండి. ఎన్ని కావాలి? ఇంకో స్నేహితుడు వస్తే ఎన్ని కావాలి? అని అడగండి.']},
  {name:['UKG','యూకేజీ'],full:['Upper Kindergarten','అప్పర్ కిండర్‌గార్టెన్'],
   text:['Getting ready for primary school means more than letters and numbers. Children also practise explaining an idea, following a sequence and trying a task independently.','ప్రాథమిక పాఠశాలకు సిద్ధమవుతూ పిల్లలు అక్షరాలు, అంకెలతో పాటు తమ ఆలోచనలను వివరించడం, పనులను క్రమంగా చేయడం, సొంతంగా ప్రయత్నించడం నేర్చుకుంటారు.'],
   idea:['Ask your child to tell you how to pack a school bag. Follow the steps they give you, then check together for anything missing.','స్కూల్ బ్యాగ్ ఎలా సర్దాలో మీ చిన్నారిని చెప్పమని అడగండి. చెప్పిన క్రమంలోనే సర్ది ఏమైనా మర్చిపోయారా అని కలిసి చూడండి.']}
];
const photos=[
 ['entrance','Welcome to Kuntloor','మా స్కూల్‌కి స్వాగతం','Look for the reading elephant at our entrance on Road No. 6.','రోడ్ నం. 6లో మా స్కూల్ ప్రవేశద్వారం దగ్గర పుస్తకం చదివే ఏనుగు బొమ్మ కనిపిస్తుంది.'],
 ['room','The classroom','తరగతి గది','Child-sized chairs, an alphabet mat and a digital screen.','చిన్న కుర్చీలు, అక్షరాల మ్యాట్, డిజిటల్ స్క్రీన్ ఉన్న తరగతి గది.'],
 ['puppets','Story time','కథల సమయం','Animal puppets sit beside the round activity table.','గుండ్రటి బల్ల పక్కన జంతువుల చేతి బొమ్మలు.'],
 ['blossom','A tree in bloom','పూల చెట్టు','Dozens of folded paper flowers fill the branches.','కాగితంతో చేసిన రంగురంగుల పూలతో నిండిన చెట్టు.'],
 ['activity','Hands-on play','ఆడుతూ నేర్చుకుందాం','Toy fruit, puzzles and counting beads around a small table.','చిన్న బల్లపై పండ్ల బొమ్మలు, పజిల్స్, లెక్కించడానికి పూసలు.'],
 ['counting','Counting corner','లెక్కల ఆట','Can you spot the numbered cones on the yellow table?','పసుపు రంగు బల్లపై అంకెలు ఉన్న కోన్లు కనిపిస్తున్నాయా?'],
 ['week','Days and numbers','రోజులు, అంకెలు','A pair of colourful caterpillars show the days of the week and numbers up to twenty.','రంగుల గొంగళి పురుగుల బొమ్మలపై వారంలో రోజులు, ఇరవై వరకు అంకెలు.'],
 ['hoop','Time to move','ఆటల వేళ','A low basketball hoop for little hands to aim for.','చిన్నారులు ఆడుకోవడానికి తక్కువ ఎత్తులో బాస్కెట్‌బాల్ రింగ్.']
];
const faqs=[
 [['Can my child join during the year?','మధ్యలో అడ్మిషన్ తీసుకోవచ్చా?'],['Yes, we welcome enquiries throughout the year. Tell us which class you’re considering and when you’d like to start so we can check availability.','అవును. ఏడాది పొడవునా అడ్మిషన్ల గురించి అడగవచ్చు. ఏ తరగతిలో, ఎప్పటి నుంచి చేరాలనుకుంటున్నారో చెబితే ఖాళీల వివరాలు తెలియజేస్తాం.'],'availability'],
 [['Which programme is right for my child?','మా పిల్లలకు ఏ తరగతి సరిపోతుంది?'],['Choose a programme above to see what children explore at each stage. If you’re between two classes, call us to discuss your child’s age, previous school experience and the current entry requirements.','పైన ఉన్న తరగతుల్లో ఒక్కో దానిపై నొక్కి పిల్లలు ఏమేం నేర్చుకుంటారో చూడండి. మీ చిన్నారి వయసు, గతంలో చదివిన తరగతి, ప్రవేశానికి కావాల్సిన అర్హతల గురించి మాతో మాట్లాడండి.'],'class'],
 [['What are the fees and timings?','ఫీజులు, సమయాలు ఎలా ఉంటాయి?'],['Ask for the current fee details and timings for the programme you need. If you’re considering Day Care or transport, include those in your enquiry so you can plan for the full cost.','మీరు ఎంచుకున్న తరగతి ఫీజు, సమయాల వివరాలు మమ్మల్ని అడగండి. డే కేర్ లేదా రవాణా కూడా అవసరమైతే ఆ ఖర్చుల గురించి తెలుసుకోండి.'],'fees'],
 [['Does school transport cover my area?','మా ప్రాంతానికి స్కూల్ వాహనం వస్తుందా?'],['Transport is available. Please check the current routes, pick-up points and charges with us before enrolling. Your locality is enough for an initial enquiry.','రవాణా సౌకర్యం ఉంది. చేరే ముందు రూట్లు, పిల్లలను ఎక్కించుకునే చోటు, ఛార్జీల గురించి మాతో మాట్లాడండి. మొదట మీ ప్రాంతం పేరు చెబితే చాలు.'],'transport'],
 [['Can we visit before applying?','అడ్మిషన్‌కు ముందు స్కూల్ చూడవచ్చా?'],['Yes. Contact us to agree on a time. Bring your child to see the rooms and ask about a typical day, how children settle in and how we stay in touch with families.','తప్పకుండా. ముందుగా మమ్మల్ని సంప్రదించి సమయం ఖరారు చేసుకోండి. మీ చిన్నారితో కలిసి వచ్చి గదులు చూడండి. రోజు ఎలా గడుస్తుందో, కొత్త పిల్లలు ఎలా అలవాటు పడతారో, తల్లిదండ్రులకు ఎలా సమాచారం ఇస్తామో అడగండి.'],'visit']
];
const topics={
 visit:[['Plan a visit','స్కూల్ సందర్శన'],['I’d like to visit the school with my child. Could you suggest a convenient day and time?','మా చిన్నారితో కలిసి స్కూల్‌కి వచ్చి చూడాలనుకుంటున్నాం. ఏ రోజు, ఏ సమయానికి రావచ్చు?']],
 class:[['Choose a programme','తరగతి ఎంపిక'],['Could you help me choose the right class and explain the age requirements?','ఏ తరగతి సరిపోతుందో చెప్పగలరా? ప్రవేశానికి కావాల్సిన వయసు వివరాలు తెలుపగలరా?']],
 availability:[['Admissions & availability','అడ్మిషన్లు, ఖాళీలు'],['Could you tell me about available places, start dates and the documents required for admission?','అడ్మిషన్లకు ఖాళీలు, తరగతులు మొదలయ్యే తేదీ, కావాల్సిన పత్రాల వివరాలు చెబుతారా?']],
 fees:[['Fees & timings','ఫీజులు, సమయాలు'],['Could you share the current fees and timings, including any additional charges?','ప్రస్తుత ఫీజులు, అదనపు ఛార్జీలు, సమయాల వివరాలు చెబుతారా?']],
 transport:[['Transport','రవాణా'],['Could you share the school transport routes, pick-up points and charges?','స్కూల్ రవాణా రూట్లు, పిల్లలను ఎక్కించుకునే చోటు, ఛార్జీల వివరాలు చెబుతారా?']],
 other:[['Another question','మరో ప్రశ్న'],['I have a question for your team.','నాకు ఒక సందేహం ఉంది.']]
};
const modal=$('#modal'),content=$('#modal-content'),menu=$('#nav'),menuBtn=$('#menuButton');
const navLinks=$$('#nav a');
let current=-2, expanded=false, slideTimer, slideshow=false, slide=-1;
function pauseTour(){
 clearTimeout(slideTimer);
 slideshow=false;
 const v=content.querySelector("video");
 if(v) v.pause();
}
function show(html,viewer=false){
 pauseTour();
 modal.classList.toggle('viewer',viewer);
 content.innerHTML=html;
 if(!modal.open) modal.showModal();
 modal.scrollTop=0;
 $('#close-modal').focus({preventScroll:true});
}
modal.addEventListener('close',()=>{ pauseTour(); content.replaceChildren(); });
$('#close-modal').onclick=()=>modal.close();
modal.addEventListener('click',e=>{
 if(e.target!==modal)return;
 const r=modal.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
});
function setMenu(open){
 menu.classList.toggle('open',open);
 menuBtn.setAttribute('aria-expanded',String(open));
 menuBtn.innerHTML=icon(open?'close':'menu');
 menuBtn.setAttribute('aria-label',open?t('Close menu','మెనూ మూసివేయండి'):t('Open menu','మెనూ తెరవండి'));
}
menuBtn.onclick=()=>setMenu(!menu.classList.contains('open'));
document.addEventListener('click',e=>{
 if(!e.composedPath().includes(menuBtn)&&menu.classList.contains('open'))setMenu(false);
 const el=e.target.closest('button');
 if(!el)return;
 const d=el.dataset;
 if('call' in d)phoneDialog();
 if('enquire' in d)enquire(d.enquire,d.course??'');
 if('programme' in d)programmeInfo(Number(d.programme));
 if('photo' in d)tour(Number(d.photo));
 if('tour' in d)tour(-1,true);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menu.classList.contains('open')){setMenu(false);menuBtn.focus()}
 if(!modal.open||!modal.classList.contains('viewer'))return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
});
function setActive(){
 const y=window.scrollY;
 $('.topbar').classList.toggle('scrolled',y>10);
 let index=0;
 navLinks.forEach((a,i)=>{ if($(a.hash).getBoundingClientRect().top<=Math.min(220,innerHeight*.32))index=i });
 if(Math.ceil(y+innerHeight)>=document.documentElement.scrollHeight-3)index=navLinks.length-1;
 if(current!==index){
  navLinks.forEach((a,i)=>i===index?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  current=index;
 }
}
window.addEventListener('scroll',setActive,{passive:true});
window.addEventListener('resize',()=>{if(innerWidth>1050)setMenu(false);setActive()});
function render(){
 document.documentElement.lang=t('en-IN','te');
 document.title=t('Childmate Play School | Kuntloor, Hayathnagar, Hyderabad','చైల్డ్ మేట్ ప్లే స్కూల్ | కుంట్లూరు, హయత్‌నగర్, హైదరాబాద్');
 for(const elem of $$('[data-te]')){
  if(!elem.hasAttribute('data-en'))elem.dataset.en=elem.textContent;
  elem.textContent=t(elem.dataset.en,elem.dataset.te);
 }
 for(const elem of $$('[data-alt]')){
  if(!elem.dataset.original)elem.dataset.original=elem.alt;
  elem.alt=t(elem.dataset.original,elem.dataset.alt);
 }
 $('#language').lang=t('te','en');
 $('#language span').textContent=t('తెలుగు','English');
 $('#language').setAttribute('aria-label',t('తెలుగులో చదవండి','Read in English'));
 $('#close-modal').setAttribute('aria-label',t('Close','మూసివేయండి'));
 $('.header-call').setAttribute('aria-label',t('Call Us','కాల్ చేయండి'));
 menu.setAttribute('aria-label',t('Main','ప్రధాన మెనూ'));
 setMenu(false);
 $('#programme-list').innerHTML=programmes.map((p,i)=>'<button type="button" class="pcard p'+i+'" data-programme="'+i+'" aria-haspopup="dialog"><span class="toy" aria-hidden="true"></span><span class="card-title">'+say(p.name)+'</span><span aria-hidden="true" class="plus">'+icon('plus')+'</span></button>').join('');
 const openQuestions=$$('#questions details').map(d=>d.open);
 $('#questions').innerHTML=faqs.map(([q,a,topic],i)=>'<details '+(openQuestions[i]?'open':'')+'><summary>'+say(q)+icon('plus')+'</summary><p>'+say(a)+'</p><button class="text-link" data-enquire="'+topic+'">'+(topic==='visit'?t('Plan a visit','స్కూల్‌కి రండి'):t('Ask about this','దీని గురించి అడగండి'))+'</button></details>').join('');
 gallery();
 setActive();
}
function gallery(){
 $('#photos').innerHTML=[1,4,5,6,0,2,3,7].map((idx,i)=>{
  const [name,en,te,desc,teDesc]=photos[idx];
  return '<button type="button" data-photo="'+idx+'" aria-label="'+t(en,te)+'" '+(i>=5&&!expanded?'hidden':'')+'><img loading="lazy" src="assets/'+name+'.webp" alt="'+t(desc,teDesc)+'"><span class="expand">'+icon('expand')+'</span></button>';
 }).join('');
 $('#more-photos span').textContent=expanded?t('Show fewer photos','కొన్ని ఫొటోలే చూడండి'):t('View all photos','అన్ని ఫొటోలు');
 $('#more-photos').setAttribute('aria-expanded',String(expanded));
}
$('#more-photos').onclick=()=>{
 const oldTop=$('#more-photos').getBoundingClientRect().top;
 expanded=!expanded;gallery();
 const top=$('#more-photos').getBoundingClientRect().top;
 if(!expanded||top>innerHeight-28)window.scrollBy({top:top-oldTop,behavior:'instant'});
};
function programmeInfo(i){
 const p=programmes[i];
 show('<div class="course-top p'+i+'"><span class="toy"></span><h2 id="modal-heading">'+say(p.name)+'</h2></div>'+
 '<div class="panel">'+(p.full?'<p><strong>'+say(p.full)+'</strong></p>':'')+'<p>'+say(p.text)+'</p><div class="playidea"><h3>'+t('A play idea for home','ఇంట్లో ఆడుకునే ఆట')+'</h3><p>'+say(p.idea)+'</p></div><button type="button" data-enquire="availability" data-course="'+i+'" class="btn primary">'+icon('chat')+t('Ask about '+p.name[0],p.name[1]+' గురించి అడగండి')+'</button></div>');
}
function phoneDialog(){
 show('<div class="panel"><h2 id="modal-heading">'+t('Call Childmate','మాకు కాల్ చేయండి')+'</h2><p>'+t('Choose either number to speak with our Kuntloor team.','కుంట్లూరు స్కూల్‌తో మాట్లాడేందుకు ఏ నంబర్‌కైనా కాల్ చేయండి.')+'</p><div class="phone-list"><a href="tel:+919666222590" class="btn primary">'+icon('phone')+'+91 9666 222 590</a><a href="tel:+918885171426" class="btn outline">'+icon('phone')+'+91 8885 171 426</a></div><button type="button" data-enquire="other" class="text-link">'+t('Prefer to write to us?','సందేశం పంపాలనుకుంటున్నారా?')+'</button></div>');
}
function enquire(topic,course){
 show('<div class="panel enquiry"><h2 id="modal-heading">'+t('Enquire at Childmate','వివరాలు అడగండి')+'</h2>'+
  '<label for="intent">'+t('How can we help?','ఏ వివరాలు కావాలి?')+'</label><select id="intent">'+Object.entries(topics).map(([key,v])=>'<option value="'+key+'">'+say(v[0])+'</option>').join('')+'</select>'+
  '<div class="choose-line"><div><label for="class">'+t('Programme','తరగతి')+'</label><select id="class"><option value="">'+t('Not sure yet','ఇంకా నిర్ణయించలేదు')+'</option>'+programmes.map((p,i)=>'<option value="'+i+'">'+say(p.name)+'</option>').join('')+'</select>'+
  '</div><div id="date-wrap"><label for="visit-date">'+t('Preferred date (optional)','తేదీ (ఐచ్ఛికం)')+'</label><input type="date" id="visit-date"></div></div><div id="draft" aria-live="polite"></div><p class="note">'+t('Review and send the message in your app. Please wait for the school to confirm visits.','మీ యాప్‌లో సందేశం సరిచూసి పంపండి. స్కూల్ నుంచి సమయం ఖరారయ్యాక సందర్శించండి.')+'</p>'+
  '<div class="send-options"><a id="wa" class="btn primary" target="_blank" rel="noopener noreferrer">'+icon('chat')+t('WhatsApp','వాట్సాప్')+'</a><a class="btn outline" id="mail-link">'+icon('mail')+t('Email','ఈమెయిల్')+'</a></div><button type="button" data-call class="text-link">'+t('Call the school','స్కూల్‌కి కాల్ చేయండి')+'</button></div>');
 const date=$('#visit-date');
 const inIndia=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'});
 date.min=inIndia.format(new Date());
 $('#intent').value=topic;
 $('#class').value=String(course);
 const update=()=>{
  const k=$('#intent').value, p=programmes[$('#class').value];
  $('#date-wrap').hidden=k!=='visit';
  const valid=k==='visit'&&date.value&&date.validity.valid;
  const day=valid?new Intl.DateTimeFormat(t('en-IN','te-IN'),{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(date.valueAsDate):'';
  const request=valid?t('Could we visit the school with our child on '+day+'? Please let us know if that day is available and what time would work.',day+'న మా చిన్నారితో కలిసి స్కూల్‌కి రావచ్చా? మీకు అనుకూలమైన సమయం చెప్పగలరా?'):say(topics[k][1]);
  const message=t('Hello Childmate Kuntloor! ','నమస్తే చైల్డ్ మేట్ కుంట్లూరు! ')+(p?t('I’m interested in '+say(p.name)+'. ',say(p.name)+' గురించి తెలుసుకోవాలనుకుంటున్నాం. '):'')+request;
  $('.enquiry .note').textContent=k==='visit'?t('Review and send the message in your app. Please wait for the school to confirm your visit.','మీ యాప్‌లో సందేశం సరిచూసి పంపండి. స్కూల్ నుంచి సమయం ఖరారయ్యాక సందర్శించండి.'):t('You can add a question or edit this message in your app before sending.','పంపే ముందు మీ యాప్‌లో ఈ సందేశాన్ని మార్చుకోవచ్చు లేదా మీ ప్రశ్నను జోడించవచ్చు.');
  $('#modal-heading').textContent=k==='visit'?t('Plan a visit','స్కూల్ సందర్శన'):t('Enquire at Childmate','వివరాలు అడగండి');
  $('#draft').textContent=message;
  $('#wa').href='https://wa.me/919666222590?text='+encodeURIComponent(message);
  $('#mail-link').href='mailto:Childmatehyd@gmail.com?subject='+encodeURIComponent('Childmate Kuntloor | '+say(topics[k][0])+(p?' | '+say(p.name):''))+'&body='+encodeURIComponent(message);
 };
 $('#intent').onchange=$('#class').onchange=date.oninput=update;
 date.onchange=()=>{if(!date.validity.valid)date.reportValidity();update()};
 for(const a of document.querySelectorAll('.send-options a'))a.onclick=e=>{
  if($('#intent').value==='visit'&&!date.validity.valid){e.preventDefault();date.reportValidity()}
 };
 update();
}
$('#privacy').onclick=()=>show('<div class="panel"><h2 id="modal-heading">'+t('Your privacy','మీ గోప్యత')+'</h2><p>'+t('Your programme and enquiry choices stay on this page until you open a contact app. The website does not save an admissions record or use advertising trackers.','మీరు సంప్రదించడానికి యాప్ తెరిచే వరకు మీరు ఎంచుకున్న వివరాలు ఈ పేజీలోనే ఉంటాయి. ఈ సైట్ అడ్మిషన్ వివరాలు భద్రపరచదు. ప్రకటనల ట్రాకర్లను ఉపయోగించదు.')+'</p><p>'+t('Opening WhatsApp or email passes your draft to that service. You decide whether to send it. Google Maps and Instagram open separately and have their own privacy policies.','వాట్సాప్ లేదా ఈమెయిల్ తెరిస్తే మీ సందేశం ఆ యాప్‌కి వెళ్తుంది. పంపాలో లేదో మీరే నిర్ణయించుకోవచ్చు. గూగుల్ మ్యాప్స్, ఇన్‌స్టాగ్రామ్‌లకు వేర్వేరు గోప్యతా విధానాలు ఉంటాయి.')+'</p><p>'+t('Please leave identity documents and personal details about your child out of your first message.','మొదటి సందేశంలో గుర్తింపు పత్రాలు, పిల్లల వ్యక్తిగత వివరాలు పంపవద్దు.')+'</p><a class="text-link" href="mailto:Childmatehyd@gmail.com">Childmatehyd@gmail.com</a></div>');
function tour(start,play=false){
 show('<div class="stage" id="stage"></div><div class="progress"><div></div></div><div class="tour-bottom"><div class="tour-caption"><h2 id="modal-heading"></h2><p id="caption"></p></div><div class="controls"><button type="button" id="prevSlide" aria-label="'+t('Previous','మునుపటిది')+'">'+icon('prev')+'</button><span id="slideCount"></span><button type="button" id="nextSlide" aria-label="'+t('Next','తరువాత')+'">'+icon('next')+'</button><button type="button" id="autoplay"></button></div></div>',true);
 $('#prevSlide').onclick=()=>turn(-1);
 $('#nextSlide').onclick=()=>turn(1);
 $('#autoplay').onclick=()=>{
  if(slideshow){pauseTour();updatePlay()}
  else if(slide===photos.length-1){slide=-1;slideshow=true;drawSlide()}
  else{slideshow=true;animateSlide();updatePlay()}
 };
 let sx,sy;
 $('#stage').addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 $('#stage').addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
  if(Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy))turn(dx<0?1:-1)
 },{passive:true});
 slide=start;slideshow=play;drawSlide();
}
function turn(delta){
 pauseTour();slide+=delta;
 if(slide>=photos.length)slide=-1;
 if(slide < -1)slide=photos.length-1;
 drawSlide();
}
function updatePlay(){
 const el=$('#autoplay');
 if(!el)return;
 el.innerHTML=icon(slideshow?'pause':'play');
 el.setAttribute('aria-label',slideshow?t('Pause tour','టూర్ ఆపండి'):t('Play tour','టూర్ చూడండి'));
}
function animateSlide(){
 clearTimeout(slideTimer);
 const video=$('#stage video');
 if(video)video.play().catch(()=>{});
 slideTimer=setTimeout(()=>{
  if(!modal.open||!slideshow)return;
  if(slide===photos.length-1){pauseTour();updatePlay();return}
  slide++;drawSlide();
 },slide===-1?5100:4400);
}
function drawSlide(){
 const isFilm=slide===-1;
 const [file,en,te,enDesc,teDesc]=isFilm?['welcome','Childmate Play School','చైల్డ్ మేట్ ప్లే స్కూల్','The school flags at Kuntloor, Hayathnagar.','కుంట్లూరు, హయత్‌నగర్‌లో మా స్కూల్ జెండాలు.']:photos[slide];
 const media=document.createElement(isFilm?'video':'img');
 if(isFilm){
  media.muted=true;media.playsInline=true;media.preload='auto';media.setAttribute('aria-label',t(enDesc,teDesc));
  media.poster='assets/flags.webp';media.src='assets/welcome.mp4';
  media.onloadedmetadata=()=>{if(media.paused)media.currentTime=.1};
 }else{
  media.alt=t(enDesc,teDesc);media.src='assets/'+file+'.webp';
 }
 $('#stage').replaceChildren(media);
 $('#modal-heading').textContent=t(en,te);
 $('#caption').textContent=t(enDesc,teDesc);
 $('#slideCount').textContent=(slide+2)+' / '+(photos.length+1);
 $('.progress div').style.width=(100*(slide+2)/(photos.length+1))+'%';
 updatePlay();
 if(slideshow)animateSlide();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&slideshow){pauseTour();updatePlay()}});
$('#language').onclick=()=>{
 const anchor=$(navLinks[Math.max(0,current)].hash);
 const y=anchor.getBoundingClientRect().top;
 telugu=!telugu;render();
 window.scrollBy({top:anchor.getBoundingClientRect().top-y,behavior:'instant'});
};
$('#year').textContent=new Date().getFullYear();
render();
