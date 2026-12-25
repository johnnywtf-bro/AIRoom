// 打包給別人：把整個 exe 資料夾壓成一個 zip。裡面不會有你的存檔、聊天紀錄或金鑰（那些存在 Windows 的使用者資料夾）
import { spawnSync } from 'node:child_process'; import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs'; import path from 'node:path';
const out = path.resolve(process.argv[2] || '分享'), zip = path.join(out, '大肥魚的客廳.zip'); if (!existsSync('exe/大肥魚的客廳.exe')) { console.error('✗ 找不到 exe 資料夾'); process.exit(1); }
mkdirSync(out, { recursive: true }); rmSync(zip, { force: true }); console.log('壓縮中，大約要半分鐘…');
const r = spawnSync('powershell', ['-NoProfile', '-Command', "Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::CreateFromDirectory($env:FROM, $env:TO, 'Optimal', $true)"], { stdio: 'inherit', env: { ...process.env, FROM: path.resolve('exe'), TO: zip } });
if (r.status || !existsSync(zip)) { console.error('✗ 壓縮失敗'); process.exit(1); } console.log(`完成：${zip}（${Math.round(statSync(zip).size / 1048576)} MB）\n對方解壓縮後，打開裡面的「大肥魚的客廳.exe」就能玩。`);
