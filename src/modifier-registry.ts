import {applyNumericOperation,evaluateCondition,type Condition,type Context} from './mechanics.js';
import {finite,requireValid} from './foundation-validation.js';

export type Operation='add'|'multiply'|'replace'|'cap_min'|'cap_max';
export type StatUnit='damage'|'seconds'|'attacks/second'|'rounds'|'ratio'|'flag';
export interface Rule {
 id:string; nativeProperty:number|null; nativeType:number|null; nativeFunction:number|null;
 operation:Operation; target:string; unit:StatUnit; stage:number;
 interpretation:string; evidence:string; limitations:string; parameterUnit?:StatUnit; condition?:Condition;
}
export interface NumericOperation {id:string;rule:Rule;value:number}
export interface Statistic {value:number|null;unit:StatUnit}
export interface TraceEntry {id:string;target:string;status:'applied'|'inactive'|'unknown';before:number|null;after:number|null;evidence:string}
export function evaluateOperations(base:Readonly<Record<string,Statistic>>, operations:readonly NumericOperation[], context:Context={}) {
 const stats=structuredClone(base),trace:TraceEntry[]=[],blockers:string[]=[];
 const seen=new Set<string>(), stages=new Set<string>();
 const ordered=[...operations].sort((a,b)=>a.rule.stage-b.rule.stage || a.id.localeCompare(b.id,'en'));
 for(const op of ordered){
  const r=op.rule,s=stats[r.target];
  requireValid(typeof op.id==='string'&&op.id.length>0&&finite(op.value)&&Number.isSafeInteger(r.stage)&&r.stage>=0&&!!r.evidence&&!!r.interpretation&&!!r.limitations,'Invalid operation');
  requireValid(!seen.has(op.id),'Duplicate operation');seen.add(op.id);
  const stage=JSON.stringify([r.stage,r.target]);
  requireValid(!stages.has(stage),'Ambiguous operation order');stages.add(stage);
  requireValid(!!s&&s.unit===r.unit&&(r.operation!=='multiply'||r.parameterUnit==='ratio'),'Incompatible unit');
  const truth=r.condition?evaluateCondition(r.condition,context):true;
  const before=s.value;
  if(truth===false){trace.push({id:op.id,target:r.target,status:'inactive',before,after:before,evidence:r.evidence});continue;}
  if(truth===null||before===null){s.value=null;blockers.push(op.id);trace.push({id:op.id,target:r.target,status:'unknown',before,after:null,evidence:r.evidence});continue;}
  requireValid(finite(before),'Invalid base statistic');
  const after=applyNumericOperation(before,r.operation,op.value);
  requireValid(finite(after),'Nonfinite result');s.value=after;
  trace.push({id:op.id,target:r.target,status:'applied',before,after,evidence:r.evidence});
 }
 return {stats,trace,blockers,productionEligible:false as const};
}
export function exactCurvePoint(points:readonly {x:number;y:number}[],x:number):number|null{
 requireValid(finite(x)&&points.every((p,i)=>finite(p.x)&&finite(p.y)&&(i===0||p.x>points[i-1].x)),'Invalid curve');
 return points.find(p=>p.x===x)?.y??null;
}
export interface NativeOperand {record:string;offset:number;property:number;type:number;function:number;value:number;value1Raw:number;value2Raw:number}
export interface NativeRule {property:number;type:number;fn:number;target:string;unit:StatUnit;interpretation:string}
const nativeRules:readonly NativeRule[]=[
 {property:0,type:1,fn:0,target:'attack_speed',unit:'ratio',interpretation:'historical speed replacement'},
 {property:0,type:1,fn:1,target:'attack_speed',unit:'ratio',interpretation:'historical relative speed adjustment'},
 {property:4,type:1,fn:1,target:'attack_delay',unit:'seconds',interpretation:'relative delay adjustment'},
 {property:12,type:1,fn:1,target:'capacity',unit:'rounds',interpretation:'relative capacity adjustment'},
 {property:25,type:2,fn:0,target:'automatic',unit:'flag',interpretation:'automatic flag replacement'},
 {property:28,type:1,fn:1,target:'damage',unit:'damage',interpretation:'relative damage adjustment'},
 {property:76,type:1,fn:1,target:'reload',unit:'seconds',interpretation:'relative reload speed adjustment'},
 {property:106,type:1,fn:2,target:'damage',unit:'ratio',interpretation:'historical additive damage bonus'},
];
/** Classify decoded operands for the historical direct ranged model.
 * Typed channel, ammo and enchantment operands require separate scope validation. */
export function classifyNativeOperand(o:NativeOperand):NativeRule|null{
 if(!o||!finite(o.value)||!Number.isSafeInteger(o.offset)||o.offset<0||!/^[0-9A-F]{8}$/.test(o.record))return null;
 const rule=nativeRules.find(r=>r.property===o.property&&r.type===o.type&&r.fn===o.function);
 if(rule){
  if(o.property===25)return o.value===1&&o.value1Raw===1&&o.value2Raw===1?{...rule}:null;
  const b=BufferlessFloatBits(o.value);
  if(b!==o.value1Raw||!(o.value2Raw===0||o.property===106&&o.value2Raw===b))return null;
  if(o.property===0&&o.function===0?o.value<=0:o.value<=-1||o.value>3)return null;
  return {...rule};
 }
 // Exact historical non-direct operands. Their semantics remain in projectCycle.
 const scoped=(o.property===61&&o.type===4&&o.function===0&&o.value===o.value1Raw&&o.value2Raw===1)||
 (o.property===65&&o.type===4&&o.function===2&&[0x7b23c8,0x1f4425].includes(o.value)&&o.value2Raw===1)||
 (o.property===77&&o.type===6&&o.function===1&&o.record==='0080FC13'&&[395905,395906,395907,395908,395909].includes(o.value1Raw)&&o.value2Raw===0xbe99999a)||
 (o.property===80&&o.type===4&&o.function===0&&o.value===o.value1Raw&&o.value2Raw===1)||
 (o.property===94&&o.type===6&&o.function===2&&((['00524411','00524412'].includes(o.record)&&o.value1Raw===0x97341&&o.value2Raw===0x41c80000)||(o.record==='004709B1'&&o.value1Raw===0x58d36&&o.value2Raw===0x42820000)||(o.record==='006B90D2'&&o.value1Raw===0x58d36&&o.value2Raw===0x42480000)));
 return scoped?{property:o.property,type:o.type,fn:o.function,target:'scoped_native',unit:'ratio',interpretation:'requires family-specific validation'}:null;
}
function BufferlessFloatBits(n:number){const v=new DataView(new ArrayBuffer(4));v.setFloat32(0,n,true);return v.getUint32(0,true);}
export function inspectNativeOperations(ops:readonly NativeOperand[]){
 const seen=new Set<string>(),trace:{source:string;property:number;target:string;interpretation:string}[]=[],blockers:string[]=[];
 for(const o of ops){
  const source=o.record+':'+o.offset;
  if(seen.has(source)){blockers.push('duplicate:'+source);continue;}seen.add(source);
  const r=classifyNativeOperand(o);
  if(!r){blockers.push('unsupported:'+source+':'+o.property);continue;}
  trace.push({source,property:o.property,target:r.target,interpretation:r.interpretation});
 }
 return {trace,blockers};
}
