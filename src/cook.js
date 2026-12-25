// 做菜：每道菜怎麼做、做的時候說什麼。想加新的菜：把圖放進 assets/give/料理/，在 RECIPES 加一行；沒加也做得出來，會用「煮」的動作
// way：炒（甩鍋）、煎（打蛋）、煮（湯鍋）、烤（攪拌、等烤箱）
export const TIME = 16.4; // 一道菜做多久（秒）
export const RECIPES = {
  鬆餅: { way: '炒', img: 'pancake', call: '鬆餅', say: [[1, '翻面囉！'], [9, '看我丟高高！']], note: '第一次做就成功了！（有一點點焦。）' },
  荷包蛋: { way: '煎', img: 'fried', call: '荷包蛋|煎蛋|太陽蛋|蛋(?!糕|包|炒)', say: [[0.8, '先打蛋……叩叩！'], [4.6, '是太陽耶！'], [10, '滋——滋——']], note: '旁邊的章魚香腸是送的。' },
  蛋炒飯: { way: '炒', img: 'rice', call: '蛋炒飯|炒飯', say: [[1, '炒飯要用力甩！'], [9, '飯粒不可以跑出去！']], note: '旗子是她自己插上去的。' },
  蛋包飯: { way: '煎', img: 'omelet', call: '蛋包飯', say: [[0.8, '先打蛋……叩叩！'], [4.6, '要包起來，小心一點……'], [10.5, '再畫一個愛心！']], note: '上面的愛心是用番茄醬畫的，畫了三次才成功。' },
  咖哩飯: { way: '煮', call: '咖哩飯|咖哩|咖喱飯|咖喱', say: [[1, '攪一攪，攪一攪～'], [6, '我先吃一口看看……'], [8.2, '嗯！會辣，可是好吃！']], note: '白飯做成小鯨魚的樣子，她說不可以先吃臉。' },
  拉麵: { way: '煮', call: '拉麵|湯麵|泡麵|麵(?!包)', say: [[1, '水滾了！放麵！'], [6, '我先喝一口湯……'], [8.2, '燙燙燙！好喝！']], note: '魚板給你，蛋一人一半。' },
  布丁: { way: '烤', call: '布丁', say: [[0.8, '攪攪攪攪攪！'], [7.6, '好了沒？好了沒？'], [12, '好了！它會晃！']], note: '會搖來搖去，她看了好久才捨得送你。' },
  草莓蛋糕: { way: '烤', call: '草莓蛋糕|蛋糕', say: [[0.8, '奶油要打很久喔！'], [7.6, '好香喔……還不可以開！'], [12, '叮！蛋糕好了！']], note: '最大的草莓放在你這一塊上面。' },
  餅乾: { way: '烤', call: '餅乾|曲奇', say: [[0.8, '麵粉飛起來了！'], [7.6, '我在這裡顧著它。'], [12, '叮！餅乾好了！']], note: '本來有六片，她說「試吃」掉了五片。' },
};
let extra = []; // 你自己放進資料夾、沒寫做法的菜
export const setMenu = (names) => { extra = names.filter((n) => !RECIPES[n]); };
export const menu = () => [...Object.keys(RECIPES), ...extra], recipe = (n) => RECIPES[n] || { way: '煮', say: [[1, '攪一攪，攪一攪～'], [6, '我先吃一口看看……'], [8.2, '好吃！']], note: '她照著你給的圖做的。' };
const word = (n) => RECIPES[n]?.call || n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), first = () => [...menu()].sort((a, b) => b.length - a.length);
const COUNT = '(?:一)?(?:個|道|份|碗|盤|塊|片|顆|點|些)?';
export function heard(t) { // 句子從這裡開始是不是「做拉麵給我吃」。回傳 [菜名, 用掉幾個字]
  const fry = t.match(/^炒(?:一下|個|一盤|盤|點)?飯(?:給我吃|給我|吃)?/); if (fry) return ['蛋炒飯', fry[0].length];
  for (const n of first()) { const q = t.match(new RegExp(`^(?:做|煮|弄|煎|炒|烤|泡|下)(?:一下|個|點)?${COUNT}(?:好吃的)?(?:${word(n)})(?:給我吃|給我|來吃|吃)?`)); if (q) return [n, q[0].length]; } return null;
}
export const dishIn = (t) => first().find((n) => new RegExp(word(n)).test(t)) || '';
// 不是直接叫她做，但聽得出來想吃：回傳菜名、'?'（讓你選）、或 ''
export function craving(t) {
  if (/不要|不想|別|不用|吃過|吃了|吃完|昨天|剛剛|買/.test(t)) return ''; if (/(會|能|可以)(做|煮)(什麼|哪些|哪幾)|^(看|給我看)?菜單|有什麼(好)?吃的|今天吃什麼/.test(t)) return '?';
  if (/^(我|好|突然|今天|現在|有點|也|就|很)*(想|要)(吃|喝)/.test(t)) return dishIn(t) || (/(東西|飯|你做的|點心|宵夜|早餐|午餐|晚餐)/.test(t) ? '?' : ''); return /^我?(的)?(肚子)?(也|好|有點|真的)*餓(了|死了|喔|啊|扁了)*[！!。.～~]*$/.test(t) ? '?' : '';
}
const recent = []; export const choose = (love) => { const l = menu().filter((n) => !recent.includes(n)), n = love && l.includes(love) && Math.random() < 0.3 ? love : l[Math.floor(Math.random() * l.length)] || '鬆餅'; return n; }; // 她自己決定時，不會一直做一樣的
export const cooked = (n) => { recent.push(n); while (recent.length > 4) recent.shift(); };

const clamp = (v) => Math.min(1, Math.max(0, v)), span = (t, a, b) => { const v = clamp((t - a) / (b - a)); return v * v * (3 - 2 * v); }, sin = Math.sin;
export function cookPose(s, t, name, tools, cheeks) { // t：開始做之後幾秒
  const r = recipe(name), food = tools[r.img] || tools.pancake, big = r.img === 'fried' || r.img === 'rice' || r.img === 'omelet' ? 190 : 158; s.lid = 0; s.ear = 0.5; s.mouth = 'big'; if (t < 0) return s;
  const pan = (k = 0) => { s.hold = { img: tools.pan, size: 330, x: 520, y: 742 - 26 * k, rot: -0.06 }; s.hands = [[395, 760], [688, 716]]; }, smell = (from) => { s.eyes = 'happy'; s.mouth = 'cat'; s.nod = 16; s.float = { name: 'mark_heart', t: t - from }; };
  if (r.way === '炒' || (r.way === '煎' && t >= 3.4)) {
    const q = r.way === '炒' ? t % 8 : (t - 3.4) % 6.5, end = r.way === '炒' ? 5.2 : 4.4, beat = r.way === '炒' ? 1.3 : 2.2, u = (q % beat) / beat, go = q < end, up = go ? sin(Math.min(1, u * 1.25) * 3.14) : 0, high = r.way === '炒' ? 420 : 230;
    pan(u < 0.2 && go ? 1 : 0); s.hold.rot = -0.06 + 0.06 * up; s.also = { img: food, size: big, x: 478 + (up ? 0 : 7 * sin(t * 20)), y: 704 - high * up, rot: up ? u * 7.85 : 0 }; s.nod = -16 * up; s.brow = up; s.mouth = up > 0.5 ? 'o' : 'big'; s.press = u < 0.2 && go ? 0.08 : 0;
    if (!go && q < end + 1.2) { s.hands[0] = [416 + 24 * sin(t * 12), 440]; s.eyes = 'happy'; s.mouth = 'o'; } else if (!go) smell(t - q + end + 1.2);
  } else if (r.way === '煎') { // 拿著蛋敲兩下，打開
    const hit = [1.2, 1.9].reduce((v, k) => Math.max(v, 1 - Math.min(1, Math.abs(t - k) / 0.18)), 0), open = span(t, 2.5, 2.8); s.also = { img: tools.pan, size: 330, x: 520, y: 838 }; s.hands = [[455 - 60 * open, 690 + 60 * hit], [545 + 60 * open, 690 + 60 * hit]]; s.nod = 14; s.mouth = 'o'; s.press = 0.05 * hit;
    if (open < 0.5) s.hold = { img: tools.egg, size: 128, x: 500, y: 676 + 60 * hit, rot: 0.12 * sin(t * 3), over: true }; else { s.hold = { img: food, size: 60 + 130 * span(t, 2.6, 3.2), x: 478, y: 690 + 112 * span(t, 2.6, 3.2) }; s.also = { ...s.also }; s.eyes = 'spark'; s.mouth = 'big'; s.ear = 0.9; }
  } else if (r.way === '煮') { // 攪湯 → 試喝一口 → 再攪
    const w = t * 3.4, taste = t > 6 && t < 9.2; s.hold = { img: tools.pot, size: 330, x: 500, y: 822, over: true }; s.hands = [[352, 802], [606 + 44 * sin(w), 640 + 10 * Math.cos(w)]]; s.also = { img: tools.stick, size: 220, x: 566 + 60 * sin(w), y: 672 + 8 * Math.cos(w), rot: 0.42 - 0.1 * sin(w) }; s.nod = 16; s.tilt = 0.05 * sin(w); s.lean = 0.03 * sin(w); s.mouth = 'smile'; s.look = 0.3 * sin(w);
    if (taste) { const u = span(t, 6, 6.7) * (1 - span(t, 8.4, 9.2)), sip = t > 7 && t < 8; s.hands[1] = [660, 640]; s.also = { img: tools.ladle, size: 215, x: 590, y: 700 - 74 * u, rot: 0.1 - 0.12 * u }; s.nod = -4 * u; s.mouth = sip ? 'o' : 'big'; s.eyes = sip ? 'squeeze' : t >= 8 ? 'spark' : ''; s.ear = t >= 8 ? 1 : 0.2; s.press = t > 8 ? -0.05 : 0; } else if (t > 13) { s.eyes = 'happy'; s.mouth = 'cat'; s.float = { name: 'mark_heart', t: t - 13 }; }
  } else if (t < 7.2) { // 打奶油：很快很快，偶爾換手擦臉
    const w = t * 15, wipe = t > 4 && t < 5.1; s.hold = { img: tools.bowl, size: 290, x: 490, y: 820, over: true }; s.hands = [[368, 800], wipe ? [590 + 14 * sin(w), 560] : [588 + 26 * sin(w), 668 + 14 * Math.cos(w)]]; s.also = { img: tools.whisk, size: 230, x: wipe ? 540 : 545 + 34 * sin(w), y: wipe ? 700 : 694 + 9 * Math.cos(w), rot: 0.3 - 0.08 * sin(w) }; s.nod = 14; s.press = wipe ? 0 : 0.02 * sin(w); s.eyes = wipe ? 'squeeze' : ''; s.mouth = wipe ? 'o' : 'cat'; s.hairX = wipe ? 0 : 6 * sin(w);
  } else if (t < 11.8) { // 等烤箱：蹲低一點盯著看
    const w = t - 7.2; s.hold = null; s.turn = 0.75; s.lean = 0.07; s.press = 0.09 + 0.03 * sin(w * 9); s.hands = cheeks; s.lid = 0; s.look = 0.5; s.mouth = w % 2 < 1 ? 'o' : 'cat'; s.tilt = 0.06 * sin(w * 4); s.ear = 0.4 * sin(w * 7);
  } else { const w = t - 11.8; s.turn = 0; s.eyes = w < 0.6 ? 'spark' : 'happy'; s.hands = [[300, 420], [700, 420]]; s.hop = 0.05 * Math.abs(sin(w * 6)) * (w < 2.6 ? 1 : 0.2); s.ear = 1; if (w < 0.8) s.sign = '!'; else s.float = { name: 'mark_heart', t: w - 0.8 }; }
  return s;
}
