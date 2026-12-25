// 關心你、陪你一起做事。只知道「幾秒沒動滑鼠鍵盤」，不知道你開了什麼程式、打了什麼字
const KEY = 'airoom-focus', REST = 60, LATE = [0, 1, 2, 3, 4], pick = (a) => a[Math.floor(Math.random() * a.length)], day = (t) => new Date(t).toLocaleDateString('sv');
const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const raw = load(); export const focus = { end: Number.isFinite(raw.end) ? raw.end : 0, len: Number.isFinite(raw.len) ? raw.len : 0, day: raw.day || '', total: Number.isFinite(raw.total) ? raw.total : 0, busy: Number.isFinite(raw.busy) ? raw.busy : 0, seen: Number.isFinite(raw.seen) ? raw.seen : 0, told: Number.isFinite(raw.told) ? raw.told : 0, night: Number.isFinite(raw.night) ? raw.night : 0 };
let gone = false; export const put = () => { if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(focus)); } catch { /* 沒關係 */ } }; export const wipe = () => { gone = true; localStorage.removeItem(KEY); };
if (Date.now() - focus.seen > 5 * 6e4) focus.busy = 0;
export const working = () => focus.end > Date.now(), left = () => Math.max(0, focus.end - Date.now());
export function begin(min) { min = Math.max(1, Math.min(180, Math.round(min) || 25)); focus.end = Date.now() + min * 6e4; focus.len = min; put(); return min; }
export function finish() { const n = focus.len; if (focus.day !== day(Date.now())) { focus.day = day(Date.now()); focus.total = 0; } focus.total += n; focus.end = 0; focus.busy = 0; put(); return n; }
export const cancel = () => { focus.end = 0; put(); };
export function asked(t) { // 「陪我念書 30 分鐘」→ 分鐘數；不是這種話回傳 0
  if (/不要|不用|別|不想|不能/.test(t) || !/(陪我|一起|跟我)[^，。]{0,4}(念書|唸書|讀書|工作|專心|寫作業|寫報告|做事|上班|加班|複習|準備考試)|(開始|來)專心/.test(t)) return 0; const m = t.match(/(\d{1,3}|[一二兩三四五六]?十[一二三四五六七八九]?|[一二兩三四五六七八九])\s*(個)?(半)?\s*(分鐘|分|小時|鐘頭)/), half = /半(個)?小時/.test(t), C = { 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  if (half && !m) return 30; if (!m) return 25; const n = /^\d/.test(m[1]) ? +m[1] : m[1].includes('十') ? (C[m[1].split('十')[0]] || 1) * 10 + (C[m[1].split('十')[1]] || 0) : C[m[1]]; return Math.max(1, Math.min(180, /小時|鐘頭/.test(m[4]) ? n * 60 + (/小時半|鐘頭半/.test(t) || m[3] ? 30 : 0) : n));
}
// 每分鐘看一次。idle：幾秒沒動了。回傳要說的話，或空字串
export function check(idle, now = Date.now(), quiet = false) {
  const gap = Math.min(3, Math.max(0, (now - focus.seen) / 6e4)); if (now - focus.seen > 5 * 6e4) focus.busy = 0; focus.seen = now; if (idle >= 300) focus.busy = 0; else if (idle < 120) focus.busy += gap; put(); if (quiet || idle > 60) return '';
  const d = new Date(now), h = d.getHours(); if (LATE.includes(h) && (h > 0 || d.getMinutes() >= 20) && now - focus.night > 45 * 6e4) { focus.night = now; focus.told = now; put(); return pick([`已經${h === 0 ? '十二' : ['', '一', '兩', '三', '四'][h]}點多了耶……你還不睡嗎？`, '眼睛會累喔。我們一起去睡覺好不好？', '再不睡，明天會起不來喔。']); }
  if (focus.busy >= REST && now - focus.told > 40 * 6e4) { const n = Math.round(focus.busy / 10) * 10; focus.told = now; put(); return pick([`你已經坐了快 ${n} 分鐘了！起來動一動嘛！`, `${n} 分鐘了耶，去喝水，順便幫我看外面有沒有貓。`, '休息一下好不好？看遠遠的地方，眼睛才不會痛。']); } return '';
}
export const rested = () => { focus.busy = 0; focus.told = Date.now(); put(); }, later = (min) => { focus.told = Date.now() - (40 - min) * 6e4; focus.night = Date.now() - (45 - min) * 6e4; put(); };
