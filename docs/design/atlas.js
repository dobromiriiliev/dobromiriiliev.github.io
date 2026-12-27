// This example is self-contained. No Canvas connection or saved student records.
const lesson = document.querySelector("#lesson");
const label = document.querySelector("#topic");
const count = document.querySelector("#count");
const topics = document.querySelectorAll("[data-node]");
const concepts = {
  span: ["Span", "Can the vectors reach every point?", "Both (1, 0) and (2, 0) are horizontal. Their combinations stay on the same line. They cannot reach (0, 1)."],
  independence: ["Linear independence", "Does each vector add a direction?", "Twice (1, 0) gives (2, 0). You can remove the second vector and still reach all the same points."]
};
// Provisional interaction, using only local course examples.
let sourceMode = "notes";
const nested = new URLSearchParams(location.search).get("sources")==="nested";
if(nested&&!document.body.classList.contains("task")){
  document.querySelector(".atlas + figcaption").innerHTML='Earlier design · Open the notes to find the PDF. <a href="./#demo">Return to the current design →</a>';
}
const sources = {
  notes: '<b>§ 3.2 · Bases of a vector space</b><p>A basis spans the entire space and is linearly independent. Every vector in that space has exactly one representation in the basis.</p><button data-source="missing">Try an external PDF →</button>',
  missing: '<b>Week 3 handout · Link only</b><p>Atlas can see the link but cannot read this file. It cannot support the answer.</p><button data-source="copy">Use a sample copy</button><button data-source="notes">Back to notes</button>',
  copy: '<b>§ 3.2 · Sample handout, p. 7</b><p>Two parallel vectors span a line. In the plane, a basis needs two independent directions.</p><button data-source="notes">Back to notes</button>'
};
const sourceLabels={notes:nested?'View source · Week 3 notes':'Week 3 notes',missing:'Week 3 handout · Link only',copy:'Sample handout · Page 7'};
function source(){
  const direct = !nested && sourceMode==="notes";
  return '<div class="sourceRow'+(direct?' direct':'')+'"><details id="demo-source"><summary>'+sourceLabels[sourceMode]+'</summary><div class="passage">'+sources[sourceMode]+'</div></details>'+
    (direct?'<button class="handout" type="button" data-source="missing">PDF handout</button>':'')+'</div>';
}
function illustration(topic) {
  const span = topic === "span";
  const description = span
    ? "The horizontal arrows end at (1, 0) and (2, 0). The point (0, 1) lies above their line."
    : "The arrow to (2, 0) is twice as long as the arrow to (1, 0). Both point right.";
  return `<div class="vectorHelp" role="img" aria-label="${description}">
    <img src="../prototypes/art/dobi-atlas-${span ? '06' : '08'}.svg" alt="" width="350" height="195">
    <span>(1, 0)</span><span>(2, 0)</span>
    <span class="${span ? 'point' : 'equation'}">${span ? '(0, 1)' : '2 × (1, 0) = (2, 0)'}</span>
  </div>`;
}
let stage, expanded;
function show(node, focus=true, initialOpen) {
  // Capture the state before replacing the element. The toggle event can be deferred.
  expanded = initialOpen ?? lesson.querySelector("details")?.open ?? expanded;
  topics.forEach(n => n.setAttribute("aria-pressed", String(node === n.dataset.node)));
  count.textContent = stage === "done" ? "Review complete" : "1 review due";
  let body;
  if (node !== "basis") {
    const [name, heading, explanation] = concepts[node];
    label.textContent = name;
    body = '<h4>'+heading+'</h4>'+illustration(node)+'<p>'+explanation+'</p><button class="primary" data-do="return">Back to Basis →</button>';
  } else if (stage === "done") {
    label.textContent = "Review complete";
    body = '<h4>Next up · Exam 2</h4><p>No more questions are due. Atlas now points to the next exam. Revisit either prerequisite above or restart the sample.</p><button class="primary" data-do="again">Try again ↺</button>';
  } else {
    label.textContent = "What makes a basis?";
    body = '<h4>Do (1, 0) and (2, 0) form a basis for the plane?</h4>'+source();
    if (stage === "correct") {
      body += '<p class="feedback right"><b>Correct.</b> The second vector is twice the first. Together they reach only a line, so they cannot span the plane.</p><button data-do="finish" class="primary">Finish review →</button>';
    } else {
      if (stage === "retry") body += '<p class="feedback"><b>Try again.</b> Count directions. Can any combination of these vectors reach (0, 1)? Choose Review span for a diagram.</p>';
      body += '<div class="answers">'+(stage==="retry"?'<button data-do="help">Review span</button>':'<button data-do="yes">Yes, two vectors suffice</button>')+'<button data-do="no">No, they lie on one line</button></div>';
    }
  }
  lesson.innerHTML = body;
  const d = lesson.querySelector("details");
  if (d) d.open = expanded;
  if (focus) {
    const h = lesson.querySelector(".feedback") || lesson.querySelector("h4");
    h.tabIndex = -1;
    h.focus({preventScroll:true});
    const rect = h.getBoundingClientRect();
    if (rect.bottom > window.innerHeight || rect.top<0) h.scrollIntoView({block:"center"});
  }
}
function begin(focus) {
  stage = "due";
  sourceMode = "notes";
  show("basis",focus,false);
}
document.querySelector("#restart").onclick = () => begin(true);
topics.forEach(n => n.onclick = () => show(n.dataset.node));
lesson.addEventListener("click", e => {
  const mode = e.target.dataset.source;
  if (mode && Object.hasOwn(sources,mode)) {
    sourceMode = mode;
    lesson.querySelector(".sourceRow").outerHTML=source();
    lesson.querySelector("details").open=true;
    const passage = lesson.querySelector(".passage");
    passage.innerHTML = sources[mode];
    const heading = passage.querySelector("b");
    heading.tabIndex = -1;
    heading.focus();
    return;
  }
  const action = e.target.dataset.do;
  if (!action) return;
  if (action==="help")return show("span");
  if (action === "again") return begin(true);
  if (action !== "return") stage = {yes:"retry",no:"correct",finish:"done"}[action];
  show("basis");
});
function openNotes(mode="notes") {
  sourceMode = mode;
  if (stage === "done") stage = "due";
  show("basis",false,true);
  const note = lesson.querySelector("summary");
  note.focus({preventScroll:true});
  note.scrollIntoView({block:"center"});
}
for(const link of document.querySelectorAll('a[href="#demo-source"]')){
  link.onclick=e=>{e.preventDefault();openNotes(link.dataset.try);};
}
begin(false);
if (location.hash === "#demo-source") openNotes();


// Fictional example only. Keep document locations even when excerpts are identical.
const compact = document.querySelector("#compact");
const sentence = "Two parallel vectors span a line.";
const samples = [
  { location:"Sample handout · p. 7", text:sentence },
  { location:"Review sheet · § 2", text:sentence },
  { location:"External PDF", text:null }
];
function comparePassages() {
  const grouped = new Map();
  for (const record of samples) {
    if (!record.text) continue;
    const key = compact.checked ? record.text : record;
    if (!grouped.has(key)) grouped.set(key,{text:record.text,locations:[]});
    grouped.get(key).locations.push(record.location);
  }
  const entries = [];
  for (const {text,locations} of grouped.values()) {
    const entry = document.createElement("div");
    const quote = document.createElement("q");
    quote.textContent = text;
    entry.append(quote);
    for (const location of locations) {
      const line = document.createElement("strong");
      line.textContent = location;
      entry.append(line);
    }
    entries.push(entry);
  }
  document.querySelector("#sampleCites").replaceChildren(...entries);
}
compact.addEventListener("change", comparePassages);
comparePassages();
