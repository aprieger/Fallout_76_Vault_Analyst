"""Pinned native ordinary-mod projection for six pistol references. Not crafting legality.
All calculations run in the shared TypeScript cycle engine; this adapter only decodes.
"""
import argparse,json,struct
from pathlib import Path
from reference_10mm import load_pinned_reference_cache,evaluate_loaded,field,fid,u32,mod_data,need,VERSION,MASTER
from reference_base import f32,id_array,templates,ROOT
from reference_sustained import SAFE,locked_roll_evidence
from reference_effects import decode_effect,enchantment,perk_entries
from reference_pistols import PISTOLS

RECEIVER='00024004'; MAGAZINE='0005D4D7'
# Strictly scoped to the ideal, unmitigated, noncritical scenario.
TIMING={0,4,76}; NUMERIC=TIMING|{12,28,106}
# Pinned xEdit enum: aim model, scope, sound, cosmetic, sneak-only properties.
SAFE = SAFE | {22,*range(33,50),52,53,54,55,56,57,58,59,66,67,68,69,70,71,72,74,78,89,101,103,107,108,113,114}

def choice(ix,mid,default,slot,ballistic=False,ammo=None,specialized=False,projectile=None,acquired_10mm=False,changed_layout=False,preview_rank=False):
    r=ix['omod'][mid]; out={'root':mid,'editorId':r['editorId'],'slot':slot,'rootHash':r['payloadSha256'],'operations':[],'blocker':None,'recordHashes':{}}
    try:
        need(not r['flags']&(4|16|256) and not r['editorId'].lower().startswith(('zzz','deprecated','testaudio') if ballistic else ('zzz',)),'retired_or_template_root')
        def slots(m):
            b=field(m,'DATA');return [fid(b,p) for p in range(24,24+4*u32(b,20),4)]
        need(changed_layout or slots(r)==slots(ix['omod'][default]),'changed_child_slots')
        def walk(id):
            need(id not in out['recordHashes'] and len(out['recordHashes'])<128,'repeated_or_excessive_include')
            m=ix['omod'][id];out['recordHashes'][id]=m['payloadSha256'];b=field(m,'DATA')
            need(not m['flags']&(4|16) and not any(f['tag'] in ('ENAM','DNAM','FNAM','XNAM','VMAD') for f in m['fields']),'conditional_or_scripted_mod')
            children,ops,_=mod_data(m);pos=24+4*u32(b,20);pos+=4+8*u32(b,pos)
            need(all(b[pos+i*7+4:pos+i*7+7]==b'\0\0\1' for i in range(len(children))),'conditional_include')
            for p in ops:
                k=p['property'];v=p['value1'];v2=p['value2'];fn=p['function'];ty=p['type'];curve=p['curve']
                if preview_rank and k==10:
                    need(ty==0 and fn==2 and v2==0 and curve=='00000000' and 0<=v<=100,'unsupported_rank_operand');continue
                if (k in SAFE or (ballistic and k in (7,73))) and k not in NUMERIC:
                    need(curve=='00000000','linked_handling_curve');continue
                need(curve=='00000000','linked_combat_curve:'+str(k))
                if k in NUMERIC:
                    value=f32(b,p['offset']+12)
                    need(ty==1 and ((k==106 and fn==2 and v2 in (0,v)) or (k==0 and (fn==0 or (ballistic and fn==2) or ((specialized or acquired_10mm and id=='004709B1') and fn==1)) and v2==0) or (specialized and k==4 and fn==0 and v2==0) or (k!=106 and fn==1 and v2==0)),'unsupported_numeric_operation:'+str(k))
                elif acquired_10mm and k==7 and id in ('0052441C','0052441D'):
                    need(ty==1 and fn==1 and v==v2==0x3e800000,'unexpected bash operand');continue
                elif acquired_10mm and k==61 and id in ('00470A07','00470A08'):
                    need(ty==4 and fn==0 and v==0x4709B2 and v2==1,'unexpected Prime ammunition');value=v
                elif acquired_10mm and k==80 and id in ('003C3457','001F6580'):
                    need(ty==4 and fn==0 and v==({'003C3457':0x3E0B77,'001F6580':0x1F1C3C}[id]) and v2==1,'unexpected projectile override');value=v
                elif acquired_10mm and k==94 and id in ('004709B1','006B90D2'):
                    need(ty==6 and fn==2 and v==0x58D36 and v2==({'004709B1':0x42820000,'006B90D2':0x42480000}[id]),'unexpected Scorched operand');value=f32(b,p['offset']+16)
                elif ballistic and k==61 and ty==4 and fn==0 and v==ammo and v2==1:
                    continue # same ammo as native default, no conversion
                elif specialized and k==80 and ty==4 and fn==0 and v==projectile and v2==1:
                    continue # unchanged factory projectile; no payload inference
                elif k==25:
                    need(ty==2 and fn==0 and v==v2 and (v==1 or specialized and v==0),'unsupported_automatic_flag');value=v
                elif k==77:
                    # Automatic base properties adjust elemental channels. These
                    # exact five adjustments are irrelevant ONLY to a physical-only gun.
                    need(ty==6 and fn==1 and ((id=='0080FC13' and v in (395905,395906,395907,395908,395909) and v2==0xbe99999a) or (specialized and id=='0083EB31' and v==395905 and v2==0x3f800000)),'unresolved_typed_damage');value=f32(b,p['offset']+16)
                elif k==65:
                    need(ty==4 and fn==2 and v2==1 and (v in (0x7b23c8,0x1f4425) or specialized and id=='00147AFF' and v==7885876),'unresolved_enchantment');value=v
                elif k==94:
                    need(id in ('00524411','00524412') and ty==6 and fn==2 and v==0x97341 and v2==0x41c80000,'unresolved_actor_value');value=25
                else:raise ValueError('unresolved_property:'+str(k))
                out['operations'].append({'record':id,'offset':p['offset'],'property':k,'function':fn,'type':ty,'value':value,'value1Raw':v,'value2Raw':v2})
            for c in children:walk(c)
        walk(mid)
    except (ValueError,KeyError,IndexError,struct.error) as e:
        out['blocker']=str(e)
    return out

def evaluate(cache,loaded=None):
    loaded=loaded or load_pinned_reference_cache(cache);snaps,ix,tables,archive=loaded
    ref=evaluate_loaded(cache,loaded);pistols=[]
    for form,editor,equipment in PISTOLS:
        native=next(p for p in ref['pistolReferences'] if p['equipmentId']==equipment)
        if native['status']!='reference-only':
            pistols.append({'equipmentId':equipment,'blocker':native['reason']});continue
        w=ix['weap'][form];rg=field(w,'RGW3',53)
        need(not any(f['tag'] in ('DAMA','DAMS','EITM','VMAD') for f in w['fields']),'not physical-only plain template')
        defaults={mod_data(ix['omod'][m])[2]:m for m in native['defaultMods']}
        target=field(ix['omod'][defaults[RECEIVER]],'MNAM',4).hex()
        need(fid(bytes.fromhex(target)) in id_array(w,'KWDA'),'missing weapon mod target')
        roots={s:[] for s in defaults}
        for mid,r in sorted(ix['omod'].items()):
            if not any(f['tag']=='MNAM' and f['hex']==target for f in r['fields']):continue
            _,_,slot=mod_data(r)
            if slot in roots: roots[slot].append(mid)
        for slot,mid in defaults.items():
            if mid not in roots[slot]:roots[slot].append(mid)
            roots[slot].sort()
        # Other slots remain factory-fixed. Decode all roots to expose blockers
        # or zero-impact candidates, never infer that they are all craftable.
        choices={s:[choice(ix,m,defaults[s],s) for m in ids] for s,ids in roots.items()}
        pistols.append({'equipmentId':equipment,'native':native,'defaults':defaults,'choices':choices,'fireAnimationSeconds':f32(rg,4),'boltAnimationSeconds':f32(rg,24),'blocker':None})
    w=ix['weap']['00004822']
    rolls=locked_roll_evidence(cache,ix,tables,w)
    rows=json.loads((ROOT/'data/weapon-effect-cohort.json').read_text())['effects']
    effects={}
    for name in ('quad','rapid','swift','anti-armor'):
        r=next(r for r in rows if r['effectId'].endswith(':'+name)); effect=decode_effect(ix,tables,r)
        need(not effect['blockers'] and effect['target'] in id_array(w,'KWDA') and effect['attach'] in id_array(w,'APPR'),'unresolved effect attachment')
        effects[name]=effect
    links={}
    for eid in ('007B23C8','001F4425'):
        en=enchantment(ix,eid);perks=[perk_entries(ix['perk'][e['perkId']]) for e in en['effects']]
        need(not en['scripted'] and len(en['effects'])==len(perks)==1 and not en['effects'][0]['scripted'] and not en['effects'][0]['conditions'] and not en['effects'][0]['magicConditions'] and not perks[0]['scripted'] and not perks[0]['topConditions'] and len(perks[0]['entries'])==1 and not perks[0]['entries'][0]['conditions'],'unsupported linked effect scope')
        ep=perks[0]['entries'][0]
        need((eid=='007B23C8' and ep['entryPoint']==125 and ep['function']==2 and ep['floatParameter']==.5) or (eid=='001F4425' and ep['entryPoint']==37 and ep['function']==14),'unexpected linked perk operation')
        links[eid]={'enchantment':en,'perks':perks}
    return {'schemaVersion':1,'version':VERSION,'sourceSha256':MASTER,'archiveSha256':archive,'snapshotHashes':{k:v['snapshotSha256'] for k,v in snaps.items()},'pistols':pistols,'rollEvidence':rolls,'effects':effects,'enchantmentEvidence':links}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('cache',type=Path)
    print(json.dumps(evaluate(p.parse_args().cache),allow_nan=False))
