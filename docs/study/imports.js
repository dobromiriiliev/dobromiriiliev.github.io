import { unzipSync, strFromU8 } from "./vendor/zip.js";
const cap = 64 * 1024 * 1024;
export const clean = (s) =>
  String(s ?? "")
    .replace(/\s+/g, " ")
    .trim();
const basename = (s) =>
  s
    .split("/")
    .at(-1)
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ");
function xml(s) {
  return new DOMParser().parseFromString(s, "application/xml");
}
function first(parent, name) {
  return (
    [...parent.children]
      .find((c) => c.localName === name)
      ?.textContent?.trim() || ""
  );
}
const all = (doc, tag) => Array.from(doc.getElementsByTagNameNS("*", tag));
export function plain(html) {
  // Parse as an inert template. Never insert imported markup into the document.
  const temp = document.createElement("template");
  temp.innerHTML = html;
  for (const n of temp.content.querySelectorAll(
    "script,style,iframe,svg,object,video,template,link",
  ))
    n.remove();
  for (const n of temp.content.querySelectorAll("br,p,div,li,tr,h1,h2,h3,h4"))
    n.after("\n");
  return temp.content.textContent
    .replace(/[\t ]+/g, " ")
    .replace(/\n\s*\n/g, "\n")
    .trim();
}
function archive(bytes, allow) {
  let total = 0,
    count = 0;
  return unzipSync(bytes, {
    filter: (file) => {
      if (++count > 3500)
        throw Error(
          "Archive has too many entries. Split it into smaller files.",
        );
      if (
        file.name.includes("..") ||
        file.name.startsWith("/") ||
        file.name.endsWith("/") ||
        !allow(file.name)
      )
        return false;
      total += file.originalSize;
      if (total > cap || file.originalSize > 32 * 1024 * 1024)
        throw Error("Expanded archive exceeds the size limit.");
      return true;
    },
  });
}
async function extract(name, bytes) {
  const ext = name.toLowerCase().split(".").at(-1);
  if (ext === "pdf") {
    const pdf = await import("./vendor/pdf.min.mjs");
    pdf.GlobalWorkerOptions.workerSrc = new URL(
      "./vendor/pdf.worker.min.mjs",
      import.meta.url,
    ).href;
    const doc = await pdf.getDocument({
      data: bytes.slice(),
      isEvalSupported: false,
      useWorkerFetch: false,
      disableFontFace: true,
    }).promise;
    const pages = [];
    try {
      if (doc.numPages > 500) throw Error("Split PDFs over 500 pages.");
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        pages.push(
          (await page.getTextContent()).items.map((a) => a.str || "").join(" "),
        );
        page.cleanup();
      }
    } finally {
      await doc.destroy();
    }
    return pages.join("\n");
  }
  if (ext === "docx" || ext === "pptx") {
    const files = archive(bytes, (p) =>
      /^(word\/document|ppt\/slides\/slide\d+)\.xml$/.test(p),
    );
    return Object.keys(files)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((path) => {
        const d = xml(strFromU8(files[path]));
        return all(d, "p")
          .map((p) =>
            all(p, "t")
              .map((x) => x.textContent)
              .join(""),
          )
          .join("\n");
      })
      .join("\n");
  }
  const raw = strFromU8(bytes);
  if (/html?$/.test(ext)) return plain(raw);
  if (ext === "xml") {
    const d = xml(raw);
    return all(d, "text")
      .concat(all(d, "description"))
      .map((n) => plain(n.textContent))
      .join("\n");
  }
  if (/^(txt|md|markdown|csv|tsv|vtt|srt|json)$/.test(ext)) return raw;
  return "";
}
const extOK =
  /\.(?:txt|md|markdown|csv|tsv|vtt|srt|json|html?|docx|pptx|pdf)$/i;
function cartridge(files) {
  const file = Object.keys(files).find((k) => /imsmanifest\.xml$/i.test(k));
  if (!file) return [];
  const doc = xml(strFromU8(files[file])),
    refs = new Map();
  for (const r of all(doc, "resource")) {
    const href =
      r.getAttribute("href") || all(r, "file")[0]?.getAttribute("href");
    if (href) refs.set(r.getAttribute("identifier"), href);
  }
  const roots = all(doc, "organization")[0];

  const modules = [];
  const resolve = (id) => {
    const ref = refs.get(id);
    if (!ref) return null;
    let key = ref;
    try {
      key = decodeURIComponent(key);
    } catch {}
    return [key, ref].find((p) => Object.hasOwn(files, p)) || null;
  };
  const meta = Object.keys(files).find((k) =>
    /course_settings\/module_meta\.xml$/i.test(k),
  );
  if (meta) {
    for (const m of all(xml(strFromU8(files[meta])), "module")) {
      const items = all(m, "item")
        .map((item) => ({
          title: first(item, "title"),
          path: resolve(first(item, "identifierref")),
        }))
        .filter((i) => i.path);
      if (items.length)
        modules.push({
          title: first(m, "title") || "Module " + (modules.length + 1),
          items,
        });
    }
    if (modules.length) return modules;
  }
  if (!roots) return [];
  const top = [...roots.children].filter((n) => n.localName === "item");
  const parent =
    top.length === 1 && !first(top[0], "title") && all(top[0], "item").length
      ? top[0]
      : roots;
  for (const m of [...parent.children].filter((n) => n.localName === "item")) {
    const list = [m, ...all(m, "item")]
      .map((n) => ({
        path: resolve(n.getAttribute("identifierref")),
        title: first(n, "title"),
      }))
      .filter((i) => i.path);
    if (list.length)
      modules.push({
        title: first(m, "title") || "Module " + (modules.length + 1),
        items: list,
      });
  }
  return modules;
}
export function splitNotes(text, title) {
  const rows = text.replace(/\r/g, "").split("\n"),
    blocks = [];
  let head = title,
    p = [];
  const flush = () => {
    if (clean(p.join(" ")))
      blocks.push({ title: head, body: p.join("\n").trim() });
    p = [];
  };
  for (const row of rows) {
    const m = row.match(
      /^(?:#{1,4}\s+|(?:week|unit|chapter|module|lecture)\s+\d+[\s.:–-]+)(.{2,100})$/i,
    );
    if (m) {
      flush();
      head = clean(m[1]);
    } else p.push(row);
  }
  flush();
  return blocks;
}
export function convertCanvas(data) {
  const modules = Array.isArray(data) ? data : data.modules;
  if (!Array.isArray(modules)) throw Error("Expected a Canvas module list.");
  return modules
    .map((m, i) => {
      const docs = (m.items || []).map((a) => ({
        title: clean(a.title || a.name || a.type || "Material"),
        text: plain(String(a.body || a.description || a.text || "")),
        url: /^https:\/\/[a-z0-9.-]+\//i.test(a.html_url || "")
          ? String(a.html_url)
          : "",
      }));
      return {
        title: clean(m.name || m.title || "Module " + (i + 1)),
        materials: docs,
      };
    })
    .filter((t) => t.materials.length);
}
export function topicOf(title, materials, index) {
  const texts = [
    ...new Set(materials.map((m) => clean(m.text)).filter(Boolean)),
  ];
  const allText = texts.join(" ");
  if (allText.length > 3000000)
    throw Error("Split this topic into smaller documents.");
  const sentences = allText
    .split(/(?<=[.!?])\s+/)
    .filter((x) => x.length > 26 && x.length < 480);
  const definition =
    sentences.find((s) =>
      /\b(is|means|refers to|describes|defined as|when|because)\b/i.test(s),
    ) || sentences[0];
  const example =
    sentences.find(
      (x) =>
        x !== definition &&
        /\b(example|suppose|consider|instance|imagine)\b/i.test(x),
    ) || sentences.find((x) => x !== definition);
  return {
    id: "lesson-" + index,
    title: clean(title).slice(0, 130) || "Lesson " + index,
    text:
      definition ||
      allText.slice(0, 410) ||
      "Open the original resource to read this lesson. Add a text explanation to enable review.",
    example: example || "",
    materials,
    projects: [],
    readOnly: allText.length < 38,
  };
}
export async function importCourse(name, files, notes, onProgress) {
  const topics = [],
    warnings = [];
  let used = 0;
  const add = (title, material) => {
    if (topics.length >= 240)
      throw Error("Split classes with over 240 topics.");
    topics.push(topicOf(title, material, topics.length + 1));
  };
  const attach = async (path, bytes, label) => {
    let text = "";
    try {
      text = await extract(path, bytes);
    } catch {
      warnings.push(path + " could not be converted to text.");
    }
    used += bytes.length;
    if (used > cap)
      throw Error("Choose less than 64 MB of material at a time.");
    if (!clean(text)) warnings.push(path + " is available as a download only.");
    return {
      title: clean(label || basename(path)),
      name: path.split("/").at(-1),
      text,
      original: new Blob([bytes], { type: "application/octet-stream" }),
    };
  };
  function addNotes(text, title, doc) {
    const split = splitNotes(text, title);
    if (split.length < 2) add(split[0]?.title || title, [doc]);
    else
      for (const part of split) add(part.title, [{ ...doc, text: part.body }]);
  }
  if (clean(notes))
    addNotes(notes, name, { title: "Pasted notes", text: notes });
  for (const file of files) {
    onProgress(file.name);
    if (file.size > cap) throw Error("Files must be smaller than 64 MB.");
    const buf = new Uint8Array(await file.arrayBuffer());
    if (/\.(imscc|zip)$/i.test(file.name)) {
      const skipped = [];
      const unpack = archive(buf, (p) => {
        if (p.startsWith("__MACOSX/")) return false;
        if (extOK.test(p) || /\.xml$/i.test(p)) return true;
        skipped.push(p);
        return false;
      });
      if (skipped.length)
        warnings.push(
          skipped.length +
            " unsupported archive files skipped, including " +
            skipped.slice(0, 3).join(", ") +
            ".",
        );
      const modules = cartridge(unpack),
        seen = new Set();
      for (const m of modules) {
        const docs = [];
        for (const entry of m.items) {
          const k = entry.path;
          if (
            !extOK.test(k) &&
            !/(?:assignment|discussion_settings)\.xml$/i.test(k)
          )
            continue;
          seen.add(k);
          docs.push(await attach(k, unpack[k], entry.title));
        }
        if (docs.length) add(m.title, docs);
      }
      for (const [k, bytes] of Object.entries(unpack)) {
        if (
          seen.has(k) ||
          !extOK.test(k) ||
          /^(?:course_settings|non_cc_assessments|assessment_qti)\//.test(k)
        )
          continue;
        add(basename(k), [await attach(k, bytes)]);
      }
    } else if (/\.json$/i.test(file.name)) {
      for (const m of convertCanvas(JSON.parse(strFromU8(buf))))
        add(m.title, m.materials);
    } else if (extOK.test(file.name)) {
      const doc = await attach(file.name, buf);
      addNotes(doc.text, doc.title, doc);
    } else warnings.push("Unsupported file skipped: " + file.name);
  }
  if (!topics.length)
    throw Error(
      "No lessons found. Add readable material, a Canvas export or pasted notes.",
    );
  return {
    title: clean(name).slice(0, 120),
    topics,
    warnings,
    code: "My class",
    id: "local-" + crypto.randomUUID(),
    local: true,
  };
}
