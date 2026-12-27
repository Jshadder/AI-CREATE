"""Pack the fonts used by the game. Requires fontTools, no network access.
Set DISPLAY_FONTS to a directory with these SIL OFL 1.1 originals:
- mashanzheng.ttf — MaShanZheng-Regular.ttf from google/fonts, ofl/mashanzheng
- cinzel.ttf — Cinzel[wght].ttf from google/fonts, ofl/cinzel
- wenkai.ttf — LXGWWenKai-Regular.ttf from lxgw/LxgwWenKai, fonts/TTF
CJK_FONT defaults to the Debian fonts-noto-cjk collection. Subsets of the
other families are retained when only the main family is being rebuilt.
"""
from pathlib import Path
import os
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
target = ROOT/'game/assets/font'
sources = Path(os.getenv('DISPLAY_FONTS','font-source'))
main = os.getenv('CJK_FONT','/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc')
text = '\n'.join(p.read_text(encoding='utf8') for p in (ROOT/'src').rglob('*.ts'))
extra = ''.join(chr(i) for i in range(32,127))+'áéëïÀÅáβΩ·「」『』《》—–…￥◇◆□○●△▽◆※↑↓←→×−＋＋‧／！？：《》•【】。；，◇格档地图全屏设置读取关闭音量光亮震动手柄返回键位移动操作冲刺倒计时颂歌拨弦回声命运旅程记录'
symbols = {ord(ch) for ch in text+extra if ord(ch)>=32}
han = {u for u in symbols if 0x4e00<=u<=0x9fff}

def pack(path, name, family, index=-1, weight=None, latin=False):
    if not Path(path).is_file() and name!='vesper':
        print('Retaining the supplied',name,'subset')
        return
    font = TTFont(path,fontNumber=index,recalcTimestamp=False)
    if weight is not None:
        instantiateVariableFont(font, {'wght':weight}, inplace=True, updateFontNames=False)
    opt = subset.Options()
    opt.layout_features = ['kern','ccmp','lnum','tnum']
    opt.hinting = False
    opt.desubroutinize = True
    opt.name_IDs = [0,1,2,3,4,5,6,13,14]
    opt.name_legacy = False
    opt.name_languages = [0x0409]
    opt.notdef_glyph = True
    opt.drop_tables += ['DSIG','VORG','vhea','vmtx','BASE']
    f = subset.Subsetter(opt)
    f.populate(unicodes={u for u in symbols if u<0x2e80} if latin else symbols)
    f.subset(font)
    for k,v in [(1,family),(2,'Regular'),(3,family+' web'),(4,family),(6,family.replace(' ',''))]:
        font['name'].setName(v,k,3,1,0x409)
    font.flavor = 'woff'
    destination = target/(name+'.woff')
    font.save(str(destination))
    check = TTFont(str(destination)).getBestCmap()
    missing = (set(map(ord,'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ')) if latin else han)-set(check)
    print(name,len(check),'glyphs | missing', ''.join(chr(z) for z in sorted(missing)) or 'none', '|',destination.stat().st_size,'bytes')
    if missing and name=='vesper':
        raise RuntimeError('Missing Chinese glyphs in body font')

pack(main,'vesper','Vesper Chinese',int(os.getenv('CJK_INDEX','2')))
pack(sources/'mashanzheng.ttf','tide','Vesper Tide')
pack(sources/'wenkai.ttf','diary','Vesper Journal')
pack(sources/'cinzel.ttf','roman','Vesper Antiqua',weight=650,latin=True)
