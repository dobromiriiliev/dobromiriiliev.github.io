window.study = function({stats,select,tbl,box,row,duo,pct,btn,flag,csv,download}){
 const data=window.sampleRows,L=['direct','related','unrelated','missing']
 const prepare=s=>data.map((r,i)=>[...r.slice(0,4),s.labels[i]])
 function score(s){
  const m=L.map(()=>L.map(()=>0)),rows=prepare(s)
  rows.forEach(r=>m[L.indexOf(r[3])][L.indexOf(r[4])]++)
  const measures=L.map((l,i)=>{
   const tp=m[i][i],actual=m[i].reduce((a,b)=>a+b,0),assigned=m.reduce((n,r)=>n+r[i],0)
   return [l,tp/(assigned||1),tp/actual,2*tp/(actual+assigned)]
  })
  return {m,rows,measures,wrong:rows.filter(r=>r[3]!==r[4]),f1:measures.reduce((n,r)=>n+r[3],0)/4}
 }
 function list(s){const a=score(s);return s.filter==='All records'?a.rows:a.wrong}
 return {
  init:{labels:data.map(r=>r[4]),filter:'Disagreements',page:0},
  label:'Export reviewed CSV ↓',
  changed(s,k){if(k==='filter')s.page=0; s.page=Math.min(s.page,Math.max(0,Math.ceil(list(s).length/6)-1))},
  action(s,k){s.page=Math.max(0, Math.min(Math.ceil(list(s).length/6)-1,s.page+(k==='next'?1:-1)))},
  html(s){
   const {m,rows,wrong,measures,f1}=score(s),subset=list(s)
   return stats([rows.length,'Generated pairs'],[wrong.length,'Disagreements'],[pct(rows.length-wrong.length,rows.length),'Agreement'],[f1.toFixed(3),'Macro F1'])+
   duo(box('Reference × assigned label',tbl(['Gold ↓',...L],m.map((r,i)=>[L[i],...r.map((v,j)=>i===j?`<b>${v}</b>`:v)]))),
    box('Scores by class',tbl(['Class','Precision','Recall','F1'],measures.map(([l,...r])=>[l,...r.map(n=>n.toFixed(3))]))))+
   `<p>Check each candidate against the reference. A related result covers a prerequisite. An unrelated result answers a different question. Only an empty candidate counts as missing.</p>`+
   row(select('filter','Show',['Disagreements','All records'],s.filter),`<b>${subset.length?`${s.page*6+1}–${Math.min(subset.length,(s.page+1)*6)} of ${subset.length}`:'Complete'}</b>`,s.page?btn('prev','Previous'):'',(s.page+1)*6<subset.length?btn('next','Next six →'):'')+
   (subset.length?tbl(['ID','Query','Candidate','Reference','Reviewer'],subset.slice(6*s.page,6*s.page+6).map(([id,q,h,g,l])=>[id,q,h||'No result',g,select('labels.'+(+id.slice(1)-1),`<span class="sr">Label ${id}</span>`,L,l)])):flag('All 144 labels agree with the reference.',false))+
   '<p class="fine">Twelve topics × three prompts × four candidate types. Each class has 36 examples. The starting disagreements were seeded for review practice. Macro F1 weights all classes equally and assigns zero precision if a class is never predicted.</p>'
  },
  export(s){download('reviews.csv',csv([['id','query','candidate','gold','review'],...prepare(s)]))}
 }
};
