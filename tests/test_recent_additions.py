import json
from pathlib import Path
import re
import unittest

from discovery import ADDED, LABELS
from scripts.check_recent_additions import missing_dates


class RecentAdditions(unittest.TestCase):
    def test_date_gate_handles_missing_invalid_and_equal_minutes(self):
        dates = {"one": "2026-12-25T03:04", "two": "2026-12-25T03:04",
                 "bad": "2026-02-30T01:00", "day": "2026-12-25"}
        self.assertEqual(missing_dates({"one", "two", "bad", "day", "absent"}, dates),
                         ["absent", "bad", "day"])

    def test_homepage_recent_links_match_latest_three_registered_games(self):
        entries = [json.loads(p.read_text()) for p in Path("games").glob("*.json")]
        expected = [e["slug"] for e in sorted(
            (e for e in entries if e["slug"] in ADDED),
            key=lambda e: (ADDED[e["slug"]], e["title"]), reverse=True
        )[:3]]
        self.assertEqual(len(expected), 3)
        for lang, path in [("en", "_site/index.html"), ("zh-Hans", "_site/zh/index.html")]:
            with self.subTest(lang=lang):
                html = Path(path).read_text()
                section = re.search(r'<section class="topic-links" aria-label="'
                                    + re.escape(LABELS[lang][0]) + r'">(.*?)</section>', html, re.S)
                self.assertIsNotNone(section)
                self.assertEqual(re.findall(r'href="games/([^/]+)/"', section.group(1)), expected)


if __name__ == "__main__":
    unittest.main()
