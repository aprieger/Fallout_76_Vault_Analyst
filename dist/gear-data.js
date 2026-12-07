export const compatibility = {
    "revision": "0.3.0-compatibility.1",
    "rules": [
        {
            "id": "compat:effect:w:2:cryologists",
            "effectId": "effect:w:2:cryologists",
            "equipmentId": null,
            "category": "weapon",
            "equipmentSlot": null,
            "requiredTags": [],
            "star": 2,
            "outcome": "compatible",
            "scope": "all-items-in-category",
            "verification": {
                "status": "verified",
                "coverage": "complete",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.28.12",
                "sourceIds": [
                    "patch"
                ],
                "note": "Verified only the broad category eligibility stated in the official patch; named gear and other special restrictions require separate evidence."
            },
            "reason": "Official World Pets notes explicitly describe availability on all weapons."
        },
        {
            "id": "compat:effect:w:2:pyro-technicians",
            "effectId": "effect:w:2:pyro-technicians",
            "equipmentId": null,
            "category": "weapon",
            "equipmentSlot": null,
            "requiredTags": [],
            "star": 2,
            "outcome": "compatible",
            "scope": "all-items-in-category",
            "verification": {
                "status": "verified",
                "coverage": "complete",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.28.12",
                "sourceIds": [
                    "patch"
                ],
                "note": "Verified only the broad category eligibility stated in the official patch; named gear and other special restrictions require separate evidence."
            },
            "reason": "Official World Pets notes explicitly describe availability on all weapons."
        },
        {
            "id": "compat:effect:w:2:poisoners",
            "effectId": "effect:w:2:poisoners",
            "equipmentId": null,
            "category": "weapon",
            "equipmentSlot": null,
            "requiredTags": [],
            "star": 2,
            "outcome": "compatible",
            "scope": "all-items-in-category",
            "verification": {
                "status": "verified",
                "coverage": "complete",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.28.12",
                "sourceIds": [
                    "patch"
                ],
                "note": "Verified only the broad category eligibility stated in the official patch; named gear and other special restrictions require separate evidence."
            },
            "reason": "Official World Pets notes explicitly describe availability on all weapons."
        },
        {
            "id": "compat:effect:w:2:hazmat",
            "effectId": "effect:w:2:hazmat",
            "equipmentId": null,
            "category": "weapon",
            "equipmentSlot": null,
            "requiredTags": [],
            "star": 2,
            "outcome": "compatible",
            "scope": "all-items-in-category",
            "verification": {
                "status": "verified",
                "coverage": "complete",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.28.12",
                "sourceIds": [
                    "patch"
                ],
                "note": "Verified only the broad category eligibility stated in the official patch; named gear and other special restrictions require separate evidence."
            },
            "reason": "Official World Pets notes explicitly describe availability on all weapons."
        },
        {
            "id": "compat:effect:w:4:icemens",
            "effectId": "effect:w:4:icemens",
            "equipmentId": null,
            "category": "weapon",
            "equipmentSlot": null,
            "requiredTags": [],
            "star": 4,
            "outcome": "compatible",
            "scope": "all-items-in-category",
            "verification": {
                "status": "verified",
                "coverage": "complete",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.28.12",
                "sourceIds": [
                    "patch"
                ],
                "note": "Verified only the broad category eligibility stated in the official patch; named gear and other special restrictions require separate evidence."
            },
            "reason": "Official World Pets notes explicitly describe availability on all weapons."
        }
    ]
};
export const archetypes = {
    "revision": "0.3.0-archetypes.1",
    "records": [
        {
            "id": "general-purpose",
            "name": "General purpose",
            "description": "Editable player preference template; not a verified optimal build.",
            "preferences": {
                "equipmentTypes": [],
                "preferredWeaponTags": [],
                "playstyle": "general",
                "health": "unspecified",
                "vats": "unspecified",
                "stealth": "unspecified",
                "fireMode": "unspecified",
                "offensivePriorities": [],
                "defensivePriorities": [],
                "utilityPriorities": [],
                "preferredEffectIds": [],
                "damageTypes": [],
                "tradePreference": "normal",
                "collectorPreference": "normal"
            }
        },
        {
            "id": "full-health-ranged",
            "name": "Full-health ranged",
            "description": "Editable player preference template; not a verified optimal build.",
            "preferences": {
                "equipmentTypes": [
                    "weapon",
                    "armor"
                ],
                "preferredWeaponTags": [
                    "ranged"
                ],
                "playstyle": "general",
                "health": "full",
                "vats": "unspecified",
                "stealth": "unspecified",
                "fireMode": "unspecified",
                "offensivePriorities": [],
                "defensivePriorities": [],
                "utilityPriorities": [],
                "preferredEffectIds": [],
                "damageTypes": [],
                "tradePreference": "normal",
                "collectorPreference": "normal"
            }
        },
        {
            "id": "low-health-ranged",
            "name": "Low-health ranged",
            "description": "Editable player preference template; not a verified optimal build.",
            "preferences": {
                "equipmentTypes": [
                    "weapon",
                    "armor"
                ],
                "preferredWeaponTags": [
                    "ranged"
                ],
                "playstyle": "general",
                "health": "low",
                "vats": "unspecified",
                "stealth": "unspecified",
                "fireMode": "unspecified",
                "offensivePriorities": [],
                "defensivePriorities": [],
                "utilityPriorities": [],
                "preferredEffectIds": [],
                "damageTypes": [],
                "tradePreference": "normal",
                "collectorPreference": "normal"
            }
        },
        {
            "id": "vats-critical",
            "name": "VATS critical",
            "description": "Editable player preference template; not a verified optimal build.",
            "preferences": {
                "equipmentTypes": [
                    "weapon",
                    "armor"
                ],
                "preferredWeaponTags": [],
                "playstyle": "general",
                "health": "unspecified",
                "vats": "preferred",
                "stealth": "unspecified",
                "fireMode": "unspecified",
                "offensivePriorities": [
                    "critical-hits"
                ],
                "defensivePriorities": [],
                "utilityPriorities": [],
                "preferredEffectIds": [],
                "damageTypes": [],
                "tradePreference": "normal",
                "collectorPreference": "normal"
            }
        },
        {
            "id": "heavy-gunner",
            "name": "Heavy gunner",
            "description": "Editable player preference template; not a verified optimal build.",
            "preferences": {
                "equipmentTypes": [
                    "weapon",
                    "power_armor"
                ],
                "preferredWeaponTags": [
                    "heavy"
                ],
                "playstyle": "general",
                "health": "unspecified",
                "vats": "unspecified",
                "stealth": "unspecified",
                "fireMode": "unspecified",
                "offensivePriorities": [],
                "defensivePriorities": [],
                "utilityPriorities": [],
                "preferredEffectIds": [],
                "damageTypes": [],
                "tradePreference": "normal",
                "collectorPreference": "normal"
            }
        },
        {
            "id": "power-armor",
            "name": "Power armor",
            "description": "Editable player preference template; not a verified optimal build.",
            "preferences": {
                "equipmentTypes": [
                    "power_armor",
                    "chassis"
                ],
                "preferredWeaponTags": [],
                "playstyle": "general",
                "health": "unspecified",
                "vats": "unspecified",
                "stealth": "unspecified",
                "fireMode": "unspecified",
                "offensivePriorities": [],
                "defensivePriorities": [],
                "utilityPriorities": [],
                "preferredEffectIds": [],
                "damageTypes": [],
                "tradePreference": "normal",
                "collectorPreference": "normal"
            }
        },
        {
            "id": "melee",
            "name": "Melee",
            "description": "Editable player preference template; not a verified optimal build.",
            "preferences": {
                "equipmentTypes": [
                    "weapon",
                    "armor"
                ],
                "preferredWeaponTags": [
                    "melee"
                ],
                "playstyle": "general",
                "health": "unspecified",
                "vats": "unspecified",
                "stealth": "unspecified",
                "fireMode": "unspecified",
                "offensivePriorities": [
                    "melee"
                ],
                "defensivePriorities": [],
                "utilityPriorities": [],
                "preferredEffectIds": [],
                "damageTypes": [],
                "tradePreference": "normal",
                "collectorPreference": "normal"
            }
        },
        {
            "id": "stealth",
            "name": "Stealth",
            "description": "Editable player preference template; not a verified optimal build.",
            "preferences": {
                "equipmentTypes": [
                    "weapon",
                    "armor"
                ],
                "preferredWeaponTags": [],
                "playstyle": "general",
                "health": "unspecified",
                "vats": "unspecified",
                "stealth": "preferred",
                "fireMode": "unspecified",
                "offensivePriorities": [],
                "defensivePriorities": [],
                "utilityPriorities": [],
                "preferredEffectIds": [],
                "damageTypes": [],
                "tradePreference": "normal",
                "collectorPreference": "normal"
            }
        },
        {
            "id": "commando",
            "name": "Commando",
            "description": "Editable player preference template; not a verified optimal build.",
            "preferences": {
                "equipmentTypes": [
                    "weapon",
                    "armor"
                ],
                "preferredWeaponTags": [
                    "rifle"
                ],
                "playstyle": "general",
                "health": "unspecified",
                "vats": "unspecified",
                "stealth": "unspecified",
                "fireMode": "automatic",
                "offensivePriorities": [],
                "defensivePriorities": [],
                "utilityPriorities": [],
                "preferredEffectIds": [],
                "damageTypes": [],
                "tradePreference": "normal",
                "collectorPreference": "normal"
            }
        },
        {
            "id": "rifleman",
            "name": "Rifleman",
            "description": "Editable player preference template; not a verified optimal build.",
            "preferences": {
                "equipmentTypes": [
                    "weapon",
                    "armor"
                ],
                "preferredWeaponTags": [
                    "rifle"
                ],
                "playstyle": "general",
                "health": "unspecified",
                "vats": "unspecified",
                "stealth": "unspecified",
                "fireMode": "semi-automatic",
                "offensivePriorities": [],
                "defensivePriorities": [],
                "utilityPriorities": [],
                "preferredEffectIds": [],
                "damageTypes": [],
                "tradePreference": "normal",
                "collectorPreference": "normal"
            }
        },
        {
            "id": "shotgun",
            "name": "Shotgun",
            "description": "Editable player preference template; not a verified optimal build.",
            "preferences": {
                "equipmentTypes": [
                    "weapon",
                    "armor"
                ],
                "preferredWeaponTags": [
                    "shotgun"
                ],
                "playstyle": "general",
                "health": "unspecified",
                "vats": "unspecified",
                "stealth": "unspecified",
                "fireMode": "unspecified",
                "offensivePriorities": [],
                "defensivePriorities": [],
                "utilityPriorities": [],
                "preferredEffectIds": [],
                "damageTypes": [],
                "tradePreference": "normal",
                "collectorPreference": "normal"
            }
        }
    ]
};
export const synergies = {
    "revision": "0.3.0-synergies.1",
    "rules": [
        {
            "id": "bloodied.low",
            "effectId": "effect:w:1:bloodied",
            "criterion": "health",
            "value": "low",
            "alignment": "supports",
            "reason": "The December patch confirms the Bloodied bonus caps at 20% health; full damage scaling is unknown.",
            "verification": {
                "status": "verified",
                "coverage": "partial",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.28.12",
                "sourceIds": [
                    "patch"
                ],
                "note": "World Pets confirms the health threshold; maximum damage magnitude and full scaling curve remain unknown. Historical imported text is not current evidence."
            }
        },
        {
            "id": "bloodied.full",
            "effectId": "effect:w:1:bloodied",
            "criterion": "health",
            "value": "full",
            "alignment": "conflicts",
            "reason": "The low-health cap does not align with a full-health preference; no numeric damage prediction.",
            "verification": {
                "status": "verified",
                "coverage": "partial",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.28.12",
                "sourceIds": [
                    "patch"
                ],
                "note": "World Pets confirms the health threshold; maximum damage magnitude and full scaling curve remain unknown. Historical imported text is not current evidence."
            }
        },
        {
            "id": "element:cryo",
            "effectId": "effect:w:2:cryologists",
            "criterion": "damageTypes",
            "value": "cryo",
            "alignment": "supports",
            "reason": "The December patch specifies a corresponding 30% damage-type bonus; actual item damage composition is not established.",
            "verification": {
                "status": "verified",
                "coverage": "partial",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.28.12",
                "sourceIds": [
                    "patch"
                ],
                "note": "World Pets confirms a 30% bonus of the corresponding damage type and availability on all weapons. Damage calculation, actual element on a specific item and card wording remain unresolved."
            }
        },
        {
            "id": "element:fire",
            "effectId": "effect:w:2:pyro-technicians",
            "criterion": "damageTypes",
            "value": "fire",
            "alignment": "supports",
            "reason": "The December patch specifies a corresponding 30% damage-type bonus; actual item damage composition is not established.",
            "verification": {
                "status": "verified",
                "coverage": "partial",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.28.12",
                "sourceIds": [
                    "patch"
                ],
                "note": "World Pets confirms a 30% bonus of the corresponding damage type and availability on all weapons. Damage calculation, actual element on a specific item and card wording remain unresolved."
            }
        },
        {
            "id": "element:poison",
            "effectId": "effect:w:2:poisoners",
            "criterion": "damageTypes",
            "value": "poison",
            "alignment": "supports",
            "reason": "The December patch specifies a corresponding 30% damage-type bonus; actual item damage composition is not established.",
            "verification": {
                "status": "verified",
                "coverage": "partial",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.28.12",
                "sourceIds": [
                    "patch"
                ],
                "note": "World Pets confirms a 30% bonus of the corresponding damage type and availability on all weapons. Damage calculation, actual element on a specific item and card wording remain unresolved."
            }
        },
        {
            "id": "element:radiation",
            "effectId": "effect:w:2:hazmat",
            "criterion": "damageTypes",
            "value": "radiation",
            "alignment": "supports",
            "reason": "The December patch specifies a corresponding 30% damage-type bonus; actual item damage composition is not established.",
            "verification": {
                "status": "verified",
                "coverage": "partial",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.28.12",
                "sourceIds": [
                    "patch"
                ],
                "note": "World Pets confirms a 30% bonus of the corresponding damage type and availability on all weapons. Damage calculation, actual element on a specific item and card wording remain unresolved."
            }
        },
        {
            "id": "divers.water",
            "effectId": "effect:r:3:divers",
            "criterion": "utilityPriorities",
            "value": "water-recovery",
            "alignment": "supports",
            "reason": "The June patch describes health recovery in water; current behavior remains unverified.",
            "verification": {
                "status": "historical",
                "coverage": "partial",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.25.13",
                "sourceIds": [
                    "patch-infestations"
                ],
                "note": "Official June release confirms the changed health recovery rate; current patch not independently verified."
            }
        },
        {
            "id": "unyielding.low",
            "effectId": "effect:r:1:unyielding",
            "criterion": "health",
            "value": "low",
            "alignment": "supports",
            "reason": "September patch documents health breakpoints; current complete behavior is not verified.",
            "verification": {
                "status": "historical",
                "coverage": "partial",
                "verifiedAt": "2026-12-07",
                "gameVersion": "1.7.26.13",
                "sourceIds": [
                    "patch-slasher"
                ],
                "note": "September confirms breakpoints only; current-patch bonus amounts and scope remain unverified."
            }
        },
        {
            "id": "vital.vats",
            "effectId": "effect:w:2:vital",
            "criterion": "vats",
            "value": "preferred",
            "alignment": "supports",
            "reason": "Historical critical-hit association requires current verification.",
            "verification": {
                "status": "provisional",
                "coverage": "none",
                "verifiedAt": null,
                "gameVersion": null,
                "sourceIds": [
                    "mods",
                    "nuka"
                ],
                "note": "Phase 2 historical/provisional reference; current mechanics and restrictions are not comprehensively verified."
            }
        },
        {
            "id": "chameleon.stealth",
            "effectId": "effect:a:1:chameleon",
            "criterion": "stealth",
            "value": "preferred",
            "alignment": "supports",
            "reason": "Historical stealth association requires current verification.",
            "verification": {
                "status": "provisional",
                "coverage": "none",
                "verifiedAt": null,
                "gameVersion": null,
                "sourceIds": [
                    "mods",
                    "nuka"
                ],
                "note": "Phase 2 historical/provisional reference; current mechanics and restrictions are not comprehensively verified."
            }
        }
    ]
};
export const ratings = {
    "revision": "0.3.0-ratings.1",
    "records": [],
    "researchNotes": [
        "No approved source-specific tier records yet; do not infer community consensus.",
        "Guide scope, reuse permission, update date and methodology must be reviewed before approval."
    ]
};
export const assessments = {
    "revision": "0.3.0-assessments.1",
    "records": []
};
export const ruleset = {
    "version": "0.3.0-provisional.1",
    "catalogRevision": "0.3.0-seed.1",
    "mechanicsRevision": "0.3.0-mechanics.1",
    "compatibilityRevision": "0.3.0-compatibility.1",
    "archetypeRevision": "0.3.0-archetypes.1",
    "synergyRevision": "0.3.0-synergies.1",
    "ratingsRevision": "0.3.0-ratings.1",
    "assessmentRevision": "0.3.0-assessments.1",
    "publishedAt": "2026-12-07",
    "minConfidence": 0.8,
    "knowledgeMaxAgeDays": 90,
    "ratingMaxAgeDays": 90,
    "keepThreshold": 75,
    "tradeThreshold": 75,
    "preserveTradeThreshold": 50,
    "preserveCollectibilityThreshold": 50,
    "scrapMaxScore": 25,
    "ratingConflictDelta": 15,
    "assessmentConflictDelta": 15,
    "allowedRatingMethodologies": [],
    "allowedAssessmentMethodologies": [],
    "buildFitMethod": "equal-weight-explicit-preference-checks-v1",
    "productionScrapEnabled": false,
    "syntheticScrapEnabled": false,
    "notes": [
        "Thresholds are conservative application policy choices, not measured game or market facts.",
        "No real inventory scrap candidates in this revision."
    ]
};
