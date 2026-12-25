// 換衣服、配件、客廳配色。衣服是把原本的深藍色換成別的顏色，不用另外畫圖
import { boots } from './rainy.js';
export const DRESS = { 深藍: null, 櫻花粉: [342, 0.44, 1.25], 抹茶綠: [128, 0.2, 0.62], 葡萄紫: [278, 0.24, 0.85], 草莓紅: [354, 0.15, 1.3], 可可棕: [22, 0.12, 0.85] };
export const WALL = { 薄荷綠: null, 奶油黃: '#cdb27c', 天空藍: '#7fa9bd', 櫻花粉: '#cc9a99', 薰衣草: '#978fb8' };
export const SOFA = { 橘黃: null, 海藍: '#2c5f86', 森林綠: '#47764f', 莓果粉: '#b9566b', 淺灰: '#8f8d88' };
export const CURTAIN = { 米白: null, 水藍: '#8fb6c6', 蜜桃: '#e0a184', 嫩綠: '#a3b981' };
const tint = (img, [hue, up, sat]) => { // 只換深藍色的部分，白色圍裙和鯨魚不動
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) {
    if (!a[i + 3]) continue; const r = a[i] / 255, q = a[i + 1] / 255, b = a[i + 2] / 255, hi = Math.max(r, q, b), lo = Math.min(r, q, b), l = (hi + lo) / 2, e = hi - lo; if (e < 0.08 || hi !== b || l > 0.46) continue;
    const s = Math.min(1, (e / (1 - Math.abs(2 * l - 1))) * sat), L = Math.min(0.85, l < 0.255 ? l : l + up * Math.min(1, (l - 0.255) * 18)), k = (n) => { const z = (n + hue / 30) % 12; return L - s * Math.min(L, 1 - L) * Math.max(-1, Math.min(z - 3, 9 - z, 1)); }; a[i] = k(0) * 255; a[i + 1] = k(8) * 255; a[i + 2] = k(4) * 255;
  } g.putImageData(d, 0, 0); return c;
};
export function makeWardrobe(art, wear, places) {
  const keep = Object.fromEntries(['torso', 'skirt', 'arm', 'side_body', 'side_skirt'].map((n) => [n, art[n].img]));
  const feet = Object.fromEntries(['foot_left', 'foot_right', 'foot_sit', 'side_foot'].map((n) => [n, art[n].img])), rubber = {};
  return { boots: (on) => { for (const k in feet) art[k].img = on ? (rubber[k] ||= boots(feet[k])) : feet[k]; }, dress: (n) => { const v = DRESS[n]; for (const k in keep) art[k].img = v ? tint(keep[k], v) : keep[k]; }, wear: (n) => { if (wear[n] && places[n]) art.wear = { img: wear[n], box: places[n], low: n.includes('眼鏡') || !!places[n].low }; else delete art.wear; } };
}
export function makePaint(find, setBounce) { // 直接改 Blender 房間裡那些材質的顏色
  const mats = { wall: [], sofa: [], curtain: [] }, seen = new Set(), base = new Map(); const add = (list, m) => { if (!seen.has(m)) { seen.add(m); list.push(m); base.set(m, m.color.clone()); } };
  find('房間外殼')?.traverse((o) => { if (o.isMesh && o.material.name.startsWith('牆')) add(mats.wall, o.material); }); find('沙發')?.traverse((o) => { if (o.isMesh && o.material.name.startsWith('布_沙發')) add(mats.sofa, o.material); }); find('窗簾')?.traverse((o) => { if (o.isMesh && !/黃銅|金屬|木/.test(o.material.name)) add(mats.curtain, o.material); });
  return (what, hex) => { for (const m of mats[what]) { m.color.copy(base.get(m)); if (hex) { m.color.set(hex); if (m.name.includes('深')) m.color.multiplyScalar(0.8); } } if (what === 'wall') setBounce(hex); };
}
