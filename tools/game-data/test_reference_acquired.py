import copy,json,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
from reference_acquired_10mm import verify_manifest,dependencies,DEP_PIN,MASTER,VERSION
from acquire import file_hash

class AcquiredEvidenceTests(unittest.TestCase):
    def test_manifest_hash_rejection(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp);cache=root/'knowledge-cache';cache.mkdir();(root/'data').mkdir()
            f=cache/'evidence.json';f.write_bytes(b'fixed evidence')
            (root/'data/native-evidence-handoff-sha256.json').write_text(json.dumps({'knowledge-cache/evidence.json':file_hash(f)}))
            with patch('reference_acquired_10mm.ROOT',root):
                self.assertEqual(verify_manifest(cache),1)
                f.write_bytes(b'changed evidence')
                with self.assertRaises(ValueError):verify_manifest(cache)
    def test_dependency_wrong_snapshot_rejects(self):
        with self.assertRaises(ValueError):dependencies({'snapshotSha256':'wrong'})
    def test_dependency_missing_records_rejects(self):
        from reference_acquired_10mm import EXPECTED
        s={'snapshotSha256':DEP_PIN,'inputSha256':MASTER,'observedClientVersion':VERSION,'productionEligible':False,'source':{'kind':'native-esm-targeted-v1','missing':[],'requested':sorted(EXPECTED),'types':['AMMO','AVIF','PROJ']},'records':[]}
        with self.assertRaises(ValueError):dependencies(s)
