import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateExpanded} from '../dist/weapon-expanded.js';
import {factorialReview} from '../weapon-certification-engine.mjs';
const evidence=JSON.parse(readFileSync(new URL('../evidence/phase7-tasks/expanded-native.json',import.meta.url),'utf8'));
const expanded=()=>evaluateExpanded(evidence);
const report=factorialReview(expanded());
test('factorial review covers all eight independent corners across actual locked rolls',()=>{
 assert.deepEqual(report.counts,{rolls:8,factorialCases:64,candidateCalculations:6104,rollsWithCommonWinner:6});
 for(const r of report.results)for(const c of r.cases){assert.equal(c.candidates.length,r.pairs);assert.equal(c.bestDps,c.candidates[0].sustainedDps);for(const v of c.candidates)assert.ok(Math.abs(v.sustainedDps-v.expectedDamagePerMagazine/(v.capacity/v.attacksPerSecond+v.reloadSeconds))<1e-9);}
});
test('coupled corner agreement and independent Last Shot bonus variation',()=>{
 const r=report.results.find(r=>r.roll.effects.includes('effect:w:2:last-shot'));const a=r.cases[0],b=r.cases[1];const key='0052443F:0005EAFA';const x=a.candidates.find(c=>c.pair===key),y=b.candidates.find(c=>c.pair===key);assert.equal(x.capacity,y.capacity);assert.equal(x.reloadSeconds,y.reloadSeconds);assert.equal(x.lastShotExpectedBonus,19.25);assert.equal(y.lastShotExpectedBonus,24.0625);assert.ok(y.sustainedDps>x.sustainedDps);
});
test('robust pair not falsely global; Quad changes winner',()=>{
 assert.deepEqual(report.results[0].commonWinners,['0052443F:0005EA58']);assert.deepEqual(report.results[1].commonWinners,[]);assert.deepEqual(report.results[4].commonWinners,[]);assert.ok(report.results[4].leastWorstRegret.maximumRegretPercent>0);assert.equal(report.benchmark,null);assert.equal(report.grade,null);assert.ok(report.results.every(r=>r.grade===null&&r.globalOptimum===null&&!r.productionEligible));
});
test('incomplete candidate population, duplicate and promotion reject',()=>{
 for(const alter of [r=>r.locked[0].alternatives[0].candidates.pop(),r=>r.locked[0].alternatives[0].candidates.push(r.locked[0].alternatives[0].candidates[0]),r=>r.locked[0].alternatives[0].candidates[0].grade='S',r=>r.locked[0].alternatives[1].candidates[0].sustainedDps+=1]){const r=expanded();alter(r);assert.throws(()=>factorialReview(r));}
});
test('audit keeps exact roots, multi-target records, retired and recipe identities separate',()=>{
 const a=JSON.parse(readFileSync(new URL('../evidence/phase7-tasks/10mm-legality-audit.json',import.meta.url),'utf8'));
 assert.deepEqual(a.counts,{roots:70,factoryRoots:7,activeOrFactoryRoots:61,multipleTargetRoots:9,createdObjectTargets:111});assert.equal(new Set(a.requestedCreatedObjects).size,111);assert.ok(a.roots.every(r=>r.craftingLegal===null));assert.equal(a.roots.find(r=>r.root==='0052443F').looseMod,'00524438');assert.equal(a.roots.find(r=>r.root==='0005EA58').looseMod,'0030AB8C');assert.equal(a.roots.find(r=>r.root==='0045FC86').retiredOrTemplate,true);
});

import {evaluateAcquired10mm} from '../dist/weapon-expanded.js';
import {evaluateBallisticRoll,contexts,limbScopeAllows} from '../dist/weapon-ballistic.js';
import {evaluateSpecializedRoll,scenarios} from '../weapon-specialized-engine.mjs';
const nativeFixture=name=>JSON.parse(readFileSync(new URL(`../evidence/phase7-tasks/${name}-native.json`,import.meta.url),'utf8'));
const acquired=nativeFixture('10mm-acquired'),limb=nativeFixture('crippling');
const integrated=evaluateAcquired10mm(evidence,acquired),factorial=factorialReview(integrated);
test('acquired recipe and dependencies retain distinct availability, local trace and legality',()=>{
 assert.deepEqual(acquired.counts,{recipeRecords:62,rootsWithRecipeLinks:61,uniqueCreatedObjects:61,locallyDecodedRoots:58,unresolvedLocalRoots:3});
 assert.equal(acquired.verifiedManifestFiles,21);assert.ok(acquired.roots.every(x=>x.recipeLinks.length&&x.configurationLegal===null&&x.playerAccess===null));
 assert.equal(acquired.dependencies.sameAmmoFields,true);assert.equal(acquired.dependencies.baseProjectileRecordPresent,false);
 assert.equal(acquired.roots.find(x=>x.root==='003C3457').localTrace.operations.find(x=>x.property===28).value,Math.fround(-.2));
});
test('acquired factorial population and arithmetic, Prime rapid winner, no certification',()=>{
 assert.deepEqual(factorial.counts,{rolls:8,factorialCases:64,candidateCalculations:7336,rollsWithCommonWinner:6});
 for(const r of factorial.results)for(const c of r.cases){assert.equal(c.candidates.length,r.pairs);for(const v of c.candidates){assert.ok(Math.abs(v.sustainedDps-v.expectedDamagePerMagazine/(v.capacity/v.attacksPerSecond+v.reloadSeconds))<1e-9);assert.equal(v.grade,null);assert.equal(v.productionEligible,false);}}
 const rapid=factorial.results.find(r=>r.roll.effects.includes('effect:w:2:rapid'));assert.deepEqual(rapid.commonWinners,['00470A07:0005EA58']);
 assert.equal(factorial.benchmark,null);assert.equal(factorial.grade,null);
});
test('Scorched damage requires separate scenario; Prime rate and direct ammo scope explicit',()=>{
 const a=integrated.references[0].result.alternatives[0],b=integrated.scorched[0].alternatives[0];
 for(const id of integrated.acquiredReceiverIds){const x=a.candidates.find(x=>x.receiver===id),y=b.candidates.find(x=>x.receiver===id&&x.magazine===a.candidates.find(x=>x.receiver===id).magazine);assert.ok(y.damagePerAttack>x.damagePerAttack);assert.equal(y.attacksPerSecond,x.attacksPerSecond);}
 for(const r of integrated.scorched)for(const h of r.alternatives)for(const v of h.candidates)assert.ok(Math.abs(v.sustainedDps-v.expectedDamagePerMagazine/(v.capacity/v.attacksPerSecond+v.reloadSeconds))<1e-9);
});
test('invalid acquired evidence refuses calculation',()=>{
 for(const mutate of [a=>a.dependencies.sameAmmoFields=false,a=>a.roots[0].recipeLinks=[],a=>a.roots.find(x=>x.root==='00470A07').localTrace.operations.pop(),a=>a.verifiedManifestFiles=20]){const bad=structuredClone(acquired);mutate(bad);assert.throws(()=>evaluateAcquired10mm(evidence,bad));}
});
test('Crippling only expands explicitly traced direct-health scope',()=>{
 const b=nativeFixture('ballistic'),s=nativeFixture('specialized');
 const cases=[[b,'weapon:railway-rifle',['effect:w:1:two-shot','effect:w:2:crippling','effect:w:3:perception'],evaluateBallisticRoll,contexts[0]],[s,'weapon:tesla-rifle',['effect:w:1:instigating','effect:w:2:crippling','effect:w:3:agility'],evaluateSpecializedRoll,scenarios[0]],[s,'weapon:auto-grenade-launcher',['effect:w:1:furious','effect:w:2:crippling','effect:w:3:durability'],evaluateSpecializedRoll,scenarios[0]]];
 for(const [e,id,roll,fn,c] of cases){const r=e.references.find(x=>x.equipmentId===id);assert.equal(fn(r,roll,c,e),null);const result=fn(r,roll,c,e,limb);assert.ok(result.alternatives[0].best);assert.equal(result.grade,null);assert.ok(result.inactiveEffects.some(x=>x.effectId===limb.effectId));const noLimb=fn(r,roll.filter(x=>x!==limb.effectId),c,e,limb);assert.equal(noLimb.alternatives[0].best.sustainedDps,result.alternatives[0].best.sustainedDps);assert.equal(fn(r,roll,c,e,{...limb,references:[]}),null);}
 assert.equal(limbScopeAllows(limb,'weapon:combat-shotgun',[limb.effectId]),false);assert.equal(limbScopeAllows(limb,'weapon:railway-rifle',[limb.effectId,'effect:w:1:medics']),false);
});
