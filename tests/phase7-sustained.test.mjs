import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {evaluateSustained} from '../dist/weapon-sustained.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const actual=read('../test-fixtures/phase7-tasks/sustained-10mm.json');
const input={schemaVersion:1,reference:read('../test-fixtures/phase7.3.6/reference-result.json').evidence,candidates:actual.search.choices,otherSlots:actual.search.otherSlots,templateEvidence:actual.templateEvidence,weaponRecordHash:actual.weaponRecordHash,lockedRollEvidence:actual.lockedRollEvidence};
test('native root population, fixed scenario and physical ceiling reproduce numerical candidate grades',()=>{
 const r=evaluateSustained(input);const {cohort,...expected}=actual;assert.deepEqual(r,expected);
 assert.equal(r.search.receiverRoots,19);assert.equal(r.search.magazineRoots,8);assert.equal(r.search.supportedReceiverRoots,6);assert.equal(r.search.supportedMagazineRoots,2);
 assert.equal(r.benchmark.lower,0);assert.ok(Math.abs(r.benchmark.upper-77/(.75*input.reference.attackDelaySeconds))<1e-10);
 for(const g of r.groups){assert.equal(g.candidates.length,12);assert.equal(g.tiedBest.length,3);
  for(const c of g.candidates){assert.ok(Math.abs(c.sustainedDps-77*c.capacity/(c.capacity*c.attackDelaySeconds+c.reloadSeconds))<1e-10);assert.ok(Math.abs(c.candidateScore-100*c.sustainedDps/r.benchmark.upper)<1e-10);assert.equal(c.assessment.grade,null);assert.equal(c.assessment.score,null);assert.equal(c.productionEligible,false);}
  assert.equal(g.globalOptimum,null);assert.equal(g.definitiveGrade,null);
 }
 assert.deepEqual(r.groups.map(g=>[g.factory.candidateGrade,g.bestEvaluatedCandidate.candidateGrade]),[['C','C'],['B','A']]);
 assert.equal(r.grade,null);assert.equal(r.productionEligible,false);assert.equal(r.search.exhaustiveLegalSearch,false);
 assert.equal(cohort.originalWeapons,61);assert.equal(cohort.definitiveOptimizedPotentialGrades,0);assert.equal(cohort.provisionalFullGrades,0);assert.equal(cohort.originalRowsWithScopedLockedRollCandidates,2);assert.equal(cohort.lockedRollScenarioCandidates,36);
});
test('root omission, wrong timing operation, invalid hash and missing native co-occurrence fail closed',()=>{
 for(const mutate of [e=>e.candidates.receiver.pop(),e=>e.candidates.receiver[0].operations[0].property=12,e=>e.candidates.receiver[0].operations[0].parameter=-1,e=>e.candidates.receiver[0].rootHash='not-a-hash',e=>e.templateEvidence.pop(),e=>e.reference.version='1.0.0.0']){
  const e=structuredClone(input);mutate(e);assert.throws(()=>evaluateSustained(e));
 }
});
test('sustained CLI rejects absent cache and nonoriginal inventory without output',()=>{
 for(const args of [['nonexistent-cache'],['nonexistent-cache','package.json']]){
  const r=spawnSync(process.execPath,['weapon-sustained.mjs',...args],{encoding:'utf8'});assert.notEqual(r.status,0);assert.equal(r.stdout,'');
 }
});

test('locked roll scenarios use full magazines and explicitly inactive critical effects',()=>{
 const r=evaluateSustained(input), [high,low,quad]=r.lockedRollScenarios;
 assert.equal(high.executionersActive,false);assert.equal(low.executionersActive,true);assert.equal(high.vitalCriticalContribution,0);assert.equal(low.vitalCriticalContribution,0);
 for(const g of r.lockedRollScenarios){assert.equal(g.candidates.length,12);assert.equal(g.fullLegalOptimum,null);assert.equal(g.definitiveGrade,null);assert.equal(g.productionEligible,false);assert.ok(g.candidates.every(c=>c.assessment.grade===null));}
 assert.ok(Math.abs(low.bestEvaluatedCandidate.sustainedDps-high.bestEvaluatedCandidate.sustainedDps*1.5)<1e-10);
 assert.ok(Math.abs(quad.bestEvaluatedCandidate.expectedDamagePerMagazine-77*(48+.25))<1e-10);
 assert.ok(Math.abs(quad.bestEvaluatedCandidate.sustainedDps/r.groups[1].bestEvaluatedCandidate.sustainedDps-(1+.25/48))<1e-10);
 const e=structuredClone(input);e.lockedRollEvidence.lastShot.chance.value=100;assert.throws(()=>evaluateSustained(e));
});
