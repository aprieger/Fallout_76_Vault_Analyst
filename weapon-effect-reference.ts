/** Native legendary mechanics, reference-only. No owned stats are mutated or graded. */
import {assertSafeJson,finite,requireValid} from './foundation-validation.js';
import {applyNumericOperation} from './mechanics.js';
import {resolveConfiguration} from './configuration.js';
import {verifyBaseCohort,type BaseCohort} from './weapon-base-reference.js';
import type {Item} from './importer.js';
interface EffectIdentity {effectId:string;slot:number;formId:string;editorId:string;occurrences:number}
interface Occurrence {equipmentId:string;level:number;effectId:string;slot:number;count:number}
export interface EffectCohort {schemaVersion:1;inventorySha256:string;effects:EffectIdentity[];occurrences:Occurrence[]}
interface NativeOperation {record:string;offset:number;property:number;type:number;function:number;value1:number;value2:number;curve:string;value:number;linkedFormId:string|null;actorValueParameter:number|null}
interface NativeCondition {type:number;function:number;comparison:number|null;comparisonGlobal:string|null;parameter1:string;parameter2:string;runOn:number;reference:string;parameter3:number;tab?:number}
interface NativeCurve {formId:string;editorId:string;recordSha256:string;path:string;curveSha256:string;points:{x:number;y:number}[]}
interface MagicEffect {magicEffectId:string;editorId:string;sha256:string;archetype:number;actorValueId:string;perkId:string;scripted:boolean;magicConditions:NativeCondition[];conditions:NativeCondition[];curveId:string|null;magnitudeActorValue:string|null;magnitudeFlags:number|null;magnitude:number;otherTags:string[]}
interface PerkEntry {kind:number;rank:number;entryPoint?:number;function?:number;tabCount?:number;unknown?:number;conditions:NativeCondition[];floatParameter:number|null;unsupportedTags?:string[];parameters:{tag:string;size:number;raw:string}[]}
interface NativeEffect extends EffectIdentity {attach:string;target:string;targetEditorId:string;recordHashes:Record<string,string>;operations:NativeOperation[];enchantments:{formId:string;editorId:string;sha256:string;scripted:boolean;effects:MagicEffect[]}[];perks:{formId:string;editorId:string;sha256:string;scripted:boolean;topConditions:NativeCondition[];entries:PerkEntry[]}[];curves:NativeCurve[];blockers:string[]}
interface Weapon {equipmentId:string;level:number;formId:string;sha256:string;named:boolean;keywords:string[];attachPoints:string[];templateResolved:boolean;traceBlockers:string[];templateOperations:{property:number;type:number;function:number;value1:number;possibleAlternative:boolean}[];raw:{weaponType:number;capacityUnits:number;projectiles:number|null;damageMultiplier:number|null;apCost:number;speed:number;reloadSpeed:number;fullPowerSeconds:number;criticalDamageMultiplier:number|null;criticalChargeBonus:number|null;intrinsicFields:string[]}}
export interface EffectEvidence {schemaVersion:1;status:'reference-only';productionEligible:false;grade:null;version:string;sourceSha256:string;archiveSha256:string;schemaSource:{commit:string;fo76Blob:string;commonBlob:string};snapshotHashes:Record<string,string>;effects:NativeEffect[];weapons:Weapon[]}
const PINS:Record<string,string>={weap:'c542b7cb7feb99ea8b93788238a651cb6825bd7f827511cbe1a9976547e0fe6e',omod:'a0bfd72096a746fefc53420a7615d30262ea87794599418890f179800528f93d',kywd:'0c84f9bedd57e88f08acc5103ca22cff269338dc41dc30a2bb986f9e77232289',curv:'62ea4a15e2b0a7f467a9c6c7dee399d43b5998e8d3ba1c3ddc44a8c6ad8add0c',ench:'d8fac292fd2f07fda486d4739a9fde15dad815622ad5c9adf56e13649b880dfa',mgef:'9f18f04c5157ca7179baef6da4f4d44ead2ad561ab243629a68901a70c4cbb5a',perk:'438805929522f3c40764383d2932ab2f74e0ae57297e84158808ae161a453fc6'};
const slots=['','001E32C8','004E89A8','004E89A9','004E89AA'];
const targets:Record<string,string>={'00787E6E':'ma_legendarycrafting_weapon','005FF5F5':'ma_legendarycrafting_weaponranged','0060D1A6':'ma_legendarycrafting_weaponmelee'};
const fid=(x:unknown):x is string=>typeof x==='string'&&/^[0-9A-F]{8}$/.test(x);
const sha=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const count=(x:unknown):x is number=>finite(x)&&Number.isSafeInteger(x)&&x>=0;
const nonnegative=(x:unknown):x is number=>finite(x)&&x>=0;
const key=(r:Omit<Occurrence,'count'>)=>JSON.stringify([r.equipmentId,r.level,r.effectId,r.slot]);
const blank='00000000';
function validateCohort(c:EffectCohort,b:BaseCohort){
 assertSafeJson(c);requireValid(c.schemaVersion===1&&c.inventorySha256===b.inventorySha256&&c.inventorySha256==='2efe7385623db4455825f970aa8deb6a1fecd25d6d8a87e7c8051e59cbc4fb24'&&c.effects.length===44&&new Set(c.effects.map(e=>e.effectId)).size===44&&new Set(c.effects.map(e=>e.formId)).size===44&&c.effects.every(e=>fid(e.formId)&&e.effectId.startsWith('effect:w:'+e.slot+':')&&e.slot>=1&&e.slot<=4&&count(e.occurrences)&&e.occurrences>0)&&c.effects.reduce((n,e)=>n+e.occurrences,0)===150&&new Set(c.occurrences.map(key)).size===c.occurrences.length&&c.occurrences.reduce((n,e)=>n+e.count,0)===150,'Invalid original effects cohort');
 const byId=new Map(c.effects.map(e=>[e.effectId,e]));
 requireValid(c.occurrences.every(o=>count(o.count)&&o.count>0&&byId.get(o.effectId)?.slot===o.slot&&b.records.some(r=>r.equipmentId===o.equipmentId&&r.level===o.level&&r.count>=o.count))&&c.effects.every(e=>c.occurrences.filter(o=>o.effectId===e.effectId).reduce((n,o)=>n+o.count,0)===e.occurrences)&&c.effects.filter(e=>e.slot===4).reduce((n,e)=>n+e.occurrences,0)===2,'Invalid effect occurrence counts');
}
export function verifyEffectCohort(items:readonly Item[],c:EffectCohort,b:BaseCohort){
 validateCohort(c,b);const base=verifyBaseCohort(items,b);const actual=new Map<string,number>();
 for(const item of items.filter(i=>i.category==='weapon')){const conf=resolveConfiguration(item);for(const e of conf.effects){requireValid(e.effectId!==null&&conf.equipmentId!==null&&conf.level!==null,'Unresolved original effect');const k=key({equipmentId:conf.equipmentId,level:conf.level,effectId:e.effectId,slot:e.slot});actual.set(k,(actual.get(k)??0)+1);}}
 requireValid(actual.size===c.occurrences.length&&c.occurrences.every(o=>actual.get(key(o))===o.count),'Original weapon/effect occurrences differ');return {...base,effectOccurrences:150,distinctEffects:44,fourthStarOccurrences:2};
}
/** Evaluate only exact native input values; never guess interpolation/clamping. */
export function exactEffectCurvePoint(curve:NativeCurve,input:number):number|null{
 requireValid(finite(input)&&Array.isArray(curve.points)&&curve.points.length>0&&curve.points.every((p,i)=>finite(p.x)&&finite(p.y)&&(i===0||curve.points[i-1].x<p.x)),'Invalid exact effect curve');return curve.points.find(p=>p.x===input)?.y??null;
}
/** Numeric CTDA comparison only; native subject/tab semantics are supplied by the caller.
 * No global value, OR groups, aliases, unknown flags or condition functions inferred. */
export function compareNativeCondition(c:NativeCondition,value:number|null):boolean|null{
 if(value===null||!finite(value)||c.comparison===null||!finite(c.comparison)||c.comparisonGlobal!==null||(c.type&31)!==0)return null;
 const a=Math.fround(value),b=c.comparison;if(!finite(a))return null; // FO76 native comparison operand is a float32.
 switch(c.type&224){case 0:return a===b;case 32:return a!==b;case 64:return a>b;case 96:return a>=b;case 128:return a<b;case 160:return a<=b;default:return null;}
}
/** Explicit theoretical condition inputs. Missing inputs stay unknown; no player state inferred. */
export interface NativeScenario {isPlayer?:boolean;isGhoul?:boolean;aiming?:boolean;moving?:boolean;wornKeywordIds?:string[];targetGunStateCode?:number}
export function nativeScenarioActivation(conditions:NativeCondition[],scenario:NativeScenario):boolean|null{
 assertSafeJson(conditions);assertSafeJson(scenario);
 requireValid(Object.entries(scenario).every(([k,v])=>['isPlayer','isGhoul','aiming','moving'].includes(k)?typeof v==='boolean':k==='wornKeywordIds'?Array.isArray(v)&&v.every(fid)&&new Set(v).size===v.length:k==='targetGunStateCode'?count(v):false),'Invalid native scenario');
 // Only conjunctions of supported literal conditions. OR/native alias/global
 // grouping is not interpreted; unknown is never inactive by default.
 if(conditions.some(c=>(c.type&31)!==0))return null;
 const bool=(v:boolean|undefined)=>v===undefined?null:v?1:0;
 const values=conditions.map(c=>{
  if(c.reference!==blank||c.parameter2!==blank||c.parameter3!==-1)return null;
  if(c.function===682&&c.runOn===0&&fid(c.parameter1)&&c.parameter1!==blank)return compareNativeCondition(c,scenario.wornKeywordIds===undefined?null:scenario.wornKeywordIds.includes(c.parameter1)?1:0);
  if(c.parameter1!==blank)return null;
  if(c.runOn===1&&c.function===738)return compareNativeCondition(c,scenario.targetGunStateCode??null);
  if(c.runOn!==0)return null;
  const v=c.function===828?bool(scenario.isPlayer):c.function===10017?bool(scenario.isGhoul):c.function===773?bool(scenario.aiming):c.function===25?bool(scenario.moving):null;
  return compareNativeCondition(c,v);
 });
 return values.includes(false)?false:values.includes(null)?null:true;
}
export function nativeMagnitudeResponse(conditions:NativeCondition[],scenario:NativeScenario,magnitude:number|null){
 requireValid(magnitude===null||finite(magnitude),'Invalid magnitude');const active=nativeScenarioActivation(conditions,scenario);
 return {active,magnitude:active===null?null:active?magnitude:0};
}
const props:Record<number,string>={0:'speedField',8:'criticalChargeBonusField',12:'capacityUnits',33:'minimumConeDegrees',34:'maximumConeDegrees',41:'maximumRecoilDegrees',42:'minimumRecoilDegrees',51:'projectilesField',76:'reloadSpeedField',79:'apCostField',84:'fullPowerSecondsField',90:'criticalDamageMultiplierField',106:'damageBonusMultiplierField',108:'weightMultiplierField'};
/** A single independent OMOD operation, on the same native field only. */
function directParameter(o:NativeOperation){
 if(!Object.hasOwn(props,o.property)||o.curve!==blank||o.value2!==0||![0,1].includes(o.type)||![1,2].includes(o.function))return null;
 if(o.type===0&&(o.function!==2||!Number.isSafeInteger(o.value)))return null;
 const operation=o.function===1?'multiply' as const:'add' as const;
 const parameter=o.function===1?1+o.value:o.value;
 if(!finite(parameter)||(operation==='multiply'&&parameter<0))return null;
 return {property:o.property,field:props[o.property],operation,parameter,record:o.record,offset:o.offset};
}
function validCondition(c:NativeCondition){return count(c.type)&&c.type<=255&&count(c.function)&&count(c.runOn)&&Number.isSafeInteger(c.parameter3)&&fid(c.parameter1)&&fid(c.parameter2)&&fid(c.reference)&&((c.type&4)!==0?c.comparison===null&&fid(c.comparisonGlobal):finite(c.comparison)&&c.comparisonGlobal===null)&&(c.tab===undefined||count(c.tab));}
function validateEffect(e:NativeEffect,c:EffectIdentity){
 requireValid(e.effectId===c.effectId&&e.formId===c.formId&&e.editorId===c.editorId&&e.slot===c.slot&&e.occurrences===c.occurrences&&e.attach===slots[c.slot]&&Object.hasOwn(targets,e.target)&&e.targetEditorId===targets[e.target]&&sha(e.recordHashes[e.formId])&&Object.keys(e.recordHashes).every(fid)&&Object.values(e.recordHashes).every(sha)&&Array.isArray(e.blockers),'Invalid native effect identity');
 requireValid(e.operations.length>0&&e.operations.every(o=>sha(e.recordHashes[o.record])&&count(o.offset)&&count(o.property)&&count(o.type)&&count(o.function)&&count(o.value1)&&count(o.value2)&&fid(o.curve)&&finite(o.value)&&(o.actorValueParameter===null||finite(o.actorValueParameter))&&(o.linkedFormId===null||fid(o.linkedFormId)))&&new Set(e.operations.map(o=>o.record+':'+o.offset)).size===e.operations.length,'Invalid native effect operation');
 requireValid(new Set(e.curves.map(c=>c.formId)).size===e.curves.length&&e.curves.every(c=>fid(c.formId)&&sha(c.recordSha256)&&sha(c.curveSha256)&&c.points.length>0&&c.points.every((p,i)=>finite(p.x)&&finite(p.y)&&(i===0||c.points[i-1].x<p.x))),'Invalid effect curve');
 requireValid(e.enchantments.every(en=>fid(en.formId)&&sha(en.sha256)&&e.operations.some(o=>o.property===65&&o.linkedFormId===en.formId)&&en.effects.every(m=>fid(m.magicEffectId)&&fid(m.actorValueId)&&fid(m.perkId)&&sha(m.sha256)&&finite(m.magnitude)&&m.conditions.every(validCondition)&&m.magicConditions.every(validCondition)&&(m.curveId===null||fid(m.curveId))&&(m.magnitudeActorValue===null||fid(m.magnitudeActorValue))))&&e.perks.every(p=>fid(p.formId)&&sha(p.sha256)&&e.enchantments.some(en=>en.effects.some(m=>m.perkId===p.formId))&&p.topConditions.every(validCondition)&&p.entries.every(en=>(en.floatParameter===null||finite(en.floatParameter))&&en.conditions.every(validCondition)&&en.parameters.every(v=>count(v.size)&&typeof v.raw==='string'&&v.raw.length===v.size*2&&/^[0-9a-f]*$/.test(v.raw)))),'Invalid enchantment/perk evidence');
}
function staticMatch(w:Weapon,e:NativeEffect){
 const target=w.keywords.includes(e.target),slot=w.attachPoints.includes(e.attach);
 // Base keyword presence is evidence only. Named exceptions, installed mods,
 // effect pools/FLST and COBJ legality are outside the cache.
 const keywordTouched=w.templateOperations.some(o=>o.property===31&&(o.function===0||o.value1===Number.parseInt(e.target,16)&&o.function===1));
 return {baseTargetMatch:target,baseSlotMatch:slot,staticReferenceMatch:target&&slot&&w.templateResolved&&!w.named&&!keywordTouched&&w.traceBlockers.length===0&&e.blockers.length===0,legalCompatibility:null};
}
function fieldValue(w:Weapon,p:number):number|null{
 switch(p){case 0:return w.raw.speed;case 8:return w.raw.criticalChargeBonus;case 12:return w.raw.weaponType===9?w.raw.capacityUnits:null;case 51:return w.raw.weaponType===9?w.raw.projectiles:null;case 76:return w.raw.reloadSpeed;case 79:return w.raw.apCost;case 84:return w.raw.fullPowerSeconds;case 90:return w.raw.criticalDamageMultiplier;case 106:return w.raw.damageMultiplier;default:return null;}
}
function projections(w:Weapon,e:NativeEffect){
 if(!staticMatch(w,e).staticReferenceMatch||w.raw.intrinsicFields.length)return [];
 // Only clean direct fields unchanged by the template, with a single numeric
 // operation in the entire legendary chain. No assumption about stacking.
 return e.operations.flatMap(o=>{const p=directParameter(o);if(!p||o.record!==e.formId||e.operations.filter(t=>t.property===o.property).length!==1||w.templateOperations.some(t=>t.property===o.property)||e.operations.some(t=>t.property===116))return [];
 const base=fieldValue(w,p.property);if(base===null||!nonnegative(base)||(p.property===12&&base===0)||([0,51,76,84].includes(p.property)&&base===0))return [];
 const value=applyNumericOperation(base,p.operation,p.parameter);if(!nonnegative(value)||([12,51].includes(p.property)&&!Number.isSafeInteger(value)))return [];
 return [{...p,base,value,delta:value-base}];});
}
function effectMechanics(e:NativeEffect){
 const direct=e.operations.filter(o=>!e.blockers.length&&o.record===e.formId&&e.operations.filter(t=>t.property===o.property).length===1).flatMap(o=>{const d=directParameter(o);return d?[d]:[]});
 const actorParameters=e.operations.filter(o=>o.property===94&&o.type===6&&o.function===2).map(o=>({record:o.record,offset:o.offset,actorValueId:o.linkedFormId,constant:o.curve===blank?o.actorValueParameter:null,curveId:o.curve===blank?null:o.curve}));
 // A single real magnitude source, not the duplicated UI description effect.
 // x is explicitly the native curve input, not a guessed player stat conversion.
 const curveResponses=e.enchantments.flatMap(en=>en.effects.filter(m=>[0,34].includes(m.archetype)&&!en.scripted&&!m.scripted&&!m.magicConditions.length&&!m.otherTags.length&&m.perkId===blank&&m.curveId!==null&&m.magnitudeActorValue!==null&&m.magnitudeFlags===1).flatMap(m=>{const c=e.curves.find(c=>c.formId===m.curveId);return c?[{magicEffectId:m.magicEffectId,actorValueId:m.actorValueId,inputActorValueId:m.magnitudeActorValue,curveId:c.formId,conditions:m.conditions,points:c.points.map(p=>({input:p.x,magnitude:exactEffectCurvePoint(c,p.x)})),scenarioExamples:[{id:'explicit-human-player-required-keywords',context:{isPlayer:true,isGhoul:false,wornKeywordIds:[...new Set(m.conditions.filter(c=>c.function===682&&c.comparison===1).map(c=>c.parameter1))]},inputs:[...new Set([c.points[0].x,c.points[Math.floor(c.points.length/2)].x,c.points[c.points.length-1].x,...(c.points.some(p=>p.x===1.5)?[1.5]:[])])].sort((a,b)=>a-b)},{id:'explicit-player-without-required-keywords',context:{isPlayer:true,isGhoul:false,wornKeywordIds:[]},inputs:[c.points[c.points.length-1].x]},{id:'unknown-context',context:{},inputs:[c.points[c.points.length-1].x]}].map(({id,context,inputs})=>({id,context,responses:inputs.map(input=>({input,...nativeMagnitudeResponse(m.conditions,context,exactEffectCurvePoint(c,input))}))}))}]:[];}));
 const constantResponses=e.enchantments.flatMap(en=>en.effects.filter(m=>[0,34].includes(m.archetype)&&!en.scripted&&!m.scripted&&!m.magicConditions.length&&!m.otherTags.length&&m.perkId===blank&&m.curveId===null&&m.magnitudeActorValue===null&&m.magnitudeFlags===0).map(m=>({magicEffectId:m.magicEffectId,actorValueId:m.actorValueId,magnitude:m.magnitude,conditions:m.conditions,scenarioExamples:[{id:'aiming-stationary-state4',context:{aiming:true,moving:false,targetGunStateCode:4}},{id:'not-aiming-moving-state0',context:{aiming:false,moving:true,targetGunStateCode:0}},{id:'unknown-context',context:{}}].map(({id,context})=>({id,context,...nativeMagnitudeResponse(m.conditions,context,m.magnitude)}))})));
 const perkParameters=e.perks.flatMap(p=>p.entries.filter(r=>r.kind===2&&r.floatParameter!==null).map(r=>({perkId:p.formId,entryPoint:r.entryPoint??null,function:r.function??null,parameter:r.floatParameter,conditions:r.conditions,topConditions:p.topConditions})));
 // FO76 EPFT=8, EPFD float with EPF3 actor-value reference. Only the
 // two observed entry-point/function pairs are evaluated, not AV acquisition.
 const actorValuePerkResponses=e.perks.flatMap(p=>p.entries.flatMap(r=>{
  if(p.scripted||p.topConditions.length||r.conditions.length||r.kind!==2||!((r.entryPoint===37&&r.function===14)||(r.entryPoint===189&&r.function===5)))return [];
  const get=(tag:string)=>r.parameters.filter(a=>a.tag===tag);const t=get('EPFT'),v=get('EPFD'),a=get('EPF3');
  if(t.length!==1||t[0].raw!=='08'||v.length!==1||v[0].size!==4||a.length!==1||a[0].size!==4||!/^([0-9a-f]{2}){4}$/.test(v[0].raw)||!/^([0-9a-f]{2}){4}$/.test(a[0].raw))return [];
  const bytes=(x:string)=>new DataView(Uint8Array.from(x.match(/../g)!.map(h=>parseInt(h,16))).buffer);
  const factor=bytes(v[0].raw).getFloat32(0,true),actorValueId=bytes(a[0].raw).getUint32(0,true).toString(16).toUpperCase().padStart(8,'0');if(!finite(factor))return [];
  const linkedInput=e.operations.filter(o=>o.property===94&&o.linkedFormId===actorValueId&&o.type===6&&o.function===2&&o.curve===blank&&o.actorValueParameter!==null);
  const inputs=linkedInput.length===1?[0,linkedInput[0].actorValueParameter!]:[0,1];
  return [{perkId:p.formId,entryPoint:r.entryPoint,function:r.function,actorValueId,factor,examples:inputs.map(input=>({input,parameter:applyNumericOperation(r.function===14?1:0,'add',applyNumericOperation(input,'multiply',factor))})),scope:'explicit native actor-value input; equipped actor-value total and stacking unknown'}];
 }));
 // The only supported health predicate is a single literal comparison on the
 // target condition tab of Mod Weapon DMG Bonus Mult. Global thresholds abstain.
 const healthScenarios=e.perks.flatMap(p=>p.entries.flatMap(r=>{const c=r.conditions[0];if(p.scripted||p.topConditions.length||r.kind!==2||r.entryPoint!==167||r.function!==2||r.floatParameter===null||r.conditions.length!==1||c.tab!==2||c.function!==430||c.runOn!==0||c.parameter1!==blank||c.parameter2!==blank||c.reference!==blank)return [];
 return [{perkId:p.formId,condition:c,examples:[0.25,0.4,0.6,0.75,1].map(targetHealthFraction=>{const active=compareNativeCondition(c,targetHealthFraction);return {targetHealthFraction,active,damageBonusMultiplierDelta:active===null?null:active?r.floatParameter:0};})}];}));
 return {effectId:e.effectId,occurrences:e.occurrences,nativeFormId:e.formId,direct,actorParameters,curveResponses,constantResponses,perkParameters,actorValuePerkResponses,healthScenarios,rawLinkedCurves:e.curves.map(c=>({curveId:c.formId,points:c.points})),grade:null,productionEligible:false,blockers:e.blockers};
}
export function evaluateEffectReferences(e:EffectEvidence,c:EffectCohort,b:BaseCohort){
 validateCohort(c,b);assertSafeJson(e);requireValid(e.schemaVersion===1&&e.status==='reference-only'&&e.productionEligible===false&&e.grade===null&&e.version==='1.7.28.16'&&e.sourceSha256==='d60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed'&&e.archiveSha256==='e950f3db3fce2dd8c86383c31206d0ac7840f7236bf9ab520261ef07c102b606'&&e.schemaSource.commit==='063dd7521543617a84bfb998fe2664d6ed3aa59a'&&e.schemaSource.fo76Blob==='bb9291f21342197a56045a8586374fb5278fb8ce'&&e.schemaSource.commonBlob==='babc72f79b408c8be1909afb4a1c7f5e6c6c0fb5'&&Object.keys(e.snapshotHashes).length===7&&Object.entries(PINS).every(([k,v])=>e.snapshotHashes[k]===v)&&e.effects.length===44&&e.weapons.length===27,'Invalid native effect snapshot scope');
 const effects=new Map(e.effects.map(x=>[x.effectId,x])),weapons=new Map(e.weapons.map(x=>[x.equipmentId,x]));
 requireValid(effects.size===44&&weapons.size===27,'Duplicate native identities');
 for(const r of c.effects){const native=effects.get(r.effectId);requireValid(native,'Missing effect');validateEffect(native,r);}
 for(const r of b.records){const w=weapons.get(r.equipmentId);requireValid(w&&w.level===r.level&&w.formId===r.formId&&w.named===Boolean(r.namedMod)&&sha(w.sha256)&&w.keywords.every(fid)&&w.attachPoints.every(fid)&&[w.raw.capacityUnits,w.raw.weaponType].every(count)&&[w.raw.speed,w.raw.reloadSpeed,w.raw.apCost,w.raw.fullPowerSeconds].every(nonnegative)&&[w.raw.projectiles,w.raw.damageMultiplier,w.raw.criticalDamageMultiplier,w.raw.criticalChargeBonus].every(n=>n===null||nonnegative(n)),'Invalid native base identity/fields');}
 const mechanics=c.effects.map(r=>effectMechanics(effects.get(r.effectId)!));
 const occurrences=c.occurrences.map(o=>{const w=weapons.get(o.equipmentId)!,f=effects.get(o.effectId)!;return {...o,...staticMatch(w,f),projections:projections(w,f),grade:null,ownedConfigurationResolved:false,productionEligible:false};});
 const tally=(filter:(o:typeof occurrences[number])=>boolean)=>occurrences.filter(filter).reduce((n,o)=>n+o.count,0);
 const metric=(filter:(m:typeof mechanics[number])=>boolean)=>({effects:mechanics.filter(filter).length,occurrences:mechanics.filter(filter).reduce((n,m)=>n+m.occurrences,0)});
 const result={schemaVersion:1,status:'reference-only',productionEligible:false,grade:null,version:e.version,sourceSha256:e.sourceSha256,archiveSha256:e.archiveSha256,schemaSource:e.schemaSource,snapshotHashes:e.snapshotHashes,coverage:{identity:{effects:44,occurrences:150},rawTargetAndSlot:tally(o=>o.baseTargetMatch&&o.baseSlotMatch),staticReferenceMatches:tally(o=>o.staticReferenceMatch),directParameters:metric(m=>m.direct.length>0),actorValueParameters:metric(m=>m.actorParameters.length>0),curveResponses:metric(m=>m.curveResponses.length>0),constantResponses:metric(m=>m.constantResponses.length>0),numericPerkParameters:metric(m=>m.perkParameters.length>0),isolatedNumericEvidence:metric(m=>m.direct.length+m.actorParameters.length+m.curveResponses.length+m.constantResponses.length+m.perkParameters.length+m.actorValuePerkResponses.length>0),actorValuePerkResponses:metric(m=>m.actorValuePerkResponses.length>0),directFieldProjections:tally(o=>o.projections.length>0),fourthStarCurveOccurrences:mechanics.filter(m=>m.effectId.startsWith('effect:w:4:')&&m.curveResponses.length).reduce((n,m)=>n+m.occurrences,0),verifiedCompatibility:0,reviewedReferenceGrades:0,definitiveOwnedGrades:0,provisionalOwnedGrades:0},mechanics,occurrences,limitations:['Native parameters and independent field projections only; no complete roll grade or owned stat reapplication.','Target keyword and attach point match are not full legality; named templates, effect pools and crafting restrictions remain unresolved.','Exact curve inputs are native actor-value coordinates, not inferred character state; no interpolation or clamping. UI-only magnitude duplicates are not summed.','No total damage from Two Shot projectile and damage bonus operations; no second magazine multiplier from the Quad ammo-health perk.','Unknown GLOB thresholds, AVIF definitions, spell payloads, runtime timing, stacking and installed mods remain unknown.']};assertSafeJson(result);return result;
}
