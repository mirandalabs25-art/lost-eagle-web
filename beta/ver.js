#!/usr/bin/env node
// Sirve la web de Lost Eagle en local para ver las betas: node beta/ver.js  →  http://localhost:5178/beta/
const http = require('http'), fs = require('fs'), path = require('path');
const R = path.resolve(__dirname, '..'), PORT = 5178;
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.json': 'application/json' };
http.createServer((q, r) => {
  let f = path.join(R, decodeURIComponent(q.url.split('?')[0]));
  if (f.endsWith(path.sep) || (fs.existsSync(f) && fs.statSync(f).isDirectory())) f = path.join(f, 'index.html');
  if (!f.startsWith(R) || !fs.existsSync(f)) { r.writeHead(404); return r.end('404'); }
  const st = fs.statSync(f), ext = path.extname(f), rg = q.headers.range;
  if (rg && ext === '.mp4') { const [a, b] = rg.replace('bytes=', '').split('-'); const i = +a, e = b ? +b : st.size - 1;
    r.writeHead(206, { 'Content-Type': T[ext], 'Content-Range': `bytes ${i}-${e}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': e - i + 1 }); return fs.createReadStream(f, { start: i, end: e }).pipe(r); }
  r.writeHead(200, { 'Content-Type': T[ext] || 'application/octet-stream', 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r);
}).listen(PORT, () => console.log(`Betas de Lost Eagle: http://localhost:${PORT}/beta/`));
