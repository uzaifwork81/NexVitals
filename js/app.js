const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const go=p=>location.href=p;
const pageName=location.pathname.split('/').pop()||'index.html';
const paths={
 pulse:'<path d="M2 12h5l3-7 4 14 3-7h5"/>',
 user:'<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
 shield:'<path d="M12 22s8-4 8-12V5l-8-3-8 3v5c0 8 8 12 8 12Z"/><path d="m9 12 2 2 4-4"/>',
 list:'<path d="M9 6h12M9 12h12M9 18h12"/><path d="m3 6 1 1 2-2m-3 7 1 1 2-2m-3 7 1 1 2-2"/>',
 device:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M11 17h2"/>',
 history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5M12 7v5l3 2"/>',
 report:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
 dashboard:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 2.8c-1 .5-1 1.2-1 2.2M12 17h.01"/>',
 check:'<path d="m5 12 5 5L19 7"/>', alert:'<path d="M10.3 4.3 2.7 18a1.5 1.5 0 0 0 1.3 2h16a1.5 1.5 0 0 0 1.3-2L13.7 4.3a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 16h.01"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>'
};
const icon=n=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+(paths[n]||paths.report)+'</svg>';
const brand=()=>'<a class="brand" href="index.html"><span class="brand-mark">'+icon('pulse')+'</span><span><strong>NexVitals</strong><small>SMART HEALTH SCREENING</small></span></a>';
const menus={
 checkup:[['identify.html','Identify patient','identify','user'],['consent.html','Consent & profile','consent','shield'],['tests.html','Select health tests','tests','list'],['device.html','Device connection','device','device'],['symptoms.html','Health history','health','history'],['bp-prep.html','Measurements','measure','pulse'],['results.html','Results & report','results','report']],
 staff:[['dashboard.html','Dashboard','dashboard','dashboard'],['patients.html','Patients','patients','user'],['devices.html','Devices','devices','device'],['history.html','Checkup history','history','history'],['reports.html','Reports','reports','report'],['audit.html','Audit logs','audit','shield'],['login.html','Staff / Admin login','login','lock']]
};
const redirect=NV.required(pageName+location.search);
if(redirect&&redirect!==pageName){sessionStorage.setItem('nv_notice','Complete the earlier steps before continuing.');location.replace(redirect)}
const blocked=!!redirect&&redirect!==pageName;
const side=$('aside[data-menu]');
if(side){
 const menu=side.dataset.menu;
 if(pageName==='skip.html'&&!location.search.includes('from=measure'))side.dataset.active='device';
 side.innerHTML=brand()+'<div class="tag">'+(menu==='staff'?'STAFF WORKFLOW':'PATIENT WORKFLOW')+'</div><button type="button" id="menuToggle" aria-controls="workflowMenu" aria-expanded="false">Menu</button><nav id="workflowMenu" aria-label="Workflow">'+menus[menu].map(([file,label,key,i])=>'<a href="'+file+'" '+(key===side.dataset.active?'class="on" aria-current="step"':'')+'>'+icon(i)+label+'</a>').join('')+'</nav><div class="ver">NexVitals demonstration<br>Sample data only</div>';
 const toggle=document.getElementById('menuToggle');
 if(toggle)toggle.onclick=()=>toggle.setAttribute('aria-expanded',String(toggle.getAttribute('aria-expanded')!=='true'));
 if(menu==='checkup'){
  side.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',e=>{
   let dest=a.getAttribute('href');
   if(dest==='results.html'&&NV.status()==='Skipped')dest='partial.html';
   if(dest==='results.html'&&NV.status()==='Failed')dest='error.html';
   if(dest==='results.html'&&NV.status()==='Completed'&&!NV.get('testsFinished'))dest='completed.html';
   if(dest==='bp-prep.html'&&NV.status()==='Skipped'&&NV.get('historyDone'))dest='partial.html';
   else if(dest==='bp-prep.html'&&NV.get('ready'))dest=NV.status()==='Completed'?'completed.html':NV.status()==='Failed'?'error.html':NV.status()==='Skipped'?'partial.html':'ready.html';
   if(dest==='consent.html'&&NV.get('mode')==='new'&&NV.get('consent')&&!NV.get('registered'))dest='register.html';
   if(NV.multi()){
    const link=a.getAttribute('href');
    if(link==='results.html')dest=NV.allDone()?'summary.html':NV.get('historyDone')?NV.next():'summary.html';
    if(link==='bp-prep.html'&&NV.current()!=='bp')dest=NV.get('historyDone')?NV.next():'bp-prep.html';
   }
   e.preventDefault();
   if(NV.required(dest)) showWarning();else go(dest);
  }));
 }
}
const dialog=document.createElement('dialog');dialog.id='step-dialog';dialog.setAttribute?.('aria-labelledby','step-title');dialog.innerHTML='<h2 id="step-title">Complete the previous step</h2><p>Please complete the required steps before continuing.</p><div class="btns"><button class="primary" type="button">Close</button></div>';document.body.append(dialog);
dialog.querySelector('button').onclick=()=>dialog.close();
function showWarning(){if(!dialog.open)dialog.showModal()}
const notice=sessionStorage.getItem('nv_notice');if(notice&&!blocked){sessionStorage.removeItem('nv_notice');showWarning()}
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>{
 if(NV.required(b.dataset.go))showWarning();else go(b.dataset.go);
}));
if(!blocked){
 const current=pageName+location.search, previous=NV.get('lastPage','index.html');
 if(pageName==='help.html'&&!previous.startsWith('help.html'))NV.set('helpReturn',previous);
 if(pageName!=='help.html')NV.set('lastPage',current);
 NV.visit(current);
 $$('[data-back]').forEach(b=>b.addEventListener('click',()=>{const dest=NV.backTarget(pageName,location.search);NV.trimBack(dest);go(dest)}));
 $$('[data-restart]').forEach(b=>b.addEventListener('click',()=>{NV.restart();go('index.html')}));
}
// Form drafts are restored before page-specific controllers initialize.
// Passwords and the demonstration verification code are deliberately not stored.
const testId=new URLSearchParams(location.search).get('test');
const draftKey=testId?document.body.dataset.page+'_'+testId:pageName==='skip.html'?'skip_'+(new URLSearchParams(location.search).get('from')==='measure'?'measure':'device'):document.body.dataset.page;
const draftInputs=$$('main input, main select, main textarea').filter(e=>!e.readOnly&&e.type!=='password'&&(e.id||e.name));
const fieldKey=e=>e.id||e.name+':'+e.value;
const fieldValue=e=>['checkbox','radio'].includes(e.type)?e.checked:e.value;
const oldDraft=NV.draft(draftKey);
if(!blocked)draftInputs.forEach(e=>{
 const k=fieldKey(e);
 if(Object.hasOwn(oldDraft,k)){
  if(['checkbox','radio'].includes(e.type))e.checked=oldDraft[k];else e.value=oldDraft[k];
 }
});
function bindDrafts(){
 const snapshot=()=>Object.fromEntries(draftInputs.map(e=>[fieldKey(e),fieldValue(e)]));
 let last=JSON.stringify(snapshot());
 function save(){
  const values=snapshot(),current=JSON.stringify(values);
  if(current===last)return;
  NV.saveDraft(draftKey,values);last=current;
  NV.invalidate(document.body.dataset.page,draftKey);
 }
 draftInputs.forEach(e=>{e.addEventListener('input',save);e.addEventListener('change',save)});
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
$$('[data-icon]').forEach(e=>{e.innerHTML=icon(e.dataset.icon)+e.innerHTML});
$$('[data-symbol]').forEach(e=>e.innerHTML=icon(e.dataset.symbol));
const header=$('.page header');if(header){const a=header.querySelector('a');if(a)a.innerHTML=icon('help')+'Help'}
function runProgress(progress,callback,ms=1600){
 let start=performance.now();progress.value=0;
 const id=setInterval(()=>{const x=Math.min(100,(performance.now()-start)*100/ms);progress.value=x;if(x>=100){clearInterval(id);callback()}},50);
 return ()=>clearInterval(id);
}


/* Screen adjustment controls (- / +), bottom-left. Zoom is saved in this browser. */
(function initZoomControls(){
 if(typeof document==='undefined'||!document.documentElement||!document.documentElement.style)return;
 const MIN=0.8,MAX=1.3,STEP=0.05,KEY='nv_ui_zoom';
 let zoom=1;
 try{const s=parseFloat(localStorage.getItem(KEY));if(Number.isFinite(s)&&s>=MIN&&s<=MAX)zoom=s}catch(e){}
 function apply(z){
  zoom=Math.round(Math.min(MAX,Math.max(MIN,z))*100)/100;
  document.documentElement.style.setProperty('--nv-zoom',String(zoom));
  try{localStorage.setItem(KEY,String(zoom))}catch(e){}
  const l=document.getElementById('nvZoomLabel');if(l)l.textContent=Math.round(zoom*100)+'%';
  const o=document.getElementById('nvZoomOut'),i=document.getElementById('nvZoomIn');
  if(o)o.disabled=zoom<=MIN;if(i)i.disabled=zoom>=MAX;
 }
 apply(zoom); // set before first paint so pages do not jump
 function mount(){
  if(document.querySelector('.nv-zoom-controls'))return;
  const w=document.createElement('div');
  w.className='nv-zoom-controls';w.setAttribute('role','group');w.setAttribute('aria-label','Screen size adjustment');
  w.innerHTML='<button type="button" class="nv-zoom-btn" id="nvZoomOut" aria-label="Decrease screen size" title="Zoom out (-)">&minus;</button><span class="nv-zoom-label" id="nvZoomLabel" aria-live="polite">100%</span><button type="button" class="nv-zoom-btn" id="nvZoomIn" aria-label="Increase screen size" title="Zoom in (+)">+</button>';
  // attached to <html>, outside <body>, so the controls themselves are not zoomed
  document.documentElement.appendChild(w);
  w.querySelector('#nvZoomOut').addEventListener('click',()=>apply(zoom-STEP));
  w.querySelector('#nvZoomIn').addEventListener('click',()=>apply(zoom+STEP));
  apply(zoom);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
