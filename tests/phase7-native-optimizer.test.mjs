import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {optimizeNative,buildCandidateGraph,projectCycle} from '../native-optimizer-engine.mjs';
import {reviewedOptimizedQuery} from '../reviewed-optimizer-cli.mjs';
import {evaluateAcquired10mm} from '../dist/weapon-expanded.js';
import {factorialReview} from '../weapon-certification-engine.mjs';
import {searchOrdinaryConfigurations} from '../dist/weapon-optimizer.js';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const e=read('../evidence/phase7-tasks/expanded-native.json'),a=read('../evidence/phase7-tasks/10mm-acquired-native.json');
const pistol=read('../test-fixtures/native-optimizer-10mm.json'),handmade=read('../test-fixtures/native-optimizer-handmade.json');
const lock=(...ids)=>ids.map((effectId,i)=>({slot:i+1,effectId}));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
const standard=optimizeNative(pistol,[],e),quad=optimizeNative(pistol,lock('effect:w:1:quad','effect:w:2:last-shot'),e),rifle=optimizeNative(handmade,[],e);
test('actual 61 recipe roots, topology and arithmetic groups account for every Cartesian combination; none are legal by assertion',()=>{
 assert.equal(standard.includedRoots,61);assert.equal(standard.recipeCount,62);assert.equal(standard.discoveredCandidates,1634);
 assert.equal(standard.search.representedCombinations,18*7*12*7*5*4*8);assert.equal(standard.search.visited,1386);assert.equal(standard.search.unresolvedLegality,1386);assert.equal(standard.search.legal,0);assert.equal(standard.search.completeWithinGraph,false);
 assert.equal(standard.search.fullyModeledCombinations,1354752);assert.equal(standard.search.unmodeledCombinations,338688);assert.equal(standard.certifiedLegalOptimum,null);assert.equal(standard.definitiveGrade,null);assert.equal(standard.installedPerformance,null);
 const members=standard.groups.flatMap(g=>g.members);assert.equal(new Set(members).size,61);assert.equal(members.length,61);assert.ok(standard.groups.some(g=>g.conditionalProjection&&g.members.includes('001F6650')&&g.members.includes('00524441')));
 assert.ok(standard.groups.find(g=>g.members.includes('001F662D')).traceBlocker);
});
test('actual native maximum across modeled full configurations matches independent previous receiver/magazine factorial cases',()=>{
 const previous=factorialReview(evaluateAcquired10mm(e,a));const priorQuad=previous.results.find(r=>r.roll.effects.includes('effect:w:2:last-shot'));
 for(const [now,prior] of [[standard,previous.results[0]],[quad,priorQuad]]){
  for(let i=0;i<8;i++){near(now.cases[i].bestDps,prior.cases[i].bestDps);for(const w of now.cases[i].winners){const c=w.cycle;near(c.damagePerAttack*c.magazine/(c.magazine/c.attacksPerSecond+c.reloadSeconds+c.startupSeconds),now.cases[i].bestDps);}}
  assert.ok(now.conditionalBounds.maximinDps<=now.modeledBestRange.min);near(now.conditionalBounds.upperDps,now.modeledBestRange.max);
 }
 assert.ok(standard.commonCandidateWinners.length>0);assert.equal(quad.commonCandidateWinners.length,0);
});
test('unowned Handmade uses same graph and cycle code; unknown auto cadence and recipe population remain blocked',()=>{
 assert.equal(rifle.includedRoots,58);assert.equal(rifle.recipeCount,0);assert.equal(rifle.search.representedCombinations,493920);assert.equal(rifle.search.fullyModeledCombinations,86240);assert.equal(rifle.search.legal,0);near(rifle.modeledBestRange.max,363.81093796988466);
 assert.equal(rifle.certifiedLegalOptimum,null);assert.equal(rifle.definitiveGrade,null);
 const automatic=handmade.roots.find(r=>r.trace.blocker===null&&r.trace.operations.some(o=>o.property===25));assert.ok(automatic);assert.equal(projectCycle(handmade.reference,automatic.trace.operations,rifle.lock,rifle.cases[0].corner,e.rollEvidence),null);
});
test('unknown fourth star and other unsupported effects are locked, not silently dropped; wrong-slot input rejects',()=>{
 const r=optimizeNative(pistol,lock('effect:w:1:quad','effect:w:2:rapid','effect:w:3:swift','effect:w:4:polished'),e);assert.equal(r.lock.effects.length,4);assert.equal(r.modeledBestRange,null);assert.equal(r.search.fullyModeledCombinations,0);assert.equal(r.certifiedLegalOptimum,null);
 assert.throws(()=>optimizeNative(pistol,lock('effect:w:2:rapid'),e),/wrong star/);assert.throws(()=>optimizeNative(pistol,lock('effect:w:1:fake'),e));
});
test('altered native pins, fake legality and duplicate roots fail closed',()=>{
 for(const alter of [x=>x.snapshotHashes.WEAP='0'.repeat(64),x=>x.populationComplete=true,x=>x.roots[0].mod.legal=true,x=>x.roots.push(x.roots[0])]){const x=structuredClone(pistol);alter(x);assert.throws(()=>buildCandidateGraph(x));}
});
test('unresolved callback cannot turn an unknown into a legal maximum',()=>{
 const l={equipmentId:'x',level:1,variantId:null,intrinsicMechanicIds:[],effects:[]};const g={rootSlots:['a'],slots:[{id:'a',options:[{modId:'m',requires:[],excludes:[],addsSlots:[],removesSlots:[]}]}]};let calls=0;
 const r=searchOrdinaryConfigurations(l,g,()=>null,()=>{throw Error('unknown must not invoke legal cycle')},100,(_l,c)=>{calls++;c.a='other';});assert.equal(calls,1);assert.equal(r.legal,0);assert.equal(r.bestEvaluatedDps,null);assert.equal(r.completeWithinGraph,false);
});
test('existing CLI reviewed query correctly abstains on actual unconfirmed active release',()=>{
 const r=reviewedOptimizedQuery('weapon:10mm-pistol',45,'scenario:exploration','optimization:10mm',['effect:w:1:quad','effect:w:2:last-shot'],'2026-12-15T23:00:00Z');assert.equal(r.certifiedLegalOptimum,null);assert.equal(r.definitiveGrade,null);assert.equal(r.installedGrade,null);assert.match(r.blocker,/not confirmed/);assert.equal(r.productionEligible,false);
});
test('native exact co-occurrence and excluded header classifications are evidence, not legality promotion',()=>{
 const s=standard.structuralEvidence;assert.deepEqual(s.omittedHeaderClasses,{'collection-header':689,'outside-modeled-ordinary-slots':398,'retired-or-template-marker':178,'unreviewed-active-ordinary-header':308});
 assert.equal(s.unreviewedActiveOrdinaryBySlot['00114364'],294);assert.equal(s.unreviewedNonAppearanceRoots.length,14);assert.equal(s.recipeRowsWithCTDA,4);assert.equal(s.recipeRowsWithoutCTDA,58);
 assert.equal(s.templateCooccurrence.length,8);assert.equal(s.templateCooccurrence.filter(t=>t.allModeledSlotsPresent).length,6);assert.ok(s.templateCooccurrence.every(t=>t.configurationLegal===null&&t.playerObtainable===null));assert.ok(s.templateCooccurrence.some(t=>t.roots['00024004']==='00148333'&&t.roots['0005D4D7']==='0005EAFA'&&!t.allModeledSlotsPresent));assert.ok(s.recon.blockers.includes('scripted_enchantment:00185922'));
});
