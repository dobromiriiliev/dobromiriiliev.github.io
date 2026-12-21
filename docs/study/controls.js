export const $ = (id) => document.getElementById(id);
export function el(tag, cls = "", label = "") {
  const e = document.createElement(tag);
  e.className = cls;
  e.textContent = label;
  return e;
}
export function group(cls, ...children) {
  const e = el("div", cls);
  e.append(...children.filter(Boolean));
  return e;
}
export const row = (...children) => group("row", ...children),
  stack = (...children) => group("stack", ...children);
export const sub = (t) => el("p", "helper", t),
  tag = (t) => el("span", "tag", t),
  book = (t) => el("p", "book", t);
export function btn(label, action, cls = "") {
  const e = el("button", cls, label);
  e.type = "button";
  e.onclick = action;
  return e;
}
export function link(title, url, cls = "") {
  const a = el("a", cls, title);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
export function field(label, input) {
  const e = el("label", "", label);
  e.append(input);
  return e;
}
export function progress(n, total, label = "Questions seen") {
  const e = el("progress");
  e.max = total || 1;
  e.value = n;
  e.setAttribute("aria-label", label);
  return e;
}
export function input(placeholder, value = "", multi = false) {
  const e = el(multi ? "textarea" : "input");
  e.placeholder = placeholder;
  e.value = value;
  return e;
}
export function choice(options, value) {
  const e = el("select");
  for (const [v, l] of options) e.add(new Option(l, v));
  if (value !== undefined) e.value = value;
  return e;
}
let timer;
export function notify(message) {
  clearTimeout(timer);
  $("status").textContent = message;
  timer = setTimeout(() => ($("status").textContent = ""), 4100);
}
export function modal(title, ...children) {
  const d = $("dialog"),
    h = el("h2", "", title);
  h.id = "dialogTitle";
  d.replaceChildren(
    stack(
      group(
        "row apart",
        h,
        btn("Close", () => d.close(), "ghost"),
      ),
      ...children,
    ),
  );
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  return d;
}
export const close = () => $("dialog").close();
export function download(name, content, type = "application/json") {
  const href = URL.createObjectURL(new Blob([content], { type }));
  const a = el("a");
  a.href = href;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}
