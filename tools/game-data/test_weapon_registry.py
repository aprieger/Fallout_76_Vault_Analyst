import unittest
import struct
from weapon_registry import discover,query,diff,read_population,trace_modifier
from tempfile import TemporaryDirectory
from pathlib import Path
from acquire import canonical_hash
import json

def f(tag,b):return {'tag':tag,'hex':b.hex(),'size':len(b)}
def ids(*values):return struct.pack('<'+'I'*len(values),*values)
def r(kind,mid,editor,fields):return {'type':kind,'formId':f'{mid:08X}','editorId':editor,'fields':fields,'flags':0,'payloadSha256':'a'*64}
def snap(kind,rows):
    d={'schemaVersion':1,'productionEligible':False,'source':{'kind':'native-esm-raw-v1','types':[kind]},'observedClientVersion':'1.2.3.4','inputSha256':'b'*64,'recordCounts':{kind:len(rows)},'records':rows}
    return {**d,'snapshotSha256':canonical_hash(d)}
def fixture():
    w=r('WEAP',1,'FutureWeapon',[f('KWDA',ids(10,11)),f('EILV',ids(1,50)),f('APPR',ids(20))]);w2=r('WEAP',2,'NPCWeapon',[])
    def mod(mid,slot,child,target):
        b=bytearray(28+4*len(child));b[10:14]=b'WEAP';struct.pack_into('<II',b,16,slot,len(child));b[24:24+4*len(child)]=ids(*child)
        return r('OMOD',mid,'UnknownMod',[f('DATA',b),f('MNAM',ids(*target))])
    return {'WEAP':snap('WEAP',[w,w2]),'OMOD':snap('OMOD',[mod(3,20,[21],[11]),mod(4,21,[],[]),mod(5,21,[],[99])]),'KYWD':snap('KYWD',[r('KYWD',10,'ObjectTypeWeapon',[]),r('KYWD',11,'FutureTarget',[])])}
class UniversalRegistryTests(unittest.TestCase):
    def test_discovery_and_unknown_weapon_lookup(self):
        reg=discover(fixture());self.assertEqual(reg['counts']['weaponRecords'],2);self.assertEqual(reg['counts']['recordsWithLevels'],1)
        q=query(reg,'00000001');self.assertEqual(q['weapon']['levels'],[1,50]);self.assertEqual([m['formId'] for m in q['candidates']],['00000003','00000004']);self.assertEqual(q['reachableSlotHeaders'],['00000014','00000015']);self.assertFalse(q['legalPopulationComplete']);self.assertIsNone(q['grade']);self.assertIsNone(q['weapon']['obtainable']);self.assertTrue(all(m['legal'] is None for m in q['candidates']))
        with self.assertRaises(ValueError):query(reg,'000000FF')
    def test_diff_invalidates_even_when_records_are_identical(self):
        a=discover(fixture());b=discover(fixture());self.assertFalse(diff(a,b)['invalidateReviewedResults']);b['masterSha256']='c'*64;self.assertTrue(diff(a,b)['invalidateReviewedResults']);b['weapons'].pop();self.assertEqual(diff(a,b)['weapons']['removed'],['00000002'])
    def test_future_snapshot_requires_matching_full_population(self):
        with TemporaryDirectory() as d:
            root=Path(d);data=fixture()
            def write():
                for k,s in data.items():
                    s['snapshotSha256']=canonical_hash({k:v for k,v in s.items() if k!='snapshotSha256'});(root/f'{k.lower()}-1.2.3.4.json').write_text(json.dumps(s))
            write();self.assertEqual(len(read_population(root,'1.2.3.4','b'*64)['WEAP']['records']),2)
            with self.assertRaises(ValueError):read_population(root,'1.2.3.4','c'*64)
            data['WEAP']['recordCounts']['WEAP']=3;write()
            with self.assertRaises(ValueError):read_population(root,'1.2.3.4','b'*64)
    def test_malformed_layouts_remain_discovery_blockers(self):
        s=fixture();s['WEAP']['records'][0]['fields'].append(f('EILV',ids(1)));s['OMOD']['records'][0]['fields']=[f('DATA',b'bad')]
        a=discover(s);self.assertIn('unresolved_levels',a['weapons'][0]['blockers']);self.assertEqual(a['counts']['unsupportedModifierHeaders'],1)
    def test_modifier_metadata_remains_unreviewed_even_when_keyword_resolves(self):
        s=fixture();ix={k.lower():{r['formId']:r for r in v['records']} for k,v in s.items()}
        ix['omod']['00000003']['fields'].append(f('FNAM',ids(11)))
        a=trace_modifier(ix,'00000003');self.assertEqual(a['records'][0]['fnamLinks'],[{'formId':'0000000B','keywordEditorId':'FutureTarget'}]);self.assertEqual(a['blockers'],['unreviewed_modifier_metadata:00000003']);self.assertIsNone(a['configurationLegal']);self.assertIsNone(a['grade'])
