const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;
const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf'
};

const server = http.createServer((req, res) => {
  let cleanUrl = req.url.split('?')[0];
  if (cleanUrl === '/' || cleanUrl === '') {
    cleanUrl = '/index.html';
  } else if (cleanUrl === '/admin' || cleanUrl === '/admin/') {
    cleanUrl = '/admin-portal/index.html';
  }

  const safePath = path.normalize(decodeURIComponent(cleanUrl)).replace(/^(\.\.[\/\\])+/, '');
  let filePath = path.join(__dirname, safePath);

  fs.stat(filePath, (err, stats) => {
    if (!err && stats.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
      stats = fs.existsSync(filePath) ? fs.statSync(filePath) : null;
    }
    if (err || !stats || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=UTF-8' });
      res.end(`404 Not Found: ${cleanUrl}`);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache, must-revalidate'
    };
    if (ext === '.pdf') {
      headers['Content-Disposition'] = 'inline; filename="Tarun_K_Resume.pdf"';
    }
    res.writeHead(200, headers);
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`=======================================================`);
  console.log(`🚀 Tarun.K Multi-Page Portfolio Live on:`);
  console.log(`   Page 1 (Home - Monochrome):       http://localhost:${PORT}/index.html`);
  console.log(`   Page 2 (Projects - Purple):      http://localhost:${PORT}/project.html`);
  console.log(`   Page 3 (Expertise - Orange):     http://localhost:${PORT}/expertise.html`);
  console.log(`   Page 4 (Contact - Midnight Blue): http://localhost:${PORT}/contact.html`);
  console.log(`=======================================================`);
});
