import {readFileSync,statSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {loadRelease} from './release-manifest.mjs';
import {validateRelease} from './knowledge-release.mjs';
import {loadSelectedKnowledge} from './knowledge-store.mjs';
import {parseInventory} from './dist/importer.js';
import {analyzeKnowledgeGaps} from './dist/knowledge-coverage.js';
function main(){
 const args=process.argv.slice(2),opts={};for(let i=0;i<args.length;){const k=args[i++];if(k==='--aggregate'){if(Object.hasOwn(opts,k))throw Error('Repeated option');opts[k]=true;continue;}if(!['--input','--as-of','--private-output','--store'].includes(k)||Object.hasOwn(opts,k)||!args[i]||args[i].startsWith('--'))throw Error('Invalid option');opts[k]=args[i++];}
 if(!opts['--input']||opts['--aggregate']&&opts['--private-output']||opts['--private-output']&&!opts['--private-output'].endsWith('.private.json'))throw Error('Usage: knowledge:gaps -- --input FILE [--aggregate | --private-output REPORT.private.json] [--as-of ISO_UTC] [--store DIR]');
 const release=opts['--store']?loadSelectedKnowledge(opts['--store']):loadRelease();const {knowledge,bundle}=validateRelease(release);
 const st=statSync(opts['--input']);if(!st.isFile()||st.size>25*1024*1024)throw Error('Export exceeds size limit or is not a file');const bytes=readFileSync(opts['--input']);if(bytes.length>25*1024*1024)throw Error('Export exceeds size limit');
 const parsed=parseInventory(bytes.toString('utf8'),knowledge.catalog,'coverage-'+createHash('sha256').update(bytes).digest('hex'),knowledge.legendary);
 const {report,detail}=analyzeKnowledgeGaps(parsed.items,{equipment:knowledge.catalog,effects:knowledge.legendary},bundle,opts['--as-of']??new Date().toISOString());
 const output={...report,releaseRevision:release.manifest.revision,manifestHash:release.manifestHash};
 if(opts['--private-output'])writeFileSync(opts['--private-output'],JSON.stringify({schemaVersion:1,aggregate:output,items:detail},null,2)+'\n',{flag:'wx',mode:0o600});
 console.log(JSON.stringify(output,null,2));
}
try{main();}catch(e){console.error('Knowledge gap report failed. Check the release, input schema, options and private output permissions.');process.exitCode=1;}
