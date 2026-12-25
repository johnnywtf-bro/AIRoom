import { QUESTIONS, MURMURS, fresh, once, wasOnce } from './fun.js'; import { NAMES } from './games.js'; import { LIBRARY } from './moves.js';
// 隨機事件。每隔幾分鐘發生一件，最近發生過的不會馬上再來。新增事件就在這裡加一筆
export function makeEvents(a) { // a：能對她做的事
  const pick = (l) => l[Math.floor(Math.random() * l.length)], foods = a.gives.filter((g) => g.type === '吃').map((g) => g.name), awake = () => !['sleep', 'doze'].includes(a.her.mode);
  const list = {
    打噴嚏: { ok: awake, run: () => { a.react('sneeze', 2.4); setTimeout(() => a.say(pick(['哈啾！', '哈——啾！有人在想我？'])), 800); a.log('我打了一個好大的噴嚏。'); } },
    打嗝: { ok: awake, run: () => { a.react('hiccup', 4.2); a.say('嗝……停不下來……嗝！'); a.log('我一直打嗝，好丟臉。'); } },
    蝴蝶: { ok: () => awake() && !a.night(), run: () => { a.butterfly(); a.say('蝴蝶！不要動……不要動……'); a.log('有一隻蝴蝶停在我頭上！'); a.gain('mood', 6); } },
    跌倒: { ok: awake, run: () => { a.trip(); a.log('我走路跌倒了，不過我沒有哭。'); } },
    包裹: { ok: awake, run: () => { const g = pick(a.gives); a.sound(170, 0.12, 0.2); setTimeout(() => a.sound(170, 0.12, 0.2), 260); a.say('有人敲門！是包裹！'); a.notify('有包裹送來了！'); a.atDoor(g); a.log(`門口有包裹，裡面是${g.name}！`); } },
    撿到星星: { ok: awake, run: () => { a.say('咦？天花板掉東西下來了！'); a.log('我撿到一顆會笑的星星。'); setTimeout(() => a.present('星星'), 2600); } },
    停電: { ok: () => awake() && a.night(), run: () => { a.dark(true); a.react('scared', 13); a.say('停、停電了……你還在嗎？'); a.notify('停電了，她有點害怕。'); setTimeout(() => { a.dark(false); a.say('亮了！我才沒有怕喔。'); }, 13000); a.log('停電了。我有一點點怕，只有一點點。'); } },
    寫信: { ok: awake, run: () => { a.craft('信'); a.log('我偷偷寫信給你。'); } },
    許願: { ok: () => awake() && a.needs.food < 88, run: () => { const w = pick(foods); a.wish(w); a.say(`我好想吃${w}喔……`); a.notify(`她說想吃${w}。`); a.log(`我突然好想吃${w}。`); } },
    節日: { ok: () => awake() && !!a.feast(), run: () => { const f = a.feast(); if (!f) return; a.feastDone(f); a.say(f.say); a.notify(f.say); a.log(`今天是${f.name}！`); const g = a.gives.find((q) => q.name === f.gift); if (g) setTimeout(() => a.atDoor(g), 1500); a.gain('mood', 15); } },
    畫圖: { ok: awake, run: () => { a.craft('畫'); a.log('我今天很想畫圖。'); } },
    想去別的房間: { ok: () => awake() && a.her.mode !== 'doze', run: () => { const n = a.night(), [place, why] = pick([['陽台', n ? '我想去陽台看星星，可以嗎？' : '我想去陽台吹泡泡，可以嗎？'], ['廚房', '我想去廚房做菜，可以嗎？'], ['臥室', n ? '我想回房間抱小熊，可以嗎？' : '我想去彈琴，可以嗎？'], ['客廳', '我想去客廳看卡通，可以嗎？']].filter((q) => q[0] !== a.roomNow)); a.invite(place, why); } },
    說夢話: { ok: () => a.her.mode === 'sleep' && a.her.lie > 0.5, run: () => { a.say(pick(['唔……再吃一顆……', '嘿嘿……鯛魚燒會飛……', '不要搶我的抱枕……', '你回來了……呼嚕……'])); a.log('我好像說了夢話，可是我不記得。'); } },
    自言自語: { ok: awake, often: 3, run: () => { const m = fresh('自語', mine(), (q) => q[0]); if (m) a.say(m[0]); } },
    問你問題: { ok: () => awake() && a.watching() && !a.sulking(), often: 2, run: () => { const q = fresh('問題', QUESTIONS, (v) => v.ask); a.quiz(q); } },
    找你玩: { ok: () => awake() && a.watching() && !a.sulking() && a.needs.energy > 25, often: 2, run: () => { const n = fresh('邀你玩', NAMES); a.offer(pick([`要不要玩${n}？我今天很厲害喔！`, `我們來玩${n}好不好？`, `${n}！${n}！陪我玩嘛！`]), '來玩！', () => a.play(n), pick(['喔……那等你有空。', '好吧，我跟小鴨玩。'])); } },
    秀一招: { ok: () => awake() && a.needs.energy > 25, often: 2, run: () => { const n = fresh('秀招', Object.keys(LIBRARY).filter((q) => !['木頭人', '投降', '殭屍'].includes(q))); a.show([{ move: n, times: 2 }], pick(['你看你看！', '我練了一個新的！', '看我這個！']), () => a.say(pick([`這是${n}！像不像？`, '厲害吧！', '拍手拍手！']))); a.log(`我表演了${n}給你看。`); } },
    打錯電話: { ok: awake, run: () => { for (const d of [0, 260, 900, 1160]) setTimeout(() => a.sound(1180, 0.16, 0.1), d); setTimeout(() => a.say('喂？你找誰？……這裡沒有賣披薩喔！'), 1700); setTimeout(() => a.say(pick(['打錯電話了。可是我現在好想吃披薩。', '他說他要訂十個。我跟他說我也要。'])), 6200); a.log('有人打錯電話來，要訂披薩。'); } },
    流星: { ok: () => awake() && a.night(), run: () => { a.meteor(); a.say('流星！快點許願！'); setTimeout(() => a.show([{ move: '許願' }], '', () => a.say(pick(['我許好了！不能跟你說，說了就不靈了。', '我許願你明天也會來。……啊，說出來了！']), '害羞')), 1800); a.log('我看到流星，還許了一個願。'); a.gain('mood', 8); } },
    蚊子: { ok: awake, run: () => { a.say('嗡……有蚊子！不要跑！'); a.show([{ move: '拍手', times: 5 }, { move: '轉圈' }, { move: '拍手', times: 3 }], '', () => a.say(pick(['沒打到……牠會飛，不公平！', '打到了！……是我的手，好痛。']))); a.log('我跟一隻蚊子打架，牠贏了。'); } },
    影子: { ok: awake, run: () => { a.say('後面有人！'); a.show([{ move: '轉過去' }, { move: '搖頭' }], '', () => a.say('……啊，是我的影子。你不可以說出去！', '害羞')); a.log('我被自己的影子嚇到了。'); } },
    量身高: { ok: awake, run: () => { a.show([{ move: '立正' }], '你看，我有沒有長高？', () => a.say(pick(['沒有耶……那我明天再量。', '有！長高了……一根頭髮！']))); a.log('我量了身高，跟昨天一樣。'); } },
    打掃: { ok: () => awake() && a.needs.energy > 30, run: () => { a.show([{ move: '跑一圈' }, { move: '叉腰' }], '我來打掃！衝——！', () => a.say(pick(['掃好了！……好像沒有比較乾淨。', '好累！家裡好大喔！']))); a.log('我打掃了家裡，用跑的。'); a.gain('mood', 5); } },
    練唱歌: { ok: awake, run: () => { a.show([{ move: '唱歌' }, { move: '鞠躬' }], '各位觀眾！', () => a.say(pick(['謝謝大家！簽名要排隊喔！', '你怎麼沒有拍手？']))); a.log('我開了一場演唱會，觀眾是小鴨和你。'); } },
    踩到東西: { ok: awake, run: () => { const g = pick(a.gives.filter((q) => q.type !== '吃')) || a.gives[0]; a.sound(260, 0.12, 0.2); a.say(`咦？地上怎麼有${g.name}？`); a.dropNear(g); a.log(`我在地上撿到${g.name}，不知道是誰放的。`); } },
    笑到停不下來: { ok: awake, run: () => { a.show([{ move: '大笑' }, { move: '大笑' }], pick(['哈哈哈哈！我想到一個笑話！', '噗……哈哈哈哈！']), () => a.say(pick(['可是我忘記笑話是什麼了。', '從前有一顆糖果走在路上，走一走覺得好熱，就融化了！哈哈！']))); a.log('我想到一個笑話，一直笑。'); } },
    小願望: { ok: () => awake() && !!a.hopes(), rare: true, run: () => a.tellHope() },
    謝謝你: { ok: awake, rare: true, run: () => { a.say('你今天對我好好……我要送你東西！', '害羞'); setTimeout(() => a.present('畫'), 2400); } },
    踩水: { ok: () => awake() && a.sky() === '下雨' && a.roomNow === '陽台' && a.needs.energy > 25, often: 3, run: () => a.wet('踩水') },
    堆雪人: { ok: () => awake() && a.sky() === '下雪' && a.roomNow === '陽台' && a.needs.energy > 25 && a.man() < 3, often: 3, run: () => a.wet('堆雪人') },
    玻璃畫畫: { ok: () => awake() && ['下雨', '下雪'].includes(a.sky()) && a.watching(), often: 2, run: () => a.wet('玻璃畫畫') },
    想去外面玩: { ok: () => awake() && ['下雨', '下雪'].includes(a.sky()) && a.roomNow !== '陽台' && a.watching() && a.needs.energy > 25 && !(a.sky() === '下雪' && a.man() > 2), often: 3, run: () => { const s = a.sky() === '下雪'; a.offer(s ? pick(['下雪了！我們去陽台堆雪人好不好？', '雪積起來了！我想堆一個跟我一樣的！']) : pick(['陽台有水坑耶！我可以去踩嗎？拜託！', '下雨了！我想穿雨鞋出去玩！']), '好，走！', () => a.wet(s ? '堆雪人' : '踩水'), '喔……那我在窗戶這邊看就好。'); } },
    想起來: { ok: () => awake() && a.watching() && !a.sulking() && a.memories(), often: 3, run: () => a.recall() },
    聞花: { ok: () => awake() && a.vase(), run: () => a.smell() },
    大願望: { ok: () => awake() && !!a.big(), rare: true, run: () => a.tellBig() },
    煙火: { ok: () => awake() && a.canFire() && (a.season() === '夏天' || ['新年', '春節', '元宵節'].includes(a.decor())), often: 2, run: () => a.fire() },
    過節: { ok: () => awake() && a.watching() && !a.sulking() && !!a.party(), often: 3, run: () => { const [f, job] = a.party(), line = { 聖誕節: '樹下有禮物耶！我們來拆禮物好不好？', 新年: '新的一年！我們來倒數好不好？', 春節: '恭喜發財！我們來交換紅包！', 元宵節: '燈籠上面有謎語耶！我們來猜燈謎！', 情人節: '我藏了一顆巧克力要給你！你要不要找找看？', 母親節: '我們來做卡片，謝謝照顧你的人好不好？', 父親節: '我練了搥背喔！要不要看我練習？', 端午節: '今天可以把蛋立起來喔！要不要試試看？', 中秋節: '我有月餅！要不要一人一半？', 萬聖節: '你有沒有糖果？我要去敲你的門囉！', 生日: '今天是你的生日！我準備了蛋糕，快來吹蠟燭！' }[f]; a.offer(line, '好啊！', () => a.go(job), '喔……那等你有空再說，我會等你。'); a.notify(line); } },
    四季玩: { ok: () => awake() && a.watching() && !a.sulking() && !!a.outside() && a.needs.energy > 25, often: 2, run: () => { const job = a.outside(); if (!job) return; a.offer({ 接花瓣: '外面在飄花瓣！我們去接好不好？', 抓螢火蟲: '外面有螢火蟲！我們去抓好不好？', 撿落葉: '好多落葉喔！我們去堆一座山！', 打雪仗: '雪積起來了！敢不敢跟我打雪仗？' }[job], '走！', () => a.go(job), '好吧，那我看看就好。'); } },
    看你的畫: { ok: () => awake() && a.hung(), often: 2, run: () => a.seePic() },
    演故事: { ok: () => awake() && a.tales().length > 0, often: 4, run: () => { const l = a.tales().flatMap((q) => Array(+q.often || 1).fill(q)); if (l.length) a.tale(pick(l)); } },
    看布置: { ok: () => awake() && !!a.decor(), often: 2, run: () => a.admire() },
    看季節: { ok: () => awake() && a.sky() === '晴', run: () => { const n = a.night(), [first, then] = pick({ 春天: [['有花瓣飛過去！', '我想接一片，夾在書裡送你。'], ['外面粉紅粉紅的！', '春天的味道是甜的，對不對？']], 夏天: n ? [['有小星星在飛！是螢火蟲！', '我跟牠說晚安了，牠有閃一下喔！']] : [['山綠油油的！', '夏天就是要吃冰淇淋！……只是說說而已喔。']], 秋天: [['葉子在跳舞耶！', '我幫每一片都取名字……好多，記不住。'], ['山變成橘色的了！', '好像一大塊鬆餅喔。']], 冬天: [['山上有白白的雪！', '好像撒了糖粉！']] }[a.season()]); a.gaze(first, then); a.log(`我看了${a.season()}的窗外。`); } },
    看天氣: { ok: () => awake() && a.sky() !== '晴', often: 2, run: () => { if (!a.sky() || a.sky() === '晴') return; const [first, then] = pick({ 下雨: [['下雨了！我去看看！', '雨滴在賽跑耶！左邊那個快贏了！'], ['你聽，滴滴答答的。', '下雨天最適合吃熱熱的東西了……你覺得呢？'], ['外面濕濕的。', '還好我在家裡，尾巴不會濕掉。']], 下雪: [['下雪了！下雪了！', '好漂亮喔！看起來好像糖粉！'], ['外面變白色的了！', '我想堆一個跟我一樣圓的雪人！'], ['雪！我要去看！', '一片、兩片、三片……數不完啦！']], 打雷: [['外面好亮喔……', '我、我只是來看一下而已，沒有怕喔。'], ['轟隆隆的。', '雷公是不是肚子餓了？']] }[a.sky()]); a.gaze(first, then); a.log(`外面${a.sky()}了，我在窗邊看了好久。`); a.gain('mood', 5); } },
    紀念日: { ok: () => MARKS.includes(a.days()) && !wasOnce(`第${a.days()}天`), rare: true, run: () => { const n = a.days(); once(`第${n}天`); a.say(`你知道嗎？我們認識 ${n} 天了！`, '開心'); a.notify(`你們認識 ${n} 天了！`); a.log(`我們認識 ${n} 天了！`); a.gain('mood', 15); a.happy(6); setTimeout(() => a.present(n >= 30 ? '信' : '畫'), 4200); } },
  };
  const MARKS = [3, 7, 14, 30, 50, 66, 100, 150, 200, 300, 365, 500, 730, 1000], mine = () => { const n = a.night(), f = a.needs, on = { n, d: !n, h: f.food < 40, s: f.energy < 35, b: f.mood < 40 }; const l = MURMURS.filter(([, room = '', when = '']) => (!room || room === a.roomNow) && [...when].every((k) => on[k])); const now = l.filter(([, , w]) => /[hsb]/.test(w || '')); return now.length && Math.random() < 0.5 ? now : l; };
  let next = []; const recent = []; let left = 100 + Math.random() * 80;
  const run = (n) => { recent.push(n); while (recent.length > 9) recent.shift(); left = 240 + Math.random() * 300; list[n].run(); };
  return { names: Object.keys(list), can: (n) => !!list[n].ok(), run, soon: (n) => { if (list[n].ok()) { left = Math.min(left, 20); next.push(n); } }, words: () => mine().length, step: (dt, free) => { left -= dt; if (left > 0 || !free) return; while (next.length) { const n = next.shift(); if (list[n].ok()) { run(n); return; } } const can = Object.keys(list).filter((n) => n !== '節日' && !list[n].rare && list[n].ok() && !(list[n].often ? recent.slice(-3) : recent).includes(n)).flatMap((n) => Array(list[n].often || 1).fill(n)); if (can.length) run(pick(can)); else left = 30; } };
}
