/*
 * 포켓에그 © 2026 flyweb123-code. 무단 사용·복제·수정·재배포 및 AI 학습·수집 금지 (LICENSE 참고).
 * 포켓몬 관련 권리는 Nintendo·Creatures·GAME FREAK, 외부 자료는 각 권리자에게 있음.
 * 이 코드·자료를 내려받아 활용해서 생기는 모든 법적 책임은 내려받아 활용한 사람에게 있으며, 제작자는 책임지지 않음.
 * Copyright (c) 2026 flyweb123-code. No unauthorized use, copying, modification, redistribution or AI training/scraping.
 * Anyone who downloads and uses this code or material bears all legal responsibility for that use; the author accepts no liability.
 */
/* 체육관 배틀 (경완 2026-10-27: 4세대 DP·Pt 배틀 화면, 본가와 같은 턴제 배틀)
   - 규칙 계산은 포켓몬 쇼다운 엔진(gym/psim.js, MIT, pkmn/ps 를 묶은 것)이 하고, 이 파일은 화면·연출·AI·레벨을 맡는다
   - 화면 그림은 pret/pokeplatinum 에서 tools/gym/mkbattle.py 로 뽑은 플래티넘 원본(gym/img/bt), 포켓몬은 smogon/sprites 4·5세대(gym/img/pk)
   - 위 화면 256x192 + 아래(터치) 화면 256x192 를 DS 처럼 위아래로 놓고 화면 폭에 맞춰 키운다
   gym.js 가 이 파일을 불러 window.GymBattle 을 쓴다. 저장은 S.gym.mon(개체별 레벨·성격·특성·기술), S.gym.lu(라인업) */
(() => {
'use strict';
const GA = window.GA, { sfx, esc } = GA;
const SPECIES = GA.SPECIES, TYPE_KO = GA.TYPE_KO, S = GA.S;
const IMG = 'gym/img/';
const trSrc = k => window.Gym?.k?.trSrc?.(k) || `${IMG}tr/${k}.png${k === 'leader_flannery' ? '?v=2' : ''}`;
/* v25.08 경완 '더블 배틀 시연 얼굴 띠에서 npc 하단 잘림': 얼굴 띠 .mug 는 허리 아래를 띠 밖으로 잘라 보여 주는데(margin-bottom -42px), 쌍둥이처럼 키 작은 그림(위 빈칸 20줄 넘음)은 잘리지 않게 아래까지 */
function mugFit(el, u) { if (!el) return; const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data; let y0 = 0; find: for (; y0 < im.height; y0++) for (let i = 0; i < im.width; i++) if (d[(y0 * im.width + i) * 4 + 3] > 8) break find; if (y0 > im.height * .25) el.style.marginBottom = '0px'; } catch (e) {} }; im.src = u; }
/* v21.89 DBK Animated Trainer Intros: 이름 있는 관장·사천왕·챔피언은 움직이는 등장 그림 (가로 띠, 한 칸=h×h, 1.5초에 한 번 재생) */
const TR_ANI = {"champion_cynthia":[22,79,"CHAMPION_Cynthia"],"champion_steven":[11,76,"CHAMPION_Steven"],"champion_wallace":[13,75,"LEADER_Wallace"],"elite_four_aaron":[11,88,"ELITEFOUR_Aaron"],"elite_four_bertha":[3,80,"ELITEFOUR_Bertha"],"elite_four_bruno":[19,80,"ELITEFOUR_Bruno"],"elite_four_flint":[11,80,"ELITEFOUR_Flint"],"elite_four_lance":[9,78,"ELITEFOUR_Lance"],"elite_four_lucian":[6,80,"ELITEFOUR_Lucian"],"hg_blaine":[7,82,"LEADER_Blaine"],"hg_brock":[7,59,"LEADER_Brock"],"hg_bruno2":[19,80,"ELITEFOUR_Bruno"],"hg_erika":[10,72,"LEADER_Erika"],"hg_koga2":[9,86,"LEADER_Koga"],"hg_lance":[9,78,"ELITEFOUR_Lance"],"hg_misty":[11,84,"LEADER_Misty"],"hg_sabrina":[20,84,"LEADER_Sabrina"],"hg_surge":[15,81,"LEADER_Surge"],"leader_blaine":[7,82,"LEADER_Blaine"],"leader_brawly":[11,77,"LEADER_Brawly"],"leader_brock":[7,59,"LEADER_Brock"],"leader_byron":[14,81,"LEADER_Byron"],"leader_candice":[8,90,"LEADER_Candice"],"leader_erika":[10,72,"LEADER_Erika"],"leader_fantina":[17,89,"LEADER_Fantina"],"leader_flannery":[14,87,"LEADER_Flannery"],"leader_gardenia":[14,75,"LEADER_Gardenia"],"leader_giovanni":[5,80,"LEADER_Giovanni"],"leader_juan":[14,75,"LEADER_Juan"],"leader_koga":[9,86,"LEADER_Koga"],"leader_lt_surge":[15,81,"LEADER_Surge"],"leader_maylene":[14,75,"LEADER_Maylene"],"leader_misty":[11,84,"LEADER_Misty"],"leader_norman":[8,74,"LEADER_Norman"],"leader_roark":[12,76,"LEADER_Roark"],"leader_roxanne":[11,68,"LEADER_Roxanne"],"leader_sabrina":[20,84,"LEADER_Sabrina"],"leader_volkner":[8,78,"LEADER_Volkner"],"leader_wake":[16,79,"LEADER_Wake"],"leader_wallace":[13,75,"LEADER_Wallace"],"leader_wattson":[17,73,"LEADER_Wattson"],"leader_winona":[17,78,"LEADER_Winona"],"red":[7,69,"POKEMONTRAINER_Red"]};   /* 필드 그림(걷기)이 있는 43명만 (경완 2026-11-12) */
function trAni(el, k) { const a = TR_ANI[k]; if (!a) return null; const [n, h, f] = a; Object.assign(el.style, { backgroundImage: `url(${IMG}dbk/tr/${f}.png)`, width: h + 'px', height: h + 'px', backgroundSize: `${n * h}px ${h}px`, backgroundPosition: '0 0', marginLeft: (80 - h) / 2 + 'px', marginTop: (80 - h) + 'px' }); return a; }
async function trPlay(el, a) { if (!a) return; const [n, h] = a, d = 1500 / n; for (let i = 1; i < n; i++) { await wait(d); if (!B) return; el.style.backgroundPosition = `${-i * h}px 0`; } }
const VER = ((document.currentScript && document.currentScript.src.match(/[?&]v=([^&]+)/)) || [])[1] || '';
const wait = ms => new Promise(r => setTimeout(r, ms));
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = L => L[Math.floor(Math.random() * L.length)];

// ---------- 한국어 조사 ----------
const jong = w => { const c = String(w || '').trim().slice(-1); const k = c.charCodeAt(0); if (k >= 0xac00 && k <= 0xd7a3) return (k - 0xac00) % 28; if (/[013678]/.test(c)) return 1; if (/[a-zA-Z]/.test(c)) return /[lmnr]/i.test(c) ? 1 : 0; return 0; };
const J = (w, a, b) => w + (jong(w) ? a : b);
const eun = w => J(w, '은', '는'), iga = w => J(w, '이', '가'), eul = w => J(w, '을', '를'), wa = w => J(w, '과', '와');

// ---------- 데이터 (기술·특성·성격·배울 기술: gym/data.json, tools/gym/mkdata.js) ----------
let FA = {};   /* v16.93 경완: 650~1025 앞모습 PixelLab 움직이는 그림 (gym/img/pk/fa, 칸 수 또는 [칸 수, 칸 크기]) */
let D = null, EGG = {}, AB_D = {}, MVI = null, FEM = new Set(), ANIM = {}, FMA = {}, MFX = {}, dataP = null, RFA = {};   /* RFA: 지역 폼 쇼다운 id → 배틀 그림 (gym/img/pk/rf, v15.93) */
const getJ = u => fetch(`${u}?v=${VER}`).then(r => r.ok ? r.json() : null).catch(() => null);
function loadData() {
  return dataP || (dataP = Promise.all([
    fetch(`gym/data.json?v=${VER}`).then(r => { if (!r.ok) throw new Error('data'); return r.json(); }),
    getJ(`${IMG}pk/fem.json`), getJ(`${IMG}pk/anim.json`), getJ('gymb/mvfx.json'), getJ('gym/desc.json'), getJ(`${IMG}pk/fm/fm.json`), getJ(`${IMG}pk/rf/rf.json`), getJ(`${IMG}pk/fa/fa.json`), getJ('gym/egg.json'), getJ(`${IMG}pk/bwa.json`), getJ(`${IMG}pk/off.json`), getJ(`${IMG}pk/gm/gm.json?`)
    , evyLoad()
  ]).then(([d, fem, an, fx, ds, fm, rf, fa, eg, bw, off, gmj]) => { BWA = bw || {}; GMJ = gmj && !gmj.then ? gmj : {}; SOFF = off || {}; EGG = eg || {}; FA = fa || {}; FMA = fm || {}; RFA = rf || {}; for (const [k, v] of Object.entries(RFA)) FMA[k] = [v[2], v[3], 0, v[4] ? [[1, 15, 0, 0]] : [], 0, []]; D = d; AB_D = { ...AB_D2, ...(ds?.ab || {}) }; MVI = new Map(d.mv.map((m, i) => [m[0], i])); FEM = new Set(fem || []); ANIM = an || {}; MFX = fx || {}; mfxAdd(); mgStAdd(); zcAdd(); tpAdd(); mgthLoad(); try { fmMig(); } catch (e) {} }).catch(e => { dataP = null; throw e; }));
}
let simP = null;
let TW_BST = null;   /* 경완 '포켓로그처럼 바꿔주고 바로 본게임 배포해': 수련탑 지난 층이 끝날 때 나와 있던 내 포켓몬의 능력치 변화(랭크) {p|p2: {pid, b}} — 다음 층에 같은 포켓몬이 내보낸 채로 이어지면 그대로, 교체·기절이면 없어짐 */
const loadSim = () => window.PSim ? Promise.resolve() : simP || (simP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = `gym/psim.js?v=${VER}`; s.onload = () => window.PSim ? ok() : no(new Error('sim')); s.onerror = () => { simP = null; no(new Error('sim')); }; document.head.appendChild(s); }));
let splP = null;   // 기술 파티클 엔진 (gymb/spl.js)
let essP = null;   // 5세대 이후 기술 연출 재생기 (gymb/essfx.js)
const loadEss = () => window.GymEss ? Promise.resolve() : essP || (essP = new Promise(ok => { const s = document.createElement('script'); s.src = `gymb/essfx.js?v=${VER}`; s.onload = ok; s.onerror = () => { essP = null; ok(); }; document.head.appendChild(s); }));
// 경완 2026-11-12 '응 다 반영해줘': 플래티넘 원본 연출이 없는 5세대 이후 기술은 Gen 9 Move Animation Project(Essentials) 연출·효과음으로. 상대가 쓸 땐 상대용 연출이 있으면 그것(아래 포켓몬을 '쓰는 쪽' 자리로 그려 둠), 없으면 같은 연출을 방향만 뒤집음 (원본 pbAnimation 그대로)
/* v24.59 경완 '기술 효과 상단바에 거울로 비치는 거 이상해, 그냥 연장시켜 잘린 부분 끝까지 나오게': 위 화면 위 상태 막대 자리 높이(위 화면 안 px) — 효과 판을 그만큼 위로 늘려 그대로 이어 그림 */
const extUp = () => el?.classList.contains('mob') ? Math.round(parseFloat(el.style.getPropertyValue('--st')) / (parseFloat(el.style.getPropertyValue('--k')) || 1)) || 0 : 0;
const extCv = (c, w, h, sc) => { const X = extUp(); if (c.height !== h + X * sc) { c.width = w; c.height = h + X * sc; } c.style.top = -X + 'px'; c.style.height = 192 + X + 'px'; c.dataset.ex = X * sc; return X * sc; };
async function essFx(s, id, fl) {
  await Promise.race([loadEss(), wait(1500)]); const E = window.GymEss; if (!E || !B) return false;
  const k = await Promise.race([E.has(id), wait(1500).then(() => 0)]); if (!k) return false;
  const J = await Promise.race([E.get(id), wait(2500).then(() => null)]); if (!J || !B) return false;
  const o = other(s), opp = s[0] === 'e', useO = opp && J.o, A = useO ? J.o : J.m; if (!A) return false;
  const top = $b('.bt-top'); let bk = $b('.bt-essb'), fr = $b('.bt-essf');
  if (!bk) { bk = document.createElement('canvas'); bk.className = 'bt-essb'; bk.width = 512; bk.height = 384; top.insertBefore(bk, $b('.bt-mw.e')); }
  if (!fr) { fr = document.createElement('canvas'); fr.className = 'bt-essf'; fr.width = 512; fr.height = 384; $b(SEL('mw', 'p')).after(fr); }
  const side = sd => { const m = monEl(sd), c = m?.querySelector('.clip'); return { el: c || m, img: c?.querySelector('img'), pan: panOf(sd) }; };
  const ex = extCv(bk, 512, 384, 2); extCv(fr, 512, 384, 2);
  const U = side(useO ? o : s), T = side(useO ? s : o), X = B.act[s];
  el.classList.add('essp'); bk.style.filter = fr.style.filter = fl || '';
  try { await E.play({ top, back: bk, front: fr, user: U, target: T, A, speed: B.fast ? 1 / .6 : 1, alive: () => !!B, ext: ex, cry: () => { try { if (X) GA.cry?.(X.sp, 0, 1, CRY_K); } catch (e) {} } }); }
  catch (e) { console.error(e); }
  el.classList.remove('essp'); bk.style.filter = fr.style.filter = ''; return true;
}
const loadSpl = () => window.GymSPL ? Promise.resolve() : splP || (splP = new Promise(ok => { const s = document.createElement('script'); s.src = `gymb/spl.js?v=${VER}`; s.onload = ok; s.onerror = () => { splP = null; ok(); }; document.head.appendChild(s); }));
const mvOf = id => D.mv[MVI.get(id)];   // [id, 이름, 타입, 분류(0 물리 1 특수 2 변화), 위력, 명중, PP, 우선도, 설명]
// v21.89 배틀 기믹 ([DBK] Z-Power·Dynamax): Z기술·다이맥스 기술 한국어 이름
const GMV_KO = { breakneckblitz: '울트라대시어택', alloutpummeling: '전력무쌍격렬권', supersonicskystrike: '파이널다이브클래시', aciddownpour: '애시드포이즌딜리트', tectonicrage: '라이징랜드오버', continentalcrush: '월즈엔드폴', savagespinout: '절대포식회전참', neverendingnightmare: '무한암야로의유인', corkscrewcrash: '초월나선연격', infernooverdrive: '다이내믹풀플레임', hydrovortex: '슈퍼아쿠아토네이도', bloomdoom: '블룸샤인엑스트라', gigavolthavoc: '스파킹기가볼트', shatteredpsyche: '맥시멈사이브레이커', subzeroslammer: '레이징지오프리즈', devastatingdrake: '얼티메이트드래곤번', blackholeeclipse: '블랙홀이클립스', twinkletackle: '러블리스타임팩트',
  catastropika: '필살피카슛', '10000000voltthunderbolt': '1000만볼트', stokedsparksurfer: '라이트닝서프라이드', extremeevoboost: '나인이볼부스트', pulverizingpancake: '진심의진심펀치', genesissupernova: '오리진즈슈퍼노바', sinisterarrowraid: '섀도애로우즈스트라이크', maliciousmoonsault: '하이퍼다크크러셔', oceanicoperetta: '바다의심포니', guardianofalola: '가디언데로우라', soulstealing7starstrike: '칠성탈혼퇴', splinteredstormshards: '래디컬엔드', letssnuggleforever: '꼬옥꼬옥놀자', clangoroussoulblaze: '브레이징소울비트', searingsunrazesmash: '선샤인스매셔', menacingmoonrazemaelstrom: '문라이트블래스터', lightthatburnsthesky: '하늘을태우는멸망의빛',
  maxstrike: '다이어택', maxknuckle: '다이너클', maxairstream: '다이제트', maxooze: '다이애시드', maxquake: '다이어스', maxrockfall: '다이록', maxflutterby: '다이웜', maxphantasm: '다이할로우', maxsteelspike: '다이스틸', maxflare: '다이번', maxgeyser: '다이스트림', maxovergrowth: '다이그래스', maxlightning: '다이썬더', maxmindstorm: '다이사이코', maxhailstorm: '다이아이스', maxwyrmwind: '다이드라군', maxdarkness: '다이아크', maxstarfall: '다이페어리', maxguard: '다이월',
  gmaxvinelash: '거다이편타', gmaxwildfire: '거다이전화', gmaxcannonade: '거다이포격', gmaxbefuddle: '거다이분진', gmaxvoltcrash: '거다이만뢰', gmaxgoldrush: '거다이금화', gmaxchistrike: '거다이회심격', gmaxterror: '거다이환영', gmaxresonance: '거다이선율', gmaxcuddle: '거다이포옹', gmaxreplenish: '거다이재생', gmaxmalodor: '거다이악취', gmaxmeltdown: '거다이융해', gmaxdrumsolo: '거다이난타', gmaxfireball: '거다이화염구', gmaxhydrosnipe: '거다이저격', gmaxoneblow: '거다이일격', gmaxrapidflow: '거다이연격', gmaxwindrage: '거다이폭풍', gmaxgravitas: '거다이천도', gmaxstonesurge: '거다이암진', gmaxvolcalith: '거다이분석', gmaxtartness: '거다이산격', gmaxsweetness: '거다이감로', gmaxsandblast: '거다이사진', gmaxstunshock: '거다이감전', gmaxcentiferno: '거다이백화', gmaxsmite: '거다이천벌', gmaxsnooze: '거다이수마', gmaxfinale: '거다이단원', gmaxsteelsurge: '거다이강철진', gmaxdepletion: '거다이감쇠', gmaxfoamburst: '거다이거품' };
let GMJ = {};   // gym/img/pk/gm/gm.json {쇼다운 폼 id: [번호, 이름, 비트 32 앞 1 뒤 2 이로치 4 뒤 이로치]} 메가·거다이맥스 움직이는 그림
/* v28.95 경완 '거다이맥스 하고나서 기술 물음표 누르면 이전 기술 설명 나오는 오류': 다이맥스·거다이맥스·Z기술 설명 (D.mv 에 없음 → moveInfo 가 원래 기술 설명을 보였음) */
const GMV_D = { maxstrike: '상대의 스피드를 떨어뜨린다.', maxknuckle: '같은 편의 공격이 올라간다.', maxairstream: '같은 편의 스피드가 올라간다.', maxooze: '같은 편의 특수공격이 올라간다.', maxquake: '같은 편의 특수방어가 올라간다.', maxrockfall: '날씨를 모래바람으로 바꾼다.', maxflutterby: '상대의 특수공격을 떨어뜨린다.', maxphantasm: '상대의 방어를 떨어뜨린다.', maxsteelspike: '같은 편의 방어가 올라간다.', maxflare: '날씨를 쾌청으로 바꾼다.', maxgeyser: '날씨를 비로 바꾼다.', maxovergrowth: '발밑을 그래스필드로 만든다.', maxlightning: '발밑을 일렉트릭필드로 만든다.', maxmindstorm: '발밑을 사이코필드로 만든다.', maxhailstorm: '날씨를 싸라기눈으로 바꾼다.', maxwyrmwind: '상대의 공격을 떨어뜨린다.', maxdarkness: '상대의 특수방어를 떨어뜨린다.', maxstarfall: '발밑을 미스트필드로 만든다.', maxguard: '상대의 공격을 모두 막아 낸다. 다이맥스 기술도 막는다.',
  gmaxvinelash: '4턴 동안 풀 타입이 아닌 상대 포켓몬에게 매 턴 데미지를 준다.', gmaxwildfire: '4턴 동안 불꽃 타입이 아닌 상대 포켓몬에게 매 턴 데미지를 준다.', gmaxcannonade: '4턴 동안 물 타입이 아닌 상대 포켓몬에게 매 턴 데미지를 준다.', gmaxvolcalith: '4턴 동안 바위 타입이 아닌 상대 포켓몬에게 매 턴 데미지를 준다.', gmaxbefuddle: '상대를 독·마비·잠듦 중 하나로 만든다.', gmaxvoltcrash: '상대를 마비시킨다.', gmaxgoldrush: '상대를 혼란시키고, 배틀이 끝나면 돈을 받는다.', gmaxchistrike: '같은 편의 공격이 급소에 맞기 쉬워진다.', gmaxterror: '상대가 도망치거나 교체할 수 없게 된다.', gmaxresonance: '5턴 동안 오로라베일로 받는 데미지를 줄인다.', gmaxcuddle: '성별이 다른 상대를 헤롱헤롱하게 만든다.', gmaxreplenish: '먹은 나무열매를 되찾을 때가 있다.', gmaxmalodor: '상대를 독 상태로 만든다.', gmaxmeltdown: '상대가 같은 기술을 연속으로 쓸 수 없게 만든다.', gmaxdrumsolo: '상대의 특성에 상관없이 공격할 수 있다.', gmaxfireball: '상대의 특성에 상관없이 공격할 수 있다.', gmaxhydrosnipe: '상대의 특성에 상관없이 공격할 수 있다.', gmaxoneblow: '방어 같은 기술을 무시하고 공격할 수 있다.', gmaxrapidflow: '방어 같은 기술을 무시하고 공격할 수 있다.', gmaxwindrage: '상대의 리플렉터·빛의장막 같은 벽과 필드를 없앤다.', gmaxgravitas: '5턴 동안 중력을 강하게 만든다.', gmaxstonesurge: '상대 진영에 뾰족한 바위(스텔스록)를 흩뿌린다.', gmaxtartness: '상대의 회피율을 떨어뜨린다.', gmaxsweetness: '같은 편의 상태 이상을 고친다.', gmaxsandblast: '4~5턴 동안 상대를 모래 소용돌이에 가둔다.', gmaxcentiferno: '4~5턴 동안 상대를 불꽃 소용돌이에 가둔다.', gmaxstunshock: '상대를 독이나 마비 상태로 만든다.', gmaxsmite: '상대를 혼란시킨다.', gmaxsnooze: '상대를 졸리게 해서 다음 턴에 잠들게 한다.', gmaxfinale: '같은 편의 HP를 회복한다.', gmaxsteelsurge: '상대 진영에 강철 가시를 깔아 둔다.', gmaxdepletion: '상대가 마지막에 쓴 기술의 PP를 줄인다.', gmaxfoamburst: '상대의 스피드를 크게 떨어뜨린다.',
  stokedsparksurfer: '상대를 마비시킨다.', extremeevoboost: '모든 능력이 크게 올라간다.', genesissupernova: '발밑을 사이코필드로 만든다.', guardianofalola: '상대의 HP를 크게 깎는다.', splinteredstormshards: '발밑의 필드를 없앤다.', clangoroussoulblaze: '자신의 모든 능력이 올라간다.', searingsunrazesmash: '상대의 특성에 상관없이 공격할 수 있다.', menacingmoonrazemaelstrom: '상대의 특성에 상관없이 공격할 수 있다.', lightthatburnsthesky: '공격과 특수공격 중 높은 쪽으로, 특성에 상관없이 공격한다.', '10000000voltthunderbolt': '급소에 맞기 쉽다.' };
const gmvDesc = (id, d0) => { const PS = window.PSim?.Dex?.moves, g = GMV_D[id] || '';
  if (/^max|^gmax/.test(id)) return (/^gmax/.test(id) ? '거다이맥스한 포켓몬만 쓰는 특별한 기술. ' : id === 'maxguard' ? '' : '다이맥스한 포켓몬의 기술. ') + g;
  if (/^z/.test(id) && mvOf(id.slice(1))) { const zm = PS?.get(id.slice(1))?.zMove || {}, bo = Object.entries(zm.boost || {}).map(([k, v]) => `${STAT_KO[k] || k}${v > 1 ? ' ' + v + '랭크' : ''}`).join('·');   /* 변화 기술 Z = 원래 효과 + Z파워 덤 */
    const ex = bo ? `${bo}${/[가-힣]$/.test(bo) && (bo.charCodeAt(bo.length - 1) - 0xac00) % 28 ? '이' : '가'} 올라간다` : { heal: 'HP가 모두 회복된다', clearnegativeboost: '떨어진 능력이 원래대로 돌아온다', crit2: '급소에 맞기 쉬워진다', redirect: '상대의 공격을 끌어모은다', healreplacement: '다음에 나오는 포켓몬의 HP가 모두 회복된다', curse: '고스트 타입이면 HP가 모두, 아니면 공격이 올라간다' }[zm.effect] || '';
    return `${mvOf(id.slice(1))[8] || ''}${ex ? ` Z파워로 ${ex}.` : ''}`; }
  return id === 'extremeevoboost' ? 'Z파워로 ' + g : `Z파워로 전력을 다해 공격한다.${g ? ' ' + g : ''}`; };
/* 경완 '배틀 기술 중에 영어로 나오는 오류가 있는 기술들이 있는 것 같아': data.json 기술 표에 없는 기술(PP 가 다 떨어지면 나오는 발버둥 등)이 영어 id 로 나오던 것 */
const MV_KO3 = { struggle: '발버둥', '10000000voltthunderbolt': '1000만볼트', barrage: '구슬던지기', boneclub: '뼈다귀치기', burnup: '불태우기', celebrate: '축하', cut: '풀베기', eggbomb: '알폭탄', eternabeam: '무한다이빔', freezeshock: '프리즈볼트', holdback: '적당히손봐주기', holdhands: '손을잡다', iceburn: '콜드플레어', jumpkick: '점프킥', magnetbomb: '마그넷봄', mirrorshot: '미러숏', needlearm: '바늘팔', sharpen: '각지기', spiderweb: '거미집', spikecannon: '가시대포', steamroller: '하드롤러', recharge: '반동' };
const mvKo = id => mvOf(id)?.[1] || GMV_KO[id] || MV_KO3[id] || (/^z/.test(id) && mvOf(id.slice(1)) ? 'Z' + mvOf(id.slice(1))[1] : id);
const NATS = () => Object.keys(D.nt);
const natKo = n => D.nt[n]?.[0] || n;
const AB_KO2 = { dragonize: '드래곤스킨', megasol: '메가솔라', piercingdrill: '관통드릴', eelevate: '천정부지', firemane: '불꽃의갈기', spicyspray: '하바네로분출', aerilate: '스카이스킨', asoneglastrier: '혼연일체', asonespectrier: '혼연일체', deltastream: '델타스트림', desolateland: '끝의대지', primordialsea: '시작의바다', embodyaspectcornerstone: '면영활성', embodyaspecthearthflame: '면영활성', embodyaspectteal: '면영활성', embodyaspectwellspring: '면영활성', mindseye: '심안', neuroforce: '브레인포스', parentalbond: '부자유친', teraformzero: '제로포밍', terashell: '테라셸' };   /* v21.30: 데이터에 없던 특성 한국어 이름 */
/* 경완 2026-11-13 '메가진화 특성 빠진 것': 레전드 Z-A 메가 특성 + desc.json 에 없던 메가 특성 설명 */
const AB_D2 = { aerilate: '노말타입의 기술이 비행타입이 된다. 위력이 조금 올라간다.', parentalbond: '부모와 자식 2마리로 2번 공격할 수 있다.', dragonize: '노말타입의 기술이 드래곤타입이 된다. 위력이 조금 올라간다.', megasol: '날씨와 상관없이 맑음일 때처럼 기술을 쓸 수 있다.', piercingdrill: '접촉하는 기술은 상대가 방어하고 있어도 뚫고 대미지를 준다.', eelevate: '땅에서 떠 땅타입 기술을 받지 않는다. 상대를 쓰러뜨리면 가장 높은 능력이 올라간다.', firemane: '불꽃타입 기술의 위력이 올라간다.', spicyspray: '공격을 받으면 상대를 화상 상태로 만든다.' };
const abKo = a => D.ab[a] || AB_KO2[a] || a;
const STAT_KO = { hp: 'HP', atk: '공격', def: '방어', spa: '특수공격', spd: '특수방어', spe: '스피드', accuracy: '명중률', evasion: '회피율' };

// ---------- 레벨 ----------
// 기본 레벨은 개체 랭크로 (경완 기획: 개체값 랭크별 기본 레벨). 최대 100
const BASE_LV = { S: 30, A: 25, B: 20, C: 16, D: 12, E: 8, F: 5 };
const LV_MAX = 100;
// 성장 속도별 레벨 n 까지 필요한 경험치 (본가 공식, PokeAPI growth_rate id: 1 느림 2 보통 3 빠름 4 약간 느림 5 불규칙 6 변동)
function xpAt(g, n) {
  if (n <= 1) return 0; const c = n ** 3;
  switch (g) {
    case 1: return Math.floor(5 * c / 4);
    case 3: return Math.floor(4 * c / 5);
    case 4: return Math.max(0, Math.floor(6 / 5 * c - 15 * n * n + 100 * n - 140));
    case 5: return n <= 50 ? Math.floor(c * (100 - n) / 50) : n <= 68 ? Math.floor(c * (150 - n) / 100) : n <= 98 ? Math.floor(c * Math.floor((1911 - 10 * n) / 3) / 500) : Math.floor(c * (160 - n) / 100);
    case 6: return n <= 15 ? Math.floor(c * (Math.floor((n + 1) / 3) + 24) / 50) : n <= 36 ? Math.floor(c * (n + 14) / 50) : Math.floor(c * (Math.floor(n / 2) + 32) / 50);
    default: return c;
  }
}
const growth = sp => D.sp[sp]?.g || 2;
// 개체마다 정해지는 난수 (같은 개체는 늘 같은 성격·특성·기술)
const abNorm = sp => { const o = D.sp[sp]; if (!o) return ['noability']; const L = (o.ab || []).filter(a => a !== o.h); return L.length ? L : o.ab || ['noability']; };
const HA_RATE = .05;   // 숨겨진 특성 5% (경완 2026-10-31: 종의 숨특 칸 때문에 많아 보였던 것 → 다시 5%)
const hiddenRoll = k => seeded(k)() < HA_RATE;
const seeded = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1e6) / 1e6; }; };
// 레벨 lv 까지 레벨업으로 배우는 기술 (진화 기술 0 포함, 최근 것 우선)
function lvMoves(sp, lv) { const L = D.sp[sp]?.lv || [], out = []; for (let i = 0; i < L.length; i += 2) if (L[i] <= lv) out.push([L[i], L[i + 1]]); return out; }
// 개체별 기술 4개: 본가 야생처럼 최근에 배운 기술 위주지만 개체마다 조금씩 다르게. 공격 기술이 최소 2개(있으면)
function pickMoves(sp, lv, r) {
  const L = lvMoves(sp, lv).map(([l, i]) => i).filter((v, k, a) => a.lastIndexOf(v) === k); if (!L.length) return ['tackle'];
  const w = L.map((_, k) => 1 + (k / L.length) * 4), take = [];
  while (take.length < Math.min(4, L.length)) { let t = r() * w.reduce((a, b) => a + b, 0), k = 0; while (t > w[k]) t -= w[k++]; if (!take.includes(L[k])) take.push(L[k]); w[k] = 0; if (w.every(x => !x)) break; }
  const atk = i => D.mv[i][3] !== 2;
  const pool = L.filter(i => atk(i) && !take.includes(i)).reverse();
  while (take.filter(atk).length < 2 && pool.length) { const k = take.findIndex(i => !atk(i)); if (k < 0) break; take[k] = pool.shift(); }
  if (!take.some(atk)) take[0] = MVI.get('tackle');
  return take.map(i => D.mv[i][0]);
}
// 실전 기술 배치 (경완 2026-10-29 '난이도가 레벨뿐 아니라 실전 기술 배치·운용까지'): tier 1 = 레벨업 기술 중 자속·견제·변화기 하나, tier 2 = 기술머신·알 기술까지 넣고 능력치 올리기·선공기도
const MV_BAD = new Set('hyperbeam gigaimpact blastburn hydrocannon frenzyplant rockwrecker roaroftime selfdestruct explosion memento finalgambit healingwish lunardance focuspunch dreameater lastresort synchronoise futuresight doomdesire skullbash skyattack razorwind solarbeam solarblade meteorbeam belch steelbeam mindblown naturalgift fling snore spitup present magnitude return frustration trumpcard spitup beatup counter mirrorcoat metalburst bide endeavor painsplit perishsong destinybond grudge steelroller burnup doubleshock'.split(' '));
const MV_FIX = { seismictoss: 70, nightshade: 70, superfang: 60, dragonrage: 40, sonicboom: 20 };
const MV_SETUP = { swordsdance: 0, dragondance: 0, bulkup: 0, howl: 0, honeclaws: 0, shiftgear: 0, coil: 0, nastyplot: 1, calmmind: 1, quiverdance: 1, tailglow: 1, geomancy: 1, workup: -1, growth: 1 };
const MV_STAT = { thunderwave: 3, willowisp: 3, toxic: 3, spore: 5, sleeppowder: 4, hypnosis: 2, yawn: 2, glare: 3, stunspore: 2, stealthrock: 2, leechseed: 2, recover: 3, roost: 3, softboiled: 3, slackoff: 3, synthesis: 2, moonlight: 2, morningsun: 2, milkdrink: 3, shoreup: 3, substitute: 1, reflect: 1, lightscreen: 1, taunt: 1, encore: 1, trickroom: 0 };
const MV_2T = new Set('dig fly bounce dive phantomforce shadowforce skydrop solarbeam'.split(' '));   // 두 턴 기술
const MV_PRIO = new Set('extremespeed aquajet machpunch bulletpunch iceshard shadowsneak suckerpunch quickattack vacuumwave accelerock jetpunch firstimpression'.split(' '));
function smartMoves(sp, lv, tier, r) {
  const o = D.sp[sp]; if (!o) return pickMoves(sp, lv, r);
  const bs = SPECIES[sp]?.bs || [60, 60, 60, 60, 60, 60], phys = bs[1] >= bs[3], tys = SPECIES[sp]?.t || [];
  let ids = lvMoves(sp, lv).map(([l, i]) => i); if (tier >= 2) ids = ids.concat(o.tm || [], o.ex || []);
  ids = [...new Set(ids)].filter(i => D.mv[i] && !MV_BAD.has(D.mv[i][0]));
  const pw = i => { const m = D.mv[i]; if (m[3] === 2) return 0; const fx = MV_FIX[m[0]], bp = fx || m[4] || 0; if (!bp) return 0; return bp * ((m[5] || 100) / 100) ** 1.5 * (!fx && tys.includes(m[2]) ? 1.5 : 1) * (fx || (m[3] === 0) === phys ? 1 : .55) * (m[7] > 0 ? .8 : 1) * (MV_2T.has(m[0]) ? .7 : 1) * (.9 + r() * .2); };
  const atk = ids.filter(i => pw(i) > 0).map(i => [i, pw(i)]).sort((a, b) => b[1] - a[1]), take = [], tyIn = new Set();
  const add = i => { if (i != null && !take.includes(i) && take.length < 4) { take.push(i); tyIn.add(D.mv[i][2]); } };
  for (const t of tys) add(atk.find(([i]) => D.mv[i][2] === t)?.[0]);   // 자속 하나씩
  const nAtk = tier >= 2 ? 3 : 3;
  for (const [i] of atk) { if (take.length >= nAtk) break; if (!tyIn.has(D.mv[i][2])) add(i); }   // 다른 타입 견제기
  if (tier >= 2) { const pr = atk.find(([i]) => MV_PRIO.has(D.mv[i][0]) && (D.mv[i][3] === 0) === phys); if (pr && r() < .6 && take.length < 4) add(pr[0]); }
  const st = ids.filter(i => D.mv[i][3] === 2).map(i => { const k = D.mv[i][0]; let v = MV_STAT[k] ?? -1; if (k in MV_SETUP) v = MV_SETUP[k] < 0 ? 2 : (MV_SETUP[k] === 1) === !phys ? 4 + tier : -1; return [i, v + r()]; }).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  if (st.length && take.length < 4) add(st[0][0]);
  if (tier >= 2 && st.length > 1 && take.length < 4 && r() < .5) add(st[1][0]);
  for (const [i] of atk) add(i);   // 남은 칸은 센 기술로
  if (!take.length) return pickMoves(sp, lv, r);
  return take.map(i => D.mv[i][0]);
}
// v17.57 경완 '추천 기술': 지금 기술 + 배울 수 있는 기술(레벨업·익힌 기술) 중에서, 이 개체의 실제 능력치(레벨·개체값·성격)로
// 물리/특수를 정하고 자속 → 다른 타입 견제 → (느리면) 선공기 → 능력치 올리기·상태 이상·회복 하나 → 남은 칸은 센 기술. 상대 AI(smartMoves)와 같은 실전 기준
// ---------- 추천 기술 (v17.59 경완 '기술 간 조합·특성도 다 넣어줘') ----------
// 기술 4개 묶음 점수 setScore: 18타입 상대마다 (가장 잘 듣는 공격 기술 값 × 상성) 평균 = 공격 범위 + 변화기·조합 보너스.
// 공격 값 = 위력 × 명중^1.5 × 자속(적응력 2) × 쓰는 능력치 비율(실제 능력치, 천하장사·순수한힘 ×2) × 특성(테크니션·철주먹·옹골찬턱·단단한발톱·메가런처·예리함·이판사판·우격다짐·스킬링크)
// 조합: 쾌청/비바라기(가뭄·잔비 특성) → 불꽃·물 1.5배·솔라빔 한 턴·번개·폭풍 필중·웨더볼 / 잠자기+잠꼬대 / 수면기+꿈먹기 / 상태이상기+병상첨병·베놈쇼크 / 근성+객기 / 능력치 올리기+바톤터치 / 느리면 선공기
let EFF = null;
const effM = () => EFF ||= TY_EN.map(a => TY_EN.map(d => !a || !d ? 1 : !PSim.Dex.getImmunity(a, [d]) ? 0 : 2 ** PSim.Dex.getEffectiveness(a, [d])));
const SLP_MV = new Set('spore sleeppowder hypnosis yawn lovelykiss sing grasswhistle darkvoid'.split(' ')), STS_MV = new Set('thunderwave willowisp toxic spore sleeppowder hypnosis glare stunspore poisonpowder nuzzle yawn'.split(' '));
const HEAL_MV = new Set('recover roost softboiled slackoff synthesis moonlight morningsun milkdrink shoreup wish strengthsap'.split(' '));
function mvCtx(P, m = gm(P)) {
  const st = statsOf(P, m.lv || 1, P.iv || [], m.nat, m.ev), ab = toID(m.ab), bs = bsOf(P);
  const atk = st[1] * (ab === 'hugepower' || ab === 'purepower' ? 2 : ab === 'hustle' ? 1.5 : 1), spa = st[3];
  return { P, m, st, ab, tys: GA.pTy(P), atk, spa, A: Math.max(atk, spa), phys: atk >= spa, slow: st[5] < Math.max(st[1], st[3]) * .75, bulky: bs[0] + bs[2] + bs[4] >= 250, dx: PSim.Dex };
}
function mvVal(i, c, has) {
  const x = D.mv[i]; if (!x || x[3] === 2) return [0, 0]; const id = x[0], mv = c.dx.moves.get(id), fx = MV_FIX[id];
  let bp = fx || x[4] || 0, ty = x[2], acc = x[5] === true || !x[5] ? 100 : x[5], k = 1;
  const sun = has('sunnyday') || c.ab === 'drought', rain = has('raindance') || c.ab === 'drizzle', hail = has('hail') || has('snowscape') || c.ab === 'snowwarning', sand = has('sandstorm') || c.ab === 'sandstream';
  if (id === 'weatherball' && (sun || rain || hail || sand)) { bp = 100; ty = TY_EN.indexOf(sun ? 'Fire' : rain ? 'Water' : hail ? 'Ice' : 'Rock'); }
  if (id === 'facade' && (c.ab === 'guts' || c.ab === 'quickfeet')) bp = 140;
  if (id === 'hex' && [...STS_MV].some(has)) bp = 130;
  if (id === 'venoshock' && (has('toxic') || has('poisonpowder') || has('toxicspikes'))) bp = 130;
  if (!bp) return [0, ty];
  if (mv?.multihit) bp *= Array.isArray(mv.multihit) ? (c.ab === 'skilllink' ? mv.multihit[1] : 3) : mv.multihit;
  if (c.ab === 'technician' && (x[4] || 0) <= 60) k *= 1.5;
  const fl = mv?.flags || {};
  if (c.ab === 'ironfist' && fl.punch) k *= 1.2; if (c.ab === 'strongjaw' && fl.bite) k *= 1.5; if (c.ab === 'toughclaws' && fl.contact) k *= 1.3; if (c.ab === 'megalauncher' && fl.pulse) k *= 1.5; if (c.ab === 'sharpness' && fl.slicing) k *= 1.5;
  if (c.ab === 'reckless' && (mv?.recoil || mv?.hasCrashDamage)) k *= 1.2; if (c.ab === 'sheerforce' && (mv?.secondaries || mv?.secondary)) k *= 1.3;
  if (c.ab === 'hustle' && x[3] === 0) acc *= .8;
  if (sun) { if (ty === TY_EN.indexOf('Fire')) k *= 1.5; if (ty === TY_EN.indexOf('Water')) k *= .5; }
  if (rain) { if (ty === TY_EN.indexOf('Water')) k *= 1.5; if (ty === TY_EN.indexOf('Fire')) k *= .5; if (id === 'thunder' || id === 'hurricane') acc = 100; }
  if (hail && id === 'blizzard') acc = 100;
  const stab = c.tys.includes(ty) || c.ab === 'protean' || c.ab === 'libero' ? (c.ab === 'adaptability' ? 2 : 1.5) : 1;
  let bad = MV_BAD.has(id) ? .45 : 1;
  if ((id === 'solarbeam' || id === 'solarblade') && sun) bad = 1;
  if (id === 'dreameater' && [...SLP_MV].some(has)) bad = 1;
  const two = MV_2T.has(id) && !((id === 'solarbeam' || id === 'solarblade') && sun) ? .7 : 1;
  const v = bp * (acc / 100) ** 1.5 * (fx ? 1 : stab) * (fx ? 1 : (x[3] === 0 ? c.atk : c.spa) / c.A) * k * (x[7] > 0 ? .8 : 1) * two * bad;
  return [v, ty];
}
function setScore(ids, c) {
  const S2 = new Set(ids), has = id => S2.has(id), E = effM();
  const A = ids.map(id => { const i = MVI.get(id); return i == null ? null : [id, ...mvVal(i, c, has)]; }).filter(a => a && a[1] > 0);
  let off = 0; for (let d = 1; d < TY_EN.length; d++) off += Math.max(0, ...A.map(a => a[1] * E[a[2]][d])); off /= (TY_EN.length - 1) * (c.top || 100);
  let b = 0, setup = 0, heal = 0, sts = 0;
  for (const id of ids) { const x = mvOf(id); if (!x || x[3] !== 2) continue;
    if (id in MV_SETUP) { const ok = MV_SETUP[id] < 0 || (MV_SETUP[id] === 1) === !c.phys; if (ok && !setup++) b += A.length >= 2 ? .32 : .1; continue; }
    if (HEAL_MV.has(id)) { if (!heal++) b += c.bulky ? .24 : .12; continue; }
    if (id === 'rest') { b += has('sleeptalk') ? .3 : .06; heal++; continue; } if (id === 'sleeptalk') { b += has('rest') ? .05 : -.05; continue; }
    if (id === 'batonpass') { b += setup || ids.some(y => y in MV_SETUP) ? .18 : 0; continue; }
    if (STS_MV.has(id)) { if (!sts++) b += (MV_STAT[id] || 2) * .05 + (has('hex') || (has('dreameater') && SLP_MV.has(id)) || (has('venoshock') && id === 'toxic') ? .12 : 0); continue; }
    if (id === 'sunnyday' || id === 'raindance' || id === 'sandstorm' || id === 'hail' || id === 'snowscape') { b -= .04; continue; }
    if (id === 'protect' || id === 'detect' || id === 'substitute') { b += .05; continue; }
    b += (MV_STAT[id] ?? 0) > 0 ? .06 : MV_BAD.has(id) || /^(splash|celebrate|holdhands|happyhour)$/.test(id) ? -.1 : .01; }
  if (c.slow && A.some(a => MV_PRIO.has(a[0]) || (mvOf(a[0])?.[7] || 0) > 0)) b += .06;
  if (A.length < 2) b -= .35; if (!A.length) b -= .5;
  return off + b;
}
function recCtx(P, m) { const c = mvCtx(P, m), pool = [...new Set([...m.mv, ...mvCands(P, m)])].filter(id => MVI.has(id));
  c.top = Math.max(60, ...pool.map(id => mvVal(MVI.get(id), c, () => false)[0])); return [c, pool]; }
// 가장 좋은 4개: 하나씩 더해 가며 점수 가장 많이 오르는 것 → 한 칸씩 바꿔 보며 더 나아지면 바꿈
function bestSet(pool, c, n = 4) {
  let cur = []; while (cur.length < Math.min(n, pool.length)) { let bi = null, bv = -1e9; for (const id of pool) { if (cur.includes(id)) continue; const v = setScore([...cur, id], c); if (v > bv) { bv = v; bi = id; } } cur.push(bi); }
  for (let pass = 0; pass < 3; pass++) { let ch = false; for (let k = 0; k < cur.length; k++) { const base = setScore(cur, c); for (const id of pool) { if (cur.includes(id)) continue; const t = cur.slice(); t[k] = id; if (setScore(t, c) > base + 1e-6) { cur = t; ch = true; break; } } } if (!ch) break; }
  return cur;
}
async function recMovesA(P, m = gm(P)) { await loadSim(); return recMoves(P, m); }
function recMoves(P, m = gm(P)) {
  if (!window.PSim) return m.mv.slice();
  const [c, pool] = recCtx(P, m); if (pool.length <= 4) return m.mv.slice();
  const ids = bestSet(pool, c); if (setScore(ids, c) <= setScore(m.mv, c) + 1e-6) return m.mv.slice();
  const keep = m.mv.filter(id => ids.includes(id)), out = m.mv.map(id => ids.includes(id) ? id : null), nw = ids.filter(id => !keep.includes(id));   // 이미 아는 기술은 그 자리 그대로
  for (let i = 0; i < out.length && nw.length; i++) if (out[i] == null) out[i] = nw.shift();
  return [...out.filter(Boolean), ...nw].slice(0, 4);
}
// 한 칸만 바꿀 때: 나머지 기술과 가장 잘 맞는 배울 기술 (지금 기술보다 나을 때만)
function recSlot(P, k, C, m = gm(P)) { if (!window.PSim) return null; const [c] = recCtx(P, m), others = m.mv.filter((_, i) => i !== k), base = m.mv[k] ? setScore(m.mv, c) : setScore(others, c);
  let bi = null, bv = base + .005; for (const id of C) { const v = setScore([...others, id], c); if (v > bv) { bv = v; bi = id; } } return bi; }
// 체육관 개체 정보: 처음 볼 때 만든다
let gmTmp = null;   // v14.18: 체육관을 열기 전(타입 고르기)에 상세 카드를 볼 때 쓰는 임시 칸 (저장 안 함, 시드라 나중에 같은 값)
function gm(P) {
  const g = S.gym || (gmTmp ||= {}); g.mon = g.mon || {};
  let m = g.mon[P.id];
  if (!m || !D.sp[P.sp]) {
    const r = seeded('gm' + P.id), lv = BASE_LV[GA.rankOf(P)] || 5, ab = D.sp[P.sp]?.ab || ['noability'], nats = NATS();
    const nm = abNorm(P.sp), ha = hiddenRoll('ha' + P.id) && D.sp[P.sp]?.h;
    m = g.mon[P.id] = { lv, xp: xpAt(growth(P.sp), lv), nat: nats[Math.floor(r() * nats.length)], ab: nm[Math.floor(r() * Math.min(2, nm.length))], mv: pickMoves(P.sp, lv, r), evM: 1 };   /* evM: 노력치 옛 포켓몬 채우기 대상 아님 (새로 만든 포켓몬) */
    if (ha) { m.ab = ha; m.ha = 1; } else if (P.sp === 744 && seeded('ot' + P.id)() < .05) m.ab = 'owntempo';   // v16.85: 암멍이 5% 마이페이스 (본게임 natAb 와 같은 씨앗)
  }
  // 특성 (경완 2026-10-27 '특성, 숨겨진 특성'): 보통 특성은 숨겨진 특성을 뺀 것 중에서, 숨겨진 특성은 5% (ha). 진화하면 같은 자리 특성으로
  const h = D.sp[P.sp]?.h, nm = abNorm(P.sp);
  if (!m.haK5) { if (!m.ha && hiddenRoll('ha' + P.id)) m.ha = 1; m.haK5 = 1; }   // v12.10: 2% 때 빠진 숨겨진 특성을 5% 기준으로 되돌림 (같은 씨앗이라 그때 가졌던 개체만)
  if (m.ha) { if (h && m.ab !== h) m.ab = h; else if (!h) { m.ha = 0; m.ab = nm[0] || m.ab; } }
  else if (!nm.includes(m.ab)) m.ab = nm[m.abI | 0] || nm[0] || m.ab;   /* 특성캡슐로 고른 자리(m.abI)는 진화해도 그 자리 (경완 2026-11-28 특성캡슐) */
  // v14.41 경완: 진화했는데 본가 진화 레벨보다 낮으면 그 레벨로 올린다 (그 사이 레벨에서 배우는 기술도). 이미 넘었으면 그대로
  const ev = EVO_LV[P.sp];
  if (ev && m.lv < ev) { const L = D.sp[P.sp]?.lv || []; for (let l = m.lv + 1; l <= ev; l++) for (let i = 0; i < L.length; i += 2) if (L[i] === l) teach(m, D.mv[L[i + 1]][0], null, true); m.lv = ev; m.xp = Math.max(m.xp, xpAt(growth(P.sp), ev)); }
  // v21.67 경완 '진화 전에만 배우는 기술도 진화하면 익힌 기술 목록에': 종이 바뀌면(처음 볼 때 포함) 진화 전 종들이 지금 레벨까지 레벨업으로 배우는 기술을 '아는 기술'(kn)에 넣는다
  if (m.sp !== P.sp && D.sp[P.sp]) { const seen = new Set([P.sp]); m.kn = m.kn || [];
    for (let s = SPECIES[P.sp]?.fr; s != null && !seen.has(s); s = SPECIES[s]?.fr) { seen.add(s); lvMoves(s, m.lv).forEach(([, i]) => { const id = D.mv[i]?.[0]; if (id && !m.mv.includes(id) && !m.kn.includes(id)) m.kn.push(id); }); }
    m.sp = P.sp; }
  return m;
}
// 본가 진화 레벨 (쇼다운 pokedex evoLevel, 기본 폼만): 도감 번호 → 레벨
const EVO_LV = {2:16,3:32,5:16,6:36,8:16,9:36,11:7,12:10,14:7,15:10,17:18,18:36,20:20,22:20,24:22,28:22,30:16,33:16,42:22,44:21,47:24,49:31,51:26,53:28,55:33,57:28,61:25,64:16,67:28,70:21,73:30,75:25,78:40,80:37,82:30,85:31,87:34,89:38,93:25,97:26,99:28,101:30,105:28,106:20,107:20,110:35,112:42,117:32,119:33,124:30,125:30,126:30,130:20,139:40,141:40,148:30,149:55,153:16,154:32,156:14,157:36,159:18,160:30,162:15,164:20,166:18,168:22,171:27,178:25,180:15,181:30,184:18,188:18,189:27,195:20,202:15,205:31,210:23,217:30,219:38,221:33,224:25,229:24,232:25,237:20,247:30,248:55,253:16,254:36,256:16,257:36,259:16,260:36,262:18,264:20,266:7,267:10,268:7,269:10,271:14,274:14,277:22,279:25,281:20,282:30,284:22,286:23,288:18,289:36,291:20,292:20,294:20,295:40,297:24,305:32,306:42,308:37,310:26,317:26,319:30,321:40,323:33,326:32,329:35,330:45,332:32,334:35,340:30,342:30,344:36,346:40,348:40,354:37,356:37,362:42,364:32,365:44,372:30,373:50,375:20,376:45,388:18,389:32,391:14,392:36,394:16,395:36,397:14,398:34,400:15,402:10,404:15,405:30,409:30,411:30,413:20,414:20,416:21,419:26,421:25,423:30,426:28,432:38,435:34,437:33,444:24,445:48,450:34,452:40,454:37,457:31,460:40,496:17,497:36,499:17,500:36,502:17,503:36,505:20,507:16,508:32,510:20,520:21,521:32,523:27,525:25,530:31,533:25,536:25,537:36,541:20,544:22,545:30,552:29,553:40,555:35,558:34,560:39,563:34,565:37,567:37,569:36,571:30,575:32,576:41,578:32,579:41,581:35,583:35,584:47,586:34,591:39,593:40,596:36,598:40,600:38,601:49,603:39,606:42,608:41,611:38,612:48,614:37,620:50,623:43,625:52,628:54,630:54,634:50,635:64,637:59,651:16,652:36,654:16,655:36,657:16,658:36,660:20,662:17,663:35,665:9,666:12,668:35,670:19,673:32,675:32,678:25,680:35,687:30,689:39,691:48,693:37,697:39,699:39,705:40,706:50,713:37,715:48,723:17,724:34,726:17,727:34,729:17,730:34,732:14,733:28,735:20,737:20,743:25,745:25,748:38,750:30,752:22,754:34,756:24,758:33,760:27,762:18,768:30,770:42,783:35,784:45,790:43,791:53,792:53,811:16,812:35,814:16,815:35,817:16,818:35,820:24,822:18,823:38,825:10,826:30,828:18,830:20,832:24,834:22,836:25,838:18,839:34,844:36,847:26,849:30,851:28,857:32,858:42,860:32,861:42,862:35,863:28,864:38,866:42,879:34,886:50,887:60,907:16,908:36,910:16,911:36,913:16,914:36,916:18,918:15,920:24,922:18,925:25,927:26,929:25,930:35,933:24,934:38,941:25,943:30,945:28,949:30,956:35,958:24,959:38,961:26,964:38,966:40,970:35,972:30,980:20,997:35,998:54};
// 경험치 (배틀·훈련장): 레벨업하면 그 레벨에 배우는 기술을 익힌다. 기술이 4개면 '아는 기술'(kn)에 넣고, 가장 약한 공격 기술보다 세면 바로 바꾼다 (변화 기술은 자동으로 안 바꿈)
// ask: 배틀처럼 기술이 4개면 바로 바꾸지 않고 out.ask 에 모아 두었다가 본가처럼 물어본다 (경완 2026-10-30)
function gainXp(P, n, ask = false) {
  const m = gm(P), g = growth(P.sp), out = { lv0: m.lv, lv: m.lv, n: 0, learned: [], ask: ask && ask !== 'keep' ? [] : null };   // ask 'keep' = 훈련장 (v17.57 경완 '기존 기술 갈아끼우지 말고 익혀두기만')   // learned: [[새 기술, 잊은 기술|'']]
  if (m.lv >= LV_MAX || !(n > 0)) return out;
  n = Math.round(n); out.n = n; m.xp = Math.min(m.xp + n, xpAt(g, LV_MAX));
  while (m.lv < LV_MAX && m.xp >= xpAt(g, m.lv + 1)) { m.lv++; const L = D.sp[P.sp]?.lv || []; for (let i = 0; i < L.length; i += 2) if (L[i] === m.lv) teach(m, D.mv[L[i + 1]][0], out, ask === 'keep' ? 'keep' : !ask); }
  out.lv = m.lv; return out;
}
// v22.07 경완 '본가 기준 배틀 친밀도': 배틀에서 레벨업 +5/+3/+2 (친밀도 0~99 / 100~199 / 200~), 이긴 배틀에 나간 포켓몬 +3/+2/+1 (본가 관장 배틀), 쓰러지면 −1, 30레벨 이상 높은 상대에게 쓰러지면 −5 (200 이상은 −10). 연습 배틀은 없음
const frAdd = (P, a) => { if (!P || B?.train) return;   /* v23.10 훈련하기는 친밀도 안 건드림 */ if (a < 0 && (P.fr || 0) >= 255) return;   /* v24.02 경완 '만점은 안 떨어지게' (본가는 떨어짐) */ if (a > 0 && GA.addFr) GA.addFr(P.id, a); else P.fr = Math.max(0, Math.min(255, (P.fr || 0) + a)); }   /* 오를 땐 게임 addFr (만점 축하 frMaxHit 그대로) */, frStep = (P, A) => A[(P.fr || 0) >= 200 ? 2 : (P.fr || 0) >= 100 ? 1 : 0];
function frBattle(won) { const fl = Math.max(0, ...(B.foe || []).map(f => f?.lv || 0));
  (B.my || []).forEach((e, i) => { const P = boxOf(e.pid), pk = B.o.p[i]; if (!P || !pk) return;
    if (pk.fainted) frAdd(P, fl - (e.lv || 0) >= 30 ? -((P.fr || 0) >= 200 ? 10 : 5) : -1); else if (won && B.used?.has(e.pid)) frAdd(P, frStep(P, B.frw || [3, 2, 1]))   /* v22.14 체육관 도전자 배틀은 gym.js FR_W (난이도별) */; }); }
// v22.13 경완 '3연승 이상이면 레어 번뜩임 확률 올림': m.ws = 내보낸 배틀 연승 수 (이기면 +1 — 쓰러졌어도, 지면 0, 안 나간 배틀은 그대로)
function wsBattle(won) { (B.my || []).forEach((e, i) => { const P = boxOf(e.pid), pk = B.o.p[i]; if (!P || !pk || !B.used?.has(e.pid)) return; const m = gm(P); m.ws = won ? (m.ws | 0) + 1 : 0; }); }
const EG_WS = 3, egRfp = (P, m) => ((m.ws | 0) >= EG_WS ? [.05, .1] : [EG_RFP, EG_RFP5])[(P.fr || 0) >= 255 ? 1 : 0];   // 경완 '친밀도 만점·3연승은 발동 조건 말고 확률 올리는 조건': 기본 1.5% · 만점 4% · 3연승 5% · 3연승+만점 10%
const mvPow = id => { const d = mvOf(id); return !d ? 0 : d[3] === 2 ? -1 : (d[4] || 40); };
// v20.85 경완 '기술 배우는 맛' (게이지+집중+실전 번뜩임): 특별한 기술(알 기술 4칸)마다 깨달음 게이지 m.egP[칸] 0~100, 다 차면 익힘.
// m.egF = 집중 칸 (훈련장에서 빨리 참). 레어(4번째) 칸은 EG_RARE 배 오래. 체육관 배틀에서 상대를 쓰러뜨리면 가끔 번뜩임(집중 칸 +EG_FL)
const EG_RARE = 2, EG_FL = 25, EG_FLP = .05, EG_RFP = .015, EG_RFP5 = .04, EG_TA = [0, 10, 20, 35];   // v22.07 경완 '번뜩임 상중하': 하 +10 · 중 +20 · 상 +35 (레어도 같음)
const egTier = P => { const t = Math.min(255, P?.fr || 0) / 255, r = Math.random(); return r < .08 + .32 * t ? 3 : r < .38 + .42 * t ? 2 : 1; };   // 친밀도 높을수록 상 (상 8→40%, 중 30→40%)
const EG_TT = { n: ['', '의 머릿속에 무언가 스쳐 지나갔다!', '의 머릿속에 무언가 번뜩였다!', '의 머릿속에 번개처럼 무언가 번뜩였다!!'], r: ['', '의 잠들어 있던 힘이 살짝 꿈틀거렸다…', '의 잠들어 있던 힘이 꿈틀거렸다…!', '의 잠들어 있던 힘이 크게 요동친다…!!'] };
const egFrT = (nm, P) => { const h = Math.min(255, P?.fr || 0), tr = frTr(); return h >= 255 ? `${wa(nm)} ${tr}의 마음이 하나가 된 것 같다!` : h >= 204 ? `${eun(nm)} ${eul(tr)} 돌아보며 고맙다는 듯 힘차게 고개를 끄덕였다!` : h >= 102 ? `${eun(nm)} 함께 훈련해 준 ${tr}에게 고마워하고 있다!` : `${eun(nm)} ${tr}에게 고마워하는 것 같다!`; };   // 번뜩인 뒤 친밀도 꿀렁(frFx) + 친밀도 대사   // v22.07 레어 번뜩임: 기술 쓴 턴마다 1.5%, 레어 게이지 +25% (네 번이면 익힘). 배틀당 포켓몬마다 번뜩임은 한 번
   // v20.85 번뜩임: 내 포켓몬이 기술을 쓴 턴이 끝날 때 5%, 한 배틀에 포켓몬마다 한 번 +25% (경완 '적당히 밸런스')
const egList = P => (EGG?.[P.sp] || []).map((id, i) => ({ id, i, x: id && mvOf(id) })).filter(r => r.x);
const egKn = (m, id) => m.mv.includes(id) || (m.kn || []).includes(id);
const egOpen = P => { const m = gm(P); return egList(P).filter(r => !egKn(m, r.id)); };
function egFocus(P) { const m = gm(P), O = egOpen(P); if (!O.length) return -1; const N = O.filter(r => r.i !== 3); if (!N.length) return -1; return N.some(r => r.i === m.egF) ? m.egF : N[0].i; }   // v21.07 경완: 레어(4번째)는 집중·게이지 없음
function egAdd(P, i, amt, rf) { const m = gm(P), r = egList(P).find(r => r.i === i); if (!r || (i === 3) !== !!rf || egKn(m, r.id)) return null; const G = m.egP || (m.egP = [0, 0, 0, 0]);   // 레어(4번째)는 레어 번뜩임(rf)으로만
  G[i] = Math.min(100, (G[i] || 0) + amt); if (G[i] < 100) return null; teach(m, r.x[0], null, false); return r.x; }
function teach(m, id, out, auto = true) {
  if (m.mv.includes(id)) return;
  if (m.mv.length < 4) { m.mv.push(id); out?.learned.push([id, '']); return; }
  m.kn = m.kn || []; if (auto === 'keep') { if (!m.kn.includes(id)) { m.kn.push(id); out?.learned.push([id, '']); } return; }   // 훈련장: 빈 칸이 없으면 익혀만 둠 (기술 바꾸기에서 고를 수 있음)
  if (!m.kn.includes(id)) m.kn.push(id);
  if (!auto) { out?.ask?.push(id); return; } const nw = mvPow(id); if (nw <= 0) return;
  let k = -1; m.mv.forEach((x, i) => { const p = mvPow(x); if (p >= 0 && p < nw && (k < 0 || p < mvPow(m.mv[k]))) k = i; });
  if (k < 0) return;
  const old = m.mv[k]; m.mv[k] = id; m.kn = m.kn.filter(x => x !== id); m.kn.push(old); out?.learned.push([id, old]);
}
// 기술 바꾸기 후보: 지금 레벨까지 레벨업으로 배우는 기술 + 아는 기술(기술머신·훈련장)
const mvCands = (P, m = gm(P)) => [...new Set([...lvMoves(P.sp, m.lv).map(([, i]) => D.mv[i][0]), ...(m.kn || [])])].filter(id => !m.mv.includes(id) && mvOf(id));
// 쓰러뜨린 상대 한 마리의 경험치 (본가 5세대 식, 기초 경험치는 종족값 합으로 어림, 트레이너 배틀 1.5배)
function xpFor(foe, Lp) { const bs = SPECIES[foe.sp]?.bs || [60, 60, 60, 60, 60, 60], t = bs.reduce((a, b) => a + b, 0), b = Math.round(t * t / 1000), L = foe.lv;
  return Math.floor(1.5 * b * L / 5 * ((2 * L + 10) / (L + Lp + 10)) ** 2.5) + 1; }
const boxOf = id => S.box.find(p => p.id === id);
const nmOf = P => P.nm || SPECIES[SPECIES[P.sp]?.rb || P.sp]?.n || '???';   /* v15.93 배틀에선 본가처럼 지역 폼도 원래 이름 */   // 지어 준 이름 먼저 (경완 2026-10-31 '체육관 정보카드에서도 이름 바꾸기')
let luAny = false;   /* v23.54 훈련하기 라인업은 타입 상관없이 */
const tyOk = P => luAny || GA.pTy(P).includes(S.gym?.ty);   /* v28.25 경완 '춤추새 전기 타입 왜 불 타입 포켓몬 박스에서 보이는겨. 춤추새 이거 왜 계속 문제인거야': 종 기본 타입(SPECIES.t) 말고 그 개체 모습 타입(GA.pTy = P.fm 기준) */

const CRY_K = 2.2;   // 배틀 울음소리는 곡보다 잘 들리게 (v12.20 경완)
// ---------- 라인업 (3개 저장, 6마리) ----------
function lus() { const g = S.gym; if (!Array.isArray(g.lu)) g.lu = [[], [], []]; g.lu = g.lu.map(L => (L || []).filter(id => { const P = boxOf(id); return P && tyOk(P); }).slice(0, 6)); g.luI = clampN(g.luI | 0, 0, 2); return g.lu; }
const curLu = () => S.gym ? lus()[S.gym.luI | 0] : [];

// ---------- 그림 ----------
// 라인업·고르기 그림은 포켓몬 상자와 같은 그림 (경완 2026-10-27)
// 랭크는 꾸미기 모드처럼 그림 테두리 색으로 (경완 2026-10-27)
// 랭크 배지도 본 게임 포켓몬 박스처럼 왼쪽 위에 (경완 2026-10-27 '체육관 모드에도 랭크 테두리 + 랭크 배지')
/* 경완 2026-11-13 '메가 폼 PMD 스프라이트 있는 애들은 그 그림, 없으면 원래 그림 + 프로필 우하단 메가 구슬': mg = 메가 쇼다운 id, gymb/mgth.json 은 SpriteCollab 메가 대기 첫 장 41개 */
let MGTH = null; const mgthLoad = () => MGTH || (MGTH = getJ('gymb/mgth.json').then(j => (MGTH = j || {})));
const thumb = (P, mg) => { const rk = GA.rankOf(P), it = S.gym?.mon?.[P.id]?.it; return `<span class="rk-fr" data-rk="${rk}"><span class="rk ${rk}">${rk}</span><img alt="" data-th="${P.id}"${mg ? ` data-mg="${mg}"` : ''}${P.shiny ? ` class="shiny" style="--shue:${GA.shinyHue(P.sp)}deg"` : ''}>${mg ? '<i class="th-mg"></i>' : it && HOLD[it] ? `<img class="th-it${MEGA_ST[it] || ZC_T[it] ? ' mgs' : ''}" alt="${HOLD[it][0]}" src="${itImg(it)}">` : ''}</span>`; };   // 지닌 도구는 그림 오른쪽 아래 (경완 2026-10-29)
function fillTh(root) { root.querySelectorAll('img[data-th]').forEach(im => { const P = S.box.find(p => String(p.id) === im.dataset.th), mg = im.dataset.mg; if (mg) { Promise.resolve(mgthLoad()).then(T => { const u = (T || {})[mg]; if (u) im.src = u; else if (P) GA.thumb(P).then(u => { if (u) im.src = u; }).catch(() => {}); }); return; } if (P) GA.thumb(P).then(u => { if (u) im.src = u; }).catch(() => {}); });
  // 트레이너 포켓몬(종만 앎)도 포켓몬 상자와 같은 그림 (경완 2026-10-27)
  root.querySelectorAll('img[data-sp]').forEach(im => { if (im.dataset.ok) return; im.dataset.ok = 1; GA.thumb({ sp: +im.dataset.sp }).then(u => { if (u) im.src = u; }).catch(() => {}); }); }
const rfKey = sp => GA.SPECIES?.[sp]?.rb ? D?.sp?.[sp]?.id : '', fmDir = fm => RFA[fm] ? 'rf' : 'fm';
const pkSrc = (sp, o = {}) => rfKey(sp) ? `${IMG}pk/rf/${rfKey(sp)}${o.b ? 'b' : ''}${o.s ? 's' : ''}.png?v=${VER}` : `${IMG}pk/${sp}${o.b ? 'b' : ''}${o.s ? 's' : ''}${o.f && FEM.has(+sp) ? 'f' : ''}.png?v=${VER}`;
const TR_KO = { youngster: '반바지 꼬마', lass: '짧은 치마', bug_catcher: '곤충채집 소년', camper: '캠프 보이', picnicker: '피크닉 걸', hiker: '등산가', fisherman: '낚시꾼', swimmer_m: '수영팬티 소년', swimmer_f: '비키니 아가씨', cool_trainer_m: '엘리트 트레이너', cool_trainer_f: '엘리트 트레이너', beauty: '아가씨', gentleman: '신사', super_nerd: '괴짜', black_belt: '태권왕', bird_keeper: '새 조련사', psychic_m: '초능력자', psychic_f: '초능력자', engineer: '기술자', sailor: '뱃사람', rocker: '로커', tamer: '조련사', school_kid_m: '학원 소년', school_kid_f: '학원 소녀', battle_girl: '배틀걸', channeler: '기도사', juggler: '마술사', aroma_lady: '아로마 아가씨', ruin_maniac: '유적 마니아', poke_maniac: '포켓몬 마니아', pokemaniac: '포켓몬 마니아', ninja_boy: '닌자 보이', dragon_tamer: '드래곤 조련사', skier_f: '스키어', poke_kid: '포켓몬 꼬마', artist: '화가', cyclist_m: '사이클링 보이', jogger: '조깅맨',
  snow_trainer_m: '엘리트 트레이너', snow_trainer_f: '엘리트 트레이너', belle_pa: '아가씨와 아빠', breeder_m: '포켓몬 브리더', breeder_f: '포켓몬 브리더', cameraman: '카메라맨', reporter: '리포터', interviewers: '인터뷰어', clown: '피에로', idol: '아이돌', cowgirl: '카우걸', rancher: '목장 주인', ranger_m: '포켓몬 레인저', ranger_f: '포켓몬 레인저', cyclist_f: '사이클링 걸', double_team: '더블 팀', old_couple: '노부부', cool_couple: '멋진 커플', crush_kin: '격투 남매', sr_and_jr: '언니와 동생', veteran: '베테랑', lady: '레이디', socialite: '귀부인', rich_boy: '도련님', maid: '메이드', waiter: '웨이터', waitress: '웨이트리스', parasol_lady: '양산 아가씨', pokefan_m: '포켓몬 애호가', pokefan_f: '포켓몬 애호가', pi: '사립탐정', policeman: '경찰관', roughneck: '불량배', skier_m: '스키어', tuber_m: '튜브 소년', tuber_f: '튜브 소녀', sis_bro: '남매', twins: '쌍둥이', young_couple: '젊은 부부', worker: '작업원' };
const NAMES_M = ['철수', '민준', '지훈', '현우', '도윤', '준서', '태양', '하준', '시우', '건우', '동현', '재민', '우진', '성민', '영호', '은우', '서준', '예준', '지호', '주원', '유준', '이안', '선우', '연우', '정우', '승우', '지환', '민재', '은호', '로운', '시윤', '한결', '도현', '이준', '윤호', '태민', '준혁', '승현', '진우', '상민', '경민', '대현', '병철', '창민', '광수', '동혁', '유찬', '경완', '대왕'];   /* v25.71 경완 '응 늘려줘': 15→45 */
const NAMES_F = ['영희', '서연', '지우', '하은', '수아', '민지', '예린', '소희', '유나', '채원', '다은', '지민', '나연', '보람', '은비', '하린', '아린', '서아', '지아', '하윤', '서윤', '이서', '윤서', '채아', '수빈', '가은', '세아', '다인', '시아', '예나', '유진', '혜린', '소연', '미나', '지수', '수정', '은지', '보영', '미영', '선영', '경희', '정아', '수진', '혜진', '아름', '승민'];   /* 경완 2026-11-16 '동혁 승민(여자 캐릭터로) 유찬 경완 대왕 도 넣어줘': 남자 목록에 동혁·유찬·경완·대왕, 여자 목록에 승민 */
// 연습 상대 (도전자 방문은 3단계): 트레이너 종류별로 어울리는 포켓몬
const PRACTICE = [
  { tr: 'youngster', f: 0, sp: [19, 21, 23, 27, 56, 96, 20, 22] },
  { tr: 'lass', f: 1, sp: [16, 29, 35, 39, 43, 52, 133, 183] },
  { tr: 'bug_catcher', f: 0, sp: [10, 11, 12, 13, 14, 15, 46, 48, 123, 127] },
  { tr: 'camper', f: 0, sp: [27, 50, 56, 58, 74, 66, 111, 104] },
  { tr: 'picnicker', f: 1, sp: [43, 69, 102, 114, 16, 183, 187, 191] },
  { tr: 'hiker', f: 0, sp: [74, 75, 95, 66, 67, 104, 111, 246] },
  { tr: 'fisherman', f: 0, sp: [129, 118, 119, 60, 72, 98, 116, 222] },
  { tr: 'swimmer_f', f: 1, sp: [120, 121, 72, 86, 90, 116, 118, 183] },
  { tr: 'super_nerd', f: 0, sp: [81, 88, 100, 109, 137, 37, 58, 125] },
  { tr: 'bird_keeper', f: 0, sp: [16, 17, 21, 22, 84, 83, 163, 177] },
  { tr: 'psychic_m', f: 0, sp: [63, 64, 79, 96, 97, 122, 177, 202] },
  { tr: 'black_belt', f: 0, sp: [56, 57, 66, 67, 106, 107, 236, 296] },
  { tr: 'cool_trainer_f', f: 1, sp: [36, 31, 34, 121, 130, 26, 59, 197] },
];

// ---------- 배틀 화면 ----------
let el = null, B = null;   // 화면, 진행 중인 배틀
const $b = s => el.querySelector(s);
// ---------- 효과음 (플래티넘 원본 SEQ_SE_DP_*, gym/bgm.js 가 받아 와 연주) ----------
const se = (nm, o) => { try { window.GymBGM?.se('DP_' + nm, o); } catch (e) {} };
// 배틀 진동 (경완 2026-10-30): 맞을 때(효과가 굉장하면 세게), 급소, 쓰러질 때 우르르. 본 게임 진동(아이폰 앱 haptic·안드로이드 vibrate)을 그대로 쓴다
const vib = (n = 1) => { try { GA.haptic?.(n); } catch (e) {} };
const vibBig = (st = 2, g = 2) => { try { GA.rumble?.(st, g); } catch (e) {} };
const SE_BASE = ['DECIDE', 'SELECT', 'KOUKA_M', 'KOUKA_H', 'KOUKA_L', 'POKE_DEAD', 'BOWA2', 'SUIKOMU', 'SLIDEIN', 'HINSI', 'NAGERU', 'REAPOKE'];   /* v28.38 경완 '반짝일 때 효과음': 이로치 반짝(REAPOKE)도 미리 만들어 둠 — 처음 들을 때 소리 만드느라 늦거나 빠지던 것 */
const tapSe = (nm = 'DECIDE') => { try { GA.quietTap?.(); } catch (e) {} se(nm); };
// 화면 x(0~256) → 소리 좌우
const panOf = side => side[0] === 'e' ? .5 : -.5;

function buildUI() {
  el = document.createElement('div'); el.className = 'bt'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '배틀');
  el.innerHTML = `<div class="bt-ds">
    <div class="bt-top">
      <div class="bt-bg"></div><i class="bt-terr"></i><i class="bt-dim"></i>
      <i class="bt-pl e"></i><i class="bt-pl p"></i>
      <i class="bt-tr e"></i><i class="bt-tr p"></i>
      <div class="bt-mw e" data-sl="0"><div class="bt-mon e"><div class="clip"><img alt=""></div></div></div>
      <div class="bt-mw e s2" data-sl="1"><div class="bt-mon e s2"><div class="clip"><img alt=""></div></div></div>
      <div class="bt-mw p" data-sl="0"><div class="bt-mon p"><div class="clip"><img alt=""></div></div></div>
      <div class="bt-mw p s2" data-sl="1"><div class="bt-mon p s2"><div class="clip"><img alt=""></div></div></div>
      <i class="bt-wx"></i><div class="bt-lvw" hidden></div><div class="bt-shw" hidden></div>
      <canvas class="bt-ptc" width="256" height="192"></canvas>
      <div class="bt-hb e"><span class="hbb"></span><b class="nm"></b><span class="lv"><i class="sx"></i><em class="lvn"></em></span><i class="st"></i><i class="hp"><i></i></i></div>
      <div class="bt-hb p"><span class="hbb"></span><b class="nm"></b><span class="lv"><i class="sx"></i><em class="lvn"></em></span><i class="st"></i><i class="hp"><i></i></i><span class="hpn"><b class="c"></b><b class="m"></b></span><i class="xp"><i></i></i></div>
      <div class="bt-hb e s2"><span class="hbb"></span><b class="nm"></b><span class="lv"><i class="sx"></i><em class="lvn"></em></span><i class="st"></i><i class="hp"><i></i></i></div><div class="bt-hb p s2"><span class="hbb"></span><b class="nm"></b><span class="lv"><i class="sx"></i><em class="lvn"></em></span><i class="st"></i><i class="hp"><i></i></i><span class="hpn"><b class="c"></b><b class="m"></b></span><i class="xp"><i></i></i></div>
      <div class="bt-pty e"></div><div class="bt-pty p"></div>
      <div class="bt-fx"></div>
      <div class="bt-msg"><span class="t"></span><b class="cur" hidden>▼</b></div>
      <i class="bt-flash"></i>
    </div>
    <div class="bt-hinge"></div>
    <div class="bt-mid"></div>
    <div class="bt-bot"><i class="gk-mark"></i><div class="bt-panel"></div></div>
  </div>`;
  document.getElementById('gym').appendChild(el);
  el.addEventListener('pointerup', () => { if (B?.tapWake) { const w = B.tapWake; B.tapWake = null; se('SELECT'); w(); }   /* 경완 2026-10-28: 글 넘길 때 본가(Pt 글상자 A 버튼)와 같은 SEQ_SE_DP_SELECT */ else if (B) B.fast = true; });
  addEventListener('resize', fit);
}
// 세로로 긴 휴대폰 (경완 2026-10-27 '전체 화면을 모바일 레이아웃에 맞게', '배틀 상태창은 배틀 화면 밑에 바로 붙여주고 버튼을 좀 위아래로 키워도 돼'):
// 위 화면은 맨 위 폭에 꽉 차게, 바로 밑에 대화창, 남는 높이는 모두 아래(터치) 화면 — 아래 화면은 세로로만 더 늘리고 글자·그림은 원래 비율로 되돌린다.
// 넓은 화면은 예전처럼 두 화면을 가운데에
let safe = null; const TOP_H = 144;   // 본가 대화창 윗선(144): 뒷모습 그림이 거기서 끝난다 (경완 2026-10-28)   // 대화창을 밖으로 꺼내면 위 화면은 배틀 장면 높이만
const safeIn = () => { if (safe) return safe; const q = document.createElement('div'); q.style.cssText = 'position:fixed;visibility:hidden;padding-top:var(--si-top,env(safe-area-inset-top));padding-bottom:var(--si-bottom,env(safe-area-inset-bottom))'; document.body.appendChild(q);
  const cs = getComputedStyle(q); safe = [parseFloat(cs.paddingTop) || 0, parseFloat(cs.paddingBottom) || 0]; q.remove(); return safe; };
function fit() {
  if (!el) return; const W = innerWidth, H = innerHeight, mob = H / W > 1.45, msgEl = $b('.bt-msg');
  el.classList.toggle('mob', mob);
  if (mob) { const k = W / 256, [st, sb] = safeIn(), mh = 52 * k, tall = H - sb - st - (TOP_H + 52 + 192) * k >= 0, top = st + (tall ? TOP_H : 192) * k, bt = top + mh, bh = H - bt;   /* 아래 화면을 홈 막대 자리까지 늘려 검정 여백 없앰, 버튼판만 --pb 만큼 위로 (경완 2026-11-12) */
    el.classList.toggle('msgmid', tall); (tall ? $b('.bt-mid') : $b('.bt-top')).appendChild(msgEl);
    [['--k', k], ['--pb', (tall ? sb / k : 0) + 'px'], ['--bh', (tall ? bh / k : 192) + 'px'], ['--st', st + 'px'], ['--mt', top + 'px'], ['--mh', mh + 'px'], ['--bt', (tall ? bt : H - sb - 192 * k) + 'px']].forEach(([n, v]) => el.style.setProperty(n, v)); return; }
  el.classList.remove('msgmid'); $b('.bt-top').appendChild(msgEl);
  const k = Math.max(1, Math.floor(Math.min(W / 256, (H - 20) / 394) * 4) / 4); el.style.setProperty('--k', k);
}

// 대화창: 글자를 하나씩. wait=true 면 다 쓰고 잠깐 멈춤(누르면 바로 다음)
// 본가처럼 ▼ 가 깜빡이는 동안 대화창·빈 곳을 누르면 넘어간다. 안 눌러도 잠시 뒤 저절로 (경완 2026-10-28)
async function msg(t, hold = 650) {
  /* v24.65 경완 '대사창 3줄 돼서 벗어나는 일 없게': 본가처럼 두 줄씩 끊어서, 앞 장은 눌러야 다음 장 */
  { const Ls = String(t ?? '').split('\n'); if (Ls.length > 2) { for (let i = 0; i + 2 < Ls.length; i += 2) { await msg(Ls.slice(i, i + 2).join('\n'), 0); if (!B) return; const cur = $b('.bt-msg .cur'); cur.hidden = false; await new Promise(r => { B.tapWake = r; }); if (!B) return; B.tapWake = null; cur.hidden = true; }
    t = Ls.slice(Ls.length % 2 ? Ls.length - 1 : Ls.length - 2).join('\n'); } }
  if (!B) return; const box = $b('.bt-msg .t'), cur = $b('.bt-msg .cur'); B.fast = false; cur.hidden = true; box.textContent = ''; B.msgOn = true;
  for (const ch of [...t]) { if (!B) return; if (B.fast) { box.textContent = t.replace(/[\u23F8\u0007]/g, ''); break; } if (ch === '\u23F8') { await wait(330); continue; } if (ch === '\u0007') { se('KON'); continue; } box.textContent += ch; await wait(ch === ' ' ? 12 : 26); }   // ⏸ = 본가 {PAUSE 20} (20프레임 멈춤)
  // 저절로 넘어가지 않는다: 대화창·빈 곳을 눌러야 다음 (경완 2026-10-28)
  if (hold) { cur.hidden = false; await new Promise(r => { if (!B) return r(); B.tapWake = r; const iv = setInterval(() => { if (!B || B.tapWake !== r) { clearInterval(iv); r(); } }, 250); }); if (B) B.tapWake = null; cur.hidden = true; }
  if (B) { B.msgOn = false; if (hold) await abDone(); }   // v21.31: 특성 창은 그 대사를 넘길 때 같이 들어간다
}
// 누를 때까지 기다리는 대화 (승부 끝 등)
// 본가 {WAIT 5}{WAIT 2}: 글이 다 나오면 팡파르(레벨 업·새 기술), 끝날 때까지 기다렸다가 눌러서 다음 (경완 2026-10-31 본가 타이밍)
// v13.26 경완: 기술을 배울 때는 늘 본가 배틀에서 기술 배울 때 팡파르 (ME_FANFA1)
const learnFan = () => { try { if (window.GymBGM?.se) window.GymBGM.se('ME_FANFA1'); else se('DECIDE'); } catch (e) {} };   // v13.28 경완: 배틀 밖에선 배경곡을 줄이지 않고 그 위에 팡파르만
async function msgFan(t) { await msg(t, 0); if (!B) return; try { await window.GymBGM?.fan?.('ME_FANFA1'); } catch (e) {} if (!B) return; $b('.bt-msg .cur').hidden = false; await new Promise(r => { B.tapWake = r; }); if (B) { B.tapWake = null; $b('.bt-msg .cur').hidden = true; } }
async function msgTap(t) { await msg(t, 0); if (!B) return; $b('.bt-msg .cur').hidden = false; await new Promise(r => { B.tapWake = r; }); $b('.bt-msg .cur').hidden = true; }

// 체력 막대 (본가: 초록 > 1/2, 노랑 > 1/5, 빨강). 막대는 48칸, 4세대처럼 한 칸씩 줄어든다
function hpCol(r) { return r > .5 ? 'g' : r > .2 ? 'y' : 'r'; }
const hpPx = (hp, mhp) => hp <= 0 || !mhp ? 0 : Math.max(1, Math.ceil(hp / mhp * 48));
/* v28.38 이로치 별이 Lv 줄 앞에 붙으면 긴 이름(6글자)이 별에 닿음 → 별 앞까지 이름을 가로로 살짝 좁힘 (박스가 화면에 그려진 뒤에 잼) */
function shyFit(hb, n = 0) { const nm = hb.querySelector('.nm'), lw = hb.querySelector('.lv'); if (!nm || !lw || !hb.classList.contains('shy')) return; if (!lw.offsetLeft) { if (n < 40) requestAnimationFrame(() => shyFit(hb, n + 1)); return; }
  nm.style.transform = ''; nm.style.maxWidth = 'none'; const av = lw.offsetLeft - nm.offsetLeft - 2, w = nm.scrollWidth; if (w > av && av > 0) nm.style.transform = `scaleX(${Math.max(.7, av / w).toFixed(3)})`; else nm.style.maxWidth = ''; }
/* v28.81 경완 '포켓몬 능력 변화 … 작게 띄우고 싶은데 시안 좀 보여줘' → '딱지는 a로 가자': 체력 박스 바깥에 랭크 변화 색 딱지(오르면 빨강 '공격▲2', 내리면 파랑). 상대는 박스 아래, 나는 박스 위, 더블은 박스 옆.
   기록 줄을 읽으며 바로 고치고(B.bst), 턴이 시작할 때마다 엔진 값으로 맞춤(바통터치·자기암시 같은 복사도). 많으면 크게 바뀐 3개 + '+N' */
const BST_KO = { atk: '공격', def: '방어', spa: '특공', spd: '특방', spe: '스피드', accuracy: '명중', evasion: '회피' };
function bstPaint(s) { if (!B) return; const hb = $b(SEL('hb', s)); if (!hb) return; let w = hb.querySelector('.bst'); const o = B.bst?.[s] || {};
  const L = Object.entries(o).filter(([k, v]) => v && BST_KO[k]).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])), M = L.slice(0, 3);
  const h = M.map(([k, v]) => `<i class="${v > 0 ? 'u' : 'd'}">${BST_KO[k]}${v > 0 ? '▲' : '▼'}${Math.abs(v)}</i>`).join('') + (L.length > 3 ? `<i class="m">+${L.length - 3}</i>` : '');
  if (!h) { w?.remove(); return; } if (!w) { w = document.createElement('span'); w.className = 'bst'; hb.appendChild(w); } if (w.innerHTML !== h) w.innerHTML = h; }
function bstLine(a) { if (!B) return; const k = a[1], S = B.bst = B.bst || {}, sd = id => id ? sideOf(id) : '', all = ['p', 'p2', 'e', 'e2'];
  const put = (s, f) => { if (!s) return; S[s] = f({ ...(S[s] || {}) }); bstPaint(s); };
  if (k === '-boost' || k === '-unboost') put(sd(a[2]), o => { o[a[3]] = Math.max(-6, Math.min(6, (o[a[3]] | 0) + (k === '-boost' ? 1 : -1) * (+a[4] || 0))); return o; });
  else if (k === '-setboost') put(sd(a[2]), o => { o[a[3]] = +a[4] || 0; return o; });
  else if (k === '-clearboost' || k === 'switch' || k === 'drag' || k === 'replace' || k === 'faint') put(sd(a[2]), () => ({}));
  else if (k === '-clearallboost') all.forEach(s => put(s, () => ({})));
  else if (k === '-clearnegativeboost') put(sd(a[2]), o => { for (const x in o) if (o[x] < 0) o[x] = 0; return o; });
  else if (k === '-clearpositiveboost') put(sd(a[2]), o => { for (const x in o) if (o[x] > 0) o[x] = 0; return o; });
  else if (k === '-invertboost') put(sd(a[2]), o => { for (const x in o) o[x] = -o[x]; return o; });
  else if (k === 'turn') { try { const btl = B.btl; [['p', btl.p1, 0], ['p2', btl.p1, 1], ['e', btl.p2, 0], ['e2', btl.p2, 1]].forEach(([s, sd2, i]) => { const pk = sd2?.active?.[i]; S[s] = pk && !pk.fainted ? { ...pk.boosts } : {}; bstPaint(s); }); } catch (e) {} } }
function paintHb(side, A) {
  const hb = $b(SEL('hb', side)); if (!A) { hb.classList.remove('on'); return; }
  { const nm = hb.querySelector('.nm'), mg = isMegaFm(A.fm); nm.textContent = A.nm; { const lw = hb.querySelector('.lv'); let si = lw.querySelector('.shico'); if (A.shiny && !si) { si = document.createElement('i'); si.className = 'shico'; si.setAttribute('aria-label', '이로치'); lw.prepend(si); } else if (!A.shiny && si) si.remove(); hb.classList.toggle('shy', !!A.shiny); nm.style.transform = nm.style.maxWidth = ''; if (A.shiny) requestAnimationFrame(() => shyFit(hb)); }   /* v28.38 경완 '색이 다른 포켓몬 나올 때는 이로치 표시 이름 옆에': 본 게임 이로치 별(.shico)을 이름과 ♂♀ 사이 (이름 칸 안에 넣으면 긴 이름에 잘려서 Lv 줄 앞에) */ hb.classList.toggle('gkm', mg); if (mg) { const i = document.createElement('i'); i.className = 'gkm-ic'; nm.appendChild(i); } { const dx = !!B?.gmx?.[side]; hb.classList.toggle('gkd', dx); if (dx) { const i = document.createElement('i'); i.className = 'gkd-ic'; nm.appendChild(i); } }   /* 경완 2026-11-15 '다이맥스 도트 아이콘 포켓몬 이름 옆에도' (DBK icon_dynamax) */ /* v23.78 경완 '테라스탈 후 배틀박스 이름 옆에 테라 아이콘' */ if (A.tera && TERA_I[A.tera]) { const i = document.createElement('i'); i.className = 'tera-ic'; i.style.backgroundImage = `url(${IMG}dbk/Tera/ty/${TERA_I[A.tera]}.png)`; nm.appendChild(i); } } hb.querySelector('.lvn').textContent = A.lv;   /* 경완 2026-11-12: 메가진화하면 이름 옆에 메가 구슬 (DBK UI icon_mega) */
  { let ty = hb.querySelector('.tym'); if (!ty) { ty = document.createElement('span'); ty.className = 'tym'; hb.appendChild(ty); } let T = SPECIES[A.tsp || A.sp]?.t || []; try { const L = A.pk?.getTypes?.(true); if (L?.length && !A.pk.terastallized) T = L.map(t => TY_EN.indexOf(t)).filter(t => t > 0); } catch (e) {} const k = String(A.tsp || A.sp) + ':' + T.join(','); if (ty.dataset.sp !== k) { ty.dataset.sp = k; ty.innerHTML = T.map(t => tyI(t)).join(''); } }   /* 경완 2026-11-12: 메가진화 등으로 바뀐 타입도 (배틀 엔진의 지금 타입) */   // v14.85 경완: HP 막대 왼쪽 빈 칸에 타입 아이콘 (시안 C)
  const sx = hb.querySelector('.sx'); sx.className = 'sx ' + (A.g || ''); sx.textContent = A.g === 'M' ? '♂' : A.g === 'F' ? '♀' : '';
  setHp(side, A.hp, A.mhp); setSt(side, A.st);
  if (side[0] === 'p') { const g = A.xpg; hb.querySelector('.xp>i').style.width = (g ? clampN(g, 0, 1) * 96 : 0) + 'px'; }
}
function setHp(side, hp, mhp, px = hpPx(hp, mhp)) {
  const hb = $b(SEL('hb', side)), f = hb.querySelector('.hp>i');
  f.style.width = px + 'px'; f.className = hpCol(px / 48);
  if (side[0] === 'p') { hb.querySelector('.hpn .c').textContent = Math.max(0, Math.round(hp)); hb.querySelector('.hpn .m').textContent = mhp; }
  if (side[0] === 'p') lowHp(px > 0 && px / 48 <= .2);
  hbBalls(side);
}
// 체력 상자 안 HP 띠 왼쪽에 남은 포켓몬 수 몬스터볼 (경완 2026-10-28 '각자의 포켓몬 정보 박스 내에')
function hbBalls(side) { const b = el?.querySelector(SEL('hb', side) + ' .hbb'); if (b && B) b.innerHTML = side[0] === 'e' && B.wild || side[0] === 'p' && B.train || B.dbl && (side === 'e2' || side === 'p') ? '' : balls(side[0]); }   /* v25.16 경완 '상대 배틀박스 두개 다 포켓몬 목록 볼 그래픽 붙어있는데': 더블은 한쪽에 한 줄만 — 위에 있는 박스(상대 e·내 p2)에만 */   /* v23.10 야생 포켓몬은 몬스터볼 줄 없음 */
async function drainHp(side, A, to) {
  const from = A.hp, p0 = hpPx(from, A.mhp), p1 = hpPx(to, A.mhp), n = Math.abs(p1 - p0);
  for (let i = 1; i <= n; i++) { if (!B) return; setHp(side, from + (to - from) * i / n, A.mhp, p0 + Math.sign(p1 - p0) * i); await wait(B.fast ? 8 : 17); }
  A.hp = to; setHp(side, to, A.mhp, p1);
}
// 내 포켓몬 체력이 빨강이면 본가처럼 삐삐 소리
function lowHp(on) {
  if (!B) return; if (on === !!B.lowT) return;
  if (on) { const me = B, f = () => { if (B !== me) { clearInterval(me.lowT); me.lowT = 0; return; } if (!me.btl.ended) se('HINSI'); }; f(); B.lowT = setInterval(f, 700); }   /* v28.34 경완 '체력 없는 경고음 소리 계속 나는 오류': 다음 층(새 B)으로 넘어가면 옛 삐삐는 스스로 멈춤 */ else { clearInterval(B.lowT); B.lowT = 0; }
}
const ST_X = { par: 0, frz: 1, slp: 2, psn: 3, tox: 3, brn: 4 };
function setSt(side, st) { const i = $b(SEL('hb', side) + ' .st'); i.className = 'st' + (st in ST_X ? ' s' + ST_X[st] : ''); hbBalls(side); stPat(side, st); }
// v21.89 [DBK] Animated Pokémon System 상태이상 무늬: 화상 빨강·마비 노랑·독 보라·얼음 하늘색이 몸 위에 짙어졌다 옅어짐 (불투명도 16~128/255, 0.05초마다 1씩, 60에서 시작)
const ST_PAT = { brn: '#ff0000', par: '#ffd800', psn: '#b200ff', tox: '#b200ff', frz: '#00ffff' };
function stPatDefs() { if (document.getElementById('btStPat')?.isConnected && (!el || el.contains(document.getElementById('btStPat')))) return; document.getElementById('btStPat')?.remove(); const lo = 16 / 255, hi = 128 / 255, half = 112 * .05;
  const d = document.createElement('div'); d.id = 'btStPat'; d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  d.innerHTML = `<svg width="0" height="0"><defs>${Object.entries(ST_PAT).map(([k, c]) => `<filter id="btSt_${k}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feFlood flood-color="${c}" flood-opacity="${(60 / 255).toFixed(3)}"><animate attributeName="flood-opacity" values="${lo.toFixed(3)};${hi.toFixed(3)};${lo.toFixed(3)}" dur="${half * 2}s" begin="-${((60 - 16) * .05).toFixed(2)}s" repeatCount="indefinite"/></feFlood><feComposite in2="SourceAlpha" operator="in"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode/></feMerge></filter>`).join('')}<filter id="btDmx" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feFlood flood-color="#ff1048" flood-opacity=".35"><animate attributeName="flood-opacity" values=".22;.48;.22" dur="1.6s" repeatCount="indefinite"/></feFlood><feComposite in2="SourceAlpha" operator="in"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode/></feMerge></filter></defs></svg>`;
  (el || document.body).appendChild(d); }   /* 배틀 화면 안에 둠: 숨긴 곳(display:none)에 있으면 필터가 안 먹음 */
// v21.89 기믹 연출 (그림 묶음 오기 전 CSS 판): 메가 = 무지개 빛 감싸고 하얗게 번쩍 → 메가 그림, Z = 금빛 기운, 테라 = 결정 반짝 + 타입 색, 다이맥스 = 붉게 커짐 + 붉은 구름
const msOf = it => typeof it?.megaStone === 'string' ? it.megaStone : Object.values(it?.megaStone || {})[0] || '';   // 새 쇼다운: {리자몽: 'Charizard-Mega-X'}
const gmStone = it => { const sp = msOf(it) ? PSim.Dex.species.get(msOf(it)) : null, base = sp ? PSim.Dex.species.get(sp.baseSpecies) : null, k = base ? SPECIES[base.num]?.n : ''; return k ? k + '나이트' + (/-([XYZ])$/.exec(sp.name)?.[1] || '') : itKo(it?.name); };
// v21.89 [DBK] 장면: gymb/dbk.js (플러그인 Ruby 시간표 그대로). 못 받으면 예전 CSS 연출
let dbkP = null;
const dbkLoad = () => window.GymDBK ? Promise.resolve(true) : (dbkP = dbkP || Promise.race([new Promise(r => { const x = document.createElement('script'); x.src = `gymb/dbk.js?v=${VER}`; x.onload = () => r(!!window.GymDBK); x.onerror = () => r(false); document.head.appendChild(x); }), wait(4000).then(() => false)]));
const dxImg = u => new Promise(r => { if (!u) return r(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => r({ w: i.naturalWidth, h: i.naturalHeight }); i.onerror = () => r(null); i.src = u; });
const frontOf = (X, fm) => gifUrl(X.sp, false, X.shiny, X.g === 'F', fm) || pkSrc(X.sp, { s: X.shiny });
async function dxMon(u) { const z = await dxImg(u); if (!z) return null; const g = await gifTop(u); return { url: u, w: z.w * 2, h: z.h * 2, top: (g?.t || 0) * 2 }; }   // 블랙·화이트 크기 그림 = Essentials 의 절반 → 2배
const DX_SE = { 'Psych Up': 'SUIKOMU', fog2: 'BOWA2', Earth1: 'KOUKA_H', Sword2: 'KOUKA_L', Ice5: 'KIRAKIRA2', Saint7: 'KIRAN', 'Battle recall': 'BOWA2', 'Battle throw': 'NAGERU', Explosion3: 'KOUKA_H', Charge: 'W076', Burst: 'W153' };   /* 메가 게이지 차오름 = 솔라빔 모으는 소리, 터짐 = 대폭발 (본가 플래티넘) */
const DX_MP3 = { 'DX Action': 'dxaction', 'Z-Move Title': 'ztitle', 'Tera Form': 'tform', 'Tera Break': 'tbreak' };   /* 테라 결정 소리 (경완 '테라 될 때 크리스탈 스러운 효과음 넣어줘'): 유리 종 소리로 만든 결정 생김·깨짐 */
function dxSe(n, pan) { if (DX_MP3[n]) { try { const a = new Audio(`${IMG}dbk/se/${DX_MP3[n]}.mp3`); a.volume = .8; a.play().catch(() => {}); } catch (e) {} return; } if (DX_SE[n]) se(DX_SE[n], { pan }); }
async function dxCtx(s, X, from, to, item) {
  const bg = $b('.bt-bg'), cs = getComputedStyle(bg), bu = (bg.style.backgroundImage.match(/url\("?([^")]+)"?\)/) || [])[1] || `${IMG}bt/bg_in1.png`, bp = cs.backgroundPosition.split(' ').map(v => parseFloat(v) * 2 + 'px').join(' ');
  let [mon, too, tr, it] = await Promise.all([dxMon(from), dxMon(to), dxImg(B.trU?.[s[0]]), dxImg(item)]);   /* v28.53 경완 '배틀에서 z 기술 쓸 때 연출 기본 캐릭터로 나옴': 더블 배틀 두 번째 자리(p2·e2)는 B.trU 에 없어 기본 그림으로 나왔음 → 편(s[0])으로 찾음 */
  if (!mon && from !== to) mon = await dxMon(pkSrc(X.sp, { s: X.shiny }));   // 움직이는 그림을 못 받으면 원래 모습 그림으로 (메가 모습으로 대신하면 진화 전부터 메가로 보임)
  return { host: $b('.bt-top'), path: `${IMG}dbk/`, opp: s[0] === 'e', wild: false, bg: { url: bu, pos: bp, size: '1024px 384px' }, base: { url: `${IMG}bt/pl_e.png`, w: 256, h: 128 },
    tr: { url: B.trU?.[s[0]] || `${IMG}tr/pt_m.png`, w: (tr?.w || 80) * 2, h: (tr?.h || 80) * 2 }, item: it ? { url: item, w: it.w > 40 ? it.w : it.w * 1.6, h: it.w > 40 ? it.h : it.h * 1.6 } : null,
    mon: mon || too, to: too || mon, se: n => dxSe(n, panOf(s)), cry: () => { try { GA.cry?.(X.sp, 0, 1, CRY_K); } catch (e) {} }, cryBig: () => { try { GA.cry?.(X.sp, 0, 1, CRY_K * 1.8, .5); GA.cry?.(X.sp, 0, .82, CRY_K * .9); } catch (e) {} vibBig(3, 3); } };   /* 메가진화 뒤 울음소리: 크게 + 메아리 + 낮은 겹소리 + 큰 진동 (경완 2026-11-12) */
}
const ZT_ID = { '10000000voltthunderbolt': 'TENMILLIONVOLTTHUNDERBOLT' };
async function gmFx(s, X, kind, ty) {
  const m = monEl(s); if (!m || !B) return; const pan = panOf(s), DBK = await dbkLoad();
  const swap = () => { m._tok = (m._tok || 0) + 1; showMon(s, X, true); playAnim(s, X); paintHb(s, X); gkBg(); };
  if (DBK && X && !((kind === 'mega' || kind === 'z' || kind === 'dmax' || kind === 'tera' && window.GymDBK?.teraFull) && s[0] === 'e') && (kind === 'mega' || kind === 'z' || kind === 'tera' || kind === 'dmax')) {   /* 경완 2026-11-12 '도전자 메가진화는 연출 없이 간단하게 빛나면서 바뀜' → 상대 메가진화는 아래 간단 연출 */
    try {
      { const mt = $b('.bt-msg .t'); if (mt) mt.textContent = ''; }   // 장면 동안 앞 대사는 지움
      if (kind === 'mega') { const c = await dxCtx(s, X, frontOf(X, X.fmPrev), frontOf(X, X.fm), `${IMG}dbk/it/mega-bracelet.png`)   /* 경완 '키스톤은 메가링' → 경완이 준 메가바클 그림 (2026-11-12) */, st = toID(ty || ''); if (st) { const z = await dxImg(`${IMG}dbk/it/${st}.png`); if (z) c.stone = { url: `${IMG}dbk/it/${st}.png`, w: z.w * 1.6, h: z.h * 1.6 }; }
        if (GymDBK.megaFull) { c.bt = el; c.top = $b('.bt-top'); c.monEl = m; c.onSwap = () => { if (X.gmPend) { X.gmPend = 0; swap(); } };
          const bm = window.GymBGM?.name; M('stop', .25); M('play', 'shinka');   // 경완 2026-11-12: 메가진화 동안 배틀 곡 끊고 진화 곡, 끝나면 다시 배틀 곡
          await GymDBK.megaFull(c); M('stop', .5); if (bm && B) setTimeout(() => { if (B && window.GymBGM?.name == null) M('play', bm); }, 550); } else await GymDBK.mega(c); if (X.gmPend) { X.gmPend = 0; swap(); } return; }   // 경완 2026-11-12: 전체 화면 메가진화
      if (kind === 'z') { const zid = ty?.id || '', zt = zid && (ZT_ID[zid] || zid.toUpperCase()), c = await dxCtx(s, X, frontOf(X, X.fm), frontOf(X, X.fm), `${IMG}dbk/it/ZRING.png`), cr = toID(ty?.item || '');
        if (cr) { const z = await dxImg(`${IMG}dbk/it/${cr.toUpperCase()}.png`); if (z) c.stone = { url: `${IMG}dbk/it/${cr.toUpperCase()}.png`, w: z.w, h: z.h }; }
        c.type = ty?.type || 'Normal'; el.dataset.zt = TY_EN.indexOf(c.type) > 0 ? TY_EN.indexOf(c.type) : 1; if (zt && PSim.Dex.moves.get(zid).isZ && PSim.Dex.moves.get(zid).category !== 'Status') { const T = await dxImg(`${IMG}dbk/Z-Power/Z-Titles/${zt}.png`); if (T) { c.title = `${IMG}dbk/Z-Power/Z-Titles/${zt}.png`; c.titleW = T.w; c.titleH = T.h; c.upper = /^(catastropika|10000000voltthunderbolt|letssnuggleforever)$/.test(zid); } }
        if (GymDBK.zFull) { await Promise.race([loadEss(), wait(1500)]); c.bt = el; c.top = $b('.bt-top'); c.monEl = m; c.zName = mvKo(zid) || 'Z기술'; await GymDBK.zFull(c); return; }   /* 경완 2026-11-13: Z기술 전체 화면 연출 (본가·애니 고증) */
        await GymDBK.zmove(c); return; }
      if (kind === 'tera') { const c = await dxCtx(s, X, frontOf(X, X.fm), frontOf(X, X.fm), `${IMG}dbk/it/TERAORB.png`); c.type = ty; c.pat = `${IMG}dbk/pat/tera_pattern_${String(ty || '').toUpperCase()}.png`;
        if (GymDBK.teraFull) { c.bt = el; c.top = $b('.bt-top'); c.monEl = m; c.icon = TERA_I[ty] ? `${IMG}dbk/Tera/ty/${TERA_I[ty]}.png` : ''; c.tyKo = TYK[ty] || ''; c.onSwap = () => teraOn(s, ty); const bm = window.GymBGM?.name; M('stop', .25); M('play', 'teraSv');   /* 경완 '다이맥스랑 bgm 다르게하고 메진처럼 테라스탈 할 때만 나오게': 메가진화(shinka)처럼 연출 동안만 아르세우스 강림 곡, 끝나면 원래 배틀 곡 */
          await GymDBK.teraFull(c); M('stop', .5); if (bm && B) setTimeout(() => { if (B && window.GymBGM?.name == null) M('play', bm); }, 550); teraOn(s, ty); return; }   /* 경완 2026-11-19 '본가 테라스탈 연출 찾아보고 메진 거다이 수준으로': 오브에 힘 모음 → 던짐 → 결정이 감쌈 → 깨지며 보석 관 */
        await GymDBK.tera(c); teraOn(s, ty); return; }
      if (kind === 'dmax') { const c = await dxCtx(s, X, frontOf(X, X.fm0 ?? X.fm), frontOf(X, X.fm), `${IMG}dbk/it/DYNAMAXBAND.png`); c.ball = c.ballOpen = `${IMG}dbk/it/poke-ball.png`; c.ballS = new URL(`${IMG}ball/mon.png`, location.href).href; c.ballW = c.ballH = 48; c.pat = `${IMG}dbk/pat/dynamax.png`; c.calyrex = X.sp === 898;
        if (GymDBK.dmaxFull) { c.bt = el; c.top = $b('.bt-top'); c.monEl = m; c.gmax = B.gmx?.[s] === 2; c.trB = s[0] === 'p' ? B.trBU : null; c.raw = n => se(n, { pan }); c.gxTop = gxTop; c.onSwap = () => { swap(); dmaxOn(s, X); };   /* 경완 2026-11-14 '거다이맥스도 메가·Z기술처럼 전체화면, 본가 소드실드 연출 비슷하게' */
          c.bgImg = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = c.bg.url; setTimeout(() => r(i.complete && i.naturalWidth ? i : null), 1500); }); c.bgX = -parseFloat(getComputedStyle($b('.bt-bg')).backgroundPosition) || 0;
          await GymDBK.dmaxFull(c); await wait(B.fast ? 300 : 1300); return; }
        await GymDBK.dynamax(c); swap(); dmaxOn(s, X); return; }
    } catch (e) { console.error(e); }
  }
  // 경완 2026-11-12 '도전자 메가진화 간단 연출에도 효과음, 메가 마크가 한 번 돌면서 상대 포켓몬 위에': 기운 모음(SUIKOMU) → 바뀔 때 반짝·쾅 → 위에 메가 마크
  const zE = kind === 'z' && s[0] === 'e', zt = zE ? Math.max(1, TY_EN.indexOf(ty?.type || 'Normal')) : 0;   /* v24.51 경완 '도전자 Z기술도 메가처럼 간단하게': 트레이너 뒤로 → 금빛으로 빛남 → 그 타입 Z크리스탈 마크가 돌며 위에 → Z파워 기운 */
  const mgMark = () => { if (kind !== 'mega' && !zE) return; const k = document.createElement('i'); k.className = 'gm-mark' + (zE ? ' gm-zm' : ''); k.style.backgroundImage = zE ? `url(${IMG}dbk/Z-Power/zc/${zt}.svg)` : `url(${IMG}dbk/Mega/mark.png)`; const top = $b('.bt-top'), r = m.querySelector('img')?.getBoundingClientRect() || m.getBoundingClientRect(), t0 = top.getBoundingClientRect(), z = t0.width / (top.offsetWidth || t0.width); k.style.left = (r.left + r.width / 2 - t0.left) / z + 'px'; k.style.top = Math.max(2, (r.top - t0.top) / z - 4) + 'px'; top.appendChild(k); setTimeout(() => k.remove(), 1700); };   // 포켓몬 칸 밖(위 화면)에 붙임: 그림이 바뀌며 칸을 다시 그려도 안 지워지게
  // 경완 2026-11-12 '빛나기 전에 도전자 포켓몬 뒤로 트레이너가 잠깐 들어왔다가 진화시키고 나감'
  const trE = s[0] === 'e' && (kind === 'mega' || zE) ? $b('.bt-tr.e') : null, trWas = trE?.className;
  if (trE) { trE.classList.remove('away'); trE.classList.add('mgin'); await wait(B.fast ? 250 : 600); }
  if (kind === 'mega' || kind === 'primal' || zE) { se(kind === 'primal' ? 'KOUKA_M' : 'SUIKOMU', { pan });
    // 경완 2026-11-12 '여전히 빛 효과로 스프라이트 주변 박스 경계선 보임': 아이폰은 그림에 filter 를 걸면 네모 칸이 비침 → filter 없이 하얀 판(그림 모양 mask)·둥근 빛(그라데이션)만 씀
    const cl = m.querySelector('.clip'), img = cl?.querySelector('img'), au = document.createElement('i');   /* v24.51 경완 '도전자 Z파워 실루엣이 어긋남': 아이폰은 움직이는 gif 를 캔버스에 그리면 첫 칸만 그려져 몸과 어긋남 → 그림 자체에 SVG 필터(그림 모양 안에만 색 채움, 투명한 곳은 그대로라 네모 칸 없음)를 걸어 항상 같이 움직임 */
    au.className = 'gm-au'; stPatDefs(); const host = document.getElementById('btStPat')?.querySelector('defs'), fid = 'btSil_' + s; document.getElementById(fid)?.remove();
    const flt = document.createElementNS('http://www.w3.org/2000/svg', 'filter'); flt.id = fid; flt.setAttribute('color-interpolation-filters', 'sRGB'); flt.setAttribute('x', 0); flt.setAttribute('y', 0); flt.setAttribute('width', 1); flt.setAttribute('height', 1);
    flt.innerHTML = `<feFlood flood-color="${zE ? '#ffe680' : '#fff'}" flood-opacity="0"/><feComposite in2="SourceAlpha" operator="in" result="f"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="f"/></feMerge>`; host?.appendChild(flt); const fl = flt.querySelector('feFlood');
    const fit = () => { const im = cl?.querySelector('img'); if (!im) return; au.style.left = im.offsetLeft + 'px'; au.style.top = im.offsetTop + 'px'; au.style.width = im.offsetWidth + 'px'; au.style.height = im.offsetHeight + 'px'; au.style.transform = im.style.transform || ''; if (im.style.filter !== `url("#${fid}")`) im.style.filter = `url(#${fid})`; };
    let live = 1, ph = 0, t0 = performance.now(), op = 0; const dIn = B.fast ? 400 : 900; const draw = () => { if (!live) return; const t = performance.now() - t0;
      op = ph === 0 ? Math.min(1, t / dIn) ** 2 * .95 : ph === 1 ? 1 : Math.max(0, 1 - t / 600); try { fl.setAttribute('flood-opacity', op.toFixed(3)); fit(); } catch (e) {} requestAnimationFrame(draw); };   // 그림 칸(2장 그림·팬 도트 줄)이 움직이는 대로 매 프레임
    if (cl && img) { fit(); cl.prepend(au); draw(); }
    if (zE) au.classList.add('gz'); const gk = zE ? 'zf' : kind; m.classList.add('gm-' + gk); await wait(dIn); ph = 1; await wait(260); if (X?.gmPend) { X.gmPend = 0; swap(); fit(); }
    ph = 2; t0 = performance.now(); au.classList.add('out'); setTimeout(() => { live = 0; const im = cl?.querySelector('img'); if (im && im.style.filter.includes(fid)) im.style.filter = m._patF || ''; flt.remove(); au.remove(); }, 650); if (kind === 'mega' || zE) { se('KIRAN', { pan }); se('KOUKA_H', { pan }); vib(2); mgMark(); } await wait(kind === 'mega' || zE ? 1100 : 420); m.classList.remove('gm-' + gk); if (trE) { trE.classList.remove('mgin'); trE.className = trWas; } try { if (X) GA.cry?.(X.sp, 0, 1, CRY_K); } catch (e) {} return; }
  if (kind === 'z') { se('KOUKA_M', { pan }); m.classList.add('gm-z'); await wait(B.fast ? 400 : 1000); m.classList.remove('gm-z'); return; }
  if (kind === 'tera' && s[0] === 'e' && window.GymDBK?.teraMini) {   /* 경완 2026-11-19: 도전자 테라스탈은 메가·거다이맥스처럼 화면 안 커지고 그 자리에서 — 트레이너 들어옴 → 결정 조각이 감쌈 → 깨지며 보석 관 */
    const tr = $b('.bt-tr.e'), trW = tr?.className; if (tr) { tr.classList.remove('away'); tr.classList.add('mgin'); await wait(B.fast ? 250 : 600); }
    const top = $b('.bt-top'), r = m.querySelector('img')?.getBoundingClientRect() || m.getBoundingClientRect(), t0 = top.getBoundingClientRect(), z = t0.width / (top.offsetWidth || t0.width);
    se('SUIKOMU', { pan }); m.classList.add('gm-tera'); el.classList.add('tmon'); await GymDBK.teraMini(top, (r.left + r.width / 2 - t0.left) / z, (r.top + r.height / 2 - t0.top) / z, r.width / z, r.height / z, ty, n => dxSe(n, pan)); m.classList.remove('gm-tera'); el?.classList.remove('tmon');
    teraOn(s, ty); se('KIRAN', { pan }); vib(2); await wait(B.fast ? 400 : 900); if (tr) { tr.classList.remove('mgin'); tr.className = trW; } try { if (X) GA.cry?.(X.sp, 0, 1, CRY_K); } catch (e) {} return; }
  if (kind === 'tera') { se('KOUKA_M', { pan }); m.classList.add('gm-tera'); await wait(B.fast ? 500 : 1100); m.classList.remove('gm-tera'); teraOn(s, ty); return; }
  if (kind === 'dmax' && s[0] === 'e') {   /* v25.35 경완 '도전자가 하는 다이맥스는 메가·Z기술처럼 화면 커지지 않고 간단하게 (근데 볼에 들어갔다가 커진 후 나오는 연출이긴 해야됨)': 트레이너 들어옴 → 볼로 돌아감 → 볼이 붉게 빛나며 기운을 빨아들이고 커짐 → 붉게 번쩍 터지며 나옴 (크기는 그대로) → 하늘 배경·구름 */
    const tr = $b('.bt-tr.e'), trW = tr?.className, F = B.fast ? .5 : 1, fx = $b('.bt-fx'), x = 176 + slx(s), y = 46 + sly(s);
    if (tr) { tr.classList.remove('away'); tr.classList.add('mgin'); await wait(550 * F); }
    se('SUIKOMU', { pan }); m.classList.add('recall'); await wait(430); m.classList.remove('on', 'recall');
    const b = pbEl('mon'); b.classList.remove('spin'); b.classList.add('gxb'); fx?.appendChild(b); const at = (k, dy = 0, r = 0) => ({ transform: `translate(${x}px,${y + dy}px) rotate(${r}deg) scale(${k})` });
    await b.animate([at(.2), at(.8)], { duration: 220 * F, easing: 'ease-out', fill: 'forwards' }).finished.catch(() => {});
    se('KOUKA_M', { pan }); for (let j = 0; j < 14; j++) { const p = document.createElement('i'); p.className = 'gxp'; const a = j / 14 * Math.PI * 2; p.style.left = x + 'px'; p.style.top = y + 'px'; fx?.appendChild(p);
      p.animate([{ transform: `translate(${Math.cos(a) * 70}px,${Math.sin(a) * 50}px) scale(1.3)`, opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'translate(0,0) scale(.3)', opacity: 0 }], { duration: 650 * F, delay: j * 50 * F, easing: 'ease-in', fill: 'both' }); setTimeout(() => p.remove(), 1600 * F); }
    await b.animate([at(.8), at(1.4, -4, -8), at(1.9, -6, 8), at(2.5, -8, -6), at(3, -10, 0)], { duration: 1400 * F, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {});
    se('KIRAN', { pan }); se('KOUKA_H', { pan }); vib(2); b.classList.add('open'); ballBurst(s, 'mon', 176, y - 4);
    const fl = document.createElement('i'); fl.className = 'gxfl'; fl.style.setProperty('--x', x + 60 + 'px'); fl.style.setProperty('--y', y + 120 + 'px'); fx?.appendChild(fl); fl.animate([{ opacity: 0 }, { opacity: 1, offset: .25 }, { opacity: 0 }], { duration: 700 * F, fill: 'both' }); setTimeout(() => fl.remove(), 800 * F);
    swap(); m.classList.add('on', 'gxin'); dmaxOn(s, X); setTimeout(() => b.remove(), 120); se('BOWA2', { pan });
    await wait(750 * F); m.classList.remove('gxin'); if (tr) { tr.classList.remove('mgin'); tr.className = trW; } try { if (X) GA.cry?.(X.sp, 0, 1, CRY_K); } catch (e) {} await wait(500 * F); return; }
  if (kind === 'dmax') { se('KOUKA_M', { pan }); m.classList.add('fmc'); await wait(260); swap(); m.classList.remove('fmc'); dmaxOn(s, X); await wait(B.fast ? 400 : 900); try { if (X) GA.cry?.(X.sp, 0, 1, CRY_K); } catch (e) {} return; }
  if (kind === 'undmax' || kind === 'undmaxF') { se('BOWA2', { pan }); m.classList.add('gxout'); await wait(B.fast ? 300 : 650); dmaxOff(s); swap(); se('KOUKA_L', { pan }); await wait(kind === 'undmaxF' ? (B.fast ? 150 : 300) : B.fast ? 400 : 1300); m.classList.remove('gxout'); }   /* 본가처럼 붉은 기운이 빠져나가며 원래 크기로 (화면도 다시 가까이) */
}
// 배틀 중 무늬 ([DBK] Dynamax [003] UI.rb / Terastallization [002] UI.rb): 그림 위에 무늬를 불투명도 150 으로 겹쳐 흘림. 다이맥스는 1.5배
/* v23.78 경완 '테라스탈 오버레이 효과랑 포켓몬 스프라이트 움직임이랑 안 맞아': 무늬를 따로 겹친 칸(그림을 가면으로)으로 두면 움직이는 gif·공격 모션을 못 따라감 → 그림 자체에 SVG 필터로 입힘 (그림이 움직이는 대로 같이 감) */
function patOn(s, cls, url, size, tint) { const m = monEl(s), img = m?.querySelector('.clip img'); if (!img) return; m.querySelector('.dpat')?.remove(); stPatDefs();
  const host = document.getElementById('btStPat')?.querySelector('defs'); if (!host) return; const [w, h] = size.split(' ').map(parseFloat), id = 'btPat_' + s; document.getElementById(id)?.remove();
  const f = document.createElementNS('http://www.w3.org/2000/svg', 'filter'); f.id = id; f.setAttribute('color-interpolation-filters', 'sRGB'); f.setAttribute('x', 0); f.setAttribute('y', 0); f.setAttribute('width', 1); f.setAttribute('height', 1);
  f.innerHTML = `<feImage href="${url}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="i"/><feTile in="i" result="t"/><feComposite in="t" in2="SourceAlpha" operator="in" result="m"/><feComponentTransfer in="m" result="o"><feFuncA type="linear" slope=".588"><animate attributeName="slope" values=".5;.7;.5" dur="2.4s" repeatCount="indefinite"/></feFuncA></feComponentTransfer><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="o"/></feMerge>`;
  /* 경완 '크리스탈 그래픽 좀 짜치는데 본가 참고해서': 테라스탈 몸 = 타입 색 유리빛 + 무늬 + 흰 결정 테두리 (본가처럼 몸 전체가 보석처럼) */
  if (tint) f.innerHTML = `<feFlood flood-color="${tint}" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in" result="ct"/><feBlend in="ct" in2="SourceGraphic" mode="screen" result="g0"/><feComposite in="g0" in2="SourceGraphic" operator="arithmetic" k2=".26" k3=".8" result="g"/>`
    + `<feImage href="${url}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="i"/><feTile in="i" result="t"/><feComposite in="t" in2="SourceAlpha" operator="in" result="m"/><feComponentTransfer in="m" result="o"><feFuncA type="linear" slope=".4"><animate attributeName="slope" values=".3;.52;.3" dur="2.4s" repeatCount="indefinite"/></feFuncA></feComponentTransfer>`
    + `<feMorphology in="SourceAlpha" operator="erode" radius="1.4" result="er"/><feComposite in="SourceAlpha" in2="er" operator="out" result="rim"/><feFlood flood-color="#fff" flood-opacity=".85" result="w"/><feComposite in="w" in2="rim" operator="in" result="rw"/>`
    + `<feMerge><feMergeNode in="g"/><feMergeNode in="o"/><feMergeNode in="rw"/></feMerge>`;
  host.appendChild(f); m._patF = `url(#${id})`; img.style.filter = m._patF; }
const patOff = s => { const m = monEl(s), img = m?.querySelector('.clip img'); if (!m) return; m.querySelector('.dpat')?.remove(); if (m._patF && img) img.style.filter = ''; m._patF = null; };
function teraOn(s, ty) { const m = monEl(s); m.classList.add('tera'); patOn(s, 'tp', `${IMG}dbk/pat/tera_pattern_${String(ty || '').toUpperCase()}.png`, '300px 300px', window.GymDBK?.tyCol ? `rgb(${GymDBK.tyCol(ty)[0].join(',')})` : ''); stPat(s, ''); tcOn(s, ty); if (s[0] === 'p') gkBg(); }
/* 경완 2026-11-19 '포켓몬 위에 오버레이 되는 타입 크리스탈': 본가처럼 테라스탈한 동안 머리 위에 타입 모양 테라 보석 관(GymDBK.teraCrown) + 몸에 반짝이·빛 쓸기. 그림이 움직이는 대로 매 프레임 머리(gxTop) 위에 */
const TC = {};
function tcOff(s) { const st = TC[s]; if (!st) return; st.live = 0; st.el.remove(); delete TC[s]; }
let TCF = null; function tcFace() { if (!TCF) { TCF = {}; fetch(IMG + 'pk/face.json').then(r => r.json()).then(d => { TCF = d; }).catch(() => {}); } }   /* 종마다 얼굴 상자 (경완이 편집 페이지로 고친 값, 관장 카드 mecFace 와 같은 파일) */
function tcOn(s, ty) { tcOff(s); tcFace(); const m = monEl(s), mw = m?.closest('.bt-mw'); if (!mw || !window.GymDBK?.crownUrl) return;
  const el = document.createElement('div'); el.className = 'bt-tcr'; el.innerHTML = `<i class="cr" style="background-image:url(&quot;${GymDBK.crownUrl(ty)}&quot;)"></i>${'<b></b>'.repeat(4)}`; mw.appendChild(el);
  const st = TC[s] = { el, live: 1 }, cr = el.firstChild, tw = [...el.querySelectorAll('b')], [li] = GymDBK.tyCol(ty); el.style.setProperty('--tl', `rgb(${li.join(',')})`);
  const loop = () => { if (!st.live) return; requestAnimationFrame(loop); if (document.hidden) return; const img = m.querySelector('.clip img'); if (!img || !img.offsetWidth || m.classList.contains('faint') || !m.classList.contains('tera')) { el.style.opacity = 0; if (!m.classList.contains('tera')) tcOff(s); return; }
    let R = mw.getBoundingClientRect(), q = R.width / (mw.offsetWidth || 256) || 1, r = img.getBoundingClientRect(), w = r.width / q, h = r.height / q, G = gxTop(img), cw = Math.max(44, Math.min(150, w * .9))   /* 경완 '왕관은 포켓몬 머리 위에 크게': 본가처럼 몸 폭만큼 */, x = (r.left - R.left) / q + w * G.x, y = (r.top - R.top) / q + h * G.y;
    const F = s[0] !== 'p' && G.b && m._sp && TCF?.[m._sp];   /* 경완 '머리에 맞추는 것만 수정': 상대(앞모습)는 맨 위 픽셀(날개·뿔 끝) 말고 face.json 얼굴 상자 위에 */
    if (F) { const [b0, b1, b2, b3] = G.b, fl = /matrix\(-/.test(getComputedStyle(img).transform), fx = fl ? 1 - (F[0] + F[2]) / 2 : (F[0] + F[2]) / 2; x = (r.left - R.left) / q + w * (b0 + (b2 - b0) * fx); y = (r.top - R.top) / q + h * (b1 + (b3 - b1) * F[1]); cw = Math.max(40, Math.min(cw, w * (b2 - b0) * (F[2] - F[0]) * 1.25)); }   /* 관 폭 = 얼굴 폭쯤 (몸 폭이면 큰 종은 얼굴을 덮음) */
    const top = 2; { const room = y + cw * .84 * .2 - top; if (cw * .84 > room) cw = Math.max(40, room / .84); }   /* 경완 '배틀화면에서 왕관이 배틀박스 가리지 않게': 관은 늘 체력 박스 밑(gym.css .bt:has(.bt-tcr) .bt-hb), 화면 위로 넘칠 때만 줄임 */
    let cy = Math.max(top, F ? y - cw * .84 * .92 : y + h * .2 - cw * .84 * .95);   /* 경완 '이거 왕관이니까 포켓몬들 머리 위에 얹어줘': 받침 띠가 머리 꼭대기에 걸치게 */
    el.style.opacity = getComputedStyle(m).opacity; cr.style.cssText = `background-image:${cr.style.backgroundImage};width:${cw}px;height:${cw * .84}px;left:${x - cw / 2}px;top:${cy}px`;
    tw.forEach((b, i) => { if (!b._t || performance.now() > b._t) { b._t = performance.now() + 900 + Math.random() * 1400; b.style.left = (r.left - R.left) / q + w * (.2 + Math.random() * .6) + 'px'; b.style.top = (r.top - R.top) / q + h * (G.y + (1 - G.y) * (.1 + Math.random() * .7)) + 'px'; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); } }); };
  requestAnimationFrame(loop); }
function dmaxOn(s, X) { const m = monEl(s); m.classList.add('dmx'); patOn(s, 'dp', `${IMG}dbk/pat/${X?.sp === 898 ? 'CALYREX' : 'dynamax'}.png`, '400px 96px'); stPat(s, ''); gxOn(s); }
function dmaxOff(s) { const m = monEl(s); m.classList.remove('dmx'); patOff(s); gxOff(s); }
/* 경완 2026-11-14 '거다이맥스 후 배틀화면: 내 포켓몬은 커지고 거다이맥스처럼 빨간 구름 드리운 상태, 상대 포켓몬은 커진만큼 작아져있고, 배경이 하늘 혹은 실내일 경우 천장까지 보이는 배경으로'
   → 카메라가 뒤로 물러난 듯: 배경을 줄이고 잘린 위쪽을 하늘·천장으로 이어 그린 캔버스(GymDBK.gxBg), 다이맥스한 쪽은 크게·다른 쪽은 작게(.bt.gx-p / .gx-e), 머리 위 붉은 구름 고리(GymDBK.gxRing, 포켓몬 뒤·앞 두 캔버스) */
const GX = {};
function dmBack() { if (!B || !B.dmPrev || Object.values(B.gmx || {}).some(v => v)) return; const p = B.dmPrev; B.dmPrev = null; if (window.GymBGM?.name === 'dmax') M('play', p, { fade: .5 }); }   /* 어느 쪽도 다이맥스가 아니면 다이맥스 전 배틀 곡으로 */
function gxLay() { if (!el || !B) return; const on = k => Object.keys(B.gmx || {}).some(s => s[0] === k && B.gmx[s]); el.classList.toggle('gx-p', on('p')); el.classList.toggle('gx-e', on('e'));
  const any = on('p') || on('e'), cur = el.querySelector('.bt-gxbg');
  if (!any) { if (cur) { cur.classList.remove('on'); setTimeout(() => { if (!el?.classList.contains('gx-p') && !el?.classList.contains('gx-e')) cur.remove(); }, 1500); } return; }
  if (cur) { cur.classList.add('on'); return; } const bg = $b('.bt-bg'), u = (bg?.style.backgroundImage.match(/url\("?([^")]+)"?\)/) || [])[1]; if (!u || !window.GymDBK?.gxBg) return;
  const im = new Image(); im.onload = () => { if (!el || el.querySelector('.bt-gxbg') || !(el.classList.contains('gx-p') || el.classList.contains('gx-e'))) return; const E = 96, cv = GymDBK.gxBg(im, -parseFloat(getComputedStyle(bg).backgroundPosition) || 0, u, { z: .7, ext: E, py: 150, red: .8 }); cv.className = 'bt-gxbg'; cv.style.top = -E + 'px'; cv.style.height = 192 + E + 'px'; cv.style.transformOrigin = `128px ${150 + E}px`; bg.after(cv); requestAnimationFrame(() => requestAnimationFrame(() => cv.classList.add('on'))); }; im.src = u; }
function gxOn(s) { const m = monEl(s), mw = m?.closest('.bt-mw'); if (!mw || !window.GymDBK?.gxRing) return; gxOff(s, 1); gxLay();
  const mk = k => { const c = document.createElement('canvas'); c.className = 'bt-gxc ' + k; c.width = (256 + GXC_L * 2) * 2; c.style.width = 256 + GXC_L * 2 + 'px'; c.style.left = -GXC_L + 'px'; c.height = Math.max(200, mw.offsetHeight * 2) + GXC_UP * 2; c.style.top = -GXC_UP + 'px'; return c; }, cb = mk('b'), cf = mk('f'); mw.insertBefore(cb, mw.firstChild); mw.appendChild(cf);
  const ring = GymDBK.gxRing(16, s[0] === 'e' ? 7 : 3), st = GX[s] = { cb, cf, live: 1, a: 0, to: 1 }, t0 = performance.now(), gb = cb.getContext('2d'), gf = cf.getContext('2d');
  const loop = now => { if (!st.live) return; requestAnimationFrame(loop); if (document.hidden) return; st.a += (st.to - st.a) * .06; if (st.to === 0 && st.a < .02) { st.live = 0; cb.remove(); cf.remove(); return; }
    const img = m.querySelector('.clip img'), R = mw.getBoundingClientRect(), q = R.width / (mw.offsetWidth || 256) || 1; [gb, gf].forEach(g => { g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 256 + GXC_L * 2, cb.height / 2); g.translate(GXC_L, GXC_UP); }); if (!img || !img.offsetWidth || m.classList.contains('faint')) return;
    const r = img.getBoundingClientRect(), w = r.width / q, G = gxTop(img), cx = (r.left - R.left) / q + w * G.x, top = (r.top - R.top) / q, rx = Math.max(22, Math.min(54, w * .4)) * (G.s || 1), cy = top + r.height / q * G.y - (G.o ? 0 : rx * (s[0] === 'p' ? .05 : -.1)), t = (now - t0) / 1000;   /* 경완 2026-11-15 '커졌을 때 상단 모습 잘리지 않게': 구름 고리를 그림 맨 위(투명 빼고 실제 머리)보다 위에 띄움 */
    ring(gb, t, cx, cy, rx, rx * .22, 'b', st.a); ring(gf, t, cx, cy, rx, rx * .22, 'f', st.a); };
  requestAnimationFrame(loop); }
const GXC = {pikachu: [[.35,.3], [.5,.3]], eevee: [[.25,.12,.8], [.3,.1,.8]], alcremie: [[.5,.12,.8], [.5,.12,.8]], meowth: [[.3,.3,.8], [.8,.2,.8]], venusaur: [[.5,.02], [.5,.02]], charizard: [[.82,.45,.8], [.15,.45,.8]], blastoise: [[.2,.1,.8], [.75,.06,.8]], gengar: [[.55,.02], [.5,.02]], butterfree: [[.5,.45,.5], [.5,.45,.5]], machamp: [[.5,.52,.9], [.5,.55,.9]], kingler: [[.45,.2,.8], [.45,.25,.8]], lapras: [[.65,.08,.8], [.45,.05,.8]], snorlax: [[.4,.02,.8], [.45,.02,.8]], garbodor: [[.4,.05], [.55,.05]], melmetal: [[.5,.08,.7], [.5,.08,.7]], rillaboom: [[.45,.3,.7], [.5,.3,.7]], cinderace: [[.4,.05,.7], [.45,.05,.7]], inteleon: [[.5,.4,.8], [.5,.4,.8]], corviknight: [[.5,.35,.8], [.5,.35,.8]], orbeetle: [[.6,.5,.8], [.45,.5,.8]], drednaw: [[.45,.12,.8], [.8,.15,.8]], coalossal: [[.45,.02], [.45,.02]], flapple: [[.5,.25,.7], [.5,.25,.7]], appletun: [[.5,.25,.7], [.5,.25,.7]], sandaconda: [[.5,.05,.8], [.5,.05,.8]], centiskorch: [[.92,.6,.7], [.08,.6,.7]], hatterene: [[.3,.1,.8], [.6,.1,.8]], grimmsnarl: [[.45,.05,.8], [.5,.05,.8]], copperajah: [[.75,.02,.8], [.35,.02,.8]], duraludon: [[.45,.3,.8], [.5,.3,.8]], toxtricity: [[.65,.08,.8], [.2,.05,.8]], toxtricitylowkey: [[.65,.08,.8], [.2,.05,.8]], urshifu: [[.5,.08,.8], [.5,.08,.8]], urshifurapidstrike: [[.55,.08,.8], [.5,.05,.8]]};   /* 경완 2026-11-15 '거다이 폼마다 구름 위치가 다를텐데' + 본가 거다이맥스 그림 34장: 폼별 구름 자리 [앞 그림, 뒷모습] = [가로, 세로(실제 그림 테두리 안 비율), 크기] */
const GXC_UP = 80, GXC_L = 96, GXT = {};   /* GXC_L: 옆으로 늘린 길이 (경완 '레이아웃 개판' — 꼬리 옆 구름이 캔버스 왼쪽에서 잘림) */
   /* 구름 캔버스를 위로 늘린 길이, 그림별 실제 맨 위 줄(비율) */
function gxTop(img, I) { const u = img.currentSrc || img.src; if (u in GXT && !I) return GXT[u]; if (!I) GXT[u] = { y: .07, x: .5 }; I = I || img; try { const w = I.naturalWidth, h = I.naturalHeight; if (!w || !h) { const g = GXT[u]; if (I === img) delete GXT[u]; return g; }   /* 그림이 아직 안 받아졌을 때 기본값이 굳어 다시 안 재던 것 */ const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(I, 0, 0); const d = x.getImageData(0, 0, w, h).data, A = (i, y) => d[(y * w + i) * 4 + 3] > 40;
  let y0 = -1, y1 = -1; for (let y = 0; y < h && y0 < 0; y++) for (let i = 0; i < w; i++) if (A(i, y)) { y0 = y; break; } for (let y = h - 1; y >= 0 && y1 < 0; y--) for (let i = 0; i < w; i++) if (A(i, y)) { y1 = y; break; } if (y0 < 0) return GXT[u];
  const band = y0 + Math.max(3, Math.round((y1 - y0) * .18)); let sx = 0, n = 0; for (let y = y0; y <= band; y++) for (let i = 0; i < w; i++) if (A(i, y)) { sx += i; n++; }   /* 경완 2026-11-15 '구름 위치는 본가 거다이맥스 폼 이미지 보고': 맨 위 18% 줄(머리·볏)의 가운데 위에 구름 */
  { let x0 = w, x1 = -1; for (let y = y0; y <= y1; y++) for (let i = 0; i < w; i++) if (A(i, y)) { if (i < x0) x0 = i; if (i > x1) x1 = i; } GXT[u] = { y: y0 / h, x: n ? sx / n / w : .5, b: [x0 / w, y0 / h, (x1 + 1) / w, (y1 + 1) / h] }; }   /* b = 보이는 그림 상자 (테라 관이 face.json 얼굴 상자를 그림 위에 놓을 때) */
  const nm = (u.match(/([a-z]+)gmax\.gif/) || [])[1] || '', [k, bk] = GXC[nm] ? [nm, 0] : nm[0] === 'b' && GXC[nm.slice(1)] ? [nm.slice(1), 1] : nm.slice(0, 2) === 'bs' && GXC[nm.slice(2)] ? [nm.slice(2), 1] : nm[0] === 's' && GXC[nm.slice(1)] ? [nm.slice(1), 0] : ['', 0], o = k && GXC[k][bk];
  if (o) { let x0 = w, x1 = -1; for (let y = y0; y <= y1; y++) for (let i = 0; i < w; i++) if (A(i, y)) { if (i < x0) x0 = i; if (i > x1) x1 = i; } GXT[u] = { x: (x0 + (x1 - x0) * o[0]) / w, y: (y0 + (y1 - y0) * o[1]) / h, s: o[2] || 1, o: 1 }; } } catch (e) { if (I === img && !GXT[u].cr) { GXT[u].cr = 1; const J = new Image(); J.crossOrigin = 'anonymous'; J.onload = () => gxTop(img, J); J.src = u; } } return GXT[u]; }   /* 다른 주소 그림(쇼다운 스프라이트)은 캔버스가 막혀 머리 자리를 못 재던 것 → CORS 로 다시 받아 잼 (경완 '왕관 … 머리 위에 얹어줘') */
function gxOff(s, now) { const st = GX[s]; if (st) { if (now) { st.live = 0; st.cb.remove(); st.cf.remove(); } else st.to = 0; delete GX[s]; } if (!now) setTimeout(gxLay, 0); }
const DBK_ON = false;   /* v21.89 기믹·상태 무늬·상대 가방·배틀 정보는 경완 확인 전까지 꺼 둠 (트레이너 등장만 켬) */
function stPat(side, st) { if (!DBK_ON) return; const img = monEl(side)?.querySelector('img'); if (!img) return; if (B?.gmx?.[side] || monEl(side).classList.contains('tera')) img.style.filter = monEl(side)._patF || ''; else if (ST_PAT[st]) { stPatDefs(); img.style.filter = `url(#btSt_${st})`; } else img.style.filter = ''; }   /* 다이맥스 중엔 붉은 무늬 (DBK 도 다이맥스·테라 중엔 상태 무늬 안 함) */

// ---------- 포켓몬 그림 ----------
// 1~649: 블랙·화이트 움직이는 gif (못 받으면 1~493 은 플래티넘 2장 그림+움직임, 494~649 는 한 장), 650~: 팬게임(pokeemerald-expansion) 2장 그림을 같은 판으로 (gym/img/pk/anim.json)
// 위치는 DS 화면 좌표: 상대 80x80 칸 왼쪽 위 (136, E_Y+보정), 내 쪽 (40, P_Y+보정)
const E_Y = 8, P_Y = 64;
const SEL = (k, s) => `.bt-${k}.${s[0]}${s[1] ? '.s2' : ':not(.s2)'}`;   /* v24.21 더블 배틀: 자리 p·p2·e·e2 (두 번째 자리 = .s2, 화면 자리는 data-sl) */
const DBL_X = { p: -30, p2: 40, e: -34, e2: 30 }, DBL_Y = { p: 0, p2: 4, e: -14, e2: 0 } /* v27.24 경완 '상대방 포켓몬 두번째에 나온 포켓몬 (오른쪽에 있는 포켓몬이) 처음 나온 포켓몬보다 앞쪽에 있어야': 오른쪽(e2)이 앞(아래·위에 그림) */, slx = s => B?.dbl ? DBL_X[s] || 0 : 0, sly = s => B?.dbl ? DBL_Y[s] || 0 : 0;
function monEl(side) { return $b(SEL('mon', side)); }
/* 경완 2026-11-13: Z파워를 몸에 두른 뒤 Z기술을 쓸 때까지 포켓몬 둘레에 금빛 기운이 계속 일렁임 */
/* v24.51 경완 'Z파워 두를 때 불꽃 효과 타입별로': 원본(Gen 9 팩 zpower·기운 불꽃)은 주황 → 타입별 색 필터 (그림 자체엔 안 걸고 효과 칸에만) */
const ZT_FL = ['', 'saturate(.15) brightness(1.25)', 'hue-rotate(-25deg) saturate(1.3)', 'hue-rotate(160deg) saturate(.45) brightness(1.25)', 'hue-rotate(-95deg) saturate(1.1)', 'saturate(.6) brightness(.85)', 'hue-rotate(5deg) saturate(.4) brightness(.9)', 'hue-rotate(45deg) saturate(1.1)', 'hue-rotate(-100deg) saturate(.75) brightness(.8)', 'hue-rotate(170deg) saturate(.25) brightness(1.1)', '', 'hue-rotate(175deg) saturate(1.2)', 'hue-rotate(70deg) saturate(1.1)', 'hue-rotate(15deg) saturate(1.5) brightness(1.1)', 'hue-rotate(-75deg) saturate(1.2)', 'hue-rotate(160deg) saturate(.6) brightness(1.25)', 'hue-rotate(-140deg) saturate(1.2)', 'hue-rotate(-90deg) saturate(.5) brightness(.6)', 'hue-rotate(-50deg) saturate(.75) brightness(1.15)'];
const ZT_GL = ['', ['#f4f0e0', '#c8c0a8'], ['#ff8a50', '#d03010'], ['#e0f0ff', '#90b8f0'], ['#e0a0ff', '#9030c0'], ['#f0d090', '#b07830'], ['#e8d8a0', '#a08850'], ['#e0f080', '#88b020'], ['#c8a0ff', '#6040a0'], ['#f0f4ff', '#a0b0c8'], ['#ffc830', '#ff9a00'], ['#a0e0ff', '#2080f0'], ['#b0f090', '#40b030'], ['#fff060', '#ffd000'], ['#ffa0d0', '#f03080'], ['#e0ffff', '#70d0f0'], ['#b0a0ff', '#5040e0'], ['#a090b0', '#3a2850'], ['#ffd0f0', '#f080c0']];   /* 몸 둘레 빛 (안쪽·바깥) */
function zAura(side, on, fade, t) { const m = monEl(side); if (!m) return; const z0 = m.querySelector('.zaur');
  if (!on && fade && z0 && m.classList.contains('zon')) { m.classList.remove('zon'); m.classList.add('zoff'); z0.classList.add('out'); setTimeout(() => { z0.remove(); m.classList.remove('zoff'); }, 750); return; }   /* 경완 2026-11-14: Z기술 끝나면 기운이 디졸브로 사라짐 */
  z0?.remove(); m.classList.remove('zoff'); m.classList.toggle('zon', !!on); if (!on) return; { const g = ZT_GL[t || 10] || ZT_GL[10]; m.style.setProperty('--zg1', g[0]); m.style.setProperty('--zg2', g[1]); }
  const z = document.createElement('i'); t = t || 10; z.className = 'zaur zty' + t; z.style.setProperty('--zf', ZT_FL[t] || 'opacity(1)'); z.innerHTML = '<b></b><b></b><b></b><b></b><b></b>' + Array.from({ length: 8 }, (_, k) => `<s style="--x:${8 + k * 12}%;--d:${(k * .41 % 1) * 1.4}s"></s>`).join('') + zPtH(); m.prepend(z); }   /* 타입별 입자(Z기술 버튼과 같은 것)도 함께 */
// 1~649 는 블랙·화이트 움직이는 gif 를 smogon/sprites(고정 커밋)에서 바로 받아 계속 움직인다. 못 받으면 저장소 그림
const G5 = 'https://raw.githubusercontent.com/smogon/sprites/18fc3d83b8bc6746f0052273232c1794ef2d7d42/src/sprites/gen5/';
const G5K = ['-b', '-s', '-f', '-b-s', '-b-f', '-f-s', '-b-f-s'];
// v21.73 경완 '팬 도트 gif로 다 바꿔줘': 650~1025·지역 폼은 PokeAPI/sprites(고정 커밋)의 블랙·화이트풍 팬 도트 gif. 있는 것만 (gym/img/pk/bwa.json: 1 뒤 2 이로치 4 뒤 이로치 8 암컷 16 뒤 암컷), 없으면 예전 그림
const BWG = 'https://raw.githubusercontent.com/PokeAPI/sprites/1b3b7c0a538dd2226ae08d0d2f8955125075bbd4/sprites/pokemon/versions/generation-v/black-white/animated/';
let BWA = {}, SOFF = {};
// v21.75 경완 고른 것: bwa.json {r: PokeAPI 비트, l: 저장소 gym/img/pk/bw 비트(EeveeExpo 묶음, 32 앞 1 뒤 2 이로치 4 뒤 이로치 8 암컷 16 뒤 암컷)}. 저장소 것이 먼저
function bwUrl(sp, b, sh, f) { const L = BWA.l?.[sp] || 0, R = BWA.r?.[sp], loc = p => `${IMG}pk/bw/${p}${sp}.gif?v=4`, rem = d => `${BWG}${d}${sp}.gif`, has = x => R != null && R & x;
  if (b) { if (f && !sh) { if (L & 16) return loc('bf'); if (has(16)) return rem('back/female/'); }
    if (sh) { if (L & 4) return loc('bs'); if (has(4)) return rem('back/shiny/'); }
    return L & 1 ? loc('b') : has(1) ? rem('back/') : null; }
  if (L & 32) return loc(f && !sh && L & 8 ? 'f' : sh && L & 2 ? 's' : '');
  if (sh && L & 2) return loc('s');   // PokeAPI 에 이로치만 없는 종 (오거래곤·대여르)
  return R == null ? null : rem(f && !sh && R & 8 ? 'female/' : sh && R & 2 ? 'shiny/' : ''); }
// 배틀 중 바뀐 폼 (tools/gym/mkforms.py): 1~649 는 블랙·화이트 gif 폼 이름, 650~ 은 gym/img/pk/fm/<쇼다운 id>.png
const FM_G = { castformrainy: 'castform-orainy', castformsunny: 'castform-osunny', castformsnowy: 'castform-osnowy', cherrimsunshine: 'cherrim-osunshine', darmanitanzen: 'darmanitan-ozen', meloettapirouette: 'meloetta-opirouette',
  rotomheat: 'rotom-oheat', rotomwash: 'rotom-owash', rotomfrost: 'rotom-ofrost', rotomfan: 'rotom-ofan', rotommow: 'rotom-omow', tornadustherian: 'tornadus-otherian', thundurustherian: 'thundurus-otherian', landorustherian: 'landorus-otherian',
  arceusbug: 'arceus-obug', arceusdark: 'arceus-odark', arceusdragon: 'arceus-odragon', arceuselectric: 'arceus-oelectric', arceusfighting: 'arceus-ofighting', arceusfire: 'arceus-ofire', arceusflying: 'arceus-oflying', arceusghost: 'arceus-oghost', arceusgrass: 'arceus-ograss', arceusground: 'arceus-oground', arceusice: 'arceus-oice', arceuspoison: 'arceus-opoison', arceuspsychic: 'arceus-opsychic', arceusrock: 'arceus-orock', arceussteel: 'arceus-osteel', arceuswater: 'arceus-owater', genesectdouse: 'genesect-odouse', genesectshock: 'genesect-oshock', genesectburn: 'genesect-oburn', genesectchill: 'genesect-ochill', deoxysattack: 'deoxys-oattack', deoxysdefense: 'deoxys-odefense', deoxysspeed: 'deoxys-ospeed', shayminsky: 'shaymin-osky', giratinaorigin: 'giratina-oorigin', wormadamsandy: 'wormadam-osandy', wormadamtrash: 'wormadam-otrash' };
// v16.81 경완: 필드에서 바꾼 폼(로토무 가전제품·영물폼)은 배틀에서도 그 폼 (타입·능력치·그림)
const BFM = { 479: { Heat: 'rotomheat', Wash: 'rotomwash', Frost: 'rotomfrost', Fan: 'rotomfan', Mow: 'rotommow' }, 641: { Therian: 'tornadustherian' }, 642: { Therian: 'thundurustherian' }, 645: { Therian: 'landorustherian' }, 905: { Therian: 'enamorustherian' }, 892: { Rapid_Strike: 'urshifurapidstrike' }, 849: { Lowkey: 'toxtricitylowkey' }, 745: { Midnight: 'lycanrocmidnight', Dusk: 'lycanrocdusk' }, 493: { Bug: ['arceusbug', 'insectplate'], Dark: ['arceusdark', 'dreadplate'], Dragon: ['arceusdragon', 'dracoplate'], Electric: ['arceuselectric', 'zapplate'], Fighting: ['arceusfighting', 'fistplate'], Fire: ['arceusfire', 'flameplate'], Flying: ['arceusflying', 'skyplate'], Ghost: ['arceusghost', 'spookyplate'], Grass: ['arceusgrass', 'meadowplate'], Ground: ['arceusground', 'earthplate'], Ice: ['arceusice', 'icicleplate'], Poison: ['arceuspoison', 'toxicplate'], Psychic: ['arceuspsychic', 'mindplate'], Rock: ['arceusrock', 'stoneplate'], Steel: ['arceussteel', 'ironplate'], Water: ['arceuswater', 'splashplate'], Fairy: ['arceusfairy', 'pixieplate'] }, 649: { Douse: ['genesectdouse', 'dousedrive'], Shock: ['genesectshock', 'shockdrive'], Burn: ['genesectburn', 'burndrive'], Chill: ['genesectchill', 'chilldrive'] }, 386: { Attack: 'deoxysattack', Defense: 'deoxysdefense', Speed: 'deoxysspeed' }, 492: { Sky: 'shayminsky' }, 483: { Origin: ['dialgaorigin', 'adamantcrystal'] }, 484: { Origin: ['palkiaorigin', 'lustrousglobe'] }, 487: { Origin: ['giratinaorigin', 'griseouscore'] }, 720: { Unbound: 'hoopaunbound' }, 888: { Crowned_Sword: ['zaciancrowned', 'rustedsword'] }, 889: { Crowned_Shield: ['zamazentacrowned', 'rustedshield'] }, 718: { 10: 'zygarde10', Complete: ['zygarde', '', 'powerconstruct'] }, 1017: { '': ['ogerpon', 'tealmask'], Wellspring: ['ogerponwellspring', 'wellspringmask'], Hearthflame: ['ogerponhearthflame', 'hearthflamemask'], Cornerstone: ['ogerponcornerstone', 'cornerstonemask'] }, 646: { Black: 'kyuremblack', White: 'kyuremwhite' }, 741: { Pom_Pom: 'oricoriopompom', Pa_U: 'oricoriopau', Sensu: 'oricoriosensu' }, 413: { Sand: 'wormadamsandy', Trash: 'wormadamtrash' }, 648: { Pirouette: 'meloettapirouette' }, 550: { Blue: 'basculinbluestriped', White: 'basculinwhitestriped' }, 710: { Small: 'pumpkaboosmall', Large: 'pumpkaboolarge', Super: 'pumpkaboosuper' }, 711: { Super: 'gourgeistsuper' } };   /* v28.28 경완 '배틀할 때 능력치 보정이랑 상성 같은 것도 반영해야하는데' '다른 폼에 따라 타입 바뀌는 애들도 마찬가지': 모래땅·슈레트 도롱마담(땅·강철)·스텝폼 메로엣타가 배틀에선 기본 모습 타입이던 것, 펌킨인·호바귀 크기·배쓰나이 줄무늬 능력치·특성 */
const fmId = P => { if (!P || P.sp == null) return ''; if (FM_HSP.has(+P.sp)) return P.id != null ? fmOfIt(P)?.ps || '' : ''; const b = BFM[P.sp]?.[P.fm ?? '']; return (Array.isArray(b) ? b[0] : b) || ''; };   /* v28.28 개체 폼의 쇼다운 id (myEntry 와 같은 규칙) */
const FM_BS = {"deoxysattack":[50,180,20,180,20,150],"deoxysdefense":[50,70,160,70,160,90],"deoxysspeed":[50,95,90,95,90,180],"wormadamsandy":[60,79,105,59,85,36],"wormadamtrash":[60,69,95,69,95,36],"rotomheat":[50,65,107,105,107,86],"rotomwash":[50,65,107,105,107,86],"rotomfrost":[50,65,107,105,107,86],"rotomfan":[50,65,107,105,107,86],"rotommow":[50,65,107,105,107,86],"dialgaorigin":[100,100,120,150,120,90],"palkiaorigin":[90,100,100,150,120,120],"giratinaorigin":[150,120,100,120,100,90],"shayminsky":[100,103,75,120,75,127],"tornadustherian":[79,100,80,110,90,121],"thundurustherian":[79,105,70,145,80,101],"landorustherian":[89,145,90,105,80,91],"kyuremblack":[125,170,100,120,90,95],"kyuremwhite":[125,120,90,170,100,95],"meloettapirouette":[100,128,90,77,77,128],"pumpkaboosmall":[44,66,70,44,55,56],"pumpkaboolarge":[54,66,70,44,55,46],"pumpkaboosuper":[59,66,70,44,55,41],"gourgeistsuper":[85,100,122,58,75,54],"zygarde10":[54,100,71,61,85,115],"hoopaunbound":[80,160,60,170,130,80],"lycanrocmidnight":[85,115,75,55,75,82],"lycanrocdusk":[75,117,65,55,65,110],"zaciancrowned":[92,150,115,80,115,148],"zamazentacrowned":[92,120,140,80,140,128],"enamorustherian":[74,115,110,135,100,46]};   /* v28.28 종족값이 기본 모습과 다른 폼 (쇼다운 baseStats, BFM 을 바꾸면 다시 뽑기) */
const bsOf = P => { const o = P && typeof P === 'object', id = o ? fmId(P) : '', sp = o ? P.sp : P; return FM_BS[id] || SPECIES[sp]?.bs || [60, 60, 60, 60, 60, 60]; };   /* v28.28 종족값도 그 개체 폼으로 (히트로토무·어택폼 데옥시스·오리진 기라티나 등). 개체 P 를 넘기면 폼, 번호만 넘기면 종 */   // v16.88: 폼 도구 — [쇼다운 종, 지니는 도구]
const anOf = A => A && (FMA[A.fm] || ANIM[A.sp]);
function gifUrl(sp, b, sh, f, fm) {
  { const G = fm ? GMJ[fm] : null; if (G) { const L = G[2], u = p => `${IMG}pk/gm/${p}${fm}.gif?v=1`; if (b) return sh && L & 4 ? u('bs') : L & 1 ? u('b') : null; return sh && L & 2 ? u('s') : L & 32 ? u('') : null; } }   /* v21.89 메가진화·거다이맥스 움직이는 그림 */
  { const L = fm ? BWA.fm?.[fm] : null; if (L) { const u = p => `${IMG}pk/bw/${p}${fm}.gif?v=4`; if (b) return sh && L & 4 ? u('bs') : L & 1 ? u('b') : null; return sh && L & 2 ? u('s') : L & 32 ? u('') : null; } }   /* v21.78 경완 '폼 체인지도 다 움직이는 걸로': 배틀 폼(마이티폼·들킨 모습 등) EeveeExpo 움직이는 그림 */
  if (+sp >= 650 && (!fm || fm === toID(D?.sp?.[sp]?.id || '') || (!RFA[fm] && !FM_G[fm] && !rfKey(sp)))) return bwUrl(sp, b, sh, f);   /* v28.28 그림 없는 폼(펌킨인 크기 등)은 기본 모습 움직이는 그림 */   /* 배틀 중 바뀐 폼은 예전 그림 */
  { const k = RFA[fm] ? fm : rfKey(sp) ? toID(rfKey(sp)) : ''; if (k || RFA[fm]) return RFA[k] ? `${IMG}pk/rf/a/${b ? 'b' : ''}${sh ? 's' : ''}${k}.gif?v=1` : null; }   /* v27.95 경완 '켄타로스 팔데아 폼 뒷모습 안 움직이네. 안 움직이는 폼 또 있어?': 지역 폼 59종 앞·뒤·이로치 움직이는 그림 (EeveeExpo, gym/img/pk/rf/a) */
  if (FM_G[fm]) return `${G5}s${FM_G[fm]}${b ? '-b' : ''}${sh ? '-s' : ''}.gif`;
  const g = ANIM.g?.[sp]; if (!g) return null; const [nm, bits] = g, has = k => !k || (bits >> G5K.indexOf(k) & 1);
  const fs = f ? ['-f', ''] : [''], ss = sh ? ['-s', ''] : [''];
  for (const fk of fs) for (const sk of ss) { const k = (b ? '-b' : '') + fk + sk; if (has(k)) return `${G5}s${nm}${k}.gif`; }
  return has(b ? '-b' : '') ? `${G5}s${nm}${b ? '-b' : ''}.gif` : null;
}
const gifOk = new Map();   // 주소 → Promise<bool>
function gifLoad(u) {
  if (!u) return Promise.resolve(false);
  if (!gifOk.has(u)) gifOk.set(u, new Promise(r => { const i = new Image(); i.onload = () => r(true); i.onerror = () => r(false); i.src = u; }));
  return gifOk.get(u);
}
/* 경완 2026-11-12 '리자몽 얼굴이 체력 박스랑 가까움, 다른 포켓몬도 체력 박스에 너무 가깝거나 가려지는지': 그림이 체력 박스(내 쪽 x≥128·y 95~137, 상대 쪽 x≤122·y 20~53)와 겹치면 그 줄들만큼 옆으로 비킴 (반대쪽 화면 끝은 넘지 않게) */
function hbAvoid(m, g, k, so, side, dy) { if (!g?.L || B?.dbl) return; const p = side[0] === 'p', cx = p ? 80 : 176, bot = (p ? 144 : 92) + (so?.[1] || 0) * k + dy, top = bot - g.h * k, x0 = cx - g.w * k / 2 - (so?.[0] || 0) * k, gap = 4;
  let need = 0, room = 1e9;
  for (let y = 0; y < g.h; y++) { if (g.L[y] < 0) continue; const sy = top + (y + .5) * k, l = x0 + g.L[y] * k, r = x0 + (g.R[y] + 1) * k;
    room = Math.min(room, p ? l - 2 : 254 - r);
    if (p ? sy >= 95 && sy <= 137 : sy >= 20 && sy <= 53) need = Math.max(need, p ? r - (128 - gap) : (122 + gap) - l); }
  const sh = Math.round(Math.max(0, Math.min(need, room))); m.style.left = sh ? (p ? 32 - sh : 128 + sh) + 'px' : ''; }
// v14.30 경완 '머리가 상대 정보 박스에 가려지지 않게': 뒷모습 gif 의 위쪽 빈 줄 수를 재서, 그림 윗끝이 박스 아래(GIF_TOP)보다 위면 그만큼 내림 (아래는 대사창 뒤로 잘려도 됨)
const GIF_TOP = 56, gifTopC = new Map();
function gifTop(u) {
  if (!gifTopC.has(u)) gifTopC.set(u, new Promise(r => { const i = new Image(); i.crossOrigin = 'anonymous';
    i.onload = () => { try { const w = i.naturalWidth, h = i.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, w, h).data; let t = 0;
      out: for (; t < h; t++) for (let j = 0; j < w; j++) if (d[(t * w + j) * 4 + 3] > 20) break out;
      const L = new Int16Array(h).fill(-1), Rr = new Int16Array(h).fill(-1); for (let y = 0; y < h; y++) for (let j = 0; j < w; j++) if (d[(y * w + j) * 4 + 3] > 20) { if (L[y] < 0) L[y] = j; Rr[y] = j; }
      r({ h, w, t, L, R: Rr }); } catch (e) { r(null); } };
    i.onerror = () => r(null); i.src = u; }));
  return gifTopC.get(u);
}
// 나올 그림 고르기: gif 가 1.5초 안에 오면 gif, 아니면 저장소 그림 (늦게라도 오면 다음 번엔 gif)
async function pickGif(side, A) {
  const u = gifUrl(A.sp, side[0] === 'p', A.shiny, A.g === 'F', A.fm); if (!u) return null;
  return (await Promise.race([gifLoad(u), wait(1500).then(() => false)])) ? u : null;
}
// 새 그림이 다 올 때까지 숨긴다: 아이폰은 새 주소를 받는 동안 앞 포켓몬 그림을 그대로 보여 줘서 이름과 그림이 어긋났다 (경완 2026-10-27 '모래두지인데 깨비참')
function setSrc(img, u) {
  const abs = new URL(u, location.href).href; if (img.src === abs && img.complete && img.naturalWidth) { img.style.visibility = ''; return; }
  img.style.visibility = 'hidden'; img.onload = () => { img.onload = null; img.style.visibility = ''; }; img.src = u;
}
const kpKey = A => { const sp = A.tsp ?? A.sp; return [sp, !!A.shiny, A.g === 'F', A.fm && A.fm !== toID(D?.sp?.[sp]?.id || '') ? A.fm : ''].join('|'); };   /* 배틀 중엔 fm 에 기본 폼 이름이 들어옴 */   /* v29.26 경완 '수련탑 할 때 다음 스테이지 넘어가면 내 포켓몬 계속 볼에서 나오는 효과 반복되는데 이거 없애기로 하지 않았나?': 지역 폼은 배틀 중 sp 가 쇼다운 번호(팔데아 켄타로스 = 128)라 라인업 번호(10250)와 달라 매 층 볼이 나왔음 → 내 번호 tsp 로 */
function showMon(side, A, on = true) {
  monEl(side)._kp = A ? kpKey(A) : null;   /* v27.89 이어지는 층에서 그대로 둘지 = 같은 포켓몬(종·이로치·성별·폼)인지. gif 없는 그림(PixelLab 칸 그림·느린 gif)도 */
  const m = monEl(side), img = m.querySelector('img');
  img.style.width = '';
  if (A && A.gif) { m._fa = null; m.classList.remove('fa'); img.style.height = ''; img.onerror = null; setSrc(img, A.gif); img.alt = ''; m.classList.remove('pl2'); m.classList.add('gf'); img.style.transform = ''; m.style.left = m.style.top = '';
    // 블랙·화이트 뒷모습 gif 는 앞모습과 거의 같은 크기라 모두 같은 배율로 키운다: 종끼리 크기 비율은 그대로, 플래티나 뒷모습(2장 그림)과 비슷한 크기 (경완 2026-10-31 '밀탱크 뒷모습 너무 작아')
    /* v21.80 경완 '스프라이트 상하좌우 불필요한 여백·앞뒤 크기 다른 것': gif 의 아래 빈 줄·좌우 치우침만큼 옮기고(SOFF [가로, 아래 빈 줄, 뒷모습 배율]), 앞모습과 크기가 많이 다른 뒷모습은 앞모습 크기에 맞춤 (gym/img/pk/off.json, 기본 폼 그림만) */
    const so = A.gif === gifUrl(A.sp, side[0] === 'p', A.shiny, A.g === 'F') ? SOFF[A.sp]?.[side[0] === 'p' ? 'b' : 'f'] : SOFF.rf?.[(A.gif.match(/\/rf\/a\/(\w+)\.gif/) || [])[1]] || null, cl = m.querySelector('.clip');   /* v29.26 경완 '켄타로스 발판에 비해 너무 위에 있음': 지역 폼 움직이는 그림(rf/a)은 아래·옆 빈 칸이 있어 떠 보였음 → off.json rf [가로, 아래 빈 줄] */
    const k = (side[0] === 'p' ? (B?.dbl ? 1.1 : 1.4) : 1) * (so?.[2] || 1),   /* 더블은 내 쪽 두 마리가 덜 겹치게 조금 작게 */ fw = () => { if (img.naturalWidth) img.style.width = img.naturalWidth * k + 'px'; };
    if (k !== 1) { if (img.complete && img.naturalWidth && img.style.visibility !== 'hidden') fw(); else img.addEventListener('load', fw, { once: true }); }
    if (cl) { cl.style.left = so ? -so[0] * k + 'px' : ''; cl.style.top = so ? so[1] * k + 'px' : ''; }
    if (side[0] === 'p') { const u = A.gif; gifTop(u).then(g => { if (!g || m._gif !== u) return; const y = 144 - (g.h - g.t - (so?.[1] || 0)) * k, TF = B?.dbl ? (side === 'p2' ? 80 : 64) : GIF_TOP; let dy = 0; if (y < TF) { dy = Math.round(TF - y);   /* v24.99 더블: 내 쪽 큰 포켓몬(리자몽)이 상대 포켓몬을 가리지 않게 머리 높이를 낮춤 (오른쪽 p2 는 상대 왼쪽 포켓몬 발밑 아래까지) */ m.style.top = (48 + dy) + 'px'; } hbAvoid(m, g, k, so, 'p', dy); }); }
    else { const u = A.gif; gifTop(u).then(g => { if (g && m._gif === u) hbAvoid(m, g, k, so, 'e', 0); }); }
    m._gif = A.gif; m._sp = A.gif === gifUrl(A.sp, side[0] === 'p', A.shiny, A.g === 'F') ? A.sp : 0; }
  else if (A) {
    m._gif = null; m.classList.remove('gf'); { const cl = m.querySelector('.clip'); if (cl) cl.style.left = cl.style.top = ''; } const a = anOf(A), sheet = !!a, fm = FMA[A.fm] ? A.fm : ''; img.onerror = () => { img.onerror = null; setSrc(img, pkSrc(A.sp, { b: side[0] === 'p', s: A.shiny })); }; setSrc(img, fm ? `${IMG}pk/${fmDir(fm)}/${fm}${side[0] === 'p' ? 'b' : ''}${A.shiny ? 's' : ''}.png?v=${VER}` : pkSrc(A.sp, { b: side[0] === 'p', s: A.shiny, f: A.g === 'F' })); img.alt = '';
    m.classList.toggle('pl2', sheet); img.style.transform = '';
    const fa = side[0] === 'e' && !fm && (!A.shiny || (BWA.fs || []).includes(+A.sp)) && !rfKey(A.sp) && FA[A.sp], clip = m.querySelector('.clip');
    m._fa = fa ? (Array.isArray(fa) ? { n: fa[0], w: fa[1] } : { n: fa, w: 80 }) : null; m.classList.toggle('fa', !!fa);
    if (clip) clip.style.width = clip.style.height = fa && m._fa.w !== 80 ? m._fa.w + 'px' : '';
    if (fa) { img.onerror = () => { img.onerror = null; m._fa = null; m.classList.remove('fa'); img.style.width = img.style.height = ''; setSrc(img, pkSrc(A.sp, {})); }; setSrc(img, `${IMG}pk/fa/${A.sp}${A.shiny ? 's' : ''}.png?v=${VER}`);   /* v21.76 경완: 이로치 = 색만 입힌 그림 */ img.style.width = m._fa.n * m._fa.w + 'px'; img.style.height = m._fa.w + 'px'; m.classList.add('pl2'); }
    else if (sheet) img.style.width = img.style.height = '';
    if (sheet || fa) { m.style.left = (side[0] === 'e' ? 136 : 40) + 'px'; m.style.top = (side[0] === 'e' ? E_Y + a[0] : P_Y + a[1]) + 'px'; }
    else { m.style.left = m.style.top = ''; }
  }
  // 한 장짜리 그림(650~ 뒷모습 등)은 bw: 고르는 동안 스프라이트는 가만히, 정보 박스만 까딱 (경완 2026-10-28)
  const an = A && !A.gif && anOf(A); m.classList.toggle('bw', !!A && !A.gif && A.sp >= 494 && (side[0] === 'p' || !an || !(an[3] || []).length));
  m.classList.toggle('on', on);
}
// 본가 움직임: [장, 지연(1/30초), x, y], 장이 -2 보다 작으면 그 칸으로 지연 횟수만큼 되돌아가기
function playAnim(side, A) {
  const m = monEl(side);
  if (m._fa && !A.gif) {   // PixelLab 움직이는 그림: 왼쪽부터 칸마다 바꾸며 계속 (칸은 이미 왕복 순서)
    const img = m.querySelector('img'), tok = (m._tok = (m._tok || 0) + 1), { n, w } = m._fa; if (n < 2) return;
    (async () => { for (let f = 0; m._tok === tok && B && !A.fnt && m._fa; f = (f + 1) % n) { img.style.transform = `translateX(${-w * f}px)`; await wait(110); } })();
    return;
  }
  const a = anOf(A); if (!a || A.gif) return;
  const fr = side[0] === 'e' ? a[3] : a[5], st = side[0] === 'e' ? a[2] : a[4], img = m.querySelector('img'), tok = (m._tok = (m._tok || 0) + 1);
  const set = (f, x, y) => { img.style.transform = `translate(${-80 * f + (side[0] === 'p' ? -x : x)}px,${y}px)`; };
  (async () => {
    await wait(st * 1000 / 30); const cnt = {}; let i = 0, g = 0;
    while (i < fr.length && g++ < 80) {
      if (m._tok !== tok) return; const [f, d, x, y] = fr[i];
      if (f < -1) { cnt[i] = cnt[i] ?? d; if (cnt[i]-- > 0) { i = -f - 2; continue; } i++; continue; }
      set(f, x, y); await wait(Math.max(1, d) * 1000 / 30); i++;
    }
    if (m._tok === tok) set(0, 0, 0);
    // 650~ (팬게임 그림)은 블랙·화이트처럼 계속 움직이도록 잠깐 쉬고 다시
    if (A.sp >= 650 && fr.length) { await wait(rnd(900, 1800)); if (m._tok === tok && B && !A.fnt) playAnim(side, A); }
  })();
}
// 볼 던지기 → 펑 → 하얗게 커지며 나타남 (4세대)
async function sendOut(side, A, quick) {
  const pre0 = side[0] === 'e' && B.wild && monEl(side).classList.contains('wdk'), preP = side[0] === 'p' && !!B.pG?.[side] && monEl(side).classList.contains('pre');   /* 배틀 여는 연출 때 이미 발판 위에 어둡게 올려 둠 / 이어지는 층: 내 포켓몬이 그대로 서 있음 */
  if (preP) { A.gif = B.pG[side] === '-' ? null : B.pG[side]; delete B.pG[side]; const m = monEl(side); m.classList.remove('pre'); playAnim(side, A); paintHb(side, A); $b(SEL('hb', side)).classList.add('on'); return; }
  if (pre0) A.gif = B.wG || A.gif; else { A.gif = await pickGif(side, A); if (!B) return;
  } const m = monEl(side); m.classList.remove('faint', 'on', 'recall', 'fmc', 'sub', 'hid'); if (!pre0) showMon(side, A, false);
  if (quick && side[0] === 'e' && B.wild) { if (!m.classList.contains('wdk')) { m.classList.add('on', 'wdk'); se('SLIDEIN'); await m.animate([{ transform: 'translateX(300px)' }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)' }).finished.catch(() => {}); if (!B) return; } m.classList.add('on'); m.classList.remove('wdk'); await wait(300); if (!B) return; }   /* v24.20 경완 '오른쪽에서 들어오게': 본가 Intro 움직임(어둡게 0.9초 → 제 색·울음 → HP 박스)은 그대로, 들어오는 방향만 오른쪽 화면 밖에서 (첫 층도) · v24.18 경완 '본가 엔진으로': 본가(Essentials Intro·Intro2)처럼 야생 포켓몬은 어둡게(Tone -80) 발판과 같이 왼쪽에서 미끄러져 들어오고, 제 색으로 돌아오며 울음소리 → HP 박스 (이어지는 층은 포켓몬만 왼쪽에서) */   /* v24.02 경완 '수련탑 포켓몬은 화면 밖에서 팬 이동하며 등장': 야생 포켓몬이 오른쪽 화면 밖에서 미끄러져 들어옴 (v24.09 경완 '오른쪽에서') */
  else if (quick) { m.classList.add('on'); await wait(240); }   /* v23.10 훈련하기: 야생 포켓몬·이어지는 배틀의 내 포켓몬은 볼 없이 바로 */
  else { m.classList.add('ball');
  await throwBall(side);
  ballPoof(side); se('BOWA2', { pan: panOf(side) }); m.classList.add('on'); await wait(16);
  m.classList.remove('ball'); await wait(200); } try { GA.cry?.(A.sp, 0, 1, CRY_K); } catch (e) {} playAnim(side, A);
  if (A.shiny) await shinyFx(side);   // 색이 다른 포켓몬은 나올 때 반짝반짝 (본가)
  paintHb(side, A); $b(SEL('hb', side)).classList.add('on'); reTera(side, A); await wait(450);
}
/* 테라스탈한 포켓몬이 교체로 들어갔다 다시 나오면 엔진에선 그대로 테라 → 화면도 결정 무늬·관을 다시 (교체 때 patOff·tcOff 로 지워졌던 것) */
function reTera(s, X) { const t = B?.tP?.[s[0] + X.i]; if (!t) return; X.tera = t; teraOn(s, t); paintHb(s, X); }
async function shinyFx(side) {
  const m = monEl(side); se('REAPOKE', { pan: panOf(side) });
  for (let i = 0; i < 7; i++) { const k = document.createElement('i'); k.className = 'bt-shn'; k.style.setProperty('--a', (i * 51) + 'deg'); k.style.animationDelay = (i * 60) + 'ms'; m.appendChild(k); setTimeout(() => k.remove(), 1100); }
  await wait(800);
}
// 대타: 인형으로 바뀐다 / 공중날기·구멍파기 등 숨는 기술: 다음 기술까지 사라진다 (본가)
function subFx(s, on) { const m = monEl(s); if (!m) return; let d = m.querySelector('.bt-sub'); if (!d) { d = document.createElement('i'); d.className = 'bt-sub'; m.appendChild(d); } m.classList.toggle('sub', on); }
const HIDE_MV = /^(fly|dig|dive|bounce|phantomforce|shadowforce|skydrop)$/;
/* v24.55 경완 '내 포켓몬 나올 때 던져지는 몬스터볼 그래픽 본가 기준': 플래티넘 ball_throws 그림(gym/img/ball, 32칸 10장: 0~7 도는 모습·8 옆·9 열림) */
const pbEl = (k = 'mon') => { const b = document.createElement('i'); b.className = 'ball pb spin'; b.style.setProperty('--bi', `url(${new URL(`${IMG}ball/${k}.png`, location.href).href})`);   /* CSS 변수 속 주소는 gym.css 기준으로 풀려서 절대 주소로 */ return b; };
function throwBall(side, k) {
  const fx = $b('.bt-fx'), b = pbEl(k); fx.appendChild(b);
  const dx = slx(side), [x0, y0, x1, y1] = (side[0] === 'e' ? [190, 40, 176, 66] : [-10, 150, 80, 112]).map((v, i) => i % 2 ? v + sly(side) : v + dx);
  const mid = side[0] === 'e' ? 30 : 62;   /* v24.55 내 볼은 본가처럼 왼쪽 아래 트레이너 손에서 높이 포물선 */
  const c = 2 * mid - (y0 + y1) / 2, an = b.animate(Array.from({ length: 11 }, (_, i) => { const t = i / 10; return { transform: `translate(${x0 + (x1 - x0) * t}px,${(1 - t) ** 2 * y0 + 2 * (1 - t) * t * c + t * t * y1}px)` }; }), {   /* 포물선 */ duration: side[0] === 'e' ? 420 : 560, easing: 'linear', fill: 'forwards' });
  return an.finished.catch(() => {}).then(() => { b.classList.remove('spin'); b.classList.add('open'); setTimeout(() => b.remove(), 90); });   /* v24.66 경완 '볼에서 나올 때 살짝 지연': 열리는 순간 바로 터지며 나옴 (열린 볼은 뒤에서 사라짐) */
}
function ballPoof(side) {
  const fx = $b('.bt-fx'), x = (side[0] === 'e' ? 176 : 80) + slx(side), y = (side[0] === 'e' ? 66 : 112) + sly(side);
  for (let k = 0; k < 10; k++) { const i = document.createElement('i'); i.className = 'poof'; const a = k / 10 * Math.PI * 2; i.style.left = x + 'px'; i.style.top = y + 'px'; i.style.setProperty('--dx', Math.cos(a) * 30 + 'px'); i.style.setProperty('--dy', Math.sin(a) * 22 + 'px'); fx.appendChild(i); setTimeout(() => i.remove(), 600); }
}
/* v24.63 EBS4 Ballburst (Essentials 플러그인 그림, 볼 색별): 가운데 빛(shine)이 커지며 사라지고, 빛줄기(ray) 8개가 돌며 퍼지고, 알갱이(particle·eff)가 튀어 나감. 그림은 512폭 화면 기준이라 반으로 */
const bbImg = (n, k) => new URL(`${IMG}ball/burst/${n}_${k in { mon: 1, great: 1, ultra: 1, master: 1 } ? k : 'mon'}.png`, location.href).href;
function bbEl(fx, n, k, x, y, w, h) { const i = document.createElement('i'); i.className = 'bb-fx'; Object.assign(i.style, { left: x + slx0 + 'px', top: y + 'px', width: w + 'px', height: h + 'px', backgroundImage: `url(${bbImg(n, k)})` }); fx.appendChild(i); return i; }
let slx0 = 0;
function ballBurst(side, k, x, y) { const fx = $b('.bt-fx'); if (!fx) return; slx0 = slx(side); const L = [], A = (el, kf, d, dl = 0) => { L.push(el); el.animate(kf, { duration: d, delay: dl, easing: 'ease-out', fill: 'both' }); };
  const sh = bbEl(fx, 'shine', k, x - 16, y - 16, 32, 32); A(sh, [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.3)', opacity: .9, offset: .5 }, { transform: 'scale(1.7)', opacity: 0 }], 520);
  for (let j = 0; j < 8; j++) { const a = j * 45 + 22, r = bbEl(fx, 'ray', k, x, y - 8, 91, 16); r.style.transformOrigin = '0 50%'; A(r, [{ transform: `rotate(${a}deg) scaleX(.1)`, opacity: 0 }, { transform: `rotate(${a + 20}deg) scaleX(.6)`, opacity: 1, offset: .4 }, { transform: `rotate(${a + 45}deg) scaleX(.9)`, opacity: 0 }], 560); }
  for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2 + .3, d = 26 + (j % 3) * 8, n = j % 2 ? 'eff' : 'particle', w = n === 'eff' ? 8 : 10, p = bbEl(fx, n, k, x - w / 2, y - w / 2, w, w);
    A(p, [{ transform: 'translate(0,0) scale(.4)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d * .8}px) scale(1)`, opacity: 1, offset: .6 }, { transform: `translate(${Math.cos(a) * d * 1.2}px,${Math.sin(a) * d}px) scale(.6)`, opacity: 0 }], 600, 60); }
  setTimeout(() => L.forEach(e => e.remove()), 800); }
/* 잡혔을 때: 볼 위로 별(eff)이 셋 포물선으로 튀어 오름 (본가 4세대 잡힘 별) */
function ballStars(side, k, x, y) { const fx = $b('.bt-fx'); if (!fx) return; slx0 = slx(side);
  [-1, 0, 1].forEach((d, j) => { const s = bbEl(fx, 'eff', k, x - 4, y - 8, 8, 8); s.animate(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return { transform: `translate(${d * 22 * t}px,${-34 * t + 40 * t * t * (j === 1 ? .6 : 1)}px) rotate(${t * 180}deg)`, opacity: t > .8 ? (1 - t) * 5 : 1 }; }), { duration: 700, delay: j * 40, fill: 'both' }); setTimeout(() => s.remove(), 900); });
  const sh = bbEl(fx, 'shine', k, x - 10, y - 12, 20, 20); sh.animate([{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.2)', opacity: 0 }], { duration: 420, fill: 'both' }); setTimeout(() => sh.remove(), 500); }
async function recall(side) { zAura(side, false); const m = monEl(side); se('SUIKOMU', { pan: panOf(side) }); m.classList.add('recall'); await wait(420); m.classList.remove('on', 'recall'); $b(SEL('hb', side)).classList.remove('on'); }
// 쓰러짐: 울음소리 → 발판 아래로 쑥 내려감 (4세대)
async function faint(side, A) { zAura(side, false);
  // 본가처럼 낮은 울음소리를 다 낸 뒤 쓰러진다 (경완 2026-10-28)
  let d = 0; try { d = await GA.cry?.(A.sp, 0, .8, CRY_K) || 0; } catch (e) {} await wait(B?.fast ? 200 : clampN(d * 1000 - 120, 520, 1400)); vibBig(side[0] === 'p' ? 3 : 2, 2);
  se('POKE_DEAD', { pan: panOf(side) }); monEl(side).classList.add('faint'); await wait(420);
  $b(SEL('hb', side)).classList.remove('on'); if (side[0] === 'p') lowHp(false);
}
async function flash(n = 1) { const f = $b('.bt-flash'); for (let i = 0; i < n; i++) { f.classList.add('on'); await wait(70); f.classList.remove('on'); await wait(70); } }

// ---------- 아래 화면 ----------
function panel(html) { const p = $b('.bt-panel'); p.innerHTML = html; gkBg(); return p; }
// 경완 2026-11-12: 메가진화(기믹) 버튼을 켜면 아래 화면 바탕색이 그 색으로, 메가진화한 포켓몬이 나와 있는 동안 계속, 다른 포켓몬으로 바꾸면 원래 색
/* v27.35 경완 '메가자리 이름 옆에 메가진화 마크 붙어있는거 수정': fm 글자에 mega 가 들어간 종(메가자리 yanmega)도 걸렸음 → 폼 이름(Mega·Mega-X·Primal)으로 판정 */
const isMegaFm = (fm, noP) => { if (!fm) return false; const f = PSim.Dex.species.get(fm)?.forme || ''; return noP ? /^Mega/.test(f) : /^(Mega|Primal)/.test(f); };
function gkBg() { if (!el || !B) return; const X = B.act?.p, sel = (B.gkSel || B.gkUsed || '').replace(/^mega[xy]$/, 'mega'), mg = isMegaFm(X?.fm, 1), dx = Object.keys(B.gmx || {}).some(k => k[0] === 'p' && B.gmx[k]);   /* 경완 2026-11-15 '다이맥스 아이콘 메가진화·Z기술처럼 하단 배경에 마크': 다이맥스 중엔 계속 */
  const zw = el.classList.contains('gkbg-zmove');
  const tt = sel === 'terastallize' ? B.gkTy : !sel && X?.tera && monEl('p')?.classList.contains('tera') ? X.tera : '';   /* 경완 2026-11-19 '해당 타입 테라스탈 표시가 메가진화 마크처럼 배경에서 돌아가게, z기술처럼 배경은 해당 타입 색상으로': 켰을 때·테라스탈한 동안 */
  ['mega', 'zmove', 'dynamax', 'terastallize'].forEach(k => el.classList.toggle('gkbg-' + k, sel ? sel === k : k === 'mega' && mg || k === 'dynamax' && dx || k === 'terastallize' && !!tt && !mg && !dx));
  if (tt) { const ti = TY_EN.indexOf(tt); if (ti > 0) el.dataset.zt = ti; el.classList.toggle('gkst', tt === 'Stellar'); if (TERA_I[tt]) el.style.setProperty('--ti', `url("${new URL(`${IMG}dbk/Tera/ty/${TERA_I[tt]}.png`, location.href).href}")`); }
  if (zw && !el.classList.contains('gkbg-zmove')) { el.classList.add('gkz-out'); clearTimeout(gkBg.t); gkBg.t = setTimeout(() => el?.classList.remove('gkz-out'), 900); } else if (el.classList.contains('gkbg-zmove')) el.classList.remove('gkz-out'); }   /* Z 바탕이 꺼질 땐 Z 그림 그대로 흐려지며 사라지게 */
function idlePanel() { panel(`<div class="bp-idle"></div>`); el?.classList.remove('idle'); }
function mainPanel(A) {
  el.classList.add('idle');   // 고르는 동안 내 포켓몬·체력 상자가 위아래로 살짝 (본가)
  // 지난 메시지가 남아 있으면 멈춘 것처럼 보인다 (경완 2026-10-28): 본가처럼 대화창에 '무엇을 할까?'
  $b('.bt-msg .t').textContent = `${A.nm}${jong(A.nm) ? '은' : '는'} 무엇을 할까?`; $b('.bt-msg .cur').hidden = true;
  return new Promise(res => {
    const p = panel(`<div class="bp-main">
      <button class="bb fight" data-a="fight"><span>싸우다</span></button>
      <button class="bb bag" data-a="bag"><span>가방</span></button>
      <button class="bb run" data-a="run"><span>${B.practice || B.train ? '그만두기' : '기권'}</span></button>
      <button class="bb mon" data-a="mon"><span>포켓몬</span></button>
      ${DBK_ON ? '<button class="bb binfo" data-a="info" aria-label="배틀 정보"><span>정보</span></button>' : ''}
      <p class="bp-q">${esc(A.nm)}${jong(A.nm) ? '은' : '는'} 무엇을 할까?</p></div>`);
    B.mainRes = res; if (B.skipNow) return res('skip');   /* v23.54 훈련하기 시험 버튼: 누르면 지금 배틀을 바로 끝냄 */
    p.onclick = e => { const b = e.target.closest('button[data-a]'); if (!b) return; tapSe(); res(b.dataset.a); };
  });
}
// 상대에게 얼마나 잘 듣는지 (본가 이후 세대의 '효과가 굉장함' 표시처럼)
function effOf(type) {
  const fs = (B?.btl.p2.active || []).filter(p => p && !p.fainted); if (fs.length !== 1) return null; const foe = fs[0];   /* 더블: 상대가 둘이면 표시 안 함 */
  const dex = B.btl.dex, T = dex.types.get(type); if (!T?.exists) return null;
  if (!dex.getImmunity(T.name, foe)) return 0;
  return 2 ** dex.getEffectiveness(T.name, foe);
}
const TY_C = ['', '#9fa19f', '#ff8000', '#81b9ef', '#9141cb', '#915121', '#afa981', '#91a119', '#704170', '#60a1b8', '#e62829', '#2980ef', '#3fa129', '#fac000', '#ef4179', '#3dcef3', '#5060e1', '#624d4e', '#ef70ef'];
const TY_EN = ['', 'Normal', 'Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark', 'Fairy'];
const CAT_KO = ['물리', '특수', '변화'];
// 본가(플래티넘) 타입 꼬리표 + 물리·특수·변화 아이콘. 꼬리표 글자는 한국어로 위에 쓴다
const tyTag = (ty, cat) => `<span class="tg"><i class="ty" style="background-image:url(${IMG}bt/ty_${ty}.png)">${TYPE_KO[ty] || ''}</i>${cat == null ? '' : `<i class="ct" style="background-image:url(${IMG}bt/cat_${cat | 0}.png)" title="${CAT_KO[cat | 0]}"></i>`}</span>`;
const FIX_DMG = new Set(['nightshade', 'seismictoss', 'dragonrage', 'sonicboom', 'superfang', 'psywave', 'endeavor', 'finalgambit', 'ruination', 'naturesmadness', 'guardianofalola', 'counter', 'mirrorcoat', 'metalburst', 'comeuppance', 'bide', 'fissure', 'guillotine', 'horndrill', 'sheercold']);
function effTag(d) {
  if (!d || d[3] === 2) return '';
  let e = effOf(TY_EN[d[2]]); if (e == null) return '';
  if (e && FIX_DMG.has(d[0])) e = 1;   // v14.95 경완: 레벨·HP 만큼 고정 데미지(나이트헤드 등)·일격필살은 상성이 위력에 안 들어감 → 효과 없음만 보여 주고 나머진 '효과 있음'
  return e === 0 ? '<i class="eff no">효과 없음</i>' : e > 1 ? '<i class="eff hi">효과 굉장!</i>' : e < 1 ? '<i class="eff lo">효과 별로</i>' : '<i class="eff">효과 있음</i>';
}
// 배틀 기술 박스 한 칸 (기술 고르기·잊을 기술 고르기·교체 카드 같은 모양, 우상단 ? = 기술 설명)
const mvBox = (i, d, pp, maxpp, dis, eff = true) => { const ty = d[2] || 1; return `<div class="mvw"><button class="mvb" data-i="${i}" style="background-image:url(${IMG}bt/mv_${ty}.png);--tc:${TY_C[ty]}" ${dis ? 'disabled' : ''}><b${[...(d[1] || '')].length >= 8 ? ' class="l8"' : [...(d[1] || '')].length >= 7 ? ' class="l7"' : ''}>${esc(d[1])}</b><span class="pw">위력 <em>${d[4] || '—'}</em> 명중 <em>${d[5] && d[5] !== true ? d[5] : '—'}</em></span>${eff ? effTag(d) : ''}${tyTag(ty, d[3])}${pp == null ? '' : `<span class="pp">PP <em>${pp}/${maxpp}</em></span>`}</button><button class="mvi" data-info="${i}" aria-label="기술 설명">?</button></div>`; };
// v21.89 [DBK] 기믹: 쓸 수 있으면 기술 칸 아래 버튼 (누르면 켜짐, 기술을 고르면 그 기술로 메가진화·Z기술·다이맥스·테라스탈)
const GK_NM = { mega: '메가진화', zmove: 'Z기술', dynamax: '다이맥스', terastallize: '테라스탈' };
function gkOpts(R) { const G = B?.gmkMe || B?.gmk || {}, o = []; if (B?.gkOne && B.gkOneP) return o;   /* 수련탑: gmkMe = 내가 이번 도전에 얻은 열쇠 도구만, gkOne = 배틀 한 번에 기믹 하나 */
  if (G.mega && (R.canMegaEvo || R.canMegaEvoX || R.canMegaEvoY)) o.push(R.canMegaEvoX ? 'megax' : R.canMegaEvoY ? 'megay' : 'mega');
  if (G.z && R.canZMove) o.push('zmove'); if (G.dmax && R.canDynamax) o.push('dynamax'); if (G.tera && R.canTerastallize) o.push('terastallize'); const T = B?.gkTurn || []; return o.filter(k => !T.includes(k.replace(/^mega[xy]$/, 'mega'))); }   /* v26.43 더블: 한 턴에 같은 기믹은 한 자리만 (쇼다운도 두 번째는 거절) */
// 기믹이 켜졌을 때 기술 칸: Z기술·다이맥스 기술 이름·위력으로
function gkMove(R, i, m, d, gk) {
  const bm = PSim.Dex.moves.get(m.id), dx = R.maxMoves && (gk === 'dynamax' || !R.canDynamax) ? R.maxMoves.maxMoves?.[i] : null;
  if (gk === 'zmove') { const z = R.canZMove?.[i]; if (!z) return [d, true]; const zid = toID(z.move), zm = PSim.Dex.moves.get(zid); return [[zid, bm.category === 'Status' ? 'Z' + d[1] : mvKo(zid), d[2], d[3], bm.category === 'Status' ? 0 : bm.zMove?.basePower || zm.basePower || d[4], '—', ...d.slice(6)], false]; }
  if (dx) { const mid = toID(dx.move), mm = PSim.Dex.moves.get(mid); return [[mid, mvKo(mid), mid === 'maxguard' ? 1 : d[2], mid === 'maxguard' ? 2 : d[3], mid === 'maxguard' ? 0 : bm.maxMove?.basePower || mm.basePower || d[4], '—', ...d.slice(6)], !!dx.disabled]; }
  return [d, false]; }
function movePanel(req, ak = 0) {
  return new Promise(res => {
    const R = req.active[ak], mv = R.moves, go = gkOpts(R), gk = go.includes(B.gkSel) ? B.gkSel : null; if (!gk) B.gkSel = null;
    const tera = R.canTerastallize && TYK[R.canTerastallize] || '', gmx = R.maxMoves?.gigantamax && !R.maxMoves.maxMoves?.every(x => !/^gmax/.test(toID(x.move)));
    const gkNm = k => k === 'megax' ? '메가진화 X' : k === 'megay' ? '메가진화 Y' : k === 'dynamax' && gmx ? '거다이맥스' : GK_NM[k];
    const p = panel(`<div class="bp-moves${go.length ? ' gk' : ''}">${[0, 1, 2, 3].map(i => { const m = mv[i]; if (!m) return `<i class="mvb empty"></i>`; const d0 = mvOf(m.id) || ['', m.move, 1, 0], [d, zx] = gkMove(R, i, m, d0, gk);
      const h = mvBox(i, d, m.pp, m.maxpp, m.disabled || m.pp <= 0 || zx); return gk === 'zmove' && R.canZMove?.[i] ? h.replace('class="mvw"', `class="mvw zon zty${d[2] || 1}"`).replace('</b>', '</b>' + zPtH()) : gk === 'dynamax' ? h.replace('class="mvw"', 'class="mvw don"') : h; }).join('')}
      ${go.length ? `<div class="gk-row">${go.map(k => `<button class="bb gkb ${k.replace(/^mega[xy]$/, 'mega')}${gk === k ? ' on' : ''}" data-gk="${k}">${/^mega/.test(k) || k === 'dynamax' && go.length === 1 ? `<i class="gk-mk"></i>` : k === 'zmove' ? `<i class="gk-mk" style="background-image:url(${IMG}dbk/Z-Power/zc/${zTyN(R, mv) || 1}.svg)"></i>` : ''}${k === 'terastallize' && tera && TERA_I[R.canTerastallize] ? `<i class="gk-ti" style="background-image:url(${IMG}dbk/Tera/ty/${TERA_I[R.canTerastallize]}.png)"></i>` : ''}<span>${gkNm(k)}</span>${k === 'terastallize' && tera ? `<small>${tera} 타입</small>` : ''}</button>`).join('')}<button class="bb cancel" data-x><span>취소</span></button></div>` : '<button class="bb cancel" data-x><span>취소</span></button>'}</div>`);
    if (gk === 'zmove') zTySet(R, mv);
    p.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return; tapSe();
      if (b.hasAttribute('data-x')) { B.gkSel = null; return res(null); }
      if (b.dataset.gk) { B.gkSel = B.gkSel === b.dataset.gk ? null : b.dataset.gk; vib(1); if (B.gkSel && /^mega/.test(B.gkSel)) { se('SUIKOMU'); setTimeout(() => se('KIRAN'), 260); vib(2); }   /* 경완 2026-11-12 '메가진화 버튼 누를 때 뭔가 변하는 듯한 효과음': 켤 때 기운 빨아들이는 소리 → 반짝 */
        if (b.dataset.gk === 'zmove') { zSwap(p, R, mv); return; }
        if (b.dataset.gk === 'dynamax') { dSwap(p, R, mv, b); return; }   /* 경완 2026-11-15 '거다이맥스도 버튼 눌렀을 때 들썩이는 거 없이, 버튼이 빛나면서 소리 나면서 바뀌게' */   /* 경완 2026-11-13: Z기술은 판 전체를 다시 그리지 않고 바뀌는 기술 칸만 빛나며 바뀜 (들썩임 없앰) */
        if (b.dataset.gk === 'terastallize') { B.gkTy = R.canTerastallize || ''; p.querySelectorAll('.gkb').forEach(x => x.classList.toggle('on', x.dataset.gk === B.gkSel)); gkBg();   /* 경완 2026-11-19 '테라스탈 눌렀을 때도 소리 나면서 버튼 활성화 되게': 거다이맥스 버튼처럼 빛나며 소리 */
          if (B.gkSel) { b.classList.remove('gkfl'); void b.offsetWidth; b.classList.add('gkfl'); setTimeout(() => b.classList.remove('gkfl'), 800); se('SUIKOMU'); setTimeout(() => se('KIRAKIRA2'), 200); setTimeout(() => se('KIRAN'), 380); vib(2); } return; }
        if (/^mega/.test(b.dataset.gk)) { p.querySelectorAll('.gkb').forEach(x => x.classList.toggle('on', x.dataset.gk === B.gkSel)); gkBg(); return; }   // 경완 2026-11-12: 메가진화·테라는 기술 칸이 안 바뀌니 다시 그리지 않음 (버튼 전체가 내려갔다 올라오던 것)
        return movePanel(req, ak).then(res); }
      if (b.dataset.info) { const i = +b.dataset.info, m = mv[i], d0 = mvOf(m.id) || ['', m.move, 1, 0], d = gkMove(R, i, m, d0, go.includes(B.gkSel) ? B.gkSel : null)[0]; return moveInfo(m, d !== d0 && d[0] !== d0[0] ? d : null).then(() => movePanel(req, ak).then(res)); }   /* 거다이맥스·Z기술로 바뀐 칸은 바뀐 기술 설명 */
      res(+b.dataset.i);
    };
  });
}
/* 경완 2026-11-13: Z 버튼 → Z기술로 바뀌는 칸만 번쩍 빛나며 바뀌고(효과음), 켜져 있는 동안 타입별 기운(불이면 불꽃이 일렁임)이 칸에 계속 */
const ZPT_N = 9, zPtH = () => '<i class="zpt">' + Array.from({ length: ZPT_N }, (_, k) => `<i style="--x:${(k + .5) / ZPT_N * 100}%;--d:${(k * .37 % 1) * 1.6}s;--s:${.7 + (k * .53 % 1) * .6}"></i>`).join('') + '</i>';
/* 경완 2026-11-14: 아래 화면 Z 마크·바탕색 = Z기술로 바뀌는 기술 타입의 Z크리스탈 */
function zTyN(R, mv) { const i = [0, 1, 2, 3].find(i => R.canZMove?.[i] && mv[i]); if (i == null) return 0; const m = mv[i], d0 = mvOf(m.id) || ['', m.move, 1, 0]; return gkMove(R, i, m, d0, 'zmove')[0][2] || 1; }
function zTySet(R, mv) { const n = zTyN(R, mv); if (n) el.dataset.zt = n; }
function zSwap(p, R, mv) {
  const on = B.gkSel === 'zmove', ws = p.querySelectorAll('.bp-moves > .mvw, .bp-moves > .mvb.empty'); let n = 0; if (on) zTySet(R, mv);
  [0, 1, 2, 3].forEach(i => { const m = mv[i], w = ws[i]; if (!m || !w || !w.classList.contains('mvw')) return;
    const d0 = mvOf(m.id) || ['', m.move, 1, 0], [d, zx] = gkMove(R, i, m, d0, on ? 'zmove' : null), chg = !!R.canZMove?.[i];
    if (!chg) { w.querySelector('.mvb').disabled = !!(m.disabled || m.pp <= 0 || zx); return; }
    const t = document.createElement('div'); t.innerHTML = mvBox(i, d, m.pp, m.maxpp, m.disabled || m.pp <= 0 || zx); const nw = t.firstElementChild;
    if (on) { nw.classList.add('zon', 'zty' + (d[2] || 1)); nw.querySelector('.mvb').insertAdjacentHTML('beforeend', zPtH()); }
    nw.classList.add('zsw'); setTimeout(() => nw.classList.remove('zsw'), 700); w.replaceWith(nw); n++; });
  p.querySelectorAll('.gkb').forEach(x => x.classList.toggle('on', x.dataset.gk === B.gkSel)); gkBg();
  if (on && n) { se('SUIKOMU'); setTimeout(() => se('KIRAKIRA2'), 180); vib(2); } }
/* 경완 2026-11-15: 다이맥스(거다이맥스) 버튼 → 판을 다시 그리지 않고 기술 칸만 붉게 번쩍이며 다이맥스 기술로 바뀜, 버튼은 붉은 빛이 퍼지며 켜짐 */
function dSwap(p, R, mv, btn) {
  const on = B.gkSel === 'dynamax', ws = p.querySelectorAll('.bp-moves > .mvw, .bp-moves > .mvb.empty');
  [0, 1, 2, 3].forEach(i => { const m = mv[i], w = ws[i]; if (!m || !w || !w.classList.contains('mvw')) return;
    const d0 = mvOf(m.id) || ['', m.move, 1, 0], [d, zx] = gkMove(R, i, m, d0, on ? 'dynamax' : null);
    const t = document.createElement('div'); t.innerHTML = mvBox(i, d, m.pp, m.maxpp, m.disabled || m.pp <= 0 || zx); const nw = t.firstElementChild;
    if (on) { nw.classList.add('don', 'dsw'); nw.style.setProperty('--dd', i * 70 + 'ms'); setTimeout(() => nw.classList.remove('dsw'), 760 + i * 70); } w.replaceWith(nw); });
  p.querySelectorAll('.gkb').forEach(x => x.classList.toggle('on', x.dataset.gk === B.gkSel)); gkBg();
  if (btn && on) { btn.classList.remove('gkfl'); void btn.offsetWidth; btn.classList.add('gkfl'); setTimeout(() => btn.classList.remove('gkfl'), 800); }
  if (on) { se('SUIKOMU'); setTimeout(() => se('KOUKA_M'), 200); setTimeout(() => se('KIRAKIRA2'), 380); vib(2); } }
// 기술 설명: 타입·분류·위력·명중·PP·설명 (아래 화면)
/* v21.89 [DBK] Enhanced Battle UI '배틀러 정보': 싸우기 메뉴의 정보 버튼 → 지금 나와 있는 포켓몬(내 쪽·상대)의 레벨·타입·테라·능력 변화(▲▼)·급소·특성/도구(내 포켓몬만)·마지막 기술·턴·걸린 효과와 남은 턴. ◀▶로 넘김 */
const BI_FX = { sunnyday: ['쾌청', '불꽃 기술 위력 1.5배, 물 기술 위력 반감.'], desolateland: ['아주 강한 햇살', '불꽃 기술 위력 1.5배, 물 기술이 사라진다.'], raindance: ['비', '물 기술 위력 1.5배, 불꽃 기술 위력 반감.'], primordialsea: ['강한 비', '물 기술 위력 1.5배, 불꽃 기술이 사라진다.'], sandstorm: ['모래바람', '매 턴 HP가 줄 수 있다. 바위 타입 특수방어 1.5배.'], hail: ['싸라기눈', '매 턴 HP가 줄 수 있다. 눈보라가 반드시 맞는다.'], snow: ['설경', '얼음 타입 방어 1.5배. 눈보라가 반드시 맞는다.'], deltastream: ['난기류', '비행 타입의 약점이 없어진다.'],
  electricterrain: ['일렉트릭필드', '땅에 있는 포켓몬은 잠들지 않는다. 전기 기술 위력 1.3배.'], grassyterrain: ['그래스필드', '땅에 있는 포켓몬은 매 턴 HP가 조금 회복된다. 풀 기술 위력 1.3배.'], mistyterrain: ['미스트필드', '땅에 있는 포켓몬은 상태 이상이 되지 않는다. 드래곤 기술 위력 반감.'], psychicterrain: ['사이코필드', '땅에 있는 포켓몬은 선공기를 받지 않는다. 에스퍼 기술 위력 1.3배.'],
  trickroom: ['트릭룸', '느린 포켓몬부터 먼저 움직인다.'], gravity: ['중력', '모두 땅에 붙고 명중률이 오른다.'], magicroom: ['매직룸', '모두 지닌 도구를 쓸 수 없다.'], wonderroom: ['원더룸', '모두 방어와 특수방어가 바뀐다.'], mudsport: ['흙놀이', '전기 기술의 데미지가 줄어든다.'], watersport: ['물놀이', '불꽃 기술의 데미지가 줄어든다.'], iondeluge: ['플라스마샤워', '노말 기술이 전기 타입이 된다.'], fairylock: ['페어리록', '아무도 도망칠 수 없다.'],
  reflect: ['리플렉터', '물리 기술 데미지가 줄어든다.'], lightscreen: ['빛의장막', '특수 기술 데미지가 줄어든다.'], auroraveil: ['오로라베일', '모든 공격 데미지가 줄어든다.'], tailwind: ['순풍', '이쪽 포켓몬의 스피드가 2배.'], safeguard: ['신비의부적', '상태 이상이 되지 않는다.'], mist: ['흰안개', '능력이 떨어지지 않는다.'], luckychant: ['주술', '급소에 맞지 않는다.'],
  stealthrock: ['스텔스록', '나올 때 바위 타입 데미지를 받는다.'], spikes: ['압정뿌리기', '땅에 있는 포켓몬이 나올 때 HP가 준다.'], toxicspikes: ['독압정', '땅에 있는 포켓몬이 나올 때 독이 된다.'], stickyweb: ['끈적끈적네트', '땅에 있는 포켓몬이 나올 때 스피드가 떨어진다.'], gmaxsteelsurge: ['강철 가시', '나올 때 강철 타입 데미지를 받는다.'],
  gmaxvinelash: ['거다이편달', '매 턴 HP가 준다. 풀 타입은 괜찮다.'], gmaxwildfire: ['거다이전화', '매 턴 HP가 준다. 불꽃 타입은 괜찮다.'], gmaxcannonade: ['거다이포격', '매 턴 HP가 준다. 물 타입은 괜찮다.'], gmaxvolcalith: ['거다이분석', '매 턴 HP가 준다. 바위 타입은 괜찮다.'], firepledge: ['불바다', '매 턴 HP가 준다. 불꽃 타입은 괜찮다.'], waterpledge: ['무지개', '기술의 추가 효과가 잘 나온다.'], grasspledge: ['습원', '스피드가 반으로 줄어든다.'],
  quickguard: ['퍼스트가드', '선공기를 막는다.'], wideguard: ['와이드가드', '여럿을 공격하는 기술을 막는다.'], craftyshield: ['트릭가드', '변화 기술을 막는다.'], matblock: ['마룻바닥세워막기', '공격 기술을 막는다.'],
  futuremove: ['미래 공격', '몇 턴 뒤 이 자리에 공격이 온다.'], wish: ['희망사항', '다음 턴 이 자리의 포켓몬 HP가 회복된다.'], healingwish: ['치유소원', '이 자리에 나오는 포켓몬이 다 회복된다.'], lunardance: ['초승달춤', '이 자리에 나오는 포켓몬이 다 회복된다.'],
  substitute: ['대타출동', '분신이 대신 공격을 받는다.'], aquaring: ['아쿠아링', '매 턴 HP가 조금 회복된다.'], ingrain: ['뿌리박기', '매 턴 HP가 회복되지만 교체할 수 없다.'], leechseed: ['씨뿌리기', '매 턴 HP를 빼앗긴다.'], curse: ['저주', '매 턴 HP가 크게 준다.'], nightmare: ['악몽', '잠든 동안 매 턴 HP가 준다.'], saltcure: ['소금절이', '매 턴 HP가 준다. 강철·물 타입은 더 많이.'], healblock: ['회복봉인', 'HP를 회복할 수 없다.'], attract: ['헤롱헤롱', '사랑에 빠져 기술을 못 쓸 때가 있다.'], confusion: ['혼란', '스스로를 공격할 때가 있다.'], lockedmove: ['난동', '몇 턴 날뛴 뒤 혼란에 빠진다.'],
  torment: ['트집', '같은 기술을 연달아 쓸 수 없다.'], throatchop: ['지옥찌르기', '소리 기술을 쓸 수 없다.'], encore: ['앵콜', '같은 기술만 쓸 수 있다.'], disable: ['사슬묶기', '기술 하나를 쓸 수 없다.'], taunt: ['도발', '변화 기술을 쓸 수 없다.'], embargo: ['금제', '도구를 쓸 수 없다.'], charge: ['충전', '다음 전기 기술 위력이 2배.'], electrify: ['송전', '다음 기술이 전기 타입이 된다.'], magnetrise: ['전자부유', '떠 있어서 땅 기술을 받지 않는다.'], powder: ['분진', '불꽃 기술을 쓰면 폭발한다.'], tarshot: ['타르샷', '불꽃 기술에 약해졌다.'], smackdown: ['떨어뜨리기', '땅에 떨어져 땅 기술을 받는다.'], foresight: ['꿰뚫어보기', '회피율 변화가 무시된다.'], miracleeye: ['미라클아이', '회피율 변화가 무시된다.'], rage: ['분노', '공격을 받으면 공격이 오른다.'], helpinghand: ['도우미', '다음 기술 위력이 오른다.'], powertrick: ['파워트릭', '공격과 방어가 바뀌었다.'], laserfocus: ['일점집중', '다음 공격이 반드시 급소에 맞는다.'], stockpile: ['비축하기', '힘을 모으고 있다.'], minimize: ['작아지기', '몇몇 기술에 더 큰 데미지를 받는다.'], telekinesis: ['텔레키네시스', '떠 있지만 공격을 피할 수 없다.'], lockon: ['록온', '다음 기술이 반드시 맞는다.'], syrupbomb: ['물엿범벅', '매 턴 스피드가 떨어진다.'], noretreat: ['배수의진', '도망치거나 교체할 수 없다.'], partiallytrapped: ['묶임', '갇혀서 매 턴 HP가 준다.'], trapped: ['도망칠 수 없음', '교체할 수 없다.'], octolock: ['문어굳히기', '교체할 수 없고 매 턴 방어·특수방어가 떨어진다.'], jawlock: ['엉겨붙기', '서로 교체할 수 없다.'],
  magiccoat: ['매직코트', '변화 기술을 튕겨낸다.'], protect: ['방어', '공격을 막는다.'], banefulbunker: ['토치카', '공격을 막고, 닿으면 독.'], spikyshield: ['니들가드', '공격을 막고, 닿으면 데미지.'], kingsshield: ['킹실드', '공격을 막고, 닿으면 공격이 떨어진다.'], obstruct: ['블로킹', '공격을 막고, 닿으면 방어가 떨어진다.'], silktrap: ['실크트랩', '공격을 막고, 닿으면 스피드가 떨어진다.'], burningbulwark: ['불타는철벽', '공격을 막고, 닿으면 화상.'], endure: ['버티기', '이번 턴 HP 1로 버틴다.'], twoturnmove: ['기 모으기', '다음 턴에 기술을 쓴다.'], mustrecharge: ['반동', '이번 턴은 움직일 수 없다.'], yawn: ['하품', '다음 턴에 잠든다.'], perishsong: ['멸망의노래', '카운트가 0이 되면 쓰러진다.'], slowstart: ['슬로스타트', '공격과 스피드가 반으로 줄어든다.'], uproar: ['소란', '아무도 잠들 수 없다.'], imprison: ['봉인', '상대가 같은 기술을 쓸 수 없다.'], gastroacid: ['특성 없음', '특성이 사라졌다.'], glaiverush: ['무방비', '공격을 피할 수 없고 데미지 2배.'], destinybond: ['길동무', '쓰러뜨린 상대도 함께 쓰러진다.'], grudge: ['원한', '쓰러뜨린 기술의 PP가 0이 된다.'], flashfire: ['타오르는불꽃', '불꽃 기술 위력이 오른다.'], focusenergy: ['기충전', '급소에 맞기 쉬워졌다.'] };
const BI_ST = [['atk', '공격'], ['def', '방어'], ['spa', '특수공격'], ['spd', '특수방어'], ['spe', '스피드'], ['accuracy', '명중률'], ['evasion', '회피율']];
function biFx(pk) {
  const btl = B.btl, f = btl.field, sd = pk.side, L = [], t = s => s && s.duration ? `남은 ${s.duration}턴` : '—', add = (id, tk, nm) => { const x = BI_FX[id]; if (x) L.push([nm || x[0], tk, x[1]]); };
  if (pk.species.isMega) L.push(['메가진화', '—', '메가진화한 모습이다.']); if (pk.species.isPrimal) L.push(['원시회귀', '—', '원시의 모습이다.']);
  if (pk.volatiles.dynamax) L.push([pk.gigantamax ? '거다이맥스' : '다이맥스', t(pk.volatiles.dynamax), 'HP가 2배이고 다이맥스 기술을 쓴다.']);
  if (pk.terastallized) L.push(['테라스탈', '—', `${TYK[pk.terastallized] || pk.terastallized} 타입으로 테라스탈했다.`]);
  if (pk.status === 'tox') L.push(['맹독', '—', '독 데미지가 매 턴 커진다.']);
  if (f.weather) add(f.weather, t(f.weatherState)); if (f.terrain) add(f.terrain, t(f.terrainState));
  for (const id in f.pseudoWeather) add(id, t(f.pseudoWeather[id]));
  for (const id in sd.sideConditions) { const s = sd.sideConditions[id]; add(id, s.layers > 1 ? `${s.layers}층` : s.duration ? t(s) : '—'); }
  const sl = sd.slotConditions?.[pk.position] || {}; for (const id in sl) add(id, t(sl[id]));
  for (const id in pk.volatiles) { if (id === 'dynamax') continue; const v = pk.volatiles[id];
    if (id === 'encore' || id === 'disable') { const m = v.move; add(id, t(v), `${BI_FX[id][0]}: ${mvKo(m || '')}`); continue; }
    if (id === 'stockpile') { add(id, `${v.layers || 1}번`); continue; } if (id === 'perishsong') { add(id, `카운트 ${v.duration}`); continue; }
    add(id, v.duration ? t(v) : '—'); }
  return L; }
function battlerInfo() {
  const btl = B.btl, L = [btl.p1.active[0], btl.p2.active[0]].filter(p => p && !p.fainted); let i = 0;
  return new Promise(res => { const draw = () => { const pk = L[i], mine = pk.side === btl.p1, X = B.act?.[mine ? 'p' : 'e'];
    const nm = pk.name, base = pk.terastallized ? (pk.species.types) : pk.getTypes(), nat = mine ? btl.dex.natures.get(pk.set?.nature || '') : null;
    const crit = Math.min(3, (pk.volatiles.focusenergy ? 2 : 0) + (pk.volatiles.laserfocus ? 3 : 0) + (pk.volatiles.dragoncheer ? 1 : 0));
    const row = ([k, n]) => { const s = k === 'crit' ? crit : pk.boosts[k] | 0, c = nat?.plus === k ? ' np' : nat?.minus === k ? ' nm' : '';
      return `<li><span class="bi-sn${c}">${n}</span><b class="${s > 0 ? 'up' : s < 0 ? 'dn' : ''}">${s ? (s > 0 ? '▲' : '▼').repeat(Math.abs(s)) : '—'}</b></li>`; };
    const fx = biFx(pk), lm = pk.lastMove ? mvKo(pk.lastMove.id) : '—', hp = mine ? `${pk.hp}/${pk.maxhp}` : `${Math.ceil(pk.hp / pk.maxhp * 100)}%`, hr = pk.hp / pk.maxhp;
    const it = pk.item ? itKo(btl.dex.items.get(pk.item).name) : '없음';
    panel(`<div class="bp-binfo"><div class="bi-hd"><button class="bb bi-arr" data-d="-1" aria-label="이전"><span>◀</span></button>
      <div class="bi-nm"><small>${mine ? '내 포켓몬' : esc(B.foeNm || '상대')}</small><b>${esc(nm)} <em>Lv.${pk.level}</em></b><span class="bi-ty">${base.map(ty => tyTag(TY_EN.indexOf(ty))).join('')}${pk.terastallized ? `<i class="bi-tera">테라 ${TYK[pk.terastallized] || ''}</i>` : ''}</span></div>
      <button class="bb bi-arr" data-d="1" aria-label="다음"><span>▶</span></button></div>
      <div class="bi-hp"><i style="width:${Math.max(1, hr * 100)}%;background:${hr > .5 ? '#3ec84a' : hr > .25 ? '#f0c030' : '#e84838'}"></i><span>${hp}</span><small>${btl.turn}턴째</small></div>
      <div class="bi-body"><ul class="bi-st">${[...BI_ST, ['crit', '급소']].map(row).join('')}</ul>
        <dl class="bi-dl">${mine ? `<dt>특성</dt><dd>${esc(abKo(pk.ability))}</dd><dt>도구</dt><dd>${esc(it)}</dd>` : ''}<dt>마지막 기술</dt><dd>${esc(lm)}</dd></dl></div>
      <ul class="bi-fx">${fx.length ? fx.map(([n, tk, d]) => `<li><b>${esc(n)}</b><em>${esc(tk)}</em><p>${esc(d)}</p></li>`).join('') : '<li class="none">걸린 효과가 없다</li>'}</ul>
      <button class="bb cancel" data-x><span>돌아가기</span></button></div>`).onclick = e => { const b = e.target.closest('button'); if (!b) return; tapSe(); if (b.dataset.d) { i = (i + +b.dataset.d + L.length) % L.length; draw(); } else res(); }; };
    draw(); });
}
function abInfo(k) {   /* 경완 2026-11-12 '특성 2줄 되면 버튼 레이아웃 깨짐': 카드엔 한 줄만, 눌러서 전체 설명 */
  return new Promise(res => { const p = panel(`<div class="bp-info bp-ab"><div class="mi-top ab-top"><b>${esc(abKo(k))}</b></div><p>${esc(AB_D[k] || '효과 설명이 아직 없어요.')}</p><button class="bb cancel" data-x><span>돌아가기</span></button></div>`);
    p.onclick = e => { const b = e.target.closest('button'); if (!b) return; tapSe(); res(); }; }); }
function moveInfo(m, gd) {   /* gd = 다이맥스·Z기술로 바뀐 칸 (gkMove) */
  return new Promise(res => {
    const d = gd ? [...gd.slice(0, 8), gmvDesc(gd[0], mvOf(m.id))] : mvOf(m.id) || ['', m.move, 1, 0, 0, 0, m.maxpp, 0, '']; const ty = d[2] || 1;
    const p = panel(`<div class="bp-info"><div class="mi-top" style="background-image:url(${IMG}bt/mv_${ty}.png);--tc:${TY_C[ty]}"><b>${esc(d[1])}</b></div>
      <dl><dt>타입</dt><dd>${tyTag(ty)}</dd><dt>분류</dt><dd>${tyTag(ty, d[3]).replace(/<i class="ty"[^]*?<\/i>/, '')} ${CAT_KO[d[3] | 0]}</dd>
      <dt>위력</dt><dd>${d[4] || '—'}</dd><dt>명중</dt><dd>${d[5] && d[5] !== true ? d[5] : '—'}</dd><dt>PP</dt><dd>${m.pp}/${m.maxpp}</dd><dt>효과</dt><dd>${effTag(d).replace(/<\/?i[^>]*>/g, '') || '—'}</dd></dl>
      <p>${esc(d[8] || '')}</p><button class="bb cancel" data-x><span>돌아가기</span></button></div>`);
    p.onclick = e => { const b = e.target.closest('button'); if (!b) return; tapSe(); res(); };
  });
}
// 쇼다운은 교체할 때마다 side.pokemon 순서를 바꾼다: 지금 i번째 → 처음 순서(B.my) 번호. 울부짖기·날려버리기로 바뀐 뒤 이름·그림이 어긋나 원래 포켓몬이 '나와 있음'으로 잠겼다 (경완 2026-10-28)
const myIx = i => { const P = B.btl.p1.pokemon[i], j = B.o.p.indexOf(P); return j >= 0 ? j : i; };
function partyPanel(req, forced, ban = []) {
  return new Promise(res => {
    const L = req.side.pokemon, sx = g => g === 'M' || g === 'F' ? `<i class="sx ${g}"></i>` : '';
    const hpOfM = m => { const [hp, mhp] = (m.condition.split(' ')[0] || '0/0').split('/').map(Number); return [hp, mhp, mhp ? hp / mhp : 0, /fnt/.test(m.condition)]; };
    const pkOf = i => B.btl.p1.pokemon[i], mgOf = pk => /mega/i.test(pk?.species?.forme || '') ? pk.species.id : '', fmd = pk => !!pk?.set && toID(pk.set.species) !== pk.species.id;   /* 경완 2026-11-13: 메가진화(폼 체인지)한 포켓몬은 교체 창에도 바뀐 타입·특성 */
    const tys = (A, pk) => (pk?.species?.types?.length ? pk.species.types.map(t => TY_EN.indexOf(t)) : SPECIES[A.tsp || A.sp]?.t || []).map(t => tyI(t)).join('');
    // 포켓몬 버튼: 정사각형 프로필 + 이름·성별 + 타입 (경완 2026-10-29)
    const list = () => { const p = panel(`<div class="bp-party${B.ptyIt ? ' tr1' : ''}">${L.map((m, i) => { const [hp, mhp, r, fnt] = hpOfM(m), A = B.my[myIx(i)];
      return `<button class="pty${m.active ? ' act' : ''}${fnt ? ' fnt' : ''}${boxOf(A.pid)?.mate ? ' mate' : ''}" data-i="${i}">${boxOf(A.pid) ? thumb(boxOf(A.pid), mgOf(pkOf(i))) : ''}<b>${esc(A.nm)}${sx(A.g)}${boxOf(A.pid)?.mate ? '<em class="pty-mt">동료</em>' : ''}</b><span class="pty-ty">${tys(A, pkOf(i))}<span class="lv">Lv${A.lv}</span></span><i class="hp"><i class="${hpCol(r)}" style="width:${r * 100}%"></i></i><span class="hpn">${fnt ? '기절' : `${hp}/${mhp}`}</span>${B.ptyIt ? `<span class="pty-it">${B.ptyIt(A.pid)}</span>` : ''}</button>`; }).join('')}
      ${forced ? '' : '<button class="bb cancel" data-x><span>취소</span></button>'}</div>`); fillTh(p);
      p.onclick = e => { const b = e.target.closest('button'); if (!b) return; tapSe(); if (b.hasAttribute('data-x')) return res(null); card(+b.dataset.i); }; };
    // 누르면 바로 바뀌지 않고 상세 카드 → '바꾸기' (경완 2026-10-29)
    const card = i => { const m = L[i], A = B.my[myIx(i)], pk = pkOf(i), ab = pk?.ability ? toID(pk.ability) : A.ab,   /* v26.31 경완 '가시지 않는 향기처럼 특성 바꼈을 때 포켓몬 교체 창 세부 정보 특성 안 바껴 있는 오류': 메가만이 아니라 배틀 중 바뀐 특성(미라·가시지 않는 향기·트레이스 등)도 지금 특성으로 (내려가면 시뮬이 원래대로 돌림) */ P = boxOf(A.pid), [hp, mhp, r, fnt] = hpOfM(m), can = !m.active && !fnt && !ban.includes(i);
      const sl = B.btl.p1.pokemon[i]?.moveSlots || [], mv = (m.moves || A.mv || []).map(id => { const d = mvOf(toID(id)); if (!d) return null; const s0 = sl.find(x => x.id === toID(id)); return { d, id: toID(id), move: d[1], pp: s0?.pp ?? d[6], maxpp: s0?.maxpp ?? d[6] }; }).filter(Boolean);   // 기술마다 위력·명중·PP, 누르면 기술 설명 (v12.20 경완)
      const p = panel(`<div class="bp-card"><div class="bc-hd">${P ? thumb(P, mgOf(pk)) : ''}<div class="bc-tx"><b>${esc(A.nm)}${sx(A.g)}</b><span class="bc-lv">Lv.${A.lv}<span class="pty-ty">${tys(A, pk)}</span></span><i class="hp"><i class="${hpCol(r)}" style="width:${r * 100}%"></i></i><span class="hpn">${fnt ? '기절' : `HP ${hp}/${mhp}`}</span></div></div>
        <button type="button" class="bc-ab" data-ab><small>특성</small><b>${esc(abKo(ab))}</b>${AB_D[ab] ? `<span class="bc-abd">${esc(AB_D[ab])}</span>` : ''}</button>
        <div class="bc-mv">${mv.map((x, k) => mvBox(k, x.d, x.pp, x.maxpp, false)).join('')}</div>
        <div class="bc-btns"><button class="bb cancel" data-x><span>뒤로</span></button><button class="bb go" data-go ${can ? '' : 'disabled'}><span>${m.active ? '나와 있음' : fnt ? '기절' : '바꾸기'}</span></button></div></div>`); fillTh(p);
      p.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; tapSe(); if (b.dataset.i != null || b.dataset.info) return moveInfo(mv[+(b.dataset.info ?? b.dataset.i)]).then(() => card(i)); if (b.hasAttribute('data-ab')) return abInfo(ab).then(() => card(i)); if (b.hasAttribute('data-x')) return list(); if (b.hasAttribute('data-go')) { panel(''); res(i); } }; };   // 바꾸기를 누르면 아래 화면 포켓몬 정보는 닫는다 (v12.24 경완)
    list();
  });
}
/* v24.55 경완 '도구 쓸 때는 포켓몬 교체 화면이랑 똑같은 목록': L = [{id, hp, mhp, ok}] → 고른 id (취소 null) */
function trPickMon(q, L, act) {   /* v27.95 경완 '보상에서 상처약 누르자마자 체력 회복되는 연출': act(id) → 새 HP 를 주면 그 칸 HP 막대·숫자가 차오른 뒤 닫힘 */
  return new Promise(async res => { if (q) await msg(q, 0);
    const p = panel(`<div class="bp-party${B?.ptyIt ? ' tr1' : ''}">${L.map((x, i) => { const P = boxOf(x.id); if (!P) return ''; const r = x.mhp ? x.hp / x.mhp : 0, fnt = x.hp <= 0, g = P.sex === 'f' ? 'F' : P.sex === 'm' ? 'M' : '';   /* v24.68 경완 '누구에게 쓸까 화면에 성별도': 성별은 P.sex */
      return `<button class="pty${fnt ? ' fnt' : ''}${x.ok ? '' : ' act'}${P.mate ? ' mate' : ''}" data-i="${i}" ${x.ok ? '' : 'disabled'}>${thumb(P)}<b><span class="pty-nm">${esc(P.nm || SPECIES[P.sp]?.n || '')}</span>${g ? `<i class="sx ${g}"></i>` : ''}${P.mate ? '<em class="pty-mt">동료</em>' : ''}</b><span class="pty-ty">${(SPECIES[P.sp]?.t || []).map(t => tyI(t)).join('')}<span class="lv">Lv${gm(P).lv}</span></span><i class="hp"><i class="${hpCol(r)}" style="width:${r * 100}%"></i></i><span class="hpn">${fnt ? '기절' : `${x.hp}/${x.mhp}`}</span>${x.tag ? `<span class="pty-it pty-n">${x.tag}</span>` : B?.ptyIt ? `<span class="pty-it">${B.ptyIt(x.id)}</span>` : ''}</button>`; }).join('')}
      <button class="bb cancel" data-x><span>${act ? '뒤로 (보상 다시 고르기)' : '그만두기'}</span></button></div>`); fillTh(p);   /* v28.38 경완 '보상 선택한 후 적용할 포켓몬 고르기 전에 뒤로가기 할 수 있게': 보상 대상 고르기에선 '그만두기'가 수련탑을 그만두는 것처럼 읽혀서 '뒤로' — 누르면 보상 카드 창으로 돌아감 (trReward t === null) */
    let busy = 0;   /* v28.23 경완 '로셀열매 지닐 포켓몬 눌렀는데 반응 안되고 안 넘어감': 잠금을 늘 같은 .bt-panel 에 달아 두면(p._busy) 두 번째 고르기부터 영영 잠김 → 이 고르기 안에서만 */
    p.onclick = async e => { const b = e.target.closest('button'); if (!b || b.disabled || busy) return; tapSe(); if (b.hasAttribute('data-x')) { panel(''); return res(null); } const x = L[+b.dataset.i];
      if (act) { busy = 1; let v = null; try { v = await act(x.id); } catch (err) { console.error(err); } if (typeof v === 'number' && B) await hpFill(b, x, v); else if (v && B) await slotFx(b, x, v.img); } panel(''); res(x.id); }; });
}
/* 도구·영양제를 준 칸: 도구 그림이 칸 가운데로 쏙 들어가고 칸이 빛남, 칸 오른쪽 도구 줄도 새로 */
async function slotFx(b, x, img) { b.classList.add('hl-on', 'hl-it'); if (img) { const i = document.createElement('img'); i.className = 'pty-pop'; i.alt = ''; i.src = img; b.appendChild(i); setTimeout(() => i.remove(), 700); }
  await wait(320); try { const w = b.querySelector('.pty-it:not(.pty-n)'); if (w && B?.ptyIt) { w.innerHTML = B.ptyIt(x.id); fillTh?.(w); } } catch (e) {} await wait(420); b.classList.remove('hl-on', 'hl-it'); }
/* 교체 화면 칸의 HP 막대·숫자를 a → v 로 차오르게 (본가 회복약 쓸 때처럼) */
async function hpFill(b, x, v) { const bar = b.querySelector('.hp i'), num = b.querySelector('.hpn'), a = Math.max(0, x.hp), M = Math.max(1, x.mhp), T = clampN(Math.abs(v - a) * 18, 400, 1100), t0 = performance.now();
  b.classList.remove('fnt'); b.classList.add('hl-on');
  await new Promise(ok => { const st = () => { const k = Math.min(1, (performance.now() - t0) / T), h = Math.round(a + (v - a) * k), r = h / M; if (bar) { bar.style.width = r * 100 + '%'; bar.className = hpCol(r); } if (num) num.textContent = `${h}/${M}`; if (k < 1 && B) requestAnimationFrame(st); else ok(); }; requestAnimationFrame(st); });
  await wait(380); b.classList.remove('hl-on'); }
/* v23.10 훈련하기 보급 고르기: 아래 화면에 고를 것 여러 개 (L = [[제목, 설명, 'c1,c2']]) → 고른 번호 */
function trChoose(q, L) {
  return new Promise(res => { const p = panel(`<div class="bp-yn bp-tr"><p>${q}</p>${L.map(([t, d, c], i) => `<button class="bb" data-a="${i}"${c ? ` style="--c1:${c.split(',')[0]};--c2:${c.split(',')[1]}"` : ''}><span>${t}${d ? `<small>${d}</small>` : ''}</span></button>`).join('')}</div>`);
    p.onclick = e => { const b = e.target.closest('button[data-a]'); if (!b) return; tapSe(); panel(''); res(+b.dataset.a); }; });
}
/* v23.68 경완 '이번 훈련에만 동료로 함께할 포켓몬을 잡는 볼, 이름 앞에 동료': 훈련하기 야생 배틀 가방 = 동료 볼 (B.train.balls = {k: 개수}, 훈련 데이터라 계정엔 안 들어감).
   잡힐 확률 = 본가 3·4세대 식 (최대 HP·남은 HP·포획률·볼·상태 이상), 흔들림 판정 4번 (b = 65536/(255/a)^¼). 우두머리는 ×0.5. 놓쳐도 턴은 안 넘어감 */
const TR_BALL = [['mon', '동료 몬스터볼', 1, '#f04830'], ['great', '동료 슈퍼볼', 1.5, '#3a78e0'], ['ultra', '동료 하이퍼볼', 2, '#f0c030'], ['master', '동료 마스터볼', 255, '#9a48d8']];
/* v24.56 경완 '가방은 B로' (시안 https://claude.ai/artifact/Wyo9ePDpvmehGtx3CsAad8): 본가 가방처럼 볼 4줄 목록(없는 볼은 흐리게) → 고르면 아래 설명 → '던지기'. 고른 볼은 have 안 번호로 */
const TR_BALL_TINT = { mon: 'brightness(0) invert(.45) sepia(1) saturate(1.5) hue-rotate(-105deg) brightness(1.4)', great: 'brightness(0) invert(.35) sepia(1) saturate(2) hue-rotate(170deg) brightness(1.6)', ultra: 'brightness(0) invert(.55) sepia(1) saturate(2) hue-rotate(20deg) brightness(1.4)', master: 'brightness(0) invert(.45) sepia(1) saturate(1.5) hue-rotate(-140deg) brightness(1.2)' };   /* v24.90 본가 sFadeColors (볼에 들어갈 때 실루엣 색) */
const TR_BALL_IC = { mon: 'pokeball', great: 'greatball', ultra: 'ultraball', master: 'masterball' }, TR_BALL_D = { mon: '', great: '', ultra: '', master: '반드시 잡혀요' };   /* v24.68 경완 '잘 잡혀요 설명도 없어도 돼' */   /* v24.66 '잡힘 ×1' 이 무슨 뜻인지 몰라서 말로 */
function trBag(T) {
  return new Promise(res => { const have = TR_BALL.filter(([k]) => (T.balls[k] | 0) > 0); let sel = (TR_BALL.find(([k]) => k === B.trBagK && (T.balls[k] | 0) > 0) || have[0])[0];
    const ic = k => `<img class="bg-ic" alt="" src="${IMG}item/${TR_BALL_IC[k]}.png">`;
    const draw = () => { const X = TR_BALL.find(([k]) => k === sel);
      const p = panel(`<div class="bp-bag"><div class="bg-l">${TR_BALL.filter(([k]) => (T.balls[k] | 0) > 0).map(([k, n]) => {   /* v24.60 경완 '아직 안 받은 도구는 안 나오게' */ const c = T.balls[k] | 0; return `<button class="bg-r${k === sel ? ' on' : ''}${c ? '' : ' off'}" data-k="${k}" ${c ? '' : 'disabled'}>${ic(k)}<span>${n}</span><em>×${c}</em></button>`; }).join('')}</div>
        <div class="bg-d">${ic(sel)}<div><b>${X[1]}</b>${TR_BALL_D[sel] || `가방에 ${T.balls[sel] | 0}개`}</div></div>
        <div class="bg-b"><button class="bb cancel" data-x><span>그만두기</span></button><button class="bb go" data-go><span>던지기</span></button></div></div>`);
      p.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; tapSe(); if (b.dataset.k) { sel = b.dataset.k; return draw(); } if (b.hasAttribute('data-x')) { panel(''); return res(null); } if (b.hasAttribute('data-go')) { B.trBagK = sel; panel(''); res(have.findIndex(([k]) => k === sel)); } }; };
    draw(); });
}
async function trBall(block) {
  const T = B.train, have = TR_BALL.filter(([k]) => (T.balls[k] | 0) > 0);
  if (!have.length) { await msg('동료 볼이 하나도 없다!'); return false; }
  const i = await trBag(T); if (i == null) return false;
  const es = B.dbl && !(B.act.e && !B.act.e.fnt) ? 'e2' : 'e', [k, nm, bm, col] = have[i], pk = B.btl.p2.active[es === 'e2' ? 1 : 0], E = B.act[es]; if (!pk || pk.fainted) return false;   /* 더블: 남은 한 마리에게 */
  if (block) {   /* v28.38 경완 '배틀할 때 도둑놈 대사는 볼 던졌을 때 나오게': 본가처럼 트레이너 포켓몬에게 볼을 던지면 트레이너가 쳐내고 그 뒤 대사 (볼은 그대로) */
    idlePanel(); await msg(`${eun(frTr())} ${eul(nm)} 던졌다!`, 0); const fx = $b('.bt-fx'), bl = pbEl(k); bl.style.marginLeft = slx(es) + 'px'; fx.appendChild(bl); se('NAGERU');
    const x0 = 40, y0 = 150, X = 176, Y = 58, c = 2 * 6 - (y0 + Y) / 2; await bl.animate(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return { transform: `translate(${x0 + (X - x0) * t}px,${(1 - t) ** 2 * y0 + 2 * (1 - t) * t * c + t * t * Y}px)` }; }), { duration: 16 * 34, fill: 'forwards' }).finished.catch(() => {}); if (!B) return false;
    se('KON'); bl.classList.remove('spin'); await bl.animate([{ transform: `translate(${X}px,${Y}px)` }, { transform: `translate(${X - 50}px,${Y - 30}px) rotate(-200deg)`, offset: .45 }, { transform: `translate(${X - 110}px,${Y + 60}px) rotate(-420deg)`, opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' }).finished.catch(() => {}); bl.remove(); if (!B) return false;
    await msg('트레이너가 볼을 쳐냈다!'); await msg('안 돼! 남의 포켓몬을 뺏으면\n도둑이야!'); return false; }
  T.balls[k]--; idlePanel();
  const cr = SPECIES[E?.sp]?.cr ?? 45, st = pk.status, sb = st === 'slp' || st === 'frz' ? 2 : st ? 1.5 : 1, M = pk.maxhp, H = Math.max(1, pk.hp);
  const a = bm >= 255 ? 255 : Math.min(255, (3 * M - 2 * H) * cr * bm / (3 * M) * sb * (T.boss ? .5 : 1)), b = a >= 255 ? 1 : (a / 255) ** .25;
  let sh = 0; while (sh < 4 && Math.random() < b) sh++; const ok = sh >= 4;
  await msg(`${eun(frTr())} ${eul(nm)} 던졌다!`, 0);   /* v28.38 경완 '관장은 이렇게 나오지말고 닉네임으로' */
  /* v24.63 경완 '몬스터볼 던져서 잡는 효과 본가 엔진으로': Essentials PokeballThrowCapture 움직임(포물선 16프레임 → 열림·볼 터짐·빨려 들어감 → 닫히며 번쩍 → 4번 튕김·찌그러짐 → 흔들기 3번 → 잡힘 별/풀려남)
     + 플래티넘 볼 그림 + EBS4 Ballburst 그림(gym/img/ball/burst: shine·ray·particle·eff, 볼 색별) */
  const F = 34, fx = $b('.bt-fx'), bl = pbEl(k), X = 176, Y0 = 58, YG = 86, m = monEl(es); bl.style.marginLeft = slx(es) + 'px'; fx.appendChild(bl);
  const at = (y, o = '') => `translate(${X}px,${y}px)${o}`, go = (kf, n, ease = 'linear') => bl.animate(kf, { duration: n * F, easing: ease, fill: 'forwards' }).finished.catch(() => {});
  se('NAGERU'); const x0 = 40, y0 = 150, c = 2 * 6 - (y0 + Y0) / 2;
  await go(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return { transform: `translate(${x0 + (X - x0) * t}px,${(1 - t) ** 2 * y0 + 2 * (1 - t) * t * c + t * t * Y0}px)` }; }), 16);
  /* v24.90 경완 '몬스터볼에 포켓몬 들어갈 때 실루엣으로 바뀌면서 빨려 들어가는 효과와 효과음': 본가(플래티넘 battle_script·battle_display) 순서 —
     볼이 닿으면 SE_DP_BOWA4 + 볼 열림, 포켓몬이 볼 색 실루엣으로 바뀌고(sFadeColors: 몬스터볼 분홍·슈퍼볼 파랑·하이퍼볼 노랑·마스터볼 보라) 작아지며 볼 쪽으로 빨려 들어감 */
  bl.classList.remove('spin'); bl.classList.add('open'); ballBurst(es, k, X, Y0); se('BOWA4'); await wait(2 * F);
  { const tf = TR_BALL_TINT[k] || TR_BALL_TINT.mon, mr = m.getBoundingClientRect(), br = bl.getBoundingClientRect(), sc = mr.width / (m.offsetWidth || 1) || 1;
    m.style.transformOrigin = `${(br.left + br.width / 2 - mr.left) / sc}px ${(br.top + br.height / 2 - mr.top) / sc}px`;
    await m.animate([{ filter: 'none' }, { filter: tf }], { duration: 9 * F, easing: 'ease-out', fill: 'forwards' }).finished.catch(() => {}); if (!B) return false;
    se('SUIKOMU'); await m.animate([{ filter: tf, transform: 'scale(1)', opacity: 1 }, { filter: tf, transform: 'scale(.9,1.1)', opacity: 1, offset: .2 }, { filter: tf, transform: 'scale(0)', opacity: .6 }], { duration: 14 * F, easing: 'cubic-bezier(.6,0,.9,.6)', fill: 'forwards' }).finished.catch(() => {});
    m.style.transition = 'none'; m.style.opacity = '0'; m.classList.add('recall'); m.getAnimations().forEach(a => a.cancel()); m.style.transformOrigin = ''; void m.offsetWidth; m.style.transition = ''; await wait(2 * F); }
  bl.classList.remove('open'); bl.classList.add('f0'); bl.style.filter = 'brightness(1.9) sepia(.5) hue-rotate(-20deg)'; await wait(3 * F); bl.style.filter = ''; await wait(4 * F);
  /* 땅으로 떨어지며 4번 튕김: 높이 1·1/2·1/4·1/8, 프레임 4·4·3·2, 닿을 때 찌그러짐 100±5×(5-i) */
  const DH = YG - Y0, T4 = [4, 4, 3, 2]; await go([{ transform: at(Y0) }, { transform: at(YG) }], 4, 'cubic-bezier(.5,0,1,1)');
  for (let i = 0; i < 4; i++) { const q = 5 * (4 - i) / 100; se(['KON', 'KON', 'KON2', 'KON3'][i]);   /* v24.90 본가 튕김 소리 차례 (ov12 Unk_ov12_0223ABE4: KON·KON·KON2·KON3·KON4) */
    await go([{ transform: at(YG + 2, ` scale(${1 + q},${1 - q})`) }, { transform: at(YG) }], 2);
    if (i < 3) { const h = DH / 2 ** (i + 1); await go([{ transform: at(YG) }, { transform: at(YG - h) }], T4[i + 1], 'cubic-bezier(0,0,.5,1)'); await go([{ transform: at(YG - h) }, { transform: at(YG) }], T4[i + 1], 'cubic-bezier(.5,0,1,1)'); } }
  await wait(16 * F);
  for (let j = 0; j < Math.min(3, sh); j++) { const dx = 2 * (4 - j), r = 5 * (4 - j); setTimeout(() => { if (B) se('BOWA'); }, 5 * F);   /* v24.90 경완 '몬스터볼 흔들리는 효과음 본가 기준': 플래티넘은 흔들기 5번째 칸에서 SE_DP_BOWA (ov12_02236C64) */
    bl.style.transformOrigin = '50% 72%'; await go([{ transform: at(YG) }, { transform: at(YG, ` rotate(${-r}deg)`), offset: .25 }, { transform: at(YG, ` rotate(${r}deg)`), offset: .75 }, { transform: at(YG) }], 8, 'ease-in-out'); bl.style.transformOrigin = '';   /* v28.38 경완 '볼 잡을 때 흔들리는 연출은 제자리에서 기울기 바껴가면서': 좌우로 미끄러지지 않고 바닥을 축으로 기울기만 */
    await wait(16 * F); }
  if (ok) { se('GETTING'); bl.style.filter = 'brightness(.55)'; ballStars(es, k, X, YG);
    $b(SEL('hb', es))?.classList.remove('on'); await wait(700);
    T.caught = { sp: E.sp, lv: pk.level, hp: pk.hp / pk.maxhp, e: B.foe[B.o.e.indexOf(pk)] }; T.caught.shiny = !!(E.shiny || T.caught.e?.shiny);
    await msgTap(`신난다! ${eul(E.nm)} 동료로 맞이했다!`); bl.remove(); await msgTap(`${eun(E.nm)} 이번 도전 동안 함께 싸워 준다!`); return true; }
  bl.classList.replace('f0', 'open'); ballBurst(es, k, X, YG); se('BOWA2'); await wait(3 * F); bl.remove(); m.style.opacity = ''; m.classList.remove('recall'); await wait(300);
  await msg(['아앗! 포켓몬이 볼에서\n나와 버렸다!', '아아! 잡았다고 생각했는데!', '아쉽다! 조금만 더 하면\n잡을 수 있었는데!', '아깝다! 조금만 더 하면\n잡을 수 있었는데!'][sh]); return 'miss';
}
function yesNo(q) {
  return new Promise(res => { const p = panel(`<div class="bp-yn"><p>${q}</p><button class="bb yes" data-a="1"><span>네</span></button><button class="bb no" data-a="0"><span>아니요</span></button></div>`);
    p.onclick = e => { const b = e.target.closest('button[data-a]'); if (!b) return; tapSe(); res(b.dataset.a === '1'); }; });
}

// ---------- 쇼다운 세트 ----------
const toID = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
function psSet(o) {
  const dx = PSim.Dex, sp = dx.species.get(o.fm || D.sp[o.sp]?.id || String(o.sp));
  const iv = o.iv || [20, 20, 20, 20, 20, 20];
  let ab = o.ab; if (o.fm) { const b0 = dx.species.get(D.sp[o.sp]?.id || String(o.sp)), k = Object.keys(b0.abilities || {}).find(k => toID(b0.abilities[k]) === toID(ab)); if (k && sp.abilities) ab = toID(sp.abilities[k] || sp.abilities[0]); }  if (o.fmAb) ab = o.fmAb;   // v16.91 퍼펙트폼 = 50% 지가르데 + 스웜체인지 (반 이하면 퍼펙트로)   // 영물폼은 특성도 그 칸의 영물폼 특성
  return { name: o.nm, species: sp.name, level: o.lv, moves: o.mv, ability: ab, nature: dx.natures.get(o.nat || 'hardy').name, item: o.fmIt ? dx.items.get(o.fmIt).name : o.it && !TP_T[o.it] && (HOLD[o.it] || dx.items.get(o.it).megaStone || dx.items.get(o.it).zMove) ? dx.items.get(o.it).name : '', ...(o.tera ? { teraType: o.tera } : {}), ...(o.tpH ? { tpH: 1 } : {}), ...(o.fTera ? { fTera: o.fTera } : {}), ...(o.gmax ? { gigantamax: true } : {}),   /* v21.89 메가스톤·Z크리스탈·테라 타입·거다이맥스 */
    gender: o.g === 'M' || o.g === 'F' ? o.g : '', shiny: !!o.shiny,
    ivs: { hp: iv[0], atk: iv[1], def: iv[2], spa: iv[3], spd: iv[4], spe: iv[5] }, evs: o.evs || { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } };
}
function myEntry(P) { const m = gm(P); return { pid: P.id, sp: P.sp, nm: nmOf(P), lv: m.lv, mv: m.mv, ab: m.ab, nat: m.nat, it: m.it, iv: P.iv, evs: evSet(m), fr: P.fr || 0, g: P.sex === 'f' ? 'F' : P.sex === 'm' ? 'M' : '', shiny: !!P.shiny, ...(TP_T[m.it] ? { tera: TP_T[m.it], tpH: 1 } : m.tera ? { tera: m.tera } : {}), ...(m.gmax ? { gmax: 1 } : {}), ...(FM_HSP.has(P.sp) ? (f => f ? { fm: f.ps, fmIt: m.it } : {})(fmOfIt(P)) : ((b = BFM[P.sp]?.[P.fm ?? ''] ?? BFM[P.sp]?.['']) => b ? Array.isArray(b) ? { fm: b[0], fmIt: b[1], fmAb: b[2] } : { fm: b } : {})()) }; }
// 상대 포켓몬: 그 레벨에 배우는 기술 중 무작위 4개
function foeEntry(sp, lv, tier = 0) {
  const r = Math.random, ab = D.sp[sp]?.ab || ['noability'], nats = NATS(), g = SPECIES[sp]?.g;
  const sex = /수컷만|♂만/.test(g || '') ? 'M' : /암컷만|♀만/.test(g || '') ? 'F' : Math.random() < .5 ? 'M' : 'F';
  return { sp, nm: SPECIES[sp]?.n || String(sp), lv, mv: tier ? smartMoves(sp, lv, tier, r) : pickMoves(sp, lv, r), ab: Math.random() < HA_RATE && D.sp[sp]?.h ? D.sp[sp].h : abNorm(sp)[Math.floor(r() * Math.min(2, abNorm(sp).length))], nat: pick(nats), iv: Array.from({ length: 6 }, () => Math.floor(rnd(8, 26))), g: sex, shiny: Math.random() < 1 / 4096 };
}

// ---------- AI (난이도: 0 쉬움 1 보통 2 어려움) ----------
// v21.89 상대 기믹 (DBK 트레이너처럼): 메가진화는 바로, 다이맥스·테라스탈은 마지막 남은 포켓몬(에이스)이나 위기 때, Z기술은 그 Z기술로 크게 때릴 수 있을 때
/* v21.89 DBK Improved Item AI 이식: 상대 트레이너가 가방 도구(상처약·회복약·기력의조각·플러스파워 등)를 언제 쓸지 점수로 고름.
   본가 플러그인 [DBK_007] 그대로: 기본 100점, 쓸모없음 60·실패 20, 실력(쉬움 16·보통 48·어려움 100)에 따라 문턱 0.6+0.35√(실력/100) 아래는 버리고, 남은 점수 비율로 뽑기. 도구를 쓰면 그 턴은 기술 대신 도구 */
const IT_AI = { potion: ['상처약', 'hp', 20, 'Potion'], superpotion: ['좋은상처약', 'hp', 60, 'Super Potion'], hyperpotion: ['고급상처약', 'hp', 120, 'Hyper Potion'], maxpotion: ['풀회복약', 'hp', 999, 'Max Potion'],
  fullrestore: ['회복약', 'fr', 999, 'Full Restore'], fullheal: ['만병통치제', 'cure', 0, 'Full Heal'], revive: ['기력의조각', 'rev', 5, 'Revive'], maxrevive: ['기력의덩어리', 'rev', 7, 'Max Revive'],
  xattack: ['플러스파워', 'x', 'atk', 'X Attack'], xdefense: ['디펜드업', 'x', 'def', 'X Defense'], xspatk: ['스페셜업', 'x', 'spa', 'X Sp. Atk'], xspdef: ['스페셜가드', 'x', 'spd', 'X Sp. Def'], xspeed: ['스피드업', 'x', 'spe', 'X Speed'], xaccuracy: ['잘-맞히기', 'x', 'accuracy', 'X Accuracy'] };
const FOE_BAG_ON = [[], ['superpotion'], ['hyperpotion', 'hyperpotion', 'fullheal']], FOE_BAG = [[], [], []];   /* 기본 가방은 경완 확인 뒤 FOE_BAG_ON 으로 */   // 도전자 실력별 기본 가방 (opts.foe.bag 으로 따로 줄 수 있음)
function aiItem(btl) {
  const bag = B?.bag; if (!bag?.length) return null;
  const side = btl.p2, me = side.active[0], foe = btl.p1.active[0], R = side.activeRequest;
  if (!me || me.fainted || !R || R.forceSwitch || R.wait || R.teamPreview) return null;
  if (me.getLockedMove?.() || me.volatiles.mustrecharge || me.volatiles.twoturnmove || me.volatiles.commanding) return null;
  const d = B.diff | 0, sk = d <= 0 ? 16 : d === 1 ? 48 : 100, med = sk >= 32, high = sk >= 48, hpAw = med, dex = btl.dex;
  const FAIL = 20, USELESS = 60, BASE = 100;
  const abil = p => p.ability, mvs = p => p.moveSlots.map(m => dex.moves.get(m.id));
  const eor = p => { let n = 0, h = p.maxhp; if (p.status === 'brn') n += h / 16; if (p.status === 'psn') n += h / 8; if (p.status === 'tox') n += h * ((p.statusState?.stage | 0) + 1) / 16; if (p.volatiles.leechseed) n += h / 8; if (abil(p) === 'magicguard') n = 0; if (abil(p) === 'poisonheal' && /psn|tox/.test(p.status)) n = 0; return n; };
  const pf = eor(me) >= me.hp;
  const nonAct = side.pokemon.filter(p => !p.fainted && !p.isActive).length, ableN = side.pokemon.filter(p => !p.fainted).length;
  const wantsSt = (p, st) => ['guts', 'marvelscale', 'quickfeet'].includes(abil(p)) || (/psn|tox/.test(st) && ['poisonheal', 'toxicboost'].includes(abil(p))) || (st === 'brn' && abil(p) === 'flareboost') || mvs(p).some(m => m.id === 'facade');
  const ITEM_CURES = { slp: 'chestoberry', psn: 'pechaberry', tox: 'pechaberry', par: 'cheriberry', brn: 'rawstberry', frz: 'aspearberry' };
  const stSc = p => { const st = p.status; if (!st) return USELESS; const act = p.isActive; let s = BASE;
    if (st === 'slp' && act && (p.statusState?.time | 0) <= 1) return USELESS;   // 곧 깰 잠은 그냥 둠 (statusCount<=2)
    if (wantsSt(p, st) || p.item === ITEM_CURES[st] || p.item === 'lumberry') return USELESS;
    if (!act) return s + 20;
    s += st === 'slp' || st === 'frz' ? 15 : 10;
    if (hpAw && /psn|tox|brn/.test(st) && p.hp < p.maxhp / 2) s += 10;
    if (eor(p) >= p.hp) s += 8;
    if (med) { if (st === 'tox') s += 8 * (p.statusState?.stage | 0); if (['naturalcure', 'shedskin'].includes(abil(p))) s -= 8; if (abil(p) === 'hydration' && /rain/.test(btl.field.weather)) s -= 20;
      if (st === 'brn' && mvs(p).some(m => m.category === 'Physical')) s += 10; if (st === 'par' && foe && p.getStat('spe') * 2 > foe.getStat('spe')) s += 10;
      if (mvs(p).some(m => ['rest', 'refresh', 'healbell', 'aromatherapy', 'psychoshift'].includes(m.id))) s -= 30; }
    return s; };
  const hpSc = (p, heal) => { if (p.fainted || p.hp >= p.maxhp) return FAIL; let s = BASE; if (heal >= 999) { s -= 5; heal = p.maxhp - 1; }
    if (p.hp > p.maxhp * .55) return USELESS; if (p.isActive && pf) s += 20;
    if (hpAw) { const H = p.maxhp; s += Math.floor(20 * (H - p.hp) / H) + Math.floor(20 * Math.min(heal, H - p.hp) / H) + (p.hp <= H / 2 ? 5 : 0) + (p.hp <= H / 4 ? 5 : 0);
      if (med) { if (ableN === 1) s += 10; const M = mvs(p).map(m => m.id); if (M.some(m => ['eruption', 'waterspout', 'dragonenergy', 'finalgambit'].includes(m))) s += 15; if (M.some(m => ['flail', 'reversal', 'endeavor'].includes(m))) s -= 15;
        const hh = p.hp + heal; if (hh >= H) { if (p.item === 'focussash' || ['sturdy', 'multiscale', 'shadowshield'].includes(abil(p))) s += 8; } else if (p.hp < H / 2 && hh > H / 2 && ['defeatist', 'berserk', 'angershell'].includes(abil(p))) s += 8; } }
    return s; };
  const cureSc = p => { if (!p.status && !(p.isActive && p.volatiles.confusion)) return USELESS; let s = BASE; if (p.status) s += stSc(p) - BASE; if (p.isActive && p.volatiles.confusion) s += 20; return s; };
  const revSc = (p, v) => { if (!p.fainted) return FAIL; let s = BASE + 20 + v * (nonAct === 0 ? 5 : 1);
    if (med && foe) for (const m of mvs(p)) { if (m.category === 'Status') continue; if (!dex.getImmunity(m.type, foe)) { s -= 8; continue; } const e = dex.getEffectiveness(m.type, foe); s += e > 0 ? 7 : e < 0 ? -7 : 0; }
    return s; };
  const xSc = (p, st) => { if (pf) return USELESS; const stg = p.boosts[st] | 0; if (stg >= 6) return FAIL; const M = mvs(p), F = foe ? mvs(foe) : [];
    const worth = st === 'atk' ? M.some(m => m.category === 'Physical') : st === 'spa' ? M.some(m => m.category === 'Special') : st === 'def' ? F.some(m => m.category === 'Physical') : st === 'spd' ? F.some(m => m.category === 'Special') : st === 'spe' ? foe && p.getStat('spe') <= foe.getStat('spe') * 1.5 && !btl.field.pseudoWeather.trickroom : M.some(m => m.accuracy !== true && m.accuracy < 100);
    if (!worth) return USELESS; if (foe && abil(foe) === 'unaware') return USELESS;
    let s = BASE, inc = Math.min(abil(p) === 'simple' ? 4 : 2, 6 - stg); if (abil(p) === 'contrary') return USELESS;
    if (hpAw) s += inc * ((100 * p.hp / p.maxhp) - 50) / 8;
    if (F.some(m => ['haze', 'clearsmog', 'topsyturvy', 'psychup', 'spectralthief', 'punishment'].includes(m.id))) s -= 20;
    if (M.some(m => m.category === 'Status' && m.boosts && m.boosts[st] > 0 && m.target === 'self')) s -= 30;
    s += stg >= 2 ? -10 * (stg - 1) : 10 * inc / 2;
    return Math.round(s); };
  const cnt = id => bag.filter(x => x === id).length, last = B.lastIt; B.lastIt = null;
  const gen = (s, id, pi) => { const n = cnt(id) - 1; s += n > 0 ? 5 * n : -8;
    if (last) { s -= high ? 60 : med ? 50 : 40; const k0 = IT_AI[last[0]]?.[1], k1 = IT_AI[id][1]; if (pi === last[1] && ableN > 1 && (k0 === k1 || /hp|fr/.test(k0) && /hp|fr/.test(k1))) s -= 20; }
    return s; };
  const C = [];
  for (const id of new Set(bag)) { const T = IT_AI[id]; if (!T) continue; const [, k, v] = T;
    if (k === 'x') { C.push([gen(xSc(me, v), id, me.position), id, side.pokemon.indexOf(me)]); continue; }
    if (k === 'hp' && pf) continue;
    side.pokemon.forEach((p, pi) => { let s;
      if (k === 'hp') s = hpSc(p, v); else if (k === 'rev') s = revSc(p, v); else if (k === 'cure') s = cureSc(p);
      else { const h = hpSc(p, 999), c = cureSc(p); s = c > USELESS ? (h > USELESS ? c + h - BASE + 10 : USELESS) : h > USELESS ? h - (bag.some(x => IT_AI[x]?.[1] === 'hp') ? 10 : 0) : Math.round((h + c) / 2); }
      if (k !== 'rev' && p.fainted) return; if (s <= FAIL) return; C.push([gen(s, id, pi), id, pi]); }); }
  if (!C.length || !C.some(c => c[0] > FAIL)) return null;
  const mx = Math.max(...C.map(c => c[0])), thr = .6 + .35 * Math.sqrt(Math.min(sk, 100) / 100);
  if (high && (mx <= USELESS || (mx < BASE * thr && Math.random() < .8))) return null;
  const cut = Math.floor(mx * thr), W = C.map(c => Math.max(c[0] - cut, 0)), tot = W.reduce((a, b) => a + b, 0); if (!tot) return null;
  let r = Math.random() * tot; for (let i = 0; i < C.length; i++) { r -= W[i]; if (r < 0) { B.lastIt = [C[i][1], C[i][2]]; return C[i]; } }
  return null;
}
// 고른 도구를 바로 씀 (턴 맨 앞, 기술보다 먼저): 로그 |-dxitem| 뒤에 회복·치료·능력 오름 줄
function foeUseItem(btl, ch) {
  const [, id, pi] = ch, T = IT_AI[id], side = btl.p2, p = side.pokemon[pi], [, k, v, en] = T, H = p.maxhp; B.bag.splice(B.bag.indexOf(id), 1);
  btl.add('-dxitem', side.active[0], id, p.isActive ? '' : 'p2: ' + p.name);
  const cure = () => { if (p.status) p.cureStatus(); if (p.isActive && p.volatiles.confusion) p.removeVolatile('confusion'); };
  if (k === 'hp' || k === 'fr') { const h = p.heal(v >= 999 ? H : v); if (h && p.isActive) btl.add('-heal', p, p.getHealth, '[from] item: ' + en); if (k === 'fr') cure(); }
  else if (k === 'cure') cure();
  else if (k === 'rev') { p.fainted = false; p.faintQueued = false; p.subFainted = false; p.status = ''; p.hp = 1; p.sethp(v >= 7 ? H : Math.floor(H / 2)); btl.add('-dxrevive', 'p2: ' + p.name); }
  else if (k === 'x') { const n = p.boostBy({ [v]: 2 }); btl.add('-boost', p, v, n); }
}
/* v28.63 전설 도전자 에이스 테라 타입: 자기 타입·공격 기술 타입 중에서 (센 자속 기술 + 관장 라인업 기술을 덜 아프게 받는 쪽). lx = 전설 단계, 2 미만이면 절반은 그냥 첫 타입 */
function teraPick(btl, p, lx = 0) { try { const dx = btl.dex, o0 = p.species.types, atk = q => q.moveSlots.map(x => dx.moves.get(x.id)).filter(m => m.category !== 'Status' && m.basePower > 0), mv = atk(p);
  if (lx < 2 && Math.random() < .5) return o0[0]; const C = [...new Set([...o0, ...mv.map(m => m.type)])].filter(t => dx.types.get(t)?.exists && t !== 'Stellar'), FM = btl.p1.pokemon.flatMap(atk);
  const df = ty => FM.length ? FM.reduce((a, m) => a + (dx.getImmunity(m.type, ty) ? 2 ** dx.getEffectiveness(m.type, ty) : 0), 0) / FM.length : 1, d0 = df(o0);
  const of = T => Math.max(1, ...mv.map(m => m.basePower * (o0.includes(m.type) && T === m.type ? 2 : o0.includes(m.type) || T === m.type ? 1.5 : 1))), f0 = of('');
  return C.map(T => ({ T, v: of(T) / f0 + (d0 - df([T])) * .8 })).sort((a, b) => b.v - a.v)[0]?.T || o0[0]; } catch (e) { return p.species.types[0]; } }
function aiGmk(btl, c, k = 0, tk = null) { if (B?.gkOne && B.gkOneE) return c; const r = aiGmk0(btl, c, k, tk); if (B?.gkOne && r !== c) B.gkOneE = 1; return r; }
function aiGmk0(btl, c, k = 0, tk = null) {   /* v26.43 경완 '더블 배틀에서 왜 메가진화 안함': k = 자리(더블), tk = 이번 턴에 이미 쓴 기믹 */
  const G = B?.gmkE || B?.gmk, side = btl.p2, R = side.activeRequest?.active?.[k], me = side.active[k], mt = /^move (\d+)( -?\d+)?$/.exec(c || ''), tn = mt?.[2] ? +mt[2] : 0, foe = (tn > 0 && btl.p1.active[tn - 1] && !btl.p1.active[tn - 1].fainted ? btl.p1.active[tn - 1] : btl.p1.active.find(q => q && !q.fainted));
  if (!mt || !G || !R || !me) return c;
  const i = +mt[1] - 1, m = R.moves?.[i]; if (m) B.gmBase[k ? 'e2' : 'e'] = m.id;
  const ok = q => !tk || !tk.includes(q), put = q => { if (tk) tk.push(q); return c + ' ' + q; };
  const left = side.pokemon.filter(p => !p.fainted).length, ace = left === 1 || side.pokemon.indexOf(me) === side.pokemon.length - 1 || me.position === 0 && side.pokemon[side.pokemon.length - 1] === me, hpR = me.hp / me.maxhp;
  if (G.mega && ok('mega') && (R.canMegaEvo || R.canMegaEvoX || R.canMegaEvoY)) { if (tk) tk.push('mega'); return c + (R.canMegaEvoX ? ' megax' : R.canMegaEvoY ? ' megay' : ' mega'); }
  /* v28.63 경완 '응 다듬어주고 또 ai가 멍청한 부분이 어디 있는지 검토해줘봐': 보통·어려움·전설은 기믹을 따져서 씀 — Z기술은 그냥 기술로 쓰러뜨릴 수 있으면 아끼고 가장 센 Z기술로, 다이맥스는 맞붙을 만할 때, 테라스탈은 받는 피해가 크게 줄거나 이번에 쓰러뜨릴 수 있게 될 때 */
  const smart = (B.diff | 0) >= 1 || !!B.top, stA = (p, q) => { const b = p.boosts?.[q] || 0; let v = (p.storedStats?.[q] || 100) * (b >= 0 ? (2 + b) / 2 : 2 / (2 - b)); if (q === 'spe' && p.status === 'par') v /= 2; if (q === 'atk' && p.status === 'brn') v /= 2; return v; };
  const dm = (a, d, id) => { try { return aiDmg(btl, a, d, PSim.Dex.moves.get(id), stA, true); } catch (e) { return 0; } }, bestOf = (a, d) => !a || !d ? 0 : Math.max(0, ...(a.moveSlots || []).filter(x => x.pp > 0).map(x => dm(a, d, x.id)));
  if (smart && G.z && ok('zmove') && R.canZMove && foe && !G.meOnly) { const cur = m && PSim.Dex.moves.get(m.id).category !== 'Status' ? dm(me, foe, m.id) : 0;
    if (cur < foe.hp) { let bj = -1, bv = 0; R.canZMove.forEach((z, j) => { if (!z || !R.moves?.[j] || R.moves[j].disabled || (B.dbl && j !== i)) return; const dv = PSim.Dex.moves.get(R.moves[j].id); if (dv.category === 'Status') return; const v = dm(me, foe, dv.id) / Math.max(1, dv.basePower || 60) * (dv.zMove?.basePower || 100); if (v > bv) { bv = v; bj = j; } });
      if (bj >= 0 && (bv >= foe.hp || foe.hp / foe.maxhp > .35 && bv > cur * 1.3)) { B.gmBase[k ? 'e2' : 'e'] = R.moves[bj].id; if (tk) tk.push('zmove'); return `move ${bj + 1}${mt[2] || ''} zmove`; } } }
  else {
  if (G.z && ok('zmove') && R.canZMove?.[i] && PSim.Dex.moves.get(m.id).category !== 'Status' && foe && foe.hp / foe.maxhp > .35 && (B.diff || Math.random() < .5)) return put('zmove');
  /* v24.51 도전자 Z기술: 고른 기술이 Z가 안 되면, Z크리스탈로 바뀌는 공격 기술 중 상대에게 안 막히는(무효·반감 아님) 것으로 바꿔서 Z기술 */
  if (G.z && !G.meOnly && !B.dbl && R.canZMove && foe && foe.hp / foe.maxhp > .35 && (B.diff || Math.random() < .5)) { const ft = foe.getTypes?.() || foe.types || [];
    const j = R.canZMove.findIndex((z, k) => { if (!z || !R.moves?.[k] || R.moves[k].disabled) return false; const dm = PSim.Dex.moves.get(R.moves[k].id); return dm.category !== 'Status' && PSim.Dex.getImmunity(dm.type, ft) && PSim.Dex.getEffectiveness(dm.type, ft) >= 0; });
    if (j >= 0) { B.gmBase.e = R.moves[j].id; return `move ${j + 1} zmove`; } }
  }
  if (G.dmax && ok('dynamax') && !G.meOnly && R.canDynamax && (left === 1 || ace && hpR > .5) && (!smart || left === 1 || bestOf(me, foe) / Math.max(1, foe?.hp || 1) >= .3)) return put('dynamax');   /* v28.63 똑똑하면 에이스는 상대에게 제법 들어갈 때만 (마지막 포켓몬은 늘) */
  if (G.tera && ok('terastallize') && !G.meOnly && R.canTerastallize) { if (!smart || !foe) { if (left === 1 || ace || (B.diff >= 2 && hpR < .5)) return put('terastallize'); }   /* meOnly = 테라스탈 튜토리얼 연습 배틀: 상대는 안 씀 */
    else { const T = me.teraType, t0 = me.terastallized, iO = bestOf(foe, me), oO = m ? dm(me, foe, m.id) : 0; let iN = iO, oN = oO; try { me.terastallized = T; iN = bestOf(foe, me); oN = m ? dm(me, foe, m.id) : 0; } finally { me.terastallized = t0; }
      if (left === 1 || oN >= foe.hp && oO < foe.hp || iO >= me.hp * .4 && iN <= iO * .5 || ace && iN <= iO && oN > oO * 1.2) return put('terastallize'); } }
  return c;
}
/* v27.68 경완이 보여 준 동혁 말 'Ai 멍청해서 … 아이언롤러 … 자꾸 쓰고 실패함' → v27.69 경완 '또 이런 ai 찐빠 없는지 검토 좀 해줘봐': 지금 쓰면 실패하거나 헛도는 기술은 상대 AI 가 안 고름 (싱글 aiChoice·더블 aiD 공통, 쉬움·보통의 무작위 고르기에서도 뺌).
   공격 = 조건부 실패(아이언롤러·속이기·꿈먹기·미래예지 겹침·마지막수단…), 특성·도구로 안 맞음(부유·풍선·축전·저수·타오르는불꽃·초식·불가사의부적·방음·방탄…), 사이코필드·여왕의위엄에 선공기, 큰비·큰가뭄.
   변화 = 이미 걸린 상태이상·타입·특성으로 안 걸림, 풀 타입에 가루, 대타출동·신비의부적·미스트필드, 이미 깔린 압정·벽·날씨·필드, 꽉 찬 능력치·체력에 올리기·회복, 연속 방어, 교체할 포켓몬 없는 날려버리기, 튀어오르기 등.
   도전자 기술 고르기(MV_BAD)에서도 아이언롤러·버닝아웃·더블쇼크는 뺌 */
/* v27.72 경완 '포켓로그 규칙 다 참고한거야?' → '다시 대조해줘' → '교체 안 줄여도 될 것 같고 나머지 2개랑 특성은 드러난 뒤에만': 포켓로그(src/field/pokemon.ts getNextMove, src/data/moves/move.ts 효과별 benefit score, docs/enemy-ai.md) 규칙을 따옴 (코드는 안 가져옴).
   ① aiAb: 상대 AI 는 내 포켓몬 특성을 배틀에서 한 번 드러난 뒤에만 안다 (포켓로그 waveData.abilityRevealed). 쇼다운 기록의 -ability·[from] ability 줄을 aiSee 가 읽어 pk.aiRev 표시. 자기 편 특성은 늘 앎
   ② aiSec: 공격 기술 부가 효과 점수 (1·2단계) — 풀죽음·상태이상·혼란은 확률만큼, 상대 능력치 내리기·내 능력치 올리기, 급소, 흡수 회복(체력 낮을 때), 도구 떨구기, 교체기(체력 낮을 때) 가산 / 반동·쉬는 턴 감점. 포켓로그 점수 1점 = 우리 점수 .025 (포켓로그 보통 공격 20점 ≒ 상대 체력 절반 깎는 기술 .5)
   ③ aiStat: 변화 기술 효과별 점수 (1·2단계) — 예전엔 능력치 올리기·상태이상·회복·스텔스록·씨뿌리기·대타출동만 점수가 있고 나머지는 .05 라 사실상 안 썼다 */
const aiAb = (btl, p) => !p || p.volatiles?.gastroacid ? '' : p.side === btl.p2 || p.aiRev ? p.ability || '' : '';
function aiSee(btl) { try { const L = btl.log; for (let i = btl.aiLi | 0; i < L.length; i++) { const s = L[i]; let n = ''; if (s.startsWith('|-ability|')) n = s.split('|')[3] || ''; else { const k = s.indexOf('ability: '); if (k < 0) continue; n = s.slice(k + 9).split('|')[0]; }
    const id = PSim.toID(n); if (!id) continue; for (const p of btl.p1.pokemon) if (p.ability === id || p.baseAbility === id) p.aiRev = 1; } btl.aiLi = L.length; } catch (e) {} }
function aiSec(btl, a, d, m, o) { try { let v = 0; const P = .025, hr = a.hp / Math.max(1, a.maxhp), T = p => p.terastallized ? [p.terastallized] : p.types || p.species?.types || [], da = aiAb(btl, d);
  const secs = m.secondaries || (m.secondary ? [m.secondary] : []), block = da === 'shielddust' || d.item === 'covertcloak';
  for (const s of secs) { const ch = (s.chance || 100) / 100;
    if (!block) { if (s.volatileStatus === 'flinch' && o.fast && da !== 'innerfocus') v += 5 * ch * P; if (s.volatileStatus === 'confusion' && !d.volatiles?.confusion) v += 5 * ch * P;
      if (s.status && !d.status && !aiNoGo(btl, a, d, { id: '', category: 'Status', target: 'normal', status: s.status, flags: {}, type: m.type })) v += 10 * ch * P;
      if (s.boosts) for (const [k, x] of Object.entries(s.boosts)) if (x < 0 && (d.boosts?.[k] | 0) > -6) v += (4 * -x - 2) * Math.max(.5, ch) * P; }
    if (s.self?.boosts) for (const [k, x] of Object.entries(s.self.boosts)) if (x > 0 && (a.boosts?.[k] | 0) < 6) v += (4 * x - 2) * Math.max(.5, ch) * P; }
  if (m.willCrit) v += 5 * P; else if ((m.critRatio | 0) > 1) v += 3 * P;
  if (m.recoil) v -= Math.floor((m.basePower || 0) / 20) * P * Math.min(1, m.recoil[0] / m.recoil[1] * 3);
  if (m.drain) v += Math.max(0, 1 - hr - .33) * (m.basePower || 0) / 4 * P;
  if (m.self?.volatileStatus === 'mustrecharge' || m.flags?.recharge) v -= 16 * P;
  if ((m.id === 'knockoff' || m.id === 'thief' || m.id === 'covet' || m.id === 'incinerate') && d.item && da !== 'stickyhold') v += 5 * P;
  if (m.selfSwitch && a.side.pokemon.filter(p => !p.fainted).length > a.side.active.length) v += (1 - hr) * 12 * P;
  return v; } catch (e) { return 0; } }
/* 값을 돌려주면 그 점수, null 이면 부른 쪽의 예전 계산(능력치 올리기·상태이상·회복·스텔스록·씨뿌리기·대타출동·방어)을 그대로 */
function aiStat(btl, a, d, m, o) { try { const id = m.id, P = .025, hr = a.hp / Math.max(1, a.maxhp), F = btl.field, mvs = p => (p?.moveSlots || []).map(s => btl.dex.moves.get(s.id)), has = (p, c) => mvs(p).some(x => x.category === c);
  const foeUp = d ? Object.values(d.boosts || {}).reduce((s, x) => s + Math.max(0, x), 0) : 0, fl = d ? d.side.pokemon.filter(p => !p.fainted).length : 0, self = m.target === 'self';
  if (id === 'sleeptalk') return a.status === 'slp' ? 1.5 : 0;
  if (id === 'rest') return hr < .4 && !o.inDanger ? .6 : hr < .6 ? .15 : 0;
  if (id === 'wish') return hr < .6 ? .3 : .05; if (id === 'painsplit') return d && d.hp > a.hp * 1.5 ? .35 : .05;
  if (id === 'bellydrum') return hr > .8 && o.foeHit < .4 ? .5 : 0;
  if (id === 'haze' || id === 'whirlwind' || id === 'roar') return foeUp >= 2 ? .5 : id === 'haze' ? 0 : .04;
  if (id === 'defog') return Object.keys(a.side.sideConditions || {}).some(k => ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb'].includes(k)) ? .3 : 0;
  if (id === 'healbell' || id === 'aromatherapy' || id === 'refresh') return a.status ? 10 * P : .08; if (id === 'psychoshift') return a.status && d && !d.status ? 10 * P : 0;
  if (id === 'batonpass') return (1 - hr) * 10 * P + Math.min(10, Object.values(a.boosts || {}).reduce((s, x) => s + Math.max(0, x), 0)) * .03; if (id === 'teleport' || id === 'partingshot' || id === 'shedtail') return (1 - hr) * 20 * P + (id === 'partingshot' ? .08 : 0);
  if (id === 'destinybond') return hr < .25 && o.fast ? .45 : 0; if (id === 'perishsong') return hr < .4 ? .2 : .03;
  if (id === 'trickroom') return F.pseudoWeather?.trickroom ? (o.fast ? .25 : 0) : (o.fast ? 0 : .3); if (id === 'tailwind') return o.fast ? .08 : 6 * P;
  if (id === 'taunt') return d && mvs(d).filter(x => x.category === 'Status').length >= 2 ? 6 * P : .04;
  if (id === 'encore') return d && d.lastMove && btl.dex.moves.get(d.lastMove.id).category === 'Status' ? .35 : 2 * P; if (id === 'disable' || id === 'torment') return 5 * P * .6;
  if (id === 'spikes' || id === 'toxicspikes' || id === 'stickyweb') return fl > 2 ? (id === 'spikes' ? .4 : .35) : 0;
  if (id === 'reflect' || id === 'lightscreen' || id === 'auroraveil') return hr > .5 && d && (id === 'auroraveil' || has(d, id === 'reflect' ? 'Physical' : 'Special')) ? 8 * P : .04;
  if (m.weather || m.terrain) return hr > .4 ? 6 * P : .04;
  if (id === 'safeguard' || id === 'mist' || id === 'luckychant') return 2 * P;
  if (id === 'curse' && (a.terastallized ? a.terastallized === 'Ghost' : (a.types || []).includes('Ghost'))) return hr > .6 ? 3 * P : 0;
  if (id === 'curse') return null;
  if (self && m.volatileStatus) return ({ aquaring: 3, ingrain: 3, focusenergy: 5, laserfocus: 5, magiccoat: 3, charge: 3, endure: o.inDanger ? 4 : 1, magnetrise: 2 }[m.volatileStatus] ?? 2) * P;
  if (!self && m.volatileStatus && d) { const pt = { confusion: 5, attract: 5, yawn: 5, healblock: 5, nightmare: 5, leechseed: null, curse: 3, partiallytrapped: 3, embargo: 2, telekinesis: 1, foresight: 0, miracleeye: 0, taunt: null, encore: null, disable: null, torment: null }[m.volatileStatus]; if (pt === null) return null; return (pt ?? 2) * P; }
  if (id === 'meanlook' || id === 'block' || id === 'spiderweb') return fl > 1 ? 3 * P : 0;
  if (!self && m.boosts && d) { let pts = 0; for (const [k, x] of Object.entries(m.boosts)) { if (x >= 0) continue; const lv = Math.max((d.boosts?.[k] | 0) + x, -6) - (d.boosts?.[k] | 0); if (!lv) continue;
      const no = k === 'atk' ? !has(d, 'Physical') : k === 'spa' ? !has(d, 'Special') : k === 'def' ? !has(a, 'Physical') : k === 'spd' ? !has(a, 'Special') : k === 'spe' ? o.fast : false; if (!no) pts += 4 * -lv - 2; } return pts > 0 ? pts * P : 0; }
  if (self && m.boosts) { const up = Object.entries(m.boosts).filter(([, x]) => x > 0); if (up.length && up.every(([k]) => k === 'atk' ? !has(a, 'Physical') : k === 'spa' ? !has(a, 'Special') : false)) return 0; }   /* 쓸 공격이 없는 능력치만 올리는 기술 */
  return null; } catch (e) { return null; } }
const AI_ABI = { Electric: ['voltabsorb', 'lightningrod', 'motordrive'], Water: ['waterabsorb', 'stormdrain', 'dryskin'], Fire: ['flashfire', 'wellbakedbody'], Grass: ['sapsipper'], Ground: ['eartheater'] };
const AI_STA = { slp: ['insomnia', 'vitalspirit', 'sweetveil'], par: ['limber'], brn: ['waterveil', 'waterbubble', 'thermalexchange'], psn: ['immunity', 'pastelveil'], tox: ['immunity', 'pastelveil'], frz: ['magmaarmor'] };
const AI_STT = { brn: ['Fire'], par: ['Electric'], psn: ['Poison', 'Steel'], tox: ['Poison', 'Steel'], frz: ['Ice'] };
const AI_HEAL = new Set('recover roost softboiled slackoff milkdrink synthesis moonlight morningsun shoreup healorder wish lifedew junglehealing lunarblessing rest swallow'.split(' '));
const AI_NEVER = new Set('splash celebrate holdhands happyhour'.split(' ')), AI_KO = new Set('memento healingwish lunardance finalgambit'.split(' '));
function aiNoGo(btl, a, d, m) { try { if (!a || !m) return false;
  const T = p => p.terastallized ? [p.terastallized] : p.types || p.species?.types || [], ab = p => aiAb(btl, p), mold = ['moldbreaker', 'teravolt', 'turboblaze'].includes(ab(a)), dab = mold ? '' : ab(d);
  const F = btl.field, wx = F.weather || '', tr = F.terrain || '', id = m.id, st = m.category === 'Status', toFoe = !['self', 'allySide', 'allies', 'adjacentAlly', 'adjacentAllyOrSelf', 'all', 'foeSide', 'allyTeam'].includes(m.target);
  const gnd = p => !!p && (p.item === 'ironball' || !!p.volatiles?.ingrain || !!p.volatiles?.smackdown || !!F.pseudoWeather?.gravity || !(T(p).includes('Flying') || ab(p) === 'levitate' && !mold || p.item === 'airballoon' || p.volatiles?.magnetrise || p.volatiles?.telekinesis));
  const left = s => s.pokemon.filter(p => !p.fainted).length, hpR = a.hp / Math.max(1, a.maxhp);
  if (AI_NEVER.has(id)) return true;
  if (AI_KO.has(id) || m.selfdestruct === 'always' || id === 'mindblown' && a.hp <= a.maxhp / 2) { if (hpR > .35) return true; if (['explosion', 'selfdestruct', 'mistyexplosion', 'mindblown'].includes(id) && [...btl.p1.active, ...btl.p2.active].some(p => p && !p.fainted && ab(p) === 'damp')) return true; }
  switch (id) {
    case 'steelroller': return !tr;
    case 'fakeout': case 'firstimpression': return !!a.isActive && a.activeMoveActions > 0;
    case 'burnup': return !T(a).includes('Fire');
    case 'doubleshock': return !T(a).includes('Electric');
    case 'poltergeist': return !d?.item;
    case 'dreameater': return !!d && d.status !== 'slp' && dab !== 'comatose';
    case 'snore': case 'sleeptalk': return a.status !== 'slp';
    case 'belch': return !a.ateBerry;
    case 'futuresight': case 'doomdesire': return !!d && !!d.side.slotConditions?.[d.position]?.futuremove;
    case 'lastresort': return a.moveSlots.length < 2 || a.moveSlots.some(s => s.id !== 'lastresort' && !s.used);
    case 'synchronoise': return !!d && !T(a).some(t => T(d).includes(t));
    case 'spitup': case 'swallow': if (!a.volatiles?.stockpile) return true; break;
    case 'stockpile': return (a.volatiles?.stockpile?.layers | 0) >= 3;
    case 'aurawheel': return a.species?.baseSpecies !== 'Morpeko';
    case 'hyperspacefury': return a.species?.name !== 'Hoopa-Unbound';
    case 'shelltrap': case 'upperhand': return true;
    case 'focuspunch': return !a.volatiles?.substitute;
    case 'skydrop': return !!d && (d.weighthg || 0) >= 2000;
    case 'bellydrum': return a.hp <= a.maxhp / 2 || (a.boosts?.atk | 0) >= 6;
    case 'substitute': return !!a.volatiles?.substitute || a.hp <= a.maxhp / 4;
    case 'encore': case 'disable': case 'spite': case 'mimic': case 'sketch': return !!d && !d.lastMove;
    case 'whirlwind': case 'roar': return !!d && left(d.side) <= d.side.active.length;
    case 'batonpass': case 'teleport': case 'partingshot': case 'shedtail': return left(a.side) <= a.side.active.length;
    case 'auroraveil': if (!['snow', 'hail', 'snowscape'].includes(wx)) return true; break;
    case 'rest': if (a.status === 'slp' || ['insomnia', 'vitalspirit'].includes(ab(a)) || tr === 'electricterrain' && gnd(a) || tr === 'mistyterrain' && gnd(a)) return true; break;
    case 'trick': case 'switcheroo': return !!d && dab === 'stickyhold';
    case 'painsplit': return !!d && d.hp <= a.hp;
    case 'healbell': case 'aromatherapy': case 'refresh': return !a.side.pokemon.some(p => !p.fainted && p.status);
    case 'psychup': return !!d && !Object.values(d.boosts || {}).some(x => x > 0);
    case 'haze': case 'clearsmog': if (st) return !d || !Object.values(d.boosts || {}).some(x => x > 0); break;
    case 'defog': case 'rapidspin': if (st) return !Object.keys(a.side.sideConditions || {}).some(k => ['stealthrock', 'spikes', 'toxicspikes', 'stickyweb'].includes(k)) && !(d && Object.keys(d.side.sideConditions || {}).some(k => ['reflect', 'lightscreen', 'auroraveil'].includes(k))); break;
  }
  if (!st) { if (!d) return false;
    if (wx === 'primordialsea' && m.type === 'Fire' || wx === 'desolateland' && m.type === 'Water') return true;
    if (m.priority > 0 && a.side !== d.side && (tr === 'psychicterrain' && gnd(d) || ['dazzling', 'queenlymajesty', 'armortail'].includes(dab) || d.side.active.some(p => p && !p.fainted && !mold && ['dazzling', 'queenlymajesty', 'armortail'].includes(ab(p))))) return true;
    if (m.type === 'Ground' && id !== 'thousandarrows' && !gnd(d)) return true;
    if ((AI_ABI[m.type] || []).includes(dab)) return true;
    if (m.flags?.sound && dab === 'soundproof' || m.flags?.bullet && dab === 'bulletproof' || m.flags?.wind && dab === 'windrider' || m.flags?.powder && (dab === 'overcoat' || d.item === 'safetygoggles' || T(d).includes('Grass'))) return true;
    if (dab === 'wonderguard' && m.type && m.type !== '???' && id !== 'struggle' && btl.dex.getEffectiveness(m.type, d) <= 0) return true;
    return false; }
  /* ── 변화 기술 ── */
  if (a.volatiles?.taunt) return true;
  if (m.stallingMove) return !!a.volatiles?.stall;
  if (m.heal || AI_HEAL.has(id)) { if (a.hp >= a.maxhp && !['lifedew', 'junglehealing', 'lunarblessing'].includes(id)) return true; if (a.volatiles?.healblock) return true; }
  if (m.target === 'self' || m.target === 'allySide' || m.target === 'allies' || m.target === 'adjacentAllyOrSelf') {
    const up = m.boosts ? Object.entries(m.boosts).filter(([, x]) => x > 0) : []; if (up.length && !m.volatileStatus && !m.sideCondition && up.every(([k]) => (a.boosts?.[k] | 0) >= 6)) return true;
    if (m.volatileStatus && a.volatiles?.[m.volatileStatus] && !['stockpile', 'protect'].includes(m.volatileStatus)) return true;
    if (m.sideCondition && a.side.sideConditions?.[m.sideCondition]) return true; }
  if (m.target === 'foeSide' && m.sideCondition && d) { const c = d.side.sideConditions?.[m.sideCondition]; if (c && (c.layers || 1) >= ({ spikes: 3, toxicspikes: 2 }[m.sideCondition] || 1)) return true; }
  if (m.weather && wx === PSim.toID(m.weather)) return true; if (m.weather && ['primordialsea', 'desolateland', 'deltastream'].includes(wx)) return true;
  if (m.terrain && tr === PSim.toID(m.terrain)) return true;
  if (toFoe && d && a.side !== d.side) {
    if (dab === 'goodasgold' || dab === 'magicbounce' && m.flags?.reflectable) return true;
    if (d.volatiles?.substitute && !m.flags?.bypasssub && !(m.flags?.sound) && ab(a) !== 'infiltrator') return true;
    if (m.flags?.powder && (dab === 'overcoat' || d.item === 'safetygoggles' || T(d).includes('Grass'))) return true;
    if (id === 'thunderwave' && !btl.dex.getImmunity('Electric', d) || id === 'thunderwave' && T(d).includes('Ground')) return true;
    const sts = m.status || (id === 'yawn' ? 'slp' : '');
    if (sts) { if (d.status || dab === 'comatose' || dab === 'purifyingsalt' || dab === 'leafguard' && ['sunnyday', 'desolateland'].includes(wx)) return true;
      if ((AI_STA[sts] || []).includes(dab)) return true; if ((AI_STT[sts] || []).some(t => T(d).includes(t)) && !(ab(a) === 'corrosion' && (sts === 'psn' || sts === 'tox'))) return true;
      if (d.side.sideConditions?.safeguard && ab(a) !== 'infiltrator') return true; if (tr === 'mistyterrain' && gnd(d)) return true; if (sts === 'slp' && tr === 'electricterrain' && gnd(d)) return true;
      if (id === 'yawn' && d.volatiles?.yawn) return true; }
    if (m.volatileStatus && d.volatiles?.[m.volatileStatus]) return true;
    if (m.volatileStatus === 'confusion' && (dab === 'owntempo' || tr === 'mistyterrain' && gnd(d) || d.side.sideConditions?.safeguard)) return true;
    if (m.volatileStatus === 'leechseed' && T(d).includes('Grass')) return true;
    if (m.volatileStatus === 'attract' && (dab === 'oblivious' || !a.gender || !d.gender || a.gender === 'N' || d.gender === 'N' || a.gender === d.gender)) return true;
    if (m.volatileStatus === 'taunt' && dab === 'oblivious') return true;
    const dn = m.boosts ? Object.entries(m.boosts).filter(([, x]) => x < 0) : []; if (dn.length && (dn.every(([k]) => (d.boosts?.[k] | 0) <= -6) || ['clearbody', 'whitesmoke', 'fullmetalbody'].includes(dab) || d.side.sideConditions?.mist)) return true; }
  } catch (e) {} return false; }
/* 위력이 그때그때 달라 AI 가 너무 높게 보던 기술: 분화·해수스파우팅·드래곤에너지 = 남은 체력 비율, 두 턴 모으는 기술 = 절반 (쾌청의 솔라빔·파워풀허브는 그대로) */
function aiPw(btl, a, m) { try { if (['eruption', 'waterspout', 'dragonenergy'].includes(m.id)) return Math.max(.01, a.hp / Math.max(1, a.maxhp));
  if (m.flags?.charge) { const wx = btl.field.weather || ''; if (a.item === 'powerherb' || ['solarbeam', 'solarblade'].includes(m.id) && ['sunnyday', 'desolateland'].includes(wx) || m.id === 'electroshot' && ['raindance', 'primordialsea'].includes(wx)) return 1; return .5; } } catch (e) {} return 1; }
/* v27.71 경완 '또 이런 ai 찐빠 없는지 검토 좀 해줘봐' → '어차피 배포하면 1,2단계로 조절할거 아냐?': 상대 AI 어림 피해식을 한곳으로 (싱글 aiChoice·더블 aiD). smart = AI 1·2단계만 (쉬움은 예전 식 그대로).
   예전엔 위력 0 으로 적힌 기술(풀묶기·자이로볼·헤비봄버·바둥바둥·분노의앞니…)을 0점으로 봐서 들고도 안 썼고, 연속기는 한 타만, 바디프레스·속임수·사이코쇼크는 엉뚱한 능력치로, 웨더볼·심판의뭉치는 노말로 셈했다.
   smart 면 그 값들과 날씨·벽·특성(두꺼운지방·멀티스케일·천하장사…)·도구(구애·생명의구슬·돌격조끼) 배수까지 어림한다 */
function aiDmg(btl, a, d, m, st, smart) {
  if (!a || !d || d.fainted || m.category === 'Status' || aiNoGo(btl, a, d, m)) return 0;
  const T = p => p.terastallized ? [p.terastallized] : p.types || p.species?.types || [], acc = (m.accuracy === true ? 100 : m.accuracy) / 100;
  if (!smart) { if (!btl.dex.getImmunity(m.type, d)) return 0; if (m.damage === 'level') return a.level; if (typeof m.damage === 'number') return m.damage;
    const bp = m.basePower || 0; if (!bp) return 0; const ph = m.category === 'Physical', A = st(a, ph ? 'atk' : 'spa'), Df = Math.max(1, st(d, ph ? 'def' : 'spd'));
    return (Math.floor(Math.floor(Math.floor(2 * a.level / 5 + 2) * bp * A / Df) / 50) + 2) * aiPw(btl, a, m) * ((a.types || a.species?.types || []).includes(m.type) ? 1.5 : 1) * 2 ** btl.dex.getEffectiveness(m.type, d) * .925 * acc; }
  try { const id = m.id, ab = p => aiAb(btl, p), aa = ab(a), mold = ['moldbreaker', 'teravolt', 'turboblaze'].includes(aa), da = mold ? '' : ab(d), wx = btl.field.weather || '', tr = btl.field.terrain || '';
    const it = p => p.item ? btl.dex.items.get(p.item) : null, kg = p => (p.weighthg || p.species?.weighthg || 0) / 10, pos = p => Object.values(p.boosts || {}).reduce((s, x) => s + Math.max(0, x), 0);
    /* 타입이 바뀌는 기술 */
    let ty = m.type; const WB = { sunnyday: 'Fire', desolateland: 'Fire', raindance: 'Water', primordialsea: 'Water', sandstorm: 'Rock', hail: 'Ice', snow: 'Ice', snowscape: 'Ice' };
    if (id === 'weatherball' && WB[wx]) ty = WB[wx]; else if (id === 'judgment') ty = it(a)?.onPlate || ty; else if (id === 'multiattack') ty = it(a)?.onMemory || ty; else if (id === 'technoblast') ty = it(a)?.onDrive || ty;
    else if (id === 'revelationdance') ty = T(a)[0] || ty; else if (id === 'terablast' && a.terastallized) ty = a.terastallized; else if (id === 'hiddenpower' && a.hpType) ty = a.hpType;
    else if (id === 'terrainpulse' && tr) ty = { electricterrain: 'Electric', grassyterrain: 'Grass', mistyterrain: 'Fairy', psychicterrain: 'Psychic' }[tr] || ty;
    if (!(id === 'thousandarrows') && !btl.dex.getImmunity(ty, d)) return 0;
    /* 정해진 피해 */
    if (m.damage === 'level' || id === 'psywave') return a.level * acc; if (typeof m.damage === 'number') return m.damage * acc;
    if (id === 'superfang' || id === 'naturesmadness' || id === 'ruination') return d.hp / 2 * acc; if (id === 'endeavor') return Math.max(0, d.hp - a.hp);
    if (m.ohko || m.damageCallback) return 0;
    /* 위력 */
    let bp = m.basePower || 0; const hr = a.hp / Math.max(1, a.maxhp);
    if (id === 'grassknot' || id === 'lowkick') { const w = kg(d); bp = w < 10 ? 20 : w < 25 ? 40 : w < 50 ? 60 : w < 100 ? 80 : w < 200 ? 100 : 120; }
    else if (id === 'heavyslam' || id === 'heatcrash') { const r = kg(a) / Math.max(.1, kg(d)); bp = r >= 5 ? 120 : r >= 4 ? 100 : r >= 3 ? 80 : r >= 2 ? 60 : 40; }
    else if (id === 'gyroball') bp = Math.min(150, Math.floor(25 * st(d, 'spe') / Math.max(1, st(a, 'spe'))) + 1);
    else if (id === 'electroball') { const r = st(a, 'spe') / Math.max(1, st(d, 'spe')); bp = r >= 4 ? 150 : r >= 3 ? 120 : r >= 2 ? 80 : r >= 1 ? 60 : 40; }
    else if (id === 'flail' || id === 'reversal') bp = hr < .042 ? 200 : hr < .104 ? 150 : hr < .208 ? 100 : hr < .354 ? 80 : hr < .688 ? 40 : 20;
    else if (id === 'return') bp = 102; else if (id === 'magnitude') bp = 71; else if (id === 'present' || id === 'trumpcard') bp = 40;
    else if (id === 'crushgrip' || id === 'wringout') bp = Math.max(1, 120 * d.hp / d.maxhp); else if (id === 'hardpress') bp = Math.max(1, 100 * d.hp / d.maxhp);
    else if (id === 'punishment') bp = Math.min(200, 60 + 20 * pos(d)); else if (id === 'storedpower' || id === 'powertrip') bp = 20 + 20 * pos(a);
    else if (id === 'acrobatics') bp = a.item ? 55 : 110; else if (id === 'hex' || id === 'infernalparade') bp = d.status ? bp * 2 : bp; else if (id === 'knockoff') bp = d.item ? 97 : 65;
    else if (id === 'facade') bp = ['brn', 'psn', 'tox', 'par'].includes(a.status) ? 140 : 70; else if (id === 'venoshock') bp = ['psn', 'tox'].includes(d.status) ? 130 : 65;
    else if (id === 'weatherball') bp = WB[wx] ? 100 : 50; else if (id === 'terrainpulse') bp = tr ? 100 : 50; else if (id === 'brine') bp = d.hp <= d.maxhp / 2 ? 130 : 65;
    else if (id === 'tripleaxel') bp = 94; else if (id === 'triplekick') bp = 47; else if (id === 'populationbomb') bp = aa === 'loadeddice' || a.item === 'loadeddice' ? 140 : 110;
    else if (m.multihit) bp *= Array.isArray(m.multihit) ? (aa === 'skilllink' ? 5 : a.item === 'loadeddice' ? 4.5 : 3.1) : m.multihit;
    if (!bp) return 0; if (aa === 'technician' && (m.basePower || bp) <= 60 && !m.multihit) bp *= 1.5;
    /* 어느 능력치로 셈하나 */
    const ph = m.category === 'Physical'; let A = id === 'bodypress' ? st(a, 'def') : id === 'foulplay' ? st(d, 'atk') : st(a, ph ? 'atk' : 'spa'), Df = Math.max(1, st(d, ph || ['psyshock', 'psystrike', 'secretsword'].includes(id) ? 'def' : 'spd'));
    if (ph && id !== 'bodypress' && id !== 'foulplay' && (aa === 'hugepower' || aa === 'purepower')) A *= 2; if (ph && aa === 'guts' && a.status) A *= a.status === 'brn' ? 3 : 1.5;
    if (a.item === 'choiceband' && ph || a.item === 'choicespecs' && !ph) A *= 1.5; if (d.item === 'assaultvest' && !ph) Df *= 1.5; if (d.item === 'eviolite' && d.species?.nfe) Df *= 1.5;
    if (wx === 'sandstorm' && !ph && T(d).includes('Rock')) Df *= 1.5; if (['snow', 'snowscape'].includes(wx) && ph && T(d).includes('Ice')) Df *= 1.5;
    let v = (Math.floor(Math.floor(Math.floor(2 * a.level / 5 + 2) * bp * A / Df) / 50) + 2) * aiPw(btl, a, m);
    { const o0 = a.types || a.species?.types || [], tz = a.terastallized && a.terastallized !== 'Stellar' ? a.terastallized : '', s0 = o0.includes(ty), s1 = tz === ty; if (s0 || s1) v *= s0 && s1 ? (aa === 'adaptability' ? 2.25 : 2) : aa === 'adaptability' ? 2 : 1.5; }   /* v28.63 본가처럼 테라스탈해도 원래 타입 자속은 남고, 같은 타입으로 테라하면 2배 */
    let eff = id === 'thousandarrows' && T(d).includes('Flying') ? 1 : 2 ** btl.dex.getEffectiveness(ty, d); if (id === 'freezedry' && T(d).includes('Water')) eff *= 4; if (id === 'flyingpress') eff *= 2 ** btl.dex.getEffectiveness('Flying', d);
    v *= eff; if (eff > 1 && ['filter', 'solidrock', 'prismarmor'].includes(da)) v *= .75; if (eff < 1 && aa === 'tintedlens') v *= 2;
    if (['sunnyday', 'desolateland'].includes(wx)) v *= ty === 'Fire' ? 1.5 : ty === 'Water' ? .5 : 1; if (['raindance', 'primordialsea'].includes(wx)) v *= ty === 'Water' ? 1.5 : ty === 'Fire' ? .5 : 1;
    if (a.side !== d.side && aa !== 'infiltrator' && id !== 'brickbreak' && id !== 'psychicfangs' && (d.side.sideConditions?.auroraveil || d.side.sideConditions?.[ph ? 'reflect' : 'lightscreen'])) v *= .5;
    if (da === 'thickfat' && (ty === 'Fire' || ty === 'Ice') || da === 'heatproof' && ty === 'Fire' || da === 'waterbubble' && ty === 'Fire' || da === 'purifyingsalt' && ty === 'Ghost') v *= .5;
    if ((da === 'multiscale' || da === 'shadowshield') && d.hp >= d.maxhp) v *= .5; if (da === 'fluffy') v *= (m.flags?.contact ? .5 : 1) * (ty === 'Fire' ? 2 : 1); if (da === 'dryskin' && ty === 'Fire') v *= 1.25;
    if (a.item === 'lifeorb') v *= 1.3; if (a.item === 'expertbelt' && eff > 1) v *= 1.2;
    return v * .925 * acc;
  } catch (e) { return 0; } }
function aiChoice(btl, diff) {
  const side = btl.p2, req = side.activeRequest; if (!req || req.wait) return null; aiSee(btl);
  const foe = btl.p1.active[0], me = side.active[0];
  const score = (mon, mid) => { const m = btl.dex.moves.get(mid); if (!foe || foe.fainted) return 1; if (aiNoGo(btl, mon, foe, m)) return 0; if (m.category === 'Status') return diff ? 18 + Math.random() * 14 : 20;
    if (!btl.dex.getImmunity(m.type, foe)) return 0; const eff = 2 ** btl.dex.getEffectiveness(m.type, foe); const stab = (mon.types || mon.species?.types || []).includes(m.type) ? 1.5 : 1;
    return (m.basePower || 40) * eff * stab * ((m.accuracy === true ? 100 : m.accuracy) / 100); };
  const bench = () => req.side.pokemon.map((p, i) => ({ p, i, mon: side.pokemon[i] })).filter(o => !o.p.active && !/fnt/.test(o.p.condition));
  // 쉬움: 예전 그대로 (거의 아무 기술)
  if (diff === 0) {
    if (req.forceSwitch) { const o = bench(); return o.length ? 'switch ' + (pick(o).i + 1) : 'pass'; }
    const mv0 = req.active[0].moves.map((m, i) => ({ m, i })).filter(o => !o.m.disabled && o.m.pp > 0); if (!mv0.length) return 'move 1'; const ok = mv0.filter(o => !aiNoGo(btl, me, foe, btl.dex.moves.get(o.m.id))), mv = ok.length ? ok : mv0;   /* 쉬움도 실패할 기술은 안 고름 */
    if (Math.random() < .7) return 'move ' + (pick(mv).i + 1);
    return 'move ' + (mv.map(o => ({ o, s: score(me, o.m.id) * rnd(.85, 1.15) })).sort((a, b) => b.s - a.s)[0].o.i + 1);
  }
  // 보통·어려움: 실제 데미지를 어림해서 운용 (경완 2026-10-29 '실전 운용까지 AI'): 마무리·선공기·능력치 올리기·상태이상·회복·교체
  // 쇼다운 getStat·hasType 은 이벤트를 돌려서 배틀 밖에서 부르면 스택이 넘친다 → 저장된 능력치·종족 타입으로 직접 계산
  const st = (p, k) => { const b = p.boosts?.[k] || 0; let v = (p.storedStats?.[k] || 100) * (b >= 0 ? (2 + b) / 2 : 2 / (2 - b)); if (k === 'spe' && p.status === 'par') v /= 2; if (k === 'atk' && p.status === 'brn') v /= 2; return v; };
  const hasT = (p, t) => (p.types || p.species?.types || []).includes(t);
  const dmg = (a, d, mid) => aiDmg(btl, a, d, btl.dex.moves.get(mid), st, true);
  const best = (a, d) => Math.max(0, ...(a?.moveSlots || []).filter(x => x.pp > 0).map(x => dmg(a, d, x.id)));
  const fast = (a, d) => st(a, 'spe') >= st(d, 'spe');
  // 들어갈 포켓몬 고르기: 내가 주는 피해 비율 − 받는 피해 비율이 가장 좋은 쪽
  const matchup = mon => !foe || foe.fainted ? 0 : Math.min(1.2, best(mon, foe) / Math.max(1, foe.hp)) - Math.min(1.2, best(foe, mon) / Math.max(1, mon.hp)) * .9 - (diff && !fast(mon, foe) && best(foe, mon) >= mon.hp ? .6 : 0);   /* v28.63 상대보다 느리고 한 방에 쓰러질 포켓몬은 덜 고름 */
  if (req.forceSwitch) { const o = bench(); if (!o.length) return 'pass'; return 'switch ' + (o.map(x => ({ x, s: matchup(x.mon) + Math.random() * .1 })).sort((a, b) => b.s - a.s)[0].x.i + 1); }
  const mv0 = req.active[0].moves.map((m, i) => ({ m, i })).filter(o => !o.m.disabled && o.m.pp > 0);
  if (!mv0.length) return 'move 1';
  const mvOk = mv0.filter(o => !aiNoGo(btl, me, foe, btl.dex.moves.get(o.m.id))), mv = mvOk.length ? mvOk : mv0;
  if (diff === 1 && !B?.train && Math.random() < .12) return 'move ' + (pick(mv).i + 1);   // 보통은 가끔 실수 (수련탑은 아래 점수 고르기)
  const fHp = Math.max(1, foe?.hp || 1), mHp = me.hp / me.maxhp, inDanger = best(foe, me) >= me.hp, foeHit = best(foe, me) / Math.max(1, me.hp), bo = me.boosts || {};
  const sc = mv.map(o => { const m = btl.dex.moves.get(o.m.id); let v;
    if (m.category !== 'Status') { const d = dmg(me, foe, o.m.id); v = Math.min(1, d / fHp); if (d >= fHp) v += 1 + (m.priority > 0 ? .3 : 0); if (d > 0 && m.priority > 0 && inDanger && !fast(me, foe)) v += d >= fHp ? .6 : .25;   /* v27.69 안 맞는 선공기(고스트에 신속 등)엔 덤 점수 없음 */ if (m.self?.boosts && Object.values(m.self.boosts).some(x => x < 0)) v -= .08; if (d > 0 && d < fHp) v += aiSec(btl, me, foe, m, { fast: fast(me, foe) }); }
    else { const sv = aiStat(btl, me, foe, m, { fast: fast(me, foe), inDanger, foeHit }); v = sv ?? .05; const sb = m.boosts && m.target === 'self' ? m.boosts : null;
      if (sv != null) {}
      else if (sb) { const up = Object.entries(sb).filter(([k, x]) => x > 0), cur = Math.max(...up.map(([k]) => bo[k] || 0), 0); if (up.length && cur < 2 && mHp > .6 && foeHit < .45) v = .62 - cur * .2; }
      else if (m.status && foe && !foe.status && !foe.fainted) { const im = !btl.dex.getImmunity(m.status === 'par' && m.type === 'Electric' ? 'Electric' : m.type, foe) || (m.status === 'brn' && hasT(foe, 'Fire')) || ((m.status === 'psn' || m.status === 'tox') && (hasT(foe, 'Poison') || hasT(foe, 'Steel'))) || (m.status === 'par' && hasT(foe, 'Electric'));
        if (!im && foe.hp / foe.maxhp > .4) v = m.status === 'slp' ? .75 : m.status === 'brn' ? (st(foe, 'atk') > st(foe, 'spa') ? .6 : .35) : m.status === 'par' ? (fast(me, foe) ? .3 : .55) : .45; }
      else if (m.heal || m.id === 'roost' || m.id === 'synthesis' || m.id === 'moonlight' || m.id === 'morningsun') v = mHp < .45 && !inDanger ? .7 : inDanger && mHp < .5 && fast(me, foe) && me.hp + me.maxhp / 2 > best(foe, me) * 1.1 ? .65 : mHp < .7 && !inDanger ? .25 : 0;   /* v28.63 한 방에 쓰러질 상황이어도 먼저 회복해서 버틸 수 있으면 회복 */
      else if (m.sideCondition === 'stealthrock') v = !btl.p1.sideConditions?.stealthrock && btl.p1.pokemon.filter(p => !p.fainted).length > 2 ? .5 : 0;
      else if (m.volatileStatus === 'leechseed') v = foe && !foe.volatiles?.leechseed && !hasT(foe, 'Grass') ? .4 : 0;
      else if (m.id === 'substitute') v = mHp > .6 && !me.volatiles?.substitute ? .3 : 0;
      else if (m.id === 'protect' || m.id === 'detect') v = .1;
      if (m.accuracy !== true) v *= m.accuracy / 100; }
    return { o, s: v * rnd(.95, 1.05) }; }).sort((a, b) => b.s - a.s);
  // 상성이 나쁘면 교체: 지금 기술로 거의 못 때리고, 맞으면 크게 다칠 때 더 나은 포켓몬이 있으면
  if (!req.active[0].trapped && foe && !foe.fainted && sc[0].s < .3 && (foeHit > .5 || sc[0].s < .12)) {
    const b = bench().map(x => ({ x, s: matchup(x.mon) })).sort((a, b) => b.s - a.s)[0];
    if (b && b.s > matchup(me) + .35 && best(foe, b.x.mon) < b.x.mon.hp * .6 && Math.random() < (diff === 2 ? .75 : .4)) return 'switch ' + (b.x.i + 1);   /* v28.63 바꿔 들어가면서 지금 상대 기술에 크게 다칠 포켓몬으로는 안 바꿈 */
  }
  /* v24.82 수련탑 상대 (포켓로그 '똑똑한' 고르기를 참고해 다시 짬): 엉뚱한 기술은 안 쓰고, 다음 기술 점수가 1등과 비슷할수록(비율×50%) 그 기술도 섞음. 쓰러뜨릴 기술은 위 점수에서 이미 1등. 우두머리(diff 2)는 늘 1등 */
  /* 경완 '2단계도 2등 기술 가끔 쓰는건 명문까지 유지하고 전설 등급부터는 1등 기술만 쓰게': 2단계도 전설 등급 체육관(B.top)이 아니면 같은 방식으로 가끔 다음 기술. 쓰러뜨릴 기술이 있으면 쓰러뜨리는 기술끼리만 */
  if (B?.train ? diff === 1 : diff === 2 && !B?.top) { let k = 0; while (k < sc.length - 1 && sc[k].s > 0 && sc[k + 1].s > 0 && !(sc[k].s >= 1.9 && sc[k + 1].s < 1.9) && Math.random() < sc[k + 1].s / sc[k].s * .5) k++; return 'move ' + (sc[k].o.i + 1); }
  return 'move ' + (sc[0].o.i + 1);
}

// ---------- 썬문식 VS 전환 (시안, 2026-11-12 경완 '이름 있는 트레이너·로켓단 배틀 때') ----------
// 그림: Elite Battle System 4 (Luka S.J.) Graphics/Transitions/SunMoon → gym/img/sm. 움직임은 EBS 스크립트 대신 캔버스로 비슷하게.
// 종류: evil = 로켓단(로고·소용돌이·빛줄기), elite = 사천왕·챔피언(회전 무대·빨려드는 빛), def = 이름 있는 관장·라이벌(가로 빛띠)
const SM_ON = true;
function smKind(o) { if (!SM_ON || o.exam || o.wild) return null; const m = o.music || '', t = o.foe?.tr || '';
  if (/Roc/i.test(m) || /rocket|ariana|archer|giovanni|proton|petrel/.test(t)) return 'evil';
  if (/champ|tenno|Tenno|Champ/.test(m)) return 'elite';
  if (['gymBattle', 'rival', 'hgGymJ', 'hgGymK', 'hgRival', 'emGym', 'emRival'].includes(m)) return SM_TR[t] || 'def'; return null; }
/* 경완 2026-11-14 '관장·라이벌별 배경 연출 다르게 (스컬단 빼고)': 관장은 타입 느낌에 맞는 썬문식 배경, 라이벌은 사람마다, 성도 사천왕은 사천왕 배경 (EBS4 그림)
   def 주황 = 불꽃·바위·격투·노말·땅, defR 어두운 빨강 = 고스트·독·드래곤·악, defB 파랑 = 물·얼음·비행·에스퍼, digital 초록 = 풀·벌레, plasma 금빛 번개 = 전기·강철 */
const SM_TR = { leader_roark: 'def', leader_gardenia: 'digital', leader_maylene: 'def', leader_wake: 'defB', leader_fantina: 'defR', leader_byron: 'plasma', leader_candice: 'defB', leader_volkner: 'plasma',
  hg_falkner: 'defB', hg_bugsy: 'digital', hg_whitney: 'def', hg_morty: 'defR', hg_chuck: 'def', hg_jasmine: 'plasma', hg_pryce: 'defB', hg_clair: 'defR',
  hg_will: 'elite', hg_koga2: 'elite', hg_bruno2: 'elite', hg_karen: 'elite',
  hg_green: 'def', hg_brock: 'def', hg_misty: 'defB', hg_surge: 'plasma', hg_erika: 'digital', hg_janine: 'defR', hg_sabrina: 'defB', hg_blaine: 'def',
  leader_roxanne: 'def', leader_brawly: 'def', leader_wattson: 'plasma', leader_flannery: 'def', leader_norman: 'def', leader_winona: 'defB', leader_tate_and_liza: 'defB', leader_juan: 'defB',
  rival_barry: 'crazy', hg_silver: 'ultra', wally: 'special' };
const SM_F = { evil: ['EvilTeam/background', 'EvilTeam/swirl', 'EvilTeam/ring0', 'EvilTeam/ring1', 'EvilTeam/ray0', 'EvilTeam/ray1', 'EvilTeam/logo0', 'EvilTeam/logo1'], elite: ['Elite/background', 'Elite/vacuum', 'Elite/particle', 'Elite/shine'], def: ['Default/background', 'Default/layer', 'Default/final'],
  defR: ['Default/backgroundEvil', 'Default/layerEvil', 'Default/finalEvil'], defB: ['Default/backgroundSkull', 'Default/layerSkull', 'Default/finalSkull'],
  crazy: ['Crazy/ring0', 'Crazy/ring1', 'Crazy/ring2', 'Crazy/particle'], digital: ['Digital/background', 'Digital/particle', 'Digital/shine'],
  plasma: ['Plasma/background', 'Plasma/beam', 'Plasma/particle', 'Plasma/shine', 'Plasma/streaks'], special: ['Special/background', 'Special/glow0', 'Special/glow1', 'Special/glow2', 'Special/particle', 'Special/ring'],
  ultra: ['Ultra/background', 'Ultra/overlay', 'Ultra/particle', 'Ultra/ring', 'Ultra/shine'] };
const smImg = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = u; });
async function smEnc(w, opts, kind) {
  const I = {}; await Promise.all([...SM_F[kind].map(async f => I[f.split('/')[1].replace(/(Evil|Skull)$/, '')] = await smImg(`${IMG}sm/${f}.png`)), smImg(trSrc(opts.foe.tr)).then(i => I.tr = i)]);
  const cv = document.createElement('canvas'), W = 512, H = Math.round(512 * Math.max(.6, w.clientHeight / Math.max(1, w.clientWidth)));
  cv.width = W; cv.height = H; cv.className = 'bt-sm'; w.append(cv); const x = cv.getContext('2d'), C = { x: W / 2, y: H / 2 };
  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  const rot = (im, px, py, a, s = 1, al = 1) => { if (!im) return; x.save(); x.globalAlpha = al; x.translate(px, py); x.rotate(a); x.scale(s, s); x.drawImage(im, -im.width / 2, -im.height / 2); x.restore(); };
  const cover = im => { if (!im) return; const s = Math.max(W / im.width, H / im.height); x.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s); };
  const rays = Array.from({ length: 26 }, () => ({ a: Math.random() * 6.28, d: 60 + Math.random() * 300, v: 300 + Math.random() * 400, big: Math.random() < .3 }));
  const flash = (t, a, b) => { if (t > a && t < b) { x.fillStyle = `rgba(255,255,255,${1 - (t - a) / (b - a)})`; x.fillRect(0, 0, W, H); } };
  const T0 = { evil: 1.7, elite: 1.4 }[kind] ?? .35, END = { evil: 3.7, elite: 3.4 }[kind] ?? 2.4; let snd = {};
  const glowIn = t => Math.min(1, t / .35);   /* 새 배경들: 처음 0.35초에 확 밝아짐 */
  const once = (k, f) => { if (!snd[k]) { snd[k] = 1; f(); } };
  // 우리 원래 연출과 섞기 (경완 2026-11-12): 뒤 배경만 썬문식 캔버스, 트레이너는 원래 얼굴 띠(.band·.mug·이름)가 그 위로 들어온다
  const trainer = t => { if (t < T0) return; once('tr', () => { se('SLIDEIN'); w.insertAdjacentHTML('beforeend', `<div class="band sm-${kind}"><i class="mug" style="background-image:url(${trSrc(opts.foe.tr)})"></i><b><small>${opts.exam ? '심사관 · ' : ''}${esc(opts.foe.cls)}</small>${esc(opts.foe.nm)}</b></div>`); mugFit(w.querySelector('.band:last-child .mug'), trSrc(opts.foe.tr)); }); if (t > T0 + .55) once('vs', () => se('KON')); };
  const D = {
    evil(t) { cover(I.background); rot(I.swirl, C.x, C.y, t * 2, 1.2, .8);
      for (let k = 0; k < 3; k++) { const q = (t * 1.3 + k / 3) % 1; rot(I.ring0, C.x, C.y, 0, .2 + q * 2, 1 - q); }
      rays.forEach(r => { r.d -= r.v * .016; if (r.d < 20) { r.d = 340; r.a = Math.random() * 6.28; } rot(I[r.big ? 'ray1' : 'ray0'], C.x + Math.cos(r.a) * r.d, C.y + Math.sin(r.a) * r.d, r.a, 1, .9); });
      let lx = C.x, ly = C.y, ls = 1.3; if (t > 1.6) { const q = ease((t - 1.6) / .4); ly = C.y - q * Math.min(H * .3, 190); ls = 1.3 - q * .5; }
      if (t > .3 && t < .8) { const q = ease((t - .3) / .5); rot(I.logo1, lx, ly, 0, 5 - q * 3.7, q); }
      if (t >= .8) { once('logo', () => se('KON')); const sh = t < 1.05 ? (Math.random() - .5) * 10 : 0; rot(I.ring1, lx, ly, -t, ls, .7); rot(I.logo0, lx + sh, ly + sh, 0, ls); }
      flash(t, .8, 1.15); trainer(t); },
    elite(t) { rot(I.background, C.x, C.y, t * .4, Math.max(W, H) / 560);
      for (let k = 0; k < 3; k++) { const q = (t * .9 + k / 3) % 1; rot(I.vacuum, C.x, C.y, 0, 1.8 - q * 1.7, q); }
      rays.forEach(r => { r.d -= r.v * .02; if (r.d < 10) { r.d = 340; r.a = Math.random() * 6.28; } rot(I.particle, C.x + Math.cos(r.a) * r.d, C.y + Math.sin(r.a) * r.d, r.a, 1, .9); });
      if (t > 1.2) once('sh', () => se('KIRAKIRA2')); rot(I.shine, C.x, C.y, t, t < 1.2 ? .3 + t * .4 : .8 + Math.sin(t * 8) * .05, .9); flash(t, 1.2, 1.6); trainer(t); },
    def(t) { cover(I.background); [[I.layer, 900], [I.final, 1500]].forEach(([im, sp]) => { if (!im) return; const o = -(t * sp) % W; x.drawImage(im, o, 0, W, H); x.drawImage(im, o + W, 0, W, H); }); trainer(t); },
    crazy(t) { x.fillStyle = '#12051c'; x.fillRect(0, 0, W, H); const s = Math.max(W, H) / 600, k = glowIn(t);
      rot(I.ring0, C.x, C.y, t * 1.6, s * (1.05 + Math.sin(t * 6) * .04), k); rot(I.ring1, C.x, C.y, -t * 2.3, s * .92, k); rot(I.ring2, C.x, C.y, t * 3.1, s * (.8 + Math.sin(t * 9) * .05), .8 * k);
      rays.forEach(r => { r.d += r.v * .02; if (r.d > 360) { r.d = 30; r.a = Math.random() * 6.28; } rot(I.particle, C.x + Math.cos(r.a) * r.d, C.y + Math.sin(r.a) * r.d, t * 4, r.big ? 1 : .6, .9); });
      flash(t, 0, .3); trainer(t); },
    digital(t) { cover(I.background); const k = glowIn(t);
      rays.forEach(r => { r.d -= r.v * .012; if (r.d < -20) { r.d = H + 20; r.a = Math.random() * W; } rot(I.particle, r.a, r.d, 0, r.big ? .9 : .55, .85 * k); });
      rot(I.shine, C.x, C.y, t * .8, (1.4 + Math.sin(t * 5) * .1) * k, .9); flash(t, 0, .3); trainer(t); },
    plasma(t) { cover(I.background); if (I.streaks) { const o = (t * 1300) % W; x.globalAlpha = .9; x.drawImage(I.streaks, -o, C.y - 98, W, 196); x.drawImage(I.streaks, W - o, C.y - 98, W, 196); x.globalAlpha = 1; }
      rot(I.beam, C.x, C.y, 0, W / 540, .55 + Math.random() * .35); rays.forEach(r => { r.d -= r.v * .02; if (r.d < 10) { r.d = 340; r.a = Math.random() * 6.28; } rot(I.particle, C.x + Math.cos(r.a) * r.d, C.y + Math.sin(r.a) * r.d * .6, r.a, r.big ? .8 : .5, .9); });
      rot(I.shine, C.x, C.y, -t * 1.5, 1.2 + Math.sin(t * 10) * .08, glowIn(t)); flash(t, 0, .3); trainer(t); },
    special(t) { cover(I.background); [I.glow0, I.glow1, I.glow2].forEach((g, k) => { if (!g) return; x.globalAlpha = .5 + .5 * Math.sin(t * 3 + k * 2.1); cover(g); }); x.globalAlpha = 1;
      for (let k = 0; k < 3; k++) { const q = (t * .7 + k / 3) % 1; rot(I.ring, C.x, C.y, t, .3 + q * 2.4, (1 - q) * .9); }
      rays.forEach(r => { r.d += r.v * .006; if (r.d > 360) { r.d = 20; r.a = Math.random() * 6.28; } rot(I.particle, C.x + Math.cos(r.a) * r.d, C.y + Math.sin(r.a) * r.d, t, r.big ? .5 : .3, .8); });
      flash(t, 0, .3); trainer(t); },
    ultra(t) { cover(I.background); rot(I.overlay, C.x, C.y, t * .3, Math.max(W, H) / 400, .8);
      for (let k = 0; k < 2; k++) { const q = (t * 1.1 + k / 2) % 1; rot(I.ring, C.x, C.y, -t, .4 + q * 3, 1 - q); }
      rays.forEach(r => { r.d -= r.v * .025; if (r.d < 10) { r.d = 340; r.a = Math.random() * 6.28; } rot(I.particle, C.x + Math.cos(r.a) * r.d, C.y + Math.sin(r.a) * r.d, 0, r.big ? 1.4 : .8, .95); });
      rot(I.shine, C.x, C.y, t * 2, (1.1 + Math.sin(t * 7) * .1) * glowIn(t), 1); flash(t, 0, .3); trainer(t); },
  };
  D.defR = D.defB = D.def;
  await new Promise(ok => { const t0 = performance.now(); let done = 0; const tick = () => { if (!w.isConnected) return; const t = (performance.now() - t0) / 1000; x.clearRect(0, 0, W, H); D[kind](t); if (!done && t >= END) { done = 1; ok(); } requestAnimationFrame(tick); }; tick(); });   /* v26.79 경완 '배틀 화면 넘어가기 직전에 얼굴 띠 흐르는 연출이 멈추는데 계속 되면서 자연스럽게 넘어가게': END 에 돌려주되 전환 화면(w)이 걷혀 지워질 때까지 계속 그림 */
}

// ---------- 배틀 들어가는 화면 전환 (DP·Pt 본가처럼) ----------
// 화면이 두 번 하얗게 번쩍 → 일반 트레이너는 가로 띠가 양옆에서 번갈아 밀려 들어와 화면을 덮고,
// 관장·사천왕·챔피언·라이벌(music 이 gymBattle·champ·rival)은 어두운 화면에 트레이너 얼굴 띠가 미끄러져 들어온다.
// 끝나면 배틀 화면을 그 밑에 띄우고 돌려준 함수로 전환 화면을 걷는다.
async function encounter(opts) {
  const host = el.parentElement || document.body, w = document.createElement('div'), big = ['gymBattle', 'champ', 'rival', 'tenno', 'hgGymJ', 'hgGymK', 'hgRival', 'hgChamp', 'emGym', 'emTenno', 'emChamp', 'emRival'].includes(opts.music);
  w.className = 'bt-enc'; host.append(w);
  for (let i = 0; i < 2; i++) { w.classList.add('flash'); await wait(90); w.classList.remove('flash'); await wait(120); }
  const smk = smKind(opts);
  if (smk) { w.insertAdjacentHTML('beforeend', '<i class="bk"></i>'); await smEnc(w, opts, smk); }
  else if (opts.exam) {   // 승급 심사 (경완 2026-10-31 '배틀 시작할 때 연출도 웅장하게'): 암전 → 금빛 띠 → 빛줄기 속 배지 → '승급 심사' → 심사관 띠
    w.classList.add('ex'); if (opts.exam.kang) w.classList.add('kg');   /* v23.61 경완 '강박사 얼굴 띠 나올 때 뒷 배경·띠 배경': 심사관 띠가 들어올 때 금빛 빛살 배경(.kg-bg) + 띠 무늬 */
    // 줄무늬·빛줄기 없이 (경완 2026-10-31 '구려'): 암전 → 금빛 실선이 가로로 그어지고 → 위아래로 열리는 어두운 무대 → 배지가 떠오름 → '승급 심사' → 심사관 띠
    w.insertAdjacentHTML('beforeend', `<i class="bk"></i>${opts.exam.kang ? '<i class="kg-bg"><i></i></i>' : ''}<i class="ex-ln"></i><div class="ex-pn"><i class="ex-glow"></i><div class="ex-bd">${opts.exam.bd}</div><b class="ex-t"><small>${esc(opts.exam.g)}</small>승급 심사</b></div><i class="ex-fl"></i><div class="band ex-band"><i class="mug" style="background-image:url(${trSrc(opts.foe.tr)})"></i><b><small>심사관 · ${esc(opts.foe.cls)}</small>${esc(opts.foe.nm)}</b></div>`);
    const smx = !opts.exam.kang && smKind({ ...opts, exam: null });   /* v24.63 경완 '이슬 승급 심사 등장 때 얼굴 띠·뒤 배경 효과가 하나도 없네': 이름 있는 심사관은 '승급 심사' 제목 뒤에 평소 등장처럼 그 사람 썬문식 배경 + 얼굴 띠 */
    await wait(500); se('KIRAKIRA2'); await wait(1000); w.classList.add('hit'); se('KON'); await wait(1500);
    if (smx) { w.classList.add('smx'); await wait(250); await smEnc(w, opts, smx); } else { w.classList.add('foe'); se('SLIDEIN'); await wait(1600); }
  } else if (!big) {
    w.insertAdjacentHTML('beforeend', Array.from({ length: 12 }, (_, i) => `<i class="st ${i % 2 ? 'r' : 'l'}" style="top:${(i * 100 / 12).toFixed(3)}%;animation-delay:${i * 28}ms"></i>`).join(''));
    await wait(760);
  } else {
    w.insertAdjacentHTML('beforeend', `<i class="bk"></i><div class="band"><i class="mug" style="background-image:url(${trSrc(opts.foe.tr)})"></i><b><small>${esc(opts.foe.cls)}</small>${esc(opts.foe.nm)}</b></div>`); mugFit(w.querySelector('.band .mug'), trSrc(opts.foe.tr));
    await wait(1900);
  }
  return () => { w.classList.add('out'); setTimeout(() => w.remove(), 520); };
}

// ---------- 배틀 진행 ----------
// opts: { my: [P...], foe: { tr, cls, nm, f, team: [entry...] }, diff, practice, bg, music: 'train'|'gymBattle'|'rival'|'champ' }
const M = (f, ...a) => { try { window.GymBGM?.[f](...a); } catch (e) {} };   // 체육관 BGM (gym/bgm.js)
// 본가 몬스터볼 줄: 배틀 시작 때 양쪽이 가진 포켓몬 수 (쓰러짐은 회색, 상태 이상은 노랑, 빈 칸은 테두리만) (경완 2026-10-28)
function tray() { (B.train ? ['e'] : ['e', 'p']).forEach(s => {   /* v24.90 경완 '수련탑에서는 내 보유 포켓몬 수 나올 필요 없어' (이어지는 층은 내 포켓몬을 다시 안 내보내서 박스가 안 사라졌음) */ const L = B.o[s] || [], t = $b(`.bt-pty.${s}`);
  t.innerHTML = balls(s); t.classList.add('on'); }); }
// 포켓몬 수 몬스터볼 (도트, gym/img/bt/pball8.png: 보통·상태 이상·기절·빈 칸)
const balls = s => { const L = B.o[s] || [], live = B.btl?.[s[0] === 'p' ? 'p1' : 'p2']?.pokemon || [];
  return Array.from({ length: 6 }, (_, i) => { const P = L[i], X = P && (live.find(q => q === P) || P), D = X && [s, s + '2'].map(k => B.act?.[k]).find(a => a?.pk === X) || null;
    // 나와 있는 포켓몬은 화면에 보인 상태로: 쓰러지는 연출이 끝나기 전엔 볼이 안 꺼진다 (경완 2026-10-28 '스포')
    return `<i class="${!X ? 'x' : D ? (D.fntS ? 'f' : D.st ? 's' : 'o') : X.fainted || X.hp <= 0 ? 'f' : X.status ? 's' : 'o'}"></i>`; }).join(''); };
// 배틀 기록 (경완 2026-10-31 '내 배틀로그 못 보나?'): 최근 5판을 저장(S.gym.blog)에 남긴다. 서버 저장(V_ 레코드)에도 같이 올라가서 나중에 그 판을 그대로 읽어 볼 수 있다
// {t 끝난 시각, v 버전, foe 상대, won, out(quit), pr 연습, turns, my [[sp,lv,'기술들',특성,친밀도,도구]], fo 상대 팀, ch [[턴, 관장 선택, 상대 선택]], log 쇼다운 기록(정확한 체력 줄만, 600줄까지)}
const BLOG_N = 5, BLOG_L = 600, BLOG_SKIP = /^\|(t:|gametype|gen|tier|rule|player|teamsize|poke|teampreview|clearpoke|start|upkeep|debug)(\||$)/;
function blogSave(opts, my, foeT, won, out) {
  if (!B || !S.gym) return; const L = B.btl.log, lines = [];
  for (let i = 0; i < L.length && lines.length < BLOG_L; i++) { const ln = L[i]; if (ln.startsWith('|split|')) { lines.push(L[i + 1]); i += 2; continue; } if (!ln || ln === '|' || BLOG_SKIP.test(ln)) continue; lines.push(ln); }
  let v = ''; try { v = APP_VER; } catch (e) {}
  const rec = { t: Date.now(), v, foe: B.foeNm || opts.foe?.nm || '', won: won ? 1 : 0, out: out || undefined, pr: B.practice ? 1 : 0, turns: B.btl.turn,
    my: my.map(o => [o.sp, o.lv, (o.mv || []).join(' '), o.ab || '', o.fr || 0, o.it || '']), fo: foeT.map(o => [o.sp, o.lv, (o.mv || []).join(' '), o.ab || '', o.it || '']),
    ch: B.picks || [], log: lines };
  S.gym.blog = [rec, ...(S.gym.blog || [])].slice(0, BLOG_N);
  try { GA.save(); } catch (e) {}
}
function nihil(pk) { const M = PSim.Dex.moves.get('nihillight'); if (!M?.exists) return; for (const L of [pk.moveSlots, pk.baseMoveSlots]) (L || []).forEach((m, i) => { if (m.id === 'coreenforcer') L[i] = { ...m, move: M.name, id: M.id, target: M.target }; }); }
async function run(opts) {
  await Promise.all([loadData(), loadSim()]);
  try { evMig(); } catch (e) {}
  if (!el) buildUI(); fit();
  const my = opts.my.map(myEntry), foeT = opts.foe.team;
  if (opts.foe.hold != null) try { foeItems(foeT, opts.foe.hold); } catch (e) {}   // 도전자 지닌 도구 (v16.89)
  const btl = new PSim.Battle({ formatid: opts.dbl ? 'gen9doublescustomgame' : 'gen9customgame', seed: [1, 2, 3, 4].map(() => Math.floor(Math.random() * 65536)) });
  { const A0 = btl.actions.runMegaEvo.bind(btl.actions); btl.actions.runMegaEvo = pk => { const r = A0(pk); if (r && pk.species.id === 'zygardemega') { nihil(pk); for (const q of btl.queue.list) if (q.pokemon === pk && q.move?.id === 'coreenforcer') q.move = btl.dex.moves.get('nihillight'); } return r; }; }   /* 이번 턴에 고른 코어퍼니셔도 니힐레이저로 */   /* 경완 2026-11-12: 레전드 Z-A 처럼 메가지가르데가 되면 코어퍼니셔 → 니힐레이저 (메가진화한 동안 = 그 배틀 끝까지) */
  { const RM = btl.actions.runMove.bind(btl.actions); btl.actions.runMove = (mv, pk, ...r) => { if (B?.passP && pk?.side === btl.p1 && (B.passP === 1 || B.passP === pk)) { B.passP = 0; return; } return RM(mv, pk, ...r); }; }   /* 수련탑 동료 볼을 놓친 턴: 내 포켓몬은 기술을 안 씀 */
  btl.setPlayer('p1', { name: '관장', team: my.map(psSet) });
  btl.setPlayer('p2', { name: opts.foe.nm, team: foeT.map(psSet) });
  if (opts.gmk?.tpOnly) { btl.p1.pokemon.forEach(p => { if (!p.set?.tpH) p.canTerastallize = null; }); btl.p2.pokemon.forEach(p => { if (!p.set?.fTera) { p.canTerastallize = null; return; } const T = teraPick(btl, p, p.set.fTera - 1); p.teraType = T; p.canTerastallize = T; }); }   /* v28.63 경완 '전설 등급부터 도전자도 테라' → '응 다듬어주고 또 ai가 멍청한 부분이 어디 있는지 검토해줘봐': 전설 도전자 에이스(fTera)만 테라 — 타입은 teraPick */   /* v28.56 경완 '테라피스를 포켓몬한테 지니게 해야 그 타입으로 테라할 수 있게 하자. 배틀당 한번': 체육관 배틀은 테라피스 지닌 포켓몬만 (상대는 아직 안 씀) */
  if (opts.gmk?.dmax) btl.sides.forEach(sd => { sd.dynamaxUsed = false; sd.canDynamaxNow = function () { return !this.dynamaxUsed; }; });   /* v21.89 9세대 규칙에서도 다이맥스 (쇼다운은 8세대만) */
  // 쇼다운은 교체할 때마다 pokemon 배열 순서를 바꾼다. 처음 순서(my·foe 와 같은 순서)를 따로 둔다 (경완 2026-10-27 '시라소몬인데 망키라고 나옴')
  /* v23.10 훈련하기: 지난 층에서 남은 체력(opts.hp = {pid: 비율}), 우두머리는 체력 크게(foe.hpX) */
  /* v23.63 훈련하기 영양제 (opts.vit = {pid: [체력, 공격, 방어, 특공, 특방, 스피드] 개수}): 하나에 그 능력치 ×1.1, 이번 훈련만 (포켓로그처럼) */
  /* v28.35 경완 '또 이런 오류 없는지 도구별로 검토해봐': 1층 출발 선물(opts.pre)로 받은 영양제·쌓이는 도구·열매·팀 도구·지닌 도구가 1층 배틀엔 안 들어가던 것 (배틀을 먼저 만들고 선물을 골라서) → 출발 선물이 있으면 고른 뒤에 넣음 */
  const twAp = () => {
  if (opts.shyX > 1) btl.p1.pokemon.forEach((pk, i) => { const P = my[i] && boxOf(my[i].pid); if (!P?.shiny) return; const x = opts.shyX; pk.maxhp = pk.baseMaxhp = Math.round(pk.maxhp * x); pk.hp = pk.maxhp; ['atk', 'def', 'spa', 'spd', 'spe'].forEach(k => { if (pk.baseStoredStats) pk.baseStoredStats[k] = Math.round(pk.baseStoredStats[k] * x); if (pk.storedStats) pk.storedStats[k] = Math.round(pk.storedStats[k] * x); }); });   /* 경완 '수련탑 이로치에 능력치 혜택 줘': 색이 다른 포켓몬은 수련탑에서 모든 능력치 ×shyX */
  if (opts.vit) btl.p1.pokemon.forEach((pk, i) => { const v = opts.vit[my[i]?.pid]; if (!v) return; if (v[0] > 0) { pk.maxhp = pk.baseMaxhp = Math.round(pk.maxhp * (1 + .1 * v[0])); pk.hp = pk.maxhp; }
    ['atk', 'def', 'spa', 'spd', 'spe'].forEach((k, j) => { const n = v[j + 1] | 0; if (!n) return; if (pk.baseStoredStats) pk.baseStoredStats[k] = Math.round(pk.baseStoredStats[k] * (1 + .1 * n)); if (pk.storedStats) pk.storedStats[k] = Math.round(pk.storedStats[k] * (1 + .1 * n)); }); });
  if (opts.xitT) btl.xitT = { ...opts.xitT }; if (opts.xit || opts.xitT) xitInstall(btl.dex);   /* v26.91 팀 전체 도구(열매주머니·회복의부적) */
  if (opts.xit) { btl.p1.pokemon.forEach((pk, i) => { const x = opts.xit[my[i]?.pid]; if (x) { pk.m.xit = { ...x }; pk.m.xitR = x; } }); }   /* 수련탑 쌓이는 도구 개수 (한 마리 여러 개) */
  if (opts.hp) btl.p1.pokemon.forEach((pk, i) => { const f = opts.hp[my[i]?.pid]; if (f != null && f <= 0) { pk.hp = 0; pk.fainted = true; pk.status = 'fnt'; pk.side.pokemonLeft--; } else if (f != null && f < 1) pk.hp = Math.max(1, Math.round(pk.maxhp * f)); });   /* v26.82 경완 '기절한 포켓몬 사라지는 오류': 수련탑 기절 포켓몬도 교체 화면에 (기절로) 남게, 뒤쪽에 넣어 줌 */
  };
  if (!opts.pre) twAp();
  foeT.forEach((o, i) => { const pk = btl.p2.pokemon[i]; if (o.hpX && pk) { pk.maxhp = pk.baseMaxhp = Math.round(pk.maxhp * o.hpX); pk.hp = pk.maxhp; } });
  const monSnap = opts.practice ? JSON.stringify(S.gym.mon || {}) : null;   // 연습 배틀: 연출은 다 보여 주고 경험치·레벨·기술은 끝나면 되돌림 (경완 2026-10-29)
  B = { btl, my, foe: foeT, o: { p: [...btl.p1.pokemon], e: [...btl.p2.pokemon] }, act: { p: null, e: null, p2: null, e2: null }, li: 0, dbl: !!opts.dbl, practice: !!opts.practice, onFoeMove: opts.onFoeMove, frw: opts.frw, noRun: !!opts.noRun, diff: opts.diff ?? 1, top: opts.top ?? !!globalThis.gymAiTop?.() /* 전설 등급 체육관 = 2단계가 늘 1등 기술 */, fast: false, tapWake: null, out: null, used: new Set(), vs: new Set(), xr: {}, gmk: opts.gmk || null, gmkMe: opts.gmkMe || null, gmkE: opts.gmkE || null, gkOne: !!opts.gkOne, gmx: { p: 0, e: 0, p2: 0, e2: 0 }, gmBase: {}, bag: [...(opts.foe.bag ?? FOE_BAG[Math.min(2, opts.foe.hold ?? opts.diff ?? 1) | 0] ?? [])], lastIt: null, train: opts.train || null, xpm: opts.xpm ?? 1   /* v23.49 체육관 등급별 경험치 배율 (gym.js XP_M) */, wild: !!opts.wild, chain: !!opts.chain, wildSay: opts.foe.appear || '', ptyIt: opts.ptyIt || null   /* 수련탑: 교체 화면 줄마다 지닌 도구 */ };
  frHooks(btl); try { erHooks(btl); } catch (e) {} { const sd = btl.p2, cp = sd.choosePass.bind(sd); sd.choosePass = function () { if (this.__ip) { this.__ip = 0; this.choice.actions.push({ choice: 'pass' }); return true; } return cp(); }; } B.picks = [];
  const meF = GA.trOf().sex === 'f';
  const music = opts.music || 'train'; const winM = opts.win || (music === 'train' ? 'winTrain' : music === 'champ' ? 'winChamp' : music === 'tenno' ? 'winTenno' : 'winGym'); M('hold', [winM, ...(opts.gmk?.mega || opts.gmkMe?.mega ? ['shinka'] : []), ...(opts.gmk?.tera || opts.gmkMe?.tera ? ['teraSv'] : []), ...(opts.gmk?.dmax || opts.gmkMe?.dmax ? ['dmax'] : [])]);   /* v28.96 바로 틀 곡을 미리 받아 붙잡아 둠 (bgm.js hold) — 다이맥스 연출 시작하자마자 곡이 바뀌게 */   /* v16.89: 이름 있는 트레이너는 그 버전 승리 곡 (opts.win) */   // v16.88: 사천왕·챔피언은 그 승리 곡
  // 곡이 준비된 뒤에 연출 시작 (경완 2026-10-28 '시작 연출이랑 BGM 타이밍이 안 맞음'): 처음 만드는 곡이면 기다림, 최대 4초
  if (!opts.bgmKeep) await Promise.race([(async () => { try { await window.GymBGM?.play(music, { fade: .05 }); } catch (e) {} })(), wait(4000)]);   /* v24.14 수련탑: 같은 곡이면 이어지는 배틀에서 곡을 다시 틀지 않음 */
  const encDone = opts.chain ? () => {} : await encounter(opts);   /* v23.10 훈련하기: 다음 층은 배틀 화면 그대로 상대만 바뀜 */
  const dIn = opts.chain && el.classList.contains('dbl') !== !!opts.dbl;   /* 이어지는 층에서 한 마리↔두 마리 배틀 바뀜 → 자리 옮김을 미끄럽게 (gym.css .bt.dblIn) */
  el.classList.remove('off'); el.hidden = false; el.className = (opts.chain ? 'bt open' : 'bt intro now') + (opts.dbl ? ' dbl' : '') + (dIn ? ' dblIn' : ''); fit(); if (dIn) setTimeout(() => el?.classList.remove('dblIn'), 900);
  ['e', 'p'].forEach(k => { if (opts.pl) el.style.setProperty('--pl' + k, `url(${new URL(`${IMG}bt/pl_${k}_${opts.pl}.png`, location.href).href})`); else el.style.removeProperty('--pl' + k); });   /* v23.16 지형별 발판 (플래티넘, tools/gym/mkbattlebg.py) */
  { let tb = $b('.bt-tools'); if (opts.tools) { if (!tb) { tb = document.createElement('div'); tb.className = 'bt-tools'; el.appendChild(tb); } tb.innerHTML = opts.tools.map(([t], i) => `<button type="button" data-i="${i}">${t}</button>`).join(''); tb.hidden = false; tb.onclick = e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); tapSe(); opts.tools[+b.dataset.i]?.[1]?.(); }; } else if (tb) tb.hidden = true; }   /* v23.10 경완: 시험용 버튼은 배틀 화면 위 반투명 오버레이 */
  { let fb = $b('.bt-fl'); if (opts.badge) { if (!fb) { fb = document.createElement('div'); fb.className = 'bt-fl'; $b('.bt-top').appendChild(fb); } fb.innerHTML = opts.badge; fb.hidden = false; } else if (fb) fb.hidden = true; }   /* 훈련하기 층 표시 */
  { let fi = $b('.bt-its'); if (opts.items) { if (!fi) { fi = document.createElement('div'); fi.className = 'bt-its'; $b('.bt-bot').appendChild(fi); } fi.innerHTML = opts.items; fillTh(fi); fi.hidden = false; } else if (fi) fi.hidden = true; el.classList.toggle('has-its', !!opts.items && !!fi?.innerHTML.trim()); }   /* v24.73 수련탑 얻은 도구 아이콘 (좌상단, 포켓로그처럼) */   // className 을 새로 쓰면 mob·msgmid 가 지워져 대화창이 사라졌음 (경완 2026-10-27 '배틀 상태창이 없어졌네')
  $b('.bt-bg').style.backgroundImage = `url(${IMG}bt/bg_${opts.bg || 'in1'}.png)`; el.style.setProperty('--bgi', `url(${new URL(`${IMG}bt/bg_${opts.bg || 'in1'}.png`, location.href).href})`);   /* CSS 변수 속 주소는 gym.css 기준으로 풀려서 절대 주소로 */   /* 위 상태 막대 자리도 배틀 배경으로 채움 */
  // 지난 배틀의 away·back·throw 가 남아 있으면 트레이너가 미끄러져 들어오지 않고 제자리에 있었다 (경완 2026-10-28 '발판만 움직이고 캐릭터는 안 움직임')
  const trE = $b('.bt-tr.e'), trP = $b('.bt-tr.p'), uE = opts.wild ? '' : trSrc(opts.foe.tr), uP = opts.meBackUrl || `${IMG}trb/${meF ? 'pt_f' : 'pt_m'}.png`;
  trE.className = opts.chain && !opts.wild ? 'bt-tr e rin' : 'bt-tr e'; trP.className = 'bt-tr p';   /* v24.90 경완 '트레이너는 원래대로 왼쪽에서': 이어지는 층 트레이너는 처음부터 왼쪽 화면 밖(본가 등장과 같은 -256px)에 두고 미끄러져 들어옴 (제자리에 먼저 보였다가 튀던 것) */
  trE.style.cssText = ''; trE.style.backgroundImage = `url(${uE})`; trP.style.backgroundImage = `url(${uP})`; const trA = opts.wild ? null : trAni(trE, opts.foe.tr), uEp = trA ? `${IMG}dbk/tr/${trA[2]}.png` : uE; if (opts.wild) trE.style.visibility = 'hidden'; if (opts.chain) trP.style.visibility = 'hidden';   /* 야생은 상대 트레이너 없음 */
  B.trU = { e: uE, p: opts.meFrontUrl || `${IMG}tr/${meF ? 'pt_f' : 'pt_m'}.png` }; B.trBU = uP;   /* v21.89 DBK 기믹 장면의 트레이너 앞모습 */
  await Promise.race([Promise.all([uEp, uP].filter(Boolean).map(u => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = u; }))), wait(1200)]);   // 그림이 늦게 떠서 멈춰 보이지 않게 미리 받기
  /* v24.55 경완 '포켓몬 바뀔 때 내 포켓몬 사라지지 않게': 이어지는 층에서 같은 포켓몬이 그대로 나오면 발판 위에 둔 채로 (B.pG 그림, sendOut 이 다시 안 그림) */
  B.pG = {}; const keepP = s => { if (!opts.chain) return false; const m = monEl(s), A = my[s === 'p2' ? 1 : 0]; if (!A || !m._kp || m._kp !== kpKey(A) || !m.classList.contains('on') || m.classList.contains('faint') || (s === 'p2' && !opts.dbl)) return false; B.pG[s] = m._gif || '-'; return true; };   /* v27.89 경완 '다음 층 넘어갈 때 몬스터볼에 들어갔다가 나오는 연출이 반복': gif 주소가 아니라 같은 포켓몬인지로 (칸 그림 포켓몬은 _gif 가 없어 매 층 볼이 나왔음) */
  ['e', 'p'].forEach(s => { $b(`.bt-pty.${s}`).classList.remove('on'); const kp = s === 'p' && keepP(s); if (!kp) $b(SEL('hb', s)).classList.remove('on'); monEl(s).className = kp ? ['bt-mon p', ...['gf', 'pl2', 'fa'].filter(c => monEl(s).classList.contains(c)), 'on pre'].join(' ') : `bt-mon ${s}`; monEl(s).style.opacity = monEl(s).style.transition = ''; if (!kp) setSt(s, ''); });
  ['e2', 'p2'].forEach(s => { const kp = s === 'p2' && keepP(s); if (!kp) $b(SEL('hb', s)).classList.remove('on'); const m = monEl(s); m.className = kp ? ['bt-mon p s2', ...['gf', 'pl2', 'fa'].filter(c => m.classList.contains(c)), 'on pre'].join(' ') : `bt-mon ${s[0]} s2`; m.style.opacity = m.style.transition = ''; if (!kp) setSt(s, ''); });   /* v24.21 더블 배틀 두 번째 자리 */
  if (opts.chain) ['p', 'p2'].forEach((s, i) => { const pk = btl.p1.pokemon[i]; if (pk && $b(SEL('hb', s)).classList.contains('on')) setHp(s, pk.hp, pk.maxhp); });   /* v28.34 kept hb — 경완 '상처약 먹였는데 체력 올랐다가 다시 줄어들었다가 다시 올랐다가': 이어지는 층에 그대로 남은 체력 상자를 지난 층 체력 말고 고른 보상(상처약) 뒤 체력으로 바로 */
  if (opts.wild && !opts.chain && !opts.pre && foeT[0]) try {   /* v24.64 경완 '포켓몬 나오기 전에 보상 까고': 출발 선물(opts.pre)이 있으면 빈 발판에서 고르고, 야생은 그 뒤 오른쪽에서 들어옴 */ const A0 = foeT[0], m0 = monEl('e'); B.wG = A0.gif = await pickGif('e', A0); showMon('e', A0, false); m0.classList.add('on', 'wdk'); } catch (e) {}   /* v24.18 본가: 야생 포켓몬은 처음부터 발판 위(어둡게)에서 같이 미끄러져 옴 */
  $b('.bt-msg .t').textContent = ''; idlePanel(); wxSet(''); $b('.bt-terr').className = 'bt-terr'; $b('.bt-lvw').hidden = true; $b('.bt-shw').hidden = true;
  // 등장: 화면이 번쩍이며 가로줄로 열리고, 발판·트레이너가 양옆에서 미끄러져 들어온다
  M('sePrep', SE_BASE.map(n => 'DP_' + n)); if (opts.chain) { encDone(); await wait(350); if (!opts.wild && B) { void trE.offsetWidth; trE.classList.remove('rin'); se('SLIDEIN'); await wait(900); await trPlay(trE, trA); } }   /* v24.87 수련탑 트레이너 층: 화면 그대로 트레이너만 오른쪽에서 걸어 들어옴 */ else {   /* 이어지는 배틀은 여는 연출 없이 */ await wait(40); el.classList.add('now', 'open'); void el.offsetWidth; el.classList.remove('now'); encDone(); se('SLIDEIN');   // 배틀 화면은 바로 불투명하게 (서서히 나타나면 걷히는 전환 화면 사이로 체육관이 비쳤다, 경완 2026-10-28)
  await wait(900); el.classList.remove('intro'); await trPlay(trE, trA); }
  const foeNm = B.foeNm = opts.wild ? opts.foe.nm : `${opts.foe.cls} ${opts.foe.nm}`;
  if (opts.pre && B) try { await opts.pre({ msg, msgTap, choose: trChoose, pickMon: trPickMon, se }); } catch (e) { console.error(e); }
  if (opts.pre) { if (opts.twRe) Object.assign(opts, opts.twRe()); twAp();   /* 출발 선물 뒤: 고른 도구를 이 층 배틀에도 */
    btl.p1.pokemon.forEach((pk, i) => { const A = my[i], it = A && gm(boxOf(A.pid))?.it || ''; if (!A || it === (A.it || '')) return; A.it = it; const d = it && btl.dex.items.get(it), id = d && (HOLD[it] || d.megaStone || d.zMove) ? d.id : ''; pk.item = id; pk.itemState = { id, target: pk }; if (pk.set) pk.set.item = d?.name || ''; }); }
  if (!opts.wild) { tray(); await msg(`${iga(foeNm)} 승부를 걸어왔다!`, 900); }
  my.forEach(o => gifLoad(gifUrl(o.sp, true, o.shiny, o.g === 'F', o.fm))); foeT.forEach(o => gifLoad(gifUrl(o.sp, false, o.shiny, o.g === 'F')));   // 미리 받기
  btl.makeChoices('default', 'default');   // 팀 미리보기: 라인업 순서 그대로
  if (opts.chain && TW_BST) ['p', 'p2'].forEach((s, i) => { const pk = btl.p1.active[i], A = my[i], v = A && Object.values(TW_BST).find(x => x.pid === A.pid); if (!v || !pk || !B?.pG?.[s]) return;   /* 자리 말고 포켓몬으로 찾음 (더블 오른쪽에 있던 포켓몬이 다음 층 왼쪽에 나와도) */ for (const k in v.b) pk.boosts[k] = v.b[k]; });   /* 이어지는 층: 발판에 그대로 둔 포켓몬(keepP)만 랭크 이어 받음, 'turn' 줄에서 딱지도 그려짐 */
  TW_BST = null;
  if (opts.xit) try { xitStart(btl); } catch (e) { console.error(e); }
  try { await play(); } catch (e) { console.error(e); if (B) B.err = e; try { window.pkErr?.('battle: ' + (e?.message || e), e?.stack); } catch (e2) {} }
  const won = btl.winner === '관장', out = B?.out, cut = !btl.ended && out !== 'quit';   /* 오류로 중간에 멈춘 배틀은 없던 배틀 (경완 2026-11-04 '질 상황이 아니었는데 진 걸로') */
  try { if (won && B) ['p', 'p2'].forEach((s, i) => { const pk = btl.p1.active[i], A = pk && !pk.fainted && B.my[B.o.p.indexOf(pk)]; if (!A) return; const b = {}; let n = 0; for (const k in pk.boosts) if (pk.boosts[k]) { b[k] = pk.boosts[k]; n++; } if (n) (TW_BST = TW_BST || {})[s] = { pid: A.pid, b }; }); } catch (e) {}   /* 다음 층에 넘길 랭크 */
  try { blogSave(opts, my, foeT, won, out || (cut ? 'cut' : undefined)); } catch (e) {}
  try { if (!cut) erEnd(); } catch (e) {}
  try { if (B && !B.practice && !B.train && !cut && out !== 'quit') { frBattle(won); wsBattle(won); } } catch (e) { console.error(e); }
  if (cut) try { const er = B?.err; window.pkErrRep?.('battle: ' + (er ? er.message || er : '고를 것이 없어 멈춤'), er?.stack || '', { foe: B?.foeNm || '', blog: S.gym?.blog?.[0] }); } catch (e) {}   /* 오류 창이 뜬 배틀은 서버로 보고 → 자동으로 고침 (경완 2026-11-04) */
  if (B) {
    if (cut) await msgTap('배틀이 중간에 멈췄다!');
    else if (out !== 'quit') {
      if (opts.wild) { if (won && !opts.noWin) M('play', winM, { fade: .05 }); } else {   /* v24.14 경완 '쓰러질 때마다 승리 소리 말고 BGM 계속' */   /* v23.10 야생: 트레이너 말 없이 이긴 곡만 */
      { const L = (B.dbl ? ['e', 'e2'] : ['e']).map(monEl).filter(fe => fe && getComputedStyle(fe).opacity !== '0'); L.forEach(fe => { fe.style.transition = 'opacity .35s'; fe.style.opacity = '0'; }); if (L.length) await wait(380); }   /* v26.47 경완 '더블 배틀 끝나고 상대 트레이너 나올 때 포켓몬 두마리 다 들어가게': 두 번째 자리(e2)도 같이 */   /* v18.09 경완 '승부 끝나고 스프라이트 겹쳐 보임': 진 승부는 상대 포켓몬이 남아 있어 다시 나온 트레이너와 겹쳤다 → 포켓몬을 먼저 들여보냄 */
      for (const s of Object.keys(B.gmx || {})) { const X = B.act?.[s]; if (!B.gmx[s] || !X || X.fnt) continue; B.gmx[s] = 0; if (X.fm0 != null) { X.fm = X.fm0; X.fm0 = null; X.gif = await pickGif(s, X); } await gmFx(s, X, 'undmax'); await msg(`${s[0] === 'p' ? eun(X.nm) : '상대 ' + eun(X.nm)} 원래대로 돌아왔다!`); }   /* 경완 '다이맥스 상태에서 이겼을 때 … 원래 크기로 돌아와서 원래대로 배틀 엔딩 진행': 승부가 끝날 때 다이맥스가 남아 있으면 풀고(화면도 원래대로) 트레이너가 들어옴 */
      $b('.bt-tr.e').classList.add('back');
      if (won) { M('play', winM, { fade: .05 }); await msgTap(`${wa(foeNm)}의 승부에서 이겼다!`); }   /* v18.10 경완: 졌을 땐 원래대로 끝 곡 없음 */
      else await msgTap('승부에서 졌다…');
      let ln = opts.foe.say?.[won ? 'win' : 'lose']; if (typeof ln === 'function') try { const al = s => (B.btl?.[s]?.pokemon || []).filter(q => !q.fainted && q.hp > 0).length, fn = s => (B.btl?.[s]?.pokemon || []).filter(q => q.fainted || q.hp <= 0).length; ln = ln({ my: al('p1'), fo: al('p2'), myF: fn('p1'), foF: fn('p2'), turns: B.btl?.turn | 0 }); } catch (e) { ln = ''; }   /* v26.79 대사가 함수면 배틀 결과(남은 마리·턴)로 고름 (gym.js sitSay) */ if (ln && B) await msgTap(ln);   // 상대 한마디 (본가처럼 다시 나와서)
      // 보상 (경완 2026-10-28): 한마디 뒤 골드·평판
      const W = opts.rew; if (W && B) { if (won) { await msgTap(`${W.g.toLocaleString()}G를 받았다!`); if (W.r) await msgTap(`체육관 평판이 ${W.r} 올랐다!`); } else if (W.rl) await msgTap(`체육관 평판이 ${-W.rl} 깎였다…`); }
      }
    }
  }
  /* v21.51 경완 '배틀에서 진화하는 애들은 배틀에서 바로 진화': 배틀 기록 조건(EVX b)이 막 채워진 포켓몬은 승부가 끝나자마자 진화 연출 → 배틀 화면의 내 포켓몬도 새 모습으로 */
  if (B && !B.practice && !B.train && !cut && out !== 'quit') { const L = (B.my || []).map((e, i) => ({ i, P: GA.boxOf?.(e.pid) })).filter(x => x.P && GA.evoBtl?.(x.P));
    if (L.length) { M('stop', .8); for (const x of L) { try { await GA.evoRun(x.P); } catch (e) { console.error(e); } const P = x.P, A = { ...B.my[x.i], sp: P.sp, fm: P.fm }; B.my[x.i] = A;
      if (btl.p1.active[0] === B.o.p[x.i] && !B.o.p[x.i].fainted) { const fe = monEl('p'); fe.style.transition = ''; fe.style.opacity = ''; A.gif = await pickGif('p', A); showMon('p', A); await wait(1100); } } } }
  if (monSnap) S.gym.mon = JSON.parse(monSnap);
  /* v23.10 훈련하기: 끝난 뒤 남은 체력(hp)·보급 고르기(opts.post). post 가 true 면 배틀 화면을 닫지 않고 다음 층으로 */
  const hpNow = {}; if (B) B.o.p.forEach((pk, i) => { const e = B.my[i]; if (e) hpNow[e.pid] = pk.fainted || pk.hp <= 0 ? 0 : pk.hp / pk.maxhp; });
  if (opts.post && B) lowHp(false);   /* v28.35 배틀이 끝난 뒤(보상 고르기·그만두기 문구) 체력 경고음 멈춤 — 다음 층은 체력 상자를 다시 그릴 때 다시 판단 */
  let keep = false; if (opts.post && B && !cut) try { keep = !!(await opts.post({ won, quit: out === 'quit', hp: hpNow, my: B.my, act: [B.act.p, B.act.p2].find(a => a && !a.fnt)?.pid || null, act2: [B.act.p, B.act.p2].filter(a => a && !a.fnt)[1]?.pid || null, hbSet: async (pid, hp, mhp) => { for (const s of ['p', 'p2']) { const A = B?.act?.[s]; if (!A || A.pid !== pid || A.fnt || !$b(SEL('hb', s)).classList.contains('on')) continue; A.mhp = mhp; setHp(s, A.hp, mhp); if (Math.round(A.hp) !== hp) await drainHp(s, A, hp); } } /* 경완 '교체창 체력이랑 체력박스 체력이랑 다른 이유': 층 사이 회복·노력치로 오른 최대 HP·보상 도구를 발판 위 체력 상자에도 */, msg, msgTap, choose: trChoose, pickMon: trPickMon, se })); } catch (e) { console.error(e); }
  if (!keep) { const tb = $b('.bt-tools'); if (tb) tb.hidden = true; }
  if (keep && B) { lowHp(false); const res = { won, cut, quit: false, turns: btl.turn, my: B.my, hp: hpNow, keep: true }; B = null; return res; }
  lowHp(false); M('hold', []); M('play', 'gym', { fade: 1.2 });
  // 끝나면 까맣게 어두워졌다가 체육관이 밝아지며 돌아온다 (본가처럼, 경완 2026-10-28)
  const fd = document.createElement('i'); fd.className = 'bt-fade'; (el.parentElement || document.body).appendChild(fd); void fd.offsetWidth; fd.classList.add('on'); await wait(420);
  el.classList.add('off'); el.hidden = true; await wait(120); fd.classList.remove('on'); setTimeout(() => fd.remove(), 800); await wait(650); const res = { won: won && !cut, cut, quit: out === 'quit', hp: hpNow, turns: btl.turn, my: B?.my, used: [...(B?.used || [])], mg: (btl?.p1?.pokemon || []).some(p => /mega/i.test(p?.species?.forme || '')), zu: !!B?.zUseP, dm: !!btl?.p1?.dynamaxUsed, xr: B?.xr || {}, eg: B?.egUp || [] }; B = null; return res;
}

// 쇼다운 기록을 한 줄씩 읽어 화면에 보여 준다. 고를 차례가 오면 아래 화면 메뉴
async function play() {
  const btl = B.btl;
  for (;;) {
    await readLog();
    if (!B || btl.ended) return;
    const r1 = btl.p1.activeRequest, r2 = btl.p2.activeRequest;
    let c1 = null;
    if (r1 && !r1.wait) { c1 = await (B.dbl ? chooseD(r1) : choose(r1)); if (!B) return; if (c1 === 'skip' || c1 === 'caught') { B.skipNow = 0; idlePanel(); btl.win('p1'); await readLog(); return; } if (c1 === 'quit') { B.out = 'quit'; btl.choose('p1', 'forfeit'); await readLog(); return; } }
    let c2 = null; if (r2 && !r2.wait) { const it = !B.dbl && aiItem(btl); if (it) { foeUseItem(btl, it); btl.p2.__ip = 1; c2 = 'pass'; } else c2 = B.dbl ? aiD(btl, B.diff) : aiGmk(btl, aiChoice(btl, B.diff)); }
    if (!B.dbl && c2 && !c1 && r2.forceSwitch && btl.p2.active[0]?.fainted && /^switch/.test(c2)) { await shiftAsk(c2); if (!B) return; }
    idlePanel();
    if (B.picks) B.picks.push([btl.turn, c1 || '', c2 || '']);   // 배틀 기록: 이 턴에 관장이 고른 것·상대 AI 가 고른 것
    if (B.dbl) { c1 = maxTg(btl, 'p1', c1); c2 = maxTg(btl, 'p2', c2); }
    if (c1 && c2) btl.makeChoices(c1, c2); else if (c1) btl.choose('p1', c1); else if (c2) btl.choose('p2', c2); else return;
  }
}
/* v27.40 경완 '지금 배틀 오류 계속 생기는데 왜 그런지 봐줘': 더블 배틀에서 다이맥스(·Z기술)하면 지진 같은 여럿 맞히는 기술도 한 마리만 맞히는 기술(다이맥스 기술)이 되어 대상이 꼭 있어야 하는데,
   상대 AI·내 선택이 대상 없이 'move 2 dynamax' 를 보내 쇼다운이 'Earthquake needs a target' → 'Not all choices done' 으로 배틀이 멈췄다 (다이맥스한 다음 턴들도 같음). 대상이 빠졌으면 쓰러지지 않은 상대 중 체력 비율이 가장 낮은 쪽으로 채운다 */
function maxTg(btl, sid, c) { if (!c || !/move/.test(c)) return c; const side = btl[sid], foe = btl[sid === 'p1' ? 'p2' : 'p1'], R = side.activeRequest;
  return c.split(', ').map((p, k) => { const m = /^move (\d+)(?: (-?\d+))?((?: \w+)*)$/.exec(p); if (!m || m[2]) return p; const me = side.active[k], g = m[3] || '', id = R?.active?.[k]?.moves?.[+m[1] - 1]?.id; if (!me || !id) return p;
    const md = PSim.Dex.moves.get(id); if (md.category === 'Status' || !(/dynamax|zmove/.test(g) || me.volatiles?.dynamax)) return p;
    const L = foe.active.map((q, i) => ({ q, n: i + 1 })).filter(x => x.q && !x.q.fainted).sort((a, b) => a.q.hp / a.q.maxhp - b.q.hp / b.q.maxhp); return L.length ? `move ${m[1]} ${L[0].n}${g}` : p; }).join(', '); }
// 교체 룰 (본가 기본): 상대가 쓰러진 포켓몬 대신 다음을 내보내기 전에 '포켓몬을 바꾸겠습니까?' (경완 2026-10-29). 바꾸면 내 쪽이 먼저 나온다
async function shiftAsk(c2) {
  const btl = B.btl, me = btl.p1.active[0];
  if (!me || me.fainted || !btl.p1.pokemon.some(p => !p.fainted && !p.isActive)) return;
  const nx = btl.p2.pokemon[+c2.split(' ')[1] - 1], nm = B.foe[B.o.e.indexOf(nx)]?.nm || nx?.name || '';
  await msg(`${eun(B.foeNm)} ${eul(nm)} 내보내려 하고 있다!`, 0);
  if (!await yesNo('포켓몬을 바꾸겠습니까?')) return;
  const i = await partyPanel({ side: btl.p1.getRequestData() }, false); if (i == null || !B) return;
  const pk = btl.p1.pokemon[i]; if (!pk || pk.fainted || pk.isActive) return;
  btl.actions.switchIn(pk, 0); btl.queue.list = btl.queue.list.filter(x => !(x.choice === 'runSwitch' && x.pokemon === pk)); btl.actions.runSwitch(pk);
  await readLog();
}
async function choose(req) {
  const A = B.act.p;
  B.passP = 0;
  if (req.forceSwitch) { await msg(`다음 포켓몬을 골라 주세요.`, 0); const i = await partyPanel(req, true); return 'switch ' + (i + 1); }
  { const M = req.active?.[0]?.moves || []; if (M.length === 1 && M[0].pp == null) return 'move 1'; }   // 꽃잎댄스·역린 같은 연속 공격, 반동으로 쉬기: 본가처럼 고르지 않고 바로 (경완 2026-11-02 'PP undefined')
  B.gkUsed = null;   /* 이번 턴에 고른 기믹: 그 턴 메시지 동안은 바탕색 유지, 다음 턴엔 지금 포켓몬 모습으로 (경완 2026-11-12) */
  for (;;) {
    const a = await mainPanel(A); if (B) B.mainRes = null; if (a === 'skip') return 'skip';
    if (a === 'fight') { if (req.active[0].moves.every(m => m.disabled || m.pp <= 0)) return 'move 1'; B.gkSel = null; const i = await movePanel(req); if (i == null) continue; B.gmBase.p = req.active[0].moves[i]?.id; { const g = B.gkSel; B.gkSel = null; B.gkUsed = g; if (g && B.gkOne) B.gkOneP = 1; return 'move ' + (i + 1) + (g ? ' ' + g.replace(/^mega[xy]$/, m => m === 'megax' ? 'megax' : 'megay') : ''); } }   /* 고른 기믹은 이 턴에만: 남아 있으면 교체 뒤에도 메가 바탕색이 남음 (경완 2026-11-12) */
    if (a === 'mon') { const i = await partyPanel(req, false); if (i == null) continue; if (req.active[0].trapped || B.btl.p1.active[0]?.trapped) { await msg(`${eun(A.nm)} 교체할 수 없다!`); continue; }   /* 그림자밟기처럼 아직 안 드러난 특성으로 묶이면 요청엔 maybeTrapped 만 와서 교체를 보냈다가 배틀이 멈췄음 (경완 2026-11-04) */ return 'switch ' + (i + 1); }
    if (a === 'info') { await battlerInfo(); continue; }
    if (a === 'bag') { if (B.train && !B.wild) { await trBall(1); continue; }   /* v24.87 수련탑 트레이너 층 → v28.38 볼을 던지면 쳐내고 도둑 대사 */ if (B.train?.balls) { const r = await trBall(); if (r === true) return 'caught'; if (r === 'miss') { B.passP = 1; const M = req.active[0].moves, k = M.findIndex(m => !m.disabled && m.pp > 0); return 'move ' + (k < 0 ? 1 : k + 1); } continue; }   /* 놓치면 본가처럼 턴이 넘어감 (상대만 움직임) */ await msg('체육관 배틀에서는 가방을 쓸 수 없다!'); continue; }
    if (a === 'run') { if (B.noRun) { await msg('안 돼! 승부 도중에\n상대에게 등을 보일 수는 없어!'); continue; } if (await yesNo(B.train ? '수련탑 도전을 그만두고 나갈까요?<br>여기까지 보상은 받고,<br>다음에 이 층부터 이어 할 수 있어요.' : B.practice ? '연습 배틀을 그만둘까요?' : '기권할까요? 진 것으로 처리돼요.')) return 'quit'; continue; }
  }
}
/* v24.21 경완 '수련탑 더블 배틀': 내 두 마리를 차례로 고르기 (기술 → 목표), 쓰러지면 빈 자리마다 다음 포켓몬 */
const NEED_T = new Set(['normal', 'any', 'adjacentFoe', 'adjacentAlly', 'adjacentAllyOrSelf']);
/* v25.05 경완 '응 그렇게 해줘' (범위 기술도 본가처럼): 상대 전체·자기 말고 전부 맞히는 기술은 같은 화면에 맞을 칸을 다 켜서 보여 주고, 켜진 칸 아무거나 누르면 씀 */
const SPREAD_T = new Set(['allAdjacentFoes', 'allAdjacent']);
function tgtPick(tg, me) {
  const L = [['e', 1], ['e2', 2], ['p', -1], ['p2', -2]], alive = s => B.act[s] && !B.act[s].fnt, sp = SPREAD_T.has(tg);
  const ok = ([k]) => alive(k) && (tg === 'adjacentAlly' ? k[0] === 'p' && k !== me : tg === 'adjacentAllyOrSelf' ? k[0] === 'p' : tg === 'adjacentFoe' || tg === 'allAdjacentFoes' ? k[0] === 'e' : k !== me);
  const C = L.filter(ok); if (sp ? !C.length : C.length <= 1) return Promise.resolve(sp ? '' : C[0] ? C[0][1] : '');
  /* v25.03 경완 '더블 배틀 누구에게 쓸까? 도 수련탑에서 도구 누구에게 쓸까? 화면처럼 버튼 구성' → trPickMon 과 같은 .pty 칸 (그림·이름·성별·타입·Lv·체력), 왼쪽 위 딱지 상대/같은 편/자기 자신 */
  return new Promise(async res => { await msg(sp ? (C.length < 2 ? '쓸까?' : tg === 'allAdjacentFoes' ? '상대 모두에게 쓸까?' : '모두에게 쓸까?') : '누구에게 쓸까?', 0);   /* v25.07 경완 '상대방 둘 한테만 쓰는 기술은 상대 모두에게 쓸까?' */
    const bt = ([k, n]) => { const X = B.act[k], on = C.some(c => c[0] === k), P = k[0] === 'p' && X ? boxOf(X.pid) : null; if (!X) return `<button class="pty tg-p off" disabled><b>—</b></button>`;
      const r = X.mhp ? X.hp / X.mhp : 0, g = X.g === 'M' || X.g === 'F' ? X.g : '';
      return `<button class="pty tg-p ${k[0]}${X.fnt ? ' fnt' : ''}${on ? '' : ' off'}" data-n="${n}" ${on ? '' : 'disabled'}>${P ? thumb(P) : `<img alt="" data-sp="${X.tsp || X.sp}">`}<b>${esc(X.nm || '')}${g ? `<i class="sx ${g}"></i>` : ''}</b><span class="pty-ty">${(SPECIES[X.tsp || X.sp]?.t || []).map(t => tyI(t)).join('')}<span class="lv">Lv${X.lv}</span></span><i class="hp"><i class="${hpCol(r)}" style="width:${r * 100}%"></i></i><span class="hpn">${X.fnt ? '기절' : k[0] === 'p' ? `${X.hp}/${X.mhp}` : Math.ceil(r * 100) + '%'}</span></button>`; };
    const p = panel(`<div class="bp-party bp-tgp${sp ? ' tg-all' : ''}">${[L[0], L[1], L[2], L[3]].map(bt).join('')}<button class="bb cancel" data-x><span>그만두기</span></button>${sp ? '<button class="bb tg-go" data-go><span>쓰기</span></button>' : ''}</div>`); fillTh(p);   /* v25.11 경완 '모두에게 쓸까? 화면에서 그만두기 버튼 오른쪽에 쓰기 버튼' */
        p.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; tapSe(); if (b.hasAttribute('data-x')) return res(null); res(sp ? '' : +b.dataset.n); }; });   /* 쓰기(data-go)·켜진 칸 모두 = 씀 */
}
async function chooseD(req) {
  B.passP = 0;
  if (req.forceSwitch) { const out = [], used = [];
    for (let k = 0; k < req.forceSwitch.length; k++) { if (!req.forceSwitch[k]) { out.push('pass'); continue; }
      if (!req.side.pokemon.some((m, i) => !m.active && !/fnt/.test(m.condition) && !used.includes(i))) { out.push('pass'); continue; }
      await msg('다음 포켓몬을 골라 주세요.', 0); const i = await partyPanel(req, true, used); used.push(i); out.push('switch ' + (i + 1)); }
    return out.join(', '); }
  const S2 = ['p', 'p2'], ch = [], used = []; B.gkTurn = []; B.gkUsed = null;
  for (let k = 0; k < req.active.length; k++) {
    const R = req.active[k], X = B.act[S2[k]];
    if (!X || X.fnt || /fnt/.test(req.side.pokemon[k]?.condition || '')) { ch.push('pass'); continue; }
    if (R.moves.length === 1 && R.moves[0].pp == null) { ch.push('move 1'); continue; }
    for (;;) {
      const a = await mainPanel(X); if (B) B.mainRes = null; if (a === 'skip') return 'skip';
      if (a === 'fight') { if (R.moves.every(m => m.disabled || m.pp <= 0)) { ch.push('move 1'); break; } let i, n; for (;;) { B.gkSel = null; i = await movePanel(req, k); if (i == null) break;
          const md = PSim.Dex.moves.get(R.moves[i].id), mx = md?.category !== 'Status' && (/^(dynamax|zmove)$/.test(B.gkSel || '') || B.btl.p1.active[k]?.volatiles?.dynamax), tg = mx ? 'adjacentFoe' : R.moves[i].target || md?.target; n = NEED_T.has(tg) || SPREAD_T.has(tg) ? await tgtPick(tg, S2[k]) : ''; if (n !== null) break; $b('.bt-msg .t').textContent = `${X.nm}${jong(X.nm) ? '은' : '는'} 무엇을 할까?`; }   /* v25.07 경완 '그만두기 하면 다시 기술 선택 화면으로' */
        if (i == null) { B.gkSel = null; continue; }
        { const g = B.gkSel; B.gkSel = null; B.gmBase[S2[k]] = R.moves[i]?.id; if (g) { B.gkTurn.push(g.replace(/^mega[xy]$/, 'mega')); if (!k) B.gkUsed = g; if (B.gkOne) B.gkOneP = 1; }   /* v26.43 경완 '더블 배틀에서 왜 메가진화 안함': 고른 기믹을 그 자리 기술에 붙임 */
          ch.push('move ' + (i + 1) + (n !== '' ? ' ' + n : '') + (g ? ' ' + g : '')); } break; }
      if (a === 'mon') { const i = await partyPanel(req, false, used); if (i == null) continue; if (R.trapped || B.btl.p1.active[k]?.trapped) { await msg(`${eun(X.nm)} 교체할 수 없다!`); continue; } used.push(i); ch.push('switch ' + (i + 1)); break; }
      if (a === 'info') { await battlerInfo(); continue; }
      if (a === 'bag') { if (B.train && !B.wild) { await trBall(1); continue; }   /* v24.87 수련탑 트레이너 층 → v28.38 볼을 던지면 쳐내고 도둑 대사 */ if (B.train?.balls) { const two = ['e', 'e2'].filter(q => B.act[q] && !B.act[q].fnt).length > 1; if (two) { await msg('야생 포켓몬이 둘이라\n볼을 던질 틈이 없다!'); continue; }
          const r = await trBall(); if (r === true) return 'caught'; if (r === 'miss') { B.passP = B.btl.p1.active[k]; const k2 = R.moves.findIndex(m => !m.disabled && m.pp > 0); ch.push('move ' + (k2 < 0 ? 1 : k2 + 1)); break; } continue; }
        await msg('체육관 배틀에서는 가방을 쓸 수 없다!'); continue; }
      if (a === 'run') { if (B.noRun) { await msg('안 돼! 승부 도중에\n상대에게 등을 보일 수는 없어!'); continue; } if (await yesNo(B.train ? '수련탑 도전을 그만두고 나갈까요?<br>여기까지 보상은 받고,<br>다음에 이 층부터 이어 할 수 있어요.' : B.practice ? '연습 배틀을 그만둘까요?' : '기권할까요? 진 것으로 처리돼요.')) return 'quit'; continue; }
    }
  }
  return ch.join(', ');
}
/* v24.21 더블 상대 AI: 자리마다 기술 × 목표를 어림 점수로 (상성·자속·명중·남은 체력), 광역기는 상대 둘 합 ×0.75 · 같은 편까지 맞히는 기술(지진 등)은 같은 편 몫을 뺌 */
/* v24.99 경완 '더블 배틀 난이도 정하는 것도 포켓로그나 외부 저장소 코드 참고해줘야할듯': 포켓로그 EnemyPokemon.getNextMove·getNextTargets(SMART) 규칙만 따옴 (코드는 안 가져옴).
   ① 쓰러뜨릴 수 있는 공격이 있으면 그 기술들만 본다 ② 점수 = 어림 피해 비율 × (상성·자속은 피해식 안에), 모두 맞히는 기술은 상대 둘 합 ×.75 − 같은 편 피해 ×1.2
   ③ 대상은 1등 점수의 절반 이상인 대상들 중 점수 비례로 고름 ④ 기술 고르기: 쉬움 = 포켓로그 SMART_RANDOM(5/8 1등, 아니면 다음), 보통 = SMART(다음 기술 점수 비율×50% 확률로 넘어감), 어려움 = 늘 1등 */
function aiD(btl, diff) {
  const side = btl.p2, req = side.activeRequest; if (!req || req.wait) return null; aiSee(btl);
  const st = (p, k) => { const b = p.boosts?.[k] || 0; let v = (p.storedStats?.[k] || 100) * (b >= 0 ? (2 + b) / 2 : 2 / (2 - b)); if (k === 'spe' && p.status === 'par') v /= 2; if (k === 'atk' && p.status === 'brn') v /= 2; return v; };
  const hasT = (p, t) => (p.types || p.species?.types || []).includes(t);
  const dmg = (a, d, m) => aiDmg(btl, a, d, m, st, diff > 0);
  const foes = btl.p1.active.map((q, i) => ({ q, n: i + 1 })).filter(x => x.q && !x.q.fainted);
  if (req.forceSwitch) { const used = []; return req.forceSwitch.map(f => { if (!f) return 'pass'; const o = req.side.pokemon.map((q, i) => ({ q, i, mon: side.pokemon[i] })).filter(x => !x.q.active && !/fnt/.test(x.q.condition) && !used.includes(x.i)); if (!o.length) return 'pass';
    const fit = x => diff ? foes.reduce((a, F) => a + Math.min(1.2, Math.max(0, ...(x.mon.moveSlots || []).filter(y => y.pp > 0).map(y => dmg(x.mon, F.q, btl.dex.moves.get(y.id)))) / Math.max(1, F.q.hp)), 0) + Math.random() * .15 : Math.random();
    const x = o.sort((a, b) => fit(b) - fit(a))[0]; used.push(x.i); return 'switch ' + (x.i + 1); }).join(', '); }
  const tk = [], kod = {};   /* v28.63 경완 '…ai가 멍청한 부분이 어디 있는지 검토해줘봐': 같은 편이 이번 턴에 쓰러뜨릴 상대는 겹쳐 때리지 않음 (kod) */
  return req.active.map((R, k) => aiGmk(btl, aiD1(R, k), k, tk)).join(', ');
  function aiD1(R, k) { const me = side.active[k]; if (!me || me.fainted || /fnt/.test(req.side.pokemon[k]?.condition || '')) return 'pass';
    if (R.moves.length === 1 && R.moves[0].pp == null) return 'move 1';
    const mv0 = R.moves.map((m, i) => ({ m, i })).filter(o => !o.m.disabled && o.m.pp > 0); if (!mv0.length) return 'move 1'; const mvOk = mv0.filter(o => { const m = btl.dex.moves.get(o.m.id); return !foes.length || !foes.every(F => aiNoGo(btl, me, F.q, m)); }), mv = mvOk.length ? mvOk : mv0;
    const al = side.active[1 - k], alOk = al && !al.fainted, mHp = me.hp / me.maxhp, foeHit = Math.max(0, ...foes.map(F => Math.max(0, ...(F.q.moveSlots || []).filter(y => y.pp > 0).map(y => dmg(F.q, me, btl.dex.moves.get(y.id)))))) / Math.max(1, me.hp);
    const opts = [];   /* { o: 기술, T: [대상 번호, 점수][], ko } */
    for (const o of mv) { const m = btl.dex.moves.get(o.m.id), tg = o.m.target || m.target;
      if (m.category === 'Status') { if (tg === 'adjacentAlly') { if (m.id === 'helpinghand' && alOk) opts.push({ o, T: [[-(2 - k), .35]] }); continue; }   /* 같은 편 자리 = 쇼다운 음수 대상 */
        let v = .08; const sb = m.boosts && m.target === 'self' ? m.boosts : null, F0 = foes[0]?.q, sv = diff && F0 ? aiStat(btl, me, F0, m, { fast: st(me, 'spe') >= st(F0, 'spe'), inDanger: foeHit >= 1, foeHit }) : null;
        if (sv != null) v = sv;
        else if (sb) { const up = Object.entries(sb).filter(([, x]) => x > 0), cur = Math.max(...up.map(([q]) => me.boosts?.[q] || 0), 0); if (up.length && cur < 2 && mHp > .6 && foeHit < .4) v = .55 - cur * .2; }
        else if (m.id === 'protect' || m.id === 'detect') v = foeHit > .6 ? .3 : .05;
        else if (m.id === 'followme' || m.id === 'ragepowder') v = alOk && mHp > .5 ? .3 : 0;
        else if (m.heal || /^(roost|synthesis|moonlight|morningsun)$/.test(m.id)) v = mHp < .45 ? .65 : 0;
        else if (m.status) { const T = foes.filter(F => !F.q.status && F.q.hp / F.q.maxhp > .4 && !aiNoGo(btl, me, F.q, m)).map(F => [F.n, m.status === 'slp' ? .7 : .45]); if (T.length) opts.push({ o, T: NEED_T.has(tg) ? T : [['', T[0][1]]] }); continue; }
        if (m.accuracy !== true) v *= m.accuracy / 100; opts.push({ o, T: [[NEED_T.has(tg) && tg !== 'adjacentAllyOrSelf' ? pick(foes)?.n || '' : '', v]] }); continue; }
      const r = F => { if (diff && kod[F.n]) return .05; const dd = dmg(me, F.q, m); return Math.min(1, dd / Math.max(1, F.q.hp)) + (dd >= F.q.hp ? 1 + (m.priority > 0 ? .3 : 0) : dd > 0 && diff ? aiSec(btl, me, F.q, m, { fast: st(me, 'spe') >= st(F.q, 'spe') }) : 0); };
      if (tg === 'allAdjacentFoes' || tg === 'allAdjacent') { let v = foes.reduce((a, F) => a + r(F), 0) * .75; if (tg === 'allAdjacent' && alOk) v -= Math.min(1, dmg(me, al, m) / Math.max(1, al.hp)) * 1.2 + (dmg(me, al, m) >= al.hp ? 1 : 0); opts.push({ o, T: [['', v]], ko: foes.some(F => dmg(me, F.q, m) >= F.q.hp) }); }
      else if (NEED_T.has(tg)) opts.push({ o, T: foes.map(F => [F.n, r(F)]), ko: foes.some(F => dmg(me, F.q, m) >= F.q.hp) });
      else opts.push({ o, T: [['', foes[0] ? r(foes[0]) : 0]] }); }
    if (!opts.length) return 'move ' + (mv[0].i + 1);
    const pool = diff && opts.some(x => x.ko) ? opts.filter(x => x.ko) : opts;   /* ① 쓰러뜨릴 기술이 있으면 그것만 */
    const sc = pool.map(x => { const T = x.T.slice().sort((a, b) => b[1] - a[1]), top = T[0][1]; let C = T.filter(t => t[1] >= top / 2); if (!C.length) C = [T[0]];   /* ③ 1등 절반 이상만, 점수 비례 */
      let u = Math.random() * C.reduce((a, t) => a + Math.max(.01, t[1]), 0), t = C[0]; for (const c of C) { u -= Math.max(.01, c[1]); if (u <= 0) { t = c; break; } }
      return { o: x.o, n: t[0], s: top * rnd(.95, 1.05) }; }).sort((a, b) => b.s - a.s);
    let c = 0;   /* ④ */
    if (diff === 0) while (c < sc.length - 1 && Math.random() >= 5 / 8) c++;
    else if (diff === 1 || !B?.top && !B?.train) while (c < sc.length - 1 && sc[c].s > 0 && sc[c + 1].s > 0 && Math.random() < sc[c + 1].s / sc[c].s * .5) c++;
    if (diff && sc[c].n > 0) { const F = foes.find(x => x.n === sc[c].n), m = btl.dex.moves.get(sc[c].o.m.id); if (F && m.category !== 'Status' && dmg(me, F.q, m) >= F.q.hp) kod[F.n] = 1; }
    return 'move ' + (sc[c].o.i + 1) + (sc[c].n ? ' ' + sc[c].n : '');
  }
}
// 이름표 "p1a: 피카츄" → 편
const sideOf = id => (id.startsWith('p1') ? 'p' : 'e') + (id[2] === 'b' ? '2' : '');   /* v24.21 더블: p1b·p2b = 두 번째 자리 */
const nmIn = (id) => id.replace(/^p\d[ab]?: /, '');
const who = id => (sideOf(id)[0] === 'e' ? '상대 ' : '') + nmIn(id);
function partyIdx(side, line) {
  const L = B.o[side[0]], nm = nmIn(line[2]), spn = line[3].split(',')[0], on = [side[0], side[0] + '2'].map(k => B.act[k]?.pk);
  const k = L.findIndex(p => p.name === nm && p.species.name === spn && !p.fainted && !on.includes(p));
  return k >= 0 ? k : L.findIndex(p => p.name === nm);
}
// 맞는 소리는 효과(굉장/별로)에 따라 다르다: 이어지는 줄을 미리 본다
function effAhead(id) { const L = B.btl.log; for (let k = B.li; k < Math.min(L.length, B.li + 4); k++) { const x = L[k].split('|'); if (x[1] === '-supereffective' && x[2] === id) return 'H'; if (x[1] === '-resisted' && x[2] === id) return 'L'; if (x[1] === 'move' || x[1] === '-damage') break; } return 'M'; }
// 정보 카드 친밀도 (경완 2026-10-29 '체육관 상세 정보카드에서도 확인')
function frRow(P) { const fr = Math.min(255, P.fr || 0), h = fr >= 255 ? 5 : Math.min(4, Math.floor(fr / 51)); return `<p class="mp-frh"><small>친밀도</small><b class="frtap${h >= 5 ? ' max' : ''}" data-fr="${fr}">${'♥'.repeat(h)}${'♡'.repeat(5 - h)}</b></p>`; }   // 레벨·랭크 밑 (경완 2026-10-29 '친밀도 + 하트만')   /* v25.53 경완 '체육관 상세카드에서도 친밀도 하트 부분 누르면 숫자 말풍선': .frtap → 본 게임 하트 말풍선(#frTip) */
// 친밀도 기믹 (경완 2026-10-29 '배틀에 친밀도 기믹'): 하트(친밀도 51마다 1개, 255 = 만점)가 많을수록 내 포켓몬이 관장을 위해 힘낸다 (본가 소드·실드 '어펙션' 느낌)
// ♥3 이상: 쓰러질 공격을 HP 1로 버팀 (15·20·25%) · ♥4 이상: 급소 +1, 턴 끝에 상태 이상을 스스로 고침 (20%) · ♥5(만점): 공격을 피함 (10%)
const FR_END = [0, 0, 0, 15, 20, 25];
function frLv(pk) { if (!B || !pk || pk.side?.id !== 'p1') return 0; const fr = B.my[B.o.p.indexOf(pk)]?.fr || 0; return fr >= 255 ? 5 : Math.min(4, Math.floor(fr / 51)); }
/* v21.49 경완 '특별한 진화 조건 — 배틀 기록': 관장 포켓몬마다 S.gym.mon[pid].er 에 남김 (연습 배틀은 안 셈)
   u{기술:쓴 횟수} 배리어러시·독침천발·분노의주먹 / cr 한 판 급소 최대 / dg 쓰러지지 않은 한 판에 받은 피해 최대 / rc 쓰러지지 않은 판에 받은 피해 합 / ko 쓰러뜨린 악·강철 타입 수 → 본 게임 EVX 진화 조건 */
const ER_MV = ['psyshieldbash', 'barbbarrage', 'ragefist'];
function erHooks(btl) {
  const F = btl.format, per = new Map(); B.erP = per;
  const rec = pk => { if (!B || B.practice || pk?.side?.id !== 'p1') return null; const e = B.my[B.o.p.indexOf(pk)], m = e && S.gym?.mon?.[e.pid]; return m ? (m.er ||= {}) : null; };
  const one = pk => { let o = per.get(pk); if (!o) per.set(pk, o = { cr: 0, dm: 0 }); return o; };
  btl.onEvent('AfterMove', F, function (src, tgt, move) { const r = rec(src); if (r && ER_MV.includes(move?.id)) { r.u ||= {}; r.u[move.id] = (r.u[move.id] || 0) + 1; } });
  btl.onEvent('DamagingHit', F, function (dmg, target, src, move) {
    const r = rec(src); if (r && target?.getMoveHitData?.(move)?.crit) { const o = one(src); o.cr++; if (o.cr > (r.cr || 0)) r.cr = o.cr; }
    if (rec(target) && dmg > 0) one(target).dm += dmg; });
  /* v21.51 경완 '배틀 도중 그 자리에서 진화': 턴 끝에 조건이 맞은 내 포켓몬은 쇼다운 안에서 종을 바꾸고(능력치·최대 HP 다시) '-pkevo' 줄 → 화면 연출 */
  btl.onEvent('Residual', F, function () {
    for (const pk of this.p1.active) { if (!pk || pk.fainted || B.practice) continue; const r = rec(pk), o = per.get(pk);
      if (r && o) { if (o.dm > (r.dg || 0)) r.dg = o.dm; r.rc = (r.rc || 0) + o.dm - (o.rcA || 0); o.rcA = o.dm; }   // 지금까지 버틴 피해도 바로 셈 (끝에 erEnd 가 나머지)
      const e = B.my[B.o.p.indexOf(pk)], P = e && GA.boxOf?.(e.pid); if (!P || (B.evoDone ||= new Set()).has(pk) || !GA.evoBtl?.(P)) continue;
      const to = GA.evoTo?.(P), id = to && D.sp[to]?.id, sp = id && this.dex.species.get(id); if (!sp?.exists) continue;
      const ratio = pk.hp / pk.maxhp; pk.setSpecies(sp); pk.baseSpecies = sp; pk.details = pk.getUpdatedDetails(); const st = this.spreadModify(sp.baseStats, pk.set);
      pk.baseMaxhp = pk.maxhp = st.hp; pk.hp = Math.max(1, Math.round(ratio * st.hp));
      { const SP = GA.SPECIES, o = SP[P.sp]?.n, n = SP[to]?.n; if (n && pk.name === o) { pk.name = n; pk.fullname = `${pk.side.id}: ${n}`; } }   // 별명 없으면 기록 이름도 새 종 이름 (뒤 대사가 옛 이름으로 나오지 않게)
      B.evoDone.add(pk); this.add('-pkevo', pk, String(to), `${pk.hp}/${pk.maxhp}`); }
  });
  btl.onEvent('Faint', F, function (target, src) { const r = rec(src); if (r && target?.side?.id === 'p2' && target.hasType?.(['Dark', 'Steel'])) r.ko = (r.ko || 0) + 1; });
}
function erEnd() { if (!B?.erP) return; for (const [pk, o] of B.erP) { const add = Math.max(0, o.dm - (o.rcA || 0)); const r = pk.side?.id === 'p1' && !pk.fainted && pk.hp > 0 ? (() => { const e = B.my[B.o.p.indexOf(pk)], m = e && S.gym?.mon?.[e.pid]; return m ? (m.er ||= {}) : null; })() : null; if (!r || !o.dm) continue; if (o.dm > (r.dg || 0)) r.dg = o.dm; r.rc = (r.rc || 0) + add; } B.erP = null; }
function frHooks(btl) {
  const F = btl.format;
  btl.onEvent('Damage', F, -40, function (dmg, target, src, eff) {
    if (eff?.effectType !== 'Move' || !(dmg >= target.hp) || target.hp <= 1) return;
    const h = frLv(target); if (h < 3 || !this.randomChance(FR_END[h], 100)) return;
    this.add('-frmsg', target, 'endure'); return target.hp - 1;
  });
  btl.onEvent('Accuracy', F, function (acc, target, src, move) {
    if (acc === true || target === src || move?.category === 'Status' || frLv(target) < 5 || !this.randomChance(10, 100)) return;
    this.add('-frmsg', target, 'dodge'); return 0;
  });
  btl.onEvent('ModifyCritRatio', F, function (r, src) { return frLv(src) >= 4 ? r + 1 : r; });
  btl.onEvent('Residual', F, function () {
    for (const pk of this.p1.active) if (pk && !pk.fainted && pk.status && frLv(pk) >= 4 && this.randomChance(20, 100)) { this.add('-frmsg', pk, 'cure', pk.status); pk.cureStatus(true); }
  });
}
const FR_ST = { slp: '잠', frz: '얼음', par: '마비', brn: '화상', psn: '독', tox: '독' };
// v21.85 경완 '친밀도 효과 나올 때 포켓몬 한번 꿀렁하고 하트 표시 나온 후에 멘트': 꿀렁 → 하트·소리 → (하트가 다 보인 뒤) 멘트
async function frFx(s) { const m = monEl(s); if (!m) return; const im = m.querySelector('.clip') || m.querySelector('img'); if (im) im.style.transformOrigin = '50% 100%';   /* v24.63 경완 '친밀도로 회피할 때도 꿀렁 + 하트, 친밀도 효과는 전부': 꿀렁은 그림 칸(.clip)에 — 그림 자체의 움직임(2장 그림·팬 도트 줄)과 안 겹치게 */
  if (im) { await im.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.12,.86)', offset: .3 }, { transform: 'scale(.94,1.08)', offset: .6 }, { transform: 'scale(1.03,.97)', offset: .82 }, { transform: 'scale(1,1)' }], { duration: 480, easing: 'ease-in-out', composite: 'add' }).finished.catch(() => {}); if (!B) return; }
  const h = document.createElement('i'); h.className = 'bt-hrt'; h.textContent = '♥'; m.appendChild(h); setTimeout(() => h.remove(), 1400); try { window.GymBGM?.se?.('DP_PINPON'); } catch (e) {} await wait(B?.fast ? 500 : 950); }
// v21.85 경완 '친밀도 멘트 관장 말고 트레이너 닉네임으로'
const frTr = () => { let n = ''; try { n = (GA.trOf?.().n || '').trim(); } catch (e) {} return n || '관장'; };
async function readLog() {
  const L = B.btl.log;
  if (B.wild && !B.eOut && !B.swp) {   /* v24.18 본가 순서: 야생은 '앗! 야생 ~ 튀어나왔다!' 가 먼저, 그다음 '가랏!' → 처음 나오는 상대 줄들을 내 줄들 앞으로 (v24.21 더블은 두 줄씩) */
    let t = L.length; for (let j = B.li; j < L.length; j++) if (/^\|turn\|/.test(L[j])) { t = j; break; }
    const bk = pl => { const Q = []; for (let j = B.li; j < t; j++) { if (L[j] === `|split|${pl}` && L[j + 1]?.startsWith(`|switch|${pl}`)) { Q.push([j, 3]); j += 2; } else if (L[j].startsWith(`|switch|${pl}`)) Q.push([j, 1]); } return Q; };
    const a = bk('p1'), b = bk('p2'); if (a.length && b.length) { B.swp = 1; if (a[0][0] < b[0][0]) { const mv = []; for (const [j, n] of [...b].reverse()) mv.unshift(...L.splice(j, n)); L.splice(a[0][0], 0, ...mv); } }
  }

  while (B && B.li < L.length) {
    let line = L[B.li++];
    if (line === '|split|p1' || line === '|split|p2') { line = L[B.li]; B.li += 2; }   // 정확한 체력 줄만 쓴다
    try { await handle(line.split('|')); } catch (e) { console.error(e, line); }
  }
}
// 이 기술 줄 뒤 (다음 행동 전까지)에 '효과 없음·실패·방어' 가 오면 연출을 건너뛴다
function noFx() {
  const L = B.btl.log;
  for (let j = B.li; j < L.length && j < B.li + 12; j++) {
    const t = L[j].split('|'), k = t[1];
    if (k === '-immune' || k === '-fail' || (k === '-activate' && /Protect|Detect|King's Shield|Spiky Shield|Baneful Bunker|Obstruct|Silk Trap|Burning Bulwark|Max Guard/.test(t[3] || ''))) return true;
    if (k === 'move' || k === 'turn' || k === 'switch' || k === 'drag' || k === '-damage' || k === 'faint' || k === 'upkeep' || k === '-hitcount' || k === '-heal' || k === '-boost' || k === '-unboost' || k === '-status' || k === '-start') return false;
  }
  return false;
}
const hpOf = s => { const [a] = String(s || '').split(' '); if (a === '0') return [0, 0]; const [h, m] = a.split('/').map(Number); return [h || 0, m || 0]; };
const stOf = s => (String(s || '').split(' ')[1] || '').replace('fnt', '');
// 급소·상성 말은 본가처럼 체력바가 다 줄어든 뒤에 (경완 2026-10-28). 쇼다운은 -damage 앞에 보내므로 모아 뒀다가 낸다
const PEND = { '-crit': '급소에 맞았다!', '-supereffective': '효과가 굉장했다!', '-resisted': '효과가 별로인 듯하다…' };
async function flushPend() { const L = B?.pend; if (!L?.length) return; B.pend = []; for (const t of L) { if (typeof t === 'function') { await t(); continue; } if (/버텼다!$/.test(t) && B.frq?.length) await frFx(B.frq.shift()); await msg(t); } }
function hangOn(a) { const k = a[1], t = a[3] || ''; if (!((k === '-enditem' && /Focus Sash/.test(t)) || (k === '-activate' && /item: Focus Band|move: Endure/.test(t)) || (k === '-ability' && /Sturdy/.test(t) && !a[4]))) return false; const L = B?.btl?.log || [], i = /^\|split\|/.test(L[B.li] || '') ? B.li + 1 : B.li, n = (L[i] || '').split('|'); return n[1] === '-damage' && n[2] === a[2]; }   /* v28.09 경완 '여전히 체력 게이지 다는 연출 나오기 전에 기합의 띠로 버텼다는 도구 연출 먼저': 다음 줄이 |split| 이면 그 뒤 진짜 -damage 줄을 봄 */
async function handle(a) {
  const k = a[1], A = s => B.act[s];
  // v13.16 경완 '맞지 않았다! 가 너무 빨리': 기술 이름 바로 뒤에 오는 결과 말은 이름을 읽을 틈(0.75초)을 둔다
  const pk = B.prevK; B.prevK = k; const gap = () => pk === 'move' ? wait(750) : null;
  /* v27.95 경완 '기합의 띠로 버티는 연출이 본가에서는 원래 피 1 까지 게이지 줄어든 다음에 버텼다고 나오지 않나?': 쇼다운은 띠·머리띠·옹골참·버티기 줄을 -damage 보다 먼저 보냄 → 바로 뒤 같은 포켓몬 -damage 가 있으면 체력바가 다 줄어든 뒤로 미룸 */
  if (!a._hold && hangOn(a)) { a._hold = 1; (B.pend = B.pend || []).push(() => handle(a)); return; }
  if (PEND[k]) { if (k === '-crit') setTimeout(() => vib(2), 120); (B.pend = B.pend || []).push(PEND[k]); return; }
  if (k === '-frmsg') {   // 친밀도: 버티기는 체력바가 줄어든 뒤에, 피하기·고치기는 바로
    const n = nmIn(a[2]), s = sideOf(a[2]);
    if (a[3] === 'endure') { (B.pend = B.pend || []).push(`${eun(n)} ${eul(frTr())} 슬프게 하지 않으려고 버텼다!`); (B.frq = B.frq || []).push(s); return; }
    await flushPend(); await frFx(s);
    await msg(a[3] === 'dodge' ? `${eun(n)} ${frTr()}의 기대에 응하려고 공격을 피했다!` : `${eun(n)} ${eul(frTr())} 걱정시키지 않으려고 ${FR_ST[a[4]] || '상태 이상'}에서 스스로 벗어났다!`);
    if (a[3] === 'cure') { const X = B.act[s]; if (X) { X.st = ''; setSt(s, ''); } }
    return;
  }
  if (k !== '-damage') await flushPend();
  // 특성은 본가처럼 화면 위 따로 띄우고, 그 효과는 대화창에 (경완 2026-10-29 '위협은 별도 창, 공격이 떨어졌다는 배틀창')
  const fa = a.find(x => /^\[from\] ability: /.test(x)), of = a.find(x => /^\[of\] /.test(x));
  if (k === '-ability' && a[2]) { const nab = toID(a[3]), n = who(a[2]), src = fa ? toID(fa.replace('[from] ability: ', '')) : '', fm = (a.find(x => /^\[from\] move: /.test(x)) || '').slice(13), o = of ? who(of.slice(5)) : '';
    /* v21.30 경완 '본가랑 다른 거 검토': 트레이스는 트레이스 창 + 문장, 기술로 바뀐 특성·나올 때 알리는 특성(프레셔 등)은 문장까지 */
    if (src === 'trace') { B.abLast = ''; await abPop(a[2], 'trace'); await msg(`${eun(n)} ${o ? o + '의 ' : ''}${eul(abKo(nab))} 트레이스했다!`); return; }
    if (src === 'receiver' || src === 'powerofalchemy') { await msg(`${o ? o + '의 ' : ''}${eul(abKo(nab))} 이어받았다!`); return; }
    if (fm === 'Skill Swap') return;
    if (fm) { await abPop(a[2], nab); await msg(`${n}의 특성이 ${iga(abKo(nab))} 되었다!`); return; }
    await abPop(a[2], nab); const t = AB_ANN[nab]?.(n, a[2]); if (t) await msg(t); return; }
  if (fa) await abPop(of ? of.slice(5) : a[2], toID(fa.replace('[from] ability: ', '')));
  else B.abLast = '';
  try { bstLine(a); } catch (e) {}
  switch (k) {
    case 'switch': case 'drag': {
      const s = sideOf(a[2]), i = partyIdx(s, a), det = a[3].split(', '), [hp, mhp] = hpOf(a[4]);
      const src = s[0] === 'p' ? B.my[i] : B.foe[i], pk = B.o[s[0]][i];
      const old = A(s);
      if (old && !old.fnt) { await msg(s[0] === 'p' ? `돌아와! ${old.nm}!` : `${eun(B.foeNm)} ${eul(old.nm)} 되돌렸다!`, 0); await recall(s); }
      monEl(s).classList.remove('dmx', 'tera'); patOff(s); tcOff(s); setTimeout(gkBg, 0); B.gmx[s] = 0; gxOff(s, 1); gxLay(); dmBack();   /* v21.89 다이맥스·테라스탈 모습은 들어가면 풀림 */
      const sp = PSim.Dex.species.get(det[0]).num || src.sp;
      const X = B.act[s] = { i, pk, nm: src.nm, sp, tsp: SPECIES[src.sp]?.rb === sp ? src.sp : sp, fm: toID(det[0]) === 'minior' && hp * 2 > mhp ? 'miniormeteor' : toID(det[0]),   // 메테오나 (리밋실드): 체력 절반 넘으면 껍질 모습으로 나온다   /* v17.46 경완: tsp = 타입 아이콘용 번호 (쇼다운 num 은 가라르 또도가스도 110 이라 지역 폼은 내 번호로) */
      lv: +(det.find(d => /^L\d+/.test(d)) || 'L100').slice(1), g: det.includes('F') ? 'F' : det.includes('M') ? 'M' : '', shiny: det.includes('shiny'), hp, mhp, st: stOf(a[4]), fnt: false };
      if (s[0] === 'p') { X.xpg = xpGauge(src); X.pid = src.pid; B.used.add(src.pid); B.vs.add(src.pid); }
      if (s[0] === 'e') { B.vs = new Set(['p', 'p2'].map(k => B.act[k]).filter(P0 => P0 && !P0.fnt).map(P0 => P0.pid)); }   // v14.94 경완: 경험치는 이 상대와 마주친 포켓몬만 다 받고, 나머지는 학습장치 (본가처럼 상대마다 새로)
      if (s[0] === 'e' && B.wild && B.dbl && !B.eOut2) { if (s === 'e') { B.eOut = 1; B.eOutP = sendOut(s, X, 1); break; } B.eOut2 = 1; await wait(140); await Promise.all([B.eOutP, sendOut(s, X, 1)]); if (!B) break; await msg(B.wildSay || `앗! 야생 ${wa(B.act.e?.nm || '')} ${iga(X.nm)} 튀어나왔다!`, 900); await wait(200); break; }   /* v24.21 더블: 야생 두 마리가 같이 들어옴 */
      if (s[0] === 'e' && B.wild && !B.eOut) { B.eOut = 1; await sendOut(s, X, 1); if (!B) break; await msg(B.wildSay || `앗! 야생 ${iga(X.nm)} 튀어나왔다!`, 900); await wait(200); break; }   /* v23.10 야생 배틀 (훈련하기) */
      if (s[0] === 'p' && B.chain && !(B.pO = B.pO || {})[s]) { B.pO[s] = 1; B.pOut = 1; if (B.pG?.[s]) { await sendOut(s, X, 1); await wait(200); break; } }   /* 이어지는 배틀: 내 포켓몬은 나와 있던 그대로, 새로 나오는 포켓몬(더블 두 번째 자리 등)은 '가랏!' 볼 던지기 */
      let sm; if (s[0] === 'e') { if (!B.eOut) { B.eOut = 1; $b('.bt-tr.e').classList.add('away'); $b('.bt-pty.e').classList.remove('on'); } sm = msg(`${eun(B.foeNm)} ${eul(X.nm)} 내보냈다!`, 0); }
      else { if (!B.pOut) { B.pOut = 1; $b('.bt-tr.p').classList.add('throw'); $b('.bt-pty.p').classList.remove('on'); } sm = msg(`가랏! ${X.nm}!`, 0); }
      await wait(260); await sendOut(s, X); await sm; await wait(200);   /* v24.54 본가처럼 '가랏!' 글자가 나오는 동안 볼을 던짐 (예전엔 글자 다 나온 뒤 빈 발판에서 기다렸음) */
      break;
    }
    case 'move': {
      if (sideOf(a[2]) === 'e' && B.onFoeMove) { try { await B.onFoeMove(); } catch (e) {} if (!B) return; }   /* v24.46 경완 '화염방사 쓰자마자 상대 턴 오기 전에 강박사가 데미지 얘기': 튜토리얼이 상대 기술 앞에서 잠깐 멈춤 */
      const s = sideOf(a[2]), X = A(s); const id = toID(a[3]); B.lastMove = { s, id }; if (s[0] === 'p' && X) B.egMv = X.pid;
      { const mv = PSim.Dex.moves.get(id); B.mh = mv?.multihit || id === 'dragondarts' ? { s, id, n: 0 } : null; }   /* v21.85 경완 '연속기는 본가처럼 맞을 때마다 기술 효과': 두 번째 맞는 것부터 그 기술 연출을 다시 */
      monEl(s).classList.remove('hid');   // 공중날기·구멍파기 2턴째: 다시 나타나며 공격
      await msg(`${who(a[2])}의 ${mvKo(id)}!`, 0);
      if (a.includes('[notarget]')) break;
      if (noFx()) break;   // 효과가 없는 기술·실패·방어에 막힘은 본가처럼 연출 없이 바로 그 말 (경완 2026-10-29)   // 상대가 먼저 쓰러져 맞을 대상이 없으면 연출 없이 '하지만 상대가 없었다' (본가처럼, 경완 2026-10-29)
      { const dm = PSim.Dex.moves.get(id), fid = dm.isZ && B.gmBase[s] && !(dm.isZ && await loadEss().then(() => window.GymEss?.has?.(id))) ? B.gmBase[s] : id;   /* 2026-11-13 Z기술은 Gen 9 팩 전용 연출이 있으면 그걸로 (34개, 1000만볼트만 없음) */ /* v25.38 다이맥스 기술은 원래 기술 연출 대신 maxFx (같은 타입 Z기술 연출 + 붉은 빛·흔들림) */ await moveFx(s, fid, a.includes('[miss]') || a.some(x => x === '[still]'), undefined, /^p\d[ab]: /.test(a[4] || '') ? sideOf(a[4]) : null); if (dm.isZ) { zAura(s, false, true); if (s[0] === 'p') { B.gkUsed = null; gkBg(); } } }   /* v21.89 Z기술·다이맥스 기술은 바탕 기술 연출 */
      break;
    }
    case '-notarget': await gap(); await msg('하지만 공격할 상대가 없었다!', 500); break;
    case '-damage': {
      const s = sideOf(a[2]), X = A(s); if (!X) break; const [hp, mhp] = hpOf(a[3]); const from = (a[4] || '').replace('[from] ', '');
      if (ST_P[from]) await stFx(s, from, true);   // 화상·독 데미지는 본가처럼 연출 뒤 HP
      else if (from) await resFx(s, from, a);   // 씨뿌리기·스텔스록·압정·조이기·모래바람 등 (경완 2026-10-29 '지속 데미지·패시브 기술 모션')
      const hz = /^(move: )?(Stealth Rock|Spikes)$/.test(from);   // 스텔스록·압정은 HP 먼저, 말은 뒤 (본가)
      if (from && !hz) { const t = dmgFrom(from, a[2]); if (t) await msg(t, 300); }
      if (from === 'confusion') { await moveFx(other(s), 'pound', false, undefined, s); await hitFx(s, 'M'); }   // 혼란 자해: 본가처럼 막치기 연출·소리 → 깜빡 → HP (경완 2026-10-28)
      if (!from && B.noHit === s) B.noHit = null;   /* v21.30 경완 '탈은 특성 카드 먼저': 탈이 대신 맞은 0 데미지 줄은 본가처럼 맞아 깜빡이지 않음 */
      else if (!from) { if (B.mh && s !== B.mh.s && ++B.mh.n > 1) await moveFx(B.mh.s, B.mh.id, false, undefined, s); await hitFx(s, effAhead(a[2])); }
      if (mhp) X.mhp = mhp; await drainHp(s, X, hp); X.st = stOf(a[3]) || X.st; if (hz) { const t = dmgFrom(from, a[2]); if (t) await msg(t, 300); } await flushPend(); break;
    }
    case '-dxitem': { const T = IT_AI[a[3]]; await gap(); await msg(`${eun(B.foeNm)} ${eul(T?.[0] || a[3])} 사용했다!`); if (T && T[1] !== 'x') se('KAIFUKU');   /* v24.55 경완 '도구 쓸 때 효과음 본가 기준': 회복·부활·상태 고침 = SE_DP_KAIFUKU */ if (!a[4]) await itemFx('e'); break; }   /* v21.89 Improved Item AI: 상대 트레이너 도구 */
    case '-dxrevive': { hbBalls('e'); tray(); await msg(`${eun(nmIn(a[2]))} 기운을 되찾았다!`); break; }
    case '-heal': { const s = sideOf(a[2]), X = A(s); if (!X) break; const [hp, mhp] = hpOf(a[3]); if (mhp) X.mhp = mhp; const from = (a.find(x => /^\[from\] /.test(x)) || '').slice(7), sil = a.includes('[silent]');
      { const h = !sil && HEAL_FX[from.replace(/^(item|ability|move): /, '')]; if (h) await (h[0] === '_' ? moveFx(s, 'recover', false, h) : moveFx(s, h)); }
      await drainHp(s, X, hp); if (!sil) await msg(healMsg(who(a[2]), from)); break; }
    case '-sethp': { const s = sideOf(a[2]), X = A(s); if (!X) break; const [hp] = hpOf(a[3]); await drainHp(s, X, hp); if (a.includes('[from] move: Pain Split') && !a.includes('[silent]')) await msg('서로의 체력을 나눠 가졌다!'); break; }   /* v21.30 고통나누기 문장 */
    case 'faint': { const s = sideOf(a[2]), X = A(s); if (!X) break; X.fnt = true; if (B.gmx?.[s]) { B.gmx[s] = 0; if (X.fm0 != null) { X.fm = X.fm0; X.fm0 = null; X.gif = await pickGif(s, X); } await gmFx(s, X, 'undmaxF'); dmBack(); }   /* v28.98 경완 '거다이 상태에서 쓰러지면 원래 크기로 돌아왔다가 쓰러지는 연출까지 바로 가야할듯': 큰 채로 쓰러지지 않고 원래 크기로 돌아온 뒤 곧바로 쓰러짐 (대사 없이) */ await faint(s, X); X.fntS = true; (B.dbl ? [s[0], s[0] + '2'] : [s]).forEach(hbBalls); await msg(`${who(a[2]) === nmIn(a[2]) ? eun(X.nm) : '상대 ' + eun(X.nm)} 쓰러졌다!`); if (s[0] === 'e') await expGain(X); break; }
    case '-immune': await gap(); await msg(`${who(a[2])}에게는 효과가 없는 것 같다…`); break;
    case '-miss': await gap(); await msg(a[3] ? `${who(a[3])}에게는 맞지 않았다!` : `${who(a[2])}의 공격은 빗나갔다!`); break;
    case '-fail': await wait(750); if (a.some(x => /^\[from\] ability: /.test(x))) { await msg(a[3] === 'unboost' ? `${who(a[2])}의 능력은 떨어지지 않는다!` : `${who(a[2])}에게는 효과가 없는 것 같다…`); break; } if (a.includes('[weak]')) { await msg('그러나 대타를 만들기에는 체력이 부족했다!'); break; } { const fw = (a.find(x => /^\[from\] /.test(x)) || '').slice(7); const T = { 'Primordial Sea': '강한 비 때문에 불꽃 타입 공격이 사라져 버렸다!', 'Desolate Land': '강한 햇살 때문에 물 타입 공격이 증발해 버렸다!' }; if (T[fw]) { await msg(T[fw]); break; } } await msg('그러나 실패했다!'); break;   /* v21.30: 체력 부족한 대타·시작의바다·끝의대지 문장 */   /* v20.75: 클리어바디·정신력 등 특성으로 막으면 그 문장 */   // 기술 이름을 읽을 틈 (경완 2026-10-29 '내던지기 > 그러나 실패했다! 너무 빨라')
    case '-nothing': await wait(750); await msg('그러나 아무 일도 일어나지 않았다!'); break;
    case '-status': { const s = sideOf(a[2]), X = A(s); if (a.some(x => /^\[from\] item: /.test(x))) await itemFx(s); if (X) { X.st = a[3]; setSt(s, a[3]); } await stFx(s, a[3]); await msg(statusMsg(who(a[2]), a[3])); break; }
    case '-curestatus': { const s = sideOf(a[2]), X = A(s); if (X) { X.st = ''; setSt(s, ''); } await msg(cureMsg(who(a[2]), a[3])); break; }
    case 'cant': if (/^ability: /.test(a[3] || '')) { const ab = toID(a[3].slice(9)), of = a.find(x => /^\[of\] /.test(x)); B.abLast = ''; await abPop(of ? of.slice(5) : a[2], ab); await msg(ab === 'truant' ? `${eun(who(a[2]))} 게으름을 피우고 있다!` : `${eun(who(a[2]))} ${a[4] ? eul(mvKo(toID(a[4]))) + ' ' : ''}쓸 수 없다!`); break; }
      if (ST_P[a[3]]) await stFx(sideOf(a[2]), a[3]); if (/Taunt|Imprison|Disable|Heal Block|Throat Chop|Gravity/.test(a[3] || '') && a[4]) { const mv = eul(mvKo(toID(a[4]))), w = a[3].replace('move: ', ''); await msg(`${eun(who(a[2]))} ${{ Taunt: '도발당한 상태라', Imprison: '봉인당해서', Disable: '사슬묶기 때문에', 'Heal Block': '회복봉인 때문에', 'Throat Chop': '지옥찌르기 때문에', Gravity: '중력 때문에' }[w] || ''} ${mv} 쓸 수 없다!`); break; } await msg(cantMsg(who(a[2]), a[3])); break;   /* v21.30: 도발·봉인 등으로 못 쓸 때 본가처럼 기술 이름 */
    case '-boost': case '-unboost': { const n = +a[4] || 0, up = k === '-boost', s = sideOf(a[2]); await statFx(s, up); await msg(`${who(a[2])}의 ${iga(STAT_KO[a[3]] || a[3])} ${n >= 3 ? '매우 크게 ' : n === 2 ? '크게 ' : n === 0 ? '더 이상 ' : ''}${n === 0 ? (up ? '올라가지 않는다!' : '떨어지지 않는다!') : up ? '올라갔다!' : '떨어졌다!'}`); break; }
    case '-weather': { const w = a[2]; wxSet(w); if (a.includes('[upkeep]')) { const u = { Sandstorm: ['sandstorm', '모래바람이 세차게 분다'], Hail: ['hail', '싸라기눈이 계속 내리고 있다'], Snow: ['hail', '눈이 계속 내리고 있다'], Snowscape: ['hail', '눈이 계속 내리고 있다'], RainDance: ['raindance', '비가 계속 내리고 있다'], SunnyDay: ['sunnyday', '햇살이 강하다'] }[w];   // 턴 끝마다 본가처럼 날씨 연출 (경완 2026-10-29)
        if (u) { await moveFx('p', u[0]); await msg(u[1], 300); } break; } const T = { RainDance: '비가 내리기 시작했다!', SunnyDay: '햇살이 강해졌다!', Sandstorm: '모래바람이 불기 시작했다!', Hail: '싸라기눈이 내리기 시작했다!', Snow: '눈이 내리기 시작했다!', Snowscape: '눈이 내리기 시작했다!', DesolateLand: '햇살이 아주 강해졌다!', PrimordialSea: '강한 비가 내리기 시작했다!', DeltaStream: '수수께끼의 난기류가 비행 포켓몬을 지킨다!', none: '날씨가 원래대로 돌아왔다!' };   /* v21.30: 설경·끝의대지·시작의바다·델타스트림 문장 */ if (T[w]) await msg(T[w]); break; }
    case '-mega': case '-primal': { const s = sideOf(a[2]), X = A(s); if (!X) break; const n = who(a[2]), tr = s[0] === 'p' ? frTr() : B.foeNm;
      if (k === '-mega') { const st = PSim.Dex.items.get(a[4] || ''), stKo = gmStone(st), sfx = /Mega-([XYZ])$/.exec(PSim.Dex.species.get(msOf(st)).name || '')?.[1] || '';
        await msg(`${n}의 ${wa(stKo)} ${tr}의 메가링이 반응했다!`); await gmFx(s, X, 'mega', a[4]); const mn = `메가${SPECIES[X.sp]?.n || X.nm}${sfx}`; await msg(`${eun(n)} ${mn}${ro(mn)} 메가진화했다!`); }
      else { await gmFx(s, X, 'primal'); await msg(`${n}의 원시회귀! 원시의 모습으로 돌아왔다!`); }
      break; }
    case '-zpower': { const s = sideOf(a[2]), L = B.btl.log; let zi = null; for (let j = B.li; j < Math.min(L.length, B.li + 6); j++) { const x = L[j].split('|'); if (x[1] === 'move' && x[2] === a[2]) { const zid = toID(x[3]), zm = PSim.Dex.moves.get(zid); zi = { id: zid, type: zm.type, item: B.btl[s[0] === 'p' ? 'p1' : 'p2'].active[0]?.item }; break; } }
      if (s[0] === 'p') B.zUseP = 1; await gmFx(s, A(s), 'z', zi); const zt = Math.max(1, TY_EN.indexOf(zi?.type || 'Normal')); zAura(s, true, 0, zt); await Promise.all([msg(`${eun(who(a[2]))} Z파워를 몸에 둘렀다!`, 0), essFx(s, 'zpower', ZT_FL[zt])]); if (!B) break; $b('.bt-msg .cur').hidden = false; await new Promise(r => { B.tapWake = r; }); if (B) { B.tapWake = null; $b('.bt-msg .cur').hidden = true; } break; }   /* 경완 2026-11-13: 대사와 함께 Gen 9 팩 Z파워 두르기 연출 (Common:ZPower) */
    case '-zbroken': await msg(`${eun(who(a[2]))} 지키기를 뚫고 공격을 받았다!`); break;
    case '-terastallize': { const s = sideOf(a[2]), X = A(s); if (X) { X.tera = a[3]; (B.tP = B.tP || {})[s[0] + X.i] = a[3]; } await gmFx(s, X, 'tera', a[3]); if (X) paintHb(s, X); await msg(`${eun(who(a[2]))} 테라스탈하여 ${TYK[a[3]] || a[3]} 타입이 되었다!`); break; }
    case '-start': if (a[3] === 'Dynamax') { const s = sideOf(a[2]), X = A(s); if (!X) break; const gx = a[4] === 'Gmax', n = who(a[2]);
        if (gx) { const gf = toID(PSim.Dex.species.get(X.pk?.baseSpecies?.name || X.fm || '').baseSpecies || '') + 'gmax'; if (GMJ[gf]) { X.fm0 = X.fm; X.fm = gf; X.gif = await pickGif(s, X); } }
        B.gmx[s] = gx ? 2 : 1; const dmM = window.GymBGM?.name !== 'dmax' ? 'dmax' : null; if (dmM && !B.dmPrev) B.dmPrev = window.GymBGM?.name || null;   /* 경완 '다이맥스 끝날 때까지만 이어지게. 끝나면 원래 배틀 노래로 돌아오게 (난천 아님)': 원래 곡 B.dmPrev 기억 → dmBack */   /* 경완 'bgm 넣어놓음 폴더에' → 소드실드 체육관 곡(bgm.js SONG.dmax) */ if (dmM) M('play', dmM, { fade: .3 });   /* 경완 '거다이맥스 연출 나올 때도 적절한 bgm' · v28.95 '다이맥스 변신 순간부터 bgm 바껴야 돼'(본 게임은 연출 끝난 뒤였음): 연출 시작부터 다이맥스 곡 */   /* 경완 '다이맥스 할 때랑 하는 동안 소드실드 체육관 배틀 bgm' → 곡을 못 구해 '일단 그럼 우리도 다른 bgm 으로': 배틀에서 처음 다이맥스하는 순간 챔피언 배틀 곡으로 바꿔 끝까지 */ await gmFx(s, X, 'dmax'); stPat(s, X.st); await msg(`${eun(n)} ${gx ? '거다이맥스' : '다이맥스'}했다!`); break; }
      // fallthrough
    case '-start': { if (/^ability: /.test(a[3] || '') || /^(protosynthesis|quarkdrive)/.test(a[3] || '') || (a[3] === 'typechange' && a[4] && !/^\[/.test(a[4]))) { const n = who(a[2]), w = a[3], ab = toID(w.replace('ability: ', '')), PQ = /^(protosynthesis|quarkdrive)(atk|def|spa|spd|spe)$/.exec(w);
        const t = w === 'typechange' ? `${eun(n)} ${a[4].split('/').map(x => TYK[x] || x).join('·')} 타입이 되었다!` : PQ ? `${n}의 ${iga(STAT_KO[PQ[2]])} 올라갔다!` : { flashfire: `${n}의 불꽃 기술 위력이 올라갔다!`, slowstart: `${eun(n)} 제대로 힘을 낼 수 없다!`, supremeoverlord: `${eun(n)} 쓰러진 동료들의 힘을 이어받았다!` }[ab] ?? ''; if (t) await msg(t); break; }
       if (/confusion/.test(a[3])) await confFx(sideOf(a[2])); if (/Substitute/.test(a[3])) subFx(sideOf(a[2]), true); const n2 = who(a[2]), t = a[3] === 'typeadd' ? `${n2}에게 ${TYK[a[4]] || a[4]} 타입이 추가되었다!` : a[3] === 'Mimic' && a[4] ? `${eun(n2)} ${eul(mvKo(toID(a[4])))} 배웠다!` : a[3] === 'typechange' && (!a[4] || /^\[/.test(a[4])) ? (a.find(x => /^\[of\] /.test(x)) ? `${eun(n2)} ${who(a.find(x => /^\[of\] /.test(x)).slice(5))}${wa(who(a.find(x => /^\[of\] /.test(x)).slice(5))).slice(-1)} 같은 타입이 되었다!` : '') : startMsg(n2, a[3]); if (t) await msg(t); break; }
    case '-end': if (a[3] === 'Dynamax') { const s = sideOf(a[2]), X = A(s); if (!X) break; B.gmx[s] = 0; if (X.fm0 != null) { X.fm = X.fm0; X.fm0 = null; X.gif = await pickGif(s, X); } await gmFx(s, X, 'undmax'); dmBack(); stPat(s, X.st); await msg(`${eun(who(a[2]))} 원래대로 돌아왔다!`); break; }
      // fallthrough
    case '-end': { if (/^ability: /.test(a[3] || '') || /^(protosynthesis|quarkdrive)$/.test(a[3] || '') || a[3] === 'Illusion' || /Slow Start/.test(a[3] || '')) { const n = who(a[2]), ab = toID((a[3] || '').replace('ability: ', '')); const t = { slowstart: `${eun(n)} 제 컨디션을 되찾았다!`, protosynthesis: `${n}의 고대활성 효과가 사라졌다!`, quarkdrive: `${n}의 쿼크차지 효과가 사라졌다!`, illusion: `${n}의 일루전이 풀렸다!`, neutralizinggas: '화학변화가스의 효과가 사라졌다!' }[ab] ?? ''; if (t) await msg(t); break; }
       if (/Substitute/.test(a[3])) subFx(sideOf(a[2]), false); const t = endMsg(who(a[2]), a[3]); if (t) await msg(t); break; }
    case '-activate': { if (/^ability: /.test(a[3] || '')) { const ab = toID(a[3].slice(9)); B.abLast = ''; if (ab === 'disguise' || ab === 'iceface') B.noHit = sideOf(a[2]); await abPop(a[2], ab); const of = a.find(x => /^\[of\] /.test(x)); if (AB_ACT[ab]) { const t = AB_ACT[ab](who(a[2])); if (t) await msg(t); } if ((ab === 'mummy' || ab === 'lingeringaroma') && /^p\d/.test(a[4] || '')) await msg(`${who(a[4])}의 특성이 ${iga(abKo(ab))} 되었다!`); if (ab === 'forewarn' && a[4]) await msg(`${who(a[2])}의 예지몽으로 ${of ? who(of.slice(5)) + '의 ' : ''}${eul(mvKo(toID(a[4])))} 알아챘다!`); break; }   /* v20.74 경완 '예지몽·싱크로 발동 안 된 것 같아': '-activate|…|ability: 이름' 줄(예지몽·싱크로·위기회피 등)을 안 보여 주던 것 → 특성 창 */
      if (/confusion/.test(a[3])) await confFx(sideOf(a[2])); else if (/^item: /.test(a[3] || '')) await itemFx(sideOf(a[2])); else await gap(); const of = a.find(x => /^\[of\] /.test(x)); const t = actMsg(who(a[2]), a[3], of ? who(of.slice(5)) : '상대', a.slice(4).filter(v => !/^\[/.test(v))); if (t) await msg(t); break; }
    case '-ability': await msg(`${who(a[2])}의 ${abKo(toID(a[3]))}!`, 500); break;
    case '-hitcount': B.mh = null; await msg(`${a[3]}번 맞았다!`); break;
    case '-ohko': await msg('일격필살!'); break;
    case '-prepare': { const id = toID(a[3]), n = who(a[2]), e = jong(nmIn(a[2])) ? '은' : '는';
      { const c = chgOf(id); if (c) await moveFx(sideOf(a[2]), id, false, c); } if (HIDE_MV.test(id)) monEl(sideOf(a[2])).classList.add('hid');   /* v18.17 경완 '솔라빔 연출이 없어': 모으는 턴은 _c 연출, 공격 턴은 본 연출 */
      const T = { fly: '하늘 높이 날아올랐다!', dig: '땅으로 파고들었다!', dive: '물속으로 숨었다!', bounce: '높이 뛰어올랐다!', phantomforce: '모습을 감췄다!', shadowforce: '모습을 감췄다!', solarbeam: '빛을 흡수했다!', solarblade: '빛을 흡수했다!', skullbash: '목을 움츠렸다!', skyattack: '격렬한 빛에 휩싸였다!', razorwind: '바람을 일으켰다!' };
      await msg(`${n}${e} ${T[id] || '힘을 모으고 있다!'}`); break; }
    case '-transform': { const s = sideOf(a[2]), X = A(s), T = A(other(s)); if (!X || !T) break;   // 변신: 상대 모습 그대로 (메타몽 등)
      await moveFx(s, 'transform'); X.sp = T.sp; X.tsp = T.tsp; X.fm = T.fm; X.g = T.g; X.gif = await pickGif(s, X); if (!B) break; showMon(s, X, true); playAnim(s, X);
      await msg(`${eun(who(a[2]))} ${T.nm}${jong(T.nm) ? '으로' : '로'} 변신했다!`); break; }
    case '-enditem': { const n = who(a[2]), it = itKo(a[3]), eat = a.includes('[eat]'), from = (a.find(x => /^\[from\] /.test(x)) || '').slice(7);
      if (/stealeat|move: (Knock Off|Thief|Covet|Bug Bite|Pluck|Incinerate)/i.test(from)) { await msg(`${n}의 ${eun(it)} 사라졌다!`); break; }
      if (eat) { await itemFx(sideOf(a[2])); await msg(`${eun(n)} ${eul(it)} 먹었다!`); break; }
      if (/Focus Sash|Focus Band/.test(a[3])) { await itemFx(sideOf(a[2])); await msg(`${eun(n)} ${it}${jong(it) ? '으로' : '로'} 버텼다!`); break; }
      if (/Air Balloon/.test(a[3])) { await msg(`${n}의 풍선이 터졌다!`); break; }
      if (/Mini Black Hole/.test(from)) { await msg(`${n}의 ${eun(it)} 미니블랙홀에 빨려 들어갔다!`); break; }
      if (/White Herb|Mental Herb|Power Herb/.test(a[3])) { await itemFx(sideOf(a[2])); await msg(`${eun(n)} ${eul(it)} 사용했다!`); break; }
      break; }
    case '-item': { const n = who(a[2]), it = itKo(a[3]), from = (a.find(x => /^\[from\] /.test(x)) || '').slice(7);
      if (/Air Balloon/.test(a[3])) await msg(`${eun(n)} 풍선으로 떠 있다!`);
      else if (/Frisk/.test(from)) await msg(`${eun(n)} ${eul(it)} 가지고 있다!`);
      else if (/Mini Black Hole/.test(from)) await msg(`${eun(n)} 미니블랙홀로 ${eul(it)} 빨아들였다!`);
      else await msg(`${eun(n)} ${eul(it)} 얻었다!`); break; }
    case '-clearallboost': await msg('모든 능력 변화가 원래대로 돌아왔다!'); break;
    case '-clearboost': await msg(`${who(a[2])}의 능력 변화가 원래대로 돌아왔다!`); break;
    case '-clearnegativeboost': await msg(`${who(a[2])}의 떨어진 능력이 원래대로 돌아왔다!`); break;
    case '-setboost': if (/atk/.test(a[3])) { await statFx(sideOf(a[2]), true); await msg(`${eun(who(a[2]))} 체력을 깎아서 공격을 최대로 올렸다!`); } break;
    case '-block': { const ab = /^ability: /.test(a[3] || '') ? toID(a[3].slice(9)) : ''; const of = a.find(x => /^\[of\] /.test(x)); if (ab) { B.abLast = ''; await abPop(of ? of.slice(5) : a[2], ab); } await msg(ab && /veil/.test(ab) ? `${eun(who(a[2]))} 베일로 지켜지고 있다!` : `${who(a[2])}에게는 효과가 없는 것 같다…`); break; }
    case '-copyboost': await msg(`${eun(who(a[2]))} ${who(a[3] || a[2])}의 능력 변화를 복사했다!`); break;
    case '-swapboost': case '-invertboost': await msg(`${who(a[2])}의 능력 변화가 바뀌었다!`); break;
    case '-singleturn': { const w = (a[3] || '').replace('move: ', ''), n = who(a[2]), T = { Protect: `${eun(n)} 방어 태세에 들어갔다!`, Detect: `${eun(n)} 방어 태세에 들어갔다!`, Endure: `${eun(n)} 버티기 태세에 들어갔다!`, 'Focus Punch': `${eun(n)} 기합을 모으고 있다!`, 'Magic Coat': `${eun(n)} 매직코트로 몸을 감쌌다!`, Snatch: `${eun(n)} 상대가 기술을 쓰기를 기다리고 있다!`, 'Helping Hand': `${eun(n)} 돕기 태세에 들어갔다!`, 'Beak Blast': `${eun(n)} 부리를 가열하기 시작했다!`, 'Shell Trap': `${eun(n)} 트랩셸을 설치했다!`, Roost: '' }; const t = T[w] ?? ''; if (t) await msg(t); break; }
    case '-singlemove': { const w = (a[3] || '').replace('move: ', ''), n = who(a[2]), T = { 'Destiny Bond': `${eun(n)} 상대를 길동무로 삼으려 하고 있다!`, Grudge: `${eun(n)} 상대에게 원한을 품으려 하고 있다!`, Rage: '' }; const t = T[w] ?? ''; if (t) await msg(t); break; }
    case '-mustrecharge': break;
    case '-fieldactivate': { const w = (a[2] || '').replace('move: ', ''), t = { 'Perish Song': '멸망의노래를 들은 포켓몬은 3턴 후에 쓰러져 버린다!', 'Fairy Lock': '다음 턴에는 도망칠 수 없게 되었다!' }[w]; if (t) await msg(t); break; }   /* v21.30: 멸망의노래·페어리록 문장 */
    case '-sidestart': { const t = sideMsg(a[2], a[3], true); if (t) await msg(t); break; }
    case '-sideend': { const t = sideMsg(a[2], a[3], false); if (t) await msg(t); break; }
    case '-fieldstart': case '-fieldend': { const on = k === '-fieldstart', w = (a[2] || '').replace('move: ', ''), t = FIELD_T[w]; const tr = TERR[w];   // 필드 (경완 2026-10-29 '일렉트릭필드 발동이 안 됨')
      if (tr) { const f = $b('.bt-terr'); f.className = 'bt-terr' + (on ? ' on ' + tr : ''); }
      if (on && fa && toID(fa.slice(15)) === 'hadronengine' && of) { await msg(HADRON(who(of.slice(5)))); break; }   // v21.31: 하드론엔진으로 깔릴 땐 본가 SV 문장
      if (t) await msg(t[on ? 0 : 1]); break; }
    case '-formechange': case 'detailschange': case 'replace': { if (/^p[12]: /.test(a[2] || '')) break;   /* v29.18 경완 '더블 배틀 할 때 메가랑 거다이맥스 같이 했을 때 메가 한 포켓몬이 쓰러지면서 원래 폼으로 돌아오면 거다이 한 애도 … 원래 폼으로 돌아오는 오류': 쓰러진 메가 포켓몬이 벤치에서 원래 폼으로 돌아가는 줄(|detailschange|p1: 이름|…|[silent])은 자리 글자가 없어 sideOf 가 늘 첫 자리로 읽어 옆 자리(거다이맥스) 포켓몬 그림을 바꿨음 → 자리 없는 줄은 화면에 안 씀 */ const s = sideOf(a[2]), X = A(s), m = monEl(s); if (!X) break; if (k === 'replace') { X.nm = nmIn(a[2]); X.sp = PSim.Dex.species.get((a[3] || '').split(', ')[0]).num || X.sp; X.tsp = X.sp; }   /* v20.75: 일루전이 풀리면 진짜 모습·이름으로 */   // 폼 체인지 (리밋실드·꼬르륵스위치·배틀스위치·탈 등): 하얗게 번쩍이며 그 폼 그림으로 (경완 2026-10-29)
      const fm = toID((a[3] || '').split(', ')[0]); if (fm === X.fm) break; X.fmPrev = X.fm; X.fm = fm; X.gif = await pickGif(s, X); if (!B) break;
      if (k === 'detailschange' && /^\|-(mega|primal)\|/.test(B.btl.log[B.li] || '')) { X.gmPend = 1; break; }   /* v21.89 메가진화·원시회귀는 그 줄에서 연출 */
      se('KOUKA_M', { pan: panOf(s) }); m.classList.remove('fmc'); void m.offsetWidth; m.classList.add('fmc'); await wait(260);
      m._tok = (m._tok || 0) + 1; showMon(s, X, true); playAnim(s, X); await wait(420); m.classList.remove('fmc');
      await msg(/busted/.test(fm) ? `${who(a[2])}의 탈이 벗겨졌다!` : `${who(a[2])}의 모습이 바뀌었다!`); break; }
    case '-pkevo': { const s = sideOf(a[2]), X = A(s), m = monEl(s); if (!X || s[0] !== 'p') break; const to = +a[3], from = X.sp, P = GA.boxOf?.(X.pid), SP = GA.SPECIES, toN = SP[to]?.n || '', oldNm = X.nm;
      await msg(`어라…? ${oldNm}의 모습이…!`, 500); if (!B) break;
      const N = { ...X, sp: to, tsp: to, fm: toID(D.sp[to]?.id || ''), gif: null }; N.gif = await pickGif(s, N); if (!B) break;
      /* v21.52 경완 '한번 뜨고 우리 진화하는 화면으로 넘어가고 배틀로 돌아오는게 낫겠는데': 대사 뒤 본 게임 진화 화면(evolveWin, 진화 곡·확인·도감 카드) → 끝나면 배틀 곡이 다시 흐르고 새 모습으로 */
      const bg = window.GymBGM?.name; lowHp(false); M('stop', .5);
      /* v21.53 경완 '화면이 좀 밝아지면서 넘어가게': 배틀 화면이 하얗게 밝아진 뒤 진화 화면이 그 흰빛 아래서 열리고 걷힌다 */
      const wh = document.createElement('div'); wh.className = 'dfxWhite'; document.body.append(wh); void wh.offsetWidth; wh.classList.add('on'); await wait(450); if (B) { m._tok = (m._tok || 0) + 1; showMon(s, N, true); }   // 흰빛 뒤에서 배틀 그림은 미리 새 모습으로 (돌아왔을 때 옛 모습이 비치지 않게)
      setTimeout(() => { wh.classList.add('out'); wh.classList.remove('on'); setTimeout(() => wh.remove(), 700); }, 120);
      if (P && P.sp !== to) { try { await GA.evoRun(P, to); } catch (e) { console.error(e); } if (P.sp !== to) try { GA.evoSilent?.(P, to); } catch (e) { console.error(e); } }   // 진화 화면이 못 열리면(다른 진화·부화 중) 상태만
      if (!B) break; if (bg) M('play', bg, { fade: .6 });
      m._tok = (m._tok || 0) + 1; showMon(s, N, true); playAnim(s, N); await wait(420);
      Object.assign(X, { sp: to, tsp: to, fm: N.fm, gif: N.gif }); if (oldNm === SP[from]?.n) X.nm = toN; const E = B.my[X.i]; if (E) { E.sp = to; E.nm = X.nm; E.fm = P?.fm; }
      const [hp, mhp] = hpOf(a[4]); if (mhp) X.mhp = mhp; X.hp = hp; paintHb(s, X); break; }
    case 'turn': await egFlash(); break;
    case 'win': break;
  }
}
const TERR = { 'Electric Terrain': 'el', 'Grassy Terrain': 'gr', 'Misty Terrain': 'mi', 'Psychic Terrain': 'ps' };
const FIELD_T = { 'Electric Terrain': ['발밑에 전기가 흐르기 시작했다!', '발밑의 전기가 사라졌다!'], 'Grassy Terrain': ['발밑에 풀이 무성해졌다!', '발밑의 풀이 사라졌다!'], 'Misty Terrain': ['발밑에 안개가 자욱해졌다!', '발밑의 안개가 사라졌다!'], 'Psychic Terrain': ['발밑이 이상한 느낌이 되었다!', '발밑의 이상한 느낌이 사라졌다!'],
  'Trick Room': ['시공이 뒤틀렸다!', '뒤틀린 시공이 원래대로 돌아왔다!'], Gravity: ['중력이 강해졌다!', '중력이 원래대로 돌아왔다!'], 'Magic Room': ['도구의 효과가 사라지는 공간이 되었다!', '도구의 효과가 원래대로 돌아왔다!'], 'Wonder Room': ['방어와 특수방어가 뒤바뀌는 공간이 되었다!', '방어와 특수방어가 원래대로 돌아왔다!'], 'Mud Sport': ['전기의 위력이 약해졌다!', '흙놀이의 효과가 사라졌다!'], 'Water Sport': ['불꽃의 위력이 약해졌다!', '물놀이의 효과가 사라졌다!'] };
// 지속 데미지 연출: 씨뿌리기 = 심은 쪽이 흡수, 스텔스록·압정 = 박힘, 조이기류 = 그 기술, 저주·악몽 = 그 기술
const TRAP = { 'Bind': 'bind', 'Wrap': 'wrap', 'Fire Spin': 'firespin', 'Whirlpool': 'whirlpool', 'Sand Tomb': 'sandtomb', 'Magma Storm': 'magmastorm', 'Clamp': 'clamp', 'Infestation': 'infestation', 'Snap Trap': 'bind', 'Thunder Cage': 'bind' };
// 지닌 도구가 움직일 때 본가 공통 연출 HELD_ITEM (열매·기합의띠·하양허브·선제공격손톱·생명의구슬·독독구슬 등 모두, v19.19 경완 '도구 효과음도 다 본가 기준으로')
const itemFx = s => moveFx(s, 'recover', false, '_item');
async function resFx(s, from, a) {
  const f = from.replace(/^(move|item|ability): /, ''), of = (a.find(x => /^\[of\] /.test(x)) || '').slice(5);
  if (f === 'Leech Seed') return moveFx(of ? sideOf(of) : other(s), 'absorb');
  if (f === 'Stealth Rock' || f === 'Spikes') return;   // v13.17 경완 '본가 효과로': 플래티넘은 연출·깜빡임 없이 HP 가 줄고 나서 '뾰족한 바위가 박혔다' (subscript_hazards_check)
  if (TRAP[f]) return moveFx(other(s), mvOf(TRAP[f]) && MFX[TRAP[f]] ? TRAP[f] : 'bind');
  if (f === 'Curse' || f === 'Nightmare') return moveFx(other(s), f === 'Curse' ? 'curse' : 'nightmare');
  if (f === 'Sandstorm' || f === 'Hail' || f === 'confusion' || f === 'Recoil') return;
  if (/^item: (Life Orb|Black Sludge|Sticky Barb)$/.test(from)) return itemFx(s);   // 본가: 지닌 도구로 HP 가 줄 때도 도구 연출, 깜빡임 없음 (subscript_lose_hp_from_item_with_message)
  if (/^(Life Orb|Rocky Helmet|Rough Skin|Iron Barbs|Black Sludge|Sticky Barb|Solar Power|Dry Skin|Bad Dreams|Salt Cure|Aftermath|Liquid Ooze)$/.test(f)) return hitFx(s);
}
const HEAL_FX = { 'Leftovers': '_item', 'Black Sludge': '_item', 'Shell Bell': '_item',   /* v19.18 경완 '먹다남은음식 본가 기준?': 본가는 지닌 도구 공통 연출(HELD_ITEM — 빛 모임·흰 번쩍·몸 늘었다 줄었다 2번) */ 'Aqua Ring': 'aquaring', 'Ingrain': 'ingrain', 'Wish': 'wish', 'Grassy Terrain': 'aquaring', 'Rain Dish': 'aquaring', 'Ice Body': 'aquaring', 'Poison Heal': 'aquaring', 'Dry Skin': 'aquaring' };
const IT_KO = { 'Sitrus Berry': '자뭉열매', 'Oran Berry': '오렌열매', 'Lum Berry': '리샘열매', 'Focus Sash': '기합의띠', 'Focus Band': '기합의머리띠', 'Air Balloon': '풍선', 'White Herb': '하양허브', 'Mental Herb': '멘탈허브', 'Power Herb': '파워풀허브', 'Leftovers': '먹다남은음식', 'Life Orb': '생명의구슬', 'Choice Scarf': '구애스카프', 'Choice Band': '구애머리띠', 'Choice Specs': '구애안경', 'Chesto Berry': '유루열매', 'Cheri Berry': '버치열매', 'Pecha Berry': '복슝열매', 'Rawst Berry': '복분열매', 'Aspear Berry': '배리열매', 'Persim Berry': '시마열매', 'Leppa Berry': '과사열매', 'Liechi Berry': '치리열매', 'Salac Berry': '캄라열매', 'Petaya Berry': '야타비열매', 'Ganlon Berry': '용아열매', 'Apicot Berry': '규살열매' };
const itKo = nm => { const id = toID(nm || ''); return (HOLD[id] && HOLD[id][0]) || IT_KO[nm] || nm || '도구'; };
function healMsg(n, from) { if (from === 'drain') return `${eun(n)} 상대의 체력을 흡수했다!`; const f = from.replace(/^(move|item|ability): /, ''), T = { 'Leftovers': '먹다남은음식으로 조금 회복했다!', 'Black Sludge': '검은진흙으로 조금 회복했다!', 'Aqua Ring': '아쿠아링으로 체력을 회복했다!', 'Ingrain': '뿌리로부터 양분을 흡수했다!', 'Wish': '희망사항이 이루어졌다!', 'Shell Bell': '조개껍질방울로 조금 회복했다!', 'Grassy Terrain': '그래스필드로 체력이 회복되었다!' }; return T[f] ? `${eun(n)} ${T[f]}` : `${n}의 체력이 회복되었다!`; }
const dmgFrom = (f, id) => { const n = who(id); f = f.replace(/^item: |^ability: /, ''); const T = { brn: `${n}${jong(nmIn(id)) ? '은' : '는'} 화상 데미지를 입었다!`, psn: `${n}${jong(nmIn(id)) ? '은' : '는'} 독에 의한 데미지를 입었다!`, tox: `${n}${jong(nmIn(id)) ? '은' : '는'} 독에 의한 데미지를 입었다!`, Recoil: `${n}${jong(nmIn(id)) ? '은' : '는'} 공격의 반동을 받았다!`, confusion: '영문도 모른 채 자신을 공격했다!', Sandstorm: `모래바람이 ${n}${jong(nmIn(id)) ? '을' : '를'} 덮쳤다!`, Hail: `싸라기눈이 ${n}${jong(nmIn(id)) ? '을' : '를'} 덮쳤다!`, 'Leech Seed': `씨뿌리기가 ${n}의 체력을 빼앗는다!`, 'Stealth Rock': `뾰족한 바위가 ${n}에게 박혔다!`, Spikes: `${n}${jong(nmIn(id)) ? '은' : '는'} 압정의 데미지를 입었다!`, Curse: `${n}${jong(nmIn(id)) ? '은' : '는'} 저주를 받고 있다!`, Nightmare: `${n}${jong(nmIn(id)) ? '은' : '는'} 악몽에 시달리고 있다!`, 'Life Orb': `${n}${jong(nmIn(id)) ? '은' : '는'} 생명이 조금 깎였다!`, 'Rocky Helmet': `${n}${jong(nmIn(id)) ? '은' : '는'} 울퉁불퉁멧으로 데미지를 입었다!` };
  const tr = f.replace(/^move: /, ''); if (TRAP[tr]) return `${n}${jong(nmIn(id)) ? '은' : '는'} ${mvKo(toID(tr))}의 데미지를 입었다!`;   // v21.30: 썬더프리즌·집게덫이 '조이기'로 나오던 것
  const X2 = { recoil: `${eun(n)} 공격의 반동을 받았다!`, highjumpkick: `${eun(n)} 의욕이 넘쳐서 땅에 부딪쳤다!`, jumpkick: `${eun(n)} 의욕이 넘쳐서 땅에 부딪쳤다!`, 'Salt Cure': `${eun(n)} 소금절이 데미지를 입고 있다!`, 'Spiky Shield': `${eun(n)} 상처를 입었다!` }; return T[f] || X2[f] || ''; };
function statusMsg(n, st) { const T = { brn: '화상을 입었다!', par: '마비되어 기술이 나오기 어려워졌다!', slp: '잠들어 버렸다!', frz: '얼어붙었다!', psn: '독에 걸렸다!', tox: '맹독을 입었다!' }; return `${eun(n)} ${T[st] || '상태 이상이 되었다!'}`; }
function cureMsg(n, st) { const T = { slp: '눈을 떴다!', frz: '얼음 상태가 나았다!', par: '마비가 풀렸다!', brn: '화상이 나았다!', psn: '독이 사라졌다!', tox: '독이 사라졌다!' }; return `${eun(n)} ${T[st] || '상태가 나았다!'}`; }
function cantMsg(n, r) { const T = { par: '몸이 저려서 움직일 수 없다!', slp: '쿨쿨 잠들어 있다.', frz: '얼어버려서 움직일 수 없다!', flinch: '풀이 죽어 기술을 쓸 수 없었다!', recharge: '공격의 반동으로 움직일 수 없다!', nopp: '기술의 남은 PP 가 없다!', Attract: '헤롱헤롱해서 기술을 쓸 수 없었다!', 'Focus Punch': '집중이 흐트러져서 기술을 쓸 수 없다!' }; if (r === 'Shell Trap') return `${n}의 트랩셸은 불발로 끝났다!`; return `${eun(n)} ${T[r] || '움직일 수 없다!'}`; }   /* 경완 '트랩셸 했는데 폭거북스는 움직일 수 없다! 뜨는 이유는?' — 트랩셸·힘껏펀치·헤롱헤롱 실패 본가 문장 */
function startMsg(n, w) { w = (w || '').replace('move: ', ''); const T = { confusion: `${eun(n)} 혼란에 빠졌다!`, Substitute: `${n}의 대타가 나타났다!`, 'Leech Seed': `${n}에게 씨앗을 심었다!`, Taunt: `${eun(n)} 도발에 넘어가 버렸다!`, Encore: `${eun(n)} 앙코르를 받았다!`, Attract: `${eun(n)} 헤롱헤롱해졌다!`, typechange: '', 'Focus Energy': `${eun(n)} 의욕이 넘치고 있다!`, Disable: `${n}의 기술을 쓸 수 없게 되었다!`, Yawn: `${eun(n)} 졸음이 오기 시작했다!`, perish3: `${n}의 멸망의 카운트가 3이 되었다!`, perish2: `${n}의 멸망의 카운트가 2가 되었다!`, perish1: `${n}의 멸망의 카운트가 1이 되었다!`, perish0: `${n}의 멸망의 카운트가 0이 되었다!`, Torment: `${eun(n)} 트집을 잡혔다!`, 'Magnet Rise': `${eun(n)} 전자력으로 떠올랐다!`, 'Aqua Ring': `${eun(n)} 물의 베일로 몸을 감쌌다!`, Ingrain: `${eun(n)} 뿌리를 뻗었다!`, Curse: `${eun(n)} 저주를 받았다!`, Nightmare: `${eun(n)} 악몽을 꾸기 시작했다!`, 'Heal Block': `${eun(n)} 회복할 수 없게 되었다!`, Embargo: `${eun(n)} 도구를 쓸 수 없게 되었다!`, Stockpile: '', Charge: `${eun(n)} 전기를 모으고 있다!`, Imprison: `${eun(n)} 봉인을 걸었다!`, Telekinesis: `${eun(n)} 공중에 떠올랐다!`, 'Smack Down': `${eun(n)} 떨어졌다!`, 'Salt Cure': `${eun(n)} 소금에 절여졌다!`, 'Future Sight': `${eun(n)} 미래를 예지했다!`, 'Doom Desire': `${eun(n)} 파멸의소원을 미래에 맡겼다!`, Uproar: `${eun(n)} 소란을 피우고 있다!` }; return T[w] ?? ''; }
function endMsg(n, w) { w = (w || '').replace('move: ', ''); const T = { confusion: `${n}의 혼란이 풀렸다!`, Substitute: `${n}의 대타는 사라져 버렸다…`, Taunt: `${n}의 도발 효과가 풀렸다!`, Encore: `${n}의 앙코르 상태가 풀렸다!`, Disable: `${n}의 사슬묶기가 풀렸다!`, Yawn: '', 'Magnet Rise': `${n}의 전자력이 사라졌다!`, 'Heal Block': `${n}의 회복봉인이 풀렸다!`, Torment: '', 'Leech Seed': `${n}의 씨앗이 떨어졌다!`, 'Salt Cure': '', 'Future Sight': `${eun(n)} 미래예지 공격을 받았다!`, 'Doom Desire': `${eun(n)} 파멸의소원 공격을 받았다!`, ...Object.fromEntries(Object.keys(TRAP).map(k => [k, `${eun(n)} ${mvKo(toID(k))}에서 풀려났다!`])) }; return T[w] ?? ''; }
/* v23.69 경완 '테라스탈 버튼에는 타입 아이콘': v23.71 본가 테라 타입 보석 아이콘 (Pokémon Showdown sprites/types/Tera<타입>.png, gym/img/dbk/Tera/ty/<번호>.png) */ const TERA_I = Object.fromEntries(['Normal', 'Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark', 'Fairy', 'Stellar'].map((n, i) => [n, i + 1]));
const TYK = { Normal: '노말', Fire: '불꽃', Water: '물', Grass: '풀', Electric: '전기', Ice: '얼음', Fighting: '격투', Poison: '독', Ground: '땅', Flying: '비행', Psychic: '에스퍼', Bug: '벌레', Rock: '바위', Ghost: '고스트', Dragon: '드래곤', Dark: '악', Steel: '강철', Fairy: '페어리', Stellar: '스텔라' };
/* v20.75 경완 '효과나 문장 빼먹은 특성 검토': 특성 줄('ability: 이름')이 따로 오는 cant·-block·-start·-end·-activate 에 특성 창+본가 문장 */
const AB_ANN = { pressure: n => `${eun(n)} 프레셔를 발하고 있다!`, moldbreaker: n => `${n}의 틀깨기!`, teravolt: n => `${eun(n)} 파직파직한 오라를 발하고 있다!`, turboblaze: n => `${eun(n)} 활활 타오르는 오라를 발하고 있다!`, airlock: () => '날씨의 영향이 없어졌다!', cloudnine: () => '날씨의 영향이 없어졌다!', unnerve: (n, id) => `${sideOf(id) === 'p' ? '상대 편' : '우리 편'}은 긴장해서 나무열매를 먹을 수 없게 되었다!`, asoneglastrier: (n, id) => `${sideOf(id) === 'p' ? '상대 편' : '우리 편'}은 긴장해서 나무열매를 먹을 수 없게 되었다!`, asonespectrier: (n, id) => `${sideOf(id) === 'p' ? '상대 편' : '우리 편'}은 긴장해서 나무열매를 먹을 수 없게 되었다!`, darkaura: n => `${eun(n)} 다크오라를 발하고 있다!`, fairyaura: n => `${eun(n)} 페어리오라를 발하고 있다!`, aurabreak: n => `${eun(n)} 모든 오라를 제압한다!`, comatose: n => `${eun(n)} 꿈속을 헤매고 있다!`, neutralizinggas: () => '주변이 화학변화가스로 가득 찼다!', vesselofruin: n => `${n}의 재앙의그릇으로 주위의 특수공격이 약해졌다!`, swordofruin: n => `${n}의 재앙의검으로 주위의 방어가 약해졌다!`, tabletsofruin: n => `${n}의 재앙의목간으로 주위의 공격이 약해졌다!`, beadsofruin: n => `${n}의 재앙의구슬로 주위의 특수방어가 약해졌다!` };   // v21.30: 나올 때 특성 창 다음 본가 문장
const HADRON = n => `${eun(n)} 일렉트릭필드를 전개하여 미래 기관을 가동했다!`;   // v21.31 경완 '기억 안 나면 검색': 나무위키 특성 문서 — 이미 일렉트릭필드여도 나올 때 이 문장
const AB_ACT = { hadronengine: HADRON, stickyhold: n => `${n}의 도구는 빼앗을 수 없다!`, suctioncups: n => `${eun(n)} 흡반으로 단단히 달라붙어 있다!`, quickdraw: n => `${eun(n)} 퀵드로로 먼저 행동할 수 있게 되었다!`, telepathy: n => `${eun(n)} 아군의 공격을 피했다!`, guarddog: n => `${eun(n)} 밀려나지 않는다!`, magicguard: () => '', disguise: n => `${n}의 탈이 대신 공격을 받았다!`, icface: () => '', screencleaner: () => '모든 벽이 사라졌다!', symbiosis: n => `${eun(n)} 도구를 건네주었다!`, battlebond: n => `${eun(n)} 트레이너와의 유대가 깊어졌다!`, mimicry: n => `${n}의 타입이 원래대로 돌아왔다!` };
function actMsg(n, w, o = '상대', x = []) { w = (w || '').replace('move: ', ''); const T = { confusion: `${eun(n)} 혼란에 빠져 있다!`, Protect: `${eun(n)} 공격으로부터 몸을 지켰다!`, Substitute: '대타가 대신 공격을 받았다!', 'Destiny Bond': `${eun(n)} 상대를 길동무로 삼았다!`, Endure: `${eun(n)} 공격을 버텼다!`,
    // v21.30 경완 '본가랑 다른 거 검토': 묶는 기술 시작·헤롱헤롱·흰안개·방울소리·원한 등 본가 문장
    Bind: `${eun(n)} ${o}에게 조이기를 당했다!`, Wrap: `${eun(n)} ${o}에게 김밥말이를 당했다!`, 'Fire Spin': `${eun(n)} 불꽃의 소용돌이에 갇혔다!`, Whirlpool: `${eun(n)} 소용돌이에 갇혔다!`, 'Sand Tomb': `${eun(n)} 모래지옥에 갇혔다!`, 'Magma Storm': `${eun(n)} 마그마의 소용돌이에 갇혔다!`, Clamp: `${eun(o)} ${eul(n)} 껍질에 끼웠다!`, Infestation: `${eun(n)} ${o}에게 엉겨붙기를 당했다!`, 'Snap Trap': `${eun(n)} 집게덫에 걸렸다!`, 'Thunder Cage': `${eun(o)} ${eul(n)} 가두었다!`,
    'Fickle Beam': `${eun(n)} 전력을 다하기 시작했다!`,   // v21.36 경완이 붙여 준 나무위키 변덕레이저 문장
    Attract: `${eun(n)} ${o}에게 헤롱헤롱하다!`, Mist: `${eun(n)} 흰안개에 지켜지고 있다!`, 'Heal Bell': '방울소리가 울려 퍼졌다!', Aromatherapy: '기분 좋은 향기가 퍼졌다!', 'Lock-On': `${eun(n)} ${eul(o)} 겨냥했다!`, 'Mind Reader': `${eun(n)} ${eul(o)} 겨냥했다!`,
    Spite: x[0] ? `${n}의 ${mvKo(toID(x[0]))}의 PP가 ${x[1] || ''} 줄었다!` : '', 'Eerie Spell': x[0] ? `${n}의 ${mvKo(toID(x[0]))}의 PP가 ${x[1] || ''} 줄었다!` : '', Sketch: x[0] ? `${eun(n)} ${eul(mvKo(toID(x[0])))} 스케치했다!` : '',
    'Psychic Terrain': `${eun(n)} 사이코필드에 지켜지고 있다!`, 'Quick Guard': `${eun(n)} 퍼스트가드로 지켜지고 있다!`, 'Wide Guard': `${eun(n)} 와이드가드로 지켜지고 있다!`, 'Crafty Shield': `${eun(n)} 트릭가드로 지켜지고 있다!`, 'Mat Block': `${eun(n)} 다다미가드로 지켜지고 있다!`,
    Struggle: `${n}에게는 쓸 수 있는 기술이 없다!`, 'Skill Swap': `${eun(n)} 서로의 특성을 바꿨다!`, 'Speed Swap': `${eun(n)} ${wa(o)} 스피드를 바꿨다!`, 'Power Split': `${eun(n)} 상대와 힘을 나누었다!`, 'Guard Split': `${eun(n)} 상대와 수비를 나누었다!`, trapped: `${eun(n)} 도망칠 수 없다!` }; return T[w] ?? ''; }
function sideMsg(sd, w, on) { const mine = sd.startsWith('p1'), who2 = mine ? '우리 편' : '상대 편'; w = (w || '').replace('move: ', ''); const T = { Reflect: on ? `리플렉터로 ${who2}의 물리 공격에 강해졌다!` : `${who2}의 리플렉터가 사라졌다!`, 'Light Screen': on ? `빛의장막으로 ${who2}의 특수 공격에 강해졌다!` : `${who2}의 빛의장막이 사라졌다!`, Spikes: on ? `${who2} 발밑에 압정이 뿌려졌다!` : '', 'Stealth Rock': on ? `${who2} 주변에 뾰족한 바위가 떠다니기 시작했다!` : '', Tailwind: on ? `${who2}에 순풍이 불기 시작했다!` : `${who2}의 순풍이 멈췄다!`, Safeguard: on ? `${who2}는 신비의 베일에 감싸였다!` : `${who2}의 신비의 베일이 사라졌다!`, 'Toxic Spikes': on ? `${who2} 발밑에 독압정이 뿌려졌다!` : `${who2} 발밑의 독압정이 사라졌다!`, 'Sticky Web': on ? `${who2} 발밑에 끈적끈적네트가 펼쳐졌다!` : '', Mist: on ? `${who2}는 흰안개에 둘러싸였다!` : `${who2}의 흰안개가 사라졌다!`, 'Lucky Chant': on ? `행운의 주문으로 ${who2}에 급소가 맞지 않게 되었다!` : '', 'Aurora Veil': on ? `오로라베일로 ${who2}의 물리·특수 공격에 강해졌다!` : `${who2}의 오로라베일이 사라졌다!` }; return T[w] || ''; }

// ---------- 연출 (4세대 느낌. 기술별 본가 연출은 다음 단계에서 기술마다 붙인다) ----------
const TY_FX = { 10: '#ff7a30', 11: '#48a0ff', 13: '#ffe040', 15: '#a8f0ff', 4: '#c060e0', 8: '#7058a8', 18: '#ff9ed8', 6: '#b8a058', 5: '#d8b060', 2: '#e05030', 14: '#ff70b0', 12: '#68d048', 3: '#a8c8ff', 7: '#a8c020', 9: '#c8c8d8', 16: '#7050f0', 17: '#504048', 1: '#f8f8f8' };
// 기술 연출: 플래티넘 원본 대본(gym/mvfx.json, tools/gym/mkanim.py)대로 소리·흔들기·움직임·배경·색 번쩍을 같은 박자(1/30초)에.
// 파티클은 원본 방출기 그대로 gymb/spl.js 가 그린다 ('p' 사건). 대본이 없는 기술만 타입 색 불꽃('e').
const FR = 1000 / 30;
const CTR = { e: [176, 56], p: [80, 104] };
const other = s => s[0] === 'p' ? 'e' : 'p';
function tintOf(side) {   // 포켓몬 색 덮기용 SVG 필터 (한 번 만든다)
  let f = el.querySelector(`#btTint${side}`);
  if (!f) {
    let svg = el.querySelector('svg.bt-defs');
    if (!svg) { svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'bt-defs'); svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.style.position = 'absolute'; el.appendChild(svg); }
    svg.insertAdjacentHTML('beforeend', `<filter id="btTint${side}" color-interpolation-filters="sRGB"><feFlood flood-color="#fff" flood-opacity="0"/><feComposite in2="SourceAlpha" operator="in"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode/></feMerge></filter>`);
    f = el.querySelector(`#btTint${side}`);
  }
  return f.querySelector('feFlood');
}
function emit(where, s, col, ms) {
  const fx = $b('.bt-fx'), [ax, ay] = CTR[s], [dx, dy] = CTR[other(s)];
  const one = (x, y, tx, ty, d) => { const i = document.createElement('i'); i.className = 'em'; i.style.left = x + 'px'; i.style.top = y + 'px'; i.style.setProperty('--c', col); i.style.setProperty('--dx', tx + 'px'); i.style.setProperty('--dy', ty + 'px'); i.style.animationDuration = d + 'ms'; fx.appendChild(i); setTimeout(() => i.remove(), d + 50); };
  if (where === 'ad' || where === 'da') {
    const [x0, y0, x1, y1] = where === 'ad' ? [ax, ay, dx, dy] : [dx, dy, ax, ay];
    for (let k = 0; k < 6; k++) setTimeout(() => B && one(x0 + rnd(-4, 4), y0 + rnd(-4, 4), x1 - x0 + rnd(-6, 6), y1 - y0 + rnd(-6, 6), ms * .7), k * ms / 14);
    return;
  }
  const [x, y] = where === 'a' ? [ax, ay] : where === 'c' ? [128, 80] : [dx, dy];
  for (let k = 0; k < 9; k++) { const t = k / 9 * Math.PI * 2 + rnd(0, .5), r = rnd(14, 28); setTimeout(() => B && one(x + rnd(-6, 6), y + rnd(-6, 6), Math.cos(t) * r, Math.sin(t) * r * .8, ms * .8), k * ms / 30); }
}
const MV_REP = { 1: ['tackle', 'hypervoice', 'growl'], 2: ['brickbreak', 'aurasphere', 'bulkup'], 3: ['wingattack', 'airslash', 'roost'], 4: ['poisonjab', 'sludgebomb', 'toxic'], 5: ['earthquake', 'earthpower', 'mudsport'],
  6: ['rockslide', 'ancientpower', 'stealthrock'], 7: ['xscissor', 'bugbuzz', 'tailglow'], 8: ['shadowclaw', 'shadowball', 'confuseray'], 9: ['ironhead', 'flashcannon', 'irondefense'], 10: ['firepunch', 'flamethrower', 'willowisp'],
  11: ['waterfall', 'surf', 'raindance'], 12: ['leafblade', 'energyball', 'synthesis'], 13: ['thunderpunch', 'thunderbolt', 'thunderwave'], 14: ['zenheadbutt', 'psychic', 'calmmind'], 15: ['icepunch', 'icebeam', 'hail'],
  16: ['dragonclaw', 'dragonpulse', 'dragondance'], 17: ['crunch', 'darkpulse', 'nastyplot'], 18: ['tackle', 'charm', 'charm'] };
// 원본 대본에서 포켓몬 그림 조작(어둡게·늘이기 등)이 빠져 소리만 나던 기술 31개에 비슷한 움직임을 더한다 (경완 2026-10-28 '나이트헤드 연출이 없음')
// [종류, 시각(1/30초), …] — f 색 덮기 [대상, 색, 세기(16), 길이] / k 흔들기 [대상, x, y, 간격, 횟수] / m 움직임 [대상, x, y, 프레임] / z 늘이기 [대상, 가로, 세로, 길이] / e 불꽃 [대상, 길이]
const MFX_ADD = {
  psychic: [['y', 3, 'd', 27, 9], ['f', 6, 'd', '#e070d0', 9, 22]],   /* v16.20 경완 '사이코키네시스 효과가 없네': 본가처럼 맞는 쪽이 일렁이고 분홍 빛 */
  confusion: [['y', 3, 'd', 21, 6]],
  nightshade: [['f', 6, 'a', '#201830', 16, 30], ['e', 24, 'ad', 16], ['f', 40, 'd', '#000', 14, 16], ['k', 40, 'd', 3, 0, 1, 5]],
  constrict: [['f', 2, 'd', '#c8a060', 10, 16], ['z', 2, 'd', .85, 1, 16], ['k', 6, 'd', 2, 0, 1, 5]],
  magnitude: [['k', 0, 'bg', 4, 2, 1, 10], ['k', 0, 'd', 4, 0, 1, 10]],
  glare: [['f', 4, 'a', '#ffd040', 14, 12], ['e', 10, 'ad', 10], ['k', 22, 'd', 1, 0, 1, 4]],
  meanlook: [['f', 4, 'a', '#000', 12, 16], ['k', 22, 'd', 1, 0, 1, 4]],
  scaryface: [['z', 0, 'a', 1.15, 1.15, 16], ['f', 4, 'a', '#000', 10, 14], ['k', 20, 'd', 2, 0, 1, 5]],
  bulkup: [['z', 0, 'a', 1.1, 1.05, 12], ['z', 14, 'a', 1.1, 1.05, 12], ['f', 0, 'a', '#e05030', 10, 26]],
  growth: [['z', 0, 'a', 1.15, 1.15, 20], ['f', 0, 'a', '#60c050', 10, 22]],
  meditate: [['f', 0, 'a', '#e080f0', 12, 26], ['m', 0, 'a', 0, -4, 6], ['m', 14, 'a', 0, 4, 6]],
  irondefense: [['f', 0, 'a', '#d8d8e8', 14, 24]],
  minimize: [['z', 0, 'a', .5, .5, 24]],
  camouflage: [['f', 0, 'a', '#80b880', 12, 24]],
  flash: [['f', 0, 'd', '#fff', 16, 14], ['f', 0, 'a', '#fff', 12, 10]],
  foresight: [['f', 6, 'd', '#ff5050', 10, 12], ['f', 20, 'd', '#ff5050', 10, 12]],
  lockon: [['f', 6, 'd', '#ff3030', 12, 10], ['k', 6, 'd', 1, 0, 1, 3]],
  kinesis: [['f', 0, 'a', '#e080f0', 10, 16], ['k', 8, 'd', 2, 0, 1, 6]],
  tailwhip: [['m', 0, 'a', 5, 0, 2], ['m', 3, 'a', -10, 0, 3], ['m', 7, 'a', 10, 0, 3], ['m', 11, 'a', -5, 0, 2]],
  metronome: [['m', 0, 'a', 4, 0, 3], ['m', 4, 'a', -8, 0, 4], ['m', 9, 'a', 8, 0, 4], ['m', 14, 'a', -4, 0, 3]],
  assist: [['m', 0, 'a', 0, -6, 3], ['m', 5, 'a', 0, 6, 3], ['f', 0, 'a', '#ffffff', 8, 12]],
  followme: [['m', 0, 'a', 0, -6, 3], ['m', 5, 'a', 0, 6, 3], ['m', 10, 'a', 0, -6, 3], ['m', 15, 'a', 0, 6, 3]],
  memento: [['f', 0, 'a', '#000', 16, 26], ['f', 24, 'd', '#000', 10, 14]],
  grudge: [['f', 0, 'd', '#6040a0', 12, 20]],
  spite: [['f', 0, 'd', '#6040a0', 12, 16], ['k', 8, 'd', 2, 0, 1, 4]],
  torment: [['f', 0, 'd', '#e04838', 10, 16], ['k', 4, 'd', 2, 0, 1, 6]],
  swagger: [['z', 0, 'a', 1.1, 1.1, 14], ['k', 14, 'd', 2, 0, 1, 4]],
  roleplay: [['m', 0, 'a', 12, -4, 4], ['m', 10, 'a', -12, 4, 4]],
  trick: [['m', 0, 'a', 10, 0, 4], ['m', 0, 'd', 10, 0, 4], ['m', 8, 'a', -10, 0, 4], ['m', 8, 'd', -10, 0, 4]],
  switcheroo: [['m', 0, 'a', 10, 0, 4], ['m', 0, 'd', 10, 0, 4], ['m', 8, 'a', -10, 0, 4], ['m', 8, 'd', -10, 0, 4]],
  doomdesire: [['k', 30, 'd', 3, 0, 1, 6]],
  trickroom: [['k', 0, 'bg', 2, 2, 1, 8]],
};
function mfxAdd() { for (const [k, L] of Object.entries(MFX_ADD)) { const v = MFX[k]; if (!v) continue;
  (Array.isArray(v[0]) ? v : [v]).forEach(A => { if (A.added) return; A.added = 1; A[1].push(...L); A[0] = Math.max(A[0], ...L.map(e => e[1] + (e[0] === 'k' ? (e[5] + 1) * e[6] * 2 : e[0] === 'e' || e[0] === 'y' ? e[3] : e[0] === 'z' ? e[5] : e[0] === 'f' ? e[5] : e[5] || 4))); }); } }
// 본가 연출이 어색한 기술은 다른 기술 연출로 (경완 2026-10-30 '세차게 휘두르기 모션 물기라서 어색해' → 몸을 휘둘러 치는 힘껏치기)
const MV_SUB = { thrash: 'slam' };
const MV_LIKE = { falsesurrender: 'feintattack', honeclaws: 'sharpen', poweruppunch: 'megapunch', jetpunch: 'machpunch', ragefist: 'shadowpunch', plasmafists: 'thunderpunch', brutalswing: 'thrash', nihillight: 'dragonpulse' };   /* v14.91 경완 '세차게휘두르기가 물기 모션': 몸을 휘두르는 난동부리기 연출로 */   /* v14.08 경완 '손톱갈기 모션 어색': 악 타입 변화 대표(나쁜음모 검은 기운) 대신 같은 '갈아서 날 세우기' 기술인 각지기 연출 */
// v13.17 경완 '울음소리 기술은 포켓몬 울음소리': 본가 플래티넘 연출(PlayPokemonCry)처럼 쓰는 포켓몬의 울음소리
const CRY_MV = new Set(['growl', 'roar', 'howl', 'hypervoice', 'chatter', 'nobleroar', 'snarl', 'partingshot', 'echoedvoice', 'round', 'boomburst', 'disarmingvoice', 'relicsong', 'sparklingaria', 'overdrive', 'clangingscales', 'torchsong', 'alluringvoice', 'psychicnoise']);   // v14.81 경완 '에코보이스 효과음 없음': 하이퍼보이스 연출을 빌리는 5세대 이후 소리 기술도 울음소리
// 2턴 기술 모으는 턴 연출 (mvfx.json 의 기술id_c). 플래티넘에 없는 기술은 비슷한 기술 것으로
const CHG_LIKE = { solarblade: 'solarbeam', phantomforce: 'shadowforce', skydrop: 'fly', meteorbeam: 'skullbash', electroshot: 'skullbash', geomancy: 'solarbeam', freezeshock: 'skyattack', iceburn: 'skyattack' };
const chgOf = id => MFX[id + '_c'] ? id + '_c' : CHG_LIKE[id] && MFX[CHG_LIKE[id] + '_c'] ? CHG_LIKE[id] + '_c' : null;
/* v24.21 더블: 쓰는 자리·맞는 자리가 두 번째 자리면 연출 동안 그 칸을 첫 자리 이름표로 바꿔 끼움 (칸 위치는 data-sl 그대로), 파티클 판은 맞는 자리만큼 옮김 */
async function moveFx(s, id, miss, fx, t) {
  if (!B?.dbl || !el) return moveFx1(s, id, miss, fx);
  const tg = window.PSim?.Dex.moves.get(id)?.target, self = tg === 'self' || tg === 'adjacentAllyOrSelf' || tg === 'allySide' || tg === 'allies';
  const d = t && t[0] !== s[0] ? t : null, sw = [], o = self ? s : d || other(s);
  if (s[1]) sw.push(s[0]); if (d && d[1]) sw.push(d[0]);
  const flip = k => ['mw', 'mon'].forEach(n => el.querySelectorAll(`.bt-${n}.${k}`).forEach(x => x.classList.toggle('s2')));
  const fxL = ['.bt-ptc', '.bt-fx'].map(q => $b(q)).filter(Boolean);   /* 경완 '더블 배틀 중간에 포켓몬 바뀌고 나서 화면 전체 덮는 기술 연출 좌우 여백': 5세대 이후 연출 판(bt-essb·bt-essf)은 옮기지 않음 — 그 판은 포켓몬 실제 자리를 재서 그리므로(essfx center) 옮기면 판 가장자리가 비고 자리도 두 번 어긋남 */
  sw.forEach(flip); fxL.forEach(x => { x.style.translate = `${slx(o)}px ${sly(o)}px`; });
  try { return await moveFx1(s[0], id, miss, fx); } finally { if (el) { sw.forEach(flip); fxL.forEach(x => { x.style.translate = ''; }); } }
}
/* v25.38 경완 '엉 그렇게 해줘봐': 다이맥스·거다이맥스 기술은 Gen 9 팩에 연출이 없어서('~ Max Moves ~' 칸이 비어 있음) 쇼다운처럼 같은 타입 Z기술 연출을 빌리고, 붉은 테두리 빛·화면 흔들림을 더함 */
const MAX_ZT = { Normal: 'breakneckblitz', Fighting: 'alloutpummeling', Flying: 'supersonicskystrike', Poison: 'aciddownpour', Ground: 'tectonicrage', Rock: 'continentalcrush', Bug: 'savagespinout', Ghost: 'neverendingnightmare', Steel: 'corkscrewcrash', Fire: 'infernooverdrive', Water: 'hydrovortex', Grass: 'bloomdoom', Electric: 'gigavolthavoc', Psychic: 'shatteredpsyche', Ice: 'subzeroslammer', Dragon: 'devastatingdrake', Dark: 'blackholeeclipse', Fairy: 'twinkletackle' };
const MAX_Z1 = { maxguard: 'banefulbunker', maxdarkness: 'maliciousmoonsault', gmaxsnooze: 'maliciousmoonsault' };
const maxZ = id => { if (!/^g?max[a-z]/.test(id || '')) return null; const m = window.PSim?.Dex.moves.get(id); if (!m?.exists || !(m.isMax || /^G-?Max|^Max /.test(m.name))) return null; return MAX_Z1[id] || MAX_ZT[m.type] || null; };
async function maxFx(s, z) {
  const top = $b('.bt-top'); if (!top) return essFx(s, z);
  const v = document.createElement('div'); v.className = 'bt-gxv'; top.appendChild(v); vib(1);
  const a = B.fast ? 2 : 3, sh = top.animate([{ translate: '0 0' }, { translate: `${-a}px ${a / 2}px` }, { translate: `${a}px ${-a / 2}px` }, { translate: `${-a / 2}px ${-a / 2}px` }, { translate: `${a / 2}px ${a / 2}px` }, { translate: '0 0' }], { duration: 240, iterations: Infinity });
  try { return await essFx(s, z); }
  finally { sh.cancel(); v.classList.add('out'); setTimeout(() => v.remove(), 400); }
}
async function moveFx1(s, id, miss, fx) {
  { const z = !fx && maxZ(id); if (z) { if (!miss) await maxFx(s, z); return; } }
  const m = mvOf(id); if (miss) return; if (!m) { if (!fx) await essFx(s, id); return; }   /* Z기술은 기술 표에 없어서 Gen 9 팩 연출만 */ const ty = m[2], cat = fx ? 2 : m[3], col = TY_FX[ty] || '#fff';
  if (CRY_MV.has(id)) { const X = B.act[s]; try { if (X) GA.cry?.(X.sp, 0, 1, CRY_K); } catch (e) {} }
  let A = MFX[fx || MV_SUB[id] || id]; if (A && Array.isArray(A[0])) A = A[s[0] === 'p' ? 0 : 1];
  if (!A && !fx && await essFx(s, id)) return;
  // 5세대 이후 주먹 기술은 비슷한 4세대 주먹 연출로 (경완 2026-10-29 '그로우펀치가 당수 모션')
  if (!A && MV_LIKE[id]) { A = MFX[MV_LIKE[id]]; if (A && Array.isArray(A[0])) A = A[s[0] === 'p' ? 0 : 1]; }
  // 5세대 이후 기술: 같은 타입·분류의 4세대 기술 연출을 빌린다
  if (!A) { const r = MV_REP[ty]?.[cat]; A = r && MFX[r]; if (A && Array.isArray(A[0])) A = A[s[0] === 'p' ? 0 : 1]; }
  if (!A) {   // 그래도 없으면 분류에 따라 간단히
    A = cat === 0 ? [14, [['s', 0, '050', 'd'], ['m', 0, 'a', 14, -8, 2], ['e', 2, 'd', 12], ['k', 2, 'd', 2, 0, 1, 2], ['m', 4, 'a', -14, 8, 2]]]
      : cat === 1 ? [26, [['s', 0, 'W207', 'm'], ['e', 0, 'ad', 18], ['e', 14, 'd', 12], ['k', 16, 'd', 2, 0, 1, 2]]]
      : [20, [['s', 0, 'W287', 'a'], ['f', 0, 'a', col, 10, 20]]];
  }
  // 원본 대본에 몸 움직임이 없는 공격 기술(쪼기·흡수 등): 파티클만으론 잘 안 보여서 쳐들어가기·맞고 흔들림을 덧붙인다 (경완 2026-10-29 '쪼기 모션 및 효과 없음')
  if (cat < 2 && !A[1].some(e => e[0] === 'm' || e[0] === 'k')) {
    const hit = A[1].find(e => e[0] === 's' && e[3] === 'd')?.[1] ?? Math.round(A[0] / 2), n = Math.max(3, Math.round(A[0] / 3));
    A = [A[0], [...A[1], ...(/^(earthquake|magnitude)$/.test(id) ? [['k', 0, 'bg', 3, 0, 1, n], ['k', 0, 'd', 3, 0, 1, n]]
      : cat === 0 ? [['m', Math.max(0, hit - 3), 'a', 14, -8, 2], ['m', hit + 1, 'a', -14, 8, 2], ['k', hit, 'd', 2, 0, 1, 3]] : [['k', hit, 'd', 2, 0, 1, 3]])]];
  }
  // 자기에게 쓰는 기술(달빛·HP회복 등): 본가처럼 맞는 쪽 = 쓰는 쪽 (v19.18 경완 '달빛 회복 효과는 내 포켓몬 위에')
  const tg = window.PSim?.Dex.moves.get(id)?.target, me = tg === 'self' || tg === 'adjacentAllyOrSelf' || tg === 'allySide' || tg === 'allies';
  const sp = B.fast ? .6 : 1, F = FR * sp, side = w => w === 'a' || me ? s : other(s), mw = w => $b(SEL('mw', side(w)));
  const pan = w => w === 'a' ? panOf(s) : w === 'd' ? panOf(side('d')) : 0;
  // 원본 파티클: 그림을 다 받은 뒤 다른 연출과 같은 박자로 시작
  let spl = null;
  if (A[1].some(e => e[0] === 'p')) {
    await Promise.race([loadSpl(), wait(1500)]);
    if (window.GymSPL && B) { extCv($b('.bt-ptc'), 256, 192, 1); { const pc = $b('.bt-ptc'), sun = id === 'sunnyday'; pc.style.translate = sun ? '48px 0' : ''; pc.style.scale = sun ? '-1 1' : ''; }   /* v24.91 경완 '쾌청 빛 효과 빛줄기에 맞춰서 오른쪽으로': 햇빛 파티클을 빛줄기 나오는 오른쪽 위로 · v24.92 경완 '쾌청 알갱이 좌우 반전도': 좌우 뒤집고 자리 다시 맞춤 */
      spl = window.GymSPL.start($b('.bt-ptc'), A[1], s, F, VER, me); await Promise.race([spl.ready, wait(2000)]); }
    if (!B) { spl?.stop(); return; }
    spl?.go();
  }
  const pos = { p: [0, 0], e: [0, 0] }, setPos = sd => { $b(SEL('mw', sd)).style.translate = `${pos[sd][0]}px ${pos[sd][1]}px`; };
  const job = [];
  for (const e of A[1]) {
    const t = e[1] * F, k = e[0];
    job.push(new Promise(res => setTimeout(() => { if (!B) return res();
      if (k === 's') se(e[2], { pan: e[3] === 'm' ? 0 : pan(e[3]) });
      else if (k === 'k') {
        const tg = e[2] === 'bg' ? [$b('.bt-bg')] : e[2] === 'ad' ? [mw('a'), mw('d')] : [mw(e[2])], n = Math.max(1, e[6]) * 2, iv = (e[5] + 1) * F;
        tg.forEach(x => x.animate(Array.from({ length: n + 1 }, (_, i) => ({ transform: i === n ? 'none' : `translate(${(i % 2 ? -1 : 1) * e[3]}px,${(i % 2 ? -1 : 1) * e[4]}px)` })), { duration: n * iv, easing: `steps(${n})` }));
      } else if (k === 'm') {
        const sd = side(e[2]), fl = sd === 'e' ? -1 : 1, fr = Math.max(1, e[5]); const p0 = [...pos[sd]];
        pos[sd] = [p0[0] + e[3] * fl, p0[1] + e[4] * fl];
        $b(SEL('mw', sd)).animate([{ translate: `${p0[0]}px ${p0[1]}px` }, { translate: `${pos[sd][0]}px ${pos[sd][1]}px` }], { duration: fr * F, easing: `steps(${fr})`, fill: 'forwards' }); setPos(sd);
      } else if (k === 'b') {
        const d = $b('.bt-dim'); d.style.background = e[4]; d.style.setProperty('--fd', e[5] * F + 'ms'); d.style.opacity = e[3] / 16 * .75;
      } else if (k === 'f') {
        const fl = tintOf(side(e[2])), c = monEl(side(e[2])).querySelector('.clip'); fl.setAttribute('flood-color', e[3] === '#fff' ? '#fff' : e[3]); c.style.filter = `url(#btTint${side(e[2])})`;
        const half = e[5] / 2 * F, t0 = performance.now(), mx = Math.min(1, e[4] / 16);
        const step = () => { const u = (performance.now() - t0) / half; if (u >= 2 || !B) { fl.setAttribute('flood-opacity', 0); c.style.filter = ''; return; } fl.setAttribute('flood-opacity', (u < 1 ? u : 2 - u) * mx); requestAnimationFrame(step); }; step();
      } else if (k === 'e') emit(e[2], s, col, Math.max(10, e[3]) * F);
      else if (k === 'h') monEl(side(e[2])).style.visibility = e[3] ? 'hidden' : '';
      else if (k === 'z') { const c = monEl(side(e[2])).querySelector('.clip'); c.style.transformOrigin = '50% 100%'; c.animate([{ transform: 'none' }, { transform: `scale(${e[3]},${e[4]})` }, { transform: 'none' }], { duration: e[5] * F }); }
      else if (k === 'y') { const c = monEl(side(e[2])).querySelector('.clip'), a = e[4] || 8, cyc = 8 * F; c.style.transformOrigin = '50% 70%';   /* 일렁임: 좌우로 기울며 위아래로 출렁 (염동력) */
        c.animate([{ transform: 'none' }, { transform: `skewX(${a}deg) scale(${1 + a / 120},${1 - a / 160})` }, { transform: 'none' }, { transform: `skewX(${-a}deg) scale(${1 - a / 120},${1 + a / 160})` }, { transform: 'none' }], { duration: cyc, iterations: Math.max(1, Math.round(e[3] * F / cyc)), easing: 'ease-in-out' }); }
      else if (k === 'w') { const d = $b('.bt-dim'); d.style.background = col; d.style.setProperty('--fd', 8 * F + 'ms'); d.style.opacity = e[2] ? .35 : 0; }
      res();
    }, t)));
  }
  await wait(A[0] * F + 30);
  if (spl) { await Promise.race([spl.done, wait(1500)]); spl.stop(); }
  // 원래 자리로
  ['p', 'e'].forEach(sd => { const x = $b(SEL('mw', sd)); x.getAnimations().forEach(a => a.cancel()); x.style.translate = ''; monEl(sd).style.visibility = ''; });
  const d = $b('.bt-dim'); d.style.setProperty('--fd', '.2s'); d.style.opacity = 0;
}
// 맞음: 본가 효과음(굉장 H / 보통 M / 별로 L) + 4번 깜빡
async function hitFx(s, eff = 'M') { se('KOUKA_' + eff, { pan: panOf(s) }); vib(eff === 'H' ? 2 : eff === 'L' ? 0 : 1); const m = monEl(s); for (let i = 0; i < 4; i++) { m.classList.add('blink'); await wait(B?.fast ? 34 : 66); m.classList.remove('blink'); await wait(B?.fast ? 34 : 66); } }
// 능력 변화·상태 이상: 플래티넘 공통 연출의 소리
async function statFx(s, up) { const m = monEl(s); m.classList.add(up ? 'up' : 'down'); se(up ? 'W287' : 'W287B', { pan: panOf(s) }); await wait(640); m.classList.remove('up', 'down'); }
// [소리, 간격(1/30초), 횟수] (common_anims: burn·paralysis·sleep·freeze·poison)
const ST_SE = { brn: ['W172', 0, 1], par: ['W085C', 0, 1], slp: ['W173B', 20, 1], frz: ['W258', 8, 2], psn: ['W092D', 3, 3], tox: ['W092D', 3, 3], conf: ['W146', 4, 4] };
const stSe = (s, st) => { const x = ST_SE[st]; if (!x) return; for (let i = 0; i < x[2]; i++) se(x[0], { pan: panOf(s), at: i * x[1] / 30 }); };
// 본가처럼 상태 이상 연출 (경완 2026-10-28): 화상 = 불꽃이 피어오름, 독 = 보라 거품, 잠듦 = Z, 마비 = 번개, 얼음 = 얼음 조각. 걸릴 때·턴마다 데미지·못 움직일 때
const ST_P = { brn: ['f', 7], psn: ['b', 8], tox: ['b', 8], slp: ['z', 3], par: ['e', 5], frz: ['i', 6] };
// 특성 알림: 그 포켓몬 쪽 화면 위로 미끄러져 나오는 띠 (같은 특성이 줄줄이 오면 한 번만)
async function abPop(id, ab) {
  if (!id || !ab || !B) return; const s = sideOf(id), key = s + ab; if (B.abLast === key) return; B.abLast = key;
  const w = document.createElement('div'); w.className = `bt-abp ${s}`; w.innerHTML = `<small>${esc(who(id))}의</small><b>${esc(abKo(ab))}</b>`;
  $b('.bt-top')?.appendChild(w) || el.appendChild(w);
  await wait(30); w.classList.add('on'); loadEss().then(() => window.GymEss?.snd('abil', 100, 100)).catch(() => {});   /* 경완 2026-11-12: 특성 창 뜰 때 블랙·화이트 특성 소리 (EBS Gen 5 팩 BW_ability) */ await wait(B.fast ? 250 : 450);
  // v21.31 경완 '따라큐랑 싸웠을 때 탈 특성 안 나왔음': 본가처럼 특성 창은 뒤따르는 대사가 넘어갈 때까지 떠 있는다 (전엔 1.1초 뒤 사라져서 대사를 읽을 땐 이미 없었음)
  // 뒤따르는 대사가 없으면 조금 뒤 저절로 들어간다
  const t0 = Date.now(); (B.abHold = B.abHold || []).forEach(h => h.s === s && abOut(h)); B.abHold.push({ w, s, t0 });
  const iv = setInterval(() => { const h = B?.abHold?.find(x => x.w === w); if (!h) return clearInterval(iv); if (!B.msgOn && Date.now() - t0 > 1600) { clearInterval(iv); abOut(h); } }, 200); }
function abOut(h) { if (B?.abHold) B.abHold = B.abHold.filter(x => x !== h); h.w.classList.remove('on'); setTimeout(() => h.w.remove(), 240); }
async function abDone() { const L = B?.abHold || []; if (!L.length) return; L.slice().forEach(abOut); await wait(220); }
// 혼란: 본가처럼 머리 위로 병아리 셋이 빙글빙글 (플래티넘 status_effect 그림, 경완 2026-10-28)
// 그림에서 가장 위쪽 불투명 줄(머리)의 위치: 포켓몬 칸 기준 [x, y] (그림을 못 읽으면 null)
function headAt(m) {
  try { const im = m.querySelector('img'); if (!im || !im.naturalWidth || !im.offsetWidth) return null; const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, W, H).data;
    let top = -1, sx = 0, n = 0; for (let y = 0; y < H && (top < 0 || y < top + 6); y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 40) { if (top < 0) top = y; sx += x; n++; }
    if (top < 0) return null; const kx = im.offsetWidth / W, ky = im.offsetHeight / H, ir = im.getBoundingClientRect(), mr = m.getBoundingClientRect(), z = mr.width / m.offsetWidth || 1;
    return [(ir.left - mr.left) / z + sx / n * kx, (ir.top - mr.top) / z + (top + 4) * ky]; } catch (e) { return null; }
}
async function confFx(s) {
  const m = monEl(s); if (!m) return; stSe(s, 'conf');
  const w = document.createElement('div'); w.className = 'bt-conf'; w.innerHTML = '<i></i><i></i><i></i>'; m.appendChild(w);
  const hd = headAt(m); if (hd) w.style.top = hd[1] + 'px';   // 병아리 높이만 포켓몬 머리에 맞춘다. 좌우는 원래대로 가운데 (경완 2026-10-30 '좌우로 빠져나옴')
  const T = B?.fast ? 700 : 1300, N = 16;
  [...w.children].forEach((d, k) => d.animate(Array.from({ length: N + 1 }, (_, i) => { const t = (i / N + k / 3) * Math.PI * 2, z = Math.sin(t);
    return { transform: `translate(${Math.cos(t) * 26}px,${z * 6}px) scale(${.8 + z * .2})`, zIndex: z > 0 ? 2 : 0, opacity: i === 0 || i === N ? 0 : 1 }; }), { duration: T, easing: `steps(${N})` }));
  await wait(T); w.remove(); }
async function stFx(s, st, hurt = false) {
  const m = monEl(s); if (!m) return; m.style.setProperty('--fx', { brn: '#ff6030', par: '#ffe040', slp: '#a0a0c0', frz: '#a8f0ff', psn: '#c060e0', tox: '#a040c0' }[st] || '#fff'); stSe(s, st); m.classList.add('glow');
  const P = ST_P[st]; let w = null;
  if (P) { w = document.createElement('div'); w.className = `bt-stp ${P[0]}`; w.innerHTML = Array.from({ length: P[1] }, (_, i) => `<i style="--x:${Math.round((P[0] === 'z' ? 58 + i * 10 : 18 + (i * 64 / Math.max(1, P[1] - 1)) + (i % 2 ? 6 : -6)))}%;--d:${i * (P[0] === 'z' ? 260 : 90)}ms">${P[0] === 'z' ? 'Z' : ''}</i>`).join(''); m.appendChild(w); }
  if (hurt) m.animate([{ opacity: 1 }, { opacity: .15 }, { opacity: 1 }, { opacity: .15 }, { opacity: 1 }], { duration: 520, easing: 'steps(5)', delay: 260 });
  await wait(P ? (P[0] === 'z' ? 1100 : 900) : 520); m.classList.remove('glow'); w?.remove(); }
// 날씨가 이어지는 동안 위 화면에 비·모래바람·싸라기눈·눈이 계속 흩날리고, 쾌청이면 햇살이 비친다 (경완 2026-10-30)
const WX_C = { RainDance: 'rain', PrimordialSea: 'rain', SunnyDay: 'sun', DesolateLand: 'sun', Sandstorm: 'sand', Hail: 'hail', Snow: 'snow' };
function wxSet(w) { const f = $b('.bt-wx:not(.wx-old)'); if (!f) return; const c = WX_C[w] || ''; if ((f.dataset.w || '') === c) return; f.dataset.w = c;   /* v24.91 경완 '날씨 바뀔 땐 디졸브로': 옛 날씨 사본은 서서히 사라지고 새 날씨는 서서히 나타남 */
  const T = 'opacity 1.2s ease'; if (f.classList.contains('on')) { const o = f.cloneNode(true); o.classList.add('wx-old'); o.style.transition = T; f.after(o); requestAnimationFrame(() => { o.classList.remove('on'); }); setTimeout(() => o.remove(), 1400); }
  f.style.transition = 'none'; f.className = 'bt-wx' + (c ? ' ' + c : ''); void f.offsetWidth; f.style.transition = T; if (c) f.classList.add('on'); }
// 레벨업 능력치 창 (본가처럼): 먼저 오른 만큼(+N), 누르면 새 능력치. 다시 누르면 닫힘 (경완 2026-10-30)
const LV_ST = ['최대HP', '공격', '방어', '특수공격', '특수방어', '스피드'];
function lvWin(P, lv0, lv) {
  const m = gm(P), a = statsOf(P, lv0, P.iv || [], m.nat, m.ev), b = statsOf(P, lv, P.iv || [], m.nat, m.ev), w = $b('.bt-lvw');
  const show = f => { w.innerHTML = `<table>${LV_ST.map((n, i) => `<tr><th>${n}</th><td>${f(i)}</td></tr>`).join('')}</table><b class="cur">▼</b>`; };
  const tap = () => new Promise(r => { if (!B) return r(); B.tapWake = r; });
  return { a, b, run: async () => { show(i => '+' + (b[i] - a[i])); w.hidden = false; se('SELECT'); await tap();
  if (B) { show(i => b[i]); await tap(); }
  w.hidden = true; } };
}
// 배틀 중 레벨업: 쇼다운 쪽 능력치·HP 도 새 레벨로 (본가처럼 오른 최대HP 만큼 지금 HP 도 오른다)
function lvApply(pk, X, lv, a, b) {
  try { if (!pk || pk.fainted) return; pk.level = lv; pk.details = String(pk.details || '').replace(/, L\d+/, ', L' + lv);
    const d = b[0] - a[0]; pk.maxhp = pk.baseMaxhp = pk.maxhp + d; pk.hp = Math.min(pk.maxhp, pk.hp + d);
    ['atk', 'def', 'spa', 'spd', 'spe'].forEach((k, j) => { if (pk.baseStoredStats) pk.baseStoredStats[k] += b[j + 1] - a[j + 1]; if (pk.storedStats) pk.storedStats[k] += b[j + 1] - a[j + 1]; });
    if (X) { X.lv = lv; X.mhp = pk.maxhp; X.hp = pk.hp; setHp('p', X.hp, X.mhp); } } catch (e) { console.error(e); }
}
// 상대를 쓰러뜨리면 나왔던 내 포켓몬(쓰러지지 않은)이 경험치를 받고, 나머지 라인업은 학습장치로 절반. 나와 있는 포켓몬은 경험치 막대가 차오르고 레벨업
async function expGain(X) {
  const foe = B.foe[X.i]; if (!foe || B.practice) return;
  for (const pid of B.vs) { const i = B.my.findIndex(o => o.pid === pid), P = boxOf(pid); if (P && B.o.p[i] && !B.o.p[i].fainted) { evBattle(P, foe.sp);   /* 경완 '수련탑에서 노력치가 안 쌓이는 느낌… 포인트로 쌓이는게 아니고 능력치로 쌓이네' → 수련탑도 체육관처럼 남은 노력치 포인트로 (예전 evTrain 은 안 나눈 포인트 몫을 비워 둬서 막혔음) */ } }   // v20.45 노력치: 싸운 포켓몬이 쓰러뜨린 종의 노력치를 (동네 체육관부터)
  // v13.04 경완: 연습 배틀은 경험치 연출도 없음
  // 학습장치 (본가 6세대~처럼 늘 켜짐, 경완 2026-10-30): 나오지 않은 라인업 포켓몬도 절반을 받는다. 얻은 경험치 글은 한 번에
  const SH = [];   // 학습장치로 받은 포켓몬: 나와 싸운 포켓몬이 다 받은 뒤 한 창에 미니 그림 + 경험치 막대로 한꺼번에 (경완 2026-10-30)
  for (const pid of [...B.vs, ...(B.train && !B.train.sh ? [] : B.my.map(o => o.pid).filter(p => !B.vs.has(p)))]) {   /* v23.10 훈련하기는 학습장치 없음 (경완) → v23.57 보상 '학습장치'를 고르면 한 개당 20% (포켓로그처럼, 5개까지) */
    const i = B.my.findIndex(o => o.pid === pid), pk = B.o.p[i], P = boxOf(pid); if (!P || !pk || pk.fainted) continue;
    const share = !B.vs.has(pid), m = gm(P), g0 = xpGauge(B.my[i]), r = gainXp(P, xpFor(foe, m.lv) * (share ? (B.train ? B.train.sh : .5) : 1) * (B.train?.xp ?? 1) * (B.train?.xpF ? B.train.xpF(m.lv) : 1) * (B.xpm ?? 1), true); if (!r.n) continue; for (let l = r.lv0; l < r.lv; l++) frAdd(P, frStep(P, [5, 3, 2]));   // v22.07 레벨업 친밀도
    if (share) { const x = B.xr[pid] = B.xr[pid] || { n: 0, lv0: r.lv0, lv: r.lv0, learned: [] }; x.n += r.n; x.lv = r.lv; x.learned.push(...r.learned);
      if (r.lv > r.lv0) { const L = lvWin(P, r.lv0, r.lv); lvApply(pk, null, r.lv, L.a, L.b); B.my[i].lv = r.lv; }
      SH.push({ i, P, r, g0 }); continue; }
    const x = B.xr[pid] = B.xr[pid] || { n: 0, lv0: r.lv0, lv: r.lv0, learned: [] }; x.n += r.n; x.lv = r.lv; x.learned.push(...r.learned);
    const nm = B.my[i].nm, sl = ['p', 'p2'].find(k => B.act[k]?.pid === pid && !B.act[k].fnt), A = sl ? B.act[sl] : null, on = !!A;
    await msg(`${eun(nm)} 경험치 ${eul(r.n.toLocaleString())} 얻었다!`, on ? 0 : 500);
    if (on) { const hb = $b(SEL('hb', sl || 'p') + ' .xp>i'), g = growth(P.sp); let lv = r.lv0;
      for (;;) { const goal = lv < r.lv ? 1 : xpGauge(B.my[i]); se('EXP', { dur: B.fast ? .25 : .6 }); hb.style.transition = 'width .6s linear'; hb.style.width = clampN(goal, 0, 1) * 96 + 'px'; await wait(B.fast ? 250 : 620); if (lv >= r.lv) break; lv++; A.lv = lv; $b(SEL('hb', sl || 'p') + ' .lvn').textContent = lv; se('EXPMAX');   /* 경완 2026-10-28: 경험치 막대 차는 본가 소리(SEQ_SE_DP_EXP), 꽉 차면 EXPMAX */ hb.style.transition = 'none'; hb.style.width = '0px'; await wait(30); }
      hb.style.transition = ''; A.xpg = xpGauge(B.my[i]); }
    if (r.lv > r.lv0) { await msg(`${nm}의 레벨이 ${r.lv}${/[036]$/.test(String(r.lv)) ? '으로' : '로'} 올랐다!`, 0); if (B) try { await window.GymBGM?.fan?.('ME_FANFA1'); } catch (e) {}   /* 본가 {WAIT 5}{WAIT 2}: 레벨 업 팡파르가 끝난 뒤 능력치 창 */ if (!B) return; const L = lvWin(P, r.lv0, r.lv); lvApply(pk, on ? A : null, r.lv, L.a, L.b); if (B) await L.run(); }
    for (const [id, f] of r.learned) await msgFan(f ? `${eun(nm)} ${eul(mvKo(f))} 잊고 ${eul(mvKo(id))} 배웠다!` : `${eun(nm)} 새로 ${eul(mvKo(id))} 배웠다!`);
    for (const id of r.ask || []) if (B) await learnAsk(P, i, id);
  }
  if (SH.length && B) await shareWin(SH);
  if (!B.practice) GA.save();
}
// 새 기술을 배우려는데 기술이 4개일 때 (본가처럼): 잊을 기술을 고르거나 배우기를 포기한다 (경완 2026-10-30 '알아서 잊어버리는데 선택할 수 있게')
/* v20.85 경완 '배틀 번뜩임은 배틀 중간에': 내 포켓몬이 기술을 쓰고 그 턴이 끝나면(다음 턴 시작 전) 가끔 번뜩임 → 집중 중인 특별한 기술 깨달음 +34% */
/* v20.85 경완 '번뜩일 때 스프라이트 효과 다시 — 도트 아니어도 되니 퀄 높게': 포켓몬이 하얗게 번쩍 → 금빛 광채, 뒤로 빛줄기 회전, 머리 위 렌즈 플레어 별, 주위 반짝이, 화면 금빛 비네트 */
/* v22.19 경완 '상 번뜩임은 파칭 그대로 + 머리를 스치는 번개': 파칭과 함께 머리 위를 가로지르는 번개 두 줄기 (0.12초·0.38초), 레어는 무지갯빛 */
/* v22.19 경완 '번개는 포켓몬 한쪽에서 반대편으로 뚫고 들어가는 느낌', '스프라이트 뒤로 지나가게': 번개가 몸 바깥 한쪽에서 그어지며 몸을 꿰뚫고 반대편으로 빠져나감 (들어간 자리·나간 자리 불꽃), 왼→오 · 오→왼 두 번, 칠 때 화면 번쩍 + 천둥 DP_KAMI */
const egZp = () => { let p = 'M0 18'; for (let i = 1; i <= 10; i++) p += ` L${i * 17.6} ${(18 + (i === 10 ? 0 : (Math.random() * 2 - 1) * (i % 2 ? 14 : 9))).toFixed(1)}`; return p; };
function egZap(add, hx, hy, c, cx, cy) { setTimeout(() => { try { B && window.GymBGM?.se?.('DP_KAMI', { gain: 1.3 }); } catch (e) {} }, 260); const X = cx ?? hx, Y = cy ?? hy; const mw = $b(SEL('mw', 'p')); if (c && mw) { mw.classList.add('egzr'); setTimeout(() => mw.classList.remove('egzr'), 1500); }   /* 레어: 어두운 판(z 4) 위로 번개(z 5)·포켓몬(z 6) — 경완 '검은 그림자 뒤로 간 거 같아' */
  [[1, -14, -8, 280], [-1, 6, 7, 640]].forEach(([dr, dy, r, ms]) => setTimeout(() => { if (!B) return; const p = egZp(), y = Y + dy;
    const e = add('bt-egz' + c, X - 88, y - 18, `<svg viewBox="0 0 176 36"><path pathLength="100" d="${p}"/><path class="c" pathLength="100" d="${p}"/></svg>`, $b(SEL('mw', 'p'))); e.style.setProperty('--r', r + 'deg'); e.style.setProperty('--s', dr);
    add('bt-egzb' + c, X - 88 * dr, y, '<i></i>'); setTimeout(() => B && add('bt-egzb o' + c, X + 88 * dr, y, '<i></i>'), 150); add('bt-egzf' + c, 0, 0); try { GA.haptic?.(2); } catch (e) {} }, ms)); }   /* v22.19 경완: 번개 칠 때 진동 */
/* v22.19 경완 '번뜩일 때 배경 곡 줄이기': 보통 중·상, 레어는 모두 — 곡을 ¼ 로 줄였다가 ms 뒤 다시 */
const egDuck = ms => { try { window.GymBGM?.duck?.(.25, .15); setTimeout(() => { try { window.GymBGM?.duck?.(1, .5); } catch (e) {} }, ms); } catch (e) {} };
function egFx(tr = 2) { const me = monEl('p'), t = $b('.bt-top'), im = me?.querySelector('img'); if (!me || !t || !im) return;
  const T = t.getBoundingClientRect(), R = im.getBoundingClientRect(), k = T.width / 256 || 1, cx = (R.left + R.width / 2 - T.left) / k, cy = (R.top + R.height * .55 - T.top) / k, hy = (R.top + R.height * .12 - T.top) / k, hx = (R.left + R.width * .58 - T.left) / k;
  me.classList.remove('egk'); void me.offsetWidth; me.classList.add('egk'); setTimeout(() => me.classList.remove('egk'), 2200);
  const add = (cls, x, y, html = '', before) => { const e = document.createElement('i'); e.className = cls; e.innerHTML = html; e.style.left = x + 'px'; e.style.top = y + 'px'; before ? t.insertBefore(e, before) : t.appendChild(e); setTimeout(() => e.remove(), 2400); return e; };
  add('bt-egv' + (tr < 2 ? ' t1' : ''), 0, 0); if (tr > 1) { add('bt-egr' + (tr > 2 ? ' t3' : ''), cx, cy, '', $b(SEL('mw', 'p'))); add('bt-egf' + (tr > 2 ? ' t3' : ''), hx, hy, '<i></i><b></b><b class="v"></b>'); if (tr > 2) egZap(add, hx, hy, '', cx, hy + 10); } add('bt-egc', cx, cy); if (tr > 1) setTimeout(() => B && add('bt-egc', cx, cy), 220);   /* v22.07 하 = 빛 고리·반짝이만, 중 = 예전 그대로, 상 = 더 크게 + 흔들림·세 번째 고리·금빛 섬광 */
  if (tr > 2) { t.classList.remove('ershk'); void t.offsetWidth; t.classList.add('ershk'); setTimeout(() => t.classList.remove('ershk'), 1400); setTimeout(() => B && add('bt-egc', cx, cy), 460); setTimeout(() => { if (!B) return; const w = add('bt-egw', 0, 0); w.style.setProperty('--x', (cx / 2.56).toFixed(1) + '%'); w.style.setProperty('--y', (cy / 1.92).toFixed(1) + '%'); }, 900); }
  [[-30, -6, .1], [34, 4, .3], [-22, 30, .45], [26, -34, .2], [6, 44, .6], [-40, -38, .38], [44, -12, .7], [-48, 12, .52], [50, 26, .25], [-10, -52, .66], [16, 56, .8], [-56, -20, .9]].slice(0, [0, 4, 7, 12][tr]).forEach(([x, y, dl]) => { const e = add('bt-egt', cx, cy - 8); e.style.setProperty('--x', x + 'px'); e.style.setProperty('--y', y + 'px'); e.style.setProperty('--d', dl + 's'); }); }
function egFxR(tr = 2) { const me = monEl('p'), t = $b('.bt-top'), im = me?.querySelector('img'); if (!me || !t || !im) return;   /* v22.07 경완 '레어는 적은 확률로 배틀에서 번뜩, 기존이랑 다른 색·부가 효과·다른 문장': 무지개 각성 — 시간 멈춤(어두운 화면)·흔들림·발밑 마법진·빛기둥·무지개 빛줄기·충격파·프리즘 조각·마지막 섬광 */
  const T = t.getBoundingClientRect(), R = im.getBoundingClientRect(), k = T.width / 256 || 1, cx = (R.left + R.width / 2 - T.left) / k, cy = (R.top + R.height * .55 - T.top) / k, fy = Math.min((R.top + R.height * .92 - T.top) / k, 134), hy = (R.top + R.height * .12 - T.top) / k, hx = (R.left + R.width * .58 - T.left) / k;
  const on = (el, c, ms) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); setTimeout(() => el.classList.remove(c), ms); };
  if (tr > 1) on(t, 'ershk', 1400); on(me, 'erk', 3300);   /* v22.07 하 = 어둠·마법진·고리·조각 조금, 중 = 빛기둥·빛줄기·십자 더함, 상 = 고리 세 번·조각 두 배·마지막 섬광 */
  const add = (cls, x, y, html = '', before) => { const e = document.createElement('i'); e.className = cls; e.innerHTML = html; e.style.left = x + 'px'; e.style.top = y + 'px'; before ? t.insertBefore(e, before) : t.appendChild(e); setTimeout(() => e.remove(), 3400); return e; };
  const at = (ms, f) => setTimeout(() => B && f(), ms), pc = e => { e.style.setProperty('--x', (cx / 2.56).toFixed(1) + '%'); e.style.setProperty('--y', (cy / 1.92).toFixed(1) + '%'); return e; };
  pc(add('bt-erv', 0, 0)); add('bt-erm', cx, fy, '', $b(SEL('mw', 'p'))); if (tr > 1) { add('bt-err' + (tr > 2 ? ' t3' : ''), cx, cy, '', $b(SEL('mw', 'p'))); at(120, () => add('bt-erp', cx, fy)); at(380, () => { add('bt-egf er' + (tr > 2 ? ' t3' : ''), hx, hy, '<i></i><b></b><b class="v"></b>'); if (tr > 2) egZap(add, hx, hy, ' er', cx, hy + 10); }); }
  at(300, () => add('bt-erc', cx, cy)); if (tr > 1) at(650, () => add('bt-erc', cx, cy)); if (tr > 2) at(1000, () => add('bt-erc', cx, cy));
  [[-26, .25, 300], [18, .35, 200], [-8, .5, 40], [30, .6, 120], [-34, .7, 260], [10, .8, 320], [-18, .95, 80], [24, 1.05, 180], [-2, 1.15, 0], [36, 1.25, 240], [-30, 1.35, 140], [14, 1.45, 60], [-40, .3, 280], [40, .45, 100], [-14, .6, 220], [6, .75, 20], [-24, .9, 330], [28, 1.0, 160], [-36, 1.1, 50], [20, 1.2, 260], [-4, 1.3, 120], [32, 1.4, 300], [-20, 1.5, 0], [12, 1.6, 200]].slice(0, [0, 6, 12, 24][tr]).forEach(([x, d, h]) => { const e = add('bt-ers', cx + x * .5, fy - 6); e.style.setProperty('--x', x + 'px'); e.style.setProperty('--d', d + 's'); e.style.setProperty('--h', h); });
  if (tr > 2) at(1300, () => pc(add('bt-erw', 0, 0))); }
async function egFlash() {
  const pid = B.egMv; B.egMv = null; const X = B.act.p; if (!pid || B.practice || B.train || !X || X.fnt || X.pid !== pid) return;
  const P = boxOf(pid); if (!P || (S.gym?.gmax | 0) < 1) return;   /* v21.70 경완 '번뜩이는 것도 훈련장 열리고부터': 동네 체육관(훈련장 열림) 전엔 번뜩임 없음 */ const D = B.egDone || (B.egDone = new Set()); if (D.has(pid)) return;
  { const m = gm(P), r3 = egList(P).find(r => r.i === 3); if (r3 && !egKn(m, r3.id) && Math.random() < egRfp(P, m)) {   /* v22.07 경완 '레어는 친밀도 만점일 때 번뜩임 비율 높게': 만점 4%, 아니면 1.5% */ D.add(pid); const tr = egTier(P), bm = $b('.bt-msg'); bm.querySelector('.t').textContent = ''; egFxR(tr); egDuck([0, 2200, 2800, 3200][tr]); se('KIRAKIRA2', { gain: [0, 1.1, 1.5, 1.8][tr] }); if (tr > 1) setTimeout(() => B && se('EXPMAX2'), 750); GA.haptic?.(1); if (tr > 2) setTimeout(() => B && GA.haptic?.(1), 1300); await wait([0, 1100, 1500, 1700][tr]); if (!B) return;
    bm.classList.add('er'); const a = m.egP?.[3] || 0, x = egAdd(P, 3, EG_TA[tr], 1); await msgTap(X.nm + EG_TT.r[tr]);   /* v22.19 경완 '깨달은 건 배틀 화면에서 스포하지 말고 끝나고 알림창으로' */ bm.classList.remove('er'); if (!B) return;
    await frFx('p'); if (!B) return; await msgTap(egFrT(X.nm, P)); if (!B) return;
    (B.egUp || (B.egUp = [])).push({ pid, i: 3, a, b: x ? 100 : m.egP[3], got: !!x, rare: 1, mv: r3.id, tr }); GA.save?.(); return; } }   /* v22.07 경완: 레어 게이지는 레어 번뜩임으로만, 번뜩임 상중하(친밀도 높을수록 상), 번뜩인 뒤 친밀도 꿀렁 + 대사 */
  const f = egFocus(P); if (f < 0 || Math.random() >= EG_FLP) return; D.add(pid); const tr = egTier(P);
  $b('.bt-msg .t').textContent = ''; egFx(tr); if (tr > 1) egDuck([0, 0, 2000, 2600][tr]); se('KIRAKIRA2', { gain: [0, 1, 1.4, 1.8][tr] }); if (tr > 2) setTimeout(() => B && se('EXPMAX2'), 600);   /* v21.70 경완 '번뜩이는 거 효과음도': 예전엔 'DP_' 가 두 번 붙어 소리가 안 났음 */ GA.haptic?.(1); await wait([0, 700, 900, 1200][tr]); if (!B) return; await msgTap(X.nm + EG_TT.n[tr]); if (!B) return; await frFx('p'); if (!B) return; await msgTap(egFrT(X.nm, P)); if (!B) return;
  const a = gm(P).egP?.[f] || 0, x = egAdd(P, f, EG_TA[tr]); (B.egUp || (B.egUp = [])).push({ pid, i: f, a, b: x ? 100 : gm(P).egP[f], got: !!x, mv: egList(P).find(r => r.i === f)?.id, tr });   // v20.85 경완: 게이지는 배틀 끝 기록창 뒤 특별한 기술 카드에서 오르는 걸 보여 줌
  GA.save?.();
}
async function learnAsk(P, i, id) {
  const m = gm(P), nm = B.my[i].nm, nw = mvKo(id); if (m.mv.includes(id)) return;
  await msg(`${eun(nm)} 새로 ${eul(nw)} 배우고 싶다…`); if (!B) return;
  await msg(`그러나 ${eun(nm)} 기술을 4개 알고 있으므로 더 이상 기술을 배울 수 없다!`); if (!B) return;
  for (;;) {
    await msg(`${nw} 대신 다른 기술을 잊게 하겠습니까?`, 0);
    if (await yesNo('기술을 잊게 하겠습니까?')) {
      await msg('어느 기술을 잊게 하겠습니까?', 0); const k = await forgetPanel(m.mv, id); if (!B) return;
      if (k != null) { const old = m.mv[k]; m.mv[k] = id; m.kn = (m.kn || []).filter(x => x !== id); if (!m.kn.includes(old)) m.kn.push(old);
        const x = B.xr[P.id]; if (x) x.learned.push([id, old]);
        try { const pk = B.o.p[i], mv = B.btl.dex.moves.get(id), j = pk.baseMoveSlots.findIndex(sl => sl.id === old);   // 쇼다운 쪽 기술도 바로 바꾼다
          if (mv?.exists && j >= 0) { const sl = { id: mv.id, move: mv.name, pp: mv.pp * 8 / 5 | 0, maxpp: mv.pp * 8 / 5 | 0, target: mv.target, disabled: false, used: false }; pk.baseMoveSlots[j] = sl; const j2 = pk.moveSlots.findIndex(q => q.id === old); if (j2 >= 0) pk.moveSlots[j2] = { ...sl }; } } catch (e) { console.error(e); }
        idlePanel(); await msg('1, ⏸2, ⏸… ⏸… ⏸… ⏸\u0007짠!'); if (!B) return;   // 본가: '1, {PAUSE 20}2, and{PAUSE 20}... {PAUSE 20}... {PAUSE 20}Poof!' (경완 2026-10-31)
        await msg(`${eun(nm)} ${eul(mvKo(old))} 깨끗이 잊었다!`); if (!B) return;
        await msg('그리고…'); if (!B) return;   // 본가: '{0} forgot how to use {1}.' → 'And...' → '{0} learned {1}!'
        await msgFan(`${eun(nm)} 새로 ${eul(nw)} 배웠다!`); if (!B) return; if (!B.practice) GA.save(); return; }
    }
    if (!B) return;
    await msg(`${eul(nw)} 배우는 것을 포기하겠습니까?`, 0);
    if (await yesNo('배우는 것을 포기하겠습니까?')) { idlePanel(); await msg(`${eun(nm)} ${eul(nw)} 배우지 않았다!`); return; }
  }
}
// 잊을 기술 고르기: 지금 기술 4개를 배틀 기술 카드처럼, 취소는 잊지 않기
// 맨 위 가로 한 줄 = 새로 배울 기술 (경완 2026-10-31 '배울 기술이 뭔지도 하단 화면 상단에'), 누르거나 ? 면 기술 설명
function forgetPanel(L, nw) {
  return new Promise(res => {
    const N = nw && mvOf(nw), A = [...L, nw];
    const p = panel(`<div class="bp-moves bp-fg${N ? ' has-nw' : ''}">${[0, 1, 2, 3].map(i => { const d = mvOf(L[i]); if (!d) return `<i class="mvb empty"></i>`;
      return mvBox(i, d, d[6] || '—', d[6] || '—', false, false); }).join('')}
      <button class="bb cancel" data-x><span>그만두기</span></button>${N ? `<div class="fg-nw"><small><em>NEW</em>새로 배울 기술</small>${mvBox(4, N, N[6] || '—', N[6] || '—', false, false)}</div>` : ''}</div>`);
    p.onclick = e => { const b = e.target.closest('button'); if (!b) return; tapSe();
      const j = b.dataset.info ? +b.dataset.info : b.closest('.fg-nw') ? 4 : -1;
      if (j >= 0) { const d = mvOf(A[j]); return moveInfo({ id: A[j], move: d[1], pp: d[6], maxpp: d[6] }).then(() => forgetPanel(L, nw).then(res)); }   // ? = 기술 설명 (경완 2026-10-31)
      res(b.hasAttribute('data-x') ? null : +b.dataset.i); };
  });
}
async function shareWin(SH) {
  const w = $b('.bt-shw'); if (!w) return;
  msg('다른 포켓몬들도 학습장치로 경험치를 얻었다!', 0); w.innerHTML = `<p><img class="sh-esi" alt="" src="${IMG}item/expshare.png">학습장치</p>${SH.map(({ i, P, r }) => `<div class="sh-r"><span class="sh-ic"><img alt="" data-th="${P.id}"></span><b>${esc(B.my[i].nm)}</b><span class="lv">Lv<em>${r.lv0}</em></span><i class="xp"><i></i></i><span class="up">+${r.n.toLocaleString()}</span></div>`).join('')}<b class="cur">▼</b>`;
  fillTh(w); w.hidden = false; const R = [...w.querySelectorAll('.sh-r')];
  R.forEach((row, k) => { row.querySelector('.xp>i').style.width = clampN(SH[k].g0, 0, 1) * 100 + '%'; });
  await wait(250); se('EXP', { dur: .9 });
  await Promise.all(SH.map(async ({ i, r }, k) => { const row = R[k], bar = row.querySelector('.xp>i'), lvE = row.querySelector('.lv em'); let lv = r.lv0;
    for (;;) { const goal = lv < r.lv ? 1 : xpGauge(B.my[i]); bar.style.transition = 'width .7s linear'; bar.style.width = clampN(goal, 0, 1) * 100 + '%'; await wait(B?.fast ? 260 : 720); if (!B || lv >= r.lv) break;
      lv++; lvE.textContent = lv; row.classList.remove('lvup'); void row.offsetWidth; row.classList.add('lvup'); se('EXPMAX'); bar.style.transition = 'none'; bar.style.width = '0%'; await wait(30); } }));
  if (!B) return; await new Promise(r => { B.tapWake = r; }); w.hidden = true;
  for (const { i, P, r } of SH) { const nm = B.my[i].nm; for (const [id, f] of r.learned) await msgFan(f ? `${eun(nm)} ${eul(mvKo(f))} 잊고 ${eul(mvKo(id))} 배웠다!` : `${eun(nm)} 새로 ${eul(mvKo(id))} 배웠다!`);
    for (const id of r.ask || []) if (B) await learnAsk(P, i, id); }
}
function xpGauge(src) { const P = boxOf(src.pid); if (!P) return 0; const m = gm(P), g = growth(P.sp), a = xpAt(g, m.lv), b = xpAt(g, m.lv + 1); return b > a ? (m.xp - a) / (b - a) : 1; }

// ---------- 배틀 탭: 라인업 (gym.js 의 배틀 메뉴 창) ----------
let tabEl = null;
/* v23.72 경완 '수련탑 데려갈 포켓몬 정해진 총 코스트, 포켓몬별 코스트' → 카드에서 '종족값 + 레벨 코스트': 종족값 합 1~8 + 레벨 25마다 +1, 총 TR_CAP */
const TR_CAP = 12, trCost = P => { const t = (SPECIES[P?.sp]?.bs || []).reduce((a, b) => a + b, 0), lv = gm(P).lv | 0; return (t <= 300 ? 1 : t <= 400 ? 2 : t <= 480 ? 3 : t <= 530 ? 4 : t <= 579 ? 5 : t <= 600 ? 6 : t <= 660 ? 7 : 8) + Math.floor(lv / 25); };
let luCost = false; const luSum = () => luCost ? curLu().reduce((a, id) => a + (boxOf(id) ? trCost(boxOf(id)) : 0), 0) : 0, luFit = P => !luCost || curLu().includes(P.id) || luSum() + trCost(P) <= TR_CAP;
let luPickCb = null, luTitle = '', luGo = '', luRnd = null;   // 승급 심사 라인업 고르기 (경완 2026-10-30): 연습 배틀 대신 '이 라인업으로 결정'
async function tab(sh, opt) {
  tabEl = sh; luOrd = false; luPickCb = opt?.pick || null; luTitle = opt?.title || ''; luGo = opt?.go || ''; luRnd = opt?.rnd || null; luAny = !!opt?.any; luCost = !!opt?.cost; if (S.gym && !luPickCb) S.gym.luI = 0;   // 포켓몬 메뉴는 늘 라인업 1부터 (경완 2026-10-30) sh.innerHTML = `<h3>포켓몬</h3><p class="gy-lead">불러오는 중…</p>`;
  try { await loadData(); } catch (e) { sh.innerHTML = `<h3>포켓몬</h3><p class="gy-lead">배틀 정보를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>`; return; }
  drawTab();
}
let luOrd = false;   // 라인업 순서 바꾸기 모드
function drawTab() {
  const sh = tabEl; if (!sh) return; const g = S.gym, L = lus(), cur = L[g.luI], ty = g.ty;
  const can = S.box.filter(tyOk);
  sh.innerHTML = `<h3>${luPickCb ? esc(luTitle || '라인업 고르기') : '포켓몬'}</h3>
    <div class="lu-tabs" role="tablist">${L.map((l, i) => `<button role="tab" aria-selected="${i === g.luI}" data-lu="${i}">라인업 ${i + 1}<small>${l.length}/6</small></button>`).join('')}</div>
    ${luCost ? (() => { const n = luSum(), ov = n > TR_CAP; return `<div class="lu-cost" style="display:flex;align-items:center;gap:8px;margin:6px 2px 2px;font-weight:700;font-size:12px;color:${ov ? '#d04040' : '#2a2e40'}"><span>코스트 ${n} / ${TR_CAP}</span><span style="flex:1;height:8px;border-radius:4px;background:#d8dce8;overflow:hidden"><i style="display:block;height:100%;width:${Math.min(100, n / TR_CAP * 100)}%;background:${ov ? '#e05050' : '#58b868'}"></i></span></div><p style="margin:0 2px 6px;font-size:10px;opacity:.7">코스트 = 종족값(1~8) + 레벨 25마다 1. 잡은 동료는 코스트가 없어요.</p>`; })() : ''}
    <div class="lu-grid">${[0, 1, 2, 3, 4, 5].map(i => { const P = boxOf(cur[i]); if (!P) return `<button class="lu-slot empty" data-add="${i}" ${can.length ? '' : 'disabled'}><i class="lu-n">${i + 1}</i><span>+</span><em>포켓몬 넣기</em></button>`; const m = gm(P);
      const T = GA.pTy(P);   // 칸 디자인 (경완 2026-10-29 '퀄리티 좀 높여줘', '한 칸이 가로 한 줄 꽉 채우는 6행, 남는 자리에 특성·성격'): 체육관 타입 색 띠('체육관 타입 색으로 통일'), 번호 딱지, 타입 아이콘, 레벨 딱지
      return `<button class="lu-slot${luOrd ? ' lu-ord' : ''}" data-p="${P.id}" style="--tc:${GA.TYPE_C?.[ty] || '#8890a8'}"><i class="lu-n">${i + 1}</i>${luOrd ? '' : `<span class="lu-x" data-rm="${P.id}" role="button" aria-label="라인업에서 빼기">✕</span>`}${thumb(P)}<span class="lu-mid"><b>${esc(nmOf(P))}</b><span class="lu-ft"><em>Lv.${m.lv}</em>${luCost ? `<em style="color:#2f7cd0;white-space:nowrap;flex:none">코스트 ${trCost(P)}</em>` : ''}<span class="lu-tys">${T.map(tyI).join('')}</span></span></span><span class="lu-inf">${m.ha ? `<span class="lu-hab"><span><small>숨특</small>${esc(abKo(m.ab))}</span></span>` : `<span><small>특성</small>${esc(abKo(m.ab))}</span>`}</span></button>`; }).join('')}</div>
    ${can.length ? '' : `<p class="lu-none">${TYPE_KO[ty]} 타입 포켓몬이 아직 없어요. 알을 부화시켜 데려와 주세요.</p>`}
    <div class="lu-act"><div class="lu-row2"><button class="gy-key" data-box><i class="lu-ic"><svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="#20202c" d="M2 2h12v1H2zM1 3h1v11H1zM14 3h1v11h-1zM2 14h12v1H2zM2 7h12v1H2zM6 8h4v1H6zM6 9h1v1H6zM9 9h1v1H9zM6 10h4v1H6z"/><path fill="#e85a4a" d="M2 3h12v4H2z"/><path fill="#ff8a78" d="M2 3h12v1H2z"/><path fill="#f4f4f8" d="M2 8h4v6H2zM10 8h4v6h-4zM6 11h4v3H6z"/><path fill="#fff" d="M7 9h2v1H7z"/></svg></i>포켓몬 박스</button><button class="gy-key${luOrd ? ' on' : ''}" data-ord ${cur.length > 1 ? '' : 'disabled'}><i class="lu-ic"><svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M4 1h1v1H4zM3 2h3v1H3zM2 3h5v1H2zM4 4h1v9H4zM11 3h1v9h-1zM9 11h5v1H9zM10 12h3v1h-3zM11 13h1v1h-1z"/></svg></i>${luOrd ? '순서 바꾸기 끝' : '순서 바꾸기'}</button></div><button class="gy-key main lu-go" data-go ${cur.length ? '' : 'disabled'}><i class="lu-ic lu-ball" aria-hidden="true"></i>${luPickCb ? luGo || '이 라인업으로 결정' : '연습 배틀'}</button></div>`;
  /* v27.90 경완 '수련탑 포켓몬 메뉴 하단에 연습게임 버튼 대신 특훈 버튼이나 승급심사 버튼처럼 넣어봐주고 … 누르면 진입 연출 나오고 등반대 고르는 화면' — 시안: 운영자 시뮬 안에서만 (window.gymTrGo) */
  if (!luPickCb && window.gymTrGo) { const gb = sh.querySelector('.lu-go'); if (gb) { gb.outerHTML = `<button type="button" class="lu-tw" data-tw><img alt="" src="${IMG}item/focusband.png"><b>수련탑</b></button>`; } }   // 연습 배틀은 아래 가운데 크게, 박스 옆에 순서 바꾸기 (경완 2026-10-29)
  if (luPickCb && luRnd) sh.querySelector('.lu-act')?.insertAdjacentHTML('afterbegin', '<button type="button" class="gy-key lu-rnd" data-rnd>🎲 랜덤 라인업 <small>시험 포켓몬</small></button>');   /* v23.54 훈련하기 시연 */
  fillTh(sh);
  // 끌어서 순서 바꾸기 (경완 2026-10-28 '라인업 화면에서 포켓몬 순서 바꿀 수 있게')
  const grid = sh.querySelector('.lu-grid'); let dg = null, noTap = 0;
  // 옮길 자리는 칸이 아니라 칸과 칸 사이 여백 가운데에 막대로 보인다 (경완 2026-10-29)
  if (luOrd) grid.classList.add('lu-wig');   // 순서 바꾸기 중엔 칸이 흔들흔들
  const bar = document.createElement('i'); bar.className = 'lu-bar'; bar.hidden = true; grid.appendChild(bar);
  // 순서 바꾸기 모드에선 바로 끌고, 아니면 슬롯을 꾹 누르면 끌 수 있다 (경완 2026-10-29)
  grid.oncontextmenu = e => e.preventDefault();
  grid.addEventListener('touchmove', e => { if (dg?.ready) e.preventDefault(); }, { passive: false });   // 꾹 누른 뒤엔 화면이 스크롤되지 않게
  grid.onpointerdown = e => { const b = e.target.closest('.lu-slot[data-p]'); if (!b || e.button || e.target.closest('.lu-x')) return; const d = dg = { b, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false, ready: luOrd };
    if (!luOrd) d.t = setTimeout(() => { if (dg !== d) return; d.ready = true; noTap = Date.now() + 1e4; b.classList.add('lu-hold'); grid.classList.add('lu-wig'); sfx('tap'); vib(1); }, 380); };   // 꾹 누르면 진동 (경완 2026-10-31: 앱 진동 경로 GA.haptic)
  grid.onpointermove = e => { if (!dg || e.pointerId !== dg.pid) return; const dx = e.clientX - dg.x, dy = e.clientY - dg.y;
    if (!dg.on) { if (!dg.ready) { if (Math.hypot(dx, dy) > 8) { clearTimeout(dg.t); dg = null; } return; } if (Math.hypot(dx, dy) < (luOrd ? 8 : 3)) return; dg.on = true; try { grid.setPointerCapture(e.pointerId); } catch (er) {} dg.F = [...grid.querySelectorAll('.lu-slot[data-p]')]; dg.R = dg.F.map(el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); dg.from = dg.F.indexOf(dg.b); dg.to = dg.from; dg.b.classList.add('lu-drag'); grid.classList.add('lu-live'); }
    dg.b.style.transform = `translate(${dx}px,${dy}px) scale(1.06)`; luLive(dg, dx, dy); };
  // 끌고 있는 카드 자리에 맞춰 다른 카드가 바로바로 비켜 준다 (경완 2026-10-31)
  const luLive = (d, dx, dy) => { const { F, R, from } = d, cx = R[from].x + dx, cy = R[from].y + dy;
    let to = from, bd = 1e9; R.forEach((r, k) => { const dd = Math.hypot(r.x - cx, r.y - cy); if (dd < bd) { bd = dd; to = k; } });
    if (to === d.to) return; d.to = to; const O = F.filter(el => el !== d.b); O.splice(to, 0, d.b);
    O.forEach((el, n) => { const j = F.indexOf(el), nEl = el.querySelector('.lu-n'); if (nEl) nEl.textContent = n + 1; if (el !== d.b) el.style.transform = n === j ? '' : `translate(${R[n].x - R[j].x}px,${R[n].y - R[j].y}px)`; });
    sfx('tap'); vib(0); };
  grid.onpointerup = grid.onpointercancel = e => { if (!dg || e.pointerId !== dg.pid) return; const d = dg; dg = null; clearTimeout(d.t); d.b.classList.remove('lu-hold'); if (!luOrd) grid.classList.remove('lu-wig'); bar.hidden = true; if (!d.on) { if (d.ready && !luOrd) noTap = Date.now(); return; }
    noTap = Date.now(); const from = cur.indexOf(+d.b.dataset.p || d.b.dataset.p), to = e.type === 'pointerup' ? d.to ?? -1 : -1;
    if (from >= 0 && to >= 0 && to !== from) { const [id] = cur.splice(from, 1); cur.splice(to, 0, id); GA.save(); }
    const k = to >= 0 ? to : d.from, j = d.from; if (d.R && k >= 0) { d.b.classList.add('lu-land'); d.b.style.transform = `translate(${d.R[k].x - d.R[j].x}px,${d.R[k].y - d.R[j].y}px)`; }   // 놓으면 제자리로 쏙
    if (to < 0) d.F?.forEach(el => { if (el !== d.b) el.style.transform = ''; });
    setTimeout(drawTab, 150); };
  sh.onclick = e => {
    const x = e.target.closest('.lu-x'); if (x && Date.now() - noTap >= 400) { sfx('tap'); const id = +x.dataset.rm || x.dataset.rm; luAsk(boxOf(id), () => { const j = cur.indexOf(id); if (j >= 0) { cur.splice(j, 1); GA.save(); } drawTab(); }); return; }   // 슬롯 ✕ = 바로 빼기 (경완 2026-10-29)
    const b = e.target.closest('button'); if (!b || b.disabled || Date.now() - noTap < 400) return; sfx('tap');
    if (b.dataset.lu) { g.luI = +b.dataset.lu; GA.save(); drawTab(); return; }
    if (b.hasAttribute('data-rnd')) { luRnd?.(g.luI); drawTab(); return; }
    if (b.dataset.add) return pickMon();
    if (b.dataset.p) return luOrd ? undefined : monPop(b.dataset.p);
    if (b.hasAttribute('data-box')) return boxPop();
    if (b.hasAttribute('data-ord')) { luOrd = !luOrd; drawTab(); return; }
    if (b.hasAttribute('data-tw')) return window.gymTrGo?.();
    if (b.hasAttribute('data-go')) { if (luCost && luSum() > TR_CAP) { GA.toast?.(`코스트가 넘쳐요 (${luSum()}/${TR_CAP})`); return; } if (luPickCb) { const f = luPickCb; luPickCb = null; luAny = false; luCost = false; return f(g.luI); } return practice(); }
  };
}
function gymPop(html, onClick) { const p = document.createElement('div'); p.className = 'gy-pop'; p.innerHTML = `<div class="win" role="dialog">${html}</div>`;
  p.onclick = e => { if (e.target === p) return p.remove(); const h = e.target.closest('.iv-hex'); if (h) { sfx('tap'); ivBar = h.classList.toggle('bar'); h.classList.add('nop'); clearTimeout(h._nop); h._nop = setTimeout(() => h.classList.remove('nop'), 450); return; }   /* v20.66 경완: 막대 → 육각형으로 돌아올 때 눌림(작아짐)이 바뀐 그림에 남아 육각형이 살짝 움직였다 돌아오던 것 */ const b = e.target.closest('button[data-a]'); if (b) { sfx('tap'); onClick?.(b.dataset.a, () => p.remove(), b); } };
  if (S.gym) document.querySelector('#gym .gy-main').appendChild(p); else { p.style.zIndex = 16; document.querySelector('#gym').appendChild(p); }   // v14.18: 체육관 열기 전(타입 고르기 화면 위)엔 맨 위에
  fillTh(p); return p; }
// 라인업에서 빼기 전에 묻는 창 (경완 2026-10-29)
function luAsk(P, ok) { ok(); }   // 묻지 않고 바로 빼기 (경완 2026-10-30 '빼기·x 누르면 바로 빠지게')
function pickMon() { boxWin(true); }
// 개체값 육각형 (본가 '능력 판정'처럼): HP 위, 시계 방향으로 공격·방어·스피드·특방·특공. 성격으로 오르는 능력은 빨강, 내려가는 능력은 파랑
const IV_ORD = [[0, 'HP', ''], [1, '공격', 'atk'], [2, '방어', 'def'], [5, '스피드', 'spe'], [4, '특방', 'spd'], [3, '특공', 'spa']];
let ivBar = false;
const ivJudge = v => v >= 31 ? '최고' : v >= 26 ? '훌륭해' : v >= 16 ? '굉장해' : v >= 1 ? '괜찮아' : '별로야';
// 능력치 육각형 (경완 2026-10-29 '노력치는 없으니까 나머지 다 반영한 능력치로, 판정에 개체값 판정'): 종족값·개체값·레벨·성격으로 본가 공식 그대로 계산
const ST_KEY = ['', 'atk', 'def', 'spa', 'spd', 'spe'];
/* 경완 2026-11-14 Z 튜토리얼 '화염방사랑 Z 화염방사 위력 비교': 연습 상대 레벨 = 일반 기술 한 번에 체력이 약 tg 만큼 줄어드는 레벨 (본가 대미지 공식, 난수 평균 .925, 특성·급소 뺌) */
function zFoeLv(atk, mvId, foeSp, tg = .3) { const dx = window.PSim?.Dex, mv = dx?.moves.get(mvId); if (!mv?.basePower) return 40; if (tg === 'z') { const r = (mv.zMove?.basePower || mv.basePower * 1.9) / mv.basePower; tg = 1.2 / (1 + r); }   /* v24.28 경완 '그냥 기술 한 번 뒤 Z기술로 마무리': 그냥 + Z 기대 대미지 = 체력 120% (난수 최악에도 Z 한 방에 쓰러짐, 그냥 기술로는 안 쓰러짐) */
  const A = statsOf(atk.sp, atk.lv, atk.iv || [], atk.nat || 'hardy'), phys = mv.category === 'Physical', at = A[phys ? 1 : 3], fT = (SPECIES[foeSp]?.t || []).map(t => TY_EN[t]).filter(Boolean), stab = (SPECIES[atk.sp]?.t || []).map(t => TY_EN[t]).includes(mv.type) ? 1.5 : 1, eff = dx.getImmunity(mv.type, fT) ? 2 ** dx.getEffectiveness(mv.type, fT) : 0; if (!eff) return 40;
  let best = 40, bd = 9; for (let L = 5; L <= 100; L++) { const F = statsOf(foeSp, L, [31, 31, 31, 31, 31, 31], 'hardy'), d = (Math.floor(Math.floor(2 * atk.lv / 5 + 2) * mv.basePower * at / F[phys ? 2 : 4] / 50) + 2) * stab * eff * .925, f = d / F[0]; if (Math.abs(f - tg) < bd) { bd = Math.abs(f - tg); best = L; } } return best; }
const foeHp = () => { const X = B?.act?.e; return X && X.mhp ? X.hp / X.mhp : null; };
function statsOf(sp, lv, iv, nat, ev = []) {   /* v28.28 sp 자리에 개체 P 를 넘기면 그 폼 종족값 (bsOf) */   // ev: 노력치 (v20.45, 본가 공식 +⌊EV/4⌋)
  const bs = bsOf(sp), nt = D.nt[nat] || ['', '', '']; if (sp && typeof sp === 'object') sp = sp.sp;
  return bs.map((b, i) => { const v = Math.floor((2 * b + (iv[i] | 0) + ((ev[i] | 0) >> 2)) * lv / 100); if (!i) return SPECIES[sp]?.n === '껍질몬' ? 1 : v + lv + 10;
    return Math.floor((v + 5) * (ST_KEY[i] === nt[1] ? 1.1 : ST_KEY[i] === nt[2] ? .9 : 1)); });
}
function ivHex(P, m) {
  const iv = P.iv || [0, 0, 0, 0, 0, 0], nt = D.nt[m.nat] || ['', '', ''], R = 52, cx = 90, cy = 72, pt = (k, r) => { const a = -Math.PI / 2 + k * Math.PI / 3; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
  const ev = m.ev || [], st = statsOf(P.sp != null ? P : m.sp, m.lv || 1, iv, m.nat, ev), st0 = statsOf(P.sp != null ? P : m.sp, m.lv || 1, iv, 'hardy', ev), stI = statsOf(P.sp != null ? P : m.sp, m.lv || 1, iv, 'hardy'), mx = Math.max(...st) * 1.05;   // 노력치 몫 = st0 - stI (보라 sg-e)
  const nd = i => { const d = st[i] - st0[i]; return d ? `(${d > 0 ? '+' : ''}${d})` : ''; };   // 성격으로 오르내린 만큼 괄호로 (경완 2026-10-29)
  const ring = f => IV_ORD.map((_, k) => pt(k, R * f).map(v => v.toFixed(1)).join(',')).join(' ');
  const poly = IV_ORD.map(([i], k) => pt(k, R * Math.max(.06, st[i] / mx)).map(v => v.toFixed(1)).join(',')).join(' ');
  const cOf = key => key && key === nt[1] ? 'up' : key && key === nt[2] ? 'dn' : '', arw = c => c === 'up' ? '▲' : c === 'dn' ? '▼' : '';   // 성격으로 오른 능력 ▲, 내린 능력 ▼ (경완 2026-10-28)
  const lab = IV_ORD.map(([i, n, key], k) => { const [x, y] = pt(k, R + 17), c = cOf(key); return `<text x="${x.toFixed(1)}" y="${(y - 3).toFixed(1)}" class="${c}">${n}${arw(c)}</text><text x="${x.toFixed(1)}" y="${(y + 9).toFixed(1)}" class="v">${st[i]}${nd(i)}</text>`; }).join('');
  const sum = iv.reduce((a, b) => a + b, 0), best = IV_ORD.reduce((a, o) => st[o[0]] > st[a[0]] ? o : a, IV_ORD[0]);
  // 누르면 육각형 ↔ 가로 막대 (경완 2026-10-28). 막대는 종족값·개체값·성격으로 오른 몫을 색으로 나눔, 판정 글자 없음 (경완 2026-10-29)
  const sb = statsOf(P.sp != null ? P : m.sp, m.lv || 1, [0, 0, 0, 0, 0, 0], 'hardy'), w = v => `calc((100% - 60px) * ${(Math.max(0, v) / mx).toFixed(3)})`;   // 숫자가 막대 끝에 붙으니 그 자리(60px)만큼 빼고 늘인다
  const bars = `<div class="iv-bars">${[[0, 'HP', ''], [1, '공격', 'atk'], [2, '방어', 'def'], [3, '특공', 'spa'], [4, '특방', 'spd'], [5, '스피드', 'spe']].map(([i, n, key]) => { const c = cOf(key), d = st[i] - st0[i];
    return `<div class="ivb ${c}"><span>${n}<i>${arw(c)}</i></span><b><i class="sg-b" style="width:${w(sb[i])}"></i><i class="sg-i" style="width:${w(stI[i] - sb[i])}"></i>${st0[i] > stI[i] ? `<i class="${evOn() ? 'sg-e' : 'sg-i'}" style="width:${w(st0[i] - stI[i])}"></i>` : ''}${d > 0 ? `<i class="sg-u" style="width:${w(d)}"></i>` : d < 0 ? `<i class="sg-d" style="width:${w(-d)}"></i>` : ''}<em>${st[i]}<small>${nd(i)}</small></em></b></div>`; }).join('')}
    <div class="ivb-lg"><span><i class="sg-b"></i>종족값</span><span><i class="sg-i"></i>개체값</span>${evOn() ? '<span><i class="sg-e"></i>노력치</span>' : ''}<span><i class="sg-u"></i>성격 ▲</span><span><i class="sg-d"></i>성격 ▼</span></div></div>`;
  return `<div class="iv-hex${ivBar ? ' bar' : ''}" role="button" tabindex="0" aria-label="능력치 (누르면 보기 바꾸기)">${bars}<svg viewBox="0 -12 180 164" role="img" aria-label="능력치"><polygon points="${ring(1)}" class="r0"/><polygon points="${ring(2 / 3)}" class="r1"/><polygon points="${ring(1 / 3)}" class="r1"/><polygon points="${poly}" class="iv"/>${lab}</svg>
    <div class="iv-sum"><b>능력치</b><span>합계 ${st.reduce((a, b) => a + b, 0)}</span><span>판정: ${ivJudge(Math.round(sum / 6))}</span><span>가장 좋은 능력치: ${best[1]}</span></div></div>`;
}
// 포켓몬 박스 창: 본 게임 포켓몬 박스와 같은 모양(검색·정렬·칸)으로 화면 전체에 뜬다. 체육관 타입 포켓몬만, 기본은 레벨순 (경완 2026-10-27)
// add=true 면 라인업 빈 칸에서 연 것: 누르면 바로 라인업에 넣는다. 아니면 누르면 정보 창
// 팝업이 아니라 새 화면으로 (경완 2026-10-27): 체육관 화면 위를 통째로 덮고, 왼쪽 위 ‹ 로 돌아간다
const BX_SORT = [['st', '능력치'], ['lv', '레벨'], ['rank', '랭크'], ['new', '날짜']];   // 경완 2026-10-28 '정렬은 레벨, 랭크, 날짜만'
let bxSort = 'st', bxDir = 1, bxQ = '', bxTy = 0, bxLu = false, bxTyAll = [], bxRefresh = null;
const tyI = t => GA.tyIcon(t).replace(/ data-tip="[^"]*"/, '');   // 박스·라인업 타입 아이콘은 눌러도 말풍선 없이 (경완 2026-10-29)   // bxTy: 타입 필터 (0 = 전체, 경완 2026-10-29)
const RK_ORD = { S: 7, A: 6, B: 5, C: 4, D: 3, E: 2, F: 1 };
function boxWin(add, tmId, done, O) { bxTy = 0; bxLu = false; bxSort = O?.view ? 'rank' : 'st'; bxDir = 1;   // v14.31 경완: 열 때마다 능력치 순(라인업 고를 때도), 타입 고르기 보기만 랭크 순
    // v14.17 O.view: 체육관 열기 전(타입 고르기)에도 내 박스 전체를 같은 모양으로 보기만   // 열 때마다 '모든 타입' (포켓몬 박스와 같게, 경완 2026-10-30)   // O: 다른 곳에서 쓰는 고르기 (훈련장 등) {title, tip, list, ok, first, tag, pick}   // tmId: 창고에서 기술머신 가르칠 포켓몬 고르기 (경완 2026-10-29)
  document.querySelector('#gym .gy-boxw')?.remove();
  const w = document.createElement('div'); w.className = 'gy-boxw';
  w.innerHTML = `<div class="win" role="dialog" aria-label="포켓몬 박스"><div class="bw-hd"><button class="bw-x" data-x aria-label="뒤로">‹</button><h4>${O ? O.title() : tmId ? `기술 가르치기 · ${esc(mvKo(tmId))}` : add ? `라인업 ${(S.gym.luI | 0) + 1}에 넣을 포켓몬 <small>${curLu().length}/6</small>` : '포켓몬 박스'}</h4></div>
        <div class="filters boxq"><span class="qw"><input type="search" placeholder="이름이나 번호" aria-label="포켓몬 이름이나 번호로 찾기" autocomplete="off" value="${esc(bxQ)}"><button type="button" class="qx" aria-label="검색어 지우기">✕</button></span></div>
    <div class="mgr-tools"><div class="bag-sort bw-sort">${BX_SORT.map(([k, n]) => `<button data-sort="${k}">${n}</button>`).join('')}</div><div class="bw-tyf" role="group" aria-label="타입 필터"></div><span class="tcount"></span></div>
    <div class="boxgrid bw-grid"></div></div>`;
  (O?.host || document.querySelector('#gym .gy-main')).appendChild(w); if (O?.z) w.style.zIndex = O.z;
  const grid = w.querySelector('.bw-grid'), inp = w.querySelector('input');
  let bxIds = [];   /* 경완 '체육관 포켓몬 박스에서 필터링 되어있는 순으로 상세카드 순서대로 넘어가지지 않는 오류': 상세카드 넘기기 = 지금 박스에 보이는 순서 (예전엔 라인업으로 넘어감) */
  const draw = () => {
    w.querySelectorAll('[data-sort]').forEach(b => { const on = b.dataset.sort === bxSort; b.setAttribute('aria-pressed', on); b.dataset.dir = on ? (bxDir > 0 ? '▼' : '▲') : ''; });
    const lu = new Set(O?.view ? [] : curLu()), q = bxQ.toLowerCase();
    const key = { st: x => statsOf(x.P.sp != null ? x.P : x.m?.sp, x.m?.lv || 1, x.P.iv || [0, 0, 0, 0, 0, 0], x.m?.nat || 'hardy', x.m?.ev).reduce((a, b) => a + b, 0) * 1e3 + (x.m?.lv || 0), lv: x => (x.m?.lv || 0) * 1e3 + GA.ivSum(x.P), rank: x => (RK_ORD[GA.rankOf(x.P)] || 0) * 1e5 + (x.m?.lv || 0), new: x => +x.P.t || +x.P.id || 0 }[bxSort] || (x => (x.m?.lv || 0));
    // 라인업 고르기는 가진 포켓몬 전부: 다른 타입은 흐리게(못 고름), 고를 수 있는 포켓몬이 앞에 (경완 2026-10-28)
    const all = (O ? O.list() : S.box.filter(tyOk)).filter(P => !window.trCp?.(P)), tys = P => GA.pTy(P), luAll = new Set((S.gym?.lu || []).flat());
    // 타입 필터: 목록에 있는 타입만 아이콘으로, 고르면 그 타입이 들어간 포켓몬만 (경완 2026-10-29)
    const gt = S.gym?.ty || 0, TY = [...new Set(all.flatMap(tys))].filter(t => t !== gt).sort((a, b) => a - b); if (bxTy && !TY.includes(bxTy)) bxTy = 0;   // 체육관 타입은 기본, 나머지 한 타입을 팝업에서 고르기 (경완 2026-10-29)
    bxTyAll = TY;
    w.querySelector('.bw-tyf').innerHTML = (TY.length ? `<button type="button" class="fsel bw-fsel${bxTy ? ' on' : ''}" data-typop aria-haspopup="listbox">${bxTy ? TYPE_KO[bxTy] : '모든 타입'}</button>` : '') + (O?.luF ? `<button type="button" class="bw-luf${bxLu ? ' on' : ''}" data-luf aria-pressed="${bxLu}">라인업</button>` : '');   /* v26.73 경완 '훈련장에 보낼 포켓몬에 모든 타입 필터 박스 옆에 라인업 필터 박스' */
    /* v28.74 경완 '내 체육관 박스에 윈디 히스이 폼 왜 안 보이냐': 지역 폼(이름은 원래 이름)도 '히스이'·'히스이 윈디'·초성으로 찾게 (RFORM 이름) */
    const L = all.filter(P => (!q || nmOf(P).toLowerCase().includes(q) || window.pkNameHit?.(nmOf(P), q) || (RFORM[P.sp] && (RFORM[P.sp].n.includes(q) || window.pkNameHit?.(RFORM[P.sp].n, q))) || String(P.sp) === q.replace(/^0+/, '')) && (!bxTy || tys(P).includes(bxTy)) && (!bxLu || luAll.has(P.id))).map(P => { const ok = O ? O.ok(P) : tyOk(P) && (!tmId || tmCan(P, tmId)); return { P, ok, f: O?.first ? +!!O.first(P) : 0, m: O?.view ? null : O || tyOk(P) ? gm(P) : null }; }); if (bxSort === 'lv') {   /* v25.50 경완 '박스에서 랭크순 정렬하면 같은 랭크 안에서 능력치 순으로, 체육관 박스 레벨순도, 근데 같은 종 붙이는건 우선, 친밀도순도': 같은 레벨이면 같은 종끼리 붙이고, 종 묶음은 그 안 가장 센 능력치 순, 묶음 안도 능력치 순 */
      const GB = new Map(); for (const x of L) { x.lv = x.m?.lv || 0; x.st = statsOf(x.P.sp != null ? x.P : x.m?.sp, x.lv || 1, x.P.iv || [0, 0, 0, 0, 0, 0], x.m?.nat || 'hardy', x.m?.ev).reduce((a, b) => a + b, 0); const g = x.lv + ':' + x.P.sp; GB.set(g, Math.max(GB.get(g) || 0, x.st)); }
      L.sort((a, b) => (b.ok - a.ok) || (b.f - a.f) || bxDir * ((b.lv - a.lv) || (GB.get(b.lv + ':' + b.P.sp) - GB.get(a.lv + ':' + a.P.sp)) || (a.P.sp - b.P.sp) || (b.st - a.st))); } else L.sort((a, b) => (b.ok - a.ok) || (b.f - a.f) || (key(b) - key(a)) * bxDir);
    bxIds = L.map(x => x.P.id);
    w.querySelector('.tcount').innerHTML = q || bxTy || bxLu ? `찾은 포켓몬 <b>${L.length}</b>마리` : `<b>${all.length}</b>마리`;   // 마릿수만 (경완 2026-10-29)
    grid.innerHTML = L.length ? L.map(({ P, m, ok }) => { const rk = GA.rankOf(P), on = lu.has(P.id);
      return `<button class="pk${P.shiny ? ' shiny' : ''}${GA.pkCls?.(P) || ''}${ok ? '' : ' bw-no'}" data-id="${P.id}" ${ok ? '' : 'disabled'} style="--shue:${GA.shinyHue(P.sp)}deg"><span class="rk ${rk}">${rk}</span>${(T => T.length ? `<span class="tgs">${T.map(t => `<span class="tg${t === '훈련중' || t === '훈련 중' || t === '훈련장' ? ' tg-tr' : t === '라인업' ? ' tg-lu' : ''}">${t}</span>`).join('')}</span>` : '')(O ? [O.tag?.(P)].flat().filter(Boolean) : [on && '라인업', inTr(P.id) && '훈련중'].filter(Boolean))}<img alt="" data-th="${P.id}"><span class="nm">${esc(nmOf(P))}${P.shiny ? '<b class="sh">✦</b>' : ''}</span><span class="bw-tys">${tys(P).map(tyI).join('')}</span>${tmId && !ok ? `<span class="bw-lv">${m?.mv.includes(tmId) ? '이미 앎' : '못 배움'}</span>` : m ? `<span class="bw-lv">Lv.${m.lv}</span>` : ''}</button>`; }).join('')
      : `<p class="empty-msg">${q || bxTy || bxLu ? '찾는 포켓몬이 없어요.' : (O?.view ? '포켓몬이 없어요.' : `${TYPE_KO[S.gym.ty]} 타입 포켓몬이 아직 없어요.`)}</p>`;
    fillTh(grid);
  };
  bxRefresh = () => w.isConnected && draw();
  w.onclick = e => {
    if (e.target.closest('[data-x]')) { sfx('tap'); w.remove(); if (tmId || O) done?.(); return; }
    if (e.target.closest('.qx')) { inp.value = ''; bxQ = ''; draw(); return; }
    if (e.target.closest('[data-typop]')) { sfx('tap');   // 포켓몬 박스 타입 필터와 같은 창 (경완 2026-10-30): 체육관 타입과 같이 가진 타입만
      const fp = document.createElement('div'); fp.className = 'fpop gy-fpop';
      fp.innerHTML = `<div class="win" role="listbox" aria-label="필터"><h4>타입</h4><div class="fopts"><button class="all" data-v="0" aria-selected="${!bxTy}">모든 타입</button>${bxTyAll.map(t => `<button data-v="${t}" aria-selected="${bxTy === t}"><i class="sw" style="background:${GA.TYPE_C[t]}"></i>${TYPE_KO[t]}</button>`).join('')}</div></div>`;
      fp.onclick = ev => { const o = ev.target.closest('[data-v]'); if (o) { sfx('tap'); bxTy = +o.dataset.v; draw(); grid.scrollTop = 0; } if (o || ev.target === fp) { fp.remove(); window.gyGhostEat?.(); } };   /* v25.47 정렬 직후 아래 포켓몬 눌림 막기 */
      document.body.appendChild(fp); return; }
    if (e.target.closest('[data-luf]')) { bxLu = !bxLu; draw(); grid.scrollTop = 0; return; }
    const s = e.target.closest('[data-sort]'); if (s) { sfx('tap'); const k = s.dataset.sort; if (k === bxSort) bxDir = -bxDir; else { bxSort = k; bxDir = 1; } draw(); grid.scrollTop = 0; return; }
    const c = e.target.closest('.pk'); if (!c) return; sfx('tap');
    const id = +c.dataset.id || c.dataset.id;
    if (O) { const P = boxOf(id); if (P) O.pick(P, { close: () => w.remove(), redraw: () => { const h = w.querySelector('.bw-hd h4'); if (h) h.innerHTML = O.title(); draw(); } }); return; }
    if (tmId) { const P = boxOf(id); if (!P || !tmCan(P, tmId)) return; teachTm(P, tmId, k => movesPop(P, () => { w.remove(); done?.(); }, k == null ? -1 : k), null, () => {}); return; }   /* v20.72 경완: 배웠다 창 다음엔 그 포켓몬 기술 목록 카드, 닫으면 창고로 */   /* v20.70 경완: 박스 화면 위에서 바로 잊을 기술 창, 그만두면 박스 그대로 */
    if (add) return monPop(id, 'add');   // 라인업 고르기도 상세카드 먼저, 버튼은 라인업에 넣기만 (경완 2026-10-29)
    if (add) { const cur = curLu(), j = cur.indexOf(id); if (j >= 0) cur.splice(j, 1); else if (cur.length < 6) cur.push(id); else return;   /* 경완 2026-10-28: 라인업에 든 포켓몬을 다시 누르면 빠진다 */ GA.save(); drawTab(); if (cur.length >= 6 && j < 0) w.remove(); else { const sm = w.querySelector('.bw-hd small'); if (sm) sm.textContent = `${cur.length}/6`; draw(); } return; }
    monPop(id, true, null, () => bxIds);
  };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); bxQ = inp.value.trim(); draw(); inp.blur(); } });
  inp.addEventListener('input', () => { if (!inp.value.trim() && bxQ) { bxQ = ''; draw(); } });
  draw();
}
const boxPop = () => boxWin(false);
// 정보 카드 html (넘기기 때 옆 카드도 같은 걸로 그린다)
const inTr = id => !!S.gym?.tr?.some(e => e.id === id);
/* v23.59 경완 '상세카드 기술 바꾸기 목록 창 버튼 없애고 그 자리에 순서 바꾸기·추천 기술, 기술 꾹 누르면 순서': 체육관·훈련장 상세카드 같이 */
const mvHdTools = (m, P) => /* v23.62 경완 '순서 바꾸기 버튼 없애자' — 순서는 꾹 눌러 끌기만 · v25.38 경완 '상세카드 추천기술 버튼 왼쪽에다가 특별한 기술 버튼 만들어서 그 훈련장 특별한 기술 목록창 뜨게' */ `<span class="mv-tools mp-mvt">${P && egList(P).length ? '<button type="button" class="mv-ordb mv-egb" data-a="mveg">특별한 기술</button>' : ''}<button type="button" class="mv-ordb mv-recb" data-a="mvrec">추천 기술</button></span>`;
const mvEmpty = m => m.mv.length < 4 ? `<button type="button" class="mp-mv empty" data-a="mvs${m.mv.length}"><b>빈 칸</b></button>` : '';
function mvCardOrd(P, p, re) {   // re(hi): 카드 다시 그리기(새 창 돌려줌). 돌려주는 함수 h(a) = 처리했으면 true
  const m = gm(P), list = p.querySelector('.mp-moves.mp-line'); if (!list) return () => false;
  list.classList.add('mv-ord'); let ord = false, drag = 0, lp = null;
  const mark = q => hi => { hi.forEach(i => q?.querySelectorAll('.mp-moves.mp-line .mp-mv')[i]?.classList.add('just')); q?.addEventListener('pointerdown', () => q.querySelectorAll('.mp-mv.just').forEach(b => b.classList.remove('just')), { once: true }); };
  const end = () => { if (!lp) return; clearTimeout(lp.t); const on = lp.on; lp.b.classList.remove('drag'); lp = null; if (!on) return;
    const ids = [...list.querySelectorAll('.mp-mv:not(.empty)')].map(b => b.dataset.a.slice(1)); if (ids.length === m.mv.length && ids.every(id => m.mv.includes(id))) { m.mv = ids; GA.save(); }
    setTimeout(() => { drag = 0; }, 0); };
  list.addEventListener('contextmenu', e => e.preventDefault());
  list.addEventListener('pointerdown', e => { const b = e.target.closest('.mp-mv:not(.empty)'); if (!b || m.mv.length < 2) return;
    addEventListener('pointerup', end, { once: true }); addEventListener('pointercancel', end, { once: true });
    if (ord) { e.preventDefault(); lp = { b, y: e.clientY, on: true }; drag = 1; b.classList.add('drag'); sfx('tap'); return; }
    lp = { b, y: e.clientY, on: false, t: setTimeout(() => { if (!lp) return; lp.on = true; drag = 1; b.classList.add('drag'); sfx('tap'); vib(1); }, 380) }; });
  list.addEventListener('pointermove', e => { if (!lp) return;
    if (!lp.on) { if (Math.abs(e.clientY - lp.y) > 8) { clearTimeout(lp.t); lp = null; } return; }
    e.preventDefault(); e.stopPropagation(); const rows = [...list.querySelectorAll('.mp-mv:not(.empty)')];
    for (const r of rows) { if (r === lp.b) continue; const R = r.getBoundingClientRect(); if (e.clientY > R.top && e.clientY < R.bottom) { const i = rows.indexOf(r), j = rows.indexOf(lp.b); r.parentNode.insertBefore(lp.b, i > j ? r.nextSibling : r); break; } } });
  return a => {
    if (a === 'mvord') { ord = !ord; const b = p.querySelector('[data-a=mvord]'); list.classList.toggle('on', ord); if (b) { b.textContent = ord ? '완료' : '순서 바꾸기'; b.classList.toggle('on', ord); } return true; }
    if (a === 'mveg') { if (!ord) window.GymManage?.egListPop?.(P); return true; }
    if (a === 'mvrec') { if (ord) return true; const b = p.querySelector('[data-a=mvrec]'); loadSim().then(() => { if (!p.isConnected) return; const nw = recMoves(P, m), was = m.mv.slice();
      if (nw.join() === was.join()) { if (b) { b.textContent = '지금이 추천 기술'; b.classList.add('on'); setTimeout(() => { if (b.isConnected) { b.textContent = '추천 기술'; b.classList.remove('on'); } }, 1400); } return; }
      /* v25.39 경완 '추천기술 누르면 바로 바뀌기보다 창 하나 새로 떠서 지금 기술 목록이랑 바뀐 후 기술목록 전후로 위아래로, 바뀐 기술 테두리·추천 딱지, 이렇게 바꾸시겠습니까? 밑에 닫기·바꾸기' */
      const hi = nw.map((id, i) => was[i] === id ? -1 : i).filter(i => i >= 0), rows = L => L.map(id => mvOf(id) ? mvRow(mvOf(id), 'v' + id) : '').join('');   /* v25.40 경완 '추천 기술 목록 화면에서도 기술 슬롯 누르면 상세설명카드, 바꾸기 전 기술 목록 비활성화 하지 말고' */
      const q = gymPop(`<h4 class="rc-h">추천 기술</h4><div class="rc-sec"><span class="rc-tag">지금 기술</span><div class="mp-moves mp-line rc-bf">${rows(was)}</div></div><div class="rc-arw">▼</div><div class="rc-sec"><span class="rc-tag af">바꾼 후</span><div class="mp-moves mp-line rc-af">${rows(nw)}</div></div><p class="gy-msg rc-q">이렇게 바꾸시겠습니까?</p><div class="gy-btns"><button data-a="x">닫기</button><button class="main" data-a="ok">바꾸기</button></div>`, (a, c) => {
        if (a === 'x') return c(); if (a?.[0] === 'v') return mvCard(a.slice(1)); if (a !== 'ok') return; c(); if (m.mv.join() !== was.join()) return;
        m.mv = nw; m.kn = [...new Set([...(m.kn || []), ...was.filter(id => !nw.includes(id))])].filter(id => !nw.includes(id)); GA.save(); learnFan?.();
        mark(re())(hi); });
      q.classList.add('rc-pop'); const R = q.querySelectorAll('.rc-af .mp-mv'); hi.forEach(i => { const e = R[i]; if (e) { e.classList.add('mv-recm'); e.insertAdjacentHTML('beforeend', '<i class="mv-recl">추천</i>'); } }); }); return true; }
    if (/^(i.|mvs\d)/.test(a) && (drag || ord)) return true;
    if (/^mvs\d$/.test(a)) { movesPop(P, () => re(), -1, +a.slice(3)); return true; }   /* v23.98 경완 '훈련장 새 기술 버튼이 기술 바꾸기로': 새 기술 버튼(data-a mvs)과 빈 칸(mvs0~3) 이름이 겹쳤음 → 숫자 붙은 것만 */
    return false; };
}
function monHtml(P, mode) {   // v18.75 경완: 경험치 막대(.mp-xpr)는 프로필 박스 밑까지 꽉 차게, 왼쪽 아래 '경험치'
  const inLu = curLu().includes(P.id); const m = gm(P), g = growth(P.sp), a = xpAt(g, m.lv), b = xpAt(g, m.lv + 1), mv = m.mv.map(x => mvOf(x)).filter(Boolean);
  return `<div class="mp-head"><button type="button" class="mp-thb" data-a="hit" aria-label="지닌 도구">${thumb(P)}</button>${mode !== 'view' && !gm(P).it ? '<button type="button" class="th-add" data-a="hit" aria-label="도구 지니게 하기">+</button>' : ''}<div class="mp-hd"><h4>${mode === 'view' || !GA.nmEdit ? esc(nmOf(P)) : GA.nmEdit(P)}${inTr(P.id) ? '<em class="tr-tag">훈련중</em>' : ''}</h4><p class="mp-tys">${GA.pTy(P).map(t => tyTag(t)).join('')}</p><p class="mp-lv"><b>Lv.${m.lv}</b> · 랭크 ${GA.rankOf(P)}</p>${frRow(P)}</div><div class="mp-xpr"><i class="mp-xp"><i style="width:${m.lv >= LV_MAX ? 100 : clampN((m.xp - a) / (b - a), 0, 1) * 100}%"></i></i><span class="mp-xpt"><small class="mp-xpl">경험치</small><small class="mp-xpn">${m.lv >= LV_MAX ? '최고 레벨' : `${Math.max(0, m.xp - a).toLocaleString()}/${(b - a).toLocaleString()}`}</small></span></div></div>
    <div class="mp-na"><button type="button" class="mp-nat" data-a="nat"><small>성격 <i class="mp-more">›</i></small><p><b>${natKo(m.nat)}</b></p></button><button type="button" class="mp-ab${m.ha ? ' ha' : ''}" data-a="ab"><small>특성 <i class="mp-more">›</i></small><p><b${m.ha ? ' class="ha"' : ''}>${abKo(m.ab)}</b>${m.ha ? '<em class="ha-tag">숨겨진</em>' : ''}</p></button></div>
    ${ivHex(P, m)}${mode === 'view' && !S.gym?.d ? '' : evBox(m)}   <!-- v20.66 경완: 보기 전용 카드(상점 배울 수 있는 포켓몬 등)에도 노력치 -->
    <div class="mp-mvh"><small>기술</small>${!S.gym || mode === 'view' ? '' : mvHdTools(m, P)}</div>   <!-- v14.28 경완: 기술 바꾸기는 상세 카드 어디서나 (체육관 세우기 전 미리 보기만 빼고) -->
    <div class="mp-moves mp-line">${mv.map(x => `<button type="button" class="mp-mv" data-a="i${x[0]}" style="--tc:${GA.TYPE_C?.[x[2]] || '#888'}">${tyTag(x[2], x[3])}<b>${esc(x[1])}</b>${mvSt(x)}</button>`).join('')}${!S.gym || mode === 'view' ? '' : mvEmpty(m)}</div>
    ${mode === 'view' ? '' : mode === 'add' ? `<div class="gy-btns one mp-btns">${inLu ? '<button data-a="rm" class="danger">라인업에서 빼기</button>' : `<button data-a="add" class="main" ${tyOk(P) && curLu().length < 6 && luFit(P) ? '' : 'disabled'}>${luFit(P) ? '라인업에 넣기' : `코스트가 모자라요 (${trCost(P)})`}</button>`}</div>` : `<div class="gy-btns mp-btns mp-3"><button data-a="tm">도구 사용</button>${inLu ? '<button data-a="rm" class="danger">라인업에서 빼기</button>' : `<button data-a="add" ${tyOk(P) && curLu().length < 6 ? '' : 'disabled'}>라인업으로</button>`}${!inTr(P.id) && window.Gym?.k?.lockedT?.('train') ? '<button data-a="tr" class="tr-go tr-lk" aria-disabled="true" data-tip="동네 체육관이 되면 열려요" data-tipc><i class="mp-lk" aria-hidden="true"></i>훈련장으로</button>' : `<button data-a="tr" class="${inTr(P.id) ? 'tr-on' : 'tr-go'}">${inTr(P.id) ? '훈련장에서 빼기' : '훈련장으로'}</button>`}</div>`}<button class="mp-x" data-a="x" aria-label="닫기">✕</button>`;
}
function hitPop(P, close, reopen, reHit) { const m = gm(P), it = m.it, x = HOLD[it];   // v20.88 상세카드 지닌 도구 창 (체육관 상세카드·훈련장 상세카드 같이)
        // v17.57 경완: 추천 도구 하나 — 창고에 있으면 바로 지니게, 없으면 상점 도구 탭으로 넘어가 그 도구 사기 창
        // v17.59 경완: 추천할 게 없거나(이미 지닌 도구가 추천) 고를 수 없으면 추천 칸 자체를 안 띄움 — 추천을 먼저 고른 다음 창을 연다
  return recIt(P).then(r => { if (r === m.it) r = null; const inSt = r && S.gym?.itm?.[r] > 0;
        const recBox = !r || (!inSt && window.gymEvLu) ? '' : `<div class="it-rec"><span class="it-recl">추천 도구</span><div class="it-recb" data-it="${r}">${itRow(r, 0, inSt ? '창고에 있어요 · 누르면 지니게 해요' : '').replace('<button type="button" class="sp-tm sp-it"', `<button type="button" class="sp-tm sp-it it-recgo" data-a="${inSt ? 'rgive' : 'rbuy'}"`).replace(/<\/button>$/, `${inSt ? '' : `<em class="it-recp"><i class="coin"></i>${HOLD[r][1].toLocaleString()}G</em>`}<i class="it-arr" aria-hidden="true">›</i></button>`)}</div></div>`;
        const recFill = () => {};
        const recAct = (b, c2, w) => { const r = w.querySelector('.it-recb')?.dataset.it; if (!r) return false;
          if (b === 'rgive') { c2(); msgTop(() => giveIt(P, r), () => { close(); reopen(); }); return true; }
          if (b === 'rbuy') { c2(); recBuyIt(P, r, () => { close(); reopen(); }); return true; } return false; };
        let w0;
        if (!x) { w0 = gymPop(`<h4>지닌 도구 없음</h4><p class="gy-msg" style="text-align:center">${esc(nmOf(P))}${jong(nmOf(P)) ? '은' : '는'} 아무것도 지니고 있지 않아요.</p>${recBox}<div class="gy-btns"><button data-a="x">닫기</button><button class="main" data-a="use">도구 사용</button></div>`, (b, c2) => { if (recAct(b, c2, w0)) return; if (b !== 'x' && b !== 'use') return; c2(); if (b === 'use') { close(); usePop(P, reopen); } }); recFill(w0); return; }
        w0 = gymPop(`<h4 class="mi-h"><img class="tm-ic it-ic" alt="" src="${itImg(it)}">${esc(x[0])}</h4><p class="gy-msg it-own">${esc(nmOf(P))}${jong(nmOf(P)) ? '이' : '가'} 지니고 있어요</p><p class="gy-msg mi-d">${esc(x[2])}</p>${recBox}<div class="gy-btns"><button data-a="x">닫기</button><button class="main" data-a="take">돌려받기</button></div>`, (b, c2) => { if (recAct(b, c2, w0)) return; if (b !== 'x' && b !== 'take') return; c2(); if (b !== 'take') return; takeIt(P); se('DECIDE'); close(); reopen(); }); recFill(w0); }); }
function monPop(id, fromBox, under, lst) {   // lst: 넘겨 볼 목록 (함수). 없으면 라인업 (훈련장 슬롯은 훈련장 포켓몬끼리만, 경완 2026-10-29)
  if (!document.querySelector(".gy-pop .mp-head")) ivBar = false;   // 정보 카드를 새로 열면 능력치는 늘 육각형부터 (경완 2026-10-29)
  const P = boxOf(+id || id); if (!P) return; const m = gm(P), nt = D.nt[m.nat] || ['', '', ''], h = D.sp[P.sp]?.h;
  if (under !== null && String(under?.dataset?.pid) !== String(P.id)) { try { GA.cry?.(P.sp, 0, 1, CRY_K); } catch (e) {} }   // v20.66 경완: 상세카드를 열 때(넘길 때도) 본게임처럼 울음소리. 작은 창을 닫고 카드만 다시 그릴 땐(null) 안 남
  // 특성 팝업: 숨겨진 특성은 안내 문구 대신 눌러서 효과 (경완 2026-10-29)
  const abShow = (k, hid, hk, rec, cl) => gymPop(`<button class="mp-x" data-a="x" aria-label="닫기">✕</button>${rec && S.gym ? `<button type="button" class="ab-recb${window.PSim?.Dex ? '' : ' ab-wait'}" data-a="arec"><i aria-hidden="true">★</i>추천 특성</button>` : ''}<h4>${abKo(k)}${hid ? ' <em class="ha-tag">숨겨진 특성</em>' : ''}</h4><p class="gy-msg ab-d">${esc(AB_D?.[k] || '효과 설명이 아직 없어요.')}</p>${hk ? `<button type="button" class="ab-hid" data-a="hab"><small>이 종의 숨겨진 특성</small><b>${abKo(hk)}</b><i>›</i></button>` : ''}<div class="gy-btns one"><button class="main" data-a="x">닫기</button></div>`, (b, c2) => { if (b === 'hab') return abShow(hk, true); if (b === 'arec') { c2(); return abRecPop(P, () => { cl?.(); monPop(P.id, fromBox, null, lst); }); } c2(); });   // v20.64 경완: 성격·특성 창 우상단 ✕
  // 정보 카드 (경완 2026-10-29): 이름 밑 타입·레벨·경험치 왼쪽 맞춤, 경험치 막대는 끝까지 / 성격·특성 한 줄(눌러서 효과) / 개체값 › / 기술(누르면 상세, 위에 '기술 바꾸기') / 기술 가르치기
  let mvH = null;
  const p = gymPop(monHtml(P, fromBox),
    (a, close) => { if (mvH?.(a)) return; const c = curLu(), i = c.indexOf(P.id);
      if (a === 'ev') { close(); evPop(P, () => monPop(P.id, fromBox, null, lst)); return; }   // v20.45 노력치 박스 → 설정 창, 닫으면 카드 다시
      if (a === 'x') return close();   // ✕ 는 그냥 닫기 (아래 fin 으로 빠져 카드를 다시 열던 것, 경완 2026-10-31)
      if (a[0] === 'i' && a.length > 1) { const id = a.slice(1), k = m.mv.indexOf(id); return S.gym && k >= 0 ? mvInfo(id, () => movesPop(P, () => monPop(P.id, fromBox, p, lst), -1, k), '기술 바꾸기', () => {}) : mvInfo(id); }
      if (a === 'nat') { const rn = recNat(P, m), w1 = gymPop(`<button class="mp-x" data-a="x" aria-label="닫기">✕</button><h4>${natKo(m.nat)}</h4><p class="gy-msg nat-d">${nt[1] ? `<span class="nat-c up">${STAT_KO[nt[1]]} ▲</span><span class="nat-c dn">${STAT_KO[nt[2]]} ▼</span>` : '<span class="nat-c">능력 변화 없음</span>'}</p><p class="gy-msg ab-d">${nt[1] ? `${STAT_KO[nt[1]]}${jong(STAT_KO[nt[1]]) ? '이' : '가'} 잘 오르고, ${STAT_KO[nt[2]]}${jong(STAT_KO[nt[2]]) ? '이' : '가'} 덜 오르는 성격이에요.` : '모든 능력이 고르게 오르는 성격이에요.'}</p>${natRec(rn, m)}<div class="gy-btns one"><button class="main" data-a="x">닫기</button></div>`, (b2, c2) => {
        if (b2 === 'ngive') { c2(); msgTop(() => mintUse(P, rn), () => { close(); monPop(P.id, fromBox, null, lst); }); return; }
        if (b2 === 'nbuy') { c2(); recBuyMint(P, rn, () => { close(); monPop(P.id, fromBox, null, lst); }); return; }
        if (b2 === 'x') c2(); }); return; }   // 성격 효과도 눌러서 (경완 2026-10-29)
      if (a === 'ab') { const rq = abNorm(P.sp).length > 1, w = abShow(m.ab, m.ha, null, rq, close); if (rq && w) { const go = () => { if (recAb(P, m) === m.ab) w.querySelector('.ab-recb')?.remove(); else w.querySelector('.ab-recb')?.classList.remove('ab-wait'); }; window.PSim?.Dex ? go() : loadSim().then(go).catch(() => {}); } return; }   /* 경완 2026-11-28 '이미 추천특성이면 추천특성 버튼 안 나오게' */   // 특성 효과는 눌러서 팝업 (경완 2026-10-29). v12.10 경완: 숨특은 진짜 가진 개체만 (종의 숨특 칸 없앰)
      if (a === 'mv') { movesPop(P, () => monPop(P.id, fromBox, p, lst)); return; }   // v14.42 경완: 기술 창이 떠 있는 동안 뒤에 상세 카드는 그대로, 닫으면 바뀐 기술로 카드만 바꿔 끼움
      if (a === 'tm') { close(); usePop(P, () => monPop(P.id, fromBox, null, lst)); return; }
      // 프로필 그림을 누르면 지닌 도구 정보 + 돌려받기 (경완 2026-10-29)
      if (a === 'hit') return hitPop(P, close, () => monPop(P.id, fromBox, null, lst), () => monPop(id, fromBox, undefined, lst));
      if (a === 'tr') return window.GymManage?.trSend(P, () => { drawTab(); bxRefresh?.(); monPop(P.id, fromBox, p, lst); });
      const fin = () => {
      if (a === 'rm' && i >= 0) c.splice(i, 1); if (a === 'add' && i < 0 && c.length < 6 && tyOk(P) && luFit(P)) c.push(P.id); close(); GA.save(); drawTab();
      if (fromBox === 'add') { const bw = document.querySelector('#gym .gy-boxw'); if (a === 'add' && c.length >= 6) bw?.remove(); else { const sm = bw?.querySelector('.bw-hd small'); if (sm) sm.textContent = `${c.length}/6`; } }   // 라인업 고르기: 6마리 차면 박스도 닫힘
      if (fromBox) bxRefresh?.();
      if (fromBox !== 'add') monPop(P.id, fromBox, null, lst); };   // 정보 카드 '라인업으로'는 카드를 다시 열어 바뀐 버튼을 보여 줌 (경완 2026-10-30)
      if (a === 'rm') return luAsk(P, fin);   // 빼기 전에 한 번 묻기 (경완 2026-10-29)
      fin(); });
  p.querySelector('.win').classList.toggle('mp-tr', inTr(P.id));
  p.dataset.pid = P.id; if (S.gym && fromBox !== 'view') mvH = mvCardOrd(P, p, () => monPop(P.id, fromBox, p, lst));
  if (p.querySelector('.ev-box2')) window.Gym?.k?.tutEv?.('C');   // v20.45 처음 노력치 박스를 볼 때 강박사 설명   // 훈련 중이면 카드 색이 바뀐다 (경완 2026-10-29)
  // 라인업 포켓몬은 카드를 좌우로 밀면 다음·이전 포켓몬: 꾸미기 모드 포켓몬 박스처럼 옆 카드가 붙어 따라 들어온다, 좌우 힌트 화살표 (경완 2026-10-29)
  const L = lst ? lst() : curLu(), k = L.indexOf(P.id), w = p.querySelector('.win');
  if (under) { p.style.background = 'transparent'; p.style.backdropFilter = p.style.webkitBackdropFilter = 'none'; Promise.race([Promise.all([...p.querySelectorAll('img')].map(i => new Promise(r => { if (i.complete && i.naturalWidth) r(); else { i.onload = i.onerror = r; } }))), new Promise(r => setTimeout(r, 300))]).then(() => { under.remove(); p.style.background = p.style.backdropFilter = p.style.webkitBackdropFilter = ''; }); }
  if (k >= 0 && L.length > 1) {
    const nb = d => L[k + d], go = (d, snd) => { if (nb(d) == null) return; if (snd) sfx('tap'); monPop(nb(d), fromBox, p, lst); };   // 끝에서는 안 넘어감, 밀어서 넘길 땐 소리 없음 (경완 2026-10-29)
    const pg = j => lst ? `<p class="mp-pg num">${j + 1} / ${L.length}</p>` : '';   /* v20.63 경완: 라인업 상세카드는 밑 번호 없음 */   // v14.21 경완: 상세 카드 밑은 점 없이 언제나 숫자 / v14.20 경완: 많으면(타입 미리 보기·박스) 점 대신 '3 / 32' — 점이 줄을 넘쳐 카드가 화면 밖으로 밀리던 것
    w.insertAdjacentHTML('beforeend', `${pg(k)}<button class="dp-arr l" type="button" data-nav="-1" aria-label="이전 포켓몬"><i class="sw-h l"></i></button><button class="dp-arr r" type="button" data-nav="1" aria-label="다음 포켓몬"><i class="sw-h r"></i></button>`);
    const arrows = [...w.querySelectorAll(':scope > .dp-arr')];
    [1, -1].forEach(d => { const Q = nb(d) != null && boxOf(nb(d)); if (Q) GA.thumb(Q).catch(() => {}); });   // 옆 카드 그림 미리
    GA.cardPager?.(p, { can: d => nb(d) != null, step: d => go(d),
      snap: (d, w0) => { const c = w0.cloneNode(false); const Q = boxOf(nb(d)); c.innerHTML = Q ? monHtml(Q, fromBox) + pg(k + d) : ''; c.classList.toggle('mp-tr', !!Q && inTr(Q.id)); fillTh(c); return c; } });   // 옆 카드도 실제 카드와 똑같이 (점·훈련 색까지)
    arrows.forEach(a => { a.hidden = nb(+a.dataset.nav) == null; a.addEventListener('click', e => { e.stopPropagation(); go(+a.dataset.nav, 1); }); });
  }
  return p;
}
// 남의 포켓몬 상세카드 (경완 2026-10-29 '지원서 포켓몬 누르면 상세카드'): 종·레벨로 만든 보기 전용 카드, 같은 지원서에선 같은 개체
const FC = {};
function foePop(sp, lv, key) {
  const e = FC[key] || (FC[key] = foeEntry(sp, lv)), nt = D.nt[e.nat] || ['', '', ''], mv = (e.mv || []).map(x => mvOf(x)).filter(Boolean), ha = e.ab === D.sp[sp]?.h;
  gymPop(`<div class="mp-head"><span class="mp-fth"><img alt="" data-sp="${sp}"></span><div class="mp-hd"><h4>${esc(SPECIES[sp]?.n || '')}</h4><p class="mp-tys">${(SPECIES[sp]?.t || []).map(t => tyTag(t)).join('')}</p><p class="mp-lv"><b>Lv.${lv}</b></p></div></div>
    <div class="mp-na"><button type="button" class="mp-nat" data-a="nat"><small>성격 <i class="mp-more">›</i></small><p><b>${natKo(e.nat)}</b></p></button><button type="button" class="mp-ab${ha ? ' ha' : ''}" data-a="ab"><small>특성 <i class="mp-more">›</i></small><p><b${ha ? ' class="ha"' : ''}>${abKo(e.ab)}</b>${ha ? '<em class="ha-tag">숨겨진</em>' : ''}</p></button></div>
    ${ivHex({ iv: e.iv }, e)}
    <div class="mp-mvh"><small>기술</small></div>
    <div class="mp-moves mp-line">${mv.map(x => mvRow(x, 'i' + x[0])).join('')}</div><button class="mp-x" data-a="x" aria-label="닫기">✕</button>`, (a, close) => {
    if (a === 'x') return close();
    if (a[0] === 'i' && a.length > 1) return mvInfo(a.slice(1));
    if (a === 'nat') return gymPop(`<h4>${natKo(e.nat)}</h4><p class="gy-msg nat-d">${nt[1] ? `<span class="nat-c up">${STAT_KO[nt[1]]} ▲</span><span class="nat-c dn">${STAT_KO[nt[2]]} ▼</span>` : '<span class="nat-c">능력 변화 없음</span>'}</p><div class="gy-btns one"><button class="main" data-a="x">닫기</button></div>`, (b, c2) => c2());
    if (a === 'ab') return gymPop(`<h4>${abKo(e.ab)}${ha ? ' <em class="ha-tag">숨겨진 특성</em>' : ''}</h4><p class="gy-msg ab-d">${esc(AB_D?.[e.ab] || '효과 설명이 아직 없어요.')}</p><div class="gy-btns one"><button class="main" data-a="x">닫기</button></div>`, (b, c2) => c2()); });
}
// 기술 상세 (경완 2026-10-29): 정보 카드·창고에서 기술을 누르면. teach 가 있으면 '기술 가르치기'
/* v15.90 경완: 체육관 입장 '특별한 기술' 알림창에 쓰는 기술 상자 (mvInfo 와 같은 모양, 단추 없음) */
const mvBoxHtml = id => { const x = mvOf(id); if (!x) return ''; return `<div class="mi-box"><h4 class="mi-h"><img class="tm-ic" alt="" src="${IMG}bt/tm_${x[2]}.png">${esc(x[1])}</h4><div class="mi-tg">${tyTag(x[2], x[3])}</div>
    <dl class="mi-st"><div><dt>위력</dt><dd>${x[4] || '—'}</dd></div><div><dt>명중</dt><dd>${x[5] && x[5] !== true ? x[5] : '—'}</dd></div><div><dt>PP</dt><dd>${x[6] || '—'}</dd></div></dl>
    <p class="gy-msg mi-d">${esc(x[8] || '설명이 아직 없어요.')}</p></div>`; };
// v20.68 경완 '창고 기술 상세카드 = 상점 상세카드': 제목(종류 · 이름, 레코드는 창고 수), 기술 칸 안에 설명, 계속 사용/1회용 안내, 라인업에서 배울 수 있는 포켓몬
const tmHead = (id, n) => { const x = mvOf(id), tr = isTR(id); return `<h4 class="mi-h${tr ? ' has-own' : ''}"><img class="tm-ic" alt="" src="${IMG}bt/tm_${x[2]}.png">${tr ? '<i class="tm-tr">TR</i>' : ''}${esc(x[1])}${tr ? bagN(n) : ''}</h4>`; };   /* 경완: 슬롯처럼 TR 딱지 (종류는 아래 계속 사용·1회용 칸) */
const tmBody = x => `<div class="mp-moves one tm-card${x[8] ? ' has-ds' : ''}">${mvRow(x, '').replace(/<\/button>$/, x[8] ? `<span class="tm-ds">${esc(x[8])}</span></button>` : '</button>')}</div>`;
const tmKdBox = id => { const tr = isTR(id); return `<div class="tm-kd${tr ? ' tr' : ''}"><div class="tm-kdr"><i class="tm-kdb">${tr ? '1회용' : '계속 사용'}</i><span>${tr ? '기술레코드는 한 번 가르치면 없어져요.' : '기술머신은 한 번 사면 몇 번이든 가르칠 수 있어요.'}</span></div></div>`; };
function tmWho(id) {
  const i = D.mv.indexOf(mvOf(id)), M = [...new Set(lus().flat())].map(boxOf).filter(P => P && tmOf(P.sp).includes(i)), kn = P => egKn(gm(P), id), L = [...M.filter(P => !kn(P)), ...M.filter(kn)], n = L.length - L.filter(kn).length;
  const h = `<p class="tm-whoh">라인업에서 배울 수 있는 포켓몬${n ? ` <b>${n}</b>` : ''}</p>`;
  if (!L.length) return `${h}<p class="tm-who0">라인업에 배울 수 있는 포켓몬이 없어요.</p>`;
  return `${h}<div class="tm-who${L.length > 4 ? ' many' : ''}${L.length > 8 ? ' scr' : ''}">${L.map(P => `<button type="button" class="tm-wp${kn(P) ? ' kn' : ''}" data-a="wp${P.id}">${thumb(P)}<b>${esc(nmOf(P))}</b>${kn(P) ? '<small>이미 앎</small>' : ''}</button>`).join('')}</div>`;
}
// v21.05 경완 '특별한 기술 설명은 상점 기술머신 설명 레이아웃과 같게': 기술 칸(타입 배경·위력·명중·PP) 안에 설명
function mvCard(id) { const x = mvOf(id); if (!x) return; gymPop(`<h4 class="mi-h mi-nic">${esc(x[1])}</h4>${tmBody(x)}<div class="gy-btns one"><button class="main" data-a="x">닫기</button></div>`, (a, close) => { if (a === 'x') close(); }); }
function mvInfo(id, teach, lab = '기술 가르치기', onX, who) {
  const x = mvOf(id); if (!x) return; const n = S.gym?.tms?.[id] || 0;
  if (teach && !onX && n > 0) { const p = gymPop(`${tmHead(id, n)}${tmBody(x)}${tmKdBox(id)}${who ? tmWho(id) : ''}<div class="gy-btns"><button data-a="x">닫기</button><button class="main" data-a="t">${lab}</button></div>`,
      (a, close) => { if (!a) return; if (a.startsWith('wp')) return monPop(+a.slice(2) || a.slice(2), 'view'); close(); if (a === 't') teach(); });
    return; }
  gymPop(`<h4 class="mi-h"><img class="tm-ic" alt="" src="${IMG}bt/tm_${x[2]}.png">${esc(x[1])}</h4><div class="mi-tg">${tyTag(x[2], x[3])}${teach && !onX ? (isTR(id) ? `<span class="mi-own">기술레코드 ×${n} · 한 번 쓰면 없어져요</span>` : '<span class="mi-own">기술머신 · 계속 쓸 수 있어요</span>') : ''}</div>
    <dl class="mi-st"><div><dt>위력</dt><dd>${x[4] || '—'}</dd></div><div><dt>명중</dt><dd>${x[5] && x[5] !== true ? x[5] : '—'}</dd></div><div><dt>PP</dt><dd>${x[6] || '—'}</dd></div></dl>
    <p class="gy-msg mi-d">${esc(x[8] || '설명이 아직 없어요.')}</p><div class="gy-btns${teach ? '' : ' one'}">${teach ? `<button data-a="x">닫기</button><button class="main" data-a="t">${lab}</button>` : '<button class="main" data-a="x">닫기</button>'}</div>`,
    (a, close) => { close(); if (a === 't') teach?.(); else onX?.(); });
}
/* 기술레코드 (v15.69 경완 '레코드 개념 적용'): 소드·실드 TR00~TR99 기술은 한 번 쓰면 없어지는 기술레코드, 나머지 기술머신은 한 번 사면 계속 쓴다 */
const TR_IDS = new Set('swordsdance bodyslam flamethrower hydropump surf icebeam blizzard lowkick thunderbolt thunder earthquake psychic agility focusenergy metronome fireblast waterfall amnesia leechlife triattack substitute reversal sludgebomb spikes outrage psyshock endure sleeptalk megahorn batonpass encore irontail crunch shadowball futuresight uproar heatwave taunt trick superpower skillswap blazekick hypervoice overheat cosmicpower muddywater irondefense dragonclaw bulkup calmmind leafblade dragondance gyroball closecombat toxicspikes flareblitz aurasphere poisonjab darkpulse seedbomb xscissor bugbuzz dragonpulse powergem focusblast energyball bravebird earthpower nastyplot zenheadbutt flashcannon leafstorm powerwhip gunkshot ironhead stoneedge stealthrock grassknot sludgewave heavyslam electroball foulplay storedpower allyswitch scald workup wildcharge drillrun heatcrash hurricane playrough venomdrench dazzlinggleam darkestlariat highhorsepower throatchop pollenpuff psychicfangs liquidation bodypress'.split(' ')), isTR = id => TR_IDS.has(id), tmKind = id => isTR(id) ? '기술레코드' : '기술머신';
// 이 포켓몬이 이 기술머신을 배울 수 있나 (이미 아는 기술은 못 배움)
// v21.66 경완 '팬텀이 기술머신 병상첨병 못 배워?': 데이터(mkdata)는 레벨업으로 배우는 기술을 tm 에서 뺐다 → 기술머신으로 파는 기술이면 레벨업으로 배우는 포켓몬도 가르칠 수 있게 (배틀 상대 AI 기술 고르기는 그대로 D.sp.tm)
let TM_ALL = null; const TM_OF = new Map();
const tmOf = sp => { const o = D?.sp[sp]; if (!o) return []; let r = TM_OF.get(sp); if (r) return r;
  if (!TM_ALL) { TM_ALL = new Set(); for (const v of Object.values(D.sp)) (v.tm || []).forEach(i => TM_ALL.add(i)); }
  const t = new Set(o.tm || []); (o.lv || []).forEach((x, k) => { if (k % 2 && TM_ALL.has(x)) t.add(x); }); r = [...t]; TM_OF.set(sp, r); return r; };
const tmCan = (P, id) => tmOf(P.sp).some(i => D.mv[i]?.[0] === id) && !egKn(gm(P), id);   /* v23.96 경완 '익혀 두기만으로 가르쳤을 때 이미 앎으로 안 막힘': 익혀 둔 기술(m.kn)도 이미 앎 */
// 기술머신 하나를 P 에게: 기술이 4개면 잊을 기술 고르기(또는 익혀 두기만)
function teachTm(P, id, done, slot, onX) {   // onX: 잊을 기술 창에서 그만두기 (없으면 done)   // slot: 기술 바꾸기에서 고른 칸이면 그 자리에 바로
  const g = S.gym, m = gm(P), x = mvOf(id); if (!x || !(g.tms?.[id] > 0)) return done?.();
  const use = k => { if (isTR(id)) { g.tms[id] = (g.tms[id] || 0) - 1; if (g.tms[id] <= 0) delete g.tms[id]; } m.kn = (m.kn || []).filter(y => y !== id);
    if (k == null) { if (!m.kn.includes(id)) m.kn.push(id); } else if (k >= m.mv.length) m.mv.push(id); else { const old = m.mv[k]; m.mv[k] = id; if (!m.kn.includes(old)) m.kn.push(old); }
    GA.save(); learnFan(); gymPop(`<div class="tm-done"><p class="tm-dh">${esc(nmOf(P))}${jong(nmOf(P)) ? '은' : '는'}<br><b>${esc(x[1])}</b>${jong(x[1]) ? '을' : '를'} ${k == null ? '익혀 두었다!' : '배웠다!'}</p><div class="mp-moves mp-line tm-dmv">${mvRow(x, 'v')}</div>${k == null ? '<p class="tm-dsub">기술 바꾸기에서 쓸 수 있어요</p>' : ''}</div><div class="gy-btns one"><button class="main" data-a="x">확인</button></div>`, (b, c) => { c(); done?.(k); }); };
  if (slot != null) return use(Math.min(slot, m.mv.length));
  if (m.mv.length < 4) return use(m.mv.length);
  gymPop(`<h4>${esc(x[1])} 대신 잊을 기술</h4><p class="gy-msg">잊은 기술은 나중에 기술 바꾸기에서 다시 배울 수 있어요.</p><div class="mp-moves mp-line pick">${m.mv.map((y, k) => mvOf(y) ? mvRow(mvOf(y), 's' + k) : '').join('')}</div>
    <div class="gy-btns"><button data-a="keep">익혀 두기만</button><button data-a="x">그만두기</button></div>`, (b, c2) => { if (b?.[0] === 's') { const k = +b.slice(1); return mvInfo(m.mv[k], () => { c2(); use(k); }, '기술 잊기', () => {}); }   /* v23.94 경완 '잊을 기술 고르면 기술 상세창 먼저, 기술 잊기 버튼으로 대체' (기술머신·레코드 둘 다): 고르기 창은 뒤에 그대로 */
      c2(); if (b === 'x') return (onX || done)?.(); if (b === 'keep') use(null); });
}
// 기술 가르치기 (경완 2026-10-29): 창고 기술머신 탭과 같은 화면. 가르칠 수 있는 것 먼저, 못 가르치는 건 회색
function tmPop(P, done, slot) {
  const g = S.gym; g.tms = g.tms || {};
  const L = Object.entries(g.tms).filter(([, n]) => n > 0).map(([id, n]) => [mvOf(id), n, id]).filter(([x]) => x).map(r => [...r, tmCan(P, r[2])]).sort((a, b) => (b[3] - a[3]) || ((b[0][4] || 0) - (a[0][4] || 0)));
  const el = document.createElement('section'); el.className = 'gy-setup gy-infos gy-storew tm-teach';
  el.innerHTML = `<div class="gy-sh"><button class="gy-back" type="button" data-a="x" aria-label="뒤로">◀</button><b class="if-t">기술 가르치기</b></div>
    <div class="gy-body"><p class="tt-who">${thumb(P)}<span><b>${esc(nmOf(P))}</b>에게 가르칠 기술머신</span></p>${L.length ? `<div class="sp-list">${L.map(([x, n, id, ok]) => tmRow(x, n, id, !ok, ok ? '' : (egKn(gm(P), id) ? '이미 앎' : '못 배움'))).join('')}</div>` : '<p class="sf-none">가진 기술머신이 없어요. 상점에서 살 수 있어요.</p>'}</div>`;
  document.querySelector('#gym .gy-main').appendChild(el); fillTh(el);   // 하단 메뉴는 그대로 (경완 2026-10-29)
  el.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; sfx('tap');
    if (b.dataset.a === 'x') { el.remove(); return done?.(); }
    const id = b.dataset.tm; if (id) mvInfo(id, () => { el.remove(); teachTm(P, id, done, slot); }); };
}
const tmRow = (x, n, id, off, note) => `<button type="button" class="sp-tm${off ? ' off' : ''}" data-tm="${id}" ${off ? 'disabled' : ''}><img class="tm-ic" alt="" src="${IMG}bt/tm_${x[2]}.png"><span class="tm-nm">${isTR(id) ? '<i class="tm-tr">TR</i>' : ''}<b>${esc(x[1])}</b>${isTR(id) ? `<i class="tm-own">×${n}</i>` : ''}</span><span class="tm-meta">${tyTag(x[2], x[3])}<small>위력 ${x[4] || '—'} · 명중 ${x[5] && x[5] !== true ? x[5] : '—'}${note ? ` · ${note}` : ''}</small></span></button>`;
// ---------- 지니는 도구 (경완 2026-10-29): 본가처럼 포켓몬에게 하나씩. 일회용(상처약·열매 등)은 없고 계속 효과 있는 것만. 그림은 PokeAPI/sprites items
// HOLD[id] = [이름, 가격, 설명, 타입 강화면 타입 번호]
/* v25.xx 경완 '우리도 여러개 쓸 수 있게 해야하지 않을까?' 수련탑 쌓이는 지닌 도구 (포켓로그처럼 한 마리가 여러 개·같은 것 여러 장): 쇼다운은 도구 1칸뿐이라 도구 효과를 volatile 로 따로 붙임.
   개수 = pokemon.m.xit[k]. 배틀 문장은 fullname 'item: 영어 이름' 으로 본래 도구 문장을 탐 */
const TR_XIT_TY = { charcoal: 'Fire', mysticwater: 'Water', miracleseed: 'Grass', magnet: 'Electric', nevermeltice: 'Ice', blackbelt: 'Fighting', poisonbarb: 'Poison', softsand: 'Ground', sharpbeak: 'Flying', twistedspoon: 'Psychic', silverpowder: 'Bug', hardstone: 'Rock', spelltag: 'Ghost', dragonfang: 'Dragon', blackglasses: 'Dark', metalcoat: 'Steel', silkscarf: 'Normal', fairyfeather: 'Fairy' };
function xitInstall(dex) { const C = dex.data.Conditions; if (C.xitside) return; const N = (pk, k) => pk?.m?.xit?.[k] | 0, I = k => dex.data.Items[k]?.name || k;
  const def = (k, h) => { C['xit' + k] = { name: 'xit' + k, fullname: 'item: ' + I(k), ...h }; };
  def('leftovers', { onResidualOrder: 5, onResidualSubOrder: 4, onResidual(pk) { this.heal(pk.baseMaxhp / 16 * N(pk, 'leftovers')); } });
  def('shellbell', { onAfterMoveSecondarySelfPriority: -1, onAfterMoveSecondarySelf(pk, t, mv) { if (mv.totalDamage && !pk.forceSwitchFlag) this.heal(mv.totalDamage / 8 * N(pk, 'shellbell'), pk); } });
  def('kingsrock', { onModifyMovePriority: -1, onModifyMove(mv) { if (mv.category === 'Status') return; mv.secondaries = mv.secondaries || []; mv.secondaries.push({ chance: 10 * N(this.effectState.target, 'kingsrock'), volatileStatus: 'flinch' }); } });
  def('quickclaw', { onFractionalPriorityPriority: -2, onFractionalPriority(pr, pk, t, mv) { if (mv.category !== 'Status' && this.randomChance(N(pk, 'quickclaw'), 10)) { this.add('-activate', pk, 'item: Quick Claw'); return .1; } } });
  def('widelens', { onSourceModifyAccuracyPriority: -2, onSourceModifyAccuracy(acc) { if (typeof acc === 'number') return this.chainModify(1 + .1 * N(this.effectState.target, 'widelens')); } });
  def('focusband', { onDamagePriority: -40, onDamage(d, pk, src, eff) { if (eff?.effectType === 'Move' && d >= pk.hp && this.randomChance(N(pk, 'focusband'), 10)) { this.add('-activate', pk, 'item: Focus Band'); return pk.hp - 1; } } });
  Object.entries(TR_XIT_TY).forEach(([k, ty]) => def(k, { onBasePowerPriority: 15, onBasePower(bp, pk, t, mv) { if (mv.type === ty) return this.chainModify(1 + .2 * N(pk, k)); } }));
  /* v26.90 경완 '포켓로그에 있는 것만 일단 넣어줘': 포켓로그 효과 그대로 — 끈기갈고리손톱(접촉 공격 때 개수×10% 로 상대 도구를 빼앗음, 이번 배틀만 지님), 마음의물방울(성격 보정 개수×10% 더 세짐) */
  def('gripclaw', { onSourceDamagingHit(d, t, src, mv) { if (!mv?.flags?.contact || src.item || !t.item || t.side === src.side || !this.randomChance(N(src, 'gripclaw'), 10)) return; const it = t.takeItem(src); if (!it) return; src.setItem(it.id); this.add('-item', src, it.name, '[from] item: Grip Claw', '[of] ' + t); } });
  { const NW = (pk, st, r) => { const n = dex.natures.get(pk.set?.nature || ''), k = N(pk, 'souldew'); if (!k || !n) return; if (n.plus === st) return this_ => this_.chainModify((1.1 + .1 * k) / 1.1); if (n.minus === st) return this_ => this_.chainModify(Math.max(.1, .9 - .1 * k) / .9); };
    const h = {}; [['Atk', 'atk'], ['Def', 'def'], ['SpA', 'spa'], ['SpD', 'spd'], ['Spe', 'spe']].forEach(([E, st]) => { h['onModify' + E + 'Priority'] = 1; h['onModify' + E] = function (v, pk) { const f = NW(pk, st); if (f) return f(this); }; }); def('souldew', h); }
  /* v26.91 경완 '1번' (포켓로그 도구 1번 묶음): 초점렌즈(급소 랭크 +1), 미니블랙홀(매 턴 끝 상대 도구 하나를 빨아옴 — 빈손이면 지니고, 아니면 사라짐), 회복의부적(우리 편 회복 +10%씩, 팀 전체 xitT), 열매주머니(열매 먹을 때 30%씩 안 줄어듦, 팀 전체 xitT) */
  def('scopelens', { onModifyCritRatio(cr) { return cr + N(this.effectState.target, 'scopelens'); } });
  def('minibh', { onResidualOrder: 28, onResidual(pk) { if (!N(pk, 'minibh') || pk.fainted) return; const t = pk.side.foe.active.find(x => x && !x.fainted && x.item); if (!t) return; const it = t.takeItem(pk); if (!it) return;
    if (!pk.item) { pk.setItem(it.id); this.add('-item', pk, it.name, '[from] item: Mini Black Hole', '[of] ' + t); } else this.add('-enditem', t, it.name, '[from] item: Mini Black Hole'); } });
  C.xithc = { name: 'xithc', onTryHealPriority: -1, onTryHeal(d) { const n = this.xitT?.healingcharm | 0; if (n && typeof d === 'number' && d > 0) return Math.floor(d * (1 + .1 * n)); } };
  /* v26.88 경완 '그 열매들 수련탑에도 넣어': 쌓이는 열매 = 본래 열매 핸들러를 그대로 빌려 씀 (부를 동안만 도구 칸에 그 열매를 넣고, 먹으면 개수 하나 줄이고 원래 도구로 되돌림). 한 턴에 하나만 (포켓로그처럼 턴마다 하나) */
  Object.entries(dex.data.Items).forEach(([k, it]) => { if (!it.isBerry || it.isNonstandard) return; const h = {};
    for (const [ev, fn] of Object.entries(it)) { if (!/^on[A-Z]/.test(ev) || /^on(Eat|TryEatItem|TakeItem|Start|End)$/.test(ev)) continue; if (typeof fn !== 'function') { h[ev] = fn; continue; }
      h[ev] = function (...A) { const st = this.effectState, pk = st.target; if (!pk || N(pk, k) <= 0 || st.t === this.turn) return; const o0 = pk.item, s0 = pk.itemState; pk.item = k; pk.itemState = { id: k, target: pk };
        let r; try { r = fn.apply(this, A); } finally { const ate = pk.item !== k; pk.item = o0; pk.itemState = s0; if (ate) { st.t = this.turn; if (this.randomChance(3 * (this.xitT?.berrypouch | 0), 10)) return r; pk.m.xit[k] = N(pk, k) - 1; if (pk.m.xitR) pk.m.xitR[k] = Math.max(0, (pk.m.xitR[k] | 0) - 1); if (N(pk, k) <= 0) pk.removeVolatile('xit' + k); } } return r; }; }
    def(k, h); });
  C.xitside = { name: 'xitside', onSwitchIn(pk) { for (const k in pk.m.xit || {}) if (N(pk, k) > 0) pk.addVolatile('xit' + k); if (this.xitT?.healingcharm) pk.addVolatile('xithc'); } };
}
function xitStart(btl) { const sd = btl.p1; if (!sd.pokemon.some(pk => pk.m.xit) && !btl.xitT?.healingcharm) return; sd.addSideCondition('xitside', sd.active[0]); sd.active.forEach(pk => { if (pk) { for (const k in pk.m.xit || {}) if ((pk.m.xit[k] | 0) > 0) pk.addVolatile('xit' + k); if (btl.xitT?.healingcharm) pk.addVolatile('xithc'); } }); }
const HOLD = {
  leftovers: ["먹다남은음식", 4000, "지니게 하면 매 턴 끝날 때마다 HP가 조금씩 회복된다.", 0],
  blacksludge: ["검은오물", 2500, "독 타입이 지니면 매 턴 HP가 회복된다. 다른 타입은 HP가 줄어든다.", 0],
  shellbell: ["조개껍질방울", 2500, "상대에게 준 대미지의 일부만큼 HP를 회복한다.", 0],
  choiceband: ["구애머리띠", 5000, "공격이 1.5배가 되지만 처음 고른 기술만 쓸 수 있다.", 0],
  choicespecs: ["구애안경", 5000, "특수공격이 1.5배가 되지만 처음 고른 기술만 쓸 수 있다.", 0],
  choicescarf: ["구애스카프", 5000, "스피드가 1.5배가 되지만 처음 고른 기술만 쓸 수 있다.", 0],
  lifeorb: ["생명의구슬", 5000, "공격 기술의 위력이 1.3배가 되지만 공격할 때마다 HP가 조금 줄어든다.", 0],
  expertbelt: ["달인의띠", 3500, "효과가 굉장한 기술의 위력이 1.2배가 된다.", 0],
  assaultvest: ["돌격조끼", 4500, "특수방어가 1.5배가 되지만 변화 기술을 쓸 수 없다.", 0],
  eviolite: ["진화의휘석", 4000, "아직 진화할 수 있는 포켓몬의 방어와 특수방어가 1.5배가 된다.", 0],
  rockyhelmet: ["울퉁불퉁멧", 3500, "접촉 기술로 공격한 상대에게 대미지를 준다.", 0],
  muscleband: ["힘의머리띠", 2500, "물리 기술의 위력이 조금 올라간다.", 0],
  wiseglasses: ["박식안경", 2500, "특수 기술의 위력이 조금 올라간다.", 0],
  scopelens: ["초점렌즈", 2500, "기술이 급소에 맞기 쉬워진다.", 0],
  widelens: ["광각렌즈", 2000, "기술의 명중률이 조금 올라간다.", 0],
  zoomlens: ["포커스렌즈", 2000, "상대보다 늦게 움직이면 명중률이 올라간다.", 0],
  kingsrock: ["왕의징표석", 2500, "공격하면 가끔 상대를 풀죽게 한다.", 0],
  quickclaw: ["선제공격손톱", 2500, "가끔 상대보다 먼저 움직일 수 있다.", 0],
  brightpowder: ["반짝가루", 2500, "상대 기술의 명중률이 조금 떨어진다.", 0],
  focusband: ["기합의머리띠", 2500, "쓰러질 만한 공격을 받아도 가끔 HP 1로 버틴다.", 0],
  lightclay: ["빛의점토", 2500, "리플렉터·빛의장막이 오래 간다.", 0],
  bigroot: ["큰뿌리", 2000, "HP를 흡수하는 기술로 회복하는 양이 늘어난다.", 0],
  metronome: ["메트로놈", 2000, "같은 기술을 이어서 쓸수록 위력이 올라간다.", 0],
  flameorb: ["화염구슬", 1500, "턴이 끝나면 지닌 포켓몬이 화상을 입는다.", 0],
  toxicorb: ["맹독구슬", 1500, "턴이 끝나면 지닌 포켓몬이 맹독에 걸린다.", 0],
  silkscarf: ["실크스카프", 1500, "노말 타입 기술의 위력이 조금 올라간다.", 1],
  blackbelt: ["검은띠", 1500, "격투 타입 기술의 위력이 조금 올라간다.", 2],
  sharpbeak: ["예리한부리", 1500, "비행 타입 기술의 위력이 조금 올라간다.", 3],
  poisonbarb: ["독바늘", 1500, "독 타입 기술의 위력이 조금 올라간다.", 4],
  softsand: ["부드러운모래", 1500, "땅 타입 기술의 위력이 조금 올라간다.", 5],
  hardstone: ["딱딱한돌", 1500, "바위 타입 기술의 위력이 조금 올라간다.", 6],
  silverpowder: ["은빛가루", 1500, "벌레 타입 기술의 위력이 조금 올라간다.", 7],
  spelltag: ["저주의부적", 1500, "고스트 타입 기술의 위력이 조금 올라간다.", 8],
  metalcoat: ["금속코트", 1500, "강철 타입 기술의 위력이 조금 올라간다.", 9],
  charcoal: ["목탄", 1500, "불꽃 타입 기술의 위력이 조금 올라간다.", 10],
  mysticwater: ["신비의물방울", 1500, "물 타입 기술의 위력이 조금 올라간다.", 11],
  miracleseed: ["기적의씨", 1500, "풀 타입 기술의 위력이 조금 올라간다.", 12],
  magnet: ["자석", 1500, "전기 타입 기술의 위력이 조금 올라간다.", 13],
  twistedspoon: ["휘어진스푼", 1500, "에스퍼 타입 기술의 위력이 조금 올라간다.", 14],
  nevermeltice: ["녹지않는얼음", 1500, "얼음 타입 기술의 위력이 조금 올라간다.", 15],
  dragonfang: ["용의이빨", 1500, "드래곤 타입 기술의 위력이 조금 올라간다.", 16],
  blackglasses: ["검은안경", 1500, "악 타입 기술의 위력이 조금 올라간다.", 17],
  fairyfeather: ["요정의깃털", 1500, "페어리 타입 기술의 위력이 조금 올라간다.", 18],
  /* v26.89 경완 '또 본가에 있는데 우리 게임에는 빠진 도구 있어?' → '응 다 넣어': 배틀 엔진(쇼다운)에 있는 지닌 도구 중 빠졌던 것 */
  focussash: ["기합의띠", 3000, "HP가 가득할 때 쓰러질 만한 공격을 받아도 HP 1 남기고 버틴다.", 0],
  airballoon: ["풍선", 2000, "땅 타입 기술에 맞지 않는다. 공격을 받으면 터진다.", 0],
  heavydutyboots: ["통굽부츠", 3000, "압정뿌리기·스텔스록 같은 설치 기술의 효과를 받지 않는다.", 0],
  safetygoggles: ["방진고글", 2000, "모래바람·싸라기눈 대미지와 가루·포자 기술을 받지 않는다.", 0],
  utilityumbrella: ["만능우산", 2000, "쾌청·비의 영향을 받지 않는다.", 0],
  covertcloak: ["은밀망토", 2500, "상대 기술의 추가 효과를 받지 않는다.", 0],
  clearamulet: ["클리어참", 2500, "상대 때문에 능력치가 떨어지지 않는다.", 0],
  abilityshield: ["특성가드", 2500, "특성이 바뀌거나 없어지지 않는다.", 0],
  protectivepads: ["방호패드", 2000, "접촉 기술을 써도 상대의 특성·도구 효과를 받지 않는다.", 0],
  loadeddice: ["속임수주사위", 3000, "여러 번 때리는 기술이 많이 맞기 쉬워진다.", 0],
  punchingglove: ["펀치글러브", 2500, "펀치 기술의 위력이 오르고 접촉하지 않게 된다.", 0],
  throatspray: ["목스프레이", 2000, "소리 기술을 쓰면 특수공격이 오른다.", 0],
  weaknesspolicy: ["약점보험", 3500, "효과가 굉장한 기술에 맞으면 공격과 특수공격이 크게 오른다.", 0],
  blunderpolicy: ["헛방보험", 2000, "기술이 빗나가면 스피드가 크게 오른다.", 0],
  boosterenergy: ["부스트에너지", 3000, "고대활성·쿼크차지 특성을 바로 발동시킨다.", 0],
  razorclaw: ["예리한손톱", 2000, "급소에 맞히기 쉬워진다.", 0],
  razorfang: ["예리한이빨", 2000, "공격할 때 10% 확률로 상대를 풀죽게 한다.", 0],
  whiteherb: ["하양허브", 2000, "떨어진 능력치를 한 번 원래대로 되돌린다.", 0],
  mentalherb: ["멘탈허브", 2000, "헤롱헤롱·도발·앵콜 같은 상태를 한 번 푼다.", 0],
  powerherb: ["파워풀허브", 2500, "모으는 기술을 한 번 바로 쓴다.", 0],
  mirrorherb: ["따라하기허브", 2500, "상대의 능력치가 오르면 한 번 똑같이 따라 올린다.", 0],
  ejectbutton: ["탈출버튼", 2000, "공격을 받으면 대기 포켓몬과 교체된다.", 0],
  ejectpack: ["탈출팩", 2000, "능력치가 떨어지면 대기 포켓몬과 교체된다.", 0],
  redcard: ["레드카드", 2000, "공격을 받으면 공격한 상대를 대기 포켓몬과 강제로 교체시킨다.", 0],
  shedshell: ["아름다운허물", 1500, "도망칠 수 없는 상태에서도 교체할 수 있다.", 0],
  damprock: ["축축한바위", 1500, "비가 8턴 동안 이어진다.", 0],
  heatrock: ["뜨거운바위", 1500, "쾌청이 8턴 동안 이어진다.", 0],
  icyrock: ["차가운바위", 1500, "설경이 8턴 동안 이어진다.", 0],
  smoothrock: ["보송보송바위", 1500, "모래바람이 8턴 동안 이어진다.", 0],
  terrainextender: ["그라운드코트", 2000, "필드가 8턴 동안 이어진다.", 0],
  electricseed: ["일렉트릭시드", 1500, "일렉트릭필드가 되면 방어가 오른다.", 0],
  grassyseed: ["그래스시드", 1500, "그래스필드가 되면 방어가 오른다.", 0],
  mistyseed: ["미스트시드", 1500, "미스트필드가 되면 특수방어가 오른다.", 0],
  psychicseed: ["사이코시드", 1500, "사이코필드가 되면 특수방어가 오른다.", 0],
  absorbbulb: ["구근", 1500, "물 타입 기술에 맞으면 특수공격이 오른다.", 0],
  cellbattery: ["충전지", 1500, "전기 타입 기술에 맞으면 공격이 오른다.", 0],
  luminousmoss: ["빛이끼", 1500, "물 타입 기술에 맞으면 특수방어가 오른다.", 0],
  snowball: ["눈덩이", 1500, "얼음 타입 기술에 맞으면 공격이 오른다.", 0],
  adrenalineorb: ["어드레날린오브", 1500, "위협을 받으면 스피드가 오른다.", 0],
  roomservice: ["룸서비스", 1500, "트릭룸이 되면 스피드가 떨어진다.", 0],
  bindingband: ["조임밴드", 1500, "조이기·회오리불꽃 같은 기술의 대미지가 커진다.", 0],
  gripclaw: ["끈기갈고리손톱", 1500, "조이기·회오리불꽃 같은 기술이 7턴 동안 이어진다.", 0],
  laggingtail: ["느림보꼬리", 1000, "언제나 가장 늦게 움직인다.", 0],
  stickybarb: ["끈적끈적바늘", 1000, "매 턴 HP가 1/8 줄어든다. 접촉한 상대에게 옮겨 붙는다.", 0],
  ironball: ["검은철구", 1000, "스피드가 반이 되고 땅 타입 기술에 맞게 된다.", 0],
  floatstone: ["가벼운돌", 1000, "포켓몬의 무게가 반이 된다.", 0],
  destinyknot: ["빨간실", 1500, "헤롱헤롱에 빠지면 상대도 헤롱헤롱에 빠뜨린다.", 0],
  ringtarget: ["겨냥표적", 1500, "타입 상성 때문에 안 맞던 기술에 맞게 된다.", 0],
  lightball: ["전기구슬", 5000, "피카츄가 지니면 공격과 특수공격이 2배가 된다.", 0],
  thickclub: ["굵은뼈", 5000, "탕구리·텅구리가 지니면 공격이 2배가 된다.", 0],
  metalpowder: ["금속파우더", 3000, "메타몽이 지니면 방어가 2배가 된다.", 0],
  quickpowder: ["스피드파우더", 3000, "메타몽이 지니면 스피드가 2배가 된다.", 0],
  deepseatooth: ["심해의이빨", 3000, "진주몽이 지니면 특수공격이 2배가 된다.", 0],
  deepseascale: ["심해의비늘", 3000, "진주몽이 지니면 특수방어가 2배가 된다.", 0],
  leek: ["대파", 3000, "파오리·창파나이트가 지니면 급소에 맞기 쉬워진다.", 0],   /* v26.91 경완 '1번' (수련탑 포켓로그 도구 1번 묶음) */
  souldew: ["마음의물방울", 8000, "라티아스·라티오스가 지니면 에스퍼·드래곤 타입 기술의 위력이 오른다.", 0],
  adamantorb: ["금강옥", 8000, "디아루가가 지니면 강철·드래곤 타입 기술의 위력이 오른다.", 0],
  lustrousorb: ["백옥", 8000, "펄기아가 지니면 물·드래곤 타입 기술의 위력이 오른다.", 0],
  griseousorb: ["백금옥", 8000, "기라티나가 지니면 고스트·드래곤 타입 기술의 위력이 오른다.", 0],
  // 열매 (경완 2026-10-31): 배틀에선 먹으면 없어지지만 지닌 도구(S.gym.mon[id].it)는 그대로 — 배틀은 늘 지닌 도구를 새로 넣고 시작한다
  oranberry: ["오렌열매", 800, "HP가 절반 이하가 되면 먹고 HP를 10 회복한다.", 0],
  sitrusberry: ["자뭉열매", 2500, "HP가 절반 이하가 되면 먹고 최대 HP의 1/4을 회복한다.", 0],
  lumberry: ["리샘열매", 3000, "상태 이상이나 혼란에 걸리면 먹고 낫는다.", 0],
  cheriberry: ["버치열매", 1000, "마비되면 먹고 낫는다.", 0],
  chestoberry: ["유루열매", 1000, "잠들면 먹고 깨어난다.", 0],
  pechaberry: ["복슝열매", 1000, "독에 걸리면 먹고 낫는다.", 0],
  rawstberry: ["복분열매", 1000, "화상을 입으면 먹고 낫는다.", 0],
  aspearberry: ["배리열매", 1000, "얼면 먹고 녹는다.", 0],
  persimberry: ["시몬열매", 1000, "혼란에 빠지면 먹고 낫는다.", 0],
  /* v26.88 경완 '본가에 있는 열매 싹 다 넣어' (배틀에서 효과 있는 것만 — 경완 카드 '배틀 열매만'): 빠졌던 15종 */
  leppaberry: ["과사열매", 1500, "기술의 PP가 0이 되면 먹고 PP를 10 회복한다.", 0],
  figyberry: ["무화열매", 2000, "HP가 1/4 이하가 되면 먹고 최대 HP의 1/3을 회복한다. 매운맛을 싫어하는 성격이면 혼란에 빠진다.", 0],
  wikiberry: ["위키열매", 2000, "HP가 1/4 이하가 되면 먹고 최대 HP의 1/3을 회복한다. 떫은맛을 싫어하는 성격이면 혼란에 빠진다.", 0],
  magoberry: ["마고열매", 2000, "HP가 1/4 이하가 되면 먹고 최대 HP의 1/3을 회복한다. 단맛을 싫어하는 성격이면 혼란에 빠진다.", 0],
  aguavberry: ["아바열매", 2000, "HP가 1/4 이하가 되면 먹고 최대 HP의 1/3을 회복한다. 쓴맛을 싫어하는 성격이면 혼란에 빠진다.", 0],
  iapapaberry: ["파야열매", 2000, "HP가 1/4 이하가 되면 먹고 최대 HP의 1/3을 회복한다. 신맛을 싫어하는 성격이면 혼란에 빠진다.", 0],
  lansatberry: ["랑사열매", 3000, "HP가 1/4 이하가 되면 먹고 급소에 맞히기 쉬워진다.", 0],
  starfberry: ["스타열매", 3000, "HP가 1/4 이하가 되면 먹고 능력치 하나가 크게 오른다.", 0],
  micleberry: ["미클열매", 3000, "HP가 1/4 이하가 되면 먹고 다음 기술이 잘 맞는다.", 0],
  custapberry: ["이스티열매", 3000, "HP가 1/4 이하가 되면 먹고 다음 한 번은 먼저 움직인다.", 0],
  enigmaberry: ["의문열매", 2500, "효과가 굉장한 기술에 맞으면 먹고 최대 HP의 1/4을 회복한다.", 0],
  jabocaberry: ["자보카열매", 2000, "물리 기술에 맞으면 먹고 공격한 포켓몬에게 최대 HP의 1/8 대미지를 준다.", 0],
  rowapberry: ["애터열매", 2000, "특수 기술에 맞으면 먹고 공격한 포켓몬에게 최대 HP의 1/8 대미지를 준다.", 0],
  keeberry: ["악키열매", 2000, "물리 기술에 맞으면 먹고 방어가 오른다.", 0],
  marangaberry: ["타라프열매", 2000, "특수 기술에 맞으면 먹고 특수방어가 오른다.", 0],
  liechiberry: ["치리열매", 3000, "HP가 1/4 이하가 되면 먹고 공격이 오른다.", 0],
  ganlonberry: ["용아열매", 3000, "HP가 1/4 이하가 되면 먹고 방어가 오른다.", 0],
  salacberry: ["캄라열매", 3000, "HP가 1/4 이하가 되면 먹고 스피드가 오른다.", 0],
  petayaberry: ["야타비열매", 3000, "HP가 1/4 이하가 되면 먹고 특수공격이 오른다.", 0],
  apicotberry: ["규살열매", 3000, "HP가 1/4 이하가 되면 먹고 특수방어가 오른다.", 0],
  chilanberry: ["카리열매", 2000, "노말 타입 기술에 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  chopleberry: ["로플열매", 2000, "격투 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  cobaberry: ["바코열매", 2000, "비행 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  kebiaberry: ["으름열매", 2000, "독 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  shucaberry: ["슈캐열매", 2000, "땅 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  chartiberry: ["루미열매", 2000, "바위 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  tangaberry: ["리체열매", 2000, "벌레 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  kasibberry: ["수불열매", 2000, "고스트 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  babiriberry: ["바리비열매", 2000, "강철 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  occaberry: ["오카열매", 2000, "불꽃 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  passhoberry: ["꼬시개열매", 2000, "물 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  rindoberry: ["린드열매", 2000, "풀 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  wacanberry: ["초나열매", 2000, "전기 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  payapaberry: ["야파열매", 2000, "에스퍼 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  yacheberry: ["플카열매", 2000, "얼음 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  habanberry: ["하반열매", 2000, "드래곤 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  colburberry: ["마코열매", 2000, "악 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0],
  roseliberry: ["로셀열매", 2000, "페어리 타입 기술에 효과가 굉장하게 맞을 때 먹고 대미지를 반으로 줄인다.", 0]
};
// 도전자 지닌 도구 (v16.89 경완 '도전자들도 지닌 도구 활용, 난이도 어려워질수록 도구 활용 잘하고')
// 0 쉬움: 셋 중 하나꼴로 아무 도구 / 1 보통: 대부분 무난한 도구 (자속 타입 강화·자뭉열매·먹다남은음식) / 2 어려움: 모두가 역할에 맞는 도구, 팀 안에서 겹치지 않게
const TY_ORD = ['Normal', 'Fighting', 'Flying', 'Poison', 'Ground', 'Rock', 'Bug', 'Ghost', 'Steel', 'Fire', 'Water', 'Grass', 'Electric', 'Psychic', 'Ice', 'Dragon', 'Dark', 'Fairy'];
const TY_IT = Object.fromEntries(TY_ORD.map((t, i) => [t, Object.keys(HOLD).find(k => HOLD[k][3] === i + 1)]));
const TY_BERRY = Object.fromEntries(TY_ORD.map((t, i) => [t, ['chilan', 'chople', 'coba', 'kebia', 'shuca', 'charti', 'tanga', 'kasib', 'babiri', 'occa', 'passho', 'rindo', 'wacan', 'payapa', 'yache', 'haban', 'colbur', 'roseli'][i] + 'berry']));
function foeItems(team, tier, skip, out) {
  const dx = PSim.Dex, used = new Set(skip || []), r = Math.random;
  team.forEach(o => {
    if (o.it) return;
    const sp = dx.species.get(o.fm || D.sp[o.sp]?.id || String(o.sp)); if (!sp?.exists) return;
    const mv = (o.mv || []).map(m => dx.moves.get(m)).filter(m => m.exists), atk = mv.filter(m => m.category !== 'Status'), bs = sp.baseStats;
    const stab = atk.filter(m => sp.types.includes(m.type)).sort((a, b) => (b.basePower || 0) - (a.basePower || 0))[0] || atk[0];
    let L;
    if (!tier) { if (r() > .35) return; L = [pick(['oranberry', 'oranberry', 'quickclaw', 'brightpowder', 'kingsrock', 'cheriberry', 'pechaberry', TY_IT[pick(TY_ORD)]])]; }
    else if (tier === 1) { if (r() > .75) return; L = [r() < .55 && stab ? TY_IT[stab.type] : r() < .5 ? 'sitrusberry' : 'leftovers', 'sitrusberry', 'oranberry']; }
    else {
      const ab = toID(o.ab), phys = atk.filter(m => m.category === 'Physical').length >= atk.filter(m => m.category === 'Special').length;
      const off = phys ? bs.atk : bs.spa, bulk = bs.hp + bs.def + bs.spd, set = mv.some(m => m.id in MV_SETUP), heal = mv.some(m => m.flags?.heal || /recover|roost|softboiled|slackoff|moonlight|synthesis|morningsun|milkdrink|rest|wish/.test(m.id));
      const w4 = TY_ORD.find(t => dx.getImmunity(t, sp.types) && dx.getEffectiveness(t, sp.types) >= 2);
      L = [];
      if (ab === 'guts' && !sp.types.includes('Fire')) L.push('flameorb');
      if (ab === 'poisonheal') L.push('toxicorb');
      if (sp.nfe) L.push('eviolite');
      if (heal || (bulk >= 270 && atk.length <= 2)) L.push(sp.types.includes('Poison') ? 'blacksludge' : 'leftovers');
      if (atk.length === 4 && mv.length === 4) { if (bs.spe >= 70 && bs.spe <= 100 && off >= 90) L.push('choicescarf'); L.push(phys ? 'choiceband' : 'choicespecs'); if (bs.hp + bs.spd >= 160) L.push('assaultvest'); }
      if (set || off >= 100) L.push('lifeorb');
      if (w4) L.push(TY_BERRY[w4]);
      if (bs.def >= 100 && phys === false) L.push('rockyhelmet');
      if (set) L.push('sitrusberry');
      L.push('expertbelt', stab ? TY_IT[stab.type] : 'sitrusberry', 'lumberry', 'sitrusberry', 'leftovers', phys ? 'muscleband' : 'wiseglasses', 'shellbell', 'scopelens');
    }
    if (out) out.push(...[...new Set(L)].filter(k => k && HOLD[k] && !used.has(k) && !out.includes(k)));   // 추천 목록 (상점 추천받기)
    o.it = L.find(k => k && HOLD[k] && (!tier || !used.has(k))) || null; if (o.it) used.add(o.it);
  });
}
// 상점·창고 분류 (경완 2026-10-31 '민트처럼 항목 분류')
const IT_CAT = [['heal', '회복', ['leftovers', 'blacksludge', 'shellbell']], ['atk', '공격 강화', ['choiceband', 'choicespecs', 'lifeorb', 'expertbelt', 'muscleband', 'wiseglasses', 'metronome', 'loadeddice', 'punchingglove', 'throatspray', 'weaknesspolicy', 'blunderpolicy', 'boosterenergy']],
  ['def', '방어·스피드', ['choicescarf', 'assaultvest', 'eviolite', 'rockyhelmet', 'focusband', 'lightclay', 'focussash', 'airballoon', 'heavydutyboots', 'safetygoggles', 'utilityumbrella', 'covertcloak', 'clearamulet', 'abilityshield', 'protectivepads']], ['acc', '명중·급소', ['scopelens', 'widelens', 'zoomlens', 'brightpowder', 'kingsrock', 'quickclaw', 'razorclaw', 'razorfang']],
  ['herb', '허브', ['whiteherb', 'mentalherb', 'powerherb', 'mirrorherb']], ['switch', '교체', ['ejectbutton', 'ejectpack', 'redcard', 'shedshell']], ['weather', '날씨·필드', ['damprock', 'heatrock', 'icyrock', 'smoothrock', 'terrainextender', 'electricseed', 'grassyseed', 'mistyseed', 'psychicseed']], ['react', '맞으면 발동', ['absorbbulb', 'cellbattery', 'luminousmoss', 'snowball', 'adrenalineorb', 'roomservice']], ['etc', '특수', ['bigroot', 'flameorb', 'toxicorb', 'bindingband', 'gripclaw', 'laggingtail', 'stickybarb', 'ironball', 'floatstone', 'destinyknot', 'ringtarget']], ['type', '타입 강화', Object.keys(HOLD).filter(k => HOLD[k][3])], ['berry', '열매', Object.keys(HOLD).filter(k => /berry$/.test(k))], ['sp', '전용 도구', ['lightball', 'thickclub', 'metalpowder', 'quickpowder', 'deepseatooth', 'deepseascale', 'leek', 'souldew', 'adamantorb', 'lustrousorb', 'griseousorb']]];
/* 경완 2026-11-12 메가스톤 (이름난 체육관 강박사 튜토리얼에서 메가링을 받으면 상점 도구 탭 '메가스톤'): MEGA_ST {도구: [종 번호, X·Y·Z]}, 그림 gym/img/dbk/it */
/* v27.15 경완 '플라엣테는 영원의꽃 플라엣테만 메가진화' → '응 본가처럼': 영원의꽃을 얻는 길이 없으니 플라엣테나이트는 상점·상대·특훈에서 뺌 (MEGA_OFF). 이미 가진 사람의 도구 칸·그림은 MEGA_ALL 로 그대로 */
const MEGA_OFF = new Set(['floettite']);
const MEGA_ALL = {"abomasite":[460,""],"absolite":[359,""],"absolitez":[359,"Z"],"aerodactylite":[142,""],"aggronite":[306,""],"alakazite":[65,""],"altarianite":[334,""],"ampharosite":[181,""],"audinite":[531,""],"banettite":[354,""],"barbaracite":[689,""],"baxcalibrite":[998,""],"beedrillite":[15,""],"blastoisinite":[9,""],"blazikenite":[257,""],"cameruptite":[323,""],"chandelurite":[609,""],"charizarditex":[6,"X"],"charizarditey":[6,"Y"],"chesnaughtite":[652,""],"chimechite":[358,""],"clefablite":[36,""],"crabominite":[740,""],"darkranite":[491,""],"delphoxite":[655,""],"diancite":[719,""],"dragalgite":[691,""],"dragoninite":[149,""],"drampanite":[780,""],"eelektrossite":[604,""],"emboarite":[500,""],"excadrite":[530,""],"falinksite":[870,""],"feraligite":[160,""],"floettite":[670,""],"froslassite":[478,""],"galladite":[475,""],"garchompite":[445,""],"garchompitez":[445,"Z"],"gardevoirite":[282,""],"gengarite":[94,""],"glalitite":[362,""],"glimmoranite":[970,""],"golisopite":[768,""],"golurkite":[623,""],"greninjite":[658,""],"gyaradosite":[130,""],"hawluchanite":[701,""],"heatranite":[485,""],"heracronite":[214,""],"houndoominite":[229,""],"kangaskhanite":[115,""],"latiasite":[380,""],"latiosite":[381,""],"lopunnite":[428,""],"lucarionite":[448,""],"lucarionitez":[448,"Z"],"magearnite":[801,""],"malamarite":[687,""],"manectite":[310,""],"mawilite":[303,""],"medichamite":[308,""],"meganiumite":[154,""],"meowsticite":[678,""],"metagrossite":[376,""],"mewtwonitex":[150,"X"],"mewtwonitey":[150,"Y"],"pidgeotite":[18,""],"pinsirite":[127,""],"pyroarite":[668,""],"raichunitex":[26,"X"],"raichunitey":[26,"Y"],"sablenite":[302,""],"salamencite":[373,""],"sceptilite":[254,""],"scizorite":[212,""],"scolipite":[545,""],"scovillainite":[952,""],"scraftinite":[560,""],"sharpedonite":[319,""],"skarmorite":[227,""],"slowbronite":[80,""],"staraptite":[398,""],"starminite":[121,""],"steelixite":[208,""],"swampertite":[260,""],"tatsugirinite":[978,""],"tyranitarite":[248,""],"venusaurite":[3,""],"victreebelite":[71,""],"zeraorite":[807,""],"zygardite":[718,""]}, MEGA_ST = Object.fromEntries(Object.entries(MEGA_ALL).filter(([k]) => !MEGA_OFF.has(k))), MEGA_P = 8000;
/* 경완 2026-11-13 '종족 강함으로 차등': 메가진화 뒤 종족값 합계로 값 — 550 미만 5,000G · 550~599 7,000G · 600~699 9,000G · 700 이상 12,000G (tools 없이 psim Dex 로 뽑아 박아 둠) */
const MEGA_PR = {"abomasite":7000,"absolite":7000,"absolitez":7000,"aerodactylite":9000,"aggronite":9000,"alakazite":9000,"altarianite":7000,"ampharosite":9000,"audinite":5000,"banettite":7000,"barbaracite":9000,"baxcalibrite":12000,"beedrillite":5000,"blastoisinite":9000,"blazikenite":9000,"cameruptite":7000,"chandelurite":9000,"charizarditex":9000,"charizarditey":9000,"chesnaughtite":9000,"chimechite":7000,"clefablite":7000,"crabominite":7000,"darkranite":12000,"delphoxite":9000,"diancite":12000,"dragalgite":7000,"dragoninite":12000,"drampanite":7000,"eelektrossite":9000,"emboarite":9000,"excadrite":9000,"falinksite":7000,"feraligite":9000,"floettite":9000,"froslassite":7000,"galladite":9000,"garchompite":12000,"garchompitez":12000,"gardevoirite":9000,"gengarite":9000,"glalitite":7000,"glimmoranite":9000,"golisopite":9000,"golurkite":7000,"greninjite":9000,"gyaradosite":9000,"hawluchanite":9000,"heatranite":12000,"heracronite":9000,"houndoominite":9000,"kangaskhanite":7000,"latiasite":12000,"latiosite":12000,"lopunnite":7000,"lucarionite":9000,"lucarionitez":9000,"magearnite":12000,"malamarite":7000,"manectite":7000,"mawilite":5000,"medichamite":5000,"meganiumite":9000,"meowsticite":7000,"metagrossite":12000,"mewtwonitex":12000,"mewtwonitey":12000,"pidgeotite":7000,"pinsirite":9000,"pyroarite":9000,"raichunitex":7000,"raichunitey":7000,"sablenite":5000,"salamencite":12000,"sceptilite":9000,"scizorite":9000,"scolipite":7000,"scovillainite":7000,"scraftinite":7000,"sharpedonite":7000,"skarmorite":7000,"slowbronite":7000,"staraptite":7000,"starminite":9000,"steelixite":9000,"swampertite":9000,"tatsugirinite":7000,"tyranitarite":12000,"venusaurite":9000,"victreebelite":7000,"zeraorite":12000,"zygardite":12000};
function mgStAdd() { for (const [id, [n, x]] of Object.entries(MEGA_ALL)) { const k = SPECIES[n]?.n; if (!k || HOLD[id]) continue; HOLD[id] = [`${k}나이트${x}`, MEGA_PR[id] || MEGA_P, `${k}에게 지니게 하면 배틀 중 메가진화할 수 있다. 트레이너에게 메가링이 있어야 한다.`, 0]; } }
const mgOn = () => !!(S.gym?.mgRing || (S.gym?.shelf || []).some(x => x?.mgRing) || window.gymMgOn);   // 메가링은 관장 것 (어느 체육관에서 받았든)   // 메가링을 받은 관장만 상점에 메가스톤
const mgSt = sp => Object.keys(MEGA_ST).filter(id => MEGA_ST[id][0] === sp);   // 이 종이 쓸 수 있는 메가스톤
const mgBoxSp = () => new Set((S.box || []).map(P => P.sp));   /* 경완 2026-11-13: 상점 메가스톤은 내 포켓몬 박스 전체 중 메가진화할 수 있는 포켓몬 것만 (튜토리얼 시험 포켓몬도 박스에 있어 그 스톤 보임) */
/* v26.97 경완 '지녀야 폼 바뀌는거 본가 기준으로 바꿔줘': 지니면 폼이 바뀌는 도구 (플레이트·카세트·큰 구슬·녹슨 검/방패·가면). 배틀 폼은 지닌 도구로 정함 (myEntry FM_IT), 지니거나 떼면 필드 모습도 같이 (fmSync) */
Object.assign(HOLD, {
  flameplate: ["불구슬플레이트", 5000, "불꽃 타입 기술의 위력이 올라간다. 아르세우스가 지니면 불꽃 타입이 된다.", 0],
  splashplate: ["물방울플레이트", 5000, "물 타입 기술의 위력이 올라간다. 아르세우스가 지니면 물 타입이 된다.", 0],
  meadowplate: ["초록플레이트", 5000, "풀 타입 기술의 위력이 올라간다. 아르세우스가 지니면 풀 타입이 된다.", 0],
  zapplate: ["우뢰플레이트", 5000, "전기 타입 기술의 위력이 올라간다. 아르세우스가 지니면 전기 타입이 된다.", 0],
  icicleplate: ["고드름플레이트", 5000, "얼음 타입 기술의 위력이 올라간다. 아르세우스가 지니면 얼음 타입이 된다.", 0],
  fistplate: ["주먹플레이트", 5000, "격투 타입 기술의 위력이 올라간다. 아르세우스가 지니면 격투 타입이 된다.", 0],
  toxicplate: ["맹독플레이트", 5000, "독 타입 기술의 위력이 올라간다. 아르세우스가 지니면 독 타입이 된다.", 0],
  earthplate: ["대지플레이트", 5000, "땅 타입 기술의 위력이 올라간다. 아르세우스가 지니면 땅 타입이 된다.", 0],
  skyplate: ["푸른하늘플레이트", 5000, "비행 타입 기술의 위력이 올라간다. 아르세우스가 지니면 비행 타입이 된다.", 0],
  mindplate: ["이상한플레이트", 5000, "에스퍼 타입 기술의 위력이 올라간다. 아르세우스가 지니면 에스퍼 타입이 된다.", 0],
  insectplate: ["비단벌레플레이트", 5000, "벌레 타입 기술의 위력이 올라간다. 아르세우스가 지니면 벌레 타입이 된다.", 0],
  stoneplate: ["암석플레이트", 5000, "바위 타입 기술의 위력이 올라간다. 아르세우스가 지니면 바위 타입이 된다.", 0],
  spookyplate: ["원령플레이트", 5000, "고스트 타입 기술의 위력이 올라간다. 아르세우스가 지니면 고스트 타입이 된다.", 0],
  dracoplate: ["용의플레이트", 5000, "드래곤 타입 기술의 위력이 올라간다. 아르세우스가 지니면 드래곤 타입이 된다.", 0],
  dreadplate: ["공포플레이트", 5000, "악 타입 기술의 위력이 올라간다. 아르세우스가 지니면 악 타입이 된다.", 0],
  ironplate: ["강철플레이트", 5000, "강철 타입 기술의 위력이 올라간다. 아르세우스가 지니면 강철 타입이 된다.", 0],
  pixieplate: ["정령플레이트", 5000, "페어리 타입 기술의 위력이 올라간다. 아르세우스가 지니면 페어리 타입이 된다.", 0],
  dousedrive: ["아쿠아카세트", 4000, "게노세크트가 지니면 테크노버스터가 물 타입이 된다.", 0],
  shockdrive: ["번개카세트", 4000, "게노세크트가 지니면 테크노버스터가 전기 타입이 된다.", 0],
  burndrive: ["블레이즈카세트", 4000, "게노세크트가 지니면 테크노버스터가 불꽃 타입이 된다.", 0],
  chilldrive: ["프리즈카세트", 4000, "게노세크트가 지니면 테크노버스터가 얼음 타입이 된다.", 0],
  adamantcrystal: ["큰금강옥", 18000, "디아루가가 지니면 오리진폼이 되고 강철·드래곤 타입 기술의 위력이 오른다.", 0],
  lustrousglobe: ["큰백옥", 18000, "펄기아가 지니면 오리진폼이 되고 물·드래곤 타입 기술의 위력이 오른다.", 0],
  griseouscore: ["큰백금옥", 18000, "기라티나가 지니면 오리진폼이 되고 고스트·드래곤 타입 기술의 위력이 오른다.", 0],
  rustedsword: ["녹슨검", 25000, "자시안이 지니면 검왕의 모습이 된다.", 0],
  rustedshield: ["녹슨방패", 22000, "자마젠타가 지니면 방패왕의 모습이 된다.", 0],
  wellspringmask: ["우물의가면", 8000, "오거폰이 지니면 우물의가면 모습이 되고 기술의 위력이 오른다.", 0],
  hearthflamemask: ["화덕의가면", 8000, "오거폰이 지니면 화덕의가면 모습이 되고 기술의 위력이 오른다.", 0],
  cornerstonemask: ["주춧돌의가면", 8000, "오거폰이 지니면 주춧돌의가면 모습이 되고 기술의 위력이 오른다.", 0],
});
const FM_HSP = new Set([493, 649, 483, 484, 487, 888, 889, 1017]), FM_IT = {};
for (const sp of FM_HSP) for (const [f, b] of Object.entries(BFM[sp] || {})) if (Array.isArray(b) && HOLD[b[1]]) FM_IT[b[1]] = { sp, f, ps: b[0] };
const fmOfIt = P => { const f = FM_IT[gm(P).it]; return f && f.sp === P.sp ? f : null; };
function fmSync(P) { if (!P || !FM_HSP.has(P.sp)) return; const f = fmOfIt(P); if (f) P.fm = f.f; else delete P.fm; try { GA.fmSync?.(P); } catch (e) {} }
/* v26.97 필드에서 쓰던 폼 도구 → 체육관 창고로 (플레이트 = 17장, 카세트 = 4개), 필드에서 이미 바꾼 폼은 그 도구를 지닌 채로 (지니던 도구는 창고로) */
function fmMig() { const g = S.gym; if (!g || g.fmMig) return; const I = window.GA?.fOwn?.() || {}; g.itm = g.itm || {}; const add = k => { g.itm[k] = (g.itm[k] | 0) + 1; };
  const of = sp => Object.keys(FM_IT).filter(k => FM_IT[k].sp === sp), T = { plate: of(493), drive: of(649), adcry: ['adamantcrystal'], lsglb: ['lustrousglobe'], grcore: ['griseouscore'], rsword: ['rustedsword'], rshield: ['rustedshield'], mwell: ['wellspringmask'], mhearth: ['hearthflamemask'], mcorner: ['cornerstonemask'] };
  for (const [t, L] of Object.entries(T)) if (I[t] > 0) { L.forEach(add); delete I[t]; }
  for (const P of S.box || []) { if (!FM_HSP.has(P.sp) || !P.fm) continue; const it = BFM[P.sp]?.[P.fm]?.[1]; if (!it || !HOLD[it]) { delete P.fm; continue; } const m = gm(P); if (m.it === it) continue;
    if (m.it) add(m.it); m.it = it; if (g.itm[it] > 0 && !--g.itm[it]) delete g.itm[it]; }
  g.fmMig = 1; GA.save(); }
const itCatL = () => (C => mgOn() ? [...C, ['mega', '메가스톤', (B => Object.keys(MEGA_ST).filter(id => HOLD[id] && B.has(MEGA_ST[id][0])))(mgBoxSp()).sort((a, b) => MEGA_ST[a][0] - MEGA_ST[b][0] || a.localeCompare(b))]] : C)((L => L.length ? [...IT_CAT, ['form', '폼 도구', L]] : IT_CAT)(Object.keys(FM_IT).filter(k => FM_IT[k].sp !== 493 && mgBoxSp().has(FM_IT[k].sp))));   /* v27.43 경완 '상점에 있는 플레이트는 빼자': 플레이트는 평판 3,000 아르세우스 강림 보상으로만 (gym.js PL_ST) */   /* v26.97 경완 '해당 포켓몬 있을 때만 보이게': 폼 도구는 박스에 그 종이 있을 때만 */
/* 경완 2026-11-14 Z크리스탈 (인기 체육관 강박사 튜토리얼에서 Z링과 체육관 타입 것을 받음): 체육관 타입 번호(TY_EN 순서) → 도구 id. 상점에선 안 팔고, 인기 체육관이 될 때마다 그 타입 것 하나 (몇 번이든 쓸 수 있음) */
const ZC_ST = ['', 'normaliumz', 'fightiniumz', 'flyiniumz', 'poisoniumz', 'groundiumz', 'rockiumz', 'buginiumz', 'ghostiumz', 'steeliumz', 'firiumz', 'wateriumz', 'grassiumz', 'electriumz', 'psychiumz', 'iciumz', 'dragoniumz', 'darkiniumz', 'fairiumz'], ZC_T = Object.fromEntries(ZC_ST.map((id, t) => [id, t]).filter(([id]) => id));
function zcAdd() { ZC_ST.forEach((id, t) => { if (!id || HOLD[id]) return; const k = TYPE_KO[t]; HOLD[id] = [`${k}Z`, 0, `${k} 타입 기술을 Z기술로 바꾼다. 한 배틀에 한 번 쓸 수 있다. 트레이너에게 Z링이 있어야 한다.`, 0]; }); }
/* v28.56 테라피스 = 지니는 도구 (Z크리스탈처럼 타입마다 하나, 몇 번이든). 지니면 그 타입으로 테라스탈 (트레이너에게 테라스탈오브) */
const TP_ST = TY_EN.map((t, i) => i ? 'tp' + t.toLowerCase() : ''), TP_T = Object.fromEntries(TP_ST.map((id, i) => [id, TY_EN[i]]).filter(([id]) => id));
TP_T.tpstellar = 'Stellar';   /* v28.65 경완 '체육관에서는 테라피스 다 모으면 강박사한테 받는걸로': 스텔라 테라피스 (TP_ST 18칸엔 안 넣음 — 타입 번호 표). 쇼다운 teraType 'Stellar' = 방어 타입 그대로, 기술 타입마다 처음 한 번 강화 */
function tpAdd() { if (!HOLD.tpstellar) HOLD.tpstellar = ['스텔라 테라피스', 0, '지닌 포켓몬이 배틀 중 한 번 스텔라 타입으로 테라스탈할 수 있다. 원래 타입은 그대로이고, 기술 타입마다 처음 한 번 위력이 세진다. 트레이너에게 테라스탈오브가 있어야 한다.', 0]; TP_ST.forEach((id, t) => { if (!id || HOLD[id]) return; const k = TYPE_KO[t]; HOLD[id] = [`${k} 테라피스`, 0, `지닌 포켓몬이 배틀 중 한 번 ${k} 타입으로 테라스탈할 수 있다. 트레이너에게 테라스탈오브가 있어야 한다.`, 0]; }); }
const itImg = id => TP_T[id] ? `${IMG}dbk/it/${TP_T[id].toUpperCase()}TERASHARD.png` : MEGA_ALL[id] ? `${IMG}dbk/it/${id}.png` : ZC_T[id] ? `${IMG}dbk/it/${id.toUpperCase()}.png` : `${IMG}item/${id}.png`;
const itRow = (id, n, note) => { const x = HOLD[id]; return `<button type="button" class="sp-tm sp-it" data-it="${id}"><img class="tm-ic it-ic" alt="" src="${itImg(id)}"><span class="tm-nm"><b>${esc(x[0])}</b>${n ? `<i class="tm-own">×${n}</i>` : ''}</span><span class="tm-meta"><small>${esc(x[2])}</small>${note ? `<em class="it-note">${note}</em>` : ''}</span></button>`; };
// 도구는 종류마다 하나만 (경완 2026-10-29): 창고에 있거나 누가 지니고 있으면 가진 것
const itWho = id => { const M = S.gym?.mon || {}; for (const k in M) if (M[k]?.it === id) { const P = boxOf(+k || k); if (P) return P; } return null; };
const itHave = id => (S.gym?.itm?.[id] > 0) || !!itWho(id);
// v17.57 경완 '지닌 도구 창에 추천 도구': 어려운 도전자가 도구를 고르는 기준(foeItems 2)을 이 개체의 기술·특성·종족값에 그대로. 다른 포켓몬이 지닌 도구는 빼고
async function recIt(P) { await loadSim(); const e = myEntry(P); e.it = null; e.fmIt = null; const skip = Object.keys(HOLD).filter(k => { const w = itWho(k); return w && w.id !== P.id; });
  try { foeItems([e], 2, skip); } catch (er) { return null; } return e.it && HOLD[e.it] ? e.it : null; }
// 상점 '추천받기' (경완): 이 포켓몬에게 어울리는 도구 목록 (앞이 더 추천)
async function recIts(P) { await loadSim(); const e = myEntry(P); e.it = null; e.fmIt = null; const L = []; try { foeItems([e], 2, [], L); } catch (er) {} return L; }
// 상점 '추천받기' 기술: 이 포켓몬이 배울 수 있는 기술머신(또는 기술레코드) 중 recMoves 기준 점수가 높은 것 — 지금 기술보다 센 자속·견제기, 쓸 만한 변화기
function recTms(P, wantTR) {   // 상점 추천받기: 지금 기술 한 칸과 바꿨을 때 묶음 점수가 가장 많이 오르는 기술머신(또는 기술레코드) 순
  if (!window.PSim) return [];
  const m = gm(P), [c, pool] = recCtx(P, m), own = new Set(pool), cur = m.mv.slice();
  const T = tmOf(P.sp).map(i => D.mv[i]?.[0]).filter(id => id && MVI.has(id) && isTR(id) === !!wantTR && !own.has(id)); T.forEach(id => { c.top = Math.max(c.top, mvVal(MVI.get(id), c, () => false)[0]); });
  const base = setScore(cur, c);
  const L = T.map(id => {
    let g = -1; for (let k = 0; k < Math.max(1, Math.min(4, cur.length + (cur.length < 4 ? 1 : 0))); k++) { const t = cur.slice(); t[k] = id; g = Math.max(g, setScore(t, c) - base); } return [id, g]; });
  return L.filter(([, g]) => g > .015).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id]) => id);
}
// 가진 도구 전부: [id, 지닌 포켓몬|null]. 창고에 있는 것 먼저
const itAll = () => { const g = S.gym || {}, bag = Object.entries(g.itm || {}).filter(([id, n]) => n > 0 && HOLD[id]).map(([id]) => [id, null]), M = g.mon || {}, held = [];
  for (const k in M) { const id = M[k]?.it, P = id && HOLD[id] && boxOf(+k || k); if (P) held.push([id, P]); } return [...bag, ...held]; };
// 지닌 도구 카드: 회색 + 지닌 포켓몬 그림 + 돌려받기 (어느 화면에서든)   /* v28.47 경완 '지니고 있는 도구 포켓몬 스프라이트도 안 나오고, 도구 설명도 안 보임': 도구 설명 줄 it-hd 더함 */
const itRowAll = ([id, P]) => { if (!P) return itRow(id); const x = HOLD[id];
  return `<div class="sp-tm sp-it held"><img class="tm-ic it-ic" alt="" src="${itImg(id)}"><span class="tm-nm"><b>${esc(x[0])}</b></span><span class="tm-meta it-hd"><small>${esc(x[2])}</small></span><span class="tm-meta it-who"><span class="it-wth"><img alt="" data-th="${P.id}"></span><small>${esc(nmOf(P))}${jong(nmOf(P)) ? '이' : '가'} 지니고 있어요</small></span><button type="button" class="it-back" data-takeit="${P.id}">돌려받기</button></div>`; };
// 도구 상세 카드: btn = [글자, 누르면] (없으면 닫기만)
const bagN = n => `<i class="gy-own" aria-label="창고에 ${n | 0}개"><svg viewBox="0 0 16 16" width="15" height="15" shape-rendering="crispEdges" aria-hidden="true"><path fill="#20202c" d="M2 3h12v1H2zM1 4h1v3H1zM14 4h1v3h-1zM2 7h12v1H2zM2 8h1v6H2zM13 8h1v6h-1zM3 14h10v1H3zM6 9h4v1H6zM6 10h1v1H6zM9 10h1v1H9zM6 11h4v1H6z"/><path fill="#c8783c" d="M2 4h12v3H2zM3 8h10v6H3z"/><path fill="#e8a060" d="M2 4h12v1H2zM3 8h10v1H3z"/><path fill="#f0c040" d="M7 10h2v1H7z"/><path fill="#8a4a24" d="M3 13h10v1H3zM7 4h2v3H7z"/></svg><b>×${(n | 0).toLocaleString()}</b></i>`;   /* v17.03 경완 '체육관 상점도 이런식으로': 가진 개수는 슬롯 대신 구매 창 제목 줄 오른쪽에 가방 × N */
function itInfo(id, lab, act, foot = '', own) {
  const x = HOLD[id]; if (!x) return; const n = S.gym?.itm?.[id] || 0;
  gymPop(`<h4 class="mi-h${own != null ? ' has-own' : ''}"><img class="tm-ic it-ic" alt="" src="${itImg(id)}">${esc(x[0])}${own != null ? bagN(own) : ''}</h4>${foot}<p class="gy-msg mi-d">${esc(x[2])}</p><div class="gy-btns${lab ? '' : ' one'}">${lab ? `<button data-a="x">닫기</button><button class="main" data-a="t">${lab}</button>` : '<button class="main" data-a="x">닫기</button>'}</div>`,
    (a, close) => { close(); if (a === 't') act?.(); });
}
// 지니게 하기: 이미 지닌 도구는 창고로 돌아온다
function giveIt(P, id) {
  const g = S.gym, m = gm(P); g.itm = g.itm || {}; if (!(g.itm[id] > 0)) return;
  g.itm[id]--; if (!g.itm[id]) delete g.itm[id];
  const old = m.it; if (old) g.itm[old] = (g.itm[old] || 0) + 1; m.it = id; fmSync(P); GA.save(); se('DECIDE'); itRef();
  gymPop(`<p class="gy-msg" style="text-align:center">${esc(nmOf(P))}에게 ${esc(HOLD[id][0])}${jong(HOLD[id][0]) ? '을' : '를'} 지니게 했다!${old ? `<br><small>${esc(HOLD[old]?.[0] || '')}${jong(HOLD[old]?.[0] || '') ? '은' : '는'} 창고로 돌아갔어요.</small>` : ''}</p><div class="gy-btns one"><button class="main" data-a="x">확인</button></div>`, (b, c) => c());
}
function takeIt(P) { const g = S.gym, m = gm(P), id = m.it; if (!id) return; g.itm = g.itm || {}; g.itm[id] = (g.itm[id] || 0) + 1; delete m.it; fmSync(P); GA.save(); itRef(); }
function itRef() { try { if (tabEl?.isConnected && !tabEl.hidden && tabEl.querySelector('.lu-grid')) drawTab(); bxRefresh?.(); } catch (e) {} }   /* v24.80 경완 '샹델라한테 도구 지니게 했는데 바로 슬롯에 반영 안 되고 나갔다 들어오니까 생김': 뒤의 라인업 칸·박스도 바로 다시 그림 */
/* v25.02 경완 '추천 성격에 민트 뜨잖아 누르면 상점으로 넘어가지 않고 그냥 그 창에서 살건지 말건지 물어보고 사면 바로 성격 바뀌고 추천 성격 슬롯 없어지게', '추천 도구도 마찬가지 살건지 물어보고 사면 바로 지녀지게, 기존에 가지고 있던 도구는 창고로' */
/* 알림(먹었다·지니게 했다)을 띄운 뒤 카드를 다시 그리면 카드가 알림을 덮었음 → 알림을 맨 위로 다시 붙임 */
const msgTop = (act, ok) => { act(); const w = [...document.querySelectorAll('#gym .gy-pop')].pop(); ok?.(); if (w?.isConnected) w.parentNode.appendChild(w); };
const recPay = (n, nm) => { if (!evSpend(n)) { gymPop(`<p class="gy-msg" style="text-align:center">골드가 모자라요.<br><small>${n.toLocaleString()}G가 필요해요.</small></p><div class="gy-btns one"><button class="main" data-a="x">확인</button></div>`, (a, c) => c()); return false; }
  try { window.GymBGM?.se('DP_REGI'); } catch (e) {} try { window.Gym.k.glog?.('tr', `도구 <b>${esc(nm)}</b>${jong(nm) ? '을' : '를'} 샀다.`); } catch (e) {} return true; };
function recBuyIt(P, r, ok) { const x = HOLD[r]; if (!x) return; const old = gm(P).it, on = old && HOLD[old]?.[0];
  itInfo(r, `<i class="coin"></i>${x[1].toLocaleString()}G 사기`, () => { if (!recPay(x[1], x[0])) return; const g = S.gym; g.itm = g.itm || {}; g.itm[r] = (g.itm[r] | 0) + 1; msgTop(() => giveIt(P, r), ok); },
    `<p class="gy-msg it-own">사면 ${esc(nmOf(P))}에게 바로 지니게 해요${on ? `<br><small>지금 지닌 ${esc(on)}${jong(on) ? '은' : '는'} 창고로 가요</small>` : ''}</p>`); }
function recBuyMint(P, k, ok) { const nm = mintNm(k);
  mintInfo(k, `<i class="coin"></i>${MINT_P.toLocaleString()}G 사기`, () => { if (!recPay(MINT_P, nm)) return; const g = S.gym; g.mint = g.mint || {}; g.mint[k] = (g.mint[k] | 0) + 1; msgTop(() => mintUse(P, k), ok); },
    `<p class="gy-msg it-own">사면 ${esc(nmOf(P))}에게 바로 먹여요</p>`); }
// 민트 (경완 2026-10-30 '성격 바꾸는 본가 도구'): 먹으면 성격이 바뀐다. 지니는 도구와 달리 먹으면 없어지고 여러 개 살 수 있음. g.mint = {성격: 개수}
const MINT_P = 3000, MINT = ['lonely', 'adamant', 'naughty', 'brave', 'bold', 'impish', 'lax', 'relaxed', 'modest', 'mild', 'rash', 'quiet', 'calm', 'gentle', 'careful', 'sassy', 'timid', 'hasty', 'jolly', 'naive', 'serious'];
const ro = w => { const j = jong(w); return j && j !== 8 ? '으로' : '로'; };
const mintNm = k => `${natKo(k)}민트`, mintImg = k => `${IMG}item/mint_${k}.png`;
const mintD = k => { const n = D?.nt?.[k] || []; return `먹이면 성격이 ${natKo(k)}${ro(natKo(k))} 바뀐다. ${n[1] ? `${STAT_KO[n[1]]}${jong(STAT_KO[n[1]]) ? '이' : '가'} 잘 오르고 ${STAT_KO[n[2]]}${jong(STAT_KO[n[2]]) ? '이' : '가'} 잘 오르지 않게 된다.` : '능력이 고르게 오르게 된다.'}`; };
const mintAll = () => Object.entries(S.gym?.mint || {}).filter(([k, n]) => n > 0 && MINT.includes(k)).sort((a, b) => MINT.indexOf(a[0]) - MINT.indexOf(b[0]));
const mintRow = (k, n, P) => { const same = P && gm(P).nat === k; return `<button type="button" class="sp-tm sp-it sp-mint${same ? ' off' : ''}" data-mint="${k}" ${same ? 'disabled' : ''}><img class="tm-ic it-ic" alt="" src="${mintImg(k)}"><span class="tm-nm"><b>${esc(mintNm(k))}</b>${n ? `<i class="tm-own">×${n}</i>` : ''}</span><span class="tm-meta"><small>${same ? '지금 성격' : esc(D?.nt?.[k]?.[1] ? `${STAT_KO[D.nt[k][1]]}▲ ${STAT_KO[D.nt[k][2]]}▼` : '변화 없음')}</small></span></button>`; };
function mintInfo(k, lab, act, foot = '', own) {
  gymPop(`<h4 class="mi-h${own != null ? ' has-own' : ''}"><img class="tm-ic it-ic" alt="" src="${mintImg(k)}">${esc(mintNm(k))}${own != null ? bagN(own) : ''}</h4>${foot}<p class="gy-msg mi-d">${esc(mintD(k))}</p><div class="gy-btns${lab ? '' : ' one'}">${lab ? `<button data-a="x">닫기</button><button class="main" data-a="t">${lab}</button>` : '<button data-a="x">닫기</button>'}</div>`,
    (a, close) => { close(); if (a === 't') act?.(); });
}
// v17.57 경완 '성격 창에 추천 성격': 이 개체가 쓰는 공격 기술(물리·특수)과 종족값으로 — 쓰는 공격을 올리고 안 쓰는 공격을 내림.
// 빠른 편(스피드 종족값 80↑ 이고 공격 쪽이 강함)이면 스피드를, 공격이 약하고 막는 쪽이 강하면 방어·특방을 올린다
function recNat(P, m = gm(P)) {
  const bs = bsOf(P);
  const phys = bs[1] >= bs[3],   /* v20.64 경완: 성격 추천도 노력치 추천(evPlan)처럼 종족값만 — 배운 기술은 안 봄 (크레세리아 특공형인데 신중 추천되던 것) */ off = phys ? bs[1] : bs[3], dn = phys ? 'spa' : 'atk';
  let up = phys ? 'atk' : 'spa';
  if (bs[5] >= 80 && off >= 80 && bs[5] < 120) up = 'spe';
  else if (off < 75 && Math.max(bs[2], bs[4]) >= 85) up = bs[2] >= bs[4] ? 'def' : 'spd';
  return NATS().find(k => D.nt[k][1] === up && D.nt[k][2] === dn) || m.nat;
}
/* v28.40 경완 '상세카드에서 민트 … 창고에 있을 때는 창고아이콘 곱하기 수량으로 표시' → '아 민트만': 창고에 있으면 '창고에 ○○민트 · 누르면 먹여요' 글 대신 가격 자리에 창고 아이콘 × 수량 (bagN) */
function natRec(rn, m) {
  if (!rn || rn === m.nat) return '';   // v17.59 경완: 이미 추천 성격이면 추천 칸 안 띄움
  const g = S.gym || {}, own = g.mint?.[rn] > 0, nt = D.nt[rn] || ['', '', ''];
  if (!own && window.gymEvLu) return '';   // v19.61 경완: 이벤트 안 라인업 화면에선 체육관 상점으로 못 감
  const body = rn === m.nat ? '<small class="it-recw">지금 성격이 추천 성격이에요</small>'
    : `<button type="button" class="sp-tm sp-it sp-mint it-recgo" data-a="${own ? 'ngive' : 'nbuy'}"><img class="tm-ic it-ic" alt="" src="${mintImg(rn)}"><span class="tm-nm"><b>${esc(natKo(rn))}</b></span><span class="tm-meta"><small>${STAT_KO[nt[1]]}▲ ${STAT_KO[nt[2]]}▼</small></span>${own ? `<em class="it-recp it-recown">${bagN(g.mint[rn])}</em>` : `<em class="it-recp"><i class="coin"></i>${MINT_P.toLocaleString()}G</em>`}<i class="it-arr" aria-hidden="true">›</i></button>`;
  return `<div class="it-rec"><span class="it-recl">추천 성격</span><div class="it-recb">${body}</div></div>`;
}
/* 경완 2026-11-28 '민트 써서 성격 바뀔 때나, 특성 아이템 써서 바뀔 때 등 뭔가 바뀔 때는 효과음 추가': 본가 도구 쓸 때 회복음(KAIFUKU) + 반짝(KIRAKIRA2) — 민트·특성캡슐/패치·영양제·다이수프 */
const chgSe = () => { se('KAIFUKU'); setTimeout(() => se('KIRAKIRA2'), 320); GA.haptic?.(1); };
function mintUse(P, k) {
  const g = S.gym, m = gm(P); g.mint = g.mint || {}; if (!(g.mint[k] > 0) || m.nat === k) return;
  if (!--g.mint[k]) delete g.mint[k]; m.nat = k; GA.save(); chgSe();
  gymPop(`<p class="gy-msg" style="text-align:center">${esc(nmOf(P))}${jong(nmOf(P)) ? '은' : '는'} ${esc(mintNm(k))}${jong(mintNm(k)) ? '을' : '를'} 먹었다!<br>성격이 ${esc(natKo(k))}${ro(natKo(k))} 바뀌었다!</p><div class="gy-btns one"><button class="main" data-a="x">확인</button></div>`, (b, c) => c());
}
// 창고 민트 → 먹이기 → 포켓몬 박스에서 고르기
function mintPick(k, done) {
  boxWin(false, null, done, { title: () => `민트 먹이기 · ${esc(mintNm(k))}`, tip: `${TYPE_KO[S.gym.ty]} 타입 포켓몬만 보여요`, list: () => S.box.filter(tyOk), ok: P => gm(P).nat !== k, first: P => curLu().includes(P.id),
    tag: P => natKo(gm(P).nat), pick: (P, w) => { w.close(); mintUse(P, k); done?.(); } });
}
// 도구 사용 (경완 2026-10-29 '기술 가르치기 > 도구 사용'): 창고와 같은 화면, 탭은 기술머신·도구
let useT = 'it';   // v17.34 경완 '도구 탭이 제일 먼저': 처음 열면 도구 탭
function usePop(P, done) {
  const g = S.gym; g.tms = g.tms || {}; g.itm = g.itm || {};
  const el = document.createElement('section'); el.className = 'gy-setup gy-infos gy-storew tm-teach';
  const draw = () => { const m = gm(P), it = m.it;
    const TL = Object.entries(g.tms).filter(([, n]) => n > 0).map(([id, n]) => [mvOf(id), n, id]).filter(([x]) => x).map(r => [...r, tmCan(P, r[2])]).sort((a, b) => (b[3] - a[3]) || ((b[0][4] || 0) - (a[0][4] || 0)));
    const IL = itAll(), ML = mintAll(), VL = vitAll(), SL = soupAll(), AL = abAll();
    const T = [['it', '도구', IL.length + ML.reduce((a, r) => a + r[1], 0) + VL.reduce((a, r) => a + r[1], 0) + SL.reduce((a, r) => a + r[1], 0) + AL.reduce((a, r) => a + r[1], 0)], ['tm', '기술머신', TL.filter(r => !isTR(r[2])).length], ['tr', '기술레코드', TL.reduce((a, r) => a + (isTR(r[2]) ? r[1] : 0), 0)]];
    const TT = TL.filter(r => isTR(r[2]) === (useT === 'tr'));   /* v15.75 기술머신·기술레코드 탭 따로 · 경완 2026-11-28 '체육관 도구 사용 화면에서 다른 포켓몬이 쓰고 있는 도구들은 아래 순위로 정렬': 지닌 도구 줄(IL r[1])은 목록 맨 아래 */
    const body = useT !== 'it' ? (TT.length ? `<div class="sp-list">${TT.map(([x, n, id, ok]) => tmRow(x, n, id, !ok, ok ? '' : (egKn(m, id) ? '이미 앎' : '못 배움'))).join('')}</div>` : `<p class="sf-none">가진 ${useT === 'tr' ? '기술레코드가' : '기술머신이'} 없어요. 상점에서 살 수 있어요.</p>`)
      : (IL.length + ML.length + VL.length + SL.length + AL.length ? `<div class="sp-list">${IL.filter(r => !r[1]).map(itRowAll).join('')}${ML.map(([k, n]) => mintRow(k, n, P)).join('')}${AL.map(([k, n]) => abRow(k, n, P)).join('')}${VL.map(([i, n]) => vitRow(i, n, P)).join('')}${SL.map(([, n]) => soupRow(n, P)).join('')}${IL.filter(r => r[1]).map(itRowAll).join('')}</div>` : '<p class="sf-none">가진 도구가 없어요. 상점에서 살 수 있어요.</p>');
    el.innerHTML = `<div class="gy-sh"><button class="gy-back" type="button" data-a="x" aria-label="뒤로">◀</button><b class="if-t">도구 사용</b></div>
      <div class="gy-body"><p class="tt-who">${thumb(P)}<span><b>${esc(nmOf(P))}</b>${it && HOLD[it] ? `<small class="it-hold">지닌 도구 · ${esc(HOLD[it][0])}</small>` : '<small class="it-hold">지닌 도구 없음</small>'}</span><span class="it-hbtn"><button type="button" class="it-recbtn" data-recit><i aria-hidden="true">★</i>${useT === 'it' ? '추천 도구' : '추천 기술'}</button>${it ? '<button type="button" class="it-take" data-take>돌려받기</button>' : ''}</span></p>
      <div class="sp-tabs st-tabs" role="tablist">${T.map(([k, n, c]) => `<button type="button" role="tab" data-ut="${k}" aria-selected="${useT === k}">${n} <small>${c}</small></button>`).join('')}</div>${body}</div>`;
    fillTh(el); recMk(); };
  // v20.60 경완 '도구 사용 화면에도 추천 도구 버튼, 가진 도구 중 추천할 도구는 테두리 은은하게 + 추천 딱지': 가진 도구(창고) 중 이 포켓몬에게 가장 맞는 것 하나
  let recL = null; const recT = {}; const recMk = () => { if (useT !== 'it') { const k = useT; (recT[k] ? Promise.resolve(recT[k]) : loadSim().then(() => (recT[k] = recTms(P, k === 'tr')))).then(L => { if (!el.isConnected || useT !== k) return; const id = L.find(i => el.querySelector(`.sp-tm[data-tm="${i}"]:not(.off)`)), b = id && el.querySelector(`.sp-tm[data-tm="${id}"]`); if (b && !b.classList.contains('it-recm')) { b.classList.add('it-recm'); b.insertAdjacentHTML('beforeend', '<i class="mv-recl">추천</i>'); } }).catch(() => {}); return; }   /* v20.66 경완: 기술머신·기술레코드 탭에선 가진 것 중 추천 기술 하나에 테두리 + 추천 딱지 */ const mk = () => { const m = gm(P), own = new Set([...el.querySelectorAll('.sp-it[data-it]')].map(b => b.dataset.it)), r = recL.find(id => own.has(id) && id !== m.it), b = r && el.querySelector(`.sp-it[data-it="${r}"]`); if (b && !b.classList.contains('it-recm')) { b.classList.add('it-recm'); b.insertAdjacentHTML('beforeend', '<i class="mv-recl">추천</i>'); } };
    if (recL) return mk(); recIts(P).then(L => { recL = L || []; if (el.isConnected) mk(); }); };
  const recGo = () => recIt(P).then(r => { if (!el.isConnected) return; const m = gm(P);
    if (!r || r === m.it) return gymPop(`<h4>추천 도구</h4><p class="gy-msg" style="text-align:center">${r ? `지금 지닌 ${esc(HOLD[r][0])}${jong(HOLD[r][0]) ? '이' : '가'} 가장 잘 맞아요.` : '지금은 추천할 도구가 없어요.'}</p><div class="gy-btns one"><button class="main" data-a="x">확인</button></div>`, (a, c2) => c2());
    if ((g.itm[r] | 0) > 0 || itWho(r)) return itInfo(r, '지니게 하기', () => { giveIt(P, r); draw(); });
    recBuyIt(P, r, () => draw()); });
  // v20.66 경완 '기술머신·기술레코드 탭에선 추천 도구 버튼이 추천 기술로': 가진 것 중 가장 좋은 기술이면 바로 그 기술 창(가르치기), 없으면 상점에서 보기
  const recGoTm = () => { const k = useT, tr = k === 'tr', nm = tr ? '기술레코드' : '기술머신'; loadSim().then(() => { if (!el.isConnected) return; const L = recT[k] || (recT[k] = recTms(P, tr)), r = L.find(id => (g.tms[id] | 0) > 0 && tmCan(P, id));
    if (r) return mvInfo(r, () => teachTm(P, r, draw));
    const x = L[0] && mvOf(L[0]); if (!x) return gymPop(`<h4>추천 기술</h4><p class="gy-msg" style="text-align:center">지금 기술보다 좋은 ${nm}${tr ? '가' : '이'} 없어요.</p><div class="gy-btns one"><button class="main" data-a="x">확인</button></div>`, (a, c2) => c2());
    gymPop(`${tmHead(L[0], 0)}<p class="gy-msg it-own">${esc(nmOf(P))}에게 추천하는 ${nm}${tr ? '예요' : '이에요'}</p>${tmBody(x)}${tmKdBox(L[0])}<p class="gy-msg" style="text-align:center"><small>가진 ${nm}${tr ? '가' : '이'} 없어요. 상점에서 살 수 있어요.</small></p><div class="gy-btns"><button data-a="x">닫기</button><button class="main" data-a="buy">상점에서 보기</button></div>`, (a, c2) => { if (!a) return; c2(); if (a !== 'buy') return;
      el.remove(); window.gymShopTm = L[0]; window.Gym?.k?.openTab?.('shop', { back: 1, re: () => usePop(P, done) }); }); }).catch(() => {}); };
  document.querySelector('#gym .gy-main').appendChild(el); draw();   // 하단 메뉴는 그대로
  el.onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; sfx('tap');
    if (b.dataset.a === 'x') { el.remove(); return done?.(); }
    if (b.dataset.ut) { useT = b.dataset.ut; return draw(); }
    if (b.hasAttribute('data-take')) { takeIt(P); return draw(); }
    if (b.hasAttribute('data-recit')) return useT === 'it' ? recGo() : recGoTm();
    if (b.dataset.takeit) { const Q = boxOf(+b.dataset.takeit || b.dataset.takeit); if (Q) { takeIt(Q); se('DECIDE'); } return draw(); }
    if (b.dataset.tm) { const id = b.dataset.tm; return mvInfo(id, () => teachTm(P, id, draw)); }
    if (b.dataset.it) { const id = b.dataset.it; return itInfo(id, '지니게 하기', () => { giveIt(P, id); draw(); }); }
    if (b.dataset.mint) { const k = b.dataset.mint; return mintInfo(k, '먹이기', () => { mintUse(P, k); draw(); }); }
    if (b.dataset.vit != null) { const i = +b.dataset.vit; return vitInfo(i, '먹이기', () => { vitUse(P, i); draw(); }, S.gym.vit?.[EV_VIT[i][0]] | 0, P); }
    if (b.dataset.soup) return soupInfo('먹이기', () => soupUse(P, draw), S.gym.soup | 0, P);
    if (b.dataset.abit) { const k = b.dataset.abit; return abItInfo(k, '쓰기', () => abUse(k, P, draw), abN(k), P); } };
}
// 창고 도구 → 지니게 하기 → 포켓몬 박스에서 고르기
function itPick(id, done) {
  boxWin(false, null, done, { title: () => `도구 지니게 하기 · ${esc(HOLD[id][0])}`, tip: `${TYPE_KO[S.gym.ty]} 타입 포켓몬만 보여요`, list: () => S.box.filter(tyOk), ok: () => true, first: P => curLu().includes(P.id),
    tag: P => { const it = S.gym.mon?.[P.id]?.it; return it && HOLD[it] ? HOLD[it][0] : ''; },
    pick: (P, w) => { w.close(); giveIt(P, id); done?.(); } });
}
// 창고 기술머신 → 기술 가르치기 → 가르칠 포켓몬 고르기 (경완 2026-10-29): 포켓몬 박스와 같은 화면, 배울 수 있는 포켓몬 먼저
function teachPick(id, done) { boxWin(false, id, done); }
// 위력·명중·PP 는 칸을 나눠 줄마다 같은 열에 (경완 2026-10-29)
const mvSt = x => `<em class="mv-st"><i>위력 <b>${x[4] || '—'}</b></i><i>명중 <b>${x[5] && x[5] !== true ? x[5] : '—'}</b></i><i>PP <b>${x[6] || '—'}</b></i></em>`;
// 기술 줄 = 정보 카드 기술 줄과 같은 모양 (경완 2026-10-29 '기술 바꾸기 카드도 상세 카드랑 동일하게')
const mvRow = (x, a) => `<button type="button" class="mp-mv" data-a="${a}" style="--tc:${GA.TYPE_C?.[x[2]] || '#888'}">${tyTag(x[2], x[3])}<b>${esc(x[1])}</b>${mvSt(x)}</button>`;
// 기술 바꾸기: 잊을 기술(또는 빈 칸)을 고르고 → 배울 기술을 고른다. 잊은 기술은 '아는 기술'로 남아 다시 배울 수 있다
// 기술 순서 (경완 2026-10-29): 기술 줄을 꾹 눌러 위아래로 끌면 순서가 바뀐다
function movesPop(P, done, hi = -1, go = -1) {   /* go: v23.46 경완 '상세카드에서 기술 누르면 기술 바꾸기 → 바로 그 기술 바꾸는 화면': 그 칸 배울 기술 고르기로 바로, 뒤로·바꾼 뒤엔 카드(done)로 */   // hi: 방금 바꾼 칸 — 테두리가 한 번 빛나고, 창 안 다른 곳을 누르면 꺼진다 (경완 2026-10-31)
  const m = gm(P), C = mvCands(P, m).map(id => [id, mvOf(id)]).filter(([, x]) => x).sort((a, b) => (a[1][2] - b[1][2]) || ((b[1][4] || 0) - (a[1][4] || 0))).map(([id]) => id);   // 배울 기술은 타입순 (경완 2026-10-29)
  let drag = 0, ord = false;
  const back = h => go >= 0 ? done?.() : movesPop(P, done, h);
  if (go >= 0) return pickNew(go, m.mv[go]);
  // 안내 줄 오른쪽 '순서 바꾸기' (경완 2026-10-30): 누르면 길게 누르지 않고 바로 끌어서 순서를 바꾸고, '완료'로 끝
  const p = gymPop(`<h4>${esc(nmOf(P))}의 기술</h4><div class="mv-hd"><p class="gy-msg">바꿀 기술을 고르세요</p></div>
    <div class="mp-moves mp-line pick mv-ord">${m.mv.map((id, i) => mvOf(id) ? mvRow(mvOf(id), 's' + i).replace('class="mp-mv"', `class="mp-mv${(Array.isArray(hi) ? hi.includes(i) : i === hi) ? ' just' : ''}"`) : '').join('')}${m.mv.length < 4 ? `<button class="mp-mv empty" data-a="s${m.mv.length}"><b>빈 칸</b></button>` : ''}</div>
    <div class="mv-tools">${m.mv.length > 1 ? '<button type="button" class="mv-ordb" data-a="ord">순서 바꾸기</button>' : ''}<button type="button" class="mv-ordb mv-recb" data-a="rec">추천 기술</button></div>
    <div class="gy-btns one"><button class="main" data-a="x">닫기</button></div>`, (a, close, btn) => {
    if (a === 'rec') { if (ord) return; loadSim().then(() => { if (!p.isConnected) return; const nw = recMoves(P, m), was = m.mv.slice();   // v17.57 경완 '추천 기술': 배울 수 있는 기술 중 능력치·실전 배틀 기준으로 알아서
      if (nw.join() === was.join()) { p.querySelector('.mv-hd .gy-msg').textContent = '지금 기술이 추천 기술이에요'; return; }
      m.mv = nw; m.kn = [...new Set([...(m.kn || []), ...was.filter(id => !nw.includes(id))])].filter(id => !nw.includes(id)); GA.save(); learnFan?.();
      close(); movesPop(P, done, nw.map((id, i) => was[i] === id ? -1 : i).filter(i => i >= 0)); }); return; }
    if (a === 'ord') { ord = !ord; list.classList.toggle('on', ord); btn.textContent = ord ? '완료' : '순서 바꾸기'; btn.classList.toggle('on', ord); p.querySelector('.mv-hd .gy-msg').textContent = ord ? '기술을 끌어서 순서를 바꾸세요' : '바꿀 기술을 고르세요'; return; }
    if (drag || (ord && a !== 'x')) return;
    if (a === 'x') { close(); return done?.(); }
    const k = +a.slice(1), old = m.mv[k];
    // 지금 기술을 누르면 먼저 상세 카드, 거기서 '기술 바꾸기'를 눌러야 배울 기술 고르기로 (경완 2026-10-30). 빈 칸은 바로
    // 상세 카드는 기술 창을 닫지 않고 그 위에 뜬다 (뒤는 흐리게, 경완 2026-10-31)
    if (old) return mvInfo(old, () => { close(); pickNew(k, old); }, '기술 바꾸기', () => {});
    close(); pickNew(k, old);
  });
  function pickNew(k, old) {
    if (!C.length) { gymPop(`<h4>기술 바꾸기</h4><p class="gy-msg">지금 배울 수 있는 다른 기술이 없어요. 레벨을 올리거나 기술머신·훈련장에서 익혀 보세요.</p><div class="gy-btns"><button data-a="x">닫기</button><button class="main" data-a="tm">기술 가르치기</button></div>`, (b, c2) => { c2(); if (b === 'tm') return tmPop(P, () => back(), k); back(); }); return; }
    // 배울 기술을 누르면 바로 바뀌지 않고 상세 창 → '바꾸기' (경완 2026-10-29)
    const learn = () => recMark(oldCard(gymPop(`<span class="mv-tagl new">새로 배울 기술</span><div class="mp-moves mp-line pick mv-learn">${C.map(id => mvRow(mvOf(id), 'n' + id)).join('')}</div><div class="gy-btns"><button data-a="x">뒤로</button><button class="main" data-a="tm">기술 가르치기</button></div>`, (b, c2) => {
      if (b === 'o') return;   // 바뀔 기술 카드는 보기만 (v13.18 경완)
      if (b === 'x') { c2(); return back(); }
      if (b === 'tm') { c2(); return tmPop(P, () => back(Math.min(k, gm(P).mv.length - 1)), k); }   // 기술머신으로 이 칸에 가르치기 (경완 2026-10-29)
      const id = b.slice(1);
      mvInfo(id, () => { c2(); m.kn = (m.kn || []).filter(x => x !== id); if (old) { m.mv[k] = id; if (!m.kn.includes(old)) m.kn.push(old); } else m.mv.push(id); GA.save(); learnFan(); back(old ? k : m.mv.length - 1); }, old ? '바꾸기' : '배우기', () => {}); })));
    // v17.59 경완 '기술 하나 바꿀 때도 다른 기술과의 조합으로 추천 기술 테두리 은은하게': 나머지 기술과 묶었을 때 가장 좋은 배울 기술 (지금보다 나을 때만)
    function recMark(p) { loadSim().then(() => { if (!p.isConnected) return; const r = recSlot(P, k, C); const b = r && p.querySelector(`.mv-learn [data-a="n${r}"]`); if (b) { b.classList.add('mv-recm'); b.insertAdjacentHTML('beforeend', '<i class="mv-recl">추천</i>'); b.scrollIntoView({ block: 'nearest' }); } }); return p; }
    // v13.19 경완: 바뀔 기술 = 창 위 바깥에 따로 뜨는 카드
    function oldCard(p) { p.querySelector(':scope>.win').classList.add('mv-neww'); if (old && mvOf(old)) p.insertAdjacentHTML('afterbegin', `<div class="win mv-oldc"><span class="mv-oldl">바꿀 기술</span><div class="mp-moves mp-line mv-old">${mvRow(mvOf(old), 'o')}</div></div>`); return p; }
    learn();
  }
  const list = p.querySelector('.mv-ord'); let lp = null;
  if (Array.isArray(hi) ? hi.length : hi >= 0) p.addEventListener('pointerdown', () => p.querySelectorAll('.mp-mv.just').forEach(b => b.classList.remove('just')), { once: true });
  const end = () => { if (!lp) return; clearTimeout(lp.t); const on = lp.on; lp.b.classList.remove('drag'); lp = null; if (!on) return;
    const rows = [...list.querySelectorAll('.mp-mv:not(.empty)')], o2 = rows.map(b => +b.dataset.a.slice(1)), mv0 = m.mv.slice();
    m.mv = o2.map(i => mv0[i]); GA.save();
    if (ord) { rows.forEach((b, i) => { b.dataset.a = 's' + i; }); setTimeout(() => { drag = 0; }, 0); return; }   // 순서 바꾸기 중엔 창을 그대로 두고 번호만 새로
    setTimeout(() => { drag = 0; p.remove(); movesPop(P, done); }, 0); };
  list.addEventListener('contextmenu', e => e.preventDefault());
  list.addEventListener('pointerdown', e => { const b = e.target.closest('.mp-mv:not(.empty)'); if (!b || m.mv.length < 2) return;
    addEventListener('pointerup', end, { once: true }); addEventListener('pointercancel', end, { once: true });
    if (ord) { e.preventDefault(); lp = { b, y: e.clientY, on: true }; drag = 1; b.classList.add('drag'); sfx('tap'); return; }
    lp = { b, y: e.clientY, on: false, t: setTimeout(() => { if (!lp) return; lp.on = true; drag = 1; b.classList.add('drag'); sfx('tap'); vib(1); }, 380) }; });
  list.addEventListener('pointermove', e => { if (!lp) return;
    if (!lp.on) { if (Math.abs(e.clientY - lp.y) > 8) { clearTimeout(lp.t); lp = null; } return; }
    e.preventDefault(); const rows = [...list.querySelectorAll('.mp-mv:not(.empty)')];
    for (const r of rows) { if (r === lp.b) continue; const R = r.getBoundingClientRect(); if (e.clientY > R.top && e.clientY < R.bottom) { const i = rows.indexOf(r), j = rows.indexOf(lp.b); r.parentNode.insertBefore(lp.b, i > j ? r.nextSibling : r); break; } } });
}
// 연습 배틀: 라인업 평균 레벨 근처의 아무 트레이너
async function practice() {
  const ids = curLu(); if (!ids.length) return; const my = ids.map(boxOf).filter(Boolean);
  const avg = Math.round(my.reduce((s, P) => s + gm(P).lv, 0) / my.length);
  const T = pick(PRACTICE), n = clampN(Math.round(rnd(1, Math.min(3, my.length) + .4)), 1, 3);
  const team = Array.from({ length: n }, () => foeEntry(pick(T.sp), clampN(avg + Math.round(rnd(-3, 1)), 2, 100)));
  // 연습 배틀도 끝나면 상대가 한마디 (경완 2026-10-28)
  const say = { win: pick(['으윽, 연습이라도 지는 건 분하네요!', '덕분에 좋은 연습이 됐어요!', '역시 관장님 포켓몬은 강하네요.', '다음 연습 땐 꼭 이길게요!']), lose: pick(['연습이라도 이긴 건 이긴 거죠!', '오늘은 제가 한 수 위였네요!', '좋은 연습 상대가 되어 드렸나요?']) };
  const foe = { tr: T.tr, cls: TR_KO[T.tr] || '트레이너', nm: pick(T.f ? NAMES_F : NAMES_M), team, say };
  document.body.classList.add('gymBattle');
  // 연습 배틀은 보상·경험치 연출 없음 (v13.04 경완)
  try { await run({ my, foe, diff: 1, practice: true, bg: pick(['in1', 'in2', 'in3']) }); }
  catch (e) { console.error(e); GA.toast?.('배틀을 시작하지 못했어요'); }
  finally { document.body.classList.remove('gymBattle'); drawTab(); }
}

// ---------- 노력치 (v20.45 경완 2026-11-09~10, 시안 https://claude.ai/artifact/DdyuhYTmJgYGN6mMttb7dr) ----------
// m.ev = 능력치별 노력치 [HP 공격 방어 특공 특방 스피드], m.evp = 남은 노력치 (− 로 뺀 것). 합계(넣은 + 남은) 510, 한 능력치 252
// 배틀에서 쓰러뜨린 종의 노력치(gym/evy.json, PokeAPI) 합은 남은 노력치로(v23.13), 훈련장 토글도 고른 능력치에 바로. + 는 남은 노력치에서 1당 EV_PP 골드
// 동네 체육관(등급 1)이 돼서 훈련장이 열릴 때부터 쌓이고 상세카드에 노력치 박스가 생긴다
const EV_N = ['HP', '공격', '방어', '특공', '특방', '스피드'], EV_MAX = 510, EV_ONE = 252, EV_PP = 10, EV_VP = 300;
const EV_VIT = [['hpup', '맥스업'], ['protein', '타우린'], ['iron', '사포닌'], ['calcium', '리보플라빈'], ['zinc', '키토산'], ['carbos', '알칼로이드']];
const EV_VD = ['체력이 나는 영양 드링크', '근육을 키우는 영양 드링크', '몸을 단단하게 하는 영양 드링크', '머리가 맑아지는 영양 드링크', '마음이 단단해지는 영양 드링크', '몸이 가벼워지는 영양 드링크'];
const EV_PW = ['powerweight', 'powerbracer', 'powerbelt', 'powerlens', 'powerband', 'poweranklet'];
let EVY = null; const evyLoad = () => EVY ? Promise.resolve(EVY) : getJ('gym/evy.json').then(j => (EVY = j || {}));
const evOn = () => { try { return !!S.gym?.d && [S.gym, ...(S.gym.shelf || [])].some(g => Math.max(g.gmax | 0, window.Gym.k.gradeOf(g.rep || 0).i) >= 2); } catch (e) { return false; } };   // v20.99 경완: 노력치는 계정에서 처음 떠오르는 체육관이 됐을 때부터, 그 뒤엔 다른 타입 체육관을 새로 열어도 계속 (동네 체육관은 특별한 기술만)
const evArr = m => (m.ev = Array.isArray(m.ev) && m.ev.length === 6 ? m.ev : [0, 0, 0, 0, 0, 0]);
const evSumOf = m => evArr(m).reduce((a, b) => a + (b | 0), 0);
// 쌓기: 능력치 i 에 n 만큼 (252·510 넘는 몫은 버림). 넣은 양을 돌려줌
function evAdd(m, i, n) { const e = evArr(m), room = Math.max(0, Math.min(EV_ONE - (e[i] | 0), EV_MAX - evSumOf(m) - (m.evp | 0))), k = Math.max(0, Math.min(room, Math.floor(n))); e[i] = (e[i] | 0) + k; return k; }
// 배틀: 쓰러뜨린 종의 노력치를 싸운 포켓몬(학습장치로 받은 포켓몬 빼고)에게 (본가처럼 같이 나와 싸운 포켓몬은 다 받음)
function evBattle(P, sp) { if (!EVY) return;   /* v20.54 경완: 노력치는 처음부터 쌓이고, 보이는 건 동네 체육관부터 */ const y = EVY[sp] || EVY[SPECIES[sp]?.b] || ''; if (!y) return; const m = gm(P), n = [...y].reduce((a, c) => a + (+c || 0), 0), room = Math.max(0, EV_MAX - evSumOf(m) - (m.evp | 0)); m.evp = (m.evp | 0) + Math.min(n, room); }   /* v23.13 경완 '쓰러뜨리면 능력치에 바로 말고 남은 노력치로 포인트처럼': 종 노력치 합을 남은 노력치(m.evp)로 */
/* v24.90 경완 '쓰러트리는 포켓몬에 따라 실제로 노력치도 오르게' (수련탑): 본가처럼 쓰러뜨린 종의 노력치가 그 능력치에 바로 쌓임 (252·510 한도, 다음 층부터 능력치에 반영) */
function evTrain(P, sp) { if (!EVY) return; const y = EVY[sp] || EVY[SPECIES[sp]?.b] || ''; if (!y) return; const m = gm(P); for (let i = 0; i < 6; i++) if (+y[i]) evAdd(m, i, +y[i]); }
// v20.52 경완 '원래 있는 포켓몬도 레벨이랑 배틀에서 쓰러뜨린 포켓몬 반영해서': 포켓몬별 쓰러뜨린 기록은 없어서 어림한다.
// 처음 레벨부터 얻은 경험치 − 훈련장 경험치 = 배틀 경험치(학습장치 몫 어림해 ×0.8) → 같은 레벨 상대를 쓰러뜨린 것으로 한 마리씩 셈,
// 상대 종은 최근 배틀 기록(blog) 상대들(없으면 체육관 타입 포켓몬) → 그 종 노력치. 이미 쌓인 칸은 모자란 만큼만. 포켓몬마다 한 번 (m.evM)
function evMig() {
  if (!EVY || !D || !S.gym?.mon) return 0; let done = 0;
  const pool = []; for (const r of S.gym.blog || []) for (const f of r.fo || []) if (EVY[f[0]]) pool.push(f[0]);
  if (!pool.length) for (const k of Object.keys(EVY)) { const sp = +k; if (SPECIES[sp] && (!S.gym.ty || (SPECIES[sp].t || []).includes(S.gym.ty))) pool.push(sp); }
  if (!pool.length) return 0;
  const TL = S.gym.tlog || {};
  for (const P of S.box) { const m = S.gym.mon[P.id]; if (!m || m.evM) continue; m.evM = 1; done++;
    const g = growth(P.sp), L0 = BASE_LV[GA.rankOf(P)] || 5, tx = Object.values(TL[P.id] || {}).reduce((a, d) => a + (d?.x | 0), 0);
    let bud = Math.max(0, ((m.xp ?? xpAt(g, m.lv || 1)) - xpAt(g, L0) - tx) * .8), L = L0, xp = xpAt(g, L0); const est = [0, 0, 0, 0, 0, 0], r = seeded('evm' + P.id);
    for (let it = 0; it < 3000 && bud > 0; it++) { while (L < LV_MAX && xp >= xpAt(g, L + 1)) L++;
      const sp = pool[Math.floor(r() * pool.length)], k = xpFor({ sp, lv: L }, L); if (k > bud && r() > bud / k) break; bud -= k; xp += k;
      const y = EVY[sp] || ''; for (let i = 0; i < 6; i++) est[i] += +y[i] || 0; }
    const e = evArr(m); for (let i = 0; i < 6; i++) if (est[i] > (e[i] | 0)) evAdd(m, i, est[i] - (e[i] | 0)); }
  if (done) try { GA.save(); } catch (e) {}
  return done; }
const evSet = m => { const e = evArr(m); return { hp: e[0], atk: e[1], def: e[2], spa: e[3], spd: e[4], spe: e[5] }; };
// 상세카드 노력치 박스 (능력치 박스 밑)
function evBox(m) { if (!m.evM) evMig(); if (!evOn()) return ''; const e = evArr(m), u = evSumOf(m), pl = m.evp | 0;
  return `<button type="button" class="ev-box2" data-a="ev"><span class="eb2-t"><small>노력치</small><span class="n"><b>${u + pl}</b><span> / ${EV_MAX}</span></span><i class="eb-bar"><i class="p" style="width:${(pl / EV_MAX * 100).toFixed(1)}%"></i><i class="u" style="width:${(u / EV_MAX * 100).toFixed(1)}%"></i></i><em class="pool">${pl} 남음</em><span class="r">›</span></span>`
    + `<span class="eb2-s">${EV_N.map((n, i) => `<span class="${!e[i] ? 'z' : e[i] >= EV_ONE ? 'mx' : ''}"><small>${n}</small><b>${e[i] | 0}</b></span>`).join('')}</span></button>`; }
// ? 힌트: 종족값으로 주로 찍는 배분 (공격·특공 중 높은 쪽, 스피드 80 이상이면 빠른 공격형, 아니면 튼튼한 공격형)
function evPlan(sp) { const BS = SPECIES[sp]?.bs || [60, 60, 60, 60, 60, 60], a = BS[1] >= BS[3] ? 1 : 3, fast = BS[5] >= 80, d = BS[2] >= BS[4] ? 2 : 4;
  return fast ? { k: [a, 5, 0], v: [252, 252, 6], nm: a === 1 ? '빠른 물리 공격형' : '빠른 특수 공격형', why: `${EV_N[a]}(${BS[a]})${a === 1 ? '이' : '이'} 높고 스피드(${BS[5]})도 빨라서, 먼저 때려서 쓰러뜨리는 배분을 가장 많이 써요.`, alt: { k: [0, a, d], v: [252, 252, 6], nm: '튼튼하게' } }
    : { k: [0, a, d], v: [252, 252, 6], nm: a === 1 ? '튼튼한 물리 공격형' : '튼튼한 특수 공격형', why: `스피드(${BS[5]})가 느린 편이라, HP를 채워 오래 버티며 ${EV_N[a]}${a === 1 ? '으로' : '으로'} 때리는 배분을 많이 써요.`, alt: { k: [a, 5, 0], v: [252, 252, 6], nm: '빠르게' } }; }
// v20.50 경완: 도전자 노력치 = 체육관 등급별 (처음 등급 0 ~ 전설 등급 주력 두 능력치 252씩), 배분은 추천과 같은 틀 (30%는 다른 배분)
const EV_FOE = [0, 84, 168, 252, 336, 420, 510];
function foeEvs(sp, gi) { const T = EV_FOE[Math.max(0, Math.min(EV_FOE.length - 1, gi | 0))], o = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }; if (!T) return o;
  const pl = evPlan(sp), x = Math.random() < .3 ? pl.alt : pl, K = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
  x.k.forEach((k, j) => { o[K[k]] = Math.floor(x.v[j] * T / EV_MAX); }); return o; }
const evSpend = n => { if (S.gold < n) return false; S.gold -= n; try { GA.renderGold(); } catch (e) {} try { window.Gym.k.renderGoldG(); } catch (e) {} try { window.pkGold?.('gym', n); } catch (e) {} return true; };
// 노력치 설정 창 (시안 설정 시연 v34 그대로): − 공짜 → 남은 노력치, + 1당 10G, 영양제 +10 (영양제 몫은 영양제 − 로만), 정산표, 되돌리기 · ○G 내고 저장
function evPop(P, done) {
  const m = gm(P), sp = P.sp, IV = P.iv || [0, 0, 0, 0, 0, 0], LV = m.lv || 1, N = EV_N, PP = EV_PP, VP = EV_VP, VIT = EV_VIT.map(([k]) => itImg(k)), VN = EV_VIT.map(x => x[1]);
  const statC = {}; const stat = (i, e) => { const k = i * 1000 + e; if (statC[k] != null) return statC[k]; const a = [0, 0, 0, 0, 0, 0]; a[i] = e; return (statC[k] = statsOf(sp, LV, IV, m.nat, a)[i]); };
  const bagOf = () => S.gym.vit || (S.gym.vit = {});
  let SAVED = { ev: evArr(m).slice(), pool: m.evp | 0, bag: EV_VIT.map(([k]) => bagOf()[k] | 0) }, S1;
  const p = gymPop(`<button class="mp-x ev-x" data-a="x" aria-label="닫기">✕</button><div class="ev-hd">${thumb(P)}<div><h4>${esc(nmOf(P))} 노력치<button type="button" class="ev-q" data-q aria-label="노력치 찍는 법"><svg viewBox="0 0 5 7" width="8" height="11" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M1 0h3v1h-3zM0 1h1v1h-1zM4 1h1v2h-1zM3 3h1v1h-1zM2 4h1v1h-1zM2 6h1v1h-1z"/></svg></button></h4><p class="ev-lv">Lv.${LV} · ${natKo(m.nat)} 성격</p></div></div>
  <div class="ev-pool"><button type="button" class="ev-rec" data-rec>추천</button><div class="ep-l"><small>남은 노력치</small><b class="evp-n">0</b></div><div class="ep-r"><small>합계</small><span><b class="evu-n">0</b> / ${EV_MAX}</span></div><i class="ep-g"><i class="gPool"></i><i class="gNew"></i><i class="gVit"></i></i></div>
  <div class="ev-cols"><span></span><small class="l">노력치</small><small>능력치</small><small>빼기</small><small>넣기</small><small>영양제</small></div>
  <div class="ev-list"></div>
  <div class="ev-key"><span><b class="k p">+</b>넣기 <em>1당 <i class="coin"></i>${PP}G</em></span><span><b class="k m">−</b>빼기 <em>공짜</em></span><span><img class="k" alt="" src="${VIT[1]}">영양제 <em>1당 노력치 +10</em></span><span><b class="k h">꾹</b>누르면 <em>계속</em></span></div>
  <div class="ev-bill"><p class="eb-h"><span>정산표</span><span class="eb-gold">보유 <i class="coin"></i><b class="evg-n">0</b>G</span></p><div class="eb-rows"></div><div class="eb-tot"><span>합계</span><b><i class="coin"></i><span class="evc-n">0</span>G</b></div></div>
  <div class="gy-btns"><button data-a="cancel" class="ev-cancel">되돌리기</button><button class="main ev-save" data-a="save">저장</button></div>
  <p class="ev-toast" hidden></p>`, (a, close) => {
    if (a === 'x') { close(); done?.(); return; }
    if (a === 'cancel') { start(); toast('바꾼 걸 되돌렸어요'); return; }
    if (a === 'save') { const c = cost(); if (c > S.gold || !dirty()) return; if (c && !evSpend(c)) return;
      if (c) try { window.GymBGM?.se('DP_REGI'); } catch (e) {}
      const e = evArr(m); for (let i = 0; i < 6; i++) e[i] = S1.ev[i]; m.evp = S1.pool; const B0 = bagOf(); EV_VIT.forEach(([k], i) => { const n = (B0[k] | 0) - S1.vUse[i]; if (n > 0) B0[k] = n; else delete B0[k]; });
      GA.save(); SAVED = { ev: S1.ev.slice(), pool: S1.pool, bag: EV_VIT.map(([k]) => B0[k] | 0) }; start(); toast(c ? `${c.toLocaleString()}G를 내고 저장했어요` : '저장했어요');
      setTimeout(() => { if (p.isConnected) { p.remove(); done?.(); } }, 700); }
  });
  p.classList.add('ev-pop'); window.Gym?.k?.tutEv?.('D');   // v20.55 설정 창이 처음 열리면 강박사가 설정 창 설명
  const W = p.querySelector('.win'), $ = s => W.querySelector(s), list = $('.ev-list');
  p.onclick = (h => e => { if (e.target === p) { p.remove(); done?.(); return; } h(e); })(p.onclick);
  const sum = a => a.reduce((x, y) => x + y, 0);
  const putAmt = i => Math.max(0, S1.ev[i] - SAVED.ev[i] - S1.vAdd[i]);
  const cost = () => S1.ev.reduce((a, _, i) => a + putAmt(i), 0) * PP + S1.vBuy.reduce((a, n) => a + n * VP, 0);
  const dirty = () => JSON.stringify([S1.ev, S1.pool]) !== JSON.stringify([SAVED.ev, SAVED.pool]);
  list.innerHTML = N.map((n, i) => `<div class="ev-r" data-i="${i}"><span class="ev-n">${n}</span><span class="ev-g"><i class="o"></i><i class="n"></i><i class="evv"></i><b></b></span><small class="ev-d"></small><button type="button" class="ev-b ev-m" data-m="${i}" aria-label="${n} 빼기">−</button><button type="button" class="ev-b ev-pl" data-p="${i}" aria-label="${n} 넣기">+</button><span class="ev-vw"><button type="button" class="ev-b ev-vb" data-v="${i}" aria-label="${n} 영양제 먹이기"><img alt="" src="${VIT[i]}"><small></small></button><button type="button" class="ev-b ev-vx" data-x="${i}" aria-label="${n} 영양제 빼기" hidden>−<em></em></button></span></div>`).join('');
  const rows = [...list.children];
  function drawBill(c) { const L = [];
    N.forEach((n, i) => { const a = putAmt(i); if (a) L.push(`<div class="eb-r"><span>${n} 노력치 <em>+${a}</em></span><small>${a} × ${PP}G</small><b>${(a * PP).toLocaleString()}G</b></div>`); });
    N.forEach((n, i) => { const b = S1.vBuy[i], u = S1.vUse[i];
      if (b) L.push(`<div class="eb-r v"><span><img alt="" src="${VIT[i]}">${VN[i]} <strong>×${b}</strong> <em>${n}</em></span><small>개당 ${VP}G</small><b>${(b * VP).toLocaleString()}G</b></div>`);
      if (u) L.push(`<div class="eb-r v bag"><span><img alt="" src="${VIT[i]}">${VN[i]} <strong>×${u}</strong> <em>${n}</em></span><small>가방에서</small><b>0G</b></div>`); });
    const br = $('.eb-rows'); br.innerHTML = L.length ? L.join('') : '<p class="eb-0">넣은 노력치 없음</p>'; br.onscroll = () => br.classList.toggle('more', br.scrollTop + br.clientHeight < br.scrollHeight - 2); br.onscroll(); }
  function draw() {
    const u = sum(S1.ev), c = cost();
    $('.evp-n').textContent = S1.pool; $('.evu-n').textContent = u + S1.pool; $('.evg-n').textContent = S.gold.toLocaleString(); drawBill(c);
    const base = S1.ev.map((v, i) => Math.min(v, SAVED.ev[i])), nw = S1.ev.map((v, i) => v - base[i]);
    const va = sum(S1.vAdd); $('.gNew').style.width = ((u - va) / EV_MAX * 100) + '%'; $('.gVit').style.width = (va / EV_MAX * 100) + '%'; $('.gPool').style.width = (S1.pool / EV_MAX * 100) + '%';
    $('.ev-pool').classList.toggle('zero', !S1.pool); $('[data-rec]').disabled = !S1.pool && !sum(S1.ev);
    rows.forEach((r, i) => { const v = S1.ev[i];
      r.querySelector('.o').style.width = (base[i] / EV_ONE * 100) + '%'; const vt = Math.min(S1.vAdd[i], nw[i]), pl = nw[i] - vt; r.querySelector('.n').style.width = (pl / EV_ONE * 100) + '%'; r.querySelector('.n').style.left = (base[i] / EV_ONE * 100) + '%'; r.querySelector('.evv').style.width = (vt / EV_ONE * 100) + '%'; r.querySelector('.evv').style.left = ((base[i] + pl) / EV_ONE * 100) + '%';
      { const d0 = v - SAVED.ev[i]; r.querySelector('.ev-g b').innerHTML = d0 ? `${v}<em class="${d0 > 0 ? 'p' : 'm'}">(${d0 > 0 ? '+' : '−'}${Math.abs(d0)})</em>` : v; }
      const g0 = stat(i, SAVED.ev[i]) - stat(i, 0), g1 = stat(i, v) - stat(i, 0), sd = r.querySelector('.ev-d');
      let nx = v + 1; while (nx <= EV_ONE && stat(i, nx) === stat(i, v)) nx++; const step = nx > EV_ONE ? 0 : nx - v;
      let pv = v; while (pv > 0 && stat(i, pv - 1) === stat(i, v)) pv--; const span = step ? nx - pv : 1;
      sd.innerHTML = `<span class="dv"><b class="now${g0 ? '' : ' z'}">${g0}</b>${g1 === g0 ? '<i></i><b></b>' : `<i>→</i><b class="${g1 > g0 ? 'up' : 'dn'}">${g1}</b>`}</span>` + `<span class="nx">${step ? `<i class="pb"><i style="width:${(v - pv) / span * 100}%"></i></i>` : '최대'}</span>`;
      r.classList.toggle('full', v >= EV_ONE); r.classList.toggle('chg', v !== SAVED.ev[i]);
      r.querySelector('.ev-m').disabled = v - S1.vAdd[i] <= 0; r.querySelector('.ev-pl').disabled = !S1.pool || v >= EV_ONE;
      const room = v < EV_ONE && u + S1.pool < EV_MAX, vb = r.querySelector('.ev-vb'), have = S1.bag[i] - S1.vUse[i];
      vb.disabled = !room; vb.querySelector('small').innerHTML = have > 0 ? `×${have}` : `${VP}`; vb.classList.toggle('have', have > 0); const vn = S1.vBuy[i] + S1.vUse[i], vx = r.querySelector('.ev-vx'); vx.hidden = !vn; vx.querySelector('em').textContent = vn; });
    $('.evc-n').textContent = c.toLocaleString(); $('.ev-bill').classList.toggle('on', c > 0); $('.ev-bill').classList.toggle('short', c > S.gold);
    $('.ev-save').innerHTML = c ? `<i class="coin"></i>${c.toLocaleString()}G 내고 저장` : '저장'; $('.ev-save').disabled = !dirty() || c > S.gold; $('.ev-cancel').disabled = !dirty();
  }
  const put = i => { if (!S1.pool || S1.ev[i] >= EV_ONE) return false; S1.pool--; S1.ev[i]++; draw(); return true; };
  const take = i => { if (S1.ev[i] - S1.vAdd[i] <= 0) return false; S1.ev[i]--; S1.pool++; draw(); return true; };
  const vit = i => { const u = sum(S1.ev); if (S1.ev[i] >= EV_ONE || u + S1.pool >= EV_MAX) return false; const k = Math.min(10, EV_ONE - S1.ev[i], EV_MAX - u - S1.pool);
    const fromBag = S1.bag[i] - S1.vUse[i] > 0; S1.vK[i].push({ k, bag: fromBag }); if (fromBag) S1.vUse[i]++; else S1.vBuy[i]++; S1.ev[i] += k; S1.vAdd[i] += k; draw(); return true; };
  const unvit = i => { const t = S1.vK[i].pop(); if (!t) return false; S1.ev[i] -= t.k; S1.vAdd[i] -= t.k; if (t.bag) S1.vUse[i]--; else S1.vBuy[i]--; draw(); return true; };
  // 영양제 첫 누름 = 상점 카드 모양 설명, 이번에 하나라도 먹였으면 바로 먹임
  const vcOpen = i => { const have = S1.bag[i] - S1.vUse[i];
    gymPop(`<h4 class="mi-h has-own"><img class="tm-ic it-ic" alt="" src="${VIT[i]}">${VN[i]}${bagN(have)}</h4><p class="gy-msg mi-d">${EV_VD[i]}. 먹이면 ${N[i]} 노력치가 10 올라간다.</p><div class="gy-btns"><button data-a="x">닫기</button><button class="main" data-a="y">${have > 0 ? '먹이기' : `<i class="coin"></i>${VP}G 먹이기`}</button></div>`, (a, c2) => { c2(); if (a === 'y') vit(i); }); };
  // ? 힌트 카드
  const qOpen = () => { const P0 = evPlan(sp), chips = Q => Q.k.map((k, j) => `<span class="q-c"><small>${N[k]}</small><b>${Q.v[j]}</b></span>`).join('');
    const q = gymPop(`<h4 class="mi-h">${esc(SPECIES[sp]?.n || nmOf(P))}${jong(SPECIES[sp]?.n || '') ? '은' : '는'} 이렇게 많이 찍어요</h4><div class="q-main"><p class="q-nm">${P0.nm}</p><div class="q-cs">${chips(P0)}</div></div><p class="gy-msg mi-d">${P0.why}</p>
      <div class="q-alt"><small>이렇게도 찍어요 · ${P0.alt.nm}</small><span>${P0.alt.k.map((k, j) => `${N[k]} ${P0.alt.v[j]}`).join(' · ')}</span></div><div class="gy-btns"><button data-a="x">닫기</button><button class="main" data-a="y">이대로 추천 찍기</button></div>`, (a, c2) => { c2(); if (a === 'y') rec(); }); q.classList.add('ev-qpop'); };
  // 추천: 남은 노력치를 힌트 배분 순서대로, 능력치가 안 오르는 자투리는 추천 배분의 다른 칸으로
  // v20.59 경완 '추천은 이미 들어간 노력치를 빼고 배분하는 것까지': 추천 배분 밖 칸·목표보다 많은 칸은 먼저 빼서(공짜) 남은 노력치로 모은 뒤 찍는다 (영양제로 이번에 넣은 몫은 그대로)
  function rec() { const P0 = evPlan(sp), before = S1.ev.slice(), tgt = [0, 0, 0, 0, 0, 0]; P0.k.forEach((k, j) => { tgt[k] = P0.v[j]; });
    for (let i = 0; i < 6; i++) { const n = Math.max(0, Math.min(S1.ev[i] - S1.vAdd[i], S1.ev[i] - tgt[i])); if (n) { S1.ev[i] -= n; S1.pool += n; } }
    if (!S1.pool) { draw(); return toast('이미 추천대로 찍혀 있어요'); }
    const add = [0, 0, 0, 0, 0, 0]; let left = S1.pool; const room = i => EV_ONE - S1.ev[i] - add[i];
    P0.k.forEach((k, j) => { const n = Math.max(0, Math.min(left, P0.v[j] - S1.ev[k] - add[k], room(k))); add[k] += n; left -= n; });
    for (const k of [...P0.k, 0, 1, 2, 3, 4, 5]) { if (!left) break; const n = Math.min(left, room(k)); add[k] += n; left -= n; }
    for (let i = 0; i < 6; i++) { if (!add[i]) continue; const v = S1.ev[i] + add[i]; let pv = v; while (pv > S1.ev[i] && stat(i, pv - 1) === stat(i, v)) pv--; const waste = v - pv; if (!waste || v >= EV_ONE) continue;
      for (const j of P0.k) { if (j === i) continue; const w = S1.ev[j] + add[j]; let nx = w + 1; while (nx <= EV_ONE && stat(j, nx) === stat(j, w)) nx++; if (nx <= EV_ONE && nx - w <= waste) { add[i] -= waste; add[j] += waste; break; } } }
    add.forEach((n, i) => { S1.ev[i] += n; S1.pool -= n; }); sfx('tap'); draw(); const dd = S1.ev.map((v, i) => v - before[i]); toast(dd.some(Boolean) ? '추천대로 찍었어요' : '이미 추천대로 찍혀 있어요'); }
  W.querySelector('[data-q]').onclick = e => { e.stopPropagation(); sfx('tap'); qOpen(); };
  W.querySelector('[data-rec]').onclick = e => { e.stopPropagation(); rec(); };
  let hold = null; const stop = () => { clearTimeout(hold?.t); clearInterval(hold?.iv); hold = null; };
  list.addEventListener('pointerdown', e => { const b = e.target.closest('.ev-b'); if (!b || b.disabled) return; e.preventDefault(); sfx('tap');
    if (b.dataset.v != null && !S1.vK[+b.dataset.v].length) { vcOpen(+b.dataset.v); return; }
    const go = () => b.dataset.p != null ? put(+b.dataset.p) : b.dataset.m != null ? take(+b.dataset.m) : b.dataset.x != null ? unvit(+b.dataset.x) : vit(+b.dataset.v); go();
    hold = { t: setTimeout(() => { vib(); hold.n = 0; hold.iv = setInterval(() => { if (!go()) return stop(); if (++hold.n % 5 === 0) vib(); }, 70); }, 380) }; });   // 꾹 누르면 계속 + 진동 (경완 규칙)
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => list.addEventListener(t, stop));
  const toast = t => { const el = $('.ev-toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 1600); };
  const start = () => { S1 = { ev: SAVED.ev.slice(), pool: SAVED.pool, bag: SAVED.bag.slice(), vAdd: [0, 0, 0, 0, 0, 0], vBuy: [0, 0, 0, 0, 0, 0], vUse: [0, 0, 0, 0, 0, 0], vK: [[], [], [], [], [], []] }; draw(); };
  start(); fillTh(p); return p;
}

// v20.80 경완 '영양제는 상세카드뿐 아니라 창고·도구 사용에서도 포켓몬 골라서 바로 먹이기': 한 개 = 그 능력치 노력치 +10 (252·510 한도, 남은 노력치 몫 포함)
const vitAll = () => evOn() ? EV_VIT.map(([k], i) => [i, S.gym?.vit?.[k] | 0]).filter(([, n]) => n > 0) : [];
const vitRoom = (P, i) => { const m = gm(P), e = evArr(m); return Math.max(0, Math.min(EV_ONE - (e[i] | 0), EV_MAX - evSumOf(m) - (m.evp | 0))); };
const vitRow = (i, n, P) => { const r = P ? vitRoom(P, i) : 10, full = !r, v = P ? evArr(gm(P))[i] | 0 : 0;
  return `<button type="button" class="sp-tm sp-it sp-vit${full ? ' off' : ''}" data-vit="${i}" ${full ? 'disabled' : ''}><img class="tm-ic it-ic" alt="" src="${itImg(EV_VIT[i][0])}"><span class="tm-nm"><b>${EV_VIT[i][1]}</b>${n ? `<i class="tm-own">×${n}</i>` : ''}</span><span class="tm-meta"><small>${full ? `<b class="ev-stc">${EV_N[i]}</b> 노력치 가득 찼어요` : P ? `<b class="ev-stc">${EV_N[i]}</b> 노력치 ${v} → ${v + Math.min(10, r)}` : `<b class="ev-stc">${EV_N[i]}</b> 노력치 +10`}</small></span></button>`; };
function vitInfo(i, lab, act, own, P) { const r = P ? vitRoom(P, i) : 10;
  gymPop(`<h4 class="mi-h has-own"><img class="tm-ic it-ic" alt="" src="${itImg(EV_VIT[i][0])}">${EV_VIT[i][1]}${bagN(own | 0)}</h4><p class="gy-msg mi-d">${EV_VD[i]}. 먹이면 ${EV_N[i]} 노력치가 10 올라간다.</p>${P && !r ? `<p class="gy-msg" style="text-align:center"><small>${esc(nmOf(P))}의 노력치가 더 들어갈 자리가 없어요.</small></p>` : ''}<div class="gy-btns${r ? '' : ' one'}"><button data-a="x">닫기</button>${r ? `<button class="main" data-a="t">${lab}</button>` : ''}</div>`,
    (a, close) => { close(); if (a === 't') act?.(); }); }
function vitUse(P, i) { const g = S.gym, k = EV_VIT[i][0]; if (!(g.vit?.[k] > 0)) return; const n = evAdd(gm(P), i, 10); if (!n) return;
  if (!--g.vit[k]) delete g.vit[k]; GA.save(); chgSe();
  gymPop(`<p class="gy-msg" style="text-align:center">${esc(nmOf(P))}${jong(nmOf(P)) ? '은' : '는'} ${EV_VIT[i][1]}${jong(EV_VIT[i][1]) ? '을' : '를'} 먹었다!<br>${EV_N[i]} 노력치가 ${n} 올랐다!</p><div class="gy-btns one"><button class="main" data-a="x">확인</button></div>`, (b, c) => c()); }
/* v25.80 경완 '다이수프는 상점에서 파는 방향으로 해서 명문체육관 튜토리얼': 다이수프 = 먹이면 거다이맥스 인자(gm(P).gmax)가 붙고, 이미 있으면 빠짐 (본가처럼). 거다이맥스 모습이 있는 34종만. 창고 S.gym.soup, 상점(다이맥스밴드 받은 관장만, dmOn) SOUP_P */
const SOUP_P = 5000, SOUP_IMG = 'gym/img/dbk/it/MAXSOUP.png?v=2';
const dmOn = () => !!(S.gym?.dBand || (S.gym?.shelf || []).some(x => x?.dBand) || window.gymDmOn);
const gmaxOk = P => !!P && !!GMJ[(D?.sp?.[P.sp]?.id || '') + 'gmax'];
const soupAll = () => (S.gym?.soup | 0) > 0 ? [[0, S.gym.soup | 0]] : [];
const soupRow = (n, P) => { const ok = !P || gmaxOk(P), has = P && !!gm(P).gmax;
  return `<button type="button" class="sp-tm sp-it sp-soup${ok ? '' : ' off'}" data-soup="1" ${ok ? '' : 'disabled'}><img class="tm-ic it-ic" alt="" src="${SOUP_IMG}"><span class="tm-nm"><b>다이수프</b>${n ? `<i class="tm-own">×${n}</i>` : ''}</span><span class="tm-meta"><small>${!P ? '거다이맥스 모습이 있는 포켓몬에게 먹여요' : !ok ? '거다이맥스 모습이 없는 포켓몬이에요' : has ? '먹이면 거다이맥스 인자가 빠져요' : '먹이면 거다이맥스할 수 있게 돼요'}</small></span></button>`; };
const SOUP_D = '다이버섯으로 끓인 진한 수프. 거다이맥스 모습이 있는 포켓몬이 먹으면 거다이맥스할 수 있게 되고, 이미 할 수 있는 포켓몬이 먹으면 못 하게 된다.';
function soupInfo(lab, act, own, P) { const ok = !P || gmaxOk(P);
  gymPop(`<h4 class="mi-h has-own"><img class="tm-ic it-ic" alt="" src="${SOUP_IMG}">다이수프${bagN(own | 0)}</h4><p class="gy-msg mi-d">${SOUP_D}</p>${P && !ok ? `<p class="gy-msg" style="text-align:center"><small>${esc(nmOf(P))}에게는 거다이맥스 모습이 없어요.</small></p>` : ''}<div class="gy-btns${act && ok ? '' : ' one'}"><button data-a="x">닫기</button>${act && ok ? `<button class="main" data-a="t">${lab}</button>` : ''}</div>`,
    (a, close) => { close(); if (a === 't') act?.(); }); }
function soupUse(P, done) { const g = S.gym; if (!((g.soup | 0) > 0) || !gmaxOk(P)) return; const m = gm(P), on = !m.gmax;
  if (on) m.gmax = 1; else delete m.gmax; if (!--g.soup) delete g.soup; GA.save(); chgSe();
  gymPop(`<p class="gy-msg" style="text-align:center">${esc(nmOf(P))}${jong(nmOf(P)) ? '은' : '는'} 다이수프를 먹었다!<br>${on ? '<b>거다이맥스</b>할 수 있게 되었다!' : '거다이맥스 인자가 빠졌다.'}</p><div class="gy-btns one"><button class="main" data-a="x">확인</button></div>`, (b, c) => { c(); done?.(); }); }
function soupPick(done) {
  boxWin(false, null, done, { title: () => '다이수프 먹이기', tip: '거다이맥스 모습이 있는 포켓몬만 보여요', list: () => S.box.filter(P => tyOk(P) && gmaxOk(P)), ok: () => true, first: P => curLu().includes(P.id),
    tag: P => gm(P).gmax ? '거다이맥스' : '', pick: (P, w) => { w.close(); soupUse(P, done); } });
}
/* 특성캡슐·특성패치 (경완 2026-11-28 '우리 게임에 적용한다면 어떻게 줘야할까?' → A안 '캡슐은 상점, 패치는 보상'):
   특성캡슐 = 보통 특성 둘 사이 바꾸기 (체육관 상점 ABC_P, 창고 S.gym.abc), 특성패치 = 보통 특성 ↔ 숨겨진 특성 (상점에 없음 — 수련탑 100·150층 큰 선물·200층·특훈 꾸러미 에픽·트레이너 등급 보상, 창고 S.gym.abp).
   등급 보상은 체육관을 세우기 전에도 오니 S.abpQ 에 먼저 쌓였다가 같이 셈 (abN). 먹으면 없어지고, 바꾼 자리는 m.abI 로 남아 진화해도 그 자리 특성 */
const ABC_P = 3000, AB_IT = { abc: ['특성캡슐', `${IMG}item/abilitycapsule.png`], abp: ['특성패치', `${IMG}item/abilitypatch.png`] };
const AB_D3 = { abc: '포켓몬의 특성을 바꾸는 신기한 캡슐. 보통 특성이 두 개인 포켓몬이 먹으면 다른 보통 특성으로 바뀐다.', abp: '포켓몬의 특성을 바꾸는 신기한 패치. 먹으면 보통 특성이 숨겨진 특성으로, 숨겨진 특성은 보통 특성으로 바뀐다.' };
const abN = k => (S.gym?.[k] | 0) + (k === 'abp' ? S.abpQ | 0 : 0);
const abAll = () => ['abc', 'abp'].filter(k => abN(k) > 0).map(k => [k, abN(k)]);
const abTo = (k, P) => { if (!P || !D?.sp?.[P.sp]) return ''; const m = gm(P), nm = abNorm(P.sp).slice(0, 2), h = D.sp[P.sp].h;
  if (k === 'abc') return !m.ha && nm.length > 1 && nm[0] !== nm[1] ? nm.find(a => a !== m.ab) || '' : '';
  return h && h !== 'noability' ? (m.ha ? nm[m.abI | 0] || nm[0] || '' : h) : ''; };
const abWhy = (k, P) => { const m = gm(P); return k === 'abc' ? (m.ha ? '숨겨진 특성은 특성캡슐로 못 바꿔요' : '보통 특성이 하나뿐인 포켓몬이에요') : '숨겨진 특성이 없는 포켓몬이에요'; };
/* 경완 2026-11-28 '도구 사용에서 특성캡슐 특성패치 밑에 있는 설명 문구는 없애고 누르면 창에 뭐로 바뀌는지 정보 뜨게끔': 포켓몬(P)이 정해진 줄은 설명 없이, 못 쓰는 포켓몬도 눌러서 까닭을 봄 (.off 흐리게만) */
const abRow = (k, n, P) => { const to = abTo(k, P), ok = !P || !!to;
  return `<button type="button" class="sp-tm sp-it sp-ab${ok ? '' : ' off'}" data-abit="${k}"${ok || P ? '' : ' disabled'}><img class="tm-ic it-ic" alt="" src="${AB_IT[k][1]}"><span class="tm-nm"><b>${AB_IT[k][0]}</b>${n ? `<i class="tm-own">×${n}</i>` : ''}</span><span class="tm-meta"><small>${k === 'abc' ? '특성을 다른 특성으로 바꿔줘요' : '특성을 숨겨진 특성으로 바꿔줘요'}</small></span></button>`; };   /* 경완 2026-11-28 '도구 사용 줄 기본 설명 문구는 넣어줘': 포켓몬별 '먹이면 ○○로' 대신 기본 설명 · 경완 '특성캡슐 설명 : 특성을 다른 특성으로 바꿔줘요 / 특성패치 설명 : 특성을 숨겨진 특성으로 바꿔줘요' */
/* 특성 칸 (추천 특성·도구 정보 창): 기술 바꾸기 추천 창(.rc-pop)처럼 위 '지금 특성' ▼ 아래 '추천 특성'/'바뀐 후' */
const abBx = (a, tag, af, ha) => `<div class="rc-sec"><span class="rc-tag${af ? ' af' : ''}">${tag}</span><div class="ab-bx${af ? ' af' : ''}"><b>${esc(abKo(a))}${ha ? ' <em class="ha-tag">숨겨진 특성</em>' : ''}</b><p>${esc(AB_D?.[a] || '효과 설명이 아직 없어요.')}</p></div></div>`;
const abCmp = (P, to, tag) => { const m = gm(P), h = D.sp[P.sp]?.h; return `${abBx(m.ab, '지금 특성', 0, !!m.ha)}<div class="rc-arw">▼</div>${abBx(to, tag, 1, to === h)}`; };
function abItInfo(k, lab, act, own, P, foot = '') { const to = P ? abTo(k, P) : 'x', ok = !!to;
  const q = gymPop(`<h4 class="mi-h${own != null ? ' has-own' : ''}"><img class="tm-ic it-ic" alt="" src="${AB_IT[k][1]}">${AB_IT[k][0]}${own != null ? bagN(own | 0) : ''}</h4>${foot}${P ? (ok ? abCmp(P, to, '바뀐 후') : `<p class="gy-msg ab-why">${esc(nmOf(P))}${jong(nmOf(P)) ? '은' : '는'} 쓸 수 없어요.<br><small>${abWhy(k, P)}</small></p>`) : `<p class="gy-msg mi-d">${AB_D3[k]}</p>`}<div class="gy-btns${act && ok ? '' : ' one'}"><button data-a="x">닫기</button>${act && ok ? `<button class="main" data-a="t">${lab}</button>` : ''}</div>`,
    (a, close) => { close(); if (a === 't') act?.(); }); if (P) q?.classList?.add('rc-pop'); }
function abUse(k, P, done) { const g = S.gym, to = abTo(k, P); if (!g || !to || !(abN(k) > 0)) return; const m = gm(P), from = m.ab, nm = abNorm(P.sp).slice(0, 2);
  if (k === 'abp' && (S.abpQ | 0) > 0) { if (!--S.abpQ) delete S.abpQ; } else if (!--g[k]) delete g[k];
  if (k === 'abp' && !m.ha) { m.ha = 1; m.ab = to; } else { if (k === 'abp') m.ha = 0; m.ab = to; m.abI = Math.max(0, nm.indexOf(to)); }
  GA.save(); chgSe();
  gymPop(`<p class="gy-msg" style="text-align:center">${esc(nmOf(P))}${jong(nmOf(P)) ? '은' : '는'} ${AB_IT[k][0]}${k === 'abc' ? '을' : '를'} 썼다!<br>특성이 ${esc(abKo(from))}에서<br><b>${esc(abKo(to))}</b>${ro(abKo(to))} 바뀌었다!</p><div class="gy-btns one"><button class="main" data-a="x">확인</button></div>`, (b, c) => { c(); done?.(); }); }
/* 추천 특성 (경완 2026-11-28 '특성 상세창에서 추천 특성 볼 수 있는 버튼 … 추천특성이랑 다르면 특성캡슐 창고에 있으면 바로 쓰거나 없으면 상점에서 구매해서 바로 쓸 수 있게끔 … 특성패치는 그냥 따로 도구 사용해서 … 추천특성에 숨특은 넣어놓지 말고'):
   보통 특성 둘(abNorm 앞 두 칸) 중에서만. 점수 = 쇼다운 특성 rating(-1~5) + 이 개체 기술에 맞는지(AB_MV: 철주먹·옹골찬턱·테크니션 등은 그런 기술이 없으면 -2, 있으면 개수만큼 조금 +). 같으면 지금 특성 그대로 */
const AB_MV = { ironfist: x => x.flags.punch, strongjaw: x => x.flags.bite, megalauncher: x => x.flags.pulse, sharpness: x => x.flags.slicing, toughclaws: x => x.flags.contact && x.category !== 'Status', technician: x => x.category !== 'Status' && x.basePower > 0 && x.basePower <= 60, skilllink: x => !!x.multihit, sheerforce: x => !!(x.secondary || x.secondaries?.length), reckless: x => !!(x.recoil || x.hasCrashDamage), punkdrain: 0 };
function recAb(P, m = gm(P)) { const dx = window.PSim?.Dex; if (!dx || !P) return ''; const nm = [...new Set(abNorm(P.sp).slice(0, 2))].filter(a => a && a !== 'noability'); if (nm.length < 2) return '';
  const mv = (m.mv || []).map(i => dx.moves.get(i)).filter(x => x?.exists);
  const sc = a => { const A = dx.abilities.get(a); let v = A?.exists ? +A.rating || 0 : 0; const f = AB_MV[a]; if (f) { const n = mv.filter(f).length; v += n ? Math.min(1, n * .35) : -2; } return v; };
  const cur = m.ha ? nm[m.abI | 0] || nm[0] : m.ab, oth = nm.find(a => a !== cur) || nm[0]; return sc(oth) > sc(cur) + .01 ? oth : cur; }
/* 경완 2026-11-28 '추천특성 누르면 그 기술 바꿀 때처럼 위에는 현재 특성 창 아래는 추천 특성 창' */
function abRecPop(P, ok) { loadSim().then(() => { const m = gm(P), r = recAb(P, m); if (!r) return gymPop(`<h4>추천 특성</h4><p class="gy-msg" style="text-align:center">${esc(nmOf(P))}${jong(nmOf(P)) ? '은' : '는'} 보통 특성이 하나뿐이라<br>특성캡슐로 바꿀 수 없어요.</p><div class="gy-btns one"><button class="main" data-a="x">확인</button></div>`, (a, c) => c());
    const same = r === m.ab, own = abN('abc'), can = !same && !m.ha, ev = window.gymEvLu;
    const btn = !can ? '' : `<div class="it-rec ab-rgo"><div class="it-recb"><button type="button" class="sp-tm sp-it sp-ab it-recgo" data-a="${own ? 'agive' : 'abuy'}"${!own && ev ? ' disabled' : ''}><img class="tm-ic it-ic" alt="" src="${AB_IT.abc[1]}"><span class="tm-nm"><b>특성캡슐</b></span><span class="tm-meta"><small>${own ? '창고에 있는 걸 바로 써요' : '사서 바로 써요'}</small></span>${own ? `<em class="it-recp it-recown">${bagN(own)}</em>` : `<em class="it-recp"><i class="coin"></i>${ABC_P.toLocaleString()}G</em>`}<i class="it-arr" aria-hidden="true">›</i></button></div></div>`;
    const body = same ? `${abBx(r, '지금 특성 = 추천 특성', 1)}<p class="gy-msg rc-q">지금 특성이 추천 특성이에요</p>` : `${abCmp(P, r, '추천 특성')}${m.ha ? '<p class="gy-msg ab-why"><small>지금은 숨겨진 특성이라 특성캡슐로는 못 바꿔요.<br>특성패치를 쓰면 보통 특성으로 돌아가요.</small></p>' : ''}`;
    const q = gymPop(`<button class="mp-x" data-a="x" aria-label="닫기">✕</button><h4 class="rc-h">추천 특성</h4>${body}${btn}<div class="gy-btns one"><button class="main" data-a="x">닫기</button></div>`, (a, c) => {
      if (a === 'agive') { c(); msgTop(() => abUse('abc', P), ok); return; }
      if (a === 'abuy') { c(); abItInfo('abc', `<i class="coin"></i>${ABC_P.toLocaleString()}G 사기`, () => { if (!recPay(ABC_P, '특성캡슐')) return; const g = S.gym; g.abc = (g.abc | 0) + 1; msgTop(() => abUse('abc', P), ok); }, null, P, `<p class="gy-msg it-own">사면 ${esc(nmOf(P))}에게 바로 써요</p>`); return; }
      c(); }); q?.classList?.add('rc-pop'); }).catch(() => {}); }
function abPick(k, done) {
  boxWin(false, null, done, { title: () => `${AB_IT[k][0]} 쓰기`, tip: `${TYPE_KO[S.gym.ty]} 타입 포켓몬만 보여요`, list: () => S.box.filter(tyOk), ok: P => !!abTo(k, P), first: P => curLu().includes(P.id),
    tag: P => abKo(gm(P).ab), pick: (P, w) => { w.close(); abUse(k, P, done); } });
}
function vitPick(i, done) {
  boxWin(false, null, done, { title: () => `영양제 먹이기 · ${EV_VIT[i][1]}`, tip: `${TYPE_KO[S.gym.ty]} 타입 포켓몬만 보여요`, list: () => S.box.filter(tyOk), ok: P => vitRoom(P, i) > 0, first: P => curLu().includes(P.id),
    pick: (P, w) => { w.close(); vitUse(P, i); done?.(); } });   // v20.81 경완: 노력치 딱지 없이 (라인업·훈련장 딱지는 그대로)
}
const skipNow = () => { if (!B) return; B.skipNow = 1; B.mainRes?.('skip'); };
window.GymBattle = { recAb, abRecPop, bsOf, fmId, TP_ST, TP_T, MEGA_ST, SOUP_P, SOUP_IMG, SOUP_D, dmOn, gmaxOk, soupAll, soupRow, soupInfo, soupUse, soupPick, ABC_P, AB_IT, abN, abAll, abRow, abItInfo, abUse, abPick, abTo, ZC_ST, ZC_T, itWho, zFoeLv, foeHp, skipNow, trCost, TR_CAP, thumb, fillTh, statsOf, xpFor, evyLoad, get EVY() { return EVY; }, trChoose, itAi: { aiItem, foeUseItem, setB: v => { B = v; } }, mvCard, hitPop, evMig, vitAll, vitRow, vitInfo, vitUse, vitPick, foeEvs, evOn, evAdd, evArr, evSumOf, evPop, evPlan, EV_N, EV_VIT, EV_VD, EV_PW, EV_PP, EV_VP, EV_ONE, EV_MAX, recIts, recTms, recNat, recMoves, recSlot, setScore, bagN, egList, egKn, egOpen, egFocus, egAdd, tmHead, tmBody, mvBoxHtml, isTR, tmKind, HOLD, get IT_CAT() { return itCatL(); }, FM_IT, fmSync, MEGA_ST, mgSt, mgOn, MINT, MINT_P, mintNm, mintImg, mintD, mintAll, mintRow, mintInfo, mintPick, itImg, itRow, itAll, itRowAll, itHave, takeIt, itInfo, itPick, giveIt, usePop, tab, run, loadData, loadSim, gm, lus, gainXp, teach, movesPop, tmPop, mvCands, mvOf, mvKo, foeEntry, xpAt, growth, curLu, boxOf, thumb, fillTh, gymPop, tyTag, gifUrl, pkSrc, mvRow, TR_KO, NAMES_M, NAMES_F, LV_MAX, get D() { return D; }, get EGG() { return EGG; }, _xpAt: xpAt, _psSet: psSet, _stFx: (s, t, h) => stFx(s, t, h), _confFx: s => confFx(s), _monPop: (i, b, u, l) => monPop(i, b, u, l), mvInfo, mvHdTools, mvEmpty, mvCardOrd, foePop, teachPick, tmRow, teachTm, tmCan, tmOf, learnFan, boxWin, _abPop: (i, a) => abPop(i, a), _foeEntry: foeEntry, _ai: aiChoice, get _B() { return B; }, _fg: (L, n) => forgetPanel(L, n) };
  /* v27.21 경완 '미니뿡 배틀하다가 필드로 팅겼는데 왜': 오류 기록 없이 앱이 다시 켜짐(아이폰 게임 화면이 죽어 다시 불러옴) → 배틀 중·끝난 직후 상태를 pk-btl 에 적어 두고, 숨겨지지 않은 채 다시 켜지면 index.html 이 서버 오류 기록으로 보냄 */
  { const R0 = window.GymBattle.run, K = 'pk-btl', put = o => { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} };
    window.GymBattle.run = async o => { const me = (o?.my || []).map(p => p?.sp | 0), fo = (o?.foe?.team || []).map(p => p?.sp | 0), b0 = { t0: Date.now(), dbl: o?.dbl ? 1 : 0, gk: Object.keys(o?.gmk || {}).join(','), pr: o?.practice ? 1 : 0, me, fo, nm: String(o?.foe?.nm || '').slice(0, 20) }; put(b0);
      /* v27.41 자동 오류: 배틀 중 다시 켜짐 기록(#2574·#2575)에 오류 없이 시작 정보만 있어 어디서 죽는지 모름 → 배틀 동안 4초마다 지금 턴·대사창 글·화면 요소 수·지난 시각을 같이 적어 둔다 (숨김 표시 hid 는 그대로) */
      const now = () => { let x = null; try { x = JSON.parse(localStorage.getItem(K) || 'null'); } catch (e) {} return { ...(x?.hid ? { hid: x.hid } : {}), tn: (B?.btl?.turn | 0) || (x?.tn | 0), m: String(document.querySelector('.bt-msg')?.textContent || '').replace(/▼/g, '').slice(0, 40), dom: document.getElementsByTagName('*').length, bgm: String(window.GymBGM?.name || ''), gx: Object.values(B?.gmx || {}).filter(v => v).length, fx: window.__dxFx?.k || '', fxT: window.__dxFx ? Date.now() - window.__dxFx.t : 0, up: Date.now() }; };   /* v29.07: 지금 곡·다이맥스 중인지도 · v29.17 전체 화면 연출 이름·몇 ms 째 */
      const iv = setInterval(() => { try { put({ ...b0, ...now() }); } catch (e) {} }, 4000);
      try { return await R0(o); } finally { clearInterval(iv); let z = {}; try { z = now(); } catch (e) {} put({ ...b0, ...z, hid: undefined, t1: Date.now() }); } };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) return; try { const x = JSON.parse(localStorage.getItem(K) || 'null'); if (x) put({ ...x, hid: Date.now() }); } catch (e) {} }); }
})();
