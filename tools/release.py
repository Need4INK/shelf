#!/usr/bin/env python3
"""Makes release.json: every file the app needs offline, with its SHA-256 fingerprint.
Run before every commit:  python3 tools/release.py
Home and Add use it to install a new release whole (update.js); the service worker uses its list on first install (sw.js).
Every tracked file is included except the ones in SKIP (notes, tools, the service worker itself, iOS launch pictures)."""
import hashlib, json, os, re, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP = re.compile(r'^(CLAUDE\.md|sw\.js|release\.json|tools/.*|fonts/OFL\.txt|img/launch/.*|\..*)$')
# outside files the app needs offline (pinned versions only: they must never change)
EXTERNAL = ['https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js']   # barcode scanner (add.html ZX_URL)

def sha(path):
    with open(os.path.join(ROOT, path), 'rb') as f: return hashlib.sha256(f.read()).hexdigest()

tracked = subprocess.run(['git', 'ls-files'], cwd=ROOT, capture_output=True, text=True, check=True).stdout.split('\n')
here = [f for f in tracked if f and not SKIP.match(f) and os.path.isfile(os.path.join(ROOT, f))]
# new files not added to git yet are included too
untracked = subprocess.run(['git', 'ls-files', '--others', '--exclude-standard'], cwd=ROOT, capture_output=True, text=True).stdout.split('\n')
files = sorted(set(here) | {f for f in untracked if f and not SKIP.match(f)})
sums = {f: sha(f) for f in files}
sums['./'] = sums['index.html']   # the Home Screen opens ./ (same file as index.html)
versions = {}
for f in files:
    if f.endswith('.html'):
        m = re.search(r'name="app-version" content="([^"]+)"', open(os.path.join(ROOT, f), encoding='utf-8').read())
        if m: versions[f] = m.group(1)
release = hashlib.sha256(json.dumps([sums, EXTERNAL], sort_keys=True).encode()).hexdigest()[:12]
out = {'release': release, 'files': dict(sorted(sums.items())), 'versions': versions, 'external': EXTERNAL}
with open(os.path.join(ROOT, 'release.json'), 'w', encoding='utf-8') as f:
    json.dump(out, f, indent=1); f.write('\n')
print('release', release, '-', len(sums), 'files')
