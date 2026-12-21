// URLs keep the three levels of expansion independent. Older links specify
// projects directly, so recover the relevant topics when no topic list exists.
export function treeModel({ courses, items, skills, skillID }, course, query) {
  const split = (key) => (query.get(key) || "").split(",").filter(Boolean);
  const unique = (ids) => [...new Set(ids)];
  const open = unique([course?.id, ...split("open")]).filter((id) =>
    courses.has(id),
  );
  const topics = open.flatMap((id) => {
    const course = courses.get(id);
    return course.topics.map((t) => ({ ...t, course }));
  });
  const focusID = query.get("project");
  const activeTopic = topics.find((t) => t.id === query.get("topic"));
  const wanted = query.has("projects") ? split("projects") : [focusID];
  const opened = new Set(
    query.has("topics")
      ? split("topics")
      : activeTopic && !query.has("projects")
        ? [activeTopic.id]
        : topics
            .filter((t) => t.examples.some((id) => wanted.includes(id)))
            .map((t) => t.id),
  );
  if (activeTopic) opened.add(activeTopic.id);
  const visible = topics.filter((t) => opened.has(t.id));
  const available = new Set(visible.flatMap((t) => t.examples));
  const expanded = unique(wanted.filter((id) => available.has(id)));
  const skill = skills.get(query.get("skill"));
  const selected = skill?.projects.some((id) => expanded.includes(id))
    ? skill
    : null;
  const projects = unique([...available, ...(selected?.projects || [])]).map(
    (id) => ({
      item: items.get(id),
      parents: visible.filter((t) => t.examples.includes(id)),
      expanded: expanded.includes(id),
      linked: !!selected?.projects.includes(id),
    }),
  );
  const techniques = unique(
    expanded.flatMap((id) => {
      const list = items.get(id).skills.map(skillID);
      if (query.get("core") !== "1" || list.length <= 6) return list;
      // Preserve the selected skill and shared edges while comparing projects.
      return list.filter((key,i) => i < 4 || key === selected?.id ||
        skills.get(key).projects.filter(p => expanded.includes(p)).length > 1);
    }),
  ).map((id) => ({
    ...skills.get(id),
    parents: expanded.filter((k) => skills.get(id).projects.includes(k)),
  }));
  const focus = items.get(
    available.has(focusID)
      ? focusID
      : expanded.at(-1) || visible.at(-1)?.examples[0],
  );
  function url({
    ids = open,
    show = visible,
    ex = expanded,
    project = focus?.id,
    topic = null,
    tech = selected?.id,
  } = {}) {
    if (!ids.length) return "tree";
    const params = new URLSearchParams();
    if (ids.length > 1) params.set("open", ids.slice(1).join(","));
    const keep = show.filter((t) => ids.includes(t.course.id));
    const ready = new Set(keep.flatMap((t) => t.examples));
    const reveal = ex.filter((id) => ready.has(id));
    if (keep.length) {
      params.set("topics", keep.map((t) => t.id).join(","));
      params.set("projects", reveal.join(","));
    }
    if (ready.has(project)) params.set("project", project);
    if (topic) params.set("topic", topic);
    if (tech && skills.get(tech)?.projects.some((id) => reveal.includes(id)))
      params.set("skill", tech);
    if (query.get("core") === "1" && reveal.length) params.set("core", "1");
    const qs = params.toString().replaceAll("%2C", ",");
    return ids[0] + (qs ? "?" + qs : "");
  }
  const toggleCourse = (id) =>
    url({
      ids: open.includes(id) ? open.filter((k) => k !== id) : [id, ...open],
    });
  const chooseTopic = (t) =>
    opened.has(t.id)
      ? url({ show: visible.filter((other) => other !== t), project: null })
      : url({ show: [...visible, t], topic: t.id, project: t.examples[0] });
  function toggleProject(id) {
    const ex = expanded.includes(id)
      ? expanded.filter((k) => k !== id)
      : [...expanded, id];
    if (available.has(id)) return url({ ex, project: id });
    // A shared skill can reveal a project before its course has been opened.
    const origin =
      topics.find((t) => t.examples.includes(id))?.course ||
      [...courses.values()].find((c) => Object.hasOwn(c.examples, id));
    const show = origin.topics
      .filter((t) => t.examples.includes(id))
      .map((t) => ({ ...t, course: origin }));
    return url({
      ids: unique([origin.id, ...open]),
      show: [...visible, ...show],
      ex,
      project: id,
    });
  }
  const chooseSkill = (s) =>
    url({ tech: selected?.id === s.id ? null : s.id, project: s.parents[0] });
  return {
    open,
    topics,
    opened,
    activeTopic,
    projects,
    techniques,
    expanded,
    selected,
    focus,
    toggleCourse,
    toggleProject,
    chooseTopic,
    chooseSkill,
  };
}
