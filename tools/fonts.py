# 额外参数 sys.argv[3:] 可传入小程序 WXML / 页面 JS 等额外文件，确保子集覆盖分包页面用字
# 扫描游戏里实际用到的字，重新产生字型子集。用法: python fonts.py <专案> [输出资料夹]
# 先安装 fonttools 与 brotli，并把原始字型放进 tools/fontsrc/，档名 900H.ttf、600SB.ttf
# 来源：github.com/chiron-fonts/chiron-go-round-tc 的 STATIC_TTF/ChironGoRoundTC-900H.ttf 与 -600SB.ttf
import re, sys, glob, os, subprocess
root = sys.argv[1]; src = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fontsrc'); text = ''
for f in glob.glob(root + '/js/*.js') + (glob.glob(root + '/mp/*.js') + glob.glob(root + '/mp/*.txt') if os.path.isdir(root + '/mp') else []) + [root + '/index.html'] + [a for a in sys.argv[3:] if os.path.isfile(a)]:
    t = open(f, encoding='utf8').read(); t = re.sub(r'/\*.*?\*/', '', t, flags=re.S); t = re.sub(r'<!--.*?-->', '', t, flags=re.S); t = re.sub(r'(^|[\s;{}),])//[^\n]*', r'\1', t); text += t
chars = {c for c in text if ord(c) > 0x7e} | {chr(i) for i in range(0x20, 0x7f)} | set('，。！？：；「」、…×＋－·★☆')
from fontTools.ttLib import TTFont
for w, out in (('900H', 'game-900'), ('600SB', 'game-600')):
    cm = TTFont(f'{src}/{w}.ttf', lazy=True).getBestCmap(); miss = [c for c in chars if ord(c) not in cm]
    open(f'{src}/chars.txt', 'w', encoding='utf8').write(''.join(sorted(chars)))
    subprocess.run([sys.executable, '-m', 'fontTools.subset', f'{src}/{w}.ttf', f'--text-file={src}/chars.txt', '--flavor=woff2', '--layout-features=kern,palt,tnum', f'--output-file={sys.argv[2] if len(sys.argv) > 2 else root + "/fonts"}/{out}.woff2'], check=True)
    print(out, len(chars), '字；字型里没有：', ''.join(miss))
