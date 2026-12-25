// 把 assets/fish 裡的零件圖組成大肥魚。圖怎麼畫都可以，這裡只負責擺位置和動起來。
// 座標：畫布 1000 x 1120，腳底在 y = 1072；每張圖原本的位置寫在 parts.json
const { sin, cos, abs, max, min, PI } = Math;

export function drawFish(g, art, s) { // art[名字] = { img, box: [x, y, 寬, 高] }
  const { lid = 0.45, mouth = 'flat', squash = 0, tilt = 0, sway = 0, chew = 0, tail = 0, food = null, look = 0, brow = 0, sit = 0, lie = 0, walk = 0, step = 0, turn: face = 0, back = false,
    blanket = 0, zzz = -1, kick = 0, hands = [[446, 718], [554, 718]], foodAt = null, eyes = '', puff = 0, hairX = 0, hairY = 0, ear = 0, ahoge = 0, nod = 0, lean = 0, sign = '', float = null, hold = null, reach = [1, 1], drops = null, roll = 0, ground = false, front = false, side = 0, also = null, behind = null, tuck = 0 } = s; // hold：手上的東西；reach：手伸向鏡頭有多近
  const dy = sit * 84 * (1 - lie);
  const put = (name, dx = 0, y = 0) => { const p = art[name]; if (p) g.drawImage(p.img, p.box[0] + dx, p.box[1] + y, p.box[2], p.box[3]); };
  const at = (f) => { g.save(); f(); g.restore(); };
  const spin = (x, y, a) => { g.translate(x, y); g.rotate(a); g.translate(-x, -y); };
  const grow = (x, y, a, b) => { g.translate(x, y); g.scale(a, b); g.translate(-x, -y); };
  const mirror = (x = 500) => grow(x, 0, -1, 1);

  // 頭髮：切成一條一條，越下面甩得越多
  const strand = (name, extra) => {
    const { img, box: [x, y, w, h] } = art[name], ky = img.height / h, N = 10;
    for (let a = 0; a < h; a += N) { const d = min(N, h - a), q = max(0, (y + a - 400) / 540), q2 = max(0, (y + a + d - 400) / 540), top = y + a + hairY * q, low = y + a + d + hairY * q2; g.drawImage(img, 0, a * ky, img.width, d * ky, x + hairX * q * q + extra * q * q, top, w, low - top + 0.8); }
  };
  const hair = () => { strand('hair_left', sway * 10); strand('hair_right', sway * 14); if (!back) put('hair_middle'); };
  const tailF = () => at(() => { g.translate(0, -58 * sit); if (face < -0.3) mirror(); spin(400, 930, tail); put('tail'); });
  const feet = () => at(() => {
    g.translate(0, -dy);
    if (sit >= 0.5) for (const m of [-1, 1]) at(() => { const y = kick ? sin(kick + m) * 5 : 0; g.translate(m * 82, y); spin(500, 1026, m * 0.16); put('foot_sit'); });
    else for (const [name, p] of [['foot_left', 0], ['foot_right', PI]]) put(name, face * cos(step + p) * 50 * walk, -max(0, sin(step + p)) * 40 * walk);
  });

  // 手臂：一張直的袖子圖，沿著「肩膀 → 手肘 → 手」的曲線彎
  const limb = (m, [hx, hy], x0 = 0) => { // x0：側面時兩隻手都從身體中間出來
    const o = m ? 1 : -1, sx = x0 || 500 + o * 62 + face * 10, sy = 678, L = Math.hypot(hx - sx, hy - sy) || 1, bend = max(0, 1 - L / 230) * 62 + 10, mx = (sx + hx) / 2 + o * bend, my = (sy + hy) / 2 + bend * 0.5;
    const pts = [[sx, sy, 0]]; for (let i = 1; i <= 24; i++) { const t = i / 24, a = 1 - t, x = a * a * sx + 2 * a * t * mx + t * t * hx, y = a * a * sy + 2 * a * t * my + t * t * hy, p = pts[i - 1]; pts.push([x, y, p[2] + Math.hypot(x - p[0], y - p[1])]); }
    const P = pts[24][2], where = (d) => { let i = 1; while (i < 24 && pts[i][2] < d) i++; const a = pts[i - 1], b = pts[i], k = (d - a[2]) / (b[2] - a[2] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
    at(() => { g.translate(hx, hy); g.scale(reach[m], reach[m]); g.translate(-500, -500); put('hand'); });
    const { img, box: [bx, by, bw, bh] } = art.arm, k = img.width / bw, end = P - 14, cuff = 36, cap = 134 - bx, mid = max(4, end - cuff), N = 5;
    const strip = (from, to, a, b) => { const n = Math.ceil((to - from) / N); for (let i = 0; i < n; i++) { const d0 = from + ((to - from) * i) / n, d1 = from + ((to - from) * (i + 1)) / n, u0 = a + ((b - a) * i) / n, u1 = a + ((b - a) * (i + 1)) / n, [x, y, r] = where((d0 + d1) / 2); at(() => { g.translate(x, y); g.rotate(r); g.drawImage(img, u0 * k, 0, max(0.5, (u1 - u0) * k), img.height, -(d1 - d0) / 2 - 0.7, by - 100, d1 - d0 + 1.4, bh); }); } };
    strip(-cap, 0, 0, cap); strip(0, mid, cap, bw - cuff - 2); { const [x, y, r] = where(max(0, end - 12)); at(() => { g.translate(x, y); g.rotate(r); g.drawImage(img, (bw - cuff) * k, 0, cuff * k, img.height, 12 - cuff + 2, by - 100, cuff, bh); }); } // 袖口不彎
  };
  const carry = () => at(() => { const { img, size, x, y, rot = 0, flip } = hold, k = size / max(img.width, img.height); g.translate(x, y); g.rotate(rot); if (flip) g.scale(-1, 1); g.drawImage(img, (-img.width * k) / 2, (-img.height * k) / 2, img.width * k, img.height * k); });
  const layer = ([x, y]) => (hold?.over || (front && y >= 240 && y < 660 && abs(x - 500) < 330) ? 2 : y < 240 ? 1 : y >= 660 ? 0 : abs(x - 500) > 232 ? 1 : 2); // 0 身體前、1 頭後面（舉高）、2 臉前面
  const arms = (n) => { const cover = hold?.cover && n === 2; if (hold && !cover && (hold.over || hold.y < 660 ? 2 : 0) === n) carry(); if (food && foodAt && (foodAt[1] < 660 ? 2 : 0) === n) g.drawImage(food, foodAt[0] - 192, foodAt[1] - 200, 384, 384); for (const m of [0, 1]) if (layer(hands[m]) === n) limb(m, hands[m]); if (cover) { carry(); for (const m of [0, 1]) at(() => { g.translate(...hands[m]); g.scale(reach[m], reach[m]); g.translate(-500, -500); put('hand'); }); } }; // cover：東西蓋在手臂前面，只露出抓著的手

  const head = () => at(() => {
    spin(500, 640, tilt); g.translate(0, -chew * 6 + nod);
    at(() => { spin(500, 200, ahoge); put('ahoge'); });
    for (const m of [0, 1]) at(() => { if (m) mirror(); spin(284, 470, -(0.04 + sway * 0.02 + chew * 0.03 - ear * 0.42)); if (face && m === (face > 0 ? 1 : 0)) grow(300, 0, 1 - abs(face) * 0.5, 1); put('ear'); });
    put('head_back');
    if (back) put('hair_down');
    else {
      at(() => { g.translate(face * 20, 0); grow(500, 600, 1 + chew * 0.022, 1); put(puff > 0.5 ? 'face_puff' : 'face'); });
      at(() => {
        g.translate(face * 50, 0);
        for (const m of [0, 1]) at(() => { // 先畫左眼，右眼鏡射過去
          const cx = 406, cy = 508, top = 458 + lid * 87.5, k = m === (face > 0 ? 1 : 0) ? 1 - abs(face) * 0.24 : 1;
          if (m) mirror(); grow(cx, 0, k, 1);
          if (eyes === 'happy' || eyes === 'squeeze') { put('eye_' + eyes); if (eyes === 'happy') put('brow', 0, -10); return; }
          if (lid < 0.9) at(() => { g.beginPath(); g.rect(cx - 70, top, 140, 140); g.clip(); put('eye', look * (m ? -9 : 9)); if (m) mirror(cx); put('eye_light', look * 9, max(0, top + 20 - (cy - 20))); if (eyes === 'spark') put('eye_star'); });
          if (lid < 0.9) at(() => { const y = top - cy; g.translate(0, y); grow(0, cy, 1, 1 - lid * 0.7); put('lash_open'); }); else put('lash_closed', 0, 16);
          put('brow', 0, -brow * 10);
        });
        put('mouth_' + mouth);
      });
      put('bangs', face * 26);
    }
    if (art.wear?.low && !back) at(() => { g.translate(face * 44, 0); put('wear'); });
    put('headband'); if (!back) put('bow'); if (art.wear && !art.wear.low) put('wear', face * 10);
  });

  // 側面（走路、跑步、跳）：朝右畫，往左時整張鏡射
  const sideways = () => {
    const run = walk, c = cos(step), w = sin(step), swing = run ? 0.62 * c * run : kick ? 0.5 : 0;
    const leg = (a, lift) => at(() => { g.translate(0, -lift); spin(496, 890, a); put('side_foot'); });
    const hx = hold ? 640 : 0, far = behind ? [590, 700] : hold ? [hx + 6, 752] : [505 + 92 * c * run + (kick ? 90 : 0), 790 - 26 * abs(c) * run - (kick ? 190 : 0)], near = hold ? [hx - 40, 762] : [495 - 92 * c * run - (kick ? 70 : 0), 790 - 26 * abs(c) * run - (kick ? 150 : 0)];
    if (behind) prop({ ...behind, x: behind.x - 60 }); at(() => { spin(500, 1072, 0.05 * run + lean * 0.4); at(() => { g.translate(70, -6); spin(400, 930, tail + 0.08 * w); put('tail'); });
      leg(swing * -1, max(0, -w) * 34 * run); strand('side_hair', sway * 10 - 26 * run); limb(1, far, 512); leg(swing, max(0, w) * 34 * run); put('side_skirt'); put('side_apron'); put('side_body');
      at(() => { spin(500, 640, tilt * 0.6 + 0.025 * w * run); g.translate(0, -chew * 6 + nod);
        at(() => { spin(500, 200, ahoge); put('ahoge', -16); }); put('side_head'); put('side_face');
        at(() => { g.translate(262, 0); const cx = 406, cy = 508, top = 458 + lid * 87.5; grow(cx, 0, 0.74, 1);
          if (eyes === 'happy' || eyes === 'squeeze') put('eye_' + eyes); else if (lid < 0.9) { at(() => { g.beginPath(); g.rect(cx - 70, top, 140, 140); g.clip(); put('eye', 7); put('eye_light', 9, max(0, top + 20 - (cy - 20))); if (eyes === 'spark') put('eye_star'); }); at(() => { const y = top - cy; g.translate(0, y); grow(0, cy, 1, 1 - lid * 0.7); put('lash_open'); }); } else put('lash_closed', 0, 16); put('brow', 0, -brow * 10); });
        at(() => { g.translate(182, 4); grow(500, 0, 0.66, 1); put('mouth_' + mouth); });
        put('side_bangs'); put('side_band'); at(() => { g.translate(214, 6); spin(284, 470, -(0.12 + sway * 0.02 - ear * 0.42 + 0.12 * w * run)); put('ear'); }); at(() => { g.translate(146, 2); put('bow'); }); if (art.wear && !art.wear.low) put('wear', -20); });
      limb(0, near, 488); if (hold) at(() => { const { img, size } = hold, k = size / max(img.width, img.height); g.translate(hx - 4, 742); g.drawImage(img, (-img.width * k) / 2, (-img.height * k) / 2, img.width * k, img.height * k); }); });
  };

  const prop = (o) => at(() => { const k = o.size / max(o.img.width, o.img.height); g.translate(o.x, o.y); g.rotate(o.rot || 0); g.drawImage(o.img, (-o.img.width * k) / 2, (-o.img.height * k) / 2, o.img.width * k, o.img.height * k); });
  g.clearRect(0, 0, 1000, 1120); g.imageSmoothingQuality = 'high';
  at(() => {
    if (roll % 1) { const k = 1 - 0.14 * abs(sin(roll * PI)); g.translate(500, 640 + (ground ? abs(sin(roll * 2 * PI)) * 175 + abs(sin(roll * PI)) * 25 : 0)); g.rotate(roll * 2 * PI); g.scale(k, k); g.translate(-500, -640); } // 翻跟斗：整個人繞著肚子轉
    grow(500, 1072, 1 + squash * 0.5, 1 - squash);
    if (side && !lie && sit < 0.3) { g.translate(0, -abs(sin(step)) * 24 * walk); if (side < 0) mirror(); sideways(); return; }
    if (lie) { g.translate(500, 590 + 176 * lie); g.rotate(-lie * 1.53); g.scale(1 - 0.05 * lie, 1 - 0.05 * lie); g.translate(-500, -590); }
    if (walk) { spin(500, 1072, sin(step) * 0.05 * walk); g.translate(0, -abs(sin(step)) * 26 * walk); }
    if (lean) spin(500, 1072, lean);
    g.translate(0, dy);
    if (behind) prop(behind); if (!back) { tailF(); hair(); }
    if (sit < 0.5) feet();
    at(() => { grow(500, 716, 1 + 0.1 * sit, 1 - 0.2 * sit); put('skirt'); }); put('torso', face * 24);
    if (sit >= 0.5) feet();
    arms(0); arms(1); if (back) { arms(2); tailF(); hair(); }
    head();
    if (!back) arms(2);
    if (also?.img) at(() => { const k = also.size / max(also.img.width, also.img.height); g.translate(also.x, also.y); g.rotate(also.rot || 0); g.globalAlpha = also.alpha ?? 1; g.drawImage(also.img, (-also.img.width * k) / 2, (-also.img.height * k) / 2, also.img.width * k, also.img.height * k); });
    if (drops) for (let i = 0; i < 9; i++) { const u = (drops.t * 1.7 + i / 9) % 1; g.fillStyle = '#7fd0f0'; g.strokeStyle = '#2f7fa8'; g.lineWidth = 3; g.globalAlpha = 1 - u * 0.5; g.beginPath(); g.ellipse(drops.x + drops.dir * (u * 130 + (i % 3) * 14), drops.y + u * u * 330, 7, 12, 0, 0, 7); g.fill(); g.stroke(); g.globalAlpha = 1; }
    if (blanket) at(() => { g.globalAlpha = min(1, blanket * 2); put('blanket', 0, (1 - blanket) * 70 - tuck); });
  });

  const mark = (name, x, y, size, alpha = 1) => { const p = art[name]; if (!p) return; const h = size, w = (h * p.box[2]) / p.box[3]; g.globalAlpha = alpha; g.drawImage(p.img, x - w / 2, y - h / 2, w, h); g.globalAlpha = 1; };
  if (sign) mark('mark_alert', 780, 158, 150);
  if (float) for (let i = 0; i < 3; i++) { const u = (float.t * 0.55 + i / 3) % 1, m = i % 2 ? 1 : -1; mark(float.name, 500 + m * (250 + u * 90) + sin(u * 7 + i) * 18, 440 - u * 330, 72 + u * 34, sin(u * PI)); }
  if (zzz >= 0) for (let i = 0; i < 3; i++) { const u = (zzz * 0.32 + i / 3) % 1; mark('mark_sleep', 330 + u * 190 + sin(u * 6) * 14, 380 - u * 300, 52 + u * 56, sin(u * PI)); }
}
