import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import hostctl
from snapshot import export


class Snapshot(unittest.TestCase):
    def test_only_approved_bytes_and_rollback(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            source = root / 'test.html'
            versions = []
            for content in ['first', 'second']:
                source.write_text(content)
                version = hostctl.intake(root, 'demo', source, 'creator', 'private evidence')
                with self.assertRaises(ValueError):
                    export(root, 'demo', version, root / 'refused')
                self.assertFalse((root / 'refused').exists())
                hostctl.approve(root, 'demo', version, 'reviewed')
                versions.append(version)
            for i, version in enumerate([*versions, versions[0]]):
                out = root / str(i)
                headers = export(root, 'demo', version, out)
                self.assertIn("connect-src 'self'", headers['Content-Security-Policy'])
                self.assertEqual({f.name for f in out.iterdir()}, {'index.html', 'robots.txt'})
                self.assertEqual((out / 'index.html').read_text(), 'second' if i == 1 else 'first')
                with self.assertRaises(FileExistsError):
                    export(root, 'demo', version, out)
