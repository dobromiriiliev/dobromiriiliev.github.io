import {
  $,
  el,
  btn,
  sub,
  tag,
  book,
  link,
  row,
  stack,
  group,
  field,
  input,
  progress,
  choice,
  modal,
  close,
  notify,
  download,
} from "./controls.js";
import { showTree } from "./tree.js";
import {
  openData,
  persistent,
  records,
  saveStudy,
  saveCourse,
  forget,
  backup,
  restore,
} from "./store.js";
import {
  COUNT,
  DAY,
  nextCard,
  stats,
  schedule,
  interval,
  keyOf,
  card,
} from "./practice.js";
import { importCourse, convertCanvas, topicOf, clean } from "./imports.js";

let course,
  topic,
  tab = "read",
  courses = [],
  revealed = false,
  busy = false,
  activeCard;
const key = () => keyOf(course, topic);
const state = (t = topic) =>
  records.get(keyOf(course, t)) || { notes: "", cards: {} };
const done = (t) => stats(state(t).cards).stable >= 5;
const wide = () => matchMedia("(min-width:821px)").matches;
const moveToPage = () => {
  if (!wide()) $("journal").scrollIntoView({ block: "start" });
};
function select(c, t = c.topics[0], page = "read", scroll = false) {
  const hash = "#" + c.id + "/" + t.id + "/" + page;
  if (location.hash !== hash) history.pushState(null, "", hash);
  render();
  if (scroll) moveToPage();
}
function render() {
  const [cid, tid, mode] = location.hash.slice(1).split("/");
  course =
    courses.find((c) => c.id === cid) ||
    courses.find((c) => c.id === "cs1332") ||
    courses[0];
  topic = course.topics.find((t) => t.id === tid) || course.topics[0];
  tab = ["read", "practice", "stats"].includes(mode) ? mode : "read";
  revealed = false;
  $("shelf").classList.remove("open");
  $("picker").setAttribute("aria-expanded", "false");
  document.title = course.title + " · Course Atlas";
  list();
  chart();
  journal();
}
function list() {
  const q = $("search").value.toLowerCase().trim(),
    host = $("courses");
  host.replaceChildren();
  for (const local of [true, false]) {
    const rows = courses.filter(
      (c) =>
        !!c.local === local &&
        (!q ||
          [c.title, c.code, ...c.topics.map((t) => t.title)]
            .join(" ")
            .toLowerCase()
            .includes(q)),
    );
    if (!rows.length) continue;
    host.append(
      el("h3", "micro", local ? "My classes" : "Georgia Tech · " + rows.length),
    );
    for (const c of rows) {
      const match =
        q && c.topics.find((t) => t.title.toLowerCase().includes(q));
      const e = btn(
        "",
        () => {
          select(c, match || c.topics[0]);
          $("chart").scrollIntoView({ block: "start" });
          if (!wide()) window.scrollTo(0, 0);
        },
        "course",
      );
      e.append(el("small", "micro", c.code), el("span", "", c.title));
      if (match) e.append(el("small", "", match.title));
      e.setAttribute("aria-current", String(c === course));
      host.append(e);
    }
  }
  if (!host.children.length)
    host.append(el("p", "course", "No matching lessons."));
}
function chart() {
  const top = $("chartTop"),
    idx = course.topics.indexOf(topic),
    n = course.topics.length;
  const h = group(
    "row apart",
    el("div", "micro", course.code + "   /   3D roadmap"),
    el(
      "small",
      "badge",
      course.topics.filter(done).length + " / " + n + " established",
    ),
  );
  top.replaceChildren(h, el("h1", "", course.title));
  if (n > 6) {
    const start = Math.floor(idx / 6) * 6;
    const back = btn("Previous", () =>
      select(course, course.topics[start - 6]),
    );
    back.disabled = start === 0;
    const next = btn("Next", () => select(course, course.topics[start + 6]));
    next.disabled = start + 6 >= n;
    top.append(
      row(
        back,
        sub(start + 1 + "–" + Math.min(n, start + 6) + " of " + n),
        next,
      ),
    );
  } else
    top.append(
      sub(
        course.idea || "Choose a lesson to read its sources and begin review.",
      ),
    );
  showTree(
    course,
    topic,
    done,
    (t) => select(course, t, "read", true),
    outline,
    () => {
      select(course, topic, "read", true);
      const s = $("page").querySelector("details");
      if (s) {
        s.open = true;
        s.scrollIntoView({ block: "nearest" });
      }
    },
  );
}
function outline() {
  const rows = course.topics.map((t, i) => {
    const button = btn(
      "",
      () => {
        close();
        select(course, t, "read", true);
      },
      "itemRow",
    );
    button.append(
      el("span", "", i + 1 + ". " + t.title),
      el(
        "small",
        "",
        done(t) ? "Established" : stats(state(t).cards).seen + " seen",
      ),
    );
    button.setAttribute("aria-current", String(t === topic));
    return button;
  });
  modal("Course outline", sub(course.title), ...rows);
}
function journal() {
  const main = $("page");
  main.replaceChildren();
  $("journal").scrollTop = 0;
  document
    .querySelectorAll("[data-tab]")
    .forEach((e) =>
      e.setAttribute("aria-pressed", String(e.dataset.tab === tab)),
    );
  if (tab === "stats") {
    showStats(main);
    return;
  }
  const i = course.topics.indexOf(topic);
  const prev = btn(
      "←",
      () => select(course, course.topics[i - 1], tab, true),
      "icon",
    ),
    next = btn(
      "→",
      () => select(course, course.topics[i + 1], tab, true),
      "icon",
    );
  prev.disabled = i === 0;
  next.disabled = i === course.topics.length - 1;
  prev.setAttribute("aria-label", "Previous lesson");
  next.setAttribute("aria-label", "Next lesson");
  main.append(
    stack(
      group(
        "row apart",
        tag("Lesson " + (i + 1) + " / " + course.topics.length),
        row(prev, next),
      ),
      el("h2", "", topic.title),
    ),
  );
  if (tab === "practice" && !topic.readOnly) {
    review(main);
    return;
  }
  const s = stats(state().cards);
  main.append(book(topic.text));
  if (topic.example)
    main.append(
      group(
        "stack lined",
        tag(course.local ? "From the material" : "Worked example"),
        book(topic.example),
      ),
    );
  if (!topic.readOnly)
    main.append(
      btn(
        s.due
          ? "Review " + s.due + " due"
          : s.seen
            ? "Continue practice"
            : "Start practice",
        () => select(course, topic, "practice", true),
        "primary",
      ),
    );
  if (topic.materials?.length) {
    main.append(tag("Course materials · " + topic.materials.length));
    for (const m of topic.materials) {
      const d = el("details", "source");
      d.append(el("summary", "", m.title));
      if (m.text) d.append(el("div", "excerpt", m.text));
      if (m.original)
        d.append(
          btn("Download original", () =>
            download(m.name, m.original, "application/octet-stream"),
          ),
        );
      if (m.url) d.append(link("Open in Canvas ↗", m.url, "action"));
      main.append(d);
    }
  }
  if (topic.projects?.length)
    main.append(
      stack(
        tag("In projects"),
        row(
          ...topic.projects.map((p) =>
            link(p.title + " ↗", "../#project-" + p.id),
          ),
        ),
        link(
          "Explore the project tree →",
          "../#" +
            course.id +
            "?topic=" +
            topic.id +
            "&project=" +
            topic.projects[0].id,
        ),
      ),
    );
  if (course.local)
    main.append(
      row(
        btn("Edit lesson", edit),
        btn("Add materials", () => importDialog(true)),
      ),
    );
  const note = input("Write a question or a reminder…", state().notes, true);
  const feedback = el(
    "small",
    "",
    persistent()
      ? "Saved on this device."
      : "Temporary session. Export before leaving.",
  );
  const savedKey = key();
  note.oninput = async () => {
    feedback.textContent = "Saving…";
    const old = records.get(savedKey) || { cards: {} };
    try {
      await saveStudy(savedKey, { ...old, notes: note.value });
      feedback.textContent = persistent()
        ? "Saved on this device."
        : "Temporary session.";
    } catch {
      feedback.textContent = "Could not save. Export or free browser storage.";
    }
  };
  main.append(group("stack folio", field("Private notes", note), feedback));
  if (!course.local)
    main.append(link("Course notes ↗", "../#note-" + course.id));
  main.append(btn("My data", dataMenu, "ghost"));
}
function review(host) {
  const record = state(),
    id = revealed ? activeCard : nextCard(record.cards),
    s = stats(record.cards);
  if (id < 0) {
    host.append(
      el("h3", "", "Caught up"),
      sub("Your next review is in " + interval(s.next - Date.now()) + "."),
      btn("Check again", () => journal()),
      btn("Course progress", () => select(course, topic, "stats", true)),
    );
    return;
  }
  const q = card(course, topic, id);
  host.append(
    group(
      "row apart",
      tag(q.type),
      sub(s.due ? s.due + " due" : s.seen + " / " + COUNT + " seen"),
    ),
    progress(s.seen, COUNT),
    el("p", "question", q.q),
  );
  if (!revealed) {
    host.append(
      btn(
        "Show answer",
        () => {
          activeCard = id;
          revealed = true;
          journal();
          $("answer").focus();
        },
        "primary",
      ),
      sub("Try to recall the answer first. Rate yourself after revealing it."),
    );
    return;
  }
  const answer = group(
    "stack answer",
    tag(q.rubric ? "Check against the source" : "Answer"),
    book(q.a),
    q.evidence && q.evidence !== q.a ? sub(q.evidence) : null,
    q.rubric ? sub(q.rubric) : null,
  );
  answer.id = "answer";
  answer.tabIndex = -1;
  host.append(answer, tag("How well did you recall it?"));
  const ratings = group("ratings");
  ["Again", "Hard", "Good", "Easy"].forEach((grade, n) => {
    const next = schedule(record.cards[id], n);
    const rate = btn("", async () => {
      if (busy) return;
      busy = true;
      const ref = key();
      try {
        await saveStudy(ref, {
          ...record,
          cards: { ...record.cards, [id]: schedule(record.cards[id], n) },
        });
        if (ref === key() && tab === "practice") {
          revealed = false;
          chart();
          journal();
          const prompt = $("page").querySelector(".question");
          if (prompt) {
            prompt.tabIndex = -1;
            prompt.focus({ preventScroll: true });
            prompt.scrollIntoView({ block: "nearest" });
          }
        }
      } catch {
        notify("Review was not saved. Check browser storage.");
      } finally {
        busy = false;
      }
    });
    rate.append(
      el("span", "", grade),
      el("small", "", interval(next.days * DAY)),
    );
    ratings.append(rate);
  });
  host.append(
    ratings,
    sub(
      "Again restarts the card. Two consecutive Good or Easy ratings count toward established recall until the next due date.",
    ),
  );
}
function showStats(host) {
  const topics = course.topics.map((t) => ({ t, s: stats(state(t).cards) }));
  const due = topics.reduce((n, r) => n + r.s.due, 0),
    seen = topics.reduce((n, r) => n + r.s.seen, 0);
  const total = topics.filter((r) => !r.t.readOnly).length;
  host.append(
    tag(course.code),
    el("h2", "", course.title),
    group(
      "row apart",
      el("span", "big", seen + " seen"),
      el("strong", "", due + " due"),
    ),
    progress(course.topics.filter(done).length, total, "Established lessons"),
    sub(
      "A lesson counts as established when five cards have two consecutive Good or Easy ratings and are still current. This measures your self-assessment.",
    ),
  );
  if (due)
    host.append(
      btn(
        "Review due cards",
        () => select(course, topics.find((r) => r.s.due).t, "practice", true),
        "primary",
      ),
    );
  for (const { t, s } of topics) {
    const b = btn(
      "",
      () => select(course, t, t.readOnly ? "read" : "practice", true),
      "itemRow",
    );
    b.append(
      el("span", "", t.title),
      el(
        "small",
        "",
        t.readOnly
          ? "Source only"
          : s.due
            ? s.due + " due"
            : done(t)
              ? "Established"
              : s.stable + " stable",
      ),
    );
    host.append(
      stack(
        b,
        progress(s.seen, COUNT),
        sub(
          t.readOnly
            ? "Add text for questions."
            : s.seen +
                " / " +
                COUNT +
                " seen · " +
                s.attempts +
                " attempts" +
                (s.next < Date.now() || !s.seen
                  ? ""
                  : " · Next in " + interval(s.next - Date.now())),
        ),
      ),
    );
  }
  host.append(btn("My data", dataMenu));
}
function edit() {
  const title = input("Topic", topic.title),
    text = input("Definition", topic.readOnly ? "" : topic.text, true),
    example = input("Example", topic.example, true);
  modal(
    "Edit lesson",
    field("Topic name", title),
    field("Main idea", text),
    field("Worked example", example),
    sub(
      "Editing keeps your original documents. Review history for this lesson will be reset because the questions change.",
    ),
    btn(
      "Save and reset lesson",
      async () => {
        if (!clean(title.value) || !clean(text.value))
          return notify("Add a title and an explanation.");
        const c = structuredClone(course),
          t = c.topics.find((t) => t.id === topic.id);
        Object.assign(t, {
          title: clean(title.value).slice(0, 130),
          text: clean(text.value),
          example: clean(example.value),
          readOnly: false,
        });
        const { commit } = await import("./store.js");
        await commit([
          ["courses", c.id, c],
          ["study", key(), { notes: state().notes, cards: {} }],
        ]);
        courses[courses.indexOf(course)] = c;
        close();
        select(c, t);
      },
      "primary",
    ),
  );
}
async function accept(c, append = false) {
  if (!persistent())
    throw Error(
      "Local storage unavailable. Enable browser storage before importing.",
    );
  const firstNew = course.topics.length;
  if (append) {
    const copy = structuredClone(course);
    if (copy.topics.length + c.topics.length > 240)
      throw Error("Split classes with over 240 topics.");
    for (const t of c.topics) {
      t.id = "lesson-" + (copy.topics.length + 1);
      copy.topics.push(t);
    }
    copy.warnings = c.warnings;
    c = copy;
  }
  await saveCourse(c);
  if (append) courses[courses.indexOf(course)] = c;
  else courses.unshift(c);
  close();
  $("search").value = "";
  select(c, append ? c.topics[firstNew] : c.topics[0]);
  if (c.warnings?.length)
    modal(
      "Import report",
      sub("Review the following items."),
      ...c.warnings.map(sub),
    );
}
function importDialog(append = false) {
  const name = input("e.g. Data Structures", append ? course.title : ""),
    files = el("input"),
    notes = input(
      "# First topic\nPaste your notes here.\n# Next topic\nAdd an example…",
      "",
      true,
    );
  files.type = "file";
  files.multiple = true;
  files.accept =
    ".pdf,.docx,.pptx,.txt,.md,.markdown,.html,.htm,.zip,.imscc,.json,.csv,.tsv,.srt,.vtt";
  const status = el("p", "helper");
  status.setAttribute("role", "status");
  const run = btn(
    append ? "Add to class" : "Build roadmap",
    async () => {
      if (!clean(name.value)) {
        name.focus();
        status.textContent = "Enter a class name.";
        return;
      }
      run.disabled = true;
      try {
        status.textContent = "Reading material…";
        const c = await importCourse(
          name.value,
          files.files,
          notes.value,
          (s) => (status.textContent = "Reading " + s),
        );
        if ($("dialog").open && run.isConnected) await accept(c, append);
      } catch (e) {
        status.className = "error";
        status.textContent = e.message;
        run.disabled = false;
      }
    },
    "primary",
  );
  modal(
    append ? "Add materials" : "Import a class",
    sub(
      "Files and notes stay in this browser. Use a personal device and export a backup before clearing site data.",
    ),
    append ? null : field("Class name", name),
    field("Course files", files),
    sub(
      "Canvas IMSCC or ZIP, module JSON, PDF with text, Word, PowerPoint, HTML, Markdown, captions and text. Up to 64 MB.",
    ),
    field("Or paste notes · start each topic with #", notes),
    status,
    run,
    append ? null : btn("Connect Canvas", canvasDialog),
  );
}
async function canvasDialog() {
  const message = sub(
    "Import Canvas course exports here or connect through the school-authorized server. Your password stays with Canvas.",
  );
  const holder = stack(
    message,
    btn("Import a Canvas export", () => importDialog()),
  );
  modal("Canvas", holder);
  if (location.hostname === "dobromiriiliev.github.io") {
    holder.append(
      sub(
        "This public site supports file import. Live Canvas sign-in requires a Canvas developer key and the companion server.",
      ),
      link(
        "Canvas setup guide ↗",
        "https://github.com/dobromiriiliev/dobromiriiliev.github.io/tree/main/tools/study",
      ),
    );
    return;
  }
  try {
    const state = await (await fetch("./canvas/status")).json();
    if (!state.ready) throw Error();
    if (!state.signedIn) {
      holder.append(
        btn(
          "Sign in through Canvas",
          () => location.assign("./canvas/login"),
          "primary",
        ),
      );
      return;
    }
    const disconnect = btn("Disconnect Canvas", async () => {
      await fetch("./canvas/logout", { method: "POST" });
      close();
    });
    holder.append(disconnect);
    const classes = await (await fetch("./canvas/classes")).json();
    const picker = choice(classes.map((c) => [String(c.id), String(c.name)]));
    if (!classes.length) {
      holder.append(sub("No active classes were returned."));
      return;
    }
    const load = btn(
      "Import modules",
      async () => {
        load.disabled = true;
        try {
          const res = await fetch("./canvas/course/" + picker.value);
          if (!res.ok) throw Error();
          const data = convertCanvas(await res.json());
          if (data.length > 240) {
            message.textContent = "Over 240 modules. Import smaller exports.";
            load.disabled = false;
            return;
          }
          if (!data.length) throw Error();
          const c = {
            id: "local-" + crypto.randomUUID(),
            title: picker.selectedOptions[0].text,
            code: "Canvas",
            local: true,
            topics: data.map((x, i) => topicOf(x.title, x.materials, i + 1)),
          };
          if (load.isConnected && $("dialog").open) await accept(c);
        } catch {
          message.textContent =
            "The course has no accessible modules or the connection expired.";
          load.disabled = false;
        }
      },
      "primary",
    );
    holder.append(field("Active classes", picker), load);
  } catch {
    holder.append(
      sub("Live connection unavailable. Use the Canvas export option above."),
    );
  }
}
function dataMenu() {
  const files = el("input");
  files.type = "file";
  files.accept = ".json";
  const status = el("p", "helper");
  modal(
    "My data",
    sub(
      "This browser holds your class files, notes, ratings and due dates. Backups include original uploads. Store them privately.",
    ),
    btn(
      "Download private backup",
      async () => download("course-atlas-backup.json", await backup()),
      "primary",
    ),
    field("Restore a backup", files),
    sub(
      "Restoring replaces matching classes and lesson histories. Other courses stay in place.",
    ),
    btn("Restore selected backup", async () => {
      try {
        if (!files.files[0]) throw Error("Choose a backup file.");
        await restore(JSON.parse(await files.files[0].text()), courses);
        location.reload();
      } catch (e) {
        status.textContent = e.message;
      }
    }),
    status,
    el("hr"),
    sub("Current class · " + course.title),
    btn("Reset notes and progress", () => remove(false), "danger"),
    course.local
      ? btn("Delete this class", () => remove(true), "danger")
      : null,
    link("Back to the portfolio", "../#notes"),
  );
}
function remove(all) {
  modal(
    all ? "Delete this class?" : "Reset this class?",
    book(course.title),
    sub(
      "This erases your notes and review history for the class" +
        (all
          ? ", including uploaded materials."
          : ". Your materials stay in place."),
    ),
    btn("Cancel", dataMenu),
    btn(
      "Confirm deletion",
      async () => {
        await forget(course, all);
        if (all) courses = courses.filter((c) => c !== course);
        close();
        select(all ? courses[0] : course);
      },
      "danger",
    ),
  );
}
async function init() {
  const [local, data] = await Promise.all([
    openData(),
    fetch("./courses.json").then((r) => r.json()),
  ]);
  courses = local.concat(data);
  $("add").onclick = () => importDialog();
  $("data").onclick = dataMenu;
  $("search").oninput = list;
  $("outline").onclick = outline;
  $("picker").onclick = () => {
    $("picker").setAttribute(
      "aria-expanded",
      $("shelf").classList.toggle("open"),
    );
  };
  document
    .querySelectorAll("[data-tab]")
    .forEach(
      (e) => (e.onclick = () => select(course, topic, e.dataset.tab, true)),
    );
  window.onhashchange = render;
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      $("shelf").classList.remove("open");
      $("picker").setAttribute("aria-expanded", "false");
    }
  });
  render();
  if (!persistent())
    notify("Browser storage unavailable. Reviews are temporary.");
  if (location.search === "?canvas=cancelled") {
    history.replaceState(null, "", location.pathname);
    notify("Canvas sign-in cancelled.");
  }
  if (location.search === "?canvas=connected") {
    history.replaceState(null, "", location.pathname);
    canvasDialog();
  }
}
init().catch((e) => {
  $("page").replaceChildren(
    sub(
      "Could not open the course library. Check your connection and try again.",
    ),
    btn("Retry", () => location.reload()),
  );
  console.error(e);
});
