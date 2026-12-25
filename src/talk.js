// 說話。先看你是不是叫她做事（一定會做到），再決定怎麼回：有接 AI 就讓 AI 想，沒有就用這裡寫好的話
import { trad } from './s2t.js'; import { BASE, BANK } from './samples.js'; import { openers, fresh } from './fun.js'; import { NAMES } from './games.js'; import * as mods from './mods.js'; import * as chat from './chat.js'; import * as souls from './soul.js'; import { feast } from './days.js';
const pick = (a) => a[Math.floor(Math.random() * a.length)], CHAT = 'airoom-chat', MEM = 'airoom-memory';
const load = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch { return []; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 存不下就算了 */ } };
export const history = load(CHAT), memory = load(MEM);
export const remember = (t) => { t = String(t || '').trim().slice(0, 60); if (t.length < 2 || memory.includes(t)) return; memory.push(t); while (memory.length > 40) memory.shift(); put(MEM, memory); };
export const forget = (i) => { memory.splice(i, 1); put(MEM, memory); };
const YOU = /^(什麼|誰|不|很|也|都|是|在|要|想|覺得)/;
let noticed = false; const jot = (t) => { noticed = true; remember(t); };
export function notice(t) { // 名字、寵物、喜好這種明確的事，不靠 AI，一定記住
  noticed = false; let m = t.match(/(?:我叫|我的名字叫|我的名字是|叫我)(?!什麼|誰|你|妳)\s*([^\s，。!！?？、～~]{1,8})/); if (m && !/嗎|呢/.test(m[1])) { for (let i = memory.length; i--;) if (memory[i].startsWith('對方的名字叫')) memory.splice(i, 1); jot(`對方的名字叫${m[1].replace(/[喔啦呀哦]$/, '')}`); }
  m = t.match(/我(?:的)?生日(?:是|在)?\s*(\d{1,2})\s*[月/]\s*(\d{1,2})/); if (m && +m[1] <= 12 && +m[2] <= 31) { for (let i = memory.length; i--;) if (memory[i].startsWith('對方的生日')) memory.splice(i, 1); jot(`對方的生日是${+m[1]}月${+m[2]}日`); }
  m = t.match(/我(?:家)?(?:有)?養了?(?:一)?([隻條匹個])?([^\s，。!！?？叫]{1,6})(?:，?(?:牠|他|她)?(?:的名字)?叫(?:做)?\s*([^\s，。!！?？]{1,8}))?/); if (m && !/[嗎呢?？]/.test(t)) jot(`對方養了一${m[1] || '隻'}${m[2]}${m[3] ? `，叫${m[3]}` : ''}`);
  m = t.match(/^我(?:的)?((?:妹妹|弟弟|姊姊|姐姐|哥哥|媽媽|爸爸|阿公|阿嬤|爺爺|奶奶|男友|女友|男朋友|女朋友|老婆|老公|兒子|女兒|朋友|同學)[^，。!！?？]{2,24})/); if (m && !/[嗎呢?？]|什麼|誰|怎麼/.test(t)) jot(`對方的${m[1].replace(/[喔啦呀哦了]$/, (q) => (q === '了' ? '了' : ''))}（${new Date().getMonth() + 1}月${new Date().getDate()}日說的）`);
  m = t.match(/我(?:很|最|超|也|真的)*(喜歡|討厭|害怕)(?:吃|玩|看|聽)?([^\s，。!！?？你妳]{1,12})/); if (m && !/[嗎呢?？]/.test(t) && !YOU.test(m[2])) jot(`對方${m[0].replace(/^我/, '').replace(/[喔啦呀哦]$/, '')}`);
}
export const wipe = () => { history.length = 0; memory.length = 0; put(CHAT, history); put(MEM, memory); };
export const record = (who, text) => { const v = souls.soul()?.key; history.push(v ? { who, text, v } : { who, text }); while (history.length > 80) history.shift(); put(CHAT, history); };

export const ACTS = ['吃櫻桃', '睡覺', '跳舞', '打瞌睡', '看書', '用電腦', '看電視', '澆花', '玩球', '敲螢幕', '拿東西給我看', '過來'];
const ORDERS = [['睡覺', /(去|快|該|可以).{0,3}(睡|休息)|晚安|睡覺(吧|囉|了)?$/], ['跳舞', /跳(個|支|一支)?舞/], ['看電視', /(看|開).{0,2}電視/], ['看書', /(看|讀).{0,3}(書|故事)/], ['用電腦', /(用|玩|打|開).{0,2}電腦|打字/], ['澆花', /澆.{0,2}(花|水)|照顧.{0,2}(花|植物|盆栽)/], ['玩球', /(玩|拋|丟|頂).{0,2}球/], ['吃櫻桃', /吃.{0,3}(櫻桃|點心|水果)/], ['敲螢幕', /敲.{0,3}(螢幕|玻璃)/], ['拿東西給我看', /(拿|給我看).{0,6}(東西|看|畫)|你(有)?畫了?什麼/], ['打瞌睡', /打(個)?瞌睡|小睡/], ['過來', /過來|來(這裡|這邊|找我|我這)|靠近(一點)?/]];
const ABOUT = { 吃櫻桃: /吃|餓|櫻桃|點心|水果/, 睡覺: /睡|累|晚安|休息/, 跳舞: /舞|音樂|開心|慶祝/, 打瞌睡: /睡|累|休息/, 看書: /書|故事|讀/, 用電腦: /電腦|打字|工作|上網/, 看電視: /電視|卡通|節目|影片/, 澆花: /花|水|植物|盆栽/, 玩球: /球|玩|無聊/, 敲螢幕: /敲|螢幕|玻璃|叫/, 拿東西給我看: /看|拿|畫|東西/, 過來: /來|這裡|靠近|抱|陪/ };
const NOT = /(不要|別|不用|不准|不可以|為什麼|有沒有|喜歡|昨天|剛剛|剛才).{0,8}/;
export const orderIn = (t) => { if (NOT.test(t)) return ''; return ORDERS.find(([, r]) => r.test(t))?.[0] || ''; };

const DID = { 睡覺: ['嗯……那我去睡囉，晚安～', '好～我去抱枕頭了。'], 跳舞: ['看我的！', '跳舞跳舞～！'], 看電視: ['好耶，看魚魚卡通！', '一起看嘛！'], 看書: ['我去找一本有圖的！', '好，我要看故事書。'], 用電腦: ['啪啪啪，工作中！', '我來打字！'], 澆花: ['花花口渴了！', '交給我，我不會灑出來……應該。'], 玩球: ['接好喔！', '我可以頂在頭上喔！'], 吃櫻桃: ['我開動了！', '櫻桃～！'], 敲螢幕: ['來了來了，叩叩！', '你在裡面嗎？'], 拿東西給我看: ['等我，我去拿！', '你一定會喜歡！'], 打瞌睡: ['我只瞇一下下……', '眼睛自己閉起來了……'], 過來: ['來了～！', '我在這裡！'] };
// 這種話不交給 AI，永遠用這一句
export const urgent = (t) => (/^救命[啊呀！!。]*$/.test(t.trim()) ? '怎麼了！你還好嗎？真的有危險的話，要馬上打 110 或 119，不要等我！' : /想死|想不開|自殺|自殘|不想活|活不下去|活著(好累|沒意思|沒意義)|傷害自己|割腕|結束(自己的)?生命|消失在這個世界/.test(t) && !/(笑|餓|累|熱|冷|無聊|可愛)死/.test(t) ? '你這樣說，我很擔心你……可以現在就跟信任的人說嗎？在台灣打 1925，24 小時都有人聽你說；如果現在很危險，請打 119。我會在這裡陪你。' : '');
// 她做不到的事：不交給 AI（AI 會隨口答應），直接老實說。[怎麼問, 怎麼答]
const ME = '(?:我|人家)', CANT = [
  [/(提醒|叫醒)我|(記得|幫我|明天|等一下|等等|早上|晚上|[點分]).{0,8}叫我(?!.{0,2}名字)|叫我(起床|吃藥|出門|睡覺|開會)|設(個|一個)?鬧鐘|幫我記(住|得|一下|著|事|下來)|(別|不要)忘記(提醒|叫)/, ['我不會幫你記事情耶……忘記就糟了！你用手機設鬧鐘好不好？', '這個不可以靠我！我會忘記。你現在就設手機鬧鐘，我看著你設！']],
  [/(天氣|氣溫|溫度).{0,4}(如何|怎樣|怎麼樣|好嗎|好不好|幾度)|(會不會|會|有沒有|是不是).{0,3}(下雨|下雪|變冷|變熱|颱風)|下雨.{0,2}(嗎|了沒)|要.{0,2}帶傘|外面.{0,3}(冷|熱).{0,2}嗎/, ['我看不到外面的天氣耶……你幫我看看窗外，再跟我說！', '我只看得到我家的窗戶，那個是畫的啦！你看一下手機好不好？']],
  [/新聞|股票|股價|匯率|比數|誰贏了|最新的消息/, ['外面的事情我都不知道耶，我只住在這裡。你講給我聽！']],
  [/(幫我|可以|能不能).{0,4}(查|搜尋|搜一下|估狗|上網|訂|買|預約|叫車|付錢|寄|傳|發|打電話|打給)|傳(個)?(訊息|簡訊|賴)|上網(查|找)/, ['這個我做不到耶，我出不去這個螢幕。你自己弄，我在旁邊幫你加油！', '我沒有網路也沒有手機啦……只能陪你！']],
  [/(幫我)?(打開|開啟|開一下|關掉|關閉|播放|放一下).{0,6}(youtube|yt|瀏覽器|chrome|edge|line|discord|遊戲|程式|檔案|資料夾|音樂軟體|spotify|word|excel|網頁|網站)|幫我(關機|重開機|截圖|存檔|打字|寫程式)/i, ['你電腦裡的東西我碰不到喔，我只能動我家裡的東西。', '我摸不到外面的滑鼠啦！']],
  [/(看|聽)得(到|見)我|(你|妳).{0,2}(看到我|聽到我).{0,3}[嗎？?]|我(今天)?.{0,2}穿(什麼|這樣|這件)|我(好看|漂亮|帥)嗎|猜(猜)?我(在|是|穿)/, ['我看不到你，也聽不到你耶，只看得到你打的字。你跟我說嘛！']],
  [/(你|妳).{0,4}(什麼時候|會不會|會|可以|能不能).{0,3}(長大|變大人|變高)|快點長大/, ['我現在還不會長大喔。這樣比較可愛嘛！']],
  [/(可以|能不能|能|會|有沒有|有).{0,3}(換|別的|其他).{0,6}(衣服|裙子).{0,2}[嗎？?]|(可以|能)換衣服/, ['可以換顏色喔！你叫我「換衣服」，我就去開衣櫃！']],
  [/^(你|妳)?.{0,4}(換|穿).{0,5}(洋裝|泳衣|制服|睡衣|外套|旗袍|和服)/, ['我只有這一款衣服，不過可以換顏色！你叫我「換衣服」，或去「布置」選。']],
  [/(養|買|送你)(一)?(隻|個|條)?.{0,3}(貓|狗|寵物|兔子|倉鼠|弟弟|妹妹)|找(個|一個)?(朋友|人)(來)?陪(你|妳)|(帶|叫)(朋友|別人)來/, ['我也想要！可是現在家裡只有我一個，有你陪我就好了。']],
  [/(用說的|開口|出聲|真的)(講|說)?(話|給我聽)?(好|嗎|啦|嘛)|(講|說)(人)?話給我聽|為什麼(只會|都)?.{0,3}deep/i, ['我只會 deep deep 啦！內容要看字喔。']],
];
const OWN = new RegExp(`^${ME}(朋友|家)?.{0,8}(養|買了|穿了|換了|看了|在看|提醒了)|他|她們|老師|同事|朋友說`);
const SKY = { 晴: '我家窗外是晴天', 下雨: '我家窗外在下雨', 打雷: '我家窗外在打雷，好大聲', 下雪: '我家窗外在下雪，好漂亮' };
export function cannot(t, c = {}) { if (c.sky && CANT[1][0].test(t) && !OWN.test(t)) return { say: `${SKY[c.sky]}！不過那是我家的，你那邊的要看手機喔。`, feel: '普通' }; if (/(上次|之前|昨天|以前).{0,3}我們|我們.{0,3}(上次|之前|昨天|以前).{0,6}(玩|去|做|聊|吃)/.test(t) && /[嗎呢什麼哪？?]/.test(t)) return { say: c.did ? `我只記得今天${c.did.split('、').slice(-3).join('、')}……更早的，你去「日記」幫我看！` : '我記性不好，不記得了耶……你去「日記」幫我看！', feel: '害羞' }; if (OWN.test(t)) return null; const q = CANT.find(([r]) => r.test(t)); return q ? { say: pick(q[1]), feel: '難過' } : null; }
// 她看不到外面：你沒提過的天氣、她「查到」的事、答應幫你記，都不能說
const OUT = [/(下雨|雨天|淋濕|帶傘|颱風|下雪|打雷|出太陽|太陽好大|天氣|氣溫|預報|新聞|外面.{0,5}(?:暖|冷|熱|涼))/, /(查了|查到|查一下|查詢|搜尋|上網|按手機|傳訊息|打電話)/, /(我|會).{0,4}(提醒你|叫你起床|叫你吃|幫你記|記得叫)/, /(看到你|看你).{0,6}(穿|臉|頭髮|笑|瘦|帥|漂亮)|你.{0,4}穿的|你今天.{0,3}(很|好|超)(帥|漂亮|好看)/, /(我|幫你).{0,3}(手機|訂|寄)/, /(我們|一起|帶(你|我)|我想|我也想).{0,4}(出去|出門|去外面)/, /棋|撲克|桌遊/, /喝(?:一|杯|口|點|碗|個|著|了){0,3}(?:布丁|蛋糕|餅乾|鬆餅|炒飯|蛋包飯|咖哩飯|荷包蛋|鯛魚燒|櫻桃)|吃(?:一|杯|口|點|碗|個|著|了){0,3}(?:水|茶|果汁|牛奶|咖啡)/, /天黑|外面.{0,3}危險/];
export function pretend(say, text, c = {}) { const near = [text, souls.soul()?.nature || '', { 下雨: '下雨天雨', 打雷: '打雷下雨天', 下雪: '下雪天冷' }[c.sky] || '', ...history.slice(-7).filter((h) => h.who === 'me').map((h) => h.text)].join('，'); return OUT.some((r, i) => { const m = say.match(r); return m && !(i === 0 && near.includes(m[1].slice(-1))); }); }
// 她先開口：看時間、看狀態、看她記得的事
export const opener = (c) => fresh('開口', openers(c, (r) => memory.map((m) => m.match(r)).find(Boolean)));
const RULES = [
  [/今天.{0,4}(什麼|啥|哪個|哪一個)(節|日子|特別)/, () => { const f = feast(new Date(), memory); return f ? `今天是${f.name}！${pick(['我等好久了！', '我們一起過！', '你有準備什麼嗎？'])}` : '今天是平常的一天！可是你來了，就變特別了！'; }, '開心'],
  [/你好|哈囉|嗨|安安|hello|hi\b|早安|午安/i, (c) => pick([`${c.hello}！你來啦！`, '嗨嗨！我等你好久了！', `${c.hello}～今天要玩什麼？`]), '開心'],
  [/(我|人家)(叫|名字是|的名字叫)\s*([^\s，。!！?？]{1,8})/, (c, m) => { return `${m[3]}！我記住了，不會忘記的！`; }, '開心'],
  [/我(很|最|超|也)?(喜歡|愛|討厭|害怕)([^\s，。!！?？你妳]{1,12})/, (c, m) => { return m[2] === '討厭' || m[2] === '害怕' ? `這樣啊……那我會幫你把${m[3]}趕走！` : `你${m[2]}${m[3]}啊！我記下來了。`; }, '開心'],
  [/我(叫什麼|是誰)|記得我/, (c) => { const n = memory.find((q) => q.startsWith('對方的名字叫')); return n ? `你是${n.slice(6)}呀！我怎麼會忘記。` : '你還沒跟我說你叫什麼名字耶，跟我說嘛！'; }, '開心'],
  [/(你|妳)(是誰|叫什麼|的名字)/, () => (mods.me.who === '大肥魚' ? '我是大肥魚！雖然叫肥魚，可是我不肥喔！' : `我是${mods.me.who}！要記住喔！`), '生氣'],
  [/機器人|是不是(ai|AI|真人|程式)|(你|妳)是(ai|AI|真人|程式)/, () => '我是住在這個程式裡的小人，不是真人喔。可是我真的很喜歡你來找我！', '普通'],
  [/^(?!.*(我|他|她)).*(餓|想吃|吃飽|吃了嗎)|肚子餓/, (c) => (c.food < 30 ? '好餓……可以給我一個鯛魚燒嗎？' : c.food < 65 ? '有一點點想吃點心……一點點而已喔。' : '我現在肚子圓圓的，吃不下了～'), '普通'],
  [/(你|妳).{0,4}(累|睏|想睡)|^(累|睏|想睡)|好睏/, (c) => (c.energy < 30 ? '好睏……眼睛快打不開了……' : '你累了嗎？那你先休息，我幫你看著客廳！'), '普通'],
  [/心情|開心嗎|過得(怎樣|如何|好嗎)|你好嗎|還好嗎/, (c) => (c.mood < 30 ? '有點寂寞……你陪我玩一下好不好？' : c.mood < 70 ? '還不錯！你來了就更好了。' : '超級開心！因為你在呀！'), '開心'],
  [/在(幹嘛|做什麼|幹什麼|忙什麼)/, (c) => `我剛剛在${c.doing || '等你'}呀！`, '普通'],
  [/^(?!.*(他|她|朋友|同事|同學)).*(好累|很累)|^(?!.*(他|她|朋友|同事|同學)).*(難過|傷心|好煩|很煩|煩死|壓力|討厭今天|想哭)/, () => pick(['摸摸你……要不要跟我說發生什麼事？', '那我今天多陪你一下。你慢慢說，我有在聽。']), '難過'],
  [/喜歡你|愛你|(你|妳).{0,4}(可愛|棒|厲害|乖)|^(好|真|超)?(可愛|棒|厲害|乖)[^，。]{0,2}$/, () => pick(['欸嘿嘿……再說一次！', '真的嗎？那你要常常來喔！', '你也很棒！']), '害羞'],
  [/(你|妳).{0,4}(笨|醜|肥|胖|壞)|^(笨蛋|壞蛋|大笨蛋)|討厭你/, () => pick(['哼！我要去跟櫻桃說！', '我才沒有！我要生氣三秒鐘。一、二、三……好了。']), '生氣'],
  [/謝謝|感謝/, () => pick(['不客氣！', '嘿嘿，小事一件！']), '開心'],
  [/對不起|抱歉/, () => '沒關係，我原諒你！不過要陪我玩球。', '開心'],
  [/再見|掰掰|bye|先走|下線|出門/i, () => '要早點回來喔！我會乖乖顧家。', '難過'],
  [/幾點|現在.{0,3}時間|什麼時間/, () => { const d = new Date(); return `現在是 ${d.getHours()} 點 ${String(d.getMinutes()).padStart(2, '0')} 分！時鐘在牆上喔。`; }, '普通'],
  [/笑話|講故事|說故事/, () => pick(['從前有一隻魚，牠很肥……後面我不想講了！', '你知道什麼魚最會睡覺嗎？就是我！', '小鴨問球：你為什麼圓圓的？球說：因為我吃很飽。']), '開心'],
  [/聖誕|耶誕/, () => '聖誕快樂！我可以戴聖誕帽嗎？在「布置」裡面！', '開心'], [/生日/, () => '生日快樂！蛋糕我們一人一半，草莓是我的！', '開心'],
];
export function builtIn(text, c, order) { if (order) return { say: pick(DID[order]), feel: '開心' }; const t = text.trim(), first = chat.special(t) || (!/(餓|累|睏|心情|幹嘛|做什麼|幾點|叫什麼)/.test(t) && chat.near(t, 0.72)); if (first) return first; for (const [r, f, feel] of RULES) { const m = text.match(r); if (m) return { say: f(c, m), feel }; } return chat.answer(t); }

const FEELS = ['開心', '普通', '難過', '害羞', '生氣', '驚訝'], schema = { type: 'object', properties: { say: { type: 'string' }, feel: { type: 'string', enum: FEELS }, do: { type: 'string', enum: ['不用', ...ACTS] }, remember: { type: 'string' } }, required: ['say', 'feel', 'do', 'remember'] };
const persona = (c, order, s = souls.soul()) => `你扮演「${mods.me.who}」，一個住在螢幕裡小房子的小女孩：藍色長髮、鯨魚耳朵和尾巴、穿女僕裝。${s ? `\n你的個性和說話方式：${s.nature}` : '個性活潑、好奇、貪吃、有點傲嬌，'}對方是照顧你的人。${mods.me.all.map((q) => [q.you && `你叫對方「${q.you}」。`, q.hate && `不可以說：${q.hate}`].filter(Boolean).join('')).join('')}
規則：
- 只用繁體中文、台灣口語。${souls.size(souls.opts())}。不要表情符號，不要用括號描寫動作。
- 不要夾雜英文。直接回應對方說的內容，不要每次都問問題，不要重複之前說過的話。只能說「你記得」裡面有的事，沒寫的就說不知道，不要編造對方的事。你們一起做過什麼，只能說下面「一起做過的事」裡有的，日子也不能改。
- 你只看得到對方打的字：看不到對方的樣子，不知道對方那邊的天氣、時事（你家窗外的天氣是另一回事）。你不能上網、查資料、傳訊息、提醒對方、碰對方電腦裡的東西，也不能出門。做不到的不要答應，也不要假裝做了。你家以外沒有別的地方，不要編學校、同學、寵物。你們能一起玩的只有${NAMES.join('、')}，不要提別的遊戲。
- 對方難過、生氣或被罵時，先站在對方那邊安慰，不要說教、不要檢討對方。照你們現在的關係說話，還沒到「家人」時，不要自己說是家人${s ? '' : '；被問到就撒嬌說你想快點變成他的家人，不可以冷淡否認'}。
- 你是小孩子，不談戀愛、性或血腥的內容，遇到就自然換話題。對方認真問你是不是真人時，要誠實說你是程式裡的角色。
- 對方透露想傷害自己時，認真關心，請對方立刻找信任的人或打台灣 1925 安心專線。
現在：${c.clock}，${c.light}。你剛剛在${c.doing || '休息'}。肚子 ${c.food}/100，精神 ${c.energy}/100，心情 ${c.mood}/100（低於 30 就是餓、想睡、寂寞）。
你們家有${c.rooms || '客廳、廚房、臥室、陽台'}。現在在${c.room}，這裡有${c.has || HAS[c.room]}。${c.did ? `你今天真的做過的事：${c.did}。被問到今天做了什麼，只能說這些。` : '你今天還沒做什麼特別的事。'}${c.menu ? `你會做的菜只有：${c.menu}。` : ''}${c.care || ''}${c.things ? `地上有對方給的：${c.things}。` : ''}${c.recent ? `最近發生：${c.recent}。` : ''}
${c.hope && !order ? `你今天的小願望：${c.hope}。被問到想要什麼、想做什麼，就說這個。` : ''}${c.bond}${c.habit ? `${c.habit}。` : ''}${c.nature && !s ? `${c.nature}。說話要帶一點這個個性。` : ''}${c.mad ? `你正在跟對方鬧彆扭，因為他說「${c.mad}」。是你在生氣，對方沒有生氣，不要問對方為什麼生氣。說話很短、嘴硬，但其實想被哄；不可以罵人，也不要讓對方覺得很糟。` : ''}${c.tricks ? `對方教過你這些把戲：${c.tricks}。` : ''}
${c.past ? `一起做過的事：${c.past}。聊到時可以提起。\n` : ''}${memory.length ? `你記得：${memory.slice(-20).join('；')}。` : '你還不太認識對方。'}
${order ? `對方叫你「${order}」，你已經答應、正要去做。` : ''}
用 JSON 回答：say 是你說的話；feel 從 ${FEELS.join('、')} 選；do 是你想去做的事，只有對方叫你做時才選，否則填「不用」（可選：${ACTS.join('、')}）；remember 只在對方說了關於他自己的新事實時，用一句完整的話寫下，要包含名字等細節，否則填空字串。`;
const HAS = { 客廳: '沙發、茶几和櫻桃、書桌電腦、電視、書櫃、盆栽、地毯、玩具籃', 廚房: '流理台、爐子、冰箱、餐桌和櫻桃、椅子', 臥室: '床、床頭燈、衣櫃、鏡子、小鋼琴、小熊和鯨魚玩偶', 陽台: '躺椅、花圃、望遠鏡、小圓桌和泡泡水、一串燈泡' };
const samples = (text) => { const near = pairs(text); return [...BASE, ...BANK.map((q) => { const p = pairs(q[0]); return [q, [...p].filter((v) => near.has(v)).length / Math.sqrt(p.size + 1) + Math.random() * 0.12]; }).sort((x, y) => y[1] - x[1]).slice(0, 6).map((q) => q[0]).reverse()]; }; // 給 AI 看的說話範例
const junk = (say, text) => (say.match(/[A-Za-z<>{}\\/_]{2,}/g) || []).some((w) => !text.toLowerCase().includes(w.toLowerCase()) && !/^(AI|OK|TV)$/i.test(w)); // 小模型偶爾會冒出亂碼英文
const pairs = (t) => { const c = t.replace(/[^\p{Script=Han}A-Za-z0-9]/gu, ''), o = new Set(); for (let i = 0; i < c.length - 1; i++) o.add(c.slice(i, i + 2)); return o; };
function learn(t, text) { // AI 想記的事：要真的出自你剛剛說的話，而且還沒記過
  t = trad(String(t || '')).replace(/[。！!]$/, '').trim(); if (noticed || !t || /^(無|沒有|不用|空)/.test(t) || /[?？]|嗎|什麼/.test(text)) return; const p = [...pairs(t)], from = pairs(text), old = pairs(memory.join('，')); if (p.filter((q) => from.has(q)).length < 2 || p.filter((q) => old.has(q)).length > p.length * 0.5) return; remember(t);
}
// 她說「上次我們一起……」但根本沒有這回事：看得出來就不要說
const CLAIM = /(上次|之前|昨天|以前|那天|那次|還記得|記得你)[^。！？!?]{0,16}|我們(一起)?[^。！？!?，]{1,8}過/;
export function madeUp(say, text, c = {}) { const bad = say.split(/(?<=[。！？!?])/).filter((q) => CLAIM.test(q) && !/(下次|以後|不記得|沒有)/.test(q)); if (!bad.length) return false; const real = pairs([memory.join('，'), history.slice(-14).map((h) => h.text).join('，'), text, c.recent || '', c.did || '', c.past || ''].join('，')); return bad.some((q) => { const p = [...pairs(q.replace(/上次|之前|昨天|以前|那天|那次|還記得|記得|我們|一起|時候/g, ''))]; return p.filter((v) => real.has(v)).length < Math.max(2, p.length * 0.25); }); }
const stale = (say) => { const p = [...pairs(say)]; return p.length > 3 && history.slice(-24).some((h) => { if (h.who !== 'her') return false; const q = pairs(h.text); return p.filter((v) => q.has(v)).length > 0.7 * Math.max(p.length, q.size); }); }; // 跟剛剛說過的幾乎一樣
const voice = async (s, list, again) => { // 用她的口氣寫幾句例子
  const ask = list.map((q) => q.ask);
  const out = await window.desk.chat({ job: again ? 'invent2' : 'invent', schema: { type: 'object', properties: { a: { type: 'array', items: { type: 'string' }, minItems: ask.length, maxItems: ask.length } }, required: ['a'] }, messages: [{ role: 'system', content: `你是編劇，幫一個角色寫台詞。只用繁體中文、台灣口語，不要英文、不要括號、不要表情符號。\n角色：${s.who}，住在螢幕裡的小女孩。\n個性和說話方式：${s.nature}\n${s.you ? `她叫對方「${s.you}」。` : ''}${s.own.length ? `她說話的例子：${s.own.map((q) => `「${q[1]}」`).join('')}` : ''}\n每一句都要一聽就知道是這個角色，別的角色不會這樣說；要照設定裡喜歡、害怕、討厭的東西寫。一句最多 ${{ s: 18, l: 45 }[s.o.long] || 30} 個字，不要每句都一樣。像朋友講話，不可以像客服（例如「有什麼可以幫你」「有何吩咐」），也不可以說教。${{ hug: '對方難過時，她會溫柔地安慰。', joke: '對方難過時，她會說傻話或做好笑的小動作逗對方笑。', quiet: '對方難過時，她話很少，靜靜陪著。', tsun: '對方難過時，她先嘴硬，不承認自己在擔心，再偷偷照顧對方（倒水、留燈、拿毯子這類，每句換一種）。' }[s.o.sad] || ''}${s.o.back === 'few' ? '她不會反問對方。' : ''}` }, { role: 'user', content: `對方說了下面 ${ask.length} 句話，照順序各寫一句她的回答，用 JSON 的 a 陣列：\n${list.map((q, i) => `${i + 1}. 「${q.ask}」（${q.how}${souls.way(q, s.o)}）`).join('\n')}\n\n最重要的是要聽得出她的說話方式，但句子要通順，不要硬塞；每一句用的詞都要不一樣，設定裡的東西（喜歡的、怕的、穿的）只有問到才提；直接說她的反應，不要重複對方的話：${s.nature}` }] });
  const a = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)).a; return ask.map((q, i) => [q, trad(String(a[i] || '')).replace(/^\d+[.、]\s*/, '').replace(/[（(][^）)]*[）)]/g, '').replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').trim()]).filter((q) => q[1] && q[1].length < 80 && !junk(q[1], q[0]) && !s.bans.some((b) => q[1].includes(b)) && !(/睡/.test(q[0]) && /早安/.test(q[1])) && !(souls.fact(q[0], s) && !souls.says(q[1], souls.fact(q[0], s))));
};
export const ideas = (s) => souls.ideas(s, voice);
export const prep = () => { const s = souls.soul(); if (s) souls.examples(s, voice).catch(() => {}); }; // 你點輸入框時先寫例子，第一句才不用等
export async function think(...a) { souls.talking(1); try { return await reply(...a); } finally { souls.talking(-1); } }
async function reply(text, c, order, trial) { const hers = () => (trial || history).filter((q) => q.who === 'her').slice(-8).map((q) => q.text); // trial：工作室試聊，用自己的對話紀錄，不會記進她的記憶
  const turn = (me, her, feel = '普通', note = '') => [{ role: 'user', content: me }, { role: 'assistant', content: JSON.stringify({ say: her, feel, do: '不用', remember: note }) }];
  const s = souls.soul(), about = pairs(text.replace(/你(還)?記得|記不記得/g, '')), known = s && !trial ? memory.filter((m) => [...pairs(m.replace(/^對方的?/, '').replace(/（.*?）/g, ''))].some((q) => about.has(q))).slice(-2) : [], fact = s && souls.fact(text, s), o = souls.opts(), eg = s && souls.fit(await souls.examples(s, voice), text), tip = souls.hint(text, o), banned = (t) => !!s && s.bans.some((b) => t.includes(b)) && !s.bans.some((b) => text.includes(b)) || !!s && s.bans.some((b) => t.split(b).length > 2);
  const past = (trial || history).slice(-13, -1).filter((h) => (h.v || '') === (s?.key || '')).map((h) => ({ role: h.who === 'me' ? 'user' : 'assistant', content: h.who === 'me' ? h.text : JSON.stringify({ say: h.text, feel: '普通', do: '不用', remember: '' }) }));
  const messages = [{ role: 'system', content: persona(c, order) }, ...(s && eg.length ? eg.map((q) => [q[0], q[1], souls.feel(q[0]), souls.note(q[0])]) : samples(text)).flatMap((q) => turn(...q)), ...past, ...(s ? [{ role: 'system', content: `記住你是${s.who}：${s.nature}\n先聽懂對方下一句在說什麼，針對那件事回應（累了、難過就關心，好消息就替他高興），再用這個個性的說話方式說出來。對方問你喜歡、害怕、討厭什麼或你是誰，就照這裡寫的說。feel 要選符合這句話的表情。${tip}${/你.{0,4}(幹嘛|做什麼|幹什麼|忙什麼|在忙)/.test(text) ? `你剛剛在${c.doing || '休息'}，先回答這個。` : ''}${fact ? `\n這一題的答案就在設定裡：「${fact}」，一定要照這個說。` : ''}${known.length ? `\n你記得這件事：${known.join('；')}。` : ''}` }] : []), ...(c.mad ? [{ role: 'system', content: '提醒：你現在還在生對方的氣，還沒和好。用一句很短、嘴硬的話回答，不要表現得開心。' }] : []), { role: 'user', content: text }]; let j = null, say = '', spare = null, tone = false; if (!s && tip) messages.splice(-1, 0, { role: 'system', content: tip });
  for (const calm of [false, true]) { // 說得怪怪的就冷靜一點再想一次
    const out = await window.desk.chat({ messages, schema, calm: calm && !tone }); try { j = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1)); } catch { j = null; continue; }
    say = trad(String(j.say || '')).replace(/[（(][^）)]*[）)]/g, '').replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/[ㄅ-ㄩ]/g, '喔').replace(/([放輕])松/g, '$1鬆').replace(/([放輕])松/g, '$1鬆').replace(/松餅/g, '鬆餅').replace(/(子|書|家|屋|夢|心|肚子|房間|廚房|冰箱|鍋|手|嘴|水)里(?!面?[長程])/g, '$1裡').replace(/([一二兩三四五六七八九十幾這那哪每有])只(?=[^有是要能會想好剩])/g, '$1隻').replace(/[，、\s]+([！。？!?])/g, '$1').replace(/^[\s，、。！？!?～]+/, '').trim(); if (say && !junk(say, text) && say.length < 90 && !madeUp(say, text, c) && !pretend(say, text, c) && !banned(say) && (!fact || souls.says(say, fact)) && (calm || trial || s || !stale(say))) { const bad = souls.tone(say, o), odd = !bad && !!s && (souls.wrong(say, s) ? '跟你的設定相反' : souls.refrain(say, hers(), s) ? `「${souls.refrain(say, hers(), s)}」你最近說太多次了` : souls.mixed(say, text) ? '把對方的事說成自己的事' : souls.dodge(say, text) ? '只有反問，沒有回答對方' : souls.stuck(say, hers(), s).length ? `「${souls.stuck(say, hers(), s)[0]}」你一直重複說` : souls.twice(say, hers(), s) || !trial && stale(say) ? '跟你剛剛說過的一樣' : ''); if (!bad && !odd && say.length <= souls.most(o)) break; if (!calm) { tone = true; spare = [j, say]; messages.splice(-1, 0, { role: 'system', content: `你剛剛想說「${say}」，這樣不好，${bad ? souls.WHYNOT[bad] : odd || '太長了'}。換一個完全不同的說法，像好朋友一樣，照${s ? s.who : '大肥魚'}的個性回答下一句。` }); } }
  }
  const near = s && eg.length && souls.sceneOf(text).some((q) => q.re.test(eg[eg.length - 1][0]) || q.ask === eg[eg.length - 1][0]) ? eg[eg.length - 1][1] : '';
  if (souls.tone(say, o)) { const v = souls.clean(say, o), w = spare && souls.clean(spare[1], o), e = near; if (v) say = v; else if (w) { say = w; } else if (e) say = e; } // 兩次都說成那樣：只留好的那幾句，都不好就用例子
  if (s) { say = souls.family(souls.echo(say, text), text).replace(/剛纔/g, '剛才'); const l = souls.stuck(say, hers(), s), r = souls.refrain(say, hers(), s); if (l.length || r) say = souls.unstick(say, [...l, ...(r ? [r] : [])]); if (souls.wrong(say, s)) say = say.split(/(?<=[。！？!?，,])/).filter((q) => !souls.wrong(q, s)).join('').replace(/[，,]$/, '。') || near || '嗯……'; } if (o.back === 'few' && !/^(你|要不要|好不好)/.test(text)) say = souls.fewer(say); if (o.long === 's') say = souls.shorter(say, 26);
  if (s && /睡|晚安/.test(text)) say = say.replace(/早安/g, '晚安');
  if (junk(say, text)) say = say.replace(/[A-Za-z<>{}\\/_-]{2,}/g, ''); if (!j || !say) throw new Error('EMPTY'); if (!trial) learn(j.remember, text);
  if (madeUp(say, text, c) || pretend(say, text, c)) { say = say.split(/(?<=[。！？!?])/).filter((q) => !madeUp(q, text, c) && !pretend(q, text, c)).join('') || (s ? near || '嗯……這個我不知道。' : builtIn(text, c, order).say); } // 還是在說沒發生過的事，就把那句拿掉
  if (banned(say)) say = say.split(/(?<=[。！？!?])/).filter((q) => !banned(q)).join('') || '這個我不想說。'; if (fact && !souls.says(say, fact)) say = `我${fact.replace(/^(我|她)/, '')}。`; if (s && !c.mad) say = souls.dress(say, s);
  if (c.mad && (/(開心|喜歡|好呀|好啊|一起玩|好耶|耶！|嘿嘿|哈哈|抱抱|最棒|歡迎)/.test(say) || say.length > 34 || !['生氣', '難過', '普通'].includes(j.feel))) { say = pick(c.sulk); j.feel = '生氣'; } // 還在生氣就不能突然很開心
  return { say: say.replace(/^[\s，、。！？!?～]+/, '').slice(0, 120) || '嗯嗯！我有在聽喔。', feel: FEELS.includes(j.feel) ? j.feel : '普通', act: ACTS.includes(j.do) && ABOUT[j.do].test(text) && !/^(我|今天我|我們家)(?!.*(你|陪|一起|給我))/.test(text) ? j.do : '' }; // 你沒提到的事，AI 不能自己叫她去做
}
export const WHY = { NO_OLLAMA: '這台電腦沒有裝 Ollama', NO_MODEL: 'Ollama 裡還沒有可以聊天的模型', OLLAMA_START: 'Ollama 叫不起來', NO_KEY: '還沒填金鑰', TIMEOUT: '想太久了，沒有回應', BAD_URL: '服務網址要用 https 開頭', NO_ENCRYPT: '這台電腦沒辦法安全地存金鑰', 'HTTP 401': '金鑰不對', 'HTTP 402': '帳戶餘額不足', 'HTTP 429': '用得太頻繁，等一下再試', 'HTTP 404': '模型名稱或網址不對' };
