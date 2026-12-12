/** Synthetic mathematical fixtures only. No Fallout 76 balance or real ratings. */
import {fixture,registry,scope,claim} from './phase7-knowledge.mjs';
export const cases=[
 {kind:'magazine',role:'general-ranged',stats:{damage:100,attack_rate:10,magazine_capacity:20,reload_time:2,startup_time:0},expected:500},
 {kind:'heavy-magazine',role:'free-aim-heavy',stats:{damage:100,attack_rate:10,magazine_capacity:20,reload_time:2,startup_time:1},expected:400},
 {kind:'single-shot-explosive',role:'explosive',stats:{damage:100,cycle_time:2},expected:50},
 {kind:'conventional-melee',role:'melee',stats:{damage:100,attack_rate:2},expected:200},
 {kind:'continuous-melee',role:'melee',stats:{tick_damage:10,tick_rate:10,active_time:3,recovery_time:1},expected:75},
 {kind:'continuous-specialized',role:'specialized-utility',stats:{tick_damage:10,tick_rate:10,active_time:3,recovery_time:1},expected:75}
];
const statUnits={damage:'damage',attack_rate:'attacks_per_second',magazine_capacity:'count',reload_time:'seconds',startup_time:'seconds',cycle_time:'seconds',tick_damage:'damage',tick_rate:'ticks_per_second',active_time:'seconds',recovery_time:'seconds'};
const plain=({reviewerId,reviewedAt,...c})=>c;
export function cycleFixture(c){
 const bundle=fixture(),reg=registry(),target=bundle.claims.scopes.find(s=>s.id==='synthetic-scope-target');
 for(const s of bundle.claims.scopes)if(s.roleId!==null)s.roleId=c.role;
 target.effectId=null;target.star=null;
 bundle.benchmarks.references.find(x=>x.id===target.referenceId).effects=[];
 const methodology=bundle.claims.methodologies[0];methodology.properties=[...new Set([...methodology.properties,...Object.keys(c.stats),'sustained_dps'])];methodology.statUnits=Object.fromEntries(Object.keys(c.stats).map(k=>[k,statUnits[k]]));
 bundle.claims.records=bundle.claims.records.filter(x=>!['synthetic-base','synthetic-bonus'].includes(x.id));
 const inputs=Object.entries(c.stats).map(([key,value])=>claim('synthetic-input-'+key,'synthetic-target',key,value,statUnits[key],target.id));
 bundle.claims.records.push(...inputs);
 for(const [id,value] of [['synthetic-claim-low',0],['synthetic-claim-high',1000]])Object.assign(bundle.claims.records.find(c=>c.id===id),{property:'sustained_dps',unit:'damage_per_second',value});
 Object.assign(bundle.mechanics.records[0],{statUnits:methodology.statUnits,claims:inputs.map(plain),rules:[],conditions:[]});
 Object.assign(bundle.benchmarks.records[0],{roleId:c.role,metric:'sustained_dps',unit:'damage_per_second',lower:0,upper:1000});
 return {bundle,registry:reg,plan:{scenarioId:'synthetic-scenario',roleId:c.role,methodologyId:'synthetic-method',levelMin:50,levelMax:50,criteria:[{metric:'sustained_dps',weight:100,critical:true}],context:{},cycleModel:c.kind}};
}

/** General legality and exact per-scenario measurements may share a single legal reference. */
export function multiScenarioFixture(){
 const b=fixture(),reg=registry();
 // Move legality claims to dedicated general-scope records without changing the reference configurations.
 for(const r of b.benchmarks.references){const original=b.claims.scopes.find(s=>s.referenceId===r.id),s=scope('synthetic-legal-scope-'+r.id,r.equipmentId,null,{contextId:'general',referenceId:r.id,roleId:null});b.claims.scopes.push(s);b.claims.records.find(c=>c.id===r.legalityClaimId).scopeId=s.id;}
 const originalScopes=b.claims.scopes.filter(s=>s.contextId==='synthetic-scenario'),scopeIds=new Map(originalScopes.map(s=>[s.id,s.id+'-second']));
 b.claims.scopes.push(...originalScopes.map(s=>({...structuredClone(s),id:scopeIds.get(s.id),contextId:'synthetic-scenario-second'})));
 const originalClaims=b.claims.records.filter(c=>scopeIds.has(c.scopeId)),claimIds=new Map(originalClaims.map(c=>[c.id,c.id+'-second']));
 b.claims.records.push(...originalClaims.map(c=>({...structuredClone(c),id:claimIds.get(c.id),scopeId:scopeIds.get(c.scopeId),dependencyIds:c.dependencyIds.map(d=>claimIds.get(d)??d)})));
 const model=structuredClone(b.mechanics.records[0]);model.revision+='-second';model.scopeId=scopeIds.get(model.scopeId);model.claims=model.claims.map(c=>({...c,id:claimIds.get(c.id),scopeId:scopeIds.get(c.scopeId),dependencyIds:c.dependencyIds.map(d=>claimIds.get(d)??d)}));model.rules=model.rules.map(r=>({...r,id:r.id+'-second',parameterClaimId:claimIds.get(r.parameterClaimId),evidenceIds:r.evidenceIds.map(d=>claimIds.get(d)??d)}));b.mechanics.records.push(model);
 b.scenarios.records.push({...structuredClone(b.scenarios.records[0]),id:'synthetic-scenario-second',evidenceIds:['synthetic-claim-low-second'],assumptions:['Second synthetic scenario']});
 const old=b.benchmarks.records[0];b.benchmarks.records.push({...structuredClone(old),id:old.id+'-second',contextId:'synthetic-scenario-second',scenarioId:'synthetic-scenario-second',lowerClaimId:claimIds.get(old.lowerClaimId),upperClaimId:claimIds.get(old.upperClaimId),evidenceIds:old.evidenceIds.map(id=>claimIds.get(id)??id)});
 return {bundle:b,registry:reg};
}

/** Four-slot fixture with a legal three-slot neutral comparator. Other slots are explicit zero synthetic effects. */
export function fourStarFixture(){
 const b=fixture(),reg=registry();
 for(const slot of [2,3,4])reg.effects.push({...structuredClone(reg.effects[0]),id:'synthetic-effect-'+slot,name:'Synthetic effect '+slot,star:slot});
 const target=b.benchmarks.references.find(r=>r.id==='synthetic-reference-target');target.effects=[1,2,3,4].map(slot=>({slot,effectId:slot===1?'synthetic-effect':'synthetic-effect-'+slot}));
 // For this synthetic method, each effect has an explicit base-stat handling rule.
 // Deliberately leave slots 2–4 without modeled parameters in this negative fixture.
 const neutralId='synthetic-reference-three';const neutralScope=scope('synthetic-scope-three','synthetic-target',null,{contextId:'synthetic-scenario',referenceId:neutralId,roleId:'general-ranged'});
 b.claims.scopes.push(neutralScope);const legality=claim('synthetic-legal-three','synthetic-target','configuration_legal',true,null,neutralScope.id);b.claims.records.push(legality);
 b.benchmarks.references.push({...structuredClone(target),id:neutralId,effects:target.effects.slice(0,3),legalityClaimId:legality.id});
 for(const slot of [2,3,4]){const effectId='synthetic-effect-'+slot,s=scope('synthetic-scope-general-'+slot,null,effectId,{star:slot});b.claims.scopes.push(s);b.claims.records.push(claim('synthetic-compatible-'+slot,effectId,'compatibility',true,null,s.id));}
 // The incomplete model must abstain rather than silently omit slots 2–4.
 return {bundle:b,registry:reg};
}

/** Complete synthetic four-star model, exact claim subscopes and legal neutral three-star model. */
export function completeFourStarFixture(){
 const {bundle:b,registry:reg}=fourStarFixture();const model=b.mechanics.records[0];const target=b.benchmarks.references.find(r=>r.id==='synthetic-reference-target'),neutral=b.benchmarks.references.find(r=>r.id==='synthetic-reference-three');
 const shared={stackingGroup:'synthetic-sum',stackingPolicy:'sum',limitClaimId:null};Object.assign(model.rules[0],shared);
 function addEffectModel(m,ref,slot,value){const f=ref.effects.find(e=>e.slot===slot);const s=scope('synthetic-exact-'+ref.id+'-'+slot,ref.equipmentId,f.effectId,{star:slot,contextId:'synthetic-scenario',referenceId:ref.id,roleId:'general-ranged'});b.claims.scopes.push(s);const c=claim('synthetic-param-'+ref.id+'-'+slot,f.effectId,'damage_bonus',value,'damage',s.id);b.claims.records.push(c);m.claims.push(plain(c));m.rules.push({id:'synthetic-mod-'+ref.id+'-'+slot,subjectId:f.effectId,targetStat:'damage',conditionId:slot===1?'synthetic-vats':null,parameterClaimId:c.id,operation:'add',stageId:'add',evidenceIds:[c.id],...shared});}
 for(const slot of [2,3,4])addEffectModel(model,target,slot,slot===4?10:0);
 const base=claim('synthetic-three-base','synthetic-target','damage',100,'damage','synthetic-scope-three');b.claims.records.push(base);
 const m={...structuredClone(model),revision:'synthetic-three-model',scopeId:'synthetic-scope-three',claims:[plain(base)],rules:[]};
 for(const slot of [1,2,3])addEffectModel(m,neutral,slot,slot===1?20:0);b.mechanics.records.push(m);
 return {bundle:b,registry:reg};
}
