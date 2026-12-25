// 背景音樂：當場用音樂盒的聲音編，不是音檔。白天輕快一點，晚上慢一點
import { of } from './mods.js';
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16], CHORDS = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]; let timer = 0, out = null, beat = 0, next = 0, last = 4;
const hz = (n) => 261.63 * 2 ** (n / 12);
function note(ctx, f, t, len, vol, type) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.05); }
const TONES = { box: [['sine', 1, 0.3, 1.4], ['sine', 3, 0.05, 0.35]], piano: [['triangle', 1, 0.3, 0.9], ['sine', 2, 0.1, 0.5]], flute: [['sine', 1, 0.24, 0.5], ['triangle', 1, 0.06, 0.5]], chip: [['square', 1, 0.1, 0.22]], bass: [['triangle', 0.5, 0.36, 0.6]] }, MAJOR = [0, 2, 4, 5, 7, 9, 11];
export const pitch = (row) => { const n = 21 - row; return Math.floor(n / 7) * 12 + MAJOR[n % 7] - 12; }; // 格子由上到下：高到低，三個八度
export function tap(ctx, dest, row, t, len, tone, vol = 1) { for (const [type, k, v, ring] of TONES[tone] || TONES.box) { const o = ctx.createOscillator(), g = ctx.createGain(), e = Math.max(len, ring); o.type = type; o.frequency.value = hz(pitch(row)) * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + e); o.connect(g); g.connect(dest); o.start(t); o.stop(t + e + 0.05); } }
export const bars = (notes) => Math.max(16, Math.ceil((Math.max(0, ...notes.map((q) => q[0] + q[2]))) / 16) * 16);
let song = null; async function playOwn(ctx, q) { // 你放的音樂檔，或你編的旋律，重複播
  const me = (song = {}); out = ctx.createGain(); out.gain.value = q.sound ? 0.35 : 0.3; const mine = out; mine.connect(ctx.destination); if (q.sound) { try { const b = await ctx.decodeAudioData(Uint8Array.from(atob(q.sound.slice(q.sound.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer); if (song !== me) return; const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.connect(mine); s.start(); me.s = s; } catch { /* 音樂檔壞了 */ } return; }
  const step = 15 / q.tempo, len = bars(q.notes); next = ctx.currentTime + 0.1; beat = 0; timer = setInterval(() => { while (next < ctx.currentTime + 0.6) { for (const [c, r, n] of q.notes) if (c === beat) tap(ctx, mine, r, next, n * step, q.tone); next += step; beat = (beat + 1) % len; } }, 200);
}
export function play(ctx, night, name) {
  if (timer || song) return; { const l = of('music').filter((q) => (q.sound || q.notes.length) && (!q.when || (q.when === 'night') === !!night())), q = l.find((v) => v.name === name); if (q) { playOwn(ctx, q); return; } } out = ctx.createGain(); out.gain.value = 0.16; const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2600; out.connect(soft); soft.connect(ctx.destination); next = ctx.currentTime + 0.1; beat = 0;
  timer = setInterval(() => { while (next < ctx.currentTime + 0.6) {
    const slow = night(), step = slow ? 0.46 : 0.33, c = CHORDS[Math.floor(beat / 8) % 4]; if (beat % 8 === 0) for (const n of c) note(ctx, hz(n - 12), next, step * 7, 0.11, 'sine');
    if (beat % 2 === 0 ? Math.random() < 0.8 : Math.random() < (slow ? 0.2 : 0.4)) { last = Math.max(0, Math.min(SCALE.length - 1, last + Math.floor(Math.random() * 5) - 2)); const f = hz(SCALE[last] + 12); note(ctx, f, next, 1.4, 0.3, 'sine'); note(ctx, f * 3, next, 0.35, 0.05, 'sine'); } next += step; beat++; } }, 200);
}
export function stop() { clearInterval(timer); timer = 0; try { song?.s?.stop(); } catch { /* 還沒開始 */ } song = null; if (out) { out.disconnect(); out = null; } }
