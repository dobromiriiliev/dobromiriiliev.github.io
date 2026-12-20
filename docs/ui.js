import { makeGraph, buildNetwork, skillID } from "./graph.js?v=paths1";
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
  paths,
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
const courses = new Map(
  paths.flatMap((p, track) =>
    p.courses.map((c, index) => [c.id, { ...c, path: p, index, track }]),
  ),
);
const conceptsFor = (id) =>
  [...courses.values()].filter((c) => Object.hasOwn(c.examples, id));
const projects = branches.flatMap((b) => b.items);
const fields = new Map(branches.map((b) => [b.id, b]));
const items = new Map(projects.map((i) => [i.id, i]));
const parent = new Map(branches.flatMap((b) => b.items.map((i) => [i.id, b])));
const network = buildNetwork(branches);
const skills = network.skills;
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
for (const project of projects) pictures[project.id] ??= 11;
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
  graph;
const labels = {
  tree: "Skill tree",
  network: "All connections",
  work: "Project index",
  "skill-index": "Skill index",
  about: "About me",
  favorites: "Favorites",
};
const title = (id) =>
  Object.hasOwn(labels, id)
    ? labels[id]
    : courses.get(id)?.title ||
      fields.get(id)?.title ||
      items.get(id)?.title ||
      skills.get(id)?.name;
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
        navrow("#network", "All connections", 36) +
        navrow("#work", "Project index", 3, projects.length) +
        navrow("#skill-index", "Skill index", 10, skills.size) +
        navrow("#favorites", "Favorites", 6, stars.size) +
        navrow("#about", "About me", 13),
    ) +
    group(
      "Course paths",
      paths
        .map((p) => navrow("#" + p.courses[0].id, p.title, p.icon))
        .join("") + navrow("#club", "Leadership", 13),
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
  graph?.resize();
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
  const tags = i.skills.map((s) => route(skillID(s), esc(s))).join(" · ");
  const conceptLinks = conceptsFor(i.id)
    .map((c) => route(c.id, esc(c.title)))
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
      "</p>" +
      (conceptLinks
        ? '<div class="skills"><b>Concepts</b> &nbsp;' + conceptLinks + "</div>"
        : "") +
      '<div class="skills tags"><b>Skills</b> &nbsp;' +
      tags +
      '</div><div class="actions">' +
      sources +
      favorite(i) +
      '</div><hr><div class="related">' +
      (network.related.get(i.id).length ? "<b>Related work</b>" : "") +
      network.related
        .get(i.id)
        .map((id) => route(id, esc(items.get(id).short)))
        .join("") +
      "</div><hr>" +
      route(b.id, "Open " + esc(b.title)) +
      " &nbsp; · &nbsp; " +
      route("tree", "Skill tree"),
  );
}
function showSkill(skill) {
  const courses = new Map(
    paths.flatMap((p, track) =>
      p.courses.map((c, index) => [c.id, { ...c, path: p, index, track }]),
    ),
  );
  const conceptsFor = (id) =>
    [...courses.values()].filter((c) => Object.hasOwn(c.examples, id));
  const projects = skill.projects.map((id) => items.get(id));
  const n = projects.length;
  panel(
    "Skill",
    heading(skill.name) +
      '<div class="inset">' +
      n +
      (n === 1 ? " project or role" : " projects and roles") +
      "</div>" +
      projects
        .map((i) =>
          route(
            i.id,
            icon(pictures[i.id], 24) +
              "<span>" +
              esc(i.title) +
              "<small>" +
              esc(parent.get(i.id).title) +
              "</small></span>",
            "file",
          ),
        )
        .join("") +
      "<hr>" +
      route("tree", "Back to skill tree"),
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
function skillIndex() {
  const rows = [...skills.values()].sort(
    (a, b) =>
      b.projects.length - a.projects.length || a.name.localeCompare(b.name),
  );
  listing.innerHTML =
    '<div class="heading"><h2>Skill index</h2>' +
    route("tree", "Skill tree ›") +
    "</div>" +
    '<table class="allSkills"><thead><tr><th>Skill</th><th>Projects and roles</th></tr></thead><tbody>' +
    rows
      .map(
        (s) =>
          "<tr><td>" +
          route(
            s.id,
            icon(s.projects.length > 1 ? 6 : 4, 18) + esc(s.name),
            "fielditem",
          ) +
          "</td><td>" +
          s.projects
            .map((id) => route(id, esc(items.get(id).short)))
            .join(" · ") +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table>";
  updateStatus(rows.length + " skills", 10);
}
function indexView() {
  const fav = current === "favorites";
  const q = find.value.trim().toLowerCase();
  const foundCourses =
    q && !fav
      ? [...courses.values()].filter((c) =>
          (c.title + " " + c.code + " " + c.id + " " + c.path.title)
            .toLowerCase()
            .includes(q),
        )
      : [];
  let rows = projects.filter(
    (i) =>
      (!fav || stars.has(i.id)) &&
      (!fieldFilter || parent.get(i.id).id === fieldFilter) &&
      (foundCourses.some((c) => Object.hasOwn(c.examples, i.id)) ||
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
          .includes(q)),
  );
  if (ordering === "title") rows.sort((a, b) => a.title.localeCompare(b.title));
  const matches =
    q && !fav
      ? [...skills.values()]
          .filter(
            (s) =>
              s.name.toLowerCase().includes(q) &&
              s.projects.some(
                (id) => !fieldFilter || parent.get(id).id === fieldFilter,
              ),
          )
          .sort((a, b) => a.name.length - b.name.length)
      : [];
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
    (foundCourses.length
      ? '<div class="matches"><b>Concepts</b> &nbsp;' +
        foundCourses
          .map((c) => route(c.id, c.code + " · " + esc(c.title), "textlink"))
          .join(" &nbsp; ") +
        "</div>"
      : "") +
    (matches.length
      ? '<div class="matches"><b>Skills</b> &nbsp;' +
        matches
          .map((s) =>
            route(
              s.id,
              esc(s.name) + " (" + s.projects.length + ")",
              "textlink",
            ),
          )
          .join(" · ") +
        "</div>"
      : "") +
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
              i.skills.map((s) => route(skillID(s), esc(s))).join(", ") +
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
function courseButton(c, core = false) {
  const ids = Object.keys(c.examples);
  const sample = items.get(ids[0]).short;
  const note = core
    ? ""
    : "<small>" +
      esc(sample) +
      (ids.length > 1 ? " +" + (ids.length - 1) : "") +
      "</small>";
  return route(
    c.id,
    icon(c.icon, core ? 26 : 23) +
      "<span><em>" +
      c.code +
      "</em><strong>" +
      esc(c.title) +
      "</strong>" +
      note +
      "</span>",
    "course",
  );
}
function showCourses(course) {
  const road = $("#road");
  road.scrollTop = 0;
  if (!course) {
    road.innerHTML =
      '<div class="roadmap"><div class="foundation"><h3>CS foundations</h3><div class="basics">' +
      paths[0].courses.map((c) => courseButton(c, true)).join("") +
      '</div></div><div class="trunk" aria-hidden="true"></div><div class="tracks">' +
      paths
        .slice(1)
        .map(
          (p) =>
            '<section class="track" style="--tint:' +
            p.color +
            '"><h3>' +
            icon(p.icon, 27) +
            esc(p.title) +
            '</h3><div class="trail">' +
            p.courses.map((c) => courseButton(c)).join("") +
            "</div></section>",
        )
        .join("") +
      "</div></div>";
    updateStatus("Select a concept to see how I used it.", 20);
    for (const a of road.querySelectorAll(".course")) {
      const c = courses.get(a.hash.slice(1));
      a.onfocus = a.onmouseenter = () => updateStatus(c.idea, c.icon);
      a.onblur = a.onmouseleave = () =>
        updateStatus("Select a concept to see how I used it.", 20);
    }
    return;
  }
  const { path, index } = course;
  const next = path.courses[index + 1];
  const row = (c, j) =>
    route(
      c.id,
      "<span>" + c.code + "</span>" + esc(c.title),
      "lessonLink" + (index === j ? " here" : ""),
    );
  const entries = Object.entries(course.examples).sort(
    ([a], [b]) => Number(!!items.get(b).auto) - Number(!!items.get(a).auto),
  );
  const examples = entries
    .map(([id, example]) =>
      route(
        id,
        icon(pictures[id] ?? 11, 25) +
          "<span><strong>" +
          esc(items.get(id).title) +
          "</strong><small>" +
          esc(example) +
          "</small></span><b>›</b>",
        "example",
      ),
    )
    .join("");
  road.innerHTML =
    '<div class="lessonBody" style="--tint:' +
    path.color +
    '"><div class="lessonNav">' +
    route("tree", "‹ All paths", "return") +
    "<h3>" +
    icon(path.icon, 26) +
    esc(path.title) +
    "</h3>" +
    path.courses.map(row).join("") +
    '</div><div class="lessonPage classic"><div class="titlebar"><span class="mark">JS</span><h2>' +
    course.code +
    '</h2><button class="close" aria-label="Back to paths">×</button></div><div class="paper">' +
    "<h3>" +
    esc(course.title) +
    "</h3><p>" +
    esc(course.idea) +
    '</p><hr><b>Where I used it</b><div class="examples">' +
    examples +
    "</div><hr>" +
    '<div class="progression">' +
    link(path.source, "Georgia Tech guide") +
    (next
      ? route(next.id, "Next · " + esc(next.title) + " ›")
      : route("tree", "Choose another path ›")) +
    "</div></div></div></div>";
  updateStatus(course.code + " · " + course.title, course.icon);
}

function render(searching = false) {
  const [slug, params = ""] = location.hash.slice(1).split("?");
  current = title(slug) ? slug : "tree";
  const item = items.get(current),
    b = fields.get(current) || parent.get(current);
  const list =
    current === "work" || current === "favorites" || current === "skill-index";
  const course = courses.get(current);
  const map = current === "tree" || !!course;
  const detail = !list && !map && current !== "network";
  if (!map) $("#road").replaceChildren();
  $("#road").hidden = !map;
  $("#plot").hidden = map;
  $("#controls").hidden = map;
  $("#pathbar").hidden = !map;
  $("#stage").classList.toggle("lesson", !!course);
  $("#stage").classList.toggle("overview", current === "tree");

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
    a.classList.toggle(
      "sel",
      a.hash ===
        "#" +
          (course?.path.courses[0].id ||
            (current === "club"
              ? "club"
              : b
                ? "work"
                : skills.has(current)
                  ? "skill-index"
                  : current)),
    );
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
  $("#count").textContent =
    projects.length + " projects and roles · " + skills.size + " skills";
  $("#applet").hidden = list;
  listing.hidden = !list;
  inspector.hidden = !detail;
  stage.classList.toggle("detail", detail);
  $("#all").hidden = false;
  $("#applet .titlebar h2").textContent = detail
    ? "Skill tree  /  " + title(current)
    : course
      ? "Skill tree  /  " + course.path.title
      : current === "network"
        ? "All connections"
        : "Skill tree  /  Course paths";
  $("main").scrollTop = 0;
  if (list) {
    inspector.replaceChildren();
    if (current === "skill-index") skillIndex();
    else indexView();
    return;
  }
  listing.replaceChildren();
  if (map) {
    inspector.replaceChildren();
    showCourses(course);
    return;
  }
  if (item) showItem(item, b);
  else if (b) showField(b);
  else if (skills.has(current)) showSkill(skills.get(current));
  else if (current === "about") showAbout();
  else inspector.replaceChildren();
  updateStatus(title(current), pictures[current] ?? folder[current] ?? 20);
  graph.show(current);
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
          ? $("#road").hidden
            ? $("#plot")
            : $("#road a")
          : ($("#field") ?? $("#listing .fielditem"))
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
$("#all").onclick = () => go("#tree");
$("#menu").onclick = () => drawer(!app.classList.contains("drawer"));
$("#veil").onclick = () => drawer(false);
$("#expand").onclick = () => maximize(!app.classList.contains("max"));
$("#refresh").onclick = () => {
  if (!$("#plot").hidden) graph.reset();
  render();
};
$("#back").onclick = () => history.back();
$("#forward").onclick = () => history.forward();
$("#sources").onclick = () => $("#guide").showModal();
$("#guide button").onclick = () => $("#guide").close();
$("#references").innerHTML = paths
  .map((p) => link(p.source, esc(p.title)))
  .join("<br>");
$("#help").onclick = () => $("#tips").showModal();
$("#ok").onclick = $("#dismiss").onclick = () => $("#tips").close();
find.oninput = onSearch;
find.onkeydown = (e) => {
  if (e.key === "Enter") {
    const match = [...skills.values()].find(
      (s) => s.name.toLowerCase() === find.value.trim().toLowerCase(),
    );
    const course = [...courses.values()].find((c) =>
      [c.id, c.code.toLowerCase(), c.title.toLowerCase()].includes(
        find.value.trim().toLowerCase(),
      ),
    );
    if (course && current === "work") {
      go("#" + course.id);
      $("#road a").focus({ preventScroll: true });
      return;
    }
    if (match && current === "work") {
      go("#" + match.id);
      $(".paper").focus({ preventScroll: true });
    } else $("#listing .fielditem")?.click();
  }
};
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || $("#tips").open || $("#guide").open)
    return;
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
graph = makeGraph(network, {
  icon,
  folder,
  pictures,
  status(node) {
    if (node)
      updateStatus(
        node.name +
          " · " +
          (node.kind === "skill"
            ? node.projects.length +
              " " +
              (node.projects.length === 1 ? "project" : "projects")
            : node.kind === "project"
              ? items.get(node.id).skills.join(", ")
              : fields.get(node.id).items.length + " projects and roles"),
        pictures[node.id] ?? folder[node.id] ?? 20,
      );
    else
      updateStatus(title(current), pictures[current] ?? folder[current] ?? 20);
  },
});
render();
