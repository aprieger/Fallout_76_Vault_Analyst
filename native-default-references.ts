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
