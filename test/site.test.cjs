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
      const top = await page.evaluate((title) => [...document.querySelectorAll('.passage h2')].find((n) => n.textContent === title)?.getBoundingClientRect().top, stories[0].title);
      assert(top > 40 && top < 300, 'The story starts at ' + top);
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
test('an empty atlas opens on every page', async () => {
  show(blank('Ada', 'Test'));
  for (const width of [1440, 390]) {
    const page = await open('', width);
    assert.deepEqual(await tour(page, tabs), []);
    assert.deepEqual(page.problems, []);
  }
  show(undefined);
});
