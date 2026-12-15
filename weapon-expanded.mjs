/** Local candidate-only evaluation; acceptance and general exports have distinct gates. */
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {evaluateExpanded,expandedInventory} from './dist/weapon-expanded.js';
import {loadRelease} from './release-manifest.mjs';
import {validateRelease} from './knowledge-release.mjs';
import {parseInventory} from './dist/importer.js';
import {verifyEffectCohort} from './dist/weapon-effect-reference.js';
try{
 const [cache,mode,inventory,...rest]=process.argv.slice(2);
 if(!cache||rest.length||mode!==undefined&&(!['--acceptance','--general'].includes(mode)||!inventory))throw Error('Usage: weapon:expanded -- CACHE [--acceptance ORIGINAL_EXPORT | --general SUPPORTED_EXPORT]');
 let items=null;
 if(inventory){
  const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url),'utf8'));
  const base=read('./data/weapon-base-cohort.json'),effects=read('./data/weapon-effect-cohort.json');
  const stat=statSync(inventory);if(!stat.isFile()||stat.size>25*1024*1024)throw Error('Invalid export size');
  const bytes=readFileSync(inventory);if(bytes.length>25*1024*1024)throw Error('Invalid export size');
  if(mode==='--acceptance'&&createHash('sha256').update(bytes).digest('hex')!==base.inventorySha256)throw Error('Not the pinned original acceptance export');
  const {knowledge}=validateRelease(loadRelease());const parsed=parseInventory(bytes.toString('utf8'),knowledge.catalog,'weapon-expanded',knowledge.legendary);items=parsed.items;
  // Preserve importer format and validation. Do not turn malformed containers into an empty successful inventory.
  if(parsed.issues.some(i=>['Invalid character container','Missing or invalid inventory array'].includes(i.message)))throw Error('Malformed inventory container');
  if(mode==='--acceptance')verifyEffectCohort(items.filter(i=>i.category==='weapon'),effects,base);
 }
 const win=process.platform==='win32';const p=spawnSync(win?'py':'python3',[...(win?['-3']:[]),'-S',fileURLToPath(new URL('./tools/game-data/reference_expanded.py',import.meta.url)),cache],{encoding:'utf8',maxBuffer:16*1024*1024,timeout:120000,windowsHide:true,shell:false});
 if(p.error||p.status!==0)throw Error(p.error?.message||p.stderr||'Native decoder failed');
 const e=JSON.parse(p.stdout),result=evaluateExpanded(e);
 // No raw rows, character names, item IDs, paths or display stats in the result.
 const cohort=items?expandedInventory(items,e,mode==='--acceptance'?'acceptance':'general'):null;
 console.log(JSON.stringify({...result,...(cohort?{cohort}:{})},null,2));
}catch(e){console.error(e instanceof Error?e.message:'Expanded preview failed');process.exitCode=1;}
