const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { cleanUsage, getDashboard, listServices } = require('./usage');

const PORT = Number(process.env.PORT || 3000);
const rawUsage = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/service-usage.json'), 'utf8'));
const usage = cleanUsage(rawUsage);
const distDir = path.join(__dirname, '../frontend/dist');
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

function asset(res, pathname) {
  let relativePath;
  try {
    relativePath = pathname === '/' ? 'index.html' : decodeURIComponent(pathname.slice(1));
  } catch {
    return send(res, 400, JSON.stringify({ error: 'Invalid path' }));
  }
  const filename = path.resolve(distDir, relativePath);
  if (!filename.startsWith(`${distDir}${path.sep}`)) return send(res, 404, JSON.stringify({ error: 'Not found' }));
  fs.readFile(filename, (error, file) => {
    if (error) return send(res, 404, JSON.stringify({ error: 'Not found' }));
    send(res, 200, file, contentTypes[path.extname(filename)] || 'application/octet-stream');
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  if (url.pathname === '/api/services') return send(res, 200, JSON.stringify({ services: listServices(usage) }));
  if (url.pathname === '/api/dashboard') {
    const service = url.searchParams.get('service') || 'all';
    const search = url.searchParams.get('search') || '';
    const start = url.searchParams.get('start') || '';
    const end = url.searchParams.get('end') || '';
    return send(res, 200, JSON.stringify(getDashboard(usage, { service, search, start, end })));
  }
  return asset(res, url.pathname);
}).listen(PORT, () => console.log(`Operations dashboard running at http://localhost:${PORT}`));
