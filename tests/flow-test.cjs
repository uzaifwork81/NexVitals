// Dependency-free controller and state tests with a small DOM test double.
// This is not a browser rendering test. Run: node tests/flow-test.cjs
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'), scripts=['bp.js','store.js','app.js','pages.js'].map(x=>fs.readFileSync(path.join(root,'js',x),'utf8'));
const storage={};Object.defineProperties(storage,{getItem:{value:k=>Object.hasOwn(storage,k)?storage[k]:null},setItem:{value:(k,v)=>storage[k]=String(v)},removeItem:{value:k=>delete storage[k]}});
function attrs(s){const data={};for(const m of s.matchAll(/([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))data[m[1]]=(m[2]??m[3]??m[4]??'').replaceAll('&amp;','&');return data}
function el(a={}){
 const element={id:a.id||'',name:a.name||'',type:a.type||'text',readOnly:Object.hasOwn(a,'readonly'),listeners:{},value:a.value||'',checked:Object.hasOwn(a,'checked'),disabled:Object.hasOwn(a,'disabled'),textContent:'',innerHTML:'',className:'',style:{},dataset:{},open:false,hidden:false,attrs:a,classList:{add(){},remove(){}},addEventListener(type,fn){(this.listeners[type]??=[]).push(fn)},fire(type,arg={preventDefault(){}}){this['on'+type]?.(arg);for(const fn of this.listeners[type]||[])fn(arg)},getAttribute(k){return a[k]??null},showModal(){this.open=true},close(){this.open=false}};
 for(const [k,v] of Object.entries(a))if(k.startsWith('data-'))element.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=v;
 return element
}
let ctx,dom,next,clock=0,timers,idSeq=0,current;
function load(url,testFixtures=[]){
 current=url;next=null;timers=new Map();const [file,query='']=url.split('?'),html=fs.readFileSync(path.join(root,file),'utf8'),elements=[];
 for(const m of html.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)){
  const a=attrs(m[2]),e=el(a);e.tag=m[1];elements.push(e);
 }
 // Optional extra checkboxes exist only in this test harness, never in the app.
 if(file==='tests.html')for(const test of testFixtures){const e=el({id:test.id,name:'healthTest',type:'checkbox',value:test.id});e.tag='input';elements.push(e)}
 const ids=Object.fromEntries(elements.filter(e=>e.attrs.id).map(e=>[e.attrs.id,e]));
 const body=elements.find(e=>e.tag==='body');
 const select=(s)=>{
  if(s==='main input, main select, main textarea')return elements.filter(e=>['input','select','textarea'].includes(e.tag));
  if(s[0]==='#'&&!s.includes(' '))return ids[s.slice(1)]?[ids[s.slice(1)]]:[];
  const b=/^(?:input)?\[name="?([^"\]]+)"?\](?::checked)?$/.exec(s);
  if(b)return elements.filter(e=>e.attrs.name===b[1]&&(!s.endsWith(':checked')||e.checked));
  if(s.startsWith('[data-'))return elements.filter(e=>Object.hasOwn(e.attrs,s.slice(1,-1)));
  if(s==='aside[data-menu]'||s==='.page header'||s==='#patients tr')return [];
  return [];
 };
 const doc={body,querySelector:s=>select(s)[0]||null,querySelectorAll:select,getElementById:i=>ids[i]||null,createElement:()=>{const d=el();const b=el();d.querySelector=()=>b;return d}};
 doc.body.append=()=>{};
 class FakeDate extends Date{static now(){return clock}}
 const loc={pathname:'/'+file,search:query?'?'+query:'',replace:u=>next=u};
 Object.defineProperty(loc,'href',{get:()=>current,set:u=>next=u});
 ctx=vm.createContext({document:doc,sessionStorage:storage,location:loc,URLSearchParams,Date:FakeDate,performance:{now:()=>clock},setInterval:fn=>{const i=++idSeq;timers.set(i,fn);return i},clearInterval:i=>timers.delete(i),window:{addEventListener(){},print(){}},console});
 for(let i=0;i<scripts.length;i++){
  vm.runInContext(scripts[i],ctx);
  if(i===1&&testFixtures.length)vm.runInContext('NV.testCatalog.push(...'+JSON.stringify(testFixtures)+')',ctx);
 }
 dom=ids;return next
}
const evalJS=s=>vm.runInContext(s,ctx),get=k=>evalJS('NV.get('+JSON.stringify(k)+')'),set=(k,v)=>evalJS('NV.set('+JSON.stringify(k)+','+JSON.stringify(v)+')');
const click=id=>{assert(dom[id],id);assert(!dom[id].disabled,'disabled '+id);dom[id].fire('click')};
const submit=id=>dom[id].onsubmit({preventDefault(){}});
const fill=(id,v)=>{dom[id].value=v;dom[id].fire('input')};
const check=(id,v=true)=>{dom[id].checked=v;dom[id].fire('change')};
const choose=(name,value)=>evalJS(`(()=>{const xs=document.querySelectorAll(${JSON.stringify('input[name="'+name+'"]')});xs.forEach(x=>x.checked=x.value===${JSON.stringify(value)});xs.find(x=>x.checked)?.fire('change')})()`);
const step=url=>{assert.equal(next,url);assert.equal(load(url),null)};
const advance=ms=>{clock+=ms;for(const fn of [...timers.values()])fn()};
const bpOnly=()=>['height','weight','temp','spo2','body','glucose','hb','lipid','spiro','steth','urine'].forEach(i=>check(i,false));
load('index.html');click('start');step('identify.html');
assert.equal(load('ready.html'),'identify.html');load('identify.html');click('register');step('consent.html');click('decline');step('index.html');
click('start');step('identify.html');click('register');step('consent.html');click('agree');step('register.html');
submit('regForm');assert.match(dom.msg.textContent,/name/);
fill('first','Demo');fill('last','User');fill('mobile','0000000000');fill('dob','31/02/2000');fill('gender','Other');submit('regForm');assert.match(dom.msg.textContent,/date/);
fill('dob','01/01/2000');assert.notEqual(dom.age.value,'');submit('regForm');step('verify.html');
fill('code','111111');submit('vForm');assert.match(dom.msg.textContent,/Incorrect/);
fill('code','123456');submit('vForm');step('tests.html');
bpOnly();check('bp',false);assert.equal(dom.selectionCount.textContent,'0 tests selected');click('next');assert.match(dom.msg.textContent,/Select/);check('bp');assert.equal(dom.selectionCount.textContent,'1 test selected');click('next');step('device.html');assert.equal(evalJS('NV.selectedTests().join()'),'bp');assert(dom.next.disabled);
click('connect');step('connect.html');check('failConnection');click('retry');advance(1800);assert.match(dom.msg.textContent,/did not respond/);assert(dom.done.disabled);step('device-error.html');assert.equal(get('device'),'failed');assert.equal(evalJS('NV.reading()'),null);click('retry');step('connect.html');assert(!dom.failConnection.checked);
click('retry');advance(1800);assert(!dom.done.disabled);click('done');step('device.html');click('next');step('symptoms.html');
submit('symForm');step('medicines.html');choose('med','no');submit('medForm');step('health.html');choose('allergy','no');submit('allergyForm');step('bp-prep.html');
assert.equal(dom.time.textContent,'05:00');assert(dom.cont.disabled);click('startT');advance(299000);assert(dom.cont.disabled);assert.equal(dom.time.textContent,'00:01');advance(1000);assert(!dom.cont.disabled);assert.equal(dom.time.textContent,'00:00');
click('resetT');assert(dom.cont.disabled);assert.equal(dom.time.textContent,'05:00');check('fast');assert.equal(dom.time.textContent,'00:05');click('startT');advance(5000);click('cont');step('ready.html');
assert(dom.start.disabled);check('cuff');assert(dom.start.disabled);check('posture');assert(!dom.start.disabled);check('simulateError');click('start');step('measure.html');advance(4000);step('error.html');assert.equal(get('outcome'),'failed');assert.equal(evalJS('NV.reading()'),null);
click('retry');step('ready.html');check('cuff');check('posture');click('start');step('measure.html');advance(4000);step('completed.html');assert.equal(dom.sys.textContent,120);assert.equal(dom.dia.textContent,80);assert.equal(dom.pulse.textContent,76);
assert.equal(load('results.html'),'completed.html');load('completed.html');click('finishTests');step('results.html');click('generate');step('report-ready.html');load('report.html');assert.match(dom.rows.innerHTML,/120/);assert.match(dom.rows.innerHTML,/76/);
load('login.html');fill('uid','STAFF-01');fill('pwd','demo123');submit('loginForm');step('dashboard.html');assert.equal(dom.reportCount.textContent,1);
click('newCheck');step('identify.html');fill('pid','KIO-7KQ3MP');submit('idForm');step('verify.html');fill('code','123456');submit('vForm');step('consent.html');click('agree');step('tests.html');bpOnly();click('next');step('device.html');
load('skip.html?from=device');choose('why','Device not working');submit('skipForm');step('device.html');click('next');step('symptoms.html');submit('symForm');step('medicines.html');choose('med','no');submit('medForm');step('health.html');choose('allergy','no');submit('allergyForm');step('partial.html');assert.equal(get('outcome'),'skipped');assert.equal(evalJS('NV.reading()'),null);click('generate');step('report-ready.html');load('report.html');assert.equal((dom.rows.innerHTML.match(/<td>—<\/td>/g)||[]).length,3);
// Focused error -> skip case, using valid previous-step fixtures.
const fixture={mode:'existing',pid:'KIO-7KQ3MP',name:'Demo Patient',age:42,verified:true,consent:true,selected:true,device:'connected',symptomsDone:true,medicinesDone:true,historyDone:true,prepDone:true,ready:true,testsFinished:true,staff:true};
Object.entries(fixture).forEach(([k,v])=>set(k,v));set('outcome','failed');load('error.html');load('skip.html?from=measure');choose('why','Patient declined');submit('skipForm');step('partial.html');assert.equal(get('outcome'),'skipped');assert.equal(evalJS('NV.reading()'),null);click('generate');step('report-ready.html');load('report.html');assert.equal((dom.rows.innerHTML.match(/<td>—<\/td>/g)||[]).length,3);
console.log('PASS: registration, returning patient, invalid inputs, consent decline, direct URL guard, BP-only, device failure/retry and skip, 300-second countdown gate and reset, fast demo, ready confirmations, measurement progress, error/retry and skip, sample results/report, demo staff login.');

// Ready -> skip should work before confirming cuff or posture; cancel returns to Ready.
evalJS('NV.reset()');Object.entries(fixture).forEach(([k,v])=>set(k,v));set('ready',false);set('outcome',null);
assert.equal(load('ready.html'),null);assert(dom.start.disabled);
assert.equal(load('skip.html?from=measure&return=ready'),null);click('cancel');step('ready.html');
assert.equal(load('skip.html?from=measure&return=ready'),null);choose('why','Patient declined');submit('skipForm');step('partial.html');
assert.equal(get('outcome'),'skipped');assert.equal(evalJS('NV.next()'),'partial.html');assert.equal(evalJS('NV.reading()'),null);
click('generate');step('report-ready.html');load('report.html');assert.equal((dom.rows.innerHTML.match(/<td>—<\/td>/g)||[]).length,3);
evalJS('NV.reset()');Object.entries(fixture).forEach(([k,v])=>set(k,v));set('prepDone',false);set('ready',false);set('outcome',null);
assert.equal(load('skip.html?from=measure&return=ready'),'bp-prep.html');
console.log('PASS: Ready-page Skip before confirmation, Cancel, partial report, resume and preparation prerequisite.');

// Back/Restart, edited prerequisites and persisted form drafts.
evalJS('NV.restart()');load('index.html');assert(dom.navBack.disabled);click('start');step('identify.html');
fill('pid','KIO-');click('navBack');step('index.html');click('start');step('identify.html');assert.equal(dom.pid.value,'KIO-');
click('register');step('consent.html');click('agree');step('register.html');
fill('first','Fictional');fill('middle','M');fill('last','Patient');fill('mobile','0000000000');fill('aadhaar','000000000000');fill('dob','01/01/2000');fill('gender','Other');
const age=dom.age.value;click('navBack');step('consent.html');click('navBack');step('identify.html');click('register');step('consent.html');click('agree');step('register.html');
for(const [k,v] of Object.entries({first:'Fictional',middle:'M',last:'Patient',mobile:'0000000000',aadhaar:'000000000000',dob:'01/01/2000',gender:'Other',age}))assert.equal(dom[k].value,v,k+' lost');
submit('regForm');step('verify.html');const patientId=get('pid');fill('code','123456');submit('vForm');step('tests.html');
click('navBack');step('verify.html');assert.equal(dom.code.value,'');submit('vForm');step('tests.html');
click('navBack');step('verify.html');click('navBack');step('register.html');assert.equal(dom.first.value,'Fictional');submit('regForm');step('verify.html');assert.equal(get('pid'),patientId);submit('vForm');step('tests.html');
bpOnly();check('bp',false);click('navBack');step('verify.html');submit('vForm');step('tests.html');assert.equal(dom.bp.checked,false);assert.equal(load('device.html'),'tests.html');load('tests.html');check('bp');click('next');step('device.html');
click('connect');step('connect.html');click('retry');advance(1800);click('done');step('device.html');click('next');step('symptoms.html');
fill('other','Example symptom');fill('onset','Example onset');fill('notes','Example notes');submit('symForm');step('medicines.html');
choose('med','yes');submit('medForm');assert.match(dom.msg.textContent,/medicine/);fill('cur','Sample current');fill('prev','Sample previous');fill('notes','Sample medication note');
click('navBack');step('symptoms.html');assert.equal(dom.other.value,'Example symptom');assert.equal(dom.onset.value,'Example onset');assert.equal(dom.notes.value,'Example notes');submit('symForm');step('medicines.html');
assert.equal(dom.cur.value,'Sample current');assert.equal(dom.prev.value,'Sample previous');assert.equal(dom.notes.value,'Sample medication note');assert.equal(get('draft_medicines')['med:yes'],true);
submit('medForm');step('health.html');choose('allergy','yes');fill('details','Sample allergy');fill('reaction','Sample reaction');submit('allergyForm');step('bp-prep.html');
click('navBack');step('health.html');assert.equal(dom.details.value,'Sample allergy');assert.equal(dom.reaction.value,'Sample reaction');click('navBack');step('medicines.html');
fill('cur','Updated sample medicine');assert.equal(load('ready.html'),'medicines.html');load('medicines.html');submit('medForm');step('health.html');assert.equal(dom.details.value,'Sample allergy');submit('allergyForm');step('bp-prep.html');
check('fast');click('startT');advance(5000);click('cont');step('ready.html');check('cuff');click('navBack');step('bp-prep.html');assert.equal(dom.time.textContent,'00:00');assert.equal(dom.cont.disabled,false);click('cont');step('ready.html');assert.equal(dom.cuff.checked,true);assert.equal(dom.posture.checked,false);assert(dom.start.disabled);check('posture');
click('start');step('measure.html');click('navBack');step('ready.html');assert(dom.cuff.checked&&dom.posture.checked);click('start');step('measure.html');advance(4000);step('completed.html');assert.equal(load('results.html'),'completed.html');load('completed.html');click('finishTests');step('results.html');click('generate');step('report-ready.html');click('navBack');step('results.html');click('generate');step('report-ready.html');load('report.html');
click('navRestart');step('index.html');assert.equal(get('mode'),null);assert.equal(get('staff'),null);assert.equal(get('outcome'),null);assert.equal(evalJS('NV.draft("register").first'),undefined);assert.equal(load('report.html'),'identify.html');
console.log('PASS: Back/Restart, registration and health drafts, stable profile ID, no saved verification code, changed-prerequisite guards, completed timer persistence, readiness restoration and Finish-tests gate.');

// Each demo scenario must flow from Ready -> actual captured values -> Completed -> Results -> Report.
const samples=[
 ['normal',116,76,72,'normal','Normal','Green'],
 ['elevated',125,76,74,'elevated','Elevated','Yellow'],
 ['stage1',135,85,78,'stage1','Stage 1 High BP','Orange'],
 ['stage2',150,95,82,'stage2','Stage 2 High BP','Red'],
 ['crisis',185,121,90,'crisis','Crisis Range','Dark red'],
 ['low',86,56,65,'low','Low BP','Blue'],
 ['mixed',145,55,78,'stage2','Stage 2 High BP','Red'],
 ['noPulse',118,78,null,'normal','Normal','Green']
];
for(const [scenario,sys,dia,pulse,key,label,colour] of samples){
 evalJS('NV.reset()');Object.entries(fixture).forEach(([k,v])=>set(k,v));set('ready',false);set('testsFinished',false);set('outcome',null);
 assert.equal(load('ready.html'),null);check('cuff');check('posture');dom.bpScenario.value=scenario;dom.bpScenario.fire('change');
 assert(!dom.start.disabled);click('start');step('measure.html');
 assert.equal(evalJS('NV.reading()'),null);advance(4000);step('completed.html');
 assert.equal(dom.sys.textContent,sys);assert.equal(dom.dia.textContent,dia);
 assert.equal(dom.pulse.textContent,pulse??'Not available');
 assert.equal(dom.bpCategoryCard.dataset.category,key);assert.equal(dom.categoryTitle.textContent,label);assert.equal(dom.resultColour.textContent,colour);
 assert.equal(dom.pulseUnit.hidden,pulse===null);
 if(scenario==='crisis')assert.match(dom.healthMessage.textContent,/emergency services/);
 if(scenario==='mixed')assert.match(dom.mixedWarning.textContent,/below/);
 click('finishTests');step('results.html');
 assert.equal(dom.categoryTitle.textContent,label);assert.equal(dom.sys.textContent,sys);assert.equal(dom.dia.textContent,dia);
 click('generate');step('report-ready.html');load('report.html');
 assert.equal(dom.categoryTitle.textContent,label);
 if(pulse===null)assert.match(dom.rows.innerHTML,/Not available/);
}
// Validate custom demo values and optional pulse, then reject stale result data.
evalJS('NV.reset()');Object.entries(fixture).forEach(([k,v])=>set(k,v));set('outcome',null);set('ready',false);load('ready.html');
check('cuff');check('posture');dom.bpScenario.value='custom';dom.bpScenario.fire('change');assert.equal(dom.customReading.hidden,false);
fill('demoSys','80');fill('demoDia','120');assert(dom.start.disabled);assert.match(dom.demoValidation.textContent,/greater/);
fill('demoSys','180');fill('demoDia','120');fill('demoPulse','');assert(!dom.start.disabled);
click('start');step('measure.html');advance(4000);step('completed.html');assert.equal(dom.categoryTitle.textContent,'Stage 2 High BP');assert.equal(dom.pulse.textContent,'Not available');
evalJS('NV.clear("readingData")');assert.equal(load('completed.html'),'ready.html');
console.log('PASS: all 8 demo category scenarios across Completed, Results and Report; custom values, unavailable pulse, invalid input and no classification without a captured reading.');

// Execute initializers on every HTML page using appropriate session fixtures.
const files=fs.readdirSync(root).filter(f=>f.endsWith('.html'));
function seedPage(file){
 evalJS('NV.reset()');
 if(file.startsWith('test-')||file==='summary.html'){
  Object.entries(fixture).forEach(([k,v])=>set(k,v));set('selectedTests',['spo2']);
  const state={'test-connect.html':{device:'disconnected'},'test-measure.html':{device:'connected'},'test-error.html':{device:'failed',status:'failed'}}[file]||{device:'connected',status:'completed',values:{spo2:98,pulse:76},shown:true};
  set('results',{spo2:state});
  assert.equal(load(file==='summary.html'?file:file+'?test=spo2'),null,file+' unexpectedly redirected');return;
 }Object.entries(fixture).forEach(([k,v])=>set(k,v));if(file==='register.html')set('mode','new');if(file==='device-error.html')set('device','failed');set('outcome',file==='error.html'?'failed':file==='partial.html'?'skipped':file==='measure.html'?null:'completed');set('reportGenerated',true);if(file==='measure.html')set('pendingReading',{sys:120,dia:80,pulse:76});else if(get('outcome')==='completed')set('readingData',{sys:120,dia:80,pulse:76});
 assert.equal(load(file),null,file+' unexpectedly redirected');
}
for(const file of files){
 seedPage(file);assert(dom.navBack&&dom.navRestart,file+' missing controls');
 if(file==='index.html')assert(dom.navBack.disabled);
 else{
  assert(!dom.navBack.disabled);click('navBack');
  assert(next&&next.split('?')[0]!==file,file+' Back did not navigate');
  assert.equal(load(next),null,file+' Back reached a locked page');
  seedPage(file);
 }
 click('navRestart');step('index.html');assert.equal(get('mode'),null);assert.equal(get('staff'),null);
}
console.log('PASS: all '+files.length+' page controllers initialized; valid Back targets and working Restart on every page (Welcome Back disabled).');

// Five tests: select all, individual toggles and only selected tests carried forward.
const profile={mode:'existing',pid:'KIO-7KQ3MP',name:'Demo Patient',age:42,verified:true,consent:true};
const start=()=>{evalJS('NV.reset()');Object.entries(profile).forEach(([k,v])=>set(k,v));assert.equal(load('tests.html'),null)};
const all=['height','weight','temp','spo2','body','glucose','hb','lipid','spiro','steth','urine','bp'];
start();assert(all.every(i=>dom[i].checked)&&dom.selectAll.checked);assert.equal(dom.selectionCount.textContent,'12 tests selected');
check('selectAll',false);assert.equal(dom.selectionCount.textContent,'0 tests selected');click('next');assert.equal(next,null);assert.match(dom.msg.textContent,/Select at least one/);
check('weight');check('bp');assert(dom.selectAll.indeterminate);click('next');step('device.html');assert.equal(evalJS('NV.selectedTests().join()'),'weight,bp');
assert.equal(load('test-connect.html?test=height'),'device.html');assert.equal(load('connect.html'),'device.html');
set('selectedTests',['unknown']);assert.equal(evalJS('NV.selectedTests().length'),0);
console.log('PASS: five tests, Select All, individual selection, zero-selection guard and selected-only routing.');

// Full run: success, connection error, retry, skip, measurement error, BP last, summary.
start();['body','glucose','hb','lipid','spiro','steth','urine'].forEach(i=>check(i,false));click('next');step('device.html');click('connect');step('test-connect.html?test=height');
check('failConnection');click('retry');advance(1800);step('test-error.html?test=height');click('retry');step('test-connect.html?test=height');assert(!dom.failConnection.checked);
click('retry');advance(1800);click('done');step('symptoms.html');
submit('symForm');if(!next){choose('sym','None');}fill('other','x');submit('symForm');step('medicines.html');choose('med','no');submit('medForm');step('health.html');choose('allergy','no');submit('allergyForm');step('test-measure.html?test=height');
fill('value0','900');click('start');assert.match(dom.msg.textContent,/between/);fill('value0','170');click('start');advance(2500);step('test-result.html?test=height');
assert.match(dom.resultValue.textContent,/170 cm/);advance(1);for(let i=0;i<5;i++)advance(1000);step('device.html');
click('connect');step('test-connect.html?test=weight');click('retry');advance(1800);click('done');step('test-measure.html?test=weight');
check('simulateError');click('start');advance(2500);step('test-error.html?test=weight');assert.equal(evalJS('NV.result("weight").values'),undefined);
click('retry');step('test-measure.html?test=weight');assert(!dom.simulateError.checked);click('start');advance(2500);step('test-result.html?test=weight');assert.match(dom.bmiLine.textContent,/22\.5/);click('continue');step('device.html');
load('skip.html?from=device&test=temp');choose('why','Patient declined');submit('skipForm');step('test-result.html?test=temp');assert.equal(dom.resultState.textContent,'Test skipped');assert.match(dom.resultValue.textContent,/No reading/);assert.equal(evalJS('NV.result("temp").values'),undefined);click('continue');step('device.html');
click('connect');step('test-connect.html?test=spo2');click('retry');advance(1800);click('done');step('test-measure.html?test=spo2');click('start');advance(2500);step('test-result.html?test=spo2');click('continue');step('device.html');
assert.equal(load('summary.html'),'device.html');load('device.html');click('connect');step('connect.html');click('retry');advance(1800);assert.equal(get('historyDone'),true);click('done');step('device.html');click('next');step('bp-prep.html');
check('fast');click('startT');advance(5000);click('cont');step('ready.html');check('cuff');check('posture');click('start');step('measure.html');advance(4000);step('completed.html');click('finishTests');step('summary.html');
assert.equal(dom.summaryCount.textContent,'5 selected · 4 completed · 1 skipped');assert.match(dom.summaryRows.innerHTML,/Skipped: Patient declined/);assert.match(dom.summaryRows.innerHTML,/22\.5/);
click('generate');step('report-ready.html');assert.equal(load('report.html'),null);assert.match(dom.rows.innerHTML,/Height/);assert.match(dom.rows.innerHTML,/Systolic/);assert.match(dom.rows.innerHTML,/Skipped/);
// Skipping BP as the last test keeps earlier results and gives no BP numbers.
set('device','disconnected');set('outcome',null);set('readingData',null);set('testsFinished',false);
load('skip.html?from=device');choose('why','Device not working');submit('skipForm');step('summary.html');assert.equal(get('historyDone'),true);assert.equal(evalJS('NV.reading()'),null);assert.equal(evalJS('NV.result("height").status'),'completed');
assert.equal(dom.summaryCount.textContent,'5 selected · 3 completed · 2 skipped');
console.log('PASS: five-test sequence with errors, retry, skip, auto-continue, BMI, BP last, final summary and report.');
