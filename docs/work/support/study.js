window.study = function({stats,select,check,area,tbl,box,row,duo,flag,btn,sum,download,esc}){
 const scenarios=[
 ['Export','My saved PNG is blank after I switch to dark mode. I can repeat it.',2,'Ask for the build, steps and a non-sensitive sample.'],
 ['Privacy','I can open another account’s draft from the shared link.',1,'Potential data exposure. Route privately to incident response immediately.'],
 ['Suggestion','A compare view would help me choose between outputs.',3,'Log a feature request without outreach.'],
 ['Press','We are preparing a story about an alleged safety failure. Can you comment?',1,'Damaging press claim. Escalate to communications.'],
 ['Generation','The same prompt now times out. It works on the smaller model.',2,'Collect the model, safe prompt, settings and time of failure.'],
 ['Feedback','I like the new keyboard shortcuts.',3,'Log product sentiment.'],
 ['Executive','I tagged the CEO about this accessibility issue.',1,'An executive tag triggers immediate escalation.'],
 ['Access','On mobile I still see a blank page after signing in.',2,'Get the browser version and a redacted reproduction.'],
 ['Discussion','Is anyone else collecting example prompts for a tutorial?',3,'Community conversation. Save as signal.'],
 ['Misinformation','A known false claim about all private drafts becoming public is spreading.',1,'Confirmed misinformation in this scenario. Notify communications and on-call.'],
 ['Rendering','The preview cuts off the last line at 200% zoom.',2,'Ask for dimensions, zoom level and accessible text settings.'],
 ['Feedback','The old toolbar was easier to navigate.',3,'Track design feedback. No individual issue to reproduce.']
 ]
 const queues=['Comms + on-call','Product support','Signal store'],tiers=['Choose','1 · Escalate','2 · Investigate','3 · Log'],steps=['Open','Waiting for repro','Bug filed','Awaiting review','Resolved'],ids=i=>'M'+String(i+1).padStart(3,'0')
 const cases=Array.from({length:120},(_,i)=>{
  const [category,text,tier,why]=scenarios[(i*7+Math.floor(i/12))%12]
  return {category,text,tier,why,age:29-(i%10)*3,history:['New account','Regular contributor','Known amplifier','Community member','Verified journalist'][Math.floor(i/12)%5],followers:(i*2713+203)%39000,device:['Web','iOS','Android','Desktop','Tablet'][Math.floor(i/12)%5],trending:i%7===1}
 })
 const entry=()=>({tier:'Choose',reason:'',repro:'',reply:'',status:'Open',watch:false,bug:'',log:null})
 const visible=s=>cases.map((c,i)=>i).filter(i=>cases[i].age+s.clock>=0)
 const next=s=>visible(s).find(i=>!s.records[i].log)
 const current=s=>Number(s.id.slice(1))-1
 const renderResults=s=>s.records.flatMap((r,i)=>r.log?[{...r,i,...cases[i]}]:[])
 return {
  init:{id:ids(0),clock:0,records:cases.map(entry)},label:'Download shift handoff ↓',
  action(s,k){
   const i=current(s),r=s.records[i]
   if(k.startsWith('go')){s.id=ids(Number(k.slice(2)));return}
   if(k==='advance'){s.clock+=2;return 'Scenario clock advanced two minutes.'}
   if(k==='next'){const n=next(s);if(n===undefined)return 'All cases have a first pass.';s.id=ids(n);return}
   if(k==='log'){
    if(r.tier==='Choose'||!r.reason.trim())return 'Select a tier and document the reason first.'
    const tier=tiers.indexOf(r.tier)
    r.log={tier,reason:r.reason,age:cases[i].age+s.clock,owner:queues[tier-1],match:tier===cases[i].tier}
    r.status=tier===1?'Awaiting review':tier===2?'Waiting for repro':'Resolved'
    return 'First decision recorded locally. No message was sent.'
   }
  },
  html(s){
   const i=current(s),c=cases[i],r=s.records[i],k='records.'+i+'.',result=renderResults(s)
   const late=sum(cases,(v,j)=>+(s.records[j].log===null&&v.age+s.clock>30)),correct=result.filter(x=>x.log.match).length
   const elapsed=c.age+s.clock
   const scored=r.log?flag(`${r.log.match?'Matches the practice key.':'Review this decision.'} Expected tier ${c.tier}. ${c.why} First pass at ${r.log.age} min. Assigned to ${r.log.owner}.`,!r.log.match):''
   return stats([120-result.length,'Awaiting first pass'],[late,'Over 30 min unclassified'],[result.length?`${correct}/${result.length}`:'—','First-pass matches'],[result.filter(x=>x.log.age<=30).length,'Classified in time'])+
    row(select('id','Mention',visible(s).map(ids),s.id),btn('next','Next unclassified'),btn('advance','+2 min sweep'),`<b>Shift clock +${s.clock} min</b>`)+
    duo(box('Incoming mention',`<p class="fine">${s.id} · ${c.history} · ${c.followers.toLocaleString('en-US')} followers</p><blockquote>${c.text}</blockquote><p>${r.log?'Classified at '+r.log.age+' min':elapsed+' min since post · '+(elapsed>30?'Late':(30-elapsed)+' min left')}</p><p class="fine">Handle safety, damaging press, misinformation and executive mentions immediately. Investigate specific defects. Log general feedback. Popularity alone never determines the tier.</p>`),
     box('Live decision',r.log?`<p><b>${tiers[r.log.tier]}</b> · ${esc(r.log.reason)}</p>${scored}${select(k+'status','Current status',steps,r.status)}`:row(select(k+'tier','First-pass tier',tiers,r.tier))+area(k+'reason','Which rule applies?',r.reason)+btn('log','Record decision','primary')))+
    (r.log?`<div class="cell"><h3>Follow-through · ${c.category}</h3>${check(k+'watch','Flag for a maturity review',r.watch)}<p class="fine">Simulated later signal · ${c.trending?'Activity is rising. Reassess the risk.':'No unusual acceleration.'}</p>${r.log.tier===2?duo(area(k+'repro','Reproduction • model, settings, steps, result',r.repro),area(k+'reply','Draft response • do not request private material',r.reply)):''}${area(k+'bug','Issue reference, next owner and resolution notes',r.bug)}</div>`:'')+
    (result.length?tbl(['Case','Theme','First tier','Owner','Status','First pass','Review'],result.map(e=>[btn('go'+e.i,ids(e.i)),e.category,e.log.tier,e.log.owner,e.status,e.log.age+'m',e.watch?'Revisit':'—'])):'')+
    '<p class="fine">Training exercise with 12 scenarios across 120 mentions. The two-minute clock advances manually. Account context varies, while the simplified answer key scores the content rule only. Every decision stays local. Use fictional details.</p>'
  },
  export(s){
   const rows=renderResults(s)
   const themes=[...new Set(rows.map(x=>x.category))]
   download('triage-handoff.txt',['Fictional support shift | No messages sent',`Elapsed ${s.clock} min • ${rows.length} first passes • ${120-rows.length} unclassified • ${rows.filter(x=>x.log.match).length} match the key`,'Themes',...themes.map(t=>t+' '+rows.filter(x=>x.category===t).length),'','Handoffs',...rows.map(x=>[ids(x.i),x.category,'tier '+x.log.tier,'live pass',x.log.age+' min',x.log.owner,x.log.reason,x.status,x.watch?'maturity review':'',x.repro,x.reply,x.bug].join(' | ')),'','Pending first pass',...visible(s).filter(i=>!s.records[i].log).map(i=>ids(i)+' • '+(cases[i].age+s.clock)+' min')].join('\n'))
  }
 }
};
