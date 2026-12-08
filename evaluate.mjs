import {readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {catalog,legendary,sources,metadata} from './dist/catalog.js';
import {compatibility,archetypes,synergies,ratings,assessments,ruleset} from './dist/gear-data.js';
import {parseInventory} from './dist/importer.js';
import {createEvaluationEngine,defaultUserPreferences} from './dist/evaluation.js';
import {profileFromArchetype} from './dist/builds.js';
function main(){
 const [file,...args]=process.argv.slice(2);if(!file||file.startsWith('--'))throw Error('Usage: npm run evaluate -- export.ini [--archetype ID ...] [--profiles profiles.json] [--preferences preferences.json] [--as-of ISO_UTC] [--game-version VERSION] [--import-game-version VERSION]');
 const opts={archetypes:[],asOf:new Date().toISOString(),gameVersion:metadata.gameVersion,importGameVersion:null};
 const keys={'--profiles':'profiles','--preferences':'preferences','--as-of':'asOf','--game-version':'gameVersion','--import-game-version':'importGameVersion'};
 for(let i=0;i<args.length;i+=2){const [key,value]=[args[i],args[i+1]];if(!value||value.startsWith('--'))throw Error('Option requires a value');if(key==='--archetype')opts.archetypes.push(value);else if(Object.hasOwn(keys,key))opts[keys[key]]=value;else throw Error('Unknown CLI option');}
 if(statSync(file).size>25*1024*1024)throw Error('Export exceeds 25 MiB limit');
 const jsonFile=p=>{if(statSync(p).size>1024*1024)throw Error('Configuration exceeds 1 MiB limit');return JSON.parse(readFileSync(p,'utf8'));};
 const prefs=opts.preferences?jsonFile(opts.preferences):defaultUserPreferences;
 const profiles=opts.profiles?jsonFile(opts.profiles):(opts.archetypes.length?opts.archetypes:['general-purpose']).map(id=>{const a=archetypes.records.find(x=>x.id===id);if(!a)throw Error('Unknown archetype ID');return profileFromArchetype(a);});
 if(opts.profiles&&opts.archetypes.length)throw Error('Choose either --profiles or --archetype');
 const engine=createEvaluationEngine({catalog,legendary,sources,metadata,compatibility,archetypes,synergies,ratings,assessments},ruleset);
 const bytes=readFileSync(file);const importId='evaluation-'+createHash('sha256').update(bytes).digest('hex');const inventory=parseInventory(bytes.toString('utf8'),catalog,importId,legendary);const equipment=inventory.items.filter(i=>[4,8].includes(i.stats.filterFlag)||i.category==='protective_apparel');
 const context={evaluatedAt:opts.asOf,gameVersion:opts.gameVersion,importGameVersion:opts.importGameVersion};
 const tally=values=>{const m=new Map();for(const v of values)m.set(v,(m.get(v)??0)+1);return Object.fromEntries([...m.entries()].sort((a,b)=>String(a[0])<String(b[0])?-1:1));};
 const evaluated=equipment.map(item=>engine.evaluateItem(item,profiles,prefs,context));
 const recs=['KEEP','TRADE','REVIEW','SCRAP_CANDIDATE','PROTECTED'];const byRecommendation=Object.fromEntries(recs.map(r=>[r,evaluated.filter(x=>x.recommendation===r).length]));
 const scores=evaluated.flatMap(e=>[e.combat,e.trade,e.collectibility,e.utility,e.setContribution,...Object.values(e.buildCompatibility)]);
 const compat=evaluated.flatMap(e=>e.compatibility);const effects=evaluated.flatMap(e=>e.effectObservations);
 const archetypeSummary=Object.fromEntries([...new Set(profiles.map(p=>archetypes.records.some(a=>a.id===p.archetypeId)?p.archetypeId:'custom'))].sort().map(a=>{const relevant=evaluated.flatMap(e=>e.profileSnapshots.filter(p=>p.archetypeId===a).map(p=>e.buildCompatibility[p.id]));return [a,{profileItemEvaluations:relevant.length,numericScores:relevant.filter(d=>d.value!==null).length,unknownScores:relevant.filter(d=>d.value===null).length}];}));
 const dimensionCoverage=Object.fromEntries(['combat','trade','collectibility','utility','setContribution'].map(d=>[d,{known:evaluated.filter(e=>e[d].value!==null).length,unknown:evaluated.filter(e=>e[d].value===null).length}]));
 console.log(JSON.stringify({context,exporterVersion:inventory.exporterVersion,exporterGameVersion:null,importGameVersionAttribution:opts.importGameVersion===null?'unknown':'user-confirmed',rulesetVersion:ruleset.version,catalogRevision:metadata.catalogVersion,inventoryRecords:inventory.items.length,evaluatedEquipment:evaluated.length,byCategory:tally(equipment.map(i=>i.category)),byRecommendation,byArchetype:archetypeSummary,unknownOrUnresolvedEffects:effects.filter(e=>e.effectId===null).length,declaredMissingEffectSlots:equipment.reduce((n,i)=>n+Math.max(0,(i.stars??0)-i.effects.length),0),compatibility:tally(compat.map(c=>c.status)),unknownCompatibilityReasons:tally(compat.filter(c=>c.status==='unknown').flatMap(c=>c.reasons)),incompleteEvidenceReasons:tally(evaluated.flatMap(e=>e.scrapBlockers)),compatibilityConflicts:compat.filter(c=>c.conflict||c.status==='incompatible').length,requiresReview:byRecommendation.REVIEW,excludedBySafetyRules:evaluated.filter(e=>e.scrapBlockers.length).length,exclusionsByReason:tally(evaluated.flatMap(e=>e.scrapBlockers)),knowledgeFreshness:tally(evaluated.flatMap(e=>e.knowledgeObservations.flatMap(o=>[o.identityFreshness,o.mechanicsFreshness]))),confidenceDistribution:tally(evaluated.map(e=>e.confidence===0?'zero/insufficient':e.confidence<ruleset.minConfidence?'below-minimum':'meets-minimum')),dimensionCoverage,allDimensionsComplete:evaluated.filter(e=>[e.combat,e.trade,e.collectibility,e.utility,e.setContribution,...Object.values(e.buildCompatibility)].every(d=>d.value!==null)&&Object.keys(e.buildCompatibility).length>0).length,numericDimensionScores:scores.filter(d=>d.value!==null).length,unknownDimensionScores:scores.filter(d=>d.value===null).length,notes:['Aggregate only; no character names, item rows or imported IDs.','Processed does not mean verified or numerically scored.','No real-inventory scrap candidates enabled.']},null,2));
}
try{main()}catch(e){console.error('Evaluation failed. Check input schema, file permissions, profile configuration and command options.');process.exitCode=1;}
