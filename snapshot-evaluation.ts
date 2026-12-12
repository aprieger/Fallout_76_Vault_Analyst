import type {Item} from './importer.js';
import type {BuildProfile} from './builds.js';
import type {EvaluationContext,EvaluationKnowledge,UserPreferences,ItemEvaluation} from './evaluation.js';
import {createEvaluationEngine} from './evaluation.js';
import type {EvaluationRuleset} from './rules.js';
import {assertSafeJson,requireValid,id} from './foundation-validation.js';
export interface SnapshotInput{items:Item[];profiles:BuildProfile[];preferences:UserPreferences;context:EvaluationContext;knowledge:EvaluationKnowledge;rules:EvaluationRuleset}
export interface EvaluationRun{schemaVersion:2;id:string;trigger:'import'|'manual'|'legacy';evaluatedAt:string;inputHash:string;outputHash:string;knowledgeHash:string;evaluatorVersion:string;versions:Record<string,string>;evaluations:ItemEvaluation[];context:EvaluationContext;profiles:BuildProfile[];preferences:UserPreferences}
/** Canonical JSON; arrays preserve semantic order. No clock, IO or random IDs. */
export function canonicalJson(v:unknown):string{assertSafeJson(v);const encode=(x:unknown):string=>Array.isArray(x)?'['+x.map(encode).join(',')+']':x!==null&&typeof x==='object'?'{'+Object.entries(x).sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>JSON.stringify(k)+':'+encode(v)).join(',')+'}':JSON.stringify(x);return encode(v);}
export function evaluateItems(items:readonly Item[],profiles:BuildProfile[],preferences:UserPreferences,context:EvaluationContext,engine:ReturnType<typeof createEvaluationEngine>):ItemEvaluation[]{
 requireValid(items.every(i=>id(i.id))&&new Set(items.map(i=>i.id)).size===items.length,'Duplicate or invalid item ID');
 return items.map(i=>engine.evaluateItem(i,profiles,preferences,context));
}
export function evaluateSnapshot(input:SnapshotInput):ItemEvaluation[]{const items=[...input.items].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);return evaluateItems(items,input.profiles,input.preferences,input.context,createEvaluationEngine(input.knowledge,input.rules));}
/** Hashing supplied by caller (Node SHA-256); no persistence or state migration in 7.1. */
export function createEvaluationRun(input:SnapshotInput,runId:string,trigger:'import'|'manual',hash:(canonical:string)=>string):EvaluationRun{
 requireValid(id(runId)&&['import','manual'].includes(trigger),'Invalid run metadata');const normalized={...input,items:[...input.items].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)};
 // Older matching records may contain optional undefined fields; normalize via JSON serialization.
 const evaluations=evaluateSnapshot(normalized);const digest=(v:unknown)=>{const h=hash(canonicalJson(JSON.parse(JSON.stringify(v))));requireValid(/^[a-f0-9]{64}$/.test(h),'Invalid SHA-256 digest');return h;};
 const versions={catalog:input.rules.catalogRevision,mechanics:input.rules.mechanicsRevision,compatibility:input.rules.compatibilityRevision,archetypes:input.rules.archetypeRevision,synergies:input.rules.synergyRevision,ratings:input.rules.ratingsRevision,assessments:input.rules.assessmentRevision,ruleset:input.rules.version};
 return structuredClone({schemaVersion:2,id:runId,trigger,evaluatedAt:input.context.evaluatedAt,inputHash:digest({...normalized,evaluatorVersion:'7.3-weapon-preview'}),outputHash:digest(evaluations),knowledgeHash:digest({knowledge:input.knowledge,rules:input.rules}),evaluatorVersion:'7.3-weapon-preview',versions,evaluations,context:input.context,profiles:input.profiles,preferences:input.preferences});
}
