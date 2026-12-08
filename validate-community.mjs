// Synthetic only; no inventory file or persistent data is read or written.
import assert from 'node:assert/strict';
import {append,replay,publicationPreview,aggregate,auditTrail} from './community.mjs';
import {metadata} from './dist/catalog.js';
const at='2026-12-07',gameVersion=metadata.gameVersion,target='weapon:railway-rifle',scope={category:'weapon',archetype:'full-health-ranged'};
let log={schemaVersion:1,events:[]};
const event=(action,data,actor='fixture-reviewer')=>{log=append(log,{action,data,actor,at});};
for(const n of [1,2]){
 const id='fixture-source-'+n,contributor='fixture-author-'+n;
 event('source',{id,title:'Synthetic source '+n,kind:'test',url:'https://example.invalid/'+n,author:'Fixture only',publishedAt:at,reviewedAt:at,gameVersion,authority:'community',methodology:'Synthetic',relevance:'Synthetic',reuse:'facts-and-links-only',confidence:.95,rationale:'Not real evidence',independenceKey:id});
 event('source-review',{id,status:'ACTIVE',reason:'Synthetic review'});
 event('submit',{id:'fixture-rating-'+n,type:'rating',target,scope,payload:{tier:'A',methodology:'fixture'},rationale:'Synthetic opinion',sourceIds:[id],gameVersion,contributor,submittedAt:at,confidence:.9},contributor);
 event('moderate',{id:'fixture-rating-'+n,status:'UNDER_REVIEW',reason:'Synthetic review'});
 event('moderate',{id:'fixture-rating-'+n,status:'APPROVED',reason:'Synthetic approval'});
}
const query={target,scope,asOf:at};
const before=aggregate(replay(log),query,{publishedOnly:true});assert.equal(before.tier,null);
const p=publicationPreview(replay(log),at);assert.equal(p.errors.length,0);
event('publish',{id:'fixture-release',previewHash:p.previewHash});
const after=aggregate(replay(log),query,{publishedOnly:true});assert.equal(after.tier,'A');assert.equal(after.numericScore,null);
event('moderate',{id:'fixture-rating-1',status:'DISPUTED',reason:'Synthetic dispute'});
const disputed=aggregate(replay(log),query,{publishedOnly:true});assert.equal(disputed.tier,null);
assert.equal(auditTrail(log).length,log.events.length);
console.log(JSON.stringify({syntheticOnly:true,checks:{pendingPublicationExcluded:true,validatedPreview:true,publishedConsensus:true,noNumericConversion:true,disputeRemovesConsensus:true,auditPreserved:true},eventCount:log.events.length},null,2));
