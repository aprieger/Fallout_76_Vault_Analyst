"""10mm Pistol scoped attachment audit and targeted COBJ acquisition.
Only exact output FormID matches are retained; no recipe implies full legality.
"""
import argparse,json,struct,sys
from pathlib import Path
from acquire import scan,load,envelope,write_new,file_hash,digest,canonical_hash
from reference_10mm import VERSION,MASTER,load_pinned_reference_cache,mod_data,field,fid,u32,need
from reference_base import id_array,templates
from reference_expanded import choice
from reference_effects import condition

WEAPON='00004822'; TARGET='00017E69'

def optional_id(r,tag):
    vals=[f for f in r['fields'] if f['tag']==tag]
    if not vals:return None
    need(len(vals)==1 and vals[0]['size']==4,'Ambiguous '+tag)
    value=fid(bytes.fromhex(vals[0]['hex']))
    return value if value!='00000000' else None

def audit(cache,loaded=None):
    snaps,ix,_,archive=loaded or load_pinned_reference_cache(cache)
    w=ix['weap'][WEAPON];need(w['editorId']=='10mm' and TARGET in id_array(w,'KWDA'),'Wrong weapon target')
    ts=templates(w);ds=[t for t in ts if t['default']];need(len(ds)==1,'Ambiguous factory')
    defaults={mod_data(ix['omod'][m['formId']])[2]:m['formId'] for m in ds[0]['includes']}
    need(len(defaults)==len(ds[0]['includes']),'Duplicate factory slot')
    rows=[]
    for mid,r in sorted(ix['omod'].items()):
        targets=[fid(bytes.fromhex(f['hex']),i) for f in r['fields'] if f['tag']=='MNAM' for i in range(0,f['size'],4)]
        if TARGET not in targets and mid not in defaults.values():continue
        children,_,slot=mod_data(r); b=field(r,'DATA')
        parent_slots=[fid(b,i) for i in range(24,24+4*u32(b,20),4)]
        default=defaults.get(slot)
        c=choice(ix,mid,default,slot) if default else {'blocker':'slot_not_in_factory','operations':[]}
        retired=bool(r['flags']&(4|16|256)) or r['editorId'].lower().startswith(('zzz','deprecated','testaudio','babylon'))
        # Retain combat-related operations even if the candidate decoder stopped at its first blocker.
        # Includes are evidence, not automatically legal/installed: preserve raw include flags.
        trace=[]; visited=set(); visiting=set()
        def walk(id):
            need(id not in visiting and len(visited)<128,'Cyclic or excessive mod trace')
            if id in visited:return
            visiting.add(id);m=ix['omod'][id];cs,ops,_=mod_data(m);raw=field(m,'DATA');pos=24+4*u32(raw,20);pos+=4+8*u32(raw,pos)
            trace.append({'record':id,'hash':m['payloadSha256'],'includes':[{'formId':c,'flags':list(raw[pos+i*7+4:pos+i*7+7])} for i,c in enumerate(cs)],'combatOperations':[o for o in ops if o['property'] in (0,4,7,10,12,25,28,51,61,65,76,77,80,94,106,109)],'metadataTags':sorted({f['tag'] for f in m['fields'] if f['tag'] in ('FNAM','XNAM','VMAD','ENAM','DNAM')})})
            for child in cs:walk(child)
            visiting.remove(id);visited.add(id)
        walk(mid)
        rows.append({'root':mid,'editorId':r['editorId'],'hash':r['payloadSha256'],'slot':slot,'targets':targets,'factory':mid==default,'retiredOrTemplate':retired,'childSlots':parent_slots,'includes':children,'looseMod':optional_id(r,'LNAM'),'dependentMod':optional_id(r,'DNAM'),'conditionForm':optional_id(r,'ENAM'),'metadataTags':sorted({f['tag'] for f in r['fields'] if f['tag'] in ('FNAM','XNAM','VMAD','ENAM','DNAM')}),'traceBlocker':c['blocker'],'operations':c['operations'],'includeTrace':trace,'craftingLegal':None})
    # Retired candidates retained in audit, not used as recipe targets unless factory.
    active=[r for r in rows if not r['retiredOrTemplate'] or r['factory']]
    outputs=sorted({v for r in active for v in (r['root'],r['looseMod']) if v})
    return {'schemaVersion':1,'productionEligible':False,'grade':None,'version':VERSION,'sourceSha256':MASTER,'archiveSha256':archive,'weapon':WEAPON,'weaponHash':w['payloadSha256'],'omodSnapshotSha256':snaps['omod']['snapshotSha256'],'targetKeyword':TARGET,'factory':defaults,'roots':rows,'requestedCreatedObjects':outputs,'exactMissingDependencies':[{'record':'AMMO:0001F276','reason':'WEAP default ammo projectile link'},{'record':'AMMO:004709B2','reason':'Prime receiver ammo conversion'},{'record':'PROJ:003E0B77','reason':'Scorched Killer projectile override'},{'record':'PROJ:001F1C3C','reason':'Suppressor projectile override'},{'record':'AVIF:00058D36','reason':'Prime and Scorched Killer actor-value operands'}],'counts':{'roots':len(rows),'factoryRoots':len(defaults),'activeOrFactoryRoots':len(active),'multipleTargetRoots':sum(len(r['targets'])>1 for r in rows),'createdObjectTargets':len(outputs)},'legalityStatus':'unreviewed'}

def created_output(fields):
    c=[f for f in fields if f['tag']=='CNAM']
    if not c:return None
    need(len(c)==1 and c[0]['size']==4,'Ambiguous COBJ created object')
    return fid(bytes.fromhex(c[0]['hex']))

def scan_recipes(esm,outputs):
    wanted=set(outputs)
    need(bool(wanted) and len(wanted)<=500,'Invalid recipe selection')
    return scan(esm,{'COBJ'},record_filter=lambda tag,form,fs: created_output(fs) in wanted)

def selection(a):
    return {'kind':'native-esm-cobj-created-object-v1','types':['COBJ'],'weapon':WEAPON,'auditSha256':canonical_hash(a),'createdObjects':a['requestedCreatedObjects']}

def extract(esm,a,version,output):
    need(esm.name.lower()=='seventysix.esm' and version==VERSION,'Wrong master filename or version')
    h=file_hash(esm);need(h==MASTER,'Wrong pinned master hash; do not mix patches')
    records,counts=scan_recipes(esm,a['requestedCreatedObjects'])
    need(file_hash(esm)==h,'Master changed during extraction')
    write_new(output,envelope(records,selection(a),VERSION,h,counts))

def review(a,snapshot):
    need(snapshot['source']==selection(a) and snapshot['inputSha256']==MASTER and snapshot['observedClientVersion']==VERSION,'Wrong recipe snapshot scope or patch')
    need(snapshot['productionEligible'] is False and snapshot['recordCounts'].get('COBJ',0)>=len(snapshot['records']),'Invalid recipe population')
    rows=[]; seen=set()
    for r in snapshot['records']:
        need(r['type']=='COBJ' and r['formId'] not in seen,'Unexpected or duplicate recipe')
        seen.add(r['formId'])
        # Field-level checksum reconstruction verifies payload for ordinary encoding.
        # XXXX extended layout is not recoverable from a normalized snapshot; fail closed.
        payload=b''.join(struct.pack('<4sH',f['tag'].encode(),f['size'])+bytes.fromhex(f['hex']) for f in r['fields'])
        need(digest(payload)==r['payloadSha256'],'Recipe payload hash mismatch or extended fields')
        out=created_output(r['fields']);need(out in a['requestedCreatedObjects'],'Unrequested recipe output')
        links=[{'root':m['root'],'relationship':'direct-omod' if m['root']==out else 'loose-mod'} for m in a['roots'] if out in (m['root'],m['looseMod'])]
        conditions=[]
        for f in r['fields']:
            if f['tag']!='CTDA':continue
            raw=bytes.fromhex(f['hex']);conditions.append({'raw':raw.hex(),'decoded':condition(raw) if len(raw)==32 else None})
        rows.append({'recipe':r['formId'],'editorId':r['editorId'],'hash':r['payloadSha256'],'createdObject':out,'links':links,'workbench':optional_id(r,'BNAM'),'learnFrom':optional_id(r,'GNAM'),'learnChance':optional_id(r,'LRNC'),'conditionForm':optional_id(r,'RCND'),'instantiationFilter':optional_id(r,'CIFK'),'conditions':conditions,'rawLearnMethod':[f['hex'] for f in r['fields'] if f['tag']=='LRNM'],'craftingLegal':None})
    covered={m['root'] for r in rows for m in r['links']}
    return {'schemaVersion':1,'productionEligible':False,'grade':None,'auditSha256':canonical_hash(a),'snapshotSha256':snapshot['snapshotSha256'],'recipeCount':len(rows),'rootsWithRecipeLinks':len(covered),'rootsWithoutRecipeLinks':[m['root'] for m in a['roots'] if m['root'] not in covered],'recipes':rows,'limitations':['Exact created object links are evidence, not proof of attachment compatibility or player recipe ownership.','Absence does not prove illegality; other acquisition routes or recipes with other output identities may exist.','Condition operands and learn-method fields are not evaluated. No grade or claim approval.']}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('cache',type=Path);g=p.add_mutually_exclusive_group();g.add_argument('--extract',type=Path);g.add_argument('--review',type=Path);p.add_argument('--version');p.add_argument('--output',type=Path);args=p.parse_args();a=audit(args.cache)
    if args.extract:
        need(args.output is not None and args.output.suffix.lower()=='.json','New JSON output required');extract(args.extract,a,args.version,args.output);return
    need(args.output is None and args.version is None,'Unexpected extraction options')
    print(json.dumps(review(a,load(args.review)) if args.review else a,sort_keys=True,separators=(',',':'),allow_nan=False))

if __name__=='__main__':
    try:main()
    except (OSError,ValueError,KeyError,TypeError,struct.error) as e:print('Legality evidence failed: '+str(e),file=sys.stderr);sys.exit(1)
