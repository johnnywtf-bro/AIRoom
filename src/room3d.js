// 讀取 Blender 匯出的客廳（assets/room.glb）。程式只認名字，位置、形狀、顏色都以 Blender 檔為準
import * as THREE from 'three';
import { decorate, glows } from './decor.js'; import { BASES } from './kinds.js'; import * as mods from './mods.js'; import { rooms as raw } from 'assets'; import { dressRoom, buildModel, gather, setView } from './roomkit.js'; import { plain } from './house.js'; import { reshape, mainWin } from './shell.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const MADE = mods.rooms(); // 工作室蓋的房間
export const ROOMS = [...BASES, ...MADE.map((q) => q.at)], ROOM = (() => { try { const s = !sessionStorage.getItem('airoom-hi') && !sessionStorage.getItem('airoom-go') && mods.house().start; if (s) localStorage.setItem('airoom-room', s); const v = localStorage.getItem('airoom-room'); return ROOMS.includes(v) ? v : '客廳'; } catch { return '客廳'; } })();
export const OWN = MADE.find((q) => q.at === ROOM) || null, BASE = OWN ? OWN.base : ROOM, placed = [], borrowed = []; export let view = null, wallTint = ''; // BASE：這間是用哪一間改的
export const HOUSE = mods.house(), KEY = HOUSE.keyOf(ROOM), INFO = HOUSE.info[KEY], DOORS = HOUSE.doorsOf(KEY), { w: W, h: H, d: D } = INFO; // 這間多大（公尺）、有哪些門。鏡頭和電視框靠這個對齊
const PLANS = OWN ? [OWN] : mods.of('room').filter((q) => !q.own && q.base === ROOM), last = (k, d) => PLANS.map((q) => q[k]).filter((v) => v !== d && v !== undefined).pop() ?? d;
export const SET = { time: last('time', ''), sky: last('sky', ''), light: last('light', '#ffffff'), bright: last('bright', 1), tune: mods.items.find((q) => q.id === last('tune', ''))?.name || '', air: last('air', ''), play: [...new Set(PLANS.flatMap((q) => q.play || []))], hat: last('hat', ''), enter: last('enter', '') }; // 這間自己的時間、天氣、燈光……
export const scene = new THREE.Scene(), WIN = { x: 0, y: 1.9, w: 1.8, h: 1.34, ok: true };
let seed = 7; export const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
export const find = (name) => scene.getObjectByName(name);
export const bounds = (o) => new THREE.Box3().setFromObject(o);
export const isSoft = (o) => o.material.name.startsWith('布');

const mirrorMat = (name) => new THREE.ShaderMaterial({ name, side: THREE.DoubleSide, toneMapped: false, uniforms: { map: { value: null }, view: { value: new THREE.Matrix4() } }, vertexShader: 'uniform mat4 view; varying vec4 vM; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vM = view * w; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: 'uniform sampler2D map; varying vec4 vM; void main(){ gl_FragColor = vec4(texture2D(map, vM.xy / vM.w * 0.5 + 0.5).rgb * vec3(0.90, 0.94, 0.93), 1.0); }' }); // 每一面都要有自己的倒影
const mirrored = (o) => o.traverse((q) => { if (q.isMesh && q.material.name.startsWith('鏡面')) { q.material = mirrorMat(q.material.name); q.userData.kind = 'mirror'; q.castShadow = false; } });
const open3 = async (text) => new GLTFLoader().parseAsync(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer, ''), others = {}, other = (k) => (others[k] ||= open3(raw[k]).then((g) => { ready3(g.scene); g.scene.updateMatrixWorld(true); return g.scene; })); // 別的房間：有借家具才讀
function ready3(root) { // 把 Blender 的材質換成客廳用的
  const done = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return; let m = o.material;
    if (!done.has(m)) {
      let r = m; const t = [m.map, m.normalMap, m.roughnessMap]; t.forEach((x) => { if (x) x.anisotropy = 8; });
      if (m.name.startsWith('窗外')) { r = new THREE.MeshBasicMaterial({ map: m.map, name: m.name, side: THREE.DoubleSide }); r.color.setScalar(2.6); }
      else if (m.name === '星星') r = new THREE.MeshBasicMaterial({ color: '#fff3cf', name: m.name, side: THREE.DoubleSide });
      else if (m.name.startsWith('鏡面')) r = mirrorMat(m.name); // 真的照得出東西，倒影在 doors.js
      else if (m.name.startsWith('玻璃')) { // 正面幾乎透明，邊緣反光
        r = new THREE.MeshPhysicalMaterial({ name: m.name, roughness: 0.03, transparent: true, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2.6 });
        r.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float rimG = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.2); outgoingLight = totalSpecular * 1.6 + vec3(0.03, 0.035, 0.03) * totalDiffuse; diffuseColor.a = clamp(0.07 + rimG * 0.55 + dot(totalSpecular, vec3(0.33)), 0.0, 1.0);\n#include <opaque_fragment>'); };
      } else if (m.name.startsWith('櫻桃皮')) m.envMapIntensity = 2;
      done.set(m, r);
    }
    m = o.material = done.get(m); const glow = m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0, sky = m.isMeshBasicMaterial, glass = m.name.startsWith('玻璃');
    o.castShadow = !sky && !glow && !o.name.startsWith('地毯'); o.receiveShadow = !sky; o.userData.kind = m.name === '星星' ? 'star' : sky ? 'sky' : glass ? 'glass' : m.name.startsWith('鏡面') ? 'mirror' : ''; if (glass) o.renderOrder = 5;
  });
}
export async function loadRoom(base64) {
  const data = await fetch(`data:application/octet-stream;base64,${base64}`).then((r) => r.arrayBuffer()).catch(() => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)).buffer), gltf = await new GLTFLoader().parseAsync(data, ''); scene.add(gltf.scene); reshape(gltf.scene, INFO, DOORS, plain(DOORS, INFO)); scene.updateMatrixWorld(true);
  ready3(scene);
  { // 工作室改的：擺設、顏色、窗外
    const plans = PLANS, want = new Set(plans.flatMap((q) => q.layout.put.map((p) => p.m))), models = new Map(); for (const q of mods.of('feast')) if (q.model) want.add(q.model); for (const q of mods.of('model')) if (want.has(q.id)) models.set(q.id, { item: q, o: await buildModel(q) }); await gather(plans.map((q) => q.layout), mods.of('model'), other, models); loadRoom.models = models;
    for (const q of plans) { for (const v of await dressRoom(scene, q.layout, models)) (v.item.borrowed ? borrowed : placed).push(v); wallTint = q.layout.paint['房間外殼/牆']?.c || wallTint; } const lit = new Set(); scene.traverse((o) => { const m = o.material; if (o.isMesh && m.userData.glow && !lit.has(m)) { lit.add(m); glows.push([m, ...m.userData.glow]); } });
    mirrored(scene); const v = mods.of('view').filter((q) => !q.rooms.length || q.rooms.includes(ROOM)).pop(); if (v) { view = await setView(scene, v); if (view) view.keep = v.keep; }
  }
  const w = find('窗戶'), big = INFO.on ? mainWin(INFO) : null; if (INFO.on) { WIN.ok = big?.s === 'b'; if (WIN.ok) Object.assign(WIN, { x: big.x, y: big.y, w: big.w - 0.1, h: big.h - 0.1 }); } else if (w) { const b = bounds(w), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); Object.assign(WIN, { x: c.x, y: c.y, w: s.x - 0.26, h: s.y - 0.12 }); } decorate(scene, BASE, find, loadRoom.models, undefined, { ...INFO, doors: DOORS, busy: INFO.on || PLANS.some((q) => Object.keys(q.layout.move).length || q.layout.put.length) }); scene.updateMatrixWorld(true);
}
