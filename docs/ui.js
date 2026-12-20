import { makePlot } from "./graph.js?v=2003";
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const app = $("#app"),
  nav = $("#nav"),
  stage = $("#stage"),
  inspector = $("#inspector"),
  listing = $("#listing"),
  find = $("#find");
const {
  branches,
  github,
  linkedin,
  pdf,
  bio,
  school,
  degree,
  year,
  paper,
  paperTitle,
} = JSON.parse($("#catalog").textContent);
const projects = branches.flatMap((b) => b.items);
const fields = new Map(branches.map((b) => [b.id, b]));
const items = new Map(projects.map((i) => [i.id, i]));
const parent = new Map(branches.flatMap((b) => b.items.map((i) => [i.id, b])));
const folder = {
  physics: 44,
  systems: 39,
  learning: 40,
  tools: 45,
  teaching: 38,
  math: 47,
};
const pictures = {
  qscope: 28,
  spectroscopy: 17,
  radar: 14,
  zebrafish: 20,
  helix: 11,
  atlasfs: 27,
  relayipc: 36,
  makerspace: 34,
  ibm: 15,
  emory: 12,
  rahnev: 7,
  soundings: 20,
  relay: 16,
  lens: 7,
  pilot: 26,
  capture: 8,
  central: 34,
  companion: 10,
  "physics-ta": 17,
  club: 29,
  dobi: 9,
  "soundings-math": 18,
  folding: 20,
  sandia: 28,
  shadowboxing: 21,
  bloomberg: 19,
};
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (n, size) =>
  '<i class="i" aria-hidden="true" style="--i:' +
  n +
  (size ? ";--s:" + size + "px" : "") +
  '"></i>';
const link = (to, text, cls = "") =>
  '<a class="' +
  cls +
  '" href="' +
  esc(to) +
  '"' +
  (to[0] === "#" ? "" : ' target="_blank" rel="noopener"') +
  ">" +
  text +
  "</a>";
const route = (id, title, cls) => link("#" + id, title, cls);
const seenKey = "dobromir.explored.v1",
  favKey = "dobromir.favorites.v1";
function read(key) {
  try {
    return new Set(
      JSON.parse(localStorage.getItem(key) || "[]").filter((id) =>
        items.has(id),
      ),
    );
  } catch {
    return new Set();
  }
}
function store(key, s) {
  try {
    localStorage.setItem(key, JSON.stringify([...s]));
  } catch {}
}
const stars = read(favKey),
  seen = read(seenKey);
let current = "",
  fieldFilter = "",
  ordering = "field",
  maxPos = 0,
  plot;
const labels = {
  tree: "Skill tree",
  work: "Project index",
  about: "About me",
  favorites: "Favorites",
};
const title = (id) =>
  Object.hasOwn(labels, id)
    ? labels[id]
    : fields.get(id)?.title || items.get(id)?.title;
const navrow = (url, name, n, count = "") =>
  link(
    url,
    icon(n, 18) +
      '<span class="navtext">' +
      esc(name) +
      "</span><small>" +
      count +
      "</small>",
    "nav",
  );
const group = (name, body) =>
  '<section class="group"><button class="groupTitle" aria-expanded="true">' +
  name +
  '<b aria-hidden="true"></b></button><div class="groupBody">' +
  body +
  "</div></section>";
function menu() {
  nav.innerHTML =
    group(
      "My portfolio",
      navrow("#tree", "Skill tree", 20) +
        navrow("#work", "Project index", 3, projects.length) +
        navrow("#favorites", "Favorites", 6, stars.size) +
        navrow("#about", "About me", 13),
    ) +
    group(
      "Fields",
      branches
        .map((b) => navrow("#" + b.id, b.title, folder[b.id], b.items.length))
        .join(""),
    ) +
    group(
      "Links",
      navrow(pdf, "Résumé (PDF)", 4) +
        navrow(github, "GitHub", 11) +
        navrow(linkedin, "LinkedIn", 14) +
        navrow(paper, "IEEE paper", 10),
    ) +
    group("Recently viewed", '<div id="recent"></div>');
}
function recent() {
  $("#recent").innerHTML =
    Array.from(seen)
      .reverse()
      .slice(0, 3)
      .map((id) => navrow("#" + id, items.get(id).short, pictures[id]))
      .join("") || '<div class="disk">Open a project to add it here.</div>';
  $('a.nav[href="#favorites"] small').textContent = stars.size;
}
function drawer(on) {
  app.classList.toggle("drawer", on);
  $("#veil").hidden = !on;
  $("#menu").setAttribute("aria-expanded", on);
}
function maximize(on) {
  app.classList.toggle("max", on);
  const b = $("#expand");
  b.title = (on ? "Restore" : "Maximize") + " skill tree";
  b.setAttribute("aria-label", b.title);
  plot?.resize();
}
function updateStatus(text, n = 34) {
  $("#status").innerHTML = icon(n, 16) + "<b>" + esc(text) + "</b>";
}
function favorite(i, compact = false) {
  return (
    '<button class="favorite ' +
    (compact ? "" : "command") +
    '" data-star="' +
    i.id +
    '" aria-label="Favorite ' +
    esc(i.title) +
    '" aria-pressed="' +
    stars.has(i.id) +
    '" title="' +
    (stars.has(i.id) ? "Remove from" : "Add to") +
    ' Favorites">' +
    icon(6, 18) +
    (compact ? "" : stars.has(i.id) ? "Saved" : "Favorite") +
    "</button>"
  );
}
function buildTree() {
  $("#branches").innerHTML = branches
    .map(
      (b) =>
        '<div class="branch" style="--color:' +
        b.color +
        '">' +
        route(b.id, icon(folder[b.id]) + esc(b.title), "category") +
        '<div class="leaves">' +
        b.items
          .map((i) => route(i.id, icon(pictures[i.id]) + esc(i.short), "leaf"))
          .join("") +
        "</div></div>",
    )
    .join("");
  const lines = () => $$("#wires g");
  $$(".branch").forEach((group, index) => {
    function highlight(active) {
      stage.toggleAttribute("data-over", active);
      group.classList.toggle("over", active);
      lines()[index]?.classList.toggle("over", active);
      if (!active) {
        $$(".relatedNode").forEach((a) => a.classList.remove("relatedNode"));
        if (current === "tree") updateStatus("Skill tree", 20);
      }
    }
    const lead = lines()[index];
    lead.onpointerenter = () => {
      highlight(true);
      updateStatus(branches[index].intro, folder[branches[index].id]);
    };
    lead.onpointerleave = () => highlight(false);
    lead.onclick = () => go("#" + branches[index].id);
    for (const a of group.querySelectorAll("a")) {
      const enter = () => {
        highlight(true);
        const key = a.hash.slice(1);
        for (const id of items.get(key)?.related || [])
          $('.leaf[href="#' + id + '"]')?.classList.add("relatedNode");
        updateStatus(
          items.get(key)?.summary || fields.get(key)?.intro,
          pictures[key] ?? folder[key],
        );
      };
      a.onpointerenter = a.onfocus = enter;
      a.onpointerleave = a.onblur = () => highlight(false);
    }
  });
}
function panel(name, content) {
  inspector.innerHTML =
    '<div class="titlebar"><span class="mark">JS</span><h2>' +
    esc(name) +
    '</h2><button class="close" title="Return to tree" aria-label="Close panel">×</button></div><div class="paper" tabindex="0">' +
    content +
    "</div>";
}
const heading = (t) => '<h3 id="detailTitle">' + esc(t) + "</h3>";
function showField(b) {
  panel(
    "Project folder",
    heading(b.title) +
      '<div class="inset">' +
      b.items.length +
      " projects and roles</div><p>" +
      esc(b.intro) +
      "</p><hr>" +
      b.items
        .map((i) =>
          route(
            i.id,
            icon(pictures[i.id], 24) +
              "<span>" +
              esc(i.title) +
              "<small>" +
              esc(i.role) +
              "</small></span>",
            "file",
          ),
        )
        .join("") +
      "<hr>" +
      route("tree", "Back to skill tree"),
  );
}
function showItem(i, b) {
  const tags = i.skills
    .map((s) => route("work?q=" + encodeURIComponent(s), esc(s)))
    .join(" · ");
  const sources = i.links
    .map(([name, url], n) =>
      link(url, esc(name), "command" + (!n ? " primary" : "")),
    )
    .join("");
  panel(
    b.title,
    heading(i.title) +
      '<div class="inset">' +
      esc(i.role) +
      "</div>" +
      (i.time ? "<time>" + esc(i.time) + "</time>" : "") +
      "<p>" +
      esc(i.summary) +
      "</p><p>" +
      esc(i.body) +
      '</p><div class="skills"><b>Skills</b> &nbsp;' +
      tags +
      '</div><div class="actions">' +
      sources +
      favorite(i) +
      '</div><hr><div class="related"><b>Related work</b>' +
      i.related.map((id) => route(id, esc(items.get(id).short))).join("") +
      "</div><hr>" +
      route(b.id, "Open " + esc(b.title)) +
      " &nbsp; · &nbsp; " +
      route("tree", "Skill tree"),
  );
}
function showAbout() {
  panel(
    "About me",
    heading("Dobromir Iliev") +
      '<div class="inset">' +
      esc(degree) +
      "</div><p>" +
      esc(school) +
      "<br>" +
      esc(year) +
      "</p><p>" +
      esc(bio) +
      "</p><p>I also teach physics labs and make animations for linear algebra. My desktop launcher " +
      route("central", "Dobi Central") +
      " and the Web 2003 graphics in " +
      route("soundings-math", "Soundings Math") +
      ' inspired this site.</p><div class="actions">' +
      link(pdf, "Résumé (PDF)", "command primary") +
      link(github, "GitHub", "command") +
      link(linkedin, "LinkedIn", "command") +
      "</div><hr><b>Publication</b><p>" +
      link(paper, esc(paperTitle)) +
      '. IEEE Underwater Technology, 2025.</p><hr><button id="clear" class="textlink">Clear recently viewed</button>',
  );
}
function indexView() {
  const fav = current === "favorites";
  const q = find.value.trim().toLowerCase();
  let rows = projects.filter(
    (i) =>
      (!fav || stars.has(i.id)) &&
      (!fieldFilter || parent.get(i.id).id === fieldFilter) &&
      [
        i.title,
        i.short,
        i.role,
        i.summary,
        i.body,
        i.time,
        parent.get(i.id).title,
        ...i.skills,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
  );
  if (ordering === "title") rows.sort((a, b) => a.title.localeCompare(b.title));
  const options = branches
    .map((b) => '<option value="' + b.id + '">' + esc(b.title) + "</option>")
    .join("");
  listing.innerHTML =
    '<div class="heading"><h2>' +
    (fav ? "Favorites" : q ? "Search results" : "Project index") +
    "</h2>" +
    route("tree", "Skill tree ›") +
    "</div>" +
    '<div id="filters"><select id="field" aria-label="Filter by field"><option value="">All fields</option>' +
    options +
    '</select><select id="order" aria-label="Sort projects"><option value="field">By field</option><option value="title">Name A–Z</option></select><span>' +
    rows.length +
    " of " +
    projects.length +
    "</span></div>" +
    (rows.length
      ? "<table><thead><tr><th>Name</th><th>Field</th><th>Skills</th><th>Favorite</th></tr></thead><tbody>" +
        rows
          .map(
            (i) =>
              "<tr><td>" +
              route(
                i.id,
                icon(pictures[i.id], 24) + esc(i.title),
                "fielditem",
              ) +
              "</td><td>" +
              route(parent.get(i.id).id, esc(parent.get(i.id).title)) +
              "</td><td>" +
              esc(i.skills.join(", ")) +
              "</td><td>" +
              favorite(i, true) +
              "</td></tr>",
          )
          .join("") +
        "</tbody></table>"
      : "<p>" +
        (fav && !stars.size
          ? "Select the star next to any project to save it here. " +
            route("work", "Browse projects", "textlink")
          : 'No matches. <button id="clearSearch" class="textlink">Show all</button>') +
        "</p>");
  $("#field").value = fieldFilter;
  $("#order").value = ordering;
  $("#field").onchange = (e) => {
    fieldFilter = e.target.value;
    indexView();
    $("#field").focus();
  };
  $("#order").onchange = (e) => {
    ordering = e.target.value;
    indexView();
    $("#order").focus();
  };
  updateStatus(rows.length + " " + (rows.length === 1 ? "item" : "items"), 3);
}
function render(searching = false) {
  const [slug, params = ""] = location.hash.slice(1).split("?");
  current = title(slug) ? slug : "tree";
  const item = items.get(current),
    b = fields.get(current) || parent.get(current);
  const list = current === "work" || current === "favorites";
  const detail = !list && current !== "tree";
  if (!searching) {
    find.value = new URLSearchParams(params).get("q") || "";
    fieldFilter = "";
  }
  document.title = "Dobromir Iliev · " + title(current);
  $("#back").disabled = history.state?.pos <= 0;
  $("#forward").disabled = history.state?.pos >= maxPos;
  drawer(false);
  if (list) maximize(false);
  if (item) {
    seen.delete(current);
    seen.add(current);
    store(seenKey, seen);
  }
  recent();
  for (const a of $$(".nav"))
    a.classList.toggle("sel", a.hash === "#" + (b?.id || current));
  const path = [
    "tree",
    ...(item ? [b.id] : []),
    ...(current === "tree" ? [] : [current]),
  ];
  $(".crumbs").innerHTML =
    icon(34, 18) +
    path
      .map((key, i) => route(key, i ? esc(title(key)) : "Dobromir Iliev"))
      .join('<span class="gt">›</span>') +
    (current === "tree" ? '<span class="gt">›</span>Skill tree' : "");
  const swap = $("#switch");
  swap.href = list ? "#tree" : "#work";
  swap.innerHTML =
    icon(list ? 20 : 3, 19) + (list ? "Skill tree" : "Project index");
  $("#count").textContent = projects.length + " projects and roles";
  $("#applet").hidden = list;
  listing.hidden = !list;
  inspector.hidden = !detail;
  stage.classList.toggle("detail", detail);
  $("#hint").textContent = detail
    ? "Drag to rotate the surface"
    : "Drag to rotate  ·  Select a project to open it";
  stage.removeAttribute("data-over");
  $$(".relatedNode").forEach((a) => a.classList.remove("relatedNode"));
  $$(".over").forEach((a) => a.classList.remove("over"));
  $("main").scrollTop = 0;
  if (list) {
    inspector.replaceChildren();
    indexView();
    return;
  }
  listing.replaceChildren();
  if (item) showItem(item, b);
  else if (b) showField(b);
  else if (current === "about") showAbout();
  else inspector.replaceChildren();
  updateStatus(title(current), pictures[current] ?? folder[current] ?? 20);
  plot.show(b ? branches.indexOf(b) : 0);
}
function go(hash, replace = false, searching = false) {
  if (location.hash !== hash) {
    if (replace) history.replaceState(history.state, "", hash);
    else {
      maxPos = history.state.pos + 1;
      history.pushState({ pos: maxPos }, "", hash);
    }
  }
  render(searching);
}
function onSearch() {
  const q = find.value;
  const id = current === "favorites" ? "favorites" : "work";
  go("#" + id + (q ? "?q=" + encodeURIComponent(q) : ""), current === id, true);
}
function escape() {
  if (app.classList.contains("drawer")) drawer(false);
  else if (app.classList.contains("max")) maximize(false);
  else if (document.activeElement === find && find.value) {
    find.value = "";
    onSearch();
  } else if (current !== "tree") go("#tree");
  else find.blur();
}
app.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (a && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
    e.preventDefault();
    go(a.hash);
    if (e.detail === 0) {
      const target = inspector.hidden
        ? listing.hidden
          ? $("#plot")
          : $("#field")
        : $(".paper");
      target.focus({ preventScroll: true });
    }
    return;
  }
  const t = e.target.closest("button");
  if (!t) return;
  if (t.classList.contains("groupTitle")) {
    const shut = t.parentNode.classList.toggle("shut");
    t.setAttribute("aria-expanded", !shut);
  }
  if (t.dataset.star) {
    let id = t.dataset.star;
    if (stars.has(id)) stars.delete(id);
    else stars.add(id);
    store(favKey, stars);
    recent();
    if (current === "favorites") indexView();
    else {
      t.outerHTML = favorite(items.get(id), current === "work");
      if (!e.detail) $('[data-star="' + id + '"]').focus();
    }
  }
  if (t.classList.contains("close")) go("#tree");
  if (t.id === "clear") {
    seen.clear();
    store(seenKey, seen);
    recent();
    t.textContent = "Recently viewed cleared";
    t.disabled = true;
  }
  if (t.id === "clearSearch") {
    fieldFilter = "";
    find.value = "";
    onSearch();
  }
});
$("#menu").onclick = () => drawer(!app.classList.contains("drawer"));
$("#veil").onclick = () => drawer(false);
$("#expand").onclick = () => maximize(!app.classList.contains("max"));
$("#refresh").onclick = () => {
  plot.reset();
  render();
};
$("#back").onclick = () => history.back();
$("#forward").onclick = () => history.forward();
$("#help").onclick = () => $("#tips").showModal();
$("#ok").onclick = $("#dismiss").onclick = () => $("#tips").close();
find.oninput = onSearch;
find.onkeydown = (e) => {
  if (e.key === "Enter") $("#listing .fielditem")?.click();
};
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || $("#tips").open) return;
  if (e.key === "Escape") {
    e.preventDefault();
    escape();
  }
  if (e.key === "/" && document.activeElement !== find) {
    e.preventDefault();
    maximize(false);
    drawer(false);
    find.focus();
    find.select();
  }
});
window.onpopstate = () => {
  if (history.state?.pos == null)
    history.replaceState({ pos: ++maxPos }, "", location.href);
  render();
};
history.replaceState({ pos: 0 }, "", location.href);
$$("[data-i]").forEach(
  (i) => (i.outerHTML = icon(i.dataset.i, i.dataset.size)),
);
app.hidden = false;
const smallScreen = matchMedia("(max-width:365px)");
function searchHint() {
  find.placeholder = smallScreen.matches
    ? "Search"
    : "Search projects & skills";
}
searchHint();
smallScreen.addEventListener("change", searchHint);
menu();
plot = makePlot(branches.map((b) => b.color));
buildTree();
render();
