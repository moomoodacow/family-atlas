'use strict';
// Writes the atlas into dist, the only folder that is hosted.
const fs = require('node:fs');
const { assemble, at } = require('./assemble.cjs');

const output = at('dist'), { files, counts } = assemble();
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
for (const [name, bytes] of files) fs.writeFileSync(output + '/' + name, bytes);
console.log('%d people, %d sources, %d images. Built %d files in dist.', ...counts, files.size);
