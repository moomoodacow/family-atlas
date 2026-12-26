'use strict';
// Clears the example and starts an empty atlas. Run once: npm run begin -- "First name" "Title of the atlas"
const fs = require('node:fs');
const { at, json } = require('./assemble.cjs');
const { blank } = require('./blank.cjs');

const [name, title] = process.argv.slice(2);
if (!name) {
  console.error('Say who the tree starts from: npm run begin -- "First name" "Title of the atlas"');
  process.exit(1);
}
if (!json('family/atlas.json').example) {
  console.error('This atlas already holds a real family, so nothing was changed.');
  process.exit(1);
}
const data = blank(name, title || 'The family of ' + name);
const save = (f, value) => fs.writeFileSync(at('family', f), JSON.stringify(value, null, 1) + '\n');
save('people.json', data.people);
save('sources.json', data.sources);
save('atlas.json', data.atlas);
save('brand.json', data.brand);
fs.writeFileSync(at('family', 'mark.svg'), data.mark);
for (const f of fs.readdirSync(at('family', 'scans'))) fs.unlinkSync(at('family', 'scans', f));
fs.rmSync(at('records', 'example'), { recursive: true, force: true });
console.log('Ready. The tree starts from %s, in a plain look that waits for the family\'s own.', name);
console.log('Next: the parents in family/people.json, then the first record.');
