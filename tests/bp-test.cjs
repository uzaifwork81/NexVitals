// No dependencies: test adult BP rule boundaries and valid/invalid simulated input.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/bp.js'),'utf8'),ctx);
const bp=vm.runInContext('BP',ctx);
const cases=[
 [90,60,'normal'],[119,79,'normal'],[120,79,'elevated'],[129,79,'elevated'],
 [120,80,'stage1'],[130,79,'stage1'],[139,89,'stage1'],[119,80,'stage1'],[130,89,'stage1'],
 [140,79,'stage2'],[139,90,'stage2'],[119,90,'stage2'],[180,120,'stage2'],
 [181,120,'crisis'],[180,121,'crisis'],[150,121,'crisis'],[181,79,'crisis'],
 [89,60,'low'],[90,59,'low'],[89,59,'low'],[119,59,'low'],[125,55,'low'],
 [130,55,'stage1'],[145,55,'stage2'],[181,55,'crisis']
];
for(const [sys,dia,key] of cases)assert.equal(bp.classify(sys,dia)?.key,key,sys+'/'+dia);
for(const [preset,expected] of Object.entries({standard:'stage1',normal:'normal',elevated:'elevated',stage1:'stage1',stage2:'stage2',crisis:'crisis',low:'low',mixed:'stage2',noPulse:'normal'})){
 const r=bp.presets[preset];assert(bp.valid(r));assert.equal(bp.classify(r.sys,r.dia).key,expected)
}
for(const [s,d,p] of [['','80','76'],['120','','76'],['80','120','76'],['120','120','76'],['-1','80','76'],['120','80','0'],['120.2','80','76'],['120','80','bad'],['120','80','76.5']])assert.equal(bp.fromInputs(s,d,p),null);
assert.equal(bp.fromInputs('120','80','').pulse,null);
assert.equal(bp.fromInputs('125','79','70').sys,125);
assert.equal(bp.classify(0,0),null);
assert(bp.classify(145,55).secondary.includes('below'));
assert(bp.classify(125,55).secondary.includes('elevated'));
assert(bp.categories.crisis.message.includes('emergency services'));
assert.equal(bp.forPatient(bp.presets.standard,17).key,'unavailable');
assert.equal(bp.forPatient(bp.presets.standard,null).key,'unavailable');
assert.equal(bp.forPatient(bp.presets.standard,18).key,'stage1');
console.log('PASS: '+cases.length+' threshold and precedence cases; every sample scenario; invalid input, optional pulse, mixed indicators, crisis warning and adult applicability.');
