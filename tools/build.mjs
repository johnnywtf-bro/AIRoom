// 打包成離線可用的三個檔：assets.bundle.js（圖和房間）、live.bundle.js（客廳）、studio.bundle.js（工作室）
import { build } from 'esbuild';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'; import path from 'node:path'; import { foot } from './foot.mjs';
foot();
const png = (p) => `data:image/png;base64,${readFileSync(p).toString('base64')}`;
const glb = (p) => readFileSync(p).toString('base64');
const folder = (d) => Object.fromEntries(readdirSync(d).filter((f) => /\.png$/i.test(f)).sort().map((f) => [f.slice(0, -4), png(`${d}/${f}`)]));
const parts = JSON.parse(readFileSync('assets/fish/parts.json', 'utf8')), fish = folder('assets/fish');
for (const n of Object.keys(parts)) if (!fish[n]) { console.error(`缺少零件圖：assets/fish/${n}.png`); process.exit(1); }
const gives = readdirSync('assets/give', { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) => Object.entries(folder(`assets/give/${d.name}`)).map(([name, src]) => ({ type: d.name, name, src })));
const all = `window.AIROOM_ASSETS={parts:${JSON.stringify(parts)},fish:${JSON.stringify(fish)},food:${JSON.stringify(Object.values(folder('assets/food')))},gives:${JSON.stringify(gives)},props:${JSON.stringify(folder('assets/props'))},wear:${JSON.stringify(folder('assets/wear'))},places:${readFileSync('assets/wear/places.json', 'utf8')},rooms:${JSON.stringify({ 客廳: glb('assets/room.glb'), ...(existsSync('assets/rooms') ? Object.fromEntries(readdirSync('assets/rooms').filter((f) => f.endsWith('.glb')).map((f) => [f.slice(0, -4), glb(`assets/rooms/${f}`)])) : {}) })}};`, code = 'export const {parts,fish,food,gives,props,wear,places,rooms}=window.AIROOM_ASSETS;', out = process.argv[3] || 'live.bundle.js', dir = path.dirname(out); writeFileSync(path.join(dir, 'assets.bundle.js'), all);
const pack = (from, to) => build({ entryPoints: [from], outfile: to, bundle: true, minify: !process.env.RAW, format: 'iife', metafile: true, logLevel: 'error', plugins: [{ name: 'assets', setup(b) { b.onResolve({ filter: /^assets$/ }, () => ({ path: 'assets', namespace: 'a' })); b.onLoad({ filter: /.*/, namespace: 'a' }, () => ({ contents: code })); } }] }), done = await Promise.all([pack(process.argv[2] || 'src/main.js', out), ...(process.argv[2] && process.argv[2] !== 'src/main.js' ? [] : [pack('src/studio/main.js', path.join(dir, 'studio.bundle.js'))])]), size = all.length + done.reduce((a, r) => a + Object.values(r.metafile.outputs)[0].bytes, 0);
console.log(`完成：${(size / 1048576).toFixed(1)} MB`);
