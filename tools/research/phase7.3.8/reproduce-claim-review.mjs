// Local evidence comparison, not independent approval or release publication.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const [referencePath,effectPath,...extra]=process.argv.slice(2);
if(!referencePath||!effectPath||extra.length)throw Error('Usage: node tools/research/phase7.3.8/reproduce-claim-review.mjs PISTOL_REFERENCE_JSON EFFECT_EVIDENCE_JSON');
const prev=spawnSync(process.execPath,[fileURLToPath(new URL('../phase7.3.7/reproduce-claim-review.mjs',import.meta.url)),referencePath],{encoding:'utf8'});
if(prev.status!==0)throw Error('Pistol evidence verification failed');
const prior=JSON.parse(prev.stdout),bytes=readFileSync(effectPath),e=JSON.parse(bytes);
if(e.sourceSha256!==prior.sourceSha256||e.archiveSha256!=='e950f3db3fce2dd8c86383c31206d0ac7840f7236bf9ab520261ef07c102b606'||e.version!=='1.7.28.16'||e.status!=='reference-only'||e.productionEligible!==false||e.grade!==null)throw Error('Invalid effect evidence scope');
const find=id=>{const matches=[...e.effects,...e.patchFactEffects].filter(r=>r.effectId===id);if(matches.length!==1)throw Error('Missing or duplicate native effect '+id);return matches[0]};
const b=find('effect:w:1:bloodied'),m=b.enchantments.flatMap(r=>r.effects).filter(r=>r.magicEffectId==='003DC3A0'&&r.archetype===34);if(m.length!==1)throw Error('Bloodied magnitude link unavailable');
const c=b.curves.filter(r=>r.formId===m[0].curveId);if(c.length!==1||c[0].points.length!==2)throw Error('Bloodied curve unavailable');
const max=Math.max(...c[0].points.map(p=>p.y)),k=c[0].points.filter(p=>p.y===max);if(k.length!==1)throw Error('Bloodied maximum knot ambiguous');
const rapid=find('effect:w:2:rapid'),r=rapid.operations.filter(o=>o.property===84&&o.type===1&&o.function===1&&o.curve==='00000000'&&o.value2===0);if(r.length!==1)throw Error('Rapid full-power parameter unavailable');
const values=new Map([['bloodied',{value:k[0].x*100,formId:b.formId,nativeParameter:k[0],reason:'Maximum sampled curve knot only; actor-value semantics, boundary behavior and final damage stage not approved.'}],['rapid',{value:r[0].value<0,formId:rapid.formId,nativeParameter:r[0].value,reason:'Native FullPowerSeconds reduction; exact charge animation and timing model unapproved.'}]]);
for(const [name,id,form,av,scale] of [['icemens','effect:w:4:icemens','00792985','0085A2F1',1],['cryologists','effect:w:2:cryologists','0083DA6D','0081A7D0',100],['pyro-technicians','effect:w:2:pyro-technicians','00849316','0081A7CF',100],['poisoners','effect:w:2:poisoners','00849317','0081A7D1',100],['hazmat','effect:w:2:hazmat','004F5776','0095B54A',100]]){
 const n=find(id),ops=n.operations.filter(o=>o.property===94&&o.type===6&&o.function===2&&o.curve==='00000000'&&o.linkedFormId===av);if(n.formId!==form||ops.length!==1||!Number.isFinite(ops[0].actorValueParameter))throw Error('Native actor-value parameter unavailable '+name);
 values.set(name,{value:ops[0].actorValueParameter*scale,formId:form,nativeParameter:ops[0].actorValueParameter,actorValueId:av,reason:'Numerical correspondence only; AVIF definition, unit, activation, interaction and typed-damage stage not established by selected records.'});
}
const outcomes=prior.outcomes.map(o=>{const name=o.claimId.split(':')[2],v=values.get(name);if(!o.claimId.startsWith('claim:world-pets:')||o.property==='compatibility'||!v)return o;const match=typeof v.value==='number'&&typeof o.claimedValue==='number'?Math.abs(v.value-o.claimedValue)<0.00001:v.value===o.claimedValue;return {...o,...v,observedValue:v.value,result:match?'native-parameter-corroborated':'unresolved-or-conflicting',published:false};});
const counts=Object.fromEntries([...new Set(outcomes.map(o=>o.result))].map(k=>[k,outcomes.filter(o=>o.result===k).length]));if(outcomes.length!==41||counts['snapshot-value-reproduced']!==21||counts['native-parameter-corroborated']!==7)throw Error('Unexpected claim review counts');
console.log(JSON.stringify({...prior,counts,effectEvidenceSha256:createHash('sha256').update(bytes).digest('hex'),outcomes},null,2));
