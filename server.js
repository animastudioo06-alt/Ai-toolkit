// No packages needed. Serves the app and streams Google Gemini answers; the key stays on this computer.
const http = require('http'), fs = require('fs'), path = require('path');
const ENV = path.join(__dirname, '.env');
try { for (const l of fs.readFileSync(ENV, 'utf8').split('\n')) {
  const m = l.match(/^\s*(\w+)\s*=\s*(.*?)\s*$/); if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2];
} } catch {}
const PORT = process.env.PORT || 3000;
const BASE = process.env.GEMINI_URL || 'https://generativelanguage.googleapis.com/v1beta/models';
const MODELS = [process.env.MODEL, 'gemini-3.5-flash-lite', 'gemini-3.8-flash'].filter(Boolean);
let key = process.env.GEMINI_API_KEY || '';
const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
const body = req => new Promise((ok, no) => { let s = ''; req.on('data', c => { s += c; if (s.length > 400000) req.destroy(); }); req.on('end', () => { try { ok(JSON.parse(s)); } catch (e) { no(e); } }); });

async function ask(prompt, res) {
  let last = 'AI request failed';
  for (const model of MODELS) {
    const r = await fetch(`${BASE}/${model}:streamGenerateContent?alt=sse`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }), signal: AbortSignal.timeout(60000)
    });
    if (!r.ok) {
      last = (await r.json().catch(() => ({}))).error?.message || `Gemini error ${r.status}`;
      if ([404, 429, 503].includes(r.status)) continue;  // try the next model
      break;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    let buf = ''; const dec = new TextDecoder();
    for await (const chunk of r.body) {
      buf += dec.decode(chunk, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop();
      for (const l of lines) if (l.startsWith('data:')) {
        try { for (const p of JSON.parse(l.slice(5)).candidates?.[0]?.content?.parts || []) if (p.text && !p.thought) res.write(p.text); } catch {}
      }
    }
    return res.end();
  }
  json(res, 502, { error: last });
}

http.createServer(async (req, res) => {
  // Block other websites from using your key through the browser.
  const local = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
  if (!local.includes(req.headers.host) || (req.headers.origin && !local.includes(req.headers.origin.replace('http://', '')))) return json(res, 403, { error: 'Forbidden' });
  try {
    if (req.method === 'GET' && req.url === '/') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(fs.readFileSync(path.join(__dirname, 'public/index.html'))); }
    if (req.url === '/api/status') return json(res, 200, { ready: !!key });
    if (req.method === 'POST' && req.url === '/api/key') {
      const k = String((await body(req)).key || '').trim();
      if (!/^[\w.\-]{20,}$/.test(k)) return json(res, 400, { error: 'That does not look like an API key.' });
      const test = await fetch(BASE, { headers: { 'x-goog-api-key': k }, signal: AbortSignal.timeout(20000) });
      if (!test.ok) return json(res, 400, { error: 'Google rejected this key.' });
      key = k; fs.writeFileSync(ENV, `GEMINI_API_KEY=${k}\n`);
      return json(res, 200, { ready: true });
    }
    if (req.method === 'POST' && req.url === '/api/ai') {
      if (!key) return json(res, 401, { error: 'Connect your Gemini key first.' });
      return await ask(String((await body(req)).prompt), res);
    }
    json(res, 404, { error: 'Not found' });
  } catch (e) { if (!res.headersSent) json(res, 500, { error: e.message }); else res.end('\n[Connection lost]'); }
}).listen(PORT, '127.0.0.1', () => console.log(`AI Student Toolkit: http://localhost:${PORT}`));
