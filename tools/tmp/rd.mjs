// 임시: 친구 필드 씻기기 조사 (읽기만, 끝나면 지움)
import { execFileSync } from 'node:child_process';
const q = sql => JSON.parse(execFileSync('npx', ['wrangler', 'd1', 'execute', 'pokegrow', '--remote', '--json', '--command', sql], { maxBuffer: 1 << 30 }).toString())[0].results;
const since = Date.now() - 3 * 864e5, out = [];
const P = s => out.push(s);
const tr = q(`SELECT code, card FROM trainer`); const nick = {}; for (const r of tr) { try { nick[r.code] = JSON.parse(r.card).n; } catch (e) {} }
const fl = q(`SELECT code, at, fr, data FROM field WHERE at > ${since}`);
for (const f of fl) { let d = {}; try { d = JSON.parse(f.data); } catch (e) {} const M = d.mons || d.m || [];
  P(`FIELD ${f.code} ${nick[f.code]} at=${new Date(f.at).toISOString()} keys=${Object.keys(d).join(',')} mons=${JSON.stringify((Array.isArray(M) ? M : []).map(m => Array.isArray(m) ? m.slice(0, 3).concat(['…']) : [m.uid, m.sp, m.clean]))}`); }
const sv = q(`SELECT acct, code, at FROM save WHERE at > ${since}`);
for (const s of sv) { const parts = q(`SELECT data FROM save_part WHERE acct = '${s.acct.replace(/'/g, "''")}' AND code = '${s.code}' ORDER BY i`); let S = {}; try { S = JSON.parse(parts.map(p => p.data).join('')); } catch (e) { P(`SAVE ${s.code} parse fail`); continue; }
  P(`\nSAVE ${s.code} ${nick[s.code]} acct=${s.acct} at=${new Date(s.at).toISOString()} savedAt=${new Date(S.savedAt).toISOString()} th=${S.th} thF=${Object.keys(S.thF || {}).join(',')}`);
  P(`  mons ${JSON.stringify((S.mons || []).map(m => [m.uid, m.sp, m.clean]))}`);
  for (const [k, v] of Object.entries(S.thF || {})) P(`  thF.${k} ${JSON.stringify((v.m || v.mons || []).map(m => [m.uid, m.sp, m.clean]))}`);
  const L = (S.log || []).filter(e => /빗겨|놀러|씻/.test(e.html)).slice(0, 40); for (const e of L) P(`  log t=${e.t} ${String(e.html).replace(/<[^>]*>/g, '')}`);
  P(`  clock=${S.clock} logN=${(S.log || []).length}`);
}
console.log(out.join('\n'));
