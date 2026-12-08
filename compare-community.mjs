import {existsSync} from 'node:fs';
import {evaluateExport} from './optimize.mjs';
import {compareEvaluations} from './community-evaluation.mjs';
import {loadState,safeStatePath} from './state-store.mjs';
import {queues,refreshChecklists} from './dist/optimization.js';
const [file,store,asOf,workflow,...rest]=process.argv.slice(2);
try{
  if(!file||!store||!asOf||rest.length)throw Error('Usage: node compare-community.mjs export.ini community.private.json ISO_UTC [workflow.private.json]');
  const options={asOf,archetypes:['full-health-ranged','low-health-ranged']};
  const before=evaluateExport(file,options),after=evaluateExport(file,{...options,communityStore:store});
  const delta=compareEvaluations(before.evaluations,after.evaluations);
  if(workflow){const path=safeStatePath(workflow,file);if(!existsSync(path))throw Error('Workflow missing');const state=loadState(path,before.snapshotId);const old=structuredClone(state),next=structuredClone(state);
    refreshChecklists(old,queues(before.items,before.evaluations,old),asOf);
    refreshChecklists(next,queues(after.items,after.evaluations,next),asOf);
    delta.checklistsRequiringRevalidation=next.checklists.filter((c,i)=>c.entries.some((e,j)=>e.status==='blocked'&&old.checklists[i].entries[j]?.status!=='blocked')).length;
    delta.checklistEntriesNewlyBlocked=next.checklists.reduce((n,c,i)=>n+c.entries.filter((e,j)=>e.status==='blocked'&&old.checklists[i].entries[j]?.status!=='blocked').length,0);
  }
  console.log(JSON.stringify({before:before.knowledgeVersions,after:after.knowledgeVersions,...delta,notes:['Aggregate only. Optional workflow comparison is read-only and uses the same two default build archetypes. No in-game actions.']},null,2));
}catch(e){console.error('Comparison failed; check paths, state, timestamp and snapshot alignment.');process.exitCode=1;}
