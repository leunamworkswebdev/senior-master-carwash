/* Tiny static file server for trying a frontend on your own computer (no packages needed).
   Usage:  node serve.js customer 5173      node serve.js admin 5174
   In production, upload the folder's files to any web host instead. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const site = process.argv[2];
const port = +(process.argv[3] || (site === 'admin' ? 5174 : 5173));
if (!['customer', 'admin'].includes(site)) { console.error('Usage: node serve.js customer|admin [port]'); process.exit(1); }
const root = path.join(__dirname, site);
const home = site === 'admin' ? 'admin.html' : 'index.html';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json' };
http.createServer((req, res) => {
  let name;
  try { name = path.basename(decodeURIComponent(new URL(req.url, 'http://x').pathname)) || home; } catch (e) { name = ''; }
  const file = path.join(root, name);
  const type = TYPES[path.extname(name).toLowerCase()];
  if (!name || !type || !fs.existsSync(file)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  fs.createReadStream(file).pipe(res);
}).listen(port, () => console.log(site + ' website: http://localhost:' + port + '/'));
