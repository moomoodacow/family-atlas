// The frame: the rail, the page behind and the life in front. The address decides what is shown.
let branch = "both";
const open = { page: "", person: null };
const rail = el("nav", "rail"), stage = el("main", "stage"), back = el("div", "back"), front = el("div", "front");
rail.setAttribute("aria-label", "The atlas");
stage.append(back, front);
document.body.prepend(rail, stage);
const tabs = [["", "Tree", "tree"], ["people", "People", "people"], ["timeline", "Timeline", "clock"], ["places", "Places", "map"], ["documents", "Documents", "doc"], ["questions", "Questions", "ask"]];
const lineSelect = el("select", "", new Option(lines.length > 1 ? "Both lines" : "Everyone", "both"), ...lines.map((l) => new Option(l.label + "’s line", l.id)));
lineSelect.setAttribute("aria-label", "Family line");
lineSelect.onchange = () => {
  branch = lineSelect.value;
  open.page = "";
  if (open.person && !inLine(open.person)) go(route.base);
  else render(true);
};
lineSelect.hidden = lines.length < 2;
const home = button(atlas.title, () => go(open.person ? route.base : ""), "home", badge(), icon("close"));
rail.append(home, el("div", "tabs", tabs.map(([path, label, glyph]) => {
  const b = button(label, () => go(path), "tab", icon(glyph), el("span", "", label));
  b.dataset.page = path;
  return b;
})), el("div", "aids", lineSelect,
  button("Search the atlas", openSearch, "aid", icon("search"), el("span", "", "Search")),
  button("Share the atlas", () => share("", atlas.title), "aid", icon("share"), el("span", "", "Share"))));

/** Every address the atlas understands. Anything else is the tree. */
function route(path) {
  const [, kind, rest = ""] = /^([a-z]+)(?:-(.*))?$/.exec(path) || [];
  const known = (id) => Object.hasOwn(people, id) && !people[id].living;
  if (kind === "story") {
    const s = stories.find((x) => x.id === rest);
    if (s) return { person: s.person, slug: s.id };
  }
  if (kind === "person" || kind === "places") {
    const [, id, slug] = /^(\w*)-?(.*)$/.exec(rest);
    if (known(id)) return kind === "person" ? { person: id, slug } : { page: "places", args: [id, slug] };
  }
  if (kind === "place" && places[rest]) return { page: "places", args: [null, null, rest] };
  if (kind === "note" && atlas.notes.some((n) => n.id === rest)) return { page: "questions", args: [rest] };
  if (kind === "record" && docs[rest]) return { page: "documents", args: [], record: rest };
  if (kind === "stories") return { page: "people", args: [] };
  if (tabs.some(([p]) => p === kind)) return { page: kind, args: [] };
  return { page: "", args: [] };
}
route.base = "";
const pathNow = () => location.hash.slice(1);
const scrollers = () => ({ back: back.firstChild?.scrollTop || 0, front: front.firstChild?.scrollTop || 0 });
function go(path) {
  $("view").open && $("view").close();
  $("modal").open && $("modal").close();
  if (over === null) history.replaceState(scrollers(), "");
  // From a record, the new page takes the place of the record in the history.
  if (over !== null || path !== pathNow()) history[over === null ? "pushState" : "replaceState"](null, "", path ? "#" + path : location.pathname);
  over = null;
  render();
}
/** What was pressed to open a life. The keyboard goes back to it when the life closes. */
let opener = null;
/** Draw what the address says. The page behind a life stays as it was. */
function render(fresh = false) {
  const to = route(pathNow()), saved = history.state, was = open.person;
  if (to.person && !was) opener = document.activeElement;
  if (to.person && !inLine(to.person)) {
    branch = "both";
    open.page = "";
  }
  if (to.args?.[0] && to.page === "places" && !inLine(to.args[0])) branch = "both";
  lineSelect.value = branch;
  // The page behind: the one asked for, or whichever one the reader came from.
  const hash = to.person ? route.base : to.record ? "documents" : pathNow();
  const behind = to.person ? route(hash) : to, key = branch + "|" + hash;
  if (open.page !== key || fresh || !back.firstChild) {
    const make = { "": treePage, people: peoplePage, timeline: timelinePage, places: placesPage, documents: documentsPage, questions: questionsPage }[behind.page];
    const page = make(...behind.args);
    back.replaceChildren(page);
    open.page = key;
    page.arrive?.();
    if (saved?.back) page.scrollTop = saved.back;
    page.dispatchEvent(new Event("scroll"));
  }
  route.base = hash;
  onPassage = null;
  open.person = to.person || null;
  stage.dataset.page = behind.page || "tree";
  document.body.classList.toggle("reading", !!to.person);
  home.setAttribute("aria-label", to.person ? "Close this life" : atlas.title);
  back.firstChild.follow?.(open.person);
  if (to.person) {
    const life = lifePanel(to.person, to.slug);
    front.replaceChildren(button("Close this life", closeLife, "round life-close", icon("close")), life);
    front.prepend(life);
    life.arrive(saved?.front);
  } else {
    front.replaceChildren();
    if (was && document.activeElement === document.body)
      (back.contains(opener) ? opener : back.querySelector('[data-person="' + was + '"]'))?.focus({ preventScroll: true });
  }
  if (to.record) openRecord(to.record, D.map((d) => d.id));
  for (const b of rail.querySelectorAll(".tab"))
    if (b.dataset.page === behind.page) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  document.title = to.person ? people[to.person].name + " · " + atlas.title : atlas.title;
}
const closeLife = () => go(route.base);
window.addEventListener("popstate", () => {
  const under = over;
  over = null;
  $("view").open && $("view").close();
  $("modal").open && $("modal").close();
  // Back from a record: the page under it never went away.
  if (under !== pathNow()) render();
});
$("view").addEventListener("close", () => {
  ticket++;
  reading = null;
  if (pathNow().startsWith("record-")) history.replaceState(scrollers(), "", "#documents");
  stopScan();
  if (over !== null) history.back();
});
for (const id of ["view", "modal"]) $(id).addEventListener("click", (e) => e.target === $(id) && $(id).close());
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if ($("view").open) {
    if (step) turnRecord(step);
    return;
  }
  if ($("modal").open || e.target.closest("input,select,textarea")) return;
  if (e.key === "Escape" && open.person) closeLife();
  if (e.key === "/") {
    e.preventDefault();
    openSearch();
  }
});
matchMedia("(min-width:1240px)").addEventListener("change", () => open.person && render());
if (atlas.example) document.body.append(el("p", "example", "Example family. Everyone here is invented."));
history.scrollRestoration = "manual";
render();
