import {loadRelease} from './release-manifest.mjs';
import {validateRelease} from './knowledge-release.mjs';
validateRelease(loadRelease());
import {catalog,legendary,sources,metadata} from './dist/catalog.js';
import {compatibility,archetypes,synergies,ratings,assessments,ruleset} from './dist/gear-data.js';
import {validateEvaluationKnowledge} from './dist/evaluation.js';
const errors=validateEvaluationKnowledge({catalog,legendary,sources,metadata,compatibility,archetypes,synergies,ratings,assessments},ruleset);
if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}else console.log('Validated pinned release, reviewed knowledge sidecar, catalog, sources, compatibility, profiles, ratings, assessments and ruleset revisions.');
