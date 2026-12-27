import {drawFeedback,feedbackState} from "./feedback.js";
// Render both eyes from the runtime's poses. Only a click can start an XR session.
const vertexSource = `
attribute vec2 point;
uniform mat4 projection, view, placement;
varying vec3 position;
uniform bool panel;
varying vec2 uv;
void main(){
  position=vec3(point.x, 0.70*(point.x*point.x-point.y*point.y), -point.y);
  uv=vec2(point.x*.5+.5,.5-point.y*.5);
  if(panel)position=vec3(.94*point.x,1.045+.2115*point.y,0.);
  gl_Position=projection*view*placement*vec4(position,1.0);
}`;
const fragmentSource = `
precision highp float;
varying vec3 position;
uniform bool panel;
varying vec2 uv;
uniform float slice;
uniform sampler2D display;
void main(){
  if(panel){gl_FragColor=texture2D(display,uv);return;}
  vec2 p=vec2(position.x,-position.z);
  vec2 q=mat2(cos(slice),-sin(slice),sin(slice),cos(slice))*p;
  vec2 grid=p*10.;
  vec2 lattice=abs(fract(grid+0.5)-0.5);
  #ifdef ANTIALIAS
    vec2 pixels=lattice/max(fwidth(grid),vec2(0.00001));
    float fade=1.-smoothstep(.2,.7,max(fwidth(grid.x),fwidth(grid.y)));
    float line=fade*(1.-smoothstep(.15,1.,min(pixels.x,pixels.y)));
  #else
    float line=1.-smoothstep(.009,.05,min(lattice.x,lattice.y));
  #endif
  vec3 sea=mix(vec3(.1,.33,.74),vec3(.20,.95,.85),.5+position.y*.71);
  gl_FragColor=vec4(mix(sea,sea*.36,line),1.);
  if(abs(q.y)<.018) gl_FragColor=vec4(1.,.86,.44,1.);
  if(abs(q.x)<.019 && fract(q.y*9.)<.76) gl_FragColor=vec4(1.,.41,.30,1.);
  if(length(q)<.027) gl_FragColor=vec4(1.);
}`;

export function renderer(gl){
  const program=gl.createProgram();
  const antialias=gl.getExtension("OES_standard_derivatives")
    ? "#extension GL_OES_standard_derivatives : enable\n#define ANTIALIAS\n" : "";
  for (const [kind,src] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,antialias+fragmentSource]]){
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
  const panel=loc("panel"), canvas=document.createElement("canvas");
  canvas.width=960;canvas.height=216;
  const texture=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,texture);
  for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
  for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
  gl.uniform1i(loc("display"),0);
  let previous='';
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(.025,.075,.13,1);
  return {
    draw(pose,layer,degrees,model,status="controller",panelModel=model){
      if(previous!==degrees+status){
        previous=degrees+status;drawFeedback(canvas,degrees,status);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(slice,degrees*Math.PI/180);
      for(const eye of pose.views){
        const v=layer.getViewport(eye);
        gl.viewport(v.x,v.y,v.width,v.height);
        gl.uniformMatrix4fv(projection,false,eye.projectionMatrix);
        gl.uniformMatrix4fv(view,false,eye.transform.inverse.matrix);
        gl.uniformMatrix4fv(placement,false,model);
        gl.uniform1i(panel,0);
        gl.drawArrays(gl.TRIANGLES,0,points.length/2);
        gl.uniformMatrix4fv(placement,false,panelModel);
        gl.uniform1i(panel,1);
        gl.drawArrays(gl.TRIANGLES,0,points.length/2);
      }
    },
    dispose(){gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program)}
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
// A tracked hand must open before it can trigger. The dead band filters jitter.
// Keep each hand independent. Clear stale samples after loss of tracking.
export function pinchTracker(releaseGap=35){
  const ready=new Set();
  const detect=function(hand,mm){
    if (!Number.isFinite(mm)) { ready.delete(hand); return false; }
    if (mm>=releaseGap) ready.add(hand);
    return mm<=18 && ready.delete(hand);
  };
  detect.armed=hand=>ready.has(hand);
  return detect;
}

export function sampleHands(inputs,frame,space,pinch,samples=[]){
  let advance=false;
  for (const input of inputs) {
    if (!input.hand || !frame.getJointPose) continue;
    const hand=input.hand;
    const tip=name=>{
      const joint=hand.get(name);
      return joint && frame.getJointPose(joint,space)?.transform.position;
    };
    const a=tip("thumb-tip"),b=tip("index-finger-tip");
    const distance=a&&b ? 1000*Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z) : NaN;
    if (pinch(input,distance)) advance=true;
    samples.push({mm:distance,armed:pinch.armed(input)});
  }
  return advance;
}

export async function setupVR(button,note,read,update){
  if(!navigator.xr || !window.isSecureContext) return;
  try{ if(!await navigator.xr.isSessionSupported("immersive-vr"))return; }catch{return}
  const message="Press Select or open your hand and pinch your thumb and index finger to change the cut. Leave VR from the headset menu.";
  button.hidden=false;note.textContent=message;
  button.onclick=async()=>{
    button.disabled=true;
    let session,scene;
    try{
      session=await navigator.xr.requestSession("immersive-vr",{optionalFeatures:["hand-tracking"]});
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
      const pinch=pinchTracker(),feedback=feedbackState();
      let selected=false;
      session.addEventListener("inputsourceschange",e=>{
        for(const input of e.removed)pinch(input,NaN);
      });
      // Some browsers emit select for a pinch as well. Count the gesture just once.
      session.addEventListener("select",e=>{
        if(!e.inputSource.hand){selected=true;update(nextAngle(read()))}
      });
      const frame=(now,xrFrame)=>{
        const pose=xrFrame.getViewerPose(space);
        if(pose){
          if(!model)model=place(pose.transform.matrix);
          const samples=[];
          const fired=sampleHands(session.inputSources,xrFrame,space,pinch,samples);
          if(fired&&!selected)update(nextAngle(read()));
          const status=feedback(now,samples,fired||selected,Array.from(session.inputSources).some(i=>!i.hand));
          selected=false;
          scene.draw(pose,layer,read(),model,status);
        }else{
          for(const input of session.inputSources) if(input.hand)pinch(input,NaN);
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
