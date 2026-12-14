import struct
import unittest
from reference_effects import condition, curve, perk_entries, enchantment, decode_effect
from test_reference_base import entry

class NativeEffectDecoder(unittest.TestCase):
    def test_literal_and_global_conditions_are_distinct(self):
        b=struct.pack('<B3xfH2xIIIIi',96,.6,430,0,0,0,0,-1)
        c=condition(b)
        self.assertEqual(c['type'],96);self.assertAlmostEqual(c['comparison'],.6);self.assertIsNone(c['comparisonGlobal'])
        g=condition(struct.pack('<B3xIH2xIIIIi',164,0x006BE8E3,430,0,0,0,0,-1))
        self.assertIsNone(g['comparison']);self.assertEqual(g['comparisonGlobal'],'006BE8E3')
        with self.assertRaises(ValueError):condition(b[:-1])
    def test_effect_curve_rejects_ambiguous_and_missing_points(self):
        r={'fields':[entry('JASF',b'LegendaryMods/test.json\0')],'payloadSha256':'a'*64,'editorId':'test'}
        ix={'curv':{'00000001':r}};tables={'legendarymods/test.json':([{'x':0,'y':0},{'x':1,'y':10}],'b'*64)}
        self.assertEqual(curve(ix,tables,'00000001')['points'][1]['y'],10)
        tables['legendarymods/test.json'][0].append({'x':1,'y':20})
        with self.assertRaises(ValueError):curve(ix,tables,'00000001')
        with self.assertRaises(ValueError):curve(ix,{},'00000001')
    def test_perk_entry_point_and_literal_float(self):
        r={'formId':'00000001','editorId':'test','payloadSha256':'a'*64,'fields':[entry('DATA',b'\0\1\1'),entry('PRKE',b'\2\0'),entry('DATA',bytes([167,2,3,0])),entry('PRKC',b'\2'),entry('CTDA',struct.pack('<B3xfH2xIIIIi',96,.6,430,0,0,0,0,-1)),entry('EPFT',b'\1'),entry('EPFD',struct.pack('<f',.5)),entry('PRKF',b'')]}
        p=perk_entries(r)['entries'][0];self.assertEqual(p['entryPoint'],167);self.assertEqual(p['floatParameter'],.5);self.assertEqual(p['conditions'][0]['tab'],2)
        r['fields'].pop();self.assertRaises(ValueError,perk_entries,r)
    def test_mgef_exact_layout_and_perk_link(self):
        d=bytearray(160);struct.pack_into('<I',d,68,34);struct.pack_into('<I',d,72,9);struct.pack_into('<I',d,140,3)
        m={'formId':'00000002','editorId':'test_mgef','payloadSha256':'b'*64,'fields':[entry('DATA',d)]}
        e={'formId':'00000001','editorId':'test_ench','payloadSha256':'a'*64,'fields':[entry('EFID',struct.pack('<I',2)),entry('EFIT',struct.pack('<IfII',4,25,0,0)),entry('MAGF',bytes(4))]}
        ix={'ench':{'00000001':e},'mgef':{'00000002':m}};a=enchantment(ix,'00000001')['effects'][0]
        self.assertEqual(a['magnitude'],25);self.assertEqual(a['actorValueId'],'00000009');self.assertEqual(a['perkId'],'00000003')
        m['fields']=[entry('DATA',bytes(159))];self.assertRaises(ValueError,enchantment,ix,'00000001')
    def test_wrong_native_identity_does_not_resolve(self):
        row={'effectId':'effect:w:1:test','slot':1,'formId':'00000001','editorId':'expected','occurrences':1}
        with self.assertRaises(ValueError):decode_effect({'omod':{'00000001':{'editorId':'other','flags':16}}},{},row)

if __name__=='__main__':unittest.main()
