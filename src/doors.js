// 會打開的門：房間的光影是疊出來的靜止畫面，所以門另外畫。
// 門板直接用「關著時算好的畫面」貼回去再轉，關上時跟原本一模一樣；門後面是走廊、冰箱裡面是食物。
// 只認名字：家具叫「門」，會轉的那幾塊叫「門板…」；其他是「冰箱門板」「冰箱上門板」「烤箱門板」「衣櫃左門板」「衣櫃右門板」。找不到就不開，其他照常。
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const HEAD = `uniform mat4 inv; uniform vec3 eye, lo, hi, holeLo, holeHi, nrm; uniform sampler2D dep; uniform vec2 size; varying vec3 vW;
void behind() { // 前面有別的家具就不畫；擋住它的如果是關著的門本身，就當作沒有
  vec2 uv = gl_FragCoord.xy / size; float z = texture2D(dep, uv).x; vec4 h = inv * vec4(vec3(uv, z) * 2.0 - 1.0, 1.0); vec3 p = h.xyz / h.w;
  if (any(lessThan(p, lo - 0.03)) || any(greaterThan(p, hi + 0.03))) if (gl_FragCoord.z > z + 0.00002 + 0.002 * (1.0 - z)) discard;
}
void through() { // 門框裡面的東西，只能從門洞看到
  vec3 d = vW - eye; float t = dot(holeLo - eye, nrm) / dot(d, nrm); if (t > 1.0 || t < 0.0) return; vec3 q = eye + d * t; if (any(lessThan(q, holeLo - 0.001 - abs(nrm))) || any(greaterThan(q, holeHi + 0.001 + abs(nrm)))) discard;
}`;

export function makeDoors({ find, renderer, look, gates = null }) { // gates：這間有哪些門（house.js）。沒給就是右牆上那一扇
  const list = {}, U = { inv: { value: new THREE.Matrix4() }, vp: { value: new THREE.Matrix4() }, eye: { value: V() }, dep: { value: null }, lit: { value: null }, n: { value: 1 }, size: { value: new THREE.Vector2(4, 4) }, power: { value: 1 } };
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(4, 4, THREE.FloatType) });
  const paint = (parts) => mergeGeometries(parts.map(([g, c, x, y, z, glow = 0]) => { g = g.toNonIndexed(); g.translate(x, y, z); g.deleteAttribute('uv'); const n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b, glow], i * 4); g.setAttribute('tone', new THREE.BufferAttribute(a, 4)); return g; }));
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), can = (r, h, r2 = r) => new THREE.CylinderGeometry(r2, r, h, 18), ball = (r) => new THREE.SphereGeometry(r, 16, 12);

  // 隔壁房間：從門口只看得到一點點，所以只要牆和地板的顏色對
  const beyond = (wall) => { const a = 2.4, f = 2, l = [[box(a, 0.02, 2 * f), '#8a5530', a / 2, -0.012, 0], [box(0.02, 2.8, 2 * f), wall, a, 1.4, 0], [box(0.02, 0.12, 2 * f), '#f3ead8', a - 0.015, 0.06, 0], [box(a, 2.8, 0.02), wall, a / 2, 1.4, -f], [box(a, 0.02, 2 * f), '#f6efe0', a / 2, 2.8, 0], [new THREE.CylinderGeometry(0.62, 0.62, 0.012, 40), '#f3e3c0', 1.2, 0.004, 0], [box(0.5, 0.62, 0.9), '#a8703f', a - 0.3, 0.31, 0.15], [can(0.07, 0.03), '#e8b84a', a - 0.3, 0.64, 0.15], [can(0.012, 0.22), '#b08a4a', a - 0.3, 0.75, 0.15], [new THREE.CylinderGeometry(0.07, 0.12, 0.16, 24), '#ffe2b0', a - 0.3, 0.92, 0.15, 0.9]]; return { g: paint(l), lamp: V(a - 0.5, 1.5, 0.1), k: 0.7 }; };
  // 樓梯間：往上看得到一階一階的木頭踏板，往下看得到扶手和往下走的階梯
  const stairs = (up, wall) => { const l = [], f = 0.62, n = 13, k = 0.17, d = 0.2, lamp1 = V(0.9, 1.95, -0.3); if (up > 0) { l.push([box(0.5, 0.02, 2 * f), '#8a5530', 0.25, -0.012, 0]); for (let i = 0; i < n; i++) l.push([box(d + 0.03, 0.035, 2 * f), i % 2 ? '#c08a55' : '#b57f4c', 0.42 + i * d + d / 2, (i + 1) * k - 0.018, 0], [box(0.02, k, 2 * f), '#f3e6cf', 0.42 + i * d + 0.01, (i + 0.5) * k, 0], [box(d, 0.012, 0.6), '#b8503f', 0.42 + i * d + d / 2, (i + 1) * k + 0.005, 0]); l.push([box(3.4, 5, 0.02), wall, 1.7, 2.5, -f], [box(3.4, 5, 0.02), wall, 1.7, 2.5, f], [box(0.02, 5, 2 * f), wall, 3.2, 2.5, 0], [box(0.02, 0.4, 0.34), '#6b4426', 3.18, 3, 0]); for (let i = 0; i < n; i += 2) l.push([box(0.03, 0.72, 0.03), '#7a4b2b', 0.52 + i * d, (i + 1) * k + 0.36, f - 0.08]); { const g = box(Math.hypot(n * d, n * k), 0.05, 0.06); g.rotateZ(Math.atan2(k, d)); l.push([g, '#7a4b2b', 0.42 + (n * d) / 2, (n * k) / 2 + 0.86, f - 0.08]); } }
    else { l.push([box(0.62, 0.02, 2 * f), '#8a5530', 0.31, -0.012, 0]); for (let i = 0; i < n; i++) l.push([box(d + 0.03, 0.035, 2 * f), i % 2 ? '#c08a55' : '#b57f4c', 0.62 + i * d + d / 2, -(i + 1) * k + 0.018, 0]); l.push([box(3.6, 6, 0.02), wall, 1.8, -0.4, -f], [box(3.6, 6, 0.02), wall, 1.8, -0.4, f], [box(0.02, 6, 2 * f), wall, 3.4, -0.4, 0], [box(3.6, 0.02, 2 * f), '#f6efe0', 1.8, 2.6, 0], [box(0.03, 0.42, 0.36), '#6b4426', 3.38, 1.1, 0], [box(0.034, 0.34, 0.28), '#9fc7d6', 3.375, 1.1, 0]); for (let i = 0; i < n; i += 2) l.push([box(0.03, 0.72, 0.03), '#7a4b2b', 0.7 + i * d, -(i + 1) * k + 0.36, f - 0.08]); { const g = box(Math.hypot(n * d, n * k), 0.05, 0.06); g.rotateZ(-Math.atan2(k, d)); l.push([g, '#7a4b2b', 0.62 + (n * d) / 2, -(n * k) / 2 + 0.72, f - 0.08]); } }
    l.push([ball(0.07), '#ffd79a', 0.9, 2.05, -f + 0.1, 2]); return { g: paint(l), lamp: lamp1, k: 0.75 }; };
  // 走廊：原點在門口地板正中央，+x 往外
  const hall = () => { const a = 1.5, f = 2.6, c = '#d8c39c'; const l = [[box(a, 0.02, 2 * f), '#8a5530', a / 2, -0.012, 0], [box(0.02, 2.6, 2 * f), c, a, 1.3, 0], [box(0.02, 0.12, 2 * f), '#f3ead8', a - 0.015, 0.06, 0], [box(a, 2.6, 0.02), c, a / 2, 1.3, -f], [box(a, 0.02, 2 * f), '#f6efe0', a / 2, 2.6, 0], [box(0.7, 0.012, 3), '#a8463a', 0.75, 0.003, -0.2], [box(0.56, 0.014, 2.86), '#c9705a', 0.75, 0.004, -0.2], [box(0.02, 0.5, 0.4), '#6b4426', a - 0.02, 1.35, -0.62], [box(0.03, 0.42, 0.32), '#9fc7d6', a - 0.02, 1.35, -0.62], [box(0.034, 0.16, 0.32), '#5b8bcb', a - 0.02, 1.22, -0.62], [box(0.24, 0.5, 0.5), '#7a4b2b', a - 0.13, 0.25, -1.35], [can(0.05, 0.16, 0.07), '#4f8f86', a - 0.14, 0.58, -1.35], [ball(0.12), '#5f8f4e', a - 0.14, 0.74, -1.35], [box(0.06, 0.09, 0.09), '#b08a4a', a - 0.04, 1.6, 0.1], [ball(0.075), '#ffd79a', a - 0.12, 1.7, 0.1, 2.2]]; return { g: paint(l), lamp: V(a - 0.22, 1.7, 0.1), k: 0.5 }; };
  // 冰箱裡：原點在開口正下方，+z 往外
  const inside = (w, h) => { const d = 0.5, s = '#eef4f3', l = [[box(w, h, 0.01), s, 0, h / 2, -d], [box(0.01, h, d), s, -w / 2, h / 2, -d / 2], [box(0.01, h, d), s, w / 2, h / 2, -d / 2], [box(w, 0.012, d), s, 0, 0.004, -d / 2], [box(w, 0.012, d), s, 0, h, -d / 2]], y = [0.012, h * 0.36, h * 0.68]; for (const q of y.slice(1)) l.push([box(w, 0.014, d - 0.06), '#bcd9dc', 0, q - 0.008, -d / 2 - 0.03]);
    l.push([box(0.17, 0.12, 0.2), '#8fc6d8', -0.17, y[0] + 0.06, -0.26], [box(0.2, 0.09, 0.2), '#7fb069', 0.12, y[0] + 0.045, -0.24], [ball(0.05), '#d8483f', 0.06, y[0] + 0.12, -0.2], [ball(0.05), '#e8913c', 0.15, y[0] + 0.12, -0.22]); // 蔬果盒
    l.push([box(0.08, 0.2, 0.08), '#fdfdfb', -0.2, y[1] + 0.1, -0.2], [box(0.082, 0.07, 0.082), '#4f7fb8', -0.2, y[1] + 0.1, -0.2], [can(0.032, 0.17), '#f0a23a', -0.09, y[1] + 0.085, -0.2], [can(0.018, 0.04), '#ffffff', -0.09, y[1] + 0.19, -0.2], [can(0.1, 0.012), '#ffffff', 0.13, y[1] + 0.006, -0.22], [can(0.08, 0.07), '#fbe6c8', 0.13, y[1] + 0.047, -0.22], [can(0.082, 0.02), '#fff6f0', 0.13, y[1] + 0.09, -0.22], [ball(0.02), '#d8283c', 0.13, y[1] + 0.115, -0.2]); // 牛奶、果汁、蛋糕
    for (let i = 0; i < 5; i++) l.push([ball(0.026), '#f3d9b8', -0.22 + i * 0.056, y[2] + 0.028, -0.18]); l.push([can(0.045, 0.09), '#c9384a', 0.14, y[2] + 0.045, -0.2], [can(0.047, 0.018), '#f1c04f', 0.14, y[2] + 0.098, -0.2], [box(0.12, 0.05, 0.1), '#f4c64e', 0.03, y[2] + 0.025, -0.36]); // 蛋、果醬、起司
    return { g: paint(l), lamp: V(0, h - 0.06, -0.12), k: 1.15 }; };

  // 冷凍庫、烤箱、衣櫃裡面：原點在開口正下方，+z 往外
  const shell = (w, h, d, c) => [[box(w, h, 0.01), c, 0, h / 2, -d], [box(0.01, h, d), c, -w / 2, h / 2, -d / 2], [box(0.01, h, d), c, w / 2, h / 2, -d / 2], [box(w, 0.012, d), c, 0, 0.004, -d / 2], [box(w, 0.012, d), c, 0, h, -d / 2]];
  const freezer = (w, h) => ({ g: paint([...shell(w, h, 0.5, '#e6f3f7'), [box(w, 0.014, 0.44), '#bcd9dc', 0, h * 0.5, -0.28], [box(0.16, 0.1, 0.14), '#f0a6b8', -0.16, 0.06, -0.2], [box(0.17, 0.02, 0.15), '#fff6f0', -0.16, 0.12, -0.2], [box(0.12, 0.13, 0.12), '#8fc6d8', 0.05, 0.075, -0.22], [ball(0.05), '#9fd0a0', 0.18, 0.06, -0.2], [can(0.04, 0.1), '#c9a06a', -0.12, h * 0.5 + 0.06, -0.22], [ball(0.045), '#fbeedd', -0.12, h * 0.5 + 0.13, -0.22], [box(0.14, 0.05, 0.12), '#f4c64e', 0.1, h * 0.5 + 0.035, -0.24]]), lamp: V(0, h - 0.05, -0.12), k: 1.1, cold: 1 });
  const oven = (w, h) => ({ g: paint([...shell(w, h, 0.42, '#5b4636'), ...[-0.18, -0.12, -0.06, 0, 0.06, 0.12, 0.18].map((x) => [box(0.008, 0.008, 0.36), '#c9ccd4', x, h * 0.36, -0.22]), [box(w - 0.04, 0.02, 0.02), '#ff7a2e', 0, 0.03, -0.36, 1.6], [box(w - 0.04, 0.02, 0.02), '#ff7a2e', 0, h - 0.03, -0.36, 1.6]]), lamp: V(0, h - 0.05, -0.1), k: 0.6, cold: 0, glow: 0.9, more: { // 烤什麼就看到什麼
    草莓蛋糕: paint([[can(0.11, 0.07), '#fbe3b4', 0, h * 0.36 + 0.04, -0.2], [can(0.112, 0.02), '#d99a52', 0, h * 0.36 + 0.085, -0.2]]),
    布丁: paint([-0.11, 0.02, 0.15].flatMap((x, i) => { const z = -0.17 - (i % 2) * 0.08; return [[can(0.05, 0.065, 0.04), '#f6cf6b', x, h * 0.36 + 0.038, z], [can(0.041, 0.016, 0.037), '#8a4a1e', x, h * 0.36 + 0.078, z]]; })),
    餅乾: paint([[box(w - 0.1, 0.01, 0.3), '#8f8a84', 0, h * 0.36 + 0.008, -0.22], ...[-0.14, -0.045, 0.05, 0.145].flatMap((x, i) => [-0.13, -0.24].flatMap((z) => [[can(0.036, 0.016), '#d9a05b', x, h * 0.36 + 0.022, z], [ball(0.007), '#5a3420', x + 0.012, h * 0.36 + 0.031, z + 0.01], [ball(0.007), '#5a3420', x - 0.012, h * 0.36 + 0.031, z - (i % 2) * 0.012]]))]) } });
  const closet = (w, h) => ({ g: paint([...shell(w, h, 0.5, '#b98a5c'), [box(w, 0.025, 0.025), '#7a4b2b', 0, h - 0.1, -0.24], ...[[-0.34, '#33407e', 0.86], [-0.23, '#e2688a', 0.74], [-0.12, '#f8f4ef', 0.9], [0, '#8a5a9c', 0.8], [0.12, '#69a35c', 0.7], [0.23, '#f2a93b', 0.88], [0.34, '#5b8bcb', 0.76]].flatMap(([x, c, l]) => [[box(0.075, l * 0.42, 0.24), c, x, h - 0.13 - l * 0.21, -0.27], [new THREE.CylinderGeometry(0.036, 0.062, l * 0.58, 12), c, x, h - 0.13 - l * 0.71, -0.24]]), [box(0.2, 0.08, 0.16), '#c8573f', 0.3, 0.05, -0.36], [box(0.16, 0.1, 0.14), '#d8c39c', -0.32, 0.06, -0.36]]), lamp: V(0, h - 0.2, 0.3), k: 0.55, cold: 0 });

  // face：門面朝哪邊；leaves：會轉的幾塊（名字、轉軸、繞哪個方向、轉多少）
  function add(name, { root: rootName = name, face, inside, leaves, speed, back, out = false }) {
    const root = find(rootName), xs = face.x ? 0 : 2, common = { ...U, lo: { value: V(9, 9, 9) }, hi: { value: V(-9, -9, -9) }, nrm: { value: face }, holeLo: { value: V() }, holeHi: { value: V() } }, scene = new THREE.Scene(), hole = new THREE.Box3(), made = [];
    for (const q of leaves) {
      const parts = []; root?.traverse((o) => { if (o.isMesh && o.name.startsWith(q.name)) parts.push(o); }); if (!parts.length) return;
      const boxes = parts.map((o) => new THREE.Box3().setFromObject(o)), slab = boxes.reduce((a, b) => (b.getSize(V()).length() > a.getSize(V()).length() ? b : a)), mid = slab.getCenter(V()); for (const b of boxes) { common.lo.value.min(b.min); common.hi.value.max(b.max); } hole.union(slab);
      const g = mergeGeometries(parts.map((o) => { const n = o.geometry.clone().toNonIndexed(), p = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const s = n.attributes[k], a = new Float32Array(s.count * 3); for (let i = 0; i < s.count; i++) a.set([s.getX(i), s.getY(i), s.getZ(i)], i * 3); p.setAttribute(k, new THREE.BufferAttribute(a, 3)); } return p.applyMatrix4(o.matrixWorld); }));
      const leaf = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { ...common, turn: { value: new THREE.Matrix4() }, open: { value: 0 }, mid: { value: mid.clone().addScaledVector(face, 0.03) }, inner: { value: new THREE.Color(back) }, face: { value: face } },
        vertexShader: 'uniform mat4 turn; varying vec3 vW, vP, vN; void main(){ vP = position; vN = normal; vec4 w = turn * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: `${HEAD} uniform mat4 vp; uniform sampler2D lit; uniform float n, open, power; uniform vec3 mid, inner, face; varying vec3 vP, vN;
          vec3 shot(vec3 p) { vec4 c = vp * vec4(p, 1.0); return texture2D(lit, clamp(c.xy / c.w * 0.5 + 0.5, 0.002, 0.998)).rgb / n; }
          void main() { behind(); ${out ? 'through();' : ''} float f = dot(vN, face); vec4 c = vp * vec4(vP, 1.0); vec2 e = abs(c.xy / c.w); vec3 base = shot(mid);
            vec3 col = f > 0.2 ? mix(shot(vP), base, smoothstep(0.96, 1.0, max(e.x, e.y))) : f < -0.6 ? inner * power * 0.85 : base * 0.6; gl_FragColor = vec4(col * (1.0 - ${out ? '0.5' : '0.3'} * open), 1.0); }` }));
      // 門把凸出門板外的那一點點，還留在靜止畫面上：用旁邊的顏色蓋掉
      const knobs = parts.map((o, i) => [o, boxes[i]]).filter(([, b]) => b.getSize(V()).length() < 0.5);
      if (knobs.length) { const ghost = new THREE.Mesh(mergeGeometries(knobs.map(([o, b]) => { const c = b.getCenter(V()), s = o.geometry.clone().toNonIndexed().attributes.position, a = new Float32Array(s.count * 3), v = V(); for (let i = 0; i < s.count; i++) { v.fromBufferAttribute(s, i).applyMatrix4(o.matrixWorld).sub(c).multiplyScalar(1.35).add(c); a.set([v.x, v.y, v.z], i * 3); } return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(a, 3)); })), new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: common, vertexShader: 'varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
        fragmentShader: `${HEAD} uniform mat4 vp; uniform sampler2D lit; uniform float n; void main() { behind(); vec3 d = vW - eye; float t = dot(holeLo - eye, nrm) / dot(d, nrm); vec3 q = eye + d * t; if (all(greaterThan(q, holeLo - abs(nrm))) && all(lessThan(q, holeHi + abs(nrm)))) discard; vec4 c = vp * vec4(vW + vec3(0.0, 0.16, 0.0), 1.0); gl_FragColor = vec4(texture2D(lit, clamp(c.xy / c.w * 0.5 + 0.5, 0.002, 0.998)).rgb / n, 1.0); }` })); ghost.frustumCulled = false; scene.add(ghost); }
      leaf.frustumCulled = false; scene.add(leaf); made.push({ leaf, pivot: q.hinge(slab), axis: q.axis || 'y', max: q.max });
    }
    const far = out ? (face.x < 0 ? hole.min.x : face.x > 0 ? hole.max.x : hole.max.z) : xs ? hole.min.z : hole.min.x, mid = hole.getCenter(V()); common.holeLo.value.copy(hole.min).setComponent(xs, far); common.holeHi.value.copy(hole.max).setComponent(xs, far);
    const room = inside(hole.max.x - hole.min.x - (xs ? 0.04 : 0), hole.max.y - hole.min.y - 0.04), rear = new THREE.Mesh(room.g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, uniforms: { ...common, lamp: { value: room.lamp }, k: { value: room.k }, cold: { value: room.cold || 0 }, least: { value: room.glow || 0 } },
      vertexShader: 'attribute vec4 tone; uniform vec3 lamp; varying vec3 vW, vN, vL; varying vec4 vC; void main(){ vC = tone; vN = normal; vL = lamp - position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `${HEAD} uniform float power, k, cold, least; varying vec3 vN, vL; varying vec4 vC; void main() { behind(); through(); float d = length(vL), l = abs(dot(normalize(vN), vL / d)); vec3 c = vC.rgb * (0.32 + (0.35 + 0.65 * l) * k / (0.55 + d * d)) * mix(vec3(1.0, 0.82, 0.6), vec3(1.0, 1.0, 0.95), cold); gl_FragColor = vec4((c + vC.rgb * vC.a) * max(least, mix(power, max(power, 0.55), cold)), 1.0); }` }));
    if (out) { rear.rotation.y = face.x < 0 ? 0 : face.x > 0 ? Math.PI : Math.PI / 2; rear.position.copy(face.x < 0 ? V(hole.max.x + 0.002, 0, mid.z) : face.x > 0 ? V(hole.min.x - 0.002, 0, mid.z) : V(mid.x, 0, hole.min.z - 0.002)); } else rear.position.copy(V(mid.x, hole.min.y + 0.02, hole.min.z - 0.002)); rear.frustumCulled = false; scene.add(rear); const more = Object.fromEntries(Object.entries(room.more || {}).map(([n, g]) => { const m = new THREE.Mesh(g, rear.material); m.position.copy(rear.position); m.frustumCulled = false; m.visible = false; scene.add(m); return [n, m]; })); list[name] = { more, scene, leaves: made, rear, mid, slab: hole, speed, k: 0, want: 0 };
  }
  const front = V(0, 0, 1), right = (b) => V(b.max.x, 0, b.min.z), left = (b) => V(b.min.x, 0, b.min.z);
  const WAY = { r: { face: V(-1, 0, 0), hinge: (b) => V(b.max.x, 0, b.max.z), max: -1.45 }, l: { face: V(1, 0, 0), hinge: (b) => V(b.min.x, 0, b.max.z), max: 1.45 }, b: { face: V(0, 0, 1), hinge: (b) => V(b.min.x, 0, b.min.z), max: 1.45 } };
  for (const q of gates || [{ name: '門', s: 'r', to: '', c: '#2f5a66' }]) if (q.s !== 'f') add(q.name, { face: WAY[q.s].face, out: true, inside: q.up ? () => stairs(q.up, q.wall || '#e6d9bd') : q.to ? () => beyond(q.wall || '#e6d9bd') : hall, leaves: [{ name: '門板', hinge: WAY[q.s].hinge, max: WAY[q.s].max }], speed: 1.9, back: q.c });
  add('冰箱', { face: front, inside: (w, h) => ({ ...inside(w, h), cold: 1 }), leaves: [{ name: '冰箱門板', hinge: right, max: 1.62 }], speed: 2.1, back: '#f4f7f5' });
  add('冷凍庫', { root: '冰箱', face: front, inside: freezer, leaves: [{ name: '冰箱上門板', hinge: right, max: 1.62 }], speed: 2.4, back: '#f4f7f5' });
  add('烤箱', { root: '爐子', face: front, inside: oven, leaves: [{ name: '烤箱門板', hinge: (b) => V(0, b.min.y, b.min.z), axis: 'x', max: 1.45 }], speed: 1.8, back: '#6b7080' });
  add('衣櫃', { face: front, inside: closet, leaves: [{ name: '衣櫃左門板', hinge: left, max: -1.75 }, { name: '衣櫃右門板', hinge: right, max: 1.75 }], speed: 2.2, back: '#e9dcc4' });

  const POWER = { day: 0.62, dusk: 0.5, evening: 0.55, late: 0.16, dark: 0.07 }, turn = new THREE.Matrix4();
  function step(dt, shut) { for (const [name, d] of Object.entries(list)) { if (d.k === d.want) continue; d.k = d.want > d.k ? Math.min(d.want, d.k + dt * d.speed) : Math.max(d.want, d.k - dt * d.speed); if (d.k === 0) shut?.(name); } }
  function draw(view) { // 有門開著才畫，平常完全不花力氣
    const on = Object.values(list).filter((d) => d.k > 0); if (!on.length) return false; const w = view.lit.width * 2, h = view.lit.height * 2; if (target.width !== w || target.height !== h) target.setSize(w, h);
    U.inv.value = view.inv; U.vp.value = view.vp; U.eye.value.copy(view.cam.position); U.dep.value = view.depth.depthTexture; U.lit.value = view.lit.texture; U.n.value = view.n; U.size.value.set(w, h); U.power.value = POWER[look()] ?? 0.6;
    renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.clear(); renderer.autoClear = false;
    for (const d of on) { const e = d.k * d.k * (3 - 2 * d.k); for (const q of d.leaves) { const m = q.leaf.material.uniforms, p = q.pivot; m.open.value = e; m.turn.value.makeTranslation(p.x, p.y, p.z).multiply(q.axis === 'x' ? turn.makeRotationX(e * q.max) : turn.makeRotationY(e * q.max)).multiply(turn.clone().makeTranslation(-p.x, -p.y, -p.z)); } renderer.render(d.scene, view.cam); }
    renderer.autoClear = true; return true;
  }
  return { list, step, draw, target };
}

// ---------- 鏡子 ----------
// 房間的倒影在疊光影時順便算；她的倒影每一刻另外畫，所以她一動鏡子裡也會動
export const MIRRORS = 3; // 一間最多幾面會照的，再多顯示卡會累
export function findMirrors(scene) { const l = []; scene.traverse((q) => { if (q.isMesh && q.userData.kind === 'mirror') l.push(q); }); return l.map(measure).filter((q) => Math.abs(q.n.y) < 0.7).sort((a, b) => b.a * b.h - a.a * a.h).slice(0, MIRRORS); }
function measure(o) {
  const n = V(), b = V(), p = o.geometry.attributes.position, m = o.geometry.attributes.normal; for (let i = 0; i < p.count; i++) n.add(b.fromBufferAttribute(m, i)); n.transformDirection(o.matrixWorld);
  const box3 = new THREE.Box3().setFromObject(o), c = box3.getCenter(V()); if (!o.userData.front && n.dot(V(0, c.y, -2.2).sub(c)) < 0) n.negate(); const u = V(n.z, 0, -n.x).normalize(), v = V().crossVectors(n, u).normalize(); if (v.y < 0) v.negate(); let a = 0, h = 0; for (let i = 0; i < p.count; i++) { b.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).sub(c); a = Math.max(a, Math.abs(b.dot(u))); h = Math.max(h, Math.abs(b.dot(v))); }
  return { mesh: o, c, n, u, v, a, h, flat: p.count === 4 ? 1 : 0 };
}
export function makeReflection(renderer, stage, mirror, tint, all = [mirror], N = 640) {
  const mesh = mirror.mesh, rt = new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType }), cam = new THREE.PerspectiveCamera(), plane = new THREE.Plane(), q = new THREE.Vector4(), clip = new THREE.Vector4(), UM = mesh.material.uniforms; hide = (v) => { for (const q of all) q.mesh.visible = v; }; cam.matrixAutoUpdate = false; UM.map.value = rt.texture;
  // 房間朝你的這一面沒有牆，鏡子會照到一片黑，所以只在鏡子裡補一面牆
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.3), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); wall.position.set(0, 1.65, 0.02); wall.visible = false; stage.add(wall);
  const flip = new THREE.Matrix4().set(1 - 2 * mirror.n.x ** 2, -2 * mirror.n.x * mirror.n.y, -2 * mirror.n.x * mirror.n.z, 2 * mirror.c.dot(mirror.n) * mirror.n.x, -2 * mirror.n.x * mirror.n.y, 1 - 2 * mirror.n.y ** 2, -2 * mirror.n.y * mirror.n.z, 2 * mirror.c.dot(mirror.n) * mirror.n.y, -2 * mirror.n.x * mirror.n.z, -2 * mirror.n.y * mirror.n.z, 1 - 2 * mirror.n.z ** 2, 2 * mirror.c.dot(mirror.n) * mirror.n.z, 0, 0, 0, 1), mx = new THREE.Matrix4().makeScale(-1, 1, 1);
  const sees = (view) => { const d = mirror.c.clone().sub(view.cam.position); if (d.dot(mirror.n) >= 0) return false; const f = new THREE.Frustum().setFromProjectionMatrix(view.vp); return f.intersectsSphere(new THREE.Sphere(mirror.c, mirror.h)); };
  function shoot(from) { // from：這一次疊加用的鏡頭
    cam.matrixWorld.copy(flip).multiply(from.matrixWorld).multiply(mx); cam.matrix.copy(cam.matrixWorld); cam.matrixWorld.decompose(cam.position, cam.quaternion, cam.scale); cam.matrixWorldAutoUpdate = false; cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.projectionMatrix.copy(from.projectionMatrix); cam.projectionMatrix.elements[8] *= -1;
    plane.setFromNormalAndCoplanarPoint(mirror.n, mirror.c.clone().addScaledVector(mirror.n, 0.004)).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const e = cam.projectionMatrix.elements; // 鏡子後面的東西不能擋住
    UM.view.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse); q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    wall.material.color.setRGB(...tint()); hide(false); wall.visible = true; renderer.setRenderTarget(rt); renderer.render(stage, cam); hide(true); wall.visible = false;
  }
  // 你丟進來的東西：從鏡子的角度再畫一次
  const flat = new THREE.WebGLRenderTarget(N, N, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(N, N, THREE.FloatType) }), layer = new THREE.WebGLRenderTarget(N, N), still = { inv: null };
  function settle(view) { // 換鏡頭時先記下鏡子裡家具的遠近，東西才會被擋住
    shoot(view.cam); hide(false); renderer.setRenderTarget(flat); renderer.render(stage, cam); hide(true); view.look ||= new Map(); view.look.set(mirror, { m: cam.matrixWorld.clone(), inv: cam.matrixWorldInverse.clone(), p: cam.projectionMatrix.clone(), vp: UM.view.value.clone(), depth: null }); still.of = view.look;
  }
  function objects(view, things, U) { // 回傳這一層的圖；沒有東西就是 null
    if (!things.list.length) return null; if (!view.look?.has(mirror) || still.of !== view.look) settle(view); const q = view.look.get(mirror); cam.matrixWorld.copy(q.m); cam.matrixWorldInverse.copy(q.inv); cam.projectionMatrix.copy(q.p); cam.projectionMatrixInverse.copy(q.p).invert(); cam.matrixWorld.decompose(cam.position, cam.quaternion, cam.scale); cam.lens = 0;
    const old = [U.dep.value, U.px.value.clone(), U.eye.value.clone(), U.feet.value.clone()]; U.dep.value = flat.depthTexture; U.px.value.set(N, N); U.eye.value.copy(cam.position); U.feet.value.set(0, -50, 0); renderer.setRenderTarget(layer); renderer.setClearColor(0, 0); renderer.clear(); things.mirror(cam); U.dep.value = old[0]; U.px.value.copy(old[1]); U.eye.value.copy(old[2]); U.feet.value.copy(old[3]); return { map: layer.texture, vp: q.vp };
  }
  return { sees, shoot, settle, objects };
}
