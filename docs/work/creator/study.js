window.study = function({stats,select,check,field,area,tbl,box,row,duo,flag,cash,pct,download}){
 const creators=[['Math tutor',850,'Explains a difficult step in a single take.','Check notation in the source clip.'],['Campus creator',620,'Shows the study routine between classes.','Verify the example with a subject reviewer.'],['Motion designer',1200,'Animates the moving grid and area.','Reserve an extra day for revisions.']]
 const rounds=['Concept · audience and disclosure','Rough cut · math and product accuracy','Final · captions, music and destination']
 const gates=['Creator contract and organic rights','Verify slider and lesson link','Audio clearance and disclosure','Paid placement rights']
 function calculate(s){
  const person=creators.find(v=>v[0]===s.person),fee=person[1],cost=fee+s.vendor+s.boost
  const needed=gates.filter((_,i)=>!s.gates[i]&&(i!==3||s.boost))
  const outstanding=[...needed,...rounds.filter((_,i)=>!s.rounds[i]),...cost>s.cap?['Budget approval']:[]]
  const calendar=[
   ['D1','Partnerships','Select '+s.person.toLowerCase()+', confirm one vertical video, usage and fee.'],
   ['D2','Creator','Review the source lesson and script in the creator’s own voice.'],
   ['D4','Product','Compare rough cut with the published lesson. Consolidate edits.'],
   ['D6','Social','Approve mobile captions, final audio, disclosures and landing page.'],
   [s.person==='Motion designer'?'D8':'D7','Growth',outstanding.length?'Hold until every open item clears.':'Schedule the approved cut and archive the URL.'],
   [s.person==='Motion designer'?'D9':'D8','Insights','Compare viewing and lesson starts after a full day.']]
  return {cost,fee,person,outstanding,calendar}
 }
 return {
  init:{person:'Math tutor',cap:1800,vendor:350,boost:400,rounds:[true,false,false],gates:[true,true,false,false],feedback:'Move the equation into the opening frame. Keep the creator’s original explanation.',visits:320,starts:48},
  label:'Export campaign brief ↓',
  validate(s,k,v,prior){
   if(s.starts>s.visits)return 'Lesson starts must fit within unique landing visits.'
   if(k.startsWith('rounds')&&v&&s.rounds.slice(0,+k.slice(-1)).includes(false))return 'Clear earlier review rounds first.'
  },
  changed(s,k){
   if(k==='boost')s.gates[3]=false
   if(k==='person'){s.rounds.fill(false);s.gates.fill(false);s.feedback=''}
   if(k.startsWith('rounds')&&!s.rounds[+k.slice(-1)])s.rounds.fill(false,+k.slice(-1))
  },
  html(s){
   const {cost,fee,person,outstanding,calendar}=calculate(s)
   return stats([cash(fee),'Creator fee'],[cash(cost),'Planned spend'],[cash(s.cap-cost),'Budget remaining'],[outstanding.length,'Open approvals'])+
   duo(box('Source the creator',row(select('person','Shortlist',creators.map(o=>o[0]),s.person),field('cap','Budget ($)',s.cap),field('vendor','Production ($)',s.vendor),field('boost','Boost ($)',s.boost))+`<p>${person[2]} ${person[3]}</p><p class="fine">Changing the creator clears approvals and comments. Model one US post, 30 days of organic use and a separate 14-day paid license if boosting.</p>`),
   box('Review the cut',rounds.map((t,i)=>check('rounds.'+i,t,s.rounds[i])).join('')+area('feedback','Consolidated feedback',s.feedback)))+
   duo(box('Release checklist',gates.map((t,i)=>check('gates.'+i,t,s.gates[i])).join('')+flag(outstanding.length?'Hold for '+outstanding.join(' · ')+'.':'Ready to schedule in this simulation.',!!outstanding.length)),
   box('Measure lesson starts',row(field('visits','Landing visits',s.visits,0,999999),field('starts','Visits with a start',s.starts,0,999999))+`<p><b>${pct(s.starts,s.visits)} lesson start rate</b></p><p class="fine">Example funnel only. Compare tagged visits with a first lesson start in the same 24-hour window. A single cut cannot establish incremental lift.</p>`))+
   tbl(['Day','Owner','Delivery calendar'],calendar)
  },
  export(s){
   const {cost,fee,person,outstanding,calendar}=calculate(s)
   download('campaign-plan.txt',['Same shape? Same area? | Proposed Visual Math campaign • all costs and funnel figures simulated','One 20-second vertical video for students. One US post, 30 days organic. '+(s.boost?'14 days paid use requires clearance.':'No paid placement.'),person[0]+' • '+person[2]+' '+person[3],`Budget ${cash(s.cap)} / Talent ${cash(fee)} / Production ${cash(s.vendor)} / Boost ${cash(s.boost)} / Total ${cash(cost)}`,...rounds.concat(gates).map((r,i)=>(s.rounds.concat(s.gates)[i]?'Cleared':'Unchecked')+' • '+r),'Feedback • '+s.feedback,...calendar.map(r=>r.join(' | ')),outstanding.length?'Hold for '+outstanding.join(', '):'Ready for scheduling',`${s.starts} starts / ${s.visits} visits • ${pct(s.starts,s.visits)}`,'Report average percentage viewed after 24 hours. Revisit the opening frame if viewers leave before the example.'].join('\n'))
  }
 }
};
