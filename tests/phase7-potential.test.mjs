import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {evaluatePotential} from '../dist/weapon-potential.js';
const reference=JSON.parse(readFileSync(new URL('../test-fixtures/phase7.3.6/reference-result.json',import.meta.url))).evidence;
const actual=JSON.parse(readFileSync(new URL('../test-fixtures/phase7-tasks/10mm-potential.json',import.meta.url)));
const input={reference,choices:actual.choices};
test('actual 10mm native four-combination comparison for each locked roll reproduces independent arithmetic',()=>{
 const result=evaluatePotential(input);assert.deepEqual(result,actual);
 assert.equal(result.criterionWeights.sustainedDps,1);
 for(const g of result.groups){
  assert.equal(g.candidates.length,4);assert.equal(g.bestEvaluatedCandidate.receiver,'00148333');assert.equal(g.bestEvaluatedCandidate.magazine,'0005EAFA');
  for(const c of g.candidates){
   const delay=reference.attackDelaySeconds*(c.receiver==='00148333'?.75:1);
   const reload=reference.reloadAnimationSeconds/(c.magazine==='0005EAFA'?1+Math.fround(.2):1);
   assert.ok(Math.abs(c.sustainedDps-77*g.capacity/(g.capacity*delay+reload))<1e-10);
  }
  assert.equal(g.globalOptimum,null);assert.equal(g.grade,null);
 }
 assert.equal(result.grade,null);assert.equal(result.legalCompatibility,null);assert.equal(result.productionEligible,false);
});
test('bounded potential rejects foreign roots, mismatched attachment and unsupported stacking',()=>{
 for(const mutate of [e=>e.choices.receiver[1].root='00000001',e=>e.choices.magazine[1].slot='00024004',e=>e.choices.receiver[1].operations.push(e.choices.receiver[1].operations[0]),e=>e.choices.magazine[1].operations[0].parameter=-1,e=>e.reference.version='1.0.0.0']){
  const e=structuredClone(input);mutate(e);assert.throws(()=>evaluatePotential(e));
 }
});
test('potential CLI fails closed on missing pinned cache',()=>{
 const r=spawnSync(process.execPath,['weapon-potential.mjs','nonexistent-cache'],{encoding:'utf8'});assert.notEqual(r.status,0);assert.equal(r.stdout,'');
});
