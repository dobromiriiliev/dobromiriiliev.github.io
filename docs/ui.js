import { makeGraph, buildNetwork, skillID } from "./graph.js?v=bough2";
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
// Each visible tree node has a stable key and one or more parents. Measure the
// actual icon centers so the same links fit a landscape or vertical layout.
const road = $("#road");
const wireLayer = '<svg class="wires" aria-hidden="true"></svg>';
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

const projectRoute = (id, c = conceptsFor(id)[0]) => c.id + "?project=" + id;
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
  return '<div class="constellation">' + wireLayer + root + tracks + "</div>";
}

function expansion(c, params) {
  const path = c.path;
  const entries = Object.keys(c.examples).sort(
    (a, b) => Number(!!items.get(b).auto) - Number(!!items.get(a).auto),
  );
  const requested = params.get("project");
  const item = items.get(entries.includes(requested) ? requested : entries[0]);
  const selected = item.skills
    .map((name) => skills.get(skillID(name)))
    .find((s) => s.id === params.get("skill"));
  const jump = (id) =>
    projectRoute(id, Object.hasOwn(c.examples, id) ? c : undefined);
  const group = (heading, cls, contents) =>
    '<section class="tier ' +
    cls +
    '"><h3>' +
    heading +
    '</h3><div class="leaves">' +
    contents +
    "</div></section>";
  const home = bead(
    "root",
    "",
    "tree",
    "arm",
    icon(5),
    "All paths",
    "Collapse this branch",
  );
  const concepts = path.courses
    .map((node) => {
      const active = node.id === c.id;
      return bead(
        node.id,
        "root",
        active ? "tree" : node.id,
        "course" + (active ? " chosen" : ""),
        icon(node.icon),
        esc(node.title) + "<small>" + node.code + "</small>",
        node.idea,
        "",
        'aria-expanded="' + active + '"',
      );
    })
    .join("");
  const examples = entries
    .map((id) => {
      const active = id === item.id;
      const project = items.get(id);
      return bead(
        "p-" + id,
        c.id,
        projectRoute(id, c),
        "example" + (active ? " chosen" : ""),
        icon(pictures[id]),
        esc(project.short),
        c.examples[id],
        "",
        'data-project="' + id + '" aria-current="' + active + '"',
      );
    })
    .join("");
  const techniques = item.skills
    .map((name) => {
      const skill = skills.get(skillID(name)),
        count = skill.projects.length,
        active = skill === selected;
      return bead(
        skill.id,
        "p-" + item.id,
        projectRoute(item.id, c) + (active ? "" : "&skill=" + skill.id),
        "tech" + (active ? " chosen" : "") + (count > 1 ? " sharedTech" : ""),
        "",
        esc(name) + (count > 1 ? " <em>×" + count + "</em>" : ""),
        name + " · " + count + (count === 1 ? " project" : " projects"),
        "",
        'aria-expanded="' + active + '"',
      );
    })
    .join("");
  const other = selected
    ? selected.projects.filter((id) => id !== item.id)
    : [];
  const shared = other
    .map((id) =>
      bead(
        "other-" + id,
        selected.id,
        jump(id) + "&skill=" + selected.id,
        "peer",
        icon(pictures[id]),
        esc(items.get(id).short),
        items.get(id).summary,
      ),
    )
    .join("");
  const links = conceptsFor(item.id).filter((node) => node !== c);
  const bridges = links
    .map((node) =>
      bead(
        "cross-" + node.id,
        "p-" + item.id,
        projectRoute(item.id, node) + (selected ? "&skill=" + selected.id : ""),
        "cross",
        icon(node.icon),
        esc(node.title) + "<small>" + node.code + "</small>",
        node.examples[item.id],
        "--tone:" + node.path.color,
      ),
    )
    .join("");
  const example = esc(c.examples[item.id]);
  const summary = selected
    ? "<strong>" +
      esc(selected.name) +
      "</strong> · " +
      (other.length
        ? other.length +
          " other project" +
          (other.length === 1 ? "" : "s") +
          " share" +
          (other.length === 1 ? "s" : "") +
          " this skill."
        : "Only used here in this portfolio.") +
      " "
    : "";
  const notes =
    '<div class="notes"><div class="noteLine">' +
    favorite(item, true) +
    "<b>" +
    esc(item.short) +
    "</b><span>" +
    summary +
    example +
    '</span><button class="openNotes" aria-expanded="false" aria-controls="projectNotes">Project notes +</button></div>' +
    '<article id="projectNotes" hidden><h3>' +
    esc(item.title) +
    "</h3><small>" +
    esc(item.role) +
    (item.time ? " · " + esc(item.time) : "") +
    "</small><p>" +
    esc(item.summary) +
    " " +
    esc(item.body) +
    "</p>" +
    item.links
      .map(([name, url]) => link(url, esc(name) + " ↗"))
      .join(" &nbsp; ") +
    (network.related.get(item.id).length
      ? "<p>Related work &nbsp; " +
        network.related
          .get(item.id)
          .map((id) => route(jump(id), esc(items.get(id).short)))
          .join(" · ") +
        "</p>"
      : "") +
    "</article></div>";
  // Skills open a fan of projects. Other concepts for the same project are
  // available beside the explanation, including when a skill has one owner.
  const related = links.length
    ? '<div class="bridges"><b>' +
      esc(item.short) +
      " also uses</b>" +
      bridges +
      "</div>"
    : "";
  const story =
    '<div class="idea">' +
    home +
    "<div><b>" +
    esc(c.code) +
    " · " +
    esc(c.title) +
    "</b><span>" +
    esc(c.idea) +
    "</span></div>" +
    related +
    "</div>";
  const peerGroup = other.length
    ? group(esc(selected.name) + " elsewhere", "peers", shared)
    : "";
  const size = Math.max(
    4,
    entries.length * 0.67,
    item.skills.length * 0.54,
    other.length * 0.38,
  );
  const tree =
    '<div class="expanded" style="--tone:' +
    path.color +
    ";--rows:" +
    size +
    '">' +
    wireLayer +
    story +
    '<div class="levels">' +
    group(esc(path.title), "subjects", concepts) +
    group("Projects &amp; roles", "examples", examples) +
    group(
      (selected ? esc(item.short) + " · " : "") + "Skills",
      "techniques",
      techniques,
    ) +
    peerGroup +
    "</div>" +
    notes +
    "</div>";
  return { tree, item, selected };
}

function wireTree() {
  const svg = road.querySelector(".wires");
  if (!svg) return;
  const frame = svg.getBoundingClientRect();
  const center = (el) => {
    const rect = el.querySelector(".coin").getBoundingClientRect();
    return [
      rect.left + rect.width / 2 - frame.left,
      rect.top + rect.height / 2 - frame.top,
    ];
  };
  const nodes = new Map(
    [...road.querySelectorAll("[data-point]")].map((el) => [
      el.dataset.point,
      el,
    ]),
  );
  const overview = !!road.querySelector(".constellation");
  const mobile = stage.clientWidth < 770;
  const paths = [];
  for (const [key, el] of nodes) {
    if (!el.dataset.from || el.classList.contains("cross")) continue;
    const [x, y] = center(el);
    const color = getComputedStyle(el).getPropertyValue("--tone").trim();
    for (const id of el.dataset.from.split(" ")) {
      if (!nodes.has(id)) continue;
      const [a, b] = center(nodes.get(id));
      const dx = x - a,
        dy = y - b;
      const lit = el.classList.contains("chosen");
      const root = id === "root";
      let d = "M" + a + " " + b;
      if (overview && !mobile) {
        d += " L" + x + " " + y;
      } else if (mobile) {
        // Use a shared vertical spine for dense tiers on phones. Keep
        // subsequent links in the gutter between the two columns.
        const mid = frame.width / 2;
        const dense = el.closest(".leaves")?.childElementCount > 4;
        const denseParent =
          nodes.get(id).closest(".leaves")?.childElementCount > 4;
        if (dense || denseParent) {
          const tierTop =
            el.closest(".tier").getBoundingClientRect().top - frame.top;
          if (denseParent) d += " H" + mid + " V" + tierTop;
          else d += " V" + (tierTop - 8) + " H" + mid + " V" + tierTop;
          if (dense) d += " V" + y + " H" + x;
          else d += " V" + (tierTop + 30) + " H" + x + " V" + y;
        } else if (overview && root) d += " H" + x + " V" + y;
        else if (overview && stage.clientWidth <= 460 && id.startsWith("arm"))
          d += " V" + y + " H" + x;
        else if (!overview && root) d += " V" + (y - 36) + " H" + x + " V" + y;
        else if (overview) d += " L" + x + " " + y;
        else
          d +=
            " C" +
            a +
            " " +
            (b + dy * 0.6) +
            " " +
            x +
            " " +
            (y - dy * 0.6) +
            " " +
            x +
            " " +
            y;
      } else if (root) {
        d += " V" + y + " H" + x;
      } else {
        d +=
          " C" +
          (a + dx * 0.55) +
          " " +
          b +
          " " +
          (x - dx * 0.55) +
          " " +
          y +
          " " +
          x +
          " " +
          y;
      }
      const gem =
        overview && !mobile && Math.hypot(dx, dy) > 96
          ? '<rect x="-2.5" y="-2.5" width="5" height="5" transform="translate(' +
            (a + x) / 2 +
            " " +
            (b + y) / 2 +
            ') rotate(45)"/>'
          : "";
      paths.push(
        '<g style="color:' +
          color +
          '" data-end="' +
          key +
          '" data-start="' +
          id +
          '" class="' +
          (lit ? "glow" : "") +
          '"><path d="' +
          d +
          '"/>' +
          gem +
          "</g>",
      );
    }
  }
  svg.innerHTML = paths.join("");
}
const watchTree = new ResizeObserver(wireTree);
function showCourses(course) {
  const prev = new Map(
    [...road.querySelectorAll("[data-point]")].map((el) => [
      el.dataset.point,
      el.getBoundingClientRect(),
    ]),
  );
  const expanded = course
    ? expansion(course, new URLSearchParams(location.hash.split("?")[1]))
    : null;
  const hint = course
    ? course.code + " · " + course.title
    : "Select a concept to expand its projects and skills.";
  const message =
    expanded?.selected?.projects.length === 1
      ? "This skill appears in one project."
      : course
        ? "Follow a skill to see where else I use it."
        : hint;
  $("#pathbar span:not(.spacer)").textContent = message;
  $("#pathbar a").textContent = course ? "Collapse tree" : "Course paths";
  watchTree.disconnect();
  road.innerHTML = course ? expanded.tree : overview();
  const canvas = road.firstElementChild;
  watchTree.observe(canvas);
  road.scrollTop = 0;
  updateStatus(hint, course?.icon ?? 20);
  if (expanded) {
    const { item } = expanded;
    if (location.hash.includes("project=")) {
      seen.delete(item.id);
      seen.add(item.id);
      store(seenKey, seen);
      recent();
    }
    const btn = $(".openNotes");
    btn.onclick = () => {
      const content = $("#projectNotes");
      content.hidden = !content.hidden;
      btn.setAttribute("aria-expanded", !content.hidden);
      btn.textContent = content.hidden ? "Project notes +" : "Project notes −";
      if (!content.hidden) content.scrollIntoView({ block: "nearest" });
    };
  }
  const points = Array.from(canvas.querySelectorAll("[data-point]"));
  const trace = (el) => {
    canvas.classList.toggle("following", !!el);
    const key = el?.dataset.point,
      neighbors = new Set([key]);
    for (const g of canvas.querySelectorAll("g")) {
      const on = !!el && (g.dataset.start === key || g.dataset.end === key);
      if (on) {
        neighbors.add(g.dataset.start);
        neighbors.add(g.dataset.end);
      }
      g.classList.toggle("glowHover", on);
    }
    for (const pt of points)
      pt.classList.toggle("adjacent", neighbors.has(pt.dataset.point));
    updateStatus(el?.dataset.hint || hint, 20);
  };
  for (const el of points) {
    el.onmouseenter = el.onfocus = () => trace(el);
    el.onmouseleave = el.onblur = () => trace(null);
  }
  if (stage.clientWidth < 770 && expanded?.selected) {
    const skillTier = $(".techniques");
    road.scrollTop =
      skillTier.getBoundingClientRect().top -
      road.getBoundingClientRect().top -
      12;
  } else if (
    stage.clientWidth < 770 &&
    expanded &&
    location.hash.includes("project=")
  ) {
    const projectsTier = $(".examples");
    road.scrollTop =
      projectsTier.getBoundingClientRect().top -
      road.getBoundingClientRect().top -
      12;
  }
  wireTree();
  if (!reduce.matches && prev.size) {
    for (const el of points) {
      const past = prev.get(el.dataset.point);
      const now = el.getBoundingClientRect();
      const dx = past ? past.x - now.x : 0,
        dy = past ? past.y - now.y : 0;
      if (past && Math.abs(dx) + Math.abs(dy) < 2) continue;
      if (
        !past ||
        (!el.classList.contains("chosen") && !el.classList.contains("root"))
      ) {
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 190 });
        continue;
      }
      el.animate(
        [
          { translate: dx + "px " + dy + "px", opacity: past ? 1 : 0 },
          { translate: "0 0", opacity: 1 },
        ],
        { duration: 235, easing: "ease-out" },
      );
    }
    canvas
      .querySelector("svg")
      .animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 });
    const redraw = () => {
      if (!canvas.isConnected) return;
      wireTree();
      if (canvas.getAnimations({ subtree: true }).length)
        requestAnimationFrame(redraw);
    };
    requestAnimationFrame(redraw);
    // The observer may have measured nodes during their entrance.
    Promise.allSettled(
      canvas.getAnimations({ subtree: true }).map((a) => a.finished),
    ).then(wireTree);
  }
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
  if (!map) {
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
    go(a.hash);
    if (e.detail === 0) {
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
