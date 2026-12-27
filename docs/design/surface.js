import { profiles } from "./profiles.js";
import { Matrix4, Vector3 } from "../assets/three.core.min.js";
import { setupVR } from "./xr.js?v=9";

const $ = sel => document.querySelector(sel);
const canvas = $("#model"), ctx = canvas.getContext("2d");
const angle = $("#angle"), gold = "#ffdf80", coral = "#ff907d";
const rad = Math.PI / 180;
const vertex = (x,y) => new Vector3(x,y,0.7*(x*x-y*y));
const N = 32, vertices = [], cells = [];
for (let j=0; j<=N; ++j) {
  for (let i=0; i<=N; ++i) {
    const v = vertex(i*2/N-1, j*2/N-1);
    vertices.push(v);
    if (i && j) {
      const end = vertices.length-1;
      const corners = [end-N-2,end-N-1,end,end-1];
      const h = (v.z + .7)/1.4;
      cells.push({corners, fill: 'hsl('+(214-43*h)+' 76% '+(40+24*h)+'%)'});
    }
  }
}

let yaw=0.5, pitch=.46, frame, drag;
function schedule() {
  if (!frame) frame = requestAnimationFrame(draw);
}
function draw() {
  frame=0;
  const w=canvas.clientWidth, h=canvas.clientHeight;
  if (!w || !h) return;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  if(canvas.width!==Math.round(w*density) || canvas.height!==Math.round(h*density)) {
    canvas.width=Math.round(w*density);
    canvas.height=Math.round(h*density);
  }
  ctx.setTransform(density,0,0,density,0,0);
  ctx.clearRect(0,0,w,h);
  const rot=new Matrix4().makeRotationX(pitch-Math.PI/2).multiply(new Matrix4().makeRotationZ(-yaw));
  const points=vertices.map(v=>v.clone().applyMatrix4(rot));
  const bounds=points.reduce(([l,t,r,b],v)=>[Math.min(l,v.x),Math.min(t,v.y),Math.max(r,v.x),Math.max(b,v.y)],[1,1,-1,-1]);
  const [l,t,r,b]=bounds;
  const scale=Math.min((w-44)/(r-l),(h-56)/(b-t));
  const xy=v=>[w/2+(v.x-(l+r)/2)*scale,h/2-5-(v.y-(t+b)/2)*scale];
  const meanZ = q=>q.corners.reduce((s,i)=>s+points[i].z,0);
  const order=cells.map(cell=>({cell,z:meanZ(cell)})).sort((a,b)=>a.z-b.z);
  ctx.lineWidth=.85;
  ctx.strokeStyle="#143856";
  for (const {cell} of order) {
    ctx.beginPath();
    for (const index of cell.corners) ctx.lineTo(...xy(points[index]));
    ctx.closePath();
    ctx.fillStyle=cell.fill;
    ctx.fill();
    ctx.stroke();
  }
  // Draw the two intersections as an overlay so the far side stays traceable.
  for(let j=0;j<2;j++){
    const theta = Number(angle.value)*rad + j*Math.PI/2;
    const color=j?coral:gold;
    const u=Math.cos(theta), v=Math.sin(theta);
    const extent=1/Math.max(Math.abs(u),Math.abs(v));
    const at=k=>xy(vertex(k*u,k*v).applyMatrix4(rot));
    ctx.beginPath();
    for(let i=0;i<=100;i++) ctx.lineTo(...at((i/50-1)*extent));
    ctx.lineWidth=6;ctx.strokeStyle="#092439";ctx.stroke();
    ctx.lineWidth=3.6;ctx.strokeStyle=color;
    if(j)ctx.setLineDash([9,4]);
    ctx.stroke();ctx.setLineDash([]);
    for (const end of [-extent,extent]){
      const [x,y]=at(end);
      ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);
      ctx.fillStyle=color;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle="#12253a";ctx.stroke();
    }
    // Labels sit on the positive end except when they would intersect the footer.
    let [x,y]=at(extent);
    if(y>h-40) [x,y]=at(-extent);
    ctx.font="bold 14px monospace";
    ctx.fillStyle=color; ctx.textAlign="center";
    ctx.lineWidth=3;ctx.strokeStyle="#092439";
    ctx.strokeText(j?"B":"A",x,y<22?y+21:y-11);
    ctx.fillText(j?"B":"A",x,y<22?y+21:y-11);
  }
  ctx.beginPath();ctx.arc(...xy(new Vector3()),4.5,0,2*Math.PI);ctx.fillStyle="#fff";ctx.fill();
}
// In a moderated task the layout is fixed. Portfolio visitors can compare the same cut in both layouts.
const task=new URLSearchParams(location.search);
const moderated=task.get("task")==="1";
let onePlot=moderated && task.get("plots")==="single";
let selectedPlot=0;
if(!moderated || onePlot){
  const group=document.createElement("div");
  group.className="presets plotChoice";group.role="group";
  group.setAttribute("aria-label","Choose a plot");
  const plots=$(".plots");
  plots.classList.toggle("singlePlot",onePlot);
  group.hidden=!onePlot;
  plots.before(group);
  for(const [i,title] of ["Slice A","Slice B"].entries()){
    const button=document.createElement("button");
    button.textContent=title;
    button.onclick=()=>{selectedPlot=i;setAngle(angle.value)};
    group.append(button)
  }
}
if(!moderated){
  const toggle=$("#comparePlots");
  toggle.hidden=false;
  const layout=single=>{
    onePlot=single;
    $(".plotChoice").hidden=!single;
    $(".plots").classList.toggle("singlePlot",single);
    for(const plot of document.querySelectorAll(".plots>div"))plot.hidden=false;
    toggle.textContent=single?"Show both plots":"Try one plot";
    setAngle(angle.value);
  };
  toggle.onclick=()=>layout(!onePlot);
  $("#trySketch").onclick=e=>{
    e.preventDefault();
    layout(true);
    $(".plotChoice button[aria-pressed=true]").focus({preventScroll:true});
    $(".device").scrollIntoView({block:"center"});
  };
}
function setAngle(v){
  angle.value=String(v);
  const deg=Number(angle.value);
  $("#value").value=deg+"°";
  document.querySelectorAll("[data-angle]").forEach(b=>b.setAttribute("aria-pressed", String(Number(b.dataset.angle)===deg)));
  const labels=profiles(deg);
  if(onePlot){
    document.querySelectorAll(".plotChoice button").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===selectedPlot)));
    document.querySelectorAll(".plots>div").forEach((plot,i)=>plot.hidden=i!==selectedPlot);
  }
  angle.setAttribute("aria-valuetext",deg+" degrees, "+(onePlot?labels[selectedPlot]:labels.join(", ")));
  schedule();
}
angle.addEventListener("input",()=>setAngle(angle.value));
document.querySelectorAll("[data-angle]").forEach(b=>b.onclick=()=>setAngle(b.dataset.angle));
function reset(){yaw=.5;pitch=.46;selectedPlot=0;setAngle(0)}
$("#reset").onclick=reset;
function turn(dx,dy){
  yaw+=dx;
  pitch=Math.max(-1.46,Math.min(1.46,pitch+dy));
  schedule();
}
canvas.addEventListener("keydown",e=>{
  const step={ArrowLeft:[-.11,0],ArrowRight:[.11,0],ArrowUp:[0,.11],ArrowDown:[0,-.11]}[e.key];
  if (step) turn(...step);
  else if (e.key==="Home") {yaw=.5;pitch=.46;schedule()}
  else return;
  e.preventDefault();
});
canvas.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0) return;
  drag=e;canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
  if (drag?.pointerId!==e.pointerId) return;
  turn((e.clientX-drag.clientX)*.01,(e.clientY-drag.clientY)*.01);
  drag=e;
};
canvas.onlostpointercapture=()=>{drag=null};
new ResizeObserver(schedule).observe(canvas);
setAngle(0);
if(task.get("task")==="1"){
  canvas.removeAttribute("aria-describedby");
  if(task.get("input")==="xr")$(".hero figure").append($(".xrPanel"));
}
setupVR($("#vr"),$("#vrNote"),()=>Number(angle.value),setAngle);
