"""Phase 7.3.4: local, fixed-patch 10mm/Quad reference, never publication."""
import argparse
import json
import struct
from pathlib import Path
from acquire import load, file_hash
from normalize_curves import read_curves, exact_point, path_key

VERSION = '1.7.28.16'
MASTER = 'd60b875c08cf37f4afcc6bb698581b2b1d475806e0e0de227a4bbe796af039ed'

def need(ok, message):
    if not ok:
        raise ValueError(message)

def field(record, tag, size=None):
    fs = [f for f in record['fields'] if f['tag'] == tag]
    need(len(fs)==1 and (size is None or fs[0]['size']==size), 'Unexpected '+tag)
    return bytes.fromhex(fs[0]['hex'])

def fid(b, offset=0):
    return f'{struct.unpack_from("<I",b,offset)[0]:08X}'

def u32(b, i):
    return struct.unpack_from('<I',b,i)[0]

def mod_data(r):
    b=field(r,'DATA')
    need(len(b)>=28 and b[10:14]==b'WEAP','Unexpected OMOD layout/type')
    includes, properties = struct.unpack_from('<II',b)
    pos=20
    parents=u32(b,pos); pos+=4+parents*4
    need(pos+4<=len(b),'Invalid parent array')
    items=u32(b,pos); pos+=4+items*8
    need(pos+includes*7+properties*24==len(b),'Invalid OMOD array lengths')
    children=[fid(b,pos+i*7) for i in range(includes)]
    pos+=includes*7
    ops=[{'offset':i,'type':b[i],'function':b[i+4],
          'property':struct.unpack_from('<H',b,i+8)[0],
          'value1':u32(b,i+12),'value2':u32(b,i+16),'curve':fid(b,i+20)}
          for i in range(pos,len(b),24)]
    return children,ops,fid(b,16)

def trace_pistol_damage_mods(records, default_ids):
    """Trace only 10mm pistol-named roots and their includes; no legality inference."""
    seen, active, operations = set(), set(), []
    def walk(id):
        need(id not in active, 'Cyclic damage modifier dependency')
        if id in seen:return
        active.add(id)
        r=records[id]
        children,ops,_=mod_data(r)
        for o in ops:
            if o['property'] not in (28,106):continue
            need(o['type']==1, 'Unsupported damage property type')
            value=struct.unpack('<f',struct.pack('<I',o['value1']))[0]
            operations.append({'record':id,'editorId':r['editorId'],'payloadSha256':r['payloadSha256'],
                'offset':o['offset'],'property':o['property'],'function':o['function'],
                'value1':value,'value2Raw':o['value2'],'curve':o['curve'],
                'defaultChain':id in default_ids})
        for c in children:walk(c)
        active.remove(id);seen.add(id)
    roots=sorted(id for id,r in records.items() if (r['editorId'] or '').lower().startswith('mod_10mm_'))
    for id in roots:walk(id)
    return {'scope':'pistol-named OMOD roots and recursive includes; not all legal configurations',
            'roots':len(roots),'records':len(seen),'operations':sorted(operations,key=lambda x:(x['record'],x['offset'])),
            'directRatioCandidates':[o for o in operations if abs(o['value1']-.975)<1e-7 or abs(o['value1']+.025)<1e-7],
            'runtimeCause':None}

def startup_metadata(cache):
    """Optional existing extracted metadata; no archive extraction or precedence assumption."""
    result={'buildInfo':None,'archiveList':None,'candidateOverridePath':
            'misc/curvetables/json/player/damage/damage_universal_tier22.json'}
    paths={'buildInfo':cache/'startup/buildinfo.txt/buildinfo.txt',
           'archiveList':cache/'startup/archive-lists.txt/archive-lists.txt'}
    for key,path in paths.items():
        if not path.is_file():continue
        need(path.stat().st_size<=65536,'Unexpected startup metadata size')
        lines=path.read_text(encoding='utf-8-sig').splitlines()
        values=dict(tuple(v.strip() for v in line.split('=',1)) for line in lines if '=' in line)
        if key=='buildInfo':
            result[key]={'sha256':file_hash(path),'codeVersion':values.get('code_version'),
                         'dataVersion':values.get('data_version'),'buildNumber':values.get('build.number'),
                         'tesVersion':values.get('tes_version')}
        else:
            listed=[x.strip() for x in values.get('sResourceArchive2List:Archive','').split(',')]
            candidates=['SeventySix - 00UpdateMain.ba2','SeventySix - 01UpdateMain.ba2']
            result[key]={'sha256':file_hash(path),'listedUpdateMainArchives':[a for a in candidates if a in listed],
                         'actualOverridePresence':None,'effectiveLoadOrder':None}
    return result

def load_pinned_reference_cache(cache):
    snaps={k:load(cache/f'{k}-{VERSION}.json') for k in ('weap','omod','kywd','curv','ench','mgef','perk')}
    baseline=json.loads((Path(__file__).resolve().parents[2]/'evidence/handoff/acquisition.json').read_text(encoding='utf8'))
    for k,s in snaps.items():
        need(s['snapshotSha256']==baseline['snapshots'][k.upper()]['snapshotSha256'], 'Not the pinned handoff snapshot')
        need(s['inputSha256']==MASTER and s['observedClientVersion']==VERSION
             and s['source']['kind']=='native-esm-raw-v1' and s['source']['types']==[k.upper()]
             and len(s['records'])==s['recordCounts'][k.upper()], 'Wrong native snapshot')
    ix={k:{r['formId']:r for r in s['records']} for k,s in snaps.items()}
    archive=cache/f'curves-{VERSION}.zip'
    archive_hash=file_hash(archive)
    need(archive_hash==baseline['curves']['archiveSha256'],'Not the pinned curve archive')
    tables,_=read_curves(archive)
    return snaps,ix,tables,archive_hash

def evaluate(cache):
    return evaluate_loaded(cache, load_pinned_reference_cache(cache))


def evaluate_loaded(cache, loaded):
    snaps,ix,tables,archive_hash= loaded
    w=ix['weap']['00004822']; q=ix['omod']['004F6AB1']
    need(w['editorId']=='10mm' and q['editorId']=='mod_Legendary_Weapon1_Guns_AmmoCapacity4x','Identity mismatch')
    b=field(w,'DNAM',170); rg=field(w,'RGW3',53)
    capacity, ammo_per_shot=struct.unpack_from('<HH',b,64)
    need(capacity>0 and ammo_per_shot==1 and rg[52]==1 and b[68]==9
         and not u32(b,60)&(0x8000|0x200|0x8|0x40000000),'Unsupported weapon mode/ammo/projectiles')
    need(not any(x['tag'] in ('CNAM','NNAM','EITM','DAMA') for x in w['fields']),'Unexpected weapon template/intrinsic damage')
    ap=struct.unpack_from('<f',b,126)[0]

    # Default OBTS: zero keywords, two rank bytes, 7-byte includes; fixed observed layout.
    templates=[bytes.fromhex(f['hex']) for f in w['fields'] if f['tag']=='OBTS']
    defaults=[t for t in templates if len(t)>=18 and t[14]==1]
    need(len(defaults)==1,'Ambiguous default template')
    t=defaults[0]
    need(t[15]==0 and u32(t,4)==0 and len(t)==18+u32(t,0)*7,'Unsupported template')
    mods=[fid(t,i) for i in range(18,len(t),7)]
    seen=set()
    active=set()
    def walk(id):
        need(id not in active,'Cyclic OMOD dependency')
        if id in seen:return
        active.add(id)
        r=ix['omod'][id];children,ops,_=mod_data(r)
        # Only known keyword changes and the Quad parent value adjustment are expected.
        need(all(p['property']==31 or (id=='004519F4' and p['property']==29) for p in ops),
             'Default modifier affects numerical performance')
        need(not any(f['tag'] in ('ENAM','DNAM') for f in r['fields']),'Conditional/dependent default mod')
        for c in children:walk(c)
        active.remove(id);seen.add(id)
    for m in mods:walk(m)
    children,ops,attach=mod_data(q)
    cap=[p for p in ops if p['property']==12]
    need(len(cap)==1 and cap[0]['type']==1 and cap[0]['function']==1 and cap[0]['value2']==0 and cap[0]['curve']=='00000000','Unsupported Quad operation')
    bonus=struct.unpack('<f',struct.pack('<I',cap[0]['value1']))[0]
    need(bonus==3,'Unexpected Quad parameter')
    # Verify no capacity effect in included parent; other properties are outside capacity calculation.
    for m in children:walk(m)
    target=fid(field(q,'MNAM',4))
    keywords=field(w,'KWDA');points=field(w,'APPR')
    need(len(keywords)%4==0 and len(points)%4==0,'Invalid keyword arrays')
    need(target in [fid(keywords,i) for i in range(0,len(keywords),4)]
         and attach in [fid(points,i) for i in range(0,len(points),4)],'Missing compatibility links')
    need(q['flags']&16 and all(p['property'] in (12,31,65) for p in ops)
         and not any(f['tag'] in ('ENAM','DNAM','FNAM','XNAM') for f in q['fields']),
         'Unsupported Quad restriction/property')

    debug=ix['weap']['004392CC']
    need(any(f['tag']=='OBTS' and bytes.fromhex(f['hex']).endswith(bytes.fromhex('b16a4f00000001')) for f in debug['fields']),'Missing developer template corroboration')
    curve=ix['curv'][fid(field(w,'CVT0',4))]
    path=path_key(field(curve,'JASF').rstrip(b'\0').decode('ascii'))
    values,sha=tables[path]
    damage=exact_point(values,45)
    need(damage is not None,'No exact level-45 point')
    # Do not infer a final runtime value from a static curve or timing field.
    ench_ops=[p for p in ops if p['property']==65]
    need(len(ench_ops)==1 and ench_ops[0]['type']==4 and ench_ops[0]['function']==2,'Unsupported enchantment link')
    ench=ix['ench'][f'{ench_ops[0]["value1"]:08X}']
    magic=ix['mgef'][fid(field(ench,'EFID',4))]
    mdata=field(magic,'DATA',160)
    # Modern version-dependent MGEF layout is corroborated by resolved PERK identity;
    # form versions were omitted by the original snapshot extractor.
    perk=ix['perk'][fid(mdata,140)]
    need(perk['editorId']=='Legendary_AmmoCapacityx4Perk','Unexpected magic-effect perk')
    efit=field(ench,'EFIT',16)
    entry=[x for x in perk['fields'] if x['tag']=='DATA' and x['size']==4]
    need(len(entry)==1 and field(perk,'PRKE',2)==bytes((2,0)) and field(perk,'EPFT',1)==bytes((1,)),
         'Unexpected perk entry layout')
    entry_bytes=bytes.fromhex(entry[0]['hex'])
    need(entry_bytes[:2]==bytes((125,2)),'Unexpected perk operation')
    perk_value=struct.unpack('<f',field(perk,'EPFD',4))[0]
    need(perk_value==bonus,'Unexpected linked perk parameter')
    conditions=[(r['formId'],x['tag']) for r in (q,ench,magic,perk)
                for x in r['fields'] if x['tag'] in ('CTDA','CITC','CNDC','CIS1','CIS2','ENAM') ]
    need(not conditions,'Unexpected explicit effect conditions')

    from reference_pistols import decode_pistol_references
    return {'schemaVersion':1,'status':'reference-only','productionEligible':False,'version':VERSION,
            'schemaSource':{'commit':'063dd7521543617a84bfb998fe2664d6ed3aa59a','blob':'bb9291f21342197a56045a8586374fb5278fb8ce'},

            'sourceSha256':MASTER,'snapshotHashes':{k:s['snapshotSha256'] for k,s in snaps.items()},
            'weapon':w['formId'],'quad':q['formId'],'curve':curve['formId'],
            'recordHashes':{r['formId']:r['payloadSha256'] for r in (w,q,curve,debug,ench,magic,perk,*[ix['omod'][i] for i in sorted(seen)])},
            'curvePath':path,'curveSha256':sha,'archiveSha256':archive_hash,'archiveOverrideStatus':'unverified','startupMetadata':startup_metadata(cache),
            'damageModTrace':trace_pistol_damage_mods(ix['omod'],seen),
            'pistolReferences':decode_pistol_references(ix,tables,q,bonus,target,attach),
            'defaultMods':mods,'checkedModIds':sorted(seen),'capacity':capacity,'ammoPerShot':ammo_per_shot,
            'quadBonus':bonus,'quadCapacity':int(capacity*(1+bonus)),
            'quadPropertyOffset':cap[0]['offset'],'targetKeyword':{'id':target,'editorId':ix['kywd'][target]['editorId']},
            'attachPoint':{'id':attach,'editorId':ix['kywd'][attach]['editorId']},
            'developerTemplate':debug['formId'],
            'effectChain':{'enchantment':ench['formId'],'magicEffect':magic['formId'],'perk':perk['formId'],
                           'enchantmentMagnitude':struct.unpack_from('<f',efit,4)[0],
                           'entryPoint':125,'entryPointName':'Mod Ammo Health Mult',
                           'function':'Add Value','parameter':perk_value,'explicitConditionRecords':0,
                           'runtimeInteraction':'unresolved; do not apply a second capacity bonus'},
            'rawBaseDamage':struct.unpack_from('<H',b,81)[0],'rawAPCost':ap,
            'damageBonusMultiplier':struct.unpack_from('<f',rg,40)[0],
            'damageCurvePoint':damage,'attackDelaySeconds':struct.unpack_from('<f',b,36)[0],
            'reloadAnimationSeconds':struct.unpack_from('<f',rg,20)[0],
            'projectiles':rg[52],'grade':None,
            'blockers':['archive override and load order unverified','snapshot omits record form version; exact layout needs independent decoder check','Quad linked ammo-health perk runtime interaction unresolved; no double application','reviewed theoretical criteria and benchmarks absent; gameplay measurements optional']}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('cache',type=Path)
    args=p.parse_args()
    print(json.dumps(evaluate(args.cache),indent=2))
