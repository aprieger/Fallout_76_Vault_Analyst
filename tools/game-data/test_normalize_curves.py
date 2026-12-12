import unittest, tempfile, zipfile, json
from pathlib import Path
from normalize_curves import path_key, read_curves, exact_point
class Curves(unittest.TestCase):
    def test_path(self):
        self.assertEqual(path_key(r'Misc\CurveTables\JSON\A.json'),'a.json')
        with self.assertRaises(ValueError): path_key('../a.json')
    def test_exact(self):
        p=[{'x':1,'y':2},{'x':3,'y':4}]
        self.assertEqual(exact_point(p,1),2)
        self.assertIsNone(exact_point(p,2))
        self.assertIsNone(exact_point(p+p,1))
    def test_archive(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'a.zip'
            with zipfile.ZipFile(p,'w') as z:
                z.writestr('misc/curvetables/json/a.json',json.dumps({'curve':[{'x':1,'y':2}]}))
                z.writestr('misc/b.json','[]')
            tables,other=read_curves(p)
            self.assertEqual(other,1); self.assertEqual(exact_point(tables['a.json'][0],1),2)
    def test_duplicate(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'a.zip'
            with zipfile.ZipFile(p,'w') as z:
                z.writestr('A.json','[]');z.writestr('a.json','[]')
            with self.assertRaises(ValueError):read_curves(p)
