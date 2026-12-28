// Page-specific controllers. The HTML is deliberately separate for easy team editing.
if(!blocked){
const msg=t=>{const el=$('#msg');if(el)el.textContent=t};
const on=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=fn};
const submit=(id,fn)=>{document.getElementById(id).onsubmit=e=>{e.preventDefault();fn()}};
const val=id=>document.getElementById(id).value.trim();
const checked=name=>$('input[name="'+name+'"]:checked');
const clearCheck=()=>{NV.reset();go('identify.html')};
const page=document.body.dataset.page;
switch(page){
 case 'index':
  $('#welcomeBrand').innerHTML=brand();on('start',()=>go('identify.html'));break;
 case 'identify':
  if(!Object.hasOwn(oldDraft,'pid'))$('#pid').value=NV.get('mode')==='existing'?NV.get('pid',''):'';
  on('register',()=>{if(NV.get('mode')!=='new'){const draft=NV.draft('identify');NV.reset();NV.saveDraft('identify',draft);NV.set('mode','new')}go('consent.html')});
  submit('idForm',()=>{
   const pid=val('pid'),name=val('patientName'),age=val('patientAge');
   if(!pid||!name||!/^\d{1,3}$/.test(age)||+age>130)return msg('Enter the patient ID, name and age in completed years.');
   if(pid!==NV.get('pid')||name!==NV.get('name')||+age!==NV.get('age')||NV.get('mode')!=='existing')NV.reset();
   NV.saveDraft('identify',{pid,patientName:name,patientAge:age});NV.set('mode','existing');NV.set('pid',pid);NV.set('name',name);NV.set('age',+age);go('verify.html');
  });break;
 case 'verify':
  $('#vpid').value=NV.get('pid','');
  $('#confirmName').textContent=NV.get('name')+' · '+NV.get('age')+' years';
  submit('vForm',()=>{
   if(!$('#confirmPatient').checked)return msg('Confirm the patient against the source record.');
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
   if(val('mobile')&&!/^\d{10}$/.test(val('mobile')))return msg('Enter a 10-digit mobile number.');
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
   if(checked('med').value==='yes'&&!val('cur'))return msg('Enter current medicine details.');
   if(!NV.get('medicinesDone')){NV.clear('historyDone');NV.resetMeasurement()}NV.set('medicinesDone',true);go('health.html');
  });break;
 case 'health':
  submit('allergyForm',()=>{
   if(!checked('allergy'))return msg('Choose Yes, No or Not sure.');
   if(checked('allergy').value==='yes'&&!val('details'))return msg('Enter allergy details.');
   if(!NV.get('historyDone'))NV.resetMeasurement();NV.set('historyDone',true);
   go(NV.next());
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
   stop();total=300;remaining=total;finished=false;NV.resetMeasurement();
   $('#durationLabel').textContent='Five minutes of quiet rest';
   $('#tmsg').textContent='Start the countdown when ready.';$('#tmsg').className='';
   $('#startT').disabled=false;$('#cont').disabled=true;draw();
  }
  function tick(){
   remaining=Math.max(0,(end-Date.now())/1000);draw();
   if(remaining===0){
    stop();finished=true;NV.set('prepDone',true);$('#tmsg').textContent='Rest countdown complete. You can continue.';$('#tmsg').className='prep-done';$('#cont').disabled=false;
   }
  }
  on('startT',()=>{
   if(timer!==null||finished)return;
   end=Date.now()+total*1000;$('#startT').disabled=true;
   $('#tmsg').textContent='Countdown in progress…';timer=setInterval(tick,200);tick();
  });
  on('resetT',reset);
  on('cont',()=>{if(finished&&NV.get('prepDone'))go(NV.next())});
  window.addEventListener('pagehide',stop);
  total=300;finished=!!NV.get('prepDone');remaining=finished?0:total;
  $('#durationLabel').textContent='Five minutes of quiet rest';
  $('#tmsg').textContent=finished?'Rest countdown complete. You can continue.':'Start the countdown when ready.';
  $('#tmsg').className=finished?'prep-done':'';
  $('#startT').disabled=finished;$('#cont').disabled=!finished;draw();break;
 }
 case 'login':
  submit('loginForm',()=>{if(val('uid')!=='STAFF-01'||val('pwd')!=='demo123')return msg('Use the listed demonstration ID and password.');NV.set('staff',true);go('dashboard.html')});break;
 case 'dashboard':case 'patients':case 'history':case 'reports':case 'devices':{
  on('newCheck',clearCheck);on('logout',()=>{NV.clear('staff');NV.reset();go('login.html')});
  const pid=NV.get('pid'),name=NV.get('name',''),hasCheck=NV.allDone(),hasReport=hasCheck;
  const row=arr=>'<tr>'+arr.map(x=>'<td>'+x+'</td>').join('')+'</tr>';
  const empty=n=>'<tr><td colspan="'+n+'">No demonstration records yet.</td></tr>';
  const link=hasCheck?'<a href="summary.html">Open summary</a>':'<a href="'+NV.next()+'">Continue</a>';
  if(page==='dashboard'){
   $('#patientCount').textContent=pid?1:0;$('#checkCount').textContent=hasCheck?1:0;$('#reportCount').textContent=hasReport?1:0;
   $('#patients').innerHTML=pid?row([NV.esc(pid),NV.esc(name),NV.esc(NV.overall()),link]):empty(4);
   const filter=()=>{$$('#patients tr').forEach(r=>{if(r.cells.length===4)r.hidden=!(r.cells[0].textContent+' '+r.cells[1].textContent).toLowerCase().includes(val('q').toLowerCase())||!r.cells[2].textContent.toLowerCase().includes(val('f').toLowerCase())})};
   $('#q').oninput=$('#f').oninput=filter;
  }else if(page==='patients')$('#records').innerHTML=pid?row([NV.esc(pid),NV.esc(name),NV.esc(NV.get('age','—')),link]):empty(4);
  else if(page==='history')$('#records').innerHTML=hasCheck?row(['Current session',NV.esc(name),NV.esc(NV.overall()),link]):empty(4);
  else if(page==='reports')$('#records').innerHTML=hasReport?row(['Current session',NV.esc(name),link]):empty(3);
  else $('#staffDevice').textContent=NV.selectedTestDetails().map(t=>t.device).join(', ')||'No tests selected';
  break;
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
