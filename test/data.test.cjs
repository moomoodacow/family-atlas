'use strict';
// The rules that keep the atlas honest. They run on an example of their own, so they hold for any family.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { assemble, check, problems, load, json } = require('../tools/assemble.cjs');
const { blank } = require('../tools/blank.cjs');
const { gaps } = require('../tools/gaps.cjs');

const small = () => ({
  brand: json('family/brand.json'),
  people: [
    { id: 'me', name: 'Ada', living: true, parents: ['dad', 'mum'] },
    { id: 'dad', name: 'Ben Alder', life: '1900–1970', conf: 'P', parents: [], lead: 'A miller.', facts: [
      { y: 1900, date: '1 May 1900', birth: true, c: 'P', src: ['cert'], place: 'york', t: 'Born.' },
      { y: 1970, date: '1970', death: true, c: 'P', src: ['cert'], t: 'Died.' }] },
    { id: 'mum', name: 'Cora', life: 'living 1920', conf: 'B', parents: ['gran', null], lead: 'One name is enough.', facts: [{ y: 1920, c: 'B', src: ['cert'], t: 'Married [Ben](dad).' }] },
    { id: 'gran', name: 'Dov Birch', life: 'dates unknown', conf: 'F', parents: [], lead: 'A story.', facts: [{ y: 1880, c: 'F', src: ['told'], t: 'Told.' }] },
  ],
  sources: [
    { id: 'cert', i: 1, y: 1900, cat: 'Birth', title: 'A certificate', p: ['dad'], note: 'It says so.', cite: 'Page 1.', url: 'https://example.com/', read: 'image' },
    { id: 'told', i: 2, y: 2026, cat: 'Family account', title: 'Told at home', p: ['gran'], note: 'A story.', cite: 'Told by Ada.', read: 'told' },
  ],
  atlas: {
    title: 'Test', subject: 'Ada’s family', start: 'me', places: { york: ['York', -1.08, 53.96, 'GB-ENG'] }, featured: [], about: [],
    stories: [{ id: 'mill', person: 'dad', title: 'The mill', c: 'P', parts: [{ y: 1920, date: '1920', place: 'york', src: ['cert'], t: 'It ran.' }] }],
    notes: [{ id: 'who', title: 'Who?', people: ['mum'], trail: [{ t: 'She married [Ben](dad).', src: ['cert'] }, { t: 'Nothing else yet.', src: [] }], next: 'A record.' }],
  },
});
test('this family passes and becomes a site', () => {
  const { files } = assemble(), page = files.get('index.html');
  assert(page.startsWith('<!doctype html>') && !page.includes('@@'));
  for (const name of files.keys()) assert.match(name, /^(index\.html|(app|map)\.js|app\.css|mark\.svg|flag-[a-z-]+\.svg|fonts\.txt|\w+\.woff2|relief\.webp|v\d+(-\d+)?\.jpg|t\d+\.webp)$/);
  assert(!/"(original|crop)":/.test(files.get('app.js')), 'A path to the originals is in the page');
});
test('the small example and an empty atlas pass', () => {
  check(small());
  assemble(blank('Ada', 'Test'));
});
// A family that wants to be found takes out both. See guide/publish.md.
test('the page and the host tell search engines the same thing, and no robots.txt hides it', () => {
  const [{ source, headers }] = json('vercel.json').headers;
  assert.equal(source, '/(.*)');
  const { files } = assemble(), hidden = headers.some((h) => h.key === 'X-Robots-Tag' && /noindex/.test(h.value));
  assert.equal(/<meta name="robots" content="noindex/.test(files.get('index.html')), hidden);
  assert(!files.has('robots.txt'));
});
/** Gives Ben a parent of his own, born and dead in these years. */
const withParent = (d, who, born, died, about) => {
  const end = (y, k) => ({ y, ...(about ? { about } : { date: String(y) }), [k]: true, c: 'P', src: ['cert'], t: 'Read.' });
  d.people[1].parents = who === 'father' ? ['old', null] : [null, 'old'];
  d.people.push({ id: 'old', name: 'Eve Alder', life: born + '–' + died, conf: 'P', parents: [], lead: 'Kept bees.', facts: [end(born, 'birth'), end(died, 'death')] });
};
const broken = {
  'a fact without a source': (d) => (d.people[1].facts[0].src = []),
  'a source that does not exist': (d) => d.people[1].facts[0].src.push('nothing'),
  'a fact without a confidence': (d) => delete d.people[1].facts[0].c,
  'a proven fact that rests on a family story': (d) => (d.people[3].facts[0].c = 'P'),
  'a proven fact that rests on an online tree': (d) => (d.sources[0].read = 'tree'),
  'dates for a living person': (d) => (d.people[0].life = '1960'),
  'a fact for a living person': (d) => (d.people[0].facts = [d.people[1].facts[0]]),
  'an address for a living person': (d) => (d.people[0].home = 'York'),
  'someone outside the direct line': (d) => d.people.push({ ...d.people[3], id: 'cousin' }),
  'a loop in the tree': (d) => (d.people[3].parents = ['me', null]),
  'a story about an unknown place': (d) => (d.atlas.stories[0].parts[0].place = 'nowhere'),
  'a passage without a source': (d) => (d.atlas.stories[0].parts[0].src = []),
  'a link to someone who is not here': (d) => (d.atlas.stories[0].parts[0].t += ' [Someone](nobody)'),
  'a place with a country that has no flag': (d) => (d.atlas.places.york[3] = 'XX'),
  'a second death for one person': (d) => d.people[1].facts.push({ ...d.people[1].facts[1] }),
  'a birth without a date': (d) => delete d.people[1].facts[0].date,
  'a source that nobody can check': (d) => delete d.sources[0].url,
  'a story that is proven by a family account': (d) => (d.atlas.stories[0].parts[0].src = ['told']),
  'a grade that does not exist': (d) => (d.atlas.stories[0].parts[0].c = 'X'),
  'a story about a living person': (d) => (d.atlas.stories[0].person = 'me'),
  'a death before the birth': (d) => (d.people[1].facts[1].y = 1890, delete d.people[1].facts[1].date),
  'a parent younger than the child': (d) => { d.people[1].parents = ['gran', null]; d.people[2].parents = []; Object.assign(d.people[3].facts[0], { y: 1905, birth: true, about: true }); },
  'a life that disagrees with its facts': (d) => (d.people[1].life = '1880–1970'),
  'a date that disagrees with its year': (d) => (d.people[1].facts[0].date = '1 May 1911'),
  'a misspelled field': (d) => (d.people[1].facts[0].plase = 'york'),
  'a field of the wrong kind': (d) => (d.people[1].facts[0].src = 'cert'),
  'a story without passages': (d) => delete d.atlas.stories[0].parts,
  'a question about nobody': (d) => delete d.atlas.notes[0].people,
  'HTML in the text': (d) => (d.people[1].lead = 'A <b>miller</b>.'),
  'a question without a next step': (d) => delete d.atlas.notes[0].next,
  'a question that does not say what is known': (d) => (d.atlas.notes[0].trail = []),
  'a question that leans on a source that is not there': (d) => (d.atlas.notes[0].trail[0].src = ['nothing']),
  'a fact that rests on a picture of the time': (d) => (d.sources[0].read = 'context'),
  'a born ancestor with no death who may be alive': (d) => { d.people[1].life = 'born 1960'; d.people[1].facts = [{ ...d.people[1].facts[0], y: 1960, date: '1 May 1960' }]; },
  'a relative who may be alive': (d) => (d.people[1].relatives = [{ as: 'Brother', name: 'Sam Alder', life: 'born 1950', c: 'P', src: ['cert'] }]),
  'a relative without a source': (d) => (d.people[1].relatives = [{ as: 'Brother', name: 'Sam Alder', life: '1902–1960', c: 'P', src: [] }]),
  'a spot on a page that does not exist': (d) => (d.sources[0].spots = [['His name', 0.5, 0.5, 2, 3]]),
  'a Social Security number': (d) => (d.sources[0].note = 'Number 123-45-6789.'),
  'a Social Security number with spaces': (d) => (d.sources[0].cite = 'Card 123 45 6789.'),
  'a birth date beside the name of a living person': (d) => (d.sources[1].cite = 'Told by Ada Alder, born 1 May 1960.'),
  'the age of a living person in a story': (d) => (d.atlas.stories[0].parts[0].t += ' [Ada](me) was aged 12.'),
  'two sides of the tree in one color': (d) => (d.brand = { ...d.brand, second: d.brand.first }),
  'a page that is shown without its words': (d) => Object.assign(d.sources[0], { scan: true, original: 'cert.jpg' }),
  'a child born after the mother died': (d) => withParent(d, 'mother', 1870, 1899),
  'a child born more than a year after the father died': (d) => withParent(d, 'father', 1870, 1898),
  'colors that cannot be read': (d) => (d.brand = { ...d.brand, ink: '#c0b8a0' }),
};
for (const [name, change] of Object.entries(broken))
  test('refuses ' + name, () => {
    const data = small();
    change(data);
    assert.throws(() => check(data), /^(Error: )?\d+ things? to fix in family/);
  });
test('takes a relative who has died, a spot on the page and a picture beside a record', () => {
  const data = small();
  data.people[1].relatives = [{ as: 'Brother', name: 'Sam Alder', life: '1902–1960', c: 'P', src: ['cert'], t: 'He worked with [Ben](dad).' }];
  data.sources.push({ ...data.sources[0], id: 'street', i: 3, read: 'context' });
  data.sources[0].spots = [['His name', 0.5, 0.5, 2]];
  data.atlas.stories[0].parts[0].src.push('street');
  assert.deepEqual(problems(data), []);
});
test('takes a father who died the year before the birth, and a photograph without words', () => {
  const data = small();
  withParent(data, 'father', 1870, 1899);
  Object.assign(data.sources[0], { scan: true, original: 'ben.jpg', cat: 'Family photograph' });
  assert.deepEqual(problems(data), []);
});
test('the list of gaps asks about ages that are rarely true', () => {
  const second = (...how) => {
    const data = small();
    if (how.length) withParent(data, ...how);
    check(data);
    return /WORTH A SECOND LOOK.*\n((?: {2}.+\n?)*)/.exec(gaps(data))?.[1].trim().split(/\n */).map((s) => s.replace(/^.*\[old\]: /, '')) || [];
  };
  assert.deepEqual(second(), []);
  assert.deepEqual(second('mother', 1851, 1920), []);
  assert.deepEqual(second('mother', 1848, 1920), ['about 52 when Ben Alder was born. Is this the mother, or someone of the same name?']);
  assert.deepEqual(second('father', 1826, 1920), []);
  assert.deepEqual(second('father', 1824, 1920), ['about 76 when Ben Alder was born. Is this the father, or someone of the same name?']);
  assert.deepEqual(second('mother', 1870, 1976), ['lived 106 years. Do the birth and the death belong to one person?']);
  assert.deepEqual(second('mother', 1870, 1899, true), ['died before Ben Alder was born, if both years are right. Is this the mother?']);
});
test('takes words about an ancestor that a living person remembers, or whose first name a living person has', () => {
  const data = small();
  data.sources[1].note = 'Ada thinks that Ben was born in York.';
  data.people[0].name = 'Ben';
  data.sources[0].note = 'Ben Alder, born in York.';
  assert.deepEqual(problems(data), []);
});
test('the list of gaps names a birth that was only told at home', () => {
  const data = small();
  data.people[3].facts[0].birth = true;
  data.people[3].facts[0].about = true;
  check(data);
  assert.match(gaps(data), /ONLY FROM HOME OR A TREE.*\n {2}2 {2}Dov Birch .*: birth, told/);
});
test('reads a file that starts with the hidden mark of some Windows tools', (t) => {
  t.mock.method(fs, 'readFileSync', () => '\uFEFF{"a": 1}');
  assert.deepEqual(json('any.json'), { a: 1 });
});
test('lists every problem at once, and says where', () => {
  const data = small();
  delete data.people[1].facts[0].c;
  data.sources[0].url = 'ftp://x';
  assert.deepEqual(problems(data), ['dad, fact 1: "c" must be P, B, F or U', 'source cert: the link must start with https://']);
});
test('the last name of a living person stays out of the site', () => {
  const data = small();
  data.people[0].name = 'Ada Secretname';
  assert(!assemble(data).files.get('app.js').includes('Secretname'));
});
test('no living person has more than a name in this atlas', () => {
  for (const p of load().people.filter((p) => p.living)) assert(!p.facts && !p.life);
});
