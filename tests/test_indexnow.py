import importlib.util,json,tempfile,unittest
from pathlib import Path
from urllib.error import HTTPError
spec=importlib.util.spec_from_file_location("indexnow",Path(__file__).resolve().parents[1]/"scripts/indexnow.py")
ix=importlib.util.module_from_spec(spec);spec.loader.exec_module(ix)

def xml(urls):
    return ('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(f'<url><loc>{u}</loc></url>' for u in urls)+'</urlset>').encode()

def site(root, entries):
    root.mkdir()
    (root/'sitemap.xml').write_bytes(xml([ix.BASE+p for p in entries]))
    for path,body in entries.items():
        page=root/path.lstrip('/')/'index.html';page.parent.mkdir(parents=True,exist_ok=True)
        page.write_text(f'<title>Test</title><main>{body}</main>',encoding='utf-8')
    return root

class IndexNowTests(unittest.TestCase):
    def test_diff_includes_changed_added_and_removed_only(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            prev=site(root/'a',{'/':'unchanged','/old/':'old','/changed/':'before'})
            now=site(root/'b',{'/':'unchanged','/new/':'new','/changed/':'after'})
            plan=ix.plan(now,prev)
            self.assertEqual(plan['changed'],[ix.BASE+p for p in ['/changed/','/new/','/old/']])
            self.assertEqual(ix.plan(now,now)['changed'],[])
            self.assertEqual(ix.plan(now,None,True)['changed'],[ix.BASE+p for p in ['/','/changed/','/new/']])
            self.assertEqual(ix.plan(now,None)['changed'],[])
    def test_only_own_canonical_urls(self):
        for bad in ['https://other.example/','http://gameshelf.top/','https://gameshelf.top/?q=x','https://gameshelf.top/../','https://gameshelf.top/abc/#top','https://gameshelf.top/%2e%2e/']:
            with self.assertRaises(ValueError): ix.canonical(bad)
    def test_write_key_without_secrets_in_source(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp);ix.write_key(p,'samplekey123');self.assertEqual((p/'samplekey123.txt').read_text(),'samplekey123')
            with self.assertRaises(ValueError):ix.write_key(p,'../oops')
    def test_submit_requires_live_proof_and_current_sitemap(self):
        key='samplekey123';urls=[ix.BASE+'/demo/'];d={'host':ix.HOST,'current':urls,'changed':urls}
        calls=[]
        def get(url,maximum):return key.encode() if url.endswith('.txt') else xml(urls)
        def post(payload):calls.append(payload);return 200
        self.assertEqual(ix.submit(d,key,get,post,lambda _:None),[(200,1)])
        self.assertEqual(calls[0]['urlList'],urls)
        for failed in [lambda u,m:b'wrong', lambda u,m:key.encode() if u.endswith('.txt') else xml([ix.BASE+'/old/'])]:
            calls.clear()
            with self.assertRaises(RuntimeError):ix.submit(d,key,failed,post,lambda _:None)
            self.assertEqual(calls,[])
        with self.assertRaises(RuntimeError):ix.submit(d,key,get,lambda _:429,lambda _:None)
        self.assertEqual(ix.submit(d,key,get,lambda _:202,lambda _:None),[(202,1)])
        self.assertEqual(ix.submit(dict(d,changed=[]),key,get,post,lambda _:None),[])

if __name__=='__main__':unittest.main()
