// Each record is confined to this origin. IndexedDB also holds the original files.
let db;
const memory = { courses: new Map(), study: new Map() };
export const records = memory.study;
export async function openData() {
  try {
    db = await new Promise((resolve, reject) => {
      const r = indexedDB.open("course-atlas-v1", 1);
      r.onupgradeneeded = () => {
        for (const store of Object.keys(memory))
          r.result.createObjectStore(store);
      };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    for (const k of Object.keys(memory)) {
      await new Promise((resolve, reject) => {
        const r = db.transaction(k).objectStore(k).openCursor();
        r.onerror = () => reject(r.error);
        r.onsuccess = () => {
          const c = r.result;
          if (!c) return resolve();
          memory[k].set(c.key, c.value);
          c.continue();
        };
      });
    }
    return [...memory.courses.values()];
  } catch {
    db = null;
    return [];
  }
}
export const persistent = () => !!db;
export function commit(entries) {
  return new Promise((resolve, reject) => {
    const apply = () => {
      for (const [store, key, value] of entries) {
        if (value == null) memory[store].delete(key);
        else memory[store].set(key, value);
      }
      resolve();
    };
    if (!db) {
      apply();
      return;
    }
    const tx = db.transaction(Object.keys(memory), "readwrite");
    tx.oncomplete = apply;
    tx.onabort = () => reject(tx.error);
    for (const [store, key, value] of entries) {
      if (value == null) tx.objectStore(store).delete(key);
      else tx.objectStore(store).put(value, key);
    }
  });
}
export const saveCourse = (c) => commit([["courses", c.id, c]]);
export const saveStudy = (k, r) => commit([["study", k, r]]);
export function forget(c, remove) {
  const entries = [...records.keys()]
    .filter((k) => k.startsWith(c.id + "/"))
    .map((k) => ["study", k, null]);
  if (remove && c.local) entries.push(["courses", c.id, null]);
  return commit(entries);
}
function encode(data) {
  const text = JSON.stringify(data, (k, v) =>
    k === "original" ? undefined : v,
  );
  return JSON.parse(text);
}
export async function backup() {
  const state = {
    atlas: 1,
    courses: encode([...memory.courses.values()]),
    study: [...records],
  };
  const files = {};
  let i = 0;
  for (const c of state.courses) {
    const seen = new Map();
    for (const [ti, t] of c.topics.entries())
      for (const [mi, m] of t.materials.entries()) {
        const file = memory.courses.get(c.id).topics[ti].materials[mi].original;
        if (!file) continue;
        if (!seen.has(file)) {
          const k = "file" + ++i;
          seen.set(file, k);
          files[k] = await new Promise((res, rej) => {
            const r = new FileReader();
            r.onload = () => res(r.result.split(",")[1]);
            r.onerror = rej;
            r.readAsDataURL(file);
          });
        }
        m.file = seen.get(file);
      }
  }
  return JSON.stringify({ ...state, files });
}
export function restore(data, known) {
  if (
    data.atlas !== 1 ||
    !Array.isArray(data.courses) ||
    !Array.isArray(data.study)
  )
    throw Error("Choose a Course Atlas backup.");
  const changes = [],
    valid = new Set(),
    files = new Map();
  for (const c of data.courses) {
    if (
      !/^local-[a-z0-9-]{1,80}$/.test(c.id) ||
      !c.local ||
      !Array.isArray(c.topics) ||
      !c.topics.length ||
      c.topics.length > 240 ||
      typeof c.title !== "string"
    )
      throw Error("Invalid course");
    for (const t of c.topics) {
      if (
        !/^lesson-\d+$/.test(t.id) ||
        ![t.title, t.text, t.example].every((s) => typeof s === "string") ||
        !Array.isArray(t.materials)
      )
        throw Error("Invalid topic");
      t.projects = [];
      for (const m of t.materials) {
        if (typeof m.title !== "string" || typeof m.text !== "string")
          throw Error("Invalid resource");
        if (!/^https:\/\/[a-z0-9.-]+\//i.test(m.url || "")) delete m.url;
        delete m.original;
        if (m.file) {
          if (!files.has(m.file))
            files.set(
              m.file,
              new Blob([
                Uint8Array.from(atob(data.files[m.file]), (c) =>
                  c.charCodeAt(0),
                ),
              ]),
            );
          m.original = files.get(m.file);
          delete m.file;
        }
      }
    }
    changes.push(["courses", c.id, c]);
  }
  for (const c of [...known, ...data.courses])
    for (const t of c.topics) valid.add(c.id + "/" + t.id);
  for (const [key, r] of data.study) {
    if (!valid.has(key)) continue;
    if (
      typeof r.notes !== "string" ||
      !r.cards ||
      !Object.entries(r.cards).every(
        ([id, s]) =>
          /^\d+$/.test(id) &&
          +id < 240 &&
          ["due", "days", "tries", "streak", "last", "grade"].every((k) =>
            Number.isFinite(s[k]),
          ),
      )
    )
      throw Error("Invalid progress record");
    changes.push(["study", key, r]);
  }
  return commit(changes);
}
