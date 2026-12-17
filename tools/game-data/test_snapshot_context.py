import tempfile, unittest
from pathlib import Path
from acquire import canonical_hash, file_hash
from snapshot_context import inspect_cache, MissingArtifacts, IntegrityError, read_json, json_bytes
from mi_test_fixture import fixture

class SnapshotTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.cache,self.mp,self.bp=fixture(Path(self.tmp.name))
    def build(self):return inspect_cache(self.cache,self.mp,self.bp,build=True)
    def repin(self,name,edit):
        p=self.cache/name;s=read_json(p);edit(s);s['snapshotSha256']=canonical_hash({k:v for k,v in s.items() if k!='snapshotSha256'});p.write_bytes(json_bytes(s));m=read_json(self.mp);m['knowledge-cache/'+name]=file_hash(p);self.mp.write_bytes(json_bytes(m))
    def test_valid_dedup_and_determinism(self):
        ctx=self.build();self.assertEqual(len(ctx.records),6);self.assertEqual(len(ctx.origins['AMMO','00000062']),2);self.assertEqual(ctx.snapshot_id,self.build().snapshot_id);self.assertEqual(ctx.audit['curvePoints'],2)
    def test_historical_summary_is_metadata(self):
        row=next(x for x in self.build().artifacts if x['name'].startswith('weap-summary-'));self.assertEqual(row['kind'],'metadata');self.assertEqual(row['status'],'valid')
    def test_missing_no_build(self):
        (self.cache/'targeted-a.json').unlink();self.assertFalse(inspect_cache(self.cache,self.mp,self.bp)['ready']);self.assertRaises(MissingArtifacts,self.build)
    def test_digest_tamper(self):
        (self.cache/'targeted-a.json').write_text('{}');self.assertRaises(IntegrityError,self.build)
    def test_mixed_master_even_rehashed(self):
        self.repin('targeted-a.json',lambda s:s.update(inputSha256='b'*64));self.assertRaises(IntegrityError,self.build)
    def test_conflicting_record(self):
        self.repin('targeted-b.json',lambda s:s['records'][0].update(editorId='Conflict'));self.assertRaises(IntegrityError,self.build)
    def test_bad_target_selection(self):
        self.repin('targeted-a.json',lambda s:s['source'].update(missing=['AMMO:00000062']));self.assertRaises(IntegrityError,self.build)
    def test_duplicate_json_manifest_key(self):
        self.mp.write_text('{"a":1,"a":2}');self.assertRaises(IntegrityError,self.build)

if __name__=='__main__':unittest.main()
