// Small pieces every page uses.
const $ = (id) => document.getElementById(id);
const paths = {
  tree: "M4 4h6v5H4z M14 15h6v5h-6z M14 4h6v5h-6z M7 9v8h7 M10 6h4",
  people: "M9 4a3.6 3.6 0 1 0 .01 0M2.5 20q0-6.5 6.5-6.5t6.5 6.5M15.5 4.4a3.6 3.6 0 0 1 0 6.8M17.5 13.9q4 1.2 4 6.1",
  clock: "M12 3a9 9 0 1 0 .01 0M12 7v5l4 2",
  map: "M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15",
  doc: "M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h5",
  ask: "M12 3a9 9 0 1 0 .01 0M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1.9-1.1 1.8M12 16.6v.2",
  share: "M12 15V2M7 7l5-5 5 5M4 10v11h16V10",
  star: "M12 3l2.7 6.2 6.7.6-5.1 4.5 1.6 6.6-5.9-3.6-5.9 3.6 1.6-6.6-5.1-4.5 6.7-.6z",
  search: "M10 3a7 7 0 1 0 .01 0M15 15l6 6",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  close: "M5 5l14 14M5 19L19 5",
  next: "M9 5l7 7-7 7",
  prev: "M15 5l-7 7 7 7",
  fit: "M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6",
  more: "M5 12h.01M12 12h.01M19 12h.01",
};
const svgNode = (name, attrs, txt) => {
  const x = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [k, v] of Object.entries(attrs)) x.setAttribute(k, v);
  if (txt) x.textContent = txt;
  return x;
};
function icon(k) {
  const svg = svgNode("svg", { class: "icon", viewBox: "0 0 24 24", "aria-hidden": "true" });
  svg.append(svgNode("path", { d: paths[k] }));
  return svg;
}
function el(tag, cls, ...children) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.append(...children.flat(Infinity).filter((c) => c || c === 0));
  return node;
}
/** `label` is what a screen reader says. Anything after the class is what is shown. */
function button(label, fn, cls = "", ...shown) {
  const b = el("button", cls, ...(shown.length ? shown : [label]));
  b.type = "button";
  if (shown.length) b.setAttribute("aria-label", label);
  b.onclick = fn;
  return b;
}
function image(url, alt = "", cls = "") {
  const node = el("img", cls);
  node.src = url;
  node.alt = alt;
  node.draggable = false;
  return node;
}
const calm = matchMedia("(prefers-reduced-motion:reduce)");
const narrow = matchMedia("(max-width:920px)");
const grade = (c) => el("span", "grade " + c, GRADES[c]);
const kicker = (...text) => el("div", "kicker", ...text);

/** The family's own mark, family/mark.svg. */
const badge = () => image("./mark.svg");
// Today's country, as shorthand only. The country of the time stays in the wording of the record.
const flag = (code) => image("./flag-" + code.toLowerCase() + ".svg", "", "flag");
const UK = { "GB-ENG": "England", "GB-SCT": "Scotland", "GB-WLS": "Wales", "GB-NIR": "Northern Ireland" };
const countryName = (code) => UK[code] || new Intl.DisplayNames(["en"], { type: "region" }).of(code);
/** The birthplace shown on the tree and at the top of a life, and what it rests on. */
function origin(id) {
  const p = people[id], o = p.origin;
  if (!o) return null;
  const sure = p.facts.find((f) => f.birth).c === "P" && !o.disputed;
  return {
    label: o.place + (sure ? "" : "?"),
    flag: o.disputed ? null : o.country,
    says: "Born in " + o.place + (o.disputed ? ", records disagree" : sure ? "" : ", not certain"),
  };
}
/** Prose with its names linked to their lives. */
function prose(text, cls = "") {
  return text.split("\n").map((line) => {
    const p = el("p", cls);
    let at = 0;
    for (const m of line.matchAll(LINK)) {
      p.append(line.slice(at, m.index), personLink(m[2], m[1]));
      at = m.index + m[0].length;
    }
    p.append(line.slice(at));
    return p;
  });
}
/** A name in a sentence. Resting on it says who that is. */
const personLink = (id, text = people[id].name) =>
  Object.assign(button(people[id].name + ", " + position(id), () => go(pathOf(id)), "name-link", text), { title: position(id) });
function personCard(id, label = position(id)) {
  const b = button(label + ", " + people[id].name, () => go(pathOf(id)), "person-card",
    el("span", "", el("small", "", label), el("strong", "", people[id].living ? firstName(id) : people[id].name), people[id].life && el("small", "", people[id].life)),
    icon("next"));
  b.dataset.person = id;
  return b;
}

/** The full scan's address, once it has loaded, so the small picture stays until then. */
async function scanURL(d) {
  const url = "v" + d.i + ".jpg";
  await image(url).decode();
  return url;
}
const nearby = new IntersectionObserver((seen) => {
  for (const { isIntersecting, target } of seen)
    if (isIntersecting) {
      nearby.unobserve(target);
      target.wake();
    }
}, { rootMargin: "300px", scrollMargin: "300px" });
const whenNear = (node, fn) => ((node.wake = fn), nearby.observe(node), node);

/** The part of a page that matters, cut from the scan itself. Choosing it opens the whole page. */
function clipping(k, order, now = false, says = "Open full page") {
  const d = docs[k];
  const photo = image(d.thumb);
  const frame = el("span", d.tall ? "clip-frame tall" : "clip-frame", photo);
  const [x, y, zoom] = d.detail || d.focus || [0.5, 0.25, 1];
  photo.style.width = zoom * 100 + "%";
  photo.style.left = (zoom < 1 ? (1 - zoom) / 2 : Math.min(0, Math.max(1 - zoom, 0.5 - x * zoom))) * 100 + "%";
  photo.style.transform = "translateY(-" + y * 100 + "%)";
  const b = button("Open the full page: " + d.title, () => openRecord(k, order), "clip", frame,
    el("span", "clip-open", icon("search"), says));
  b.dataset.source = k;
  const sharpen = () => scanURL(d).then((url) => (photo.src = url)).catch(() => {});
  if (now) sharpen();
  else whenNear(b, sharpen);
  return b;
}
/** A source as a small tile: its page if there is one, or a note of what it is. */
function sourceTile(k, order) {
  const d = docs[k];
  const b = button("Open " + d.title, () => openRecord(k, order), "tile",
    d.scan ? el("span", "tile-page", image(d.thumb)) : el("span", "tile-page bare", icon("doc")),
    el("span", "", el("small", "", kindOf(d)), el("strong", "", d.title)));
  b.dataset.source = k;
  return b;
}
/** A birth or a death with its date, its place and the page that says so. Choosing it opens that page. */
function vital(label, end, order, ...place) {
  if (!end) return el("div", "vital none", el("span", "", el("small", "", label), el("strong", "", "Not yet found")));
  const d = docs[end.src];
  return button(label + ", " + end.when + ". Open " + d.title, () => openRecord(end.src, order), "vital",
    d.scan ? el("span", "tile-page", image(d.thumb)) : el("span", "tile-page bare", icon("doc")),
    el("span", "", el("small", "", label), el("strong", "", end.when), el("span", "vital-place", place), end.c !== "P" && grade(end.c)));
}
function toast(text) {
  document.querySelector(".toast")?.remove();
  const t = el("div", "toast", text);
  t.setAttribute("role", "status");
  (document.querySelector("dialog[open]") || document.body).append(t);
  setTimeout(() => t.remove(), 4200);
}
async function share(path, title) {
  const url = location.origin + location.pathname + (path && "#" + path);
  if (narrow.matches && navigator.share) return navigator.share({ title, url }).catch(() => {});
  try {
    await navigator.clipboard.writeText(url);
    toast(/^(localhost|127\..*|)$/.test(location.hostname) ? "Link copied. It opens on this computer only." : "Link copied. Anyone you send it to can open it.");
  } catch {
    openModal("Copy this link", el("h2", "", "Copy this link"), Object.assign(el("input"), { value: url, readOnly: true }));
    $("modal").querySelector("input").select();
  }
}
const shareButton = (path, title, text = "Link") =>
  button("Copy a link to " + title, () => share(path, title), "quiet", icon("share"), text);

function openModal(label, ...content) {
  const modal = $("modal");
  modal.setAttribute("aria-label", label);
  modal.replaceChildren(button("Close", () => modal.close(), "round modal-close", icon("close")), ...content);
  if (!modal.open) modal.showModal();
}
