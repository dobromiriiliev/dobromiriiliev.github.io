// Verified examples travel with the repository's illustration. A snapshot also
// ships with the site, so opening a project never waits on a GitHub request.
const account = "dobromiriiliev",
  art = "docs/visuals/feature-guide.svg";
const catalog = new Map(),
  checked = new Map();
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const fail = () => {
  throw Error("Invalid public example");
};
const check = (yes) => {
  if (!yes) fail();
};
const text = (s, n) =>
  typeof s === "string" &&
  s.length > 0 &&
  s.length <= n &&
  !/[\x00-\x1f\x7f<>]/.test(s);
const amount = (n) => Number.isFinite(n) && Math.abs(n) < 1e14;
function valid(g) {
  check(
    text(g.lead, 440) &&
      text(g.caption, 450) &&
      text(g.alt, 320) &&
      Array.isArray(g.details) &&
      g.details.length > 0 &&
      g.details.length <= 4 &&
      g.details.every(
        (pair) =>
          Array.isArray(pair) &&
          pair.length === 2 &&
          text(pair[0], 56) &&
          text(pair[1], 600),
      ),
  );
  const { kind, title, steps, points, reference } = g.figure;
  check(text(title, 60));
  if (kind === "flow") {
    check(
      Array.isArray(steps) &&
        steps.length === 3 &&
        steps.every(
          ([name, parts]) =>
            text(name, 20) &&
            Array.isArray(parts) &&
            parts.length &&
            parts.length <= 3 &&
            parts.every((s) => text(s, 22)),
        ),
    );
  } else {
    check(
      ["bars", "trace"].includes(kind) &&
        Array.isArray(points) &&
        points.length >= 2 &&
        points.length <= (kind === "bars" ? 7 : 10) &&
        points.every(
          ([label, value]) =>
            text(label, 18) && amount(value) && (kind !== "bars" || value >= 0),
        ) &&
        points.some(([, value]) => Math.abs(value) > 1e-20) &&
        (reference === undefined || amount(reference)),
    );
  }
  return true;
}
async function digest(alg, string) {
  const bytes = await crypto.subtle.digest(alg, encoder.encode(string));
  return Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
async function fetchText(url, max) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(6500),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    cache: "no-cache",
  });
  check(response.ok && Number(response.headers.get("Content-Length")) <= max);
  const stream = response.body.getReader();
  let length = 0;
  const bytes = new Uint8Array(max);
  try {
    for (;;) {
      const { value, done } = await stream.read();
      if (done) break;
      check(length + value.length <= max);
      bytes.set(value, length);
      length += value.length;
    }
    return decoder.decode(bytes.subarray(0, length));
  } finally {
    await stream.cancel();
  }
}

// The same body, path and SVG blob checks as the publisher. These detect edits
// and mismatched cache generations. Never put remote SVG or Markdown in the DOM.
async function refresh(source) {
  const base =
    "https://raw.githubusercontent.com/" +
    account +
    "/" +
    source.name +
    "/HEAD/";
  const svg = await fetchText(base + art, 60000);
  const match = svg.match(
    /<metadata id="portfolio-v1">([A-Za-z0-9+/=]{4,32000})<\/metadata>/,
  );
  if (!match) return;
  const blob = await digest(
    "SHA-1",
    "blob " + encoder.encode(svg).length + "\0" + svg,
  );
  if (source.guide?.svg === blob) return;
  const g = JSON.parse(
    decoder.decode(Uint8Array.from(atob(match[1]), (c) => c.charCodeAt(0))),
  );
  check(
    g.id === source.id &&
      /^(?:(?:docs|\.github)\/)?readme\.(md|markdown)$/i.test(g.readme) &&
      valid(g),
  );
  const [md, raw] = await Promise.all([
    fetchText(base + g.readme, 240000),
    fetchText("https://api.github.com/repositories/" + source.id, 64000),
  ]);
  const repo = JSON.parse(raw);
  check(
    repo.id === source.id &&
      repo.name === source.name &&
      repo.owner.id === 127112391 &&
      repo.owner.login === account &&
      repo.private === false &&
      repo.visibility === "public" &&
      !repo.archived &&
      !repo.disabled &&
      (!repo.fork || repo.id === 1017368757) &&
      !repo.topics?.some((t) => t === "portfolio-hide" || t === "readme-skip"),
  );
  const block = md.match(
    /<!-- dobi-readme:v2 ([a-f0-9]{40}) ([a-f0-9]{64}) -->([\s\S]*?)<!-- \/dobi-readme -->/,
  );
  check(block && md.match(/dobi-readme/gi)?.length === 2);
  const [, head, stamp, inner] = block;
  const stampInput =
    "[" +
    [g.readme, head, inner, art, blob]
      .map((v) => JSON.stringify(v))
      .join(", ") +
    "]";
  check(
    (await digest("SHA-256", stampInput)) === stamp &&
      (await digest("SHA-256", inner)) === g.body,
  );
  for (const line of [g.lead, g.alt, g.caption, ...g.details.flat()]) {
    check(inner.includes(line.replaceAll("*", "\\*").replaceAll("|", "\\|")));
  }
  source.guide = { ...g, svg: blob };
  return true;
}

export function registerFeatures(items) {
  for (const item of items.values()) {
    const src = item.featureSource;
    if (
      src &&
      Number.isSafeInteger(src.id) &&
      /^[\w.-]{1,100}$/.test(src.name)
    ) {
      if (src.guide) valid(src.guide);
      catalog.set(item.id, src);
    }
  }
}
export const feature = (id) => catalog.get(id)?.guide;
export function checkFeature(id) {
  const src = catalog.get(id);
  if (
    !src ||
    location.hostname !== account + ".github.io" ||
    Date.now() - (checked.get(id) || 0) < 60000
  )
    return;
  checked.set(id, Date.now());
  refresh(src)
    .then((changed) => {
      if (changed)
        window.dispatchEvent(new CustomEvent("featurechange", { detail: id }));
    })
    .catch(() => {}); // Offline, customized or between commits. Keep the verified build.
}
function node(tag, value) {
  const el = document.createElement(tag);
  el.textContent = value;
  return el;
}
export function explanation(id, intro, body) {
  const data = feature(id);
  if (!data || !intro || !body) return;
  intro.hidden = body.hidden = false;
  const source = node("a", "View on GitHub ↗");
  source.href =
    "https://github.com/" +
    account +
    "/" +
    catalog.get(id).name +
    "#feature-walkthrough";
  const heading = node("div", "");
  heading.className = "walkTitle";
  heading.append(node("strong", "Feature walkthrough"), source);
  intro.replaceChildren(heading, node("p", data.lead));
  body.replaceChildren(node("p", data.caption));
  const details = document.createElement("dl");
  for (const [label, line] of data.details)
    details.append(node("dt", label), node("dd", line));
  body.append(details);
}

const teal = "#49dfd8",
  blue = "#65aeff",
  gold = "#ffd184",
  dim = "#57769d";
const number = (v) =>
  (Math.abs(v) > 0 && Math.abs(v) < 0.0001
    ? v.toExponential(4)
    : String(+v.toPrecision(6))
  ).replaceAll("-", "−");

// This uses studio's world-space drawing primitives. All marks pass through
// the same camera, depth sorting and label collision handling as hand-built demos.
export function walkthrough(id) {
  const g = feature(id);
  const { kind, title, points, steps, reference } = g.figure;
  const flow = kind === "flow",
    bars = kind === "bars";
  const count = (steps || points).length;
  return {
    title,
    label: flow ? "Stage" : bars ? "Group" : "Step",
    min: 1,
    max: count,
    start: 1,
    draw({ graph, box, dot, link, label, bar }, value) {
      graph.yaw = -0.18;
      graph.pitch = 0.31;
      graph.span = 10.4;
      const active = value - 1;
      if (flow) {
        graph.yaw = -0.06;
        graph.pitch = 0.34;
        graph.flow = true;
        const positions = [
          [-3.26, 0.3, -0.3],
          [0, -0.48, 0.62],
          [3.26, 0.3, -0.3],
        ];
        steps.forEach(([name, lines], i) => {
          const p = positions[i],
            color = i === active ? gold : i < active ? teal : blue;
          if (i) {
            const a = positions[i - 1];
            const between = (t) => p.map((n, j) => a[j] + (n - a[j]) * t);
            link(between(0.2), between(0.79), i <= active ? teal : dim, 7);
            const t = 0.56;
            const q = p.map((n, j) => a[j] + (n - a[j]) * t);
            for (const dz of [-0.15, 0.15])
              link(
                q,
                [q[0] - 0.25, q[1], q[2] + dz - 0.08 * (p[2] - a[2])],
                teal,
                6,
              );
          }
          box(p, [1.24, 1.1, 0.24], color);
          dot([p[0], p[1], p[2] + 0.31], i === active ? 0.17 : 0.105, color);
          label(p, name, color, -46);
          lines.forEach((line, j) =>
            label(p, line, j ? "#b1cfe7" : "#eaf6ff", 38 + 32 * j),
          );
        });
        const [name, lines] = steps[active];
        return [
          name + " · " + lines.join(" · "),
          active === 1
            ? g.details[0][1]
            : active === 2
              ? g.details.at(-1)[1]
              : g.lead,
        ];
      }
      const domain = points.map(([, v]) => v);
      if (reference !== undefined) domain.push(reference);
      const low = Math.min(0, ...domain),
        high = Math.max(0, ...domain);
      const z = (v) => -1.45 + (3 * (v - low)) / (high - low);
      const x = (i) =>
        (i / (count - 1) - 0.5) * (bars ? Math.min(6.5, count * 1.8) : 7.4);
      const at = (i) => [x(i), 0, z(points[i][1])];
      link([-4, 0, z(0)], [4, 0, z(0)], dim, 3);
      if (reference !== undefined)
        link([-4, 0, z(reference)], [4, 0, z(reference)], gold, 4, true);
      points.forEach(([name, v], i) => {
        const p = at(i),
          current = i === active;
        if (bars) {
          bar(
            x(i),
            0,
            z(v) + 1.45,
            current ? gold : teal,
            Math.min(1.08, 4 / count),
          );
          label(p, number(v), current ? gold : teal, -27);
          if (count <= 4 || current)
            label([x(i), 0, -1.45], name, "#eaf6ff", 32);
        } else {
          if (i) link(at(i - 1), p, teal, 6);
          link([x(i), 0, z(0)], p, dim, 2, true);
          dot(
            p,
            current ? 0.17 : 0.097,
            i === count - 1 ? gold : current ? "#ffffff" : teal,
          );
          if (current) label(p, number(v), "#ffffff", -34);
          if (count <= 8 || current || !i || i === count - 1)
            label([x(i), 0, -1.49], name, current ? gold : "#a4c4ea", 29);
        }
      });
      const [name, v] = points[active];
      return [
        (bars ? "" : "Step ") +
          name +
          " · " +
          number(v) +
          (reference === undefined ? "" : " · Target " + number(reference)),
        g.caption,
      ];
    },
  };
}
