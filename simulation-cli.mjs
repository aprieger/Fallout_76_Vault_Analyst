/** Opt-in factory simulation; no fallback or production evaluator wiring. */
import {loadKnowledgePack} from './knowledge-pack-provider.mjs';
import {simulateFactory} from './simulation.mjs';
try {
 const args=process.argv.slice(2),options={};
 for(let i=0;i<args.length;i+=2){const k=args[i];if(!['--pack','--weapon','--level','--scenario','--effects'].includes(k)||Object.hasOwn(options,k)||!args[i+1])throw Error('Invalid arguments');options[k]=args[i+1];}
 const result=await simulateFactory(loadKnowledgePack(options['--pack']),{identity:options['--weapon'],level:Number(options['--level']),scenario:options['--scenario']??'standard',effects:options['--effects']===undefined?[]:JSON.parse(options['--effects'])});
 console.log(JSON.stringify(result,null,2));
} catch(e){console.error(e.message);process.exitCode=2;}
