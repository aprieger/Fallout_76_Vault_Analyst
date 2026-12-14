/** Local fixed-cohort read-only evaluation. No raw game assets or inventory persisted. */
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadRelease} from './release-manifest.mjs';
import {validateRelease} from './knowledge-release.mjs';
import {parseInventory} from './dist/importer.js';
import {createEvaluationEngine,defaultUserPreferences} from './dist/evaluation.js';
import {evaluateItems} from './dist/snapshot-evaluation.js';
import {evaluateInventoryGrading} from './dist/weapon-inventory-grading.js';
try{
 const [cache,inventory,...flags]=process.argv.slice(2);
 if(!cache||!inventory||flags.length>1||flags.some(f=>f!=='--private-detail'))throw Error('Usage: weapon:grade -- CACHE ORIGINAL_EXPORT [--private-detail]');
 const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
 const baseCohort=read('./data/weapon-base-cohort.json'),effectCohort=read('./data/weapon-effect-cohort.json');
 const stat=statSync(inventory);if(!stat.isFile()||stat.size>25*1024*1024)throw Error('Invalid export size');
 const bytes=readFileSync(inventory);if(bytes.length>25*1024*1024||createHash('sha256').update(bytes).digest('hex')!==baseCohort.inventorySha256)throw Error('Not the pinned original acceptance export');
 const {knowledge,rules}=validateRelease(loadRelease());
 const items=parseInventory(bytes.toString('utf8'),knowledge.catalog,'weapon-grading',knowledge.legendary).items.filter(i=>i.category==='weapon');
 const decode=name=>{const win=process.platform==='win32';const p=spawnSync(win?'py':'python3',[...(win?['-3']:[]),'-S',fileURLToPath(new URL('./tools/game-data/'+name,import.meta.url)),cache],{encoding:'utf8',maxBuffer:8*1024*1024,timeout:120000,windowsHide:true,shell:false});if(p.error||p.status!==0)throw Error('Native decoder failed: '+name);return JSON.parse(p.stdout);};
 const native=decode('reference_inventory.py');
 const asOf='2026-12-12T18:00:00Z'; // fixed historical cohort evaluation; not current patch attribution
 const evaluations=evaluateItems(items,[],defaultUserPreferences,{evaluatedAt:asOf,gameVersion:knowledge.metadata.gameVersion,importGameVersion:null},createEvaluationEngine(knowledge,rules));
 const {groups,...summary}=evaluateInventoryGrading(items,evaluations,native.base,native.effects,native.pistols,baseCohort,effectCohort);
 const result={...summary,asOf,...(flags.length?{privateDetail:true,groups}:{})};
 console.log(JSON.stringify(result,null,2));
}catch(e){console.error(e instanceof Error?e.message:'Inventory grading failed');process.exitCode=1;}
