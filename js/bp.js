// Adult screening rules supplied in the assignment (AHA chart plus low BP).
// Pure functions: the same classification is reused on all result screens.
const BP = {
 presets:{
  standard:{sys:120,dia:80,pulse:76},
  normal:{sys:116,dia:76,pulse:72},
  elevated:{sys:125,dia:76,pulse:74},
  stage1:{sys:135,dia:85,pulse:78},
  stage2:{sys:150,dia:95,pulse:82},
  crisis:{sys:185,dia:121,pulse:90},
  low:{sys:86,dia:56,pulse:65},
  mixed:{sys:145,dia:55,pulse:78},
  noPulse:{sys:118,dia:78,pulse:null}
 },
 categories:{
  normal:{label:'Normal',colour:'Green',message:'This sample is in the normal adult screening range. Continue routine monitoring.'},
  elevated:{label:'Elevated',colour:'Yellow',message:'This sample is above the normal range. Recheck and discuss repeated elevated readings with a healthcare professional.'},
  stage1:{label:'Stage 1 High BP',colour:'Orange',message:'This sample is in the Stage 1 high BP range. Arrange repeat measurements and discuss them with a healthcare professional.'},
  stage2:{label:'Stage 2 High BP',colour:'Red',message:'This sample is in the Stage 2 high BP range. Contact a healthcare professional promptly for follow-up.'},
  crisis:{label:'Crisis Range',colour:'Dark red',message:'This sample is in the crisis range. If this were a real reading with chest pain, breathing difficulty, weakness, numbness, vision or speech changes, or other concerning symptoms, call local emergency services immediately. Without concerning symptoms, wait at least one minute, recheck and contact a healthcare professional as soon as possible if it remains in this range.'},
  low:{label:'Low BP',colour:'Blue',message:'This sample has a low blood pressure component. Seek professional advice if low readings persist or cause symptoms such as dizziness or fainting; seek urgent care for severe symptoms.'},
  unavailable:{label:'Not classified',colour:'Neutral',message:'This adult screening guide is not appropriate for every patient. Seek an age-appropriate clinical assessment.'}
 },
 positive(value){return Number.isSafeInteger(value)&&value>0},
 valid(r){return !!r&&this.positive(r.sys)&&this.positive(r.dia)&&r.sys>r.dia&&(r.pulse==null||this.positive(r.pulse))},
 // Highest high-BP category first. Low BP outranks a merely elevated systolic
 // value when no stage 1/2/crisis threshold is met. Flag mixed low components.
 classify(sys,dia){
  if(!this.positive(sys)||!this.positive(dia)||sys<=dia)return null;
  const low=sys<90||dia<60;
  let key;
  if(sys>180||dia>120)key='crisis';
  else if(sys>=140||dia>=90)key='stage2';
  else if(sys>=130||dia>=80)key='stage1';
  else if(low)key='low';
  else if(sys>=120)key='elevated';
  else key='normal';
  const mixed=low&&key!=='low';
  const secondary=mixed?'A component is also below the low-BP threshold. Seek qualified review of the mixed reading.':key==='low'&&sys>=120?'The systolic value is also elevated; the low diastolic component needs review.':'';
  return {key,...this.categories[key],secondary};
 },
 forPatient(r,age){
  if(!this.valid(r))return null;
  if(typeof age!=='number'||!Number.isFinite(age)||age<18)return {key:'unavailable',...this.categories.unavailable,secondary:''};
  return this.classify(r.sys,r.dia);
 },
 fromInputs(sys,dia,pulse){
  // Reject blanks, non-integers, negative values and reversed BP numbers.
  const integer=s=>/^\d+$/.test(String(s).trim())?Number(s):NaN;
  const r={sys:integer(sys),dia:integer(dia),pulse:String(pulse).trim()===''?null:integer(pulse)};
  return this.valid(r)?r:null;
 }
};
