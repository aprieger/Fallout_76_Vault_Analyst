"""Integrate the returned COBJ and dependency evidence without changing the historical audit.
Native recipe availability and local direct-shot trace are separate from global legality.
"""
import argparse,json,struct
from pathlib import Path
from acquire import load,file_hash,digest
from reference_10mm import VERSION,MASTER,load_pinned_reference_cache,mod_data,field,fid,u32,need
from reference_base import ROOT,id_array,f32
from reference_expanded import choice
from reference_legality import audit,review,WEAPON,TARGET

RECIPE='10mm-recipes-1.7.28.16-20261214-193629-e491ccb5.json'
DEPS='10mm-dependencies-1.7.28.16-20261214-193629-e491ccb5.json'
RECIPE_PIN='695dd2700909c37d235963372331cfa624b28cd1a00f0f6582808d726db3878d'
DEP_PIN='28a50fc3298df4cdb54ef8318e50f657b5fdf5bde6aa34fb21490172f86bec33'
EXPECTED={'AMMO:0001F276':'Ammo10mm','AMMO:004709B2':'Ammo10mm_AntiScorchbeast','AVIF:00058D36':'STAT_DmgVsScorched','PROJ:001F1C3C':'Projectile10mmSuppressor','PROJ:003E0B77':'Projectile10mmAntiScorched'}
REC='00024004'; MAG='0005D4D7'

def verify_manifest(cache):
    manifest=json.loads((ROOT/'data/native-evidence-handoff-sha256.json').read_text(encoding='utf8'))
    for path,expected in manifest.items():
        p=Path(path)
        need(p.parts[0]=='knowledge-cache' and len(p.parts)==2,'Invalid evidence manifest path')
        need(file_hash(cache/p.name)==expected,'Native evidence file hash mismatch: '+p.name)
    return len(manifest)

def dependencies(s):
    need(s['snapshotSha256']==DEP_PIN and s['inputSha256']==MASTER and s['observedClientVersion']==VERSION and s['productionEligible'] is False,'Wrong 10mm dependency pin')
    need(s['source']=={'kind':'native-esm-targeted-v1','missing':[],'requested':sorted(EXPECTED),'types':['AMMO','AVIF','PROJ']},'Wrong 10mm dependency selection')
    need(len(s['records'])==len(EXPECTED),'Incomplete 10mm dependency batch')
    ix={}
    for r in s['records']:
        key=r['type']+':'+r['formId'];need(EXPECTED.get(key)==r['editorId'] and key not in ix,'Unexpected 10mm dependency identity')
        payload=b''.join(struct.pack('<4sH',f['tag'].encode(),f['size'])+bytes.fromhex(f['hex']) for f in r['fields'])
        need(digest(payload)==r['payloadSha256'],'Dependency payload mismatch');ix[key]=r
    ammo=[]
    for key in ('AMMO:0001F276','AMMO:004709B2'):
        r=ix[key];b=field(r,'DNAM',16);d=field(r,'DATA',8)
        ammo.append({'formId':r['formId'],'editorId':r['editorId'],'hash':r['payloadSha256'],'data':d.hex(),'dnam':b.hex(),'projectile':fid(b),'damageField':f32(b,8)})
    need(ammo[0]['data']==ammo[1]['data'] and ammo[0]['dnam']==ammo[1]['dnam'] and ammo[0]['damageField']==0,'Prime ammunition fields differ')
    projectiles=[]
    for key in ('PROJ:001F1C3C','PROJ:003E0B77'):
        r=ix[key];b=field(r,'DNAM',93);flags,kind=struct.unpack_from('<HH',b)
        need(not flags&2 and fid(b,32)=='00000000' and not any(f['tag'] in ('EITM','VMAD') for f in r['fields']),'Unexpected projectile payload')
        projectiles.append({'formId':r['formId'],'editorId':r['editorId'],'hash':r['payloadSha256'],'flags':flags,'type':kind,'explosion':None,'speedField':f32(b,8),'gravityField':f32(b,4),'rangeField':f32(b,12),'rawDnam':b.hex()})
    r=ix['AVIF:00058D36']
    return {'snapshotSha256':DEP_PIN,'ammunition':ammo,'projectiles':projectiles,'actorValue':{'formId':r['formId'],'editorId':r['editorId'],'hash':r['payloadSha256']},'baseProjectileRecordPresent':False,'sameAmmoFields':True}

def integrate(cache,loaded=None,verify=True):
    checked=verify_manifest(cache) if verify else None
    loaded=loaded or load_pinned_reference_cache(cache);_,ix,_,_=loaded
    a=audit(cache,loaded);rs=load(cache/RECIPE);need(rs['snapshotSha256']==RECIPE_PIN,'Wrong COBJ snapshot pin');r=review(a,rs)
    dep=dependencies(load(cache/DEPS));w=ix['weap'][WEAPON];need(fid(field(w,'DNAM',170))==dep['ammunition'][0]['formId'],'Wrong default ammunition')
    active=[m for m in a['roots'] if not m['retiredOrTemplate'] or m['factory']]
    # Full slot population, even generic or other-weapon roots: report separately
    # from the known 10mm target population; never make other targets compatible.
    added_slots={s for m in active for s in m['childSlots']}
    slot_roots={s:[] for s in sorted(added_slots)}
    for mid,m in sorted(ix['omod'].items()):
        b=field(m,'DATA')
        if b[10:14]!=b'WEAP' or len(b)<28:continue
        slot=fid(b,16)
        if slot not in slot_roots:continue
        targets=[fid(bytes.fromhex(f['hex']),i) for f in m['fields'] if f['tag']=='MNAM' for i in range(0,f['size'],4)]
        slot_roots[slot].append({'root':mid,'target10mm':TARGET in targets,'targetWeaponKeyword':bool(set(targets)&set(id_array(w,'KWDA'))),'noTargets':not targets,'templateOrRetired':bool(m['flags']&(4|16|256)) or m['editorId'].lower().startswith(('zzz','deprecated','testaudio','babylon'))})
    roots=[]
    for m in active:
        links=[{'recipe':c['recipe'],'createdObject':c['createdObject'],'relationship':l['relationship'],'rawLearnMethod':c['rawLearnMethod'],'learnFrom':c['learnFrom'],'learnChance':c['learnChance'],'conditionForm':c['conditionForm'],'instantiationFilter':c['instantiationFilter'],'conditions':c['conditions'],'workbench':c['workbench']} for c in r['recipes'] for l in c['links'] if l['root']==m['root']]
        need(links,'Missing active/factory recipe link')
        default=a['factory'].get(m['slot']);need(default is not None,'Non-factory slot')
        before=next(x['childSlots'] for x in a['roots'] if x['root']==default)
        added=sorted(set(m['childSlots'])-set(before));removed=sorted(set(before)-set(m['childSlots']))
        c=choice(ix,m['root'],default,m['slot'],acquired_10mm=True,changed_layout=True)
        # Decode changed layouts locally, not as evidence of legal co-occurrence.
        roots.append({'root':m['root'],'slot':m['slot'],'factory':m['factory'],'editorId':m['editorId'],'recipeLinks':links,'childSlots':m['childSlots'],'addedChildSlots':added,'removedChildSlots':removed,'localTrace':c,'previousBlocker':m['traceBlocker'],'configurationLegal':None,'playerAccess':None})
    # Only receiver and magazine configurations enter the optimizer; all other
    # slots factory-fixed. The other local traces remain available for review.
    return {'schemaVersion':1,'version':VERSION,'sourceSha256':MASTER,'archiveSha256':a['archiveSha256'],'productionEligible':False,'grade':None,'verifiedManifestFiles':checked,'recipeSnapshotSha256':RECIPE_PIN,'recipeReview':r,'dependencies':dep,'factory':a['factory'],'roots':roots,'childSlotPopulations':{s:{'name':ix['kywd'][s]['editorId'],'allRoots':len(v),'target10mmRoots':[x['root'] for x in v if x['target10mm'] and not x['templateOrRetired']],'otherWeaponKeywordRoots':[x['root'] for x in v if not x['target10mm'] and x['targetWeaponKeyword'] and not x['templateOrRetired']],'untargetedActiveRoots':[x['root'] for x in v if x['noTargets'] and not x['templateOrRetired']]} for s,v in slot_roots.items()},'counts':{'recipeRecords':r['recipeCount'],'rootsWithRecipeLinks':len(roots),'uniqueCreatedObjects':len({c['createdObject'] for c in r['recipes']}),'locallyDecodedRoots':sum(x['localTrace']['blocker'] is None for x in roots),'unresolvedLocalRoots':sum(x['localTrace']['blocker'] is not None for x in roots)},'limitations':['Recipe links do not establish attachment co-occurrence or player access. Raw learning routes and conditions are retained, not inferred.','Changed layouts are decoded locally only; removed child slots can invalidate factory children. Other slots remain factory-fixed in the DPS candidate search.','Base ammunition and Prime DATA/DNAM match; the default projectile record is not in this batch. Override records have no explosion link; no claims about all projectile runtime behavior.','Bash-only grip operands are excluded from ideal direct-shot DPS, not from utility. Scorched actor value activation and runtime stacking require separate review.']}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('cache',type=Path);print(json.dumps(integrate(p.parse_args().cache),sort_keys=True,separators=(',',':'),allow_nan=False))
