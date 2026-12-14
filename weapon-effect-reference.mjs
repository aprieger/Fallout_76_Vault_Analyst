/** Native effect evaluation CLI. Source inputs stay local; only aggregate outputs. */
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadRelease} from './release-manifest.mjs';
import {validateRelease} from './knowledge-release.mjs';
import {parseInventory} from './dist/importer.js';
import {evaluateEffectReferences,verifyEffectCohort} from './dist/weapon-effect-reference.js';
try {
 const [cache,inventory,...extra]=process.argv.slice(2);if(!cache||extra.length)throw Error('Usage: weapon:effects -- CACHE [ORIGINAL_EXPORT]');
 const json=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
 const cohort=json('./data/weapon-effect-cohort.json'),base=json('./data/weapon-base-cohort.json');
 let originalCohort=null;
 if(inventory){const s=statSync(inventory);if(!s.isFile()||s.size>25*1024*1024)throw Error('Invalid original export size');const bytes=readFileSync(inventory);if(bytes.length>25*1024*1024||createHash('sha256').update(bytes).digest('hex')!==cohort.inventorySha256)throw Error('Not the pinned original acceptance export');const {knowledge}=validateRelease(loadRelease());originalCohort=verifyEffectCohort(parseInventory(bytes.toString('utf8'),knowledge.catalog,'native-effects',knowledge.legendary).items,cohort,base);}
 const win=process.platform==='win32';const p=spawnSync(win?'py':'python3',[...(win?['-3']:[]),'-S',fileURLToPath(new URL('./tools/game-data/reference_effects.py',import.meta.url)),cache],{encoding:'utf8',maxBuffer:8*1024*1024,timeout:120000,windowsHide:true,shell:false});if(p.error||p.status!==0)throw Error('Native effect decoder failed; run tools/game-data/reference_effects.py directly for diagnostics');
 console.log(JSON.stringify({...evaluateEffectReferences(JSON.parse(p.stdout),cohort,base),originalCohort},null,2));
}catch(e){console.error(e instanceof Error?e.message:'Native effect evaluation failed');process.exitCode=1;}
