// This illustrative sample uses local numbers only. It never executes user input.
const slider=document.querySelector("#threshold");
const minimum=document.querySelector("#minimum");
const result=document.querySelector("#sampleResult");
const rows=Array.from(document.querySelectorAll(".scores span"),el=>Number(el.textContent));
function edit(){
  minimum.value=slider.value;
  result.textContent="Ready to review. No rows filtered yet.";
}
slider.addEventListener("input",edit);
document.querySelector("#resetRun").onclick=()=>{
  slider.value=slider.defaultValue;
  edit();
};
document.querySelector("#testRun").onclick=()=>{
  const values=rows.filter(n=>n>=Number(slider.value));
  result.textContent=values.length
    ? "Kept "+values.length+" of "+rows.length+" scores ("+values.join(", ")+")."
    : "No scores met the minimum. Try a lower score.";
};
edit();
