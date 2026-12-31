// A record, large, with what it says and what it is used for.
let reading = null, readingOrder = [], ticket = 0, stopScan = () => {};
/** The address of the page that a record was opened over, or null. */
let over = null;
function openRecord(k, order = [k]) {
  // A record opened over a page is one step in the history, so Back closes it and the page stays as it was.
  if (!$("view").open && !pathNow().startsWith("record-")) {
    history.replaceState(scrollers(), "");
    history.pushState(scrollers(), "");
    over = pathNow();
  }
  readingOrder = order.includes(k) ? order : [k, ...order];
  readRecord(k);
}
const turnRecord = (dir) => {
  const k = readingOrder[readingOrder.indexOf(reading) + dir];
  if (k) readRecord(k);
};
const linesOf = (words) => words.trim().split(/\s*\n\s*/).map((t) => el("p", "", t));
function readRecord(k) {
  const d = docs[k], view = $("view"), at = readingOrder.indexOf(k);
  ticket++;
  reading = k;
  // A record opened from its own link keeps the address in step with the page on the screen.
  if (pathNow().startsWith("record-")) history.replaceState(history.state, "", "#record-" + k);
  stopScan();
  if ($("modal").open) $("modal").close();
  const prev = button("Previous document", () => turnRecord(-1), "round", icon("prev")), next = button("Next document", () => turnRecord(1), "round", icon("next"));
  prev.disabled = at <= 0;
  next.disabled = at === readingOrder.length - 1;
  const close = button("Close document", () => view.close(), "round", icon("close"));
  const link = d.url && el("a", "original", (d.read === "tree" ? "Open the family tree" : "Open the original source") + " ↗");
  if (link) Object.assign(link, { href: d.url, target: "_blank", rel: "noreferrer noopener" });
  const how = {
    index: "Read from the typed index. The original page has not been seen.",
    tree: "Someone else’s research. It is a lead, not proof.",
    image: d.scan ? "" : "Read from the page. It is linked here, not copied.",
    web: "Read on the web page linked below.",
    paper: d.scan ? "" : "Seen in person. There is no copy here.",
    told: "Told in the family, not read in a record.",
    context: "A picture of the time or the place. It does not show the family.",
  }[d.read];
  const uses = P.flatMap((p) => (p.living ? [] : lifeOf(p.id).filter((r) => sourcesOf(r).includes(k))));
  const asked = atlas.notes.filter((n) => n.trail.some((s) => s.src.includes(k)));
  const around = P.filter((p) => p.relatives?.some((r) => r.src.includes(k)) && !uses.some((r) => r.id === p.id));
  const notes = el("div", "notes",
    el("section", "", kicker("What this record tells us"), prose(d.note, "tells"), how && el("p", "how", how)),
    d.spots?.length > 0 && el("section", "", kicker("Find it on the page"), el("div", "spots", d.spots.map(([label, x, y, zoom, page = 1]) =>
      button(label, () => { view.querySelector(".reader-body").scrollTop = 0; showPage(page, [x, y, zoom]); })))),
    d.transcription && el("section", "", kicker(d.transcriptionExcerpt ? "From the page" : "The words on the page"),
      el("blockquote", "", linesOf(d.transcription))),
    d.translation && el("section", "", kicker("In English"), el("blockquote", "", linesOf(d.translation))),
    uses.length + asked.length + around.length > 0 && el("section", "", kicker("Where the atlas uses it"), uses.map((r) =>
      button("Open " + r.date + " in " + people[r.id].name + "’s life", () => (view.close(), go("person-" + r.id + "-" + r.slug)), "use",
        el("time", "", r.undated ? "?" : String(r.y)), el("span", "", el("strong", "", people[r.id].name), el("small", "", position(r.id))), icon("next"))),
      around.map((p) => button("Open " + p.name + "’s life", () => (view.close(), go("person-" + p.id)), "use", icon("people"), el("span", "", el("strong", "", p.name), el("small", "", "Family around this life")), icon("next"))),
      asked.map((n) => button("Open the question: " + n.title, () => (view.close(), go("note-" + n.id)), "use", icon("ask"), el("span", "", el("strong", "", n.title), el("small", "", "Open question")), icon("next")))),
    d.compare?.length > 0 && el("section", "", kicker("Compare with"), el("div", "tiles", d.compare.map((c) => sourceTile(c, [k, ...d.compare])))),
    el("section", "", kicker("Source " + d.i), el("p", "how", d.cite), link));
  const head = el("div", "reader-head", el("div", "", kicker(kindOf(d)), el("h2", "", d.title)),
    shareButton("record-" + k, d.title, el("span", "", "Link")),
    readingOrder.length > 1 && el("div", "turn", prev, el("span", "", at + 1 + " / " + readingOrder.length), next), close);
  view.setAttribute("aria-label", d.title);
  view.classList.toggle("no-page", !d.scan);
  const stage = d.scan && el("div", "stage", el("p", "", "Opening the page…")), tools = d.scan && el("div", "stage-tools"), leaves = d.pages > 1 && el("div", "stage-tools stage-pages");
  view.replaceChildren(head, el("div", "reader-body", d.scan && el("div", "photo", leaves, stage, tools), notes));
  if (!view.open) view.showModal();
  close.focus({ preventScroll: true });
  let shown = 0, fly;
  if (d.scan) showPage(1);

  /** One page of the record, whole. A spot is given only when the reader asks to go to it. */
  async function showPage(n, spot) {
    if (n === shown) return spot && fly(spot);
    const request = ++ticket;
    stopScan();
    stage.replaceChildren(el("p", "", "Opening the page…"));
    try {
      const img = image("v" + d.i + (n > 1 ? "-" + n : "") + ".jpg", d.title + (d.pages > 1 ? ", page " + n : ""));
      await img.decode();
      if (request !== ticket || !view.open) return;
      stage.replaceChildren(img);
      if (leaves) {
        const earlier = button("Previous page", () => showPage(n - 1), "", icon("prev")), later = button("Next page", () => showPage(n + 1), "", icon("next"));
        earlier.disabled = n === 1;
        later.disabled = n === d.pages;
        leaves.replaceChildren(earlier, el("span", "", "Page " + n + " of " + d.pages), later);
      }
      // The bars take their room first, and the page is fitted to what is left.
      shown = n;
      fly = bindScan(img, stage, tools, n === 1 && d.focus);
      const save = el("a", "", "Save");
      Object.assign(save, { download: "record-" + d.i + (n > 1 ? "-" + n : "") + ".jpg", href: img.src });
      tools.append(save);
      if (spot) fly(spot);
    } catch {
      if (request !== ticket || !view.open) return;
      shown = 0;
      stage.replaceChildren(button("Could not open this page. Try again", () => showPage(n, spot)));
    }
  }
}
/** Makes one page move under the hand. Returns a way to go to a spot on it: [across, down, zoom]. */
function bindScan(img, frame, tools, focus) {
  let w, h, scale, x, y;
  const less = button("Zoom out", () => zoom(1 / 1.5), "", icon("minus")), more = button("Zoom in", () => zoom(1.5), "", icon("plus"));
  const draw = () => {
    const hold = (n, room) => Math.max(-room, Math.min(room, n));
    x = hold(x, Math.max(0, (scale * w - frame.clientWidth) / 2));
    y = hold(y, Math.max(0, (scale * h - frame.clientHeight) / 2));
    img.style.transform = "translate(" + x + "px," + y + "px) scale(" + scale + ")";
    less.disabled = scale <= 1;
    more.disabled = scale >= 14;
  };
  const fit = () => {
    const k = Math.min((frame.clientWidth - 24) / img.naturalWidth, (frame.clientHeight - 24) / img.naturalHeight, 1);
    w = img.naturalWidth * k;
    h = img.naturalHeight * k;
    scale = 1;
    x = y = 0;
    img.style.width = w + "px";
    img.style.height = h + "px";
    draw();
  };
  const zoom = (f, px = 0, py = 0) => {
    const z = Math.min(14, Math.max(1, scale * f));
    x = px - ((px - x) * z) / scale;
    y = py - ((py - y) * z) / scale;
    scale = z;
    draw();
  };
  const fly = ([fx, fy, s]) => {
    fit();
    scale = Math.max(1, Math.min(14, (frame.clientWidth * s) / w, (frame.clientHeight * 5) / h));
    x = (0.5 - fx) * w * scale;
    y = (0.5 - fy) * h * scale;
    img.classList.add("glide");
    draw();
    setTimeout(() => img.classList.remove("glide"), 500);
  };
  const point = (e) => {
    const r = frame.getBoundingClientRect();
    return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2];
  };
  gestures(frame, { point, zoom, pan: (dx, dy) => ((x += dx), (y += dy), draw()) });
  frame.ondblclick = (e) => (scale > 1 ? fit() : zoom(2.6, ...point(e)));
  frame.onwheel = (e) => (e.preventDefault(), zoom(Math.exp(-e.deltaY * 0.002), ...point(e)));
  tools.replaceChildren(less, button("Full page", fit), more);
  if (focus) tools.append(button("Go to the entry", () => fly(focus), "to-entry"));
  let size = "";
  const watch = new ResizeObserver(() => {
    const now = frame.clientWidth + "x" + frame.clientHeight;
    if (size && size !== now) fit();
    size = now;
  });
  fit();
  watch.observe(frame);
  stopScan = () => watch.disconnect();
  return fly;
}
