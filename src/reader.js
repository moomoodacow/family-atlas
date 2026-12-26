// A record, large, with what it says and what it is used for.
let reading = null, readingOrder = [], ticket = 0, stopScan = () => {};
function openRecord(k, order = [k]) {
  readingOrder = order.includes(k) ? order : [k, ...order];
  readRecord(k);
}
const turnRecord = (dir) => {
  const k = readingOrder[readingOrder.indexOf(reading) + dir];
  if (k) readRecord(k);
};
function readRecord(k) {
  const d = docs[k], view = $("view"), request = ++ticket, at = readingOrder.indexOf(k);
  reading = k;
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
  }[d.read];
  const uses = P.flatMap((p) => (p.living ? [] : lifeOf(p.id).filter((r) => sourcesOf(r).includes(k))));
  const notes = el("div", "notes",
    el("section", "", kicker("What this record tells us"), el("p", "tells", d.note), how && el("p", "how", how)),
    d.transcription && el("section", "", kicker(d.transcriptionExcerpt ? "From the page" : "The words on the page"),
      el("blockquote", "", d.transcription.split(/\n+/).map((t) => el("p", "", t)))),
    uses.length > 0 && el("section", "", kicker("Where the atlas uses it"), uses.map((r) =>
      button("Open " + r.date + " in " + people[r.id].name + "’s life", () => (view.close(), go("person-" + r.id + "-" + r.slug)), "use",
        el("time", "", r.undated ? "?" : String(r.y)), el("span", "", el("strong", "", people[r.id].name), el("small", "", position(r.id))), icon("next")))),
    d.compare?.length > 0 && el("section", "", kicker("Compare with"), el("div", "tiles", d.compare.map((c) => sourceTile(c, [k, ...d.compare])))),
    el("section", "", kicker("Source " + d.i), el("p", "how", d.cite), link));
  const head = el("div", "reader-head", el("div", "", kicker(d.cat + (d.read === "tree" ? "" : " · " + d.y)), el("h2", "", d.title)),
    readingOrder.length > 1 && el("div", "turn", prev, el("span", "", at + 1 + " / " + readingOrder.length), next), close);
  view.setAttribute("aria-label", d.title);
  view.classList.toggle("no-page", !d.scan);
  const stage = d.scan && el("div", "stage", el("p", "", "Opening the page…")), tools = d.scan && el("div", "stage-tools");
  view.replaceChildren(head, el("div", "reader-body", d.scan && el("div", "photo", stage, tools), notes));
  if (!view.open) view.showModal();
  close.focus({ preventScroll: true });
  if (d.scan) loadScan();

  async function loadScan() {
    try {
      const img = image("v" + d.i + ".jpg", d.title);
      await img.decode();
      if (request !== ticket || !view.open) return;
      stage.replaceChildren(img);
      bindScan(img, stage, tools, d);
      const save = el("a", "", "Save");
      Object.assign(save, { download: "record-" + d.i + ".jpg", href: img.src });
      tools.append(save);
    } catch {
      if (request !== ticket || !view.open) return;
      stage.replaceChildren(button("Could not open this page. Try again", () => readRecord(k)));
    }
  }
}
function bindScan(img, frame, tools, d) {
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
  const entry = () => {
    fit();
    const [fx, fy, s] = d.focus;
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
  if (d.focus) tools.append(button("Go to the entry", entry, "to-entry"));
  let size = "";
  const watch = new ResizeObserver(() => {
    const now = frame.clientWidth + "x" + frame.clientHeight;
    if (size && size !== now) fit();
    size = now;
  });
  fit();
  watch.observe(frame);
  if (d.focus && narrow.matches) entry();
  stopScan = () => watch.disconnect();
}
