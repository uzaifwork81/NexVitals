// Browser fixtures only. No real people or equipment.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox']});
 const p=await browser.newPage(),errors=[];
 p.setDefaultTimeout(2200);
 p.on('pageerror',e=>{errors.push(e);console.error(e.message)});
 p.on('dialog',d=>d.accept());
 const click=async s=>{await p.click(s);await p.waitForLoadState()};
 const fill=(s,v)=>p.fill(s,String(v));
 const check=async()=>{for(const width of [360,768,1366]){
  await p.setViewportSize({width,height:810});
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width+' '+p.url());
 }};
 try{
 await p.goto('http://127.0.0.1:8388/');
 await click('#start');await fill('#pid','TEST');await fill('#patientName','QA');await fill('#patientAge',30);
 await click('#idForm button[type=submit]');await click('#confirmPatient');await click('#vForm button[type=submit]');await click('#agree');
 await check();assert.equal(await p.locator('[name=healthTest]').count(),14);await click('#selectAll');
 await click('#next');await fill('#op','QA');await click('main form button.primary');
 for(const name of ['sym','med','allergy']){await p.locator('[name='+name+']').last().click();await click('form button.primary')}
 const fixtures={spo2:{spo2:97},ecg:{hr:74,PR:150},bp:{sys:125,dia:75},temp:{temp:36.2},resp:{resp:16},weight:{weight:74.5},height:{height:175}};
 for(const k of ['spo2','ecg','bp','temp','resp','weight','height','bia','glucose','hb','lipid','spirometer','stethoscope','urine']){
 if(k==='bp'){await p.clock.install();await click('#startT');await p.clock.fastForward(301000);await click('#cont')}
 console.log(p.url());assert(p.url().endsWith('test='+k));
 if(fixtures[k]){
 await check();await click('#connect');assert(await p.isDisabled('#start'));
 if(k==='ecg')await p.selectOption('#leads','12');
 if(k==='spo2'){await fill('[name=spo2]',101);await click('form button');assert(await p.textContent('#feedback'))}
 for(const [key,v] of Object.entries(fixtures[k]))await fill('[name='+key+']',v);
 await click('form button');assert((await p.textContent('main')).includes('Manually Entered'));
 }else await click('#skip');
 await click('#next');
 }
 await check();assert.equal(await p.locator('article').count(),14);assert.equal(await p.locator('article dl').count(),7);
 assert.equal(await p.locator('.elevated').count(),1);await p.pdf({path:require('node:path').join(require('node:os').tmpdir(),'nvqa.pdf')});
 await click('#navRestart');assert.equal(await p.evaluate(()=>sessionStorage.getItem('nv2_records')),null);await p.addInitScript(()=>{
  const driver=new EventTarget();
  driver.connected=false;
  driver.connect=async()=>{driver.connected=true};
  driver.measure=async()=>({measuredAt:new Date().toISOString(),values:{leads:3,hr:70}});
  window.NexVitalsDevices={ecg:driver};
 });
 await click('#start');await click('#register');await click('#agree');
 await fill('#first','QA');await fill('#last','Operator');await fill('#dob','01/02/1995');
 await p.selectOption('#gender',{index:1});await click('#regForm button[type=submit]');
 await click('#confirmPatient');await click('#vForm button[type=submit]');
 await click('[value=ecg]');await click('#next');await fill('#op','QA');await click('main form button.primary');
 for(const name of ['sym','med','allergy']){await p.locator('[name='+name+']').last().click();await click('form button.primary')}
 await click('#connect');await p.selectOption('#leads','12');await click('#start');
 assert(await p.textContent('#feedback'));assert.equal(await p.locator('#accept').count(),0);
 await p.selectOption('#leads','3');await click('#start');
 await p.evaluate(()=>{const d=NexVitalsDevices.ecg;d.connected=false;d.dispatchEvent(new Event('disconnect'))});
 assert.equal(await p.locator('#accept').count(),0);
 await click('#connect');await click('#start');await click('#accept');await click('#next');
 assert.equal(await p.locator('article').count(),1);assert((await p.textContent('main')).includes('Device Measured'));
 assert.deepEqual(errors,[]);console.log('PASS manual, skip, BP, print, restart, new registration, ECG adapter contract and disconnect');
 }catch(e){console.log(p.url(),e.message);throw e}finally{await browser.close()}
})();
