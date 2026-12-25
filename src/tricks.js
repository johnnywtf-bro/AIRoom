// 她學會的東西：你教的動作、你教的暗號、你糾正過她的話。存在這台電腦，清掉存檔會一起忘記
import { cleanFrames, MOVES } from './moves.js';
const KEY = 'airoom-tricks', MAX = 30, text = (v, n) => String(v ?? '').replace(/[\s「」『』"'，。！？!?、：:]/g, '').slice(0, n);
export const cleanSteps = (l) => (Array.isArray(l) ? l.slice(0, 10).filter((s) => s && typeof s.move === 'string').map((s) => ({ move: s.move.slice(0, 12), ...(s.place ? { place: String(s.place).slice(0, 12) } : {}), ...(s.thing ? { thing: String(s.thing).slice(0, 40) } : {}), ...(s.dish ? { dish: String(s.dish).slice(0, 12) } : {}), ...(Number.isFinite(+s.times) && +s.times > 0 ? { times: Math.min(20, Math.round(+s.times)) } : {}) })) : []);
const box = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } })();
export const tricks = (Array.isArray(box.tricks) ? box.tricks : []).map((q) => ({ name: text(q?.name, 8), done: Math.max(0, Math.min(99, Math.round(+q?.done || 0))), ...(q?.steps ? { steps: cleanSteps(q.steps) } : { frames: cleanFrames(q?.frames) }) })).filter((q) => q.name && (q.steps?.length || q.frames?.length)).slice(0, MAX);
export const lessons = (Array.isArray(box.lessons) ? box.lessons : []).map((q) => ({ text: String(q?.text || '').slice(0, 80), steps: cleanSteps(q?.steps) })).filter((q) => q.text && q.steps.length).slice(-20);
const put = () => { try { localStorage.setItem(KEY, JSON.stringify({ tricks, lessons })); } catch { /* 存不下就算了 */ } };
export const plain = (t) => text(t, 80);
export const find = (name) => tricks.find((q) => q.name === name);
export function learn(name, what) { // 回傳存好的名字，不行就回傳空字串
  name = text(name, 8); if (!name || name in MOVES) return ''; const old = find(name), i = old ? tricks.indexOf(old) : tricks.length; if (!old && tricks.length >= MAX) tricks.shift(); tricks[Math.min(i, tricks.length)] = { name, done: 0, ...what }; put(); return name;
}
export const forget = (name) => { const i = tricks.findIndex((q) => q.name === name); if (i >= 0) { tricks.splice(i, 1); put(); } };
export const practise = (q, n = 1) => { const was = q.done; q.done = Math.min(99, q.done + n); put(); return was < 4 && q.done >= 4; }; // 做滿四次就熟了
export const clumsy = (q) => Math.max(0, 1 - q.done / 4);
export function correct(said, steps) { const i = lessons.findIndex((q) => plain(q.text) === plain(said)); if (i >= 0) lessons.splice(i, 1); lessons.push({ text: said.slice(0, 80), steps }); while (lessons.length > 20) lessons.shift(); put(); }
export const lesson = (said) => lessons.find((q) => plain(q.text) === plain(said));
export const wipe = () => localStorage.removeItem(KEY);
