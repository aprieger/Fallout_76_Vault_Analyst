import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const files=['equipment','effects','sources','metadata','compatibility','build-archetypes','synergies','community-ratings','assessments','foundation-methodology'];
const read=name=>readFileSync(new URL(`./data/${name}.json`,import.meta.url));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
export function loadRelease(){
 const m=JSON.parse(read('knowledge-release'));if(m.schemaVersion!==1||typeof m.revision!=='string'||!m.revision||typeof m.ruleset!=='string'||!/^rulesets\/[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(m.ruleset)||!m.hashes||Object.keys(m.hashes).sort().join('|')!==[...files,m.ruleset].sort().join('|'))throw Error('Invalid knowledge release manifest');
 const data=new Map();for(const name of [...files,m.ruleset]){const bytes=read(name);if(m.hashes[name]!==digest(bytes))throw Error('Knowledge release hash mismatch: '+name);data.set(name,JSON.parse(bytes));}
 const method=data.get('foundation-methodology');if(method.schemaVersion!==1||method.revision!=='7.1-foundation.1'||method.status!=='provisional'||method.productionScoringEnabled!==false||method.productionScrapEnabled!==false||method.sellMode!=='shadow'||method.scripMode!=='shadow'||JSON.stringify(method.gradeThresholds)!==JSON.stringify({S:90,A:75,B:60,C:40,D:0})||!Array.isArray(method.benchmarks)||method.benchmarks.length||!Array.isArray(method.scenarios)||method.scenarios.length||!Array.isArray(method.mechanics)||method.mechanics.length)throw Error('Invalid/unsafe foundation methodology');
 if(data.get(m.ruleset).productionScrapEnabled!==false)throw Error('Unsafe production ruleset');
 return {manifest:m,read:name=>{if(!data.has(name))throw Error('Unpinned dataset');return data.get(name);}};
}
