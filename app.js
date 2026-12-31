'use strict';
const KEY='familyOneV1';
const COLLECTIONS=['money','people','docs','reminders','medical','school','homework','bills','trash'];
const OWNERS=['Family','Seenu','Yasodha','Harini','Pranava Vel','Amma','Appa','Other'];
const MEMBERS=['Seenu','Yasodha','Harini','Pranava Vel','Amma','Appa','Family','Other'];
// v16: School/Homework only for son/daughter/child members.
// v15: tappable family member detail — everything related to that person in one place.
// v14: full Medical form (member/date/doctor/medicine/next visit/allergy/attachment);
// Family (relation/DOB/phone/blood/emergency) and School (child/class/fees/exam) expanded too.
const INCOME_CATS=['Salary','Rent income','Car shed income','Business','Interest','Refund','Other income'];
const EXPENSE_CATS=['Food / Groceries','EB / Electricity','Mobile / Internet','Home loan EMI','Car loan EMI','Personal loan EMI','Maintenance','Insurance','Medical','School','Travel / Petrol / EV charging','Shopping','Rent','Other expense'];
const moneyCats=t=>t==='income'?INCOME_CATS:EXPENSE_CATS;
const BILL_CATS=['Home loan','Car loan','Personal loan','EB / Electricity','Mobile / Internet','Insurance','School fees','Rent','Maintenance','Other'];
// v12: ready-to-use — edit/delete everywhere, doc search, money filters,
// first-use checklist, install guidance, backup status, quick-add menu.
// v11: Documents Print / Share / Download actions.
// v10: Add document predefined Indian document-type dropdown (fills name, editable).
const DOC_TYPES=['Aadhaar','PAN','Driving Licence','Passport','Voter ID','Ration Card',
'Birth Certificate','Marriage Certificate','RC Book','Vehicle Insurance','PUC',
'Health Insurance','Bank Passbook','Property / House Papers','EB Bill','Gas Connection',
'School Certificate','Degree Certificate','Employment ID','Other'];
// v6: no hardcoded seed/sample data. New users start completely empty.
// v9: Import from Google Drive (Picker if API key set, else app-created list + paste link).
// v8: iPhone-native label file pickers, upload first, sticky save, GIS timeout/origin help.
// v7: Documents upload file/photo to user's Google Drive (or manual link).
// Known seed ids shipped in v1-v5, removed on migration; user-added
// records (timestamp uids) are always preserved.
const SEED_IDS={money:['m1','m2','m3','m4','m5','m6','m7','m8','m9'],
people:['p1','p2','p3','p4'],docs:['d1','d2','d3'],
reminders:['r1','r2','r3','r4'],medical:['md1'],school:['s1'],homework:[],bills:[],trash:[]};
const isSeed=(k,x)=>!!x&&SEED_IDS[k].includes(x.id);
const emptyDb=()=>({version:16,settings:{familyName:''},money:[],people:[],
docs:[],reminders:[],medical:[],school:[],homework:[],bills:[],trash:[]});
const clone=o=>JSON.parse(JSON.stringify(o));
let db;try{db=JSON.parse(localStorage.getItem(KEY))}catch{db=null}
if(!db||typeof db!=='object'||Array.isArray(db))db=emptyDb();
let removedSeeds=0;
for(const k of COLLECTIONS){if(!Array.isArray(db[k]))db[k]=[];
 const before=db[k].length;
 db[k]=db[k].filter(x=>x&&typeof x==='object'&&!isSeed(k,x));
 removedSeeds+=before-db[k].length}
if(!db.settings||typeof db.settings!=='object')db.settings={familyName:''};
if(removedSeeds>0)db.settings.seedsRemovedV6=true;
db.settings.familyName=String(db.settings.familyName||'').trim();
db.version=16;
db.trash=db.trash.filter(x=>Date.now()-(x.deletedAt||0)<30*864e5);
let appReady=false,drivePromptShown=false;
const saveLocal=()=>localStorage.setItem(KEY,JSON.stringify(db));
saveLocal(); // persist version migration only; no auto-backup on open
const save=()=>{saveLocal();scheduleDriveAuto();
 if(appReady&&!driveState.connected&&!drivePromptShown){drivePromptShown=true;
  setTimeout(()=>toast('☁️ Not backed up — connect Google Drive in Settings for auto backup'),600)}};
const fmt=n=>(+n<0?'−₹':'₹')+Math.abs(Math.round(n)).toLocaleString('en-IN');
const balCls=n=>+n>0?'pos':+n<0?'neg':'zero';
const signedFmt=n=>(+n>0?'+':+n<0?'−':'')+fmt(Math.abs(n));
const localToday=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const isStandalone=()=>window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true;
let installPrompt=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const fmtSize=n=>{n=+n||0;if(!n)return'';if(n<1024)return n+' B';if(n<1048576)return (n/1024).toFixed(1)+' KB';return (n/1048576).toFixed(1)+' MB'};
const safeLink=s=>{s=String(s||'').trim();if(!s)return'';if(!/^https?:\/\//i.test(s))s='https://'+s;
 try{const u=new URL(s);return /^https?:$/.test(u.protocol)?u.href:''}catch{return''}};
const docLink=d=>safeLink(d.driveLink||d.link||'');
const fmtDate=iso=>{if(!iso)return'';const d=new Date(iso+'T00:00:00');return isNaN(d)?iso:d.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})};
const daysTo=iso=>{if(!iso)return null;const a=new Date(localToday()+'T00:00:00'),b=new Date(iso+'T00:00:00');return isNaN(b)?null:Math.round((b-a)/864e5)};
const expiryInfo=d=>{const n=daysTo(d.expiryDate);if(n===null)return null;
 return n<0?{n,label:'⚠️ Expired '+fmtDate(d.expiryDate),cls:'expired'}:n===0?{n,label:'⚠️ Expires today',cls:'soon'}:
 n<=30?{n,label:'⏳ Expires in '+n+' day'+(n>1?'s':'')+' · '+fmtDate(d.expiryDate),cls:'soon'}:{n,label:'Expires '+fmtDate(d.expiryDate),cls:''}};
const docOwner=d=>d.owner||'Family';
const docSub=d=>['👤 '+docOwner(d),(d.docType&&d.docType!==d.name)?d.docType:'',expiryInfo(d)?.label||'',d.fileName,d.size?fmtSize(d.size):'',d.note||'',
 d.driveFileId?'In Google Drive ✓':(d.link?'Link saved':'')].filter(Boolean).join(' · ');
const medMember=m=>m.member||'';
const medTitle=m=>m.title||m.name||'Medical record';
const nextVisitInfo=m=>{const n=daysTo(m.nextVisit);if(n===null)return null;
 return n<0?{n,label:'⚠️ Next visit was '+fmtDate(m.nextVisit),cls:'expired'}:n===0?{n,label:'🏥 Next visit today',cls:'soon'}:
 n<=7?{n,label:'🏥 Next visit in '+n+' day'+(n>1?'s':'')+' · '+fmtDate(m.nextVisit),cls:'soon'}:{n,label:'Next visit '+fmtDate(m.nextVisit),cls:''}};
const medSub=m=>[medMember(m)?'👤 '+medMember(m):'',m.date?fmtDate(m.date):'',m.doctor?'Dr/Hospital: '+m.doctor:'',
 m.medicine?'💊 '+m.medicine:'',nextVisitInfo(m)?.label||'',m.allergy?'⚠️ Allergy: '+m.allergy:'',
 m.fileName?'📎 '+m.fileName:(docLink(m)?'📎 Attachment saved':''),m.note||''].filter(Boolean).join(' · ');
const personSub=p=>[p.relation,p.dob?'🎂 '+fmtDate(p.dob):'',p.phone?'📞 '+p.phone:'',
 p.bloodGroup?'🩸 '+p.bloodGroup:'',p.emergency?'Emergency: '+p.emergency:'',p.note||''].filter(Boolean).join(' · ');
const schoolTitle=m=>m.title||m.name||'School note';
const schoolSub=m=>[m.child?'👤 '+m.child:'',m.school,m.className?'Class '+m.className+(m.section?' · Section '+m.section:''):'',
 +m.feeAmount?'Fee '+fmt(m.feeAmount):'',m.feeDueDate?'Fee due '+fmtDate(m.feeDueDate):'',
 m.examDate?'📝 Exam '+fmtDate(m.examDate):'',m.teacherName?'Teacher: '+m.teacherName:'',
 m.teacherPhone?'📞 '+m.teacherPhone:'',m.fileName?'📎 '+m.fileName:(docLink(m)?'📎 Attachment saved':''),m.note||''].filter(Boolean).join(' · ');
const schoolAlerts=()=>{const out=[];
 db.school.forEach(m=>{const f=daysTo(m.feeDueDate),e=daysTo(m.examDate);
  if(f!==null&&f<=7)out.push({m,n:f,label:(f<0?'⚠️ Fee was due ':'💰 Fee due ')+(f===0?'today':f>0?'in '+f+' day'+(f>1?'s':''):'')+' · '+fmtDate(m.feeDueDate)+(+m.feeAmount?' · '+fmt(m.feeAmount):'')});
  if(e!==null&&e<=7)out.push({m,n:e,label:(e<0?'📝 Exam was ':'📝 Exam ')+(e===0?'today':e>0?'in '+e+' day'+(e>1?'s':''):'')+' · '+fmtDate(m.examDate)})});
 return out.sort((a,b)=>a.n-b.n)};
const hwPending=()=>db.homework.filter(h=>!h.done);
const hwToday=()=>hwPending().filter(h=>(h.dueDate||h.date||'')<=localToday());
const hwSub=h=>[h.child?'👤 '+h.child:'',h.subject,h.date?fmtDate(h.date):'',
 h.dueDate&&h.dueDate!==h.date?'Due '+fmtDate(h.dueDate):'',h.repeat&&h.repeat!=='once'?'repeats '+h.repeat:'',
 docLink(h)?'📎 Attachment':'',h.note||''].filter(Boolean).join(' · ');
const memberSelect=(id,current)=>`<select id="${id}"><option value="">Select member</option>${MEMBERS.map(o=>`<option ${current===o||(o==='Other'&&current&&!MEMBERS.includes(current))?'selected':''}>${o}</option>`).join('')}</select>
 <input id="${id}Custom" placeholder="Custom name" value="${current&&!MEMBERS.includes(current)?esc(current):''}" ${current&&!MEMBERS.includes(current)?'':'hidden'}>`;
const reminderText=r=>{const parts=[];if(r.date)parts.push(fmtDate(r.date)+(r.time?' '+r.time:''));else if(r.when)parts.push(r.when);
 if(r.repeat&&r.repeat!=='once')parts.push('repeats '+r.repeat);
 if(r.remindBefore&&r.remindBefore!=='same')parts.push('remind '+r.remindBefore+' before');
 if(r.assignee)parts.push('for '+r.assignee);return parts.join(' · ')};
const billNextDue=b=>{const now=new Date(),day=Math.min(31,Math.max(1,+b.dueDay||1));
 const mk=(y,m)=>new Date(y,m,Math.min(day,new Date(y,m+1,0).getDate()));
 let d=mk(now.getFullYear(),now.getMonth());const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 if(d<today)d=mk(now.getFullYear(),now.getMonth()+1);return d};
const billDueIn=b=>Math.round((billNextDue(b)-new Date(new Date().toDateString()))/864e5);
const billPaid=(b,ym=localToday().slice(0,7))=>(b.paidMonths||[]).includes(ym);
const billsDue7=()=>db.bills.filter(b=>!billPaid(b)&&billDueIn(b)<=7);
const normName=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const NAME_GROUPS=[['pranava vel','pranavavel','pranava','pranav vel','pranav'],
 ['amma','mariammal','mariyammal','k mariyammal'],['appa','kanniappan','r kanniappan'],
 ['seenu','seenu kanniyappan','k seenu','seenu kanniappan']];
const nameKeys=v=>{const n=normName(v);if(!n)return[];const g=NAME_GROUPS.find(x=>x.includes(n));return g||[n]};
const isUnassigned=v=>{const n=normName(v);return !n||n==='family'};
const KNOWN_CHILDREN=['harini','pranava vel','pranavavel','pranava','pranav vel','pranav'];
const isKnownChildName=v=>KNOWN_CHILDREN.includes(normName(v));
const ADULT_RELATIONS=['father','mother','wife','husband','self','parent','parents','spouse','appa','amma','grandfather','grandmother','grandparent','brother','sister','uncle','aunt'];
const CHILD_RELATIONS=['son','daughter','child','kid','baby'];
function isChildPerson(person){
 if(!person||person.id==='__family')return false;
 const rel=normName(person.relation),words=rel?rel.split(' '):[];
 if(words.some(w=>ADULT_RELATIONS.includes(w)))return false;
 if(words.some(w=>CHILD_RELATIONS.includes(w)))return true;
 if(!rel&&isKnownChildName(person.name))return true;
 return false}
const childMemberNames=()=>[...new Set(db.people.filter(isChildPerson).map(p=>String(p.name||'').trim()).filter(Boolean))];
const childSelect=(id,current)=>{const opts=childMemberNames();
 if(current&&isKnownChildName(current)&&!opts.some(o=>normName(o)===normName(current)))opts.push(current);
 const selected=opts.find(o=>normName(o)===normName(current))||'';
 return `<select id="${id}"><option value="">Select child</option>${opts.map(o=>`<option ${o===selected?'selected':''}>${esc(o)}</option>`).join('')}<option ${current&&!selected?'selected':''}>Other</option></select>
 <input id="${id}Custom" placeholder="Custom child name" value="${current&&!selected?esc(current):''}" ${current&&!selected?'':'hidden'}>`};
function personMatches(person,value){
 if(!person)return false;
 if(person.id==='__family')return isUnassigned(value);
 if(isUnassigned(value))return false;
 const a=nameKeys(person.name),b=nameKeys(value);
 return a.some(x=>b.includes(x))}
function textMatchesPerson(person,...texts){
 if(!person||person.id==='__family')return false;
 const hay=' '+normName(texts.filter(Boolean).join(' '))+' ';
 return nameKeys(person.name).some(k=>k.length>2&&hay.includes(' '+k+' '))}
function relatedFor(person){
 const byField=(list,fields)=>list.filter(x=>fields.some(f=>personMatches(person,x[f])));
 return{
  docs:byField(db.docs,['owner','member']),
  medical:byField(db.medical,['member','owner']),
  school:byField(db.school,['child','member']),
  homework:byField(db.homework,['child','member']),
  reminders:byField(db.reminders,['assignee','member']),
  bills:db.bills.filter(b=>personMatches(person,b.owner)||personMatches(person,b.member)||textMatchesPerson(person,b.name,b.category)),
  money:db.money.filter(m=>personMatches(person,m.owner)||personMatches(person,m.member)||personMatches(person,m.person)||textMatchesPerson(person,m.name,m.category))}}
const backupHomeText=()=>{if(driveState.pendingSync)return['☁️ Backup pending','Tap to back up now — your latest changes are not in Drive yet'];
 if(!driveState.connected)return['☁️ Not backed up','Tap to connect Google Drive — data is only on this phone'];
 if(driveState.lastSyncedAt&&new Date(driveState.lastSyncedAt).toDateString()===new Date().toDateString())
  return['✅ Backup complete today','Last backup '+new Date(driveState.lastSyncedAt).toLocaleString('en-IN')];
 return['☁️ Drive backup connected',driveState.lastSyncedAt?'Last backup '+new Date(driveState.lastSyncedAt).toLocaleString('en-IN'):'Tap to back up now']};

const docDriveId=d=>{if(d.driveFileId)return String(d.driveFileId);
 const m=String(d.driveLink||d.link||'').match(/\/file\/d\/([\w-]+)/)||String(d.driveLink||d.link||'').match(/[?&]id=([\w-]+)/);
 return m?m[1]:''};
const docDownloadUrl=d=>{const id=docDriveId(d);
 return id?'https://drive.google.com/uc?export=download&id='+encodeURIComponent(id):docLink(d)};
const docIsImage=d=>/^image\//.test(d.mimeType||'')||/\.(jpe?g|png|gif|webp|heic)$/i.test(d.fileName||d.name||'');
const docIsPdf=d=>d.mimeType==='application/pdf'||/\.pdf$/i.test(d.fileName||d.name||'');
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch{
 const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';
 document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch{}
 ta.remove();return ok}}
async function shareDoc(d){const sensitive=/aadhaar|pan/i.test((d.docType||'')+' '+(d.name||''));
 if(sensitive&&!confirm('⚠️ This may contain Aadhaar/PAN details. Share only with trusted people. A Drive link can be forwarded. Continue?'))return;
 const url=docLink(d),title=d.name||'Document';
 const text=[d.docType&&d.docType!==d.name?d.docType:'',d.note||''].filter(Boolean).join(' · ')||title;
 if(navigator.share){try{await navigator.share(url?{title,text,url}:{title,text});toast('Shared ✓');return}
  catch(e){if(e&&e.name==='AbortError'){toast('Share cancelled');return}}}
 if(url&&await copyText(url)){toast('Link copied — paste to share ✓');return}
 if(await copyText(title+(url?'\n'+url:''))){toast('Copied — paste to share ✓');return}
 toast(url?'Copy this link: '+url:'No link saved for this document')}
function downloadDoc(d){const url=docDownloadUrl(d);
 if(!url){toast('No file link saved — add a Drive link first');return}
 const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';
 if(!docDriveId(d))a.download=d.fileName||d.name||'document';
 document.body.appendChild(a);a.click();a.remove();
 toast(docDriveId(d)?'Downloading from Google Drive…':'Opening download…')}
function openPrintDoc(d){const sheet=document.getElementById('sheet'),id=docDriveId(d),url=docLink(d);
 let preview='';
 if(id&&(docIsImage(d)||(!docIsPdf(d)&&!d.mimeType)))
  preview=`<img class="printimg" alt="${esc(d.name)}" src="https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1600" onerror="this.outerHTML='<p class=&quot;hint&quot;>Preview could not load (Google sign-in may be needed). Tap Open original, then print from Drive.</p>'">`;
 else if(id)preview=`<iframe class="printframe" title="${esc(d.name)}" src="https://drive.google.com/file/d/${encodeURIComponent(id)}/preview"></iframe>`;
 else if(url&&docIsImage(d))preview=`<img class="printimg" alt="${esc(d.name)}" src="${esc(url)}" onerror="this.outerHTML='<p class=&quot;hint&quot;>Preview could not load. Tap Open original, then print from there.</p>'">`;
 else if(url)preview=`<iframe class="printframe" title="${esc(d.name)}" src="${esc(url)}"></iframe>`;
 else preview=`<p>${esc(d.note||'No file link saved for this document.')}</p>`;
 sheet.innerHTML=`<div class="panel printpanel"><h2 class="noprint">🖨️ Print — ${esc(d.name)}</h2>
 <div class="printarea"><h2 class="printonly">${esc(d.name)}</h2>${preview}
 ${d.note?`<p>${esc(d.note)}</p>`:''}</div>
 <p class="hint noprint">Tap Print below. On iPhone choose your printer / Save to Files in the print screen. If preview is blank, tap Open original and print from Drive.</p>
 <div class="sheetfoot noprint"><button type="button" class="primary" id="printNow">🖨️ Print</button>
 ${url?`<a class="ghost printopen" href="${esc(url)}" target="_blank" rel="noopener">Open original</a>`:''}
 <button type="button" class="ghost" id="printClose">Close</button></div></div>`;
 sheet.hidden=false;document.body.classList.add('sheetopen');
 const close=()=>{sheet.hidden=true;document.body.classList.remove('sheetopen')};
 document.getElementById('printClose').onclick=close;
 document.getElementById('printNow').onclick=()=>{toast('Opening print…');setTimeout(()=>window.print(),350)}}
let screen='home',selectedPersonId=null,moneyFilter='all',moneyCatFilter='All',docOwnerFilter='All',medFilter='All',schoolFilter='All';
const screens=[['home','🏠','Home'],['money','💰','Money'],['family','👨‍👩‍👧','Family'],['docs','📁','Documents'],['reminders','🔔','Reminders'],['medical','🏥','Medical'],['school','🎒','School'],['settings','⚙️','Settings'],['member','👤','Family member'],['trash','🗑️','Trash']];
const totals=(list=db.money)=>{let i=0,e=0;list.forEach(m=>m.type==='income'?i+=+m.amount:e+=+m.amount);return{i,e,b:i-e}};
const monthTotals=()=>{const ym=localToday().slice(0,7);return totals(db.money.filter(m=>String(m.date||'').slice(0,7)===ym))};
const actBtns=(kind,id)=>`<span class="rowactions"><button type="button" class="smallbtn acticon" data-edit-kind="${kind}" data-edit-id="${esc(id)}" aria-label="Edit" title="Edit">✏️</button><button type="button" class="smallbtn acticon danger" data-del-kind="${kind}" data-del-id="${esc(id)}" aria-label="Delete" title="Delete">🗑️</button></span>`;
let toastTimer=null;function toast(t){const el=document.getElementById('toast');el.textContent=t;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,2600)}
function rows(list,fn,empty){return list.length?list.map(fn).join(''):`<div class="row empty">${empty||'Nothing yet — tap Add above'}</div>`}
function render(){
 document.getElementById('subtitle').textContent=screens.find(s=>s[0]===screen)[2];
 const t=totals(),app=document.getElementById('app');let h='';
 if(screen==='home'){
  const emi=db.money.filter(m=>m.emi),emiTotal=emi.reduce((a,m)=>a+ +m.amount,0);
  const expiring=db.docs.map(d=>({d,e:expiryInfo(d)})).filter(x=>x.e&&x.e.n<=30).sort((a,b)=>a.e.n-b.e.n);
  const due7=billsDue7(),due7Total=due7.reduce((a,b)=>a+ +b.amount,0),bk=backupHomeText();
  const visits=db.medical.map(m=>({m,v:nextVisitInfo(m)})).filter(x=>x.v&&x.v.n<=7).sort((a,b)=>a.v.n-b.v.n);
  const sAlerts=schoolAlerts(),hwT=hwToday();
  const nextRem=db.reminders.find(r=>!r.done);
  const card=(go,icon,title,line1,line2)=>`<button class="card" data-go="${go}"><span class="cardicon">${icon}</span><b>${title}</b><small>${line1}</small><small>${line2}</small><em>Open ›</em></button>`;
  const mt=monthTotals();
  const steps=[[!!db.settings.familyName,'Set your family name','settings'],[db.people.length>0,'Add family members','family'],
   [db.docs.length>0,'Add your first document (Aadhaar, PAN…)','docs'],[driveState.connected,'Connect Google Drive backup','settings']];
  const showGuide=!db.settings.onboardDone&&steps.some(x=>!x[0]);
  h=`<div class="greet"><b>Welcome${db.settings.familyName?', '+esc(db.settings.familyName):''}</b><span>Everything for your home, in one place.</span></div>
  ${showGuide?`<div class="guide"><div class="guidehead"><b>👋 Start here — 4 quick steps</b><button type="button" class="smallbtn" id="guideDone">Hide</button></div>
   ${steps.map(x=>`<button type="button" class="guidestep" data-go="${x[2]}"><span>${x[0]?'✅':'⬜'}</span>${x[1]}<em>›</em></button>`).join('')}</div>`:''}
  <button type="button" class="statusstrip" data-go="settings"><span>${bk[0]}</span><small>${esc(bk[1])}</small></button>
  ${expiring.length?`<button type="button" class="alertstrip" data-go="docs"><b>⚠️ ${expiring.length} document${expiring.length>1?'s':''} expiring soon / expired</b><small>${expiring.slice(0,3).map(x=>esc(x.d.name)+' ('+esc(docOwner(x.d))+') — '+esc(x.e.label)).join('<br>')}</small></button>`:''}
  ${visits.length?`<button type="button" class="alertstrip" data-go="medical"><b>🏥 ${visits.length} medical next visit${visits.length>1?'s':''} due soon</b><small>${visits.slice(0,3).map(x=>esc(medMember(x.m)||medTitle(x.m))+' — '+esc(x.v.label)).join('<br>')}</small></button>`:''}
  ${sAlerts.length?`<button type="button" class="alertstrip" data-go="school"><b>🎒 School fee / exam due soon</b><small>${sAlerts.slice(0,3).map(x=>esc(x.m.child||schoolTitle(x.m))+' — '+esc(x.label)).join('<br>')}</small></button>`:''}
  ${hwT.length?`<button type="button" class="alertstrip" data-go="school"><b>📚 ${hwT.length} homework pending today</b><small>${hwT.slice(0,3).map(h=>esc(h.child||'')+' '+esc(h.subject||'')+' — '+esc(h.task||h.name)).join('<br>')}</small></button>`:''}
  ${due7.length?`<button type="button" class="alertstrip" data-go="money"><b>🧾 ${due7.length} bill${due7.length>1?'s':''} due in next 7 days — ${fmt(due7Total)}</b><small>${due7.map(b=>esc(b.name)+' '+fmt(b.amount)+' · due '+billNextDue(b).toLocaleDateString('en-IN',{day:'numeric',month:'short'})).join('<br>')}</small></button>`:''}
  ${!isStandalone()&&!db.settings.installDismissed?`<div class="guide"><div class="guidehead"><b>📲 Install Family One on your phone</b><button type="button" class="smallbtn" id="installHide">Hide</button></div>
   <p class="hint">${/iPhone|iPad/.test(navigator.userAgent)?'In Safari tap Share ⬆️ → Add to Home Screen → Add. Then open Family One from your home screen like an app.':'Tap the browser menu ⋮ → Install app / Add to Home screen.'}</p>
   ${installPrompt?'<button type="button" class="primary" id="installNow">Install app</button>':''}</div>`:''}
  ${nextRem?`<button class="nexttoday" data-go="reminders"><span>Next today</span><b>${esc(nextRem.name)} · ${esc(reminderText(nextRem))}</b><em>›</em></button>`:''}
  <h3 class="allcards">All cards</h3>
  <div class="cards">
  ${card('money','💰','Money',`<span class="${balCls(t.b)}">Balance ${signedFmt(t.b)}</span>`,`This month: <span class="pos">in +${fmt(mt.i)}</span> · <span class="neg">out −${fmt(mt.e)}</span>`)}
  ${card('family','👨‍👩‍👧‍👦','Family',db.people.length?db.people.map(x=>esc(x.name)).slice(0,4).join(' · '):'No members yet',db.people.length?`${db.people.length} members`:'Tap to add family')}
  ${card('docs','📁','Documents',db.docs.length?esc(db.docs[0].name):'No documents yet',db.docs.length?`${db.docs.length} documents saved`:'Tap to add document')}
  ${card('reminders','🔔','Reminders',`${db.reminders.filter(r=>!r.done).length} pending`,nextRem?esc(nextRem.name):'All done ✓')}
  ${card('medical','🏥','Medical',db.medical[0]?esc(medTitle(db.medical[0])):'No records yet',db.medical[0]?esc(medSub(db.medical[0])):'Tap to add medical record')}
  ${card('school','🎒','School',db.school[0]?esc(schoolTitle(db.school[0])):'No notes yet',hwPending().length?hwPending().length+' homework pending'+(hwT.length?' · '+hwT.length+' today':''):(db.school[0]?esc(schoolSub(db.school[0])):'Tap to add school note'))}
  <button class="card billscard" data-go="money"><span class="cardicon">🧾</span><span class="billtext"><b>Bills &amp; EMI</b><small>${db.bills.length?db.bills.length+' bills/EMIs · '+fmt(db.bills.reduce((a,b)=>a+ +b.amount,0))+' monthly'+(due7.length?' · '+fmt(due7Total)+' due in 7 days':' · nothing due in 7 days'):(emi.length?emi.length+' EMI entries · '+fmt(emiTotal)+' monthly · tap to set due dates':'No bills yet · Tap to add bill / EMI')}</small></span><em>Pay ›</em></button>
  </div><p class="footer">Family One v16 · Data saved on this phone + your Google Drive backup</p>`}
 if(screen==='money'){const mt=monthTotals();
  const mf=[['all','All'],['income','Income'],['expense','Expense'],['emi','EMI']];
  const usedCats=[...new Set(db.money.map(m=>m.category).filter(Boolean))];
  const list=[...db.money].reverse().filter(m=>(moneyFilter==='all'||(moneyFilter==='emi'?m.emi:m.type===moneyFilter))&&(moneyCatFilter==='All'||m.category===moneyCatFilter));
  const catTotals={};db.money.filter(m=>m.type==='expense'&&String(m.date||'').slice(0,7)===localToday().slice(0,7))
   .forEach(m=>{const c=m.category||'Other expense';catTotals[c]=(catTotals[c]||0)+ +m.amount});
  const topCats=Object.entries(catTotals).sort((a,b)=>b[1]-a[1]).slice(0,3);
  h=`<div class="hero"><small>Balance (all entries)</small><b class="${balCls(t.b)}">${signedFmt(t.b)}</b><span class="pos">Income +${fmt(t.i)}</span> · <span class="neg">Expense −${fmt(t.e)}</span>
  <span class="herosub">This month: <span class="pos">income +${fmt(mt.i)}</span> · <span class="neg">expense −${fmt(mt.e)}</span> · <span class="${balCls(mt.b)}">balance ${signedFmt(mt.b)}</span></span>
  ${topCats.length?`<span class="herosub neg">Top expense: ${topCats.map(x=>esc(x[0])+' −'+fmt(x[1])).join(' · ')}</span>`:''}</div>
 <button class="primary" data-add="money">+ Add income / expense</button>
 <button type="button" class="ghost importbtn" data-add="bills">🧾 + Add bill / EMI due date</button>
 <h3>Bills &amp; EMI due dates</h3>
 ${rows([...db.bills].sort((a,b)=>billDueIn(a)-billDueIn(b)),b=>`<div class="row billrow"><button type="button" class="rowmain" data-edit-kind="bills" data-edit-id="${esc(b.id)}"><span>${billPaid(b)?'✅':'🧾'} ${esc(b.name)}<small>${esc(b.category||'Bill')} · ${fmt(b.amount)} · due day ${b.dueDay} · next ${billNextDue(b).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}${billPaid(b)?' · paid this month':' · not paid'}${b.remindDays?' · remind '+b.remindDays+' day(s) before':''}</small></span><em>›</em></button><span class="rowactions"><button type="button" class="smallbtn" data-bill-paid="${esc(b.id)}">${billPaid(b)?'Undo paid':'Mark paid'}</button>${actBtns('bills',b.id)}</span></div>`,'No bills/EMI due dates yet — tap Add bill / EMI above')}
 <div class="chips">${mf.map(x=>`<button type="button" class="chip ${moneyFilter===x[0]?'on':''}" data-mfilter="${x[0]}">${x[1]}</button>`).join('')}</div>
 ${usedCats.length?`<label>Category filter</label><select id="moneyCatFilter"><option>All</option>${usedCats.map(c=>`<option ${moneyCatFilter===c?'selected':''}>${esc(c)}</option>`).join('')}</select>`:''}
 <h3>${moneyFilter==='emi'?'EMI list':'Entries'}</h3>
 ${rows(list,m=>`<div class="row"><button type="button" class="rowmain" data-edit-kind="money" data-edit-id="${esc(m.id)}"><span class="${m.type==='income'?'pos':'neg'}">${m.type==='income'?'⬆':'⬇'} ${esc(m.name)}${m.emi?' · EMI':''}<small>${esc(m.date||'')}${m.category?' · '+esc(m.category):''}${m.emi?' · due day '+(m.dueDay||'-')+' monthly':''}</small></span></button><span class="rowend"><em class="${m.type==='income'?'pos':'neg'}">${m.type==='income'?'+':'−'}${fmt(m.amount)}</em>${actBtns('money',m.id)}</span></div>`,
   moneyFilter==='emi'?'No EMI yet — tap Add above and tick Monthly EMI':'No entries here yet — tap Add above')}`}
 if(screen==='family'){h=`<button class="primary" data-add="people">+ Add family member</button>
 <p class="hint">Tap a name to see everything related to that person — documents, medical, school, homework and reminders.</p>`+
  rows(db.people,p=>{const rel=relatedFor(p),showSchool=isChildPerson(p);
   return `<div class="person"><button type="button" class="personmain" data-person="${esc(p.id)}"><i>${esc((p.name||'?')[0].toUpperCase())}</i><span class="persontext"><b>${esc(p.name)}</b><span>${esc(personSub(p))}</span><span class="relcount">📁 ${rel.docs.length} docs · 🏥 ${rel.medical.length}${showSchool?` · 🎒 ${rel.school.length} · 📚 ${rel.homework.filter(x=>!x.done).length} homework`:''} · 🔔 ${rel.reminders.filter(x=>!x.done).length}</span></span><em class="viewarrow">View ›</em></button>
   ${p.phone?`<span class="callrow"><a class="docbtn" href="tel:${esc(String(p.phone).replace(/[^+\d]/g,''))}">📞 Call</a><a class="docbtn" href="https://wa.me/${esc(String(p.phone).replace(/\D/g,''))}" target="_blank" rel="noopener">WhatsApp</a></span>`:''}${actBtns('people',p.id)}</div>`},'No family members yet — tap Add above')+
  (()=>{const rel=relatedFor({id:'__family',name:'Family'}),cnt=rel.docs.length+rel.medical.length+rel.school.length+rel.homework.length+rel.reminders.length;
   return cnt?`<div class="person"><button type="button" class="personmain" data-person="__family"><i>🏠</i><span class="persontext"><b>Family / unassigned</b><span>Records with no person selected — not assigned to anyone</span><span class="relcount">📁 ${rel.docs.length} docs · 🏥 ${rel.medical.length} · 🎒 ${rel.school.length} · 📚 ${rel.homework.length} · 🔔 ${rel.reminders.length}</span></span><em class="viewarrow">View ›</em></button></div>`:''})()}
 if(screen==='docs'){h=`<button class="primary" data-add="docs">+ Add document</button>
 <button type="button" class="ghost importbtn" id="importDrive">⬇️ Import from Google Drive</button>
 <p class="hint">Upload from phone to Drive, import a file already in Drive, or save a Drive / manual link.</p>
 <p class="privacywarn">🔒 Do not type passwords, OTPs or full bank details in notes. Share Aadhaar/PAN only with trusted people.</p>
 ${db.docs.length?`<div class="chips wrapchips">${['All',...new Set(db.docs.map(docOwner))].map(o=>`<button type="button" class="chip ${docOwnerFilter===o?'on':''}" data-owner-filter="${esc(o)}">${esc(o)}</button>`).join('')}</div>`:''}
 ${db.docs.length>1?`<input id="docSearch" type="search" placeholder="🔍 Search documents — Aadhaar, PAN, RC…" aria-label="Search documents">
 <p class="hint" id="docCount">${db.docs.length} documents</p>`:''}<div id="docList">`+
  rows(db.docs,d=>`<div class="row docrow" data-owner="${esc(docOwner(d))}" data-search="${esc(((d.name||'')+' '+(d.docType||'')+' '+docOwner(d)+' '+(d.expiryDate||'')+' '+(d.note||'')+' '+(d.fileName||'')).toLowerCase())}"><button type="button" class="rowmain docname" data-edit-kind="docs" data-edit-id="${esc(d.id)}"><span>${d.driveFileId?'☁️':'📄'} ${esc(d.name)}<small>${esc(docSub(d)||'Saved document')}</small></span><em>›</em></button><span class="docactions">${docLink(d)?`<a class="docbtn" href="${esc(docLink(d))}" target="_blank" rel="noopener">Open</a>`:''}<button type="button" class="docbtn" data-print-doc="${esc(d.id)}">🖨️ Print</button><button type="button" class="docbtn" data-share-doc="${esc(d.id)}">↗ Share</button><button type="button" class="docbtn" data-download-doc="${esc(d.id)}">⬇ Download</button>${actBtns('docs',d.id)}</span></div>`,'No documents yet — tap Add above')+
  `<div class="row empty" id="docNoMatch" hidden>No document matches your search.</div></div>`}
 if(screen==='reminders'){const sorted=[...db.reminders].sort((a,b)=>(a.done?1:0)-(b.done?1:0));
  h=`<button class="primary" data-add="reminders">+ Add reminder</button>
 ${'Notification'in window&&Notification.permission==='default'?'<button type="button" class="ghost" id="notifBtn">🔔 Enable phone notifications</button>':''}
 <p class="hint">Tap a reminder to mark it done. ${db.reminders.filter(r=>!r.done).length} pending. Use 📅 Calendar for a reliable phone-calendar reminder (best on iPhone).</p>`+
  rows(sorted,r=>`<div class="row ${r.done?'done':''}"><button type="button" class="rowmain" data-toggle="${esc(r.id)}"><span>${r.done?'✅':'🔔'} ${esc(r.name)}<small>${esc(reminderText(r))}</small></span><em>${r.done?'Done':'Tap done'}</em></button><span class="rowactions"><button type="button" class="smallbtn" data-cal="${esc(r.id)}">📅 Calendar</button>${actBtns('reminders',r.id)}</span></div>`,'No reminders yet — tap Add above')}
 if(screen==='medical'){const medMembers=[...new Set(db.medical.map(medMember).filter(Boolean))];
  h=`<button class="primary" data-add="medical">+ Add medical record</button>
 <p class="hint">Doctor visit, medicine, next visit and prescription/report — all in one record.</p><p class="privacywarn">🔒 Do not type passwords, OTPs or full bank details here.</p>
 ${medMembers.length>1?`<div class="chips wrapchips">${['All',...medMembers].map(o=>`<button type="button" class="chip ${medFilter===o?'on':''}" data-med-filter="${esc(o)}">${esc(o)}</button>`).join('')}</div>`:''}
 ${db.medical.length>1?'<input id="medSearch" type="search" placeholder="🔍 Search medical — name, doctor, medicine…" aria-label="Search medical records">':''}<div id="medList">`+
  rows(db.medical,m=>`<div class="row docrow" data-member="${esc(medMember(m))}" data-search="${esc((medTitle(m)+' '+medMember(m)+' '+(m.doctor||'')+' '+(m.medicine||'')+' '+(m.allergy||'')+' '+(m.note||'')).toLowerCase())}"><button type="button" class="rowmain docname" data-edit-kind="medical" data-edit-id="${esc(m.id)}"><span>🏥 ${esc(medTitle(m))}<small>${esc(medSub(m)||'Medical record')}</small></span><em>›</em></button><span class="docactions">${docLink(m)?`<a class="docbtn" href="${esc(docLink(m))}" target="_blank" rel="noopener">📎 Open</a>`:''}${actBtns('medical',m.id)}</span></div>`,'No medical records yet — tap Add above')+
  `<div class="row empty" id="medNoMatch" hidden>No medical record matches your search.</div></div>`}
 if(screen==='school'){const kids=[...new Set(db.school.map(m=>m.child).filter(Boolean))];
  const hwSorted=[...db.homework].sort((a,b)=>(a.done?1:0)-(b.done?1:0)||String(a.dueDate||a.date).localeCompare(String(b.dueDate||b.date)));
  h=`<div class="guide"><div class="guidehead"><b>📚 Homework — ${hwToday().length} pending today · ${hwPending().length} pending total</b></div>
  <button class="primary" data-add="homework">+ Add homework</button>
  ${rows(hwSorted,h=>`<div class="row ${h.done?'done':''}"><button type="button" class="rowmain" data-hw-toggle="${esc(h.id)}"><span>${h.done?'✅':'📚'} ${esc(h.task||h.name)}<small>${esc(hwSub(h))}</small></span><em>${h.done?'Done':'Tap done'}</em></button><span class="rowactions">${docLink(h)?`<a class="smallbtn" href="${esc(docLink(h))}" target="_blank" rel="noopener">📎</a>`:''}${actBtns('homework',h.id)}</span></div>`,'No homework yet — tap Add homework')}</div>
  <button class="primary" data-add="school">+ Add school note</button>
 <p class="hint">Child, school, class/section, fees, exam, teacher and homework — all in one note.</p>
 ${kids.length>1?`<div class="chips wrapchips">${['All',...kids].map(o=>`<button type="button" class="chip ${schoolFilter===o?'on':''}" data-school-filter="${esc(o)}">${esc(o)}</button>`).join('')}</div>`:''}
 ${db.school.length>1?'<input id="schoolSearch" type="search" placeholder="🔍 Search school — fees, exam, teacher…" aria-label="Search school notes">':''}<div id="schoolList">`+
  rows(db.school,m=>`<div class="row docrow" data-child="${esc(m.child||'')}" data-search="${esc((schoolTitle(m)+' '+(m.child||'')+' '+(m.school||'')+' '+(m.className||'')+' '+(m.teacherName||'')+' '+(m.note||'')).toLowerCase())}"><button type="button" class="rowmain docname" data-edit-kind="school" data-edit-id="${esc(m.id)}"><span>🎒 ${esc(schoolTitle(m))}<small>${esc(schoolSub(m))}</small></span><em>›</em></button><span class="docactions">${docLink(m)?`<a class="docbtn" href="${esc(docLink(m))}" target="_blank" rel="noopener">📎 Open</a>`:''}${m.teacherPhone?`<a class="docbtn" href="tel:${esc(String(m.teacherPhone).replace(/[^+\d]/g,''))}">📞 Teacher</a>`:''}${actBtns('school',m.id)}</span></div>`,'No school notes yet — tap Add above')+
  `<div class="row empty" id="schoolNoMatch" hidden>No school note matches your search.</div></div>`}

 if(screen==='member'){
  const person=selectedPersonId==='__family'?{id:'__family',name:'Family / unassigned',relation:'Records with no person selected'}
   :db.people.find(p=>p.id===selectedPersonId);
  if(!person){screen='family';return render()}
  const rel=relatedFor(person),prefill=person.id==='__family'?'Family':person.name,showSchool=person.id==='__family'||isChildPerson(person);
  const alerts=[];
  rel.docs.forEach(d=>{const e=expiryInfo(d);if(e&&e.n<=30)alerts.push('📁 '+d.name+' — '+e.label)});
  rel.medical.forEach(m=>{const v=nextVisitInfo(m);if(v&&v.n<=7)alerts.push('🏥 '+medTitle(m)+' — '+v.label)});
  if(showSchool)rel.school.forEach(m=>{const f=daysTo(m.feeDueDate),e=daysTo(m.examDate);
   if(f!==null&&f<=7)alerts.push('🎒 Fee '+(f<0?'was due ':'due ')+fmtDate(m.feeDueDate)+(+m.feeAmount?' · '+fmt(m.feeAmount):''));
   if(e!==null&&e<=7)alerts.push('📝 Exam '+fmtDate(m.examDate))});
  if(showSchool)rel.homework.filter(x=>!x.done&&(x.dueDate||x.date||'')<=localToday()).forEach(x=>alerts.push('📚 Homework pending: '+(x.subject?x.subject+' — ':'')+(x.task||x.name)));
  rel.reminders.filter(r=>!r.done&&r.date&&r.date<=localToday()).forEach(r=>alerts.push('🔔 Reminder: '+r.name+' · '+reminderText(r)));
  rel.bills.filter(b=>!billPaid(b)&&billDueIn(b)<=7).forEach(b=>alerts.push('🧾 '+b.name+' '+fmt(b.amount)+' due '+billNextDue(b).toLocaleDateString('en-IN',{day:'numeric',month:'short'})));
  const sec=(id,icon,title,list,fn,empty)=>`<h3 id="sec-${id}">${icon} ${title} (${list.length})</h3>`+rows(list,fn,empty);
  const docRow=d=>`<div class="row docrow"><button type="button" class="rowmain" data-edit-kind="docs" data-edit-id="${esc(d.id)}"><span>${d.driveFileId?'☁️':'📄'} ${esc(d.name)}<small>${esc(docSub(d)||'Saved document')}</small></span><em>›</em></button><span class="docactions">${docLink(d)?`<a class="docbtn" href="${esc(docLink(d))}" target="_blank" rel="noopener">Open</a>`:''}<button type="button" class="docbtn" data-print-doc="${esc(d.id)}">🖨️ Print</button><button type="button" class="docbtn" data-share-doc="${esc(d.id)}">↗ Share</button><button type="button" class="docbtn" data-download-doc="${esc(d.id)}">⬇ Download</button>${actBtns('docs',d.id)}</span></div>`;
  h=`<button type="button" class="ghost backbtn" data-go="family">‹ Back to Family</button>
  <div class="hero memberhero"><div class="memberhead"><i>${esc((person.name||'?')[0].toUpperCase())}</i><div><b>${esc(person.name)}</b><span>${esc(personSub(person)||'Tap Edit to add relation, phone, blood group…')}</span></div></div>
  ${person.phone?`<span class="callrow"><a class="docbtn" href="tel:${esc(String(person.phone).replace(/[^+\d]/g,''))}">📞 Call</a><a class="docbtn" href="https://wa.me/${esc(String(person.phone).replace(/\D/g,''))}" target="_blank" rel="noopener">WhatsApp</a></span>`:''}
  ${person.id!=='__family'?`<span class="rowactions memberacts">${actBtns('people',person.id)}</span>`:''}</div>
  <div class="countgrid">${[['docs','📁','Documents',rel.docs.length],['medical','🏥','Medical',rel.medical.length],...(showSchool?[['school','🎒','School',rel.school.length],['homework','📚','Homework',rel.homework.filter(x=>!x.done).length+' pending']]:[]),['reminders','🔔','Reminders',rel.reminders.filter(x=>!x.done).length+' pending'],['money','💰','Money / Bills',rel.money.length+rel.bills.length]].map(x=>`<a class="countchip" href="#sec-${x[0]}"><span>${x[1]}</span><b>${x[3]}</b><small>${x[2]}</small></a>`).join('')}</div>
  ${alerts.length?`<div class="alertstrip memberalerts"><b>⚠️ Needs attention</b><small>${alerts.map(esc).join('<br>')}</small></div>`:''}
  <h3>Quick add for ${esc(person.name)}</h3>
  <div class="quickgrid memberquick">${[['docs','📁','Add document'],['medical','🏥','Add medical'],...(showSchool?[['school','🎒','Add school'],['homework','📚','Add homework']]:[]),['reminders','🔔','Add reminder'],['money','💰','Add money']].map(x=>`<button type="button" class="quickbtn" data-quick-person="${x[0]}" data-prefill="${esc(prefill)}"><span>${x[1]}</span>${x[2]}</button>`).join('')}</div>`
  +sec('docs','📁','Documents',rel.docs,docRow,'No documents for '+esc(person.name)+' yet — tap Add document above')
  +sec('medical','🏥','Medical records',rel.medical,m=>`<div class="row docrow"><button type="button" class="rowmain" data-edit-kind="medical" data-edit-id="${esc(m.id)}"><span>🏥 ${esc(medTitle(m))}<small>${esc(medSub(m)||'Medical record')}</small></span><em>›</em></button><span class="docactions">${docLink(m)?`<a class="docbtn" href="${esc(docLink(m))}" target="_blank" rel="noopener">📎 Open</a>`:''}${actBtns('medical',m.id)}</span></div>`,'No medical records yet')
  +(showSchool?sec('school','🎒','School records',rel.school,m=>`<div class="row docrow"><button type="button" class="rowmain" data-edit-kind="school" data-edit-id="${esc(m.id)}"><span>🎒 ${esc(schoolTitle(m))}<small>${esc(schoolSub(m))}</small></span><em>›</em></button><span class="docactions">${docLink(m)?`<a class="docbtn" href="${esc(docLink(m))}" target="_blank" rel="noopener">📎 Open</a>`:''}${m.teacherPhone?`<a class="docbtn" href="tel:${esc(String(m.teacherPhone).replace(/[^+\d]/g,''))}">📞 Teacher</a>`:''}${actBtns('school',m.id)}</span></div>`,'No school records yet')
  +sec('homework','📚','Homework',[...rel.homework].sort((a,b)=>(a.done?1:0)-(b.done?1:0)),x=>`<div class="row ${x.done?'done':''}"><button type="button" class="rowmain" data-hw-toggle="${esc(x.id)}"><span>${x.done?'✅':'📚'} ${esc(x.task||x.name)}<small>${esc(hwSub(x))}</small></span><em>${x.done?'Done':'Tap done'}</em></button><span class="rowactions">${docLink(x)?`<a class="smallbtn" href="${esc(docLink(x))}" target="_blank" rel="noopener">📎</a>`:''}${actBtns('homework',x.id)}</span></div>`,'No homework yet'):'')
  +sec('reminders','🔔','Reminders',[...rel.reminders].sort((a,b)=>(a.done?1:0)-(b.done?1:0)),r=>`<div class="row ${r.done?'done':''}"><button type="button" class="rowmain" data-toggle="${esc(r.id)}"><span>${r.done?'✅':'🔔'} ${esc(r.name)}<small>${esc(reminderText(r))}</small></span><em>${r.done?'Done':'Tap done'}</em></button><span class="rowactions"><button type="button" class="smallbtn" data-cal="${esc(r.id)}">📅 Calendar</button>${actBtns('reminders',r.id)}</span></div>`,'No reminders yet')
  +sec('money','💰','Bills & money',rel.bills,b=>`<div class="row billrow"><button type="button" class="rowmain" data-edit-kind="bills" data-edit-id="${esc(b.id)}"><span>${billPaid(b)?'✅':'🧾'} ${esc(b.name)}<small>${esc(b.category||'Bill')} · ${fmt(b.amount)} · due day ${b.dueDay}${billPaid(b)?' · paid this month':' · not paid'}</small></span><em>›</em></button><span class="rowactions"><button type="button" class="smallbtn" data-bill-paid="${esc(b.id)}">${billPaid(b)?'Undo paid':'Mark paid'}</button>${actBtns('bills',b.id)}</span></div>`,'No linked bills')
  +rows(rel.money,m=>`<div class="row"><button type="button" class="rowmain" data-edit-kind="money" data-edit-id="${esc(m.id)}"><span class="${m.type==='income'?'pos':'neg'}">${m.type==='income'?'⬆':'⬇'} ${esc(m.name)}<small>${esc(m.date||'')}${m.category?' · '+esc(m.category):''}</small></span><em class="${m.type==='income'?'pos':'neg'}">${m.type==='income'?'+':'−'}${fmt(m.amount)}</em></button>${actBtns('money',m.id)}</div>`,'No linked money entries')}
 if(screen==='settings'){h=`<div class="settingsbox"><h3>Family name</h3>
 <label for="familyName">Name shown on Home</label>
 <input id="familyName" maxlength="60" value="${esc(db.settings.familyName)}" placeholder="e.g. Your family">
 <button class="primary" id="saveSettings">Save settings</button>
 <p>Saved on this phone and included in backup.</p></div>
 <div class="settingsbox"><h3>☁️ Google Drive backup</h3>
 <p>Backs up <b>everything</b> — money, family, documents, reminders, medical, school and settings — to <b>Family-One-Backup.json</b> in your own Drive. The app can access only files it creates (drive.file). Last 7 dated backup versions are also kept in Drive.</p>
 <p id="driveStatus" role="status" aria-live="polite">${esc(driveStatusText())}</p>
 <p id="driveLast">${driveState.lastSyncedAt?'Last backup: '+esc(new Date(driveState.lastSyncedAt).toLocaleString('en-IN')):'Last backup: Not backed up yet'}</p>
 <label class="toggle"><input type="checkbox" id="driveAuto" ${driveState.autoBackupEnabled!==false?'checked':''}> Auto backup after every change</label>
 ${driveState.connected?`<button type="button" class="primary" id="driveBackupNow">☁️ Backup now — everything</button>
 <button type="button" class="ghost" id="driveRestore">⬆️ Restore from Google Drive</button>
 <button type="button" class="ghost" id="driveDisconnect">Disconnect Drive</button>`
 :`<button type="button" class="primary" id="driveConnect">Connect Google Drive &amp; backup everything</button>
 <button type="button" class="ghost" id="driveRestore">⬆️ Restore from Google Drive</button>`}
 <details><summary>🔧 Developer settings (family members: do not change)</summary><p class="privacywarn">⚠️ Only for setup by the app owner. Changing these can break Google Drive backup/import.</p>
 <label>Custom Google OAuth Client ID (optional)</label>
 <input id="driveClientId" value="${esc(driveState.clientId||'')}" placeholder="Leave blank for built-in">
 <button type="button" class="ghost" id="driveClientSave">Save Client ID</button>
 <label>Google Picker API key (optional, for Import from Drive)</label>
 <input id="pickerApiKey" value="${esc(driveState.pickerApiKey||'')}" placeholder="Leave blank to use list + paste link">
 <button type="button" class="ghost" id="pickerKeySave">Save Picker API key</button>
 <p>With a Picker API key, Import opens Google's file picker so you can choose any file in your Drive. Without it, Import lists files this app created/uploaded (drive.file permission) and you can paste a Drive link for other files. To get a key: Google Cloud Console → enable Google Picker API → Credentials → Create API key.</p>
 <p>If Google shows an origin error, add this site origin to the OAuth client's Authorized JavaScript origins in Google Cloud Console.</p></details></div>
 <div class="settingsbox"><h3>🔒 App lock (PIN)</h3>
 <p>${db.settings.lock?'PIN lock is ON. The app locks on open and after inactivity.':'Protect Aadhaar, PAN, money and medical details with a 4–8 digit PIN.'}</p>
 <label>${db.settings.lock?'New PIN (to change)':'Set PIN (4–8 digits)'}</label><input id="lockPin1" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="••••">
 <label>Enter PIN again to confirm</label><input id="lockPin2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="••••">
 <label>Auto-lock after</label><select id="lockMins">${[1,5,15,30].map(m=>`<option value="${m}" ${(db.settings.lock?.mins||5)===m?'selected':''}>${m} minute${m>1?'s':''} of no use</option>`).join('')}<option value="0" ${db.settings.lock&&db.settings.lock.mins===0?'selected':''}>Only on open / manual Lock</option></select>
 <button type="button" class="primary" id="lockSave">${db.settings.lock?'Change PIN':'Set PIN lock'}</button>
 ${db.settings.lock?'<button type="button" class="ghost" id="lockNow">🔒 Lock now</button><button type="button" class="ghost" id="lockOff">Turn off PIN lock</button>':''}
 <p>Remember your PIN. If you forget it, your data and Google Drive backup are still safe, but this phone copy stays locked — restore the backup on another phone/browser. PIN is stored only as a salted hash, never as plain text.</p></div>
 <div class="settingsbox"><h3>🗑️ Trash</h3><p>${db.trash.length} deleted item${db.trash.length===1?'':'s'} kept for 30 days. Restore anything deleted by mistake.</p>
 <button type="button" class="ghost" data-go="trash">Open Trash</button></div>
 <button class="ghost" id="settingsBackup">File backup / restore (JSON)</button>
 <div class="settingsbox"><h3>📲 Install &amp; data safety</h3>
 <p>${isStandalone()?'Family One is installed on this phone ✓':'Install: iPhone Safari Share ⬆️ → Add to Home Screen. Android Chrome ⋮ → Install app.'}</p>
 ${installPrompt&&!isStandalone()?'<button type="button" class="primary" id="installNow2">Install app</button>':''}
 <p>Your data: ${db.money.length} money · ${db.bills.length} bills · ${db.people.length} family · ${db.docs.length} documents · ${db.reminders.length} reminders · ${db.medical.length} medical · ${db.school.length} school · ${db.homework.length} homework · ${db.trash.length} in trash.</p>
 <p>Data lives on this phone. Google Drive backup / JSON export keeps a safe copy. Before deleting the home-screen app or clearing Safari data, back up first — deleting can remove phone data.</p>
 <button type="button" class="ghost" id="showGuide">Show start-here guide again</button>
 <p class="footer">Family One v16</p></div>`}
 if(screen==='trash'){h=`<p class="hint">Deleted items stay here 30 days, then are removed automatically. Documents: the Drive file itself is never deleted by Family One.</p>`+
  rows(db.trash,t=>`<div class="row"><span>🗑️ ${esc(t.item?.name||'Item')}<small>${esc(t.kind)} · deleted ${new Date(t.deletedAt).toLocaleString('en-IN')}</small></span><span class="rowactions"><button type="button" class="smallbtn" data-trash-restore="${esc(t.id)}">Restore</button><button type="button" class="smallbtn acticon danger" data-trash-del="${esc(t.id)}" aria-label="Delete forever" title="Delete forever">🗑️</button></span></div>`,'Trash is empty ✓')}
 app.innerHTML=h;
 document.getElementById('nav').innerHTML=
  `<button data-go="home" class="${screen==='home'?'on':''}">🏠<span>Home</span></button>
   <button data-go="money" class="${screen==='money'?'on':''}">💰<span>Money</span></button>
   <button class="plus" id="quickAdd" aria-label="Add">+</button>
   <button data-go="reminders" class="${screen==='reminders'?'on':''}">🔔<span>Remind</span></button>
   <button data-go="family" class="${screen==='family'?'on':''}">👨‍👩‍👧<span>Family</span></button>`;
 document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{screen=b.dataset.go;render();scrollTo(0,0)});
 document.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>{selectedPersonId=b.dataset.person;screen='member';render();scrollTo(0,0)});
 document.querySelectorAll('[data-quick-person]').forEach(b=>b.onclick=()=>openAdd(b.dataset.quickPerson,null,b.dataset.prefill));
 document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>openAdd(b.dataset.add));
 document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>{const r=db.reminders.find(x=>x.id===b.dataset.toggle);
 if(!r.done&&r.repeat&&r.repeat!=='once'&&r.date){const d=new Date(r.date+'T00:00:00');
  if(r.repeat==='daily')d.setDate(d.getDate()+1);else if(r.repeat==='weekly')d.setDate(d.getDate()+7);
  else if(r.repeat==='monthly')d.setMonth(d.getMonth()+1);else if(r.repeat==='yearly')d.setFullYear(d.getFullYear()+1);
  r.date=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  toast('Done ✓ Next: '+fmtDate(r.date))}else r.done=!r.done;save();render()});
 document.querySelectorAll('[data-cal]').forEach(b=>b.onclick=()=>{const r=db.reminders.find(x=>x.id===b.dataset.cal);if(r)downloadIcs(r)});
 const nb=document.getElementById('notifBtn');if(nb)nb.onclick=async()=>{const p=await Notification.requestPermission().catch(()=>'denied');
  toast(p==='granted'?'Notifications on ✓':'Notifications not allowed — use 📅 Calendar');render()};
 document.querySelectorAll('[data-owner-filter]').forEach(b=>b.onclick=()=>{docOwnerFilter=b.dataset.ownerFilter;render()});
 document.querySelectorAll('[data-med-filter]').forEach(b=>b.onclick=()=>{medFilter=b.dataset.medFilter;render()});
 const ms=document.getElementById('medSearch');
 const applyMedFilter=()=>{const q=ms?ms.value.trim().toLowerCase():'';let shown=0;
  document.querySelectorAll('#medList .docrow').forEach(r=>{const hit=(!q||r.dataset.search.includes(q))&&(medFilter==='All'||r.dataset.member===medFilter);r.hidden=!hit;if(hit)shown++});
  const nm=document.getElementById('medNoMatch');if(nm)nm.hidden=shown>0};
 if(ms)ms.oninput=applyMedFilter;
 if(medFilter!=='All')applyMedFilter();
 document.querySelectorAll('[data-hw-toggle]').forEach(b=>b.onclick=()=>{const h=db.homework.find(x=>x.id===b.dataset.hwToggle);if(!h)return;
  if(!h.done&&h.repeat&&h.repeat!=='once'){const adv=iso=>{const d=new Date((iso||localToday())+'T00:00:00');
    do{d.setDate(d.getDate()+1)}while(h.repeat==='weekdays'&&(d.getDay()===0||d.getDay()===6));
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
   h.date=adv(h.date);h.dueDate=adv(h.dueDate||h.date);toast('Done ✓ Next homework: '+fmtDate(h.dueDate))}
  else h.done=!h.done;save();render()});
 document.querySelectorAll('[data-school-filter]').forEach(b=>b.onclick=()=>{schoolFilter=b.dataset.schoolFilter;render()});
 const ss=document.getElementById('schoolSearch');
 const applySchoolFilter=()=>{const q=ss?ss.value.trim().toLowerCase():'';let shown=0;
  document.querySelectorAll('#schoolList .docrow').forEach(r=>{const hit=(!q||r.dataset.search.includes(q))&&(schoolFilter==='All'||r.dataset.child===schoolFilter);r.hidden=!hit;if(hit)shown++});
  const nm=document.getElementById('schoolNoMatch');if(nm)nm.hidden=shown>0};
 if(ss)ss.oninput=applySchoolFilter;
 if(schoolFilter!=='All')applySchoolFilter();
 document.querySelectorAll('[data-bill-paid]').forEach(b=>b.onclick=()=>toggleBillPaid(b.dataset.billPaid));
 document.querySelectorAll('[data-trash-restore]').forEach(b=>b.onclick=()=>{const t=db.trash.find(x=>x.id===b.dataset.trashRestore);
  if(!t)return;db[t.kind].push(t.item);db.trash=db.trash.filter(x=>x.id!==t.id);save();render();toast('Restored ✓')});
 document.querySelectorAll('[data-trash-del]').forEach(b=>b.onclick=()=>{if(confirm('Delete forever? This cannot be undone.')){
  db.trash=db.trash.filter(x=>x.id!==b.dataset.trashDel);save();render();toast('Deleted forever')}});
 const mcf=document.getElementById('moneyCatFilter');if(mcf)mcf.onchange=()=>{moneyCatFilter=mcf.value;render()};
 document.querySelectorAll('[data-mfilter]').forEach(b=>b.onclick=()=>{moneyFilter=b.dataset.mfilter;render()});
 document.querySelectorAll('[data-edit-kind]').forEach(b=>b.onclick=()=>openAdd(b.dataset.editKind,b.dataset.editId));
 document.querySelectorAll('[data-del-kind]').forEach(b=>b.onclick=()=>{
  const kind=b.dataset.delKind,id=b.dataset.delId,item=(db[kind]||[]).find(x=>x.id===id);
  const label=kind==='docs'?'Delete this document record?'+(item&&item.driveFileId?' The file stays in your Google Drive.':'')
   :'Delete "'+(item?item.name:'this')+'"?';
  if(confirm(label+' It will stay in Trash for 30 days.')){db[kind]=db[kind].filter(x=>x.id!==id);
   const tr={id:uid(),kind,item,deletedAt:Date.now()};db.trash.unshift(tr);save();render();showUndo(tr)}});
 const qa=document.getElementById('quickAdd');if(qa)qa.onclick=openQuickAdd;
 const gd=document.getElementById('guideDone');if(gd)gd.onclick=()=>{db.settings.onboardDone=true;save();render()};
 const ih=document.getElementById('installHide');if(ih)ih.onclick=()=>{db.settings.installDismissed=true;save();render()};
 const doInstall=async()=>{if(installPrompt){installPrompt.prompt();await installPrompt.userChoice.catch(()=>{});installPrompt=null;render()}
  else toast('Use Share ⬆️ → Add to Home Screen')};
 const in1=document.getElementById('installNow');if(in1)in1.onclick=doInstall;
 const in2=document.getElementById('installNow2');if(in2)in2.onclick=doInstall;
 const sg=document.getElementById('showGuide');if(sg)sg.onclick=()=>{db.settings.onboardDone=false;db.settings.installDismissed=false;save();screen='home';render();toast('Guide shown on Home')};
 const ds=document.getElementById('docSearch');
 if(ds)ds.oninput=()=>{const q=ds.value.trim().toLowerCase();let shown=0;
  document.querySelectorAll('#docList .docrow').forEach(r=>{const hit=(!q||r.dataset.search.includes(q))&&(docOwnerFilter==='All'||r.dataset.owner===docOwnerFilter);r.hidden=!hit;if(hit)shown++});
  const nm=document.getElementById('docNoMatch');if(nm)nm.hidden=shown>0;
  const dc=document.getElementById('docCount');if(dc)dc.textContent=q?shown+' of '+db.docs.length+' documents':db.docs.length+' documents'};
 if(docOwnerFilter!=='All')document.querySelectorAll('#docList .docrow').forEach(r=>{r.hidden=r.dataset.owner!==docOwnerFilter});
 document.querySelectorAll('[data-print-doc]').forEach(b=>b.onclick=()=>{const d=db.docs.find(x=>x.id===b.dataset.printDoc);if(d)openPrintDoc(d)});
 document.querySelectorAll('[data-share-doc]').forEach(b=>b.onclick=()=>{const d=db.docs.find(x=>x.id===b.dataset.shareDoc);if(d)shareDoc(d)});
 document.querySelectorAll('[data-download-doc]').forEach(b=>b.onclick=()=>{const d=db.docs.find(x=>x.id===b.dataset.downloadDoc);if(d)downloadDoc(d)});
 const imp=document.getElementById('importDrive');if(imp)imp.onclick=()=>openImportDrive();
 const saveSettings=document.getElementById('saveSettings');
 if(saveSettings)saveSettings.onclick=()=>{db.settings.familyName=document.getElementById('familyName').value.trim();

save();render();toast('Settings saved ✓')};
 const settingsBackup=document.getElementById('settingsBackup');
 if(settingsBackup)settingsBackup.onclick=openFileBackup;
 const ls=document.getElementById('lockSave');if(ls)ls.onclick=()=>setPinLock();
 const ln=document.getElementById('lockNow');if(ln)ln.onclick=()=>lockApp();
 const lo=document.getElementById('lockOff');if(lo)lo.onclick=async()=>{const pin=prompt('Enter current PIN to turn off lock');if(pin===null)return;
  if(await verifyPin(pin)){delete db.settings.lock;saveLocal();render();toast('PIN lock off')}else toast('Wrong PIN')};
 prepareDrive();
 const dc=document.getElementById('driveConnect');if(dc)dc.onclick=ev=>backupAllToDrive(ev.currentTarget);
 const dbn=document.getElementById('driveBackupNow');if(dbn)dbn.onclick=ev=>backupAllToDrive(ev.currentTarget);
 const dr=document.getElementById('driveRestore');if(dr)dr.onclick=ev=>restoreFromDrive(ev.currentTarget);
 const dd=document.getElementById('driveDisconnect');if(dd)dd.onclick=()=>disconnectDrive();
 const da=document.getElementById('driveAuto');if(da)da.onchange=()=>{driveState.autoBackupEnabled=da.checked;saveDriveState();toast('Auto backup '+(da.checked?'ON':'OFF'));if(da.checked)scheduleDriveAuto();render()};
 const pks=document.getElementById('pickerKeySave');if(pks)pks.onclick=()=>{driveState.pickerApiKey=document.getElementById('pickerApiKey').value.trim();saveDriveState();toast(driveState.pickerApiKey?'Picker API key saved':'Picker API key cleared')};
 const dcs=document.getElementById('driveClientSave');if(dcs)dcs.onclick=()=>{driveState.clientId=document.getElementById('driveClientId').value.trim();driveTokenClient=null;driveTokenClientFor='';saveDriveState();prepareDrive();toast('Client ID saved')};
}
function showUndo(tr){const el=document.getElementById('toast');el.innerHTML='Deleted — in Trash 30 days. <button type="button" id="undoBtn" class="undobtn">Undo</button>';
 el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,6000);
 document.getElementById('undoBtn').onclick=()=>{db[tr.kind].push(tr.item);db.trash=db.trash.filter(x=>x.id!==tr.id);
  save();el.hidden=true;render();toast('Restored ✓')}}
function toggleBillPaid(id){const b=db.bills.find(x=>x.id===id);if(!b)return;const ym=localToday().slice(0,7);
 b.paidMonths=b.paidMonths||[];
 if(billPaid(b,ym)){b.paidMonths=b.paidMonths.filter(x=>x!==ym);
  db.money=db.money.filter(m=>!(m.billId===b.id&&m.billMonth===ym));toast('Marked not paid')}
 else{b.paidMonths.push(ym);
  if(confirm('Paid ✓ Add '+fmt(b.amount)+' expense entry in Money for '+b.name+'? Tap Cancel if you already added it — this avoids double counting.'))
   db.money.push({id:uid(),type:'expense',name:b.name,amount:+b.amount,date:localToday(),emi:/loan/i.test(b.category||''),dueDay:b.dueDay,billId:b.id,billMonth:ym});
  toast('Paid this month ✓')}
 save();render()}
function downloadIcs(r){const date=r.date||localToday(),time=(r.time||'09:00').replace(':','')+'00';
 const dt=date.replaceAll('-','')+'T'+time;
 const rule=r.repeat&&r.repeat!=='once'?'\r\nRRULE:FREQ='+r.repeat.toUpperCase():'';
 const alarm=r.remindBefore==='1 hour'?'\r\nBEGIN:VALARM\r\nTRIGGER:-PT1H\r\nACTION:DISPLAY\r\nEND:VALARM':
  r.remindBefore==='1 day'?'\r\nBEGIN:VALARM\r\nTRIGGER:-P1D\r\nACTION:DISPLAY\r\nEND:VALARM':
  r.remindBefore==='7 days'?'\r\nBEGIN:VALARM\r\nTRIGGER:-P7D\r\nACTION:DISPLAY\r\nEND:VALARM':'';
 const ics='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Family One//EN\r\nBEGIN:VEVENT\r\nUID:'+r.id+'@familyone\r\nDTSTART:'+dt+rule+
  '\r\nSUMMARY:'+String(r.name).replace(/[,;]/g,' ')+'\r\nDESCRIPTION:Family One reminder'+(r.assignee?' for '+r.assignee:'')+alarm+'\r\nEND:VEVENT\r\nEND:VCALENDAR';
 const blob=new Blob([ics],{type:'text/calendar'}),file=new File([blob],'family-one-reminder.ics',{type:'text/calendar'});
 if(navigator.canShare&&navigator.canShare({files:[file]}))navigator.share({files:[file],title:r.name}).catch(()=>{});
 else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='family-one-reminder.ics';a.click()}
 toast('Calendar file ready — open it to add 📅')}
let notifiedKey='';
function checkNotifications(){if(!('Notification'in window)||Notification.permission!=='granted')return;
 const now=new Date(),key=localToday()+now.getHours();if(notifiedKey===key)return;notifiedKey=key;
 db.reminders.filter(r=>!r.done&&r.date===localToday()).forEach(r=>{try{new Notification('🔔 Family One: '+r.name,{body:reminderText(r)})}catch{}});
 billsDue7().filter(b=>billDueIn(b)<=(+b.remindDays||0)).forEach(b=>{try{new Notification('🧾 Bill due: '+b.name,{body:fmt(b.amount)+' due '+billNextDue(b).toLocaleDateString('en-IN')})}catch{}})}
// ---- App lock PIN (salted SHA-256 hash only, never plain PIN) ----
async function pinHash(pin,salt){const txt=salt+':'+pin;
 if(crypto?.subtle){const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt));
  return[...new Uint8Array(buf)].map(x=>x.toString(16).padStart(2,'0')).join('')}
 let h=5381;for(const c of txt)h=((h<<5)+h+c.charCodeAt(0))>>>0;return 'fallback'+h}
async function verifyPin(pin){const l=db.settings.lock;if(!l)return true;return await pinHash(pin,l.salt)===l.hash}
async function setPinLock(){const a=document.getElementById('lockPin1').value.trim(),b=document.getElementById('lockPin2').value.trim();
 if(!/^\d{4,8}$/.test(a))return toast('PIN must be 4–8 digits');
 if(a!==b)return toast('PINs do not match — enter again');
 if(db.settings.lock){const cur=prompt('Enter current PIN to change it');if(cur===null)return;
  if(!await verifyPin(cur))return toast('Wrong current PIN')}
 const salt=Math.random().toString(36).slice(2)+Date.now().toString(36);
 db.settings.lock={salt,hash:await pinHash(a,salt),mins:+document.getElementById('lockMins').value};
 saveLocal();render();toast('PIN lock set ✓ Remember your PIN')}
let lockTimer=null;
function armAutoLock(){clearTimeout(lockTimer);const mins=db.settings.lock?.mins;
 if(db.settings.lock&&mins>0)lockTimer=setTimeout(lockApp,mins*60000)}
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{if(!document.getElementById('lockOverlay'))armAutoLock()},{passive:true}));
function lockApp(){if(!db.settings.lock||document.getElementById('lockOverlay'))return;
 const o=document.createElement('div');o.id='lockOverlay';
 o.innerHTML=`<div class="lockbox"><div class="lockicon">🏠🔒</div><h2>Family One locked</h2>
 <p>Enter your PIN to open.</p><input id="unlockPin" type="password" inputmode="numeric" maxlength="8" placeholder="••••" autocomplete="current-password">
 <button type="button" class="primary" id="unlockBtn">Unlock</button><p id="lockMsg" class="hint"></p>
 <p class="hint">Forgot PIN? Your data and Google Drive backup are safe. Restore the backup on another phone/browser to access your records.</p></div>`;
 document.body.appendChild(o);const input=document.getElementById('unlockPin');setTimeout(()=>input.focus(),50);
 const tryUnlock=async()=>{if(await verifyPin(input.value.trim())){o.remove();armAutoLock();toast('Unlocked ✓')}
  else{document.getElementById('lockMsg').textContent='Wrong PIN — try again.';input.value='';input.focus()}};
 document.getElementById('unlockBtn').onclick=tryUnlock;
 input.addEventListener('keydown',e=>{if(e.key==='Enter')tryUnlock()})}
function openAdd(kind,editId,prefill){
 const sheet=document.getElementById('sheet');
 const editing=editId?(db[kind]||[]).find(x=>x.id===editId):null;
 let type=editing&&kind==='money'?(editing.type||'expense'):'expense';
 const titles={money:'Add money',people:'Add family member',docs:'Add document',reminders:'Add reminder',medical:'Add medical record',school:'Add school note',homework:'Add homework',bills:'Add bill / EMI'};
 sheet.innerHTML=`<div class="panel"><h2>${editing?'Edit':'Add'} ${titles[kind].replace(/^Add /,'')}</h2>
 ${kind==='money'?`<div class="seg"><button id="segE" class="${type==='expense'?'on':''}">Expense</button><button id="segI" class="${type==='income'?'on':''}">Income</button></div>
 <label id="fCatLabel">${type==='income'?'Income category':'Expense category'}</label>
 <select id="fCategory"><option value="">Select ${type} category</option>${moneyCats(type).map(c=>`<option ${editing&&editing.category===c?'selected':''}>${esc(c)}</option>`).join('')}<option value="__custom" ${editing&&editing.category&&!moneyCats(type).includes(editing.category)?'selected':''}>Custom category…</option></select>
 <input id="fCategoryCustom" placeholder="Custom category name" value="${editing&&editing.category&&!moneyCats(type).includes(editing.category)?esc(editing.category):''}" ${editing&&editing.category&&!moneyCats(type).includes(editing.category)?'':'hidden'}>
 <label>Name</label><input id="fName" placeholder="e.g. EB bill" value="${editing?esc(editing.name):(prefill&&prefill!=='Family'?esc(prefill+' '):'')}"><label>Amount ₹</label><input id="fAmt" type="number" inputmode="numeric" value="${editing?esc(editing.amount):''}">
 <label>Date</label><input id="fDate" type="date" value="${editing&&editing.date?esc(editing.date):localToday()}">
 <label><input id="fEmi" type="checkbox" style="width:auto" ${editing&&editing.emi?'checked':''}> Monthly EMI</label>`
 :kind==='docs'?`<label>Document type</label>
 <select id="fDocType"><option value="">Select document type</option>${DOC_TYPES.map(t=>`<option value="${esc(t)}" ${editing&&editing.docType===t?'selected':''}>${esc(t)}</option>`).join('')}</select>
 <label>Whose document?</label><select id="fOwner">${OWNERS.map(o=>`<option ${((editing?.owner)||prefill||'Family')===o||(o==='Other'&&!editing&&prefill&&!OWNERS.includes(prefill))?'selected':''}>${o}</option>`).join('')}</select>
 <input id="fOwnerCustom" placeholder="Custom owner name" value="${editing&&editing.owner&&!OWNERS.includes(editing.owner)?esc(editing.owner):(!editing&&prefill&&!OWNERS.includes(prefill)?esc(prefill):'')}" ${(editing&&editing.owner&&!OWNERS.includes(editing.owner))||(!editing&&prefill&&!OWNERS.includes(prefill))?'':'hidden'}>
 <label>Expiry / renewal date (optional)</label><input id="fExpiry" type="date" value="${editing?esc(editing.expiryDate||''):''}">
 ${editing?'<p class="hint">Editing name / type / owner / expiry / link / note. The saved file stays as it is — to replace the file, add a new document.</p>':''}
 <p class="hint big-hint">Step 1: select type above. Step 2: choose from phone. Step 3: tap Upload to Drive &amp; Save below.</p>
 <div class="uploadgrid">
 <label class="uploadbtn" for="fFile" id="docPick">📁<b>Choose file</b><small>PDF / photo / any file</small></label>
 <label class="uploadbtn" for="fCamera" id="docCamera">📷<b>Take photo</b><small>Use camera now</small></label></div>
 <input class="fileinput" id="fFile" type="file" accept="*/*">
 <input class="fileinput" id="fCamera" type="file" accept="image/*" capture="environment">
 <p id="fFileInfo" class="fileinfo" role="status" aria-live="polite">No file chosen yet. Tap Choose file or Take photo above.</p>
 <button type="button" class="ghost" id="fFileRemove" hidden>Remove chosen file</button>
 <label>Name</label><input id="fName" placeholder="e.g. Aadhaar card" value="${editing?esc(editing.name):''}">
 <label>${editing?'Google Drive / manual link':'Or paste Google Drive / manual link (optional)'}</label>
 <input id="fLink" inputmode="url" placeholder="https://drive.google.com/…" value="${editing?esc(docLink(editing)):''}">
 <label>Note</label><input id="fNote" placeholder="Optional note" value="${editing?esc(editing.note||''):''}">
 <p id="docStatus" role="status" aria-live="polite" class="hint"></p>`
 :kind==='reminders'?`<label>Name</label><input id="fName" value="${editing?esc(editing.name):''}" placeholder="e.g. Pay EB bill">
 <label>Date</label><input id="fRemDate" type="date" value="${editing?esc(editing.date||''):localToday()}">
 <label>Time</label><input id="fRemTime" type="time" value="${editing?esc(editing.time||'09:00'):'09:00'}">
 <label>Repeat</label><select id="fRepeat">${['once','daily','weekly','monthly','yearly'].map(x=>`<option ${editing&&editing.repeat===x?'selected':''}>${x}</option>`).join('')}</select>
 <label>Remind before</label><select id="fRemindBefore">${[['same','At the time'],['1 hour','1 hour before'],['1 day','1 day before'],['7 days','7 days before']].map(x=>`<option value="${x[0]}" ${editing&&editing.remindBefore===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select>
 <label>For whom?</label><select id="fAssignee">${OWNERS.map(o=>`<option ${((editing?.assignee)||prefill||'Family')===o?'selected':''}>${o}</option>`).join('')}</select>
 <label>Note / old text (optional)</label><input id="fNote" value="${editing?esc(editing.when||''):''}" placeholder="Optional">`
 :kind==='bills'?`<label>Bill / EMI name</label><input id="fName" value="${editing?esc(editing.name):''}" placeholder="e.g. Home loan EMI">
 <label>Amount ₹</label><input id="fAmt" type="number" inputmode="numeric" value="${editing?esc(editing.amount):''}">
 <label>Due day every month (1–31)</label><input id="fDueDay" type="number" min="1" max="31" inputmode="numeric" value="${editing?esc(editing.dueDay||1):'1'}">
 <label>Category</label><select id="fBillCat">${BILL_CATS.map(c=>`<option ${editing&&editing.category===c?'selected':''}>${c}</option>`).join('')}</select>
 <label>Remind before due</label><select id="fBillRemind">${[0,1,3,7].map(d=>`<option value="${d}" ${editing&&+editing.remindDays===d?'selected':''}>${d===0?'On due day':d+' day(s) before'}</option>`).join('')}</select>
 <p class="hint">Marking paid will ask before adding an expense entry, so money is never counted twice.</p>`
 :kind==='homework'?`<label>Child</label>${childSelect('fChild',editing?(editing.child||''):(prefill||'Harini'))}
 <label>Date</label><input id="fHwDate" type="date" value="${editing?esc(editing.date||''):localToday()}">
 <label>Subject</label><input id="fSubject" value="${editing?esc(editing.subject||''):''}" placeholder="e.g. Maths / English / Tamil">
 <label>Homework task</label><textarea id="fName" rows="2" placeholder="e.g. Page 24, questions 1–5">${editing?esc(editing.task||editing.name||''):''}</textarea>
 <label>Due date</label><input id="fHwDue" type="date" value="${editing?esc(editing.dueDate||''):localToday()}">
 <label>Repeat</label><select id="fHwRepeat">${[['once','Once'],['weekdays','Every weekday (Mon–Fri)'],['daily','Every day']].map(x=>`<option value="${x[0]}" ${editing&&editing.repeat===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select>
 <label>Attachment / photo link (optional)</label>
 <input id="fLink" inputmode="url" placeholder="Paste Google Drive / photo link" value="${editing?esc(docLink(editing)):''}">
 <label>Note</label><textarea id="fNote" rows="2" placeholder="Optional">${editing?esc(editing.note||''):''}</textarea>`
 :kind==='people'?`<label>Name</label><input id="fName" value="${editing?esc(editing.name):''}" placeholder="e.g. Harini">
 <label>Relation</label><input id="fRelation" value="${editing?esc(editing.relation||''):''}" placeholder="e.g. Daughter / Wife / Mother">
 <label>Date of birth</label><input id="fDob" type="date" value="${editing?esc(editing.dob||''):''}">
 <label>Phone number</label><input id="fPhone" type="tel" inputmode="tel" value="${editing?esc(editing.phone||''):''}" placeholder="e.g. 98XXXXXXXX">
 <label>Blood group</label><select id="fBlood"><option value="">Select blood group</option>${['A+','A-','B+','B-','O+','O-','AB+','AB-','Unknown'].map(g=>`<option ${editing&&editing.bloodGroup===g?'selected':''}>${g}</option>`).join('')}</select>
 <label>Emergency contact</label><input id="fEmergency" value="${editing?esc(editing.emergency||''):''}" placeholder="Name and phone">
 <label>Note</label><textarea id="fNote" rows="2" placeholder="Anything useful">${editing?esc(editing.note||''):''}</textarea>`
 :kind==='medical'?`<label>Family member</label>${memberSelect('fMember',editing?(editing.member||''):(prefill||'Family'))}
 <label>Title / reason</label><input id="fName" value="${editing?esc(medTitle(editing)):''}" placeholder="e.g. Fever — doctor visit">
 <label>Date</label><input id="fMedDate" type="date" value="${editing?esc(editing.date||''):localToday()}">
 <label>Doctor / hospital</label><input id="fDoctor" value="${editing?esc(editing.doctor||''):''}" placeholder="e.g. Dr Ravikanth, Kanchipuram">
 <label>Medicine &amp; duration</label><textarea id="fMedicine" rows="2" placeholder="e.g. Paracetamol 500mg — 3 days, morning &amp; night">${editing?esc(editing.medicine||''):''}</textarea>
 <label>Next visit date</label><input id="fNextVisit" type="date" value="${editing?esc(editing.nextVisit||''):''}">
 <label>Allergy / important note</label><input id="fAllergy" value="${editing?esc(editing.allergy||''):''}" placeholder="e.g. Penicillin allergy">
 <p class="hint big-hint">Prescription / report (optional): choose from phone to upload to Drive, or paste a Drive link below.</p>
 ${editing&&docLink(editing)?`<p class="fileinfo">📎 Saved attachment: ${esc(editing.fileName||'Open link')} — <a href="${esc(docLink(editing))}" target="_blank" rel="noopener" style="color:#f2c14e">Open</a>. Choosing a new file replaces it.</p>`:''}
 <div class="uploadgrid">
 <label class="uploadbtn" for="fFile" id="docPick">📁<b>Choose file</b><small>Prescription / report</small></label>
 <label class="uploadbtn" for="fCamera" id="docCamera">📷<b>Take photo</b><small>Use camera now</small></label></div>
 <input class="fileinput" id="fFile" type="file" accept="*/*">
 <input class="fileinput" id="fCamera" type="file" accept="image/*" capture="environment">
 <p id="fFileInfo" class="fileinfo" role="status" aria-live="polite">No file chosen. You can save without an attachment.</p>
 <button type="button" class="ghost" id="fFileRemove" hidden>Remove chosen file</button>
 <label>Or paste Google Drive link (optional)</label>
 <input id="fLink" inputmode="url" placeholder="https://drive.google.com/…" value="${editing?esc(docLink(editing)):''}">
 <label>Note</label><textarea id="fNote" rows="2" placeholder="Optional note">${editing?esc(editing.note||''):''}</textarea>
 <p id="docStatus" role="status" aria-live="polite" class="hint"></p>`
 :`<label>Child</label>${childSelect('fChild',editing?(editing.child||''):(prefill||'Harini'))}
 <label>Title</label><input id="fName" value="${editing?esc(schoolTitle(editing)):''}" placeholder="e.g. Term fees / Maths exam">
 <label>School name</label><input id="fSchool" value="${editing?esc(editing.school||''):''}" placeholder="School name">
 <label>Class</label><input id="fClass" value="${editing?esc(editing.className||''):''}" placeholder="e.g. 2nd standard">
 <label>Section</label><input id="fSection" value="${editing?esc(editing.section||''):''}" placeholder="e.g. A">
 <label>Fee amount ₹ (optional)</label><input id="fFeeAmt" type="number" inputmode="numeric" value="${editing?esc(editing.feeAmount||''):''}">
 <label>Fee due date</label><input id="fFeeDue" type="date" value="${editing?esc(editing.feeDueDate||''):''}">
 <label>Exam date</label><input id="fExam" type="date" value="${editing?esc(editing.examDate||''):''}">
 <label>Teacher name</label><input id="fTeacherName" value="${editing?esc(editing.teacherName||''):''}" placeholder="Class teacher">
 <label>Teacher phone</label><input id="fTeacherPhone" type="tel" inputmode="tel" value="${editing?esc(editing.teacherPhone||''):''}">
 <p class="hint big-hint">Attachment (optional): fee receipt / report card — choose from phone to upload to Drive, or paste a Drive link.</p>
 ${editing&&docLink(editing)?`<p class="fileinfo">📎 Saved attachment: ${esc(editing.fileName||'Open link')} — <a href="${esc(docLink(editing))}" target="_blank" rel="noopener" style="color:#f2c14e">Open</a>. Choosing a new file replaces it.</p>`:''}
 <div class="uploadgrid">
 <label class="uploadbtn" for="fFile" id="docPick">📁<b>Choose file</b><small>Receipt / report card</small></label>
 <label class="uploadbtn" for="fCamera" id="docCamera">📷<b>Take photo</b><small>Use camera now</small></label></div>
 <input class="fileinput" id="fFile" type="file" accept="*/*">
 <input class="fileinput" id="fCamera" type="file" accept="image/*" capture="environment">
 <p id="fFileInfo" class="fileinfo" role="status" aria-live="polite">No file chosen. You can save without an attachment.</p>
 <button type="button" class="ghost" id="fFileRemove" hidden>Remove chosen file</button>
 <label>Or paste Google Drive link (optional)</label>
 <input id="fLink" inputmode="url" placeholder="https://drive.google.com/…" value="${editing?esc(docLink(editing)):''}">
 <label>Homework / event note</label><textarea id="fNote" rows="2" placeholder="Homework, events, anything useful">${editing?esc(editing.note||''):''}</textarea>
 <p id="docStatus" role="status" aria-live="polite" class="hint"></p>`}
 <div class="sheetfoot"><button class="primary" id="fSave">${editing?'Save changes':'Save'}</button><button class="ghost" id="fCancel">Cancel</button></div></div>`;
 sheet.hidden=false;document.body.classList.add('sheetopen');const panel=sheet.querySelector('.panel');if(panel)panel.scrollTop=0;prepareDrive();
 const close=()=>{sheet.hidden=true;document.body.classList.remove('sheetopen')};
 document.getElementById('fCancel').onclick=close;
 if(kind==='money'){const e=document.getElementById('segE'),i=document.getElementById('segI'),
   catSel=document.getElementById('fCategory'),catCustom=document.getElementById('fCategoryCustom'),
   catLabel=document.getElementById('fCatLabel'),nameEl=document.getElementById('fName');
  const fillCats=()=>{const cur=catSel.value==='__custom'?catCustom.value.trim():catSel.value;
   catLabel.textContent=(type==='income'?'Income':'Expense')+' category';
   catSel.innerHTML='<option value="">Select '+type+' category</option>'+moneyCats(type).map(c=>'<option>'+esc(c)+'</option>').join('')+'<option value="__custom">Custom category…</option>';
   if(cur&&moneyCats(type).includes(cur))catSel.value=cur;
   else if(cur){catSel.value='__custom';catCustom.value=cur}
   catCustom.hidden=catSel.value!=='__custom'};
  catSel.onchange=()=>{catCustom.hidden=catSel.value!=='__custom';
   if(catSel.value&&catSel.value!=='__custom'&&(!nameEl.value.trim()||[...INCOME_CATS,...EXPENSE_CATS].includes(nameEl.value.trim())))nameEl.value=catSel.value;
   if(!catCustom.hidden)catCustom.focus()};
  e.onclick=()=>{type='expense';e.classList.add('on');i.classList.remove('on');fillCats()};
  i.onclick=()=>{type='income';i.classList.add('on');e.classList.remove('on');fillCats()}}
 let chosenFile=null;
 [['fMember'],['fChild']].forEach(([id])=>{const sel=document.getElementById(id),cust=document.getElementById(id+'Custom');
  if(sel&&cust){if(sel.value==='Other')cust.hidden=false;
   sel.onchange=()=>{cust.hidden=sel.value!=='Other';if(!cust.hidden)cust.focus()}}});
 if(kind==='docs'||kind==='medical'||kind==='school'){
  const fi=document.getElementById('fFile'),fc=document.getElementById('fCamera'),
   info=document.getElementById('fFileInfo'),rm=document.getElementById('fFileRemove'),
   saveBtn=document.getElementById('fSave');
  const setFile=f=>{chosenFile=f||null;
   info.textContent=chosenFile?('Chosen: '+chosenFile.name+' ('+fmtSize(chosenFile.size)+') — will upload to your Google Drive.')
    :'No file chosen. PDF, photo or any file from your phone.';
   rm.hidden=!chosenFile;
   saveBtn.textContent=chosenFile?'☁️ Upload to Drive & Save':(kind==='medical'?'Save medical record':kind==='school'?'Save school note':'Save document');
   const nm=document.getElementById('fName');
   if(kind==='docs'&&chosenFile&&!nm.value.trim())nm.value=chosenFile.name.replace(/\.[^.]+$/,'')};
  if(kind==='docs'){
  const ownerSel=document.getElementById('fOwner'),ownerCustom=document.getElementById('fOwnerCustom');
  if(editing&&editing.owner&&!OWNERS.includes(editing.owner))ownerSel.value='Other';
  ownerSel.onchange=()=>{ownerCustom.hidden=ownerSel.value!=='Other';if(!ownerCustom.hidden)ownerCustom.focus()};
  const typeSel=document.getElementById('fDocType'),nameInput=document.getElementById('fName');
  typeSel.onchange=()=>{const t=typeSel.value;
   if(t&&t!=='Other'){nameInput.value=t;nameInput.placeholder='e.g. Aadhaar card'}
   else if(t==='Other'){if(DOC_TYPES.includes(nameInput.value.trim()))nameInput.value='';
    nameInput.placeholder='Type document name';nameInput.focus()}};}
  const st=document.getElementById('docStatus');
  document.getElementById('docPick').addEventListener('click',()=>{fi.value='';info.textContent='Opening phone files… choose one file.';st.textContent=''});
  document.getElementById('docCamera').addEventListener('click',()=>{fc.value='';info.textContent='Opening camera… take photo.';st.textContent=''});
  fi.onchange=()=>setFile(fi.files[0]);fc.onchange=()=>setFile(fc.files[0]);
  rm.onclick=()=>{fi.value='';fc.value='';setFile(null)};
  saveBtn.textContent=kind==='medical'?'Save medical record':kind==='school'?'Save school note':'Save document'}
 function saveDocument(){
  const nameEl=document.getElementById('fName');
  let name=nameEl.value.trim();
  if(!name&&chosenFile)name=chosenFile.name.replace(/\.[^.]+$/,'');
  if(!name)return toast('Enter name');
  const linkRaw=document.getElementById('fLink').value.trim(),link=safeLink(linkRaw);
  if(linkRaw&&!link)return toast('Enter a valid link');
  const note=document.getElementById('fNote').value.trim();
  const docType=document.getElementById('fDocType').value;
  let owner=document.getElementById('fOwner').value;
  if(owner==='Other')owner=document.getElementById('fOwnerCustom').value.trim()||'Other';
  const expiryDate=document.getElementById('fExpiry').value||'';
  if(!chosenFile){ // manual link / note only (or edit)
   if(editing){const linkChanged=link!==docLink(editing);
    Object.assign(editing,{name,docType,note,owner,expiryDate});
    if(linkChanged){editing.link=link;editing.driveLink=link;
     editing.driveFileId=parseDriveId(link)||'';if(!editing.driveFileId){editing.fileName='';editing.mimeType='';editing.size=0}
     editing.source=link?'manual-link':'note'}
    save();close();render();toast('Document updated ✓');return}
   db.docs.unshift({id:uid(),name,docType,note,owner,expiryDate,link,source:link?'manual-link':'note',createdAt:Date.now()});
   save();close();render();toast('Document saved ✓');return}
  const btn=document.getElementById('fSave'),status=document.getElementById('docStatus');
  btn.disabled=true;btn.textContent='Opening Google sign-in…';
  status.textContent='Opening Google sign-in… choose your account. If Google shows origin error for '+location.origin+', that origin must be added in Google Cloud Console.';
  let tokenPromise;
  try{tokenPromise=ensureTokenFromTap()} // synchronous popup inside this tap (iPhone)
  catch(e){btn.disabled=false;btn.textContent='☁️ Upload to Drive & Save';
   status.textContent='Google sign-in is ready now. Tap Upload again.';return}
  tokenPromise.then(async()=>{
   btn.textContent='Uploading to Google Drive…';status.textContent='Uploading '+chosenFile.name+' to your Google Drive…';
   const meta=await uploadDocumentToDrive(chosenFile);
   db.docs.unshift({id:uid(),name,docType,note,owner,expiryDate,link:meta.webViewLink||link,driveLink:meta.webViewLink||'',
    driveFileId:meta.id,fileName:meta.name||chosenFile.name,
    mimeType:meta.mimeType||chosenFile.type||'',size:+meta.size||chosenFile.size||0,
    uploadedAt:Date.now(),source:'drive-upload',createdAt:Date.now()});
   save();close();render();toast('Uploaded to Google Drive ✓')})
  .catch(e=>{btn.disabled=false;btn.textContent='☁️ Upload to Drive & Save';
   const msg=String(e&&e.message||e).includes('gis_just_loaded')
    ?'Google sign-in is ready now. Tap Upload again.':friendlyDriveError(e);
   status.textContent=msg+' Tap Upload to retry, or remove the file and save link/note only.';
   toast('Upload failed')})}
 function memberValue(id){let v=document.getElementById(id).value;
  if(v==='Other')v=document.getElementById(id+'Custom').value.trim()||'Other';return v}
 function saveMedical(){
  const title=document.getElementById('fName').value.trim();
  if(!title)return toast('Enter title / reason');
  const linkRaw=document.getElementById('fLink').value.trim(),link=safeLink(linkRaw);
  if(linkRaw&&!link)return toast('Enter a valid link');
  const vals={name:title,title,member:memberValue('fMember'),
   date:document.getElementById('fMedDate').value||'',doctor:document.getElementById('fDoctor').value.trim(),
   medicine:document.getElementById('fMedicine').value.trim(),nextVisit:document.getElementById('fNextVisit').value||'',
   allergy:document.getElementById('fAllergy').value.trim(),note:document.getElementById('fNote').value.trim()};
  if(!chosenFile){
   if(editing){const linkChanged=link!==docLink(editing);Object.assign(editing,vals);
    if(linkChanged){editing.link=link;editing.driveLink=link;editing.driveFileId=parseDriveId(link)||'';
     if(!editing.driveFileId)editing.fileName=''}
    save();close();render();toast('Medical record updated ✓');return}
   db.medical.unshift({id:uid(),...vals,link,driveLink:link,driveFileId:parseDriveId(link)||'',createdAt:Date.now()});
   save();close();render();toast('Medical record saved ✓');return}
  const btn=document.getElementById('fSave'),status=document.getElementById('docStatus');
  btn.disabled=true;btn.textContent='Opening Google sign-in…';
  status.textContent='Opening Google sign-in… choose your account. If Google shows origin error for '+location.origin+', that origin must be added in Google Cloud Console.';
  let tokenPromise;
  try{tokenPromise=ensureTokenFromTap()}
  catch(e){btn.disabled=false;btn.textContent='☁️ Upload to Drive & Save';
   status.textContent='Google sign-in is ready now. Tap Upload again.';return}
  tokenPromise.then(async()=>{
   btn.textContent='Uploading to Google Drive…';status.textContent='Uploading '+chosenFile.name+' to your Google Drive…';
   const meta=await uploadDocumentToDrive(chosenFile);
   const att={link:meta.webViewLink||link,driveLink:meta.webViewLink||'',driveFileId:meta.id,
    fileName:meta.name||chosenFile.name,mimeType:meta.mimeType||chosenFile.type||'',size:+meta.size||chosenFile.size||0,uploadedAt:Date.now()};
   if(editing)Object.assign(editing,vals,att);
   else db.medical.unshift({id:uid(),...vals,...att,createdAt:Date.now()});
   save();close();render();toast('Medical record saved ✓ Attachment in Google Drive')})
  .catch(e=>{btn.disabled=false;btn.textContent='☁️ Upload to Drive & Save';
   const msg=String(e&&e.message||e).includes('gis_just_loaded')
    ?'Google sign-in is ready now. Tap Upload again.':friendlyDriveError(e);
   status.textContent=msg+' Tap Upload to retry, or remove the file and save without attachment.';
   toast('Upload failed')})}
 function saveSchool(){
  const title=document.getElementById('fName').value.trim();
  if(!title)return toast('Enter title');
  const linkRaw=document.getElementById('fLink').value.trim(),link=safeLink(linkRaw);
  if(linkRaw&&!link)return toast('Enter a valid link');
  const vals={name:title,title,child:memberValue('fChild'),
   school:document.getElementById('fSchool').value.trim(),className:document.getElementById('fClass').value.trim(),
   section:document.getElementById('fSection').value.trim(),feeAmount:+document.getElementById('fFeeAmt').value||'',
   feeDueDate:document.getElementById('fFeeDue').value||'',examDate:document.getElementById('fExam').value||'',
   teacherName:document.getElementById('fTeacherName').value.trim(),
   teacherPhone:document.getElementById('fTeacherPhone').value.trim(),note:document.getElementById('fNote').value.trim()};
  if(!chosenFile){
   if(editing){const linkChanged=link!==docLink(editing);Object.assign(editing,vals);
    if(linkChanged){editing.link=link;editing.driveLink=link;editing.driveFileId=parseDriveId(link)||'';
     if(!editing.driveFileId)editing.fileName=''}
    save();close();render();toast('School note updated ✓');return}
   db.school.unshift({id:uid(),...vals,link,driveLink:link,driveFileId:parseDriveId(link)||'',createdAt:Date.now()});
   save();close();render();toast('School note saved ✓');return}
  const btn=document.getElementById('fSave'),status=document.getElementById('docStatus');
  btn.disabled=true;btn.textContent='Opening Google sign-in…';
  status.textContent='Opening Google sign-in… choose your account. If Google shows origin error for '+location.origin+', that origin must be added in Google Cloud Console.';
  let tokenPromise;
  try{tokenPromise=ensureTokenFromTap()}
  catch(e){btn.disabled=false;btn.textContent='☁️ Upload to Drive & Save';
   status.textContent='Google sign-in is ready now. Tap Upload again.';return}
  tokenPromise.then(async()=>{
   btn.textContent='Uploading to Google Drive…';status.textContent='Uploading '+chosenFile.name+' to your Google Drive…';
   const meta=await uploadDocumentToDrive(chosenFile);
   const att={link:meta.webViewLink||link,driveLink:meta.webViewLink||'',driveFileId:meta.id,
    fileName:meta.name||chosenFile.name,mimeType:meta.mimeType||chosenFile.type||'',size:+meta.size||chosenFile.size||0,uploadedAt:Date.now()};
   if(editing)Object.assign(editing,vals,att);
   else db.school.unshift({id:uid(),...vals,...att,createdAt:Date.now()});
   save();close();render();toast('School note saved ✓ Attachment in Google Drive')})
  .catch(e=>{btn.disabled=false;btn.textContent='☁️ Upload to Drive & Save';
   const msg=String(e&&e.message||e).includes('gis_just_loaded')
    ?'Google sign-in is ready now. Tap Upload again.':friendlyDriveError(e);
   status.textContent=msg+' Tap Upload to retry, or remove the file and save without attachment.';
   toast('Upload failed')})}
 document.getElementById('fSave').onclick=()=>{
  if(kind==='docs'){saveDocument();return}
  if(kind==='medical'){saveMedical();return}
  if(kind==='school'){saveSchool();return}
  const name=document.getElementById('fName').value.trim();if(!name)return toast('Enter name');
  if(kind==='money'){const amt=+document.getElementById('fAmt').value;if(!(amt>0))return toast('Enter amount more than 0');
   let category=document.getElementById('fCategory').value;
   if(category==='__custom')category=document.getElementById('fCategoryCustom').value.trim();
   const vals={type,name,category,amount:amt,date:document.getElementById('fDate').value||localToday(),
    emi:document.getElementById('fEmi').checked||/loan EMI/i.test(category),dueDay:+document.getElementById('fDate').value.slice(8)||1};
   if(editing)Object.assign(editing,vals);else db.money.push({id:uid(),...vals})}
  else if(kind==='reminders'){const vals={name,when:document.getElementById('fNote').value.trim(),
    date:document.getElementById('fRemDate').value,time:document.getElementById('fRemTime').value,
    repeat:document.getElementById('fRepeat').value,remindBefore:document.getElementById('fRemindBefore').value,
    assignee:document.getElementById('fAssignee').value};
   if(editing)Object.assign(editing,vals);else db.reminders.push({id:uid(),...vals,done:false})}
  else if(kind==='bills'){const amt=+document.getElementById('fAmt').value;if(!(amt>0))return toast('Enter amount more than 0');
   const vals={name,amount:amt,dueDay:Math.min(31,Math.max(1,+document.getElementById('fDueDay').value||1)),
    category:document.getElementById('fBillCat').value,remindDays:+document.getElementById('fBillRemind').value};
   if(editing)Object.assign(editing,vals);else db.bills.push({id:uid(),...vals,paidMonths:[]})}
  else if(kind==='homework'){const linkRaw=document.getElementById('fLink').value.trim(),link=safeLink(linkRaw);
   if(linkRaw&&!link)return toast('Enter a valid link');
   const vals={name,task:name,child:memberValue('fChild'),date:document.getElementById('fHwDate').value||localToday(),
    subject:document.getElementById('fSubject').value.trim(),dueDate:document.getElementById('fHwDue').value||document.getElementById('fHwDate').value||localToday(),
    repeat:document.getElementById('fHwRepeat').value,link,driveLink:link,driveFileId:parseDriveId(link)||'',
    note:document.getElementById('fNote').value.trim()};
   if(editing)Object.assign(editing,vals);else db.homework.unshift({id:uid(),...vals,done:false,createdAt:Date.now()})}
  else if(kind==='people'){const vals={name,relation:document.getElementById('fRelation').value.trim(),
    dob:document.getElementById('fDob').value||'',phone:document.getElementById('fPhone').value.trim(),
    bloodGroup:document.getElementById('fBlood').value,emergency:document.getElementById('fEmergency').value.trim(),
    note:document.getElementById('fNote').value.trim()};
   if(editing)Object.assign(editing,vals);else db.people.push({id:uid(),...vals})}
  else if(kind==='school'){const vals={name,title:name,child:memberValue('fChild'),
    school:document.getElementById('fSchool').value.trim(),className:document.getElementById('fClass').value.trim(),
    feeAmount:+document.getElementById('fFeeAmt').value||'',feeDueDate:document.getElementById('fFeeDue').value||'',
    examDate:document.getElementById('fExam').value||'',teacherPhone:document.getElementById('fTeacherPhone').value.trim(),
    note:document.getElementById('fNote').value.trim()};
   if(editing)Object.assign(editing,vals);else db.school.unshift({id:uid(),...vals})}
  else{const vals={name,note:document.getElementById('fNote').value.trim()};
   if(editing)Object.assign(editing,vals);else db[kind].push({id:uid(),...vals})}
  save();close();render();toast(editing?'Updated ✓':'Saved ✓')};
}
function openQuickAdd(){
 const sheet=document.getElementById('sheet');
 const opts=[['money','💰','Money — income / expense'],['bills','🧾','Bill / EMI due date'],['docs','📁','Document'],['reminders','🔔','Reminder'],
  ['people','👨‍👩‍👧','Family member'],['medical','🏥','Medical record'],['school','🎒','School note'],['homework','📚','Homework']];
 sheet.innerHTML=`<div class="panel"><h2>Add…</h2><div class="quickgrid">
 ${opts.map(o=>`<button type="button" class="quickbtn" data-quick="${o[0]}"><span>${o[1]}</span>${o[2]}</button>`).join('')}</div>
 <button class="ghost" id="quickCancel">Cancel</button></div>`;
 sheet.hidden=false;document.body.classList.add('sheetopen');
 const close=()=>{sheet.hidden=true;document.body.classList.remove('sheetopen')};
 document.getElementById('quickCancel').onclick=close;
 sheet.querySelectorAll('[data-quick]').forEach(b=>b.onclick=()=>openAdd(b.dataset.quick))}
document.getElementById('sheet').addEventListener('click',e=>{
 if(e.target.id==='sheet'){e.target.hidden=true;document.body.classList.remove('sheetopen')}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){
 const sh=document.getElementById('sheet');sh.hidden=true;document.body.classList.remove('sheetopen')}});
document.getElementById('settingsBtn').onclick=()=>{screen='settings';render();scrollTo(0,0)};
function openFileBackup(){
 const sheet=document.getElementById('sheet');
 sheet.innerHTML=`<div class="panel"><h2>Backup</h2>
 <button class="primary" id="exp">Export backup JSON</button>
 <label>Import backup (merges, keeps current data)</label><input id="imp" type="file" accept=".json,application/json">
 <button class="ghost" id="cls">Close</button><p style="color:#9fd8c9">Data saved on this phone. Export keeps a JSON copy you can import on any phone — import merges and never deletes current data.</p></div>`;
 sheet.hidden=false;document.getElementById('cls').onclick=()=>sheet.hidden=true;
 document.getElementById('exp').onclick=()=>{const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(backupObject(),null,2)],{type:'application/json'}));
  a.download='family-one-backup.json';a.click();toast('Backup downloaded')};
 document.getElementById('imp').onchange=async e=>{try{const raw=JSON.parse(await e.target.files[0].text());if(!confirm(backupPreview(raw)))return;mergeBackup(raw);
  save();sheet.hidden=true;render();toast('Backup imported ✓')}catch{toast('Import failed')}};
}
document.getElementById('backupBtn').onclick=ev=>backupAllToDrive(ev.currentTarget);

// ---- Google Drive backup of EVERYTHING (GIS token client, drive.file) ----
// Same safe pattern as EV Charging Log: no secret in app, token in memory
// only, app can access only files it creates. File: Family-One-Backup.json
const DRIVE_KEY='familyOneDriveV1',DRIVE_FILE='Family-One-Backup.json';
const DRIVE_SCOPE='https://www.googleapis.com/auth/drive.file';
const DEFAULT_DRIVE_CLIENT_ID='328388463158-veackjlp5017sm5n6kvk54v6pb4lshpm.apps.googleusercontent.com';
let driveState={};try{driveState=JSON.parse(localStorage.getItem(DRIVE_KEY))||{}}catch{driveState={}}
driveState={clientId:String(driveState.clientId||''),connected:driveState.connected===true,
 fileId:String(driveState.fileId||''),lastSyncedAt:+driveState.lastSyncedAt||0,
 pendingSync:driveState.pendingSync===true,autoBackupEnabled:driveState.autoBackupEnabled!==false,pickerApiKey:String(driveState.pickerApiKey||'')};
let driveToken='',driveTokenExp=0,driveTokenClient=null,driveTokenClientFor='',driveTimer=null,driveBusy=false,driveQueued=false,driveMsg='';
const saveDriveState=()=>localStorage.setItem(DRIVE_KEY,JSON.stringify(driveState));
const driveClientId=()=>driveState.clientId.trim()||DEFAULT_DRIVE_CLIENT_ID;
function driveStatusText(){return driveMsg||(driveBusy?'Backing up everything to Google Drive…':
 driveState.connected?('Connected ✅ Auto backup '+(driveState.autoBackupEnabled?'ON':'OFF')+(driveState.pendingSync?' · backup pending':''))
 :'Not connected. Tap Backup and choose your Google account.')}
function setDriveMsg(t){driveMsg=t||'';const el=document.getElementById('driveStatus');if(el)el.textContent=driveStatusText()}
function backupObject(){const data=clone(db);if(data.settings)delete data.settings.lock; // PIN never leaves this phone
 return{app:'Family One',version:16,exportedAt:new Date().toISOString(),data}}
function backupPreview(raw){const d=(raw&&raw.data&&typeof raw.data==='object')?raw.data:raw;
 if(!d||typeof d!=='object')throw new Error('bad_backup');
 const counts=COLLECTIONS.map(k=>k+': '+((d[k]||[]).length)).join(', ');
 return 'Backup date: '+(raw.exportedAt?new Date(raw.exportedAt).toLocaleString('en-IN'):'unknown')+'\nRecords: '+counts+
  '\n\nRestore merges into current data and never deletes anything. Continue?'}
function mergeBackup(raw){
 const incoming=(raw&&raw.data&&typeof raw.data==='object')?raw.data:raw;
 if(!incoming||typeof incoming!=='object')throw new Error('bad_backup');
 let added=0;
 for(const k of COLLECTIONS)if(Array.isArray(incoming[k])){
  if(!Array.isArray(db[k]))db[k]=[];
  const ids=new Set(db[k].map(x=>x&&x.id));
  incoming[k].forEach(x=>{if(x&&typeof x==='object'&&!isSeed(k,x)&&!ids.has(x.id)){db[k].push(x);added++}})}
 if(incoming.settings&&typeof incoming.settings==='object'){const localLock=db.settings.lock;
  db.settings={...db.settings,...incoming.settings};
  if(localLock)db.settings.lock=localLock; // never let a restore change this phone's PIN
  if(String(incoming.settings.familyName||'').trim())db.settings.familyName=String(incoming.settings.familyName).trim()}
 for(const k of Object.keys(incoming))if(k!=='version'&&!(k in db))db[k]=incoming[k];db.version=16;
 if(!Array.isArray(db.bills))db.bills=[];if(!Array.isArray(db.trash))db.trash=[];
 return added}
const recordCount=()=>COLLECTIONS.reduce((a,k)=>a+(db[k]?.length||0),0);
let gisPromise=null;
function loadGis(){
 if(window.google?.accounts?.oauth2)return Promise.resolve();
 if(gisPromise)return gisPromise;
 gisPromise=new Promise((res,rej)=>{
  let sc=document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
  if(sc&&sc.dataset.failed){sc.remove();sc=null}
  if(!sc){sc=document.createElement('script');sc.src='https://accounts.google.com/gsi/client';sc.async=true;document.head.appendChild(sc)}
  const t=setTimeout(()=>{gisPromise=null;rej(new Error('gis_timeout'))},15000);
  sc.addEventListener('load',()=>{clearTimeout(t);res()},{once:true});
  sc.addEventListener('error',()=>{clearTimeout(t);sc.dataset.failed='1';gisPromise=null;rej(new Error('gis_load_failed'))},{once:true})});
 return gisPromise}
// iPhone Safari blocks the Google popup unless requestAccessToken() runs
// synchronously inside the tap. So preload GIS + create the token client
// BEFORE the tap; never await a script load between tap and popup.
function prepareDrive(){
 return loadGis().then(()=>{ensureTokenClient();return true}).catch(()=>false)}
function ensureTokenClient(){
 if(!window.google?.accounts?.oauth2)return null;
 const cid=driveClientId();
 if(!driveTokenClient||driveTokenClientFor!==cid){
  driveTokenClient=google.accounts.oauth2.initTokenClient({client_id:cid,scope:DRIVE_SCOPE,callback:()=>{},error_callback:()=>{}});
  driveTokenClientFor=cid}
 return driveTokenClient}
function driveReady(){return !!ensureTokenClient()}
function friendlyDriveError(e){
 const m=String(e?.message||e||'');
 if(m.includes('popup_failed_to_open'))return 'Google sign-in popup was blocked. Tap Connect again; if Safari asks, allow the popup.';
 if(m.includes('popup_closed'))return 'Google sign-in was closed before finishing. Tap Connect and choose your account.';
 if(m.includes('drive_auth_expired'))return 'Google sign-in expired. Tap Upload again and choose your account.';
 if(m.includes('drive_upload'))return 'Upload to Google Drive did not finish ('+m+'). Check internet.';
 if(m.includes('google_timeout_origin')||m.includes('origin')||m.includes('idpiframe')||m.includes('unknown'))return 'Google did not finish sign-in. If Google showed origin error, add '+location.origin+' to Authorized JavaScript origins in Google Cloud Console, then tap again.';
 if(m.includes('gis_'))return 'Google sign-in could not load (network?). Check internet and tap Connect again.';
 return 'Google sign-in did not complete ('+m+'). If origin error, add '+location.origin+' to OAuth Authorized JavaScript origins.'}
function setDriveBusy(btn,label){
 document.querySelectorAll('#driveConnect,#driveBackupNow,#driveRestore,#backupBtn').forEach(b=>{b.disabled=true});
 if(btn&&label&&btn.id!=='backupBtn'){btn.dataset.label=btn.textContent;btn.textContent=label}
 setDriveMsg(label||'Working…')}
function clearDriveBusy(){
 document.querySelectorAll('#driveConnect,#driveBackupNow,#driveRestore,#backupBtn').forEach(b=>{b.disabled=false;
  if(b.dataset.label){b.textContent=b.dataset.label;delete b.dataset.label}})}
function requestDriveToken(interactive){
 const client=ensureTokenClient();
 if(!client){ // not prepared: load now, caller asks user to tap again
  return prepareDrive().then(ok=>{if(!ok)throw new Error('gis_load_failed');
   throw new Error('gis_just_loaded')})}
 return new Promise((res,rej)=>{
  const timer=setTimeout(()=>rej(new Error('google_timeout_origin')),90000);
  const done=f=>v=>{clearTimeout(timer);f(v)};res=done(res);rej=done(rej);
  client.callback=r=>{if(r?.access_token){driveToken=r.access_token;
    driveTokenExp=Date.now()+(((+r.expires_in)||3600)-60)*1000;res(driveToken)}
   else rej(new Error(r?.error||'token_failed'))};
  client.error_callback=e=>rej(new Error(e?.type||e?.message||'token_error'));
  // Called synchronously from the tap handler when interactive: popup allowed.
  client.requestAccessToken({prompt:interactive?'':'none'})})}
async function ensureDriveToken(interactive){
 if(driveToken&&Date.now()<driveTokenExp)return driveToken;
 driveToken='';return requestDriveToken(interactive)}
async function driveFetch(url,opts={}){
 const token=await ensureDriveToken(false);
 const r=await fetch(url,{...opts,headers:{...(opts.headers||{}),Authorization:'Bearer '+token}});
 if(r.status===401){driveToken='';driveTokenExp=0}return r}
async function findDriveFile(){
 const q=encodeURIComponent("name='"+DRIVE_FILE+"' and trashed=false");
 const r=await driveFetch('https://www.googleapis.com/drive/v3/files?q='+q+'&fields=files(id,name,modifiedTime)&spaces=drive&orderBy=modifiedTime desc');
 if(!r.ok)throw new Error('drive_list_'+r.status);
 const d=await r.json();return d.files?.[0]||null}
async function uploadDriveBackup(){
 const content=JSON.stringify(backupObject(),null,2);
 let fileId=driveState.fileId;
 if(!fileId)fileId=(await findDriveFile())?.id||'';
 if(fileId){
  const r=await driveFetch('https://www.googleapis.com/upload/drive/v3/files/'+encodeURIComponent(fileId)+'?uploadType=media',
   {method:'PATCH',headers:{'Content-Type':'application/json; charset=utf-8'},body:content});
  if(r.ok){driveState.fileId=fileId;return}
  if(r.status!==404)throw new Error('drive_update_'+r.status);
  driveState.fileId=''}
 const b='familyone'+Date.now();
 const body='--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+
  JSON.stringify({name:DRIVE_FILE,mimeType:'application/json'})+'\r\n--'+b+
  '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+content+'\r\n--'+b+'--';
 const r=await driveFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',
  {method:'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body});
 if(!r.ok)throw new Error('drive_create_'+r.status);
 driveState.fileId=(await r.json()).id||''}
async function saveDriveVersion(){ // keep last 7 dated copies beside main backup
 const stamp=new Date().toISOString().replace(/[-:T]/g,'').slice(0,14);
 const name='Family-One-Backup-'+stamp+'.json',content=JSON.stringify(backupObject(),null,2);
 const b='familyonev'+Date.now();
 const body='--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+
  JSON.stringify({name,mimeType:'application/json',description:'Family One dated backup version (last 7 kept)'})+'\r\n--'+b+
  '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+content+'\r\n--'+b+'--';
 const r=await driveFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',
  {method:'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body});
 if(!r.ok)throw new Error('drive_version_'+r.status);
 const q=encodeURIComponent("name contains 'Family-One-Backup-' and trashed=false");
 const lr=await driveFetch('https://www.googleapis.com/drive/v3/files?q='+q+'&fields=files(id,name,modifiedTime)&spaces=drive&orderBy=modifiedTime desc&pageSize=50');
 if(lr.ok){const files=(await lr.json()).files||[];
  for(const f of files.slice(7))await driveFetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(f.id),{method:'DELETE'}).catch(()=>{})}}
async function downloadDriveBackup(){
 let fileId=driveState.fileId;
 if(!fileId)fileId=(await findDriveFile())?.id||'';
 if(!fileId)return null;
 const r=await driveFetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(fileId)+'?alt=media');
 if(r.status===404)return null;
 if(!r.ok)throw new Error('drive_download_'+r.status);
 driveState.fileId=fileId;return await r.text()}
async function runDriveBackup(){
 if(!driveState.connected)return false;
 if(driveBusy){driveQueued=true;return false}
 if(navigator.onLine===false){driveState.pendingSync=true;saveDriveState();setDriveMsg('Offline — backup pending, will retry.');return false}
 driveBusy=true;setDriveMsg('');
 try{
  if(recordCount()===0&&!db.settings.seedsRemovedV6){ // empty-phone guard: never overwrite a full Drive backup (unless seeds were intentionally removed in v6)
   const txt=await downloadDriveBackup().catch(()=>null);
   if(txt){setDriveMsg('This phone is empty but Drive has a backup. Tap Restore — nothing overwritten.');return false}}
  await uploadDriveBackup();await saveDriveVersion().catch(()=>{});
  driveState.pendingSync=false;driveState.lastSyncedAt=Date.now();saveDriveState();
  setDriveMsg('');toast('Everything backed up to Google Drive ✓');return true;
 }catch(e){driveState.pendingSync=true;saveDriveState();
  setDriveMsg('Backup pending ('+(e.message||e)+'). Tap Backup again to reconnect.');return false}
 finally{driveBusy=false;if(screen==='settings'||screen==='home')render();
  if(driveQueued){driveQueued=false;scheduleDriveAuto()}}}
window.addEventListener('online',()=>{if(driveState.connected&&driveState.pendingSync&&driveState.autoBackupEnabled!==false)scheduleDriveAuto()});
function scheduleDriveAuto(){
 if(!driveState.connected||driveState.autoBackupEnabled===false)return;
 driveState.pendingSync=true;saveDriveState();
 clearTimeout(driveTimer);driveTimer=setTimeout(()=>runDriveBackup(),2000)}
function ensureTokenFromTap(){ // call synchronously inside a tap so iPhone allows the popup
 if(driveToken&&Date.now()<driveTokenExp)return Promise.resolve(driveToken);
 if(!driveReady()){prepareDrive();throw new Error('gis_just_loaded')}
 return requestDriveToken(true).then(t=>{driveState.connected=true;saveDriveState();return t})}
async function uploadDocumentToDrive(file){ // resumable upload: works for big phone photos too
 const token=await ensureDriveToken(false),mime=file.type||'application/octet-stream';
 const init=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size,webViewLink,webContentLink,createdTime',
  {method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json; charset=UTF-8',
   'X-Upload-Content-Type':mime,'X-Upload-Content-Length':String(file.size)},
   body:JSON.stringify({name:file.name,mimeType:mime,description:'Uploaded from Family One'})});
 if(init.status===401){driveToken='';driveTokenExp=0;throw new Error('drive_auth_expired')}
 if(!init.ok)throw new Error('drive_upload_init_'+init.status);
 const session=init.headers.get('Location');if(!session)throw new Error('drive_upload_no_session');
 const up=await fetch(session,{method:'PUT',headers:{'Content-Type':mime},body:file});
 if(!up.ok)throw new Error('drive_upload_'+up.status);
 const meta=await up.json();if(!meta.id)throw new Error('drive_upload_no_id');
 if(!meta.webViewLink)meta.webViewLink='https://drive.google.com/file/d/'+meta.id+'/view';
 return meta}
async function backupAllToDrive(btn){ // Backup button: connect if needed, then backup ALL
 setDriveBusy(btn,'Opening Google sign-in…');toast('Opening Google sign-in…');
 try{
  if(!driveState.connected){
   if(!driveReady()){await prepareDrive();
    setDriveMsg('Google sign-in is ready now. Tap Connect again.');toast('Tap Connect again');return false}
   await requestDriveToken(true); // synchronous popup from tap
   driveState.connected=true;driveState.pendingSync=true;saveDriveState()}
  else if(!(driveToken&&Date.now()<driveTokenExp)){
   await requestDriveToken(true)} // user tapped: keep popup in gesture
  driveMsg='';clearDriveBusy();if(screen==='settings')render();
  return await runDriveBackup();
 }catch(e){const msg=String(e?.message||e).includes('gis_just_loaded')
   ?'Google sign-in is ready now. Tap Connect again.':friendlyDriveError(e);
  setDriveMsg(msg);toast(msg);return false}
 finally{clearDriveBusy()}}
async function restoreFromDrive(btn){
 setDriveBusy(btn,'Opening Google sign-in…');toast('Opening Google sign-in…');
 try{
  if(!driveState.connected){
   if(!driveReady()){await prepareDrive();
    setDriveMsg('Google sign-in is ready now. Tap Restore again.');toast('Tap Restore again');return}
   await requestDriveToken(true);driveState.connected=true;saveDriveState()}
  else if(!(driveToken&&Date.now()<driveTokenExp)){
   await requestDriveToken(true)}
  setDriveMsg('Checking your Google Drive backup…');
  const txt=await downloadDriveBackup();
  if(!txt){setDriveMsg('No Family One backup found in this Drive account. Tap Backup first.');return}
  const raw=JSON.parse(txt);if(!confirm(backupPreview(raw))){setDriveMsg('Restore cancelled. Current data unchanged.');return}
  const added=mergeBackup(raw);
  localStorage.setItem(KEY,JSON.stringify(db)); // merge only, never deletes current data
  driveMsg='';driveState.pendingSync=false;saveDriveState();render();
  toast('Restored from Drive ✓ ('+added+' new records)');
 }catch(e){const msg=String(e?.message||e).includes('gis_just_loaded')
   ?'Google sign-in is ready now. Tap Restore again.':friendlyDriveError(e);
  setDriveMsg('Restore did not work. '+msg+' Current data unchanged.');toast('Restore failed')}
 finally{clearDriveBusy()}}
function disconnectDrive(){
 const t=driveToken;driveToken='';driveTokenExp=0;
 driveState.connected=false;driveState.fileId='';driveState.pendingSync=false;driveState.lastSyncedAt=0;driveMsg='';
 saveDriveState();render();toast('Drive disconnected');
 try{if(t&&window.google?.accounts?.oauth2?.revoke)google.accounts.oauth2.revoke(t,()=>{})}catch{}}

// ---- Import from Google Drive (v9) ----
// Google Picker needs a developer API key (Settings → Advanced). With a key,
// Picker + drive.file lets the user choose ANY Drive file and grants access
// to the chosen files. Without a key, drive.file can only list files this
// app created/uploaded, so we list those + offer paste-link import.
let pickerPromise=null;
function loadPicker(){
 if(window.google?.picker)return Promise.resolve();
 if(pickerPromise)return pickerPromise;
 pickerPromise=new Promise((res,rej)=>{
  const load=()=>gapi.load('picker',{callback:res,onerror:()=>{pickerPromise=null;rej(new Error('picker_load_failed'))}});
  if(window.gapi?.load)return load();
  let sc=document.querySelector('script[src="https://apis.google.com/js/api.js"]');
  if(!sc){sc=document.createElement('script');sc.src='https://apis.google.com/js/api.js';sc.async=true;document.head.appendChild(sc)}
  const t=setTimeout(()=>{pickerPromise=null;rej(new Error('picker_timeout'))},15000);
  sc.addEventListener('load',()=>{clearTimeout(t);load()},{once:true});
  sc.addEventListener('error',()=>{clearTimeout(t);pickerPromise=null;rej(new Error('picker_load_failed'))},{once:true})});
 return pickerPromise}
const driveAppId=()=>{const m=driveClientId().match(/^(\d+)-/);return m?m[1]:''};
function saveImportedDoc(meta){
 if(db.docs.some(d=>d.driveFileId&&d.driveFileId===meta.id))return false;
 const link=meta.webViewLink||meta.url||('https://drive.google.com/file/d/'+meta.id+'/view');
 db.docs.unshift({id:uid(),name:(meta.name||'Drive file').replace(/\.[^.]+$/,''),note:'',owner:'Family',
  link,driveLink:link,driveFileId:meta.id,fileName:meta.name||'',
  mimeType:meta.mimeType||'',size:+meta.size||+meta.sizeBytes||0,
  importedAt:Date.now(),source:'drive-import',createdAt:Date.now()});
 return true}
async function listAppDriveFiles(){
 const q=encodeURIComponent("trashed=false and name!='"+DRIVE_FILE+"' and not name contains 'Family-One-Backup-'");
 const r=await driveFetch('https://www.googleapis.com/drive/v3/files?q='+q+
  '&fields=files(id,name,mimeType,size,modifiedTime,webViewLink)&spaces=drive&orderBy=modifiedTime desc&pageSize=50');
 if(!r.ok)throw new Error('drive_list_'+r.status);
 return (await r.json()).files||[]}
const parseDriveId=s=>{s=String(s||'');const m=s.match(/\/file\/d\/([\w-]+)/)||s.match(/[?&]id=([\w-]+)/)||s.match(/\/d\/([\w-]+)/);return m?m[1]:''};
function openImportDrive(){
 const sheet=document.getElementById('sheet');
 sheet.innerHTML=`<div class="panel"><h2>Import from Google Drive</h2>
 <p class="hint big-hint">${driveState.pickerApiKey?'Tap below to open Google Picker and choose files from your Drive.':'Choose a file this app uploaded to Drive, or paste a Drive link below.'}</p>
 <button type="button" class="primary" id="impStart">${driveState.pickerApiKey?'📁 Open Google Picker':'☁️ Show my Drive files'}</button>
 <p id="impStatus" role="status" aria-live="polite" class="hint"></p>
 <div id="impList"></div>
 <label>Or paste Google Drive link</label>
 <input id="impLink" inputmode="url" placeholder="https://drive.google.com/file/d/…">
 <label>Name (optional)</label><input id="impName" placeholder="Auto from Drive if possible">
 <button type="button" class="ghost" id="impLinkBtn">Import from link</button>
 <p class="hint">${driveState.pickerApiKey?'Only files you choose are added. Nothing is copied — the document stays in your Drive.':'Why only some files? For privacy (drive.file), this app can see only files it created/uploaded. Paste a link for other files, or add a free Google Picker API key in Settings → Advanced to choose any Drive file.'}</p>
 <div class="sheetfoot"><button type="button" class="ghost" id="impClose">Close</button></div></div>`;
 sheet.hidden=false;document.body.classList.add('sheetopen');
 const panel=sheet.querySelector('.panel');if(panel)panel.scrollTop=0;prepareDrive();
 if(driveState.pickerApiKey)loadPicker().catch(()=>{});
 const close=()=>{sheet.hidden=true;document.body.classList.remove('sheetopen')};
 document.getElementById('impClose').onclick=close;
 const status=document.getElementById('impStatus'),list=document.getElementById('impList');
 const finish=n=>{if(n>0){save();close();screen='docs';render();toast('Imported '+n+' document'+(n>1?'s':'')+' ✓')}
  else status.textContent='That file is already in Documents.'};
 document.getElementById('impStart').onclick=async ev=>{
  const btn=ev.currentTarget;btn.disabled=true;status.textContent='Opening Google sign-in…';
  let tokenP;try{tokenP=ensureTokenFromTap()}catch(e){btn.disabled=false;
   status.textContent='Google sign-in is ready now. Tap again.';return}
  try{
   const token=await tokenP;
   if(driveState.pickerApiKey){
    status.textContent='Opening Google Picker…';await loadPicker();
    const view=new google.picker.DocsView().setIncludeFolders(true).setSelectFolderEnabled(false);
    new google.picker.PickerBuilder().addView(view).setOAuthToken(token)
     .setDeveloperKey(driveState.pickerApiKey).setAppId(driveAppId())
     .enableFeature(google.picker.Feature.MULTISELECT_ENABLED)
     .setCallback(d=>{
       if(d.action===google.picker.Action.PICKED){
        let n=0;(d.docs||[]).forEach(f=>{if(saveImportedDoc(f))n++});finish(n)}
       else if(d.action===google.picker.Action.CANCEL){btn.disabled=false;status.textContent='Picker closed. Nothing imported.'}})
     .build().setVisible(true);
    btn.disabled=false;return}
   status.textContent='Loading files this app uploaded to Drive…';
   const files=await listAppDriveFiles();btn.disabled=false;
   if(!files.length){status.textContent='No app-uploaded files found yet. Upload a document first, or paste a Drive link below.';list.innerHTML='';return}
   status.textContent='Tap Import on a file:';
   list.innerHTML=files.map(f=>{const have=db.docs.some(d=>d.driveFileId===f.id);
    return `<div class="row docrow"><span>☁️ ${esc(f.name)}<small>${esc([f.size?fmtSize(f.size):'',f.modifiedTime?new Date(f.modifiedTime).toLocaleDateString('en-IN'):''].filter(Boolean).join(' · '))}</small></span><button type="button" class="docbtn" data-imp="${esc(f.id)}" ${have?'disabled':''}>${have?'✓ Imported':'Import'}</button></div>`}).join('');
   list.querySelectorAll('[data-imp]').forEach(b=>b.onclick=()=>{
    const f=files.find(x=>x.id===b.dataset.imp);finish(saveImportedDoc(f)?1:0)});
  }catch(e){btn.disabled=false;status.textContent=friendlyDriveError(e)}};
 document.getElementById('impLinkBtn').onclick=async ev=>{
  const btn=ev.currentTarget,raw=document.getElementById('impLink').value.trim(),
   link=safeLink(raw),name=document.getElementById('impName').value.trim();
  if(!raw||!link){status.textContent='Paste a valid Google Drive link.';return}
  const id=parseDriveId(raw);
  if(id&&db.docs.some(d=>d.driveFileId===id)){status.textContent='That file is already in Documents.';return}
  btn.disabled=true;status.textContent='Checking Drive link…';
  let meta=null;
  if(id){try{await ensureTokenFromTap();
    const r=await driveFetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(id)+'?fields=id,name,mimeType,size,webViewLink');
    if(r.ok)meta=await r.json()}catch(e){}}
  btn.disabled=false;
  if(meta){if(name)meta.name=name;finish(saveImportedDoc(meta)?1:0);return}
  // No metadata access (drive.file): still save the link record.
  db.docs.unshift({id:uid(),name:name||'Drive document',note:'',owner:'Family',link,driveLink:link,
   driveFileId:id||'',source:'drive-import',importedAt:Date.now(),createdAt:Date.now()});
  save();close();screen='docs';render();toast('Imported from Drive link ✓')};
}
window.FamilyOneDocs={shareDoc,downloadDoc,openPrintDoc,docDownloadUrl,docDriveId};
window.FamilyOneDrive={backupAllToDrive,restoreFromDrive,runDriveBackup,mergeBackup,backupObject,backupPreview,prepareDrive,driveReady,uploadDocumentToDrive,ensureTokenFromTap,getState:()=>driveState,openImportDrive,listAppDriveFiles,saveImportedDoc,parseDriveId,scheduleDriveAuto};

saveLocal();render();appReady=true;checkNotifications();armAutoLock();if(db.settings.lock)lockApp();
if(driveState.connected&&driveState.pendingSync)scheduleDriveAuto(); // retry pending backup on open
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
