import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadRelease} from './release-manifest.mjs';
import {validateRelease} from './knowledge-release.mjs';
import {parseInventory} from './dist/importer.js';
import {verifyEffectCohort} from './dist/weapon-effect-reference.js';
import {evaluateSpecialized} from './weapon-specialized-engine.mjs';
import {evaluateExpanded,evaluateAcquired10mm,expandedInventory} from './dist/weapon-expanded.js';
import {evaluateBallistic} from './dist/weapon-ballistic.js';
import {unifyReports} from './weapon-unified-engine.mjs';
import {isDeepStrictEqual} from 'node:util';
const hash=b=>createHash('sha256').update(b).digest('hex');
try{
 const [cache,mode,inventory,...rest]=process.argv.slice(2);const continuation=rest.length===1&&rest[0]==='--continuation';if(!cache||(rest.length&&!continuation)||mode!==undefined&&(!['--acceptance','--general'].includes(mode)||!inventory))throw Error('Usage: weapon:unified -- CACHE [--acceptance ORIGINAL | --general EXPORT] [--continuation]');
 let items=null;
 if(inventory){const stat=statSync(inventory);if(!stat.isFile()||stat.size>25*1024*1024)throw Error('Invalid export size');const bytes=readFileSync(inventory);if(bytes.length>25*1024*1024)throw Error('Invalid export size');const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));const base=read('./data/weapon-base-cohort.json');if(mode==='--acceptance'&&hash(bytes)!==base.inventorySha256)throw Error('Not the pinned original acceptance export');const {knowledge}=validateRelease(loadRelease());const parsed=parseInventory(bytes.toString('utf8'),knowledge.catalog,'weapon-unified',knowledge.legendary);if(parsed.issues.some(i=>['Invalid character container','Missing or invalid inventory array'].includes(i.message)))throw Error('Malformed inventory container');items=parsed.items;if(mode==='--acceptance')verifyEffectCohort(items.filter(i=>i.category==='weapon'),read('./data/weapon-effect-cohort.json'),base);}
 const win=process.platform==='win32';const p=spawnSync(win?'py':'python3',[...(win?['-3']:[]),'-S',fileURLToPath(new URL('./tools/game-data/reference_unified.py',import.meta.url)),cache,...(continuation?['--continuation']:[])],{encoding:'utf8',maxBuffer:16*1024*1024,timeout:120000,windowsHide:true,shell:false});if(p.error||p.status!==0)throw Error(p.error?.message||p.stderr||'Native decoder failed');
 const e=JSON.parse(p.stdout);for(const [k,v] of Object.entries(e)){const expected=JSON.parse(readFileSync(new URL(`./evidence/phase7-tasks/${k}-native.json`,import.meta.url),'utf8'));if(!isDeepStrictEqual(v,expected))throw Error('Native evidence differs from checkpoint: '+k);}
 const m=mode==='--acceptance'?'acceptance':'general';const expanded=continuation?evaluateAcquired10mm(e.expanded,e['10mm-acquired']):evaluateExpanded(e.expanded);if(items)expanded.cohort=expandedInventory(items,e.expanded,m,e['10mm-acquired']);
 const result=unifyReports(expanded,evaluateBallistic(e.ballistic,items,m,e.crippling),evaluateSpecialized(e.specialized,items,m,e.crippling),continuation);if(continuation)result.continuation={acquired10mm:e['10mm-acquired'].counts,cripplingAssumptions:e.crippling.assumptions,pistolAssumptions:expanded.acquiredAssumptions};console.log(JSON.stringify(result,null,2));
}catch(e){console.error(e instanceof Error?e.message:'Unified preview failed');process.exitCode=1;}
