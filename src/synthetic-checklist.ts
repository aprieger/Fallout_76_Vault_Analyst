/** Test harness only: synthetic fixture policy, never import from a production workflow. */
import {evaluateSyntheticPolicy,type PolicyInput} from './recommendations.js';
import type {EvaluationRuleset} from './rules.js';
import type {EntryStatus} from './optimization.js';
export interface SyntheticEntry {id:string;status:EntryStatus;fingerprint:string;reason:string|null}
export function syntheticTransition(entry:SyntheticEntry|null,id:string,input:PolicyInput,rules:EvaluationRuleset,action:'add'|'review'|'confirm'|'complete'|'skip'|'remove'|'revalidate'):SyntheticEntry {
 if(!id.startsWith('synthetic-fixture:')||!rules.version.startsWith('synthetic-')||!rules.syntheticScrapEnabled||rules.productionScrapEnabled!==false)throw Error('Synthetic fixtures only');
 const eligible=evaluateSyntheticPolicy(input,rules).recommendation==='SCRAP_CANDIDATE';const fingerprint=JSON.stringify([input,rules]);
 if(entry&&entry.id!==id)throw Error('Fixture identity changed');
 if(!entry){if(action!=='add')throw Error('Add first');return {id,status:eligible?'pending':'blocked',fingerprint,reason:eligible?null:'Policy gate failed'};}
 if(['completed','removed','skipped'].includes(entry.status))return entry;
 if(action==='remove'||action==='skip')return {...entry,status:action==='remove'?'removed':'skipped'};
 if(!eligible)return {...entry,status:'blocked',reason:'Policy gate failed'};
 if(action==='revalidate')return {...entry,status:'pending',fingerprint,reason:null};
 if(fingerprint!==entry.fingerprint)return {...entry,status:'blocked',reason:'Evidence changed'};
 const status=action==='review'&&entry.status==='pending'?'reviewed':action==='confirm'&&entry.status==='reviewed'?'confirmed':action==='complete'&&entry.status==='confirmed'?'completed':entry.status;
 return {...entry,status};
}
