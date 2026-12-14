import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {evaluateSustained,sustainedCohort} from './dist/weapon-sustained.js';
import {loadRelease} from './release-manifest.mjs';
import {validateRelease} from './knowledge-release.mjs';
import {parseInventory} from './dist/importer.js';
import {verifyEffectCohort} from './dist/weapon-effect-reference.js';
try{
 const [cache,inventory,...rest]=process.argv.slice(2);
 if(!cache||rest.length)throw Error('Usage: npm run weapon:sustained -- CACHE [ORIGINAL_EXPORT]');
 let items=null;
 if(inventory){
  const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
  const base=read('./data/weapon-base-cohort.json'),effects=read('./data/weapon-effect-cohort.json');
  const stat=statSync(inventory);if(!stat.isFile()||stat.size>25*1024*1024)throw Error('Invalid export size');
  const bytes=readFileSync(inventory);if(bytes.length>25*1024*1024||createHash('sha256').update(bytes).digest('hex')!==base.inventorySha256)throw Error('Not the pinned original acceptance export');
  const {knowledge}=validateRelease(loadRelease());
  items=parseInventory(bytes.toString('utf8'),knowledge.catalog,'weapon-sustained',knowledge.legendary).items.filter(i=>i.category==='weapon');
  verifyEffectCohort(items,effects,base);
 }
 const win=process.platform==='win32';
 const p=spawnSync(win?'py':'python3',[...(win?['-3']:[]),'-S',fileURLToPath(new URL('./tools/game-data/reference_sustained.py',import.meta.url)),cache],{encoding:'utf8',maxBuffer:16*1024*1024,timeout:120000,windowsHide:true,shell:false});
 if(p.error||p.status!==0)throw Error(p.error?.message||p.stderr||'Native decoder failed');
 const result=evaluateSustained(JSON.parse(p.stdout));
 console.log(JSON.stringify({...result,...(items?{cohort:sustainedCohort(items,result)}:{})},null,2));
}catch(e){console.error(e instanceof Error?e.message:'Sustained preview failed');process.exitCode=1;}
