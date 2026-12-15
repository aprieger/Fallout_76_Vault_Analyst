import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {evaluateExpanded,evaluateAcquired10mm} from './dist/weapon-expanded.js';
import {factorialReview} from './weapon-certification-engine.mjs';
try{
 const [cache,...rest]=process.argv.slice(2);const continuation=rest.length===1&&rest[0]==='--continuation';if(!cache||(rest.length&&!continuation))throw Error('Usage: node weapon-certification.mjs CACHE [--continuation]');
 const win=process.platform==='win32';const p=spawnSync(win?'py':'python3',[...(win?['-3']:[]),'-S',fileURLToPath(new URL(continuation?'./tools/game-data/reference_unified.py':'./tools/game-data/reference_expanded.py',import.meta.url)),cache,...(continuation?['--continuation']:[])],{encoding:'utf8',maxBuffer:16*1024*1024,timeout:120000,windowsHide:true,shell:false});
 if(p.error||p.status!==0)throw Error(p.error?.message||p.stderr||'Native decoder failed');
 const decoded=JSON.parse(p.stdout);const e=continuation?decoded.expanded:decoded;const fixture=JSON.parse(readFileSync(new URL('./evidence/phase7-tasks/expanded-native.json',import.meta.url),'utf8'));
 if(!isDeepStrictEqual(e,fixture))throw Error('Native evidence differs from pinned expanded fixture');
 if(continuation){const a=decoded['10mm-acquired'];if(!isDeepStrictEqual(a,JSON.parse(readFileSync(new URL('./evidence/phase7-tasks/10mm-acquired-native.json',import.meta.url),'utf8'))))throw Error('Native acquired evidence differs from checkpoint');const evaluated=evaluateAcquired10mm(e,a);const result=factorialReview(evaluated);result.acquired={counts:a.counts,assumptions:evaluated.acquiredAssumptions,scorched:evaluated.scorched};console.log(JSON.stringify(result,null,2));}else console.log(JSON.stringify(factorialReview(evaluateExpanded(e)),null,2));
}catch(e){console.error(e instanceof Error?e.message:'Certification review failed');process.exitCode=1;}
