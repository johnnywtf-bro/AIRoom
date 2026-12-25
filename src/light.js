// 顯示卡、燈光、合併好的房間。單獨一個檔，是為了讓材質先在背景編譯好，不卡住顯示卡
import * as THREE from 'three';
import { scene, W, H, WIN, D, rnd, find, bounds, ROOM, BASE, view, wallTint, placed, INFO, SET } from './room3d.js'; import { wallAt } from './shell.js';
import { shade, WET } from './sky.js'; import { glows, lampAt, lampC } from './decor.js'; import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const host = document.getElementById('shot'), line = document.getElementById('line'), $ = (id) => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const TALL = 0.36, SAMPLES = 120, SHOW_AT = 28;

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.debug.checkShaderErrors = false; /* 不用每次都等顯示卡回報，換房間快一點 */ renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.AgXToneMapping; renderer.autoClear = true; host.prepend(renderer.domElement);

// 畫的時候把同材質的零件合併成一塊（三百多個 → 幾十個），點選和找路仍用原本一個一個的家具
const stage = new THREE.Scene(); stage.background = new THREE.Color('#0b0d0d');
{
  scene.updateMatrixWorld(true); const lots = new Map();
  scene.traverse((o) => {
    if (!o.isMesh) return; const g = new THREE.BufferGeometry(), n = o.geometry.attributes.position.count; for (const [k, d] of [['position', 3], ['normal', 3], ['uv', 2]]) { const q = o.geometry.attributes[k], v = new Float32Array(n * d); if (q) for (let i = 0; i < n; i++) for (let c = 0; c < d; c++) v[i * d + c] = q.getComponent(i, c); g.setAttribute(k, new THREE.BufferAttribute(v, d)); } if (!o.geometry.attributes.normal) g.computeVertexNormals();
    g.setIndex(o.geometry.index ? Array.from(o.geometry.index.array) : Array.from({ length: n }, (_, i) => i)); g.applyMatrix4(o.matrixWorld);
    const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}|${o.userData.kind}`; if (!lots.has(key)) lots.set(key, [o, []]); lots.get(key)[1].push(g);
  });
  for (const [o, list] of lots.values()) { const m = new THREE.Mesh(mergeGeometries(list), o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.name = o.userData.kind; m.matrixAutoUpdate = false; stage.add(m); }
}

// ---------- 光 ----------
const SUN = V(0.36, -1.44, 1.92).normalize();
const sun = new THREE.DirectionalLight('#ffc98a', 11); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.008;
const BIG = Math.max(1, W / 4.6, H / 3.3, D / 4.4), R = 3.6 * BIG; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 0.5, far: 16 * BIG }); sun.target.position.set(0, 1.2, -D / 2);
const spot = (size) => { const l = new THREE.SpotLight('#fff', 1, 0, 1.2, 1, 0); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -0.0015; l.shadow.normalBias = 0.012; l.shadow.camera.near = 0.06; l.shadow.camera.far = 11 * Math.max(1, W / 4.6, D / 4.4); stage.add(l, l.target); return l; };
const winL = spot(1024), frontL = spot(1024), bounce = spot(1024);
const lamp = new THREE.PointLight('#ffb060', 0.9, 3, 2); { const o = find('落地燈'); if (o) { const b = bounds(o), c = b.getCenter(V()); lamp.position.set(c.x, b.max.y - 0.13, c.z + 0.2); } else lamp.intensity = 0; }
stage.add(sun, sun.target, lamp);
// 陽台花盆旁邊的小夜燈：一朵小蘑菇，天黑才亮
const NIGHT = ROOM === '陽台' ? V(-1.07, 0.013, -1.62) : null, mush = NIGHT && { stem: new THREE.MeshStandardMaterial({ color: '#fff0d8', roughness: 0.6, emissive: '#ffc37a', emissiveIntensity: 0 }), cap: new THREE.MeshStandardMaterial({ color: '#e2603f', roughness: 0.5, emissive: '#ff6a35', emissiveIntensity: 0 }), dot: new THREE.MeshStandardMaterial({ color: '#fff6e6', roughness: 0.5, emissive: '#ffdca8', emissiveIntensity: 0 }), light: new THREE.PointLight('#ffb56c', 0, 2.6, 1.5) };
if (mush) { const put = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(NIGHT.x + x, NIGHT.y + y, NIGHT.z + z); o.receiveShadow = true; stage.add(o); return o; }, half = (r) => new THREE.SphereGeometry(r, 32, 16, 0, 6.2832, 0, 1.62); put(new THREE.CylinderGeometry(0.026, 0.036, 0.11, 24), mush.stem, 0, 0.055, 0); put(half(0.085), mush.cap, 0, 0.1, 0).scale.y = 0.82; for (const [a, e, r] of [[0.3, 0.5, 0.014], [1.4, 0.75, 0.016], [2.6, 0.45, 0.013], [1.9, 1.25, 0.013], [4, 0.6, 0.015], [5.2, 0.8, 0.014]]) put(new THREE.SphereGeometry(r, 12, 8), mush.dot, Math.cos(a) * Math.cos(e) * 0.082, 0.1 + Math.sin(e) * 0.068, Math.sin(a) * Math.cos(e) * 0.082); mush.light.position.set(NIGHT.x, 0.24, NIGHT.z + 0.13); stage.add(mush.light); }
const party = lampAt && new THREE.PointLight(lampC, 0, 3, 1.6); if (party) { party.position.copy(lampAt); stage.add(party); } // 節日布置的燈
const own = placed.filter((q) => q.item.light).slice(0, 3).map(({ item, o }) => { const b = bounds(o), c = b.getCenter(V()), l = new THREE.PointLight(item.glow, 0, 3.2, 1.6); l.position.set(c.x, Math.min(H - 0.2, b.max.y + 0.08), Math.min(-0.1, b.max.z + 0.16)); stage.add(l); return l; }); // 你做的會亮的擺設
const moon = stage.getObjectByName('moon');
const nightK = (name) => (mush ? { evening: 0.45, late: 1 }[name] || 0 : 0);
const glassDrawn = stage.getObjectByName('glass') || {};
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
// 從牆、地板、天花板反彈回來的光：每次挑一個點
const FACES = [
  [() => [rnd(-W / 2 + 0.1, W / 2 - 0.1), 0.03, rnd(-D + 0.1, 0)], [0, 1, 0], '#d9905c', 1.5], [() => [rnd(-W / 2 + 0.1, W / 2 - 0.1), H - 0.03, rnd(-D + 0.1, 0)], [0, -1, 0], '#fff0da', 1.5],
  [() => [-W / 2 + 0.03, rnd(0.2, H - 0.2), rnd(-D + 0.1, 0)], [1, 0, 0], '#a9cdbb', 1.1], [() => [W / 2 - 0.03, rnd(0.2, H - 0.2), rnd(-D + 0.1, 0)], [-1, 0, 0], '#a9cdbb', 1.1],
  INFO.on ? [() => [clamp(rnd(WIN.x - 0.3, WIN.x + 1.1), -W / 2 + 0.1, W / 2 - 0.1), 0.05, Math.min(-0.2, rnd(-D + 1.7, -D + 3.4))], [0, 1, -0.2], '#ffad72', WIN.ok ? 2.4 : 0] : [() => [rnd(-1, 0.4), 0.05, rnd(-2.7, -1)], [0, 1, -0.2], '#ffad72', 2.4]];
const PANES = INFO.on ? INFO.win.map((q) => ({ ...q, at: wallAt(INFO, q.s) })) : null, GLOW = PANES ? clamp(PANES.reduce((a, q) => a + q.w * q.h, 0) / 2.5, 0, 1.7) : 1, TINT = new THREE.Color(SET.light), soft = (hex) => new THREE.Color(hex).lerp(new THREE.Color(hex).multiply(TINT), 0.85); // 你開了幾扇窗、開在哪面牆
const through = (i) => { let k = ((i * 0.618) % 1) * PANES.reduce((a, q) => a + q.w * q.h, 0); return PANES.find((q) => (k -= q.w * q.h) <= 0) || PANES[0]; };
const WALLS = { 客廳: '#a9cdbb', 廚房: '#ecd6a8', 臥室: '#c9b9ce', 陽台: '#cfe0e6' }, setBounce = (hex) => { FACES[2][2] = FACES[3][2] = hex || wallTint || WALLS[BASE]; }; setBounce(); // 牆換色，反射出來的光也要跟著換
// 一天的光：白天太陽、傍晚夕陽、晚上開吊燈、深夜只留落地燈
const LOOKS = {
  day: { sun: 11, sunC: '#ffc98a', win: 1.5, winC: '#dfe9f2', front: 0.95, frontC: '#ffeeda', bounce: 1, lamp: 0.9, far: 3, env: 0.42, sky: [2.6, 2.6, 2.6], amb: [1, 1, 1], glow: 1 },
  dusk: { sun: 7, sunC: '#ff8644', win: 0.9, winC: '#ffbe94', front: 0.5, frontC: '#ffcfa6', bounce: 0.7, lamp: 1.8, far: 4, env: 0.28, sky: [2.5, 1.3, 0.8], amb: [0.96, 0.86, 0.78], glow: 1.1 },
  evening: { sun: 0, sunC: '#ffffff', win: 0.14, winC: '#7f9be0', front: 1.5, frontC: '#ffd2a0', hang: true, bounce: 0.62, lamp: 2.4, far: 5, env: 0.15, sky: [0.07, 0.11, 0.27], amb: [0.88, 0.79, 0.71], glow: 1.5 },
  late: { sun: 0, sunC: '#ffffff', win: 0.3, winC: '#6f8fe0', front: 0.14, frontC: '#8fa4e0', bounce: 0.17, lamp: 3.2, far: 5, env: 0.07, sky: [0.05, 0.08, 0.2], amb: [0.56, 0.53, 0.62], glow: 1.2 },
  dark: { sun: 0, sunC: '#ffffff', win: 0.34, winC: '#6f8fe0', front: 0.1, frontC: '#7f95dc', bounce: 0.1, lamp: 0, far: 3, env: 0.05, sky: [0.05, 0.08, 0.2], amb: [0.4, 0.42, 0.56], glow: 0.02 },
};
let look = LOOKS.day; const lampZ = lamp.position.z; const pendant = (() => { const o = find('吊燈'); return o ? bounds(o).min.clone().add(bounds(o).max).multiplyScalar(0.5).setY(bounds(o).min.y - 0.03) : V(0, 2.4, -2.2); })(), lights = [];
for (const n of ['吊燈', '落地燈']) find(n)?.traverse((o) => { if (o.isMesh && o.material.emissive?.getHex() && !lights.some((l) => l.m === o.material)) lights.push({ m: o.material, k: o.material.emissiveIntensity, hang: n === '吊燈' }); });
const skyMat = stage.getObjectByName('sky')?.material, stars = stage.getObjectByName('star');
function setLook(name, sky = '晴') {
  const base = name === 'late' && BASE === '陽台' ? { ...LOOKS.late, front: 0.36, env: 0.13, amb: [0.74, 0.7, 0.76] } : LOOKS[name], n = nightK(name); /* 陽台有月光，半夜不會全黑 */ if (mush) { mush.light.intensity = 0.62 * n; mush.stem.emissiveIntensity = 1.5 * n; mush.cap.emissiveIntensity = 0.75 * n; mush.dot.emissiveIntensity = 1.3 * n; }
  { const dim = !LOOKS[name].sun, off = name === 'dark'; for (const [m, a, b] of glows) m.emissiveIntensity = off ? 0.02 : dim ? b : a; for (const l of own) l.intensity = off || !dim ? 0 : name === 'late' ? 0.8 : 0.55; if (party) party.intensity = off || !dim ? 0 : name === 'late' ? 0.75 : 0.5; if (moon) { moon.visible = dim && !WET[sky]; moon.material.color.setRGB(3.4, 2.9, 1.9); } }
  look = shade(base, name, sky); sun.intensity = look.sun; sun.color.set(look.sunC); lamp.intensity = look.lamp * SET.bright; lamp.distance = look.far; lamp.position.z = lampZ + (name === 'late' || name === 'evening' ? 0.55 : 0); stage.environmentIntensity = look.env * SET.bright; skyMat?.color.setRGB(...look.sky); if (view?.night && skyMat) { const dark = !LOOKS[name].sun; skyMat.map = dark ? view.night : view.day; if (dark) skyMat.color.setScalar(name === 'evening' ? 1.1 : 0.8); } if (stars) { stars.visible = !LOOKS[name].sun && !WET[sky]; stars.material.color.setRGB(2.4, 2.2, 1.7); }
  for (const l of lights) l.m.emissiveIntensity = l.k * (l.hang && name === 'late' ? (BASE === '陽台' ? 0.4 : 0.03) : look.glow); return look;
}
sun.shadow.autoUpdate = false; // 沒有太陽的時候，不用每次重算太陽的影子
function jitterLights(i) { sun.shadow.needsUpdate = look.sun > 0;
  const a = halton(i + 1, 2), b = halton(i + 1, 3), an = a * 6.283, r = Math.sqrt(b) * 0.011;
  const dir = SUN.clone().add(V(Math.cos(an) * r, Math.sin(an) * r, 0)).normalize(); sun.position.copy(sun.target.position).addScaledVector(dir, -8 * BIG);
  if (PANES?.length) { const q = through(i), up = V(0, 1, 0); winL.position.set(q.x + (halton(i + 1, 5) - 0.5) * q.w * 0.85, q.y + (halton(i + 1, 7) - 0.5) * q.h * 0.85, 0.02).applyAxisAngle(up, q.at.r).add(q.at.p); winL.target.position.copy(winL.position).add(V(rnd(-0.25, 0.25), -0.45, 1).applyAxisAngle(up, q.at.r)); } else { winL.position.set(WIN.x + (halton(i + 1, 5) - 0.5) * WIN.w * 0.95, WIN.y + (halton(i + 1, 7) - 0.5) * WIN.h * 0.95, -D + 0.02); winL.target.position.copy(winL.position).add(V(rnd(-0.25, 0.25), -0.45, 1)); } winL.color.copy(soft(look.winC)); winL.intensity = look.win * GLOW * SET.bright;
  frontL.position.set((a - 0.5) * W, 0.5 + b * (H + 0.1), 1.6); frontL.target.position.set(rnd(-0.6, 0.6), 0.9, -3); frontL.color.copy(soft(look.frontC)); frontL.intensity = look.front * SET.bright;
  if (look.hang) { frontL.position.copy(pendant).add(V((a - 0.5) * 0.3, 0, (b - 0.5) * 0.3)); frontL.target.position.copy(frontL.position).add(V(rnd(-0.5, 0.5), -1, rnd(-0.5, 0.5))); }
  const [p, n, c, k] = FACES[i % FACES.length], q = p(); bounce.position.set(...q); bounce.target.position.set(q[0] + n[0] + rnd(-0.4, 0.4), q[1] + n[1] + rnd(-0.4, 0.4), q[2] + n[2] + rnd(-0.4, 0.4)); bounce.color.copy(soft(c)); bounce.intensity = k * look.bounce * SET.bright;
  glassDrawn.castShadow = i % 4 === 0; // 玻璃的影子比較淡
}

// 材質在背景編譯：先放空白的環境，之後換成真的就不用再編一次
export async function warmUp() {
  jitterLights(0); const pm = new THREE.PMREMGenerator(renderer), blank = new THREE.Scene(); blank.background = new THREE.Color('#5a5245'); stage.environment = pm.fromScene(blank).texture; stage.environmentIntensity = 0.42;
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); renderer.setRenderTarget(rt); // 跟正式畫的時候一樣的格式，才不會編兩次
  const done = renderer.compileAsync(stage, new THREE.PerspectiveCamera()); renderer.setRenderTarget(null); await done; rt.dispose();
}
export { NIGHT, nightK, host, line, $, V, clamp, ease, TALL, SAMPLES, SHOW_AT, renderer, stage, SUN, sun, lamp, glassDrawn, halton, jitterLights, setLook, setBounce };
