// Page-specific controllers. The HTML is deliberately separate for easy team editing.
if(!blocked){
const msg=t=>{const el=$('#msg');if(el)el.textContent=t};
const on=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=fn};
const submit=(id,fn)=>{document.getElementById(id).onsubmit=e=>{e.preventDefault();fn()}};
const val=id=>document.getElementById(id).value.trim();
const checked=name=>$('input[name="'+name+'"]:checked');
const status=()=>NV.status();
const setValues=()=>{
 const v=NV.reading();
 ['sys','dia','pulse'].forEach(k=>{
  const e=document.getElementById(k);
  if(e)e.textContent=v?(v[k]??(k==='pulse'?'Not available':'—')):'—';
 });
 const unit=$('#pulseUnit');if(unit)unit.hidden=!v||v.pulse==null;
};
const setCategory=()=>{
 const panel=$('#bpCategoryCard');if(!panel)return;
 const category=NV.bpResult();panel.hidden=!category;
 if(!category)return;
 panel.dataset.category=category.key;
 $('#categoryTitle').textContent=category.label;
 $('#resultColour').textContent=category.colour;
 $('#healthMessage').textContent=category.message;
 $('#mixedWarning').textContent=category.secondary;
 $('#mixedWarning').hidden=!category.secondary;
};
const clearCheck=()=>{NV.reset();go('identify.html')};
const report=()=>NV.report();
const retryMeasurement=()=>{NV.resetResult();NV.clear('ready');const d=NV.draft('ready');d.simulateError=false;NV.saveDraft('ready',d);go('ready.html')};
const page=document.body.dataset.page;
// The shared BP screens show the position of BP among the selected tests.
const stage=$('.bp-stage');
if(stage?.firstChild&&NV.hasBP()&&!page.startsWith('test-'))stage.firstChild.textContent=NV.testLabel('bp')+' ';
const cell=x=>'<td>'+x+'</td>';
switch(page){
 case 'index':
  $('#welcomeBrand').innerHTML=brand();on('start',()=>go('identify.html'));break;
 case 'identify':
  if(!Object.hasOwn(oldDraft,'pid'))$('#pid').value=NV.get('mode')==='existing'?NV.get('pid',''):'';
  on('register',()=>{if(NV.get('mode')!=='new'){const draft=NV.draft('identify');NV.reset();NV.saveDraft('identify',draft);NV.set('mode','new')}go('consent.html')});
  submit('idForm',()=>{
   if(val('pid').toUpperCase()!=='KIO-7KQ3MP')return msg('Enter demo ID KIO-7KQ3MP, or choose Register.');
   if(NV.get('mode')!=='existing'){NV.reset();NV.set('mode','existing');NV.set('pid','KIO-7KQ3MP');NV.set('name','Demo Patient');NV.set('age',42);NV.saveDraft('identify',{pid:'KIO-7KQ3MP'})}go('verify.html');
  });break;
 case 'verify':
  $('#vpid').value=NV.get('pid','');
  if(NV.get('verified'))$('#code').placeholder='Already verified; leave blank to continue';
  submit('vForm',()=>{
   if(val('code')!=='123456'&&!(NV.get('verified')&&!val('code')))return msg('Incorrect demo code. Enter 123456.');
   NV.set('verified',true);go(NV.get('mode')==='new'?'tests.html':'consent.html');
  });break;
 case 'consent':
  on('decline',()=>{NV.reset();go('index.html')});
  on('agree',()=>{NV.set('consent',true);go(NV.get('mode')==='new'?'register.html':'tests.html')});break;
 case 'register':{
  function ageFromDob(s){
   const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
   if(!m)return null;
   const day=+m[1],month=+m[2],year=+m[3],date=new Date(year,month-1,day),today=new Date();
   if(year<1900||date.getFullYear()!==year||date.getMonth()!==month-1||date.getDate()!==day||date>today)return null;
   return today.getFullYear()-year-((today.getMonth()<month-1||(today.getMonth()===month-1&&today.getDate()<day))?1:0);
  }
  $('#dob').oninput=()=>{$('#age').value=ageFromDob(val('dob'))??''};$('#dob').oninput();
  submit('regForm',()=>{
   const age=ageFromDob(val('dob'));
   if(!val('first')||!val('last'))return msg('Enter first and last name.');
   if(!/^\d{10}$/.test(val('mobile')))return msg('Enter a 10-digit fictional mobile number.');
   if(val('aadhaar')&&!/^\d{12}$/.test(val('aadhaar')))return msg('Leave Aadhaar blank or enter 12 fictional digits.');
   if(age===null)return msg('Enter a valid date of birth in DD/MM/YYYY format.');
   if(!val('gender'))return msg('Select a gender.');
   if(!NV.get('registered')){NV.clear('verified');NV.resetTests();}
   NV.set('name',val('first')+' '+val('last'));NV.set('age',age);
   const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
   if(!NV.get('pid'))NV.set('pid','KIO-'+Array.from({length:6},()=>alphabet[Math.floor(Math.random()*alphabet.length)]).join(''));
   NV.set('registered',true);go('verify.html');
  });break;
 }
 case 'tests':{
  const master=$('#selectAll');
  // Individual checkboxes are the source of truth, not the master checkbox.
  const options=$$('input[name=healthTest]').filter(box=>NV.testCatalog.some(test=>test.id===box.value)&&!box.disabled);
  const selectedIds=()=>NV.normalizeTests(options.filter(box=>box.checked).map(box=>box.value));
  const updateSelection=()=>{
   const count=selectedIds().length;
   master.checked=options.length>0&&options.every(box=>box.checked);
   master.indeterminate=count>0&&!master.checked;
   master.disabled=!options.length;
   $('#selectionCount').textContent=count+' test'+(count===1?'':'s')+' selected';
   msg(count?'':'Select at least one health test to continue.');
  };
  master.onchange=()=>{options.forEach(box=>box.checked=master.checked);updateSelection()};
  options.forEach(box=>box.onchange=updateSelection);
  updateSelection();
  on('next',()=>{
   if(!NV.confirmTestSelection(selectedIds()))return msg('Select at least one health test to continue.');
   go(NV.firstDevicePage());
  });break;
 }
 case 'device':{
  const selected=NV.selectedTestDetails();
  if(NV.multi()){
   const history=!!NV.get('historyDone'),id=history?NV.current():selected[0].id;
   const labels={manual:'Manual entry',connected:'Connected (demo)',skipped:'Skipped',failed:'Connection failed',disconnected:'Disconnected'};
   const styles={manual:'ok',connected:'ok',skipped:'skip',failed:'fail',disconnected:'fail'};
   $('#deviceTitle').textContent='Device connection status';
   $('#selectedDeviceSummary').textContent=id?'Next: '+NV.test(id).name+' ('+NV.testLabel(id)+'). Connect or skip this device.':'All selected tests are completed or skipped.';
   $('#deviceList').innerHTML=selected.map(t=>{
    const state=NV.result(t.id)?.status==='skipped'||(t.id==='bp'&&NV.get('outcome')==='skipped')?'skipped':NV.devState(t.id);
    return '<div class="row"><span>'+t.device+(t.id===id?' · next':'')+'</span><strong class="'+styles[state]+'">'+labels[state]+'</strong></div>';
   }).join('');
   const open=!!id&&!NV.isDone(id);
   $('#connect').disabled=!open;$('#skipDevice').disabled=!open;
   if(id)$('#skipDevice').dataset.go='skip.html?from=device'+(id==='bp'?'':'&test='+id);
   on('connect',()=>go(id==='bp'?'connect.html':'test-connect.html?test='+id));
   const can=history?!id||NV.ready4(id):NV.firstReady();
   $('#next').disabled=!can;
   on('next',()=>go(history?NV.next():'symptoms.html'));break;
  }
  $('#selectedDeviceSummary').textContent='Selected '+(selected.length===1?'test: ':'tests: ')+selected.map(test=>test.name).join(', ')+'. Connect the simulated monitor before continuing.';
  $('#selectedDeviceName').textContent=selected.map(test=>test.device).join(', ');
  const state=NV.deviceStatus(),el=$('#deviceStatus');
  el.textContent=state==='connected'?'Connected (demo)':state==='skipped'?'Skipped':'Disconnected';
  el.className=state==='connected'?'ok':state==='skipped'?'skip':'fail';
  on('connect',()=>go('connect.html'));
  $('#next').disabled=!['connected','skipped'].includes(state);
  on('next',()=>go('symptoms.html'));break;
 }
 case 'connect':{
  let stop;
  const s=$('#cStatus'),p=$('#cBar');
  function run(){
   if(stop)stop();NV.set('device','disconnected');if(NV.bpLater())NV.resetMeasurement();else NV.resetHistory();
   s.textContent='Connecting…';s.className='statusbig';msg('');
   $('#done').disabled=true;$('#retry').disabled=true;$('#failConnection').disabled=true;
   const failure=$('#failConnection').checked;
   stop=runProgress(p,()=>{
    stop=null;$('#retry').disabled=false;$('#failConnection').disabled=false;
    if(failure){s.textContent='Connection failed';s.className='statusbig bad';msg('Simulated monitor did not respond. Retry or skip.');NV.set('device','failed');go('device-error.html');return}
    NV.set('device','connected');NV.clear('deviceReason');s.textContent='Connected (demo)';$('#done').disabled=false;
   });
  }
  if(NV.deviceStatus()==='connected'){s.textContent='Connected (demo)';p.value=100;$('#done').disabled=false}
  on('retry',run);on('done',()=>go('device.html'));window.addEventListener('pagehide',()=>{if(stop)stop()});break;
 }
 case 'symptoms':{
  const boxes=$$('input[name=sym]'),none=boxes[0];
  boxes.forEach(b=>b.onchange=()=>{if(b===none&&b.checked)boxes.slice(1).forEach(x=>x.checked=false);else if(b!==none&&b.checked)none.checked=false});
  submit('symForm',()=>{
   if(!boxes.some(b=>b.checked)&&!val('other'))return msg('Choose None, select a symptom, or enter other details.');
   if(!NV.get('symptomsDone')){NV.clear('medicinesDone','historyDone');NV.resetMeasurement()}NV.set('symptomsDone',true);go('medicines.html');
  });break;
 }
 case 'medicines':
  submit('medForm',()=>{
   if(!checked('med'))return msg('Choose Yes, No or Not sure.');
   if(checked('med').value==='yes'&&!val('cur'))return msg('Enter sample current medicine details.');
   if(!NV.get('medicinesDone')){NV.clear('historyDone');NV.resetMeasurement()}NV.set('medicinesDone',true);go('health.html');
  });break;
 case 'health':
  submit('allergyForm',()=>{
   if(!checked('allergy'))return msg('Choose Yes, No or Not sure.');
   if(checked('allergy').value==='yes'&&!val('details'))return msg('Enter sample allergy details.');
   if(!NV.get('historyDone'))NV.resetMeasurement();NV.set('historyDone',true);
   if(NV.selectedTests()[0]!=='bp')go(NV.next());
   else if(NV.deviceStatus()==='skipped'){NV.set('outcome','skipped');NV.set('skipReason',NV.get('deviceReason','Device skipped'));go('partial.html')}
   else go('bp-prep.html');
  });break;
 case 'bp-prep':{
  // Clock-based countdown, not a count of timer callbacks; never mark ready before elapsed time.
  const circumference=2*Math.PI*100, arc=$('#arc'), time=$('#time');
  let total=300,remaining=total,end=0,timer=null,finished=false;
  arc.style.strokeDasharray=circumference;
  function draw(){
   const seconds=Math.max(0,Math.ceil(remaining));
   time.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
   arc.style.strokeDashoffset=circumference*(1-remaining/total);
  }
  function stop(){if(timer!==null)clearInterval(timer);timer=null}
  function reset(){
   stop();total=$('#fast').checked?5:300;remaining=total;finished=false;NV.resetMeasurement();
   $('#durationLabel').textContent=total===5?'Accelerated software demo · 5 seconds':'Five minutes of quiet rest';
   $('#tmsg').textContent='Start the countdown when ready.';$('#tmsg').className='';
   $('#startT').disabled=false;$('#fast').disabled=false;$('#cont').disabled=true;draw();
  }
  function tick(){
   remaining=Math.max(0,(end-Date.now())/1000);draw();
   if(remaining===0){
    stop();finished=true;NV.set('prepDone',true);$('#tmsg').textContent='Rest countdown complete. You can continue.';$('#tmsg').className='prep-done';$('#cont').disabled=false;
   }
  }
  on('startT',()=>{
   if(timer!==null||finished)return;
   end=Date.now()+total*1000;$('#startT').disabled=true;$('#fast').disabled=true;
   $('#tmsg').textContent='Countdown in progress…';timer=setInterval(tick,200);tick();
  });
  on('resetT',reset);$('#fast').onchange=reset;
  on('cont',()=>{if(finished&&NV.get('prepDone'))go('ready.html')});
  window.addEventListener('pagehide',stop);
  total=$('#fast').checked?5:300;finished=!!NV.get('prepDone');remaining=finished?0:total;
  $('#durationLabel').textContent=total===5?'Accelerated software demo · 5 seconds':'Five minutes of quiet rest';
  $('#tmsg').textContent=finished?'Rest countdown complete. You can continue.':'Start the countdown when ready.';
  $('#tmsg').className=finished?'prep-done':'';
  $('#startT').disabled=finished;$('#fast').disabled=false;$('#cont').disabled=!finished;draw();break;
 }
 case 'ready':{
  const scenario=$('#bpScenario');
  if(!Object.hasOwn(BP.presets,scenario.value)&&scenario.value!=='custom')scenario.value='standard';
  const selectedReading=()=>scenario.value==='custom'?BP.fromInputs(val('demoSys'),val('demoDia'),val('demoPulse')):BP.presets[scenario.value];
  const update=()=>{
   const ready=$('#cuff').checked&&$('#posture').checked;
   const reading=selectedReading(),valid=BP.valid(reading);
   $('#customReading').hidden=scenario.value!=='custom';
   $('#demoValidation').textContent=valid?'':'Enter positive whole numbers, with systolic greater than diastolic. Pulse may be left blank.';
   $('#start').disabled=!ready||!valid;
   $('#readyStatus').textContent=!ready?'Complete both confirmation checks.':!valid?'Correct the demonstration readings.':'Setup confirmed. Start the simulated measurement.';
  };
  $('#cuff').onchange=$('#posture').onchange=scenario.onchange=update;
  ['demoSys','demoDia','demoPulse'].forEach(id=>$('#'+id).oninput=update);
  update();
  on('start',()=>{
   const reading=selectedReading();
   if(!$('#cuff').checked||!$('#posture').checked||!BP.valid(reading))return;
   NV.resetResult();NV.set('ready',true);NV.set('pendingReading',reading);NV.set('simulateError',$('#simulateError').checked);go('measure.html');
  });break;
 }
 case 'measure':{
  const previous=NV.get('outcome');
  if(previous==='completed'||previous==='failed'||previous==='skipped'){
   go(previous==='completed'?(NV.reading()?'completed.html':'ready.html'):previous==='failed'?'error.html':'partial.html');break;
  }
  const reading=NV.get('pendingReading');
  if(!BP.valid(reading)){NV.clear('ready');go('ready.html');break}
  NV.clear('outcome','skipReason','reportGenerated','testsFinished','readingData');
  const fail=NV.get('simulateError',false);
  $('#measureStatus').textContent='Measurement in progress… | Reading: —';$('#pulseIcon').classList.add('pulse-animate');
  const p=$('#mBar'),pct=$('#percent');
  const update=setInterval(()=>{pct.textContent=Math.floor(p.value)+'%'},55);
  const stop=runProgress(p,()=>{
   clearInterval(update);pct.textContent='100%';
   // Save the captured simulated values only on successful measurement.
   if(!fail)NV.set('readingData',reading);
   else NV.clear('readingData');
   NV.clear('pendingReading');
   NV.set('outcome',fail?'failed':'completed');go(fail?'error.html':'completed.html');
  },3600);
  window.addEventListener('pagehide',()=>{stop();clearInterval(update)},{once:true});
  break;
 }
 case 'completed':{
  setValues();setCategory();const r=NV.reading();$('#acceptedReading').textContent=r?'Accepted reading: '+r.sys+' / '+r.dia+' mmHg (simulation)':'No valid reading captured.';on('retry',retryMeasurement);on('finishTests',()=>{NV.set('testsFinished',true);go(NV.multi()?'summary.html':'results.html')});break;
 }
 case 'device-error':
  on('retry',()=>{const d=NV.draft('connect');d.failConnection=false;NV.saveDraft('connect',d);go('connect.html')});break;
 case 'error':
  on('retry',retryMeasurement);break;
 case 'skip':{
  const query=new URLSearchParams(location.search),measurement=query.get('from')==='measure';
  on('cancel',()=>go(NV.backTarget('skip.html',location.search)));
  submit('skipForm',()=>{
   const reason=val('other')||checked('why')?.value;
   if(!reason)return msg('Select a reason or enter one.');
   const id=query.get('test');
   if(id&&id!=='bp'){NV.setResult(id,{device:measurement?'connected':'skipped',status:'skipped',reason});go('test-result.html?test='+id);return}
   NV.resetResult();
   if(measurement){NV.set('outcome','skipped');NV.set('skipReason',reason);NV.set('skipFrom',query.get('return')==='ready'?'ready':'error');go(NV.multi()?'summary.html':'partial.html')}
   else if(NV.bpLater()){NV.set('device','skipped');NV.set('deviceReason',reason);NV.set('outcome','skipped');NV.set('skipReason',reason);go('summary.html')}
   else{NV.set('device','skipped');NV.set('deviceReason',reason);NV.resetHistory();go('device.html')}
  });break;
 }
 case 'results':setValues();setCategory();on('generate',report);break;
 case 'partial':
  $('#status').textContent=status();$('#status').className=status()==='Failed'?'fail':'skip';
  $('#reason').textContent=NV.get('skipReason')||NV.get('deviceReason')||'No reading was captured.';
  on('retry',()=>{NV.resetMeasurement();if(NV.deviceStatus()==='skipped'){NV.set('device','disconnected');NV.resetHistory();go('device.html')}else go('bp-prep.html')});on('generate',report);break;
 case 'report-ready':break;
 case 'report':{
  const r=NV.reading(),st=status();
  $('#who').textContent=NV.get('name','Demo Patient');
  $('#patientId').textContent=NV.get('pid','—');
  $('#patientAge').textContent=NV.get('age','—');
  $('#issued').textContent=new Date(NV.get('issuedAt',Date.now())).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'});
  $('#rows').innerHTML=[['Systolic BP',r?.sys,'mmHg'],['Diastolic BP',r?.dia,'mmHg'],['Pulse rate',r?.pulse,'bpm']].map(([name,x,unit])=>'<tr><td>'+name+'</td><td>'+(x??'—')+'</td><td>'+unit+'</td><td class="'+(r&&x!=null?'ok':'skip')+'">'+(r?(x!=null?'Sample captured':'Not available'):NV.esc(st))+'</td></tr>').join('');
  if(NV.multi()){
   const title=$('.report-head h1');if(title)title.textContent='Health screening report';
   const row=(name,value,unit,state)=>'<tr>'+cell(name)+cell(value)+cell(unit)+'<td class="'+(value==='—'?'skip':'ok')+'">'+state+'</td></tr>';
   const others=NV.selectedTests().filter(id=>id!=='bp').flatMap(id=>{
    const x=NV.result(id),done=x.status==='completed',how=x.method==='manual'?'Entered manually':'Sample captured';
    const rows=NV.test(id).fields.map(f=>{const v=done?x.values[f.key]:undefined;return v===undefined||v===''?row(f.label,'—',f.unit,done?'Not entered':'Skipped'):row(f.label,NV.esc(v),f.unit,how)});
    if(done&&x.values.audio)rows.push(row('Audio recording','Saved','',how));
    return rows.concat(done?NV.derived(id).map(d=>row(d[0],d[1],d[2],'Calculated')):[]);
   });
   if(NV.bmi())others.push(row('BMI (calculated)',NV.bmi(),'kg/m²','Calculated'));
   $('#rows').innerHTML=others.join('')+(NV.hasBP()?$('#rows').innerHTML:'');
   document.body.classList?.add('multi-report');
  }
  $('#foot').textContent=NV.multi()?'Simulated data only. Skipped tests have no values. Not a medical diagnosis.':r?'Simulated data only. Not a medical diagnosis.':'No valid reading was captured. No numerical result was generated.';setCategory();
  const printReport=async()=>{await document.fonts.ready;await document.querySelector(".body-visual img").decode().catch(()=>{});window.print()};
  on('print',printReport);
  if(new URLSearchParams(location.search).has('print'))window.addEventListener('load',printReport,{once:true});break;
 }
 case 'login':
  submit('loginForm',()=>{if(val('uid')!=='STAFF-01'||val('pwd')!=='demo123')return msg('Use the listed demonstration ID and password.');NV.set('staff',true);go('dashboard.html')});break;
 case 'dashboard':case 'patients':case 'history':case 'reports':case 'devices':{
  on('newCheck',clearCheck);on('logout',()=>{NV.clear('staff');NV.reset();go('login.html')});
  const pid=NV.get('pid'),name=NV.get('name','Demo Patient'),hasCheck=NV.get('historyDone')&&['Completed','Skipped','Failed'].includes(NV.overall()),hasReport=hasCheck&&NV.get('reportGenerated');
  const row=arr=>'<tr>'+arr.map(x=>'<td>'+x+'</td>').join('')+'</tr>';
  const empty=n=>'<tr><td colspan="'+n+'">No demonstration records yet.</td></tr>';
  const link=hasReport?'<a href="report.html">Open report</a>':hasCheck&&NV.multi()?'<a href="summary.html">View result</a>':hasCheck?'<a href="'+(status()==='Completed'?(NV.get('testsFinished')?'results.html':'completed.html'):status()==='Failed'?'error.html':'partial.html')+'">View result</a>':'<a href="'+NV.next()+'">Continue</a>';
  if(page==='dashboard'){
   $('#patientCount').textContent=pid?1:0;$('#checkCount').textContent=hasCheck?1:0;$('#reportCount').textContent=hasReport?1:0;
   $('#patients').innerHTML=pid?row([NV.esc(pid),NV.esc(name),NV.esc(NV.overall()),link]):empty(4);
   const filter=()=>{$$('#patients tr').forEach(r=>{if(r.cells.length===4)r.hidden=!(r.cells[0].textContent+' '+r.cells[1].textContent).toLowerCase().includes(val('q').toLowerCase())||!r.cells[2].textContent.toLowerCase().includes(val('f').toLowerCase())})};
   $('#q').oninput=$('#f').oninput=filter;
  }else if(page==='patients')$('#records').innerHTML=pid?row([NV.esc(pid),NV.esc(name),NV.esc(NV.get('age','—')),link]):empty(4);
  else if(page==='history')$('#records').innerHTML=hasCheck?row(['Current demo',NV.esc(name),NV.esc(NV.overall()),link]):empty(4);
  else if(page==='reports')$('#records').innerHTML=hasReport?row(['Current demo',NV.esc(name),link]):empty(3);
  else $('#staffDevice').textContent=NV.multi()?NV.selectedTests().map(id=>NV.test(id).device+': '+NV.devState(id)).join(', ')+' (demo)':NV.deviceStatus()+' (demo)';
  break;
 }
 case 'test-connect':{
  const id=testId,t=NV.test(id),s=$('#cStatus'),p=$('#cBar');let stop;
  $('#testStage').textContent=NV.testLabel(id)+' · Device connection';
  $('#testTitle').textContent='Connect the '+t.device.toLowerCase();
  const connected=()=>{s.textContent='Connected (demo)';s.className='statusbig';p.value=100;$('#done').disabled=false};
  if(NV.devState(id)==='connected')connected();
  $('#skipTest').dataset.go='skip.html?from=device&test='+id;
  on('retry',()=>{
   if(stop)stop();NV.setResult(id,{device:'disconnected'});
   s.textContent='Connecting…';s.className='statusbig';$('#done').disabled=true;$('#retry').disabled=true;
   const fail=$('#failConnection').checked;
   stop=runProgress(p,()=>{
    stop=null;$('#retry').disabled=false;
    if(fail){NV.setResult(id,{device:'failed',status:'failed'});go('test-error.html?test='+id);return}
    NV.setResult(id,{device:'connected'});connected();
   });
  });
  on('manual',()=>{if(stop)stop();NV.setResult(id,{device:'manual'});go(NV.next())});
  on('done',()=>go(NV.next()));window.addEventListener('pagehide',()=>{if(stop)stop()});break;
 }
 case 'test-measure':{
  const id=testId,t=NV.test(id),p=$('#mBar'),steth=id==='steth';
  const connected=NV.devState(id)==='connected';
  let stop,manual=!connected,audio='',recorder=null,timer=null;
  $('#testStage').textContent=NV.testLabel(id)+' · Measurement';
  $('#testTitle').textContent=t.name;
  const box=(f,i)=>$((f.options?'#pick':'#value')+i);
  const render=()=>{
   $('#testDevice').textContent=manual?'Manual entry: type the readings from your report or device. Leave unavailable ones blank.':t.device+': connected (demo)';
   for(let i=0;i<10;i++){
    const f=t.fields[i];$('#field'+i).hidden=!f;if(!f)continue;
    $('#label'+i).textContent=f.label+(f.unit?' ('+f.unit+')':'');
    const input=$('#value'+i),pick=$('#pick'+i);input.hidden=!!f.options;pick.hidden=!f.options;
    if(f.options){
     pick.innerHTML='<option value="">Select</option>'+f.options.map(o=>'<option>'+o+'</option>').join('');
     pick.value=manual?'':f.sample;pick.disabled=!manual&&!['context','site'].includes(f.key);
    }else{
     input.type=f.text?'text':'number';input.value=manual||f.text?'':String(f.sample);input.readOnly=!manual&&!f.text;
    }
   }
   $('#recorder').hidden=!steth||manual;$('#simulate').hidden=manual;
   $('#start').textContent=manual?'Save readings':steth?'Save recording':'Start measurement';
   $('#modeDevice').disabled=!connected;$('#modeDevice').className=manual?'':'primary';$('#modeManual').className=manual?'primary':'';
   $('#measureStatus').textContent=manual?'Ready to enter.':'Ready to measure.';msg('');
  };
  render();
  on('modeDevice',()=>{manual=false;render()});on('modeManual',()=>{manual=true;render()});
  $('#skipTest').dataset.go='skip.html?from=measure&test='+id;
  const halt=()=>{if(timer)clearTimeout(timer);timer=null;if(recorder&&recorder.state==='recording')recorder.stop()};
  if(steth){
   on('record',async()=>{
    try{
     const stream=await navigator.mediaDevices.getUserMedia({audio:true}),chunks=[];
     recorder=new MediaRecorder(stream,{audioBitsPerSecond:32000});
     recorder.ondataavailable=e=>chunks.push(e.data);
     recorder.onstop=()=>{
      stream.getTracks().forEach(x=>x.stop());
      const reader=new FileReader();
      reader.onload=()=>{audio=reader.result;$('#player').src=audio;$('#player').hidden=false;$('#recordState').textContent='Recording ready. Play it back before saving.'};
      reader.readAsDataURL(new Blob(chunks,{type:recorder.mimeType}));
      $('#record').disabled=false;$('#stopRecord').disabled=true;
     };
     recorder.start();$('#record').disabled=true;$('#stopRecord').disabled=false;$('#recordState').textContent='Recording… stops after 30 seconds.';
     timer=setTimeout(halt,30000);
    }catch{msg('Microphone is not available. Allow access, or use manual entry to save notes.')}
   });
   on('stopRecord',halt);
  }
  on('start',()=>{
   const values={};
   for(const [i,f] of t.fields.entries()){
    const raw=String(box(f,i).value).trim();
    if(raw===''){if(!manual&&!f.text)return msg('Select '+f.label+'.');continue}
    if(f.options||f.text){values[f.key]=raw;continue}
    const n=Number(raw);
    if(!Number.isFinite(n)||n<f.min||n>f.max)return msg('Enter '+f.label+' between '+f.min+' and '+f.max+' '+f.unit+'.');
    values[f.key]=n;
   }
   if(manual&&!t.fields.some(f=>!['context','site'].includes(f.key)&&values[f.key]!==undefined))return msg('Enter at least one reading.');
   if(manual&&id==='glucose'&&!values.context)return msg('Select the sample timing.');
   if(values.fev1>values.fvc)return msg('FEV1 cannot be higher than FVC. Check both values.');
   if(steth&&!manual){
    if(!audio)return msg('Record the sound before saving.');
    values.audio=audio;
   }
   msg('');
   if(manual||steth){
    NV.setResult(id,{device:manual?'manual':'connected',method:manual?'manual':'device',status:'completed',values});
    return go('test-result.html?test='+id);
   }
   $('#start').disabled=true;$('#measureStatus').textContent='Measurement in progress…';
   const fail=$('#simulateError').checked;
   NV.setResult(id,{device:'connected'});
   stop=runProgress(p,()=>{
    NV.setResult(id,fail?{device:'connected',status:'failed'}:{device:'connected',method:'device',status:'completed',values});
    go((fail?'test-error.html':'test-result.html')+'?test='+id);
   },2400);
  });
  window.addEventListener('pagehide',()=>{if(stop)stop();halt()});break;
 }
 case 'test-result':{
  const id=testId,t=NV.test(id),r=NV.result(id),skipped=r.status==='skipped';
  $('#testStage').textContent=NV.testLabel(id)+' · '+(skipped?'Skipped':'Result');
  $('#testTitle').textContent=t.name;
  $('#resultState').textContent=skipped?'Test skipped':'Completed';
  $('#resultState').className='statusbig'+(skipped?' skip':'');
  $('#resultValue').textContent=skipped?'No reading was generated. Reason: '+r.reason:NV.valueText(id)+(r.method==='manual'?' (entered manually)':id==='steth'?' (no automatic diagnosis)':' (simulated)');
  if(r.values?.audio){$('#player').src=r.values.audio;$('#player').hidden=false}
  const bmi=['height','weight'].includes(id)&&NV.bmi();
  $('#bmiLine').textContent=bmi?'BMI (calculated): '+bmi+' kg/m²':'';
  const next=NV.current();
  $('#continue').textContent=!NV.get('historyDone')?'Continue':next?'Next test: '+NV.test(next).name:'View final summary';
  let timer=null,left=5;
  const stop=()=>{if(timer!==null)clearInterval(timer);timer=null};
  const advanceNow=()=>{stop();go(NV.next())};
  on('continue',advanceNow);
  on('stay',()=>{stop();$('#autoNote').textContent='Automatic continue paused.';$('#stay').hidden=true});
  on('retry',()=>{
   stop();const ok=['connected','manual'].includes(r.device);
   NV.setResult(id,{device:ok?r.device:'disconnected'});
   go(ok&&NV.get('historyDone')?'test-measure.html?test='+id:'test-connect.html?test='+id);
  });
  // Retry is offered only while no later test has started.
  $('#retry').hidden=!NV.turn(id);
  if(!r.shown){
   NV.setResult(id,{...r,shown:true});
   $('#autoNote').textContent='Continuing automatically in 5 seconds…';
   timer=setInterval(()=>{if(--left<=0)advanceNow();else $('#autoNote').textContent='Continuing automatically in '+left+' seconds…'},1000);
  }else $('#stay').hidden=true;
  window.addEventListener('pagehide',stop);break;
 }
 case 'test-error':{
  const id=testId,t=NV.test(id),connection=NV.devState(id)==='failed';
  $('#testStage').textContent=NV.testLabel(id)+' · '+(connection?'Connection error':'Measurement error');
  $('#testTitle').textContent=t.name;
  $('#errorText').textContent=connection?'Connection failed: the '+t.device.toLowerCase()+' did not respond.':'Measurement failed: check the device and positioning.';
  $('#skipTest').dataset.go='skip.html?from='+(connection?'device':'measure')+'&test='+id;
  on('retry',()=>{
   const page=connection?'test-connect':'test-measure',d=NV.draft(page+'_'+id);
   d.failConnection=false;d.simulateError=false;NV.saveDraft(page+'_'+id,d);
   NV.setResult(id,{device:connection?'disconnected':'connected'});go(page+'.html?test='+id);
  });
  on('manual',()=>{NV.setResult(id,{device:'manual'});go(NV.next())});break;
 }
 case 'summary':{
  const rows=NV.selectedTests().map(id=>{
   let value=NV.esc(NV.valueText(id)),skip,reason;
   if(id==='bp'){const x=NV.reading();skip=!x;reason=NV.get('skipReason');value=x?'Systolic: '+x.sys+' mmHg · Diastolic: '+x.dia+' mmHg'+(x.pulse!=null?' · Pulse: '+x.pulse+' bpm':''):'—'}
   else{skip=NV.result(id).status==='skipped';reason=NV.result(id).reason}
   return '<tr>'+cell(NV.test(id).name)+cell(value)+'<td class="'+(skip?'skip':'ok')+'">'+(skip?'Skipped: '+NV.esc(reason||''):(id!=='bp'&&NV.result(id).method==='manual'?'Completed (manual)':'Completed (simulated)'))+'</td></tr>';
  });
  if(NV.bmi())rows.push('<tr>'+cell('BMI')+cell(NV.bmi()+' kg/m²')+'<td class="ok">Calculated</td></tr>');
  $('#summaryRows').innerHTML=rows.join('');
  const total=NV.selectedTests().length,skippedCount=NV.selectedTests().filter(id=>id==='bp'?!NV.reading():NV.result(id).status==='skipped').length;
  $('#summaryCount').textContent=total+' selected · '+(total-skippedCount)+' completed · '+skippedCount+' skipped';
  const pid=NV.get('pid','');
  $('#patientLine').textContent='Patient: '+NV.get('name','—')+' · ID: '+(pid||'—')+' · Age: '+NV.get('age','—');
  $('#savedRows').innerHTML=NV.records().filter(x=>x.patientId===pid).slice(-15).reverse().map(x=>'<tr>'+cell(NV.esc(x.time))+cell(NV.esc(x.test))+cell(x.method==='manual'?'Manual':'Device')+'</tr>').join('')||'<tr><td colspan="3">No saved records.</td></tr>';
  setCategory();on('generate',report);break;
 }
 case 'help':on('resume',()=>go(NV.next()));break;
}
bindDrafts();
}

// Keep column labels beside values when narrow tables turn into cards.
if(typeof document!=='undefined' && document.documentElement){
 document.querySelectorAll('table').forEach(table=>{
  const labels=Array.from(table.querySelectorAll('thead th'),th=>th.textContent);
  if(!labels.length)return;
  table.querySelectorAll('tbody tr').forEach(row=>{
   Array.from(row.cells).forEach((cell,i)=>{
    if(cell.colSpan===1)cell.dataset.label=labels[i]||'';
   });
  });
  table.classList.add('stackable');
 });
}
