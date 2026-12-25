// 做安裝檔：把 exe 資料夾包成一個檔案。用 Windows 內建的編譯器，不用另外裝東西
import { spawnSync } from 'node:child_process'; import { existsSync, mkdirSync, mkdtempSync, rmSync, statSync, renameSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path';
const stop = (m) => { console.error('✗ ' + m); process.exit(1); }, exe = 'exe/大肥魚的客廳.exe', out = path.resolve(process.argv[2] || '分享'), last = path.join(out, '大肥魚的客廳_安裝.exe'); if (!existsSync(exe)) stop('找不到 exe 資料夾');
const csc = ['Framework64', 'Framework'].map((f) => `${process.env.WINDIR || 'C:/Windows'}/Microsoft.NET/${f}/v4.0.30319/csc.exe`).find(existsSync); if (!csc) stop('這台電腦沒有 .NET Framework 4');
mkdirSync(out, { recursive: true }); const tmp = mkdtempSync(path.join(tmpdir(), 'airoom-')), zip = path.join(tmp, 'pack.zip'), gone = path.join(tmp, 'remove.exe'), made = path.join(tmp, 'setup.exe');
const run = (args) => { const r = spawnSync(csc, ['/nologo', '/target:winexe', '/optimize+', '/platform:anycpu', '/codepage:65001', `/win32icon:${path.resolve('app/icon.ico')}`, `/win32manifest:${path.resolve('tools/setup/app.manifest')}`, '/r:System.IO.Compression.dll', '/r:System.IO.Compression.FileSystem.dll', ...args, path.resolve('tools/setup/Setup.cs')], { encoding: 'utf8' }); if (r.status) { rmSync(tmp, { recursive: true, force: true }); stop('編譯失敗\n' + r.stdout); } };
try {
  console.log('1/2 壓縮，大約半分鐘…'); const r = spawnSync('powershell', ['-NoProfile', '-Command', "Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::CreateFromDirectory($env:FROM, $env:TO, 'Optimal', $false, [Text.Encoding]::UTF8)"], { stdio: 'inherit', env: { ...process.env, FROM: path.resolve('exe'), TO: zip } }); if (r.status || !existsSync(zip)) stop('壓縮失敗');
  console.log('2/2 做成安裝檔…'); run([`/out:${gone}`]); run([`/out:${made}`, `/resource:${zip},pack.zip`, `/resource:${gone},remove.exe`]); rmSync(last, { force: true }); try { renameSync(made, last); } catch { const { copyFileSync } = await import('node:fs'); copyFileSync(made, last); }
} finally { rmSync(tmp, { recursive: true, force: true }); }
console.log(`完成：${last}（${Math.round(statSync(last).size / 1048576)} MB）\n把這一個檔案給對方就好。裡面沒有你的聊天和記憶。`);
