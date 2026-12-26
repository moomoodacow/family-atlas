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
  const port = Number(process.env.PORT || 4190);
  server.listen(port, '127.0.0.1', () => console.log('Preview at http://127.0.0.1:' + port + '/'));
}
/** The tests can show another family than the one in the folder. */
module.exports = { server, show: (other) => ((data = other), (files = null)) };
