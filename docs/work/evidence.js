(function(){
 const root=document.querySelector('#real'),data=window.researchData,reg=root.querySelector('#readout'),inputs=root.querySelector('#settings')
 const fmt=x=>Number(x).toLocaleString('en-US'),pr=(a,b)=>b?(100*a/b).toFixed(1)+'%':'—'
 const control=(label,options)=>`<label>${label}<select>${options.map(v=>`<option>${safe(v)}</option>`).join('')}</select></label>`
 const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const grid=(cols,rows)=>`<div class="tablebox" tabindex="0" role="region" aria-label="Results table"><table><thead><tr>${cols.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((v,i)=>i?`<td data-label="${safe(cols[i])}">${safe(v)}</td>`:`<th scope="row" data-label="${safe(cols[0])}">${safe(v)}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`
 const sum=(a,i)=>a.reduce((t,r)=>t+Number(r[i]),0),uniq=(a,c)=>Array.from(new Set(a.map(r=>r[c]))).sort()
 function top(...nums){return '<div class="scores">'+nums.map(([n,l])=>`<div><b>${n}</b>${l}</div>`).join('')+'</div>'}
 function render(controls,fn){
  inputs.innerHTML=controls.join('')
  const show=()=>{reg.innerHTML=fn(...Array.from(inputs.querySelectorAll('select'),c=>c.value))}
  inputs.onchange=show;show()
 }
 switch(document.body.dataset.page){
 case 'ai':
  render([control('Evaluation split',['Test','Development']),control('Compare',['nDCG@10','Recall@10','MRR@10'])],(split,metric)=>{
   const s=data.retrieval[split==='Test'?'test':'dev'],i=['Recall@10','nDCG@10','MRR@10'].indexOf(metric)
   return top([fmt(s.n),'Questions'],[s.tf[i].toFixed(3),'TF-IDF'],[s.bm[i].toFixed(3),'BM25'],['+'+(s.bm[i]-s.tf[i]).toFixed(3),'Absolute change'])+
   `<p>On nDCG@10, BM25 won ${s.wins} comparisons, lost ${s.losses} and tied ${s.n-s.wins-s.losses}. The paired 95% bootstrap interval for the mean difference was +${s.ci[0].toFixed(3)} to +${s.ci[1].toFixed(3)}. ${s.no_hits} queries returned no labeled answer in the BM25 top ten.</p>`+
   '<h3>How often did two people agree?</h3>'+grid(['GoEmotions label','Shared examples','Both positive','Disagreements','Agreement','Cohen’s κ'],data.agreement.map(([tag,n,raw,k,a,b,both])=>[tag,fmt(n),both,a+b-2*both,(raw*100).toFixed(2)+'%',k.toFixed(3)]))
  });break
 case 'analytics':
  render([control('Borough',['All',...uniq(data,0)]),control('Rank by',['Outside count','Outside rate'])],(b,m)=>{
   const d=data.filter(r=>b==='All'||r[0]===b)
   const groups=uniq(d,1).map(t=>{
    const x=d.filter(r=>r[1]===t),n=sum(x,2)-sum(x,3),miss=sum(x,5)
    return [t,n,miss,pr(miss,n),miss/(n||1)]
   }).filter(x=>m==='Outside count'||x[1]>=100).sort((a,b)=>b[m==='Outside count'?2:4]-a[m==='Outside count'?2:4])
   return top([fmt(sum(d,2)),'Requests'],[fmt(sum(d,3)),'Excluded'],[fmt(sum(d,4)),'Within 7 days'],[fmt(sum(d,5)),'Outside window'])+grid(['Request type','Valid','Outside','Outside rate'],groups.slice(0,5).map(r=>[r[0],fmt(r[1]),fmt(r[2]),r[3]]))+'<p>Top five by selection. Rate rankings require at least 100 valid requests per category. A small category can have a high rate and affect relatively few people.</p>'
  });break
 case 'operations':
  render([control('Setup time',['10 min','5 min','15 min','20 min','30 min']),control('Brussels date',['Both',...uniq(data.gaps,0)]),control('Room',['All',...uniq(data.gaps,1)])],(buffer,day,room)=>{
   const d=data.gaps.filter(r=>(day==='Both'||day===r[0])&&(room==='All'||room===r[1])),risk=d.filter(r=>r[6]<parseInt(buffer)),zero=risk.filter(r=>!r[6]).length
   const hour=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
   return top([fmt(d.length),'Handoffs'],[zero,'No gap'],[risk.length,'Below target'],[pr(risk.length,d.length),'Share flagged'])+(risk.length?grid(['Date','Room','Talk IDs','End','Next start','Gap'],risk.sort((a,b)=>a[6]-b[6]||a[0].localeCompare(b[0])||a[4]-b[4]).slice(0,5).map(r=>[r[0],r[1],r[2]+' → '+r[3],hour(r[4]),hour(r[5]),r[6]+' min']))+'<p>Showing up to five shortest turnarounds. Times are local. Zero-minute handoffs count toward the flagged total.</p>':`<p>${d.length?'All gaps meet the selected target.':'No consecutive talks in this selection.'}</p>`)
  });break
 case 'support':
  render([control('Issue label',['All','Bug','Other']),control('Closed as',['Any reason','Completed','Not planned','Duplicate'])],(tag,status)=>{
   const d=data.filter(r=>(tag==='All'||r[4]===Number(tag==='Bug'))&&(status==='Any reason'||status.toLowerCase().replace(' ','_')===r[3])).sort((a,b)=>a[2]-b[2])
   function times(a){const n=a.length,m=(a[(n-1)>>1][2]+a[n>>1][2])/7200;return [m.toFixed(1)+' h',(a[Math.ceil(.9*n)-1][2]/3600).toFixed(1)+' h']}
   if(!d.length)return '<p>No issues in this slice. Try all labels.</p>'
   const [mid,p]=times(d)
   return top([d.length,'Closed issues'],[mid,'Median'],[p,'90th percentile'],[d.filter(r=>r[3]==='completed').length,'Completed'])+grid(['Closure reason','Issues','Median time','90th percentile'],uniq(d,3).map(k=>{const g=d.filter(r=>r[3]===k);return [k.replace('_',' '),g.length,...times(g)]}))+'<p>Small groups are unstable. Selecting only closed issues omits unresolved work. The elapsed time includes any time waiting on the reporter.</p>'
  });break
 case 'projects':
  render([control('Policy',['Adaptive','Fixed','Random'])],policy=>{
   const [a,b]=data.filter(r=>r[1]===(policy==='Adaptive'?'active':policy.toLowerCase()))
   return top([a[2]+'/12','Archive'],[b[2]+'/12','Reference'],[(b[4]-a[4]).toFixed(5),'Change in MAE'],[pr(b[5],1),'Reference coverage'])+
   grid(['Run','Successes','Mean absolute error','90% interval coverage'],[a,b].map((r,i)=>[i?'Reference':'Archive',r[2]+'/'+r[3],r[4].toFixed(5),pr(r[5],1)]))+'<p>Each run covers the same 12 simulated cases. Success requires reaching the stopping target, locating the right site and estimating drift within 0.075. The coverage column measures how often the 90% interval contained the true value.</p>'
  });break
 }
})();
