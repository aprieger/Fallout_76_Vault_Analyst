/** Aggregate disjoint sensitivity scopes without mixing benchmark populations or grading. */
import {isDeepStrictEqual} from 'node:util';
export function unifyReports(expanded,ballistic,specialized,includeDetails=false){
 const reports=[['pistol',expanded],['ballistic',ballistic],['specialized',specialized]];
 const check=v=>{if(!v||typeof v!=='object')return;if(Object.hasOwn(v,'grade')&&v.grade!==null||Object.hasOwn(v,'productionEligible')&&v.productionEligible!==false)throw Error('Nested grade or production promotion');for(const child of Object.values(v))check(child);};for(const [,r] of reports)check(r);
 const versions=new Set(reports.map(([,r])=>JSON.stringify([r.snapshotVersion,r.sourceSha256,r.archiveSha256])));
 if(versions.size!==1||reports.some(([,r])=>r.productionEligible!==false||r.grade!==null))throw Error('Incompatible or promoted reports');
 const refs=[];const refKeys=new Set();for(const [scope,r] of reports)for(const x of r.references){const k=JSON.stringify([x.equipmentId,x.level]);if(refKeys.has(k))throw Error('Overlapping reference scopes');refKeys.add(k);const a=x.result?.alternatives?.[0];refs.push({scope,equipmentId:x.equipmentId,level:x.level,factoryDps:a?.factory?.sustainedDps??null,bestEvaluatedDps:(a?.best??a?.bestEvaluatedCandidate)?.sustainedDps??null,grade:null,productionEligible:false});}
 const cohorts=reports.map(([,r])=>r.cohort??null);let cohort=null;
 if(cohorts.some(Boolean)){
  if(cohorts.some(c=>!c||c.productionEligible!==false||c.definitiveOptimizedPotentialGrades!==0||c.definitiveInstalledGrades!==0)||new Set(cohorts.map(c=>`${c.mode}:${c.weaponRows}`)).size!==1)throw Error('Inconsistent inventory cohort');
  const key=g=>JSON.stringify([g.equipmentId,g.level,g.effects]);
  // Group invalid and valid identical-looking rolls separately by multiplicity,
  // not by private instance IDs. The sum of group counts must agree in each adapter.
  const population=c=>{const m=new Map();for(const g of c.groups)m.set(key(g),(m.get(key(g))??0)+g.count);return [...m.entries()].sort(([a],[b])=>a.localeCompare(b));};
  if(!cohorts.every(c=>isDeepStrictEqual(population(c),population(cohorts[0]))))throw Error('Different grouped inventory populations');
  const groups=population(cohorts[0]).map(([k,count])=>{const [equipmentId,level,effects]=JSON.parse(k);const results=[];for(const [i,[scope]] of reports.entries())for(const g of cohorts[i].groups.filter(x=>key(x)===k&&x.reason===null)){
   const scenarios=g.scenarios??[g.result];results.push({scope,count:g.count,scenarios:scenarios.filter(Boolean).map(s=>({scenario:s.scenario??s.roll,...(includeDetails?{inactiveEffects:s.inactiveEffects??[]}:{}),alternatives:s.alternatives.map(a=>({hypothesis:a.hypothesis,best:a.best??a.bestEvaluatedCandidate??null}))}))});}
   if(new Set(results.map(x=>x.scope)).size>1)throw Error('Double-counted scoped candidate rows');const scopedCount=results.reduce((a,b)=>a+b.count,0);if(scopedCount>count)throw Error('Invalid group counts');return {equipmentId,level,effects,count,scopedCount,results,grade:null,productionEligible:false};});
  const total=groups.reduce((a,g)=>a+g.count,0),scoped=groups.reduce((a,g)=>a+g.scopedCount,0);if(total!==cohorts[0].weaponRows)throw Error('Invalid population count');
  cohort={mode:cohorts[0].mode,weaponRows:total,rowsWithScopedCandidates:scoped,remainingWithoutScopedCandidates:total-scoped,byScope:Object.fromEntries(reports.map(([scope])=>[scope,groups.flatMap(g=>g.results).filter(r=>r.scope===scope).reduce((a,b)=>a+b.count,0)])),definitiveOptimizedPotentialGrades:0,definitiveInstalledGrades:0,target:cohorts[0].mode==='acceptance'?55:null,groups};
 }
 return {schemaVersion:1,status:'unified-disjoint-sensitivity-preview',snapshotVersion:expanded.snapshotVersion,sourceSha256:expanded.sourceSha256,archiveSha256:expanded.archiveSha256,grade:null,productionEligible:false,referenceTypesTraced:refs.length,referenceTypesWithCandidates:refs.filter(r=>r.bestEvaluatedDps!==null).length,references:refs,cohort,benchmark:null,limitations:['Scopes retain different timing, damage-channel and actor assumptions; no cross-weapon normalization or ranking.','Scoped candidate coverage is not a full mechanical model, certified legality or definitive grade. No production or disposal path.']};
}
