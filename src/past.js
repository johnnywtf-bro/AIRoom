// 你們一起做過的事。只記真的發生過的：哪一天、做什麼、做了幾次。她會自己提起，你問她也答得出來
import { fresh } from './fun.js';
const KEY = 'airoom-past', MAX = 90, day = (t = Date.now()) => new Date(t).toLocaleDateString('sv'), pick = (a) => a[Math.floor(Math.random() * a.length)];
// 每一種：[怎麼寫成一句話, 你會怎麼問到它, 她自己提起時怎麼說, 日記裡怎麼數]
const KINDS = {
  玩: [(t) => `玩了${t}`, '玩|遊戲', (w, t) => [`${w}我們玩了${t}，你還記得嗎？再玩一次好不好？`, `我還在想${w}玩的${t}……這次我會更厲害喔！`], (t, n) => `${t} ${n} 次`],
  菜: [(t) => `一起吃了${t}`, '吃|煮|做菜|料理', (w, t) => [`${w}我們一起吃的${t}好好吃喔……還想再吃一次！`, `${w}的${t}，你那一塊比較小，對不起嘛！我再做一次好不好？`], (t, n) => `一起吃${t} ${n} 次`],
  種: [() => '種了一顆種子', '種|花', null, (t, n) => `種花 ${n} 次`],
  開: [(t) => `種的${t}開花了`, '種|花', (w, t) => [`${w}開的那朵${t}真的好漂亮喔！是我們一起種的！`, `我夢到${w}的${t}了！它在跟我揮手！`], null],
  擺: [(t) => `把${t}插進花瓶`, '花瓶|擺', (w, t) => [`${w}你幫我把${t}插在花瓶裡，家裡變好漂亮！`], null],
  踩水: [() => '在陽台踩水', '踩水|水坑|雨', (w) => [`${w}踩水坑好好玩！下次下雨還要去！`], (t, n) => `踩水 ${n} 次`],
  房間玩: [(t) => `一起${t}`, '游泳|花園|數星星|泡茶|棉花糖|寶藏|故事', (w, t) => [`${w}我們一起${t}，你還記得嗎？下次還要！`], (t, n) => `${t} ${n} 次`],
  雪人: [(t) => (t ? `堆了雪人「${t}」` : '堆了雪人'), '雪', (w, t) => (t ? [`你還記得${t}嗎？${w}我們一起堆的雪人！我好想它喔。`, `${t}現在不知道在哪裡玩……下次下雪，我們再找它好不好？`] : [`${w}堆的雪人好圓喔！你還記得它的耳朵嗎？`]), (t, n) => `堆雪人 ${n} 次`],
  煙火: [() => '一起看煙火', '煙火', (w) => [`${w}的煙火好大一朵！我許的願望是……還想跟你一起看！`], (t, n) => `看煙火 ${n} 次`],
  季節: [(t) => `一起${t}`, '花瓣|螢火蟲|落葉|葉子|雪仗|雪球', (w, t) => [`${w}我們一起${t}，好好玩！下次還要去！`, `我還記得${w}${t}的時候，你好厲害！`], (t, n) => `${t} ${n} 次`],
  留畫: [(t) => `你畫了${t}`, '你畫的|畫圖', (w, t) => [`${w}你畫的${t}，我還留著喔！`], (t, n) => `畫${t} ${n} 次`],
  掛: [(t) => `你把${t}掛在牆上`, '掛', (w, t) => [`${w}你把${t}掛起來了，我每天都有看！`], null],
  布置: [(t) => `一起布置${t}`, '布置', (w, t) => [`${w}家裡有${t}的布置，好漂亮喔！明年還要！`], null],
  玻璃: [() => '在霧霧的玻璃上畫畫', '玻璃|畫', (w) => [`${w}你在玻璃上畫的，我都有看到喔！`], (t, n) => `在玻璃上畫畫 ${n} 次`],
  雷: [() => '你在打雷的時候陪我', '雷|怕', (w) => [`${w}打雷的時候，還好有你在。……不可以跟別人說我怕！`], (t, n) => `打雷時陪她 ${n} 次`],
  專心: [(t) => `一起專心 ${t} 分鐘`, '專心|念書|唸書|讀書|工作', (w, t) => [`${w}你好認真喔，專心了 ${t} 分鐘耶！我有在旁邊看！`], (t, n, sum) => `一起專心 ${sum} 分鐘`],
  教: [(t) => `你教我「${t}」`, '教|學', (w, t) => [`${w}你教我的「${t}」，我還有在練喔！要看嗎？`], (t, n) => `教她 ${n} 招`],
  和好: [() => '吵架又和好', '吵架|生氣|和好', (w) => [`${w}我們吵架了，可是有和好。這樣就好！`], null],
  大願望: [(t) => `完成了大願望「${t}」`, '願望', (w, t) => [`${w}的「${t}」是我最喜歡的一天！我都收在心裡！`], (t) => `大願望：${t}`],
  節日: [(t) => `一起過${t}`, '節|過年|生日', (w, t) => [`${w}你陪我過${t}，我好開心喔！`], null],
  劇情: [(t) => `一起演了「${t}」`, '故事|劇情', (w, t) => [`你還記得${w}的「${t}」嗎？我還想再演一次！`, `${w}那個「${t}」的故事，我一直在想後來怎麼了……`], (t, n) => `「${t}」 ${n} 次`],
  圖: [() => '你給我看你的圖', '圖|照片', (w) => [`${w}你給我看的那張圖，我還記得長什麼樣子喔！`], null],
};
export const list = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v.filter((q) => q && q.k in KINDS && Number.isFinite(q.at)).map((q) => ({ k: q.k, t: String(q.t ?? '').slice(0, 20), at: q.at, n: Number.isFinite(q.n) ? q.n : 1, said: Number.isFinite(q.said) ? q.said : 0 })).slice(-MAX) : []; } catch { return []; } })();
let gone = false; const put = () => { if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* 沒關係 */ } }; export const wipe = () => { gone = true; localStorage.removeItem(KEY); };
export function add(k, t = '', at = Date.now()) { if (!Object.hasOwn(KINDS, k)) return; t = String(t).slice(0, 20); const q = list.find((v) => v.k === k && v.t === t && day(v.at) === day(at)); if (q) { q.n++; q.at = at; } else list.push({ k, t, at, n: 1, said: 0 }); while (list.length > MAX) list.shift(); put(); }
export function seed(kept) { if (localStorage.getItem(KEY)) return; for (const q of kept) { if (q.kind === '花' && q.what) add('開', q.what, q.at); if (q.kind === '點心' && q.what) add('菜', q.what, q.at); } list.sort((a, b) => a.at - b.at); put(); } // 第一次用：從收藏裡找回以前的事
export const ago = (at, now = Date.now()) => Math.round((Date.parse(day(now)) - Date.parse(day(at))) / 864e5);
export const when = (n) => (n <= 0 ? '今天' : n === 1 ? '昨天' : n === 2 ? '前天' : n < 7 ? `${n} 天前` : n < 14 ? '上個禮拜' : n < 30 ? '上次' : n < 60 ? '上個月' : '好久以前');
export function recall(now = Date.now()) { // 挑一件不是今天的、最近沒提過的
  const can = list.filter((q) => KINDS[q.k][2] && ago(q.at, now) >= 1 && now - q.said > 4 * 864e5); if (!can.length) return null; const q = can[Math.floor(Math.random() ** 1.6 * can.length)], r = can.length > 3 && Math.random() < 0.5 ? can[can.length - 1 - Math.floor(Math.random() * 3)] : q; r.said = now; put(); return { kind: r.k, thing: r.t, text: fresh('回憶', KINDS[r.k][2](when(ago(r.at, now)), r.t)) };
}
export const any = (now = Date.now()) => list.some((q) => KINDS[q.k][2] && ago(q.at, now) >= 1 && now - q.said > 4 * 864e5);
const tell = (q) => KINDS[q.k][0](q.t);
export function answer(text, now = Date.now()) { // 「昨天我們做了什麼」「你記得我們種的花嗎」。不是在問以前的事就回傳空字串
  if (!/(記得|記不記得|忘記|忘了|上次|之前|昨天|前天|以前|那天|那次|天前|上個?(禮拜|星期|週|月))/.test(text) || !/我們|一起|(你|妳)[^，。]{0,4}(記得|忘)/.test(text) || !/[嗎呢？?]|什麼|哪|記不記得/.test(text) || /(名字|叫什麼|是誰|生日|喜歡)/.test(text)) return '';
  const n = /昨天/.test(text) ? 1 : /前天/.test(text) ? 2 : +(text.match(/(\d+)\s*天前/)?.[1] || 0), all = [...list].sort((a, b) => b.at - a.at), past = all.filter((q) => (n ? ago(q.at, now) === n : ago(q.at, now) >= 1)), old = past.length || n ? past : all, open = /什麼|哪些|哪個|幹嘛/.test(text), plain = open ? text : text.replace(/好玩|玩|遊戲|吃|煮|教|學|工作|圖|畫|雨|怕/g, ''); // 沒說「什麼」時，要講得出是哪件事才算記得
  const by = old.filter((q) => q.t && text.includes(q.t)), topic = by.length ? by : old.filter((q) => new RegExp(KINDS[q.k][1]).test(plain)), l = topic.length ? topic : open && !/吃|玩什麼|教|學|種|堆/.test(text) ? old : []; if (!l.length) return '';
  const top = l.filter((q, i) => l.findIndex((v) => tell(v) === tell(q)) === i).slice(0, 3), w = when(ago(top[0].at, now)), same = top.filter((q) => ago(q.at, now) === ago(top[0].at, now)); return `記得呀！${w}我們${same.map(tell).join('，還').replace(/我們你/g, '你')}！`.replace(/我們你/g, '你').replace(/我們(種的[^，！]*開花了)/, (_, v) => `我們${v}`);
}
export const forAI = (now = Date.now()) => { const days = new Map(); for (const q of [...list].reverse().slice(0, 14)) { const w = when(ago(q.at, now)); if (!days.has(w)) days.set(w, []); const l = days.get(w), v = tell(q); if (!l.includes(v) && l.length < 4) l.push(v); } return [...days].slice(0, 5).map(([w, l]) => `${w}：${l.join('、')}`).join('；'); };
export function tally() { const m = new Map(); for (const q of list) { const f = KINDS[q.k][3]; if (!f) continue; const id = ['玩', '菜', '大願望', '季節', '劇情'].includes(q.k) ? q.k + q.t : q.k, v = m.get(id) || { f, t: q.t, n: 0, sum: 0, at: 0 }; v.n += q.n; v.sum += (+q.t || 0) * q.n; v.at = q.at; m.set(id, v); } return [...m.values()].sort((a, b) => b.n - a.n || b.at - a.at).slice(0, 12).map((v) => v.f(v.t, v.n, v.sum)); }
export const set = (l) => { list.length = 0; list.push(...l); put(); }; // 測試用

export function rename(k, t) { const q = [...list].reverse().find((v) => v.k === k); if (!q) return; q.t = String(t).slice(0, 20); put(); } // 雪人取好名字以後補上去
