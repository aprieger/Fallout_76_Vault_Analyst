"""Pinned energy/heavy/shotgun/explosion-channel inputs; no runtime certification."""
import argparse,json
from pathlib import Path
from reference_10mm import load_pinned_reference_cache,field,fid,u32,mod_data,need,MASTER,VERSION
from reference_base import ROOT,decode_base_reference,id_array,f32
from normalize_curves import path_key
from reference_expanded import choice
from reference_effects import decode_effect,enchantment,perk_entries
from reference_sustained import locked_roll_evidence
from reference_targets import validate_target,validate_followup,validate_explosions,projectile_fields,explosion_fields,launcher_payload,AMMO
from acquire import load

IDS=['tesla-rifle','gatling-laser','ultracite-gatling-laser','gatling-plasma','double-barrel-shotgun','combat-shotgun','auto-grenade-launcher','broadsider','missile-launcher','minigun','cryolator','flamer','plasma-gun','laser-gun','ultracite-laser-gun','gauss-rifle']
CORE={'gatling-laser','ultracite-gatling-laser','gatling-plasma'}
SPIN=CORE|{'minigun'}
# Scope only slots that may change cycle/damage. Other slots stay factory-fixed.
SEARCH={'00024004','0002249D','0005D4D7','0005F7C7','0002249C'}

def evaluate(cache,loaded=None):
    snaps,ix,tables,archive=loaded or load_pinned_reference_cache(cache)
    target=validate_target(load(cache/'targeted-1.7.28.16-20261214-091712-072271ce.json'))
    follow=validate_followup(load(cache/'targeted-followup-20261214-092757.json'))
    ex=validate_explosions(load(cache/'targeted-explosions-20261214-100759.json'))
    projectiles={i:projectile_fields(r) for i,r in follow.items() if r['type']=='PROJ'}
    explosions={i:explosion_fields(r) for i,r in ex.items()}
    ammo={i:{'formId':i,'weaponFormId':w,'projectileFormId':fid(field(target[i],'DNAM',16)),'ammoDamageField':f32(field(target[i],'DNAM',16),8)} for i,(_,w) in AMMO.items()}
    effects={e['effectId'].split(':')[-1]:decode_effect(ix,tables,e) for e in json.loads((ROOT/'data/weapon-effect-cohort.json').read_text())['effects']}
    rows=json.loads((ROOT/'data/weapon-base-cohort.json').read_text())['records'];refs=[]
    for name in IDS:
        row=next(r for r in rows if r['equipmentId']=='weapon:'+name);r=decode_base_reference(ix,tables,row);w=ix['weap'][r['weapon']];raw=r['raw'];need(r['identityResolved'] and r['trace'] is not None,'unresolved identity')
        kw=id_array(w,'KWDA');ap=id_array(w,'APPR');defaults={};targets=set();blockers=[]
        for m in r['template']['includes']:
            mid=m['formId'];o=ix['omod'][mid];_,_,s=mod_data(o);need(s not in defaults,'duplicate template slot');defaults[s]=mid
            for f in o['fields']:
                if f['tag']=='MNAM' and fid(bytes.fromhex(f['hex'])) in kw:targets.add(f['hex'])
        roots={s:[m] for s,m in defaults.items()}
        for mid,o in sorted(ix['omod'].items()):
            if not any(f['tag']=='MNAM' and f['hex'] in targets for f in o['fields']):continue
            if field(o,'DATA')[10:14]!=b'WEAP':continue
            _,_,s=mod_data(o)
            if s in SEARCH and s in roots and mid not in roots[s]:roots[s].append(mid)
        projectile=int(raw['projectileOverrideId'],16)
        # A factory projectile SET is a selected identity, not a damage operation.
        po=[o for o in r['trace']['operations'] if o['property']==80]
        if len(po)==1 and po[0]['type']==4 and po[0]['function']==0 and not po[0]['possibleAlternative'] and po[0]['curve']=='00000000':projectile=po[0]['value1']
        choices={s:[choice(ix,m,defaults[s],s,ballistic=True,ammo=int(raw['ammoFormId'],16),specialized=True,projectile=projectile) for m in sorted(ms)] for s,ms in roots.items()}
        # Unresolved factory property/link retained, never replace with zero. Flamer
        # intrinsic burn/other enchantment is not included in direct channel sensitivity.
        for s,cs in choices.items():
            d=next(c for c in cs if c['root']==defaults[s])
            if d['blocker']:blockers.append({'slot':s,'root':d['root'],'reason':d['blocker']})
        payload=None
        if raw['ammoFormId'] in ammo:
            payload=launcher_payload(r,ammo[raw['ammoFormId']],projectiles,explosions,ix,tables)
            need(payload['explosionCurve'] and not payload['blockers'],'unresolved launcher payload')
        rg=field(w,'RGW3',53)
        condition_scales=[]
        if raw['conditionScaling']:
            b=field(w,'DAMS');need(len(b)%12==0,'unexpected DAMS layout')
            for off in range(0,len(b),12):
                cid=fid(b,off+8);cv=ix['curv'][cid];paths={path_key(bytes.fromhex(f['hex']).rstrip(b'\0').decode('ascii')) for f in cv['fields'] if f['tag'] in ('CRVE','JASF')};matches=paths.intersection(tables);need(len(matches)==1,'unresolved condition curve');path=next(iter(matches));points,sha=tables[path]
                condition_scales.append({'damageTypeId':fid(b,off),'rawAmount':u32(b,off+4),'curveId':cid,'curvePath':path,'curveSha256':sha,'curveRecordSha256':cv['payloadSha256'],'points':points})
        refs.append({'equipmentId':r['equipmentId'],'level':r['level'],'ownedRecords':r['ownedRecords'],'native':r,'kind':'explosion' if payload else 'core' if name in CORE else 'shotgun' if 'shotgun' in name else 'direct', 'spinUp':name in SPIN,'projectileIdentity':f'{projectile:08X}','rgw3Raw':rg.hex(),'conditionScalingEvidence':condition_scales,'payload':payload,'defaults':defaults,'choices':choices,'factoryBlockers':blockers,'effects':[e['effectId'] for e in effects.values() if not e['blockers'] and e['target'] in kw and e['attach'] in ap], 'grade':None,'productionEligible':False})
    links={}
    for id in ('007B23C8','0072F407','00785434'):
        en=enchantment(ix,id);links[id]={'enchantment':en,'perks':[perk_entries(ix['perk'][m['perkId']]) for m in en['effects'] if m['perkId']!='00000000']}
    return {'links':links,'schemaVersion':1,'version':VERSION,'sourceSha256':MASTER,'archiveSha256':archive,'snapshotHashes':{k:v['snapshotSha256'] for k,v in snaps.items()},'references':refs,'effects':effects,'locked':locked_roll_evidence(cache,ix,tables,ix['weap']['00004822'])}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('cache',type=Path);print(json.dumps(evaluate(p.parse_args().cache),sort_keys=True,separators=(',',':'),allow_nan=False))
