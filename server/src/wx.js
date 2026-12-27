/*
 * 포켓에그 © 2026 flyweb123-code. 무단 사용·복제·수정·재배포 및 AI 학습·수집 금지 (LICENSE 참고).
 * 포켓몬 관련 권리는 Nintendo·Creatures·GAME FREAK, 외부 자료는 각 권리자에게 있음.
 * 이 코드·자료를 내려받아 활용해서 생기는 모든 법적 책임은 내려받아 활용한 사람에게 있으며, 제작자는 책임지지 않음.
 * Copyright (c) 2026 flyweb123-code. No unauthorized use, copying, modification, redistribution or AI training/scraping.
 * Anyone who downloads and uses this code or material bears all legal responsibility for that use; the author accepts no liability.
 */
// 국내 실제 날씨 (경완 2026-12-27 '지금 실제 날씨 눈 오는데 왜 게임에 적용 안되지?' → '국내 날씨 받아올 순 없나?')
// 기상청 단기예보 조회서비스(공공데이터포털)의 초단기실황(관측) + 초단기예보(지금 시각 칸)를 5km 격자마다 10분 저장해 나눠 준다.
// 열쇠는 서버 비밀 KMA_KEY (공공데이터포털 '일반 인증키(Decoding)'). 없거나 국내 밖이면 null → 게임이 Open-Meteo 로 넘어감.
// 답: { pty, t1h, rn1, sky, lgt, code, at } — code 는 게임이 이미 쓰는 WMO 날씨 코드로 바꾼 값 (눈 73·비 61·뇌우 95·흐림 3·맑음 0)

const BASE = 'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/';
const TTL = 600;   // 초. 격자마다 10분

// 위경도 → 기상청 동네예보 격자 (LCC, 기상청 안내서 그대로)
export function kmaGrid(lat, lon) {
  const RE = 6371.00877 / 5.0, DEG = Math.PI / 180, s1 = 30 * DEG, s2 = 60 * DEG, olon = 126 * DEG, olat = 38 * DEG;
  let sn = Math.tan(Math.PI * .25 + s2 * .5) / Math.tan(Math.PI * .25 + s1 * .5); sn = Math.log(Math.cos(s1) / Math.cos(s2)) / Math.log(sn);
  let sf = Math.tan(Math.PI * .25 + s1 * .5); sf = Math.pow(sf, sn) * Math.cos(s1) / sn;
  let ro = Math.tan(Math.PI * .25 + olat * .5); ro = RE * sf / Math.pow(ro, sn);
  let ra = Math.tan(Math.PI * .25 + lat * DEG * .5); ra = RE * sf / Math.pow(ra, sn);
  let th = lon * DEG - olon; if (th > Math.PI) th -= 2 * Math.PI; if (th < -Math.PI) th += 2 * Math.PI; th *= sn;
  return [Math.floor(ra * Math.sin(th) + 43 + .5), Math.floor(ro - ra * Math.cos(th) + 136 + .5)];
}

// KST 기준 발표 시각. 실황은 매시 정각 자료가 40분쯤 나오고, 초단기예보는 매시 30분 자료가 45분쯤 나온다
function baseOf(now, lagMin, mm) {
  const k = new Date(now + 9 * 3600e3 - lagMin * 60e3);
  const d = `${k.getUTCFullYear()}${String(k.getUTCMonth() + 1).padStart(2, '0')}${String(k.getUTCDate()).padStart(2, '0')}`;
  return [d, String(k.getUTCHours()).padStart(2, '0') + mm];
}

async function kmaGet(env, op, nx, ny, d, t) {
  const u = `${BASE}${op}?serviceKey=${encodeURIComponent(env.KMA_KEY)}&pageNo=1&numOfRows=100&dataType=JSON&base_date=${d}&base_time=${t}&nx=${nx}&ny=${ny}`;
  const r = await fetch(u, { cf: { cacheTtl: 0 } }); if (!r.ok) throw new Error('kma ' + r.status);
  const j = await r.json(), it = j?.response?.body?.items?.item;
  if (!Array.isArray(it)) throw new Error('kma ' + (j?.response?.header?.resultCode || '?'));
  return it;
}

// 강수 형태(PTY): 0 없음 · 1 비 · 2 비/눈 · 3 눈 · 5 빗방울 · 6 빗방울눈날림 · 7 눈날림
const SNOWY = p => p === 3 || p === 7, MIXED = p => p === 2 || p === 6, RAINY = p => p === 1 || p === 5;
export function kmaCode(o) {
  const ps = [o.pty, o.fpty].filter(p => p > 0), cold = o.t1h != null && o.t1h <= 1;
  if (ps.some(SNOWY) || (ps.some(MIXED) && cold)) return 73;   // 눈 (비/눈 섞임은 영상 1℃ 아래면 눈으로)
  if (o.lgt > 0 && ps.length) return 95;   // 낙뢰 + 비 = 뇌우
  if (ps.some(p => RAINY(p) || MIXED(p))) return 61;
  return o.sky >= 3 ? 3 : o.sky === 1 ? 0 : 3;   // 하늘: 1 맑음 · 3 구름많음 · 4 흐림 (모르면 흐림)
}

export async function kmaWx(env, la, lo) {
  if (!env.KMA_KEY) return null;
  la = +la; lo = +lo; if (!(la > 32 && la < 39.5 && lo > 124 && lo < 132)) return null;   // 국내만
  const [nx, ny] = kmaGrid(la, lo); if (!(nx >= 1 && nx <= 149 && ny >= 1 && ny <= 253)) return null;
  const cache = caches.default, key = new Request(`https://kma.cache/wx/${nx}/${ny}`);
  const hit = await cache.match(key); if (hit) return hit.json();
  const now = Date.now(), [d1, t1] = baseOf(now, 40, '00'), [d2, t2] = baseOf(now, 45, '30');
  const [nc, fc] = await Promise.allSettled([kmaGet(env, 'getUltraSrtNcst', nx, ny, d1, t1), kmaGet(env, 'getUltraSrtFcst', nx, ny, d2, t2)]);
  if (nc.status !== 'fulfilled' && fc.status !== 'fulfilled') throw new Error('기상청 날씨를 받지 못했어요');
  const o = { pty: 0, t1h: null, rn1: 0, sky: 0, fpty: 0, lgt: 0, nx, ny, at: now };
  if (nc.status === 'fulfilled') for (const i of nc.value) { const v = parseFloat(i.obsrValue); if (i.category === 'PTY') o.pty = v | 0; else if (i.category === 'T1H') o.t1h = v; else if (i.category === 'RN1') o.rn1 = isNaN(v) ? 0 : v; }
  if (fc.status === 'fulfilled') {   // 초단기예보에서 지금 시각에 가장 가까운 칸 (fcstTime HHMM)
    const k = new Date(now + 9 * 3600e3), cur = k.getUTCHours() * 60 + k.getUTCMinutes(); let best = null;
    for (const i of fc.value) { const m = +i.fcstTime.slice(0, 2) * 60 + +i.fcstTime.slice(2); const dd = Math.abs(((m - cur + 1440 + 720) % 1440) - 720); if (!best || dd < best) best = dd; }
    for (const i of fc.value) { const m = +i.fcstTime.slice(0, 2) * 60 + +i.fcstTime.slice(2); if (Math.abs(((m - cur + 1440 + 720) % 1440) - 720) !== best) continue; const v = parseFloat(i.fcstValue);
      if (i.category === 'SKY') o.sky = v | 0; else if (i.category === 'PTY') o.fpty = v | 0; else if (i.category === 'LGT') o.lgt = v || 0; else if (i.category === 'T1H' && o.t1h == null) o.t1h = v; }
  }
  o.code = kmaCode(o);
  await cache.put(key, new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json', 'cache-control': `max-age=${TTL}` } }));
  return o;
}
