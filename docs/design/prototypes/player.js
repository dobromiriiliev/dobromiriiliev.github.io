const app=document.querySelector('#stage'),picker=document.querySelector('#scene'),tip=document.querySelector('#tip'),show=document.querySelector('#hotspots'),wrap=document.querySelector('.glass');
const locate=(hash)=>hash.replace(/^#/,'');
function layer(n){
 const target=n.target, t=document.createElement(target?'button':n.kind==='svg'?'img':'span');
 t.className='layer '+n.kind;
 Object.assign(t.style,{left:n.x+'px',top:n.y+'px',width:n.w+'px',height:n.h+'px'});
 if(n.kind==='text'){
  t.textContent=n.s;Object.assign(t.style,{fontSize:n.size+'px',lineHeight:n.lh+'px',fontWeight:n.wt,letterSpacing:n.ls+'px',textAlign:n.align,color:n.color})
 }else if(n.kind==='svg'){
  t.alt=n.w>65&&n.name!=='Grid and connectors'?n.name:'';t.src='../'+n.path;t.draggable=false;
 }else{
  t.style.borderRadius=n.r+'px';
  if(n.stroke)t.style.boxShadow='inset 0 0 0 1px '+n.stroke;
  if(n.color)t.style.backgroundColor=n.color;
  if(target){t.dataset.to=target;t.type='button';t.addEventListener('click',e=>{keyboard=e.detail===0;location.hash=target})}
  for(const child of n.nodes)t.append(layer(child));
 }
 return t
}
function fit(){
 const scale=wrap.getBoundingClientRect().width/390;
 app.style.transform='scale('+scale+')';
}
let keyboard=false;
function returnToModel(){
 if(matchMedia('(max-width:740px)').matches){
  document.querySelector('.field').scrollIntoView({block:'start'});
  app.focus({preventScroll:true});
 }
}
function mount(data){
 const index=data.screens;
 const valid=id=>index.find(s=>s.id===id)||index[0];
 index.forEach((s,i)=>picker.add(new Option(String(i+1).padStart(2,'0')+'   '+s.name,s.id)));
 function render(){
  let s=valid(locate(location.hash));picker.value=s.id;
  tip.textContent=s.detail;
  app.replaceChildren(...s.nodes.map(layer));
  app.setAttribute('aria-label',data.name+' · '+s.name);
  document.querySelector('#step').textContent=(index.indexOf(s)+1)+' / '+index.length;
  document.querySelector('#speak').textContent=s.name;
  if(keyboard)app.focus({preventScroll:true});keyboard=false;
  fit();
 }
 show.onclick=()=>{const on=app.classList.toggle('hints');show.setAttribute('aria-pressed',String(on));show.textContent=on?'Hide tap targets':'Show tap targets';returnToModel()};
 picker.onchange=()=>{location.hash=picker.value;returnToModel()};
 document.querySelector('#reset').onclick=()=>{location.hash=index[0].id;returnToModel()};
 window.addEventListener('hashchange',render);
 new ResizeObserver(fit).observe(wrap);
 render()
}
fetch('../'+app.dataset.slug+'.json?v=5').then(r=>r.json()).then(mount).catch(()=>{app.textContent='This copy could not load. Open the Figma prototype or return to the case study.'})
