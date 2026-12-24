"""Require a real, minute-resolution BJT listing date for new game files."""
import argparse
from datetime import datetime
from pathlib import Path
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from discovery import ADDED  # noqa: E402


def missing_dates(slugs, dates):
    invalid = []
    for slug in sorted(slugs):
        value = dates.get(slug, "")
        try:
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}", value):
                raise ValueError("Expected YYYY-MM-DDTHH:MM")
            datetime.strptime(value, "%Y-%m-%dT%H:%M")
        except (ValueError, TypeError):
            invalid.append(slug)
    return invalid


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", required=True, help="Base Git commit for the PR")
    args = parser.parse_args()
    files = subprocess.check_output(
        ["git", "diff", "--name-only", "--diff-filter=A", "--no-renames",
         args.base, "HEAD", "--", "games/*.json"], cwd=ROOT, text=True
    ).splitlines()
    slugs = {Path(file).stem for file in files}
    invalid = missing_dates(slugs, ADDED)
    if invalid:
        parser.exit(1, "Missing or invalid discovery.ADDED date (BJT YYYY-MM-DDTHH:MM): "
                    + ", ".join(invalid) + "\n")
    print(f"Recent additions: {len(slugs)} new JSON files checked")


if __name__ == "__main__":
    main()
