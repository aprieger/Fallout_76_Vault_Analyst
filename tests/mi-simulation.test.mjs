import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {simulateCandidates} from '../simulation-candidates.mjs';
import {simulateFactory} from '../simulation.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const graphs={'weapon:10mm-pistol':read('../test-fixtures/native-optimizer-10mm.json'),'weapon:handmade-rifle':read('../test-fixtures/native-optimizer-handmade.json')};
// Test-only provider using historical graph fixtures. Real pack acceptance is separate.
const provider={manifest:{snapshotId:'fixture',packId:'fixture',sourceIdentity:{masterSha256:graphs['weapon:10mm-pistol'].masterSha256,archiveSha256:graphs['weapon:10mm-pistol'].archiveSha256}},resolve(identity,level){assert.equal(level,45);const canonicalId=Object.keys(graphs).find(k=>k===identity||graphs[k].reference.weapon===identity);assert.ok(canonicalId);return {canonicalId,nativeFormId:graphs[canonicalId].reference.weapon,graph:graphs[canonicalId]};}};
for(const [identity,expected] of [['weapon:10mm-pistol',195.4861833176615],['weapon:handmade-rifle',226.21160596082447]]){
 test(identity+' factory parity',async()=>{
  const old=await simulateFactory(provider,{identity,level:45});
  const now=simulateCandidates(provider,{identity,level:45});
  assert.equal(old.estimatedDps.min,expected);assert.equal(now.estimatedDps.min,expected);
  assert.equal(now.cases.length,8);assert.equal(now.productionEligible,false);
 });
}
test('legacy effects require explicit evidence and retain unsupported locks',()=>{
 const request={identity:'weapon:10mm-pistol',level:45,effects:[{slot:1,effectId:'effect:w:1:quad'}]};
 assert.throws(()=>simulateCandidates(provider,request),/evidence/);
 const result=simulateCandidates(provider,{...request,effectEvidence:'pinned-legacy-preview-v1'});
 assert.equal(result.cases.length,8);assert.equal(result.lock.effects.length,1);assert.equal(result.estimatedGrade,null);
 const unsupported=simulateCandidates(provider,{...request,effects:[{slot:1,effectId:'effect:w:1:unknown'}],effectEvidence:'pinned-legacy-preview-v1'});
 assert.equal(unsupported.estimatedDps,null);assert.equal(unsupported.lock.effects.length,1);
});
test('bounded candidate search reports incomplete legality',()=>{
 const r=simulateCandidates(provider,{identity:'weapon:10mm-pistol',level:45,mode:'candidates',limit:2});
 assert.equal(r.searchCoverage.truncated,true);assert.equal(r.searchCoverage.certifiedLegal,0);
});
test('candidate maxima match existing native optimizer for both pilots',async()=>{
 const {optimizeNative}=await import('../native-optimizer-engine.mjs');
 const expanded=read('../evidence/phase7-tasks/expanded-native.json');
 for(const identity of Object.keys(graphs)){
  const old=optimizeNative(graphs[identity],[],expanded);
  const now=simulateCandidates(provider,{identity,level:45,mode:'candidates'});
  assert.equal(now.searchCoverage.truncated,false);
  assert.equal(now.searchCoverage.modeled,old.search.fullyModeledCombinations);
  assert.deepEqual(now.cases.map(c=>c.sustainedDps),old.cases.map(c=>c.bestDps));
 }
});
test('conditional and standard locks retain inactive effects and four slots',()=>{
 const effects=[{slot:1,effectId:'effect:w:1:executioners'},{slot:2,effectId:'effect:w:2:rapid'},{slot:3,effectId:'effect:w:3:swift'}];
 const request={identity:'weapon:10mm-pistol',level:45,effects,effectEvidence:'pinned-legacy-preview-v1'};
 const standard=simulateCandidates(provider,request),conditional=simulateCandidates(provider,{...request,scenario:'conditional'});
 assert.ok(standard.inactiveEffects.executioners);assert.equal(conditional.inactiveEffects.executioners,undefined);
 assert.ok(conditional.estimatedDps.min>standard.estimatedDps.min);
 const four=simulateCandidates(provider,{...request,effects:[...effects,{slot:4,effectId:'effect:w:4:polished'}]});
 assert.equal(four.lock.effects.length,4);
});
test('locked candidate hypotheses match the pinned native preview optimizer',async()=>{
 const {optimizeNative}=await import('../native-optimizer-engine.mjs');
 const {previewDirectLegendary,scenarios}=await import('../weapon-specialized-engine.mjs');
 const specialized=read('../evidence/phase7-tasks/specialized-native.json');
 const expanded=read('../evidence/phase7-tasks/expanded-native.json');
 const effects=[{slot:1,effectId:'effect:w:1:quad'},{slot:2,effectId:'effect:w:2:last-shot'}];
 for(const [i,scenario] of ['standard','conditional'].entries()){
  const preview=previewDirectLegendary(specialized,effects.map(e=>e.effectId),scenarios[i]);
  const old=optimizeNative(graphs['weapon:10mm-pistol'],effects,expanded,preview);
  const now=simulateCandidates(provider,{identity:'weapon:10mm-pistol',level:45,scenario,effects,mode:'candidates',effectEvidence:'pinned-legacy-preview-v1'});
  assert.deepEqual(now.cases.map(c=>c.sustainedDps),old.cases.map(c=>c.bestDps));
  assert.equal(now.searchCoverage.modeled,old.search.fullyModeledCombinations);
 }
});
test('truncated Legendary candidate search withholds provisional grade',()=>{
 const result=simulateCandidates(provider,{identity:'weapon:10mm-pistol',level:45,mode:'candidates',limit:2,effects:[{slot:1,effectId:'effect:w:1:quad'}],effectEvidence:'pinned-legacy-preview-v1'});
 assert.equal(result.searchCoverage.truncated,true);
 assert.equal(result.estimatedGrade,null);
 assert.ok(result.blockers.some(x=>x.includes('truncated')));
});
test('physical channel and timing contracts retain pilot source evidence',()=>{
 for(const identity of Object.keys(graphs)){
  const result=simulateCandidates(provider,{identity,level:45});
  assert.equal(result.physicalMetrics.length,8);
  for(const [i,metric] of result.physicalMetrics.entries()){
   assert.equal(metric.damageChannels[0].damagePerAttack,result.cases[i].cycle.damagePerAttack);
   assert.equal(metric.damageChannels[0].provenance.curveSha256,graphs[identity].reference.channels[0].curveSha256);
   assert.equal(metric.timing.cycleConvention,'N/r + reload + startup');
   assert.equal(metric.productionEligible,false);
  }
 }
});
