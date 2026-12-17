/** Factory-only vertical slice. The existing native projector owns arithmetic. */
export async function simulateFactory(provider,request){
 const {identity,level,scenario='standard',effects=[]}=request;
 if(!['standard','conditional'].includes(scenario))throw Error('Unsupported scenario');
 if(!Array.isArray(effects)||effects.length>4||effects.some((e,i)=>!e||e.slot!==i+1||typeof e.effectId!=='string'||!e.effectId.startsWith(`effect:w:${i+1}:`)))throw Error('Invalid locked roll');
 const resolved=provider.resolve(identity,level),g=resolved.graph,r=g.reference;
 const output={snapshotId:provider.manifest.snapshotId,packId:provider.manifest.packId,equipmentId:resolved.canonicalId,nativeFormId:resolved.nativeFormId,level,scenario,lockedEffects:effects.map(e=>({slot:e.slot,effectId:e.effectId})),modelRevision:'mi2-factory-v1',methodology:'mvp-theoretical-roll-dps-v2',configuration:g.defaults,productionEligible:false,certifiedLegalOptimum:null,estimatedGrade:null,estimatedDps:null,cases:[],blockers:[],provenance:{reference:r.weaponSha256,channels:r.channels,sourceIdentity:provider.manifest.sourceIdentity},searchCoverage:null};
 if(effects.length){output.blockers.push('MI-1 pack does not contain Legendary evidence; locked roll retained, simulation abstains');return output;}
 const roots=Object.entries(g.defaults).map(([slot,id])=>g.roots.find(x=>x.mod.formId===id&&x.mod.slot===slot));
 if(roots.some(x=>!x||x.trace.blocker!==null)||r.trace.blockers.length||r.curveBlockers.length){output.blockers.push('Unresolved factory operations');return output;}
 const ops=roots.flatMap(x=>x.trace.operations);
 const {inspectNativeOperations}=await import('./dist/modifier-registry.js');
 const inspection=inspectNativeOperations(ops);
 output.operationTrace=inspection.trace;
 if(inspection.blockers.length){output.blockers.push(...inspection.blockers);return output;}output.provenance.factoryRoots=roots.map(x=>({formId:x.mod.formId,hash:x.mod.hash,recordHashes:x.trace.recordHashes}));
 const {projectCycle}=await import('./native-optimizer-engine.mjs');
 const {candidateCycleDps}=await import('./dist/weapon-models.js');
 const lock={equipmentId:r.equipmentId,level,variantId:null,intrinsicMechanicIds:[],effects:[]};
 for(let i=0;i<8;i++){
  const hypothesis={capacity:i&4?'compound-percent':'additive-percent',reload:i&2?'compound-percent':'additive-percent',last:i&1?'adjusted':'base'};
  const cycle=projectCycle(r,ops,lock,hypothesis,null,null);
  if(!cycle){output.blockers.push('Unsupported factory cycle or operation');output.cases=[];return output;}
  output.cases.push({hypothesis,cycle,sustainedDps:candidateCycleDps(cycle)});
 }
 const values=output.cases.map(x=>x.sustainedDps);output.estimatedDps={min:Math.min(...values),max:Math.max(...values)};
 output.blockers.push('Historical modeled factory cycle only; not optimized, calibrated or certified; no Legendary evidence in pack.');return output;
}
