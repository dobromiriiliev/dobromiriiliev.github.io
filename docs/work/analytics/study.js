window.study = function({sum,stats,select,tbl,box,row,duo,pct,num,flag,csv,download}){
 const data=window.sampleRows
 const get=(s,week)=>{
  const scope=data.filter(r=>(s.region==='All'||r[2]===s.region)&&(s.product==='All'||r[3]===s.product))
  const a=scope.filter(r=>r[1]===week)
  const total=i=>sum(a,r=>r[i]),n=total(4),v=total(5),fp=total(6)
  return {week,n,v,fp,rate:fp/(n-v),agree:total(7)/n,sla:total(8)/n,esc:total(9),hours:total(10)/n/60,open:sum(scope.filter(r=>r[1]<=week),r=>r[11]-r[12])}
 }
 const headers=['Week','Cases','Violations','False flags','FP rate','Agreement','In 30 min','Escalated','Avg hrs','Backlog']
 const table=s=>[1,2,3,4].map(w=>{const a=get(s,w);return [w,a.n,a.v,a.fp,pct(a.rate),pct(a.agree),pct(a.sla),a.esc,a.hours.toFixed(2),a.open]})
 const finding=(a,b)=>`${a.fp} of ${a.n-a.v} nonviolations triggered enforcement. `+(b?`The rate ${a.rate>=b.rate?'rose':'fell'} by ${Math.abs((a.rate-b.rate)*100).toFixed(2)} percentage points from week ${b.week}. `:'')+(a.rate>.06?'Pause expansion. Have QA recheck flags by reason and have the shift lead reassign open cases. Compare the next two daily samples before changing enforcement rules.':'Below the 6% review threshold. Keep sampling decisions and monitor the unresolved queue.')
 return {
  init:{region:'EMEA',product:'Chat',week:'3'},label:'Export four-week review ↓',
  html(s){
   const w=+s.week,a=get(s,w),b=w>1?get(s,w-1):null
   const all=[1,2,3,4].map(i=>get(s,i)),peak=Math.max(...all.map(v=>v.rate),.06)*1.12
   return row(select('region','Region',['All','EMEA','APAC','Americas'],s.region),select('product','Product',['All','Chat','Feed'],s.product),select('week','Week of Nov 2026',[1,2,3,4],s.week),`<b>Nov ${w*7-5}–${w*7+1}</b>`)+
   stats([num(a.n),'Reports reviewed'],[pct(a.v,a.n),'Violation prevalence'],[pct(a.rate),'False positive rate'],[num(a.open),'Open at week end'])+
   duo(box('False positive rate',all.map(o=>`<div class="meter"><b>Week ${o.week}</b><span><i style="width:${o.rate*100/peak}%;background:${o.rate>.06?'#b54d28':'var(--dark)'}"></i></span><b>${pct(o.rate)}</b></div>`).join('')),box('Decision memo',flag(finding(a,b),a.rate>.06)))+
   tbl(headers,table(s))+
   '<p class="fine">Prevalence uses reviewed reports as its denominator. Agreement compares initial decisions with reference labels. The 30-minute target measures first response. Backlog includes earlier weeks. Average time to closure includes cases resolved after week end.</p>'
  },
  export(s){const w=+s.week;download('integrity-review.csv',csv([['Synthetic review',s.region,s.product,'Week '+w],[finding(get(s,w),w>1?get(s,w-1):null)],headers,...table(s)]))}
 }
};
