"""Read-only scoped ballistic candidate inputs. Reuse the pinned decoder, not installed stats."""
import argparse,json
from pathlib import Path
from reference_10mm import load_pinned_reference_cache,field,fid,u32,mod_data,need,MASTER,VERSION
from reference_base import ROOT,decode_base_reference,id_array,f32
from reference_expanded import choice,SAFE
from reference_effects import decode_effect
from reference_sustained import locked_roll_evidence

IDS=['weapon:railway-rifle','weapon:submachine-gun','weapon:10mm-submachine-gun','weapon:light-machine-gun','weapon:hunting-rifle','weapon:lever-action-rifle']
REC='00024004';MAG='0005D4D7'
EFFECTS=['quad','rapid','swift','anti-armor','executioners','last-shot','vital','bloodied','juggernauts','aristocrats','junkies','polished','furious','two-shot','bashers','ghosts','intelligence','stalkers','nimble','crippling','perception','inertial','lucky']

def evaluate(cache,loaded=None):
    snaps,ix,tables,archive=loaded or load_pinned_reference_cache(cache)
    rows=json.loads((ROOT/'data/weapon-base-cohort.json').read_text())['records']
    effects={e['effectId'].split(':')[-1]:decode_effect(ix,tables,e) for e in json.loads((ROOT/'data/weapon-effect-cohort.json').read_text())['effects'] if e['effectId'].split(':')[-1] in EFFECTS}
    refs=[]
    for id in IDS:
        row=next(r for r in rows if r['equipmentId']==id);r=decode_base_reference(ix,tables,row);w=ix['weap'][r['weapon']];raw=r['raw'];ammo=int(raw['ammoFormId'],16)
        need(r['status']=='reference-only' and r['identityResolved'] and not r['curveBlockers'] and len(r['channels'])==1 and r['channels'][0]['channel']=='CVT0' and raw['ammoUnitsPerAttack']==raw['projectiles']==1,'unsupported ballistic identity')
        defaults={};collections=[]
        for m in r['template']['includes']:
            mid=m['formId'];b=field(ix['omod'][mid],'DATA')
            if b[10:14]==b'NONE':collections.append(mid);continue
            _,_,s=mod_data(ix['omod'][mid]);need(s not in defaults,'duplicate factory slot');defaults[s]=mid
        target=field(ix['omod'][defaults[REC]],'MNAM',4);need(fid(target) in id_array(w,'KWDA'),'wrong mod target')
        roots={s:[m] for s,m in defaults.items()}
        for mid,o in sorted(ix['omod'].items()):
            if not any(f['tag']=='MNAM' and f['hex']==target.hex() for f in o['fields']):continue
            b=field(o,'DATA')
            if b[10:14]!=b'WEAP':continue
            _,_,s=mod_data(o)
            if s in roots and mid not in roots[s]:roots[s].append(mid)
        choices={s:[choice(ix,m,defaults[s],s,ballistic=True,ammo=ammo) for m in sorted(ms)] for s,ms in roots.items()}
        def children(mid):
            b=field(ix['omod'][mid],'DATA');return [fid(b,p) for p in range(24,24+4*u32(b,20),4)]
        dependencies=[{'slot':s,'root':c['root'],'defaultChildSlots':children(defaults[s]),'rootChildSlots':children(c['root']),'added':sorted(set(children(c['root']))-set(children(defaults[s]))),'removed':sorted(set(children(defaults[s]))-set(children(c['root'])))} for s,cs in choices.items() for c in cs if c['blocker']=='changed_child_slots']
        fixedBlockers=[]
        for o in r['trace']['operations']:
            if o['record'] in {m for c in choices[REC]+choices.get(MAG,[]) if c['root'] in (defaults[REC],defaults.get(MAG)) for m in c['recordHashes']}:continue
            if o['property'] not in SAFE|{7,73} or o['curve']!='00000000':fixedBlockers.append({'record':o['record'],'property':o['property']})
        # Native factory collection alternatives may be visually different. Trace all; never select one by guess.
        intrinsic=[{'formId':fid(bytes.fromhex(f['hex'])),'editorId':ix['ench'][fid(bytes.fromhex(f['hex']))]['editorId'],'sha256':ix['ench'][fid(bytes.fromhex(f['hex']))]['payloadSha256']} for f in w['fields'] if f['tag']=='EITM']
        ref={'equipmentId':id,'level':row['level'],'weapon':r['weapon'],'weaponSha256':r['weaponSha256'],'ownedRecords':row['count'],'raw':raw,'channel':r['channels'][0],'defaults':defaults,'collections':collections,'fixedBlockers':fixedBlockers,'templateTraceBlockers':r['trace']['blockers'],'choices':choices,'dependencies':dependencies,'intrinsic':intrinsic,'effects':[e['effectId'] for e in effects.values() if not e['blockers'] and e['target'] in id_array(w,'KWDA') and e['attach'] in id_array(w,'APPR')], 'grade':None,'productionEligible':False}
        refs.append(ref)
    return {'schemaVersion':1,'version':VERSION,'sourceSha256':MASTER,'archiveSha256':archive,'snapshotHashes':{k:v['snapshotSha256'] for k,v in snaps.items()},'references':refs,'effects':effects,'locked':locked_roll_evidence(cache,ix,tables,ix['weap']['00004822'])}
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('cache',type=Path);print(json.dumps(evaluate(p.parse_args().cache),sort_keys=True,separators=(',',':'),allow_nan=False))
