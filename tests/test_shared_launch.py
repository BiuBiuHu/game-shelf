import json
from pathlib import Path
import unittest

from same_brief_rounds import ROUNDS, shared_launch_group, validate_launch_sources

class SharedLaunch(unittest.TestCase):
    def setUp(self):
        self.games = [json.loads(Path("games", f"penguin-post-opus{v}.json").read_text()) for v in ("56", "55")]
        self.round = next(r for r in ROUNDS if r["key"] == "penguin-post")

    def test_only_attested_variants_can_share_original_url(self):
        self.assertTrue(shared_launch_group(self.games))
        validate_launch_sources(self.games)
        self.assertFalse(shared_launch_group(self.games, []))
        for edit in ({"launch_variant": "Opus 5.6"}, {"launch_variant": ""},
                     {"models": ["claude-opus-5-6"]}, {"creator": "Other person"},
                     {"url": self.games[1]["url"].split("#")[0] + "#invented"},
                     {"evidence_url": "https://example.com"}):
            with self.subTest(edit=edit):
                bad = [self.games[0], {**self.games[1], **edit}]
                self.assertFalse(shared_launch_group(bad))
                with self.assertRaisesRegex(ValueError, "Duplicate game URL"):
                    validate_launch_sources(bad)
        self.assertFalse(shared_launch_group(self.games, [{**self.round, "shared_launch": False}]))

    def test_distinct_verified_report_cards_are_not_duplicate_games(self):
        for suffix in ("kimi", "hy41"):
            pair = [json.loads(Path("games", f"tokrace-{kind}-{suffix}.json").read_text())
                    for kind in ("cube", "ski", "roadster")]
            validate_launch_sources(pair)
            for edit in ({"url": pair[0]["url"]},
                         {"url": pair[1]["url"].split("#")[0] + "#invented"},
                         {"slug": "arbitrary-copy"}, {"preview_source": pair[0]["url"]},
                         {"evidence_url": "https://example.com"}, {"launch_variant": ""}):
                with self.subTest(suffix=suffix, edit=edit):
                    with self.assertRaisesRegex(ValueError, "Duplicate game URL"):
                        validate_launch_sources([pair[0], {**pair[1], **edit}, pair[2]])

    def test_compare_pages_link_real_shared_source_with_distinct_selectors(self):
        for prefix in ("", "zh/", "ja/"):
            with self.subTest(prefix=prefix):
                page = Path("_site", prefix, "penguin-post-model-comparison", "index.html").read_text()
                for game in self.games:
                    slug = game["slug"]
                    self.assertIn(f'games/{slug}/', page)
                    self.assertIn(f'previews/{slug}.webp', page)
                    self.assertIn(f'data-challenge-play="{slug}" href="{game["url"]}"', page)
                    self.assertIn(f'<bdi>{game["launch_variant"]}</bdi></a>', page)
                    detail = Path("_site", prefix, "games", slug, "index.html").read_text()
                    self.assertIn(f'data-original-play="{slug}" href="{game["url"]}"', detail)
                    self.assertIn(f'{game["launch_variant"]}</bdi></a>', detail)
                    self.assertIn('penguin-post-model-comparison/', detail)

if __name__ == "__main__":
    unittest.main()
