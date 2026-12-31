'use strict';
// A preview on this computer, with the same headers as the real site. Refresh after an edit.
const http = require('node:http');
const { assemble, json } = require('./assemble.cjs');
const types = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', webp: 'image/webp', svg: 'image/svg+xml', jpg: 'image/jpeg', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8' };
const [{ headers }] = json('vercel.json').headers;

let files, data;
const server = http.createServer((req, res) => {
  const name = req.url.split('?')[0].slice(1) || 'index.html';
  res.setHeader('Cache-Control', 'no-store');
  for (const { key, value } of headers) res.setHeader(key, value);
  try {
    if (!files || name === 'index.html') ({ files } = assemble(data));
  } catch (e) {
    console.error(e.message.split('\n')[0]);
    return res.writeHead(500, { 'Content-Type': 'text/plain' }).end('The atlas has an error. The terminal says where.');
  }
  if (!files.has(name)) return res.writeHead(404).end();
  res.setHeader('Content-Type', types[name.split('.').pop()]).end(files.get(name));
});
if (require.main === module) {
  // A preview may be open already, so the next free port is used.
  let port = Number(process.env.PORT || 4190);
  server.on('error', (e) => {
    if (e.code !== 'EADDRINUSE') throw e;
    server.listen(++port, '127.0.0.1');
  }).on('listening', () => console.log('Preview at http://127.0.0.1:' + port + '/')).listen(port, '127.0.0.1');
}
/** The tests can show another family than the one in the folder. */
module.exports = { server, show: (other) => ((data = other), (files = null)) };
