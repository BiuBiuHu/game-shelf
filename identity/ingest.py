"""Private adapter for the approved single-package intake. No public assets."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'hosting'))
import hostctl

root, project, author, source, rights = json.load(sys.stdin)
if source:
    version = hostctl.intake(Path(root), project, source, author, rights)
else:
    version = sys.argv[1]
    _, record, _ = hostctl.verified(Path(root), project, version)
    if record['author'] != author or record['rights'] != rights:
        raise ValueError('ownership or license changed')
print(version)
