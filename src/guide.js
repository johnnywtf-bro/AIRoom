// 新手教學：第一次打開時，她帶你做一遍。做到了就自動下一步，每一步都可以跳過
const KEY = 'airoom-guide', $ = (id) => document.getElementById(id);
export const wipe = () => localStorage.removeItem(KEY);
export function makeGuide(a) { // a：live.js 給的工具
  let n = -1, timer = 0, ring = null; const read = () => localStorage.getItem(KEY), put = (v) => { try { localStorage.setItem(KEY, v); } catch { /* 記不住就下次再問 */ } };
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }, btn = (t, run, main) => el('button', { type: 'button', textContent: t, className: main ? 'main' : '', onclick: run });
  const light = (sel) => { ring?.classList.remove('lit'); ring = sel ? document.querySelector(sel) : null; ring?.classList.add('lit'); };
  const STEPS = [
    { title: '認識一下', text: '她想知道怎麼叫你。', say: '你好！我是大肥魚！你叫什麼名字？', enter: () => a.front(), form: { hint: '你的名字', yes: '告訴她', no: '先不說', run: (v) => a.name(v) }, done: '好，我記住了！' },
    { title: '摸摸她', text: '在右邊點一下她的頭，也可以戳臉、搔肚子。她離太遠的話，先點她一下就會靠近。', say: '你可以摸摸我的頭喔！', enter: () => a.front(), lit: '#shot', on: '摸', done: '欸嘿嘿，好癢！' },
    { title: '給她東西', text: '點一樣東西，或直接拖到右邊的房間。餵她吃東西，肚子那條就會變多。', say: '我肚子有點餓……', tab: 'care', lit: '#gives', on: '給', done: '哇！是給我的嗎！' },
    { title: '跟她說話', text: '在下面打字就好。她聽得懂很多動作，例如「轉圈圈」。', say: '你叫我做什麼都可以！', lit: '#sayform', on: '說', extra: ['幫我打「轉圈圈」', () => a.hear('轉圈圈')], done: '' },
    { title: '還有更多', text: '按「做事」：換房間、點菜、玩遊戲、教她新動作都在這裡。', say: '這裡可以找到好多好玩的！', lit: '#tab-do', on: '做事', done: '' },
    { title: '好了！', text: '她會餓、會累，也會想你，上面三條看得到。剩下的在「設定 → 教學」，備份的方法也在那裡。', say: '那我們以後就是朋友囉！', enter: () => a.happy(), lit: '.needs', last: true },
  ];
  function draw() {
    const s = STEPS[n], box = $('guide'), foot = el('div', { className: 'foot' }); box.hidden = false; $('ask').classList.add('wait1');
    const body = [el('div', { className: 'top' }, el('b', { textContent: s.title }), el('span', { textContent: `${n + 1}／${STEPS.length}` })), el('p', { textContent: s.text + (s.last && a.noAi() ? '這台電腦沒有裝 AI，所以她只會說內建的話。' : '') })];
    if (s.form) { const input = el('input', { maxLength: 8, placeholder: s.form.hint, ariaLabel: s.form.hint, autocomplete: 'off' }), f = el('form', { onsubmit: (e) => { e.preventDefault(); const v = input.value.replace(/[\s，。!！?？、～~「」]/g, ''); if (!v) { input.focus(); return; } s.form.run(v); pass(`${v}！${s.done}`); } }, input, el('button', { textContent: s.form.yes, className: 'main' })); body.push(f); foot.append(btn(s.form.no, () => next())); }
    if (s.extra) foot.append(btn(s.extra[0], s.extra[1], true)); if (s.last) foot.append(btn('開始！', () => stop(), true)); else foot.append(...(s.form ? [] : [btn('下一步', () => next())]), btn('不用教了', () => stop()));
    box.replaceChildren(...body, foot); light(s.lit); if (s.tab) a.tab(s.tab); s.enter?.(); a.say(s.say); box.scrollIntoView?.({ block: 'nearest' });
  }
  function next() { clearTimeout(timer); timer = 0; n++; if (n >= STEPS.length) { stop(); return; } put(String(n)); draw(); }
  function pass(line) { if (timer) return; light(null); if (line) a.say(line); $('guide').querySelectorAll('button, input').forEach((b) => { b.disabled = true; }); $('guide').classList.add('ok'); timer = setTimeout(() => { $('guide').classList.remove('ok'); next(); }, line ? 1900 : 2600); } // 做到了：讓你看完她的反應再下一步
  function stop() { clearTimeout(timer); timer = 0; n = -1; light(null); $('guide').hidden = true; $('guide').classList.remove('ok'); $('ask').classList.remove('wait1'); put('done'); a.ended(); }
  return {
    get on() { return n >= 0; }, get step() { return n; }, stop, start: (from = 0) => { n = Math.max(0, Math.min(STEPS.length - 1, from)) - 1; next(); }, did: (what) => { if (n >= 0 && STEPS[n].on === what) pass(STEPS[n].done); },
    begin: (fresh) => { const v = read(); if (v === 'done') return ''; if (v !== null && +v >= 0) return 'again'; if (fresh) return 'new'; put('done'); return 'old'; }, at: () => +read() || 0, // new 第一次；again 上次做到一半；old 早就認識她了，問一聲就好
  };
}
