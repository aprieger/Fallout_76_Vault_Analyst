import tempfile, unittest
from contextlib import closing
from pathlib import Path
from snapshot_context import inspect_cache, IntegrityError
from knowledge_index import write_index, readonly, reverse_dependencies, get_identity, staged_directory
from mi_test_fixture import fixture

class IndexTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.root=Path(self.tmp.name);cache,mp,bp=fixture(self.root);self.ctx=inspect_cache(cache,mp,bp,build=True);self.dest=self.root/'index'
    def build(self):return write_index(self.ctx,self.dest,pilots={'fake:weapon':('00000001','FakeWeapon',45)},mod_decoder=lambda r:([],[],'0000000B'))
    def test_index_and_reverse(self):
        out=self.build();self.assertEqual(out['summary']['records']['WEAP'],1);self.assertEqual(out['summary']['record_artifacts'],7)
        with readonly(self.dest/'knowledge.sqlite') as db:
            sid,_=get_identity(db);self.assertEqual(db.execute("SELECT status FROM native_links WHERE relation='ammo'").fetchone(),('not_extracted',));self.assertIn(['WEAP','00000001'],reverse_dependencies(db,sid,curve='fake.json')['affectedRecords']);self.assertIn(['WEAP','00000001'],reverse_dependencies(db,sid,record=('OMOD','00000002'))['affectedRecords']);self.assertEqual(db.execute('SELECT y FROM curve_points WHERE x=45').fetchone(),(30.0,));self.assertEqual(db.execute('SELECT legality FROM slot_options').fetchone(),('unknown',))
    def test_no_overwrite(self):
        self.build();p=self.dest/'knowledge.sqlite';before=p.read_bytes();self.assertRaises(IntegrityError,self.build);self.assertEqual(before,p.read_bytes())
    def test_failed_staging(self):
        with self.assertRaises(RuntimeError):
            with staged_directory(self.dest) as p:(p/'partial').write_text('x');raise RuntimeError('fail')
        self.assertFalse(self.dest.exists());self.assertFalse(self.dest.with_name('index.lock').exists())
    def test_reverse_cycle_bounded(self):
        self.build();import sqlite3
        with closing(sqlite3.connect(self.dest/'knowledge.sqlite')) as db, db:
            sid=self.ctx.snapshot_id;db.execute('INSERT INTO native_links VALUES (?,?,?,?,?,?,?,?)',(sid,'OMOD','00000002','fake','synthetic-cycle','OMOD','00000002','resolved'))
        with readonly(self.dest/'knowledge.sqlite') as db:
            out=reverse_dependencies(db,self.ctx.snapshot_id,record=('OMOD','00000002'),limit=1);self.assertTrue(out['truncated']);self.assertEqual(len(out['affectedRecords']),1)

if __name__=='__main__':unittest.main()
