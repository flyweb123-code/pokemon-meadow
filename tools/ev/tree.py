# 크리스마스 트리 소품 그림(PixelLab pick_1) → 게임 scArt 데이터 (px·pal + 전구 xb·별 xs·빛 칸 lw)
# 쓰는 법: python3 tools/ev/tree.py <picks.json> > tools/ev/tree.json
import json, sys, string
from PIL import Image
P = json.load(open(sys.argv[1]))['1']
im = Image.open('assets_src/xmas-tree/pixellab/pick_1.png').convert('RGBA')
w, h = im.size; assert (w, h) == (P['w'], P['h'])
chars = string.ascii_lowercase + string.ascii_uppercase + string.digits
pal, rows = {}, []
for y in range(h):
    r = ''
    for x in range(w):
        R, G, B, A = im.getpixel((x, y))
        if A < 128: r += '.'; continue
        c = '#%02x%02x%02x' % (R, G, B)
        if c not in pal: pal[c] = chars[len(pal)]
        r += pal[c]
    rows.append(r)
LIT = {1: '#ff7878', 2: '#ffe678', 3: '#78d2ff', 4: '#ff96e6'}
xb = [[x, y, g] for x, y, g, c in P['bul']]
xs = [[x, y] for x, y in P['star']]
lw = [[x, y, LIT[g]] for x, y, g in xb] + [[x, y, '#fff6c8'] for x, y in xs]
print(json.dumps({'w': w, 'h': h, 'px': rows, 'pal': {v: k for k, v in pal.items()}, 'xb': xb, 'xs': xs, 'lw': lw}, separators=(',', ':')))
