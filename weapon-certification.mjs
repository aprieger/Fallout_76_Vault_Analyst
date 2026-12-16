import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync} from 'node:fs';
import {isDeepStrictEqual} from 'node:util';
import {evaluateExpanded,evaluateAcquired10mm} from './dist/weapon-expanded.js';
import {reviewedOptimizedQuery} from './reviewed-optimizer-cli.mjs';
import {optimizeNative} from './native-optimizer-engine.mjs';
import {factorialReview} from './weapon-certification-engine.mjs';
try{
 const [cache,...rest]=process.argv.slice(2);
 if(cache==='--reviewed'){
  const [equipment,level,scenario,population,...effects]=rest;if(!equipment||! /^[1-9][0-9]*$/.test(level??'')||!scenario||!population||effects.length>4)throw Error('Usage: node weapon-certification.mjs --reviewed EQUIPMENT_ID LEVEL SCENARIO_ID POPULATION_REVIEW_ID [EFFECT_ID ...]');
  console.log(JSON.stringify(reviewedOptimizedQuery(equipment,Number(level),scenario,population,effects),null,2));
 }else if(rest[0]==='--optimize'){
  const [,form,level,...effects]=rest;if(!cache||! /^[0-9a-f]{8}$/i.test(form??'')||! /^[1-9][0-9]*$/.test(level??'')||effects.length>4)throw Error('Usage: node weapon-certification.mjs CACHE --optimize FORMID LEVEL [EFFECT_ID ...]');
  const win=process.platform==='win32';const p=spawnSync(win?'py':'python3',[...(win?['-3']:[]),'-S',fileURLToPath(new URL('./tools/game-data/native_optimizer.py',import.meta.url)),cache,form,level],{encoding:'utf8',maxBuffer:16*1024*1024,timeout:120000,windowsHide:true,shell:false});
  if(p.error||p.status!==0)throw Error(p.error?.message||p.stderr||'Native optimizer decoder failed');
  const expanded=JSON.parse(readFileSync(new URL('./evidence/phase7-tasks/expanded-native.json',import.meta.url),'utf8'));
  const native=JSON.parse(p.stdout);
  const fixtureName=level==='45'?({'00004822':'10mm','00113854':'handmade'}[form.toUpperCase()]):null;
  if(fixtureName&&!isDeepStrictEqual(native,JSON.parse(readFileSync(new URL(`./test-fixtures/native-optimizer-${fixtureName}.json`,import.meta.url),'utf8'))))throw Error('Native optimizer inputs differ from pinned regression fixture');
  console.log(JSON.stringify(optimizeNative(native,effects.map((effectId,i)=>({slot:i+1,effectId})),expanded),null,2));
 }else{const continuation=rest.length===1&&rest[0]==='--continuation';if(!cache||(rest.length&&!continuation))throw Error('Usage: node weapon-certification.mjs CACHE [--continuation]');
 const win=process.platform==='win32';const p=spawnSync(win?'py':'python3',[...(win?['-3']:[]),'-S',fileURLToPath(new URL(continuation?'./tools/game-data/reference_unified.py':'./tools/game-data/reference_expanded.py',import.meta.url)),cache,...(continuation?['--continuation']:[])],{encoding:'utf8',maxBuffer:16*1024*1024,timeout:120000,windowsHide:true,shell:false});
 if(p.error||p.status!==0)throw Error(p.error?.message||p.stderr||'Native decoder failed');
 const decoded=JSON.parse(p.stdout);const e=continuation?decoded.expanded:decoded;const fixture=JSON.parse(readFileSync(new URL('./evidence/phase7-tasks/expanded-native.json',import.meta.url),'utf8'));
 if(!isDeepStrictEqual(e,fixture))throw Error('Native evidence differs from pinned expanded fixture');
 if(continuation){const a=decoded['10mm-acquired'];if(!isDeepStrictEqual(a,JSON.parse(readFileSync(new URL('./evidence/phase7-tasks/10mm-acquired-native.json',import.meta.url),'utf8'))))throw Error('Native acquired evidence differs from checkpoint');const evaluated=evaluateAcquired10mm(e,a);const result=factorialReview(evaluated);result.acquired={counts:a.counts,assumptions:evaluated.acquiredAssumptions,scorched:evaluated.scorched};console.log(JSON.stringify(result,null,2));}else console.log(JSON.stringify(factorialReview(evaluateExpanded(e)),null,2));
 }
}catch(e){console.error(e instanceof Error?e.message:'Certification review failed');process.exitCode=1;}
