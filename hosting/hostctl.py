#!/usr/bin/env python3
"""Operator-only staging intake. No production deploy or credentials."""
import argparse, hashlib, json, os, re, stat, sys, tempfile, zipfile
from pathlib import Path, PurePosixPath

MAX_TOTAL=50*1024*1024
MAX_FILE=20*1024*1024
MAX_COUNT=500
GAME=re.compile(r'[a-z0-9][a-z0-9-]{0,39}')
HASH=re.compile(r'[0-9a-f]{64}')
PART=re.compile(r'[A-Za-z0-9._-]{1,120}')
EXT=set('.html .htm .css .js .mjs .json .png .jpg .jpeg .webp .avif .gif .ico .svg .mp3 .wav .ogg .opus .mp4 .webm .woff .woff2 .ttf .otf .wasm .glb .gltf .bin .ktx2 .txt .csv'.split())
RESERVED={'_headers','_redirects','_worker.js','functions','robots.txt','wrangler.toml','wrangler.json','wrangler.jsonc','node_modules'}
HEADERS="""/*
  X-Robots-Tag: noindex, nofollow, noarchive
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Content-Security-Policy: default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'
  Cache-Control: private, no-store
"""
ROBOTS="User-agent: *\nDisallow: /\n"

def fail(msg): raise ValueError(msg)
def safe_path(s):
    if not s or '\\' in s or s.startswith('/') or ':' in s or '\0' in s: fail(f'unsafe path: {s!r}')
    parts=s.split('/')
    if any(not PART.fullmatch(p) or p.startswith('.') or p.lower() in RESERVED for p in parts): fail(f'reserved/unsafe path: {s!r}')
    if PurePosixPath(s).suffix.lower() not in EXT: fail(f'unsupported static extension: {s}')
    return s
def files_for(source):
    source=Path(source)
    if not source.is_file() or source.is_symlink(): fail('regular input file required')
    if source.stat().st_size>MAX_TOTAL: fail('upload too large')
    if source.suffix.lower() in {'.html','.htm'}:
        if source.stat().st_size>MAX_FILE: fail('HTML too large')
        return {'index.html':source.read_bytes()}
    if source.suffix.lower()!='.zip': fail('HTML or ZIP required')
    result={}; seen=set(); total=0
    with zipfile.ZipFile(source) as z:
        if len(z.infolist())>MAX_COUNT: fail('too many zip entries')
        for item in z.infolist():
            mode=item.external_attr>>16
            if item.flag_bits & 1 or (stat.S_IFMT(mode) not in (0,stat.S_IFREG,stat.S_IFDIR)): fail('encrypted/special file')
            if item.is_dir():
                if any(p.startswith('.') or not PART.fullmatch(p) or p.lower() in RESERVED for p in item.filename.rstrip('/').split('/')): fail('invalid directory')
                continue
            name=safe_path(item.filename); folded=name.casefold()
            if folded in seen: fail('duplicate/case-colliding file')
            seen.add(folded)
            total+=item.file_size
            if item.file_size>MAX_FILE or total>MAX_TOTAL: fail('expanded package exceeds limits')
            with z.open(item) as f: data=f.read(item.file_size+1)
            if len(data)!=item.file_size: fail('archive length mismatch')
            result[name]=data
    if 'index.html' not in result: fail('index.html must be at ZIP root')
    for name in seen:
        if any('/'.join(name.split('/')[:i]) in seen for i in range(1,len(name.split('/')))): fail('file/directory collision')
    return result

def digest(files):
    h=hashlib.sha256()
    for name,data in sorted(files.items()):
        h.update(name.encode()); h.update(b'\0'); h.update(hashlib.sha256(data).digest())
    return h.hexdigest()
def validate_identity(game,version=None):
    if not GAME.fullmatch(game): fail('invalid game ID')
    if version is not None and not HASH.fullmatch(version): fail('invalid content hash')
def atom_json(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,temp=tempfile.mkstemp(dir=path.parent)
    try:
        with os.fdopen(fd,'w') as f: json.dump(data,f,ensure_ascii=False,indent=2)
        os.replace(temp,path)
    finally:
        if os.path.exists(temp): os.unlink(temp)
def intake(root,game,source,author,rights):
    validate_identity(game)
    if not author.strip() or not rights.strip(): fail('author and license/permission evidence required')
    files=files_for(source); version=digest(files)
    p=root/'drafts'/game/version
    if p.exists():
        old=json.loads((p/'manifest.json').read_text())
        if old['author']!=author or old['rights']!=rights: fail('same content with conflicting author/rights metadata')
        return version
    p.mkdir(parents=True)
    for name,data in files.items():
        item=p/'assets'/name; item.parent.mkdir(parents=True,exist_ok=True); item.write_bytes(data)
    atom_json(p/'manifest.json',{'environment':'staging','game':game,'version':version,'author':author,'rights':rights,'state':'draft','files':{name:{'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()} for name,data in files.items()}})
    return version
def verified(root,game,version):
    validate_identity(game,version); p=root/'drafts'/game/version
    m=json.loads((p/'manifest.json').read_text())
    if m['environment']!='staging' or m['game']!=game or m['version']!=version: fail('manifest identity mismatch')
    assets=p/'assets'
    files={}
    for f in assets.rglob('*'):
        if f.is_symlink(): fail('symlink in draft')
        if f.is_file():
            name=safe_path(f.relative_to(assets).as_posix()); files[name]=f.read_bytes()
    if digest(files)!=version or set(files)!=set(m['files']): fail('draft content changed')
    return p,m,files
def approve(root,game,version,review):
    if not review.strip(): fail('human review evidence required')
    p,m,_=verified(root,game,version); m['state']='approved'; m['review']=review; atom_json(p/'manifest.json',m)
def package(root,game,version):
    p,m,files=verified(root,game,version)
    if m['state']!='approved': fail('not approved')
    out=root/'bundles'/game/(version+'.zip'); out.parent.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED) as z:
        for name,data in sorted({**files,'_headers':HEADERS.encode(),'robots.txt':ROBOTS.encode()}.items()):
            info=zipfile.ZipInfo(name,date_time=(2026,12,22,0,0,0))
            info.compress_type=zipfile.ZIP_DEFLATED
            z.writestr(info,data)
    return out
def record(root,game,version,deployment):
    if not deployment.strip(): fail('staging deployment receipt required')
    p,m,_=verified(root,game,version)
    if m['state']!='approved': fail('not approved')
    if not (root/'bundles'/game/(version+'.zip')).is_file(): fail('missing staging artifact')
    history=root/'releases'/game/'history.json'
    rows=json.loads(history.read_text()) if history.exists() else []
    rows.append({'version':version,'deployment':deployment})
    atom_json(history,rows); atom_json(root/'releases'/game/'current.json',rows[-1])
def main():
    a=argparse.ArgumentParser(description=__doc__); a.add_argument('--root',type=Path,required=True); sub=a.add_subparsers(dest='cmd',required=True)
    i=sub.add_parser('intake'); i.add_argument('game'); i.add_argument('source'); i.add_argument('--author',required=True); i.add_argument('--rights',required=True)
    for name in ['approve','package','record']:
        x=sub.add_parser(name); x.add_argument('game'); x.add_argument('version')
        if name=='approve': x.add_argument('--review',required=True)
        if name=='record': x.add_argument('--deployment',required=True)
    v=a.parse_args()
    try:
        if v.cmd=='intake': print(intake(v.root,v.game,v.source,v.author,v.rights))
        elif v.cmd=='approve': approve(v.root,v.game,v.version,v.review)
        elif v.cmd=='package': print(package(v.root,v.game,v.version))
        else: record(v.root,v.game,v.version,v.deployment)
    except (ValueError,OSError,zipfile.BadZipFile,KeyError) as e: a.error(str(e))
if __name__=='__main__': main()
