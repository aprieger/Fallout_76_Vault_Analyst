"""Inventory-independent native discovery. A record is not proof of obtainability.

Current cache pins are checked by default; explicitly supplied version/master
allow research on future snapshots, not publication or approval. No strings
file is required: editor IDs and localized IDs are preserved, not guessed.
"""
import argparse
import collections
import json
import re
from pathlib import Path
from acquire import load, file_hash
from reference_10mm import VERSION, MASTER, need, fid, u32, mod_data, load_pinned_reference_cache
from reference_base import templates, decode_base_reference
from reference_effects import enchantment

ROOT = Path(__file__).resolve().parents[2]

def fields(r, tag):
    return [bytes.fromhex(f['hex']) for f in r['fields'] if f['tag'] == tag]

def array(r, tag, repeat=False):
    fs = fields(r, tag)
    need((repeat or len(fs) <= 1) and all(len(b) % 4 == 0 for b in fs), 'Ambiguous '+tag)
    return [fid(b, i) for b in fs for i in range(0, len(b), 4)]

def read_population(cache, version, master):
    pins = json.loads((ROOT/'data/native-evidence-handoff-sha256.json').read_text())
    out = {}
    for kind in ('WEAP', 'OMOD', 'KYWD'):
        name = f'{kind.lower()}-{version}.json'
        path = cache/name
        if version == VERSION and master == MASTER:
            need(file_hash(path) == pins['knowledge-cache/'+name], 'Wrong pinned file: '+name)
        s = load(path)
        need(s['source'] == {'kind':'native-esm-raw-v1','types':[kind]} and
             s['observedClientVersion'] == version and s['inputSha256'] == master and
             len(s['records']) == s['recordCounts'][kind] and
             all(r['type'] == kind and 'fields' in r for r in s['records']), 'Incomplete/mismatched '+kind+' population')
        out[kind] = s
    return out

def discover(snapshots):
    """Index all weapon records and WEAP/NONE modifier headers. Never filter by owned IDs."""
    mods, weapons = [], []
    targets = collections.defaultdict(set)
    slots = collections.defaultdict(set)
    kywd = {r['formId']: r['editorId'] for r in snapshots['KYWD']['records']}
    unsupported = []
    for r in sorted(snapshots['OMOD']['records'], key=lambda r:r['formId']):
        mid = r['formId']
        try:
            fs = fields(r, 'DATA')
            need(len(fs) == 1 and len(fs[0]) >= 14, 'Missing modifier header')
            b = fs[0]
            if b[10:14] not in (b'WEAP',b'NONE'): continue
            need(len(b) >= 28, 'Short modifier header')
            parents = u32(b, 20)
            need(24+4*parents+4 <= len(b), 'Unsupported modifier child array')
            child = [fid(b,i) for i in range(24,24+4*parents,4)]
            # Only the header is interpreted. Includes/conditions/property layouts
            # stay unresolved here, even when they are understood by a scoped decoder.
            slot = fid(b,16)
            mt = sorted(set(array(r,'MNAM',True)))
            mods.append({'formId':mid,'editorId':r['editorId'],'hash':r['payloadSha256'],
                         'kind':b[10:14].decode(),'flags':r['flags'],'slot':slot,'childSlots':child,
                         'targets':mt,'metadataTags':sorted({f['tag'] for f in r['fields']} & {'FNAM','XNAM','VMAD','ENAM','DNAM'}),
                         'legal':None})
            for t in mt: targets[t].add(mid)
            slots[slot].add(mid)
        except (ValueError, KeyError, IndexError) as e:
            unsupported.append({'formId':mid,'reason':str(e)})
    for r in sorted(snapshots['WEAP']['records'],key=lambda r:r['formId']):
        blockers=[]
        def parse(tag):
            try: return array(r,tag)
            except ValueError: blockers.append('unsupported_'+tag); return []
        keywords, root_slots, levels = parse('KWDA'),parse('APPR'),[int(x,16) for x in parse('EILV')]
        if not levels or levels != sorted(set(levels)) or min(levels)<=0:
            blockers.append('unresolved_levels'); levels=[]
        ts=[]
        try: ts=templates(r)
        except (ValueError,KeyError,IndexError): blockers.append('unsupported_template_layout')
        default=[t for t in ts if t['default']]
        if len(default)!=1: blockers.append('unresolved_default_template')
        target_matches=sorted(set().union(*(targets[k] for k in keywords)))
        weapons.append({'formId':r['formId'],'editorId':r['editorId'],'hash':r['payloadSha256'],'flags':r['flags'],
                        'weaponKeyword':any(kywd.get(k)=='ObjectTypeWeapon' for k in keywords),
                        'keywords':keywords,'rootSlots':root_slots,'levels':levels,'templates':ts,
                        'localizedNameFields':[b.hex() for b in fields(r,'FULL')],
                        'targetMatchedModIds':target_matches,'blockers':sorted(set(blockers)),
                        'obtainable':None,'grade':None})
    first=snapshots['WEAP']
    return {'schemaVersion':1,'status':'native-discovery-only','productionEligible':False,
            'version':first['observedClientVersion'],'masterSha256':first['inputSha256'],
            'snapshotHashes':{k:s['snapshotSha256'] for k,s in snapshots.items()},
            'counts':{'weaponRecords':len(weapons),'allModifierRecords':len(snapshots['OMOD']['records']),
                      'weaponOrCollectionHeaders':len(mods),'unsupportedModifierHeaders':len(unsupported),
                      'weaponKeywordRecords':sum(w['weaponKeyword'] for w in weapons),
                      'recordsWithLevels':sum(bool(w['levels']) for w in weapons),
                      'recordsWithUniqueDecodedDefault':sum('unresolved_default_template' not in w['blockers'] for w in weapons),
                      'recordsWithTargetMatches':sum(bool(w['targetMatchedModIds']) for w in weapons)},
            'weapons':weapons,'modifiers':mods,'unsupportedModifierHeaders':unsupported,
            'slotIndex':{k:sorted(v) for k,v in sorted(slots.items())}}

def query(registry, form_id):
    w=next((w for w in registry['weapons'] if w['formId']==form_id),None)
    need(w is not None,'Unknown native weapon FormID')
    mods={m['formId']:m for m in registry['modifiers']}
    # Close reachable slot headers including template roots and target-matched
    # children. Generic candidates remain distinct; no legality inferred.
    reached=set(w['rootSlots']); chosen=set(w['targetMatchedModIds'])
    defaults={i['formId'] for t in w['templates'] for i in t['includes']}
    chosen.update(defaults)
    while True:
        before=(len(reached),len(chosen))
        for mid in sorted(chosen):
            if mid in mods: reached.update(mods[mid]['childSlots']); reached.add(mods[mid]['slot'])
        for slot in sorted(reached):
            chosen.update(mid for mid in registry['slotIndex'].get(slot,[]) if not mods[mid]['targets'])
        if before==(len(reached),len(chosen)):break
    return {**{k:registry[k] for k in ('version','masterSha256','snapshotHashes','productionEligible')},
            'weapon':w,'reachableSlotHeaders':sorted(reached),
            'candidates':[dict(mods[m],relationship='template' if m in defaults else 'keyword-match' if m in w['targetMatchedModIds'] else 'untargeted-slot') for m in sorted(chosen) if m in mods],
            'unresolvedTemplateIds':sorted(defaults-mods.keys()),'legalPopulationComplete':False,'grade':None}

def trace_modifier(ix, root):
    """Trace exact native WEAP OMOD includes; retain flags, raw metadata and
    enchantments instead of silently assuming handling-only properties."""
    seen, active, records, blockers = set(), set(), [], []
    def walk(mid):
        need(mid not in active and len(seen)<256, 'Cyclic/excessive modifier trace')
        if mid in seen: return
        active.add(mid);seen.add(mid)
        r=ix['omod'][mid];children,ops,slot=mod_data(r);b=fields(r,'DATA')[0]
        pos=24+4*u32(b,20);pos+=4+8*u32(b,pos)
        metadata={tag:[v.hex() for v in fields(r,tag)] for tag in ('FNAM','ENAM','DNAM','XNAM','VMAD') if fields(r,tag)}
        fids=array(r,'FNAM',True)
        links=[{'formId':v,'keywordEditorId':ix['kywd'].get(v,{}).get('editorId')} for v in fids]
        includes=[{'formId':c,'flags':list(b[pos+i*7+4:pos+i*7+7])} for i,c in enumerate(children)]
        ench=[]
        for op in ops:
            if op['property']==65 and op['type']==4 and op['value1']:
                eid=f"{op['value1']:08X}"
                try:
                    e=enchantment(ix,eid);ench.append(e)
                    if e['scripted'] or any(x['scripted'] for x in e['effects']): blockers.append('scripted_enchantment:'+eid)
                except (ValueError,KeyError,IndexError) as e: blockers.append('unresolved_enchantment:'+eid+':'+str(e))
        if metadata: blockers.append('unreviewed_modifier_metadata:'+mid)
        if any(c['flags']!=[0,0,1] for c in includes): blockers.append('unreviewed_include_flags:'+mid)
        records.append({'formId':mid,'editorId':r['editorId'],'hash':r['payloadSha256'],'slot':slot,'metadata':metadata,'fnamLinks':links,'includes':includes,'operations':ops,'enchantments':ench})
        for child in children: walk(child)
        active.remove(mid)
    walk(root)
    return {'root':root,'records':records,'blockers':sorted(set(blockers)),'configurationLegal':None,'grade':None,'productionEligible':False}

def diff(old,new):
    """Conservatively invalidate all consumers on changed snapshot/master; no cross-patch reuse."""
    result={}
    for group in ('weapons','modifiers'):
        a={r['formId']:r for r in old[group]};b={r['formId']:r for r in new[group]}
        result[group]={'added':sorted(b.keys()-a.keys()),'removed':sorted(a.keys()-b.keys()),'changed':sorted(k for k in a.keys()&b.keys() if a[k]!=b[k])}
    return {'fromVersion':old['version'],'toVersion':new['version'],'fromMaster':old['masterSha256'],'toMaster':new['masterSha256'],
            'invalidateReviewedResults':any(old[k]!=new[k] for k in ('version','masterSha256','snapshotHashes')) or any(any(g.values()) for g in result.values()),**result}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('cache',type=Path);p.add_argument('--version',default=VERSION);p.add_argument('--master',default=MASTER);p.add_argument('--weapon');p.add_argument('--modifier');p.add_argument('--reference',nargs=2,metavar=('FORMID','LEVEL'));p.add_argument('--summary',action='store_true');p.add_argument('--compare',type=Path)
    a=p.parse_args();need(re.fullmatch(r'\d+(?:\.\d+){1,4}',a.version) and re.fullmatch(r'[0-9a-f]{64}',a.master),'Invalid snapshot identity')
    need(sum(bool(x) for x in (a.weapon,a.modifier,a.reference,a.summary,a.compare))<=1,'Choose one output mode')
    reg=discover(read_population(a.cache,a.version,a.master))
    if a.reference:
        need(a.version==VERSION and a.master==MASTER,'Reference decoder requires reviewed current layout and pinned cache')
        mid,level=a.reference;mid=mid.upper();level=int(level)
        w=query(reg,mid)['weapon'];need(level in w['levels'],'Level not present in native EILV')
        snaps,ix,tables,archive=load_pinned_reference_cache(a.cache)
        ref=decode_base_reference(ix,tables,{'equipmentId':'fo76:weap:'+mid,'formId':mid,'editorId':w['editorId'],'level':level,'count':0})
        # No owned records were used; remove the historical cohort field.
        del ref['ownedRecords']
        out={'status':'inventory-independent-reference-only','version':a.version,'masterSha256':a.master,'archiveSha256':archive,'reference':ref,'grade':None,'productionEligible':False}
    elif a.modifier:
        need(a.version==VERSION and a.master==MASTER,'Modifier trace requires pinned layout and cache')
        _,ix,_,archive=load_pinned_reference_cache(a.cache)
        out={'version':a.version,'masterSha256':a.master,'archiveSha256':archive,**trace_modifier(ix,a.modifier.upper())}
    elif a.weapon: out=query(reg,a.weapon.upper())
    elif a.summary: out={k:v for k,v in reg.items() if k not in ('weapons','modifiers','slotIndex','unsupportedModifierHeaders')}
    elif a.compare: out=diff(json.loads(a.compare.read_text(encoding='utf-8-sig')),reg)
    else: out=reg
    print(json.dumps(out,sort_keys=True,separators=(',',':'),allow_nan=False))
if __name__=='__main__':main()
