// The anchored panels are available sequentially when scripting is off.
for (const gallery of document.querySelectorAll(".gallery")) {
  const links = Array.from(gallery.querySelectorAll("[data-frame]"));
  const panels = links.map(link=>document.querySelector(link.hash));
  if(panels.some(p=>!p)) continue;
  gallery.querySelector(".choose").setAttribute("role","tablist");
  const select = idx=>{
    links.forEach((link,i)=>{
      const selected=i===idx;
      link.tabIndex=selected?0:-1;
      link.setAttribute("aria-selected",String(selected));
      panels[i].hidden=!selected;
    });
  };
  links.forEach((link,i)=>{
    link.id="step-"+i;
    link.setAttribute("role","tab");
    link.setAttribute("aria-controls",panels[i].id);
    panels[i].setAttribute("role","tabpanel");
    panels[i].setAttribute("aria-labelledby",link.id);
    link.onclick=e=>{e.preventDefault();select(i)};
    link.onkeydown=e=>{
      const moves={ArrowRight:(i+1)%links.length,ArrowLeft:(i+links.length-1)%links.length,Home:0,End:links.length-1," ":i};
      if (!Object.hasOwn(moves,e.key))return;
      e.preventDefault();
      select(moves[e.key]);
      links[moves[e.key]].focus();
    };
  });
  const onLoad=()=>select(Math.max(0,links.findIndex(a=>a.hash===location.hash)));
  onLoad();
  window.addEventListener("hashchange",()=>{if(location.hash.startsWith("#frame-"))onLoad()});
}

const viewer=document.querySelector(".viewer");
if (viewer?.showModal) {
  const pane=viewer.querySelector("div");
  for(const a of document.querySelectorAll("a.enlarge")){
    a.setAttribute("aria-haspopup","dialog");
    a.onclick=e=>{
      if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      const img=new Image();
      img.alt=a.querySelector("img").alt;
      img.src=a.href;
      pane.replaceChildren(img);
      viewer.showModal();
      pane.scrollTo(0,0);
    }
  }
  viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
  viewer.onclose=()=>pane.replaceChildren();
}

// Keep links into the optional detail sections usable from outside the page.
function revealSection(){
  const node=document.getElementById(location.hash.slice(1));
  const panel=node?.closest("details.more");
  if(!panel || panel.open)return;
  panel.open=true;
  requestAnimationFrame(()=>node.scrollIntoView({block:"start"}));
}
window.addEventListener("hashchange",revealSection);
revealSection();
