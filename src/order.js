// 把你說的話變成一串步驟。先用規則聽（馬上就懂、不會錯），規則聽不懂的才交給 AI，AI 給的也要檢查過才做
import * as cook from './cook.js';
import { MOVES, FACES, BODIES, HANDS, LIBRARY, LIB_WORDS, fromWords, lively } from './moves.js';
import * as skill from './tricks.js';
export const PLACES = { 沙發: '沙發', 茶几: '茶几|小桌子|小桌|圓桌', 書桌: '書桌|電腦桌|電腦前|電腦', 餐桌: '餐桌|飯桌|桌子', 流理台: '流理台|水槽|洗手台', 爐子: '瓦斯爐|爐子|鍋子', 冰箱: '冰箱', 床: '床上|床', 鋼琴: '鋼琴', 鏡子: '鏡子', 衣櫃: '衣櫃|衣櫥', 玩偶: '玩偶堆|玩偶|小熊', 躺椅: '躺椅', 花圃: '花圃|花園|花盆', 望遠鏡: '望遠鏡', 小圓桌: '小圓桌', 欄杆: '欄杆|圍欄', 椅子: '椅子', 書櫃: '書櫃|書架', 電視: '電視機|電視', 盆栽: '盆栽|植物', 地毯: '地毯', 玩具籃: '玩具籃|玩具箱|籃子', 門口: '門口|門', 窗戶: '窗戶|窗邊|窗', 檯燈: '落地燈|檯燈|燈', 螢幕前: '螢幕前面|螢幕前|螢幕|我面前|我前面|我這裡|我這邊|我這' };
const WORLD = ['走到', '撿起', '放下', '拿給你看', '丟出去', '躲起來', '等一下', '跑一圈', '往左走', '往右走', '往前走', '後退', '吃掉', '開燈', '關燈', '去房間', '開門'];
export const ROOM_WORDS = { 客廳: '客廳', 廚房: '廚房', 臥室: '臥室|睡房|寢室|房間', 陽台: '陽台|外面|戶外|室外' };
const WALKS = ['往左走', '往右走', '往前走', '後退'];
export const ACTS = ['吃櫻桃', '睡覺', '跳舞', '打瞌睡', '看書', '用電腦', '看電視', '澆花', '玩球', '敲螢幕', '喝水', '做菜', '開冰箱', '彈琴', '照鏡子', '開衣櫃', '抱玩偶', '曬太陽', '看望遠鏡', '吹泡泡', '畫圖', '寫信'];
export const EXTRA = []; // 工作室做的房間和擺設：名字比較特別，先看這些
export function addPlace(name, words, room) { const l = [name, ...words].sort((a, b) => b.length - a.length).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'); if (room) ROOM_WORDS[name] = l; else if (!(name in PLACES)) PLACES[name] = l; EXTRA.push([name, new RegExp(`^(走到|走去|跑到|跑去|回到|去到|回來|回去|去|到|回|在|往)?(?:那個|這個)?(?:${l})(?:裡面|裡|那邊|那裡|旁邊|前面|上面|上)?(?:看看|走走|逛逛|玩玩|玩)?`)]); }
const NUM = { 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }, N = '([一二兩三四五六七八九十]|\\d{1,2})?(?!邊)', C = '(?:下下|下|次|圈|個|遍|回)?', num = (v) => (v ? NUM[v] || +v || undefined : undefined);
const say = (a, b = '') => new RegExp(`^(?:${a}${b ? `|${b}` : ''})`);
// 每一條：[她要做的動作, 你可能怎麼說]。括號裡抓到數字就是次數
const WORDS = [
  ['喝水', say('喝(?:一點|一口|一杯|點|口|杯|個)?(?:水|飲料|東西)')], ['做菜', say('(?:做|煮|弄)(?:個|一個|一道|點|一點|一份)?(?:菜|飯|料理|點心|鬆餅|蛋糕|早餐|午餐|晚餐|宵夜|東西(?:吃)?)(?:給我吃|給我)?')], ['開冰箱', say('(?:打開|開|看看|翻)(?:一下)?冰箱')], ['彈琴', say('彈(?:個|一下|一首)?(?:鋼琴|琴)(?:給我聽)?|彈(?:一首|首)?(?:歌|曲子)(?:給我聽)?')], ['開衣櫃', say('(?:打開|開|看看|翻)(?:一下)?(?:衣櫃|衣櫥)|換(?:一下|個|一)?(?:件|別的|其他|新的?|顏色的?|另一件)*(?:衣服|裙子)')], ['照鏡子', say('照(?:一下|照)?鏡子')], ['抱玩偶', say('抱(?:著|抱)?(?:玩偶|小熊|熊熊)')], ['曬太陽', say('曬(?:曬|一下)?太陽')], ['看望遠鏡', say('(?:看|用)(?:一下)?望遠鏡|看(?:看)?(?:星星|夜景|風景|月亮)')], ['吹泡泡', say('吹(?:個|一下)?泡泡')], ['畫圖', say('畫(?:一)?(?:張|個|幅)?(?:圖|畫)(?:給我|送我)?')], ['寫信', say('寫(?:一)?(?:封)?信(?:給我)?')], ['開門', say('(?:打)?開(?:一下)?門')],
  ['站起來', say('起床|醒醒|醒過來|醒來|快醒')], ['裝死', say('裝死|裝睡|假裝(?:睡著|睡覺|死掉)|倒下|昏倒')], ['唱歌', say('唱(?:一|首|一首)?(?:個)?歌|唱給我聽')], ['做鬼臉', say('(?:做|扮)?(?:個|一個)?鬼臉')], ['裝可愛', say('裝(?:個)?可愛|賣(?:個)?萌|撒(?:個)?嬌')], ['生氣', say('(?:裝|假裝)?生氣')], ['閉眼睛', say('閉(?:上|起來|起|著)?(?:眼睛|眼)|眼睛閉(?:上|起來)')], ['眨眼睛', say(`眨${N}?(?:眨|一眨)?(?:眼睛|眼)${N}${C}`, `(?:張|睜)開眼睛`)], ['立正', say('立正|站好|站直|(?:把)?手放下(?:來)?')], ['叉腰', say('稍息')], ['打瞌睡', say('休息(?:一下)?|睡(?:個)?午覺|睡一下下')],
  ['用電腦', say('打(?:一下)?(?:電動|遊戲)|玩(?:一下)?(?:電動|遊戲)')], ['看電視', say('打開電視')], ['看書', say('(?:唸|念|講)(?:個|一個)?(?:故事書|故事)')], ['開燈', say('(?:開|打開)(?:一下)?(?:電燈|燈)|燈打開')], ['關燈', say('(?:關|關掉|關上)(?:一下)?(?:電燈|燈)|燈關掉')],
  ['往左走', say('(?:往|向)左(?:邊)?(?:走|移|靠)?(?:一點|一步)?')], ['往右走', say('(?:往|向)右(?:邊)?(?:走|移|靠)?(?:一點|一步)?')], ['往前走', say('(?:往|向)前(?:面)?(?:走)?(?:一點|一步)?')], ['後退', say('後退(?:一點|一步)?|(?:往|向)後(?:面)?(?:走|退)?(?:一點|一步)?|倒著走|退後(?:一點|一步)?')], ['躲起來', say('(?:玩)?(?:躲貓貓|捉迷藏)')],
  ['跳舞', say(`跳(?:個|支|一支|一下)?舞`)], ['看電視', say('(?:看|開)(?:一下)?電視')], ['看書', say('(?:看|讀)(?:一下)?(?:故事書|書|故事)')], ['用電腦', say('(?:用|玩|打)(?:一下)?電腦|打字')], ['澆花', say('澆(?:一下)?(?:花|水)')], ['玩球', say('玩(?:一下)?球|頂球')], ['吃櫻桃', say('吃(?:一下|點)?(?:櫻桃|點心|水果)')], ['睡覺', say('睡覺|睡一下|去睡')], ['打瞌睡', say('打(?:個)?瞌睡|小睡')], ['敲螢幕', say('敲(?:一下|敲)?(?:螢幕|玻璃)')],
  ['翻跟斗', say(`(?:往前|往後|前|後)?翻${N}${C}(?:跟斗|筋斗|跟頭|觔斗|空翻)${N}${C}`, `(?:後|前)空翻${N}${C}`)], ['側手翻', say(`(?:翻|做)?${N}${C}側(?:手)?翻${N}${C}`)], ['倒立', say('倒立|倒過來')],
  ['跑一圈', say(`(?:繞|沿|圍)著?(?:整個)?(?:客廳|房間|房子|屋子|地毯|茶几)(?:跑|走|繞)?${N}圈`, `跑(?:步)?${N}圈|跑步|跑起來|散步|走來走去|走一走|跑來跑去`)],
  ['轉圈', say(`(?:原地)?(?:轉|繞)(?:個|一個)?${N}${C}圈圈?${N}${C}`, `(?:轉|繞)${N}圈`)], ['轉過去', say('轉過去|轉身|背對(?:我)?|轉到後面')],
  ['跳', say(`(?:往上|用力)?跳(?:起來|跳|一跳|高高|高一點|高)?${N}${C}`)], ['蹲下', say('蹲(?:下來|下去|下|低|著)?')], ['坐下', say('坐(?:下來|下|好|著)?')], ['躺下', say('躺(?:下來|下|好|平|著)?|趴下')], ['站起來', say('站(?:起來|好|直|起)|起立|起來')],
  ['舉手', say('(?:把)?(?:手)?舉(?:起|高|起來)?(?:雙|右|左)?手|手舉(?:高|起來)')], ['揮手', say(`揮(?:揮|一揮)?手${N}${C}`, `(?:說|打)?(?:個|一個|聲)?(?:掰掰|拜拜|再見|招呼)`)], ['鞠躬', say(`鞠${N}${C}躬${N}${C}`)], ['敬禮', say('敬(?:一個|個)?禮')], ['點頭', say(`點(?:點|一點)?頭${N}${C}`)], ['搖頭', say(`搖(?:搖|一搖)?頭${N}${C}`)], ['拍手', say(`(?:拍(?:拍|一拍)?手|鼓掌)${N}${C}`)],
  ['歪頭', say('歪(?:歪|一下)?頭')], ['伸懶腰', say('伸(?:個|一個|伸)?懶腰')], ['張開手', say('抱抱(?:我)?|抱(?:一下)?我|張開(?:雙)?手|(?:給)?我?(?:要)?(?:一個)?(?:擁抱|抱抱|抱一下|抱)$')], ['比愛心', say('比(?:個|一個)?(?:愛心|心)(?:給我)?')], ['飛吻', say('(?:給我)?(?:一個|個)?飛吻|親(?:我)?(?:一下|一個)')], ['摀臉', say('(?:摀|遮|捂)(?:住)?(?:臉|眼睛)')], ['叉腰', say('手?叉(?:著)?腰')], ['跺腳', say(`(?:跺|踩)(?:跺)?腳${N}${C}`)], ['哭哭', say('(?:假裝)?哭(?:哭|一下)?|假哭')], ['大笑', say('大笑|笑一(?:個|下)|哈哈大笑')], ['扭屁股', say('(?:扭|搖)(?:扭)?(?:屁股|腰)')], ['踏步', say(`(?:原地)?踏步${N}${C}`)], ['發抖', say('發抖|抖一下')], ['指', say('指(?:著)?(?:我|螢幕)')],
  ['躲起來', say('(?:躲|藏)(?!到|在)(?:起來|好)?')], ['等一下', say('等(?:一下|一等|一會兒|我)|停一下')],
];
const FILL = /^(?:然後|接著|看看|給我聽|之後|以後|最後|同時|首先|順便|並且|而且|可以|能不能|可不可以|好不好|拜託|表演|示範|幫我|陪我|跟我|跟大家|對我|我們來|我們|一邊|回去|用力|給我看|讓我看|我想看|我要看|要不要|一起|再一次|一次|再來|玩|慢慢|趕快|快點|大力|開心地|開心的|[，,。.!！?？~～、\s先再來去就請你妳他她做個給吧喔哦啦嘛嗎呢呀啊了的地著完並跟和還有要會一下快在到從又我嘛])/;
const HAND = { give: /^(?:拿(?:過來|來)?給我(?:看看|看)?|帶(?:過)?來給我(?:看看|看)?|拿過來|拿來|帶過來|帶來|給我看看|給我看|給我)/, put: /^(?:放(?:到|在|回)|擺(?:到|在))/, drop: /^(?:放下|放開|放好)/, toss: /^(?:(?:丟|踢)(?:出去|掉|過來|到旁邊|到地上)?|扔(?:出去|掉)?|拋(?:出去)?)/, get: /^(?:拿(?:起來|起|著|出來|回來)?|撿(?:起來|起|回來)?|抱(?:起來|起|著|住)?)/ };
const nick = (l) => l.flatMap((n) => (n === '故事書' ? ['書'] : n.length > 3 ? [n.slice(0, 2), n.slice(-2)] : [])); // 「娃娃」就是章魚娃娃
const longest = (l) => [...l].sort((a, b) => b.length - a.length);
export function listen(said, things) { // things：現在拿得到的東西的名字。回傳 { steps, sure }，sure 表示每個字都聽懂了
  let t = said.trim(), left = '', thing = '', want = ''; const steps = [], names = longest([...things, ...nick(things)]), own = longest(skill.tricks.map((q) => q.name)), add = (s) => steps.push(s), at = () => names.find((n) => t.startsWith(n));
  const holds = () => { let h = ''; for (const s of steps) { if (s.move === '撿起') h = s.thing; if (s.dish) h = s.dish; if (s.move === '放下' || s.move === '丟出去') h = ''; } return h; }, take = (n) => { if (thing && holds() !== thing) add({ move: '撿起', thing }); if (n) add({ move: n, ...(n === '丟出去' && thing ? { thing } : {}) }); };
  scan: for (let guard = 0; t && guard < 200; guard++) {
    for (const [n, w] of EXTRA) { const q = t.match(w); if (q) { add({ move: n in ROOM_WORDS ? '去房間' : '走到', place: n }); t = t.slice(q[0].length); continue scan; } }
    { const q = t.match(/^(?:吃(?:掉|光|完|了|一口|一個|個|一下|點)*)/), rest = q && t.slice(q[0].length), n = q && (names.find((v) => rest.startsWith(v)) || (/^(?:東西|飯|點心)/.test(rest) ? '東西' : !rest || /^[吧啦喔嘛，。！]/.test(rest) ? thing : '')); if (n) { add(n === '櫻桃' ? { move: '吃櫻桃' } : { move: '吃掉', ...(n === '東西' ? {} : { thing: n }) }); t = rest.replace(n, '').replace(/^(?:飯|點心)/, ''); continue; } }
    { const q = cook.heard(t); if (q) { add({ move: '做菜', dish: q[0] }); thing = q[0]; t = t.slice(q[1]); continue; } }
    if (/^把手(?:放下|舉)/.test(t)) t = t.slice(1);
    if (/^(?:關掉|關上)電視/.test(t)) { add({ move: '走到', place: '螢幕前' }); t = t.slice(4); continue; }
    if (t[0] === '把' || t[0] === '將') { t = t.slice(1); const n = at(); if (n) { thing = n; t = t.slice(n.length); } else left += '把'; continue; }
    const mine = own.find((n) => t.startsWith(n)); if (mine) { const r = t.slice(mine.length).match(new RegExp(`^${N}${C}`)); add({ move: mine, ...(num(r[1]) ? { times: num(r[1]) } : {}) }); t = t.slice(mine.length + r[0].length); continue; }
    { const q = t.match(/^(坐|站|躺|睡)(?:在|到|去)/), p = q && Object.keys(PLACES).find((k) => new RegExp(`^(?:${PLACES[k]})`).test(t.slice(q[0].length))); if (p) { add({ move: '走到', place: p }); t = t.slice(q[0].length).replace(new RegExp(`^(?:${PLACES[p]})(?:上面|前面|旁邊|上|前|裡)?`), ''); if (q[1] !== '站') add({ move: { 坐: '坐下', 躺: '躺下', 睡: '睡覺' }[q[1]] }); continue; } }
    for (const [m, r] of LIB_WORDS) { const q = t.match(r); if (q) { const n = num(q.slice(1).find(Boolean)); add({ move: m, ...(n ? { times: n } : {}) }); t = t.slice(q[0].length); continue scan; } }
    for (const [m, r] of WORDS) { const q = t.match(r); if (q) { const n = num(q.slice(1).find(Boolean)); if (m === '跳' && /^跳到/.test(t)) continue; add({ move: m, ...(n ? { times: n } : {}) }); t = t.slice(q[0].length); continue scan; } }
    for (const k in HAND) { const q = t.match(HAND[k]); if (!q) continue; if (!thing || k === 'get') { const n = names.find((v) => t.slice(q[0].length).replace(/^(?:那個|這個|一個|你的|我的)/, '').startsWith(v)); if (n) { t = t.slice(q[0].length); t = t.slice(t.indexOf(n) + n.length); thing = n; if (k === 'toss') take('丟出去'); else if (k === 'give') take('拿給你看'); else if (k === 'drop') add({ move: '放下' }); else take(); continue scan; } if (!thing && k !== 'drop') { if (k === 'give' && !steps.some((s) => s.move === '撿起')) continue; if (k === 'get' || k === 'put') { left += q[0]; t = t.slice(q[0].length); continue scan; } } }
      t = t.slice(q[0].length); if (k === 'give') take('拿給你看'); else if (k === 'put') { take(); want = '放下'; } else if (k === 'drop') add({ move: '放下' }); else if (k === 'toss') take('丟出去'); else take(); continue scan; }
    { const r = t.match(/^(走到|走去|跑到|跑去|回到|去到|回來|回去|去|到|回|在|往)?(客廳|廚房|臥室|睡房|寢室|房間|陽台|外面|戶外|室外)(?:裡面|裡|那邊|那裡|上)?(?:看看|走走|逛逛|玩玩|玩)?/); if (r && (r[1] || !/房間|外面/.test(r[2]))) { add({ move: '去房間', place: Object.keys(ROOM_WORDS).find((k) => ROOM_WORDS[k].split('|').includes(r[2])) }); t = t.slice(r[0].length); continue; } }
    const go = t.match(/^(?:走過去|走過來(?:一點)?|跑過去|跑過來|過來(?:一點)?|靠近(?:一點|我)?$|走近(?:一點)?$|出來(?:吧)?$|回來(?:吧)?$|走到|走去|跑到|跑去|跳到|跳上|爬到|爬上|回來|回去|回到|去到|走回|靠近|躲到|藏到|躲在|去|到|在|往)/), rest = go ? t.slice(go[0].length) : t;
    if (go && (/過來|近|^出來/.test(go[0]) || (/^回來/.test(go[0]) && !rest))) { add({ move: '走到', place: '螢幕前' }); t = rest; continue; }
    for (const p in PLACES) { const q = rest.match(new RegExp(`^(?:那個|這個)?(?:${PLACES[p]})(?:的)?(?:上面|前面|旁邊|後面|底下|下面|那邊|那裡|裡面|外面|上|前|裡|邊|外)?(?:看看)?`)); if (q) { const hide = go && /^[躲藏]/.test(go[0]); add(hide ? { move: '躲起來', place: p } : { move: '走到', place: p }); if (want) { add({ move: want }); want = ''; } t = rest.slice(q[0].length); continue scan; } }
    const q = t.match(FILL); if (q) { t = t.slice(q[0].length); continue; }
    left += t[0]; t = t.slice(1);
  }
  return { steps: tidy(steps, things).steps, sure: !left && steps.length > 0, left };
}
// 檢查一串步驟：補上漏掉的、拿掉多餘的、記下她不會的
const TAKES = ['放下', '拿給你看', '丟出去'];
export function tidy(list, things) {
  const out = [], unknown = []; let held = '';
  for (const s of skill.cleanSteps(list)) {
    let { move, place, thing, times } = s; if (['無', '没有', '沒有', ''].includes(place)) place = undefined; if (['無', '沒有', ''].includes(thing)) thing = undefined; if (move === '抱住' || move === '拿') move = '撿起';
    if (place && !(place in PLACES)) place = Object.keys(PLACES).find((p) => new RegExp(PLACES[p]).test(place)); if (thing && !things.includes(thing)) { const n = things.find((v) => v.includes(thing) || thing.includes(v)); if (n) thing = n; }
    if (move === '去房間') { if (s.place in ROOM_WORDS) out.push({ move, place: s.place }); continue; }
    if (move === '走到') { if (s.place in ROOM_WORDS) { out.push({ move: '去房間', place: s.place }); continue; } if (!place) continue; const p = out[out.length - 1]; if (p?.move === '走到') out.pop(); out.push({ move, place }); continue; }
    if (move === '撿起') { if (!thing || held === thing) continue; if (out[out.length - 1]?.move === '走到') out.pop(); out.push({ move, thing }); held = thing; continue; } // 撿東西時她自己會走過去
    if (TAKES.includes(move)) { if (thing && held !== thing) out.push({ move: '撿起', thing }); if (out[out.length - 1]?.move === '走到' && out[out.length - 1].place === '螢幕前' && move === '拿給你看') out.pop(); out.push({ move }); if (move !== '拿給你看') held = ''; continue; }
    if (move === '吃掉') { const f = things.includes(thing) ? thing : undefined; out.push({ move, ...(f ? { thing: f } : {}) }); continue; }
    if (move === '躲起來') { if (out[out.length - 1]?.move === move) continue; if (!place && out[out.length - 1]?.move === '走到') place = out.pop().place; out.push({ move, ...(place ? { place } : {}) }); continue; }
    if (move === '做菜') { const dish = [s.dish, s.thing].find((n) => cook.menu().includes(n)); out.push({ move, ...(dish ? { dish } : {}) }); held = dish || held; continue; }
    if (move in MOVES || move in LIBRARY || WORLD.includes(move) || ACTS.includes(move) || skill.find(move)) out.push({ move, ...(times > 1 || (times && MOVES[move]?.min) ? { times: Math.min(10, times) } : {}) }); else unknown.push(move);
  }
  return { steps: out.slice(0, 10), unknown };
}
export const describe = (steps) => steps.map((s) => (['走到', '去房間'].includes(s.move) ? `去${s.place}` : s.move === '撿起' ? `拿${s.thing}` : s.move === '拿給你看' ? '拿給你看' : s.move === '吃掉' ? `吃${s.thing || '東西'}` : s.dish ? `做${s.dish}` : s.move + (s.times > 1 ? `${s.times}次` : ''))).join('、');

export const chatty = (t) => /^(我(?!要你|想看你|要看你|說|們來|要抱|要親)|今天|昨天|明天|剛剛|等一下要|等等要|他|她|老師|同學|朋友|主管|老闆|媽|爸|有人|外面|門口有)/.test(t) || /叫我|幫忙我|(了|過)(嗎|沒|沒有)[?？]?$/.test(t); // 在說自己或別人的事，不是叫她做
const NOT = /(不要|別|不用|不准|不可以|為什麼|有沒有|喜歡|昨天|剛剛|剛才)/, VERB = /[走跑跳轉翻蹲坐躺站煎炒烤舉揮鞠敬點搖拍撿拿放抱丟躲藏學做扮演裝倒比指摸爬飛變煮開踢伸扭擺滾打吹划游]|模仿/;
export const isOrder = (t) => !NOT.test(t) && !chatty(t) && !/(什麼|怎麼|多少|幾|誰|哪)/.test(t) && !/[^會能以]嗎[?？]?$/.test(t.replace(/^(你|妳)?(會|能|可以)(.*)嗎[?？]?$/, '$3會嗎')) && VERB.test(t);
export const denies = (t) => NOT.test(t);
export function secret(t) { // 「以後我說『集合』，你就跑過來敬禮」
  const m = t.match(/我(?:一)?(?:說|講|喊|叫)(?:到)?\s*[「『"“]?\s*(.{1,10}?)\s*[」』"”]?(?:的時候|的話|時)?[，,\s]*(?:你|妳)?(?:就|要)(?:要|給我)?\s*(.{1,60})$/); return m && !/^(什麼|你|妳)$/.test(m[1]) ? { word: skill.plain(m[1]).slice(0, 8), text: m[2].trim() } : null;
}
export const wrong = (t) => { const m = t.match(/^(?:不對|不是(?:這樣|啦|喔)?|錯了|你做錯了|做錯了|弄錯了|才不是)[了啦喔哦呀，,。!！～~\s]*(?:應該是|應該要|我是說|要先|要|是|你要)?\s*(.*)$/); return m ? { text: (/要先/.test(t) ? '先' : '') + m[1].trim() } : null; };
export const praise = (t) => /^(對|沒錯|答對|就是這樣|做得好|做的好|好棒|很棒|太棒|真棒|好厲害|厲害|好乖|很乖|真乖|完美|讚)/.test(t) && t.length < 14;

// ---------- 交給 AI ----------
const OTHER = '沒學過的動作';
export async function plan(said, things, before) { // before：上次怎麼做的（你糾正她時才有）
  const moves = [...Object.keys(MOVES), ...Object.keys(LIBRARY), ...WORLD, ...ACTS, ...skill.tricks.map((q) => q.name)], places = [...Object.keys(ROOM_WORDS), ...Object.keys(PLACES)], step = { type: 'object', properties: { move: { type: 'string', enum: [...moves, OTHER] }, place: { type: 'string', enum: places }, thing: { type: 'string', enum: things.length ? things : ['無'] }, times: { type: 'integer' }, name: { type: 'string' } }, required: ['move'] };
  const schema = { type: 'object', properties: { can: { type: 'boolean' }, cannot: { type: 'string' }, steps: { type: 'array', items: step, maxItems: 8 } }, required: ['can', 'steps'] };
  const system = `你把主人對小女孩說的話，變成她要做的動作清單，照主人說的先後順序排。只回答 JSON。
動作 move：${moves.join('、')}。
地點 place（只有「走到」「去房間」「躲起來」要填；「去房間」只能填${Object.keys(ROOM_WORDS).join('、')}）：${places.join('、')}。
東西 thing（只有「撿起」要填）：${things.join('、') || '無'}。
規則：要拿東西先「撿起」；要給主人看就「拿給你看」；要放到別處就「走到」再「放下」。times 是次數，沒說就不填。沒說的動作不要加。
身體做得出來、但清單裡沒有的動作（例如學大象、深蹲、太極拳），move 填「${OTHER}」，name 填那個動作的名字。
她的身體做不到的事（飛上天、變成別的東西、離開這個家、開車、買東西），can 填 false，steps 填 []，cannot 寫是什麼事。
只是聊天、沒有叫她做事，can 填 true，steps 填 []。`;
  const shots = [['去電視前面揮手三下', { can: true, steps: [{ move: '走到', place: '電視' }, { move: '揮手', times: 3 }] }], ['開飛機帶我去日本', { can: false, cannot: '開飛機', steps: [] }], ['先學大象再敬禮', { can: true, steps: [{ move: OTHER, name: '大象' }, { move: '敬禮' }] }], ['你變成一隻貓', { can: false, cannot: '變成貓', steps: [] }], ['今天天氣真好', { can: true, steps: [] }], ...(things[0] ? [[`把${things[0]}拿去窗戶放好`, { can: true, steps: [{ move: '撿起', thing: things[0] }, { move: '走到', place: '窗戶' }, { move: '放下' }] }]] : []), ...skill.lessons.slice(-4).map((q) => [q.text, { can: true, steps: q.steps }])];
  const messages = [{ role: 'system', content: system }, ...shots.flatMap(([q, a]) => [{ role: 'user', content: q }, { role: 'assistant', content: JSON.stringify(a) }]), ...(before ? [{ role: 'user', content: before.text }, { role: 'assistant', content: JSON.stringify({ can: true, steps: before.steps }) }, { role: 'user', content: `不對。${said}。請照我剛剛的糾正，重新排一次完整的動作。` }] : [{ role: 'user', content: said }])];
  const j = parse(await window.desk.chat({ messages, schema, job: 'plan' })); if (!j) throw new Error('EMPTY'); const raw = Array.isArray(j.steps) ? j.steps : [], fresh = [];
  const list = raw.map((s) => { if (s?.move !== OTHER) return s; const name = skill.plain(s.name || '').slice(0, 8); if (!name) return null; if (name in MOVES || name in LIBRARY || skill.find(name)) return { move: name, times: s.times }; fresh.push(name); return { move: '新動作', thing: name, times: s.times }; }).filter(Boolean);
  const marks = list.map((s) => (s.move === '新動作' ? s : null)).filter(Boolean), steps = []; let part = []; const flush = () => { if (part.length) steps.push(...tidy(part, things).steps); part = []; }; for (const s of list) if (marks.includes(s)) { flush(); steps.push(s); } else part.push(s); flush();
  if (j.can === false && !steps.length) return { steps: [], cannot: String(j.cannot || '這個').replace(/[A-Za-z]/g, '').slice(0, 14) || '這個' }; return { steps: before ? steps : mend(said, steps), fresh };
}
const parse = (out) => { try { return JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch { return null; } };
function mend(said, steps) { // 你明明說「敬禮」，AI 卻排成「鞠躬」：把沒說過的那個換回來
  const missing = Object.keys(MOVES).filter((m) => m.length > 1 && said.includes(m) && !steps.some((s) => s.move === m)), extra = steps.filter((s) => s.move in MOVES && s.move.length > 1 && !said.includes(s.move)); if (missing.length === 1 && extra.length === 1) extra[0].move = missing[0];
  const lost = Object.keys(PLACES).filter((p) => new RegExp(PLACES[p]).test(said) && !steps.some((s) => s.place === p)); if (lost.length === 1 && !steps.some((s) => s.place || s.move === '撿起')) { const first = steps[0] && said.indexOf(steps[0].move.slice(0, 1)), at = said.search(new RegExp(PLACES[lost[0]])); steps[/先.{0,6}$/.test(said.slice(0, at)) || at < first ? 'unshift' : 'push']({ move: '走到', place: lost[0] }); } return steps; // 漏掉的地點補回來
}
export async function invent(name) { // 沒學過的動作：讓 AI 用「手在哪、身體怎樣、什麼表情」拼一個
  const one = (o) => ({ type: 'string', enum: Object.keys(o) }), schema = { type: 'object', properties: { frames: { type: 'array', minItems: 2, maxItems: 6, items: { type: 'object', properties: { left: one(HANDS), right: one(HANDS), body: one(BODIES), head: { type: 'string', enum: ['正', '左', '右', '低', '抬'] }, face: one(FACES), sec: { type: 'number' } }, required: ['left', 'right', 'body', 'head', 'face', 'sec'] } } }, required: ['frames'] };
  const system = `你幫一個小女孩設計動作，像翻頁動畫，一格一個姿勢，2 到 6 格，會重複播放。只回答 JSON。
left、right 是左手和右手的位置：${Object.keys(HANDS).join('、')}。body：${Object.keys(BODIES).join('、')}。head 頭：正、左、右、低、抬。face：${Object.keys(FACES).join('、')}。sec 是這一格幾秒，0.2 到 0.8。
每一格都要跟前一格不一樣，讓人一看就知道在做什麼。`;
  const shots = ['開合跳', '伏地挺身', '超人', '企鵝', '仰臥起坐'].map((n) => [n, LIBRARY[n][1]]);
  for (const job of ['invent', 'invent2']) { // 幾乎沒在動的不算，再想一次
    const j = parse(await window.desk.chat({ messages: [{ role: 'system', content: system }, ...shots.flatMap(([q, frames]) => [{ role: 'user', content: q }, { role: 'assistant', content: JSON.stringify({ frames }) }]), { role: 'user', content: name }], schema, job })), frames = fromWords(j?.frames); if (lively(frames)) return frames;
  } return [];
}
export const all = () => ({ ...MOVES, ...LIBRARY });
