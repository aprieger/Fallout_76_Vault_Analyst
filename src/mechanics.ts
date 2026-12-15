import type {Claim,ObservedStat,Unit} from './intelligence-types.js';
import {units} from './intelligence-types.js';
import {assertSafeJson,record,id,strings,finite,requireValid,ordered} from './foundation-validation.js';
export type Truth=boolean|null;
const contextTypes={healthBand:'string',vats:'boolean',targetStatus:'string',targetType:'string',weaponMode:'string',durability:'number',capsBand:'string',team:'boolean',mutationState:'string',ghoulState:'boolean',stacks:'number'} as const;
type ContextKey=keyof typeof contextTypes;
export type Context=Partial<Record<ContextKey,string|number|boolean|null>>&{tags?:string[]|null};
export type Condition={op:'all'|'any';children:Condition[]}|{op:'not';child:Condition}|{op:'eq';key:ContextKey;value:string|number|boolean}|{op:'gte'|'lte';key:ContextKey;value:number}|{op:'hasTag';tag:string};
export function validateCondition(c:unknown,depth=0):asserts c is Condition{
 requireValid(depth<=16&&record(c),'Invalid condition/depth');
 if(c.op==='all'||c.op==='any'){requireValid(Array.isArray(c.children)&&c.children.length>0&&c.children.length<=64,'Invalid condition children');for(const child of c.children)validateCondition(child,depth+1);}
 else if(c.op==='not')validateCondition(c.child,depth+1);
 else if(c.op==='hasTag')requireValid(id(c.tag),'Invalid tag');
 else {requireValid(['eq','gte','lte'].includes(String(c.op))&&typeof c.key==='string'&&Object.hasOwn(contextTypes,c.key),'Unknown condition operator/key');const type=contextTypes[c.key as ContextKey];requireValid(typeof c.value===type&&(type!=='number'||finite(c.value))&&(c.op==='eq'||type==='number'),'Invalid condition operand');}
}
export function evaluateCondition(c:Condition,context:Context):Truth{
 assertSafeJson(c);assertSafeJson(context);validateCondition(c);for(const [key,v] of Object.entries(context)){if(key==='tags'){requireValid(v===null||strings(v),'Invalid tags');continue;}requireValid(Object.hasOwn(contextTypes,key)&&(v===null||typeof v===contextTypes[key as ContextKey]),'Invalid context');}
 const walk=(n:Condition):Truth=>{switch(n.op){case 'all':{const t=n.children.map(walk);return t.includes(false)?false:t.includes(null)?null:true;}case 'any':{const t=n.children.map(walk);return t.includes(true)?true:t.includes(null)?null:false;}case 'not':{const t=walk(n.child);return t===null?null:!t;}case 'hasTag':return context.tags==null?null:context.tags.includes(n.tag);default:{const v=context[n.key];if(v==null)return null;if(n.op==='eq')return v===n.value;if(typeof v!=='number')throw Error('Invalid numeric context');return n.op==='gte'?v>=n.value:v<=n.value;}}};return walk(c);
}
export interface ModifierRule{id:string;subjectId:string;targetStat:string;conditionId:string|null;parameterClaimId:string;operation:'add'|'multiply'|'replace'|'cap_min'|'cap_max';stageId:string;stackingGroup:string|null;stackingPolicy:'sum'|'product'|'max'|'exclusive'|'custom_verified';limitClaimId:string|null;evidenceIds:string[]}
/**
 * Arithmetic only: does not verify any evidence or authorize scoring.
 * The reviewed modifier path validates claims, conditions and stacking before calling this.
 */
export function applyNumericOperation(value:number,operation:ModifierRule['operation'],parameter:number):number{
 switch(operation){
 case 'add':return value+parameter;
 case 'multiply':return value*parameter;
 case 'replace':return parameter;
 case 'cap_min':return Math.max(value,parameter);
 case 'cap_max':return Math.min(value,parameter);
 default:throw Error('Unsupported numeric operation');
 }
}
export interface MechanicalModel{schemaVersion:1;revision:string;gameVersion:string;scopeId:string;methodologyId:string;stageIds:string[];statUnits:Record<string,Unit>;conditions:{id:string;condition:Condition}[];claims:Claim<number>[];rules:ModifierRule[]}
export interface MechanicalScope{gameVersion:string;scopeId:string;methodologyId:string;asOf:string;maxAgeDays:number;sourceIds:string[];subjectIds:string[];/** Only a validated exact-reference adapter may extend the primary scope. */claimScopeIds?:string[]}
const timestamp=(s:unknown):s is string=>typeof s==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(s)&&Number.isFinite(Date.parse(s));
function index<T extends {id:string}>(list:T[]):Map<string,T>{requireValid(Array.isArray(list),'Expected array');const m=new Map<string,T>();for(const x of list){requireValid(record(x)&&id(x.id)&&!m.has(x.id),'Invalid/duplicate ID');m.set(x.id,x);}return m;}
export function validateMechanicalModel(m:MechanicalModel,s:MechanicalScope):void{
 assertSafeJson(m);assertSafeJson(s);requireValid(m.schemaVersion===1&&id(m.revision)&&id(m.gameVersion)&&id(m.scopeId)&&id(m.methodologyId)&&m.gameVersion===s.gameVersion&&m.scopeId===s.scopeId&&m.methodologyId===s.methodologyId&&timestamp(s.asOf)&&finite(s.maxAgeDays)&&s.maxAgeDays>0&&strings(s.sourceIds)&&strings(s.subjectIds)&&strings(m.stageIds)&&m.stageIds.length>0&&record(m.statUnits),'Invalid model scope');
 for(const [k,u] of Object.entries(m.statUnits))requireValid(id(k)&&units.includes(u),'Invalid registered statistic');
 const allowedScopes=s.claimScopeIds??[s.scopeId];requireValid(strings(allowedScopes)&&allowedScopes.includes(s.scopeId)&&allowedScopes.length<=5,'Invalid registered claim subscopes');
 const claims=index(m.claims),conditions=index(m.conditions);index(m.rules);for(const c of m.conditions)validateCondition(c.condition);
 for(const c of m.claims){requireValid(s.subjectIds.includes(c.subjectId)&&id(c.property)&&finite(c.value)&&c.unit!==null&&units.includes(c.unit)&&allowedScopes.includes(c.scopeId)&&c.gameVersion===m.gameVersion&&c.methodologyId===m.methodologyId&&id(c.rationale)&&strings(c.sourceIds)&&c.sourceIds.every(x=>s.sourceIds.includes(x))&&strings(c.lineageIds)&&strings(c.dependencyIds)&&['verified','partial','provisional','conflicting','stale','unknown','not_applicable'].includes(c.status)&&['pending','approved','rejected'].includes(c.reviewStatus)&&(c.verifiedAt===null||timestamp(c.verifiedAt)),'Invalid claim');if(c.reviewStatus==='approved')requireValid(c.sourceIds.length&&c.lineageIds.length&&timestamp(c.verifiedAt),'Approved claim lacks evidence');}
 const visiting=new Set<string>(),done=new Set<string>();const visit=(key:string,depth=0)=>{requireValid(depth<=128,'Claim dependency depth exceeded');requireValid(!visiting.has(key),'Claim dependency cycle');if(done.has(key))return;const c=claims.get(key);requireValid(c,'Unknown claim dependency');visiting.add(key);for(const d of c.dependencyIds)visit(d,depth+1);visiting.delete(key);done.add(key);};for(const c of m.claims)visit(c.id);
 const approved=m.claims.filter(c=>c.reviewStatus==='approved'&&c.status==='verified');for(const c of approved)requireValid(!approved.some(d=>d.id!==c.id&&d.subjectId===c.subjectId&&d.property===c.property&&(d.value!==c.value||d.unit!==c.unit)),'Conflicting approved claims');
 const groups=new Map<string,ModifierRule[]>();for(const r of m.rules){const c=claims.get(r.parameterClaimId);requireValid(s.subjectIds.includes(r.subjectId)&&Object.hasOwn(m.statUnits,r.targetStat)&&m.stageIds.includes(r.stageId)&&c&&c.subjectId===r.subjectId&&(r.conditionId===null||conditions.has(r.conditionId))&&['add','multiply','replace','cap_min','cap_max'].includes(r.operation)&&['sum','product','max','exclusive','custom_verified'].includes(r.stackingPolicy)&&(r.stackingGroup===null||id(r.stackingGroup))&&strings(r.evidenceIds)&&r.evidenceIds.length>0&&r.evidenceIds.every(x=>claims.has(x)),'Invalid modifier rule/reference');requireValid(c.unit===(r.operation==='multiply'?'ratio':m.statUnits[r.targetStat]),'Incompatible modifier unit');if(r.limitClaimId!==null){const l=claims.get(r.limitClaimId);requireValid(l&&l.subjectId===r.subjectId&&l.unit===c.unit,'Invalid limit claim');}requireValid(r.stackingPolicy!=='custom_verified','Custom stacking not implemented');requireValid(r.stackingPolicy!=='sum'||r.operation==='add','Sum requires add');requireValid(r.stackingPolicy!=='product'||r.operation==='multiply','Product requires multiply');const key=JSON.stringify([r.stageId,r.targetStat]);const g=groups.get(key)??[];g.push(r);groups.set(key,g);}
 for(const g of groups.values()){if(g.length<2)continue;const r=g[0];requireValid(r.stackingGroup!==null&&g.every(x=>x.stackingGroup===r.stackingGroup&&x.operation===r.operation&&x.stackingPolicy===r.stackingPolicy&&x.limitClaimId===r.limitClaimId)&&r.operation!=='replace','Ambiguous stage ordering/stacking');}
}
/** Only clean base observations and current approved claims can drive modifiers. */
export function applyModifiers(base:ObservedStat,m:MechanicalModel,s:MechanicalScope,context:Context,subjectIds:readonly string[]):{value:number|null;ruleIds:string[];evidenceIds:string[];missingKnowledge:string[]}{
 validateMechanicalModel(m,s);assertSafeJson(base);assertSafeJson(context);requireValid(strings(subjectIds)&&subjectIds.every(x=>s.subjectIds.includes(x))&&Object.hasOwn(m.statUnits,base.key)&&m.statUnits[base.key]===base.unit,'Invalid base scope');
 const missing:string[]=[],rules:string[]=[],evidence:string[]=[];const result=(value:number|null)=>({value,ruleIds:ordered(rules),evidenceIds:ordered(evidence),missingKnowledge:ordered(missing)});
 if(base.origin!=='canonical_base'||base.adjustmentState!=='unmodified'||!finite(base.value)||!strings(base.evidenceIds)||!base.evidenceIds.length){missing.push('clean_base');return result(null);}
 const claims=index(m.claims);const cached=new Map<string,boolean>();const current=(key:string):boolean=>{if(cached.has(key))return cached.get(key)!;const c=claims.get(key)!;const valid=c.status==='verified'&&c.reviewStatus==='approved'&&c.verifiedAt!==null&&Date.parse(c.verifiedAt)<=Date.parse(s.asOf)&&Date.parse(s.asOf)-Date.parse(c.verifiedAt)<=s.maxAgeDays*86400000&&c.dependencyIds.every(current);cached.set(key,valid);return valid;};
 if(!base.evidenceIds.every(x=>claims.has(x)&&current(x))||!base.evidenceIds.some(x=>{const c=claims.get(x)!;return c.scopeId===m.scopeId&&c.property===base.key&&c.unit===base.unit&&c.value===base.value&&subjectIds.includes(c.subjectId);})){missing.push('base_evidence');return result(null);}evidence.push(...base.evidenceIds);
 let value=base.value;for(const stage of m.stageIds){const active:ModifierRule[]=[];for(const r of m.rules.filter(r=>r.stageId===stage&&r.targetStat===base.key&&subjectIds.includes(r.subjectId)).sort((a,b)=>a.id<b.id?-1:1)){const t=r.conditionId===null?true:evaluateCondition(m.conditions.find(c=>c.id===r.conditionId)!.condition,context);if(t===false)continue;if(t===null){missing.push(r.conditionId!);continue;}const ids=[r.parameterClaimId,...r.evidenceIds,...(r.limitClaimId?[r.limitClaimId]:[])];if(!ids.every(current)){missing.push(...ids.filter(x=>!current(x)));continue;}active.push(r);evidence.push(...ids);rules.push(r.id);}
 if(missing.length)return result(null);if(!active.length)continue;const r=active[0];if(r.stackingPolicy==='exclusive'&&active.length>1){missing.push('exclusive_stack_conflict');return result(null);}const values=active.map(x=>claims.get(x.parameterClaimId)!.value);let p=r.stackingPolicy==='sum'?values.reduce((a,b)=>a+b,0):r.stackingPolicy==='product'?values.reduce((a,b)=>a*b,1):Math.max(...values);if(r.limitClaimId)p=Math.min(p,claims.get(r.limitClaimId)!.value);value=applyNumericOperation(value,r.operation,p);if(!finite(value)){missing.push('nonfinite_result');return result(null);}}
 return result(value);
}
