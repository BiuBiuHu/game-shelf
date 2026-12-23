"""Run with python3 tests/limits.py. Only local, generated fixture bytes."""
from pathlib import Path
import sys, tempfile, zipfile, unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[2]/'hosting'))
import hostctl


class Boundaries(unittest.TestCase):
    def test_html_size(self):
        with tempfile.TemporaryDirectory() as directory:
            p = Path(directory)/'fixture.html'
            with p.open('wb') as out:
                out.truncate(hostctl.MAX_FILE)
            self.assertEqual(len(hostctl.files_for(p)['index.html']), hostctl.MAX_FILE)
            with p.open('ab') as out:
                out.write(b'x')
            with self.assertRaises(ValueError):
                hostctl.files_for(p)

    def test_zip_size_and_entry_count(self):
        with tempfile.TemporaryDirectory() as directory:
            p = Path(directory)/'fixture.zip'
            for extra, count in [(0,500),(1,500),(0,501)]:
                with zipfile.ZipFile(p,'w',zipfile.ZIP_DEFLATED) as z:
                    z.writestr('index.html',bytes(hostctl.MAX_FILE))
                    z.writestr('a.txt',bytes(hostctl.MAX_FILE))
                    z.writestr('b.txt',bytes(hostctl.MAX_TOTAL-2*hostctl.MAX_FILE+extra))
                    for i in range(count-3):
                        z.writestr(str(i)+'.txt','')
                if extra or count>500:
                    with self.assertRaises(ValueError):
                        hostctl.files_for(p)
                else:
                    self.assertEqual(len(hostctl.files_for(p)),count)


if __name__=='__main__':
    unittest.main()
