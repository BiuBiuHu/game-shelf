"""Targeted search summaries and informative screenshot alt text."""
import json
from copy import deepcopy
from html import escape
from pathlib import Path
from unittest import TestCase

from build import detail_cover, verify
from localization import LOCALES


class DetailSEOTest(TestCase):
    def setUp(self):
        self.game = json.loads(Path("games/hard-graft.json").read_text())

    def test_valid_localized_metadata_and_screenshot_alt(self):
        verify(self.game, "hard-graft")
        self.assertEqual(set(self.game["preview_alt"]), set(LOCALES))
        for lang in LOCALES:
            with self.subTest(lang=lang):
                self.assertIn('alt="' + escape(self.game["preview_alt"][lang], quote=True) + '"',
                              detail_cover(self.game, "", lang))
        self.assertLessEqual(len(self.game["search_description"]["en"]), 160)
        self.assertIn("untested", self.game["search_description"]["en"])

    def test_unconfigured_game_keeps_original_markup(self):
        game = deepcopy(self.game)
        game.pop("preview_alt")
        game.pop("search_description")
        verify(game, "hard-graft")
        self.assertIn('alt=""', detail_cover(game, "", "ja"))

    def test_reject_invalid_locale_or_length(self):
        for key, invalid in [("preview_alt", {"zz": "Unknown locale"}),
                             ("preview_alt", {"en": ""}),
                             ("search_description", {"en": "x" * 161})]:
            with self.subTest(key=key, invalid=invalid):
                game = deepcopy(self.game)
                game[key] = invalid
                with self.assertRaises(ValueError):
                    verify(game, "hard-graft")
