"""Device badges and filters must not advertise an unverified device."""
import json
from pathlib import Path
import re
from unittest import TestCase

from build import verify


class DeviceVerificationTest(TestCase):
    def test_structured_evidence_matches_card_and_filter(self):
        for path in Path("games").glob("*.json"):
            game = json.loads(path.read_text())
            evidence = game.get("device_verification", {})
            for device, status in evidence.items():
                with self.subTest(game=game["slug"], device=device):
                    if status.endswith("_unverified"):
                        self.assertNotIn(device, game["devices"])
                    elif status in ("verified_browser", "verified_emulated", "verified_physical"):
                        self.assertIn(device, game["devices"])
                    for html_path in ("_site/index.html", "_site/zh/index.html"):
                        html = Path(html_path).read_text()
                        card = re.search(r'data-game-card="' + re.escape(game["slug"]) +
                                         r'"[^>]*data-devices="([^"]*)"', html)
                        self.assertIsNotNone(card, html_path)
                        self.assertEqual(set(card.group(1).split()), set(game["devices"]))

    def test_untested_touch_cannot_be_advertised(self):
        game = json.loads(Path("games/domino-sandbox.json").read_text())
        game["devices"] = ["pc", "mobile"]
        game["device_verification"] = {
            "pc": "verified_browser", "mobile": "creator_documented_unverified"
        }
        with self.assertRaisesRegex(ValueError, "Device tags must match verified devices"):
            verify(game, game["slug"])

