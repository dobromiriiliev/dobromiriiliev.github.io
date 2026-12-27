import {drawFeedback} from "./feedback.js";
import {pinchTracker} from './xr.js?v=9';

// Two intended actions in each trace. Values are simulated distances in mm.
const samples={
  jitter:[48,42,32,24,17,20,16,15,22,31,42,39,32,24,17,20,16,14,22,32,48],
  short: [48,42,32,24,17,15,13,14,20,25,29,27,24,22,17,15,13,14,22,34,48],
  rebound:[48,42,32,24,17,32,16,15,22,31,42,39,32,24,17,15,13,14,22,32,48],
  steady:[48,42,32,24,17,15,13,14,23,37,48,42,32,24,17,15,13,14,22,34,48]
};
const get=id=>document.getElementById(id);
const opts=[...document.querySelectorAll('[data-trace]')];
const range=get('release'), play=get('replay');
let mode='jitter',run=0;
const sky='#9ff3e4', gold='#ffda88';
const px=i=>54+21.5*i,py=d=>164-d*3;
function line(parent,tag,attrs,value=''){
 const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const [key,val] of Object.entries(attrs))n.setAttribute(key,val);
 n.textContent=value;parent.append(n)
}
function evaluate(gaps,release){
 const pinch=pinchTracker(release), a=[],b=[];
 gaps.forEach((d,i)=>{
  if(i&&gaps[i-1]>18&&d<=18)a.push(i);
  if(pinch('sample',d))b.push(i);
 });
 return [a,b];
}
const count=n=>n+' cut'+(n===1?'':'s');
function render(animate=false){
 cancelAnimationFrame(run);
 const gaps=samples[mode], release=Number(range.value);
 const [basic,delayed]=evaluate(gaps,release);
 range.setAttribute('aria-valuetext',release+' millimeters');
 get('releaseValue').value=release+' mm';
 const marks=get('marks'),ticks=get('events');
 marks.replaceChildren();ticks.replaceChildren();
 for(const [d,color] of [[18,gold],[release,sky]]){
   line(marks,'line',{x1:40,x2:496,y1:py(d),y2:py(d),stroke:color,'stroke-dasharray':'5 6','stroke-width':1.6});
   const offset=release-18<7?(d===18?8:-8):0;
   line(marks,'text',{x:2,y:py(d)+5+offset,fill:color,'font-size':16,'font-weight':650},String(d));
 }
 get('curve').setAttribute('d',gaps.map((d,i)=>(i?'L':'M')+px(i)+' '+py(d)).join(' '));
 const icon=(i,first)=>{
   const cy=first?178:202,cx=px(i);
   if(first)line(ticks,'circle',{cx,cy,r:5.7,fill:gold});
   else line(ticks,'rect',{x:cx-5.5,y:cy-5.5,width:11,height:11,rx:1,fill:sky});
   ticks.lastChild.setAttribute('data-sample',String(i));
 };
 basic.forEach(i=>icon(i,true));delayed.forEach(i=>icon(i,false));
 const counts=document.querySelector('.counts');
 counts.replaceChildren(...opts.map(b=>{
   const n=evaluate(samples[b.dataset.trace],release)[1].length,box=document.createElement('div');
   box.className=n===2?'match':'miss';
   const title=document.createElement('strong'),out=document.createElement('span');
   title.textContent=b.textContent;out.textContent=count(n)+(n===2?' · As intended':n<2?' · Missed':' · Extra');
   box.append(title,out);return box;
 }));
 const note=delayed.length<2?'The second pinch is missed. The hand never reopens far enough between pinches.':delayed.length>2?'Small movements register as extra cuts. Increase the release gap to ignore them.':basic.length>2?'Waiting for a wider gap filters out '+(basic.length-2===1?'one extra cut.':'both extra cuts.'):'Both controls register the two intended pinches.';
 get('traceDescription').textContent='Two intended pinches. Circles mark '+count(basic.length)+' with immediate reset. Squares mark '+count(delayed.length)+' with a '+release+' mm release.';
 function step(i){
   const x=px(i);
   get('cursor').setAttribute('x1',x);get('cursor').setAttribute('x2',x);
   get('spot').setAttribute('cx',x);get('spot').setAttribute('cy',py(gaps[i]));
   get('distance').textContent=gaps[i]+' mm';
   get('single').textContent=count(basic.filter(v=>v<=i).length);
   get('double').textContent=count(delayed.filter(v=>v<=i).length);
   for(const m of ticks.children)m.style.opacity=Number(m.dataset.sample)<=i?'1':'.17';
 }
 const end=gaps.length-1;
 function finish(){
  run=0;play.textContent='Replay';step(end);
  get('conclusion').textContent=note;
 }
 if(!animate){finish();return}
 play.textContent='End replay';
 const start=performance.now();let last=-1;
 function frame(now){
  const i=Math.max(0,Math.floor((now-start)/195));
  if(i>=end){finish();return}
  if(i!==last)step(i);
  last=i;run=requestAnimationFrame(frame);
 }
 frame(start)
}
for(const b of opts)b.onclick=()=>{
 mode=b.dataset.trace;
 for(const item of opts)item.setAttribute('aria-pressed',String(item===b));
 render()
};
range.oninput=()=>render();
play.onclick=()=>render(!run);
get('original').onclick=()=>{range.value='35';opts[0].click()};
render()

const previews=[...document.querySelectorAll('[data-status]')];
for(const button of previews)button.onclick=()=>{
 for(const option of previews)option.setAttribute('aria-pressed',String(option===button));
 drawFeedback(get('feedback'),Number(button.dataset.anglePreview),button.dataset.status);
};
previews[0].click()
