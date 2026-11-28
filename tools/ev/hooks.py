#!/usr/bin/env python3
"""EV26 덩어리를 게임 앞쪽 코드에 잇는 자리 (한 번만 돌림, 이미 들어갔으면 건너뜀)."""
import sys
H = [
 ("lhArt = () => { if (LAYOUT.scArt && !LAYOUT.scArt.lighthouse) LAYOUT.scArt.lighthouse = JSON.parse(JSON.stringify(LH_ART)); };",
  "lhArt = () => { if (LAYOUT.scArt && !LAYOUT.scArt.lighthouse) LAYOUT.scArt.lighthouse = JSON.parse(JSON.stringify(LH_ART)); if (LAYOUT.scArt && !LAYOUT.scArt['xmas-tree']) LAYOUT.scArt['xmas-tree'] = xtArtData(); };   /* v29.08 크리스마스 트리 (딜리버드 선물) */"),
 ("const LHW = A.lh ? new Map(A.lh.W.map(", "const LHW = A.lh || A.lw ? new Map((A.lh?.W || A.lw).map("),
 ("const fit = a => scFit(m, a.w || '') && ", "const fit = a => !a.x?.xm && scFit(m, a.w || '') && "),
 ("return fireSad(m, esc(A?.n || '횃불')); }   // v18.78: 비에 꺼진 횃불\n",
  "return fireSad(m, esc(A?.n || '횃불')); }   // v18.78: 비에 꺼진 횃불\n    if (A?.xm && xmProp(m, p, r)) return 'xm';   /* v29.08 트리 상호작용 (캐롤·전기·별·흔들기·낮잠) */\n"),
 ("  if (g.kind === 'feedb') { m.goal = null; return g.go(); }\n", "  if (g.kind === 'feedb') { m.goal = null; return g.go(); }\n  if (g.kind === 'xmt') return xmArrive(m, g);   /* v29.08 캐롤 모이기 */\n"),
 ("  if (typeof s === 'string' && (s === 'hbrace' || s.startsWith('hb-'))) return hbSpTick(m, dt);", "  if (s === 'xmt') return xmTickSp(m);   /* v29.08 트리 장면 */\n  if (typeof s === 'string' && (s === 'hbrace' || s.startsWith('hb-'))) return hbSpTick(m, dt);"),
 ("(o.special === 'gscare' || o.special === 'hbrace' ||", "(o.special === 'gscare' || o.special === 'hbrace' || o.special === 'xmt' || o.goal?.kind === 'xmt' ||"),
 ("m.special !== 'arc' && !(typeof m.special === 'string' && m.special.startsWith('hb-'))", "m.special !== 'arc' && !(typeof m.special === 'string' && m.special.startsWith('hb-')) && m.special !== 'xmt'"),
 ("function campBgm(on) { try {", "function campBgm(on, id) { try {   /* id = 틀 곡 (트리 캐롤 'jingle') */"),
 ("bgmSrcStop(); campMus.start(campPick()); return campMus.on; }", "bgmSrcStop(); campMus.start(id || campPick()); return campMus.on; }"),
 ("chipSeq({ ...CAMP_MORE, camp:", "chipSeq({ ...CAMP_MORE, jingle: xmJingle(), camp:"),
 ("fI = fxFrac('incense', t0, t1),", "fI = Math.max(fxFrac('incense', t0, t1), evFrac('inc', t0, t1)),"),
 ("gpp: ST_GPP(),", "gpp: ST_GPP() / evGoldX('stack'),"),
 ("Math.floor(sc / ST_GPP() * mgGoldX('stack', sc))", "Math.floor(sc / (ST_GPP() / evGoldX('stack')) * mgGoldX('stack', sc))"),
 ("retRw: S.retRw || undefined,", "retRw: S.retRw || undefined, att: S.att || undefined, evSn: S.evSn?.length ? S.evSn : undefined, dlb: S.dlb || undefined, calNt: S.calNt || undefined,"),
 ("S.retRw = +d.retRw || 0;", "S.retRw = +d.retRw || 0; S.att = d.att && typeof d.att.m === 'string' ? d.att : undefined; S.evSn = Array.isArray(d.evSn) ? d.evSn : undefined; S.dlb = d.dlb && typeof d.dlb === 'object' ? d.dlb : undefined; S.calNt = typeof d.calNt === 'string' ? d.calNt : undefined;"),
 ("#news:not([hidden]),#frMax:not([hidden])')", "#news:not([hidden]),#frMax:not([hidden]),.ev26w,.xgo,#calPop')"),
 ("trRwBack()) return;   /* v28.31 밀린 트레이너 등급 보상 */", "trRwBack()) return;   /* v28.31 밀린 트레이너 등급 보상 */ if (!tutOn && !document.body.classList.contains('inTitle') && evQ()) return;   /* v29.08 지난 출석 보상·이벤트 시작 알림창 */"),
]
for f in sys.argv[1:] or ['index.html', 'beta.html']:
    h = open(f, encoding='utf8').read()
    for a, b in H:
        n = h.count(a)
        if n != 1: print(f, 'COUNT', n, a[:70]); continue
        h = h.replace(a, b)
    open(f, 'w', encoding='utf8').write(h); print(f, 'done')
