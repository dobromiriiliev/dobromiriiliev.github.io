window.study = function({stats,select,field,check,btn,tbl,box,row,duo,flag,sum,cash,download}){
 const names=['API clinic','ML workshop','Career panel','Demo lab'],rooms=['Studio','Hall','Lab'],caps=[65,110,45],speakers=['Developer A','Engineer B','Mentor C','Team D'],kits=['AV 1','AV 2','AV 3']
 const money=[['Campus dining',90,5],['Local caterer',35,6],['Boxed meals',0,7]]
 const hour=n=>`${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`
 const quote=(q,n)=>q[1]+q[2]*n
 function calculate(s){
  const warnings=[],n=sum(s.events,x=>x.count),actual=sum(s.events,x=>x.attended),budget=s.budget
  const vendor=money.find(v=>v[0]===s.vendor),cost=quote(vendor,n)+sum(s.events,e=>e.cost)
  s.events.forEach((e,i)=>{
   const name=names[i]
   if(e.count>caps[rooms.indexOf(e.room)])warnings.push(`${name} exceeds ${e.room} capacity by ${e.count-caps[rooms.indexOf(e.room)]}. Move rooms or cap entry.`)
   if(+e.start+e.length>1080)warnings.push(`${name} runs past 18:00. Confirm overtime with facilities.`)
   s.events.slice(0,i).forEach((other,j)=>{
    const gap=Math.max(+other.start-(+e.start+e.length),+e.start-(+other.start+other.length))
    if(gap>=0&&gap<s.buffer&&(e.room===other.room||e.kit===other.kit))
     warnings.push(names[j]+' and '+name+' have '+gap+' min to reset shared resources. Allow '+s.buffer+' min.')
    if(+other.start<+e.start+e.length&&+e.start<+other.start+other.length){
     const shared=['speaker','kit','room'].filter(k=>e[k]===other[k]).map(k=>e[k])
     if(shared.length)warnings.push(`${names[j]} and ${name} both need ${shared.join(', ')}. Change the assignment or time.`)
    }
   })
  })
  if(!s.approved)warnings.push('Budget lead must approve the selected catering quote.')
  if(cost>budget)warnings.push(`Forecast exceeds budget by ${cash(cost-budget)}. Request approval or reduce spend.`)
  return {warnings,n,actual,budget,cost,vendor}
 }
 const status=['Confirm speakers','Check AV and room access','Distribute final agenda','Reconcile receipts'],owners=['Program lead','Tech lead','Host','Finance']
 return {
  init:{buffer:15,events:names.map((_,i)=>({start:[780,810,870,900][i],length:60,room:rooms[[0,0,1,2][i]],speaker:speakers[i],kit:kits[[0,0,2,0][i]],count:[55,72,88,42][i],attended:[49,63,75,34][i],cost:[140,220,280,120][i]})),budget:2200,vendor:money[0][0],paid:2060,approved:false,done:[true,false,false,false]},
  label:'Download operations report ↓',
  validate(s,k){if(k.endsWith('.start')&&+k.split('.')[1]>=0&&s.events[+k.split('.')[1]].start%15)return 'Start on a quarter hour.'},
  changed(s,k){if(k==='vendor'||k.endsWith('.count'))s.approved=false},
  action(s,k){if(k==='resolve'){s.events[1].start=795;s.events[1].room='Hall';s.events[1].kit='AV 2';return 'Reserved the Hall and AV 2 at 13:15. Recheck outstanding items.'}},
  html(s){
   const {warnings,n,actual,budget,cost}=calculate(s)
   return stats([n,'Session registrations'],[cash(cost),'Forecast'],[cash(budget-cost),'Budget remaining'],[warnings.length,'Open issues'])+
    row(field('buffer','Reset time (minutes)',s.buffer,0,60,5),btn('resolve','Move ML to Hall + AV 2 at 13:15'))+
    tbl(['Session','Start','Minutes','Space','Presenter','Equipment','Seats','Fixed $'],s.events.map((e,i)=>{
     const k='events.'+i+'.',lab=t=>`<span class="sr">${names[i]} ${t}</span>`
     return [names[i],`<label>${lab('Start')}<select data-k="${k}start">${Array.from({length:32},(_,j)=>600+j*15).map(m=>`<option value="${m}" ${m==e.start?'selected':''}>${hour(m)}</option>`).join('')}</select></label>`,field(k+'length',names[i]+' duration',e.length,15,180,15),select(k+'room',lab('Room'),rooms,e.room),select(k+'speaker',lab('Speaker'),speakers,e.speaker),select(k+'kit',lab('AV'),kits,e.kit),field(k+'count',names[i]+' reservations',e.count,1,200),field(k+'cost',names[i]+' cost',e.cost)]
    }))+
    '<p class="fine">Room limits are Studio 65, Hall 110 and Lab 45. Seats count registrations per session. Fixed costs cover space and equipment. Scroll the schedule to edit assignments and costs.</p>'+
    (warnings.length?flag(warnings.join(' ')):flag('All scheduled resources are available. The catering quote fits the budget and has approval.',false))+
    duo(box('Procurement',row(select('vendor','Catering',money.map(q=>q[0]),s.vendor),field('budget','Budget ($)',s.budget,0,20000))+tbl(['Quote','Delivery','Per seat','Total'],money.map(q=>[q[0],cash(q[1]),cash(q[2]),cash(quote(q,n))]))+check('approved','Simulate budget approval',s.approved)),
     box('Handoffs',status.map((t,i)=>check('done.'+i,t+' · '+owners[i],s.done[i])).join('')+`<p>${s.done.filter(Boolean).length} of 4 complete. Refresh the quote after changing attendance.</p>`))+
    `<details><summary>Post-event review · ${actual} check-ins · ${cash(s.budget-s.paid)} remaining</summary>${row(...s.events.map((e,i)=>field('events.'+i+'.attended',names[i],e.attended,0,240)),field('paid','Actual spend ($)',s.paid,0,20000))}<p>${(100*actual/n).toFixed(1)}% attendance across sessions. ${actual?cash(s.paid/actual)+' per check-in.':''} Compare registration and attendance before placing the next order.</p></details>`
  },
  export(s){
   const {warnings,n,actual,cost}=calculate(s)
   download('event-review.txt',['Event operations | Simulation','Master schedule • reset time '+s.buffer+' min',...s.events.map((e,i)=>[names[i],hour(+e.start)+'–'+hour(+e.start+e.length),e.room,e.speaker,e.kit,e.count+' seats',cash(e.cost),e.attended+' attended'].join(' | ')),'','Open issues',...warnings,'','Procurement',...money.map(q=>q[0]+' '+cash(quote(q,n))),s.vendor+' • '+(s.approved?'approved':'pending'),`Budget ${cash(s.budget)} / Forecast ${cash(cost)} / Paid ${cash(s.paid)} / Remaining ${cash(s.budget-s.paid)}`,`${actual} check-ins for ${n} seats. Attendance ${(actual/n*100).toFixed(1)}%`,'','Actions',...status.map((t,i)=>(s.done[i]?'Done':'Due')+' • '+owners[i]+' • '+t),'Recheck room assignments and order quantities against attendance before rebooking.'].join('\n'))
  }
 }
};
