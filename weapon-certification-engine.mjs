/** Factorial review of EXISTING candidate models, not proof of runtime semantics or legality. */
import {candidateCycleDps} from './dist/weapon-models.js';
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const pair=c=>`${c.receiver}:${c.magazine}`;
const near=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(a),Math.abs(b));
export function factorialReview(report){
 assert(report.status==='expanded-sensitivity-candidate'&&report.productionEligible===false&&report.grade===null,'Wrong report scope');
 const root=report.references.find(r=>r.equipmentId==='weapon:10mm-pistol');assert(root?.level===45,'Missing level 45 reference');
 const scopes=[root.result,...report.locked];
 const results=scopes.map(s=>{
  assert(s.globalOptimum===null&&s.definitiveGrade===null&&s.productionEligible===false,'Promoted result');
  const [a,b]=s.alternatives;assert(a.hypothesis==='additive-percent'&&b.hypothesis==='compound-percent','Wrong hypotheses');
  const maps=[a,b].map(x=>new Map(x.candidates.map(c=>[pair(c),c])));
  assert(maps.every((m,i)=>m.size===s.alternatives[i].candidates.length),'Duplicate candidate');
  // Do not silently discard pairs that disappear under one input model.
  assert(maps[0].size===maps[1].size&&[...maps[0].keys()].every(k=>maps[1].has(k)),'Different candidate populations; resolve before comparing');
  const cases=[];const byPair=new Map();
  for(const capacity of [0,1])for(const reload of [0,1])for(const lastShot of [0,1]){
   const id=`capacity-${capacity? 'compound':'additive'}/reload-${reload?'compound':'additive'}/last-${lastShot?'adjusted':'base'}`;
   const candidates=[...maps[0]].map(([k,c])=>{
    const d=maps[1].get(k);assert([c,d].every(x=>x.grade===null&&x.productionEligible===false),'Promoted candidate');
    assert(c.automatic===d.automatic&&c.timing===d.timing&&near(c.attacksPerSecond,d.attacksPerSecond)&&near(c.damagePerAttack,d.damagePerAttack),'Unexpected changed nonfactor field');
    const n=[c,d][capacity].capacity,t=[c,d][reload].reloadSeconds,l=[c,d][lastShot].lastShotExpectedBonus;
    const expected=c.damagePerAttack*n+l;
    const dps=candidateCycleDps({kind:'magazine',damagePerAttack:expected/n,attacksPerSecond:c.attacksPerSecond,magazine:n,reloadSeconds:t,startupSeconds:0});
    // The two original coupled corners must reproduce their source numbers.
    if(capacity===reload&&reload===lastShot)assert(near(dps,[c,d][capacity].sustainedDps),'Coupled corner mismatch');
    return {pair:k,receiver:c.receiver,magazine:c.magazine,capacity:n,reloadSeconds:t,attacksPerSecond:c.attacksPerSecond,damagePerAttack:c.damagePerAttack,lastShotExpectedBonus:l,expectedDamagePerMagazine:expected,sustainedDps:dps,grade:null,productionEligible:false};
   }).sort((a,b)=>b.sustainedDps-a.sustainedDps||a.pair.localeCompare(b.pair));
   assert(candidates.length>0,'No candidates');const best=candidates[0].sustainedDps;
   const winners=candidates.filter(c=>near(c.sustainedDps,best)).map(c=>c.pair);
   for(const c of candidates){const p=byPair.get(c.pair)??{pair:c.pair,receiver:c.receiver,magazine:c.magazine,minimumDps:Infinity,maximumDps:0,maximumRegretPercent:0,winningCases:0};p.minimumDps=Math.min(p.minimumDps,c.sustainedDps);p.maximumDps=Math.max(p.maximumDps,c.sustainedDps);p.maximumRegretPercent=Math.max(p.maximumRegretPercent,100*(best-c.sustainedDps)/best);if(winners.includes(c.pair))p.winningCases++;byPair.set(c.pair,p);}
   cases.push({id,bestDps:best,winners,candidates});
  }
  const robustness=[...byPair.values()].sort((a,b)=>a.maximumRegretPercent-b.maximumRegretPercent||a.pair.localeCompare(b.pair));
  return {roll:s.roll,pairs:maps[0].size,cases,commonWinners:robustness.filter(p=>p.winningCases===cases.length).map(p=>p.pair),leastWorstRegret:robustness[0],robustness,observedBestRange:{min:Math.min(...cases.map(x=>x.bestDps)),max:Math.max(...cases.map(x=>x.bestDps))},globalOptimum:null,grade:null,productionEligible:false};
 });
 return {schemaVersion:1,status:'factorial-review-only',version:report.snapshotVersion,sourceSha256:report.sourceSha256,archiveSha256:report.archiveSha256,weapon:'weapon:10mm-pistol',level:45,productionEligible:false,grade:null,results,counts:{rolls:results.length,factorialCases:results.reduce((n,r)=>n+r.cases.length,0),candidateCalculations:results.reduce((n,r)=>n+r.cases.length*r.pairs,0),rollsWithCommonWinner:results.filter(r=>r.commonWinners.length).length},benchmark:null,limitations:['Factors vary capacity stacking, reload stacking and Last Shot bonus base independently within the existing candidate model. They are not exhaustive physical bounds.','All ordinary mods outside receiver and magazine remain factory-fixed. Legal combinations and unknown attachment roots are not proven. Timing and damage models are unchanged.','A common winner is only invariant across these eight modeled cases, not a certified global optimum. No grade, benchmark approval or player-specific crafting claim.']};
}
