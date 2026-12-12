import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const files=['equipment','effects','sources','metadata','compatibility','build-archetypes','synergies','community-ratings','assessments','foundation-methodology'];
export const sidecarFiles=['knowledge-sources','claims','research-candidates','mechanics','benchmarks','scenarios'];
export const defaultDataDir=fileURLToPath(new URL('./data/',import.meta.url));
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
const safeName=/^[a-zA-Z0-9][a-zA-Z0-9.-]*$/;
function safeJson(v,depth=0){if(depth>64)throw Error('JSON depth exceeded');if(v===null||typeof v==='string'||typeof v==='boolean'||(typeof v==='number'&&Number.isFinite(v)))return;if(Array.isArray(v)){if(v.length>100000)throw Error('Array limit');for(const x of v)safeJson(x,depth+1);return;}if(!v||typeof v!=='object')throw Error('Invalid JSON');for(const [k,x] of Object.entries(v)){if(['__proto__','constructor','prototype'].includes(k))throw Error('Unsafe JSON property');safeJson(x,depth+1);}}
function readBytes(path,max=16*1024*1024){const st=statSync(path);if(!st.isFile()||st.size>max)throw Error('Invalid release file/size');const bytes=readFileSync(path);if(bytes.length>max)throw Error('Release file exceeds limit');return bytes;}
const parse=bytes=>{const v=JSON.parse(bytes.toString('utf8'));safeJson(v);return v;};
/** All bytes captured and pinned once; generation and publication consume the same validated snapshot. */
export function loadRelease({dataDir=defaultDataDir,manifestPath=join(dataDir,'knowledge-release.json')}={}){
 const manifestBytes=readBytes(manifestPath,1024*1024);const m=parse(manifestBytes);
 if(!m||![1,2].includes(m.schemaVersion)||typeof m.revision!=='string'||!safeName.test(m.revision)||typeof m.ruleset!=='string'||!/^rulesets\/[a-zA-Z0-9][a-zA-Z0-9.-]*$/.test(m.ruleset)||!m.hashes||typeof m.hashes!=='object'||Array.isArray(m.hashes))throw Error('Invalid knowledge release manifest');
 const fields=m.schemaVersion===2?['schemaVersion','revision','ruleset','hashes','predecessor','publishedAt']:['schemaVersion','revision','ruleset','hashes'];if(Object.keys(m).length!==fields.length||fields.some(k=>!Object.hasOwn(m,k)))throw Error('Invalid manifest fields');
 if(m.schemaVersion===2&&(typeof m.predecessor!=='string'||!safeName.test(m.predecessor)||m.predecessor===m.revision||typeof m.publishedAt!=='string'||!Number.isFinite(Date.parse(m.publishedAt))))throw Error('Invalid knowledge release metadata');
 const names=[...files,m.ruleset,...(m.schemaVersion===2?sidecarFiles:[])];
 if(Object.keys(m.hashes).length!==names.length||names.some(name=>!Object.hasOwn(m.hashes,name)))throw Error('Unexpected/missing pinned dataset');
 const data=new Map(),bytesByName=new Map();for(const name of names){const bytes=readBytes(join(dataDir,name+'.json'));if(typeof m.hashes[name]!=='string'||m.hashes[name]!==sha256(bytes))throw Error('Knowledge release hash mismatch: '+name);data.set(name,parse(bytes));bytesByName.set(name,bytes);}
 const method=data.get('foundation-methodology');if(method.schemaVersion!==1||method.revision!=='7.1-foundation.1'||method.status!=='provisional'||method.productionScoringEnabled!==false||method.productionScrapEnabled!==false||method.sellMode!=='shadow'||method.scripMode!=='shadow'||JSON.stringify(method.gradeThresholds)!==JSON.stringify({S:90,A:75,B:60,C:40,D:0})||!Array.isArray(method.benchmarks)||method.benchmarks.length||!Array.isArray(method.scenarios)||method.scenarios.length||!Array.isArray(method.mechanics)||method.mechanics.length)throw Error('Invalid/unsafe foundation methodology');
 if(data.get(m.ruleset).productionScrapEnabled!==false)throw Error('Unsafe production ruleset');
 return {manifest:structuredClone(m),manifestHash:sha256(manifestBytes),manifestBytes:()=>Buffer.from(manifestBytes),names:()=>names.slice(),bytes:name=>{if(!bytesByName.has(name))throw Error('Unpinned dataset');return Buffer.from(bytesByName.get(name));},read:name=>{if(!data.has(name))throw Error('Unpinned dataset');return structuredClone(data.get(name));}};
}
