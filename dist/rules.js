import { isObject, nonempty, unitNumber, scoreNumber, uniqueStrings, isDate } from './knowledge.js';
export function validateRuleset(r) {
    if (!isObject(r))
        return ['Invalid ruleset'];
    const errors = [];
    for (const k of ['version', 'catalogRevision', 'mechanicsRevision', 'compatibilityRevision', 'archetypeRevision', 'synergyRevision', 'ratingsRevision', 'assessmentRevision'])
        if (!nonempty(r[k]))
            errors.push('Missing ruleset version field: ' + k);
    if (!isDate(r.publishedAt) || !unitNumber(r.minConfidence) || r.minConfidence <= 0 || !['knowledgeMaxAgeDays', 'ratingMaxAgeDays'].every(k => typeof r[k] === 'number' && Number.isSafeInteger(r[k]) && r[k] > 0))
        errors.push('Invalid ruleset confidence/freshness');
    for (const k of ['keepThreshold', 'tradeThreshold', 'preserveTradeThreshold', 'preserveCollectibilityThreshold', 'scrapMaxScore', 'ratingConflictDelta', 'assessmentConflictDelta'])
        if (!scoreNumber(r[k]))
            errors.push('Invalid ruleset score threshold: ' + k);
    if (scoreNumber(r.scrapMaxScore) && scoreNumber(r.keepThreshold) && scoreNumber(r.tradeThreshold) && scoreNumber(r.preserveTradeThreshold) && scoreNumber(r.preserveCollectibilityThreshold) && (r.scrapMaxScore >= Math.min(r.keepThreshold, r.tradeThreshold, r.preserveTradeThreshold, r.preserveCollectibilityThreshold)))
        errors.push('Scrap threshold overlaps preservation thresholds');
    if (!uniqueStrings(r.allowedRatingMethodologies) || !uniqueStrings(r.allowedAssessmentMethodologies) || r.buildFitMethod !== 'equal-weight-explicit-preference-checks-v1' || r.productionScrapEnabled !== false || typeof r.syntheticScrapEnabled !== 'boolean' || !uniqueStrings(r.notes))
        errors.push('Invalid ruleset methodology or unsafe production scrap flag');
    return errors;
}
