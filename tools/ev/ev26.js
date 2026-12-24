/*
 * 포켓에그 © 2026 flyweb123-code. 무단 사용·복제·수정·재배포 및 AI 학습·수집 금지 (LICENSE 참고).
 * 포켓몬 관련 권리는 Nintendo·Creatures·GAME FREAK, 외부 자료는 각 권리자에게 있음.
 * 이 코드·자료를 내려받아 활용해서 생기는 모든 법적 책임은 내려받아 활용한 사람에게 있으며, 제작자는 책임지지 않음.
 * Copyright (c) 2026 flyweb123-code. No unauthorized use, copying, modification, redistribution or AI training/scraping.
 * Anyone who downloads and uses this code or material bears all legal responsibility for that use; the author accepts no liability.
 */
/*EV26:BEGIN*/
/* v29.08 경완 '됐어 이제 다 본게임에 배포해주고 출석체크는 이번달 1일부터 시작한걸로 해서 이미 지난거는 다 출석한걸로, 보상은 보상 알림창으로 한번에' (2026-11-29)
   소식 창(출석·일정·공지) · 이벤트 시작 알림창 · 향로 이벤트 · 탑 쌓기 골드 2배 · 딜리버드 선물 배달 · 크리스마스 트리 소품과 상호작용 5가지.
   원본 = tools/ev/ev26.js (tools/ev/inject.py 가 index.html·beta.html 에 똑같이 넣음 — 여기 말고 원본을 고칠 것).
   게임 앞쪽(켤 때 도는 코드)이 부르는 함수는 function 선언·var 만 쓴다 (이 덩어리는 맨 끝이라 const 는 그 전엔 못 씀) */
var EV_C = null, EV_ON = 0, EV_CL = 0, XM_RUN = null, DLB_RUN = 0, CAL_TAB = 'att', CAL_SEL = 0, XM_CD = 0;
function evKst(t) { return new Date((t == null ? Date.now() : t) + 9 * 3600e3).toISOString().slice(0, 10); }   /* 한국 날짜 'YYYY-MM-DD' */
function evT(d, end) { return Date.parse(d + 'T00:00:00+09:00') + (end ? 864e5 - 1 : 0); }
function evMd(s) { const [, m, d] = s.split('-'); return +m + '/' + +d; }
/* 이벤트 일정 (config/cal.json 이 있으면 그걸로 — 앱 배포 없이 바뀜). fx: inc = 향로 켠 것처럼 · g2:<게임> = 그 미니게임 골드 2배 · dlb = 딜리버드 선물 */
function evDefs() { return [
  { id: 'inc-2026-11-30', ty: 'inc', n: '향로 이벤트', sh: '향로 이벤트', from: '2026-11-30', to: '2026-12-01', fx: 'inc', s: '이틀 동안 향로를 켜면 좋은 등급 알이 평소보다 훨씬 더 잘 나와요.', pt: '향로를 켜면 <em>좋은 등급</em> 알이<br>평소보다 훨씬 더 잘 나와요!' },
  { id: 'g2stack-2026-12-12', ty: 'mg', n: '탑 쌓기 골드 2배 주말', sh: '탑 쌓기 2배', from: '2026-12-12', to: '2026-12-13', fx: 'g2:stack', s: '주말 이틀 동안 탑 쌓기에서 버는 골드가 2배!', pt: '주말 이틀 동안 탑 쌓기에서<br>버는 골드가 <em>2배</em>!' },
  { id: 'xmas-2026', ty: 'xm', n: '딜리버드의 선물 배달', sh: '딜리버드 선물', from: '2026-12-24', to: '2026-12-25', fx: 'dlb', s: '크리스마스 이틀 동안 딜리버드가 필드에 선물을 놓고 가요!', pt: '크리스마스 이틀 동안 딜리버드가<br>필드에 <em>선물</em>을 놓고 가요!' }]; }
function evList() { return EV_C || evDefs(); }
function evActive(fx, t) { t = t == null ? Date.now() : t; return evList().filter(e => e.fx === fx && t >= evT(e.from) && t <= evT(e.to, 1)); }
function evFrac(fx, t0, t1) { let best = 0; try { for (const e of evList()) { if (e.fx !== fx) continue; const a = evT(e.from), b = evT(e.to, 1); if (t1 - t0 < 1000) { if (t1 >= a && t1 <= b) return 1; continue; } best = Math.max(best, Math.max(0, Math.min(b, t1) - Math.max(a, t0)) / (t1 - t0)); } } catch (e) {} return best; }   /* 향로 이벤트 기간 비율: collectEggs 가 향로 켠 동안만 EV_INC_M 배율로 (경완 '향로 이벤트는 향로 켰을 때 좋은 등급 확률이 높아지는거고 기간 너무 길어. 이틀 정도로만' 11-29) */
function evGoldX(g) { try { return evActive('g2:' + g).length ? 2 : 1; } catch (e) { return 1; } }   /* 탑 쌓기 골드 2배 (ST_GPP 를 나눔) */
function evLoad() { fetch('config/cal.json?t=' + Math.floor(Date.now() / 3600e3), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(d => { if (!d || !Array.isArray(d.ev)) return; const L = d.ev.filter(e => e && e.id && e.ty && e.n && /^\d{4}-\d\d-\d\d$/.test(e.from || '') && /^\d{4}-\d\d-\d\d$/.test(e.to || '')).map(e => ({ ...e, id: String(e.id) })); if (L.length) EV_C = L; }).catch(() => {}); }

/* ── 출석: 30칸(2월 28칸) 누적 도장판, 하루 한 번 다음 칸, 매달 1일 새 판. 6·12·18·24 큰 보상, 마지막 칸 빛나는 부적 ── */
function atND(ym) { return +ym.slice(5, 7) === 2 ? 28 : 30; }
function atTab(ym, old) { const B = [['g', 100], ['rc', 2], ['g', 150], ['tk', 1], ['g', 100], ['rc', 1], ['g', 100], ['rc', 2], ['g', 150], ['tk', 1], ['inc', 1], ['rc', 1]], BG = [['tk', old ? 1 : 2], ['g', 500], ['tk', old ? 1 : 2], ['g', 500], ['tk', 1]], ND = atND(ym), o = []; let bi = 0, ni = 0;   /* 경완 '골드 양을 좀 줄여줘봐' (11-29) · 경완 '6일 18일 알 뽑기권 2개로' (11-29 v29.11, old = 그 전 표: 11월 몰아받은 걸 되돌릴 때만) */
  for (let d = 1; d <= ND; d++) { const big = d % 6 === 0, [k, q] = d === ND ? ['ch', 1] : big ? BG[bi++] : B[ni++ % B.length]; o.push({ k, q, big: d === ND || big }); } return o; }
function atSt() { const ym = evKst().slice(0, 7); if (!S.att || S.att.m !== ym) S.att = { m: ym, n: 0, d: '', bf: S.att?.bf || undefined }; return S.att; }
function atToday() { return S.att?.d === evKst(); }
const AT_FROM = '2026-12';   /* 경완 '출석체크 12월 1일부터 시작하게 해주고' (11-29) — 그 전 달엔 출석판만 보이고 못 누름 */
function atOn() { return evKst().slice(0, 7) >= AT_FROM; }
function atCanGo() { if (!atOn()) return false; const A = atSt(); return !atToday() && A.n < atND(A.m); }
function atTk(n) { const F = {}, N = {}; for (const k in SPECIES) { const sp = +k; if (!(sp > 0 && sp <= 1025)) continue; for (const t of SPECIES[sp].t || []) { N[t] = (N[t] || 0) + 1; if (S.unlocked.has(sp)) F[t] = (F[t] || 0) + 1; } }   /* 알 뽑기권 타입 = 도감에 덜 모은 타입부터 (게임이 골라 줌) */
  const ord = Object.keys(EGG_TYC).map(Number).filter(t => t > 0 && ITEM['tk' + t]).sort((a, b) => (F[a] || 0) / (N[a] || 1) - (F[b] || 0) / (N[b] || 1) || a - b), L = []; for (let i = 0; i < n; i++) L.push(ord[i % ord.length]); return L; }
function atSum(list) { const R = { g: 0, inc: 0, cdy: 0, chm: 0, abp: 0, tk: [] }; let tk = 0; for (const r of list) { if (r.k === 'g') R.g += r.q; else if (r.k === 'inc') R.inc += r.q; else if (r.k === 'rc') R.cdy += r.q; else if (r.k === 'ch') R.chm += r.q; else if (r.k === 'tk') tk += r.q; } R.tk = atTk(tk); return R; }
function atPay(R, what) { const I = itemsOf(), add = (k, n) => { if (n > 0) I[k] = (I[k] || 0) + n; }; if (R.g) addGold(R.g, 'att'); add('incense', R.inc); add('rcandy', R.cdy); add('charm', R.chm); R.tk.forEach(t => add('tk' + t, 1));
  log(`${what} ${[R.g ? R.g.toLocaleString() + 'G' : '', R.inc ? `향로 ${R.inc}개` : '', R.cdy ? `이상한사탕 ${R.cdy}개` : '', R.chm ? `빛나는 부적 ${R.chm}개` : '', R.tk.length ? `알 뽑기권 ${R.tk.length}장` : ''].filter(Boolean).join('·')}을 받았다!`, [], true);
  save(); try { renderBag.sig = ''; renderRun(); menuDots(); renderGold(); } catch (e) {} calDot(); }
/* 11월 몰아받기(v29.08)는 없앰 — 경완 '출석체크 12월 1일부터 시작하게 해주고 지금 보상 받은 내꺼 회수해줘' (11-29).
   받은 저장은 받은 만큼 한 번 되돌린다(깃발 S.attRv). 이미 쓴 만큼은 0 아래로 내리지 않음. 버그 정리라 일지엔 남기지 않고 받은 줄도 지움 */
function atBackDue() { return false; }
function atRv() { if (!bootOk || S.attRv || !S.att) return; const A = S.att; if (A.m !== '2026-11' || !A.bf || !(A.n > 0)) return;
  const R = atSum(atTab('2026-11', 1).slice(0, A.n)), I = itemsOf(), sub = (k, n) => { const v = Math.min(I[k] || 0, n); if (v > 0) { I[k] -= v; if (!I[k]) delete I[k]; } return n - v; };
  const g = Math.min(S.gold, R.g); if (g > 0) { S.gold -= g; window.pkGold?.('rv', g, 'att'); }
  sub('incense', R.inc); sub('rcandy', R.cdy); sub('charm', R.chm);
  let tk = R.tk.length; for (const t of R.tk) if (!sub('tk' + t, 1)) tk--; for (const k of Object.keys(I)) { if (tk <= 0) break; if (/^tk\d+$/.test(k)) tk = sub(k, tk); }
  S.log = (S.log || []).filter(e => !/월 출석 보상\(\d+일\)으로/.test(e?.html || ''));
  S.att = { m: '2026-11', n: 0, d: '', bf: 1 }; S.attRv = 1; save(); try { renderBag.sig = ''; renderRun(); menuDots(); renderGold(); renderDlg?.(); } catch (e) {} calDot(); }

/* ── 이벤트 시작 알림창: 이벤트 기간에 처음 켜면 한 번 (저절로 뜨는 창 = 확인으로만 닫힘·팝업 모션·효과음) ── */
function evStartDue() { const t = Date.now(), sn = S.evSn || []; return evList().find(e => e.ty !== 'ev' && !e.nopop && t >= evT(e.from) && t <= evT(e.to, 1) && !sn.includes(e.id)) || null; }
/* 출석 시작 알림창: 12월부터 처음 켤 때 한 번 (S.attSn), 저절로 뜨는 창 = 버튼으로만 닫힘·팝업 모션·효과음 (경완 'ㅇㅋ 본 게임 배포해' 11-29 v29.13) */
function atStartDue() { return atOn() && !S.attSn; }
function atStartShow() { const ym = atSt().m, T = atTab(ym), mo = +ym.slice(5); EV_ON = 1; frMaxOpen = true; const fm = $('#frMax');
  fm.classList.remove('gyop', 'trm'); fm.classList.add('trup'); $('#frMaxT').textContent = '출석체크 시작!'; fm.querySelector('.win').setAttribute('aria-label', '출석체크 시작');
  const big = T.map((r, i) => [i + 1, r]).filter(([, r]) => r.big).map(([d, r]) => `<div class="ats-c${d === T.length ? ' last' : ''}"><span class="ats-d">${d}일</span><span class="ats-i">${rwIco(r)}</span><span class="ats-q">${rwQ(r)}</span></div>`).join('');
  $('#frMaxBody').innerHTML = `<div class="ats"><div class="ats-ic">${CAL_ICO}</div><p class="ats-t">${mo}월 출석체크가 시작됐어요!</p><p class="ats-s">하루 한 번 출석하면 매일 선물을 받아요.</p><div class="ats-h">큰 보상</div><div class="ats-g">${big}</div></div>`;
  const ok = $('#frMaxOk'); ok.textContent = '출석하러 가기'; ok.disabled = true; ok.classList.add('trw-lock'); trFmPop(); setTimeout(() => { ok.disabled = false; ok.classList.remove('trw-lock'); }, 800);
  ok.onclick = () => { if (ok.disabled) return; ok.onclick = null; S.attSn = 1; S.attAo = evKst(); save(); fm.hidden = true; ok.textContent = '확인'; frMaxOpen = false; EV_ON = 0; sfx('tap'); setTimeout(() => calOpen('att', 1), 250); }; }
/* 경완 '출석체크 안했으면 앱 켰을 때 뜨게 해주고' (11-29 v29.13): 시작 알림창을 본 뒤로는 그날 출석 안 했으면 켤 때 하루 한 번 출석 탭을 저절로 (S.attAo = 띄운 날) */
function atAutoDue() { return atOn() && !!S.attSn && atCanGo() && S.attAo !== evKst(); }
function atAutoShow() { S.attAo = evKst(); save(); calOpen('att', 1); }
/* 경완 '하루 지나가기 전까지 출석체크 안했으면 푸시 알림 좀 띄워줘': 서버에 마지막 출석 날·다음 보상을 알려 두면 서버가 21:00 KST 에 그날 출석 안 한 사람에게 푸시 (server push.js attCron) */
function atRep(force) { try { if (typeof frH === 'undefined' || !frH || !atOn()) return; const N = S.noti || {}, on = N.on !== false && N.att !== false, A = atSt(), r = atTab(A.m)[A.n];
  const nx = r ? (r.k === 'g' ? r.q.toLocaleString() + 'G' : `${RW_N[r.k]}${r.q > 1 ? ' ' + r.q + (r.k === 'tk' ? '장' : '개') : ''}`) : '', o = { op: 'attSt', d: A.d || '', n: A.n, nx, on }, sig = JSON.stringify(o);
  let L = {}; try { L = JSON.parse(localStorage.getItem('pk-attrep') || '{}'); } catch (e) {} if (!force && L.s === sig && Date.now() - (L.t || 0) < 12 * 3600e3) return;
  frH.postMessage(o).then(r => { if (r && r.ok === false) return; try { localStorage.setItem('pk-attrep', JSON.stringify({ s: sig, t: Date.now() })); } catch (e) {} }).catch(() => {}); } catch (e) {} }
setTimeout(() => atRep(), 17000); document.addEventListener('visibilitychange', () => { if (document.hidden) atRep(); });
function evDue() { return !EV_ON && (atStartDue() || atAutoDue() || !!evStartDue()); }
function evQ() { if (EV_ON || DLB_RUN) return true;   /* 딜리버드 연출 동안엔 다른 알림창 안 띄움 */ if (frMaxOpen || notiOpen || document.querySelector('.ev26w')) return false; if ($('#calPop.cal-auto')) return true; if (atStartDue()) { atStartShow(); return true; } const e = evStartDue(); if (e) { evStartShow(e); return true; } if (atAutoDue()) { atAutoShow(); return true; } return false; }
const EV_TY = { ev: ['지역 이벤트', '#2a7fc0'], inc: ['향로 이벤트', '#d89a10'], mg: ['미니게임', '#8a52c8'], xm: ['특별 이벤트', '#c8304a'], egg: ['알 이벤트', '#e0702a'] };
const EV_MGI = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" width="70" height="70"><path fill="#20202c" d="M1 3h10v1h1v5h-1v1H1V9H0V4h1z"/><path fill="#fff" d="M1 4h10v5H1z"/><path fill="#20202c" d="M3 5h1v1h1v1H4v1H3V7H2V6h1zM8 5h1v1H8zM9 7h1v1H9z"/></svg>';
function evStartShow(e) { EV_ON = 1; (S.evSn ||= []).push(e.id); if (S.evSn.length > 40) S.evSn = S.evSn.slice(-40); save();
  const c = EV_TY[e.ty]?.[1] || '#2a7fc0', art = e.ty === 'inc' ? `<img src="${ITEM_ART.incense}" width="80" height="80" alt="">` : e.ty === 'mg' ? EV_MGI : e.ty === 'xm' ? '<canvas class="evst-dl" width="57" height="81" style="width:76px;height:108px"></canvas>' : '';
  const w = document.createElement('div'); w.className = 'noti evst ev26w'; w.innerHTML = `<div class="win" role="dialog" aria-label="이벤트"><h3><i class="st s1"></i>이벤트!<i class="st s2"></i></h3><div class="evst-bn" style="--c:${c}"><b>${esc(e.n)}</b><small>${evMd(e.from)}${e.to !== e.from ? ' ~ ' + evMd(e.to) : ''}</small></div><div class="evst-art"><i class="evst-ray"></i>${art}</div><p class="evst-tx">${e.pt || esc(e.s || '')}</p><button type="button" class="cal-x evst-ok">확인</button></div>`;
  document.body.appendChild(w); sfx('newdex'); haptic(1);
  if (e.ty === 'xm') ensureSprite(225).then(() => { const cv = w.querySelector('.evst-dl'), P = SPRITES[225]; if (!cv || !P?.a?.Idle) return; const im = new Image(); im.onload = () => { const [y, fw, fh] = P.a.Idle, g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, 0, y, fw, fh, (57 - fw * 3) / 2 + 20, 81 - fh * 3 + 6, fw * 3, fh * 3); }; im.src = P.i; }).catch(() => {});
  w.querySelector(".evst-ok").onclick = () => { w.remove(); EV_ON = 0; EV_CL = performance.now(); sfx('tap'); notiSoon(400); };   /* 바깥 눌러도 안 닫힘 */ }

/* ── 소식 버튼·창 (직접 연 창: 바깥 눌러 닫힘·모션 없음) ── */
const CAL_ICO = '<svg viewBox="0 0 14 15" width="38" height="41" shape-rendering="crispEdges" aria-hidden="true"><path fill="#20202c" d="M1 2h12v1H1zM0 3h1v11H0zM13 3h1v11h-1zM1 14h12v1H1zM1 6h12v1H1z"/><path fill="#e04838" d="M1 4h12v2H1z"/><path fill="#ff8a6a" d="M1 3h12v1H1z"/><path fill="#f8f8f8" d="M1 7h12v6H1z"/><path fill="#c8c8d8" d="M1 13h12v1H1z"/><path fill="#20202c" d="M2 0h3v1H2zM2 1h1v3H2zM4 1h1v3H4zM9 0h3v1H9zM9 1h1v3H9zM11 1h1v3h-1z"/><path fill="#c8c8d8" d="M3 1h1v3H3zM10 1h1v3h-1z"/><path fill="#8888a0" d="M2 8h1v1H2zM5 8h1v1H5zM8 8h1v1H8zM11 8h1v1h-1zM2 11h1v1H2zM5 11h1v1H5z"/><path fill="#20202c" d="M8 10h4v3H8z"/><path fill="#f2c641" d="M9 10h2v2H9z"/><path fill="#fff2a8" d="M9 10h1v1H9z"/></svg>';
const CAL_IC = {
  ev: '<svg viewBox="0 0 12 12" shape-rendering="crispEdges"><path fill="#20202c" d="M5 0h2v1h1v1h1v3H8v1H7v2H5V6H4V5H3V2h1V1h1z"/><path fill="#fff" d="M5 1h2v1h1v3H7v1H5V5H4V2h1z"/><path fill="#e04838" d="M5 2h2v2H5z"/><path fill="#20202c" d="M2 9h8v1H2zM1 10h10v1H1z"/></svg>',
  mg: '<svg viewBox="0 0 12 12" shape-rendering="crispEdges"><path fill="#20202c" d="M1 3h10v1h1v5h-1v1H1V9H0V4h1z"/><path fill="#fff" d="M1 4h10v5H1z"/><path fill="#20202c" d="M3 5h1v1h1v1H4v1H3V7H2V6h1zM8 5h1v1H8zM9 7h1v1H9z"/></svg>',
  xm: '<svg viewBox="0 0 12 12" shape-rendering="crispEdges"><path fill="#20202c" d="M5 0h2v2h1v2h1v2h1v2h1v2H7v2H5v-2H1V8h1V6h1V4h1V2h1z"/><path fill="#fff" d="M5 2h2v2h1v2h1v2h1v1H2V8h1V6h1V4h1z"/><path fill="#ffd84a" d="M5 0h2v1H5z"/><path fill="#e04838" d="M5 5h1v1H5zM7 7h1v1H7zM4 7h1v1H4z"/></svg>',
  egg: '<svg viewBox="0 0 12 12" shape-rendering="crispEdges"><path fill="#20202c" d="M4 0h4v1h1v2h1v6H9v2H8v1H4v-1H3V9H2V3h1V1h1z"/><path fill="#fff" d="M4 1h4v2h1v6H8v2H4V9H3V3h1z"/><path fill="#8fd3ff" d="M5 3h2v2H5zM3 7h2v1H3zM7 8h2v1H7z"/></svg>',
  lk: '<svg viewBox="0 0 12 12" shape-rendering="crispEdges"><path fill="#20202c" d="M4 0h4v1h1v3h1v8H2V4h1V1h1zM4 1v3h4V1z"/><path fill="#f2c641" d="M3 5h6v6H3z"/><path fill="#20202c" d="M5 6h2v2H5zM5.5 8h1v1h-1z"/></svg>' };
/* 공지 = 지금까지 띄운 업데이트 알림창 (news/<k>_<장>.webp 캡처, 체육관 이야기는 체육관 연 유저만). 앞으로 업데이트 알림창을 만들 때마다 맨 앞에 한 줄 (CLAUDE.md 3절) */
const CAL_NC = { fd: '#2a7fc0', mg: '#2f9a4a', nf: '#e0702a', gym: '#c03848' };
const CAL_NT = [
  { d: '11/24', c: 'gym', n: '새 도전 · 수련탑', s: '체육관 포켓몬 메뉴에 수련탑 버튼이 생겼어요', k: 'tw', p: 5, gym: 1 },
  { d: '11/20', c: 'fd', n: '새 필드 항구 도시!', s: '바다와 모래사장이 있는 새 필드', k: 'harbor', p: 4 },
  { d: '11/16', c: 'gym', n: '새 훈련 · 특훈', s: '체육관 훈련장에서 포켓몬을 직접 움직여 훈련해요', k: 'ya', p: 4, gym: 1 },
  { d: '11/13', c: 'mg', n: '새 미니게임 포켓몬 탑 쌓기!', s: '포켓몬을 하늘 높이 쌓아 올려요', k: 'stack', p: 5 },
  { d: '11/09', c: 'nf', n: '알 뽑기권', s: '알 뽑기권으로 알을 뽑아요', k: 'tk', p: 5 },
  { d: '11/08', c: 'nf', n: '새 기능 알 뽑기!', s: '골드로 알을 뽑을 수 있어요', k: 'gacha', p: 3 },
  { d: '11/06', c: 'mg', n: '새 미니게임 진화구슬 키우기!', s: '같은 포켓몬 구슬을 합쳐 진화시켜요', k: 'drop', p: 4 },
  { d: '10/26', c: 'fd', n: '맵 편집이 생겼어요!', s: '소품을 옮겨 나만의 필드를 꾸며요', k: 'mapedit', p: 4 },
  { d: '10/21', c: 'mg', n: '포켓몬과 함께 게임!', s: '첫 미니게임 장애물 넘기가 생겼어요', k: 'game', p: 4 },
  { d: '10/21', c: 'nf', n: '상점이 열렸어요!', s: '모은 골드로 도구와 음악을 사요', k: 'shop', p: 3 }];
const calNts = () => CAL_NT.filter(n => !n.gym || !!S.gym?.d);
function calDot() { const b = $('#btnCal'); if (!b) return; const on = atCanGo() || (S.calNt || '') !== (calNts()[0]?.k || ''); b.querySelector('.cal-dot').hidden = !on; }
function calMk() { if ($('#btnCal')) return; const gb = $('#goldbar'); if (!gb) return; const b = document.createElement('button'); b.id = 'btnCal'; b.type = 'button'; b.setAttribute('aria-label', '소식'); b.innerHTML = CAL_ICO + '<i class="cal-dot" hidden></i>'; gb.appendChild(b);
  b.addEventListener('click', e => { e.stopPropagation(); sfx('tap'); calOpen(); }); calDot(); }
const RW_N = { g: '골드', inc: '향로', rc: '이상한사탕', tk: '알 뽑기권', ch: '빛나는 부적' }, RW_A = { inc: 'incense', rc: 'rcandy', tk: 'tkp', ch: 'charm' };
const RW_D = { g: '게임 상점에서 쓰는 골드예요.', inc: '쓰면 30분 동안 걸으며 줍는 알이 좋은 등급으로 더 잘 나와요.', rc: '포켓몬에게 주면 진화 거리를 1km 채워 주는 신기한 사탕. 몇 개든 먹을 수 있어요.', tk: '알 뽑기에서 쓰면 그 타입 알 가운데 하나가 나와요. 타입은 받을 때 정해져요.', ch: '쓰면 30분 동안 걸으며 줍는 알에 색이 다른 포켓몬이 훨씬 잘 들어 있어요.' };
const rwIco = (r, t) => r.k === 'g' ? '<i class="coin at-coin"></i>' : `<img src="${r.k === 'tk' && t ? ITEM_ART['tk' + t] : ITEM_ART[RW_A[r.k]]}" alt="">`, rwQ = r => r.k === 'g' ? r.q.toLocaleString() + 'G' : '×' + r.q;
function calOpen(tab, auto) { if (document.getElementById('calPop')) return; const A = atSt(); CAL_TAB = tab || (atCanGo() ? 'att' : CAL_TAB || 'att');
  const p = document.createElement('div'); p.className = 'noti cal-pop'; p.id = 'calPop';
  p.innerHTML = `<div class="win" role="dialog" aria-label="소식"><h3><i class="st s1"></i>소식<i class="st s2"></i></h3><div class="cal-tabs"><button class="cal-tb" data-t="att" type="button">출석<i class="cal-n att-n"></i></button><button class="cal-tb" data-t="cal" type="button">일정</button><button class="cal-tb" data-t="nt" type="button">공지<i class="cal-n nt-n"></i></button></div><div class="cal-body"></div><button class="cal-x" type="button">닫기</button></div>`;
  document.body.appendChild(p); calDraw(); if (auto) { p.classList.add('np', 'cal-auto'); sfx('newdex'); haptic(1); }   /* 저절로 뜬 소식 창: 팝업 모션·효과음·진동, 닫기 버튼으로만 */
  p.onclick = e => { if ((e.target === p && !auto) || e.target.closest('.cal-x')) { sfx('tap'); return calClose(); }   /* 직접 연 창: 바깥 눌러도 닫힘 */
    if (e.target.closest('.at-go')) return atGo();
    const ac = e.target.closest('.at-c'); if (ac) { sfx('tap'); return atInfo(+ac.dataset.n); }
    const tb = e.target.closest('.cal-tb'); if (tb) { sfx('tap'); CAL_TAB = tb.dataset.t; p.querySelector('.cal-body').scrollTop = 0; return calDraw(); }
    const nt = e.target.closest('[data-nt]'); if (nt) { sfx('tap'); return calNote(CAL_NT.find(n => n.k === nt.dataset.nt)); }
    const ev = e.target.closest('[data-ev]'); if (ev) { const E = AU_EV.find(x => x.id === ev.dataset.ev); if (E) auEvPop(E, null, 1).catch(() => {}); } };
  void A; }
function calClose() { const p = $('#calPop'), au = p?.classList.contains('cal-auto'); p?.remove(); calDot(); if (au) notiSoon(400); }
function calDraw(stamp) { const p = $('#calPop'); if (!p) return; if (CAL_TAB === 'nt' && (S.calNt || '') !== (calNts()[0]?.k || '')) { S.calNt = calNts()[0]?.k || ''; save(); }
  p.querySelector('.cal-body').innerHTML = CAL_TAB === 'att' ? atBody(stamp) : CAL_TAB === 'cal' ? calBody() : ntBody(); p.querySelectorAll('.cal-tb').forEach(b => b.classList.toggle('on', b.dataset.t === CAL_TAB));
  p.querySelector('.att-n').hidden = !atCanGo(); p.querySelector('.nt-n').hidden = (S.calNt || '') === (calNts()[0]?.k || ''); calDot(); }
function atBody(stamp) { const on = atOn(), A = on ? atSt() : { m: AT_FROM, n: 0, d: '' }, T = atTab(A.m), td = on && atToday(), nx = on ? A.n + 1 : 0;
  const cells = T.map((r, i) => { const n = i + 1, done = n <= A.n, now = n === nx && !td; return `<div class="at-c${done ? ' done' : ''}${now ? ' now' : ''}${r.big ? ' big' : ''}" data-n="${n}"><span class="at-d">${n}</span><span class="at-i">${rwIco(r)}</span><span class="at-q">${rwQ(r)}</span>${done ? `<i class="at-st${n === A.n && stamp ? ' slam' : ''}">출석</i>` : ''}${now ? '<b class="at-td">오늘</b>' : ''}</div>`; }).join('');
  const full = A.n >= T.length; return `<div class="at-hd"><b>${+A.m.slice(5)}월 출석체크</b><span>${A.n} / ${T.length}일</span></div><div class="at-bar"><i style="width:${A.n / T.length * 100}%"></i></div><div class="at-gr">${cells}</div>
    <div class="at-gw"><button class="at-go" type="button"${!on || td || full ? ' disabled' : ''}><svg class="at-gi2" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="#20202c" d="M1 2h10v9H1z"/><path fill="#fff" d="M2 5h8v5H2z"/><path fill="#e04838" d="M2 3h8v2H2z"/><path fill="#20202c" d="M3 1h1v2H3zM8 1h1v2H8z"/><path fill="#2f9a4a" d="M4 7h1v1H4zM5 8h1v1H5zM6 7h1v1H6zM7 6h1v1H7z"/></svg><span>${!on ? `${+A.m.slice(5)}월 1일부터 시작해요` : full ? '이번 달 출석 완료' : td ? '오늘 출석 완료' : '출석체크!'}</span></button></div>`; }
function atInfo(n) { const on = atOn(), A = on ? atSt() : { m: AT_FROM, n: 0, d: '' }, r = atTab(A.m)[n - 1]; if (!r) return; const got = n <= A.n, td = on && n === A.n + 1 && !atToday();
  const [cl, tx] = got ? ['got', '받았어요'] : td ? ['td', '오늘 출석하면 받아요'] : ['fu', `${n}번째 출석하면 받아요`];
  const w = document.createElement('div'); w.className = 'noti at-inf'; w.innerHTML = `<div class="win"><p class="at-ifd">${n}번째 출석${r.big ? '<em>큰 보상</em>' : ''}</p><div class="at-ifb${r.big ? ' big' : ''}"><span class="at-gi">${rwIco(r)}</span></div><p class="at-gn"><b>${RW_N[r.k]}</b> ${rwQ(r)}</p><p class="at-ifs">${RW_D[r.k]}</p><p class="at-ift ${cl}">${tx}</p><button class="cal-x" type="button">확인</button></div>`;
  document.body.appendChild(w); w.onclick = e => { if (e.target === w || e.target.closest('.cal-x')) { sfx('tap'); w.remove(); } }; }
function atGo() { if (!atCanGo()) return; const A = atSt(), r = atTab(A.m)[A.n]; A.n++; A.d = evKst(); setTimeout(() => atRep(), 3000); const R = atSum([r]); if (r.k === 'tk') R.tk = R.tk.map(() => R.tk[0]);   /* 한 칸에서 받는 뽑기권은 같은 타입 (×2 칸) */
  atPay(R, `${A.n}번째 출석 보상으로`); calDraw(1);
  const w = $('#calPop .win'); if (w) { w.classList.remove('at-shk'); void w.offsetWidth; w.classList.add('at-shk'); } sfx('stomp'); haptic(1);
  setTimeout(() => { const g = document.createElement('div'); g.className = 'noti at-get'; const t = R.tk[0], nm = r.k === 'tk' && t ? `${RW_N.tk} <small>${TYPE_KO[t]}</small>` : RW_N[r.k];
    g.innerHTML = `<div class="win"><h3><i class="st s1"></i>출석 보상!<i class="st s2"></i></h3><div class="at-gb"><i class="at-ray"></i><span class="at-gi">${rwIco(r, t)}</span></div><p class="at-gn"><b>${nm}</b> ${rwQ(r)}</p><p class="at-gs">${A.n}번째 출석 · 내일 또 만나요!</p><button class="cal-x at-ok" type="button">받기</button></div>`;
    document.body.appendChild(g); sfx('newdex'); g.querySelector('.at-ok').onclick = () => { sfx('tap'); g.remove(); }; }, 650); }
function calWk0() { const k = evKst(), d = new Date(k + 'T00:00:00Z'), w = (d.getUTCDay() + 6) % 7; return evKst(evT(k) - w * 864e5); }   /* 이번 주 월요일 */
function calItems() { const L = evList().map(e => ({ ...e })); try { for (const e of AU_EV) L.push({ ty: 'ev', ev: e.id, n: e.n, from: e.from, to: e.to, s: e.msg || e.why || '', L: e.L.slice(0, 4) }); } catch (e) {}
  const w1 = evKst(evT(calWk0()) + 7 * 864e5), w1e = evKst(evT(w1) + 6 * 864e5); if (!L.some(e => e.ty === 'ev' && e.from <= w1e && e.to >= w1)) L.push({ ty: 'ev', lk: 1, n: '다음 주 지역 이벤트', from: w1, to: w1e, s: '월요일에 어디서 열리는지 공개돼요.' }); return L; }
function calBody() { const td = evKst(), W0 = calWk0(), all = calItems(); let h = '';
  for (const e of all) for (const sp of e.L || []) if (!SPRITES[sp]) ensureSprite(sp).then(() => { if (CAL_TAB === 'cal' && $('#calPop')) calDraw(); }).catch(() => {});
  for (let w = 0; w < 5; w++) { const ws = evKst(evT(W0) + w * 7 * 864e5), we = evKst(evT(ws) + 6 * 864e5), L = all.filter(e => e.to >= td && e.from <= we && e.to >= ws && !(w && e.from < ws)).sort((a, b) => (a.lk || 0) - (b.lk || 0) || (a.from < b.from ? -1 : 1));
    if (!L.length) continue; h += `<div class="cal-lh"><span>${w === 0 ? '이번 주' : w === 1 ? '다음 주' : `${w}주 뒤`}</span><small>${evMd(ws)} ~ ${evMd(we)}</small></div>` + L.map(e => calCard(e, td)).join(''); }
  return (h || '<div class="cal-ex">아직 정해진 이벤트가 없어요</div>') + (h ? '<div class="cal-ex">일정은 바뀔 수 있어요</div>' : ''); }
function calCard(e, td) { const [tn, c] = EV_TY[e.ty] || EV_TY.ev, dd = (a, b) => Math.round((evT(a) - evT(b)) / 864e5);
  const st = e.lk ? '<span class="cal-st lk">곧 공개</span>' : e.from <= td && e.to >= td ? `<span class="cal-st now">진행 중${e.to > td ? ' · D-' + dd(e.to, td) : ' · 오늘까지'}</span>` : `<span class="cal-st soon">D-${dd(e.from, td)}</span>`;
  const ic = e.lk ? CAL_IC.lk : e.ty === 'inc' ? `<img src="${ITEM_ART.incense}" alt="" style="width:100%;height:100%;image-rendering:pixelated">` : CAL_IC[e.ty] || CAL_IC.ev;
  const pk = e.L?.length ? `<div class="cal-pk">${e.L.map(sp => `<span>${thumbOf(sp) ? `<img src="${thumbOf(sp)}" alt="">` : ''}</span>`).join('')}</div>` : '';
  return `<div class="cal-it${e.lk ? ' lk' : ''}${e.ev ? ' tap' : ''}" style="--c:${c}"${e.ev ? ` data-ev="${esc(e.ev)}"` : ''}><div class="cal-ic">${ic}</div><div class="cal-tx"><div class="cal-tg"><span class="cal-ty">${tn}</span>${st}</div><div class="cal-t">${esc(e.n)}</div><div class="cal-p">${e.from === e.to ? evMd(e.from) : `${evMd(e.from)} ~ ${evMd(e.to)}`}</div><div class="cal-s">${esc(e.s || '')}</div>${pk}</div>${e.ev ? '<span class="cal-go">지도 보기 ▶</span>' : ''}</div>`; }
function ntBody() { const L = calNts(); for (const n of L.slice(0, 4)) { const im = new Image(); im.src = `news/${n.k}_0.webp`; }
  return L.map(n => `<div class="cal-nt" style="--c:${CAL_NC[n.c]}" data-nt="${n.k}"><div class="cal-nd"><b>${n.d.split('/')[1]}</b>${+n.d.split('/')[0]}월</div><div class="cal-tx"><div class="cal-t">${n.gym ? '<span class="cal-gy">체육관</span>' : ''}${esc(n.n)}</div><div class="cal-s">${esc(n.s)}</div></div><i class="cal-ar"></i></div>`).join(''); }
/* 공지 다시 보기 = 그때 떴던 업데이트 알림창 캡처 그대로 (아래 버튼 자리 누르면 이전·다음, 옆으로 밀기). 그림은 다 받은 뒤 띄움 (업데이트 알림창 규칙) */
async function calNote(n) { if (!n || document.querySelector('.cal-rp')) return; const L = Array.from({ length: n.p }, (_, i) => `news/${n.k}_${i}.webp`), gym = !!n.gym;
  await Promise.race([Promise.all(L.map(u => new Promise(ok => { const im = new Image(); im.onload = im.onerror = () => (im.decode ? im.decode().catch(() => {}).then(ok) : ok()); im.src = u; }))), new Promise(r => setTimeout(r, 2500))]);
  let i = 0; const w = document.createElement('div'); w.className = 'noti cal-rp'; w.innerHTML = '<img alt="">'; const im = w.firstChild, go = () => { im.src = L[i]; }; go(); document.body.appendChild(w);
  w.onclick = e => { if (e.target === w) { sfx('tap'); return w.remove(); } const r = im.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (y < (gym ? .86 : .87)) return; sfx('tap'); if (x < .4 && i > 0) { i--; return go(); } if (i < L.length - 1) { i++; return go(); } w.remove(); };
  let sx = null; im.onpointerdown = e => { sx = e.clientX; }; im.onpointerup = e => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 45) { const j = i + (dx < 0 ? 1 : -1); if (j >= 0 && j < L.length) { i = j; go(); sfx('tap'); } } }; }

/* ── 크리스마스 트리 소품 (PixelLab, 겨울 열매나무와 같은 도트 크기). lw = 밤에 켜지는 빛 칸(전구·별, scImg 의 em), xb 전구 [x,y,무리], xs 별 ── */
function xtArtData() { const D = /*@TREE@*/null; return { n: '크리스마스 트리', glow: 1, on: 1, xm: 1, px: D.px, pal: D.pal, lw: D.lw, xb: D.xb, xs: D.xs,
  acts: [{ a: '모든 포켓몬 셋~넷이 트리 앞에 모여 캐롤을 부른다', w: '모든 포켓몬', x: { xm: 'carol' } }, { a: '전기 타입이 전구에 전기를 흘려 불을 켠다', w: '전기', x: { xm: 'zap' } }, { a: '날개 있는 포켓몬이 꼭대기 별을 닦는다', w: '날개', x: { xm: 'star' } }, { a: '트리를 흔들어 가지 위 눈을 떨어뜨린다', w: '모든 포켓몬', x: { xm: 'shake' } }, { a: '작은 포켓몬이 트리 밑동에서 낮잠을 잔다', w: '작은', x: { xm: 'nap' } }] }; }
function xmJingle() {   /* 징글벨 1절 + 후렴 (J. Pierpont 1857, 저작권 끝남) — 모닥불 노래처럼 필드 곡을 끄고 campMus 로 */
  const SONG = [[67,2],[76,2],[74,2],[72,2],[67,6],[67,1],[67,1],[67,2],[76,2],[74,2],[72,2],[69,8],[69,2],[77,2],[76,2],[74,2],[71,8],[79,2],[79,2],[77,2],[74,2],[76,8],
    [67,2],[76,2],[74,2],[72,2],[67,8],[67,2],[76,2],[74,2],[72,2],[69,6],[69,2],[69,2],[77,2],[76,2],[74,2],[79,2],[79,2],[79,2],[79,2],[81,2],[79,2],[77,2],[74,2],[72,8],
    [76,2],[76,2],[76,4],[76,2],[76,2],[76,4],[76,2],[79,2],[72,3],[74,1],[76,8],[77,2],[77,2],[77,3],[77,1],[77,2],[76,2],[76,2],[76,1],[76,1],[76,2],[74,2],[74,2],[76,2],[74,4],[79,4],
    [76,2],[76,2],[76,4],[76,2],[76,2],[76,4],[76,2],[79,2],[72,3],[74,1],[76,8],[77,2],[77,2],[77,3],[77,1],[77,2],[76,2],[76,2],[76,1],[76,1],[79,2],[79,2],[77,2],[74,2],[72,8]];
  const F = []; for (const [n, l] of SONG) { F.push(n); for (let i = 1; i < l; i++) F.push(-1); } const ld = []; for (let i = 0; i < F.length; i += 8) ld.push(F.slice(i, i + 8));
  const RT = { C: 48, Am: 45, F: 41, G: 43, D: 50 };
  return { vol: .9, e8: () => .17, song: SONG, ch: ['C','C','C','Am','F','G','G','C','C','C','C','Am','F','G','G','C','C','C','C','C','F','C','D','G','C','C','C','C','F','C','G','C'], ld,
    play(s, { b, t, e8, n, len, r }) { const R = RT[r] || 48; if (n > 0) { s.note(NOTE(n), t, e8 * len * .88, 'square', .04); s.note(NOTE(n - 12), t, e8 * len * .88, 'triangle', .045); }
      if (b === 0) s.note(NOTE(R), t, e8 * 3.6, 'triangle', .08); if (b === 4) s.note(NOTE(R + 7), t, e8 * 3.6, 'triangle', .07); if (b % 2) s.hit(t, .04, .02, 6000); } }; }
const XT_HALO = { 1: [255, 120, 120], 2: [255, 230, 120], 3: [120, 210, 255], 4: [255, 150, 230] };
const xtEls = () => [...itemsEl.querySelectorAll('.prop.sc')].filter(e => e.LV?.[0] === 'xmas-tree');
function xtDraw(e, now, on) { const A = LAYOUT.scArt['xmas-tree']; if (!A?.xb) return; let c = e.querySelector(':scope>.xtw'); const W = A.px[0].length, H = A.px.length;
  if (!c) { c = document.createElement('canvas'); c.className = 'xtw'; c.width = W; c.height = H; const sg = document.createElement('i'); sg.className = 'xtsg'; const sx = A.xs.reduce((a, p) => a + p[0], 0) / A.xs.length, sy = A.xs.reduce((a, p) => a + p[1], 0) / A.xs.length; sg.style.left = ((sx + .5) / W * 100).toFixed(1) + '%'; sg.style.top = ((sy + .5) / H * 100).toFixed(1) + '%'; e.append(c, sg); }
  const fx = e.XTF, g = c.getContext('2d'); g.clearRect(0, 0, W, H); e.classList.toggle('xtfx', !!fx); if (!on && !fx) return;
  if (fx === 'flick' && Math.floor(now / 70) % 2) return;
  if (fx === 'all' || fx === 'flick') { for (const [x, y, k] of A.xb) { const [r, gg, bb] = XT_HALO[k]; g.fillStyle = `rgba(${r},${gg},${bb},.45)`; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = '#fff'; g.fillRect(x, y, 1, 1); } for (const [x, y] of A.xs) { g.fillStyle = '#fffbe6'; g.fillRect(x, y, 1, 1); } return; }
  const cyc = fx === 'beat' ? (e.XTB | 0) % 4 : Math.floor(now / 520) % 4;
  A.xb.forEach(([x, y, k], i) => { const hi = k - 1 === cyc || (Math.floor(now / 260 + i * 1.7) % 7 === 0), [r, gg, bb] = XT_HALO[k]; if (!hi) return; g.fillStyle = `rgba(${r},${gg},${bb},.4)`; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = '#fff'; g.fillRect(x, y, 1, 1); });
  const sp = (Math.sin(now / 700) + 1) / 2; for (const [x, y] of A.xs) { g.fillStyle = `rgba(255,${236 + sp * 15 | 0},${150 + sp * 80 | 0},1)`; g.fillRect(x, y, 1, 1); } }

/* ── 트리 상호작용 (소품 놀이로 트리에 온 포켓몬이 시작, 한 번에 하나) ── */
const xmK = G => G.W / 94;   /* 트리 그림 47칸 × 2px = 94 기준 크기 */
const xmFreeMon = o => S.mons.includes(o) && awake(o) && !o.held && !o.pin && !o.pet && !o.camp && !o.ride && !o.perch && !o.scp && !o.hidden && !o.evolving && !o.fnt && !o.propSit && !o.follow && !o.land && T(o).mv !== 'swim' && (o.state === 'idle' || (o.state === 'move' && (!o.goal || o.goal.kind === 'wander')));
const xmOk = o => S.mons.includes(o) && !o.held && o.state === 'special' && o.special === 'xmt';
const xmAn = (o, n) => { const P = SPRITES[o.sk || o.form]; return !!P?.a?.[n] && isPmd(o.form); };
function xmLoop(o, L) { const n = [].concat(L).find(x => xmAn(o, x)); if (n) { o.anOv = n; o.anOvT = performance.now() + 220; } }
function xmFr(sc, ms, fn) { return new Promise(ok => { const t0 = performance.now(); const st = n => { if (sc.dead) return ok(false); const t = n - t0, p = Math.min(1, t / ms); try { fn(p, t); } catch (e) { sc.dead = 1; return ok(false); } if (sc.dead) return ok(false); p < 1 ? requestAnimationFrame(st) : ok(true); }; requestAnimationFrame(st); }); }
function xmJoin(o, sc, i) { o.goal = null; o.wp = null; o.propSit = false; setState(o, 'special', 30); o.special = 'xmt'; o.xmS = { sc, i }; }
function xmEnd(o, idle) { o.xmS = null; if (o.special === 'xmt') o.special = null; o.xl = 0; o.anOv = null; o.zAdd = 0; if (S.mons.includes(o) && o.state === 'special') setState(o, 'idle', idle ?? rnd(2, 4)); }
function xmTickSp(m) { const X = m.xmS; if (!X || X.sc.dead || m.held) { if (X && m === X.sc.lead) X.sc.dead = 1; return xmEnd(m); } m.t = 30; }
function xmArrive(m, g) { const sc = g.sc; m.goal = null; if (!sc || sc.dead || sc.ph !== 'gather') return think(m); xmJoin(m, sc, g.i); faceTo(m, sc.G.cx); sc.mem.push(m); }
function xmStop(sc) { if (!sc || sc.done) return; sc.done = 1; sc.dead = 1; const e = sc.G.el; if (e) { e.XTF = null; e.style.transform = ''; e.style.transformOrigin = ''; } if (sc.mus) { sc.mus = 0; campBgm(false); } for (const o of S.mons) if (o.xmS?.sc === sc) xmEnd(o); for (const o of S.mons) if (o.goal?.kind === 'xmt' && o.goal.sc === sc) { o.goal = null; think(o); } if (XM_RUN === sc) XM_RUN = null; XM_CD = performance.now() + 25000; }
function xmGo(sc, o, x, y, v = 70) { x = clamp(x, XL + 20, XR - 20); y = clamp(y, MIN_Y, MAX_Y); const x0 = o.x, y0 = o.y, d = Math.hypot(x - x0, y - y0); if (d < 3) return Promise.resolve(true); if (Math.abs(x - x0) > 1) o.face = x > x0 ? -1 : 1;
  return xmFr(sc, d / v * 1000, p => { if (!xmOk(o)) { if (o === sc.lead) sc.dead = 1; return; } o.x = x0 + (x - x0) * p; o.y = y0 + (y - y0) * p; xmLoop(o, 'Walk'); }); }
function xmKinds(m) { const ty = tyOf(m).map(t => TYPE_KO[t]), L = [];
  if (ty.includes('전기')) L.push(['zap', 3]);
  if (winged(m) && !isBig(m)) L.push(['star', 3]);
  if (isSmall(m)) L.push(['nap', 2]);
  if (xmAn(m, 'Attack') && !isBig(m)) L.push(['shake', 2]);
  const fr = S.mons.filter(o => o !== m && xmFreeMon(o) && dist(o, m) < 320);
  if (fr.length >= 2 && !sceneOn(m) && !CAMP && !MOONG && !campMus.on) L.push(['carol', 4]);
  return L; }
/* propReactIn 이 부름: 트리에 온 포켓몬이 장면을 시작하면 true (아니면 원래 소품 구경) */
function xmProp(m, p, r) { if (XM_RUN || performance.now() < XM_CD || document.body.classList.contains('mapEdit') || document.body.classList.contains('visiting') || inGym()) return false; const G = scGeo(r); if (!G?.el) return false;
  const L = xmKinds(m); if (!L.length) return false; let q = Math.random() * L.reduce((a, b) => a + b[1], 0), k = L[0][0]; for (const [n, w] of L) if ((q -= w) <= 0) { k = n; break; }
  const sc = { k, r, G, lead: m, mem: [m], ph: 'go', t0: performance.now() }; XM_RUN = sc; xmJoin(m, sc, 0); faceTo(m, G.cx);
  XM_SC[k](sc).catch(() => {}).finally(() => xmStop(sc)); return true; }
const xmTop = o => o.y - (o.h || 40) - (o.xl || 0) - 4;
function xmSnow(x, y, y1) { const e = document.createElement('i'); e.className = 'xsn'; fxEl.appendChild(e); const vx = rnd(-15, 15), d = rnd(500, 1000), t0 = performance.now(); const st = n => { const p = Math.min(1, (n - t0) / d); e.style.transform = `translate(${(x + vx * p).toFixed(1)}px,${(y + (y1 - y) * p).toFixed(1)}px)`; e.style.opacity = p > .8 ? ((1 - p) * 5).toFixed(2) : '1'; p < 1 ? requestAnimationFrame(st) : e.remove(); }; requestAnimationFrame(st); }
function xmBulb(G, i) { const A = G.A, b = A.xb[i % A.xb.length]; return { x: G.l + (b[0] + .5) * G.kx, y: G.t + (b[1] + .5) * G.ky + 5, w: 10, h: 10, lift: 0 }; }
const xmLog = (L, h) => log(h, L.filter(o => S.mons.includes(o)));
const XM_SC = {
  /* ① 셋~넷이 트리 앞 반원에 모여 징글벨 1절+후렴(약 44초)을 부르며 음마다 번갈아 깡충, 밤엔 전구가 박자에 맞춰 반짝 */
  async carol(sc) { const G = sc.G, k = xmK(G), TX = G.cx, TY = G.gy, m = sc.lead, side = m.x < TX ? -1 : 1;
    const SP = [[-75, -8], [-49, 16], [-13, 28], [73, -8]].map(([dx, dy]) => ({ x: clamp(TX + dx * k * side * -1, XL + 24, XR - 24), y: clamp(TY + dy * k, MIN_Y, MAX_Y) }));
    const fr = S.mons.filter(o => o !== m && xmFreeMon(o) && dist(o, m) < 320).sort((a, b) => dist(a, m) - dist(b, m)).slice(0, 3);
    sc.ph = 'gather'; fr.forEach((o, i) => moveTo(o, SP[i + 1], { kind: 'xmt', sc, i: i + 1 }));
    xmLog([m], `트리 앞으로 포켓몬들이 하나둘 모여든다.`);
    await xmGo(sc, m, SP[0].x, SP[0].y, 60); if (sc.dead) return; faceTo(m, TX);
    let rq = 0; await xmFr(sc, 9000, (p, t) => { if (!xmOk(m)) sc.dead = 1; xmLoop(m, 'Idle'); if (t > rq) { rq = t + 1000; fr.forEach((o, i) => { if (!sc.mem.includes(o) && o.goal?.kind !== 'xmt' && xmFreeMon(o)) moveTo(o, SP[i + 1], { kind: 'xmt', sc, i: i + 1 }); }); }   /* 가다가 딴 데로 샌 친구는 다시 부름 */ if (sc.mem.length >= fr.length + 1 || (sc.mem.length >= 3 && !S.mons.some(o => o.goal?.kind === 'xmt' && o.goal.sc === sc && o.state === 'move'))) sc.ph = 'sing'; if (sc.ph === 'sing') throw 0; }).catch(() => {});
    sc.dead = 0; sc.ph = 'sing'; for (const o of S.mons) if (o.goal?.kind === 'xmt' && o.goal.sc === sc) { o.goal = null; think(o); }
    const L = sc.mem.filter(xmOk); if (L.length < 3) { if (xmOk(m)) emote(m, '…', '', 1.6, 'xm-carol'); return; }
    L.forEach(o => faceTo(o, TX)); emote(L[0], '!', '', .8, 'xm-carol');
    xmLog(L, `${J(L[0], '과/와')} 친구들이 트리를 둘러싸고 캐롤을 부르기 시작했다!`); const e = G.el;
    const SONG = xmJingle().song, ON = []; let acc = 0; for (const [, l] of SONG) { ON.push(acc); acc += l; } const U = .17;
    sc.mus = campBgm(true, 'jingle') ? 1 : 0; const TOT = sc.mus ? acc * U * 1000 + 300 : 20000; let ni = -1, ch = 0;
    await xmFr(sc, TOT, (p, t) => { if (!xmOk(L[0])) { sc.dead = 1; return; } const ev = (t - 80) / 1000 / U;
      while (ni + 1 < ON.length && ON[ni + 1] <= ev) { ni++; if (e) e.XTB = ni; L.forEach((o, i) => { if (!xmOk(o)) return; if ((ni + i) % 2 === 0) { if (!playOnce(o, 'Hop')) anim(o, 'hop'); } if ((ni + i) % 3 === 0) particle(o.x - 4, xmTop(o), 'note', pick(['♪', '♫'])); }); }
      if (e) e.XTF = document.body.classList.contains('lamps') ? 'beat' : null; if (ni >= 46 && !ch && sc.mus) { ch = 1; xmLog(L, '후렴이다! 다 같이 <b>징글벨~ 징글벨~</b>'); } });
    if (sc.mus) { sc.mus = 0; campBgm(false); } if (e) e.XTF = null; const Q = L.filter(xmOk); if (!Q.length) return;
    Q.forEach((o, i) => { setTimeout(() => S.mons.includes(o) && emote(o, '♥', 'heart', 1.6, 'xm-carol'), i * 120); o.joy = clamp((o.joy ?? 60) + 8); }); for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) addRel(Q[i], Q[j], 2);
    xmLog(Q, `${NL(Q, '이/가')} 트리 앞에 모여 다 같이 캐롤을 불렀다. ${document.body.classList.contains('lamps') ? '전구가 노래에 맞춰 반짝였다.' : '노랫소리에 가지 위 눈이 살랑 흔들렸다.'}`); await xmFr(sc, 1400, () => {}); },
  /* ② 전기 타입: 트리 옆에서 전기를 모아 전구에 흘림 → 빠르게 깜빡이다 낮에도 환하게 다 켜짐 */
  async zap(sc) { const G = sc.G, k = xmK(G), m = sc.lead, side = m.x < G.cx ? -1 : 1, x = G.cx + side * 58 * k, y = G.gy + 6 * k, e = G.el;
    await xmGo(sc, m, x, y); if (sc.dead) return; faceTo(m, G.cx); emote(m, '!', '', .9, 'xm-zap'); await xmFr(sc, 450, () => xmLoop(m, 'Idle')); if (sc.dead) return;
    xmLog([m], `${J(m, '이/가')} 트리 옆에서 볼을 찌릿찌릿 모은다.`); if (e) e.XTF = 'flick'; let nb = 0, ns = 0;
    await xmFr(sc, 1500, (p, t) => { if (!xmOk(m)) { sc.dead = 1; return; } xmLoop(m, ['Charge', 'SpAttack', 'Shoot', 'Attack']); if (t > nb) { nb = t + 80; zapBolt(m, xmBulb(G, (Math.random() * 99) | 0), Math.random() < .5); } if (t > ns) { ns = t + 320; sfx('zap'); } }); if (sc.dead) return;
    if (e) e.XTF = 'all'; sfx('gaUp', 2); for (let i = 0; i < 8; i++) particle(G.cx + rnd(-G.W * .4, G.W * .4), G.t + G.H * rnd(.1, .8), 'spark', '✦');
    xmLog([m], pick([`${J(m, '이/가')} 트리 전구에 전기를 찌릿 흘려 불을 환하게 켰다!`, `${J(m, '이/가')} 전기를 너무 많이 보내 전구가 번쩍번쩍 깜빡였다.`]));
    await xmFr(sc, 2400, () => xmLoop(m, 'Idle')); if (!sc.dead) emote(m, '♪', 'note', 1.4, 'xm-zap'); m.joy = clamp((m.joy ?? 60) + 6); await xmFr(sc, 1500, () => {}); },
  /* ③ 날개 있는 포켓몬: 꼭대기 별 옆으로 날아올라 날개로 별을 반짝반짝 닦음 */
  async star(sc) { const G = sc.G, k = xmK(G), m = sc.lead, side = m.x < G.cx ? -1 : 1, A = G.A, sy = A.xs.reduce((a, q) => a + q[1], 0) / A.xs.length, sxp = G.l + (A.xs.reduce((a, q) => a + q[0], 0) / A.xs.length + .5) * G.kx, x = sxp + side * 22 * k, y = G.gy + 4, zz = G.H - sy * G.ky - (m.h || 40) * .35, e = G.el;
    const x0 = m.x, y0 = m.y; let st = 0;
    await xmFr(sc, 1700, p => { if (!xmOk(m)) { sc.dead = 1; return; } const q = p * p * (3 - 2 * p); m.x = x0 + (x - x0) * q; m.y = y0 + (y - y0) * q; m.xl = zz * q + Math.sin(p * Math.PI) * 12; if (Math.abs(x - x0) > 1) m.face = x > x0 ? -1 : 1; xmLoop(m, ['FlapAround', 'Hover', 'Walk']); }); if (sc.dead) return;
    faceTo(m, sxp); xmLog([m], `${J(m, '이/가')} 트리 꼭대기 별 옆으로 날아올랐다.`);
    await xmFr(sc, 1800, (p, t) => { if (!xmOk(m)) { sc.dead = 1; return; } m.xl = zz + Math.sin(t / 160) * 2; xmLoop(m, ['Attack', 'Walk']); if (t > st) { st = t + 220; particle(sxp + rnd(-7, 7), G.t + sy * G.ky + rnd(-6, 8), 'spark', '✦'); } }); if (sc.dead) return;
    if (e) e.XTF = 'star'; sfx('newdex'); xmLog([m], pick([`${J(m, '이/가')} 트리 꼭대기 별을 날개로 반짝반짝 닦았다.`, `${J(m, '이/가')} 꼭대기 별 옆을 맴돌며 별빛을 쬐었다.`]));
    await xmFr(sc, 1300, (p, t) => { m.xl = zz + Math.sin(t / 160) * 2; xmLoop(m, 'Walk'); }); if (!sc.dead) emote(m, '♪', 'note', 1.2, 'xm-star');
    const x1 = clamp(x + side * 60, XL + 24, XR - 24), y1 = clamp(y + 20, MIN_Y, MAX_Y); await xmFr(sc, 1500, p => { m.x = x + (x1 - x) * p; m.y = y + (y1 - y) * p; m.xl = zz * (1 - p * p); m.face = x1 > x ? -1 : 1; xmLoop(m, ['FlapAround', 'Hover', 'Walk']); });
    if (e) e.XTF = null; m.xl = 0; m.joy = clamp((m.joy ?? 60) + 6); },
  /* ④ 트리 밀어 흔들기 — 소품 밀기 물리 그대로 (공격 그림 한 번 + 쉬는 박자 Tc = max(공격+.3, 1.7초), 때리는 칸에서 밀어 반대쪽 끝까지, 앞 35% 빠르게·천천히 돌아옴, 그만 밀면 잦아듦), 밀 때마다 눈 우수수 → 마지막에 머리 위로 눈벼락 */
  async shake(sc) { const G = sc.G, k = xmK(G), m = sc.lead, side = m.x < G.cx ? -1 : 1, x = G.cx + side * (G.W * .28 + (m.w || 40) * .3), y = G.gy + 3, e = G.el;
    await xmGo(sc, m, x, y); if (sc.dead || !e) return; faceTo(m, G.cx);
    const a = SPRITES[m.sk || m.form].a.Attack, d = a[6], sum = n => d.slice(0, n).reduce((s, v) => s + v, 0) / 60, L = sum(d.length), hT = sum(Math.min(d.length - 1, a[7] ?? d.length >> 1)), Tc = Math.max(L + .3, 1.7), N = 3, AMP = .1, sd = -side;
    xmLog([m], `${J(m, '이/가')} 트리를 힘껏 밀어 흔든다!`); let PA = null, hitK = -1, kk = -1, dump = 0; e.style.transformOrigin = '50% 100%';
    await xmFr(sc, (N * Tc + 3) * 1000, (p, tm) => { if (!xmOk(m)) { sc.dead = 1; return; } const te = tm / 1000, kc = Math.floor(te / Tc), c = te - kc * Tc, now = performance.now();
      if (kc < N) { if (kc !== kk) { kk = kc; playOnce(m, 'Attack'); } if (c >= hT && hitK !== kc) { hitK = kc; PA = { t: now - (c - hT) * 1000, f: kc === 0 }; sfx('knock'); for (let i = 0; i < 10 + kc * 6; i++) setTimeout(() => xmSnow(G.cx + rnd(-G.W * .4, G.W * .4), G.t + G.H * rnd(.05, .7), G.gy - rnd(-6, 8)), i * 30); } }
      else if (!dump && te > N * Tc + .35) { dump = 1; for (let i = 0; i < 18; i++) setTimeout(() => xmSnow(m.x + rnd(-14, 14), xmTop(m) - 40, xmTop(m) + 14), i * 35); setTimeout(() => { if (!xmOk(m)) return; playOnce(m, 'Hurt'); emote(m, '!?', '', 1.3, 'xm-shake'); sfx('pop'); xmLog([m], pick([`${J(m, '이/가')} 트리를 밀었다가 머리 위로 눈벼락을 맞았다.`, `${J(m, '이/가')} 트리를 흔들어 가지 위 눈을 우수수 떨어뜨렸다.`])); }, 450); }
      if (PA) { const h = (now - PA.t) / 1000, ang = sd * AMP * pushCurve(Math.min(h, Tc) / Tc, PA.f) * (h > Tc ? Math.cos(3 * (h - Tc)) * Math.exp(-1.1 * (h - Tc)) : 1); e.style.transform = `translate(-50%,-100%) rotate(${ang.toFixed(4)}rad)`; } });
    e.style.transform = ''; e.style.transformOrigin = ''; m.joy = clamp((m.joy ?? 60) + 5); },
  /* ⑤ 작은 포켓몬: 트리 밑동 옆에 몸을 말고 낮잠 (밤엔 불빛 아래) */
  async nap(sc) { const G = sc.G, k = xmK(G), m = sc.lead, side = m.x < G.cx ? -1 : 1, x = G.cx + side * 22 * k, y = G.gy + 2;
    await xmGo(sc, m, x, y, 50); if (sc.dead) return; faceTo(m, G.cx); emote(m, '…', '', 1, 'xm-nap'); await xmFr(sc, 900, () => xmLoop(m, 'Idle')); if (sc.dead || !xmOk(m)) return;
    xmLog([m], document.body.classList.contains('lamps') ? `${J(m, '이/가')} 트리 불빛 아래 몸을 말고 새근새근 잠들었다.` : `${J(m, '이/가')} 트리 밑동에 기대 몸을 말고 꾸벅꾸벅 존다.`);
    xmEnd(m); sleep(m, false); } };

/* ── 딜리버드 선물 배달 (12/24 트리 · 12/25 서늘한 레어 알): 날아와 상자를 놓고 손 흔들고 날아감. 상자는 열 때까지 필드에 남음 ── */
const XG_BOX = '/*@BOX@*/';
const XG_GIFT = { 24: { fc: '#ff6a78', n: '크리스마스 트리', j: '를', s: '전구가 반짝이는 크리스마스 트리예요. 가방 필드 소품에 넣어 두었어요. 맵 편집에서 놓아 보세요!' }, 25: { fc: '#5ab4ff', n: '서늘한 레어 알', j: '을', s: '얼음 타입 포켓몬이 들어 있는 레어 알이에요. 알 가방에 넣어 두었어요.' } };
function dlbDay() { const k = evKst(); return evActive('dlb').length && k.slice(5, 7) === '12' ? +k.slice(8, 10) : 0; }
function dlbFieldOk() { const b = document.body.classList; return !VISIT && !fieldCovered() && !inGym() && !tutOn && !b.contains('inTitle') && !b.contains('visiting') && !b.contains('mapEdit') && !document.hidden && !document.querySelector('.noti:not([hidden]):not(#frMax),.ev26w,.xgo,.sheet:not([hidden]):not(.off)'); }
function dlbSpot() { const m0 = S.mons.find(o => T(o).mv === 'walk') || S.mons[0], d = { x: 0, y: 0, w: 36, h: 36, lift: 0 };
  for (let i = 0; i < 40; i++) { const p = { x: rnd(XL + 80, XR - 80), y: rnd(MIN_Y + 60, MAX_Y - 50) }; if (pondVal(p.x, p.y) < 1.25 || behindTree(p.x, p.y) || scBehind(p.x, p.y) || inHud(d, p.x, p.y)) continue; if (HB && m0 && !hbOk(m0, p.x, p.y)) continue; return p; }
  return m0 ? freeSpot(m0, { x: (XL + XR) / 2, y: (MIN_Y + MAX_Y) / 2 }, d) : { x: (XL + XR) / 2, y: (MIN_Y + MAX_Y) / 2 }; }
function dlbBoxes() { const D = S.dlb; if (!D?.a) return; const items = itemsEl; for (const k of Object.keys(D.a)) { if (D.g?.[k]) continue; if (items.querySelector(`.xgbox[data-k="${k}"]`)) continue; const p = D.a[k];
  const b = document.createElement('button'); b.type = 'button'; b.className = 'xgbox idle'; b.dataset.k = k; b.setAttribute('aria-label', '선물 상자'); b.innerHTML = `<img src="${XG_BOX}" alt=""><i></i><i></i>`; b.style.left = p.x + 'px'; b.style.top = p.y + 'px'; b.style.zIndex = Math.round(p.y);
  for (const ev of ['pointerdown', 'pointerup', 'touchstart']) b.addEventListener(ev, e => e.stopPropagation()); b.addEventListener('click', e => { e.stopPropagation(); xgOpen(k, b); }); items.appendChild(b); } }
async function dlbFly(day) { if (DLB_RUN) return; DLB_RUN = 1; const k = evKst();   /* 경완 '딜리버리 연출 나올 땐 끝날 때까지 화면 잠그기' (v29.11): 날아와 상자 놓고 날아갈 때까지 터치를 막는 투명 판 */
  const lk = document.createElement('div'); lk.className = 'xdlk'; for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'click', 'wheel']) lk.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); }, { passive: false }); document.body.appendChild(lk);
  try { await ensureSprite(225); const P = SPRITES[225]; if (!P?.a?.Walk) return; await padAtlas(225); const im = new Image(); await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = P.i; });
    /* 경완 '딜리버드 선물 배달 딜리버드 스프라이트 잘리고 확대됨' (v29.39): 필드 아틀라스는 padAtlas 가 프레임 사이 틈(P.G)을 넣고 크게 보이는 종은 Scale2x 로 두 배 그림이라, 틈·배율 없이 자르면 옆 칸·일부만 잘려 크게 보였음 → 틈 G·그림 배율 RS 로 자르고, 크기는 필드 포켓몬과 같은 scaleOf(225) */
    const G = +P.G || 0, AW = Math.max(...Object.values(P.a).map(a => a[3] * (a[1] + G))), RS = Math.max(1, Math.round(im.naturalWidth / AW)), S2 = scaleOf(225), U = ['Walk', 'Hop', 'Attack'].map(n => P.a[n] || P.a.Idle);
    const CW = Math.ceil(Math.max(...U.map(a => a[1])) * S2) + 8, CH = Math.ceil(Math.max(...U.map(a => a[2])) * S2) + 8, c = document.createElement('canvas'), sh = document.createElement('i'); c.className = 'xdlb'; c.width = CW; c.height = CH; c.style.width = CW + 'px'; c.style.height = CH + 'px'; sh.className = 'xdlbs'; fxEl.append(sh, c); const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const draw = (an, t, x, y, z, flip) => { const A = P.a[an] || P.a.Idle, dur = A[6], tot = dur.reduce((a, b) => a + b, 0), tk = Math.floor(t / (1000 / 60)) % tot; let f = 0, acc = 0; for (; f < dur.length; f++) { acc += dur[f]; if (tk < acc) break; } f = Math.min(f, A[3] - 1);
      const dx = (CW - A[1] * S2) / 2, dy = CH - A[2] * S2 - 4; g.clearRect(0, 0, CW, CH); g.save(); if (flip) { g.translate(CW, 0); g.scale(-1, 1); } g.drawImage(im, f * (A[1] + G) * RS, A[0] * RS, A[1] * RS, A[2] * RS, dx, dy, A[1] * S2, A[2] * S2); g.restore();
      c.style.transform = `translate(${(x - CW / 2).toFixed(1)}px,${(y - CH + 4 - z - (+P.fy || 0)).toFixed(1)}px)`; sh.style.transform = `translate(${(x - 13).toFixed(1)}px,${(y - 4).toFixed(1)}px)`; sh.style.opacity = Math.max(.2, 1 - z / 120).toFixed(2); c.style.filter = document.body.classList.contains('nite') ? 'brightness(.62) saturate(.85)' : ''; };
    const tw = (ms, fn) => new Promise(ok => { const t0 = performance.now(); const st = n => { const p = Math.min(1, (n - t0) / ms); fn(p, n - t0); p < 1 ? requestAnimationFrame(st) : ok(); }; requestAnimationFrame(st); }), ease = p => 1 - (1 - p) * (1 - p);
    const q = dlbSpot(), X1 = q.x + 20, Y1 = q.y, X0 = XR + 70, Y0 = Y1 - 110;
    log('어디선가 <b>딜리버드</b>가 날아온다!', [], true);
    await tw(1900, (p, t) => { const e = ease(p); draw('Walk', t, X0 + (X1 - X0) * e, Y0 + (Y1 - Y0) * e, 70 * (1 - e) + Math.sin(e * Math.PI) * 24, 0); });
    await tw(500, (p, t) => draw('Hop', t, X1, Y1, 0, 0)); await tw(700, (p, t) => draw('Attack', t, X1, Y1, 0, 0));
    (S.dlb ||= { a: {}, g: {} }).a ||= {}; S.dlb.a[k] = { x: Math.round(X1 - 36), y: Math.round(Y1 + 6), d: day }; save(); dlbBoxes(); const bx = itemsEl.querySelector(`.xgbox[data-k="${k}"]`); if (bx) { bx.classList.remove('idle'); bx.classList.add('drop'); setTimeout(() => { bx.classList.remove('drop'); bx.classList.add('idle'); }, 560); }
    sfx('pickup'); log('<b>딜리버드</b>가 선물 상자를 내려놓았다!', [], true);
    const bb = document.createElement('i'); bb.className = 'xdlbb'; bb.textContent = '♪'; bb.style.transform = `translate(${X1}px,${Y1 - 50}px) translate(-50%,-100%)`; fxEl.appendChild(bb);
    await tw(1700, (p, t) => draw('Hop', t, X1, Y1, 0, 0)); bb.remove(); log('<b>딜리버드</b>는 손을 흔들며 날아갔다. 메리 크리스마스!', [], true);
    await tw(1800, (p, t) => { const e = p * p; draw('Walk', t, X1 + (XR + 80 - X1) * e, Y1 + (Y1 - 120 - Y1) * e, 90 * e, 1); }); c.remove(); sh.remove();
  } catch (e) {} finally { lk.remove(); DLB_RUN = 0; try { notiSoon(400); } catch (e) {} } }
/* 상자 열기: 화면 어둡게 → 상자가 가운데로 커지며 → 알 뽑기처럼 단계 흔들림(1단계 흔들 → 2단계 색 번쩍) → 뚜껑 팡 → 선물 (받기 버튼으로만 닫힘) */
async function xgOpen(k, b) { if (document.querySelector('.xgo') || !S.dlb?.a?.[k] || S.dlb.g?.[k]) return; const day = S.dlb.a[k].d || +k.slice(8, 10), G = XG_GIFT[day] || XG_GIFT[25]; sfx('hop'); haptic(0);
  const r = b.getBoundingClientRect(), bx = r.left + r.width / 2, by = r.top + r.height / 2; b.style.visibility = 'hidden';
  const o = document.createElement('div'); o.className = 'xgo'; o.style.setProperty('--fc', G.fc); o.innerHTML = `<i class="xgo-dim"></i><i class="xgo-au"></i><i class="xgo-fl"></i><i class="xgo-rg"></i><div class="xgo-ob"><i class="lid" style="background-image:url(${XG_BOX})"></i><i class="bod" style="background-image:url(${XG_BOX})"></i></div>`; document.body.appendChild(o);
  const $o = s => o.querySelector(s), ob = $o('.xgo-ob'), au = $o('.xgo-au'), fl = $o('.xgo-fl'), rg = $o('.xgo-rg'), CX = innerWidth / 2, CY = innerHeight * .44; o.style.setProperty('--cx', CX + 'px'); o.style.setProperty('--cy', CY + 'px'); requestAnimationFrame(() => $o('.xgo-dim').classList.add('on'));
  const tw = (ms, fn) => new Promise(ok => { const t0 = performance.now(); const st = n => { const p = Math.min(1, (n - t0) / ms); fn(p, n - t0); p < 1 ? requestAnimationFrame(st) : ok(); }; requestAnimationFrame(st); }), ease = p => 1 - (1 - p) * (1 - p), zz = Math.min(3, innerWidth / 130);
  await tw(520, p => { const q = ease(p); ob.style.left = bx + (CX - bx) * q + 'px'; ob.style.top = by + (CY - by) * q - Math.sin(q * Math.PI) * 40 + 'px'; ob.style.transform = `translate(-50%,-50%) scale(${(1 + (zz - 1) * q).toFixed(3)})`; });
  const ST = [null, { a: 3, x: 0, k: 1, iv: 130, ms: 900, hp: 1 }, { a: 5, x: 2, k: 1.5, iv: 105, ms: 1500, hp: 1, au: .6 }];   /* 알 뽑기 GA_ST 와 같은 값 */
  const flash = () => { for (const e of [fl, rg]) { e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); } };
  for (let i = 1; i < ST.length; i++) { const s = ST[i]; if (s.au) { au.style.opacity = s.au; flash(); sfx('gaUp', i); haptic(2); } else haptic(1); let n = 0; const t0 = performance.now();
    await new Promise(ok => { const tk = () => { const d = n % 2 ? 1 : -1; ob.style.transform = `translate(-50%,-50%) translate(${d * s.x * zz}px,${-(n % 3 === 0 ? 3 * s.k * zz : 0)}px) scale(${zz}) rotate(${d * s.a}deg)`; sfx('gaRat', i); if (n % 2) haptic(s.hp); n++; if (performance.now() - t0 < s.ms) setTimeout(tk, s.iv); else ok(); }; tk(); }); }
  ob.style.transform = `translate(-50%,-50%) scale(${zz * 1.12},${zz * .86})`; await new Promise(r => setTimeout(r, 140)); ob.style.transform = `translate(-50%,-50%) scale(${zz * .94},${zz * 1.08})`;
  const lid = $o('.lid'), bod = $o('.bod'); sfx('pop'); haptic(2); flash(); au.style.opacity = 1; xgBurst(o, CX, CY - 20, day);
  tw(650, p => { lid.style.transform = `translate(${p * 44 / zz}px,${(-p * 120 + p * p * 90) / zz}px) rotate(${p * 38}deg)`; lid.style.opacity = p > .7 ? (1 - p) / .3 : 1; }); await tw(380, p => { bod.style.opacity = 1 - p; bod.style.transform = `translateY(${p * 20 / zz}px)`; });
  const rv = document.createElement('div'); rv.className = 'xgo-rv in'; if (day === 24) { const I = scImg('xmas-tree'); rv.innerHTML = I ? `<img src="${I.src}" alt="">` : ''; } else rv.innerHTML = eggHtml(3, '', 15); o.appendChild(rv); sfx('newdex'); haptic(1);
  const rs = document.createElement('div'); rs.className = 'xgo-rs'; rs.innerHTML = `<p class="t"><b>${G.n}</b>${G.j} 받았다!</p><p class="s">${G.s}</p><button type="button" class="xgo-ok">받기</button>`; o.appendChild(rs); setTimeout(() => rs.classList.add('on'), 250);
  rs.querySelector('.xgo-ok').onclick = () => { sfx('tap'); o.remove(); b.remove(); if (!S.dlb?.a?.[k] || S.dlb.g?.[k]) return; (S.dlb.g ||= {})[k] = 1;
    if (day === 24) { fbagAdd('sc:xmas-tree'); log('딜리버드의 선물 <b>크리스마스 트리</b>를 받았다! 가방 필드 소품에 넣어 두었다.', [], true); }
    else { const e = tyEggMk(15, 3, '딜리버드의 선물'); S.bag.push(e); renderBag.sig = ''; log('딜리버드의 선물 <b>서늘한 레어 알</b>을 받았다! 알 가방에 넣어 두었다.', [], true); }
    save(); try { menuDots(); } catch (e) {} }; }
function xgBurst(o, x, y, day) { const C = day === 24 ? ['#ff6a78', '#ffe07a', '#7ad06a', '#fff', '#8fd8ff'] : ['#8fd8ff', '#ffffff', '#5ab4ff', '#d8f0ff'];
  for (let i = 0; i < 26; i++) { const p = document.createElement('i'); p.className = 'xgo-pc'; p.style.background = C[i % C.length]; if (i % 3 === 0) { p.style.width = '4px'; p.style.height = '8px'; } o.appendChild(p);
    const an = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.5, v = 140 + Math.random() * 160, vx = Math.cos(an) * v, vy = Math.sin(an) * v, sp = (Math.random() - .5) * 720, d = 1100 + Math.random() * 400, t0 = performance.now();
    const st = n => { const s = (n - t0) / 1000, q = (n - t0) / d; if (q >= 1) return p.remove(); p.style.transform = `translate(${(x + vx * s).toFixed(1)}px,${(y + vy * s + 260 * s * s).toFixed(1)}px) rotate(${(sp * s).toFixed(0)}deg)`; p.style.opacity = q > .7 ? ((1 - q) / .3).toFixed(2) : '1'; requestAnimationFrame(st); }; requestAnimationFrame(st); } }

/* ── 매 0.1초: 트리 전구 반짝임 · 선물 상자 다시 놓기 · 딜리버드 · 이벤트 알림창 차례 ── */
let evTk = 0;
function evTick() { const now = performance.now(); try { if (!document.hidden) { const on = document.body.classList.contains('lamps'); for (const e of xtEls()) xtDraw(e, now, on); } } catch (e) {}
  if (now - evTk < 2000) return; evTk = now;
  try { atRv(); } catch (e) {}
  try { calMk(); dlbBoxes(); calDot(); if (evDue() && dlbFieldOk() && !notiOpen && !frMaxOpen && $('#news').hidden) notiSoon(300);
    const d = dlbDay(), k = evKst(); if (d && !S.dlb?.a?.[k] && !S.dlb?.g?.[k] && (S.evSn || []).some(id => evActive('dlb').some(e => e.id === id)) && !EV_ON && !DLB_RUN && !notiOpen && !frMaxOpen && now - EV_CL > 5000 && dlbFieldOk() && S.mons.length) dlbFly(d); } catch (e) {} }
function evInit() { const st = document.createElement('style'); st.id = 'ev26css'; st.textContent = EV_CSS; document.head.appendChild(st); calMk(); evLoad(); setInterval(evTick, 100); }
const EV_CSS = `/*@CSS@*/`;
try { evInit(); } catch (e) {}
/*EV26:END*/
