// npm install --no-save playwright; npx playwright install chromium
// CHROMIUM_PATH=/usr/bin/chromium node tests/browser-test.cjs
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'), screens=path.resolve(root,'../screenshots');
const palette={'--navy':'#081d36','--secondary':'#0e2a51','--cyan':'#09b8d6','--blue':'#287fef','--turquoise':'#4bd9d0','--text':'#ffffff','--muted':'#a8bdd2','--border':'#244563','--card':'#123052'};
const mime={'.png':'image/png','.html':'text/html','.css':'text/css','.js':'text/javascript','.ttf':'font/ttf'};
const server=http.createServer((req,res)=>{let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(file===root)file=path.join(root,'index.html');if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);return res.end('Not found')}res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res)});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}: {})});
 try{
 fs.mkdirSync(screens,{recursive:true});
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const go=async f=>{await page.goto(base+f);await page.waitForLoadState('domcontentloaded')};
 const click=async q=>page.locator(q).click();
 const at=async f=>page.waitForURL('**/'+f);
 const submit=async form=>click(form+' button[type=submit]');
 const get=async k=>page.evaluate(k=>NV.get(k),k);
 await go('index.html');await click('#start');await at('identify.html');
 // Sidebar and direct URL cannot bypass prerequisites.
 await click('nav a[href="results.html"]');assert(await page.locator('dialog').isVisible());await click('dialog button');
 await go('ready.html');await at('identify.html');assert(await page.locator('dialog').isVisible());await click('dialog button');
 await click('#register');await at('consent.html');await click('#decline');await at('index.html');
 await click('#start');await click('#register');await click('#agree');await at('register.html');
 await submit('#regForm');assert((await page.locator('#msg').innerText()).includes('name'));
 await page.fill('#first','Sample');await page.fill('#last','Patient');await page.fill('#mobile','0000000000');await page.fill('#dob','31/02/2000');await page.selectOption('#gender','Prefer not to say');await submit('#regForm');assert((await page.locator('#msg').innerText()).includes('date'));
 await page.fill('#dob','01/01/2000');assert.notEqual(await page.inputValue('#age'),'');
 await click('#navBack');await at('consent.html');await click('#agree');await at('register.html');
 assert.equal(await page.inputValue('#first'),'Sample');assert.equal(await page.inputValue('#dob'),'01/01/2000');
 await submit('#regForm');await at('verify.html');
 await page.fill('#code','111111');await submit('#vForm');assert((await page.locator('#msg').innerText()).includes('Incorrect'));
 await page.fill('#code','123456');await submit('#vForm');await at('tests.html');
 assert.equal(await page.locator('input[name=healthTest]').count(),12);
 const bpOnly=async()=>{for(const id of ['height','weight','temp','spo2','body','glucose','hb','lipid','spiro','steth','urine'])await page.uncheck('#'+id)};
 assert(await page.locator('#selectAll').isChecked());
 await page.uncheck('#selectAll');assert(!(await page.locator('#bp').isChecked()));
 assert.equal(await page.locator('#selectionCount').innerText(),'0 tests selected');
 await click('#next');assert((await page.locator('#msg').innerText()).includes('Select'));
 await page.reload();assert(!(await page.locator('#selectAll').isChecked()));
 await page.check('#selectAll');assert(await page.locator('#bp').isChecked());
 await bpOnly();await page.uncheck('#bp');assert(!(await page.locator('#selectAll').isChecked()));
 await page.check('#bp');assert(!(await page.locator('#selectAll').isChecked()));
 await click('#next');await at('device.html');assert(await page.locator('#next').isDisabled());
 assert.match(await page.locator('#selectedDeviceSummary').innerText(),/Blood Pressure/);
 assert.equal(await page.locator('#selectedDeviceName').innerText(),'BP monitor');
 await click('#connect');await at('connect.html');await page.check('#failConnection');await click('#retry');await at('device-error.html');assert.equal(await page.evaluate(()=>NV.reading()),null);await click('#retry');await at('connect.html');assert(!(await page.locator('#failConnection').isChecked()));
 await click('#retry');await page.waitForFunction(()=>!document.querySelector('#done').disabled);await click('#done');await at('device.html');await click('#next');
 await at('symptoms.html');await submit('#symForm');await at('medicines.html');await page.check('[name=med][value=no]');await submit('#medForm');await at('health.html');await page.check('[name=allergy][value=no]');await submit('#allergyForm');await at('bp-prep.html');
 assert.equal(await page.locator('#time').innerText(),'05:00');assert(await page.locator('#cont').isDisabled());
 // Playwright clock verifies full 300 seconds without waiting five minutes.
 await page.clock.install();await click('#startT');await page.clock.fastForward(299000);assert(await page.locator('#cont').isDisabled());await page.clock.fastForward(1000);assert(await page.locator('#cont').isEnabled());assert.equal(await page.locator('#time').innerText(),'00:00');
 await click('#resetT');assert(await page.locator('#cont').isDisabled());assert.equal(await page.locator('#time').innerText(),'05:00');await page.check('#fast');await click('#startT');await page.clock.fastForward(5000);assert(await page.locator('#cont').isEnabled());await click('#cont');await at('ready.html');
 await page.check('#cuff');await click('#navBack');await at('bp-prep.html');assert.equal(await page.locator('#time').innerText(),'00:00');
 await click('#cont');await at('ready.html');assert(await page.locator('#cuff').isChecked());
 assert(await page.locator('#start').isDisabled());await page.check('#cuff');assert(await page.locator('#start').isDisabled());await page.check('#posture');await page.check('#simulateError');await click('#start');await at('measure.html');await page.clock.fastForward(4000);await at('error.html');assert.equal(await get('outcome'),'failed');assert.equal(await page.evaluate(()=>NV.reading()),null);
 await click('#retry');await at('ready.html');await page.check('#cuff');await page.check('#posture');await click('#start');await at('measure.html');await page.clock.fastForward(4000);await at('completed.html');assert.equal(await page.locator('#sys').innerText(),'120');assert.equal(await page.locator('#dia').innerText(),'80');assert.equal(await page.locator('#pulse').innerText(),'76');assert.equal(await page.locator('#categoryTitle').innerText(),'Stage 1 High BP');
 await click('#finishTests');await at('results.html');assert.equal(await page.locator('#bpCategoryCard').getAttribute('data-category'),'stage1');assert.equal(await page.locator('#resultColour').innerText(),'Orange');await click('#generate');await at('report-ready.html');await click('button[data-go="report.html"]');await at('report.html');assert((await page.locator('#rows').innerText()).includes('Sample captured'));
 await go('login.html');await page.fill('#uid','STAFF-01');await page.fill('#pwd','demo123');await submit('#loginForm');await at('dashboard.html');assert.equal(await page.locator('#reportCount').innerText(),'1');
 await click('#newCheck');await at('identify.html');
 await page.fill('#pid','KIO-7KQ3MP');await submit('#idForm');await at('verify.html');await page.fill('#code','123456');await submit('#vForm');await at('consent.html');await click('#agree');await at('tests.html');await bpOnly();await click('#next');await at('device.html');
 // Device skip: no invented BP results or false connection.
 await click('button[data-go="skip.html?from=device"]');await at('skip.html?from=device');await page.check('[name=why][value="Device not working"]');await submit('#skipForm');await at('device.html');await click('#next');await submit('#symForm');await page.check('[name=med][value=no]');await submit('#medForm');await page.check('[name=allergy][value=no]');await submit('#allergyForm');await at('partial.html');assert.equal(await get('outcome'),'skipped');assert.equal(await page.evaluate(()=>NV.reading()),null);await click('#generate');await click('button[data-go="report.html"]');await at('report.html');assert.equal(await page.locator('#rows td:nth-child(2)').allTextContents().then(x=>x.join('')),'———');
 // Seed prior valid steps for a focused measurement skip test.
 const defaults={mode:'existing',pid:'KIO-7KQ3MP',name:'Demo Patient',age:42,verified:true,consent:true,selected:true,device:'connected',symptomsDone:true,medicinesDone:true,historyDone:true,prepDone:true,ready:true,testsFinished:true,staff:true};
 await page.evaluate(s=>{NV.reset();Object.entries(s).forEach(([k,v])=>NV.set(k,v));NV.set('outcome','failed')},defaults);
 await go('error.html');await click('button[data-go="skip.html?from=measure"]');await page.check('[name=why][value="Patient declined"]');await submit('#skipForm');await at('partial.html');assert.equal(await page.evaluate(()=>NV.reading()),null);await click('#generate');await click('button[data-go="report.html"]');await at('report.html');assert.deepEqual(await page.locator('#rows td:nth-child(2)').allTextContents(),['—','—','—']);
 for(const [scenario,category,colour] of [['normal','Normal','Green'],['elevated','Elevated','Yellow'],['stage1','Stage 1 High BP','Orange'],['stage2','Stage 2 High BP','Red'],['crisis','Crisis Range','Dark red'],['low','Low BP','Blue'],['mixed','Stage 2 High BP','Red'],['noPulse','Normal','Green']]){
  await page.evaluate(s=>{NV.reset();Object.entries(s).forEach(([k,v])=>NV.set(k,v));NV.clear('ready','outcome','testsFinished')},defaults);
  await go('ready.html');await page.check('#cuff');await page.check('#posture');await page.selectOption('#bpScenario',scenario);await click('#start');await at('measure.html');await page.clock.fastForward(4000);await at('completed.html');
  assert.equal(await page.locator('#categoryTitle').innerText(),category);assert.equal(await page.locator('#resultColour').innerText(),colour);
  if(scenario==='crisis')assert((await page.locator('#healthMessage').innerText()).includes('emergency services'));
  if(scenario==='noPulse')assert.equal(await page.locator('#pulse').innerText(),'Not available');
  await click('#finishTests');await at('results.html');assert.equal(await page.locator('#categoryTitle').innerText(),category);
  await click('#generate');await at('report-ready.html');await click('button[data-go="report.html"]');await at('report.html');assert.equal(await page.locator('#categoryTitle').innerText(),category);
 }
 await click('#navRestart');await at('index.html');assert(await page.locator('#navBack').isDisabled());
 assert.equal(await page.evaluate(()=>NV.get('mode')),null);assert.equal(await page.evaluate(()=>NV.get('staff')),null);
 assert.equal(await page.evaluate(()=>Object.keys(NV.draft('register')).length),0);
 // All five tests in a real browser, ending in the summary and report.

 await page.evaluate(()=>{NV.reset();for(const [k,v] of Object.entries({mode:'existing',verified:true,consent:true,age:42,name:'Demo Patient',pid:'KIO-7KQ3MP'}))NV.set(k,v)});
 await go('tests.html');for(const id of ['body','glucose','hb','lipid','spiro','steth','urine'])await page.uncheck('#'+id);await click('#next');await at('device.html');
 for(const id of ['height','weight','temp','spo2']){
  await click('#connect');await at('test-connect.html?test='+id);await click('#retry');await page.waitForFunction(()=>!document.querySelector('#done').disabled);await click('#done');
  if(id==='height'){await at('symptoms.html');await page.fill('#other','None');await submit('#symForm');await page.check('[name=med][value=no]');await submit('#medForm');await page.check('[name=allergy][value=no]');await submit('#allergyForm')}
  await at('test-measure.html?test='+id);await click('#start');await page.clock.fastForward(3000);await at('test-result.html?test='+id);
  // Auto-continue without any click.
  for(let i=0;i<6&&page.url().includes('test-result');i++)await page.clock.runFor(1000);
  await at('device.html');
 }
 await click('#connect');await at('connect.html');await click('#retry');await page.clock.fastForward(2000);await click('#done');await at('device.html');await click('#next');await at('bp-prep.html');
 await page.check('#fast');await click('#startT');await page.clock.fastForward(5000);await click('#cont');await page.check('#cuff');await page.check('#posture');await click('#start');await page.clock.fastForward(4000);await at('completed.html');await click('#finishTests');await at('summary.html');
 assert.equal(await page.locator('#summaryCount').innerText(),'5 selected · 5 completed · 0 skipped');await page.screenshot({path:path.join(screens,'flow-summary.png'),fullPage:true});
 await click('#generate');await click('button[data-go="report.html"]');await at('report.html');await page.pdf({path:path.join(screens,'five-test-report.pdf'),preferCSSPageSize:true,printBackground:true});
 assert.deepEqual(errors,[]);console.log('PASS: new and returning patient flows; consent; input validation; BP-only; connection failure/retry/skip; 300s timer gating/reset; setup confirmation; measurement failure/retry/success/skip; sample-only reports; staff login.');await page.close();

 // Check the actual layout of every HTML page at six viewport sizes.
 const files=fs.readdirSync(root).filter(x=>x.endsWith('.html'));
 const sizes=[[320,700],[390,844],[768,1024],[1024,600],[1366,768],[1920,1080]];
 fs.mkdirSync(screens,{recursive:true});
 for(const [width,height] of sizes){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});const problems=[];p.on('pageerror',e=>problems.push(e.message));
  await p.goto(base+'index.html');
  for(const file of files){
   // Build an appropriate fixture for the page. Clear before each page to prevent stale state.
   await p.evaluate(({s,file})=>{NV.reset();Object.entries(s).forEach(([k,v])=>NV.set(k,v));if(file==='register.html'){NV.set('mode','new')}if(file==='device-error.html')NV.set('device','failed');if(file.startsWith('test-')||file==='summary.html'){NV.set('selectedTests',['spo2']);NV.set('results',{spo2:{'test-connect.html':{device:'disconnected'},'test-measure.html':{device:'connected'},'test-error.html':{device:'failed',status:'failed'}}[file]||{device:'connected',status:'completed',values:{spo2:98,pulse:76},shown:true}})}if(file==='error.html')NV.set('outcome','failed');else if(file==='partial.html'){NV.set('outcome','skipped');NV.set('skipReason','Patient declined')}else if(file==='measure.html'){NV.clear('outcome');NV.set('pendingReading',BP.presets.standard)}else{NV.set('outcome','completed');NV.set('readingData',BP.presets.standard)}NV.set('reportGenerated',true)}, {s:defaults,file});
   await p.goto(base+file+(file.startsWith('test-')?'?test=spo2':''));await p.evaluate(()=>document.fonts.ready);
   assert.equal(new URL(p.url()).pathname,'/'+file,width+' wrong page '+file);
   const check=await p.evaluate(palette=>{
    const rootStyle=getComputedStyle(document.documentElement),bodyStyle=getComputedStyle(document.body),panel=document.querySelector('.card'),primary=document.querySelector('.primary'),pcs=panel&&getComputedStyle(panel),bcs=primary&&getComputedStyle(primary);
    return {
     palette:Object.entries(palette).every(([k,v])=>rootStyle.getPropertyValue(k).trim()===v),
     font:bodyStyle.fontFamily.includes('Inter')&&document.fonts.check('16px Inter'),
     overflow:document.documentElement.scrollWidth<=innerWidth+1,
     glass:!!pcs&&pcs.backdropFilter.includes('blur')&&parseFloat(pcs.borderRadius)>=16,
     border:!!pcs&&pcs.borderColor==='rgb(36, 69, 99)',
     controls:!!document.querySelector('#navBack')&&!!document.querySelector('#navRestart'),
     gradient:!bcs||bcs.backgroundImage.includes('rgb(9, 184, 214)')&&bcs.backgroundImage.includes('rgb(40, 127, 239)'),
     heading:document.querySelector('h1')?.getClientRects().length>0,
     icons:!document.querySelector('aside')||document.querySelectorAll('nav .icon').length===7
    }
   },palette);
   for(const [k,v] of Object.entries(check))assert.ok(v,width+' '+file+' '+k);
   if(width===1366||width===390)await p.screenshot({path:path.join(screens,width+'-'+file.replace('.html','.png')),fullPage:true});
  }
  assert.deepEqual(problems,[]);console.log('PASS: '+files.length+' pages, '+width+'×'+height+' – palette, loaded font, glass, gradient, navigation icons, no document horizontal overflow');await p.close();
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
