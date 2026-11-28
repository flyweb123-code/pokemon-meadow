#!/usr/bin/env python3
"""tools/ev/ev26.js 를 index.html·beta.html 에 넣는다 (같은 덩어리, /*EV26:BEGIN*/…/*EV26:END*/ 를 통째 바꿈).
자리 = `if (/[?&]debug/.test(location.search)) window.__meadow` 바로 앞. 그림·CSS 자리표(@TREE@ @BOX@ @CSS@)를 채운다."""
import json, re, sys, os
R = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(R))
js = open(os.path.join(R, 'ev26.js'), encoding='utf8').read(); js = js[js.index('/*EV26:BEGIN*/'):]
tree = json.load(open(os.path.join(R, 'tree.json'))); box = open(os.path.join(R, 'box.txt')).read().strip()
css = open(os.path.join(R, 'ev26.css'), encoding='utf8').read()
css = re.sub(r'/\*.*?\*/', '', css, flags=re.S); css = re.sub(r'\s*\n\s*', '', css)
assert '`' not in css and '${' not in css and '\\' not in css
js = js.replace('/*@TREE@*/null', json.dumps(tree, separators=(',', ':'))).replace('/*@BOX@*/', box).replace('/*@CSS@*/', css)
assert '@TREE@' not in js and '@BOX@' not in js and '@CSS@' not in js
for f in sys.argv[1:] or ['index.html', 'beta.html']:
    p = os.path.join(ROOT, f); h = open(p, encoding='utf8').read()
    if '/*EV26:BEGIN*/' in h:
        a = h.index('/*EV26:BEGIN*/'); b = h.index('/*EV26:END*/') + len('/*EV26:END*/') + 1; h = h[:a] + js + h[b:]
    else:
        k = 'if (/[?&]debug/.test(location.search)) window.__meadow'; assert h.count(k) == 1, f; i = h.index(k); h = h[:i] + js + h[i:]
    open(p, 'w', encoding='utf8').write(h); print(f, 'ok')
