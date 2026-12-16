"""Narrow direct-health DPS scope for Crippling's shared Medic perk.
No health/limb feedback, target geometry, or damage-stage approval is claimed.
"""
from reference_10mm import field,mod_data,need
from reference_base import id_array,templates,trace_template

MEDIC='001F109B'
WEAPONS={'weapon:railway-rifle','weapon:tesla-rifle','weapon:auto-grenade-launcher'}

def evaluate(ix,ballistic,specialized,weapons=WEAPONS):
    effect=specialized['effects']['crippling']
    need(ix['kywd'][MEDIC]['editorId']=='HasLegendary_Weapon_HealAllies','Unexpected common perk keyword')
    need(ix['kywd']['001E6D6C']['editorId']=='HasLegendary_Weapon_DamageLimb','Unexpected Crippling keyword')
    need(effect==ballistic['effects']['crippling'] and not effect['blockers'],'Inconsistent Crippling trace')
    p=effect['perks'];need(len(p)==1 and p[0]['formId']=='001E6849' and not p[0]['scripted'] and not p[0]['topConditions'],'Unexpected common perk')
    need(sorted(e['entryPoint'] for e in p[0]['entries'])==[35,115,130],'Unexpected common perk entries')
    for e in p[0]['entries']:
        need(e['function']==3 and e['floatParameter']==0 and len(e['conditions'])==2 and {c['function'] for c in e['conditions']}=={560,682} and all(c['parameter1']==MEDIC and c['type']==0 and c['comparison']==1 and c['runOn']==0 for c in e['conditions']),'Unexpected common perk gating')
    limb=[o for o in effect['operations'] if o['property']==94]
    need(len(limb)==1 and limb[0]['linkedFormId']=='001EF5D9' and limb[0]['curve']=='004E7248' and effect['curves'][0]['editorId']=='CT_Legendary_Weapon_DmgLimbs' and all(p['y']==50 for p in effect['curves'][0]['points']),'Unexpected limb curve')
    need(sorted(o['property'] for o in effect['operations'])==[29,31,31,65,94],'Unexpected Crippling operations')
    # All candidate/reference roots that can enter the present scoped calculators
    # and all fixed factory includes, including collection alternatives.
    rows=[]
    for r in ballistic['references']+specialized['references']:
        if r['equipmentId'] not in weapons:continue
        w=ix['weap'][r.get('weapon') or r['native']['weapon']];ds=[t for t in templates(w) if t['default']];need(len(ds)==1 and not ds[0]['properties'],'Ambiguous factory')
        base=trace_template(ds[0],ix);hashes=dict(base['recordHashes']) if 'recordHashes' in base else dict(base['hashes'])
        for choices in r['choices'].values():
            for c in choices:
                if c['blocker'] is None:hashes.update(c['recordHashes'])
        added=[]
        for mid in hashes:
            m=ix['omod'][mid]
            if field(m,'DATA')[10:14]!=b'WEAP':continue
            _,ops,_=mod_data(m)
            if any(o['property']==31 and o['value1']==int(MEDIC,16) for o in ops):added.append(mid)
        need(MEDIC not in id_array(w,'KWDA') and not added,'Medic keyword present in scoped configuration')
        need(effect['effectId'] in r['effects'],'Crippling not statically linked')
        rows.append({'equipmentId':r['equipmentId'],'weapon':w['formId'],'weaponHash':w['payloadSha256'],'checkedModRecordHashes':hashes,'medicKeywordPresent':False})
    need({r['equipmentId'] for r in rows}==weapons,'Missing Crippling reference scope')
    # Check all known effect operations, not just those in the original roll;
    # this yields an explicit compatible-with-scope allowlist, not gameplay legality.
    nonMedic=[]
    for e in specialized['effects'].values():
        if not e['blockers'] and not any(o['property']==31 and o['value1']==int(MEDIC,16) for o in e['operations']):nonMedic.append(e['effectId'])
    return {'schemaVersion':1,'productionEligible':False,'grade':None,'effectId':effect['effectId'],'effectRecordHashes':effect['recordHashes'],'commonPerkHash':p[0]['sha256'],'medicKeyword':MEDIC,'medicKeywordHash':ix['kywd'][MEDIC]['payloadSha256'],'limbKeyword':'001E6D6C','limbCurve':effect['curves'][0],'limbActorValue':'001EF5D9','limbActorValueRecordPresent':False,'references':rows,'allowedOtherEffectIds':sorted(nonMedic),'assumptions':['Direct target-health channel only; no limb-health feedback, no Tormentor, no crippled-limb-dependent damage, no healing allies, no player perks/buffs. Common perk entries require Medic keyword in both tested tabs, absent in the traced candidate population and retained effects.','The separate 50% limb curve is not applied to target HP; no claim that Crippling has zero utility or no effect in a different encounter. The AVIF record is not acquired; this is a scoped candidate interpretation.']}
