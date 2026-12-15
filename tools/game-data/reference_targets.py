"""Decode the first pinned targeted acquisition and existing linked records.
Research only: no publication, probability assumption or combat grade.
"""
import argparse
import json
import struct
from pathlib import Path
from acquire import load
from reference_10mm import MASTER, VERSION, field, fid, u32, need
from reference_base import f32, ROOT
from reference_effects import condition, perk_entries

PIN = 'ea82a578532de296edf52a83e093c48079f435aa8ffbc43ad3ebb359abc04e26'
GLOBALS = {'006BE8E3': 'LGND_ExecuteHealthThreshold', '006C1FA5': 'LGND_CloakOnHitChance', '006C20BB': 'LGND_LastShotChance'}
SPELLS = {'00527F89': ('Legendary_VampireRegen','00527F8A','00527F88'),
          '00609E53': ('Legendary_CloakOnHit','00524149','00609E52'),
          '0083FE75': ('BOUNTY_LegendaryGlowingWeaponSpell','0083FE71','0083FE73'),
          '0083FE77': ('BOUNTY_LegendaryFeralSpell','0083E313','0083FE74')}
AMMO = {'000CABA3': ('AmmoMissile','0003F6F8'), '000FD11C': ('AmmoCannonBall','000FD11B'), '001CF27D': ('AmmoGrenadeLauncher','00182634')}
EXPECTED = sorted([f'{t}:{i}' for t, ids in [('GLOB',GLOBALS),('SPEL',SPELLS),('AMMO',AMMO)] for i in ids])

def validate_target(d):
    need(d['snapshotSha256']==PIN and d['inputSha256']==MASTER and d['observedClientVersion']==VERSION, 'Not pinned targeted batch')
    need(d['source']=={'kind':'native-esm-targeted-v1','missing':[],'requested':EXPECTED,'types':['AMMO','GLOB','SPEL']}, 'Wrong selection')
    need(sorted(f"{r['type']}:{r['formId']}" for r in d['records'])==EXPECTED,'Incomplete or unexpected batch')
    return {r['formId']:r for r in d['records']}

def pinned_index(cache, name):
    d=load(cache/f'{name}-{VERSION}.json')
    baseline=json.loads((ROOT/'evidence/handoff/acquisition.json').read_text(encoding='utf8'))
    need(d['snapshotSha256']==baseline['snapshots'][name.upper()]['snapshotSha256'] and d['inputSha256']==MASTER and d['observedClientVersion']==VERSION, 'Wrong original snapshot')
    return {r['formId']:r for r in d['records']}

def global_condition(c, values):
    g=c['comparisonGlobal']
    return {**c,'resolvedGlobalValue':values[g]['value'] if g in values else None}

def evaluate(cache, target):
    ix=validate_target(load(target)); magic=pinned_index(cache,'mgef'); perks=pinned_index(cache,'perk'); weapons=pinned_index(cache,'weap')
    values={}; spells=[]; ammunition=[]; next_targets=set()
    for i, name in GLOBALS.items():
        r=ix[i]; need(r['editorId']==name,'Wrong global identity')
        values[i]={'editorId':name,'value':f32(field(r,'FLTV',4),0),'recordSha256':r['payloadSha256']}
    conditions=[]
    for i in ('004F6AA6','0077176B','006069ED','00609E52'):
        p=perk_entries(perks[i]); conditions.append({'formId':i,'editorId':p['editorId'],'recordSha256':p['sha256'], 'entries':[{**e,'conditions':[global_condition(c,values) for c in e['conditions']]} for e in p['entries']]})
    for i,(name,mid,pid) in SPELLS.items():
        r=ix[i];need(r['editorId']==name and fid(field(r,'EFID',4))==mid,'Wrong spell identity or effect')
        p=perk_entries(perks[pid]); need(any(e.get('function')==10 and any(x['tag']=='EPFD' and x['size']==4 and fid(bytes.fromhex(x['raw']))==i for x in e['parameters']) for e in p['entries']),'Missing select-spell link')
        m=magic[mid]; b=field(m,'DATA',160); v=field(r,'EFIT',16)
        dur=[fid(bytes.fromhex(f['hex'])) for f in r['fields'] if f['tag']=='DURG']; need(len(dur)<=1,'Ambiguous duration')
        if dur and dur[0]!='00000000' and dur[0] not in values:next_targets.add('GLOB:'+dur[0])
        spells.append({'formId':i,'editorId':name,'recordSha256':r['payloadSha256'],'magnitude':f32(v,4),'area':u32(v,8),'durationSecondsField':u32(v,12),'durationGlobal':dur[0] if dur else None,'conditions':[condition(bytes.fromhex(f['hex'])) for f in r['fields'] if f['tag']=='CTDA'],'magicEffect':{'formId':mid,'editorId':m['editorId'],'recordSha256':m['payloadSha256'],'archetype':u32(b,68),'actorValueId':fid(b,72),'associatedItem':fid(b,12),'flags':u32(b,0),'scripted':any(f['tag']=='VMAD' for f in m['fields']),'conditions':[condition(bytes.fromhex(f['hex'])) for f in m['fields'] if f['tag']=='CTDA']},'perk':p})
    for i,(name,wid) in AMMO.items():
        r=ix[i]; w=weapons[wid]; need(r['editorId']==name and fid(field(w,'DNAM',170))==i,'Wrong ammo link')
        b=field(r,'DNAM',16); projectile=fid(b); override=fid(field(w,'RGW3',53)); need(projectile!='00000000','Missing projectile')
        next_targets.add('PROJ:'+projectile)
        if override!='00000000':next_targets.add('PROJ:'+override)
        ammunition.append({'formId':i,'editorId':name,'recordSha256':r['payloadSha256'],'weaponFormId':wid,'projectileFormId':projectile,'weaponProjectileOverride':override,'ammoDamageField':f32(b,8),'flags':b[4]})
    return {'schemaVersion':1,'productionEligible':False,'grade':None,'sourceSha256':MASTER,'version':VERSION,'targetSnapshotSha256':PIN,'globals':values,'perkConditions':conditions,'spells':spells,'ammunition':ammunition,'nextTargets':sorted(next_targets),'limitations':['Native fields only; not runtime healing, probability or damage formula.','No explosion payload yet; named and alternative template overrides require separate tracing.','No production publication or legality assertion.']}

FOLLOWUP_PIN = '2894104fcdfc1ca0e1ea4ea5af192f827fd0747d718ab3268111be9f40b97bd6'
PROJECTILES = {'000CABA4':'ProjectileMissile','000FD11D':'ProjectileBroadsider','0020706D':'ProjectileGrenadeLauncher'}
FOLLOWUP_EXPECTED = ['GLOB:006C1FA6'] + ['PROJ:'+i for i in PROJECTILES]

def validate_followup(d):
    need(d['snapshotSha256']==FOLLOWUP_PIN and d['inputSha256']==MASTER and d['observedClientVersion']==VERSION, 'Not pinned follow-up batch')
    need(d['source']=={'kind':'native-esm-targeted-v1','missing':[],'requested':FOLLOWUP_EXPECTED,'types':['GLOB','PROJ']}, 'Wrong follow-up selection')
    need(sorted(f"{r['type']}:{r['formId']}" for r in d['records'])==FOLLOWUP_EXPECTED,'Incomplete or unexpected follow-up batch')
    return {r['formId']:r for r in d['records']}

def projectile_fields(r):
    # Pinned xEdit FO76 PROJ DNAM schema: flags u16, type u16,
    # gravity/speed/range, two light IDs, proximity/timer, explosion ID.
    need(r['type']=='PROJ' and ({**PROJECTILES, '0006FEB0':'ProjectileMissileSeek'}).get(r['formId'])==r['editorId'], 'Wrong projectile identity')
    b=field(r,'DNAM',93)
    flags, kind=struct.unpack_from('<HH',b)
    explosion=fid(b,32)
    need(flags & 2 and explosion!='00000000','No linked explosion payload')
    return {'formId':r['formId'],'editorId':r['editorId'],'recordSha256':r['payloadSha256'], 'flags':flags,'projectileType':kind,'explosionFormId':explosion,'gravityField':f32(b,4),'speedField':f32(b,8),'rangeField':f32(b,12)}

def evaluate_followup(cache, target, followup):
    result=evaluate(cache,target)
    ix=validate_followup(load(followup))
    duration=ix['006C1FA6']
    need(duration['editorId']=='LGND_CloakOnHitDuration','Wrong duration identity')
    seconds=f32(field(duration,'FLTV',4),0)
    need(seconds>=0,'Invalid duration')
    result['globals']['006C1FA6']={'editorId':duration['editorId'],'value':seconds,'recordSha256':duration['payloadSha256']}
    for spell in result['spells']:
        if spell['durationGlobal']=='006C1FA6':spell['resolvedDurationGlobalSeconds']=seconds
    result['projectiles']=[]
    for i in sorted(PROJECTILES):
        p=projectile_fields(ix[i])
        links=[a['formId'] for a in result['ammunition'] if a['projectileFormId']==i or a['weaponProjectileOverride']==i]
        need(links,'No previously verified ammo or override link')
        result['projectiles'].append({**p,'linkedAmmoFormIds':links})
    need(set(result['nextTargets'])==set(FOLLOWUP_EXPECTED),'Unaccounted follow-up dependencies')
    result['followupSnapshotSha256']=FOLLOWUP_PIN
    result['nextTargets']=sorted({'EXPL:'+p['explosionFormId'] for p in result['projectiles']})
    result['limitations']=['Native fields only; not runtime healing, probability or damage formula.','Explosion records not yet decoded; named and alternative template overrides require separate tracing.','No production publication or legality assertion.']
    return result

EXPLOSION_PIN = '9fc0c8fe8e5707fdc704e90a29b2d46343cfebf2822271a9306bd1703f9ae1af'
EXPLOSIONS = {'0006B8E6':'ExplosionAutomaticGrenadeLauncher', '000FD3AA':'ExplosionMissileShell', '00118615':'ExplosionBroadsiderBase'}
EXPLOSION_EXPECTED = ['EXPL:'+i for i in EXPLOSIONS]

def validate_explosions(d):
    need(d['snapshotSha256']==EXPLOSION_PIN and d['inputSha256']==MASTER and d['observedClientVersion']==VERSION, 'Not pinned explosion batch')
    need(d['source']=={'kind':'native-esm-targeted-v1','missing':[],'requested':EXPLOSION_EXPECTED,'types':['EXPL']}, 'Wrong explosion selection')
    need(sorted(f"{r['type']}:{r['formId']}" for r in d['records'])==EXPLOSION_EXPECTED,'Incomplete or unexpected explosion batch')
    return {r['formId']:r for r in d['records']}

def explosion_fields(r):
    # Pinned xEdit FO76 EXPL DATA schema. Do not sum static damage and curve.
    need(r['type']=='EXPL' and EXPLOSIONS.get(r['formId'])==r['editorId'],'Wrong explosion identity')
    b=field(r,'DATA',96)
    need(fid(b,24)!='00000000','Missing explosion damage curve')
    need(not any(f['tag'] in ('DAMA','EITM','VMAD') for f in r['fields']), 'Additional explosion damage channels unsupported')
    out={'formId':r['formId'],'editorId':r['editorId'],'recordSha256':r['payloadSha256'],
         'curveId':fid(b,24),'staticDamageField':f32(b,32),'innerRadiusField':f32(b,36),
         'outerRadiusField':f32(b,40),'baseWeaponDamageMultiplierField':f32(b,88),
         'spawnProjectileId':fid(b,20),'placedObjectId':fid(b,16),'flags':u32(b,52)}
    need(0<=out['innerRadiusField']<=out['outerRadiusField'] and out['staticDamageField']>=0 and out['baseWeaponDamageMultiplierField']>=0,'Invalid explosion fields')
    return out

def launcher_payload(base, ammo, projectiles, explosions, ix, tables, actor_values=None):
    from reference_base import curve_point
    need(base['identityResolved'] and base['trace'] is not None,'Unresolved launcher template')
    raw=base['raw']; trace=base['trace']
    need(raw['ammoFormId']==ammo['formId'] and base['weapon']==ammo['weaponFormId'], 'Mismatched launcher ammunition')
    p=raw['projectileOverrideId'] if raw['projectileOverrideId']!='00000000' else ammo['projectileFormId']
    next_targets=set(); blockers=[]; actor_links=[]; actor_values=actor_values or {}
    ops=[o for o in trace['operations'] if o['property'] in (61,80)]
    if any(o['property']==61 for o in ops):
        blockers.append('Template ammunition override not interpreted'); p=None
    overrides=[o for o in ops if o['property']==80]
    if overrides:
        if p is not None and len(overrides)==1 and overrides[0]['type']==4 and overrides[0]['function']==0 and not overrides[0]['possibleAlternative'] and overrides[0]['curve']=='00000000':
            p=f"{overrides[0]['value1']:08X}"
        else:
            p=None; blockers.append('Ambiguous or unsupported projectile override')
    if trace['collections'] or trace['blockers']:
        blockers.append('Template contains unresolved alternatives or mechanics')
    if p and p not in projectiles and p!='00000000':next_targets.add('PROJ:'+p)
    e=explosions.get(projectiles[p]['explosionFormId']) if p in projectiles else None
    if e and e['spawnProjectileId']!='00000000':next_targets.add('PROJ:'+e['spawnProjectileId'])
    point=curve_point(ix,tables,e['curveId'],base['level']) if e else None
    # Actor values used by exact named intrinsic/legendary mods are linked evidence,
    # not numerical damage modifiers. Request only identities absent from cache.
    if base['templateScope']=='named-native-template':
        for o in trace['operations']:
            if o['property']==94 and o['type']==6 and o['value1'] and not o['possibleAlternative']:
                aid=f"{o['value1']:08X}"
                if aid not in actor_values: next_targets.add('AVIF:'+aid)
                else: actor_links.append({'operation':o,'operandField':struct.unpack('<f',struct.pack('<I',o['value2Raw']))[0],'actorValue':actor_values[aid]})
    if p in projectiles and e is None: next_targets.add('EXPL:'+projectiles[p]['explosionFormId'])
    if point is None: blockers.append('No resolved selected-template explosion curve')
    return {'equipmentId':base['equipmentId'],'level':base['level'],'ownedRecords':base['ownedRecords'],
            'weaponFormId':base['weapon'],'weaponSha256':base['weaponSha256'],'templateScope':base['templateScope'],
            'ammoFormId':ammo['formId'],'ammoProjectileFormId':ammo['projectileFormId'],
            'selectedProjectileCandidate':p,'overrideOperations':ops,'explosionFormId':e['formId'] if e else None,
            'explosionCurve':point,'nativeWeaponDamageField':raw['baseDamageField'],
            'nativeAmmoDamageField':ammo['ammoDamageField'],'templateBlockers':trace['blockers'],
            'blockers':blockers,**({'actorValueLinks':actor_links} if actor_values else {}),'nextTargets':sorted(next_targets),'totalDamage':None,'sustainedDps':None,'grade':None}

def evaluate_explosions(cache, target, followup, explosion_batch, named_batch=None):
    from reference_10mm import load_pinned_reference_cache
    from reference_base import evaluate_loaded, SCHEMA
    result=evaluate_followup(cache,target,followup)
    ex=validate_explosions(load(explosion_batch))
    need(set(result['nextTargets'])==set(EXPLOSION_EXPECTED),'Unaccounted explosion dependencies')
    explosions={i:explosion_fields(r) for i,r in ex.items()}
    loaded=load_pinned_reference_cache(cache)
    _,ix,tables,archive_hash=loaded
    projectiles={p['formId']:p for p in result['projectiles']}
    ammunition={a['formId']:a for a in result['ammunition']}
    refs=[b for b in evaluate_loaded(loaded)['references'] if b['raw'] and b['raw']['ammoFormId'] in ammunition]
    need(len(refs)==4 and sum(b['ownedRecords'] for b in refs)==8,'Launcher cohort changed')
    payloads=[launcher_payload(b,ammunition[b['raw']['ammoFormId']],projectiles,explosions,ix,tables) for b in refs]
    if named_batch is not None:
        named=validate_named(load(named_batch))
        need({t for p in payloads for t in p['nextTargets']}==set(NAMED_EXPECTED),'Unaccounted named dependencies')
        av={i:actor_value_fields(named[i]) for i in ACTOR_VALUES}
        seek=projectile_fields(named['0006FEB0'])
        links=[p['equipmentId'] for p in payloads if p['selectedProjectileCandidate']==seek['formId']]
        need(links==['weapon:bunker-buster'],'Unexpected named projectile selection')
        seek['linkedTemplateIds']=links
        projectiles[seek['formId']]=seek
        result['projectiles'].append(seek)
        result['namedSnapshotSha256']=NAMED_PIN
        result['actorValues']=list(av.values())
        payloads=[launcher_payload(b,ammunition[b['raw']['ammoFormId']],projectiles,explosions,ix,tables,av) for b in refs]
        result['coverage']={'launcherTypesWithExactCurve':sum(p['explosionCurve'] is not None for p in payloads),'launcherRowsWithExactCurve':sum(p['ownedRecords'] for p in payloads if p['explosionCurve'] is not None)}
    result.update({'explosionSnapshotSha256':EXPLOSION_PIN,'curveArchiveSha256':archive_hash,'schemaSource':SCHEMA,
                   'explosions':list(explosions.values()),'launcherPayloads':payloads,
                   'nextTargets':sorted({t for p in payloads for t in p['nextTargets']}),
                   'limitations':['Native fields and exact curve inputs only; static and curve damage are not added.','No runtime impact, falloff, legendary stacking, timing, or full configuration legality asserted.','Named and alternative projectile overrides require their own native trace.','No production publication or grade.']})
    return result

NAMED_PIN = '60991b2f642981c655de4d3fd615c4c3c15a528cd95bf79d14edb577bb64d6bc'
ACTOR_VALUES = {'00097341':'ArmorPenetration','00919EE2':'ConvertExplosiveRadiusToDamage'}
NAMED_EXPECTED = ['AVIF:'+i for i in ACTOR_VALUES]+['PROJ:0006FEB0']

def validate_named(d):
    need(d['snapshotSha256']==NAMED_PIN and d['inputSha256']==MASTER and d['observedClientVersion']==VERSION,'Not pinned named batch')
    need(d['source']=={'kind':'native-esm-targeted-v1','missing':[],'requested':NAMED_EXPECTED,'types':['AVIF','PROJ']},'Wrong named selection')
    need(sorted(f"{r['type']}:{r['formId']}" for r in d['records'])==NAMED_EXPECTED,'Incomplete or unexpected named batch')
    return {r['formId']:r for r in d['records']}

def actor_value_fields(r):
    # Native AVIF metadata is not an effective stacked cap or combat formula.
    need(r['type']=='AVIF' and ACTOR_VALUES.get(r['formId'])==r['editorId'],'Wrong actor value identity')
    descriptions=[bytes.fromhex(f['hex']).rstrip(b'\0').decode('utf8') for f in r['fields'] if f['tag']=='CNAM']
    need(len(descriptions)<=1,'Ambiguous actor value description')
    return {'formId':r['formId'],'editorId':r['editorId'],'recordSha256':r['payloadSha256'],
            'defaultField':f32(field(r,'NAM0',4),0),'minimumField':f32(field(r,'NAM5',4),0),
            'maximumField':f32(field(r,'NAM6',4),0),'flags':u32(field(r,'AVFL',4),0),
            'description':descriptions[0] if descriptions else None}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('cache',type=Path);p.add_argument('target',type=Path);p.add_argument('--followup',type=Path);p.add_argument('--explosions',type=Path);p.add_argument('--named',type=Path); a=p.parse_args()
    if a.explosions and not a.followup:p.error('--explosions requires --followup')
    if a.named and not a.explosions:p.error('--named requires --explosions')
    result=evaluate_explosions(a.cache,a.target,a.followup,a.explosions,a.named) if a.explosions else evaluate_followup(a.cache,a.target,a.followup) if a.followup else evaluate(a.cache,a.target)
    print(json.dumps(result,indent=2,allow_nan=False))
