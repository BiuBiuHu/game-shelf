"""Don't render English fallback descriptions on non-English game detail pages."""
import json
from pathlib import Path
from unittest import TestCase
from game_translations import DESCRIPTIONS
from localization import LOCALES


class LocalizedCatalogTest(TestCase):
    def test_all_catalog_games_have_descriptions_for_every_locale(self):
        for path in Path("games").glob("*.json"):
            game = json.loads(path.read_text())
            for lang in LOCALES:
                if lang == "en":
                    continue
                with self.subTest(game=game["slug"], locale=lang):
                    self.assertTrue(DESCRIPTIONS.get(game["slug"], {}).get(lang))
