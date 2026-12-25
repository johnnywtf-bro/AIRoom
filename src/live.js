// 即時版客廳：不存任何房間圖片，光影打開時當場算。
// 房間不動，所以把光源每次換一點位置、疊很多次，就會得到柔和的真實陰影；疊完就停，不佔顯示卡。
import * as THREE from 'three';
import { scene, W, H, D, WIN, rnd, find, bounds, isSoft, ROOM, ROOMS, BASE, OWN, placed, borrowed, view, HOUSE, KEY, INFO, DOORS, SET } from './room3d.js'; import { RATIO } from './house.js'; import { makeAir } from './air.js'; import { doorAt, frameOf } from './shell.js'; import * as habit from './habit.js'; import { DAILY } from './kinds.js'; import * as mods from './mods.js'; import { makeStory, wipe as forgetStory } from './story.js';
import { speak, score, VOICES } from './voice.js'; import { makeGames, best, wants } from './games.js'; import * as games0 from './games.js'; import * as keeps from './keepsakes.js'; import * as care from './care.js';
import { NIGHT, nightK, host, line, $, V, clamp, ease, TALL, SAMPLES, SHOW_AT, renderer, stage, SUN, sun, lamp, glassDrawn, halton, jitterLights, setLook, setBounce } from './light.js';
import { makeWardrobe, makePaint, DRESS, WALL, SOFA, CURTAIN } from './style.js'; import { makeEvents } from './events.js'; import { makeGuide, wipe as forgetGuide } from './guide.js'; import { setupPanel } from './panel.js'; import * as souls from './soul.js'; import * as talk from './talk.js'; import * as music from './music.js';
import { needs, saved, awayMinutes, give as gain, pass as ages, save, bond, level, days, closer, LEVELS } from './needs.js'; import { feast } from './days.js';
import { drawFish } from './puppet.js'; import * as roomplay from './roomplay.js'; import * as hope from './hope.js'; import * as sky from './sky.js'; import * as flower from './flower.js'; import * as rainy from './rainy.js'; import * as past from './past.js'; import * as decor from './decor.js'; import * as parties from './parties.js'; import { makeBoard, wipe as forgetDoodles, rank } from './doodle.js';
import { MOVES, seconds, moveAt, frameAt, length, blankFrame, cleanFrames, libFrames, LIBRARY } from './moves.js'; import * as skill from './tricks.js'; import * as order from './order.js'; import * as soul from './heart.js'; const { heart } = soul;
const { ACTS } = order;
import { makeThings, paintSea, paintDesk } from './things.js'; import { RECIPES, TIME, recipe, menu, setMenu, craving, choose, cooked, cookPose } from './cook.js'; import { makeDoors, findMirrors, makeReflection } from './doors.js';

// ---------- 反光用的環境：房間自己照一次 ----------
{
  jitterLights(0); renderer.shadowMap.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType }), cc = new THREE.CubeCamera(0.05, 20, rt); cc.position.set(-0.1, 1.15, -2); glassDrawn.visible = false; cc.update(renderer, stage); glassDrawn.visible = true;
  stage.environment = pm.fromCubemap(rt.texture).texture; rt.dispose();
}

scene.updateMatrixWorld(true);
// ---------- 鏡頭與她的位置：一條規則通用所有家具 ----------
const solid = []; scene.traverse((o) => { if (o.isMesh && !o.userData.kind) solid.push(o); });
const ray = new THREE.Raycaster(), boxes = solid.map((o) => new THREE.Box3().setFromObject(o).expandByScalar(0.002)), hitAt = V(); const cast = (o, d, far = 20) => { ray.set(o, d.clone().normalize()); ray.far = far; const l = solid.filter((_, i) => boxes[i].containsPoint(o) || (ray.ray.intersectBox(boxes[i], hitAt) && hitAt.distanceTo(o) <= far + 0.01)); return ray.intersectObjects(l, false).filter((h) => !(h.object.material.side === THREE.FrontSide && h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(ray.ray.direction) > 0)); };
const normalOf = (h) => h.face.normal.clone().transformDirection(h.object.matrixWorld);
const DOWN = V(0, -1, 0);
// 這一點站得下嗎？腳下要平、頭上要有空間、身體不能卡在東西裡
function fits(p) {
  if (Math.abs(p.x) > W / 2 - 0.16 || p.z > -0.2 || p.z < -D + 0.12) return false;
  if (cast(p.clone().add(V(0, 0.03, 0)), V(0, 1, 0), TALL * 0.9).length) return false;
  if (cast(p.clone().add(V(0, TALL * 0.9, 0)), DOWN, TALL * 0.9 - 0.03).length) return false; // 站在東西「裡面」也不行
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283, d = V(Math.cos(a), 0, Math.sin(a)); for (const y of [0.08, 0.26]) if (cast(p.clone().add(V(0, y, 0)), d, 0.085).length) return false; const e = cast(p.clone().addScaledVector(d, 0.05).add(V(0, 0.12, 0)), DOWN, 0.2)[0]; if (!e || Math.abs(e.point.y - p.y) > 0.045) return false; }
  return true;
}
// 點到哪裡，就在附近找最近、站得下的平面
function standNear(hit) {
  const tries = [], up = normalOf(hit).y > 0.7;
  for (let r = 0; r <= 0.72; r += 0.06) for (let i = 0; i < (r ? 14 : 1); i++) {
    const a = (i / 14) * 6.283, x = hit.point.x + Math.cos(a) * r, z = hit.point.z + Math.sin(a) * r, top = up ? hit.point.y + 0.15 : hit.point.y + 1;
    for (const h of cast(V(x, Math.min(top, H - 0.1), z), DOWN)) if (normalOf(h).y > 0.8) tries.push([r + Math.abs(h.point.y - hit.point.y) * (h.point.y < hit.point.y - 0.05 ? 1.6 : 0.8), h]);
  }
  tries.sort((a, b) => a[0] - b[0]);
  for (const [, h] of tries.slice(0, 260)) if (fits(h.point)) return { p: h.point.clone(), cloth: isSoft(h.object) };
  return null;
}
// 躺得下嗎：左右要再多一點空間
const roomToLie = (p) => [0.06, 0.16].every((y) => [-1, 1].every((d) => !cast(p.clone().add(V(0, y, 0)), V(d, 0, 0), 0.2).length)) && [-0.14, 0.14].every((x) => { const e = cast(p.clone().add(V(x, 0.12, 0)), DOWN, 0.2)[0]; return e && Math.abs(e.point.y - p.y) < 0.05; });

// ---------- 找路：把地板切成格子，家具用外框判斷，新放進來的東西也會自動避開 ----------
const CELL = 0.09, NX = Math.floor(W / CELL), NZ = Math.floor(D / CELL), cx = (i) => -W / 2 + (i + 0.5) * CELL, cz = (j) => -D + (j + 0.5) * CELL;
let free, open;
function mapFloor() {
  free = new Uint8Array(NX * NZ).fill(1); open = new Uint8Array(NX * NZ).fill(1);
  const shell = new Set(); find('房間外殼')?.traverse((o) => shell.add(o)); const mark = (g, b, m) => { for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) if (cx(i) > b.min.x - m && cx(i) < b.max.x + m && cz(j) > b.min.z - m && cz(j) < b.max.z + m) g[i + j * NX] = 0; };
  for (const o of solid) { if (shell.has(o)) continue; const b = new THREE.Box3().setFromObject(o); if (b.max.x - b.min.x > 4 || b.max.z - b.min.z > 4 || b.max.y < 0.03) continue; if (b.min.y < TALL) mark(free, b, 0.12); if (b.min.y < 2) mark(open, b, 0.1); }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) if (Math.abs(cx(i)) > W / 2 - 0.17 || cz(j) < -D + 0.17 || cz(j) > -0.15) free[i + j * NX] = 0;
}
mapFloor();
const nearest = (p, both) => { let b = -1, d = 1e9; for (let k = 0; k < free.length; k++) if (free[k] && (!both || open[k])) { const q = (cx(k % NX) - p.x) ** 2 + (cz(Math.floor(k / NX)) - p.z) ** 2; if (q < d) { d = q; b = k; } } return b; };
const cellAt = (k) => V(cx(k % NX), 0, cz(Math.floor(k / NX)));
const clearLine = (a, b) => { const n = Math.ceil(a.distanceTo(b) / 0.04); for (let i = 0; i <= n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n; if (!free[Math.floor((x + W / 2) / CELL) + Math.floor((z + D) / CELL) * NX]) return false; } return true; };
function route(from, to) {
  const A = nearest(from), B = nearest(to), cost = new Float32Array(free.length).fill(1e9), prev = new Int32Array(free.length).fill(-1), heap = new Set([A]); cost[A] = 0; const goal = cellAt(B), h = (k) => cellAt(k).distanceTo(goal), H0 = new Map([[A, h(A)]]);
  while (heap.size) {
    let k = -1, m = 1e9; for (const q of heap) { const f = cost[q] + H0.get(q); if (f < m) { m = f; k = q; } } if (k === B) break; heap.delete(k);
    const i = k % NX, j = Math.floor(k / NX);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = i + a, z = j + b, q = x + z * NX; if (x < 0 || z < 0 || x >= NX || z >= NZ || !free[q] || !free[i + a + j * NX] || !free[i + z * NX]) continue; const c = cost[k] + Math.hypot(a, b) * CELL; if (c < cost[q] - 1e-6) { cost[q] = c; prev[q] = k; if (!H0.has(q)) H0.set(q, h(q)); heap.add(q); } }
  }
  if (prev[B] < 0 && A !== B) return null;
  const all = []; for (let k = B; k >= 0; k = prev[k]) all.unshift(cellAt(k));
  const out = [from.clone()]; if (!clearLine(from, all[0])) out.push(all[0]); let i = 0; // 拉直，走起來才自然
  while (i < all.length - 1) { let j = all.length - 1; while (j > i + 1 && !clearLine(out[out.length - 1], all[j])) j--; out.push(all[j]); i = j; }
  if (free[Math.floor((to.x + W / 2) / CELL) + Math.floor((to.z + D) / CELL) * NX]) out.push(to.clone()); return out;
}

const wide = () => { const c = new THREE.PerspectiveCamera(); const F = frameOf(INFO), y = 3.75 * F.s, z = 4.7 * F.s; c.position.set(0, y, z); const n = 0.1, k = n / z; c.projectionMatrix.makePerspective((-F.w / 2) * k, (F.w / 2) * k, (F.h - y) * k, -y * k, n, 60); return Object.assign(c, { focus: 7.4 * F.s, lens: 0.004 }); }; // 房間多大，鏡頭就退多遠，畫面剛好框住
const closeUp0 = { els: [0.2, 0.34, 0.5], yaws: [0.12, -0.2, 0.45, -0.5, 0.8, -0.85, 1.2, -1.2], dists: [1.3, 1.0], shift: 0.11, up: 0.005 };
function closeUp(p, o) { // 挑一個沒被擋住的角度，越正面越好
  const { els, yaws, dists, shift, up } = { ...closeUp0, ...o };
  let best = null;
  for (const el of els) for (const yaw of yaws) for (const dist of dists) {
    const mid = p.clone().add(V(0, 0.2, 0)), dir = V(Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)), pos = mid.clone().addScaledVector(dir, dist); let bad = (o?.yaws ? yaws.indexOf(yaw) * 0.3 : Math.abs(yaw) * 0.7) + el * 0.8 + dists.indexOf(dist) * 0.25;
    if (Math.abs(pos.x) > W / 2 - 0.06 || pos.y > H - 0.1) continue;
    const side = V(Math.cos(yaw), 0, -Math.sin(yaw));
    for (const [x, y, w] of [[0, 0.3, 4], [0, 0.18, 3], [0, 0.05, 2], [-0.13, 0.3, 1.5], [0.13, 0.3, 1.5], [-0.12, 0.1, 1], [0.12, 0.1, 1], [0.26, 0.34, 0.6], [0.3, 0.16, 0.5], [-0.2, 0.36, 0.3]]) { const q = p.clone().addScaledVector(side, x).add(V(0, y, 0)), d = pos.clone().sub(q); if (cast(q.addScaledVector(d, 0.03), d, d.length() * 0.96).length) bad += w; }
    if (!best || bad < best.bad) best = { bad, pos, dist, side, mid };
  }
  const c = new THREE.PerspectiveCamera(best.dist > 1.2 ? 26 : 33, RATIO, 0.03, 60); c.position.copy(best.pos); c.lookAt(best.mid.clone().addScaledVector(best.side, shift).add(V(0, up, 0))); c.updateProjectionMatrix();
  return Object.assign(c, { focus: best.dist, lens: 0.0125, side: best.side });
}

// ---------- 疊加 ----------
const buffer = (type, depth) => new THREE.WebGLRenderTarget(4, 4, { type, minFilter: depth ? THREE.NearestFilter : THREE.LinearFilter, magFilter: depth ? THREE.NearestFilter : THREE.LinearFilter, depthTexture: depth ? new THREE.DepthTexture(4, 4, THREE.FloatType) : undefined });
const raw = buffer(THREE.HalfFloatType), makeView = () => ({ lit: buffer(THREE.FloatType), dim: buffer(THREE.FloatType), depth: buffer(THREE.HalfFloatType, true), n: 0, cam: null });
const front = makeView(), back = makeView();
const full = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); full.frustumCulled = false; const fs = new THREE.Scene(); fs.add(full); const ortho = new THREE.Camera();
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const add = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 vUv; uniform sampler2D t; void main(){ gl_FragColor = vec4(min(texture2D(t, vUv).rgb, vec3(24.0)), 1.0); }', uniforms: { t: { value: raw.texture } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false, toneMapped: false });
const pass = (material, to) => { full.material = material; renderer.autoClear = false; renderer.setRenderTarget(to); renderer.render(fs, ortho); renderer.autoClear = true; };
renderer.extensions.get('EXT_color_buffer_float'); renderer.extensions.get('EXT_float_blend'); renderer.extensions.get('OES_texture_float_linear');

const mirrors = findMirrors(scene), glassy = mirrors.length > 0, reflects = mirrors.map((g, i) => makeReflection(renderer, stage, g, () => { const a = sun.intensity ? 1 : { day: 0.85, dusk: 0.7, evening: 0.55 }[lookNow] || 0.12; return [0.3 * a, 0.22 * a, 0.24 * a]; }, mirrors, i ? 448 : 640));
function begin(back, cam) { // 換鏡頭：在背後重新算，夠清楚了才切過去
  back.cam = cam; back.n = 0; back.look = null; cam.updateMatrixWorld(); back.inv = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse).invert(); back.vp = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse);
  for (const t of [back.lit, back.dim]) { renderer.setRenderTarget(t); renderer.setClearColor(0, 0); renderer.clear(); }
  back.mirrors = reflects.map((q) => q.sees(back)); renderer.setRenderTarget(back.depth); renderer.render(stage, cam);
}
const work = new THREE.PerspectiveCamera(); work.matrixAutoUpdate = false;
function sample(v) {
  const i = v.n, c = v.cam, e = c.projectionMatrix.elements, w = raw.width, h = raw.height;
  jitterLights(i); renderer.shadowMap.needsUpdate = true;
  const an = halton(i + 1, 2) * 6.283, r = Math.sqrt(halton(i + 1, 3)) * c.lens, dx = Math.cos(an) * r, dy = Math.sin(an) * r; // 鏡頭光圈：真的失焦
  work.matrixWorld.copy(c.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(dx, dy, 0)); work.matrix.copy(work.matrixWorld); work.matrixWorld.decompose(work.position, work.quaternion, work.scale); work.matrixWorldInverse.copy(work.matrixWorld).invert(); work.matrixWorldAutoUpdate = false;
  work.projectionMatrix.copy(c.projectionMatrix); const q = work.projectionMatrix.elements; q[8] += -e[0] * dx / c.focus + ((halton(i + 1, 5) - 0.5) * 2) / w; q[9] += -e[5] * dy / c.focus + ((halton(i + 1, 7) - 0.5) * 2) / h; work.projectionMatrixInverse.copy(work.projectionMatrix).invert();
  v.mirrors.forEach((on, i) => { if (on) reflects[i].shoot(work); }); const k = sun.intensity; renderer.setRenderTarget(raw); renderer.render(stage, work); pass(add, v.lit);
  if (k) { sun.intensity = 0; renderer.setRenderTarget(raw); renderer.render(stage, work); } pass(add, v.dim); sun.intensity = k; v.n++; // 沒有太陽時兩張一樣，不用再畫一次
}

// ---------- 最後合成：房間＋她＋她的影子 ----------
const canvas = document.createElement('canvas'); canvas.width = 1000; canvas.height = 1120; const pen = canvas.getContext('2d');
const who = new THREE.CanvasTexture(canvas); who.premultiplyAlpha = true; who.minFilter = THREE.LinearMipmapLinearFilter; who.anisotropy = 4;
let penK = 1; const fitPen = (f) => { const h = (raw.height * (TALL * 1120)) / 980 / (2 * Math.tan((f.cam.fov * Math.PI) / 360) * f.cam.focus), k = teach || f === roomView ? 1 : [0.5, 0.625, 0.75, 0.875].find((q) => q * 1120 > h * 1.06) || 1; if (k === penK) return; penK = k; canvas.width = 1000 * k; canvas.height = 1120 * k; pen.setTransform(k, 0, 0, k, 0, 0); who.dispose(); }; // 近看時照她在螢幕上的大小畫，不多畫看不見的細節
const canvas1 = document.createElement('canvas'); canvas1.width = 500; canvas1.height = 560; const pen1 = canvas1.getContext('2d'); pen1.scale(0.5, 0.5); const far0 = new THREE.CanvasTexture(canvas1); far0.premultiplyAlpha = true; far0.minFilter = THREE.LinearMipmapLinearFilter; far0.anisotropy = 4; // 遠看時她很小，畫一半大就夠細，省一半多的力氣
const canvas2 = document.createElement('canvas'); canvas2.width = glassy ? 500 : 4; canvas2.height = glassy ? 560 : 4; const pen2 = canvas2.getContext('2d'); pen2.scale(0.5, 0.5); const twin = new THREE.CanvasTexture(canvas2); twin.premultiplyAlpha = true; twin.minFilter = THREE.LinearMipmapLinearFilter;
const inMirror = (eye, glassy) => { // 從這個角度，鏡子裡看得到她嗎
  const p = her.p.clone().add(V(0, 0.18, 0)), h = p.clone().sub(glassy.c).dot(glassy.n), e = eye.clone().sub(glassy.c).dot(glassy.n); if (h < 0.02 || e < 0.02) return false; const v = p.addScaledVector(glassy.n, -2 * h), at = eye.clone().lerp(v, e / (e + h)).sub(glassy.c); return Math.abs(at.dot(glassy.u)) < glassy.a + 0.3 && Math.abs(at.dot(glassy.v)) < glassy.h + 0.3;
};
const FINAL = `varying vec2 vUv; uniform sampler2D lit, dim, dep, who, patchC, patchZ, twin; uniform vec3 mirC[3], mirN[3], mirU[3], mirV[3]; uniform vec2 mirS[3]; uniform float hole, mir[3], obj[3], mirF[3]; uniform sampler2D objT0, objT1, objT2; uniform mat4 objM[3]; uniform float n, time, small, tall, lift, sunny, lie; uniform mat4 inv, vp; uniform vec3 eye, feet, side, sun, mark, tv, amb; uniform vec2 px; uniform float wide;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec4 chr(vec2 uv, float lod) { if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0); return textureLod(who, uv, max(0.0, lod - small)); }
vec2 cuv(vec3 rel, vec3 s) { float u = tall / 980.0; return vec2(dot(rel, s) / u / 1000.0 + 0.5, (rel.y / u + 48.0) / 1120.0); }
${sky.GLSL}
vec3 grade(vec3 c) { c = toneMapping(c); c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(0.41666)) - 0.055, step(0.0031308, c)); return mix(c, smoothstep(0.0, 1.0, c), 0.55) * vec3(1.06, 1.03, 0.98); }
void main() {
  vec3 a = texture2D(lit, vUv).rgb / n, b = texture2D(dim, vUv).rgb / n; float z = texture2D(dep, vUv).x; bool hall = false;
  if (hole > 0.5) { vec4 o = texture2D(patchC, vUv); a = a * (1.0 - o.a) + o.rgb; b = b * (1.0 - o.a) + o.rgb; if (o.a > 0.5) { z = texture2D(patchZ, vUv).x; hall = true; } } // 門開著：換成門洞裡的畫面
  vec4 h = inv * vec4(vec3(vUv, z) * 2.0 - 1.0, 1.0); vec3 p = h.xyz / h.w, F = feet + vec3(0.0, lift, 0.0), rel = p - F;
  float sh = 0.0; vec3 nh = normalize(vec3(sun.x, 0.0, sun.z)), ss = vec3(nh.z, 0.0, -nh.x);   // 影子：不管落在哪個家具上都一樣算
  float k = dot(rel, nh) / dot(sun, nh);
  if (k > 0.004 && k < 2.5) { vec2 q = cuv(rel - sun * k, ss); float r = 0.0015 + k * 0.03; if (q.x > -r && q.y > -r && q.x < 1.0 + r && q.y < 1.0 + r) for (int i = 0; i < 16; i++) { float f = float(i), an = f * 2.4; sh += chr(q + vec2(cos(an), sin(an)) * sqrt((f + 0.5) / 16.0) * r, 2.0).a; } sh /= 16.0; }
  vec3 fl = (p - feet) / tall; fl.x /= 1.0 + 1.6 * lie; float con = exp(-dot(fl.xz, fl.xz) * 34.0 / (1.0 + lift * 8.0)) * smoothstep(0.12, 0.0, abs(fl.y)) * 0.62 / (1.0 + lift * 12.0);
  vec3 col = grade(mix(a, b, sh) * (1.0 - con));
  if ((wet > 0.5 || sea > 0.5) && !hall && (p.z < bk - 4.56 || abs(p.x) > wide + 2.2)) { vec3 out1 = p - eye; float far1 = length(out1); col = outside(col, eye, out1 / far1, far1); } else col *= 1.0 + flash * 0.28;
  ${[0, 1, 2].map((i) => `if (obj[${i}] > 0.5) { vec3 m = p - mirC[${i}]; vec2 e = vec2(dot(m, mirU[${i}]), dot(m, mirV[${i}])) / mirS[${i}]; float g = mirF[${i}] > 0.5 ? max(e.x * e.x, e.y * e.y) : dot(e, e); if (abs(dot(m, mirN[${i}])) < 0.02 && g < 1.0) { vec4 o = objM[${i}] * vec4(p, 1.0); vec4 c = texture2D(objT${i}, o.xy / o.w * 0.5 + 0.5) * smoothstep(1.0, 0.97, g); col = col * (1.0 - c.a) + c.rgb * 0.93; } } // 你給她的東西
  if (mir[${i}] > 0.5) { vec3 m = p - mirC[${i}], N = mirN[${i}]; vec2 e = vec2(dot(m, mirU[${i}]), dot(m, mirV[${i}])) / mirS[${i}]; float g0 = mirF[${i}] > 0.5 ? max(e.x * e.x, e.y * e.y) : dot(e, e); // 鏡子裡的她：看到的是另外一面
    if (abs(dot(m, N)) < 0.02 && g0 < 1.0) { vec3 d = reflect(normalize(p - eye), N), ve = eye - 2.0 * dot(eye - mirC[${i}], N) * N - F, s2 = normalize(vec3(-ve.z, 0.0, ve.x)), n2 = cross(s2, vec3(0.0, 1.0, 0.0)); float t2 = dot(F - p, n2) / dot(d, n2);
      if (t2 > 0.0) { vec2 u = cuv(p + d * t2 - F, s2); if (u.x > 0.0 && u.y > 0.0 && u.x < 1.0 && u.y < 1.0) { vec4 g = textureLod(twin, u, max(0.0, log2(fwidth(u.x) * 500.0))); if (g.a > 0.001) col = mix(col, g.rgb / g.a * mix(vec3(0.76, 0.75, 0.74), vec3(0.88, 0.85, 0.81), sunny) * amb, g.a * smoothstep(1.0, 0.97, g0)); } } } }`).join('\n  ')}
  if (mark.y > -1.0) { float d = length((p - mark) * vec3(1.0, 2.5, 1.0)); col += vec3(1.0, 0.85, 0.55) * (smoothstep(0.012, 0.0, abs(d - 0.13)) * 0.5 + smoothstep(0.13, 0.0, d) * 0.12); }
  vec3 dir = normalize(p - eye), nn = cross(side, vec3(0.0, 1.0, 0.0)); float t = dot(F - eye, nn) / dot(dir, nn); vec3 w = eye + dir * t; vec2 q = cuv(w - F, side);
  float L = max(0.0, log2(fwidth(q.x) * 1000.0)); vec4 c = chr(q, L); vec4 cp = vp * vec4(w, 1.0);
  if (t > 0.0 && c.a > 0.001 && cp.z / cp.w * 0.5 + 0.5 < z + 0.00002 + 0.002 * (1.0 - z)) {
    vec3 m = c.rgb / c.a; m *= mix(vec3(0.84, 0.80, 0.76), vec3(0.96, 0.90, 0.84), sunny) * mix(0.93, 1.05, q.y) * (1.0 + tv) * amb;
    float rim = 1.0 - 0.5 * (chr(q + vec2(0.006, 0.008), max(L, 1.5)).a + chr(q + vec2(0.010, 0.006), max(L, 2.5)).a), glow = 1.0 - chr(q + vec2(0.04, 0.05), 5.5).a;
    m += vec3(1.0, 0.72, 0.42) * (rim * 0.65 + glow * 0.10) * mix(0.25, 1.0, sunny); col = mix(col, m, c.a);
  }
  vec2 v = vUv - 0.5; col *= 1.0 - dot(v, v) * 0.32; col += (hash(vUv * 997.0 + fract(time)) - 0.5) * 0.016; gl_FragColor = vec4(col, 1.0);
}`;
const U = Object.fromEntries(Object.entries({ lit: null, dim: null, dep: null, who, n: 1, time: 0, small: 0, tall: TALL, lift: 0, sunny: 1, lie: 0, inv: new THREE.Matrix4(), vp: new THREE.Matrix4(), eye: V(), feet: V(), side: V(1, 0, 0), sun: SUN, mark: V(0, -9, 0), tv: V(), amb: V(1, 1, 1), px: new THREE.Vector2(), wide: W / 2, bk: 4.4 - D, wet: 0, sea: 0, dark: 0, fire: 0, sky4: new THREE.Vector4(), wetK: 1, flash: 0, clock: 0, blur: 0, fog: new THREE.Vector4(), patchC: null, patchZ: null, hole: 0, twin, mir: [0, 0, 0], obj: [0, 0, 0], objT0: null, objT1: null, objT2: null, objM: [0, 1, 2].map(() => new THREE.Matrix4()), ...Object.fromEntries([['mirC', 'c'], ['mirN', 'n'], ['mirU', 'u'], ['mirV', 'v']].map(([k, q]) => [k, [0, 1, 2].map((i) => mirrors[i]?.[q] || V())])), mirS: [0, 1, 2].map((i) => new THREE.Vector2(mirrors[i]?.a || 1, mirrors[i]?.h || 1)), mirF: [0, 1, 2].map((i) => mirrors[i]?.flat || 0) }).map(([k, value]) => [k, { value }]));
const final = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FINAL, uniforms: U, depthTest: false, depthWrite: false });

// ---------- 她 ----------
// 一次只做一件事，排成一串：起身 → 走 → 跳上去 → 坐下／躺下。全部是寫好的規則，不是 AI
const bowl = find('櫻桃碗')?.getWorldPosition(V()), besideFood = (p) => bowl && Math.hypot(p.x - bowl.x, p.z - bowl.z) < 0.46 && Math.abs(p.y - bowl.y) < 0.06;
const TABLE = (() => { // 一開始坐在水果碗旁邊；沒有碗就站在房間中間
  const from = bowl ? bowl.clone().add(V(-0.305, 0.12, 0.05)) : V(0, 1.2, -1.2), h = cast(from, DOWN)[0], s = h && standNear(h); return s ? s.p : V(0, 0, -1);
})();
const her = { p: TABLE.clone(), lift: 0, mode: bowl ? 'eat' : 'play', sit: bowl ? 1 : 0, lie: 0, blanket: 0, walk: 0, step: 0, turn: 0, back: false, since: 0, squash: 0, sunny: 0.7, hop: 0 };
let plan = [], target = { p: TABLE.clone(), mode: her.mode };
const settle = () => ({ kind: 'settle', t: 0 });
const kindOf = (s) => (besideFood(s.p) ? 'eat' : s.cloth && s.p.y > 0.2 ? (s.lie ? 'sleep' : 'doze') : s.p.y > 0.06 ? 'idle' : 'play');
function sendTo(to) {
  { const q = plan[0]?.kind === 'jump' ? plan[0].b : her.p, hi = (v) => v.y > 0.06; if (q.distanceTo(to.p) >= 0.04 && !route(hi(q) ? cellAt(nearest(q, true)) : q, hi(to.p) ? cellAt(nearest(to.p, true)) : to.p)) return false; } // 走不到就別動
  const now = plan[0]?.kind === 'jump' ? [plan[0]] : [], from = (now[0] ? now[0].b : her.p).clone(), high = from.y > 0.06, up = to.p.y > 0.06; // 跳到一半就先跳完
  if (!to.keep) putDown(); plan = now; const asleep = her.lie > 0.05, moving = plan.length || her.walk > 0.2; if (her.sit > 0.05 || her.lie > 0.05) plan.push({ kind: 'rise', t: 0 });
  if (asleep) plan.push({ kind: 'rub', t: 0 }); if (!moving && !to.quiet) plan.push({ kind: 'alert', t: 0 }); // 聽到你叫她
  const end = () => { if (to.item) plan.push({ kind: 'pick', item: to.item, t: 0 }); plan.push(settle()); return true; };
  if (from.distanceTo(to.p) < 0.04) return end();
  const a = high ? cellAt(nearest(from, true)) : from, b = up ? cellAt(nearest(to.p, true)) : to.p, way = route(a, b);
  if (high) plan.push({ kind: 'jump', a: from, b: a, t: 0 });
  plan.push({ kind: 'walk', way, i: 0 }); if (up) plan.push({ kind: 'jump', a: null, b: to.p.clone(), t: 0 }); return end();
}
const STAND = new Set(['roomplay', 'splash', 'snowman', 'doodle', 'scare', 'smell', 'drink', 'cook', 'mirror', 'scope', 'bubble', 'fridge', 'closet', 'piano', 'game', 'act', 'play', 'ball', 'hug', 'look', 'water', 'knock', 'show', 'greet', 'hungry', 'full']); // 站著做的事，其他坐著
const toward = (v, to, k) => v + (to - v) * Math.min(1, k);
function live(dt) {
  if (her.held) { her.squash = toward(her.squash, 0, dt * 9); return; }
  const s = plan[0]; her.since += dt; if (!s && her.mode === 'play') { const t = (her.since - 0.6) % 16; her.sit = toward(her.sit, t > 5 && t < 9.6 ? 1 : 0, dt * 9); } her.squash = toward(her.squash, 0, dt * 9);
  if (!s) return;
  if (s.kind === 'rise') { const was = her.lie > 0.05; her.blanket = Math.max(0, her.blanket - dt * 4); if (her.blanket <= 0) her.lie = Math.max(0, her.lie - dt * 2.6); if (her.lie <= 0.02) { her.lie = 0; her.sit = Math.max(0, her.sit - dt * 3.6); } if (was || her.sit > 0) return; plan.shift(); }
  else if (s.kind === 'alert' || s.kind === 'rub') { s.t += dt; if (s.kind === 'alert') her.hop = Math.sin(clamp(s.t / 0.3) * 3.14) * 0.035; if (s.t > (s.kind === 'alert' ? 0.5 : 1.1)) { her.hop = 0; plan.shift(); } }
  else if (s.kind === 'do') stepDo(s, dt);
  else if (s.kind === 'teach') { her.mode = 'act'; her.since = 1; her.walk = 0; her.back = false; her.turn = 0; const f = teach.trial ? frameAt(teach.frames, Math.min(teach.trial.t, teach.trial.len - 0.001)) : { sit: teach.cur.body === '坐著' ? 1 : 0 }; her.sit = toward(her.sit, f.sit, dt * 9); if (teach.trial && (teach.trial.t += dt) > teach.trial.len) { teach.trial = null; teachView(); } }
  else if (s.kind === 'trip') { s.t += dt; her.walk = 0; her.back = false; her.squash = s.t < 0.3 ? 0.22 * Math.sin((s.t / 0.3) * 1.57) : her.squash; her.sit = s.t < 0.3 ? 0 : s.t < 1.7 ? Math.min(1, her.sit + dt * 9) : Math.max(0, her.sit - dt * 5); if (s.t > 2) { her.sit = 0; plan.shift(); } }
  else if (s.kind === 'walk') {
    const g = s.way[s.i + 1]; if (!g) { her.walk = 0; plan.shift(); return; }
    const d = g.clone().sub(her.p); d.y = 0; const l = d.length(), v = (games?.on ? 1.75 : 0.9) * dt; her.walk = toward(her.walk, 1, dt * 8); her.step += dt * 13;
    if (l > 1e-4) { const c = Math.abs(d.x) / l; her.turn = toward(her.turn, Math.sign(d.x) * c, dt * 12); her.back = d.z / l < (her.back ? -0.35 : -0.6); }
    if (l <= v) { her.p.x = g.x; her.p.z = g.z; s.i++; } else her.p.addScaledVector(d.divideScalar(l), v); her.p.y = 0.013; // 地毯的厚度
  } else if (s.kind === 'stair') { // 走樓梯
    s.t += dt / 0.3; const i = Math.floor(s.t), u = s.t - i, a = s.way[i], b = s.way[i + 1]; if (!b) { her.p.copy(s.way[s.way.length - 1]); her.walk = 0; her.back = false; plan.shift(); return; } if (s.at !== i) { s.at = i; sound(i % 2 ? 150 : 175, 0.05, 0.12); } const q = ease(clamp(u * 1.25)), rise = Math.max(0, b.y - a.y); her.p.set(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * (b.y > a.y ? Math.min(1, q * 1.5) : q * q) + 0.05 * Math.sin(q * 3.14), a.z + (b.z - a.z) * q); her.walk = 1; her.step += dt * 11; her.squash = u > 0.8 ? 0.06 : rise ? -0.03 : 0; her.turn = toward(her.turn, clamp((b.x - a.x) * 9, -1, 1), dt * 12); her.back = b.z < a.z - 0.05;
  } else if (s.kind === 'jump') {
    s.a ||= her.p.clone(); const far = s.a.distanceTo(s.b), time = 0.36 + far * 0.24, wind = 0.16; s.t += dt; her.walk = 0;
    if (s.t < wind) her.squash = 0.12 * Math.sin((s.t / wind) * 1.57); // 先蹲一下再跳
    else { const u = clamp((s.t - wind) / time), peak = Math.max(s.a.y, s.b.y) + 0.12, flat = ease(clamp((u - 0.12) / 0.76)); her.p.x = s.a.x + (s.b.x - s.a.x) * flat; her.p.z = s.a.z + (s.b.z - s.a.z) * flat; const m = 0.5; her.p.y = u < m ? s.a.y + (peak - s.a.y) * Math.sin((u / m) * 1.5708) : s.b.y + (peak - s.b.y) * Math.cos(((u - m) / (1 - m)) * 1.5708); her.squash = -0.07 * Math.sin(u * 3.14); her.back = s.b.z < s.a.z - 0.2 && u < 0.7; her.turn = toward(her.turn, clamp((s.b.x - s.a.x) * 2, -1, 1), dt * 9); if (u >= 1) { her.p.copy(s.b); her.squash = 0.2; plan.shift(); } }
  } else if (s.kind === 'pick') { // 彎腰撿起來
    s.t += dt; her.walk = 0; her.back = false; her.turn = toward(her.turn, clamp((s.item.land.x - her.p.x) * 8, -1, 1), dt * 12); if (!s.got && !things.landed(s.item)) s.t = Math.min(s.t, 0.2);
    if (s.t > 0.2) her.squash = 0.12 * Math.sin(clamp((s.t - 0.2) / 0.5) * 3.14);
    if (s.t > 0.45 && !s.got) { s.got = true; if (things.list.includes(s.item)) { things.remove(s.item); her.item = { give: s.item.give, stage: s.item.stage, shown: s.item.shown }; if (!target.self) { gain('mood', 6); near1(3); } gotIt(s.item.give); } else target.mode = 'play'; }
    if (s.t > 0.75) plan.shift();
  } else {
    if (!s.t) { if (target.own && !her.item) her.item = { give: target.own, stage: 0, own: true }; her.p.y = target.p.y; her.mode = target.mode; her.since = 0; if (DO[target.name]) { note1(DO[target.name][0]); if (!target.self) hoped(`做:${DO[target.name][0]}`); } her.back = false; her.walk = 0; } s.t += dt; her.turn = toward(her.turn, 0, dt * 8); her.walk = 0;
    if (STAND.has(her.mode)) { if (s.t > (her.mode === 'act' ? 0.2 : 0.6)) plan.shift(); return; }
    if (s.t > 0.75) her.sit = Math.min(1, her.sit + dt * 4.2);
    if (her.mode === 'huddle' ? s.t > 0.8 : her.mode === 'sleep' && s.t > 3) { her.lie = Math.min(1, her.lie + dt * 1.8); if (her.lie >= 1) her.blanket = Math.min(1, her.blanket + dt * 2); }
    if (her.sit >= 1 && (!['sleep', 'huddle'].includes(her.mode) || her.blanket >= 1)) plan.shift();
  }
}
// 她在每個地方演的一整段。手的座標、表情寫目標值，中間的過渡由下面的 pose 補
const REST = [[446, 718], [554, 718]], UP = [[150, 372], [850, 372]], CHEEKS = [[350, 604], [650, 604]], BELLY = [[430, 770], [570, 770]];
const span = (t, a, b) => ease((t - a) / (b - a)), within = (t, a, b) => t >= a && t < b, hopping = (t, n) => Math.abs(Math.sin(t * n));
function act(T) {
  if (her.held) return heldPose(T); const s = acting(T), k = plan[0]?.kind; if (her.touch && !plan.length) return touched(s, T);
  if (!k && ['play', 'idle'].includes(her.mode) && (needs.mood < 25 || needs.food < 15)) { s.eyes = ''; s.mouth = 'pout'; s.lid = Math.max(s.lid, 0.4); s.ear = -0.6; s.float = null; s.hop = 0; s.nod = 10; s.hands = needs.food < 15 ? BELLY : REST; } // 餓了或沒人理，提不起勁
  if (!her.item || !['walk', 'stair', 'jump', 'alert', 'rise'].includes(k)) return s;
  s.hands = [[424, 735], [576, 735]]; s.hold = { img: her.item.give.stages[her.item.stage], size: 215 }; return s; // 抱著東西走
}
const blank = { lid: 0.1, mouth: 'cat', eyes: '', turn: 0, back: null, tilt: 0, brow: 0, puff: 0, chew: 0, nod: 0, lean: 0, ear: 0, kick: 0, hop: 0, press: 0, food: -1, foodAt: null, sign: '', float: null, zzz: -1, hands: REST };
const heldPose = (T) => { const w = Math.sin(T * 11); return { ...blank, back: false, lid: 0, eyes: 'squeeze', mouth: 'big', brow: 1, ear: 0.8 * w, tilt: 0.09 * w, lean: -her.sway * 0.25, press: -0.06, hands: [[190 + 40 * w, 470 + 50 * w], [810 + 40 * w, 470 - 50 * w]] }; }; // 被拎起來，手腳亂揮
function touched(s, T) { // 摸頭、戳臉、搔肚子。睡著時只會夢到開心的事
  const { kind, t } = her.touch, q = Math.sin(t * 11); if (her.lie > 0.5) return { ...s, mouth: 'smile', ear: 0.4 * q, float: { name: 'mark_heart', t } };
  if (kind === 'gaze') { const w = Math.sin(t * 2.1), up = t % 5.8 < 1.2; return { ...s, back: true, turn: 0, nod: -14 + 3 * w, tilt: 0.04 * w, ear: up ? 1 : 0.4 * w, hop: up ? 0.05 * Math.abs(Math.sin(t * 7)) : 0, hands: up ? [[250, 470], [750, 470]] : [[420, 690], [580, 690]] }; }
  if (kind === 'think') return { ...s, turn: 0.35, lid: 0.1, look: 0.6, tilt: 0.12, mouth: 'flat', brow: 1, ear: 0.3 * Math.sin(t * 4), ...(her.item || ['read', 'eat', 'munch', 'water', 'type'].includes(her.mode) ? {} : { hands: [REST[0], [560, 650]] }) };
  if (kind === 'dodge') return { ...blank, hold: null, puff: 1, brow: -1, eyes: 'squeeze', mouth: 'pout', turn: her.touch.side * 0.9, lean: her.touch.side * 0.12, ear: -0.8, hands: [[400, 690], [600, 690]] };
  if (kind === 'sneeze') return { ...blank, hold: null, ...(t < 0.75 ? { lid: 0.65, mouth: 'o', nod: -14, tilt: -0.07, press: -0.05, hands: [REST[0], [560, 640]] } : t < 1.15 ? { eyes: 'squeeze', mouth: 'yawn', nod: 30, press: 0.12, ear: 1, hands: [[470, 640], [530, 640]] } : { lid: 0.4, mouth: 'flat', ear: -0.4, hands: [REST[0], [540, 610]] }) };
  if (kind === 'hiccup') { const u = t % 1; return { ...blank, hold: null, hop: u < 0.22 ? 0.05 * Math.sin((u / 0.22) * 3.14) : 0, lid: u < 0.3 ? 0 : 0.25, mouth: u < 0.25 ? 'o' : 'pout', ear: u < 0.25 ? 1 : -0.2, hands: [REST[0], [540, 630]], press: u < 0.25 ? -0.06 : 0 }; }
  if (kind === 'butterfly') return { ...blank, hold: null, eyes: t > 6 ? '' : 'spark', lid: 0, turn: t < 6 ? 0.8 * Math.sin(t * 1.3) : 0, mouth: t > 6 ? 'cat' : 'o', nod: t > 6 ? -6 : -12, ear: 0.7, hands: t < 6 ? [REST[0], [700 + 90 * Math.sin(t * 1.3), 420]] : [[330, 640], [670, 640]] };
  if (kind === 'scared') return { ...blank, hold: null, lid: 0, mouth: 'chew', brow: 1, ear: -0.9, turn: 0.4 * Math.sin(t * 1.4), press: 0.05 + 0.012 * Math.sin(t * 45), hands: CHEEKS };
  const h = her.item && !['read', 'water'].includes(her.mode) ? { hands: [[424, 735], [576, 735]], hold: { img: her.item.give.stages[her.item.stage], size: 215 } } : { hold: null }, base = { ...blank, kick: s.kick, food: -1, foodAt: null, ...h };
  if (kind === 'head') return { ...base, eyes: 'happy', mouth: 'smile', nod: 18 + 5 * q, press: 0.05 + 0.02 * q, tilt: 0.08 * Math.sin(t * 5.5), ear: -0.35 + 0.2 * q, float: { name: 'mark_heart', t } };
  if (kind === 'face') return t < 0.9 ? { ...base, eyes: 'squeeze', mouth: 'flat', puff: 1, turn: her.touch.side * 0.5, tilt: her.touch.side * 0.1, ear: 1 } : { ...base, lid: 0.35, mouth: 'pout', puff: 1, turn: -her.touch.side * 0.3, brow: 1, ear: -0.4, hands: h.hands || CHEEKS };
  return { ...base, eyes: 'happy', mouth: 'big', press: 0.04 * Math.sin(t * 26), tilt: 0.1 * q, lean: 0.05 * q, ear: 0.7, hands: h.hands || BELLY, float: { name: 'mark_note', t } };
}
const HOP = 0.95, KNOCKS = [0.35, 0.65, 0.95, 1.6, 1.9];
function acting(T) {
  const s = { lid: 0.12, mouth: 'cat', eyes: '', turn: 0, back: null, tilt: 0, brow: 0, puff: 0, chew: 0, nod: 0, lean: 0, ear: 0, kick: 0, hop: 0, press: 0, food: -1, foodAt: null, sign: '', float: null, zzz: -1, hands: REST };
  const a = her.since, p = plan[0], k = p?.kind;
  const munch = (t) => { s.eyes = 'happy'; s.puff = 1; s.chew = hopping(t, 11); s.mouth = Math.sin(t * 22) > 0 ? 'chew' : 'flat'; s.press = 0.022 * Math.sin(t * 22); s.tilt = 0.06 * Math.sin(t * 5.5); s.kick = t * 11; s.ear = 0.35 + 0.3 * Math.sin(t * 11); };
  if (k === 'do' || k === 'teach' || (!k && her.mode === 'act') || (k === 'settle' && target.mode === 'act')) { // 照步驟演
    const f = k === 'do' ? doing(p) : k !== 'teach' ? {} : teach.trial ? frameAt(teach.frames, Math.min(teach.trial.t, teach.trial.len - 0.001)) : { ...frameAt([{ ...teach.cur, sec: 9 }], 4.5), hop: 0, press: { 跳起來: 0.1, 趴低: 0.2 }[teach.cur.body] || 0, roll: { 躺平: 0.25, 倒過來: 0.5 }[teach.cur.body] || 0 }, still1 = k === 'teach' || p?.frames; f.ground = !!still1 && [0.25, 0.5].includes(f.roll);
    const r = { ...s, ...f }; if (her.item && !f.hands) r.hands = [[424, 735], [576, 735]]; if (her.item && k !== 'teach') r.hold = { img: her.item.give.stages[her.item.stage], size: f.big || 200, ...(p?.move && MOVES[p.move]?.seated && f.hands ? { x: f.hands[0][0], y: f.hands[0][1] } : {}), over: !!f.big }; return r;
  }
  if (her.mode === 'game' && k !== 'walk') return games.pose(s);
  if (k === 'alert') return { ...s, lid: 0, eyes: 'spark', mouth: 'o', ear: 1, sign: '!', brow: 1, hands: [[330, 610], [670, 610]] };
  if (k === 'rub') return { ...s, lid: 1, mouth: 'flat', ear: -0.5, tilt: 0.05, hands: [[446, 718], [590 + 12 * Math.sin(T * 17), 512]] };
  if (k === 'trip') return p.t < 0.45 ? { ...s, eyes: 'squeeze', mouth: 'big', hands: UP, ear: 1, tilt: 0.16 } : { ...s, lid: 0.25, mouth: 'pout', puff: 1, brow: 1, ear: -0.7, tilt: 0.08, hands: [[400, 800], [600, 800]] };
  if (k === 'rise') return { ...s, lid: her.lie > 0.2 ? 0.8 : 0.3, mouth: 'flat' };
  if (k === 'walk' || k === 'stair') { const w = Math.sin(her.step); return { ...s, lid: 0.05, mouth: 'big', ear: 0.3 + 0.35 * hopping(her.step, 1), lean: her.turn * 0.07, hands: [[384 + w * 62, 752 - Math.max(0, w) * 34], [616 + w * 62, 752 - Math.max(0, -w) * 34]] }; }
  if (k === 'jump') return p.t < 0.16 ? { ...s, lid: 0.3, mouth: 'pout', ear: -0.4, hands: [[360, 800], [640, 800]] } : { ...s, lid: 0, eyes: 'spark', mouth: 'o', ear: 1, hands: UP };
  if (k === 'pick') return { ...s, lid: 0, eyes: p.got ? 'spark' : '', mouth: p.got ? 'big' : 'o', ear: 0.8, turn: her.turn, lean: her.turn * 0.12, hands: p.got ? [[424, 735], [576, 735]] : [[500 + her.turn * 150, 850], [540 + her.turn * 190, 850]], hold: p.got && her.item ? { img: her.item.give.stages[her.item.stage], size: 215 } : null };
  const mine = her.item && her.item.give.stages[her.item.stage], F = her.face || 1;
  if (a < 0.75 && (mine || ['drink', 'cook', 'fridge', 'closet', 'mirror', 'piano', 'scope', 'bubble', 'draw', 'type', 'watch', 'water', 'read', 'knock', 'greet'].includes(her.mode))) return { ...s, eyes: 'happy', mouth: 'big', ear: 0.8, hands: [[424, 735], [576, 735]], hold: mine && { img: mine, size: 215 } };
  if (a < 0.75) return { ...s, eyes: 'happy', mouth: 'big', ear: 0.8, hands: her.mode === 'sleep' ? REST : [[150, 520], [850, 520]] }; // 到了！
  const beat = Math.sin(T * 8.4);
  const both = (x, y, w) => [[x - w, y], [x + w, y]], show = (size, o) => ({ img: mine, size, ...o });
  if (her.mode === 'roomplay' && frolic) { frolic.p.pose(s, a - 0.75);
  } else if (her.mode === 'splash') { // 踩水坑：蹲一下、跳起來、用力踩
    const t = a - 0.75, u = (t % HOP) / HOP, up = u > 0.24 ? Math.sin(((u - 0.24) / 0.76) * 3.14) : 0; s.hop = t < 13.2 ? 0.13 * up : 0; s.press = u < 0.24 ? 0.14 * Math.sin((u / 0.24) * 3.14) : -0.03; s.eyes = up > 0.3 ? 'spark' : 'happy'; s.lid = 0; s.mouth = 'big'; s.ear = up > 0.2 ? 1 : -0.4; s.hands = [[230 - 60 * up, 600 - 190 * up], [642, 690]]; s.tilt = 0.06 * Math.sin(t * 3.3); if (t > 13.2) { s.eyes = 'happy'; s.float = { name: 'mark_note', t: t - 13.2 }; s.hands = [[150, 372], [642, 690]]; }
  } else if (her.mode === 'snowman') { // 堆雪人：趴低滾雪球 → 拍一拍 → 完成
    const t = a - 0.75, done = rainy.man.n >= 3, w = Math.sin(t * 6); if (done) { s.hands = UP; s.eyes = 'happy'; s.mouth = 'big'; s.hop = 0.05 * hopping(t, 7); s.ear = 0.9; s.float = { name: 'mark_heart', t }; } else { const pat = t % 4.2 > 2.9; s.turn = F * 0.8; s.press = 0.13 + 0.03 * w; s.lean = F * (0.08 + 0.05 * w); s.nod = 18; s.lid = 0.05; s.mouth = pat ? 'smile' : 'pout'; s.ear = 0.3 * w; const k = pat ? 40 * hopping(t, 10) : 0; s.hands = [[500 + F * (170 + 40 * w), 800 - k], [500 + F * (250 + 40 * w), 830 - k]]; }
  } else if (her.mode === 'doodle') { // 對著玻璃哈氣，再用手指畫
    const t = a - 0.75, q = glass?.tip(); s.lid = 0; s.nod = -6; if (t < 1.6) { s.mouth = t < 0.5 ? 'big' : 'o'; s.puff = t < 0.5 ? 1 : 0; s.press = 0.05 * Math.sin(t * 2); s.turn = 0.35; s.hands = [REST[0], [610, 640]]; } else if (q && t < 6.4) { s.turn = 0.4; s.look = 0.8; s.hands = [REST[0], [clamp(500 + (q[0] - 0.5) * 1798, 560, 930), clamp(527 + (q[1] - 0.5) * 1291, 210, 720)]]; s.reach = [1, 1.35]; s.mouth = 'cat'; s.ear = 0.3 * Math.sin(t * 6); s.over = true; } else { s.eyes = 'happy'; s.mouth = 'big'; s.hands = [REST[0], [830, 560 + 20 * Math.sin(t * 9)]]; s.reach = [1, 1.3]; s.ear = 0.8; s.tilt = 0.06 * Math.sin(t * 4); }
  } else if (her.mode === 'huddle') { // 打雷：整個人縮進被子，只露出眼睛
    const jump = flashT < 2.6; s.lid = 0; s.eyes = jump ? 'squeeze' : ''; s.mouth = 'chew'; s.brow = 1; s.ear = -0.9; s.press = 0.012 * Math.sin(T * 40) + (jump ? 0.05 : 0); s.tuck = her.blanket * 74; s.look = Math.sin(a * 0.9);
  } else if (her.mode === 'scare') { // 沒有床的房間：跑來你這裡躲
    const jump = flashT < 2.6; s.lid = 0; s.eyes = jump ? 'squeeze' : ''; s.mouth = jump ? 'o' : 'chew'; s.brow = 1; s.ear = -0.9; s.press = 0.05 + 0.012 * Math.sin(T * 42); s.turn = jump ? 0 : 0.35 * Math.sin(a * 1.3); s.hands = jump ? [[410, 560], [590, 560]] : [[400, 660], [600, 660]]; s.reach = [1.3, 1.3];
  } else if (her.mode === 'smell') { // 聞花瓶裡的花
    const t = a - 0.75, u = span(t, 0.2, 1) * (1 - span(t, 3.6, 4.2)); s.turn = F * 0.7 * u; s.lean = F * 0.1 * u; s.nod = -8 * u; s.eyes = 'happy'; s.mouth = t < 3.6 ? 'smile' : 'big'; s.press = 0.03 * Math.sin(t * 3) * u; s.hands = [[430, 700], [570, 700]]; s.ear = 0.5; if (t > 3.8) { s.hands = CHEEKS; s.float = { name: 'mark_heart', t: t - 3.8 }; }
  } else if (her.mode === 'drink') { // 看看水 → 咕嚕咕嚕 → 哈～
    const t = (a - 0.75) % 7, u = span(t, 0.9, 1.4) * (1 - span(t, 3.6, 4)), g = within(t, 1.4, 3.6); s.hold = { img: tools.cup, size: 170, x: 500, y: 742 - 128 * u, rot: -0.25 * u, over: true }; s.hands = both(500, 758 - 130 * u, 74); s.lid = g ? 1 : 0.05; s.nod = -12 * u; s.press = g ? 0.03 * Math.sin(t * 14) : 0; s.mouth = 'smile'; s.ear = 0.2; if (t > 4) { s.eyes = 'happy'; s.mouth = t < 5 ? 'yawn' : 'big'; s.ear = 0.7; s.tilt = 0.06 * Math.sin(t * 5); }
  } else if (her.mode === 'cook') { // 每道菜的動作在 cook.js
    cookPose(s, a - 0.75, dishNow, tools, CHEEKS);
  } else if (her.mode === 'closet') { // 開衣櫃：左挑右挑，拿出來比一比
    s.back = a > 0.6 && a < 3.4; s.hands = a < 3.4 ? [[330 + 30 * Math.sin(a * 5), 560], [670 + 30 * Math.sin(a * 5), 520 + 40 * Math.sin(a * 3.4)]] : [[300, 420], [700, 420]]; s.tilt = 0.08 * Math.sin(a * 3); s.lean = 0.05 * Math.sin(a * 2.2); s.ear = 0.5; s.eyes = a < 3.4 ? '' : 'spark'; s.mouth = 'big'; if (a > 3.4) s.hop = 0.04 * Math.abs(Math.sin(a * 7));
  } else if (her.mode === 'fridge' && cold) { // 冷凍庫太高了，跳起來拿
    s.back = a > 0.6; s.hands = [[360, 330], [640, 330]]; s.hop = a > 0.9 ? 0.16 * Math.abs(Math.sin((a - 0.9) * 4.4)) : 0; s.press = 0.05 * Math.max(0, 1 - s.hop * 20); s.ear = 0.6; s.mouth = 'o';
  } else if (her.mode === 'fridge') { s.back = a > 0.9; s.press = 0.05 + 0.05 * Math.sin(a * 9); s.lean = 0.08 * Math.sin(a * 3.2); s.ear = 0.4 * Math.sin(a * 8); // 整個人鑽進去找
  } else if (her.mode === 'mirror') { // 照鏡子：擺姿勢、轉一圈、對自己笑
const t = (a - 0.75) % 10; s.turn = 0.35; s.lid = 0; s.back = true; if (t < 2.8) { s.hands = both(500, 604, 150); s.mouth = 'cat'; s.tilt = 0.1 * Math.sin(t * 3); s.eyes = 'spark'; } else if (t < 5.4) { s.hands = [[388, 748], [700, 380 + 24 * Math.sin(t * 9)]]; s.mouth = 'big'; s.eyes = 'happy'; s.lean = 0.05; s.ear = 0.5; } else if (t < 6.8) { const q = span(t, 5.4, 6.8) * 6.283; s.turn = Math.sin(q); s.back = Math.cos(q) > 0.1; s.hands = [[236, 690], [764, 690]]; s.mouth = 'big'; s.eyes = 'happy'; s.hop = 0.03 * Math.abs(Math.sin(q)); } else if (t < 8.4) { s.hands = CHEEKS; s.eyes = 'happy'; s.mouth = 'smile'; s.tilt = 0.08 * Math.sin(t * 5); } else { s.back = false; s.turn = 0; s.hands = CHEEKS; s.eyes = 'happy'; s.mouth = 'big'; s.float = { name: 'mark_heart', t: t - 8.4 }; s.tilt = 0.08 * Math.sin(t * 5); } // 先看鏡子，最後回頭問你好不好看
  } else if (her.mode === 'piano') { // 彈琴：手跟著音符跳
    const n = TUNE.at, b = n % 2, k = Math.max(0, 1 - TUNE.gap * 5); s.hands = [[420 + (n * 37) % 70, 760 - (b ? 34 * k : 0)], [530 + (n * 53) % 80, 760 - (b ? 0 : 34 * k)]]; s.nod = 8 + 8 * k; s.tilt = 0.08 * Math.sin(a * 2.4); s.lean = 0.04 * Math.sin(a * 2.4); s.eyes = a % 9 < 5 ? 'happy' : ''; s.lid = 0.3; s.mouth = a % 9 < 5 ? 'smile' : 'cat'; s.ear = 0.3 * k; s.float = { name: 'mark_note', t: a };
  } else if (her.mode === 'scope') { // 看望遠鏡 → 發現東西 → 指給你看
    const t = (a - 0.75) % 9; s.turn = F * 0.85; s.lean = F * 0.07; if (t < 4.4) { const h = [500 + F * 150, 540]; s.eyes = 'squeeze'; s.mouth = 'o'; s.hands = F > 0 ? [REST[0], h] : [h, REST[1]]; s.press = 0.04 + 0.01 * Math.sin(t * 6); } else if (t < 6.6) { s.lean = 0; s.turn = 0; s.eyes = 'spark'; s.lid = 0; s.mouth = 'big'; const h = [500 + F * 330, 400]; s.hands = F > 0 ? [REST[0], h] : [h, REST[1]]; s.ear = 1; s.hop = 0.03 * hopping(t, 8); } else { s.turn = 0; s.lean = 0; s.eyes = 'happy'; s.mouth = 'smile'; s.hands = CHEEKS; s.float = { name: 'mark_heart', t: t - 6.6 }; }
  } else if (her.mode === 'bubble') { // 吹泡泡 → 看它們飛
    const t = (a - 0.75) % 5.6, u = within(t, 0.4, 2.6); s.turn = 0.35; s.hands = [[430, 770], [628, 700]]; s.hold = { img: tools.wand, size: 235, x: 640, y: 622, rot: -0.12, over: true }; s.mouth = u ? 'o' : 'big'; s.puff = u ? 1 : 0; s.lid = 0; s.press = u ? 0.03 : 0; s.eyes = u ? '' : 'spark'; s.nod = u ? 4 : -14; s.ear = u ? 0 : 0.8; if (!u) s.turn = 0.6 * Math.sin(t * 2);
  } else if (her.mode === 'draw') { // 坐在地上畫圖、寫字
    const t = a - 0.75, w = Math.sin(t * 9), x = 560 + 60 * Math.sin(t * 1.7); s.hold = { img: tools.paper, size: 300, x: 500, y: 842, rot: 0.03 }; s.hands = [[356, 850], [x + 16 * w, 816 + 10 * Math.cos(t * 7)]]; s.also = { img: tools.crayon, size: 96, x: x + 16 * w + 14, y: 776 + 10 * Math.cos(t * 7), rot: 0.45 }; s.nod = 22; s.lid = 0.3; s.look = 0.5 * Math.sin(t * 1.7); s.mouth = t % 5 < 3.4 ? 'cat' : 'o'; s.tilt = 0.06 * Math.sin(t * 1.7); s.kick = t * 4;
  } else if (her.mode === 'ball') { // 左右手拋球 → 頂在頭上 → 抱著跳
    const t = (a - 0.75) % 10.4;
    if (t < 4.8) { const n = Math.floor(t / 0.8), u = (t % 0.8) / 0.8, h = 4 * u * (1 - u), g = n % 2 ? -1 : 1, x = 500 - g * 270 * (1 - 2 * u); s.hold = show(190, { x, y: 625 - h * 470, rot: x / 60 }); s.hands = [[230, 700 + (g > 0 ? 40 * (1 - u) : 40 * u)], [770, 700 + (g > 0 ? 40 * u : 40 * (1 - u))]]; s.turn = ((x - 500) / 270) * 0.55; s.nod = -10 * h; s.lid = 0; s.brow = 1; s.mouth = h > 0.6 ? 'o' : 'big'; s.press = 0.04 * Math.cos(u * 6.283); s.ear = 0.6; }
    else if (t < 7.8) { const w = Math.sin(t * 5); s.tilt = 0.07 * w; s.hold = show(160, { x: 500 + s.tilt * 540, y: 92, rot: w * 0.6 }); s.hands = [[176, 590 + 26 * w], [824, 590 - 26 * w]]; s.lean = -0.04 * w; s.eyes = t > 6.6 ? 'happy' : ''; s.lid = 0; s.mouth = t > 6.6 ? 'big' : 'pout'; s.press = 0.05; s.ear = 0.3; }
    else { const u = ((t - 7.8) % 0.65) / 0.65; s.hop = 0.05 * Math.sin(u * 3.14); s.hands = both(500, 735, 92); s.hold = show(230); s.eyes = 'happy'; s.mouth = 'big'; s.ear = 0.8; s.float = { name: 'mark_note', t: t - 7.8 }; }
  } else if (her.mode === 'hug') { // 抱緊 → 抱著跳舞 → 跟它說話
    const t = (a - 0.75) % 10; s.hold = show(265); s.hands = both(500, 735, 96);
    if (t < 3.6) { const u = Math.sin(t * 5); s.eyes = 'happy'; s.mouth = 'smile'; s.tilt = 0.1 * u; s.nod = 14; s.press = 0.025 * Math.sin(t * 10); s.ear = 0.5; s.float = { name: 'mark_heart', t }; s.hold.rot = 0.1 * u; }
    else if (t < 6.6) { const u = Math.sin(t * 7); s.hands = both(500 + u * 105, 725, 92); s.lean = u * 0.09; s.turn = u * 0.5; s.hop = hopping(t, 7) * 0.03; s.eyes = 'happy'; s.mouth = 'big'; s.ear = 0.8; s.hold.rot = u * 0.22; s.float = { name: 'mark_note', t }; }
    else { s.hands = both(600, 715, 90); s.turn = 0.6; s.tilt = 0.09; s.nod = 10; s.lid = 0.15; s.mouth = Math.sin(t * 15) > 0 ? 'smile' : 'flat'; s.ear = 0.3 * Math.sin(t * 6); s.hold.rot = 0.1 * Math.sin(t * 6); }
  } else if (her.mode === 'look') { // 左看右看 → 湊近聞 → 舉起來揮
    const t = (a - 0.75) % 9.5; s.hold = show(235);
    if (t < 3.2) { const g = t < 1.6 ? 1 : -1; s.hands = both(500 + g * 125, 690, 66); s.turn = g * 0.7; s.lid = 0; s.eyes = 'spark'; s.mouth = 'o'; s.tilt = g * 0.08; s.ear = 0.8; s.hold.rot = g * 0.1; }
    else if (t < 6) { s.hands = both(500, 712, 72); s.eyes = 'happy'; s.mouth = 'smile'; s.nod = 16; s.press = 0.035 * Math.sin(t * 4); s.ear = 0.4; s.float = { name: 'mark_heart', t: t - 3.2 }; }
    else { const w = Math.sin(t * 8); s.hands = [REST[0], [812 + 26 * w, 470]]; s.hold = show(220, { x: 826 + 30 * w, y: 380, rot: 0.2 * w }); s.eyes = 'happy'; s.mouth = 'big'; s.tilt = 0.07 * w; s.ear = 0.6; s.float = { name: 'mark_note', t: t - 6 }; }
  } else if (her.mode === 'read') { // 看書：翻頁、看到好笑的地方
    const t = (a - 0.75) % 11, flip = t < 6 ? t % 3 : -1, u = span(flip, 2.3, 2.75); s.hold = { img: tools.book_open, size: 330, x: 500, y: 812 }; s.hands = [[362, 830], [638 - 250 * Math.sin(u * 3.14), 830 - 70 * Math.sin(u * 3.14)]]; s.nod = 12; s.lid = 0.38; s.look = 0.6 * Math.sin(t * 2.4); s.mouth = 'cat'; s.ear = 0.15 * Math.sin(t * 2); s.kick = t * 3;
    if (within(t, 6, 7.4)) { s.lid = 0; s.brow = 1; s.mouth = 'o'; s.ear = 1; s.eyes = 'spark'; } else if (within(t, 7.4, 9.6)) { s.eyes = 'happy'; s.mouth = 'big'; s.press = 0.03 * Math.sin(t * 22); s.tilt = 0.07 * Math.sin(t * 5); s.kick = t * 10; s.ear = 0.6; s.float = { name: 'mark_note', t: t - 7.4 }; }
  } else if (her.mode === 'type') { // 用電腦：啪啪啪打字 → 發現什麼 → 完成！
    const t = (a - 0.75) % 10, tap = (o) => 34 * Math.max(0, Math.sin(t * 19 + o)); s.turn = F * 0.75; s.hands = [[430 + F * 90, 806 - tap(0)], [560 + F * 90, 806 - tap(3.14)]]; s.lean = F * 0.05; s.lid = 0.12; s.mouth = 'cat'; s.ear = 0.2 * Math.sin(t * 9);
    if (within(t, 5, 6.6)) { s.hands = [[430 + F * 70, 780], [560 + F * 70, 780]]; s.eyes = 'spark'; s.lid = 0; s.mouth = 'o'; s.lean = F * 0.11; s.brow = 1; s.ear = 1; } else if (t > 8) { s.turn = 0; s.lean = 0; s.hands = UP; s.eyes = 'happy'; s.mouth = 'big'; s.press = 0.03 * Math.sin(t * 16); s.ear = 0.8; s.float = { name: 'mark_note', t: t - 8 }; }
  } else if (her.mode === 'watch') { // 看電視：盯著看 → 大笑 → 湊近 → 回頭叫你一起看
    const t = (a - 0.75) % 12.5; s.turn = F * 0.85; s.hands = [[400, 800], [600, 800]]; s.lid = 0.05; s.kick = t * 5; s.ear = 0.3 * Math.sin(t * 5); s.tilt = 0.05 * Math.sin(t * 2.5);
    if (within(t, 3.8, 6.2)) { s.eyes = 'happy'; s.mouth = 'big'; s.press = 0.035 * Math.sin(t * 20); s.hands = BELLY; s.kick = t * 14; s.ear = 0.6; } else if (within(t, 6.2, 9)) { s.eyes = 'spark'; s.lid = 0; s.mouth = 'o'; s.lean = F * 0.1; s.ear = 1; s.brow = 1; s.hands = both(500 + F * 40, 700, 50); } else if (t >= 9) { const h = [500 + F * 335, 560 + 22 * Math.sin(t * 13)]; s.turn = 0; s.eyes = 'happy'; s.mouth = 'big'; s.hands = F > 0 ? [REST[0], h] : [h, REST[1]]; s.ear = 0.7; }
  } else if (her.mode === 'water') { // 澆花 → 擦汗 → 滿意
    const t = (a - 0.75) % 9.5, low = [500 - F * 80, 740]; s.lid = 0.1; const u = span(t, 0.1, 0.7) * (1 - span(t, 5, 5.5)), h = [500 + F * (110 + 120 * u), 735 - 75 * u]; s.turn = F * 0.75 * u; s.lean = F * 0.06 * u; s.hands = F > 0 ? [low, h] : [h, low]; s.hold = { img: tools.can, size: 245, x: h[0] + F * 45, y: h[1] + 5, rot: F * 0.5 * u, flip: F > 0 }; s.mouth = 'smile'; s.ear = 0.3 * Math.sin(t * 5);
    if (within(t, 0.8, 4.9)) s.drops = { x: h[0] + F * 150, y: h[1] - 2, dir: F, t }; if (within(t, 5.6, 7)) { const w = [500 - F * 84 + 24 * Math.sin(t * 12), 440]; s.hands = F > 0 ? [w, h] : [h, w]; s.eyes = 'happy'; s.mouth = 'o'; } else if (t >= 7) { s.eyes = 'happy'; s.mouth = 'big'; s.press = 0.03 * Math.sin(t * 12); s.ear = 0.7; s.float = { name: 'mark_heart', t: t - 7 }; }
  } else if (her.mode === 'knock') { // 走到玻璃前面敲 → 貼著聽有沒有人 → 揮手
    const t = (a - 0.75) % 7; s.lid = 0;
    if (t < 2.3) { const hit = Math.max(0, ...KNOCKS.map((q) => 1 - Math.abs(t - q) / 0.11)); s.hands = [[338, 640], [652, 585]]; s.reach = [1.7, 1.55 + 0.75 * hit]; s.nod = 6; s.press = -0.02 + 0.03 * hit; s.mouth = 'o'; s.brow = 1; s.ear = 0.8; s.over = true; }
    else if (t < 4.3) { s.tilt = 0.16; s.turn = 0.35; s.mouth = 'cat'; s.brow = 1; s.ear = 0.5 + 0.5 * Math.sin(t * 9); s.hands = [[338, 640], [806, 500]]; s.reach = [1.7, 1]; }
    else { s.eyes = 'happy'; s.mouth = 'big'; s.hands = [REST[0], [852 + 44 * Math.sin(t * 15), 392]]; s.reach = [1, 1.35]; s.tilt = 0.07; s.hop = hopping(t, 7) * 0.02; s.ear = 0.7; }
  } else if (her.mode === 'show') { // 把東西舉到螢幕前
    const t = (a - 0.75) % 8, u = span(t, 0.1, 0.7) * (1 - span(t, 5.6, 6.2)), w = Math.sin(t * 3.4) * u, size = 225 + 245 * u, y = 735 + 75 * u; s.hold = show(size, { x: 500 + w * 14, y, rot: 0.06 * w, over: true, cover: true }); s.hands = both(500 + w * 14, y + 10, size * 0.46); s.reach = [1 + 0.5 * u, 1 + 0.5 * u]; s.lid = 0; s.brow = u; s.eyes = t > 2.6 && u > 0.9 ? 'happy' : 'spark'; s.mouth = 'big'; s.ear = 0.7; s.tilt = -0.05 * w; s.press = 0.02 * Math.sin(t * 7); if (t > 6.2) { s.eyes = 'happy'; s.float = { name: 'mark_heart', t: t - 6.2 }; }
  } else if (her.mode === 'hungry') { // 摸肚子 → 敲敲你 → 指嘴巴
    const t = (a - 0.75) % 6.5; s.lid = 0.3; s.mouth = 'pout'; s.brow = 1; s.ear = -0.7; if (t < 3) { s.hands = BELLY; s.nod = 14; s.tilt = 0.09 * Math.sin(t * 3); s.press = 0.03 * Math.sin(t * 6); } else if (t < 4.2) { const hit = hopping(t, 9); s.hands = [REST[0], [652, 585]]; s.reach = [1, 1.5 + 0.6 * hit]; s.lid = 0; } else { s.lid = 0; s.hands = [BELLY[0], [560, 668]]; s.mouth = Math.sin(t * 12) > 0 ? 'o' : 'flat'; s.ear = 0.3; }
  } else if (her.mode === 'sulk') { // 鬧彆扭：背對你，每隔幾秒偷看一眼
    const t = (a - 0.75) % 9, soft = heart.mad < 50; s.puff = 1; s.brow = -1; s.mouth = 'pout'; s.ear = -0.8; s.hands = [[430, 770], [570, 770]]; s.kick = 0; if (t < (soft ? 3.6 : 5.4)) { s.back = true; s.press = 0.02 * Math.sin(t * 2); } else if (t < 7.6) { s.back = false; s.turn = 0.75; s.lid = 0.35; s.look = 0.8; s.tilt = 0.05; } else { s.back = false; s.turn = -0.2; s.eyes = 'squeeze'; s.tilt = 0.08 * Math.sin(t * 9); }
  } else if (her.mode === 'full') { // 吃不下了
    const t = a - 0.75; s.hold = null; s.eyes = 'happy'; s.mouth = 'flat'; s.puff = 1; s.turn = 0.6 * Math.sin(t * 7) * (1 - span(t, 2, 2.6)); s.hands = BELLY; s.lean = -0.05; s.press = 0.05 + 0.02 * Math.sin(t * 5);
  } else if (her.mode === 'greet') { // 你理她了
    const t = a - 0.75; s.eyes = 'happy'; s.mouth = 'big'; s.ear = 0.9; s.float = { name: 'mark_heart', t }; if (mine) { s.hold = show(230); s.hands = both(500, 735, 88); } else s.hands = t < 2.4 ? UP : CHEEKS; const q = (t % 0.6) / 0.6; if (t < 2.4) s.hop = 0.07 * Math.sin(q * 3.14); else s.tilt = 0.1 * Math.sin(t * 6);
  } else if (her.mode === 'eat' || her.mode === 'munch') { // 伸手拿 → 眼睛發亮 → 咬 → 鼓著臉嚼 → 滿足
    const given = her.mode === 'munch', t = given ? Math.min(a + 0.35, 15.4) : (a - 0.75) % 15.5, side = given ? 0 : her.bowlSide || 1, G = [500 + side * 296, 706]; s.kick = t * 4;
    if (t < 1.1) { const u = span(t, 0.2, 1); s.turn = side * 0.8; s.eyes = 'spark'; s.tilt = side * 0.07 * u; s.lean = side * 0.09 * u; s.hands = side > 0 ? [REST[0], u > 0.05 ? G : REST[1]] : [u > 0.05 ? G : REST[0], REST[1]]; s.mouth = 'o'; s.ear = 0.8; if (t > 0.95) s.food = 0; }
    else if (t < 2.7) { const u = span(t, 1.1, 1.7); s.food = 0; s.eyes = 'spark'; s.mouth = t < 1.9 ? 'o' : 'big'; s.turn = side * 0.8 * (1 - u); s.hands = [[444, 700], [556, 700]]; s.press = 0.03 * beat; s.tilt = 0.06 * beat; s.ear = 0.7; }
    else if (within(t, 2.7, 3.5) || within(t, 6.4, 7) || within(t, 9.4, 10)) { const b = t < 4 ? 2.7 : t < 8 ? 6.4 : 9.4, u = span(t, b, b + 0.3); s.food = t < 4 ? (t < 3.15 ? 0 : 1) : t < 8 ? (t < 6.75 ? 1 : 2) : t < 9.75 ? 2 : -1; s.hands = [[448, 700 - 92 * u], [552, 700 - 92 * u]]; s.mouth = 'yawn'; s.lid = 0.35; s.nod = 12 * u; s.press = t - b > 0.4 ? 0.09 : -0.03; }
    else if (t < 11.6) { s.food = t < 6.4 ? 1 : t < 9.4 ? 2 : -1; s.hands = s.food < 0 ? CHEEKS : [[444, 716], [556, 716]]; munch(t); }
    else if (t < 12.2) { s.eyes = 'squeeze'; s.mouth = 'flat'; s.hands = REST; s.nod = 10; s.press = 0.07 * Math.sin(span(t, 11.6, 12.1) * 3.14); } // 咕嚕
    else { s.eyes = 'happy'; s.mouth = 'big'; s.hands = t < 14 ? CHEEKS : BELLY; s.tilt = 0.09 * Math.sin(t * 5); s.ear = 0.6; s.float = { name: 'mark_heart', t: t - 12.2 }; s.kick = t * 9; }
    if (s.food >= 0) s.foodAt = t < 1.5 ? 'hand' : 'both'; s.foodHand = side > 0 ? 1 : 0; if (given) { if (s.food >= 0 && her.item) { her.item.stage = Math.max(her.item.stage, s.food); s.hold = { img: her.item.give.stages[her.item.stage], size: 235, dy: 34 }; } s.food = -1; s.foodAt = null; }
  } else if (her.mode === 'sleep') { // 伸懶腰 → 揉眼睛 → 倒下 → 說夢話
    if (a < 2.1) { const u = span(a, 0.75, 1.3); s.lid = 1; s.mouth = 'yawn'; s.hands = u > 0.1 ? [[158, 390], [842, 390]] : REST; s.press = -0.05 * u; s.ear = -0.6; s.tilt = 0.05 * u; }
    else if (a < 3) { s.lid = 0.75; s.mouth = 'flat'; s.hands = [REST[0], [590 + 12 * Math.sin(T * 16), 512]]; s.ear = -0.7; s.tilt = 0.09; }
    else { const t = a % 10; s.lid = 1; s.mouth = 'flat'; s.ear = -0.3 + (within(t, 3, 3.5) ? Math.sin((t - 3) * 38) * 0.4 : 0); if (within(t, 6, 8.6)) { s.mouth = Math.sin(t * 13) > 0 ? 'chew' : 'cat'; s.puff = 0.5; s.chew = hopping(t, 6.5); } s.press = 0.026 * Math.sin(T * 1.7); if (her.blanket > 0.9) s.zzz = a; }
  } else if (her.mode === 'doze') { // 打瞌睡，頭一點一點，突然驚醒
    const t = (a - 0.75) % 6.5; if (t < 5) { s.lid = 0.55 + 0.45 * span(t, 0, 1.4); s.mouth = 'flat'; s.tilt = 0.26 * span(t, 1, 4.9); s.nod = 16 * hopping(t, 1.6) * span(t, 1, 2); s.ear = -0.6; if (t > 2) s.zzz = t; } else { s.lid = 0; s.mouth = 'o'; s.ear = 1; s.brow = 1; s.hands = [[350, 640], [650, 640]]; s.press = -0.05; if (t < 5.7) s.sign = '!'; else { s.turn = Math.sin((t - 5.7) * 9) * 0.7; } }
  } else if (her.mode === 'play') { // 地板上：跳舞 → 轉圈 → 揮手 → 坐下踢腳 → 大跳
    const t = (a - 0.75) % 16;
    if (t < 2.6) { const f = Math.sin(t * 8); s.hop = hopping(t, 8) * 0.03; s.tilt = 0.1 * f; s.lean = -0.07 * f; s.eyes = 'happy'; s.mouth = 'big'; s.hands = f > 0 ? [[214, 690], [852, 400]] : [[148, 400], [786, 690]]; s.ear = 0.7; s.float = { name: 'mark_note', t }; }
    else if (t < 3.6) { const q = span(t, 2.6, 3.6) * 6.283; s.turn = Math.sin(q); s.back = Math.cos(q) < -0.15; s.hop = Math.sin(span(t, 2.6, 3.6) * 3.14) * 0.05; s.hands = [[236, 690], [764, 690]]; s.mouth = 'big'; s.eyes = 'happy'; s.ear = 1; }
    else if (t < 5) { s.eyes = 'happy'; s.mouth = 'big'; s.hands = [REST[0], [852 + 40 * Math.sin(t * 15), 392]]; s.tilt = 0.07; s.press = 0.02 * Math.sin(t * 15); s.ear = 0.6; }
    else if (t < 9.6) { s.kick = t * 9; s.turn = 0.85 * (span(t, 5.6, 5.9) - 2 * span(t, 6.9, 7.2) + span(t, 8.3, 8.6)); s.hands = [[392, 800], [608, 800]]; s.tilt = s.turn * 0.07; s.ear = 0.3; if (t > 8.4) { s.mouth = 'big'; s.eyes = 'happy'; } }
    else if (t < 12) { const u = ((t - 9.9) % 1.05) / 1.05, on = t > 9.9; s.hop = on && u > 0.28 ? Math.sin(((u - 0.28) / 0.72) * 3.14) * 0.12 : 0; s.press = on && u < 0.28 ? 0.13 * Math.sin((u / 0.28) * 3.14) : -0.05; s.hands = u > 0.28 ? UP : [[360, 790], [640, 790]]; s.eyes = 'spark'; s.lid = 0; s.mouth = 'big'; s.ear = u > 0.28 ? 1 : -0.3; }
    else if (t < 13.6) { s.eyes = 'happy'; s.mouth = 'big'; s.hands = [[470, 640], [530, 640]]; s.press = 0.03 * Math.sin(t * 24); s.ear = 0.5; } // 嘻嘻
    else { const u = span(t, 13.6, 14.2) * (1 - span(t, 15.5, 16)); s.tilt = 0.17 * u; s.lid = 0; s.brow = u; s.mouth = 'cat'; s.hands = [REST[0], [590, 640]]; s.ear = 0.5 * u; } // 歪頭看你
  } else { // 高的地方：晃腳哼歌 → 往下看 → 拍手 → 揮手 → 伸懶腰
    const t = (a - 0.75) % 14; s.kick = t * 8;
    if (t < 3.6) { s.eyes = 'happy'; s.mouth = Math.sin(t * 8) > 0 ? 'smile' : 'cat'; s.tilt = 0.11 * Math.sin(t * 4); s.lean = -0.04 * Math.sin(t * 4); s.hands = [[392, 800], [608, 800]]; s.ear = 0.4 * Math.sin(t * 8); s.float = { name: 'mark_note', t }; }
    else if (t < 6.8) { s.turn = 0.9 * (span(t, 3.6, 3.9) - 2 * span(t, 5.1, 5.4) + span(t, 6.5, 6.8)); s.lean = s.turn * 0.07; s.nod = 12; s.lid = 0; s.mouth = 'o'; s.hands = [[392, 800], [608, 800]]; s.ear = 0.7; }
    else if (t < 9) { const c = hopping(t, 11); s.hands = [[478 - 84 * c, 724], [522 + 84 * c, 724]]; s.eyes = 'happy'; s.mouth = 'big'; s.press = 0.025 * Math.cos(t * 22); s.ear = 0.7; }
    else if (t < 11.2) { s.eyes = 'happy'; s.mouth = 'big'; s.hands = [REST[0], [852 + 40 * Math.sin(t * 15), 392]]; s.tilt = 0.08; s.ear = 0.6; }
    else if (t < 12.8) { s.eyes = 'squeeze'; s.mouth = 'yawn'; s.hands = [[158, 390], [842, 390]]; s.press = -0.05; s.ear = -0.4; }
    else { s.lid = 0.35; s.hands = REST; }
  }
  return s;
}
// 過渡與慣性：目標值慢慢靠過去；頭髮、耳朵、呆毛像彈簧，會甩過頭再回來
const pose = { lid: 0.3, turn: 0, tilt: 0, brow: 0, puff: 0, nod: 0, lean: 0, press: 0, hop: 0, hands: REST.map((h) => [...h]), reach: [1, 1] }, spring = { hairX: [0, 0], hairY: [0, 0], ahoge: [0, 0], ear: [0, 0], tail: [0, 0] }, was = { x: her.p.x, y: her.p.y, l: 0 };
let shownPose = null, sideways = 0;
function voiced(s, T) { // 說話時嘴巴會動，表情跟著語氣
  const v = her.voice; if (!v || T > v.till || s.puff > 0.5 && !her.touch) return s; const r = { ...s }; if (T < v.talk) { const q = v.list.find((n) => T >= v.t0 + n.t && T < v.t0 + n.t + n.len); r.mouth = q ? (T - v.t0 - q.t < q.len * 0.7 ? 'big' : 'smile') : 'flat'; } if (her.lie > 0.5) return r;
  if (v.feel === '開心' || v.feel === '害羞') r.eyes = 'happy'; else if (v.feel === '驚訝') { r.eyes = 'spark'; r.ear = 1; } else if (v.feel === '難過') { r.eyes = ''; r.lid = 0.4; r.ear = -0.7; r.brow = 1; } else if (v.feel === '生氣') { r.puff = T < v.talk ? 0 : 1; r.brow = -1; r.ear = -0.3; }
  if (T < v.talk) r.nod = (r.nod || 0) + 5 * Math.sin(T * 14); return r;
}
function animate(T, dt) {
  const s = { reach: [1, 1], ...voiced(act(T), T) }; if (geared && !s.hold && her.lie < 0.05) { s.hands = [s.hands[0], [642, 690]]; } const k = (v) => 1 - Math.exp(-dt * v);
  for (const n of ['lid', 'tilt', 'brow', 'puff', 'nod', 'lean']) pose[n] += (s[n] - pose[n]) * k(13);
  for (const n of ['press', 'hop']) pose[n] += (s[n] - pose[n]) * k(34);
  { const open = geared && !her.item && her.lie < 0.05 && !(plan[0]?.kind === 'door'); if (open && !brolly) { brolly = things.fix(rainy.umbrella(), her.p, 0.5); brolly.shade.visible = false; } else if (!open && brolly) { things.unfix(brolly); brolly = null; } if (brolly) { const c = shown.cam.position, d = V(c.x - her.p.x, 0, c.z - her.p.z).normalize(); brolly.land.copy(her.p).addScaledVector(V(d.z, 0, -d.x), 0.054 + 0.004 * Math.sin(T * 3)).addScaledVector(d, -0.03); brolly.land.y += 0.118 + pose.hop + her.hop - 0.03 * Math.max(0, pose.press) * 4; } }
  const goal = plan[0]?.kind === 'walk' || plan[0]?.kind === 'jump' ? her.turn : s.turn; pose.turn += (goal - pose.turn) * k(s.back === null ? 14 : 40);
  pose.hands.forEach((h, i) => { h[0] += (s.hands[i][0] - h[0]) * k(15); h[1] += (s.hands[i][1] - h[1]) * k(15); });
  const y = her.p.y + pose.hop + her.hop, d = Math.max(dt, 0.008), vx = clamp((her.p.x - was.x) / d, -2, 2) + (pose.tilt + pose.lean - was.l) / d * 0.35, vy = clamp((y - was.y) / d, -2.5, 2.5); was.x = her.p.x; was.y = y; was.l = pose.tilt + pose.lean;
  const pull = (n, to, stiff, damp) => { const q = spring[n]; for (let i = 0; i < 4; i++) { q[1] += ((to - q[0]) * stiff - q[1] * damp) * (dt / 4); q[0] += q[1] * (dt / 4); } };
  pull('hairX', clamp(-vx * 95, -120, 120), 90, 7); pull('hairY', clamp(-vy * 60, -110, 70), 110, 8); pull('ahoge', clamp(-vx * 0.45 + pose.press * 2 - vy * 0.14, -0.7, 0.7), 150, 5.5); pull('ear', s.ear, 170, 12); pull('tail', clamp(vx * 0.12, -0.25, 0.25), 60, 6);
  const blink = pose.lid < 0.7 && !s.eyes && (T % 3.3 < 0.12 || (T % 9.9 > 0.24 && T % 9.9 < 0.34));
  const h = pose.hands, at = s.foodAt === 'hand' ? [h[s.foodHand][0], h[s.foodHand][1] - 4] : s.foodAt ? [(h[0][0] + h[1][0]) / 2, (h[0][1] + h[1][1]) / 2] : null, sleepy = her.lie > 0.3;
  const going = plan[0]?.kind, aside = (going === 'walk' || (going === 'jump' && plan[0].t > 0.16)) && !her.back && her.sit < 0.3 && her.lie < 0.05 && Math.abs(pose.turn) > (sideways ? 0.4 : 0.62); sideways = aside ? Math.sign(pose.turn) : 0;
  pose.reach = pose.reach.map((v, i) => v + (s.reach[i] - v) * k(30));
  const hold = s.hold?.img && { ...s.hold, x: s.hold.x ?? (h[0][0] + h[1][0]) / 2, y: s.hold.y ?? (h[0][1] + h[1][1]) / 2 + (s.hold.dy || 0) }; if (hold && s.over) hold.over = true;
  shownPose = { ...s, ...pose, hold, side: sideways, ...(sideways && going === 'jump' ? { kick: 1 } : {}), lid: blink ? 1 : clamp(pose.lid), hands: sleepy && her.lie > 0.6 ? REST : h, foodAt: at, turn: clamp(pose.turn, -1, 1), back: s.back ?? her.back, sit: ease(her.sit), lie: ease(her.lie), blanket: her.blanket, walk: her.walk, step: her.step,
    squash: her.squash + pose.press + Math.sin(T * 2.2) * 0.006, sway: Math.sin(T * 1.1) * 0.6, hairX: sleepy ? 0 : spring.hairX[0], hairY: sleepy ? 0 : spring.hairY[0], ahoge: spring.ahoge[0], ear: spring.ear[0], tail: Math.sin(T * (s.eyes === 'happy' ? 9 : 2.4)) * (s.eyes === 'happy' ? 0.16 : 0.08) + spring.tail[0] };
}

// ---------- 操作：客廳和近看兩個鏡頭都先算好，切換不用等 ----------
let near = false, T = 0, last = 0, playing = true, still = true;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sunAt = (p) => { let k = 0; for (const y of [0.1, 0.2, 0.3]) if (!cast(p.clone().add(V(0, y, 0)), SUN.clone().negate(), 6).length) k++; return k / 3; };
const roomView = front, closeView = back, arrived = () => !plan.length || ['do', 'teach'].includes(plan[0].kind) || plan[0].kind === 'settle' || plan[0].kind === 'pick';
const label = () => { $('zoom').textContent = near ? '看整個房間' : '靠近看她'; U.mark.value.y = -9; still = false; };
function goTo(hit, o = {}) { // o：指定要做的事、要撿的東西、鏡頭怎麼擺
  let s = standNear(hit); if (!s) return false;
  if (s.cloth && s.p.y > 0.2 && (!o.mode || o.lie)) { // 軟的地方：找附近躺得下的位置
    s.lie = roomToLie(s.p); for (let i = 1; !s.lie && i < 9; i++) for (const d of [-1, 1]) { const h = cast(s.p.clone().add(V(d * i * 0.06, 0.2, 0)), DOWN, 0.4)[0]; if (!s.lie && h && isSoft(h.object) && fits(h.point) && roomToLie(h.point)) s = { p: h.point.clone(), cloth: true, lie: true }; }
  }
  if (s.cloth && s.p.y > 0.2) for (const [a, b] of [[0, 0.09], [0.07, 0.05], [-0.07, 0.05], [0.14, 0.05], [-0.14, 0.05]]) { const h = cast(s.p.clone().add(V(a, 0.12, b)), DOWN, 0.2)[0]; if (h && h.point.y - s.p.y < 0.05) s.p.y = Math.max(s.p.y, h.point.y - 0.004); } // 坐墊有高低，墊在最高的地方才不會陷進去
  return travel({ ...o, p: s.p, mode: o.mode || kindOf(s) });
}
function travel(to) {
  if (to.name !== '花盆') tending = ''; if (to.name !== '水坑') gear(false); if (to.name !== '玻璃') glass?.on && her.mode === 'doodle' && glass.clear(); if (!inScript) { script = null; if (teach) endTeach(); if (games?.on && !gaming) games.stop(); }
  if (!sendTo(to)) { // 被困在走不出來的小角落：直接跳出來
    const old = her.p.clone(), out = floorAt(0, -0.6)?.point; if (!out || plan.length || old.y > 0.06 || route(old, out)) return false; her.p.copy(out); if (!sendTo(to)) { her.p.copy(old); return false; } her.p.copy(old); plan.unshift({ kind: 'jump', a: old, b: out.clone(), t: 0 }); } target = to; if (!to.self) near = true; const c = closeUp(to.p, to.cam); if (!closeView.cam || closeView.cam.position.distanceTo(c.position) > 0.001 || closeView.cam.fov !== c.fov) begin(closeView, c); /* 鏡頭沒變就不用重算，畫面不會閃 */ her.bowlSide = bowl && bowl.clone().sub(to.p).dot(c.side) < 0 ? -1 : 1; her.face = to.look && to.look.clone().sub(to.p).dot(c.side) < 0 ? -1 : 1;
  label(); if (calm) { for (let i = 0; plan.length && i < 900; i++) tick(0.05); animate(T, 0.05); } return true;
}

// ---------- 給她東西 ----------
const WAYS = { 吃: 'munch', 玩: 'ball', 抱: 'hug', 看: 'look', 讀: 'read' }, things = makeThings(renderer, U); let tools = {}, waiting = [], asked = false, waited = 0;
let popUp = 0; const floorAt = (x, z, y = 0.25) => cast(V(x, y, z), DOWN)[0];
function bites(img) { // 任何食物的圖都能吃：直接在圖上咬掉一塊
  return [0, 1, 2].map((n) => { if (!n) return img; const c = document.createElement('canvas'), W = (c.width = img.width), H = (c.height = img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'destination-out'; for (const [x, y, r] of n === 1 ? [[0.42, 0.02, 0.2], [0.68, 0.06, 0.24], [0.9, 0.14, 0.22]] : [[0.08, 0.2, 0.26], [0.34, 0.24, 0.27], [0.62, 0.28, 0.27], [0.9, 0.3, 0.28], [0.5, 0.02, 0.4], [0, 0, 0.3], [1, 0, 0.4]]) { g.beginPath(); g.arc(x * W, y * H, r * Math.max(W, H), 0, 7); g.fill(); } return c; });
}
const makeGive = (g) => ({ ...g, stages: g.type === '吃' ? bites(g.img) : [g.img, g.img, g.img] });
function putDown() { // 去做別的事之前，把手上的東西放在腳邊
  const it = her.item; if (!it) return; her.item = null; if (it.own) return; let at = null;
  for (const [x, z] of [[0.17, 0.03], [-0.17, 0.03], [0, 0.17], [0, 0]]) { const h = cast(her.p.clone().add(V(x, 0.25, z)), DOWN)[0]; if (h && normalOf(h).y > 0.8 && Math.abs(h.point.x) < W / 2 - 0.08 && Math.abs(h.point.y - her.p.y) < 0.05) { at = h.point; break; } at = h && !x && !z ? h.point : at; }
  things.add(it.give, at || her.p, { fall: false, stage: it.stage, shown: it.shown });
}
function throwIn(give, hit) {
  let p = hit?.point.clone(); if (hit && normalOf(hit).y < 0.8) p = cast(p.addScaledVector(normalOf(hit), 0.14), DOWN)[0]?.point; // 丟到牆上會滑下來
  const n = things.list.length; if (!p || p.y > 1.3 || p.z > -0.2 || Math.abs(p.x) > W / 2 - 0.1) p = floorAt([0.5, 0.15, 0.85, -0.25, 1.1][n % 5], -0.95 + 0.12 * (n % 3)).point.clone();
  const it = things.add(give, p); waiting.push(it); asked = false; while (things.list.length > 8) { const old = things.list.find((q) => q !== target.item); if (!old) break; things.remove(old); waiting = waiting.filter((q) => q !== old); } still = false; return it;
}
function fetch(it, self, extra) { // 走到東西旁邊撿起來
  const o = { mode: it.give.type === '吃' && needs.food > 92 ? 'full' : WAYS[it.give.type] || 'look', item: it, self, ...extra }, b = it.land, side = her.p.x < b.x ? -1 : 1;
  for (const [x, z] of [[side * 0.16, -0.02], [-side * 0.16, -0.02], [0, -0.16], [0, 0.16]]) { const h = cast(b.clone().add(V(x, 0.2, z)), DOWN)[0]; if (h && Math.abs(h.point.y - b.y) < 0.05 && fits(h.point) && travel({ ...o, p: h.point.clone() })) return true; }
  const h = cast(b.clone().add(V(0, 0.2, 0)), DOWN)[0]; if (h && goTo(h, o)) return true;
  if (!it.moved) { it.moved = true; it.land.copy(floorAt(0.5, -0.95).point); it.t = 0; return fetch(it, self, extra); } return false; // 拿不到的地方：重新掉在地板上
}
const FRONT = { els: [0.1], yaws: [0], dists: [0.8], shift: 0, up: 0.0 };
const comeFront = (o) => goTo(floorAt(0, -0.5), { ...o, cam: { ...FRONT, ...o.cam } });
const callYou = () => comeFront({ mode: 'knock' });
function showYou() { if (her.item && her.item.give.type !== '吃') { her.item.shown = true; return comeFront({ mode: 'show', keep: true }); } return comeFront({ mode: 'show', own: drawing }); }
function become(mode) { target = { ...target, mode, item: null, own: null }; her.mode = mode; her.since = 0.5; }
let cold = false, drawing = null, ball = null, book = null, doll = null, gift = null, wish = '', dishNow = '鬆餅', puffed = 0;
const busy = () => (plan.length > 0 && !!target.item) || (her.mode === 'munch' && !!her.item) || her.mode === 'full' || (['ball', 'hug', 'look', 'read'].includes(her.mode) && !!her.item && !her.item.own && her.since < 8) || plan[0]?.kind === 'pick';
let wishes = saved.wishes || 0, begged = false, steps = 0, chews = 0; const FUN = ['書櫃', '地毯', '電視', '盆栽', '書桌', '玩具籃', '椅子', '流理台', '爐子', '餐桌', '冰箱', '鋼琴', '玩偶', '鏡子', '衣櫃', '床', '望遠鏡', '小圓桌', '花圃', '躺椅'], bedName = () => ['床', '沙發', '躺椅', '椅子'].find(find);
function restless() { // 這件事做夠了嗎？你叫她做的會做久一點
  if (T - talked < 40 || care.working()) return false; const a = her.since; if (['knock', 'show', 'greet', 'munch', 'full', 'sulk', 'splash', 'snowman', 'doodle', 'smell', 'roomplay'].includes(her.mode)) return false; if (her.mode === 'hungry') return a > 20;
  if (her.mode === 'sleep') return needs.food < 8 || (needs.energy >= 95 && Date.now() > napTill && !bedtime()) || (habit.early() && !bedtime() && needs.energy > 60 && Date.now() > napTill); if (her.mode === 'eat') return a > 32 && (needs.food >= 58 || a > 80); if (stay && stay.n === target.name && T < stay.t) return false; return a > (target.self ? 45 : 75) * habit.pace();
}
let napTill = 0, stay = null; const bedtime = () => { const v = forced || SET.time ? null : habit.asleep(); return v === null ? hour() === 'late' : v; }; // 她的睡覺時間：你自己選了時間就照你選的
function daily() { // 每天固定的事，時間到了就去做；家具在別間就先問你
  const q = habit.due(); if (!q || her.mode === 'sleep' && bedtime()) return false; habit.did(q); const l = DAILY[q.act] || [], n = l.find((v) => find(v) && DO[v]), told = q.say ? mods.call(q.say) : `${q.act}的時間到了！`;
  if (!n) { const to = l.flatMap((v) => HERE[v] || [])[0]; if (!to || to === ROOM) return false; propose(`${told}要去${to}才可以，一起去嗎？`, `去${to}`, () => { if (!leaving) runScript([{ move: '去房間', place: to }, { move: { 睡午覺: '睡覺', 換衣服: '開衣櫃' }[q.act] || q.act }], { text: `去${to}${q.act}` }); }); return true; }
  if (!perform(n, true)) return false; if (q.act === '睡午覺') napTill = Date.now() + 25 * 6e4; stay = { n, t: T + 180 }; say(told, '開心'); note1(`${habit.clock(+q.at)}：${q.act}`); return true;
}
function nextThing() { // 先顧身體，再找樂子。照順序輪，不是隨機
  const lying = (f) => things.list.find(f); if (needs.food > 50) begged = false;
  if (needs.food < 25 && !begged) { begged = true; if (comeFront({ mode: 'hungry' })) { tell('肚子餓了……'); return true; } }
  if (needs.food < 45) { const snack = lying((q) => q.give.type === '吃'); const table = ['茶几', '餐桌'].find(find); if (snack ? fetch(snack, true) : bowl && table && perform(table, true)) return true; }
  if ((needs.energy < 20 || (bedtime() && needs.energy < (habit.asleep() === null ? 90 : 99))) && !['sleep', 'doze'].includes(her.mode) && bedName() && perform(bedName(), true)) return true;
  wishes++; const no = habit.hates(), lk = habit.likes().filter((n) => n !== target.name && find(n) && DO[n]); if (lk.length && wishes % 2 && perform(lk[Math.floor(wishes / 2) % lk.length], true)) return true; // 你在工作室選的最愛
  const fav = soul.favourites().filter((n) => !no.includes(n)); if (fav.length && wishes % soul.often() === 1) { const n = fav[Math.floor(wishes / soul.often()) % fav.length]; if (n !== target.name && find(n) && DO[n] && perform(n, true)) return true; } // 養成什麼個性，就更常做什麼
  if (SET.play.length && wishes % 4 === 2 && needs.energy > 25 && roomJob(SET.play[Math.floor(wishes / 4) % SET.play.length], true)) return true;
  if (wishes % 3 === 0) { const toys = things.list.filter((q) => q.give.type !== '吃'), toy = toys[Math.floor(wishes / 3) % (toys.length || 1)]; if (toy && fetch(toy, true)) return true; }
  for (let i = 0; i < FUN.length; i++) { const n = FUN[(wishes + i) % FUN.length]; if (!no.includes(n) && find(n) && DO[n] && n !== target.name && perform(n, true)) { wishes += i; return true; } } return false;
}
let floaty = null; function tick(dt) { // 每一刻：她動一點、東西動一點，再看有沒有事情要接著做
  floaty ||= makeAir(calm ? '' : SET.air, { things, V, w: W, h: H, d: D }); floaty(dt);
  doorkeeper(dt); storm(dt); glass?.step(dt); blaze(dt); if (leaving) { live(dt); return; } const before = her.since; games?.step(dt); live(dt); things.step(dt, () => sound(95, 0.12, 0.16)); ages(dt, plan.length ? '' : her.mode); if (her.held) return; if (her.touch && (her.touch.t += dt) > (her.touch.len || (her.touch.kind === 'face' ? 2 : 1.6))) her.touch = null;
  if (tripping && plan[0]?.kind === 'walk' && her.walk > 0.8 && plan[0].way.length - plan[0].i < 9) { tripping = false; plan.unshift({ kind: 'trip', t: 0 }); sound(110, 0.15, 0.3); setTimeout(() => say('好痛……我沒事！', '難過'), 900); }
  if (plan[0]?.kind === 'walk') { const n = Math.floor(her.step / 3.14); if (n !== steps) { steps = n; sound(n % 2 ? 150 : 170, 0.05, 0.07); } }
  if (teach && !plan.length) { plan = [{ kind: 'teach' }]; teachView(); } if (plan.length) return; if (her.mode === 'cook') cooking(before, dt); if (script) { if (script.hold > 0) script.hold -= dt; else nextStep(); return; } if (games?.on) return; const a = her.since, c = (v) => (v - 0.75) % 7; if (shownPose?.puff > 0.5 && ['eat', 'munch'].includes(her.mode)) { const n = Math.floor(T * 3.5); if (n !== chews) { chews = n; sound(330, 0.035, 0.05); } }
  if (her.mode === 'knock' && a > 0.75) for (const q of KNOCKS) if (c(before) < q && c(a) >= q) { sound(210, 0.09, 0.3); host.classList.remove('knock'); void host.offsetWidth; host.classList.add('knock'); }
  if (opening && her.mode === 'knock' && a > 2.8) { const t = opening; opening = ''; talk.record('her', t); panel.chat(); say(t, '開心'); tell(t); }
  if (['roomplay', 'splash', 'snowman', 'doodle', 'huddle', 'scare', 'smell'].includes(her.mode) && outdoors(before, a, dt)) return;
  if (her.mode === 'munch' && a > 15) { const m = her.item?.give.mod; her.item = null; gain('food', m?.food ?? 30); gain('mood', m?.mood ?? 8); become(her.p.y > 0.06 ? 'idle' : 'play'); }
  if (her.mode === 'piano' && a > 0.8) { TUNE.gap += dt; const n = SONGS[TUNE.song], [k, len] = n[TUNE.at % n.length]; if (TUNE.gap > len * 0.27) { TUNE.gap = 0; TUNE.at++; if (TUNE.at % n.length === 0) TUNE.song = (TUNE.song + 1) % SONGS.length; const [q] = SONGS[TUNE.song][TUNE.at % SONGS[TUNE.song].length]; if (q > -9) sound(523.25 * 2 ** (q / 12), 0.55, 0.11); } }
  if (her.mode === 'bubble') { const t = (a - 0.75) % 5.6; if (t > 0.5 && t < 2.5 && (blown += dt) > 0.24) { blown = 0; const d = shown.cam.position.clone().sub(her.p), side = V(d.z, 0, -d.x).normalize(), from = her.p.clone().addScaledVector(side, 0.055).add(V(0, 0.2, 0)), x = Math.random() - 0.3, y = 0.12 + Math.random() * 0.13, z = Math.random() * 0.12, r = 0.03 + Math.random() * 0.045, w = Math.random() * 6; things.fly(tools.bubble, (q) => from.clone().addScaledVector(side, 0.1 * q + x * 0.12 * q + 0.02 * Math.sin(q * 2 + w)).add(V(0, y * q, z * q)), 3 + Math.random() * 2, (q) => r * Math.min(1, 0.4 + q * 2), 0); } }
  if (her.mode === 'closet' && a > 4.6) { const l = Object.keys(DRESS).filter((k) => k !== (opts.dress || '深藍')), k = l[Math.floor(Math.random() * l.length)], swap = !target.self; if (swap) { restyle('dress', k); panel.dress?.(k); note1('換衣服的顏色'); } become('play'); say(swap ? oneOf([`鏘鏘！${k}！好看嗎？`, `今天穿${k}！`]) : oneOf(['嗯……還是穿這件好了。', '這件好漂亮！下次再穿！']), '開心'); return; }
  if (her.mode === 'fridge' && a > 4.2) { const f = gifts.filter((g) => g.type === '吃' && (cold ? g.name === '冰淇淋' : g.name !== '冰淇淋')), g = f[Math.floor(Math.random() * f.length)] || gifts.find((q) => q.type === '吃'); her.item = { give: g, stage: 0, shown: true }; become('munch'); say(`找到${g.name}了！`, '開心'); return; }
  if (her.mode === 'draw' && a > 11 && gift) { present(gift); return; } if (tending && target.name === '花盆' && a > (tending === '請她摘下來' ? 0.8 : 4.4)) { const job = tending; tending = ''; tended(job); return; }
  if (!her.item && Object.values(WAYS).includes(her.mode)) { become(her.p.y > 0.06 ? 'idle' : 'play'); return; } // 手上的東西沒了，就不要空手繼續演
  if (her.mode === 'full' && a > 4.5) { putDown(); become(her.p.y > 0.06 ? 'idle' : 'play'); }
  if ((her.mode === 'greet' && a > 4.6) || (her.mode === 'show' && a > 16.7) || (her.mode === 'knock' && a > 21.7)) { // 沒人理也不會一直等，自己回去玩
    if (her.mode === 'show') { panel.ask('offer', null); if (gift) take(true); } if (her.item?.own) her.item = null; become(her.item ? WAYS[her.item.give.type] || 'look' : 'play'); hello = ''; }
  if (waiting.length && !busy()) { const it = waiting.shift(); if (things.list.includes(it)) fetch(it); return; }
  if (care.working()) { waited = 0; return; } if (moody(dt)) return;
  if (her.item && !her.item.own && !her.item.shown && ['ball', 'hug', 'look', 'read'].includes(her.mode) && a > 13) { showYou(); return; } // 玩夠了就拿來給你看，每樣一次
  if (guide?.on) waited = 0; waited += dt; if (waited > (soul.degree('黏人') > 1 ? 110 : 180) * habit.wait() && Date.now() > heart.quiet && !asked && !busy() && !['sleep', 'knock', 'show', 'hungry', 'splash', 'snowman', 'doodle', 'huddle', 'scare', 'smell'].includes(her.mode)) { asked = true; const old = Math.random() < 0.35 && past.recall(); opening = old ? old.text : talk.opener(about()); callYou(); return; } // 三分鐘沒理她就來敲螢幕，敲一次為止
  if (opts.events && !guide?.on) events?.step(dt, !her.touch && !busy() && !waiting.length && !['knock', 'show', 'greet', 'hungry', 'sulk', 'draw', 'cook', 'fridge', 'splash', 'snowman', 'doodle', 'huddle', 'scare', 'smell'].includes(her.mode) && a > 6 && T - talked > 40);
  if (plan.length || her.touch) return; if (!busy() && T - talked > 20 && !guide?.on && !['knock', 'show', 'greet', 'hungry', 'sulk', 'cook', 'draw', 'fridge', 'closet'].includes(her.mode) && daily()) return; if (!busy() && restless() && !nextThing()) her.since = 5;
}

// ---------- 聲音：當場合成，不用音檔 ----------
let audio = null, loud = saved.opts?.loud ?? true;
function sound(freq, len, vol) { if (!audio || !loud) return; const t = audio.currentTime, g = audio.createGain(); g.connect(audio.destination); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); for (const [f, k] of [[freq, 'sine'], [freq * 2.7, 'triangle']]) { const o = audio.createOscillator(); o.type = k; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03); o.connect(g); o.start(t); o.stop(t + len); } }
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { waited = 0; asked = false; audio ||= new AudioContext(); if (audio.state === 'suspended') audio.resume(); if (opts.music) music.play(audio, () => hour() !== 'day', SET.tune || opts.tune); }, true);


const pick = (e) => { const r = renderer.domElement.getBoundingClientRect(), v = V(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, 0.5).applyMatrix4(shown.inv), o = shown.cam.position; return cast(o, v.sub(o))[0]; };
let shown = roomView;
// 指標碰到她哪裡：算出落在她身上的座標（跟畫她的那張圖同一套）
function onHer(e) {
  const r = renderer.domElement.getBoundingClientRect(), eye = shown.cam.position, dir = V(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, 0.5).applyMatrix4(shown.inv).sub(eye).normalize(), F = her.p.clone().add(V(0, pose.hop + her.hop, 0));
  const d = eye.clone().sub(her.p), side = V(d.z, 0, -d.x).normalize(), n = V(side.z, 0, -side.x), k = F.clone().sub(eye).dot(n) / dir.dot(n); if (!(k > 0)) return null; const w = eye.clone().addScaledVector(dir, k).sub(F), u = TALL / 980, x = 500 + w.dot(side) / u, y = 1072 - w.y / u;
  if (her.lie > 0.5 ? x < 90 || x > 930 || y < 540 || y > 1020 : y < 130 + her.sit * 84 || y > 1090 || Math.abs(x - 500) > (y < 700 ? 275 : 215)) return null;
  const wall = cast(eye, dir)[0]; if (wall && wall.distance < k - 0.05) return null; const v = y - her.sit * 84; return { side: x > 500 ? -1 : 1, kind: her.lie > 0.5 || v < 440 ? 'head' : v < 670 ? 'face' : 'belly' };
}
let pats = 0, skipClick = false, grip = null, patted = 0, pokes = 0;
function touch(at) {
  if (['huddle', 'scare'].includes(her.mode) && !plan.length) { her.touch = { ...at, t: 0 }; sound(520, 0.12, 0.08); comfort(); return true; }   if (plan.length || ['knock', 'show'].includes(her.mode)) return false; if (her.mode === 'sulk') { if (T - patted < 2.5) return true; patted = T; const v = heart.mad, r = cheer('pat'); her.touch = v >= 60 ? { kind: 'dodge', t: 0, len: 1.5, side: at.side } : { ...at, t: 0 }; say(r, heart.mad > 0 ? '生氣' : '害羞'); return true; } mature('黏人', 0.4); guide?.did('摸'); her.touch = { ...at, t: her.touch?.kind === at.kind ? Math.min(her.touch.t, 0.5) : 0 }; if (T - patted > 2) { patted = T; gain('mood', at.kind === 'face' ? 1 : 4); near1(1); if (++pats % 3 === 0) hoped('摸'); }
  if (at.kind === 'head') sound(520, 0.12, 0.08); else if (at.kind === 'face') sound(760, 0.07, 0.1); else { sound(620, 0.06, 0.09); setTimeout(() => sound(700, 0.06, 0.09), 90); }
  if (her.lie > 0.5) { if (++pokes >= 4) { pokes = 0; her.touch = null; travel({ p: her.p.clone(), mode: 'idle', name: '' }); } } else pokes = 0; still = false; return true; // 睡覺時連摸四下才會醒
}
renderer.domElement.addEventListener('pointerdown', (e) => { skipClick = false; if (e.button || !playing || leaving) return; if (games?.on) return; if (teach) { skipClick = true; if (teachGrab(e)) renderer.domElement.setPointerCapture(e.pointerId); return; } const at = onHer(e); if (!at) return; if (shown === closeView) { if (touch(at)) { skipClick = true; grip = { pat: true }; renderer.domElement.setPointerCapture(e.pointerId); } } else { grip = { x: e.clientX, y: e.clientY, home: her.p.clone() }; renderer.domElement.setPointerCapture(e.pointerId); } });
renderer.domElement.addEventListener('pointermove', (e) => {
  if (teach?.drag) { teachMove(e); return; } if (!grip) return; if (grip.pat) { const at = onHer(e); if (at && (!her.touch || her.touch.t > 0.5)) touch(at); return; } if (!her.held && Math.hypot(e.clientX - grip.x, e.clientY - grip.y) < 7) return;
  if (!her.held) { her.held = true; script = null; near = false; waiting = []; plan = []; if (her.p.y < 0.02) her.p.y = 0.013; putDown(); Object.assign(her, { lie: 0, sit: 0, blanket: 0, walk: 0, turn: 0, back: false, touch: null, sway: 0 }); her.mode = 'play'; sound(640, 0.12, 0.12); label(); }
  const h = pick(e); if (!h) return; const n = normalOf(h), p = h.point.clone().addScaledVector(n, n.y > 0.7 ? 0 : 0.15); p.x = clamp(p.x, -W / 2 + 0.2, W / 2 - 0.2); p.z = clamp(p.z, -D + 0.2, -0.2); const f = cast(p.clone().add(V(0, 0.05, 0)), DOWN)[0]; if (f) p.y = f.point.y; her.sway = clamp((p.x - her.p.x) * 14, -1, 1); her.p.copy(p); her.hop = 0.2; grip.spot = h;
});
for (const n of ['pointerup', 'pointercancel']) renderer.domElement.addEventListener(n, () => {
  if (teach) { teach.drag = null; return; } const g = grip; grip = null; if (!g || !her.held) return; skipClick = n === 'pointerup'; her.held = false; const s = (g.spot && standNear(g.spot)) || { p: g.home }; her.p.y += her.hop; her.hop = 0; if (s.cloth && s.p.y > 0.2) s.lie = roomToLie(s.p); // 放手：掉下去，落在最近站得下的地方
  target = { p: s.p, mode: s.cloth || s.p.y > 0.06 ? kindOf(s) : 'play', name: '' }; plan = [{ kind: 'jump', a: her.p.clone(), b: s.p.clone(), t: 0.1 }, settle()]; begin(closeView, closeUp(s.p)); her.bowlSide = bowl && bowl.x < s.p.x ? -1 : 1;
});
renderer.domElement.addEventListener('click', (e) => { if (skipClick || teach) { skipClick = false; return; } if (games?.on && games.click(e)) return; if (shown === closeView) { if (her.mode === 'show' && gift) { take(); return; } if (['knock', 'show'].includes(her.mode)) { gain('mood', 10); near1(2); become('greet'); return; } near = false; label(); return; }
  if (onHer(e)) { near = true; label(); return; } if (pot && onPot(e)) { tend(); return; } const h = pick(e); if (!h) return; waiting = []; const it = things.list.find((q) => q.land.distanceTo(h.point) < 0.16); if (it) { fetch(it); return; }
  { const g = GATES.find((q) => partOf(h.object, q.name)); if (g) { runScript([{ move: '開門', gate: g.name }]); return; } } const name = ownerOf(h.object); if (name === '爐子') askDish(); else if (DO[name]?.[2]) perform(name); else if (['書櫃', '書桌'].includes(name)) { const s = standNear(h); goTo(h, s?.p.y > 0.06 ? DO[name][1]() : {}); } else goTo(h); });
let hoverAt = 0; renderer.domElement.addEventListener('pointermove', (e) => { if (shown === closeView || performance.now() - hoverAt < 60) return; hoverAt = performance.now(); if (grip) { U.mark.value.y = -9; return; } const h = pick(e), s = h && standNear(h); if (s) U.mark.value.copy(s.p); else U.mark.value.y = -9; still = false; });
renderer.domElement.addEventListener('pointerleave', () => { U.mark.value.y = -9; still = false; });
$('zoom').onclick = () => { near = !near; label(); };
const set = (v) => { playing = v; $('pause').textContent = v ? '暫停' : '播放'; }; $('pause').onclick = () => set(!playing); set(!calm);
// 家具按鈕：照 Blender 裡的名字找，搬到哪裡都找得到
function spotOn(o) {
  const b = bounds(o), c = b.getCenter(V()); let best = null; const mine = (q) => { for (; q; q = q.parent) if (q === o) return true; return false; };
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) for (const h of cast(V(b.min.x + ((b.max.x - b.min.x) * (i + 0.5)) / 9, b.max.y + 0.1, b.min.z + ((b.max.z - b.min.z) * (j + 0.5)) / 7), DOWN)) {
    if (!mine(h.object) || h.point.y > 1.4 || normalOf(h).y < 0.8) continue; const bad = Math.hypot(h.point.x - c.x, h.point.z - c.z) + Math.abs(h.point.y - 0.7) * 0.6 + ([0.08, 0.26].some((y) => cast(h.point.clone().add(V(0, y, 0)), V(0, 0, 1), 0.4).length) ? 2 : 0); if ((best && bad >= best.bad) || !fits(h.point)) continue; best = { bad, h };
  }
  return best?.h || cast(V(c.x, b.max.y + 0.05, b.max.z + 0.15), DOWN)[0];
}
// 每件家具可以做什麼：[按鈕文字, 細節, 站的位置（沒寫就是坐在家具上）]
const partOf = (o, n) => { for (; o; o = o.parent) if (o.name === n) return true; return false; };
const ownerOf = (o) => { while (o.parent && !DO[o.name]) o = o.parent; return DO[o.name] ? o.name : ''; };
const beside = (name, x, z) => () => { const o = find(name), c = bounds(o).getCenter(V()), t = ((o.userData.turn || 0) * Math.PI) / 180, dx = x * Math.cos(t) + z * Math.sin(t), dz = z * Math.cos(t) - x * Math.sin(t); return cast(V(clamp(c.x + dx, -W / 2 + 0.25, W / 2 - 0.25), 0.25, clamp(c.z + dz, -D + 0.25, -0.25)), DOWN)[0]; }; // 家具轉過的話，站的位置也跟著轉
// 澆花要站得比花盆高：找花盆旁邊的高處（例如沙發扶手），沒有就站地上
const abovePot = () => {
  const c = bounds(find('盆栽')).getCenter(V()); let best = null;
  for (let r = 0.32; r < 0.62; r += 0.04) for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; for (const h of cast(V(c.x + Math.cos(a) * r, 1.2, c.z + Math.sin(a) * r), DOWN)) { if (h.point.y < 0.35 || h.point.y > 0.9 || normalOf(h).y < 0.8 || ownerOf(h.object) === '盆栽' || !fits(h.point)) continue; const bad = Math.abs(r - 0.4) + Math.abs(Math.sin(a)) * 0.5; if (!best || bad < best.bad) best = { bad, h }; } }
  return best?.h || beside('盆栽', 0.3, 0.42)();
};
const onTop = (name, x) => () => { const b = bounds(find(name)), c = b.getCenter(V()); for (const z of [0.06, 0, -0.06, 0.12]) { const h = cast(V(c.x + x, 1.2, c.z + z), DOWN)[0]; if (h && fits(h.point)) return h; } return cast(V(c.x + x, 0.25, b.max.z + 0.25), DOWN)[0]; };
const HERE = { 沙發: ['客廳'], 茶几: ['客廳'], 書桌: ['客廳'], 書櫃: ['客廳'], 電視: ['客廳'], 盆栽: ['客廳'], 玩具籃: ['客廳'], 地毯: ['客廳', '臥室'], 椅子: ['客廳', '廚房'], 窗戶: ['客廳', '廚房', '臥室'], 餐桌: ['廚房'], 流理台: ['廚房'], 爐子: ['廚房'], 冰箱: ['廚房'], 床: ['臥室'], 鋼琴: ['臥室'], 鏡子: ['臥室'], 衣櫃: ['臥室'], 玩偶: ['臥室'], 躺椅: ['陽台'], 花圃: ['陽台'], 望遠鏡: ['陽台'], 小圓桌: ['陽台'], 欄杆: ['陽台'] };
const SPOT = { 門口: '門', 窗戶: '窗戶', 檯燈: '落地燈' }, seats = {}, PLACE0 = { ...order.PLACES };
const DO = {
  床: ['睡覺', () => ({}), null], // 有床就先睡床
  茶几: ['吃櫻桃', () => ({}), null], 沙發: ['睡覺', () => ({}), null], 地毯: ['跳舞', () => ({}), null], 椅子: ['打瞌睡', () => ({ mode: 'doze' }), null],
  書櫃: ['看書', () => ({ mode: 'read', own: book }), null], 書桌: ['用電腦', () => ({ mode: 'type', look: things.screens.desk?.mid }), null],
  電視: ['看電視', () => ({ mode: 'watch', look: things.screens.tv?.mid, cam: { yaws: (things.screens.tv?.dir.x < 0 ? [-0.55, -0.8, -0.3] : [0.55, 0.8, 0.3]), els: [0.12, 0.25], dists: [2.45, 2.2], shift: things.screens.tv?.dir.x < 0 ? 0.24 : -0.24, up: 0.29 } }), () => { const { mid, dir } = things.screens.tv; return floorAt(mid.x + dir.x * 0.85, mid.z + dir.z * 0.85 + 0.12); }],
  流理台: ['喝水', () => ({ mode: 'drink' }), onTop('流理台', 0.5)], 爐子: ['做菜', () => { dishNow = wish || choose(heart.knowLove ? heart.love : ''); wish = ''; if (!dishes[dishNow]) dishNow = '鬆餅'; return recipe(dishNow).way === '烤' && find('爐子') && doors.list.烤箱 ? { mode: 'cook', seat: '烤箱前', look: doors.list.烤箱.mid, cam: { shift: 0.13, up: 0.02, els: [0.16, 0.26], yaws: [0.1, 0.3, -0.2], dists: [1.35, 1.15] } } : { mode: 'cook' }; }, onTop('流理台', 1.24)], 餐桌: ['吃櫻桃', () => ({}), null], 冰箱: ['開冰箱', () => { cold = !!doors.list.冷凍庫 && Math.random() < 0.4; return cold ? { mode: 'fridge', cam: { up: 0.46, els: [0.14, 0.24], yaws: [-0.1, 0, 0.2], dists: [3.0, 2.7] } } : { mode: 'fridge' }; }, beside('冰箱', -0.1, 0.62)], 衣櫃: ['開衣櫃', () => ({ mode: 'closet', cam: { up: 0.5, els: [0.14, 0.24], yaws: [-0.1, 0, 0.2], dists: [3.3, 3] } }), beside('衣櫃', 0, 0.72)],
  鋼琴: ['彈琴', () => ({ mode: 'piano', cam: { els: [0.42, 0.5], yaws: [0, 0.3, -0.3] } }), beside('鋼琴', 0, -0.36)], 鏡子: ['照鏡子', () => ({ mode: 'mirror', look: bounds(find('鏡子')).getCenter(V()), cam: { shift: 0.17, up: 0.04, els: [0.16, 0.24], yaws: [1.59, 1.45], dists: [1.66, 1.5] } }), beside('鏡子', 0.32, 0.4)], 玩偶: ['抱玩偶', () => ({ mode: 'hug', own: doll }), beside('玩偶', 0.5, -0.05)],
  躺椅: ['曬太陽', () => ({ mode: 'doze' }), null], 花圃: ['澆花', () => ({ mode: 'water', look: bounds(find('花圃')).getCenter(V()) }), beside('花圃', -0.35, 0.36)], 望遠鏡: ['看望遠鏡', () => ({ mode: 'scope', look: bounds(find('望遠鏡')).getCenter(V()), cam: { up: 0.05, dists: [1.5, 1.3] } }), () => spotOn(find('木箱'))], 小圓桌: ['吹泡泡', () => ({ mode: 'bubble' }), beside('小圓桌', 0.35, 0.45)],
  盆栽: ['澆花', () => ({ mode: 'water', look: bounds(find('盆栽')).getCenter(V()) }), abovePot], 玩具籃: ['玩球', () => ({ mode: 'ball', own: ball }), beside('玩具籃', 0.45, 0.05)],
};
for (const q of mods.rooms()) order.addPlace(q.at, q.call, true); for (const q of mods.of('room')) { const at = q.own ? mods.rooms().find((v) => v.id === q.id).at : q.base; for (const p of q.layout.put) { if (p.f) { const n = p.f.split('/')[1].replace(/\d+$/, ''); if (HERE[n] && !HERE[n].includes(at)) HERE[n].push(at); continue; } const m = mods.items.find((v) => v.id === p.m); if (m && at !== ROOM && !(m.name in PLACE0)) { order.addPlace(m.name, m.label ? [m.label] : [], false); (HERE[m.name] ||= []).push(at); } } }
const LIVEIN = Object.fromEntries(placed.map((q) => [q.o.name, q.item])), SITS = { 坐: '坐下', 躺: '躺下' }; for (const { item, o } of placed) { const n = item.name; if (o.name !== `擺設_${n}`) continue; if (!(n in PLACE0) || !find(n)) { SPOT[n] = o.name; order.addPlace(n, item.label ? [item.label] : [], false); HERE[n] = [ROOM]; } } for (const { item, o } of placed) if (item.act || item.move || item.say.length) DO[o.name] = [item.label || item.name, () => ({}), () => null]; // 工作室做的擺設
function useIt(name, self) { const it = LIVEIN[name]; if (it.act === '坐' || it.act === '躺' || it.act === '站') seats[name] ||= spotOn(find(name)); runScript([{ move: '走到', place: name }, ...(SITS[it.act] ? [{ move: SITS[it.act] }] : []), ...(it.move ? [{ move: it.move }] : []), ...(SITS[it.act] ? [{ move: '等一下', times: 3 }] : [])], { text: self ? '' : it.label || it.name, self }); if (it.say.length) setTimeout(() => say(mods.call(oneOf(it.say)), '開心'), 1800); return true; }
const TVS = mods.of('tv').map((q) => ({ ...q, pics: q.imgs.map(mods.pic).filter(Boolean) })).filter((q) => q.pics.length); let tvN = -1, tvS = 0, tvT = 0; // 你做的電視節目和海底卡通輪流演
function paintTv(g, t) { if (!TVS.length) { paintSea(g, t); return; } if (tvN < 0 || her.since < tvS) { tvN = (tvN + 1) % (TVS.length + 1); tvT = t; const q = TVS[tvN]; if (q?.say.length) setTimeout(() => her.mode === 'watch' && say(mods.call(oneOf(q.say)), '開心'), 2600); } tvS = her.since; const q = TVS[tvN]; if (!q) { paintSea(g, t); return; }
  const i = q.pics[Math.floor(Math.max(0, t - tvT) / q.sec) % q.pics.length], k = Math.max(384 / i.width, 216 / i.height); g.fillStyle = '#000'; g.fillRect(0, 0, 384, 216); g.drawImage(i, (384 - i.width * k) / 2, (216 - i.height * k) / 2, i.width * k, i.height * k); if (q.title) { g.font = '700 26px "Microsoft JhengHei UI", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(20,30,60,.72)'; g.fillRect(0, 176, 384, 40); g.fillStyle = '#fff'; const w = g.measureText(q.title).width + 384; g.fillText(q.title, 384 - ((t * 70) % w), 197); } }
things.screen('tv', find('電視'), paintTv); things.screen('desk', find('書桌'), paintDesk); if (!things.screens.tv) delete DO.電視;
function around(o) { // 站的位置被擋住了（例如聖誕樹擋在書櫃前面）：改在旁邊的地上做
  if (!['read', 'water', 'watch', 'hug', 'ball', 'doze'].includes(o.mode)) return false; const b = bounds(find(o.name)), l = [];
  for (let i = 0; i < NX; i += 2) for (let j = 0; j < NZ; j += 2) if (free[i + j * NX]) { const x = cx(i), z = cz(j), d = Math.hypot(Math.max(b.min.x - x, 0, x - b.max.x), Math.max(b.min.z - z, 0, z - b.max.z)); if (d < 1.4) l.push([d, x, z]); }
  l.sort((p, q) => p[0] - q[0]); let n = 0; for (const [, x, z] of l) { const h = floorAt(x, z); if (!h || h.point.y > 0.06 || !fits(h.point)) continue; if (travel({ ...o, p: h.point.clone() })) return true; if (++n > 24) break; } return false;
}
function perform(name, self) { if (LIVEIN[name]) { if (!self) waiting = []; return useIt(name, self); } const [, o, place] = DO[name]; if (!self) { waiting = []; mature(soul.FROM[name], 2); if (DO[name][0] === heart.hate && !heart.knowHate) { heart.knowHate = true; soul.put(); panel.nature(); setTimeout(() => say(`其實我不太喜歡${heart.hate}……不過你叫我做，我就做。`, '普通'), 1200); } } const info = o(), h = info.seat ? (seats[info.seat] ||= beside('爐子', -0.36, 0.6)()) : (seats[name] ||= place ? place() : ['茶几', '餐桌'].includes(name) && bowl ? cast(TABLE.clone().add(V(0, 0.1, 0)), DOWN)[0] : spotOn(find(name))); { const t = ((find(name)?.userData.turn || 0) * Math.PI) / 180; if (t && info.cam?.yaws) info.cam = { ...info.cam, yaws: info.cam.yaws.map((y) => y + t) }; } return !!h && (goTo(h, { ...info, self, name }) || around({ ...info, self, name })); } // 家具轉了，鏡頭也跟著轉過去
const button = (box, text, run) => { const b = document.createElement('button'); b.textContent = text; b.onclick = run; $(box).append(b); return b; };
for (const name of ['茶几', '餐桌', '沙發', '床', '躺椅', '地毯', '椅子', '流理台', '爐子', '冰箱', '書櫃', '書桌', '電視', '鋼琴', '鏡子', '衣櫃', '玩偶', '望遠鏡', '小圓桌', '盆栽', '花圃', '玩具籃']) if (find(name) && DO[name]) button('spots', DO[name][0], () => (name === '爐子' ? askDish() : perform(name)));
for (const { item, o } of placed) if (DO[o.name] && o.name === `擺設_${item.name}`) button('spots', item.label || item.name, () => perform(o.name));
$('call').onclick = () => { waiting = []; callYou(); }; $('show').onclick = () => { waiting = []; showYou(); };

// 點一下丟進去，或拖到客廳裡想放的地方
function tray(give) {
  const b = button('gives', '', null); b.title = b.ariaLabel = `給她${give.name}`; const i = new Image(); i.src = give.src; i.alt = ''; i.draggable = false; b.append(i, give.name); let ghost = null, from, dragged = false;
  const move = (e) => { if (!ghost && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 8) { ghost = i.cloneNode(); ghost.className = 'ghost'; document.body.append(ghost); dragged = true; } if (ghost) ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%, -50%)`; };
  const end = (e) => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (ghost && e.type === 'pointerup') dropAt(give, e); ghost?.remove(); ghost = null; };
  b.onpointerdown = (e) => { if (e.button) return; from = [e.clientX, e.clientY]; dragged = false; addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end); };
  b.onclick = () => { if (dragged) { dragged = false; return; } throwIn(give); guide?.did('給'); }; b.oncontextmenu = (e) => e.preventDefault();
}
function dropAt(give, e) { const r = renderer.domElement.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; throwIn(give, pick(e)); guide?.did('給'); }
async function ownPicture(file, e) { // 你自己的圖：縮小；照片加白邊，變成一張相片
  if (!file?.type.startsWith('image/')) { say('這個不是圖片，她拿不起來'); return; }
  const src = URL.createObjectURL(file), img = new Image(); img.src = src; try { await img.decode(); } catch { say('這張圖打不開'); URL.revokeObjectURL(src); return; }
  const k = Math.min(1, 380 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k)), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = w; c.height = h; g.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(src);
  const solidAt = [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]].every(([x, y]) => g.getImageData(x, y, 1, 1).data[3] > 200); if (solidAt) { const m = 16; c.width = w + m * 2; c.height = h + m * 2; g.fillStyle = '#fffdf6'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, m, m, w, h); g.strokeStyle = '#2a3060'; g.lineWidth = 5; g.strokeRect(2.5, 2.5, c.width - 5, c.height - 5); }
  const give = makeGive({ type: '看', name: file.name, img: c, src: c.toDataURL(), mine: true }); if (e) dropAt(give, e); else throwIn(give);
}
$('file').onchange = (e) => { for (const f of e.target.files) ownPicture(f); e.target.value = ''; };
addEventListener('airoom-warm', () => talk.prep()); addEventListener('dragover', (e) => e.preventDefault()); addEventListener('drop', (e) => { e.preventDefault(); for (const f of e.dataTransfer.files) ownPicture(f, { clientX: e.clientX, clientY: e.clientY }); });
const named = (t) => souls.plain(mods.me.who === '大肥魚' ? t : t.replaceAll('大肥魚', mods.me.who)); let note = '', noteTill = 0; function say(t, feel = '普通') { t = named(t); note = t; const mood = her.lie > 0.5 || hour() === 'late' && needs.energy < 40 ? '想睡' : feel, list = score(t, mood), end = list[list.length - 1], len = end ? end.t + end.len : 0.5; noteTill = T + Math.max(len, 0.8 + t.length * 0.09) + 1.6 + t.length * 0.05; her.voice = { feel, talk: T + len, till: noteTill, t0: T, list }; still = false; cry(t, mood); }
let crying = null; function cry(t, feel) { crying?.stop(); crying = null; if (!audio || !loud || audio.state !== 'running') return; crying = speak(audio, t, feel, opts.voice, 0.3 * (her.lie > 0.5 ? 0.45 : hour() === 'late' || care.working() ? 0.6 : 1)); } // 內容看字幕，聲音只有「deep deep」
// ---------- 一連串的動作：你說的話排成一串步驟，她一步一步演 ----------
let script = null, inScript = false, teach = null, lastJob = null, guess = null, gifts = [];
const HOME = { 球: '玩具籃', 故事書: '書櫃' }, floorSpots = {}, hideSpots = {};
const known = () => [...new Set([...gifts.map((g) => g.name), ...menu(), ...things.list.map((q) => q.give.name), ...(her.item ? [her.item.give.name] : [])])];
const INNER = { // 拿東西時才用得到的動作
  開門: { len: 1.1, f: (u) => ({ lid: 0, mouth: 'o', nod: -12, turn: 0.5, press: -0.05, ear: 0.7, hands: [[446, 718], [650, 600 - 200 * Math.sin(clamp(u * 1.4) * 3.14)]] }), at: 0.5, end: () => openDoor(3.5) },
  放好: { len: 0.7, f: (u) => ({ press: 0.16 * Math.sin(u * 3.14), nod: 16, mouth: 'smile', hands: [[424, 735 + 90 * Math.sin(u * 3.14)], [576, 735 + 90 * Math.sin(u * 3.14)]] }), end: () => { if (her.item) her.item.own = false; putDown(); } },
  丟: { len: 0.75, f: (u) => (u < 0.55 ? { eyes: 'squeeze', mouth: 'flat', lean: -0.1 * ease(u / 0.5), press: 0.05, hands: [[330, 420], [470, 380]] } : { eyes: 'happy', mouth: 'big', lean: 0.12, hands: [[600, 560], [820, 520]], reach: [1.2, 1.5] }), at: 0.6, end: toss },
  給你看: { len: 2.8, f: (u) => { const k = Math.min(ease(u * 6), ease((1 - u) * 7)); return { lid: 0, eyes: u > 0.35 ? 'happy' : 'spark', mouth: 'big', ear: 0.8, tilt: 0.05 * Math.sin(u * 16), hands: [[500 - 95 - 70 * k, 735 + 60 * k], [500 + 95 + 70 * k, 735 + 60 * k]], reach: [1 + 0.4 * k, 1 + 0.4 * k], big: 215 + 200 * k }; } },
  偷看: { len: 4.6, f: (u) => ({ hop: popUp * Math.sin(clamp((u - 0.55) / 0.36) * 3.14), press: 0.16 - 0.16 * Math.sin(clamp((u - 0.55) / 0.3) * 3.14), lid: u > 0.55 ? 0 : 0.6, eyes: u > 0.55 ? '' : 'squeeze', mouth: 'cat', hands: u < 0.55 ? [[420, 545], [580, 545]] : [[350, 604], [650, 604]], ear: u > 0.55 ? 0.9 : -0.6, turn: u > 0.55 ? 0.6 * Math.sin(u * 30) : 0 }) },
};
function toss() { // 丟到旁邊的空地上
  const it = her.item; if (!it) return; her.item = null; if (it.own && it.give === drawing) return; let spot = null;
  for (const [x, z] of [[0.75, 0.15], [-0.75, 0.15], [0.55, 0.4], [-0.55, 0.4], [0.5, -0.3], [-0.5, -0.3], [0.35, 0.1]]) { const p = her.p.clone().add(V(x, 0, z)); if (Math.abs(p.x) > W / 2 - 0.25 || p.z > -0.3 || p.z < -D + 0.3) continue; const h = floorAt(p.x, p.z); if (h && h.point.y < 0.06 && fits(h.point)) { spot = h.point; break; } }
  things.add(it.give, spot || floorAt(0.5, -0.9).point, { stage: it.stage, shown: true, from: her.p.clone().add(V(0, 0.2, 0)) }); sound(420, 0.1, 0.12);
}
const go = (extra) => ({ mode: 'act', self: true, keep: true, quiet: true, ...extra });
function nearFloor(name) { // 家具前面站得下的地板，由近到遠
  return (floorSpots[name] ||= (() => { const b = bounds(find(name)), c = b.getCenter(V()), l = []; for (let x = b.min.x - 0.45; x <= b.max.x + 0.45; x += 0.08) for (let z = b.min.z - 0.3; z <= b.max.z + 0.55; z += 0.08) { if (Math.abs(x) > W / 2 - 0.16 || z > -0.25 || z < -D + 0.16) continue; const dx = Math.max(b.min.x - x, 0, x - b.max.x), dz = Math.max(b.min.z - z, 0, z - b.max.z), d = Math.hypot(dx, dz); if (d < 0.05) continue; const h = floorAt(x, z); if (h && h.point.y < 0.06 && fits(h.point)) l.push([Math.abs(d - 0.2) + Math.abs(x - clamp(c.x, -W / 2 + 0.4, W / 2 - 0.4)) * 0.45 - z * 0.12, h.point.clone()]); } return l.sort((p, q) => p[0] - q[0]).slice(0, 12).map((q) => q[1]); })());
}
function goPlace(place, o) {
  if (place === '螢幕前') return comeFront(o); const name = SPOT[place] || place; if (!find(name)) return false;
  if (['沙發', '茶几', '地毯', '椅子', '床', '躺椅', '餐桌'].includes(name) || (LIVEIN[name] && ['坐', '躺', '站'].includes(LIVEIN[name].act))) { const h = (seats[name] ||= ['茶几', '餐桌'].includes(name) && bowl ? cast(TABLE.clone().add(V(0, 0.1, 0)), DOWN)[0] : spotOn(find(name))); if (h && goTo(h, o)) return true; }
  return nearFloor(name).some((p) => travel({ ...o, p: p.clone() }));
}
function hideAt(place) { // 找一個從外面看，身體幾乎被擋住的地方
  const eye = roomView.cam.position, name = SPOT[place] || place || '', c = name && find(name) ? bounds(find(name)).getCenter(V()) : null;
  return (hideSpots[name] ||= (() => { const l = [], open1 = (p, y) => { const q = p.clone().add(V(0, y, 0)), d = q.sub(eye), len = d.length(); return !cast(eye, d.normalize(), len - 0.05).length; }; for (let i = 1; i < NX; i += 2) for (let j = 1; j < NZ; j += 2) { if (!free[i + j * NX]) continue; const p = V(cx(i), 0.013, cz(j)), seen = [0.08, 0.2, 0.32].filter((y) => open1(p, y)).length; if (seen > 1) continue; let pop = 0; while (pop < 0.6 && !open1(p, 0.27 + pop)) pop += 0.06; l.push([seen * 0.8 + Math.max(0, pop - 0.12) * 2 + (c ? Math.hypot(p.x - c.x, p.z - c.z) : p.distanceTo(TABLE) * 0.2), p, Math.min(0.5, pop + 0.06)]); } const out = V(0, 0, -0.6); return l.sort((p, q) => p[0] - q[0]).slice(0, 40).filter((q) => route(q[1], out)).slice(0, 14).map((q) => Object.assign(q[1], { pop: q[2] })); })()); // 走不出來的角落不躲
}
function grab(name, o) {
  if (her.item?.give.name === name) return true; const it = things.list.filter((q) => q.give.name === name).sort((p, q) => p.land.distanceTo(her.p) - q.land.distanceTo(her.p))[0];
  if (it) { waiting = waiting.filter((q) => q !== it); return fetch(it, true, { ...o, keep: false }); }
  if (!HOME[name] || !goPlace(HOME[name], { ...o, keep: false })) return false; script.steps.unshift({ move: '取出', thing: name }); return true;
}
const missing = (steps) => steps.find((s) => (s.move === '撿起' || (s.move === '吃掉' && s.thing)) && !HOME[s.thing] && !things.list.some((q) => q.give.name === s.thing) && her.item?.give.name !== s.thing)?.thing; // 房間裡根本沒有的東西
function runScript(steps, info = {}) {
  if (teach) endTeach(); const jump = plan[0]?.kind === 'jump' ? [plan[0]] : []; plan = jump; her.walk = 0; her.back = false; opening = ''; hello = ''; her.touch = null; if (her.item?.own) her.item = null; her.mode = 'act'; her.since = 1;
  if (games?.on) games.stop(); target = { p: (jump[0]?.b || her.p).clone(), mode: 'act', name: '' }; if (!jump.length && closeView.cam) lookHere(); script = { steps: plot(steps), info, n: 0, hold: 0 }; if (info.text) lastJob = { text: info.text, steps, at: T, sure: info.sure }; near = true; waited = 0; talked = T; label();
}
// 要做的事在別的房間：先插進「去那個房間」
const DOES = { 睡覺: ['客廳', '臥室', '陽台'], 吃櫻桃: ['客廳', '廚房'], 打瞌睡: ['客廳', '廚房', '陽台'], 看書: ['客廳'], 用電腦: ['客廳'], 看電視: ['客廳'], 玩球: ['客廳'], 澆花: ['客廳', '陽台'], 喝水: ['廚房'], 做菜: ['廚房'], 開冰箱: ['廚房'], 彈琴: ['臥室'], 照鏡子: ['臥室'], 開衣櫃: ['臥室'], 抱玩偶: ['臥室'], 曬太陽: ['陽台'], 看望遠鏡: ['陽台'], 吹泡泡: ['陽台'] };
const isHere = (s) => (OWN || placed.length || borrowed.length) && (['走到', '躲起來'].includes(s.move) ? !!find(SPOT[s.place] || s.place) : Object.keys(DO).some((k) => DO[k][0] === s.move && find(k))); // 你蓋的房間裡也有沙發，就不用跑去客廳
function plot(steps) { let now = ROOM; const l = []; for (const s of steps) { if (s.move === '去房間') { if (s.place !== now && ROOMS.includes(s.place)) l.push(s); now = s.place; continue; } const need = now === ROOM && isHere(s) ? null : s.move === '走到' || s.move === '躲起來' ? HERE[s.place] : s.move === '撿起' ? (HOME[s.thing] && !things.list.some((q) => q.give.name === s.thing) && her.item?.give.name !== s.thing ? HERE[HOME[s.thing]] : null) : DOES[s.move]; if (need && !need.includes(now)) { now = need[0]; l.push({ move: '去房間', place: now }); } l.push(s); } return l; }
const WALK = { 往左走: [-1, 0], 往右走: [1, 0], 往前走: [0, 1], 後退: [0, -1] };
const lookHere = () => { const c = closeUp(her.p); if (closeView.cam.position.distanceTo(c.position) > 0.001 || closeView.cam.fov !== c.fov) begin(closeView, c); };
function nextStep() {
  const s = script.steps.shift(); if (!s || script.n++ > 40) { endScript(); return; } inScript = true; let ok = true; const next = script.steps[0]?.move, o = go({ lie: next === '躺下' }); near = true;
  if (s.move === '走到') ok = goPlace(s.place, o);
  else if (s.move === '去房間') { pickGate(s.place); ok = goPlace(gate?.name || '門口', o); script.steps.unshift({ move: '穿過門', place: s.place, open: !gate?.d }); }
  else if (s.move === '穿過門') { if (!s.open) { inner('開門'); script.steps.unshift({ ...s, open: true }); } else if (gate && !s.out) { openDoor(9); plan.push({ kind: 'walk', way: [her.p.clone(), gate.inn.clone(), gate.out.clone()], i: 0 }); script.steps.unshift({ ...s, out: true }); } else if (gate?.up && !s.climb) { climb(gate, 1); script.steps.unshift({ ...s, climb: true }); } else { leave(s.place, script.steps, script.info.text); script = null; inScript = false; return; } }
  else if (s.move === '開門') { gate = GATES.find((g) => g.name === s.gate) || GATES[0]; ok = goPlace(gate?.name || '門口', o); script.steps.unshift({ move: '看門外', gate: s.gate }); }
  else if (s.move === '看門外') { if (gate?.d) inner('開門'); script.steps.unshift({ move: '問去哪', gate: s.gate }); }
  else if (s.move === '問去哪') { offerRooms(s.gate && gate?.to ? HOUSE.name(gate.to) : ''); }
  else if (s.move === '撿起') ok = grab(s.thing, go({ quiet: script.n > 1 }));
  else if (s.move === '取出') { const g = gifts.find((q) => q.name === s.thing); if (g) her.item = { give: g, stage: 0, shown: true }; performMove({ move: '站起來' }); }
  else if (s.move === '放下') { if (her.item) inner('放好'); }
  else if (s.move === '丟出去') { if (her.item) { near = false; inner('丟'); script.steps.unshift({ move: '看球' }); } }
  else if (s.move === '看球') { near = false; plan.push({ kind: 'do', wait: true, len: 1.1, t: 0 }); }
  else if (s.move === '拿給你看') { if (!her.item) her.item = { give: drawing, stage: 0, own: true }; ok = comeFront(o); script.steps.unshift({ move: '給你看' }); }
  else if (s.move === '給你看') inner('給你看');
  else if (s.move === '躲起來') { near = false; putDown(); ok = hideAt(s.place).some((p) => { popUp = p.pop; return travel(go({ p: p.clone() })); }); near = false; if (ok) script.steps.unshift({ move: '偷看' }, { move: '走到', place: '螢幕前' }, { move: '鏘鏘' }); }
  else if (s.move === '偷看') { near = false; inner('偷看'); }
  else if (s.move === '鏘鏘') { say('鏘鏘！你有找到我嗎？', '開心'); performMove({ move: '張開手' }); }
  else if (WALK[s.move]) { const [dx, dz] = WALK[s.move]; if (her.p.y > 0.06) script.steps.unshift({ move: '走到', place: '螢幕前' }, s); else { const n = Math.min(4, s.times || 1); ok = [0.5 * n, 0.35 * n, 0.2].some((k) => { const p = cellAt(nearest(V(clamp(her.p.x + dx * k, -W / 2 + 0.3, W / 2 - 0.3), 0, clamp(her.p.z + dz * k, -D + 0.3, -0.35)), true)); return p.distanceTo(her.p) > 0.1 && travel(go({ p: p.setY(0.013) })); }); near = false; if (!ok) { ok = true; say('再過去就撞到了啦！', '驚訝'); } } }
  else if (s.move === '開燈' || s.move === '關燈') { if (s.there) { forced = s.move === '關燈' ? 'late' : ['evening', 'late'].includes(hour()) ? 'evening' : ''; sound(1200, 0.04, 0.12); $('time').textContent = TIMES.find((q) => q[0] === forced)[1]; daylight(); inner('放好'); } else { ok = goPlace('檯燈', o); script.steps.unshift({ ...s, there: true }); } }
  else if (s.move === '吃掉') { const f = things.list.find((q) => q.give.type === '吃' && (!s.thing || q.give.name === s.thing)); if (her.item?.give.type === '吃' && (!s.thing || her.item.give.name === s.thing)) { become('munch'); script.hold = 15.5; script.act = true; } else if (f) { waiting = waiting.filter((q) => q !== f); ok = fetch(f, true, { mode: 'munch', quiet: true, keep: false }); script.hold = 15.5; script.act = true; } else if (s.thing) { ok = true; say(`沒有${s.thing}了……你給我一個嘛！`, '難過'); } else { ok = obey('吃櫻桃'); script.hold = 7; script.act = true; } }
  else if (s.move === '跑一圈') { // 沿著客廳繞一大圈，回到原來的地方
    if (her.p.y > 0.06) { script.steps.unshift({ move: '走到', place: '螢幕前' }, s); } else { const spots = [[1.25, -0.7], [1.2, -2.2], [0.2, -3], [-0.95, -2.6], [-1.2, -0.75]].map(([x, z]) => cellAt(nearest(V(x, 0, z), true))), ring = Array.from({ length: Math.min(5, s.times || 1) }, () => spots).flat(), way = []; let at = her.p.clone(); for (const q of [...ring, her.p.clone()]) { const r = route(at, q); if (r) { way.push(...r); at = q; } } near = false; plan.push({ kind: 'walk', way, i: 0 }, settle()); }
  }
  else if (s.move === '等一下') plan.push({ kind: 'do', wait: true, len: 2 * (s.times || 1), t: 0 });
  else if (ACTS.includes(s.move)) { if (s.move === '做菜') wish = s.dish || ''; ok = obey(s.move); script.hold = s.move === '做菜' && script.steps.length ? 60 : s.move === '開衣櫃' ? 4.4 : 7; script.act = true; }
  else ok = performMove(s);
  if (!['看球', '吃掉'].includes(s.move) && !ACTS.includes(s.move)) script.act = false; inScript = false; label(); if (!ok) { script.steps = []; reply(s.place || s.thing ? `我走不到${String(s.place || s.thing).replace(/^擺設_/, '')}那邊……` : '這個我忘記怎麼做了……再教我一次嘛！', '難過'); }
}
const inner = (name) => plan.push({ kind: 'do', inner: name, len: INNER[name].len, t: 0 });
function performMove(s) {
  const trick = s.frames ? null : skill.find(s.move), frames = s.frames || trick?.frames || libFrames(s.move), d = MOVES[s.move];
  if (trick?.steps) { if (script.n > 24) return false; script.steps.unshift(...trick.steps.map((q) => ({ ...q }))); skill.practise(trick); return true; }
  if (!frames && !d) return false; { const t = LIBRARY[s.move]?.[3]; if (t && !trick) say(mods.call(t), '開心'); } const once = frames && length(frames), times = s.times || (frames ? Math.max(1, Math.min(4, Math.round(2.4 / once))) : 0), sits = frames ? frames.some((f) => f.body === '坐著') : d.sit || d.seated;
  if (her.lie > 0.05 && !d?.lie || her.sit > 0.05 && !sits) plan.push({ kind: 'rise', t: 0 });
  if (d?.lie && !roomToLie(her.p) && her.p.y < 0.06 && !s.moved) { const p = [floorAt(0, -0.6), floorAt(0.4, -0.6), floorAt(-0.4, -0.6)].find((h) => h && roomToLie(h.point)); if (p) { script.steps.unshift({ ...s, moved: true }); return goTo(p, go()); } }
  plan.push({ kind: 'do', move: s.move, frames, times, wake: d?.wake, trick, clumsy: trick ? skill.clumsy(trick) : 0, len: frames ? once * times : seconds(s.move, times), t: 0, rep: -1 }); if (d?.wake) plan.push({ kind: 'rise', t: 0 }); if (!trick && (MOVES[s.move]?.len || frames)) mature('好動', 0.6); return true;
}
function doing(s) { // 這一刻的姿勢
  if (s.wait) return { lid: 0.1, mouth: 'cat', ear: 0.3 }; if (s.inner) return INNER[s.inner].f(clamp(s.t / s.len)); if (s.frames) return frameAt(s.frames, Math.min(s.t, s.len - 0.001), s.clumsy); return moveAt(s.move, Math.min(s.t, s.len - 0.001), s.times);
}
function stepDo(s, dt) {
  const d = s.move && MOVES[s.move], f = s.frames && doing(s), sit = f ? f.sit : d?.sit ?? (d?.seated || s.inner || s.wait ? (her.sit > 0.5 ? 1 : 0) : 0); s.t += dt; her.mode = 'act'; her.since = 1; her.back = false; her.turn = toward(her.turn, 0, dt * 9);
  her.sit = Math.abs(sit - her.sit) < 0.02 ? sit : toward(her.sit, sit, dt * 9); if (d?.lie && her.sit > 0.9) her.lie = Math.min(1, her.lie + dt * 1.6); her.walk = d?.march ? 1 : 0; if (d?.march) her.step += dt * 12.6;
  const rep = Math.floor(s.t / (d && !d.one ? d.len : 99)); if (d && rep !== s.rep && s.t < s.len) { s.rep = rep; if (['跳', '拍手', '跺腳', '翻跟斗', '側手翻'].includes(s.move)) sound(s.move === '拍手' ? 900 : s.move === '跺腳' ? 120 : 480, 0.07, 0.08); }
  const I = s.inner && INNER[s.inner]; if (I?.end && !s.done && s.t >= s.len * (I.at || 1)) { s.done = true; I.end(); }
  if (s.t >= s.len) { her.walk = 0; plan.shift(); if (s.trick && skill.practise(s.trick)) { panel.tricks(); setTimeout(() => say(`「${s.trick.name}」我練熟了！你看，不會歪了！`, '開心'), 600); log(`我把「${s.trick.name}」練熟了！`); } else if (s.trick) panel.tricks(); }
}
function endScript() {
  const { info, act } = script; script = null; near = true; lastJob && (lastJob.at = T); if (act) return; const soft = her.p.y > 0.06;
  if (her.lie > 0.5) { her.item = null; target = { ...target, mode: 'sleep', item: null, own: null }; her.mode = 'sleep'; her.since = 3.2; plan = [{ kind: 'settle', t: 2.9 }]; } else if (her.item?.fresh && serve(her.item.give.name)) { /* 剛做好的不可以自己吃掉 */ } else if (her.item && !her.item.own) become(WAYS[her.item.give.type] || 'look');
  else { her.item = null; become(soft || her.sit > 0.5 ? 'idle' : 'play'); if (her.mode === 'idle') plan = [{ kind: 'settle', t: 0.01 }]; } info.then?.(); label();
}
// 你親手教她：拖她的手、頭、身體，擺好一格就記一格
const teachView = () => panel.coach(teach && { frames: teach.frames.length, cur: teach.cur, trial: !!teach.trial });
const coach = {
  start: (name = '') => { if (teach) return; script = null; inScript = true; near = true; her.touch = null; if (her.item?.own) her.item = null; comeFront({ mode: 'act' }); inScript = false; teach = { cur: blankFrame(), frames: [], drag: null, trial: null, name }; teachView(); label(); },
  set: (k, v) => { teach.cur[k] = v; teach.trial = null; teachView(); }, snap: () => { if (teach.frames.length >= 12) return; teach.frames.push(structuredClone(teach.cur)); sound(880, 0.08, 0.1); teachView(); },
  drop: (i) => { teach.frames.splice(i, 1); teach.trial = null; teachView(); }, look: (i) => { teach.cur = structuredClone(teach.frames[i]); teach.trial = null; teachView(); },
  test: () => { if (!teach.frames.length) coach.snap(); teach.trial = { t: 0, len: length(teach.frames) * (length(teach.frames) < 1.5 ? 2 : 1) }; teachView(); },
  save: (name) => { if (!teach.frames.length) coach.snap(); const n = skill.learn(name, { frames: cleanFrames(teach.frames) }); if (!n) return '這個名字不能用，換一個試試看'; endTeach(); become('play'); panel.tricks(); past.add('教', n); hoped('教'); log(`你教我「${n}」！我會好好練習的。`); gain('mood', 12); near1(5); mature('好學', 4); reply(`「${n}」我學會了！不過要多練幾次才會熟喔。`, '開心'); runScript([{ move: n }]); return ''; },
  stop: () => { endTeach(); become('play'); }, run: (name) => { if (skill.find(name)) runScript([{ move: name }], { text: name }); }, forget: (name) => { skill.forget(name); panel.tricks(); }, list: () => skill.tricks,
};
function endTeach() { teach = null; plan = plan.filter((q) => q.kind !== 'teach'); her.sit = 0; teachView(); }
const HOLD = 105, shoulder = (i) => [500 + (i ? 62 : -62), 678];
function teachGrab(e) { const q = xyOnHer(e); if (!q || plan[0]?.kind !== 'teach') return false; teach.trial = null; const h = teach.cur.hands, d = h.map((p) => Math.hypot(p[0] - q[0], p[1] - q[1])), i = d[0] < d[1] ? 0 : 1, part = d[i] < HOLD ? 'hand' : q[1] < 660 && q[1] > 110 && Math.abs(q[0] - 500) < 290 ? 'head' : ''; if (!part) return false; teach.drag = { part, i, from: q, tilt: teach.cur.tilt, nod: teach.cur.nod }; return true; }
function teachMove(e) {
  const g = teach?.drag, q = g && xyOnHer(e); if (!q) return; const f = teach.cur;
  if (g.part === 'hand') { const [sx, sy] = shoulder(g.i), dx = q[0] - sx, dy = q[1] - sy, k = Math.min(1, 440 / (Math.hypot(dx, dy) || 1)); f.hands[g.i] = [clamp(sx + dx * k, 60, 940), clamp(sy + dy * k, 130, 1040)]; } else { f.tilt = clamp(g.tilt + (q[0] - g.from[0]) / 700, -0.35, 0.35); f.nod = clamp(g.nod + (q[1] - g.from[1]) * 0.35, -24, 60); } still = false;
}
const RINGS = () => { pen.save(); if (shownPose.roll % 1) { const r = shownPose.roll, k = 1 - 0.14 * Math.abs(Math.sin(r * 3.1416)); pen.translate(500, 640 + lifted(r)); pen.rotate(r * 6.2832); pen.scale(k, k); pen.translate(-500, -640); } pen.translate(0, her.sit * 84); pen.lineWidth = 7; for (const [x, y] of pose.hands) { pen.beginPath(); pen.arc(x, y, 46, 0, 7); pen.strokeStyle = 'rgba(255,255,255,.95)'; pen.stroke(); pen.setLineDash([16, 12]); pen.strokeStyle = '#d9563f'; pen.stroke(); pen.setLineDash([]); } pen.restore(); };
const lifted = (r) => Math.abs(Math.sin(r * 6.2832)) * 175 + Math.abs(Math.sin(r * 3.1416)) * 25;
function xyOnHer(e) { // 指標在她那張圖上的座標（她倒過來時也換算回來）
  const r = renderer.domElement.getBoundingClientRect(), eye = shown.cam.position, dir = V(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2, 0.5).applyMatrix4(shown.inv).sub(eye).normalize(), F = her.p.clone().add(V(0, pose.hop + her.hop, 0)), d = eye.clone().sub(her.p), side = V(d.z, 0, -d.x).normalize(), n = V(side.z, 0, -side.x), k = F.clone().sub(eye).dot(n) / dir.dot(n); if (!(k > 0)) return null;
  const w = eye.clone().addScaledVector(dir, k).sub(F), u = TALL / 980; let x = 500 + w.dot(side) / u, y = 1072 - w.y / u; const t = shownPose?.ground ? shownPose.roll : 0; if (t % 1) { const s = 1 - 0.14 * Math.abs(Math.sin(t * 3.1416)), a = -t * 6.2832, X = (x - 500) / s, Y = (y - 640 - lifted(t)) / s; x = 500 + X * Math.cos(a) - Y * Math.sin(a); y = 640 + X * Math.sin(a) + Y * Math.cos(a); } return [x, y - her.sit * 84];
}
// ---------- 門 ----------
const TONES = { 客廳: '#a9cdbb', 廚房: '#ecd6a8', 臥室: '#c9b9ce', 陽台: '#cfe0e6' }, doors = makeDoors({ find, renderer, look: () => lookNow, gates: DOORS.map((q) => ({ ...q, wall: q.to && (HOUSE.hue(q.to) || TONES[HOUSE.info[q.to].base]) })) }); let doorTill = 0;
const GATES = DOORS.map((q) => { const at = doorAt(INFO, q.s, q.t).setY(0.013), way = { l: V(-1), r: V(1), b: V(0, 0, -1), f: V(0, 0, 1) }[q.s]; return { ...q, at, way, d: doors.list[q.name] || null, inn: at.clone().addScaledVector(way, q.s === 'f' ? -0.2 : -0.14), out: at.clone().addScaledVector(way, q.s === 'f' ? 0.8 : 0.42) }; }); let gate = GATES[0]; // 這間的每一個出口。gate：現在要走的那一個
if (gate) SPOT.門口 = gate.name; const gateOf = (e) => GATES.find((q) => e && q.s === e[1] && Math.abs(q.t - e[2]) < 0.02), pickGate = (place) => { gate = gateOf(HOUSE.path(KEY, HOUSE.keyOf(place))?.out) || GATES[0]; };
const creak = () => { sound(190, 0.12, 0.16); setTimeout(() => sound(130, 0.25, 0.1), 160); }, openDoor = (sec) => { if (gate?.d && !gate.d.want) creak(); doorTill = Math.max(doorTill, T + sec); };
function doorkeeper(dt) { // 門什麼時候開著：她剛開、正在走過去、或在問你要去哪；冰箱是她在找東西時
  for (const g of GATES) if (g.d) g.d.want = (g === gate && (T < doorTill || leaving || panel?.asking().offer?.[0] === WHERE)) || (her.p.clone().sub(g.at).dot(g.way) > -0.12 && Math.hypot(her.p.x - g.at.x, her.p.z - g.at.z) < 0.7) ? 1 : 0; const idle = !plan.length, a = her.since, D = { 冰箱: idle && her.mode === 'fridge' && !cold && a > 0.9, 冷凍庫: idle && her.mode === 'fridge' && cold && a > 1.2, 衣櫃: idle && her.mode === 'closet' && a > 0.5, 烤箱: idle && her.mode === 'cook' && target.seat === '烤箱前' && ((a > 6.4 && a < 7.8) || a > 12.4) }; // 烤箱：放進去、拿出來各開一次
  const cake = doors.list.烤箱?.more; if (cake) for (const n in cake) cake[n].visible = n === (cake[dishNow] ? dishNow : '草莓蛋糕'); for (const n in D) { const f = doors.list[n]; if (!f) continue; if (D[n] && !f.want) sound(160, 0.1, 0.14); f.want = D[n] ? 1 : 0; } doors.step(dt, () => sound(95, 0.14, 0.2));
}
const WHERE = '要去哪個房間？';
// ---------- 換房間：走到門口、開門、畫面暗一下，打開另一間 ----------
let guide = null, leaving = false, snap = null, arriving = '', games = null, gaming = false, blown = 0, idleNow = 0, idleWas = 0, moved = Date.now();
const TUNE = { song: 0, at: 0, gap: 0 }, SONGS = [ // 都是很久以前的兒歌，沒有版權問題：小星星、歡樂頌、小蜜蜂。[音高, 幾拍]
  [[0, 1], [0, 1], [7, 1], [7, 1], [9, 1], [9, 1], [7, 2], [5, 1], [5, 1], [4, 1], [4, 1], [2, 1], [2, 1], [0, 2], [7, 1], [7, 1], [5, 1], [5, 1], [4, 1], [4, 1], [2, 2], [7, 1], [7, 1], [5, 1], [5, 1], [4, 1], [4, 1], [2, 2], [-10, 2]],
  [[4, 1], [4, 1], [5, 1], [7, 1], [7, 1], [5, 1], [4, 1], [2, 1], [0, 1], [0, 1], [2, 1], [4, 1], [4, 1.5], [2, 0.5], [2, 2], [4, 1], [4, 1], [5, 1], [7, 1], [7, 1], [5, 1], [4, 1], [2, 1], [0, 1], [0, 1], [2, 1], [4, 1], [2, 1.5], [0, 0.5], [0, 2], [-10, 2]],
  [[7, 1], [4, 1], [4, 2], [5, 1], [2, 1], [2, 2], [0, 1], [2, 1], [4, 1], [5, 1], [7, 1], [7, 1], [7, 2], [7, 1], [4, 1], [4, 2], [5, 1], [2, 1], [2, 2], [0, 1], [4, 1], [7, 1], [7, 1], [0, 2], [-10, 2]]];
const goRoom = (place) => { if (place === ROOM || leaving) return; panel.ask('offer', null); reply(oneOf([`去${place}囉！`, `走！去${place}！`, `${place}～我來了！`])); setTimeout(() => runScript([{ move: '去房間', place }], { text: `去${place}` }), 500); };
function climb(g, dir) { // 走樓梯：一階一階跳上去。dir 1 走出去，-1 走進來
  const n = 4, lip = g.up > 0 ? 0.52 : 0.72, foot = (i) => (i ? g.at.clone().addScaledVector(g.way, lip + (i - 1) * 0.2).setY(0.013 + i * 0.17 * g.up) : g.out.clone().setY(0.013)), way = Array.from({ length: n + 1 }, (_, i) => foot(i)); if (dir < 0) { way.reverse(); her.p.copy(way[0]); } plan.push({ kind: 'stair', way, t: 0 });
}
function leave(place, rest = [], text = '') {
  if (leaving) return; leaving = true; const it = her.item; her.item = null; near = false; keep(); soul.put(); crying?.stop();
  try { localStorage.setItem('airoom-room', place); sessionStorage.setItem('airoom-go', JSON.stringify({ to: place, via: HOUSE.path(KEY, HOUSE.keyOf(place))?.into, ...(text === 'stay' || text === 'works' ? { stay: true, works: text === 'works' } : {}), steps: rest, text, forced, held: it && !it.own ? { ...packed(it.give, it.stage, it.shown, her.p), fresh: !!it.fresh } : null })); } catch { try { localStorage.setItem('airoom-room', place); sessionStorage.setItem('airoom-go', JSON.stringify({ to: place, steps: rest, text })); } catch { /* 記不住就空手過去 */ } }
  keep = () => {}; const go = () => { if (going) return; going = true; location.reload(); }; let going = false; still = false;
  snap = () => { try { const v = shown === roomView && gate ? V(gate.at.x, gate.s === 'f' ? 0 : 0.5, gate.at.z).applyMatrix4(shown.vp) : { x: 0.5, y: 0 }; sessionStorage.setItem('airoom-pic', JSON.stringify({ src: renderer.domElement.toDataURL('image/jpeg', 0.72), at: [(v.x + 1) * 50, (1 - v.y) * 50], needs: document.querySelector('.needs').innerHTML, chat: $('chat').innerHTML })); } catch { /* 太大就算了 */ } go(); }; setTimeout(go, 700); // 視窗被蓋住時不會再畫，時間到也要走
}
function offerRooms(only) { say(only ? `這扇門後面是${only}！要去嗎？` : '要去哪裡？', '開心'); setTimeout(() => panel.ask('offer', null, WHERE), 40000); panel.ask('offer', { text: WHERE, buttons: [...(only ? [only] : ROOMS.filter((n) => n !== ROOM)).map((n) => [only ? `去${n}` : n, () => goRoom(n)]), ['不去了', () => panel.ask('offer', null)]] }); }
// ---------- 她送你東西 ----------
const mailman = () => talk.memory.find((q) => q.startsWith('對方的名字叫'))?.slice(6) || '';
const madeUp = (kind) => (kind === '信' ? keeps.letter({ name: mailman(), days: days(), level: level(), did: did.list.filter((q) => !['睡覺', '畫圖', '寫信'].includes(q)).slice(-1)[0] || '', love: heart.love }) : kind === '星星' ? keeps.star() : keeps.draw({ sky: skyNow }));
const dishes = {}, photo = (k) => keeps.picture(k, { star: tools.star, letter: tools.letter, bloom: flower.bloom, dishes: Object.fromEntries(Object.entries(dishes).map(([n, g]) => [n, g.img])) });
function craft(kind, self) { gift = madeUp(kind); const p = floorAt(0.3, -0.85) || floorAt(0, -0.6); if (!self) near = true; return p && goTo(p, { mode: 'draw', self }) ? true : comeFront({ mode: 'draw', self }); } // 先畫好再拿來給你
function present(k) { gift = k; const self = target.self; if (!comeFront({ mode: 'show', own: makeGive({ type: '看', name: k.title, img: photo(k) }) })) return false; gift = k; if (self) tell(`她要送你${k.title}！`); setTimeout(() => say(k.kind === '信' ? '這封信給你！回去才可以看喔！' : k.kind === '花' ? `這朵${k.what}送你！是我們一起種的喔！` : k.kind === '星星' ? '這個送你！它會笑喔！' : `送你！${k.text}`, '害羞'), 300); panel.ask('offer', { text: `她要送你${k.title}`, buttons: [['收下', () => take()], ...(k.kind === '花' ? [['插在客廳花瓶', () => { take(); arrange(k, '客廳'); }]] : [])] }); return true; }
function take(quiet) { const k = gift; gift = null; panel.ask('offer', null); if (!k) return; if (k.kind === '大願望') localStorage.removeItem('airoom-gift'); keeps.add(k); panel.keeps(); log(`我送你${k.title}，${quiet ? '幫你放進收藏了。' : '你收下了！'}`); if (quiet) return; gain('mood', 10); near1(4); mature('黏人', 1.5); her.item = null; if (k.kind === '信') hoped('信'); become('greet'); say(oneOf(['要好好收著喔！', '不可以弄丟喔！我會檢查！', '嘿嘿，下次再做更好的給你！']), '害羞'); }
const did = (() => { try { const v = JSON.parse(localStorage.getItem('airoom-did')); return v?.day === new Date().toLocaleDateString('sv') && Array.isArray(v.list) ? v : { list: [] }; } catch { return { list: [] }; } })(); // 她今天真的做過的事，聊天時只能說這些
function note1(what) { const day = new Date().toLocaleDateString('sv'); if (did.day !== day) { did.day = day; did.list = []; } if (!what || did.list[did.list.length - 1] === what) return; did.list = [...did.list.filter((q) => q !== what), what].slice(-12); try { localStorage.setItem('airoom-did', JSON.stringify(did)); } catch { /* 沒關係 */ } }
// ---------- 每天的小願望 ----------
function hoped(id) { const b = hope.toward(id), w = hope.did(id), fresh1 = hope.bigNew(); panel?.hope(); if (b?.done) bigDone(b.name); else if (b?.step && !w) setTimeout(() => say(b.left ? `「${b.name}」又完成一件了！還剩 ${b.left} 件！` : '快完成了！', '開心'), 2800); if (fresh1) setTimeout(() => tellBig(fresh1), w ? 9000 : 3000); if (!w) return; near1(6, true); gain('mood', 15); log(`你幫我實現了今天的願望：${w.want.replace(/她/g, '我')}！`); panel?.hope(); [880, 1175, 1568].forEach((f, i) => setTimeout(() => sound(f, 0.3, 0.1), i * 130)); setTimeout(() => say(w.all ? '兩個願望都實現了！今天是最棒的一天！' : oneOf(['你記得我的願望！我好開心！', '耶！我今天就是想要這個！', '願望實現了！你是魔法師嗎？']), '開心'), 2800); if (w.all) events?.soon('謝謝你'); }
function tellBig(name) { if (leaving || !hope.big()) return; const b = hope.big(), t = `我有一個大願望！我想要「${name || b.name}」！要${b.steps.filter((q) => !q.done).map((q) => q.text.replace(/（.*?）/g, '').replace(/她做的/g, '我做的').replace(/她/g, '我').replace(/你們/g, '我們')).join('、')}。慢慢來沒關係！`; talk.record('her', t); panel.chat(); say('我有一個大願望！你要聽嗎？', '驚訝'); tell('她許了一個大願望！'); talked = T; }
function bigDone(name) { near1(20, true); gain('mood', 30); past.add('大願望', name); log(`大願望「${name}」實現了！這是最棒的一天！`); const go2 = () => { if (leaving) return; if (script || plan.length || games?.on || gift || panel.asking().offer) { setTimeout(go2, 1500); return; } [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => sound(f, 0.4, 0.1), i * 150)); reply(`大願望「${name}」實現了！我最喜歡你了！`, '開心'); runScript([{ move: '跳', times: 2 }, { move: '轉圈' }, { move: '比愛心' }], { then: () => setTimeout(() => present(keeps.big(name)), 900) }); }; try { const l = JSON.parse(localStorage.getItem('airoom-gift') || '[]'); localStorage.setItem('airoom-gift', JSON.stringify([...l, name])); } catch { /* 沒關係 */ } setTimeout(go2, 5000); }
// ---------- 下雨天、下雪天才有的事 ----------
let geared = false, brolly = null, naming = -999, glass = null, rollT = 0, wetNow = '', patOn = 0; const PUDDLE = V(0.72, 0.013, -1.12), SNOW = V(1.02, 0.013, -1.32), OUTDOOR = ['踩水', '堆雪人', '玻璃畫畫', ...parties.SEASONS];
const gear = (on) => { if (on === geared) return; geared = on; closet?.boots(on); still = false; }; // 雨鞋和傘
let snowy = null; function ground() { // 陽台地上：水坑、積雪、雪人
  if (ROOM !== '陽台') { if (skyNow !== '下雪') rainy.melt(); return; } things.sweep(); if (snowy) { things.unfix(snowy); snowy = null; mapFloor(); potBlock(); } const wet = sky.WET[skyNow];
  if (wet === 1) for (const [x, z, w, h, r] of [[PUDDLE.x, PUDDLE.z, 0.92, 0.5, 0], [-0.52, -0.68, 0.44, 0.22, 0.4], [1.5, -2.55, 0.5, 0.3, 1], [0.35, -3.1, 0.42, 0.2, 2]]) things.lay(rainy.puddle(), V(x, 0.013, z), w, h, r);
  if (wet === 2) for (const [x, z, w, h, r] of [[SNOW.x, SNOW.z, 1.1, 0.62, 0], [-1.95, -2.5, 0.5, 1.5, 0.1], [1.45, -3.7, 1.1, 0.62, 0.3], [0.1, -3.45, 1.3, 0.3, 0], [-0.35, -1.65, 0.5, 0.26, 1], [1.75, -0.6, 0.6, 0.4, 2], [-0.75, -0.5, 0.5, 0.24, 0.5]]) things.lay(rainy.patch(), V(x, 0.013, z), w, h, r);
  if (wet !== 2 && rainy.melt()) setTimeout(() => { if (!leaving && !script) say(rainy.man.last ? `${rainy.man.last}融化了……牠說下次下雪會再回來找我們！` : '雪人融化了……下次下雪，我們再堆一個！', '難過'); }, 2500); if (wet !== 2 && rainy.wet()) things.lay(rainy.puddle(), SNOW, 0.4, 0.22, 1);
  if (wet === 2 && rainy.man.n) { snowy = things.fix(rainy.snowman(), SNOW, [0, 0.4, 0.44, 0.46][rainy.man.n]); snowTint(); for (let k = 0; k < free.length; k++) if (Math.hypot(cx(k % NX) - SNOW.x, cz(Math.floor(k / NX)) - SNOW.z) < 0.16) free[k] = 0; } still = false;
}
const snowTint = () => { for (const [it, p] of [[snowy, SNOW], [pot, POT]]) if (it) { const w = NIGHT ? warm(p) : 0; it.mesh.material.uniforms.tint = { value: V(things.tint.x + 0.42 * w, things.tint.y + 0.26 * w, things.tint.z + 0.1 * w) }; } }, warm = (p) => (NIGHT ? nightK(lookNow) * Math.exp(-(((p.x - NIGHT.x) ** 2 + (p.z - NIGHT.z) ** 2) / 0.42)) : 0); // 小夜燈照到的地方比較亮
// ---------- 節日當天的活動、四季的遊戲 ----------
const feastNow = () => dressed || decor.due(), festive = (f) => dressed === f || decor.due() === f, partyOn = () => { const f = feastNow(); return f && parties.FEST[f] && bond.party !== `${new Date().getFullYear()}${f}` ? [f, parties.FEST[f]] : null; };
const outsideNow = () => { const s = seasonNow(), ok = { 春天: skyNow === '晴' && !U.dark.value, 夏天: skyNow === '晴' && U.dark.value > 0, 秋天: skyNow === '晴' && !U.dark.value, 冬天: skyNow === '下雪' }[s]; return ok && !power ? parties.SEASON[s] : ''; }, nowPlay = () => panel?.weather(skyNow, U.dark.value > 0, [...SET.play, parties.FEST[feastNow()], outsideNow()].filter(Boolean));
const propose = (text, yes, run) => { reply(text, '普通'); panel.ask('offer', { text, buttons: [[yes, () => { panel.ask('offer', null); run(); }], ['不用', () => panel.ask('offer', null)]] }); setTimeout(() => panel.ask('offer', null, text), 45000); };
function partyJob(job, self) { // 時間、天氣、地方不對就先問你要不要換
  if (leaving) return true; if (opts.moods && soul.sulking()) { reply(oneOf(soul.HUFF.order), '生氣'); return true; } const f = parties.feastOf(job), s = parties.seasonOf(job), again = () => setTimeout(() => partyJob(job), 900);
  if (f && !festive(f)) { propose(f === '生日' ? '還沒到你的生日耶！可是可以先練習，我去布置一下？' : `要等到${f}才可以${job}喔！……不然我現在就布置成${f}？`, '布置吧！', () => pickDecor(f)); return true; }
  if (s && seasonNow() !== s) { propose(`現在是${seasonNow()}耶，${s}才能${job}。要把窗外變成${s}嗎？`, `變成${s}`, () => { setSeason(s); again(); }); return true; }
  if (s === '冬天' && skyNow !== '下雪') { propose('外面沒有雪，丟不了雪球耶。要讓天空下雪嗎？', '下雪吧！', () => { setSky('下雪'); again(); }); return true; } if (s && s !== '冬天' && sky.WET[skyNow]) { propose(`現在在${skyNow === '下雪' ? '下雪' : '下雨'}，出去會濕掉。要讓天空放晴嗎？`, '放晴吧！', () => { setSky('晴'); again(); }); return true; }
  if (s === '夏天' && !U.dark.value) { propose('螢火蟲晚上才會出來耶。要變成晚上嗎？', '變成晚上！', () => { forced = 'evening'; $('time').textContent = '時間：晚上'; daylight(); again(); }); return true; }
  if (s && ROOM !== '陽台') { sessionStorage.setItem('airoom-tend', job); reply(`走！我們去陽台${job}！`); setTimeout(() => runScript([{ move: '去房間', place: '陽台' }], { text: '去陽台' }), 500); return true; }
  reply(job === '不給糖就搗蛋' ? '我去拿南瓜桶！你準備好糖果喔！' : oneOf([`${job}！好！`, `來${job}囉！`, '耶！我等這個好久了！'])); setTimeout(() => { if (!leaving) games.start(job); }, 700); return true;
}
function partyDone(job) { // 玩完一次：記下來，第一次會送你紀念品
  const f = parties.feastOf(job), s = parties.seasonOf(job), y = new Date().getFullYear(); near1(5); mature('好動', 2); note1(job); let k = null;
  if (f) { bond.party = `${y}${f}`; past.add('節日', f); hoped('節日'); if (!keeps.kept().some((q) => q.kind === '節日' && q.what === f && new Date(q.at).getFullYear() === y)) k = keeps.card(f); log(`我們一起過${f}，還${job === '不給糖就搗蛋' ? '玩了不給糖就搗蛋' : job}！`); } else { past.add('季節', job); hoped('季節'); if (!keeps.kept().some((q) => q.kind === '季節' && q.what === job && Date.now() - q.at < 60 * 864e5)) k = keeps.souvenir(job); log(`我們在陽台${job}，好好玩！`); }
  if (k) { keeps.add(k); panel.keeps(); setTimeout(() => { if (!leaving && !games.on) say(`我做了「${k.title}」送你，放在收藏裡了！`, '害羞'); }, 4200); }
}
// ---------- 房間專屬的活動 ----------
let frolic = null, garden = null; const hasPlay = (n) => mods.of('room').filter((q) => q.play?.includes(n)).map((q) => (q.own ? q.name : q.base)).filter((n1) => ROOMS.includes(n1));
const makeYard = () => { if (!SET.play.includes('照顧花園') && !garden) return null; if (!garden) { garden = roomplay.makeGarden(KEY, { things, spot: (x, z) => floorAt(clamp(x, -W / 2 + 0.15, W / 2 - 0.15), clamp(z, -D + 0.15, -0.3))?.point }); garden.draw(); } return garden; };
function roomJob(job, self) {
  const p = roomplay.PLAYS[job]; if (leaving || !p) return !!p; if (!self && opts.moods && soul.sulking()) { reply(oneOf(soul.HUFF.order), '生氣'); return true; }
  if (!SET.play.includes(job)) { const to = hasPlay(job)[0]; if (!to) return false; propose(`要去${to}才可以${job}喔！現在去嗎？`, `去${to}`, () => { sessionStorage.setItem('airoom-tend', job); goRoom(to); }); return true; }
  waiting = []; const was = near, o = { mode: 'roomplay', name: job, self, cam: { shift: 0.04, up: p.drift ? 0.3 : 0.06, dists: p.drift ? [2.4, 2] : [1.7, 1.5], els: [0.14, 0.24], yaws: [0.05, -0.15, 0.25, -0.35] } }; let ok = false, at = null;
  if (p.near === 'garden') { const g = makeYard(), l = []; for (const z of [-1.5, -1.85, -1.15, -2.3]) for (let x = -W / 2 + 0.6; x < W / 2 - 0.35; x += 0.32) l.push([x, z]); const old = g.list(), free1 = old.length < 8 ? l.filter(([x, z]) => !old.some((q) => Math.hypot(q.x - x, q.z - z) < 0.26)).sort((a, b) => (old.length ? Math.hypot(a[0] - old[0].x, a[1] - old[0].z) - Math.hypot(b[0] - old[0].x, b[1] - old[0].z) : Math.abs(a[0]) - Math.abs(b[0]))) : old.map((q) => [q.x, q.z]);
    for (const [x, z] of free1) { const h = floorAt(x - 0.2, z), f = floorAt(x, z + 0.04); if (!h || !f || f.point.y > 0.06 || h.point.y > 0.06 || !fits(h.point) || (old.length < 8 && !fits(f.point))) continue; if (goTo(h, o)) { ok = true; at = f.point.clone(); break; } } }
  else for (const [x, z] of [[0.2, -1.3], [0, -1], [-0.6, -1.1], [0.7, -1], [0, -0.7], [0.9, -1.5], [-0.9, -1.5]]) { const h = floorAt(x, z); if (h && h.point.y < 0.06 && fits(h.point) && (!p.drift || [-0.28, 0.28].every((d) => { const q = floorAt(x + d, z); return q && fits(q.point); })) && goTo(h, o)) { ok = true; break; } }
  if (!ok && p.near !== 'garden') ok = comeFront(o); if (!ok) { if (!self) reply('這裡太擠了，我沒有地方玩耶……', '難過'); return true; }
  frolic = { job, p, at, said: 0, home: null }; (self ? say : reply)(oneOf(p.go), '開心'); near = true; label(); if (self) backTo = was; return true;
}
function roomStep(before, a) { // 玩到第幾秒，該說什麼、該冒什麼泡泡
  if (!frolic) { become('play'); return true; } const { job, p } = frolic, t = a - 0.75, w = before - 0.75, d = shown.cam.position.clone().sub(her.p).setY(0).normalize(), side = V(d.z, 0, -d.x);
  if (p.drift) { frolic.home ||= her.p.clone(); her.p.x = frolic.home.x + (t > 1.5 && t < 16.6 ? 0.26 * Math.sin((t - 1.5) * 0.832) : 0); }
  for (; p.say && frolic.said < p.say.length && t > p.say[frolic.said][0]; frolic.said++) say(roomplay.text(p.say[frolic.said][1]), '開心');
  p.tick(t, w, { sound, bubble: tools.bubble, puffy: roomplay.smoke(), each: (q, q0, n) => Math.floor(q / n) !== Math.floor(q0 / n), garden: (k) => { const g = makeYard(); if (k === 'plant') { if (frolic.at) g.plant(frolic.at); } else if (g.grow()) setTimeout(() => say('開花了！你看！', '驚訝'), 900); still = false; }, puff: (img, up, [x, y, z], [vx, vy, vz], life, size, fall = 0) => { if (calm) return; const from = her.p.clone().addScaledVector(side, x).addScaledVector(d, z).add(V(0, y + pose.hop, 0)); things.fly(img, (q) => from.clone().addScaledVector(side, vx * q).addScaledVector(d, vz * q).add(V(0, Math.max(-from.y + 0.02, vy * q + fall * q * q), 0)), life, size, 0); } });
  if (t < p.len) return false; if (frolic.home) her.p.copy(frolic.home); frolic = null; gain('mood', p.mood); gain('energy', -p.tired); if (p.food) gain('food', p.food); near1(4); past.add('房間玩', job); hoped('房間玩'); note1(job); if (p.tired > 3) mature('好動', 1); log(roomplay.text(p.log)); say(oneOf(p.end), '開心'); finish('greet'); return true;
}
function wetJob(job, self) { if (roomplay.PLAYS[job]) return roomJob(job, self); if (parties.FESTS.includes(job) || parties.SEASONS.includes(job)) return partyJob(job, self); if (job === '看煙火') { fireworks(self); return true; } // 踩水、堆雪人、在玻璃上畫畫。天氣不對就老實說
  if (leaving) return true; if (!self && opts.moods && soul.sulking()) { reply(oneOf(soul.HUFF.order), '生氣'); return true; } const need = { 踩水: '下雨', 堆雪人: '下雪' }[job];
  if (need && skyNow !== need) { if (need === '下雨' && skyNow === '打雷') { reply('在打雷耶……我不敢出去。等雷公走了再去好不好？', '難過'); return true; } const text = need === '下雨' ? '現在沒有下雨，沒有水坑耶。要讓天空下雨嗎？' : '現在沒有下雪，堆不了雪人耶。要讓天空下雪嗎？'; reply(text, '普通'); panel.ask('offer', { text, buttons: [[need === '下雨' ? '下雨吧！' : '下雪吧！', () => { panel.ask('offer', null); setSky(need); wetJob(job); }], ['不用', () => panel.ask('offer', null)]] }); setTimeout(() => panel.ask('offer', null, text), 45000); return true; }
  if (job === '堆雪人' && rainy.man.n > 2 && ROOM === '陽台') { reply(rainy.man.name ? `${rainy.man.name}還在這裡呀！你看，牠在笑！` : '我們的雪人還在這裡呀！你看，它在笑！'); if (!rainy.man.name) askName(); return true; }
  if (need && ROOM !== '陽台') { sessionStorage.setItem('airoom-tend', job); reply(job === '踩水' ? '我去穿雨鞋！走！' : '走！去陽台堆雪人！'); setTimeout(() => runScript([{ move: '去房間', place: '陽台' }], { text: '去陽台' }), 500); return true; }
  waiting = []; const was = near, spot = (at, l) => l.map(([x, z]) => floorAt(at.x + x, at.z + z)).find((h) => h && fits(h.point)); let ok = false;
  if (job === '踩水') { gear(true); const h = spot(PUDDLE, [[0, 0], [0.1, 0.05], [-0.1, 0]]); ok = h && goTo(h, { mode: 'splash', name: '水坑', self, cam: { shift: 0.05, up: 0.06, dists: [2, 1.7], els: [0.16, 0.26], yaws: [0.1, -0.1, 0.3, -0.3] } }); if (ok) (self ? say : reply)(oneOf(['雨鞋穿好了！衝啊！', '水坑水坑！我來了！']), '開心'); }
  else if (job === '堆雪人') { const h = spot(SNOW, [[-0.27, 0.1], [-0.3, 0], [0.28, 0.1], [-0.2, 0.22]]); rollT = 0; ok = h && goTo(h, { mode: 'snowman', name: '雪人', look: SNOW, self, cam: { shift: 0.13, up: 0.05, dists: [1.8, 1.55], els: [0.14, 0.24], yaws: [0.05, -0.15, 0.25] } }); if (ok) (self ? say : reply)(oneOf(['先滾一顆大雪球！', '我要堆一個最圓的！']), '開心'); }
  else { ok = comeFront({ mode: 'doodle', name: '玻璃', self }); if (ok) (self ? say : reply)(skyNow === '下雪' ? '玻璃冰冰的！你看我的！' : '外面濕濕的，玻璃會起霧喔！你看！', '開心'); }
  if (!ok) { gear(false); if (!self) reply('我走不過去耶……', '難過'); return true; } near = true; label(); if (self) backTo = was; return true;
}
const NAMEIT = '你幫雪人取名字好不好？按一個，或打字告訴我！'; function askName() { naming = T; talk.record('her', NAMEIT); panel.chat(); say('你幫它取名字好不好？', '開心'); talked = T; panel.ask('offer', { text: NAMEIT, buttons: rainy.ideas().map((n) => [`叫${n}`, () => nameIt(n)]) }); setTimeout(() => panel.ask('offer', null, NAMEIT), 90000); }
function nameIt(n) { naming = -999; panel.ask('offer', null, NAMEIT); rainy.call(n); past.rename('雪人', n); gain('mood', 8); near1(2); log(`我們的雪人叫「${n}」，是你取的！`); reply(oneOf([`${n}！好好聽！${n}你好，我是大肥魚！`, `${n}……${n}！牠說牠很喜歡這個名字！`]), '開心'); }
let backTo = null; const finish = (mode) => { become(mode); if (backTo !== null) { const v = backTo; backTo = null; setTimeout(() => { near = v; label(); }, 4500); } };
function outdoors(before, a, dt) { // 做這些事的時候，每一刻要發生什麼。回傳 true：剛做完
  if (her.mode === 'roomplay') return roomStep(before, a);
  if (her.mode === 'splash') { const n = (v) => Math.floor((v - 0.75) / HOP); if (a > 1.6 && a < 13.9 && n(a) !== n(before)) { sound(240, 0.16, 0.2); setTimeout(() => sound(520, 0.07, 0.07), 60); for (let i = 0; i < 9; i++) { const an = Math.random() * 6.28, v = 0.25 + Math.random() * 0.3, up = 0.7 + Math.random() * 0.6, from = her.p.clone(); things.fly(rainy.drop(), (t) => from.clone().add(V(Math.cos(an) * v * t, Math.max(0, 0.02 + up * t - 2.6 * t * t), Math.sin(an) * v * t * 0.6)), 0.55, 0.028 + Math.random() * 0.02, 0); } if (near && !calm && n(a) % 4 === 3) rainy.splat(host); } if (a > 16.4) { gear(false); past.add('踩水'); hoped('踩水'); gain('mood', 14); gain('energy', -4); near1(4); mature('好動', 2); note1('踩水'); log('我穿雨鞋在陽台踩水坑！水噴得好高！'); say(oneOf(['好好玩！你有沒有被我噴到？', '哈哈哈！螢幕是不是濕掉了？', '尾巴濕掉了……可是好好玩！']), '開心'); finish('greet'); return true; } return false; }
  if (her.mode === 'snowman') { rollT += dt; if (rainy.man.n < 3 && rollT > 4.2) { rollT = 0; const n = rainy.roll(); sound([0, 180, 220, 660][n], 0.18, 0.16); for (let i = 0; i < 7; i++) { const an = Math.random() * 6.28, v = 0.12 + Math.random() * 0.15; things.fly(rainy.flake(), (t) => SNOW.clone().add(V(Math.cos(an) * v * t * 2, 0.16 + 0.5 * t - 0.7 * t * t, 0.1 + Math.sin(an) * v * t)), 0.9, 0.035, 3); } ground(); say(['', '好大一顆！再一顆小的當頭！', '還要眼睛、鼻子，還有圍巾！', '完成了！它有鯨魚耳朵，跟我一樣！'][n], '開心'); if (n > 2) her.since = 1; } else if (rainy.man.n > 2 && a > 6) { past.add('雪人'); gain('mood', 16); near1(5); mature('好動', 2); note1('堆雪人'); log('我們在陽台堆了一個雪人，有鯨魚耳朵！'); hoped('雪人'); finish('greet'); askName(); return true; } return false; }
  if (her.mode === 'doodle') { if (before < 0.75 && a >= 0.75) { const l = rainy.doodles(skyNow); glass.breathe(l[Math.floor(Math.random() * l.length)]); setTimeout(() => sound(300, 0.5, 0.05), 100); } if (glass.on && a > 2.6 && a < 6.6 && Math.floor(a * 5) !== Math.floor(before * 5)) sound(1100 + 200 * Math.sin(a * 7), 0.05, 0.03); if (a > 7.4 && before <= 7.4) say('換你！用滑鼠在霧霧的地方畫畫！', '開心'); if (a > 14) { note1('在玻璃上畫畫'); gain('mood', 8); finish('greet'); return true; } return false; }
  if (her.mode === 'smell') { if (a > 6.6) { finish('play'); return true; } return false; }
  if (skyNow !== '打雷' && a > 4) { say('雷聲不見了……呼。', '普通'); panel.ask('offer', null, THUNDER); finish(her.lie > 0.5 ? 'sleep' : 'play'); return true; } return false;
}
const THUNDER = '打雷了，她有點害怕。'; function huddle() { // 打雷：有床就躲進被子，沒有就跑來找你
  const n = ['床', '沙發'].find((q) => find(q)), h = n && (seats[n] ||= spotOn(find(n))), was = near; if (!((h && goTo(h, { mode: 'huddle', lie: true, name: '躲雷', self: true })) || comeFront({ mode: 'scare', name: '躲雷', self: true }))) return false; near = true; label(); backTo = was; tell('打雷了，她有點害怕。'); panel.ask('offer', { text: THUNDER, buttons: [['我在這裡，不要怕', () => comfort()]] }); setTimeout(() => panel.ask('offer', null, THUNDER), 60000); return true;
}
function comfort() { panel.ask('offer', null, THUNDER); if (!['huddle', 'scare'].includes(her.mode) && target.name !== '躲雷') return; if (T - patOn < 8) return; patOn = T; scared = T; past.add('雷'); near1(5); gain('mood', 14); mature('黏人', 2); note1('躲打雷'); log('打雷了，你有陪我。我就不怕了。'); reply(oneOf(['……有你在，我就不怕了。', '真的嗎？你不可以走掉喔。', '那你數一二三，我就出來。']), '害羞'); setTimeout(() => { if (target.name === '躲雷' && !script) { comeFront({ mode: 'greet' }); setTimeout(() => say('雷公再見！我有人陪了！', '開心'), 2600); } }, 3800); }
// ---------- 花瓶：你們種的花擺在房間裡 ----------
const TABLES = { 客廳: ['茶几'], 廚房: ['餐桌', '流理台'], 臥室: ['鋼琴', '床頭櫃'], 陽台: ['小圓桌'] }; let bunch = null, vaseAt;
function vaseSpot() { // 桌上空的地方：不擋到她坐的位置和碗
  if (vaseAt !== undefined) return vaseAt; vaseAt = null; for (const n of [...TABLES[BASE], ...placed.map((q) => q.o.name)]) { const o = find(n); if (!o) continue; const b = bounds(o); let best = null; for (let i = 1; i < 12; i++) for (let j = 1; j < 9; j++) { const x = b.min.x + ((b.max.x - b.min.x) * i) / 12, z = b.min.z + ((b.max.z - b.min.z) * j) / 9, h = cast(V(x, b.max.y + 0.5, z), DOWN)[0]; if (!h || normalOf(h).y < 0.9 || h.point.y < 0.2 || h.point.y > 1.25 || !partOf(h.object, n)) continue; if ([0.03, 0.1, 0.18].some((y) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => cast(h.point.clone().add(V(0, y, 0)), V(Math.cos(k * 0.785), 0, Math.sin(k * 0.785)), 0.085).length))) continue; if ([[0.06, 0], [-0.06, 0], [0, 0.06], [0, -0.06]].some(([p, q]) => { const e = cast(h.point.clone().add(V(p, 0.05, q)), DOWN, 0.08)[0]; return !e || Math.abs(e.point.y - h.point.y) > 0.02; })) continue; const seat = h.point.distanceTo(TABLE); if (seat < 0.24) continue; const eye = wide().position, d = eye.clone().sub(h.point), bad = Math.abs(seat - 0.4) + ([0.05, 0.14, 0.24].filter((y) => cast(h.point.clone().add(V(0, y, 0)), d, 6).length).length) * 0.5 - (n === '鋼琴' ? Math.abs(h.point.x - (b.min.x + b.max.x) / 2) * 3 : 0); /* 琴上放旁邊，才不會擋到她彈琴 */ if (!best || bad < best.bad) best = { bad, p: h.point.clone(), n }; } if (best) { vaseAt = best; break; } } return vaseAt;
}
function vaseDraw() { if (bunch) { things.unfix(bunch); bunch = null; } const l = keeps.inVase(ROOM), at = l.length && vaseSpot(); if (at) bunch = things.fix(flower.vase(l.map((k) => k.what)), at.p, 0.33); still = false; }
function arrange(k, room) { // 把收藏裡的花插進花瓶，或收回來
  const was = k.room; keeps.place(k, room); vaseDraw(); if (!room || room === was) return; past.add('擺', k.what); hoped('擺'); log(`你把${k.what}插在${room}的花瓶裡。`); gain('mood', 5); setTimeout(() => say(room === ROOM ? oneOf([`${k.what}放在這裡最漂亮了！`, '家裡變香香的！']) : `${k.what}放在${room}，我們等一下去看！`, '開心'), 1200);
}
function smell() { const at = vaseAt, l = keeps.inVase(ROOM), k = l[Math.floor(Math.random() * l.length)]; if (!at || !k) return; const was = near, spots = []; for (let i = 0; i < 16; i++) for (const r of [0.2, 0.25, 0.3]) { const e = cast(at.p.clone().add(V(Math.cos(i * 0.3927) * r, 0.12, Math.sin(i * 0.3927) * r)), DOWN, 0.2)[0]; if (e && Math.abs(e.point.y - at.p.y) < 0.02 && fits(e.point)) spots.push([Math.abs(Math.sin(i * 0.3927)) + r, e.point.clone()]); } /* 能站上桌子就站在花旁邊，不然就站在桌子前面 */ const list = [...spots.sort((p, q) => p[0] - q[0]).map((q) => q[1]), ...nearFloor(at.n).sort((p, q) => p.distanceTo(at.p) - q.distanceTo(at.p))], cam = { shift: 0.06, up: 0.05, dists: [1.5, 1.25], els: [0.16, 0.28], yaws: [0.1, -0.1, 0.4, -0.4, 0.8, -0.8] }; if (!list.some((p) => travel({ p: p.clone(), mode: 'smell', look: at.p, self: true, name: '花瓶', cam: p.y > 0.1 ? cam : { ...cam, up: 0.2, dists: [2.2, 1.9] } }))) return; say(oneOf([`這是我們種的${k.what}！`, `${k.what}今天也好漂亮！`, '聞起來像你對我好的味道！']), '開心'); log(`我聞了聞花瓶裡的${k.what}。`); gain('mood', 4); backTo = was; near = true; label(); }
// ---------- 想起以前一起做過的事 ----------
function remember() { const r = past.recall(); if (!r) return; talk.record('her', r.text); panel.chat(); say(r.text, '開心'); talked = T; const ask = (yes, run) => { panel.ask('offer', { text: r.text, buttons: [[yes, () => { panel.ask('offer', null); run(); }], ['下次吧', () => { panel.ask('offer', null); say('好，下次喔！打勾勾！', '開心'); }]] }); setTimeout(() => panel.ask('offer', null, r.text), 45000); }; if (r.kind === '玩' && games0.NAMES.includes(r.thing)) ask('好，再玩一次！', () => games.start(r.thing)); else if (r.kind === '菜' && dishes[r.thing]) ask('好啊，做給我吃', () => makeDish(r.thing)); else if (r.kind === '教' && skill.find(r.thing)) ask('我要看！', () => runScript([{ move: r.thing }], { text: r.thing })); else { gain('mood', 5); react('head', 2); } }
// ---------- 你們一起種的花 ----------
const POT = V(-1.42, 0.013, -1.3), POTTALL = 0.48; let pot = null, tending = '';
function potDraw() { panel?.flower(); if (ROOM !== '陽台') return; if (pot) things.unfix(pot); pot = things.fix(flower.potted(), POT, POTTALL); snowTint(); still = false; }
function potBlock() { if (ROOM === '陽台') for (const [q, r] of [[POT, 0.13], [NIGHT, 0.13]]) for (let k = 0; k < free.length; k++) if (Math.hypot(cx(k % NX) - q.x, cz(Math.floor(k / NX)) - q.z) < r) free[k] = 0; } potBlock(); // 走路會繞過花盆和小夜燈
const onPot = (e) => { const r = renderer.domElement.getBoundingClientRect(), v = POT.clone().add(V(0, POTTALL / 2, 0)).applyMatrix4(shown.vp), w = POT.clone().add(V(0, POTTALL, 0)).applyMatrix4(shown.vp); return Math.hypot((e.clientX - r.left) / r.width - (v.x + 1) / 2, ((e.clientY - r.top) / r.height - (1 - v.y) / 2) * 0.72) < Math.max(0.02, Math.abs(w.y - v.y) * 0.36); };
function tend() { // 種下去、澆水、摘下來，看現在輪到哪一步
  if (leaving) return true; if (opts.moods && soul.sulking()) { reply(oneOf(soul.HUFF.order), '生氣'); return true; } const job = flower.todo(); if (!job) { reply(oneOf(['今天澆過水了，喝太多會肚子痛！明天再來！', '它今天喝飽了。我們明天再來看它！'])); hoped('花'); return true; }
  if (ROOM !== '陽台') { sessionStorage.setItem('airoom-tend', '1'); reply(job === '種下去' ? '好！我們去陽台種花！' : '走！去陽台看我們的花！'); setTimeout(() => runScript([{ move: '去房間', place: '陽台' }], { text: '去陽台看花' }), 500); return true; }
  const o = { mode: job === '請她摘下來' ? 'act' : 'water', look: POT, name: '花盆', cam: { shift: -0.13, up: 0.05, dists: [1.62, 1.4], els: [0.14, 0.26], yaws: [0.1, -0.1, 0.3, -0.3] } }, h = [[0.23, 0.06], [0.25, 0], [0.25, 0.14], [-0.25, 0.06], [0.05, 0.28]].map(([x, z]) => floorAt(POT.x + x, POT.z + z)).find((q) => q && fits(q.point)); if (!h || !goTo(h, o)) { reply('我走不到花盆那邊……', '難過'); return true; } tending = job; say(job === '種下去' ? '先挖一個洞洞……種子放進去！' : job === '澆水' ? '喝水囉～咕嚕咕嚕！' : '開好漂亮喔！我輕輕的摘……', '開心'); return true;
}
function tended(job) {
  if (job === '種下去') { flower.plant(); past.add('種'); log('我們在陽台種了一顆種子。會開什麼花呢？'); say('種好了！我們每天都來看它，好不好？', '開心'); near1(3); } else if (job === '澆水') { flower.water(); note1('澆花'); mature('愛花', 3); const n = flower.state.n; say(['', '發芽了！你看你看！綠綠的！', '它長高了！比昨天高！', '有花苞！明天就會開了！', `開花了！是${flower.state.kind}！`][n], n > 3 ? '驚訝' : '開心'); if (n > 3) past.add('開', flower.state.kind); log(n > 3 ? `我們種的花開了！是${flower.state.kind}！` : `我幫我們的花澆水了，已經第 ${n} 次。`); near1(n > 3 ? 5 : 2); gain('mood', n > 3 ? 14 : 5); } else { const k = flower.picked(); near1(4); present(keeps.flower(k, flower.KINDS[k])); } potDraw(); hoped('花');
}
// ---------- 做菜 ----------
const MENU = '要我做什麼？', makeDish = (n) => { panel.ask('offer', null); reply(n ? oneOf([`好！我去做${n}！`, `${n}！交給我！`, `${n}嗎？你等我喔！`]) : '那我想一想……好，我決定了！'); setTimeout(() => runScript([{ move: '做菜', ...(n ? { dish: n } : {}) }], { text: `做${n || '菜'}` }), 600); };
function offerDish(n) { const text = `要她做${n}嗎？`; panel.ask('offer', { text, buttons: [['好，去做', () => makeDish(n)], ['不用', () => panel.ask('offer', null)]] }); setTimeout(() => panel.ask('offer', null, text), 60000); }
function askDish(line) { if (leaving) return; if (opts.moods && soul.sulking()) { reply(oneOf(soul.HUFF.order), '生氣'); return; } if (line) reply(line); else say(MENU, '開心'); panel.ask('offer', { text: MENU, buttons: [...menu().filter((n) => dishes[n]).map((n) => [n, () => makeDish(n)]), ['你決定', () => makeDish('')]] }); setTimeout(() => panel.ask('offer', null, MENU), 60000); }
function cooking(before, dt) { // 做菜的時候：說話、冒煙、聲音；時間到就端出來
  const r = recipe(dishNow), t = her.since - 0.75, was = before - 0.75, at = (k) => was < k && t >= k; for (const [k, text] of r.say) if (at(k)) say(text, '開心');
  if (r.way === '煎' && (at(1.2) || at(1.9))) sound(820, 0.05, 0.16); if (r.way === '烤' && at(11.8)) { sound(1320, 0.5, 0.16); setTimeout(() => sound(1760, 0.6, 0.12), 130); } if (r.way === '煮' && t > 0 && Math.floor(t * 2.4) !== Math.floor(was * 2.4)) sound(200 + Math.random() * 90, 0.06, 0.05); if (r.way === '炒' && t % 8 < 5.2 && t % 1.3 < was % 1.3) sound(240, 0.07, 0.1);
  if (r.way !== '烤' && t > (r.way === '煎' ? 3.6 : 0.6) && (puffed += dt) > 0.42) { puffed = 0; const d = shown.cam.position.clone().sub(her.p).setY(0).normalize(), side = V(d.z, 0, -d.x), from = her.p.clone().addScaledVector(d, 0.03).addScaledVector(side, -0.02 + (Math.random() - 0.5) * 0.09).add(V(0, r.way === '煮' ? 0.13 : 0.14, 0)), w = Math.random() * 6; things.fly(tools.steam, (q) => from.clone().addScaledVector(side, 0.014 * Math.sin(q * 2.4 + w)).add(V(0, 0.13 * q, 0)), 1.7, (q) => 0.05 + 0.05 * q, 0); }
  if (t < TIME - 0.75) return; const n = dishNow, love = n === heart.love; cooked(n); note1(`做${n}`); log(`我做了${n}！${love ? '這是我最愛的！' : r.note}`); her.item = { give: dishes[n], stage: 0, shown: true, fresh: true }; gain('mood', 5);
  if (script?.steps.length) { her.mode = 'act'; her.since = 1; script.hold = 1.2; say(`${n}做好了！`, '開心'); return; } script = null; serve(n);
}
function serve(n) { // 端給你，等你決定要一起吃還是收藏
  const r = recipe(n), love = n === heart.love; if (!comeFront({ mode: 'show', keep: true, self: target.self })) return false; if (her.item) her.item.fresh = false; near = near || !target.self; tell(`她做了${n}！`);
  setTimeout(() => say(love ? `${n}！這是我最愛的！` : `${n}做好了！給你！`, '開心'), 700); panel.ask('offer', { text: `她做了${n}！`, buttons: [['一起吃', () => { panel.ask('offer', null); past.add('菜', n); hoped(`菜:${n}`); gain('mood', 10); near1(3); if (her.item) become('munch'); say(oneOf(['我們一人一半！我的比較大塊！', '開動！', '啊——嘴巴張開！', '你一口，我兩口！']), '開心'); }], ['收藏起來', () => { panel.ask('offer', null); hoped(`菜:${n}`); keeps.add(keeps.dish(n, r.note)); panel.keeps(); her.item = null; near1(3); become('greet'); say('你捨不得吃喔？那我下次再做！', '害羞'); }]] }); return true;
}
// ---------- 陪你做事、關心你 ----------
function together(min) { min = care.begin(min); panel.ask('offer', null); const spot = ['書櫃', '書桌', '床', '躺椅'].find((n) => find(n) && DO[n]); const o = { mode: 'read', own: book, self: true, name: spot || '' }, h = spot && (seats[spot] ||= spotOn(find(spot))); if (!h || !goTo(h, o)) comeFront(o); near = true; label(); reply(`好！我們一起專心 ${min} 分鐘。我看書，你做你的事。開始！`); log(`你說要專心 ${min} 分鐘，我在旁邊陪你。`); clockwork(); }
const clockText = () => { const t = Math.ceil(care.left() / 1000); return `一起專心中　還有 ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
function clockwork() { // 每秒看一次
  if (care.focus.end && !care.working()) { const n = care.finish(); panel.ask('focus', null); gain('mood', 12); near1(6); if (n >= 15) hoped('專心'); if (n >= 10) past.add('專心', n); mature('好學', 3); log(`我們一起專心了 ${n} 分鐘！今天總共 ${care.focus.total} 分鐘。`); opening = `時間到！你好棒！${care.focus.total > n ? `今天已經 ${care.focus.total} 分鐘了耶！` : ''}休息一下，去喝水！`; if (her.lie > 0.5) say(opening, '開心'); callYou(); panel.ask('offer', { text: '專心時間到了', buttons: [['再來一次', () => together(n)], ['先休息', () => { care.rested(); panel.ask('offer', null); say('好！我們一起休息！', '開心'); }]] }); const gone = n >= 15 && madeUp('星星'); if (gone) { keeps.add(gone); gone.title = '專心星星'; gone.text = `一起專心 ${n} 分鐘拿到的。`; panel.keeps(); } return; }
  if (care.working()) panel.ask('focus', { text: clockText(), buttons: [['先到這裡', () => { care.cancel(); panel.ask('focus', null); say('好，辛苦了！下次再一起！', '開心'); if (her.mode === 'read') her.since = 80; }]] });
}
function mind() { // 每半分鐘：坐太久、太晚還沒睡
  if (!opts.care || guide?.on) return; const text = care.check(idleNow, Date.now(), care.working() || Date.now() < heart.quiet || !!games?.on || !!script || leaving || soul.sulking()); if (!text) return;
  if (['sleep', 'munch'].includes(her.mode)) { say(text, '難過'); tell(text); } else { opening = text; callYou(); } panel.ask('offer', { text, buttons: [['好，我去休息', () => { care.rested(); panel.ask('offer', null); gain('mood', 8); near1(3); say('好乖！我在這裡等你！', '開心'); if (her.mode === 'knock') become('greet'); }], ['再十分鐘', () => { care.later(10); panel.ask('offer', null); say('那說好囉，十分鐘！', '普通'); if (her.mode === 'knock') become('play'); }]] });
}
// 玩遊戲、畫圖送你、一起專心：這些話先聽。回傳 true 表示處理好了
function playful(text) {
  if (games.on && games.answer(text)) return true; { const job = parties.wanted(text); if (job) return partyJob(job); }
  if (rainy.man.n > 2) { if (/雪人[^，。]{0,6}(叫什麼|名字是什麼|叫啥|什麼名字)/.test(text)) { if (rainy.man.name) reply(`牠叫${rainy.man.name}呀！是你取的，你忘記了喔？`); else askName(); return true; } const wait1 = T - naming < 120, n = rainy.named(text, wait1 && !order.isOrder(text)); if (n) { nameIt(n); return true; } }
  { const job = roomplay.wanted(text); if (job && (SET.play.includes(job) || (!(job === '照顧花園' && /花盆|那盆|澆(花|水)/.test(text)) && hasPlay(job).length)) && roomJob(job)) return true; }
  if (/煙火/.test(text) && !/不要|不用|別|不想|昨天|上次|記得|喜歡|會不會|有沒有/.test(text)) { fireworks(); return true; } { const sea = sky.wantSeason(text); if (sea) { setSeason(sea); reply({ 春天: '好！你看，花瓣飛進來了……啊，差一點！', 夏天: '夏天來了！晚上還有螢火蟲喔！', 秋天: '葉子都變橘色了！好漂亮！', 冬天: '山上變白白的了！好像糖粉！' }[sea]); return true; } }
  if (['huddle', 'scare'].includes(her.mode) && /不(要|用|可以)?(害)?怕|別怕|沒事|我在|陪你|陪妳|抱抱|摸摸|秀秀|乖/.test(text)) { comfort(); return true; } if (!/不要|不用|別|不想|昨天|上次|記得/.test(text)) { const job = /踩(水|水坑)|玩水|跳水坑|穿雨鞋/.test(text) ? '踩水' : /(堆|做|蓋)(一?個|一?隻)?[^，。]{0,3}雪人|玩雪/.test(text) ? '堆雪人' : /(在|對著|往)?(玻璃|螢幕|窗戶)[^，。]{0,3}(畫|哈)|哈(一口)?氣|畫玻璃/.test(text) ? '玻璃畫畫' : ''; if (job) return wetJob(job); } if (/種(一?盆|一?朵|一?點|個)?花|(我們|你們)的花|那盆花|(澆|摘|看看?)花盆|把花摘/.test(text) && !/不要|不用|別|嗎/.test(text)) { tend(); return true; } const skyNew = sky.wanted(text); if (skyNew) { setSky(skyNew); reply({ 晴: '好！出太陽囉！', 下雨: '好！你看窗戶，下雨了！', 打雷: '真的要嗎……你要陪我喔！', 下雪: '哇！下雪了！' }[skyNew]); return true; } if (hope.asked(text) && !soul.sulking()) { reply(hope.line() || '我想要你陪我！'); return true; } const eat = craving(text); if (eat && !(opts.moods && soul.sulking()) && !care.working()) { if (eat === '?') askDish(/餓/.test(text) ? '你餓了嗎？我做給你吃！要吃什麼？' : `我會做${menu().length}種喔！要吃哪一個？`); else makeDish(eat); return true; } const min = care.asked(text), g = wants(text), gifty = /(畫|寫)[^，。]{0,5}(圖|畫|信|東西)[^，。]{0,2}(給我|送我)|送我(一個|個)?(禮物|東西|小禮物)/.test(text) && !/不要|不用/.test(text);
  if ((min || g || gifty) && opts.moods && soul.sulking()) return false; if (min) { together(min); return true; } if (care.working()) { if (/(不(念|唸|讀|做|寫)了|結束專心|停止專心|先到這|不專心了|休息了)/.test(text)) { care.cancel(); panel.ask('focus', null); reply('好，辛苦了！下次再一起！'); return true; } if (/(還有|還要|剩)(多久|幾分)/.test(text)) { reply(`還有 ${Math.ceil(care.left() / 6e4)} 分鐘，加油！`); return true; } }
  if (g) { reply(oneOf([`${g}！好！我不會輸的！`, `要玩${g}嗎？來！`])); setTimeout(() => games.start(g), 600); return true; } if (gifty) { const letter = /信/.test(text); reply(letter ? '好！你等我，不可以偷看我寫什麼！' : '好！我畫給你，等我一下下！'); setTimeout(() => craft(letter ? '信' : '畫'), 600); return true; } return false;
}
// ---------- 脾氣、意見、個性 ----------
let refused = null, shook = 0;
function mature(k, v) { const now = soul.grow(k, v); if (!now) return; panel?.nature(); log(`${soul.TRAITS[k][2]}（現在${now}）`); setTimeout(() => { if (!soul.sulking() && !thinking) say(soul.TRAITS[k][2], '開心'); }, 4500); }
function balk(names, force) { // 她不想做：先說理由，你再拜託她就會做
  if (!opts.moods) return false; if (soul.sulking()) { reply(oneOf(soul.HUFF.order), '生氣'); return true; } const o = soul.opinion(names, needs, T, bedtime()); if (!o) return false; panel.nature(); if (!o.no) { if (o.but) setTimeout(() => say(o.but, '普通'), 100); return false; }
  refused = { at: T, force, offer: o.offer }; reply(o.no, '難過'); if (o.then && her.mode !== 'sleep') setTimeout(() => { if (refused && !script) obey(o.then); }, 4000); return true;
}
// 坐到看得見的角落生悶氣
function goSulk() { near = true; script = null; opening = ''; const corner = [[1.5, -1.15], [1.35, -0.8], [-1.05, -0.75], [0.9, -0.6]].map(([x, z]) => floorAt(x, z)).filter((h) => h && h.point.y < 0.06 && fits(h.point)); if (!corner.some((h) => travel({ p: h.point.clone(), mode: 'sulk', self: true, name: '' }))) { putDown(); her.mode = 'sulk'; her.since = 0.7; target = { p: her.p.clone(), mode: 'sulk', name: '' }; } near = true; label(); }
function upset(level, text) { const v = soul.hurt(level > 1 ? 55 : 16, text); gain('mood', level > 1 ? -18 : -6); if (soul.sulking()) { log(`你說「${text.slice(0, 16)}」，我不想理你了。`); if (her.mode !== 'sulk') setTimeout(goSulk, 1500); } bars(); return v; }
function cheer(kind) { // 哄她。回傳她怎麼反應
  const v = soul.soothe(kind); bars(); if (v > 0) { if (v >= 25 || her.mode === 'sulk') return soul.HUFF.stage(v, kind) || '……哼。'; return ''; }
  past.add('和好'); refused = null; gain('mood', 18); near1(3); log('你哄我，我就不生氣了。下次不可以這樣喔。'); setTimeout(() => { if (her.mode === 'sulk' && !script) comeFront({ mode: 'greet' }); }, 1200); return oneOf(['好啦……原諒你了。下次不可以這樣喔！', '……我也有一點不對啦。我們和好！', '打勾勾，不可以再罵我了喔！']);
}
async function feelings(text) { // 回傳 true：這句話她已經有反應了
  const bad = opts.moods ? soul.scold(text) : 0, nice = soul.comfort(text);
  if (opts.moods && heart.mad > 0 && nice) { const r = cheer(nice); if (r) { reply(r, heart.mad > 0 ? '難過' : '害羞'); return true; } }
  if (heart.mad > 0 && !bad && /難過|好累|很累|好煩|想哭|考砸|考差|失戀|分手|被罵|壓力|不舒服|生病|受傷|好痛|失眠|孤單|寂寞/.test(text)) { heart.mad = 0; soul.put(); bars(); if (her.mode === 'sulk') { setTimeout(() => { if (her.mode === 'sulk' && !script) comeFront({ mode: 'greet' }); }, 1500); } } // 你難過的時候，她會先放下脾氣
  if (bad) { const v = upset(bad, text); reply(v > 70 && bad ? oneOf(soul.HUFF.worse) : bad > 1 ? oneOf(['……你怎麼這樣說我。', '嗚……我不要理你了！', '哼！我生氣了！']) : v >= 25 ? '你一直唸我……哼。' : oneOf(['我哪有……', '人家又不是故意的……', '好嘛……對不起。']), bad > 1 ? '生氣' : '難過'); return true; }
  if (opts.moods && soul.sulking() && (order.isOrder(text) || talk.orderIn(text) || order.listen(text, known()).sure && !order.chatty(text))) { reply(oneOf(soul.HUFF.order), '生氣'); return true; }
  if (/^(拜託)?(先)?(不要|別|不准)(再|一直)?(敲|吵我|來煩我|來吵|叫我)/.test(text)) { heart.quiet = Date.now() + 3 * 36e5; soul.put(); reply('好……那我小聲一點，自己玩。你忙完要叫我喔。', '普通'); return true; }
  if (refused && T - refused.at < 90) { const r = refused; if (r.offer && /^(好|可以|嗯|ok|行|去吧|那就)/i.test(text)) { refused = null; reply('耶！你最好了！'); setTimeout(() => obey(r.offer), 700); return true; } if (soul.pushy(text)) { refused = null; r.force(); mature('黏人', 0.5); return true; } }
  const word = soul.promised(text, Date.now()); if (word) { reply(`真的嗎？說好要${word}喔！打勾勾！`); log(`你答應要${word}。我會記得的！`); gain('mood', 5); return true; }
  if (heart.promise && heart.promise.asked && /^(來了|我來了|好|現在|給你|走吧)/.test(text)) { const w = soul.kept(); reply(`耶！你真的來${w}了！我就知道！`); gain('mood', 12); near1(4); return true; }
  if (soul.sweet(text)) { gain('mood', 4); mature('黏人', 1.5); } return false;
}
function gifted(g) { // 收到東西
  mature({ 吃: '貪吃', 玩: '好動', 抱: '黏人', 讀: '愛書' }[g.type], 1.5); const fav = g.name === heart.love; if (heart.promise && (heart.promise.what.includes(g.name) || heart.promise.what.includes(g.name.slice(-2)) || (g.type === '吃' && /吃|點心/.test(heart.promise.what)) || /東西|禮物/.test(heart.promise.what))) { soul.kept(); gain('mood', 14); near1(5); setTimeout(() => say('你說到做到耶！我就知道你不會忘記！', '開心'), 1800); log('你答應我的事，真的做到了。'); return; }
  if (opts.moods && heart.mad > 0) { const r = cheer(fav ? 'fav' : 'gift'); if (fav) { heart.knowLove = true; soul.put(); } if (r) setTimeout(() => reply(r, heart.mad > 0 ? '難過' : '害羞'), 900); panel.nature(); return; }
  if (fav) { gain('mood', 12); if (!heart.knowLove) { heart.knowLove = true; soul.put(); panel.nature(); log(`我最喜歡吃的是${g.name}！被你發現了。`); } setTimeout(() => say(`是${g.name}！這是我全世界最喜歡的！`, '開心'), 900); }
}
function moody(dt) { // 每一刻：生氣的時候不玩也不吵你
  if (!care.working() && heart.promise && Date.now() > heart.promise.due && !busy() && her.mode !== 'sleep') { if (!heart.promise.asked) { heart.promise.asked = true; heart.promise.due = Date.now() + 40 * 6e4; soul.put(); opening = `你說要${heart.promise.what}的……我等你好久了耶。`; callYou(); return true; } const w = soul.kept(); gain('mood', -10); log(`你說要${w}，可是你忘記了。沒關係……下次要記得喔。`); }
  if (!heart.mad) return false; const v = soul.calm(dt); if (!opts.moods || her.mode === 'sleep') { heart.mad = 0; soul.put(); return false; }
  if (her.mode === 'sulk') { if (v < 8) { heart.mad = 0; soul.put(); say('……算了，不生氣了。陪我玩！', '普通'); become('play'); } else if (Math.floor(her.since / 26) !== shook) { shook = Math.floor(her.since / 26); if (shook) say(oneOf(soul.HUFF.talk), '生氣'); } return true; }
  if (v >= 25 && !['munch', 'full'].includes(her.mode) && !thinking && T - talked > 2) { goSulk(); return true; } return false;
}
// 聽懂你說的話。回傳 true 表示這句話已經處理好，不用再聊天
const reply = (t, feel = '開心') => { t = named(t); talk.record('her', t); panel.chat(); talked = T; say(t, feel); tell(t); }, oneOf = (a) => a[Math.floor(Math.random() * a.length)];
const online = async () => { try { return !!window.desk && (await window.desk.ai()).mode !== 'off'; } catch { return false; } };
async function mull(work) { // 想事情的時候歪著頭，才不會像當機
  thinking = true; const slow = setTimeout(() => panel.note('正在叫醒 AI，隔一陣子沒聊會等半分鐘左右……'), 5000); panel.wait(true); if (!plan.length && !script) react('think', 60); let why = '';
  try { return await work(); } catch (e) { why = e.message; return null; } finally { clearTimeout(slow); thinking = false; if (her.touch?.kind === 'think') her.touch = null; panel.wait(false, why); }
}
async function prepare(p) { // 沒學過的動作先讓 AI 編出來
  p.steps = p.steps.filter((s, i) => { const q = p.steps[i - 1]; if (s.move !== '新動作' || q?.thing !== s.thing) return true; p.steps[i] = q; q.times = (q.times || 1) + 1; return false; }); // 同一個動作只想一次，重複的算次數
  const made = []; for (const s of p.steps) if (s.move === '新動作') { const frames = await order.invent(s.thing); if (!frames.length) { p.stuck = s.thing; continue; } made.push({ name: s.thing, frames }); s.move = s.thing; s.frames = frames; } p.steps = p.steps.filter((s) => s.move !== '新動作'); p.made = made; return p;
}
function start1(p, text, line) { // 開始做，並且跟你說她聽成什麼
  if (!p.force && balk(p.steps.map((q) => q.move), () => start1({ ...p, force: true }, text, oneOf(['好啦好啦……就這一次喔！', '厚～好啦！', '真拿你沒辦法……'])))) return true;
  const lack = missing(p.steps); if (lack && dishes[lack]) { reply(`沒有${lack}耶……要我去做嗎？`); offerDish(lack); return true; } if (lack) { reply(`我沒有${lack}耶……你先給我一個嘛！`, '難過'); return true; } guess = null; if (plan[0]?.kind !== 'jump' && !script) her.touch = null; const made = p.made?.[0];
  reply(line || (made ? `「${made.name}」喔……我試試看！` : p.steps.length > 2 ? `我知道了！${order.describe(p.steps)}！` : oneOf(['看我的！', '好，看好喔！', '交給我！', '沒問題！'])));
  setTimeout(() => runScript(p.steps, { text, sure: p.sure, then: made ? () => { guess = { ...made, at: T }; reply(`「${made.name}」是這樣嗎？對的話跟我說「對」，我就記起來！`, '害羞'); } : null }), 700); return true;
}
async function understand(text) {
  const names = known(), just = lastJob && T - lastJob.at < 180, no = order.wrong(text);
  if (/^(我(來)?教你|教你(一個)?(新)?動作)/.test(text) && !/說|喊/.test(text)) { reply('好！拖著我的手擺姿勢，擺好就按「記下這個姿勢」。'); panel.openCoach(); coach.start(); return true; }
  if (guess && T - guess.at < 180) { if (order.praise(text) || /^(是|嗯|好|可以)[的啊喔]?$/.test(text)) { const n = skill.learn(guess.name, { frames: guess.frames }); guess = null; if (n) { panel.tricks(); log(`我自己想出「${n}」怎麼做，你說對！`); gain('mood', 10); near1(3); reply(`耶！「${n}」我記住了！`); } else reply('耶！'); return true; } if (no && !no.text) { const n = guess.name; guess = null; reply(`那「${n}」要怎麼做？拖著我的手教我嘛！`, '難過'); panel.openCoach(n); coach.start(n); return true; } }
  if (just && order.praise(text)) { gain('mood', 8); near1(2); for (const s of lastJob.steps) { const q = skill.find(s.move); if (q) skill.practise(q); } panel.tricks(); mature('黏人', 1); mature('好學', 0.5); reply(oneOf(['嘿嘿，我厲害吧！', '再誇我一次！', '那當然，我有練過！']), '害羞'); return true; }
  if (just && no) {
    if (!no.text) { reply('咦，不對嗎？那你說「不對，是……」，或是拖著我的手教我。', '難過'); return true; } let p = order.listen(no.text, names); const before = lastJob; if (p.sure && /^先/.test(no.text)) p.steps = [...p.steps, ...before.steps.filter((q) => !p.steps.some((v) => v.move === q.move && v.place === q.place))]; // 「要先……」：其他的照舊
    if ((!p.sure || (!/^先/.test(no.text) && p.steps.length === 1 && before.steps.length > 1)) && (await online())) p = (await mull(async () => prepare(await order.plan(no.text, names, before)))) || p; if (!p.steps?.length) { reply('我還是聽不懂……你拖著我的手教我好不好？', '難過'); return true; }
    if (!p.made?.length && !before.sure) skill.correct(before.text, p.steps); /* 原本就聽得懂的話不改，免得以後翻跟斗都變成別的 */ start1(p, before.text, before.sure ? `喔～是${order.describe(p.steps)}啦！再一次！` : `喔～原來是${order.describe(p.steps)}！我記住了，再一次！`); return true;
  }
  const s = order.secret(text); if (s) {
    let p = order.listen(s.text, names); if (!p.sure && (await online())) p = (await mull(async () => prepare(await order.plan(s.text, names)))) || p; for (const m of p.made || []) { skill.learn(m.name, { frames: m.frames }); }
    const steps = (p.steps || []).map(({ frames, ...q }) => q); if (!steps.length) { reply(`聽到「${s.word}」要做什麼？這個我不會耶……`, '難過'); return true; } const n = skill.learn(s.word, { steps }); if (!n) { reply(`「${s.word}」我本來就會了，換一個暗號嘛！`); return true; }
    past.add('教', n); hoped('教'); panel.tricks(); log(`你教我一個暗號：聽到「${n}」就${order.describe(steps)}。`); gain('mood', 10); near1(5); mature('好學', 3); return start1({ force: true, steps: [{ move: n }] }, text, `好！聽到「${n}」，我就${order.describe(steps)}。我先練一次！`);
  }
  const plainText = skill.plain(text), word = skill.tricks.find((q) => q.name === plainText || (q.name.length > 1 && plainText.startsWith(q.name) && plainText.length <= q.name.length + 2)); if (word) return start1({ steps: [{ move: word.name }] }, text, word.steps ? oneOf(['有！', '來了！', '暗號收到！']) : `「${word.name}」！看我的！`);
  const old = skill.lesson(text); if (old) return start1({ steps: old.steps }, text); if (order.denies(text)) return false;
  const p = order.listen(text, names); if (p.steps.length === 1 && (ACTS.includes(p.steps[0].move) || p.steps[0].place === '螢幕前') && talk.orderIn(text)) return false; // 單獨一件事走原本的路
  if (p.sure && !order.chatty(text)) return start1(p, text); if (!order.isOrder(text)) return false;
  if (await online()) { const r = await mull(async () => prepare(await order.plan(text, names))); if (r?.cannot) { reply(`${r.cannot}？這個我真的做不到啦……我只是住在螢幕裡的小孩耶。`, '難過'); return true; } if (r?.stuck && !r.steps.length) { reply(`「${r.stuck}」我想不出來怎麼做……你拖著我的手教我好不好？`, '難過'); return true; } if (r?.steps.length) return start1(r, text); return false; }
  if (p.steps.length && p.left.length < 4) return start1(p, text, `${order.describe(p.steps)}……是這樣嗎？`); return false;
}
// ---------- 隨機事件、日記、說話要用到的動作 ----------
const opts = { voice: '軟軟的', care: true, moods: true, events: true, music: false, eco: true, dress: '深藍', wear: '', wall: '薄荷綠', sofa: '橘黃', curtain: '米白', ...saved.opts }; let events = null, tripping = false, wanted = null, talked = -99, power = false, panel = null;
const diary = (() => { try { const v = JSON.parse(localStorage.getItem('airoom-diary')); return Array.isArray(v) ? v : []; } catch { return []; } })();
const log = (t) => { if (diary[diary.length - 1]?.text === t) return; diary.push({ at: Date.now(), text: t }); while (diary.length > 100) diary.shift(); try { localStorage.setItem('airoom-diary', JSON.stringify(diary)); } catch { /* 存不下就算了 */ } panel?.diary(); };
const tell = (t) => window.desk?.notify(t), react = (kind, len) => { her.touch = { kind, t: 0, len, side: 1 }; };
function gotIt(g) { if (g.mod?.kind === 'thing' && !target.self && !(wanted && g.name === wanted.name)) { const m = g.mod; if (m.say.length) setTimeout(() => say(mods.call(oneOf(m.say)), m.feel), 800); if (m.type !== '吃') gain('mood', m.mood); if (m.move) setTimeout(() => runScript([{ move: m.move }]), 2600); } if (!target.self) { hoped(g.mine ? '圖' : `給:${g.name}`); if (g.mine) past.add('圖'); } note1(`玩${g.name}`.replace(/^玩(?=.*(蛋糕|餅|櫻桃|燒))/, '吃')); if (!target.self) gifted(g); if (wanted && T < wanted.till && g.name === wanted.name) { wanted = null; gain('mood', 20); near1(8); setTimeout(() => say('就是這個！你怎麼這麼懂我！', '開心'), 700); log(`你真的給我${g.name}了！我最喜歡你！`); } else if (!target.self) log(g.mine ? '你給我看了一張你的圖。' : `你給了我${g.name}。`); }
const ACT = { 畫圖: () => craft('畫'), 寫信: () => craft('信'), 敲螢幕: callYou, 拿東西給我看: showYou, 過來: () => { hello = ''; return comeFront({ mode: 'greet' }); } };
const obey = (name) => { waiting = []; if (name === '澆花' && ROOM === '陽台' && flower.thirsty()) return tend(); const f = ACT[name]; if (f) return f(); const k = Object.keys(DO).find((q) => DO[q][0] === name && find(q)); if (k) return perform(k); if (name === '睡覺' && bedName()) return perform(bedName()); if (name === '跳舞' || !DOES[name]) return comeFront({ mode: 'play' }); if (DOES[name].includes(ROOM)) { say(`咦？這裡沒有可以${name}的地方耶。`, '驚訝'); return false; } runScript([{ move: name }], { text: name }); return true; };
const CLOCK = { day: '白天', dusk: '傍晚', evening: '晚上', late: '深夜' }, about = () => { const h = hour(), care1 = care.working() ? `你們正在一起專心做事，還有 ${Math.ceil(care.left() / 6e4)} 分鐘，說話要小聲、簡短、幫對方加油。` : '', name = target.name && DO[target.name] ? DO[target.name][0] : her.item ? `玩${her.item.give.name}` : ''; return { menu: menu().join('、'), room: ROOM, rooms: ROOMS.join('、'), has: OWN || placed.length ? [...new Set([...Object.keys(order.PLACES).filter((n) => find(n)), ...placed.map((q) => q.item.name)])].join('、') : '', did: did.list.join('、'), past: past.forAI(), care: care1, habit: habit.line(), sulk: soul.HUFF.talk, nature: [soul.nature() && `你的個性：${soul.nature()}`, heart.knowLove && `你最愛吃${heart.love}`, heart.promise && `對方答應要${heart.promise.what}`].filter(Boolean).join('；'), sky: skyNow, hope: hope.left().map((q) => q.want.replace(/你/g, '對方').replace(/她/g, '你')).join('、'), mad: opts.moods && soul.sulking() ? heart.why : '', tricks: skill.tricks.map((q) => q.name).slice(-10).join('、'), bond: `你們認識第 ${days()} 天，關係是「${LEVELS[level()][1]}」。`, hello: { day: '早安', dusk: '你好', evening: '晚安', late: '這麼晚還沒睡' }[h], clock: new Date().toLocaleString('zh-TW', { month: 'long', day: 'numeric', weekday: 'long', hour: 'numeric', minute: '2-digit' }), light: `你家窗外是${seasonNow()}的${CLOCK[h]}，${dressed ? `家裡有${dressed}的布置，` : ''}${rainy.man.name ? `陽台有你們堆的雪人，名字叫${rainy.man.name}，` : ''}${{ 晴: '天氣很好', 下雨: '在下雨', 打雷: '在下雨打雷', 下雪: '在下雪' }[skyNow] || '天氣很好'}`, doing: her.mode === 'sleep' ? '睡覺' : name, food: Math.round(needs.food), energy: Math.round(needs.energy), mood: Math.round(needs.mood), things: things.list.map((q) => q.give.name).join('、').slice(0, 80), recent: diary.slice(-2).map((d) => d.text).join('').slice(0, 80) }; };
// ---------- 你寫的劇情 ----------
const story = makeStory({ room: ROOM, time: () => CLOCK[hour()], sky: () => skyNow, say: (t, feel) => reply(t, feel), said: (_q, v) => { talk.record('me', v); panel.chat(); },
  act: (move, then) => tryDo([{ move }], then), go: (place, then) => (place === '螢幕前' || find(SPOT[place] || place) ? tryDo([{ move: '走到', place }], then) : false),
  ask: (text, buttons) => (text ? panel.ask('offer', { text, buttons }) : panel.ask('offer', null)), give: (n) => { const g = gifts.find((q) => q.name === n) || dishes[n]; if (g) throwIn(g); }, show: (src, then) => { const img = mods.pic(src); if (!img || !comeFront({ mode: 'show', own: makeGive({ type: '看', name: '圖', img }) })) return false; setTimeout(then, 6500); return true; },
  play: (src) => ding(src), setSky: (v) => setSky(v), setTime: (v) => { forced = Object.keys(CLOCK).find((k) => CLOCK[k] === v) || ''; $('time').textContent = TIMES.find((q) => q[0] === forced)[1]; daylight(); }, mood: (n) => gain('mood', n), log: (t) => log(t),
  begin: () => { waiting = []; if (games?.on) games.stop(); if (her.mode === 'sleep' || her.lie > 0.5) comeFront({ mode: 'greet' }); near = true; talked = T; label(); }, ended: (q) => { log(`我們一起演了「${q.name}」的故事。`); past.add('劇情', q.name); near1(2); hoped(`看:${q.name}`); panel.tales(); } });
function showOff() { // 工作室按了「試試看」：直接演那一件給你看
  let q = null; try { q = JSON.parse(sessionStorage.getItem('airoom-show')); sessionStorage.removeItem('airoom-show'); } catch { /* 沒有 */ } const m = q && mods.items.find((v) => v.id === q.id); if (!m) return false; const n = m.name; near = true; label();
  if (m.kind === 'thing') { const g = gifts.find((v) => v.name === n); if (g) throwIn(g); } else if (m.kind === 'dish') { if (find('爐子')) makeDish(n); else throwIn(dishes[n]); } else if (m.kind === 'move') runScript([{ move: n }], { text: n }); else if (m.kind === 'event') story.start(story.named(n)); else if (m.kind === 'talk' && m.say.length) reply(mods.call(m.say[0]), m.feel); else if (m.kind === 'murmur' && m.say.length) reply(mods.call(m.say[0])); else if (m.kind === 'tv' && find('電視')) perform('電視'); else if (m.kind === 'model' && DO[`擺設_${n}`] && find(`擺設_${n}`)) { near = false; perform(`擺設_${n}`); } else if (m.kind === 'voice') reply('你聽你聽！我的聲音變了！'); else if (['wear', 'dress', 'skin'].includes(m.kind)) { comeFront({ mode: 'greet' }); reply('好看嗎？'); } else if (m.kind === 'quiz') { const v = m.a.filter((w) => w.t); reply(m.ask); panel.ask('offer', { text: m.ask, buttons: v.map((w) => [w.t, () => { panel.ask('offer', null); reply(w.say || (m.riddle ? (w.ok ? '答對了！' : '不對啦！') : '真的嗎！我記住了！')); }]) }); } else { near = false; label(); reply(oneOf(['換好了！你看你看！', '哇！不一樣了！'])); } return true;
}
function tryDo(steps, then) { let done = false; const go1 = () => { if (!done) { done = true; then(); } }; if (!MOVES[steps[0].move] && !LIBRARY[steps[0].move] && !skill.find(steps[0].move) && steps[0].move !== '走到' && !ACTS.includes(steps[0].move)) return false; runScript(steps, { then: go1 }); setTimeout(go1, 14000); return true; } // 中間被打斷也會往下演
const dings = new Map(); async function ding(src) { if (!audio || !loud) return; try { if (!dings.has(src)) dings.set(src, await audio.decodeAudioData(Uint8Array.from(atob(src.slice(src.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer)); const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = dings.get(src); g.gain.value = 0.7; s.connect(g); g.connect(audio.destination); s.start(); s.stop(audio.currentTime + 12); } catch { /* 聲音檔壞了 */ } }
let thinking = false, opening = '';
function near1(v, extra) { if (!closer(v, extra)) return; const n = LEVELS[level()][1]; gain('mood', 15); setTimeout(() => { say(['', '我們是朋友了對不對！', '你是我的好朋友！不可以反悔喔！', '你是我的家人了！……我有點想哭。', '你是我最重要的人！'][level()], '害羞'); }, 1500); log(`我們變成「${n}」了！`); }
async function hear(text) { // 你跟她說話
  if (thinking || !text || leaving) return; talk.record('me', text); panel.chat(); guide?.did('說'); waited = 0; talked = T; near = true; label(); gain('mood', 2); if (text.length >= 10) hoped('聊'); if (soul.sweet(text) || order.praise(text)) hoped('誇'); talk.notice(text); near1(1); const alarm = talk.urgent(text); if (alarm) { heart.mad = 0; heart.promise = null; if (her.mode === 'sulk') comeFront({ mode: 'greet' }); } // 這種時候絕對不鬧脾氣
  if (!alarm) for (const id of mods.heardHope(text)) hoped(id); if (!alarm && !games.on && !soul.sulking()) { // 工作室寫的：比原本的回話優先
    const tale = story.hear(text), mine = !tale && mods.answer(text); if ((tale || mine) && her.mode === 'sleep') comeFront({ mode: 'greet' }); if (tale) { story.start(tale); return; } if (mine) { reply(mine.say, mine.feel); if (mine.move) setTimeout(() => runScript([{ move: mine.move }]), 700); return; } }
  const memory1 = !alarm && !soul.sulking() && past.answer(text); if (memory1) { if (her.mode === 'sleep') comeFront({ mode: 'greet' }); reply(memory1, '開心'); return; } const no = !alarm && !soul.sulking() && talk.cannot(text, about()); if (no) { if (her.mode === 'sleep') comeFront({ mode: 'greet' }); reply(no.say, no.feel); return; } // 做不到的事不問 AI，直接老實說
  if (!alarm && (playful(text) || (await feelings(text)) || (await understand(text)))) return; if (games.on) games.stop(); const cmd = alarm ? '' : talk.orderIn(text), c = about(); if (cmd && cmd !== '過來' && balk([cmd], () => { reply(oneOf(['好啦好啦……就這一次喔！', '厚～好啦！'])); setTimeout(() => obey(cmd), 700); })) return; let r = alarm ? { say: alarm, feel: '難過' } : null, why = '', slow = 0;
  if (her.lie > 0.5 && !cmd) { her.touch = null; travel({ p: her.p.clone(), mode: 'idle', name: '' }); }
  if (window.desk && !r) { thinking = true; slow = setTimeout(() => panel.note('正在叫醒 AI，隔一陣子沒聊會等半分鐘左右……'), 5000); panel.wait(true); if (!cmd) react('think', 60); try { const st = await window.desk.ai(); if (st.mode !== 'off') r = await talk.think(text, c, cmd); } catch (e) { why = e.message; } clearTimeout(slow); thinking = false; if (her.touch?.kind === 'think') her.touch = null; panel.wait(false, why); }
  if (!r) { r = talk.builtIn(text, c, cmd); r = { ...r, say: mods.tail(r.say) }; } r.say = named(r.say); talk.record('her', r.say); panel.chat(); talked = T; say(r.say, r.feel); tell(r.say); const act = cmd || r.act; if (act && !soul.sulking()) setTimeout(() => obey(act), 900);
}
let base1 = null, kit1 = null; function reskin() { Object.assign(kit1.art, base1); Object.assign(kit1.art, mods.skinArt(base1, mods.of('skin').find((q) => q.name === opts.skin))); closet = makeWardrobe(kit1.art, kit1.wear, kit1.places); closet.dress(opts.dress); closet.wear(opts.wear); still = false; }
function restyle(k, v) { if (k === 'skin') { opts.skin = v; reskin(); hoped('衣服'); keep(); return; } if (panel && v !== opts[k]) { if (k === 'dress') hoped('衣服'); if (k === 'wear' && v) hoped('配件'); if (['wall', 'sofa', 'curtain'].includes(k)) hoped('布置'); } opts[k] = v; if (k === 'dress') closet.dress(v); else if (k === 'wear') closet.wear(v); else { paint(k, { wall: WALL, sofa: SOFA, curtain: CURTAIN }[k][v]); for (const q of [roomView, closeView]) if (q.cam) begin(q, q.cam); } still = false; keep(); }
let closet = null, paint = null;
function setOpt(k, v) { if (k === 'loud') loud = v; opts[k] = v; if (k === 'music' || k === 'tune') { music.stop(); if (opts.music && audio) music.play(audio, () => hour() !== 'day', (k === 'tune' ? '' : SET.tune) || opts.tune); } keep(); }

// ---------- 時間：跟著你電腦的時鐘，也可以自己指定 ----------
let forced = '', skyNow = '', lookNow = '', hello = ''; const hour = () => { if (forced) return forced; if (SET.time) return { 白天: 'day', 傍晚: 'dusk', 晚上: 'evening', 深夜: 'late' }[SET.time]; const h = new Date().getHours(); return h >= 6 && h < 16 ? 'day' : h >= 16 && h < 18 ? 'dusk' : h >= 18 && h < 23 ? 'evening' : 'late'; };
function daylight() { const air = opts.sky || SET.sky || sky.forecast(), now = power ? 'dark' : hour() === 'evening' && her.mode === 'sleep' && !plan.length && her.blanket > 0.9 ? 'late' : hour(); { const sea = seasonNow(), n = sky.SEASONS.indexOf(sea) + 1; if (U.sea.value !== (view && !view.keep ? 0 : n)) { U.sea.value = view && !view.keep ? 0 : n; /* 你換了窗外的圖 */ still = false; } } if (now === lookNow && air === skyNow) return; U.dark.value = ['evening', 'late', 'dark'].includes(now) ? 1 : 0; const turned = skyNow && air !== skyNow; lookNow = now; skyNow = air; const l = setLook(now, air); U.wet.value = sky.WET[air] || 0; U.fog.value.set(...l.fog); if (turned && air !== '晴') events?.soon('看天氣'); U.amb.value.set(...l.amb); things.tint.set(0.93 * l.amb[0], 0.88 * l.amb[1], 0.82 * l.amb[2]); her.want = undefined; for (const v of [roomView, closeView]) if (v.cam) begin(v, v.cam); still = false; if (wetNow !== air) { wetNow = air; ground(); if (!sky.WET[air] || air === '打雷') { if (her.mode === 'splash') { gear(false); finish('play'); } } } snowTint(); nowPlay(); }
const SKIES = [['', '天氣：自動'], ['晴', '天氣：晴天'], ['下雨', '天氣：下雨'], ['打雷', '天氣：打雷'], ['下雪', '天氣：下雪']], skyLabel = () => { $('sky').textContent = SKIES.find((q) => q[0] === (opts.sky || ''))?.[1] || '天氣：自動'; };
function setSky(v) { opts.sky = v; skyLabel(); daylight(); keep(); patter(); } $('sky').onclick = () => setSky(SKIES[(SKIES.findIndex((q) => q[0] === (opts.sky || '')) + 1) % SKIES.length][0]);
const seasonNow = () => (sky.SEASONS.includes(opts.season) ? opts.season : sky.season()), seasonLabel = () => { $('season').textContent = `季節：${opts.season || '自動'}`; }; function setSeason(v) { opts.season = v; seasonLabel(); daylight(); nowPlay(); keep(); } $('season').onclick = () => { const l = ['', ...sky.SEASONS]; setSeason(l[(l.indexOf(opts.season || '') + 1) % l.length]); };
// 看煙火：晚上、天氣好才看得到。她跑到窗邊抬頭看
let fireT = -1; const FIRE = 40, EYE = { 陽台: { x: 0, y: 1.55, w: 4, h: 1.75 } }[BASE] || WIN, canFire = () => WIN.ok && fireT < 0 && U.dark.value > 0 && !sky.WET[skyNow] && !power;
function fireworks(self) {
  if (leaving || fireT >= 0) return; if (!self && opts.moods && soul.sulking()) { reply(oneOf(soul.HUFF.order), '生氣'); return; } const change = (text, yes, run) => { reply(text, '普通'); panel.ask('offer', { text, buttons: [[yes, () => { panel.ask('offer', null); run(); setTimeout(() => fireworks(), 900); }], ['不用', () => panel.ask('offer', null)]] }); setTimeout(() => panel.ask('offer', null, text), 45000); };
  if (sky.WET[skyNow]) { if (!self) change(`現在${skyNow === '下雪' ? '在下雪' : '在下雨'}，煙火放不起來耶。要讓天空放晴嗎？`, '放晴吧！', () => setSky('晴')); return; } if (!U.dark.value) { if (!self) change('現在天還亮亮的，看不到煙火啦！要變成晚上嗎？', '變成晚上！', () => { forced = 'evening'; $('time').textContent = '時間：晚上'; daylight(); }); return; }
  fireT = 0; waiting = []; const was = near; (self ? say : reply)(oneOf(['煙火要開始了！快來快來！', '你看窗戶外面！']), '驚訝'); if (self) tell('外面在放煙火！她叫你來看！'); runScript([{ move: '走到', place: BASE === '陽台' ? '欄杆' : '窗戶' }, { move: '轉過去' }], { then: () => { near = false; label(); if (fireT < 0) return; react('gaze', Math.max(3, FIRE - fireT - 4)); setTimeout(() => { if (fireT >= 0) say(oneOf(['哇——！好大一朵！', '紅色的！藍色的！還有金色的！']), '開心'); }, 2500); setTimeout(() => { if (fireT >= 0) say(oneOf(['我要許願……好，許好了！', '你有看到嗎？剛剛那個像鯨魚！']), '開心'); }, 13000); } }); fireBack = was;
}
let fireBack = false; function blaze(dt) { // 每一刻：煙火放到哪裡了
  if (fireT < 0) return; const was = fireT; fireT += dt; U.fire.value = fireT > FIRE ? 0 : fireT; for (let k = 0; k < 4; k++) { const n = (t) => Math.floor((t - 0.6) / 2.9 + k * 0.29); if (n(fireT) > n(was) && n(fireT) >= 1 && fireT < FIRE && loud && !document.hidden) sky.pop(audio, BASE === '陽台' ? 0.12 : 0.07); }
  if (fireT < FIRE) { if (sky.WET[skyNow] || !U.dark.value) { fireT = -1; U.fire.value = 0; } return; } fireT = -1; U.fire.value = 0; past.add('煙火'); note1('看煙火'); hoped('煙火'); gain('mood', 14); near1(4); log('我們一起看了煙火！最大朵的那個是我們的。'); if (her.touch?.kind === 'gaze') her.touch = null; if (!script && !plan.length) { near = true; comeFront({ mode: 'greet' }); setTimeout(() => say(oneOf(['好漂亮喔！下次還要一起看！', '結束了……可是我都記在心裡了！']), '開心'), 1800); setTimeout(() => { near = fireBack; label(); }, 9000); }
}
// 節日布置：換布置要重新擺房間，所以畫面會暗一下
function pickDecor(v) { if (v === decor.choice() || leaving) return; decor.choose(v); if (decor.theme() === dressed) return; panel.ask('offer', null); say(decor.theme() ? '等我一下，我來布置！' : '收起來囉！', '開心'); setTimeout(() => leave(ROOM, [], 'stay'), 900); }
const dressed = decor.theme(); 
// 掛在牆上的畫：真的有畫框，光會照到它。每個房間一張
const HOOK = { 客廳: [2.283, 1.98, -3.2, -1, 0.7], 廚房: [-2.283, 1.8, -2.7, 1, 0.74], 臥室: [-2.283, 1.98, -3.45, 1, 0.64], 陽台: [2.283, 1.66, -3.2, -1, 0.74] }[BASE].slice(); let hung = null;
const NAIL = (() => { const [x, y, z, s, w] = HOOK, k = Math.sign(x), wall = k > 0 ? 'r' : 'l', edge = k * (W / 2 - 0.017), bad = (q) => q > -0.45 || q < -D + 0.45 || GATES.some((g) => g.s === wall && Math.abs(g.at.z - q) < 0.5 + w / 2) || (INFO.on && INFO.win.some((g) => g.s === wall && Math.abs(-D / 2 + (wall === 'r' ? g.x : -g.x) - q) < g.w / 2 + w / 2 + 0.1)), l = [INFO.on && z < -3 ? z - (D - 4.4) : z]; for (let q = -D + 0.6; q < -0.4; q += 0.2) l.push(q); const v = l.find((q) => !bad(q)); if (v === undefined) return false; HOOK[0] = edge; HOOK[2] = v; HOOK[1] = Math.min(y, H - 0.55); return true; })(); // 掛畫的地方：避開門和窗戶
function hangPic(first) {
  if (hung) { stage.remove(hung.g); hung.t.dispose(); hung.g.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); } const k = keeps.hung(ROOM), was = !!hung; hung = null; if (!k && !was) return;
  if (k && NAIL) { const [x, y, z, s, w] = HOOK, h = (w * 300) / 360, g = new THREE.Group(), t = new THREE.CanvasTexture(photo(k)), m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), wood = new THREE.MeshStandardMaterial({ color: '#8a5a34', roughness: 0.55 }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const bar = (a, b, u, v) => { const q = new THREE.Mesh(new THREE.BoxGeometry(a, b, 0.04), wood); q.position.set(u, v, 0.02); q.castShadow = q.receiveShadow = true; g.add(q); }; for (const m1 of [-1, 1]) { bar(w + 0.09, 0.045, 0, m1 * (h / 2 + 0.022)); bar(0.045, h, m1 * (w / 2 + 0.022), 0); } const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.z = 0.012; p.receiveShadow = true; g.add(p); g.position.set(x, y, z); g.rotation.y = (s * Math.PI) / 2; g.updateMatrixWorld(true); stage.add(g); hung = { g, t, k }; }
  if (!first) { for (const v of [roomView, closeView]) if (v.cam) begin(v, v.cam); still = false; }
}
function frame(k, room) { if (!k) { hangPic(); return; } if ((k.room || '') === (room || '')) return; keeps.pin(k, room); hangPic(); if (!room) return; gain('mood', 5); past.add('掛', k.title); log(`你把${k.title}掛在${room}的牆上。`); setTimeout(() => say(room === ROOM ? oneOf(['掛好了！這裡變成美術館了！', '哇——我要每天看！']) : `掛在${room}了！我們等一下去看！`, '開心'), 900); }
function seePic() { if (!hung) return; const [x, , z, s] = HOOK, at = V(x, 0.8, z), l = []; for (let d = 0.35; d < 3.4; d += 0.15) for (let e = -0.6; e < 2.6; e += 0.2) { const h = floorAt(x + s * d, z + e); if (h && h.point.y < 0.06 && fits(h.point)) l.push(h.point.clone()); } l.sort((p, q) => Math.hypot(p.x - x, (p.z - z) * 1.2) - Math.hypot(q.x - x, (q.z - z) * 1.2)); l.length = Math.min(l.length, 24); if (!l.some((p) => travel({ p, mode: 'smell', look: at, self: true, name: '畫' }))) return; const k = hung.k; say(k.kind === '你畫' ? oneOf([`這張${k.what}是你畫的！我最喜歡這張！`, '你畫的線歪歪的……好可愛！', '以後你變成大畫家，這張就是第一張！']) : oneOf(['這是我畫的喔！掛起來好厲害的感覺！', '每次看到這張，我就想起那一天。']), '開心'); log(`我站在牆壁前面看${k.title}，看了好久。`); gain('mood', 5); }
function admire() { // 她跑去看布置
  const at = decor.spotAt; if (!at || !dressed) return; const was = near, l = []; for (let r = 0.42; r < 0.8; r += 0.08) for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283, h = floorAt(at.x + Math.cos(a) * r, at.z + Math.sin(a) * r); if (h && h.point.y < 0.06 && fits(h.point)) l.push([r + Math.abs(a - 2.4) * 0.15, h.point.clone()]); } l.sort((p, q) => p[0] - q[0]); if (!l.some(([, p]) => travel({ p: p.clone(), mode: 'smell', look: at, self: true, name: '布置', cam: { shift: 0.02, up: 0.1, dists: [2.3, 1.9], els: [0.14, 0.24], yaws: [0.15, -0.15, 0.4, -0.4] } }))) return; say(oneOf(decor.LINES[dressed]), '開心'); log(`我看了${dressed}的布置，好漂亮！`); past.add('布置', dressed); gain('mood', 4); backTo = was; near = true; label();
}
const patter = () => sky.rain(audio, loud && opts.rain !== false && !document.hidden && !leaving && sky.WET[skyNow] === 1 ? (BASE === '陽台' ? 0.11 : 0.05) * (hour() === 'late' ? 0.6 : 1) : 0); // 雨聲
let hid = -9999, bolt = 9, boom = -1, scared = -999, flashT = 9; function storm(dt) { // 打雷：閃兩下、過一下才有聲音
  flashT += dt; U.flash.value = calm || flashT > 1.1 ? 0 : Math.max(0, 1 - flashT * 5) * 0.8 + Math.max(0, 1 - Math.abs(flashT - 0.5) * 4) * 0.55; if (boom > 0 && (boom -= dt) <= 0 && loud && opts.rain !== false && !document.hidden) sky.thunder(audio, BASE === '陽台' ? 0.4 : 0.26);
  if (skyNow !== '打雷' || (bolt -= dt) > 0) return; bolt = 22 + Math.random() * 45; flashT = 0; boom = 0.7 + Math.random() * 1.5; if (T - scared > 240 && !plan.length && !busy() && !script && !games?.on && !care.working() && !guide?.on && !['sleep', 'doze', 'sulk', 'knock', 'show', 'huddle', 'scare', 'munch'].includes(her.mode)) { const hide = T - hid > 1200; scared = T; if (hide) hid = T; setTimeout(() => { if (plan.length || script || leaving) return; if (hide && !her.item && huddle()) { say('呀！打雷了！', '驚訝'); return; } react('scared', 5); say(oneOf(['呀！打雷了！……你還在吧？', '好大聲！我、我才沒有嚇到！', '雷公生氣了嗎？不是我做的喔！']), '驚訝'); }, 1900); }
}
const TIMES = [['', '時間：自動'], ['day', '時間：白天'], ['dusk', '時間：傍晚'], ['evening', '時間：晚上'], ['late', '時間：深夜']]; $('time').onclick = () => { const i = (TIMES.findIndex((q) => q[0] === forced) + 1) % TIMES.length; forced = TIMES[i][0]; $('time').textContent = TIMES[i][1]; daylight(); };
const bars = () => { for (const k of ['food', 'energy', 'mood']) { const b = $(k), v = Math.round(needs[k]); b.firstElementChild.style.width = v + '%'; b.setAttribute('aria-valuenow', v); b.classList.toggle('low', v < 25); } const [p, n] = LEVELS[level()], up = LEVELS[level() + 1]; { const more = document.createElement('span'); more.textContent = up ? `（再 ${up[0] - bond.points} 點變成${up[1]}）` : ''; $('bond').replaceChildren(`第 ${days()} 天・${n}`, more); } if (soul.sulking()) $('bond').textContent = `她在鬧彆扭。${heart.mad >= 60 ? '跟她道歉，或給她東西吃' : '快好了，再哄一下'}`; };
const packed = (g, stage, shown, p) => ({ type: g.type, name: g.name, stage, shown, room: ROOM, p: p.toArray(), ...(g.mine ? { src: g.src } : {}) });
let keep = () => save({ wishes, act: !plan.length && !['knock', 'show', 'greet'].includes(her.mode) ? target.name || '' : '', opts, room: ROOM, items: [...(saved.items || []).filter((i) => (i.room || '客廳') !== ROOM), ...things.list.map((q) => packed(q.give, q.stage, q.shown, q.land)), ...(her.item && !her.item.own ? [packed(her.item.give, her.item.stage, her.item.shown, her.p)] : [])] });
async function comeBack(gives) { // 接著上次：東西還在原位，她在做差不多的事
  let trip = null; try { trip = JSON.parse(sessionStorage.getItem('airoom-go')); sessionStorage.removeItem('airoom-go'); } catch { /* 沒有就算了 */ } if (trip?.to !== ROOM) trip = null; const works1 = !!trip?.works; if (trip?.stay) { if (trip.forced) { forced = trip.forced; $('time').textContent = TIMES.find((q) => q[0] === forced)?.[1] || '時間：自動'; daylight(); } trip = null; const show1 = () => { if (roomView.n < SOON || host.classList.contains('leaving')) { setTimeout(show1, 80); return; } const at = decor.spotAt; near = false; label(); setTimeout(() => { if (dressed && at && !works1) { say(`鏘鏘！${dressed}布置好了！好看嗎？`, '開心'); past.add('布置', dressed); } else if (!works1) say('收好了！乾乾淨淨！', '開心'); else if (!showOff()) say(oneOf(['換好了！你看你看！', '哇！不一樣了！']), '開心'); react('happy', 3); }, 700); }; setTimeout(show1, 100); }
  const revive = async (i) => { let g = gives.find((q) => q.name === i.name && q.type === i.type); if (!g && i.src) { const img = new Image(); img.src = i.src; try { await img.decode(); g = makeGive({ type: i.type, name: i.name, src: i.src, img, mine: true }); } catch { /* 圖壞了就跳過 */ } } return g; };
  for (const i of (saved.items || []).filter((q) => (q.room || '客廳') === ROOM)) { let g = gives.find((q) => q.name === i.name && q.type === i.type); if (!g && i.src) { const img = new Image(); img.src = i.src; try { await img.decode(); g = makeGive({ type: i.type, name: i.name, src: i.src, img, mine: true }); } catch { /* 圖壞了就跳過 */ } } if (!g || !Array.isArray(i.p)) continue; i.p = [clamp(i.p[0], -W / 2 + 0.15, W / 2 - 0.15), i.p[1], clamp(i.p[2], -D + 0.15, -0.15)]; const h = cast(V(i.p[0], i.p[1] + 0.2, i.p[2]), DOWN)[0]; things.add(g, h ? h.point : V(...i.p), { fall: false, stage: Math.min(2, i.stage || 0), shown: !!i.shown }); }
  makeYard();
  if (trip) { // 剛從別的房間走進來
    gate = gateOf(trip.via) || GATES[0]; const p = gate && nearFloor(gate.name)[0]; if (p) { her.p.copy(gate.out); if (gate.d) gate.d.k = gate.d.want = 1; doorTill = T + 1e6; her.mode = 'play'; her.sit = 0; target = { p: p.clone(), mode: 'play', name: '' }; begin(closeView, closeUp(p)); } if (trip.held) { const g = await revive(trip.held); if (g) her.item = { give: g, stage: Math.min(2, trip.held.stage || 0), shown: true, fresh: !!trip.held.fresh }; } if (trip.forced) { forced = trip.forced; $('time').textContent = TIMES.find((q) => q[0] === forced)?.[1] || '時間：自動'; daylight(); }
    note1(`去${ROOM}`); const first = !(saved.items || []).length && !localStorage.getItem(`airoom-seen-${ROOM}`); localStorage.setItem(`airoom-seen-${ROOM}`, '1'); const steps = order.tidy(Array.isArray(trip.steps) ? trip.steps : [], [...known(), ...(trip.held ? [trip.held.name] : [])]).steps; const enter = () => { if (roomView.n < SOON || host.classList.contains('leaving')) { setTimeout(enter, 60); return; } if (gate?.up && !trip.down) { trip.down = 1; climb(gate, -1); say(gate.up > 0 ? '下來了！' : '上來了！呼——', '開心'); setTimeout(enter, 1500); return; } doorTill = T + 1.3; /* 畫面亮了才走進來 */ hoped(`去:${ROOM}`); const job = ROOM === '陽台' || roomplay.PLAYS[sessionStorage.getItem('airoom-tend')] ? sessionStorage.getItem('airoom-tend') : ''; sessionStorage.removeItem('airoom-tend'); if (OUTDOOR.includes(job) || roomplay.PLAYS[job]) wetJob(job); else if (job) tend(); else if (steps.length) runScript(steps, { text: trip.text || '' }); else { if (SET.enter && !her.item) runScript([{ move: '走到', place: '螢幕前' }, { move: SET.enter }], { text: '' }); else comeFront({ mode: her.item ? WAYS[her.item.give.type] || 'look' : 'greet', keep: true }); say(first ? { 廚房: '哇！廚房！有好多好吃的！', 臥室: '這是我的房間！有我的小熊！', 陽台: '風好舒服喔！你看，好遠！', 客廳: '客廳到了！' }[ROOM] || `哇！${ROOM}！是新的房間！` : OWN?.say.length ? mods.call(oneOf(OWN.say)) : `${ROOM}到了！`, '開心'); } }; near = false; setTimeout(enter, 200); return;
  }
  const night = bedtime() && awayMinutes > 20, act = night ? bedName() : saved.act; if (act && DO[act] && find(act)) { perform(act, true); for (let i = 0; plan.length && i < 1500; i++) live(0.05); if (her.mode === 'sleep') her.since = 12; }
  if (awayMinutes > 10 && !night) setTimeout(() => { hello = '你回來了！'; gain('mood', 12); log('你回來了！我跑去門口等你。'); tell('你回來了！'); comeFront({ mode: 'greet' }); }, 1500); // 你離開一陣子，她會跑來迎接
}

// ---------- 自動備份 ----------
let savedAt = 0; async function autosave(apart) { if (!window.desk?.auto) return false; try { keep(); soul.put(); const data = Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('airoom')).map((k) => [k, localStorage.getItem(k)])); if (!data.airoom) return false; await window.desk.auto({ data, apart: apart === true }); savedAt = Date.now(); return true; } catch { return false; } }
async function findOld() { // 第一次打開，卻找得到以前的備份：問你要不要帶她回來
  if (sessionStorage.getItem('airoom-fresh')) { sessionStorage.removeItem('airoom-fresh'); return false; } // 你自己按「全部重新開始」的：不要再問
  try { const { list } = await window.desk.autos(); if (!list.length) return false; const q = list[0], text = `我找到以前的她（${new Date(q.at).toLocaleDateString('zh-TW', { month: 'long', day: 'numeric' })}）。要帶她回來嗎？`; panel.ask('offer', { text, buttons: [['帶她回來', async () => { try { const d = await window.desk.autoload(q.name); if (d.works) await window.desk.bringWorks().catch(() => {}); panel.ask('offer', null); panel.reset(d.data); } catch { panel.ask('offer', null); say('打不開……去「設定 → 備份和存檔」試試別的日期！', '難過'); } }], ['不用，重新開始', () => { panel.ask('offer', null); guide.start(0); }]] }); return true; } catch { return false; }
}
const SOON = 12; // 從別的房間走來時，疊 12 次就先讓你看到，剩下的邊看邊補
// 拉視窗：拉的時候先把舊畫面撐大，停下來才重算；重算好之前蓋著剛剛那一張，不會黑掉
let frame1 = null, sizing = 0, held = null; const pixels = () => [Math.floor(host.clientWidth * Math.min(devicePixelRatio, 1.5)), Math.floor(host.clientHeight * Math.min(devicePixelRatio, 1.5))];
const cover = () => { const a = renderer.domElement, c = document.createElement('canvas'); c.width = a.width; c.height = a.height; c.getContext('2d').drawImage(a, 0, 0); c.className = 'hold'; held?.remove(); held = c; a.after(c); };
const resized = () => { clearTimeout(sizing); sizing = setTimeout(() => { const [w, h] = pixels(), a = renderer.domElement; if (!w || !h || Math.abs(a.width - w) < 2 && Math.abs(a.height - h) < 2) return; const f = () => { cover(); size(); }; frame1 = f; setTimeout(() => { if (frame1 === f) { frame1 = null; size(); } }, 400); }, 240); };
const size = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(host.clientWidth, host.clientHeight, false); const w = renderer.domElement.width, h = renderer.domElement.height; if (raw.width === w && raw.height === h) return; raw.setSize(w, h); for (const v of [roomView, closeView]) { v.lit.setSize(w, h); v.dim.setSize(w, h); v.depth.setSize(w, h); } begin(roomView, wide()); begin(closeView, closeUp(target.p, target.cam)); U.px.value.set(w, h); still = false; };
export function start(art, food, gives, props, wear, places) {
  base1 = { ...art }; kit1 = { art, wear, places }; if (opts.skin) Object.assign(art, mods.skinArt(base1, mods.of('skin').find((q) => q.name === opts.skin))); closet = makeWardrobe(art, wear, places); paint = makePaint(find, setBounce); if (DRESS[opts.dress]) closet.dress(opts.dress); if (SET.hat && wear[SET.hat]) closet.wear(SET.hat); else if (opts.wear) closet.wear(opts.wear); for (const [k, m] of [['wall', WALL], ['sofa', SOFA], ['curtain', CURTAIN]]) if (m[opts[k]]) paint(k, m[opts[k]]);
  tools = props; gives = gives.map((g) => makeGive(g.type === '料理' ? { ...g, type: '吃', cook: true } : g)); gifts = gives.filter((g) => !g.cook); /* 料理要她做才有 */ drawing = makeGive({ type: '看', name: '她畫的圖', img: props.drawing }); ball = gives.find((g) => g.type === '玩') || drawing; book = gives.find((g) => g.type === '讀') || drawing; doll = gives.find((g) => g.type === '抱') || drawing; setMenu(gives.filter((g) => g.cook).map((g) => g.name)); for (const g of gives) if (menu().includes(g.name) && g.type === '吃') dishes[g.name] = g; gifts.forEach(tray);
  const own = (name, img) => makeGive({ type: '看', name, img, src: img.src, mine: false });
  const star = own('星星', props.star), letter = own('信', props.letter);
  const party = () => { const f = feast(new Date(), talk.memory); return f && bond.feast !== `${new Date().getFullYear()}${f.name}` ? f : null; };
  let heap1 = null; const unlay = () => { if (!heap1) return; heap1 = null; things.sweep(); ground(); }; const partyKit = { toys: () => gifts.filter((q) => q.type !== '吃'), drop: (g) => { const h = floorAt(her.p.x + 0.28, her.p.z + 0.05); things.add(makeGive({ ...g }), h ? h.point : her.p); still = false; }, canFire: () => canFire(), fire: () => fireworks(), did1: partyDone, keepPic: (word, lines) => { const k = keeps.add(keeps.mine(word, lines)); panel.keeps(); past.add('留畫', word); log(`你畫了${word}，我把它收起來了。`); near1(3); if (!keeps.hung(ROOM)) panel.ask('offer', { text: `要把你畫的${word}掛在${ROOM}的牆上嗎？`, buttons: [['掛起來', () => { panel.ask('offer', null); frame(k, ROOM); }], ['先收著', () => panel.ask('offer', null)]] }); }, board: makeBoard(host), unlay, lay: (img, k) => { unlay(); const h = floorAt(her.p.x + 0.2, her.p.z - 0.02), q = 0.2 + 0.2 * k; if (h) { heap1 = things.lay(img, h.point, q, q * 0.58); still = false; } }, splat: () => { rainy.splat(host); for (const q of host.querySelectorAll('.splat')) q.classList.add('snow'); } };
  const kitAll = { ...partyKit, her, V, props, ball: ball.img, ballGive: ball, ask: (o, v) => panel.ask(o, v), say, sound, gain, log, happy: near1, done: (n) => { past.add('玩', n); hoped(`玩:${n}`); }, grow: mature, arrived: () => !plan.length && her.mode === 'game', blind: (v) => host.classList.toggle('blind', v), fly: things.fly, floorPoint: (e) => { const h = pick(e); if (!h) return null; const p = cellAt(nearest(V(clamp(h.point.x, -1.7, 1.7), 0, clamp(h.point.z, -3.6, -0.5)), true)); return p.setY(0.013); },
    pointer: (e) => { const r = renderer.domElement.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }, screenAt: (p) => { const v = p.clone().applyMatrix4(shown.vp); return [(v.x + 1) / 2, (1 - v.y) / 2]; },
    farFrom: (e) => { const r = renderer.domElement.getBoundingClientRect(), v = her.p.clone().add(V(0, 0.2, 0)).applyMatrix4(shown.vp); return Math.hypot((e.clientX - r.left) / r.width - (v.x + 1) / 2, ((e.clientY - r.top) / r.height - (1 - v.y) / 2) * 0.72); }, closeTo: (e, d) => { const r = renderer.domElement.getBoundingClientRect(), v = her.p.clone().add(V(0, 0.2, 0)).applyMatrix4(shown.vp); return Math.hypot((e.clientX - r.left) / r.width - (v.x + 1) / 2, ((e.clientY - r.top) / r.height - (1 - v.y) / 2) * 0.72) < d; },
    zoom: (v) => host.style.setProperty('--near', v), knock: () => { sound(210, 0.12, 0.35); host.classList.remove('knock'); void host.offsetWidth; host.classList.add('knock'); }, halt: () => { plan = []; her.walk = 0; her.back = false; }, ready: () => { waiting = []; script = null; her.touch = null; opening = ''; panel.ask('offer', null); if (her.item) putDown(); waited = 0; talked = T; if (teach) endTeach(); Object.assign(her, { lie: 0, blanket: 0 }); },
    front: (mode = 'game', cam) => { gaming = true; comeFront({ mode, self: true, quiet: true, cam }); gaming = false; near = true; label(); }, stay: (x, z) => { gaming = true; const p = x === undefined ? her.p : cellAt(nearest(V(x, 0, z), true)).setY(0.013); if (x !== undefined) travel(go({ p, mode: 'game' })); else { plan = []; her.mode = 'game'; her.since = 1; her.walk = 0; her.sit = 0; target = { p: her.p.clone(), mode: 'game', name: '' }; } gaming = false; near = false; label(); },
    run: (p) => { gaming = true; travel(go({ p: p.clone(), mode: 'game' })); gaming = false; near = false; label(); }, hide: () => { const l = hideAt(''), p = l[Math.floor(Math.random() * Math.min(l.length, 10))] || V(0, 0.013, -2); her.p.copy(p); Object.assign(her, { sit: 0, lie: 0, walk: 0, back: false, turn: 0 }); plan = []; her.mode = 'game'; her.since = 1; target = { p: her.p.clone(), mode: 'game', name: '' }; near = false; return { pop: p.pop || 0.2 }; }, home: () => { her.hop = 0; if (her.mode === 'game') become(her.p.y > 0.06 ? 'idle' : 'play'); talked = T; waited = 0; } };
  games = makeGames(kitAll, (kit) => parties.makeParties(kitAll, kit));
  glass = rainy.makeGlass(host, () => { past.add('玻璃'); hoped('玻璃'); near1(3); gain('mood', 8); setTimeout(() => say(oneOf(['你畫的好漂亮！我也要學！', '哇！這是我嗎？', '不要擦掉喔！我想看久一點！']), '開心'), 900); });
  events = makeEvents({ party: partyOn, outside: outsideNow, go: (job) => partyJob(job), season: seasonNow, decor: () => (decor.spotAt ? dressed : ''), admire, canFire, fire: () => fireworks(true), tales: () => (story.on ? [] : story.auto().filter((q) => story.can(q))), tale: (q) => story.start(q), wet: (job) => wetJob(job, true), man: () => rainy.man.n, memories: () => past.any(), recall: remember, vase: () => !!bunch, smell, hung: () => !!hung, seePic, big: () => hope.big(), tellBig: () => tellBig(), sky: () => skyNow, hopes: () => hope.left().length, tellHope: () => { if (hope.told()) return; const t = hope.line(); if (t) { say(t, '開心'); tell(t); } }, gaze: (first, then) => { const was = near; say(first, '開心'); runScript([{ move: '走到', place: BASE === '陽台' ? '欄杆' : '窗戶' }, { move: '轉過去' }, { move: '張開手' }], { then: () => { say(then, '開心'); setTimeout(() => { near = was; label(); }, 3500); } }); talked = T - 60; }, present: (kind) => present(madeUp(kind)), craft: (kind) => craft(kind, true), roomNow: ROOM, watching: () => document.hasFocus() && !care.working() && Date.now() > heart.quiet, sulking: () => opts.moods && soul.sulking(), days, happy: near1, play: (n) => games.start(n), offer: (text, yes, run, no) => { say(text, '開心'); panel.ask('offer', { text, buttons: [[yes, () => { panel.ask('offer', null); run(); }], ['先不要', () => { panel.ask('offer', null); say(no, '難過'); }]] }); setTimeout(() => panel.ask('offer', null, text), 45000); }, quiz: (q) => { say(q.ask, '開心'); react('think', 4); panel.ask('offer', { text: q.ask, buttons: q.a.map(([v, t]) => [v, () => { panel.ask('offer', null); talk.record('her', q.ask); talk.record('me', v); talk.record('her', t); panel.chat(); say(t, '開心'); talked = T; waited = 0; if (q.note) talk.remember(q.note(v)); gain('mood', 6); near1(2); }]) }); setTimeout(() => panel.ask('offer', null, q.ask), 60000); }, show: (steps, text, then) => { const was = near; if (text) say(text, '開心'); runScript(steps[0].move === '跑一圈' || her.mode === 'knock' ? steps : [{ move: '走到', place: '螢幕前' }, ...steps], { then: () => { then?.(); setTimeout(() => { near = was; label(); }, 3500); } }); talked = T - 60; }, meteor: () => { const c = shown.cam, d = V(), side = V(1, 0, 0).applyQuaternion(c.quaternion), up = V(0, 1, 0).applyQuaternion(c.quaternion); c.getWorldDirection(d); const k = Math.tan((c.fov * Math.PI) / 360) * 1.2, from = c.position.clone().addScaledVector(d, 1.2); for (let i = 0; i < 5; i++) things.fly(tools.star, (t) => { const u = t / 1.5 - i * 0.045; return from.clone().addScaledVector(side, k * (1.5 - 3.1 * u)).addScaledVector(up, k * (0.92 - 0.5 * u)); }, 1.6, k * (0.13 - i * 0.022), 5); }, invite: (place, why) => { say(why, '開心'); tell(why); panel.ask('offer', { text: why, buttons: [['好啊', () => goRoom(place)], ['先不要', () => { panel.ask('offer', null); say('喔……好吧。', '難過'); }]] }); setTimeout(() => panel.ask('offer', null, why), 45000); }, feast: party, feastDone: (f) => { past.add('節日', f.name); bond.feast = `${new Date().getFullYear()}${f.name}`; if (f.hat && !opts.wear && (!dressed || dressed === '聖誕節' || dressed === f.name)) closet.wear(f.hat); }, her, needs, gain, gives, say, sound, react, log, notify: tell, star, letter, night: () => ['evening', 'late'].includes(hour()), dark: (v) => { power = v; daylight(); }, wish: (name) => { wanted = { name, till: T + 180 }; react('think', 3); },
    trip: () => { tripping = true; her.since = 999; }, showOwn: (g) => comeFront({ mode: 'show', own: g }), atDoor: (g) => { const e = GATES[0], q = e ? e.at.clone().addScaledVector(e.way, -0.42) : V(0, 0, -0.8); throwIn(g, floorAt(q.x, q.z)); }, dropNear: (g) => throwIn(g, cast(her.p.clone().add(V(0.3, 0.2, 0.12)), DOWN)[0]),
    butterfly: () => { react('butterfly', 9.5); const o = her.p.clone(), d = shown.cam.position.clone().sub(o), side = V(d.z, 0, -d.x).normalize(), f = V(side.z, 0, -side.x); const sit = her.sit * 0.03; things.flutter(props.butterfly, (t) => { const u = ease((t - 5.4) / 0.8), out = Math.max(0, t - 8.4); return o.clone().addScaledVector(side, (1 - u) * Math.sin(t * 1.3) * 0.27 + out * 0.4).addScaledVector(f, 0.03).add(V(0, (1 - u) * (0.3 + 0.07 * Math.sin(t * 3.1)) + u * (0.372 - sit) + out * 0.35, 0)); }, 9.5); } });
  for (const [k, m, d] of [['dress', DRESS, '深藍'], ['wall', WALL, '薄荷綠'], ['sofa', SOFA, '橘黃'], ['curtain', CURTAIN, '米白'], ['wear', { '': 1, ...wear }, '']]) if (!(opts[k] in m)) opts[k] = d;
  let noAi = false; window.desk?.ai().then((v) => { noAi = v.mode === 'off' || (v.mode === 'local' && !v.hasLocal); }).catch(() => {});
  guide = makeGuide({ say: (t) => say(t, '開心'), front: () => comeFront({ mode: 'greet', self: false }), tab: (n) => panel.open(n), hear: (t) => hear(t), noAi: () => noAi, ended: () => { talked = T; waited = 0; }, happy: () => { if (her.item) putDown(); waiting = []; runScript([{ move: '跳' }, { move: '比愛心' }]); near1(5); log('你來了！我們今天第一次一起玩。'); }, name: (v) => { talk.notice(`我叫${v}`); panel.memory(); } });
  const start1 = () => { if (roomView.n < SHOW_AT) { setTimeout(start1, 150); return; } const v = guide.begin(!saved.at); if (v === 'new') findOld().then((yes) => { if (!yes) guide.start(0); }); else if (v === 'again') guide.start(guide.at()); else if (v === 'old') { const text = '現在有新手教學了，要看一遍嗎？'; panel.ask('offer', { text, buttons: [['看一遍', () => { panel.ask('offer', null); guide.start(0); }], ['不用', () => panel.ask('offer', null)]] }); setTimeout(() => panel.ask('offer', null, text), 90000); } }; setTimeout(start1, 700);
  past.seed(keeps.kept()); panel = setupPanel({ party: { choice: decor.choice, due: () => decor.due(), FEASTS: decor.FEASTS, pick: pickDecor }, past, arrange, frame, wetJob, roomNames: ROOMS, hope, flower, tend, slots: () => keeps.catalog(menu().filter((n) => dishes[n]), Object.keys(flower.KINDS)), steps: () => [level(), LEVELS.map((q) => q[1])], opened: (n) => { if (n === 'do') guide.did('做事'); }, again: () => guide.start(0), rooms: [ROOM, ROOMS, goRoom, HOUSE], keeps, photo, play: (n) => { if (soul.sulking() && opts.moods) { reply(oneOf(soul.HUFF.order), '生氣'); return; } games.start(n); }, together, cookFor: () => askDish(), voices: Object.keys(VOICES), works: { skins: mods.of('skin').map((q) => q.name), tunes: mods.of('music').map((q) => q.name), moves: mods.of('move').filter((q) => q.face && q.frames.length).map((q) => q.name), tales: () => story.buttons(), tell: (q) => { if (soul.sulking() && opts.moods) { reply(oneOf(soul.HUFF.order), '生氣'); return; } story.start(q); }, act: (n) => { waiting = []; runScript([{ move: n }], { text: n }); }, n: mods.works.length, open: window.desk?.studio && (() => window.desk.studio()) }, hum: (n) => { opts.voice = n; say('你好！我是大肥魚！'); keep(); }, coach, soul, opts, setOpt, restyle, hear, talk, diary, loud: () => loud, wear: Object.keys(wear), reset: async (data) => { await autosave(true); keep = () => {}; hope.wipe(); forgetStory(); flower.wipe(); rainy.wipe(); past.wipe(); decor.wipe(); forgetDoodles(); soul.wipe(); keeps.wipe(); games0.wipe(); care.wipe(); forgetGuide(); for (const k of ['airoom', 'airoom-chat', 'airoom-memory', 'airoom-diary', 'airoom-tricks', 'airoom-heart', 'airoom-keep', 'airoom-games', 'airoom-focus', 'airoom-did', 'airoom-said', 'airoom-guide', 'airoom-hope', 'airoom-flower', 'airoom-snow', 'airoom-past', 'airoom-gift', 'airoom-decor', 'airoom-doodle', 'airoom-story', 'airoom-room', ...ROOMS.map((n) => `airoom-seen-${n}`)]) localStorage.removeItem(k); if (data) for (const k in data) localStorage.setItem(k, data[k]); else sessionStorage.setItem('airoom-fresh', '1'); location.reload(); } });
  if (window.desk) { try { audio = new AudioContext(); if (opts.music) music.play(audio, () => hour() !== 'day', SET.tune || opts.tune); } catch { audio = null; } } // exe 裡不用先點一下就能出聲
  window.desk?.onBeat((idle) => { idleWas = idleNow; idleNow = idle || 0; if (idleWas > 900 && idleNow < 5 && opts.care && !leaving && !script && !games.on && !care.working() && her.mode !== 'sleep' && Date.now() > heart.quiet) { hello = '你回來了！'; comeFront({ mode: 'greet' }); say('你回來了！我有乖乖看家喔！', '開心'); } if (!playing || performance.now() - last < 900) return; for (let i = 0; i < 20; i++) { T += 0.05; tick(0.05); } animate(T, 0.05); }); // 視窗被蓋住時不畫，但她的時間照走

  const refit = (q) => { if (leaving) return; const m = q?.item; if (m) { sessionStorage.setItem('airoom-show', JSON.stringify({ id: m.id })); if (m.kind === 'wear') opts.wear = m.name; if (m.kind === 'dress') opts.dress = m.name; if (m.kind === 'skin') opts.skin = m.name; if (m.kind === 'voice') opts.voice = m.name; if (m.kind === 'music') { opts.tune = m.name; opts.music = true; } } story.stop(); leave(q?.room && q.room !== ROOM ? q.room : ROOM, [], 'works'); }; window.desk?.onWorks?.(refit);
  hope.renew(days(), ROOM); skyLabel(); seasonLabel(); nowPlay(); potDraw(); panel.hope(); daylight(); vaseDraw(); hangPic(); { let l = []; try { l = JSON.parse(localStorage.getItem('airoom-gift') || '[]'); } catch { /* 沒關係 */ } for (const n of Array.isArray(l) ? l : []) if (keeps.BIG[n]) keeps.add(keeps.big(n)); localStorage.removeItem('airoom-gift'); if (l.length) panel.keeps(); } /* 大願望的紀念還沒拿到就關掉：直接放進收藏 */ comeBack([...gives, star, letter, drawing]); bars(); setInterval(() => { daylight(); bars(); patter(); if (hope.renew(days(), ROOM)) { panel.hope(); potDraw(); events.soon('小願望'); } if (!window.desk) idleNow = (Date.now() - moved) / 1000; if (care.focus.end) clockwork(); }, 1000); setInterval(mind, 30000); for (const e of ['pointermove', 'keydown']) addEventListener(e, () => { moved = Date.now(); }, { passive: true }); setInterval(() => keep(), 5000); addEventListener('pagehide', () => { keep(); soul.put(); });
  setTimeout(autosave, 60000); setInterval(() => { if (Date.now() - savedAt > 6 * 36e5 || new Date(savedAt).getDate() !== new Date().getDate()) autosave(); }, 600000);
  events.soon('小願望'); events.soon('節日'); events.soon('過節'); events.soon('紀念日'); { const f = feast(new Date(), talk.memory); if (f?.hat && !opts.wear && (!dressed || dressed === '聖誕節' || dressed === f.name)) closet.wear(f.hat); } // 節日當天會自己戴帽子，不改你的設定
  size(); new ResizeObserver(resized).observe(host); let pace = 14, seen1 = false, budget = 4, frame0 = 0, owed = 0, sunT = 0;
  mods.fine(); if (mods.skipped) setTimeout(() => panel.ask('offer', { text: '有一個作品讓房間打不開，我先全部收起來了。去工作室把最近裝的關掉，再試一次。', buttons: [['打開工作室', () => { panel.ask('offer', null); window.desk.studio?.(); }], ['知道了', () => panel.ask('offer', null)]] }), 2500);
  if (!sessionStorage.getItem('airoom-hi')) { sessionStorage.setItem('airoom-hi', '1'); const l = mods.me.all.flatMap((q) => q.hello), t = story.first(); if (t || l.length) setTimeout(() => { if (leaving || games.on || script) return; if (t) story.start(t); else { comeFront({ mode: 'greet' }); reply(mods.call(oneOf(l))); } }, 3500); }
  window.live = { aim: () => target.name, habit, daily, bedtime, napping: () => Math.max(0, napTill - Date.now()), roomJob, pos: () => her.p.toArray(), playing: () => frolic?.job, garden: () => garden?.list(), decide: nextThing, mods, mirrors, story, refit, named, frame, hangPic, seePic, hungNow: () => hung && hung.k.title, pace: () => pace, rested: (ms) => { moved = Date.now() - ms; }, partyJob, parties, rank, nowPlay, outsideNow, partyOn, autosave, photo, decor, pickDecor, admire, fireworks, fireT: () => fireT, setSeason, nameIt, askName, dressed, eventNames: events.names, canEvent: (n) => events.can(n), past, rainy, glass, wetJob, huddle, comfort, ground, arrange, smell, remember, vase: () => vaseSpot() && [vaseSpot().n, ...vaseSpot().p.toArray()], geared: () => geared, bigDone, cast, V, find, bounds, hope, flower, tend, hoped, setSky, sky: () => skyNow, bolt: () => { bolt = 0; }, potDraw, rain: sky.raining, forecast: (t) => sky.forecast(new Date(t)), guide, menu, askDish, dish: () => dishNow, wish: (n) => { wish = n; return perform('爐子'); }, doors, HOUSE, INFO, GATES, SET, gate: () => gate?.name, door: () => [gate?.d?.k, doors.list.冰箱?.k], doorsNow: () => Object.fromEntries(Object.entries(doors.list).map(([n, d]) => [n, +d.k.toFixed(2)])), chill: (v) => { const r = Math.random; Math.random = () => (v ? 0 : 0.9); const ok = perform('冰箱'); Math.random = r; return ok; }, veil: () => !!$('veil'), drop: (n, x, z) => things.add(gifts.find((g) => g.name === n), V(x, 0.013, z), { fall: false }), mirrorOn: () => U.mir.value, ROOM, games, best, care, keeps, did, goRoom, together, mind: (idle) => { idleNow = idle; mind(); }, ask: () => panel.asking(), shot: (p) => { const v = p.clone().applyMatrix4(shown.vp); return [(v.x + 1) / 2, (1 - v.y) / 2]; }, craft, present: (k) => present(madeUp(k)), side: () => sideways, put: (x, z) => { plan = []; her.p.set(x, 0.013, z); }, goRoomTest: () => comeFront({ mode: 'greet' }), plot, hideAt, audio: () => audio, soul, job: () => lastJob, len: () => plan.find((q) => q.kind === 'do')?.len || 1, run: (l) => runScript(l, { text: 'test' }), coach, skill, order, known, get script() { return script && script.steps.map((q) => q.move); }, get teach() { return teach; }, handAt: (i) => { const u = TALL / 980, d = shown.cam.position.clone().sub(her.p), side = V(d.z, 0, -d.x).normalize(), [x, y] = pose.hands[i], v = her.p.clone().addScaledVector(side, (x - 500) * u).add(V(0, (1072 - y - her.sit * 84) * u, 0)).applyMatrix4(shown.vp); return [(v.x + 1) / 2, (1 - v.y) / 2]; }, bond, closer: near1, opener: () => talk.opener(about()), feast: (t) => feast(new Date(t), talk.memory), urgent: talk.urgent, info: () => renderer.info.memory, lose: () => renderer.forceContextLoss(), event: (n) => events.run(n), hear, opts, restyle, voice: () => note, screen: () => { const v = her.p.clone().add(V(0, 0.2, 0)).applyMatrix4(shown.vp); return [(v.x + 1) / 2, (1 - v.y) / 2]; }, needs, look: () => lookNow, keep, things: () => things.list.map((q) => [q.give.name, ...q.land.toArray().map((v) => +v.toFixed(2))]), wait: (t) => { waited = t; }, item: () => her.item?.give.name, face: () => her.face, give: (n, x, y, z) => throwIn(gives.find((g) => g.name === n), x === undefined ? null : cast(V(x, y, z), DOWN)[0]), fast: (t) => { for (let i = 0; i < t * 60; i++) { T += 1 / 60; tick(1 / 60); animate(T, 1 / 60); } }, freeze: () => set(false), draw: () => { still = false; }, get ready() { return shown.n; }, get close() { return shown === closeView; }, get her() { return { ...her, name: target.name, p: her.p.toArray(), plan: plan.map((s) => s.kind) }; }, get way() { return plan.find((s) => s.way)?.way.map((p) => [p.x, p.z]); }, goXYZ: (x, y, z) => { const h = cast(V(x, y, z), DOWN)[0]; return !!h && goTo(h); }, blocked: (x, z) => !free[Math.floor((x + W / 2) / CELL) + Math.floor((z + D) / CELL) * NX] };
  renderer.setAnimationLoop((now) => {
    const quiet = opts.eco && !leaving && !plan.length && !games.on && !script && fireT < 0 && T > noteTill && shown.n >= SAMPLES && Date.now() - moved > 5000 ? (her.mode === 'sleep' ? 2 : Date.now() - moved > 60000 ? 1 : 0) : 0, calm = opts.eco && !quiet && !plan.length && !games.on && !script && !target.self && !things.list.length && fireT < 0 && Date.now() - moved > 6000; pace = opts.eco && !document.hasFocus() ? [31, 31, 95][quiet] : calm ? 21 : [14, 31, 47][quiet]; if (now - last < pace) return; /* 你在用別的程式、她睡著了、或很久沒動靜時，畫少一點，不搶顯示卡 */ const gap = now - last, dt = Math.min(0.1, gap / 1000); last = now;
    if ((playing && !window.live?.frozen) || !shownPose) { T += dt; tick(dt); animate(T, dt); if ((sunT += dt) > 0.12) { sunT = 0; her.want = sky.WET[skyNow] ? 0 : lookNow === 'day' ? sunAt(her.p) : lookNow === 'dusk' ? sunAt(her.p) * 0.8 : 0; } her.sunny = toward(her.sunny, her.want ?? her.sunny, dt * 7); }
    const v = near && arrived() && closeView.n >= SHOW_AT ? closeView : roomView; if (v !== shown) { shown = v; label(); } const least = host.classList.contains('leaving') && !leaving ? SOON : SHOW_AT; if (host.classList.contains('leaving') && !leaving && shown.n >= SOON) { seen1 = true; host.classList.remove('leaving'); setTimeout(() => $('veil')?.remove(), 700); }
    const job = [roomView.n < SHOW_AT && roomView, closeView.n < SHOW_AT && closeView, shown.n < SAMPLES && shown, closeView.n < SAMPLES && closeView, roomView.n < SAMPLES && roomView].find(Boolean); // 先求能看，再慢慢變細緻
    if (job) { const busy = plan.length > 0; budget = shown.n < SHOW_AT && !seen1 && frame0 < 200 ? (frame0++, 4) : host.classList.contains('leaving') ? 4 : clamp(budget + (gap < 21 ? 0.25 : -0.6), 0.25, busy ? 2 : 8); /* 畫面還黑著時趕快算完 */ owed = Math.min(owed + budget, 8); // 她在動的時候，動作優先
      for (; owed >= 1 && job.n < SAMPLES; owed--) sample(job); if (job === shown) still = false; }
    if (shown.n < (seen1 && shown === roomView ? SOON : least) || (!playing && still)) return; still = true; const words = games?.on?.words ? games.on.words : T < noteTill ? note : plan.length || shown !== closeView ? '' : her.mode === 'knock' ? ((her.since - 0.75) % 7 < 2.6 ? '叩叩！' : '') : { show: '給你看！', hungry: '肚子餓了……', full: '吃不下了～', greet: hello }[her.mode] || ''; if (line.textContent !== words) line.textContent = words; { const m = words && games?.on?.show || ''; if (line.dataset.at !== m) line.dataset.at = m; } /* 大字、或移到上面 */
    const f = shown, s = shownPose, tiny = f === roomView && !teach; fitPen(f); drawFish(tiny ? pen1 : pen, art, { ...s, food: food[s.food] || null }); U.who.value = tiny ? far0 : who; U.small.value = tiny ? 1 : -Math.log2(penK); if (teach && !teach.trial && plan[0]?.kind === 'teach') RINGS(); U.who.value.needsUpdate = true; U.mir.value = [0, 1, 2].map((i) => (f.mirrors[i] && inMirror(f.cam.position, mirrors[i]) ? 1 : 0)); if (U.mir.value.some(Boolean)) { drawFish(pen2, art, { ...s, food: food[s.food] || null, back: !s.back, float: null }); twin.needsUpdate = true; }
    U.hole.value = doors.draw(f) ? 1 : 0; if (U.hole.value) { U.patchC.value = doors.target.texture; U.patchZ.value = doors.target.depthTexture; }
    U.lit.value = f.lit.texture; U.dim.value = f.dim.texture; U.dep.value = f.depth.depthTexture; U.n.value = f.n; U.time.value = T; U.clock.value = T % 600; if (fireT >= 0) { const e = f.cam.position, k = (-D - 2.8 - e.z) / (-D - e.z), low = EYE.y - EYE.h / 2, up1 = EYE.y + EYE.h / 2; U.sky4.value.set(e.x + (EYE.x - e.x) * k, e.y + ((low + up1) / 2 + EYE.h * 0.1 - e.y) * k, EYE.w * k, EYE.h * k); } U.blur.value = f.cam.lens > 0.01 ? 1 : 0; U.lift.value = pose.hop + her.hop; U.lie.value = ease(her.lie); U.sunny.value = her.sunny; U.inv.value = f.inv; U.vp.value = f.vp; U.eye.value.copy(f.cam.position); U.feet.value.copy(her.p);
    const d = f.cam.position.clone().sub(her.p); U.side.value.set(d.z, 0, -d.x).normalize(); const on = plan.length ? '' : her.mode === 'watch' ? 'tv' : her.mode === 'type' ? 'desk' : '', glow = on ? 0.1 + 0.05 * Math.sin(T * 5) * Math.sin(T * 1.7) : 0; U.tv.value.set(glow * 0.2, glow * 0.7, glow * 1.4); if (her.mode === 'fridge' && doors.list.冰箱) U.tv.value.addScalar(0.28 * doors.list.冰箱.k); if (target.seat === '烤箱前' && doors.list.烤箱.k) U.tv.value.add(V(0.22, 0.1, 0.02).multiplyScalar(doors.list.烤箱.k));
    if (NIGHT) { const w = warm(her.p); if (w > 0.01) U.tv.value.add(V(0.55, 0.36, 0.16).multiplyScalar(w)); }
    for (let i = 0; i < 3; i++) { const inside = f.mirrors[i] && reflects[i].objects(f, things, U); U.obj.value[i] = inside ? 1 : 0; if (inside) { U[`objT${i}`].value = inside.map; U.objM.value[i] = inside.vp; } }
    pass(final, null); things.draw(f.cam, T, playing ? dt : 1, on); if (snap) { const f1 = snap; snap = null; f1(); } if (frame1) { const f1 = frame1; frame1 = null; f1(); } else if (held && shown.n >= SHOW_AT) { const c = held; held = null; c.classList.add('gone'); setTimeout(() => c.remove(), 350); }
  });
}
