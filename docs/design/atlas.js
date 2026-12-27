// This example is self-contained. No Canvas connection or saved student records.
const lesson = document.querySelector("#lesson");
const label = document.querySelector("#topic");
const count = document.querySelector("#count");
const topics = document.querySelectorAll("[data-node]");
const concepts = {
  span: ["Span", "Can the vectors reach every point?", "Both (1, 0) and (2, 0) are horizontal. Their combinations stay on the same line. They cannot reach (0, 1)."],
  independence: ["Linear independence", "Does each vector add a direction?", "Twice (1, 0) gives (2, 0). You can remove the second vector and still reach all the same points."]
};
const source = '<details id="demo-source"><summary>View source · Week 3 notes</summary><p>A basis spans the entire space and is linearly independent. Every vector in the space has exactly one representation using that basis.</p></details>';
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
    body = '<h4>'+heading+'</h4><p>'+explanation+'</p><button class="primary" data-do="return">Back to Basis →</button>';
  } else if (stage === "done") {
    label.textContent = "Review complete";
    body = '<h4>Next up · Exam 2</h4><p>No more questions are due. Atlas now points to the next exam. Revisit either prerequisite above or restart the sample.</p><button class="primary" data-do="again">Try again ↺</button>';
  } else {
    label.textContent = "What makes a basis?";
    body = '<h4>Do (1, 0) and (2, 0) form a basis for the plane?</h4>'+source;
    if (stage === "correct") {
      body += '<p class="feedback right"><b>Correct.</b> The second vector is twice the first. Together they reach only a line, so they cannot span the plane.</p><button data-do="finish" class="primary">Finish review →</button>';
    } else {
      if (stage === "retry") body += '<p class="feedback"><b>Try again.</b> Count directions. Can any combination of these vectors reach (0, 1)? Check Span above.</p>';
      body += '<div class="answers"><button data-do="yes">Yes, two vectors suffice</button><button data-do="no">No, they lie on one line</button></div>';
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
  show("basis",focus,false);
}
document.querySelector("#restart").onclick = () => begin(true);
topics.forEach(n => n.onclick = () => show(n.dataset.node));
lesson.addEventListener("click", e => {
  const action = e.target.dataset.do;
  if (!action) return;
  if (action === "again") return begin(true);
  if (action !== "return") stage = {yes:"retry",no:"correct",finish:"done"}[action];
  show("basis");
});
function openNotes() {
  if (stage === "done") stage = "due";
  show("basis",false,true);
  const note = lesson.querySelector("summary");
  note.focus({preventScroll:true});
  note.scrollIntoView({block:"center"});
}
document.querySelector('a[href="#demo-source"]').onclick = e => { e.preventDefault();openNotes(); };
begin(false);
if (location.hash === "#demo-source") openNotes();
