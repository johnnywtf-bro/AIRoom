// 她的叫聲：不講話，只會「deep deep」。全部當場合成，不是音檔，也沒有用任何影片的聲音
// 每一聲 = d 的彈一下 → 「衣——」的母音（三個共鳴）→ p 閉上嘴
export const VOICES = { // f 基本音高、v 三個共鳴的高度、q 尖銳程度、wave 聲源、vib 抖音
  軟軟的: { f: 430, v: [430, 2500, 3500], q: [3, 9, 10], mix: [1, 0.5, 0.16], wave: 'sawtooth', vib: 9, gain: 0.8 },
  清亮的: { f: 500, v: [380, 2900, 3900], q: [5, 11, 12], mix: [0.8, 0.62, 0.26], wave: 'sawtooth', vib: 7, gain: 1.7 },
  小動物: { f: 720, v: [620, 2700, 4300], q: [3, 7, 9], mix: [1, 0.5, 0.2], wave: 'sawtooth', vib: 22, gain: 0.8 },
  小機器: { f: 460, v: [420, 2300, 3300], q: [6, 14, 14], mix: [0.7, 0.55, 0.3], wave: 'square', vib: 0, gain: 1.1 },
};
const FEEL = { // 音高倍率、每一聲的長度、間隔、尾巴往上還是往下
  開心: [1.12, 0.13, 0.055, 1.22], 普通: [1, 0.145, 0.07, 1.04], 難過: [0.8, 0.24, 0.13, 0.82], 害羞: [1.05, 0.12, 0.1, 1.16], 生氣: [0.9, 0.1, 0.045, 0.84], 驚訝: [1.25, 0.15, 0.06, 1.5], 想睡: [0.76, 0.32, 0.2, 0.86],
};
let hiss = null;
const noise = (ctx) => { if (hiss?.sampleRate === ctx.sampleRate) return hiss; hiss = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return hiss; };
function puff(ctx, out, t, len, freq, vol) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise(ctx); b.type = 'bandpass'; b.frequency.value = freq; b.Q.value = 0.9; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len); s.connect(b); b.connect(g); g.connect(out); s.start(t); s.stop(t + len + 0.01); }
function deep(ctx, out, t, f, len, end, vol, v) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = v.wave; o.frequency.setValueAtTime(f * 0.82, t); o.frequency.exponentialRampToValueAtTime(f * 1.08, t + len * 0.3); o.frequency.exponentialRampToValueAtTime(f * end, t + len);
  if (v.vib) { const l = ctx.createOscillator(), k = ctx.createGain(); l.frequency.value = 11; k.gain.value = v.vib; l.connect(k); k.connect(o.frequency); l.start(t); l.stop(t + len); }
  v.v.forEach((hz, i) => { const b = ctx.createBiquadFilter(), m = ctx.createGain(); b.type = 'bandpass'; b.Q.value = v.q[i]; b.frequency.setValueAtTime(i ? hz * 0.78 : hz, t); b.frequency.linearRampToValueAtTime(hz, t + 0.035); b.frequency.setValueAtTime(hz, t + len * 0.72); b.frequency.linearRampToValueAtTime(i ? hz * 0.6 : hz * 0.8, t + len); m.gain.value = v.mix[i] * (i ? 1.5 : 1); o.connect(b); b.connect(m); m.connect(g); }); // 起頭和收尾時共鳴往下掉，聽起來才像 d 和 p
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.014); g.gain.setValueAtTime(vol, t + len * 0.7); g.gain.linearRampToValueAtTime(0.0001, t + len); g.connect(out); o.start(t); o.stop(t + len + 0.02);
  puff(ctx, out, t, 0.016, 4200, vol * 0.5); puff(ctx, out, t + len + 0.028, 0.03, 1100, vol * 0.42);
}
// 照句子的長短排幾聲：逗號停一下，問句最後往上揚。回傳每一聲 [開始, 結束]，嘴巴照這個開合
export function score(text, feel = '普通') {
  const [up, len, gap, tail] = FEEL[feel] || FEEL.普通, list = []; let t = 0;
  for (const part of String(text).split(/[，。！？、；…～,.!?~\s]+/).filter(Boolean).slice(0, 5)) { const n = Math.max(1, Math.min(6, Math.round(part.length / 2.4))); for (let i = 0; i < n && list.length < 14; i++) { const last = i === n - 1; list.push({ t, len: len * (last ? 1.35 : 1), up: up * (1 + 0.07 * ((i * 2 + list.length) % 3 - 1)), end: last ? tail : 1 }); t += len * (last ? 1.35 : 1) + gap; } t += 0.12; }
  if (/[?？]\s*$/.test(text) && list.length) list[list.length - 1].end = 1.45; return list;
}
function sample(ctx, out, t, s, v) { const q = ctx.createBufferSource(), g = ctx.createGain(); q.buffer = v.buf; q.playbackRate.value = Math.min(3, Math.max(0.4, s.up * (0.94 + s.end * 0.06))); g.gain.value = Math.min(2, v.gain * 1.2); q.connect(g); g.connect(out); q.start(t); const len = Math.min(v.buf.duration / q.playbackRate.value, Math.max(s.len + 0.12, 0.35)); g.gain.setValueAtTime(g.gain.value, t + len * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + len); q.stop(t + len + 0.02); } // 你自己的聲音檔
const unpack = (ctx, v) => { v.wait ||= ctx.decodeAudioData(Uint8Array.from(atob(v.sound.slice(v.sound.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer).then((b) => { v.buf = b; }).catch(() => { v.sound = ''; }); };
export function speak(ctx, text, feel, name, vol = 0.5, dest) { // 回傳總長度（秒）
  const v = VOICES[name] || VOICES.軟軟的, l = score(text, feel), t0 = ctx.currentTime + 0.03, out = ctx.createGain(), c = ctx.createDynamicsCompressor(); out.gain.value = vol; out.connect(c); c.connect(dest || ctx.destination); if (v.sound && !v.buf) unpack(ctx, v); let free = 0; for (const s of l) if (v.sound && v.buf) { if (s.t >= free) { sample(ctx, out, t0 + s.t, s, v); free = s.t + Math.min(0.45, v.buf.duration * 0.7); } } else deep(ctx, out, t0 + s.t, v.f * s.up, s.len, s.end, v.gain, v); return { list: l, stop: () => { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.02); } };
}
