"""Phase 7.3.8. Decode native legendary operations, exact curve points and
reachable ENCH/MGEF/PERK records. No ownership, legality or runtime assertions.
Only the existing pinned native snapshots are used; no raw assets are emitted.
"""
import argparse
import json
import struct
from pathlib import Path
from reference_10mm import (VERSION, MASTER, field, fid, u32, mod_data, need,
                            load_pinned_reference_cache)
from reference_base import ROOT, SCHEMA, f32, id_array, decode_base_reference
from normalize_curves import path_key

SLOTS = {1: '001E32C8', 2: '004E89A8', 3: '004E89A9', 4: '004E89AA'}
TARGETS = {'00787E6E': 'ma_legendarycrafting_weapon',
           '005FF5F5': 'ma_legendarycrafting_weaponranged',
           '0060D1A6': 'ma_legendarycrafting_weaponmelee'}


def condition(b):
    need(len(b) == 32, 'Unsupported CTDA size')
    # Comparison flags/operator are preserved independently. Global operands
    # cannot be resolved from this cache (no GLOB snapshot).
    return {'type': b[0], 'function': struct.unpack_from('<H', b, 8)[0],
            'comparison': None if b[0] & 4 else f32(b, 4),
            'comparisonGlobal': fid(b, 4) if b[0] & 4 else None,
            'parameter1': fid(b, 12), 'parameter2': fid(b, 16),
            'runOn': u32(b, 20), 'reference': fid(b, 24),
            'parameter3': struct.unpack_from('<i', b, 28)[0]}


def curve(ix, tables, cid):
    r = ix['curv'][cid]
    paths = {path_key(bytes.fromhex(f['hex']).rstrip(b'\0').decode('ascii'))
             for f in r['fields'] if f['tag'] in ('CRVE', 'JASF')}
    matches = sorted(paths.intersection(tables))
    need(len(matches) == 1, 'Missing or ambiguous effect curve')
    points, sha = tables[matches[0]]
    need(all(a['x'] < b['x'] for a, b in zip(points, points[1:])), 'Ambiguous curve coordinates')
    return {'formId': cid, 'editorId': r['editorId'], 'recordSha256': r['payloadSha256'],
            'path': matches[0], 'curveSha256': sha, 'points': points}


def perk_entries(r):
    """Read entry-point effects and condition tab positions, not arbitrary VMAD."""
    entries = []
    entry = None
    tab = None
    for f in r['fields']:
        tag, b = f['tag'], bytes.fromhex(f['hex'])
        if tag == 'PRKE':
            need(entry is None and len(b) == 2, 'Unsupported PERK header')
            entry = {'kind': b[0], 'rank': b[1], 'conditions': [], 'parameters': []}
            tab = None
        elif tag == 'PRKF':
            need(entry is not None and not b, 'Invalid PERK terminator')
            entries.append(entry)
            entry = None
        elif entry is not None:
            if tag == 'DATA' and entry['kind'] == 2:
                need(len(b) == 4 and 'entryPoint' not in entry, 'Unsupported PERK entry')
                entry.update(entryPoint=b[0], function=b[1], tabCount=b[2], unknown=b[3])
            elif tag == 'PRKC':
                need(len(b) == 1, 'Invalid condition tab')
                tab = b[0]
            elif tag == 'CTDA':
                need(tab is not None, 'Missing PERK condition tab')
                entry['conditions'].append({'tab': tab, **condition(b)})
            elif tag in ('EPFT', 'EPFB', 'EPFD', 'EPF2', 'EPF3'):
                entry['parameters'].append({'tag': tag, 'size': len(b),
                                            'raw': b.hex()})
            else:
                entry.setdefault('unsupportedTags', []).append(tag)
    need(entry is None, 'Unterminated PERK entry')
    # Interpret only plain float parameters, leaving other unions raw.
    for e in entries:
        types = [p for p in e['parameters'] if p['tag'] == 'EPFT']
        values = [p for p in e['parameters'] if p['tag'] == 'EPFD']
        e['floatParameter'] = (f32(bytes.fromhex(values[0]['raw']), 0)
                              if len(types) == len(values) == 1 and types[0]['raw'] == '01'
                              and values[0]['size'] == 4 else None)
    return {'formId': r['formId'], 'editorId': r['editorId'], 'sha256': r['payloadSha256'],
            'scripted': any(f['tag'] == 'VMAD' for f in r['fields']),
            'topConditions': [condition(bytes.fromhex(f['hex'])) for f in r['fields'][:next((i for i,f in enumerate(r['fields']) if f['tag']=='PRKE'),len(r['fields']))] if f['tag']=='CTDA'],
            'entries': entries}


def enchantment(ix, eid):
    r = ix['ench'][eid]
    entries = []
    e = None
    for f in r['fields']:
        tag, b = f['tag'], bytes.fromhex(f['hex'])
        if tag == 'EFID':
            need(len(b) == 4, 'Invalid EFID')
            m = ix['mgef'][fid(b)]
            d = field(m, 'DATA', 160)
            e = {'magicEffectId': m['formId'], 'editorId': m['editorId'],
                 'sha256': m['payloadSha256'], 'archetype': u32(d, 68),
                 'actorValueId': fid(d, 72), 'perkId': fid(d, 140),
                 'magicFlags': u32(d, 0), 'castingType': u32(d, 84),
                 'delivery': u32(d, 88), 'associatedItem': fid(d, 12),
                 'scripted': any(g['tag'] == 'VMAD' for g in m['fields']),
                 'magicConditions': [condition(bytes.fromhex(g['hex'])) for g in m['fields'] if g['tag'] == 'CTDA'],
                 'conditions': [], 'curveId': None, 'magnitudeActorValue': None,
                 'magnitudeFlags': None, 'magnitude': None, 'duration': None, 'area': None,
                 'otherTags': []}
            entries.append(e)
        elif e is not None:
            if tag == 'EFIT':
                need(len(b) in (16, 24) and e['magnitude'] is None, 'Unsupported EFIT layout')
                e.update(magnitude=f32(b, 4), area=u32(b, 8), duration=u32(b, 12), effectEntryId=u32(b, 0))
            elif tag in ('CVT0', 'MAGA', 'MAGF'):
                need(len(b) == 4, 'Unsupported magnitude link')
                key = {'CVT0':'curveId','MAGA':'magnitudeActorValue','MAGF':'magnitudeFlags'}[tag]
                need(e[key] is None, 'Duplicate magnitude link')
                e[key] = u32(b, 0) if tag == 'MAGF' else fid(b)
            elif tag == 'CTDA':
                e['conditions'].append(condition(b))
            elif tag not in ('CODV', 'MIID'):
                e['otherTags'].append(tag)
    need(entries and all(e['magnitude'] is not None for e in entries), 'Missing enchantment entries')
    return {'formId': eid, 'editorId': r['editorId'], 'sha256': r['payloadSha256'],
            'scripted': any(f['tag'] == 'VMAD' for f in r['fields']), 'effects': entries}


def decode_effect(ix, tables, row):
    r = ix['omod'][row['formId']]
    need(r['editorId'] == row['editorId'] and r['flags'] & 16 and not r['flags'] & 4,
         'Native legendary identity mismatch')
    _, _, attach = mod_data(r)
    need(attach == SLOTS[row['slot']] and ix['kywd'][attach]['editorId'] == 'ap_Legendary'+str(row['slot']), 'Legendary slot mismatch')
    target = fid(field(r, 'MNAM', 4))
    need(target in TARGETS and ix['kywd'][target]['editorId'] == TARGETS[target], 'Unknown target keyword')
    operations, hashes, blockers = [], {}, []
    active = set()
    def walk(mid):
        need(mid not in active and mid not in hashes and len(hashes)<128, 'Repeated/cyclic legendary includes')
        active.add(mid)
        m = ix['omod'][mid]
        hashes[mid] = m['payloadSha256']
        b = field(m, 'DATA')
        children, ops, _ = mod_data(m)
        pos = 24 + 4*u32(b,20)
        pos += 4+8*u32(b,pos)
        if any(b[pos+i*7+4:pos+i*7+7] != bytes((0,0,1)) for i in range(len(children))):
            blockers.append('conditional_includes:'+mid)
        if any(f['tag'] in ('ENAM','DNAM','FNAM','XNAM','VMAD') for f in m['fields']):
            blockers.append('conditional_or_scripted_omod:'+mid)
        for p in ops:
            value = f32(b,p['offset']+12) if p['type']==1 else struct.unpack_from('<i',b,p['offset']+12)[0] if p['type']==0 else p['value1']
            operations.append({**p, 'record': mid, 'value': value,
                               'linkedFormId': f'{p["value1"]:08X}' if p['type'] in (4,6) else None,
                               'actorValueParameter': f32(b,p['offset']+16) if p['type']==6 else None})
        for child in children:walk(child)
        active.remove(mid)
    walk(r['formId'])
    enchantments, perks, curves = {}, {}, {}
    curve_ids = {o['curve'] for o in operations if o['curve'] != '00000000'}
    for o in operations:
        if o['property'] != 65:continue
        if o['type'] != 4 or o['function'] != 2 or o['linkedFormId'] not in ix['ench']:
            blockers.append('unsupported_enchantment_link');continue
        try:
            en = enchantment(ix, o['linkedFormId']);enchantments[en['formId']] = en
            for e in en['effects']:
                if e['curveId'] not in (None,'00000000'):curve_ids.add(e['curveId'])
                if e['perkId'] != '00000000':
                    perks[e['perkId']] = perk_entries(ix['perk'][e['perkId']])
        except (ValueError,KeyError,IndexError,struct.error) as exc:
            blockers.append('enchantment_or_perk:'+str(exc))
    for cid in sorted(curve_ids):
        try:curves[cid] = curve(ix,tables,cid)
        except (ValueError,KeyError,IndexError,struct.error) as exc:blockers.append('curve:'+cid+':'+str(exc))
    return {**row,'attach':attach,'target':target,'targetEditorId':TARGETS[target],
            'recordHashes':hashes,'operations':operations,'enchantments':list(enchantments.values()),
            'perks':list(perks.values()),'curves':list(curves.values()),'blockers':sorted(set(blockers))}


def evaluate(cache):
    return evaluate_loaded(load_pinned_reference_cache(cache))


def evaluate_loaded(loaded):
    snaps, ix, tables, archive_hash = loaded
    cohort = json.loads((ROOT/'data/weapon-effect-cohort.json').read_text(encoding='utf8'))
    base = json.loads((ROOT/'data/weapon-base-cohort.json').read_text(encoding='utf8'))
    need(len(cohort['effects'])==44 and sum(r['occurrences'] for r in cohort['effects'])==150,'Wrong original effects cohort')
    effects = [decode_effect(ix,tables,row) for row in cohort['effects']]
    # Existing December patch claims outside the fixed acceptance cohort.
    # These five records are checked only for their native numerical parameters.
    patch_rows = [
        ('effect:w:4:icemens',4,'00792985','mod_Legendary_Weapon4_Icemens'),
        ('effect:w:2:cryologists',2,'0083DA6D','mod_Legendary_Weapon2_Cryo'),
        ('effect:w:2:pyro-technicians',2,'00849316','mod_Legendary_Weapon2_Fire'),
        ('effect:w:2:poisoners',2,'00849317','mod_Legendary_Weapon2_Poison'),
        ('effect:w:2:hazmat',2,'004F5776','mod_Legendary_Weapon2_RadiationDamage')]
    patch_effects = [decode_effect(ix,tables,dict(effectId=e,slot=slot,formId=form,editorId=editor,occurrences=0))
                     for e,slot,form,editor in patch_rows]
    # Only native default fields; explicitly do not infer installed mod state.
    weapons=[]
    for row in base['records']:
        r=ix['weap'][row['formId']]
        ref=decode_base_reference(ix,tables,row)
        b=field(r,'DNAM',170)
        cr=[f for f in r['fields'] if f['tag']=='CRDT']
        critical=field(r,'CRDT',12) if cr else None
        trace=ref['trace']
        weapons.append({'equipmentId':row['equipmentId'],'level':row['level'],'formId':r['formId'],
                        'sha256':r['payloadSha256'],'named':bool(row.get('namedMod')),
                        'keywords':id_array(r,'KWDA'),'attachPoints':id_array(r,'APPR'),
                        'templateResolved':ref['identityResolved'] and trace is not None and not ref['blockers'],
                        'traceBlockers':trace['blockers'] if trace else ['no_template_trace'],
                        'templateOperations':trace['operations'] if trace else [],
                        'raw':{**ref['raw'],'fullPowerSeconds':f32(b,130),
                               'criticalDamageMultiplier':f32(critical,0) if critical else None,
                               'criticalChargeBonus':f32(critical,4) if critical else None}})
    return {'schemaVersion':1,'status':'reference-only','productionEligible':False,'grade':None,
            'version':VERSION,'sourceSha256':MASTER,'archiveSha256':archive_hash,'schemaSource':SCHEMA,
            'snapshotHashes':{k:s['snapshotSha256'] for k,s in snaps.items()},'effects':effects,'weapons':weapons,'patchFactEffects':patch_effects}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('cache',type=Path);a=p.parse_args()
    print(json.dumps(evaluate(a.cache),indent=2,allow_nan=False))
