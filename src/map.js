// One camera over one drawn map, used small beside a story and full screen on Places.
// The whole world, drawn from Natural Earth's public outlines in the family's own colors.
const SHEET = { w: 360, h: mercator(78) + mercator(58), mid: (mercator(78) - mercator(58)) / 2 };
const { land: LAND, sea: SEA, ink: INK } = atlas.brand;
/** Each outline as a path in map units, with the box that holds it, so only what is in view is drawn. */
const outlines = Object.fromEntries(Object.entries(MAP).map(([layer, rows]) => [layer, rows.map((steps) => {
  const path = new Path2D(), coast = new Path2D(), box = [1e9, 1e9, -1e9, -1e9];
  let x = 0, y = 0;
  for (let i = 0; i < steps.length; i += 2) {
    const was = x;
    x += steps[i];
    y -= steps[i + 1];
    const px = x / 50, py = y / 50;
    // The cut down the middle of the Pacific is an edge of the drawing, not a shore.
    const cut = Math.abs(px) > 179.9 && Math.abs(was / 50) > 179.9;
    path[i ? "lineTo" : "moveTo"](px, py);
    coast[i && !cut ? "lineTo" : "moveTo"](px, py);
    box[0] = Math.min(box[0], px); box[1] = Math.min(box[1], py);
    box[2] = Math.max(box[2], px); box[3] = Math.max(box[3], py);
  }
  return { path, coast, box };
})]));
const relief = image("./relief.webp"), waiting = new Set();
relief.onload = () => waiting.forEach((repaint) => repaint());
function drawWorld(canvas, view, w, h) {
  const ratio = Math.min(devicePixelRatio || 1, 2), ctx = canvas.getContext("2d"), { s } = view;
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = SEA;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineJoin = ctx.lineCap = "round";
  // The world repeats, so a journey over the Pacific is drawn as one.
  for (const turn of [-360, 0, 360]) {
    const left = view.x + MIDDLE - turn - w / 2 / s, right = left + w / s, top = view.y - SHEET.mid - h / 2 / s, bottom = top + h / s;
    if (right < -180 || left > 180) continue;
    ctx.setTransform(s * ratio, 0, 0, s * ratio, -left * s * ratio, -top * s * ratio);
    const near = 12 / s, seen = ({ box }) => box[2] > left - near && box[0] < right + near && box[3] > top - near && box[1] < bottom + near;
    const put = (layer, style, width, alpha = 1, key = "coast") => {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = style;
      ctx.lineWidth = width / s;
      for (const o of outlines[layer]) if (seen(o)) ctx.stroke(o[key]);
    };
    // Pale bands along the shore, the way an engraved map shows water.
    put("land", "#fff", 15, 0.16);
    put("land", "#fff", 7, 0.2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = LAND;
    for (const o of outlines.land) if (seen(o)) ctx.fill(o.path);
    if (relief.complete && relief.naturalWidth) {
      ctx.globalCompositeOperation = "multiply";
      ctx.globalAlpha = 0.85;
      ctx.drawImage(relief, -180, -mercator(78), 360, SHEET.h);
      ctx.globalCompositeOperation = "source-over";
    }
    if (s > 9) put("rivers", SEA, 1.3, 0.9);
    ctx.globalAlpha = 1;
    ctx.fillStyle = SEA;
    for (const o of outlines.lakes) if (seen(o)) ctx.fill(o.path);
    if (s > 7) put("states", INK, 0.7, 0.28);
    put("borders", INK, 0.9, 0.42);
    put("land", INK, 0.9, 0.6);
  }
  ctx.globalAlpha = 1;
}
function chart(host) {
  const sheet = el("canvas", "sheet");
  const trail = svgNode("svg", { class: "trail", "aria-hidden": true });
  const pins = el("div", "pins");
  host.append(sheet, trail, pins);
  let view = null, frame = 0;
  const self = {
    paint: () => {},
    get view() {
      return view;
    },
    /** Where a place sits in the frame at this view. */
    at(key) {
      const [x, y] = chartXY(key);
      return [host.clientWidth / 2 + (x - view.x) * view.s, host.clientHeight / 2 + (y - view.y) * view.s];
    },
    /** The closest view that holds these places, never closer than `least` map units tall. */
    around(keys, { least = 15, pad = 0.62, most = 1e9 } = {}) {
      const pts = keys.map(chartXY), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      const [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const s = Math.min((host.clientWidth * pad) / Math.max(r - l, 0.1), (host.clientHeight * pad) / Math.max(b - t, 0.1), host.clientHeight / least, most);
      return { x: (l + r) / 2, y: (t + b) / 2, s };
    },
    set(next) {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      // On a tall phone the whole map is a band across the screen, so both shores fit.
      const s = Math.max(next.s, w / SHEET.w, w > h ? h / SHEET.h : 0);
      const hold = (n, half, room) => (half * 2 > room ? 0 : Math.max(half - room / 2, Math.min(room / 2 - half, n)));
      view = { s, x: hold(next.x, w / 2 / s, SHEET.w), y: hold(next.y, h / 2 / s, SHEET.h) };
      drawWorld(sheet, view, w, h);
      self.paint();
    },
    /** Travel there. The camera pulls back on a long move, the way an eye would. */
    fly(next, ms = 900) {
      cancelAnimationFrame(frame);
      if (!view || calm.matches || document.hidden) return self.set(next);
      const from = { ...view }, start = performance.now();
      const far = Math.hypot(next.x - from.x, next.y - from.y) * Math.min(from.s, next.s) / Math.max(host.clientWidth, 1);
      const dip = Math.min(1.1, Math.max(0, far - 0.8) * 0.5);
      const tick = (now) => {
        if (!host.isConnected) return;
        const t = Math.min(1, Math.max(0, (now - start) / ms)), e = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
        self.set({
          x: from.x + (next.x - from.x) * e,
          y: from.y + (next.y - from.y) * e,
          s: Math.exp(Math.log(from.s) + Math.log(next.s / from.s) * e - dip * Math.sin(Math.PI * e)),
        });
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    },
    stop: () => cancelAnimationFrame(frame),
    pins,
    trail,
  };
  waiting.add(() => host.isConnected && view && self.set(view));
  return self;
}
const dot = (x, y, cls = "") => {
  const n = el("i", "dot " + cls);
  n.style.cssText = "left:" + x + "px;top:" + y + "px";
  return n;
};
/** A curve from one place to another: dashed between two records of one life, solid with the class "kin-line". */
function trace(map, a, b, cls = "", bend = 0.12) {
  const [x1, y1] = map.at(a), [x2, y2] = map.at(b);
  const mx = (x1 + x2) / 2 + (y2 - y1) * bend, my = (y1 + y2) / 2 - Math.abs(x2 - x1) * bend;
  const d = "M" + [x1, y1] + "Q" + [mx, my] + " " + [x2, y2];
  map.trail.append(svgNode("path", { d, class: "under " + cls }), svgNode("path", { d, class: cls }));
}
/** The small map beside a passage. It moves as the story does. */
function storyMap() {
  const host = el("span", "story-map");
  const label = el("span", "map-caption");
  const b = button("Explore this place", () => {}, "map-card", host, label);
  const map = chart(host);
  let now;
  map.paint = () => {
    map.trail.replaceChildren();
    map.pins.replaceChildren();
    const { place } = now;
    // Two places closer than the pins are wide are shown as one.
    const apart = now.from && Math.hypot(...map.at(now.from).map((n, i) => n - map.at(place)[i])) > 26;
    const from = apart ? now.from : null;
    if (from) {
      trace(map, from, place);
      map.pins.append(dot(...map.at(from), "from"));
    }
    map.pins.append(dot(...map.at(place)));
    const tags = (from ? [from, place] : [place]).map((k) => {
      const [x, y] = map.at(k), t = el("b", k === place ? "" : "from", placeFlag(k), shortPlace(k));
      const w = host.clientWidth, half = shortPlace(k).length * 4.6 + (placeFlag(k) ? 21 : 6);
      const other = from && map.at(k === place ? from : place);
      const above = other && Math.abs(other[0] - x) < 130 ? y <= other[1] : y > 60;
      t.style.cssText = "left:" + Math.max(half, Math.min(w - half, x)) + "px;top:" + (y + (above ? -24 : 24)) + "px";
      return t;
    });
    map.pins.append(...tags);
  };
  b.show = (row) => {
    now = row;
    b.onclick = () => go("places-" + row.id + "-" + row.slug);
    const name = row.from ? shortPlace(row.from) + " → " + shortPlace(row.place) : placeName(row.place);
    b.setAttribute("aria-label", "Explore on the map: " + name);
    label.replaceChildren(el("strong", "", row.from ? name : places[row.place][0]), el("small", "", row.from ? "Dashes join two records, not a known route" : row.date));
    const move = () => map.fly(row.from ? map.around([row.from, row.place])
      // A birthplace abroad is shown with the seas around it, so it can be found at a glance.
      : map.around([row.place], { least: places[row.place][3] === HOME ? 15 : 34 }));
    if (host.clientWidth) move();
    else requestAnimationFrame(move);
  };
  return b;
}
/** Drag, pinch and wheel for anything with zoom(factor, x, y) and pan(dx, dy). */
function gestures(surface, { point, zoom, pan, free = () => true }) {
  const touches = new Map();
  let moved = false;
  surface.onpointerdown = (e) => {
    if (e.button) return;
    if (!touches.size) moved = false;
    touches.set(e.pointerId, point(e));
    if (touches.size > 1) moved = true;
  };
  surface.onpointermove = (e) => {
    const was = touches.get(e.pointerId);
    if (!was) return;
    const now = point(e), dx = now[0] - was[0], dy = now[1] - was[1];
    if (!moved && Math.hypot(dx, dy) * (surface.unit?.() || 1) < 5) return;
    if (touches.size > 1) {
      const other = [...touches].find(([k]) => k !== e.pointerId)[1];
      const gap = (p) => Math.max(0.1, Math.hypot(other[0] - p[0], other[1] - p[1]));
      zoom(gap(now) / gap(was), ...other);
    } else if (free()) pan(dx, dy);
    moved = true;
    if (!surface.hasPointerCapture(e.pointerId)) surface.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, now);
  };
  surface.onpointerup = surface.onpointercancel = surface.onlostpointercapture = (e) => touches.delete(e.pointerId);
  surface.addEventListener("click", (e) => moved && e.detail && (e.stopPropagation(), e.preventDefault()), true);
}
