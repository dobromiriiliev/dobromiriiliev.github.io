const app=document.querySelector('#stage'), picker=document.querySelector('#scene'),tip=document.querySelector('#tip'),show=document.querySelector('#hotspots');
const classes={'Brand':'brand','Session status':'badge','Angle selector':'angles','Prerequisite map':'topics','Prediction':'forecast','Vector diagram':'vectors','Original question':'stack','Substitution':'stack','Next exam':'stack','Completed answer':'stack','Choice':'letter','Basis':'basis'};
const element=(t,c)=>{const node=document.createElement(t);node.className=c;return node};
let focusNext=false, angleFocus=false;
function navigate(id,angle=false){
  focusNext=true;angleFocus=angle;
  if(location.hash==='#'+id){app.focus({preventScroll:true});focusNext=false;return}
  location.hash=id;
}
function layer(n){
 const control=n.target||n.angle, t=element(control?'button':n.kind==='svg'?'img':'span','layer '+n.kind);
 if(n.kind==='text'){
  t.textContent=n.s.replace(/\s*\n\s*/g,' ');
  t.style.cssText='--size:'+n.size/16+'rem;--leading:'+(n.lh/n.size)+';font-weight:'+n.wt+';letter-spacing:'+n.ls+'px;text-align:'+n.align+';color:'+n.color;
  if(n.size>=27)t.classList.add('heading');
  if(n.size===12)t.classList.add('caption');
 }else if(n.kind==='svg'){
   t.alt=n.w>65&&n.name!=='Grid and connectors'?n.name:'';
   t.src='../'+n.path;t.draggable=false;
   t.classList.add(n.w<65?'icon':'picture');t.width=n.w;t.height=n.h;
 }else{
   const key=n.component?.split(' / ')[0];
   t.classList.add(classes[n.name]||(/^(Saddle at|Diagonal model)/.test(n.name)?'surface':n.name.startsWith('Evidence /')?'passage':key?.toLowerCase()||'box'));
   t.style.borderRadius=n.r+'px';
   if(n.stroke)t.style.boxShadow='inset 0 0 0 1px '+n.stroke;
   if(n.color)t.style.backgroundColor=n.color;
   if(n.angle)t.setAttribute('aria-pressed',String(n.active));
   if(n.name==='Angle selector'){t.setAttribute('role','group');t.setAttribute('aria-label','Slice angle')}
   if(control)t.type='button';
   if(n.target){t.dataset.to=n.target;t.onclick=()=>navigate(n.target,n.angle)}
   if(key==='Choice'&&!n.target){t.setAttribute('role','group');t.setAttribute('aria-label',n.name+' already tried')}
   for(const child of n.nodes){
    const node=layer(child);
    if(n.name==='Vector diagram'&&child.kind==='text'){
     node.style.left=(100*child.x/n.w)+'%';node.style.top=(100*child.y/n.h)+'%';
    }
    t.append(node)
   }
 }
 return t
}
function layout(screen){
 const rows=[];
 for (const n of [...screen.nodes].sort((a,b)=>a.y-b.y)){
  const r=rows.at(-1);
  if(r&&n.y-r[0].y<6)r.push(n);else rows.push([n]);
 }
 for(const group of rows){
  const row=element('div','row');
  group.sort((a,b)=>a.x-b.x);
  if(group[0].name==='bulb')row.classList.add('clue');
  for(const n of group)row.append(layer(n));
  app.append(row)
 }
}
function mount(data){
 const index=data.screens;
 index.forEach((s,i)=>picker.add(new Option(String(i+1).padStart(2,'0')+'   '+s.name,s.id)));
 let last='';
 function render(){
  const s=index.find(t=>t.id===location.hash.slice(1))||index[0];picker.value=s.id;
  tip.textContent=s.detail;
  const lab = data.slug==='soundings-math' && index.indexOf(s)>=8;
  app.classList.toggle('lab',lab);
  const question=lab?'Test a pinch or switch inputs.':data.slug==='soundings-math'?'Explore the angles or try Pinch lab.':'Can the PDF support your answer?';
  document.querySelectorAll('.intro,.prompt').forEach(el=>el.textContent=question);
  const rotating=last.startsWith('angle')&&s.id.startsWith('angle');
  app.replaceChildren();layout(s);
  app.setAttribute('aria-label',data.name+' · '+s.name);
  document.querySelector('#step').textContent=(index.indexOf(s)+1)+' / '+index.length;
  document.querySelector('#speak').textContent=s.name+(s.id.startsWith('angle')?' · '+s.detail:'');
  if(rotating&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   for(const el of app.querySelectorAll('.surface,.profile'))el.animate([{opacity:.5},{opacity:1}],{duration:210});
  }
  if(focusNext){
   const focus=angleFocus?app.querySelector('[aria-pressed=true]'):app;
   (focus||app).focus({preventScroll:true});
   if(!angleFocus&&app.getBoundingClientRect().top<0)app.scrollIntoView({block:'start'});
   else if(angleFocus&&focus)focus.scrollIntoView({block:'nearest'});
  }
  focusNext=angleFocus=false;last=s.id;
 }
 show.onclick=()=>{const on=app.classList.toggle('hints');show.setAttribute('aria-pressed',String(on));show.textContent=on?'Hide tap targets':'Show tap targets';app.scrollIntoView({block:'nearest'})};
 picker.onchange=()=>navigate(picker.value);
 document.querySelector('#reset').onclick=()=>navigate(index[0].id);
 window.addEventListener('hashchange',render);
 render()
}
fetch('../'+app.dataset.slug+'.json?v=8').then(r=>r.json()).then(mount).catch(()=>{app.textContent='The lesson could not load. Download the Figma file or return to the case study.'})
