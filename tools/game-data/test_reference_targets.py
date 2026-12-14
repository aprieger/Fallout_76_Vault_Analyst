import copy
import unittest
from reference_targets import validate_target, global_condition, EXPECTED, PIN, MASTER, VERSION

class TargetedEvidence(unittest.TestCase):
    def setUp(self):
        self.d={'snapshotSha256':PIN,'inputSha256':MASTER,'observedClientVersion':VERSION,
                'source':{'kind':'native-esm-targeted-v1','missing':[],'requested':EXPECTED,'types':['AMMO','GLOB','SPEL']},
                'records':[{'type':x.split(':')[0],'formId':x.split(':')[1]} for x in EXPECTED]}
    def test_batch_scope(self):
        self.assertEqual(len(validate_target(self.d)),10)
        for key in ('snapshotSha256','inputSha256','observedClientVersion'):
            d=copy.deepcopy(self.d);d[key]='wrong';self.assertRaises(ValueError,validate_target,d)
    def test_missing_duplicate_wrong_type(self):
        for change in ('missing','duplicate','type'):
            d=copy.deepcopy(self.d)
            if change=='missing':d['records'].pop()
            elif change=='duplicate':d['records'].append(d['records'][0])
            else:d['records'][0]['type']='WEAP'
            self.assertRaises(ValueError,validate_target,d)
    def test_global_value_not_literal_or_default_zero(self):
        c={'comparisonGlobal':'006BE8E3','comparison':None,'type':164}
        self.assertEqual(global_condition(c,{'006BE8E3':{'value':.4}})['resolvedGlobalValue'],.4)
        self.assertIsNone(global_condition(c,{})['resolvedGlobalValue'])
        self.assertIsNone(global_condition({'comparisonGlobal':None,'comparison':1}, {})['resolvedGlobalValue'])
        self.assertIsNone(c['comparison'])

class FollowupEvidence(unittest.TestCase):
    def test_followup_pin_and_scope(self):
        from reference_targets import validate_followup, FOLLOWUP_PIN, FOLLOWUP_EXPECTED
        d={'snapshotSha256':FOLLOWUP_PIN,'inputSha256':MASTER,'observedClientVersion':VERSION,
           'source':{'kind':'native-esm-targeted-v1','missing':[],'requested':FOLLOWUP_EXPECTED,'types':['GLOB','PROJ']},
           'records':[{'type':x.split(':')[0],'formId':x.split(':')[1]} for x in FOLLOWUP_EXPECTED]}
        self.assertEqual(len(validate_followup(d)),4)
        for key in ('snapshotSha256','inputSha256','observedClientVersion'):
            t=copy.deepcopy(d);t[key]='wrong';self.assertRaises(ValueError,validate_followup,t)
        t=copy.deepcopy(d);t['records'].pop();self.assertRaises(ValueError,validate_followup,t)
    def test_projectile_explosion_offset_and_flag(self):
        import struct
        from reference_targets import projectile_fields
        b=bytearray(93);struct.pack_into('<HH',b,0,10,1);struct.pack_into('<I',b,32,0xFD3AA)
        r={'type':'PROJ','formId':'000CABA4','editorId':'ProjectileMissile','payloadSha256':'0'*64,'fields':[{'tag':'DNAM','size':93,'hex':b.hex()}]}
        self.assertEqual(projectile_fields(r)['explosionFormId'],'000FD3AA')
        b[0]=8;r['fields'][0]['hex']=b.hex();self.assertRaises(ValueError,projectile_fields,r)
        b[0]=10;struct.pack_into('<I',b,32,0);r['fields'][0]['hex']=b.hex();self.assertRaises(ValueError,projectile_fields,r)
        r['fields'][0]['size']=92;self.assertRaises(ValueError,projectile_fields,r)

class ExplosionEvidence(unittest.TestCase):
    def test_explosion_batch_pin(self):
        from reference_targets import validate_explosions, EXPLOSION_PIN, EXPLOSION_EXPECTED
        d={'snapshotSha256':EXPLOSION_PIN,'inputSha256':MASTER,'observedClientVersion':VERSION,
           'source':{'kind':'native-esm-targeted-v1','missing':[],'requested':EXPLOSION_EXPECTED,'types':['EXPL']},
           'records':[{'type':'EXPL','formId':x.split(':')[1]} for x in EXPLOSION_EXPECTED]}
        self.assertEqual(len(validate_explosions(d)),3)
        for key in ('snapshotSha256','inputSha256','observedClientVersion'):
            t=copy.deepcopy(d);t[key]='wrong';self.assertRaises(ValueError,validate_explosions,t)
        t=copy.deepcopy(d);t['records'].append(t['records'][0]);self.assertRaises(ValueError,validate_explosions,t)

    def test_explosion_fields_are_separate(self):
        import struct
        from reference_targets import explosion_fields
        b=bytearray(96);struct.pack_into('<I',b,24,0x80F231);struct.pack_into('<fff',b,32,1,75,125);struct.pack_into('<f',b,88,0.5)
        r={'type':'EXPL','formId':'00118615','editorId':'ExplosionBroadsiderBase','payloadSha256':'0'*64,'fields':[{'tag':'DATA','size':96,'hex':b.hex()}]}
        x=explosion_fields(r)
        self.assertEqual((x['curveId'],x['staticDamageField'],x['innerRadiusField'],x['outerRadiusField'],x['baseWeaponDamageMultiplierField']),('0080F231',1,75,125,0.5))
        self.assertNotIn('totalDamage',x)
        t=copy.deepcopy(r);t['fields'].append({'tag':'DAMA','size':0,'hex':''});self.assertRaises(ValueError,explosion_fields,t)
        struct.pack_into('<I',b,24,0);r['fields'][0]['hex']=b.hex();self.assertRaises(ValueError,explosion_fields,r)

    def test_named_override_does_not_inherit_family_curve(self):
        from reference_targets import launcher_payload
        b={'identityResolved':True,'trace':{'operations':[{'property':80,'type':4,'function':0,'possibleAlternative':False,'curve':'00000000','value1':0x6FEB0},{'property':94,'type':6,'value1':0x919EE2,'possibleAlternative':False}], 'collections':[], 'blockers':['legendary']},
           'raw':{'ammoFormId':'000CABA3','projectileOverrideId':'00000000','baseDamageField':5},'weapon':'0003F6F8','weaponSha256':'0'*64,'equipmentId':'weapon:bunker-buster','level':50,'ownedRecords':1,'templateScope':'named-native-template'}
        a={'formId':'000CABA3','weaponFormId':'0003F6F8','projectileFormId':'000CABA4','ammoDamageField':0}
        p={'000CABA4':{'explosionFormId':'000FD3AA'}}
        x=launcher_payload(b,a,p,{}, {},{})
        self.assertEqual(x['selectedProjectileCandidate'],'0006FEB0')
        self.assertEqual(x['nextTargets'],['AVIF:00919EE2','PROJ:0006FEB0'])
        self.assertIsNone(x['explosionCurve']);self.assertIsNone(x['grade'])
        b['trace']['operations'][0]['possibleAlternative']=True
        self.assertIsNone(launcher_payload(b,a,p,{}, {},{})['selectedProjectileCandidate'])

class NamedEvidence(unittest.TestCase):
    def test_named_pin_selection(self):
        from reference_targets import validate_named, NAMED_PIN, NAMED_EXPECTED
        d={'snapshotSha256':NAMED_PIN,'inputSha256':MASTER,'observedClientVersion':VERSION,
           'source':{'kind':'native-esm-targeted-v1','missing':[],'requested':NAMED_EXPECTED,'types':['AVIF','PROJ']},
           'records':[{'type':x.split(':')[0],'formId':x.split(':')[1]} for x in NAMED_EXPECTED]}
        self.assertEqual(len(validate_named(d)),3)
        for key in ('snapshotSha256','inputSha256','observedClientVersion'):
            t=copy.deepcopy(d);t[key]='wrong';self.assertRaises(ValueError,validate_named,t)
        t=copy.deepcopy(d);t['records'].append(t['records'][0]);self.assertRaises(ValueError,validate_named,t)

    def test_actor_value_metadata_not_combat_formula(self):
        import struct
        from reference_targets import actor_value_fields
        fields=[{'tag':tag,'size':4,'hex':struct.pack('<f',v).hex()} for tag,v in [('NAM0',0),('NAM5',0),('NAM6',90)]]
        fields.append({'tag':'AVFL','size':4,'hex':'00050401'})
        r={'type':'AVIF','formId':'00097341','editorId':'ArmorPenetration','payloadSha256':'0'*64,'fields':fields}
        x=actor_value_fields(r)
        self.assertEqual(x['maximumField'],90)
        self.assertNotIn('effectiveCap',x);self.assertNotIn('damageMultiplier',x)
        t=copy.deepcopy(r);t['editorId']='Wrong';self.assertRaises(ValueError,actor_value_fields,t)

    def test_seeking_projectile_resolves_own_curve_and_actor_links(self):
        import struct
        from unittest.mock import patch
        from reference_targets import projectile_fields, launcher_payload
        b=bytearray(93);struct.pack_into('<HH',b,0,0x200a,1);struct.pack_into('<I',b,32,0xFD3AA)
        r={'type':'PROJ','formId':'0006FEB0','editorId':'ProjectileMissileSeek','payloadSha256':'0'*64,'fields':[{'tag':'DNAM','size':93,'hex':b.hex()}]}
        seek=projectile_fields(r)
        base={'identityResolved':True,'trace':{'operations':[{'property':80,'type':4,'function':0,'possibleAlternative':False,'curve':'00000000','value1':0x6FEB0},{'property':94,'type':6,'function':2,'value1':0x919EE2,'value2Raw':1065353216,'possibleAlternative':False}], 'collections':[], 'blockers':['legendary']},'raw':{'ammoFormId':'000CABA3','projectileOverrideId':'00000000','baseDamageField':5},'weapon':'0003F6F8','weaponSha256':'0'*64,'equipmentId':'weapon:bunker-buster','level':50,'ownedRecords':1,'templateScope':'named-native-template'}
        a={'formId':'000CABA3','weaponFormId':'0003F6F8','projectileFormId':'000CABA4','ammoDamageField':0}
        p={'0006FEB0':seek};e={'000FD3AA':{'formId':'000FD3AA','curveId':'0080F238','spawnProjectileId':'00000000'}};av={'00919EE2':{'editorId':'ConvertExplosiveRadiusToDamage'}}
        with patch('reference_base.curve_point',return_value={'point':968}) as point:
            x=launcher_payload(base,a,p,e,{}, {},av)
            point.assert_called_once_with({}, {}, '0080F238',50)
        self.assertEqual(x['explosionCurve']['point'],968);self.assertEqual(x['nextTargets'],[])
        self.assertEqual(x['actorValueLinks'][0]['operandField'],1)
        self.assertIsNone(x['totalDamage']);self.assertIsNone(x['sustainedDps']);self.assertIsNone(x['grade'])
        self.assertEqual(launcher_payload(base,a,p,{}, {},{},av)['nextTargets'],['EXPL:000FD3AA'])
