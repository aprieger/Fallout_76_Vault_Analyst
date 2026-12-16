"""Derive additional exact-level ranged preview references from pinned native data.
Explicit identity crosswalk, no inventory or fuzzy names. No certified legality.
"""
import argparse,json
from pathlib import Path
from reference_10mm import load_pinned_reference_cache,field,fid,mod_data,need,VERSION,MASTER
from reference_base import ROOT,decode_base_reference,id_array
from reference_expanded import choice
from reference_acquired_10mm import verify_manifest
from reference_crippling import evaluate as limb_scope

# Identity mapping is explicit, with native EditorID independently checked.
NEW={
 'assault-rifle':('0000463F','AssaultRifle'), 'combat-rifle':('000DF42E','CombatRifle'),
 'radium-rifle':('00110D41','RadiumRifle'), '50-cal-machine-gun':('0003A0D4','50CalMachineGun'),
 'gatling-gun':('00011BF6','GatlingGun'), 'alien-blaster':('000FF995','AlienBlaster'),
 'plasma-caster':('0055C166','PlasmaCaster'), 'pump-action-shotgun':('0012DBB3','PumpActionShotgun'),
 'black-powder-pistol':('00003AAC','Blackpowder_Pistol'), 'black-powder-rifle':('00091BB4','BlackPowder_Rifle'),
 'black-powder-blunderbuss':('00003AAD','Blackpowder_Pistol_Blunderbuss'), 'harpoon-gun':('001109CF','DLC03_HarpoonGun'),
}
SEARCH={'00024004','0002249D','0005D4D7','0005F7C7','0002249C'}

def build(cache):
 verify_manifest(cache);snaps,ix,tables,archive=load_pinned_reference_cache(cache)
 old=json.loads((ROOT/'evidence/phase7-tasks/specialized-native.json').read_text()); refs=[];blocked=[]
 # Reuse exact existing specialized layouts at all other native levels, except
 # linked explosion curves (which have separate level data) and charge models.
 for r in old['references']:
  if r['kind']=='explosion' or r['equipmentId']=='weapon:gauss-rifle':continue
  if r['equipmentId']=='weapon:combat-shotgun':
   r={**r,'choices':{s:[choice(ix,c['root'],r['defaults'][s],s,ballistic=True,ammo=int(r['native']['raw']['ammoFormId'],16),specialized=True,projectile=int(r['projectileIdentity'],16),preview_rank=True) for c in cs] for s,cs in r['choices'].items()}}
   r['factoryBlockers']=[{'slot':s,'root':c['root'],'reason':c['blocker']} for s,cs in r['choices'].items() for c in cs if c['root']==r['defaults'][s] and c['blocker']]
   r['previewRank']=True
   refs.append({**r,'ownedRecords':0,'native':{**r['native'],'ownedRecords':0}})
  n=r['native']
  for level in n['eligibleLevels']:
   if level==r['level']:continue
   v=decode_base_reference(ix,tables,{'equipmentId':r['equipmentId'],'formId':n['weapon'],'editorId':n['editorId'],'level':level,'count':0})
   if v['status']=='reference-only' and not v['curveBlockers'] and v['template']==n['template'] and v['raw']==n['raw'] and v['trace']==n['trace']:
    refs.append({**r,'level':level,'ownedRecords':0,'native':v})
 # New weapons use a shared exact-target + factory-slot decoder; reject unknown
 # payload, intrinsic fields, special timings, collection defaults, and channels.
 for name,(form,edid) in NEW.items():
  w=ix['weap'][form];need(w['editorId']==edid,'Crosswalk mismatch'); kw=id_array(w,'KWDA');ap=id_array(w,'APPR')
  import struct
  levels=[v[0] for v in struct.iter_unpack('<I',field(w,'EILV'))]
  for level in levels:
   v=decode_base_reference(ix,tables,{'equipmentId':'weapon:'+name,'formId':form,'editorId':edid,'level':level,'count':0});n=v['raw']
   try:
    need(v['status']=='reference-only' and not v['curveBlockers'] and v['trace'] is not None and not v['trace']['blockers'] and n['weaponType']==9 and n['ammoUnitsPerAttack']==1 and n['reloadAnimationSeconds']>0 and not n['intrinsicFields'] and not n['conditionScaling'] and n['damageMultiplier']==1 and n['projectileOverrideId']=='00000000' and n['flags'] in (256,258,33024,33536),'unsupported direct cycle or payload')
    # Pump and black powder sequential/charge timing are not transferred from other weapons.
    need(name not in ('pump-action-shotgun',),'sequential reload not modeled')
    defaults={};targets=set()
    for m in v['template']['includes']:
     o=ix['omod'][m['formId']];need(field(o,'DATA')[10:14]==b'WEAP','collection default');_,_,s=mod_data(o);need(s not in defaults,'duplicate slot');defaults[s]=m['formId'];targets.update(f['hex'] for f in o['fields'] if f['tag']=='MNAM' and fid(bytes.fromhex(f['hex'])) in kw)
    roots={s:[m] for s,m in defaults.items()}
    for mid,o in sorted(ix['omod'].items()):
     if not any(f['tag']=='MNAM' and f['hex'] in targets for f in o['fields']) or field(o,'DATA')[10:14]!=b'WEAP':continue
     _,_,s=mod_data(o)
     if s in SEARCH and s in roots and mid not in roots[s]:roots[s].append(mid)
    cs={s:[choice(ix,m,defaults[s],s,ballistic=True,ammo=int(n['ammoFormId'],16),specialized=True,projectile=0,preview_rank=True) for m in sorted(ms)] for s,ms in roots.items()}
    need(all(not next(c for c in cs[s] if c['root']==m)['blocker'] for s,m in defaults.items()),'factory modifier unsupported')
    refs.append({'equipmentId':v['equipmentId'],'level':level,'ownedRecords':0,'native':v,'kind':'shotgun' if n['projectiles']>1 else 'direct','spinUp':False,'defaults':defaults,'choices':cs,'factoryBlockers':[],'previewRank':True,'payload':None,'effects':[e['effectId'] for e in old['effects'].values() if not e['blockers'] and e['target'] in kw and e['attach'] in ap],'grade':None,'productionEligible':False})
   except (ValueError,KeyError,TypeError) as e:blocked.append({'equipmentId':v['equipmentId'],'level':level,'reason':str(e)})
 # Extend the exact same no-Medic proof to the added shotgun/launcher populations.
 ballistic=json.loads((ROOT/'evidence/phase7-tasks/ballistic-native.json').read_text())
 comb=next(r for r in refs if r['equipmentId']=='weapon:combat-shotgun' and r['level']==50)
 proof=limb_scope(ix,ballistic,{**old,'references':[r for r in old['references'] if r['equipmentId']!='weapon:combat-shotgun']+[comb]}, {'weapon:railway-rifle','weapon:tesla-rifle','weapon:auto-grenade-launcher','weapon:combat-shotgun','weapon:missile-launcher'})
 # Relevel the existing real native graphs without changing any ordinary root.
 native_levels=[]
 for filename,equipment in [('native-optimizer-10mm.json','weapon:10mm-pistol'),('native-optimizer-handmade.json','weapon:handmade-rifle')]:
  graph=json.loads((ROOT/'test-fixtures'/filename).read_text());r=graph['reference']
  for level in r['eligibleLevels']:
   if level==r['level']:continue
   v=decode_base_reference(ix,tables,{'equipmentId':r['equipmentId'],'formId':r['weapon'],'editorId':r['editorId'],'level':level,'count':0})
   if v['status']=='reference-only' and not v['curveBlockers'] and v['template']==r['template'] and v['raw']==r['raw'] and v['trace']==r['trace']:
    native_levels.append({'equipmentId':equipment,'reference':v})
 return {'limbScope':proof,'nativeLevels':native_levels,'schemaVersion':1,'version':VERSION,'masterSha256':MASTER,'archiveSha256':archive,'references':refs,'blocked':blocked,'productionEligible':False}
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('cache',type=Path);a=p.parse_args();print(json.dumps(build(a.cache),sort_keys=True,separators=(',',':'),allow_nan=False))
