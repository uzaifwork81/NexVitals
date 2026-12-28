// Each route renders only its selected test. No default measurements.
if (!blocked) {
 const root=$('main'), esc=NV.esc, ids=NV.selectedTests(), id=testId, test=NV.test(id);
 const patient={id:NV.get('pid'),name:NV.get('name'),age:NV.get('age')};
 const identity=esc(patient.name)+' · '+esc(patient.id)+' · '+patient.age+' years';
 const operator=NV.get('operator','');
 const title=(step,name,sub)=>`<p class="eyebrow">${step}</p><h1>${name}</h1><p class="sub">${sub}</p>`;
 const button=(key,label,primary=false)=>`<button type="button" id="${key}" class="${primary?'primary':''}">${label}</button>`;
 const click=(key,fn)=>$('#'+key).onclick=fn;
 const message='<p role="alert" id="feedback"></p>';
 const warn=text=>$('#feedback').textContent=text;
 const units=(name,key,unit,extra={})=>({name,key,unit,...extra});
 const rate=units('Pulse rate','pulse','bpm',{integer:true,optional:true});
 const obs=units('Recorded findings','notes','',{text:true});
 const fields={
  spo2:[units('Oxygen saturation','spo2','%',{max:100}),rate,units('Perfusion index','pi','%',{optional:true,max:100})],
  ecg:[units('Heart rate','hr','bpm',{integer:true}),...['PR','QRS','QT','QTc'].map(k=>units(k+' interval',k,'ms',{optional:true})),units('Rhythm / report notes','notes','',{text:true,optional:true})],
  bp:[units('Systolic','sys','mmHg',{integer:true}),units('Diastolic','dia','mmHg',{integer:true}),rate],
  temp:[units('Body temperature','temp','°C')],
  resp:[units('Respiratory rate','resp','breaths/min',{integer:true})],
  weight:[units('Weight','weight','kg')],
  height:[units('Height','height','cm')],
  bia:[units('Body fat','fat','%',{max:100}),units('Body water','water','%',{optional:true,max:100}),units('Muscle mass','muscle','kg',{optional:true})],
  glucose:[units('Blood glucose','glucose','mg/dL')],
  hb:[units('Hemoglobin','hb','g/dL')],
  lipid:['Total cholesterol','HDL','LDL','Triglycerides'].map((k,i)=>units(k,'lipid'+i,'mg/dL')),
  spirometer:[units('FEV₁','fev1','L'),units('FVC','fvc','L')],
  stethoscope:[units('Auscultation site','site','',{text:true}),obs],
  urine:[units('Urine pH','ph','pH',{max:14}),obs]
 };
 function validate(key,raw){
  const values={};
  if(key==='ecg'){
   if(!['3','12'].includes(String(raw.leads)))throw Error('Choose 3 or 12 leads.');
   values.leads=String(raw.leads);
  }
  for(const f of fields[key]){
   const input=raw[f.key];
   if(input!=null&&!['number','string'].includes(typeof input))throw Error('Invalid '+f.name);
   const s=String(input??'').trim();
   if(!s&&f.optional)continue;
   if(!s||s.length>500)throw Error('Check '+f.name+'.');
   if(f.text){values[f.key]=s;continue}
   const n=Number(s);
   if(!/^\d+(\.\d+)?$/.test(s)||!(n>0)||n>(f.max??Number.MAX_SAFE_INTEGER)||f.integer&&!Number.isSafeInteger(n))
    throw Error('Check '+f.name+' in '+f.unit+'. Enter a positive '+(f.integer?'whole number':'number')+(f.max?' up to '+f.max:'')+'.');
   values[f.key]=n;
  }
  if(key==='temp'&&(values.temp<30||values.temp>45))throw Error('Check the temperature and °C units. Outside the existing 30–45 °C entry limits.');
  if(key==='height'&&(values.height<50||values.height>250))throw Error('Check height in centimetres. Existing entry limits are 50–250 cm.');
  if(key==='weight'&&(values.weight<2||values.weight>300))throw Error('Check weight in kilograms. Existing entry limits are 2–300 kg.');
  if(key==='bp'&&!BP.valid(values))throw Error('Systolic pressure must exceed diastolic pressure.');
  if(key==='spirometer'&&values.fev1>values.fvc)throw Error('Check FEV₁ and FVC.');
  return values;
 }
 function result(key){
  const r=NV.result(key), v=r.values;
  const bp=key==='bp'&&v?BP.forPatient(v,r.patient.age):null;
  return `<article class="card"><p class="eyebrow">${esc(r.source)}</p><h2>${NV.test(key).name} ${v?.leads? v.leads+'-lead':''}</h2>
   ${v?'<dl>'+fields[key].filter(f=>v[f.key]!=null).map(f=>`<div><dt>${f.name}</dt><dd>${esc(v[f.key])} <small>${f.unit}</small></dd></div>`).join('')+'</dl>':'<p>Skipped · No reading recorded</p>'}
   ${bp?`<p class="classification ${bp.key}">${bp.label} · ${bp.colour}</p><p>${bp.message} ${bp.secondary}</p><small>Screening only. One reading cannot confirm a diagnosis.</small>`:''}
   <p class="meta">${esc(r.operator)} · ${esc(new Date(r.at).toLocaleString())}</p>
   ${r.source==='Device Measured'?'<small>'+esc(r.device)+'</small>':''}</article>`;
 }
 function selection(){
  root.innerHTML=title('03 · Health checkup','Select health tests',identity)+
   `<div class="pick"><label><input type="checkbox" id="selectAll"> Select all</label><strong id="count" aria-live="polite"></strong></div>
   <div class="tiles">${NV.testCatalog.map((t,i)=>`<label><input type="checkbox" name="healthTest" value="${t.id}" ${ids.includes(t.id)?'checked':''}><span>${t.name}<small>${t.device}</small></span></label>`).join('')}</div>
   ${message}<div class="btns">${button('next','Review devices →',true)}</div>`;
  const boxes=$$('input[name=healthTest]'), all=$('#selectAll');
  const selected=()=>boxes.filter(b=>b.checked).map(b=>b.value);
  function update(){
   const n=selected().length;
   all.checked=n===boxes.length;all.indeterminate=n>0&&!all.checked;
   $('#count').textContent=n+' of '+boxes.length+' selected';
   $('#next').disabled=!n;
  }
  all.onchange=()=>{boxes.forEach(b=>b.checked=all.checked);update()};
  boxes.forEach(b=>b.onchange=update);update();
  click('next',()=>{
   if(ids.some(k=>NV.result(k))&&ids.join()!=selected().join()&&!confirm('Changing tests clears this checkup’s saved readings. Continue?'))return;
   if(NV.confirmTestSelection(selected()))go('device.html');
  });
 }
 function plan(){
  root.innerHTML=title('04 · Device connection','Review selected devices',identity)+
   `<form class="card"><label>Operator name or staff ID<input required maxlength="80" id="op" value="${esc(operator)}"></label>
   <p>After health history, connect each device on its measurement screen or enter a measured value manually.</p>
   ${ids.map(k=>`<div class="pair"><strong>${NV.test(k).name}</strong><span>${NV.test(k).device}</span></div>`).join('')}
   <p class="meta">This tab only. Restart or closing the tab clears the session. No server upload.</p>${message}
   <button class="primary">Continue →</button></form>`;
  $('main form').onsubmit=e=>{
   e.preventDefault();const op=$('#op').value.trim();
   if(!op)return warn('Enter an operator name or ID.');
   NV.set('operator',op);NV.set('plan',true);go(NV.next());
  };
 }
 function capture(){
  const adapter=window.NexVitalsDevices?.[id];
  const drafts=NV.get('entryDrafts',{}),draft=drafts[id]||{};
  root.innerHTML=title(NV.testLabel(id)+' · Measurements',test.name,identity+' · Operator '+esc(operator))+
  `<div class="split"><section class="card"><p class="eyebrow">${icon('device')} Device</p><h2>${test.device}</h2>
   ${id==='ecg'?'<label>Lead configuration<select id="leads"><option value="">Select leads</option><option value="3">3-lead</option><option value="12">12-lead</option></select></label>':''}
   <p role="status" id="state"></p><progress hidden></progress>${button('cancel','Cancel')}
   <div class="btns">${button('connect','Connect')}${button('start','Start measurement',true)}</div><div id="review"></div></section>
   <form class="card"><p class="eyebrow">${icon('list')} Manual entry</p><h2>Record readings</h2>
   <p>Enter values from the measurement in the units shown.</p>
   ${fields[id].map(f=>`<label>${f.name} ${f.unit?'('+f.unit+')':''} ${f.optional?'· optional':''}<input name="${f.key}" ${f.text?'maxlength="500"':'inputmode="'+(f.integer?'numeric':'decimal')+'" maxlength="12"'} ${f.optional?'':'required'} autocomplete="off"></label>`).join('')}
   <label>Measured at · local time<input name="at" type="datetime-local" required></label>
   <button class="primary">Save manual reading</button></form></div>${message}
   <div class="btns">${button('skip','Skip test')}</div>`;
  const form=$('main form'),leads=$('#leads'),state=$('#state'),progress=$('progress');
  const connected=()=>adapter?.connected===true;
  const stamp=new Date();stamp.setMinutes(stamp.getMinutes()-stamp.getTimezoneOffset());
  form.elements.at.value=stamp.toISOString().slice(0,16);
  for(const el of [...form.querySelectorAll('input'),...(leads?[leads]:[])]){
   const key=el.name||el.id;
   if(draft[key]!=null)el.value=draft[key];
   el.oninput=()=>{draft[key]=el.value;drafts[id]=draft;NV.set('entryDrafts',drafts)};
  }
  let busy=false, saved=false, pending=null, controller;
  function refresh(text){
   state.textContent=text||(!adapter?'Device integration unavailable. Use manual entry.':connected()?'Connected':'Disconnected');
   progress.hidden=!busy;$('#connect').disabled=busy||connected();$('#start').disabled=busy||!connected()||!!pending;
   for(const e of form.elements)e.disabled=busy||!!pending;
   $('#cancel').hidden=!busy;
   if(leads)leads.disabled=busy||!!pending;
   $('#skip').disabled=busy;
  }
  function save(source,values,at){
   if(saved)return;
   if(NV.current()!==id||patient.id!==NV.get('pid')||!operator)return warn('Session changed. Return to the current patient.');
   if(!Number.isFinite(at)||at>Date.now())return warn('Check the measurement time. Future times are invalid.');
   const records=NV.get('records',{});
   records[id]={patient,operator,source,values,device:source==='Device Measured'?test.device:null,at:new Date(at).toISOString(),status:values?'completed':'skipped'};
   try{delete drafts[id];NV.set('entryDrafts',drafts);NV.set('records',records)}
   catch{return warn('Could not save. Check browser storage and retry.')}
   saved=true;go('test-result.html?test='+id);
  }
  form.onsubmit=e=>{
   e.preventDefault();
   try{
    const data=Object.fromEntries(new FormData(form));data.leads=leads?.value;
    save('Manually Entered',validate(id,data),Date.parse(data.at));
   }catch(err){warn(err.message)}
  };
  click('skip',()=>{if(confirm('Skip '+test.name+' without a reading?'))save('Skipped',null,Date.now())});
  async function run(connect){
   if(!adapter)return refresh('No driver available. Check device setup or enter readings manually.');
   if(!connect&&leads&&!leads.value)return warn('Select ECG leads first.');
   busy=true;warn('');refresh(connect?'Connecting…':'Measuring…');
   controller=new AbortController();
   const signal=controller.signal,started=Date.now();
   const timeout=setTimeout(()=>controller.abort(),connect?30000:180000);
   try{
    const options={signal,leads:leads?.value,onProgress:p=>{
     if(busy&&!signal.aborted&&Number.isFinite(p)&&p>=0&&p<=100){progress.max=100;progress.value=p}
    }};
    const data=await Promise.race([connect?adapter.connect(options):adapter.measure(options),
     new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Error()),{once:true}))]);
    if(!connected()||signal.aborted)throw Error();
    if(!connect){
     if(typeof data.measuredAt!=='string'||!/(Z|[+-]\d\d:\d\d)$/.test(data.measuredAt))throw Error();
     const at=Date.parse(data.measuredAt);
     if(!Number.isFinite(at)||at<started||at>Date.now()||leads&&String(data.values.leads)!==leads.value)throw Error();
     pending={values:validate(id,data.values),at};
     $('#review').innerHTML='<p>'+fields[id].filter(f=>pending.values[f.key]!=null).map(f=>esc(f.name+': '+pending.values[f.key]+' '+f.unit)).join('<br>')+'</p>'+button('accept','Save device reading',true)+button('discard','Discard');
     click('accept',()=>{if(connected())save('Device Measured',pending.values,pending.at);else disconnect()});
     click('discard',()=>{pending=null;$('#review').replaceChildren();refresh()});
    }
   }catch{warn(connect?'Connection failed. Check the device and retry.':'Measurement failed or reading invalid. Check the connection and retry.')}
   finally{clearTimeout(timeout);busy=false;progress.removeAttribute('value');refresh()}
  }
  function disconnect(){
   controller?.abort();pending=null;$('#review').replaceChildren();refresh('Device disconnected. Reconnect or use manual entry.');
  }
  click('cancel',()=>controller?.abort());click('connect',()=>run(true));click('start',()=>run(false));refresh();
  adapter?.addEventListener?.('disconnect',disconnect);
  window.addEventListener('pagehide',()=>{controller?.abort();adapter?.disconnect?.()},{once:true});
 }
 switch(pageName){
  case 'tests.html':selection();break;
  case 'device.html':plan();break;
  case 'test-measure.html':capture();break;
  case 'test-result.html':{
   const i=ids.indexOf(id),next=ids[i+1];
   root.innerHTML=title(NV.testLabel(id),NV.result(id).values?'Reading saved':'Test skipped',identity)+result(id)+
    '<div class="btns">'+button('retry','Measure again')+button('next',next?'Next · '+NV.test(next).name:'View summary',true)+'</div>';
   click('next',()=>go(next&&NV.isDone(next)?'test-result.html?test='+next:NV.next()));
   click('retry',()=>{
    if(!confirm('Remove this result and repeat the test?'))return;
    const records=NV.get('records');delete records[id];NV.set('records',records);go(NV.next());
   });break;
  }
  case 'summary.html':
   root.innerHTML=title('07 · Results & report','Checkup summary',identity)+'<div class="tiles results">'+ids.map(result).join('')+'</div><div class="btns">'+button('print','Print / Save PDF',true)+'</div>';
   click('print',()=>window.print());break;
 }
}
