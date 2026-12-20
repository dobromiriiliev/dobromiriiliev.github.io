import { picture } from "./sprites.js";
import { createGraph } from "./graph.js";
const $ = (s) => document.querySelector(s);
const {
  branches,
  github,
  linkedin,
  pdf,
  bio,
  degree,
  year,
  paper,
  paperTitle,
} = JSON.parse($("#catalog").textContent);
const projects = branches.flatMap((b) =>
  b.items.map((p) => ({ ...p, branch: b })),
);
const all = [...branches, ...projects];
const lookup = (id) => all.find((p) => p.id === id);
const paths = {
  github:
    "M9 22v-3.5c-4.1 1.2-4.3-2-6-2.5m12 6v-4c0-1.1-.3-1.9-.9-2.4C18 15.1 21 13.4 21 8.7c0-1.3-.5-2.5-1.4-3.5.2-.9.3-2-.2-3.2-1.5 0-3 1-3.9 1.6a13 13 0 0 0-7 0C7.4 2.9 6 2 4.6 2c-.5 1.2-.4 2.3-.2 3.2A5.3 5.3 0 0 0 3 8.7c0 4.7 3 6.4 6.9 6.9-.7.6-.9 1.4-.9 2.4v1",
  arrow: "M5 19 19 5M6 5h13v13",
  next: "m9 5 7 7-7 7",
  left: "m14.5 5-7 7 7 7",
  close: "m5 5 14 14M19 5 5 19",
  zoom: "M20.5 20.5 16 16M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z",
  move: "m3 12 3-3m-3 3 3 3m-3-3h18m-3-3 3 3-3 3M12 3 9 6m3-3 3 3m-3-3v18m-3-3 3 3 3-3",
  tap: "m4 3 6 17 2.5-7 7-2.5zM13 13l7 7",
  minus: "M5 12h14",
  plus: "M5 12h14M12 5v14",
  reset: "M3 10a9 9 0 1 1 1 7M3 4v6h6",
  expand: "M8 4H4v4m12-4h4v4M4 16v4h4m8 0h4v-4",
  collapse: "M4 8h4V4m8 0v4h4M4 16h4v4m8 0v-4h4",
  pause: "M8 5v14M16 5v14",
  play: "M6 4 20 12 6 20Z",
};
export function icon(id, size = 18) {
  const shape = '<path d="' + paths[id] + '"/>';
  return (
    '<svg width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    shape +
    "</svg>"
  );
}
document
  .querySelectorAll("[data-i]")
  .forEach((el) => (el.outerHTML = icon(el.dataset.i)));
$("#crest").innerHTML = picture("atom");
const key = "dobromir.explored.v1";
let seen = new Set();
try {
  seen = new Set(
    JSON.parse(localStorage.getItem(key) || "[]").filter((id) =>
      projects.some((p) => p.id === id),
    ),
  );
} catch {}
const art = (p) => picture(p.id, branches.indexOf(p.branch || p));
function discover(id) {
  seen.add(id);
  try {
    localStorage.setItem(key, JSON.stringify([...seen]));
  } catch {}
}
const meter = () =>
  '<div class="meterText">' +
  (seen.size === projects.length ? "All entries explored!" : "Explored") +
  " <span>" +
  seen.size +
  " / " +
  projects.length +
  '</span></div><div class="meter" aria-label="' +
  seen.size +
  " of " +
  projects.length +
  ' projects explored">' +
  projects
    .map((_, i) => '<i class="' + (i < seen.size ? "lit" : "") + '"></i>')
    .join("") +
  "</div>";
const map = createGraph(branches, icon, seen);
const main = $("#content");
let current = null,
  search = "",
  filter = "",
  oldScreen = "tree",
  scrollPos = 0;
const ext = (title, url) =>
  '<a class="cta" href="' +
  url +
  '" target="_blank" rel="noopener">' +
  title +
  icon("arrow", 15) +
  "</a>";
const result = (p) =>
  '<a class="result" href="#' +
  p.id +
  '" style="--t:' +
  p.branch.color +
  '" data-ref="' +
  p.id +
  '">' +
  art(p) +
  p.title +
  icon("next", 14) +
  "</a>";
const field =
  '<label class="search">' +
  icon("zoom", 17) +
  '<input autocomplete="off" type="search" aria-label="Search the portfolio" placeholder="Search skills" maxlength="85"><kbd>/</kbd></label>';
const matches = (p, query) =>
  query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((w) =>
      [
        p.short,
        p.title,
        p.role,
        p.time,
        p.branch.title,
        ...p.skills,
        p.summary,
        p.body,
      ]
        .join(" ")
        .toLowerCase()
        .includes(w),
    );
function intro() {
  main.innerHTML =
    '<section class="intro panel"><div class="paneltitle"><h1 class="ink">Skill Tree</h1>' +
    picture("flask") +
    '</div><p class="lead">' +
    bio +
    "</p>" +
    meter() +
    field +
    '<div id="introList"><div class="branchlist">' +
    branches
      .map(
        (b, idx) =>
          '<a href="#' +
          b.id +
          '" data-ref="' +
          b.id +
          '" style="--t:' +
          b.color +
          '">' +
          picture(b.id, idx) +
          "<span>" +
          b.title +
          "</span><small>" +
          b.items.filter((p) => seen.has(p.id)).length +
          "/4</small></a>",
      )
      .join("") +
    '</div></div><div id="results"></div></section>';
  const input = $("input");
  input.addEventListener("input", () => {
    let q = input.value.trim();
    $("#introList").hidden = !!q;
    const list = projects.filter((p) => matches(p, q));
    $("#results").innerHTML = q
      ? list.map(result).join("") ||
        '<p class="blank">No matches. Try Python, teaching or Qiskit.</p>'
      : "";
    map.search(q ? list.map((p) => p.id) : null);
    $("#announce").textContent = list.length + " results";
  });
  input.onkeydown = (e) => {
    if (e.key === "Enter") $("#results a")?.click();
  };
}
function detail(p) {
  const b = p.branch || p;
  if (p.branch) discover(p.id);
  const fromIndex = oldScreen === "work";
  const back = fromIndex ? "work" : p.branch ? b.id : "tree";
  const top =
    '<div class="topline"><a class="back" href="#' +
    back +
    '">' +
    icon("left", 14) +
    (fromIndex ? "Work" : p.branch ? b.title : "Skill Tree") +
    '</a><a class="iconbtn" href="#tree" aria-label="Close details">' +
    icon("close") +
    "</a></div>";
  const badge =
    p.id === "dobi"
      ? '<a class="channel" href="' +
        p.links[0][1] +
        '"><img src="assets/dobi-games.png" alt="Dobi Games on YouTube"></a>'
      : "";
  const runs =
    p.id === "qscope"
      ? '<div class="label">Simulated cases passed</div>' +
        ["Seeded validation", "Saved demo"]
          .map(
            (s, i) =>
              '<a class="run" href="' +
              p.links[i + 2][1] +
              '" target="_blank" rel="noopener"><strong>' +
              s +
              " " +
              icon("arrow", 12) +
              "</strong>" +
              (12 - i) +
              '/12 adaptive · 2/12 fixed<i aria-hidden="true">' +
              "<span></span>".repeat(12 - i) +
              (i ? '<span class="miss"></span>' : "") +
              "</i></a>",
          )
          .join("")
      : "";
  const fields = p.branch
    ? badge +
      '<div class="role">' +
      p.role +
      (p.time ? "<br>" + p.time : "") +
      '</div><p class="first">' +
      p.summary +
      "</p>" +
      (p.links.length
        ? '<div class="footlinks">' +
          p.links
            .slice(0, p.id === "qscope" ? 2 : 5)
            .map(([s, u]) => ext(s, u))
            .join("") +
          "</div>"
        : "") +
      '<div class="chips">' +
      p.skills
        .map(
          (s) =>
            '<a class="chip" href="#work?q=' +
            encodeURIComponent(s) +
            '">' +
            s +
            "</a>",
        )
        .join("") +
      "</div><p>" +
      p.body +
      "</p>" +
      runs +
      '<div class="label">Connected work</div>' +
      p.related.map((id) => result(lookup(id))).join("")
    : '<p class="first">' +
      b.intro +
      '</p><div class="label">Explore this branch</div>' +
      projects
        .filter((x) => x.branch === b)
        .map(result)
        .join("") +
      '<div class="label">Skills</div><div class="chips">' +
      Array.from(new Set(b.items.flatMap((i) => i.skills)))
        .map(
          (s) =>
            '<a class="chip" href="#work?q=' +
            encodeURIComponent(s) +
            '">' +
            s +
            "</a>",
        )
        .join("") +
      "</div>";
  main.innerHTML =
    '<article tabindex="-1" class="detail panel" style="--t:' +
    b.color +
    '">' +
    top +
    '<div class="paneltitle">' +
    art(p) +
    "<h1>" +
    p.title +
    "</h1></div>" +
    fields +
    "</article>";
}
function work() {
  main.innerHTML =
    '<section class="full"><div class="wrap panel"><div class="eyebrow">Projects &amp; experience</div><div class="titleline"><h1>Work</h1>' +
    field +
    '</div><div id="filters"></div><div id="rows"></div></div></section>';
  const input = $("input");
  function list() {
    $("#filters").innerHTML = [{ id: "", title: "All" }, ...branches]
      .map(
        (b) =>
          '<button class="pill ' +
          (b.id === filter ? "selected" : "") +
          '" aria-pressed="' +
          (b.id === filter) +
          '" data-filter="' +
          b.id +
          '" style="--t:' +
          (b.color || "#83e8ff") +
          '">' +
          (b.id ? art(b) : "") +
          b.title +
          "</button>",
      )
      .join("");
    const shown = projects.filter(
      (p) => (!filter || p.branch.id === filter) && matches(p, search),
    );
    $("#rows").innerHTML =
      shown
        .map(
          (p) =>
            '<a class="row" href="#' +
            p.id +
            '" style="--t:' +
            p.branch.color +
            '"><div class="badge">' +
            art(p) +
            '</div><div class="name"><h2>' +
            p.title +
            "</h2><small>" +
            p.role +
            "</small></div><p>" +
            p.summary +
            "</p>" +
            icon("arrow") +
            "</a>",
        )
        .join("") ||
      '<p class="blank">No matching work. <button data-clear>Clear filters</button></p>';
    $("#announce").textContent = shown.length + " results";
  }
  function update() {
    let u = new URLSearchParams();
    if (filter) u.set("branch", filter);
    if (search) u.set("q", search);
    history.replaceState(null, "", "#work" + (u.size ? "?" + u : ""));
    list();
  }
  input.value = search;
  input.oninput = () => {
    search = input.value;
    update();
  };
  input.onkeydown = (e) => {
    if (e.key === "Enter") $("#rows a")?.click();
  };
  $(".wrap").onclick = (e) => {
    const f = e.target.closest("[data-filter]");
    if (f) {
      filter = f.dataset.filter;
      update();
      document
        .querySelector('[data-filter="' + filter + '"]')
        .focus({ preventScroll: true });
    }
    if (e.target.closest("[data-clear]")) {
      filter = search = input.value = "";
      update();
    }
    if (e.target.closest(".row")) scrollPos = $(".full").scrollTop;
  };
  list();
  $(".full").scrollTop = scrollPos;
  scrollPos = 0;
}
function about() {
  main.innerHTML =
    '<section class="full"><div class="wrap about panel"><div class="eyebrow">About me</div><div class="portrait">' +
    picture("hero") +
    "</div><h1>Dobromir Iliev</h1><p>" +
    bio +
    '</p><p>I like problems where the experiment matters as much as the algorithm. In <a href="#qscope">Q-Scope</a>, that means deciding which measurement to take next. At <a href="#sandia">Sandia</a>, it meant asking whether the same inputs really produced the same random sequence on different hardware.</p>' +
    '<div class="footlinks">' +
    ext("GitHub", github) +
    ext("LinkedIn", linkedin) +
    ext("Résumé", pdf) +
    "</div>" +
    "<h2>Education</h2><p>Georgia Institute of Technology<br>" +
    degree +
    " · " +
    year +
    "</p>" +
    "<h2>Experience &amp; community</h2>" +
    [
      "spectroscopy",
      "club",
      "radar",
      "physics-ta",
      "ibm",
      "bloomberg",
      "makerspace",
      "emory",
      "sandia",
    ]
      .map((id) => {
        let p = lookup(id);
        return (
          '<a class="row" href="#' +
          id +
          '"><small>' +
          p.time +
          "</small><h2>" +
          ({
            spectroscopy: "GTRI · Quantum spectroscopy",
            radar: "GTRI · Radar simulation",
            emory: "Emory University · Computational pathology",
          }[id] || p.title) +
          "</h2>" +
          icon("arrow", 16) +
          "</a>"
        );
      })
      .join("") +
    '<h2>Publication</h2><p>A. Goyal, D. Iliev and R. Guardado. <a href="' +
    paper +
    '">' +
    paperTitle +
    '.</a> IEEE Underwater Technology, 2025.</p><p><a href="#zebrafish">Explore the prototype ↗</a></p><h2>Beyond research</h2><p>I make <a href="#dobi">Dobi Games</a> videos and build tools for editing them. This site connects those projects with the mathematics, systems and research I work on.</p><p><a href="#tree">Back to the skill tree</a></p><div class="saved">' +
    meter() +
    '<p>Opening a project marks it as explored on this device.</p><button class="chip" id="clear-progress">Reset progress</button></div></div></section>';
}
main.addEventListener("click", (e) => {
  if (e.target.id === "clear-progress") {
    if (e.target.textContent === "Reset progress") {
      e.target.textContent = "Confirm reset";
      return;
    }
    seen.clear();
    try {
      localStorage.removeItem(key);
    } catch {}
    $(".saved").innerHTML = meter() + "<p>Exploration progress reset.</p>";
  }
});
function route() {
  const [id, args] = location.hash.slice(1).split("?"),
    params = new URLSearchParams(args);
  const selected = lookup(id),
    view = selected ? "detail" : ["work", "about"].includes(id) ? id : "tree";
  if (current !== "detail") oldScreen = current;
  if (view === "work") {
    filter = branches.some((b) => b.id === params.get("branch"))
      ? params.get("branch")
      : "";
    search = (params.get("q") || "").slice(0, 85);
  }
  current = view;
  document.body.classList.toggle("inspect", !!selected);
  document.body.classList.toggle("sub", view === "work" || view === "about");
  map.expand(false);
  document.querySelectorAll("nav a").forEach((el) => {
    if (el.id === "nav" + (selected ? "tree" : view))
      el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  if (selected) detail(selected);
  else if (view === "work") work();
  else if (view === "about") about();
  else intro();
  const title = $("h1").textContent;
  document.title =
    title === "Dobromir Iliev"
      ? "About · " + title
      : title + " · Dobromir Iliev";
  $("#announce").textContent = title;
  map.select(selected, view === "tree" || !!selected);
  if (selected) {
    const back = $(".detail .back");
    if (oldScreen === "work")
      back.href =
        "#work" +
        (filter || search
          ? "?" + new URLSearchParams({ branch: filter, q: search })
          : "");
    $(".detail").focus({ preventScroll: true });
  }
}
main.addEventListener("mouseover", (e) => {
  const el = e.target.closest("[data-ref]");
  if (el) map.hover(el.dataset.ref);
});
main.addEventListener("mouseout", (e) => {
  if (e.target.closest("[data-ref]")) map.hover(null);
});
window.addEventListener("hashchange", route);
document.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "Escape") {
    if (e.target.matches("input") && e.target.value) {
      e.target.value = "";
      e.target.dispatchEvent(new Event("input"));
      return;
    }
    if (document.body.classList.contains("expanded")) map.expand(false);
    else if (current !== "tree") location.hash = "tree";
    return;
  }
  if (e.target.matches("input")) return;
  if (e.key === "/") {
    e.preventDefault();
    map.expand(false);
    if (!$("input")) {
      window.addEventListener("hashchange", () => $("input")?.focus(), {
        once: true,
      });
      location.hash = "work";
    } else $("input").focus();
  }
  if (!document.body.classList.contains("sub")) {
    if (["+", "=", "-", "0"].includes(e.key)) {
      e.preventDefault();
      map.control(e.key === "0" ? "reset" : e.key === "-" ? "minus" : "plus");
    }
    if (e.key.startsWith("Arrow") && !e.target.closest("article")) {
      e.preventDefault();
      map.rotate(e.key.slice(5));
    }
  }
});
route();
