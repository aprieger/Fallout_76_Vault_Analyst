import {readFileSync,statSync} from 'node:fs';
import {loadRelease} from './release-manifest.mjs';
import {validateRelease} from './knowledge-release.mjs';
import {parseInventory} from './dist/importer.js';
import {observeWeaponCards} from './dist/weapon-card-evidence.js';
try{const args=process.argv.slice(2);if(args.length!==1||!statSync(args[0]).isFile()||statSync(args[0]).size>25*1024*1024)throw Error('Invalid input');const {knowledge}=validateRelease(loadRelease());const items=parseInventory(readFileSync(args[0],'utf8'),knowledge.catalog,'observation',knowledge.legendary).items;console.log(JSON.stringify(observeWeaponCards(items),null,2));}catch{console.error('Weapon observation failed. Supply a valid inventory export.');process.exitCode=1;}
