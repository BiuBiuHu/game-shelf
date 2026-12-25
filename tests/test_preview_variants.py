import json
import unittest
from pathlib import Path
from quick_art import ROOT, preview_variant, responsive_preview
from build import detail_cover, webp_size

class PreviewVariantsTest(unittest.TestCase):
    def test_all_suffix_variants_are_reachable(self):
        for kind in ("small", "detail"):
            for file in ROOT.glob(f"*-{kind}.webp"):
                slug = file.name.removesuffix(f"-{kind}.webp")
                with self.subTest(slug=slug, kind=kind):
                    selected = preview_variant(slug, kind)
                    self.assertIn(selected, (file, ROOT / kind / f"{slug}.webp"))
                    if kind == "small":
                        self.assertEqual(webp_size(selected)[0], 360)
                        self.assertIn(selected.relative_to(ROOT).as_posix(), responsive_preview(slug, "", "50vw"))
                    else:
                        entry = json.loads((ROOT.parent.parent / "games" / f"{slug}.json").read_text())
                        self.assertIn(selected.relative_to(ROOT).as_posix(), detail_cover(entry, ""))

    def test_existing_canonical_and_missing_variant(self):
        self.assertEqual(preview_variant("wickfall", "detail"), ROOT / "detail" / "wickfall.webp")
        self.assertIsNone(preview_variant("not-a-real-game-qx", "detail"))
        self.assertEqual(responsive_preview("not-a-real-game-qx", "", "50vw"), "")

if __name__ == "__main__":
    unittest.main()
