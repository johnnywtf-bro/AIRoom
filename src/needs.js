// 她的狀態和存檔。全部是固定規則：餓了、累了、有沒有人理她。不會死掉，也不會怪你太久沒來
const KEY = 'airoom', clamp = (v) => Math.min(100, Math.max(0, v));
export const needs = { food: 60, energy: 80, mood: 60 };
export const saved = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); if (!v || typeof v !== 'object' || Array.isArray(v)) return {}; // 存檔壞掉也要打得開：不對的欄位就當沒有
  if (!Array.isArray(v.items)) v.items = []; v.items = v.items.filter((i) => i && typeof i === 'object' && Array.isArray(i.p) && i.p.length === 3 && i.p.every(Number.isFinite)).slice(0, 40); if (!v.opts || typeof v.opts !== 'object') v.opts = {}; if (!Number.isFinite(v.wishes)) v.wishes = 0; if (!Number.isFinite(v.at)) v.at = 0; return v; } catch { return {}; } })();
export const awayMinutes = saved.at ? Math.max(0, (Date.now() - saved.at) / 60000) : 0;
for (const k in needs) if (Number.isFinite(saved[k])) needs[k] = clamp(saved[k]);
if (awayMinutes > 1) { // 你不在的時候：慢慢餓、慢慢想你，但會自己休息
  needs.food = Math.max(Math.min(needs.food, 20), needs.food - awayMinutes * 0.15); needs.mood = Math.max(Math.min(needs.mood, 35), needs.mood - awayMinutes * 0.06); needs.energy = clamp(needs.energy + awayMinutes * 0.4);
}
// 感情：餵她、陪她玩、跟她說話都會慢慢累積，不會倒扣。每天有上限，靠的是天天來
export const LEVELS = [[0, '剛認識'], [30, '朋友'], [100, '好朋友'], [240, '家人'], [500, '最重要的人']], today = () => new Date().toLocaleDateString('sv');
const b0 = saved.bond && typeof saved.bond === 'object' ? saved.bond : {}; export const bond = { start: Number.isFinite(b0.start) ? b0.start : Date.now(), points: Number.isFinite(b0.points) ? Math.max(0, b0.points) : 0, day: typeof b0.day === 'string' ? b0.day : '', got: Number.isFinite(b0.got) ? b0.got : 0, feast: typeof b0.feast === 'string' ? b0.feast : '', party: typeof b0.party === 'string' ? b0.party : '' };
export const level = () => LEVELS.reduce((n, [p], i) => (bond.points >= p ? i : n), 0), days = () => Math.max(1, Math.round((new Date(today()) - new Date(new Date(bond.start).toLocaleDateString('sv'))) / 864e5) + 1);
export function closer(v, extra) { if (extra) { const was = level(); bond.points += v; return level() > was; } // 實現願望加的不算在每天的上限裡
  if (bond.day !== today()) { bond.day = today(); bond.got = 0; } const was = level(), k = Math.min(v, 40 - bond.got); if (k > 0) { bond.got += k; bond.points += k; } return level() > was; } // 回傳：是不是升級了
export const give = (k, v) => { needs[k] = clamp(needs[k] + v); };
export function pass(dt, mode) { // 每分鐘的變化
  const m = dt / 60; give('food', -0.7 * m); give('energy', (mode === 'sleep' ? 5 : mode === 'doze' ? 1.5 : -0.55) * m); give('mood', (['ball', 'hug', 'greet', 'show', 'play'].includes(mode) ? 0.8 : -0.35) * m);
  if (mode === 'eat' && needs.food < 60) give('food', dt * 0.5); // 櫻桃是點心，吃不飽；要吃飽得靠你餵
}
export function save(more) {
  const all = { ...needs, bond, ...more, at: Date.now() };
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { try { localStorage.setItem(KEY, JSON.stringify({ ...all, items: all.items.filter((i) => !i.src) })); } catch { /* 存不下就算了，不影響玩 */ } } // 你自己的圖太大就不存圖
}
