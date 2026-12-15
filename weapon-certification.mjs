import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {evaluateExpanded} from './dist/weapon-expanded.js';
import {factorialReview} from './weapon-certification-engine.mjs';
try{
 const [cache,...rest]=process.argv.slice(2);if(!cache||rest.length)throw Error('Usage: node weapon-certification.mjs CACHE');
 const win=process.platform==='win32';const p=spawnSync(win?'py':'python3',[...(win?['-3']:[]),'-S',fileURLToPath(new URL('./tools/game-data/reference_expanded.py',import.meta.url)),cache],{encoding:'utf8',maxBuffer:16*1024*1024,timeout:120000,windowsHide:true,shell:false});
 if(p.error||p.status!==0)throw Error(p.error?.message||p.stderr||'Native decoder failed');
 const e=JSON.parse(p.stdout);const fixture=JSON.parse(readFileSync(new URL('./reports/phase7-tasks/expanded-native.json',import.meta.url),'utf8'));
 if(!isDeepStrictEqual(e,fixture))throw Error('Native evidence differs from pinned expanded fixture');
 console.log(JSON.stringify(factorialReview(evaluateExpanded(e)),null,2));
}catch(e){console.error(e instanceof Error?e.message:'Certification review failed');process.exitCode=1;}
