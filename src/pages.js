// The other ways in: people, timeline, places, documents and open questions.
const inLine = (id) => branch === "both" || id === atlas.start || lineages(id).some((line) => line.includes(branch));
const dead = () => P.filter((p) => !p.living && inLine(p.id)).map((p) => p.id);
/** The highlighted tab already says which page this is, so its title is only for screen readers. */
const pageTitle = (title) => el("h1", "unseen", title);
/** A new atlas has living people only, so its pages say what will come. */
const nothingYet = (title, text) => el("div", "page", pageTitle(title), el("p", "empty", text));

const GENERATIONS = ["", "Parents", "Grandparents", "Great-grandparents", "Great-great-grandparents"];
/** Everyone: a few lives to begin with, then each generation in turn. */
function peoplePage() {
  if (!dead().length) return nothingYet("People", "The first ancestors will appear here as soon as a record names them.");
  const ids = dead(), storiesOf = (id) => stories.filter((s) => s.person === id);
  const featured = el("section", "", el("h2", "unseen", "Lives to start with"), el("div", "lives", atlas.featured.map((k) => stories.find((s) => s.id === k)).filter((s) => inLine(s.person)).map(({ person: id, pic: page }) => {
    const p = people[id], d = docs[page], pic = image(d.thumb), [x, y, zoom] = d.detail || d.focus || [0.5, 0.2, 1];
    const z = Math.min(zoom, 2);
    Object.assign(pic.style, { width: z * 100 + "%", left: Math.min(0, Math.max(1 - z, 0.5 - x * z)) * 100 + "%", transform: "translateY(-" + y * 100 + "%)" });
    const b = button(p.name + ", " + position(id), () => go("person-" + id), "life-card",
      el("span", "clip-frame", pic), el("small", "", position(id) + " · " + p.life), el("strong", "", p.name), el("span", "", plain(p.lead)));
    b.dataset.person = id;
    whenNear(b, () => scanURL(d).then((url) => (pic.src = url)).catch(() => {}));
    return b;
  })));
  const rows = ids.map((id) => {
    const p = people[id], o = origin(id), told = storiesOf(id).map((s) => s.title), life = lifeOf(id);
    const b = button(p.name + ", " + position(id), () => go("person-" + id), "person-row",
      o?.flag ? flag(o.flag) : icon("people"),
      el("span", "", el("strong", "", p.name), el("small", "", p.life + (o ? " · " + o.label : "")),
        told.length > 0 && el("small", "told", icon("star"), told.join(" · "))), icon("next"));
    b.dataset.person = id;
    const from = p.origin?.country;
    const words = [p.name, p.alt, from && countryName(from), p.life, position(id), told, o?.label, life.map((r) => [r.date, r.place && placeName(r.place)]), p.relatives?.map((r) => r.name)];
    return { b, words, from, depth: lineage(id).length - 1 };
  });
  const groups = [...new Set(rows.map((r) => r.depth))].sort((a, b) => a - b).map((depth) => {
    const mine = rows.filter((r) => r.depth === depth);
    return { mine, node: el("section", "", el("h2", "", GENERATIONS[depth] || depth - 2 + (depth === 5 ? "rd" : "th") + " great-grandparents"), el("div", "person-rows", mine.map((r) => r.b))) };
  });
  // The countries they were born in. Choosing one keeps the people who came from there.
  const from = Object.entries(Object.groupBy(rows.filter((r) => r.from), (r) => r.from)).sort((a, b) => b[1].length - a[1].length);
  let country = "";
  const flags = el("div", "chips flag-chips", from.length > 1 && from.map(([code, list]) => {
    const b = button(countryName(code) + ", " + list.length + (list.length === 1 ? " birthplace" : " birthplaces"), () => { country = country === code ? "" : code; input.oninput(); }, "", flag(code), countryName(code) + " " + list.length);
    b.dataset.country = code;
    return b;
  }));
  const none = el("p", "none-found", "No one matches. Try a shorter word, a town or a year.");
  const input = el("input", "find");
  Object.assign(input, { type: "search", placeholder: "Name, place or year" });
  input.setAttribute("aria-label", "Find a person");
  const count = el("div", "kicker unseen");
  count.setAttribute("aria-live", "polite");
  (input.oninput = () => {
    const hit = matcher(input.value);
    let found = 0;
    for (const { mine, node } of groups) {
      const shown = mine.filter((r) => ((r.b.hidden = !!((hit && !hit(r.words)) || (country && r.from !== country))), !r.b.hidden)).length;
      node.hidden = !shown;
      found += shown;
    }
    featured.hidden = !!hit || !!country;
    for (const b of flags.children) b.setAttribute("aria-pressed", String(b.dataset.country === country));
    none.hidden = found > 0;
    count.textContent = found + (found === 1 ? " person" : " people");
  })();
  return el("div", "page people-page", el("header", "page-head", pageTitle("People"), input, count), flags.firstChild && flags, featured.lastChild.firstChild && featured, groups.map((g) => g.node), none);
}

function timelinePage() {
  if (!dead().length) return nothingYet("Timeline", "Every dated record will appear here in order.");
  const all = moments(dead()), decades = new Map();
  for (const m of all) {
    const d = Math.floor(m.y / 10) * 10;
    if (!decades.has(d)) decades.set(d, []);
    decades.get(d).push(m);
  }
  const most = Math.max(...[...decades.values()].map((l) => l.length));
  const page = el("div", "page timeline-page");
  const order = unique(all.flatMap((m) => scansOf([m.lead])));
  const marks = new Map(), rail = el("nav", "decades");
  rail.setAttribute("aria-label", "Decades");
  const body = el("div", "years", [...decades].map(([d, list]) => {
    const section = el("section", "decade", el("h2", "", d + "s"), list.map((m) => {
      const [one] = m.rows, d = docs[m.lead];
      const at = (r) => "person-" + r.id + "-" + r.slug, same = m.rows.every((r) => r.date === one.date);
      const read = (r) => button("Read this in " + people[r.id].name + "’s life", () => go(at(r)), "read-on", "Read on", icon("next"));
      const who = (r) => button(people[r.id].name + ", " + position(r.id) + ". Read this in the life", () => go(at(r)), "name-link", people[r.id].name);
      return el("article", "moment" + (one.story ? " told" : ""),
        el("time", "", same ? one.date : String(m.y)),
        el("div", "",
          d.scan && Math.abs(d.y - m.y) < 2 && clipping(m.lead, order),
          one.story && [one.title && el("h3", "", one.title), prose(one.t.split("\n")[0]), el("p", "who", who(one), one.place && el("span", "", placeFlag(one.place), shortPlace(one.place)), read(one))],
          m.rows.slice(one.story ? 1 : 0).map((r) =>
            el("div", "plain-fact", el("p", "", who(r), r.place && el("span", "", placeFlag(r.place), shortPlace(r.place)), r.c !== "P" && grade(r.c)), prose(r.story ? r.t.split("\n")[0] : r.t)))));
    }));
    const b = button(d + "s, " + list.length + " dates", () =>
      page.scrollTo({ top: section.offsetTop - (narrow.matches ? 126 : 20), behavior: calm.matches ? "instant" : "smooth" }), "", el("span", "", d + "s"), el("i"));
    b.style.setProperty("--n", list.length / most);
    marks.set(section, b);
    return section;
  }));
  rail.append(...marks.values());
  page.append(pageTitle("Timeline"),
    el("div", "timeline-body", rail, body));
  let last;
  page.addEventListener("scroll", () => {
    const line = page.scrollTop + page.clientHeight * 0.35;
    const now = [...marks.keys()].findLast((s) => s.offsetTop <= line) || marks.keys().next().value;
    if (now === last) return;
    if (last) marks.get(last).removeAttribute("aria-current");
    last = now;
    const b = marks.get(now);
    b.setAttribute("aria-current", "true");
    if (narrow.matches) rail.scrollTo({ left: b.offsetLeft - rail.clientWidth / 2 + 40, behavior: "smooth" });
  }, { passive: true });
  return page;
}

function placesPage(person, slug, placeKey) {
  const everyone = dead();
  // Someone with no known place has no journey to follow, so the whole map is shown.
  if (person && !(everyone.includes(person) && lifeOf(person).some((r) => r.place))) person = null;
  const at = new Map();
  for (const id of everyone)
    for (const row of lifeOf(id)) {
      if (!row.place) continue;
      if (!at.has(row.place)) at.set(row.place, []);
      at.get(row.place).push(row);
    }
  if (!at.size) return nothingYet("Places", "A map will appear here as soon as a record names a place.");
  const host = el("div", "world"), page = el("div", "places-page", host);
  const map = chart(host);
  const steps = person ? lifeOf(person).filter((r) => r.place) : [];
  // From the first place of each parent to the first place of their child. One proven link is enough to make a line strong.
  const homeOf = (id) => lifeOf(id).find((r) => r.place)?.place, kinLines = new Map();
  for (const id of everyone)
    for (const child of childrenOf[id].filter((k) => everyone.includes(k))) {
      const from = homeOf(id), to = homeOf(child), tone = toneOf(id), key = JSON.stringify([from, to, tone]);
      if (from && to && from !== to) kinLines.set(key, { from, to, tone, sure: kinLines.get(key)?.sure || people[id].conf === "P" });
    }
  const whoIn = (rows) => unique(rows.map((r) => r.id));
  const headcount = (rows, who = whoIn(rows)) => (who.length === 1 ? people[who[0]].name : who.length + " people");
  function spanOf(rows) {
    const years = rows.filter((r) => !r.undated).map((r) => r.y), first = Math.min(...years), latest = Math.max(...years);
    return !years.length ? "Date unknown" : first + (first === latest ? "" : " to " + latest);
  }
  let step = Math.max(0, steps.findIndex((r) => r.slug === slug)), chosen = null;

  const picker = el("select", "", new Option("Follow a life", ""), ...everyone.filter((id) => lifeOf(id).some((r) => r.place)).map((id) => new Option(people[id].name, id, false, id === person)));
  picker.setAttribute("aria-label", "Follow a life");
  picker.onchange = () => go(picker.value ? "places-" + picker.value : "places");
  const sheet = el("section", "place-sheet");
  sheet.hidden = true;
  const zoomBy = (f) => map.fly({ ...map.view, s: Math.min(most(), map.view.s * f) }, 300);
  const most = () => 90;
  const everywhere = () => map.around(person ? unique(steps.map((r) => r.place)) : [...at.keys()], { pad: 0.72, most: most() });
  const whole = () => map.fly(everywhere());
  const title = person
    ? el("div", "world-title", kicker(position(person)), el("h1", "", people[person].name), button("Close this journey", () => go("places"), "round", icon("close")))
    : pageTitle("Places");
  page.append(title, el("div", "world-tools", picker,
    el("div", "pill", button("Zoom out", () => zoomBy(1 / 1.8), "", icon("minus")), button("Show every place", whole, "", icon("fit")), button("Zoom in", () => zoomBy(1.8), "", icon("plus")))),
    sheet);
  if (!person && branch === "both" && lines.length > 1) page.append(el("p", "sides", lines.map((l) => el("span", "tone" + toneOf(l.id), l.label + "’s line"))));

  /** What is recorded at one spot, by date. */
  function showPlaces(keys) {
    chosen = keys;
    const close = button("Close", () => {
      sheet.hidden = true;
      chosen = null;
      map.paint();
      map.pins.querySelector('[data-place="' + keys[0] + '"]')?.focus({ preventScroll: true });
    }, "round", icon("close"));
    const rows = keys.flatMap((k) => at.get(k));
    byDate(rows);
    sheet.hidden = false;
    sheet.replaceChildren(
      close,
      kicker(headcount(rows) + " · " + spanOf(rows)), el("h2", "", placeFlag(keys[0]), keys.length === 1 ? placeName(keys[0]) : shortPlace(keys[0]) + " and nearby"),
      el("ol", "", rows.map((r) => el("li", "", button("Open " + r.date + " in " + people[r.id].name + "’s life", () => go("person-" + r.id + "-" + r.slug), "place-row",
        el("time", "", r.date),
        el("span", "", el("strong", "", people[r.id].name), el("span", "", gist(r)), keys.length > 1 && el("small", "", shortPlace(r.place))),
        docs[r.lead].scan && image(docs[r.lead].thumb))))));
    sheet.scrollTop = 0;
    map.paint();
    close.focus({ preventScroll: true });
    if (!narrow.matches) return;
    // On a phone the sheet covers the lower half, so the place moves to the middle of what is left above it.
    const near = map.around(keys, { least: 26, pad: 0.4 }), s = Math.max(map.view.s, near.s);
    map.fly({ x: near.x, y: near.y + (host.clientHeight - sheet.offsetTop) / 2 / s, s }, 400);
  }

  const strip = person && el("ol", "strip", steps.map((r, i) => {
    const b = button(r.date + ", " + placeName(r.place), () => walk(i), "", el("time", "", r.date), el("span", "", shortPlace(r.place)));
    return el("li", "", b);
  }));
  const card = person && el("div", "step-card");
  function walk(i, now) {
    step = i;
    const r = steps[i];
    strip.querySelectorAll("button").forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
    const b = strip.children[i];
    strip.scrollTo({ left: b.offsetLeft - strip.clientWidth / 2 + b.clientWidth / 2, behavior: now ? "instant" : "smooth" });
    const scan = recordsOf(sourcesOf(r))[0];
    card.replaceChildren(
      el("div", "", kicker(r.date + " · " + placeName(r.place)), el("strong", "", gist(r)),
        el("p", "", r.title ? gist({ t: r.t }) : plain(r.t).slice(gist(r).length).trim()),
        button("Read this in the life", () => go("person-" + r.id + "-" + r.slug), "read-on", "Read on", icon("next"))),
      ...(scan ? [clipping(scan, scansOf(sourcesOf(r)), true)] : []));
    const target = map.around(r.from ? [r.from, r.place] : [r.place], { least: 26, pad: 0.4 });
    if (now) map.set(target);
    else map.fly(target);
  }
  if (person) {
    const turn = (d) => walk((step + d + steps.length) % steps.length);
    page.append(el("div", "journey", card, el("div", "strip-row", button("Earlier", () => turn(-1), "round", icon("prev")), strip, button("Later", () => turn(1), "round", icon("next")))));
  }

  map.paint = () => {
    // The pins are drawn anew each time, so the one that holds the keyboard gets it back.
    const held = document.activeElement?.closest(".pin")?.dataset.place;
    map.trail.replaceChildren();
    map.pins.replaceChildren();
    if (person)
      steps.forEach((r, i) => {
        if (i > step || !r.from || r.from === r.place) return;
        trace(map, r.from, r.place, i < step ? "past" : "");
      });
    else for (const { from, to, tone, sure } of kinLines.values()) trace(map, from, to, "kin-line tone" + tone + (sure ? "" : " past"), 0.12 + 0.05 * tone);
    // Places too close to tap apart become one pin with a count.
    const keys = person ? unique(steps.map((r) => r.place)) : [...at.keys()].sort((a, b) => whoIn(at.get(b)).length - whoIn(at.get(a)).length);
    const groups = [];
    for (const k of keys) {
      const p = map.at(k), g = groups.find((g) => Math.hypot(g.p[0] - p[0], g.p[1] - p[1]) < 46);
      if (g) g.keys.push(k);
      else groups.push({ p, keys: [k] });
    }
    const taken = groups.map((g) => [g.p[0] - 18, g.p[1] - 18, g.p[0] + 18, g.p[1] + 18]);
    for (const { p: [x, y], keys } of groups) {
      if (x < -60 || y < -60 || x > host.clientWidth + 60 || y > host.clientHeight + 60) continue;
      const rows = keys.flatMap((k) => (person ? steps.filter((r) => r.place === k) : at.get(k)));
      const name = shortPlace(keys[0]) + (keys.length > 1 ? " +" + (keys.length - 1) : "");
      const who = whoIn(rows), tones = unique(who.map(toneOf)), under = (person ? "" : headcount(rows) + " · ") + spanOf(rows);
      const b = button(name + ", " + under, () => {
        if (person) {
          const i = steps.findIndex((r, i) => i > step && keys.includes(r.place));
          return walk(i >= 0 ? i : steps.findIndex((r) => keys.includes(r.place)));
        }
        if (who.length === 1) return go("person-" + who[0] + "-" + rows[0].slug);
        const closer = map.around(keys, { least: 8, pad: 0.45, most: most() });
        if (keys.length > 1 && closer.s > map.view.s * 1.25) map.fly(closer);
        else showPlaces(keys);
      }, "pin" + (person || tones.length > 1 ? "" : " tone" + tones[0]), el("i", "", String(person ? rows.length : who.length)), el("b", "", name, el("small", "", under)));
      b.style.cssText = "left:" + x + "px;top:" + y + "px";
      b.dataset.place = keys[0];
      const current = person ? keys.includes(steps[step].place) : chosen && keys.some((k) => chosen.includes(k));
      b.classList.toggle("now", !!current);
      // A label goes to the right of its pin, or to the left, below or above it. With no free side, only the pin and its count stay.
      const w = Math.max(name.length * 8, under.length * 6.4) + 15, onScreen = (l) => Math.max(6, Math.min(host.clientWidth - w - 6, l));
      const [start, end] = [onScreen(x - 17), onScreen(x + 17 - w)];
      const sides = [["right", x + 19, y - 20], ["left", x - 19 - w, y - 20], ["below", start, y + 30], ["below", end, y + 30], ["above", start, y - 62], ["above", end, y - 62]];
      const free = sides.find(([, l, t]) => l > 4 && l + w < host.clientWidth - 4 && !taken.some((o) => l < o[2] && l + w > o[0] && t < o[3] && t + 40 > o[1]));
      const [side, l, t] = free || sides[x + w > host.clientWidth - 24 ? 1 : 0];
      b.classList.add(side);
      b.style.setProperty("--shift", l - x + 17 + "px");
      b.classList.toggle("quietly", !free && !current);
      if (free) taken.push([l, t, l + w, t + 40]);
      map.pins.append(b);
      if (keys.includes(held)) b.focus({ preventScroll: true });
    }
  };
  const here = (e) => {
    const r = host.getBoundingClientRect();
    return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2];
  };
  const zoomAt = (f, x, y) => {
    map.stop();
    const v = map.view, s = Math.max(host.clientWidth / SHEET.w, Math.min(most(), v.s * f));
    map.set({ s, x: v.x + x / v.s - x / s, y: v.y + y / v.s - y / s });
  };
  gestures(host, { point: here, zoom: zoomAt, pan: (dx, dy) => (map.stop(), map.set({ ...map.view, x: map.view.x - dx / map.view.s, y: map.view.y - dy / map.view.s })) });
  host.addEventListener("wheel", (e) => (e.preventDefault(), zoomAt(Math.exp(-e.deltaY * 0.0016), ...here(e))), { passive: false });
  page.arrive = () => {
    if (person) walk(step, true);
    else if (placeKey && at.has(placeKey)) {
      map.set(map.around([placeKey], { least: 26 }));
      showPlaces([placeKey]);
    } else map.set(everywhere());
    new ResizeObserver(() => map.view && map.set(map.view)).observe(host);
  };
  return page;
}

let recordFilter = "";
function documentsPage() {
  const mine = D.filter((d) => d.read !== "tree" && d.p.some(inLine)).sort((a, b) => a.y - b.y);
  const kinds = { Census: /census/i, Newspapers: /newspaper|obituary/i, Marriages: /marriage|divorce/i, Arrivals: /passenger|natural|immigra/i, "Army and draft": /draft|military/i, "Church books": /church|parish|baptism/i, "Wills and graves": /probate|will|cemetery|grave|death/i, Photographs: /photo|portrait/i, "Told at home": /family account/i };
  const isKind = (d, k) => (k === "Of the time" ? d.read === "context" : d.read !== "context" && kinds[k].test(d.cat));
  if (!mine.length) return nothingYet("Documents", "Every record will appear here, with what it proves.");
  const grid = el("div", "record-grid"), chips = el("div", "chips");
  const draw = () => {
    const list = mine.filter((d) => !recordFilter || isKind(d, recordFilter));
    const order = list.map((d) => d.id);
    grid.replaceChildren(...list.map((d) => {
      const b = button("Open " + d.title, () => openRecord(d.id, order), "record-card",
        d.scan ? el("span", "record-page", image(d.thumb)) : el("span", "record-page bare", icon("doc"), el("em", "", d.read === "told" ? "Told at home" : d.read === "paper" ? "Seen in person" : "Linked, not copied")),
        el("small", "", d.y + " · " + d.cat), el("strong", "", d.title));
      b.dataset.source = d.id;
      return b;
    }));
    chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kind === recordFilter)));
  };
  chips.append(...["", ...[...Object.keys(kinds), "Of the time"].filter((k) => mine.some((d) => isKind(d, k)))].map((k) => {
    const b = button(k || "All", () => ((recordFilter = k), draw()));
    b.dataset.kind = k;
    return b;
  }));
  draw();
  return el("div", "page documents-page", pageTitle("Documents"), chips, grid);
}

function questionsPage(noteId) {
  const notes = atlas.notes.filter((n) => n.people.some(inLine));
  const page = el("div", "page questions-page", el("header", "page-head", el("h1", "", "What we do not know yet"), el("p", "", "A photograph, a letter or a funeral card at home could settle one of these.")),
    el("div", "questions", notes.map((n) => {
      const d = el("details", "", el("summary", "", el("span", "", n.title), icon("plus")),
        el("ol", "evidence", n.trail.map((s) => el("li", "", prose(s.t), s.src.length > 0 && el("div", "tiles", s.src.map((k) => sourceTile(k, unique(n.trail.flatMap((x) => x.src)))))))),
        el("div", "answer", el("section", "", kicker("What would settle it"), prose(n.next)), n.ask && el("section", "", kicker("Could it be at home?"), prose(n.ask)),
          el("div", "kin", n.people.map((k) => personCard(k)))));
      d.id = "note-" + n.id;
      d.open = n.id === noteId;
      return d;
    })),
    el("section", "about", el("h2", "", "How this atlas works"), el("div", "", atlas.about.map((a) => el("div", "", el("h3", "", a.title), el("p", "", a.text))))));
  page.arrive = () => noteId && page.querySelector("#note-" + noteId)?.scrollIntoView({ block: "start" });
  return page;
}

function openSearch() {
  const input = el("input"), out = el("div", "matches");
  input.type = "search";
  input.placeholder = "A name, a place or a word";
  input.setAttribute("aria-label", "Search the atlas");
  out.setAttribute("aria-live", "polite");
  const row = (title, small, fn, pic) =>
    button(title, () => ($("modal").close(), fn()), "match", pic && image(pic), el("span", "", el("strong", "", title), small && el("small", "", small)));
  const group = (title, rows) => rows.length > 0 && el("section", "", el("h3", "", title), rows);
  input.oninput = () => {
    const hit = matcher(input.value);
    if (!hit) return out.replaceChildren();
    const used = new Set(P.flatMap((p) => (p.living ? [] : lifeOf(p.id).map((r) => r.place))));
    const groups = [
      group("People", P.filter((p) => hit(p.name, p.alt, p.life)).map((p) => row(p.name, [p.life, position(p.id)].filter(Boolean).join(" · "), () => go(p.living ? "" : "person-" + p.id)))),
      group("Around the family", P.flatMap((p) => (p.relatives || []).filter((r) => hit(r.name, r.life)).map((r) => row(r.name, r.life + " · " + r.as + ", in " + p.name + "’s life", () => go("person-" + p.id))))),
      group("Stories", stories.filter((s) => hit(s.title, ...s.parts.map((x) => (x.h || "") + " " + plain(x.t)))).map((s) => row(s.title, people[s.person].name, () => go("story-" + s.id), docs[s.pic]?.thumb))),
      group("Places", Object.keys(places).filter((k) => used.has(k) && hit(places[k][0])).map((k) => row(places[k][0], "", () => go("place-" + k)))),
      group("Documents", D.filter((d) => hit(d.title, d.note, d.y, d.cat, d.transcription, d.translation)).map((d) => row(d.title, kindOf(d), () => openRecord(d.id, [d.id]), d.thumb))),
    ].filter(Boolean);
    out.replaceChildren(...(groups.length ? groups : [el("p", "", "Nothing matches. Try a shorter word or another spelling.")]));
  };
  openModal("Search the atlas", el("h2", "", "Search"), input, out);
  input.focus();
}
