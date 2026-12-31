"""Assemble two offline releases from the production build and check each archive."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import argparse
import shutil

root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser()
parser.add_argument('dest', nargs='?', type=Path, default=root/'dist'/'release')
args = parser.parse_args()
target = args.dest.resolve()
target.mkdir(parents=True, exist_ok=True)
game = root/'dist'/'Drowned-Vespers.html'
source = root/'game'/'index.html'
for item in (source, game):
    code = item.read_bytes()
    if b'.__dv=' in code or b'sourceMappingURL=data:' in code:
        raise SystemExit('Expected a production build. Run npm run verify.')
    if item == game:
        assert b'window.__res=' in code and code.count(b'type="audio/mpeg"') == len(list((root/'game/assets').rglob('*.mp3')))
        assert b'type="application/json"' in code
    else:
        assert b'window.__res=' not in code
del code

def digest(path):
    h = sha256()
    with open(path,'rb') as f:
        for part in iter(lambda:f.read(1048576),b''):
            h.update(part)
    return h.hexdigest()

def package(name, entries):
    out = target/name
    tmp = out.with_suffix('.partial')
    with ZipFile(tmp, 'w', compression=ZIP_DEFLATED, compresslevel=5) as z:
        for p,file in entries:
            if not file.is_file():
                raise RuntimeError(str(file))
            mode = ZIP_STORED if file.suffix in {'.webp','.mp3','.woff','.png'} else ZIP_DEFLATED
            z.write(file, 'Drowned-Vespers/'+p, compress_type=mode)
    with ZipFile(tmp) as z:
        assert z.testzip() is None
        assert len(z.namelist())==len(entries)
        assert len(set(z.namelist()))==len(entries)
        print(name, len(entries), 'files', tmp.stat().st_size, 'bytes')
    tmp.replace(out)
    return out

project=[]
for folder in ('src','tools','tests','game/assets','docs'):
    for file in sorted((root/folder).rglob('*')):
        if not file.is_file() or file.name.startswith('.') or '__pycache__' in file.parts:
            continue
        if file.suffix.lower() not in {'.md','.json','.py','.ts','.html','.cjs','.mjs','.route','.txt','.webp','.png','.jpg','.woff','.mp3','.wav','.h','.c','.wasm'}:
            raise RuntimeError('Unexpected file in project: '+str(file))
        project.append((file.relative_to(root).as_posix(),file))
for name in ['README.md','Play.py','game/index.html','.gitignore','package.json','package-lock.json','tsconfig.json']:
    project.append((name,root/name))
portable=[(game.name,game),('Play.py',root/'Play.py'),('开始游戏.txt',root/'docs'/'START.txt'),('README.md',root/'README.md'),('OFL.txt',root/'game/assets/font/OFL.txt')]
for file in sorted((root/'docs'/'media').glob('*.webp')):
    portable.append(('docs/media/'+file.name,file))
for guide in ('Guide.html',):
    if (root/'docs'/guide).exists():
        portable.append((guide,root/'docs'/guide))
for p in ['ROUTES.md','ROOMS.md','NEXT.md']:
    if (root/'docs'/p).exists():portable.append(('docs/'+p,root/'docs'/p))
for p in [game,root/'README.md',root/'docs'/'NEXT.md',root/'docs'/'ROUTES.md',root/'docs'/'ROOMS.md',root/'docs'/'Guide.html']:
    if p.exists() and p.resolve()!=target/p.name:
        shutil.copyfile(p,target/p.name)
package('Drowned-Vespers-Play.zip',portable)
package('Drowned-Vespers-Project.zip',project)
with open(target/'SHA256SUMS.txt','w',encoding='utf-8') as f:
    for p in sorted(target.iterdir()):
        if p.is_file() and p.name!= 'SHA256SUMS.txt' and p.suffix in {'.md','.html','.mp4','.zip'}:
            f.write(digest(p)+'  '+p.name+'\n')
print('Packed',target)

