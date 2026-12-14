import struct
import unittest
from reference_base import templates, select_template, trace_template, curve_point, decode_base_reference


def entry(tag, data):
    return {'tag': tag, 'size': len(data), 'hex': data.hex()}


def template(roots, default=True, keywords=(), parent=-1, flags=(0,0,1)):
    b=struct.pack('<IIBxBx hBB', len(roots), 0, 0, 0, parent, int(default),len(keywords))
    b+=b''.join(struct.pack('<I',k) for k in keywords)+b'\0\0'
    return entry('OBTS', b+b''.join(struct.pack('<IBBB',m,*flags) for m in roots))


def omod(children=(), props=(), kind=b'WEAP'):
    b=struct.pack('<II2x4s2xIII',len(children),len(props),kind,10,0,0)
    b+=b''.join(struct.pack('<IBBB',c,0,0,1) for c in children)
    b+=b''.join(struct.pack('<B3xB3xH2xffI',1,1,p,v,0,0) for p,v in props)
    return {'fields':[entry('DATA',b)],'flags':0,'payloadSha256':'a'*64}


class GeneralizedReferenceDecoder(unittest.TestCase):
    def test_exact_default_template_and_optional_rejection(self):
        r={'fields':[template([1,2])]}; t=select_template(r,{'level':45},{})
        self.assertEqual([m['formId'] for m in t['includes']],['00000001','00000002'])
        with self.assertRaises(ValueError):select_template({'fields':[template([1],flags=(0,1,1))]},{'level':45},{})
        with self.assertRaises(ValueError):select_template({'fields':[template([1],parent=0)]},{'level':45},{})
        with self.assertRaises(ValueError):templates({'fields':[entry('OBTS',b'123')]})

    def test_named_template_requires_keyword_and_exact_mod(self):
        m=omod();m['editorId']='named';r={'fields':[template([2]),template([1],False,[3]),entry('APPR',struct.pack('<I',10))]}
        ix={'omod':{'00000001':m},'kywd':{'00000003':{'editorId':'namedKeyword'}}}
        row={'level':50,'namedMod':'00000001','namedEditorId':'named','templateKeyword':'namedKeyword'}
        self.assertFalse(select_template(r,row,ix)['default'])
        with self.assertRaises(ValueError):select_template(r,dict(row,templateKeyword='wrong'),ix)

    def test_collection_alternatives_are_not_all_installed(self):
        t=templates({'fields':[template([1])]})[0];ix={'omod':{'00000001':omod([2,3],kind=b'NONE'),'00000002':omod(props=[(79,.2)]),'00000003':omod()}}
        trace=trace_template(t,ix);self.assertEqual(len(trace['collections']),1);self.assertEqual(len(trace['operations']),1);self.assertTrue(trace['operations'][0]['possibleAlternative'])
        ix['omod']['00000003']=omod([1]);self.assertRaises(ValueError,trace_template,t,ix)

    def test_missing_native_records_abstain(self):
        r=decode_base_reference({'weap':{}},{},{'equipmentId':'weapon:test','formId':'00000001','editorId':'test','level':45,'count':1})
        self.assertFalse(r['identityResolved']);self.assertEqual(r['status'],'blocked');self.assertIsNone(r['grade']);self.assertFalse(r['productionEligible'])

    def test_curve_path_and_exact_level(self):
        # The path and curve points are synthetic decoder fixtures, not game stats.
        r={'fields':[entry('CRVE',b'player/test.json\0')],'payloadSha256':'a'*64}
        ix={'curv':{'00000001':r}}; tables={'player/test.json':([{'x':1,'y':10},{'x':45,'y':20}],'b'*64)}
        self.assertEqual(curve_point(ix,tables,'00000001',45)['point'],20)
        with self.assertRaises(ValueError):curve_point(ix,tables,'00000001',44)
        r['fields'].append(entry('JASF',b'player/other.json\0'));tables['player/other.json']=tables['player/test.json']
        with self.assertRaises(ValueError):curve_point(ix,tables,'00000001',45)
