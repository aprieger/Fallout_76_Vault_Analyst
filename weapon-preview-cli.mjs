/** Read-only MVP CLI: same functions as the browser; no cache or state writes. */
import {readFileSync} from 'node:fs';
import {catalog,legendary} from './dist/catalog.js';
import {parseInventory} from './dist/importer.js';
import {estimateWeapon,estimateOwned,previewCatalog,previewScenarios,methodology} from './weapon-mvp.mjs';
const [mode,...args]=process.argv.slice(2);
try{
 if(mode==='--catalog'&&!args.length)console.log(JSON.stringify(previewCatalog(),null,2));
 else if(mode==='--weapon'&&args.length>=2&&args.length<=7){const [id,level,...rest]=args;const scenario=previewScenarios.some(s=>s.id===rest.at(-1))?rest.pop():'standard';if(rest.length>4||!Number.isSafeInteger(Number(level))||Number(level)<1)throw Error('Invalid level or roll');console.log(JSON.stringify(estimateWeapon(id,Number(level),rest.map((effectId,i)=>({slot:i+1,effectId})),scenario),null,2));}
 else if(mode==='--inventory'&&args.length>=1&&args.length<=2){const [path,scenario='standard']=args;if(!previewScenarios.some(s=>s.id===scenario))throw Error('Invalid scenario');const p=parseInventory(readFileSync(path,'utf8'),catalog,'informational-preview',legendary);const rows=p.items.filter(x=>x.category==='weapon').map(x=>estimateOwned(x,scenario));const byGrade={},blockers={};for(const r of rows){if(r.estimatedGrade)byGrade[r.estimatedGrade.label]=(byGrade[r.estimatedGrade.label]??0)+1;else blockers[r.reason]=(blockers[r.reason]??0)+1;}console.log(JSON.stringify({methodologyId:methodology.id,scenario,weaponRecords:rows.length,estimated:rows.filter(r=>r.estimatedGrade).length,byGrade,blockers,certified:0,productionEligible:false},null,2));}
 else throw Error('Usage: --catalog | --weapon EQUIPMENT_ID LEVEL [EFFECT_IDS...] [standard|conditional] | --inventory EXPORT [standard|conditional]');
}catch(e){console.error(e.message);process.exitCode=1;}
