// .github/workflows/bal-report.yml 이 돌림 (경완 2026-11-05 '체육관 배틀이랑 미니게임은 유저들 로그 수집해서 주기적으로 밸런스 체크'):
// 친구 서버 D1 bal 표의 지난 7일(과 그 전 7일) 기록을 모아 'auto-bal' 이슈로 올린다. 친구 코드는 쓰지 않는다 (사람 수만).
// 이슈는 Claude 예약 작업이 매주 읽고 밸런스 제안을 경완에게 보낸다.
// 시험: node tools/bal-report.mjs --dry rows.json  (rows = [{code,kind,ver,beta,t,d}], 이슈 안 만들고 본문만 찍음)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

// 특훈 (경완 2026-11-16 '특훈도 지속적으로 유저들 배틀 로그 확인하고 밸런스 확인하는거 루틴화 해줘'): 기록 = kind mg · g 'yact' (yact.js pay).
// YA_VER = 특훈 난이도·보상 숫자를 마지막으로 바꾼 버전 (바꿔 배포하면 같이 올림). YA_TG = '살펴보라'는 띠 (내가 잡은 값, 바꿀지는 경완이 정함):
// 완주율 % (끝까지 한 판 가운데), 완주한 판 1분 골드 상한 (다른 미니게임 1분 30~50G, 특훈 완주 약 1,000G/7분), 완주 가운데 S 등급 % 상한
const YA_VER = 26.39, YA_TG = { clr: [25, 70], gpm: 200, sRate: 60, quit: 40 };
const DAY = 864e5, KST = 9 * 3600e3, NOW = Date.now();
// 눈여겨볼 기준 (그냥 '살펴보라'는 표시일 뿐, 바꿀지는 경완이 정함)
const FLAG = {
  winHi: 85, winLo: 35,        // 도전자 종류별 관장 승률(%)이 이 밖이면 표시 (10판 이상)
  examHi: 90, examLo: 20,      // 승급 심사 통과율(%)
  sfHi: 80, sfLo: 30,          // 트레이너가 도전자를 막는 비율(%)
  mgDayG: 690,                 // 미니게임 하루 골드 중앙값이 이보다 크면 (뉴트럴 시뮬 출퇴근 하루 골드 573~687G, 2026-10-29)
  goldUse: 40,                 // v18.73 경완 '유저가 돈을 쓰면서 즐기기': 지난 7일 쓴 골드 / 번 골드(%)가 이보다 낮으면 표시
  minN: 10,
};
// 관장 배틀 난이도 (경완 2026-11-16 '유저들 실제 배틀 로그 보면서 난이도 밸런스 잡는거 정기 루틴화')
// DIFF_VER = 난이도 숫자를 마지막으로 바꾼 버전. 난이도를 바꿔 배포하면 이 값도 같이 올린다 (그 뒤 기록만 따로 모아 봄).
// DIFF_TG = 보통 도전자(df 1) 상대 관장 승률 목표 띠(%) — 등급이 오를수록 낮게. 띠는 '살펴보라'는 표시, 바꿀지는 경완이 정함.
const DIFF_VER = 29.19;   // v29.19 보통 도전자 레벨 덧셈 CH_HF 6→8 (경완 카드 '레벨 덧셈 6→8 (추천)')
const GR = ['새내기', '동네', '떠오르는', '이름난', '인기', '명문', '전설'];
const DIFF_TG = [[75, 97], [70, 95], [70, 92], [65, 90], [55, 85], [45, 75], [30, 60]];
const DIFF_LS3 = 4;   // 100판에 3연패 이상이 이 횟수보다 많으면 표시 (의욕 꺾임)

const dry = process.argv.indexOf('--dry'), PRINT = process.argv.includes('--print');   // --print: D1 은 읽고 이슈는 안 만들고 본문만 찍음
const d1 = sql => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'pokegrow', '--remote', '--json', '--command', sql], { cwd: 'server', maxBuffer: 1 << 30 }).toString())[0].results;
const gh = (...a) => execFileSync('gh', a, { encoding: 'utf8' }).trim();

const rows = dry > 0 ? JSON.parse(readFileSync(process.argv[dry + 1], 'utf8'))
  : d1(`SELECT code, kind, ver, beta, t, d FROM bal WHERE t >= ${NOW - 14 * DAY} ORDER BY t LIMIT 200000`);
for (const r of rows) { try { r.d = typeof r.d === 'string' ? JSON.parse(r.d) : r.d || {}; } catch (e) { r.d = {}; } }
const cur = rows.filter(r => r.t >= NOW - 7 * DAY), prev = rows.filter(r => r.t < NOW - 7 * DAY);

// ---------- 계산 ----------
const pct = (a, b) => b ? Math.round(a / b * 1000) / 10 : null;
const avg = L => L.length ? Math.round(L.reduce((a, b) => a + b, 0) / L.length * 10) / 10 : null;
const q = (L, p) => { if (!L.length) return null; const s = [...L].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const people = L => new Set(L.map(r => r.code)).size;
const kday = t => Math.floor((t + KST) / DAY);
const perDay = (L, f) => { const m = new Map(); for (const r of L) { const k = r.code + ':' + kday(r.t); m.set(k, (m.get(k) || 0) + f(r)); } return [...m.values()]; };
const group = (L, f) => { const m = new Map(); for (const r of L) { const k = f(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); } return m; };
const DF = ['쉬운 도전자', '보통 도전자', '어려운 도전자'];
const catKey = k => DF.includes(k) ? DF.indexOf(k) : k === '이름 있는 트레이너' ? 5 : 10 + (+k.split(' ').pop() || 0);   // 쉬운·보통·어려운·이름 있는·승급 심사 1,2,…
const catOf = d => d.c === 'boss' ? `승급 심사 ${d.bs}` : d.c === 'named' ? '이름 있는 트레이너' : DF[d.df] || `도전자 ${d.df}`;

// 관장 배틀 난이도: 등급 × 상대 종류 승률, 사람별 승패 흐름(연승·연패), 연패 보정·쉬어 가는 도전자·연승 중 승률
function diffOf(G) {
  const kind = d => d.c === 'boss' ? '승급 심사' : d.c === 'named' ? '이름 있는' : d.df ? '보통' : '쉬운', KO = ['쉬운', '보통', '이름 있는', '승급 심사'];
  const win = A => pct(A.filter(r => r.d.w).length, A.length), has = (A, k) => A.filter(r => r.d[k] != null);
  const row = A => ({ n: A.length, people: people(A), win: win(A), quit: pct(A.filter(r => r.d.q).length, A.length), turns: avg(A.map(r => r.d.tn | 0)),
    lvGap: avg(A.filter(r => r.d.ma && r.d.fa).map(r => r.d.fa - r.d.ma)), myN: avg(A.filter(r => r.d.mn).map(r => r.d.mn)), foeN: avg(A.filter(r => r.d.fn).map(r => r.d.fn)),
    bsGap: avg(A.filter(r => r.d.mb && r.d.fb).map(r => r.d.fb - r.d.mb)), left: avg(has(A, 'lf').filter(r => r.d.w).map(r => r.d.lf | 0)) });
  const cells = [...group(G, r => (r.d.gr | 0) + '|' + kind(r.d))].map(([k, A]) => { const [gi, kd] = k.split('|'); return { gi: +gi, kd, ...row(A) }; }).sort((a, b) => a.gi - b.gi || KO.indexOf(a.kd) - KO.indexOf(b.kd));
  // 흐름: 한 사람의 승급 심사 뺀 배틀을 시간순으로 이어서 연승·연패 길이 (등급은 그 판 때 등급)
  const flow = [...group(G.filter(r => r.d.c !== 'boss' && !r.d.q), r => r.d.gr | 0)].sort((a, b) => a[0] - b[0]).map(([gi, A]) => { const W = [], Ls = [], who3 = new Set();
    for (const [code, B] of group(A, r => r.code)) { let n = 0, v = -1; const end = () => { if (n) (v ? W : Ls).push(n), v === 0 && n >= 3 && who3.add(code); };
      for (const r of B.sort((a, b) => a.t - b.t)) { const w = r.d.w ? 1 : 0; if (w === v) n++; else { end(); v = w; n = 1; } } end(); }
    return { gi: +gi, n: A.length, people: people(A), win: win(A), wAvg: avg(W), wMax: W.length ? Math.max(...W) : 0, lMax: Ls.length ? Math.max(...Ls) : 0, l3: Ls.filter(x => x >= 3).length, l3who: who3.size, l5: Ls.filter(x => x >= 5).length }; });
  const H = G.filter(r => r.d.c === 'chal' && r.d.df);   // 보통 도전자만
  const byLe = [...group(has(H, 'le'), r => r.d.le | 0)].sort((a, b) => a[0] - b[0]).map(([k, A]) => ({ k: +k, n: A.length, win: win(A) }));
  const byStk = [['0~2연승', r => r.d.k0 < 3], ['3~5연승', r => r.d.k0 >= 3 && r.d.k0 < 6], ['6연승 이상', r => r.d.k0 >= 6]].map(([k, f]) => { const A = has(H, 'k0').filter(f); return { k, n: A.length, win: win(A), brk: win(A.filter(r => r.d.bk)), brkN: A.filter(r => r.d.bk).length }; });
  const byAi = [...group(has(H, 'ai'), r => (r.d.gr | 0) + '|' + (r.d.ai | 0))].map(([k, A]) => ({ k, n: A.length, win: win(A) })).sort((a, b) => a.k < b.k ? -1 : 1);
  const gmk = { foe: win(has(H, 'fm').filter(r => r.d.fm || r.d.fz)), foeN: has(H, 'fm').filter(r => r.d.fm || r.d.fz).length, me: win(has(H, 'um').filter(r => r.d.um || r.d.uz)), meN: has(H, 'um').filter(r => r.d.um || r.d.uz).length };
  return { n: G.length, people: people(G), cells, flow, byLe, byStk, byAi, gmk };
}
function stats(L) {
  const G = L.filter(r => r.kind === 'gym'), F = L.filter(r => r.kind === 'sf'), M = L.filter(r => r.kind === 'mg' && (r.d.g || 'jump') === 'jump'), D = L.filter(r => r.kind === 'mg' && r.d.g === 'drop'), K = L.filter(r => r.kind === 'mg' && r.d.g === 'stack');   // v17.54: 진화구슬(drop)은 따로, 탑 쌓기(stack)도 따로 (2026-11-09: 장애물 넘기 칸에 섞여 있었음)   // v17.54: 진화구슬(drop)은 따로
  const gym = {
    n: G.length, people: people(G), win: pct(G.filter(r => r.d.w).length, G.length), quit: pct(G.filter(r => r.d.q).length, G.length),
    turns: avg(G.map(r => r.d.tn | 0)),
    cats: [...group(G, r => catOf(r.d))].sort((a, b) => catKey(a[0]) - catKey(b[0])).map(([k, A]) => ({ k, n: A.length, people: people(A), win: pct(A.filter(r => r.d.w).length, A.length),
      turns: avg(A.map(r => r.d.tn | 0)), gold: avg(A.filter(r => r.d.w).map(r => r.d.gd | 0)), rep: avg(A.map(r => r.d.rp | 0)),
      lvGap: avg(A.filter(r => r.d.ma && r.d.fa).map(r => r.d.ma - r.d.fa)), mxGap: avg(A.filter(r => r.d.mx && r.d.fa).map(r => r.d.mx - r.d.fa)) })),
    grades: [...group(G, r => r.d.gr | 0)].sort((a, b) => a[0] - b[0]).map(([k, A]) => ({ k, n: A.length, people: people(A), win: pct(A.filter(r => r.d.w).length, A.length) })),
    stk: q(G.map(r => r.d.stk | 0), .9),
    dayGold: (() => { const L2 = perDay([...G, ...F], r => r.d.gd | 0); return { p50: q(L2, .5), p90: q(L2, .9), max: q(L2, 1) }; })(),
  };
  const sf = { n: F.length, people: people(F), block: pct(F.filter(r => r.d.w).length, F.length),
    byDf: [...group(F, r => r.d.df | 0)].sort((a, b) => a[0] - b[0]).map(([k, A]) => ({ k: DF[k] || k, n: A.length, block: pct(A.filter(r => r.d.w).length, A.length) })) };
  const sc = M.map(r => r.d.sc | 0), dg = perDay(M, r => r.d.gd | 0), dn = perDay(M, () => 1);
  const mg = { n: M.length, people: people(M), score: { p50: q(sc, .5), p90: q(sc, .9), max: q(sc, 1) }, sec: avg(M.map(r => r.d.t | 0)), phase: avg(M.map(r => r.d.ph | 0)),
    combo: q(M.map(r => r.d.cm | 0), .9), goldPlay: avg(M.map(r => r.d.gd | 0)), dayGold: { p50: q(dg, .5), p90: q(dg, .9), max: q(dg, 1) }, dayPlays: { p50: q(dn, .5), p90: q(dn, .9) },
    best: pct(M.filter(r => r.d.nb).length, M.length),
    rank: [...group(M, r => r.d.rk || '?')].sort((a, b) => 'FEDCBAS'.indexOf(a[0]) - 'FEDCBAS'.indexOf(b[0])).map(([k, A]) => ({ k, n: A.length, p50: q(A.map(r => r.d.sc | 0), .5), p90: q(A.map(r => r.d.sc | 0), .9) })),
    ab: [...group(M, r => r.d.ab || '-')].map(([k, A]) => ({ k, n: A.length, p50: q(A.map(r => r.d.sc | 0), .5) })).sort((a, b) => (b.p50 || 0) - (a.p50 || 0)),
  };
  const ed = { n: D.length, people: people(D), score: { p50: q(D.map(r => r.d.sc | 0), .5), p90: q(D.map(r => r.d.sc | 0), .9) }, sec: avg(D.map(r => r.d.t | 0)), goldPlay: avg(D.map(r => r.d.gd | 0)), ab: avg(D.map(r => r.d.ab | 0)) };
  const tw = { n: K.length, people: people(K), score: { p50: q(K.map(r => r.d.sc | 0), .5), p90: q(K.map(r => r.d.sc | 0), .9) }, sec: avg(K.map(r => r.d.t | 0)), goldPlay: avg(K.map(r => r.d.gd | 0)), ab: avg(K.map(r => r.d.ab | 0)) };
  const Y = L.filter(r => r.kind === 'mg' && r.d.g === 'yact'), yaOf = Y => { const E = Y.filter(r => !r.d.q), C = Y.filter(r => r.d.w), sec = A => avg(A.map(r => r.d.t | 0)), gpm = A => { const t = A.reduce((a, r) => a + (r.d.t | 0), 0); return t ? Math.round(A.reduce((a, r) => a + (r.d.gd | 0), 0) / t * 60) : null; }, dg = perDay(Y, r => r.d.gd | 0), dn = perDay(Y, () => 1);
    return { n: Y.length, people: people(Y), clear: pct(C.length, E.length), quit: pct(Y.length - E.length, Y.length), sec: sec(Y), secClr: sec(C), gold: avg(Y.map(r => r.d.gd | 0)), goldClr: avg(C.map(r => r.d.gd | 0)), gpm: gpm(Y), gpmClr: gpm(C),
      sRate: pct(C.filter(r => r.d.rk === 'S').length, C.length), hitClr: q(C.map(r => r.d.hit | 0), .5), mega: pct(Y.filter(r => r.d.mgs).length, Y.length), megaWin: pct(C.length, Y.filter(r => r.d.mgs).length),
      gift: C.filter(r => r.d.gf).length, giftV: avg(C.filter(r => r.d.gf).map(r => r.d.gv | 0)), xp: avg(Y.map(r => r.d.xp | 0)), ev: avg(Y.map(r => r.d.ev | 0)),
      dayGold: { p50: q(dg, .5), p90: q(dg, .9), max: q(dg, 1) }, dayPlays: { p50: q(dn, .5), p90: q(dn, .9), max: q(dn, 1) },
      stage: Array.from({ length: 10 }, (_, i) => i + 1).map(k => { const A = Y.filter(r => !r.d.w && (r.d.st | 0) === k); return { k, n: A.length, faint: A.filter(r => r.d.fn).length, quit: A.filter(r => r.d.q).length }; }).filter(r => r.n),
      grade: [...group(Y, r => r.d.gr | 0)].sort((a, b) => a[0] - b[0]).map(([k, A]) => { const E2 = A.filter(r => !r.d.q), C2 = A.filter(r => r.d.w); return { k: +k, n: A.length, people: people(A), clear: pct(C2.length, E2.length), lv: avg(A.map(r => r.d.lv | 0)), st: avg(A.map(r => r.d.w ? 10 : r.d.st | 0)), gpm: gpm(A) }; }),
      lvs: [['Lv.1~19', 0, 19], ['Lv.20~39', 20, 39], ['Lv.40~59', 40, 59], ['Lv.60~', 60, 999]].map(([k, a, b]) => { const A = Y.filter(r => (r.d.lv | 0) >= a && (r.d.lv | 0) <= b), E2 = A.filter(r => !r.d.q); return { k, n: A.length, clear: pct(A.filter(r => r.d.w).length, E2.length), st: avg(A.map(r => r.d.w ? 10 : r.d.st | 0)), xp: avg(A.map(r => r.d.xp | 0)) }; }).filter(r => r.n) }; };
  const ya = yaOf(Y), yaNew = yaOf(Y.filter(r => parseFloat(r.ver) >= YA_VER));
  const Gd = L.filter(r => r.kind === 'gold'), spOf = d => Object.values(d.sp || {}).reduce((a, b) => a + (+b || 0), 0), sum = A => A.reduce((a, b) => a + b, 0);   // v18.73: 하루 한 줄 골드 기록 (잔액·번 돈·쓴 돈)
  const catM = new Map(), itM = new Map(), esM = new Map(); for (const r of Gd) { for (const [k, n] of Object.entries(r.d.es || {})) { const c = esM.get(k) || { g: 0, who: new Set() }; c.g += +n || 0; c.who.add(r.code); esM.set(k, c); }   /* v22.83 번 곳별 (es 없는 옛 기록은 빠짐) */ for (const [k, n] of Object.entries(r.d.sp || {})) { const c = catM.get(k) || { g: 0, who: new Set() }; c.g += +n || 0; c.who.add(r.code); catM.set(k, c); } for (const [k, n] of Object.entries(r.d.it || {})) itM.set(k, (itM.get(k) || 0) + (+n || 0)); }
  const gold = { n: Gd.length, people: people(Gd), ern: { p50: q(Gd.map(r => r.d.ern | 0), .5), p90: q(Gd.map(r => r.d.ern | 0), .9) }, sp: { p50: q(Gd.map(r => spOf(r.d)), .5), p90: q(Gd.map(r => spOf(r.d)), .9) },
    spDays: pct(Gd.filter(r => spOf(r.d) > 0).length, Gd.length), useRate: pct(sum(Gd.map(r => spOf(r.d))), sum(Gd.map(r => r.d.ern | 0))), bal: { p50: q(Gd.map(r => r.d.b1 | 0), .5), p90: q(Gd.map(r => r.d.b1 | 0), .9), max: q(Gd.map(r => r.d.b1 | 0), 1) },
    cats: [...catM].map(([k, c]) => ({ k, g: c.g, people: c.who.size })).sort((a, b) => b.g - a.g), src: [...esM].map(([k, c]) => ({ k, g: c.g, people: c.who.size })).sort((a, b) => b.g - a.g), srcN: Gd.filter(r => r.d.es).length, items: [...itM].sort((a, b) => b[1] - a[1]).slice(0, 12) };
  const vers = [...group(L, r => r.ver || '?')].map(([k, A]) => [k, A.length]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  // v22.18 경완 '지역 부화 매주 살펴보기': 알 1개 = 한 줄 {c 시·군, u 광역시 구(서울 송파구 …), r 도 키, aw 낯선 곳, s 어디서(ev:id·m·lm·ct·rg·lg·''), sp, g}. 좌표 없음
  const E = L.filter(r => r.kind === 'egg'), src = s => /^ev/.test(s || '') ? 'ev' : s || '-', SN = { ev: '이벤트', m: '직접 놓은 곳', lm: '명소', ct: '시·군 토박이', rg: '도 토박이', lg: '전설 자리', '-': '보통 알' };
  const eRow = (k, A) => { const aw = A.filter(r => r.d.aw), hm = A.filter(r => !r.d.aw), nat = B => pct(B.filter(r => ['ct', 'rg'].includes(r.d.s)).length, B.length); return { k, n: A.length, people: people(A), aw: pct(aw.length, A.length), natAw: nat(aw), natHm: nat(hm), lm: pct(A.filter(r => r.d.s === 'lm').length, A.length), ev: pct(A.filter(r => /^ev/.test(r.d.s || '')).length, A.length) }; };
  const egg = { n: E.length, people: people(E), src: [...group(E, r => src(r.d.s))].map(([k, A]) => [SN[k] || k, A.length, pct(A.length, E.length)]).sort((a, b) => b[1] - a[1]),
    // 저장소가 공개라 이슈도 공개: 한두 명만 있는 도·시·군은 이름을 안 적고 '그 밖'으로 묶음 (누가 어디 갔는지 드러나지 않게)
    reg: (() => { const G = [...group(E, r => r.d.r || '?')], few = G.filter(([, A]) => people(A) < 2).flatMap(([, A]) => A); return [...G.filter(([, A]) => people(A) >= 2).map(([k, A]) => eRow(k, A)).sort((a, b) => b.n - a.n), ...(few.length ? [eRow('그 밖 (한 명뿐인 도)', few)] : [])]; })(),
    city: [...group(E.filter(r => r.d.u || r.d.c), r => r.d.u || r.d.c)].filter(([, A]) => people(A) >= 3).map(([k, A]) => eRow(k, A)).sort((a, b) => b.people - a.people || b.n - a.n).slice(0, 25),
    evs: [...group(E.filter(r => /^ev:/.test(r.d.s || '')), r => r.d.s.slice(3))].map(([k, A]) => [k, A.length, people(A)]) };
  return { gym, sf, mg, ed, tw, ya, yaNew, gold, egg, vers, diff: diffOf(G), diffNew: diffOf(G.filter(r => parseFloat(r.ver) >= DIFF_VER)) };
}
const S = stats(cur), P = stats(prev);

// ---------- 골드 쌓임 (경완 2026-11-27 '3는 주기적으로 하는 예약 점검에 추가'): 오래 한 사람에게 골드가 쌓이기만 하는지 ----------
// 하루 한 줄 골드 기록(kind gold) 전체 기간(서버는 120일 보관)을 사람마다 이어 본다. 런닝은 골드를 안 주므로 셈에 없음.
// ACC = '살펴보라'는 띠 (내가 잡은 값, 바꿀지는 경완이 정함): 기록 minD 일 이상 = 오래 한 사람 가운데 잔액이 그 사람 하루 수입의 dayX 일치 넘고, 길게 본 쓴 비율 use % 아래, 첫 기록보다 잔액이 늘었으면 '쌓이기만'
// (11-27 첫 실행: 한 명이 16일 동안 번 골드의 6.5%만 쓰고 잔액 9배 = 하루 수입 12.6일치 → dayX 10)
const ACC = { minD: 14, dayX: 10, use: 50 };
const GdAll = dry > 0 ? rows.filter(r => r.kind === 'gold') : (() => { try { const L = d1(`SELECT code, kind, ver, beta, t, d FROM bal WHERE kind = 'gold' ORDER BY t LIMIT 100000`); for (const r of L) { try { r.d = typeof r.d === 'string' ? JSON.parse(r.d) : r.d || {}; } catch (e) { r.d = {}; } } return L; } catch (e) { return rows.filter(r => r.kind === 'gold'); } })();
function accOf(Gd) {
  const ymd = t => new Date(t + KST).toISOString().slice(0, 10), spOf = d => Object.values(d.sp || {}).reduce((a, b) => a + (+b || 0), 0), dk = r => r.d.day ? String(r.d.day) : ymd(r.t).replace(/-/g, '');
  const dnum = k => Date.UTC(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8)) / DAY, wk = n => Math.floor((n + 3) / 7);   // 주 = 월요일 시작
  const per = [...group(Gd, r => r.code)].map(([code, A]) => {
    const m = new Map(); for (const r of A) m.set(dk(r), r);   // 같은 날 두 줄이면 나중 것
    const D = [...m].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([k, r]) => ({ n: dnum(k), b0: r.d.b0 | 0, b1: r.d.b1 | 0, e: r.d.ern | 0, s: spOf(r.d) }));
    const f = D[0], l = D[D.length - 1], span = l.n - f.n + 1, E = D.reduce((a, x) => a + x.e, 0), Sp = D.reduce((a, x) => a + x.s, 0), act = D.filter(x => x.e || x.s).length;
    const eDay = act ? E / act : 0, wb = new Map(); for (const x of D) wb.set(wk(x.n), x.b1);   // 주 끝 잔액
    const W = [...wb].sort((a, b) => a[0] - b[0]), last4 = W.slice(-5), up = last4.slice(1).filter((x, i) => x[1] > last4[i][1]).length;
    return { code, days: D.length, span, act, from: f.n, to: l.n, b0: f.b0, b1: l.b1, grow: l.b1 - f.b0, perDay: Math.round((l.b1 - f.b0) / span), E, Sp, use: pct(Sp, E), eDay: Math.round(eDay), xDay: eDay ? Math.round(l.b1 / eDay * 10) / 10 : null, up, wks: W.length, gap: (l.b1 - f.b0) - (E - Sp) };
  });
  const old = per.filter(p => p.days >= ACC.minD).sort((a, b) => b.days - a.days);
  const pile = old.filter(p => p.xDay != null && p.xDay > ACC.dayX && (p.use == null || p.use < ACC.use) && p.grow > 0);
  // 주별: 그 주에 기록 있는 사람들의 주 끝 잔액 중앙·번 합·쓴 합 (오래 한 사람만)
  const oc = new Set(old.map(p => p.code)), wkM = new Map();
  for (const r of Gd.filter(r => oc.has(r.code))) { const w = wk(dnum(dk(r))), c = wkM.get(w) || { who: new Map(), e: 0, s: 0 }; c.e += r.d.ern | 0; c.s += spOf(r.d); const pv = c.who.get(r.code); if (!pv || pv.t < r.t) c.who.set(r.code, { t: r.t, b: r.d.b1 | 0 }); wkM.set(w, c); }
  const weeks = [...wkM].sort((a, b) => a[0] - b[0]).map(([w, c]) => ({ w: ymd((w * 7 - 3) * DAY - KST + 1), people: c.who.size, bal: q([...c.who.values()].map(x => x.b), .5), e: c.e, s: c.s, use: pct(c.s, c.e) }));
  return { n: Gd.length, people: per.length, old, pile, weeks };
}
const AC = accOf(GdAll);

// ---------- 눈여겨볼 것 ----------
const flags = [];
for (const c of S.gym.cats) if (c.n >= FLAG.minN) {
  if (/승급 심사/.test(c.k)) { if (c.win > FLAG.examHi) flags.push(`${c.k} 통과율 ${c.win}% — 너무 쉬움?`); else if (c.win < FLAG.examLo) flags.push(`${c.k} 통과율 ${c.win}% — 너무 어려움?`); }
  else if (c.win > FLAG.winHi) flags.push(`${c.k} 상대 관장 승률 ${c.win}% — 도전자가 너무 약함?`);
  else if (c.win < FLAG.winLo) flags.push(`${c.k} 상대 관장 승률 ${c.win}% — 도전자가 너무 강함?`);
}
if (S.sf.n >= FLAG.minN && (S.sf.block > FLAG.sfHi || S.sf.block < FLAG.sfLo)) flags.push(`트레이너가 도전자를 막는 비율 ${S.sf.block}%`);
if (S.mg.n >= FLAG.minN && S.mg.dayGold.p50 > FLAG.mgDayG) flags.push(`미니게임 하루 골드 중앙값 ${S.mg.dayGold.p50}G (출퇴근 하루 골드 약 ${FLAG.mgDayG}G 보다 많음)`);
if (AC.pile.length) flags.push(`골드 쌓임: 오래 한 ${AC.old.length}명 중 ${AC.pile.length}명이 잔액 = 하루 수입 ${ACC.dayX}일치 넘고 쓴 비율 ${ACC.use}% 아래·잔액 늘어남 (쓸 곳 살펴보기)`);
if (S.gold.n >= FLAG.minN && S.gold.useRate != null && S.gold.useRate < FLAG.goldUse) flags.push(`번 골드의 ${S.gold.useRate}%만 씀 — 골드가 쌓이기만? (쓸 곳 살펴보기)`);
{ const D = S.diffNew.n >= FLAG.minN ? S.diffNew : S.diff, tag = D === S.diffNew ? `v${DIFF_VER}~` : '지난 7일';
  for (const c of D.cells) if (c.kd === '보통' && c.n >= FLAG.minN) { const [lo, hi] = DIFF_TG[c.gi] || [35, 85]; if (c.win > hi) flags.push(`[난이도 ${tag}] ${GR[c.gi]} 보통 도전자 상대 승률 ${c.win}% (목표 ${lo}~${hi}%) — 너무 쉬움?`); else if (c.win < lo) flags.push(`[난이도 ${tag}] ${GR[c.gi]} 보통 도전자 상대 승률 ${c.win}% (목표 ${lo}~${hi}%) — 너무 어려움?`); }
  for (const f of D.flow) if (f.n >= FLAG.minN && f.l3 / f.n * 100 > DIFF_LS3) flags.push(`[난이도 ${tag}] ${GR[f.gi]} 3연패 이상 ${f.l3}번 (${f.n}판, ${f.l3who}명) — 의욕 꺾임?`);
  for (const f of D.flow) if (f.n >= 20 && f.gi >= 3 && f.wAvg != null && f.wAvg > 8) flags.push(`[난이도 ${tag}] ${GR[f.gi]} 평균 연승 ${f.wAvg} — 긴장감 없음?`); }
{ const D = S.yaNew.n >= FLAG.minN ? S.yaNew : S.ya, tag = D === S.yaNew && S.yaNew.n < S.ya.n ? `v${YA_VER}~` : '지난 7일';
  if (D.n >= FLAG.minN) { if (D.clear != null && D.clear > YA_TG.clr[1]) flags.push(`[특훈 ${tag}] 완주율 ${D.clear}% (목표 ${YA_TG.clr.join('~')}%) — 너무 쉬움?`); else if (D.clear != null && D.clear < YA_TG.clr[0]) flags.push(`[특훈 ${tag}] 완주율 ${D.clear}% (목표 ${YA_TG.clr.join('~')}%) — 너무 어려움?`);
    if (D.gpmClr > YA_TG.gpm) flags.push(`[특훈 ${tag}] 완주한 판 1분 골드 ${D.gpmClr}G (기준 ${YA_TG.gpm}G) — 골드 너무 많음?`); if (D.sRate > YA_TG.sRate) flags.push(`[특훈 ${tag}] 완주 가운데 S 등급 ${D.sRate}% — S 조건이 너무 쉬움?`); if (D.quit > YA_TG.quit) flags.push(`[특훈 ${tag}] 그만두기 ${D.quit}% — 지루하거나 너무 어려움?`);
    if (D.dayGold.p50 > FLAG.mgDayG * 3) flags.push(`[특훈 ${tag}] 한 사람 하루 특훈 골드 중앙 ${D.dayGold.p50}G`); } }
if (S.gym.quit > 15 && S.gym.n >= FLAG.minN) flags.push(`체육관 배틀 기권 ${S.gym.quit}%`);

// ---------- 이슈 본문 ----------
const v = x => x == null ? '-' : typeof x === 'number' ? x.toLocaleString('en-US') : x;
const dlt = (a, b) => a == null || b == null ? '' : a === b ? ' (=)' : ` (${a > b ? '+' : ''}${Math.round((a - b) * 10) / 10})`;
const ymd = t => new Date(t + KST).toISOString().slice(0, 10);
const tbl = (head, L) => ['| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|', ...L.map(r => '| ' + r.map(v).join(' | ') + ' |')].join('\n');
const pc = (k, s) => P.gym.cats.find(c => c.k === k)?.[s];
function yaMd(title, D, Pd) { const few = n => n < FLAG.minN ? ' ⚠︎적음' : ''; if (!D.n) return [title, '기록 없음', ''];
  return [title, `${v(D.n)}판${few(D.n)} · ${D.people}명 · 완주율 ${v(D.clear)}%${dlt(D.clear, Pd?.clear)} (목표 ${YA_TG.clr.join('~')}%, 그만둔 판 빼고) · 그만두기 ${v(D.quit)}% · 한 판 평균 ${v(D.sec)}초 (완주 ${v(D.secClr)}초)`,
    `골드: 한 판 평균 ${v(D.gold)}G (완주 ${v(D.goldClr)}G) · 1분에 ${v(D.gpm)}G (완주한 판 ${v(D.gpmClr)}G) · 한 사람 하루 중앙 ${v(D.dayGold.p50)}G · 상위 10% ${v(D.dayGold.p90)}G · 최고 ${v(D.dayGold.max)}G`,
    `한 사람 하루 판 수: 중앙 ${v(D.dayPlays.p50)} · 상위 10% ${v(D.dayPlays.p90)} · 최고 ${v(D.dayPlays.max)} · 경험치 한 판 평균 ${v(D.xp)} · 노력치 ${v(D.ev)}`,
    `우두머리 2페이즈까지 간 판 ${v(D.mega)}% · 그중 완주 ${v(D.megaWin)}% · 완주 가운데 S 등급 ${v(D.sRate)}% · 완주한 판 맞은 횟수 중앙 ${v(D.hitClr)} · 꾸러미 ${v(D.gift)}개 (값어치 평균 ${v(D.giftV)}G)`, '',
    '어느 스테이지에서 끝났나 (완주 못 한 판):', '', tbl(['스테이지', '판', '쓰러짐', '그만둠'], D.stage.map(r => [r.k, r.n, r.faint, r.quit])), '',
    tbl(['관장 등급', '판', '명', '완주율 %', '포켓몬 평균 레벨', '평균 도달 스테이지', '1분 골드'], D.grade.map(r => [GR[r.k] || r.k, r.n + few(r.n), r.people, r.clear, r.lv, r.st, r.gpm])), '',
    tbl(['포켓몬 레벨', '판', '완주율 %', '평균 도달 스테이지', '경험치 평균'], D.lvs.map(r => [r.k, r.n, r.clear, r.st, r.xp])), '']; }
function diffMd(title, D, Pd) {
  const pw = c => Pd?.cells.find(x => x.gi === c.gi && x.kd === c.kd)?.win, few = n => n < FLAG.minN ? ' ⚠︎적음' : '';
  return [title, `${v(D.n)}판 · ${D.people}명. 승률 = 관장(유저)이 이긴 비율. 목표 = 보통 도전자만. ⚠︎적음 = ${FLAG.minN}판 미만이라 결론 내지 말 것.`, '',
    tbl(['등급', '상대', '판', '명', '승률 %', '목표 %', '기권 %', '평균 턴', '상대−내 레벨', '내 마리', '상대 마리', '상대−내 종족값', '이겼을 때 남은 마리'],
      D.cells.map(c => [GR[c.gi] || c.gi, c.kd, c.n + few(c.n), c.people, v(c.win) + dlt(c.win, pw(c)), c.kd === '보통' ? (DIFF_TG[c.gi] || []).join('~') : '', c.quit, c.turns, c.lvGap, c.myN, c.foeN, c.bsGap, c.left])), '',
    '승패 흐름 (승급 심사·기권 빼고 한 사람의 배틀을 시간순으로 이음):', '',
    tbl(['등급', '판', '명', '승률 %', '평균 연승', '최고 연승', '최고 연패', '3연패 이상(번)', '3연패 겪은 사람', '5연패 이상(번)'], D.flow.map(f => [GR[f.gi] || f.gi, f.n + few(f.n), f.people, f.win, f.wAvg, f.wMax, f.lMax, f.l3, f.l3who, f.l5])), '',
    ...(D.byStk.some(r => r.n) ? ['보통 도전자 — 배틀 전 연승별 (v25.98 뒤 기록부터):', '', tbl(['연승', '판', '승률 %', '쉬어 가는 도전자 판', '쉬어 가는 판 승률 %'], D.byStk.map(r => [r.k, r.n, r.win, r.brkN, r.brk])), '',
      `연패 보정 단계별: ${D.byLe.map(r => `${r.k}단계 ${r.n}판 ${v(r.win)}%`).join(' · ') || '-'}`,
      `상대 AI 단계별 (등급|AI): ${D.byAi.map(r => `${r.k} ${r.n}판 ${v(r.win)}%`).join(' · ') || '-'}`,
      `상대가 메가·Z 쓴 판 ${D.gmk.foeN}판 승률 ${v(D.gmk.foe)}% · 내가 메가·Z 쓴 판 ${D.gmk.meN}판 승률 ${v(D.gmk.me)}%`, ''] : ['연승별·연패 보정·AI 단계 기록은 v25.98 뒤부터 쌓임.', '']),
  ];
}
const body = [
  `기간: ${ymd(NOW - 7 * DAY)} ~ ${ymd(NOW)} (KST, 지난 7일). 괄호 = 그 전 7일과 차이. 친구 코드 없이 사람 수만.`, '',
  '## 눈여겨볼 것', flags.length ? flags.map(f => '- ' + f).join('\n') : '- 기준 밖으로 벗어난 것 없음 (또는 판 수가 적음)', '',
  '## 체육관 배틀 (관장이 직접)',
  `${v(S.gym.n)}판 · ${S.gym.people}명 · 관장 승률 ${v(S.gym.win)}%${dlt(S.gym.win, P.gym.win)} · 기권 ${v(S.gym.quit)}% · 평균 ${v(S.gym.turns)}턴 · 연승 상위 10% ${v(S.gym.stk)}연승`, '',
  tbl(['상대', '판', '명', '관장 승률 %', '평균 턴', '이긴 판 골드', '평판 평균', '레벨 차(평균)', '레벨 차(최고)'],
    S.gym.cats.map(c => [c.k, c.n, c.people, v(c.win) + dlt(c.win, pc(c.k, 'win')), c.turns, c.gold, c.rep, c.lvGap, c.mxGap])), '',
  '레벨 차 = 내 라인업 평균(또는 최고) − 상대 평균.', '',
  tbl(['관장 등급', '판', '명', '승률 %'], S.gym.grades.map(g => [g.k, g.n, g.people, g.win])), '',
  `체육관 하루 골드 (관장 배틀 + 트레이너, 한 사람 하루): 중앙 ${v(S.gym.dayGold.p50)}G · 상위 10% ${v(S.gym.dayGold.p90)}G · 최고 ${v(S.gym.dayGold.max)}G${dlt(S.gym.dayGold.p50, P.gym.dayGold.p50)}`, '',
  ...diffMd('## 관장 배틀 난이도 (지난 7일 전체)', S.diff, P.diff),
  ...(S.diffNew.n && S.diffNew.n < S.diff.n ? diffMd(`## 관장 배틀 난이도 (v${DIFF_VER} 뒤 기록만)`, S.diffNew, null) : S.diffNew.n ? [`위 표는 모두 v${DIFF_VER} 뒤 기록.`, ''] : [`v${DIFF_VER} 뒤 기록은 아직 없음.`, '']),
  '## 체육관 트레이너',
  `${v(S.sf.n)}번 · ${S.sf.people}명 · 도전자를 막은 비율 ${v(S.sf.block)}%${dlt(S.sf.block, P.sf.block)}`, '',
  tbl(['도전자', '번', '막음 %'], S.sf.byDf.map(r => [r.k, r.n, r.block])), '',
  '## 미니게임 (장애물 넘기)',
  `${v(S.mg.n)}판 · ${S.mg.people}명 · 한 판 평균 ${v(S.mg.sec)}초 · 평균 ${v(S.mg.phase)}단계 · 최고 기록 갱신 ${v(S.mg.best)}%`,
  `점수: 중앙 ${v(S.mg.score.p50)}${dlt(S.mg.score.p50, P.mg.score.p50)} · 상위 10% ${v(S.mg.score.p90)} · 최고 ${v(S.mg.score.max)} · 콤보 상위 10% ${v(S.mg.combo)}`,
  `골드: 한 판 평균 ${v(S.mg.goldPlay)}G · 한 사람 하루 중앙 ${v(S.mg.dayGold.p50)}G${dlt(S.mg.dayGold.p50, P.mg.dayGold.p50)} · 상위 10% ${v(S.mg.dayGold.p90)}G · 최고 ${v(S.mg.dayGold.max)}G`,
  `한 사람 하루 판 수: 중앙 ${v(S.mg.dayPlays.p50)} · 상위 10% ${v(S.mg.dayPlays.p90)}`, '',
  tbl(['랭크', '판', '점수 중앙', '점수 상위 10%'], S.mg.rank.map(r => [r.k, r.n, r.p50, r.p90])), '',
  tbl(['기술 타입', '판', '점수 중앙'], S.mg.ab.map(r => [r.k, r.n, r.p50])), '',
  '## 미니게임 (진화구슬 키우기)',
  `${v(S.ed.n)}판 · ${S.ed.people}명 · 한 판 평균 ${v(S.ed.sec)}초 · 기술 평균 ${v(S.ed.ab)}번`,
  `점수: 중앙 ${v(S.ed.score.p50)} · 상위 10% ${v(S.ed.score.p90)} · 골드: 한 판 평균 ${v(S.ed.goldPlay)}G (1분에 ${S.ed.sec ? v(Math.round(S.ed.goldPlay / S.ed.sec * 60)) : '-'}G, 장애물 넘기 1분에 ${S.mg.sec ? v(Math.round(S.mg.goldPlay / S.mg.sec * 60)) : '-'}G)`, '',
  '## 미니게임 (포켓몬 탑 쌓기)',
  `${v(S.tw.n)}판 · ${S.tw.people}명 · 한 판 평균 ${v(S.tw.sec)}초 · 기술 평균 ${v(S.tw.ab)}번`,
  `점수: 중앙 ${v(S.tw.score.p50)} · 상위 10% ${v(S.tw.score.p90)} · 골드: 한 판 평균 ${v(S.tw.goldPlay)}G (1분에 ${S.tw.sec ? v(Math.round(S.tw.goldPlay / S.tw.sec * 60)) : '-'}G)`, '',
  ...yaMd('## 특훈 (지난 7일 전체)', S.ya, P.ya),
  ...(S.yaNew.n && S.yaNew.n < S.ya.n ? yaMd(`## 특훈 (v${YA_VER} 뒤 기록만)`, S.yaNew, null) : []),
  '## 골드 (한 사람 하루, 다음 날 올라옴)',
  `${v(S.gold.n)}일치 · ${S.gold.people}명 · 번 골드 중앙 ${v(S.gold.ern.p50)}G (상위 10% ${v(S.gold.ern.p90)}G) · 쓴 골드 중앙 ${v(S.gold.sp.p50)}G (상위 10% ${v(S.gold.sp.p90)}G)`,
  `골드를 쓴 날 ${v(S.gold.spDays)}% · 번 골드 중 쓴 비율 ${v(S.gold.useRate)}%${dlt(S.gold.useRate, P.gold.useRate)} · 하루 끝 잔액 중앙 ${v(S.gold.bal.p50)}G · 상위 10% ${v(S.gold.bal.p90)}G · 최고 ${v(S.gold.bal.max)}G`, '',
  ...(S.gold.src?.length ? [`번 곳 (번 곳 기록이 있는 ${v(S.gold.srcN)}일치 합)`, '', tbl(['번 곳', '골드', '%', '명'], (T => S.gold.src.map(c => [({ mg: '장애물 넘기', drop: '진화구슬 키우기', stack: '탑 쌓기', yact: '특훈', tower: '수련탑', mission: '미니게임 미션', gym: '체육관 도전자 배틀', sf: '체육관 트레이너', promo: '체육관 승급 보상', trgr: '트레이너 등급 보상', ret: '복귀 선물', att: '출석 체크', event: '체육관 이벤트', egg: '알 부화', dex: '도감 새 포켓몬', move: '움직인 거리', etc: '그 밖' })[c.k] || c.k, c.g, T ? Math.round(c.g / T * 1000) / 10 : '-', c.people]))(S.gold.src.reduce((a, c) => a + c.g, 0))), ''] : []),
  tbl(['쓴 곳', '골드', '명'], S.gold.cats.map(c => [({ item: '진화 도구·아이템', field: '필드 소품', fit: '의상', bgm: '배경 음악', gym: '체육관 상점', wage: '트레이너 월급·수당', rv: '출석 보상 회수(11월 몰아받기 되돌림)' })[c.k] || c.k, c.g, c.people])), '',
  `많이 산 것: ${S.gold.items.map(([k, n]) => `${k} ${n}`).join(' · ') || '-'}`, '',
  '## 골드 쌓임 (오래 한 사람 — 기록 전체 기간)',
  `골드 기록 ${v(AC.n)}일치 · ${AC.people}명 · 기록 ${ACC.minD}일 이상 = ${AC.old.length}명. '하루 수입 N일치' = 지금 잔액 ÷ 골드를 번 날 하루 평균 (클수록 모으기만). '기록 밖 차이' = 잔액 변화 − (번 것 − 쓴 것), 0 에서 멀면 addGold·pkGold 에 안 잡히는 길이 있음.`, '',
  tbl(['사람', '기록 일', '첫 잔액', '지금 잔액', '하루 늘어남', '번 골드', '쓴 골드', '쓴 %', '하루 수입 N일치', '최근 4주 오른 주', '기록 밖 차이'], AC.old.map((p, i) => ['사람 ' + String.fromCharCode(65 + i), p.days, p.b0, p.b1, p.perDay, p.E, p.Sp, p.use, p.xDay, `${p.up}/${Math.min(4, p.wks - 1)}`, p.gap])), '',
  '주별 (오래 한 사람만, 주 = 월요일 시작):', '',
  tbl(['주', '명', '주 끝 잔액 중앙', '번 골드 합', '쓴 골드 합', '쓴 %'], AC.weeks.map(w => [w.w, w.people, w.bal, w.e, w.s, w.use])), '',
  AC.pile.length ? `쌓이기만 하는 사람: ${AC.pile.length}명 (잔액 > 하루 수입 ${ACC.dayX}일치 · 쓴 비율 < ${ACC.use}% · 잔액 늘어남)` : `쌓이기만 하는 사람: 없음 (기준: 잔액 > 하루 수입 ${ACC.dayX}일치 · 쓴 비율 < ${ACC.use}% · 잔액 늘어남)`, '',
  '## 지역 알 (주운 곳 — 시·군 이름만, 좌표 없음)',
  `${v(S.egg.n)}개 · ${S.egg.people}명 · 어디서: ${S.egg.src.map(([k, n, p]) => `${k} ${v(n)}(${p}%)`).join(' · ') || '-'}`,
  '토박이 % = 그 알 가운데 시·군·도 토박이로 나온 비율 (목표: 낯선 곳 약 30%, 평소 약 5%).', '',
  tbl(['도', '알', '명', '낯선 곳 %', '토박이 % (낯선 곳)', '토박이 % (평소)', '명소 %', '이벤트 %'], S.egg.reg.map(r => [r.k, r.n, r.people, r.aw, r.natAw, r.natHm, r.lm, r.ev])), '',
  '사람 많은 시·군·구 (광역시는 구 단위, 3명 이상만, 이번 주 이벤트 찾을 곳):', '',
  tbl(['시·군', '명', '알', '낯선 곳 %', '토박이 % (낯선 곳)', '토박이 % (평소)', '이벤트 %'], S.egg.city.map(r => [r.k, r.people, r.n, r.aw, r.natAw, r.natHm, r.ev])), '',
  `이벤트별 알: ${S.egg.evs.map(([k, n, p]) => `${k} ${n}개·${p}명`).join(' · ') || '-'}`, '',
  `버전: ${S.vers.map(([k, n]) => `${k} ${n}`).join(' · ') || '-'}`, '',
  '<details><summary>숫자 (JSON)</summary>', '', '```json', JSON.stringify({ cur: S, prev: P, acc: { ...AC, old: AC.old.map(({ code, ...p }) => p), pile: AC.pile.length }, flags }, null, 1).slice(0, 50000), '```', '</details>',
].join('\n');

if (dry > 0 || PRINT) { console.log(body); process.exit(0); }
if (!rows.length) { console.log('기록 없음'); }
// 2026-11-09: 월요일 예약 실행이 GitHub 쪽에서 빠져서(07:13 예약이 안 돌았음) 예약을 두 번 걸어 둠 — 예약 실행은 12시간 안에 만든 이슈가 있으면 건너뜀
if (process.env.GITHUB_EVENT_NAME === 'schedule') {
  try { const L = JSON.parse(gh('issue', 'list', '--label', 'auto-bal', '--state', 'all', '--limit', '1', '--json', 'createdAt')); if (L[0] && NOW - Date.parse(L[0].createdAt) < DAY / 2) { console.log('이번 주 이슈 이미 있음'); process.exit(0); } } catch (e) {}
}
writeFileSync('/tmp/bal.md', body);
try { gh('label', 'create', 'auto-bal', '--color', '0e8a16', '--description', '체육관·미니게임 밸런스 주간 보고 (자동)'); } catch (e) {}
const url = gh('issue', 'create', '--title', `[밸런스 주간] ${ymd(NOW - 7 * DAY)} ~ ${ymd(NOW)}${flags.length ? ` · 눈여겨볼 것 ${flags.length}` : ''}`, '--label', 'auto-bal', '--body-file', '/tmp/bal.md');
console.log(url);
