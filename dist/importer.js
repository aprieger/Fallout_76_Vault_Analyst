const obj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v) => typeof v === 'number' && Number.isFinite(v) ? v : null;
const integer = (v, min, max = Number.MAX_SAFE_INTEGER) => typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max ? v : null;
const str = (v) => typeof v === 'string' ? v : null;
const norm = (s) => s.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
const categories = { 4: 'weapon', 8: 'armor', 16: 'apparel', 32: 'food', 64: 'aid', 1024: 'note', 3072: 'plan', 131072: 'holotape', 16384: 'junk', 32768: 'mod', 8192: 'misc', 12290: 'misc', 532482: 'misc', 532480: 'misc', 540672: 'junk' };
const boolKeys = ['favorite', 'isTransferLocked', 'canBeTransferLocked', 'isQuestItem', 'isSharedQuestItem', 'isTradable', 'scrapAllowed', 'isLegendary', 'hasUniqueEffect', 'isPremium', 'isSetItem', 'isSetBonusActive', 'isWeightless', 'isLearnedRecipe', 'isOffered', 'isAutoScrappable'];
const statKeys = ['itemLevel', 'weight', 'weightInStash', 'itemValue', 'equipState', 'currentHealth', 'maximumHealth', 'durability', 'weaponDisplayAccuracy', 'weaponDisplayRange', 'weaponDisplayRateOfFire', 'damage', 'filterFlag', 'itemCategory', 'offerValue'];
export function parseInventory(text, catalog = [], importId = globalThis.crypto.randomUUID()) {
    if (new TextEncoder().encode(text).length > 25 * 1024 * 1024)
        throw Error('Export exceeds 25 MiB limit');
    const root = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (!obj(root) || root.modName !== 'Invent-O-Matic-Extractor' || String(root.version) !== '3.02' || !obj(root.characterInventories))
        throw Error('Unsupported exporter/schema; expected Invent-O-Matic-Extractor 3.02');
    const items = [];
    const issues = [];
    const characters = [];
    for (const [character, c] of Object.entries(root.characterInventories)) {
        characters.push(character);
        if (!obj(c)) {
            issues.push({ path: character, message: 'Invalid character container' });
            continue;
        }
        for (const [key, location] of [['playerInventory', 'player'], ['stashInventory', 'stash']]) {
            const rows = c[key];
            if (!Array.isArray(rows)) {
                issues.push({ path: `${character}/${key}`, message: 'Missing or invalid inventory array' });
                continue;
            }
            for (const [index, raw] of rows.entries()) {
                const path = `${character}/${key}/${index}`;
                const row = obj(raw) ? raw : {};
                const local = [];
                const warn = (message) => local.push({ path, message });
                if (!obj(raw))
                    warn('Invalid row object');
                const originalName = str(row.text);
                if (!originalName?.trim())
                    warn('Missing item name');
                const quantity = integer(row.count, 1);
                if (quantity === null)
                    warn('Invalid quantity');
                const stars = integer(row.numLegendaryStars, 0, 4);
                if (stars === null)
                    warn('Invalid star count');
                const flag = integer(row.filterFlag, 0);
                let category = flag === null ? 'unknown' : categories[flag] ?? 'unknown';
                if (category === 'unknown')
                    warn('Unknown category flag');
                const candidate = (originalName ?? '').replace(/^\(\d+(?:\.\d+)?\)\s*/, '').replace(/\s*¢$/, '').trim();
                const base = candidate.replace(/^(?:Executioner's|Hunter's|Instigating|Juggernaut's|Anti-armor|Aristocrat's|Bloodied|Bolstering|Chameleon|Cloaking|Exterminator's|Ghoul Slayer's|Gourmand's|Heavyweight|Life Saving|Mutant Slayer's|Mutant's|Nocturnal|Overeater's|Quad|Regenerating|Stalker's|Troubleshooter's|Two Shot|Unyielding|Vampire's|Vanguard's|Zealot's|Adrenal)\s+/i, '').replace(/^Prototype X-01 /i, 'X-01 ');
                const matches = catalog.filter(x => (x.category === category || (category === 'armor' && ['power_armor', 'underarmor', 'chassis'].includes(x.category))) && [x.name, ...x.aliases].some(a => norm(a) === norm(candidate) || norm(candidate).endsWith(' ' + norm(a))));
                // Prefer exact alias matches; suffix matches are deliberately not confirmed.
                const exact = matches.filter(x => [x.name, ...x.aliases].some(a => norm(a) === norm(candidate) || norm(a) === norm(base)));
                const match = exact.length === 1 ? exact[0] : null;
                if (match)
                    category = match.category;
                else
                    warn(exact.length > 1 ? 'Ambiguous catalog match' : 'Unmatched catalog item');
                const effects = [];
                const cardEntries = [];
                if (!Array.isArray(row.ItemCardEntries))
                    warn('Missing or invalid ItemCardEntries');
                else
                    for (const e of row.ItemCardEntries) {
                        if (!obj(e)) {
                            warn('Invalid card entry');
                            continue;
                        }
                        const entry = {};
                        for (const k of ['text', 'value', 'damageType', 'difference', 'diffRating', 'precision', 'showAsDescription', 'duration', 'projectileCount', 'hideDifference', 'originalValue'])
                            if (['string', 'number', 'boolean'].includes(typeof e[k]))
                                entry[k] = e[k];
                        cardEntries.push(entry);
                        if (e.text === 'DESC' && typeof e.value === 'string')
                            for (const line of e.value.split(/\r?\n/)) {
                                const m = line.match(/^(.*?)\s*(¬+)\s*$/);
                                if (!m)
                                    continue;
                                const slot = m[2].length;
                                if (slot > 4) {
                                    warn('Unsupported effect slot');
                                    continue;
                                }
                                if (effects.some(x => x.slot === slot))
                                    warn('Duplicate effect slot');
                                effects.push({ slot, description: m[1].trim(), canonicalId: null });
                            }
                    }
                effects.sort((a, b) => a.slot - b.slot);
                if (stars !== null && (effects.length !== stars || effects.some((e, i) => e.slot !== i + 1)))
                    warn('Legendary slots do not match declared count');
                const flags = {};
                for (const k of boolKeys) {
                    flags[k] = typeof row[k] === 'boolean' ? row[k] : null;
                    if (flags[k] === null)
                        warn(`Missing or invalid ${k}`);
                }
                const stats = {};
                for (const k of statKeys) {
                    stats[k] = num(row[k]);
                    if (stats[k] === null)
                        warn(`Missing or invalid ${k}`);
                }
                const vendor = {};
                if (obj(row.vendingData))
                    for (const k of ['machineType', 'price', 'isVendedOnOtherMachine', 'isUsedOnOtherCampMachine', 'assignEnabled', 'unassignEnabled', 'readOnly']) {
                        const v = row.vendingData[k];
                        if (typeof v === 'boolean' || typeof v === 'number')
                            vendor[k] = v;
                    }
                const protectedItem = flags.favorite || flags.isTransferLocked || flags.isQuestItem || flags.isSharedQuestItem;
                items.push({ id: `${importId}:${items.length}`, character, location, originalName, canonicalName: match?.name ?? null, catalogId: match?.id ?? null, category, quantity, stars, effects, flags, stats, cardEntries, vendor: obj(row.vendingData) ? vendor : null, recommendation: protectedItem ? 'PROTECTED' : 'REVIEW', issues: local });
                issues.push(...local);
            }
        }
    }
    return { importId, schemaVersion: 'iom-3.02-v1', exporterVersion: String(root.version), characters, items, issues };
}
