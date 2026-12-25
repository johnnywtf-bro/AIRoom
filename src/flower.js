// 你們一起種的那盆花，放在陽台。一天澆一次就長大一點，澆四天開花，她會摘一朵送你。忘記澆水只會垂下來，不會死
const KEY = 'airoom-flower', day = (t = Date.now()) => new Date(t).toLocaleDateString('sv'), num = (v, d = 0) => (Number.isFinite(v) ? v : d);
export const KINDS = { 向日葵: '她說這朵花一直在看你。', 鬱金香: '她說像一個小杯子，可以裝糖果。', 雛菊: '她數了花瓣：喜歡、不喜歡、喜歡！', 玫瑰: '有刺，她小心翼翼拿著的。', 鈴蘭: '她說搖一搖會有聲音，其實沒有。', 彩虹花: '很少見的花！每一瓣都不一樣。' }, GROWN = 4;
const box = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } })();
export const state = { kind: box.kind in KINDS ? box.kind : '', n: Math.max(0, Math.min(GROWN, Math.round(num(box.n)))), last: typeof box.last === 'string' ? box.last : '', seed: typeof box.seed === 'string' ? box.seed : '', had: Array.isArray(box.had) ? box.had.filter((k) => k in KINDS) : [] };
let gone = false; const put = () => { if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 沒關係 */ } }; export const wipe = () => { gone = true; localStorage.removeItem(KEY); };
export const planted = () => !!state.kind, open = () => planted() && state.n >= GROWN, thirsty = () => planted() && !open() && state.last !== day();
export const droopy = () => thirsty() && !!state.last && (Date.parse(day()) - Date.parse(state.last)) / 864e5 >= 2;
export function plant() { const left = Object.keys(KINDS).filter((k) => !state.had.includes(k) && k !== '彩虹花'), all = Object.keys(KINDS), l = left.length ? left : all; state.kind = left.length > 0 && Math.random() < 0.08 ? '彩虹花' : l[Math.floor(Math.random() * l.length)]; state.n = 0; state.last = day(); state.seed = day(); put(); } // 先種沒開過的，偶爾會有驚喜
export function water() { if (!thirsty()) return false; state.last = day(); state.n++; put(); return true; }
export function picked() { const k = state.kind; if (!state.had.includes(k)) state.had.push(k); Object.assign(state, { kind: '', n: 0, last: '', seed: '' }); put(); return k; }
export const text = () => (!planted() ? '花盆是空的，還沒種東西。' : open() ? `${state.kind}開了！` : `${['剛種下去，還看不到。', '發芽了！', '長高了一點。', '有花苞了，快開了！'][state.n]}${thirsty() ? (droopy() ? '葉子有點沒力氣，好渴。' : '今天還沒澆水。') : '今天澆過水了。'}`);
export const todo = () => (!planted() ? '種下去' : open() ? '請她摘下來' : thirsty() ? '澆水' : '');

const INK = '#2a3060', TAU = Math.PI * 2;
function shape(g, fill, path, w = 5) { g.beginPath(); path(); g.fillStyle = fill; g.fill(); g.lineWidth = w; g.strokeStyle = INK; g.stroke(); }
const petals = (g, n, r, len, wide, fill, turn = 0) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(turn + (i / n) * TAU); shape(g, typeof fill === 'function' ? fill(i) : fill, () => g.ellipse(0, -r, wide, len, 0, 0, TAU), 4); g.restore(); } };
const leaf = (g, x, y, a, s, c = '#69a35c') => { g.save(); g.translate(x, y); g.rotate(a); shape(g, c, () => { g.moveTo(0, 0); g.quadraticCurveTo(s * 0.5, -s * 0.42, s, 0); g.quadraticCurveTo(s * 0.5, s * 0.34, 0, 0); }, 4); g.restore(); };
export function head(g, kind, s = 1) { // 一朵花，中心在 (0,0)
  g.save(); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
  if (kind === '向日葵') { petals(g, 13, 40, 22, 11, '#f7b733'); shape(g, '#8a5530', () => g.arc(0, 0, 29, 0, TAU)); g.fillStyle = '#6b3f22'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(Math.cos(i * 2.4) * Math.sqrt(i) * 6, Math.sin(i * 2.4) * Math.sqrt(i) * 6, 2.6, 0, TAU); g.fill(); } }
  else if (kind === '鬱金香') { shape(g, '#d84f74', () => { g.moveTo(-34, -30); g.quadraticCurveTo(-46, 34, 0, 40); g.quadraticCurveTo(46, 34, 34, -30); g.lineTo(16, -8); g.lineTo(0, -44); g.lineTo(-16, -8); g.closePath(); }); shape(g, '#f07f9c', () => { g.moveTo(0, -44); g.quadraticCurveTo(26, 4, 0, 39); g.quadraticCurveTo(-26, 4, 0, -44); }); }
  else if (kind === '雛菊') { petals(g, 11, 34, 22, 9, '#fffdf6'); shape(g, '#f7c948', () => g.arc(0, 0, 17, 0, TAU)); }
  else if (kind === '玫瑰') { petals(g, 5, 20, 27, 25, '#c9314a'); petals(g, 4, 10, 20, 18, '#e0506a', 0.6); shape(g, '#f07f92', () => g.arc(0, 0, 13, 0, TAU), 4); g.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.42, r = 1 + i * 0.36; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.lineWidth = 3; g.stroke(); }
  else if (kind === '鈴蘭') { g.lineWidth = 6; g.strokeStyle = '#4f8a4a'; g.beginPath(); g.moveTo(0, 48); g.quadraticCurveTo(-4, -30, 44, -44); g.stroke(); for (const [x, y] of [[44, -30], [22, -22], [4, -2], [-24, 8], [36, 4]]) { g.save(); g.translate(x, y); shape(g, '#fdfdff', () => { g.moveTo(-9, -9); g.quadraticCurveTo(0, -19, 9, -9); g.quadraticCurveTo(10, 4, 14, 9); g.quadraticCurveTo(7, 5, 0, 10); g.quadraticCurveTo(-7, 5, -14, 9); g.quadraticCurveTo(-10, 4, -9, -9); }, 4); g.restore(); } }
  else { petals(g, 7, 36, 24, 15, (i) => ['#e5574f', '#f2993b', '#f5d34a', '#6cb35f', '#58a5dc', '#6a79d0', '#b277c9'][i]); shape(g, '#fff6d8', () => g.arc(0, 0, 18, 0, TAU)); g.fillStyle = INK; for (const x of [-6, 6]) { g.beginPath(); g.arc(x, -2, 2.6, 0, TAU); g.fill(); } g.lineWidth = 2.6; g.beginPath(); g.arc(0, 2, 6, 0.3, 2.8); g.stroke(); }
  g.restore();
}
export function potted() { // 整盆：花盆固定，上面照長大的樣子畫
  const c = document.createElement('canvas'); c.width = 260; c.height = 380; const g = c.getContext('2d'), n = planted() ? state.n : -1, sad = droopy(), bend = sad ? 34 : 0; g.lineJoin = g.lineCap = 'round';
  const top = [0, 256, 208, 164, 112][Math.max(0, n)], stem = () => { g.lineWidth = 13; g.strokeStyle = INK; g.beginPath(); g.moveTo(130, 292); g.quadraticCurveTo(130, top + 40, 130 + bend, top + bend * 0.7); g.stroke(); g.lineWidth = 6.5; g.strokeStyle = '#5c9a50'; g.stroke(); };
  if (n >= 1) stem(); if (n === 1) { leaf(g, 130, 258, -0.5, 34, '#8cc56a'); leaf(g, 130, 258, Math.PI + 0.5, 34, '#8cc56a'); } if (n >= 2) { leaf(g, 131, 262, -0.6 + bend / 60, 56); leaf(g, 129, 246, Math.PI + 0.6 - bend / 60, 56, '#7fb56a'); } if (n >= 3) { leaf(g, 131, 214, -0.5 + bend / 60, 46, '#7fb56a'); leaf(g, 129, 200, Math.PI + 0.5, 42); }
  if (n === 3) { g.save(); g.translate(130 + bend, top + bend * 0.7); g.rotate(bend / 40); shape(g, '#9fcf7e', () => g.ellipse(0, 0, 20, 27, 0, 0, TAU)); shape(g, '#f2b5c4', () => { g.moveTo(-10, -20); g.quadraticCurveTo(0, -46, 10, -20); g.quadraticCurveTo(0, -12, -10, -20); }, 4); g.restore(); }
  if (n >= 4) { g.save(); g.translate(130, 84); head(g, state.kind, 1.18); g.restore(); }
  shape(g, '#6b4426', () => g.ellipse(130, 292, 66, 13, 0, 0, TAU)); if (n === 0) { g.fillStyle = '#8a5a34'; for (const x of [104, 130, 158]) { g.beginPath(); g.arc(x, 290, 5, 0, TAU); g.fill(); } }
  shape(g, '#d97f56', () => { g.moveTo(66, 306); g.lineTo(82, 370); g.quadraticCurveTo(130, 380, 178, 370); g.lineTo(194, 306); g.closePath(); }, 6); shape(g, '#e8946a', () => { g.moveTo(56, 290); g.quadraticCurveTo(130, 316, 204, 290); g.lineTo(200, 314); g.quadraticCurveTo(130, 336, 60, 314); g.closePath(); }, 6); g.fillStyle = '#fff3e2'; g.beginPath(); g.arc(112, 348, 5, 0, TAU); g.arc(148, 348, 5, 0, TAU); g.fill(); g.strokeStyle = '#fff3e2'; g.lineWidth = 4; g.beginPath(); g.arc(130, 350, 8, 0.3, 2.8); g.stroke(); // 花盆在笑
  return c;
}
export function bloom(kind) { const c = document.createElement('canvas'); c.width = 240; c.height = 320; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; g.lineWidth = 14; g.strokeStyle = INK; g.beginPath(); g.moveTo(120, 306); g.quadraticCurveTo(112, 220, 120, 130); g.stroke(); g.lineWidth = 7; g.strokeStyle = '#5c9a50'; g.stroke(); leaf(g, 117, 240, -0.6, 62); leaf(g, 116, 262, Math.PI + 0.6, 54, '#7fb56a'); g.translate(120, 96); head(g, kind, 1.35); return c; } // 摘下來的一朵
export function vase(kinds) { // 插在瓶子裡，最多三朵
  const c = document.createElement('canvas'); c.width = 300; c.height = 380; const g = c.getContext('2d'), P = { 1: [[150, 96, 0]], 2: [[104, 116, -0.16], [198, 92, 0.16]], 3: [[80, 132, -0.26], [222, 126, 0.26], [150, 80, 0]] }[kinds.length] || []; g.lineJoin = g.lineCap = 'round';
  P.forEach(([x, y]) => { for (const [w, col] of [[13, INK], [6.5, '#5c9a50']]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.moveTo(150, 300); g.quadraticCurveTo(150 + (x - 150) * 0.3, 210, x, y); g.stroke(); } }); leaf(g, 146, 232, Math.PI + 0.7, 44, '#7fb56a'); leaf(g, 154, 226, -0.7, 44); P.forEach(([x, y, a], i) => { g.save(); g.translate(x, y); g.rotate(a); head(g, kinds[i], kinds.length > 1 ? 0.96 : 1.2); g.restore(); });
  shape(g, '#9cc7d8', () => { g.moveTo(116, 244); g.quadraticCurveTo(132, 268, 108, 294); g.quadraticCurveTo(78, 336, 112, 368); g.lineTo(188, 368); g.quadraticCurveTo(222, 336, 192, 294); g.quadraticCurveTo(168, 268, 184, 244); g.closePath(); }, 6); g.lineWidth = 8; g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(110, 318); g.quadraticCurveTo(106, 338, 118, 352); g.stroke(); return c;
}
export const set = (o) => { Object.assign(state, o); put(); }; // 測試用
