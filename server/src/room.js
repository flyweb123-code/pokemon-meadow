/*
 * 포켓에그 © 2026 flyweb123-code. 무단 사용·복제·수정·재배포 및 AI 학습·수집 금지 (LICENSE 참고).
 * 포켓몬 관련 권리는 Nintendo·Creatures·GAME FREAK, 외부 자료는 각 권리자에게 있음.
 * 이 코드·자료를 내려받아 활용해서 생기는 모든 법적 책임은 내려받아 활용한 사람에게 있으며, 제작자는 책임지지 않음.
 * Copyright (c) 2026 flyweb123-code. No unauthorized use, copying, modification, redistribution or AI training/scraping.
 * Anyone who downloads and uses this code or material bears all legal responsibility for that use; the author accepts no liability.
 */
// 친구 필드 놀러가기 (베타, 2026-11-03 경완). 필드(주인 친구 코드)마다 방 하나.
//
// 연결: GET /room/<주인코드>?t=<표>  (WebSocket). 표는 POST /v1 {op:'visitTicket', to} 로 받는다 (2분짜리, 서버 서명).
// 주인 기기가 기준: 포켓몬 위치·필드 모습은 주인만 보내고 방은 손님들에게 전해 준다. 주인이 없으면 마지막 필드(D1 field 표)를 보여 준다.
//
// 받는 말 (손님·주인 → 방)
//   {t:'chat', m}                 채팅 (100글자, 1초에 한 번). 최근 50개는 방에 남는다 (주인이 없을 때 방명록)
//   {t:'tr', x, y, d, w}          내 트레이너 자리 (x,y 필드 좌표, d 방향 0아래 1위 2옆, w 걷는 중, f 왼쪽 보기), pm 데려온 포켓몬, wh 휘슬 횟수 (v27.48)
//   {t:'act', k, u, x, y, th}     손님 → 주인 포켓몬에게 (k pet·wash·feed u=포켓몬 uid / berry x,y 땅에 열매, th = 손님이 본 테마). 주인이 없으면 모아 뒀다가 들어올 때 hi.pend 로 (손님 hi.pend 엔 보여 주기용 k·u·th)
//   {t:'field', d}                주인만: 지금 필드 모습 (문자열 JSON). 방이 기억했다가 새 손님에게
//   {t:'mons', L}                 주인만: 포켓몬 자리 [[uid,x,y,...]] — 손님이 있을 때만 보낸다
//   {t:'ev', e}                   주인만: 그 밖의 일 (손님들에게 그대로)
// 보내는 말 (방 → 모두)
//   {t:'hi', me, own, on, ppl, chat, field, fat, pend, acts}   들어왔을 때 한 번 (on = 주인이 있는지, ppl = 지금 있는 사람, acts = 주인에게만: 손님이 한 일 최근 50개 → 방명록)
//   {t:'join', p} / {t:'leave', c} / {t:'chat', c, n, m, at} / {t:'tr', c, ...} / {t:'act', c, n, k, u} / {t:'mons', L} / {t:'ev', e} / {t:'field', d, at}
//   {t:'own', on}                 주인이 들어오거나 나감

import { pushTo, iGa } from './push.js';
import { maskText } from './nick.js';

// 채팅·방명록 비속어 (2026-11-05 경완): 저장은 원래 글 그대로, 보낼 때 쓴 사람 말고는 * 로 가림
const chatFor = (line, c) => line && line.c !== c && typeof line.m === 'string' ? { ...line, m: maskText(line.m) } : line;

const MAX_PPL = 8, CHAT_KEEP = 50, ACT_KEEP = 50, CHAT_LEN = 100, ACTS = ['pet', 'wash', 'feed', 'berry'];
const RING_GAP = 5 * 60e3;
const STALE_MS = 70e3, STALE_CHK = 30e3;   // v15.35 경완: 친구 부르기 — 같은 손님은 5분에 한 번

export class FieldRoom {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env;
    this.rate = new Map();   // 소켓별 보낸 횟수 (잠들면 사라져도 괜찮음)
    // 연결 유지용 ping 은 방을 깨우지 않고 바로 답한다 (무료 요금제 아끼기)
    try { ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}')); } catch (e) {}
  }

  people() { return this.ctx.getWebSockets().filter(ws => ws.readyState === 1).map(ws => { let a = {}; try { a = ws.deserializeAttachment() || {}; } catch (e) {} return { ws, a }; }).filter(x => x.a.c); }
  send(ws, o) { try { ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) {} }
  // v15.39 경완: 주인이 '필드에 나가기'를 눌러 트레이너가 필드에 나와 있을 때만 '필드에 있음' (앱만 켜져 있으면 없음)
  here() { return this.people().some(x => x.a.o && x.a.p?.out); }
  cast(o, but) { const s = JSON.stringify(o); for (const { ws } of this.people()) if (ws !== but) this.send(ws, s); }
  pub(a) { return { c: a.c, n: a.n, sx: a.sx, o: !!a.o, p: a.p || null }; }

  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket 만', { status: 426 });
    const c = req.headers.get('x-c'), n = decodeURIComponent(req.headers.get('x-n') || '') || '트레이너', sx = req.headers.get('x-sx') || 'm', o = req.headers.get('x-o') === '1';
    const owner = req.headers.get('x-r');
    if (owner) await this.ctx.storage.put('owner', owner);
    let ppl = this.people();
    // 같은 사람이 다시 들어오면 (다른 기기·다시 연결) 예전 연결은 닫는다
    for (const x of ppl) if (x.a.c === c) { try { x.ws.close(4000, '다른 곳에서 들어왔어요'); } catch (e) {} }
    ppl = this.people().filter(x => x.a.c !== c);
    if (!o && ppl.filter(x => !x.a.o).length >= MAX_PPL) return new Response('방이 가득 찼어요', { status: 429 });

    const pair = new WebSocketPair(), [cl, sv] = Object.values(pair);
    this.ctx.acceptWebSocket(sv);
    const a = { c, n, sx, o, at: Date.now(), seen: Date.now() };
    sv.serializeAttachment(a);

    const [chat, fld, pend, acts] = await Promise.all([this.ctx.storage.get('chat'), this.field(owner), this.ctx.storage.get('pend'), o ? this.ctx.storage.get('acts') : null]);
    if (o && pend?.length) await this.ctx.storage.delete('pend');
    // v29.29 경완 '친구 필드가서 포켓몬 다 씻겨줬는데 왜 반영이 안되냐': 주인이 아직 안 받은 일(씻기기·쓰다듬기·열매)을 손님에게도 — 손님 화면 필드에 반영 (주인에겐 그대로 다 주고 지움)
    const pendG = o ? null : (pend || []).filter(x => x.k !== 'berry').map(x => ({ k: x.k, u: x.u, th: x.th }));
    this.send(sv, { t: 'hi', me: c, own: o, on: o || ppl.some(x => x.a.o && x.a.p?.out), ppl: ppl.map(x => this.pub(x.a)), chat: (chat || []).map(x => chatFor(x, c)), field: o ? null : fld?.d || null, fat: fld?.at || 0, pend: o ? pend || [] : pendG, acts: o ? acts || [] : [] });
    this.cast({ t: 'join', p: this.pub(a) }, sv);
    // v15.35 경완: 들어올 때 자동 푸시는 없앰 — 손님이 '친구 부르기'를 눌렀을 때만 (case 'call')
    try { if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + STALE_CHK); } catch (e) {}
    return new Response(null, { status: 101, webSocket: cl });
  }

  // 경완 '친구가 돌아갔는데 내 필드에 계속 보임': 앱을 그냥 닫거나 뒤로 보내면 연결이 끊겼다는 소식이 안 와서 방에 남아 있었음
  // → 30초마다 STALE_MS 넘게 아무 소식(ping 포함)이 없는 연결은 닫고 '나감'을 알림
  async alarm() {
    const now = Date.now(); let left = 0;
    for (const ws of this.ctx.getWebSockets()) { let a = {}; try { a = ws.deserializeAttachment() || {}; } catch (e) {} if (!a.c) continue;
      let pg = 0; try { pg = +this.ctx.getWebSocketAutoResponseTimestamp(ws) || 0; } catch (e) {}   // ping 은 방을 깨우지 않고 자동 답장 → 그 시각
      if (now - Math.max(a.seen || a.at || 0, pg) > STALE_MS) { this.gone(ws); try { ws.close(4001, '연결이 끊겼어요'); } catch (e) {} } else left++; }
    if (left) await this.ctx.storage.setAlarm(now + STALE_CHK);
  }

  async ring(owner, c, n) {   // → 'sent' | 'wait' | 'no'
    if (!owner || owner === c) return 'no';
    const k = 'rang:' + c, last = (await this.ctx.storage.get(k)) || 0;
    if (Date.now() - last < RING_GAP) return 'wait';   // 같은 손님은 RING_GAP 에 한 번
    await this.ctx.storage.put(k, Date.now());
    await pushTo(this.env, owner, { kind: 'visit', title: '친구가 놀러 왔어요!', body: `${n}${iGa(n)} 내 필드에 놀러 왔어요. 들어가서 같이 놀아요.`, collapse: 'visit-' + c, thread: 'visit' });
    return 'sent';
  }

  // 마지막 필드: 주인이 방에 보낸 것과 D1(주인이 없을 때 올려 둔 것) 중 나중 것
  async field(owner) {
    const mem = await this.ctx.storage.get('field');
    let db = null;
    owner ||= await this.ctx.storage.get('owner');
    if (owner && this.env.DB) { try { db = await this.env.DB.prepare('SELECT data, at FROM field WHERE code = ?').bind(owner).first(); } catch (e) {} }
    if (db && (!mem || db.at > mem.at)) return { d: db.data, at: db.at };
    return mem || null;
  }

  ok(ws, k, per, n) {   // per 초 동안 n 번까지
    const now = Date.now(), r = this.rate.get(ws) || {}, q = (r[k] ||= []);
    while (q.length && now - q[0] > per * 1000) q.shift();
    this.rate.set(ws, r);
    if (q.length >= n) return false;
    q.push(now); return true;
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 200_000) return;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    const a = ws.deserializeAttachment() || {}; if (!a.c || !m || typeof m.t !== 'string') return;
    if (Date.now() - (a.seen || 0) > 10e3) { a.seen = Date.now(); ws.serializeAttachment(a); }   // 살아 있음 (게임은 25초마다 ping)
    if (!this.ok(ws, 'all', 1, 30)) return;
    const num = v => Number.isFinite(+v) ? Math.round(+v * 10) / 10 : 0;
    switch (m.t) {
      case 'chat': {
        const t = String(m.m || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, CHAT_LEN); if (!t) return;
        if (!this.ok(ws, 'chat', 1, 1) || !this.ok(ws, 'chat10', 10, 6)) return this.send(ws, { t: 'err', m: '조금 천천히 말해 주세요' });
        const line = { c: a.c, n: a.n, m: t, at: Date.now() };
        const chat = (await this.ctx.storage.get('chat')) || []; chat.push(line);
        await this.ctx.storage.put('chat', chat.slice(-CHAT_KEEP));
        for (const x of this.people()) this.send(x.ws, { t: 'chat', ...chatFor(line, x.a.c) });
        return;
      }
      case 'tr': {
        const was = !!(a.o && a.p?.out);
        a.p = { x: num(m.x), y: num(m.y), d: m.d | 0, w: m.w ? 1 : 0, f: m.f ? 1 : 0, k: String(m.k || '').slice(0, 40), out: m.out ? 1 : 0, j: (m.j | 0) % 1000, r: Array.isArray(m.r) && m.r.length === 2 ? [m.r[0] | 0, m.r[1] | 0] : 0, h: m.h ? 1 : 0, pm: m.pm && typeof m.pm === 'object' && (m.pm.s | 0) > 0 ? { u: Math.abs(m.pm.u | 0), s: m.pm.s | 0, n: maskText(String(m.pm.n || '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 12)), x: m.pm.x === 'f' ? 'f' : m.pm.x === 'm' ? 'm' : '', h: m.pm.h ? 1 : 0, f: String(m.pm.f || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24) } : 0, wh: (m.wh | 0) % 1000 };   /* v27.48 경완: pm = 손님이 데려온 포켓몬 {u 번호, s 종, n 이름, x 성별, h 이로치, f 폼(v28.68)}, wh = 휘슬 분 횟수 */   // r = 탄 소품 [번호, 자리], h = 후프링 들기 (v16.04)   // j = 점프 횟수 (바뀌면 다른 화면에서 뜀)
        ws.serializeAttachment(a);
        if (a.o && was !== !!a.p.out) this.cast({ t: 'own', on: !!a.p.out }, ws);   // 주인이 필드에 나옴/들어감
        return this.cast({ t: 'tr', c: a.c, ...a.p, ts: +m.ts || 0 }, ws);   // ts = 보낸 기기 시각 (받는 쪽 보간 버퍼)
      }
      case 'act': {
        if (a.o || !ACTS.includes(m.k) || !this.ok(ws, 'act', 2, 3)) return;
        const o = { t: 'act', c: a.c, n: a.n, k: m.k, u: m.u | 0, x: num(m.x), y: num(m.y), th: typeof m.th === 'string' && /^[a-z]$/.test(m.th) ? m.th : undefined, at: Date.now() };   // v29.29: th = 손님이 본 테마 필드 (주인이 다른 테마에 있으면 S.thF 쪽에 반영)
        // 주인이 없으면 모아 뒀다가 주인이 들어올 때 준다 (쓰다듬기·열매가 주인 포켓몬에게 남게)
        if (!this.people().some(x => x.a.o)) { const L = (await this.ctx.storage.get('pend')) || []; L.push(o); await this.ctx.storage.put('pend', L.slice(-60)); }
        // 방명록: 손님이 한 일도 말과 같이 남긴다 (v14.99 경완 '방명록에 상호작용도 일지처럼')
        const A = (await this.ctx.storage.get('acts')) || []; A.push({ c: o.c, n: o.n, k: o.k, u: o.u, at: o.at }); await this.ctx.storage.put('acts', A.slice(-ACT_KEEP));
        return this.cast(o);
      }
      case 'field': {
        if (!a.o || typeof m.d !== 'string') return;
        const f = { d: m.d, at: Date.now() };
        await this.ctx.storage.put('field', f);
        return this.cast({ t: 'field', ...f }, ws);
      }
      case 'mons': case 'ev': {
        if (!a.o) return;
        return this.cast(m.t === 'mons' ? { t: 'mons', L: Array.isArray(m.L) ? m.L.slice(0, 40) : [], ts: +m.ts || 0 } : { t: 'ev', e: m.e }, ws);
      }
      case 'call': {   // 손님 '친구 부르기' → 주인이 없으면 주인 폰에 푸시
        if (a.o || !this.ok(ws, 'call', 5, 1)) return;
        if (this.here()) return this.send(ws, { t: 'called', r: 'here' });
        let r = 'no'; try { r = await this.ring(await this.ctx.storage.get('owner'), a.c, a.n); } catch (e) { console.log('ring', e.message); }
        return this.send(ws, { t: 'called', r });
      }
      case 'ping': return this.send(ws, { t: 'pong' });
    }
  }

  async webSocketClose(ws, code) { this.gone(ws); try { ws.close(code === 1005 || code === 1006 ? 1000 : code, 'bye'); } catch (e) {} }
  async webSocketError(ws) { this.gone(ws); }
  gone(ws) {
    let a = {}; try { a = ws.deserializeAttachment() || {}; ws.serializeAttachment({}); } catch (e) {}   // 이미 나간 소켓은 people() 에서 빠지게
    this.rate.delete(ws);
    if (!a.c) return;
    // 같은 사람이 새로 연결했으면 (다시 연결) 나갔다고 알리지 않는다
    if (this.people().some(x => x.a.c === a.c)) return;
    this.cast({ t: 'leave', c: a.c });
    if (a.o && a.p?.out) this.cast({ t: 'own', on: false });
  }
}
