"""Rebuild the bundled subset after changing in-game copy. Requires fontTools."""
from pathlib import Path
import sys, os, unicodedata
from fontTools.ttLib import TTFont
from fontTools import subset
ROOT = Path(__file__).resolve().parent.parent
# OFL 1.1, copyright retained in the derivative and in game/assets/font/OFL.txt
font_path=os.getenv('CJK_FONT','/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc')
text='\n'.join(p.read_text(encoding='utf8') for p in (ROOT/'src').rglob('*.ts'))
extra = ''.join(chr(i) for i in range(32,127))+'áéëïÀÅáβΩ·「」『』《》—–…￥◇◆□○●△▽◆※↑↓←→×−＋＋‧／！？：《》•【】。；，◇格档地图全屏设置读取关闭音量光亮震动手柄返回键位移动操作冲刺倒计时颂歌拨弦回声命运旅程记录'
symbols={ord(ch) for ch in text+extra if ord(ch)>=32}
font=TTFont(font_path,fontNumber=int(os.getenv('CJK_INDEX','2')))
opt=subset.Options()
opt.layout_features=['kern','ccmp']
opt.hinting=False
opt.desubroutinize=True
opt.name_IDs=[0,1,2,3,4,5,6,13,14]
opt.name_legacy=False
opt.name_languages=[0x0409]
opt.notdef_glyph=True
opt.drop_tables+=['DSIG','VORG','vhea','vmtx','BASE']
f=subset.Subsetter(opt)
f.populate(unicodes=symbols)
f.subset(font)
for k,v in [(1,'Vesper Chinese'),(2,'Regular'),(4,'Vesper Chinese'),(6,'VesperChinese')]:
    font['name'].setName(v,k,3,1,0x409)
font.flavor='woff'
target=ROOT/'game/assets/font/vesper.woff'
font.save(str(target))
check=TTFont(str(target)).getBestCmap()
print('Bundled',len(check),'glyphs | missing', ''.join(chr(z) for z in sorted(symbols-set(check))) or 'none', '|',target.stat().st_size,'bytes')

