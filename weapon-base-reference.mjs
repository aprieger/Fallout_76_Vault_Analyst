/** Read-only, aggregate native base-reference calculations for the fixed acceptance cohort. */
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadRelease} from './release-manifest.mjs';
import {validateRelease} from './knowledge-release.mjs';
import {parseInventory} from './dist/importer.js';
import {evaluateBaseReferences,verifyBaseCohort} from './dist/weapon-base-reference.js';
try{
 const [cache,inventory,...extra]=process.argv.slice(2);if(!cache||extra.length)throw Error('Usage: weapon:base -- CACHE [ORIGINAL_EXPORT]');
 const cohort=JSON.parse(readFileSync(new URL('./data/weapon-base-cohort.json',import.meta.url),'utf8'));
 let originalCohort=null;
 if(inventory){const s=statSync(inventory);if(!s.isFile()||s.size>25*1024*1024)throw Error('Invalid original export size');const b=readFileSync(inventory);if(b.length>25*1024*1024||createHash('sha256').update(b).digest('hex')!==cohort.inventorySha256)throw Error('Not the pinned original acceptance export');const {knowledge}=validateRelease(loadRelease());originalCohort=verifyBaseCohort(parseInventory(b.toString('utf8'),knowledge.catalog,'base-reference',knowledge.legendary).items,cohort);}
 const win=process.platform==='win32',p=spawnSync(win?'py':'python3',[...(win?['-3']:[]),'-S',fileURLToPath(new URL('./tools/game-data/reference_base.py',import.meta.url)),cache],{encoding:'utf8',maxBuffer:8*1024*1024,timeout:120000,windowsHide:true,shell:false});if(p.error||p.status!==0)throw Error('Native decoder failed; run tools/game-data/reference_base.py directly for diagnostics');
 console.log(JSON.stringify({...evaluateBaseReferences(JSON.parse(p.stdout),cohort),originalCohort},null,2));
}catch(e){console.error(e instanceof Error?e.message:'Native base evaluation failed');process.exitCode=1;}
