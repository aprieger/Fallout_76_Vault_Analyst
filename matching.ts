import type {CatalogItem,Category} from './importer.js';
import {normalize,type Equipment,type Legendary} from './knowledge.js';
import {legendary} from './catalog.js';
export interface MatchResult {status:'matched'|'ambiguous'|'unmatched';canonicalId:string|null;method:string;confidence:number;explanation:string;candidates:string[];warnings:string[];configuration?:string}
function result(ids:string[],method:string,warnings:string[]=[]):MatchResult{const unique=[...new Set(ids)];return {status:unique.length===1?'matched':unique.length?'ambiguous':'unmatched',canonicalId:unique.length===1?unique[0]:null,method,confidence:unique.length===1?(method==='prefix'?0.85:0.95):0,explanation:unique.length===1?'Single deterministic candidate':unique.length?'Multiple candidates; manual review required':'No supported identity',candidates:unique,warnings};}
export function matchEquipment(name:string,category:Category,catalog:CatalogItem[]):MatchResult{
 const eligible=catalog.filter(x=>x.category===category||(category==='armor'&&['power_armor','underarmor','chassis'].includes(x.category)));
 const raw=normalize(name).replace(/^\(\d+(?:\.\d+)?\)\s*/,'').replace(/\s*¢$/,'');
 const lookup=(value:string)=>eligible.filter(x=>[x.name,...x.aliases].some(a=>normalize(a)===value));
 let hits=lookup(raw),method='exact-or-normalized';let base=raw;
 if(!hits.length){const prefixes=[...new Set(legendary.filter(e=>e.star===1&&(e.categories.includes(category as any)||(category==='armor'&&e.categories.includes('power_armor')))).flatMap(e=>e.prefixes))].sort((a,b)=>b.length-a.length);const prefix=prefixes.find(p=>raw.startsWith(normalize(p)+' '));if(prefix){base=raw.slice(normalize(prefix).length+1);hits=lookup(base);method='prefix';}}
 const r=result(hits.map(x=>x.id),hits.length?method:'none');if(hits.length===1){const item=hits[0] as Partial<Equipment>;r.configuration=item.configurations?.[base];if(item.verification&&item.verification!=='verified')r.warnings.push('Catalog identity provisional; mechanics not verified');}return r;
}
export function matchEffect(description:string,star:number,category:Category,item?:CatalogItem,effects:Legendary[]=legendary):MatchResult{
 const tags=(item as Partial<Equipment>|undefined)?.tags??[];const text=normalize(description);
 const candidates=effects.filter(e=>e.star===star&&e.categories.includes(category as any)&&e.status!=='retired'&&e.patterns.some(p=>new RegExp(p,'i').test(text)));
 const compatible=candidates.filter(e=>!e.tags.length||e.tags.some(t=>tags.includes(t)));
 const r=result(compatible.map(e=>e.id),compatible.length?'description-pattern':'none');if(!compatible.length&&candidates.length)r.warnings.push('Weapon classification not established or incompatible');if(compatible.some(e=>e.verification!=='verified'))r.warnings.push('Effect identity provisional; current mechanics not verified');return r;
}
