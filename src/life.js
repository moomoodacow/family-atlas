// One life as one scroll: who they were, then every dated passage with its place and its records.
let onPassage = null;
function lifePanel(id, slug) {
  const p = people[id], rows = lifeOf(id), o = origin(id);
  const wide = matchMedia("(min-width:1240px)").matches;
  const allScans = unique(rows.flatMap((r) => scansOf(sourcesOf(r))));
  const scroller = el("article", "life");
  scroller.setAttribute("aria-label", p.name);

  const trails = lineages(id).map((line) => {
    const trail = el("nav", "trail-line", line.map((k, i) => [
      i > 0 && el("i", "", roleOf(k)),
      k === id ? el("b", "", firstName(k)) : button(people[k].living ? firstName(k) : people[k].name, () => go(pathOf(k)), "", firstName(k)),
    ]));
    trail.setAttribute("aria-label", "The line from " + firstName(atlas.start));
    return trail;
  });
  const title = el("h1", "", p.name), { born, died } = ends(id);
  const parents = el("div", "parents", p.parents.length
    ? p.parents.map((k, i) => {
        const role = k ? capital(roleOf(k)) : i ? "Mother" : "Father";
        if (!k) return el("span", "parent none", el("small", "", role), "Not yet found");
        const b = button(role + ", " + people[k].name, () => go(pathOf(k)), "parent", el("small", "", role), people[k].name, people[k].conf !== "P" && el("small", "", GRADES[people[k].conf].toLowerCase()));
        b.dataset.person = k;
        return b;
      })
    : el("span", "parent none", el("small", "", "Parents"), "Not yet found"));
  const head = el("header", "life-head",
    kicker(position(id)), title,
    el("div", "vitals",
      vital("Born", born, allScans, o && [o.flag && flag(o.flag), o.label]),
      vital("Died", died, allScans, died?.place && [placeFlag(died.place), placeName(died.place)])),
    parents, p.gap && el("p", "gap-note", p.gap),
    prose(p.lead, "lead"), p.alt && el("p", "also", "Also written " + p.alt), trails);

  const scrub = el("input");
  scrub.type = "range";
  scrub.min = 0;
  scrub.max = rows.length - 1;
  scrub.setAttribute("aria-label", "Move through this life by date");
  const when = el("select", "when", new Option("Life overview", ""), rows.map((r, i) => new Option(r.date + " · " + gist(r), i)));
  when.setAttribute("aria-label", "Go to a date in this life");
  const placed = rows.some((r) => r.place);
  const bar = el("div", "life-bar", el("strong", "", p.name), scrub, when,
    placed && button("Follow this life on the map", () => go("places-" + id), "quiet", icon("map"), el("span", "", "Map")),
    shareButton("person-" + id, p.name, el("span", "", "Link")));

  let lastPlace, lastScan;
  const body = el("div", "spine", rows.map((row) => {
    const node = passage(row, allScans);
    if (!wide) {
      const scan = scansOf(row.src)[0];
      if (row.place && row.place !== lastPlace && (row.story || row.from || !lastPlace)) {
        const m = storyMap();
        whenNear(m, () => m.show(row));
        node.querySelector(".tiles").before(m);
      }
      if (scan && scan !== lastScan) {
        const tiles = node.querySelector(".tiles");
        tiles.before(clipping(scan, allScans, false, kindOf(docs[scan])));
        tiles.querySelector('[data-source="' + scan + '"]').remove();
        if (!tiles.firstChild) tiles.remove();
      }
      lastPlace = row.place || lastPlace;
      lastScan = scan || lastScan;
    }
    return node;
  }));
  const nodes = [...body.children];

  const open = atlas.notes.filter((n) => n.people.includes(id));
  const children = childrenOf[id], partner = children[0] && people[children[0]].parents.find((k) => k && k !== id);
  const order = [];
  (function walk(k) {
    order.push(k);
    parentsOf(k).forEach(walk);
  })(atlas.start);
  const dead = unique(order).filter((k) => !people[k].living), next = dead[dead.indexOf(id) + 1];
  const foot = el("footer", "life-foot",
    open.length > 0 && el("section", "", kicker("Still open"), open.map((n) => button(n.title, () => go("note-" + n.id), "open-question", n.title, icon("next")))),
    el("section", "kin", kicker("Family in the atlas"),
      parentsOf(id).map((k) => personCard(k, capital(roleOf(k)))),
      partner && personCard(partner, children.length > 1 ? "Children with" : "Child with"),
      children.map((k) => personCard(k, "Child"))),
    p.relatives?.length > 0 && el("section", "around", kicker("Also in this family"), p.relatives.map((r) =>
      el("div", "relative", el("small", "", r.as), el("strong", "", r.name), el("small", "", r.life, r.c !== "P" && grade(r.c)),
        r.t && prose(r.t), el("div", "tiles", r.src.map((k) => sourceTile(k, r.src)))))),
    next && button("Continue with " + people[next].name, () => go("person-" + next), "continue", el("small", "", "Continue with"), el("strong", "", people[next].name), icon("next")));

  // On a wide screen the map and the record stay beside the text and follow it.
  const map = wide && placed && storyMap(), desk = el("div", "desk");
  const side = wide && el("aside", "beside", map, desk);
  if (side) side.setAttribute("aria-label", "The place and the record for this passage");
  let shown = [], at = 0;
  const lay = (step) => {
    at = (at + step + shown.length) % shown.length;
    const k = shown[at];
    desk.replaceChildren(clipping(k, allScans, true),
      el("div", "desk-foot", el("span", "", kindOf(docs[k])),
        shown.length > 1 && el("span", "desk-turn", button("Previous record", () => lay(-1), "", icon("prev")), at + 1 + "/" + shown.length,
          button("Next record", () => lay(1), "", icon("next")))));
  };
  let now = -1;
  function enter(i) {
    if (i === now) return;
    now = i;
    const row = rows[i];
    nodes.forEach((n, k) => n.classList.toggle("now", k === i));
    scrub.value = i;
    scrub.setAttribute("aria-valuetext", row.date);
    onPassage = row;
    if (!side) return;
    if (map) map.hidden = !row.place;
    if (map && row.place) map.show(row);
    const scans = scansOf(sourcesOf(row));
    if (scans.length && scans.join() !== shown.join()) {
      shown = scans;
      at = 0;
      lay(0);
    }
    side.classList.toggle("elsewhere", !scans.length);
  }
  let aim;
  const track = () => {
    const line = scroller.scrollTop + scroller.clientHeight * 0.38;
    // A passage chosen by the reader stays the current one, even when a short one leaves the next above the line.
    const chosen = aim && Math.abs(scroller.scrollTop - aim.y) < 2;
    enter(chosen ? aim.i : Math.max(0, nodes.findLastIndex((n) => n.offsetTop <= line)));
    when.value = scroller.scrollTop < 60 ? "" : now;
  };
  scroller.addEventListener("scroll", track, { passive: true });
  const jump = (i, smooth = true) => {
    const y = Math.min(nodes[i].offsetTop - bar.offsetHeight - 18, scroller.scrollHeight - scroller.clientHeight);
    aim = { i, y };
    scroller.scrollTo({ top: y, behavior: smooth && !calm.matches ? "smooth" : "instant" });
  };
  scrub.oninput = () => jump(+scrub.value, false);
  when.onchange = () => (when.value ? jump(+when.value) : scroller.scrollTo({ top: 0, behavior: calm.matches ? "instant" : "smooth" }));
  scroller.append(head, bar, el("div", "life-body" + (side ? " paired" : ""), el("div", "", body, foot), side));
  /** Called once the panel is on the page. */
  scroller.arrive = (y) => {
    const i = slug ? rows.findIndex((r) => r.slug === slug) : -1;
    if (y != null) scroller.scrollTop = y;
    else if (i >= 0) {
      jump(i, false);
      // The first page is laid out before its type has loaded, so land again unless the reader has moved.
      const landed = scroller.scrollTop;
      document.fonts.ready.then(() => scroller.scrollTop === landed && jump(i, false));
    }
    track();
    // The map and the record beside a short life make it taller, so only now is there room to go back to the same place.
    if (y != null) scroller.scrollTop = y;
    const target = i >= 0 ? nodes[i].querySelector("h2, .passage-body") : title;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  };
  return scroller;
}
const sourcesOf = (row) => unique([...row.src, ...row.facts.flatMap((f) => f.src)]);
function passage(row, order) {
  const { id, story } = row;
  const others = story ? [] : toldElsewhere(row);
  return el("section", "passage" + (story ? " told" : ""),
    el("div", "passage-date", el("time", "", row.date)),
    el("div", "passage-body",
      row.title && el("h2", "", row.title),
      el("div", "passage-meta", row.place && button("See " + placeName(row.place) + " on the map", () => go("places-" + id + "-" + row.slug), "place-link", placeFlag(row.place), placeName(row.place)), grade(row.c)),
      prose(row.t),
      others.map((s) => button("Read " + s.title, () => go("story-" + s.id), "also-told", el("small", "", "Told in " + firstName(s.person) + "’s life"), el("strong", "", s.title), icon("next"))),
      el("div", "tiles", sourcesOf(row).map((k) => sourceTile(k, order)))));
}
