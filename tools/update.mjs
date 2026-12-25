// 套用修改：Blender 存檔後匯出客廳 → 重新打包 → 打開來看。加 --quiet 就不自動打開
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
const rooms = [['assets/room.blend', 'assets/room.glb'], ...(existsSync('assets/rooms') ? readdirSync('assets/rooms').filter((f) => f.endsWith('.blend')).map((f) => [`assets/rooms/${f}`, `assets/rooms/${f.slice(0, -6)}.glb`]) : [])], stop = (m) => { console.error('\n✗ ' + m); process.exit(1); };
function findBlender() {
  const list = [process.env.BLENDER, 'D:/Blender/blender.exe', 'C:/Blender/blender.exe'];
  const base = 'C:/Program Files/Blender Foundation'; if (existsSync(base)) for (const d of readdirSync(base).sort().reverse()) list.push(`${base}/${d}/blender.exe`);
  return list.find((p) => p && existsSync(p));
}
let made = 0;
for (const [blend, glb] of rooms) if (!existsSync(glb) || statSync(blend).mtimeMs > statSync(glb).mtimeMs) {
  const exe = findBlender(); if (!exe) stop('找不到 Blender，請把環境變數 BLENDER 設成 blender.exe 的位置');
  console.log(`1/2 從 Blender 匯出 ${blend}…`); const tmp = 'assets/_new.glb', r = spawnSync(exe, ['-b', blend, '-P', 'tools/export_room.py', '--', tmp], { encoding: 'utf8' });
  if (!r.stdout?.includes('ROOM_OK') || !existsSync(tmp)) { rmSync(tmp, { force: true }); console.error((r.stdout || '').split('\n').filter((l) => /error|Traceback/i.test(l)).join('\n')); stop('匯出失敗，原本的房間沒有被動到'); }
  renameSync(tmp, glb); made++;
}
if (!made) console.log('1/2 房間沒有改過，略過');
console.log('2/2 打包…'); const b = spawnSync(process.execPath, ['tools/build.mjs'], { stdio: 'inherit' }); if (b.status) stop('打包失敗，看上面的訊息');
const inside = 'exe/resources/app', exe = 'exe/大肥魚的客廳.exe', hasExe = existsSync(inside) && existsSync(exe); // exe 裡的內容一起換新；開著的話會自己重新整理
if (hasExe) { for (const f of ['main.js', 'preload.js', 'brain.js', 'shelf.js', 'package.json', 'icon.png']) copyFileSync(`app/${f}`, `${inside}/${f}`); for (const f of ['studio.html', 'studio.bundle.js', 'assets.bundle.js', 'live.html', 'live.bundle.js']) copyFileSync(f, `${inside}/${f}`); console.log('exe 也更新好了'); }
if (!process.argv.includes('--quiet')) spawn('cmd', ['/c', 'start', '', hasExe ? exe.replaceAll('/', '\\') : 'live.html'], { stdio: 'ignore', detached: true }).unref();
