// With a unit slice direction (cos t, sin t), z = r² cos(2t).
// Use exactly zero for the diagonal to avoid floating-point noise.
export function profiles(deg,root=document){
  const labels=[];
  for(const [slice,sign] of [["a",1],["b",-1]]){
    const slope=deg===45 ? 0 : sign*Math.cos(2*deg*Math.PI/180);
    const label=slope===0?"Straight":slope>0?"Opens up":"Opens down";
    labels.push(slice.toUpperCase()+" "+label.toLowerCase());
    root.querySelector("#"+slice+"Text").textContent=label;
    root.querySelector("#"+slice+"Shape").setAttribute("d","M3 "+(22-18*slope)+" Q39 "+(22+54*slope)+" 75 "+(22-18*slope));
  }
  return labels;
}
