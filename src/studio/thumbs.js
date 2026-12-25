// 清單上的小圖：一張一張慢慢畫，畫過的記著，東西沒改就不重畫
import { load, sheet } from './ui.js'; import { art, idle } from './fish.js'; import { drawFish } from '../puppet.js'; import { frameAt } from '../moves.js'; import { makeWardrobe, DRESS } from '../style.js'; import * as mods from '../mods.js'; import { roomShot, modelShot } from './scene.js'; import { houseOf, mapPic } from './map.js';
const W = 104, H = 78, made = new Map(), line = []; let busy = false, wait = 0;
const paper = (c = '#e4ebe2') => { const o = sheet(W, H), g = o.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, W, H); return [o, g]; };
const put = (img, cover) => { if (!img?.width) return null; const o = sheet(W, H), g = o.getContext('2d'), k = (cover ? Math.max : Math.min)(W / img.width, H / img.height), w = img.width * k, h = img.height * k; g.imageSmoothingQuality = 'high'; g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); return o; };
const fish = (kit, pose, face) => { const big = sheet(1000, 1120); drawFish(big.getContext('2d'), kit, pose); const [o, g] = paper('#d3dfd6'), s = face ? 620 : 1120, w = (s * W) / H; g.imageSmoothingQuality = 'high'; g.drawImage(big, 500 - w / 2, face ? 130 : 0, w, s, 0, 0, W, H); return o; };
const DRAW = {
  room: (q, ctx) => { const h = houseOf(ctx.items), k = q.own ? q.id : q.base; return roomShot({ base: q.base, layout: q.layout, info: h.info[k], doors: h.doorsOf(k) }, ctx.items('model'), W * 2, H * 2).then((c) => put(c, true)); },
  model: async (q) => (q.blocks.length || q.glb ? put(await modelShot(q, W * 2, H * 2), true) : null), map: (_q, ctx) => { const [o, g] = paper('#eef2ea'), c = put(mapPic(ctx.items)); g.drawImage(c, 0, 0); return o; },
  move: (q, ctx) => { const f = q.frames[Math.min(1, q.frames.length - 1)]; return f ? fish(ctx.kit(), { ...idle(0), ...frameAt([{ ...f, sec: 1 }], 0.5), ...(f.body === '翻一圈' ? { roll: 0 } : {}) }) : null; },
  dress: (q) => { const mine = Object.fromEntries(Object.entries(art).map(([n, v]) => [n, { ...v }])), w = makeWardrobe(mine, {}, {}); DRESS.__small = [q.hue, q.up, q.sat]; w.dress('__small'); delete DRESS.__small; return fish(mine, idle(0)); },
  skin: async (q) => { const found = new Map(await Promise.all(Object.values(q.parts).map(async (s) => [s, await load(s)]))); return fish(mods.skinArt(art, q, (s) => found.get(s)), idle(0), true); },
  theme: (q) => { const [o, g] = paper(q.paper); g.fillStyle = q.sheet; g.fillRect(8, 8, 40, 62); g.fillStyle = q.wood; g.fillRect(56, 8, 40, 62); g.fillStyle = q.ink; for (const y of [18, 28, 38]) g.fillRect(14, y, 28 - (y % 4) * 4, 4); g.fillRect(24, 56, 20, 8); return o; },
  draw: (q) => { const [o, g] = paper('#fffdf4'); g.strokeStyle = q.color; g.lineWidth = 3.4; g.lineCap = g.lineJoin = 'round'; if (!q.strokes.length) return null; for (const l of q.strokes[0]) { g.beginPath(); l.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](W / 2 + x * 34, H / 2 + y * 34)); g.stroke(); } return o; },
};
const PIC = (q) => q.img || q.pic || q.imgs?.[0] || '', keyOf = (q) => JSON.stringify(q, (k, v) => (typeof v === 'string' && v.length > 200 ? `${v.length}${v.slice(-24)}${v.slice(v.length >> 1, (v.length >> 1) + 24)}` : v));
export const small = (id) => made.get(id)?.src || '', wants = (q) => !!(PIC(q) || DRAW[q.kind]);
export function ask(items, ctx, done) { // 要哪些小圖。畫好一張就叫一次 done(id)
  for (const q of items) { if (!wants(q)) continue; line.push([q, ctx, done]); } if (line.length > 600) line.splice(0, line.length - 600); clearTimeout(wait); if (!busy) wait = setTimeout(work, 500);
}
export const stop = () => { line.length = 0; clearTimeout(wait); };
async function work() {
  busy = true; const todo = new Map(line.splice(0).map((v) => [v[0].id, v]));
  for (const [q, ctx, done] of todo.values()) { if (!ctx.alive()) break; const pic = PIC(q), key = pic ? `${pic.length}${pic.slice(-32)}` : keyOf(q); if (made.get(q.id)?.key === key) continue; let c = null; try { c = pic ? put(await load(pic), ['view', 'tv'].includes(q.kind)) : await DRAW[q.kind](q, ctx); } catch { /* 畫不出來就用字 */ } made.set(q.id, { key, src: c ? c.toDataURL('image/webp', 0.86) : '' }); done(q.id); await new Promise((ok) => setTimeout(ok, 24)); }
  busy = false; if (line.length) wait = setTimeout(work, 300);
}
