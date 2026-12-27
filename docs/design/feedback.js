// The same model-relative panel is used for the flat preview and both XR views.
export function drawFeedback(canvas,degrees,status) {
  const c=canvas.getContext("2d"), angle=Number(degrees);
  c.fillStyle="#102d44";c.fillRect(0,0,960,216);
  c.lineCap="round";c.textAlign="left";c.fillStyle="#fff";
  c.font="bold 66px Arial";c.fillText(angle+"°",30,82);
  c.font="bold 30px Arial";c.fillStyle="#c0d9eb";c.fillText("CUT",32,121);
  const factor=angle===45?0:Math.cos(angle*Math.PI/90);
  for(let i=0;i<2;i++){
    const k=factor*(i?-1:1),x=185+i*385;
    c.beginPath();c.strokeStyle="#50758c";c.lineWidth=2;c.moveTo(x,76);c.lineTo(x+126,76);c.stroke();
    c.beginPath();c.lineWidth=7;c.strokeStyle=i?"#ff967d":"#ffda88";
    if(i)c.setLineDash([12,10]);
    c.moveTo(x,76-35*k);c.quadraticCurveTo(x+63,76+105*k,x+126,76-35*k);
    c.stroke();c.setLineDash([]);c.font="bold 30px Arial";c.fillStyle=c.strokeStyle;
    c.fillText("SLICE "+(i?"B":"A"),x+146,59);
    c.font="bold 34px Arial";c.fillStyle="#ffffff";
    c.fillText(k===0?"Straight":k>0?"Opens up":"Opens down",x+146,106)
  }
  c.fillStyle=status==='lost'?"#ffda88":"#9ff3e4";
  c.fillRect(0,146,960,70);c.fillStyle="#112c42";c.font="bold 35px Arial";
  const message=({ready:"Ready to pinch",open:"Open your fingers for the next cut",cut:"Cut changed",lost:"Tracking lost · Bring your hand into view",controller:"Press Select to change the cut"})[status];
  c.fillText(message,30,193);canvas.setAttribute('aria-label',angle+' degrees. '+message);
}
// Separate the visual state from pose sampling so a lost hand never triggers a cut.
export function feedbackState() {
  let lastCut=-Infinity, handSeen=false;
  return function(time,samples,accepted,hasController=false) {
    if(accepted)lastCut=time;
    if(samples.length)handSeen=true;
    if(!samples.some(s=>Number.isFinite(s.mm)) && handSeen && !hasController)return 'lost';
    if(time-lastCut<550)return 'cut';
    if(samples.some(s=>s.armed))return 'ready';
    if(samples.some(s=>Number.isFinite(s.mm)))return 'open';
    return 'controller';
  }
}
