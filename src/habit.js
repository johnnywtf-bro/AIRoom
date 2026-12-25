// 作息和習慣：工作室寫的「幾點睡、幾點起床、最愛做什麼、不做什麼、每天固定做的事」。沒寫就照原本的
import * as mods from './mods.js'; import { DOES } from './kinds.js';
const all = () => mods.of('habit'), last = (k) => all().map((q) => q[k]).filter((v) => v !== '' && v !== undefined).pop() ?? '', uniq = (l) => [...new Set(l)];
const spots = (k) => uniq(all().flatMap((q) => q[k] || []).flatMap((n) => DOES[n] || []));
export const hates = () => spots('dont'), likes = () => { const no = hates(); return spots('like').filter((n) => !no.includes(n)); };
export const pace = () => ({ 慢: 2.5, 快: 0.5 }[last('pace')] || 1), wait = () => ({ 常: 0.45, 少: 3.4, 不: Infinity }[last('knock')] || 1);
// 現在是不是她的睡覺時間。沒設就回傳 null，照原本的（深夜）
export function asleep(d = new Date()) { const a = last('bed'), b = last('up'); if (a === '' && b === '') return null; const bed = a === '' ? 23 : +a, up = b === '' ? 6 : +b, h = d.getHours() + d.getMinutes() / 60; return bed === up ? false : bed < up ? h >= bed && h < up : h >= bed || h < up; }
export const early = () => last('up') !== ''; // 有設起床時間：時間到了就起來，不用睡到飽
// 每天固定的事：時間到了十分鐘內都算，一天一次。沒開著就算了，不會補做
const KEY = 'airoom-habit', read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' && Array.isArray(v.l) ? v : {}; } catch { return {}; } }, day = (d) => d.toLocaleDateString('sv');
export const plans = () => all().flatMap((q) => q.daily || []).filter((q) => q.at !== '' && q.act).sort((a, b) => a.at - b.at);
const name = (q) => `${q.at}${q.act}`;
export const due = (d = new Date()) => { const now = d.getHours() * 60 + d.getMinutes(), k = read(), done = k.day === day(d) ? k.l : []; return plans().find((q) => now >= q.at * 60 && now < q.at * 60 + 10 && !done.includes(name(q))) || null; };
export const did = (q, d = new Date()) => { const k = read(), l = k.day === day(d) ? k.l : []; try { localStorage.setItem(KEY, JSON.stringify({ day: day(d), l: [...l, name(q)].slice(-40) })); } catch { /* 存不下就算了 */ } };
export const clock = (v) => `${v < 5 ? '凌晨' : v < 12 ? '早上' : v < 13 ? '中午' : v < 18 ? '下午' : '晚上'} ${Math.floor(v > 12.5 ? v - 12 : v) || 12}${v % 1 ? ' 點半' : ' 點'}`;
export function line() { // 告訴 AI，問她作息時才答得對
  if (!all().length) return ''; const a = last('bed'), b = last('up'), l = uniq(all().flatMap((q) => q.like || [])), n = uniq(all().flatMap((q) => q.dont || [])), p = plans().slice(0, 6); return [a !== '' && `你平常${clock(+a)}睡`, b !== '' && `你平常${clock(+b)}起床`, l.length && `你最愛做的事：${l.join('、')}`, n.length && `你不做的事：${n.join('、')}`, p.length && `你每天固定：${p.map((q) => clock(+q.at) + q.act).join('、')}`].filter(Boolean).join('。'); }
