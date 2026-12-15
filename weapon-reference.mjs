// Local read-only Phase 7.3.4 reference evaluation. No published claims, no private outputs.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadRelease} from './release-manifest.mjs';
import {validateRelease,knowledgeStatus} from './knowledge-release.mjs';
import {parseInventory} from './dist/importer.js';
import {compareTenMm,crossCheckTenMm,observedDamageSensitivity,comparePistolReferences} from './dist/weapon-reference.js';
try{
 const [cache,inventory,...extra]=process.argv.slice(2);
 if(!cache||extra.length)throw Error('Usage: weapon:reference -- CACHE [INVENTORY]');
 const win=process.platform==='win32';
 const proc=spawnSync(win?'py':'python3',[...(win?['-3']:[]),'-S',fileURLToPath(new URL('./tools/game-data/reference_10mm.py',import.meta.url)),cache],
  {encoding:'utf8',maxBuffer:1024*1024,timeout:120000,windowsHide:true,shell:false});
 if(proc.error||proc.status!==0)throw Error('Pinned local decoder failed; run reference_10mm.py directly to inspect the exact dependency');
 const evidence=JSON.parse(proc.stdout);
 const result=compareTenMm(evidence);
 const theoreticalPistolReferences=comparePistolReferences(evidence);
 // Historical user attestation applies only to the exact pinned source/curve bytes.
 const attestation=JSON.parse(readFileSync(new URL('./evidence/phase7.3.5/user-validation.json',import.meta.url),'utf8'));
 const archiveInspection=attestation.esmSha256===evidence.sourceSha256&&
  attestation.startupCurveZipSha256===evidence.archiveSha256&&attestation.curveSha256===evidence.curveSha256
  ?attestation:null;
 const release=loadRelease(),{knowledge}=validateRelease(release);
 const status=knowledgeStatus(release,'2026-12-12T18:00:00Z');
 let crossCheck=null;
 if(inventory){
  if(!statSync(inventory).isFile()||statSync(inventory).size>25*1024*1024)throw Error('Invalid inventory file');
  const bytes=readFileSync(inventory);
  if(bytes.length>25*1024*1024)throw Error('Invalid inventory size');
  const hash=createHash('sha256').update(bytes).digest('hex');
  const items=parseInventory(bytes.toString('utf8'),knowledge.catalog,'reference-observation',knowledge.legendary).items;
  crossCheck={originalCohort:hash==='2efe7385623db4455825f970aa8deb6a1fecd25d6d8a87e7c8051e59cbc4fb24',
   weaponRecords:items.filter(i=>i.category==='weapon').length,...crossCheckTenMm(items,evidence)};
 }
 console.log(JSON.stringify({evidence,calculation:result,crossCheck,archiveInspection,theoreticalPistolReferences,
  observedDamageSensitivity:crossCheck?observedDamageSensitivity(evidence,crossCheck):null,
  publication:{revision:status.revision,productionScoringEnabled:status.productionScoringEnabled,
   usableClaims:status.usableClaims,mechanicalModels:status.mechanicalModels,verifiedBenchmarks:status.verifiedBenchmarks,
   referencePublished:false}},null,2));
}catch(e){console.error(e instanceof Error?e.message:'Reference evaluation failed');process.exitCode=1;}
