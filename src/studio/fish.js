// 工作室裡的她：用客廳同一套零件圖和動作，所以這裡看到什麼，房間裡就是什麼
import { fish, parts, props, wear, places } from 'assets';
import { drawFish } from '../puppet.js'; import { load } from './ui.js';
export const REST = [[446, 718], [554, 718]], art = {}, tools = {}, hats = {};
export const ready = (async () => { await Promise.all([...Object.keys(parts).map(async (n) => { art[n] = { img: await load(fish[n]), box: parts[n] }; }), ...Object.keys(props).map(async (n) => { tools[n] = await load(props[n]); }), ...Object.keys(wear).map(async (n) => { hats[n] = await load(wear[n]); })]); })();
export { places };
export const source = (n) => fish[n], box = (n) => parts[n];
export const idle = (t) => { const blink = t % 4.2 > 4.05; return { lid: blink ? 1 : 0.08, mouth: 'smile', sway: Math.sin(t * 1.4), squash: 0.012 * Math.sin(t * 2.2), tail: 0.12 * Math.sin(t * 1.7), ear: 0.2 + 0.1 * Math.sin(t * 1.1), hands: REST, ahoge: 0.05 * Math.sin(t * 2.1) }; };
// 會動的畫布。pose(秒數) 回傳姿勢；離開畫面就停，不佔顯示卡
export function view(pose, { kit = () => art, after } = {}) {
  const c = document.createElement('canvas'); c.width = 1000; c.height = 1120; c.className = 'fish'; const g = c.getContext('2d'); let on = true, last = 0, t0 = performance.now(); const o = { el: c, restart: () => { t0 = performance.now(); }, stop: () => { on = false; }, now: () => (performance.now() - t0) / 1000 };
  const f = (n) => { if (!on) return; if (!c.isConnected && n - t0 > 1500) { on = false; return; } requestAnimationFrame(f); if (n - last < 32 || !art.face) return; last = n; const t = (n - t0) / 1000, s = pose(t) || idle(t); drawFish(g, kit(), { ...s, squash: (s.squash || 0) + (s.press || 0) }); after?.(g, t, s); }; requestAnimationFrame(f); return o;
}
