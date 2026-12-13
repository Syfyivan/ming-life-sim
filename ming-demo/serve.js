const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon'
};

function resolveFile(reqUrl) {
  const cleanUrl = String(reqUrl || '/').split('?')[0].split('#')[0];
  let decoded = '/';
  try { decoded = decodeURIComponent(cleanUrl); } catch (_) { decoded = '/'; }
  const rel = decoded.replace(/^\/+/, '');
  let target = path.resolve(ROOT, rel);
  if (!target.startsWith(ROOT)) return null;
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, 'index.html');
  }
  return fs.existsSync(target) && fs.statSync(target).isFile() ? target : null;
}

const server = http.createServer((req, res) => {
  const filePath = resolveFile(req.url);
  if (!filePath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store'
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`Ming Life Sim static server (no live-reload) listening at:`);
  console.log(`  Portal:    http://${HOST}:${PORT}/`);
  console.log(`  V1.0 App:  http://${HOST}:${PORT}/ming-v1/`);
  console.log(`  Text Demo: http://${HOST}:${PORT}/ming-demo/`);
  console.log(`  Pixel 1st: http://${HOST}:${PORT}/ming-pixel/`);
  console.log(`  GDD:       http://${HOST}:${PORT}/ming-life-sim-gdd/ming-life-sim-gdd.html`);
  console.log(`  Spec:      http://${HOST}:${PORT}/ming-design-spec/ming-design-spec.html`);
  console.log(`  Life Tree: http://${HOST}:${PORT}/ming-life-tree/ming-life-tree.html`);
});
