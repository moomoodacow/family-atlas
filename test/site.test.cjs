'use strict';
// Reads the site in Chrome the way family would, with the headers it is hosted with. It takes its names from family/, so it works for any family.
const test = require('node:test');
const assert = require('node:assert/strict');
const puppeteer = require('puppeteer-core');
const { server, show } = require('../tools/serve.cjs');
const { assemble, load, json } = require('../tools/assemble.cjs');
const { blank } = require('../tools/blank.cjs');
const { people, sources, atlas } = load();
// A mistake in the data stops here, with its reason, instead of failing every test below.
assemble();
const { stories, places, notes, start } = atlas;
const byId = Object.fromEntries(people.map((p) => [p.id, p]));
const dead = people.filter((p) => !p.living);
const parents = (id) => byId[id].parents.filter(Boolean);
let browser, site;

test.before(async () => {
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  site = 'http://127.0.0.1:' + server.address().port + '/';
  // Finds the installed Chrome on Windows, macOS and Linux. Set CHROME to use another one.
  browser = await puppeteer.launch({ headless: true, ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }) });
});
test.after(async () => {
  await browser?.close();
  server.close();
});
async function open(hash, width = 1440, height = 900) {
  const page = await (await browser.createBrowserContext()).newPage();
  page.problems = [];
  page.setDefaultTimeout(10_000);
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.on('console', (m) => m.type() === 'error' && page.problems.push(m.text()));
  page.on('request', (r) => !/^(data|blob):/.test(r.url()) && !r.url().startsWith(site) && page.problems.push('Outside request ' + r.url()));
  await page.setViewport({ width, height, isMobile: width < 600, hasTouch: width < 600 });
  await page.goto(site + hash);
  await page.waitForSelector('.stage[data-page]');
  return page;
}
/** Every address, looked at in turn inside one page. Returns what is wrong. */
const tour = (page, paths) =>
  page.evaluate(async (paths) => {
    const out = [];
    for (const path of paths) {
      history.pushState(null, '', '#' + path);
      dispatchEvent(new PopStateEvent('popstate'));
      await new Promise((done) => setTimeout(done));
      if (/undefined|NaN|Infinity|\[object|\]\(|^false$|^0$/m.test(document.body.innerText)) out.push(path + ' has broken text');
      if (document.documentElement.scrollWidth > innerWidth) out.push(path + ' is too wide');
      for (const box of document.querySelectorAll('.page, .life'))
        if (box.scrollWidth > box.clientWidth + 1) out.push(path + ' scrolls sideways');
      if (!document.querySelector('.stage h1')) out.push(path + ' has no title');
    }
    return out;
  }, paths);

const tabs = ['', 'people', 'timeline', 'places', 'documents', 'questions'];
const used = new Set([...dead.flatMap((p) => p.facts.map((f) => f.place)), ...stories.flatMap((s) => s.parts.map((p) => p.place))].filter(Boolean));
const paths = [
  ...tabs, 'nonsense', 'person-nobody', ...notes.map((n) => 'note-' + n.id), ...sources.map((s) => 'record-' + s.id), ...people.map((p) => 'person-' + p.id),
  ...stories.map((s) => 'story-' + s.id), ...dead.map((p) => 'places-' + p.id), ...Object.keys(places).filter((k) => used.has(k)).map((k) => 'place-' + k),
];
for (const width of [1440, 390])
  test('every address works at ' + width, async () => {
    const page = await open('', width);
    assert.deepEqual(await tour(page, paths), []);
    assert.deepEqual(page.problems, []);
  });
test('the atlas keeps nothing on the device and refuses a script that is not its own', async () => {
  const page = await open('');
  const kept = await page.evaluate(async () => [localStorage.length, sessionStorage.length, document.cookie, (await indexedDB.databases()).length]);
  assert.deepEqual(kept, [0, 0, '', 0]);
  assert.equal((await fetch(site)).headers.get('x-robots-tag'), json('vercel.json').headers[0].headers.find((h) => h.key === 'X-Robots-Tag')?.value ?? null);
  assert.equal((await fetch(site + 'family/people.json')).status, 404);
  await page.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.intruder = true'; document.body.append(s); });
  assert.equal(await page.evaluate(() => window.intruder), undefined);
});
/** What most people have after a first talk: three generations, told at home. */
function young() {
  const data = blank('Sam', 'Test'), told = { c: 'F', src: ['told'], t: 'Told at home.' };
  const born = (y) => ({ y, about: true, birth: true, ...told }), died = (y) => ({ y, date: String(y), death: true, ...told });
  data.people[0].parents = ['dad', 'mum'];
  data.people.push(
    { id: 'dad', name: 'Peter', living: true, parents: ['otto', 'greta'] }, { id: 'mum', name: 'Christina', living: true, parents: ['ed', null] },
    { id: 'otto', name: 'Otto Example', life: 'about 1920–1990', conf: 'P', parents: [], lead: 'Kept a shop.', facts: [born(1920), died(1990)] },
    { id: 'greta', name: 'Marguerite Vandersloot', life: 'about 1924–2001', conf: 'P', parents: [], lead: 'Sang.', facts: [born(1924), died(2001)] },
    { id: 'ed', name: 'Ed Quill', life: 'dates unknown', conf: 'P', parents: [], lead: 'Fished.', facts: [{ y: 1930, undated: true, ...told }] });
  data.sources.push({ id: 'told', i: 1, y: 2026, cat: 'Family account', title: 'What Sam remembers', p: ['otto', 'greta', 'ed'], note: 'The grandparents.', cite: 'Told by Sam.', read: 'told' });
  return data;
}
const bricks = (id) => parents(id).reduce((n, k) => n + bricks(k), 1);
for (const [width, height] of [[1440, 900], [390, 844]])
  test('every name on the tree can be read at ' + width, async () => {
    const page = await open('', width, height);
    const [cut, small, count] = await page.evaluate(async () => {
      await document.fonts.ready;
      const all = [...document.querySelectorAll('.cell')], id = (n) => n.dataset.person;
      return [
        all.filter((n) => n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1).map(id),
        all.filter((n) => parseFloat(getComputedStyle(n.querySelector('.brick-name')).fontSize) < 9.5).map(id), all.length,
      ];
    });
    assert.deepEqual({ cut, small }, { cut: [], small: [] });
    // Someone reached by two lines has a brick on each.
    assert.equal(count, bricks(start));
  });
for (const [width, height] of [[1440, 900], [390, 844]])
  test('a tree of three generations fills the screen at ' + width, async () => {
    show(young());
    try {
      const page = await open('', width, height);
      const [wall, cut, widths] = await page.evaluate(async () => {
        await document.fonts.ready;
        const all = [...document.querySelectorAll('.cell')], box = document.querySelector('.wall').getBoundingClientRect();
        const cut = all.filter((n) => n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1).map((n) => n.dataset.person);
        return [box.right, cut, ['otto', 'greta', 'ed'].map((id) => document.querySelector('[data-person="' + id + '"]').getBoundingClientRect())
          .map((r) => (r.right > box.right - 2 ? r.width : 0))];
      });
      assert(wall > width - 30, 'The tree ends at ' + wall);
      assert.deepEqual(cut, []);
      for (const w of widths) assert(w > width / 3, 'A grandparent is ' + w + ' wide');
      assert.deepEqual(await tour(page, tabs), []);
    } finally {
      show(undefined);
    }
  });
test('a living person is a name on the tree with no page to open', async () => {
  for (const p of people.filter((p) => p.living)) {
    const page = await open('#person-' + p.id);
    assert.equal(await page.$('.life'), null);
    assert.equal(await page.$eval('.cell[data-person="' + p.id + '"]', (n) => n.innerText.trim()), p.name.split(' ')[0]);
  }
});
if (dead.length)
  test('a name on the tree opens a life, and closing it returns', async () => {
    const page = await open('');
    await page.click('.cell[data-person="' + dead[0].id + '"]');
    assert.equal(await page.$eval('.life h1', (n) => n.textContent), dead[0].name);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.life'));
    assert.deepEqual(page.problems, []);
  });
if (stories.length)
  for (const width of [1440, 390])
    test('a link to a story lands on it at ' + width, async () => {
      const page = await open('#story-' + stories[0].id, width);
      await page.evaluate(() => document.fonts.ready.then(() => new Promise(requestAnimationFrame)));
      const [top, atEnd] = await page.evaluate((title) => {
        const life = document.querySelector('.life');
        return [[...document.querySelectorAll('.passage h2')].find((n) => n.textContent === title)?.getBoundingClientRect().top, life.scrollTop + life.clientHeight >= life.scrollHeight - 2];
      }, stories[0].title);
      // A short life ends before its story can reach the top.
      assert(top > 40 && top < (atEnd ? 900 : 300), 'The story starts at ' + top);
    });
const scanned = sources.find((s) => s.scan && s.read !== 'tree');
if (scanned)
  for (const width of [1440, 390])
    test('a document opens, turns and closes at ' + width, async () => {
      const page = await open('#documents', width);
      await page.click('[data-source="' + scanned.id + '"]');
      await page.waitForFunction(() => document.querySelector('.photo .stage img')?.naturalWidth > 100);
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('#view').open);
      assert.deepEqual(page.problems, []);
    });
const pointed = sources.filter((s) => s.scan && s.focus);
for (const [width, height] of [[1440, 900], [390, 844]])
  for (const d of [pointed[0], pointed.find((s) => Array.isArray(s.original) && s.original.length > 1)].filter(Boolean))
    test('the page of ' + d.id + ' opens whole, centered and clear of the bars at ' + width, async () => {
      const page = await open('#record-' + d.id, width, height);
      await page.waitForFunction(() => document.querySelector('.photo .stage img')?.naturalWidth > 100 && document.querySelector('.stage-tools a'));
      const see = () => page.evaluate(() => {
        const box = (n) => n.getBoundingClientRect(), img = document.querySelector('.photo .stage img'), p = box(img), f = box(document.querySelector('.photo'));
        return { scale: new DOMMatrix(getComputedStyle(img).transform).a, middle: Math.abs(p.left + p.right - f.left - f.right) < 3, inside: p.left >= f.left && p.right <= f.right && p.top >= f.top && p.bottom <= f.bottom,
          covered: [...document.querySelectorAll('.stage-tools, .notes')].some((n) => { const b = box(n); return b.width && b.top < p.bottom && b.bottom > p.top && b.left < p.right && b.right > p.left; }) };
      });
      assert.deepEqual(await see(), { scale: 1, middle: true, inside: true, covered: false });
      await page.click('.to-entry');
      assert((await see()).scale > 1, 'Go to the entry does not move closer');
    });
const worded = sources.find((s) => s.scan && s.transcription);
if (worded)
  test('the words of a page are beside it', async () => {
    const page = await open('#record-' + worded.id);
    assert.equal(await page.$eval('#view blockquote', (n) => [...n.children].map((p) => p.textContent).join('\n')), worded.transcription.trim().split(/\s*\n\s*/).join('\n'));
  });
const told = stories.find((s) => s.parts.some((p) => p.src.some((k) => sources.find((d) => d.id === k)?.scan)));
if (told)
  for (const [width, height] of [[1440, 900], [390, 844]])
    test('Back and Close leave a record for the same place in the same life at ' + width, async () => {
      const page = await open('#person-' + told.person, width, height);
      const where = () => page.evaluate(() => [location.hash, document.querySelector('.life h1')?.textContent, Math.round(document.querySelector('.life')?.scrollTop)]);
      const openOne = async () => {
        await page.evaluate(() => [...document.querySelectorAll('.spine [data-source]')].find((n) => n.getBoundingClientRect().top > 80).click());
        await page.waitForFunction(() => document.querySelector('#view').open);
      };
      const closed = () => page.waitForFunction(() => !document.querySelector('#view').open).then(() => new Promise((done) => setTimeout(done, 100)));
      await page.evaluate(() => document.fonts.ready.then(() => document.querySelector('.life').scrollTo({ top: 600, behavior: 'instant' })));
      const before = await where();
      assert(before[2] > 300);
      await openOne();
      await page.evaluate(() => history.back());
      await closed();
      assert.deepEqual(await where(), before);
      await openOne();
      await page.click('[aria-label="Close document"]');
      await closed();
      assert.deepEqual(await where(), before);
      // Neither way leaves a step behind, so the next Back leaves the life.
      const steps = await page.evaluate(() => history.length);
      await openOne();
      await page.click('#view .use');
      await page.waitForFunction((hash) => location.hash !== hash, {}, before[0]);
      assert.equal(await page.evaluate(() => history.length), steps);
      await page.evaluate(() => history.back());
      await page.waitForFunction((hash) => location.hash === hash, {}, before[0]);
      await new Promise((done) => setTimeout(done, 100));
      assert.deepEqual(await where(), before);
      assert.deepEqual(page.problems, []);
    });
// A page beside a short life makes it taller, and it is laid out after the text.
if (scanned) test('Back returns to the same place in a life of one short story', async () => {
  const data = young(), otto = data.people.find((p) => p.id === 'otto');
  data.atlas.places.cork = ['Cork', -8.47, 51.9, 'IE'];
  otto.facts[0].place = 'cork';
  const { compare, ...record } = scanned;
  data.sources.push({ ...record, id: 'page', p: ['otto'], tall: true });
  if (scanned.i === 1) data.sources[0].i = 1e6;
  otto.facts.pop();
  Object.assign(otto, { life: 'about 1890', facts: [{ ...otto.facts[0], y: 1890, src: ['page'] }] });
  data.atlas.stories.push({ id: 'shop', person: 'otto', title: 'The shop', c: 'F', parts: [{ y: 1890, date: 'About 1890', place: 'cork', src: ['page'], t: 'It sold nails.' }] });
  show(data);
  try {
    const page = await open('#person-otto');
    await page.waitForSelector('.desk .clip');
    const where = () => page.evaluate(() => [location.hash, Math.round(document.querySelector('.life').scrollTop)]);
    await page.evaluate(() => document.fonts.ready.then(() => document.querySelector('.life').scrollTo({ top: 9999, behavior: 'instant' })));
    const before = await where();
    assert(before[1] > 100);
    await page.$eval('.spine [data-source]', (n) => n.click());
    await page.waitForFunction(() => document.querySelector('#view').open);
    await page.click('#view .use');
    await page.waitForFunction(() => location.hash !== '#person-otto');
    await page.evaluate(() => history.back());
    await page.waitForFunction(() => location.hash === '#person-otto');
    await new Promise((done) => setTimeout(done, 100));
    assert.deepEqual(await where(), before);
  } finally {
    show(undefined);
  }
});
test('says what an adoptive ancestor is, and shows a first name alone without brackets', async () => {
  const data = young(), old = (id, name, as) => ({ ...data.people.find((p) => p.id === 'ed'), id, name, as, parents: [] });
  Object.assign(data.people.find((p) => p.id === 'otto'), { as: 'adoptive father', parents: ['great', 'step'] });
  data.people.push(old('great', 'Ann Example', 'adoptive father'), old('step', 'Bea Example', 'stepmother'));
  data.people.find((p) => p.id === 'ed').parents = ['keeper', null];
  data.people.push(old('keeper', 'Cal Quill', 'guardian'));
  Object.assign(data.people.find((p) => p.id === 'greta'), { name: 'Dorothy', married: true });
  show(data);
  try {
    const page = await open(''), says = (id) => page.$eval('[data-person="' + id + '"]', (n) => n.getAttribute('aria-label').split('. ').find((s) => s.includes('’s ')));
    assert.deepEqual(await Promise.all(['otto', 'great', 'step', 'keeper'].map(says)), ['Sam’s adoptive grandfather', 'Sam’s adoptive great-grandfather', 'Sam’s step-great-grandmother', 'Ed’s guardian']);
    assert.equal(await page.$eval('[data-person="greta"] .brick-name', (n) => n.innerText.trim()), 'Dorothy');
  } finally {
    show(undefined);
  }
});
if (sources.length > 1)
  test('turning from a linked record keeps the address in step', async () => {
    const page = await open('#record-' + sources[0].id);
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(() => location.hash), '#record-' + sources[1].id);
    assert.equal(await page.$eval('#view h2', (n) => n.textContent), sources[1].title);
  });
for (const [width, height] of [[1440, 900], [390, 844]])
  test('the keyboard goes back to where it was, and a place stands clear of its sheet at ' + width, async () => {
    const data = young();
    data.atlas.places.cork = ['Cork', -8.47, 51.9, 'IE'];
    for (const id of ['otto', 'greta', 'ed']) data.people.find((p) => p.id === id).facts[0].place = 'cork';
    show(data);
    try {
      const page = await open('', width, height), focused = () => page.evaluate(() => { const { person, place } = document.activeElement.dataset; return person || place || document.activeElement.getAttribute('aria-label'); });
      await page.focus('[data-person="greta"]');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.life');
      await page.keyboard.press('Escape');
      assert.equal(await focused(), 'greta');
      await page.click('[data-page="places"].tab');
      await page.focus('.pin');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.place-sheet:not([hidden])');
      assert.equal(await focused(), 'Close');
      await new Promise((done) => setTimeout(done, 600));
      const clear = await page.evaluate(() => {
        const pin = document.querySelector('.pin i').getBoundingClientRect(), sheet = document.querySelector('.place-sheet').getBoundingClientRect();
        return pin.top > 0 && (pin.bottom < sheet.top || pin.right < sheet.left);
      });
      assert(clear, 'The sheet covers its own place');
      await page.keyboard.press('Enter');
      assert.equal(await focused(), 'cork');
      assert.deepEqual(page.problems, []);
    } finally {
      show(undefined);
    }
  });
const paged = sources.find((s) => s.scan && Array.isArray(s.original) && s.original.length > 1);
if (paged)
  test('a record of several pages turns to each of them', async () => {
    const page = await open('#record-' + paged.id);
    const at = (n) => page.waitForFunction((n) => document.querySelector('.photo .stage img')?.src.endsWith(n), {}, n);
    await at('/v' + paged.i + '.jpg');
    await page.click('[aria-label="Next page"]');
    await at('/v' + paged.i + '-2.jpg');
    assert.deepEqual(page.problems, []);
  });
test('the timeline is in the order of the dates', async () => {
  const page = await open('#timeline');
  const days = (await page.$$eval('.moment time', (all) => all.map((n) => n.textContent))).map((t) => /^\d+ [A-Z][a-z]+ \d{4}$/.test(t) && Date.parse(t + ' UTC')).filter((d) => d !== false);
  assert.deepEqual(days, days.toSorted((a, b) => a - b));
});
const lived = dead.filter((p) => p.facts.some((f) => f.place) || stories.some((s) => s.person === p.id && s.parts.some((x) => x.place)));
if (lived.length)
  test('the map counts people, shows whose side they are on, and opens the life of one alone', async () => {
    const page = await open('#places');
    const pins = await page.$$eval('.pin', (all) => all.map((n) => ({ place: n.dataset.place, count: +n.querySelector('i').textContent, label: n.getAttribute('aria-label') })));
    for (const p of pins) assert(p.count <= lived.length && p.label.includes(p.count === 1 ? ', ' : ', ' + p.count + ' people'), p.label);
    const strokes = await page.$$eval('.trail .kin-line:not(.under)', (all) => all.map((n) => getComputedStyle(n).strokeDasharray));
    assert(strokes.every((s) => s === 'none'));
    const alone = pins.find((p) => p.count === 1);
    if (!alone) return;
    await page.$eval('.pin[data-place="' + alone.place + '"]', (n) => n.click());
    const name = await page.$eval('.life h1', (n) => n.textContent);
    assert(alone.label.includes(', ' + name + ' · '), alone.label + ' opened ' + name);
  });
test('a line on the map has the color of its side, and is weaker where the parent is not proven', async () => {
  const data = young(), fact = (p, place) => (data.people.find((x) => x.id === p).facts[0].place = place);
  Object.assign(data.atlas.places, { cork: ['Cork', -8.47, 51.9, 'IE'], york: ['York', -1.08, 53.96, 'GB-ENG'], bergen: ['Bergen', 5.32, 60.39, 'NO'], boston: ['Boston', -71.06, 42.36, 'US'] });
  const old = (id, name, conf) => ({ ...data.people.find((p) => p.id === 'ed'), id, name, conf, facts: [{ y: 1890, about: true, birth: true, c: 'F', src: ['told'], t: 'Told.' }], life: 'born about 1890' });
  data.people.push(old('sure', 'Ann Example', 'P'), old('weak', 'Bo Quill', 'B'));
  data.people.find((p) => p.id === 'otto').parents = [null, 'sure'];
  data.people.find((p) => p.id === 'ed').parents = ['weak', null];
  for (const [p, place] of [['otto', 'boston'], ['ed', 'york'], ['sure', 'cork'], ['weak', 'bergen']]) fact(p, place);
  show(data);
  try {
    const page = await open('#places');
    const lines = await page.$$eval('.trail .kin-line:not(.under)', (all) => all.map((n) => [n.classList.contains('tone0') ? 0 : 1, n.classList.contains('past')]));
    assert.deepEqual(lines.sort(), [[0, false], [1, true]]);
    assert.deepEqual(await page.$$eval('.sides span', (all) => all.map((n) => n.textContent)), ['Peter’s line', 'Christina’s line']);
  } finally {
    show(undefined);
  }
});
const mover = dead.find((p) => new Set(p.facts.map((f) => f.place).filter(Boolean)).size > 1);
if (mover)
  test('following a life moves the map from place to place', async () => {
    const page = await open('#places-' + mover.id);
    const now = () => page.$eval('.strip [aria-current="true"]', (n) => n.textContent), first = await now();
    await page.click('[aria-label="Later"]');
    assert.notEqual(await now(), first);
    assert.deepEqual(page.problems, []);
  });
if (dead.length)
  test('search finds a person, with or without accents', async () => {
    const p = dead.find((x) => /[^\x00-\x7f]/.test(x.name)) || dead[0];
    const page = await open('');
    await page.click('[aria-label="Search the atlas"]');
    await page.type('#modal input', p.name.normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
    assert((await page.$$eval('#modal .match strong', (all) => all.map((n) => n.textContent))).includes(p.name));
  });
test('a copied link says when it opens on this computer only', async () => {
  const page = await open('');
  await page.browserContext().overridePermissions(site, ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
  await page.click('[aria-label="Share the atlas"]');
  assert.match(await page.waitForSelector('.toast').then((n) => n.evaluate((n) => n.textContent)), /on this computer only/);
});
test('an empty atlas opens on every page', async () => {
  show(blank('Ada', 'Test'));
  for (const width of [1440, 390]) {
    const page = await open('', width);
    assert.deepEqual(await tour(page, tabs), []);
    assert.deepEqual(page.problems, []);
  }
  show(undefined);
});
