// 每天的小願望：她每天想要兩件事，做到了感情會多一點。沒做到也沒關係，隔天換新的，不會怪你
import { RECIPES } from './cook.js'; import { NAMES } from './games.js'; import { hopes } from './mods.js';
const KEY = 'airoom-hope', day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv'); };
// 每一條：[代號, 她怎麼說, 怎麼做到, 第幾天以後才會出現]。想加新的就加一行，代號要跟 live.js 裡 hoped('…') 一樣
const ALL = [
  ...['冰淇淋', '櫻桃', '草莓蛋糕', '餅乾', '鯛魚燒'].map((n) => [`給:${n}`, `想吃${n}`, `在下面點「${n}」給她`, 1]),
  ...['小鴨', '章魚娃娃', '球', '花', '故事書'].map((n) => [`給:${n}`, `想要${n}`, `在下面點「${n}」給她`, 1]),
  ...Object.keys(RECIPES).map((n) => [`菜:${n}`, `想跟你一起吃${n}`, `跟她說「做${n}」，再按一起吃`, 2]),
  ...['陽台', '廚房', '臥室', '客廳'].map((n) => [`去:${n}`, `想去${n}`, `「做事」最上面按${n}`, 1]),
  ...NAMES.map((n) => [`玩:${n}`, `想玩${n}`, `「做事 → 一起玩」按${n}，玩完一次`, 1]),
  ...[['看電視', '客廳'], ['看書', '客廳'], ['彈琴', '臥室'], ['照鏡子', '臥室'], ['吹泡泡', '陽台'], ['看望遠鏡', '陽台'], ['曬太陽', '陽台']].map(([n, r]) => [`做:${n}`, `想要你叫她${n}`, `跟她說「${n}」（在${r}）`, 2]),
  ['摸', '想要你摸摸頭', '靠近看她，摸三次', 1], ['聊', '想聽你說說今天', '在下面打一句長一點的話給她', 1], ['誇', '想被你稱讚', '跟她說「你好棒」', 1], ['衣服', '想換衣服的顏色', '在「布置」選一個顏色', 2], ['配件', '想戴漂亮的東西', '在「布置」選一個配件', 2], ['專心', '想陪你專心一下', '「做事 → 一起玩」按專心 15 分', 3], ['花', '想照顧你們的花', '按下面那盆花的按鈕', 2],
  ['做:跳舞', '想要你叫她跳舞', '跟她說「跳舞」（在客廳或臥室）', 1], ['做:澆花', '想要你叫她澆花', '跟她說「澆花」', 2], ['教', '想學新動作', '「做事 → 教她」教她一個', 3], ['圖', '想看你的圖', '按下面「放自己的圖」給她看一張', 2], ['信', '想寫信給你', '跟她說「寫一封信給我」，再按收下', 2], ['布置', '想換房間的顏色', '在「布置」換牆壁、沙發或窗簾', 2], ['煙火', '想跟你看煙火', '「做事」按看煙火（要晚上）', 3], ['季節', '想去陽台玩這個季節的遊戲', '跟她說「接花瓣」「抓螢火蟲」「撿落葉」或「打雪仗」', 3], ['踩水', '想踩水坑', '跟她說「去踩水」，沒下雨她會問你', 3], ['雪人', '想堆雪人', '跟她說「堆雪人」，沒下雪她會問你', 3], ...hopes(),
];
// 大願望：連續三天都有實現小願望才會許，不限時間慢慢做。每一步：[符合哪些代號, 要幾種, 怎麼寫]
const BIG = {
  陽台野餐: [['^去:陽台$', 1, '帶她去陽台'], ['^給:(冰淇淋|櫻桃|草莓蛋糕|餅乾|鯛魚燒|鬆餅)$', 3, '給她三種好吃的'], ['^做:吹泡泡$', 1, '叫她吹泡泡']],
  運動會: [['^玩:', 3, '一起玩三種遊戲'], ['^給:冰淇淋$', 1, '比完請她吃冰淇淋']],
  才藝表演: [['^做:彈琴$', 1, '叫她彈琴（在臥室）'], ['^做:跳舞$', 1, '叫她跳舞'], ['^誇$', 1, '跟她說「你好棒」']],
  吃大餐: [['^菜:', 3, '一起吃三道她做的菜']],
  小花園: [['^花@', 3, '照顧你們的花三天'], ['^擺$', 1, '把種的花擺進花瓶（在「收藏」點那朵花）']],
  電影之夜: [['^做:看電視$', 1, '叫她看電視（在客廳）'], ['^給:餅乾$', 1, '給她餅乾'], ['^摸$', 1, '摸摸她的頭']],
  開派對: [['^配件$', 1, '幫她戴漂亮的東西'], ['^菜:草莓蛋糕$', 1, '一起吃她做的草莓蛋糕'], ['^玩:', 1, '一起玩一個遊戲']],
  星空露營: [['^去:陽台$', 1, '帶她去陽台'], ['^做:看望遠鏡$', 1, '叫她看望遠鏡'], ['^給:故事書$', 1, '給她一本故事書']],
  變裝秀: [['^衣服$', 1, '幫她換衣服的顏色（在「布置」）'], ['^配件$', 1, '幫她戴漂亮的東西'], ['^做:照鏡子$', 1, '叫她照鏡子（在臥室）']],
  小學校: [['^做:看書$', 1, '叫她看書（在客廳）'], ['^教$', 1, '教她一個新動作'], ['^專心$', 1, '一起專心 15 分鐘']],
  娃娃茶會: [['^給:(小鴨|章魚娃娃)$', 2, '給她小鴨和章魚娃娃'], ['^給:草莓蛋糕$', 1, '給她草莓蛋糕']],
  雨天大冒險: [['^踩水$', 1, '一起踩水坑（跟她說「去踩水」）'], ['^玻璃$', 1, '下雨或下雪時，一起在霧霧的玻璃上畫畫']],
  雪人之家: [['^雪人$', 1, '一起堆雪人（跟她說「堆雪人」）'], ['^菜:(拉麵|咖哩飯)$', 1, '一起吃她做的拉麵或咖哩飯暖暖身體']],
  小小畫展: [['^圖$', 1, '給她看你的圖（「放自己的圖」）'], ['^信$', 1, '收下她寫的信'], ['^布置$', 1, '幫房間換一個顏色']],
  夏日祭典: [['^煙火$', 1, '晚上一起看煙火'], ['^給:鯛魚燒$', 1, '給她鯛魚燒'], ['^玩:', 1, '一起玩一個遊戲']],
  環遊我們家: [['^去:', 4, '帶她去四個房間']],
};
const box = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } })();
if (!Array.isArray(box.list)) box.list = []; if (!Array.isArray(box.past)) box.past = []; if (!Number.isFinite(box.total)) box.total = 0; box.list = box.list.filter((q) => q && ALL.some(([id]) => id === q.id)); if (!(box.big?.name in BIG) || !Array.isArray(box.big.got)) box.big = null; if (!Array.isArray(box.bigs)) box.bigs = []; if (!Number.isFinite(box.row?.n)) box.row = { n: 0, day: '' };
let gone = false; const put = () => { if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(box)); } catch { /* 沒關係 */ } }; export const wipe = () => { gone = true; localStorage.removeItem(KEY); };
const kind = (id) => id.split(':')[0], pick = (l) => l[Math.floor(Math.random() * l.length)];
export function renew(days, room) { // 新的一天：挑兩件不同種類、最近沒許過的。回傳：有沒有換新
  if (box.day === day() && box.list.length) return false; const can = ALL.filter(([id, , , from]) => days >= from && !box.past.includes(id) && id !== `去:${room}`), kinds = [...new Set(can.map(([id]) => kind(id)))], a = pick(kinds), b = pick(kinds.filter((k) => k !== a));
  box.day = day(); box.told = false; box.list = [a, b].map((k) => ({ id: pick(can.filter(([id]) => kind(id) === k))[0], done: false })); box.past = [...box.past, ...box.list.map((q) => q.id)].slice(-14); put(); return true;
}
export const list = () => box.list.map((q) => { const [, want, how] = ALL.find(([id]) => id === q.id); return { ...q, want, how }; });
export const NEED = 3, streak = () => (box.row.day === day() || box.row.day === day(-1) ? box.row.n : 0); // 連續幾天有做到。隔一天沒來就重新數，不會怪你
const steps = (b) => BIG[b.name].map(([re, n, text]) => { const got = new Set(b.got.filter((id) => new RegExp(re).test(id))).size; return { text, n, got: Math.min(n, got), done: got >= n }; });
export const big = () => (box.big ? { name: box.big.name, steps: steps(box.big) } : null);
export const bigNew = () => { const b = box.big; if (!b?.fresh) return ''; delete b.fresh; put(); return b.name; };
export function toward(id) { // 大願望往前一步。回傳：null（沒關係）、{name, step}、{name, done: true}
  const b = box.big; if (!b) return null; const v = id === '花' ? `花@${day()}` : id, was = steps(b); if (b.got.includes(v) || !BIG[b.name].some(([re], i) => !was[i].done && new RegExp(re).test(v))) return null; b.got.push(v); const now = steps(b), i = now.findIndex((q, k) => q.done && !was[k].done); if (now.every((q) => q.done)) { box.bigs = [...box.bigs.filter((n) => n !== b.name), b.name].slice(-(Object.keys(BIG).length - 1)); box.big = null; put(); return { name: b.name, done: true }; } put(); return { name: b.name, step: i >= 0 ? now[i].text : '', left: now.filter((q) => !q.done).length };
}
export const left = () => list().filter((q) => !q.done), total = () => box.total;
export function did(id) { const q = box.list.find((v) => v.id === id && !v.done); if (!q || box.day !== day()) return null; q.done = true; box.total++; if (box.row.day !== day()) box.row = { n: streak() + 1, day: day() }; if (box.row.n >= 3 && !box.big) { const l = Object.keys(BIG).filter((n) => !box.bigs.includes(n)); box.big = { name: pick(l.length ? l : Object.keys(BIG)), got: [], fresh: true }; box.row.n = 0; } put(); return { ...list().find((v) => v.id === id), all: !left().length }; }
export const told = () => { const was = box.told; box.told = true; put(); return !!was; };
export const line = () => { const l = left(); return box.big && !l.length ? `我還有一個大願望：${box.big.name}！你會陪我對不對？` : l.length ? `我今天${l.map((q) => q.want.replace('她', '我')).join('，還')}！` : box.list.length ? '今天的願望你都幫我做到了！我好幸福！' : ''; };
export const asked = (t) => /(今天|你|妳).{0,4}(的)?(小)?願望|(你|妳)(今天)?(有沒有)?(想要|想做|想吃|想玩)(做|玩|吃|要)?什麼|今天想(要|做)?(做|玩|吃)?什麼/.test(t) && !/我(今天)?想/.test(t);
export const set = (ids) => { box.day = day(); box.list = ids.map((id) => ({ id, done: false })); put(); }, setBig = (name) => { box.big = name ? { name, got: [], fresh: true } : null; put(); }, setRow = (n, d = day(-1)) => { box.row = { n, day: d }; put(); }, all = () => ALL.map(([id]) => id); // 測試用
