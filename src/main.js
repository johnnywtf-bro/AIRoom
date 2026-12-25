import { rooms, fish, parts, food, gives, props, wear, places } from 'assets';
import * as mods from './mods.js';
const image = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const help = () => { const b = document.getElementById('line'); b.textContent = '瀏覽器把 3D 功能關掉了。請重新啟動瀏覽器：在網址列輸入 edge://restart（Chrome 是 chrome://restart），再打開一次。'; };
(async () => {
  try { await mods.load(); mods.lists(); } catch (e) { console.error(e); } const extra = mods.assets({ gives, props, wear, places }), { loadRoom, ROOM, BASE } = await import('./room3d.js'); mods.paper();
  { const w = document.getElementById('line'); w.textContent = sessionStorage['airoom-go'] ? (/"stay":true/.test(sessionStorage['airoom-go']) ? '布置中……' : `走去${ROOM}……`) : `${ROOM}準備中……`; if (sessionStorage['airoom-go']) document.getElementById('shot').classList.add('leaving'); }
  const names = Object.keys(parts), keys = Object.keys(extra.props), hats = Object.keys(extra.wear), [, imgs, foods, given, tools, worn] = await Promise.all([loadRoom(rooms[BASE] || rooms.客廳), Promise.all(names.map((n) => image(fish[n]))), Promise.all(food.map(image)), Promise.all(extra.gives.map(async (g) => ({ ...g, img: g.img || (await image(g.src)) }))), Promise.all(keys.map((k) => (typeof extra.props[k] === 'string' ? image(extra.props[k]) : extra.props[k]))), Promise.all(hats.map((k) => (typeof extra.wear[k] === 'string' ? image(extra.wear[k]) : extra.wear[k])))]);
  const { warmUp, renderer } = await import('./light.js'); renderer.domElement.addEventListener('webglcontextlost', () => { if (!sessionStorage.again) { sessionStorage.again = 1; location.reload(); } else help(); }); setTimeout(() => sessionStorage.removeItem('again'), 30000); /* 撐過半分鐘就算恢復了，下次中斷還能再救 */ // 顯示卡中斷：自動重開一次
  setTimeout(() => sessionStorage.removeItem('again'), 60000); await warmUp();
  const { start } = await import('./live.js'); start(Object.fromEntries(names.map((n, i) => [n, { img: imgs[i], box: parts[n] }])), foods, given, Object.fromEntries(keys.map((k, i) => [k, tools[i]])), Object.fromEntries(hats.map((k, i) => [k, worn[i]])), extra.places);
})().catch((e) => { console.error(e); if (/WebGL/i.test(e.message)) help(); else document.getElementById('line').textContent = '開啟失敗：' + e.message; });
