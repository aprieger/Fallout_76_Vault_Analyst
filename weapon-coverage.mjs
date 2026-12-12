/** Aggregate-only diagnostic; never persists imported rows or modifies the export. */
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadRelease} from './release-manifest.mjs';
import {validateRelease,knowledgeStatus} from './knowledge-release.mjs';
import {parseInventory} from './dist/importer.js';
import {createEvaluationEngine,defaultUserPreferences} from './dist/evaluation.js';
import {profileFromArchetype} from './dist/builds.js';
import {evaluateItems} from './dist/snapshot-evaluation.js';
import {analyzeKnowledgeGaps} from './dist/knowledge-coverage.js';
import {weaponResearchWorklist} from './dist/weapon-research-worklist.js';
import {weaponCoverage} from './dist/weapon-evaluation.js';
try {
 const [file,...args]=process.argv.slice(2);let asOf=new Date().toISOString(),explicitTime=false,fullGaps=false,worklist=false;
 if(!file||file.startsWith('--'))throw Error('Usage: weapon:coverage -- FILE [--as-of ISO_UTC] [--gaps] [--worklist]');
 for(let i=0;i<args.length;){const key=args[i++];if(key==='--worklist'&&!worklist){worklist=true;continue;}if(key==='--gaps'&&!fullGaps){fullGaps=true;continue;}if(key==='--as-of'&&!explicitTime&&args[i]&&!args[i].startsWith('--')){asOf=args[i++];explicitTime=true;continue;}throw Error('Invalid option');}
 const stat=statSync(file);if(!stat.isFile()||stat.size>25*1024*1024)throw Error('Invalid export size');
 const bytes=readFileSync(file);if(bytes.length>25*1024*1024)throw Error('Invalid export size');
 const release=loadRelease(),{knowledge,rules,bundle}=validateRelease(release),status=knowledgeStatus(release,asOf);
 const parsed=parseInventory(bytes.toString('utf8'),knowledge.catalog,'weapon-coverage-'+createHash('sha256').update(bytes).digest('hex'),knowledge.legendary);
 const items=parsed.items.filter(i=>i.category==='weapon');
 const profiles=['full-health-ranged','low-health-ranged'].map(id=>profileFromArchetype(knowledge.archetypes.records.find(a=>a.id===id)));
 const results=evaluateItems(items,profiles,defaultUserPreferences,{evaluatedAt:asOf,gameVersion:knowledge.metadata.gameVersion,importGameVersion:null},createEvaluationEngine(knowledge,rules));
 if(results.some((r,i)=>r.itemId!==items[i].id||!r.intelligence))throw Error('Missing or misaligned evaluation');
 const analysis=analyzeKnowledgeGaps(items,{equipment:knowledge.catalog,effects:knowledge.legendary},bundle,asOf),gaps=analysis.report;
 if(worklist){console.log(JSON.stringify(weaponResearchWorklist(items,analysis),null,2));process.exit(0);}
 const tally=values=>Object.fromEntries([...new Set(values)].sort().map(k=>[k,values.filter(v=>v===k).length]));
 console.log(JSON.stringify({schemaVersion:1,asOf,releaseRevision:status.revision,patch:status.patch,usableClaims:status.usableClaims,verifiedBenchmarks:status.verifiedBenchmarks,mechanicalModels:status.mechanicalModels,productionScoringEnabled:status.productionScoringEnabled,knowledgeGaps:{distinctGapCount:gaps.distinctGapCount,criticalGapCount:gaps.criticalGapCount,relatedPendingClaims:gaps.relatedPendingClaims,researchFrequency:gaps.researchFrequency,notes:gaps.notes,...(fullGaps?{gaps:gaps.gaps}:{})},...weaponCoverage(items,results.map(r=>r.intelligence)),recommendations:tally(results.map(r=>r.recommendation)),actionReadiness:tally(results.flatMap(r=>r.intelligence.actionEligibility.map(a=>a.action+':'+a.status))),compatibility:tally(results.flatMap(r=>r.compatibility.map(c=>c.status))),buildAssessments:results.reduce((n,r)=>n+Object.keys(r.intelligence.builds).length,0),supportedBuildGrades:results.reduce((n,r)=>n+Object.values(r.intelligence.builds).filter(g=>g.grade!==null&&g.status==='verified').length,0)},null,2));
} catch {console.error('Weapon coverage failed. Check export, release and options.');process.exitCode=1;}
