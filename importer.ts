import {matchEquipment,matchEffect,type MatchResult} from './matching.js';
import type {Legendary} from './knowledge.js';
export type Category = 'weapon'|'armor'|'power_armor'|'underarmor'|'chassis'|'protective_apparel'|'apparel'|'aid'|'food'|'note'|'plan'|'holotape'|'junk'|'mod'|'misc'|'unknown';
export interface CatalogItem {id:string; name:string; category:Category; aliases:string[]}
export interface Effect {slot:number; description:string; canonicalId:string|null; match?:MatchResult}
export interface Issue {path:string; message:string}
export interface Item {id:string; character:string; location:'player'|'stash'; originalName:string|null; canonicalName:string|null; catalogId:string|null; category:Category; quantity:number|null; stars:number|null; effects:Effect[]; flags:Record<string,boolean|null>; stats:Record<string,number|null>; cardEntries:Record<string,unknown>[]; vendor:Record<string,unknown>|null; recommendation:'REVIEW'|'PROTECTED'; issues:Issue[]; match?:MatchResult}
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const num=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)?v:null;
const integer=(v:unknown,min:number,max=Number.MAX_SAFE_INTEGER)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=min&&v<=max?v:null;
const str=(v:unknown)=>typeof v==='string'?v:null;
const categories:Record<number,Category>={4:'weapon',8:'armor',16:'apparel',32:'food',64:'aid',1024:'note',3072:'plan',131072:'holotape',16384:'junk',32768:'mod',8192:'misc',12290:'misc',532482:'misc',532480:'misc',540672:'junk'};
const boolKeys=['favorite','isTransferLocked','canBeTransferLocked','isQuestItem','isSharedQuestItem','isTradable','scrapAllowed','isLegendary','hasUniqueEffect','isPremium','isSetItem','isSetBonusActive','isWeightless','isLearnedRecipe','isOffered','isAutoScrappable'];
const statKeys=['itemLevel','weight','weightInStash','itemValue','equipState','currentHealth','maximumHealth','durability','weaponDisplayAccuracy','weaponDisplayRange','weaponDisplayRateOfFire','damage','filterFlag','itemCategory','offerValue'];
export function parseInventory(text:string,catalog:CatalogItem[]=[],importId=globalThis.crypto.randomUUID(),effectCatalog?:Legendary[]) {
 if(new TextEncoder().encode(text).length>25*1024*1024)throw Error('Export exceeds 25 MiB limit');
 const root:unknown=JSON.parse(text.replace(/^\uFEFF/,''));
 if(!obj(root)||root.modName!=='Invent-O-Matic-Extractor'||!['3.02','3.1'].includes(String(root.version))||!obj(root.characterInventories))throw Error('Unsupported exporter/schema; expected Invent-O-Matic-Extractor 3.02 or 3.1');
 const items:Item[]=[]; const issues:Issue[]=[]; const characters:string[]=[];
 for(const [character,c] of Object.entries(root.characterInventories)){
 characters.push(character); if(!obj(c)){issues.push({path:character,message:'Invalid character container'});continue;}
 for(const [key,location] of [['playerInventory','player'],['stashInventory','stash']] as const){
 const rows=c[key]; if(!Array.isArray(rows)){issues.push({path:`${character}/${key}`,message:'Missing or invalid inventory array'});continue;}
 for(const [index,raw] of rows.entries()){
 const path=`${character}/${key}/${index}`;const row=obj(raw)?raw:{};const local:Issue[]=[];const warn=(message:string)=>local.push({path,message});
 if(!obj(raw))warn('Invalid row object');
 const originalName=str(row.text);if(!originalName?.trim())warn('Missing item name');
 const quantity=integer(row.count,1);if(quantity===null)warn('Invalid quantity');
 const stars=integer(row.numLegendaryStars,0,4);if(stars===null)warn('Invalid star count');
 const flag=integer(row.filterFlag,0);let category:Category=flag===null?'unknown':categories[flag]??'unknown';
 // 3.1 observed flag 6 on a weapon. Require exact catalog identity; never globally mask flags.
 if(String(root.version)==='3.1'&&flag===6){const weaponMatch=matchEquipment(originalName??'','weapon',catalog,effectCatalog);if(weaponMatch.method==='exact-or-normalized'&&weaponMatch.status==='matched')category='weapon';}if(category==='unknown')warn('Unknown category flag');
 const identity=matchEquipment(originalName??'',category,catalog,effectCatalog); const match=catalog.find(x=>x.id===identity.canonicalId);
 if(match)category=match.category;else warn(identity.status==='ambiguous'?'Ambiguous catalog match':'Unmatched catalog item');
 const effects:Effect[]=[];const cardEntries:Record<string,unknown>[]=[];
 if(!Array.isArray(row.ItemCardEntries))warn('Missing or invalid ItemCardEntries');else for(const e of row.ItemCardEntries){if(!obj(e)){warn('Invalid card entry');continue;} const entry:Record<string,unknown>={};for(const k of ['text','value','damageType','difference','diffRating','precision','showAsDescription','duration','projectileCount','hideDifference','originalValue'])if(['string','number','boolean'].includes(typeof e[k]))entry[k]=e[k];cardEntries.push(entry);
 if(e.text==='DESC'&&typeof e.value==='string')for(const line of e.value.split(/\r?\n/)){const m=line.match(/^(.*?)\s*(¬+)\s*$/);if(!m)continue;const slot=m[2].length;if(slot>4){warn('Unsupported effect slot');continue;}if(effects.some(x=>x.slot===slot))warn('Duplicate effect slot');const description=m[1].trim();const result=matchEffect(description,slot,category,match,effectCatalog);effects.push({slot,description,canonicalId:result.canonicalId,match:result});}}
 effects.sort((a,b)=>a.slot-b.slot);if(stars!==null&&(effects.length!==stars||effects.some((e,i)=>e.slot!==i+1)))warn('Legendary slots do not match declared count');
 const flags:Item['flags']={};for(const k of boolKeys){flags[k]=typeof row[k]==='boolean'?row[k] as boolean:null;if(flags[k]===null)warn(`Missing or invalid ${k}`);}
 const stats:Item['stats']={};for(const k of statKeys){stats[k]=num(row[k]);if(stats[k]===null)warn(`Missing or invalid ${k}`);}
 const vendor:Record<string,unknown>={};if(obj(row.vendingData))for(const k of ['machineType','price','isVendedOnOtherMachine','isUsedOnOtherCampMachine','assignEnabled','unassignEnabled','readOnly']){const v=row.vendingData[k];if(typeof v==='boolean'||typeof v==='number')vendor[k]=v;}
 const protectedItem=flags.favorite||flags.isTransferLocked||flags.isQuestItem||flags.isSharedQuestItem;
 items.push({id:`${importId}:${items.length}`,character,location,originalName,canonicalName:match?.name??null,catalogId:match?.id??null,category,quantity,stars,effects,flags,stats,cardEntries,vendor:obj(row.vendingData)?vendor:null,recommendation:protectedItem?'PROTECTED':'REVIEW',issues:local,match:identity});issues.push(...local);
 }
 }
 }
 return {importId,schemaVersion:String(root.version)==='3.1'?'iom-3.1-v1':'iom-3.02-v1',exporterVersion:String(root.version),characters,items,issues};
}
