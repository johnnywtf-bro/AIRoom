// 她的心：個性（慢慢養成）、脾氣（罵她會鬧彆扭）、天生的喜好。全部是規則，存在這台電腦
import { awayMinutes, today } from './needs.js';
const KEY = 'airoom-heart', clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a) => a[Math.floor(Math.random() * a.length)];
// 個性：[說法, 喜歡做的家具, 剛發現自己有這個個性時說的話]
export const TRAITS = { 好動: ['活潑好動', ['地毯', '玩具籃'], '我發現我好喜歡動來動去！'], 愛書: ['愛看書', ['書櫃'], '我好像變得很喜歡看書耶！'], 黏人: ['黏人愛撒嬌', ['玩偶'], '我發現……我好喜歡黏著你喔。'], 貪吃: ['貪吃', ['茶几', '爐子', '冰箱'], '怎麼辦，我滿腦子都是吃的！'], 愛玩電腦: ['愛看電視、玩電腦', ['電視', '書桌'], '螢幕裡的螢幕好好看喔！'], 愛花: ['喜歡照顧花草', ['盆栽', '花圃'], '花花今天長高了一點點，我有看到！'], 好學: ['好學', ['鋼琴'], '再教我新的！我想學更多！'] };
export const FROM = { 地毯: '好動', 玩具籃: '好動', 書櫃: '愛書', 電視: '愛玩電腦', 書桌: '愛玩電腦', 盆栽: '愛花', 茶几: '貪吃', 花圃: '愛花', 餐桌: '貪吃', 爐子: '貪吃', 冰箱: '貪吃', 玩偶: '黏人', 鋼琴: '好學', 望遠鏡: '好學', 小圓桌: '好動' };
const STEPS = [[12, '有一點'], [35, '很'], [70, '超級']], FOODS = ['草莓蛋糕', '餅乾', '鯛魚燒'], CHORES = ['看書', '澆花', '用電腦', '看電視'], CAP = 5; // 每種個性一天最多長 5 分：大約三天看得出來、一星期變明顯、兩星期定型
const raw = (() => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } })(), n0 = (v, a, b, d) => (Number.isFinite(v) ? clamp(v, a, b) : d), str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
export const heart = {
  traits: Object.fromEntries(Object.keys(TRAITS).map((k) => [k, n0(raw.traits?.[k], 0, 100, 0)])), day: str(raw.day, 10), got: raw.got && typeof raw.got === 'object' ? raw.got : {},
  love: FOODS.includes(raw.love) ? raw.love : pick(FOODS), hate: CHORES.includes(raw.hate) ? raw.hate : pick(CHORES), knowLove: !!raw.knowLove, knowHate: !!raw.knowHate, // 天生的，每個人養的都不一樣
  mad: Math.max(0, n0(raw.mad, 0, 100, 0) - awayMinutes * 4), why: str(raw.why, 60), promise: raw.promise && Number.isFinite(raw.promise.due) ? { what: str(raw.promise.what, 20), due: raw.promise.due, asked: !!raw.promise.asked } : null, quiet: n0(raw.quiet, 0, 9e15, 0),
};
let gone = false; export const put = () => { if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(heart)); } catch { /* 存不下就算了 */ } };
export const degree = (k) => STEPS.reduce((n, [p], i) => (heart.traits[k] >= p ? i + 1 : n), 0);
export function grow(k, v) { // 回傳：剛好跨過一個門檻時的新說法
  if (!(k in TRAITS)) return ''; if (heart.day !== today()) { if (heart.day) for (const q in heart.traits) heart.traits[q] = Math.max(0, heart.traits[q] - (heart.got[q] ? 0 : 1)); heart.day = today(); heart.got = {}; } // 沒做的事會慢慢變淡
  const was = degree(k), add = Math.min(v, CAP - (heart.got[k] || 0)); if (add <= 0) return ''; heart.got[k] = (heart.got[k] || 0) + add; heart.traits[k] = Math.min(100, heart.traits[k] + add); put(); return degree(k) > was ? `${STEPS[degree(k) - 1][1]}${TRAITS[k][0]}` : '';
}
export const top = () => Object.keys(TRAITS).filter(degree).sort((a, b) => heart.traits[b] - heart.traits[a]).slice(0, 3);
export const nature = () => top().map((k) => STEPS[degree(k) - 1][1] + TRAITS[k][0]).join('、');
export const favourites = () => top().filter((k) => degree(k) > 0).flatMap((k) => TRAITS[k][1]); // 閒著的時候更常去的地方
export const often = () => 5 - Math.max(0, ...Object.keys(TRAITS).map(degree)); // 個性越明顯，越常去做
export const view = () => ({ rows: Object.keys(TRAITS).map((k) => [TRAITS[k][0], heart.traits[k], degree(k) ? STEPS[degree(k) - 1][1] : '']), love: heart.knowLove ? heart.love : '？', hate: heart.knowHate ? heart.hate : '？' });

// ---------- 你說的話，她聽了什麼感覺 ----------
const OTHERS = /(我|他|她|牠|它|老師|老闆|主管|同事|同學|朋友|媽|爸|弟|妹|哥|姊|姐|報告|作業|考試|天氣|遊戲|隊友|自己|這個|那個|今天)/, FINE = /不(是|會|算)?(很|太)?(笨|壞|醜|吵|煩|懶|討厭|蠢)|才不|沒有|可愛|不要(說|罵)|嗎|？|\?/;
const HARD = /笨蛋|白[痴癡]|智障|蠢|廢物|垃圾|沒用|醜八怪|滾開|滾出去|滾$|走開|閉嘴|去死|(討厭|恨|不要|不想理|受不了|煩死)(死)?(你|妳)了?/, SOFT = /(很|好|真|太|這麼|怎麼這麼|有夠)(笨|壞|醜|吵|煩|懶|爛|遜|不乖)|壞壞|不乖|不聽話|笨笨|壞孩子|遜(斃|爆)/;
export function scold(t) { // 2 罵得很兇、1 唸一下、0 沒有。說別人壞話或說自己的不算
  if (FINE.test(t)) return 0; const q = t.replace(/我(真的|很|好|超|最)*(討厭|恨|不要|不想理|受不了)(你|妳)/g, '$2$3').replace(/([你妳])(這個|自己)/g, '$1'); if (OTHERS.test(q)) return 0; if (!/[你妳]/.test(q) && q.replace(/[^\p{Script=Han}]/gu, '').length > 6) return 0; return HARD.test(q) ? 2 : SOFT.test(q) ? 1 : 0;
}
export const comfort = (t) => (/對不起|抱歉|我錯了|是我不好|我不應該|不是故意|原諒我|sorry/i.test(t) ? 'sorry' : /抱抱|抱一下|摸摸|秀秀|惜惜/.test(t) ? 'hug' : /別生氣|不要生氣|不氣|消消氣|(愛|喜歡|想)(死)?(你|妳)|最棒|好可愛|很可愛|最可愛|好乖|最乖|不笨|很聰明|好聰明|寶貝/.test(t) ? 'sweet' : '');
export const sweet = (t) => /(我|好|最|超)(愛|喜歡)(你|妳)|(你|妳)?(好|很|最|超|真)(可愛|乖|棒|聰明|貼心)|辛苦(你|妳)了|謝謝(你|妳)/.test(t) && !/不/.test(t);
const WORTH = { sorry: 28, hug: 20, sweet: 17, pat: 9, gift: 30, fav: 65, praise: 15 }; let used = {};
export function hurt(v, why) { if (!heart.mad) used = {}; heart.mad = clamp(heart.mad + v, 0, 100); heart.why = why.slice(0, 40); put(); return heart.mad; }
export function soothe(kind) { const n = (used[kind] = (used[kind] || 0) + 1); heart.mad = Math.max(0, heart.mad - (WORTH[kind] || 10) / (n > 1 ? n : 1)); if (heart.mad < 9) heart.mad = 0; put(); return heart.mad; } // 同一招用太多次會沒效
export const calm = (dt) => { heart.mad = Math.max(0, heart.mad - dt / 12); return heart.mad; }; // 自己也會慢慢消氣
export const sulking = () => heart.mad >= 25;
export const HUFF = { order: ['不要。你先道歉。', '哼，自己去做！', '我現在沒空……我在生氣。'], talk: ['哼。', '……不想理你。', '（偷看你一眼）……哼。'], worse: ['你還罵！我真的不理你了！', '嗚……你好壞。'],
  stage: (v, kind) => v >= 60 ? { pat: '不要摸我！哼！', gift: '……不要以為給我東西就沒事了。', fav: '……這、這是我最喜歡的……', sorry: '哼。你每次都這樣說。', hug: '不要抱！……走開啦。', sweet: '現在說這個沒用啦！' }[kind] : v >= 25 ? { pat: '……再摸一下下。我還在生氣喔。', gift: '……謝謝。可是我還有一點氣。', fav: '……好吃。只剩一點點生氣了。', sorry: '……真的知道錯了嗎？', hug: '……只能抱一下下。', sweet: '……再說一次。' }[kind] : v > 0 ? '好啦……我快要不生氣了。' : '' };

// ---------- 她自己的意見 ----------
const WILD = new Set(['跳', '翻跟斗', '側手翻', '倒立', '跳舞', '跑一圈', '玩球', '開合跳', '伏地挺身', '仰臥起坐', '兔子跳', '青蛙跳', '深蹲', '跳繩', '騎馬', '投籃', '打拳', '殭屍', '踏步', '芭蕾']), RESTY = /睡|躺|瞌睡|坐|休息/; let last = '', again = 0, lastAt = -1e9, balked = -1e9;
export const pushy = (t) => /拜託|快點|快啦|一次就好|就一次|不管|就是要|聽話|求求|求你|還是要|做嘛|做啦|不行|再一次嘛|最後一次/.test(t);
export function opinion(names, needs, T, late) { // 回傳 { no: 不要的理由, then: 改做什麼 } 或 { but: 做之前碎念一句 } 或 null
  const key = names.join(), wild = names.some((n) => WILD.has(n)), eats = names.some((n) => /^吃/.test(n)); again = key === last && T - lastAt < 150 ? again + 1 : 0; last = key; lastAt = T;
  if (wild && needs.energy < 18) return { no: '不要……我好睏，跳不動了。讓我去睡一下好不好？', then: '睡覺' };
  if (needs.food < 12 && !eats && !names.some((n) => RESTY.test(n))) return { no: '我餓到沒力氣了……先給我吃的，我就做！' };
  if (again === 3) return { no: '又來！我已經做三次了耶，換一個嘛！' }; if (again > 3 && again % 3 === 0) return { no: '你是不是故意的啦！我手都痠了。' };
  if (names.length === 1 && names[0] === heart.hate && T - balked > 1200) { const k = { 看書: '愛書', 澆花: '愛花', 用電腦: '愛玩電腦', 看電視: '愛玩電腦' }[heart.hate]; heart.knowHate = true; put(); if (degree(k)) return { but: `以前我不喜歡${heart.hate}，現在覺得還不錯耶！` }; balked = T; const mine = favourites()[0], other = { 地毯: '跳舞', 玩具籃: '玩球', 書櫃: '看書', 電視: '看電視', 書桌: '用電腦', 盆栽: '澆花', 茶几: '吃櫻桃' }[mine]; const swap = other && other !== heart.hate ? other : heart.hate === '看電視' ? '跳舞' : '玩球'; return { no: `${heart.hate}喔……我比較想${swap}耶。可以嗎？`, offer: swap }; }
  if (wild && late) return { but: '這麼晚了還要動喔？那我小聲一點……' }; if (names.length > 5) return { but: '這麼多！你等我一下，我記一下順序……' }; return null;
}

// ---------- 你答應過她的事 ----------
export function promised(t, now) { // 「等一下給你蛋糕」「明天陪你玩」
  if (/嗎|？|\?|不|沒/.test(t)) return ''; const m = t.match(/(等一下|等下|等等|待會|晚點|晚一點|今天晚上|晚上|明天|下次)(?:我)?(?:再|就|會)*(?:來)?((?:給|買|帶|陪|幫|跟)(?:你|妳)?.{1,10})/); if (!m) return ''; const d = new Date(now); let due = now + 20 * 6e4; if (/晚點|晚一點/.test(m[1])) due = now + 2 * 36e5; else if (/晚上/.test(m[1])) { d.setHours(20, 0, 0, 0); due = Math.max(d.getTime(), now + 36e5); } else if (/明天|下次/.test(m[1])) { d.setDate(d.getDate() + 1); d.setHours(18, 0, 0, 0); due = d.getTime(); }
  const what = m[2].replace(/[喔啦呀哦吧。！!～~]+$/, '').replace(/你|妳/, '我'); if (what.length < 3) return ''; heart.promise = { what, due, asked: false }; put(); return what;
}
export const kept = () => { if (!heart.promise) return ''; const w = heart.promise.what; heart.promise = null; put(); return w; };
export const wipe = () => { gone = true; localStorage.removeItem(KEY); };
