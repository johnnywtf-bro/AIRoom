// 量每一樣家具放在房間的哪裡、多大，寫進 src/foot.js。自動開門時靠它避開家具。在 Blender 搬過家具，重新打包就會更新
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
const SKIP = /^(房間外殼|窗外|星空|門|出口|木地板|窗戶|窗簾|磁磚牆|吊燈|地毯|地墊|欄杆|側欄杆|棚架)/, r2 = (v) => Math.round(v * 100) / 100;
const mul = (a, b) => { const o = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const local = (n) => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [a, b, c] = n.scale || [1, 1, 1], [tx, ty, tz] = n.translation || [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, tx, ty, tz, 1]; };
function measure(file) {
  const b = readFileSync(file), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')), out = [];
  for (const i of j.scenes[j.scene || 0].nodes) { const top = j.nodes[i], name = top.name.replace(/\s/g, '_').replace(/[[\].:/]/g, ''); if (SKIP.test(name)) continue; const lo = [9, 9, 9], hi = [-9, -9, -9];
    const go = (n, m) => { const t = mul(m, local(n)); if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) { const a = j.accessors[p.attributes.POSITION]; for (let k = 0; k < 8; k++) { const v = [0, 1, 2].map((c) => (k >> c & 1 ? a.max[c] : a.min[c])); for (let c = 0; c < 3; c++) { const q = t[c] * v[0] + t[4 + c] * v[1] + t[8 + c] * v[2] + t[12 + c]; lo[c] = Math.min(lo[c], q); hi[c] = Math.max(hi[c], q); } } } for (const c of n.children || []) go(j.nodes[c], t); };
    go(top, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); if (hi[0] > lo[0] && lo[1] < 2) out.push([name, r2(lo[0]), r2(lo[2]), r2(hi[0]), r2(hi[2]), r2(lo[1]), r2(hi[1])]); }
  return out;
}
export function foot() {
  const all = { 客廳: measure('assets/room.glb') }; if (existsSync('assets/rooms')) for (const f of readdirSync('assets/rooms').filter((n) => n.endsWith('.glb')).sort()) all[f.slice(0, -4)] = measure(`assets/rooms/${f}`);
  const text = `// 自動產生（tools/foot.mjs），不要手改。[名字, 左, 後, 右, 前, 底, 頂]，公尺\nexport const FOOT = {\n${Object.entries(all).map(([n, l]) => `  ${n}: ${JSON.stringify(l).replaceAll('"', "'").replaceAll(',', ', ')},`).join('\n')}\n};\n`;
  if (!existsSync('src/foot.js') || readFileSync('src/foot.js', 'utf8') !== text) writeFileSync('src/foot.js', text); return all;
}
