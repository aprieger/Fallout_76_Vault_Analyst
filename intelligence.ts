import type {Item} from './importer.js';
import type {ItemEvaluation} from './evaluation.js';
import type {Configuration,IntelligenceV2,ValueAssessment} from './intelligence-types.js';
import {unknownGrade} from './scoring.js';
import {resolveConfiguration} from './configuration.js';
/** No V2 ratings are published in Phase 7.1; existing reviewed legacy results stay separate. */
export function foundationIntelligence(item:Item,legacy:Pick<ItemEvaluation,'recommendation'|'protectionReasons'|'profileSnapshots'>,config:Configuration=resolveConfiguration(item)):IntelligenceV2{
 const methodology='foundation-7.1-unrated';const unknown=(context:string,reason='No approved contextual mechanical benchmark')=>unknownGrade(context,methodology,reason);
 const value=(contextId:string):ValueAssessment=>({level:'unknown',status:'unknown',confidenceBand:'unknown',contextId,evidenceIds:[],sourceIds:[],ruleIds:[],reasons:['No approved V2 value methodology'],blockers:['knowledge_unpublished']});
 const nonCombat=['chassis','underarmor','protective_apparel'].includes(item.category);const combatUnknown=(context:string)=>nonCombat?{...unknown(context,'Conventional combat assessment not applicable'),status:'not_applicable' as const,missingKnowledge:[]}:unknown(context);
 const protectedItem=legacy.recommendation==='PROTECTED'||legacy.protectionReasons.length>0;
 return {schemaVersion:2,basePotential:combatUnknown('base'),configuration:{...combatUnknown('configuration'),missingKnowledge:nonCombat?[]:config.unresolved},builds:Object.fromEntries(legacy.profileSnapshots.map(p=>[p.id,combatUnknown(p.id)])),scenarios:{},effectContributions:config.effects.map(e=>({...e,contextId:'configuration',marginalScoreRange:null,fit:unknown('configuration'),synergyIds:[]})),trade:value('trade'),collectibility:value('collectibility'),utility:unknown('utility'),crafting:value('crafting'),setContribution:null,comparison:null,upgrades:[],actionEligibility:[{action:'KEEP',status:'unknown',reasonCodes:['v2_unrated'],evidenceIds:[]},{action:'TRADE',status:protectedItem?'blocked':'unknown',reasonCodes:[protectedItem?'protected':'v2_unrated'],evidenceIds:[]},{action:'SELL',status:'blocked',reasonCodes:['shadow_only',...(protectedItem?['protected']:[])],evidenceIds:[]},{action:'SCRIP',status:'blocked',reasonCodes:['shadow_only',...(protectedItem?['protected']:[])],evidenceIds:[]},{action:'SCRAP_CANDIDATE',status:'blocked',reasonCodes:['production_disabled'],evidenceIds:[]}]};
}
