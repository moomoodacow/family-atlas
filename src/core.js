// The data and family helpers that the interface builds on.
// Everything about this family lives in family/*.json. Nothing here names a person.
const { people: P, sources: D, atlas } = DATA;
const { stories, places } = atlas;
const people = Object.fromEntries(P.map((p) => [p.id, p]));
const docs = Object.fromEntries(D.map((d) => [d.id, d]));
for (const d of D) if (d.scan) d.thumb = "t" + d.i + ".webp";
const GRADES = { P: "Proven", B: "Probable", F: "Family account", U: "Unknown" };
const unique = (list) => [...new Set(list)];
const normalize = (s) =>
  String(s || "").toLowerCase().replace(/[łøđßæœ]/g, (c) => ({ ł: "l", ø: "o", đ: "d", ß: "ss", æ: "ae", œ: "oe" })[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const parentsOf = (id) => people[id].parents.filter(Boolean);
// Far enough back, two lines can meet in the same person. The tree is walked a generation at a time, so the nearest child comes first.
const childrenOf = { [atlas.start]: [] };
for (let level = [atlas.start]; level.length; ) {
  const next = [];
  for (const id of level)
    for (const k of parentsOf(id)) {
      if (!childrenOf[k]) next.push(k);
      (childrenOf[k] ||= []).push(id);
    }
  level = next;
}
/** Every line from the person at the centre out to this one, the shortest first. */
const lineages = (id) =>
  (id === atlas.start ? [[id]] : childrenOf[id].flatMap((k) => lineages(k).map((line) => [...line, id]))).sort((a, b) => a.length - b.length);
const lineage = (id) => lineages(id)[0];
const sideOf = (id) => lineage(id)[1] || null;
/** Which of the two colors of the tree a person has: 0, 1, or -1 for the person at the start. */
function toneOf(id) {
  const side = branch === "both" ? sideOf(id) : branch;
  return side ? people[atlas.start].parents.indexOf(side) : -1;
}
const firstName = (id) => people[id].name.split(" ")[0];

/** Mother or father of the next person in. people.json lists the father first, and `as` gives another word: "mother" for a second mother, "adoptive father". */
const roleOf = (id) => people[id].as || (people[childrenOf[id][0]].parents[0] === id ? "father" : "mother");
const capital = (s) => s[0].toUpperCase() + s.slice(1);
/** One line of the family for each parent of the person at the start. */
const lines = parentsOf(atlas.start).map((id) => ({ id, label: people[id].name.split(" ")[0] }));
/** A living person is a name on the tree and nothing more, so there is no page to open. */
const pathOf = (id) => (people[id].living ? "" : "person-" + id);
/** What this person is to the one at the centre. One weak link makes the whole line weak. */
function position(id) {
  const chain = lineage(id).slice(1), depth = chain.length;
  if (!depth) return "";
  const grades = chain.map((k) => people[k].conf);
  const doubt = grades.some((c) => "UF".includes(c)) ? "possible " : grades.includes("B") ? "probable " : "";
  const step = ["", "", "grand", "great-grand", "great-great-grand"][depth] ?? (depth === 5 ? "3rd" : depth - 2 + "th") + " great-grand";
  const role = roleOf(id), [, kind, parent] = /^(.*?)(father|mother|parent)$/i.exec(role) || [];
  // "Guardian" has no older form, so it is said of the child. "Adoptive" goes before the whole step: adoptive great-grandfather.
  if (!parent && depth > 1) return firstName(chain[depth - 2]) + "’s " + doubt + role;
  return firstName(atlas.start) + "’s " + doubt + (depth > 1 ? kind.replace(/^step$/i, "$&-") + step + parent : role);
}

/** Text in the data can link a person, [Amos](amos), and nothing else. */
const LINK = /\[([^\]]+)\]\((\w+)\)/g;
const plain = (s) => s.replace(LINK, "$1");
/** A picture of the time or the place shows neither the family nor a fact, so it never speaks for a passage. */
const isContext = (k) => docs[k].read === "context";
/** The sources with a page to show, records first. */
const scansOf = (list) => list.filter((k) => docs[k].scan).sort((a, b) => isContext(a) - isContext(b));
const recordsOf = (list) => scansOf(list).filter((k) => !isContext(k));
/** What a source is, in a few words. */
const kindOf = (d) => d.cat + (d.read === "tree" ? "" : " · " + d.y) + (d.read === "context" ? " · not the family" : "");

const MONTH = /(?:(\d{1,2}) )?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* /;
/** A sortable day within the year, or 0 when the date names no month. */
function dayOf(date = "") {
  const m = MONTH.exec(date);
  return m ? (1 + "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(m[2]) / 3) * 32 + Number(m[1] || 0) : 0;
}
/** Order by year, then by day among the rows that have one. A row without a month keeps its place. */
function byDate(rows) {
  rows.sort((a, b) => a.y - b.y);
  for (const y of new Set(rows.map((r) => r.y))) {
    const at = [...rows.keys()].filter((i) => rows[i].y === y && dayOf(rows[i].date));
    const sorted = at.map((i) => rows[i]).sort((a, b) => dayOf(a.date) - dayOf(b.date));
    at.forEach((i, k) => (rows[i] = sorted[k]));
  }
}

/** The date as it is shown. An undated fact still has a year, but only to keep its place in the order. */
const whenOf = (f) => f.date || (f.undated ? "Date unknown" : (f.about ? "About " : "") + f.y);
/**
 * One life in date order. A story about this person supplies its dated passages, and a plain
 * fact with the same year and lead source is folded into the passage that already tells it, unless the fact is marked `apart`.
 */
const lives = new Map();
function lifeOf(id) {
  if (lives.has(id)) return lives.get(id);
  const rows = [];
  for (const s of stories)
    if (s.person === id)
      s.parts.forEach((part, i) =>
        rows.push({
          ...part, id, story: s, slug: s.id + (i ? "-" + (i + 1) : ""),
          title: i ? part.h : s.title, c: part.c || s.c, facts: [], lead: recordsOf(part.src)[0] || part.src.find((k) => !isContext(k)),
        }));
  people[id].facts.forEach((f, k) => {
    const lead = f.lead || recordsOf(f.src).find((s) => docs[s].y === f.y) || recordsOf(f.src)[0] || f.src.find((k) => !isContext(k));
    const near = f.apart ? [] : rows.filter((r) => r.story && r.y === f.y && r.src.includes(f.lead || f.src[0]));
    const home = near.find((r) => r.lead === lead) || near[0];
    if (home) home.facts.push(f);
    else
      rows.push({
        ...f, id, slug: "e" + (k + 1), date: whenOf(f), facts: [f], lead,
        src: unique([lead, ...f.src]),
      });
  });
  byDate(rows);
  // A line on the map joins two dated records. It is never a claim about the route.
  let last;
  for (const r of rows) {
    if (r.place && !r.from && last && last !== r.place) r.from = last;
    if (r.place) last = r.place;
  }
  lives.set(id, rows);
  return rows;
}
/**
 * The two ends of a life, each with the date as well as it is known, the place and the page it rests on.
 * With no record of a death, the last page that shows the person alive says so.
 */
function ends(id) {
  const p = people[id], rows = lifeOf(id);
  const from = (fact) => {
    const row = rows.find((r) => r.facts.includes(fact));
    const src = fact.lead || recordsOf(fact.src)[0] || fact.src.find((k) => !isContext(k));
    return { when: whenOf(fact), c: fact.c, place: fact.place, src, row };
  };
  const born = p.facts.find((f) => f.birth), died = p.facts.find((f) => f.death), after = /after (\d+)$/.exec(p.life);
  const last = after && (rows.findLast((r) => r.y <= +after[1]) || rows[0]);
  return {
    born: born && from(born),
    died: died ? from(died) : after && { when: after[0].replace("a", "A"), c: "P", src: last.lead, row: last },
  };
}
/** Everyone's moments, with the people who share a page in the same year brought together. */
function moments(ids) {
  const groups = new Map();
  for (const id of ids)
    for (const row of lifeOf(id).filter((r) => !r.undated)) {
      const key = row.y + row.lead;
      if (!groups.has(key)) groups.set(key, { y: row.y, lead: row.lead, rows: [] });
      groups.get(key).rows.push(row);
    }
  for (const g of groups.values()) g.rows.sort((a, b) => !!b.story - !!a.story);
  const all = [...groups.values()], day = (r) => dayOf(r.date) || Infinity;
  for (const g of all) g.date = g.rows.reduce((a, b) => (day(b) < day(a) ? b : a)).date;
  byDate(all);
  return all;
}
/** Stories told in someone else's life that rest on the same page. */
const toldElsewhere = (row) =>
  stories.filter((s) => s.person !== row.id && s.parts.some((q) => q.src.includes(row.lead) && Math.abs(q.y - row.y) < 2) &&
    s.parts.some((q) => q.t.includes("](" + row.id + ")")));

/** Mercator, in units of one degree of longitude. It keeps the shape of a town or a county true at any zoom. */
const mercator = (lat) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
/** The map is centered on this family. Its edge falls in the widest stretch of the globe with no family in it. */
const MIDDLE = (() => {
  const at = unique(Object.values(places).map((p) => p[1])).sort((a, b) => a - b);
  if (!at.length) return 0;
  const gaps = at.map((lon, i) => [(i ? at[i - 1] : at.at(-1) - 360) - lon, lon]).sort((a, b) => a[0] - b[0]);
  const [wide, lon] = gaps[0], middle = lon + wide / 2 + 180;
  return middle > 180 ? middle - 360 : middle;
})();
/** The country with the most places. Anywhere else is shown with the seas around it. */
const HOME = Object.entries(Object.groupBy(Object.values(places), (p) => p[3])).sort((a, b) => b[1].length - a[1].length)[0]?.[0];
function chartXY(key) {
  const [, lon, lat] = places[key], x = lon - MIDDLE;
  return [x > 180 ? x - 360 : x < -180 ? x + 360 : x, SHEET.mid - mercator(lat)];
}
const placeFlag = (key) => places[key][3] && flag(places[key][3]);
const placeName = (key) => places[key][0].split(" · ")[0];
/** One line for one entry, for lists and menus. */
const gist = (row) => row.title || plain(row.t).split(/(?<=[.?]) /)[0];
/** A test for whether some text holds every word that was typed. */
function matcher(typed) {
  const terms = normalize(typed).split(/\s+/).filter(Boolean);
  return terms.length > 0 && ((...text) => { const all = normalize(text.flat(2).join(" ")); return terms.every((t) => all.includes(t)); });
}
const shortPlace = (key) => placeName(key).split(",")[0];
