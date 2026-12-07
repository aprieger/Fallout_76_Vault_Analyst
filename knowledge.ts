import type {CatalogItem} from './importer.js';
export type EquipmentCategory='weapon'|'armor'|'power_armor'|'underarmor'|'chassis';
export type Verification='verified'|'provisional'|'uncertain';
export interface Source {id:string; name:string; url:string; type:'community'|'official'; retrieved:string; revision:string|null; gameVersion:string|null; license:string|null}
export interface Equipment extends CatalogItem {category:EquipmentCategory; tags:string[]; family:string|null; slot:string|null; weightClass:string|null; unique:boolean; baseId:string|null; configurations:Record<string,string>; sourceIds:string[]; verification:Verification; verifiedAt:string|null; restrictions:string[]|null; setBonus:string|null}
export interface Legendary {id:string; name:string; star:1|2|3|4; categories:EquipmentCategory[]; tags:string[]; aliases:string[]; prefixes:string[]; suffixes:string[]; patterns:string[]; mechanics:string|null; parameters:Record<string,number|string>|null; restrictions:string[]|null; status:'active'|'retired'|'legacy'|'uncertain'; sourceIds:string[]; verification:Verification; verifiedAt:string|null}
export const version='0.2.0-seed.1';
export const categories:EquipmentCategory[]=['weapon','armor','power_armor','underarmor','chassis'];
export const normalize=(s:string)=>s.normalize('NFKC').replace(/[’‘]/g,"'").trim().replace(/\s+/g,' ').toLowerCase();
export function validateKnowledge(items:Equipment[],effects:Legendary[],sources:Source[]):string[]{
 const errors:string[]=[]; const ids=new Set<string>();const sourceIds=new Set(sources.map(s=>s.id));const aliases=new Map<string,string>();
 if(sourceIds.size!==sources.length)errors.push('Duplicate source ID');
 for(const s of sources){if(!s.id||!s.name||!/^https:\/\//.test(s.url))errors.push('Invalid source');}
 for(const r of [...items,...effects]){if(!r.id||!r.name||ids.has(r.id))errors.push('Duplicate or invalid ID: '+r.id);ids.add(r.id);if(!r.sourceIds.length||r.sourceIds.some(s=>!sourceIds.has(s)))errors.push('Invalid source reference: '+r.id);if(r.verification==='verified'&&!r.verifiedAt)errors.push('Missing verification date: '+r.id);}
 for(const r of items){if(!categories.includes(r.category))errors.push('Invalid category: '+r.id);if(r.baseId&&!items.some(i=>i.id===r.baseId))errors.push('Invalid base: '+r.id);for(const a of [r.name,...r.aliases]){const k=r.category+':'+normalize(a);if(aliases.has(k)&&aliases.get(k)!==r.id)errors.push('Conflicting alias: '+k);aliases.set(k,r.id);}}
 for(const r of effects){if(![1,2,3,4].includes(r.star))errors.push('Invalid star: '+r.id);if(!r.categories.length||r.categories.some(c=>!['weapon','armor','power_armor'].includes(c)))errors.push('Invalid compatibility: '+r.id);for(const p of r.patterns){try{new RegExp(p,'i')}catch{errors.push('Invalid pattern: '+r.id)}}}
 return errors;
}
