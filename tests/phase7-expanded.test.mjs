import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {evaluateExpanded,expandedInventory,percentFactor} from '../dist/weapon-expanded.js';
const e=JSON.parse(readFileSync(new URL('../evidence/phase7-tasks/expanded-native.json',import.meta.url),'utf8'));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const result=evaluateExpanded(e),p=result.references[0];
const c=(g,h,r,m)=>g.alternatives[h].candidates.find(x=>x.receiver===r&&x.magazine===m);
const standard='001F660E',fast='0052443F',swift='0005EA58',quick='0005EAFA',base='0005EAE6';
test('expanded native roots and exact independent receiver damage arithmetic',()=>{
 assert.equal(p.choices['00024004'].length,19);assert.equal(p.choices['0005D4D7'].length,8);
 assert.equal(p.result.alternatives[0].candidates.length,105);assert.equal(p.result.alternatives[1].candidates.length,105);
 const n=p.native, v=c(p.result,0,fast,quick);
 near(v.damagePerAttack,77*1.25);near(v.sustainedDps,77*1.25*12/(12*n.nativeAttackDelaySeconds*.75+n.nativeReloadAnimationSeconds/(1+Math.fround(.2))));
 const hardened=c(p.result,0,'001F6615',base);near(hardened.damagePerAttack,77*(1+Math.fround(.35)));
 near(p.result.alternatives[0].factory.sustainedDps,195.4861833176615);
 assert.ok(p.result.alternatives[0].bestEvaluatedCandidate.sustainedDps>249.13);
 assert.equal(p.result.globalOptimum,null);assert.equal(p.result.definitiveGrade,null);
});
test('automatic mode is a separate explicit historical cadence hypothesis',()=>{
 const v=c(p.result,0,'001F660D',base);near(v.attacksPerSecond,9.1*Math.fround(.8248));near(v.damagePerAttack,77*(1+Math.fround(-.3)));assert.equal(v.capacity,18);near(v.reloadSeconds,p.native.nativeReloadAnimationSeconds/(1+Math.fround(-.1)));assert.equal(v.automatic,true);
 const rapid=result.locked[4];assert.equal(rapid.alternatives[0].factory,null);assert.ok(rapid.alternatives[0].candidates.every(x=>x.automatic));near(c(rapid,0,'001F660D',base).attacksPerSecond,v.attacksPerSecond*1.25);
});
test('capacity and reload stacking are separate reported hypotheses, no second ammo-health bonus',()=>{
 const q=result.locked[0];assert.equal(c(q,0,standard,swift).capacity,54);assert.equal(c(q,1,standard,swift).capacity,72);
 assert.equal(c(q,0,'001F660D',swift).capacity,60);assert.equal(c(q,1,'001F660D',swift).capacity,108);
 near(c(p.result,0,fast,swift).reloadSeconds,p.native.nativeReloadAnimationSeconds);near(c(p.result,1,fast,swift).reloadSeconds,p.native.nativeReloadAnimationSeconds/((1+Math.fround(-.2))*(1+Math.fround(.2))));
 assert.throws(()=>percentFactor([-0.8,-0.8],'additive-percent'));assert.throws(()=>percentFactor([NaN],'compound-percent'));
});
test('additive Executioner and final-round Last Shot alternatives preserve known roll and counterfactual',()=>{
 const hi=c(result.locked[1],0,fast,swift),lo=c(result.locked[2],0,fast,swift);near(hi.damagePerAttack,77*1.25);near(lo.damagePerAttack,77*1.75);
 const q0=c(result.locked[3],0,fast,swift),q1=c(result.locked[3],1,fast,swift);near(q0.lastShotExpectedBonus,77*.25);near(q1.lastShotExpectedBonus,77*1.25*.25);
 const cf=result.counterfactuals.find(x=>x.removedEffect==='effect:w:2:last-shot');assert.ok(cf.comparisons.every(x=>x.delta>0&&x.legalMarginal===null));
 assert.deepEqual(result.locked[6].alternatives,result.references[0].result.alternatives); // zero resistance anti armor
});
test('all six sensitivities keep uncertain bolt, pipe and sequential timing labeled and peer benchmark unapproved',()=>{
 assert.equal(result.references.length,6);assert.equal(result.peerBenchmark.status,'sensitivity-only-not-calibrated');assert.ok(result.references.every(r=>r.result.alternatives[0].factory&&r.result.alternatives[0].bestEvaluatedCandidate));
 assert.equal(result.references[5].result.alternatives[0].factory.timing,'sequential-reload-raw-field-sensitivity');assert.ok(result.references.slice(1).every(r=>r.result.alternatives[0].bestEvaluatedCandidate.timing.includes('sensitivity')));assert.equal(result.grade,null);assert.equal(result.productionEligible,false);
});
test('tampered pins, omitted roots, duplicate operands and fake promotions fail closed',()=>{
 for(const mutate of [x=>x.version='wrong',x=>x.pistols[0].choices['00024004'].pop(),x=>x.pistols[0].native.grade='S',x=>x.effects.swift.operations.find(o=>o.property===76).value=.99,x=>x.pistols[0].choices['00024004'].find(r=>r.root===fast).operations[1].value2Raw=123,x=>x.pistols[0].choices['00024004'][0].operations.push(x.pistols[0].choices['00024004'][0].operations[0])]){const x=structuredClone(e);mutate(x);assert.throws(()=>evaluateExpanded(x));}
});
function item(id,level,effects=[]){const match=canonicalId=>({status:'matched',canonicalId,candidates:[canonicalId]});return {id:'secret-id',character:'secret-character',location:'stash',category:'weapon',catalogId:id,match:match(id),stars:effects.length,stats:{itemLevel:level},cardEntries:[],effects:effects.map((canonicalId,i)=>({slot:i+1,canonicalId,match:match(canonicalId)}))};}
test('general inventory uses exact level, preserves unsupported rolls and never emits private fields',()=>{
 const xs=[item('weapon:10mm-pistol',45,['effect:w:1:quad','effect:w:2:last-shot']),item('weapon:10mm-pistol',45,['effect:w:1:quad','effect:w:2:last-shot']),item('weapon:10mm-pistol',25),item('weapon:10mm-pistol',45,['effect:w:1:two-shot']),item('weapon:44-pistol',45,['effect:w:1:two-shot','effect:w:2:vital','effect:w:3:steadfast'])];
 const r=expandedInventory(xs,e,'general');assert.equal(r.weaponRows,5);assert.equal(r.rowsWithScopedCandidates,2);assert.equal(r.unsupportedRows,3);assert.equal(r.target,null);assert.equal(r.definitiveOptimizedPotentialGrades,0);assert.ok(!JSON.stringify(r).includes('secret-'));
 xs[0].effects.push(xs[0].effects[0]);assert.equal(expandedInventory(xs,e,'general').rowsWithScopedCandidates,1);
});
test('CLI acceptance rejects nonoriginal export and general rejects unsupported schema before cache access',()=>{
 for(const args of [['no-cache','--acceptance','package.json'],['no-cache','--general','package.json'],['no-cache'],['no-cache','--general']]){const r=spawnSync(process.execPath,['weapon-expanded.mjs',...args],{encoding:'utf8'});assert.notEqual(r.status,0);assert.equal(r.stdout,'');}
});
