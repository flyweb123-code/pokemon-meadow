// 임시 읽기 (출석 몰아받기 확인, 2026-11-29) — D1 읽기만, 끝나면 지움. 코드는 해시로만 찍는다.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const d1 = sql => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'pokegrow', '--remote', '--json', '--command', sql], { cwd: 'server', maxBuffer: 1 << 30 }).toString())[0].results;
const H = s => createHash('sha256').update('pkm' + s).digest('hex').slice(0, 8);
const K = t => new Date(+t + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
const q = s => String(s).replace(/'/g, "''");
for (const s of d1('SELECT acct, code, saved, at FROM save')) {
  try {
    const P = d1(`SELECT i, data FROM save_part WHERE acct='${q(s.acct)}' AND code='${q(s.code)}' ORDER BY i`);
    let S = JSON.parse(P.map(p => p.data).join('')); if (typeof S === 'string') S = JSON.parse(S);
    console.log('S|' + JSON.stringify({ h: H(s.code), saved: K(s.saved || s.at), att: S.att || null, calNt: S.calNt ?? null, evSn: S.evSn ?? null, ver: S.ver || S.appVer || '', gold: S.gold | 0 }));
  } catch (e) { console.log('S|' + JSON.stringify({ h: H(s.code), err: String(e).slice(0, 80) })); }
}
for (const r of d1("SELECT code, kind, ver, t, d FROM bal WHERE t > 1795878000000 ORDER BY t")) {
  let d = {}; try { d = JSON.parse(r.d); } catch (e) {}
  const att = JSON.stringify(d).includes('"att"');
  console.log('B|' + JSON.stringify({ h: H(r.code), kind: r.kind, ver: r.ver, t: K(r.t), att, es: d.es?.att ?? undefined }));
}
