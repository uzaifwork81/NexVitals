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
 const defaults={mode:'existing',pid:'KIO-7KQ3MP',name:'Demo Patient',age:42,verified:true,consent:true,selected:true,device:'connected',symptomsDone:true,medicinesDone:true,historyDone:true,prepDone:true,ready:true,testsFinished:true,staff:true};
 const files=fs.readdirSync(root).filter(x=>x.endsWith('.html'));
 fs.mkdirSync(screens,{recursive:true});
 const p=await browser.newPage({hasTouch:true,reducedMotion:'reduce'});
 await p.goto(base+'index.html');
 await p.tap('#nvZoomIn');
 assert.equal(await p.innerText('#nvZoomLabel'),'105%');
 await p.tap('#nvZoomOut');
 const issues=[];
 for(const [width,height,zoom] of [[320,568,1.3],[667,375,1.3],[768,1024,1.3],[1024,600,1.3],[1366,768,0.8],[390,844,1]]){
  await p.setViewportSize({width,height});
  await p.evaluate(z=>localStorage.setItem('nv_ui_zoom',z),zoom);
  for(const file of files){
   await p.evaluate(({s,file})=>{NV.reset();Object.entries(s).forEach(([k,v])=>NV.set(k,v));if(file==='register.html'){NV.set('mode','new')}if(file==='device-error.html')NV.set('device','failed');if(file.startsWith('test-')||file==='summary.html'){NV.set('selectedTests',['spo2']);NV.set('results',{spo2:{'test-connect.html':{device:'disconnected'},'test-measure.html':{device:'connected'},'test-error.html':{device:'failed',status:'failed'}}[file]||{device:'connected',status:'completed',values:{spo2:98,pulse:76},shown:true}})}if(file==='error.html')NV.set('outcome','failed');else if(file==='partial.html'){NV.set('outcome','skipped');NV.set('skipReason','Patient declined')}else if(file==='measure.html'){NV.clear('outcome');NV.set('pendingReading',BP.presets.standard)}else{NV.set('outcome','completed');NV.set('readingData',BP.presets.standard)}NV.set('reportGenerated',true)}, {s:defaults,file});
   await p.goto(base+file+(file.startsWith('test-')?'?test=spo2':''));await p.evaluate(()=>document.fonts.ready);
   assert.equal(new URL(p.url()).pathname,'/'+file);
   if(file==='report.html'){
    if(width<=900){
     await p.tap('#menuToggle');
     assert(await p.isVisible('#workflowMenu'));
     await p.tap('#menuToggle');
     assert(!await p.isVisible('#workflowMenu'));
    }
    await p.evaluate(()=>window.print=()=>window.printed=true);
    await p.tap('#print',{timeout:3000});
    await p.waitForFunction(()=>window.printed);
   }
   const bad=await p.evaluate(()=>[...document.querySelectorAll('body,body *')].filter(e=>
    e.clientWidth && e.scrollWidth>e.clientWidth+2 && !e.matches('nav,input,select,textarea,thead,thead *') && e.namespaceURI.includes('xhtml')
   ).map(e=>[e.tagName,e.className,e.scrollWidth-e.clientWidth]));
   if(bad.length)issues.push([width,file,bad]);
   if(file==='report.html'&&width===320){
    for(const key of ['standard','normal','low','elevated','stage2','mixed','noPulse','skipped','crisis']){
     await p.evaluate(k=>{
      NV.set('outcome',k==='skipped'?'skipped':'completed');
      NV.set('readingData',BP.presets[k]||null);
      if(k==='skipped')NV.set('skipReason','Patient declined');
      if(k==='crisis')NV.set('name','Sample Patient With A Long Name For Testing Layout And Wrapping');
     },key);
     await p.reload();await p.waitForSelector('#rows');
     await p.locator('.body-visual img').evaluate(img=>img.decode());
     await p.pdf({path:path.join(screens,key+'.pdf'),preferCSSPageSize:true,printBackground:true});
    }
   }
  }
  console.log(width,zoom,JSON.stringify(issues.filter(a=>a[0]===width)));
 }
 assert.equal(issues.length,0);
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
