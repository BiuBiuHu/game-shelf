#!/usr/bin/env python3
"""Game Shelf IndexNow delivery: production allowlist, meaningful URL changes,
and a verified live ownership file before any notification. No secret logging.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import time
from urllib.parse import urlsplit, unquote
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
import xml.etree.ElementTree as ET

HOST = "gameshelf.top"
BASE = "https://" + HOST
ENDPOINT = "https://api.indexnow.org/indexnow"
MAX_BATCH = 10_000
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}


def canonical(url: str) -> str:
    p = urlsplit(url)
    if (p.scheme != "https" or p.netloc != HOST or p.query or p.fragment
            or not p.path.startswith("/") or not p.path.endswith("/")
            or any(part in (".", "..") for part in unquote(p.path).split("/"))
            or "//" in unquote(p.path) or "\\" in unquote(p.path)):
        raise ValueError("Non-production or non-canonical URL in submission plan")
    return url


def sitemap_urls(xml: bytes) -> set[str]:
    root = ET.fromstring(xml)
    if root.tag != "{"+NS["s"]+"}urlset":
        raise ValueError("Expected a URL sitemap")
    return {canonical(n.text or "") for n in root.findall("s:url/s:loc", NS)}


def page_signature(site: Path, url: str) -> str:
    page = site / unquote(urlsplit(canonical(url)).path).lstrip("/") / "index.html"
    html = page.read_text(encoding="utf-8")
    # Ignore sitewide script/css fingerprints, beacon and footer. Compare
    # canonical body, meaningful content and titles/descriptions.
    title = re.search(r"<title>(.*?)</title>", html, re.S)
    desc = re.search(r'<meta name="description" content="([^"]*)"', html)
    main = re.search(r"<main(?:\s[^>]*)?>.*?</main>", html, re.S)
    if not title or not main:
        raise ValueError("Missing page title or main content")
    return hashlib.sha256(("\n".join((title.group(1), desc.group(1) if desc else "", main.group(0)))).encode()).hexdigest()


def plan(site: Path, previous: Path | None, full: bool = False) -> dict:
    current = sitemap_urls((site/"sitemap.xml").read_bytes())
    if full:
        changed = current
    elif previous is None:
        changed = set()
    else:
        old = sitemap_urls((previous/"sitemap.xml").read_bytes())
        changed = (current ^ old) | {url for url in current & old if page_signature(site,url)!=page_signature(previous,url)}
    return {"host":HOST, "current": sorted(current), "changed":sorted(changed), "full":full}


def get_key() -> str:
    value = os.environ.get("INDEXNOW_KEY", "")
    if value and not re.fullmatch(r"[A-Za-z0-9-]{8,128}", value):
        raise ValueError("Invalid IndexNow key format")
    return value


def write_key(site: Path, key: str):
    if not key:
        print("IndexNow key is not configured; key publication skipped")
        return
    if not re.fullmatch(r"[A-Za-z0-9-]{8,128}", key):
        raise ValueError("Invalid IndexNow key format")
    (site/(key+".txt")).write_text(key, encoding="utf-8")
    print("IndexNow ownership file prepared for production deployment")


def get_public(url: str, maximum: int) -> bytes:
    req = Request(url, headers={"User-Agent":"GameShelf-IndexNow/1.0"})
    with urlopen(req, timeout=15) as response:
        if response.status != 200 or response.geturl() != url:
            raise ValueError("Production verification URL redirected or failed")
        data = response.read(maximum+1)
        if len(data) > maximum:
            raise ValueError("Production verification response too large")
        return data


def post_batch(payload: dict) -> int:
    req = Request(ENDPOINT, data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
                  headers={"Content-Type":"application/json; charset=utf-8", "User-Agent":"GameShelf-IndexNow/1.0"}, method="POST")
    with urlopen(req, timeout=20) as r:
        if r.geturl()!=ENDPOINT:
            raise ValueError("Unexpected IndexNow endpoint redirect")
        return r.status


def submit(data: dict, key: str, get=get_public, post=post_batch, sleep=time.sleep) -> list[tuple[int,int]]:
    if data.get("host") != HOST:
        raise ValueError("Unapproved host")
    target = {canonical(u) for u in data["current"]}
    changed = sorted({canonical(u) for u in data["changed"]})
    if not key:
        print("IndexNow key is not configured; no URL notification sent")
        return []
    if not re.fullmatch(r"[A-Za-z0-9-]{8,128}", key):
        raise ValueError("Invalid IndexNow key format")
    if not changed:
        print("IndexNow: no changed canonical URLs to notify")
        return []
    location = BASE+"/"+key+".txt"
    for attempt in range(5):
        try:
            available = get(location, 512).decode("utf-8").strip() == key
            deployed = sitemap_urls(get(BASE+"/sitemap.xml", 6_000_000))
            if available and deployed == target:
                break
        except (HTTPError, URLError, ValueError, OSError, ET.ParseError, UnicodeError):
            pass
        if attempt==4:
            raise RuntimeError("Live ownership proof or sitemap did not match the deployed commit; no notification sent")
        sleep(8)
    receipts=[]
    for offset in range(0,len(changed),MAX_BATCH):
        items=changed[offset:offset+MAX_BATCH]
        try:
            code=post({"host":HOST,"key":key,"keyLocation":location,"urlList":items})
        except HTTPError as e:
            raise RuntimeError(f"IndexNow HTTP {e.code}; {len(items)} URLs not confirmed") from None
        except (URLError, OSError, ValueError):
            raise RuntimeError("IndexNow network/endpoint failure; no confirmed receipt") from None
        if code not in (200,202):
            raise RuntimeError(f"IndexNow HTTP {code}; request not accepted")
        receipts.append((code,len(items)))
        print(f"IndexNow HTTP {code}: {len(items)} canonical URLs accepted"+(" (ownership validation pending)" if code==202 else ""))
    return receipts


def main():
    parser=argparse.ArgumentParser()
    commands=parser.add_subparsers(dest="cmd", required=True)
    w=commands.add_parser("write-key");w.add_argument("--site",type=Path,required=True)
    p=commands.add_parser("plan");p.add_argument("--site",type=Path,required=True);p.add_argument("--previous",type=Path);p.add_argument("--full",action="store_true");p.add_argument("--output",type=Path,required=True)
    s=commands.add_parser("submit");s.add_argument("--plan",type=Path,required=True)
    args=parser.parse_args()
    try:
        if args.cmd=="write-key":write_key(args.site,get_key())
        elif args.cmd=="plan":
            d=plan(args.site,args.previous,args.full);args.output.write_text(json.dumps(d),encoding="utf-8")
            print(f'IndexNow planned {len(d["changed"])} changed URLs of {len(d["current"])} live canonical URLs')
        else:submit(json.loads(args.plan.read_text()),get_key())
    except (ValueError,RuntimeError,OSError,ET.ParseError) as exc:
        # Generic exception types/path errors can contain the key file path.
        if isinstance(exc,RuntimeError): print(str(exc))
        else: print("IndexNow validation or file error; credentials not printed")
        raise SystemExit(1) from None
if __name__=="__main__":main()
