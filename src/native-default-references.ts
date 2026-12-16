/** Exact default-template registry for the pinned 7.3.6 ESM snapshot.
 * These identities are datamined candidates, not approval of legality or scoring.
 * The knowledge validator still requires an approved exact-reference legality claim.
 */
export const NATIVE_REFERENCE_SOURCE_ID='fo76-pc-native-1.7.28.16-d60b875c';
export const NATIVE_REFERENCE_SOURCE_HASH="d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed";
export const NATIVE_REFERENCE_VERSION='1.7.28.16';
const defaults:Readonly<Record<string,{level:number;mods:readonly string[]}>>=Object.freeze({
 "weapon:10mm-pistol":{level:45,mods:["001F660E","0005E8A1","0005E633","0005EAE6","0005E9BD","0004F21D","0037D0C1"]},
 "weapon:pipe-pistol":{level:50,mods:["002D5E2C","002D5DD7","002D5DDD","002D5DF9","002D5E43","0004F21D"]},
 "weapon:44-pistol":{level:45,mods:["001A05D8","00158253","001A05E3","00158240","0037D0C1"]},
 "weapon:western-revolver":{level:50,mods:["00527089","00527082","00527093","0052707E"]},
 "weapon:pipe-revolver":{level:50,mods:["002D5EDE","002D5EA0","002D5E9A","000556F0","0004F21D"]},
 "weapon:single-action-revolver":{level:50,mods:["0012DC9C","0012DC9E","0012DC9D","0037D0C1"]},
});
export function nativeDefaultModIds(equipmentId:string,level:number,version:string):string[]|null{
 const found=Object.hasOwn(defaults,equipmentId)?defaults[equipmentId]:undefined;
 return version===NATIVE_REFERENCE_VERSION&&found?.level===level?found.mods.map(id=>'fo76:omod:'+id):null;
}
export function matchesNativeDefault(ref:{equipmentId:string;level:number;variantId:string|null;installedModIds:string[];intrinsicMechanicIds:string[]},version:string):boolean{
 const expected=nativeDefaultModIds(ref.equipmentId,ref.level,version);
 return expected!==null&&ref.variantId===null&&Array.isArray(ref.intrinsicMechanicIds)&&ref.intrinsicMechanicIds.length===0&&Array.isArray(ref.installedModIds)&&
  ref.installedModIds.length===expected.length&&expected.every((id,i)=>ref.installedModIds[i]===id);
}

/** Explicit opt-in attestation for a non-default native reference. The existing
 * approved source/claim/patch validator remains the trust boundary; the
 * attestation binds the exact configuration and master, not just a FormID.
 * It does not prove the reviewer's interpretation of the native data. */
import {canonicalJson} from './snapshot-evaluation.js';
import type {ReferenceConfiguration,ReviewedClaim,EvidenceSource} from './knowledge-claims.js';
export function nativeConfigurationReviewBinding(ref:ReferenceConfiguration,version:string,masterSha256:string):string{
 return 'native-configuration-v1:'+canonicalJson([version,masterSha256,ref.id,ref.equipmentId,ref.level,ref.variantId,ref.installedModIds,ref.intrinsicMechanicIds,ref.effects]);
}
export function reviewedNativeReferenceMaster(ref:ReferenceConfiguration,claim:ReviewedClaim|undefined,sources:readonly EvidenceSource[],version:string,synthetic=false):string|null{
 if(!claim||claim.id!==ref.legalityClaimId||claim.gameVersion!==version||claim.subjectId!==ref.equipmentId||claim.property!=='configuration_legal'||claim.value!==true||claim.status!=='verified'||claim.reviewStatus!=='approved')return null;
 const masters=new Set<string>();
 if(!synthetic&&matchesNativeDefault(ref,version)&&sources.some(s=>s.id===NATIVE_REFERENCE_SOURCE_ID&&claim.sourceIds.includes(s.id)&&s.kind==='permitted_game_data'&&!s.synthetic&&s.gameVersion===version&&s.reviewStatus==='approved'&&s.methodology.includes(NATIVE_REFERENCE_SOURCE_HASH)))masters.add(NATIVE_REFERENCE_SOURCE_HASH);
 // Intrinsic models are not yet represented in the mechanical evaluator. Do
 // not relax this constraint merely to enable named variants.
 if(ref.intrinsicMechanicIds.length||!ref.installedModIds.every(m=>/^fo76:omod:[0-9A-F]{8}$/.test(m)))return null;
 for(const s of sources){
  const m=/^native-reference-snapshot-v1:([0-9a-f]{64})$/.exec(s.methodology);
  if(m&&s.kind==='permitted_game_data'&&s.synthetic===synthetic&&s.gameVersion===version&&s.reviewStatus==='approved'&&claim.sourceIds.includes(s.id)&&claim.rationale===nativeConfigurationReviewBinding(ref,version,m[1]))masters.add(m[1]);
 }
 return masters.size===1?[...masters][0]:null;
}
export function matchesReviewedNativeReference(ref:ReferenceConfiguration,claim:ReviewedClaim|undefined,sources:readonly EvidenceSource[],version:string,synthetic=false):boolean{
 return reviewedNativeReferenceMaster(ref,claim,sources,version,synthetic)!==null;
}
