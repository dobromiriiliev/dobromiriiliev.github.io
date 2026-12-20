// The fragment is the source of truth, including the empty set of open projects.
// All joins use catalog IDs. A shared item appears once regardless of parent count.
export function treeModel({ courses, items, skills, skillID }, course, query) {
  const split = (key) => (query.get(key) || "").split(",").filter(Boolean);
  const unique = (ids) => [...new Set(ids)];
  const open = unique([course?.id, ...split("open")]).filter((id) =>
    courses.has(id),
  );
  const ordered = [...courses.values()].filter((c) => open.includes(c.id));
  const topics = ordered.flatMap((c) =>
    c.topics.map((t) => ({ ...t, course: c })),
  );
  const activeTopic = topics.find((t) => t.id === query.get("topic"));
  const owned = (ids) =>
    new Set(ids.flatMap((id) => Object.keys(courses.get(id).examples)));
  const available = owned(open);
  const focusID = query.get("project");
  const skill = skills.get(query.get("skill"));
  const first = (id) =>
    Object.keys(courses.get(id).examples).sort(
      (a, b) => Number(!!items.get(b).auto) - Number(!!items.get(a).auto),
    )[0];
  const defaults = open.map(first);
  const expanded = unique(
    query.has("projects")
      ? split("projects")
      : available.has(focusID)
        ? [focusID]
        : defaults,
  ).filter((id) => available.has(id));
  const selected = skill?.projects.some((id) => expanded.includes(id))
    ? skill
    : null;
  const allProjects = unique([
    ...topics.flatMap((t) => t.examples),
    ...(selected?.projects || []),
  ]);
  const projects = allProjects.map((id) => {
    const parents = topics.filter((t) => t.examples.includes(id));
    return {
      item: items.get(id),
      parents,
      expanded: expanded.includes(id),
      linked: !!selected?.projects.includes(id),
    };
  });
  const techniques = unique(
    expanded.flatMap((id) => items.get(id).skills.map(skillID)),
  ).map((id) => ({
    ...skills.get(id),
    parents: expanded.filter((k) => skills.get(id).projects.includes(k)),
  }));
  const focus =
    projects.find((p) => p.item.id === focusID)?.item ||
    items.get(expanded.at(-1)) ||
    items.get(allProjects[0]);
  function url({
    ids = open,
    ex = expanded,
    project = focus?.id,
    topic = null,
    tech = null,
  } = {}) {
    if (!ids.length) return "tree";
    const params = new URLSearchParams();
    if (ids.length > 1) params.set("open", ids.slice(1).join(","));
    const ready = owned(ids);
    const show = unique(ex.filter((id) => ready.has(id)));
    params.set("projects", show.join(","));
    if (ready.has(project)) params.set("project", project);
    if (topic) params.set("topic", topic);
    if (tech) params.set("skill", tech);
    return ids[0] + "?" + params.toString().replaceAll("%2C", ",");
  }
  const toggleCourse = (id) => {
    const rest = open.filter((key) => key !== id);
    if (rest.length < open.length)
      return url({ ids: rest, tech: selected?.id });
    const next =
      Object.keys(courses.get(id).examples).find(
        (k) => available.has(k) && !expanded.includes(k),
      ) || first(id);
    return url({
      ids: [id, ...open],
      ex: [...expanded, next],
      project: next,
      tech: selected?.id,
    });
  };
  const toggleProject = (id) => {
    let ids = open;
    if (!available.has(id)) {
      const origin = [...courses.values()].find((c) =>
        Object.hasOwn(c.examples, id),
      );
      ids = [origin.id, ...open];
    }
    const ex = expanded.includes(id)
      ? expanded.filter((key) => key !== id)
      : [...expanded, id];
    return url({ ids, ex, project: id, tech: selected?.id });
  };
  const chooseTopic = (t) =>
    url({
      topic: activeTopic === t ? null : t.id,
      project: t.examples[0],
      ex: [...expanded, ...t.examples],
    });
  const chooseSkill = (s) =>
    url({ tech: selected?.id === s.id ? null : s.id, project: s.parents[0] });
  return {
    open,
    topics,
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
