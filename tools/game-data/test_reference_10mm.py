import struct
import unittest
from reference_10mm import field, mod_data, fid

def rec(data):
    return {'fields':[{'tag':'DATA','size':len(data),'hex':data.hex()}]}

class ReferenceDecoder(unittest.TestCase):
    def test_exact_field(self):
        self.assertEqual(field(rec(b'abc'),'DATA',3),b'abc')
        with self.assertRaises(ValueError):field(rec(b'abc'),'DATA',4)
        with self.assertRaises(ValueError):field(rec(b'abc'),'DNAM')
    def test_duplicate_field(self):
        r=rec(b'abcd')
        r['fields']*=2
        with self.assertRaises(ValueError):field(r,'DATA')
    def test_mod_property_layout(self):
        # Synthetic layout: one float property with one child; unrelated numbers.
        header=struct.pack('<II2x4s2xIII',1,1,b'WEAP',10,0,0)
        child=struct.pack('<IBBB',20,0,0,1)
        op=struct.pack('<B3xB3xH2xffI',1,1,12,2.5,0,0)
        children,props,attach=mod_data(rec(header+child+op))
        self.assertEqual(children,['00000014'])
        self.assertEqual(attach,'0000000A')
        self.assertEqual(props[0]['offset'],35)
        self.assertEqual(props[0]['property'],12)
        self.assertAlmostEqual(struct.unpack('<f',struct.pack('<I',props[0]['value1']))[0],2.5)
        with self.assertRaises(ValueError):mod_data(rec(header+child+op[:-1]))
        with self.assertRaises(ValueError):mod_data(rec(header+child+op+b'X'))
    def test_wrong_record_type(self):
        header=struct.pack('<II2x4s2xIII',0,0,b'ARMO',0,0,0)
        with self.assertRaises(ValueError):mod_data(rec(header))
    def test_damage_trace_nested_and_no_promotion(self):
        from reference_10mm import trace_pistol_damage_mods
        def make(id, name, children, properties):
            b=struct.pack('<II2x4s2xIII',len(children),len(properties),b'WEAP',10,0,0)
            b+=b''.join(struct.pack('<IBBB',int(c,16),0,0,1) for c in children)
            b+=b''.join(struct.pack('<B3xB3xH2xffI',1,1,p,v,0,0) for p,v in properties)
            return dict(rec(b),editorId=name,payloadSha256='synthetic')
        records={'00000001':make('1','mod_10mm_test',['00000002'],[]),
                 '00000002':make('2','parent',[],[(28,-.025),(31,0)])}
        trace=trace_pistol_damage_mods(records,set())
        self.assertEqual(trace['records'],2)
        self.assertEqual(len(trace['directRatioCandidates']),1)
        self.assertIsNone(trace['runtimeCause'])
        records['00000002']=make('2','parent',['00000001'],[])
        with self.assertRaises(ValueError):trace_pistol_damage_mods(records,set())
    def test_pistol_reference_missing_native_records_abstains(self):
        from reference_pistols import decode_pistol_references, PISTOLS
        refs=decode_pistol_references({'weap':{}},{},{'formId':'004F6AB1'},3,'005FF5F5','001E32C8')
        self.assertEqual(len(refs),len(PISTOLS))
        self.assertTrue(all(r['status']=='blocked' and r['grade'] is None and not r['productionEligible'] for r in refs))
