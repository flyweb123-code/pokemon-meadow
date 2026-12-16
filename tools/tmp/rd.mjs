// 임시: 한 계정 저장에서 이벤트·위치 관련 값만 뽑음 (지울 파일)
import { execSync } from 'node:child_process';
const q = s => JSON.parse(execSync(`npx wrangler d1 execute pokegrow --remote -y --json --command ${JSON.stringify(s)}`, { maxBuffer: 1 << 30 }).toString())[0].results;
const out = {};
out.saves = q("SELECT acct, code, saved, parts, at FROM save WHERE code = '2X392NYD' OR acct IN ('flyweb','test')");
for (const s of out.saves) { const P = q(`SELECT i, data FROM save_part WHERE acct = '${s.acct}' AND code = '${s.code}' ORDER BY i`); let S; try { S = JSON.parse(P.map(p => p.data).join('')); } catch (e) { s.err = String(e); continue; }
  s.ver = S.ver || S.v; s.evS = S.evS; s.nE = (S.bag || []).length;
  s.bag = (S.bag || []).slice(-12).map(e => ({ t: e.t, g: e.g, place: e.place, spN: e.spN, ev: e.ev, src: e.src }));
  s.inc = (S.eggs || []).map(e => e && ({ t: e.t, place: e.place, spN: e.spN, ev: e.ev }));
  s.home = S.auH || S.au; s.keys = Object.keys(S).filter(k => /^(au|ev|wx|lg)/i.test(k)); s.fed = (S.fedLog || []).slice(-5); }
out.bal = q("SELECT code, t, at, ver, d FROM bal WHERE kind = 'egg' AND code IN ('2X392NYD') ORDER BY t DESC LIMIT 25");
out.bal2 = q("SELECT code, kind, ver, MAX(t) AS t FROM bal WHERE code = '2X392NYD' GROUP BY kind");
console.log(JSON.stringify(out));
