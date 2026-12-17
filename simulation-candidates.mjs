/** Opt-in historical candidate simulation. Legacy evidence is explicitly pinned. */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildCandidateGraph,projectCycle} from './native-optimizer-engine.mjs';
import {candidateCycleDps} from './dist/weapon-models.js';
import {describeDirectMagazine} from './dist/simulation-types.js';
import {searchOrdinaryConfigurations,validateLockedWeapon} from './dist/weapon-optimizer.js';
import {inspectNativeOperations} from './dist/modifier-registry.js';
import {validateSpecialized,previewDirectLegendary,scenarios} from './weapon-specialized-engine.mjs';
const pins={expanded:'56cda4d48cb51c0851319064f85a52ba39700639cf7de5dad78c490367c22c3f',specialized:'b1bbb8698d87111a8e30f8aad064818cc501418f6a27f15a2a06c6cbcbe09643'};
function evidence(name){
 const raw=readFileSync(new URL('./evidence/phase7-tasks/'+name+'-native.json',import.meta.url),'utf8').trim();
 if(createHash('sha256').update(raw).digest('hex')!==pins[name])throw Error('Legacy evidence digest mismatch');
 return JSON.parse(raw);
}
const corners=Array.from({length:8},(_,i)=>({capacity:i&4?'compound-percent':'additive-percent',reload:i&2?'compound-percent':'additive-percent',last:i&1?'adjusted':'base'}));
export function simulateCandidates(provider,request){
 const {identity,level,scenario='standard',effects=[],mode='factory',effectEvidence,limit=100000}=request;
 if(!['standard','conditional'].includes(scenario)||!['factory','candidates'].includes(mode))throw Error('Unsupported scenario or mode');
 const resolved=provider.resolve(identity,level),g=resolved.graph,r=g.reference;
 const lock={equipmentId:resolved.canonicalId,level,variantId:null,intrinsicMechanicIds:[],effects:structuredClone(effects)};
 validateLockedWeapon(lock);
 if(effects.length&&!effects.every(e=>e.effectId.startsWith('effect:w:'+e.slot+':')))throw Error('Wrong effect slot');
 if(effects.length&&effectEvidence!=='pinned-legacy-preview-v1')throw Error('Explicit legacy effect evidence selection required');
 if(effectEvidence!==undefined&&effectEvidence!=='pinned-legacy-preview-v1')throw Error('Unknown effect evidence');
 const output={snapshotId:provider.manifest.snapshotId,packId:provider.manifest.packId,lock,scenario,mode,modelRevision:'mi2-candidates-v1',methodology:'mvp-theoretical-roll-dps-v2',productionEligible:false,certifiedLegalOptimum:null,estimatedGrade:null,estimatedDps:null,baselineDps:null,cases:[],blockers:[],searchCoverage:null,provenance:{reference:r.weaponSha256,legacyEffectEvidence:effects.length?{revision:effectEvidence,sha256:pins}:null}};
 let preview=null,expanded=null;
 if(effects.length){
  const specialized=evidence('specialized');validateSpecialized(specialized);expanded=evidence('expanded');
  if(specialized.sourceSha256!==provider.manifest.sourceIdentity.masterSha256||specialized.archiveSha256!==provider.manifest.sourceIdentity.archiveSha256||expanded.sourceSha256!==specialized.sourceSha256||expanded.archiveSha256!==specialized.archiveSha256)throw Error('Effect evidence snapshot mismatch');
  preview=previewDirectLegendary(specialized,effects.map(e=>e.effectId),scenarios[scenario==='standard'?0:1]);
  if(!effects.every(e=>preview.known.includes(e.effectId))){output.blockers.push('Unsupported locked Legendary effect');return output;}
 }
 output.inactiveEffects=preview?.inactiveReasons??{};
 const roots=new Map(g.roots.map(x=>[x.mod.formId,x]));
 function evaluate(config,activeLock,activePreview){
  const selected=Object.entries(config).map(([slot,id])=>roots.get(id)?.mod.slot===slot?roots.get(id):null);
  if(selected.some(x=>!x||x.trace.blocker!==null)||r.trace.blockers.length||r.curveBlockers.length)return null;
  const ops=selected.flatMap(x=>x.trace.operations);
  if(inspectNativeOperations(ops).blockers.length)return null;
  const cycles=corners.map(h=>projectCycle(r,ops,activeLock,h,expanded?.rollEvidence??null,activePreview));
  if(cycles.some(c=>!c))return null;
  return cycles.map(c=>({cycle:c,sustainedDps:candidateCycleDps(c)}));
 }
 function run(activeLock,activePreview){
  if(mode==='factory'){
   const result=evaluate(g.defaults,activeLock,activePreview);
   return {cases:result?.map((c,i)=>({...c,hypothesis:corners[i],configuration:g.defaults}))??[],coverage:null};
  }
  const {graph,groups}=buildCandidateGraph(g);
  let visited=0,represented=0,modeled=0;
  const best=corners.map(()=>null);
  const search=searchOrdinaryConfigurations(activeLock,graph,()=>null,()=>null,limit,(_l,config)=>{
   visited++;
   const weight=Object.values(config).reduce((n,id)=>n*(groups.get(id)?.members.length??0),1);
   if(!Number.isSafeInteger(weight)||weight<1)throw Error('Invalid group multiplicity');
   represented+=weight;
   const rows=Object.values(config).map(id=>groups.get(id));
   if(rows.some(x=>x.trace.blocker!==null))return;
   // Preserve original root identity when evaluating representative combinations.
   const cycles=evaluate(config,activeLock,activePreview);
   if(!cycles)return;
   modeled+=weight;
   cycles.forEach((c,i)=>{if(!best[i]||c.sustainedDps>best[i].sustainedDps)best[i]={...c,hypothesis:corners[i],configuration:{...config}};});
  });
  return {cases:best.every(Boolean)?best:[],coverage:{visited,represented,modeled,unmodeled:represented-modeled,truncated:search.truncated,certifiedLegal:search.legal,populationComplete:false}};
 }
 const result=run(lock,preview);
 output.cases=result.cases;output.searchCoverage=result.coverage;
 // Channel decomposition is only safe for no-Legendary direct single-channel
 // cycles. Legendary projectile and conditional contributions remain unresolved.
 if(!effects.length&&r.channels.length===1&&r.channels[0].channel==='CVT0'){
  const ch=r.channels[0];
  output.physicalMetrics=result.cases.map(c=>({
   hypothesis:c.hypothesis,
   ...describeDirectMagazine({channelId:ch.channel,damagePerAttack:c.cycle.damagePerAttack,unit:'damage/attack',provenance:{curveId:ch.curveId,curvePath:ch.curvePath,curveSha256:ch.curveSha256}},
    {family:'magazine',attacksPerSecond:c.cycle.attacksPerSecond,capacity:c.cycle.magazine,reloadSeconds:c.cycle.reloadSeconds,startupSeconds:c.cycle.startupSeconds,cycleConvention:'N/r + reload + startup',status:'historical-hypothesis'})
  }));
 }
 if(!result.cases.length){output.blockers.push('Unsupported cycle or unresolved operations');return output;}
 const range=cs=>({min:Math.min(...cs.map(c=>c.sustainedDps)),max:Math.max(...cs.map(c=>c.sustainedDps))});
 output.estimatedDps=range(result.cases);
 output.operationTrace=result.cases.map(c=>{
  const ops=Object.values(c.configuration).flatMap(id=>roots.get(id)?.trace.operations??[]);
  return {hypothesis:c.hypothesis,entries:inspectNativeOperations(ops).trace};
 });
 if(effects.length&&mode==='candidates'&&!result.coverage.truncated){
  const baseline=run({...lock,effects:[]},null);
  if(!baseline.coverage.truncated&&baseline.cases.length===8&&baseline.cases.every(c=>c.sustainedDps>0)){
   output.baselineDps=range(baseline.cases);
   const scores=result.cases.map((c,i)=>Math.min(100,60*c.sustainedDps/baseline.cases[i].sustainedDps));
   const grade=n=>n>=90?'S':n>=75?'A':n>=60?'B':n>=40?'C':'D';
   output.estimatedGrade={min:Math.min(...scores),max:Math.max(...scores),grades:[grade(Math.min(...scores)),grade(Math.max(...scores))]};
  }
 }
 if(result.coverage?.truncated)output.blockers.push('Candidate search truncated; provisional grade withheld.');
 output.blockers.push('Historical scenario hypotheses only. Candidate legality, runtime stacking and timing remain unverified.');
 return output;
}
