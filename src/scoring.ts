import type {Grade,GradeAssessment,ScoreRange,Status,ConfidenceBand,Unit} from './intelligence-types.js';
import {units} from './intelligence-types.js';
import {assertSafeJson,finite,id,requireValid,ordered,strings} from './foundation-validation.js';
export interface Benchmark{ id:string;contextId:string;methodologyId:string;gameVersion:string;metric:string;unit:Unit;lower:number;upper:number;direction:'higher'|'lower';evidenceIds:string[];status:Status }
export interface Criterion{ id:string;weight:number;critical:boolean;applicable:boolean;range:ScoreRange|null;status:Status;evidenceIds:string[];sourceIds:string[];ruleIds:string[];assumptions:string[] }
export interface ScoreContext{contextId:string;methodologyId:string;boundedGradeApproved:boolean;configurationComplete:boolean;benchmarkValidated:boolean}
const clamp=(n:number)=>Math.min(100,Math.max(0,n));
export function gradeFor(score:number):Grade{requireValid(finite(score)&&score>=0&&score<=100,'Invalid normalized score');return score>=90?'S':score>=75?'A':score>=60?'B':score>=40?'C':'D';}
/** Pure descriptive linear position. This is arithmetic, not benchmark approval. */
export function linearPosition(value:number,lower:number,upper:number,direction:'higher'|'lower'):number{
 requireValid([value,lower,upper].every(finite)&&upper>lower&&finite(upper-lower)&&['higher','lower'].includes(direction),'Invalid linear position');
 return clamp(100*((direction==='higher'?(value-lower):(upper-value))/(upper-lower)));
}
export function normalizeMetric(value:number,unit:Unit,b:Benchmark,scope:{contextId:string;methodologyId:string;gameVersion:string}):number{
 assertSafeJson(b);requireValid(id(b.id)&&id(b.metric)&&units.includes(b.unit)&&finite(b.lower)&&finite(b.upper)&&b.upper>b.lower&&Number.isFinite(b.upper-b.lower)&&['higher','lower'].includes(b.direction)&&b.status==='verified'&&strings(b.evidenceIds)&&b.evidenceIds.length>0,'Invalid/unverified benchmark');
 requireValid(finite(value)&&unit===b.unit&&b.contextId===scope.contextId&&b.methodologyId===scope.methodologyId&&b.gameVersion===scope.gameVersion,'Metric scope or unit mismatch');
 return linearPosition(value,b.lower,b.upper,b.direction);
}
export function unknownGrade(contextId:string,methodologyId:string,reason:string):GradeAssessment{return {grade:null,score:null,scoreRange:null,status:'unknown',confidenceBand:'unknown',coverage:null,contextId,methodologyId,evidenceIds:[],sourceIds:[],ruleIds:[],reasons:[reason],assumptions:[],missingKnowledge:[reason]};}
export function scoreCriteria(criteria:readonly Criterion[],ctx:ScoreContext):GradeAssessment{
 assertSafeJson(criteria);assertSafeJson(ctx);requireValid(id(ctx.contextId)&&id(ctx.methodologyId)&&['boundedGradeApproved','configurationComplete','benchmarkValidated'].every(k=>typeof ctx[k as keyof ScoreContext]==='boolean'),'Invalid score context');
 requireValid(criteria.length>0&&new Set(criteria.map(c=>c.id)).size===criteria.length,'Empty or duplicate criteria');
 for(const c of criteria){requireValid(id(c.id)&&finite(c.weight)&&c.weight>0&&typeof c.critical==='boolean'&&typeof c.applicable==='boolean'&&['verified','partial','provisional','conflicting','stale','unknown','not_applicable'].includes(c.status)&&[c.evidenceIds,c.sourceIds,c.ruleIds,c.assumptions].every(strings),'Invalid criterion');if(c.range!==null)requireValid(finite(c.range.minimum)&&finite(c.range.maximum)&&c.range.minimum>=0&&c.range.maximum<=100&&c.range.minimum<=c.range.maximum,'Invalid score interval');requireValid(c.applicable===(c.status!=='not_applicable'),'Applicability mismatch');if(c.status==='verified')requireValid(c.range!==null&&c.evidenceIds.length>0&&c.sourceIds.length>0,'Verified metric lacks evidence');}
 requireValid(Math.abs(criteria.reduce((s,c)=>s+c.weight,0)-100)<1e-9,'Weights must total 100');
 const active=criteria.filter(c=>c.applicable).sort((a,b)=>a.id<b.id?-1:1);const result=unknownGrade(ctx.contextId,ctx.methodologyId,'Insufficient supported criteria');
 if(!active.length)return {...result,status:'not_applicable',reasons:['No applicable criteria'],missingKnowledge:[]};
 const supported=(c:Criterion)=>c.status==='verified'&&c.range!==null;
 const total=active.reduce((s,c)=>s+c.weight,0);let lo=0,hi=0,known=0;const missing:string[]=[];
 for(const c of active){const usable=supported(c)||((c.status==='partial'||c.status==='provisional')&&c.range!==null&&c.evidenceIds.length>0&&c.sourceIds.length>0);const range=usable?c.range!: {minimum:0,maximum:100};lo+=c.weight*range.minimum/total;hi+=c.weight*range.maximum/total;if(supported(c))known+=c.weight;else missing.push(c.id);}
 lo=clamp(lo);hi=clamp(hi);const critical=active.some(c=>c.critical&&!supported(c));const conflict=active.some(c=>c.status==='conflicting');const stale=active.some(c=>c.status==='stale');const ready=ctx.configurationComplete&&ctx.benchmarkValidated&&!critical&&!conflict&&!stale;
 const point=ready&&known===total&&lo===hi;const bounded=ready&&ctx.boundedGradeApproved&&gradeFor(lo)===gradeFor(hi);
 const status:Status=conflict?'conflicting':stale?'stale':point?'verified':known===0?'unknown':'partial';const confidenceBand:ConfidenceBand=point?(active.some(c=>c.assumptions.length)?'moderate':'high'):bounded?'moderate':known>0?'low':'unknown';
 return {...result,grade:point||bounded?gradeFor(lo):null,score:point?lo:null,scoreRange:known>0||active.some(c=>c.range!==null&&(c.status==='partial'||c.status==='provisional')&&c.evidenceIds.length&&c.sourceIds.length)?{minimum:lo,maximum:hi}:null,status,confidenceBand,coverage:known/total,evidenceIds:ordered(active.flatMap(c=>c.evidenceIds)),sourceIds:ordered(active.flatMap(c=>c.sourceIds)),ruleIds:ordered(active.flatMap(c=>c.ruleIds)),assumptions:ordered(active.flatMap(c=>c.assumptions)),missingKnowledge:[...missing,...(!ctx.configurationComplete?['configuration']:[]),...(!ctx.benchmarkValidated?['benchmark']:[])],reasons:[point?'Complete supported point score':bounded?'Approved same-grade bounds':'No definitive score',...(critical?['Critical criterion unresolved']:[])]};
}
