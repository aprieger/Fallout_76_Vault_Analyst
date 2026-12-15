import json,struct,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from acquire import scan,envelope,canonical_hash,file_hash,load
from reference_legality import scan_recipes,created_output,selection,review,extract,MASTER,VERSION
from test_acquire import field,rec,group

class LegalityTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.path=Path(self.tmp.name)/'SeventySix.esm'
        self.a={'requestedCreatedObjects':['00000021','00000022'],'roots':[{'root':'00000021','looseMod':'00000022'},{'root':'00000023','looseMod':None}]}
    def make(self,body):self.path.write_bytes(rec(b'TES4',0,b'')+group(body))
    def cobj(self,id,output,extra=b''):
        return rec(b'COBJ',id,field(b'EDID',b'Synthetic\0')+field(b'CNAM',struct.pack('<I',output))+extra)
    def snapshot(self):
        self.make(self.cobj(1,0x21)+self.cobj(2,0x22,field(b'CTDA',b'\0'*32))+self.cobj(3,0x99))
        records,counts=scan_recipes(self.path,self.a['requestedCreatedObjects']);return envelope(records,selection(self.a),VERSION,MASTER,counts)
    def test_narrow_created_object_filter(self):
        self.make(self.cobj(1,0x99)*10+self.cobj(2,0x21)+rec(b'WEAP',3,field(b'CNAM',struct.pack('<I',0x21))))
        with patch('acquire.MAX_RECORDS',1):
            records,counts=scan_recipes(self.path,['00000021'])
        self.assertEqual([r['formId'] for r in records],['00000002']);self.assertEqual(counts['COBJ'],11)
    def test_direct_and_loose_link_separate(self):
        r=review(self.a,self.snapshot());self.assertEqual(r['recipeCount'],2);self.assertEqual(r['rootsWithRecipeLinks'],1);self.assertEqual(r['rootsWithoutRecipeLinks'],['00000023']);self.assertEqual([x['links'][0]['relationship'] for x in r['recipes']],['direct-omod','loose-mod']);self.assertEqual(len(r['recipes'][1]['conditions']),1);self.assertIsNone(r['recipes'][0]['craftingLegal']);self.assertIsNone(r['grade'])
    def test_wrong_patch_or_request_reject(self):
        for key,value in [('inputSha256','0'*64),('source',{}),('observedClientVersion','1.0.0.0')]:
            s=self.snapshot();s[key]=value
            with self.assertRaises(ValueError):review(self.a,s)
    def test_payload_tamper_reject(self):
        s=self.snapshot();s['records'][0]['fields'][0]['hex']='00'*10
        with self.assertRaises(ValueError):review(self.a,s)
    def test_unrequested_output_reject(self):
        s=self.snapshot();self.make(self.cobj(5,0x99));r,c=scan(self.path,{'COBJ'});s['records']=r
        with self.assertRaisesRegex(ValueError,'Unrequested'):review(self.a,s)
    def test_ambiguous_output_reject(self):
        self.make(self.cobj(1,0x21,field(b'CNAM',struct.pack('<I',0x22))))
        with self.assertRaisesRegex(ValueError,'Ambiguous'):scan_recipes(self.path,['00000021'])
    def test_wrong_master_does_not_write(self):
        self.make(self.cobj(1,0x21));out=self.path.with_suffix('.json')
        with self.assertRaisesRegex(ValueError,'Wrong pinned master'):extract(self.path,self.a,VERSION,out)
        self.assertFalse(out.exists())
    def test_valid_synthetic_extraction_and_nonoverwrite(self):
        self.make(self.cobj(1,0x21)+self.cobj(2,0x99));out=self.path.with_suffix('.json')
        with patch('reference_legality.MASTER',file_hash(self.path)):
            extract(self.path,self.a,VERSION,out);s=load(out);self.assertEqual(len(s['records']),1);self.assertEqual(review(self.a,s)['recipeCount'],1)
            with self.assertRaises(FileExistsError):extract(self.path,self.a,VERSION,out)

if __name__=='__main__':unittest.main()
