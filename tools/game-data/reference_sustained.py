"""Pinned 10mm ordinary-mod search, using only already acquired native records.
Static attachment candidates are not proof of crafting/drop legality.
"""
import argparse
import json
from pathlib import Path
from reference_10mm import load_pinned_reference_cache, evaluate_loaded, mod_data, field, fid, u32, need
from reference_base import f32, id_array, templates, ROOT
from reference_effects import decode_effect
from reference_targets import validate_target, PIN
from acquire import load
from reference_potential import ORTHOGONAL

SLOTS = {'receiver': '00024004', 'magazine': '0005D4D7'}
# AP and critical damage cannot affect the declared no-AP/no-critical scenario.
# Other native properties are not silently classified as irrelevant.
SAFE = ORTHOGONAL | {2, 3, 33, 34, 41, 42, 79, 83, 90, 102}
TIMING = {4, 76}


def trace_choice(ix, root, slot, expected_children):
    """Return exact operands or a blocker; reject ambiguous includes/stacking."""
    hashes, operations, visited = {}, [], set()
    def walk(mid):
        need(mid not in visited and len(visited) < 128, 'duplicate_or_excessive_include')
        visited.add(mid)
        m = ix['omod'][mid]
        hashes[mid] = m['payloadSha256']
        need(not m['flags'] & (4 | 16), 'deleted_or_legendary_record')
        need(not any(f['tag'] in ('ENAM','DNAM','FNAM','XNAM','VMAD') for f in m['fields']), 'unresolved_modifier_metadata')
        raw = field(m, 'DATA')
        children, props, _ = mod_data(m)
        pos = 24 + 4*u32(raw,20)
        pos += 4 + 8*u32(raw,pos)
        need(all(raw[pos+i*7+4:pos+i*7+7] == b'\0\0\1' for i in range(len(children))), 'conditional_include')
        for p in props:
            prop = p['property']
            need(p['curve'] == '00000000', 'linked_curve')
            need(prop in SAFE | TIMING, 'unresolved_property:' + str(prop))
            if prop in TIMING:
                need(p['type'] == 1 and p['function'] == 1 and p['value2'] == 0, 'unresolved_timing_operation')
                operations.append({'record':mid, 'property':prop, 'parameter':f32(raw,p['offset']+12)})
        for c in children:
            walk(c)
    r = ix['omod'][root]
    b = field(r, 'DATA')
    children_slots = [fid(b,i) for i in range(24,24+4*u32(b,20),4)]
    need(children_slots == expected_children, 'changed_child_slots')
    walk(root)
    need(len(operations) <= 1 and all(o['property'] == (4 if slot == 'receiver' else 76) and o['parameter'] > -1 for o in operations), 'unresolved_timing_stacking')
    return {'operations':operations, 'recordHashes':hashes}


def locked_roll_evidence(cache, ix, tables, weapon):
    """Check complete linked native effect chains for the two narrow roll models."""
    target=validate_target(load(cache/'targeted-1.7.28.16-20261214-091712-072271ce.json'))
    cohort=json.loads((ROOT/'data/weapon-effect-cohort.json').read_text(encoding='utf8'))
    names=['executioners','vital','last-shot']
    effects={}
    for name in names:
        row=next(r for r in cohort['effects'] if r['effectId'].endswith(':'+name))
        effect=decode_effect(ix,tables,row)
        need(not effect['blockers'] and effect['target'] in id_array(weapon,'KWDA') and effect['attach'] in id_array(weapon,'APPR'),'Unresolved locked effect static attachment')
        need(not any(p['scripted'] or p['topConditions'] for p in effect['perks']),'Unresolved perk scope')
        effects[name]=effect
    def get_entry(name, id, entrypoint):
        p=next(p for p in effects[name]['perks'] if p['formId']==id)
        need(len(p['entries'])==1,'Ambiguous perk entry')
        e=p['entries'][0]
        need(e['entryPoint']==entrypoint and e['function']==2,'Unknown perk operation')
        return e,p['sha256']
    execute, eh=get_entry('executioners','004F6AA6',167)
    last, lh=get_entry('last-shot','006069ED',167)
    roll, rh=get_entry('last-shot','0077176B',198)
    def global_value(id,name):
        r=target[id];need(r['editorId']==name,'Wrong global identity')
        return {'value':f32(field(r,'FLTV',4),0),'recordHash':r['payloadSha256'],'formId':id}
    threshold=global_value('006BE8E3','LGND_ExecuteHealthThreshold')
    chance=global_value('006C20BB','LGND_LastShotChance')
    need(len(execute['conditions'])==1 and execute['conditions'][0]['function']==430 and execute['conditions'][0]['type']==164 and execute['conditions'][0]['comparisonGlobal']==threshold['formId'],'Unknown Executioner condition')
    need(len(roll['conditions'])==1 and roll['conditions'][0]['function']==77 and roll['conditions'][0]['type']==164 and roll['conditions'][0]['comparisonGlobal']==chance['formId'],'Unknown Last Shot roll condition')
    need([(c['function'],c['type'],c['comparison']) for c in last['conditions']]==[(756,0,0),(930,64,0)],'Unknown Last Shot trigger')
    v=[o for o in effects['vital']['operations'] if o['property']==90]
    need(len(v)==1 and v[0]['type']==1 and v[0]['function']==2 and v[0]['curve']=='00000000' and v[0]['value2']==0,'Unknown Vital operation')
    need(execute['floatParameter']==.5 and last['floatParameter']==1 and roll['floatParameter']==1 and chance['value']==25 and v[0]['value']==.5,'Unexpected locked-roll parameters')
    return {'targetSnapshotSha256':PIN,'executioners':{'threshold':threshold,'bonus':execute['floatParameter'],'perkHash':eh,'conditions':execute['conditions'],'omodHashes':effects['executioners']['recordHashes']},'lastShot':{'chance':chance,'bonus':last['floatParameter'],'perkHash':lh,'rollPerkHash':rh,'conditions':last['conditions'],'rollConditions':roll['conditions'],'omodHashes':effects['last-shot']['recordHashes']},'vital':{'criticalBonus':v[0]['value'],'omodHashes':effects['vital']['recordHashes']}}

def evaluate(cache):
    loaded = load_pinned_reference_cache(cache)
    _, ix, tables, _ = loaded
    reference = evaluate_loaded(cache, loaded)
    weapon = ix['weap']['00004822']
    need('00017E69' in id_array(weapon,'KWDA'), 'wrong weapon target')
    defaults = {'receiver':'001F660E','magazine':'0005EAE6'}
    candidates = {s:[] for s in SLOTS}
    other_slots = {}
    for mid, r in sorted(ix['omod'].items()):
        if not any(f['tag']=='MNAM' and f['hex']=='697e0100' for f in r['fields']):
            continue
        _, _, attach = mod_data(r)
        slot = next((k for k,v in SLOTS.items() if v == attach), None)
        if slot is None:
            other_slots.setdefault(attach,[]).append(mid)
            continue
        entry = {'root':mid,'editorId':r['editorId'],'slot':attach,'rootHash':r['payloadSha256']}
        try:
            need(not r['flags'] & (4|16|256) and not r['editorId'].lower().startswith('zzz'), 'excluded_template_or_retired_root')
            b = field(ix['omod'][defaults[slot]],'DATA')
            expected = [fid(b,i) for i in range(24,24+4*u32(b,20),4)]
            if slot == 'receiver':
                need(SLOTS['magazine'] in expected, 'missing_magazine_child_slot')
            entry.update(trace_choice(ix,mid,slot,expected))
            entry['blocker'] = None
        except (ValueError, KeyError, IndexError) as exc:
            entry['blocker'] = str(exc)
        candidates[slot].append(entry)
    # Native templates corroborate the co-occurrence of these timing roots.
    # The loadout has other mods: do not claim that it is the same full configuration.
    evidence = []
    for t in templates(weapon):
        roots = [m['formId'] for m in t['includes']]
        if t['parent'] == -1 and not t['properties'] and all(m['flags']==[0,0,1] for m in t['includes']):
            if {'00148333','0005EAFA'} <= set(roots) or t['default']:
                evidence.append({'fieldIndex':t['fieldIndex'],'default':t['default'],'roots':roots,'keywords':t['keywords']})
    need(len(evidence)==2 and any(not e['default'] for e in evidence),'missing native loadout corroboration')
    return {'schemaVersion':1,'reference':reference,'candidates':candidates,'otherSlots':other_slots,
            'templateEvidence':evidence,'weaponRecordHash':weapon['payloadSha256'],
            'lockedRollEvidence':locked_roll_evidence(cache,ix,tables,weapon)}

if __name__ == '__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('cache',type=Path)
    print(json.dumps(evaluate(p.parse_args().cache),allow_nan=False))
