import unittest
from reference_sustained import trace_choice
from test_reference_base import omod, entry

class SustainedChoiceTests(unittest.TestCase):
    def test_single_timing_operation_and_orthogonal_properties(self):
        r=omod([2],[(79,.1)]); c=omod(props=[(4,-.25),(90,.5)])
        result=trace_choice({'omod':{'00000001':r,'00000002':c}},'00000001','receiver',[])
        self.assertEqual(result['operations'],[{'record':'00000002','property':4,'parameter':-.25}])
        self.assertEqual(len(result['recordHashes']),2)
    def test_unresolved_property_and_cross_slot_stacking(self):
        for props in [[(106,.35)],[(76,.2)],[(4,-.25),(4,-.1)],[(4,-1)]]:
            with self.assertRaises(ValueError):trace_choice({'omod':{'00000001':omod(props=props)}},'00000001','receiver',[])
    def test_changed_children_conditional_metadata_and_cycles(self):
        with self.assertRaises(ValueError):trace_choice({'omod':{'00000001':omod()}},'00000001','receiver',['00000002'])
        r=omod();r['fields'].append(entry('FNAM',b'1234'))
        with self.assertRaises(ValueError):trace_choice({'omod':{'00000001':r}},'00000001','receiver',[])
        with self.assertRaises(ValueError):trace_choice({'omod':{'00000001':omod([1])}},'00000001','receiver',[])
