import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateBaseReferences,verifyBaseCohort} from '../dist/weapon-base-reference.js';
const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const cohort=read('../data/weapon-base-cohort.json');
const evidence=read('../evidence/phase7.3.7/base-evidence.json');
const report=read('../test-fixtures/phase7.3.7/base-reference.json');
const get=(rows,id)=>rows.find(r=>r.equipmentId==='weapon:'+id);
const evaluate=(change)=>{const e=structuredClone(evidence);change?.(e);return evaluateBaseReferences(e,cohort);};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
test('actual native 27-type cohort produces reproducible numerical reference coverage without grades',()=>{
 const output=evaluate();const {originalCohort,...expected}=report;
 assert.deepEqual(output,expected);
 assert.deepEqual(originalCohort,{weaponRecords:61,distinctTypes:27,installedModsResolved:0});
 assert.deepEqual(output.coverage.identities,{types:27,originalRowsWithReference:61});
 assert.deepEqual(output.coverage.templateTraces,{types:27,originalRowsWithReference:61});
 assert.deepEqual(output.coverage.exactLinkedCurves,{types:23,originalRowsWithReference:53});
 assert.deepEqual(output.coverage.unchangedCurveInputs,{types:22,originalRowsWithReference:52});
 assert.deepEqual(output.coverage.primaryBallisticReference,{types:6,originalRowsWithReference:11});
 assert.equal(output.coverage.reviewedReferenceGrades,0);assert.equal(output.coverage.definitiveOwnedGrades,0);assert.equal(output.coverage.provisionalOwnedGrades,0);
 assert.ok(output.references.every(r=>r.grade===null));assert.equal(output.productionEligible,false);
});
test('exact channel values and no duplication of DNAM, pellets or launch damage',()=>{
 const {references:r}=evaluate();const plasma=get(r,'plasma-gun'),gatling=get(r,'gatling-plasma'),shotgun=get(r,'double-barrel-shotgun');
 assert.deepEqual(plasma.channels.map(c=>[c.channel,c.point]),[['CVT0',42],['DAMA',42]]);assert.equal(plasma.linkedCurvePointSum,84);assert.equal(plasma.nominalDamagePerAttack,null);
 assert.deepEqual(gatling.channels.map(c=>c.point),[28,28]);assert.equal(gatling.linkedCurvePointSum,56);assert.equal(gatling.nominalDamagePerAttack,null);
 assert.equal(shotgun.linkedCurvePointSum,265);assert.equal(shotgun.directNativeFields.projectiles,8);assert.equal(shotgun.nominalDamagePerAttack,null);
 for(const id of ['auto-grenade-launcher','missile-launcher','bunker-buster','broadsider']){assert.equal(get(r,id).linkedCurvePointSum,null);assert.equal(get(r,id).nominalDamagePerAttack,null);}
});
test('direct native capacity and AP operations remain unrounded; special ammo units not attacks',()=>{
 const {references:r}=evaluate();const gauss=get(r,'gauss-rifle');assert.equal(gauss.directNativeFields.capacityUnits,15);assert.equal(gauss.directNativeFields.ammoUnitsPerAttack,3);near(gauss.directNativeFields.unroundedAPField,36);assert.equal(gauss.nominalDamagePerMagazine,null);
 near(get(r,'ultracite-gatling-laser').directNativeFields.unroundedAPField,14.4);near(get(r,'10mm-submachine-gun').directNativeFields.unroundedAPField,12.6);assert.equal(get(r,'drill').directNativeFields.capacityUnits,null);
});
test('six ordinary ballistic primary reference calculations and prior pistol model match independent arithmetic',()=>{
 const {references:r}=evaluate();const expected=[['light-machine-gun',47,100,10],['hunting-rifle',285,5,28],['lever-action-rifle',182,6,26],['10mm-pistol',77,12,15],['10mm-submachine-gun',59,30,12.6],['44-pistol',161,6,18]];
 for(const [id,damage,capacity,ap] of expected){const m=get(r,id).primaryBallisticReference;assert.equal(m.nominalPrimaryDamage,damage);assert.equal(m.nominalPrimaryDamagePerCapacity,damage*capacity);near(m.nominalPrimaryDamagePerAP,damage/ap);}
 const ten=get(r,'10mm-pistol');near(ten.theoreticalCycleDamagePerSecond,77*12/(12*ten.raw.attackDelaySeconds+ten.raw.reloadAnimationSeconds));assert.equal(get(r,'44-pistol').theoreticalCycleDamagePerSecond,null);assert.equal(r.filter(x=>x.theoreticalCycleDamagePerSecond!==null).length,1);
});
test('exact named native templates do not inherit family performance or resolve random alternatives',()=>{
 const {references:r}=evaluate();const rise=get(r,'all-rise'),buster=get(r,'bunker-buster');assert.equal(rise.templateScope,'named-native-template');assert.ok(rise.provenance.rootMods.includes('0047187E'));assert.equal(rise.linkedCurvePointSum,271);assert.equal(rise.unchangedCurveInputs,false);assert.equal(rise.nominalDamagePerAttack,null);
 assert.equal(buster.templateScope,'named-native-template');assert.ok(buster.provenance.rootMods.includes('00471880'));assert.equal(buster.directNativeFields.capacityUnits,null);assert.equal(buster.directNativeFields.unroundedAPField,null);
});
test('duplicate or possible-alternative scalar operations cannot become resolved values',()=>{
 const duplicate=evaluate(e=>{const r=get(e.references,'44-pistol');r.trace.operations.push(structuredClone(r.trace.operations.find(o=>o.property===79)));});assert.equal(get(duplicate.references,'44-pistol').directNativeFields.unroundedAPField,null);
 const alternative=evaluate(e=>{get(e.references,'44-pistol').trace.operations.find(o=>o.property===79).possibleAlternative=true;});assert.equal(get(alternative.references,'44-pistol').directNativeFields.unroundedAPField,null);
 const curve=evaluate(e=>{get(e.references,'44-pistol').trace.operations.find(o=>o.property===79).curve='00000001';});assert.equal(get(curve.references,'44-pistol').directNativeFields.unroundedAPField,null);
});
test('unresolved template, intrinsic operation or unsupported timing only suppress affected reference calculations',()=>{
 const a=evaluate(e=>{const r=get(e.references,'10mm-pistol');r.trace=null;r.template=null;r.blockers.push('unresolved template');});assert.equal(get(a.references,'10mm-pistol').linkedCurvePointSum,77);assert.equal(get(a.references,'10mm-pistol').nominalDamagePerAttack,null);
 const b=evaluate(e=>{get(e.references,'10mm-pistol').raw.intrinsicFields.push('EITM');});assert.equal(get(b.references,'10mm-pistol').primaryBallisticReference,null);assert.equal(get(b.references,'10mm-pistol').theoreticalCycleDamagePerSecond,null);
 const c=evaluate(e=>{get(e.references,'10mm-pistol').raw.flags|=0x400000;});assert.equal(get(c.references,'10mm-pistol').theoreticalCycleDamagePerSecond,null);
});
test('wrong patch, altered snapshot/curve pins, missing/duplicate identities and grade promotion reject',()=>{
 for(const change of [e=>e.version='1.7.28.12',e=>e.snapshotHashes.weap='a'.repeat(64),e=>e.archiveSha256='b'.repeat(64),e=>e.references.pop(),e=>e.references[0]=e.references[1],e=>e.references[0].grade='S',e=>e.productionEligible=true,e=>e.references[0].channels[0].point=-1,e=>e.references[0].trace.recordHashes={},e=>e.references[0].level=1])assert.throws(()=>evaluate(change));
 assert.throws(()=>verifyBaseCohort([],cohort));
});
test('base-reference CLI fails closed before reading an unpinned export or missing cache',async()=>{
 const {spawnSync}=await import('node:child_process');const {mkdtempSync,writeFileSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');const {fileURLToPath}=await import('node:url');
 const dir=mkdtempSync(join(tmpdir(),'vault-base-'));try{const f=join(dir,'wrong export.ini');writeFileSync(f,'{}');const cli=fileURLToPath(new URL('../weapon-base-reference.mjs',import.meta.url));const invalid=spawnSync(process.execPath,[cli,dir,f],{encoding:'utf8'});assert.equal(invalid.status,1);assert.match(invalid.stderr,/Not the pinned original acceptance export/);assert.equal(invalid.stdout,'');const missing=spawnSync(process.execPath,[cli],{encoding:'utf8'});assert.equal(missing.status,1);assert.match(missing.stderr,/Usage:/);assert.equal(missing.stdout,'');}finally{rmSync(dir,{recursive:true,force:true});}
});
