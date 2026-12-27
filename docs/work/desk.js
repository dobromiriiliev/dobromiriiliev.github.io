(function(){
'use strict'
const root=document.querySelector('#desk'), role=document.body.dataset.page, key='portfolio-6-'+role
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const pct=(n,d=1)=>d?(100*n/d).toFixed(2)+'%':'—',cash=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}),num=n=>n.toLocaleString('en-US')
const stats=(...items)=>`<div class="numbers">${items.map(([a,b])=>`<div><strong>${a}</strong>${b}</div>`).join('')}</div>`
const select=(k,label,opts,v)=>`<label>${label}<select data-k="${k}">${opts.map(o=>`<option ${String(o)===String(v)?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`
const field=(k,label,v,min=0,max=9999,step=1)=>`<label>${esc(label)}<input data-k="${k}" type="number" min="${min}" max="${max}" step="${step}" value="${esc(v)}"></label>`
const check=(k,label,v)=>`<label class="tick"><input type="checkbox" data-k="${k}" ${v?'checked':''}>${label}</label>`
const area=(k,label,v)=>`<label>${label}<textarea rows="3" maxlength="480" data-k="${k}">${esc(v)}</textarea></label>`
const btn=(id,text,style='')=>`<button class="${style}" data-do="${id}">${text}</button>`
const tbl=(head,rows)=>`<div class="tablebox" tabindex="0" role="region" aria-label="Scrollable table"><table><thead><tr>${head.map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map((t,i)=>i?`<td>${t}</td>`:`<th scope="row">${t}</th>`).join('')+'</tr>').join('')}</tbody></table></div>`
const box=(title,content)=>`<section class="cell"><h3>${title}</h3>${content}</section>`
const row=(...x)=>`<div class="fields">${x.join('')}</div>`
const duo=(a,b)=>`<div class="duo">${a}${b}</div>`
const flag=(x,bad=true)=>`<div class="flag ${bad?'warn':''}">${x}</div>`
const sum=(arr,fn)=>arr.reduce((a,r,i)=>a+fn(r,i),0)
const csv=rows=>rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
const download=(name,body)=>{
 const a=document.createElement('a')
 a.download=name
 a.href=URL.createObjectURL(new Blob([body],{type:name.endsWith('csv')?'text/csv;charset=utf-8':'text/plain;charset=utf-8'}))
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
const api=window.study({esc,pct,cash,num,stats,select,field,check,area,btn,tbl,box,row,duo,flag,sum,csv,download})
let s=structuredClone(api.init),stored=true
try{const saved=JSON.parse(localStorage.getItem(key));if(saved)s=saved}catch{stored=false}
let resetting=false,notice=''
function render(){
 const focused=document.activeElement?.dataset.k,scrolls=Array.from(root.querySelectorAll('.tablebox'),d=>d.scrollLeft)
 root.innerHTML=api.html(s)+`<div class="footline">${btn('export',api.label,'primary')}${btn('reset',resetting?'Confirm reset':'Reset example')}${resetting?btn('cancel','Cancel'):''}<span>${stored?'Changes saved in this browser only.':'Changes last for this tab.'}</span></div><div class="notice" role="status">${esc(notice)}</div>`
 if(focused)root.querySelector(`[data-k="${CSS.escape(focused)}"]`)?.focus({preventScroll:true})
 root.querySelectorAll('.tablebox').forEach((el,i)=>el.scrollLeft=scrolls[i]||0)
}
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch{stored=false}}
function update(k,v){
 const keys=k.split('.'),last=keys.pop(),target=keys.reduce((o,f)=>o[f],s),prior=target[last]
 target[last]=v
 const error=api.validate?.(s,k,v,prior)
 if(error){target[last]=prior;notice=error}
 else{api.changed?.(s,k,prior);notice=''}
 save()
}
root.addEventListener('input',e=>{
 const el=e.target
 if(el.tagName==='TEXTAREA')update(el.dataset.k,el.value)
})
root.addEventListener('change',e=>{
 const el=e.target
 if(!el.dataset.k||el.tagName==='TEXTAREA')return
 if(!el.checkValidity()||el.value===''){notice='Choose a valid value within the indicated range.';render();return}
 const v=el.type==='checkbox'?el.checked:el.type==='number'?el.valueAsNumber:el.value
 update(el.dataset.k,v); resetting=false;render()
})
root.addEventListener('click',e=>{
 const action=e.target.closest('button[data-do]')?.dataset.do
 if(!action)return
 notice=''
 if(action==='export'){api.export(s);notice='Report prepared for download.'}
 else if(action==='reset'&&resetting){s=structuredClone(api.init);resetting=false;notice='Example restored.'}
 else if(action==='reset'){resetting=true;notice='Confirm to clear your changes on this page.'}
 else{resetting=false;if(action!=='cancel')notice=api.action?.(s,action)||''}
 save();render()
 const el=root.querySelector(`[data-do="${CSS.escape(action)}"]`);if(el)el.focus({preventScroll:true})
})
render()
})();
