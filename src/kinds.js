// 工作室能做的東西。每一種有哪些格子都寫在這張表：編輯畫面照著它長出來，讀別人的作品時也照著它檢查
// 作品檔只有文字、圖片、聲音和 3D 模型，沒有程式。不認得的、太大的、格式不對的一律丟掉
import { MOVES, LIBRARY, cleanFrames } from './moves.js'; import { FOOT } from './foot.js';
export const BASES = ['客廳', '廚房', '臥室', '陽台'], FEELS = ['開心', '普通', '難過', '害羞', '生氣', '驚訝'], TIMES = ['白天', '傍晚', '晚上', '深夜'], SKIES = ['晴', '下雨', '打雷', '下雪'], SEASONS = ['春天', '夏天', '秋天', '冬天'];
export const PLACES = ['螢幕前', '窗戶', '門口', '沙發', '茶几', '書桌', '書櫃', '電視', '地毯', '盆栽', '玩具籃', '餐桌', '流理台', '爐子', '冰箱', '床', '鋼琴', '鏡子', '衣櫃', '玩偶', '躺椅', '花圃', '望遠鏡', '小圓桌', '欄杆'];
export const doable = () => [...Object.keys(MOVES), ...Object.keys(LIBRARY)];
// 造型可以換掉的圖：分成幾組，一組可以一起調色
export const PARTS = {
  頭髮: { hair_left: '左邊頭髮', hair_right: '右邊頭髮', hair_middle: '脖子後面', hair_down: '背面長髮', head_back: '後腦', bangs: '瀏海', ahoge: '呆毛', brow: '眉毛', side_hair: '側面長髮', side_head: '側面後腦', side_bangs: '側面瀏海' },
  臉: { face: '臉', face_puff: '鼓臉', side_face: '側臉', hand: '手' },
  眼睛: { eye: '眼珠', eye_light: '眼睛亮點', eye_star: '眼睛星星', eye_happy: '笑瞇眼', eye_squeeze: '用力閉眼', lash_open: '睫毛', lash_closed: '閉眼' },
  嘴巴: { mouth_flat: '平的', mouth_smile: '微笑', mouth_big: '大笑', mouth_o: '哦', mouth_cat: '貓嘴', mouth_pout: '嘟嘴', mouth_chew: '嚼', mouth_yawn: '打哈欠' },
  耳朵尾巴: { ear: '耳朵', tail: '尾巴' },
  頭飾: { headband: '髮箍', bow: '蝴蝶結', side_band: '側面髮箍' },
  衣服: { torso: '上身', skirt: '裙子', arm: '袖子', side_body: '側面上身', side_skirt: '側面裙子', side_apron: '側面圍裙' },
  鞋子: { foot_left: '左腳', foot_right: '右腳', foot_sit: '坐著的腳', side_foot: '側面的腳' },
  其他: { blanket: '棉被' },
};
export const PART = Object.assign({}, ...Object.values(PARTS));
export const SHAPES = { 方塊: 'box', 圓角方塊: 'round', 球: 'ball', 圓柱: 'pipe', 圓錐: 'cone', 圓環: 'ring', 半球: 'dome', 斜坡: 'wedge', 圓盤: 'disc', 三角柱: 'prism', 星星: 'star', 愛心: 'heart', 平面圖: 'card' };
export const STUFF = { 霧面: { rough: 0.85 }, 亮面: { rough: 0.25 }, 金屬: { rough: 0.3, metal: 0.9 }, 布: { rough: 1, soft: true }, 發光: { rough: 0.6, glow: true }, 玻璃: { glass: true }, 鏡子: { rough: 0.35, mirror: true } };
export const PIECES = Object.fromEntries(Object.entries(FOOT).map(([k, l]) => [k, [...l.map((q) => q[0]).filter((n) => !/^櫻桃碗|^排油煙機/.test(n) || k === '客廳'), ...({ 客廳: ['地毯', '時鐘'] }[k] || [])]])); // 可以搬到別間的家具
const piece = (v) => { const [k, n] = String(v || '').split('/'); return PIECES[k]?.includes(n); };
const T = (t, label, o = {}) => ({ t, label, ...o }), num = (label, d, min, max, step, o) => T('num', label, { d, min, max, step, ...o }), pick = (label, of, o) => T('pick', label, { of, d: Array.isArray(of[0]) ? of[0][0] : of[0], ...o }), lines = (label, o) => T('lines', label, { max: 40, ...o }), feel = pick('表情', FEELS), move = T('move', '她做的動作', { tip: '可以不選' });
const WHERE = T('many', '在哪個房間', { rooms: true, tip: '都不選就是全部' });
// 她會做的事 → 要用到的家具
export const DOES = { 看書: ['書櫃'], 跳舞: ['地毯'], 看電視: ['電視'], 用電腦: ['書桌'], 玩球: ['玩具籃'], 澆花: ['盆栽', '花圃'], 做菜: ['爐子'], 喝水: ['流理台'], 開冰箱: ['冰箱'], 彈琴: ['鋼琴'], 照鏡子: ['鏡子'], 抱玩偶: ['玩偶'], 換衣服: ['衣櫃'], 看望遠鏡: ['望遠鏡'], 吹泡泡: ['小圓桌'], 曬太陽: ['躺椅'], 打瞌睡: ['椅子'] }, DAILY = { 睡午覺: ['床', '沙發', '躺椅', '椅子'], 吃櫻桃: ['茶几', '餐桌'], ...DOES };
const oclock = (h) => `${h < 5 ? '凌晨' : h < 12 ? '早上' : h < 13 ? '中午' : h < 18 ? '下午' : '晚上'} ${Math.floor(h > 12.5 ? h - 12 : h) || 12} 點${h % 1 ? '半' : ''}`, hours = (l) => l.map((h) => [String(h), oclock(h)]);
// name 每一種都有。group：在「加東西」裡放哪一區
export const KINDS = {
  thing: { name: '東西', group: '給她的', tip: '丟給她玩、給她吃的東西', f: { img: T('img', '圖片', { w: 512, h: 512, need: true }), type: pick('她會怎麼用', [['吃', '吃掉'], ['玩', '頂在頭上玩'], ['抱', '抱在懷裡'], ['讀', '打開來讀'], ['看', '拿著看']]), size: num('大小', 0.125, 0.05, 0.4, 0.005), say: lines('拿到時說', { ph: '一行一句，她會挑一句說' }), feel, move, food: num('能吃多飽', 30, 0, 100, 5, { when: { type: ['吃'] } }), mood: num('多開心', 8, 0, 40, 1) } },
  dish: { name: '料理', group: '給她的', tip: '她會做的菜，可以叫她做給你吃', f: { img: T('img', '做好的樣子', { w: 512, h: 512, need: true }), pan: T('img', '在鍋子裡的樣子', { w: 512, h: 512, tip: '不放就用做好的樣子' }), way: pick('怎麼做', [['炒', '炒：甩鍋'], ['煎', '煎：打蛋再翻面'], ['煮', '煮：攪拌、試喝'], ['烤', '烤：打奶油、等烤箱']]), call: T('words', '別的叫法', { ph: '例如：珍奶、奶茶' }), say: T('list', '做的時候說', { max: 5, of: { at: num('第幾秒', 1, 0, 14, 0.5), text: T('text', '說什麼', { max: 40 }) } }), note: T('text', '做完的感想', { max: 60 }) } },
  wear: { name: '配件', group: '她的樣子', tip: '帽子、眼鏡、髮飾', f: { img: T('img', '圖片', { w: 640, h: 512, need: true }), box: T('box', '戴在哪裡', { d: [300, 60, 400, 220], tip: '在中間的圖上直接拖；拉右下角改大小' }), low: T('bool', '戴在瀏海下面（眼鏡、口罩）') } },
  dress: { name: '衣服顏色', group: '她的樣子', tip: '把衣服換成你調的顏色', f: { hue: num('顏色', 340, 0, 360, 1, { hue: true }), up: num('亮一點', 0.3, 0, 0.6, 0.01), sat: num('鮮豔', 1, 0, 1.6, 0.01) } },
  skin: { name: '造型', group: '她的樣子', tip: '頭髮、眼睛、衣服、鞋子全部重畫', f: { tint: T('tint', '整組調色'), parts: T('parts', '一張一張重畫') } },
  voice: { name: '叫聲', group: '她的樣子', tip: '調出她的 deep deep', f: { f: num('音高', 430, 150, 1100, 5), v1: num('嘴巴張多大', 430, 200, 1100, 10), v2: num('明亮', 2500, 1200, 4200, 20), v3: num('尖細', 3500, 2400, 5200, 20), vib: num('抖音', 9, 0, 60, 1), gain: num('大小聲', 0.8, 0.2, 2.4, 0.05), wave: pick('聲音的質感', [['sawtooth', '柔柔的'], ['square', '機器人'], ['triangle', '悶悶的'], ['sine', '像吹口哨']]), sound: T('sound', '或是用你自己的聲音檔', { tip: '一小聲就好，例如一聲「喵」。她說話時會照句子長短重複播' }) } },
  move: { name: '動作', group: '她會做的', tip: '一格一格擺姿勢，做成新動作', f: { words: T('words', '你怎麼叫她做', { ph: '例如：變身、超人' }), frames: T('frames', '姿勢', { need: true }), say: T('text', '做的時候說', { max: 40 }), face: T('bool', '出現在「做事」的按鈕', { d: true }) } },
  habit: { name: '作息和習慣', group: '她會做的', tip: '幾點睡、最愛做什麼、每天固定做的事', f: { bed: pick('幾點睡', [['', '照原本的'], ...hours([19, 20, 21, 22, 23, 0, 1, 2, 3])]), up: pick('幾點起床', [['', '睡飽就起來'], ...hours([5, 6, 7, 8, 9, 10, 11, 12, 13])]), like: T('many', '最愛做的事', { of: Object.keys(DOES), tip: '沒事的時候會更常做。家具在別的房間的，要到那一間才做得到' }), dont: T('many', '不做的事', { of: Object.keys(DOES), tip: '她不會自己去做。你叫她做，她還是會做' }), daily: T('list', '每天固定做的事', { max: 8, min: 0, add: '加一個時間', of: { at: pick('幾點', hours(Array.from({ length: 48 }, (_, i) => i / 2)), { d: '15' }), act: pick('做什麼', Object.keys(DAILY)), say: T('text', '開始時說', { max: 40, ph: '可以不寫' }) } }), pace: pick('一件事做多久', [['', '普通'], ['慢', '慢慢來'], ['快', '一直換']]), knock: pick('多久沒理她會來找你', [['', '普通，約 3 分鐘'], ['常', '很快，約 1 分半'], ['少', '很久，約 10 分鐘'], ['不', '不會來找']]) } },
  talk: { name: '回話', group: '她會說的', tip: '你說什麼，她就回什麼', f: { hear: T('words', '你說的話裡有', { need: true, ph: '例如：晚餐、吃什麼' }), exact: T('bool', '要整句一樣才算'), say: lines('她回', { need: true, ph: '一行一句，她會輪流說' }), feel, move } },
  murmur: { name: '自言自語', group: '她會說的', tip: '她沒事時會自己說的話', f: { say: lines('她會說', { need: true, max: 80 }), room: pick('在哪個房間', ['', ...BASES], { rooms: true, any: '都可以' }), when: pick('什麼時候', [['', '都可以'], ['d', '白天'], ['n', '晚上'], ['h', '肚子餓'], ['s', '想睡'], ['b', '心情不好']]) } },
  persona: { name: '個性', group: '她會說的', tip: '她叫什麼名字、是怎樣的人', f: { who: T('text', '她的名字', { max: 10, ph: '不填就是大肥魚' }), you: T('text', '她怎麼叫你', { max: 10, ph: '例如：把拔、主人、學長' }), nature: T('area', '她是怎樣的人', { max: 400, ph: '例如：住在海底的公主，說話很有禮貌，最怕打雷，最喜歡蒐集貝殼。' }), tail: T('text', '口頭禪', { max: 12, ph: '例如：的說、喵' }), often: num('多常說口頭禪', 0.4, 0, 1, 0.1), eg: T('area', '說話的例子', { max: 700, ph: '你：今天好累\n她：哼，那你去躺著啊。……毯子在沙發上。' }), long: pick('話多長', [['', '普通'], ['s', '短'], ['l', '長一點']]), sad: pick('你難過時', [['', '照她的個性'], ['hug', '安慰你'], ['joke', '逗你笑'], ['quiet', '靜靜陪你'], ['tsun', '嘴硬但關心']]), back: pick('會不會反問你', [['', '普通'], ['few', '很少'], ['many', '常常']]), avoid: T('many', '要避開的口氣', { of: ['客服腔', '說教', '太客氣'], d: ['客服腔', '說教'], tip: '選了就會抓：她說出這種話，會重想一次再說。改了上面這些，AI 寫過的例子也會重寫' }), hello: lines('打開時說', { max: 20 }), hate: T('area', '不可以說的話', { max: 160, ph: '例如：不要提到考試' }) } },
  quiz: { name: '問答和謎語', group: '她會說的', tip: '她會拿來問你', f: { ask: T('text', '她問', { max: 80, need: true }), riddle: T('bool', '有正確答案（會放進「猜謎語」）'), a: T('list', '答案', { max: 4, min: 2, of: { t: T('text', '答案', { max: 14 }), say: T('text', '選了之後她說', { max: 60 }), ok: T('bool', '這個是對的') } }) } },
  event: { name: '事件和劇情', group: '發生的事', tip: '一步一步排出一段故事，可以分支', f: { how: pick('怎麼開始', [['auto', '她沒事時自己發生'], ['word', '你說了某句話'], ['button', '按「做事」裡的按鈕'], ['open', '打開程式的時候']]), words: T('words', '你說的話裡有', { when: { how: ['word'] } }), often: pick('多常發生', [[1, '偶爾'], [2, '常常'], [4, '很常']], { when: { how: ['auto'] } }), once: T('bool', '只發生一次'), rooms: WHERE, time: T('many', '什麼時候', { of: TIMES, tip: '都不選就是全部' }), sky: T('many', '什麼天氣', { of: SKIES, tip: '都不選就是全部' }), steps: T('steps', '故事', { need: true }) } },
  hope: { name: '小願望', group: '發生的事', tip: '她每天會許的願望', f: { want: T('text', '她想要', { max: 24, need: true, ph: '例如：想聽你唱歌' }), how: T('text', '怎麼做到', { max: 40, ph: '例如：跟她說「我唱給你聽」' }), by: pick('做了什麼就算', [['說', '你說了某些字'], ['給', '給她某樣東西'], ['玩', '玩了某個遊戲'], ['做', '叫她做某件事'], ['看', '看完一個劇情']]), key: T('words', '那是什麼', { need: true, ph: '例如：唱給你聽' }) } },
  feast: { name: '節日', group: '發生的事', tip: '自己的節日，那天會布置、會慶祝', f: { dates: T('dates', '哪一天', { need: true }), early: num('提早幾天布置', 3, 0, 14, 1), say: T('text', '當天她說', { max: 60 }), flag: T('text', '旗子上的字', { max: 10, ph: '例如：入學快樂' }), colors: T('colors', '旗子的顏色', { d: ['#e2688a', '#f0a63a', '#5fae7a', '#5a86c8'], max: 6 }), lines: lines('看到布置時說', { max: 10 }), pic: T('img', '掛在牆上的圖', { w: 512, h: 512 }), model: T('ref', '擺出來的 3D 擺設', { kind: 'model' }), gift: T('text', '她想要的禮物', { max: 12, ph: '東西的名字，例如：草莓蛋糕' }), hat: T('text', '她那天戴的配件', { max: 12, ph: '配件的名字，例如：聖誕帽' }) } },
  draw: { name: '你畫我猜', group: '發生的事', tip: '教她認一種新的圖', f: { color: T('color', '她畫的顏色', { d: '#4f82cc' }), strokes: T('strokes', '畫幾個樣子', { need: true, tip: '同一種東西畫兩三個不同的樣子，她會更容易猜到' }) } },
  map: { name: '家的地圖', group: '家裡', tip: '像畫平面圖一樣，把房間一間一間接起來', f: { plan: T('plan', '平面圖'), start: pick('打開程式時，她在哪一間', ['', ...BASES], { rooms: true, any: '上次在的那一間' }) } },
  room: { name: '房間', group: '家裡', tip: '改原本的房間，或蓋一間新的', f: { own: pick('要做什麼', [['', '改原本的房間'], ['1', '蓋一間新的房間']]), base: pick('哪一間', BASES, { tip: '新房間會先放這一間的家具，不要的再拿走' }), layout: T('layout', '擺設'), shell: T('shell', '大小和窗戶'), time: pick('這間的時間', [['', '跟平常一樣'], ...TIMES]), sky: pick('這間的窗外', [['', '跟平常一樣'], ...SKIES]), mark: T('color', '在地圖上的顏色', { d: '#a9cdbb', tip: '沒有改過就用牆壁的顏色' }), light: T('color', '燈光的顏色', { d: '#ffffff' }), bright: num('亮度', 1, 0.4, 1.7, 0.05), air: pick('空中飄著', [['', '沒有'], '泡泡', '花瓣', '落葉', '雪花', '星星', '螢火蟲', '愛心', '音符']), play: T('many', '在這間可以玩的', { of: ['游泳', '照顧花園', '數星星', '泡茶', '做棉花糖', '找寶藏', '念故事'], tip: '「做事」會多出按鈕，她沒事也會自己玩。叫她「去游泳」也可以' }), tune: T('ref', '在這間播的音樂', { kind: 'music' }), hat: T('text', '進來時戴上', { max: 12, ph: '配件的名字，例如：睡帽' }), enter: T('move', '進來時做的動作', { tip: '可以不選' }), call: T('words', '別的叫法', { when: { own: ['1'] }, ph: '例如：祕密基地' }), say: lines('進來時說', { max: 10, when: { own: ['1'] } }) } },
  model: { name: '3D 擺設', group: '家裡', tip: '用積木拼家具，或放你在 Blender 做的模型', f: { blocks: T('blocks', '積木'), glb: T('glb', '或放一個 3D 模型檔', { tip: '.glb 檔，Blender 可以匯出。太大或太小會先調成 60 公分，再用下面的拉桿改' }), scale: num('整個放大縮小', 1, 0.1, 5, 0.05), act: pick('她會怎麼用', [['', '只是擺著'], ['旁', '走到旁邊'], ['坐', '坐上去'], ['躺', '躺上去'], ['站', '站上去']]), label: T('text', '按鈕上寫什麼', { max: 8, ph: '例如：溜滑梯' }), move, say: lines('用的時候說', { max: 10 }), light: T('bool', '晚上會亮'), glow: T('color', '燈光的顏色', { d: '#ffb56c', when: { light: [true] } }) } },
  view: { name: '窗外風景', group: '家裡', tip: '窗戶外面換成你的圖', f: { img: T('img', '白天的風景', { w: 1600, h: 1000, need: true, photo: true }), night: T('img', '晚上的風景', { w: 1600, h: 1000, photo: true, tip: '不放就把白天的變暗' }), rooms: WHERE, zoom: num('大小', 1, 0.5, 2.5, 0.05), up: num('上下', 0, -1, 1, 0.02), keep: T('bool', '保留四季的花瓣和落葉') } },
  tv: { name: '電視節目', group: '家裡', tip: '她看電視時會演', f: { imgs: T('imgs', '畫面', { w: 768, h: 432, max: 30, need: true, photo: true, tip: '照順序一張一張播。放得夠快就會變成動畫' }), sec: num('一張幾秒', 2, 0.1, 10, 0.1), title: T('text', '跑馬燈', { max: 40 }), say: lines('看的時候說', { max: 10 }) } },
  music: { name: '音樂', group: '家裡', tip: '自己編背景音樂，或放音樂檔', f: { sound: T('sound', '音樂檔', { big: true, tip: '不放檔案就播下面你編的' }), tempo: num('速度', 100, 50, 200, 2), tone: pick('音色', [['box', '音樂盒'], ['piano', '鋼琴'], ['flute', '笛子'], ['chip', '紅白機'], ['bass', '低音']]), notes: T('notes', '旋律'), when: pick('什麼時候播', [['', '都可以'], ['day', '白天'], ['night', '晚上']]) } },
  theme: { name: '面板樣子', group: '家裡', tip: '左邊面板的顏色和字', f: { paper: T('color', '最底下', { d: '#dde5dc' }), sheet: T('color', '面板', { d: '#ebf0e8' }), ink: T('color', '字和按鈕', { d: '#22332c' }), soft: T('color', '淡淡的字', { d: '#587065' }), line: T('color', '框線', { d: '#a9bbaf' }), wood: T('color', '電視框', { d: '#7a4f30' }), round: num('圓角', 10, 0, 28, 1), font: pick('字體', [['', '原本的'], ['kai', '標楷體'], ['round', '圓一點'], ['ming', '明體']]), back: T('img', '底圖', { w: 1600, h: 1000, photo: true }) } },
};
// 劇情的步驟
export const STEPS = {
  說: { name: '她說', f: { text: T('text', '說什麼', { max: 80 }), feel } },
  動: { name: '她做動作', f: { move: T('move', '哪個動作') } },
  走: { name: '她走到', f: { place: pick('哪裡', PLACES, { models: true }) } },
  問: { name: '她問你，讓你選', f: { text: T('text', '問什麼', { max: 80 }), opts: T('list', '選項', { max: 4, min: 1, of: { t: T('text', '按鈕', { max: 14 }), say: T('text', '她說', { max: 60 }), go: T('go', '然後') } }) } },
  等: { name: '等一下', f: { sec: num('幾秒', 2, 0.5, 30, 0.5) } },
  給: { name: '東西掉下來', f: { thing: T('thing', '哪個東西') } },
  圖: { name: '拿一張圖給你看', f: { img: T('img', '圖片', { w: 800, h: 600, photo: true }) } },
  聲: { name: '播聲音', f: { sound: T('sound', '聲音檔') } },
  天: { name: '換天氣', f: { sky: pick('變成', [['', '自動'], ...SKIES.map((q) => [q, q])]) } },
  時: { name: '換時間', f: { time: pick('變成', [['', '自動'], ...TIMES.map((q) => [q, q])]) } },
  心: { name: '心情變化', f: { mood: num('加多少', 10, -30, 30, 1) } },
  記: { name: '記住一件事', f: { key: T('text', '記什麼', { max: 16, ph: '例如：選了貓咪' }) } },
  如: { name: '如果記得，就跳過去', f: { key: T('text', '記得什麼', { max: 16 }), go: T('go', '就去') } },
  段: { name: '段落的名字', f: { label: T('text', '名字', { max: 10, ph: '給「跳到」用' }) } },
  跳: { name: '跳到', f: { go: T('go', '哪一段') } },
  日: { name: '寫進日記', f: { text: T('text', '寫什麼', { max: 80 }) } },
  完: { name: '故事結束', f: {} },
};

// ---------- 檢查 ----------
const MB = 1048576, str = (v, n) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').slice(0, n), clamp = (v, a, b, d) => (v !== null && v !== '' && Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d), r3 = (v) => Math.round(v * 1000) / 1000;
const data = (v, re, max) => (typeof v === 'string' && v.length < max && re.test(v.slice(0, 60)) && /^[A-Za-z0-9+/=]*$/.test(v.slice(v.indexOf(',') + 1)) ? v : ''), IMG = /^data:image\/(png|jpeg|webp);base64,/, SND = /^data:audio\/[\w.+-]{1,20};base64,/, GLB = /^data:model\/gltf-binary;base64,/;
export const isImg = (v) => !!data(v, IMG, 6 * MB), HEX = /^#[0-9a-f]{6}$/i, id = (v) => (/^[a-z0-9]{6,24}$/.test(v) ? v : ''), newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (q) => 'abcdefghijkmnpqrstuvwxyz23456789'[q % 32]).join('');
const xyz = (v, a, b, d) => [0, 1, 2].map((i) => r3(clamp(v?.[i], a, b, d[i])));
export const cleanBlock = (b) => ({ f: b?.f in SHAPES ? b.f : '方塊', p: xyz(b?.p, -4, 4, [0, 0.1, 0]), r: xyz(b?.r, -360, 360, [0, 0, 0]), s: xyz(b?.s, 0.005, 5, [0.2, 0.2, 0.2]), c: HEX.test(b?.c) ? b.c : '#c98a5a', m: b?.m in STUFF ? b.m : '霧面', ...(data(b?.img, IMG, 3 * MB) ? { img: b.img } : {}) });
export const cleanLayout = (v) => { v = v && typeof v === 'object' ? v : {}; const key = (k) => str(k, 40), o = { hide: (Array.isArray(v.hide) ? v.hide : []).slice(0, 60).map(key).filter(Boolean), move: {}, paint: {}, put: [] };
  for (const [k, q] of Object.entries(v.move || {}).slice(0, 60)) if (Array.isArray(q)) o.move[key(k)] = [r3(clamp(q[0], -5, 5, 0)), r3(clamp(q[1], -1, 3, 0)), r3(clamp(q[2], -5, 5, 0)), r3(clamp(q[3], -360, 360, 0)), r3(clamp(q[4], 0.2, 4, 1))];
  for (const [k, q] of Object.entries(v.paint || {}).slice(0, 300)) { const c = HEX.test(q?.c) ? q.c : '', img = data(q?.img, IMG, 3 * MB); if (c || img) o.paint[key(k)] = { ...(c ? { c } : {}), ...(img ? { img, rep: r3(clamp(q.rep, 0.05, 6, 1)) } : {}) }; }
  for (const q of (Array.isArray(v.put) ? v.put : []).slice(0, 60)) if (id(q?.m) || piece(q?.f)) o.put.push({ ...(piece(q.f) ? { f: q.f } : { m: q.m }), p: xyz(q.p, -8, 8, [0, 0, -2]), r: r3(clamp(q.r, -360, 360, 0)), s: r3(clamp(q.s, 0.1, 6, 1)) }); return o; };
const WALLS = ['b', 'l', 'r'], fill = (w) => Math.min(5.8, Math.max(2.4, w / 1.3939)); export const high = (w, h) => r3(h ? Math.min(fill(w) * 1.35, 5.8, Math.max(fill(w) * 0.74, 2.4, h)) : fill(w)); // 高度：0 是跟著寬度走，畫面剛好填滿；太扁或太高會調回來
export const cleanShell = (v) => { v = v && typeof v === 'object' ? v : {}; const w = r3(clamp(v.w, 3, 8, 4.6)), d = r3(clamp(v.d, 2.6, 7, 4.4)), h = v.h ? high(w, r3(clamp(v.h, 2.4, 5.8, 0))) : 0, H = high(w, h), win = (Array.isArray(v.win) ? v.win : [{ s: 'b', x: -0.72, y: 1.92, w: 1.87, h: 1.34, k: '格子' }]).slice(0, 6).map((q) => { const s = WALLS.includes(q?.s) ? q.s : 'b', len = s === 'b' ? w : d, a = r3(clamp(q?.w, 0.3, len - 0.4, 1.2)), b = r3(clamp(q?.h, 0.3, H - 0.35, 1.2)); return { s, w: a, h: b, x: r3(clamp(q?.x, -len / 2 + a / 2 + 0.12, len / 2 - a / 2 - 0.12, 0)), y: r3(clamp(q?.y, b / 2 + 0.16, H - b / 2 - 0.14, 1.9)), k: ['格子', '一片', '直條', '圓窗', '拱窗'].includes(q?.k) ? q.k : '格子', c: HEX.test(q?.c) ? q.c : '' }; }); return { on: v.on === true, w, d, h, win }; };
export const cleanPlan = (v) => { v = v && typeof v === 'object' ? v : {}; const key = (k) => (BASES.includes(k) ? k : id(k)), end = (e) => (Array.isArray(e) && key(e[0]) && ['l', 'r', 'b', 'f'].includes(e[1]) ? [key(e[0]), e[1], r3(clamp(e[2], 0.5, 8, 1.05))] : null), at = {}; for (const [k, q] of Object.entries(v.at && typeof v.at === 'object' ? v.at : {}).slice(0, 40)) if (key(k) && Array.isArray(q)) at[key(k)] = [r3(clamp(q[0], -80, 80, 0)), r3(clamp(q[1], -80, 80, 0)), Math.round(clamp(q[2], 0, 4, 1))];
  return { at, doors: (Array.isArray(v.doors) ? v.doors : []).slice(0, 80).map((q) => ({ a: end(q?.a), b: end(q?.b), c: HEX.test(q?.c) ? q.c : '#2f5a66', k: ['方格', '直條', '圓窗', '愛心', '星星', '素面'].includes(q?.k) ? q.k : '方格', ...(q?.st ? { st: 1 } : {}) })).filter((q) => q.a) }; };
export function clean1(spec, v) { // 一格一格檢查
  switch (spec.t) {
    case 'text': return str(v, spec.max || 40).replace(/\n/g, ' ').trim(); case 'area': return str(v, spec.max || 400).trim();
    case 'num': return r3(clamp(v, spec.min, spec.max, spec.d)); case 'bool': return v === undefined ? !!spec.d : v === true;
    case 'pick': { const of = spec.of.map((q) => (Array.isArray(q) ? q[0] : q)); return of.includes(v) ? v : (spec.rooms || spec.models) && typeof v === 'string' && v ? str(v, 20) : spec.d; }
    case 'many': return (Array.isArray(v) ? v : v === undefined && spec.d ? spec.d : []).map((q) => str(q, 20)).filter((q) => q && (spec.rooms || spec.of.includes(q))).slice(0, 20);
    case 'color': return HEX.test(v) ? v : spec.d; case 'colors': { const l = (Array.isArray(v) ? v : spec.d).filter((q) => HEX.test(q)).slice(0, spec.max); return l.length ? l : [...spec.d]; }
    case 'lines': return (Array.isArray(v) ? v : []).map((q) => str(q, 90).replace(/\n/g, ' ').trim()).filter(Boolean).slice(0, spec.max); case 'words': return [...new Set((Array.isArray(v) ? v : []).map((q) => str(q, 20).replace(/\s/g, '')).filter(Boolean))].slice(0, 24);
    case 'img': return data(v, IMG, (spec.photo ? 6 : 4) * MB); case 'imgs': return (Array.isArray(v) ? v : []).map((q) => data(q, IMG, 3 * MB)).filter(Boolean).slice(0, spec.max); case 'sound': return data(v, SND, (spec.big ? 28 : 4) * MB); case 'glb': return data(v, GLB, 28 * MB);
    case 'move': return str(v, 12).trim(); case 'thing': case 'go': return str(v, 20).trim(); case 'ref': return id(v);
    case 'box': return [clamp(v?.[0], -200, 980, spec.d[0]), clamp(v?.[1], -200, 900, spec.d[1]), clamp(v?.[2], 20, 1200, spec.d[2]), clamp(v?.[3], 20, 1200, spec.d[3])].map(Math.round);
    case 'frames': return cleanFrames(v); case 'blocks': return (Array.isArray(v) ? v : []).slice(0, 200).map(cleanBlock); case 'layout': return cleanLayout(v); case 'shell': return cleanShell(v); case 'plan': return cleanPlan(v);
    case 'tint': { const o = {}; for (const g in PARTS) { const q = v?.[g]; if (q && typeof q === 'object') { const t = { h: clamp(q.h, -180, 180, 0), s: clamp(q.s, 0, 2, 1), l: clamp(q.l, -0.5, 0.5, 0) }; if (t.h || t.s !== 1 || t.l) o[g] = t; } } return o; }
    case 'parts': { const o = {}; for (const n in PART) { const q = data(v?.[n], IMG, 3 * MB); if (q) o[n] = q; } return o; }
    case 'dates': return (Array.isArray(v) ? v : []).slice(0, 12).map((q) => ({ cal: q?.cal === '農曆' ? '農曆' : '國曆', m: Math.round(clamp(q?.m, 1, 12, 1)), d: Math.round(clamp(q?.d, 1, 31, 1)) }));
    case 'notes': return (Array.isArray(v) ? v : []).slice(0, 1200).map((q) => [Math.round(clamp(q?.[0], 0, 127, 0)), Math.round(clamp(q?.[1], 0, 21, 0)), Math.round(clamp(q?.[2], 1, 16, 1))]);
    case 'strokes': return (Array.isArray(v) ? v : []).slice(0, 8).map((w) => (Array.isArray(w) ? w : []).slice(0, 40).map((l) => (Array.isArray(l) ? l : []).slice(0, 400).map((p) => [r3(clamp(p?.[0], -1.2, 1.2, 0)), r3(clamp(p?.[1], -1.2, 1.2, 0))])).filter((l) => l.length > 1)).filter((w) => w.length);
    case 'list': return (Array.isArray(v) ? v : []).slice(0, spec.max).map((q) => cleanF(spec.of, q));
    case 'steps': return (Array.isArray(v) ? v : []).slice(0, 200).filter((q) => q?.do in STEPS).map((q) => ({ do: q.do, ...cleanF(STEPS[q.do].f, q) }));
    default: return undefined;
  }
}
const cleanF = (f, v) => Object.fromEntries(Object.entries(f).map(([k, s]) => [k, clean1(s, v?.[k])]));
export const cleanItem = (v) => (v && Object.hasOwn(KINDS, v.kind) ? { kind: v.kind, id: id(v.id) || newId(), name: str(v.name, 14).replace(/[\n|/\\]/g, '').trim() || KINDS[v.kind].name, ...cleanF(KINDS[v.kind].f, v) } : null);
export function cleanWork(v) { // 不是作品檔就丟出 BAD_FILE
  if (!v || typeof v !== 'object' || v.app !== 'AIRoom-Work' || !Array.isArray(v.items)) throw new Error('BAD_FILE'); const seen = new Set(), items = v.items.slice(0, 300).map(cleanItem).filter((q) => q && !seen.has(q.id) && seen.add(q.id));
  return { app: 'AIRoom-Work', v: 1, id: id(v.id) || newId(), name: str(v.name, 24).trim() || '沒有名字的作品', author: str(v.author, 20).trim(), about: str(v.about, 300).trim(), cover: data(v.cover, IMG, 2 * MB), made: clamp(v.made, 0, 9e15, 0), items };
}
export const blank = (kind) => cleanItem({ kind, name: `新的${KINDS[kind].name}` }), newWork = () => cleanWork({ app: 'AIRoom-Work', name: '我的作品', made: Date.now(), items: [] });
// 還缺什麼，會先提醒
const none = (v) => v === '' || v === undefined || (Array.isArray(v) && !v.length);
export function lack(q) { const l = Object.entries(KINDS[q.kind].f).filter(([, s]) => s.need).filter(([k]) => none(q[k])).map(([, s]) => s.label); if (q.kind === 'model' && !q.blocks.length && !q.glb) l.push('積木或 3D 模型'); if (q.kind === 'quiz' && q.a.filter((v) => v.t).length < 2) l.push('兩個以上的答案'); if (q.kind === 'quiz' && q.riddle && !q.a.some((v) => v.ok && v.t)) l.push('正確答案'); if (q.kind === 'music' && !q.sound && !q.notes.length) l.push('音樂檔或旋律'); if (q.kind === 'skin' && !Object.keys(q.parts).length && !Object.keys(q.tint).length) l.push('調色或重畫一張圖'); if (q.kind === 'event' && q.how === 'word' && !q.words.length) l.push('你說的話'); return l; }
