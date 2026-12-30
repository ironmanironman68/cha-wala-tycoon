'use strict';
/* Cha-Wala Tycoon 3D scene (Three.js).
   Each outlet has its own visual tier (0..5): setTier() rebuilds the shop
   for that outlet's level — roadside tong -> premium cafe.
   HUD/menus stay HTML; 2D fallback if WebGL/CDN unavailable. */
(function(){
const $=s=>document.querySelector(s);
const G={active:false,ready:false};
window.Game3D=G;
function fallback(msg){
  G.active=false;document.body.classList.remove('is3d');
  const b=$('#fallback3d');if(b){b.hidden=false;b.textContent=msg||'3D লোড হয়নি — 2D মোডে খেলুন';setTimeout(()=>b.hidden=true,4000);}
}
/* 3D must not die on one CDN hiccup / offline-first-open / a GPU that
   rejects low-power: try alternate CDNs, retry when back online, and
   only mark active after a real first frame renders. */
const CDN3D=['https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js',
 'https://unpkg.com/three@0.158.0/build/three.min.js',
 'https://cdnjs.cloudflare.com/ajax/libs/three.js/0.158.0/three.min.js'];
let loading3D=false;
function loadThree(i){
  if(typeof THREE!=='undefined'){init3D();return;}
  if(i>=CDN3D.length){loading3D=false;fallback('3D লাইব্রেরি লোড হয়নি — 2D মোডে খেলুন');
    window.addEventListener('online',()=>{if(!G.active&&!loading3D){loading3D=true;loadThree(0);}},{once:true});return;}
  const sc=document.createElement('script');sc.src=CDN3D[i];sc.crossOrigin='anonymous';
  sc.onload=()=>{loading3D=false;init3D();};
  sc.onerror=()=>{sc.remove();loadThree(i+1);};
  document.head.appendChild(sc);
}
function init3D(){
if(G.active)return;
let renderer=null;
for(const opts of [{antialias:true,powerPreference:'high-performance'},
    {antialias:true},{antialias:false,powerPreference:'low-power'}]){
  try{renderer=new THREE.WebGLRenderer(opts);if(renderer&&renderer.getContext())break;}catch(e){renderer=null;}
}
if(!renderer){fallback('এই ফোনে WebGL নেই — 2D মোডে খেলুন');return;}
const wrap=$('#gl3d'),sceneEl=$('#scene'),bubblesEl=$('#bubbles3d');
if(!wrap){fallback();return;}
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();
  G.active=false;document.body.classList.remove('is3d');fallback('3D আবার চালু হচ্ছে…');
  setTimeout(()=>{try{renderer.forceContextRestore();}catch(_){} },600);});
renderer.domElement.addEventListener('webglcontextrestored',()=>{G.active=true;document.body.classList.add('is3d');resize();});
/* Graphics quality: High (default) = crisp, pixelRatio up to 2.5, MSAA
   grade pass, max anisotropy; Balanced = lighter. Adaptive step-down
   only after sustained low FPS (see animate). Setting saved in game save. */
let gfxMode='high';
try{const sv=JSON.parse(localStorage.getItem('cha-wala-tycoon-save-v1')||'{}');
  if(sv.graphics==='balanced')gfxMode='balanced';}catch(e){}
const MAX_ANISO=Math.min(16,renderer.capabilities.getMaxAnisotropy?renderer.capabilities.getMaxAnisotropy():4);
const QUALITY={level:3,mode:gfxMode,shadow:gfxMode==='high'?2048:1024,fx:1,step:0,
  pixelRatio:Math.min(window.devicePixelRatio||1,gfxMode==='high'?2.5:1.5)};
renderer.setPixelRatio(QUALITY.pixelRatio);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
if('outputColorSpace' in renderer)renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;
wrap.appendChild(renderer.domElement);

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x8fd3f4);
scene.fog=new THREE.Fog(0x8fd3f4,20,46);
const camera=new THREE.PerspectiveCamera(50,1,.1,120);
let camYaw=0,camPitch=.19,camDist=12,targetYaw=0,targetPitch=.19;
const hemi=new THREE.HemisphereLight(0xcfe8ff,0x8a6a3a,.95);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d0,1.65);
sun.position.set(7,11,8);sun.castShadow=true;
sun.shadow.mapSize.set(QUALITY.shadow,QUALITY.shadow);sun.shadow.radius=4;sun.shadow.normalBias=.02;sun.shadow.camera.near=2;sun.shadow.camera.far=32;
sun.shadow.camera.left=-10;sun.shadow.camera.right=10;sun.shadow.camera.top=10;sun.shadow.camera.bottom=-10;
sun.shadow.bias=-0.0004;
scene.add(sun);
const warm=new THREE.PointLight(0xffb45e,.3,14,1.6);warm.position.set(0,3.5,.6);scene.add(warm);
const fill=new THREE.PointLight(0xffe2b0,0,12,1.8);fill.position.set(0,2.6,4.5);scene.add(fill);
/* HDRI sky: procedural equirect (gradient+sun+clouds) -> PMREM environment,
   plus a gradient sky dome with sun glow. Regenerated per tier palette. */
const skyUni={top:{value:new THREE.Color(0x3f8fd2)},horizon:{value:new THREE.Color(0xbfe6f7)},
  sunDir:{value:new THREE.Vector3(.45,.62,-.64).normalize()},sunCol:{value:new THREE.Color(0xffe9b0)}};
const skyDome=new THREE.Mesh(new THREE.SphereGeometry(55,24,14),new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyUni,
  vertexShader:'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`varying vec3 vDir;uniform vec3 top,horizon,sunCol;uniform vec3 sunDir;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   void main(){float h=clamp(vDir.y*1.6+.18,0.,1.);vec3 col=mix(horizon,top,pow(h,.75));
    float s=max(dot(normalize(vDir),sunDir),0.);
    col+=sunCol*(pow(s,220.)*1.6+pow(s,18.)*.38+pow(s,4.)*.14);
    vec2 uv=vDir.xz/(abs(vDir.y)+.35);
    float cl=smoothstep(.62,.95,sin(uv.x*2.1+sin(uv.y*3.7)*1.4)*.5+sin(uv.y*2.6+1.7)*.5)
      *smoothstep(.02,.3,vDir.y)*.16;
    col=mix(col,vec3(1.),cl);
    float star=step(.9985,hash(floor(vDir.xz/max(.12,abs(vDir.y))*38.)))
      *smoothstep(.45,.12,top.r)*smoothstep(.05,.4,vDir.y);
    col+=vec3(star*.8);
    gl_FragColor=vec4(col,1.);}`}));
scene.add(skyDome);
const pmrem=new THREE.PMREMGenerator(renderer);
function makeEnv(topHex,horHex,sunHex){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=512;
  const c=cv.getContext('2d'),g=c.createLinearGradient(0,0,0,512);
  const tc='#'+new THREE.Color(topHex).getHexString(),hc='#'+new THREE.Color(horHex).getHexString();
  g.addColorStop(0,tc);g.addColorStop(.52,hc);g.addColorStop(.58,'#8a6a45');g.addColorStop(1,'#4a3826');
  c.fillStyle=g;c.fillRect(0,0,1024,512);
  const sg=c.createRadialGradient(720,156,4,720,156,180);
  sg.addColorStop(0,'rgba(255,244,200,1)');sg.addColorStop(.18,'rgba(255,220,150,.75)');sg.addColorStop(1,'rgba(255,220,150,0)');
  c.fillStyle=sg;c.fillRect(0,0,1024,512);
  c.globalAlpha=.35;c.fillStyle='#ffffff';
  for(let i=0;i<26;i++){c.beginPath();c.ellipse(Math.random()*1024,60+Math.random()*170,44+Math.random()*92,10+Math.random()*16,0,0,7);c.fill();}
  c.globalAlpha=1;grainOverlay(c,1024,512,.07);
  const tex=new THREE.CanvasTexture(cv);
  tex.mapping=THREE.EquirectangularReflectionMapping;
  if('colorSpace' in tex)tex.colorSpace=THREE.SRGBColorSpace;
  const rt=pmrem.fromEquirectangular(tex);
  if(scene.environment)scene.environment.dispose();
  scene.environment=rt.texture;tex.dispose();
}
function applySky(skyHex,night){
  const sky=new THREE.Color(skyHex);
  skyUni.horizon.value.copy(sky);
  skyUni.top.value.copy(sky).multiplyScalar(night?.45:.62).lerp(new THREE.Color(0x1d4e89),night?.35:.3);
  skyUni.sunCol.value.set(night?0xbfd2ff:0xffe9b0);
  makeEnv(skyUni.top.value.getHex(),skyHex,night?0xbfd2ff:0xffe9b0);
  gradeUni.uNight.value=night?1:0;
}
/* Volumetric light shafts + dust motes */
const shaftMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
  blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,
  uniforms:{uTime:{value:0},uColor:{value:new THREE.Color(0xffdf9e)},uStrength:{value:.16}},
  vertexShader:'varying vec2 vUv;varying vec3 vPos;void main(){vUv=uv;vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 vUv;uniform float uTime,uStrength;uniform vec3 uColor;
   void main(){float edge=sin(vUv.x*3.14159);float fade=(1.-vUv.y);
    float flick=.85+.15*sin(uTime*.7+vUv.y*9.);
    gl_FragColor=vec4(uColor,edge*edge*fade*fade*uStrength*flick);}`});
const shafts=new THREE.Group();
[[-2.6,.5],[0,0],[2.6,-.5]].forEach(([x,rz])=>{
  const cone=new THREE.Mesh(new THREE.ConeGeometry(1.5,6.4,18,1,true),shaftMat);
  cone.position.set(x+.8,3.4,-.4);cone.rotation.z=.42+rz*.12;cone.renderOrder=8;shafts.add(cone);});
scene.add(shafts);
/* Planar wet-ground reflection (fake reflector: rippled sky/sun/shop glow) */
const reflUni={uTime:{value:0},uSky:{value:new THREE.Color(0x9fd4ef)},
  uGlow:{value:new THREE.Color(0xffc46e)},uStrength:{value:.5}};
const reflection=new THREE.Mesh(new THREE.CircleGeometry(6.55,40),new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:reflUni,
  vertexShader:'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`varying vec2 vUv;varying vec3 vW;uniform float uTime,uStrength;uniform vec3 uSky,uGlow;
   void main(){vec2 p=vUv-.5;float r=length(p)*2.;
    float ripple=sin((vW.x*7.+sin(vW.z*9.+uTime*1.7)*1.6)+uTime*2.2)*.5+.5;
    float streak=exp(-abs(vW.x-1.7)*1.15)*exp(-max(vW.z-1.,0.)*.32);
    float shopGlow=exp(-abs(vW.x)*.42)*smoothstep(4.6,.4,vW.z);
    vec3 col=uSky*.55+uGlow*(streak*.9+shopGlow*.34);
    float a=uStrength*(.16+.34*ripple)*smoothstep(1.,.72,r)+streak*.22;
    gl_FragColor=vec4(col,a);}`}));
reflection.rotation.x=-Math.PI/2;reflection.position.set(0,.155,1.1);reflection.renderOrder=2;
scene.add(reflection);
/* Contact-shadow AO discs (baked AO under shop/people/trees) */
const aoTex=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=128;
  const c=cv.getContext('2d'),g=c.createRadialGradient(64,64,4,64,64,62);
  g.addColorStop(0,'rgba(20,12,4,.62)');g.addColorStop(.55,'rgba(20,12,4,.34)');g.addColorStop(1,'rgba(20,12,4,0)');
  c.fillStyle=g;c.fillRect(0,0,128,128);return new THREE.CanvasTexture(cv);})();
const aoMat=new THREE.MeshBasicMaterial({map:aoTex,transparent:true,depthWrite:false});
function contactAO(parent,x,z,rx,rz,y=.16){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(rx*2,rz*2),aoMat);
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.renderOrder=1;parent.add(m);return m;
}
contactAO(scene,0,-.7,4.6,2.3,.15);contactAO(scene,-2.5,1.85,1.15,1.0,.16);
contactAO(scene,2.5,1.85,1.15,1.0,.16);contactAO(scene,-4.9,-4.9,1.5,1.2,.03);
contactAO(scene,5.1,-4.9,1.5,1.2,.03);contactAO(scene,0,3.1,3.6,.9,.16);
/* Cinematic color grade: final fullscreen pass (render target -> grade) */
const gradeUni={tDiffuse:{value:null},uTime:{value:0},uNight:{value:0},uRes:{value:new THREE.Vector2(1,1)}};
const gradeScene=new THREE.Scene();
const gradeCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
gradeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
  depthTest:false,depthWrite:false,uniforms:gradeUni,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse;uniform float uTime,uNight;uniform vec2 uRes;
   void main(){vec2 uv=vUv;vec2 d=uv-.5;
    vec3 col=texture2D(tDiffuse,uv).rgb;
    float lum=dot(col,vec3(.299,.587,.114));
    col=mix(vec3(lum),col,1.10);                       /* saturation */
    col*=mix(vec3(1.06,1.0,.92),vec3(.94,.99,1.10),uNight); /* warm day / cool night */
    col=mix(col,col*col*(3.-2.*col),.14);              /* gentle S-curve */
    col+=vec3(.035,.018,0.)*(1.-lum)*(.5+.5*uNight);   /* lifted warm shadows */
    float vig=smoothstep(.92,.42,length(d)*1.35);
    col*=mix(.88,1.,vig);                              /* vignette */
    float grain=fract(sin(dot(uv*uRes+uTime,vec2(12.9898,78.233)))*43758.5453);
    col+=(grain-.5)*.006;                              /* film grain */
    gl_FragColor=vec4(col,1.);}`})));
let gradeRT=null;
function ensureGradeRT(w,h){
  const pr=renderer.getPixelRatio();
  const W=Math.max(2,Math.round(w*pr)),H=Math.max(2,Math.round(h*pr));
  if(gradeRT&&gradeRT.width===W&&gradeRT.height===H)return;
  if(gradeRT)gradeRT.dispose();
  gradeRT=new THREE.WebGLRenderTarget(W,H,{samples:QUALITY.mode==='high'&&QUALITY.step<2?4:QUALITY.step<3?2:0});
  gradeUni.tDiffuse.value=gradeRT.texture;gradeUni.uRes.value.set(W,H);
}

/* ---------- Canvas textures (wood, bamboo, tin, brick, marble...) ---------- */
/* Procedural fbm value-noise (tileable) for texture grain + bump */
function noiseCanvas(size,oct,seed){
  const cv=document.createElement('canvas');cv.width=cv.height=size;
  const c=cv.getContext('2d'),img=c.createImageData(size,size);
  const grids=[];let sd=seed||7;
  const rand=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  for(let o=0;o<oct;o++){const n=4<<o,g=new Float32Array(n*n);
    for(let i=0;i<g.length;i++)g[i]=rand();grids.push({n,g});}
  const sm=t=>t*t*(3-2*t);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let v=0,amp=.55,tot=0;
    for(const {n,g} of grids){
      const fx=x/size*n,fy=y/size*n,x0=Math.floor(fx)%n,y0=Math.floor(fy)%n;
      const x1=(x0+1)%n,y1=(y0+1)%n,tx=sm(fx-Math.floor(fx)),ty=sm(fy-Math.floor(fy));
      const a=g[y0*n+x0],b=g[y0*n+x1],cc=g[y1*n+x0],d=g[y1*n+x1];
      v+=amp*((a+(b-a)*tx)+((cc+(d-cc)*tx)-(a+(b-a)*tx))*ty);tot+=amp;amp*=.55;}
    v/=tot;const i=(y*size+x)*4,grey=Math.round(v*255);
    img.data[i]=img.data[i+1]=img.data[i+2]=grey;img.data[i+3]=255;}
  c.putImageData(img,0,0);return cv;
}
const NOISE_CV=noiseCanvas(512,5,12345);
const bumpTex=new THREE.CanvasTexture(NOISE_CV);
bumpTex.wrapS=bumpTex.wrapT=THREE.RepeatWrapping;bumpTex.anisotropy=MAX_ANISO;
function grainOverlay(c,w,h,alpha){
  c.save();c.globalAlpha=alpha;c.globalCompositeOperation='overlay';
  c.drawImage(NOISE_CV,0,0,w,h);c.restore();
}
function canvasTex(w,h,draw,rx=1,ry=1){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const ctx=cv.getContext('2d');draw(ctx,w,h);grainOverlay(ctx,w,h,.16);
  const t=new THREE.CanvasTexture(cv);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);
  t.anisotropy=MAX_ANISO;
  if('colorSpace' in t)t.colorSpace=THREE.SRGBColorSpace;
  return t;
}
const rnd=(a,b)=>a+Math.random()*(b-a);
const TEX={
 wood:canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#9a6a38';c.fillRect(0,0,w,h);
   for(let i=0;i<8;i++){c.fillStyle=i%2?'rgba(0,0,0,.10)':'rgba(255,255,255,.06)';
     c.fillRect(0,i*64,w,64);c.fillStyle='rgba(60,35,10,.55)';c.fillRect(0,i*64,w,3);}
   for(let i=0;i<90;i++){c.strokeStyle='rgba('+(Math.random()<.5?'70,42,16':'190,140,84')+','+rnd(.15,.4)+')';
     c.lineWidth=rnd(1,2.6);c.beginPath();const y=rnd(0,h);c.moveTo(0,y);
     c.bezierCurveTo(w*.3,y+rnd(-5,5),w*.7,y+rnd(-5,5),w,y+rnd(-4,4));c.stroke();}
   for(let i=0;i<7;i++){const x=rnd(20,w-20),y=rnd(20,h-20);
     c.strokeStyle='rgba(70,42,16,.6)';c.beginPath();c.ellipse(x,y,rnd(4,8),rnd(2.5,4.5),0,0,7);c.stroke();}
 },2,1),
 bamboo:canvasTex(256,512,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,0);
   g.addColorStop(0,'#a8894e');g.addColorStop(.35,'#d3b878');g.addColorStop(.6,'#c2a55f');g.addColorStop(1,'#93763e');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   for(let y=0;y<h;y+=64){c.fillStyle='rgba(90,66,28,.85)';c.fillRect(0,y,w,5);
     c.fillStyle='rgba(255,240,200,.5)';c.fillRect(0,y+5,w,3);}
   for(let i=0;i<40;i++){c.strokeStyle='rgba(120,92,44,'+rnd(.15,.35)+')';c.lineWidth=1;
     const x=rnd(0,w);c.beginPath();c.moveTo(x,0);c.lineTo(x+rnd(-3,3),h);c.stroke();}
 }),
 tin:canvasTex(512,512,(c,w,h)=>{
   for(let x=0;x<w;x+=32){const g=c.createLinearGradient(x,0,x+32,0);
     g.addColorStop(0,'#7d858d');g.addColorStop(.45,'#c3c9cf');g.addColorStop(.55,'#aeb6bd');g.addColorStop(1,'#6d757d');
     c.fillStyle=g;c.fillRect(x,0,32,h);}
   for(let i=0;i<26;i++){c.fillStyle='rgba(150,90,50,'+rnd(.12,.4)+')';
     c.beginPath();c.ellipse(rnd(0,w),rnd(0,h),rnd(4,20),rnd(3,10),0,0,7);c.fill();}
   for(let i=0;i<40;i++){c.fillStyle='rgba(60,60,60,'+rnd(.08,.25)+')';c.fillRect(rnd(0,w),rnd(0,h),rnd(2,8),rnd(6,30));}
 },3,1),
 brick:canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#cbb59a';c.fillRect(0,0,w,h);
   const bh=30,bw=62;
   for(let r=0;r<h/bh;r++)for(let i=-1;i<w/bw+1;i++){
     const x=i*bw+(r%2?bw/2:0),y=r*bh;
     c.fillStyle=['#b45a3c','#a84e32','#c06644','#9c4630'][(r+i+8)%4];
     c.fillRect(x+2,y+2,bw-4,bh-4);
     c.fillStyle='rgba(255,255,255,.10)';c.fillRect(x+2,y+2,bw-4,5);
     c.fillStyle='rgba(0,0,0,.14)';c.fillRect(x+2,y+bh-8,bw-4,6);
   }
 },2,1),
 plaster:canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#f3e5c8';c.fillRect(0,0,w,h);
   for(let i=0;i<900;i++){c.fillStyle='rgba('+(Math.random()<.5?'190,165,120':'255,250,235')+','+rnd(.08,.3)+')';
     c.fillRect(rnd(0,w),rnd(0,h),rnd(1,4),rnd(1,4));}
   for(let i=0;i<8;i++){c.fillStyle='rgba(160,130,90,'+rnd(.06,.16)+')';
     c.beginPath();c.ellipse(rnd(0,w),rnd(0,h),rnd(18,52),rnd(10,30),0,0,7);c.fill();}
 },2,1),
 marble:canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#f2efe9';c.fillRect(0,0,w,h);
   for(let i=0;i<16;i++){c.strokeStyle='rgba(150,150,160,'+rnd(.25,.6)+')';c.lineWidth=rnd(.7,2.2);
     c.beginPath();let x=rnd(0,w),y=0;c.moveTo(x,y);
     while(y<h){y+=rnd(14,36);x+=rnd(-26,26);c.lineTo(x,y);}c.stroke();}
   for(let i=0;i<5;i++){c.strokeStyle='rgba(190,155,90,'+rnd(.3,.55)+')';c.lineWidth=1;
     c.beginPath();let x=rnd(0,w),y=0;c.moveTo(x,y);
     while(y<h){y+=rnd(20,44);x+=rnd(-18,18);c.lineTo(x,y);}c.stroke();}
 }),
 pavement:canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#9b968c';c.fillRect(0,0,w,h);
   for(let y=0;y<4;y++)for(let x=0;x<4;x++){
     c.fillStyle=['#a49e92','#948e82','#aca59a'][(x+y)%3];c.fillRect(x*128+3,y*128+3,122,122);}
   for(let i=0;i<1400;i++){c.fillStyle='rgba('+(Math.random()<.5?'60,58,52':'210,205,195')+','+rnd(.1,.35)+')';
     c.fillRect(rnd(0,w),rnd(0,h),rnd(1,3),rnd(1,3));}
 },5,5),
 dirt:canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#a87f4e';c.fillRect(0,0,w,h);
   for(let i=0;i<60;i++){c.fillStyle='rgba('+(Math.random()<.5?'130,95,55':'190,155,100')+','+rnd(.2,.5)+')';
     c.beginPath();c.ellipse(rnd(0,w),rnd(0,h),rnd(8,34),rnd(5,18),rnd(0,3),0,7);c.fill();}
   for(let i=0;i<500;i++){c.fillStyle='rgba(80,58,32,'+rnd(.15,.4)+')';
     c.fillRect(rnd(0,w),rnd(0,h),rnd(1,4),rnd(1,3));}
   for(let i=0;i<26;i++){c.strokeStyle='rgba(90,130,60,'+rnd(.4,.8)+')';c.lineWidth=1.6;
     const x=rnd(0,w),y=rnd(0,h);c.beginPath();c.moveTo(x,y);c.lineTo(x+rnd(-4,4),y-rnd(5,11));c.stroke();}
 },6,6),
 tileFloor:canvasTex(512,512,(c,w,h)=>{
   for(let y=0;y<4;y++)for(let x=0;x<4;x++){
     c.fillStyle=(x+y)%2?'#e8e2d4':'#2e7d6b';c.fillRect(x*128,y*128,128,128);
     c.strokeStyle='rgba(90,80,60,.6)';c.strokeRect(x*128+2,y*128+2,124,124);}
 },4,2),
 roofTile:canvasTex(512,512,(c,w,h)=>{
   c.fillStyle='#8e4433';c.fillRect(0,0,w,h);
   for(let y=0;y<h;y+=42)for(let x=0;x<w;x+=36){
     const g=c.createLinearGradient(x,y,x+36,y);
     g.addColorStop(0,'#7c3a2b');g.addColorStop(.5,'#b25a40');g.addColorStop(1,'#6e3325');
     c.fillStyle=g;c.fillRect(x,y,36,42);
     c.fillStyle='rgba(0,0,0,.3)';c.fillRect(x,y+38,36,4);}
 },4,1),
 lungi:canvasTex(256,256,(c,w,h)=>{
   c.fillStyle='#2e7d6b';c.fillRect(0,0,w,h);
   c.fillStyle='rgba(255,255,255,.5)';
   for(let i=0;i<w;i+=24){c.fillRect(i,0,4,h);c.fillRect(0,i,w,4);}
   c.fillStyle='rgba(245,166,35,.55)';
   for(let i=12;i<w;i+=24){c.fillRect(i,0,2,h);c.fillRect(0,i,w,2);}
 },2,2),
};
function stripeTex(a,b){
  return canvasTex(512,256,(c,w,h)=>{
    for(let x=0;x<w;x+=32){c.fillStyle=(x/32)%2?a:b;c.fillRect(x,0,32,h);
      const g=c.createLinearGradient(x,0,x+32,0);
      g.addColorStop(0,'rgba(0,0,0,.18)');g.addColorStop(.5,'rgba(255,255,255,.10)');g.addColorStop(1,'rgba(0,0,0,.18)');
      c.fillStyle=g;c.fillRect(x,0,32,h);}
  },2,1);
}
/* Fake subsurface scattering: wrap-lighting + backlight translucency
   injected into standard materials (skin, leaves, cha). */
function sss(mat,color,strength){
  mat.onBeforeCompile=sh=>{
    sh.uniforms.uSSS={value:new THREE.Color(color)};
    sh.uniforms.uSSSStr={value:strength};
    sh.fragmentShader=sh.fragmentShader
      .replace('#include <common>','#include <common>\nuniform vec3 uSSS;uniform float uSSSStr;')
      .replace('#include <opaque_fragment>',
       'outgoingLight+=uSSS*uSSSStr*pow(max(dot(normalize(vViewPosition),vec3(0.45,0.75,0.5)),0.0),2.0);\n#include <opaque_fragment>');
  };
  return mat;
}
const MAT={
  std:(c,r=.85,m=.02)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,bumpMap:bumpTex,bumpScale:.012,envMapIntensity:.5}),
  tex:(t,r=.9,m=0)=>new THREE.MeshStandardMaterial({map:t,roughness:r,metalness:m,bumpMap:bumpTex,bumpScale:.03,envMapIntensity:.45}),
  leaf:c=>sss(new THREE.MeshStandardMaterial({color:c,roughness:.95,bumpMap:bumpTex,bumpScale:.05,envMapIntensity:.35}),0x7ee08a,.22),
  skin:c=>sss(new THREE.MeshStandardMaterial({color:c,roughness:.62,envMapIntensity:.4}),0xff9a6a,.16),
};
const M=MAT.std;
function box(parent,w,h,d,c,x,y,z,ry=0){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='object'?c:M(c));
  m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function cyl(parent,rt,rb,h,c,x,y,z,seg=20){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),typeof c==='object'?c:M(c));
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function sph(parent,r,c,x,y,z,sy=1){
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,18),typeof c==='object'?c:M(c));
  m.position.set(x,y,z);m.scale.y=sy;m.castShadow=true;parent.add(m);return m;
}
function cone(parent,r,h,c,x,y,z){
  const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,20),typeof c==='object'?c:M(c));
  m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
}

/* ---------- Environment ---------- */
const ground=new THREE.Mesh(new THREE.CircleGeometry(26,56),MAT.tex(TEX.dirt,1));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const plaza=cyl(scene,6.6,6.8,.14,MAT.tex(TEX.dirt,1),0,.07,1.1,40);plaza.castShadow=false;
// street strip in front (roadside feel at low tiers)
const street=box(scene,30,.04,3.4,M(0x4c4c52,1),0,.02,7.6);street.castShadow=false;
for(let i=0;i<9;i++){const dash=box(scene,1.4,.05,.16,0xf5e9c8,-12+i*3,.045,7.6);dash.castShadow=false;}
const sunDisc=sph(scene,.85,new THREE.MeshBasicMaterial({color:0xffe89a}),8,8.2,-13);sunDisc.castShadow=false;
const clouds=[];
for(let i=0;i<5;i++){
  const g=new THREE.Group();const cm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:.92});
  sph(g,.75,cm,0,0,0,.5);sph(g,.55,cm,.7,-.08,0,.45);sph(g,.48,cm,-.65,-.1,0,.45);sph(g,.42,cm,.15,.22,0,.5);
  g.position.set(-11+i*5.5,6.8+(i%3)*.9,-12-(i%2)*2);g.traverse(o=>o.castShadow=false);
  scene.add(g);clouds.push(g);
}
/* ---------- 🌍 Unique backdrop per outlet place (v17) ----------
   Rebuilt on outlet switch: every city/region has its own landmark,
   props and palette behind the stall. */
const winMatShared=new THREE.MeshBasicMaterial({color:0xd8ecf5});
const windowMats=[winMatShared];
let backdrop=null,curBg='';
function bdBuilding(g,x,z,w,h,color,roof){
  box(g,w,h,w*.9,M(color,.95),x,h/2,z);
  box(g,w+.22,.18,w*.9+.22,M(roof||0x6e6258,.95),x,h+.09,z);
  const cols=Math.max(1,Math.round(w/1.05)),rows=Math.max(1,Math.floor(h/1.15));
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const win=new THREE.Mesh(new THREE.PlaneGeometry(.44,.58),winMatShared);
    win.position.set(x+(c-(cols-1)/2)*1.04,1.05+r*1.15,z+w*.45+.02);g.add(win);}
}
function bdTree(g,x,z,s=1,leaf=0x2e8b57,fruit){
  cyl(g,.11*s,.19*s,1.7*s,MAT.tex(TEX.wood,1),x,.85*s,z);
  sph(g,1.0*s,MAT.leaf(leaf),x,2.45*s,z,1.12);
  sph(g,.68*s,MAT.leaf(0x3aa66a),x+.58*s,2.0*s,z+.15);
  sph(g,.55*s,MAT.leaf(0x257a4a),x-.55*s,2.1*s,z-.1);
  if(fruit)for(let i=0;i<9;i++)sph(g,.09*s,M(fruit,.6),x+Math.sin(i*2.4)*.85*s,(2.05+((i*37)%10)/14)*s,z+.55*s);
  contactAO(g,x,z,1.25*s,1.0*s,.04);
}
function bdPalm(g,x,z,s=1,lean=.16){
  const t=cyl(g,.09*s,.15*s,3.1*s,MAT.tex(TEX.wood,1),x,1.55*s,z);t.rotation.z=lean;
  const topX=x-Math.sin(lean)*3.1*s;
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2;
    const fr=box(g,1.7*s,.05,.3*s,MAT.leaf(0x2f9e5f),topX+Math.cos(a)*.8*s,3.25*s,z+Math.sin(a)*.8*s,-a);
    fr.rotation.z=Math.cos(a)*-.5;fr.rotation.x=Math.sin(a)*.5;}
  sph(g,.16*s,M(0x7a5a2e,.9),topX,3.05*s,z);
}
function bdHill(g,x,z,r,h,color=0x4d9e63,snow){
  const m=cone(g,r,h,M(color,1),x,h/2-.1,z);m.castShadow=false;
  if(snow){const cap=cone(g,r*.34,h*.34,M(0xffffff,.7),x,h*.83-.1,z);cap.castShadow=false;}
  return m;
}
function bdWater(g,x,z,w,d,color=0x2e9fd8){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),
    new THREE.MeshStandardMaterial({color,roughness:.15,metalness:.35,transparent:true,opacity:.92,envMapIntensity:1.1}));
  m.rotation.x=-Math.PI/2;m.position.set(x,.05,z);m.receiveShadow=true;g.add(m);return m;
}
function bdBoat(g,x,z,color=0xc2436d,s=1){
  const b=new THREE.Group();b.position.set(x,0,z);b.rotation.y=.35;g.add(b);
  box(b,2.2*s,.42*s,.72*s,M(color,.8),0,.32*s,0);
  const bow=cone(b,.36*s,1.0*s,M(color,.8),1.45*s,.32*s,0);bow.rotation.z=-Math.PI/2;
  cyl(b,.05*s,.05*s,1.7*s,M(0x6e4a26,.9),-.2*s,1.2*s,0);
  const sail=box(b,.04,1.25*s,.95*s,M(0xfff6e5,.95),-.2*s,1.35*s,.28*s);sail.rotation.x=.12;
  box(b,.8*s,.5*s,.6*s,M(0xf5a623,.85),-.75*s,.72*s,0);
}
function bdCrane(g,x,z,color=0xe0653a){
  cyl(g,.14,.18,5.6,M(color,.6,.4),x,2.8,z);
  box(g,3.6,.22,.22,M(color,.6,.4),x+1.2,5.55,z);
  box(g,.05,2.2,.05,M(0x333333,.6),x+2.7,4.4,z);
  box(g,.85,.7,.85,M(0x3d7bd9,.8),x+2.7,2.95,z);
  box(g,.7,.9,.7,M(color,.6,.4),x-.75,5.1,z);
}
function bdShip(g,x,z){
  box(g,6.4,.9,1.5,M(0x2b3a55,.7,.3),x,.55,z);
  box(g,1.1,1.5,1.2,M(0xf4f6f8,.8),x-2.4,1.7,z);
  [[-1.2,0xe5484d],[.1,0x3d7bd9],[1.4,0x17a589],[2.6,0xf5a623]].forEach(([dx,c])=>box(g,1.15,.75,1.25,M(c,.8),x+dx,1.35,z));
}
function bdTower(g,x,z,h,color=0x9db8c9,taper){
  const t=cyl(g,taper?.28:1.0,1.05,h,M(color,.55,.35),x,h/2,z,taper?10:4);
  if(!taper)t.rotation.y=Math.PI/4;
  sph(g,.2,M(0xffd23c,.35,.7),x,h+.25,z);
  return t;
}
function bdTemple(g,x,z,color=0xc2436d,goldTop=true){
  for(let i=0;i<4;i++)box(g,2.5-i*.5,.85,2.5-i*.5,M(i%2?0xf3e5c8:color,.9),x,.43+i*.85,z);
  cone(g,.85,1.5,M(goldTop?0xf5a623:color,.5,.4),x,4.1,z);
  sph(g,.17,M(0xffd23c,.35,.8),x,4.95,z);
}
function bdBridge(g,x,z,color=0xe0653a){
  box(g,9,.28,.5,M(color,.6,.4),x,2.6,z);
  [-3.6,-1.2,1.2,3.6].forEach(dx=>box(g,.3,2.6,.4,M(color,.6,.4),x+dx,1.3,z));
  for(let i=0;i<8;i++){const dx=-3.9+i*1.12;
    const c=box(g,.07,1.5-Math.abs(dx)*.14,.07,M(color,.6,.4),x+dx,3.35-Math.abs(dx)*.07,z);
    c.rotation.z=dx*.09;}
  box(g,9,.16,.4,M(color,.6,.4),x,4.15,z);
}
function bdRickshaw(g,x,z){
  const r=new THREE.Group();r.position.set(x,0,z);r.rotation.y=.5;g.add(r);
  box(r,1.05,.5,.8,M(0xe5484d,.8),0,.78,0);
  const hood=sph(r,.62,M(0xf5a623,.9),0,1.18,-.08,.75);hood.scale.z=.72;
  [[-.55,.32],[.55,.32],[0,-.62]].forEach(([dx,dz])=>{
    const w=cyl(r,.34,.34,.07,M(0x222222,.9),dx,.34,dz,18);w.rotation.z=Math.PI/2;});
  box(r,.08,.08,1.1,M(0x555555,.6,.5),0,.55,-.65);
}
function bdField(g,x,z,color=0x7cc94d){
  for(let i=0;i<6;i++)box(g,5.5,.1,.62,M(i%2?color:0x5da83e,1),x,.05,z+i*.78);
}
function bdTeaRows(g,x,z){
  for(let r=0;r<4;r++)for(let i=0;i<7;i++)
    sph(g,.42,MAT.leaf(r%2?0x2e9e5f:0x37b56b),x-3+i*1.0,.42+r*.34,z-r*.85,.72);
}
function bdUmbrella(g,x,z,color=0xe5484d){
  cyl(g,.05,.05,1.9,M(0xf4f6f8,.7),x,.95,z);
  cone(g,1.25,.55,M(color,.85),x,2.0,z);
}
function bdLamp(g,x,z){
  cyl(g,.06,.09,3.1,M(0x2b3a3a,.6,.4),x,1.55,z);
  const bulb=sph(g,.2,new THREE.MeshBasicMaterial({color:0xffe9a8}),x,3.25,z);bulb.castShadow=false;
}
function buildBackdrop(key){
  if(backdrop){scene.remove(backdrop);disposeGroup(backdrop);}
  const g=new THREE.Group();backdrop=g;scene.add(g);curBg=key||'dhaka';
  const K=curBg;
  /* ground tint per place */
  const tints={coxsbazar:0xf2d492,colombo:0xf2d492,dubai:0xf0d9a0,abudhabi:0xf0d9a0,
    sylhet:0xbfe3b0,kandy:0xbfe3b0,pokhara:0xc4e2c0,chiangmai:0xbfe3b0,khulna:0x9fd0a8,
    rangpur:0xc9e6a0,rajshahi:0xd8e2a8,barishal:0xa8d8c8,mymensingh:0xb8dcb0};
  ground.material.color.set(tints[K]||0xffffff);
  if(K==='dhaka'){bdBuilding(g,-8.6,-8,2.6,6.2,0x9db8c9);bdBuilding(g,-5.9,-8.6,2.2,4.8,0xc9b29d);
    bdBuilding(g,6.2,-8.4,2.4,5.6,0xa8c3a2);bdBuilding(g,9.2,-8,2.6,7,0xbfa8c9);
    bdRickshaw(g,-5.6,-3.4);bdTree(g,5.2,-4.6,1);bdLamp(g,-4.6,-3.2);bdLamp(g,4.6,-3.2);}
  else if(K==='mymensingh'){bdWater(g,0,-9.5,30,6,0x3fa8d8);bdBoat(g,-6.5,-8.6,0x17a589);bdBoat(g,7,-9.8,0xf5a623,.85);
    bdTree(g,-5.4,-4.8,1.15);bdTree(g,5.6,-4.8,1);bdBuilding(g,9,-7.5,2.2,4,0xc9b29d);bdField(g,-9.5,-6.5);}
  else if(K==='sylhet'){bdHill(g,-8,-11,6,4.6,0x3d9e5f);bdHill(g,8.5,-11.5,7,5.4,0x2e8b57);
    bdTeaRows(g,-5.6,-6.4);bdTeaRows(g,5.8,-6.8);bdTree(g,-4.8,-4.2,.9,0x1f7a4a);bdTree(g,4.9,-4.2,.9,0x1f7a4a);}
  else if(K==='rajshahi'){bdTree(g,-6,-5.4,1.35,0x2e8b57,0xf5a623);bdTree(g,6.1,-5.6,1.25,0x35965e,0xffb52e);
    bdTree(g,-9,-7.5,1.1,0x2e8b57,0xf5a623);bdTree(g,9.2,-7.6,1.15,0x35965e,0xf5a623);
    bdWater(g,0,-10.5,30,4.5,0x4db3e0);bdBuilding(g,0,-12.5,3,3.6,0xe8d8b8);}
  else if(K==='rangpur'){bdField(g,-7.5,-7);bdField(g,7.5,-7,0xe8c33c);
    bdTree(g,-5,-4.6,1);bdTree(g,5.2,-4.6,1.05);bdBuilding(g,-9.4,-9,2.2,3.8,0xc9b29d);bdBuilding(g,9.4,-9,2.2,4.2,0xa8c3a2);}
  else if(K==='khulna'){bdWater(g,0,-9.8,30,6,0x2e8f7a);bdBoat(g,6.8,-8.8,0xe0653a);
    [-8.5,-5.8,5.9,8.6].forEach((x,i)=>{bdTree(g,x,-5.2-(i%2),1.05,0x1f7a4a);
      cyl(g,.05,.09,1.1,M(0x5d4a33,1),x-.4,.4,-4.6-(i%2));cyl(g,.05,.09,1.1,M(0x5d4a33,1),x+.4,.4,-4.6-(i%2));});
    sph(g,.3,M(0xe88b3a,.8),-7.2,.55,-4.4,.8);}
  else if(K==='barishal'){bdWater(g,0,-9.2,30,7,0x35a3d8);bdBoat(g,-6.8,-8.4,0xc2436d,1.1);
    bdBoat(g,0,-10.4,0x17a589,.9);bdBoat(g,7.2,-8.6,0xf5a623);
    bdPalm(g,-5.2,-4.6,1);bdPalm(g,5.4,-4.6,1.05,-.16);bdTree(g,-8.8,-6,1);}
  else if(K==='cumilla'){bdHill(g,-8.5,-10.5,5.5,4.2,0x5da86e);bdHill(g,8.8,-11,6.5,5,0x4d9e63);
    bdTemple(g,6.4,-6.8,0xd94f7a);bdTree(g,-5.4,-4.8,1.1);bdTree(g,-8.6,-6.4,.95);
    bdBuilding(g,9.4,-8.6,2.2,4.4,0xe8d8b8);}
  else if(K==='chattogram'){bdWater(g,0,-10.8,32,5.5,0x2e7fb8);bdShip(g,3.5,-10.6);
    bdCrane(g,-7.6,-7.6);bdCrane(g,8.4,-7.8,0x3d7bd9);bdHill(g,-10,-11,5,4.4,0x4d9e63);
    bdBuilding(g,-5.2,-8.6,2.2,5,0x9db8c9);}
  else if(K==='coxsbazar'){bdWater(g,0,-10.6,34,7,0x1fb6d8);
    const sand=box(g,34,.12,4.6,M(0xf2d492,1),0,.06,-6.6);sand.castShadow=false;
    bdPalm(g,-6,-5,1.15);bdPalm(g,6.2,-5.2,1.2,-.2);bdPalm(g,-9,-6.4,1);
    bdUmbrella(g,-4.2,-5.8,0xe5484d);bdUmbrella(g,4.4,-6,0x3d7bd9);bdBoat(g,7.5,-10,0xf5a623,.9);}
  else if(K==='kolkata'){bdWater(g,0,-10.8,32,5,0x4d8fb8);bdBridge(g,0,-9.6,0xb84a3a);
    bdBuilding(g,-8.8,-7.6,2.5,5.4,0xe8c9a0);bdBuilding(g,8.8,-7.6,2.5,6,0xd8b898);
    bdRickshaw(g,5.4,-3.6);bdLamp(g,-4.8,-3.4);}
  else if(K==='delhi'){bdTemple(g,-7.4,-8,0xc96a4a,false);bdTower(g,7.6,-8.4,6.4,0xd8a878,true);
    bdBuilding(g,-4.9,-8.8,2.4,4.6,0xe8d0b0);bdBuilding(g,4.8,-9,2.4,5.2,0xdcc0a0);
    bdTree(g,-5.2,-4.6,1,0x4d9e63);bdTree(g,5.4,-4.6,1,0x4d9e63);bdRickshaw(g,-6.4,-3.4);}
  else if(K==='mumbai'){bdWater(g,0,-11,34,6,0x2e9fd8);bdBridge(g,-2,-9.8,0xe8e8ee);
    bdBuilding(g,-8.6,-7.8,2.4,7.4,0x9db8c9);bdBuilding(g,8.8,-7.8,2.4,8.2,0xa8c3d9);
    bdBuilding(g,5.8,-8.8,2,5.6,0xc9d4e0);bdPalm(g,-5.4,-4.8,1.05);bdBoat(g,7,-10.4,0xe5484d,.85);}
  else if(K==='bengaluru'){bdBuilding(g,-8.4,-8,2.6,6.8,0x8fb8d9,0x3d6a8a);bdBuilding(g,8.6,-8,2.6,7.6,0x7aa8c9,0x2e5a7a);
    bdBuilding(g,5.6,-9,2.1,5,0xb8d0e4);bdTree(g,-5.2,-4.6,1.15,0x2e9e5f,0xd94f7a);
    bdTree(g,5.3,-4.6,1.1,0x2e9e5f,0xf5a623);bdLamp(g,-4.4,-3.3);bdLamp(g,4.4,-3.3);}
  else if(K==='kathmandu'){bdHill(g,-8,-12,7,6.4,0x6a8a9e,true);bdHill(g,2,-13,8,7.6,0x5d7d94,true);
    bdHill(g,9.5,-12,6,5.6,0x6a8a9e,true);bdTemple(g,-6.6,-6.6,0xc2436d);bdTemple(g,6.8,-6.8,0xe0653a);
    bdTree(g,-4.9,-4.4,.9,0x2e7d5b);bdTree(g,5,-4.4,.9,0x2e7d5b);}
  else if(K==='pokhara'){bdHill(g,-6,-12.5,8,7.4,0x7a9ab0,true);bdHill(g,6,-13,9,8.4,0x6a8aa2,true);
    bdWater(g,0,-9.4,28,5,0x35b8d8);bdBoat(g,-5.5,-8.8,0xe5484d,.9);bdBoat(g,6,-9.6,0x3d7bd9,.85);
    bdTree(g,-5.3,-4.7,1,0x2e8b57);bdTree(g,5.5,-4.7,1,0x2e8b57);}
  else if(K==='colombo'){bdWater(g,0,-10.8,34,6.5,0x1fa8c8);bdTower(g,7.8,-8.6,7.2,0xd94f9e,true);
    sph(g,.85,M(0xd94f9e,.5,.3),7.8,7.5,-8.6);
    bdBuilding(g,-8.4,-8,2.5,6,0xb8d0e4);bdPalm(g,-5.4,-4.9,1.15);bdPalm(g,5,-4.7,1.05,-.18);
    bdUmbrella(g,-3.8,-6,0xf5a623);}
  else if(K==='kandy'){bdHill(g,-8.5,-11,6.5,5.4,0x2e8b57);bdHill(g,8.8,-11.4,7,6,0x257a4a);
    bdTeaRows(g,-5.4,-6.6);bdTeaRows(g,5.6,-7);bdWater(g,0,-9.6,20,3.6,0x4db3a8);
    bdTemple(g,0,-12.6,0xf3e5c8);bdTree(g,-4.8,-4.3,.9,0x1f7a4a);bdTree(g,4.9,-4.3,.9,0x1f7a4a);}
  else if(K==='bangkok'){bdTemple(g,-7.2,-7.6,0xf5a623);bdTemple(g,7.4,-7.8,0xe0653a);
    bdBuilding(g,-4.7,-9,2.3,6.4,0x9db8c9);bdBuilding(g,4.7,-9.2,2.3,7.2,0xa8c3d9);
    bdWater(g,0,-11.4,30,4,0x35a3b8);bdBoat(g,0,-10.8,0xc2436d,.9);bdPalm(g,-5.3,-4.7,1);bdPalm(g,5.4,-4.7,1,-.16);}
  else if(K==='chiangmai'){bdHill(g,-8.5,-11.4,7,6,0x2e8b57);bdHill(g,8.8,-11.8,7.5,6.6,0x257a4a);
    bdTemple(g,6.6,-6.8,0xf5a623);bdTree(g,-5.4,-4.8,1.15,0x2e9e5f,0xe5484d);
    bdTree(g,-8.4,-6.2,1,0x2e9e5f,0xffd23c);bdField(g,7.6,-6.4,0x9ed86a);}
  else if(K==='kualalumpur'){bdTower(g,-6.8,-8.6,8.6,0xb8c9d9,true);bdTower(g,-4.6,-8.6,8.6,0xb8c9d9,true);
    box(g,2.4,.24,.3,M(0x8aa4ba,.5,.5),-5.7,5.4,-8.6);
    bdBuilding(g,7.6,-8.2,2.6,6.4,0x9db8c9);bdBuilding(g,4.9,-9.2,2.1,5,0xc9d4e0);
    bdPalm(g,-5.2,-4.7,1.05);bdPalm(g,5.3,-4.7,1.1,-.16);bdLamp(g,0,-4.2);}
  else if(K==='penang'){bdWater(g,0,-10.8,32,6,0x2eafc8);bdHill(g,-9,-11,6,5,0x2e8b57);
    bdBuilding(g,7.8,-8,2.6,6.8,0xe8c9a0);bdBuilding(g,4.9,-9,2.1,4.8,0xd94f7a);
    bdPalm(g,-5.4,-4.9,1.15);bdUmbrella(g,4.2,-6,0x17a589);bdBoat(g,-6,-10.2,0xf5a623,.9);}
  else if(K==='dubai'){bdTower(g,6.9,-9,10.5,0xc9dbe8,true);
    bdBuilding(g,-8.2,-8.2,2.5,6.8,0xd8c9a8);bdBuilding(g,-5.2,-9,2.1,5.2,0xc9b898);
    bdBuilding(g,3.9,-9.4,2,4.6,0xe8dcc0);bdPalm(g,-5.3,-4.7,1.1);bdPalm(g,5.2,-4.7,1.05,-.16);
    bdWater(g,0,-12,32,3.6,0x35c3d8);}
  else if(K==='abudhabi'){bdTemple(g,-7,-7.8,0xf4f6f8);bdTower(g,7.4,-8.6,8,0xb8d0e4,true);
    bdBuilding(g,4.7,-9.2,2.2,5.4,0xd8e4ee);bdPalm(g,-5.2,-4.7,1.1);bdPalm(g,5.3,-4.7,1.05,-.16);
    bdWater(g,0,-11.6,32,4,0x2eb8c8);}
  else if(K==='london'){bdWater(g,0,-10.6,32,5,0x4d7fa8);bdBridge(g,1,-9.4,0x3d9e8a);
    const bt=box(g,1.5,7.6,1.5,M(0xd8c9a8,.9),-7.6,3.8,-8.4);
    cone(g,1.25,1.9,M(0x3d5a6e,.8),-7.6,8.55,-8.4);
    const clock=new THREE.Mesh(new THREE.CircleGeometry(.52,24),new THREE.MeshBasicMaterial({color:0xfff6e5}));
    clock.position.set(-7.6,6.7,-7.62);g.add(clock);
    bdBuilding(g,8.2,-8.2,2.6,5.8,0xb89888);bdBuilding(g,5.2,-9,2.1,4.6,0xc9a898);
    bdLamp(g,-4.8,-3.6);bdLamp(g,4.8,-3.6);bdTree(g,-5.2,-4.8,.95,0x3d7d5b);}
  else if(K==='newyork'){bdBuilding(g,-9,-8.4,2.6,8.6,0x8a9ab0);bdBuilding(g,-6,-9,2.2,6.6,0x9db0c4);
    bdBuilding(g,6.2,-8.8,2.4,7.8,0x7a8aa2);bdBuilding(g,9.2,-8.2,2.5,9.4,0x94a8bc);
    bdTower(g,0,-12.6,9.6,0xaebfd2,true);
    const st=new THREE.Group();st.position.set(-5.4,0,-5.2);g.add(st);
    box(st,.9,1.1,.9,M(0x8a9a8a,.9),0,.55,0);
    cyl(st,.22,.34,1.5,M(0x3fae8a,.6,.3),0,1.85,0);
    sph(st,.3,M(0x3fae8a,.6,.3),0,2.85,0);
    const arm=cyl(st,.09,.11,1.05,M(0x3fae8a,.6,.3),.42,3.15,0);arm.rotation.z=-.7;
    sph(st,.17,new THREE.MeshBasicMaterial({color:0xffd23c}),.78,3.62,0);
    bdLamp(g,4.9,-3.6);bdTree(g,5.3,-4.8,.9,0x3d7d5b);}
  else{bdBuilding(g,-8.6,-8,2.6,6.2,0x9db8c9);bdBuilding(g,8.8,-8,2.6,6.8,0xa8c3a2);
    bdTree(g,-5.2,-4.7,1);bdTree(g,5.2,-4.7,1);}
}
buildBackdrop('dhaka');

/* ---------- Shop, rebuilt per outlet tier ---------- */
const signCanvas=document.createElement('canvas');signCanvas.width=2048;signCanvas.height=384;
const signTex=new THREE.CanvasTexture(signCanvas);signTex.anisotropy=MAX_ANISO;
if('colorSpace' in signTex)signTex.colorSpace=THREE.SRGBColorSpace;
let signText='',signTier=-1;
function drawSign(text,tier){
  if(text===signText&&tier===signTier)return;signText=text;signTier=tier;
  const c=signCanvas.getContext('2d');c.setTransform(2,0,0,2,0,0);
  if(tier===0){ // hand-painted board
    c.fillStyle='#f5e6c4';c.fillRect(0,0,1024,192);
    c.strokeStyle='#0e7a5f';c.lineWidth=14;c.strokeRect(12,12,1000,168);
    c.fillStyle='#0b4d38';
  }else if(tier>=4){
    c.fillStyle='#14101f';c.fillRect(0,0,1024,192);
    c.strokeStyle='#c9a44d';c.lineWidth=8;c.strokeRect(12,12,1000,168);
    c.fillStyle='#ffd98a';c.shadowColor='#f5a623';c.shadowBlur=30;
  }else if(tier===3){
    c.fillStyle='#241a3f';c.fillRect(0,0,1024,192);
    c.strokeStyle='#ffd98a';c.lineWidth=10;c.strokeRect(12,12,1000,168);
    c.fillStyle='#fff3d6';c.shadowColor='#ffb45e';c.shadowBlur=18;
  }else{
    c.fillStyle='#0b3d2e';c.fillRect(0,0,1024,192);
    c.strokeStyle='#f5a623';c.lineWidth=12;c.strokeRect(12,12,1000,168);
    c.fillStyle='#fff6e5';
  }
  c.textAlign='center';c.textBaseline='middle';
  const ownerMark=' • মালিক: ',oi=text.indexOf(ownerMark);
  const mainLine=oi>=0?text.slice(0,oi):text,ownerLine=oi>=0?'মালিক: '+text.slice(oi+ownerMark.length):'';
  let size=ownerLine?76:88;c.font='800 '+size+'px "Hind Siliguri","Baloo Da 2",sans-serif';
  while(c.measureText(mainLine).width>930&&size>40){size-=6;c.font='800 '+size+'px "Hind Siliguri","Baloo Da 2",sans-serif';}
  c.fillText(mainLine,512,ownerLine?72:100);
  if(ownerLine){let os=52;c.font='800 '+os+'px "Hind Siliguri","Baloo Da 2",sans-serif';
   while(c.measureText(ownerLine).width>900&&os>30){os-=4;c.font='800 '+os+'px "Hind Siliguri","Baloo Da 2",sans-serif';}
   c.globalAlpha=.92;c.fillText(ownerLine,512,140);c.globalAlpha=1;}
  c.shadowBlur=0;
  signTex.needsUpdate=true;
}
function posterMesh(text,bg,fg){
  const cv=document.createElement('canvas');cv.width=512;cv.height=512;
  const c=cv.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,512,512);
  c.strokeStyle=fg;c.lineWidth=10;c.strokeRect(18,18,476,476);
  c.fillStyle=fg;c.textAlign='center';c.font='800 120px "Hind Siliguri",sans-serif';
  text.split('\n').forEach((l,i)=>c.fillText(l,256,208+i*152));
  const t=new THREE.CanvasTexture(cv);
  if('colorSpace' in t)t.colorSpace=THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(.8,.8),new THREE.MeshStandardMaterial({map:t,roughness:.9}));
}

let shop=null,flame=null,bulbs=[],bulbMat=null,fanBlades=null,pendants=[];
function disposeGroup(g){
  g.traverse(o=>{
    if(o.geometry)o.geometry.dispose();
    if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{
      if(m.map&&m.map!==signTex&&!Object.values(TEX).includes(m.map))m.map.dispose();
      m.dispose();});}
  });
}
const TIER_SKY=[
 {sky:0x8fd3f4,hemi:.95,sun:1.65,warm:.25,fill:0,disc:0xffe89a,win:0xd8ecf5},
 {sky:0x8fd3f4,hemi:.95,sun:1.65,warm:.55,fill:0,disc:0xffe89a,win:0xd8ecf5},
 {sky:0xffd9a0,hemi:.9,sun:1.5,warm:.8,fill:.15,disc:0xffdf8a,win:0xffe9b8},
 {sky:0x2b3a67,hemi:.55,sun:.55,warm:1.7,fill:.7,disc:0xe8eeff,win:0xfff3b0},
 {sky:0x1c2340,hemi:.48,sun:.45,warm:2.0,fill:.9,disc:0xe8eeff,win:0xfff3b0},
 {sky:0x120e2a,hemi:.42,sun:.4,warm:2.3,fill:1.1,disc:0xf2f5ff,win:0xffe9a8},
];
function buildShop(tier){
  if(shop){scene.remove(shop);disposeGroup(shop);}
  shop=new THREE.Group();scene.add(shop);
  bulbs=[];pendants=[];fanBlades=null;
  const wood=MAT.tex(TEX.wood,.9),bamboo=MAT.tex(TEX.bamboo,.85),tin=MAT.tex(TEX.tin,.55,.55),
        brick=MAT.tex(TEX.brick,.95),plaster=MAT.tex(TEX.plaster,.95),
        marble=MAT.tex(TEX.marble,.25,.05),
        gold=M(0xc9a44d,.32,.85),darkWood=M(0x4a3626,.8),
        glass=new THREE.MeshStandardMaterial({color:0xa8dcf2,transparent:true,opacity:.2,roughness:.08,metalness:.35}),
        steel=M(0xc7ccd1,.3,.85);
  // plaza surface per tier
  plaza.material.dispose();
  plaza.material=tier===0?MAT.tex(TEX.dirt,1):tier<=2?MAT.tex(TEX.pavement,.95)
    :tier===3?MAT.tex(TEX.tileFloor,.5):MAT.tex(TEX.marble,.35);
  street.visible=tier<=2;
  // platform
  if(tier>=2)box(shop,8.2,.22,4.6,tier>=4?marble:MAT.tex(TEX.tileFloor,.6),0,.11,-.9);
  else if(tier===1)box(shop,8.0,.14,4.4,wood,0,.07,-.9);
  // back wall
  const wallMat=tier===0?bamboo:tier===1?plaster:tier===2?brick:tier===3?M(0x5a4a72,.9):M(0x2c2340,.85);
  if(tier===0){ // low bamboo fence + tarpaulin back
    box(shop,7.4,1.15,.12,bamboo,0,.58,-2.2);
    const tarp=box(shop,7.4,2.1,.05,M(0x3d7bd9,.95),0,2.2,-2.24);tarp.rotation.x=.04;
  }else{
    box(shop,7.6,3.6,.28,wallMat,0,1.98,-2.2);
    if(tier>=3){ // glowing windows on back wall
      [-2.5,2.5].forEach(x=>{
        box(shop,1.5,1.7,.08,gold,x,2.35,-2.02);
        const win=new THREE.Mesh(new THREE.PlaneGeometry(1.32,1.52),
          new THREE.MeshBasicMaterial({color:tier>=4?0xffd98a:0xffe2ae}));
        win.position.set(x,2.35,-1.97);shop.add(win);
        box(shop,.06,1.52,.04,gold,x,2.35,-1.95);
      });
      // warm lit centre panel BEHIND mama (backdrop, never in front)
      box(shop,1.9,2.1,.06,gold,0,2.3,-2.03);
      const glow=new THREE.Mesh(new THREE.PlaneGeometry(1.7,1.9),
        new THREE.MeshBasicMaterial({color:tier>=4?0xffe0ae:0xffd9a0}));
      glow.position.set(0,2.3,-1.99);shop.add(glow);
    }
  }
  // side walls / glass
  if(tier===2){box(shop,.28,3.4,2.2,brick,-3.75,1.9,-1.2);box(shop,.28,3.4,2.2,brick,3.75,1.9,-1.2);}
  if(tier>=3){
    const gl=box(shop,.07,3.3,2.3,glass,-3.75,1.95,-1.15),gr=box(shop,.07,3.3,2.3,glass,3.75,1.95,-1.15);
    gl.castShadow=gr.castShadow=false;
    box(shop,.14,.14,2.3,gold,-3.75,3.62,-1.15);box(shop,.14,.14,2.3,gold,3.75,3.62,-1.15);
    if(tier===5){ // glass front = two SIDE panels; centre doorway stays OPEN.
      // Never put a solid panel centre-front: it hides mama/helper (the big
      // dark-brown block in Iron's screenshot was exactly that).
      const doorGlass=new THREE.MeshStandardMaterial({color:0xbfe6f7,transparent:true,opacity:.13,roughness:.08,metalness:.3});
      [-2.72,2.72].forEach(x=>{const gf=box(shop,2.05,3.3,.06,doorGlass,x,1.95,.02);gf.castShadow=false;});
      box(shop,.12,3.3,.12,gold,-1.68,1.95,.02);box(shop,.12,3.3,.12,gold,1.68,1.95,.02);
      box(shop,.1,3.3,.1,gold,-3.72,1.95,.02);box(shop,.1,3.3,.1,gold,3.72,1.95,.02);
      box(shop,3.48,.14,.12,gold,0,3.55,.02); // thin lintel above open doorway
      box(shop,2.05,.1,.1,gold,-2.72,.32,.02);box(shop,2.05,.1,.1,gold,2.72,.32,.02);}
  }
  // posts / pillars
  const postMat=tier===0?bamboo:tier===1?wood:tier===2?brick:tier===3?darkWood:gold;
  const postR=tier>=3?.17:.14;
  [[-3.6,-.55],[3.6,-.55],[-3.6,-2.05],[3.6,-2.05]].forEach(([x,z])=>{
    if(tier>=3)box(shop,postR*2,4.2,postR*2,postMat,x,2.1,z);
    else cyl(shop,postR,postR*1.15,4.1,postMat,x,2.05,z,10);
    if(tier>=4)box(shop,.44,.3,.44,gold,x,.15,z);
  });
  // roof / awning
  if(tier===0){ // slanted corrugated tin roof
    const roof=box(shop,8.3,.08,3.1,tin,0,4.15,-1.15);roof.rotation.x=.24;
    const edge=box(shop,8.3,.16,.06,wood,0,3.78,.32);
  }else if(tier===1){ // striped fabric awning with scallop edge
    const awn=box(shop,8.2,.07,2.6,MAT.tex(stripeTex('#0e7a5f','#fff6e5'),.95),0,4.12,-1.05);
    awn.rotation.x=.3;
    for(let i=0;i<13;i++)sph(shop,.17,M(i%2?0xfff6e5:0x0e7a5f,.95),-3.85+i*.64,3.72,.18,.55);
  }else if(tier===2){ // tiled roof
    const roof=box(shop,8.5,.16,3.3,MAT.tex(TEX.roofTile,.9),0,4.25,-1.1);roof.rotation.x=.22;
    box(shop,8.5,.2,.14,wood,0,3.9,.45);
  }else{ // flat cafe canopy with trim + fascia
    box(shop,8.5,.22,3.5,tier>=4?M(0x1d1730,.7):darkWood,0,4.32,-1.05);
    box(shop,8.5,.3,.12,gold,0,4.12,.68);
    box(shop,8.5,.1,3.5,tier===5?marble:darkWood,0,4.48,-1.05);
  }
  // signboard
  const signY=tier===0?4.62:4.86;
  const sign=new THREE.Mesh(new THREE.BoxGeometry(tier===0?4.2:4.9,tier===0?.78:.9,.14),
    [M(0x0b3d2e),M(0x0b3d2e),M(0x0b3d2e),M(0x0b3d2e),
     new THREE.MeshBasicMaterial({map:signTex}),M(0x0b3d2e)]);
  sign.position.set(0,signY,-.7);sign.castShadow=true;shop.add(sign);
  if(tier===0){const r1=cyl(shop,.025,.025,.5,bamboo,-1.7,4.25,-.7,6);const r2=cyl(shop,.025,.025,.5,bamboo,1.7,4.25,-.7,6);}
  if(tier>=4){ // neon glow strip under sign
    const neon=box(shop,5.1,.06,.06,new THREE.MeshBasicMaterial({color:0xffb45e}),0,signY-.55,-.62);
    neon.castShadow=false;
  }
  // shelf + jars (not at premium: back-bar shelves with bottles)
  const shelfY=tier>=4?2.9:3.0;
  box(shop,5.8,.11,.52,tier>=4?gold:wood,0,shelfY,-1.92);
  if(tier>=4)box(shop,5.8,.09,.44,gold,0,shelfY+.62,-1.96);
  const jarCols=[0xe8a13c,0xc96a2b,0x7ec8f2,0xe88bb0,0x9ad17a,0xf5d76e];
  jarCols.forEach((c,i)=>{
    const x=-2.4+i*.96;
    if(tier>=4){ // syrup bottles
      cyl(shop,.11,.13,.5,M(c,.25,.1),x,shelfY+.32,-1.92,10);
      cyl(shop,.045,.07,.18,steel,x,shelfY+.66,-1.92,8);
      cyl(shop,.1,.12,.4,M(jarCols[(i+3)%6],.25,.1),x+.42,shelfY+.95,-1.96,10);
    }else{
      const jar=cyl(shop,.17,.19,.44,new THREE.MeshStandardMaterial({color:c,roughness:.2,metalness:.05,transparent:true,opacity:.88}),x,shelfY+.28,-1.92,12);
      cyl(shop,.19,.19,.07,tier===0?bamboo:wood,x,shelfY+.53,-1.92,12);
    }
  });
  // posters / menu board
  if(tier<=2){
    const p1=posterMesh('চা\n১০৳','#fff8e1','#0b3d2e');p1.position.set(-3.0,2.35,-2.02);shop.add(p1);
    const p2=posterMesh('সিঙ্গারা\n১৫৳','#fff8e1','#8a4a12');p2.position.set(3.0,2.35,-2.02);shop.add(p2);
  }else{
    const mb=posterMesh('মেনু\n☕🍵','#1d1730','#ffd98a');mb.scale.setScalar(1.35);
    mb.position.set(-3.0,2.3,-2.02);shop.add(mb);
    const art=posterMesh('🫖\n✨','#2c2340','#ffd98a');art.position.set(3.0,2.35,-2.02);shop.add(art);
    // AC unit
    box(shop,1.15,.42,.3,M(0xe8ecef,.5,.3),2.9,3.35,-1.95);
    for(let i=0;i<4;i++)box(shop,1.0,.04,.03,0xb9c0c7,2.9,3.22+i*.09,-1.79);
  }
  // counter
  const counterMat=tier===0?wood:tier===1?wood:tier===2?brick:tier===3?darkWood:marble;
  box(shop,6.9,1.1,1.05,counterMat,0,.68,-.95);
  box(shop,7.1,.13,1.24,tier>=4?marble:tier===0?bamboo:wood,0,1.3,-.95);
  if(tier<=1)for(let i=0;i<7;i++)box(shop,.07,.95,.04,M(0x7a5228,.9),-3.0+i*1.0,.68,-.41);
  if(tier===2){ // glass display case with snacks
    const dc=box(shop,2.2,.62,.8,glass,1.9,1.68,-.95);dc.castShadow=false;
    box(shop,2.3,.07,.9,steel,1.9,2.02,-.95);
    for(let i=0;i<4;i++)cone(shop,.16,.22,M(0xe8b45a,.8),1.25+i*.44,1.5,-.95);
  }
  if(tier>=4)box(shop,6.9,.1,.06,gold,0,1.12,-.4);
  // counter-front inset panels + centre emblem so the front is never a blank block
  [-2.2,0,2.2].forEach(x=>box(shop,1.7,.72,.04,tier>=3?M(0x6e5570,.85):M(0x8a5f34,.9),x,.68,-.4));
  const emblem=cyl(shop,.3,.3,.06,tier>=3?gold:M(0x0e7a5f,.7),0,.72,-.36,24);
  emblem.rotation.x=Math.PI/2;
  const emblemIn=cyl(shop,.19,.19,.07,M(0xfff6e5,.6),0,.72,-.36,24);emblemIn.rotation.x=Math.PI/2;
  // stove + kettle (clay stove -> gas -> espresso machine)
  if(tier===0){
    cyl(shop,.42,.52,.42,M(0x9a5a3a,1),-1.65,1.15,-.95,12); // clay chula on crate
    box(shop,.95,.72,.95,wood,-1.65,.5,-.95);
  }else if(tier>=4){
    box(shop,1.0,.78,.8,steel,-2.95,1.76,-1.2); // espresso machine, far left (clear of helper)
    box(shop,.88,.1,.6,M(0x2b2b33,.4,.6),-2.95,2.2,-1.2);
    cyl(shop,.07,.07,.3,steel,-3.15,1.5,-.78,8);cyl(shop,.07,.07,.3,steel,-2.75,1.5,-.78,8);
    sph(shop,.06,new THREE.MeshBasicMaterial({color:0xff5a4e}),-2.6,2.05,-.8);
    cyl(shop,.4,.46,.16,M(0x3a3a3a,.6,.5),-1.65,1.42,-.95,14);
  }else{
    cyl(shop,.4,.46,.17,M(0x3a3a3a,.6,.5),-1.65,1.42,-.95,14);
    cyl(shop,.3,.3,.05,M(0x222222,.7,.4),-1.65,1.53,-.95,14);
  }
  flame=cone(shop,.19,.4,new THREE.MeshBasicMaterial({color:0xff8c2e,transparent:true,opacity:.92}),-1.65,tier===0?1.48:1.66,-.95);
  flame.castShadow=false;
  const kettle=new THREE.Group();kettle.position.set(-1.65,tier===0?1.34:1.52,-.95);shop.add(kettle);
  const kBody=sph(kettle,.35,steel,0,.3,0,.88);
  cyl(kettle,.16,.2,.1,steel,0,.58,0,12);
  const spout=cyl(kettle,.04,.09,.44,steel,-.37,.47,0,8);spout.rotation.z=.95;
  const handle=new THREE.Mesh(new THREE.TorusGeometry(.25,.035,8,20,Math.PI),M(0x2b2b2b,.7));
  handle.position.y=.56;handle.castShadow=true;kettle.add(handle);
  sph(kettle,.07,M(0x222222,.6),0,.66,0);
  // counter goodies
  [-.45,.2,.85].forEach((x,i)=>{
    cyl(shop,.13,.09,.2,M(0xffffff,.25),x,1.47,-.78,12);
    cyl(shop,.115,.115,.03,M(i?0x7a3b12:0xa85a18,.35),x,1.58,-.78,12);
    const saucer=cyl(shop,.17,.12,.025,M(0xffffff,.25),x,1.38,-.78,14);
  });
  const biscuitJar=cyl(shop,.3,.32,.62,new THREE.MeshStandardMaterial({color:0xf5c96e,roughness:.15,transparent:true,opacity:.9}),1.65,1.68,-1.08,14);
  cyl(shop,.33,.33,.07,steel,1.65,2.02,-1.08,14);
  if(tier!==2){
    cyl(shop,.36,.28,.05,steel,2.55,1.4,-.85,16);
    cone(shop,.17,.23,M(0xe8b45a,.8),2.4,1.54,-.85);cone(shop,.17,.23,M(0xdd9f3e,.8),2.7,1.54,-.8);
    cone(shop,.15,.2,M(0xe2a94e,.8),2.55,1.72,-.83);
  }
  // hanging bulb / string lights / pendants
  bulbMat=new THREE.MeshBasicMaterial({color:tier>=3?0xffc46e:0xffd98a});
  if(tier===0){
    cyl(shop,.02,.02,.7,M(0x333333,.8),0,3.55,-.6,6);
    const b=sph(shop,.11,bulbMat,0,3.16,-.6);b.castShadow=false;bulbs.push(b);
    cyl(shop,.09,.13,.12,M(0x2e7d6b,.6,.4),0,3.3,-.6,10);
  }else if(tier<=3){
    const wirePts=[];
    for(let i=0;i<=20;i++){const x=-3.5+i*.35;wirePts.push(new THREE.Vector3(x,3.68-Math.sin(i/20*Math.PI)*.3,-.5));}
    const wire=new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts),
      new THREE.LineBasicMaterial({color:0x2b2b2b}));
    shop.add(wire);
    for(let i=0;i<11;i++){
      const x=-3.4+i*.68,y=3.66-Math.sin(i/10*Math.PI)*.3;
      cyl(shop,.025,.025,.12,M(0x333333,.8),x,y+.02,-.5,6);
      const b=sph(shop,.08,bulbMat,x,y-.1,-.5);b.castShadow=false;bulbs.push(b);
    }
  }else{
    [-2.4,0,2.4].forEach(x=>{
      cyl(shop,.018,.018,.85,M(0x222222,.7),x,3.85,-.8,6);
      cone(shop,.34,.34,gold,x,3.32,-.8);
      const b=sph(shop,.11,bulbMat,x,3.16,-.8);b.castShadow=false;bulbs.push(b);pendants.push(b);
    });
    if(tier===5){ // chandelier ring
      const ring=new THREE.Mesh(new THREE.TorusGeometry(.85,.05,8,36),gold);
      ring.rotation.x=Math.PI/2;ring.position.set(0,3.55,1.6);shop.add(ring);
      for(let i=0;i<10;i++){const a=i/10*Math.PI*2;
        const b=sph(shop,.075,bulbMat,Math.cos(a)*.85,3.62,1.6+Math.sin(a)*.85);
        b.castShadow=false;bulbs.push(b);}
      cyl(shop,.02,.02,1.0,M(0x222222,.7),0,4.1,1.6,6);
    }
  }
  // ceiling fan (tea shop / tea house)
  if(tier===2||tier===3){
    cyl(shop,.035,.035,.55,M(0x555555,.6,.5),0,3.95,-1.3,8);
    fanBlades=new THREE.Group();fanBlades.position.set(0,3.68,-1.3);shop.add(fanBlades);
    sph(fanBlades,.14,M(0x8a8f96,.4,.7),0,0,0);
    for(let i=0;i<3;i++){const bl=box(fanBlades,1.15,.03,.3,M(0xb9c0c7,.5,.6),.68,0,0);
      const holder=new THREE.Group();holder.rotation.y=i/3*Math.PI*2;
      fanBlades.remove(bl);holder.add(bl);fanBlades.add(holder);}
  }
  // plants
  if(tier>=2){
    [-3.3,3.3].forEach(x=>{
      cyl(shop,.3,.24,.5,M(tier>=4?0x2c2340:0xb45a3c,.9),x,.45,.55,12);
      sph(shop,.42,MAT.leaf(0x2e8b57),x,1.05,.55,1.15);
      sph(shop,.3,MAT.leaf(0x3aa66a),x+.25,.85,.65);
      sph(shop,.26,MAT.leaf(0x257a4a),x-.24,.9,.45);
    });
  }
  buildFurniture(tier,{wood,gold,darkWood,marble,steel});
  // sky / lighting per tier
  const L=TIER_SKY[tier];
  if(curEvent!=='rain'){
    scene.background.set(L.sky);scene.fog.color.set(L.sky);
    hemi.intensity=L.hemi;applySky(L.sky,tier>=3);
    reflUni.uSky.value.set(L.sky);reflUni.uStrength.value=tier>=3?.72:.5;
    shaftMat.uniforms.uStrength.value=tier>=3?.22:.15;
    shaftMat.uniforms.uColor.value.set(tier>=3?0xffc46e:0xffdf9e);
  }
  sun.intensity=L.sun;warm.intensity=L.warm;fill.intensity=L.fill;
  sunDisc.material.color.set(L.disc);
  windowMats.forEach(m=>m.color.set(L.win));
}
function buildFurniture(tier,mat){
  const g=new THREE.Group();shop.add(g);
  const {wood,gold,darkWood,marble,steel}=mat;
  function bench(x,z,ry){
    const b=new THREE.Group();b.position.set(x,0,z);b.rotation.y=ry;g.add(b);
    if(tier===0){ // plastic stools row / crate bench
      box(b,1.8,.09,.44,wood,0,.46,0);
      box(b,.4,.44,.4,wood,-.62,.22,0);box(b,.4,.44,.4,wood,.62,.22,0);
    }else if(tier>=3){ // sofa bench
      const fab=M(tier>=4?0x4a3a72:0x6e4a5a,.95);
      box(b,1.9,.3,.62,fab,0,.4,0);
      box(b,1.9,.42,.16,fab,0,.66,.3); // low back: never hides customers
      box(b,.24,.42,.62,fab,-.95,.56,0);box(b,.24,.42,.62,fab,.95,.56,0);
      box(b,.55,.14,.5,M(0xf5a623,.95),-.45,.6,.05);
      box(b,.55,.14,.5,M(0x14957a,.95),.45,.6,.05);
    }else{
      box(b,1.8,.1,.44,wood,0,.48,0);
      box(b,1.8,.34,.07,wood,0,.82,.24);
      box(b,.12,.48,.38,darkWood,-.72,.24,0);box(b,.12,.48,.38,darkWood,.72,.24,0);
    }
  }
  function table(x,z){
    if(tier===0){box(g,.85,.62,.85,wood,x,.31,z);box(g,.95,.07,.95,wood,x,.66,z);}
    else if(tier>=4){
      cyl(g,.55,.55,.06,marble,x,.76,z,20);
      cyl(g,.06,.09,.74,gold,x,.38,z,10);
      cyl(g,.34,.38,.05,gold,x,.03,z,16);
      cyl(g,.1,.07,.15,M(0xffffff,.25),x+.22,.87,z+.1,10);
    }else{
      cyl(g,.52,.52,.07,tier===3?darkWood:M(0xfff6e5,.7),x,.74,z,18);
      cyl(g,.06,.08,.72,darkWood,x,.37,z,8);
      cyl(g,.1,.07,.15,M(0xffffff,.25),x+.2,.85,z+.08,10);
    }
  }
  function chair(x,z,ry){
    const c=new THREE.Group();c.position.set(x,0,z);c.rotation.y=ry;g.add(c);
    if(tier===0){cyl(c,.26,.3,.46,M(0x3d7bd9,.8),0,.23,0,12);}
    else if(tier>=4){
      const fab=M(0x3d2c5a,.95);
      box(c,.62,.3,.58,fab,0,.42,0);box(c,.62,.66,.16,fab,0,.82,.26);
      box(c,.16,.44,.58,fab,-.36,.6,0);box(c,.16,.44,.58,fab,.36,.6,0);
      [[-.26,-.2],[.26,-.2],[-.26,.2],[.26,.2]].forEach(([lx,lz])=>cyl(c,.035,.045,.3,gold,lx,.15,lz,8));
    }else{
      box(c,.52,.08,.5,wood,0,.47,0);
      box(c,.52,.55,.07,wood,0,.82,.24);
      [[-.21,-.19],[.21,-.19],[-.21,.19],[.21,.19]].forEach(([lx,lz])=>box(c,.07,.47,.07,darkWood,lx,.24,lz));
    }
  }
  bench(-2.7,3.05,.12);bench(2.7,3.05,-.12); // no centre bench blocking the view
  table(-2.5,1.85);table(2.5,1.85);
  if(tier>=2){chair(-3.6,1.85,1.2);chair(3.6,1.85,-1.2);}
  if(tier>=4){chair(-1.35,3.15,.5);chair(1.35,3.15,-.5);}
}

/* ---------- Characters (realistic proportions) ---------- */
function limb(parent,x,y,z,len,r,c){
  const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);
  cyl(g,r*.82,r,len,c,0,-len/2,0,10);
  return g;
}
function makePerson(o){
  const g=new THREE.Group();
  const skin=MAT.skin(o.skin),cloth=M(o.cloth,.92),cloth2=M(o.cloth2,.92),hairM=M(o.hair,.95);
  const kid=o.type==='kid';
  g.scale.setScalar(kid?.74:1);
  const long=['panjabi','old'].includes(o.type),dress=['saree','hijab'].includes(o.type);
  // legs / lower garment
  if(dress){
    cyl(g,.27,.44,.98,cloth,0,.49,0,14);
    if(o.type==='saree')cyl(g,.30,.38,.3,M(0xf5a623,.85),0,.8,0,14);
  }else if(long||o.type==='rickshaw'){
    cyl(g,.30,.36,.74,MAT.tex(TEX.lungi,.95),0,.64,0,14);
    limb(g,-.14,.32,0,.32,.075,skin);limb(g,.14,.32,0,.32,.075,skin);
  }else if(kid){
    box(g,.46,.32,.32,cloth2,0,.64,0);
    limb(g,-.13,.48,0,.44,.07,skin);limb(g,.13,.48,0,.44,.07,skin);
  }else{
    limb(g,-.14,.84,0,.82,.10,cloth2);limb(g,.14,.84,0,.82,.10,cloth2);
  }
  // shoes / sandals
  const shoeC=o.type==='vip'||o.type==='office'?0x26221e:0x5d3a1a;
  box(g,.17,.08,.32,M(shoeC,.7),-.15,.04,.06);box(g,.17,.08,.32,M(shoeC,.7),.15,.04,.06);
  // torso (tapered, shoulders)
  const torsoH=long?.92:.76,torsoY=long?1.3:1.24;
  const torso=cyl(g,.27,.35,torsoH,cloth,0,torsoY,0,14);
  torso.scale.z=.78;
  sph(g,.27,cloth,0,torsoY+torsoH/2-.06,0,.62).scale.z=.78; // shoulders
  if(long){ // panjabi buttons + collar
    box(g,.16,.1,.04,M(0xfff6e5,.9),0,1.68,.21);
    [.55,.38,.21].forEach(dy=>sph(g,.028,M(0xffd98a,.4,.6),0,torsoY+dy,.255));
  }
  if(o.type==='vip'){
    box(g,.28,.52,.05,M(0xffffff,.85),0,1.34,.235);
    box(g,.1,.48,.06,M(0xf5a623,.6),0,1.3,.26);
    sph(g,.055,M(0xffd23c,.3,.8),0,1.14,.28);
    box(g,.13,.09,.03,M(0xffffff,.85),.17,1.48,.24);
  }
  if(o.type==='office'){box(g,.32,.5,.04,M(0xffffff,.85),0,1.32,.235);box(g,.09,.46,.05,cloth2,0,1.28,.26);}
  if(o.type==='saree'){const drape=box(g,.15,.85,.04,M(0xf5a623,.85),.07,1.26,.25);drape.rotation.z=.7;}
  if(o.gamcha){
    const gm=box(g,.16,.95,.04,MAT.tex(stripeTex('#d94f4f','#fff6e5'),.95),-.13,1.24,.25);gm.rotation.z=.26;
  }
  if(o.apron)box(g,.48,.72,.05,M(0x2b2b33,.9),0,1.14,.26);
  if(o.type==='student'){
    box(g,.46,.6,.24,cloth2,0,1.27,-.32);
    box(g,.3,.34,.06,M(0xffffff,.9),0,1.3,-.46);
  }
  // arms with sleeves + hands
  const armL=limb(g,-.37,1.56,0,.6,.085,cloth),armR=limb(g,.37,1.56,0,.6,.085,cloth);
  sph(armL,.09,skin,0,-.64,0);sph(armR,.09,skin,0,-.64,0);
  armL.rotation.z=.2;armR.rotation.z=-.2;
  // neck + head
  cyl(g,.09,.11,.18,skin,0,1.74,0,10);
  const headG=new THREE.Group();headG.position.y=1.98;g.add(headG);
  const skull=sph(headG,.255,skin,0,0,0,1.14);skull.scale.z=.94;
  sph(headG,.06,skin,-.255,-.01,0);sph(headG,.06,skin,.255,-.01,0);
  sph(headG,.045,skin,0,-.05,.24); // nose
  const eyeM=new THREE.MeshBasicMaterial({color:0x201612});
  const whiteM=new THREE.MeshBasicMaterial({color:0xffffff});
  if(o.type==='vip'){
    box(headG,.46,.13,.05,M(0x14141c,.35,.4),0,.045,.215);
    box(headG,.16,.03,.02,new THREE.MeshBasicMaterial({color:0x8fd3f4}),-.12,.07,.245);
  }else{
    [-.095,.095].forEach(x=>{
      const w=sph(headG,.042,whiteM,x,.045,.225);w.castShadow=false;w.scale.z=.55;
      const p=sph(headG,.021,eyeM,x,.045,.252);p.castShadow=false;
    });
  }
  const browL=box(headG,.11,.025,.02,hairM,-.095,.135,.235);
  const browR=box(headG,.11,.025,.02,hairM,.095,.135,.235);
  const mouth=box(headG,.13,.03,.02,M(0x7c2d12,.7),0,-.135,.225);
  const cheekM=new THREE.MeshStandardMaterial({color:0xe88a8a,roughness:.9,transparent:true,opacity:.55});
  sph(headG,.05,cheekM,-.16,-.06,.19);sph(headG,.05,cheekM,.16,-.06,.19);
  if(o.beard){
    const b=sph(headG,.23,M(o.type==='old'?0xe8e4da:o.hair,.98),0,-.16,.07,.95);
    b.scale.z=.75;
    box(headG,.2,.05,.04,M(o.type==='old'?0xe8e4da:o.hair,.98),0,-.095,.225); // moustache
  }
  // hair / headwear
  if(o.type==='hijab'){
    const h=sph(headG,.32,cloth,0,.05,-.04,1.14);h.scale.z=.96;
    const face=sph(headG,.225,skin,0,-.015,.075,1.1);face.scale.z=.9;
    [-.095,.095].forEach(x=>{
      const w=sph(headG,.042,whiteM,x,.045,.27);w.castShadow=false;w.scale.z=.55;
      const p=sph(headG,.021,eyeM,x,.045,.297);p.castShadow=false;
    });
    box(headG,.13,.03,.02,M(0x7c2d12,.7),0,-.135,.27);
    cyl(g,.3,.42,.5,cloth,0,1.52,0,14); // shoulder drape
  }else if(o.type==='saree'){
    sph(headG,.275,hairM,0,.09,-.05,.85);sph(headG,.12,hairM,0,.31,-.14);
    sph(headG,.04,M(0xc22f35,.6),0,.15,.24);
    sph(headG,.04,M(0xf5a623,.35,.8),-.26,-.1,0);sph(headG,.04,M(0xf5a623,.35,.8),.26,-.1,0);
  }else if(o.type==='rickshaw'){
    cyl(headG,.29,.31,.22,MAT.tex(stripeTex('#e0653a','#fff6e5'),.95),0,.19,0,14);
    sph(headG,.09,cloth2,.3,.13,0);
    box(headG,.1,.3,.04,cloth2,.32,-.05,-.05);
  }else if(o.type==='old'){
    sph(headG,.11,M(0xe8e4da,.98),-.23,.1,-.04);sph(headG,.11,M(0xe8e4da,.98),.23,.1,-.04);
    const gm=new THREE.MeshBasicMaterial({color:0x333333});
    [-.095,.095].forEach(x=>{const t=new THREE.Mesh(new THREE.TorusGeometry(.072,.012,6,20),gm);
      t.position.set(x,.045,.25);headG.add(t);});
    box(headG,.06,.015,.015,gm,0,.055,.25);
  }else if(kid||o.cap){
    sph(headG,.27,hairM,0,.09,-.04,.8);
    cyl(headG,.285,.295,.15,M(o.capColor||0xe5484d,.85),0,.21,0,14);
    box(headG,.3,.04,.26,M(o.capColor||0xe5484d,.85),0,.155,.3);
  }else if(o.type==='student'){
    sph(headG,.275,hairM,0,.1,-.04,.85);
    cone(headG,.085,.22,hairM,-.12,.33,0);cone(headG,.085,.26,hairM,.04,.35,0);cone(headG,.08,.2,hairM,.17,.31,0);
  }else{
    sph(headG,.275,hairM,0,.09,-.05,.82);
  }
  if(o.type==='office'){box(g,.42,.32,.13,M(0x7a4a2b,.8),.55,.42,.08);box(g,.42,.06,.14,M(0xf5a623,.6),.55,.52,.08);}
  if(o.type==='old'){const cane=cyl(g,.022,.022,.95,M(0x8a5a2b,.85),.52,.48,.14,8);cane.rotation.z=.08;}
  if(o.type==='saree'){box(g,.32,.26,.11,M(0x8a4a6b,.85),.53,.55,.1);}
  contactAO(g,0,.05,.52,.42,.18);g.userData={armL,armR,headG,browL,browR,mouth,torso};
  return g;
}
let chaWala=makePerson({type:'panjabi',skin:0xa8703f,cloth:0x0e7a5f,cloth2:0x2e7d6b,hair:0x241812,beard:true,gamcha:true});
chaWala.position.set(.35,0,-1.58);scene.add(chaWala);
const pourKettle=new THREE.Group();
sph(pourKettle,.19,M(0xc7ccd1,.3,.85),0,0,0,.88);
const pkSpout=cyl(pourKettle,.028,.055,.28,M(0x9aa1a8,.35,.85),-.22,.11,0,8);pkSpout.rotation.z=1.0;
pourKettle.position.set(0,-.7,.16);chaWala.userData.armR.add(pourKettle);
cyl(chaWala.userData.armL,.085,.065,.14,M(0xeaf7ff,.2),0,-.7,.13,10);
let helper=null;
function setHelper(on){
  if(on&&!helper){
    helper=makePerson({type:'kid',skin:0xb07a45,cloth:0xf08a1d,cloth2:0x2a5aa8,hair:0x1d1512,cap:true,capColor:0xe5484d});
    helper.position.set(-2.05,0,-1.45);helper.scale.setScalar(.82);
    cyl(helper.userData.armL,.29,.29,.035,M(0xc7ccd1,.3,.85),0,-.68,.18,16);
    cyl(helper.userData.armL,.075,.055,.12,M(0xffffff,.25),-.11,-.6,.18,10);
    cyl(helper.userData.armL,.075,.055,.12,M(0xffffff,.25),.11,-.6,.18,10);
    scene.add(helper);
  }
  if(helper)helper.visible=!!on;
}

/* ---------- Particles: steam, rain, coins, confetti ---------- */
function makePoints(n,color,size,opacity,vertexColors){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
  const mat=new THREE.PointsMaterial({color,size,transparent:true,opacity,depthWrite:false,vertexColors:!!vertexColors});
  const p=new THREE.Points(geo,mat);p.frustumCulled=false;scene.add(p);return p;
}
const dust=makePoints(QUALITY.level>=2?130:60,0xffe2a8,.055,.55);
const dustData=Array.from({length:dust.geometry.attributes.position.count},
 ()=>({x:(Math.random()-.5)*7,y:.3+Math.random()*3.6,z:-1.4+Math.random()*3.4,p:Math.random()*6.28}));
const steam=makePoints(46,0xffffff,.15,.5);
const steamData=Array.from({length:46},()=>({t:Math.random()}));
const rain=makePoints(750,0x9fd0ff,.09,.75);rain.visible=false;
const rainData=Array.from({length:750},()=>({x:(Math.random()-.5)*23,y:Math.random()*11,z:(Math.random()-.5)*15+1}));
const bursts=[];
function coinBurst(pos,n=26){
  const p=makePoints(n,0xffd23c,.16,1);
  const vel=Array.from({length:n},()=>({x:(Math.random()-.5)*2.6,y:2.2+Math.random()*2.2,z:(Math.random()-.5)*2.6}));
  const arr=p.geometry.attributes.position.array;
  for(let i=0;i<n;i++){arr[i*3]=pos.x;arr[i*3+1]=pos.y;arr[i*3+2]=pos.z;}
  bursts.push({p,vel,t:0,grav:5.5,life:1.1});
}
function confettiBurst(){
  const n=180,p=makePoints(n,0xffffff,.17,1,true);
  const cols=[0xffd23c,0xe5484d,0x17a589,0x3d7bd9,0xe88bb0,0xf08a1d];
  const colArr=new Float32Array(n*3),arr=p.geometry.attributes.position.array;
  const vel=[];
  for(let i=0;i<n;i++){
    arr[i*3]=(Math.random()-.5)*7;arr[i*3+1]=4.6+Math.random()*1.6;arr[i*3+2]=-.6+Math.random()*2.4;
    const c=new THREE.Color(cols[i%cols.length]);
    colArr[i*3]=c.r;colArr[i*3+1]=c.g;colArr[i*3+2]=c.b;
    vel.push({x:(Math.random()-.5)*1.6,y:-.4-Math.random()*.8,z:(Math.random()-.5)*1.2});
  }
  p.geometry.setAttribute('color',new THREE.BufferAttribute(colArr,3));
  bursts.push({p,vel,t:0,grav:1.1,life:2.6,flutter:true});
}
G.celebrate=function(){
  confettiBurst();
  coinBurst(new THREE.Vector3(0,2.4,.4),40);
  coinBurst(new THREE.Vector3(-2.6,2.0,.6),24);
  coinBurst(new THREE.Vector3(2.6,2.0,.6),24);
  chaWala.userData.serveT=0;
};
const flyers=[];
const ITEM_COLORS={rong:0xc96a2b,dudh:0xffffff,biscuit:0xd9a45a,singara:0xe8b45a,bon:0xf0c078,lebu:0xf5d76e,ada:0xe8d8a8,coffee:0x7a3b12,cake:0xe88bb0,malai:0xf6e3c2};
function flyItem(from,to,itemId){
  const g=new THREE.Group();
  cyl(g,.12,.085,.19,M(0xffffff,.25),0,0,0,12);
  cyl(g,.105,.105,.035,sss(new THREE.MeshStandardMaterial({color:ITEM_COLORS[itemId]||0xa85a18,roughness:.28,envMapIntensity:.7}),0xff8a3c,.5),0,.1,0,12);
  g.position.copy(from);scene.add(g);
  flyers.push({g,from:from.clone(),to:to.clone(),t:0});
}

/* ---------- Customers sync ---------- */
const actors=new Map();
let menuIcons={};
function seatX(i,total){const span=Math.min(6.4,total*1.55);return total<=1?0:-span/2+span*(i/(total-1));}
function bubbleFor(c){
  const d=document.createElement('div');d.className='bubble3d'+(c.vip?' vip':'')+(c.golden?' golden':'');
  d.innerHTML='<div class="bStory"></div><div class="bOrder"></div><div class="bPatience"><i></i></div>';
  bubblesEl.appendChild(d);return d;
}
G.sync=function(customers,menu,totalSeats){
  menuIcons={};(menu||[]).forEach(m=>menuIcons[m.id]=m.icon);
  const seen=new Set();
  customers.forEach((c,i)=>{
    seen.add(c.id);
    let a=actors.get(c.id);
    if(!a){
      const group=makePerson({type:c.type,skin:c.skin,cloth:c.cloth,cloth2:c.cloth2,hair:c.hair,
        beard:(c.type==='panjabi'&&c.variant%2===0)||c.type==='rickshaw'||c.type==='old'});
      const fromLeft=i%2===0;
      group.position.set(fromLeft?-8.5:8.5,0,2.15);
      group.rotation.y=fromLeft?Math.PI/2:-Math.PI/2;
      scene.add(group);
      a={group,bubble:bubbleFor(c),state:'enter',phase:Math.random()*6.28,exitDir:fromLeft?-1:1};
      actors.set(c.id,a);
    }
    a.data=c;a.seatX=seatX(i,Math.max(totalSeats||customers.length,customers.length));
    a.seatZ=2.1+(i%2)*.55;
    if(c.leaving&&a.state!=='exit'){a.state='exit';a.exitT=0;a.exitMood=c.leaving;}
    const orderHtml=(c.golden?'<span>✨</span>':'')+c.order.map(o=>'<span class="'+(o.done?'done':'')+'">'+(menuIcons[o.id]||'🍵')+'</span>').join('');
    const bo=a.bubble.querySelector('.bOrder');
    if(bo._h!==orderHtml){bo.innerHTML=orderHtml;bo._h=orderHtml;}
    const bs=a.bubble.querySelector('.bStory');
    if(bs&&bs._t!==(c.tag||'')){bs._t=c.tag||'';bs.textContent=c.tag||'';bs.style.display=c.tag?'block':'none';}
    a.bubble.classList.toggle('golden',!!c.golden);
    const pct=Math.max(0,Math.min(100,c.patience/c.maxPatience*100));
    const bar=a.bubble.querySelector('.bPatience i');
    bar.style.width=pct+'%';a.bubble.classList.toggle('low',pct<30);
  });
  actors.forEach((a,id)=>{
    if(!seen.has(id)&&a.state!=='exit'){a.state='exit';a.exitT=0;a.exitMood=(a.data&&a.data.leaving)||'happy';}
  });
};
G.serveFx=function(customerId,itemId,byHelper){
  const a=actors.get(customerId);if(!a)return;
  const from=new THREE.Vector3();
  (byHelper&&helper?helper:chaWala).getWorldPosition(from);from.y=1.55;from.z+=.4;
  const to=a.group.position.clone();to.y=1.45;
  flyItem(from,to,itemId);
  (byHelper&&helper?helper:chaWala).userData.serveT=0;
};
G.completeFx=function(customerId){
  const a=actors.get(customerId);if(!a)return;
  const p=a.group.position.clone();p.y=2.0;coinBurst(p);
};

/* ---------- Tier / event ---------- */
let curTier=-1,curEvent=null;
G.setQuality=function(mode){
  const m=mode==='balanced'?'balanced':'high';
  if(m===QUALITY.mode&&QUALITY.step===0)return;
  QUALITY.mode=m;QUALITY.step=0;QUALITY.level=3;frameCount=0;frameEMA=.016;
  QUALITY.pixelRatio=Math.min(window.devicePixelRatio||1,m==='high'?2.5:1.5);
  renderer.setPixelRatio(QUALITY.pixelRatio);
  const sh=m==='high'?2048:1024;
  if(sun.shadow.mapSize.x!==sh){sun.shadow.mapSize.set(sh,sh);
    if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
  shafts.visible=true;dust.visible=true;
  if(gradeRT){gradeRT.dispose();gradeRT=null;}
  resize();
};
G.setTier=function(tier,sign,bg){
  tier=Math.max(0,Math.min(5,tier|0));
  drawSign(sign||'মামার টং 🍵',tier);
  if(bg&&bg!==curBg)buildBackdrop(bg);
  if(tier===curTier)return;
  curTier=tier;
  buildShop(tier);
  // cha-wala outfit follows the outlet level
  if(tier>=3&&!chaWala.userData.apronMesh)
    chaWala.userData.apronMesh=box(chaWala,.48,.76,.05,M(0x2b2b33,.9),0,1.16,.27);
  if(chaWala.userData.apronMesh)chaWala.userData.apronMesh.visible=tier>=3;
};
G.setHelper=setHelper;
G.setEvent=function(ev){
  if(ev===curEvent)return;curEvent=ev;
  rain.visible=ev==='rain';
  if(ev==='rain'){scene.background.set(0x7d9db5);scene.fog.color.set(0x7d9db5);hemi.intensity=.7;applySky(0x7d9db5,false);reflUni.uStrength.value=.9;shaftMat.uniforms.uStrength.value=.05;}
  else if(curTier>=0){const L=TIER_SKY[curTier];
    scene.background.set(L.sky);scene.fog.color.set(L.sky);hemi.intensity=L.hemi;applySky(L.sky,curTier>=3);}
};

/* ---------- Camera drag parallax ---------- */
let dragging=false,lastPX=0,lastPY=0;
renderer.domElement.style.touchAction='none';
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastPX=e.clientX;lastPY=e.clientY;});
window.addEventListener('pointermove',e=>{
  if(!dragging)return;
  targetYaw=Math.max(-.55,Math.min(.55,targetYaw-(e.clientX-lastPX)*.004));
  targetPitch=Math.max(.10,Math.min(.42,targetPitch+(e.clientY-lastPY)*.0025));
  lastPX=e.clientX;lastPY=e.clientY;
});
window.addEventListener('pointerup',()=>dragging=false);

/* ---------- Resize + loop ---------- */
function resize(){
  const w=sceneEl.clientWidth||innerWidth,h=sceneEl.clientHeight||innerHeight*.5;
  renderer.setSize(w,h,false);
  renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';
  camera.aspect=w/h;
  camDist=camera.aspect<.75?14.2:camera.aspect<1.1?12.4:11.2;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize);resize();
const clock=new THREE.Clock();let frameEMA=.016,frameCount=0;
const tmpV=new THREE.Vector3();
let rafId=null;
function moodOfData(c){
  if(!c)return'neutral';
  if(c.leaving==='happy')return'happy';
  if(c.leaving==='angry')return'angry';
  const r=c.patience/c.maxPatience;
  return r<.25?'angry':r<.5?'impatient':c.order.some(o=>o.done)?'happy':'neutral';
}
function animate(){
  rafId=requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05),t=clock.elapsedTime;
  camYaw+=(targetYaw-camYaw)*.06;camPitch+=(targetPitch-camPitch)*.06;
  if(!dragging)targetYaw*=.995;
  camera.position.set(Math.sin(camYaw)*camDist,Math.sin(camPitch)*camDist+1.05,Math.cos(camYaw)*camDist*.94);
  camera.lookAt(0,2.25,-.6);
  clouds.forEach((c,i)=>{c.position.x+=dt*(.14+i*.03);if(c.position.x>14)c.position.x=-14;});
  if(flame)flame.scale.set(1+Math.sin(t*22)*.18,1+Math.sin(t*27)*.3,1);
  bulbs.forEach((b,i)=>{const s=1+Math.sin(t*3+i*1.3)*.15;b.scale.setScalar(s);});
  if(fanBlades)fanBlades.rotation.y+=dt*14;
  const cw=chaWala.userData;
  cw.armR.rotation.x=-1.12+Math.sin(t*1.6)*.2;
  cw.armR.rotation.z=-.35;
  cw.armL.rotation.x=-.72+Math.sin(t*1.6+1)*.06;
  chaWala.position.y=Math.abs(Math.sin(t*2.2))*.03;
  chaWala.rotation.y=Math.sin(t*.7)*.13;
  if(cw.serveT!==undefined&&cw.serveT<.6){cw.serveT+=dt;chaWala.position.y+=Math.sin(cw.serveT/.6*Math.PI)*.15;}
  if(helper&&helper.visible){
    helper.position.y=Math.abs(Math.sin(t*3))*.045;
    helper.userData.armL.rotation.x=-1.22;
    helper.userData.armR.rotation.z=-2.35+Math.sin(t*6)*.42;
    if(helper.userData.serveT!==undefined&&helper.userData.serveT<.6){
      helper.userData.serveT+=dt;helper.position.y+=Math.sin(helper.userData.serveT/.6*Math.PI)*.18;}
  }
  { // steam from kettle
    const arr=steam.geometry.attributes.position.array;
    const baseY=curTier===0?1.98:2.16;
    steamData.forEach((s,i)=>{
      s.t+=dt*.5;if(s.t>1)s.t=0;
      arr[i*3]=-1.65+Math.sin(s.t*6+i)*.1*s.t;
      arr[i*3+1]=baseY+s.t*1.2;
      arr[i*3+2]=-.95+Math.cos(s.t*5+i)*.07*s.t;
    });
    steam.geometry.attributes.position.needsUpdate=true;
  }
  if(rain.visible){
    const arr=rain.geometry.attributes.position.array;
    rainData.forEach((r,i)=>{
      r.y-=dt*9;if(r.y<0)r.y=11;
      arr[i*3]=r.x;arr[i*3+1]=r.y;arr[i*3+2]=r.z;
    });
    rain.geometry.attributes.position.needsUpdate=true;
  }
  for(let i=flyers.length-1;i>=0;i--){
    const f=flyers[i];f.t+=dt*2.1;
    if(f.t>=1){scene.remove(f.g);flyers.splice(i,1);continue;}
    f.g.position.lerpVectors(f.from,f.to,f.t);
    f.g.position.y+=Math.sin(f.t*Math.PI)*1.15;
    f.g.rotation.y+=dt*7;
  }
  for(let i=bursts.length-1;i>=0;i--){
    const b=bursts[i];b.t+=dt;
    const arr=b.p.geometry.attributes.position.array;
    b.vel.forEach((v,j)=>{
      v.y-=dt*b.grav;
      if(b.flutter){arr[j*3]+=Math.sin(b.t*6+j)*dt*.7;}
      arr[j*3]+=v.x*dt;arr[j*3+1]+=v.y*dt;arr[j*3+2]+=v.z*dt;
      if(arr[j*3+1]<.05)arr[j*3+1]=.05;
    });
    b.p.geometry.attributes.position.needsUpdate=true;
    b.p.material.opacity=Math.max(0,1-b.t/b.life);
    if(b.t>b.life){scene.remove(b.p);b.p.geometry.dispose();b.p.material.dispose();bursts.splice(i,1);}
  }
  const w=sceneEl.clientWidth,h=sceneEl.clientHeight;
  actors.forEach((a,id)=>{
    const g=a.group,mood=a.state==='exit'?(a.exitMood||'happy'):moodOfData(a.data);
    if(a.state==='enter'){
      const dx=a.seatX-g.position.x,dz=a.seatZ-g.position.z;
      const dist=Math.hypot(dx,dz);
      if(dist<.12){a.state='seated';}
      else{
        const sp=Math.min(dist,dt*3.4);
        g.position.x+=dx/dist*sp;g.position.z+=dz/dist*sp;
        g.rotation.y=Math.atan2(dx,dz);
        g.position.y=Math.abs(Math.sin(t*11+a.phase))*.08;
        g.userData.armL.rotation.x=Math.sin(t*11+a.phase)*.65;
        g.userData.armR.rotation.x=-Math.sin(t*11+a.phase)*.65;
      }
    }else if(a.state==='seated'){
      g.rotation.y+=((Math.PI*.80+(a.phase%1)*.25)-g.rotation.y)*.12;
      g.position.x+=(a.seatX-g.position.x)*.08;
      g.position.z+=(a.seatZ-g.position.z)*.08;
      const bounce=mood==='happy'?.065:mood==='angry'?.02:.032;
      g.position.y=Math.abs(Math.sin(t*3.2+a.phase))*bounce;
      if(mood==='angry')g.position.x+=Math.sin(t*38+a.phase)*.012;
      g.userData.armL.rotation.x=Math.sin(t*2.4+a.phase)*.16-.22;
      g.userData.armR.rotation.x=-Math.sin(t*2.4+a.phase)*.16-.22;
      g.userData.armR.rotation.z=mood==='happy'?-2.25+Math.sin(t*7)*.38:-.2;
    }else if(a.state==='exit'){
      a.exitT=(a.exitT||0)+dt;
      if(a.exitT<.55&&a.exitMood==='happy'){
        g.position.y=Math.abs(Math.sin(a.exitT/.55*Math.PI*2))*.32;
        g.userData.armL.rotation.z=2.35;g.userData.armR.rotation.z=-2.35;
      }else{
        const dir=a.exitDir||1;
        g.rotation.y=dir>0?Math.PI/2:-Math.PI/2;
        g.position.x+=dir*dt*3.6;
        g.position.y=Math.abs(Math.sin(t*11+a.phase))*.08;
        g.userData.armL.rotation.x=Math.sin(t*11+a.phase)*.65;
        g.userData.armR.rotation.x=-Math.sin(t*11+a.phase)*.65;
        if(Math.abs(g.position.x)>10.5){scene.remove(g);a.bubble.remove();actors.delete(id);return;}
      }
    }
    const u=g.userData;
    if(mood==='angry'){u.browL.rotation.z=-.55;u.browR.rotation.z=.55;u.mouth.scale.x=.75;}
    else if(mood==='impatient'){u.browL.rotation.z=.25;u.browR.rotation.z=-.1;u.mouth.scale.x=1;}
    else{u.browL.rotation.z=0;u.browR.rotation.z=0;u.mouth.scale.x=mood==='happy'?1.35:1;}
    u.headG.rotation.z=mood==='impatient'?Math.sin(t*5+a.phase)*.07:0;
    tmpV.copy(g.position);tmpV.y+=2.62*(g.scale.y||1);tmpV.project(camera);
    const bx=(tmpV.x*.5+.5)*w,by=(-tmpV.y*.5+.5)*h;
    a.bubble.style.transform='translate(-50%,-100%) translate('+bx.toFixed(1)+'px,'+by.toFixed(1)+'px)';
    a.bubble.style.opacity=tmpV.z<1?'1':'0';
  });
  shaftMat.uniforms.uTime.value=t;reflUni.uTime.value=t;gradeUni.uTime.value=t%10;
  {const arr=dust.geometry.attributes.position.array;
   dustData.forEach((d,i)=>{arr[i*3]=d.x+Math.sin(t*.35+d.p)*.22;
     arr[i*3+1]=d.y+Math.sin(t*.22+d.p*2)*.16;arr[i*3+2]=d.z+Math.cos(t*.3+d.p)*.15;});
   dust.geometry.attributes.position.needsUpdate=true;}
  /* Adaptive quality: ONLY after sustained low FPS (~6s of slow frames),
     step pixel ratio down gradually; effects off only at the last step.
     High stays crisp on capable phones. */
  frameEMA=frameEMA*.94+dt*.06;frameCount++;
  if(frameCount>360&&frameEMA>.034&&QUALITY.step<4){
    QUALITY.step++;frameCount=0;frameEMA=.016;
    const caps=QUALITY.mode==='high'?[2.5,2,1.6,1.3,1.1]:[1.5,1.3,1.15,1,1];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,caps[QUALITY.step]));
    if(QUALITY.step>=4){shafts.visible=false;dust.visible=false;}
    if(gradeRT){gradeRT.dispose();gradeRT=null;}resize();
  }
  if(QUALITY.step>=4||!gradeRT&&sceneEl.clientWidth<2){renderer.render(scene,camera);}
  else{
    ensureGradeRT(sceneEl.clientWidth||innerWidth,sceneEl.clientHeight||innerHeight*.5);
    renderer.setRenderTarget(gradeRT);renderer.render(scene,camera);
    renderer.setRenderTarget(null);renderer.render(gradeScene,gradeCam);
  }
  if(!G.active){G.active=true;G.ready=true;document.body.classList.add('is3d');
    const b=$('#fallback3d');if(b)b.hidden=true;
    if(window.__chaSync3D)window.__chaSync3D();}
}
animate();
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(rafId)cancelAnimationFrame(rafId);rafId=null;}
  else if(!rafId){clock.getDelta();animate();}
});
G.setTier(0,'মামার টং 🍵');
applySky(TIER_SKY[0].sky,false);
} /* end init3D */
if(typeof THREE!=='undefined')init3D();else{loading3D=true;loadThree(0);}
})();
