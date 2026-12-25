// 她的 AI。兩種：本機的 Ollama（免費、不用金鑰、不上網），或 DeepSeek 這類線上服務（要自己的金鑰）
const { app, safeStorage } = require('electron');
const { spawn, spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const LOCAL = 'http://127.0.0.1:11434', file = () => path.join(app.getPath('userData'), 'ai.json');
const read = () => { try { return JSON.parse(fs.readFileSync(file(), 'utf8')); } catch { return {}; } };
const DEFAULT = { mode: 'local', url: 'https://api.deepseek.com', model: 'deepseek-flash', rest: 10 }, rest = (c) => `${[3, 10, 30].includes(+c.rest) ? +c.rest : 10}m`;
let server = null; // 只有我們自己開的 Ollama 才會在離開時關掉
const ask = async (url, body, headers = {}, ms = 90000) => { const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...headers }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status }); return r.json(); };
const alive = () => ask(LOCAL + '/api/version', null, {}, 1500).then(() => true, () => false);
const program = () => [path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Ollama', 'ollama.exe'), path.join(process.env.ProgramFiles || 'C:/Program Files', 'Ollama', 'ollama.exe')].find((p) => fs.existsSync(p));
async function wake() {
  if (await alive()) return; const exe = program(); if (!exe) throw new Error('NO_OLLAMA');
  if (!server) { server = spawn(exe, ['serve'], { windowsHide: true, stdio: 'ignore' }); server.on('exit', () => { server = null; }); server.on('error', () => { server = null; }); }
  for (let i = 0; i < 40; i++) { await new Promise((r) => setTimeout(r, 300)); if (await alive()) return; } throw new Error('OLLAMA_START');
}
async function localModel() { // 用已經下載好的模型：中文好的優先，不會自己下載
  const { models = [] } = await ask(LOCAL + '/api/tags', null, {}, 4000), ok = models.filter((m) => !/embed|bge|minilm/i.test(m.name)); if (!ok.length) throw new Error('NO_MODEL');
  return ok.sort((a, b) => /qwen/i.test(b.name) - /qwen/i.test(a.name) || b.size - a.size).find((m) => m.size < 9e9)?.name || ok[ok.length - 1].name;
}
const safeUrl = (u) => { const q = new URL(u); if (q.protocol !== 'https:' && !['127.0.0.1', 'localhost'].includes(q.hostname)) throw new Error('BAD_URL'); return q.href.replace(/\/+$/, ''); };
const key = () => { const k = read().key; return k && safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(Buffer.from(k, 'base64')) : ''; };

module.exports = {
  status: () => { const c = { ...DEFAULT, ...read() }; return { mode: c.mode, url: c.url, model: c.model, rest: +c.rest, hasKey: !!c.key, hasLocal: !!program() }; }, // 金鑰只存在這一端，不會傳給畫面
  save: ({ mode, url, model, key: k, rest: r }) => {
    const c = { ...DEFAULT, ...read() }; if (['off', 'local', 'online'].includes(mode)) c.mode = mode; if ([3, 10, 30].includes(+r)) c.rest = +r; if (url) { const next = safeUrl(String(url).slice(0, 200)); if (next !== c.url && !k) delete c.key; c.url = next; } if (model) c.model = String(model).slice(0, 80);
    if (k === '') delete c.key; else if (k) { if (!safeStorage.isEncryptionAvailable()) throw new Error('NO_ENCRYPT'); c.key = safeStorage.encryptString(String(k).trim().slice(0, 300)).toString('base64'); }
    fs.writeFileSync(file(), JSON.stringify(c)); return module.exports.status();
  },
  warm: async () => { const c = { ...DEFAULT, ...read() }; if (c.mode !== 'local' || !program()) return false; await wake(); await ask(LOCAL + '/api/generate', { model: await localModel(), keep_alive: rest(c), options: { num_ctx: 4096 } }, {}, 120000); return true; }, // 你開始打字時就先叫醒模型
  chat: async ({ messages, schema, calm, job }) => { // job：排動作、編動作要穩，不要天馬行空
    const c = { ...DEFAULT, ...read() }, talk = (Array.isArray(messages) ? [...messages.slice(0, 1), ...messages.slice(1).slice(-44)] : []).map((m) => ({ role: ['system', 'user', 'assistant'].includes(m.role) ? m.role : 'user', content: String(m.content).slice(0, 6000) }));
    if (c.mode === 'local') { await wake(); const r = await ask(LOCAL + '/api/chat', { model: await localModel(), messages: talk, stream: false, format: schema, keep_alive: rest(c), options: { temperature: job === 'plan' ? 0 : job === 'invent' ? 0.4 : job === 'invent2' ? 0.9 : calm ? 0.3 : 0.65, top_p: 0.85, repeat_penalty: job ? 1 : 1.08, num_ctx: 4096, num_predict: job ? 520 : 220 } }); return r.message.content; } // 一陣子沒說話就把顯示卡記憶體還回去，多久可以在設定改
    if (c.mode === 'online') { const k = key(); if (!k) throw new Error('NO_KEY'); const r = await ask(safeUrl(c.url) + '/chat/completions', { model: c.model, messages: talk, stream: false, max_tokens: 1500, response_format: { type: 'json_object' } }, { Authorization: `Bearer ${k}` }); return r.choices[0].message.content; }
    throw new Error('OFF');
  },
  quit: () => { if (server) { try { spawnSync('taskkill', ['/pid', String(server.pid), '/t', '/f'], { windowsHide: true, stdio: 'ignore', timeout: 4000 }); } catch { /* 已經關了 */ } server = null; } },
};
