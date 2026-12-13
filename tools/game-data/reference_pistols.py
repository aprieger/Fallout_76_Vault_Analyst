"""Narrow ESM-first candidate cohort. Called only with the existing pinned snapshots.
No gameplay prediction, publication, full legality or inferred installed player mods.
"""
import struct

# Explicit canonical identities, not editor-name pattern matching. All are ordinary
# ballistic pistols (pipe gun with default pistol grip); compare native max levels.
PISTOLS = (
    ('00004822','10mm','weapon:10mm-pistol'),
    ('00024F55','PipeGun','weapon:pipe-pistol'),
    ('000CE97D','44','weapon:44-pistol'),
    ('00113D6A','DLC04_Revolver','weapon:western-revolver'),
    ('0014831B','PipeRevolver','weapon:pipe-revolver'),
    ('001C7A69','SingleActionRevolver','weapon:single-action-revolver'),
)
# Pinned FO76 property IDs: only properties outside damage/capacity/projectile/
# ammo-consumption/attack timing are accepted for this narrow reference. AP cost
# is handled separately, using one direct percentage operation only.
SAFE_PROPERTIES = {29,30,31,33,34,41,42,73,79,2,3,83,97,102}

def decode_pistol_references(ix, tables, quad, bonus, target, attach):
    # Imported here to reuse the exact established reader and its checks without
    # introducing a second binary layout implementation.
    from reference_10mm import field, fid, u32, mod_data, need, path_key, exact_point
    def f32(b,o): return struct.unpack_from('<f',b,o)[0]
    def ids(r,tag):
        b=field(r,tag);need(len(b)%4==0,'Invalid '+tag+' array')
        return [fid(b,i) for i in range(0,len(b),4)]
    results=[]
    for form,editor,canonical in PISTOLS:
        try:
            r=ix['weap'][form];need(r['editorId']==editor and not r['flags']&4,'Weapon identity/nonplayable')
            b=field(r,'DNAM',170);rg=field(r,'RGW3',53)
            cap,ammo=struct.unpack_from('<HH',b,64);flags=u32(b,60)
            need(cap>0 and ammo==1 and rg[52]==1 and b[68]==9 and not flags&(0x8000|0x200|0x8|0x40000000),'Unsupported mode/ammo/projectiles')
            need(not any(x['tag'] in ('CNAM','NNAM','EITM','DAMA','DAMS','VMAD') for x in r['fields']), 'Intrinsic/template mechanics unresolved')
            need(f32(rg,40)==1,'Nonneutral native damage multiplier')
            levels=field(r,'EILV');need(len(levels)>0 and len(levels)%4==0,'Invalid eligible levels')
            level_values=[v[0] for v in struct.iter_unpack('<I',levels)]
            need(level_values==sorted(set(level_values)) and min(level_values)>0,'Invalid level array')
            level=level_values[-1]
            t=[bytes.fromhex(x['hex']) for x in r['fields'] if x['tag']=='OBTS' and x['size']>=18 and bytes.fromhex(x['hex'])[14]==1]
            need(len(t)==1,'Ambiguous default template');t=t[0]
            need(t[15]==0 and u32(t,4)==0 and len(t)==18+u32(t,0)*7,'Unsupported default template')
            need(all(t[p+4:p+7]==bytes((0,0,1)) for p in range(18,len(t),7)),'Optional/alternate default mods')
            roots=[fid(t,p) for p in range(18,len(t),7)]
            seen=set();active=set();ops=[];keywords=set(ids(r,'KWDA'))
            def walk(mid):
                need(mid not in active,'Cyclic OMOD dependency')
                if mid in seen:return
                active.add(mid);m=ix['omod'][mid];children,properties,_=mod_data(m);mb=field(m,'DATA')
                need(not m['flags']&16 and not any(x['tag'] in ('ENAM','DNAM','FNAM','XNAM','VMAD') for x in m['fields']),'Legendary/conditional default mod')
                pos=24+4*u32(mb,20);pos+=4+8*u32(mb,pos)
                need(all(mb[pos+i*7+4:pos+i*7+7]==bytes((0,0,1)) for i in range(len(children))),'Level-dependent/optional included mod')
                for p in properties:
                    need(p['property'] in SAFE_PROPERTIES and p['curve']=='00000000','Unsupported modifier for this metric scope')
                    if p['property']==31:
                        need(p['type']==4 and p['function'] in (1,2),'Unknown keyword operation')
                        key=f'{p["value1"]:08X}';need(key in ix['kywd'],'Unknown keyword')
                        if p['function']==2:keywords.add(key)
                        else:keywords.discard(key)
                    if p['property']==79:
                        need(p['type']==1 and p['function']==1 and p['value2']==0,'Unsupported AP operation')
                    ops.append({'record':mid,'offset':p['offset'],'property':p['property'],'type':p['type'],'function':p['function'],
                                'value1':f32(mb,p['offset']+12) if p['type']==1 else p['value1'],'value2Raw':p['value2'],'curve':p['curve']})
                for c in children:walk(c)
                active.remove(mid);seen.add(mid)
            for mid in roots:walk(mid)
            keyword_names={ix['kywd'][k]['editorId'] for k in keywords if k in ix['kywd']}
            need({'WeaponTypePistol','WeaponTypeBallistic','WeaponTypeRanged'}<=keyword_names,'Default role not established')
            curve=ix['curv'][fid(field(r,'CVT0',4))];path=path_key(field(curve,'JASF').rstrip(b'\0').decode('ascii'))
            points,sha=tables[path];damage=exact_point(points,level);need(damage is not None and damage>0,'Missing exact damage point')
            ap=[p for p in ops if p['property']==79];need(len(ap)<=1,'Ambiguous AP stacking')
            # No extrapolation of the raw 10-second pipe animation or bolt/sequential reloads.
            timing=(form=='00004822' and f32(b,4)==1 and f32(b,8)==1 and not flags&0x400000 and 'AnimsSequentialReload' not in keyword_names)
            # Candidate attach eligibility only; does not claim full crafting/drop legality.
            compatible=target in keywords and attach in ids(r,'APPR')
            results.append({'status':'reference-only','equipmentId':canonical,'weapon':form,'editorId':editor,'level':level,'eligibleLevels':level_values,
                'recordHashes':{x['formId']:x['payloadSha256'] for x in (r,curve,*[ix['omod'][m] for m in sorted(seen)])},
                'defaultMods':roots,'checkedModIds':sorted(seen),'operations':ops,'curve':curve['formId'],'curvePath':path,'curveSha256':sha,
                'damageCurvePoint':damage,'capacity':cap,'ammoPerShot':ammo,'projectiles':rg[52],'nativeAPCost':f32(b,126),
                'apModifier':ap[0]['value1'] if ap else 0,'apModifierEvidence':ap[0] if ap else None,
                'nativeSpeed':f32(b,4),'nativeReloadSpeed':f32(b,8),'nativeAttackDelaySeconds':f32(b,36),'nativeReloadAnimationSeconds':f32(rg,20),
                'timingModel':'magazine' if timing else None,'boltActionFlag':bool(flags&0x400000),'sequentialReloadKeyword':'AnimsSequentialReload' in keyword_names,
                'quadAttachEvidence':{'weaponTargetKeyword':target,'attachPoint':attach,'matches':compatible,'effectRecord':quad['formId'],'capacityBonus':bonus},
                'productionEligible':False,'grade':None})
        except (ValueError,KeyError,IndexError,struct.error) as error:
            results.append({'status':'blocked','equipmentId':canonical,'weapon':form,'editorId':editor,'reason':str(error),'productionEligible':False,'grade':None})
    return results
