// Demo-only state. Same-tab session storage, no database or real credentials.
const NV = {
 get(k,f=null){try{const v=sessionStorage.getItem('nv_'+k);return v===null?f:JSON.parse(v)}catch{return f}},
 set(k,v){sessionStorage.setItem('nv_'+k,JSON.stringify(v))},
 reset(){Object.keys(sessionStorage).filter(k=>k.startsWith('nv_')&&k!=='nv_staff').forEach(k=>sessionStorage.removeItem(k))},
 restart(){this.reset();this.clear('staff')},
 clear(...keys){keys.forEach(k=>sessionStorage.removeItem('nv_'+k))},
 esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))},
 sample:BP.presets.standard,
 // Register only supported tests with implemented measurement and device routes.
 testCatalog:[
  {id:'height',name:'Height measurement',device:'Height device',devicePage:'device.html',fields:[{key:'height',label:'Height',unit:'cm',sample:170,min:50,max:250}]},
  {id:'weight',name:'Weight measurement',device:'Weighing scale',devicePage:'device.html',fields:[{key:'weight',label:'Weight',unit:'kg',sample:65,min:2,max:300}]},
  {id:'temp',name:'Body temperature',device:'Thermometer',devicePage:'device.html',fields:[{key:'temp',label:'Body temperature',unit:'°C',sample:36.8,min:30,max:45}]},
  {id:'spo2',name:'SpO₂ and pulse rate',device:'Pulse oximeter',devicePage:'device.html',fields:[{key:'spo2',label:'SpO₂',unit:'%',sample:98,min:50,max:100},{key:'pulse',label:'Pulse rate (oximeter)',unit:'bpm',sample:76,min:30,max:220}]},
  {id:'body',name:'Body Composition',device:'BIA body composition analyzer',devicePage:'device.html',fields:[{key:'fat',label:'Body fat',unit:'%',sample:22.4,min:2,max:75},{key:'fatmass',label:'Fat mass',unit:'kg',sample:14.6,min:1,max:200},{key:'ffm',label:'Fat-free mass',unit:'kg',sample:50.4,min:10,max:200},{key:'muscle',label:'Muscle mass',unit:'kg',sample:47.8,min:5,max:150},{key:'water',label:'Total body water',unit:'%',sample:55.2,min:20,max:80},{key:'visceral',label:'Visceral fat level',unit:'level',sample:8,min:1,max:60},{key:'bone',label:'Bone mass',unit:'kg',sample:2.6,min:0.5,max:10},{key:'bmr',label:'Basal metabolic rate',unit:'kcal/day',sample:1480,min:500,max:5000}]},
  {id:'glucose',name:'Blood Glucose',device:'Glucometer',devicePage:'device.html',fields:[{key:'context',label:'Sample timing',unit:'',sample:'Random',options:["Fasting", "After meal", "Random"]},{key:'glucose',label:'Blood glucose',unit:'mg/dL',sample:104,min:20,max:600}]},
  {id:'hb',name:'Hemoglobin',device:'Hemoglobin meter',devicePage:'device.html',fields:[{key:'hb',label:'Hemoglobin',unit:'g/dL',sample:13.6,min:3,max:25}]},
  {id:'lipid',name:'Lipid Profile',device:'Lipid analyzer',devicePage:'device.html',fields:[{key:'tc',label:'Total cholesterol',unit:'mg/dL',sample:182,min:50,max:500},{key:'hdl',label:'HDL cholesterol',unit:'mg/dL',sample:48,min:10,max:150},{key:'ldl',label:'LDL cholesterol',unit:'mg/dL',sample:108,min:10,max:400},{key:'tg',label:'Triglycerides',unit:'mg/dL',sample:130,min:20,max:1000},{key:'vldl',label:'VLDL cholesterol',unit:'mg/dL',sample:26,min:2,max:200}]},
  {id:'spiro',name:'Spirometer',device:'Spirometer',devicePage:'device.html',fields:[{key:'fvc',label:'FVC',unit:'L',sample:3.8,min:0.3,max:9},{key:'fev1',label:'FEV1',unit:'L',sample:3.1,min:0.2,max:8},{key:'pef',label:'PEF',unit:'L/min',sample:450,min:50,max:900},{key:'fef',label:'FEF 25–75%',unit:'L/s',sample:3.2,min:0.1,max:10}]},
  {id:'steth',name:'Digital Stethoscope',device:'Digital stethoscope',devicePage:'device.html',fields:[{key:'site',label:'Listening site',unit:'',sample:'Heart',options:['Heart','Lungs (front)','Lungs (back)','Abdomen']},{key:'notes',label:'Listener notes',unit:'',text:true}]},
  {id:'urine',name:'Urine Analyzer',device:'Urine analyzer',devicePage:'device.html',fields:[{key:'leu',label:'Leukocytes',unit:'',sample:'Negative',options:["Negative", "Trace", "1+", "2+", "3+"]},{key:'nit',label:'Nitrite',unit:'',sample:'Negative',options:["Negative", "Positive"]},{key:'uro',label:'Urobilinogen',unit:'',sample:'Normal',options:["Normal", "2 mg/dL", "4 mg/dL", "8 mg/dL"]},{key:'pro',label:'Protein',unit:'',sample:'Negative',options:["Negative", "Trace", "1+", "2+", "3+"]},{key:'ph',label:'pH',unit:'',sample:6,min:4.5,max:9},{key:'blood',label:'Blood',unit:'',sample:'Negative',options:["Negative", "Trace", "1+", "2+", "3+"]},{key:'sg',label:'Specific gravity',unit:'',sample:1.015,min:1,max:1.04},{key:'ket',label:'Ketones',unit:'',sample:'Negative',options:["Negative", "Trace", "1+", "2+", "3+"]},{key:'bil',label:'Bilirubin',unit:'',sample:'Negative',options:["Negative", "1+", "2+", "3+"]},{key:'glu',label:'Glucose (urine)',unit:'',sample:'Negative',options:["Negative", "Trace", "1+", "2+", "3+"]}]},
  // BP stays last: it has its own preparation and measurement pages.
  {id:'bp',name:'Blood Pressure (BP)',device:'BP monitor',devicePage:'device.html'}
 ],
 test(id){return this.testCatalog.find(t=>t.id===id)},
 multi(){return this.selectedTests().some(id=>id!=='bp')},
 bpLater(){return this.selectedTests().indexOf('bp')>0},
 result(id){return this.get('results',{})[id]||null},
 setResult(id,value){
  if(value.status==='completed'&&!value.time){value={...value,time:new Date().toLocaleString()};this.saveRecord(id,value)}
  const all=this.get('results',{});all[id]=value;this.set('results',all);this.clear('reportGenerated')
 },
 // Saved records stay in this browser (demo storage, not a database).
 records(){try{return JSON.parse(localStorage.getItem('nv_records'))||[]}catch{return []}},
 saveRecord(id,r){
  const rec={patientId:this.get('pid',''),patient:this.get('name',''),age:this.get('age',''),testId:id,test:this.test(id).name,device:this.test(id).device,method:r.method||'device',time:r.time,values:r.values};
  const list=[...this.records(),rec].slice(-100);
  try{localStorage.setItem('nv_records',JSON.stringify(list))}
  catch{try{delete rec.values.audio;localStorage.setItem('nv_records',JSON.stringify(list))}catch{}}
 },
 ready4(id){return ['connected','manual'].includes(this.devState(id))},
 fieldText(f,v){return v===undefined||v===''?'':f.label+': '+v+(f.unit?' '+f.unit:'')},
 derived(id){
  const v=this.result(id)?.values||{},out=[];
  if(id==='lipid'&&v.tc&&v.hdl)out.push(['Non-HDL cholesterol',v.tc-v.hdl,'mg/dL'],['Total/HDL ratio',(v.tc/v.hdl).toFixed(1),'']);
  if(id==='spiro'&&v.fvc&&v.fev1)out.push(['FEV1/FVC',(v.fev1/v.fvc*100).toFixed(1),'%']);
  return out;
 },
 devState(id){return id==='bp'?this.deviceStatus():this.result(id)?.device||'disconnected'},
 isDone(id){
  if(id!=='bp')return ['completed','skipped'].includes(this.result(id)?.status);
  const out=this.get('outcome');
  return out==='skipped'||(out==='completed'&&!!this.reading()&&!!this.get('testsFinished'));
 },
 current(){return this.selectedTests().find(id=>!this.isDone(id))||null},
 allDone(){const ids=this.selectedTests();return ids.length>0&&ids.every(id=>this.isDone(id))},
 // A test can start only after every earlier selected test is completed or skipped.
 turn(id){const ids=this.selectedTests(),i=ids.indexOf(id);return i>=0&&(i===0||!!this.get('historyDone'))&&ids.slice(0,i).every(x=>this.isDone(x))},
 firstReady(){const id=this.selectedTests()[0];return !!id&&['connected','manual','skipped'].includes(this.devState(id))},
 testLabel(id){const ids=this.selectedTests();return 'Test '+(ids.indexOf(id)+1)+' of '+ids.length},
 valueText(id){
  const r=this.result(id);if(r?.status!=='completed')return '—';
  const fields=this.test(id).fields;
  if(['height','weight','temp','spo2'].includes(id))return fields.filter(f=>r.values[f.key]!==undefined).map(f=>r.values[f.key]+' '+f.unit).join(' · ');
  return [...fields.map(f=>this.fieldText(f,r.values[f.key])),...this.derived(id).map(d=>d[0]+': '+d[1]+(d[2]?' '+d[2]:'')),r.values.audio?'Audio recording saved':''].filter(Boolean).join(' · ');
 },
 bmi(){
  const h=this.result('height'),w=this.result('weight'),ids=this.selectedTests();
  if(!ids.includes('height')||!ids.includes('weight')||h?.status!=='completed'||w?.status!=='completed')return null;
  return (w.values.weight/(h.values.height/100)**2).toFixed(1);
 },
 overall(){
  if(!this.multi())return this.status();
  if(!this.allDone())return 'Not captured';
  return this.selectedTests().some(id=>id==='bp'?!!this.reading():this.result(id).status==='completed')?'Completed':'Skipped';
 },
 normalizeTests(list){return Array.isArray(list)?this.testCatalog.filter(test=>list.includes(test.id)).map(test=>test.id):[]},
 selectedTests(){return this.get('selected')?this.normalizeTests(this.get('selectedTests',['bp'])):[]},
 selectedTestDetails(){const ids=this.selectedTests();return this.testCatalog.filter(test=>ids.includes(test.id))},
 firstDevicePage(){return this.selectedTestDetails()[0]?.devicePage||'tests.html'},
 confirmTestSelection(list){
  const ids=this.normalizeTests(list);
  if(!ids.length)return false;
  if(JSON.stringify(ids)!==JSON.stringify(this.selectedTests()))this.resetTests();
  this.set('selected',true);this.set('selectedTests',ids);return true;
 },
 hasBP(){return this.selectedTests().includes('bp')},
 reading(){const r=this.get('readingData');return this.hasBP()&&this.get('outcome')==='completed'&&BP.valid(r)?r:null},
 bpResult(){return BP.forPatient(this.reading(),this.get('age'))},
 resetResult(){this.clear('outcome','skipReason','skipFrom','testsFinished','reportGenerated','simulateError','pendingReading','readingData')},
 resetMeasurement(){this.clear('prepDone','ready');this.resetResult()},
 resetHistory(){this.clear('symptomsDone','medicinesDone','historyDone');this.resetMeasurement()},
 resetTests(){this.clear('selected','selectedTests','device','deviceReason','results');this.resetHistory()},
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
  if(!this.firstReady())return this.firstDevicePage();
  if(!this.get('symptomsDone'))return 'symptoms.html';
  if(!this.get('medicinesDone'))return 'medicines.html';
  if(!this.get('historyDone'))return 'health.html';
  const current=this.current();
  if(this.multi()){
   if(!current)return 'summary.html';
   if(current!=='bp'){
    const r=this.result(current);
    if(r?.status==='failed')return 'test-error.html?test='+current;
    return this.ready4(current)?'test-measure.html?test='+current:'device.html';
   }
   if(!['connected','skipped'].includes(this.deviceStatus()))return 'device.html';
  }
  if(this.deviceStatus()==='skipped')return 'partial.html';
  if(!this.get('prepDone'))return 'bp-prep.html';
  const result=this.get('outcome');
  if(result==='skipped')return 'partial.html';
  if(!this.get('ready'))return 'ready.html';
  if(result==='completed')return this.reading()?(this.get('testsFinished')?'results.html':'completed.html'):'ready.html';
  if(result==='failed')return 'error.html';
  return BP.valid(this.get('pendingReading'))?'measure.html':'ready.html';
 },
 required(target){
  const [page,query='']=target.split('?');
  const g=k=>this.get(k), mode=g('mode'), profile=mode&&g('verified')&&g('consent')&&(mode!=='new'||g('registered'));
  const params=new URLSearchParams(query), id=params.get('test'), other=!!id&&id!=='bp';
  const picked=profile&&this.selectedTests().length>0, multi=this.multi();
  const test=profile&&this.hasBP(), device=picked&&this.firstReady(), history=device&&g('symptomsDone')&&g('medicinesDone')&&g('historyDone');
  const bpTurn=test&&this.turn('bp');
  const prepared=history&&bpTurn&&this.deviceStatus()==='connected'&&g('prepDone'),ready=prepared&&g('ready'),out=g('outcome');
  const skipped=history&&test&&(out==='skipped'||this.deviceStatus()==='skipped');
  const finished=ready&&!!this.reading()&&g('testsFinished');
  const mine=picked&&other&&this.selectedTests().includes(id), r=mine?this.result(id):null, turn=mine&&this.turn(id);
  const complete=history&&multi&&this.allDone();
  const allowed={
   'index.html':true,'identify.html':true,'help.html':true,'login.html':true,
   'consent.html':!!mode&&(mode==='new'||g('verified')),
   'register.html':mode==='new'&&g('consent'),
   'verify.html':!!mode&&(mode==='existing'||(g('consent')&&g('registered'))),
   'tests.html':profile,'device.html':picked,'connect.html':bpTurn,'device-error.html':bpTurn&&this.deviceStatus()==='failed',
   'test-connect.html':turn,'test-measure.html':turn&&history&&['connected','manual'].includes(r?.device),
   'test-result.html':mine&&this.isDone(id),'test-error.html':turn&&r?.status==='failed','summary.html':complete,
   'symptoms.html':device,'medicines.html':device&&g('symptomsDone'),'health.html':device&&g('symptomsDone')&&g('medicinesDone'),
   'bp-prep.html':history&&bpTurn&&this.deviceStatus()==='connected',
   'ready.html':prepared,'measure.html':ready&&(BP.valid(g('pendingReading'))||!!this.reading()||out==='failed'||out==='skipped'),
   'completed.html':ready&&!!this.reading(),'error.html':ready&&out==='failed',
   'skip.html':other?turn:test&&(params.get('from')==='measure'?prepared:bpTurn),
   'results.html':!multi&&finished,'partial.html':!multi&&skipped,
   'report-ready.html':g('reportGenerated')&&(multi?complete:finished||skipped),
   'report.html':g('reportGenerated')&&(multi?complete:finished||skipped),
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
  const mode=this.get('mode'), query=new URLSearchParams(search);
  const status=this.status(), from=this.get('skipFrom','ready');
  const map={
   'index.html':'index.html','identify.html':'index.html','consent.html':mode==='existing'?'verify.html':'identify.html',
   'verify.html':mode==='new'?'register.html':'identify.html','register.html':'consent.html',
   'tests.html':mode==='new'?'verify.html':'consent.html','device.html':'tests.html','connect.html':'device.html','device-error.html':'device.html',
   'symptoms.html':'device.html','medicines.html':'symptoms.html','health.html':'medicines.html',
   'bp-prep.html':'health.html','ready.html':'bp-prep.html','measure.html':'ready.html',
   'error.html':'ready.html','completed.html':'ready.html',
   'skip.html':query.get('from')==='measure'?(query.get('return')==='ready'||this.get('outcome')!=='failed'?'ready.html':'error.html'):'device.html',
   'partial.html':this.deviceStatus()==='skipped'?'health.html':'skip.html?from=measure&return='+from,
   'results.html':'completed.html','report-ready.html':status==='Completed'?'results.html':'partial.html','report.html':'report-ready.html',
   'login.html':'index.html','dashboard.html':'login.html','patients.html':'dashboard.html','devices.html':'dashboard.html',
   'history.html':'dashboard.html','reports.html':'dashboard.html','audit.html':'dashboard.html','help.html':this.get('helpReturn','index.html')
  };
  const id=query.get('test'), other=id&&id!=='bp', r=other?this.result(id):null, ids=this.selectedTests(), last=ids[ids.length-1];
  Object.assign(map,{
   'test-connect.html':'device.html','test-result.html':'device.html',
   'test-measure.html':ids[0]===id?'health.html':'test-connect.html?test='+id,
   'test-error.html':r?.device==='failed'?'device.html':'test-measure.html?test='+id,
   'summary.html':last==='bp'?(this.reading()?'completed.html':'device.html'):'test-result.html?test='+last
  });
  if(page==='skip.html'&&other)map[page]=r?.status==='failed'?'test-error.html?test='+id:query.get('from')==='measure'?'test-measure.html?test='+id:'device.html';
  if(page==='report-ready.html'&&this.multi())map[page]='summary.html';
  let dest=map[page]||'index.html';
  const visited=this.previousVisited();
  const staffPages=['login.html','dashboard.html','patients.html','devices.html','history.html','reports.html','audit.html'];
  if(staffPages.includes(page)&&visited)dest=visited;
  if(page==='report.html'&&visited&&staffPages.includes(visited.split('?')[0]))dest=visited;
  if(page==='help.html'&&visited)dest=visited;
  return this.required(dest)?'index.html':dest;
 },
 status(){const out=this.get('outcome');return out==='completed'&&this.reading()?'Completed':out==='failed'?'Failed':out==='skipped'||this.deviceStatus()==='skipped'?'Skipped':'Not captured'},
 report(){this.set('issuedAt',Date.now());this.set('reportGenerated',true);location.href='report-ready.html'}
};
