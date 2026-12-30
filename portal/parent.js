// Parent records always come from the signed-in account's server-side view.
const paths = {
 refresh: '<path d="M20 5v6h-6M4 19v-6h6M4.5 9a8 8 0 0 1 14-2l1.5 4M4 13l1.5 4a8 8 0 0 0 14-2"/>',
 user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 7 0 0 1 16 0"/>',
 down: '<path d="m6 9 6 6 6-6"/>',
 attendance: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7.5 3v4m9-4v4M3 10h18M9 15l2 2 4-4"/>',
 fees: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 8h8m-8 3h8m-8-3h3a2.6 2.6 0 0 1 0 5.2H9l4 3.8"/>',
 notice: '<path d="M3 10v4a2 2 0 0 0 2 2h5l10 4V4L10 8H5a2 2 0 0 0-2 2ZM10 8v8m-4 0 1.5 5h4L10 16"/>',
 message: '<path d="M21 11.6a8.7 8.7 0 0 1-9 8.5 10 10 0 0 1-4-.9l-5 1.4 1.5-4.8a8.6 8.6 0 0 1-1.5-4.2A8.7 8.7 0 0 1 12 3a8.7 8.7 0 0 1 9 8.6Z"/><path d="M8 12h.2m3.7 0h.2m3.7 0h.2" stroke-width="2.6"/>',
 print: '<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1"/>',
 book: '<path d="M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14"/>',
 call: '<path d="m5 3 4 .2 2 5-2.4 2.1a12 12 0 0 0 5.1 5.1l2.1-2.4 5 2 .2 4c0 1-.9 2-2 2C11 21 3 13 3 5c0-1.1 1-2 2-2Z"/>',
};
const icon = key => '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9" aria-hidden="true">'+paths[key]+'</svg>';
const escape = value => String(value ?? '').replace(/[&<>"']/g, k => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const formatRupees = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2});
const money = paise => formatRupees.format(paise/100);
const byNewest = key => (x,y) => String(y[key] || '').localeCompare(String(x[key] || ''));
const teCourses = new Map([['Day Care','డే కేర్'],['Play Group','ప్లే గ్రూప్'],['Nursery','నర్సరీ'],['LKG','ఎల్‌కేజీ'],['UKG','యూకేజీ']]);
const art = '<svg class="pf-sun" viewBox="0 0 144 118" aria-hidden="true"><g fill="none" stroke="#efad12" stroke-width="5" stroke-linecap="round"><path d="M73 5v10m29 1-5 7m-52-7 4 7M23 35l8 6m91-6-9 6M16 65h9m94 0h9M33 88l-7 5m84-5 8 5"/></g><circle cx="72" cy="62" r="38" fill="#ffce4f"/><g stroke="#432753" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M54 57q4-6 8 0M82 57q4-6 8 0M63 67q9 12 18 0"/></g><g fill="#ff8e68"><circle cx="51" cy="67" r="5"/><circle cx="93" cy="67" r="5"/></g></svg>';

export function mount(root, api) {
  let state, selected, month, busy = false, disposed = false, failed = false;
  let telugu = /^te(?:-|$)/i.test(document.documentElement.lang);
  const drafts = new Map();
  const t = (en,te) => telugu ? te : en;
  const course = name => escape((telugu && teCourses.get(name)) || name);
  const selectedChild = () => state?.students.find(s => s.id === selected);
  const records = key => state[key].filter(x => x.student === selected);
  const host = document.createElement('div');
  host.className = 'cm-parent';
  root.replaceChildren(host);
  const q = selector => host.querySelector(selector);
  const controller = new AbortController();
  const publicSite = new URL(api.publicUrl);
  const link = path => escape(new URL(path, publicSite).href);
  const formats = new Map();
  const fmt = (value, mode = 'date') => {
    if (!value) return '';
    const date = new Date(mode === 'month' ? value+'-01' : value);
    if (!Number.isFinite(date.getTime())) return '';
    const opts = mode === 'month' ? {month:'long',year:'numeric'} :
      {day:'numeric',month:'short',year:'numeric',...(mode === 'time' ? {hour:'numeric',minute:'2-digit',hour12:true} : {})};
    const key = t('en-IN','te-IN') + mode;
    if (!formats.has(key)) formats.set(key,new Intl.DateTimeFormat(t('en-IN','te-IN'),{...opts,timeZone:'Asia/Kolkata'}));
    return formats.get(key).format(date);
  };
  const time = (date,mode) => date ? '<time datetime="'+escape(date)+'">'+escape(fmt(date,mode))+'</time>' : '';
  const pilot = () => t('Temporary pilot. Use fictional details only. Records may be reset.','ఇది తాత్కాలిక పరీక్ష మాత్రమే. కల్పిత వివరాలే వాడండి. రికార్డులు తొలగించవచ్చు.');
  const errorText = e => e?.message || t('Unable to reach the school. Please try again.','స్కూల్ సర్వర్‌కు కనెక్ట్ కాలేదు. మళ్ళీ ప్రయత్నించండి.');
  const empty = text => '<p class="pf-empty">'+text+'</p>';
  const heading = (key,title) => '<h2 id="pf-'+key+'"><span class="pf-badge pf-'+key+'-badge">'+icon(key)+'</span>'+title+'</h2>';
  function header() {
    const name = escape(api.user.name || api.user.username);
    return `<header class="pf-header"><div class="pf-width pf-row">
      <a class="pf-brand" href="${link('')}" target="_blank" rel="noopener noreferrer" aria-label="Childmate Play School"></a>
      <div class="pf-actions">
        <button type="button" data-pf="lang" lang="${t('te','en')}">${t('తెలుగు','English')}</button>
        <button type="button" class="pf-refresh" data-pf="refresh" aria-label="${t('Refresh','తాజా వివరాలు')}">${icon('refresh')}<span>${t('Refresh','తాజా వివరాలు')}</span></button>
        <details class="pf-account">
          <summary aria-label="${name} · ${t('Account settings','ఖాతా వివరాలు')}">${icon('user')}<span>${name}</span>${icon('down')}</summary>
          <div><strong>${name}</strong><button type="button" data-pf="password">${t('Change password','పాస్‌వర్డ్ మార్చండి')}</button>
          <button type="button" data-pf="logout">${t('Sign out','లాగ్ అవుట్')}</button></div>
        </details>
      </div>
    </div></header>
    ${api.pilot ? '<div class="pf-pilot">'+pilot()+'</div>' : ''}`;
  }
  function childHeader(s) {
    const select = state.students.length > 1 ? `<label class="pf-switch">${t('Switch child','చిన్నారిని ఎంచుకోండి')}
      <select id="pf-child">${state.students.map(x=>`<option value="${escape(x.id)}"${x.id===s.id?' selected':''}>${escape(x.name)} · ${course(x.course)}</option>`).join('')}</select></label>` : '';
    return `<div class="pf-row pf-intro">
      <div class="pf-who">${art}<div><p class="pf-caption">${t('Parent portal','తల్లిదండ్రుల కోసం')}</p>
        <h1>${escape(s.name)}</h1><p class="pf-class">${course(s.course)} <span>·</span> ${t('Kuntloor','కుంట్లూరు')}</p></div>
      </div>${select}</div>`;
  }
  const statusText = value => value === 'Present' ? t('Present','హాజరు') :
    value === 'Absent' ? t('Absent','గైర్హాజరు') : t('Unmarked','నమోదు కాలేదు');
  const statusBadge = value => '<span class="pf-chip '+(value === 'Present'?'pf-green':value === 'Absent'?'pf-red':'pf-grey')+'">'+statusText(value)+'</span>';
  function attendance() {
    const all = records('attendance').sort(byNewest('date'));
    const current = state.today.slice(0,7);
    const months = Array.from(new Set([current, ...all.map(row=>row.date.slice(0,7))])).sort().reverse();
    if (!months.includes(month)) month = current;
    const entries = all.filter(row => row.date.slice(0,7)===month);
    const count = status => entries.filter(row=>row.status===status).length;
    const summary = [
      [count('Present'),statusText('Present')],
      [count('Absent'),statusText('Absent')],
      [count('Present') + count('Absent'),t('Days marked','నమోదైన రోజులు')]
    ];
    return `<div class="pf-row">${heading('attendance',t('Attendance','హాజరు'))}
      <select id="pf-month" aria-label="${t('Attendance month','హాజరు నెల')}">${months.map(key=>`<option value="${escape(key)}" ${key===month?'selected':''}>${fmt(key,'month')}</option>`).join('')}</select></div>
      ${month===current?`<div class="pf-row pf-today"><span>${t('Today','ఈ రోజు')} · ${time(state.today)}</span>${statusBadge(all.find(row=>row.date===state.today)?.status)}</div>`:''}
      ${entries.length?`<dl class="pf-numbers">${summary.map(([n,label])=>'<div><dt>'+label+'</dt><dd>'+n+'</dd></div>').join('')}</dl>
        <details class="pf-fold"><summary>${t('View daily records','రోజువారీ హాజరు')}${icon('down')}</summary>
          <div class="pf-scroll" role="region" tabindex="0" aria-label="${t('Daily attendance','రోజువారీ హాజరు')}">
            <ul class="pf-list">${entries.map(row=>'<li class="pf-row">'+time(row.date)+statusBadge(row.status)+'</li>').join('')}</ul>
          </div></details>`:empty(t('No attendance records for this month.','ఈ నెల హాజరు వివరాలు ఇంకా లేవు.'))}`;
  }
  function fees() {
    const ledger = records('fees').sort(byNewest('date'));
    const totals = kind => ledger.filter(row=>row.kind===kind).reduce((sum,row)=>sum+Math.round(row.amount*100),0);
    const charges = totals('Charge'), paid = totals('Payment'), balance = charges - paid;
    const title = t('Fee statement','ఫీజు వివరాలు');
    const breakdown = `<dl class="pf-numbers pf-cash"><div><dt>${t('Charged','మొత్తం ఫీజు')}</dt><dd>${money(charges)}</dd></div>
      <div><dt>${t('Paid','చెల్లించినది')}</dt><dd>${money(paid)}</dd></div>
      <div><dt>${balance<0?t('Credit','అదనపు చెల్లింపు'):t('Balance','బకాయి')}</dt><dd>${money(Math.abs(balance))}</dd></div></dl>`;
    const table = `<table><caption class="pf-hidden">${title}</caption>
      <thead><tr><th scope="col">${t('Date','తేదీ')}</th><th scope="col">${t('Entry','వివరాలు')}</th><th scope="col">${t('Amount','మొత్తం')}</th></tr></thead>
      <tbody>${ledger.map(row=>`<tr><td>${time(row.date)}</td><td><b>${row.kind==='Charge'?t('Charge','ఫీజు'):t('Payment','చెల్లింపు')}</b>
      ${row.note?'<span class="pf-note">'+escape(row.note)+'</span>':''}</td><td>${money(Math.round(row.amount*100))}</td></tr>`).join('')}</tbody></table>`;
    return `<div class="pf-row">${heading('fees',t('Fees','ఫీజులు'))}${ledger.length?`<button type="button" data-pf="print">${icon('print')}${t('Print statement','ప్రింట్ తీసుకోండి')}</button>`:''}</div>
      ${ledger.length?`<p class="pf-sub">${t('Last entry','చివరి నమోదు')} · ${time(ledger[0].date)}</p>
      ${breakdown}
      <details class="pf-fold"><summary>${t('View charges and payments','ఫీజులు, చెల్లింపులు')}${icon('down')}</summary>
      <div class="pf-scroll" role="region" aria-label="${title}" tabindex="0">${table}</div></details>`:empty(t('The school has not added any fee entries yet.','స్కూల్ ఇంకా ఫీజు వివరాలు నమోదు చేయలేదు.'))}`;
  }
  function notices(s) {
    const list = state.notices.filter(n=>!n.course||n.course===s.course).sort(byNewest('created'));
    return `${heading('notice',t('School notices','స్కూల్ ప్రకటనలు'))}
      ${list.length?`<div class="pf-scroll pf-notices" role="group" tabindex="0" aria-labelledby="pf-notice">
      ${list.map(n=>`<article><div class="pf-row pf-sub"><span>${course(n.course)||t('Whole school','అందరికీ')}</span>
      ${time(n.created,'time')}</div><h3>${escape(n.title)}</h3>
      ${n.date?`<div class="pf-event">${icon('attendance')}${t('Event','కార్యక్రమం')} · ${time(n.date)}</div>`:''}
      <p dir="auto">${escape(n.body)}</p></article>`).join('')}</div>`:empty(t('No notices for this class yet.','ఈ తరగతికి ఇంకా ప్రకటనలు లేవు.'))}`;
  }
  function messages(s) {
    const list = records('messages').sort((a,b)=>String(a.created).localeCompare(String(b.created)));
    const draft = drafts.get(s.id)||'';
    return `${heading('message',t('Messages','సందేశాలు'))}
      <p class="pf-sub">${t('The school office and all guardians linked to this child can read these messages.','ఈ చిన్నారి ఖాతాకు అనుసంధానించిన సంరక్షకులు, స్కూల్ ఆఫీస్ ఈ సందేశాలను చూడగలరు.')}</p>
      ${list.length?`<div class="pf-scroll pf-thread" role="group" tabindex="0" aria-labelledby="pf-message">
        ${list.map(m=>`<article class="${m.role==='parent'?'pf-family':'pf-office'}">
        <div class="pf-sub"><b>${m.role==='parent'?t('Family','కుటుంబం'):t('Office','ఆఫీస్')}${m.author?' · '+escape(m.author):''}</b> ${time(m.created,'time')}</div>
        <p dir="auto">${escape(m.body)}</p></article>`).join('')}</div>`:empty(t('No messages yet. Ask the office a question below.','ఇంకా సందేశాలు లేవు. మీ ప్రశ్నను కింద రాయండి.'))}
      <form id="pf-compose" autocomplete="off"><label for="pf-body">${t('Message the office','ఆఫీస్‌కు సందేశం')}</label>
      <textarea id="pf-body" name="body" maxlength="2000" rows="3" required dir="auto" placeholder="${t('Write a message…','మీ సందేశం రాయండి…')}">${escape(draft)}</textarea>
      <div class="pf-row"><span class="pf-sub" id="pf-count">${draft.length} / 2000</span>
      <button type="submit" data-pf="send" class="pf-primary" ${draft.trim()?'':'disabled'}>${t('Send message','పంపండి')}</button></div>
      <div id="pf-delivery" role="status"></div></form>`;
  }
  function resources() {
    return `<section class="pf-card pf-links" aria-labelledby="pf-book">
      ${heading('book',t('School resources','స్కూల్ సమాచారం'))}
      <div class="pf-actions">
        <a target="_blank" rel="noopener noreferrer" href="${link('#parents')}">${t('Parent essentials','తల్లిదండ్రుల కోసం')}</a>
        <a target="_blank" rel="noopener noreferrer" href="${link('assets/meal-plan.webp')}">${t('Meal chart','ఆహార పట్టిక')}</a>
        <a target="_blank" rel="noopener noreferrer" href="${link('Childmate.pdf')}">${t('School brochure (PDF)','స్కూల్ బ్రోచర్ (PDF)')}</a>
        <a href="tel:+919666222590">${icon('call')}${t('Call the office','ఆఫీస్‌కు కాల్ చేయండి')}</a>
      </div></section>`;
  }
  function render() {
    if(disposed) return;
    const student = selectedChild();
    host.lang = t('en-IN','te');
    host.innerHTML = `${header()}<main class="pf-width">
      <div id="pf-error" role="alert"></div><div class="pf-hidden" role="status" id="pf-live"></div>
      ${!state?'<p class="pf-loading">'+(failed?t('Use Refresh to try again.','మళ్ళీ ప్రయత్నించడానికి తాజా వివరాలు నొక్కండి.'):t('Loading your dashboard…','వివరాలు తెరుస్తున్నాం…'))+'</p>':
      student?`${childHeader(student)}
      <div class="pf-grid">
        <section class="pf-card" id="pf-register" aria-labelledby="pf-attendance">${attendance()}</section>
        <section class="pf-card pf-fees" aria-labelledby="pf-fees">${fees()}</section>
        <section class="pf-card" aria-labelledby="pf-notice">${notices(student)}</section>
        <section class="pf-card" aria-labelledby="pf-message">${messages(student)}</section>
      </div>`:
      `<div class="pf-card pf-unlinked"><h1>${t('No child linked yet','చిన్నారి వివరాలు ఇంకా జత చేయలేదు')}</h1>
      <p>${t('Call the school office to check which child is linked to your account.','మీ ఖాతాకు చిన్నారి వివరాలు జత చేయడానికి స్కూల్ ఆఫీస్‌ను సంప్రదించండి.')}</p></div>`}
      ${resources()}</main>`;
    const thread = q('.pf-thread');
    if (thread) thread.scrollTop=thread.scrollHeight;
  }
  function setBusy(value) {
    busy = value;
    if (disposed) return;
    host.setAttribute('aria-busy',String(value));
    host.querySelectorAll('select,button:not([data-pf=logout]),textarea').forEach(el=>{el.disabled=value;});
    if (q('#pf-body')) q('[data-pf=send]').disabled = value || !q('#pf-body').value.trim();
  }
  async function load(sending=false) {
    if (busy || disposed) return;
    const form = q('#pf-compose'), body = q('#pf-body')?.value.trim(), student = selected;
    if (sending && (!form || !body || body.length > 2000 || !selectedChild())) return;
    const open = Array.from(host.querySelectorAll('.pf-fold'),el=>el.open);
    const oldMonth = month;
    let sent = false;
    setBusy(true);
    q('#pf-error').textContent='';
    try {
      if (sending) {
        q('#pf-delivery').textContent=t('Sending…','పంపుతున్నాం…');
        await api.post('message',{student,body});
        if (disposed) return;
        drafts.delete(student);
        sent = true;
      }
      const latest = await api.get();
      if(disposed) return;
      state = latest;
      failed = false;
      for(const id of drafts.keys()) if(!state.students.some(s=>s.id===id)) drafts.delete(id);
      if(!selectedChild()) {selected=state.students[0]?.id;month=undefined;}
      render();
      if (student && student===selected && oldMonth===month) {
        host.querySelectorAll('.pf-fold').forEach((el,i)=>{el.open=Boolean(open[i]);});
      }
      const result = sent?t('Message sent to the school office.','స్కూల్ ఆఫీస్‌కు సందేశం పంపాము.'):t('Records refreshed.','తాజా వివరాలు వచ్చాయి.');
      (sent && q('#pf-delivery') || q('#pf-live')).textContent=result;
    } catch (err) {
      if (disposed) return;
      if (sending && !sent && q('#pf-delivery')) {
        q('#pf-delivery').textContent=errorText(err);
      } else {
        // If access was revoked, never leave a previous child's data on screen.
        failed=true;
        state=undefined;
        selected=undefined;
        drafts.clear();
        render();
        q('#pf-error').textContent=(sent?t('Message sent. ','సందేశం పంపాము. '):'')+errorText(err);
      }
    } finally {
      setBusy(false);
      if(!disposed && student) (sending && q('#pf-body') || q('[data-pf=refresh]'))?.focus({preventScroll:true});
    }
  }
  function printFees() {
    const s=selectedChild(), table=q('.pf-fees table');
    if(!s || !table) return;
    const sheet = document.createElement('div');
    sheet.className='pf-paper';
    sheet.innerHTML=`<h1>Childmate Play School · ${t('Kuntloor','కుంట్లూరు')}</h1>
      ${api.pilot?'<p><b>'+pilot()+'</b></p>':''}
      <h2>${t('Fee statement','ఫీజు వివరాలు')}</h2>
      <p>${escape(s.name)} · ${course(s.course)}</p>
      <p>${t('School records as of','వివరాల తేదీ')} ${time(state.today)}</p>`;
    sheet.append(q('.pf-fees dl').cloneNode(true),table.cloneNode(true));
    host.append(sheet);
    try {window.print();} finally {sheet.remove();}
  }
  const opts={signal:controller.signal};
  host.addEventListener('input', e=>{
    if(e.target.id!=='pf-body' || busy) return;
    const value=e.target.value;
    drafts.set(selected,value);
    q('#pf-count').textContent=value.length+' / 2000';
    q('[data-pf=send]').disabled=!value.trim();
    q('#pf-delivery').textContent='';
  },opts);
  host.addEventListener('submit', e=>{
    e.preventDefault();
    if(e.target.id==='pf-compose') load(true);
  },opts);
  host.addEventListener('change', e=>{
    if(busy) return;
    if(e.target.id==='pf-child' && state.students.some(x=>x.id===e.target.value)) {
      selected=e.target.value;
      month=undefined;
      render();
      q('#pf-child')?.focus({preventScroll:true});
      q('#pf-live').textContent=selectedChild().name;
    }
    if(e.target.id==='pf-month') {
      month=e.target.value;
      q('#pf-register').innerHTML=attendance();
      q('#pf-month').focus({preventScroll:true});
    }
  },opts);
  document.addEventListener('click',e=>{
    const account=q('.pf-account');
    if(account && !account.contains(e.target)) account.open=false;
  },opts);
  host.addEventListener('keydown',e=>{
    if(e.key==='Escape' && q('.pf-account[open]')) {
      q('.pf-account').open=false;
      q('.pf-account summary').focus();
    }
  },opts);
  host.addEventListener('click', async e=>{
    const action=e.target.closest('[data-pf]')?.dataset.pf;
    if(!action || action==='send' || (busy && action!=='logout')) return;
    try {
      if(action==='lang') {
        telugu=!telugu;
        render();
        q('[data-pf=lang]').focus({preventScroll:true});
      }
      if(action==='refresh') await load();
      if(action==='print') printFees();
      if(action==='password'||action==='logout') {
        q('.pf-account').open=false;
        q('.pf-account summary').focus();
        if(action==='password') await api.changePassword();
        else await api.logout();
      }
    } catch (err) {
      if(!disposed) q('#pf-error').textContent=errorText(err);
    }
  },opts);
  render();
  load();
  return () => {
    disposed=true;
    controller.abort();
    state=undefined;
    drafts.clear();
    host.remove();
  };
}
