// 你在工作室幫她寫的個性。小模型很容易學例子、忘記設定，所以：例子也要用她的口氣，設定在最後再說一次，能用程式保證的就不靠 AI
import * as mods from './mods.js';
const KEY = 'airoom-voice', NOTE = { 我弟弟考上大學了: '對方的弟弟考上大學了' };
// 每種情況一個例子。ask：對方說的；re：什麼話算這種情況；how：寫例子時提醒 AI 是怎麼回事；bad：寫出這種就是搞錯了
const MINE = (w) => new RegExp(`(我|在下|本[^，。]{1,3}|人家)(也|真的|真得|好像|有點|好|快|都|今天)*(${w})`), SCENES = [
  { ask: '你好', re: /^(你好|嗨|哈囉|早安|午安|晚上好|安安)|回來了|到家/, how: '對方來找她', feel: '開心' },
  { ask: '今天好累', re: /累|沒力|撐不住|加班|忙死|忙了一/, how: '累的是對方，不是她。她關心對方', feel: '難過', sad: 1, bad: MINE('很?累|沒力|想休息') },
  { ask: '我被罵了', re: /被.{0,8}(罵|兇|唸|念|欺負|嫌|笑)|吵架|不理我|生氣|好氣|委屈|討厭(他|她|同事|老闆)/, how: '被罵的是對方，她站在對方那邊，不檢討、不給建議', feel: '難過', sad: 1, bad: MINE('被罵|錯了|會改') },
  { ask: '我好難過', re: /難過|傷心|想哭|哭|失敗|沒考好|考(不好|砸)|心情(不|很差|好差)|失戀|搞砸|沒用|孤單|寂寞/, how: '難過的是對方，不是她，也不知道為什麼難過。她陪對方，不講道理', feel: '難過', sad: 1, bad: new RegExp(`${MINE('難過|想哭').source}|被.{0,4}罵`) },
  { ask: '我生病了', re: /感冒|發燒|頭痛|肚子痛|不舒服|生病|受傷|好痛|咳嗽/, how: '生病的是對方，不是她。她擔心對方', feel: '難過', sad: 1, bad: MINE('生病|不舒服|感冒') },
  { ask: '明天要面試', re: /考試|面試|比賽|報告|上台|緊張|擔心|加油/, how: '緊張的是對方，她幫對方打氣，不說教', feel: '普通', bad: MINE('緊張|要面試') },
  { ask: '我弟弟考上大學了', re: /考上|錄取|贏了|第一名|升官|加薪|生日|成功|買了|中獎|好消息/, how: '好消息是對方那邊的，她替對方高興', feel: '驚訝' },
  { ask: '你在幹嘛', re: /你.{0,4}(幹嘛|做什麼|幹什麼|忙什麼|在忙)/, live: 1, feel: '普通' }, // 她真的在做什麼每次都不一樣，不寫例子
  { ask: '你喜歡我嗎', re: /喜歡我|愛我|討厭我|想我/, how: '她用自己的方式回答，不冷淡也不肉麻', feel: '害羞' },
  { ask: '來玩嘛', re: /玩|無聊|聊聊|說說話|陪我/, how: '對方找她玩，她用自己的個性答應，順便說想怎麼玩', feel: '開心' },
  { ask: '你最喜歡什麼', re: /你.{0,6}(喜歡|討厭|怕|想要|想做)|長大/, how: '照設定回答', feel: '開心' },
  { ask: '你好可愛', re: /可愛|好棒|厲害|漂亮|好乖|謝謝/, how: '對方稱讚她', feel: '害羞' },
  { ask: '要不要吃點心', re: /吃|餓|喝|點心/, how: '對方問她要不要吃，照她的喜好回答', feel: '開心' },
  { ask: '我要去睡了', re: /睡|晚安/, how: '要去睡的是對方，她跟對方說晚安', feel: '普通', bad: /早安|早上好/ },
];
export const sceneOf = (t) => SCENES.filter((q) => q.re.test(t)), isSad = (t) => sceneOf(t).some((q) => q.sad);
// 四個選項：話多長、難過時怎麼陪、反問、要避開的口氣
const first = (k) => mods.me.all.map((q) => q[k]).filter(Boolean).pop() || '', SAD = { hug: '溫柔地安慰對方，抱抱他或說你會陪他', joke: '做一個好笑的小動作或說一句傻話逗對方笑（像是學動物、把東西頂在頭上），不可以笑他', quiet: '話說少一點，靜靜陪在旁邊，不給建議', tsun: '先嘴硬一句，不承認自己在擔心，再用小動作照顧他（像是倒水、留燈、拿毯子），可以說兩句很短的，不可以真的罵他' };
export const ways = { hug: '溫柔地安慰他，抱抱他或說會陪他', joke: '說傻話或做好笑的小動作逗他笑', quiet: '話很少，靜靜陪著', tsun: '嘴硬，但偷偷照顧他' };
const TSUN = { 今天好累: '才沒有在等你。……去躺好。', 我被罵了: '我可沒有心疼。……過來坐。', 我好難過: '別誤會，我只是剛好有空。……衛生紙給你。', 我生病了: '我只是順路。……水和毯子放這了。' };
export const way = (q, o) => (!q.sad || !ways[o.sad] ? '' : `。她的方式：${ways[o.sad]}${o.sad === 'tsun' ? `，像「${TSUN[q.ask]}」，換成她的口氣` : ''}`);
export const opts = () => { const l = mods.me.all; return { long: first('long'), sad: first('sad'), back: first('back'), avoid: l.length ? [...new Set(l.flatMap((q) => q.avoid || []))] : ['客服腔', '說教'] }; };
export const size = (o) => ({ s: '每次只說 1 句完整的短句，大約 6 到 15 個字', l: '每次說 2 到 3 句，總共不超過 70 個字' }[o.long] || '每次說 1 到 2 句，總共不超過 45 個字'), most = (o) => ({ s: 26, l: 95 }[o.long] || 90);
export const hint = (text, o) => [isSad(text) && `對方現在不好受：先聽懂他遇到什麼事，站在他那邊，直接說你的反應，不要把他說的話重複一遍。${SAD[o.sad] ? `${SAD[o.sad]}。` : ''}不講道理、不教他怎麼做。`, o.back === 'few' && '不要反問對方。', o.back === 'many' && !isSad(text) && '說完以後，順便問對方一個跟這件事有關的小問題。'].filter(Boolean).join('');
const TONE = { 客服腔: /有何吩咐|吩咐|(什麼|哪裡)[^，。？]{0,3}(可以|能|需要)[^，。？]{0,4}(幫|為|協助|效勞)|需要[^，。？]{0,4}(幫忙|協助|服務|幫助)|效勞|為[^，。]{1,4}(服務|分憂)|隨時(都)?(可以)?(告訴|找|來找|跟我說)|樂意(為|幫|協助|效|之至)|竭誠|很高興(能)?(為|認識|幫)|有什麼[^，。]{0,3}(可以|能)(做|幫)|(有|還有)[^，。]{0,4}需要[^，。]{0,3}(就|時|再|告訴|叫|[嗎？?])|還有(其他|別的)[^，。]{0,4}(事|需要)|有什麼事情?[嗎？?。]|有困難[嗎？?。]|用到我|(抱歉|遺憾)聽|樂意|很?理解[^，。]{0,8}(心情|感受)|請您?多{1,2}指教|侍候/, 說教: /應該(要|多|學)|包容|體諒|檢討|反省|(要|保持)[^，。]{0,3}(積極|正面|樂觀)|只要[^。]{0,10}(努力|就會|就能)|失敗(是|為|乃)|學到|(下次|以後)[^，。]{0,3}(更|注意|努力|小心|改)|不要(灰心|氣餒|放棄|太在意|想太多)|要(更|多)?努力|相信自己|好好溝通|學會|(友誼|健康|身體|努力|心態|溝通)最重要|就錯了|學習的機會|放棄自己|(請|要)記住|勇往直前|克服(一切|困難)|人之常情|(更|得)需?努力|原諒(對方|他|她)/, 太客氣: /請問|麻煩(您|你)|不好意思|打擾|感謝|不客氣|榮幸/ };
export const tone = (say, o) => o.avoid.find((k) => TONE[k]?.test(say)) || '', WHYNOT = { 客服腔: '像客服在服務客人', 說教: '像在說教、講道理', 太客氣: '太客氣、太生疏' }, clean = (say, o) => say.split(/(?<=[。！？!?])/).map((q) => { // 只拿掉不好的那一段：用逗號隔開的也分開看
  if (!tone(q, o)) return q; const l = q.replace(/[。！？!?]+$/, '').split(/[，,]/).filter((v) => !tone(v, o)); return l.join('').length > 3 && !tone(l.join('，'), o) ? `${l.join('，')}。` : ''; }).join('');
export const echo = (say, text) => { // 開頭只是把對方的話用問句重複一遍：拿掉
  const l = say.split(/(?<=[。！？!?])/).filter((q) => q.trim()), a = bi(text), b = bi((l[0] || '').replace(/(.)、\1/g, '$1')), n = [...a].filter((v) => b.has(v)).length; return l.length > 1 && /[?？]\s*$/.test(l[0]) && a.size && n >= Math.max(1, a.size * 0.4) ? l.slice(1).join('').trim() : again2(say, a); };
const again2 = (say, a) => { const l = say.split('，'), i = l.findIndex((q) => q.length > 4); if (i < 0 || i > 1 || i >= l.length - 1 || /[。！？!?]/.test(l[i]) || a.size < 3) return say; const b = bi(l[i].replace(/(.)、\1/g, '$1')), n = [...a].filter((v) => b.has(v)).length; return n >= a.size * 0.6 && b.size <= a.size + 6 ? [...l.slice(0, i), ...l.slice(i + 1)].join('，') : say; }; // 「你考試考砸了，我好難過」→「我好難過」
// 一直重複同一個詞：找出在最近幾句裡出現太多次的那幾個字。稱呼、名字、口頭禪本來就會重複，不算
const strip = (t, s) => [s.you, s.who, s.self, s.tail].filter(Boolean).reduce((a, w) => a.replaceAll(w, '|'), t).replace(/(.)、\1/g, '$1').replace(/[^\p{Script=Han}]+/gu, '|');
const grams = (t, n) => new Set(t.split('|').flatMap((q) => Array.from({ length: Math.max(0, q.length - n + 1) }, (_, i) => q.slice(i, i + n))));
const bare = (t, s) => strip(t, s).replaceAll('|', '');
export const refrain = (say, old, s) => { const cut = (t) => new Set(strip(t, s).split('|').filter((q) => q.length > 2)), l = old.map(cut); return [...cut(say)].find((g) => l.filter((q) => q.has(g)).length > 1) || ''; }; // 同一小句最近說過兩次以上
export const twice = (say, old, s) => { const a = bare(say, s); return a.length > 2 && old.some((q) => bare(q, s) === a); }; // 跟剛剛說過的一模一樣
export const stuck = (say, old, s, n = 4, times = 2) => { const l = old.map((q) => grams(strip(q, s), n)); return [...grams(strip(say, s), n)].filter((g) => l.filter((q) => q.has(g)).length >= times); };
export const unstick = (say, bad) => { const r = say.split(/(?<=[。！？!?])/).map((q) => { const end = q.match(/[。！？!?]+$/)?.[0] || '', l = q.slice(0, q.length - end.length).split(/[，,]/), k = l.filter((v) => !bad.some((b) => v.replace(/(.)、\1/g, '$1').includes(b))); return k.join('').length > 3 ? k.join('，') + end : ''; }).join(''); return r || say; };
export const mixed = (say, text) => sceneOf(text).some((q) => q.bad?.test(say)) && !/你|他|她/.test(text) || /被[^，。]{0,3}(罵|欺負)/.test(say) && !/罵|兇|欺負|唸|念/.test(text); // 對方累了，她卻說成自己累
export const family = (say, text) => { const w = !/弟/.test(text) && text.match(/妹|姊|姐|哥/)?.[0]; return w ? say.replace(/弟弟/g, w + w).replace(/弟/g, w) : say; }; // 例子裡寫的是弟弟，別跟著說錯
export const dodge = (say, text) => /^長大/.test(text) && /(你|您)的?夢想|(如果|要是)(你|您)|(你|您)(自己)?的夢/.test(say) || /^(你|長大)/.test(text) && /什麼|誰|哪|嗎|幹嘛/.test(text) && say.split(/(?<=[。！？!?])/).filter((q) => q.trim()).every((q) => /[?？]\s*$/.test(q)); // 問她的事，她只會反問
export const fewer = (say) => { const l = say.split(/(?<=[。！？!?])/).filter((q) => q.trim()), r = l.filter((q) => !/[?？]\s*$/.test(q)); return r.length ? r.join('') : say; };
export const shorter = (say, n) => { const l = say.split(/(?<=[。！？!?])/); let o = ''; for (const q of l) { if (o && (o + q).length > n) break; o += q; } return o || say; };
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, hash = (t) => { let h = 7; for (const c of t) h = (h * 31 + c.codePointAt(0)) >>> 0; return h.toString(36); };
export const lines = (t) => { const l = []; let me = ''; for (const r of String(t || '').split('\n')) { const m = r.match(/^\s*(你|我|她|他)\s*[：:]\s*(.+)$/); if (!m) continue; if (/[你我]/.test(m[1])) me = m[2].trim(); else if (me) { l.push([me, m[2].trim()]); me = ''; } } return l; };
export function soul() { // 沒有寫「她是怎樣的人」就是 null，照原本的大肥魚
  const all = mods.me.all, nature = all.map((q) => q.nature).filter(Boolean).join('\n'); if (!nature) return null; const you = all.find((q) => q.you)?.you || '', tail = all.find((q) => q.tail)?.tail || '', self = nature.match(/自稱(?:是|為)?[「『"]([^」』"]{1,6})[」』"]/)?.[1] || '', own = all.flatMap((q) => lines(q.eg)), o = opts(), key = hash([mods.me.who, nature, you, tail, self, o.long, o.sad, o.back, o.avoid.join()].join('|'));
  return { who: mods.me.who, nature, you, tail, self, own, key, o, bans: bans() };
}
export const bans = () => mods.me.all.flatMap((q) => String(q.hate || '').split(/[、，,；;。\n]/)).map((t) => t.trim().replace(/^(請)?(不要|不可以|不能|別|不准)?(再)?(提到|提起|提|說到|說|講到|講|問)?/, '').replace(/^[「『]|[」』]$/g, '').trim()).filter((t) => t && t.length < 9);
// 結巴：「你、你被、被罵、罵了」念起來很累，一句最多留一處，整段最多兩處
const smooth = (t) => t.replace(/([\p{Script=Han}]{1,2})(?:(?:、|……、?)\1)+/gu, '$1');
export const stammer = (say) => { let n = 0; const one = (q) => { let had = false; return q.replace(/([\p{Script=Han}])(?:、\1)+/gu, (_a, c) => { if (had || n > 1) return c; had = true; n++; return `${c}、${c}`; }); }; const l = say.replace(/(?<=[\p{Script=Han}])、(?=[\p{Script=Han}](?:、|[。！？，]|$))/gu, (a, i, t) => (t[i - 1] === t[i + 1] ? a : (t.match(/、/g).length > 4 ? '' : a))); return l.split(/(?<=[。！？!?，])/).map(one).join(''); };
const against = (say, s) => [...s.nature.matchAll(/(?:最)?(怕|喜歡|討厭)([^，。、；\n]{1,6})|(?<=怕[^，。；]{1,8}、)()(怕)([^，。、；\n]{1,6})/g)].some((m) => { const v = m[1] || m[4], o = (m[2] || m[5] || '').slice(0, 2); return o && new RegExp(`(不|沒有|才不)(太)?${v}${mods.esc(o)}`).test(smooth(say)); });
export const wrong = (say, s) => against(say, s); // 跟設定相反：設定寫怕黑，她卻說不怕黑
const right = (s, q, a) => a && !against(a, s) && (a.match(/、/g) || []).length < 4 && a.length < 80 && !tone(a, s.o) && !q.bad?.test(a) && !(/^你.*喜歡/.test(q.ask) && /^([^，。]{1,4}，)?你(最)?喜歡(?!我)/.test(a)) && !dodge(a, q.ask) && !same(a, q.ask); // 寫錯的例子不要用，不然會學壞
const same = (a, b) => { const c = (t) => t.replace(/[^\p{Script=Han}]/gu, ''); return c(a) === c(b); };
// 設定裡用「」舉的說話方式：例子裡至少要有一半學到，不然就叫 AI 重寫
const habits = (s) => [...s.nature.matchAll(/(?:說|用|講|自稱|口氣|語尾|結尾)[^，。「]{0,8}((?:[「『][^」』]{1,10}[」』][和、或跟]?)+)/g)].flatMap((m) => [...m[1].matchAll(/[「『]([^」』]+)[」』]/g)].map((q) => q[1].replace(/[….。～~]+$/, ''))).filter((t) => t && !new RegExp(`不(會|能|可以)?(說|用|講)[^，。]{0,4}[「『]${mods.esc(t)}`).test(s.nature));
let hold = 0; export const talking = (v) => { hold += v; }; const idle = async () => { while (hold) await new Promise((r) => setTimeout(r, 250)); };
async function invent(s, ask, part) { // 一次寫七個；寫錯的再寫一次，還是錯就不要了
  const own = SCENES.filter((q) => !q.live), got = new Map(), way = habits(s), like = (a) => !way.length || way.some((w) => a.includes(w)), round = async (l, again) => { for (const [q, a] of await ask(s, l, again)) { const v = SCENES.find((w) => w.ask === q); if (v && right(s, v, a)) got.set(q, a); } };
  const list = () => own.filter((q) => got.has(q.ask)).map((q) => [q.ask, got.get(q.ask)]); for (const l of [own.slice(0, 7), own.slice(7)]) { try { await round(l); } catch { /* 下面再補 */ } if (part) { part(list()); if (got.size > 2) await idle(); } } const lost = own.filter((q) => !got.has(q.ask)), plain1 = own.filter((q) => got.has(q.ask) && !like(got.get(q.ask))), all = [...got.values()], twin = own.filter((q) => { const a = got.get(q.ask); return a && stuck(a, all, s, 4, 3).length; }).slice(1), redo = [...new Set([...lost, ...(plain1.length > own.length / 2 ? plain1 : []), ...twin])]; for (const q of twin) got.delete(q.ask); for (let i = 0; i < redo.length; i += 7) { if (part && got.size > 2) await idle(); try { await round(redo.slice(i, i + 7), true); } catch { /* 少幾句沒關係 */ } } return list(); }
const bi = (t) => { const c = t.replace(/[^\p{Script=Han}]/gu, ''), o = new Set(); for (let i = 0; i < c.length - 1; i++) o.add(c.slice(i, i + 2)); return o; };
export function fit(l, text) { // 挑最像現在這種情況的幾句給 AI 看，最像的放最後
  if (l.length <= 6) return l; const now = sceneOf(text), b = bi(text); return l.map((q, i) => [q, (now.some((w) => w.re.test(q[0]) || w.ask === q[0]) ? 3 : 0) + [...bi(q[0])].filter((v) => b.has(v)).length - i * 0.01]).sort((x, y) => y[1] - x[1]).slice(0, 6).map((q) => q[0]).reverse(); }
let job = null; // 正在背景寫的例子：先寫好幾句就能聊，其他的等她沒在想話時再寫
export async function examples(s, ask) { // 你沒寫夠例子時，請 AI 先用她的口氣寫幾句，存起來以後都用這幾句
  if (s.own.length >= 5) return s.own; const kept = read(); if (kept.key !== s.key) { if (job?.key !== s.key) { const me = job = { key: s.key, l: [] }; me.first = new Promise((ok) => { me.all = invent(s, ask, (l) => { me.l = l; if (l.length >= 3) ok(); }).then((l) => { me.l = l; if (l.length >= 4) localStorage.setItem(KEY, JSON.stringify({ key: s.key, l })); }).catch(() => {}).finally(() => { ok(); if (job === me) job = null; }); }); } const me = job; await me.first; Object.assign(kept, { l: me.l }); } return [...kept.l.filter((q) => !s.own.some((v) => v[0] === q[0])), ...s.own];
}
export const note = (me) => NOTE[me] || '', feel = (me) => SCENES.find((q) => q.ask === me)?.feel || sceneOf(me)[0]?.feel || '普通';
export const ideas = (s, ask) => invent(s, ask); // 工作室的「請 AI 寫幾句」
// 問她喜歡、害怕、討厭什麼：答案就寫在設定裡，找出那一句，回答一定要照著說
const bits = (t) => { const o = new Set(), c = t.replace(/(最|很|也|超|非常|特別)?(喜歡|害怕|怕|討厭)|[，。、的了是]/g, ''); for (let i = 0; i < c.length - 1; i++) o.add(c.slice(i, i + 2)); return o; };
export function fact(text, s) { const v = text.match(/你.{0,6}(喜歡|怕|討厭)(?!我).{0,4}(什麼|哪|誰)|你.{0,4}(喜歡|怕|討厭)(?!我)[^，。]{1,8}嗎/), k = v && (v[1] || v[3]); if (!k) return ''; const l = s.nature.split(/[，。；;！\n]/).map((q) => q.trim()).filter((q) => q.includes(k)); if (v[3]) { const o = bits(text); return l.find((q) => [...bits(q)].some((b) => o.has(b))) || ''; } return l.find((q) => q.includes('最')) || l[0] || ''; }
export const says = (say, f) => [...bits(f)].some((b) => say.includes(b)) || f.length < 4;
let quiet = 0; export function dress(say, s) { say = stammer(say); // 稱呼、自稱、口頭禪：由程式保證，不會忘記也不會一直重複
  const cut = s.tail && new RegExp(`(的)?${mods.esc(s.tail)}(?=[。！？!?～~…，、\\s]|$)`, 'g'); if (cut) say = say.replace(cut, '').replaceAll(`${s.you}${s.who}`, `${s.you}，${s.who}`).replace(/^[，、。！？\s]+/, ''); if (s.self) say = say.replace(/我(?!們)/g, s.self).replaceAll(s.self + s.self.slice(-1), s.self);
  say = say.replace(/(?<=[\p{Script=Han}…、，])!/gu, '！').replace(/[「『]([^」』]{1,6})[」』]/g, (a, b) => (b === s.who || b === s.self ? b : a)).replace(/(?<=[\p{Script=Han}，、。！？])\s+(?=[\p{Script=Han}，、。！？])/gu, '').replace(/(?<=[\p{Script=Han}…、，])\?/gu, '？').replace(/([！？])。/g, '$1');
  if (s.you && s.you.length > 2) say = say.replaceAll(`${s.you}，${s.you.slice(-2)}，`, `${s.you}，`); if (s.you) { if (say.includes(s.you)) quiet = 0; else if (++quiet >= 1 && !/^[^，。！？]{0,3}[，！]?(您|晚安|再見)/.test(say)) { say = `${s.you}，${say}`; quiet = 0; } } if (/[\p{Script=Han}]$/u.test(say)) say += '。'; return mods.tail(say);
}
export const plain = (say) => { const s = soul(); return s?.self ? say.replace(/我(?!們)/g, s.self) : say; }; // 內建的句子也用她的自稱
