import tempfile, unittest
from contextlib import closing
from pathlib import Path
from snapshot_context import inspect_cache, IntegrityError, json_bytes, canonical_hash, sha_bytes
from knowledge_index import write_index, readonly, get_identity, PILOT
from compile_pack import load_index_inputs, pack_contents, validate_pack, DATASET
from mi_test_fixture import fixture

class PackTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.root=Path(self.tmp.name)
    def test_index_decoder_input_roundtrip(self):
        cache,mp,bp=fixture(self.root);ctx=inspect_cache(cache,mp,bp,build=True);dest=self.root/'db';write_index(ctx,dest,pilots={},mod_decoder=lambda r:([],[],'0000000B'))
        with readonly(dest/'knowledge.sqlite') as db:
            sid,identity=get_identity(db);loaded,full=load_index_inputs(db,sid,identity);self.assertEqual(loaded,ctx.legacy_loaded());self.assertEqual(full,ctx.full)
    def test_index_record_tamper_rejected(self):
        import sqlite3
        cache,mp,bp=fixture(self.root);ctx=inspect_cache(cache,mp,bp,build=True);dest=self.root/'db';write_index(ctx,dest,pilots={},mod_decoder=lambda r:([],[],'0000000B'))
        with closing(sqlite3.connect(dest/'knowledge.sqlite')) as db, db:db.execute("UPDATE native_records SET editor_id='Tampered' WHERE record_type='WEAP'")
        with readonly(dest/'knowledge.sqlite') as db:
            sid,identity=get_identity(db);self.assertRaises(IntegrityError,load_index_inputs,db,sid,identity)
    def test_pack_determinism_and_tamper(self):
        # Format test only: fake graph values, not a native parity measurement.
        identity={'gameVersion':'9.9.9.9','masterSha256':'a'*64,'archiveSha256':'b'*64};sid=canonical_hash(identity);graphs={};checks=[]
        for eid,(f,edid,level) in sorted(PILOT.items()):
            g={'version':identity['gameVersion'],'masterSha256':identity['masterSha256'],'archiveSha256':identity['archiveSha256'],'productionEligible':False,'populationComplete':False,'reference':{'weapon':f,'editorId':edid,'level':level,'productionEligible':False,'grade':None},'roots':[]};graphs[eid]=g;checks.append({'identity':eid,'rootCount':0,'graphSha256':sha_bytes(json_bytes(g)),'fixtureParity':True,'productionEligible':False})
        m,data=pack_contents(sid,identity,graphs,checks,{});self.assertEqual((m,data),pack_contents(sid,identity,graphs,checks,{}));(self.root/'manifest.json').write_bytes(json_bytes(m));(self.root/DATASET).write_bytes(data);self.assertEqual(validate_pack(self.root,expected_graphs=graphs),m);(self.root/DATASET).write_bytes(data+b' ');self.assertRaises(IntegrityError,validate_pack,self.root,expected_graphs=graphs)

if __name__=='__main__':unittest.main()
