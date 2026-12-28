// Checkup state. Same-tab session storage, no database or real credentials.
const NV = {
 get(k,f=null){try{const v=sessionStorage.getItem('nv2_'+k);return v===null?f:JSON.parse(v)}catch{return f}},
 set(k,v){sessionStorage.setItem('nv2_'+k,JSON.stringify(v))},
 reset(){Object.keys(sessionStorage).filter(k=>k.startsWith('nv2_')&&k!=='nv2_staff').forEach(k=>sessionStorage.removeItem(k))},
 restart(){this.reset();this.clear('staff')},
 clear(...keys){keys.forEach(k=>sessionStorage.removeItem('nv2_'+k))},
 esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))},
 testCatalog:[
  ['spo2','SpO₂','Masimo / Nonin Module'],
  ['ecg','ECG','3-lead / 12-lead ECG Module'],
  ['bp','Blood Pressure','SunTech NIBP Module'],
  ['temp','Temperature','MAX30205 / TMP117'],
  ['resp','Respiration','Respiration Sensor'],
  ['weight','Weight','Load Cell Medical Scale'],
  ['height','Height','Laser / Ultrasonic Sensor'],
  ['bia','Body Composition','BIA Module'],
  ['glucose','Blood Glucose','Glucometer OEM'],
  ['hb','Hemoglobin','Hb Analyzer'],
  ['lipid','Lipid Profile','Cholesterol Analyzer'],
  ['spirometer','Spirometer','Lung Function Module'],
  ['stethoscope','Digital Stethoscope','Electronic Stethoscope'],
  ['urine','Urine Analyzer','Urine Strip Reader']
 ].map(([id,name,device])=>({id,name,device})),
 test(id){return this.testCatalog.find(t=>t.id===id)},
 multi(){return this.selectedTests().some(id=>id!=='bp')},
 bpLater(){return this.selectedTests().indexOf('bp')>0},
 result(id){
  const r=this.get('records',{})[id];
  return r?.patient?.id===this.get('pid')?r:null;
 },
 isDone(id){return ['completed','skipped'].includes(this.result(id)?.status)},
 current(){return this.selectedTests().find(id=>!this.isDone(id))||null},
 allDone(){const ids=this.selectedTests();return ids.length>0&&ids.every(id=>this.isDone(id))},
 // A test can start only after every earlier selected test is completed or skipped.
 turn(id){const ids=this.selectedTests(),i=ids.indexOf(id);return i>=0&&(i===0||!!this.get('historyDone'))&&ids.slice(0,i).every(x=>this.isDone(x))},
 testLabel(id){return 'Test '+(this.selectedTests().indexOf(id)+1)+' of '+this.selectedTests().length},
 normalizeTests(list){return Array.isArray(list)?this.testCatalog.filter(test=>list.includes(test.id)).map(test=>test.id):[]},
 selectedTests(){return this.get('selected')?this.normalizeTests(this.get('selectedTests',[])):[]},
 selectedTestDetails(){const ids=this.selectedTests();return this.testCatalog.filter(test=>ids.includes(test.id))},
 firstDevicePage(){return 'device.html'},
 confirmTestSelection(list){
  const ids=this.normalizeTests(list);
  if(!ids.length)return false;
  if(JSON.stringify(ids)!==JSON.stringify(this.selectedTests()))this.resetTests();
  this.set('selected',true);this.set('selectedTests',ids);return true;
 },
 hasBP(){return this.selectedTests().includes('bp')},
 reading(){return this.result('bp')?.values||null},
 resetResult(){this.clear('outcome','skipReason','skipFrom','testsFinished','reportGenerated','simulateError','pendingReading','readingData')},
 resetMeasurement(){this.clear('prepDone','ready');this.resetResult()},
 resetHistory(){this.clear('symptomsDone','medicinesDone','historyDone');this.resetMeasurement()},
 resetTests(){this.clear('selected','selectedTests','device','deviceReason','results','records','plan','operator','entryDrafts');this.resetHistory()},
 deviceStatus(){return this.get('device','disconnected')},
 // Drafts stay even when a changed prerequisite invalidates later approvals.
 draft(key){return this.get('draft_'+key,{})},
 saveDraft(key,values){this.set('draft_'+key,values)},
 invalidate(page, key=page){
  switch(page){
   case 'identify':
    if(this.get('mode')==='existing'){
     this.clear('mode','verified','consent','pid','name','age');this.resetTests();
    }break;
   case 'register':
    this.clear('registered','verified');this.resetTests();break;
   case 'tests':
    this.resetTests();break;
   case 'symptoms':
    this.resetHistory();break;
   case 'medicines':
    this.clear('medicinesDone','historyDone');this.resetMeasurement();break;
   case 'health':
    this.clear('historyDone');this.resetMeasurement();break;
   case 'bp-prep':
    this.resetMeasurement();break;
   case 'ready':
    this.clear('ready');this.resetResult();break;
   // Skip choices are drafts until the user confirms. No reading is invented.
   case 'skip':
    this.clear('reportGenerated');
    if(key==='skip_measure'&&this.get('outcome')==='skipped')this.resetResult();
    if(key==='skip_device'&&this.deviceStatus()==='skipped'){this.clear('device','deviceReason');if(this.bpLater())this.resetMeasurement();else this.resetHistory()}
    break;
  }
 },
 next(){
  const mode=this.get('mode');
  if(!mode)return 'identify.html';
  if(mode==='new'){
   if(!this.get('consent'))return 'consent.html';
   if(!this.get('registered'))return 'register.html';
   if(!this.get('verified'))return 'verify.html';
  }else{
   if(!this.get('verified'))return 'verify.html';
   if(!this.get('consent'))return 'consent.html';
  }
  if(!this.selectedTests().length)return 'tests.html';
  if(!this.get('plan'))return 'device.html';
  if(!this.get('symptomsDone'))return 'symptoms.html';
  if(!this.get('medicinesDone'))return 'medicines.html';
  if(!this.get('historyDone'))return 'health.html';
  const id=this.current();
  if(!id)return 'summary.html';
  if(id==='bp'&&!this.get('prepDone'))return 'bp-prep.html';
  return 'test-measure.html?test='+id;
 },
 required(target){
  const [page,q]=target.split('?'),id=new URLSearchParams(q).get('test');
  const g=k=>this.get(k),mode=g('mode');
  const profile=mode&&g('pid')&&g('verified')&&g('consent')&&(mode!=='new'||g('registered'));
  const picked=profile&&this.selectedTests().length, plan=picked&&g('plan');
  const done=plan&&g('symptomsDone')&&g('medicinesDone')&&g('historyDone');
  const allowed={
   'index.html':true,'identify.html':true,'help.html':true,'login.html':true,
   'consent.html':mode==='new'||g('verified'),'register.html':mode==='new'&&g('consent'),
   'verify.html':mode==='existing'||g('registered'),'tests.html':profile,'device.html':picked,
   'symptoms.html':plan,'medicines.html':plan&&g('symptomsDone'),'health.html':plan&&g('medicinesDone'),
   'bp-prep.html':done&&this.current()==='bp',
   'test-measure.html':done&&id&&this.next()===target,
   'test-result.html':done&&this.selectedTests().includes(id)&&this.isDone(id),
   'summary.html':done&&this.allDone()
  };
  if(['dashboard.html','patients.html','devices.html','history.html','reports.html','audit.html'].includes(page))return g('staff')?'':'login.html';
  return allowed[page]?'':this.next();
 },
 // Retain visited allowed routes for Help and auxiliary staff views.
 visit(route){
  const trail=this.get('navTrail',[]);
  if(trail[trail.length-1]!==route)trail.push(route);
  this.set('navTrail',trail.slice(-60));
 },
 previousVisited(){
  const trail=this.get('navTrail',[]);
  for(let i=trail.length-2;i>=0;i--)if(!this.required(trail[i])&&trail[i].split('?')[0]!=='measure.html')return trail[i];
  return null;
 },
 trimBack(dest){
  const trail=this.get('navTrail',[]),i=trail.lastIndexOf(dest,trail.length-2);
  if(i>=0)this.set('navTrail',trail.slice(0,i+1));
 },
 // Keep the logical clinical workflow's Back direction even after visiting Help.
 // Completing or failing a transient measurement returns Back to Ready, not an auto-redirect loop.
 backTarget(page,search=''){
  const id=new URLSearchParams(search).get('test')||this.current();
  const ids=this.selectedTests(),prev=ids[ids.indexOf(id)-1];
  const prior=prev?'test-result.html?test='+prev:'health.html';
  return ({
   'identify.html':'index.html','verify.html':this.get('mode')==='new'?'register.html':'identify.html',
   'register.html':'consent.html','consent.html':this.get('mode')==='new'?'identify.html':'verify.html',
   'tests.html':this.get('mode')==='new'?'verify.html':'consent.html','device.html':'tests.html',
   'symptoms.html':'device.html','medicines.html':'symptoms.html','health.html':'medicines.html',
   'test-measure.html':id==='bp'?'bp-prep.html':prior,'test-result.html':prior,'bp-prep.html':prior,
   'summary.html':'test-result.html?test='+ids.at(-1),'help.html':this.get('helpReturn','index.html')
  })[page]||'index.html';
 },
 status(){return this.result('bp')?.status==='completed'?'Completed':'Not captured'},
 overall(){return this.allDone()?'Complete':'In progress'}
};
