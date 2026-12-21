import { mountDemo, hasDemo } from "./studio.js?v=atlas22";
import {
  feature,
  checkFeature,
  registerFeatures,
  explanation,
} from "./walkthrough.js?v=atlas22";
import { Matrix4, Vector3 } from "./assets/three.core.min.js";
import { mountFigure } from "./figures.js?v=atlas22";
import { grow, camera } from "./garden.js?v=atlas22";
import { treeModel } from "./tree.js?v=atlas22";
import { makeGraph, buildNetwork, skillID } from "./graph.js?v=atlas22";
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
  glossary,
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
registerFeatures(items);
const parent = new Map(branches.flatMap((b) => b.items.map((i) => [i.id, b])));
const network = buildNetwork(branches);
const skills = network.skills;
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
const navrow = (url, name, count = "") =>
  link(
    url,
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
      "Portfolio",
      navrow("#home", "Home") +
        navrow("#experience", "Experience") +
        navrow("#projects", "Projects") +
        navrow("#research", "Research") +
        navrow("#tree", "Skill tree") +
        navrow("#writeups", "Writeups") +
        navrow("#notes", "Notes") +
        navrow("#tags", "Skills"),
    ) +
    group(
      "Course paths",
      paths.map((p) => navrow("#" + p.courses[0].id, p.title)).join(""),
    ) +
    group(
      "Browse",
      navrow("#network", "Network") +
        navrow("#work", "Project index", projects.length) +
        navrow("#skill-index", "Skill index", skills.size) +
        navrow("#favorites", "Favorites", stars.size),
    ) +
    group("Recently viewed", '<div id="recent"></div>');
}
function recent() {
  $("#recent").innerHTML =
    Array.from(seen)
      .reverse()
      .slice(0, 3)
      .map((id) => navrow("#" + id, items.get(id).short))
      .join("") || '<div class="disk">Open a project to add it here.</div>';
  $("#recent").closest(".group").hidden = !seen.size;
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
function updateStatus(text) {
  $("#status").textContent = text;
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
    '<div class="titlebar"><h2>' +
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
    .map((c) => route(c.id + "?project=" + i.id, esc(c.code + " · " + c.title)))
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
      "</p>" +
      "<p>" +
      route("project-" + i.id, "Read the full project →") +
      "</p>" +
      (hasDemo(i.id) && conceptLinks
        ? "<p>" +
          route(
            i.atlas ? atlasPath(i.id) : conceptsFor(i.id)[0].id + "?project=" + i.id,
            "Open model on the tree →",
          ) +
          "</p>"
        : "") +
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
        .map(
          (id) =>
            '<span class="peerReason">' +
            route(id, esc(items.get(id).short)) +
            " " +
            esc(i.reasons[id]) +
            "</span>",
        )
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
      (glossary[skill.name] ? "<p>" + esc(glossary[skill.name]) + "</p>" : "") +
      projects
        .map((i) =>
          route(
            i.id,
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
    "</div>" +
    '<table class="allSkills"><thead><tr><th>Skill</th><th>Projects and roles</th></tr></thead><tbody>' +
    rows
      .map(
        (s) =>
          "<tr><td>" +
          route(s.id, esc(s.name), "fielditem") +
          "</td><td>" +
          s.projects
            .map((id) => route(id, esc(items.get(id).short)))
            .join(" · ") +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table>";
  updateStatus(rows.length + " skills");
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
              route(i.id, esc(i.title), "fielditem") +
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
  updateStatus(rows.length + " " + (rows.length === 1 ? "item" : "items"));
}
const road = $("#road");
const wireLayer = '<svg class="wires" aria-hidden="true"></svg>';
const reduce = matchMedia("(prefers-reduced-motion: reduce)");

function bead(key, parentKey, href, cls, text, hint, style = "", extra = "") {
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
    '><span class="coin" aria-hidden="true"></span><span class="beadName">' +
    text +
    "</span></a>"
  );
}

// Each option opens one verifiable course → concept → project path.
// Prefer a short route. Visitors can still open other paths alongside it.
const atlasPath = (id) => "math1554?topic=math1554-2&project=" + id + "&core=1";
function jumpMenu() {
  const menu = document.createElement("select");
  menu.id = "projectJump";
  menu.setAttribute("aria-label", "Trace a project on the skill tree");
  menu.add(new Option("Find a project…", ""));
  const options = [...items.values()].sort((a,b) => a.short.localeCompare(b.short));
  for (const item of options) {
    const topics = allTopics.filter(t => t.examples.includes(item.id));
    const topic = topics.find(t => item.id === "atlasfs" && t.id === "cs1332-2") ||
      topics.sort((a,b) => a.examples.length - b.examples.length)[0];
    if (!topic) continue;
    const url = item.atlas ? "#" + atlasPath(item.id) :
      "#" + topic.course.id + "?topic=" + topic.id + "&project=" + item.id +
      (item.skills.length > 6 ? "&core=1" : "");
    menu.add(new Option(item.title, url));
  }
  menu.onchange = () => {
    const url = menu.value;
    menu.selectedIndex = 0;
    if (url) {
      clickedNode = null;
      go(url);
      road.querySelector(".treeView")?.focus({preventScroll:true});
    }
  };
  return menu;
}

function overview() {
  const root = bead(
    "root",
    "",
    "cs1331",
    "root",
    "Start here",
    "Start with Objects in CS 1331.",
    "",
    'data-x="0" data-y="0"',
  );
  const tracks = paths
    .map((p, k) => {
      const row = k % 3,
        flip = k >= 3;
      const position = (x, y) =>
        'data-x="' + (flip ? x : -x) + '" data-y="' + y + '"';
      const y = (row - 1) * 238;
      const branch = bead(
        "arm" + k,
        "root",
        p.courses[0].id,
        "arm",
        esc(p.title),
        "Explore " + p.title,
        "",
        position(164, (row - 1) * 175),
      );
      // A fork rejoins at the outermost concept on four-course paths.
      const positions =
        p.courses.length === 4
          ? [
              [326, y, [-1]],
              [490, y - 63, [0]],
              [490, y + 63, [0]],
              [654, y, [1, 2]],
            ]
          : [
              [326, y, [-1]],
              [490, y + (row === 2 ? 34 : -32), [0]],
              [654, y, [1]],
            ];
      return (
        '<section class="track" data-lane="' +
        k +
        '" aria-label="' +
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
              esc(c.title) + "<small>" + c.code + "</small>",
              c.code + " · " + c.topics.length + " concepts · " + Object.keys(c.examples).length + " projects · " + c.idea,
              "",
              position(x, h) +
                ' data-fork="' +
                (j === 0
                  ? -85
                  : j === positions.length - 1
                    ? 120
                    : j === 1
                      ? 58
                      : -45) +
                '" aria-expanded="false"',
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
let tree, canvas, lens, points, clickedNode, selectedPoint;

function drawBranches(model) {
  const { topics, activeTopic, projects, techniques, selected } = model;
  const termNodes = topics.map((t) =>
    bead(
      t.id,
      t.course.id,
      model.chooseTopic(t),
      "term" + (model.opened.has(t.id) ? " chosen" : ""),
      esc(t.title),
      t.course.code + " · " + t.idea + " → " + t.examples.map(id => items.get(id).short).join(", "),
      "--tone:" + t.course.path.color,
      'aria-expanded="' +
        model.opened.has(t.id) +
        '" aria-current="' +
        (t === activeTopic) +
        '"',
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
      [
        ...parents.map((t) => t.id),
        ...(linked && !expanded ? [selected.id] : []),
      ].join(" "),
      model.toggleProject(item.id),
      "example" +
        (expanded ? " chosen" : "") +
        (linked ? " connected" : "") +
        (joint > 1 ? " joint" : "") +
        (!parents.length ? " guest" : ""),
      esc(item.short) + (joint > 1 ? "<em> ×" + joint + "</em>" : ""),
      (hint ? hint + " · " : "") + item.summary,
      "--tone:" + tone,
      'data-project="' + item.id + '" aria-expanded="' + expanded + '"',
    );
  });
  const skillNodes = techniques.map((s) => {
    return bead(
      s.id,
      s.parents.map((id) => "p-" + id).join(" "),
      model.chooseSkill(s),
      "tech" +
        (s.id === selected?.id ? " chosen" : "") +
        (s.parents.length > 1 ? " joint" : "") +
        (s.projects.length > 1 ? " sharedTech" : ""),
      esc(s.name) +
        (s.projects.length > 1 ? "<em> ×" + s.projects.length + "</em>" : ""),
      s.name + " · " + s.projects.map((id) => items.get(id).short).join(", "),
      "--tone:#a4dfff",
      'aria-expanded="' + (s.id === selected?.id) + '"',
    );
  });
  return [
    ...termNodes,
    ...projectNodes.filter((_, i) => projects[i].parents.length),
    ...skillNodes,
    ...projectNodes.filter((_, i) => !projects[i].parents.length),
  ].join("");
}
function reading(model) {
  const { focus: i, selected: s, open } = model;
  const t =
    model.activeTopic ??
    (i ? model.projects.find((p) => p.item === i)?.parents[0] : null);
  if (!i) {
    const course = courses.get(open[0]);
    return (
      '<div class="readerLine intro"><span id="treeHint"><b>' +
      esc(course.code + " · " + course.title) +
      "</b> Choose a concept, then open a project to grow its skills and model.</span>" +
      route("note-" + course.id, "Notes", "readMore") +
      "</div>"
    );
  }
  const c =
    t?.course ||
    open
      .map((id) => courses.get(id))
      .find((course) => Object.hasOwn(course.examples, i.id)) ||
    courses.get(open[0]);
  const note = s
    ? i.short +
      " uses " +
      s.name +
      (s.projects.length > 1
        ? ". Follow the other links to see where I use it again."
        : ".")
    : t
      ? c.examples[i.id] || t.idea
      : c.examples[i.id];
  const guide = model.expanded.includes(i.id) && feature(i.id);
  const text =
    guide && !s
      ? "<b>" + esc(i.short) + "</b> " + esc(guide.lead)
      : "<b>" +
        esc(t ? t.title : c.code + " · " + c.title) +
        "</b> " +
        esc(note || c.idea);
  return (
    '<div class="readerLine">' +
    favorite(i, true) +
    '<span id="treeHint">' +
    text +
    "</span>" +
    route("note-" + c.id, "Notes", "readMore") +
    '<button class="openNotes" aria-expanded="false" aria-controls="projectNotes">' +
    esc(i.short) +
    " +</button></div>" +
    '<article id="projectNotes" hidden><h3>' +
    esc(i.title) +
    "</h3><small>" +
    esc(i.role) +
    (i.time ? " · " + esc(i.time) : "") +
    "</small>" +
    (guide
      ? '<div class="walkNotes"><div class="featureIntro"></div><div class="featureBody"></div></div>'
      : "") +
    "<p>" +
    esc(i.summary) +
    " " +
    esc(i.body) +
    "</p>" +
    (t?.worked
      ? "<h4>" + esc(t.title) + "</h4><p>" + esc(t.worked) + "</p>"
      : "") +
    route("project-" + i.id, "Full project notes") +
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
const watchTree = new ResizeObserver(() => lens?.resize());
// The title bar shows a single verifiable path. If a project has several
// parents, prefer the topic the visitor opened. All links remain on the map.
function pathTo(id, model) {
  const byId = new Map(
    [...canvas.querySelectorAll(".bead")].map((el) => [el.dataset.point, el]),
  );
  const steps = [];
  const visited = new Set();
  const preferred = [
    model.activeTopic?.id,
    model.focus && "p-" + model.focus.id,
  ];
  while (id && !visited.has(id)) {
    visited.add(id);
    const point = byId.get(id);
    if (!point || point.matches(".root,.arm")) break;
    const kind = point.matches(".course")
      ? "course"
      : point.matches(".term")
        ? "concept"
        : point.matches(".example")
          ? "project"
          : "skill";
    const name =
      courses.get(id)?.code ||
      point.querySelector(".beadName").firstChild.textContent;
    steps.unshift({ id, kind, name });
    if (kind === "course") break;
    const parents = point.dataset.from.split(" ");
    id = parents.find((parent) => preferred.includes(parent)) || parents[0];
  }
  return steps;
}

function pathBar(focus) {
  const steps = pathTo(focus, tree);
  const levels = ["course", "concept", "project", "skill"];
  const crumb = (kind, name) =>
    '<i aria-hidden="true" class="key-' + kind + '"></i>' + esc(name);
  const parts = steps.map(
    ({ kind, name, id }) =>
      '<button data-center="' +
      esc(id) +
      '" title="Center on ' +
      esc(name) +
      '" aria-label="Center on ' +
      kind +
      " " +
      esc(name) +
      '">' +
      crumb(kind, name) +
      "</button>",
  );
  for (const level of levels.slice(steps.length))
    parts.push(
      "<span>" +
        crumb(level, level[0].toUpperCase() + level.slice(1)) +
        "</span>",
    );
  const bar = $("#routeTrail");
  bar.innerHTML = parts.join('<b aria-hidden="true">→</b>');
  bar.onclick = (e) => {
    const id = e.target.closest("button")?.dataset.center;
    if (id) lens.center(id);
  };
  bar.scrollLeft = 0;
  const end = bar.querySelector("button:last-of-type");
  if (end)
    bar.scrollLeft = Math.max(
      0,
      end.offsetLeft + end.offsetWidth - bar.clientWidth,
    );
}

function trace(el) {
  // Removing a focused node can fire blur during a route change.
  if (
    !tree ||
    !canvas?.isConnected ||
    canvas.parentElement.classList.contains("turning")
  )
    return;
  const key = el?.dataset.point || selectedPoint,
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
        if (
          tree.open.length &&
          courses.has(a) &&
          courses.has(b) &&
          direction === "start"
        )
          continue;
        follow.add(b);
        neighbors.add(b);
        changes = true;
      }
    }
  }
  for (const el of canvas.querySelectorAll(".modelBranch")) {
    if (neighbors.has(el.dataset.from)) neighbors.add(el.dataset.point);
  }
  canvas.classList.toggle("following", !!key);
  for (const edge of edges) {
    const lit =
      neighbors.has(edge.dataset.start) && neighbors.has(edge.dataset.end);
    edge.classList.toggle("glowHover", lit);
    // The traced strand crosses in front so a visitor can follow it all
    // the way through a busy intersection. Restore depth order on exit.
    if (lit) edge.parentNode.append(edge);
  }
  if (!key) {
    const layer = canvas.querySelector(".wires");
    for (const edge of edges.sort((a, b) => a.dataset.order - b.dataset.order))
      layer.append(edge);
  }
  for (const pt of canvas.querySelectorAll(".bead,.modelBranch"))
    pt.classList.toggle("adjacent", neighbors.has(pt.dataset.point));
  const info = $("#treeHint");
  if (info) {
    if (el) info.textContent = el.dataset.hint;
    else info.innerHTML = info.dataset.original;
    info.scrollTop = 0;
  }
  updateStatus(el?.dataset.hint || $("#pathbar .mapHint").textContent);
}
// Models live in the same transformed garden as the course nodes. Reuse
// existing branches to keep their input state and geometry across expansions.
function syncModels(model) {
  model.expanded.forEach(checkFeature);
  const ids = new Set(model.expanded.filter(hasDemo));
  for (const el of canvas.querySelectorAll(".modelBranch")) {
    if (!ids.has(el.dataset.model)) el.remove();
    else ids.delete(el.dataset.model);
  }
  for (const id of ids) {
    const el = document.createElement("div");
    el.className = "modelBranch";
    el.dataset.model = id;
    el.dataset.point = "model-" + id;
    el.dataset.from = "p-" + id;
    mountDemo(el, id, true);
    const link = document.createElement("a");
    link.href = "#project-" + id;
    link.textContent = items.get(id).short + " →";
    link.className = "modelLink";
    link.onpointerdown = (e) => e.stopPropagation();
    link.onkeydown = (e) => e.stopPropagation();
    el.querySelector(".liveTitle").prepend(link);
    canvas.append(el);
    const explain = () => {
      const hint = $("#treeHint");
      if (hint)
        hint.innerHTML =
          "<b>" + esc(items.get(id).short) + "</b> " + esc(el.dataset.hint);
    };
    el.addEventListener("explain", explain);
    el.onmouseenter = el.onfocusin = explain;
    el.onmouseleave = el.onfocusout = () => trace(null);
  }
  for (const el of canvas.querySelectorAll(".modelBranch"))
    el.classList.toggle("current", el.dataset.model === model.focus?.id);
}

function showCourses(course) {
  tree = treeModel(
    { courses, items, skills, skillID },
    course,
    new URLSearchParams(location.hash.split("?")[1]),
  );
  const active = tree.open.length > 0;
  if (!road.firstElementChild) {
    road.innerHTML =
      '<div class="treeView" tabindex="0" role="group" aria-label="Course map. Drag to rotate around the selected node. Shift-drag or use arrows to pan. Shift with the arrows rotates. Plus and minus zoom. Zero fits. Home resets the view."><div class="garden">' +
      wireLayer +
      overview() +
      '<div class="bloom"></div></div></div><div class="reading"></div>';
    canvas = road.querySelector(".garden");
    points = new Map();
    lens = camera(
      canvas,
      {
        minus: $("#mapMinus"),
        plus: $("#mapPlus"),
        fit: $("#mapFit"),
        percent: $("#mapPercent"),
        branch: $("#mapBranch"),
        depth: $("#mapDepth"),
        pan: $("#mapPan"),
        resetView: $("#mapReset"),
        hint: $("#pathbar .mapHint"),
        onLayout: () => trace(null),
      },
      reduce,
    );
    watchTree.observe(canvas.parentElement);
  }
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
      el.classList.toggle("chosen", opened);
      el.setAttribute("aria-expanded", opened);
      el.setAttribute(
        "aria-label",
        courses.get(id).code + " · " + courses.get(id).title,
      );
    }
  }
  const bloom = canvas.querySelector(".bloom");
  // Reuse open nodes, including the currently focused project or skill.
  const template = document.createElement("template");
  if (active) template.innerHTML = drawBranches(tree);
  const visible = new Set();
  for (const next of template.content.querySelectorAll(".bead")) {
    const key = next.dataset.point;
    visible.add(key);
    const existing = points.get(key)?.el;
    if (!existing) {
      bloom.append(next);
      continue;
    }
    for (const attr of next.attributes)
      if (attr.name !== "style") existing.setAttribute(attr.name, attr.value);
    existing.style.setProperty("--tone", next.style.getPropertyValue("--tone"));
    if (existing.innerHTML !== next.innerHTML)
      existing.innerHTML = next.innerHTML;
  }
  for (const el of bloom.querySelectorAll(".bead"))
    if (!visible.has(el.dataset.point)) el.remove();
  bloom.hidden = !active;
  const info = road.querySelector(".reading");
  info.innerHTML = active
    ? reading(tree)
    : '<div class="readerLine intro"><span id="treeHint"><b>Open a course</b> or start with a project.</span>' +
      (items.has("repo-1505314524") ?
        route(atlasPath("repo-1505314524"), "Dobi Atlas →", "readMore") : "") +
      route("cs1332?topic=cs1332-2&project=atlasfs&skill=skill-linux","AtlasFS →","readMore traceServer") +
      "</div>";
  syncModels(tree);
  info.scrollTop = 0;
  if (!active) info.querySelector(".readerLine").append(jumpMenu());
  const project = tree.focus;
  if (project?.skills.length > 6 && tree.expanded.includes(project.id)) {
    const toggle = document.createElement("a");
    toggle.className = "readMore scope";
    const params = new URLSearchParams(location.hash.split("?")[1]);
    const compact = params.get("core") === "1";
    if (compact) params.delete("core");
    else params.set("core", "1");
    toggle.href = location.hash.split("?")[0] + "?" + params;
    toggle.textContent = compact ? "All " + project.skills.length + " skills" : "Key skills";
    info.querySelector(".readerLine").insertBefore(toggle, info.querySelector(".readMore"));
  }
  const original = $("#treeHint");
  original.dataset.original = original.innerHTML;
  if (tree.focus) {
    const btn = $(".openNotes"),
      content = $("#projectNotes");
    if (content.querySelector(".walkNotes"))
      explanation(
        tree.focus.id,
        content.querySelector(".featureIntro"),
        content.querySelector(".featureBody"),
      );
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
      (tree.projects.length === 1 ? " project" : " projects")
    : courses.size + " courses · " + allTopics.length + " concepts";
  $("#pathbar a").textContent = active ? "Collapse all" : "Courses";
  $("#pathbar a").hidden = !active;
  $("#applet .titlebar h2").textContent = "Skill tree";
  const navPaths = new Set(
    tree.open.map((id) => courses.get(id).path.courses[0].id),
  );
  for (const a of $$(".nav"))
    if (courses.has(a.hash.slice(1)))
      a.classList.toggle("sel", navPaths.has(a.hash.slice(1)));
  for (const el of canvas.querySelectorAll(".bead")) {
    el.onmouseenter = el.onfocus = () => trace(el);
    el.onmouseleave = el.onblur = () => trace(null);
    el.removeAttribute("title");
    if (el.matches(".term,.example,.tech")) {
      const type = el.matches(".term")
        ? "Concept"
        : el.matches(".example")
          ? "Project"
          : "Skill";
      el.setAttribute(
        "aria-label",
        type + " · " + el.querySelector(".beadName").textContent,
      );
    }
  }
  const anchor =
    clickedNode &&
    canvas.querySelector('[data-point="' + CSS.escape(clickedNode) + '"]');
  const focus = anchor?.matches(".course,.term,.example,.tech")
    ? clickedNode
    : tree.selected?.id ||
      (tree.expanded.includes(tree.focus?.id) && "p-" + tree.focus.id) ||
      tree.activeTopic?.id ||
      (tree.focus ? "p-" + tree.focus.id : tree.open[0]);
  selectedPoint = active ? focus : null;
  pathBar(selectedPoint);
  points = grow(canvas, points);
  lens.update(
    points,
    active ? focus : null,
    !active,
    anchor?.matches(".course"),
  );
  // Direct links can open many generations at once. Frame the highlighted
  // route on arrival. Regular expansions keep the visitor’s current camera.
  if (
    !clickedNode &&
    tree.selected &&
    tree.activeTopic &&
    !tree.expanded.some(hasDemo)
  )
    lens.framePath(pathTo(focus, tree).map((p) => p.id));
  updateStatus(hint);
}

const personal = $("#personal");
const views = new Map(
  $$(".folioPage").map((section) => [section.dataset.view, section]),
);
let area = "";
for (const button of $$(".folderTabs button"))
  button.onclick = () => {
    area = button.dataset.area;
    for (const other of $$(".folderTabs button"))
      other.setAttribute("aria-pressed", button === other);
    filterProjects();
  };
const skillFilter = $("#findSkill");
skillFilter.oninput = () => {
  const q = skillFilter.value.trim().toLowerCase();
  const rows = $$('[data-view="tags"] details');
  for (const row of rows)
    row.hidden = !row.textContent.toLowerCase().includes(q);
  $("#skillMatches").textContent =
    rows.filter((row) => !row.hidden).length + " of " + rows.length + " skills";
};
skillFilter.oninput();
const filterProjects = () => {
  const q = $("#lookup").value.trim().toLowerCase();
  const matches = new Set(
    projects
      .filter((p) => !area || parent.get(p.id).id === area)
      .filter((p) =>
        [
          p.title,
          p.summary,
          p.body,
          p.heading,
          p.example,
          p.short,
          p.role,
          ...allTopics
            .filter((t) => t.examples.includes(p.id))
            .flatMap((t) => [t.title, t.course.code, t.course.title]),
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
  $("#foundCount").textContent = matches.size
    ? matches.size + " of " + projects.length + " projects and roles"
    : "No matches. Try a different search or choose All.";
};
$("#lookup").oninput = filterProjects;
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
    ids.map((id) => route("project-" + id, esc(items.get(id).short))).join("") +
    "</div></div>" +
    '<div class="demoLegend"><span>' +
    (group.length > ids.length
      ? "3 of " + group.length + " use "
      : group.length + " projects use ") +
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
  const camera = new Matrix4()
    .makeRotationX(-Math.PI * 0.32)
    .multiply(new Matrix4().makeRotationZ(angle));
  const point = (x, y) => {
    const p = new Vector3(x, y, -0.84 * (x * x - y * y)).applyMatrix4(camera);
    return [320 + 177 * p.x, 151 + 111 * p.y, p.z];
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
  faces.sort((a, b) => b[0][2] - a[0][2]);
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
  toolNumber = (index + 4) % 4;
  for (const block of $$(".demoNotes [data-demo]"))
    block.hidden = Number(block.dataset.demo) !== toolNumber;
  $(".benchTitle span").textContent = ((toolNumber + 1) % 4) + 1 + " / 4";
  for (const el of $$(".chooser button"))
    el.setAttribute("aria-pressed", Number(el.dataset.tool) === toolNumber);
  [showMiniMap, showSurface, showStorage, showRows][toolNumber]();
}
$("#nextTool").onclick = () => switchTool(toolNumber + 1);
$("#prevTool").onclick = () => switchTool(toolNumber - 1);
for (const el of $$(".chooser button"))
  el.onclick = () => switchTool(Number(el.dataset.tool));
function showRows() {
  demo.innerHTML =
    '<div class="experiment" data-figure="companion"></div><div class="demoLegend"><span>R₁ ← R₁ + tR₂</span>' +
    benchLink("writeup-companion", "Why it works") +
    "</div>";
  mountFigure(demo);
}
switchTool(3);

// Every index entry links to an existing page, concept or skill.
const lookup = $("#quickSearch"),
  suggestions = $("#matches");
const siteIndex = [
  ...[...views.values()].map((p) => [
    p.dataset.view,
    p.dataset.title,
    p.dataset.section === "home" ? "Home" : p.dataset.section,
    p.querySelector(".story .chapter,.essay")?.textContent || "",
  ]),
  ...allTopics.map((t) => [
    t.course.id + "?topic=" + t.id + "&project=" + t.examples[0],
    t.title,
    t.course.code,
    t.idea + " " + (t.worked || ""),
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
    .filter(([id, title, section, body]) =>
      [id, title, section, body].join(" ").toLowerCase().includes(q),
    )
    .sort((a, b) => {
      const relevance = ([id, title]) =>
        title.toLowerCase() === q
          ? 4
          : title.toLowerCase().startsWith(q)
            ? 3
            : title.toLowerCase().includes(q)
              ? 2
              : id.includes(q)
                ? 1
                : 0;
      return relevance(b) - relevance(a);
    })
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

const positions = new Map();
let readingPosition = 0;
personal.addEventListener(
  "scroll",
  () => {
    if (!personal.hidden) positions.set(readingPosition, personal.scrollTop);
  },
  { passive: true },
);
function showExample(page, demo) {
  const id = demo.dataset.experiment;
  if (feature(id) && page.querySelector(".featureIntro")) {
    explanation(
      id,
      page.querySelector(".featureIntro"),
      page.querySelector(".featureBody"),
    );
    const fallback = page.querySelector(".projectFallback");
    if (fallback) fallback.hidden = true;
  }
  mountDemo(demo, id);
  checkFeature(id);
}
function checkVisibleFeatures() {
  if (document.hidden) return;
  tree?.expanded.forEach(checkFeature);
  const demo = views.get(current)?.querySelector("[data-experiment]");
  if (demo) checkFeature(demo.dataset.experiment);
}
document.addEventListener("visibilitychange", checkVisibleFeatures);
setInterval(checkVisibleFeatures, 120000);
window.addEventListener("featurechange", ({ detail: id }) => {
  const page = views.get("project-" + id);
  if (page && !page.hidden)
    showExample(page, page.querySelector("[data-experiment]"));
  if (tree?.expanded.includes(id)) {
    const opened = !$("#projectNotes")?.hidden;
    for (const el of canvas.querySelectorAll(".modelBranch"))
      if (el.dataset.model === id) el.remove();
    showCourses(courses.get(current));
    if (opened && $("#projectNotes")?.hidden) $(".openNotes").click();
  }
});
function showWebsite(page) {
  $("#where").textContent = page.dataset.title;
  $(".systemBar .brand").textContent =
    page.dataset.view === "home" ? "Portfolio" : "Dobromir Iliev";
  personal.classList.toggle("cover", page.dataset.view === "home");
  $("#quickSearch").value = "";
  $("#matches").hidden = true;

  for (const p of views.values()) p.hidden = p !== page;
  for (const a of $$(".mast a[data-section]")) {
    if (a.dataset.section === page.dataset.section)
      a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  document.title =
    "Dobromir Iliev · " +
    (page.dataset.view === "home"
      ? "Software and research"
      : page.dataset.title);
  if (page.dataset.view === "projects") filterProjects();
  mountFigure(page);
  const demo = page.querySelector("[data-experiment]");
  if (demo) showExample(page, demo);
  readingPosition = history.state?.pos ?? 0;
  personal.scrollTop = positions.get(readingPosition) || 0;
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
  // Old portfolio and profile links now lead to the editor project.
  if (location.hash.split("?")[0] === "#studio")
    history.replaceState(history.state, "", "#project-soundings-math");
  if (location.hash === "#dobi-atlas" && items.has("repo-1505314524"))
    history.replaceState(history.state, "", "#project-repo-1505314524");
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
  $("#routeTrail").hidden = !map;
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
  if (map) $('a.nav[href="#tree"]').classList.add("sel");
  const path = [
    "home",
    ...(item ? [b.id] : []),
    ...(current === "tree" ? [] : [current]),
  ];
  $(".crumbs").innerHTML =
    path
      .map((key, i) => route(key, i ? esc(title(key)) : "Home"))
      .join('<span class="gt">›</span>') +
    (current === "tree" ? '<span class="gt">›</span>Skill tree' : "");
  const swap = $("#switch");
  swap.href = list ? "#tree" : "#work";
  swap.textContent = list ? "Skill tree" : "Project index";
  $("#address").hidden = !list;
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
  updateStatus(title(current));
  graph.show(current, new URLSearchParams(params).get("view"));
}
function go(hash, replace = false, searching = false) {
  if (location.hash !== hash) {
    if (replace) history.replaceState(history.state, "", hash);
    else {
      maxPos = history.state.pos + 1;
      positions.delete(maxPos);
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
    clickedNode = point;
    if (
      a.matches(".nav") &&
      tree?.open.length &&
      !road.hidden &&
      courses.has(a.hash.slice(1))
    )
      go("#" + tree.toggleCourse(a.hash.slice(1)));
    else go(a.hash);
    clickedNode = null;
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
app.hidden = false;
const smallScreen = matchMedia("(max-width:940px)");
function searchHint() {
  find.placeholder = smallScreen.matches
    ? "Search"
    : "Search projects & skills";
}
searchHint();
smallScreen.addEventListener("change", searchHint);
menu();
graph = makeGraph(network, {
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
      );
    else updateStatus(title(current));
  },
});
render();
