// 作品：工作室做的東西在這裡進到房間。每一種放進原本就有的清單裡，所以她本來會的事（聽你說、小願望、隨機事件）都用得到
import { cleanWork, BASES, newId } from './kinds.js'; import { makeHouse } from './house.js'; import { RECIPES } from './cook.js'; import { DRESS } from './style.js'; import { VOICES } from './voice.js'; import { MURMURS, QUESTIONS, RIDDLES } from './fun.js'; import { addMove } from './moves.js';
export const works = [], items = []; export let skipped = false; const KEY = 'works-try'; // 名字不用 airoom 開頭，才不會放進備份
export const of = (k) => items.filter((q) => q.kind === k), esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), plain = (t) => String(t).replace(/[\s，。！!？?、～~…「」『』"'：:；;.]/g, '').toLowerCase();
const pics = new Map(); export const pic = (src) => pics.get(src);
export const look1 = async (src) => { if (!src || pics.has(src)) return; const i = new Image(); i.src = src; try { await i.decode(); if (i.width) pics.set(src, i); } catch { /* 圖壞了 */ } };
export async function load() { // 連續打不開三次：這次先不放作品，房間一定進得去
  if (!window.desk?.works) return; const n = Number(localStorage.getItem(KEY)) || 0; if (n >= 3) { skipped = true; localStorage.removeItem(KEY); return; } localStorage.setItem(KEY, n + 1);
  let l = []; try { l = await window.desk.works(); } catch { return; } for (const j of Array.isArray(l) ? l : []) try { const w = cleanWork(j); works.push(w); items.push(...w.items.map((q) => ({ ...q, work: w.name }))); } catch { /* 格式不對就跳過 */ }
  const need = new Set(); for (const q of items) { for (const k of ['img', 'pan', 'pic']) if (q[k]) need.add(q[k]); if (q.kind === 'tv') q.imgs.forEach((s) => need.add(s)); if (q.kind === 'skin') Object.values(q.parts).forEach((s) => need.add(s)); if (q.kind === 'event') for (const s of q.steps) if (s.img) need.add(s.img); } need.delete(''); await Promise.all([...need].map(look1));
}
export const fine = () => localStorage.removeItem(KEY); // 順利打開了
export const me = { get who() { return of('persona').find((q) => q.who)?.who || '大肥魚'; }, get all() { return of('persona'); } };
export const rooms = () => { const l = []; for (const q of of('room')) if (q.own) { let n = q.name.slice(0, 8), k = 2; while (BASES.includes(n) || l.some((v) => v.at === n)) n = `${q.name.slice(0, 7)}${k++}`; l.push({ ...q, at: n, id: l.some((v) => v.id === q.id) ? newId() : q.id }); } return l; };
export const hueOf = (q) => (q.mark !== '#a9cdbb' ? q.mark : q.layout.paint['房間外殼/牆']?.c) || ''; let home1 = null; export function house() { // 家的平面圖。裝了好幾個作品的話，用最後一張地圖，別的作品的房間會自己接到走廊
  if (home1) return home1; const own = rooms(), all = [...of('room').filter((q) => !q.own), ...own], m = of('map').pop(), h = makeHouse(all, m?.plan), name = (k) => own.find((q) => q.id === k)?.at || k; return (home1 = Object.assign(h, { name, keyOf: (n) => own.find((q) => q.at === n)?.id || n, map: !!m || own.length > 0, start: m?.start && [...BASES, ...own.map((q) => q.at)].includes(m.start) ? m.start : '', hue: (k) => all.filter((q) => (q.own ? q.id === k : q.base === k)).map(hueOf).filter(Boolean).pop() || '' })); }
export function assets(a) { // 接在原本的圖後面。取一樣的名字，就會換掉原本的
  const gives = [...a.gives], swap = (g) => { const i = gives.findIndex((q) => q.name === g.name); if (i >= 0) gives[i] = g; else gives.push(g); }, props = { ...a.props }, wear = { ...a.wear }, places = { ...a.places };
  for (const q of of('thing')) if (pic(q.img)) swap({ type: q.type, name: q.name, src: q.img, img: pic(q.img), size: q.size, mod: q });
  for (const q of of('dish')) if (pic(q.img)) { const key = `作品:${q.name}`; props[key] = pic(q.pan) || pic(q.img); swap({ type: '料理', name: q.name, src: q.img, img: pic(q.img), mod: q }); const old = RECIPES[q.name], say = q.say.filter((s) => s.text).map((s) => [s.at, s.text]).sort((x, y) => x[0] - y[0]); RECIPES[q.name] = { way: q.way, img: key, call: [q.name, ...q.call].sort((x, y) => y.length - x.length).map(esc).join('|'), say: say.length ? say : old?.say || [[1, '看我的！'], [8, '快好了！']], note: q.note || '她照著你教的做的。' }; }
  for (const q of of('wear')) if (pic(q.img)) { wear[q.name] = pic(q.img); places[q.name] = Object.assign([...q.box], { low: q.low }); }
  return { gives, props, wear, places };
}
export function lists() { // 要在客廳的程式載入前放好
  for (const q of of('dress')) DRESS[q.name] = [q.hue, q.up, q.sat]; for (const q of of('voice')) VOICES[q.name] = { f: q.f, v: [q.v1, q.v2, q.v3], q: [3, 9, 10], mix: [1, 0.5, 0.18], wave: q.wave, vib: q.vib, gain: q.gain, sound: q.sound };
  for (const q of of('murmur')) for (const s of q.say) MURMURS.push([s, q.room, q.when]); for (const q of of('move')) if (q.frames.length) addMove(q.name, q.words.map(esc), q.frames, q.say);
  for (const q of of('quiz')) { const a = q.a.filter((v) => v.t); if (!q.ask || a.length < 2) continue; const ok = a.find((v) => v.ok); if (q.riddle && ok) RIDDLES.push([q.ask, ok.t, ...a.filter((v) => v !== ok).map((v) => v.t)]); else QUESTIONS.push({ ask: q.ask, a: a.map((v) => [v.t, v.say || '真的嗎！我記住了！']), note: (v) => `被問「${q.ask.slice(0, 24)}」，對方選${v}` }); }
}
const DO = { 說: '說', 給: '給', 玩: '玩', 做: '做', 看: '看' };
export const hopes = () => of('hope').flatMap((q) => (q.want && q.key.length ? [[`${DO[q.by]}:${q.by === '說' ? q.id : q.key[0]}`, q.want, q.how || '做做看就知道', 1]] : [])), heardHope = (text) => of('hope').filter((q) => q.by === '說' && q.key.some((k) => plain(text).includes(plain(k)))).map((q) => `說:${q.id}`);
export const draws = () => Object.fromEntries(of('draw').filter((q) => q.strokes.length).map((q) => [q.name, [q.color, ...q.strokes]]));
export const feasts = () => of('feast').filter((q) => q.dates.length);
let turn = 0; export function answer(text) { // 你寫好的回話：最長、最明確的那一條優先
  const t = plain(text); let best = null; for (const q of of('talk')) for (const w of q.hear) { const k = plain(w); if (k && q.say.length && (q.exact ? t === k : t.includes(k)) && (!best || k.length > best.n)) best = { q, n: k.length }; } if (!best) return null; const l = best.q.say; return { say: call(l[turn++ % l.length]), feel: best.q.feel, move: best.q.move };
}
export const call = (t) => { const p = me.all.find((q) => q.you); return t.replaceAll('{你}', p?.you || '你').replaceAll('{她}', me.who); }; // 句子裡寫 {你} 會換成你的稱呼
export const tail = (t) => { const p = me.all.find((q) => q.tail); return p && Math.random() < p.often && !t.includes(p.tail) && !/([？?]|[嗎呢])[～~…]*$/.test(t) && t.replace(/[。！!～~…]+$/, '').slice(-1) !== p.tail[0] ? t.replace(/(的|呢|吧|嗎|呀|喔|哦|啊|啦|嘛)?([。！？!?～~…]*)$/, (_a, e = '', q) => `${/[嗎]/.test(e) || (e === '的' && p.tail[0] !== '的') ? e : ''}${p.tail}${q}`) : t; };
// 造型：先調色，再換成你重畫的圖
import { PARTS } from './kinds.js';
export function tintArt(img, { h, s, l }) { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { if (!a[i + 3]) continue; const r = a[i] / 255, q = a[i + 1] / 255, b = a[i + 2] / 255, hi = Math.max(r, q, b), lo = Math.min(r, q, b), e = hi - lo; let L = (hi + lo) / 2, S = e ? e / (1 - Math.abs(2 * L - 1) || 1) : 0, H = e ? (hi === r ? ((q - b) / e + 6) % 6 : hi === q ? (b - r) / e + 2 : (r - q) / e + 4) * 60 : 0; H = (H + h + 360) % 360; S = Math.min(1, S * s); L = Math.min(1, Math.max(0, l >= 0 ? L + (1 - L) * l * Math.min(1, L * 4) : L * (1 + l * 1.6))); const m = S * Math.min(L, 1 - L), k = (n) => { const z = (n + H / 30) % 12; return (L - m * Math.max(-1, Math.min(z - 3, 9 - z, 1))) * 255; }; a[i] = k(0); a[i + 1] = k(8); a[i + 2] = k(4); } g.putImageData(d, 0, 0); return c; }
export function skinArt(art, q, find = pic) { const out = { ...art }; if (!q) return out; for (const g in q.tint) for (const n in PARTS[g]) if (out[n]) out[n] = { ...out[n], img: tintArt(out[n].img, q.tint[g]) }; for (const n in q.parts) if (out[n] && find(q.parts[n])) out[n] = { ...out[n], img: find(q.parts[n]) }; return out; }
// 面板的顏色和字
export function paper(doc = document) { const q = of('theme').pop(); if (!q) return; const s = doc.documentElement.style; for (const k of ['paper', 'sheet', 'ink', 'soft', 'line', 'wood']) s.setProperty(`--${k}`, q[k]); s.setProperty('--frame', `linear-gradient(color-mix(in srgb, ${q.wood}, white 5%), color-mix(in srgb, ${q.wood}, black 24%))`); s.setProperty('--round', `${q.round}px`); const f = { kai: '"DFKai-SB", "BiauKai", serif', round: '"jf-openhuninn-2.0", "Microsoft JhengHei UI Light", "Microsoft JhengHei UI", sans-serif', ming: '"PMingLiU", "MingLiU", serif' }[q.font]; if (f) doc.body.style.fontFamily = f; if (q.back) Object.assign(doc.body.style, { backgroundImage: `url("${q.back}")`, backgroundSize: 'cover', backgroundPosition: 'center' }); }
