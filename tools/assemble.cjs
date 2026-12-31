'use strict';
// Checks the family data and puts the site together. Every rule here exists because breaking it once misled a reader.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const at = (...parts) => path.join(root, ...parts);
/** Some Windows tools start a file with a hidden mark, which JSON does not allow. */
const text = (f) => fs.readFileSync(at(f), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
/** An error whose message is all there is to read. Where it was found in this file helps nobody. */
const plain = (message) => Object.assign(new Error(message), { stack: message });
const json = (f) => {
  try { return JSON.parse(text(f)); } catch (e) { throw plain(f + ' is not valid JSON: ' + e.message); }
};
// These are public, so each one is named here on purpose.
const assets = ['relief.webp', 'type.woff2', 'italic.woff2', 'ui.woff2', 'fonts.txt'];
const PARTS = ['core', 'ui', 'map', 'tree', 'life', 'pages', 'reader', 'app'];
const GRADES = ['P', 'B', 'F', 'U'];
const COLORS = ['paper', 'ink', 'accent', 'first', 'second', 'land', 'sea'];

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, share) => rgb(a).map((v, i) => v * share + rgb(b)[i] * (1 - share));
const light = (c) => c.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => ((x, y) => (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05))(light(a), light(b));
/** The family's colors must be readable, whatever they are. 4.5 is the WCAG AA line for text. */
function checkBrand(brand) {
  for (const k of COLORS) assert(/^#[0-9a-f]{6}$/i.test(brand[k] || ''), 'brand.json needs "' + k + '" as #rrggbb');
  const card = mix(brand.paper, '#ffffff', 0.42), soft = mix(brand.ink, brand.paper, 0.74);
  const pairs = {
    'ink on paper': [rgb(brand.ink), rgb(brand.paper), 7], 'soft ink on paper': [soft, rgb(brand.paper), 4.5],
    'accent on paper': [rgb(brand.accent), rgb(brand.paper), 4.5], 'white on accent': [[255, 255, 255], rgb(brand.accent), 4.5],
    'ink on first': [rgb(brand.ink), rgb(brand.first), 4.5], 'ink on second': [rgb(brand.ink), rgb(brand.second), 4.5], 'ink on cards': [rgb(brand.ink), card, 7],
  };
  for (const [name, [a, b, least]] of Object.entries(pairs))
    assert(contrast(a, b) >= least, 'brand.json: ' + name + ' has a contrast of ' + contrast(a, b).toFixed(1) + ' and needs ' + least);
  assert(Math.hypot(...rgb(brand.first).map((v, i) => v - rgb(brand.second)[i])) > 45, 'brand.json: "first" and "second" are too alike to tell the two sides of the tree apart');
}

const FIELDS = {
  person: ['id', 'name', 'surname', 'alt', 'as', 'life', 'conf', 'parents', 'origin', 'gap', 'married', 'lead', 'facts', 'relatives'],
  relative: ['as', 'name', 'life', 'c', 'src', 't'],
  living: ['id', 'name', 'living', 'parents', 'as'],
  fact: ['y', 'date', 'undated', 'about', 'birth', 'death', 'c', 'src', 'lead', 'place', 't', 'apart'],
  source: ['id', 'i', 'y', 'cat', 'title', 'p', 'note', 'cite', 'url', 'read', 'scan', 'original', 'crop', 'focus', 'detail', 'spots', 'tone', 'tall', 'compare', 'transcription', 'transcriptionExcerpt', 'translation'],
  story: ['id', 'person', 'title', 'c', 'pic', 'note', 'parts'],
  passage: ['y', 'date', 'h', 'place', 'from', 'src', 'c', 't'],
  question: ['id', 'title', 'people', 'trail', 'next', 'ask'],
  step: ['t', 'src'],
};
const READ = ['image', 'paper', 'index', 'web', 'tree', 'told', 'context'];
/** One record can be several pictures: the two sides of a card, the pages of a file. */
const originals = (d) => [d.original].flat();
const pictures = (d) => originals(d).map((_, n) => 'v' + d.i + (n ? '-' + (n + 1) : '') + '.jpg');
const isList = Array.isArray, isText = (v) => typeof v === 'string' && v.trim() !== '';

/** Each child with each known parent: how old the parent was at the birth, and how many years too late the birth came if the parent had died. A father can die before a birth. */
function births(people) {
  const byId = new Map(people.map((p) => [p.id, p])), of = (p, end) => p.facts?.find?.((f) => f[end] && !f.undated) || {};
  return people.flatMap((child) => (isList(child.parents) ? child.parents : []).flatMap((id, place) => {
    const parent = byId.get(id);
    if (!parent) return [];
    const born = of(child, 'birth'), died = of(parent, 'death'), mother = /mother/i.test(parent.as || (place ? 'mother' : 'father'));
    return { child, parent, mother, born: born.y, died: died.y, age: born.y - of(parent, 'birth').y, late: born.y - died.y - (mother ? 0 : 1), exact: !born.about && !died.about };
  }));
}

/** Everything that is wrong with the data, in plain words, all at once. An empty list means that it is sound. */
function problems({ people, sources, atlas, brand }) {
  const out = [], say = (ok, text) => ok || out.push(text);
  try { checkBrand(brand); } catch (e) { out.push(e.message); }
  for (const [name, list] of Object.entries({ people, sources, 'atlas stories': atlas.stories, 'atlas notes': atlas.notes, 'atlas featured': atlas.featured, 'atlas about': atlas.about }))
    if (!isList(list)) return [...out, name + ' must be a list, [ ]'];
  if (!atlas.places || isList(atlas.places)) return [...out, 'atlas.json needs "places": { }'];
  const byId = new Map(people.map((p) => [p.id, p])), refs = new Map(sources.map((d) => [d.id, d]));
  const twice = (values, what) => values.filter((v, i) => values.indexOf(v) !== i).forEach((v) => out.push('Two ' + what + ' ' + v));
  twice(people.map((p) => p.id), 'people have the id');
  twice(sources.map((d) => d.id), 'sources have the id');
  twice(sources.map((d) => d.i), 'sources have the number');
  twice(atlas.stories.map((s) => s.id), 'stories have the id');
  for (const { id } of [...people, ...sources]) say(/^\w+$/.test(id || ''), 'Use only letters, digits and _ in the id "' + id + '"');

  const fields = (o, kind, where) => Object.keys(o).forEach((k) => say(FIELDS[kind].includes(k), where + ': "' + k + '" is not a field here. Known: ' + FIELDS[kind].join(', ')));
  /** Keeps a broken list from stopping the rest of the checks. */
  const list = (v, name, where) => (isList(v) ? v : (out.push(where + ': "' + name + '" must be a list, such as ["one"]'), []));
  const cited = (v, where) => {
    const all = list(v, 'src', where);
    say(!isList(v) || all.length, where + ': name at least one source in "src"');
    all.forEach((k) => say(refs.has(k), where + ': there is no source "' + k + '" in sources.json'));
    const src = all.map((k) => refs.get(k)).filter(Boolean);
    say(!src.length || src.some((d) => d.read !== 'context'), where + ': a picture of the time is not evidence. Add the record that says this');
    return src;
  };
  const known = (v, name, where) => list(v, name, where).forEach((k) => say(byId.has(k), where + ': there is no person "' + k + '" in people.json'));
  const graded = (c, where, name = '"c"') => say(GRADES.includes(c), where + ': ' + name + ' must be P, B, F or U');
  const placed = (k, where) => say(!k || atlas.places[k], where + ': there is no place "' + k + '" in atlas.json');
  // Only a record can prove something. A relative's tree or a story told at home is worth keeping, but not as proof.
  const proven = (c, src, where) => say(c !== 'P' || !src.length || src.some((d) => !['tree', 'told', 'context'].includes(d.read)), where + ': an online tree or a family account cannot make this proven. Use F, U or B, or add a record');
  // Text can link a person, [Walter](walter), and nothing else.
  const links = (text, where) => {
    for (const [, k] of text.matchAll(/\[[^\]]+\]\((\w+)\)/g)) say(byId.has(k), where + ': there is no person "' + k + '" to link to');
  };
  const prose = (text, where) => {
    if (!isText(text)) return void out.push(where + ': the text is missing');
    links(text, where);
    say(!/[[\]]|<\/?[a-z]|\*\*|https?:/i.test(text.replace(/\[[^\]]+\]\(\w+\)/g, '')), where + ': text can only link a person, [Walter](walter). No HTML, Markdown or web addresses');
  };
  /** The date a reader sees and the year used for the order must not tell different stories. */
  const dated = (f, where) => {
    say(Number.isInteger(f.y), where + ': "y" must be a year, such as 1911');
    const years = (String(f.date || '').match(/\b\d{4}\b/g) || []).map(Number);
    say(!years.length || years.some((y) => Math.abs(y - f.y) < 2), where + ': "date" says ' + f.date + ' but "y" says ' + f.y);
  };

  /** Nobody who may be alive is described. A hundred years is the usual line. */
  const past = (life) => /–(about )?\d{4}|died|buried/.test(life) || +/\d{4}/.exec(life)?.[0] < new Date().getFullYear() - 100;

  // The tree goes up from one person, so walking the parents must reach everyone. Two lines can meet, but nobody is their own ancestor.
  const seen = new Set();
  (function walk(id, line) {
    const of = line.length ? 'a parent of ' + line.at(-1) : 'the "start" of atlas.json';
    if (!byId.has(id)) return void out.push('There is no person "' + id + '", named as ' + of);
    if (line.includes(id)) return void out.push(id + ' is named as ' + of + ', and so as their own ancestor');
    seen.add(id);
    const p = byId.get(id), { parents } = p;
    if (!isList(parents) || !(parents.length === 0 || (parents.length === 2 && parents.some(Boolean)))) return void out.push(id + ': "parents" must be [] or exactly two, father first, with null for one not found');
    for (const k of parents.filter(Boolean)) walk(k, [...line, id]);
  })(atlas.start, []);
  for (const { child, parent, mother, born, died, age, late, exact } of births(people)) {
    say(!(age < 12), child.id + ' was born in ' + born + ' and the parent ' + parent.id + ' in ' + (born - age) + '. One of them is the wrong person');
    say(!(late > 0 && exact), child.id + ' was born in ' + born + ' and the ' + (mother ? 'mother ' : 'father ') + parent.id + ' died in ' + died + '. One of them is the wrong person');
  }
  for (const p of people) say(seen.has(p.id), p.id + ': not a direct ancestor of ' + atlas.start + '. Link them from a child\'s "parents", or take them out');

  for (const p of people) {
    say(isText(p.name), p.id + ': the name is missing');
    if (p.living) {
      for (const k of Object.keys(p)) say(FIELDS.living.includes(k), p.id + ': a living person is a name and nothing else. Take out "' + k + '"');
      say(!/\d/.test(p.name), p.id + ': a living person is a name and nothing else. Take the number out of it');
      continue;
    }
    fields(p, 'person', p.id);
    graded(p.conf, p.id, '"conf"');
    prose(p.lead, p.id + ', "lead"');
    say(isText(p.life), p.id + ': give a "life", such as "1889–1951" or "dates unknown"');
    const facts = list(p.facts, 'facts', p.id), birth = facts.filter((f) => f.birth), death = facts.filter((f) => f.death);
    say(facts.length, p.id + ': give at least one fact');
    say(birth.length < 2 && death.length < 2, p.id + ': only one fact can be the "birth", and only one the "death"');
    if (p.origin) {
      say(isText(p.origin.place), p.id + ': "origin" needs a "place"');
      say(!p.origin.country || flagFile(p.origin.country), p.id + ': there is no flag for the country code "' + p.origin.country + '"');
      say(birth.length, p.id + ': mark the fact that supports the birthplace with "birth": true');
    }
    const span = /^(?:about )?(\d{4})–(?:about )?(\d{4})$/.exec(p.life || '');
    if (span) {
      say(birth.length && death.length, p.id + ': "life" gives a birth and a death, so mark a fact "birth" and a fact "death"');
      say(+span[1] <= +span[2], p.id + ': the death comes before the birth in "life"');
      for (const [f, y] of [[birth[0], span[1]], [death[0], span[2]]]) say(!f || Math.abs(f.y - y) < 2, p.id + ': "life" says ' + y + ' but the fact says ' + f?.y);
    }
    say(death.length || !birth[0] || past(String(birth[0].y)) || past(p.life || ''), p.id + ': born in ' + birth[0]?.y + ' with no death. Treat them as living, or add the fact of the death');
    if (birth[0] && death[0]) say(birth[0].y <= death[0].y, p.id + ': the death comes before the birth');
    facts.forEach((f, n) => {
      const where = p.id + ', fact ' + (n + 1);
      fields(f, 'fact', where);
      dated(f, where);
      graded(f.c, where);
      prose(f.t, where);
      say(!(f.birth || f.death) || f.date || f.about || f.undated, where + ': a birth or death needs a "date", or "about": true, or "undated": true');
      const src = cited(f.src, where);
      proven(f.c, src, where);
      placed(f.place, where);
      if (f.lead) say(isList(f.src) && f.src.includes(f.lead), where + ': "lead" must be one of its sources');
    });
    if (p.relatives) list(p.relatives, 'relatives', p.id).forEach((r, n) => {
      const where = p.id + ', relative ' + (n + 1);
      fields(r, 'relative', where);
      say(isText(r.name) && isText(r.as), where + ': give a "name", and "as", such as "Brother"');
      say(isText(r.life) && past(r.life), where + ': "life" must show a death, or a birth more than 100 years ago. Leave out anyone who may be living');
      graded(r.c, where);
      proven(r.c, cited(r.src, where), where);
      if (r.t !== undefined) prose(r.t, where);
    });
  }
  for (const d of sources) {
    const where = 'source ' + d.id;
    fields(d, 'source', where);
    say(Number.isInteger(d.i) && Number.isInteger(d.y), where + ': "i" and "y" must be whole numbers');
    for (const k of ['title', 'cat', 'note', 'cite']) say(isText(d[k]), where + ': "' + k + '" is missing');
    if (isText(d.note)) links(d.note, where);
    say(READ.includes(d.read), where + ': "read" must be one of ' + READ.join(', '));
    say(!d.url || /^https:\/\//.test(d.url), where + ': the link must start with https://');
    say(!d.url || d.read !== 'told', where + ': something told at home has no link');
    say(d.url || d.scan || ['told', 'paper'].includes(d.read), where + ': give a "url" or a scan so that it can be checked. If you held the paper or stood at the stone, use "read": "paper"');
    say(!d.scan || (originals(d).length && originals(d).every(isText)), where + ': "scan" needs "original", the file name under records/, or a list of them for several pages');
    say(!d.scan || d.read === 'context' || /\bphoto(graph)?s?\b|portrait/i.test(d.cat) || isText(d.transcription), where + ': the page is shown without its words. Type them in "transcription", or only the lines about this family with "transcriptionExcerpt": true. Only a photograph needs none');
    if (d.spots) list(d.spots, 'spots', where).forEach((s) => say(isList(s) && isText(s[0]) && [4, 5].includes(s.length) && s.slice(1).every(Number.isFinite) && (s[4] ?? 1) >= 1 && (s[4] ?? 1) <= originals(d).length, where + ': a spot is ["Label", across, down, zoom], and the page number when there are several pages'));
    for (const k of ['focus', 'detail']) say(!d[k] || (isList(d[k]) && d[k].length === 3 && d[k].every(Number.isFinite)), where + ': "' + k + '" is [across, down, zoom]');
    known(d.p, 'p', where);
    if (d.compare) list(d.compare, 'compare', where).forEach((k) => say(k !== d.id && refs.has(k), where + ': there is no other source "' + k + '" to compare'));
  }
  for (const s of atlas.stories) {
    const about = 'story ' + s.id;
    fields(s, 'story', about);
    say(byId.has(s.person) && !byId.get(s.person).living, about + ': "person" must be someone in people.json who has died');
    say(isText(s.title), about + ': the title is missing');
    graded(s.c, about);
    say(!s.pic || (refs.get(s.pic)?.scan && refs.get(s.pic).read !== 'context'), about + ': "pic" must be a record or a family photograph with a scan');
    say(!s.note || atlas.notes.some((n) => n.id === s.note), about + ': there is no open question "' + s.note + '"');
    const parts = list(s.parts, 'parts', about);
    say(parts.length, about + ': give at least one passage in "parts"');
    parts.forEach((p, i) => {
      const where = about + ', passage ' + (i + 1);
      fields(p, 'passage', where);
      dated(p, where);
      say(isText(p.date), where + ': "date" is missing');
      say(!i || isText(p.h), where + ': every passage after the first needs a heading, "h"');
      if (p.c !== undefined) graded(p.c, where);
      proven(p.c || s.c, cited(p.src, where), where);
      prose(p.t, where);
      placed(p.place, where);
      placed(p.from, where);
    });
  }
  for (const n of atlas.notes) {
    fields(n, 'question', 'question ' + n.id);
    known(n.people, 'people', 'question ' + n.id);
    say(isText(n.title) && isText(n.next), 'question ' + n.id + ': give a "title" and the "next" record to look for');
    for (const k of ['next', 'ask']) if (isText(n[k])) prose(n[k], 'question ' + n.id + ', "' + k + '"');
    const trail = list(n.trail, 'trail', 'question ' + n.id);
    say(trail.length, 'question ' + n.id + ': give at least one step in "trail", what is known so far');
    trail.forEach((s, i) => {
      const where = 'question ' + n.id + ', step ' + (i + 1);
      fields(s, 'step', where);
      prose(s.t, where);
      if (!isList(s.src) || s.src.length) cited(s.src, where);
    });
  }
  say(atlas.featured.length <= 3, 'atlas.json: feature three stories at most');
  for (const k of atlas.featured) say(atlas.stories.some((s) => s.id === k && s.pic), 'atlas.json: to feature "' + k + '" it must be a story with a "pic"');
  for (const [k, p] of Object.entries(atlas.places))
    say(isList(p) && p.length === 4 && isText(p[0]) && Math.abs(p[1]) <= 180 && Math.abs(p[2]) <= 78 && (p[3] === null || flagFile(p[3])), 'place ' + k + ': write ["Name", longitude, latitude, "US"], with null when there is no country');
  const all = JSON.stringify({ people, sources, atlas });
  say(!/\b\d{3}[- ]\d{2}[- ]\d{4}\b/.test(all), 'Something looks like a Social Security number: ' + /.{0,25}\b\d{3}[- ]\d{2}[- ]\d{4}\b/.exec(all)?.[0].slice(0, 25) + '... Take it out');
  // A record can name someone who is still living. A first name that an ancestor shares is left to the reader.
  const gone = new Set(people.filter((p) => !p.living).flatMap((p) => [p, ...(isList(p.relatives) ? p.relatives : [])]).map((p) => String(p.name).split(' ')[0]));
  for (const first of new Set(people.filter((p) => p.living && isText(p.name)).map((p) => p.name.split(' ')[0]))) {
    const name = first.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
    const told = !gone.has(first) && new RegExp('(?<!\\p{L})' + name + '(\\]\\(\\w+\\))?( \\p{Lu}[\\p{L}.’\'-]*){0,3}[ ,(]+(is |was )?(born|aged?)(?!\\p{L})', 'u').exec(all);
    say(!told, 'A living person is a name and nothing else, but a text says "' + told?.[0] + '". Take out the age or the birth, and in a transcription the whole line');
  }
  return [...new Set(out)];
}
function check(data) {
  const wrong = problems(data);
  if (!wrong.length) return;
  throw plain(wrong.length + (wrong.length === 1 ? ' thing' : ' things') + ' to fix in family/:\n' + wrong.map((w) => '- ' + w).join('\n'));
}
/** The flag of a country code: ISO two letters, or GB-ENG, GB-SCT, GB-WLS and GB-NIR. */
const flagFile = (code) => {
  const file = at('assets', 'flags', String(code).toLowerCase() + '.svg');
  return code === String(code).toUpperCase() && fs.existsSync(file) && file;
};

const load = () => ({ people: json('family/people.json'), sources: json('family/sources.json'), atlas: json('family/atlas.json'), brand: json('family/brand.json') });
/** Every file of the site, by name. */
function assemble(data = load()) {
  check(data);
  const { people, sources, atlas, brand } = data;
  // What only the tools need stays out of the page, and so does the last name of a living person.
  const page = { people: people.map((p) => (p.living ? { ...p, name: p.name.split(' ')[0] } : p)), sources: sources.map(({ original, crop, ...d }) => (isList(original) && original.length > 1 ? { ...d, pages: original.length } : d)), atlas: { ...atlas, brand } };
  const script = '(()=>{"use strict";\nconst DATA=' + JSON.stringify(page) + ';\n' + PARTS.map((f) => text('src/' + f + '.js')).join('') + '\n})();';
  new vm.Script(script, { filename: 'app.js' });
  const colors = ':root{' + COLORS.map((k) => '--' + k + ':' + brand[k]).join(';') + '}\n';
  const files = new Map([
    ['index.html', text('src/page.html').replace('@@TITLE@@', () => atlas.title.replace(/[<&]/g, '')).replace('@@COLOR@@', () => brand.paper)],
    ['app.js', script],
    ['map.js', 'const MAP=' + text('assets/map.json')],
    ['app.css', text('src/base.css') + colors + text('src/app.css')],
    ['mark.svg', text('family/mark.svg')],
    ...assets.map((f) => [f, fs.readFileSync(at('assets', f))]),
  ]);
  for (const code of new Set([...Object.values(atlas.places).map((p) => p[3]), ...people.map((p) => p.origin?.country)].filter(Boolean)))
    files.set('flag-' + code.toLowerCase() + '.svg', fs.readFileSync(flagFile(code)));
  const scans = sources.filter((d) => d.scan);
  for (const d of scans)
    for (const name of [...pictures(d), 't' + d.i + '.webp']) {
      assert(fs.existsSync(at('family', 'scans', name)), 'No picture for source ' + d.id + '. Run: npm run images');
      files.set(name, fs.readFileSync(at('family', 'scans', name)));
    }
  return { files, counts: [people.length, sources.length, scans.length] };
}
module.exports = { assemble, births, check, problems, load, at, json, originals, pictures };
