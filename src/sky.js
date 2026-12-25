// 她家窗外的天氣。照日期自己排的，不連網路，跟你那裡的真實天氣無關
export const KINDS = ['晴', '下雨', '打雷', '下雪'], WET = { 下雨: 1, 打雷: 1, 下雪: 2 };
const dice = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
export function forecast(d = new Date()) { // 每三小時換一次。冬天會下雪，夏天會打雷；聖誕節比較容易下雪
  const m = d.getMonth() + 1, day = d.getDate(), slot = `${d.getFullYear()}/${m}/${day}/${Math.floor(d.getHours() / 3)}`, a = dice(slot), b = dice(`${slot}?`), xmas = m === 12 && (day === 24 || day === 25);
  if (a > (xmas ? 0.7 : 0.34)) return '晴'; if (xmas) return '下雪'; if (m === 12 || m <= 2) return b < 0.45 ? '下雪' : '下雨'; return m >= 5 && m <= 9 && b < 0.4 ? '打雷' : '下雨';
}
export const wanted = (t) => { if (/(不要|不想|別|討厭|嗎|？|\?|昨天|剛剛|外面)/.test(t)) return ''; const m = t.match(/(?:想看|想要|來(?:一?點|個|場)?|讓(?:它|天空)|變(?:成)?|可以|快點?|給我看)\s*(?:外面|窗外)?\s*(下雪|下雨|打雷|放晴|出太陽|晴天|雪|雨)/); return m ? { 雪: '下雪', 雨: '下雨', 放晴: '晴', 出太陽: '晴', 晴天: '晴' }[m[1]] || m[1] : ''; };

// 四季：窗外的山和飄的東西會不一樣。春天花瓣、夏天螢火蟲、秋天落葉、冬天山上有雪
export const SEASONS = ['春天', '夏天', '秋天', '冬天'], season = (d = new Date()) => SEASONS[Math.floor(((d.getMonth() + 10) % 12) / 3)];
export const wantSeason = (t) => { if (/(不要|不想|別|討厭|嗎|？|\?|昨天|剛剛|喜歡|最)/.test(t)) return ''; const m = t.match(/(?:想看|想要|來|讓(?:它|窗外|外面)|變(?:成|回)?|可以|快點?|給我看|換(?:成)?)\s*(?:外面|窗外)?(?:的)?\s*(春天|夏天|秋天|冬天|花瓣|櫻花|螢火蟲|落葉|楓葉|紅葉)/); return m ? { 花瓣: '春天', 櫻花: '春天', 螢火蟲: '夏天', 落葉: '秋天', 楓葉: '秋天', 紅葉: '秋天' }[m[1]] || m[1] : ''; };
// 每種天氣把光線改成怎樣：陰天沒有直射的太陽，天空變灰
export function shade(look, name, sky) {
  if (!WET[sky]) return { ...look, fog: [0, 0, 0, 0] }; const snow = sky === '下雪', dark = sky === '打雷', lit = name === 'day' || name === 'dusk', l = { ...look, sun: 0 };
  if (name === 'day') Object.assign(l, { win: dark ? 0.7 : snow ? 1.3 : 1.05, winC: snow ? '#e6eef8' : '#c4d0dc', front: look.front * (dark ? 0.75 : 1), frontC: '#f4ece2', bounce: snow ? 0.95 : 0.7, env: 0.36, lamp: 1.5, sky: snow ? [1.5, 1.6, 1.75] : dark ? [0.5, 0.55, 0.66] : [0.86, 0.94, 1.06], amb: snow ? [0.95, 0.97, 1] : dark ? [0.82, 0.83, 0.88] : [0.9, 0.92, 0.95], fog: snow ? [0.86, 0.9, 0.97, 0.62] : dark ? [0.4, 0.44, 0.54, 0.55] : [0.66, 0.72, 0.8, 0.6] });
  else if (name === 'dusk') Object.assign(l, { win: 0.8, winC: '#b9b6cc', sky: [0.7, 0.62, 0.68], amb: [0.88, 0.84, 0.84], lamp: 2.2, fog: snow ? [0.62, 0.6, 0.72, 0.55] : [0.42, 0.42, 0.52, 0.55] });
  else Object.assign(l, { sky: look.sky.map((v) => v * (snow ? 1.35 : 0.75)), fog: snow ? [0.2, 0.24, 0.36, 0.5] : [0.09, 0.11, 0.18, 0.45] }); l.stars = false; l.lit = lit; return l;
}

// 畫在窗外的雨和雪：只畫在比外牆遠的地方，所以不會下到房間裡
export const GLSL = `uniform float wet, wetK, flash, clock, blur; uniform vec4 fog, sky4; uniform float sea, dark, fire, bk;
float h1(float n) { return fract(sin(n * 91.345) * 47453.5453); }
vec3 seasons(vec3 c, vec3 eye, vec3 d, float far) {
  vec3 p = eye + d * far; float l = dot(c, vec3(0.3, 0.59, 0.11)), gr = smoothstep(0.015, 0.075, c.g - mix(c.r, c.b, 0.5)), spot = 0.5 + 0.3 * sin(p.x * 2.7 + sin(p.y * 4.3) * 2.0) * sin(p.y * 5.1 + sin(p.x * 1.9) * 2.0) + 0.2 * sin(p.x * 9.1 + 1.3 * sin(p.y * 7.0)) * sin(p.y * 8.3 + 1.3 * sin(p.x * 5.0));
  if (sea < 1.5) c = mix(c, vec3(l * 1.16, l * 0.9, l * 0.98), gr * 0.75 * smoothstep(0.46, 0.68, spot)); else if (sea < 2.5) c = mix(c, c * vec3(0.84, 0.97, 0.76), gr); else if (sea < 3.5) c = mix(c, mix(vec3(l * 1.2, l * 0.78, l * 0.42), vec3(l * 1.24, l * 1.0, l * 0.48), spot), gr * 0.85); else c = mix(c, vec3(l * 1.04 + 0.1, l * 1.07 + 0.11, l * 1.1 + 0.14), gr * 0.85);
  if (wet > 0.5) return c; float ang = length(fwidth(d));
  if (sea < 1.5 || (sea > 2.5 && sea < 3.5)) for (int i = 0; i < 3; i++) { float k = float(i), z = bk - 4.8 - k * 0.8, t = (z - eye.z) / d.z; if (t < 0.0 || t > far) continue; vec2 q = (eye + d * t).xy; float n = 2.3 + k * 0.5; vec2 g = vec2(q.x * n - clock * (0.16 + 0.05 * k) + 0.4 * sin(clock * 0.7 + q.y * 1.7 + k), q.y * n + clock * (0.36 + 0.1 * k)), id = floor(g), f = fract(g) - 0.5; float s = h1(id.x * 3.1 + id.y * 17.7 + k * 7.0); f -= (vec2(h1(s * 9.0), h1(s * 5.0)) - 0.5) * 0.5; float a = s * 40.0 + clock * (0.6 + s); f = mat2(cos(a), -sin(a), sin(a), cos(a)) * f; f.y *= 1.7 + 1.1 * sin(clock * (1.4 + s) + s * 20.0);
    float r = (sea < 1.5 ? 0.12 : 0.13) * (0.8 + 0.4 * h1(s * 3.0)) * (1.0 + blur * 0.6), e = max(ang * t * n, 0.02); vec3 col = sea < 1.5 ? mix(vec3(1.0, 0.77, 0.85), vec3(1.0, 0.9, 0.93), h1(s * 7.0)) : mix(vec3(0.88, 0.4, 0.17), vec3(0.95, 0.7, 0.24), h1(s * 7.0)); c = mix(c, col * mix(1.0, 0.45, dark), step(0.7, s) * smoothstep(r + e, r - e, length(f)) * 0.92); }
  if (sea > 1.5 && sea < 2.5 && dark > 0.5) for (int i = 0; i < 2; i++) { float k = float(i), z = bk - 5.0 - k, t = (z - eye.z) / d.z; if (t < 0.0 || t > far) continue; vec2 q = (eye + d * t).xy; vec2 g = q * (1.9 + k * 0.5) + vec2(sin(clock * 0.23 + k), sin(clock * 0.31 + k * 2.0)) * 0.7, id = floor(g), f = fract(g) - 0.5; float s = h1(id.x * 5.3 + id.y * 13.1 + k * 9.0); f -= vec2(sin(clock * 0.8 + s * 30.0), cos(clock * 0.6 + s * 50.0)) * 0.22; float b = max(0.0, sin(clock * (1.1 + s) + s * 60.0)); c += step(0.62, s) * b * (exp(-dot(f, f) * 900.0) * 1.2 + exp(-dot(f, f) * 90.0) * 0.28) * vec3(0.8, 1.0, 0.35); }
  if (fire > 0.0) { float t = (bk - 7.2 - eye.z) / d.z; vec2 q = (eye + d * t).xy; for (int i = 0; i < 4; i++) { float k = float(i), u = fire / 2.9 + k * 0.29, id = floor(u), t0 = fract(u) * 2.9, s = h1(id * 7.3 + k * 31.7); if (id < 1.0 || t0 < 0.0) continue; vec2 o = sky4.xy + (vec2(h1(s * 11.0), h1(s * 23.0)) - 0.5) * sky4.zw * vec2(0.8, 0.5); float S = (0.24 + 0.1 * h1(s * 5.0)) * sky4.w; vec3 col = 0.55 + 0.45 * cos(6.283 * (h1(s * 3.0) + vec3(0.0, 0.33, 0.67)));
    if (t0 < 0.6) { vec2 m = q - vec2(o.x, mix(sky4.y - sky4.w * 0.7, o.y, 1.0 - pow(1.0 - t0 / 0.6, 2.0))); c += vec3(1.0, 0.8, 0.5) * smoothstep(0.03, 0.0, abs(m.x) * 3.0) * smoothstep(-0.2 * sky4.w, 0.0, m.y) * step(m.y, 0.0); continue; }
    float a = (t0 - 0.6) / 2.3, w = 1.0 - exp(-4.2 * a); vec2 m = q - o; m.y += 0.3 * sky4.w * a * a; float len = length(m) / S; if (len > 1.35) { c += col * 0.05 * (1.0 - a) * exp(-(len - 1.35) * 2.0); continue; } float an = atan(m.y, m.x); for (int j = 0; j < 2; j++) { float n = j < 1 ? 20.0 : 11.0, sec = (floor(an / 6.2832 * n) + 0.5) / n * 6.2832, R = w * (j < 1 ? 1.0 : 0.56) * (0.86 + 0.22 * h1(sec * 3.0 + s * 9.0)); vec2 v = vec2(cos(sec), sin(sec)); float al = dot(m / S, v), ac = abs(dot(m / S, vec2(-v.y, v.x))), tail = smoothstep(R - 0.42 * (1.0 - a * 0.6), R, al) * step(al, R); float br = tail * smoothstep(0.05, 0.0, ac) * 0.75 + smoothstep(0.085, 0.0, length(m / S - v * R)); c += (j < 1 ? col : col.gbr * 0.6 + 0.4) * br * pow(1.0 - a, 1.4) * (0.75 + 0.35 * sin(clock * 31.0 + sec * 9.0)) * 1.35; } c += col * exp(-len * 2.6) * 0.3 * exp(-a * 5.0); } }
  return c;
}
vec3 outside(vec3 c, vec3 eye, vec3 d, float far) {
  if (sea > 0.5) c = seasons(c, eye, d, far); if (wet < 0.5) return c;
  float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(c, mix(vec3(l), fog.rgb, 0.72), fog.a * wetK); c += flash * vec3(0.42, 0.45, 0.6);
  float ang = length(fwidth(d));
  for (int i = 0; i < 4; i++) { float k = float(i), z = bk - 4.75 - k * 0.55, t = (z - eye.z) / d.z; if (t < 0.0 || t > far) continue; vec2 q = (eye + d * t).xy;
    if (wet < 1.5) { q.x += q.y * 0.07; vec2 g = vec2(q.x * 15.0 + k * 3.7, 0.0); float id = floor(g.x), s = h1(id + k * 57.0), v = 3.4 + s * 1.5; g.y = q.y * 1.25 + clock * v + s * 31.0; float r = h1(id * 1.7 + floor(g.y) * 13.1 + k), px = ang * t * 15.0, w = max(0.055, px * 0.8) * (1.0 + blur * 3.0), x = fract(g.x) - 0.2 - 0.6 * h1(id + floor(g.y)), y = fract(g.y);
      c += step(0.42, r) * smoothstep(w, 0.0, abs(x)) * smoothstep(0.0, 0.05, y) * smoothstep(0.34, 0.08, y) * (0.055 / max(w, 0.055) * 0.34 + 0.05) * (0.35 + l + fog.b * 0.6) * vec3(0.86, 0.94, 1.0) * wetK; }
    else { float n = 3.4 + k * 0.9; vec2 g = vec2(q.x * n + 0.35 * sin(clock * (0.5 + k * 0.13) + q.y * 2.0) + k * 5.1, q.y * n + clock * (0.75 + 0.14 * k)); vec2 id = floor(g), f = fract(g) - 0.5; float s = h1(id.x * 3.1 + id.y * 17.7 + k * 7.0); f -= vec2(h1(s * 9.0) - 0.5, h1(s * 5.0) - 0.5) * 0.6; float r = (0.06 + 0.06 * h1(s * 3.0)) * (1.0 + blur * 0.9), e = max(ang * t * n, 0.03);
      c = mix(c, mix(vec3(1.0, 1.0, 1.02), fog.rgb * 1.5 + 0.22, 0.45), step(0.4, s) * smoothstep(r + e, r * 0.35, length(f)) * (0.95 - k * 0.13) * wetK); } }
  return c;
}`;

// 雨聲和雷聲：當場合成，沒有音檔
let bed = null; const noise = (ctx, sec, soft) => { const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * soft + (Math.random() * 2 - 1) * (1 - soft); d[i] = v; } const n = Math.floor(ctx.sampleRate * 0.2); for (let i = 0; i < n; i++) d[i] = d[i] * (i / n) + d[d.length - n + i] * (1 - i / n); return b; };
export function rain(ctx, level) { // 每秒叫一次：level 是現在要多大聲，0 就慢慢停
  if (!ctx || ctx.state !== 'running') return; if (!level) { if (bed) { const b = bed; bed = null; b.g.gain.setTargetAtTime(0, ctx.currentTime, 0.5); b.s.stop(ctx.currentTime + 2.5); b.s.onended = () => b.g.disconnect(); } return; }
  if (!bed) { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(ctx, 4, 0.35); s.loop = true; s.loopEnd = 3.8; f.type = 'lowpass'; f.frequency.value = 2300; hi.type = 'highpass'; hi.frequency.value = 320; g.gain.value = 0; s.connect(f); f.connect(hi); hi.connect(g); g.connect(ctx.destination); s.start(); bed = { s, g }; } if (bed.level !== level) { bed.level = level; bed.g.gain.setTargetAtTime(level, ctx.currentTime, 0.8); }
}
export const raining = () => !!bed;
export function thunder(ctx, vol) { if (!ctx || ctx.state !== 'running') return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = noise(ctx, 3.2, 0.9); f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(70, t + 2.6); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.12); g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.7); g.gain.linearRampToValueAtTime(vol * 0.55, t + 1); g.gain.exponentialRampToValueAtTime(0.0005, t + 3.1); s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(); s.onended = () => g.disconnect(); }

export function pop(ctx, vol) { if (!ctx || ctx.state !== 'running') return; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = noise(ctx, 1, 0.6); f.type = 'lowpass'; f.frequency.setValueAtTime(1100, t); f.frequency.exponentialRampToValueAtTime(140, t + 0.7); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.95); s.connect(f); f.connect(g); g.connect(ctx.destination); s.start(); s.onended = () => g.disconnect(); } // 遠遠的煙火聲
