// Use the same geometry, projection pipeline and readout as the immersive viewer.
// The head-following transform is a comparison condition in this simulation only.
import { Matrix4 } from "../assets/three.core.min.js";
import { renderer, place } from "./xr.js?v=9";

const byId=id=>document.getElementById(id);
const range=byId("lean"), canvas=byId("stereoPreview");
const anchors=[...document.querySelectorAll("[data-anchor]")];
const model=place(new Matrix4().elements);
const half=.062, width=half*canvas.width/canvas.height;
const projection=new Matrix4().makePerspective(-width,width,half,-half,.1,12);
const surface=new Matrix4().fromArray(model).multiply(new Matrix4().makeRotationY(-.58)).elements;
const target={framebuffer:null,getViewport:()=>({x:0,y:0,width:canvas.width,height:canvas.height})};
let mode="model",state="ready",degrees=0,scene;
function draw(){
  const cm=Number(range.value), offset=cm/100;
  const label=cm?Math.abs(cm)+" cm "+(cm<0?"left":"right"):"Centered";
  range.setAttribute("aria-valuetext",label);
  byId("leanDistance").textContent=label;
  const view=new Matrix4().makeRotationX(.49).multiply(new Matrix4().makeTranslation(-offset,-.39,0));
  const eye={projectionMatrix:projection.elements,transform:{inverse:{matrix:view.elements}}};
  const panel=model.slice();
  panel[13]+=.05;
  if(mode==="head")panel[12]+=offset;
  scene?.draw({views:[eye]},target,degrees,surface,state,panel);
  canvas.setAttribute("aria-label","Simulated headset, "+label+", panel anchored to "+mode+", cut at "+degrees+" degrees.");
}
function setup(){
  try {
    const gl=canvas.getContext("webgl",{antialias:true,preserveDrawingBuffer:true});
    if(gl)scene=renderer(gl);
  }catch{scene=null}
  canvas.hidden=!scene;
  byId("staticNote").hidden=!!scene;
  range.disabled=!scene;
  for(const button of anchors)button.disabled=!scene;
  draw();
}
for(const button of anchors)button.onclick=()=>{
  mode=button.dataset.anchor;
  for(const option of anchors)option.setAttribute("aria-pressed",String(option===button));
  byId("anchorNote").textContent=mode==="model"
    ?"The panel moves with the surface in your field of view."
    :"The panel stays centered while the surface moves underneath.";
  draw();
};
for(const button of document.querySelectorAll("[data-status]"))button.addEventListener("click",()=>{
  state=button.dataset.status;
  degrees=Number(button.dataset.anglePreview);
  draw();
});
for(const button of document.querySelectorAll("[data-mm]"))button.onclick=()=>{
  byId("release").value=button.dataset.mm;
  byId("release").dispatchEvent(new Event("input"));
};
range.oninput=draw;
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();scene=null;setup()});
canvas.addEventListener("webglcontextrestored",setup);
setup();
