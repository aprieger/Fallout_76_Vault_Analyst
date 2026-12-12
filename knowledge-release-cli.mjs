import {loadRelease,defaultDataDir} from './release-manifest.mjs';
import {validateRelease,knowledgeStatus} from './knowledge-release.mjs';
import {defaultKnowledgeStore,publishKnowledgeRelease,rollbackKnowledgeRelease,loadSelectedKnowledge,listKnowledgeReleases} from './knowledge-store.mjs';
import {join} from 'node:path';
function main(){
 const [command,...args]=process.argv.slice(2);const opts={};for(let i=0;i<args.length;i+=2){const [k,v]=[args[i],args[i+1]];if(!['--store','--data-dir','--manifest','--revision','--as-of'].includes(k)||!v||v.startsWith('--')||Object.hasOwn(opts,k))throw Error('Invalid or repeated option');opts[k]=v;}
 const allowed={status:['--store','--as-of'],validate:['--data-dir','--manifest','--as-of'],publish:['--store','--data-dir','--manifest'],list:['--store'],rollback:['--store','--revision']};if(!Object.hasOwn(allowed,command)||Object.keys(opts).some(k=>!allowed[command].includes(k)))throw Error('Usage: knowledge:release -- status|validate|publish|list|rollback [options]');
 const store=opts['--store']??defaultKnowledgeStore;const dataDir=opts['--data-dir']??defaultDataDir;const manifestPath=opts['--manifest']??join(dataDir,'knowledge-release.json');const asOf=opts['--as-of']??new Date().toISOString();let result;
 switch(command){case 'status':result=knowledgeStatus(opts['--store']?loadSelectedKnowledge(store):loadRelease(),asOf);break;case 'validate':{const r=loadRelease({dataDir,manifestPath});validateRelease(r);result=knowledgeStatus(r,asOf);break;}case 'publish':result=publishKnowledgeRelease({storeDir:store,dataDir,manifestPath});break;case 'list':result=listKnowledgeReleases(store);break;case 'rollback':if(!opts['--revision'])throw Error('Rollback requires --revision');result=rollbackKnowledgeRelease(store,opts['--revision']);break;}
 console.log(JSON.stringify(result,null,2));
}
try{main();}catch(e){console.error('Knowledge release operation failed: '+e.message);process.exitCode=1;}
