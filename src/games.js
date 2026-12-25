// 一起玩。a 是 live.js 給的工具；一次只玩一個。加新遊戲：寫一個函式、加進最下面的 ALL 和 wants
import { moveAt } from './moves.js'; import { RIDDLES, fresh } from './fun.js';
export const NAMES = ['猜拳', '躲貓貓', '丟接球', '木頭人', '記動作', '猜數字', '猜謎語', '你畫我猜'];
const pick = (l) => l[Math.floor(Math.random() * l.length)], HANDS = ['剪刀', '石頭', '布'], IMG = { 剪刀: 'rps_scissors', 石頭: 'rps_rock', 布: 'rps_paper' }, KEY = 'airoom-games';
export const best = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? { win: +v.win || 0, lose: +v.lose || 0, rally: +v.rally || 0, found: +v.found || 0, wood: +v.wood || 0, copy: +v.copy || 0, guess: +v.guess || 0, riddle: +v.riddle || 0 } : null; } catch { return null; } })() || { win: 0, lose: 0, rally: 0, found: 0, wood: 0, copy: 0, guess: 0, riddle: 0 };
let gone = false; const put = () => { if (!gone) try { localStorage.setItem(KEY, JSON.stringify(best)); } catch { /* 沒關係 */ } }; export const wipe = () => { gone = true; localStorage.removeItem(KEY); };
export const beats = (x, y) => (HANDS.indexOf(x) - HANDS.indexOf(y) + 3) % 3; // 0 平手、1 x 贏、2 x 輸
export const wants = (t) => (/不要|不想|不玩/.test(t) ? '' : /你畫我猜|我畫你猜|畫圖猜|猜我畫/.test(t) ? '你畫我猜' : /猜拳|剪刀石頭布|剪刀.?石頭.?布/.test(t) ? '猜拳' : /(玩|來|再)[^，。]{0,4}(躲貓貓|捉迷藏)|^(躲貓貓|捉迷藏)/.test(t) ? '躲貓貓' : /(丟接球|傳接球|接球|丟球給|互相丟球)/.test(t) ? '丟接球' : /^(一二三)?木頭人[！!吧嘛]?$|(玩|來|再)[^，。]{0,4}木頭人/.test(t) ? '木頭人' : /^(記動作|跟我做)[吧嘛]?$|(玩|來|再)[^，。]{0,4}(記動作|跟我做)|記憶遊戲/.test(t) ? '記動作' : /猜數字|終極密碼/.test(t) ? '猜數字' : /(猜|出|考|說|玩|來)[^，。]{0,5}謎(語|題)?|^謎語/.test(t) ? '猜謎語' : '');
const NUM = '零一二三四五六七八九'; export const number = (t) => { const m = t.match(/\d+/); if (m) return +m[0]; const c = t.match(/([一二兩三四五六七八九])?十([一二三四五六七八九])?|[一二兩三四五六七八九]/); if (!c) return NaN; const v = (q) => NUM.indexOf(q === '兩' ? '二' : q); return c[0].includes('十') ? (c[1] ? v(c[1]) : 1) * 10 + (c[2] ? v(c[2]) : 0) : v(c[0]); };
export function makeGames(a, more) { // more：節日、四季和畫圖的活動在 parties.js
  let g = null; const ask = (text, buttons = []) => a.ask('game', { text, buttons: [...buttons, ['不玩了', () => { stop(); a.say(pick(['好吧～下次再玩！', '那下次換我贏！'])); }]] });
  const stop = () => { if (!g) return; g.end?.(); g = null; a.ask('game', null); a.home(); };
  const over = (line, feel, mood) => { const n = g.name; g.end?.(); g = null; a.ask('game', { text: line, buttons: [['再玩一次', () => start(n)], ['好了', () => a.ask('game', null)]] }); a.say(line, feel); a.gain('mood', mood); a.happy(2); a.grow('好動', 2); a.done?.(n); put(); a.home(); };

  function rps() {
    g = { name: '猜拳', phase: 'wait', t: 0, mine: 0, yours: 0, her: '石頭' }; a.front(); const show = () => ask(`剪刀、石頭、布！　你 ${g.yours}：${g.mine} 她　（先贏三次）`, HANDS.map((h) => [h, () => play(h)]));
    const play = (h) => { if (g?.phase !== 'wait' || !a.arrived()) return; g.her = HANDS[Math.floor(Math.random() * 3)]; g.you = h; g.phase = 'shake'; g.t = 0; a.say('剪刀、石頭、布！', '開心'); };
    g.answer = (t) => { const h = HANDS.find((q) => t.includes(q)) || (/拳頭/.test(t) ? '石頭' : /剪/.test(t) ? '剪刀' : ''); if (!h || t.length > 8) return false; play(h); return true; };
    g.step = (dt) => { g.t += dt; if (g.phase === 'shake' && g.t > 1.15) { g.phase = 'show'; g.t = 0; const r = beats(g.her, g.you); g.r = r; if (r === 1) g.mine++; else if (r === 2) g.yours++; a.sound(r === 1 ? 760 : r === 2 ? 240 : 480, 0.15, 0.12); a.say(r === 0 ? pick(['一樣！再來！', '你學我！']) : r === 1 ? pick(['耶！我贏了！', '嘿嘿，我好厲害！']) : pick(['啊——輸了……', '再一次！剛剛不算！']), r === 1 ? '開心' : r === 2 ? '難過' : '驚訝'); show(); }
      else if (g.phase === 'show' && g.t > 2.3) { if (g.mine >= 3) { best.lose++; over('我先贏三次！今天我最強！', '開心', 14); } else if (g.yours >= 3) { best.win++; over('你贏了……你是不是偷練過！', '驚訝', 10); } else { g.phase = 'wait'; g.t = 0; } } };
    g.pose = (s) => { const t = g.t, k = g.phase === 'shake' ? Math.abs(Math.sin(t * 8.2)) : 0, y = g.phase === 'show' ? 470 : 600 - 120 * k; s.hands = [[430, 770], [690, y + 70]]; s.hold = { img: a.props[IMG[g.phase === 'show' ? g.her : '石頭']], size: g.phase === 'show' ? 330 : 250, x: 715, y, over: true }; s.lid = 0; s.mouth = g.phase === 'shake' ? 'big' : 'cat'; s.brow = 1; s.ear = 0.6; s.press = 0.05 * k;
      if (g.phase === 'show') { if (g.r === 1) { s.eyes = 'happy'; s.mouth = 'big'; s.hop = 0.06 * Math.abs(Math.sin(t * 7)); s.float = { name: 'mark_note', t }; } else if (g.r === 2) { s.mouth = 'pout'; s.puff = t > 0.8 ? 1 : 0; s.ear = -0.8; s.brow = 1; s.nod = 14; } else { s.eyes = 'spark'; s.mouth = 'o'; } } return s; };
    show();
  }

  function seek() {
    g = { name: '躲貓貓', phase: 'count', t: 0, tries: 5, last: 6, wait: 0, words: '' }; a.blind(true); a.say('你閉眼睛！我要去躲了，不可以偷看！', '開心'); a.stay();
    const show = (more = '') => ask(`${more}她躲在哪裡？在右邊點點看。（還可以點 ${g.tries} 次）`, [['給我提示', () => { if (g?.phase === 'seek') g.wait = 99; }]]); ask('她正在躲……');
    g.end = () => { a.blind(false); a.her.hop = 0; };
    g.step = (dt) => { g.t += dt;
      if (g.phase === 'count') { const n = Math.ceil(5 - g.t * 1.25); if (n !== g.last && n > 0 && n < 6) { g.last = n; a.sound(520, 0.08, 0.1); } g.words = g.t < 0.3 ? '' : `${Math.max(1, n)}……`; if (g.t > 4) { g.spot = a.hide(); g.phase = 'seek'; g.t = 0; g.words = ''; a.blind(false); a.say('好了——！', '開心'); show(); } return; }
      if (g.phase === 'found') { a.her.hop = 0.09 * Math.abs(Math.sin(g.t * 8)); if (g.t > 1.5) { a.her.hop = 0; over(g.won ? pick(['被你找到了！你好厲害！', '你怎麼知道我在這裡！']) : '鏘鏘！我在這裡！你沒找到！', '開心', 12); a.front('greet'); } return; }
      g.wait += dt; if (g.wait > 9) { g.wait = 0; g.pop = 1.5; a.say(pick(['嘻嘻……', '……看不到我……', '（好像有聲音）']), '害羞'); } g.pop = Math.max(0, (g.pop || 0) - dt); a.her.hop = g.pop ? (g.spot.pop + 0.1) * Math.sin((1 - g.pop / 1.5) * Math.PI) : 0; };
    g.click = (e) => { if (g.phase !== 'seek') return true; if (a.closeTo(e, 0.075)) { g.phase = 'found'; g.t = 0; g.won = true; best.found++; a.sound(880, 0.2, 0.15); return true; } g.tries--; a.sound(190, 0.12, 0.14); if (g.tries < 1) { g.phase = 'found'; g.t = 0; g.won = false; } else { const far = a.farFrom(e); show(far < 0.18 ? '很近了！' : far > 0.45 ? '好遠喔～' : '不是這裡！'); } return true; };
    g.pose = (s) => ({ ...s, ...(g.phase === 'found' ? { eyes: 'happy', mouth: 'big', hands: [[150, 372], [850, 372]], ear: 1 } : { press: 0.1, lid: 0, mouth: 'cat', ear: 0.4, hands: [[420, 560], [580, 560]] }) });
  }

  function toss() {
    g = { name: '丟接球', phase: 'you', t: 0, n: 0, moving: true }; a.stay(0, -1.9); const show = (more = '') => ask(`${more}${g.phase === 'you' ? '點地板，把球丟給她' : g.phase === 'back' ? '球來了！快點球！' : '她去接了……'}　（連續 ${g.n} 次${best.rally ? `，最多 ${best.rally}` : ''}）`); show();
    const miss = (line) => { if (g.n > best.rally) { best.rally = g.n; a.log(`我們丟接球連續接了 ${g.n} 次，是最多的一次！`); put(); } g.n = 0; g.phase = 'you'; show(line); };
    const count = () => { g.n++; if (g.n > best.rally) { best.rally = g.n; put(); } a.sound(660 + g.n * 30, 0.08, 0.12); };
    g.end = () => { g.fly?.stop(); if (g.got) a.her.item = null; };
    g.click = (e) => {
      if (g.phase === 'you') { const p = a.floorPoint(e); if (!p) return true; g.phase = 'out'; g.t = 0; g.len = Math.max(1.15, 1.6 - g.n * 0.04); g.p = p; const from = a.V(0, 2.5, 2.4); g.fly = a.fly(a.ball, (t) => { const u = Math.min(1, t / g.len); return from.clone().lerp(p, u).add(a.V(0, 1.1 * u * (1 - u) + 0.05, 0)); }, g.len + 0.05, 0.2); a.run(p); a.sound(420, 0.1, 0.1); show(); return true; }
      if (g.phase === 'back' && g.t / g.len > 0.42) { const [x, y] = a.screenAt(g.fly.at()), [u, v] = a.pointer(e); if (Math.hypot(x - u, (y - v) * 0.72) < 0.13) { g.fly.stop(); count(); g.phase = 'you'; show('接到了！'); } } return true; };
    g.step = (dt) => { g.t += dt;
      if (g.phase === 'out' && g.t >= g.len) { const d = Math.hypot(a.her.p.x - g.p.x, a.her.p.z - g.p.z); if (d < 0.34) { count(); g.phase = 'hers'; g.t = 0; g.got = true; a.halt(); a.her.item = { give: a.ballGive, stage: 0, own: true }; if (g.n % 4 === 1) a.say(pick(['接到了！', '看我的！', '嘿！']), '開心'); } else { a.sound(120, 0.12, 0.2); a.say(pick(['啊！太遠了啦！', '漏掉了……再一次！']), '驚訝'); miss('她沒接到。'); } }
      else if (g.phase === 'hers' && g.t > 0.75) { a.her.item = null; g.got = false; g.phase = 'back'; g.t = 0; g.len = Math.max(1.15, 1.8 - g.n * 0.05); const from = a.her.p.clone().add(a.V(0, 0.3, 0)), to = a.V((Math.random() - 0.5) * 1.5, 2.45 + Math.random() * 0.5, 2.3), len = g.len; g.fly = a.fly(a.ball, (t) => { const u = Math.min(1, t / len); return from.clone().lerp(to, u).add(a.V(0, 0.9 * u * (1 - u), 0)); }, len + 0.02, (t) => 0.125 + 0.2 * Math.min(1, t / len)); a.sound(480, 0.1, 0.1); show(); }
      else if (g.phase === 'back' && g.t >= g.len) { a.knock(); a.say(pick(['啊，打到玻璃了！', '你要接啊！']), '驚訝'); miss('沒接到。'); } };
    g.pose = (s) => { const u = g.t / 0.75; if (g.phase === 'hers') return { ...s, lid: 0, eyes: 'happy', mouth: 'big', hands: [[424 - 90 * u, 700 - 260 * u], [576 + 60 * u, 700 - 260 * u]], hold: { img: a.ball, size: 210 }, press: 0.06 * u }; if (g.phase === 'back' && g.t < 0.4) return { ...s, eyes: 'happy', mouth: 'big', hands: [[600, 560], [820, 520]], reach: [1.2, 1.4], lean: 0.1 }; return { ...s, lid: 0, eyes: g.phase === 'you' ? '' : 'spark', mouth: 'big', ear: 0.8, hands: [[330, 610], [670, 610]], hop: 0.02 * Math.abs(Math.sin(g.t * 7)) }; };
  }
  function wood() { // 一二三木頭人：她背對你時往前走，她回頭時不可以動
    const GOAL = 14, TURNS = 6; g = { name: '木頭人', phase: 'count', t: 0, at: 0, turn: 1, len: 2.6, last: -9, clock: 0, words: '' }; a.front();
    const show = (more = '') => { ask(`${more}還有 ${GOAL - g.at} 步，第 ${g.turn}／${TURNS} 次。她背對你時一直點右邊，她回頭就不要動！`, [['往前一步', () => walk()]]); a.zoom(1 + 0.4 * (g.at / GOAL)); };
    const walk = () => { if (!g || g.name !== '木頭人' || !a.arrived() || g.clock - g.last < 0.2 || !['count', 'look'].includes(g.phase)) return; if (g.phase === 'look') { if (g.t < 0.35) return; g.phase = 'caught'; g.t = 0; g.words = ''; g.at = Math.max(0, g.at - 5); a.sound(180, 0.2, 0.18); a.say(pick(['抓到了！你動了！退後五步！', '我看到你動了喔！']), '開心'); show('被抓到了！'); return; }
      g.last = g.clock; g.at++; a.sound(300 + g.at * 18, 0.05, 0.08); if (g.at >= GOAL) { g.phase = 'win'; g.t = 0; g.words = ''; a.sound(880, 0.25, 0.15); a.say('啊！你碰到我了！', '驚訝'); ask('你碰到她了！'); a.zoom(1.4); } else show(); };
    const again = () => { g.turn++; if (g.turn > TURNS) { over('時間到！我守住了！你下次走快一點！', '開心', 12); return; } g.phase = 'count'; g.t = 0; g.len = 1.5 + Math.random() * 2.3; show(); };
    g.end = () => a.zoom(1); g.click = () => { walk(); return true; };
    g.step = (dt) => { if (!a.arrived()) return; g.clock += dt; g.t += dt;
      if (g.phase === 'count') { const u = g.t / g.len; g.words = u < 0.25 ? '一……' : u < 0.5 ? '一、二……' : u < 0.78 ? '一、二、三……' : '一、二、三，木頭……'; if (u >= 1) { g.phase = 'look'; g.t = 0; g.stay = 1.3 + Math.random() * 1.3; g.words = '木頭人！'; a.sound(620, 0.12, 0.14); } }
      else if (g.phase === 'look' && g.t > g.stay) again(); else if (g.phase === 'caught' && g.t > 1.7) again(); else if (g.phase === 'win' && g.t > 1.6) { best.wood++; over(pick(['你贏了！你走路都沒有聲音耶！', '好厲害！你是忍者嗎？']), '驚訝', 14); } };
    g.pose = (s) => { const t = g.t; if (g.phase === 'count') return { ...s, back: true, hands: [[440, 470], [560, 470]], tilt: 0.05 * Math.sin(t * 5), press: 0.02 * Math.abs(Math.sin(t * 5)), ear: 0.4 * Math.sin(t * 5) }; if (g.phase === 'look') return { ...s, lid: 0, brow: 0.6, mouth: 'flat', turn: 0.55 * Math.sin(t * 2.6), hands: [[395, 775], [605, 775]], ear: 0.9 }; if (g.phase === 'caught') return { ...s, eyes: 'happy', mouth: 'big', hands: [[395, 775], [850 + 30 * Math.sin(t * 13), 380]], ear: 1, hop: 0.04 * Math.abs(Math.sin(t * 8)) }; return { ...s, eyes: 'spark', mouth: 'o', hands: [[150, 372], [850, 372]], ear: 1, hop: 0.08 * Math.abs(Math.sin(t * 7)) }; };
    show();
  }

  function copy() { // 記動作：她做一串，你照順序按
    const SET = [['跳', 1, 0.75], ['揮手', 2, 1], ['轉圈', 1, 0.95], ['拍手', 3, 0.96]], add = () => { let i = Math.floor(Math.random() * 4); if (g.seq.length > 1 && g.seq.slice(-2).every((q) => q === i)) i = (i + 1) % 4; g.seq.push(i); };
    g = { name: '記動作', phase: 'ready', t: 0, seq: [], i: 0, n: 0, act: -1 }; add(); add(); a.front(); const speed = () => Math.min(1.5, 1 + g.seq.length * 0.05);
    const show = (more = '') => ask(`${more}${g.phase === 'you' ? `換你！照順序按（${g.i}／${g.seq.length}）` : '看好喔，等一下換你按！'}${best.copy ? `　最多記住 ${best.copy} 個` : ''}`, g.phase === 'you' ? SET.map(([n], i) => [n, () => press(i)]) : []);
    const press = (i) => { if (g?.phase !== 'you') return; g.act = i; g.t = 0; a.sound(420 + i * 130, 0.12, 0.13); if (g.seq[g.i] !== i) { const n = g.seq.length - 1; g.phase = 'lost'; g.right = SET[g.seq[g.i]][0]; if (n > best.copy && n > 1) { best.copy = n; a.log(`我們玩記動作，你記住了 ${n} 個，是最多的一次！`); } a.say(`不對啦，是「${g.right}」！`, '驚訝'); ask(`答案是「${g.right}」。`); return; }
      g.i++; if (g.i < g.seq.length) { show(); return; } if (g.seq.length > best.copy) best.copy = g.seq.length; put(); g.phase = 'good'; a.say(pick(['答對了！再多一個！', '哇！你記性好好！', '全對！下一關！']), '開心'); ask('全對！'); };
    g.answer = (t) => { const i = SET.findIndex(([n]) => t.includes(n)); if (i < 0 || g.phase !== 'you' || t.length > 6) return false; press(i); return true; };
    g.step = (dt) => { if (!a.arrived()) return; g.t += dt;
      if (g.phase === 'ready' && g.t > 1) { g.phase = 'show'; g.t = 0; g.n = 0; a.sound(420 + g.seq[0] * 130, 0.12, 0.13); }
      else if (g.phase === 'show' && g.t * speed() > SET[g.seq[g.n]][2] + 0.4) { g.n++; g.t = 0; if (g.n >= g.seq.length) { g.phase = 'you'; g.i = 0; g.act = -1; a.say('換你！', '開心'); show(); } else a.sound(420 + g.seq[g.n] * 130, 0.12, 0.13); }
      else if (g.phase === 'good' && g.t > 1.5) { if (g.seq.length >= 12) { over('十二個！你是記憶大王！我記不住了啦！', '驚訝', 18); return; } add(); g.phase = 'ready'; g.t = 0.4; show(); }
      else if (g.phase === 'lost' && g.t > 2) over(`你記住了 ${Math.max(0, g.seq.length - 1)} 個！再來一次嘛！`, '開心', 12); };
    g.pose = (s) => { const run = (i, t) => { const [n, times, len] = SET[i]; return t < len ? { ...s, ...moveAt(n, t, times) } : { ...s, lid: 0, mouth: 'cat' }; }; if (g.phase === 'show') return run(g.seq[g.n] ?? 0, g.t * speed()); if (g.phase === 'you' && g.act >= 0 && g.t < 1) return run(g.act, g.t); if (g.phase === 'good') return { ...s, eyes: 'happy', mouth: 'big', hands: [[150, 372], [850, 372]], hop: 0.06 * Math.abs(Math.sin(g.t * 8)), ear: 1, float: { name: 'mark_note', t: g.t } }; if (g.phase === 'lost') return { ...s, lid: 0, mouth: 'o', brow: 1, hands: [[350, 604], [650, 604]], tilt: 0.08 * Math.sin(g.t * 5) }; return { ...s, lid: 0, eyes: g.phase === 'you' ? '' : 'spark', mouth: 'cat', tilt: 0.1 * Math.sin(g.t * 2), ear: 0.6 }; };
    show();
  }

  function guess() { // 猜數字：她想一個，你來猜
    g = { name: '猜數字', phase: 'you', t: 9, lo: 1, hi: 50, left: 7, her: 1 + Math.floor(Math.random() * 50), mood: '' }; a.front(); a.say('我想好一個數字了！你猜！', '開心');
    const show = (more = '') => { const { lo, hi } = g, w = hi - lo, l = [...new Set([0.25, 0.5, 0.75].map((k) => Math.round(lo + w * k)))]; ask(`${more}在 ${lo} 到 ${hi} 之間。點一個，或自己打數字。（還有 ${g.left} 次${best.guess ? `，最快 ${best.guess} 次猜中` : ''}）`, l.map((n) => [String(n), () => take(n)])); };
    const take = (n) => { if (g?.phase !== 'you') return; if (n < g.lo || n > g.hi) { show(`${n} 不在裡面啦！`); return; } g.left--; g.t = 0; const near = Math.abs(n - g.her) <= 3 && g.hi - g.lo > 8 ? '好近好近！' : '';
      if (n === g.her) { const used = 7 - g.left; if (!best.guess || used < best.guess) best.guess = used; g.phase = 'end'; g.mood = 'win'; a.sound(880, 0.25, 0.15); a.say(`就是 ${n}！你怎麼知道！`, '驚訝'); ask(`猜中了！用了 ${used} 次。`); return; }
      if (n < g.her) { g.lo = n + 1; g.mood = 'up'; } else { g.hi = n - 1; g.mood = 'down'; } a.sound(n < g.her ? 560 : 320, 0.12, 0.12); if (g.left < 1) { g.phase = 'end'; g.mood = 'lose'; a.say(`嘿嘿，答案是 ${g.her}！`, '開心'); ask(`沒猜到，答案是 ${g.her}。`); return; } a.say(near + (g.mood === 'up' ? pick(['再大一點！', '太小了啦！']) : pick(['再小一點！', '太大了啦！'])), '開心'); show(near); };
    g.answer = (t) => { if (t.length > 8 || g.phase !== 'you') return false; const n = number(t); if (!Number.isFinite(n)) return false; take(n); return true; };
    g.step = (dt) => { g.t += dt; if (g.phase === 'end' && g.t > 2.2) over(g.mood === 'win' ? pick(['你會讀心術！再一次！', '下次我要想一個更難的！']) : '我贏了！數字藏得很好吧！', '開心', 12); };
    g.pose = (s) => { const t = g.t; if (g.mood === 'win') return { ...s, eyes: 'spark', mouth: 'o', hands: [[350, 604], [650, 604]], hop: 0.05 * Math.abs(Math.sin(t * 8)), ear: 1 }; if (g.mood === 'lose') return { ...s, eyes: 'happy', mouth: 'big', hands: [[395, 775], [605, 775]], ear: 0.8, float: { name: 'mark_note', t } }; if (t < 1.5 && g.mood === 'up') return { ...s, lid: 0, mouth: 'big', hands: [[158, 262], [842, 262]], press: -0.06, hop: 0.05 * Math.abs(Math.sin(t * 7)), ear: 0.9 }; if (t < 1.5 && g.mood === 'down') return { ...s, lid: 0, mouth: 'o', hands: [[400, 840], [600, 840]], press: 0.2, nod: 14, ear: -0.4 }; return { ...s, lid: 0.05, mouth: 'cat', hands: [[446, 718], [590, 640]], tilt: 0.1 * Math.sin(t * 1.8), look: 0.4 * Math.sin(t), ear: 0.4 }; };
    show();
  }

  function riddle() { // 猜謎語：五題
    g = { name: '猜謎語', phase: 'you', t: 0, n: 0, ok: 0, mood: '' }; a.front();
    const next = () => { g.n++; const [q, yes, ...no] = fresh('謎語', RIDDLES, (r) => r[1]); g.q = q; g.yes = yes; g.list = [yes, ...no].map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]); g.phase = 'you'; g.t = 0; g.mood = ''; a.say(q, '開心', Math.max(5, q.length * 0.3)); ask(`第 ${g.n}／5 題：${q}`, g.list.map((v) => [v, () => take(v)])); };
    const take = (v) => { if (g?.phase !== 'you') return; const yes = v === g.yes; g.phase = 'tell'; g.t = 0; g.mood = yes ? 'win' : 'lose'; if (yes) g.ok++; a.sound(yes ? 880 : 200, 0.2, 0.14); a.say(yes ? pick(['答對了！', '叮咚叮咚！', '哇，你好聰明！']) : `噗噗——是「${g.yes}」！`, yes ? '開心' : '驚訝'); ask(`${yes ? '答對了！' : `答案是「${g.yes}」。`}　答對 ${g.ok} 題`); };
    g.answer = (t) => { if (g.phase !== 'you' || t.length > 12) return false; const v = g.list.find((q) => t.includes(q)); if (!v) return false; take(v); return true; };
    g.step = (dt) => { g.t += dt; if (g.phase === 'tell' && g.t > 2.3) { if (g.n < 5) next(); else { if (g.ok > best.riddle) best.riddle = g.ok; over(g.ok === 5 ? '五題全對！你是謎語大王！' : g.ok > 2 ? `答對 ${g.ok} 題！很厲害耶！` : `答對 ${g.ok} 題！沒關係，我也不太會。`, '開心', 12); } } };
    g.pose = (s) => { const t = g.t; if (g.mood === 'win') return { ...s, eyes: 'happy', mouth: 'big', hands: [[478 - 80 * Math.abs(Math.sin(t * 9)), 690], [522 + 80 * Math.abs(Math.sin(t * 9)), 690]], hop: 0.04 * Math.abs(Math.sin(t * 8)), ear: 1 }; if (g.mood === 'lose') return { ...s, eyes: 'squeeze', mouth: 'big', hands: [[322, 560], [678, 560]], tilt: 0.1 * Math.sin(t * 6), ear: Math.sin(t * 10) }; return { ...s, lid: 0, mouth: t < 2.5 ? (Math.sin(t * 14) > 0 ? 'o' : 'smile') : 'cat', hands: [[395, 775], [690, 430 + 14 * Math.sin(t * 5)]], tilt: 0.06 * Math.sin(t * 2.2), ear: 0.6 }; };
    next();
  }
  const ALL = { 猜拳: rps, 躲貓貓: seek, 丟接球: toss, 木頭人: wood, 記動作: copy, 猜數字: guess, 猜謎語: riddle, ...more?.({ pick, ask, stop: () => stop(), set: (v) => { g = v; }, start: (n) => start(n) }) }, start = (n) => { stop(); a.ready(); ALL[n]?.(); };
  return { start, stop, get on() { return g; }, step: (dt) => g?.step?.(dt), click: (e) => g?.click?.(e) || false, answer: (t) => { if (!g) return false; if (/不玩|結束|停/.test(t)) { stop(); a.say('好吧～下次再玩！'); return true; } return g.answer?.(t) || false; }, pose: (s) => g?.pose?.(s) || s };
}
