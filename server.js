import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpeg': 'image/jpeg', '.png': 'image/png', '.pdf': 'application/pdf' };

export function createServer({ env = process.env, send = fetch } = {}) {
  const allowed = new Set((env.ALLOWED_ORIGINS || 'http://localhost:3000,https://sanchitmhadgut.github.io').split(',').map(value => value.trim()));
  const attempts = new Map();
  return http.createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    const json = (code, body) => {
      res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(body));
    };
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch { return json(400, { error: 'Invalid URL.' }); }
    if (pathname === '/api/contact') {
      const origin = req.headers.origin;
      if (origin && !allowed.has(origin)) return json(403, { error: 'Origin not allowed.' });
      if (origin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
      }
      if (req.method === 'OPTIONS') {
        res.writeHead(204, { 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' });
        return res.end();
      }
      if (req.method !== 'POST') { res.setHeader('Allow', 'POST, OPTIONS'); return json(405, { error: 'Use POST.' }); }
      if (!(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return json(415, { error: 'Use application/json.' });
      // Use the socket address, not client-controlled forwarding headers.
      const now = Date.now();
      for (const [key, record] of attempts) if (record.expires <= now) attempts.delete(key);
      const ip = req.socket.remoteAddress;
      const record = attempts.get(ip) || { count: 0, expires: now + 600000 };
      if (record.count >= 5 || attempts.size >= 10000) return json(429, { error: 'Too many requests. Please try again in 10 minutes.' });
      record.count++; attempts.set(ip, record);
      const chunks = [];
      let size = 0;
      try {
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 16000) return json(413, { error: 'Message is too large.' });
          chunks.push(chunk);
        }
      } catch { return json(400, { error: 'Unable to read message.' }); }
      let data;
      try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return json(400, { error: 'Invalid JSON.' }); }
      if (!data || typeof data !== 'object' || Array.isArray(data)) return json(400, { error: 'Invalid message.' });
      if (typeof data.website === 'string' && data.website.trim()) return json(200, { ok: true });
      const { name, email, message } = data;
      if (typeof name !== 'string' || name.trim().length < 2 || name.length > 100 || /[\r\n]/.test(name) ||
          typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          typeof message !== 'string' || message.trim().length < 10 || message.length > 5000) {
        return json(400, { error: 'Enter a name (2–100 characters), valid email and message (10–5000 characters).' });
      }
      if (!env.RESEND_API_KEY || !env.CONTACT_FROM) return json(503, { error: 'Contact form is temporarily unavailable. Please email me directly.' });
      try {
        const upstream = await send('https://api.resend.com/emails', {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ from: env.CONTACT_FROM, to: [env.CONTACT_TO || 'sanchitmhadgut11@gmail.com'], reply_to: email.trim(), subject: `Portfolio enquiry from ${name.trim()}`, text: `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}` }),
          signal: AbortSignal.timeout(12000)
        });
        if (!upstream.ok) throw new Error('Email provider rejected request');
        const delivered = await upstream.json();
        if (!delivered.id) throw new Error('Email provider returned no message ID');
        return json(200, { ok: true });
      } catch { return json(502, { error: 'Unable to send right now. Please try again later or email me directly.' }); }
    }
    if (!['GET', 'HEAD'].includes(req.method)) return json(405, { error: 'Method not allowed.' });
    // Explicit public-file allowlist prevents exposing source, secrets, or Git data.
    if (pathname !== '/' && pathname !== '/index.html' && !/^\/(assets|images)\/[a-zA-Z0-9_./-]+$/.test(pathname)) return json(404, { error: 'Not found.' });
    const path = resolve(root, pathname === '/' ? 'index.html' : pathname.slice(1));
    if (!path.startsWith(root.endsWith(sep) ? root : root + sep)) return json(404, { error: 'Not found.' });
    try {
      const body = await readFile(path);
      res.writeHead(200, { 'Content-Type': types[extname(path)] || 'application/octet-stream' });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch { json(404, { error: 'Not found.' }); }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const server = createServer();
  server.requestTimeout = 20000;
  server.headersTimeout = 15000;
  server.listen(Number(process.env.PORT || 3000), () => console.log('Portfolio server ready'));
}
