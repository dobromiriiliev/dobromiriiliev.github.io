import { profiles } from "./profiles.js";

for (const group of document.querySelectorAll(".sample")){
  const buttons=group.querySelectorAll("button");
  for (const button of buttons){
    button.onclick=()=>{
      buttons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
      if(button.hasAttribute("data-angle"))profiles(Number(button.dataset.angle),group);
      else{
        const available=button.dataset.note==="0";
        const passage=group.querySelector(".excerpt");
        const label=document.createElement("strong");
        label.textContent=available?"§ 3.2 · Week 3 notes":"External PDF · Link only";
        passage.replaceChildren(label,available?" A basis spans the space and is linearly independent.":" This file is unavailable. Add a readable copy to check the source.");
      }
    };
  }
}
