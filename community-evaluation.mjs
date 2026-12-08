// Opt-in bridge. Community ratings and trade observations are qualitative evidence.
import {catalog, legendary, sources, metadata} from './dist/catalog.js';
import {compatibility, archetypes, synergies, ratings, assessments, ruleset} from './dist/gear-data.js';
import {createEvaluationEngine} from './dist/evaluation.js';
import {projectKnowledge, aggregate, replayAt, hash} from './community.mjs';
import {loadCommunity} from './community-store.mjs';

export const baseKnowledge = {catalog, legendary, sources, metadata, compatibility, archetypes, synergies, ratings, assessments};
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const platforms = ['PC', 'Xbox', 'PlayStation'];

/** Only a caller-selected store can influence evaluation. The input is a replayed snapshot. */
export function createCommunityEvaluator(state, context) {
  if (context.platform !== undefined && !platforms.includes(context.platform)) throw Error('Invalid evaluation platform');
  const asOf = context.evaluatedAt.slice(0, 10);
  const gameVersion = context.gameVersion;
  state = state ? structuredClone(state) : null;
  const projection = state && gameVersion ? projectKnowledge(state, asOf, gameVersion)
    : {knowledge: baseKnowledge, rules: ruleset, communityRevision: 'unpublished'};
  const engine = createEvaluationEngine(projection.knowledge, projection.rules);
  // The published membership, not all submissions, determines what can appear in an evaluation.
  // Retired/disputed members remain visible as ineligible; unrelated pending records are invisible.
  const revision = state?.active == null ? null : state.revisions[state.active];
  const published = revision && revision.asOf <= asOf ? revision.submissionIds.map(id => state.submissions[id]) : [];
  const summaries = new Map();
  function summary(s) {
    const key = hash([s.type, s.target, s.scope]);
    if (!summaries.has(key)) summaries.set(key, aggregate(state, {
      type: s.type, target: s.target, scope: s.scope, asOf, gameVersion
    }, {publishedOnly: true}));
    return summaries.get(key);
  }
  return {
    knowledge: projection.knowledge, rules: projection.rules, communityRevision: projection.communityRevision,
    evaluateItem(item, profiles, prefs, c) {
      if (hash(c)!==hash(context)) throw Error('Community evaluator context mismatch');
      const result = engine.evaluateItem(item, profiles, prefs, c);
      if (!revision || !gameVersion) return result;
      const observations = [], trade = [];
      if (result.equipmentMatch.status === 'matched' && result.equipmentObservation) {
        const gear = result.equipmentObservation;
        const matchedEffects = result.effectObservations.filter(x => x.matchStatus === 'matched' && x.effectId !== null);
        const effectIds = matchedEffects.map(x => x.effectId);
        const completeConfiguration = item.stars !== null && matchedEffects.length === item.stars;
        function scoped(s) {
          return s.scope.category === gear.category &&
            (s.scope.platform === undefined || s.scope.platform === context.platform) &&
            (s.scope.subtype === undefined || gear.tags.includes(s.scope.subtype)) &&
            (s.scope.equipmentSlot === undefined || gear.slot === s.scope.equipmentSlot) &&
            (s.scope.star === undefined || matchedEffects.some(x => x.slot === s.scope.star &&
              (!effectIds.includes(s.target) || x.effectId === s.target))) &&
            (s.scope.configuration === undefined || completeConfiguration && equal(effectIds, s.scope.configuration));
        }
        for (const profile of result.profileSnapshots) {
          const targets = new Set([gear.id, gear.category, profile.archetypeId, ...effectIds]);
          const seen = new Set();
          for (const s of published) {
            if (s.type !== 'rating' || !targets.has(s.target) || s.scope.archetype !== profile.archetypeId || !scoped(s)) continue;
            const key = hash([s.target, s.scope]);
            if (seen.has(key)) continue;
            seen.add(key);
            observations.push({...summary(s), profileId: profile.id});
          }
        }
        // A trade platform is never inferred. General base-item opinions are labelled by their scope.
        if (context.platform) {
          const seen = new Set();
          for (const s of published) {
            if (s.type !== 'trade' || s.target !== gear.id || s.scope.platform !== context.platform || !scoped(s) ||
                s.scope.archetype !== undefined && !result.profileSnapshots.some(p => p.archetypeId === s.scope.archetype)) continue;
            const key = hash(s.scope);
            if (seen.has(key)) continue;
            seen.add(key);
            trade.push(summary(s));
          }
        }
      }
      const refs = [...new Set([...observations, ...trade].flatMap(x => x.sourceIds))].sort().map(id => {
        const s = state.sources[id];
        return {id, title: s.title, url: s.url, publishedAt: s.publishedAt, reviewedAt: s.reviewedAt,
          authority: s.authority, methodology: s.methodology, reuse: s.reuse};
      });
      result.versions.community = projection.communityRevision;
      result.communityEvidence = {revision: projection.communityRevision, methodology: 'unanimous-independent-v1',
        ratings: observations, trade, sources: refs};
      if ([...observations, ...trade].some(o => o.conflict)) {
        const reason = 'Published scoped community evidence disagrees; no consensus.';
        result.reviewReasons.push(reason);
        result.warnings.push(reason);
        result.scrapBlockers.push(reason);
        if (result.recommendation !== 'PROTECTED') {
          result.recommendation = 'REVIEW';
          result.recommendationRuleId = 'policy.community-conflict';
          result.recommendationReasons = [...result.recommendationReasons, reason];
        }
      }
      // Never set a numeric score, increase confidence, or override hard protection.
      return result;
    }
  };
}

export function evaluatorForStore(path, context) {
  return createCommunityEvaluator(path ? replayAt(loadCommunity(path,{required:true}), context.evaluatedAt.slice(0, 10)) : null, context);
}

/** Compare identical snapshot rows/profile sets without exposing their private IDs. */
export function compareEvaluations(before, after) {
  const a = new Map(before.map(e => [e.itemId, e])), b = new Map(after.map(e => [e.itemId, e]));
  if (a.size !== before.length || b.size !== after.length || a.size !== b.size || [...a.keys()].some(k => !b.has(k))) {
    throw Error('Compare the same inventory snapshot');
  }
  const out = {records: a.size, changedRecommendations: 0, changedCompatibility: 0, changedConfidence: 0,
    newlyKnownScores: 0, newlyUnknownScores: 0, newlyStaleEvidence: 0, changedCommunityEvidence: 0, changedIdentity: 0,
    itemsRequiringReview: 0, itemsWithChangedEvidence: 0, checklistsRequiringRevalidation: null};
  const dims = e => [e.combat, e.trade, e.collectibility, e.utility, e.setContribution,
    ...Object.entries(e.buildCompatibility).sort(([x], [y]) => x.localeCompare(y)).map(([, v]) => v)];
  const stale = e => e.knowledgeObservations.filter(o => o.identityFreshness === 'stale' || o.mechanicsFreshness === 'stale').length;
  for (const [id, x] of a) {
    const y = b.get(id), dx = dims(x), dy = dims(y);
    if (!equal(Object.keys(x.buildCompatibility).sort(), Object.keys(y.buildCompatibility).sort())) throw Error('Compare identical profile sets');
    out.changedRecommendations += +(x.recommendation !== y.recommendation);
    out.changedCompatibility += +!equal(x.compatibility, y.compatibility);
    out.changedConfidence += +(x.confidence !== y.confidence);
    out.changedIdentity += +!equal(x.equipmentMatch, y.equipmentMatch);
    out.changedCommunityEvidence += +!equal(x.communityEvidence, y.communityEvidence);
    out.newlyKnownScores += dy.filter((d, i) => d.value !== null && dx[i].value === null).length;
    out.newlyUnknownScores += dy.filter((d, i) => d.value === null && dx[i].value !== null).length;
    out.newlyStaleEvidence += Math.max(0, stale(y) - stale(x));
    out.itemsRequiringReview += +(y.recommendation === 'REVIEW');
    const strip = ({evaluatedAt, context, ...e}) => e;
    out.itemsWithChangedEvidence += +!equal(strip(x), strip(y));
  }
  return out;
}
