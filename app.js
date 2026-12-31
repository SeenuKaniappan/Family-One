'use strict';
const KEY='familyOneV1';
const seed={version:5,settings:{familyName:'Seenu family'},
money:[
{id:'m1',type:'income',name:'TATA credit',amount:69992,date:'2026-12-31'},
{id:'m2',type:'income',name:'Olympia Opaline rent',amount:17600,date:'2026-12-31'},
{id:'m3',type:'income',name:'Car shed Saravana Avenue',amount:10000,date:'2026-12-31'},
{id:'m4',type:'expense',name:'SBI home loan EMI',amount:28500,date:'2026-12-31',emi:true,dueDay:1},
{id:'m5',type:'expense',name:'Indian Bank car EMI',amount:17833,date:'2026-12-31',emi:true,dueDay:1},
{id:'m6',type:'expense',name:'Tata Capital EMI',amount:12450,date:'2026-12-03',emi:true,dueDay:3},
{id:'m7',type:'expense',name:'Axis personal loan EMI',amount:8279,date:'2026-12-05',emi:true,dueDay:5},
{id:'m8',type:'expense',name:'MyGate maintenance',amount:3500,date:'2026-12-16'},
{id:'m9',type:'expense',name:'Tata AIA premium',amount:3223,date:'2026-12-11'}],
people:[{id:'p1',name:'Seenu',note:'Father'},{id:'p2',name:'Yasodha',note:'Mother'},
{id:'p3',name:'Harini',note:'7 years · Class 2'},{id:'p4',name:'Pranava Vel',note:'1 year'}],
docs:[{id:'d1',name:'Car RC / Insurance',note:'Insurance expiry 25 Jun 2027'},
{id:'d2',name:'House papers',note:'Drive link add later'},{id:'d3',name:'Aadhaar / PAN',note:'Private, family only'}],
reminders:[{id:'r1',name:'Harini leg ointment',when:'Daily 9:00 PM',done:false},
{id:'r2',name:'Harini English words',when:'Daily 10:30 AM',done:false},
{id:'r3',name:'Tata Capital EMI ₹12,450',when:'3rd monthly',done:false},
{id:'r4',name:'Axis EMI ₹8,279',when:'5th monthly',done:false}],
medical:[{id:'md1',name:'Harini',note:'Leg ointment nightly 9 PM'}],
school:[{id:'s1',name:'Harini Class 2',note:'5 English words daily · Bharatanatyam · drawing'}]};
const clone=o=>JSON.parse(JSON.stringify(o));
let db;try{db=JSON.parse(localStorage.getItem(KEY))||clone(seed)}catch{db=clone(seed)}
for(const k of Object.keys(seed)) if(!Array.isArray(db[k])&&k!=='version'&&k!=='settings')db[k]=clone(seed[k]);
if(!db.settings||typeof db.settings!=='object')db.settings=clone(seed.settings);
if(!String(db.settings.familyName||'').trim())db.settings.familyName='Seenu family';
db.version=5;
const save=()=>{localStorage.setItem(KEY,JSON.stringify(db));scheduleDriveAuto()};
const fmt=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let screen='home';
const screens=[['home','🏠','Home'],['money','💰','Money'],['family','👨‍👩‍👧','Family'],['docs','📁','Documents'],['reminders','🔔','Reminders'],['medical','🏥','Medical'],['school','🎒','School'],['settings','⚙️','Settings']];
const totals=()=>{let i=0,e=0;db.money.forEach(m=>m.type==='income'?i+=+m.amount:e+=+m.amount);return{i,e,b:i-e}};
function toast(t){const el=document.getElementById('toast');el.textContent=t;el.hidden=false;setTimeout(()=>el.hidden=true,2200)}
function rows(list,fn){return list.length?list.map(fn).join(''):'<div class="row">Nothing yet</div>'}
function render(){
 document.getElementById('subtitle').textContent=screens.find(s=>s[0]===screen)[2];
 const t=totals(),app=document.getElementById('app');let h='';
 if(screen==='home'){
  const emi=db.money.filter(m=>m.emi),emiTotal=emi.reduce((a,m)=>a+ +m.amount,0);
  const nextRem=db.reminders.find(r=>!r.done);
  const card=(go,icon,title,line1,line2)=>`<button class="card" data-go="${go}"><span class="cardicon">${icon}</span><b>${title}</b><small>${line1}</small><small>${line2}</small><em>Open ›</em></button>`;
  h=`<div class="greet"><b>Welcome, ${esc(db.settings.familyName)}</b><span>Everything for your home, in one place.</span></div>
  ${nextRem?`<button class="nexttoday" data-go="reminders"><span>Next today</span><b>${esc(nextRem.name)} · ${esc(nextRem.when)}</b><em>›</em></button>`:''}
  <h3 class="allcards">All cards</h3>
  <div class="cards">
  ${card('money','💰','Money',`Balance ${fmt(t.b)} this month`,`Income ${fmt(t.i)} · Expense ${fmt(t.e)}`)}
  ${card('family','👨‍👩‍👧‍👦','Family',db.people.map(x=>esc(x.name)).slice(0,4).join(' · '),`${db.people.length} members`)}
  ${card('docs','📁','Documents','Aadhaar, RC, house papers',`${db.docs.length} documents saved`)}
  ${card('reminders','🔔','Reminders',`${db.reminders.filter(r=>!r.done).length} pending`,nextRem?esc(nextRem.name):'All done ✓')}
  ${card('medical','🏥','Medical','Records & emergency card',db.medical[0]?esc(db.medical[0].name)+' — '+esc(db.medical[0].note):'No notes yet')}
  ${card('school','🎒','School',db.school[0]?esc(db.school[0].name):'No notes yet',db.school[0]?esc(db.school[0].note):'Homework · Fees · Words')}
  <button class="card billscard" data-go="money"><span class="cardicon">🧾</span><span class="billtext"><b>Bills &amp; EMI</b><small>${emi.length} EMIs · ${fmt(emiTotal)} monthly · Next EMI due day ${Math.min(...emi.map(m=>m.dueDay||31))}</small></span><em>Pay ›</em></button>
  </div>`}
 if(screen==='money'){h=`<div class="hero"><small>Balance</small><b>${fmt(t.b)}</b><span>Income ${fmt(t.i)} · Expense ${fmt(t.e)}</span></div>
 <button class="primary" data-add="money">+ Add income / expense</button><h3>EMI list</h3>
 ${rows(db.money.filter(m=>m.emi),m=>`<div class="row"><span>${esc(m.name)}<small>Due day ${m.dueDay||'-'} monthly</small></span><em>${fmt(m.amount)}</em></div>`)}
 <h3>All entries (tap to delete)</h3>${rows([...db.money].reverse(),m=>`<button class="row" data-del-money="${m.id}"><span>${m.type==='income'?'⬆':'⬇'} ${esc(m.name)}<small>${esc(m.date)}</small></span><em class="${m.type==='expense'?'neg':''}">${m.type==='income'?'+':'−'}${fmt(m.amount)}</em></button>`)}`}
 if(screen==='family'){h=`<button class="primary" data-add="people">+ Add family member</button>`+
  rows(db.people,p=>`<div class="person"><i>${esc(p.name[0]||'?')}</i><div><b>${esc(p.name)}</b><span>${esc(p.note)}</span></div></div>`)+
  `<div class="alert">🚨 Emergency: keep family phone numbers here later.</div>`}
 if(screen==='docs'){h=`<button class="primary" data-add="docs">+ Add document</button>`+
  rows(db.docs,d=>`<div class="row"><span>📄 ${esc(d.name)}<small>${esc(d.note)}</small></span><em>›</em></div>`)+
  `<div class="alert">Private. Only family. Files stay in Drive, link can be saved in note.</div>`}
 if(screen==='reminders'){h=`<button class="primary" data-add="reminders">+ Add reminder</button>`+
  rows(db.reminders,r=>`<button class="row ${r.done?'done':''}" data-toggle="${r.id}"><span>${r.done?'✅':'🔔'} ${esc(r.name)}<small>${esc(r.when)}</small></span><em>${r.done?'Done':'Tap done'}</em></button>`)}
 if(screen==='medical'){h=`<button class="primary" data-add="medical">+ Add medical note</button>`+
  rows(db.medical,m=>`<div class="row"><span>🏥 ${esc(m.name)}<small>${esc(m.note)}</small></span></div>`)}
 if(screen==='school'){h=`<button class="primary" data-add="school">+ Add school note</button>`+
  rows(db.school,m=>`<div class="row"><span>🎒 ${esc(m.name)}<small>${esc(m.note)}</small></span></div>`)}
 if(screen==='settings'){h=`<div class="settingsbox"><h3>Family name</h3>
 <label for="familyName">Name shown on Home</label>
 <input id="familyName" maxlength="60" value="${esc(db.settings.familyName)}" placeholder="Seenu family">
 <button class="primary" id="saveSettings">Save settings</button>
 <p>Saved on this phone and included in backup.</p></div>
 <div class="settingsbox"><h3>☁️ Google Drive backup</h3>
 <p>Backs up <b>everything</b> — money, family, documents, reminders, medical, school and settings — to <b>Family-One-Backup.json</b> in your own Drive. The app can access only files it creates (drive.file).</p>
 <p id="driveStatus" role="status" aria-live="polite">${esc(driveStatusText())}</p>
 <p id="driveLast">${driveState.lastSyncedAt?'Last backup: '+esc(new Date(driveState.lastSyncedAt).toLocaleString('en-IN')):'Last backup: Not backed up yet'}</p>
 <label class="toggle"><input type="checkbox" id="driveAuto" ${driveState.autoBackupEnabled!==false?'checked':''}> Auto backup after every change</label>
 ${driveState.connected?`<button type="button" class="primary" id="driveBackupNow">☁️ Backup now — everything</button>
 <button type="button" class="ghost" id="driveRestore">⬆️ Restore from Google Drive</button>
 <button type="button" class="ghost" id="driveDisconnect">Disconnect Drive</button>`
 :`<button type="button" class="primary" id="driveConnect">Connect Google Drive &amp; backup everything</button>
 <button type="button" class="ghost" id="driveRestore">⬆️ Restore from Google Drive</button>`}
 <details><summary>Advanced</summary>
 <label>Custom Google OAuth Client ID (optional)</label>
 <input id="driveClientId" value="${esc(driveState.clientId||'')}" placeholder="Leave blank for built-in">
 <button type="button" class="ghost" id="driveClientSave">Save Client ID</button>
 <p>If Google shows an origin error, add this site origin to the OAuth client's Authorized JavaScript origins in Google Cloud Console.</p></details></div>
 <button class="ghost" id="settingsBackup">File backup / restore (JSON)</button>`}
 app.innerHTML=h;
 document.getElementById('nav').innerHTML=
  `<button data-go="home" class="${screen==='home'?'on':''}">🏠<span>Home</span></button>
   <button data-go="money" class="${screen==='money'?'on':''}">💰<span>Money</span></button>
   <button class="plus" data-add="money" aria-label="Add">+</button>
   <button data-go="reminders" class="${screen==='reminders'?'on':''}">🔔<span>Remind</span></button>
   <button data-go="family" class="${screen==='family'?'on':''}">👨‍👩‍👧<span>Family</span></button>`;
 document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{screen=b.dataset.go;render();scrollTo(0,0)});
 document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>openAdd(b.dataset.add));
 document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>{const r=db.reminders.find(x=>x.id===b.dataset.toggle);r.done=!r.done;save();render()});
 document.querySelectorAll('[data-del-money]').forEach(b=>b.onclick=()=>{if(confirm('Delete this entry?')){db.money=db.money.filter(x=>x.id!==b.dataset.delMoney);

save();render();prepareDrive();toast('Deleted')}});
 const saveSettings=document.getElementById('saveSettings');
 if(saveSettings)saveSettings.onclick=()=>{const v=document.getElementById('familyName').value.trim();if(!v)return toast('Enter family name');db.settings.familyName=v;

save();render();toast('Settings saved ✓')};
 const settingsBackup=document.getElementById('settingsBackup');
 if(settingsBackup)settingsBackup.onclick=openFileBackup;
 prepareDrive();
 const dc=document.getElementById('driveConnect');if(dc)dc.onclick=ev=>backupAllToDrive(ev.currentTarget);
 const dbn=document.getElementById('driveBackupNow');if(dbn)dbn.onclick=ev=>backupAllToDrive(ev.currentTarget);
 const dr=document.getElementById('driveRestore');if(dr)dr.onclick=ev=>restoreFromDrive(ev.currentTarget);
 const dd=document.getElementById('driveDisconnect');if(dd)dd.onclick=()=>disconnectDrive();
 const da=document.getElementById('driveAuto');if(da)da.onchange=()=>{driveState.autoBackupEnabled=da.checked;saveDriveState();toast('Auto backup '+(da.checked?'ON':'OFF'));if(da.checked)scheduleDriveAuto();render()};
 const dcs=document.getElementById('driveClientSave');if(dcs)dcs.onclick=()=>{driveState.clientId=document.getElementById('driveClientId').value.trim();driveTokenClient=null;driveTokenClientFor='';saveDriveState();prepareDrive();toast('Client ID saved')};
}
function openAdd(kind){
 const sheet=document.getElementById('sheet');let type='expense';
 const titles={money:'Add money',people:'Add family member',docs:'Add document',reminders:'Add reminder',medical:'Add medical note',school:'Add school note'};
 sheet.innerHTML=`<div class="panel"><h2>${titles[kind]}</h2>
 ${kind==='money'?`<div class="seg"><button id="segE" class="on">Expense</button><button id="segI">Income</button></div>
 <label>Name</label><input id="fName" placeholder="e.g. EB bill"><label>Amount ₹</label><input id="fAmt" type="number" inputmode="numeric">
 <label>Date</label><input id="fDate" type="date" value="${new Date().toISOString().slice(0,10)}">
 <label><input id="fEmi" type="checkbox" style="width:auto"> Monthly EMI</label>`
 :`<label>Name</label><input id="fName"><label>${kind==='reminders'?'When':'Note'}</label><input id="fNote">`}
 <button class="primary" id="fSave">Save</button><button class="ghost" id="fCancel">Cancel</button></div>`;
 sheet.hidden=false;
 const close=()=>sheet.hidden=true;
 document.getElementById('fCancel').onclick=close;
 if(kind==='money'){const e=document.getElementById('segE'),i=document.getElementById('segI');
  e.onclick=()=>{type='expense';e.classList.add('on');i.classList.remove('on')};
  i.onclick=()=>{type='income';i.classList.add('on');e.classList.remove('on')}}
 document.getElementById('fSave').onclick=()=>{
  const name=document.getElementById('fName').value.trim();if(!name)return toast('Enter name');
  if(kind==='money'){const amt=+document.getElementById('fAmt').value;if(!amt)return toast('Enter amount');
   db.money.push({id:uid(),type,name,amount:amt,date:document.getElementById('fDate').value,emi:document.getElementById('fEmi').checked,dueDay:+document.getElementById('fDate').value.slice(8)||1})}
  else if(kind==='reminders')db.reminders.push({id:uid(),name,when:document.getElementById('fNote').value,done:false});
  else db[kind].push({id:uid(),name,note:document.getElementById('fNote').value});
  save();close();render();toast('Saved ✓')};
}
document.getElementById('settingsBtn').onclick=()=>{screen='settings';render();scrollTo(0,0)};
function openFileBackup(){
 const sheet=document.getElementById('sheet');
 sheet.innerHTML=`<div class="panel"><h2>Backup</h2>
 <button class="primary" id="exp">Export backup JSON</button>
 <label>Import backup (merges, keeps current data)</label><input id="imp" type="file" accept=".json,application/json">
 <button class="ghost" id="cls">Close</button><p style="color:#9fd8c9">Data saved on this phone. Export regularly to Drive.</p></div>`;
 sheet.hidden=false;document.getElementById('cls').onclick=()=>sheet.hidden=true;
 document.getElementById('exp').onclick=()=>{const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(backupObject(),null,2)],{type:'application/json'}));
  a.download='family-one-backup.json';a.click();toast('Backup downloaded')};
 document.getElementById('imp').onchange=async e=>{try{mergeBackup(JSON.parse(await e.target.files[0].text()));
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
 pendingSync:driveState.pendingSync===true,autoBackupEnabled:driveState.autoBackupEnabled!==false};
let driveToken='',driveTokenExp=0,driveTokenClient=null,driveTokenClientFor='',driveTimer=null,driveBusy=false,driveQueued=false,driveMsg='';
const saveDriveState=()=>localStorage.setItem(DRIVE_KEY,JSON.stringify(driveState));
const driveClientId=()=>driveState.clientId.trim()||DEFAULT_DRIVE_CLIENT_ID;
function driveStatusText(){return driveMsg||(driveBusy?'Backing up everything to Google Drive…':
 driveState.connected?('Connected ✅ Auto backup '+(driveState.autoBackupEnabled?'ON':'OFF')+(driveState.pendingSync?' · backup pending':''))
 :'Not connected. Tap Backup and choose your Google account.')}
function setDriveMsg(t){driveMsg=t||'';const el=document.getElementById('driveStatus');if(el)el.textContent=driveStatusText()}
function backupObject(){return{app:'Family One',version:5,exportedAt:new Date().toISOString(),data:clone(db)}}
function mergeBackup(raw){
 const incoming=(raw&&raw.data&&typeof raw.data==='object')?raw.data:raw;
 if(!incoming||typeof incoming!=='object')throw new Error('bad_backup');
 let added=0;
 for(const k of['money','people','docs','reminders','medical','school'])if(Array.isArray(incoming[k])){
  if(!Array.isArray(db[k]))db[k]=[];
  const ids=new Set(db[k].map(x=>x&&x.id));
  incoming[k].forEach(x=>{if(x&&typeof x==='object'&&!ids.has(x.id)){db[k].push(x);added++}})}
 if(incoming.settings&&String(incoming.settings.familyName||'').trim())
  db.settings={...db.settings,...incoming.settings,familyName:String(incoming.settings.familyName).trim()};
 for(const k of Object.keys(incoming))if(!(k in db))db[k]=incoming[k];
 return added}
const recordCount=()=>['money','people','docs','reminders','medical','school'].reduce((a,k)=>a+(db[k]?.length||0),0);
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
  if(recordCount()===0){ // empty-phone guard: never overwrite a full Drive backup
   const txt=await downloadDriveBackup().catch(()=>null);
   if(txt){setDriveMsg('This phone is empty but Drive has a backup. Tap Restore — nothing overwritten.');return false}}
  await uploadDriveBackup();
  driveState.pendingSync=false;driveState.lastSyncedAt=Date.now();saveDriveState();
  setDriveMsg('');toast('Everything backed up to Google Drive ✓');return true;
 }catch(e){driveState.pendingSync=true;saveDriveState();
  setDriveMsg('Backup pending ('+(e.message||e)+'). Tap Backup again to reconnect.');return false}
 finally{driveBusy=false;if(screen==='settings')render();
  if(driveQueued){driveQueued=false;scheduleDriveAuto()}}}
function scheduleDriveAuto(){
 if(!driveState.connected||driveState.autoBackupEnabled===false)return;
 driveState.pendingSync=true;saveDriveState();
 clearTimeout(driveTimer);driveTimer=setTimeout(()=>runDriveBackup(),2000)}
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
  const added=mergeBackup(JSON.parse(txt));
  localStorage.setItem(KEY,JSON.stringify(db)); // merge only, never deletes current data
  driveMsg='';render();toast('Restored from Drive ✓ ('+added+' new records)');
  scheduleDriveAuto();
 }catch(e){const msg=String(e?.message||e).includes('gis_just_loaded')
   ?'Google sign-in is ready now. Tap Restore again.':friendlyDriveError(e);
  setDriveMsg('Restore did not work. '+msg+' Current data unchanged.');toast('Restore failed')}
 finally{clearDriveBusy()}}
function disconnectDrive(){
 const t=driveToken;driveToken='';driveTokenExp=0;
 driveState.connected=false;driveState.fileId='';driveState.pendingSync=false;driveState.lastSyncedAt=0;driveMsg='';
 saveDriveState();render();toast('Drive disconnected');
 try{if(t&&window.google?.accounts?.oauth2?.revoke)google.accounts.oauth2.revoke(t,()=>{})}catch{}}
window.FamilyOneDrive={backupAllToDrive,restoreFromDrive,runDriveBackup,mergeBackup,backupObject,prepareDrive,driveReady,getState:()=>driveState};

save();render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
