import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {linearPosition} from '../dist/scoring.js';
import {pistolMetricBands,compareDisplayField,evaluateInventoryGrading} from '../dist/weapon-inventory-grading.js';
import {exactOwnedReference,createSyntheticReferenceEvaluator,createReviewedReferenceEvaluator} from '../dist/weapon-evaluation.js';
import {resolveConfiguration} from '../dist/configuration.js';
import {createEvaluationEngine,defaultUserPreferences} from '../dist/evaluation.js';
import {evaluateItems} from '../dist/snapshot-evaluation.js';
import {loadRelease} from '../release-manifest.mjs';
import {validateRelease} from '../knowledge-release.mjs';
import {fixture,registry,AS_OF,SYNTHETIC_PATCH,syntheticItem} from '../test-fixtures/phase7-knowledge.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
const evidence=read('../test-fixtures/phase7.3.6/reference-result.json').evidence;
const base=read('../evidence/phase7.3.7/base-evidence.json'),effects=read('../evidence/phase7.3.8/effect-evidence.json');
const baseCohort=read('../data/weapon-base-cohort.json'),effectCohort=read('../data/weapon-effect-cohort.json');
const plan={scenarioId:'synthetic-scenario',roleId:'general-ranged',methodologyId:'synthetic-method',levelMin:50,levelMax:50,criteria:[{metric:'damage',weight:100,critical:true}],context:{vats:true}};
const exact=()=>({...resolveConfiguration(syntheticItem()),equipmentId:'synthetic-target',level:50,variantId:null,fireMode:'single-fire',installedModIds:[],intrinsicMechanicIds:[],effects:[{slot:1,effectId:'synthetic-effect'}],unresolved:[],fingerprint:'synthetic-resolver-fingerprint'});
test('pure linear position shares normalization arithmetic without claiming benchmark approval',()=>{
 assert.equal(linearPosition(75,50,100,'higher'),50);assert.equal(linearPosition(75,50,100,'lower'),50);assert.equal(linearPosition(101,50,100,'higher'),100);assert.equal(linearPosition(-1,0,100,'higher'),0);
 assert.equal(linearPosition(5e307,0,1e308,'higher'),50);for(const args of [[1,1,1,'higher'],[NaN,0,1,'higher'],[1,0,2,'bad']])assert.throws(()=>linearPosition(...args));
});
test('24 actual six-pistol metric bands, independent arithmetic, no approved grade',()=>{
 const r=pistolMetricBands(evidence);assert.equal(r.reviewed,false);assert.equal(r.productionEligible,false);assert.equal(r.grade,null);assert.equal(r.score,null);assert.equal(r.bands.length,4);assert.ok(r.bands.every(b=>b.results.length===6));
 const dmg=r.bands.find(b=>b.metric==='nominalDamagePerAttack');assert.deepEqual([dmg.lower.value,dmg.upper.value],[66,218]);assert.equal(dmg.results.find(x=>x.equipmentId==='weapon:44-pistol').normalizedPosition,62.5);
 const mag=r.bands.find(b=>b.metric==='capacity');assert.deepEqual(mag.results.map(x=>x.metricBand),['S','S','D','D','D','D']);
 for(const b of r.bands){assert.equal(Math.min(...b.results.map(x=>x.normalizedPosition)),0);assert.equal(Math.max(...b.results.map(x=>x.normalizedPosition)),100);}
});
test('missing peer or wrong pinned archive never produces a band',()=>{
 const missing=structuredClone(evidence);missing.pistolReferences[1]={status:'blocked',equipmentId:'weapon:pipe-pistol',weapon:'00024F55',editorId:'PipeGun',reason:'missing',productionEligible:false,grade:null};assert.deepEqual(pistolMetricBands(missing).bands,[]);
 assert.throws(()=>pistolMetricBands({...evidence,archiveSha256:'0'.repeat(64)}));
});
test('display field comparison never reapplies a legendary multiplier or treats unknown as zero',()=>{
 assert.deepEqual(compareDisplayField(48,12),{display:48,native:12,difference:36,ratio:4,exactMatch:false});assert.deepEqual(compareDisplayField(0,0),{display:0,native:0,difference:0,ratio:null,exactMatch:true});
 for(const [a,b] of [[null,12],[48,null],[NaN,5],[-1,1],[1,Infinity]])assert.equal(compareDisplayField(a,b),null);
});
test('exact reviewed configuration bridge: matching synthetic configuration returns the existing synthetic result',()=>{
 const b=fixture(),c=exact(),r=exactOwnedReference(c,b.benchmarks.references);assert.equal(r.id,'synthetic-reference-target');const e=createSyntheticReferenceEvaluator(b,registry(),AS_OF,plan);
 assert.deepEqual(e.evaluateOwned(c,SYNTHETIC_PATCH),e.evaluate(r.id));assert.equal(e.evaluateOwned(c,SYNTHETIC_PATCH).grade,'B');assert.equal(e.evaluateOwned(c,'wrong-patch').grade,null);assert.equal(e.evaluateOwned(c,null).grade,null);
});
test('exact bridge rejects unresolved, mismatched and ambiguous installed configurations',()=>{
 const b=fixture(),c=exact(),refs=b.benchmarks.references;for(const changes of [{installedModIds:null},{installedModIds:['extra']},{intrinsicMechanicIds:['extra']},{level:49},{variantId:'different'},{effects:[]},{effects:[{slot:2,effectId:'synthetic-effect'}]},{effects:[{slot:1,effectId:null}]},{fingerprint:null},{unresolved:['installed_mods']},{fireMode:null}])assert.equal(exactOwnedReference({...c,...changes},refs),null);
 assert.equal(exactOwnedReference(c,[...refs,{...refs[2],id:'duplicate-match'}]),null);assert.equal(exactOwnedReference(resolveConfiguration(syntheticItem()),refs),null);
});
const active=validateRelease(loadRelease());
const candidate=validateRelease(loadRelease({dataDir:fileURLToPath(new URL('../data/release-candidates/7.3.6-esm-first/',import.meta.url))}));
const realPlan={scenarioId:'scenario:esm-first-pistol-defaults-v1',roleId:'general-ranged',methodologyId:'esm-first-default-pistol-static-v1',levelMin:45,levelMax:50,criteria:[{metric:'damage',weight:100,critical:true}],context:{}};
const asOf='2026-12-13T03:43:00Z';
const matched=id=>({status:'matched',canonicalId:id,candidates:[id],confidence:1,method:'exact',configuration:null,warnings:[]});
function row(equipmentId,level,id,effects=[]){return {...syntheticItem(id),catalogId:equipmentId,match:matched(equipmentId),stars:effects.length?Math.max(...effects.map(e=>e.slot)):0,effects:effects.map(e=>({slot:e.slot,description:'fixture effect',canonicalId:e.effectId,match:matched(e.effectId)})),stats:{itemLevel:level,filterFlag:4,damage:100,weight:3},cardEntries:[{text:'$CAPACITY',value:'12',damageType:0},{text:'$APCost',value:'15',damageType:0},{text:'$ATTACKMODE',value:'$SingleFire',damageType:0}]};}
test('real pending release in opt-in engine leaves full grade, protections and history-relevant evaluation unchanged',()=>{
 const i=row('weapon:10mm-pistol',45,'fixture');i.flags.favorite=true;const context={evaluatedAt:asOf,gameVersion:'1.7.28.16',importGameVersion:null};
 const legacy=createEvaluationEngine(active.knowledge,active.rules).evaluateItem(i,[],defaultUserPreferences,context);
 const opt=createEvaluationEngine({...active.knowledge,reviewedWeapons:{bundle:candidate.bundle,plan:realPlan,asOf}},active.rules).evaluateItem(i,[],defaultUserPreferences,context);
 assert.deepEqual(opt,legacy);assert.equal(opt.recommendation,'PROTECTED');assert.equal(opt.intelligence.configuration.grade,null);assert.equal(opt.intelligence.actionEligibility.find(a=>a.action==='SCRAP_CANDIDATE').status,'blocked');
 assert.throws(()=>createEvaluationEngine({...active.knowledge,reviewedWeapons:{bundle:fixture(),plan,asOf}},active.rules));
 const reviewed=createReviewedReferenceEvaluator(candidate.bundle,{equipment:active.knowledge.catalog,effects:active.knowledge.legendary},asOf,realPlan);assert.equal(reviewed.evaluateOwned(resolveConfiguration(i),'1.7.28.16').grade,null);
});
// Synthetic allocation of the public aggregate fixture counts; never actual owned rolls.
function groupedFixture(){const rows=[];for(const b of baseCohort.records){const slots=Array.from({length:b.count},()=>[]);for(let s=1;s<=4;s++){let j=0;for(const e of effectCohort.occurrences.filter(e=>e.equipmentId===b.equipmentId&&e.slot===s))for(let k=0;k<e.count;k++)slots[j++].push(e);}for(let j=0;j<b.count;j++)rows.push(row(b.equipmentId,b.level,'fixture-'+rows.length,slots[j]));}return rows;}
test('full fixed-cohort adapter keeps native comparisons and bands out of owned grades',()=>{
 const items=groupedFixture(),evaluations=evaluateItems(items,[],defaultUserPreferences,{evaluatedAt:asOf,gameVersion:active.knowledge.metadata.gameVersion,importGameVersion:null},createEvaluationEngine(active.knowledge,active.rules));
 const r=evaluateInventoryGrading(items,evaluations,base,effects,evidence,baseCohort,effectCohort);assert.equal(r.cohort.weaponRecords,61);assert.equal(r.coverage.effectOccurrences,150);assert.equal(r.coverage.definitiveConfigurationGrades,0);assert.equal(r.coverage.provisionalRanges,0);assert.equal(r.counts.referenceMetricBands,24);assert.equal(r.counts.ownedDisplayCapacityBands,3);assert.equal(r.counts.reviewedReferenceGrades,0);assert.equal(r.groups.reduce((n,g)=>n+g.count,0),61);assert.ok(r.groups.every(g=>g.finding.configuration.grade===null&&g.finding.productionEligible===false));assert.ok(!JSON.stringify(r).includes('PRIVATE_FIXTURE'));
 assert.throws(()=>evaluateInventoryGrading(items,[...evaluations].reverse(),base,effects,evidence,baseCohort,effectCohort));
 const bad=structuredClone(evidence);bad.snapshotHashes.weap='0'.repeat(64);assert.throws(()=>evaluateInventoryGrading(items,evaluations,base,effects,bad,baseCohort,effectCohort));
});
