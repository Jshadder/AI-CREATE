"""Turn a tested self-contained game into a GitHub-sized folder.

Classic scripts work on disk, including where file: fetch is denied. Split
only the inert data after the title program. Keep each script stable when
another resource changes, rather than splitting the ZIP into numbered parts.
"""
import argparse
import base64
import hashlib
from pathlib import Path
import json
import re
import shutil

root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('dest', nargs='?', type=Path, default=root / 'dist' / 'play')
args = parser.parse_args()
out = args.dest.resolve()
if out.exists() and list(out.iterdir()):
    raise ValueError('Choose an empty output directory')
data = out / 'Data'
data.mkdir(parents=True, exist_ok=True)
single = root / 'dist' / 'Drowned-Vespers.html'
page = single.read_text(encoding='utf8')
if 'window.__res=JSON.parse' not in page or '.__dv=' in page or 'sourceMappingURL=data:' in page:
    raise ValueError('Expected production game')
assets = root / 'game' / 'assets'
source = set(p.relative_to(assets).as_posix() for p in assets.rglob('*')
             if p.is_file() and p.suffix != '.txt')
catalog = {}
def check(name, payload):
    if name in catalog or name not in source:
        raise ValueError(name)
    raw = base64.b64decode(payload.split(',')[-1], validate=True)
    if raw != (assets / name).read_bytes():
        raise ValueError('Rebuild first: ' + name)
    catalog[name] = len(raw)

for key, value in json.loads(page.split('id="folio" type="application/json">', 1)[1].split('</script>', 1)[0]).items():
    check(key, value)
program = '<script>{const x=document.currentScript.previousElementSibling;window.__res[x.id]=x.textContent;x.remove();dispatchEvent(new Event("vespers:cue"))}</script>'
pattern = re.compile(r'<script type="[\w/+-]+" id="([^"]+)">([^<]+)</script>' + re.escape(program))
def exchange(m):
    name, payload = m.groups()
    check(name, payload)
    fn = re.sub(r'[^a-zA-Z0-9]', '', name) + '.js'
    file = data / fn
    if file.exists():
        raise ValueError('Resource name collision: ' + name)
    body = 'window.__res[' + json.dumps(name) + ']=' + json.dumps(payload) + ';dispatchEvent(new Event("vespers:cue"));\n'
    file.write_text(body, encoding='utf8')
    return '<script src="Data/' + fn + '"></script>'

html = pattern.sub(exchange, page)
if set(catalog) != source:
    raise ValueError('Wrong resource count: ' + repr(source.symmetric_difference(catalog)))
(out / single.name).write_text(html, encoding='utf8')
for name in ('README.md', 'Play.py', 'docs/ROUTES.md', 'docs/ROOMS.md', 'docs/NEXT.md'):
    file = out / name
    file.parent.mkdir(exist_ok=True)
    shutil.copyfile(root/name, file)
shutil.copyfile(assets/'font/OFL.txt', out/'OFL.txt')
shutil.copyfile(root/'docs/START.txt', out/'开始游戏.txt')
shutil.copyfile(root/'docs/Guide.html', out/'Guide.html')
(out/'docs/media').mkdir(exist_ok=True)
for f in (root/'docs/media').glob('*.webp'):
    shutil.copyfile(f, out/'docs/media'/f.name)
files = sorted(f for f in out.rglob('*') if f.is_file())
with (out/'SHA256SUMS.txt').open('w', encoding='utf-8', newline='\n') as hashes:
    for f in files:
        hashes.write(hashlib.sha256(f.read_bytes()).hexdigest()+'  '+f.relative_to(out).as_posix()+'\n')
print('Verified',len(catalog),'assets. Files',len(files)+1,'max bytes',max(f.stat().st_size for f in files))
