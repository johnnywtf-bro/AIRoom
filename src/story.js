// 演你寫的劇情：一步一步做，遇到選項就等你按，可以跳到別的段落
import * as mods from './mods.js';
const KEY = 'airoom-story', real = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } })(); if (!Array.isArray(real.done)) real.done = []; if (!Array.isArray(real.notes)) real.notes = [];
let gone = false; const store = () => { if (gone) return; real.done = real.done.slice(-300); real.notes = real.notes.slice(-300); try { localStorage.setItem(KEY, JSON.stringify(real)); } catch { /* 沒關係 */ } }; export const wipe = () => { gone = true; localStorage.removeItem(KEY); };
export function makeStory(a, dry) { // a：能對她做的事。dry：在工作室試演，不留紀錄
  let on = null, timer = 0; const list = dry ? [] : mods.of('event').filter((q) => q.steps.length), box = dry ? { done: [], notes: [] } : real, put = dry ? () => {} : store;
  const can = (q) => (!q.once || !box.done.includes(q.id)) && (!q.rooms.length || q.rooms.includes(a.room)) && (!q.time.length || q.time.includes(a.time())) && (!q.sky.length || q.sky.includes(a.sky()));
  const wait = (ms) => { const me = on; clearTimeout(timer); timer = setTimeout(() => on === me && next(), ms); }, jump = (n) => { const i = on.q.steps.findIndex((s) => s.do === '段' && s.label === n); if (i >= 0) on.i = i; else if (n) on.i = 1e9; }; // 找不到那一段就結束
  function next() { // 一口氣最多跳 200 次，不會繞圈圈停不下來
    if (!on) return; if (on.n++ > 200) { stop(); return; } const s = on.q.steps[on.i++]; if (s) a.at?.(on.i - 1); if (!s) { end(); return; } const me = on;
    switch (s.do) {
      case '說': if (s.text) { a.say(mods.call(s.text), s.feel); wait(1400 + s.text.length * 130); } else next(); break;
      case '動': if (!s.move || !a.act(s.move, () => on === me && next())) next(); break; case '走': if (!a.go(s.place, () => on === me && next())) next(); break;
      case '問': { const l = s.opts.filter((q) => q.t); if (!l.length) { next(); break; } const text = mods.call(s.text || '你選一個！'); a.say(text, '開心'); a.ask(text, l.map((q) => [q.t, () => { if (on !== me) return; a.ask(null); a.said(text, q.t); if (q.say) a.say(mods.call(q.say), '開心'); if (q.go) jump(q.go); wait(q.say ? 1400 + q.say.length * 130 : 300); }])); break; }
      case '等': wait(s.sec * 1000); break; case '給': a.give(s.thing); wait(1500); break; case '圖': if (!s.img || !a.show(s.img, () => on === me && next())) next(); break; case '聲': if (s.sound) a.play(s.sound); wait(200); break;
      case '天': a.setSky(s.sky); wait(700); break; case '時': a.setTime(s.time); wait(700); break; case '心': a.mood(s.mood); next(); break; case '日': if (s.text) a.log(mods.call(s.text)); next(); break;
      case '記': if (s.key && !box.notes.includes(s.key)) { box.notes.push(s.key); put(); } next(); break; case '如': if (box.notes.includes(s.key)) jump(s.go); next(); break; case '跳': jump(s.go); next(); break; case '完': end(); break; default: next();
    }
  }
  const end = () => { const q = on.q; stop(); if (!box.done.includes(q.id)) { box.done.push(q.id); put(); } a.ended(q); };
  const stop = () => { if (!on) return; on = null; clearTimeout(timer); a.ask(null); };
  const start = (q, i = 0) => { if (!q) return false; stop(); if (dry) box.notes = []; on = { q, i, n: 0 }; a.begin(); wait(250); return true; };
  return { list, can, start, stop, get on() { return on?.q || null; }, named: (n) => list.find((q) => q.name === n), auto: () => list.filter((q) => q.how === 'auto'), buttons: () => list.filter((q) => q.how === 'button' && can(q)), hear: (t) => { const p = mods.plain(t); return list.find((q) => q.how === 'word' && can(q) && q.words.some((w) => p.includes(mods.plain(w)))); }, first: () => list.find((q) => q.how === 'open' && can(q)) };
}
