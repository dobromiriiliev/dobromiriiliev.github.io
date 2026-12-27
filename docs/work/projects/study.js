window.study = function({stats,select,field,tbl,box,row,duo,flag,sum,cash,download,esc}){
 const jobs=['Intake','Web workaround','Browser test','Store review','Verify release','Close case'],owners=['Support','QA','Release','Reviewer'],kits=['None','Test laptop','Build host'],priorities=['Urgent','Normal','Low'],states=['Planned','Active','Blocked','Done']
 // Schedule the ready task with the earliest feasible date. Use priority for ties.
 function plan(s){
  const orders=s.jobs,scheduled={},result=[]
  while(result.length<jobs.length){
   const ready=[]
   orders.forEach((j,i)=>{
    if(scheduled[jobs[i]])return
    const deps=[...new Set([j.after,j.also].filter(n=>n!=='None'))]
    if(!deps.every(d=>scheduled[d]))return
    const start=Math.max(1,...deps.map(d=>scheduled[d].end+1))
    let day=start
    for(;;){
     const conflict=result.find(r=>day<=r.end&&day+j.days>r.day&&(j.owner===r.owner||(j.kit!=='None'&&j.kit===r.kit)))
     if(!conflict)break
     day=conflict.end+1
    }
    ready.push({...j,i,day,end:day+j.days-1,delay:day-start,deps})
   })
   if(!ready.length)return null
   ready.sort((a,b)=>a.day-b.day||priorities.indexOf(a.priority)-priorities.indexOf(b.priority)||a.i-b.i)
   const task=ready[0]
   result.push(task);scheduled[jobs[task.i]]=task
  }
  return {result,finish:Math.max(...result.map(j=>j.end)),wait:sum(result,t=>t.delay),budget:sum(result,t=>t.plan),actual:sum(result,t=>t.cost)}
 }
 const init=jobs.map((j,i)=>({after:['None','Intake','Intake','Intake','Browser test','Verify release'][i],also:i===4?'Store review':'None',owner:owners[[0,0,1,3,1,0][i]],days:[1,1,2,3,1,1][i],kit:kits[[0,1,1,2,1,0][i]],priority:i===1?'Urgent':'Normal',state:states[[3,1,0,2,0,0][i]],plan:[40,70,160,0,80,40][i],cost:[40,95,0,0,0,0][i]}))
 // Repeat the edited template every two days. Each owner and kit has capacity one.
 function scale(orders){
  const todo=Array.from({length:36},(_,id)=>({...orders[id%6],id,i:id%6,wave:Math.floor(id/6)}))
  const placed=[],done=new Map()
  while(todo.length){
   const ready=[]
   for(const task of todo){
    const deps=[...new Set([task.after,task.also].filter(n=>n!=='None').map(n=>6*task.wave+jobs.indexOf(n)))]
    if(deps.some(id=>!done.has(id)))continue
    const start=Math.max(1+task.wave*2,...deps.map(id=>done.get(id).end+1))
    const share=placed.filter(j=>task.owner===j.owner||(task.kit!=='None'&&task.kit===j.kit))
    // All shared tasks so far begin no later than this task in the greedy order.
    const day=Math.max(start,...share.map(j=>j.end+1))
    ready.push({...task,day,end:day+task.days-1,delay:day-start,prev:[...new Set(deps.concat(share.map(t=>t.id)))]})
   }
   if(!ready.length)throw new Error('Dependency cycle')
   ready.sort((a,b)=>a.day-b.day||priorities.indexOf(a.priority)-priorities.indexOf(b.priority)||a.id-b.id)
   const t=ready[0];done.set(t.id,t);placed.push(t);todo.splice(todo.findIndex(q=>q.id===t.id),1)
  }
  const finish=Math.max(...placed.map(t=>t.end))
  for(const t of [...placed].reverse()){
   t.latest=Math.min(finish+1,...placed.filter(j=>j.prev.includes(t.id)).map(j=>j.latest))-t.days
   t.slack=t.latest-t.day
  }
  return {placed,finish,wait:sum(placed,t=>t.delay)}
 }
 const original=scale(init)
 function assess(s){
  const plan0=plan({jobs:init}),p=scale(s.jobs),
   pv=sum(plan0.result,t=>t.plan*Math.min(t.days,Math.max(0,4-t.day))/t.days),
   ev=sum(s.jobs,(t,i)=>init[i].plan*(t.state==='Done'?1:t.state==='Active'?.5:0)),
   ac=sum(s.jobs,t=>t.cost),index=(v,d)=>d?(v/d).toFixed(2):'—'
  const metrics='Day 3 • Planned value '+cash(pv)+' / Earned value '+cash(ev)+' / Actual cost '+cash(ac)+' / CPI '+index(ev,ac)+' / SPI '+index(ev,pv)
  const msg='36 work orders • Finish day '+p.finish+' vs. original day '+original.finish+' • '+p.wait+' task-days waiting • '+p.placed.filter(t=>!t.slack).length+' orders with no slack'
  const rows=p.placed.map(t=>['B'+(t.wave+1),jobs[t.i],t.owner,t.kit,'D'+t.day+'–'+t.end,t.delay+'d',t.slack+'d'])
  return {metrics,msg,rows}
 }
 function report(s){
  const {metrics,msg,rows}=assess(s)
  return box('Day 3 cost review · one release','<p><b>'+metrics+'</b></p><p class="fine">The original budget and schedule stay frozen. Planned value accrues evenly. Completed work earns its original budget, active work earns half, and other work earns zero. Cost and schedule performance indices divide earned value by actual cost and planned value respectively. Below 1 indicates a shortfall.</p>')+
    '<details><summary>Stress test · six releases using the same team</summary><p><b>'+msg+'</b></p><p>Start a new batch every two days. Each repeats the current work orders and priorities with one person per role and one of each kit. The first available slot wins. Break ties by priority, then batch. Zero slack means a delay would move the finish if that order stays fixed. This is a planning scenario with tentative slots for blocked work.</p>'+tbl(['Batch','Work order','Owner','Kit','Days','Wait','Slack'],rows)+'</details>'
 }


 function next(result){
  const blocked=result.filter(j=>j.state==='Blocked')
  return blocked.length?blocked.map(j=>`${jobs[j.i]} is blocked. ${j.owner} owns the next check.`).join(' ')+' Reconfirm affected dates at the next stand-up.':'No flagged blockers. Check handoffs with each owner before release.'
 }
 return {
  init:{jobs:init,n:jobs[1],changes:[]},label:'Export schedule and change log ↓',
  validate(s){if(!plan(s))return 'Dependency cycle rejected. The previous schedule is still in place.'},
  changed(s,k,prior){
   if(k==='n')return
   const [,i,col]=k.split('.')
   s.changes.unshift(`${jobs[i]} · ${col} changed from ${prior} to ${s.jobs[i][col]}`)
  },
  html(s){
   const {result,finish,wait,budget,actual}=plan(s),n=jobs.indexOf(s.n),a=s.jobs[n],k='jobs.'+n+'.'
   const deps=['None',...jobs.filter(v=>v!==s.n)]
   return stats([`Day ${finish}`,'Forecast finish'],[wait,'Task-days waiting'],[result.filter(j=>j.state==='Done').length+'/6','Complete'],[cash(budget-actual),'Unspent budget'])+
   duo(box('Resource schedule',result.map(j=>`<div class="gantt"><b>${jobs[j.i]}</b><span><i style="width:${j.days/finish*100}%;margin-left:${(j.day-1)/finish*100}%;background:${j.state==='Blocked'?'#a64326':'var(--dark)'}"></i></span><b>D${j.day}–${j.end}</b></div>`).join('')+flag(next(result),result.some(j=>j.state==='Blocked'))+`<p class="fine">The first ready task gets the shared resource. Priority breaks ties. Blocked tasks retain a tentative slot. The baseline assumes clearance by the start of that slot.</p>`),
    box('Edit a work order',row(select('n','Work order',jobs,s.n),select(k+'state','Status',states,a.state),select(k+'priority','Priority',priorities,a.priority),select(k+'owner','Owner',owners,a.owner),select(k+'after','Wait for',deps,a.after),select(k+'also','Also wait for',deps,a.also),select(k+'kit','Equipment',kits,a.kit),field(k+'days','Days',a.days,1,12),field(k+'plan','Planned $',a.plan),field(k+'cost','Spent $',a.cost))) )+
    tbl(['Work order','Owner','Resource','Status','Wait','Planned','Spent','Balance'],result.map(j=>[jobs[j.i],j.owner,j.kit,j.state,j.delay+'d',cash(j.plan),cash(j.cost),cash(j.plan-j.cost)]))+
    report(s)+`<p class="fine">Wait measures only resource contention after prerequisites. Try changing the browser test to urgent or removing the shared laptop from the workaround.</p><details><summary>Change log (${s.changes.length})</summary>${s.changes.map(x=>`<p>${esc(x)}</p>`).join('')||'No edits yet.'}</details>`
  },
  export(s){
   const {result,finish,wait,budget,actual}=plan(s)
   const review=assess(s)
   download('release-status.txt',['Release status | Planning simulation',`Finish day ${finish} • ${wait} task-days waiting • ${cash(actual)} spent of ${cash(budget)}`,next(result),'','Schedule and responsibilities','Release lead is accountable. Consult QA on test decisions. Inform support at every gate.',...result.map(j=>`D${j.day}–${j.end} | ${jobs[j.i]} | ${j.owner} | ${j.priority} | ${j.state} | ${j.kit} | Depends on ${j.deps.join(' + ')||'none'} | ${j.delay}d resource delay | Plan ${cash(j.plan)} | Spent ${cash(j.cost)}`),'','Meeting agenda','Resolve blocked work, confirm store version, inspect test output and agree on the next user update.','If review slips, maintain the web workaround. Obtain a user retest before closure.','','Change history • most recent first',...s.changes,'',review.metrics,'Budget earned: done 100%, active 50%, otherwise 0%. Original plan and costs form the baseline.','',review.msg,'Six planned batches, two days apart. Slots depend on clearance. Slack holds ordering fixed.','Batch | Order | Owner | Kit | Days | Wait | Slack',...review.rows.map(r=>r.join(' | '))].join('\n'))
  }
 }
};
