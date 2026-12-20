import { treeModel } from "./tree.js?v=studio4";
import { makeGraph, buildNetwork, skillID } from "./graph.js?v=studio4";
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
        navrow("#about", "About me", 13) +
        navrow("#notes", "Course notes", 10) +
        navrow("#home", "Personal website", 14),
    ) +
    group(
      "Course paths",
      paths.map((p) => navrow("#" + p.courses[0].id, p.title, p.icon)).join(""),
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
  const foundTopics =
    q && !fav ? allTopics.filter((t) => t.title.toLowerCase().includes(q)) : [];
  let rows = projects.filter(
    (i) =>
      (!fav || stars.has(i.id)) &&
      (!fieldFilter || parent.get(i.id).id === fieldFilter) &&
      (foundTopics.some((t) => t.examples.includes(i.id)) ||
        foundCourses.some((c) => Object.hasOwn(c.examples, i.id)) ||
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
    (foundTopics.length
      ? '<div class="matches"><b>Topics</b> ' +
        foundTopics
          .map((t) =>
            route(
              t.course.id + "?topic=" + t.id + "&project=" + t.examples[0],
              esc(t.title) + " (" + t.course.code + ")",
              "textlink",
            ),
          )
          .join(" · ") +
        "</div>"
      : "") +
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
// Each visible tree node has a stable key and one or more parents. Measure the
// actual icon centers so the same links fit a landscape or vertical layout.
const road = $("#road");
const wireLayer = '<svg class="wires" aria-hidden="true"></svg>';
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

function bead(
  key,
  parentKey,
  href,
  cls,
  image,
  text,
  hint,
  style = "",
  extra = "",
) {
  return (
    '<a data-point="' +
    esc(key) +
    '" data-from="' +
    esc(parentKey) +
    '" class="bead ' +
    cls +
    '" href="#' +
    esc(href) +
    '" style="' +
    style +
    '" title="' +
    esc(hint) +
    '" data-hint="' +
    esc(hint) +
    '" ' +
    extra +
    '><span class="coin">' +
    image +
    '</span><span class="beadName">' +
    text +
    "</span></a>"
  );
}

function overview() {
  const root = bead(
    "root",
    "",
    "cs1331",
    "root",
    '<img src="assets/hero.png" alt="">',
    "Start here",
    "Start with objects in CS 1331.",
  );
  const tracks = paths
    .map((p, k) => {
      const row = k % 3,
        flip = k >= 3;
      const position = (x, y) =>
        "--x:" + (flip ? 100 - x : x) + "%;--y:" + y + "%;";
      const y = 15 + 32 * row;
      const branch = bead(
        "arm" + k,
        "root",
        p.courses[0].id,
        "arm",
        icon(p.icon),
        esc(p.title),
        "Explore " + p.title,
        position(38, 20 + 27 * row),
      );
      // A fork rejoins at the outermost concept on four-course paths.
      const positions =
        p.courses.length === 4
          ? [
              [27.8, y, [-1]],
              [17.1, y - 7.8, [0]],
              [17.1, y + 7.8, [0]],
              [6.6, y, [1, 2]],
            ]
          : [
              [27.8, y, [-1]],
              [17.1, y + (row === 2 ? 6 : -5), [0]],
              [6.6, y, [1]],
            ];
      return (
        '<section class="track" aria-label="' +
        esc(p.title) +
        '" style="--tone:' +
        p.color +
        '">' +
        branch +
        p.courses
          .map((c, j) => {
            const [x, h, from] = positions[j];
            const parents = from
              .map((n) => (n === -1 ? "arm" + k : p.courses[n].id))
              .join(" ");
            return bead(
              c.id,
              parents,
              c.id,
              "course",
              icon(c.icon),
              esc(c.title) + "<small>" + c.code + "</small>",
              c.code + " · " + c.idea,
              position(x, h),
              'aria-expanded="false"',
            );
          })
          .join("") +
        "</section>"
      );
    })
    .join("");
  return '<div class="constellation">' + root + tracks + "</div>";
}

const allTopics = [...courses.values()].flatMap((c) =>
  c.topics.map((t) => ({ ...t, course: c })),
);
let tree, canvas, treeFrame;

function drawBranches(model) {
  const { topics, activeTopic, projects, techniques, selected, focus } = model;
  const tier = (name, cls, nodes) =>
    '<section class="tier ' +
    cls +
    '"><h3>' +
    name +
    '</h3><div class="leaves">' +
    nodes.join("") +
    "</div></section>";
  const termNodes = topics.map((t) =>
    bead(
      t.id,
      t.course.id,
      model.chooseTopic(t),
      "term" + (t === activeTopic ? " chosen" : ""),
      "",
      esc(t.title) +
        (model.open.length > 1 ? "<small>" + t.course.code + "</small>" : ""),
      t.course.code + " · " + t.idea,
      "--tone:" + t.course.path.color,
      'aria-current="' + (t === activeTopic) + '"',
    ),
  );
  const projectNodes = projects.map(({ item, parents, expanded, linked }) => {
    const tone = parents[0]?.course.path.color || "#ffdb6e";
    const joint = new Set(parents.map((t) => t.course.id)).size;
    const hint = parents
      .map((t) => t.course.code)
      .filter((v, i, a) => a.indexOf(v) === i)
      .join(" + ");
    return bead(
      "p-" + item.id,
      parents.map((t) => t.id).join(" "),
      model.toggleProject(item.id),
      "example" +
        (expanded ? " chosen" : "") +
        (linked ? " connected" : "") +
        (joint > 1 ? " joint" : "") +
        (!parents.length ? " guest" : ""),
      icon(pictures[item.id]),
      esc(item.short) + (joint > 1 ? "<em> ×" + joint + "</em>" : ""),
      (hint ? hint + " · " : "") + item.summary,
      "--tone:" + tone,
      'data-project="' + item.id + '" aria-expanded="' + expanded + '"',
    );
  });
  const skillNodes = techniques.map((s) => {
    const peers =
      s.id === selected?.id
        ? projects.filter((p) => !p.expanded && p.linked).map((p) => p.item.id)
        : [];
    return bead(
      s.id,
      [...s.parents, ...peers].map((id) => "p-" + id).join(" "),
      model.chooseSkill(s),
      "tech" +
        (s.id === selected?.id ? " chosen" : "") +
        (s.parents.length > 1 ? " joint" : "") +
        (s.projects.length > 1 ? " sharedTech" : ""),
      "",
      esc(s.name) +
        (s.projects.length > 1 ? "<em> ×" + s.projects.length + "</em>" : ""),
      s.name + " · " + s.projects.map((id) => items.get(id).short).join(", "),
      "--tone:#a4dfff",
      'aria-expanded="' + (s.id === selected?.id) + '"',
    );
  });
  return (
    tier("Concepts", "terms", termNodes) +
    tier("Projects &amp; roles", "examples", projectNodes) +
    tier(
      "Skills",
      "techniques",
      skillNodes.length
        ? skillNodes
        : [
            '<span class="emptyTree">Select a project to reveal its skills.</span>',
          ],
    )
  );
}
function reading(model) {
  const { focus: i, activeTopic: t, selected: s, open } = model;
  const c =
    t?.course ||
    open
      .map((id) => courses.get(id))
      .find((course) => Object.hasOwn(course.examples, i.id)) ||
    courses.get(open[0]);
  const note = s
    ? s.name +
      " · " +
      s.projects.length +
      (s.projects.length === 1 ? " project" : " projects") +
      " in this portfolio."
    : t
      ? t.idea
      : c.examples[i.id];
  const text =
    "<b>" +
    esc(t ? t.title : c.code + " · " + c.title) +
    "</b> " +
    esc(note || c.idea);
  return (
    '<div class="readerLine">' +
    favorite(i, true) +
    '<span id="treeHint">' +
    text +
    "</span>" +
    route("note-" + c.id, icon(10, 16) + " Notes", "readMore") +
    '<button class="openNotes" aria-expanded="false" aria-controls="projectNotes">' +
    esc(i.short) +
    " +</button></div>" +
    '<article id="projectNotes" hidden><h3>' +
    esc(i.title) +
    "</h3><small>" +
    esc(i.role) +
    (i.time ? " · " + esc(i.time) : "") +
    "</small><p>" +
    esc(i.summary) +
    " " +
    esc(i.body) +
    "</p>" +
    route("project-" + i.id, "Project page") +
    " &nbsp; " +
    i.links
      .map(([name, url]) => link(url, esc(name) + " ↗"))
      .join(" &nbsp; ") +
    "<p>Connected courses &nbsp; " +
    conceptsFor(i.id)
      .map((course) =>
        route(
          model.toggleCourse(course.id),
          (model.open.includes(course.id) ? "− " : "+ ") +
            course.code +
            " · " +
            esc(course.title),
        ),
      )
      .join(" &nbsp; ") +
    "</p></article>"
  );
}
function wireTree() {
  const svg = road.querySelector(".wires");
  if (!svg) return;
  const box = svg.getBoundingClientRect();
  const nodes = new Map();
  const active = tree.open.length > 0;
  const mobile = stage.clientWidth < 770;
  const rootBox = road.querySelector(".constellation").getBoundingClientRect();
  for (const el of road.querySelectorAll(".bead")) {
    const r = el.querySelector(".coin").getBoundingClientRect(),
      whole = el.getBoundingClientRect();
    nodes.set(el.dataset.point, {
      el,
      x: r.left + r.width / 2 - box.left,
      y: r.top + r.height / 2 - box.top,
      r: whole.right - box.left,
      left: whole.left - box.left,
      color: getComputedStyle(el).getPropertyValue("--tone").trim(),
    });
  }
  const output = [];
  for (const [key, n] of nodes) {
    const { x, y, el, color } = n;
    if (!el.dataset.from) continue;
    const from = el.dataset.from.split(" ");
    if (active && el.matches(".course")) {
      const prev = el.previousElementSibling;
      if (prev) from.splice(0, from.length, prev.dataset.point);
    }
    for (const id of from) {
      const p = nodes.get(id);
      if (!p) continue;
      const { x: a, y: b } = p;
      let d = "M" + a + " " + b,
        gem = "",
        lit = el.matches(".chosen,.joint") && active;
      if (!active) {
        if (mobile && id === "root") d += " H" + x + " V" + y;
        else if (mobile && stage.clientWidth <= 460 && id.startsWith("arm"))
          d += " V" + y + " H" + x;
        else d += " L" + x + " " + y;
        if (!mobile && Math.hypot(x - a, y - b) > 96)
          gem =
            '<rect x="-2.5" y="-2.5" width="5" height="5" transform="translate(' +
            (a + x) / 2 +
            " " +
            (b + y) / 2 +
            ') rotate(45)"/>';
      } else if (el.matches(".arm")) {
        d += " H" + x + " V" + y;
        lit = false;
      } else if (el.matches(".course")) {
        d += " L" + x + " " + y;
        lit = false;
      } else if (el.matches(".term")) {
        if (mobile) {
          const lane =
            rootBox.right - box.left - 4 - 3 * (tree.open.indexOf(id) % 4);
          const under = rootBox.bottom - box.top + 3;
          d +=
            " V" +
            (b - 14) +
            " H" +
            lane +
            " V" +
            under +
            " H" +
            9 +
            " V" +
            y +
            " H" +
            x;
        } else {
          const edge = rootBox.right - box.left - 11;
          const other = tree.open
            .filter((k) => courses.get(k).path === courses.get(id).path)
            .sort();
          const gap =
            Math.min(32, p.el.closest(".track").clientHeight * 0.42) -
            other.indexOf(id) * 4;
          const out = b - gap;
          d +=
            " V" +
            out +
            " H" +
            edge +
            " C" +
            (edge + 22) +
            " " +
            out +
            " " +
            (x - 35) +
            " " +
            y +
            " " +
            x +
            " " +
            y;
        }
        lit = el.matches(".chosen");
      } else {
        const start = Math.min(p.r + 2, x - 8);
        const mid = (start + x) / 2;
        d +=
          " H" +
          start +
          " C" +
          mid +
          " " +
          b +
          " " +
          mid +
          " " +
          y +
          " " +
          x +
          " " +
          y;
      }
      const chosen =
        el.matches(".joint") ||
        el.matches(".tech.chosen") ||
        p.el.matches(".joint,.term.chosen");
      const shade = chosen
        ? "#ffe475"
        : el.matches(".example,.tech")
          ? p.color
          : color;
      output.push(
        '<g style="color:' +
          shade +
          '" data-start="' +
          id +
          '" data-end="' +
          key +
          '" class="' +
          (lit ? "glow" : "") +
          (p.el.matches(".guest") ? " extra" : "") +
          '"><path d="' +
          d +
          '"/>' +
          gem +
          "</g>",
      );
    }
  }
  svg.innerHTML = output.join("");
}
function refreshWires() {
  if (!canvas?.isConnected) return;
  const viewport = canvas.parentElement;
  canvas.style.setProperty("--fit", viewport.clientHeight + "px");
  wireTree();
}
const watchTree = new ResizeObserver(refreshWires);
function trace(el) {
  if (!canvas?.isConnected) return;
  const key = el?.dataset.point,
    neighbors = new Set([key]);
  const edges = [...canvas.querySelectorAll(".wires g")];
  // Walk upstream and downstream independently so a shared descendant never
  // lights up every project belonging to the same distant ancestor.
  for (const direction of ["start", "end"]) {
    const follow = new Set([key]),
      other = direction === "start" ? "end" : "start";
    let changes = true;
    while (changes) {
      changes = false;
      for (const edge of edges) {
        const a = edge.dataset[direction],
          b = edge.dataset[other];
        if (!follow.has(a) || follow.has(b)) continue;
        if (tree.open.length && courses.has(a) && courses.has(b)) continue;
        follow.add(b);
        neighbors.add(b);
        changes = true;
      }
    }
  }
  canvas.classList.toggle("following", !!el);
  for (const edge of edges)
    edge.classList.toggle(
      "glowHover",
      neighbors.has(edge.dataset.start) && neighbors.has(edge.dataset.end),
    );
  for (const pt of canvas.querySelectorAll(".bead"))
    pt.classList.toggle("adjacent", neighbors.has(pt.dataset.point));
  const info = $("#treeHint");
  if (info) {
    if (el) info.textContent = el.dataset.hint;
    else info.innerHTML = info.dataset.original;
    info.scrollTop = 0;
  }
  updateStatus(el?.dataset.hint || $("#pathbar .mapHint").textContent, 20);
}
function showCourses(course) {
  const old = tree;
  tree = treeModel(
    { courses, items, skills, skillID },
    course,
    new URLSearchParams(location.hash.split("?")[1]),
  );
  const active = tree.open.length > 0;
  const previous = new Map(
    [...road.querySelectorAll(".bead")].map((el) => [
      el.dataset.point,
      el.getBoundingClientRect(),
    ]),
  );
  if (!road.firstElementChild) {
    road.innerHTML =
      '<div class="treeView"><div class="garden">' +
      wireLayer +
      overview() +
      '<div class="bloom"></div></div></div><div class="reading"></div>';
    canvas = road.querySelector(".garden");
    watchTree.observe(canvas.parentElement);
    watchTree.observe(canvas);
    canvas.parentElement.onscroll = () => {
      cancelAnimationFrame(treeFrame);
      treeFrame = requestAnimationFrame(wireTree);
    };
  }
  const viewport = canvas.parentElement;
  canvas.classList.toggle("live", active);
  canvas.classList.remove("following");
  const home = canvas.querySelector(".root");
  home.href = active ? "#tree" : "#cs1331";
  home.querySelector(".beadName").textContent = active
    ? "All courses"
    : "Start here";
  home.title = home.dataset.hint = active
    ? "Collapse every branch"
    : "Start with objects in CS 1331.";
  for (const el of canvas.querySelectorAll(".course,.arm")) {
    const id = el.matches(".arm")
      ? paths[Number(el.dataset.point.slice(3))].courses[0].id
      : el.dataset.point;
    const opened = tree.open.includes(id);
    el.href = "#" + (active ? tree.toggleCourse(id) : id);
    if (el.matches(".course")) {
      const short = {
        math3012: "Counting",
        cs2110: "Hardware",
        cs2740: "Computing",
        math2551: "Surfaces",
        math2552: "Diff. eqs.",
        cs3510: "Algorithms",
        math3740: "Probability",
        ling2100: "Linguistics",
        pubp1142: "Teamwork",
      };
      el.querySelector(".beadName").dataset.compact =
        short[id] || courses.get(id).title;
      el.classList.toggle("chosen", opened);
      el.setAttribute("aria-expanded", opened);
      el.setAttribute(
        "aria-label",
        courses.get(id).code + " · " + courses.get(id).title,
      );
    }
  }
  const bloom = canvas.querySelector(".bloom");
  bloom.innerHTML = active ? drawBranches(tree) : "";
  bloom.hidden = !active;
  const info = road.querySelector(".reading");
  info.innerHTML = active ? reading(tree) : "";
  info.hidden = !active;
  if (active) {
    const hint = $("#treeHint");
    hint.dataset.original = hint.innerHTML;
    const btn = $(".openNotes"),
      content = $("#projectNotes");
    btn.onclick = () => {
      content.hidden = !content.hidden;
      btn.setAttribute("aria-expanded", !content.hidden);
      btn.textContent = tree.focus.short + (content.hidden ? " +" : " −");
    };
    if (location.hash.includes("project=")) {
      seen.delete(tree.focus.id);
      seen.add(tree.focus.id);
      store(seenKey, seen);
      recent();
    }
  }
  const n = tree.open.length;
  const hint = active
    ? n +
      " course" +
      (n === 1 ? "" : "s") +
      " open · " +
      tree.topics.length +
      " concepts · " +
      tree.projects.length +
      " projects"
    : courses.size +
      " courses · " +
      allTopics.length +
      " concepts · Select a course to grow the tree.";
  $("#pathbar .mapHint").textContent = hint;
  $("#pathbar a").textContent = active ? "Collapse all" : "Course paths";
  $("#applet .titlebar h2").textContent = active
    ? "Skill tree  /  " +
      tree.open.map((id) => courses.get(id).code).join(" + ")
    : "Skill tree  /  Course paths";
  const navPaths = new Set(
    tree.open.map((id) => courses.get(id).path.courses[0].id),
  );
  for (const a of $$(".nav"))
    if (courses.has(a.hash.slice(1)))
      a.classList.toggle("sel", navPaths.has(a.hash.slice(1)));
  for (const el of canvas.querySelectorAll(".bead")) {
    el.onmouseenter = el.onfocus = () => trace(el);
    el.onmouseleave = el.onblur = () => trace(null);
    if (!el.matches(".course,.root,.arm")) el.removeAttribute("title");
  }
  if (!active || !old?.open.length) viewport.scrollTop = 0;
  else if (n > old.open.length && stage.clientWidth >= 770) {
    const added = tree.open.find((k) => !old.open.includes(k));
    const pos = canvas
      .querySelector('.term[data-from="' + added + '"]')
      ?.getBoundingClientRect();
    const bounds = viewport.getBoundingClientRect();
    if (pos && (pos.top < bounds.top || pos.bottom > bounds.bottom))
      viewport.scrollTop += pos.top - bounds.top - 50;
  }
  updateStatus(
    active
      ? "Select another course to compare. Gold diamonds mark shared skills."
      : hint,
    20,
  );
  refreshWires();
  if (!reduce.matches && previous.size) {
    for (const el of canvas.querySelectorAll(".bead")) {
      const past = previous.get(el.dataset.point),
        now = el.getBoundingClientRect();
      if (!past) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
        continue;
      }
      const dx = past.x - now.x,
        dy = past.y - now.y;
      if (Math.abs(dx) + Math.abs(dy) > 1)
        el.animate(
          [{ translate: dx + "px " + dy + "px" }, { translate: "0 0" }],
          { duration: 230, easing: "ease-out" },
        );
    }
    const moving = canvas;
    const redraw = () => {
      if (!moving.isConnected) return;
      wireTree();
      if (moving.getAnimations({ subtree: true }).length)
        requestAnimationFrame(redraw);
    };
    requestAnimationFrame(redraw);
  }
}

const personal = $("#personal");
const views = new Map(
  $$(".folioPage").map((section) => [section.dataset.view, section]),
);
const filterProjects = () => {
  const q = $("#lookup").value.trim().toLowerCase();
  const matches = new Set(
    projects
      .filter((p) =>
        [
          p.title,
          p.summary,
          p.body,
          p.role,
          ...p.skills,
          parent.get(p.id).title,
        ]
          .join(" ")
          .toLowerCase()
          .includes(q),
      )
      .map((p) => p.id),
  );
  for (const group of $$(".collection")) {
    for (const row of group.querySelectorAll("li"))
      row.hidden = !matches.has(row.querySelector("a").hash.slice(9));
    group.hidden = !group.querySelector("li:not([hidden])");
  }
  $("#foundCount").textContent =
    matches.size + " of " + projects.length + " projects and roles";
};
$("#lookup").oninput = filterProjects;
const portrait = $(".portrait");
function backupPortrait() {
  portrait.onerror = null;
  portrait.src = "assets/hero.png";
  portrait.style.objectFit = "contain";
  portrait.alt = "Dobromir’s pixel computer";
}
portrait.onerror = backupPortrait;
if (portrait.complete && !portrait.naturalWidth) backupPortrait();
// Small interactive examples from the catalog. The workbench stays local.
const demo = $("#demo");
let toolNumber = 0,
  skillNumber = 0,
  rotation = 32;
const examplesBySkill = [
  "Linux",
  "C++",
  "Retrieval",
  "Simulation",
  "Data visualization",
];
const replicas = [true, true, true];
const benchLink = (url, label) => route(url, esc(label) + " →", "benchLink");
function showMiniMap() {
  const name = examplesBySkill[skillNumber],
    key = skillID(name);
  const group = skills.get(key).projects,
    ids = group.slice(0, 3);
  const first = ids[0],
    origin = conceptsFor(first)[0];
  const trace = origin.id + "?project=" + first + "&skill=" + key;
  demo.innerHTML =
    '<div class="miniMap"><svg viewBox="0 0 300 151" preserveAspectRatio="none" aria-hidden="true"><path d="M150,35 C150,73 53,55 53,97 M150,35 V97 M150,35 C150,73 247,55 247,97"/></svg>' +
    '<button class="pivot" title="Show the next shared skill" aria-label="Change shared skill. Currently ' +
    esc(name) +
    '">' +
    esc(name) +
    " " +
    icon(23) +
    '</button><div class="mapLeaves">' +
    ids
      .map((id) =>
        route("project-" + id, icon(pictures[id]) + esc(items.get(id).short)),
      )
      .join("") +
    "</div></div>" +
    '<div class="demoLegend"><span>' +
    group.length +
    " projects use " +
    esc(name) +
    "</span>" +
    benchLink(trace, "Trace skill") +
    "</div>";
  $(".pivot").onclick = () => {
    skillNumber = (skillNumber + 1) % examplesBySkill.length;
    showMiniMap();
    $(".pivot").focus({ preventScroll: true });
  };
}
function surface() {
  const canvas = $("#saddle");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const angle = (rotation * Math.PI) / 180;
  const point = (x, y) => {
    const cos = Math.cos(angle),
      sin = Math.sin(angle);
    return [
      320 + 155 * (x * cos - y * sin),
      153 + 63 * (x * sin + y * cos) - 82 * (x * x - y * y),
      x * sin + y * cos,
    ];
  };
  ctx.clearRect(0, 0, 640, 300);
  const faces = [];
  for (let i = -10; i < 10; i++)
    for (let j = -10; j < 10; j++) {
      const x = i / 10,
        y = j / 10;
      faces.push([
        point(x, y),
        point(x + 0.1, y),
        point(x + 0.1, y + 0.1),
        point(x, y + 0.1),
      ]);
    }
  faces.sort((a, b) => a[0][2] - b[0][2]);
  ctx.lineWidth = 1.5;
  for (const f of faces) {
    ctx.beginPath();
    f.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.fillStyle = f[0][1] < 153 ? "#163e63" : "#1a315c";
    ctx.fill();
    ctx.strokeStyle = "#4ed9e8";
    ctx.stroke();
  }
  ctx.lineWidth = 4;
  for (const xAxis of [true, false]) {
    ctx.beginPath();
    for (let u = -40; u <= 40; u++) {
      const [x, y] = xAxis ? point(u / 40, 0) : point(0, u / 40);
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = xAxis ? "#ffcd57" : "#ffa4d1";
    ctx.stroke();
  }
}
function showSurface() {
  demo.innerHTML =
    '<div class="surfaceBox"><canvas width="640" height="300" id="saddle" aria-label="A saddle surface. The yellow trace curves up, and the pink trace curves down."></canvas><span>z = x² − y²</span></div><div class="demoLegend"><label>Rotate <input aria-label="Rotate the saddle" type="range" min="0" max="360" value="' +
    rotation +
    '"></label>' +
    benchLink("project-soundings-math", "Soundings Math") +
    "</div>";
  $(".surfaceBox + .demoLegend input").oninput = (e) => {
    rotation = Number(e.target.value);
    surface();
  };
  surface();
}
function showStorage() {
  demo.innerHTML =
    '<div class="fileDemo"><strong>AtlasFS · Replica demo</strong><span>Toggle a server to reroute the read.</span><div class="disks">' +
    replicas
      .map(
        (up, i) =>
          '<button data-replica="' +
          i +
          '" aria-label="Server ' +
          (i + 1) +
          '" aria-pressed="' +
          up +
          '">' +
          icon(27) +
          "<b>0" +
          (i + 1) +
          "</b><span>" +
          (up ? "Online" : "Offline") +
          "</span></button>",
      )
      .join("") +
    '</div></div><div class="demoLegend"><span role="status">' +
    (replicas.some(Boolean)
      ? "Reading from 0" + (replicas.indexOf(true) + 1)
      : "No replica online") +
    "</span>" +
    benchLink("writeup-atlasfs", "Read the design") +
    "</div>";
  for (const el of $$(".disks button"))
    el.onclick = () => {
      const i = Number(el.dataset.replica);
      replicas[i] = !replicas[i];
      showStorage();
      $(".disks button[data-replica='" + i + "']").focus({
        preventScroll: true,
      });
    };
}
function switchTool(index) {
  toolNumber = (index + 3) % 3;
  $(".benchTitle span").textContent = toolNumber + 1 + " / 3";
  for (const el of $$(".chooser button"))
    el.setAttribute("aria-pressed", Number(el.dataset.tool) === toolNumber);
  [showMiniMap, showSurface, showStorage][toolNumber]();
}
$("#nextTool").onclick = () => switchTool(toolNumber + 1);
$("#prevTool").onclick = () => switchTool(toolNumber - 1);
for (const el of $$(".chooser button"))
  el.onclick = () => switchTool(Number(el.dataset.tool));
switchTool(0);

// Every index entry links to an existing page, concept or skill.
const lookup = $("#quickSearch"),
  suggestions = $("#matches");
const siteIndex = [
  ...[...views.values()].map((p) => [
    p.dataset.view,
    p.dataset.title,
    p.dataset.section === "home" ? "Home" : p.dataset.section,
  ]),
  ...allTopics.map((t) => [
    t.course.id + "?topic=" + t.id + "&project=" + t.examples[0],
    t.title,
    t.course.code,
  ]),
  ...[...skills.values()].map((s) => [s.id, s.name, "Skill"]),
  ["tree", "Skill tree", "Map"],
  ["network", "3D network", "Map"],
];
function suggest() {
  const q = lookup.value.trim().toLowerCase();
  suggestions.hidden = !q;
  if (!q) return;
  const matches = siteIndex
    .filter(([id, title, section]) =>
      [id, title, section].join(" ").toLowerCase().includes(q),
    )
    .sort(
      (a, b) =>
        Number(b[1].toLowerCase().startsWith(q)) -
        Number(a[1].toLowerCase().startsWith(q)),
    )
    .slice(0, 7);
  suggestions.innerHTML =
    matches
      .map(([id, label, area]) =>
        route(id, esc(label) + "<small>" + esc(area) + "</small>"),
      )
      .join("") || "<p>No results</p>";
}
lookup.oninput = lookup.onfocus = suggest;
document.addEventListener("keydown", (e) => {
  if (personal.hidden || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === "/" && !e.target.closest("input")) {
    e.preventDefault();
    lookup.focus();
    lookup.select();
  }
  if (e.key === "Escape") {
    suggestions.hidden = true;
    lookup.blur();
  }
  if (e.target === lookup && e.key === "Enter" && !suggestions.hidden)
    suggestions.querySelector("a")?.click();
  if (
    e.target.closest(".quick") &&
    ["ArrowDown", "ArrowUp"].includes(e.key) &&
    !suggestions.hidden
  ) {
    e.preventDefault();
    const results = [lookup, ...suggestions.querySelectorAll("a")];
    results[
      (results.indexOf(e.target) +
        (e.key === "ArrowDown" ? 1 : -1) +
        results.length) %
        results.length
    ].focus();
  }
});
document.addEventListener("click", (e) => {
  if (!e.target.closest(".quick") || e.target.closest("a"))
    suggestions.hidden = true;
});

function showWebsite(page) {
  $("#where").textContent =
    page.dataset.view === "home" ? "Home" : page.dataset.title;
  $("#quickSearch").value = "";
  $("#matches").hidden = true;

  for (const p of views.values()) p.hidden = p !== page;
  for (const a of $$(".mast a[data-section]")) {
    if (a.dataset.section === page.dataset.section)
      a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  document.title = "Dobromir Iliev · " + page.dataset.title;
  if (page.dataset.view === "projects") filterProjects();
  personal.scrollTop = 0;
}
personal.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
  e.preventDefault();
  go(a.hash);
  if (!e.detail)
    (app.hidden
      ? $(".folioPage:not([hidden]) h2")
      : $("#road .course.chosen") || $("#road a") || $("#plot")
    )?.focus({ preventScroll: true });
});

function render(searching = false) {
  const [slug, params = ""] = location.hash.slice(1).split("?");
  const website = views.get(slug || "home");
  app.hidden = !!website;
  personal.hidden = !website;
  if (website) {
    current = website.dataset.view;
    watchTree.disconnect();
    road.replaceChildren();
    tree = null;
    for (const d of $$("dialog[open]")) d.close();
    showWebsite(website);
    return;
  }
  current = title(slug) ? slug : "tree";
  const item = items.get(current),
    b = fields.get(current) || parent.get(current);
  const list =
    current === "work" || current === "favorites" || current === "skill-index";
  const course = courses.get(current);
  const map = current === "tree" || !!course;
  const detail = !list && !map && current !== "network";
  if (!map) {
    tree = null;
    watchTree.disconnect();
    road.replaceChildren();
  }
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
    const point = a.dataset.point;
    if (
      a.matches(".nav") &&
      tree?.open.length &&
      !road.hidden &&
      courses.has(a.hash.slice(1))
    )
      go("#" + tree.toggleCourse(a.hash.slice(1)));
    else go(a.hash);
    if (point && e.detail === 0 && !road.hidden) {
      const restored = road.querySelector(
        '[data-point="' + CSS.escape(point) + '"]',
      );
      if (restored) {
        restored.focus({ preventScroll: true });
        return;
      }
    }
    if (!app.hidden && e.detail === 0) {
      const target = inspector.hidden
        ? listing.hidden
          ? $("#road").hidden
            ? $("#plot")
            : ($(".tech.chosen") ??
              $(".example.chosen") ??
              $(".course.chosen") ??
              $("#road a"))
          : ($("#field") ?? $("#listing .fielditem"))
        : $(".paper");
      target?.focus({ preventScroll: true });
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
      t.outerHTML = favorite(
        items.get(id),
        current === "work" || !!courses.get(current),
      );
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
$("#references").innerHTML = [
  ...new Set([...courses.values()].map((c) => c.code.split(" ")[0])),
]
  .sort()
  .map((code) =>
    link(
      code === "VIP"
        ? "https://vip.gatech.edu/"
        : "https://catalog.gatech.edu/courses-undergrad/" +
            code.toLowerCase() +
            "/",
      code === "VIP" ? "VIP · Vertically Integrated Projects" : code,
    ),
  )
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
      (
        $(".tech.chosen") ??
        $(".example.chosen") ??
        $(".course.chosen") ??
        $("#road a")
      ).focus({ preventScroll: true });
      return;
    }
    const topic = allTopics.find(
      (t) => t.title.toLowerCase() === find.value.trim().toLowerCase(),
    );
    if (topic && current === "work" && !match) {
      go(
        "#" +
          topic.course.id +
          "?topic=" +
          topic.id +
          "&project=" +
          topic.examples[0],
      );
      $(".term.chosen")?.focus();
      return;
    }
    if (match && current === "work") {
      go("#" + match.id);
      $(".paper").focus({ preventScroll: true });
    } else $("#listing .fielditem")?.click();
  }
};
document.addEventListener("keydown", (e) => {
  if (
    app.hidden ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    $("#tips").open ||
    $("#guide").open
  )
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
