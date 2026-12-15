import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateEffectReferences,verifyEffectCohort,exactEffectCurvePoint,nativeScenarioActivation,nativeMagnitudeResponse,compareNativeCondition} from '../dist/weapon-effect-reference.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const cohort=read('../data/weapon-effect-cohort.json'),base=read('../data/weapon-base-cohort.json'),evidence=read('../evidence/phase7.3.8/effect-evidence.json'),report=read('../test-fixtures/phase7.3.8/effect-reference.json');
const run=change=>{const e=structuredClone(evidence);change?.(e);return evaluateEffectReferences(e,cohort,base)};
const find=(rows,id)=>rows.find(e=>e.effectId===`effect:w:${id}`);
const pair=(r,w,e)=>r.occurrences.find(o=>o.equipmentId===`weapon:${w}`&&o.effectId===`effect:w:${e}`);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
test('actual native legendary cohort reproduces exact 44 effects and 150 occurrences; no grades',()=>{
 const result=run(),{originalCohort,...expected}=report;assert.deepEqual(result,expected);
 assert.deepEqual(originalCohort,{weaponRecords:61,distinctTypes:27,installedModsResolved:0,effectOccurrences:150,distinctEffects:44,fourthStarOccurrences:2});
 assert.deepEqual(result.coverage.identity,{effects:44,occurrences:150});assert.deepEqual(result.coverage.isolatedNumericEvidence,{effects:40,occurrences:142});
 assert.equal(result.coverage.directFieldProjections,38);assert.equal(result.coverage.verifiedCompatibility,0);assert.equal(result.coverage.definitiveOwnedGrades,0);assert.equal(result.coverage.provisionalOwnedGrades,0);assert.equal(result.coverage.reviewedReferenceGrades,0);assert.ok(result.occurrences.every(o=>o.grade===null&&o.legalCompatibility===null&&!o.ownedConfigurationResolved&&!o.productionEligible));
});
test('static keyword and slot match is not full legality; exact named restrictions abstain',()=>{
 const r=run();assert.equal(r.coverage.rawTargetAndSlot,150);assert.equal(r.coverage.staticReferenceMatches,143);
 for(const o of r.occurrences.filter(o=>['weapon:all-rise','weapon:bunker-buster','weapon:submachine-gun'].includes(o.equipmentId)))assert.equal(o.staticReferenceMatch,false);
 assert.ok(r.occurrences.every(o=>o.legalCompatibility===null));
});
test('Quad applies direct capacity once, ammo health perk remains a separate native parameter',()=>{
 const r=run(),q=find(r.mechanics,'1:quad');assert.equal(q.direct[0].parameter,4);assert.equal(q.perkParameters.find(p=>p.entryPoint===125).parameter,3);
 const ten=pair(r,'10mm-pistol','1:quad');assert.deepEqual(ten.projections.map(p=>[p.field,p.base,p.value]),[['capacityUnits',12,48]]);
 const double=pair(r,'double-barrel-shotgun','1:quad');assert.equal(double.projections[0].value,8);
});
test('Two Shot projects independent native projectile and bonus fields, never total damage',()=>{
 const r=run(),s=pair(r,'double-barrel-shotgun','1:two-shot');assert.deepEqual(s.projections.map(p=>[p.field,p.base,p.value]),[['damageBonusMultiplierField',1,1.75],['projectilesField',8,9]]);assert.ok(!Object.hasOwn(s,'damagePerAttack'));assert.equal(s.grade,null);
});
test('native direct speed, charge, reload, AP and crit field arithmetic',()=>{
 const r=run();const rapid=find(r.mechanics,'2:rapid');assert.deepEqual(rapid.direct.map(d=>[d.field,d.parameter]),[['fullPowerSecondsField',.75],['speedField',1.25]]);
 near(find(r.mechanics,'3:swift').direct[0].parameter,1.15);near(find(r.mechanics,'3:v-a-t-s-optimized').direct[0].parameter,.65);
 const vital=pair(r,'10mm-pistol','2:vital');assert.equal(vital.projections[0].base,2.5);assert.equal(vital.projections[0].value,3);
});
test('Instigating literal target predicate is inclusive; Executioner global threshold remains unknown',()=>{
 const r=run(),i=find(r.mechanics,'1:instigating').healthScenarios[0],e=find(r.mechanics,'1:executioners').healthScenarios[0];
 assert.equal(i.condition.type,96);near(i.condition.comparison,.6);assert.deepEqual(i.examples.map(x=>x.damageBonusMultiplierDelta),[0,0,.5,.5,.5]);assert.equal(e.condition.comparisonGlobal,'006BE8E3');assert.ok(e.examples.every(x=>x.active===null&&x.damageBonusMultiplierDelta===null));
 assert.equal(compareNativeCondition(i.condition,.59999),false);assert.equal(compareNativeCondition(i.condition,null),null);assert.equal(compareNativeCondition({...i.condition,type:97},.75),null);
});
test('Anti Armor AV entry point projects the native resistance multiplier without stacked damage',()=>{
 const r=run(),a=find(r.mechanics,'1:anti-armor').actorValuePerkResponses[0];assert.equal(a.entryPoint,37);assert.equal(a.function,14);assert.equal(a.actorValueId,'00097341');near(a.factor,-.01);assert.equal(a.examples[0].parameter,1);assert.equal(a.examples[1].input,50);near(a.examples[1].parameter,.5);
 const f=find(r.mechanics,'1:furious');assert.equal(f.perkParameters[0].parameter,9);assert.equal(f.actorValuePerkResponses[0].actorValueId,'006C3172');assert.equal(f.actorValuePerkResponses[0].examples[1].input,1);
});
test('Polished exact curve covers both fourth stars, conditions and absent input abstain',()=>{
 const r=run(),p=find(r.mechanics,'4:polished'),c=find(evidence.effects,'4:polished').curves[0],response=p.curveResponses[0];assert.equal(p.occurrences,2);assert.equal(r.coverage.fourthStarCurveOccurrences,2);
 assert.equal(exactEffectCurvePoint(c,1),0);assert.equal(exactEffectCurvePoint(c,1.5),30);assert.equal(exactEffectCurvePoint(c,2),60);assert.equal(exactEffectCurvePoint(c,1.51),null);
 const active={isPlayer:true,wornKeywordIds:['00792962']};assert.deepEqual(nativeMagnitudeResponse(response.conditions,active,30),{active:true,magnitude:30});assert.deepEqual(nativeMagnitudeResponse(response.conditions,{isPlayer:true,wornKeywordIds:[]},60),{active:false,magnitude:0});assert.deepEqual(nativeMagnitudeResponse(response.conditions,{},60),{active:null,magnitude:null});assert.deepEqual(nativeMagnitudeResponse(response.conditions,active,null),{active:true,magnitude:null});
});
test('constant enchantments use explicit activation, resist channels are not summed',()=>{
 const r=run(),h=find(r.mechanics,'2:hitmans').constantResponses[0],steady=find(r.mechanics,'2:steady').constantResponses[0],res=find(r.mechanics,'3:resilient').constantResponses;
 assert.deepEqual(h.scenarioExamples.map(s=>s.magnitude),[25,0,null]);assert.deepEqual(steady.scenarioExamples.map(s=>s.magnitude),[25,0,null]);assert.equal(res.length,6);assert.ok(res.every(x=>x.magnitude===500));assert.equal(new Set(res.map(x=>x.actorValueId)).size,6);
 assert.equal(nativeScenarioActivation(h.conditions,{aiming:false}),false);assert.equal(nativeScenarioActivation(h.conditions,{}),null);assert.throws(()=>nativeScenarioActivation(h.conditions,{aiming:1}));
});
test('UI description duplicates do not double damage curve values and unknown mechanics remain trace only',()=>{
 const r=run(),b=find(r.mechanics,'1:bloodied');assert.equal(b.curveResponses.length,1);assert.deepEqual(b.curveResponses[0].points,[{input:.2,magnitude:130},{input:1,magnitude:0}]);
 for(const k of ['1:ferals','1:vampires','3:ghosts','3:glowing']){const e=find(r.mechanics,k);assert.equal(e.direct.length+e.actorParameters.length+e.curveResponses.length+e.constantResponses.length+e.perkParameters.length+e.actorValuePerkResponses.length,0);}
});
test('unknown default modifier stacking and unsupported scalar operation suppress projection',()=>{
 const r=run(e=>{e.weapons.find(w=>w.equipmentId==='weapon:10mm-pistol').templateOperations.push({property:12,type:1,function:1,value1:.5,possibleAlternative:false});});assert.equal(pair(r,'10mm-pistol','1:quad').projections.length,0);
 const s=run(e=>{find(e.effects,'1:quad').operations.find(o=>o.property===12).value2=1;});assert.equal(pair(s,'10mm-pistol','1:quad').projections.length,0);
 const t=run(e=>{find(e.effects,'1:quad').operations.find(o=>o.property===12).curve='00000001';});assert.equal(pair(t,'10mm-pistol','1:quad').projections.length,0);
});
test('wrong snapshot, slot, duplicate effect/curve, invalid condition and fabricated grade fail closed',()=>{
 for(const change of [e=>e.grade='S',e=>e.productionEligible=true,e=>e.snapshotHashes.perk='0'.repeat(64),e=>e.effects.pop(),e=>e.effects[0]=e.effects[1],e=>e.effects[0].attach='004E89AA',e=>e.effects[0].formId='00000001',e=>e.effects[0].recordHashes={},e=>find(e.effects,'4:polished').curves[0].points.reverse(),e=>find(e.effects,'4:polished').enchantments[0].effects[0].conditions[0].comparisonGlobal='00000001',e=>e.weapons[0].raw.apCost=-1])assert.throws(()=>run(change));
 assert.throws(()=>verifyEffectCohort([],cohort,base));
});
test('native effect CLI rejects changed original export, missing args and missing cache',async()=>{
 const {spawnSync}=await import('node:child_process');const {mkdtempSync,writeFileSync,rmSync}=await import('node:fs');const {tmpdir}=await import('node:os');const {join}=await import('node:path');const {fileURLToPath}=await import('node:url');
 const dir=mkdtempSync(join(tmpdir(),'vault-effects-'));try{const f=join(dir,'wrong export.ini');writeFileSync(f,'{}');const cli=fileURLToPath(new URL('../weapon-effect-reference.mjs',import.meta.url));for(const args of [[dir,f],[],[dir]]){const r=spawnSync(process.execPath,[cli,...args],{encoding:'utf8'});assert.equal(r.status,1);assert.equal(r.stdout,'');}}finally{rmSync(dir,{recursive:true,force:true});}
});
