import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const dir=fileURLToPath(new URL('../../../',import.meta.url)),candidate=dir+'/data/release-candidates/7.3.6-esm-first/';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const claims=read(candidate+'research-candidates.json');const scope=read(candidate+'claims.json');const resultPath=process.argv[2];if(!resultPath||process.argv.length!==3)throw Error('Usage: node tools/research/phase7.3.7/reproduce-claim-review.mjs FRESH_REFERENCE_JSON');
const reference=read(resultPath);
if(reference.evidence.sourceSha256!=='d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed'||reference.evidence.archiveSha256!=='e950f3db3fce2dd8c86383c31206d0ac7840f7236bf9ab520261ef07c102b606'||reference.evidence.version!=='1.7.28.16'||reference.theoreticalPistolReferences.productionEligible!==false||reference.theoreticalPistolReferences.calculatedReferences!==6)throw Error('Invalid native reference scope');
const refs=new Map(reference.evidence.pistolReferences.map(r=>[r.equipmentId,r]));const projected=new Map(reference.theoreticalPistolReferences.references.map(r=>[r.equipmentId,r]));
const outcomes=claims.records.map(c=>{
 const s=scope.scopes.find(s=>s.id===c.scopeId);
 if(c.methodologyId!=='esm-first-default-pistol-static-v1')return {claimId:c.id,property:c.property,claimedValue:c.value,gameVersion:c.gameVersion,result:'not-resolved-in-base-weapon-scope',published:false,reason:c.id.startsWith('claim:world-pets:')?'December 1 patch fact does not establish exact post-hotfix patch, effect operation or item-specific compatibility.':'Historical armor patch fact; outside the present weapon increment.'};
 const r=refs.get(s.equipmentId),m=projected.get(s.equipmentId);let observed=null;
 if(r?.status==='reference-only'&&m?.standard&&s.levelMin===r.level&&s.levelMax===r.level&&c.gameVersion===reference.evidence.version){
  observed=({damage:r.damageCurvePoint,magazine_capacity:r.capacity,projectile_count:r.projectiles,ap_cost:m.standard.unroundedAPCostPerAttack,magazine_capacity_multiplier:m.quad&&r.quadAttachEvidence.matches?m.quad.capacity/m.standard.capacity:null})[c.property]??null;
 }
 return {claimId:c.id,property:c.property,scopeId:c.scopeId,claimedValue:c.value,observedValue:observed,level:r?.level??null,weapon:r?.weapon??null,result:observed===c.value?'snapshot-value-reproduced':'unresolved-or-conflicting',published:false,reason:'Numerical value reproduced from pinned native snapshot; not independent review, exact legal reference publication or confirmed current patch. Scope IDs still describe provisional drafts.'};
});
const counts=Object.fromEntries([...new Set(outcomes.map(o=>o.result))].map(k=>[k,outcomes.filter(o=>o.result===k).length]));
if(counts['snapshot-value-reproduced']!==21||outcomes.length!==41)throw Error('Native candidate review did not reproduce expected 21/41 numeric values');
console.log(JSON.stringify({schemaVersion:1,reviewKind:'local-numerical-evidence-check-not-publication',candidateRevision:claims.revision,sourceSha256:reference.evidence.sourceSha256,referenceResultSha256:createHash('sha256').update(readFileSync(resultPath)).digest('hex'),counts,pendingBefore:41,pendingAfter:41,approvedAfter:0,newPendingClaims:0,outcomes},null,2));
