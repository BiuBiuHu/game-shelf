import hashlib, stat, sys, tempfile, unittest, zipfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import hostctl as h
class Intake(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.root=Path(self.tmp.name)
    def tearDown(self): self.tmp.cleanup()
    def zip(self,files):
        p=self.root/'game.zip'
        with zipfile.ZipFile(p,'w') as z:
            for k,v in files.items(): z.writestr(k,v)
        return p
    def submit(self,p): return h.intake(self.root,'demo',p,'Game Shelf','Original fixture; test-only')
    def test_html_and_rollback(self):
        p=self.root/'game.html'; p.write_text('one'); v1=self.submit(p)
        with self.assertRaises(ValueError): h.package(self.root,'demo',v1)
        h.approve(self.root,'demo',v1,'local check'); b=h.package(self.root,'demo',v1)
        with zipfile.ZipFile(b) as z:
            self.assertEqual(z.read('index.html'),b'one'); self.assertIn(b'noindex',z.read('_headers'))
            self.assertIn(b'frame-ancestors',z.read('_headers')); self.assertIn(b'Disallow: /',z.read('robots.txt'))
        h.record(self.root,'demo',v1,'test-receipt-1')
        p.write_text('two'); v2=self.submit(p); self.assertNotEqual(v1,v2); h.approve(self.root,'demo',v2,'local check'); h.package(self.root,'demo',v2); h.record(self.root,'demo',v2,'test-receipt-2')
        # roll back by re-deploying previously approved artifact; record only after receipt
        original=hashlib.sha256(b.read_bytes()).digest(); self.assertEqual(h.package(self.root,'demo',v1),b); self.assertEqual(hashlib.sha256(b.read_bytes()).digest(),original); h.record(self.root,'demo',v1,'test-rollback-receipt')
        self.assertIn(v1,(self.root/'releases/demo/current.json').read_text())
    def test_zip(self):
        v=self.submit(self.zip({'index.html':'hello','js/game.js':'go','img/asset.svg':'<svg/>'}))
        self.assertEqual(v,self.submit(self.root/'game.zip'))
        h.approve(self.root,'demo',v,'local check')
        self.assertTrue(h.package(self.root,'demo',v).exists())
    def test_reject_paths_and_code(self):
        for path in ['../escape.js','/abs.js','a/../../escape.js','a\\evil.js','a/.env','_worker.js','functions/x.js','robots.txt','game.php','_headers','a/../x.js','index.HTML']:
            with self.subTest(path=path):
                with self.assertRaises(ValueError): self.submit(self.zip({'index.html':'ok',path:'bad'}))
    def test_reject_no_index(self):
        with self.assertRaises(ValueError): self.submit(self.zip({'game.html':'ok'}))
    def test_reject_modified_draft(self):
        p=self.root/'game.html'; p.write_text('one'); v=self.submit(p); h.approve(self.root,'demo',v,'local check')
        (self.root/'drafts/demo'/v/'assets/index.html').write_text('changed')
        with self.assertRaises(ValueError): h.package(self.root,'demo',v)
    def test_game_identity(self):
        p=self.root/'game.html'; p.write_text('one')
        with self.assertRaises(ValueError): h.intake(self.root,'../production',p,'x','y')
    def test_zip_symlink_rejected(self):
        p=self.root/'game.zip'
        with zipfile.ZipFile(p,'w') as z:
            z.writestr('index.html','ok')
            i=zipfile.ZipInfo('link.js'); i.create_system=3; i.external_attr=(stat.S_IFLNK|0o777)<<16
            z.writestr(i,'../elsewhere')
        with self.assertRaises(ValueError): self.submit(p)
    def test_file_entry_limit(self):
        with self.assertRaises(ValueError): self.submit(self.zip({'index.html':'ok',**{f'{n}.txt':'x' for n in range(501)}}))
if __name__=='__main__': unittest.main()
