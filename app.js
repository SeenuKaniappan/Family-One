'use strict';
const KEY='familyOneV1';
const APP_VERSION=51; // v51: Google Photos Takeout Muse-assisted sync requests; data preserved
// v37 update-check state (declared before first render; logic at file end).
let updateInfo=null,updateChecking=false,lastUpdateCheck=0,updateCheckState='checking';
function versionBadgeText(){
 if(updateInfo&&updateInfo.version>APP_VERSION)return '🆕 Family One v'+APP_VERSION+' · Update v'+updateInfo.version+' — tap';
 if(updateCheckState==='latest')return '✓ Family One v'+APP_VERSION+' · Latest';
 if(updateCheckState==='error')return 'Family One v'+APP_VERSION+' · Tap to check update';
 return 'Family One v'+APP_VERSION+' · Checking…'}
function versionBadgeHtml(){const st=(updateInfo&&updateInfo.version>APP_VERSION)?'update':updateCheckState;
 return `<button type="button" id="versionBadge" class="versionbadge ${st}" aria-live="polite" aria-label="${versionBadgeText()}">${versionBadgeText()}</button>`}
function refreshVersionBadge(){const b=document.getElementById('versionBadge');if(!b)return;
 const st=(updateInfo&&updateInfo.version>APP_VERSION)?'update':updateCheckState;
 b.className='versionbadge '+st;b.textContent=versionBadgeText();b.setAttribute('aria-label',versionBadgeText())}
const COLLECTIONS=['money','people','docs','reminders','medical','school','homework','bills','health','growth','vaccines','milestones','memories','trash'];
// v31: Allow Drive folder access (drive.metadata.readonly + drive.file) so manually created Drive folders sync.
// v29: Drive-to-app sync (Family One subfolders=sections, files=records by Drive id).
// v28: compact Home slider without gold progress line (auto-rotate kept).
// v27: ONE compact Home slider for medical/bills/reminders/docs/homework/school alerts.
// v26: face/biometric unlock (WebAuthn Face ID/Touch ID + Android BiometricPrompt), PIN fallback.
// v25: compact auto-rotating reminder slides on Home (4 sec, swipe/touch-pause).
// v24: section Drive folders (Family One/<Section>), section uploads go there;
// deleting in app NEVER deletes Drive file/folder. v23: document-type auto-routing on import. v22: dynamic/custom sections. Empty sections for the document types found in
// Seenu/Harini mail+Drive; any unknown Excel sheet also creates its own section.
const DEFAULT_SECTIONS=[['vehicles','Vehicles','🚗'],['loans','Loans','🏦'],
['property','Property','🏡'],['employment','Employment','💼'],['education','Education','🎓'],
['insurance','Insurance','🛡️'],['bank','Bank','🏧'],['tax','Tax','📑'],
['certificates','Certificates','🏅'],['identity-documents','Identity Documents','🪪']]
 .map(x=>({id:x[0],name:x[1],icon:x[2],builtin:true}));
const SECTION_ICONS={vehicle:'🚗',car:'🚗',bike:'🏍️',loan:'🏦',property:'🏡',house:'🏡',
 employment:'💼',job:'💼',education:'🎓',insurance:'🛡️',bank:'🏧',tax:'📑',
 certificate:'🏅',identity:'🪪',medical:'🏥',school:'🎒',travel:'✈️',pet:'🐾',gold:'🥇'};
const OWNERS=['Family','Seenu','Yasodha','Harini','Pranava Vel','Amma','Appa','Other'];
const MEMBERS=['Seenu','Yasodha','Harini','Pranava Vel','Amma','Appa','Family','Other'];
// v19: iPhone sign-in fix — redirect result handled on every load, errors visible.
// v17: Family Sync (Firebase) — one master admin, members cannot delete.
// v16: School/Homework only for son/daughter/child members.
// v15: tappable family member detail — everything related to that person in one place.
// v14: full Medical form (member/date/doctor/medicine/next visit/allergy/attachment);
// Family (relation/DOB/phone/blood/emergency) and School (child/class/fees/exam) expanded too.
const INCOME_CATS=['Salary','Bonus','Rent income','Car Shed Rent','Car shed income','Interest','Dividend','Refund','Cashback','Gift Received','Business Income','Business','Freelance','Other Income'];
const EXPENSE_CATS=['Food & Dining','Groceries','Fruits','Vegetables','Snacks','Food / Groceries','Transport','Fuel/Charging','Vehicle Service','Parking/Toll','Travel / Petrol / EV charging','Shopping','Clothing','Household','Rent','Maintenance','Electricity','EB / Electricity','Water','Gas','Internet','Mobile Recharge','Mobile / Internet','DTH/OTT Subscriptions','Medical','Pharmacy','Health Insurance','Life Insurance','Vehicle Insurance','Insurance','School Fees','School','Education','Books/Stationery','Children','Baby Care','Personal Care','Salon','Entertainment','Travel','Hotel','Gifts','Donation/Temple','Loan EMI','Home loan EMI','Car loan EMI','Personal loan EMI','Credit Card','Bank Charges','Tax','Repairs','Home Improvement','Furniture/Appliances','Pets','Office/Work','Business','Other Expense'];
const customMoneyCats=t=>{try{const l=db.settings.customMoneyCats&&db.settings.customMoneyCats[t];return Array.isArray(l)?l:[]}catch{return[]}};
const moneyCats=t=>{const def=t==='income'?INCOME_CATS:EXPENSE_CATS;
 return [...def,...customMoneyCats(t).filter(c=>c&&!def.some(d=>d.toLowerCase()===String(c).trim().toLowerCase()))]};
function ensureCustomMoneyCat(type,name){const clean=String(name||'').trim();if(!clean)return '';
 const def=type==='income'?INCOME_CATS:EXPENSE_CATS;
 const existing=moneyCats(type).find(c=>c.toLowerCase()===clean.toLowerCase());if(existing)return existing;
 if(!db.settings.customMoneyCats||typeof db.settings.customMoneyCats!=='object')db.settings.customMoneyCats={income:[],expense:[]};
 if(!Array.isArray(db.settings.customMoneyCats[type]))db.settings.customMoneyCats[type]=[];
 db.settings.customMoneyCats[type].push(clean);return clean}
const BILL_CATS=['Home loan','Car loan','Personal loan','Loan EMI','EB / Electricity','Mobile / Internet','Broadband / DTH','Insurance','Vehicle Insurance','Life Insurance','Health Insurance','School fees','Rent','Maintenance','Other'];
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
reminders:['r1','r2','r3','r4'],medical:['md1'],school:['s1'],homework:[],bills:[],health:[],growth:[],vaccines:[],milestones:[],memories:[],trash:[]};
const isSeed=(k,x)=>!!x&&SEED_IDS[k].includes(x.id);
const emptyDb=()=>({version:48,settings:{familyName:'',sectionsV22:true,permissions:{masterName:'Seenu',members:{},memberMap:{}},customMoneyCats:{income:[],expense:[]},healthSync:{enabled:false,configured:false,source:'',member:'Seenu',toggles:{steps:true,weight:true},lastSyncedAt:0},growth:{child:'',profiles:{}},takeoutSync:{requests:[]}},money:[],people:[],
docs:[],reminders:[],medical:[],school:[],homework:[],bills:[],health:[],growth:[],vaccines:[],milestones:[],memories:[],trash:[],
sections:clone(DEFAULT_SECTIONS),custom:{}});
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
if(typeof db.settings.txnAutoSyncEnabled!=='boolean')db.settings.txnAutoSyncEnabled=false; // v37: ON only after Seenu enables once
if(!Array.isArray(db.settings.txnSyncTombstones))db.settings.txnSyncTombstones=[];
// v38: custom Money categories, separate income/expense lists (old data gets empty lists).
if(!db.settings.customMoneyCats||typeof db.settings.customMoneyCats!=='object'||Array.isArray(db.settings.customMoneyCats))db.settings.customMoneyCats={income:[],expense:[]};
for(const t of ['income','expense']){const seen=new Set(),def=t==='income'?INCOME_CATS:EXPENSE_CATS;
 db.settings.customMoneyCats[t]=(Array.isArray(db.settings.customMoneyCats[t])?db.settings.customMoneyCats[t]:[])
  .map(c=>String(c||'').trim()).filter(c=>c&&!def.some(d=>d.toLowerCase()===c.toLowerCase())&&!seen.has(c.toLowerCase())&&seen.add(c.toLowerCase()))}
if(!Array.isArray(db.sections))db.sections=[];
if(!db.custom||typeof db.custom!=='object'||Array.isArray(db.custom))db.custom={};
if(!db.settings.sectionsV22){for(const d of DEFAULT_SECTIONS)
 if(!db.sections.some(x=>x&&x.id===d.id))db.sections.push(clone(d));
 db.settings.sectionsV22=true}
db.sections=db.sections.filter(x=>x&&x.id&&x.name);
for(const sec of db.sections)if(!Array.isArray(db.custom[sec.id]))db.custom[sec.id]=[];
if(!Array.isArray(db.health))db.health=[];
if(!db.settings.healthSync||typeof db.settings.healthSync!=='object')db.settings.healthSync={enabled:false,configured:false,source:'',member:'Seenu',toggles:{steps:true,weight:true},lastSyncedAt:0};
for(const k of ['growth','vaccines','milestones','memories'])if(!Array.isArray(db[k]))db[k]=[];
if(!db.settings.growth||typeof db.settings.growth!=='object')db.settings.growth={child:'',profiles:{}};
if(!db.settings.growth.profiles||typeof db.settings.growth.profiles!=='object')db.settings.growth.profiles={};
if(!db.settings.permissions||typeof db.settings.permissions!=='object'||Array.isArray(db.settings.permissions))db.settings.permissions={masterName:'Seenu',members:{},memberMap:{}};
if(!db.settings.takeoutSync||typeof db.settings.takeoutSync!=='object'||Array.isArray(db.settings.takeoutSync))db.settings.takeoutSync={requests:[]};
if(!Array.isArray(db.settings.takeoutSync.requests))db.settings.takeoutSync.requests=[];
db.settings.takeoutSync.requests=db.settings.takeoutSync.requests.filter(x=>x&&typeof x==='object'&&x.id);
if(!db.settings.permissions.members||typeof db.settings.permissions.members!=='object')db.settings.permissions.members={};
if(!db.settings.permissions.memberMap||typeof db.settings.permissions.memberMap!=='object')db.settings.permissions.memberMap={};
if(!db.settings.permissions.masterName)db.settings.permissions.masterName='Seenu';
db.version=48;
db.trash=db.trash.filter(x=>Date.now()-(x.deletedAt||0)<30*864e5);
let appReady=false,drivePromptShown=false;
const saveLocal=()=>localStorage.setItem(KEY,JSON.stringify(db));
saveLocal(); // persist version migration only; no auto-backup on open
const save=()=>{saveLocal();scheduleDriveAuto();scheduleSyncUpload();if(typeof scheduleAutoCopyToFolders==='function')scheduleAutoCopyToFolders();
 if(appReady&&!driveState.connected&&!drivePromptShown){drivePromptShown=true;
  setTimeout(()=>toast('☁️ Not backed up — connect Google Drive in Settings for auto backup'),600)}};
// ---- v17 Family Sync (Firebase Spark, free) ----
// One master admin only. Members use their OWN Google account, can view/add/edit,
// but can NEVER delete — enforced in UI, in delete guards, and in Firestore rules.
// Photos/documents stay in Google Drive (links sync; the file stays in the
// uploader's Drive and must be shared with family/master to open).
function sectionSlug(name){return String(name||'').toLowerCase().replace(/[^a-z0-9]+/g,'-')
 .replace(/^-+|-+$/g,'').slice(0,40)||'section'}
function sectionIconGuess(name){const n=String(name||'').toLowerCase();
 for(const k of Object.keys(SECTION_ICONS))if(n.includes(k))return SECTION_ICONS[k];return'📂'}
function sectionById(id){return (db.sections||[]).find(x=>x.id===id)||null}
function customList(id){if(!Array.isArray(db.custom[id]))db.custom[id]=[];return db.custom[id]}
function listForKind(kind){if(String(kind).startsWith('custom:'))return customList(kind.slice(7));
 if(!Array.isArray(db[kind]))db[kind]=[];return db[kind]}
function kindLabel(kind){if(String(kind).startsWith('custom:')){
  const sec=sectionById(kind.slice(7));return sec?sec.name:'Custom section'}return kind}
function ensureSection(name,icon){const clean=String(name||'').trim().slice(0,40);if(!clean)return null;
 let sec=db.sections.find(x=>x.name.toLowerCase()===clean.toLowerCase());
 if(sec)return{sec,created:false};
 let id=sectionSlug(clean),base=id,n=2;
 while(sectionById(id))id=base+'-'+(n++);
 sec={id,name:clean,icon:icon||sectionIconGuess(clean),createdAt:Date.now(),driveFolderPending:true};
 db.sections.push(sec);db.custom[id]=[];return{sec,created:true}}
function customRecordCount(){return Object.values(db.custom||{}).reduce((a,l)=>a+(Array.isArray(l)?l.length:0),0)}
const SYNC_KEY='familyOneSyncV1',SYNC_META_KEY='familyOneSyncMetaV1';
const SYNC_COLLECTIONS=['people','docs','medical','school','homework','money','bills','reminders','health','growth','vaccines','milestones','memories','sections','custom'];
const FIREBASE_CONFIG={apiKey:'AIzaSyBlzGkgmxHPPrbsHdEIbSQt2UJo4qHwB0I',
 authDomain:'family-one-seenu.firebaseapp.com',projectId:'family-one-seenu',
 storageBucket:'family-one-seenu.firebasestorage.app',messagingSenderId:'924187629946',
 appId:'1:924187629946:web:6ff5292f407586713c9ec3'};
let syncState={};try{syncState=JSON.parse(localStorage.getItem(SYNC_KEY))||{}}catch{syncState={}}
syncState={familyId:String(syncState.familyId||''),role:String(syncState.role||''),
 inviteCode:String(syncState.inviteCode||''),familyName:String(syncState.familyName||''),
 lastSyncedAt:+syncState.lastSyncedAt||0,pending:syncState.pending===true,
 userEmail:String(syncState.userEmail||''),userName:String(syncState.userName||''),
 pendingJoinCode:String(syncState.pendingJoinCode||'')};
let syncMeta={hashes:{},stamps:{},data:{},cols:{},allowed:{},legacy:{}};
try{const m=JSON.parse(localStorage.getItem(SYNC_META_KEY));if(m&&typeof m==='object')
 syncMeta={hashes:m.hashes||{},stamps:m.stamps||{},data:m.data||{},cols:m.cols||{},allowed:m.allowed||{},legacy:m.legacy||{}}}catch{}
// v50: joining/resetting used to drop syncMeta.allowed, then the first
// member upload crashed in localSyncRecords() with a generic "(error)".
function ensureSyncMeta(){if(!syncMeta||typeof syncMeta!=='object')syncMeta={};
 for(const k of['hashes','stamps','data','cols','allowed','legacy'])
  if(!syncMeta[k]||typeof syncMeta[k]!=='object'||Array.isArray(syncMeta[k]))syncMeta[k]={};
 return syncMeta}
const resetSyncMeta=()=>{syncMeta={hashes:{},stamps:{},data:{},cols:{},allowed:{},legacy:{}};saveSyncMeta()};
const saveSyncState=()=>{try{localStorage.setItem(SYNC_KEY,JSON.stringify(syncState))}catch{}};
const saveSyncMeta=()=>{ensureSyncMeta();try{localStorage.setItem(SYNC_META_KEY,JSON.stringify(syncMeta))}catch{}};
try{const joinParam=new URLSearchParams(location.search).get('join');
 if(joinParam){syncState.pendingJoinCode=joinParam.trim().toUpperCase();saveSyncState()}}catch{}
const canDelete=()=>!permPreviewAs&&(!syncState.familyId||syncState.role==='master');
function guardDelete(){if(canDelete())return true;
 toast('🔒 Only the master admin can delete. Ask the master admin.');return false}
// ---- v48 Member Permissions ----
// Master sees all + only master edits permissions/deletes. Per member:
// card/section toggles, member-profile visibility, per-record visibility
// (rec._vis {mode:'family'|'only'|'selected',members:[names]}; absent =
// whole family, so all existing data stays visible by default).
// Server side: each synced record carries allowedUids; Firestore rules +
// member query (array-contains) mean hidden records are never sent to a
// member phone. Preview-as-member is session-only and never saved.
let permPreviewAs='',permView='list',permMember='';
const permNorm=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const permKey=v=>{try{return canonKey(v)}catch{return permNorm(v)}};
function permSettings(){if(!db.settings.permissions||typeof db.settings.permissions!=='object')
 db.settings.permissions={masterName:'Seenu',members:{},memberMap:{}};
 const p=db.settings.permissions;
 if(!p.members||typeof p.members!=='object')p.members={};
 if(!p.memberMap||typeof p.memberMap!=='object')p.memberMap={};
 if(!p.masterName)p.masterName='Seenu';return p}
const permMasterName=()=>permSettings().masterName||'Seenu';
function permPeople(){const seen=new Map();
 const add=n=>{n=String(n||'').trim();if(!n||permNorm(n)==='family'||permNorm(n)==='other')return;
  const k=permKey(n);if(!seen.has(k))seen.set(k,n)};
 add(permMasterName());(db.people||[]).forEach(x=>add(x&&x.name));
 ['Yasodha','Harini','Pranava Vel'].forEach(add);return[...seen.values()]}
function permEntry(name){const p=permSettings(),k=permKey(name);
 if(!p.members[k]||typeof p.members[k]!=='object')p.members[k]={name,cards:{},profiles:{}};
 const e=p.members[k];e.name=name;
 if(!e.cards||typeof e.cards!=='object')e.cards={};
 if(!e.profiles||typeof e.profiles!=='object')e.profiles={};return e}
const PERM_CARDS=[['money','💰','Money','Income & expenses'],['bills','🧾','Bills & EMI','Bills, loans & due dates'],
 ['family','👨‍👩‍👧‍👦','Family','Member cards & profiles'],['docs','📁','Documents','Aadhaar, PAN & files'],
 ['reminders','🔔','Reminders','Reminders & alerts'],['medical','🏥','Medical','Reports & visits'],
 ['health','❤️','Health Sync','Steps & monthly weight'],['growth','📈','Child Growth','Growth, vaccines & milestones'],
 ['memories','📸','Photos & Memories','Family photos & albums'],['school','🎒','School','School & homework']];
function permCardCatalog(){return[...PERM_CARDS,
 ...(db.sections||[]).map(sec=>['custom:'+sec.id,sec.icon||'📂',sec.name,'Section records'])]}
function permProfileForUid(uid){const p=permSettings();
 if(p.memberMap[uid])return p.memberMap[uid];
 const m=(typeof syncMembers!=='undefined'?syncMembers:[]).find(x=>x.uid===uid);
 if(!m)return'';
 const people=permPeople();
 const cand=[m.name,m.displayName,String(m.email||'').split('@')[0].replace(/[._-]+/g,' ')];
 for(const c of cand){const hit=people.find(n=>permKey(n)===permKey(c));if(hit)return hit}
 // v50: Google name "Yasodha Seenu" / email yasoseenu@ must match profile
 // "Yasodha" — first-token and email-prefix matching, only when unambiguous.
 const tokens=new Set(cand.flatMap(c=>permNorm(c).split(' ').filter(Boolean)));
 const emailLocal=permNorm(String(m.email||'').split('@')[0]).replace(/ /g,'');
 const hits=people.filter(n=>{const nk=permKey(n),first=permNorm(n).split(' ')[0];
  return tokens.has(first)||tokens.has(nk)||(emailLocal&&first&&emailLocal.startsWith(first))});
 if(hits.length===1)return hits[0];
 return String(m.name||'').trim()}
function permAutoLinkMembers(){if(syncState.role!=='master')return false;
 const p=permSettings();let changed=false;
 for(const m of (typeof syncMembers!=='undefined'?syncMembers:[])){
  if(!m||!m.uid||m.role==='master'||p.memberMap[m.uid])continue;
  const profile=permProfileForUid(m.uid);
  if(profile&&permPeople().some(n=>permKey(n)===permKey(profile))){
   p.memberMap[m.uid]=profile;changed=true}}
 if(changed){p.updatedAt=Date.now();saveLocal()}
 return changed}
function permViewerName(){if(permPreviewAs)return permPreviewAs;
 if(syncState.familyId&&syncState.role!=='master'){
  const uid=(typeof fbUser!=='undefined'&&fbUser)?fbUser.uid:'';
  return (uid&&permProfileForUid(uid))||syncState.userName||'Member'}
 return permMasterName()}
const permIsMasterViewer=()=>!permPreviewAs&&(!syncState.familyId||syncState.role==='master');
const permCanEdit=()=>permIsMasterViewer();
function permCardVisibleFor(card,name){if(permKey(name)===permKey(permMasterName()))return true;
 const e=permSettings().members[permKey(name)];if(!e||!e.cards)return true;
 return e.cards[card]!==false}
const permCardVisible=card=>permIsMasterViewer()||permCardVisibleFor(card,permViewerName());
function permProfileVisibleFor(profile,name){if(permKey(name)===permKey(permMasterName()))return true;
 if(permKey(profile)===permKey(name))return true;
 const e=permSettings().members[permKey(name)];if(!e||!e.profiles)return true;
 return e.profiles[permKey(profile)]!==false}
const permProfileVisible=profile=>permIsMasterViewer()||permProfileVisibleFor(profile,permViewerName());
function permCardForKind(kind){kind=String(kind||'');
 if(kind.startsWith('custom:'))return kind;
 return{money:'money',bills:'bills',people:'family',docs:'docs',reminders:'reminders',
  medical:'medical',health:'health',growth:'growth',vaccines:'growth',milestones:'growth',
  memories:'memories',school:'school',homework:'school'}[kind]||kind}
function permRecordVisibleFor(kind,rec,name){if(!rec)return false;
 if(permKey(name)===permKey(permMasterName()))return true;
 if(!permCardVisibleFor(permCardForKind(kind),name))return false;
 if(kind==='people')return permProfileVisibleFor(rec.name,name);
 const v=rec._vis;
 if(v&&v.mode==='only')return false;
 if(v&&v.mode==='selected')return (v.members||[]).some(m=>permKey(m)===permKey(name));
 if(kind==='memories'&&rec.shared===false)return false;
 return true}
const permRecordVisible=(kind,rec)=>permIsMasterViewer()||permRecordVisibleFor(kind,rec,permViewerName());
function visList(kind,list){const src=list||(String(kind).startsWith('custom:')
 ?customList(kind.slice(7)):(db[kind]||[]));
 if(permIsMasterViewer())return[...src];
 return src.filter(x=>permRecordVisible(kind,x))}
function permMasterUid(){if(typeof syncFamily!=='undefined'&&syncFamily&&syncFamily.masterUid)return syncFamily.masterUid;
 const mm=(typeof syncMembers!=='undefined'?syncMembers:[]).find(x=>x&&x.role==='master');
 if(mm&&mm.uid)return mm.uid;
 if(syncState.role==='master'&&typeof fbUser!=='undefined'&&fbUser)return fbUser.uid;return''}
function permAllowedUids(kind,rec){const out=new Set();const mu=permMasterUid();if(mu)out.add(mu);
 const members=(typeof syncMembers!=='undefined'?syncMembers:[]);
 for(const m of members){if(!m||!m.uid)continue;
  if(m.role==='master'){out.add(m.uid);continue}
  const profile=permProfileForUid(m.uid);if(!profile)continue;
  if(kind==='settings'||permRecordVisibleFor(kind,rec,profile))out.add(m.uid)}
 if(typeof fbUser!=='undefined'&&fbUser&&syncState.familyId)out.add(fbUser.uid);
 return[...out]}
function permSummary(name){const cat=permCardCatalog();
 const hidden=cat.filter(c=>!permCardVisibleFor(c[0],name));
 const profs=permPeople().filter(n=>permProfileVisibleFor(n,name)).length;
 return{visible:cat.length-hidden.length,hidden:hidden.map(c=>c[2]),profiles:profs}}
function permPreviewBannerHtml(){if(!permPreviewAs)return'';
 return `<div class="permbanner">👁️ <div>Previewing as <b>${esc(permPreviewAs)}</b><small>Hidden cards, records, search &amp; alerts are not shown. Nothing is changed.</small></div><button type="button" id="permExitPreview">Exit ✕</button></div>`}
function permSettingsBoxHtml(){const master=permCanEdit();
 const rowsHtml=permPeople().map(n=>{const isM=permKey(n)===permKey(permMasterName()),sm=permSummary(n);
  return `<div class="permrow"><i>${esc((n[0]||'?').toUpperCase())}</i><div><b>${esc(n)}${isM?' <span class="permpill master">MASTER</span>':' <span class="permpill">MEMBER</span>'}</b><small>${isM?'Sees all cards, all members, all records':sm.visible+' cards visible'+(sm.hidden.length?' · '+esc(sm.hidden.join(', '))+' hidden':' · nothing hidden')}</small></div></div>`}).join('');
 return `<div class="settingsbox"><h3>🔐 Member Permissions</h3>
 <p>${master?'Only Master can change who sees what. Hide cards, member profiles or single records from each family member.':'Your Master controls which cards and records you can see. Only Master can change permissions or delete.'}</p>
 ${rowsHtml}
 ${master?`<button type="button" class="primary" id="permOpen">🔐 Open Member Permissions</button>
 <p class="hint">🛡️ With Family Sync + updated Firebase rules, hidden records are blocked on the server and never sent to that member's phone — not just hidden on screen.</p>`:''}</div>`}
function permScreenHtml(){const people=permPeople();
 if(!permCanEdit())return `<button type="button" class="ghost backbtn" data-go="settings">‹ Settings</button>
  <div class="settingsbox"><h3>🔐 Member Permissions</h3><p>Only Master can change permissions.</p></div>`;
 if(permView==='member'&&permMember){const name=permMember,sm=permSummary(name);
  const joined=(typeof syncMembers!=='undefined'?syncMembers:[]).filter(m=>m.role!=='master');
  return `<button type="button" class="ghost backbtn" id="permBack">‹ Member Permissions</button>
  <div class="hero"><small>🔐 Permissions</small><b>${esc(name)} — Cards</b>
  <span>Hidden cards also hide their records, search results and alerts.</span></div>
  <div class="permsummary"><span>Visible<b>${sm.visible} cards</b></span><span>Hidden<b>${sm.hidden.length} cards</b></span><span>Member profiles<b>${sm.profiles} of ${people.length}</b></span></div>
  ${joined.length?`<div class="settingsbox"><h3>📱 Joined phone account</h3>
   <p class="hint">Link ${esc(name)} to their signed-in Google account so server protection applies to their phone.</p>
   <label>Account for ${esc(name)}</label><select id="permMapUid"><option value="">Not linked yet</option>
   ${joined.map(m=>`<option value="${esc(m.uid)}" ${permSettings().memberMap[m.uid]&&permKey(permSettings().memberMap[m.uid])===permKey(name)?'selected':''}>${esc(m.name||m.email||m.uid)}${m.email?' · '+esc(m.email):''}</option>`).join('')}</select></div>`:''}
  ${permCardCatalog().map(c=>{const on=permCardVisibleFor(c[0],name);
   return `<div class="permrow ${on?'':'off'}"><span class="permic">${c[1]}</span><div><b>${esc(c[2])}</b><small>${on?esc(c[3]):'Hidden — records, search & alerts hidden'}</small></div>
   <button type="button" class="permswitch ${on?'on':''}" data-perm-card="${esc(c[0])}" aria-label="${on?'Hide':'Show'} ${esc(c[2])} for ${esc(name)}" aria-pressed="${on}"><i></i></button></div>`}).join('')}
  <button type="button" class="primary" id="permPreviewBtn">👁️ Preview as ${esc(name)}</button>
  <p class="hint">Changes save immediately and sync to family phones. Existing records stay safe — nothing is deleted.</p>`}
 if(permView==='matrix'){const cols=people;
  return `<button type="button" class="ghost backbtn" id="permBack">‹ Member Permissions</button>
  <div class="hero"><small>🔐 Permissions</small><b>Who sees whose card?</b>
  <span>Row = person looking. Column = member profile card. Tap a cell to allow or hide.</span></div>
  <div class="permmatrixwrap"><table class="permmatrix"><tr><th></th>${cols.map(n=>`<th>${esc(n.split(' ')[0])}</th>`).join('')}</tr>
  ${people.map(row=>{const isM=permKey(row)===permKey(permMasterName());
   return `<tr><td class="rowh">${isM?'👑 ':''}${esc(row)}</td>${cols.map(col=>{
    if(isM||permKey(row)===permKey(col))return `<td class="self">★</td>`;
    const on=permProfileVisibleFor(col,row);
    return `<td><button type="button" class="permcell ${on?'yes':'no'}" data-perm-profile="${esc(row)}|${esc(col)}" aria-label="${on?'Hide':'Show'} ${esc(col)} card for ${esc(row)}">${on?'✓':'✕'}</button></td>`}).join('')}</tr>`}).join('')}
  </table></div><p class="hint">✓ can see · ✕ hidden · ★ own card / Master sees all. Hiding a profile also hides that member from Family list and member detail for that person.</p>`}
 return `<button type="button" class="ghost backbtn" data-go="settings">‹ Settings</button>
 <div class="hero"><small>🔐 Settings</small><b>Member Permissions</b>
 <span>Only Master can change who sees what. Tap a member to set their cards.</span></div>
 ${people.map(n=>{const isM=permKey(n)===permKey(permMasterName()),sm=permSummary(n);
  return `<button type="button" class="permrow permbtn" ${isM?'disabled':`data-perm-member="${esc(n)}"`}><i>${esc((n[0]||'?').toUpperCase())}</i>
  <div><b>${esc(n)}${isM?' <span class="permpill master">MASTER</span>':' <span class="permpill">MEMBER</span>'}</b>
  <small>${isM?'Sees all cards, all members, all records':sm.visible+' cards visible'+(sm.hidden.length?' · '+esc(sm.hidden.join(', '))+' hidden':'')}</small></div><em>${isM?'★':'›'}</em></button>`}).join('')}
 <button type="button" class="ghost" id="permMatrixBtn">👨‍👩‍👧 Who sees whose member card?</button>
 <div class="settingsbox"><h3>👁️ Preview as a member</h3>
 <p class="hint">See exactly their Home, cards, search and alerts. Preview changes nothing.</p>
 ${people.filter(n=>permKey(n)!==permKey(permMasterName())).map(n=>
  `<button type="button" class="ghost" data-perm-preview="${esc(n)}">👁️ Preview as ${esc(n)}</button>`).join('')}
 <p class="hint">🛡️ Server protection needs Family Sync, each member linked to their joined account (open the member above), and the updated Firebase rules published. Until rules are published, hiding works in the app but old app versions could still receive synced records.</p></div>`}
function permSaveAndSync(){permSettings().updatedAt=Date.now();save();render()}
function bindPermissions(){
 const open=document.getElementById('permOpen');
 if(open)open.onclick=()=>{permView='list';screen='permissions';render();scrollTo(0,0)};
 const back=document.getElementById('permBack');
 if(back)back.onclick=()=>{permView='list';permMember='';render();scrollTo(0,0)};
 const mx=document.getElementById('permMatrixBtn');
 if(mx)mx.onclick=()=>{permView='matrix';render();scrollTo(0,0)};
 document.querySelectorAll('[data-perm-member]').forEach(b=>b.onclick=()=>{
  permMember=b.dataset.permMember;permView='member';render();scrollTo(0,0)});
 document.querySelectorAll('[data-perm-card]').forEach(b=>b.onclick=()=>{
  if(!permCanEdit())return;const e=permEntry(permMember),card=b.dataset.permCard;
  e.cards[card]=!permCardVisibleFor(card,permMember);permSaveAndSync();
  toast((e.cards[card]?'Shown to ':'Hidden from ')+permMember+' ✓')});
 document.querySelectorAll('[data-perm-profile]').forEach(b=>b.onclick=()=>{
  if(!permCanEdit())return;const[row,col]=b.dataset.permProfile.split('|');
  const e=permEntry(row);e.profiles[permKey(col)]=!permProfileVisibleFor(col,row);
  permSaveAndSync();toast('Member visibility saved ✓')});
 const mapSel=document.getElementById('permMapUid');
 if(mapSel)mapSel.onchange=()=>{if(!permCanEdit())return;const p=permSettings();
  for(const uid of Object.keys(p.memberMap))if(permKey(p.memberMap[uid])===permKey(permMember))delete p.memberMap[uid];
  if(mapSel.value)p.memberMap[mapSel.value]=permMember;
  permSaveAndSync();toast(mapSel.value?permMember+' linked to phone account ✓':'Account link removed')};
 const startPreview=name=>{permPreviewAs=name;screen='home';render();scrollTo(0,0);
  toast('👁️ Previewing as '+name)};
 const pv=document.getElementById('permPreviewBtn');
 if(pv)pv.onclick=()=>startPreview(permMember);
 document.querySelectorAll('[data-perm-preview]').forEach(b=>b.onclick=()=>startPreview(b.dataset.permPreview));
 const exit=document.getElementById('permExitPreview');
 if(exit)exit.onclick=()=>{permPreviewAs='';screen='permissions';permView='list';render();scrollTo(0,0);
  toast('Preview ended — Master view ✓')};
}
function permVisFormHtml(kind,editing){if(kind==='people')return'';
 const v=(editing&&editing._vis)||(kind==='memories'&&editing&&editing.shared===false?{mode:'only',members:[]}:{mode:'family',members:[]});
 if(!permCanEdit())return v.mode==='family'?'':
  `<p class="hint">🔐 Visibility set by Master: ${v.mode==='only'?'Only Master':'Selected members'}. Only Master can change it.</p>`;
 const others=permPeople().filter(n=>permKey(n)!==permKey(permMasterName()));
 return `<div class="visbox"><label>🔐 Who can see this record?</label>
 <select id="fVisMode">
  <option value="family" ${v.mode==='family'?'selected':''}>👨‍👩‍👧‍👦 Whole family (default)</option>
  <option value="selected" ${v.mode==='selected'?'selected':''}>👥 Selected members only</option>
  <option value="only" ${v.mode==='only'?'selected':''}>🔒 Only me (Master)</option></select>
 <div id="fVisMembers" ${v.mode==='selected'?'':'hidden'}>
  <p class="hint">Tick who can see it. Master always sees everything.</p>
  <div class="mempeople">${others.map(n=>`<label><input type="checkbox" name="fVisChk" value="${esc(n)}" ${(v.members||[]).some(m=>permKey(m)===permKey(n))?'checked':''}> ${esc(n)}</label>`).join('')||'<span class="hint">No other members yet</span>'}</div></div>
 <p class="hint">Works inside a visible card. If a member's card is hidden, they cannot see this record either.</p></div>`}
function permReadVisForm(){const sel=document.getElementById('fVisMode');if(!sel)return null;
 const mode=sel.value;
 const members=[...document.querySelectorAll('input[name="fVisChk"]:checked')].map(x=>x.value);
 return mode==='family'?{mode:'family',members:[]}:{mode,members}}
function permApplyVis(kind,rec,vis){if(!rec||!vis)return;
 if(vis.mode==='family')delete rec._vis;else rec._vis={mode:vis.mode,members:vis.members||[]};
 if(kind==='memories')rec.shared=vis.mode!=='only'}
function permInstallVisSave(kind,editing){const sel=document.getElementById('fVisMode');
 if(sel)sel.onchange=()=>{const box=document.getElementById('fVisMembers');
  if(box)box.hidden=sel.value!=='selected'};
 if(!permCanEdit()||kind==='people')return;
 const btn=document.getElementById('fSave');if(!btn||btn.dataset.visWrapped)return;
 btn.dataset.visWrapped='1';const orig=btn.onclick;
 btn.onclick=ev=>{const vis=permReadVisForm();
  const before=new Set(listForKind(kind).map(x=>x&&x.id));
  const r=orig?orig.call(btn,ev):undefined;
  let tries=0;const iv=setInterval(()=>{tries++;
   const fresh=listForKind(kind).filter(x=>x&&!before.has(x.id));
   const targets=editing?[editing]:fresh;
   const sheet=document.getElementById('sheet');
   if(targets.length&&(editing?sheet.hidden:true)){
    targets.forEach(rec=>permApplyVis(kind,rec,vis));save();
    if(sheet.hidden)render();clearInterval(iv)}
   else if(tries>240)clearInterval(iv)},500);
  return r}}
window.FamilyOnePermissions={permCardVisible,permProfileVisible,permRecordVisible,visList,
 permViewerName,permIsMasterViewer,permAllowedUids,permSummary,permPeople,
 getPreview:()=>permPreviewAs,_setPreviewForTest:n=>{permPreviewAs=n||''},permProfileForUid,permAutoLinkMembers};

const stableStringify=v=>{if(v===null||typeof v!=='object')return JSON.stringify(v);
 if(Array.isArray(v))return '['+v.map(stableStringify).join(',')+']';
 return '{'+Object.keys(v).sort().filter(k=>v[k]!==undefined)
  .map(k=>JSON.stringify(k)+':'+stableStringify(v[k])).join(',')+'}'};
const syncHash=data=>stableStringify(data);
function makeInviteCode(){const chars='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let out='';
 const buf=new Uint32Array(8);
 if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(buf);
 else for(let i=0;i<8;i++)buf[i]=Math.floor(Math.random()*1e9);
 for(let i=0;i<8;i++)out+=chars[buf[i]%chars.length];return out}
const inviteLink=code=>location.origin+location.pathname+'?join='+encodeURIComponent(code||syncState.inviteCode);
let fb=null,fbUser=null,syncMembers=[],syncFamily=null,syncUnsubs=[],syncTimer=null,
 syncBusy=false,syncQueued=false,syncStatusMsg='',syncFirstRecords=false,syncJoinMerge=false,
 syncMembersSeen=false,syncInitStarted=false,syncAuthBusy=false,syncAuthChecking=true,
 syncShowPopupRetry=false,syncInitPromise=null,fbLoadPromise=null,syncAuthToastShown=false,
 syncRemoteReady=false,syncLegacyChecked=false,syncLegacyBusy=false,syncMemberSignature='';
const AUTH_PENDING_KEY='familyOneAuthPendingV1';
const isIOSorSafari=()=>{const ua=navigator.userAgent||'';
 return /iP(hone|ad|od)/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)||
 (/Safari\//.test(ua)&&!/Chrome\/|Chromium\/|CriOS\/|FxiOS\/|EdgiOS\//.test(ua))||
 window.navigator.standalone===true};
const authPending=()=>{try{return JSON.parse(localStorage.getItem(AUTH_PENDING_KEY))||null}catch{return null}};
const setAuthPending=v=>{try{v?localStorage.setItem(AUTH_PENDING_KEY,JSON.stringify(v)):
 localStorage.removeItem(AUTH_PENDING_KEY)}catch{}};
function syncHomeLine(){
 if(syncState.familyId)return (syncState.familyName||db.settings.familyName||'Family')+' · '+
  (syncState.pending?'sync pending':syncState.lastSyncedAt?'synced '+new Date(syncState.lastSyncedAt).toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'}):'sync on');
 if(syncState.pendingJoinCode)return 'Invite code ready — tap to join';
 return 'Share with family · one master admin'}
function syncStatusText(){
 if(syncStatusMsg)return syncStatusMsg;
 if(!syncState.familyId)return fbUser?'Signed in as '+fbUser.email:'Not signed in. App works fully on this phone without sync.';
 return (syncState.pending?'⏳ Sync pending — will upload when online/signed in':
  syncState.lastSyncedAt?'✅ Synced '+new Date(syncState.lastSyncedAt).toLocaleString('en-IN'):'Sync on')+
  (fbUser?' · '+fbUser.email:' · sign in to sync')}
function syncDiagHtml(){
 const aa=window.AndroidAuth;
 const avail=!!(aa&&typeof aa.isAvailable==='function'&&aa.isAvailable());
 const appv=aa&&aa.appVersion?('Android '+aa.appVersion()+' · web v'+APP_VERSION):'web v'+APP_VERSION;
 const andv=aa&&aa.androidVersion?aa.androidVersion():'—';
 const mode=aa&&aa.authMode?aa.authMode():'web popup';
 return `<p class="hint" id="syncDiag">App version: ${esc(appv)} · AndroidAuth available: ${avail?'yes':'no'} · Android: ${esc(andv)} · Sign-in: ${esc(mode)}</p>`}
function syncCardHtml(){
 const inFamily=!!syncState.familyId,isMaster=syncState.role==='master';
 let body='';
 if(!fbUser){
  body=`<p>Share Family One with your family. Everyone installs the app and signs in with their <b>own Google account</b> (not the same account). Records added on any phone appear on all phones.</p>
  <p>👑 <b>One master admin only</b> controls the family. Other members can view, add and edit — but <b>cannot delete anything</b>. Only the master admin can delete.</p>
  ${syncState.pendingJoinCode?`<p class="privacywarn">🎟️ Invite code <b>${esc(syncState.pendingJoinCode)}</b> ready. Sign in, then tap Join family.</p>`:''}
  ${inFamily?`<p>Signed out. Family: <b>${esc(syncState.familyName||'Family')}</b> · You are ${isMaster?'👑 master admin':'member'}. Sign in to resume sync.</p>`:''}
  ${syncStatusMsg||syncAuthChecking?`<p id="syncStatus" class="privacywarn" role="status" aria-live="polite">${esc(syncStatusMsg||'Checking Google sign-in…')}</p>`:''}
  <button type="button" class="primary" id="syncSignIn" ${syncAuthBusy||syncAuthChecking?'disabled':''}>${syncAuthBusy?'Opening Google sign-in…':syncAuthChecking?'Checking sign-in…':'Sign in with Google'}</button>
  ${syncShowPopupRetry&&!syncAuthBusy?'<button type="button" class="ghost" id="syncSignInPopup">Try popup sign-in instead</button>':''}
  <p class="hint">No sign-in? No problem — the app still works fully on this phone with Drive backup.</p>`;
 }else if(!inFamily){
  body=`<p>✅ Signed in as <b>${esc(fbUser.email||'')}</b></p>
  ${syncStatusMsg?`<p id="syncStatus" class="privacywarn" role="status" aria-live="polite">${esc(syncStatusMsg)}</p>`:''}
  <h3>Create your family (you become master admin)</h3>
  <label>Family name</label><input id="syncFamilyName" maxlength="60" value="${esc(db.settings.familyName||'')}" placeholder="e.g. Seenu family">
  <button type="button" class="primary" id="syncCreate">👑 Create family &amp; upload my data</button>
  <h3>Or join a family</h3>
  <label>Invite code from master admin</label>
  <input id="syncJoinCode" maxlength="12" style="text-transform:uppercase" value="${esc(syncState.pendingJoinCode||'')}" placeholder="e.g. ABCD2345">
  <button type="button" class="primary" id="syncJoin">Join family</button>
  <p class="hint">Joining downloads the family records and merges with this phone — nothing on this phone is deleted.</p>
  <button type="button" class="ghost" id="syncSignOut">Sign out</button>`;
 }else{
  const members=syncMembers.length?syncMembers.map(m=>`<div class="row"><span>${m.role==='master'?'👑':'👤'} ${esc(m.name||m.email||'Member')}<small>${esc(m.email||'')} · ${m.role==='master'?'Master admin':'Member — cannot delete'}</small></span>${isMaster&&m.role!=='master'?`<button type="button" class="smallbtn danger" data-remove-member="${esc(m.uid)}">Remove</button>`:''}</div>`).join('')
   :'<p class="hint">Loading members…</p>';
  body=`<p>Family: <b>${esc(syncState.familyName||db.settings.familyName||'Family')}</b><br>
  You are ${isMaster?'👑 <b>master admin</b> — only you can delete':'<b>member</b> — you can view, add and edit, but cannot delete. Only the master admin can delete.'}</p>
  <p id="syncStatus" role="status" aria-live="polite">${esc(syncStatusText())}</p>
  ${syncState.inviteCode?`<label>Invite code — share with family</label>
  <input id="syncInviteCode" readonly value="${esc(syncState.inviteCode)}">
  <div class="syncbtnrow"><button type="button" class="ghost" id="syncCopyCode">Copy code</button>
  <button type="button" class="ghost" id="syncCopyLink">Copy invite link</button>
  <button type="button" class="ghost" id="syncShareInvite">↗ Share invite</button></div>
  ${isMaster?'<button type="button" class="ghost" id="syncRegen">New invite code (old code stops)</button>':''}`:''}
  <h3>Family members (${syncMembers.length||'…'})</h3>${members}
  <button type="button" class="primary" id="syncNow">🔄 Sync now</button>
  ${isMaster?'':'<button type="button" class="ghost" id="syncLeave">Leave family (data stays on this phone)</button>'}
  <button type="button" class="ghost" id="syncSignOut">Sign out</button>`;
 }
 return `<div class="settingsbox" id="syncBox"><h3>🔄 Family Sync</h3>${syncDiagHtml()}${body}
 <p class="hint">📁 Photos/documents stay in Google Drive — only the record and Drive link sync. When a member uploads a photo, share that Drive file with the family/master admin so everyone can open it. The file stays in the uploader's Drive; only the master admin can delete the record.</p></div>`;
}
function setSyncStatus(t){syncStatusMsg=t||'';
 const el=document.getElementById('syncStatus');
 if(el)el.textContent=syncStatusText();
 else if(t&&(screen==='settings'||screen==='home')&&document.getElementById('sheet')?.hidden)render()}
async function loadFirebase(){
 if(fb)return fb;
 if(fbLoadPromise)return fbLoadPromise;
 fbLoadPromise=(async()=>{
  const base='https://www.gstatic.com/firebasejs/10.14.1/';
  const [appM,authM,fsM]=await Promise.all([import(base+'firebase-app.js'),
   import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
  const app=appM.initializeApp(FIREBASE_CONFIG);
  const auth=authM.getAuth(app);
  // Keep the user signed in across the Google redirect and app restarts,
  // especially on iPhone Safari where the default can be lost.
  await authM.setPersistence(auth,authM.browserLocalPersistence);
  let fs;
  try{fs=fsM.initializeFirestore(app,{localCache:fsM.persistentLocalCache(
   {tabManager:fsM.persistentMultipleTabManager()})})}
  catch(e){fs=fsM.getFirestore(app)}
  fb={app,auth,fs,authM,fsM};return fb})();
 try{return await fbLoadPromise}catch(e){fbLoadPromise=null;throw e}}
function stopSyncListeners(){syncUnsubs.forEach(u=>{try{u()}catch{}});syncUnsubs=[];syncMembersSeen=false}
async function initSync(){
 if(syncInitPromise)return syncInitPromise;
 syncInitStarted=true;syncAuthChecking=true;
 syncInitPromise=(async()=>{
  try{
   const f=await loadFirebase();
   let firstAuthResolve;const firstAuth=new Promise(r=>firstAuthResolve=r);
   f.authM.onAuthStateChanged(f.auth,user=>{
    fbUser=user||null;syncAuthChecking=false;firstAuthResolve(user||null);
    if(user){syncAuthBusy=false;syncShowPopupRetry=false;setAuthPending(null);
     if(syncStatusMsg&&/sign-in|Checking/i.test(syncStatusMsg))syncStatusMsg='';
     syncState.userEmail=user.email||'';syncState.userName=user.displayName||'';saveSyncState();
     if(syncState.familyId)startSyncListeners();
     else adoptMasterFamily().catch(()=>{})}
    else stopSyncListeners();
    // Update the sync UI immediately, wherever the user is looking at it.
    if((screen==='settings'||screen==='home')&&document.getElementById('sheet')?.hidden)render();
   },e=>{syncAuthChecking=false;syncAuthError(e)});
   // Handle the Google redirect return on EVERY load. v17 only did this
   // when familyId/userEmail/join-code already existed, so a first-time
   // iPhone sign-in returned to the app and was never processed.
   const pending=authPending();
   let redirectUser=null,redirectError=null;
   try{const result=await f.authM.getRedirectResult(f.auth);
    redirectUser=result&&result.user||null}catch(e){redirectError=e}
   if(redirectUser){fbUser=redirectUser;syncAuthBusy=false;syncAuthChecking=false;
    setAuthPending(null);syncState.userEmail=redirectUser.email||'';
    syncState.userName=redirectUser.displayName||'';saveSyncState();
    if(!syncAuthToastShown){syncAuthToastShown=true;toast('Signed in ✓ '+ (redirectUser.email||''))}
    if(screen==='settings'||screen==='home')render()}
   else if(redirectError){syncAuthBusy=false;syncAuthChecking=false;setAuthPending(null);syncShowPopupRetry=true;
    if(/initial state|sessionStorage|storage-partition/i.test(String(redirectError.message||'')))
     setSyncStatus('⚠️ Google redirect sign-in could not finish in this browser (missing initial state). Tap “Try popup sign-in instead” — popup is the recommended method now.');
    else syncAuthError(redirectError)}
   else if(pending){
    // We sent the user to Google but came back with no result and no user:
    // Safari storage partitioning can drop the redirect state. Say so
    // visibly and offer the popup flow instead of silently looping.
    const user=await Promise.race([firstAuth,
     new Promise(r=>setTimeout(()=>r(fbUser),2500))]);
    syncAuthChecking=false;
    if(!user&&!fbUser){syncAuthBusy=false;setAuthPending(null);syncShowPopupRetry=true;
     setSyncStatus('⚠️ Google sign-in returned without completing (auth/redirect-no-result). Tap “Try popup sign-in instead” below.')}
    if(screen==='settings'||screen==='home')render()}
   else{syncAuthChecking=false;
    if(screen==='settings'||screen==='home')render()}
   return f;
  }catch(e){syncInitPromise=null;syncInitStarted=false;syncAuthChecking=false;syncAuthBusy=false;
   const code=e&&e.code||'';
   setSyncStatus('⚠️ Sync could not start ('+(code||e&&e.message||'offline')+'). Check internet, then tap Sign in with Google again.');
   if(screen==='settings'||screen==='home')render();
   return null}})();
 return syncInitPromise}
function initSyncIfNeeded(){
 // Always initialise on load: this registers onAuthStateChanged and
 // processes any Google redirect result, even for a first-time sign-in.
 initSync()}
async function adoptMasterFamily(){
 // Master signing in on a new phone: find family where they are master.
 if(!fb||!fbUser||syncState.familyId)return;
 const f=fb,q=f.fsM.query(f.fsM.collection(f.fs,'families'),
  f.fsM.where('masterUid','==',fbUser.uid));
 const snap=await f.fsM.getDocs(q);
 if(!snap.empty){const d=snap.docs[0],data=d.data();
  syncState.familyId=d.id;syncState.role='master';syncState.familyName=data.name||'';
  syncState.inviteCode=data.inviteCode||syncState.inviteCode;saveSyncState();
  resetSyncMeta();
  startSyncListeners();toast('👑 Welcome back, master admin')}}
async function syncSignIn(mode){
 if(syncAuthBusy)return;
 syncAuthBusy=true;syncShowPopupRetry=false;
 setSyncStatus('Opening Google sign-in…');
 if(screen==='settings'||screen==='home')render();
 const f=await initSync();
 if(!f){syncAuthBusy=false;
  if(!syncStatusMsg)setSyncStatus('⚠️ Sync unavailable — check internet and try again.');
  if(screen==='settings')render();return}
 if(fbUser){syncAuthBusy=false;setSyncStatus('');render();return}
 // Standalone Android app: native Google account picker (accounts already
 // on the phone — no email/password typing, no incognito WebView).
 if(window.AndroidAuth&&typeof AndroidAuth.isAvailable==='function'&&AndroidAuth.isAvailable()){
  try{
   setSyncStatus('Opening Google account picker…');
   if(screen==='settings')render();
   const token=await new Promise((resolve,reject)=>{
    window.__androidAuthResult=(t,err)=>{window.__androidAuthResult=null;
     err?reject(new Error(err)):resolve(t)};
    AndroidAuth.signIn();
    setTimeout(()=>{if(window.__androidAuthResult){window.__androidAuthResult=null;
     reject(new Error('native-timeout: account picker did not return'))}},120000)});
   const credential=f.authM.GoogleAuthProvider.credential(token);
   const result=await f.authM.signInWithCredential(f.auth,credential);
   fbUser=result.user||fbUser;syncAuthBusy=false;setAuthPending(null);setSyncStatus('');
   toast('Signed in ✓ '+(fbUser&&fbUser.email||''));
  }catch(e){
   syncAuthBusy=false;setAuthPending(null);
   const msg=String(e&&e.message||e||'error');
   if(/cancel/i.test(msg))setSyncStatus('⚠️ Google sign-in cancelled. Tap Sign in with Google to try again.');
   else setSyncStatus('⚠️ Native Google sign-in failed ('+msg+'). Check the account is added on this phone and internet is on, then try again.');
  }
  if(screen==='settings'||screen==='home')render();
  return;
 }
 const provider=new f.authM.GoogleAuthProvider();
 provider.setCustomParameters({prompt:'select_account'});
 const useRedirect=mode==='redirect'; // v19: popup first on Android/desktop/iOS; redirect only explicit fallback (storage-partitioned browsers break redirect state)
 try{
  if(useRedirect){
   // iPhone Safari: popup is unreliable (and our async SDK load loses the
   // tap gesture), so go full-page to Google and back. The pending flag
   // lets the next load detect a dropped redirect instead of looping.
   setAuthPending({at:Date.now(),mode:'redirect'});
   setSyncStatus('Opening Google sign-in page… you will come back here after choosing your account.');
   if(screen==='settings')render();
   await f.authM.signInWithRedirect(f.auth,provider);
   return; // page is navigating away
  }
  const result=await f.authM.signInWithPopup(f.auth,provider);
  fbUser=result.user||fbUser;syncAuthBusy=false;setAuthPending(null);setSyncStatus('');
  toast('Signed in ✓ '+(fbUser&&fbUser.email||''));
 }catch(e){
  syncAuthBusy=false;setAuthPending(null);
  const code=e&&e.code||'';
  if(code==='auth/popup-blocked'||code==='auth/operation-not-supported-in-this-environment'||
     code==='auth/cancelled-popup-request'){
   // Do NOT auto-redirect: storage-partitioned browsers lose redirect
   // initial state (missing initial state / sessionStorage inaccessible).
   syncShowPopupRetry=true;
   setSyncStatus('⚠️ Google sign-in popup was blocked ('+code+'). Allow popups for this site, then tap “Try popup sign-in instead”.')}
  else if(code==='auth/popup-closed-by-user'){
   syncShowPopupRetry=true;
   setSyncStatus('⚠️ Google sign-in window closed before finishing (auth/popup-closed-by-user). Tap Sign in with Google to try again, or “Try popup sign-in instead”.')}
  else syncAuthError(e);
 }
 if(screen==='settings'||screen==='home')render()}
function syncAuthError(e){
 syncAuthBusy=false;syncAuthChecking=false;syncShowPopupRetry=true;
 const code=e&&e.code||'';
 if(code==='auth/unauthorized-domain')
  setSyncStatus('⚠️ This site is not yet allowed in Firebase (auth/unauthorized-domain). Master admin: Firebase Console → Authentication → Settings → Authorized domains → add seenukaniappan.github.io (and appassets.androidplatform.net for the Android app)');
 else setSyncStatus('⚠️ Sign-in failed ('+(code||'error')+')'+(e&&e.message?': '+e.message:'')+'. Check internet and tap Sign in with Google again.');
 if(screen==='settings'||screen==='home')render()}
async function syncSignOut(){
 stopSyncListeners();
 if(fb)try{await fb.authM.signOut(fb.auth)}catch(e){}
 fbUser=null;setSyncStatus('');toast('Signed out — data stays on this phone');render()}
async function syncCreateFamily(){
 const f=await initSync();if(!f||!fbUser){toast('Sign in first');return}
 const name=(document.getElementById('syncFamilyName')?.value||'').trim()||db.settings.familyName||'My family';
 setSyncStatus('Creating family…');
 try{
  const famRef=f.fsM.doc(f.fsM.collection(f.fs,'families'));
  const code=makeInviteCode();
  await f.fsM.setDoc(famRef,{name,masterUid:fbUser.uid,masterEmail:fbUser.email||'',
   inviteCode:code,createdAt:Date.now()});
  await f.fsM.setDoc(f.fsM.doc(f.fs,'families',famRef.id,'members',fbUser.uid),
   {email:fbUser.email||'',name:fbUser.displayName||'',role:'master',joinedAt:Date.now()});
  await f.fsM.setDoc(f.fsM.doc(f.fs,'invites',code),
   {familyId:famRef.id,familyName:name,createdBy:fbUser.uid,active:true,createdAt:Date.now()});
  syncState.familyId=famRef.id;syncState.role='master';syncState.inviteCode=code;
  syncState.familyName=name;syncState.pendingJoinCode='';saveSyncState();
  resetSyncMeta();
  if(!db.settings.familyName){db.settings.familyName=name;saveLocal()}
  setSyncStatus('');startSyncListeners();
  await uploadLocalChanges(true);
  toast('👑 Family created — share invite code '+code);render();
 }catch(e){syncWriteError(e,'create family')}}
async function syncJoinFamily(){
 const f=await initSync();if(!f||!fbUser){toast('Sign in first');return}
 const code=(document.getElementById('syncJoinCode')?.value||syncState.pendingJoinCode||'')
  .trim().toUpperCase();
 if(!code){toast('Enter the invite code');return}
 setSyncStatus('Joining family…');
 try{
  const invSnap=await f.fsM.getDoc(f.fsM.doc(f.fs,'invites',code));
  if(!invSnap.exists()||invSnap.data().active!==true){
   setSyncStatus('⚠️ Invite code not found or stopped. Check the code with master admin.');return}
  const inv=invSnap.data(),familyId=inv.familyId;
  const memRef=f.fsM.doc(f.fs,'families',familyId,'members',fbUser.uid);
  const memSnap=await f.fsM.getDoc(memRef);
  let role='member';
  if(memSnap.exists())role=memSnap.data().role||'member';
  else await f.fsM.setDoc(memRef,{email:fbUser.email||'',name:fbUser.displayName||'',
   role:'member',inviteCode:code,joinedAt:Date.now()});
  if(syncState.familyId!==familyId)resetSyncMeta()
  syncState.familyId=familyId;syncState.role=role;syncState.inviteCode=code;
  syncState.familyName=inv.familyName||'';syncState.pendingJoinCode='';saveSyncState();
  syncJoinMerge=true;setSyncStatus('');startSyncListeners();
  toast('✅ Joined family — syncing records');render();
 }catch(e){syncWriteError(e,'join family')}}
function syncErrorText(e,what){
 const code=String(e&&e.code||''),msg=String(e&&e.message||e||'unknown error').slice(0,220);
 if(code==='permission-denied')
  return '⚠️ Could not '+what+': permission denied. Master: open Family One v50, tap Sync now to share records, then publish the v50 Firestore rules. Member: update to v50/APK 1.50 and tap Sync now again.';
 if(code==='failed-precondition')
  return '⚠️ Could not '+what+': Firestore needs an index ('+msg+'). Master: open the index link in Firebase Console → Firestore → Indexes, create it, wait until Enabled, then Sync now.';
 if(code==='unavailable'||code==='deadline-exceeded'||/offline|network/i.test(msg))
  return '⚠️ Could not '+what+': phone appears offline ('+(code||msg)+'). Check internet and tap Sync now.';
 if(code==='unauthenticated')
  return '⚠️ Could not '+what+': Google sign-in expired. Sign out, sign in again, then Sync now.';
 return '⚠️ Could not '+what+' ('+(code||'error')+'): '+msg}
function syncWriteError(e,what){
 setSyncStatus(syncErrorText(e,what));
 if(screen==='settings')render()}
async function syncLeaveFamily(){
 if(syncState.role==='master'){toast('Master admin cannot leave');return}
 if(!confirm('Leave this family? Data stays on this phone, but will no longer sync.'))return;
 try{if(fb&&fbUser)await fb.fsM.deleteDoc(fb.fsM.doc(fb.fs,'families',syncState.familyId,'members',fbUser.uid))}catch(e){}
 stopSyncListeners();
 syncState.familyId='';syncState.role='';syncState.inviteCode='';syncState.pending=false;saveSyncState();
 resetSyncMeta();syncMembers=[];
 toast('Left family — data stays on this phone');render()}
async function syncRemoveMember(uid){
 if(syncState.role!=='master')return;
 const m=syncMembers.find(x=>x.uid===uid);
 if(!confirm('Remove '+(m?(m.name||m.email):'member')+' from family sync? Their phone data stays, but stops syncing.'))return;
 try{await fb.fsM.deleteDoc(fb.fsM.doc(fb.fs,'families',syncState.familyId,'members',uid));
  toast('Member removed ✓')}catch(e){syncWriteError(e,'remove member')}}
async function syncRegenInvite(){
 if(!fb||syncState.role!=='master')return;
 try{const code=makeInviteCode(),old=syncState.inviteCode;
  await fb.fsM.setDoc(fb.fsM.doc(fb.fs,'invites',code),
   {familyId:syncState.familyId,familyName:syncState.familyName,createdBy:fbUser.uid,active:true,createdAt:Date.now()});
  if(old)await fb.fsM.updateDoc(fb.fsM.doc(fb.fs,'invites',old),{active:false}).catch(()=>{});
  await fb.fsM.updateDoc(fb.fsM.doc(fb.fs,'families',syncState.familyId),{inviteCode:code}).catch(()=>{});
  syncState.inviteCode=code;saveSyncState();toast('New invite code '+code);render();
 }catch(e){syncWriteError(e,'create invite code')}}
function startSyncListeners(){
 if(!fb||!fbUser||!syncState.familyId)return;
 stopSyncListeners();syncFirstRecords=true;ensureSyncMeta();
 syncRemoteReady=syncState.role==='master';syncLegacyChecked=false;
 const f=fb,fid=syncState.familyId;
 syncUnsubs.push(f.fsM.onSnapshot(f.fsM.doc(f.fs,'families',fid),snap=>{
  if(!snap.exists())return;syncFamily=snap.data();
  if(syncFamily.name&&syncFamily.name!==syncState.familyName){
   syncState.familyName=syncFamily.name;saveSyncState()}
  if(syncFamily.name&&db.settings.familyName!==syncFamily.name){
   db.settings.familyName=syncFamily.name;saveLocal();
   if(document.getElementById('sheet').hidden)render()}
 },e=>syncWriteError(e,'read family')));
 syncUnsubs.push(f.fsM.onSnapshot(f.fsM.collection(f.fs,'families',fid,'members'),snap=>{
  syncMembers=snap.docs.map(d=>({uid:d.id,...d.data()}));
  const me=syncMembers.find(m=>m.uid===fbUser.uid);
  if(me&&me.role!==syncState.role){syncState.role=me.role;saveSyncState()}
  if(!me&&syncMembersSeen&&syncState.familyId===fid){
   // Removed by master admin.
   stopSyncListeners();syncState.familyId='';syncState.role='';syncState.pending=false;
   saveSyncState();syncMembers=[];toast('Removed from family sync by master admin');render();return}
  syncMembersSeen=true;
  if(syncState.role==='master'){
   const linked=permAutoLinkMembers();
   const sig=syncMembers.map(m=>m.uid+':'+m.role).sort().join('|');
   const changed=sig!==syncMemberSignature;syncMemberSignature=sig;
   // v50: a newly joined member must be added to allowedUids on every
   // record — force a full restamp, not only changed-hash records.
   if(changed||linked)setTimeout(()=>uploadLocalChanges(true).catch(()=>{}),300);
   else scheduleSyncUpload()}
  if(screen==='settings'||screen==='permissions')render();
 },e=>syncWriteError(e,'read members')));
 const recordsRef=syncState.role==='master'
  ?f.fsM.collection(f.fs,'families',fid,'records')
  :f.fsM.query(f.fsM.collection(f.fs,'families',fid,'records'),
    f.fsM.where('allowedUids','array-contains',fbUser.uid));
 syncUnsubs.push(f.fsM.onSnapshot(recordsRef,snap=>{
  const docs=snap.docs.map(d=>({id:d.id,...d.data()}));
  handleRecordsSnapshot(docs,snap.metadata);
 },e=>syncWriteError(e,'sync records')));
}
function removeLocalSyncRecord(key){ensureSyncMeta();
 const col=syncMeta.cols[key],rid=syncMeta.data[key]&&syncMeta.data[key].id;
 if(col==='sections')db.sections=db.sections.filter(x=>x.id!==rid);
 else if(col==='custom'){const sid=syncMeta.data[key]&&syncMeta.data[key].sectionId;
  if(Array.isArray(db.custom[sid]))db.custom[sid]=db.custom[sid].filter(x=>x.id!==rid)}
 else if(col&&col!=='settings'&&Array.isArray(db[col]))db[col]=db[col].filter(x=>x.id!==rid);
 delete syncMeta.hashes[key];delete syncMeta.data[key];
 delete syncMeta.allowed[key];delete syncMeta.legacy[key]}
function legacyDocVisible(r){if(!r)return false;
 if(r.collection==='settings')return true;
 const viewer=permViewerName();
 if(r.deleted)return !!(syncMeta.data[r.id]||syncMeta.hashes[r.id]);
 if(r.collection==='sections')return permCardVisibleFor('custom:'+(r.data&&r.data.id),viewer);
 if(r.collection==='custom')return permCardVisibleFor('custom:'+(r.data&&r.data.sectionId),viewer)&&
  permRecordVisibleFor('custom:'+(r.data&&r.data.sectionId),r.data,viewer);
 return permRecordVisibleFor(r.collection,r.data,viewer)}
async function memberLegacyFallback(primaryDocs){
 // v50 compatibility: records uploaded before v48 have no allowedUids, so
 // the member array-contains query cannot see them. Before the new rules
 // are published, one whole-collection read (allowed by the old published
 // rules) imports the visible legacy records. After new rules publish,
 // that read is permission-denied and the allowedUids query is authoritative.
 if(syncState.role==='master'||syncLegacyChecked||syncLegacyBusy||!fb||!fbUser)return;
 syncLegacyChecked=true;syncLegacyBusy=true;ensureSyncMeta();
 const primaryIds=new Set((primaryDocs||[]).map(d=>d.id));
 try{
  const snap=await fb.fsM.getDocs(fb.fsM.collection(fb.fs,'families',syncState.familyId,'records'));
  const all=snap.docs.map(d=>({id:d.id,...d.data()}));
  // Settings first so permissions/memberMap decide what may be kept locally.
  applyRemoteDocs(all.filter(r=>r.collection==='settings'));
  const visible=all.filter(r=>r.collection!=='settings'&&legacyDocVisible(r));
  const visibleIds=new Set(visible.map(r=>r.id));
  let removed=false;
  for(const key of Object.keys(syncMeta.legacy)){
   if(!visibleIds.has(key)){removeLocalSyncRecord(key);removed=true}}
  for(const r of visible)if(!primaryIds.has(r.id))syncMeta.legacy[r.id]=1;
  applyRemoteDocs(visible);
  if(removed)saveLocal();
  saveSyncMeta();
  const legacyCount=visible.filter(r=>!primaryIds.has(r.id)).length;
  if(legacyCount)setSyncStatus('✅ Synced '+legacyCount+' older shared record(s). Master: tap Sync now in v50 to stamp sharing for future sync.');
 }catch(e){
  if(e&&e.code==='permission-denied'){
   // New rules are active: hidden/legacy records are server-blocked.
   // Drop stale legacy copies not in the allowed query, then rely on it.
   let removed=false;
   for(const key of Object.keys(syncMeta.legacy))
    if(!primaryIds.has(key)){removeLocalSyncRecord(key);removed=true}
   if(removed){saveLocal();saveSyncMeta()}
   if(!primaryDocs||!primaryDocs.length)
    setSyncStatus('⚠️ No records are shared with this account yet. Master: open Family One v50 → Settings → Family Sync → Sync now, link this member in Member Permissions, then member taps Sync now.');
  }else syncWriteError(e,'sync older records');
 }finally{syncLegacyBusy=false;syncRemoteReady=true;
  if(syncFirstRecords){syncFirstRecords=false;syncJoinMerge=false;
   uploadLocalChanges(false).catch(()=>{})}
  if(document.getElementById('sheet')?.hidden)render()}}
function handleRecordsSnapshot(docs,metadata){
 ensureSyncMeta();metadata=metadata||{};
 applyRemoteDocs(docs);
 if(syncState.role!=='master'&&!metadata.fromCache&&!metadata.hasPendingWrites){
  const present=new Set(docs.map(d=>d.id));let removed=false;
  for(const key of Object.keys(syncMeta.hashes)){
   if(present.has(key)||syncMeta.cols[key]==='settings'||syncMeta.legacy[key])continue;
   removeLocalSyncRecord(key);removed=true}
  if(removed){saveSyncMeta();saveLocal();
   if(document.getElementById('sheet')?.hidden)render()}}
 syncState.pending=!!metadata.hasPendingWrites||(syncState.pending&&syncBusy);
 if(!metadata.hasPendingWrites)syncState.lastSyncedAt=Date.now();
 saveSyncState();
 if(syncState.role==='master'){
  syncRemoteReady=true;
  if(syncFirstRecords){syncFirstRecords=false;syncJoinMerge=false;
   uploadLocalChanges(false).catch(()=>{})}}
 else if(!syncLegacyChecked&&!metadata.fromCache){
  memberLegacyFallback(docs).catch(()=>{})}
 else if(syncRemoteReady&&syncFirstRecords){
  syncFirstRecords=false;syncJoinMerge=false;uploadLocalChanges(false).catch(()=>{})}
 const el=document.getElementById('syncStatus');if(el)el.textContent=syncStatusText()}

function localSyncRecords(){
 ensureSyncMeta();
 const out={},isMaster=syncState.role==='master';
 const allowedFor=(key,kind,rec)=>{ // members preserve server access list; only Master recomputes it
  if(!isMaster&&Array.isArray(syncMeta.allowed[key])&&syncMeta.allowed[key].length)
   return[...syncMeta.allowed[key]];
  return permAllowedUids(kind,rec)};
 for(const col of SYNC_COLLECTIONS){if(col==='sections'||col==='custom')continue;
  for(const item of db[col]||[])
   if(item&&item.id){const key=col+'_'+item.id;
    out[key]={collection:col,data:clone(item),allowedUids:allowedFor(key,col,item)}}}
 for(const sec of db.sections||[])if(sec&&sec.id){const key='sections_'+sec.id;
  // v50: a member phone starts with built-in empty sections. Never upload
  // those over the master's sections; only sections received via sync.
  if(!isMaster&&sec.builtin&&!syncMeta.hashes[key]&&!syncMeta.data[key])continue;
  out[key]={collection:'sections',data:clone(sec),
   allowedUids:allowedFor(key,'custom:'+sec.id,{id:sec.id,name:sec.name})}}
 for(const sec of db.sections||[])for(const item of db.custom[sec.id]||[])
  if(item&&item.id){const key='custom_'+item.id;
   out[key]={collection:'custom',data:{...clone(item),sectionId:sec.id},
    allowedUids:allowedFor(key,'custom:'+sec.id,item)}}
 out['settings_family']={collection:'settings',
  data:{familyName:db.settings.familyName||'',permissions:clone(permSettings()),takeoutSync:clone(takeoutSettings())},
  allowedUids:allowedFor('settings_family','settings',{})};
 return out}
function applyRemoteDocs(docs){
 ensureSyncMeta();
 let changed=false;
 for(const r of docs){
  if(!r||!r.id||!SYNC_COLLECTIONS.includes(r.collection)&&r.collection!=='settings')continue;
  const key=r.id,stamp=+r.updatedAt||0;
  if(r.deleted){
   if(stamp>=(syncMeta.stamps[key]||0)){
    if(r.collection==='sections'){
     const before=db.sections.length;
     db.sections=db.sections.filter(x=>x.id!==(r.data&&r.data.id));
     if(db.sections.length!==before)changed=true}
    else if(r.collection==='custom'){
     const sid=(r.data&&r.data.sectionId)||'';
     if(Array.isArray(db.custom[sid])){const before=db.custom[sid].length;
      db.custom[sid]=db.custom[sid].filter(x=>x.id!==(r.data&&r.data.id));
      if(db.custom[sid].length!==before)changed=true}}
    else if(r.collection!=='settings'){
     const before=(db[r.collection]||[]).length;
     db[r.collection]=(db[r.collection]||[]).filter(x=>x.id!==(r.data&&r.data.id));
     if(db[r.collection].length!==before)changed=true}
    syncMeta.stamps[key]=stamp;delete syncMeta.hashes[key];
    delete syncMeta.data[key];syncMeta.cols[key]=r.collection}
   continue}
  if(!r.data||typeof r.data!=='object')continue;
  const hash=syncHash({data:r.data,allowedUids:r.allowedUids||[]});
  if(Array.isArray(r.allowedUids)){syncMeta.allowed[key]=[...r.allowedUids];delete syncMeta.legacy[key]}
  if(r.collection==='settings'){
   if(hash!==syncMeta.hashes[key]&&(syncJoinMerge||stamp>(syncMeta.stamps[key]||0))){
    if(db.settings.familyName!==(r.data.familyName||'')){
     db.settings.familyName=r.data.familyName||'';changed=true}
    if(r.data.permissions&&typeof r.data.permissions==='object'&&
     syncHash(db.settings.permissions||{})!==syncHash(r.data.permissions)){
     db.settings.permissions=clone(r.data.permissions);changed=true}
    if(r.data.takeoutSync&&typeof r.data.takeoutSync==='object'&&
     syncHash(db.settings.takeoutSync||{})!==syncHash(r.data.takeoutSync)){
     db.settings.takeoutSync=clone(r.data.takeoutSync);changed=true}
    syncMeta.hashes[key]=hash;syncMeta.stamps[key]=Math.max(stamp,syncMeta.stamps[key]||0);
    syncMeta.data[key]=clone(r.data);syncMeta.cols[key]='settings'}
   continue}
  if(r.collection==='sections'||r.collection==='custom'){
   const isNewer=syncJoinMerge||stamp>(syncMeta.stamps[key]||0);
   if(isNewer){
    if(r.collection==='sections'){const i=db.sections.findIndex(x=>x.id===r.data.id);
     if(i<0)db.sections.push(clone(r.data));else{const old=db.sections[i];db.sections[i]=clone(r.data);if(old.driveFolderId&&!db.sections[i].driveFolderId){db.sections[i].driveFolderId=old.driveFolderId;db.sections[i].driveFolderLink=old.driveFolderLink||'';db.sections[i].driveFolderPending=false}}
     if(!Array.isArray(db.custom[r.data.id]))db.custom[r.data.id]=[]}
    else{const sid=r.data.sectionId||'custom';
     if(!sectionById(sid))db.sections.push({id:sid,name:sid,icon:'📂',createdAt:Date.now()});
     const l=customList(sid),i=l.findIndex(x=>x.id===r.data.id);
     if(i<0)l.push(clone(r.data));else l[i]=clone(r.data)}
    changed=true;syncMeta.hashes[key]=hash;
    syncMeta.stamps[key]=Math.max(stamp,syncMeta.stamps[key]||0);
    syncMeta.data[key]=clone(r.data);syncMeta.cols[key]=r.collection}
   continue}
  const list=db[r.collection]||(db[r.collection]=[]);
  const idx=list.findIndex(x=>x.id===r.data.id);
  if(idx<0){
   if(stamp>=(syncMeta.stamps[key]||0)||syncJoinMerge){
    list.push(clone(r.data));changed=true;
    syncMeta.hashes[key]=hash;syncMeta.stamps[key]=Math.max(stamp,syncMeta.stamps[key]||0);
    syncMeta.data[key]=clone(r.data);syncMeta.cols[key]=r.collection}
  }else{
   const localHash=syncHash({data:list[idx],allowedUids:syncMeta.allowed[key]||r.allowedUids||[]});
   if(localHash===hash){
    syncMeta.hashes[key]=hash;syncMeta.stamps[key]=Math.max(stamp,syncMeta.stamps[key]||0);
    syncMeta.data[key]=clone(r.data);syncMeta.cols[key]=r.collection}
   else if(syncJoinMerge||stamp>(syncMeta.stamps[key]||0)){
    list[idx]=clone(r.data);changed=true;
    syncMeta.hashes[key]=hash;syncMeta.stamps[key]=Math.max(stamp,syncMeta.stamps[key]||0);
    syncMeta.data[key]=clone(r.data);syncMeta.cols[key]=r.collection}
   else scheduleSyncUpload(); // local newer — push it up (last-write-wins)
  }
 }
 saveSyncMeta();
 if(changed){saveLocal();scheduleDriveAuto();
  if(document.getElementById('sheet').hidden)render()}
 return changed}
async function uploadLocalChanges(force){
 ensureSyncMeta();
 if(!fb||!fbUser||!syncState.familyId)return false;
 if(syncState.role!=='master'&&!syncRemoteReady){
  syncState.pending=true;saveSyncState();
  setSyncStatus('⏳ Waiting for shared family records… then sync will continue.');
  return false}
 if(syncBusy){syncQueued=true;return false}
 syncBusy=true;
 try{
  const local=localSyncRecords(),now=Date.now(),writes=[];
  for(const [key,rec] of Object.entries(local)){
   if(rec.collection==='settings'&&syncState.role!=='master')continue;
   const hash=syncHash({data:rec.data,allowedUids:rec.allowedUids||[]});
   if(force||hash!==syncMeta.hashes[key]){
    const stamp=Math.max(now,(syncMeta.stamps[key]||0)+1);
    writes.push({key,rec,hash,stamp,deleted:false})}}
  if(syncState.role!=='master'){
   const mu=permMasterUid();
   const invalid=writes.filter(w=>!mu||!(w.rec.allowedUids||[]).includes(mu));
   if(invalid.length&&!mu){
    syncState.pending=true;saveSyncState();
    setSyncStatus('⏳ Waiting for family details before uploading. Tap Sync now again in a few seconds.');
    return false}}
  // Local deletions (record gone from this phone).
  let restored=false;
  for(const key of Object.keys(syncMeta.hashes)){
   if(local[key])continue;
   const col=syncMeta.cols[key];
   if(!SYNC_COLLECTIONS.includes(col))continue;
   if(syncState.role==='master'){
    writes.push({key,rec:{collection:col,data:syncMeta.data[key]||{},
      allowedUids:syncMeta.allowed[key]||[fbUser.uid]},
     hash:null,stamp:Math.max(now,(syncMeta.stamps[key]||0)+1),deleted:true})}
   else if(syncMeta.data[key]&&syncMeta.data[key].id){
    // Non-master deletion is blocked: put the record back.
    if(col==='sections'){if(!sectionById(syncMeta.data[key].id)){
      db.sections.push(clone(syncMeta.data[key]));restored=true}}
    else if(col==='custom'){const l=customList(syncMeta.data[key].sectionId||'custom');
     if(!l.some(x=>x.id===syncMeta.data[key].id)){l.push(clone(syncMeta.data[key]));restored=true}}
    else if(!db[col].some(x=>x.id===syncMeta.data[key].id)){
     db[col].push(clone(syncMeta.data[key]));restored=true}}}
  if(restored){saveLocal();toast('🔒 Only master admin can delete — record restored');
   if(document.getElementById('sheet').hidden)render()}
  if(writes.length){
   syncState.pending=true;saveSyncState();
   const payload=w=>({collection:w.rec.collection,data:w.rec.data,updatedAt:w.stamp,
    updatedBy:fbUser.uid,deleted:w.deleted,allowedUids:w.rec.allowedUids||[fbUser.uid]});
   const succeeded=[],failed=[];
   for(let i=0;i<writes.length;i+=400){
    const chunk=writes.slice(i,i+400);
    try{
     const batch=fb.fsM.writeBatch(fb.fs);
     for(const w of chunk)
      batch.set(fb.fsM.doc(fb.fs,'families',syncState.familyId,'records',w.key),payload(w));
     await batch.commit();succeeded.push(...chunk);
    }catch(batchError){
     // One blocked legacy record must not block every other record.
     for(const w of chunk){
      try{await fb.fsM.setDoc(fb.fsM.doc(fb.fs,'families',syncState.familyId,'records',w.key),payload(w));
       succeeded.push(w)}
      catch(e){failed.push({w,e})}}}}
   for(const w of succeeded){
    syncMeta.stamps[w.key]=w.stamp;syncMeta.cols[w.key]=w.rec.collection;
    if(w.deleted){delete syncMeta.hashes[w.key];delete syncMeta.data[w.key];
     delete syncMeta.allowed[w.key];delete syncMeta.legacy[w.key]}
    else{syncMeta.hashes[w.key]=w.hash;syncMeta.data[w.key]=clone(w.rec.data);
     syncMeta.allowed[w.key]=[...(w.rec.allowedUids||[])];delete syncMeta.legacy[w.key]}}
   saveSyncMeta();
   if(failed.length){
    syncState.pending=true;saveSyncState();
    setSyncStatus(syncErrorText(failed[0].e,'sync '+failed.length+' record(s)')+
     ' Other records synced. Master Sync now in v50 usually fixes sharing.');
    return false}}
  syncState.pending=false;syncState.lastSyncedAt=Date.now();saveSyncState();
  setSyncStatus('');
  const el=document.getElementById('syncStatus');if(el)el.textContent=syncStatusText();
  return true;
 }catch(e){
  syncState.pending=true;saveSyncState();syncWriteError(e,'sync records');return false;
 }finally{syncBusy=false;
  if(syncQueued){syncQueued=false;scheduleSyncUpload()}}}
function scheduleSyncUpload(){
 if(!syncState.familyId)return;
 syncState.pending=true;saveSyncState();
 clearTimeout(syncTimer);
 syncTimer=setTimeout(()=>{if(fb&&fbUser)uploadLocalChanges(false);
  else if(syncState.userEmail)initSync()},1200)}
window.addEventListener('online',()=>{if(syncState.familyId&&syncState.pending){
 if(fb&&fbUser)uploadLocalChanges(false);else initSync()}});
function bindSyncUI(){
 const on=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=fn};
 on('syncSignIn',()=>syncSignIn());
 on('syncSignInPopup',()=>syncSignIn('popup'));
 on('syncSignOut',()=>syncSignOut());
 on('syncCreate',()=>syncCreateFamily());
 on('syncJoin',()=>syncJoinFamily());
 on('syncLeave',()=>syncLeaveFamily());
 on('syncRegen',()=>syncRegenInvite());
 on('syncNow',async()=>{setSyncStatus('Syncing…');
  const f=await initSync();if(!f){toast('Sync unavailable — check internet');return}
  if(!fbUser){toast('Sign in first');render();return}
  if(syncState.familyId){
   // Re-query shared + older records on every manual sync (v50).
   startSyncListeners();
   for(let i=0;i<24&&syncState.role!=='master'&&!syncRemoteReady;i++)
    await new Promise(r=>setTimeout(r,250));}
  const ok=await uploadLocalChanges(syncState.role==='master');
  toast(ok?'Synced ✓':(syncStatusMsg||'Sync pending — will retry when online'));render()});
 on('syncCopyCode',async()=>{toast(await copyText(syncState.inviteCode)?'Invite code copied ✓':'Code: '+syncState.inviteCode)});
 on('syncCopyLink',async()=>{toast(await copyText(inviteLink())?'Invite link copied ✓':'Link: '+inviteLink())});
 on('syncShareInvite',async()=>{
  const text='Join our family on Family One. Invite code: '+syncState.inviteCode;
  if(navigator.share){try{await navigator.share({title:'Family One invite',text,url:inviteLink()});return}
   catch(e){if(e&&e.name==='AbortError')return}}
  toast(await copyText(text+'\n'+inviteLink())?'Invite copied — paste to share ✓':'Code: '+syncState.inviteCode)});
 document.querySelectorAll('[data-remove-member]').forEach(b=>
  b.onclick=()=>syncRemoveMember(b.dataset.removeMember));
}
window.FamilyOneSync={classifyDocumentSection,canDelete,guardDelete,makeInviteCode,inviteLink,stableStringify,buildMasterImport,executeMasterImport,ensureSection,sectionById,customList,listForKind,openAddSection,ensureSectionDriveFolder,createMissingSectionDriveFolders,sectionDriveFolderLink,getMasterImport:()=>masterImport,_setMasterImportForTest:v=>{masterImport=v},
 applyRemoteDocs,localSyncRecords,syncCardHtml,getState:()=>syncState,isIOSorSafari,uploadLocalChanges,startSyncListeners,handleRecordsSnapshot,memberLegacyFallback,syncErrorText,ensureSyncMeta,resetSyncMeta,getSyncMeta:()=>syncMeta,
 syncAuthError,setSyncStatus,getFbUser:()=>fbUser,
 _setFbUserForTest:u=>{fbUser=u;syncAuthChecking=false;syncAuthBusy=false},
 _setAuthUiForTest:patch=>{if('busy'in patch)syncAuthBusy=patch.busy;
  if('checking'in patch)syncAuthChecking=patch.checking;
  if('popupRetry'in patch)syncShowPopupRetry=patch.popupRetry;
  if('status'in patch)syncStatusMsg=patch.status},
 getDb:()=>db,_setStateForTest:(patch)=>{Object.assign(syncState,patch);saveSyncState()},
 _setFbForTest:v=>{fb=v},_setMembersForTest:v=>{syncMembers=v||[]},
 _setFamilyForTest:v=>{syncFamily=v},_setRemoteReadyForTest:v=>{syncRemoteReady=!!v;syncLegacyChecked=true},
 _getMembersForTest:()=>syncMembers};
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
const medMember=m=>m.member||m.owner||'';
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
 visList('school').forEach(m=>{const f=daysTo(m.feeDueDate),e=daysTo(m.examDate);
  if(f!==null&&f<=7)out.push({m,n:f,label:(f<0?'⚠️ Fee was due ':'💰 Fee due ')+(f===0?'today':f>0?'in '+f+' day'+(f>1?'s':''):'')+' · '+fmtDate(m.feeDueDate)+(+m.feeAmount?' · '+fmt(m.feeAmount):'')});
  if(e!==null&&e<=7)out.push({m,n:e,label:(e<0?'📝 Exam was ':'📝 Exam ')+(e===0?'today':e>0?'in '+e+' day'+(e>1?'s':''):'')+' · '+fmtDate(m.examDate)})});
 return out.sort((a,b)=>a.n-b.n)};
const hwPending=()=>visList('homework').filter(h=>!h.done);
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

// v25 compact reminder slides: specific pending reminders, soonest first.
let remSlideIdx=0,remSlideTimer=null,remSlidePaused=false,remSlideTouchX=null,remSlideSwipedAt=0;
const reminderWhen=r=>{
 if(!r||!r.date)return null;
 const d=new Date(r.date+'T'+(/^\d{2}:\d{2}/.test(r.time||'')?r.time.slice(0,5):'09:00')+':00');
 if(isNaN(d))return null;
 if(r.repeat&&r.repeat!=='once'){
  const now=new Date();let guard=0;
  while(d<now&&guard++<400){
   if(r.repeat==='daily')d.setDate(d.getDate()+1);
   else if(r.repeat==='weekly')d.setDate(d.getDate()+7);
   else if(r.repeat==='monthly')d.setMonth(d.getMonth()+1);
   else if(r.repeat==='yearly')d.setFullYear(d.getFullYear()+1);
   else break;
  }
 }
 return d;
};
const upcomingReminders=()=>visList('reminders').filter(r=>r&&!r.done)
 .map(r=>({r,at:reminderWhen(r)}))
 .sort((a,b)=>{
  if(a.at&&b.at)return a.at-b.at;
  if(a.at)return -1;if(b.at)return 1;
  return String(a.r.name||'').localeCompare(String(b.r.name||''));
 }).slice(0,7);

// v27: one compact slider for ALL urgent Home alerts, sorted by urgency/date.
const slideDayLabel=iso=>{const n=daysTo(iso);if(n===null)return'';
 return n<0?'overdue '+Math.abs(n)+' day'+(Math.abs(n)>1?'s':''):n===0?'today':n===1?'tomorrow':'in '+n+' days'};
function homeSlides(){
 const out=[],push=(kind,id,icon,label,title,sub,at,scr,openKind)=>out.push({kind,id,icon,label,title,sub,at:at?+at:Infinity,screen:scr,openKind:openKind||kind});
 visList('medical').forEach(m=>{const v=nextVisitInfo(m);if(v&&v.n<=7)
  push('medical',m.id,'🏥','MEDICAL NEXT VISIT',medTitle(m),
   [medMember(m),v.label.replace(/^🏥\s*/,''),slideDayLabel(m.nextVisit)].filter(Boolean).join(' · '),
   new Date(m.nextVisit+'T09:00:00'),'medical')});
 visList('bills').filter(b=>!(billRepeat(b)==='once'&&billPaid(b))&&billDueIn(b)<=billRemindDays(b)).forEach(b=>{const due=billNextDue(b),din=billDueIn(b);
  push('bills',b.id,'🧾','BILL DUE',b.name,
   [billAmtText(b),'due '+due.toLocaleDateString('en-IN',{day:'numeric',month:'short'}),din===0?'today':din===1?'tomorrow':din>1?'in '+din+' days':'overdue '+Math.abs(din)+' day'+(Math.abs(din)>1?'s':'')].join(' · '),
   due,'money','bills')});
 upcomingReminders().forEach(({r,at})=>
  push('reminders',r.id,'🔔','REMINDER',r.name||'Reminder',reminderSlideSub(r,at),at,'reminders'));
 visList('docs').forEach(d=>{const e=expiryInfo(d);if(e&&e.n<=30)
  push('docs',d.id,'📁','DOCUMENT EXPIRY',d.name,[docOwner(d),e.label.replace(/^[⚠️⏳]\s*/,''),slideDayLabel(d.expiryDate)].filter(Boolean).join(' · '),
   new Date(d.expiryDate+'T09:00:00'),'docs')});
 (db.sections||[]).forEach(sec=>visList('custom:'+sec.id).forEach(x=>{const e=expiryInfo(x);if(e&&e.n<=30)
  push('custom:'+sec.id,x.id,sec.icon||'📂',sec.name.toUpperCase()+' EXPIRY',x.name,
   [x.owner,e.label.replace(/^[⚠️⏳]\s*/,''),slideDayLabel(x.expiryDate)].filter(Boolean).join(' · '),
   new Date(x.expiryDate+'T09:00:00'),'custom','custom:'+sec.id)}));
 schoolAlerts().forEach(x=>push('school',x.m.id,'🎒','SCHOOL',schoolTitle(x.m),
  [x.m.child,x.label].filter(Boolean).join(' · '),
  new Date((x.label.includes('Exam')?x.m.examDate:x.m.feeDueDate)+'T09:00:00'),'school'));
 hwToday().forEach(h=>push('homework',h.id,'📚','HOMEWORK PENDING',
  (h.subject?h.subject+' — ':'')+(h.task||h.name||'Homework'),
  [h.child,slideDayLabel(h.dueDate||h.date)||'today'].filter(Boolean).join(' · '),
  new Date((h.dueDate||h.date||localToday())+'T09:00:00'),'school','homework'));
 visList('vaccines').filter(v=>v&&!v.done&&v.dueDate&&daysTo(v.dueDate)!==null&&daysTo(v.dueDate)<=7).forEach(v=>
  push('vaccines',v.id,'💉','VACCINE DUE',v.name,[v.child,'due '+fmtDate(v.dueDate),slideDayLabel(v.dueDate)].filter(Boolean).join(' · '),
   new Date(v.dueDate+'T09:00:00'),'growth','vaccines'));
 const pri={medical:0,vaccines:1,bills:2,homework:3,school:4,docs:5,reminders:6};
 return out.sort((a,b)=>a.at-b.at||((pri[a.kind]??4)-(pri[b.kind]??4))).slice(0,12);
}
const reminderSlideSub=(r,at)=>{
 const who=r.assignee||r.member||'Family',parts=[who];
 if(at){
  const now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const day=new Date(at.getFullYear(),at.getMonth(),at.getDate());
  const days=Math.round((day-today)/864e5);
  const time=at.toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit'}).toUpperCase();
  parts.push((days===0?'Today':days===1?'Tomorrow':days===-1?'Yesterday':
   at.toLocaleDateString('en-IN',{day:'numeric',month:'short'}))+' '+time);
  const mins=Math.round((at-now)/60000);
  if(mins<0)parts.push(Math.abs(mins)<60?'overdue '+Math.abs(mins)+' min':
   Math.abs(mins)<1440?'overdue '+Math.round(Math.abs(mins)/60)+' hrs':
   'overdue '+Math.abs(days)+' day'+(Math.abs(days)>1?'s':''));
  else if(mins<60)parts.push(mins<=1?'due now':'in '+mins+' min');
  else if(days===0)parts.push('in '+Math.round(mins/60)+' hrs');
  else if(days>1)parts.push('in '+days+' days');
 }else if(r.when)parts.push(r.when);
 return parts.filter(Boolean).join(' · ');
};
function reminderSlidesHtml(list){
 if(!list.length)return'';
 remSlideIdx=((remSlideIdx%list.length)+list.length)%list.length;
 const x=list[remSlideIdx];
 return `<div class="remstrip" id="remStrip" aria-label="Urgent alerts and reminders">
  <button type="button" class="remmain" id="remOpen" data-rem-open="${esc(x.id)}"
   data-slide-kind="${esc(x.kind)}" data-slide-screen="${esc(x.screen)}" data-slide-open-kind="${esc(x.openKind)}"
   aria-label="Open ${esc(x.title)}">
   <span class="rembell" id="remIcon" aria-hidden="true">${esc(x.icon)}</span>
   <span class="remtext"><small id="remLabel">${esc(x.label)}</small><b id="remTitle">${esc(x.title)}</b>
   <span id="remSub">${esc(x.sub)}</span></span>
  </button>
  <span class="remcontrols">
   <span class="remcount" id="remCount">${remSlideIdx+1} / ${list.length}</span>
   <span class="remarrows">
    <button type="button" data-rem-dir="-1" aria-label="Previous alert">‹</button>
    <button type="button" data-rem-dir="1" aria-label="Next alert">›</button>
   </span>
   <span class="remdots" id="remDots">${list.map((_,i)=>
    `<button type="button" data-rem-dot="${i}" class="${i===remSlideIdx?'on':''}"
     aria-label="Alert ${i+1} of ${list.length}"></button>`).join('')}</span>
  </span>
 </div>`;
}
function stopReminderSlides(){if(remSlideTimer){clearTimeout(remSlideTimer);remSlideTimer=null}}
function startReminderSlides(){
 stopReminderSlides();
 const strip=document.getElementById('remStrip');
 if(!strip||screen!=='home')return;
 const list=homeSlides();if(list.length<2)return;
 if(remSlidePaused||document.hidden||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 remSlideTimer=setTimeout(()=>showReminderSlide(remSlideIdx+1),4000);
}
function showReminderSlide(next){
 const strip=document.getElementById('remStrip');if(!strip)return;
 const list=homeSlides();if(!list.length)return;
 remSlideIdx=((next%list.length)+list.length)%list.length;
 const x=list[remSlideIdx];
 const open=document.getElementById('remOpen');
 if(open){open.dataset.remOpen=x.id;open.dataset.slideKind=x.kind;
  open.dataset.slideScreen=x.screen;open.dataset.slideOpenKind=x.openKind;
  open.setAttribute('aria-label','Open '+x.title)}
 const icon=document.getElementById('remIcon'),label=document.getElementById('remLabel');
 if(icon)icon.textContent=x.icon;if(label)label.textContent=x.label;
 const title=document.getElementById('remTitle'),sub=document.getElementById('remSub');
 if(title)title.textContent=x.title;
 if(sub)sub.textContent=x.sub;
 const count=document.getElementById('remCount');
 if(count)count.textContent=(remSlideIdx+1)+' / '+list.length;
 document.querySelectorAll('[data-rem-dot]').forEach((d,i)=>d.classList.toggle('on',i===remSlideIdx));
 const text=strip.querySelector('.remtext');
 if(text){text.classList.remove('slidein');void text.offsetWidth;text.classList.add('slidein')}
 startReminderSlides();
}
function bindReminderSlides(){
 const strip=document.getElementById('remStrip');
 if(!strip){stopReminderSlides();return}
 const pause=()=>{remSlidePaused=true;stopReminderSlides()};
 const resume=()=>{remSlidePaused=false;startReminderSlides()};
 strip.addEventListener('pointerdown',e=>{remSlideTouchX=e.clientX;pause()});
 strip.addEventListener('pointerup',e=>{
  if(remSlideTouchX!==null&&Math.abs(e.clientX-remSlideTouchX)>42){
   remSlideSwipedAt=Date.now();showReminderSlide(remSlideIdx+(e.clientX<remSlideTouchX?1:-1));
  }
  remSlideTouchX=null;setTimeout(resume,600);
 });
 strip.addEventListener('pointercancel',()=>{remSlideTouchX=null;resume()});
 strip.addEventListener('mouseenter',pause);
 strip.addEventListener('mouseleave',resume);
 document.querySelectorAll('[data-rem-dir]').forEach(b=>b.onclick=e=>{
  e.stopPropagation();showReminderSlide(remSlideIdx+ +b.dataset.remDir)});
 document.querySelectorAll('[data-rem-dot]').forEach(b=>b.onclick=e=>{
  e.stopPropagation();showReminderSlide(+b.dataset.remDot)});
 const open=document.getElementById('remOpen');
 if(open)open.onclick=()=>{if(Date.now()-remSlideSwipedAt<500)return;
  stopReminderSlides();screen=open.dataset.slideScreen||'reminders';if(screen==='custom')selectedSectionId=(open.dataset.slideOpenKind||'').slice(7);render();openAdd(open.dataset.slideOpenKind||'reminders',open.dataset.remOpen)};
 startReminderSlides();
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)stopReminderSlides();else startReminderSlides()});
if(window.FamilyOneSync)Object.assign(window.FamilyOneSync,{upcomingReminders,homeSlides,reminderSlideSub,showReminderSlide,getReminderSlideIdx:()=>remSlideIdx});
// v39: bills repeat monthly (dueDay), yearly or once (dueDate). Unpaid past-due
// occurrence stays visible as overdue; marking paid advances to next month/year.
const billRepeat=b=>['monthly','yearly','once'].includes(b&&b.repeat)?b.repeat:(b&&b.dueDate?'once':'monthly');
const billRemindDays=b=>{const n=+(b&&(b.remindDaysBefore??b.remindDays));return Number.isFinite(n)&&n>=0?Math.min(60,Math.round(n)):3};
const billAmtText=b=>+b.amount>0?fmt(b.amount):'Amount varies';
const isoOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const clampedDate=(y,m,day)=>new Date(y,m,Math.min(day,new Date(y,m+1,0).getDate()));
const billBaseDate=b=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(b.dueDate||''));
 if(!m)return null;const d=new Date(+m[1],+m[2]-1,+m[3]);
 return d.getFullYear()===+m[1]&&d.getMonth()===+m[2]-1&&d.getDate()===+m[3]?d:null};
function billNextDue(b){const now=new Date(),rep=billRepeat(b);
 if(rep==='monthly'){const day=Math.min(31,Math.max(1,+b.dueDay||1));
  let d=clampedDate(now.getFullYear(),now.getMonth(),day);
  if((b.paidMonths||[]).includes(isoOf(d).slice(0,7)))d=clampedDate(now.getFullYear(),now.getMonth()+1,day);
  return d}
 const base=billBaseDate(b);
 if(!base)return clampedDate(now.getFullYear(),now.getMonth(),Math.min(31,Math.max(1,+b.dueDay||1)));
 if(rep==='once')return base;
 const paid=new Set(b.paidOccurrences||[]),paidY=new Set(b.paidYears||[]);
 for(let y=base.getFullYear();y<=now.getFullYear()+2;y++){
  const d=clampedDate(y,base.getMonth(),base.getDate());
  if(d<base)continue;
  if(!paid.has(isoOf(d))&&!paidY.has(y))return d}
 return clampedDate(now.getFullYear()+1,base.getMonth(),base.getDate())}
const billDueIn=b=>Math.round((billNextDue(b)-new Date(new Date().toDateString()))/864e5);
function billPaid(b){const rep=billRepeat(b);
 if(rep==='once')return !!(b.paidOnce||b.done);
 if(rep==='yearly'){const base=billBaseDate(b);if(!base)return false;
  const d=clampedDate(new Date().getFullYear(),base.getMonth(),base.getDate());
  return (b.paidOccurrences||[]).includes(isoOf(d))||(b.paidYears||[]).includes(d.getFullYear())}
 return (b.paidMonths||[]).includes(localToday().slice(0,7))}
const billDueText=b=>{const rep=billRepeat(b),due=billNextDue(b).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
 return rep==='monthly'?'due day '+Math.min(31,Math.max(1,+b.dueDay||1))+' · next '+due
  :rep==='yearly'?'every year · next '+due:'due '+due};
const billsDue7=()=>visList('bills').filter(b=>!(billRepeat(b)==='once'&&billPaid(b))&&billDueIn(b)<=7);
// v41: a Bill is a loan EMI if its category/name says loan/EMI. Synced loan
// bills (Tata/Axis/SBI/Indian Bank) must appear in the EMI tab too.
const isLoanBill=b=>/loan|\bemi\b/i.test(String((b&&b.category)||'')+' '+String((b&&b.name)||''));
const emiKey=(name,amount)=>normName(name).replace(/\bemi\b/g,'').replace(/\s+/g,' ').trim()+'|'+(+amount||0);
const normName=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const NAME_GROUPS=[['pranava vel','pranavavel','pranava','pranav vel','pranav'],
 ['amma','mariammal','mariyammal','k mariyammal'],['appa','kanniappan','r kanniappan'],
 ['seenu','seenu kanniyappan','k seenu','seenu kanniappan'],
 ['yasodha','yasodha seenu','yasoseenu','yaso seenu'],['harini','harini seenu']];
const nameKeys=v=>{const n=normName(v);if(!n)return[];const g=NAME_GROUPS.find(x=>x.includes(n));return g||[n]};
const isUnassigned=v=>{const n=normName(v);return !n||n==='family'};
// v33: canonical person key so variants (Seenu / K Seenu / Seenu Kanniyappan,
// Pranavavel / Pranava Vel, Amma / Mariammal, Appa / Kanniappan) filter as one person.
const canonKey=v=>isUnassigned(v)?'__family':(nameKeys(v)[0]||normName(v));
const canonLabel=v=>{const k=canonKey(v);return k==='__family'?'Family':k==='seenu'?'Seenu':k==='pranava vel'?'Pranava Vel':k==='amma'?'Amma':k==='appa'?'Appa':String(v||'').trim()};
const filterOpts=values=>{const seen=new Map();(values||[]).forEach(v=>{const k=canonKey(v);if(!seen.has(k))seen.set(k,{key:k,label:canonLabel(v)})});return[...seen.values()]};
const filterChips=(opts,current,attr)=>opts.length>1?`<div class="chips wrapchips">${[{key:'All',label:'All'},...opts].map(o=>`<button type="button" class="chip ${current===o.key?'on':''}" ${attr}="${esc(o.key)}">${esc(o.label)}</button>`).join('')}</div>`:'';
const searchText=(...parts)=>parts.flatMap(x=>Array.isArray(x)?x:[x]).filter(x=>x!==null&&x!==undefined&&x!=='').join(' ').toLowerCase();
const matchesSearch=(hay,q)=>{const toks=String(q||'').trim().toLowerCase().split(/\s+/).filter(Boolean);return toks.every(t=>String(hay||'').includes(t))};
const searchQ={};
// v33: one filter+search applier for every list. Rows carry canonical person key
// in data-owner/data-member/data-child and lowercase haystack in data-search.
function applyRowFilter(listSel,attr,filterKey,query,noMatchId){
 let shown=0;
 document.querySelectorAll(listSel+' .docrow').forEach(r=>{
  const hit=matchesSearch(r.dataset.search||'',query)&&(filterKey==='All'||r.dataset[attr]===filterKey);
  r.hidden=!hit;if(hit)shown++});
 const nm=noMatchId&&document.getElementById(noMatchId);
 if(nm)nm.hidden=shown>0||!document.querySelector(listSel+' .docrow');
 return shown}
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
const childMemberNames=()=>[...new Set(visList('people').filter(isChildPerson).map(p=>String(p.name||'').trim()).filter(Boolean))];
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
  docs:byField(visList('docs'),['owner','member']),
  medical:byField(visList('medical'),['member','owner']),
  school:byField(visList('school'),['child','member']),
  homework:byField(visList('homework'),['child','member']),
  reminders:byField(visList('reminders'),['assignee','member']),
  growth:byField(visList('growth'),['child','member']),
  vaccines:byField(visList('vaccines'),['child','member']),
  milestones:byField(visList('milestones'),['child','member']),
  memories:visList('memories').filter(m=>memPeople(m).some(x=>personMatches(person,x))),
  bills:visList('bills').filter(b=>personMatches(person,b.owner)||personMatches(person,b.member)||textMatchesPerson(person,b.name,b.category)),
  money:visList('money').filter(m=>personMatches(person,m.owner)||personMatches(person,m.member)||personMatches(person,m.person)||textMatchesPerson(person,m.name,m.category)),
  custom:(db.sections||[]).map(sec=>({sec,records:visList('custom:'+sec.id)
   .filter(x=>personMatches(person,x.owner)||personMatches(person,x.member))}))
   .filter(g=>g.records.length)}}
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
let screen='home',selectedPersonId=null,moneyFilter='all',moneyCatFilter='All',moneyPersonFilter='All',moneyMonth=null,docOwnerFilter='All',medFilter='All',schoolFilter='All',remFilter='All',selectedSectionId=null,customOwnerFilter='All';
const customSub=x=>[x.driveMissing?'⚠️ Not seen in Drive — app record kept':'',x.owner?'👤 '+x.owner:'',x.date?fmtDate(x.date):'',
 expiryInfo(x)?.label||'',+x.amount?fmt(x.amount):'',x.note||''].filter(Boolean).join(' · ');

// v45 Health Sync: steps + weight via Muse + private Drive inbox, or manual. Older records stay in data/backup but are not shown.
let healthView='dashboard',healthRange='today';
const HEALTH_METRICS={steps:{icon:'👣',label:'Steps',unit:'steps'},weight:{icon:'⚖️',label:'Weight (monthly)',unit:'kg'}};
const healthSettings=()=>{if(!db.settings.healthSync||typeof db.settings.healthSync!=='object')
  db.settings.healthSync={enabled:false,configured:false,source:'',member:'Seenu',
   toggles:{steps:true,weight:true},lastSyncedAt:0};
 const hs=db.settings.healthSync;if(!hs.toggles||typeof hs.toggles!=='object')hs.toggles={steps:true,weight:true};
 for(const m of Object.keys(HEALTH_METRICS))if(typeof hs.toggles[m]!=='boolean')hs.toggles[m]=true;
 if(!hs.member)hs.member='Seenu';return hs};
const healthMember=()=>healthSettings().member||'Seenu';
const healthEntries=(member)=> visList('health').filter(x=>x&&HEALTH_METRICS[x.metric]&&(!member||canonKey(x.member||'Seenu')===canonKey(member)));
const healthKey=x=>canonKey(x.member||'Seenu')+'|'+x.date+'|'+x.metric;
function healthFor(member,date,metric){const list=healthEntries(member).filter(x=>x.date===date&&x.metric===metric);
 if(!list.length)return null;
 return list.sort((a,b)=>((b.manualCorrected?2:/manual/i.test(b.source||'')?1:0)-(a.manualCorrected?2:/manual/i.test(a.source||'')?1:0))||((b.updatedAt||b.createdAt||0)-(a.updatedAt||a.createdAt||0)))[0]}
const healthMonthKey=iso=>String(iso||'').slice(0,7);
const healthShiftMonth=(ym,n)=>{const d=new Date(ym+'-01T00:00:00');d.setMonth(d.getMonth()+n);
 return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const healthMonthLabel=ym=>new Date(ym+'-01T00:00:00').toLocaleDateString('en-IN',{month:'short',year:'numeric'});
const healthMonthShort=ym=>new Date(ym+'-01T00:00:00').toLocaleDateString('en-IN',{month:'short'});
function healthWeightForMonth(member,ym){const list=healthEntries(member).filter(x=>x.metric==='weight'&&healthMonthKey(x.date)===ym);
 if(!list.length)return null;
 return list.sort((a,b)=>((b.manualCorrected?2:/manual/i.test(b.source||'')?1:0)-(a.manualCorrected?2:/manual/i.test(a.source||'')?1:0))
  ||((b.updatedAt||b.createdAt||0)-(a.updatedAt||a.createdAt||0))||String(b.date).localeCompare(String(a.date)))[0]}
const healthMonthlyWeights=(member,endYm,count=6)=>[...Array(count)].map((_,i)=>{const ym=healthShiftMonth(endYm,i-(count-1));
 return{ym,entry:healthWeightForMonth(member,ym)}});
const healthWeightDiff=(cur,prev)=>{if(!cur||!prev)return'';
 const d=Math.round((+cur.value-+prev.value)*10)/10;
 return d===0?'same as last month':(d>0?'▲ +':'▼ ')+d+' kg vs last month'};
const shiftDay=(iso,n)=>{const d=new Date(iso+'T00:00:00');d.setDate(d.getDate()+n);
 return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function healthFmt(metric,value){if(value===null||value===undefined||value===''||isNaN(+value))return '—';
 const v=+value;if(metric==='steps')return Math.round(v).toLocaleString('en-IN');
 if(metric==='weight')return (Math.round(v*10)/10)+' kg';return String(v)}
const healthLastSyncText=()=>{const at=healthSettings().lastSyncedAt||driveState.lastInboxSyncAt;
 return at?'Last synced '+new Date(at).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):'Not synced yet'};
function healthHomeCardHtml(){const member=healthMember(),today=localToday();
 const s=healthFor(member,today,'steps'),ym=healthMonthKey(today),w=healthWeightForMonth(member,ym);
 const any=healthEntries(member).length;
 return `<button type="button" class="healthcard" id="healthHomeCard"><span class="healthhead"><b>❤️ Health · ${esc(member)}</b><em>Open ›</em></span>
 <span class="healthgrid"><span>👣<b>${s?healthFmt('steps',s.value):'—'}</b><small>steps today</small></span>
 <span>⚖️<b>${w?healthFmt('weight',w.value):'—'}</b><small>weight · ${esc(healthMonthShort(ym))} monthly</small></span></span>
 <small class="healthsub">${any?(w?esc(healthLastSyncText())+' · via Muse / manual':'⚖️ Add '+esc(healthMonthLabel(ym))+' monthly weight'):'No health data yet · Tap to connect or add manually'}</small></button>`}
function healthConnectHtml(){const hs=healthSettings();
 const members=[...new Set([...(db.people||[]).map(p=>p.name).filter(Boolean),...MEMBERS.filter(m=>m!=='Family'&&m!=='Other')])];
 const src=hs.source||'apple';
 return `<div class="settingsbox healthbox"><h3>❤️ Health Sync</h3>
 <label>Family member</label><select id="healthMemberSel">${members.map(m=>`<option ${hs.member===m?'selected':''}>${esc(m)}</option>`).join('')}</select>
 <p class="privacywarn">ℹ️ This web app cannot directly read Apple Health or Android Health Connect. So sync works through Muse and your private Drive, or later through the native app. Manual entry is always available.</p>
 <label class="healthsrc"><input type="radio" name="healthSource" value="apple" ${src==='apple'?'checked':''}><span><b>🍎 Apple Health via Muse</b><small>Recommended for iPhone · Apple Health → Muse → Private Drive → Family One</small></span></label>
 <label class="healthsrc"><input type="radio" name="healthSource" value="android" ${src==='android'?'checked':''}><span><b>🤖 Android Health Connect</b><small>Same Muse / private Drive route now · direct later in native app</small></span></label>
 <label class="healthsrc"><input type="radio" name="healthSource" value="manual" ${src==='manual'?'checked':''}><span><b>✍️ Manual entry only</b><small>Type steps daily and weight monthly yourself</small></span></label>
 <h3>What to sync</h3>
 ${Object.entries(HEALTH_METRICS).map(([m,meta])=>`<label class="toggle healthtoggle"><input type="checkbox" data-health-toggle="${m}" ${hs.toggles[m]?'checked':''}> ${meta.icon} ${meta.label}${m==='steps'?' (daily)':''}</label>`).join('')}
 <button type="button" class="primary" id="healthConnectBtn">${hs.enabled?'Save health sync settings':'Connect health sync'}</button>
 <button type="button" class="ghost" id="healthManualBtn">Add manually instead</button>
 ${hs.enabled?'<button type="button" class="ghost" id="healthDisconnectBtn">Disconnect health sync</button>':''}
 <p class="hint">🔒 Only selected items sync. You can disconnect or delete entries anytime. Health data is not shared with family unless you choose Family Sync.</p></div>`}
function healthDashboardHtml(){const member=healthMember(),today=localToday();
 const date=healthRange==='yesterday'?shiftDay(today,-1):today;
 const days=[...Array(7)].map((_,i)=>shiftDay(today,i-6));
 const ym=healthMonthKey(today),lastYm=healthShiftMonth(ym,-1);
 const weightNow=healthWeightForMonth(member,ym),weightLast=healthWeightForMonth(member,lastYm);
 const monthly=healthMonthlyWeights(member,ym,6);
 const stepVal=()=>{if(healthRange!=='7days'){const e=healthFor(member,date,'steps');return e?+e.value:null}
  const vals=days.map(d=>healthFor(member,d,'steps')).filter(Boolean).map(e=>+e.value);
  return vals.length?vals.reduce((a,b)=>a+b,0)/vals.length:null};
 const stepVals=days.map(d=>{const e=healthFor(member,d,'steps');return e?+e.value:0});
 const maxStep=Math.max(...stepVals,1),avgStep=stepVals.filter(Boolean).length?Math.round(stepVals.reduce((a,b)=>a+b,0)/stepVals.filter(Boolean).length):0;
 const weightMonths=[...new Set(healthEntries(member).filter(x=>x.metric==='weight').map(x=>healthMonthKey(x.date)))];
 const recent=[...healthEntries(member).filter(x=>x.metric==='steps'),
  ...weightMonths.map(m=>healthWeightForMonth(member,m)).filter(Boolean)]
  .sort((a,b)=>String(b.date).localeCompare(String(a.date))||((b.updatedAt||b.createdAt||0)-(a.updatedAt||a.createdAt||0))).slice(0,14);
 if(!healthEntries(member).length)return `<div class="settingsbox healthbox healthEmpty"><h3>❤️ No health data yet</h3>
  <p class="hint">Connect Apple Health via Muse, or add steps daily and weight monthly manually. Connecting is optional — your medical records below stay unchanged.</p>
  <button type="button" class="primary" id="healthConnectOpen">Connect health sync</button>
  <button type="button" class="ghost" id="healthManualBtn">Add manually</button></div>`;
 return `<div class="settingsbox healthbox"><div class="healthhead"><b>❤️ Health · ${esc(member)}</b><span>${healthSettings().enabled?'Synced ✓':'Manual / synced entries'}</span></div>
 <p class="hint">${esc(healthLastSyncText())}${healthRange==='7days'?' · steps showing 7-day average':''} · Weight is monthly</p>
 <div class="seg healthseg">${[['today','Today'],['yesterday','Yesterday'],['7days','7 days']].map(x=>`<button type="button" data-health-range="${x[0]}" class="${healthRange===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>
 <div class="healthcards"><div class="healthmetric"><span>👣 Steps (daily)</span><b>${healthFmt('steps',stepVal())}</b><small>${healthRange==='7days'?'daily average':fmtDate(date)}</small></div>
 <div class="healthmetric"><span>⚖️ Weight (monthly)</span><b>${weightNow?healthFmt('weight',weightNow.value):'—'}</b><small>${esc(healthMonthLabel(ym))}${weightNow&&weightLast?' · '+esc(healthWeightDiff(weightNow,weightLast)):weightLast?' · last month '+esc(healthFmt('weight',weightLast.value)):''}</small></div></div>
 ${weightNow?'':`<div class="privacywarn">⚖️ Monthly weight due — add your ${esc(healthMonthLabel(ym))} weight. <button type="button" class="smallbtn" id="healthWeightBtn">Add monthly weight</button></div>`}
 <h3>👣 Steps — last 7 days</h3><div class="healthchart">${days.map((d,i)=>`<div class="healthbar"><i style="height:${Math.max(4,Math.round(stepVals[i]/maxStep*100))}%"></i><small>${new Date(d+'T00:00:00').toLocaleDateString('en-IN',{weekday:'narrow'})}</small><small>${stepVals[i]?Math.round(stepVals[i]/100)/10+'k':'—'}</small></div>`).join('')}</div>
 <p class="hint">Average ${avgStep.toLocaleString('en-IN')} steps/day on days with data.</p>
 <h3>⚖️ Weight — monthly trend</h3>
 <div class="healthchart weightchart">${monthly.map(x=>{const vals=monthly.filter(y=>y.entry).map(y=>+y.entry.value);
   const min=vals.length?Math.min(...vals):0,max=vals.length?Math.max(...vals):1,span=Math.max(max-min,1);
   const h=x.entry?35+Math.round((+x.entry.value-min)/span*65):4;
   return `<div class="healthbar"><small>${x.entry?esc(healthFmt('weight',x.entry.value)):'—'}</small><i style="height:${h}%"></i><small>${esc(healthMonthShort(x.ym))}</small></div>`}).join('')}</div>
 <div class="healthhistory">${monthly.filter(x=>x.entry).slice().reverse().map(x=>{const prev=healthWeightForMonth(member,healthShiftMonth(x.ym,-1));
   return `<div class="row"><span>⚖️ ${esc(healthMonthLabel(x.ym))} weight<small>${prev?esc(healthWeightDiff(x.entry,prev)):'Monthly entry'}</small></span><em>${esc(healthFmt('weight',x.entry.value))}</em></div>`}).join('')||'<p class="hint">No monthly weight yet.</p>'}</div>
 <div class="healthbtns"><button type="button" class="primary" id="healthSyncNow">🔁 Sync now</button>
 <button type="button" class="ghost" id="healthManualBtn">✍️ Add manually</button>
 <button type="button" class="ghost" id="healthConnectOpen">⚙️ Sync settings</button></div>
 <p class="hint">Steps are daily. Weight is one entry per month — your latest manual correction for the month is shown, and sync will not overwrite it.</p>
 <h3>Recent health entries</h3><div id="healthList">${recent.map(e=>`<div class="row docrow"><button type="button" class="rowmain" data-edit-kind="health" data-edit-id="${esc(e.id)}"><span>${HEALTH_METRICS[e.metric]?.icon||'❤️'} ${esc(HEALTH_METRICS[e.metric]?.label||e.metric)} — ${esc(healthFmt(e.metric,e.value))}<small>${esc(e.metric==='weight'?healthMonthLabel(healthMonthKey(e.date))+' · monthly':fmtDate(e.date))} · ${esc(e.member||member)} · ${esc(e.manualCorrected?'Manual correction':(e.source||'Manual'))}${e.note?' · '+esc(e.note):''}</small></span><em>›</em></button>${actBtns('health',e.id)}</div>`).join('')}</div></div>`}
function healthScreenHtml(){return `<button type="button" class="ghost" id="healthBack">‹ Medical</button>`+
 (healthView==='connect'?healthConnectHtml():healthDashboardHtml())}
function bindHealth(){const go=(view)=>{healthView=view;screen='health';render();scrollTo(0,0)};
 const hc=document.getElementById('healthHomeCard');if(hc)hc.onclick=()=>go(healthEntries(healthMember()).length?'dashboard':'connect');
 const hb=document.getElementById('healthBack');if(hb)hb.onclick=()=>{screen='medical';render();scrollTo(0,0)};
 document.querySelectorAll('[data-health-range]').forEach(b=>b.onclick=()=>{healthRange=b.dataset.healthRange;render()});
 const co=document.getElementById('healthConnectOpen');if(co)co.onclick=()=>go('connect');
 const mb=document.getElementById('healthManualBtn');if(mb)mb.onclick=()=>openAdd('health',null,healthMember());
 const wb=document.getElementById('healthWeightBtn');if(wb)wb.onclick=()=>{openAdd('health',null,healthMember());
  const ms=document.getElementById('fHealthMetric');if(ms){ms.value='weight';ms.dispatchEvent(new Event('change'))}};
 const sn=document.getElementById('healthSyncNow');if(sn)sn.onclick=async()=>{sn.disabled=true;sn.textContent='Syncing…';
  const ok=await syncTransactions({interactive:true,manual:true});healthSettings().lastSyncedAt=Date.now();saveLocal();render();
  if(!ok)toast('Sync could not finish — check Drive connection in Settings')};
 const cb=document.getElementById('healthConnectBtn');if(cb)cb.onclick=async()=>{
  const hs=healthSettings();hs.member=document.getElementById('healthMemberSel').value||'Seenu';
  hs.source=document.querySelector('input[name="healthSource"]:checked')?.value||'apple';
  document.querySelectorAll('[data-health-toggle]').forEach(t=>hs.toggles[t.dataset.healthToggle]=t.checked);
  hs.enabled=hs.source!=='manual';hs.configured=true;
  if(hs.enabled)db.settings.txnAutoSyncEnabled=true;
  save();toast(hs.enabled?'Health sync connected ✓ Syncing…':'Manual health entry ready ✓');
  healthView='dashboard';screen='health';render();
  if(hs.enabled){await syncTransactions({interactive:true,manual:true});hs.lastSyncedAt=Date.now();saveLocal();render()}};
 const dc=document.getElementById('healthDisconnectBtn');if(dc)dc.onclick=()=>{const hs=healthSettings();
  hs.enabled=false;save();toast('Health sync disconnected — entries kept');healthView='dashboard';render()}}

// v46 Child Growth: monthly measurements, WHO 0-5 percentile (official WHO LMS monthly values),
// vaccines (India NIS/IAP checklist) and milestones. No sample data is seeded.
const WHO_LMS={"w":{"boy":[[0.3487,3.3464,0.14602],[0.2303,4.4525,0.13413],[0.1969,5.5714,0.12382],[0.174,6.369,0.11732],[0.1551,7.0069,0.11313],[0.1396,7.5077,0.11081],[0.1256,7.9389,0.10957],[0.1134,8.2963,0.10902],[0.1019,8.62,0.10882],[0.0917,8.9019,0.10881],[0.0821,9.1618,0.1089],[0.0729,9.4136,0.10906],[0.0645,9.646,0.10925],[0.0563,9.8772,0.10949],[0.0487,10.0944,0.10976],[0.0412,10.3139,0.11008],[0.0343,10.5228,0.11041],[0.0276,10.7289,0.11078],[0.021,10.9393,0.1112],[0.0149,11.1409,0.11163],[0.0087,11.3478,0.11212],[0.0029,11.5474,0.11261],[-0.0029,11.7528,0.11315],[-0.0083,11.951,0.11369],[-0.0136,12.1482,0.11425],[-0.0189,12.3506,0.11485],[-0.0239,12.5442,0.11544],[-0.0289,12.7413,0.11604],[-0.0337,12.9288,0.11663],[-0.0385,13.1188,0.11723],[-0.0431,13.2993,0.11781],[-0.0477,13.4824,0.1184],[-0.052,13.6567,0.11896],[-0.0563,13.8285,0.11952],[-0.0607,14.0038,0.12008],[-0.0648,14.1719,0.12062],[-0.0689,14.3443,0.12116],[-0.0729,14.5102,0.12168],[-0.0769,14.6811,0.12221],[-0.0808,14.8462,0.12271],[-0.0846,15.0167,0.12323],[-0.0883,15.1816,0.12373],[-0.092,15.3465,0.12424],[-0.0957,15.5168,0.12478],[-0.0992,15.6815,0.12531],[-0.1028,15.8514,0.12587],[-0.1063,16.0156,0.12642],[-0.1098,16.1851,0.12701],[-0.1131,16.3489,0.12759],[-0.1164,16.5126,0.12818],[-0.1198,16.6818,0.12881],[-0.123,16.8454,0.12942],[-0.1263,17.0145,0.13006],[-0.1294,17.1782,0.13068],[-0.1326,17.3473,0.13133],[-0.1356,17.5107,0.13196],[-0.1387,17.674,0.1326],[-0.1417,17.8425,0.13325],[-0.1447,18.0053,0.13389],[-0.1477,18.1732,0.13454],[-0.1506,18.3352,0.13517]],"girl":[[0.3809,3.2322,0.14171],[0.1727,4.1716,0.13738],[0.0959,5.1315,0.12998],[0.0407,5.8393,0.12622],[-0.0053,6.428,0.12401],[-0.0428,6.8959,0.12274],[-0.0759,7.3016,0.12204],[-0.1039,7.6416,0.12178],[-0.1292,7.9534,0.12181],[-0.1507,8.2259,0.12199],[-0.1698,8.4769,0.12222],[-0.1873,8.7207,0.12247],[-0.2022,8.9462,0.12267],[-0.216,9.1722,0.12283],[-0.2277,9.3861,0.12294],[-0.2385,9.6038,0.12299],[-0.2478,9.8124,0.12303],[-0.2561,10.0196,0.12305],[-0.2637,10.2324,0.12309],[-0.2702,10.4372,0.12315],[-0.2763,10.6481,0.12324],[-0.2814,10.8521,0.12335],[-0.2862,11.0633,0.12351],[-0.2903,11.2684,0.12369],[-0.294,11.4741,0.12389],[-0.2975,11.6868,0.12414],[-0.3005,11.8922,0.12441],[-0.3033,12.1028,0.12472],[-0.3057,12.3042,0.12506],[-0.308,12.5093,0.12545],[-0.3101,12.7047,0.12587],[-0.312,12.9033,0.12634],[-0.3138,13.093,0.12683],[-0.3155,13.2809,0.12736],[-0.3171,13.4739,0.12794],[-0.3186,13.6599,0.12854],[-0.3201,13.8518,0.1292],[-0.3216,14.0373,0.12987],[-0.323,14.2288,0.1306],[-0.3243,14.4136,0.13134],[-0.3257,14.6041,0.13214],[-0.327,14.7877,0.13294],[-0.3283,14.9704,0.13375],[-0.3296,15.1584,0.13461],[-0.3309,15.3395,0.13544],[-0.3322,15.5259,0.13631],[-0.3335,15.7056,0.13715],[-0.3348,15.8908,0.13801],[-0.3361,16.0697,0.13884],[-0.3374,16.2485,0.13967],[-0.3387,16.433,0.14051],[-0.34,16.6114,0.14132],[-0.3414,16.7957,0.14214],[-0.3427,16.9737,0.14292],[-0.344,17.1573,0.14372],[-0.3453,17.3344,0.14448],[-0.3466,17.5107,0.14524],[-0.3479,17.692,0.146],[-0.3492,17.8664,0.14674],[-0.3505,18.0456,0.14749],[-0.3518,18.2179,0.14821]]},"h":{"boy":[[1,49.8842,0.03795],[1,54.6645,0.03559],[1,58.4384,0.03423],[1,61.4013,0.03329],[1,63.9041,0.03257],[1,65.8912,0.03204],[1,67.6435,0.03165],[1,69.1615,0.03139],[1,70.6224,0.03124],[1,71.9714,0.03117],[1,73.2653,0.03118],[1,74.5464,0.03125],[1,75.7391,0.03137],[1,76.9304,0.03154],[1,78.0451,0.03174],[1,79.1613,0.03197],[1,80.2113,0.03222],[1,81.234,0.03249],[1,82.2628,0.03279],[1,83.2318,0.0331],[1,84.2074,0.03342],[1,85.1291,0.03375],[1,86.0589,0.0341],[1,86.9392,0.03445],[1,87.8018,0.03479],[1,87.9737,0.03542],[1,88.7964,0.03576],[1,89.6247,0.0361],[1,90.4056,0.03642],[1,91.1906,0.03674],[1,91.9297,0.03704],[1,92.6735,0.03733],[1,93.3753,0.03761],[1,94.0612,0.03787],[1,94.7559,0.03812],[1,95.4168,0.03836],[1,96.0889,0.03858],[1,96.7298,0.03879],[1,97.3827,0.039],[1,98.006,0.03919],[1,98.6412,0.03937],[1,99.2471,0.03954],[1,99.8441,0.0397],[1,100.4522,0.03986],[1,101.0326,0.04002],[1,101.6246,0.04017],[1,102.191,0.04031],[1,102.7706,0.04045],[1,103.3273,0.04059],[1,103.8806,0.04073],[1,104.4496,0.04086],[1,104.9984,0.041],[1,105.5641,0.04113],[1,106.1104,0.04126],[1,106.6736,0.04139],[1,107.2176,0.04152],[1,107.7607,0.04165],[1,108.3209,0.04177],[1,108.8621,0.0419],[1,109.4203,0.04202],[1,109.9593,0.04214]],"girl":[[1,49.1477,0.0379],[1,53.6326,0.03641],[1,57.0796,0.03568],[1,59.7773,0.0352],[1,62.1071,0.03486],[1,64.019,0.03463],[1,65.751,0.03448],[1,67.2842,0.03441],[1,68.7732,0.0344],[1,70.1463,0.03444],[1,71.4656,0.03452],[1,72.7788,0.03464],[1,74.0049,0.03479],[1,75.2297,0.03496],[1,76.377,0.03514],[1,77.5258,0.03534],[1,78.6055,0.03555],[1,79.6559,0.03576],[1,80.7121,0.03598],[1,81.708,0.0362],[1,82.7116,0.03643],[1,83.6595,0.03665],[1,84.6154,0.03689],[1,85.5184,0.03711],[1,86.4008,0.03733],[1,86.5922,0.03786],[1,87.4358,0.03808],[1,88.2881,0.0383],[1,89.0938,0.03851],[1,89.9072,0.03872],[1,90.6765,0.03893],[1,91.4539,0.03913],[1,92.1906,0.03933],[1,92.9135,0.03952],[1,93.6473,0.03971],[1,94.346,0.03989],[1,95.0572,0.04007],[1,95.7356,0.04024],[1,96.427,0.04041],[1,97.0871,0.04057],[1,97.7601,0.04074],[1,98.4028,0.04089],[1,99.0369,0.04105],[1,99.6834,0.0412],[1,100.3007,0.04135],[1,100.9301,0.0415],[1,101.5312,0.04164],[1,102.1446,0.04179],[1,102.7312,0.04193],[1,103.3113,0.04206],[1,103.9045,0.0422],[1,104.4727,0.04233],[1,105.0541,0.04247],[1,105.6114,0.04259],[1,106.1817,0.04272],[1,106.7284,0.04285],[1,107.2698,0.04297],[1,107.8238,0.0431],[1,108.3547,0.04322],[1,108.8981,0.04335],[1,109.4189,0.04346]]}}; // [L,M,S] by completed month 0..60, WHO expanded tables (wfa/lhfa)
let growthView='dashboard',growthMetric='weight';
const growthSettings=()=>{if(!db.settings.growth||typeof db.settings.growth!=='object')db.settings.growth={child:'',profiles:{}};
 if(!db.settings.growth.profiles||typeof db.settings.growth.profiles!=='object')db.settings.growth.profiles={};
 return db.settings.growth};
const growthChildren=()=>{const names=childMemberNames();
 for(const list of [db.growth||[],db.vaccines||[],db.milestones||[]])for(const x of list)
  if(x&&x.child&&!names.some(n=>canonKey(n)===canonKey(x.child)))names.push(x.child);
 return names};
const growthChild=()=>{const kids=growthChildren(),cur=growthSettings().child;
 return kids.find(k=>canonKey(k)===canonKey(cur))||kids[0]||''};
function growthProfile(name){const person=(db.people||[]).find(p=>personMatches(p,name));
 const saved=growthSettings().profiles[canonKey(name)]||{};
 let sex=saved.sex||'';
 if(!sex&&person){const rel=normName(person.relation);
  if(/\b(son|boy)\b/.test(rel))sex='boy';else if(/\b(daughter|girl)\b/.test(rel))sex='girl'}
 return{name,dob:saved.dob||(person&&person.dob)||'',sex,person}}
const growthEntries=name=>visList('growth').filter(x=>x&&canonKey(x.child||'')===canonKey(name))
 .sort((a,b)=>String(a.date).localeCompare(String(b.date)));
const growthAgeMonths=(dob,date)=>{if(!dob||!date)return null;
 const d=(new Date(date+'T00:00:00')-new Date(dob+'T00:00:00'))/864e5;
 return d<0?null:d/30.4375};
const growthAgeLabel=m=>{if(m===null||m===undefined)return'';
 if(m<24)return Math.floor(m)+' months';const y=Math.floor(m/12),r=Math.floor(m%12);
 return y+' yrs'+(r?' '+r+' mo':'')};
function whoLms(metric,sex,ageM){if(!sex||ageM===null||ageM>60.5)return null;
 const arr=WHO_LMS[metric==='weight'?'w':'h'][sex];if(!arr)return null;
 const a=Math.max(0,Math.min(60,ageM)),lo=Math.floor(a),hi=Math.min(60,lo+1),f=a-lo;
 return arr[lo].map((v,i)=>v+(arr[hi][i]-v)*f)}
const normCdf=z=>{const t=1/(1+0.2316419*Math.abs(z));
 const d=0.3989423*Math.exp(-z*z/2);
 const p=d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));
 return z>0?1-p:p};
function growthPercentile(metric,sex,ageM,value){const lms=whoLms(metric,sex,ageM);
 if(!lms||!(+value>0))return null;const[L,M,S]=lms;
 const z=Math.abs(L)<1e-6?Math.log(value/M)/S:(Math.pow(value/M,L)-1)/(L*S);
 return{pct:Math.max(0.1,Math.min(99.9,normCdf(z)*100)),z}}
function whoValueAt(metric,sex,ageM,z){const lms=whoLms(metric,sex,ageM);if(!lms)return null;
 const[L,M,S]=lms;return Math.abs(L)<1e-6?M*Math.exp(S*z):M*Math.pow(1+L*S*z,1/L)}
const growthBmi=e=>(e&&+e.heightCm>0&&+e.weightKg>0)?(+e.weightKg)/Math.pow(+e.heightCm/100,2):null;
const growthFmt=(v,u,d=1)=>(v===null||v===undefined||v===''||isNaN(+v))?'—':(+v).toFixed(d)+' '+u;
const growthDiff=(cur,prev,field,u)=>{if(!cur||!prev||!(+cur[field]>0)||!(+prev[field]>0))return'';
 const d=+cur[field]-+prev[field];return (d>0?'+':d<0?'−':'')+Math.abs(d).toFixed(1)+' '+u+' since last'};
function growthChartHtml(name,metric){const prof=growthProfile(name),field=metric==='weight'?'weightKg':'heightCm';
 const pts=growthEntries(name).filter(e=>+e[field]>0)
  .map(e=>({e,age:growthAgeMonths(prof.dob,e.date),v:+e[field]}));
 if(!pts.length)return `<p class="hint">No ${metric} measurements yet.</p>`;
 const whoOk=prof.sex&&pts.every(p=>p.age!==null&&p.age<=60.5);
 const ages=pts.map(p=>p.age===null?0:p.age);
 let xMax=Math.max(12,Math.ceil((Math.max(...ages)+1)/6)*6);if(whoOk)xMax=Math.min(60,xMax);
 const vals=pts.map(p=>p.v);let yMin=Math.min(...vals),yMax=Math.max(...vals);
 const lines=[];
 if(whoOk){for(const[z,label]of[[-1.8808,'P3'],[0,'P50'],[1.8808,'P97']]){
   const lp=[];for(let a=0;a<=xMax;a+=Math.max(1,xMax/30)){const v=whoValueAt(metric,prof.sex,a,z);
    if(v!==null){lp.push([a,v]);yMin=Math.min(yMin,v);yMax=Math.max(yMax,v)}}
   lines.push({label,lp})}}
 const pad=(yMax-yMin)*0.12||1;yMin-=pad;yMax+=pad;
 const W=340,H=190,L=34,R=8,T=10,B=26;
 const X=a=>L+(a/xMax)*(W-L-R),Y=v=>T+(1-(v-yMin)/(yMax-yMin))*(H-T-B);
 const poly=arr=>arr.map(p=>X(p[0]).toFixed(1)+','+Y(p[1]).toFixed(1)).join(' ');
 const childPts=pts.map(p=>[p.age===null?0:p.age,p.v]);
 return `<svg class="growthchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${metric} growth chart">
 <line x1="${L}" y1="${H-B}" x2="${W-R}" y2="${H-B}" class="gaxis"/>
 <line x1="${L}" y1="${T}" x2="${L}" y2="${H-B}" class="gaxis"/>
 ${lines.map((l,i)=>`<polyline points="${poly(l.lp)}" class="gline ${i===1?'gmid':''}"/><text x="${W-R-24}" y="${Y(l.lp[l.lp.length-1][1])-3}" class="glabel">${l.label}</text>`).join('')}
 ${childPts.length>1?`<polyline points="${poly(childPts)}" class="gchild"/>`:''}
 ${childPts.map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" class="gdot"/>`).join('')}
 <text x="${L}" y="${H-8}" class="glabel">0</text>
 <text x="${W-R-52}" y="${H-8}" class="glabel">age ${xMax>=24?Math.round(xMax/12*10)/10+' yrs':xMax+' mo'}</text>
 <text x="2" y="${T+8}" class="glabel">${yMax.toFixed(metric==='weight'?0:0)}</text>
 <text x="2" y="${H-B}" class="glabel">${yMin.toFixed(0)}</text></svg>
 <p class="hint">${whoOk?'Gold line = '+esc(name)+' · P50 = WHO average · P3–P97 = usual range (WHO 0–5 years). Percentile only compares with other children — doctor advice is final.'
  :(prof.dob&&growthAgeMonths(prof.dob,localToday())>60?'Showing growth trend. Percentile chart is not shown above 5 years (IAP chart) — please confirm with your pediatrician.'
   :'Showing growth trend. Add date of birth and boy/girl in Add measurement to see WHO percentile.')}</p>`}
const VACCINE_TEMPLATE=[['BCG',0,'At birth'],['OPV-0 (Polio)',0,'At birth'],['Hepatitis B — birth dose',0,'At birth'],
['Pentavalent-1',1.5,'6 weeks'],['OPV-1',1.5,'6 weeks'],['Rotavirus-1',1.5,'6 weeks'],['fIPV-1',1.5,'6 weeks'],['PCV-1',1.5,'6 weeks'],
['Pentavalent-2',2.5,'10 weeks'],['OPV-2',2.5,'10 weeks'],['Rotavirus-2',2.5,'10 weeks'],
['Pentavalent-3',3.5,'14 weeks'],['OPV-3',3.5,'14 weeks'],['Rotavirus-3',3.5,'14 weeks'],['fIPV-2',3.5,'14 weeks'],['PCV-2',3.5,'14 weeks'],
['MR-1 (Measles-Rubella)',9,'9 months'],['PCV booster',9,'9 months'],['Vitamin A-1',9,'9 months'],['JE-1 (if advised in your area)',9,'9 months'],
['MR-2',16,'16–24 months'],['DPT booster-1',16,'16–24 months'],['OPV booster',16,'16–24 months'],['JE-2 (if advised)',16,'16–24 months'],
['DPT booster-2',60,'5–6 years'],['Td',120,'10 years'],['Td booster',192,'16 years']];
const MILESTONE_TEMPLATE=[[2,'2 months',['Smiles when you talk/smile','Makes cooing sounds','Lifts head during tummy time']],
[4,'4 months',['Laughs / chuckles','Turns head towards voice','Holds head steady']],
[6,'6 months',['Rolls over','Sits with support','Reaches for toys']],
[9,'9 months',['Sits without support','Babbles mama/dada sounds','Picks small things with fingers']],
[12,'12 months',['Stands / walks with support','Says 1–2 words','Waves bye-bye']],
[18,'18 months',['Walks alone','Says a few words','Points to show things']],
[24,'24 months',['Runs','Joins 2 words','Kicks a ball']],
[36,'3 years',['Speaks short sentences','Climbs / pedals tricycle','Plays pretend']],
[48,'4 years',['Tells stories','Hops / stands on one foot','Draws a person']],
[60,'5 years',['Counts to 10','Writes some letters','Dresses with little help']],
[72,'6+ years',['Reads simple words','Rides cycle / skips','Follows school routine']]];
const growthCheckList=(kind,name)=>visList(kind).filter(x=>x&&canonKey(x.child||'')===canonKey(name));
function growthSetupChecklist(kind,name){const prof=growthProfile(name);
 const addMonths=(dob,m)=>{if(!dob)return'';const d=new Date(dob+'T00:00:00');
  d.setDate(d.getDate()+Math.round(m*30.4375));return isoOf(d)};
 if(kind==='vaccines'){const have=new Set(growthCheckList(kind,name).map(x=>normName(x.name)));
  let n=0;for(const[v,m,label]of VACCINE_TEMPLATE)if(!have.has(normName(v))){
   db.vaccines.push({id:uid(),name:v,child:name,ageLabel:label,ageMonths:m,
    dueDate:addMonths(prof.dob,m),done:false,doneDate:'',note:'India NIS/IAP — confirm with pediatrician',createdAt:Date.now()});n++}
  return n}
 const ageM=growthAgeMonths(prof.dob,localToday());
 const have=new Set(growthCheckList(kind,name).map(x=>normName(x.name)));let n=0;
 for(const[m,label,items]of MILESTONE_TEMPLATE){
  if(ageM!==null&&m>ageM+12)continue;
  for(const item of items)if(!have.has(normName(item))){
   db.milestones.push({id:uid(),name:item,child:name,ageLabel:label,ageMonths:m,
    done:false,doneDate:'',note:'',createdAt:Date.now()});n++}}
 return n}
function growthHomeCardHtml(){const kids=growthChildren();
 if(!kids.length)return `<button type="button" class="healthcard growthcard" id="growthHomeCard"><span class="healthhead"><b>📈 Child Growth</b><em>Open ›</em></span>
 <small class="healthsub">Add son/daughter in Family first, then track monthly height, weight, vaccines and milestones.</small></button>`;
 const due=(db.vaccines||[]).filter(v=>v&&!v.done&&v.dueDate&&daysTo(v.dueDate)!==null&&daysTo(v.dueDate)<=7);
 return `<button type="button" class="healthcard growthcard" id="growthHomeCard"><span class="healthhead"><b>📈 Child Growth</b><em>Open ›</em></span>
 <span class="healthgrid">${kids.slice(0,2).map(k=>{const e=growthEntries(k).slice(-1)[0];
  return `<span><b>${esc(k)}</b><small>${e?esc([e.heightCm?e.heightCm+' cm':'',e.weightKg?e.weightKg+' kg':''].filter(Boolean).join(' · '))+' · '+esc(healthMonthShort(String(e.date).slice(0,7))):'No measurement yet'}</small></span>`}).join('')}</span>
 <small class="healthsub">${due.length?'💉 '+due.length+' vaccine(s) due soon · ':''}${(db.growth||[]).length?'Growth updated ✓ · monthly measurement':'Tap to add first monthly measurement'}</small></button>`}
const growthMedicalHtml=()=>`<button type="button" class="healthcard growthcard" id="growthMedicalCard"><span class="healthhead"><b>📈 Child Growth Tracker</b><em>Open ›</em></span>
 <small class="healthsub">${growthChildren().length?esc(growthChildren().join(' · '))+' · height, weight, WHO percentile, vaccines, milestones':'Add son/daughter in Family to start growth tracking'}</small></button>`;
function growthDashboardHtml(){const kids=growthChildren(),name=growthChild();
 if(!kids.length)return `<div class="settingsbox healthbox healthEmpty"><h3>📈 No child added yet</h3>
 <p class="hint">Add your son/daughter in Family first (relation: Son / Daughter, with date of birth). Then growth, vaccines and milestones will show here.</p>
 <button type="button" class="primary" id="growthAddChild">Add family member</button></div>`;
 const prof=growthProfile(name),list=growthEntries(name),latest=list.slice(-1)[0],prev=list.slice(-2,-1)[0];
 const ageM=latest?growthAgeMonths(prof.dob,latest.date):growthAgeMonths(prof.dob,localToday());
 const pctW=latest?growthPercentile('weight',prof.sex,ageM,latest.weightKg):null;
 const pctH=latest?growthPercentile('height',prof.sex,ageM,latest.heightCm):null;
 const bmi=latest?growthBmi(latest):null;
 const vacDue=growthCheckList('vaccines',name).filter(v=>!v.done&&v.dueDate&&daysTo(v.dueDate)!==null&&daysTo(v.dueDate)<=7);
 const head=`<div class="seg healthseg">${kids.map(k=>`<button type="button" data-growth-child="${esc(k)}" class="${canonKey(k)===canonKey(name)?'on':''}">${esc(k)}</button>`).join('')}</div>
 <div class="seg healthseg">${[['dashboard','📈 Growth'],['vaccines','💉 Vaccines'],['milestones','🌟 Milestones']].map(x=>`<button type="button" data-growth-view="${x[0]}" class="${growthView===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>`;
 if(growthView==='vaccines'||growthView==='milestones'){
  const kind=growthView,items=growthCheckList(kind,name)
   .sort((a,b)=>(a.done?1:0)-(b.done?1:0)||((a.ageMonths||0)-(b.ageMonths||0)));
  return `<div class="settingsbox healthbox">${head}
  <h3>${kind==='vaccines'?'💉 Vaccination — '+esc(name):'🌟 Milestones — '+esc(name)}</h3>
  <p class="hint">${kind==='vaccines'?'India NIS/IAP checklist. Reminder shows 7 days before due date. Exact vaccine and date — confirm with your pediatrician.':'Tick each milestone when your child does it. Every child grows at their own pace — ask your pediatrician if worried.'}</p>
  ${items.length?'':`<div class="privacywarn">No checklist yet for ${esc(name)}.</div>
   <button type="button" class="primary" id="growthSetupCheck">${kind==='vaccines'?'Set up vaccination schedule':'Set up milestone checklist'}</button>`}
  <div>${items.map(x=>{const n=x.dueDate?daysTo(x.dueDate):null;
   return `<div class="row docrow ${x.done?'done':''}"><button type="button" class="rowmain" data-growth-toggle="${kind}:${esc(x.id)}"><span>${x.done?'✅':'⬜'} ${esc(x.name)}<small>${esc([x.ageLabel,x.dueDate?'due '+fmtDate(x.dueDate):'',n!==null&&!x.done?(n<0?'overdue':n===0?'due today':'in '+n+' days'):'',x.done&&x.doneDate?'done '+fmtDate(x.doneDate):'',x.note].filter(Boolean).join(' · '))}</small></span><em>${x.done?'Done':'Tap done'}</em></button>${actBtns(kind,x.id)}</div>`}).join('')}</div>
  <div class="healthbtns"><button type="button" class="ghost" data-add="${kind}">+ Add ${kind==='vaccines'?'vaccine':'milestone'}</button>
  ${items.length?'<button type="button" class="ghost" id="growthSetupCheck">Add missing checklist items</button>':''}</div></div>`}
 if(!list.length)return `<div class="settingsbox healthbox healthEmpty">${head}
 <h3>📈 No growth data yet — ${esc(name)}</h3>
 <p class="hint">Add the first monthly measurement: height, weight and head size. ${prof.dob?'':'Date of birth is not saved — add it in the form for WHO percentile.'}</p>
 <button type="button" class="primary" id="growthAddBtn">Add first measurement</button>
 <button type="button" class="ghost" id="growthSetupVaccines">Set up vaccination schedule</button></div>`;
 return `<div class="settingsbox healthbox">${head}
 <div class="healthhead"><b>📈 ${esc(name)}${ageM!==null?' · '+esc(growthAgeLabel(ageM)):''}</b><span>${esc(healthMonthLabel(String(latest.date).slice(0,7)))}</span></div>
 ${vacDue.length?`<p class="privacywarn">💉 ${vacDue.length} vaccine(s) due soon: ${esc(vacDue.map(v=>v.name).join(', '))}</p>`:''}
 ${!prof.dob||!prof.sex?'<p class="privacywarn">Add date of birth and boy/girl in Add measurement to see WHO percentile.</p>':''}
 <div class="healthcards growthcards">
 <div class="healthmetric"><span>📏 Height</span><b>${growthFmt(latest.heightCm,'cm')}</b><small>${pctH?Math.round(pctH.pct)+'th percentile · ':''}${esc(growthDiff(latest,prev,'heightCm','cm'))}</small></div>
 <div class="healthmetric"><span>⚖️ Weight</span><b>${growthFmt(latest.weightKg,'kg')}</b><small>${pctW?Math.round(pctW.pct)+'th percentile · ':''}${esc(growthDiff(latest,prev,'weightKg','kg'))}</small></div>
 <div class="healthmetric"><span>BMI</span><b>${bmi?bmi.toFixed(1):'—'}</b><small>auto from height + weight</small></div>
 <div class="healthmetric"><span>🧠 Head</span><b>${growthFmt(latest.headCm,'cm')}</b><small>${esc(growthDiff(latest,prev,'headCm','cm'))}</small></div></div>
 <div class="seg healthseg">${[['weight','⚖️ Weight chart'],['height','📏 Height chart']].map(x=>`<button type="button" data-growth-metric="${x[0]}" class="${growthMetric===x[0]?'on':''}">${x[1]}</button>`).join('')}</div>
 ${growthChartHtml(name,growthMetric)}
 <div class="healthbtns"><button type="button" class="primary" id="growthAddBtn">+ Add monthly measurement</button>
 <button type="button" class="ghost" id="growthReportBtn">🩺 Doctor report — print / share / download</button></div>
 <h3>Measurement history</h3><div>${[...list].reverse().map(e=>`<div class="row docrow"><button type="button" class="rowmain" data-edit-kind="growth" data-edit-id="${esc(e.id)}"><span>📈 ${esc(healthMonthLabel(String(e.date).slice(0,7)))}<small>${esc([fmtDate(e.date),e.heightCm?e.heightCm+' cm':'',e.weightKg?e.weightKg+' kg':'',e.headCm?'head '+e.headCm+' cm':'',e.note].filter(Boolean).join(' · '))}</small></span><em>›</em></button><span class="docactions">${docLink(e)?`<a class="docbtn" href="${esc(docLink(e))}" target="_blank" rel="noopener">📎 Open</a>`:''}${actBtns('growth',e.id)}</span></div>`).join('')}</div></div>`}
const growthScreenHtml=()=>`<button type="button" class="ghost" id="growthBack">‹ Medical</button>`+growthDashboardHtml();
function growthReportText(name){const prof=growthProfile(name),list=growthEntries(name);
 const lines=['Family One — Child Growth Report','Child: '+name,
  prof.dob?'Date of birth: '+fmtDate(prof.dob):'','Generated: '+new Date().toLocaleString('en-IN'),'',
  'Measurements (monthly):'];
 for(const e of list){const age=growthAgeMonths(prof.dob,e.date);
  const pw=growthPercentile('weight',prof.sex,age,e.weightKg),ph=growthPercentile('height',prof.sex,age,e.heightCm);
  lines.push([fmtDate(e.date),age!==null?'age '+growthAgeLabel(age):'',
   e.heightCm?'height '+e.heightCm+' cm'+(ph?' ('+Math.round(ph.pct)+'th %ile)':''):'',
   e.weightKg?'weight '+e.weightKg+' kg'+(pw?' ('+Math.round(pw.pct)+'th %ile)':''):'',
   e.headCm?'head '+e.headCm+' cm':'',growthBmi(e)?'BMI '+growthBmi(e).toFixed(1):'',e.note||'']
   .filter(Boolean).join(' · '))}
 const vac=growthCheckList('vaccines',name);
 if(vac.length){lines.push('','Vaccines:');
  vac.forEach(v=>lines.push((v.done?'✓ ':'○ ')+v.name+(v.doneDate?' — '+fmtDate(v.doneDate):v.dueDate?' — due '+fmtDate(v.dueDate):'')))}
 const ms=growthCheckList('milestones',name).filter(x=>x.done);
 if(ms.length){lines.push('','Milestones achieved:');ms.forEach(x=>lines.push('✓ '+x.name+(x.doneDate?' — '+fmtDate(x.doneDate):'')))}
 lines.push('','Percentile: WHO Child Growth Standards 0–5 years. Doctor advice is final.');
 return lines.filter(x=>x!==undefined).join('\n')}
function openGrowthReport(){const name=growthChild();if(!name)return toast('Add a child first');
 const text=growthReportText(name),sheet=document.getElementById('sheet');
 sheet.innerHTML=`<div class="panel printpanel"><h2 class="noprint">🩺 Doctor report — ${esc(name)}</h2>
 <div class="printarea"><pre class="growthreport">${esc(text)}</pre></div>
 <div class="sheetfoot noprint"><button type="button" class="primary" id="growthPrint">🖨️ Print</button>
 <button type="button" class="ghost" id="growthShare">↗ Share</button>
 <button type="button" class="ghost" id="growthDownload">⬇ Download</button>
 <button type="button" class="ghost" id="growthReportClose">Close</button></div></div>`;
 sheet.hidden=false;document.body.classList.add('sheetopen');
 const close=()=>{sheet.hidden=true;document.body.classList.remove('sheetopen')};
 document.getElementById('growthReportClose').onclick=close;
 document.getElementById('growthPrint').onclick=()=>{toast('Opening print…');setTimeout(()=>window.print(),350)};
 document.getElementById('growthShare').onclick=async()=>{
  if(navigator.share){try{await navigator.share({title:'Child Growth Report — '+name,text});toast('Shared ✓');return}
   catch(e){if(e&&e.name==='AbortError')return}}
  if(await copyText(text))toast('Report copied — paste to share ✓');else toast('Copy failed')};
 document.getElementById('growthDownload').onclick=()=>{
  const blob=new Blob([text],{type:'text/plain;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download='growth-report-'+name.replace(/[^a-z0-9]+/gi,'-')+'.txt';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);toast('Report downloaded ✓')}}
function bindGrowth(){const go=()=>{screen='growth';render();scrollTo(0,0)};
 const hc=document.getElementById('growthHomeCard');if(hc)hc.onclick=()=>growthChildren().length?go():(screen='family',render(),scrollTo(0,0));
 const mc=document.getElementById('growthMedicalCard');if(mc)mc.onclick=go;
 const back=document.getElementById('growthBack');if(back)back.onclick=()=>{screen='medical';render();scrollTo(0,0)};
 document.querySelectorAll('[data-growth-child]').forEach(b=>b.onclick=()=>{
  growthSettings().child=b.dataset.growthChild;saveLocal();render()});
 document.querySelectorAll('[data-growth-view]').forEach(b=>b.onclick=()=>{growthView=b.dataset.growthView;render()});
 document.querySelectorAll('[data-growth-metric]').forEach(b=>b.onclick=()=>{growthMetric=b.dataset.growthMetric;render()});
 const add=document.getElementById('growthAddBtn');
 if(add)add.onclick=()=>openAdd('growth',null,growthChild());
 const ac=document.getElementById('growthAddChild');
 if(ac)ac.onclick=()=>openAdd('people');
 const rep=document.getElementById('growthReportBtn');if(rep)rep.onclick=openGrowthReport;
 const setup=kind=>{const name=growthChild();if(!name)return;
  const n=growthSetupChecklist(kind,name);save();growthView=kind;render();
  toast(n?n+' checklist item(s) added ✓':'Checklist already complete ✓')};
 const sc=document.getElementById('growthSetupCheck');
 if(sc)sc.onclick=()=>setup(growthView==='milestones'?'milestones':'vaccines');
 const sv=document.getElementById('growthSetupVaccines');
 if(sv)sv.onclick=()=>setup('vaccines');
 document.querySelectorAll('[data-growth-toggle]').forEach(b=>b.onclick=()=>{
  const[kind,id]=b.dataset.growthToggle.split(':');
  const x=(db[kind]||[]).find(y=>y.id===id);if(!x)return;
  x.done=!x.done;x.doneDate=x.done?localToday():'';x.updatedAt=Date.now();
  save();render();toast(x.done?'Done ✓ '+x.name:'Marked not done')})}


// v47 Photos & Memories: Option C Masonry Collage thumbnails everywhere.
// Originals stay in Google Drive (Family One / Memories); app/Firebase keep
// only the Drive link + metadata + a small cached thumbnail. App delete
// NEVER deletes the Drive original. No sample memories are seeded.
let memMode='timeline',memPerson='All',memAlbum='All',memYear='All',memQ='',memCurrentIds=[];
const MEM_ALBUMS=['Family','Birthdays','Trips','Festivals & Temple','School & Park','Baby Growth','Events','Other'];
const memVisible=m=>!!m&&permRecordVisible('memories',m);
const memAll=()=>[...(db.memories||[])].filter(memVisible)
 .sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||(+b.createdAt||0)-(+a.createdAt||0));
const memCaption=m=>String(m.caption||m.name||'Memory');
const memPeople=m=>Array.isArray(m.people)?m.people.filter(Boolean):(m.people?[m.people]:[]);
const memTags=m=>Array.isArray(m.tags)?m.tags.filter(Boolean):[];
function memThumbSrc(m,big){
 if(m.thumb&&/^data:image\//.test(m.thumb))return m.thumb;
 const id=docDriveId(m);
 if(id)return 'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w'+(big?1200:600);
 const l=docLink(m);return /\.(jpe?g|png|gif|webp)(\?|$)/i.test(l)?l:''}
const MEM_HEIGHTS=[190,130,230,150,260,140,200,120,240,160];
function memTileHtml(m,i){
 const src=memThumbSrc(m),ratio=(+m.thumbW>0&&+m.thumbH>0)?Math.min(1.7,Math.max(.55,m.thumbH/m.thumbW)):0;
 const h=ratio?Math.round(165*ratio):MEM_HEIGHTS[i%MEM_HEIGHTS.length];
 return `<button type="button" class="memtile${m.featured?' featured':''}" data-mem-open="${esc(m.id)}" aria-label="${esc(memCaption(m))}">
  ${src?`<img src="${esc(src)}" alt="${esc(memCaption(m))}" loading="lazy" style="height:${h}px" onerror="this.outerHTML='<span class=&quot;memnoimg&quot; style=&quot;height:${h}px&quot;>📸</span>'">`
       :`<span class="memnoimg" style="height:${h}px">📸</span>`}
  ${m.featured?'<span class="memstar">⭐</span>':''}${isTakeoutMemory(m)?'<span class="memsource">TAKEOUT</span>':''}
  <span class="memcap"><b>${esc(memCaption(m))}</b><small>${esc([m.date?fmtDate(m.date):'',m.place||''].filter(Boolean).join(' · '))}</small></span></button>`}
function memOnThisDay(){
 const today=localToday(),md=today.slice(5),yr=+today.slice(0,4);
 return memAll().filter(m=>m.onThisDay!==false&&String(m.date||'').slice(5)===md&&+String(m.date).slice(0,4)<yr)}
function memoriesHomeCardHtml(){
 const list=memAll(),otd=memOnThisDay();
 const albums=new Set(list.map(m=>m.album).filter(Boolean)).size;
 memCurrentIds=list.map(m=>m.id);
 return `<div class="healthcard memhomecard" id="memHomeCard">
  <button type="button" class="memhomehead" data-go="memories"><span><b>📸 Photos &amp; Memories</b>
  <small class="healthsub">${list.length?list.length+' photo'+(list.length>1?'s':'')+' · '+albums+' album'+(albums===1?'':'s'):'No memories yet — tap to add your first photo'}</small></span><em>Open ›</em></button>
  ${list.length?`<div class="memmasonry memhome">${list.slice(0,6).map((m,i)=>memTileHtml(m,i)).join('')}</div>`:''}
  ${otd.length?`<button type="button" class="memotd" data-mem-open="${esc(otd[0].id)}">🕰️ <b>On this day</b> · ${esc(memCaption(otd[0]))} — ${+localToday().slice(0,4)-+String(otd[0].date).slice(0,4)} year(s) ago${otd.length>1?' · '+otd.length+' photos':''} ›</button>`:''}
 </div>`}
function memFiltered(){
 const q=memQ.trim().toLowerCase();
 return memAll().filter(m=>{
  if(memPerson!=='All'&&!memPeople(m).some(p=>canonKey(p)===canonKey(memPerson)))return false;
  if(memAlbum!=='All'&&(m.album||'Family')!==memAlbum)return false;
  if(memYear!=='All'&&String(m.date||'').slice(0,4)!==memYear)return false;
  if(q&&!searchText(memCaption(m),m.place,m.album,memPeople(m),memTags(m),m.date,m.note).includes(q))return false;
  return true})}

// ---- v51 Google Photos Takeout sync (Muse-assisted, honest PWA limits) ----
// Browser drive.file cannot unzip/read the 820.86 GB Takeout ZIPs. Saving a
// selection creates a pending request (backed up + Family-Synced in settings).
// Muse extracts ONLY selected copies to Drive Family One/Memories plus an
// optional takeout-manifest.json; Import below pulls prepared copies in with
// Drive-file-ID + manifest duplicate guard. Originals are never moved/deleted.
const TAKEOUT_TOTALS={files:383,size:'820.86 GB',items:'about 14,008'};
let takeoutView='card',takeoutMode='latest',takeoutError='';
function takeoutSettings(){if(!db.settings.takeoutSync||typeof db.settings.takeoutSync!=='object')db.settings.takeoutSync={requests:[]};
 if(!Array.isArray(db.settings.takeoutSync.requests))db.settings.takeoutSync.requests=[];return db.settings.takeoutSync}
const takeoutRequests=()=>[...takeoutSettings().requests].sort((a,b)=>(+b.createdAt||0)-(+a.createdAt||0));
const takeoutActive=()=>takeoutRequests().find(r=>['pending','preparing','paused','ready'].includes(r.status))||null;
const isTakeoutMemory=m=>!!m&&(m.source==='takeout'||m.takeout===true||!!m.takeoutId);
const takeoutCopiedCount=()=>memAll().filter(isTakeoutMemory).length;
function takeoutLabel(r){return r.mode==='latest'?'Latest 100 photos':r.mode==='year'?('Year '+r.year):('Album: '+r.album)}
function takeoutStatusText(r){return{pending:'⏳ Pending — Muse will prepare selected copies',preparing:'🛠️ Muse is preparing copies in Drive Memories',paused:'⏸️ Paused — resume anytime',ready:'✅ Copies ready in Drive — tap Import prepared copies',completed:'✅ Completed',cancelled:'Cancelled'}[r.status]||r.status}
function takeoutCardHtml(){
 const req=takeoutActive(),last=takeoutRequests()[0],copied=takeoutCopiedCount();
 const canManage=permIsMasterViewer();
 let inner='';
 if(takeoutView==='choose'&&canManage){
  inner=`<div class="takeoutchoices" role="radiogroup" aria-label="Choose Takeout batch">
   ${[['latest','🆕 Latest 100 photos','Recommended first batch'],['year','📅 One year','Copied in batches of 100'],['album','📁 One album','Copied in batches of 100']].map(x=>
   `<button type="button" class="takeoutchoice ${takeoutMode===x[0]?'on':''}" data-takeout-mode="${x[0]}" aria-pressed="${takeoutMode===x[0]}"><b>${x[1]}</b><small>${x[2]}</small></button>`).join('')}</div>
   ${takeoutMode==='year'?`<label>Year</label><input id="takeoutYear" inputmode="numeric" maxlength="4" placeholder="e.g. 2026" value="">`:''}
   ${takeoutMode==='album'?`<label>Album name (exact Google Photos album)</label><input id="takeoutAlbum" maxlength="80" placeholder="e.g. Harini Birthday">`:''}
   <label class="takeoutcheck"><input type="checkbox" id="takeoutVideos"> Include videos <small>(off by default — videos use much more space)</small></label>
   <label>Visible to</label><select id="takeoutVisibility"><option value="family">👨‍👩‍👧‍👦 Whole family</option><option value="only">🔒 Only me (Master)</option></select>
   ${takeoutError?`<p class="takeouterror" role="alert">${esc(takeoutError)}</p>`:''}
   <p class="hint">⚠️ Full Takeout is ${TAKEOUT_TOTALS.size}. Only this selection is copied, in batches of 100. Originals stay in Takeout; nothing is deleted.</p>
   <button type="button" class="primary" id="takeoutSave">Save sync request</button>
   <button type="button" class="ghost" id="takeoutBack">‹ Back</button>`;
 }else if(req){
  const c=req.counts||{};
  inner=`<p><b>${esc(takeoutLabel(req))}</b>${req.includeVideos?' · videos included':' · photos only'} · batch 100</p>
   <p class="takeoutstatus">${esc(takeoutStatusText(req))}</p>
   <div class="takeoutcounts"><span>Copied<b>${+c.copied||0}</b></span><span>Duplicates skipped<b>${+c.skipped||0}</b></span><span>Failed / retry<b>${+c.failed||0}</b></span></div>
   ${req.currentFile?`<p class="hint">Current: ${esc(req.currentFile)}</p>`:''}
   <p class="hint">This web app cannot unzip Takeout ZIPs directly. Muse extracts selected copies to <b>Drive → Family One → Memories</b>; then Import brings them here. Counts update only from prepared/imported copies — never guessed.</p>
   ${canManage&&req.status!=='paused'?`<button type="button" class="ghost" id="takeoutPause">⏸️ Pause request</button>`:''}
   ${canManage&&req.status==='paused'?`<button type="button" class="primary" id="takeoutResume">▶️ Resume request</button>`:''}
   <button type="button" class="primary" id="takeoutImport">⬇️ Import prepared copies from Drive Memories</button>
   ${canManage?`<button type="button" class="ghost" id="takeoutCancel">Cancel request</button>`:''}`;
 }else{
  inner=`<p><b>${TAKEOUT_TOTALS.files} files · ${TAKEOUT_TOTALS.size} · ${TAKEOUT_TOTALS.items} items</b> in Drive Takeout.</p>
   <p class="hint">${copied?copied+' Takeout photo(s) already in Memories.':'No Takeout photos copied yet.'} ${last&&last.status==='completed'?'Last request completed: '+esc(takeoutLabel(last))+'.':''}</p>
   <p class="hint">Originals stay in Takeout. Selected copies go to Drive → Family One → Memories. Duplicate guard on. Only Master can delete; member permissions apply.</p>
   ${canManage?`<button type="button" class="primary" id="takeoutStart">☁️ Sync from Takeout</button>`
    :`<p class="hint">🔒 Only Master can start a Takeout sync. Shared copies will appear here.</p>`}
   <button type="button" class="ghost" id="takeoutImport">⬇️ Import prepared copies from Drive Memories</button>`;
 }
 return `<div class="settingsbox takeoutbox" id="takeoutBox"><h3>☁️ Google Photos Takeout</h3>${inner}</div>`}
function takeoutSaveRequest(){
 if(!permIsMasterViewer()){toast('🔒 Only Master can start Takeout sync');return}
 const year=(document.getElementById('takeoutYear')?.value||'').trim();
 const album=(document.getElementById('takeoutAlbum')?.value||'').trim();
 if(takeoutMode==='year'&&!/^(19|20)\d{2}$/.test(year)){takeoutError='Enter a valid 4-digit year, e.g. 2026.';render();return}
 if(takeoutMode==='album'&&album.length<2){takeoutError='Enter the exact album name.';render();return}
 takeoutError='';
 const req={id:'takeout-'+uid(),mode:takeoutMode,year:takeoutMode==='year'?year:'',album:takeoutMode==='album'?album:'',
  limit:takeoutMode==='latest'?100:0,batchSize:100,includeVideos:!!document.getElementById('takeoutVideos')?.checked,
  visibility:document.getElementById('takeoutVisibility')?.value==='only'?'only':'family',
  status:'pending',counts:{copied:0,skipped:0,failed:0},currentFile:'',createdAt:Date.now(),updatedAt:Date.now(),createdBy:permMasterName()};
 takeoutSettings().requests.unshift(req);takeoutView='card';save();render();
 toast('Takeout request saved ✓ Tell Muse: prepare '+takeoutLabel(req))}
function takeoutUpdateRequest(patch){const r=takeoutActive();if(!r||!permIsMasterViewer())return;
 Object.assign(r,patch,{updatedAt:Date.now()});save();render()}
function bindTakeout(){
 const start=document.getElementById('takeoutStart');
 if(start)start.onclick=()=>{takeoutView='choose';takeoutError='';render()};
 document.querySelectorAll('[data-takeout-mode]').forEach(b=>b.onclick=()=>{takeoutMode=b.dataset.takeoutMode;takeoutError='';render()});
 const back=document.getElementById('takeoutBack');if(back)back.onclick=()=>{takeoutView='card';takeoutError='';render()};
 const saveBtn=document.getElementById('takeoutSave');if(saveBtn)saveBtn.onclick=takeoutSaveRequest;
 const pause=document.getElementById('takeoutPause');if(pause)pause.onclick=()=>{takeoutUpdateRequest({status:'paused'});toast('Takeout request paused ⏸️')};
 const resume=document.getElementById('takeoutResume');if(resume)resume.onclick=()=>{takeoutUpdateRequest({status:'pending'});toast('Takeout request resumed ▶️ Tell Muse to continue')};
 const cancel=document.getElementById('takeoutCancel');
 if(cancel)cancel.onclick=()=>{if(confirm('Cancel this Takeout request? Copied photos and Takeout originals stay safe.')){
  takeoutUpdateRequest({status:'cancelled'});toast('Takeout request cancelled')}};
 const imp=document.getElementById('takeoutImport');if(imp)imp.onclick=()=>memImportFromDrive(imp);
}

function memoriesScreenHtml(){
 const list=memAll(),filtered=memFiltered();
 memCurrentIds=filtered.map(m=>m.id);
 const people=[...new Set([...(db.people||[]).map(p=>p.name),...list.flatMap(memPeople)].filter(Boolean))];
 const albums=[...new Set([...MEM_ALBUMS,...list.map(m=>m.album).filter(Boolean)])];
 const years=[...new Set(list.map(m=>String(m.date||'').slice(0,4)).filter(y=>/^\d{4}$/.test(y)))].sort().reverse();
 const chip=(attr,val,label,on)=>`<button type="button" class="chip ${on?'on':''}" ${attr}="${esc(val)}">${esc(label)}</button>`;
 let body='';
 if(!list.length){
  body=`<div class="memempty"><span>📸</span><b>No memories yet</b>
   <p>Your family photos, organised by album, person, event and year — with an “On this day” reminder.</p>
   <button type="button" class="primary" data-add="memories">+ Add first memory</button>
   <button type="button" class="ghost" id="memImportDrive">⬇️ Import from Drive folder</button></div>
   <div class="settingsbox"><h3>🔒 How your photos are kept</h3>
   <p>Original photos stay in <b>your Google Drive → Family One → Memories</b>. The app keeps only the Drive link, caption, date, people, tags, album and a small thumbnail for fast opening. Photos are never stored in Firebase.</p>
   <p>Only invited family members can view shared memories. Only the master admin can delete. Deleting in the app <b>never</b> deletes the Drive original.</p></div>`;
 }else if(memMode==='albums'){
  const byAlbum={};list.forEach(m=>{const a=m.album||'Family';(byAlbum[a]=byAlbum[a]||[]).push(m)});
  body=`<div class="memalbums">${Object.entries(byAlbum).sort((a,b)=>b[1].length-a[1].length).map(([a,ms])=>{
   const src=memThumbSrc(ms[0]);
   return `<button type="button" class="memalbum" data-mem-album="${esc(a)}">
    ${src?`<img src="${esc(src)}" alt="${esc(a)}" loading="lazy" onerror="this.outerHTML='<span class=&quot;memnoimg&quot;>📁</span>'">`:'<span class="memnoimg">📁</span>'}
    <span class="memcap"><b>${esc(a)}</b><small>${ms.length} photo${ms.length>1?'s':''}</small></span></button>`}).join('')}</div>`;
 }else{
  if(!filtered.length)body=`<div class="row empty">No memory matches — try another search or filter.</div>`;
  else{const groups={};filtered.forEach(m=>{const k=String(m.date||'').slice(0,7)||'no-date';(groups[k]=groups[k]||[]).push(m)});
   body=Object.keys(groups).sort().reverse().map(k=>{
    const label=k==='no-date'?'No date':new Date(k+'-15T00:00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
    return `<h3>${esc(label)}</h3><div class="memmasonry">${groups[k].map((m,i)=>memTileHtml(m,i)).join('')}</div>`}).join('')}}
 const otd=memOnThisDay();
 return `${takeoutCardHtml()}<button class="primary" data-add="memories">+ Add memory</button>
 ${otd.length&&list.length?`<button type="button" class="memotd" data-mem-open="${esc(otd[0].id)}">🕰️ <b>On this day</b> · ${esc(memCaption(otd[0]))} — ${+localToday().slice(0,4)-+String(otd[0].date).slice(0,4)} year(s) ago${otd.length>1?' · '+otd.length+' photos':''} ›</button>`:''}
 ${list.length?`<input id="memSearch" type="search" placeholder="🔍 Search memories — caption, place, person, tag…" aria-label="Search memories" value="${esc(memQ)}">
 <div class="chips wrapchips">${[['timeline','🕰️ Timeline'],['albums','📁 Albums'],['people','👨‍👩‍👧 People'],['events','🎉 Events'],['years','📅 Years']].map(x=>chip('data-mem-mode',x[0],x[1],memMode===x[0])).join('')}</div>
 ${memMode==='people'?`<div class="chips wrapchips">${chip('data-mem-person','All','Everyone',memPerson==='All')}${people.map(p=>chip('data-mem-person',p,p,memPerson===p)).join('')}</div>`:''}
 ${memMode==='events'?`<div class="chips wrapchips">${chip('data-mem-album','All','All events',memAlbum==='All')}${albums.map(a=>chip('data-mem-album',a,a,memAlbum===a)).join('')}</div>`:''}
 ${memMode==='years'?`<div class="chips wrapchips">${chip('data-mem-year','All','All years',memYear==='All')}${years.map(y=>chip('data-mem-year',y,y,memYear===y)).join('')}</div>`:''}
 ${(memPerson!=='All'||memAlbum!=='All'||memYear!=='All'||memQ)?`<p class="hint">${filtered.length} of ${list.length} memories <button type="button" class="smallbtn" id="memClearFilters">Clear filters</button></p>`:''}`:''}
 ${body}
 ${list.length?`<p class="hint">🔒 Originals in your Google Drive → Family One → Memories. App keeps link + thumbnail only. Only master can delete; app delete never deletes the Drive photo.</p>`:''}`}
function openMemory(id){
 const ids=memCurrentIds.length?memCurrentIds:memAll().map(m=>m.id);
 let idx=Math.max(0,ids.indexOf(id));
 const sheet=document.getElementById('sheet');
 const close=()=>{sheet.hidden=true;document.body.classList.remove('sheetopen')};
 const show=()=>{
  const m=(db.memories||[]).find(x=>x.id===ids[idx]);
  if(!m){close();render();return}
  const src=memThumbSrc(m,true),link=docLink(m);
  sheet.innerHTML=`<div class="panel memdetail"><h2>📸 ${esc(memCaption(m))}</h2>
  <div class="memstage" id="memStage">${src?`<img src="${esc(src)}" alt="${esc(memCaption(m))}" onerror="this.outerHTML='<span class=&quot;memnoimg big&quot;>📸</span>'">`:'<span class="memnoimg big">📸</span>'}
   ${m.featured?'<span class="memstar">⭐ Featured</span>':''}${isTakeoutMemory(m)?'<span class="memsource">TAKEOUT</span>':''}</div>
  <div class="memnav"><button type="button" class="ghost" id="memPrev" ${idx<=0?'disabled':''}>‹ Prev</button>
   <span>${idx+1} of ${ids.length}</span>
   <button type="button" class="ghost" id="memNext" ${idx>=ids.length-1?'disabled':''}>Next ›</button></div>
  <p class="memmeta">${esc([m.date?fmtDate(m.date):'',m.place?'📍 '+m.place:''].filter(Boolean).join(' · '))}</p>
  ${memPeople(m).length?`<p class="memmeta">👨‍👩‍👧 ${memPeople(m).map(esc).join(' · ')}</p>`:''}
  <p class="memmeta">📁 ${esc(m.album||'Family')}${memTags(m).length?' · '+memTags(m).map(t=>'#'+esc(t)).join(' '):''}</p>
  ${m.note?`<p>${esc(m.note)}</p>`:''}
  <div class="settingsbox"><p>☁️ Stored in: <b>Your Google Drive → Family One → Memories</b>${m.driveFileId?' ✓':link?' (link saved)':' (thumbnail only — add a Drive link or re-upload)'}</p>
  <p>👀 Visible to: <b>${m.shared===false?'Only you (private)':'Family members you invited'}</b></p></div>
  <div class="docactions memactions">
   <button type="button" class="docbtn" id="memShare">↗ Share</button>
   <button type="button" class="docbtn" id="memDownload">⬇ Download</button>
   <button type="button" class="docbtn" id="memPrint">🖨️ Print</button>
   <button type="button" class="docbtn" id="memFeature">${m.featured?'☆ Unfeature':'⭐ Feature'}</button>
   <button type="button" class="docbtn" id="memEdit">✏️ Edit</button>
   ${canDelete()?'<button type="button" class="docbtn danger" id="memDelete">🗑️ Delete</button>':'<span class="docbtn">🔒 Master only delete</span>'}
  </div>
  <div class="sheetfoot"><button type="button" class="ghost" id="memClose">Close</button></div></div>`;
  sheet.hidden=false;document.body.classList.add('sheetopen');
  document.getElementById('memClose').onclick=close;
  const prev=document.getElementById('memPrev'),next=document.getElementById('memNext');
  if(prev)prev.onclick=()=>{if(idx>0){idx--;show()}};
  if(next)next.onclick=()=>{if(idx<ids.length-1){idx++;show()}};
  let tx=null;const stage=document.getElementById('memStage');
  stage.addEventListener('touchstart',e=>{tx=e.touches[0].clientX},{passive:true});
  stage.addEventListener('touchend',e=>{if(tx===null)return;const dx=e.changedTouches[0].clientX-tx;tx=null;
   if(dx<-40&&idx<ids.length-1){idx++;show()}else if(dx>40&&idx>0){idx--;show()}},{passive:true});
  document.getElementById('memShare').onclick=()=>shareDoc({...m,name:memCaption(m)});
  document.getElementById('memDownload').onclick=()=>downloadDoc(m);
  document.getElementById('memPrint').onclick=()=>openPrintDoc({...m,name:memCaption(m)});
  document.getElementById('memFeature').onclick=()=>{m.featured=!m.featured;m.updatedAt=Date.now();save();show();toast(m.featured?'Featured ⭐':'Removed from featured')};
  document.getElementById('memEdit').onclick=()=>openAdd('memories',m.id);
  const del=document.getElementById('memDelete');
  if(del)del.onclick=()=>{if(!guardDelete())return;
   if(confirm('Delete this memory from the app? The original photo stays in your Google Drive — it will NOT be deleted. It will stay in Trash for 30 days.')){
    db.memories=db.memories.filter(x=>x.id!==m.id);
    const tr={id:uid(),kind:'memories',item:m,deletedAt:Date.now()};db.trash.unshift(tr);
    save();close();render();showUndo(tr)}}};
 show()}
async function memImportFromDrive(btn){
 const label=btn?btn.textContent:'';
 try{
  if(btn){btn.disabled=true;btn.textContent='Opening Google sign-in…'}
  await ensureTokenFromTap();
  if(btn)btn.textContent='Looking in Drive Memories folder…';
  const parent=await ensureFamilyDriveFolder();
  let folder=await findDriveFolder('Memories',parent.id).catch(()=>null);
  if(!folder){toast('No Memories folder in Drive yet — add a memory first, it will be created');return}
  db.settings.builtinFolders=db.settings.builtinFolders||{};
  db.settings.builtinFolders.memories={driveFolderId:folder.id,
   driveFolderLink:folder.webViewLink||('https://drive.google.com/drive/folders/'+folder.id)};
  const children=await listDriveChildren(folder.id);
  // Optional Muse manifest: takeout-manifest.json in Memories with
  // {requestId,items:[{fileName,driveFileId,takeoutId,caption,date,place,people,album,tags,visibility}]}
  let manifest=null;
  const mf=children.find(c=>String(c.name||'').toLowerCase()==='takeout-manifest.json');
  if(mf){try{const r=await driveFetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(mf.id)+'?alt=media');
   if(r.ok)manifest=await r.json()}catch{}}
  const metaById={},metaByName={};
  for(const it of (manifest&&Array.isArray(manifest.items)?manifest.items:[])){
   if(it.driveFileId)metaById[String(it.driveFileId)]=it;
   if(it.fileName)metaByName[String(it.fileName).toLowerCase()]=it}
  const req=takeoutActive();
  const have=new Set((db.memories||[]).map(m=>String(m.driveFileId||'')));
  const haveTakeout=new Set((db.memories||[]).map(m=>String(m.takeoutId||'')).filter(Boolean));
  const haveNameSize=new Set((db.memories||[]).map(m=>String(m.fileName||'').toLowerCase()+'|'+(+m.size||0)));
  let added=0,skipped=0,failed=0;
  for(const c of children){
   if(!c.id||String(c.name||'').toLowerCase()==='takeout-manifest.json')continue;
   const isImg=c.mimeType&&/^image\//.test(c.mimeType),isVid=c.mimeType&&/^video\//.test(c.mimeType);
   if(!isImg&&!(isVid&&(req&&req.includeVideos)))continue;
   const meta=metaById[String(c.id)]||metaByName[String(c.name||'').toLowerCase()]||null;
   if(have.has(String(c.id))||(meta&&meta.takeoutId&&haveTakeout.has(String(meta.takeoutId)))||
      haveNameSize.has(String(c.name||'').toLowerCase()+'|'+(+c.size||0))){skipped++;continue}
   try{
    const link=c.webViewLink||('https://drive.google.com/file/d/'+c.id+'/view');
    const only=(meta&&meta.visibility==='only')||(req&&req.visibility==='only'&&meta);
    db.memories.unshift({id:uid(),name:(meta&&meta.caption)||driveRecordBaseName(c.name),
     caption:(meta&&meta.caption)||driveRecordBaseName(c.name),
     date:(meta&&meta.date)||String(c.createdTime||c.modifiedTime||'').slice(0,10)||localToday(),
     place:(meta&&meta.place)||'',people:(meta&&Array.isArray(meta.people))?meta.people:[],
     album:(meta&&meta.album)||(req&&req.mode==='album'?req.album:'Family'),
     tags:(meta&&Array.isArray(meta.tags))?meta.tags:['takeout'],
     shared:!only,...(only?{_vis:{mode:'only',members:[]}}:{}),
     onThisDay:true,featured:false,link,driveLink:link,driveFileId:c.id,driveFolderId:folder.id,
     fileName:c.name||'',mimeType:c.mimeType||'',size:+c.size||0,
     source:meta?'takeout':'drive-import',takeout:!!meta,takeoutId:(meta&&meta.takeoutId)||'',
     takeoutRequestId:(meta&&meta.requestId)||(manifest&&manifest.requestId)||(req&&req.id)||'',
     createdAt:Date.now()});
    have.add(String(c.id));added++;
   }catch{failed++}}
  if(req&&permIsMasterViewer()){
   req.counts={copied:(+req.counts?.copied||0)+added,skipped:(+req.counts?.skipped||0)+skipped,
    failed:(+req.counts?.failed||0)+failed};
   if(added&&req.status!=='paused')req.status='ready';
   req.updatedAt=Date.now()}
  save();render();
  toast(added?('Imported '+added+' prepared cop'+(added>1?'ies':'y')+' ✓'+(skipped?' · '+skipped+' duplicate(s) skipped':''))
   :(skipped?'No new copies — '+skipped+' duplicate(s) skipped':'No prepared copies in Drive Memories yet'));
 }catch(e){
  const msg=String(e&&e.message||e).includes('gis_just_loaded')
   ?'Google sign-in is ready now. Tap Import again.':friendlyDriveError(e);
  toast(msg);
 }finally{if(btn){btn.disabled=false;btn.textContent=label}}}
function bindMemories(){
 document.querySelectorAll('[data-mem-open]').forEach(b=>b.onclick=()=>openMemory(b.dataset.memOpen));
 document.querySelectorAll('[data-mem-mode]').forEach(b=>b.onclick=()=>{memMode=b.dataset.memMode;render()});
 document.querySelectorAll('[data-mem-person]').forEach(b=>b.onclick=()=>{memPerson=b.dataset.memPerson;memMode='timeline';render()});
 document.querySelectorAll('[data-mem-album]').forEach(b=>b.onclick=()=>{memAlbum=b.dataset.memAlbum;memMode='timeline';render()});
 document.querySelectorAll('[data-mem-year]').forEach(b=>b.onclick=()=>{memYear=b.dataset.memYear;memMode='timeline';render()});
 const ms=document.getElementById('memSearch');
 if(ms)ms.oninput=()=>{memQ=ms.value;const pos=ms.selectionStart;render();
  const n=document.getElementById('memSearch');if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch{}}};
 const cf=document.getElementById('memClearFilters');
 if(cf)cf.onclick=()=>{memPerson='All';memAlbum='All';memYear='All';memQ='';render()};
 const imp=document.getElementById('memImportDrive');
 if(imp)imp.onclick=()=>memImportFromDrive(imp);
 bindTakeout()}
async function memMakeThumb(file){
 try{
  const bmp=await createImageBitmap(file).catch(()=>null);
  let w,h,draw;
  if(bmp){w=bmp.width;h=bmp.height;draw=(ctx,dw,dh)=>ctx.drawImage(bmp,0,0,dw,dh)}
  else{const url=URL.createObjectURL(file);
   const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});
   w=img.naturalWidth;h=img.naturalHeight;draw=(ctx,dw,dh)=>ctx.drawImage(img,0,0,dw,dh);
   setTimeout(()=>URL.revokeObjectURL(url),4000)}
  if(!w||!h)return{thumb:'',thumbW:0,thumbH:0};
  let max=480,q=.72,out='';
  for(let t=0;t<4;t++){
   const scale=Math.min(1,max/Math.max(w,h));
   const dw=Math.max(1,Math.round(w*scale)),dh=Math.max(1,Math.round(h*scale));
   const cv=document.createElement('canvas');cv.width=dw;cv.height=dh;
   draw(cv.getContext('2d'),dw,dh);
   out=cv.toDataURL('image/jpeg',q);
   if(out.length<=90000)return{thumb:out,thumbW:w,thumbH:h};
   max=Math.round(max*.7);q=Math.max(.45,q-.12)}
  return{thumb:out.length<=140000?out:'',thumbW:w,thumbH:h};
 }catch(e){return{thumb:'',thumbW:0,thumbH:0}}}
window.FamilyOneMemories={memAll,memFiltered,memOnThisDay,memThumbSrc,openMemory,memImportFromDrive,takeoutRequests,takeoutActive,isTakeoutMemory};

const screens=[['home','🏠','Home'],['money','💰','Money'],['family','👨‍👩‍👧','Family'],['docs','📁','Documents'],['reminders','🔔','Reminders'],['medical','🏥','Medical'],['health','❤️','Health Sync'],['growth','📈','Child Growth'],['memories','📸','Photos & Memories'],['school','🎒','School'],['settings','⚙️','Settings'],['permissions','🔐','Member Permissions'],['member','👤','Family member'],['trash','🗑️','Trash']];
const totals=(list=visList('money'))=>{let i=0,e=0;list.forEach(m=>m.type==='income'?i+=+m.amount:e+=+m.amount);return{i,e,b:i-e}};
const monthTotals=()=>{const ym=localToday().slice(0,7);return totals(visList('money').filter(m=>String(m.date||'').slice(0,7)===ym))};
// v42 Design C: selected month for Money card (default current month, local/IST on phone)
const selMonth=()=>/^(\d{4})-(\d{2})$/.test(moneyMonth||'')?moneyMonth:localToday().slice(0,7);
const shiftMonth=(ym,n)=>{const[y,m]=ym.split('-').map(Number);const d=new Date(y,m-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const monthLabel=ym=>new Date(ym+'-15T00:00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
const monthTotalsFor=ym=>totals(visList('money').filter(m=>String(m.date||'').slice(0,7)===ym));
const actBtns=(kind,id)=>`<span class="rowactions"><button type="button" class="smallbtn acticon" data-edit-kind="${kind}" data-edit-id="${esc(id)}" aria-label="Edit" title="Edit">✏️</button>${canDelete()?`<button type="button" class="smallbtn acticon danger" data-del-kind="${kind}" data-del-id="${esc(id)}" aria-label="Delete" title="Delete">🗑️</button>`:''}</span>`;
let toastTimer=null;function toast(t){const el=document.getElementById('toast');el.textContent=t;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,2600)}
function rows(list,fn,empty){return list.length?list.map(fn).join(''):`<div class="row empty">${empty||'Nothing yet — tap Add above'}</div>`}
function permNavHtml(){return `<button data-go="home" class="${screen==='home'?'on':''}">🏠<span>Home</span></button>
   ${permCardVisible('money')||permCardVisible('bills')?`<button data-go="money" class="${screen==='money'?'on':''}">💰<span>Money</span></button>`:''}
   <button class="plus" id="quickAdd" aria-label="Add">+</button>
   ${permCardVisible('reminders')?`<button data-go="reminders" class="${screen==='reminders'?'on':''}">🔔<span>Remind</span></button>`:''}
   ${permCardVisible('family')?`<button data-go="family" class="${screen==='family'?'on':''}">👨‍👩‍👧<span>Family</span></button>`:''}`}
function render(){
 document.getElementById('subtitle').textContent=screen==='custom'?(sectionById(selectedSectionId)?.name||'Section'):(screens.find(s=>s[0]===screen)||['','','Home'])[2];
 const t=totals(),app=document.getElementById('app');let h='';
 const permScreenCard={money:null,family:'family',docs:'docs',reminders:'reminders',medical:'medical',
  health:'health',growth:'growth',memories:'memories',school:'school'}[screen];
 const permLocked=(screen==='money'&&!permCardVisible('money')&&!permCardVisible('bills'))||
  (screen==='custom'&&!permCardVisible('custom:'+selectedSectionId))||
  (screen==='member'&&!permCardVisible('family'))||
  (screen==='trash'&&!permIsMasterViewer())||
  (permScreenCard&&!permCardVisible(permScreenCard));
 if(permLocked){app.innerHTML=permPreviewBannerHtml()+
  `<div class="memempty"><span>🔒</span><b>This card is hidden</b>
   <p>Master has hidden this card for ${esc(permViewerName())}. Its records, search and alerts are not shown.</p>
   <button type="button" class="primary" data-go="home">‹ Back to Home</button></div>`;
  document.getElementById('nav').innerHTML=permNavHtml();
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{screen=b.dataset.go;render();scrollTo(0,0)});
  bindPermissions();bindReminderSlides();return}
 if(screen==='home'){
  const emi=visList('money').filter(m=>m.emi),emiTotal=emi.reduce((a,m)=>a+ +m.amount,0);
  const expiring=visList('docs').map(d=>({d,e:expiryInfo(d)})).filter(x=>x.e&&x.e.n<=30).sort((a,b)=>a.e.n-b.e.n);
  const due7=billsDue7(),due7Total=due7.reduce((a,b)=>a+ +b.amount,0),bk=backupHomeText();
  const visits=visList('medical').map(m=>({m,v:nextVisitInfo(m)})).filter(x=>x.v&&x.v.n<=7).sort((a,b)=>a.v.n-b.v.n);
  const sAlerts=schoolAlerts(),hwT=hwToday();
  const remSlides=homeSlides(),nextRem=upcomingReminders()[0]?.r;
  const card=(go,icon,title,line1,line2)=>(go!=='settings'&&!permCardVisible(go))?'':`<button class="card" data-go="${go}"><span class="cardicon">${icon}</span><b>${title}</b><small>${line1}</small><small>${line2}</small><em>Open ›</em></button>`;
  const mt=monthTotals();
  const steps=[[!!db.settings.familyName,'Set your family name','settings'],[db.people.length>0,'Add family members','family'],
   [db.docs.length>0,'Add your first document (Aadhaar, PAN…)','docs'],[driveState.connected,'Connect Google Drive backup','settings']];
  const showGuide=permIsMasterViewer()&&!db.settings.onboardDone&&steps.some(x=>!x[0]);
  h=permPreviewBannerHtml()+`<div class="greet"><div class="greettext"><b>Welcome${db.settings.familyName?', '+esc(db.settings.familyName):''}</b><span>Everything for your home, in one place.</span></div>${versionBadgeHtml()}</div>
  ${txnSyncStripHtml()}
  ${showGuide?`<div class="guide"><div class="guidehead"><b>👋 Start here — 4 quick steps</b><button type="button" class="smallbtn" id="guideDone">Hide</button></div>
   ${steps.map(x=>`<button type="button" class="guidestep" data-go="${x[2]}"><span>${x[0]?'✅':'⬜'}</span>${x[1]}<em>›</em></button>`).join('')}</div>`:''}
  <button type="button" class="statusstrip" data-go="settings"><span>${bk[0]}</span><small>${esc(bk[1])}</small></button>
  ${!isStandalone()&&!db.settings.installDismissed?`<div class="guide"><div class="guidehead"><b>📲 Install Family One on your phone</b><button type="button" class="smallbtn" id="installHide">Hide</button></div>
   <p class="hint">${/iPhone|iPad/.test(navigator.userAgent)?'In Safari tap Share ⬆️ → Add to Home Screen → Add. Then open Family One from your home screen like an app.':'Tap the browser menu ⋮ → Install app / Add to Home screen.'}</p>
   ${installPrompt?'<button type="button" class="primary" id="installNow">Install app</button>':''}</div>`:''}
  ${reminderSlidesHtml(remSlides)}
  ${permCardVisible('health')?healthHomeCardHtml():''}
  ${permCardVisible('growth')?growthHomeCardHtml():''}
  ${permCardVisible('memories')?memoriesHomeCardHtml():''}
  <h3 class="allcards">All cards</h3>
  <div class="cards">
  ${card('money','💰','Money',`<span class="${balCls(t.b)}">Balance ${signedFmt(t.b)}</span>`,`This month: <span class="pos">in +${fmt(mt.i)}</span> · <span class="neg">out −${fmt(mt.e)}</span>`)}
  ${card('family','👨‍👩‍👧‍👦','Family',visList('people').length?visList('people').map(x=>esc(x.name)).slice(0,4).join(' · '):'No members yet',visList('people').length?`${visList('people').length} members`:'Tap to add family')}
  ${card('settings','🔄','Family Sync',esc(syncHomeLine()),syncState.familyId?(syncState.role==='master'?'👑 You are master admin':'Member · only master can delete'):'Tap to sign in / join family')}
  ${card('docs','📁','Documents',visList('docs').length?esc(visList('docs')[0].name):'No documents yet',visList('docs').length?`${visList('docs').length} documents saved`:'Tap to add document')}
  ${card('reminders','🔔','Reminders',`${visList('reminders').filter(r=>!r.done).length} pending`,nextRem?esc(nextRem.name):'All done ✓')}
  ${card('medical','🏥','Medical',visList('medical')[0]?esc(medTitle(visList('medical')[0])):'No records yet',((permCardVisible('health')&&visList('health').some(x=>x&&(x.metric==='steps'||x.metric==='weight')))?'Health synced ✓ · ':'')+((permCardVisible('growth')&&visList('growth').length)?'Growth updated ✓ · ':'')+(visList('medical')[0]?esc(medSub(visList('medical')[0])):'Tap to add medical record'))}
  ${card('school','🎒','School',visList('school')[0]?esc(schoolTitle(visList('school')[0])):'No notes yet',hwPending().length?hwPending().length+' homework pending'+(hwT.length?' · '+hwT.length+' today':''):(db.school[0]?esc(schoolSub(db.school[0])):'Tap to add school note'))}
  ${(db.sections||[]).filter(sec=>permCardVisible('custom:'+sec.id)).map(sec=>{const l=visList('custom:'+sec.id);
   return `<button class="card" data-section="${esc(sec.id)}"><span class="cardicon">${esc(sec.icon||'📂')}</span><b>${esc(sec.name)}</b><small>${l.length?esc(l[0].name):'No records yet'}</small><small>${l.length?l.length+' record'+(l.length>1?'s':''):'Tap to add'}${sec.driveFolderId?' · 📁 Drive folder ✓':sec.driveFolderPending?' · 📁 Drive folder pending':''}</small><em>Open ›</em></button>`}).join('')}
  ${permIsMasterViewer()?`<button class="card" data-add-section="1"><span class="cardicon">➕</span><b>New section</b><small>Create your own section</small><small>e.g. Vehicles, Loans, Property…</small><em>Create ›</em></button>`:''}
  ${permCardVisible('bills')?`<button class="card billscard" data-go="money"><span class="cardicon">🧾</span><span class="billtext"><b>Bills &amp; EMI</b><small>${visList('bills').length?visList('bills').length+' bills/EMIs · '+fmt(visList('bills').filter(b=>billRepeat(b)==='monthly').reduce((a,b)=>a+(+b.amount||0),0))+' monthly'+(due7.length?' · '+fmt(due7Total)+' due in 7 days':' · nothing due in 7 days'):(emi.length?emi.length+' EMI entries · '+fmt(emiTotal)+' monthly · tap to set due dates':'No bills yet · Tap to add bill / EMI')}</small></span><em>Pay ›</em></button>`:''}
  </div><p class="footer">Family One v${APP_VERSION} · Data saved on this phone + your Google Drive backup</p>`}
 if(screen==='money'){const ym=selMonth(),mt=monthTotalsFor(ym);
  const mf=[['all','All'],['income','Income'],['expense','Expense'],['emi','EMI']];
  const usedCats=(()=>{const seen=new Set(),out=[];
   for(const c of [...INCOME_CATS,...EXPENSE_CATS,...customMoneyCats('income'),...customMoneyCats('expense'),...visList('money').map(m=>m.category),...visList('bills').map(b=>b.category)])
    {const clean=String(c||'').trim();if(clean&&!seen.has(clean.toLowerCase())){seen.add(clean.toLowerCase());out.push(clean)}}return out})();
  const moneyPerson=m=>m.owner||m.member||m.person||'Family';
  const moneyOpts=filterOpts([...visList('money').map(moneyPerson),...visList('bills').map(b=>b.owner||b.member||'Family')]);
  const loanBills=visList('bills').filter(isLoanBill).filter(b=>(moneyCatFilter==='All'||b.category===moneyCatFilter)&&(moneyPersonFilter==='All'||canonKey(b.owner||b.member||'Family')===moneyPersonFilter)).sort((a,b)=>billDueIn(a)-billDueIn(b));
  const loanBillIds=new Set(loanBills.map(b=>b.id)),loanBillExt=new Set(loanBills.map(b=>b.externalId).filter(Boolean)),loanBillKeys=new Set(loanBills.map(b=>emiKey(b.name,b.amount)));
  const list=[...visList('money')].reverse().filter(m=>String(m.date||'').slice(0,7)===ym&&(moneyFilter==='all'||(moneyFilter==='emi'?(m.emi&&!loanBillIds.has(m.billId)&&!(m.externalId&&loanBillExt.has(m.externalId))&&!loanBillKeys.has(emiKey(m.name,m.amount))):m.type===moneyFilter))&&(moneyCatFilter==='All'||m.category===moneyCatFilter)&&(moneyPersonFilter==='All'||canonKey(moneyPerson(m))===moneyPersonFilter));
  const billRowHtml=b=>`<div class="row billrow docrow" data-search="${esc(searchText(b.name,b.category,b.owner,b.member,b.note,b.amount,'EMI loan'))}"><button type="button" class="rowmain" data-edit-kind="bills" data-edit-id="${esc(b.id)}"><span>${billPaid(b)?'✅':'🧾'} ${esc(b.name)}<small>${esc(b.category||'Bill')} · ${billAmtText(b)} · ${billDueText(b)}${billPaid(b)?' · paid':' · not paid'} · remind ${billRemindDays(b)} day(s) before${b.note?' · '+esc(b.note):''}</small></span><em>›</em></button><span class="rowactions"><button type="button" class="smallbtn" data-bill-paid="${esc(b.id)}">${billPaid(b)?'Undo paid':'Mark paid'}</button>${actBtns('bills',b.id)}</span></div>`;
  const catTotals={};visList('money').filter(m=>m.type==='expense'&&String(m.date||'').slice(0,7)===ym)
   .forEach(m=>{const c=m.category||'Other expense';catTotals[c]=(catTotals[c]||0)+ +m.amount});
  const topCats=Object.entries(catTotals).sort((a,b)=>b[1]-a[1]).slice(0,3);
  const spentPct=mt.i>0?Math.round(mt.e/mt.i*100):(mt.e>0?100:0);
  const spentLabel=mt.i>0?spentPct+'% spent':(mt.e>0?'No income this month':'No income or expense yet');
  const billDueInMonth=b=>{const rep=billRepeat(b);
   if(rep==='monthly')return !(b.paidMonths||[]).includes(ym);
   const base=billBaseDate(b);if(!base)return false;
   if(rep==='once')return isoOf(base).slice(0,7)===ym&&!billPaid(b);
   return base.getMonth()+1===+ym.slice(5,7)&&!(b.paidOccurrences||[]).includes(ym+'-'+String(base.getDate()).padStart(2,'0'))&&!(b.paidYears||[]).includes(+ym.slice(0,4))};
  const upBills=ym>=localToday().slice(0,7)?visList('bills').filter(billDueInMonth):[];
  const upTotal=upBills.reduce((a,b)=>a+(+b.amount||0),0);
  const upVaries=upBills.filter(b=>!(+b.amount>0)).map(b=>String(b.name||'Bill').replace(/ Bill$/,''));
  const upText=upBills.length?(fmt(upTotal)+(upVaries.length?' + '+upVaries.join(', '):'')):'Nothing due';
  const topMax=topCats.length?topCats[0][1]:1;
  h=(permCardVisible('money')?`<div class="hero moneycard">
  <div class="monthsel"><button type="button" data-money-month="-1" aria-label="Previous month">‹</button><b>${monthLabel(ym)}</b><button type="button" data-money-month="1" aria-label="Next month">›</button></div>
  <small class="monthbal">MONTH BALANCE</small><b class="bigbal ${balCls(mt.b)}">${signedFmt(mt.b)}</b>
  <div class="incexp"><span class="pos">Income +${fmt(mt.i)}</span><span class="neg">Expense −${fmt(mt.e)}</span></div>
  <div class="spentbar" role="img" aria-label="${esc(spentLabel)}"><i style="width:${Math.min(100,spentPct)}%"></i></div>
  <div class="spentrow"><span>${spentLabel}</span><span>All entries ${signedFmt(t.b)}</span></div>
  ${topCats.length?`<div class="tophead">TOP EXPENSE · TAP TO VIEW</div>${topCats.map((x,i)=>`<button type="button" class="toprow" data-top-cat="${esc(x[0])}"><span class="toprank">${i+1}</span><span class="topmain"><span class="topname">${esc(x[0])}</span><span class="topbar"><i style="width:${Math.max(4,Math.round(x[1]/topMax*100))}%"></i></span></span><em class="neg">−${fmt(x[1])} ›</em></button>`).join('')}`:'<div class="tophead">TOP EXPENSE</div><p class="hint">No expense in '+monthLabel(ym)+' yet.</p>'}
  ${permCardVisible('bills')?`<button type="button" class="upbills" id="upBillsBtn"><span>Upcoming bills due</span><em>${esc(upText)} ›</em></button>`:''}
  </div>
 <button class="primary" data-add="money">+ Add income / expense</button>`:'')+
 (permCardVisible('bills')?`<button type="button" class="ghost importbtn" data-add="bills">🧾 + Add bill / EMI due date</button>
 <h3>Bills &amp; EMI due dates</h3>
 <div id="billList">${rows([...visList('bills')].sort((a,b)=>billDueIn(a)-billDueIn(b)),billRowHtml,'No bills/EMI due dates yet — tap Add bill / EMI above')}</div>`:'')+
 (permCardVisible('money')?`
 <div class="chips">${mf.map(x=>`<button type="button" class="chip ${moneyFilter===x[0]?'on':''}" data-mfilter="${x[0]}">${x[1]}</button>`).join('')}</div>
 ${filterChips(moneyOpts,moneyPersonFilter,'data-money-person')}
 ${visList('money').length||visList('bills').length?`<input id="moneySearch" type="search" placeholder="🔍 Search money / bills — name, category, person…" aria-label="Search money and bills" value="${esc(searchQ.money||'')}">`:''}
 ${usedCats.length?`<label>Category filter</label><select id="moneyCatFilter"><option>All</option>${usedCats.map(c=>`<option ${moneyCatFilter===c?'selected':''}>${esc(c)}</option>`).join('')}</select>`:''}
 <h3>${moneyFilter==='emi'?'EMI list':'Entries · '+monthLabel(ym)}</h3>
 <div id="moneyList">${moneyFilter==='emi'?loanBills.map(billRowHtml).join(''):''}${(moneyFilter==='emi'&&loanBills.length&&!list.length)?'':rows(list,m=>`<div class="row docrow" data-search="${esc(searchText(m.name,m.category,moneyPerson(m),m.note,m.date,m.amount,m.type))}"><button type="button" class="rowmain" data-edit-kind="money" data-edit-id="${esc(m.id)}"><span class="${m.type==='income'?'pos':'neg'}">${m.type==='income'?'⬆':'⬇'} ${esc(m.name)}${m.emi?' · EMI':''}<small>${esc(m.date||'')}${m.category?' · '+esc(m.category):''}${m.emi?' · due day '+(m.dueDay||'-')+' monthly':''}</small></span></button><span class="rowend"><em class="${m.type==='income'?'pos':'neg'}">${m.type==='income'?'+':'−'}${fmt(m.amount)}</em>${actBtns('money',m.id)}</span></div>`,
   (moneyFilter==='emi'&&loanBills.length)?'':moneyPersonFilter!=='All'?'No entries for this person yet':moneyFilter==='emi'?'No loan EMI yet — tap Add bill / EMI above to add one':'No entries in '+monthLabel(ym)+' — tap Add above or change month')}<div class="row empty" id="moneyNoMatch" hidden>No money entry matches your search.</div></div>`:'')}
 if(screen==='family'){h=`<button class="primary" data-add="people">+ Add family member</button>
 <p class="hint">Tap a name to see everything related to that person — documents, medical, school, homework and reminders.</p>`+
  rows(visList('people'),p=>{const rel=relatedFor(p),showSchool=isChildPerson(p);
   return `<div class="person"><button type="button" class="personmain" data-person="${esc(p.id)}"><i>${esc((p.name||'?')[0].toUpperCase())}</i><span class="persontext"><b>${esc(p.name)}</b><span>${esc(personSub(p))}</span><span class="relcount">📁 ${rel.docs.length} docs · 🏥 ${rel.medical.length}${showSchool?` · 🎒 ${rel.school.length} · 📚 ${rel.homework.filter(x=>!x.done).length} homework`:''} · 🔔 ${rel.reminders.filter(x=>!x.done).length}</span></span><em class="viewarrow">View ›</em></button>
   ${p.phone?`<span class="callrow"><a class="docbtn" href="tel:${esc(String(p.phone).replace(/[^+\d]/g,''))}">📞 Call</a><a class="docbtn" href="https://wa.me/${esc(String(p.phone).replace(/\D/g,''))}" target="_blank" rel="noopener">WhatsApp</a></span>`:''}${actBtns('people',p.id)}</div>`},'No family members yet — tap Add above')+
  (()=>{const rel=relatedFor({id:'__family',name:'Family'}),cnt=rel.docs.length+rel.medical.length+rel.school.length+rel.homework.length+rel.reminders.length;
   return cnt?`<div class="person"><button type="button" class="personmain" data-person="__family"><i>🏠</i><span class="persontext"><b>Family / unassigned</b><span>Records with no person selected — not assigned to anyone</span><span class="relcount">📁 ${rel.docs.length} docs · 🏥 ${rel.medical.length} · 🎒 ${rel.school.length} · 📚 ${rel.homework.length} · 🔔 ${rel.reminders.length}</span></span><em class="viewarrow">View ›</em></button></div>`:''})()}
 if(screen==='docs'){h=`<button class="primary" data-add="docs">+ Add document</button>
 <button type="button" class="ghost importbtn" id="importDrive">⬇️ Import from Google Drive</button>
 <p class="hint">Upload from phone to Drive, import a file already in Drive, or save a Drive / manual link.</p>
 <p class="privacywarn">🔒 Do not type passwords, OTPs or full bank details in notes. Share Aadhaar/PAN only with trusted people.</p>
 ${filterChips(filterOpts(visList('docs').map(d=>docOwner(d))),docOwnerFilter,'data-owner-filter')}
 ${visList('docs').length?`<input id="docSearch" type="search" placeholder="🔍 Search documents — name, person, type, file…" aria-label="Search documents" value="${esc(searchQ.docs||'')}">
 <p class="hint" id="docCount">${visList('docs').length} documents</p>`:''}<div id="docList">`+
  rows(visList('docs'),d=>`<div class="row docrow" data-owner="${esc(canonKey(docOwner(d)))}" data-search="${esc(searchText(d.name,d.title,docOwner(d),d.member,d.docType,d.expiryDate,d.note,d.fileName,d.driveFileId))}"><button type="button" class="rowmain docname" data-edit-kind="docs" data-edit-id="${esc(d.id)}"><span>${d.driveFileId?'☁️':'📄'} ${esc(d.name)}<small>${esc(docSub(d)||'Saved document')}</small></span><em>›</em></button><span class="docactions">${docLink(d)?`<a class="docbtn" href="${esc(docLink(d))}" target="_blank" rel="noopener">Open</a>`:''}<button type="button" class="docbtn" data-print-doc="${esc(d.id)}">🖨️ Print</button><button type="button" class="docbtn" data-share-doc="${esc(d.id)}">↗ Share</button><button type="button" class="docbtn" data-download-doc="${esc(d.id)}">⬇ Download</button>${actBtns('docs',d.id)}</span></div>`,'No documents yet — tap Add above')+
  `<div class="row empty" id="docNoMatch" hidden>No document matches — try another name or person.</div></div>`}
 if(screen==='reminders'){const sorted=[...visList('reminders')].sort((a,b)=>(a.done?1:0)-(b.done?1:0));
  h=`<button class="primary" data-add="reminders">+ Add reminder</button>
 ${filterChips(filterOpts(visList('reminders').map(r=>r.assignee||r.member||'Family')),remFilter,'data-rem-filter')}
 ${visList('reminders').length?`<input id="remSearch" type="search" placeholder="🔍 Search reminders — name, person…" aria-label="Search reminders" value="${esc(searchQ.reminders||'')}">`:''}
 ${'Notification'in window&&Notification.permission==='default'?'<button type="button" class="ghost" id="notifBtn">🔔 Enable phone notifications</button>':''}
 <p class="hint">Tap a reminder to mark it done. ${visList('reminders').filter(r=>!r.done).length} pending. Use 📅 Calendar for a reliable phone-calendar reminder (best on iPhone).</p>`+
  '<div id="remList">'+rows(sorted,r=>`<div class="row docrow ${r.done?'done':''}" data-member="${esc(canonKey(r.assignee||r.member||'Family'))}" data-search="${esc(searchText(r.name,r.assignee,r.member,r.note,r.date,r.time))}"><button type="button" class="rowmain" data-toggle="${esc(r.id)}"><span>${r.done?'✅':'🔔'} ${esc(r.name)}<small>${esc(reminderText(r))}</small></span><em>${r.done?'Done':'Tap done'}</em></button><span class="rowactions"><button type="button" class="smallbtn" data-cal="${esc(r.id)}">📅 Calendar</button>${actBtns('reminders',r.id)}</span></div>`,'No reminders yet — tap Add above')+'<div class="row empty" id="remNoMatch" hidden>No reminder matches — try another name or person.</div></div>'}
 if(screen==='health'){h=healthScreenHtml()}
 if(screen==='growth'){h=growthScreenHtml()}
 if(screen==='memories'){h=memoriesScreenHtml()}
 if(screen==='medical'){const medMembers=[...new Set(visList('medical').map(medMember).filter(Boolean))];
  h=(permCardVisible('health')?healthDashboardHtml():'')+(permCardVisible('growth')?growthMedicalHtml():'')+`<button class="primary" data-add="medical">+ Add medical record</button>
 <p class="hint">Doctor visit, medicine, next visit and prescription/report — all in one record.</p><p class="privacywarn">🔒 Do not type passwords, OTPs or full bank details here.</p>
 ${filterChips(filterOpts(visList('medical').map(m=>medMember(m)||'Family')),medFilter,'data-med-filter')}
 ${visList('medical').length?`<input id="medSearch" type="search" placeholder="🔍 Search medical — problem, person, doctor, medicine, file…" aria-label="Search medical records" value="${esc(searchQ.medical||'')}">`:''}<div id="medList">`+
  rows(visList('medical'),m=>`<div class="row docrow" data-member="${esc(canonKey(medMember(m)||'Family'))}" data-search="${esc(searchText(medTitle(m),m.name,medMember(m),m.owner,m.doctor,m.medicine,m.allergy,m.note,m.fileName,m.date,m.nextVisit))}"><button type="button" class="rowmain docname" data-edit-kind="medical" data-edit-id="${esc(m.id)}"><span>🏥 ${esc(medTitle(m))}<small>${esc(medSub(m)||'Medical record')}</small></span><em>›</em></button><span class="docactions">${docLink(m)?`<a class="docbtn" href="${esc(docLink(m))}" target="_blank" rel="noopener">📎 Open</a>`:''}${actBtns('medical',m.id)}</span></div>`,'No medical records yet — tap Add above')+
  `<div class="row empty" id="medNoMatch" hidden>No medical record for this person / search.</div></div>`}
 if(screen==='school'){const kids=[...new Set(visList('school').map(m=>m.child).filter(Boolean))];
  const hwSorted=[...visList('homework')].sort((a,b)=>(a.done?1:0)-(b.done?1:0)||String(a.dueDate||a.date).localeCompare(String(b.dueDate||b.date)));
  h=`<div class="guide"><div class="guidehead"><b>📚 Homework — ${hwToday().length} pending today · ${hwPending().length} pending total</b></div>
  <button class="primary" data-add="homework">+ Add homework</button>
  <div id="hwList">${rows(hwSorted,h=>`<div class="row docrow ${h.done?'done':''}" data-child="${esc(canonKey(h.child||h.member||'Family'))}" data-search="${esc(searchText(h.task,h.name,h.subject,h.child,h.member,h.note,h.fileName))}"><button type="button" class="rowmain" data-hw-toggle="${esc(h.id)}"><span>${h.done?'✅':'📚'} ${esc(h.task||h.name)}<small>${esc(hwSub(h))}</small></span><em>${h.done?'Done':'Tap done'}</em></button><span class="rowactions">${docLink(h)?`<a class="smallbtn" href="${esc(docLink(h))}" target="_blank" rel="noopener">📎</a>`:''}${actBtns('homework',h.id)}</span></div>`,'No homework yet — tap Add homework')}<div class="row empty" id="hwNoMatch" hidden>No homework for this child / search.</div></div></div>
  <button class="primary" data-add="school">+ Add school note</button>
 <p class="hint">Child, school, class/section, fees, exam, teacher and homework — all in one note.</p>
 ${filterChips(filterOpts([...visList('school').map(m=>m.child||m.member||'Family'),...visList('homework').map(h=>h.child||h.member||'Family')]),schoolFilter,'data-school-filter')}
 ${visList('school').length||visList('homework').length?`<input id="schoolSearch" type="search" placeholder="🔍 Search school / homework — name, child, subject, teacher, file…" aria-label="Search school notes and homework" value="${esc(searchQ.school||'')}">`:''}<div id="schoolList">`+
  rows(visList('school'),m=>`<div class="row docrow" data-child="${esc(canonKey(m.child||m.member||'Family'))}" data-search="${esc(searchText(schoolTitle(m),m.name,m.child,m.member,m.school,m.className,m.section,m.teacherName,m.note,m.fileName))}"><button type="button" class="rowmain docname" data-edit-kind="school" data-edit-id="${esc(m.id)}"><span>🎒 ${esc(schoolTitle(m))}<small>${esc(schoolSub(m))}</small></span><em>›</em></button><span class="docactions">${docLink(m)?`<a class="docbtn" href="${esc(docLink(m))}" target="_blank" rel="noopener">📎 Open</a>`:''}${m.teacherPhone?`<a class="docbtn" href="tel:${esc(String(m.teacherPhone).replace(/[^+\d]/g,''))}">📞 Teacher</a>`:''}${actBtns('school',m.id)}</span></div>`,'No school notes yet — tap Add above')+
  `<div class="row empty" id="schoolNoMatch" hidden>No school note for this child / search.</div></div>`}

 if(screen==='member'){
  const person=selectedPersonId==='__family'?{id:'__family',name:'Family / unassigned',relation:'Records with no person selected'}
   :db.people.find(p=>p.id===selectedPersonId);
  if(!person||(person.id!=='__family'&&!permProfileVisible(person.name))){screen='family';return render()}
  const rel=relatedFor(person),prefill=person.id==='__family'?'Family':person.name,showSchool=person.id==='__family'||isChildPerson(person);
  const alerts=[];
  rel.docs.forEach(d=>{const e=expiryInfo(d);if(e&&e.n<=30)alerts.push('📁 '+d.name+' — '+e.label)});
  rel.medical.forEach(m=>{const v=nextVisitInfo(m);if(v&&v.n<=7)alerts.push('🏥 '+medTitle(m)+' — '+v.label)});
  if(showSchool)rel.school.forEach(m=>{const f=daysTo(m.feeDueDate),e=daysTo(m.examDate);
   if(f!==null&&f<=7)alerts.push('🎒 Fee '+(f<0?'was due ':'due ')+fmtDate(m.feeDueDate)+(+m.feeAmount?' · '+fmt(m.feeAmount):''));
   if(e!==null&&e<=7)alerts.push('📝 Exam '+fmtDate(m.examDate))});
  if(showSchool)rel.homework.filter(x=>!x.done&&(x.dueDate||x.date||'')<=localToday()).forEach(x=>alerts.push('📚 Homework pending: '+(x.subject?x.subject+' — ':'')+(x.task||x.name)));
  rel.reminders.filter(r=>!r.done&&r.date&&r.date<=localToday()).forEach(r=>alerts.push('🔔 Reminder: '+r.name+' · '+reminderText(r)));
  rel.bills.filter(b=>!(billRepeat(b)==='once'&&billPaid(b))&&billDueIn(b)<=billRemindDays(b)).forEach(b=>alerts.push('🧾 '+b.name+' '+billAmtText(b)+' due '+billNextDue(b).toLocaleDateString('en-IN',{day:'numeric',month:'short'})));
  const sec=(id,icon,title,list,fn,empty)=>`<h3 id="sec-${id}">${icon} ${title} (${list.length})</h3>`+rows(list,fn,empty);
  const docRow=d=>`<div class="row docrow"><button type="button" class="rowmain" data-edit-kind="docs" data-edit-id="${esc(d.id)}"><span>${d.driveFileId?'☁️':'📄'} ${esc(d.name)}<small>${esc(docSub(d)||'Saved document')}</small></span><em>›</em></button><span class="docactions">${docLink(d)?`<a class="docbtn" href="${esc(docLink(d))}" target="_blank" rel="noopener">Open</a>`:''}<button type="button" class="docbtn" data-print-doc="${esc(d.id)}">🖨️ Print</button><button type="button" class="docbtn" data-share-doc="${esc(d.id)}">↗ Share</button><button type="button" class="docbtn" data-download-doc="${esc(d.id)}">⬇ Download</button>${actBtns('docs',d.id)}</span></div>`;
  h=`<button type="button" class="ghost backbtn" data-go="family">‹ Back to Family</button>
  <div class="hero memberhero"><div class="memberhead"><i>${esc((person.name||'?')[0].toUpperCase())}</i><div><b>${esc(person.name)}</b><span>${esc(personSub(person)||'Tap Edit to add relation, phone, blood group…')}</span></div></div>
  ${person.phone?`<span class="callrow"><a class="docbtn" href="tel:${esc(String(person.phone).replace(/[^+\d]/g,''))}">📞 Call</a><a class="docbtn" href="https://wa.me/${esc(String(person.phone).replace(/\D/g,''))}" target="_blank" rel="noopener">WhatsApp</a></span>`:''}
  ${person.id!=='__family'?`<span class="rowactions memberacts">${actBtns('people',person.id)}</span>`:''}</div>
  <div class="countgrid">${[['docs','📁','Documents',rel.docs.length],['medical','🏥','Medical',rel.medical.length],...(showSchool?[['school','🎒','School',rel.school.length],['homework','📚','Homework',rel.homework.filter(x=>!x.done).length+' pending']]:[]),['reminders','🔔','Reminders',rel.reminders.filter(x=>!x.done).length+' pending'],['money','💰','Money / Bills',rel.money.length+rel.bills.length]].map(x=>`<a class="countchip" href="#sec-${x[0]}"><span>${x[1]}</span><b>${x[3]}</b><small>${x[2]}</small></a>`).join('')}</div>
  ${alerts.length?`<div class="alertstrip memberalerts"><b>⚠️ Needs attention</b><small>${alerts.map(esc).join('<br>')}</small></div>`:''}
  <h3>Quick add for ${esc(person.name)}</h3>
  <div class="quickgrid memberquick">${[['docs','📁','Add document'],['medical','🏥','Add medical'],...(showSchool?[['school','🎒','Add school'],['homework','📚','Add homework']]:[]),['reminders','🔔','Add reminder'],['money','💰','Add money']].filter(x=>permCardVisible(x[0])).map(x=>`<button type="button" class="quickbtn" data-quick-person="${x[0]}" data-prefill="${esc(prefill)}"><span>${x[1]}</span>${x[2]}</button>`).join('')}</div>`
  +sec('docs','📁','Documents',rel.docs,docRow,'No documents for '+esc(person.name)+' yet — tap Add document above')
  +sec('medical','🏥','Medical records',rel.medical,m=>`<div class="row docrow"><button type="button" class="rowmain" data-edit-kind="medical" data-edit-id="${esc(m.id)}"><span>🏥 ${esc(medTitle(m))}<small>${esc(medSub(m)||'Medical record')}</small></span><em>›</em></button><span class="docactions">${docLink(m)?`<a class="docbtn" href="${esc(docLink(m))}" target="_blank" rel="noopener">📎 Open</a>`:''}${actBtns('medical',m.id)}</span></div>`,'No medical records yet')
  +(showSchool?sec('growth','📈','Child growth',rel.growth||[],g=>`<div class="row docrow"><button type="button" class="rowmain" data-edit-kind="growth" data-edit-id="${esc(g.id)}"><span>📈 ${esc(g.name||'Measurement')}<small>${esc([g.date?fmtDate(g.date):'',g.heightCm?g.heightCm+' cm':'',g.weightKg?g.weightKg+' kg':''].filter(Boolean).join(' · '))}</small></span><em>›</em></button>${actBtns('growth',g.id)}</div>`,'No growth measurements yet'):'')
  +sec('memories','📸','Photos & Memories',rel.memories||[],m=>`<div class="row docrow"><button type="button" class="rowmain" data-mem-open="${esc(m.id)}"><span>📸 ${esc(memCaption(m))}<small>${esc([m.date?fmtDate(m.date):'',m.album||''].filter(Boolean).join(' · '))}</small></span><em>›</em></button>${actBtns('memories',m.id)}</div>`,'No memories yet')
  +(showSchool?sec('school','🎒','School records',rel.school,m=>`<div class="row docrow"><button type="button" class="rowmain" data-edit-kind="school" data-edit-id="${esc(m.id)}"><span>🎒 ${esc(schoolTitle(m))}<small>${esc(schoolSub(m))}</small></span><em>›</em></button><span class="docactions">${docLink(m)?`<a class="docbtn" href="${esc(docLink(m))}" target="_blank" rel="noopener">📎 Open</a>`:''}${m.teacherPhone?`<a class="docbtn" href="tel:${esc(String(m.teacherPhone).replace(/[^+\d]/g,''))}">📞 Teacher</a>`:''}${actBtns('school',m.id)}</span></div>`,'No school records yet')
  +sec('homework','📚','Homework',[...rel.homework].sort((a,b)=>(a.done?1:0)-(b.done?1:0)),x=>`<div class="row ${x.done?'done':''}"><button type="button" class="rowmain" data-hw-toggle="${esc(x.id)}"><span>${x.done?'✅':'📚'} ${esc(x.task||x.name)}<small>${esc(hwSub(x))}</small></span><em>${x.done?'Done':'Tap done'}</em></button><span class="rowactions">${docLink(x)?`<a class="smallbtn" href="${esc(docLink(x))}" target="_blank" rel="noopener">📎</a>`:''}${actBtns('homework',x.id)}</span></div>`,'No homework yet'):'')
  +sec('reminders','🔔','Reminders',[...rel.reminders].sort((a,b)=>(a.done?1:0)-(b.done?1:0)),r=>`<div class="row ${r.done?'done':''}"><button type="button" class="rowmain" data-toggle="${esc(r.id)}"><span>${r.done?'✅':'🔔'} ${esc(r.name)}<small>${esc(reminderText(r))}</small></span><em>${r.done?'Done':'Tap done'}</em></button><span class="rowactions"><button type="button" class="smallbtn" data-cal="${esc(r.id)}">📅 Calendar</button>${actBtns('reminders',r.id)}</span></div>`,'No reminders yet')
  +sec('money','💰','Bills & money',rel.bills,b=>`<div class="row billrow"><button type="button" class="rowmain" data-edit-kind="bills" data-edit-id="${esc(b.id)}"><span>${billPaid(b)?'✅':'🧾'} ${esc(b.name)}<small>${esc(b.category||'Bill')} · ${billAmtText(b)} · ${billDueText(b)}${billPaid(b)?' · paid':' · not paid'}</small></span><em>›</em></button><span class="rowactions"><button type="button" class="smallbtn" data-bill-paid="${esc(b.id)}">${billPaid(b)?'Undo paid':'Mark paid'}</button>${actBtns('bills',b.id)}</span></div>`,'No linked bills')
  +rows(rel.money,m=>`<div class="row"><button type="button" class="rowmain" data-edit-kind="money" data-edit-id="${esc(m.id)}"><span class="${m.type==='income'?'pos':'neg'}">${m.type==='income'?'⬆':'⬇'} ${esc(m.name)}<small>${esc(m.date||'')}${m.category?' · '+esc(m.category):''}</small></span><em class="${m.type==='income'?'pos':'neg'}">${m.type==='income'?'+':'−'}${fmt(m.amount)}</em></button>${actBtns('money',m.id)}</div>`,'No linked money entries')
  +(rel.custom||[]).map(g=>sec('custom-'+g.sec.id,g.sec.icon||'📂',g.sec.name,g.records,
    x=>`<div class="row docrow"><button type="button" class="rowmain" data-edit-kind="custom:${esc(g.sec.id)}" data-edit-id="${esc(x.id)}"><span>${esc(g.sec.icon||'📂')} ${esc(x.name)}<small>${esc(customSub(x)||'Saved record')}</small></span><em>›</em></button><span class="docactions">${docLink(x)?`<a class="docbtn" href="${esc(docLink(x))}" target="_blank" rel="noopener">📎 Open</a>`:''}${actBtns('custom:'+g.sec.id,x.id)}</span></div>`,'')).join('')}
 if(screen==='custom'){const sec=sectionById(selectedSectionId);
  if(!sec){screen='home';return render()}
  const list=visList('custom:'+sec.id),owners=filterOpts(list.map(x=>x.owner||x.member||'Family'));
  h=`<button type="button" class="ghost backbtn" data-go="home">‹ Back to Home</button>
  <div class="hero"><small>${esc(sec.icon||'📂')} Section</small><b>${esc(sec.name)}</b>
  <span>${list.length} record${list.length===1?'':'s'} · tap a record to edit</span></div>
  <button class="primary" data-add="custom:${esc(sec.id)}">+ Add to ${esc(sec.name)}</button>
  ${sec.driveFolderId?`<a class="ghost importbtn" href="${esc(sectionDriveFolderLink(sec))}" target="_blank" rel="noopener">📁 Open Drive folder — Family One / ${esc(sec.name)}</a>`
   :driveState.connected?`<button type="button" class="ghost importbtn" data-create-drive-folder="${esc(sec.id)}">📁 Create Drive folder — Family One / ${esc(sec.name)}</button>`
   :`<button type="button" class="ghost importbtn" data-connect-drive-folder="${esc(sec.id)}">☁️ Connect Drive to create folder — Family One / ${esc(sec.name)}</button><p class="hint">Drive folder pending. It will be created automatically when you connect Google Drive.</p>`}
  <p class="hint">🛡️ Deleting a record or section in this app only removes it from the app. It never deletes the file or folder from Google Drive.</p>
  ${filterChips(owners,customOwnerFilter,'data-custom-filter')}
  ${list.length?`<input id="customSearch" type="search" placeholder="🔍 Search ${esc(sec.name)} — name, person, note, file…" aria-label="Search section" value="${esc(searchQ.custom||'')}">`:''}
  <div id="customList">`+
  rows(list,x=>`<div class="row docrow" data-owner="${esc(canonKey(x.owner||x.member||'Family'))}" data-search="${esc(searchText(x.name,x.title,x.owner,x.member,x.note,x.date,x.expiryDate,x.fileName,x.amount))}"><button type="button" class="rowmain docname" data-edit-kind="custom:${esc(sec.id)}" data-edit-id="${esc(x.id)}"><span>${esc(sec.icon||'📂')} ${esc(x.name)}<small>${esc(customSub(x)||'Saved record')}</small></span><em>›</em></button><span class="docactions">${docLink(x)?`<a class="docbtn" href="${esc(docLink(x))}" target="_blank" rel="noopener">📎 Open</a>`:''}${actBtns('custom:'+sec.id,x.id)}</span></div>`,
   'No records in '+esc(sec.name)+' yet — tap Add above')+
  `<div class="row empty" id="customNoMatch" hidden>No record for this person / search.</div></div>
  ${!list.length&&canDelete()?`<button type="button" class="ghost" data-del-section="${esc(sec.id)}">🗑️ Delete this empty section</button>`:''}`}
 if(screen==='permissions'){h=permScreenHtml()}
 if(screen==='settings'){h=permPreviewBannerHtml()+syncCardHtml()+permSettingsBoxHtml()+`<div class="settingsbox"><h3>Family name</h3>
 <label for="familyName">Name shown on Home</label>
 <input id="familyName" maxlength="60" value="${esc(db.settings.familyName)}" placeholder="e.g. Your family">
 <button class="primary" id="saveSettings">Save settings</button>
 <p>Saved on this phone and included in backup.</p></div>
 <div class="settingsbox"><h3>☁️ Google Drive backup</h3>
 <p>Backs up <b>everything</b> — money, family, documents, reminders, medical, school and settings — to <b>Family-One-Backup.json</b> in your own Drive. The app can access only files it creates (drive.file). Dated backup versions are also kept in Drive and are never deleted by the app.</p>
 <p id="driveStatus" role="status" aria-live="polite">${esc(driveStatusText())}</p>
 ${driveState.reconnectV32&&!driveState.connected?'<p class="privacywarn">🔁 <b>Reconnect Google Drive once:</b> Family One now uses its own Google project, so tap Connect below and choose your account again. Your app data is safe and unchanged. Google may show an unverified-app warning — tap Advanced / Go to seenukaniappan.github.io to continue.</p>':''}
 <p id="driveLast">${driveState.lastSyncedAt?'Last backup: '+esc(new Date(driveState.lastSyncedAt).toLocaleString('en-IN')):'Last backup: Not backed up yet'}</p>
 <p class="hint">📁 Section folders: each section gets a same-name folder inside <b>Family One</b> in Drive. ${(db.sections||[]).filter(x=>x.driveFolderId).length} of ${(db.sections||[]).length} section folders created${(db.sections||[]).some(x=>!x.driveFolderId)?' · '+(db.sections||[]).filter(x=>!x.driveFolderId).length+' pending':''}. Uploads in a section go to its folder.</p>
 <p class="hint">🛡️ Deleting in this app (record, Trash delete-forever, or section) only removes it from the app. It never deletes any file or folder from Google Drive.</p>
 ${driveState.connected&&(db.sections||[]).some(x=>!x.driveFolderId)?'<button type="button" class="ghost" id="driveCreateSectionFolders">📁 Create Drive folders for all sections</button>':''}
 <p class="hint">🔄 <b>Drive → app sync:</b> folders inside <b>Family One</b> in Drive become sections; files inside become records. Renamed/moved files update by Drive file ID. If a file is deleted in Drive, the app record is kept and marked “Not seen in Drive”. ${driveState.lastDriveScanAt?'Last Drive scan: '+esc(new Date(driveState.lastDriveScanAt).toLocaleString('en-IN'))+'.':''}</p>
 ${driveState.metadataAccess?`<p class="hint">✅ <b>Drive folder access is ON.</b> Sync from Drive can see folders/files you created manually inside <b>Family One</b> in Drive (for example a “Test Sync” folder) and bring them into the app. This permission is read-only for names/structure — it does not let the app read file contents, change or delete anything in Drive. Backup keeps working as before.</p>`
 :`<p class="hint">⚠️ Why a manually created Drive folder (for example “Test Sync”) may not sync: Google's basic permission (drive.file) lets the app see only files/folders it created or that you chose in the app. Tap <b>Allow Drive folder access</b> below and approve Google's extra <b>read-only</b> permission (see file/folder names and structure in Drive). It cannot read file contents, change or delete Drive files, and your existing backup keeps working either way. After allowing, Sync from Drive will scan the Family One folder including manually created folders/files.</p>`}
 <button type="button" class="ghost" id="driveAllowFolderAccess">🔓 ${driveState.metadataAccess?'Re-allow / refresh Drive folder access':'Allow Drive folder access — see manually created folders'}</button>
 <button type="button" class="ghost" id="driveSyncFrom">🔄 Sync from Drive — folders &amp; files into app</button>
 <p class="hint">📥 <b>Copy files into section folders:</b> attached Drive files are copied into Family One / &lt;section&gt; so folders match the app. Original file stays untouched; nothing is ever deleted from Drive. New records/imports auto-copy when Drive is connected.${driveState.lastCopyAt?' Last copy: '+esc(new Date(driveState.lastCopyAt).toLocaleString('en-IN'))+'.':''}</p>
 <button type="button" class="ghost" id="driveCopyToFolders">📥 Copy files into section folders</button>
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
 <div class="settingsbox"><h3>🔁 Transactions Auto-Sync</h3>
 <p>New income/expense from <b>January 2027 onwards</b>, and loan / bill / insurance reminders, can come into Family One automatically from a private file in your own Google Drive (<b>Family-One-Transactions-Inbox.json</b>). It checks when you open Family One. Duplicates are skipped, bill reminder details (like due date) can be updated without losing paid history, records are never deleted by sync, and nothing is public.</p>
 <label class="toggle"><input type="checkbox" id="txnAutoSyncToggle" ${db.settings.txnAutoSyncEnabled?'checked':''}> Transactions Auto-Sync ${db.settings.txnAutoSyncEnabled?'ON':'OFF'}</label>
 <p class="hint" id="txnSyncSource">Source: ${driveState.inboxFileId?'Family-One-Transactions-Inbox.json in your Drive (file ID '+esc(driveState.inboxFileId)+')':'Not set up yet — tap Sync Now once; the app creates the private inbox file in your Drive.'}</p>
 <p class="hint" id="txnSyncLast">${txnSyncLastText()}</p>
 <p class="hint" id="txnSyncStatus" role="status" aria-live="polite">${esc(txnSyncStatusText())}</p>
 <button type="button" class="primary" id="txnSyncNow">🔁 Sync Now</button></div>
 <div class="settingsbox"><h3>🔒 App lock (PIN)</h3>
 <p>${db.settings.lock?'PIN lock is ON. The app locks on open and after inactivity.':'Protect Aadhaar, PAN, money and medical details with a 4–8 digit PIN.'}</p>
 <label>${db.settings.lock?'New PIN (to change)':'Set PIN (4–8 digits)'}</label><input id="lockPin1" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="••••">
 <label>Enter PIN again to confirm</label><input id="lockPin2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8" placeholder="••••">
 <label>Auto-lock after</label><select id="lockMins">${[1,5,15,30].map(m=>`<option value="${m}" ${(db.settings.lock?.mins||5)===m?'selected':''}>${m} minute${m>1?'s':''} of no use</option>`).join('')}<option value="0" ${db.settings.lock&&db.settings.lock.mins===0?'selected':''}>Only on open / manual Lock</option></select>
 <button type="button" class="primary" id="lockSave">${db.settings.lock?'Change PIN':'Set PIN lock'}</button>
 ${db.settings.lock?'<button type="button" class="ghost" id="lockNow">🔒 Lock now</button><button type="button" class="ghost" id="lockOff">Turn off PIN lock</button>':''}
 <div class="biobox"><h4>😀 Face unlock / fingerprint</h4>
 <p id="bioStatus" role="status" aria-live="polite">${biometricStatusText()}</p>
 ${db.settings.biometric?.enabled?'<button type="button" class="primary" id="bioTest">Test face unlock</button><button type="button" class="ghost" id="bioOff">Turn off face unlock</button>'
 :'<button type="button" class="primary" id="bioOn">Enable face unlock</button>'}
 <p class="hint">Uses Face ID / Touch ID on iPhone, or fingerprint/face on Android. Your PIN always works as backup. Face unlock is only for this phone — it is never backed up or synced, and turning off the PIN turns it off too.</p></div>
 <p>Remember your PIN. If you forget it, your data and Google Drive backup are still safe, but this phone copy stays locked — restore the backup on another phone/browser. PIN is stored only as a salted hash, never as plain text.</p></div>
 <div class="settingsbox"><h3>🗑️ Trash</h3><p>${db.trash.length} deleted item${db.trash.length===1?'':'s'} kept for 30 days. Restore anything deleted by mistake.</p>
 <button type="button" class="ghost" data-go="trash">Open Trash</button></div>
 <div class="settingsbox"><h3>📊 Master Excel import</h3>
 <p>Download the master Excel sheet, fill all details, upload it here, check preview, then tap Execute Import. Any extra sheet (e.g. Vehicles, Loans, Property) automatically creates that section in the app and imports its rows (Name / Owner / Date / Expiry / Link / Note / Amount). Documents-sheet rows also auto-route by document type/name to Identity Documents, Vehicles, Loans, Property, Employment, Education, Insurance, Bank, Tax, Certificates, Medical or School — only general documents stay in Documents. Import merges only — existing data is never deleted, duplicates are skipped, and auto backup runs after import.</p>
 <p class="hint">Images: embedded Excel images are not extracted. Paste a Google Drive image/document link in the Image / Document Link column, or upload the image in the app after import.</p>
 <button type="button" class="primary" id="masterTemplate">⬇ Download Master Excel Template</button>
 <label>Upload filled Excel / CSV</label>
 <input id="masterFile" type="file" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv">
 <p id="masterStatus" role="status" aria-live="polite" class="hint">No file chosen yet. Excel and CSV both work in the app.</p>
 <button type="button" class="primary" id="masterExecute" disabled>▶ Execute Import</button></div>
 <button class="ghost" id="settingsBackup">File backup / restore (JSON)</button>
 <div class="settingsbox"><h3>🔄 App update</h3>
 <p>Current version: <b>Family One v${APP_VERSION}</b>. Home-screen bookmark updates automatically: the app checks for a new version when opened, and shows “Update available” here and on Home. Your data is kept during update.</p>
 <p id="updateStatus" role="status" aria-live="polite">${updateStatusText()}</p>
 <button type="button" class="primary" id="checkUpdate">🔄 Check for update</button></div>
 <div class="settingsbox"><h3>📲 Install &amp; data safety</h3>
 <p>${isStandalone()?'Family One is installed on this phone ✓':'Install: iPhone Safari Share ⬆️ → Add to Home Screen. Android Chrome ⋮ → Install app.'}</p>
 ${installPrompt&&!isStandalone()?'<button type="button" class="primary" id="installNow2">Install app</button>':''}
 <p>Your data: ${visList('money').length} money · ${visList('bills').length} bills · ${visList('people').length} family · ${visList('docs').length} documents · ${visList('reminders').length} reminders · ${visList('medical').length} medical · ${visList('health').length} health · ${visList('growth').length} growth · ${visList('vaccines').length} vaccines · ${visList('milestones').length} milestones · ${visList('memories').length} memories · ${visList('school').length} school · ${visList('homework').length} homework · ${(db.sections||[]).filter(x=>permCardVisible('custom:'+x.id)).reduce((a,x)=>a+visList('custom:'+x.id).length,0)} in ${(db.sections||[]).filter(x=>permCardVisible('custom:'+x.id)).length} sections (${(db.sections||[]).filter(x=>permCardVisible('custom:'+x.id)).map(x=>esc(x.name)).join(', ')})${permIsMasterViewer()?' · '+db.trash.length+' in trash':''}.</p>
 <p>Data lives on this phone. Google Drive backup / JSON export keeps a safe copy. Before deleting the home-screen app or clearing Safari data, back up first — deleting can remove phone data.</p>
 <button type="button" class="ghost" id="showGuide">Show start-here guide again</button>
 <p class="footer">Family One v${APP_VERSION}</p></div>`}
 if(screen==='trash'){h=`<p class="hint">Deleted items stay here 30 days, then are removed automatically. Deleting here only removes the app record — the Drive file/folder itself is never deleted by Family One.</p>`+
  (canDelete()?'':'<p class="privacywarn">🔒 Only the master admin can restore or delete forever.</p>')+rows(db.trash.filter(t=>permRecordVisible(t.kind,t.item||{})&&!(t.kind==='health'&&t.item&&!['steps','weight'].includes(t.item.metric))),t=>`<div class="row"><span>🗑️ ${esc(t.item?.name||'Item')}<small>${esc(kindLabel(t.kind))} · deleted ${new Date(t.deletedAt).toLocaleString('en-IN')}</small></span>${canDelete()?`<span class="rowactions"><button type="button" class="smallbtn" data-trash-restore="${esc(t.id)}">Restore</button><button type="button" class="smallbtn acticon danger" data-trash-del="${esc(t.id)}" aria-label="Delete forever" title="Delete forever">🗑️</button></span>`:'<span>🔒 Master only</span>'}</div>`,'Trash is empty ✓')}
 app.innerHTML=(screen==='home'||screen==='settings'?h:permPreviewBannerHtml()+h);
 document.getElementById('nav').innerHTML=permNavHtml();
 if(false)document.getElementById('nav').innerHTML=
  `<button data-go="home" class="${screen==='home'?'on':''}">🏠<span>Home</span></button>
   <button data-go="money" class="${screen==='money'?'on':''}">💰<span>Money</span></button>
   <button class="plus" id="quickAdd" aria-label="Add">+</button>
   <button data-go="reminders" class="${screen==='reminders'?'on':''}">🔔<span>Remind</span></button>
   <button data-go="family" class="${screen==='family'?'on':''}">👨‍👩‍👧<span>Family</span></button>`;
 document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{screen=b.dataset.go;render();scrollTo(0,0)});
 bindHealth();
 bindGrowth();
 bindMemories();
 bindPermissions();
 bindReminderSlides();
 document.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{selectedSectionId=b.dataset.section;customOwnerFilter='All';screen='custom';render();scrollTo(0,0)});
 document.querySelectorAll('[data-add-section]').forEach(b=>b.onclick=()=>openAddSection());
 document.querySelectorAll('[data-del-section]').forEach(b=>b.onclick=()=>{if(!guardDelete())return;
  const sec=sectionById(b.dataset.delSection);if(!sec)return;
  if(customList(sec.id).length)return toast('Section has records — delete records first');
  if(confirm('Delete empty section "'+sec.name+'" from the app? Its Google Drive folder and files will NOT be deleted.')){db.sections=db.sections.filter(x=>x.id!==sec.id);
   delete db.custom[sec.id];save();screen='home';render();toast('Section deleted from app — Drive folder kept ✓')}});
 document.querySelectorAll('[data-create-drive-folder]').forEach(b=>b.onclick=async ev=>{const sec=sectionById(b.dataset.createDriveFolder);if(!sec)return;
  b.disabled=true;b.textContent='Creating Drive folder…';
  try{await ensureTokenFromTap()}catch(e){b.disabled=false;toast('Google sign-in is ready now. Tap Create Drive folder again.');return}
  const ok=await ensureSectionDriveFolder(sec).catch(()=>false);render();
  toast(ok?'Drive folder created ✓ Family One / '+sec.name:'Could not create Drive folder — check internet and tap again')});
 document.querySelectorAll('[data-connect-drive-folder]').forEach(b=>b.onclick=()=>{const sec=sectionById(b.dataset.connectDriveFolder);
  if(sec){sec.driveFolderPending=true;saveLocal()}screen='settings';render();scrollTo(0,0);
  toast('Connect Google Drive below — section folders will be created automatically')});
 const dcsf=document.getElementById('driveCreateSectionFolders');
 if(dcsf)dcsf.onclick=async ev=>{dcsf.disabled=true;dcsf.textContent='Creating section folders…';
  try{await ensureTokenFromTap()}catch(e){dcsf.disabled=false;toast('Google sign-in is ready now. Tap again.');return}
  const n=await createMissingSectionDriveFolders().catch(()=>0);render();
  toast(n?'Created '+n+' Drive section folder(s) ✓':'All section Drive folders are ready ✓')};
 document.querySelectorAll('[data-custom-filter]').forEach(b=>b.onclick=()=>{customOwnerFilter=b.dataset.customFilter;render()});
 const cs=document.getElementById('customSearch');
 const applyCustom=()=>applyRowFilter('#customList','owner',customOwnerFilter,searchQ.custom||'','customNoMatch');
 if(cs)cs.oninput=()=>{searchQ.custom=cs.value;applyCustom()};
 applyCustom();
 document.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>{selectedPersonId=b.dataset.person;screen='member';render();scrollTo(0,0)});
 document.querySelectorAll('[data-quick-person]').forEach(b=>b.onclick=()=>openAdd(b.dataset.quickPerson,null,b.dataset.prefill));
 document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>openAdd(b.dataset.add));
 document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>{if(permPreviewAs)return toast('👁️ Preview only');const r=db.reminders.find(x=>x.id===b.dataset.toggle);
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
 const applyMedFilter=()=>applyRowFilter('#medList','member',medFilter,searchQ.medical||'','medNoMatch');
 if(ms)ms.oninput=()=>{searchQ.medical=ms.value;applyMedFilter()};
 applyMedFilter();
 document.querySelectorAll('[data-hw-toggle]').forEach(b=>b.onclick=()=>{if(permPreviewAs)return toast('👁️ Preview only');const h=db.homework.find(x=>x.id===b.dataset.hwToggle);if(!h)return;
  if(!h.done&&h.repeat&&h.repeat!=='once'){const adv=iso=>{const d=new Date((iso||localToday())+'T00:00:00');
    do{d.setDate(d.getDate()+1)}while(h.repeat==='weekdays'&&(d.getDay()===0||d.getDay()===6));
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
   h.date=adv(h.date);h.dueDate=adv(h.dueDate||h.date);toast('Done ✓ Next homework: '+fmtDate(h.dueDate))}
  else h.done=!h.done;save();render()});
 document.querySelectorAll('[data-school-filter]').forEach(b=>b.onclick=()=>{schoolFilter=b.dataset.schoolFilter;render()});
 const ss=document.getElementById('schoolSearch');
 const applySchoolFilter=()=>{applyRowFilter('#schoolList','child',schoolFilter,searchQ.school||'','schoolNoMatch');
  applyRowFilter('#hwList','child',schoolFilter,searchQ.school||'','hwNoMatch')};
 if(ss)ss.oninput=()=>{searchQ.school=ss.value;applySchoolFilter()};
 applySchoolFilter();
 document.querySelectorAll('[data-bill-paid]').forEach(b=>b.onclick=()=>toggleBillPaid(b.dataset.billPaid));
 document.querySelectorAll('[data-trash-restore]').forEach(b=>b.onclick=()=>{if(!guardDelete())return;const t=db.trash.find(x=>x.id===b.dataset.trashRestore);
  if(!t)return;listForKind(t.kind).push(t.item);db.trash=db.trash.filter(x=>x.id!==t.id);save();render();toast('Restored ✓')});
 document.querySelectorAll('[data-trash-del]').forEach(b=>b.onclick=()=>{if(!guardDelete())return;if(confirm('Delete forever from the app? This cannot be undone. The Google Drive file/folder will NOT be deleted.')){
  db.trash=db.trash.filter(x=>x.id!==b.dataset.trashDel);save();render();toast('Deleted forever')}});
 const mcf=document.getElementById('moneyCatFilter');if(mcf)mcf.onchange=()=>{moneyCatFilter=mcf.value;render()};
 document.querySelectorAll('[data-mfilter]').forEach(b=>b.onclick=()=>{moneyFilter=b.dataset.mfilter;render()});
 document.querySelectorAll('[data-money-month]').forEach(b=>b.onclick=()=>{moneyMonth=shiftMonth(selMonth(),+b.dataset.moneyMonth);render()});
 document.querySelectorAll('[data-top-cat]').forEach(b=>b.onclick=()=>{moneyFilter='expense';moneyCatFilter=b.dataset.topCat;render();setTimeout(()=>document.getElementById('moneyList')?.scrollIntoView({behavior:'smooth',block:'start'}),60)});
 const ub=document.getElementById('upBillsBtn');if(ub)ub.onclick=()=>document.getElementById('billList')?.scrollIntoView({behavior:'smooth',block:'start'});
 document.querySelectorAll('[data-money-person]').forEach(b=>b.onclick=()=>{moneyPersonFilter=b.dataset.moneyPerson;render()});
 const mos=document.getElementById('moneySearch');
 const applyMoneySearch=()=>{applyRowFilter('#moneyList','owner','All',searchQ.money||'','moneyNoMatch');
  applyRowFilter('#billList','owner','All',searchQ.money||'',null)};
 if(mos)mos.oninput=()=>{searchQ.money=mos.value;applyMoneySearch()};
 applyMoneySearch();
 document.querySelectorAll('[data-rem-filter]').forEach(b=>b.onclick=()=>{remFilter=b.dataset.remFilter;render()});
 const rs=document.getElementById('remSearch');
 const applyRemFilter=()=>applyRowFilter('#remList','member',remFilter,searchQ.reminders||'','remNoMatch');
 if(rs)rs.oninput=()=>{searchQ.reminders=rs.value;applyRemFilter()};
 applyRemFilter();
 document.querySelectorAll('[data-edit-kind]').forEach(b=>b.onclick=()=>openAdd(b.dataset.editKind,b.dataset.editId));
 document.querySelectorAll('[data-del-kind]').forEach(b=>b.onclick=()=>{if(!guardDelete())return;
  const kind=b.dataset.delKind,id=b.dataset.delId,item=listForKind(kind).find(x=>x.id===id);
  const label=(kind==='docs'||kind==='memories'||String(kind).startsWith('custom:'))?'Delete this record from the app? The file/folder stays in your Google Drive — it will NOT be deleted.'
   :'Delete "'+(item?item.name:'this')+'"?';
  if(confirm(label+' It will stay in Trash for 30 days.')){const l=listForKind(kind),ix=l.findIndex(x=>x.id===id);
   if(ix>=0)l.splice(ix,1);
   if((kind==='money'||kind==='bills'||kind==='health')&&item&&item.externalId){if(!Array.isArray(db.settings.txnSyncTombstones))db.settings.txnSyncTombstones=[];
    if(!db.settings.txnSyncTombstones.includes(item.externalId))db.settings.txnSyncTombstones.push(item.externalId)} // v37: auto-sync must not resurrect a deleted record
   const tr={id:uid(),kind,item,deletedAt:Date.now()};db.trash.unshift(tr);save();render();showUndo(tr)}});
 const qa=document.getElementById('quickAdd');if(qa)qa.onclick=openQuickAdd;
 const gd=document.getElementById('guideDone');if(gd)gd.onclick=()=>{db.settings.onboardDone=true;save();render()};
 const ih=document.getElementById('installHide');if(ih)ih.onclick=()=>{db.settings.installDismissed=true;save();render()};
 const doInstall=async()=>{if(installPrompt){installPrompt.prompt();await installPrompt.userChoice.catch(()=>{});installPrompt=null;render()}
  else toast('Use Share ⬆️ → Add to Home Screen')};
 const in1=document.getElementById('installNow');if(in1)in1.onclick=doInstall;
 const in2=document.getElementById('installNow2');if(in2)in2.onclick=doInstall;
 const cu=document.getElementById('checkUpdate');if(cu)cu.onclick=()=>checkForUpdate(true);
 const vb=document.getElementById('versionBadge');if(vb)vb.onclick=()=>{if(updateInfo&&updateInfo.version>APP_VERSION)applyUpdate();else checkForUpdate(true)};
 const ts=document.getElementById('txnSyncStrip');if(ts)ts.onclick=()=>syncTransactions({interactive:true,manual:true});
 const tst=document.getElementById('txnAutoSyncToggle');if(tst)tst.onchange=()=>{db.settings.txnAutoSyncEnabled=tst.checked;saveLocal();
  if(tst.checked){toast('Transactions Auto-Sync ON');syncTransactions({interactive:true,manual:true})}else{txnSyncState='off';toast('Transactions Auto-Sync OFF');render()}};
 const tsn=document.getElementById('txnSyncNow');if(tsn)tsn.onclick=()=>syncTransactions({interactive:true,manual:true});
 const sg=document.getElementById('showGuide');if(sg)sg.onclick=()=>{db.settings.onboardDone=false;db.settings.installDismissed=false;save();screen='home';render();toast('Guide shown on Home')};
 const ds=document.getElementById('docSearch');
 const applyDocFilter=()=>{const shown=applyRowFilter('#docList','owner',docOwnerFilter,searchQ.docs||'','docNoMatch');
  const dc=document.getElementById('docCount');
  if(dc)dc.textContent=(searchQ.docs||docOwnerFilter!=='All')?shown+' of '+visList('docs').length+' documents':visList('docs').length+' documents'};
 if(ds)ds.oninput=()=>{searchQ.docs=ds.value;applyDocFilter()};
 applyDocFilter();
 document.querySelectorAll('[data-print-doc]').forEach(b=>b.onclick=()=>{const d=db.docs.find(x=>x.id===b.dataset.printDoc);if(d)openPrintDoc(d)});
 document.querySelectorAll('[data-share-doc]').forEach(b=>b.onclick=()=>{const d=db.docs.find(x=>x.id===b.dataset.shareDoc);if(d)shareDoc(d)});
 document.querySelectorAll('[data-download-doc]').forEach(b=>b.onclick=()=>{const d=db.docs.find(x=>x.id===b.dataset.downloadDoc);if(d)downloadDoc(d)});
 const imp=document.getElementById('importDrive');if(imp)imp.onclick=()=>openImportDrive();
 const saveSettings=document.getElementById('saveSettings');
 if(saveSettings)saveSettings.onclick=()=>{db.settings.familyName=document.getElementById('familyName').value.trim();

save();render();toast('Settings saved ✓')};
 const settingsBackup=document.getElementById('settingsBackup');
 if(settingsBackup)settingsBackup.onclick=openFileBackup;
 const mt=document.getElementById('masterTemplate');if(mt)mt.onclick=downloadMasterTemplate;
 const mf=document.getElementById('masterFile');if(mf)mf.onchange=()=>{if(mf.files[0])handleMasterFile(mf.files[0])};
 const me=document.getElementById('masterExecute');if(me)me.onclick=executeMasterImport;
 const ls=document.getElementById('lockSave');if(ls)ls.onclick=()=>setPinLock();
 const ln=document.getElementById('lockNow');if(ln)ln.onclick=()=>lockApp();
 const bon=document.getElementById('bioOn');if(bon)bon.onclick=()=>enableBiometric();
 const boff=document.getElementById('bioOff');if(boff)boff.onclick=()=>disableBiometric();
 const bt=document.getElementById('bioTest');if(bt)bt.onclick=async()=>{const r=await biometricAuthenticate();
  toast(r.ok?'Face unlock works ✓':('Face unlock: '+r.error));refreshBioStatus()};
 refreshBioStatus();
 const lo=document.getElementById('lockOff');if(lo)lo.onclick=async()=>{const pin=prompt('Enter current PIN to turn off lock');if(pin===null)return;
  if(await verifyPin(pin)){delete db.settings.lock;delete db.settings.biometric;saveLocal();render();toast('PIN lock off (face unlock off too)')}else toast('Wrong PIN')};
 prepareDrive();
 const dc=document.getElementById('driveConnect');if(dc)dc.onclick=ev=>backupAllToDrive(ev.currentTarget);
 const dbn=document.getElementById('driveBackupNow');if(dbn)dbn.onclick=ev=>backupAllToDrive(ev.currentTarget);
 const dr=document.getElementById('driveRestore');if(dr)dr.onclick=ev=>restoreFromDrive(ev.currentTarget);
 const dd=document.getElementById('driveDisconnect');if(dd)dd.onclick=()=>disconnectDrive();
 const dsf=document.getElementById('driveSyncFrom');if(dsf)dsf.onclick=ev=>syncFromDrive(ev.currentTarget);
 const dafa=document.getElementById('driveAllowFolderAccess');if(dafa)dafa.onclick=ev=>allowDriveFolderAccess(ev.currentTarget);
 const dcf=document.getElementById('driveCopyToFolders');if(dcf)dcf.onclick=ev=>copyFilesToSectionFolders(ev.currentTarget);
 const da=document.getElementById('driveAuto');if(da)da.onchange=()=>{driveState.autoBackupEnabled=da.checked;saveDriveState();toast('Auto backup '+(da.checked?'ON':'OFF'));if(da.checked)scheduleDriveAuto();render()};
 const pks=document.getElementById('pickerKeySave');if(pks)pks.onclick=()=>{driveState.pickerApiKey=document.getElementById('pickerApiKey').value.trim();saveDriveState();toast(driveState.pickerApiKey?'Picker API key saved':'Picker API key cleared')};
 const dcs=document.getElementById('driveClientSave');if(dcs)dcs.onclick=()=>{driveState.clientId=document.getElementById('driveClientId').value.trim();driveTokenClient=null;driveTokenClientFor='';driveMetaTokenClient=null;driveMetaTokenClientFor='';saveDriveState();prepareDrive();toast('Client ID saved')};
 bindSyncUI();
}
function showUndo(tr){const el=document.getElementById('toast');el.innerHTML='Deleted — in Trash 30 days. <button type="button" id="undoBtn" class="undobtn">Undo</button>';
 el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,6000);
 document.getElementById('undoBtn').onclick=()=>{if(!guardDelete())return;listForKind(tr.kind).push(tr.item);db.trash=db.trash.filter(x=>x.id!==tr.id);
  save();el.hidden=true;render();toast('Restored ✓')}}
function toggleBillPaid(id){if(permPreviewAs)return toast('👁️ Preview only');const b=db.bills.find(x=>x.id===id);if(!b)return;
 const rep=billRepeat(b),occ=billNextDue(b),occIso=isoOf(occ),ym=localToday().slice(0,7);
 b.paidMonths=b.paidMonths||[];b.paidOccurrences=b.paidOccurrences||[];
 if(billPaid(b)){let removedYm=ym,removedIso=occIso;
  if(rep==='monthly'){b.paidMonths=b.paidMonths.filter(x=>x!==ym)}
  else if(rep==='yearly'){const y=new Date().getFullYear();removedIso=isoOf(clampedDate(y,occ.getMonth(),occ.getDate()));
   b.paidOccurrences=b.paidOccurrences.filter(x=>+String(x).slice(0,4)!==y);
   b.paidYears=(b.paidYears||[]).filter(x=>x!==y);removedYm=removedIso.slice(0,7)}
  else{b.paidOnce=false;b.done=false;removedYm=occIso.slice(0,7)}
  if(canDelete())db.money=db.money.filter(m=>!(m.billId===b.id&&(m.billOccurrence===removedIso||m.billMonth===removedYm)));
  toast(canDelete()?'Marked not paid':'Marked not paid — money entry kept, only master can delete it')}
 else{if(rep==='monthly'){if(!b.paidMonths.includes(occIso.slice(0,7)))b.paidMonths.push(occIso.slice(0,7))}
  else if(rep==='yearly'){if(!b.paidOccurrences.includes(occIso))b.paidOccurrences.push(occIso)}
  else b.paidOnce=true;
  if(+b.amount>0&&confirm('Paid ✓ Add '+fmt(b.amount)+' expense entry in Money for '+b.name+'? Tap Cancel if you already added it — this avoids double counting.'))
   db.money.push({id:uid(),type:'expense',name:b.name,amount:+b.amount,category:b.category||'Other Expense',date:localToday(),emi:/loan/i.test(b.category||''),dueDay:b.dueDay||occ.getDate(),billId:b.id,billMonth:occIso.slice(0,7),billOccurrence:occIso});
  toast(rep==='monthly'?'Paid this month ✓':rep==='yearly'?'Paid — next reminder next year ✓':'Paid ✓')}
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
 db.bills.filter(b=>!(billRepeat(b)==='once'&&billPaid(b))&&billDueIn(b)<=billRemindDays(b)).forEach(b=>{try{new Notification('🧾 Bill due: '+b.name,{body:billAmtText(b)+' due '+billNextDue(b).toLocaleDateString('en-IN')})}catch{}})}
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
 const bio=db.settings.biometric?.enabled;
 o.innerHTML=`<div class="lockbox"><div class="lockicon">🏠🔒</div><h2>Family One locked</h2>
 ${bio?'<button type="button" class="primary" id="bioUnlockBtn">😀 Unlock with Face ID / fingerprint</button>':''}
 <p>${bio?'Or enter your PIN to open.':'Enter your PIN to open.'}</p><input id="unlockPin" type="password" inputmode="numeric" maxlength="8" placeholder="••••" autocomplete="current-password">
 <button type="button" class="primary" id="unlockBtn">Unlock with PIN</button><p id="lockMsg" class="hint"></p>
 <p class="hint">Forgot PIN? Your data and Google Drive backup are safe. Restore the backup on another phone/browser to access your records.</p></div>`;
 document.body.appendChild(o);const input=document.getElementById('unlockPin');setTimeout(()=>input.focus(),50);
 const tryUnlock=async()=>{if(await verifyPin(input.value.trim())){o.remove();armAutoLock();toast('Unlocked ✓')}
  else{document.getElementById('lockMsg').textContent='Wrong PIN — try again.';input.value='';input.focus()}};
 document.getElementById('unlockBtn').onclick=tryUnlock;
 input.addEventListener('keydown',e=>{if(e.key==='Enter')tryUnlock()});
 if(bio){const bb=document.getElementById('bioUnlockBtn');
  const tryBio=async()=>{const r=await biometricAuthenticate();
   if(r.ok){o.remove();armAutoLock();toast('Unlocked ✓')}
   else{const m=document.getElementById('lockMsg');if(m)m.textContent='Face unlock: '+r.error+' — use your PIN.'}};
  bb.onclick=tryBio;setTimeout(tryBio,350)}}
// ---- v26 Face unlock / fingerprint (PIN always stays as fallback) ----
// iPhone Safari / web: WebAuthn platform authenticator (Face ID/Touch ID).
// Android APK: native BiometricPrompt via window.AndroidBiometric bridge.
// This is a local unlock gate on this phone only: no server verification,
// credential id never leaves the phone (excluded from backup and sync).
const b64uEnc=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const b64uDec=str=>{str=String(str).replaceAll('-','+').replaceAll('_','/');while(str.length%4)str+='=';
 return Uint8Array.from(atob(str),c=>c.charCodeAt(0))};
const randBytes=n=>crypto.getRandomValues(new Uint8Array(n));
function androidBio(){return window.AndroidBiometric||null}
function biometricStatusText(){
 if(db.settings.biometric?.enabled)return 'Face unlock is ON for this phone. It is asked on open / Lock now; PIN works anytime.';
 if(androidBio()){try{const a=androidBio().isAvailable();
   return a==='yes'?'Fingerprint/face unlock is available on this Android phone. Set a PIN first, then enable it.'
    :'Fingerprint/face unlock not available here: '+a+'. PIN lock still works.'}catch(e){return 'Biometric check failed: '+e.message}}
 if(!window.isSecureContext)return 'Face unlock needs a secure (https) page. PIN lock still works.';
 if(!window.PublicKeyCredential||!navigator.credentials)return 'Face ID / Touch ID (WebAuthn) is not supported in this browser. On iPhone use Safari; PIN lock still works.';
 return 'Face ID / Touch ID can be enabled on this device. Set a PIN first, then enable it.'}
async function refreshBioStatus(){const el=document.getElementById('bioStatus');if(!el)return;
 el.textContent=biometricStatusText();
 if(!androidBio()&&window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable
    &&!db.settings.biometric?.enabled){
  try{const ok=await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
   if(!ok)el.textContent='No Face ID / Touch ID / fingerprint is set up on this device, or this browser cannot use it. Set it up in phone Settings first; PIN lock still works.'}catch{}}}
function bioError(e){const n=e?.name||'';
 if(n==='NotAllowedError')return 'cancelled or not allowed — tap the button and try again';
 if(n==='NotSupportedError')return 'not supported on this device/browser';
 if(n==='InvalidStateError')return 'already registered on this device';
 if(n==='SecurityError')return 'security error — open the app from its normal https address';
 return (e?.message||String(e))}
async function enableBiometric(){
 if(!db.settings.lock)return toast('Set a PIN first — face unlock needs PIN as backup');
 if(androidBio()){
  const a=(()=>{try{return androidBio().isAvailable()}catch(e){return e.message}})();
  if(a!=='yes')return toast('Face unlock not available: '+a);
  const r=await biometricAuthenticate();
  if(!r.ok)return toast('Face unlock not enabled: '+r.error);
  db.settings.biometric={enabled:true,method:'android',enabledAt:Date.now()};
  saveLocal();render();toast('Face unlock ON ✓');return}
 if(!window.isSecureContext)return toast('Face unlock needs https page');
 if(!window.PublicKeyCredential||!navigator.credentials)
  return toast('Face ID/Touch ID not supported in this browser — use Safari on iPhone');
 try{
  if(PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable
     &&!await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
   return toast('No Face ID/Touch ID set up on this device — set it up in phone Settings first');
  const cred=await navigator.credentials.create({publicKey:{
   challenge:randBytes(32),
   rp:{name:'Family One',id:location.hostname},
   user:{id:randBytes(16),name:'family-one',displayName:'Family One'},
   pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
   authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},
   timeout:60000,attestation:'none'}});
  if(!cred)return toast('Face unlock not enabled — no credential created');
  db.settings.biometric={enabled:true,method:'webauthn',credId:b64uEnc(cred.rawId),rpId:location.hostname,enabledAt:Date.now()};
  saveLocal();render();toast('Face unlock ON ✓');
 }catch(e){toast('Face unlock not enabled: '+bioError(e));refreshBioStatus()}}
async function disableBiometric(){
 const pin=prompt('Enter current PIN to turn off face unlock');if(pin===null)return;
 if(!await verifyPin(pin))return toast('Wrong PIN');
 delete db.settings.biometric;saveLocal();render();toast('Face unlock off')}
function biometricAuthenticate(){return new Promise(async resolve=>{
 const bio=db.settings.biometric||{};
 if(androidBio()||bio.method==='android'){
  if(!androidBio())return resolve({ok:false,error:'Android biometric bridge not found — update the app'});
  let done=false;const finish=(ok,error)=>{if(!done){done=true;resolve({ok,error})}};
  window.__androidBiometricResult=(ok,error)=>finish(!!ok,error||'cancelled');
  setTimeout(()=>finish(false,'timed out — try again'),90000);
  try{androidBio().authenticate()}catch(e){finish(false,e.message)}
  return}
 if(!window.PublicKeyCredential||!navigator.credentials)
  return resolve({ok:false,error:'Face ID/Touch ID not supported in this browser'});
 if(!bio.credId)return resolve({ok:false,error:'face unlock is not registered on this phone — enable it in Settings'});
 try{
  const cred=await navigator.credentials.get({publicKey:{
   challenge:randBytes(32),timeout:60000,userVerification:'required',
   rpId:bio.rpId||location.hostname,
   allowCredentials:[{type:'public-key',id:b64uDec(bio.credId),transports:['internal']}]}});
  resolve(cred?{ok:true}:{ok:false,error:'no credential returned'});
 }catch(e){resolve({ok:false,error:bioError(e)})}
})}

function openAdd(kind,editId,prefill){
 if(permPreviewAs)return toast('👁️ Preview only — exit preview to make changes');
 if(!permCardVisible(permCardForKind(kind)))return toast('🔒 This card is hidden by Master');
 const sheet=document.getElementById('sheet');
 const editing=editId?listForKind(kind).find(x=>x.id===editId):null;
 if(editing&&!permRecordVisible(kind,editing))return toast('🔒 This record is hidden by Master');
 const isCustom=String(kind).startsWith('custom:'),customSec=isCustom?sectionById(kind.slice(7)):null;
 let type=editing&&kind==='money'?(editing.type||'expense'):'expense';
 const titles={money:'Add money',people:'Add family member',docs:'Add document',reminders:'Add reminder',medical:'Add medical record',school:'Add school note',homework:'Add homework',bills:'Add bill / EMI',health:'Add health entry',growth:'Add growth measurement',vaccines:'Add vaccine',milestones:'Add milestone',memories:'Add memory'};
 sheet.innerHTML=`<div class="panel"><h2>${editing?'Edit':'Add'} ${isCustom?esc(customSec?customSec.name:'record'):titles[kind].replace(/^Add /,'')}</h2>
 ${kind==='money'?`<div class="seg"><button id="segE" class="${type==='expense'?'on':''}">Expense</button><button id="segI" class="${type==='income'?'on':''}">Income</button></div>
 <label id="fCatLabel">${type==='income'?'Income category':'Expense category'}</label>
  <select id="fCategory"><option value="">Select ${type} category</option>${moneyCats(type).map(c=>`<option ${editing&&editing.category===c?'selected':''}>${esc(c)}</option>`).join('')}${editing&&editing.category&&!moneyCats(type).includes(editing.category)?`<option selected>${esc(editing.category)}</option>`:''}<option value="__add_custom">+ Add custom category</option></select>
  <div id="fCategoryCustomBox" class="customcatbox" hidden><input id="fCategoryCustom" placeholder="New ${type} category name" maxlength="60" autocomplete="off">
  <div class="customcatbtns"><button type="button" class="primary" id="fCategoryCustomSave">Save category</button><button type="button" class="ghost" id="fCategoryCustomCancel">Cancel</button></div>
  <p class="hint" id="fCategoryCustomMsg" role="status" aria-live="polite"></p></div>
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
 :kind==='bills'?`<label>Bill / EMI / insurance name</label><input id="fName" value="${editing?esc(editing.name):''}" placeholder="e.g. Home loan EMI">
 <label>Amount ₹ (leave 0 if amount changes every time)</label><input id="fAmt" type="number" inputmode="numeric" min="0" value="${editing?esc(editing.amount):''}">
 <label>Repeat</label><select id="fBillRepeat">${[['monthly','Every month'],['yearly','Every year (insurance renewal)'],['once','One time only']].map(x=>`<option value="${x[0]}" ${(editing?billRepeat(editing):'monthly')===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select>
 <label>Due day every month (1–31, for monthly)</label><input id="fDueDay" type="number" min="1" max="31" inputmode="numeric" value="${editing?esc(editing.dueDay||1):'1'}">
 <label>Due date (for yearly / one time)</label><input id="fBillDueDate" type="date" value="${editing?esc(editing.dueDate||''):''}">
 <label>Category</label><select id="fBillCat">${[...BILL_CATS,...(editing&&editing.category&&!BILL_CATS.includes(editing.category)?[editing.category]:[])].map(c=>`<option ${editing&&editing.category===c?'selected':''}>${esc(c)}</option>`).join('')}</select>
 <label>Remind before due</label><select id="fBillRemind">${[0,1,3,7,15,30].map(d=>`<option value="${d}" ${(editing?billRemindDays(editing):3)===d?'selected':''}>${d===0?'On due day':d+' day(s) before'}</option>`).join('')}</select>
 <label>Note (optional)</label><input id="fBillNote" value="${editing?esc(editing.note||''):''}" placeholder="Optional">
 <p class="hint">Reminder shows on Home ${'3'} days before and on the due date (change above if needed). Marking paid will ask before adding an expense entry, so money is never counted twice.</p>`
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
 :kind==='health'?`<label>Family member</label>${memberSelect('fMember',editing?(editing.member||''):(prefill||healthMember()))}
 <label>Health item</label><select id="fHealthMetric">${Object.entries(HEALTH_METRICS).map(([m,meta])=>`<option value="${m}" ${editing&&editing.metric===m?'selected':''}>${meta.icon} ${meta.label} (${meta.unit})</option>`).join('')}</select>
 <div id="fHealthValueBox"><label id="fHealthValueLabel">Value</label><input id="fHealthValue" type="number" inputmode="decimal" step="any" min="0" value="${editing&&HEALTH_METRICS[editing.metric]?esc(editing.value):''}" placeholder="e.g. 5000 steps / 78.4 kg"></div>
 <div id="fHealthDateBox"><label>Date</label><input id="fHealthDate" type="date" value="${editing?esc(editing.date||''):localToday()}"></div>
 <div id="fHealthMonthBox" hidden><label>Month (one weight per month)</label><input id="fHealthMonth" type="month" value="${editing?esc(String(editing.date||localToday()).slice(0,7)):localToday().slice(0,7)}"></div>
 <label>Note (optional)</label><textarea id="fNote" rows="2" placeholder="Optional note">${editing?esc(editing.note||''):''}</textarea>
 <p class="hint">Steps are daily. Weight is monthly — saving again for the same month updates that month's weight. Sync will not overwrite your manual correction.</p>`
 :kind==='growth'?`<label>Child</label>${childSelect('fChild',editing?(editing.child||''):(prefill||growthChild()||'Harini'))}
 <label>Date of birth (for WHO percentile)</label><input id="fGrowthDob" type="date" value="${esc(growthProfile(editing?editing.child:(prefill||growthChild())).dob||'')}">
 <label>Boy / Girl (for WHO chart)</label><select id="fGrowthSex"><option value="">Select</option>${[['boy','Boy'],['girl','Girl']].map(x=>`<option value="${x[0]}" ${growthProfile(editing?editing.child:(prefill||growthChild())).sex===x[0]?'selected':''}>${x[1]}</option>`).join('')}</select>
 <label>Measurement date</label><input id="fGrowthDate" type="date" value="${editing?esc(editing.date||''):localToday()}">
 <label>Height (cm)</label><input id="fGrowthHeight" type="number" inputmode="decimal" step="0.1" min="0" value="${editing?esc(editing.heightCm||''):''}" placeholder="e.g. 76.0">
 <label>Weight (kg)</label><input id="fGrowthWeight" type="number" inputmode="decimal" step="0.1" min="0" value="${editing?esc(editing.weightKg||''):''}" placeholder="e.g. 9.6">
 <label>Head circumference (cm, optional)</label><input id="fGrowthHead" type="number" inputmode="decimal" step="0.1" min="0" value="${editing?esc(editing.headCm||''):''}" placeholder="e.g. 46.0">
 <p class="hint" id="fGrowthBmi"></p>
 <p class="hint big-hint">Photo / doctor report (optional): choose from phone to upload to Drive, or paste a Drive link below. One measurement per month — saving again for the same month updates it.</p>
 ${editing&&docLink(editing)?`<p class="fileinfo">📎 Saved attachment: ${esc(editing.fileName||'Open link')} — <a href="${esc(docLink(editing))}" target="_blank" rel="noopener" style="color:#f2c14e">Open</a>. Choosing a new file replaces it.</p>`:''}
 <div class="uploadgrid">
 <label class="uploadbtn" for="fFile" id="docPick">📁<b>Choose file</b><small>Report / photo</small></label>
 <label class="uploadbtn" for="fCamera" id="docCamera">📷<b>Take photo</b><small>Use camera now</small></label></div>
 <input class="fileinput" id="fFile" type="file" accept="*/*">
 <input class="fileinput" id="fCamera" type="file" accept="image/*" capture="environment">
 <p id="fFileInfo" class="fileinfo" role="status" aria-live="polite">No file chosen. You can save without an attachment.</p>
 <button type="button" class="ghost" id="fFileRemove" hidden>Remove chosen file</button>
 <label>Or paste Google Drive link (optional)</label>
 <input id="fLink" inputmode="url" placeholder="https://drive.google.com/…" value="${editing?esc(docLink(editing)):''}">
 <label>Note</label><textarea id="fNote" rows="2" placeholder="Optional note">${editing?esc(editing.note||''):''}</textarea>
 <p id="docStatus" role="status" aria-live="polite" class="hint"></p>`
 :kind==='vaccines'||kind==='milestones'?`<label>Child</label>${childSelect('fChild',editing?(editing.child||''):(prefill||growthChild()||'Harini'))}
 <label>${kind==='vaccines'?'Vaccine name':'Milestone'}</label><input id="fName" value="${editing?esc(editing.name||''):''}" placeholder="${kind==='vaccines'?'e.g. MR-1':'e.g. Walks alone'}">
 <label>Age</label><input id="fGrowthAgeLabel" value="${editing?esc(editing.ageLabel||''):''}" placeholder="e.g. 9 months">
 ${kind==='vaccines'?`<label>Due date</label><input id="fGrowthDue" type="date" value="${editing?esc(editing.dueDate||''):''}">`:''}
 <label class="toggle"><input type="checkbox" id="fGrowthDone" ${editing&&editing.done?'checked':''}> Done</label>
 <label>Done date</label><input id="fGrowthDoneDate" type="date" value="${editing?esc(editing.doneDate||''):''}">
 <label>Note</label><textarea id="fNote" rows="2" placeholder="Optional note">${editing?esc(editing.note||''):''}</textarea>`
:kind==='memories'?`<label>Caption</label><input id="fName" value="${editing?esc(memCaption(editing)):''}" placeholder="e.g. Harini birthday at home">
 <label>Date</label><input id="fMemDate" type="date" value="${editing?esc(editing.date||''):localToday()}">
 <label>Place (optional)</label><input id="fPlace" value="${editing?esc(editing.place||''):''}" placeholder="e.g. Kanchipuram / Temple / School">
 <label>Who is in this memory?</label><div class="mempeople">${[...new Set([...(db.people||[]).map(x=>x.name),...MEMBERS.filter(x=>x!=='Other'),...(editing?memPeople(editing):[])].filter(Boolean))].map(n=>`<label><input type="checkbox" name="memPersonChk" value="${esc(n)}" ${editing&&memPeople(editing).some(x=>canonKey(x)===canonKey(n))?'checked':''}> ${esc(n)}</label>`).join('')}</div>
 <label>Album / event</label><select id="fMemAlbum">${[...new Set([...MEM_ALBUMS,...(db.memories||[]).map(m=>m.album).filter(Boolean),...(editing&&editing.album?[editing.album]:[])])].map(a=>`<option ${editing&&editing.album===a?'selected':''}>${esc(a)}</option>`).join('')}<option value="__custom">+ New album…</option></select>
 <input id="fMemAlbumCustom" placeholder="New album name" hidden>
 <label>Tags (comma separated, optional)</label><input id="fMemTags" value="${editing?esc(memTags(editing).join(', ')):''}" placeholder="e.g. birthday, cake, home">
 <p class="hint big-hint">${editing?'Choose new photo(s) to replace, or keep the saved photo.':'Choose one or many photos. Originals upload to Google Drive → Family One → Memories; the app keeps a small thumbnail.'}</p>
 ${editing&&memThumbSrc(editing)?`<div class="memchosen"><img src="${esc(memThumbSrc(editing))}" alt="Saved photo"></div><p class="fileinfo">📎 Saved photo${editing.fileName?': '+esc(editing.fileName):''}${docLink(editing)?' — <a href="'+esc(docLink(editing))+'" target="_blank" rel="noopener" style="color:#f2c14e">Open in Drive</a>':''}</p>`:''}
 <div class="uploadgrid">
 <label class="uploadbtn" for="fMemFiles" id="memPick">🖼️<b>Choose photos</b><small>One or many from phone</small></label>
 <label class="uploadbtn" for="fMemCamera" id="memCameraBtn">📷<b>Take photo</b><small>Use camera now</small></label></div>
 <input class="fileinput" id="fMemFiles" type="file" accept="image/*" multiple>
 <input class="fileinput" id="fMemCamera" type="file" accept="image/*" capture="environment">
 <div class="memchosen" id="memChosen"></div>
 <p id="fFileInfo" class="fileinfo" role="status" aria-live="polite">${editing?'No new photo chosen. Saved photo stays.':'No photo chosen yet.'}</p>
 <button type="button" class="ghost" id="fFileRemove" hidden>Remove chosen photos</button>
 <label>Or paste Google Drive photo link</label>
 <input id="fLink" inputmode="url" placeholder="https://drive.google.com/…" value="${editing?esc(docLink(editing)):''}">
 <label class="toggle"><input type="checkbox" id="fMemShared" ${!editing||editing.shared!==false?'checked':''}> Share with family members I invited</label>
 <label class="toggle"><input type="checkbox" id="fMemOtd" ${!editing||editing.onThisDay!==false?'checked':''}> Show in “On this day” reminder</label>
 <label class="toggle"><input type="checkbox" id="fMemFeatured" ${editing&&editing.featured?'checked':''}> ⭐ Featured photo (gold border)</label>
 <label>Note (optional)</label><textarea id="fNote" rows="2" placeholder="Optional note">${editing?esc(editing.note||''):''}</textarea>
 <p id="docStatus" role="status" aria-live="polite" class="hint"></p>
 <p class="privacywarn">🔒 Original photo stays in your Google Drive. Deleting this memory later will not delete the Drive photo.</p>`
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
 :isCustom?`<label>Name</label><input id="fName" value="${editing?esc(editing.name):''}" placeholder="e.g. Nexon EV RC / Home loan / Sale deed">
 <label>Whose record?</label><select id="fOwner">${OWNERS.map(o=>`<option ${((editing?.owner)||prefill||'Family')===o||(o==='Other'&&((editing&&editing.owner&&!OWNERS.includes(editing.owner))||(!editing&&prefill&&!OWNERS.includes(prefill))))?'selected':''}>${o}</option>`).join('')}</select>
 <input id="fOwnerCustom" placeholder="Custom owner name" value="${editing&&editing.owner&&!OWNERS.includes(editing.owner)?esc(editing.owner):(!editing&&prefill&&!OWNERS.includes(prefill)?esc(prefill):'')}" ${(editing&&editing.owner&&!OWNERS.includes(editing.owner))||(!editing&&prefill&&!OWNERS.includes(prefill))?'':'hidden'}>
 <label>Date (optional)</label><input id="fDate" type="date" value="${editing?esc(editing.date||''):''}">
 <label>Expiry / renewal date (optional)</label><input id="fExpiry" type="date" value="${editing?esc(editing.expiryDate||''):''}">
 <label>Amount ₹ (optional)</label><input id="fAmt" type="number" inputmode="numeric" value="${editing&&editing.amount?esc(editing.amount):''}">
 <p class="hint big-hint">Upload file/photo (optional): it will go to Drive folder <b>Family One / ${esc(customSec?customSec.name:'Section')}</b>${customSec&&customSec.driveFolderId?' ✓':' — folder will be created when Drive is connected'}.</p>
 ${editing&&docLink(editing)?`<p class="fileinfo">📎 Saved file: ${esc(editing.fileName||'Open link')} — <a href="${esc(docLink(editing))}" target="_blank" rel="noopener" style="color:#f2c14e">Open</a>. Choosing a new file replaces the link; the old Drive file is not deleted.</p>`:''}
 <div class="uploadgrid">
 <label class="uploadbtn" for="fFile" id="docPick">📁<b>Choose file</b><small>PDF / photo / any file</small></label>
 <label class="uploadbtn" for="fCamera" id="docCamera">📷<b>Take photo</b><small>Use camera now</small></label></div>
 <input class="fileinput" id="fFile" type="file" accept="*/*">
 <input class="fileinput" id="fCamera" type="file" accept="image/*" capture="environment">
 <p id="fFileInfo" class="fileinfo" role="status" aria-live="polite">No file chosen. You can save with link/note only.</p>
 <button type="button" class="ghost" id="fFileRemove" hidden>Remove chosen file</button>
 <label>Or paste Google Drive / document link (optional)</label>
 <input id="fLink" inputmode="url" placeholder="https://drive.google.com/…" value="${editing?esc(docLink(editing)):''}">
 <label>Note</label><textarea id="fNote" rows="2" placeholder="Optional note">${editing?esc(editing.note||''):''}</textarea>
 <p id="docStatus" role="status" aria-live="polite" class="hint"></p>
 <p class="privacywarn">🔒 Do not type passwords, OTPs or full bank/card numbers here. Deleting this record later will not delete the Drive file.</p>`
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
 ${permVisFormHtml(kind,editing)}
 <div class="sheetfoot"><button class="primary" id="fSave">${editing?'Save changes':'Save'}</button><button class="ghost" id="fCancel">Cancel</button></div></div>`;
 sheet.hidden=false;document.body.classList.add('sheetopen');const panel=sheet.querySelector('.panel');if(panel)panel.scrollTop=0;prepareDrive();
 const close=()=>{sheet.hidden=true;document.body.classList.remove('sheetopen')};
 document.getElementById('fCancel').onclick=close;
 if(kind==='growth'){const updBmi=()=>{const h=+document.getElementById('fGrowthHeight').value,w=+document.getElementById('fGrowthWeight').value;
   const el=document.getElementById('fGrowthBmi');
   if(el)el.textContent=(h>0&&w>0)?'BMI auto: '+(w/Math.pow(h/100,2)).toFixed(1):''};
  document.getElementById('fGrowthHeight').oninput=updBmi;
  document.getElementById('fGrowthWeight').oninput=updBmi;updBmi();
  const cs=document.getElementById('fChild');
  if(cs)cs.addEventListener('change',()=>{const prof=growthProfile(memberValue('fChild'));
   document.getElementById('fGrowthDob').value=prof.dob||'';
   document.getElementById('fGrowthSex').value=prof.sex||''})}
 if(kind==='health'){const ms=document.getElementById('fHealthMetric');
  const syncHealthForm=()=>{const monthly=ms.value==='weight';
   document.getElementById('fHealthValueLabel').textContent='Value ('+HEALTH_METRICS[ms.value].unit+(monthly?' · monthly':' · daily')+')';
   document.getElementById('fHealthDateBox').hidden=monthly;
   document.getElementById('fHealthMonthBox').hidden=!monthly};
  ms.onchange=syncHealthForm;syncHealthForm()}
 if(kind==='money'){const e=document.getElementById('segE'),i=document.getElementById('segI'),
   catSel=document.getElementById('fCategory'),catCustom=document.getElementById('fCategoryCustom'),
   catLabel=document.getElementById('fCatLabel'),nameEl=document.getElementById('fName');
  const catBox=document.getElementById('fCategoryCustomBox'),
   catMsg=document.getElementById('fCategoryCustomMsg');let prevCat=catSel.value||'';
  const fillCats=(keep)=>{const cur=keep!==undefined?keep:(catSel.value==='__add_custom'?prevCat:catSel.value);
   catLabel.textContent=(type==='income'?'Income':'Expense')+' category';
   catSel.innerHTML='<option value="">Select '+type+' category</option>'+moneyCats(type).map(c=>'<option>'+esc(c)+'</option>').join('')
    +(cur&&!moneyCats(type).includes(cur)?'<option selected>'+esc(cur)+'</option>':'')
    +'<option value="__add_custom">+ Add custom category</option>';
   catSel.value=cur||'';prevCat=catSel.value;catBox.hidden=true;catCustom.value='';catMsg.textContent=''};
  catSel.onchange=()=>{if(catSel.value==='__add_custom'){catBox.hidden=false;catMsg.textContent='';catCustom.focus();return}
   prevCat=catSel.value;catBox.hidden=true;
   if(catSel.value&&(!nameEl.value.trim()||moneyCats('income').includes(nameEl.value.trim())||moneyCats('expense').includes(nameEl.value.trim())))nameEl.value=catSel.value};
  document.getElementById('fCategoryCustomCancel').onclick=()=>{catBox.hidden=true;catCustom.value='';catMsg.textContent='';catSel.value=prevCat||''};
  document.getElementById('fCategoryCustomSave').onclick=()=>{const clean=catCustom.value.trim();
   if(!clean){catMsg.textContent='Enter a category name first.';catCustom.focus();return}
   const existing=moneyCats(type).find(c=>c.toLowerCase()===clean.toLowerCase());
   if(existing){fillCats(existing);toast('Category already exists: '+existing);return}
   const saved=ensureCustomMoneyCat(type,clean);save();fillCats(saved);toast('Category saved: '+saved)};
  e.onclick=()=>{type='expense';e.classList.add('on');i.classList.remove('on');fillCats()};
  i.onclick=()=>{type='income';i.classList.add('on');e.classList.remove('on');fillCats()}}
 let chosenFile=null;
 [['fMember'],['fChild']].forEach(([id])=>{const sel=document.getElementById(id),cust=document.getElementById(id+'Custom');
  if(sel&&cust){if(sel.value==='Other')cust.hidden=false;
   sel.onchange=()=>{cust.hidden=sel.value!=='Other';if(!cust.hidden)cust.focus()}}});
 if(isCustom){const os=document.getElementById('fOwner'),oc=document.getElementById('fOwnerCustom');
  if(os&&oc)os.onchange=()=>{oc.hidden=os.value!=='Other';if(!oc.hidden)oc.focus()}}
 if(kind==='docs'||kind==='medical'||kind==='school'||kind==='growth'||isCustom){
  const fi=document.getElementById('fFile'),fc=document.getElementById('fCamera'),
   info=document.getElementById('fFileInfo'),rm=document.getElementById('fFileRemove'),
   saveBtn=document.getElementById('fSave');
  const setFile=f=>{chosenFile=f||null;
   info.textContent=chosenFile?('Chosen: '+chosenFile.name+' ('+fmtSize(chosenFile.size)+') — will upload to your Google Drive.')
    :'No file chosen. PDF, photo or any file from your phone.';
   rm.hidden=!chosenFile;
   saveBtn.textContent=chosenFile?'☁️ Upload to Drive & Save':(kind==='medical'?'Save medical record':kind==='school'?'Save school note':kind==='growth'?'Save measurement':isCustom?'Save record':'Save document');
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
  saveBtn.textContent=kind==='medical'?'Save medical record':kind==='school'?'Save school note':kind==='growth'?'Save measurement':isCustom?'Save record':'Save document'}

 let memFiles=[];
 if(kind==='memories'){
  const fi=document.getElementById('fMemFiles'),fc=document.getElementById('fMemCamera'),
   info=document.getElementById('fFileInfo'),rm=document.getElementById('fFileRemove'),
   chosen=document.getElementById('memChosen'),saveBtn=document.getElementById('fSave'),
   albumSel=document.getElementById('fMemAlbum'),albumCustom=document.getElementById('fMemAlbumCustom');
  albumSel.onchange=()=>{albumCustom.hidden=albumSel.value!=='__custom';if(!albumCustom.hidden)albumCustom.focus()};
  const setMemFiles=files=>{memFiles=[...(files||[])].filter(f=>f&&/^image\//.test(f.type||'image/'));
   chosen.innerHTML='';memFiles.slice(0,12).forEach(f=>{const img=document.createElement('img');
    img.alt=f.name;img.src=URL.createObjectURL(f);chosen.appendChild(img)});
   info.textContent=memFiles.length?(memFiles.length+' photo(s) chosen — will upload to Google Drive → Family One → Memories.')
    :(editing?'No new photo chosen. Saved photo stays.':'No photo chosen yet.');
   rm.hidden=!memFiles.length;
   saveBtn.textContent=memFiles.length?'☁️ Upload to Drive & Save memory':(editing?'Save changes':'Save memory')};
  document.getElementById('memPick').addEventListener('click',()=>{fi.value=''});
  document.getElementById('memCameraBtn').addEventListener('click',()=>{fc.value=''});
  fi.onchange=()=>setMemFiles(fi.files);fc.onchange=()=>setMemFiles(fc.files);
  rm.onclick=()=>{fi.value='';fc.value='';setMemFiles([])};
  saveBtn.textContent=editing?'Save changes':'Save memory'}
 function saveMemory(){
  const caption=document.getElementById('fName').value.trim();
  if(!caption)return toast('Enter a caption');
  const linkRaw=document.getElementById('fLink').value.trim(),link=safeLink(linkRaw);
  if(linkRaw&&!link)return toast('Enter a valid link');
  if(!editing&&!memFiles.length&&!link)return toast('Choose a photo or paste a Drive link');
  let album=document.getElementById('fMemAlbum').value;
  if(album==='__custom'){album=document.getElementById('fMemAlbumCustom').value.trim();
   if(!album)return toast('Enter the new album name')}
  const vals={name:caption,caption,date:document.getElementById('fMemDate').value||localToday(),
   place:document.getElementById('fPlace').value.trim(),
   people:[...document.querySelectorAll('input[name="memPersonChk"]:checked')].map(x=>x.value),
   album,tags:document.getElementById('fMemTags').value.split(',').map(t=>t.trim().replace(/^#/,'')).filter(Boolean),
   shared:document.getElementById('fMemShared').checked,
   onThisDay:document.getElementById('fMemOtd').checked,
   featured:document.getElementById('fMemFeatured').checked,
   note:document.getElementById('fNote').value.trim(),updatedAt:Date.now()};
  const finishList=atts=>{
   if(editing){Object.assign(editing,vals,atts[0]||{});
    atts.slice(1).forEach(att=>db.memories.unshift({id:uid(),...vals,...att,createdAt:Date.now()}))}
   else atts.forEach(att=>db.memories.unshift({id:uid(),...vals,...att,createdAt:Date.now()}));
   save();close();screen='memories';render();
   toast(atts.length>1?atts.length+' memories saved ✓':'Memory saved ✓')};
  if(!memFiles.length){
   if(editing&&link===docLink(editing))finishList([{}]);
   else finishList([{link,driveLink:link,driveFileId:parseDriveId(link)||'',
     ...(editing?{}:{thumb:'',thumbW:0,thumbH:0,fileName:'',source:'manual-link'})}]);
   return}
  const btn=document.getElementById('fSave'),status=document.getElementById('docStatus');
  btn.disabled=true;btn.textContent='Opening Google sign-in…';
  status.textContent='Opening Google sign-in… choose your account.';
  let tokenPromise;
  try{tokenPromise=ensureTokenFromTap()}
  catch(e){btn.disabled=false;btn.textContent='☁️ Upload to Drive & Save memory';
   status.textContent='Google sign-in is ready now. Tap Upload again.';return}
  tokenPromise.then(async()=>{
   const folderId=await ensureBuiltinDriveFolder('memories').catch(()=> '');
   const atts=[];
   for(let i=0;i<memFiles.length;i++){
    const f=memFiles[i];
    btn.textContent='Uploading '+(i+1)+' of '+memFiles.length+'…';
    status.textContent='Uploading '+f.name+' to Google Drive → Family One → Memories…';
    const thumb=await memMakeThumb(f);
    const meta=await uploadDocumentToDrive(f,folderId||'');
    atts.push({link:meta.webViewLink||link,driveLink:meta.webViewLink||'',driveFileId:meta.id,
     driveFolderId:folderId||'',fileName:meta.name||f.name,mimeType:meta.mimeType||f.type||'',
     size:+meta.size||f.size||0,uploadedAt:Date.now(),source:'drive-upload',...thumb})}
   finishList(atts)})
  .catch(e=>{btn.disabled=false;btn.textContent='☁️ Upload to Drive & Save memory';
   status.textContent=friendlyDriveError(e)+' Tap Upload to retry, or remove photos and save a Drive link only.';
   toast('Upload failed')})}
 function saveGrowthCheck(kind){
  const name=document.getElementById('fName').value.trim();
  if(!name)return toast(kind==='vaccines'?'Enter vaccine name':'Enter milestone');
  const done=document.getElementById('fGrowthDone').checked;
  const vals={name,child:memberValue('fChild'),
   ageLabel:document.getElementById('fGrowthAgeLabel').value.trim(),
   dueDate:kind==='vaccines'?(document.getElementById('fGrowthDue').value||''):'',
   done,doneDate:done?(document.getElementById('fGrowthDoneDate').value||localToday()):'',
   note:document.getElementById('fNote').value.trim(),updatedAt:Date.now()};
  if(!vals.child)return toast('Select child');
  if(editing)Object.assign(editing,vals);
  else db[kind].push({id:uid(),...vals,createdAt:Date.now()});
  growthSettings().child=vals.child;growthView=kind;
  save();close();screen='growth';render();toast(editing?'Updated ✓':'Saved ✓')}
 function saveGrowth(){
  const child=memberValue('fChild');if(!child)return toast('Select child');
  const date=document.getElementById('fGrowthDate').value||localToday();
  const heightCm=+document.getElementById('fGrowthHeight').value||'';
  const weightKg=+document.getElementById('fGrowthWeight').value||'';
  const headCm=+document.getElementById('fGrowthHead').value||'';
  if(!heightCm&&!weightKg)return toast('Enter height or weight');
  if(heightCm&&(heightCm<20||heightCm>220))return toast('Check height in cm');
  if(weightKg&&(weightKg<0.5||weightKg>150))return toast('Check weight in kg');
  if(headCm&&(headCm<20||headCm>80))return toast('Check head size in cm');
  const linkRaw=document.getElementById('fLink').value.trim(),link=safeLink(linkRaw);
  if(linkRaw&&!link)return toast('Enter a valid link');
  const dob=document.getElementById('fGrowthDob').value||'';
  const sex=document.getElementById('fGrowthSex').value||'';
  const gs=growthSettings();gs.child=child;
  gs.profiles[canonKey(child)]={name:child,dob,sex};
  const person=(db.people||[]).find(p=>personMatches(p,child));
  if(person&&dob&&!person.dob)person.dob=dob;
  const vals={name:child+' growth — '+healthMonthLabel(date.slice(0,7)),child,date,
   heightCm,weightKg,headCm,note:document.getElementById('fNote').value.trim(),updatedAt:Date.now()};
  const finish=att=>{
   const month=date.slice(0,7);
   const existing=(db.growth||[]).find(x=>canonKey(x.child||'')===canonKey(child)&&String(x.date).slice(0,7)===month&&(!editing||x.id!==editing.id));
   if(existing){Object.assign(existing,vals,att||{});
    if(editing)db.growth=db.growth.filter(x=>x.id!==editing.id)}
   else if(editing)Object.assign(editing,vals,att||{});
   else db.growth.push({id:uid(),...vals,...(att||{}),createdAt:Date.now()});
   save();close();screen='growth';growthView='dashboard';render();
   toast(existing?'Monthly measurement updated ✓':'Growth measurement saved ✓')};
  if(!chosenFile){
   if(editing&&link!==docLink(editing))
    finish({link,driveLink:link,driveFileId:parseDriveId(link)||'',fileName:link?editing.fileName||'':''});
   else finish(editing?{}:{link,driveLink:link,driveFileId:parseDriveId(link)||''});
   return}
  const btn=document.getElementById('fSave'),status=document.getElementById('docStatus');
  btn.disabled=true;btn.textContent='Opening Google sign-in…';
  status.textContent='Opening Google sign-in… choose your account.';
  let tokenPromise;
  try{tokenPromise=ensureTokenFromTap()}
  catch(e){btn.disabled=false;btn.textContent='☁️ Upload to Drive & Save';
   status.textContent='Google sign-in is ready now. Tap Upload again.';return}
  tokenPromise.then(async()=>{
   btn.textContent='Uploading to Google Drive…';
   status.textContent='Uploading '+chosenFile.name+' to your Google Drive…';
   const meta=await uploadDocumentToDrive(chosenFile);
   finish({link:meta.webViewLink||link,driveLink:meta.webViewLink||'',driveFileId:meta.id,
    fileName:meta.name||chosenFile.name,mimeType:meta.mimeType||chosenFile.type||'',
    size:+meta.size||chosenFile.size||0,uploadedAt:Date.now()})})
  .catch(e=>{btn.disabled=false;btn.textContent='☁️ Upload to Drive & Save';
   status.textContent=friendlyDriveError(e)+' Tap Upload to retry, or remove the file and save without attachment.';
   toast('Upload failed')})}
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
 function saveCustom(){
  const name=document.getElementById('fName').value.trim();
  if(!name&&!chosenFile)return toast('Enter name');
  const linkRaw=document.getElementById('fLink').value.trim(),link=safeLink(linkRaw);
  if(linkRaw&&!link)return toast('Enter a valid link');
  let owner=document.getElementById('fOwner').value;
  if(owner==='Other')owner=document.getElementById('fOwnerCustom').value.trim()||'Other';
  const vals={name:name||chosenFile.name.replace(/\.[^.]+$/,''),owner,
   date:document.getElementById('fDate').value||'',expiryDate:document.getElementById('fExpiry').value||'',
   amount:+document.getElementById('fAmt').value||'',note:document.getElementById('fNote').value.trim()};
  if(!chosenFile){
   if(editing){const linkChanged=link!==docLink(editing);Object.assign(editing,vals);
    if(linkChanged){editing.link=link;editing.driveLink=link;editing.driveFileId=parseDriveId(link)||'';
     if(!editing.driveFileId)editing.fileName=''}
    save();close();render();toast('Record updated ✓');return}
   customList(kind.slice(7)).unshift({id:uid(),...vals,link,driveLink:link,
    driveFileId:parseDriveId(link)||'',createdAt:Date.now()});
   save();close();render();toast('Saved ✓');return}
  const btn=document.getElementById('fSave'),status=document.getElementById('docStatus');
  btn.disabled=true;btn.textContent='Opening Google sign-in…';
  status.textContent='Opening Google sign-in… upload will go to Family One / '+(customSec?customSec.name:'Section')+' in Drive.';
  let tokenPromise;
  try{tokenPromise=ensureTokenFromTap()}
  catch(e){btn.disabled=false;btn.textContent='☁️ Upload to Drive & Save';
   status.textContent='Google sign-in is ready now. Tap Upload again.';return}
  tokenPromise.then(async()=>{
   btn.textContent='Creating section folder…';
   const folderId=customSec?await ensureSectionDriveFolder(customSec).catch(()=> ''):'';
   btn.textContent='Uploading to Google Drive…';
   status.textContent='Uploading '+chosenFile.name+' to Family One / '+(customSec?customSec.name:'Section')+'…';
   const meta=await uploadDocumentToDrive(chosenFile,folderId||'');
   const att={link:meta.webViewLink||link,driveLink:meta.webViewLink||'',driveFileId:meta.id,
    fileName:meta.name||chosenFile.name,mimeType:meta.mimeType||chosenFile.type||'',
    size:+meta.size||chosenFile.size||0,uploadedAt:Date.now(),driveFolderId:folderId||''};
   if(editing)Object.assign(editing,vals,att);
   else customList(kind.slice(7)).unshift({id:uid(),...vals,...att,createdAt:Date.now()});
   save();close();render();toast('Uploaded to Drive folder ✓ Family One / '+(customSec?customSec.name:''))})
  .catch(e=>{btn.disabled=false;btn.textContent='☁️ Upload to Drive & Save';
   const msg=String(e&&e.message||e).includes('gis_just_loaded')
    ?'Google sign-in is ready now. Tap Upload again.':friendlyDriveError(e);
   status.textContent=msg+' Tap Upload to retry, or remove the file and save link/note only.';
   toast('Upload failed')})}
 document.getElementById('fSave').onclick=()=>{
  if(kind==='health'){const member=memberValue('fMember')||healthMember(),
   metric=document.getElementById('fHealthMetric').value,
   month=document.getElementById('fHealthMonth')?.value||localToday().slice(0,7),
   date=metric==='weight'?month+'-01':(document.getElementById('fHealthDate').value||localToday());
   if(metric==='weight'&&!/^\d{4}-\d{2}$/.test(month))return toast('Choose the weight month');
   if(!HEALTH_METRICS[metric])return toast('Choose Steps or Weight');const value=+document.getElementById('fHealthValue').value;
   if(!(value>=0)||value===''||isNaN(value))return toast('Enter a valid health value');
   if(metric!=='steps'&&!(value>0))return toast('Enter a value more than 0');
   const vals={name:HEALTH_METRICS[metric].label+' — '+healthFmt(metric,value),member,metric,value,
    unit:HEALTH_METRICS[metric].unit,date,note:document.getElementById('fNote').value.trim(),
    source:editing&&editing.externalId?'Manual correction':'Manual',manualCorrected:!!(editing&&editing.externalId),updatedAt:Date.now()};
   if(editing)Object.assign(editing,vals);
   else if(metric==='weight'){const ex=healthWeightForMonth(member,month);
    const hadExternal=db.health.some(x=>x&&x.metric==='weight'&&canonKey(x.member||'Seenu')===canonKey(member)&&healthMonthKey(x.date)===month&&x.externalId);
    if(ex)Object.assign(ex,vals,{source:hadExternal?'Manual correction':'Manual',manualCorrected:hadExternal});
    else db.health.push({id:uid(),...vals,createdAt:Date.now()})}
   else{const ex=db.health.find(x=>healthKey(x)===healthKey(vals));
    if(ex)Object.assign(ex,vals,{source:ex.externalId?'Manual correction':'Manual',manualCorrected:!!ex.externalId});
    else db.health.push({id:uid(),...vals,createdAt:Date.now()})}
   healthSettings().member=member;save();close();screen='health';healthView='dashboard';render();toast(metric==='weight'?'Monthly weight saved ✓':'Health entry saved ✓');return}
  if(kind==='growth'){saveGrowth();return}
  if(kind==='vaccines'||kind==='milestones'){saveGrowthCheck(kind);return}
  if(kind==='memories'){saveMemory();return}
  if(kind==='docs'){saveDocument();return}
  if(kind==='medical'){saveMedical();return}
  if(kind==='school'){saveSchool();return}
  const name=document.getElementById('fName').value.trim();if(!name)return toast('Enter name');
  if(kind==='money'){const amt=+document.getElementById('fAmt').value;if(!(amt>0))return toast('Enter amount more than 0');
   let category=document.getElementById('fCategory').value;
   if(category==='__add_custom')return toast('Tap Save category first, or Cancel');
   if(category)category=ensureCustomMoneyCat(type,category);
   const vals={type,name,category,amount:amt,date:document.getElementById('fDate').value||localToday(),
    emi:document.getElementById('fEmi').checked||/loan EMI/i.test(category),dueDay:+document.getElementById('fDate').value.slice(8)||1};
   if(editing)Object.assign(editing,vals);else db.money.push({id:uid(),...vals})}
  else if(kind==='reminders'){const vals={name,when:document.getElementById('fNote').value.trim(),
    date:document.getElementById('fRemDate').value,time:document.getElementById('fRemTime').value,
    repeat:document.getElementById('fRepeat').value,remindBefore:document.getElementById('fRemindBefore').value,
    assignee:document.getElementById('fAssignee').value};
   if(editing)Object.assign(editing,vals);else db.reminders.push({id:uid(),...vals,done:false})}
  else if(kind==='bills'){const amt=+document.getElementById('fAmt').value||0;if(amt<0)return toast('Enter amount 0 or more');
   const repeat=document.getElementById('fBillRepeat').value,dueDate=document.getElementById('fBillDueDate').value;
   if(repeat!=='monthly'&&!/^\d{4}-\d{2}-\d{2}$/.test(dueDate))return toast('Choose the due date');
   const vals={name,amount:amt,repeat,dueDate:repeat==='monthly'?'':dueDate,
    dueDay:repeat==='monthly'?Math.min(31,Math.max(1,+document.getElementById('fDueDay').value||1)):+dueDate.slice(8),
    category:document.getElementById('fBillCat').value,remindDays:+document.getElementById('fBillRemind').value,
    note:document.getElementById('fBillNote').value.trim()};
   if(editing)Object.assign(editing,vals);else db.bills.push({id:uid(),...vals,paidMonths:[],paidOccurrences:[]})}
  else if(kind==='homework'){const linkRaw=document.getElementById('fLink').value.trim(),link=safeLink(linkRaw);
   if(linkRaw&&!link)return toast('Enter a valid link');
   const vals={name,task:name,child:memberValue('fChild'),date:document.getElementById('fHwDate').value||localToday(),
    subject:document.getElementById('fSubject').value.trim(),dueDate:document.getElementById('fHwDue').value||document.getElementById('fHwDate').value||localToday(),
    repeat:document.getElementById('fHwRepeat').value,link,driveLink:link,driveFileId:parseDriveId(link)||'',
    note:document.getElementById('fNote').value.trim()};
   if(editing)Object.assign(editing,vals);else db.homework.unshift({id:uid(),...vals,done:false,createdAt:Date.now()})}
  else if(isCustom){saveCustom();return}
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
 permInstallVisSave(kind,editing);
}
function openAddSection(){
 if(!permIsMasterViewer())return toast('🔒 Only Master can create sections');
 const sheet=document.getElementById('sheet');
 sheet.innerHTML=`<div class="panel"><h2>➕ New section</h2>
 <p class="hint">Create any section you need — it appears as a card on Home. If Google Drive is connected, a same-name folder is created inside <b>Family One</b> in Drive and uploads in this section go there. If Drive is not connected, the folder stays pending and is created when you connect. Importing an Excel sheet with a new name also creates its section and Drive folder.</p>
 <label>Section name</label><input id="secName" maxlength="40" placeholder="e.g. Vehicles / Loans / Property / Gold">
 <label>Icon (emoji, optional)</label><input id="secIcon" maxlength="4" placeholder="📂">
 <div class="sheetfoot"><button class="primary" id="secSave">Create section</button><button class="ghost" id="secCancel">Cancel</button></div></div>`;
 sheet.hidden=false;document.body.classList.add('sheetopen');
 const close=()=>{sheet.hidden=true;document.body.classList.remove('sheetopen')};
 document.getElementById('secCancel').onclick=close;
 document.getElementById('secSave').onclick=()=>{
  const name=document.getElementById('secName').value.trim();
  if(!name)return toast('Enter section name');
  const icon=document.getElementById('secIcon').value.trim()||sectionIconGuess(name);
  const r=ensureSection(name,icon);save();close();
  selectedSectionId=r.sec.id;customOwnerFilter='All';screen='custom';render();
  if(r.created&&driveState.connected){
   toast('Section "'+r.sec.name+'" created ✓ Creating Drive folder…');
   let tp;try{tp=ensureTokenFromTap()}catch(e){tp=null}
   const go=tp?tp.then(()=>ensureSectionDriveFolder(r.sec)):ensureSectionDriveFolder(r.sec);
   Promise.resolve(go).then(ok=>{render();toast(ok?'Drive folder created ✓ Family One / '+r.sec.name
    :'Section created ✓ Drive folder pending — tap Create Drive folder')}).catch(()=>{render();
    toast('Section created ✓ Drive folder pending — tap Create Drive folder')});
  }else toast(r.created?'Section "'+r.sec.name+'" created ✓ Connect Drive to create its folder'
   :'Section already exists — opened it')}}
function openQuickAdd(){
 if(permPreviewAs)return toast('👁️ Preview only — exit preview to make changes');
 const sheet=document.getElementById('sheet');
 const opts=[['money','💰','Money — income / expense'],['bills','🧾','Bill / EMI due date'],['docs','📁','Document'],['reminders','🔔','Reminder'],
  ['people','👨‍👩‍👧','Family member'],['medical','🏥','Medical record'],['health','❤️','Health entry'],['growth','📈','Child growth measurement'],['memories','📸','Photo memory'],['school','🎒','School note'],['homework','📚','Homework'],
  ...(db.sections||[]).map(sec=>['custom:'+sec.id,sec.icon||'📂',sec.name]),
  ...(permIsMasterViewer()?[['__newsection','➕','New section']]:[])].filter(o=>o[0]==='__newsection'||permCardVisible(permCardForKind(o[0])));
 sheet.innerHTML=`<div class="panel"><h2>Add…</h2><div class="quickgrid">
 ${opts.map(o=>`<button type="button" class="quickbtn" data-quick="${o[0]}"><span>${o[1]}</span>${o[2]}</button>`).join('')}</div>
 <button class="ghost" id="quickCancel">Cancel</button></div>`;
 sheet.hidden=false;document.body.classList.add('sheetopen');
 const close=()=>{sheet.hidden=true;document.body.classList.remove('sheetopen')};
 document.getElementById('quickCancel').onclick=close;
 sheet.querySelectorAll('[data-quick]').forEach(b=>b.onclick=()=>b.dataset.quick==='__newsection'?openAddSection():openAdd(b.dataset.quick))}
document.getElementById('sheet').addEventListener('click',e=>{
 if(e.target.id==='sheet'){e.target.hidden=true;document.body.classList.remove('sheetopen')}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){
 const sh=document.getElementById('sheet');sh.hidden=true;document.body.classList.remove('sheetopen')}});
document.getElementById('settingsBtn').onclick=()=>{screen='settings';render();scrollTo(0,0)};
document.getElementById('lockBtn').onclick=()=>{if(db.settings.lock)lockApp();
 else{screen='settings';render();scrollTo(0,0);toast('Set a PIN first, then tap 🔒 to lock anytime')}};

// ---- Master Excel import (merge only, never deletes) ----
let masterImport=null;
const MASTER_TEMPLATE_B64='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';
function downloadMasterTemplate(){
 try{const bin=atob(MASTER_TEMPLATE_B64),bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  a.download='Family-One-Master-Template.xlsx';document.body.appendChild(a);a.click();a.remove();
  toast('Master Excel template downloaded ✓')}catch{toast('Template download failed')}}
let xlsxPromise=null;
function loadXlsx(){
 if(window.XLSX)return Promise.resolve(window.XLSX);
 if(xlsxPromise)return xlsxPromise;
 xlsxPromise=new Promise((res,rej)=>{
  const sc=document.createElement('script');
  sc.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  const t=setTimeout(()=>{xlsxPromise=null;rej(new Error('xlsx_timeout'))},20000);
  sc.onload=()=>{clearTimeout(t);res(window.XLSX)};
  sc.onerror=()=>{clearTimeout(t);xlsxPromise=null;rej(new Error('xlsx_load_failed'))};
  document.head.appendChild(sc)});
 return xlsxPromise}
const xlNorm=v=>String(v??'').toLowerCase().replace(/[^a-z0-9]+/g,'');
const xlStr=v=>v===null||v===undefined?'':String(v).trim();
const xlYes=v=>/^(yes|y|true|1|done|paid)$/i.test(xlStr(v));
function xlDate(v){
 if(v===null||v===undefined||v==='')return'';
 if(v instanceof Date&&!isNaN(v))return v.getFullYear()+'-'+String(v.getMonth()+1).padStart(2,'0')+'-'+String(v.getDate()).padStart(2,'0');
 if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Math.round((v-25569)*864e5));
  return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0')}
 const s=xlStr(v);let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
 if(m)return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
 m=s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
 if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
 return null}
const xlAmount=v=>{const n=parseFloat(String(v??'').replace(/[₹,\s]/g,''));return isNaN(n)?null:n};
function xlRowsToObjects(rows){
 if(!rows.length)return[];
 const head=rows[0].map(xlNorm);
 return rows.slice(1).map((r,i)=>{const o={__row:i+2};head.forEach((h,j)=>{if(h)o[h]=r[j]});return o})}
function parseCsv(text){
 const rows=[];let row=[],cell='',q=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(q){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c}
  else if(c==='"')q=true;
  else if(c===','){row.push(cell);cell=''}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell=''}
  else cell+=c}
 if(cell||row.length){row.push(cell);rows.push(row)}
 return rows}
const MASTER_SHEETS={family:'people',people:'people',documents:'docs',docs:'docs',medical:'medical',
 school:'school',homework:'homework',money:'money',bills:'bills',reminders:'reminders'};
// v23: route a Documents-sheet row to its respective section by type/name,
// so Aadhaar/PAN/licence/passport -> Identity Documents, RC -> Vehicles,
// vehicle/life/health insurance -> Insurance, loan -> Loans, sale deed/
// property tax/EB -> Property, TCS/payslip/offer/resume -> Employment,
// Form 16/ITR -> Tax, degree -> Education, school certificate -> Certificates,
// bank passbook/statement -> Bank, prescription/medical -> Medical,
// school fee/homework-type -> School. Only general documents stay in Documents.
function classifyDocumentSection(name,docType,note){
 const s=(String(name||'')+' '+String(docType||'')+' '+String(note||'')).toLowerCase();
 if(/^(seenu|harini) .*documents.*folder|general documents/.test(s))return'Documents';
 if(/vaccinat|medical certificate|prescription|ointment|skin allergy|skin treatment|vomiting|medical folder|medical bill/.test(s))return'Medical';
 if(/vehicle insurance|car insurance|car policy|life insurance|health insurance|tata aia|\blic\b|e-policy|insurance policy|premium receipt/.test(s))return'Insurance';
 if(/\brc book\b|nexon ev rc|\bpuc\b|vehicle registration/.test(s))return'Vehicles';
 if(/\bloan\b|tata capital/.test(s))return'Loans';
 if(/sale deed|\bmodt\b|property tax|property \/ house|property\/house|tneb|\beb bill\b|eb connection/.test(s))return'Property';
 if(/form 16|\bitr\b|income tax/.test(s))return'Tax';
 if(/\btcs\b|offer letter|payslip|joining documents|resume|employment/.test(s))return'Employment';
 if(/degree certificate|b\.e certificate|m\.e certificate/.test(s))return'Education';
 if(/school certificate|higher secondary|matriculation|math fair|social fair|heritage club/.test(s))return'Certificates';
 if(/aadhaar|aadhar|\bpan\b|driving licen[cs]e|passport|voter|ration card|birth certificate|marriage certificate/.test(s))return'Identity Documents';
 if(/bank passbook|bank documents|bank statement|uco bank|axis bank statement/.test(s))return'Bank';
 if(/school fee|noun chart|math model|grade 2|\blkg\b|nursery|story telling|slgs|habit tracker|english pronoun/.test(s))return'School';
 return'Documents'}
function masterSignature(kind,x){
 const n=v=>normName(v);
 switch(kind){
  case'people':return n(x.name);
  case'docs':return n(x.name)+'|'+n(x.owner)+'|'+n(x.docType);
  case'medical':return n(x.member)+'|'+n(x.title||x.name)+'|'+(x.date||'');
  case'school':return n(x.child)+'|'+n(x.title||x.name)+'|'+n(x.school);
  case'homework':return n(x.child)+'|'+n(x.task||x.name)+'|'+(x.dueDate||x.date||'');
  case'money':return x.type+'|'+n(x.name)+'|'+x.amount+'|'+(x.date||'');
  case'bills':return n(x.name)+'|'+(x.repeat||'monthly')+'|'+(x.dueDate||x.dueDay);
  case'reminders':return n(x.name)+'|'+(x.date||'')+'|'+(x.time||'');
  default:return n(x.name)}}
function buildMasterImport(sheets){
 const errors=[],warnings=[],records={people:[],docs:[],medical:[],school:[],homework:[],money:[],bills:[],reminders:[],custom:{}};
 const newSections=[],sectionCounts={};
 const get=(o,...keys)=>{for(const k of keys){const v=o[xlNorm(k)];if(v!==undefined&&xlStr(v)!=='')return v}return''};
 const dateField=(o,sheet,...keys)=>{const raw=get(o,...keys);if(raw==='')return'';
  const d=xlDate(raw);if(d===null){errors.push(sheet+' row '+o.__row+': invalid date "'+xlStr(raw)+'" (use DD-MM-YYYY)');return null}return d};
 const isExample=o=>Object.values(o).some(v=>/^example\b/i.test(xlStr(v)));
 const rowsFor=kind=>{const out=[];for(const [name,rows] of Object.entries(sheets))
   if(MASTER_SHEETS[xlNorm(name)]===kind)out.push(...xlRowsToObjects(rows));return out};
 const ensureImportSection=sectionName=>{
  const existing=db.sections.find(x=>x.name.toLowerCase()===sectionName.toLowerCase())||
   newSections.find(x=>x.name.toLowerCase()===sectionName.toLowerCase());
  if(existing)return existing.id;
  const def=DEFAULT_SECTIONS.find(x=>x.name.toLowerCase()===sectionName.toLowerCase());
  const sec=def?{...def}:{id:sectionSlug(sectionName),name:sectionName,icon:sectionIconGuess(sectionName),createdAt:Date.now()};
  newSections.push(sec);return sec.id};
 // Family first, so school child validation can use imported relations too.
 for(const o of rowsFor('people')){
  if(isExample(o))continue;
  const name=xlStr(get(o,'Name'));if(!name){if(Object.values(o).some(v=>xlStr(v)))errors.push('Family row '+o.__row+': Name is required');continue}
  const dob=dateField(o,'Family','Date of Birth','DOB');if(dob===null)continue;
  records.people.push({id:uid(),name,relation:xlStr(get(o,'Relation')),dob,
   phone:xlStr(get(o,'Phone')),bloodGroup:xlStr(get(o,'Blood Group')),
   emergency:xlStr(get(o,'Emergency Contact')),note:xlStr(get(o,'Note'))})}
 const allPeople=[...db.people,...records.people];
 const childOk=(child,sheet,o)=>{
  const person=allPeople.find(p=>personMatches(p,child));
  if(person&&isChildPerson(person))return true;
  if(!person&&isKnownChildName(child))return true;
  if(person){warnings.push(sheet+' row '+o.__row+': School/Homework is only for son/daughter — "'+child+'" skipped');return false}
  warnings.push(sheet+' row '+o.__row+': "'+child+'" is not in Family list — imported as custom child');return true};
 for(const o of rowsFor('docs')){
  if(isExample(o))continue;
  const name=xlStr(get(o,'Document Name','Name'));if(!name){if(Object.values(o).some(v=>xlStr(v)))errors.push('Documents row '+o.__row+': Document Name is required');continue}
  const date=dateField(o,'Documents','Date'),expiryDate=dateField(o,'Documents','Expiry Date','Expiry');
  if(date===null||expiryDate===null)continue;
  const amtRaw=get(o,'Amount'),amount=amtRaw===''?'' : xlAmount(amtRaw);
  if(amount===null){errors.push('Documents row '+o.__row+': invalid Amount');continue}
  const link=safeLink(xlStr(get(o,'Image / Document Link (Google Drive)','Image/Document Link','Drive Link','Attachment Link','Link')));
  const docType=xlStr(get(o,'Document Type','Type'))||'Other';
  const owner=xlStr(get(o,'Owner'))||'Family',note=xlStr(get(o,'Note'));
  // v23 auto-route by document type/name to the respective section.
  const route=classifyDocumentSection(name,docType,note);
  if(route==='Documents'){
   records.docs.push({id:uid(),name,docType,owner,date,expiryDate,amount,link,driveLink:link,
    driveFileId:parseDriveId(link)||'',note,source:'excel-import',createdAt:Date.now()})}
  else if(route==='Medical'){
   records.medical.push({id:uid(),name,title:name,member:owner,date,expiryDate,amount,doctor:'',
    medicine:'',nextVisit:'',allergy:'',link,driveLink:link,driveFileId:parseDriveId(link)||'',
    note,docType,source:'excel-import',createdAt:Date.now()})}
  else if(route==='School'){
   if(!childOk(owner,'Documents',o))continue;
   records.school.push({id:uid(),name,title:name,child:owner,school:'',className:'',section:'',
    feeAmount:amount,feeDueDate:expiryDate,examDate:'',date,teacherName:'',teacherPhone:'',
    link,driveLink:link,driveFileId:parseDriveId(link)||'',note,docType,source:'excel-import',createdAt:Date.now()})}
  else{
   const secId=ensureImportSection(route);
   if(!records.custom[secId])records.custom[secId]=[];
   records.custom[secId].push({id:uid(),name,owner,date,expiryDate,amount,link,driveLink:link,
    driveFileId:parseDriveId(link)||'',note,docType,source:'excel-import',createdAt:Date.now()})}}
 for(const o of rowsFor('medical')){
  if(isExample(o))continue;
  const member=xlStr(get(o,'Family Member','Member','Owner')),title=xlStr(get(o,'Title / Reason','Title','Reason','Name'));
  if(!member||!title){if(Object.values(o).some(v=>xlStr(v)))errors.push('Medical row '+o.__row+': Family Member and Title / Reason are required');continue}
  const date=dateField(o,'Medical','Date'),nextVisit=dateField(o,'Medical','Next Visit Date'),expiryDate=dateField(o,'Medical','Expiry Date','Expiry');
  if(date===null||nextVisit===null||expiryDate===null)continue;
  const medAmtRaw=get(o,'Amount'),medAmount=medAmtRaw===''?'' : xlAmount(medAmtRaw);
  if(medAmount===null){errors.push('Medical row '+o.__row+': invalid Amount');continue}
  const link=safeLink(xlStr(get(o,'Image / Document Link (Google Drive)','Image/Document Link','Attachment Link','Link')));
  records.medical.push({id:uid(),name:title,title,member,date,expiryDate,amount:medAmount,doctor:xlStr(get(o,'Doctor / Hospital','Doctor')),
   medicine:xlStr(get(o,'Medicine & Duration','Medicine')),nextVisit,allergy:xlStr(get(o,'Allergy')),
   link,driveLink:link,driveFileId:parseDriveId(link)||'',note:xlStr(get(o,'Note')),createdAt:Date.now()})}
 for(const o of rowsFor('school')){
  if(isExample(o))continue;
  const child=xlStr(get(o,'Child','Owner')),title=xlStr(get(o,'Title','Name'));
  if(!child||!title){if(Object.values(o).some(v=>xlStr(v)))errors.push('School row '+o.__row+': Child and Title are required');continue}
  if(!childOk(child,'School',o))continue;
  const feeDueDate=dateField(o,'School','Fee Due Date','Expiry Date','Expiry'),examDate=dateField(o,'School','Exam Date'),schoolDate=dateField(o,'School','Date');
  if(feeDueDate===null||examDate===null||schoolDate===null)continue;
  const feeRaw=get(o,'Fee Amount','Amount'),feeAmount=feeRaw===''?'' : xlAmount(feeRaw);
  if(feeAmount===null){errors.push('School row '+o.__row+': invalid Fee Amount');continue}
  const link=safeLink(xlStr(get(o,'Image / Document Link (Google Drive)','Image/Document Link','Attachment Link','Link')));
  records.school.push({id:uid(),name:title,title,child,school:xlStr(get(o,'School Name','School')),
   className:xlStr(get(o,'Class')),section:xlStr(get(o,'Section')),feeAmount,feeDueDate,examDate,date:schoolDate,
   teacherName:xlStr(get(o,'Teacher Name')),teacherPhone:xlStr(get(o,'Teacher Phone')),
   link,driveLink:link,driveFileId:parseDriveId(link)||'',note:xlStr(get(o,'Note')),createdAt:Date.now()})}
 for(const o of rowsFor('homework')){
  if(isExample(o))continue;
  const child=xlStr(get(o,'Child')),task=xlStr(get(o,'Homework Task','Task','Name'));
  if(!child||!task){if(Object.values(o).some(v=>xlStr(v)))errors.push('Homework row '+o.__row+': Child and Homework Task are required');continue}
  if(!childOk(child,'Homework',o))continue;
  const date=dateField(o,'Homework','Date'),dueDate=dateField(o,'Homework','Due Date');
  if(date===null||dueDate===null)continue;
  const link=safeLink(xlStr(get(o,'Image / Document Link (Google Drive)','Image/Document Link','Attachment Link','Link')));
  records.homework.push({id:uid(),name:task,task,child,subject:xlStr(get(o,'Subject')),
   date:date||localToday(),dueDate:dueDate||date||localToday(),
   repeat:['once','weekdays','daily'].includes(xlStr(get(o,'Repeat')).toLowerCase())?xlStr(get(o,'Repeat')).toLowerCase():'once',
   done:xlYes(get(o,'Done')),link,driveLink:link,driveFileId:parseDriveId(link)||'',
   note:xlStr(get(o,'Note')),createdAt:Date.now()})}
 for(const o of rowsFor('money')){
  if(isExample(o))continue;
  const type=xlStr(get(o,'Type')).toLowerCase(),name=xlStr(get(o,'Name')),amount=xlAmount(get(o,'Amount'));
  if(!name&&type===''&&get(o,'Amount')==='')continue;
  if(!['income','expense'].includes(type)||!name||!(amount>0)){errors.push('Money row '+o.__row+': Type (Income/Expense), Name and Amount > 0 are required');continue}
  const date=dateField(o,'Money','Date');if(date===null)continue;
  const category=xlStr(get(o,'Category'));
  records.money.push({id:uid(),type,name,category,amount,date:date||localToday(),
   emi:xlYes(get(o,'Monthly EMI','EMI'))||/loan EMI/i.test(category),
   dueDay:Math.min(31,Math.max(1,+get(o,'Due Day')||+(date||localToday()).slice(8)||1)),
   note:xlStr(get(o,'Note'))})}
 for(const o of rowsFor('bills')){
  if(isExample(o))continue;
  const name=xlStr(get(o,'Bill / EMI Name','Name')),amount=xlAmount(get(o,'Amount')),dueDay=+get(o,'Due Day');
  if(!name&&get(o,'Amount')==='')continue;
  if(!name||!(amount>0)||!(dueDay>=1&&dueDay<=31)){errors.push('Bills row '+o.__row+': Name, Amount > 0 and Due Day 1-31 are required');continue}
  records.bills.push({id:uid(),name,amount,dueDay:Math.round(dueDay),category:xlStr(get(o,'Category'))||'Other',
   remindDays:(()=>{const v=get(o,'Remind Days Before');return v===''||v==null?3:Math.max(0,+v||0)})(),
   paidMonths:xlYes(get(o,'Paid This Month'))?[localToday().slice(0,7)]:[],note:xlStr(get(o,'Note'))})}
 for(const o of rowsFor('reminders')){
  if(isExample(o))continue;
  const name=xlStr(get(o,'Name'));if(!name){if(Object.values(o).some(v=>xlStr(v)))errors.push('Reminders row '+o.__row+': Name is required');continue}
  const date=dateField(o,'Reminders','Date');if(date===null)continue;
  let time=xlStr(get(o,'Time'));
  if(time&&/^\d{1,2}:\d{2}/.test(time))time=time.slice(0,5).padStart(5,'0');else if(time)time='';
  records.reminders.push({id:uid(),name,when:xlStr(get(o,'Note')),date,time:time||'09:00',
   repeat:['once','daily','weekly','monthly','yearly'].includes(xlStr(get(o,'Repeat')).toLowerCase())?xlStr(get(o,'Repeat')).toLowerCase():'once',
   remindBefore:xlStr(get(o,'Remind Before'))||'same',assignee:xlStr(get(o,'For Whom','Assignee'))||'Family',
   done:xlYes(get(o,'Done'))})}
 // Unknown sheets create their own section automatically (v22).
 const SKIP_SHEETS=['instructions','instruction','readme','help','template','howtouse'];
 for(const [sheetName,rows] of Object.entries(sheets)){
  const norm=xlNorm(sheetName);
  if(MASTER_SHEETS[norm]||SKIP_SHEETS.includes(norm))continue;
  const objs=xlRowsToObjects(rows||[]);
  const usable=objs.filter(o=>!isExample(o)&&Object.values(o).some(v=>xlStr(v)));
  if(!usable.length)continue;
  const existing=db.sections.find(x=>x.name.toLowerCase()===sheetName.trim().toLowerCase());
  let secId=existing?existing.id:sectionSlug(sheetName);
  if(!existing&&!newSections.some(x=>x.id===secId)){
   let base=secId,n=2;while(sectionById(secId)&&sectionById(secId).name.toLowerCase()!==sheetName.trim().toLowerCase())secId=base+'-'+(n++);
   newSections.push({id:secId,name:sheetName.trim().slice(0,40),icon:sectionIconGuess(sheetName),createdAt:Date.now()})}
  if(!records.custom[secId])records.custom[secId]=[];
  for(const o of usable){
   const name=xlStr(get(o,'Name','Title','Document Name','Record Name'));
   if(!name){errors.push(sheetName+' row '+o.__row+': Name is required');continue}
   const date=dateField(o,sheetName,'Date'),expiryDate=dateField(o,sheetName,'Expiry Date','Expiry','Renewal Date');
   if(date===null||expiryDate===null)continue;
   const amtRaw=get(o,'Amount'),amount=amtRaw===''?'' : xlAmount(amtRaw);
   if(amount===null){errors.push(sheetName+' row '+o.__row+': invalid Amount');continue}
   const link=safeLink(xlStr(get(o,'Image / Document Link (Google Drive)','Image/Document Link','Drive Link','Attachment Link','Document Link','Link')));
   records.custom[secId].push({id:uid(),name,
    owner:xlStr(get(o,'Owner','Family Member','Member','For Whom','Whose'))||'Family',
    date,expiryDate,amount,link,driveLink:link,driveFileId:parseDriveId(link)||'',
    note:xlStr(get(o,'Note')),docType:xlStr(get(o,'Document Type','Type')),source:'excel-import',createdAt:Date.now()})}}
 // Duplicate detection against existing data and within the file.
 let duplicates=0;const dupCounts={};
 for(const kind of Object.keys(records)){if(kind==='custom')continue;
  const seen=new Set((db[kind]||[]).map(x=>masterSignature(kind,x)));
  records[kind]=records[kind].filter(x=>{const sig=masterSignature(kind,x);
   if(seen.has(sig)){duplicates++;dupCounts[kind]=(dupCounts[kind]||0)+1;return false}
   seen.add(sig);return true})}
 for(const secId of Object.keys(records.custom)){
  const seen=new Set(customList(secId).map(x=>normName(x.name)+'|'+normName(x.owner)+'|'+(x.date||'')));
  records.custom[secId]=records.custom[secId].filter(x=>{
   const sig=normName(x.name)+'|'+normName(x.owner)+'|'+(x.date||'');
   if(seen.has(sig)){duplicates++;dupCounts['custom:'+secId]=(dupCounts['custom:'+secId]||0)+1;return false}
   seen.add(sig);return true});
  sectionCounts[secId]=records.custom[secId].length}
 const counts={};let total=0;
 for(const kind of Object.keys(records)){if(kind==='custom')continue;
  counts[kind]=records[kind].length;total+=counts[kind]}
 counts.custom=Object.values(sectionCounts).reduce((a,n)=>a+n,0);total+=counts.custom;
 return{records,counts,total,duplicates,dupCounts,errors,warnings,newSections,sectionCounts}}
function masterPreviewHtml(p,fileName){
 const labels={people:'Family',docs:'Documents',medical:'Medical',school:'School',homework:'Homework',money:'Money',bills:'Bills',reminders:'Reminders'};
 let lines=Object.keys(labels).map(k=>labels[k]+': '+p.counts[k]+(p.dupCounts[k]?' ('+p.dupCounts[k]+' duplicate skipped)':'')).join('<br>');
 const secLines=Object.keys(p.sectionCounts||{}).map(secId=>{
  const sec=(p.newSections||[]).find(x=>x.id===secId)||sectionById(secId);
  const isNew=(p.newSections||[]).some(x=>x.id===secId);
  return (sec?sec.icon+' '+sec.name:secId)+': '+p.sectionCounts[secId]+
   (isNew?' 🆕 new section will be created':'')+
   (p.dupCounts['custom:'+secId]?' ('+p.dupCounts['custom:'+secId]+' duplicate skipped)':'')});
 if(secLines.length)lines+='<br>'+secLines.join('<br>');
 const issues=[...p.errors.map(e=>'❌ '+e),...p.warnings.map(w=>'⚠️ '+w)];
 return '<b>Preview — '+esc(fileName)+'</b><br>'+lines+'<br><b>Total new records: '+p.total+'</b>'+
  (p.duplicates?'<br>Duplicates skipped: '+p.duplicates:'')+
  (issues.length?'<br><br>'+issues.slice(0,12).map(esc).join('<br>')+(issues.length>12?'<br>…and '+(issues.length-12)+' more':''):'')+
  '<br><br>Execute merges only — nothing existing is deleted.'}
// Minimal offline .xlsx reader (zip + XML) so Excel import works without CDN.
async function unzipXlsx(buf){
 const bytes=new Uint8Array(buf),dv=new DataView(buf);
 let eocd=-1;
 for(let i=bytes.length-22;i>=Math.max(0,bytes.length-66000);i--)
  if(dv.getUint32(i,true)===0x06054b50){eocd=i;break}
 if(eocd<0)throw new Error('not_xlsx');
 const count=dv.getUint16(eocd+10,true);let off=dv.getUint32(eocd+16,true);
 const files={};const dec=new TextDecoder();
 for(let n=0;n<count;n++){
  if(dv.getUint32(off,true)!==0x02014b50)break;
  const method=dv.getUint16(off+10,true),csize=dv.getUint32(off+20,true);
  const nlen=dv.getUint16(off+28,true),elen=dv.getUint16(off+30,true),clen=dv.getUint16(off+32,true);
  const lhoff=dv.getUint32(off+42,true);
  const name=dec.decode(bytes.slice(off+46,off+46+nlen));
  const lnlen=dv.getUint16(lhoff+26,true),lelen=dv.getUint16(lhoff+28,true);
  const start=lhoff+30+lnlen+lelen,data=bytes.slice(start,start+csize);
  if(method===0)files[name]=data;
  else if(method===8&&window.DecompressionStream){
   const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
   files[name]=new Uint8Array(await new Response(stream).arrayBuffer())}
  off+=46+nlen+elen+clen}
 return files}
async function parseXlsxOffline(buf){
 const files=await unzipXlsx(buf),dec=new TextDecoder(),parser=new DOMParser();
 const xml=name=>files[name]?parser.parseFromString(dec.decode(files[name]),'text/xml'):null;
 const shared=[];
 const ss=xml('xl/sharedStrings.xml');
 if(ss)ss.querySelectorAll('si').forEach(si=>shared.push([...si.querySelectorAll('t')].map(t=>t.textContent).join('')));
 const wb=xml('xl/workbook.xml');if(!wb)throw new Error('not_xlsx');
 const rels={};const relDoc=xml('xl/_rels/workbook.xml.rels');
 if(relDoc)relDoc.querySelectorAll('Relationship').forEach(r=>rels[r.getAttribute('Id')]=r.getAttribute('Target'));
 const sheets={};
 for(const sh of wb.querySelectorAll('sheet')){
  const name=sh.getAttribute('name');
  let target=rels[sh.getAttribute('r:id')]||'';
  if(target.startsWith('/'))target=target.slice(1);
  else if(!target.startsWith('xl/'))target='xl/'+target;
  const doc=xml(target);if(!doc){sheets[name]=[];continue}
  const rows=[];
  doc.querySelectorAll('row').forEach(rowEl=>{
   const row=[];
   rowEl.querySelectorAll('c').forEach(c=>{
    const ref=c.getAttribute('r')||'',letters=(ref.match(/^[A-Z]+/)||['A'])[0];
    let idx=0;for(const ch of letters)idx=idx*26+(ch.charCodeAt(0)-64);idx--;
    const t=c.getAttribute('t');let v='';
    if(t==='inlineStr')v=[...c.querySelectorAll('t')].map(x=>x.textContent).join('');
    else{const vEl=c.querySelector('v');v=vEl?vEl.textContent:'';
     if(t==='s')v=shared[+v]??'';
     else if(t==='b')v=v==='1'?'Yes':'No';
     else if(t!=='str'&&v!==''&&!isNaN(+v))v=+v}
    row[idx]=v});
   rows.push(row)});
  sheets[name]=rows}
 return sheets}
async function handleMasterFile(file){
 const status=document.getElementById('masterStatus'),btn=document.getElementById('masterExecute');
 masterImport=null;btn.disabled=true;
 status.innerHTML='Reading '+esc(file.name)+'…';
 try{
  let sheets={};
  if(/\.csv$/i.test(file.name)){
   const rows=parseCsv(await file.text());
   const base=file.name.replace(/\.csv$/i,'');
   let sheetName=MASTER_SHEETS[xlNorm(base)]?base:null;
   if(!sheetName){const head=(rows[0]||[]).map(xlNorm);
    if(head.includes('familymember'))sheetName='Medical';
    else if(head.includes('homeworktask'))sheetName='Homework';
    else if(head.includes('documentname'))sheetName='Documents';
    else if(head.includes('child'))sheetName='School';
    else if(head.includes('type')&&head.includes('amount'))sheetName='Money';
    else if(head.includes('relation'))sheetName='Family';
    else if(head.includes('dueday'))sheetName='Bills';
    else sheetName=base.trim()?base.trim():'Reminders'}
   sheets[sheetName]=rows;
  }else{
   const buf=await file.arrayBuffer();
   try{sheets=await parseXlsxOffline(buf)}
   catch{let XLSX;
    try{XLSX=await loadXlsx()}
    catch{status.innerHTML='⚠️ Could not read this Excel file. Use the Master Template .xlsx, or save the sheet as CSV and upload the CSV.';return}
    const wb=XLSX.read(buf,{type:'array',cellDates:true});
    for(const name of wb.SheetNames)
     sheets[name]=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:'',raw:true})}
  }
  masterImport=buildMasterImport(sheets);
  status.innerHTML=masterPreviewHtml(masterImport,file.name);
  btn.disabled=masterImport.total===0;
  if(masterImport.total===0)status.innerHTML+='<br><b>No new records to import.</b>';
 }catch(e){status.innerHTML='❌ Could not read this file. Use the Master Template .xlsx or a CSV with the same headings. ('+esc(e.message||e)+')'}}
function executeMasterImport(){
 if(!masterImport||!masterImport.total)return;
 let added=0;const createdNames=[];
 for(const sec of masterImport.newSections||[])
  if(!sectionById(sec.id)){db.sections.push(sec);db.custom[sec.id]=[];createdNames.push(sec.name)}
 for(const kind of Object.keys(masterImport.records)){
  if(kind==='custom')continue;
  db[kind].push(...masterImport.records[kind]);added+=masterImport.records[kind].length}
 for(const secId of Object.keys(masterImport.records.custom||{})){
  customList(secId).push(...masterImport.records.custom[secId]);
  added+=masterImport.records.custom[secId].length}
 const createdSecs=createdNames.map(n=>db.sections.find(x=>x.name===n)).filter(Boolean);
 for(const sec of createdSecs)if(!sec.driveFolderId)sec.driveFolderPending=true;
 masterImport=null;save();render();
 toast('Excel import done ✓ '+added+' records added'+
  (createdNames.length?' · new section created: '+createdNames.join(', '):'')+
  ' — auto backup started');
 if(createdSecs.length){
  if(driveState.connected){
   (async()=>{let n=0;for(const sec of createdSecs)
     if(await ensureSectionDriveFolder(sec).catch(()=>false))n++;
    render();if(n)toast('Drive folder created ✓ '+createdSecs.map(x=>'Family One / '+x.name).join(', '))})()
  }else toast('Connect Drive to create folder(s): '+createdSecs.map(x=>'Family One / '+x.name).join(', '))}}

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
const DRIVE_META_SCOPE='https://www.googleapis.com/auth/drive.metadata.readonly';
const DRIVE_FULL_SCOPE=DRIVE_SCOPE+' '+DRIVE_META_SCOPE;
const DEFAULT_DRIVE_CLIENT_ID='99310787676-b06ohcmgcppl8lcije18r6stncd23355.apps.googleusercontent.com';
let driveState={};try{driveState=JSON.parse(localStorage.getItem(DRIVE_KEY))||{}}catch{driveState={}}
driveState={clientId:String(driveState.clientId||''),connected:driveState.connected===true,
 fileId:String(driveState.fileId||''),lastSyncedAt:+driveState.lastSyncedAt||0,
 pendingSync:driveState.pendingSync===true,autoBackupEnabled:driveState.autoBackupEnabled!==false,pickerApiKey:String(driveState.pickerApiKey||''),familyFolderId:String(driveState.familyFolderId||''),familyFolderLink:String(driveState.familyFolderLink||''),lastDriveScanAt:+driveState.lastDriveScanAt||0,metadataAccess:driveState.metadataAccess===true,metadataAccessAt:+driveState.metadataAccessAt||0,lastCopyAt:+driveState.lastCopyAt||0,oauthClientV32:driveState.oauthClientV32===true,reconnectV32:driveState.reconnectV32===true,inboxFileId:String(driveState.inboxFileId||''),lastInboxSyncAt:+driveState.lastInboxSyncAt||0,lastInboxResult:String(driveState.lastInboxResult||'')};
// v32: Drive OAuth moved to separate Family One Google project (family-one-519413).
// Old EV-project tokens/grants do not apply: clear connected + folder-access state
// once so the user reconnects Drive a single time. App data is untouched.
if(!driveState.oauthClientV32){if(driveState.connected||driveState.metadataAccess)driveState.reconnectV32=true;
 if(driveState.clientId.startsWith('328388463158-'))driveState.clientId='';
 driveState.connected=false;driveState.metadataAccess=false;driveState.metadataAccessAt=0;
 driveState.oauthClientV32=true;try{localStorage.setItem(DRIVE_KEY,JSON.stringify(driveState))}catch{}}
let driveToken='',driveTokenExp=0,driveTokenClient=null,driveTokenClientFor='',driveTimer=null,driveBusy=false,driveQueued=false,driveMsg='',driveGrantedScopes='',driveMetaTokenClient=null,driveMetaTokenClientFor='';
const driveActiveScope=()=>driveState.metadataAccess?DRIVE_FULL_SCOPE:DRIVE_SCOPE;
const saveDriveState=()=>localStorage.setItem(DRIVE_KEY,JSON.stringify(driveState));
const driveClientId=()=>driveState.clientId.trim()||DEFAULT_DRIVE_CLIENT_ID;
function driveStatusText(){return driveMsg||(driveBusy?'Backing up everything to Google Drive…':
 driveState.connected?('Connected ✅ Auto backup '+(driveState.autoBackupEnabled?'ON':'OFF')+(driveState.pendingSync?' · backup pending':''))
 :'Not connected. Tap Backup and choose your Google account.')}
function setDriveMsg(t){driveMsg=t||'';const el=document.getElementById('driveStatus');if(el)el.textContent=driveStatusText()}
function backupObject(){const data=clone(db);if(data.settings){delete data.settings.lock;delete data.settings.biometric} // PIN + face unlock never leave this phone
 return{app:'Family One',version:48,exportedAt:new Date().toISOString(),data}}
function backupPreview(raw){const d=(raw&&raw.data&&typeof raw.data==='object')?raw.data:raw;
 if(!d||typeof d!=='object')throw new Error('bad_backup');
 const counts=COLLECTIONS.map(k=>k+': '+((d[k]||[]).length)).join(', ')+
  ', sections: '+((d.sections||[]).length)+', section records: '+
  Object.values(d.custom||{}).reduce((a,l)=>a+(Array.isArray(l)?l.length:0),0);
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
 if(incoming.settings&&typeof incoming.settings==='object'){const localLock=db.settings.lock,localBio=db.settings.biometric,localPerms=clone(db.settings.permissions||{}),localCats=clone(db.settings.customMoneyCats||{income:[],expense:[]});
  db.settings={...db.settings,...incoming.settings};
  if(localLock)db.settings.lock=localLock;else delete db.settings.lock; // never let a restore change this phone's PIN
  if(localBio)db.settings.biometric=localBio;else delete db.settings.biometric; // face unlock is this phone only
  if(String(incoming.settings.familyName||'').trim())db.settings.familyName=String(incoming.settings.familyName).trim();
  // v38: restore unions custom categories, never drops local ones.
  db.settings.customMoneyCats={income:[],expense:[]};
  for(const t of ['income','expense'])for(const c of [...(localCats[t]||[]),...(((incoming.settings.customMoneyCats||{})[t])||[])])ensureCustomMoneyCat(t,c)}
 if(Array.isArray(incoming.sections))for(const sec of incoming.sections)
  if(sec&&sec.id&&sec.name){const ex=sectionById(sec.id);
   if(!ex){db.sections.push(clone(sec));added++}
   else if(sec.driveFolderId&&!ex.driveFolderId){ex.driveFolderId=sec.driveFolderId;
    ex.driveFolderLink=sec.driveFolderLink||'';ex.driveFolderPending=false}}
 if(incoming.custom&&typeof incoming.custom==='object')
  for(const secId of Object.keys(incoming.custom)){
   if(!sectionById(secId))db.sections.push({id:secId,name:secId,icon:sectionIconGuess(secId),createdAt:Date.now()});
   const l=customList(secId),ids=new Set(l.map(x=>x&&x.id));
   (Array.isArray(incoming.custom[secId])?incoming.custom[secId]:[]).forEach(x=>{
    if(x&&typeof x==='object'&&!ids.has(x.id)){l.push(x);added++}})}
 // v48: permissions merge — keep the newer permission set, never drop local silently.
 if(incoming.settings&&incoming.settings.permissions&&typeof incoming.settings.permissions==='object'){
  const lp=localPerms||{},ip=incoming.settings.permissions;
  db.settings.permissions=(+ip.updatedAt||0)>=(+lp.updatedAt||0)?clone(ip):clone(lp)}
 if(incoming.settings&&incoming.settings.takeoutSync&&Array.isArray(incoming.settings.takeoutSync.requests)){
  const byId=new Map((db.settings.takeoutSync?.requests||[]).map(x=>[x.id,x]));
  for(const r of incoming.settings.takeoutSync.requests)if(r&&r.id){
   const old=byId.get(r.id);if(!old||(+r.updatedAt||0)>=(+old.updatedAt||0))byId.set(r.id,clone(r))}
  db.settings.takeoutSync={requests:[...byId.values()]}}
 if(incoming.settings&&incoming.settings.growth&&typeof incoming.settings.growth==='object'){
  if(!db.settings.growth||typeof db.settings.growth!=='object')db.settings.growth={child:'',profiles:{}};
  const lp=db.settings.growth.profiles||{},ip=(incoming.settings.growth.profiles||{});
  db.settings.growth.profiles={...ip,...lp};
  for(const k of Object.keys(ip))db.settings.growth.profiles[k]={...ip[k],...(lp[k]||{})};
  if(!db.settings.growth.child)db.settings.growth.child=incoming.settings.growth.child||''}
 for(const k of Object.keys(incoming))if(k!=='version'&&!(k in db))db[k]=incoming[k];db.version=48;
 for(const k of ['growth','vaccines','milestones','memories'])if(!Array.isArray(db[k]))db[k]=[];
 if(!Array.isArray(db.health))db.health=[];
 if(!Array.isArray(db.bills))db.bills=[];if(!Array.isArray(db.trash))db.trash=[];
 return added}
const recordCount=()=>COLLECTIONS.reduce((a,k)=>a+(db[k]?.length||0),0)+customRecordCount();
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
 return loadGis().then(()=>{ensureTokenClient();ensureTokenClient(DRIVE_FULL_SCOPE);return true}).catch(()=>false)}
function ensureTokenClient(scope){
 if(!window.google?.accounts?.oauth2)return null;
 const cid=driveClientId(),want=scope||driveActiveScope();
 if(want===DRIVE_FULL_SCOPE){
  if(!driveMetaTokenClient||driveMetaTokenClientFor!==cid){
   driveMetaTokenClient=google.accounts.oauth2.initTokenClient({client_id:cid,scope:DRIVE_FULL_SCOPE,callback:()=>{},error_callback:()=>{}});
   driveMetaTokenClientFor=cid}
  return driveMetaTokenClient}
 if(!driveTokenClient||driveTokenClientFor!==cid){
  driveTokenClient=google.accounts.oauth2.initTokenClient({client_id:cid,scope:DRIVE_SCOPE,callback:()=>{},error_callback:()=>{}});
  driveTokenClientFor=cid}
 return driveTokenClient}
function driveReady(){return !!ensureTokenClient()}
function friendlyDriveError(e){
 const m=String(e?.message||e||'');
 if(m.includes('popup_failed_to_open'))return 'Google sign-in popup was blocked. Tap Connect again; if Safari asks, allow the popup.';
 if(m.includes('access_denied')||m.includes('drive_scope_denied'))return 'Drive folder access was not allowed. Nothing changed — backup still works as before. Tap Allow Drive folder access and approve the read-only permission to sync manually created folders.';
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
function requestDriveToken(interactive,opts={}){
 const client=ensureTokenClient(opts.scope);
 if(!client){ // not prepared: load now, caller asks user to tap again
  return prepareDrive().then(ok=>{if(!ok)throw new Error('gis_load_failed');
   throw new Error('gis_just_loaded')})}
 return new Promise((res,rej)=>{
  const timer=setTimeout(()=>rej(new Error('google_timeout_origin')),90000);
  const done=f=>v=>{clearTimeout(timer);f(v)};res=done(res);rej=done(rej);
  client.callback=r=>{if(r?.access_token){
    if(opts.scope===DRIVE_FULL_SCOPE&&r.scope&&!String(r.scope).split(/\s+/).includes(DRIVE_META_SCOPE))
     return rej(new Error('drive_scope_denied'));
    driveToken=r.access_token;driveGrantedScopes=String(r.scope||opts.scope||driveActiveScope());
    driveTokenExp=Date.now()+(((+r.expires_in)||3600)-60)*1000;res(driveToken)}
   else rej(new Error(r?.error||'token_failed'))};
  client.error_callback=e=>rej(new Error(e?.type||e?.message||'token_error'));
  // Called synchronously from the tap handler when interactive: popup allowed.
  client.requestAccessToken({prompt:opts.prompt!==undefined?opts.prompt:(interactive?'':'none')})})}
async function ensureDriveToken(interactive){
 if(driveToken&&Date.now()<driveTokenExp)return driveToken;
 driveToken='';return requestDriveToken(interactive)}
async function driveFetch(url,opts={}){
 const token=await ensureDriveToken(false);
 const r=await fetch(url,{...opts,headers:{...(opts.headers||{}),Authorization:'Bearer '+token}});
 if(r.status===401){driveToken='';driveTokenExp=0}return r}
const DRIVE_FOLDER_MIME='application/vnd.google-apps.folder';
const driveQueryEscape=v=>String(v||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'");
function sectionDriveFolderLink(sec){return sec&&(sec.driveFolderLink||
 (sec.driveFolderId?'https://drive.google.com/drive/folders/'+encodeURIComponent(sec.driveFolderId):''))||''}
async function findAllDriveFolders(name,parentId){
 let q="name='"+driveQueryEscape(name)+"' and mimeType='"+DRIVE_FOLDER_MIME+"' and trashed=false";
 if(parentId)q+=" and '"+driveQueryEscape(parentId)+"' in parents";
 const r=await driveFetch('https://www.googleapis.com/drive/v3/files?q='+encodeURIComponent(q)+
  '&fields=files(id,name,webViewLink,createdTime)&spaces=drive&orderBy=createdTime&pageSize=50');
 if(!r.ok)throw new Error('drive_folder_list_'+r.status);
 return (await r.json()).files||[]}
async function findDriveFolder(name,parentId){
 let q="name='"+driveQueryEscape(name)+"' and mimeType='"+DRIVE_FOLDER_MIME+"' and trashed=false";
 if(parentId)q+=" and '"+driveQueryEscape(parentId)+"' in parents";
 const r=await driveFetch('https://www.googleapis.com/drive/v3/files?q='+encodeURIComponent(q)+
  '&fields=files(id,name,webViewLink,createdTime)&spaces=drive&orderBy=createdTime&pageSize=10');
 if(!r.ok)throw new Error('drive_folder_list_'+r.status);
 return ((await r.json()).files||[])[0]||null}
async function createDriveFolder(name,parentId){
 const existing=await findDriveFolder(name,parentId).catch(()=>null);
 if(existing&&existing.id)return existing;
 const body={name,mimeType:DRIVE_FOLDER_MIME,description:'Family One section folder'};
 if(parentId)body.parents=[parentId];
 const r=await driveFetch('https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink',
  {method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8'},body:JSON.stringify(body)});
 if(!r.ok)throw new Error('drive_folder_create_'+r.status);
 return await r.json()}
let familyFolderPromise=null;
async function ensureFamilyDriveFolder(){
 if(driveState.familyFolderId)return{id:driveState.familyFolderId,webViewLink:driveState.familyFolderLink};
 if(familyFolderPromise)return familyFolderPromise;
 familyFolderPromise=(async()=>{
  const f=await createDriveFolder('Family One','');
  driveState.familyFolderId=f.id||'';driveState.familyFolderLink=f.webViewLink||
   (f.id?'https://drive.google.com/drive/folders/'+f.id:'');saveDriveState();return f})()
  .finally(()=>{familyFolderPromise=null});
 return familyFolderPromise}
const sectionFolderPromises={};
async function ensureSectionDriveFolder(sec){
 if(!sec)return false;
 if(sec.driveFolderId){sec.driveFolderPending=false;return sec.driveFolderId}
 if(!driveState.connected){sec.driveFolderPending=true;saveLocal();return false}
 if(sectionFolderPromises[sec.id])return sectionFolderPromises[sec.id];
 sectionFolderPromises[sec.id]=(async()=>{
  try{
   const parent=await ensureFamilyDriveFolder();
   const f=await createDriveFolder(sec.name,parent.id);
   if(!f||!f.id)throw new Error('drive_folder_no_id');
   sec.driveFolderId=f.id;sec.driveFolderLink=f.webViewLink||
    'https://drive.google.com/drive/folders/'+f.id;sec.driveFolderPending=false;
   delete sec.driveFolderError;save();return f.id;
  }catch(e){sec.driveFolderPending=true;sec.driveFolderError=String(e&&e.message||e);
   saveLocal();throw e}
 })().finally(()=>{delete sectionFolderPromises[sec.id]});
 return sectionFolderPromises[sec.id]}
let missingFoldersPromise=null;
async function createMissingSectionDriveFolders(){
 const missing=(db.sections||[]).filter(x=>x&&!x.driveFolderId);
 if(!missing.length)return 0;
 if(!driveState.connected){missing.forEach(x=>x.driveFolderPending=true);saveLocal();return 0}
 if(missingFoldersPromise)return missingFoldersPromise;
 missingFoldersPromise=(async()=>{let n=0;
  for(const sec of missing)if(await ensureSectionDriveFolder(sec).catch(()=>false))n++;
  if(n&&document.getElementById('sheet')?.hidden)render();return n})()
  .finally(()=>{missingFoldersPromise=null});
 return missingFoldersPromise}

// ---- v29 Drive -> app sync ----
// Family One/<Folder>/<file>  =>  section <Folder> + record for <file>.
// Identity is the Drive file ID: duplicates skipped, rename/move updates the
// same record. Drive deletion NEVER deletes the app record (marked missing).
// App deletion NEVER deletes Drive (no Drive DELETE anywhere in this app).
// drive.file scope: only app-created/opened files are visible; manually
// created Drive folders/files may be invisible until opened/chosen via app.
async function listDriveChildren(parentId){
 const out=[];let pageToken='';
 do{
  const q="'"+driveQueryEscape(parentId)+"' in parents and trashed=false";
  const r=await driveFetch('https://www.googleapis.com/drive/v3/files?q='+encodeURIComponent(q)+
   '&fields=nextPageToken,files(id,name,mimeType,webViewLink,createdTime,modifiedTime,parents,size,description)&spaces=drive&orderBy=name&pageSize=1000'+
   (pageToken?'&pageToken='+encodeURIComponent(pageToken):''));
  if(!r.ok)throw new Error('drive_scan_list_'+r.status);
  const d=await r.json();out.push(...(d.files||[]));pageToken=d.nextPageToken||'';
 }while(pageToken);
 return out}
const driveRecordBaseName=n=>String(n||'Drive file').replace(/\.[^.]+$/,'')||'Drive file';
function findCustomByDriveId(fileId){
 for(const sec of db.sections||[]){const l=customList(sec.id);
  const i=l.findIndex(x=>x&&(String(x.driveFileId||'')===String(fileId)||
   (x.link&&String(x.link).includes('/file/d/'+fileId))||
   (x.driveLink&&String(x.driveLink).includes('/file/d/'+fileId))));
  if(i>=0)return{sec,list:l,index:i,record:l[i]}}
 return null}
let driveScanPromise=null;
async function scanDriveToApp(opts={}){
 if(driveScanPromise)return driveScanPromise;
 if(!driveState.connected)throw new Error('drive_not_connected');
 driveScanPromise=(async()=>{
  const parent=await ensureFamilyDriveFolder();
  if(!parent||!parent.id)throw new Error('drive_family_folder_missing');
  const counts={sectionsCreated:0,sectionsSeen:0,added:0,updated:0,moved:0,missing:0,skipped:0,filesSeen:0,foldersSeen:0};
  const seenFileIds=new Set(),scannedFolderIds=new Set();
  let changed=false;
  async function scanFolder(folder,depth){
   if(!folder||!folder.id||(depth>3&&depth!==99))return;
   scannedFolderIds.add(folder.id);counts.foldersSeen++;
   const bk=builtinKindForFolderName(folder.name);
   if(bk&&depth===0){ // Documents/Medical/School builtin folder: files already have builtin records
    db.settings.builtinFolders=db.settings.builtinFolders||{};
    db.settings.builtinFolders[bk]={driveFolderId:folder.id,driveFolderLink:folder.webViewLink||('https://drive.google.com/drive/folders/'+folder.id)};
    for(const child of await listDriveChildren(folder.id))
     if(child.mimeType!==DRIVE_FOLDER_MIME&&child.id){counts.filesSeen++;seenFileIds.add(child.id)}
    return}
   let sec=(db.sections||[]).find(x=>x.driveFolderId===folder.id)||null;
   if(!sec){const r=ensureSection(folder.name);sec=r.sec;
    if(r.created){counts.sectionsCreated++;changed=true}}
   if(!sec)return;
   counts.sectionsSeen++;
   if(sec.name!==folder.name){sec.name=folder.name;changed=true} // folder renamed in Drive
   if(sec.driveFolderId!==folder.id){sec.driveFolderId=folder.id;changed=true}
   const flink=folder.webViewLink||('https://drive.google.com/drive/folders/'+folder.id);
   if(sec.driveFolderLink!==flink){sec.driveFolderLink=flink;changed=true}
   if(sec.driveFolderPending){sec.driveFolderPending=false;changed=true}
   const children=await listDriveChildren(folder.id);
   for(const child of children){
    if(child.mimeType===DRIVE_FOLDER_MIME){if(depth!==99)await scanFolder(child,depth+1);continue}
    if(!child.id)continue;
    if(depth===99&&String(child.name||'').startsWith('Family-One-Backup'))continue;
    counts.filesSeen++;seenFileIds.add(child.id);
    const link=child.webViewLink||('https://drive.google.com/file/d/'+child.id+'/view');
    const date=String(child.createdTime||child.modifiedTime||'').slice(0,10);
    const found=findCustomByDriveId(child.id);
    if(found){
     const rec=found.record;let dirty=false;
     const set=(k,v)=>{if(v!==undefined&&rec[k]!==v){rec[k]=v;dirty=true}};
     set('name',driveRecordBaseName(child.name));set('link',link);set('driveLink',link);
     set('driveFileId',child.id);set('fileName',child.name||'');set('mimeType',child.mimeType||'');
     if(child.size!==undefined)set('size',+child.size||0);
     if(date&&!rec.date)set('date',date);
     set('driveFolderId',folder.id);set('source',rec.source||'drive-sync');
     if(rec.driveMissing){rec.driveMissing=false;delete rec.driveMissingSince;dirty=true}
     if(found.sec.id!==sec.id){ // moved in Drive -> move record to new section
      found.list.splice(found.index,1);customList(sec.id).unshift(rec);
      counts.moved++;changed=true}
     else if(dirty){counts.updated++;changed=true}
     else counts.skipped++;
    }else if((db.docs||[]).some(d=>String(d.driveFileId||'')===String(child.id))){
     counts.skipped++; // already a Document record; never duplicate by Drive id
    }else{
     customList(sec.id).unshift({id:uid(),name:driveRecordBaseName(child.name),
      owner:'Family',date,expiryDate:'',amount:'',note:'Synced from Google Drive',
      link,driveLink:link,driveFileId:child.id,driveFolderId:folder.id,
      fileName:child.name||'',mimeType:child.mimeType||'',size:+child.size||0,
      source:'drive-sync',importedAt:Date.now(),createdAt:Date.now()});
     counts.added++;changed=true}
   }
  }
  // Scan the stored Family One folder AND any other visible folder with the
  // same name (manual folder may live in a duplicate Family One folder).
  const parents=[parent];
  try{for(const f of await findAllDriveFolders('Family One',''))
   if(f&&f.id&&!parents.some(x=>x.id===f.id))parents.push(f)}catch(e){}
  for(const par of parents){
   const top=await listDriveChildren(par.id);
   for(const child of top)if(child.mimeType===DRIVE_FOLDER_MIME)await scanFolder(child,0);
   // files placed directly in Family One folder (no subfolder) -> Documents-like section
   const loose=top.filter(c=>c.mimeType!==DRIVE_FOLDER_MIME&&c.id&&!String(c.name||'').startsWith('Family-One-Backup'));
   if(loose.length)await scanFolder({id:par.id,name:'Drive Files',webViewLink:par.webViewLink},99).catch(()=>{});
  }
  // Drive-deleted / no-longer-visible: keep app record, only mark it.
  for(const sec of db.sections||[])for(const rec of customList(sec.id)){
   if(!rec||!rec.driveFileId||seenFileIds.has(rec.driveFileId))continue;
   const wasDriveSynced=rec.source==='drive-sync'||!!rec.driveFolderId;
   if(wasDriveSynced&&!rec.driveMissing){
    rec.driveMissing=true;rec.driveMissingSince=Date.now();counts.missing++;changed=true}}
  driveState.lastDriveScanAt=Date.now();saveDriveState();
  if(changed)save();else saveLocal();
  counts.changed=changed;
  if(!counts.foldersSeen&&!counts.filesSeen)
   counts.note=driveState.metadataAccess?'No folders/files found inside Family One in Drive. Create the folder inside the Family One folder, put files in it, then Sync from Drive again.':'No app-visible folders/files found in Family One. Manually created Drive folders are hidden by Google until you tap Allow Drive folder access in Settings and approve the read-only permission.';
  return counts;
 })().finally(()=>{driveScanPromise=null});
 return driveScanPromise}

// ---- v30 copy attached files into section Drive folders ----
// Original untouched, never delete Drive. Record link/id moves to the copy;
// copiedFromId + Drive description prevent duplicate copies.
const BUILTIN_FOLDERS={docs:'Documents',medical:'Medical',school:'School',homework:'School',memories:'Memories'};
function builtinKindForFolderName(name){const n=String(name||'').trim().toLowerCase();
 for(const k of ['docs','medical','school','memories'])if(BUILTIN_FOLDERS[k].toLowerCase()===n)return k;return null}
async function ensureBuiltinDriveFolder(kind){
 const name=BUILTIN_FOLDERS[kind];if(!name)return '';
 db.settings.builtinFolders=db.settings.builtinFolders||{};
 const cur=db.settings.builtinFolders[kind==='homework'?'school':kind];
 if(cur&&cur.driveFolderId)return cur.driveFolderId;
 if(!driveState.connected)return '';
 const parent=await ensureFamilyDriveFolder();
 const f=await createDriveFolder(name,parent.id);
 if(!f||!f.id)throw new Error('drive_folder_no_id');
 db.settings.builtinFolders[kind==='homework'?'school':kind]={driveFolderId:f.id,
  driveFolderLink:f.webViewLink||('https://drive.google.com/drive/folders/'+f.id)};
 saveLocal();return f.id}
function copyTargets(){
 const out=[];
 for(const k of ['docs','medical','school','homework','memories'])
  for(const rec of db[k]||[])out.push({kind:k,label:BUILTIN_FOLDERS[k],rec,
   getFolder:()=>ensureBuiltinDriveFolder(k),
   knownFolder:()=>((db.settings.builtinFolders||{})[k==='homework'?'school':k]||{}).driveFolderId||''});
 for(const sec of db.sections||[])for(const rec of customList(sec.id))
  out.push({kind:'custom:'+sec.id,label:sec.name,rec,sec,
   getFolder:()=>ensureSectionDriveFolder(sec),knownFolder:()=>sec.driveFolderId||''});
 return out}
const recDriveId=rec=>String(rec.driveFileId||parseDriveId(rec.driveLink||rec.link||'')||'');
let copyPromise=null;
async function runCopyToFolders(opts={}){
 if(copyPromise)return copyPromise;
 if(!driveState.connected)throw new Error('drive_not_connected');
 copyPromise=(async()=>{
  const counts={copied:0,skipped:0,already:0,noFile:0,failed:0,total:0,failures:[]};
  const folderChildren={};
  const targets=copyTargets().filter(t=>recDriveId(t.rec));
  counts.total=targets.length;let done=0;
  for(const t of targets){
   done++;if(opts.onProgress)opts.onProgress(done,targets.length,counts);
   const rec=t.rec,srcId=recDriveId(rec);
   if(opts.auto&&rec.copyFailedAt&&Date.now()-rec.copyFailedAt<864e5){counts.skipped++;continue}
   try{
    const folderId=opts.onlyKnownFolders?t.knownFolder():await t.getFolder();
    if(!folderId){counts.skipped++;continue}
    if(rec.driveFolderId===folderId&&(rec.copiedFromId||rec.source==='drive-sync'||rec.uploadedAt)){counts.already++;continue}
    if(!folderChildren[folderId])folderChildren[folderId]=await listDriveChildren(folderId).catch(()=>[]);
    const kids=folderChildren[folderId];
    const existing=kids.find(c=>c.id===srcId)||
     kids.find(c=>String(c.description||'').includes('Family One copy of '+srcId))||
     (rec.copiedFromId?kids.find(c=>String(c.description||'').includes('Family One copy of '+rec.copiedFromId)):null);
    if(existing){ // already in folder / copy exists: just point record at it
     if(existing.id!==srcId&&!rec.copiedFromId)rec.copiedFromId=srcId;
     rec.driveFileId=existing.id;rec.driveFolderId=folderId;
     rec.link=existing.webViewLink||('https://drive.google.com/file/d/'+existing.id+'/view');
     rec.driveLink=rec.link;counts.already++;continue}
    const body={parents:[folderId],description:'Family One copy of '+srcId+' — section '+t.label};
    if(rec.fileName)body.name=rec.fileName;
    const r=await driveFetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(srcId)+
     '/copy?fields=id,name,webViewLink,mimeType,size',
     {method:'POST',headers:{'Content-Type':'application/json; charset=UTF-8'},body:JSON.stringify(body)});
    if(!r.ok)throw new Error('copy_'+r.status+(r.status===403||r.status===404?' (Google drive.file: app may not have permission for this file — open/choose it through the app first)':''));
    const meta=await r.json();if(!meta.id)throw new Error('copy_no_id');
    rec.copiedFromId=srcId;rec.copiedAt=Date.now();delete rec.copyFailedAt;rec.driveFileId=meta.id;
    rec.driveFolderId=folderId;rec.fileName=meta.name||rec.fileName||'';
    if(meta.mimeType)rec.mimeType=meta.mimeType;if(meta.size!==undefined)rec.size=+meta.size||rec.size||0;
    rec.link=meta.webViewLink||('https://drive.google.com/file/d/'+meta.id+'/view');
    rec.driveLink=rec.link;delete rec.driveMissing;delete rec.driveMissingSince;
    kids.push({id:meta.id,name:meta.name,description:body.description,webViewLink:rec.link});
    counts.copied++;saveLocal();
   }catch(e){counts.failed++;rec.copyFailedAt=Date.now();saveLocal();
    if(counts.failures.length<8)counts.failures.push((rec.name||srcId)+': '+String(e&&e.message||e))}
  }
  driveState.lastCopyAt=Date.now();saveDriveState();
  if(counts.copied||counts.already)save();else saveLocal();
  return counts;
 })().finally(()=>{copyPromise=null});
 return copyPromise}
async function copyFilesToSectionFolders(btn){
 const label=btn?btn.textContent:'';
 try{
  if(btn)btn.disabled=true;
  setDriveMsg('Copying attached files into section folders in Google Drive…');
  if(!(driveToken&&Date.now()<driveTokenExp))await ensureTokenFromTap();
  driveState.connected=true;driveState.reconnectV32=false;saveDriveState();
  const c=await runCopyToFolders({onProgress:(d,total,counts)=>{
   const m='Copying… '+d+' / '+total+' file(s) · '+counts.copied+' copied'+(counts.failed?', '+counts.failed+' failed':'');
   if(btn)btn.textContent=m;setDriveMsg(m)}});
  const msg='Copy into section folders ✓ '+c.copied+' copied, '+c.already+' already in folder, '+
   c.skipped+' skipped, '+c.failed+' failed (of '+c.total+' attached file(s)). Originals untouched.'+
   (c.failures.length?' Failed: '+c.failures.join(' · '):'');
  setDriveMsg(msg);toast(c.failed?'Copied with some failures — see Settings':'Files copied into section folders ✓');
  render();return c;
 }catch(e){
  const msg=String(e&&e.message||e).includes('gis_just_loaded')
   ?'Google sign-in is ready now. Tap Copy files into section folders again.':friendlyDriveError(e);
  setDriveMsg('Copy into section folders did not finish. '+msg);toast('Copy failed');return null;
 }finally{if(btn){btn.disabled=false;btn.textContent=label}}}
let autoCopyTimer=null;
function scheduleAutoCopyToFolders(){
 if(!driveState.connected||!(driveToken&&Date.now()<driveTokenExp))return;
 clearTimeout(autoCopyTimer);
 autoCopyTimer=setTimeout(async()=>{
  try{const c=await runCopyToFolders({onlyKnownFolders:true,auto:true});
   if(c&&c.copied)toast('Copied '+c.copied+' file(s) into section folder(s) ✓');
  }catch(e){/* silent auto-copy; manual button shows errors */}
 },3000)}
async function allowDriveFolderAccess(btn){
 const label=btn?btn.textContent:'';
 if(!confirm('Allow Drive folder access?\n\nGoogle will ask for one extra READ-ONLY permission: see names and folder structure of files in your Drive.\n\n• This lets Sync from Drive find folders/files you created manually inside Family One (for example “Test Sync”).\n• It does NOT let the app read file contents, change or delete anything in Drive.\n• Your existing Drive backup keeps working either way.\n\nTap OK, then approve on Google\'s screen.'))return null;
 try{
  if(btn){btn.disabled=true;btn.textContent='Opening Google permission…'}
  setDriveMsg('Opening Google permission for read-only Drive folder access…');
  if(!driveReady()){prepareDrive();throw new Error('gis_just_loaded')}
  await requestDriveToken(true,{scope:DRIVE_FULL_SCOPE,prompt:'consent'});
  driveState.metadataAccess=true;driveState.metadataAccessAt=Date.now();
  driveState.connected=true;driveState.reconnectV32=false;saveDriveState();
  setDriveMsg('Drive folder access allowed ✓ Scanning Family One folder (including manually created folders)…');
  const c=await scanDriveToApp({manual:true});
  const msg='Drive folder access ON ✓ Drive → app sync: '+c.added+' new, '+c.updated+' updated, '+c.moved+
   ' moved, '+c.sectionsCreated+' new section(s)'+(c.note?' '+c.note:'');
  setDriveMsg(msg);toast('Drive folder access ON ✓');render();return c;
 }catch(e){
  const m=String(e&&e.message||e);
  const msg=m.includes('gis_just_loaded')?'Google sign-in is ready now. Tap Allow Drive folder access again.':friendlyDriveError(e);
  setDriveMsg('Drive folder access was not allowed. '+msg+' Existing backup still works as before.');
  toast('Drive folder access not allowed');render();return null;
 }finally{if(btn){btn.disabled=false;btn.textContent=label}}}
async function syncFromDrive(btn){
 const label=btn?btn.textContent:'';
 try{
  if(btn){btn.disabled=true;btn.textContent='Syncing from Drive…'}
  setDriveMsg('Scanning Family One folder in Google Drive…');
  if(!(driveToken&&Date.now()<driveTokenExp))await ensureTokenFromTap();
  driveState.connected=true;driveState.reconnectV32=false;saveDriveState();
  const c=await scanDriveToApp({manual:true});
  const msg='Drive → app sync ✓ '+c.added+' new, '+c.updated+' updated, '+c.moved+
   ' moved, '+c.sectionsCreated+' new section(s)'+(c.missing?', '+c.missing+' marked not seen in Drive (kept in app)':'')+
   (c.note?' '+c.note:'')+(!driveState.metadataAccess?' Tip: tap Allow Drive folder access so manually created Drive folders (like Test Sync) can sync too.':'');
  setDriveMsg(msg);toast(c.added||c.sectionsCreated?'Synced from Drive ✓':'Drive sync done ✓');
  render();return c;
 }catch(e){
  const msg=String(e&&e.message||e).includes('gis_just_loaded')
   ?'Google sign-in is ready now. Tap Sync from Drive again.':friendlyDriveError(e);
  setDriveMsg('Drive → app sync did not finish. '+msg);toast('Drive sync failed');return null;
 }finally{if(btn){btn.disabled=false;btn.textContent=label}}}
let driveAutoScanTimer=null;
function scheduleDriveToAppScan(reason){
 if(!driveState.connected)return;
 const THROTTLE=6*3600e3;
 if(reason==='open'&&Date.now()-(driveState.lastDriveScanAt||0)<THROTTLE)return;
 clearTimeout(driveAutoScanTimer);
 driveAutoScanTimer=setTimeout(async()=>{
  try{
   if(!(driveToken&&Date.now()<driveTokenExp))await ensureDriveToken(false);
   const c=await scanDriveToApp({auto:true,reason});
   if(c&&(c.added||c.sectionsCreated||c.moved))
    toast('Synced from Drive ✓ '+c.added+' new record(s)');
   if(screen==='home'||screen==='settings'||screen==='custom')render();
  }catch(e){/* silent on auto scan; manual button shows the error */}
 },2500)}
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
 // Never delete anything from Drive — dated backup versions are kept.
 }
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
 return requestDriveToken(true).then(t=>{driveState.connected=true;driveState.reconnectV32=false;saveDriveState();return t})}
async function uploadDocumentToDrive(file,folderId){ // resumable upload: works for big phone photos too
 const token=await ensureDriveToken(false),mime=file.type||'application/octet-stream';
 const init=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size,webViewLink,webContentLink,createdTime',
  {method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json; charset=UTF-8',
   'X-Upload-Content-Type':mime,'X-Upload-Content-Length':String(file.size)},
   body:JSON.stringify({name:file.name,mimeType:mime,description:'Uploaded from Family One',...(folderId?{parents:[folderId]}:{})})});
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
   driveState.connected=true;driveState.reconnectV32=false;driveState.pendingSync=true;saveDriveState()}
  else if(!(driveToken&&Date.now()<driveTokenExp)){
   await requestDriveToken(true)} // user tapped: keep popup in gesture
  driveMsg='';clearDriveBusy();if(screen==='settings')render();
  await scanDriveToApp({auto:true,reason:'connect'}).catch(()=>null);
  await createMissingSectionDriveFolders().catch(()=>0);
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
   await requestDriveToken(true);driveState.connected=true;driveState.reconnectV32=false;saveDriveState()}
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
  scanDriveToApp({auto:true,reason:'connect'}).catch(()=>null).then(()=>createMissingSectionDriveFolders()).then(n=>{if(n)toast('Created '+n+' Drive section folder(s) ✓')}).catch(()=>{});
 }catch(e){const msg=String(e?.message||e).includes('gis_just_loaded')
   ?'Google sign-in is ready now. Tap Restore again.':friendlyDriveError(e);
  setDriveMsg('Restore did not work. '+msg+' Current data unchanged.');toast('Restore failed')}
 finally{clearDriveBusy()}}
function disconnectDrive(){
 const t=driveToken;driveToken='';driveTokenExp=0;
 driveState.connected=false;driveState.fileId='';driveState.pendingSync=false;driveState.lastSyncedAt=0;driveState.metadataAccess=false;driveState.metadataAccessAt=0;driveMsg='';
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

// ---- v37/v39/v40: Auto-Sync (private Drive inbox; Jan 2027+ Money + bill reminders) ----
// App creates Family-One-Transactions-Inbox.json first so drive.file can read it.
// Muse appends records to that file ID; app merges new ones only. Never deletes.
const TXN_INBOX_FILE='Family-One-Transactions-Inbox.json';
let txnSyncState='idle',txnSyncBusy=false,txnSyncLastAttempt=0;
function txnSyncLastText(){const at=driveState.lastInboxSyncAt;
 return 'Last synced: '+(at?new Date(at).toLocaleString('en-IN'):'Not synced yet')+
  (driveState.lastInboxResult?' · Last result: '+driveState.lastInboxResult:'')}
function txnSyncStatusText(){
 if(!db.settings.txnAutoSyncEnabled)return 'Auto-sync is OFF. Turn it ON or tap Sync Now once to set up.';
 if(txnSyncState==='checking')return 'Checking for new entries…';
 if(txnSyncState==='reconnect')return 'Tap to reconnect Drive to sync.';
 if(txnSyncState==='offline')return "Couldn't check — you appear offline. Tap to retry.";
 if(txnSyncState==='corrupt')return "Couldn't read the inbox file — nothing was changed. Tap to retry.";
 if(txnSyncState==='setup')return 'Tap Sync Now once to create the private inbox in your Drive.';
 if(txnSyncState==='error')return "Couldn't check — tap to retry.";
 return driveState.lastInboxResult||'Already up to date'}
function txnSyncStripHtml(){
 let main,sub;
 if(!db.settings.txnAutoSyncEnabled){main='🔁 Transactions sync · Tap to set up auto-sync';sub='January 2027 onwards · private Drive inbox · duplicates skipped'}
 else if(txnSyncState==='checking'){main='🔁 Transactions sync · Checking for new entries…';sub='Please wait a moment'}
 else if(txnSyncState==='reconnect'){main='🔁 Transactions sync · Tap to reconnect Drive';sub='Google sign-in expired — one tap to continue'}
 else if(txnSyncState==='offline'){main="🔁 Transactions sync · Couldn't check — offline";sub='Tap to retry when internet is back'}
 else if(txnSyncState==='corrupt'){main="🔁 Transactions sync · Couldn't read inbox";sub='Nothing was changed · tap to retry'}
 else if(txnSyncState==='setup'){main='🔁 Transactions sync · Tap to finish setup';sub='Creates the private inbox file in your Drive'}
 else if(txnSyncState==='error'){main="🔁 Transactions sync · Couldn't check";sub='Tap to retry'}
 else{main='✅ Transactions sync · '+(driveState.lastInboxResult||'Already up to date');
  sub=driveState.lastInboxSyncAt?'Last synced '+new Date(driveState.lastInboxSyncAt).toLocaleString('en-IN'):'Tap to check now'}
 return `<button type="button" class="txnstrip" id="txnSyncStrip" aria-live="polite"><span>${esc(main)}</span><small>${esc(sub)}</small></button>`}
function refreshTxnSyncUI(){
 const strip=document.getElementById('txnSyncStrip');
 if(strip){const tmp=document.createElement('div');tmp.innerHTML=txnSyncStripHtml();
  const fresh=tmp.firstElementChild;strip.replaceWith(fresh);
  fresh.onclick=()=>syncTransactions({interactive:true,manual:true})}
 const st=document.getElementById('txnSyncStatus');if(st)st.textContent=txnSyncStatusText();
 const last=document.getElementById('txnSyncLast');if(last)last.textContent=txnSyncLastText();
 const src=document.getElementById('txnSyncSource');
 if(src&&driveState.inboxFileId)src.textContent='Source: Family-One-Transactions-Inbox.json in your Drive (file ID '+driveState.inboxFileId+')'}
const txnNorm=v=>String(v||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const txnMoneyKey=x=>x.type+'|'+txnNorm(x.name)+'|'+(+x.amount)+'|'+(x.date||'');
function mergeInboxRecords(records){
 const out={added:0,addedMoney:0,addedBills:0,addedHealth:0,updated:0,updatedBills:0,updatedHealth:0,duplicates:0,ignored:0,invalid:0};
 if(!Array.isArray(records))return out;
 const seenIds=new Set(db.money.map(x=>x&&x.externalId).filter(Boolean));
 const seenBillIds=new Set(db.bills.map(x=>x&&x.externalId).filter(Boolean));
 const tomb=new Set(db.settings.txnSyncTombstones||[]);
 const seenKeys=new Set(db.money.map(txnMoneyKey));
 const billKey=x=>txnNorm(x.name)+'|'+billRepeat(x)+'|'+(billRepeat(x)==='monthly'?Math.min(31,Math.max(1,+x.dueDay||1)):(x.dueDate||''));
 const seenBillKeys=new Set(db.bills.map(billKey));
 for(const r of records){
  if(!r||typeof r!=='object'){out.invalid++;continue}
  const externalId=String(r.externalId||'').trim(),name=String(r.name||'').trim(),
   kind=String(r.kind||r.type||'').toLowerCase();
  // v39/v40: loan / bill / insurance reminder records. New externalId adds;
  // same externalId updates editable fields in place (id + paid history kept).
  // Tombstoned (deleted) bills are never resurrected or updated.
  if(kind==='bill'||kind==='reminder-bill'){
   const repeat=['monthly','yearly','once'].includes(String(r.repeat||'').toLowerCase())
     ?String(r.repeat).toLowerCase():(r.dueDate?'once':'monthly');
   const dueDay=Math.round(+r.dueDay),dueDate=String(r.dueDate||'').trim();
   const amount=r.amount===null||r.amount===undefined||r.amount===''?0:+r.amount;
   const remindRaw=r.remindDaysBefore??r.remindDays;
   const remindDays=remindRaw===undefined||remindRaw===null?3:Math.round(+remindRaw);
   const dueOk=repeat==='monthly'?(dueDay>=1&&dueDay<=31):!!billBaseDate({dueDate});
   if(!externalId||!name||!dueOk||!(amount>=0)||!(remindDays>=0&&remindDays<=60)){out.invalid++;continue}
   if(tomb.has(externalId)||seenIds.has(externalId)){out.duplicates++;continue}
   const fields={name,amount,repeat,
    dueDay:repeat==='monthly'?dueDay:+dueDate.slice(8),dueDate:repeat==='monthly'?'':dueDate,
    category:String(r.category||'Other').trim()||'Other',remindDays,
    owner:String(r.owner||'Family').trim()||'Family',note:String(r.note||'').trim(),
    source:String(r.source||'Transactions Auto-Sync').trim()};
   let existing=db.bills.find(x=>x&&x.externalId===externalId);
   if(!existing){ // adopt a same name+repeat bill that has no externalId yet
    // (e.g. created manually / deduped in v39) instead of duplicating it
    const cands=db.bills.filter(x=>x&&!x.externalId&&txnNorm(x.name)===txnNorm(name)&&billRepeat(x)===repeat);
    if(cands.length===1)existing=cands[0]}
   if(existing){
    const changed=['name','amount','repeat','dueDay','dueDate','category','remindDays','owner','note']
     .some(k=>String(existing[k]??'')!==String(fields[k]??''));
    if(!changed&&existing.externalId===externalId){out.duplicates++;continue}
    seenBillKeys.delete(billKey(existing));
    Object.assign(existing,fields,{externalId,updatedAt:Date.now()});
    // id, paidMonths, paidOccurrences, paidYears, paidOnce, autoSyncedAt kept
    seenBillIds.add(externalId);seenBillKeys.add(billKey(existing));
    out.updated++;out.updatedBills++;continue}
   const rec={id:uid(),externalId,...fields,
    paidMonths:[],paidOccurrences:[],autoSyncedAt:Date.now()};
   if(seenBillKeys.has(billKey(rec))){out.duplicates++;continue}
   db.bills.push(rec);seenBillIds.add(externalId);seenBillKeys.add(billKey(rec));
   out.added++;out.addedBills++;continue}
  if(kind==='health'){const metric=String(r.metric||'').toLowerCase(),date=String(r.date||'').trim(),
    member=String(r.member||r.owner||'Seenu').trim()||'Seenu',value=+r.value;
   if(metric&&!HEALTH_METRICS[metric]){out.ignored++;continue} if(!externalId||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!(value>=0)){out.invalid++;continue}
   const hs=healthSettings();
   if(hs.configured&&(!hs.enabled||hs.toggles[metric]===false)){out.ignored++;continue}
   if(tomb.has(externalId)){out.duplicates++;continue}
   if(!Array.isArray(db.health))db.health=[];
   const fields={name:HEALTH_METRICS[metric].label+' — '+healthFmt(metric,value),member,metric,value,
    unit:String(r.unit||HEALTH_METRICS[metric].unit),date,note:String(r.note||'').trim(),
    source:String(r.source||'Apple Health via Muse').trim(),externalId,autoSyncedAt:Date.now()};
   if(metric==='weight'&&db.health.some(x=>x&&x.metric==='weight'&&canonKey(x.member||'Seenu')===canonKey(member)&&healthMonthKey(x.date)===healthMonthKey(date)&&(x.manualCorrected||/manual/i.test(x.source||'')))){out.duplicates++;continue}
    let existing=db.health.find(x=>x&&x.externalId===externalId)||db.health.find(x=>healthKey(x)===healthKey(fields));
   if(existing){
    if(existing.manualCorrected||/manual/i.test(existing.source||'')){out.duplicates++;continue}
    if(+existing.value===value&&existing.externalId===externalId){out.duplicates++;continue}
    Object.assign(existing,fields,{updatedAt:Date.now()});out.updated++;out.updatedHealth++;continue}
   db.health.push({id:uid(),...fields,createdAt:Date.now()});out.added++;out.addedHealth++;continue}
  const type=kind,amount=+r.amount,date=String(r.date||'').trim();
  if(!externalId||(type!=='income'&&type!=='expense')||!name||!(amount>0)||!/^\d{4}-\d{2}-\d{2}$/.test(date)){out.invalid++;continue}
  if(date<'2027-01-01'){out.ignored++;continue} // Jan 2027 onwards only
  const rec={id:uid(),externalId,type,name,category:String(r.category||'Other').trim()||'Other',
   amount,date,owner:String(r.owner||'Family').trim()||'Family',
   note:String(r.note||'').trim(),source:String(r.source||'Transactions Auto-Sync').trim(),
   emi:false,dueDay:+date.slice(8)||1,autoSyncedAt:Date.now()};
  if(seenIds.has(externalId)||seenBillIds.has(externalId)||tomb.has(externalId)||seenKeys.has(txnMoneyKey(rec))){out.duplicates++;continue}
  db.money.push(rec);seenIds.add(externalId);seenKeys.add(txnMoneyKey(rec));out.added++;out.addedMoney++}
 return out}
async function findTxnInboxFile(){
 const q=encodeURIComponent("name='"+TXN_INBOX_FILE+"' and trashed=false");
 const r=await driveFetch('https://www.googleapis.com/drive/v3/files?q='+q+'&fields=files(id,name,modifiedTime)&spaces=drive&orderBy=modifiedTime desc');
 if(!r.ok)throw new Error('inbox_list_'+r.status);
 return ((await r.json()).files||[])[0]||null}
async function ensureTxnInboxFile(createIfMissing){
 if(driveState.inboxFileId)return driveState.inboxFileId;
 const found=await findTxnInboxFile().catch(()=>null);
 if(found&&found.id){driveState.inboxFileId=found.id;saveDriveState();return found.id}
 if(!createIfMissing)return '';
 const parent=await ensureFamilyDriveFolder().catch(()=>null);
 const boundary='familyone'+Date.now();
 const meta={name:TXN_INBOX_FILE,mimeType:'application/json',
  description:'Family One Transactions Auto-Sync inbox. Private. App-created so Family One can read it.'};
 if(parent&&parent.id)meta.parents=[parent.id];
 const content=JSON.stringify({app:'Family One Transactions Inbox',version:1,records:[]},null,2);
 const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+
  '\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n'+content+'\r\n--'+boundary+'--';
 const r=await driveFetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',
  {method:'POST',headers:{'Content-Type':'multipart/related; boundary='+boundary},body});
 if(!r.ok)throw new Error('inbox_create_'+r.status);
 driveState.inboxFileId=(await r.json()).id||'';saveDriveState();
 return driveState.inboxFileId}
async function syncTransactions(opts={}){
 const interactive=opts.interactive===true,manual=opts.manual===true;
 if(txnSyncBusy)return false;
 if(!db.settings.txnAutoSyncEnabled&&!manual){txnSyncState='off';refreshTxnSyncUI();return false}
 if(manual&&!db.settings.txnAutoSyncEnabled){db.settings.txnAutoSyncEnabled=true;saveLocal()}
 if(!manual&&Date.now()-txnSyncLastAttempt<5*60*1000)return false; // throttle open/foreground checks
 txnSyncLastAttempt=Date.now();
 if(navigator.onLine===false){txnSyncState='offline';refreshTxnSyncUI();
  if(manual)toast('Offline — transactions will sync when internet is back');return false}
 txnSyncBusy=true;txnSyncState='checking';refreshTxnSyncUI();
 try{
  if(interactive){if(!driveReady()){await prepareDrive();throw new Error('gis_just_loaded')}
   await requestDriveToken(true)}
  else await ensureDriveToken(false); // silent; failure -> reconnect state, never false "synced"
  driveState.connected=true;driveState.reconnectV32=false;saveDriveState();
  const fileId=await ensureTxnInboxFile(interactive);
  if(!fileId){txnSyncState='setup';refreshTxnSyncUI();return false}
  const r=await driveFetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(fileId)+'?alt=media');
  if(r.status===404){driveState.inboxFileId='';saveDriveState();txnSyncState='setup';refreshTxnSyncUI();return false}
  if(!r.ok)throw new Error('inbox_download_'+r.status);
  const text=await r.text();
  let data;try{data=text.trim()?JSON.parse(text):{records:[]}}catch{txnSyncState='corrupt';
   driveState.lastInboxResult='Inbox file could not be read — nothing changed';saveDriveState();refreshTxnSyncUI();
   if(manual)toast('Inbox file could not be read — nothing changed');return false}
  const records=Array.isArray(data)?data:(data&&Array.isArray(data.records)?data.records:null);
  if(records===null){txnSyncState='corrupt';
   driveState.lastInboxResult='Inbox file format not recognised — nothing changed';saveDriveState();refreshTxnSyncUI();return false}
  const res=mergeInboxRecords(records);
  driveState.lastInboxSyncAt=Date.now();
  const resParts=[];
  if(res.added)resParts.push('Synced '+res.added+' new record'+(res.added>1?'s':'')+(res.addedBills?' ('+res.addedBills+' bill reminder'+(res.addedBills>1?'s':'')+')':'')+(res.addedHealth?' ('+res.addedHealth+' health)':''));
  if(res.updated)resParts.push('Updated '+res.updated+' record'+(res.updated>1?'s':'')+(res.updatedHealth?' ('+res.updatedHealth+' health)':''));
  driveState.lastInboxResult=resParts.length?resParts.join(' · '):'Already up to date';
  if(res.duplicates)driveState.lastInboxResult+=' · '+res.duplicates+' duplicate'+(res.duplicates>1?'s':'')+' skipped';
  saveDriveState();
  if(res.addedHealth||res.updatedHealth)healthSettings().lastSyncedAt=Date.now();
  if(res.added||res.updated){saveLocal();scheduleDriveAuto();if(['home','money','health','medical'].includes(screen))render();
   toast('✓ '+driveState.lastInboxResult.split(' · duplicate')[0])}
  else if(manual)toast('✓ Already up to date');
  txnSyncState='idle';refreshTxnSyncUI();
  if(screen==='settings')render();
  return true;
 }catch(e){
  const m=String(e&&e.message||e);
  txnSyncState=/popup|token|access_denied|gis_|google_timeout|401|auth/i.test(m)?'reconnect':'error';
  refreshTxnSyncUI();
  if(manual)toast(txnSyncState==='reconnect'?'Tap Sync Now and choose your Google account to reconnect Drive':'Could not check transactions — tap to retry');
  return false;
 }finally{txnSyncBusy=false;refreshTxnSyncUI()}}
window.FamilyOneHealth={healthFor,healthWeightForMonth,healthMonthlyWeights,healthFmt,healthSettings,healthEntries,getDb:()=>db};
window.FamilyOneGrowth={growthPercentile,whoValueAt,growthEntries,growthChildren,growthProfile,growthSetupChecklist,getDb:()=>db};
window.FamilyOneTxnSync={syncTransactions,mergeInboxRecords,ensureTxnInboxFile,
 getState:()=>({state:txnSyncState,enabled:db.settings.txnAutoSyncEnabled,inboxFileId:driveState.inboxFileId,
  lastInboxSyncAt:driveState.lastInboxSyncAt,lastInboxResult:driveState.lastInboxResult,
  tombstones:[...(db.settings.txnSyncTombstones||[])]}),
 _setStateForTest:st=>{txnSyncState=st;refreshTxnSyncUI()}};

window.FamilyOneDocs={shareDoc,downloadDoc,openPrintDoc,docDownloadUrl,docDriveId};
window.FamilyOneDrive={backupAllToDrive,restoreFromDrive,runDriveBackup,mergeBackup,backupObject,backupPreview,prepareDrive,driveReady,uploadDocumentToDrive,ensureTokenFromTap,getState:()=>driveState,openImportDrive,listAppDriveFiles,saveImportedDoc,parseDriveId,scheduleDriveAuto,ensureFamilyDriveFolder,ensureSectionDriveFolder,createMissingSectionDriveFolders,sectionDriveFolderLink,scanDriveToApp,syncFromDrive,allowDriveFolderAccess,DRIVE_SCOPE,DRIVE_META_SCOPE,DRIVE_FULL_SCOPE,getGrantedScopes:()=>driveGrantedScopes,runCopyToFolders,copyFilesToSectionFolders,ensureBuiltinDriveFolder,scheduleDriveToAppScan,listDriveChildren,findCustomByDriveId,_setStateForTest:patch=>{Object.assign(driveState,patch);saveDriveState()},_setTokenForTest:t=>{driveToken=t;driveTokenExp=Date.now()+3600e3}};

saveLocal();render();appReady=true;initSyncIfNeeded();checkNotifications();armAutoLock();if(db.settings.lock)lockApp();
if(driveState.connected&&driveState.pendingSync)scheduleDriveAuto(); // retry pending backup on open
scheduleDriveToAppScan('open'); // throttled Drive -> app scan on open
// ---- v34: auto-update for home-screen bookmark / PWA ----
// Problem: bookmark kept opening old cached version; user had to paste ?v=N link.
// Fix: version.json (network, no-cache) checked on open + when app regains focus;
// if server version > APP_VERSION, show tap-to-update banner. Tap clears caches,
// unregisters old service worker and reloads ?v=new. localStorage data untouched.
function updateStatusText(){if(updateInfo&&updateInfo.version>APP_VERSION)
  return '🆕 Update available: Family One v'+updateInfo.version+' (you have v'+APP_VERSION+'). Tap Check for update / the banner to update. Data is kept.';
 if(updateCheckState==='latest')return '✅ You are on the latest version (v'+APP_VERSION+').';
 if(updateCheckState==='error')return 'Could not check for update (offline?). You are on v'+APP_VERSION+'.';
 return 'Checking for update… You are on v'+APP_VERSION+'.'}
function showUpdateBanner(){if(!updateInfo||updateInfo.version<=APP_VERSION)return;
 let b=document.getElementById('updateBanner');
 if(!b){b=document.createElement('button');b.type='button';b.id='updateBanner';
  b.setAttribute('aria-label','Update Family One');document.body.appendChild(b);
  b.onclick=()=>applyUpdate()}
 b.textContent='🆕 Update available — Family One v'+updateInfo.version+' · Tap to update (data kept)';
 b.hidden=false}
async function checkForUpdate(manual){const now=Date.now();
 if(updateChecking)return updateInfo;
 if(!manual&&now-lastUpdateCheck<60000)return updateInfo; // throttle focus checks
 updateChecking=true;lastUpdateCheck=now;updateCheckState='checking';refreshVersionBadge();
 const st=document.getElementById('updateStatus');
 if(manual&&st)st.textContent='Checking for update…';
 try{const r=await fetch('version.json?t='+now,{cache:'no-store'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  const j=await r.json();const v=parseInt(j&&j.version,10);
  if(v>APP_VERSION){updateInfo={version:v};updateCheckState='update';showUpdateBanner();refreshVersionBadge();
   if(st)st.textContent=updateStatusText();
   if(manual)toast('🆕 Update available v'+v+' — tap the banner to update')}
  else{updateInfo=null;updateCheckState='latest';refreshVersionBadge();const b=document.getElementById('updateBanner');if(b)b.hidden=true;
   if(st)st.textContent='✅ You are on the latest version (v'+APP_VERSION+').';
   if(manual)toast('✅ Latest version v'+APP_VERSION)}}
 catch(e){updateCheckState=updateInfo?'update':'error';refreshVersionBadge();if(st)st.textContent='Could not check for update (offline?). You are on v'+APP_VERSION+'.';
  if(manual)toast('Could not check for update — check internet')}
 finally{updateChecking=false}
 return updateInfo}
async function applyUpdate(){const v=updateInfo&&updateInfo.version;
 toast('Updating Family One… data is kept');
 try{if(window.caches){const ks=await caches.keys();
   await Promise.all(ks.map(k=>caches.delete(k)))}}catch(e){}
 try{if('serviceWorker'in navigator){const regs=await navigator.serviceWorker.getRegistrations();
   await Promise.all(regs.map(r=>r.unregister()))}}catch(e){}
 const u=new URL(location.href);u.searchParams.set('v',v||APP_VERSION);
 location.replace(u.toString())}
window.FamilyOneUpdate={APP_VERSION,checkForUpdate,applyUpdate,getUpdateInfo:()=>updateInfo,
 _setUpdateInfoForTest:v=>{updateInfo=v?{version:v}:null;updateCheckState=v?'update':'latest';showUpdateBanner();refreshVersionBadge()},getUpdateState:()=>updateCheckState};
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
checkForUpdate(false);syncTransactions();
document.addEventListener('visibilitychange',()=>{if(!document.hidden){checkForUpdate(false);syncTransactions()}});
window.addEventListener('focus',()=>{checkForUpdate(false);syncTransactions()});
