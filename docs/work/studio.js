"use strict";
const id = document.body.dataset.page;
const view = document.getElementById('view');
const range = document.querySelector('input[type=range]');
let choice=0, report='';
const fmt=n=>n.toLocaleString('en-US');
const cash=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0});
const pct=(n,d)=>(100*n/d).toFixed(2)+'%';
const line=t=>'<p class="fine">'+t+'</p>';
const counts=fields=>'<div class="result">'+fields.map(([a,b])=>'<span><strong>'+a+'</strong>'+b+'</span>').join('')+'</div>';
const exportButton=t=>'<button type="button" class="download">'+t+' ↓</button>';
const paired=(key,x,y)=>'<div class="row"><span>'+key+'</span><b>'+x+'</b><span>'+y+'</span></div>';
const panels={
  ai(){
    const [prior,now,label,caption]=[
      [1347899,1321957,'v0.11 with filter','Both releases use the same excerpt filter. Repeated numbers and partial rows can be shortened without losing the values that changed.'],
      [1847933,1321957,'Neither tool, estimated','This includes the excerpt filter and the harness together. The baseline estimates the original amount of text before either tool.'],
      [1581996,1561517,'v0.11 after resets','Clearing history at all 17 compactions reduces reuse. This is a replay of the same workload and should never be added to the session totals.']
    ][choice];
    const bar=(name,n,cls)=>'<div class="leg"><span>'+name+'</span><b>'+fmt(n)+'</b></div><div class="track '+cls+'"><i style="width:'+100*n/prior+'%"></i></div>';
    return counts([[fmt(prior-now),'fewer displayed tokens'],[pct(prior-now,prior),'reduction']])+bar(label,prior,'subtle')+bar('v0.12 with filter',now,'')+line(caption);
  },
  analytics(){
    const steps=[['Shorter references',5594],['More history',1628],['Shorter matches',3870],['Phrase ranking',3486],['Number patterns',4766],['Partial rows',6099],['Phrase retry',499]];
    const groups=[['Matching',14735],['References',5594],['Phrases',3985],['History',1628]];
    const list=choice?steps:groups, max=Math.max(...list.map(e=>e[1]));
    return counts([['25,942','fewer displayed tokens'],choice?['6,099','largest step']:['56.8%','from matching']])+
      list.map(([k,v])=>'<div class="row"><span>'+k+'</span><div class="rail"><i style="width:'+v/max*100+'%"></i></div><b>'+fmt(v)+'</b></div>').join('')+
      line(choice?'The bars follow the order of the replay. Each change builds on the previous ones.':'Savings against v0.11, grouped by mechanism. Switch to individual steps to see what went into each group.');
  },
  operations(n){
    const delay=[0,20,45][choice],start=14*60;
    const at=m=>{const t=m+start;return (Math.floor(t/60)-12)+':'+String(t%60).padStart(2,'0')+' pm'};
    const times=delay===0?[[0,40,'Guest talk'],[40,70,'Workshop'],[70,90,'Q&A']]:
        [[0,30,'Workshop'],...(delay>30?[[30,delay,'Facilitated discussion']]:[]),[Math.max(30,delay),Math.max(30,delay)+40,'Guest talk'],[Math.max(30,delay)+40,Math.max(30,delay)+60,'Q&A']];
    const end=times[times.length-1][1],total=255+4.5*n,unused=600-total;
    const action=(end>90?'Room lead to confirm a '+(end-90)+'-minute extension or shorten Q&A.':'Room lead to confirm the 3:30 pm finish.')+' '+(unused<0?'Budget lead to clear a '+cash(-unused)+' overrun before ordering.':'Budget lead to confirm the catering count.');
    report=['Event run sheet | Illustrative scenario','Speaker delay '+delay+' min. Headcount '+n+'. All times local.',...times.map(([a,b,k])=>at(a)+' – '+at(b)+'   '+k),'','Budget $600. Room $180. Equipment $75. Catering '+cash(4.5*n)+'. Total '+cash(total)+'. Balance '+cash(unused)+'.',action,'Moderator to confirm the new order with the speaker and announce it to attendees.','Closeout: compare receipts with the estimate and log any schedule change.'].join('\n');
    return counts([[cash(total),'of $600 planned'],[cash(Math.abs(unused)),unused<0?'over budget':'remaining'],[at(end),'finish']])+times.map(([a,b,k])=>paired(k,at(a),(b-a)+' min')).join('')+line(action)+exportButton('Save run sheet');
  },
  projects(n){
    const finish=Math.max(4,n+1);
    const tasks=[['Web reply',0,1,'Support','Report received'],['Submit fix',0,1,'Engineering','Correction ready'],['Store review',1,n,'Store reviewer','Submission'],['Browser QA',1,3,'Test lead','Candidate build'],['Final check',finish,1,'Release lead','Store approval and QA']];
    const week=tasks.map(([k,start,dur])=>k+' — '+(start+dur<=7?'planned complete':start>=7?'pending':'in progress'));
    const note=finish+1>7?'Store approval or final verification extends beyond week one. Keep the web workaround visible.':'Verification fits in week one if both checks pass. Confirm the public build before announcing a fix.';
    report=['Dobi Atlas | Illustrative release plan','Day 1 is the start of the exercise. Durations are planning assumptions.','',
      'Timeline and dependencies',...tasks.map(([k,start,dur,who,dep])=>'Day '+(start+1)+(dur===1?'':' to '+(start+dur))+'   '+k+' | '+who+' | Requires '+dep),
      '','Week one forecast, end of day 7',...week,note,'',
      'Responsibility matrix | Responsible / Accountable / Consulted / Informed',
      'Reply | Support / Support lead / Engineering / Student',
      'Submission | Engineering / Release lead / Test lead / Support',
      'External approval | Store reviewer / Store reviewer / Engineering / Release lead',
      'Browser QA | Test lead / Release lead / Engineering / Support',
      'Final check | Release lead / Release lead / Test lead / Support',
      '','Risk register','Approval missed by day 6 | Release lead | Reforecast and keep web option visible.',
      'Unreadable sample PDF | Test lead | Log browser and build, reopen and withhold closure.',
      'Incorrect section links | Support | Fall back to the source and file a separate issue.',
      '','Retrospective','Record the first failing step and actual wait time. Did students have a usable fallback throughout? What should be in the next release checklist?'].join('\n');
    return counts([['Day '+(finish+1),'final verification'],[n>3?'Store review':n<3?'Browser QA':'Both paths','critical path']])+tasks.map(([k,start,dur])=>'<div class="barrow"><span>'+k+'</span><div class="days"><i style="margin-left:'+start/10*100+'%;width:'+dur/10*100+'%"></i></div><b>D'+(start+1)+(dur>1?'–'+(start+dur):'')+'</b></div>').join('')+line(note)+exportButton('Save project plan');
  },
  support(){
    const cases=[
      ['A linked PDF opens, but I can’t read the text in the extension.','Defect · reply and investigate','Check extension build and browser. Try an accessible test PDF in the extension and compare with the web version.','Thanks for testing this. The web version can read linked PDFs while the extension update is under review. If it still fails, which browser and version are you using?','Awaiting a retest. Support owns the next reply.'],
      ['Can I use this on Firefox?','Compatibility request','Check the supported browser list before treating this as an installation failure.','The version I shared here was built for Chromium. I’ve recorded your request for Firefox support.','Log interest with the product owner. No launch date promised.'],
      ['Could the map link directly to numbered textbook sections?','Feature request','Check the syllabus for an explicit unit number and a matching source. Never infer a missing section.','That would make the map easier to check. Which section would you want to reach first?','Design to test source links on a populated course and a sparse course.'],
      ['A classmate’s private file may be visible to me.','Privacy risk · escalate immediately','Do not solicit files or screenshots in public. Alert the incident owner, preserve only necessary metadata and use the approved private channel.','Please avoid posting any files or identifying details here. I’m escalating this for a private review.','Incident lead to confirm scope and next update. Do not claim a breach or resolution.']
    ];
    const [issue,label,why,reply,next]=cases[choice],scope=choice===3?'Fictional scenario':'Paraphrased public feedback';
    report=[scope,issue,'Classification: '+label,'Reproduction or review: '+why,'Draft reply: '+reply,'Next step: '+next,'No message was sent.'].join('\n\n');
    return '<span class="stamp">'+scope+'</span><blockquote>'+issue+'</blockquote><b>'+label+'</b>'+line(why)+'<p><b>Example reply</b><br>'+reply+'</p>'+line(next)+exportButton('Save handoff');
  },
  creator(n){
    const cuts=[['A',210,24,71],['B',104,25,85],['C',193,26,80],['D',95,24,87],['E',320,16,89],['F',160,25,80]];
    const eligible=cuts.filter(([,v,h])=>v>=n&&h>=24),peak=Math.max(...eligible.map(r=>r[3]));
    const best=eligible.filter(r=>r[3]===peak).map(r=>r[0]);
    const decision=best.length>1?'Review '+best.join(' and '):best.length?'Review cut '+best[0]:'Wait for data';
    const reason=eligible.length===0?'No cut meets both thresholds.':eligible.length===1?'Only one cut qualifies. Wait for a second comparison.':best.length>1?'The leading edits are tied. Inspect their retention curves before choosing.':'Inspect the leading cut for a moment to test again. The samples have different audiences.';
    report=['Visual Math sample edit review | Synthetic data','Eligibility: at least 24 hours and '+n+' views.',...cuts.map(([k,v,h,p])=>k+'  '+v+' views  '+h+' hours  '+p+'% viewed  '+(v>=n&&h>=24?'eligible':'hold')),decision,reason].join('\n');
    return '<div class="leg"><b>Cut · views · age</b><b>Avg. viewed · status</b></div>'+cuts.map(([k,v,h,p])=>paired('Cut '+k+' · '+v+' views · '+h+'h',p+'%',v>=n&&h>=24?'Eligible':'On hold')).join('')+'<p><b>'+decision+'</b></p>'+line(reason)+exportButton('Save edit review');
  }
};
function redraw(){
  if(range)document.querySelector('output').textContent=range.value;
  view.innerHTML=panels[id](range?Number(range.value):null);
}
document.querySelectorAll('[data-choice]').forEach(btn=>btn.addEventListener('click',()=>{
  document.querySelectorAll('[data-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
  choice=Number(btn.dataset.choice);
  redraw();
}));
if(range)range.addEventListener('input',redraw);
view.addEventListener('click',e=>{
  if(!e.target.matches('.download'))return;
  const link=document.createElement('a');
  link.download='Dobromir-Iliev-'+id+'.html';
  link.href=URL.createObjectURL(new Blob([printable(report)],{type:'text/html;charset=utf-8'}));
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),5000);
});
redraw();

// Only fixed case data and bounded numeric input are used in the report.
function printable(text){
  const rows=text.split('\n');
  const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const head=esc(rows.shift()),mark=rows.indexOf('Timeline and dependencies');
  const lines=rows.map((s,i)=>{
    if(!s)return '';
    if(id==='projects' && rows[i-1]==='')return '<h2>'+esc(s)+'</h2>';
    if(id==='projects' && i>mark && i<=mark+5)return '<label><input type="checkbox">'+esc(s)+'</label>';
    if(id==='operations' && (s.includes(' pm') && s.includes('–')))return '<label><input type="checkbox">'+esc(s)+'</label>';
    if(s.includes(' | '))return '<div class="cells">'+s.split(' | ').map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>';
    return '<p>'+esc(s)+'</p>';
  });
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+head+'</title><style>body{margin:32px auto;padding:0 20px;max-width:850px;font:16px/1.5 Arial;color:#142b42}h1{font:normal 34px Georgia;border-top:4px solid #206768;padding-top:14px}h2{font:600 18px Arial;color:#14605f;margin:24px 0 6px}p{margin:8px 0}label,.cells{display:block;border-bottom:1px solid #c5d3dd;padding:8px 0}input{margin-right:12px;accent-color:#15666a}label:has(:checked){background:#edf6f3;color:#285d54}.cells{display:grid;grid-auto-columns:1fr;grid-auto-flow:column;gap:12px}small{color:#57697a}textarea{display:block;width:96%;padding:12px;min-height:100px;font:inherit;margin-top:10px;border:1px solid #708b9e}@media(max-width:610px){.cells{display:block}.cells span{display:block}.cells span:first-child{font-weight:bold}}@media print{body{font-size:10pt;margin:0}h1{font-size:20pt}h2{font-size:12pt;break-after:avoid}label,.cells{padding:3px 0;break-inside:avoid}textarea{min-height:50px}small{display:none}}</style><body><small>DOBROMIR ILIEV &nbsp; / &nbsp; PORTFOLIO EXERCISE</small><h1>'+head+'</h1>'+lines.join('')+'<h2>Review notes</h2><small>Changes last until this page closes. Print to PDF to keep your edits.</small><textarea aria-label="Review notes"></textarea></body></html>';
}
