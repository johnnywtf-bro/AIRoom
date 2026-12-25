// 節日：國曆直接比日期，農曆用系統內建的曆法換算。你跟她說過生日，她也會記得
import { feasts, call } from './mods.js';
const SOLAR = { '1-1': ['新年', '新年快樂！今年也要一起過喔！'], '2-14': ['情人節', '情人節快樂！我有藏一顆巧克力要給你！'], '4-4': ['兒童節', '今天是兒童節！我說什麼都要聽我的！'], '8-8': ['父親節', '今天是父親節！我練了搥背，要不要驗收？'], '10-31': ['萬聖節', '不給糖就搗蛋！'], '12-24': ['平安夜', '平安夜快樂！我把襪子掛好了！'], '12-25': ['聖誕節', '聖誕快樂！有我的禮物嗎？'], '12-31': ['跨年', '今天可以晚睡對不對？我們一起倒數！'] };
const LUNAR = { '1-1': ['春節', '新年快樂，恭喜發財！紅包拿來～'], '1-15': ['元宵節', '元宵節快樂！湯圓一人一碗，燈籠一人一個！'], '5-5': ['端午節', '端午節快樂！粽子我要包蛋黃的！'], '8-15': ['中秋節', '中秋節快樂！我們去窗戶旁邊看月亮！'] };
export const lunar = (d) => { const iso = d.toLocaleDateString('sv'); if (iso >= '2027-02-06' && iso < '2027-03-08') return `1-${Math.round((new Date(iso) - new Date('2027-02-06')) / 864e5) + 1}`; /* 這年春節卡在半夜，系統曆法整個月都會晚一天 */ try { const p = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric' }).formatToParts(d), v = (t) => p.find((q) => q.type === t)?.value; return `${v('month')}-${v('day')}`; } catch { return ''; } };
export const mom = (d) => { const q = new Date(d.getFullYear(), 4, 1); return 1 + ((7 - q.getDay()) % 7) + 7; }; // 母親節是五月第二個星期天，回傳幾號
export const onDay = (q, d) => { const l = lunar(d); return q.dates.some((v) => (v.cal === '農曆' ? l === `${v.m}-${v.d}` : v.m === d.getMonth() + 1 && v.d === d.getDate())); }; // 你自己訂的節日
export const birthday = (d, memory) => { const b = memory.map((m) => m.match(/生日是(\d{1,2})月(\d{1,2})日/)).find(Boolean); return !!b && +b[1] === d.getMonth() + 1 && +b[2] === d.getDate(); };
export function feast(d, memory) {
  const key = `${d.getMonth() + 1}-${d.getDate()}`; if (birthday(d, memory)) return { name: '你的生日', say: '生日快樂！今天你最大，蛋糕分你一大半！', gift: '草莓蛋糕' };
  const own = feasts().find((q) => onDay(q, d)); if (own) return { name: own.name, say: call(own.say || `今天是${own.name}！`), gift: own.gift || '草莓蛋糕', hat: own.hat };
  const f = SOLAR[key] || (d.getMonth() === 4 && d.getDate() === mom(d) ? ['母親節', '母親節快樂！要跟照顧你的人說謝謝喔！我幫你做卡片！'] : LUNAR[lunar(d)]); return f ? { name: f[0], say: f[1], gift: '草莓蛋糕', hat: /平安夜|聖誕/.test(f[0]) ? '聖誕帽' : '' } : null;
}
