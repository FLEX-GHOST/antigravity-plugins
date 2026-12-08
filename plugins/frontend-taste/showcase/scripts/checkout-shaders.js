export const FULLSCREEN_VS = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

export const CARD_FS = `precision highp float;
uniform vec2 uRes;uniform float uDpr,uTime,uLevel,uSlope,uWave,uR,uBub,uOk;
uniform vec2 uTilt;uniform vec3 uA,uB,uW;uniform vec4 uRip[4];
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float caus(vec2 p,float t){vec2 q=p;float c=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.1+t),cos(q.x*1.3-t*.7))*.6;c+=1./(1.+16.*abs(sin(q.x)*sin(q.y)));}return c/3.;}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float surfY(float x){
  float rip=0.;for(int i=0;i<4;i++){vec4 R=uRip[i];if(R.w>0.){float dx=abs(x-R.x)-R.z*240.;rip+=R.w*exp(-R.z*1.8)*sin(dx*.13)*exp(-dx*dx/700.);}}
  return uRes.y*(1.-uLevel)+uSlope*(x-uRes.x*.5)+uWave*sin(x*.045+uTime*2.6)+(.9+uWave*.25)*sin(x*.11-uTime*1.7)+rip*4.;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
  vec2 c=uRes*.5;float d=sdRB(p-c,c-.5,uR);float m=smoothstep(.8,-.8,d);
  if(m<=0.){gl_FragColor=vec4(0.);return;}
  vec2 uv=p/uRes;
  vec3 col=mix(uA,uB,clamp(uv.y*.75+uv.x*.4,0.,1.));
  vec2 q=(uv-vec2(.22-uTilt.x*.3,.15-uTilt.y*.3))*vec2(1.5,2.3);
  col+=.16*exp(-dot(q,q)*2.5);
  float s=surfY(p.x);float sd=p.y-s;float under=smoothstep(-.8,.8,sd);float depth=clamp(sd/uRes.y,0.,1.);
  vec3 wc=mix(uW,uW*vec3(.35,.6,.85),depth*1.3);
  if(under>.001){
    float cs=caus(p*.042+vec2(uSlope*3.,uTime*.05),uTime*.9);
    wc+=vec3(.8,.96,1.)*smoothstep(.55,1.,cs)*.38*(1.-depth*.7);
    if(uBub>.001&&sd>0.){
      float bub=0.;
      for(int i=0;i<7;i++){
        float fi=float(i);float bx=uRes.x*(.1+.8*hash(vec2(fi,3.1)));float sp=30.+40.*hash(vec2(fi,7.7));
        float by=uRes.y-mod(uTime*sp+hash(vec2(fi,1.3))*uRes.y,uRes.y*1.2);float br=1.2+2.2*hash(vec2(fi,9.1));
        float bd=length(p-vec2(bx+sin(uTime*2.+fi)*3.,by))-br;
        bub+=(smoothstep(.8,-.8,bd)*.25+smoothstep(.8,0.,abs(bd))*.5)*step(s+br,by);
      }
      wc+=vec3(1.)*bub*uBub;
    }
  }
  col=mix(col,mix(col,wc,.74),under);
  col+=vec3(1.)*(exp(-pow(sd+1.,2.)/2.)*.75+exp(-pow(sd-3.5,2.)/12.)*.14);
  col=mix(col,col+vec3(-.02,.06,.03),uOk);
  float ang=dot(uv-.5,normalize(vec2(1.,.55)))+uTilt.x*.32-uTilt.y*.22;
  vec3 irid=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+ang*1.7+uTime*.03));
  col+=mix(vec3(1.),irid,.5)*(exp(-pow((ang-.06)/.07,2.))*.2+exp(-pow((ang+.3)/.025,2.))*.1);
  col=mix(col,mix(vec3(1.),irid,.65),smoothstep(-7.,0.,d)*.16);
  col+=smoothstep(-1.6,0.,d)*.35*(.35+.65*(1.-uv.y));
  col+=(hash(p+fract(uTime))-.5)*.014;
  gl_FragColor=vec4(col*m,m);
}`;

export const PANEL_FS = `precision highp float;
uniform vec2 uRes;uniform float uDpr,uTime,uCardR,uDark,uAmb,uBlue,uHasRip;
uniform vec4 uCard,uBox[2],uSat[4],uRip[6];uniform float uBoxR[2];uniform vec3 uMouse,uFront;
float sdRB(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float dropD(vec2 p){
  float d=1e4;
  for(int i=0;i<2;i++){vec4 B=uBox[i];if(B.z>.5){vec2 q=p;if(i==0&&uFront.y>.005){float f=exp(-pow(q.x-uFront.x,2.)/200.);q.x+=f*uFront.y*(sin(q.y*.2+uTime*7.)+.5*sin(q.y*.37-uTime*5.));}d=smin(d,sdRB(q-B.xy,B.zw,uBoxR[i]),12.);}}
  for(int i=0;i<4;i++){vec4 S=uSat[i];if(S.z>.5)d=smin(d,length(p-S.xy)-S.z,12.);}
  return d;
}
float cardD(vec2 p){vec2 h=uCard.zw*.5;return sdRB(p-uCard.xy-h,h,uCardR);}
float lens(float d,float w){float t=clamp(-d/w,0.,1.);return sqrt(1.-(1.-t)*(1.-t));}
float waves(vec2 p){
  float w=0.;
  if(uHasRip>.5){for(int i=0;i<6;i++){vec4 R=uRip[i];if(R.w>0.){float x=length(p-R.xy)-R.z*240.;w+=R.w*exp(-R.z*1.7)*sin(x*.3)*exp(-x*x/700.);}}}
  if(uMouse.z>.005){vec2 m=p-uMouse.xy;w+=uMouse.z*3.6*exp(-dot(m,m)/1400.);}
  return w+uAmb*(sin(p.x*.04+p.y*.02+uTime*1.1)*.45+sin(p.x*.11-uTime*.8+p.y*.13)*.25);
}
float H(vec2 p){float dc=cardD(p);return lens(dc,18.)*2.4+lens(dropD(p),11.)*7.5+waves(p)*smoothstep(0.,9.,-dc);}
float caus(vec2 p,float t){vec2 q=p;float c=0.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.1+t),cos(q.x*1.3-t*.7))*.6;c+=1./(1.+16.*abs(sin(q.x)*sin(q.y)));}return c/3.;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y*uDpr-gl_FragCoord.y)/uDpr;
  float dp=cardD(p);if(dp>16.){gl_FragColor=vec4(0.);return;}
  float dd=dropD(p);float h0=H(p);
  vec3 n=normalize(vec3(h0-H(p+vec2(1.,0.)),h0-H(p+vec2(0.,1.)),1.));
  vec3 V=vec3(0.,0.,1.);
  float spec=pow(max(dot(reflect(-normalize(vec3(-.45,-.8,.85)),n),V),0.),70.);
  float spec2=pow(max(dot(reflect(-normalize(vec3(.6,.75,.7)),n),V),0.),22.)*.3;
  float fres=clamp((1.-n.z)*4.,0.,1.);
  vec3 irid=.5+.5*cos(6.2831*(vec3(0.,.33,.67)+fres*.85+p.x*.0028+p.y*.0015+uTime*.035));
  float pm=smoothstep(1.,-1.,dp);float dm=smoothstep(1.,-1.,dd)*smoothstep(1.,-2.,dp);
  float sh=(pm>.001&&dm<.999)?smoothstep(9.,-9.,dropD(p-vec2(0.,5.)))*(1.-dm)*pm*(.11+.07*uDark+.08*uBlue):0.;
  vec3 c=vec3(0.,.14,.36)*sh;float a=sh;
  float pa=clamp(pm*(fres*.5+spec*.9+spec2),0.,1.);
  c=mix(vec3(1.),irid,.5*fres)*pa+c*(1.-pa);a=pa+a*(1.-pa);
  if(dm>.001){
    float th=lens(dd,11.);
    float cs=caus((p+n.xy*th*18.)*.085,uTime*.9);
    float body=.5+.5*clamp(-n.y*3.,-1.,1.);
    float da=dm*(.26+.14*body)*(1.-.35*uDark);
    vec3 dc=mix(mix(vec3(.8,.95,1.),vec3(.55,.82,1.),uDark),vec3(1.),body*.6);
    vec3 bw=mix(vec3(.35,.86,1.),vec3(0.,.52,.98),clamp(.5-n.y*2.+th*.3,0.,1.));
    dc=mix(dc,bw,uBlue);da=mix(da,dm*.9,uBlue);
    float la=dm*(1.-smoothstep(0.,8.,-dd))*.22;
    vec3 lc=mix(vec3(0.,.42,.78),vec3(.1,.55,.95),uDark);
    dc=lc*la+dc*da*(1.-la);da=la+da*(1.-la);
    float cres=dm*smoothstep(.12,.55,dot(n.xy,normalize(vec2(.55,.85))))*smoothstep(0.,3.,-dd);
    la=clamp(cres*.7+smoothstep(.6,1.,cs)*(.28+.25*uBlue)*th*dm,0.,1.);
    dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
    la=clamp(dm*(spec*1.2+spec2*.5),0.,1.);
    dc=vec3(1.)*la+dc*(1.-la);da=la+da*(1.-la);
    la=dm*smoothstep(-2.,0.,dd)*.4;
    dc=mix(vec3(1.),irid,.35)*la+dc*(1.-la);da=la+da*(1.-la);
    c=dc+c*(1.-da);a=da+a*(1.-da);
  }
  gl_FragColor=vec4(c,a);
}`;

export const CARD_THEMES = {
  sky: { a: [0.2, 0.62, 1.0], b: [0.0, 0.3, 0.82], w: [0.5, 0.92, 1.0], fg: "#FFFFFF", soft: "rgba(255,255,255,.72)", back: "linear-gradient(160deg,#2E9BFF,#0050CC)" },
  glass: { a: [0.93, 0.97, 1.0], b: [0.72, 0.87, 0.99], w: [0.2, 0.74, 1.0], fg: "#0B132B", soft: "rgba(11,19,43,.62)", back: "linear-gradient(160deg,#EEF7FF,#B9DCF8)" },
  deep: { a: [0.09, 0.15, 0.32], b: [0.02, 0.04, 0.12], w: [0.0, 0.6, 1.0], fg: "#F1F7FF", soft: "rgba(241,247,255,.66)", back: "linear-gradient(160deg,#16244A,#050A1C)" },
};

export function createGlProgram(canvas, fsSrc, uniformNames) {
  const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
  };
  const vs = compile(gl.VERTEX_SHADER, FULLSCREEN_VS);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = {};
  uniformNames.forEach((k) => { u[k] = gl.getUniformLocation(prog, k); });
  return { gl, u };
}

let snapOff = null;
let snapGlc = null;

export function releaseSnapshotGl() {
  if (snapGlc) snapGlc.gl.getExtension("WEBGL_lose_context")?.loseContext();
  snapGlc = null;
  snapOff = null;
}

export function renderCardSnapshot(destCanvas, w, h, dpr, themeName) {
  const pal = CARD_THEMES[themeName] || CARD_THEMES.sky;
  const pxW = Math.round(w * dpr);
  const pxH = Math.round(h * dpr);
  if (!snapOff) snapOff = document.createElement("canvas");
  if (snapOff.width !== pxW || snapOff.height !== pxH) {
    snapOff.width = pxW;
    snapOff.height = pxH;
  }
  if (!snapGlc) snapGlc = createGlProgram(snapOff, CARD_FS, ["uRes", "uDpr", "uTime", "uTilt", "uLevel", "uSlope", "uWave", "uA", "uB", "uW", "uR", "uBub", "uOk", "uRip"]);
  destCanvas.width = pxW;
  destCanvas.height = pxH;
  destCanvas.style.width = `${w}px`;
  destCanvas.style.height = `${h}px`;
  const ctx = destCanvas.getContext("2d");
  if (!ctx || !snapGlc) return false;
  const { gl, u } = snapGlc;
  gl.viewport(0, 0, pxW, pxH);
  gl.uniform2f(u.uRes, w, h);
  gl.uniform1f(u.uDpr, dpr);
  gl.uniform1f(u.uTime, 0.7);
  gl.uniform2f(u.uTilt, 0, 0);
  gl.uniform1f(u.uLevel, 0.42);
  gl.uniform1f(u.uSlope, 0.015);
  gl.uniform1f(u.uWave, 1.2);
  gl.uniform3fv(u.uA, pal.a);
  gl.uniform3fv(u.uB, pal.b);
  gl.uniform3fv(u.uW, pal.w);
  gl.uniform1f(u.uR, Math.round(w * 0.052));
  gl.uniform1f(u.uBub, 0);
  gl.uniform1f(u.uOk, 0);
  gl.uniform4fv(u.uRip, new Float32Array(16));
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  ctx.drawImage(snapOff, 0, 0);
  return true;
}
