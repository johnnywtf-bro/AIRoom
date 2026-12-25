// 你在工作室幫她寫的個性。小模型很容易學例子、忘記設定，所以：例子也要用她的口氣，設定在最後再說一次，能用程式保證的就不靠 AI
import * as mods from './mods.js';
const KEY = 'airoom-voice', ASK = ['你好', '今天好累', '我弟弟考上大學了', '你在幹嘛', '你喜歡我嗎', '要不要一起玩', '你最喜歡什麼', '我要去睡了'], NOTE = { 我弟弟考上大學了: '對方的弟弟考上大學了' };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, hash = (t) => { let h = 7; for (const c of t) h = (h * 31 + c.codePointAt(0)) >>> 0; return h.toString(36); };
export const lines = (t) => { const l = []; let me = ''; for (const r of String(t || '').split('\n')) { const m = r.match(/^\s*(你|我|她|他)\s*[：:]\s*(.+)$/); if (!m) continue; if (/[你我]/.test(m[1])) me = m[2].trim(); else if (me) { l.push([me, m[2].trim()]); me = ''; } } return l; };
export function soul() { // 沒有寫「她是怎樣的人」就是 null，照原本的大肥魚
  const all = mods.me.all, nature = all.map((q) => q.nature).filter(Boolean).join('\n'); if (!nature) return null; const you = all.find((q) => q.you)?.you || '', tail = all.find((q) => q.tail)?.tail || '', self = nature.match(/自稱(?:是|為)?[「『"]([^」』"]{1,6})[」』"]/)?.[1] || '', own = all.flatMap((q) => lines(q.eg)), key = hash([mods.me.who, nature, you, tail, self].join('|'));
  return { who: mods.me.who, nature, you, tail, self, own, key, bans: bans() };
}
export const bans = () => mods.me.all.flatMap((q) => String(q.hate || '').split(/[、，,；;。\n]/)).map((t) => t.trim().replace(/^(請)?(不要|不可以|不能|別|不准)?(再)?(提到|提起|提|說到|說|講到|講|問)?/, '').replace(/^[「『]|[」』]$/g, '').trim()).filter((t) => t && t.length < 9);
export async function examples(s, ask) { // 你沒寫夠例子時，請 AI 先用她的口氣寫幾句，存起來以後都用這幾句
  if (s.own.length >= 5) return s.own; const kept = read(); if (kept.key !== s.key) { let l = []; try { l = (await ask(s, ASK)).filter((q) => q[1]); } catch { /* 下次再試 */ } if (l.length < 4) return s.own; Object.assign(kept, { key: s.key, l }); localStorage.setItem(KEY, JSON.stringify({ key: s.key, l })); } return [...kept.l.filter((q) => !s.own.some((v) => v[0] === q[0])), ...s.own];
}
export const note = (me) => NOTE[me] || '', feel = (me) => ({ 你好: '開心', 今天好累: '難過', 我弟弟考上大學了: '驚訝', 你喜歡我嗎: '害羞', 要不要一起玩: '開心', 你最喜歡什麼: '開心' })[me] || '普通';
export const ideas = (s, ask) => ask(s, ASK); // 工作室的「請 AI 寫幾句」
// 問她喜歡、害怕、討厭什麼：答案就寫在設定裡，找出那一句，回答一定要照著說
const bits = (t) => { const o = new Set(), c = t.replace(/(最|很|也|超|非常|特別)?(喜歡|害怕|怕|討厭)|[，。、的了是]/g, ''); for (let i = 0; i < c.length - 1; i++) o.add(c.slice(i, i + 2)); return o; };
export function fact(text, s) { const v = text.match(/你.{0,6}(喜歡|怕|討厭)(?!我).{0,4}(什麼|哪|誰)|你.{0,4}(喜歡|怕|討厭)(?!我)[^，。]{1,8}嗎/), k = v && (v[1] || v[3]); if (!k) return ''; const l = s.nature.split(/[，。；;！\n]/).map((q) => q.trim()).filter((q) => q.includes(k)); if (v[3]) { const o = bits(text); return l.find((q) => [...bits(q)].some((b) => o.has(b))) || ''; } return l.find((q) => q.includes('最')) || l[0] || ''; }
export const says = (say, f) => [...bits(f)].some((b) => say.includes(b)) || f.length < 4;
let quiet = 0; export function dress(say, s) { // 稱呼、自稱、口頭禪：由程式保證，不會忘記也不會一直重複
  const cut = s.tail && new RegExp(`(的)?${mods.esc(s.tail)}(?=[。！？!?～~…，、\\s]|$)`, 'g'); if (cut) say = say.replace(cut, '').replaceAll(`${s.you}${s.who}`, `${s.you}，${s.who}`).replace(/^[，、。！？\s]+/, ''); if (s.self) say = say.replace(/我(?!們)/g, s.self).replaceAll(s.self + s.self.slice(-1), s.self);
  if (s.you) { if (say.includes(s.you)) quiet = 0; else if (++quiet >= 2 && !/^[^，。！？]{0,3}[，！]?(您|晚安|再見)/.test(say)) { say = `${s.you}，${say}`; quiet = 0; } } return mods.tail(say);
}
export const plain = (say) => { const s = soul(); return s?.self ? say.replace(/我(?!們)/g, s.self) : say; }; // 內建的句子也用她的自稱
