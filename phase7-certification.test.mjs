import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateExpanded} from './dist/weapon-expanded.js';
import {factorialReview} from './weapon-certification-engine.mjs';
const evidence=JSON.parse(readFileSync(new URL('./reports/phase7-tasks/expanded-native.json',import.meta.url),'utf8'));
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
 const a=JSON.parse(readFileSync(new URL('./reports/phase7-tasks/10mm-legality-audit.json',import.meta.url),'utf8'));
 assert.deepEqual(a.counts,{roots:70,factoryRoots:7,activeOrFactoryRoots:61,multipleTargetRoots:9,createdObjectTargets:111});assert.equal(new Set(a.requestedCreatedObjects).size,111);assert.ok(a.roots.every(r=>r.craftingLegal===null));assert.equal(a.roots.find(r=>r.root==='0052443F').looseMod,'00524438');assert.equal(a.roots.find(r=>r.root==='0005EA58').looseMod,'0030AB8C');assert.equal(a.roots.find(r=>r.root==='0045FC86').retiredOrTemplate,true);
});
