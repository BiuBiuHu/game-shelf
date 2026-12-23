"""Build a fresh, serving-only snapshot. Never expose the operator directory."""
import argparse
import json
from pathlib import Path

from hostctl import HEADERS, ROBOTS, verified


def export(root, game, version, directory):
    _, manifest, files = verified(root, game, version)
    if manifest.get("state") != "approved" or not manifest.get("review", "").strip():
        raise ValueError("review and approval required")
    if not manifest["author"].strip() or not manifest["rights"].strip():
        raise ValueError("missing rights")
    directory.mkdir(mode=0o700)
    for name, data in files.items():
        dest = directory / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(data)
    (directory / "robots.txt").write_text(ROBOTS)
    return dict(line.strip().split(": ", 1) for line in HEADERS.splitlines()[1:])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("game")
    parser.add_argument("version")
    parser.add_argument("directory", type=Path)
    args = parser.parse_args()
    print(json.dumps(export(**vars(args))))
