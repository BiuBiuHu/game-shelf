"""Render a single site header for every generated route."""
from html import escape
from pathlib import Path
import re
from holiday_topics import seasonal_nav_link

REPOSITORY = "https://github.com/BiuBiuHu/game-shelf"
TEMPLATE = (Path(__file__).resolve().parent / "templates" / "site-header.html").read_text().strip()

def site_header(root, assets, mark_version, current="", current_role="page", *, lang="en", seasonal=False):
    current_attribute = f' aria-current="{current_role}"'
    values = dict(ROOT=escape(root), ASSETS=escape(assets), MARKVER=escape(mark_version),
                  REPOSITORY=REPOSITORY, CONTRIBUTE=REPOSITORY+"/issues/new?template=submit-game.yml",
                  NAVBROWSE=current_attribute if current=="browse" else "",
                  NAVMODELS=current_attribute if current=="models" else "",
                  NAVCHALLENGES=current_attribute if current=="challenges" else "",
                  NAVSEASONAL=seasonal_nav_link(root,lang,current=="seasonal") if seasonal else "")
    return re.sub(r"\{\{([A-Z]+)\}\}",lambda match: values[match[1]],TEMPLATE)
