// 一步一步帶你做：指著要按的地方，你做到了就自動下一步。隨時可以停
import { el, btn, toast } from './ui.js';
const $q = (s) => { try { return [...document.querySelectorAll(s)].find((e) => e.offsetParent || e.getClientRects().length); } catch { return null; } }, byText = (root, t) => [...document.querySelectorAll(`${root} button`)].find((b) => b.textContent.trim().startsWith(t) && b.getClientRects().length);
const inEdit = () => document.body.dataset.at === 'edit', shut = () => !document.querySelector('dialog[open]:not(.tourbox)');
const kinds = (api, k) => (api.work?.items || []).filter((q) => q.kind === k), GO = { at: () => $q('#try'), text: '完成了！按「去客廳看」，她就會用給你看。', ok: (a) => a.tried() };
export const TOURS = {
  做一樣點心: { tip: '畫一個自己的點心給她吃', steps: [
    { at: () => $q('#new'), text: '先按「新作品」。一個作品就像一個盒子，可以放很多樣東西。', ok: () => inEdit() },
    { at: () => $q('.kinds [data-k=thing]') || $q('#add'), text: '選「東西」。選好以後，中間會出現她，右邊是設定。', ok: (a) => a.item?.kind === 'thing' },
    { at: () => $q('#head input'), text: '在這裡幫它取名字，例如「西瓜冰」。', ok: (a) => a.item?.kind === 'thing' && !/^新的東西/.test(a.item.name) && document.activeElement !== $q('#head input'), hint: '打好以後，點一下旁邊。' },
    { at: () => (shut() ? byText('#form', '自己畫') : null), text: '再來給它一張圖。按「自己畫」，或把一張圖拖進來。', ok: (a) => !!a.item?.img, hint: '畫好以後按「畫好了」。' },
    { at: () => $q('#form .words, #form textarea') || $q('#form'), text: '往下捲，可以寫她拿到時說的話、要不要吃掉。想改再改，不改也可以。', next: true },
    GO,
  ] },
  蓋一個房間: { tip: '在家的地圖上多蓋一間，再布置它', steps: [
    { at: () => $q('#new'), text: '先按「新作品」。', ok: () => inEdit() },
    { at: () => $q('.kinds [data-k=map]') || $q('#add'), text: '選「家的地圖」，就會看到整個家。', ok: (a) => a.item?.kind === 'map' },
    { at: () => (shut() ? byText('#stage', '＋ 蓋一間新房間') : $q('dialog .plans')), text: '按「蓋一間新房間」，選一個喜歡的樣子。', ok: (a) => kinds(a, 'room').some((q) => q.own) },
    { at: () => $q('#stage .plan'), text: '紅色框框就是新房間。拖拖看，靠近別間會自動貼上去開一扇門。', next: true },
    { at: () => byText('#form', '進去布置'), text: '按「進去布置」，換到房間裡面。', ok: (a) => a.item?.kind === 'room' },
    { at: () => $q('#stage .space'), text: '直接拖家具看看。按住 Ctrl 再點，可以一次選好幾件一起搬。', ok: (a) => Object.keys(a.item?.layout?.move || {}).length > 0, next: true },
    { at: () => $q('#stage .space'), text: '點一下牆壁或地板，右邊就能換顏色和花樣。', next: true },
    GO,
  ] },
};
Object.assign(TOURS, {
  做一個動作: { tip: '一格一格擺姿勢，教她新的動作', steps: [
    { at: () => $q('#new'), text: '先按「新作品」。', ok: () => inEdit() },
    { at: () => $q('.kinds [data-k=move]') || $q('#add'), text: '選「動作」。', ok: (a) => a.item?.kind === 'move' },
    { at: () => $q('#stage .fishbox'), text: '這是第一格。拖她的兩隻手，擺成你要的樣子。', next: true },
    { at: () => (shut() ? byText('#stage .film', '＋') : null), text: '按「＋」加下一格，再把手拖到別的地方。', ok: (a) => (a.item?.frames?.length || 0) >= 2 },
    { at: () => byText('#stage', '播放'), text: '按「播放」看看。覺得太快就把每一格的秒數調長。', next: true },
    { at: () => $q('#form input[type=text], #form .words'), text: '最後寫你要怎麼叫她做，例如「變身」。之後跟她說這句，她就會做。', ok: (a) => (a.item?.words?.length || 0) > 0, hint: '打好以後按 Enter。', next: true },
    GO,
  ] },
  寫她的個性: { tip: '她叫什麼、怎麼說話，接上 AI 就會照著演', steps: [
    { at: () => $q('#new'), text: '先按「新作品」。', ok: () => inEdit() },
    { at: () => $q('.kinds [data-k=persona]') || $q('#add'), text: '選「個性」。', ok: (a) => a.item?.kind === 'persona' },
    { at: () => $q('#form textarea'), text: '寫她是怎樣的人：怎麼說話、最喜歡什麼、最怕什麼。寫得越具體，她演得越像。', ok: (a) => (a.item?.nature || '').length >= 8 && document.activeElement?.tagName !== 'TEXTAREA', hint: '寫好以後，點一下旁邊。' },
    { at: () => byText('#stage', '請 AI 幫我寫例子'), text: '按這裡，AI 會先用她的口氣寫幾句。不像她的就直接改，她會照你改的學。', ok: (a) => !!a.item?.eg, next: true },
    { at: () => $q('#stage .say'), text: '在這裡跟她聊聊看，像不像你想的樣子。', next: true },
    GO,
  ] },
  編一段劇情: { tip: '一步一步排出會發生的事', steps: [
    { at: () => $q('#new'), text: '先按「新作品」。', ok: () => inEdit() },
    { at: () => $q('.kinds [data-k=event]') || $q('#add'), text: '選「事件和劇情」。', ok: (a) => a.item?.kind === 'event' },
    { at: () => $q('#form .step') || $q('#form .adder') || $q('#form'), text: '故事是一張一張的卡片，從上到下照順序發生。先加一張「她說」，寫一句話。', ok: (a) => (a.item?.steps || []).some((s) => s.text) && document.activeElement?.tagName !== 'INPUT', hint: '寫好以後，點一下旁邊。' },
    { at: () => $q('#form .steps') || $q('#form'), text: '再加一張「她問你，讓你選」，寫兩個選項。選不同的可以跳到不同的地方。', ok: (a) => (a.item?.steps || []).length >= 2, next: true },
    { at: () => byText('#stage', '從頭演一次'), text: '按「從頭演一次」，在這裡先看一遍。', next: true },
    GO,
  ] },
});
let stopNow = null;
export function tour(name, api) {
  stopNow?.(); const steps = TOURS[name].steps; let i = 0, on = true, tried = false, sure = 0; const text = el('p'), hint = el('small'), n = el('span', { className: 'tip' }), more = btn('下一步', () => go(i + 1), 'main'), box = el('div', { className: 'tour', role: 'status' }, el('header', {}, el('b', { textContent: name }), n), text, hint, el('div', { className: 'chips' }, more, btn('不用帶了', () => end(), 'plain'))), ring = el('div', { className: 'tourring' }), a = { get work() { return api().work; }, get item() { return api().item; }, tried: () => tried }, press = (e) => { if (e.target.closest?.('#try')) tried = true; }; addEventListener('click', press, true);
  function go(k) { if (k >= steps.length) { end(true); return; } i = k; sure = 0; const s = steps[i]; text.textContent = s.text; hint.textContent = s.hint || ''; n.textContent = `${i + 1} / ${steps.length}`; more.hidden = !s.next; const e = s.at?.(), r = e?.getBoundingClientRect(); if (r && r.height < 200 && (r.top < 60 || r.bottom > innerHeight - 60)) e.scrollIntoView({ block: 'center' }); draw(); }
  function draw() { // 跟著要按的東西走；有視窗打開時要放進那個視窗，才按得到
    const d = document.querySelector('dialog[open]'), home = d || document.body; if (box.parentNode !== home) home.append(ring, box); const e = steps[i].at?.(), r = e?.getBoundingClientRect(), W = innerWidth, H = innerHeight, b = box.getBoundingClientRect(); ring.hidden = !r || r.width > W * 0.6 && r.height > H * 0.6; if (r) Object.assign(ring.style, { left: `${r.left - 5}px`, top: `${r.top - 5}px`, width: `${r.width + 10}px`, height: `${r.height + 10}px` });
    let x = W / 2 - b.width / 2, y = H - b.height - 90; if (r) { if (r.width > 420 && r.height > 260 && r.bottom + 14 + b.height > H - 8) { x = r.left + r.width / 2 - b.width / 2; y = r.bottom - b.height - 70; } else { x = r.left + r.width / 2 - b.width / 2; y = r.bottom + 14; if (y + b.height > H - 8) y = r.top - b.height - 14; } } Object.assign(box.style, { left: `${Math.max(8, Math.min(W - b.width - 8, x))}px`, top: `${Math.max(8, Math.min(H - b.height - 8, y))}px` }); }
  const beat = setInterval(() => { if (!on) return; let ok = false; try { ok = !!steps[i].ok?.(a); } catch { /* 還沒到 */ } sure = ok ? sure + 1 : 0; if (sure >= 2) go(i + 1); else draw(); }, 250);
  function end(done) { if (!on) return; on = false; clearInterval(beat); removeEventListener('click', press, true); removeEventListener('resize', draw); box.remove(); ring.remove(); stopNow = null; if (done) toast('你會了！其他東西也是一樣的做法。'); } addEventListener('resize', draw); stopNow = end; go(0); return { end, get at() { return i; } };
}
