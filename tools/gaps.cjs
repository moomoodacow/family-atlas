'use strict';
// What to look for next, nearest first. Run: npm run gaps
// It counts what is missing. It cannot tell which gap is easy, so read research/queue.md and research/log.md as well.
const { births, check, load } = require('./assemble.cjs');

/** The whole list as text. */
function gaps({ people, sources, atlas }) {
  const out = [];
  const byId = new Map(people.map((p) => [p.id, p])), refs = new Map(sources.map((d) => [d.id, d]));

  // Each person once, at the nearest place where they stand on the tree.
  const steps = new Map([[atlas.start, 0]]);
  for (const [id, n] of steps) for (const k of byId.get(id).parents) if (k && !steps.has(k)) steps.set(k, n + 1);
  const behind = (id, seen = new Set()) => (byId.get(id).parents.forEach((k) => k && !seen.has(k) && (seen.add(k), behind(k, seen))), seen.size);
  const near = [...steps].sort((a, b) => a[1] - b[1]).map(([id, n]) => ({ n, ...byId.get(id) }));
  const who = (p) => p.n + '  ' + p.name + (p.life ? ' (' + p.life + ')' : '') + ' [' + p.id + ']';
  const show = (title, rows) => rows.length && out.push('\n' + title + '\n' + rows.map((r) => '  ' + r).join('\n'));

  out.push(people.length + ' people, ' + sources.length + ' sources. The number is how many generations up from ' + byId.get(atlas.start).name.split(' ')[0] + '.');
  show('PARENTS NOT FOUND', near.filter((p) => p.parents.filter(Boolean).length < 2).map((p) =>
    who(p) + ': ' + (!p.parents.length ? 'both' : p.parents[0] ? 'mother' : 'father') + (p.gap ? '. ' + p.gap : '')));
  const grade = { B: 'probable', F: 'family account', U: 'unknown' };
  show('WEAK LINKS. Everyone behind one of these is only as sure as it is', near.filter((p) => grade[p.conf]).map((p) =>
    who(p) + ': ' + grade[p.conf] + ((n) => (n ? ', with ' + n + ' behind' : ''))(behind(p.id))));
  // None of these is impossible, so they are questions. The check stops what cannot be true.
  const second = new Map(near.map((p) => [p.id, []]));
  for (const { child, parent, mother, age, late } of births(people)) {
    const role = mother ? 'mother' : 'father';
    if (age > (mother ? 50 : 75)) second.get(parent.id).push('about ' + age + ' when ' + child.name + ' was born. Is this the ' + role + ', or someone of the same name?');
    if (late > 0) second.get(parent.id).push('died before ' + child.name + ' was born, if both years are right. Is this the ' + role + '?');
  }
  for (const { id, facts = [] } of people) {
    const [born, died] = ['birth', 'death'].map((k) => facts.find((f) => f[k] && !f.undated)?.y);
    if (died - born > 105) second.get(id).push('lived ' + (died - born) + ' years. Do the birth and the death belong to one person?');
  }
  show('WORTH A SECOND LOOK. Often two people merged into one', near.flatMap((p) => second.get(p.id).map((q) => who(p) + ': ' + q)));
  const restOn = (...reads) => near.flatMap((p) => (p.facts || [])
    .filter((f) => (f.birth || f.death) && f.src.every((k) => reads.includes(refs.get(k).read))).map((f) => who(p) + ': ' + (f.birth ? 'birth' : 'death') + ', ' + f.src.join(', ')));
  show('BIRTHS AND DEATHS KNOWN ONLY FROM HOME OR A TREE. Look for a record', restOn('told', 'tree', 'context'));
  show('BIRTHS AND DEATHS KNOWN ONLY FROM AN INDEX. Read the page itself', restOn('index'));
  show('NO RECORD OF A DEATH OR A BIRTH', near.filter((p) => !p.living).flatMap((p) => ['birth', 'death'].filter((k) => !p.facts.some((f) => f[k])).map((k) => who(p) + ': ' + k)));
  show('OPEN QUESTIONS', atlas.notes.map((q) => q.title + ' ' + q.next.replace(/\[([^\]]+)\]\(\w+\)/g, '$1')));
  return out.join('\n');
}
if (require.main === module) {
  const data = load();
  check(data);
  console.log(data.atlas.example ? 'This is still the example family. Run begin first.' : gaps(data));
}
module.exports = { gaps };
