import tempfile
import subprocess
import sys
import json
import unittest
from unittest.mock import patch
from pathlib import Path
import struct
import zlib
import acquire as a


def field(tag,value): return struct.pack('<4sH',tag,len(value))+value

def rec(tag,form,payload,flags=0): return struct.pack('<4sIII8s',tag,len(payload),flags,form,b'\0'*8)+payload

def group(payload): return struct.pack('<4sI16s',b'GRUP',24+len(payload),b'\0'*16)+payload

class Acquisition(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.addCleanup(self.tmp.cleanup); self.path=Path(self.tmp.name)/'SeventySix.esm'
    def make(self,body): self.path.write_bytes(rec(b'TES4',0,b'')+body)
    def test_nested_compressed_and_extended(self):
        raw=field(b'EDID',b'Synthetic\0')+field(b'XXXX',struct.pack('<I',3))+struct.pack('<4sH',b'DATA',0)+b'abc'
        self.make(group(group(rec(b'WEAP',1,struct.pack('<I',len(raw))+zlib.compress(raw),0x40000))))
        r,c=a.scan(self.path); self.assertEqual(r[0]['editorId'],'Synthetic'); self.assertEqual(r[0]['fields'][1]['hex'],'616263'); self.assertEqual(c['WEAP'],1)
    def test_filter(self):
        self.make(rec(b'WEAP',1,b'')+rec(b'OMOD',2,b'')); r,c=a.scan(self.path,{'WEAP'}); self.assertEqual(len(r),1); self.assertEqual(c['OMOD'],1)
    def test_scan_limit_counts_only_selected(self):
        self.make(group(rec(b'NPC_',2,b'')*10+rec(b'WEAP',1,b'')))
        with patch.object(a,'MAX_RECORDS',1):
            r,c=a.scan(self.path,{'WEAP'})
        self.assertEqual(len(r),1); self.assertEqual(c['NPC_'],10)
    def test_selected_record_limit_retained(self):
        self.make(rec(b'WEAP',1,b'')+rec(b'WEAP',2,b''))
        with patch.object(a,'MAX_RECORDS',1):
            with self.assertRaisesRegex(ValueError,'Selected record count limit'):
                a.scan(self.path,{'WEAP'})
    def test_duplicate(self):
        self.make(rec(b'WEAP',1,b'')+rec(b'OMOD',1,b'')); self.assertRaises(ValueError,a.scan,self.path)
    def test_truncated(self):
        self.make(rec(b'WEAP',1,b'')[:-1]); self.assertRaises(ValueError,a.scan,self.path)
    def test_bad_compression(self):
        self.make(rec(b'WEAP',1,struct.pack('<I',1)+zlib.compress(b'abc'),0x40000)); self.assertRaises(ValueError,a.scan,self.path)
    def test_bad_field(self):
        self.make(rec(b'WEAP',1,b'x')); self.assertRaises(ValueError,a.scan,self.path)
    def test_diff_and_no_overwrite(self):
        self.make(rec(b'WEAP',1,field(b'EDID',b'A'))); r,c=a.scan(self.path); old=a.envelope(r,{'kind':'test'},'1.2.3.4',a.file_hash(self.path),c)
        self.make(rec(b'WEAP',1,field(b'EDID',b'B'))+rec(b'WEAP',2,b'')); r,c=a.scan(self.path); new=a.envelope(r,{'kind':'test'},'1.2.3.5',a.file_hash(self.path),c)
        d=a.compare(old,new); self.assertEqual(d['changed'],[['WEAP','00000001']]); self.assertEqual(d['added'],[['WEAP','00000002']]); self.assertRaises(FileExistsError,a.write_new,self.path,new)
    def test_csv_and_mapping(self):
        self.path.write_text('ID,EDID,NAME,DAMAGE\n0x00000001,Test,Synthetic,99\n'); r=a.import_csv(self.path,'WEAP','ID','EDID','NAME'); self.assertEqual(r[0]['observedColumns']['DAMAGE'],'99'); result=a.map_candidates({'records':r},[{'category':'weapon','id':'weapon:test','name':'Synthetic'}]); self.assertEqual(result['matches'][0]['status'],'pending'); self.assertFalse(result['productionEligible'])
    def test_csv_duplicate(self):
        self.path.write_text('ID,EDID,NAME\n00000001,A,A\n00000001,B,B\n'); self.assertRaises(ValueError,a.import_csv,self.path,'WEAP','ID','EDID','NAME')
    def test_snapshot_gate(self):
        a.write_new(self.path,{'schemaVersion':1,'productionEligible':True}); self.assertRaises(ValueError,a.load,self.path)
    def test_snapshot_roundtrip(self):
        self.make(rec(b'WEAP',1,field(b'EDID',b'A'))); r,c=a.scan(self.path); obj=a.envelope(r,{'kind':'test'},'1.2.3.4',a.file_hash(self.path),c); out=self.path.with_suffix('.json'); a.write_new(out,obj); self.assertEqual(a.load(out),obj)

    def test_checksum_tamper(self):
        self.make(rec(b'WEAP',1,b'')); r,c=a.scan(self.path); obj=a.envelope(r,{'kind':'test'},'1.2.3.4',a.file_hash(self.path),c); obj['records'][0]['editorId']='tampered'; out=self.path.with_suffix('.json'); a.write_new(out,obj); self.assertRaises(ValueError,a.load,out)
    def test_cli_extract_summary(self):
        self.make(rec(b'WEAP',1,field(b'EDID',b'Test'))); out=self.path.with_suffix('.json'); summary=self.path.with_name('summary.json'); script=Path(a.__file__)
        subprocess.run([sys.executable,str(script),'extract','--esm',str(self.path),'--version','1.2.3.4','--types','WEAP','--output',str(out)],check=True,capture_output=True)
        subprocess.run([sys.executable,str(script),'summary',str(out),'--output',str(summary)],check=True,capture_output=True)
        result=json.loads(summary.read_text()); self.assertEqual(result['selectedRecordCounts'],{'WEAP':1}); self.assertNotIn('records',result); self.assertFalse(result['productionEligible'])
    def test_targeted_exact_types_and_missing(self):
        self.make(rec(b'GLOB',1,field(b'FLTV',struct.pack('<f',.4)))+rec(b'SPEL',2,b'')+rec(b'GLOB',3,b''))
        out=self.path.with_suffix('.json')
        cmd=[sys.executable,str(Path(a.__file__)),'extract-targeted','--esm',str(self.path),'--version','1.2.3.4','--records','GLOB:00000001','SPEL:00000003','--output',str(out)]
        subprocess.run(cmd,check=True,capture_output=True)
        result=a.load(out)
        self.assertEqual([r['formId'] for r in result['records']],['00000001'])
        self.assertEqual(result['source']['missing'],['SPEL:00000003'])
        self.assertFalse(result['productionEligible'])
    def test_targeted_expected_hash_and_duplicate_reject(self):
        self.make(rec(b'GLOB',1,b'')); out=self.path.with_suffix('.json')
        cmd=[sys.executable,str(Path(a.__file__)),'extract-targeted','--esm',str(self.path),'--version','1.2.3.4','--output',str(out),'--records','GLOB:00000001']
        for extra in [['--expected-sha256','0'*64],['GLOB:00000001'],['NOPE:00000001']]:
            self.assertNotEqual(subprocess.run(cmd+extra,capture_output=True).returncode,0)
            self.assertFalse(out.exists())
    def test_different_selection_not_diffable(self):
        self.assertRaises(ValueError,a.compare,{'source':{'types':['WEAP']}},{'source':{'types':['OMOD']}})

if __name__=='__main__': unittest.main()
