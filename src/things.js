// 客廳裡「之後才放進去」的東西：掉下來、彈兩下、躺在家具上；還有會亮的電視和電腦螢幕。
// 每樣東西是一張圖立在房間裡，跟她用同一套遮擋規則：被家具擋住、跟她互相擋來擋去
import * as THREE from 'three';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const VERT = 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const FRAG = `varying vec2 vUv; varying vec3 vW; uniform sampler2D map, dep, who; uniform vec2 px; uniform vec3 eye, feet, side, tint; uniform float tall, lift, alpha, soft;
void main() {
  float z = texture2D(dep, gl_FragCoord.xy / px).x; if (gl_FragCoord.z > z + 0.00002 + 0.002 * (1.0 - z)) discard;
  vec4 c = texture2D(map, vUv, soft); float a = c.a * alpha;
  vec3 F = feet + vec3(0.0, lift, 0.0), d = vW - eye, nn = cross(side, vec3(0.0, 1.0, 0.0)); float t = dot(F - eye, nn) / dot(d, nn); // 她站在比較前面就擋住
  if (t > 0.0 && t < 1.0) { vec3 r = eye + d * t - F; float u = tall / 980.0; vec2 q = vec2(dot(r, side) / u / 1000.0 + 0.5, (r.y / u + 48.0) / 1120.0); if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) a *= 1.0 - textureLod(who, q, 0.0).a; }
  if (a < 0.003) discard; gl_FragColor = vec4(c.rgb * tint, a);
}`;
const FALL = 0.5, HOPS = [[0.34, 0.15], [0.22, 0.05]], LANDED = FALL + 0.56, SIZE = 0.125;

export function makeThings(renderer, U) {
  const scene = new THREE.Scene(), list = [], plane = new THREE.PlaneGeometry(1, 1), textures = new Map(), extra = [], tint = V(0.93, 0.88, 0.82);
  const material = (map, order) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, uniforms: { dep: U.dep, who: U.who, px: U.px, eye: U.eye, feet: U.feet, side: U.side, tall: U.tall, lift: U.lift, map: { value: map }, tint: { value: tint }, alpha: { value: 1 }, soft: { value: 0 } } });
  const texture = (img) => { if (!textures.has(img)) { const t = new THREE.Texture(img); t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; textures.set(img, t); } return textures.get(img); };
  const blot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, 'rgba(20,8,2,.6)'); k.addColorStop(0.5, 'rgba(20,8,2,.3)'); k.addColorStop(1, 'rgba(20,8,2,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); return texture(c); })();

  function add(give, land, { fall = true, stage = 0, shown = false, from = null } = {}) {
    const it = { give, land: land.clone(), t: fall ? 0 : 9, stage, shown, from: from?.clone(), spin: (list.length % 2 ? 1 : -1) * 5, mesh: new THREE.Mesh(plane, material(texture(give.stages[stage]))), shade: new THREE.Mesh(plane, material(blot)) };
    it.shade.rotation.x = -Math.PI / 2; it.shade.renderOrder = 1; it.mesh.renderOrder = 2; it.mesh.rotation.order = 'YXZ'; scene.add(it.shade, it.mesh); list.push(it); return it;
  }
  const flats = []; // 貼在地上的：水坑、積雪
  function lay(img, at, w, h, turn = 0) { const m = new THREE.Mesh(plane, material(texture(img))); m.rotation.set(-Math.PI / 2, 0, turn); m.scale.set(w, h, 1); m.position.copy(at).add(V(0, 0.003 + flats.length * 0.0006, 0)); m.renderOrder = 0; scene.add(m); flats.push(m); return m; }
  function sweep() { for (const m of flats) { scene.remove(m); m.material.dispose(); } flats.length = 0; }
  const fixed = []; // 花盆這種固定的：不會掉、她不會拿走
  function fix(img, land, size) { const it = { give: { img, size, stages: [img] }, land: land.clone(), stage: 0, t: 99, spin: 0, mesh: new THREE.Mesh(plane, material(texture(img))), shade: new THREE.Mesh(plane, material(blot)) }; it.shade.rotation.x = -Math.PI / 2; it.shade.renderOrder = 1; it.mesh.renderOrder = 2; it.mesh.rotation.order = 'YXZ'; scene.add(it.shade, it.mesh); fixed.push(it); return it; }
  function unfix(it) { const i = fixed.indexOf(it); if (i < 0) return; fixed.splice(i, 1); scene.remove(it.mesh, it.shade); it.mesh.material.dispose(); it.shade.material.dispose(); textures.get(it.give.img)?.dispose(); textures.delete(it.give.img); }
  function remove(it) { const i = list.indexOf(it); if (i < 0) return; list.splice(i, 1); scene.remove(it.mesh, it.shade); it.mesh.material.dispose(); it.shade.material.dispose(); const img = it.give.stages[it.stage]; if (it.give.mine && !list.some((q) => q.give === it.give)) { textures.get(img)?.dispose(); textures.delete(img); } }
  function flutter(img, path, life) { // 會飛的東西：位置由 path(秒數) 決定，時間到就飛走
    const it = { img, path, life, t: 0, mesh: new THREE.Mesh(plane, material(texture(img))) }; it.mesh.renderOrder = 3; it.mesh.rotation.order = 'YXZ'; scene.add(it.mesh); extra.push(it);
  }
  function fly(img, path, life, size = 0.12, spin = 6) { // 球、泡泡：size 可以是固定大小或 (秒數) => 大小
    const it = { img, path, life, t: 0, size: typeof size === 'function' ? size : () => size, spin, mesh: new THREE.Mesh(plane, material(texture(img))) }; it.mesh.renderOrder = 3; it.mesh.rotation.order = 'YXZ'; it.mesh.position.copy(path(0)); it.mesh.scale.setScalar(it.size(0)); scene.add(it.mesh); extra.push(it);
    return { at: () => it.mesh.position, stop: () => { it.life = 0; } };
  }
  const landed = (it) => it.t >= LANDED;
  function step(dt, thud) {
    for (const it of [...extra]) { it.t += dt; if (it.t > it.life) { extra.splice(extra.indexOf(it), 1); scene.remove(it.mesh); it.mesh.material.dispose(); continue; } it.mesh.position.copy(it.path(it.t)); if (it.size) { it.mesh.scale.setScalar(it.size(it.t)); it.mesh.rotation.z = it.t * it.spin; it.mesh.material.uniforms.alpha.value = it.spin ? 1 : Math.min(1, it.t * 5, (it.life - it.t) * 6); continue; } it.mesh.scale.set(0.085 * (0.25 + 0.75 * Math.abs(Math.cos(it.t * 13))), 0.068, 1); it.mesh.rotation.z = 0.15 * Math.sin(it.t * 4); it.mesh.material.uniforms.alpha.value = Math.min(1, it.t * 2, (it.life - it.t) * 2); }
    for (const it of [...list, ...fixed]) {
      const before = it.t; it.t += dt; let y = 0, back = 0, side = 0, t = it.t; if (before < FALL && t >= FALL) thud?.();
      if (t < FALL) { const u = t / FALL; y = it.from ? (it.from.y - it.land.y) * (1 - u) + 1.1 * u * (1 - u) : 1.25 * (1 - u * u); back = it.from ? (it.from.z - it.land.z) * (1 - u) : 0.55 * (1 - u); side = it.from ? (it.from.x - it.land.x) * (1 - u) : 0; } else { t -= FALL; for (const [d, h] of HOPS) { if (t < d) { y = h * 4 * (t / d) * (1 - t / d); break; } t -= d; } }
      const img = it.give.img, k = it.give.size || SIZE, w = k * Math.min(1, img.width / img.height), h = k * Math.min(1, img.height / img.width);
      it.mesh.scale.set(w, h, 1); it.mesh.position.set(it.land.x + side, it.land.y + y + h / 2, it.land.z + back); it.mesh.rotation.z = it.t < LANDED ? it.spin * (1 - it.t / LANDED) ** 2 : 0;
      it.shade.position.copy(it.land).add(V(0, 0.004, 0)); it.shade.scale.setScalar(w * (1.25 + y)); it.shade.material.uniforms.alpha.value = 1 / (1 + y * 5);
    }
  }
  // 螢幕：找出家具裡叫「螢幕」的那一面，貼上會動的畫面
  const screens = {};
  function screen(name, root, paint) {
    let m = null; root?.traverse((o) => { if (o.isMesh && o.material.name.startsWith('螢幕')) m = o; }); if (!m) return null;
    m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, c = b.getCenter(V()), s = b.getSize(V()).multiply(m.getWorldScale(V())), axes = ['x', 'y', 'z'], thin = axes.reduce((a, k) => (s[k] < s[a] ? k : a)), dir = V().setComponent(axes.indexOf(thin), 1).transformDirection(m.matrixWorld), mid = c.clone().applyMatrix4(m.matrixWorld);
    if (dir.dot(V(0, 1, -2).sub(mid)) < 0) dir.negate(); dir.y = 0; dir.normalize(); const [a, d] = axes.filter((k) => k !== thin).map((k) => [V().setComponent(axes.indexOf(k), 1).transformDirection(m.matrixWorld), s[k]]).sort((p, q) => Math.abs(p[0].y) - Math.abs(q[0].y));
    const cv = document.createElement('canvas'); cv.width = 384; cv.height = 216; const tx = new THREE.CanvasTexture(cv); tx.minFilter = THREE.LinearMipmapLinearFilter; tx.anisotropy = 4;
    const q = new THREE.Mesh(plane, material(tx)); q.material.uniforms.tint.value = V(1, 1, 1); q.scale.set(a[1] * 0.96, d[1] * 0.94, 1); q.position.copy(mid).addScaledVector(dir, s[thin] / 2 + 0.006); q.rotation.y = Math.atan2(dir.x, dir.z); q.visible = false; q.renderOrder = 0; scene.add(q);
    return (screens[name] = { mid, dir, mesh: q, on: 0, g: cv.getContext('2d'), tx, paint, at: -1 });
  }
  function draw(cam, T, dt, now) {
    if (!list.length && !fixed.length && !flats.length && !extra.length && !now && Object.values(screens).every((s) => s.on < 0.01)) return;
    for (const [n, s] of Object.entries(screens)) { s.on += ((n === now ? 1 : 0) - s.on) * Math.min(1, dt * 7); s.mesh.visible = s.on > 0.01; s.mesh.material.uniforms.alpha.value = s.on; if (s.mesh.visible && Math.abs(T - s.at) > 0.06) { s.at = T; s.paint(s.g, T); s.tx.needsUpdate = true; } s.mesh.material.uniforms.soft.value = cam.lens > 0.01 ? Math.min(2, Math.abs(cam.position.distanceTo(s.mid) - cam.focus) * 1.6) : 0; }
    for (const it of extra) it.mesh.rotation.y = Math.atan2(cam.position.x - it.mesh.position.x, cam.position.z - it.mesh.position.z);
    for (const it of [...list, ...fixed]) { it.mesh.rotation.y = Math.atan2(cam.position.x - it.land.x, cam.position.z - it.land.z); it.mesh.material.uniforms.soft.value = cam.lens > 0.01 ? Math.min(3, Math.abs(cam.position.distanceTo(it.land) - cam.focus) * 3) : 0; }
    renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(scene, cam); renderer.autoClear = true;
  }
  function mirror(cam) { // 鏡子裡：畫面由呼叫的人準備好
    for (const it of list) it.mesh.rotation.y = Math.atan2(cam.position.x - it.land.x, cam.position.z - it.land.z); const hid = Object.values(screens).filter((s) => s.mesh.visible); for (const s of hid) s.mesh.visible = false; for (const it of extra) it.mesh.visible = false; renderer.autoClear = false; renderer.render(scene, cam); renderer.autoClear = true; for (const s of hid) s.mesh.visible = true; for (const it of extra) it.mesh.visible = true;
  }
  return { mirror, tint, list, lay, sweep, fix, unfix, add, flutter, fly, remove, step, draw, screen, screens, landed };
}

// 電視演的：海底卡通
export function paintSea(g, t) {
  const k = g.createLinearGradient(0, 0, 0, 216); k.addColorStop(0, '#6fd0ea'); k.addColorStop(1, '#2a62ad'); g.fillStyle = k; g.fillRect(0, 0, 384, 216);
  g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 4; i++) { const x = 40 + i * 100 + Math.sin(t * 0.6 + i) * 18; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 34, 0); g.lineTo(x - 30, 216); g.lineTo(x - 90, 216); g.fill(); }
  g.fillStyle = '#f2d59a'; g.beginPath(); g.moveTo(0, 190); g.quadraticCurveTo(110, 168, 210, 190); g.quadraticCurveTo(300, 206, 384, 182); g.lineTo(384, 216); g.lineTo(0, 216); g.fill();
  g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = '#3e9a72'; for (const x of [38, 58, 338]) { g.beginPath(); g.moveTo(x, 200); g.quadraticCurveTo(x + Math.sin(t * 2 + x) * 16, 165, x + Math.sin(t * 2 + x) * 10, 132); g.stroke(); }
  const fish = (x, y, r, c, f, eye = 3) => { g.save(); g.translate(x, y); g.scale(f, 1); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, r, r * 0.62, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(-r * 0.8, 0); g.lineTo(-r * 1.55, -r * 0.55 + Math.sin(t * 12) * r * 0.12); g.lineTo(-r * 1.55, r * 0.55 - Math.sin(t * 12) * r * 0.12); g.fill(); g.fillStyle = '#1d2750'; g.beginPath(); g.arc(r * 0.5, -r * 0.1, eye, 0, 7); g.fill(); g.restore(); };
  const w = ((t * 34) % 560) - 80; fish(w, 92 + Math.sin(t * 1.6) * 10, 52, '#3a56a8', 1, 5); g.fillStyle = '#eef3fb'; g.beginPath(); g.ellipse(w + 8, 110 + Math.sin(t * 1.6) * 10, 36, 13, 0, 0, 7); g.fill();
  for (let i = 0; i < 4; i++) { const u = (t * (46 + i * 9) + i * 130) % 480; fish(432 - u, 46 + i * 36 + Math.sin(t * 3 + i) * 7, 14, ['#f7a23b', '#f27a8a', '#ffe07a', '#f7a23b'][i], -1); }
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { const u = (t * 0.35 + i / 8) % 1; g.beginPath(); g.arc(60 + i * 40 + Math.sin(t * 2 + i) * 6, 200 - u * 210, 3 + (i % 3) * 2, 0, 7); g.stroke(); }
}
// 電腦上的：她在打字，偶爾畫一條魚
export function paintDesk(g, t) {
  g.fillStyle = '#cfe6ef'; g.fillRect(0, 0, 384, 216); g.fillStyle = '#fffdf7'; g.fillRect(26, 22, 332, 172); g.fillStyle = '#3d9a8b'; g.fillRect(26, 22, 332, 22); g.fillStyle = '#fff'; for (const x of [40, 54, 68]) { g.beginPath(); g.arc(x, 33, 4, 0, 7); g.fill(); }
  const n = (t * 9) % 74; g.lineWidth = 7; g.lineCap = 'round'; for (let r = 0; r < 5; r++) { const len = [15, 12, 16, 9, 13][r], k = Math.min(len, Math.max(0, n - [0, 15, 27, 43, 52][r])); if (k < 0.5) continue; g.strokeStyle = r % 2 ? '#8aa3b8' : '#4b5f8f'; g.beginPath(); g.moveTo(46, 66 + r * 25); g.lineTo(46 + k * 12, 66 + r * 25); g.stroke(); }
  if (n > 34) { g.fillStyle = '#4f82cc'; g.beginPath(); g.ellipse(298, 120, 36, 22, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(268, 120); g.lineTo(246, 100); g.lineTo(250, 138); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(315, 114, 4, 0, 7); g.fill(); }
}
