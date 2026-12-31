// The tree: a brick wall lying on its side. One person at the edge, and a course of bricks for every generation.
/** The years as they fit on a brick. The life itself has the full wording. */
const years = (life) => (life === "dates unknown" ? "" : life
  .replace(/about /g, "c. ").replace(/after \d+$/, "?").replace(/^died (\d+) or \d\d(\d+)$/, "d. $1/$2").replace(/^died /, "d. ").replace(/^living /, "in "));
/** The first and the last name. `surname` in the data settles one of several words, and a person can have a single name. */
function splitName(p) {
  const name = p.name.replace(/ the (elder|younger)$/, ""), last = p.surname || /^.+? (\S+(?: (?:Sr|Jr)\.?)?)$/.exec(name)?.[1] || "";
  return [last && name.endsWith(last) ? name.slice(0, -last.length).trim() : name.replace(last, "").trim(), last];
}
let nudged = false;
function treePage() {
  const both = branch === "both", center = both ? atlas.start : branch, side = lines.findIndex((l) => l.id === branch);
  const tracks = [], bricks = [];
  (function lay(id, depth, tone, dad, only) {
    // Far back, an unknown parent is left to the person's own page. Here it would only squeeze the names.
    const up = (id ? people[id].parents : []).filter((k) => k || depth < 6 + both), brick = { id, depth, tone, dad, from: tracks.length + 1, last: !up.length, only };
    bricks.push(brick);
    if (!up.length) tracks.push(brick);
    up.forEach((k) => lay(k, depth + 1, depth || !both ? tone : people[id].parents.indexOf(k), k === people[id].parents[0], up.length < 2 && people[id].name.length > 16));
    brick.to = tracks.length + 1;
  })(center, 0, Math.max(0, side), false);
  const courses = Math.max(...bricks.map((b) => b.depth)) + 1, cells = [];
  // A line that ends early leaves wider bricks, so they get more height as well. The last two courses are narrow and need it too, and so does a long name with a single brick behind it.
  const heights = tracks.map(({ id, depth, only }) => !id ? 1.1 : only ? 1.6 : depth < 3 ? 1.6 : depth < 4 ? 1.25 : depth > courses - 3 ? 1.35 : 1);
  const wall = el("div", "wall");
  wall.setAttribute("role", "group");
  wall.setAttribute("aria-label", "The family tree. Each course to the right is one generation older.");
  // The person at the start, the parents and the grandparents have set widths. Every older course shares the rest.
  const wide = ["--root", "--parents", "--grandparents"].slice(both ? 0 : 1).slice(0, courses).map((n) => "minmax(0,var(" + n + "))");
  // A young tree has no older course to share the rest, so its last one takes it.
  if (courses === wide.length) wide[courses - 1] = "minmax(0,1fr)";
  wall.style.gridTemplateColumns = wide.join(" ") + (courses > wide.length ? " repeat(" + (courses - wide.length) + ",minmax(0,1.06fr))" : "");
  wall.style.gridTemplateRows = heights.map((n) => "minmax(11px," + n + "fr)").join(" ");
  wall.style.setProperty("--older", Math.max(0, courses - (both ? 3 : 2)));
  for (const { id, depth, tone, dad, from, to, last } of bricks) {
    let cell;
    if (id) {
      const p = people[id], o = origin(id), told = stories.some((s) => s.person === id);
      const [first, surname] = splitName(p), given = p.living ? firstName(id) : first, family = p.living ? "" : p.married && surname ? "(" + surname + ")" : surname, when = p.living ? "" : years(p.life);
      const label = [p.living ? given : p.name, p.married && "maiden name not found", position(id), p.life, o?.says, told && "Has a story"].filter(Boolean).join(". ");
      cell = button(label, () => go(id === open.person ? "" : pathOf(id)),
        "cell tone" + (depth || !both ? tone : " root") + (!last && [1, 2].includes(depth + !both) ? " stand" : last ? " end" : ""),
        el("span", "brick-text", el("span", "brick-name", el("span", "", given), family && el(p.married ? "span" : "strong", "", family)),
        !p.living && el("span", "brick-life", when && el("span", "", when), o && el("span", "brick-place", o.flag && flag(o.flag), el("span", "", o.label)))),
        told && !last && icon("star"));
      // A long brick keeps its name, and its star, in view while the tree is swiped.
      if (told && last) cell.querySelector(".brick-name").append(icon("star"));
      cell.dataset.person = id;
      // The type is sized by the longest word, or by the whole line on a long low brick.
      const fit = { word: Math.max(...(given + " " + family).split(" ").map((w) => w.length)), name: (given + family).length + (told ? 2 : 1), life: (when + (o?.label || "")).length + 4 };
      for (const [k, n] of Object.entries(fit)) cell.style.setProperty("--" + k, n);
      cell.style.setProperty("--shade", Math.max(26, 92 - depth * 11) + "%");
      cells.push(cell);
    } else {
      cell = el("div", "gap", "?");
      cell.title = (dad ? "Father" : "Mother") + " not yet found";
    }
    cell.style.gridArea = [from, depth + 1, to, last ? courses + 1 : depth + 2].join(" / ");
    wall.append(cell);
  }
  const page = el("div", "tree-page", el("h1", "unseen", both ? atlas.subject : firstName(center) + "’s line"), el("div", "swipe", wall));
  // A narrow tree is swiped sideways. Its edge fades, and an arrow leads to the oldest course and back.
  const swipe = wall.parentNode, room = () => swipe.scrollWidth - swipe.clientWidth;
  const arrow = button("Older generations", () => swipe.scrollTo({ left: page.classList.contains("oldest") ? 0 : swipe.scrollLeft + swipe.clientWidth * .75, behavior: calm.matches ? "instant" : "smooth" }), "older", icon("next"));
  const edge = () => {
    const wide = room() > 8, end = wide && swipe.scrollLeft > room() - 8;
    page.classList.toggle("wide", wide);
    page.classList.toggle("oldest", end);
    arrow.setAttribute("aria-label", end ? "Back to " + firstName(center) : "Older generations");
    if (wide && !nudged) {
      nudged = true;
      wall.classList.add("nudge");
    }
  };
  page.append(arrow);
  swipe.addEventListener("scroll", edge, { passive: true });
  new ResizeObserver(edge).observe(swipe);
  /** Light the line from the first brick to the open person. */
  page.follow = (id) => {
    const line = id ? lineages(id).flat() : [];
    wall.classList.toggle("following", !!id);
    for (const cell of cells) {
      cell.classList.toggle("lit", line.includes(cell.dataset.person));
      cell.setAttribute("aria-pressed", String(cell.dataset.person === id));
    }
    if (id && room() > 8) swipe.scrollLeft += cells.find((c) => c.dataset.person === id).getBoundingClientRect().left - swipe.getBoundingClientRect().left - swipe.clientWidth / 2;
  };
  return page;
}
