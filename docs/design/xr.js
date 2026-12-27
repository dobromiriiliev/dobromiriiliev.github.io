// Render both eyes from the runtime's poses. Only a click can start an XR session.
const vertexSource = `
attribute vec2 point;
uniform mat4 projection, view, placement;
varying vec3 position;
void main(){
  position=vec3(point.x, 0.70*(point.x*point.x-point.y*point.y), -point.y);
  gl_Position=projection*view*placement*vec4(position,1.0);
}`;
const fragmentSource = `
precision highp float;
varying vec3 position;
uniform float slice;
void main(){
  vec2 p=vec2(position.x,-position.z);
  vec2 q=mat2(cos(slice),-sin(slice),sin(slice),cos(slice))*p;
  vec2 lattice=abs(fract(p*16.0+0.5)-0.5);
  vec3 sea=mix(vec3(.1,.33,.74),vec3(.20,.95,.85),.5+position.y*.71);
  gl_FragColor=vec4(mix(sea*.38,sea,smoothstep(.012,.032,min(lattice.x,lattice.y))),1.);
  if(abs(q.y)<.018) gl_FragColor=vec4(1.,.86,.44,1.);
  if(abs(q.x)<.019 && fract(q.y*9.)<.76) gl_FragColor=vec4(1.,.41,.30,1.);
  if(length(q)<.027) gl_FragColor=vec4(1.);
}`;

export function renderer(gl){
  const program=gl.createProgram();
  for (const [kind,src] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]){
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,src);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const points=[];
  for(let i=-32;i<32;i++)for(let j=-32;j<32;j++){
    const x=i/32,y=j/32,u=(i+1)/32,v=(j+1)/32;
    points.push(x,y,u,y,u,v,x,y,u,v,x,v);
  }
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(program,"point");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const loc=n=>gl.getUniformLocation(program,n);
  const projection=loc("projection"),view=loc("view"),slice=loc("slice"),placement=loc("placement");
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.025,.075,.13,1);
  return {
    draw(pose,layer,degrees,model){
      gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(slice,degrees*Math.PI/180);
      gl.uniformMatrix4fv(placement,false,model);
      for(const eye of pose.views){
        const v=layer.getViewport(eye);
        gl.viewport(v.x,v.y,v.width,v.height);
        gl.uniformMatrix4fv(projection,false,eye.projectionMatrix);
        gl.uniformMatrix4fv(view,false,eye.transform.inverse.matrix);
        gl.drawArrays(gl.TRIANGLES,0,points.length/2);
      }
    },
    dispose(){gl.deleteBuffer(buffer);gl.deleteProgram(program)}
  };
}

// Fix the model relative to the initial horizontal look direction. Subsequent head
// movements change only the view matrix. Units in the local reference space are meters.
export function place(m){
  const yaw=Math.atan2(m[8],m[10]), s=Math.sin(yaw),c=Math.cos(yaw);
  return new Float32Array([.44*c,0,-.44*s,0, 0,.44,0,0, .44*s,0,.44*c,0,
    m[12]-1.12*s,m[13]-.24,m[14]-1.12*c,1]);
}
export function nextAngle(a){return a<45?45:a<90?90:0}
export async function setupVR(button,note,read,update){
  if(!navigator.xr || !window.isSecureContext) return;
  try{ if(!await navigator.xr.isSessionSupported("immersive-vr"))return; }catch{return}
  const message="Use Select to change the cut. Leave VR from the headset menu.";
  button.hidden=false;note.textContent=message;
  button.onclick=async()=>{
    button.disabled=true;
    let session,scene;
    try{
      session=await navigator.xr.requestSession("immersive-vr");
      session.addEventListener("end",()=>{
        scene?.dispose();
        button.disabled=false;note.textContent=message;
      },{once:true});
      const gl=document.createElement("canvas").getContext("webgl",{xrCompatible:true,alpha:false});
      if (!gl)throw new Error("No WebGL context");
      await gl.makeXRCompatible();
      const layer=new XRWebGLLayer(session,gl);
      session.updateRenderState({baseLayer:layer});
      const space=await session.requestReferenceSpace("local");
      scene=renderer(gl);
      let model;
      session.addEventListener("select",()=>update(nextAngle(read())));
      const frame=(now,xrFrame)=>{
        const pose=xrFrame.getViewerPose(space);
        if(pose){
          if(!model)model=place(pose.transform.matrix);
          scene.draw(pose,layer,read(),model);
        }
        session.requestAnimationFrame(frame);
      };
      session.requestAnimationFrame(frame);
    }catch{
      if(session)await session.end().catch(()=>{});
      note.textContent="VR could not start. Use the slider and rotation controls in the viewer above.";
      button.disabled=false;
    }
  };
}
