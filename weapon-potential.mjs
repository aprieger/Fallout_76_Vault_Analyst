import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {evaluatePotential} from './dist/weapon-potential.js';
const cache=process.argv[2];
if(!cache||process.argv.length!==3){console.error('Usage: npm run weapon:potential -- CACHE');process.exit(1);}
const script=fileURLToPath(new URL('./tools/game-data/reference_potential.py',import.meta.url));
const exe=process.platform==='win32'?'py':'python3';
const prefix=process.platform==='win32'?['-3']:[];
const r=spawnSync(exe,[...prefix,'-S',script,cache],{encoding:'utf8',maxBuffer:16*1024*1024,timeout:120000,windowsHide:true,shell:false});
if(r.error||r.status!==0){console.error(r.error?.message||r.stderr);process.exit(1);}
console.log(JSON.stringify(evaluatePotential(JSON.parse(r.stdout)),null,2));
