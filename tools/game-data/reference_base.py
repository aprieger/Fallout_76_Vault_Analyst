"""Phase 7.3.7: exact-level native base/template references for the fixed 27 types.

Only WEAP-local fields and reachable native OMODs are interpreted. No owned
installed mods, projectile/explosion mechanics, gameplay grade or live patch
certification are inferred. The caller reuses the TypeScript arithmetic layer.
"""
import argparse
import json
import math
import struct
from pathlib import Path

from reference_10mm import (VERSION, MASTER, field, fid, u32, mod_data, need,
                            load_pinned_reference_cache)
from normalize_curves import exact_point, path_key

ROOT = Path(__file__).resolve().parents[2]
SCHEMA = {'commit': '063dd7521543617a84bfb998fe2664d6ed3aa59a',
          'fo76Blob': 'bb9291f21342197a56045a8586374fb5278fb8ce',
          'commonBlob': 'babc72f79b408c8be1909afb4a1c7f5e6c6c0fb5'}
# Explicitly recognized, mechanically orthogonal OMOD properties for these
# limited native-field metrics (not combat performance). IDs are from FO76's
# gdWeaponPropertyEnum. Unknown properties block rather than being ignored.
HANDLING_PROPERTIES = {0, 1, 2, 3, 4, 6, 8, 9, 10, 25, 29, 30, 31, 32,
                       *range(33, 51), *range(52, 65), 66, 67, 68, 69, 70, 71,
                       72, 73, 74, 75, 76, 78, 80, 81, 82, 83, 84, 85, 86, 87,
                       88, 89, 90, 91, 92, 93, 95, 96, 97, 98, 99, 100, 101,
                       102, 103, 104, 105, 107, 108, 110, 111, 112, 113, 114}
# 7=secondary damage; 12=capacity; 28=attack damage; 51=projectiles;
# 65=enchantments; 77=damage type values; 79=AP; 94=actor values;
# 106=damage bonus multiplier; 109=ammo consumption. Enchantments and actor
# values can alter several metrics; direct native values remain available.
KNOWN_PROPERTIES = HANDLING_PROPERTIES | {7, 12, 28, 51, 65, 77, 79, 94, 106, 109}


def f32(b, o):
    v = struct.unpack_from('<f', b, o)[0]
    need(math.isfinite(v), 'Nonfinite native float')
    return v


def id_array(r, tag):
    b = field(r, tag)
    need(len(b) % 4 == 0, 'Invalid ' + tag + ' array')
    return [fid(b, i) for i in range(0, len(b), 4)]


def templates(r):
    """Decode simple OBTS layouts with an explicit keyword array. No rank/level
    extrapolation and no interpretation of embedded property arrays."""
    result = []
    for i, f in enumerate(r['fields']):
        if f['tag'] != 'OBTS':
            continue
        b = bytes.fromhex(f['hex'])
        need(len(b) >= 18, 'Short OBTS')
        count, properties = u32(b, 0), u32(b, 4)
        off = 18 + 4 * b[15]
        need(b[14] in (0, 1) and len(b) == off + 7 * count + 24 * properties,
             'Unsupported OBTS layout')
        result.append({'fieldIndex': i, 'default': b[14] == 1,
                       'levelMin': b[8], 'levelMax': b[10],
                       'parent': struct.unpack_from('<h', b, 12)[0],
                       'keywords': [fid(b, p) for p in range(16, off - 2, 4)],
                       'minLevelForRanks': b[off - 2], 'altLevelsPerTier': b[off - 1],
                       'properties': properties,
                       'includes': [{'formId': fid(b, p), 'flags': list(b[p+4:p+7])}
                                    for p in range(off, off + 7 * count, 7)]})
    return result


def select_template(r, row, ix):
    ts = templates(r)
    if row.get('namedMod'):
        custom = ix['omod'][row['namedMod']]
        need(custom['editorId'] == row['namedEditorId'], 'Named OMOD identity mismatch')
        matches = [t for t in ts if not t['default'] and row['namedMod'] in
                   [m['formId'] for m in t['includes']] and
                   row['templateKeyword'] in [ix['kywd'][k]['editorId'] for k in t['keywords']]]
        need(len(matches) == 1, 'Named template not uniquely linked')
        _, _, attach = mod_data(custom)
        need(attach in id_array(r, 'APPR'), 'Named OMOD attach point missing')
    else:
        matches = [t for t in ts if t['default']]
        need(len(matches) == 1 and not matches[0]['keywords'], 'Ambiguous default template')
    t = matches[0]
    need(t['parent'] == -1 and t['properties'] == 0 and
         (not t['levelMin'] or t['levelMin'] <= row['level']) and
         (not t['levelMax'] or t['levelMax'] >= row['level']) and
         all(m['flags'] == [0, 0, 1] for m in t['includes']),
         'Unsupported template inheritance, level restriction or properties')
    return t


def trace_template(t, ix):
    """Enumerate reachable OMODs, including all alternatives of a NONE collection.
    Collection children are *possible*, not all installed. Only metrics invariant
    to every alternative may use this trace. No effect of duplicate paths is
    assumed: each visit is retained and the TS evaluator rejects ambiguous ops.
    """
    operations, hashes, blockers, collections = [], {}, [], []
    active = set()
    visits = 0

    def walk(mid, possible=False):
        nonlocal visits
        visits += 1
        need(visits <= 2000 and len(active) < 64 and mid not in active,
             'Cyclic/excessive OMOD dependencies')
        active.add(mid)
        m = ix['omod'][mid]
        hashes[mid] = m['payloadSha256']
        b = field(m, 'DATA')
        need(len(b) >= 28, 'Short OMOD DATA')
        if any(x['tag'] in ('ENAM', 'DNAM', 'FNAM', 'XNAM', 'VMAD') for x in m['fields']):
            blockers.append('conditional_or_scripted_mod:' + mid)
        if m['flags'] & 16:
            blockers.append('legendary_mod:' + mid)
        if b[10:14] == b'NONE':
            # This specific native collection layout has no parent/property/item
            # arrays. The last byte of each include may affect selection, so all
            # children are traversed as possible alternatives, never combined.
            n = u32(b, 0)
            need(u32(b, 4) == u32(b, 20) == u32(b, 24) == 0 and n > 0 and
                 len(b) == 28 + 7 * n, 'Unsupported OMOD collection layout')
            children = [fid(b, p) for p in range(28, len(b), 7)]
            need(len(set(children)) == len(children) and
                 all(b[p+4:p+7] == bytes((0, 0, 1)) for p in range(28, len(b), 7)),
                 'Unsupported OMOD collection children')
            collections.append({'formId': mid, 'alternatives': children})
            for c in children:
                walk(c, True)
        else:
            children, props, _ = mod_data(m)
            pos = 24 + 4 * u32(b, 20)
            pos += 4 + 8 * u32(b, pos)
            need(all(b[pos+i*7+4:pos+i*7+7] == bytes((0, 0, 1)) for i in range(len(children))),
                 'Optional/level-dependent included OMOD')
            for p in props:
                if p['property'] not in KNOWN_PROPERTIES:
                    blockers.append('unknown_property:' + str(p['property']))
                if p['property'] == 31:
                    need(p['type'] == 4 and ((p['function'] in (0, 2) and p['value1'] == 0 and p['value2'] == 0) or
                         (p['function'] in (1, 2) and f'{p["value1"]:08X}' in ix['kywd'])), 'Unsupported keyword change')
                    if p['value1'] == 0:
                        blockers.append('keyword_null_operation_unresolved')
                operations.append({'record': mid, 'offset': p['offset'],
                                   'property': p['property'], 'type': p['type'],
                                   'function': p['function'], 'possibleAlternative': possible,
                                   'value1': f32(b, p['offset']+12) if p['type'] == 1 else p['value1'],
                                   'value2Raw': p['value2'], 'curve': p['curve']})
            for c in children:
                walk(c, possible)
        active.remove(mid)
    for m in t['includes']:
        walk(m['formId'])
    if (t['minLevelForRanks'] or t['altLevelsPerTier']) and any(p['property'] == 10 for p in operations):
        blockers.append('rank_dependent_template')
    return {'recordHashes': hashes, 'operations': operations,
            'collections': collections, 'blockers': sorted(set(blockers))}


def curve_point(ix, tables, curve_id, level):
    c = ix['curv'][curve_id]
    # Same exact-point semantics as Phase 7.3.6; no interpolation or guess
    # from an EditorID. CRVE/JASF ambiguity is rejected, not first-match wins.
    paths = {path_key(bytes.fromhex(f['hex']).rstrip(b'\0').decode('ascii'))
             for f in c['fields'] if f['tag'] in ('CRVE', 'JASF')}
    matches = sorted(paths.intersection(tables))
    need(len(matches) == 1, 'Missing or ambiguous damage curve path')
    points, sha = tables[matches[0]]
    value = exact_point(points, level)
    need(value is not None and math.isfinite(value) and value >= 0, 'Missing exact damage curve point')
    return {'curveId': curve_id, 'curvePath': matches[0], 'curveSha256': sha,
            'curveRecordSha256': c['payloadSha256'], 'point': value}


def decode_base_reference(ix, tables, row):
    result = {'equipmentId': row['equipmentId'], 'weapon': row['formId'],
              'editorId': row['editorId'], 'level': row['level'], 'ownedRecords': row['count'],
              'status': 'reference-only', 'productionEligible': False, 'grade': None,
              'templateScope': 'named-native-template' if row.get('namedMod') else 'native-default',
              'identityResolved': False, 'eligibleLevels': [], 'raw': None, 'channels': [],
              'curveBlockers': [], 'template': None, 'trace': None, 'blockers': []}
    try:
        r = ix['weap'][row['formId']]
        need(r['editorId'] == row['editorId'] and not r['flags'] & 4,
             'Native identity/nonplayable record mismatch')
        keywords = id_array(r, 'KWDA')
        names = {ix['kywd'][k]['editorId'] for k in keywords}
        need('ObjectTypeWeapon' in names, 'Missing weapon keyword')
        levels = [v[0] for v in struct.iter_unpack('<I', field(r, 'EILV'))]
        need(levels == sorted(set(levels)) and min(levels) > 0 and row['level'] in levels,
             'Inventory level not in native EILV')
        b = field(r, 'DNAM', 170)
        rgw3 = [f for f in r['fields'] if f['tag'] == 'RGW3']
        rg = field(r, 'RGW3', 53) if rgw3 else None
        need(b[68] != 9 or rg is not None, 'Missing ranged weapon RGW3')
        tags = {f['tag'] for f in r['fields']}
        result['eligibleLevels'] = levels
        result['weaponSha256'] = r['payloadSha256']
        result['identityResolved'] = not bool(row.get('namedMod'))
        capacity, ammo = struct.unpack_from('<HH', b, 64)
        # Distinguish direct record fields from runtime magazine sizes or rate.
        result['raw'] = {'weaponType': b[68], 'flags': u32(b, 60),
                         'capacityUnits': capacity, 'ammoUnitsPerAttack': ammo,
                         'baseDamageField': struct.unpack_from('<H', b, 81)[0],
                         'secondaryDamageField': f32(b, 69), 'apCost': f32(b, 126),
                         'speed': f32(b, 4), 'reloadSpeed': f32(b, 8),
                         'attackDelaySeconds': f32(b, 36),
                         'projectiles': rg[52] if rg else None,
                         'damageMultiplier': f32(rg, 40) if rg else None,
                         'reloadAnimationSeconds': f32(rg, 20) if rg else None,
                         'ammoFormId': fid(b), 'projectileOverrideId': fid(rg) if rg else None,
                         'keywords': sorted(n for n in names if n.startswith(('WeaponType', 'Anims', 'VATSWeapon', 'IsAmmoType', 'IsSingleShotWeapon'))),
                         'conditionScaling': 'DAMS' in tags,
                         'intrinsicFields': sorted(tags.intersection({'CNAM', 'NNAM', 'VMAD', 'EITM'}))}
        # Direct channel curves, independent of success of default-template
        # resolution. Do not add the DNAM fallback to an exact CVT0 point.
        try:
            if 'CVT0' in tags:
                result['channels'].append({'channel': 'CVT0', 'damageTypeId': None,
                                           **curve_point(ix, tables, fid(field(r, 'CVT0', 4)), row['level'])})
        except (ValueError, KeyError, IndexError, struct.error) as e:
            result['curveBlockers'].append(str(e))
        try:
            if 'DAMA' in tags:
                dama = field(r, 'DAMA')
                need(len(dama) > 0 and len(dama) % 12 == 0, 'Unsupported DAMA array layout')
                seen_types = set()
                for off in range(0, len(dama), 12):
                    kind, cid = fid(dama, off), fid(dama, off + 8)
                    need(kind != '00000000' and kind not in seen_types, 'Duplicate/unknown DAMA type')
                    seen_types.add(kind)
                    # DMGT identities are retained as IDs; the cache contains no
                    # DMGT records and no type-name mapping is fabricated.
                    result['channels'].append({'channel': 'DAMA', 'damageTypeId': kind,
                                               'rawAmount': u32(dama, off + 4),
                                               **curve_point(ix, tables, cid, row['level'])})
        except (ValueError, KeyError, IndexError, struct.error) as e:
            result['curveBlockers'].append(str(e))
        if not result['channels']:
            result['curveBlockers'].append('No WEAP-local damage curve; linked projectile/explosion or other model required')
        t = select_template(r, row, ix)
        result['template'] = t
        result['identityResolved'] = True
        result['trace'] = trace_template(t, ix)
    except (ValueError, KeyError, IndexError, struct.error) as e:
        result['blockers'].append(str(e))
    if not result['identityResolved'] or result['raw'] is None:
        result['status'] = 'blocked'
    return result


def evaluate(cache):
    return evaluate_loaded(load_pinned_reference_cache(cache))


def evaluate_loaded(loaded):
    snaps, ix, tables, archive_hash = loaded
    cohort = json.loads((ROOT / 'data/weapon-base-cohort.json').read_text(encoding='utf8'))
    rows = cohort['records']
    need(len(rows) == 27 and len({r['equipmentId'] for r in rows}) == 27 and
         sum(r['count'] for r in rows) == 61, 'Original cohort changed')
    return {'schemaVersion': 1, 'status': 'reference-only', 'productionEligible': False,
            'version': VERSION, 'sourceSha256': MASTER, 'schemaSource': SCHEMA,
            'snapshotHashes': {k:s['snapshotSha256'] for k,s in snaps.items()},
            'archiveSha256': archive_hash, 'archiveOverrideStatus': 'unverified',
            'references': [decode_base_reference(ix, tables, row) for row in rows]}


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('cache', type=Path)
    args = p.parse_args()
    print(json.dumps(evaluate(args.cache), indent=2, allow_nan=False))
