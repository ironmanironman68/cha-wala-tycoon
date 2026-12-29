'use strict';
/* Cha-Wala Tycoon 3D scene (Three.js). HUD/menus stay HTML; 2D fallback if WebGL/CDN unavailable. */
(function(){
const $=s=>document.querySelector(s);
const G={active:false,ready:false};
window.Game3D=G;
function fallback(msg){
  G.active=false;document.body.classList.remove('is3d');
  const b=$('#fallback3d');if(b){b.hidden=false;b.textContent=msg||'3D লোড হয়নি — 2D মোডে খেলুন';setTimeout(()=>b.hidden=true,4000);}
}
if(typeof THREE==='undefined'){fallback('3D লাইব্রেরি লোড হয়নি — 2D মোডে খেলুন');return;}
let renderer;
try{
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});
}catch(e){fallback('এই ফোনে WebGL নেই — 2D মোডে খেলুন');return;}
if(!renderer||!renderer.getContext()){fallback();return;}

const wrap=$('#gl3d'),sceneEl=$('#scene'),bubblesEl=$('#bubbles3d');
if(!wrap){fallback();return;}
G.active=true;G.ready=true;
document.body.classList.add('is3d');
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
wrap.appendChild(renderer.domElement);

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x8fd3f4);
scene.fog=new THREE.Fog(0x8fd3f4,18,42);
const camera=new THREE.PerspectiveCamera(46,1,.1,100);
let camYaw=0,camPitch=.32,camDist=13.5,targetYaw=0,targetPitch=.32;
const hemi=new THREE.HemisphereLight(0xffffff,0x8a6a3a,.95);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff2cc,1.5);
sun.position.set(6,10,7);sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-9;sun.shadow.camera.right=9;sun.shadow.camera.top=9;sun.shadow.camera.bottom=-9;
scene.add(sun);
const warm=new THREE.PointLight(0xffb45e,0,12);warm.position.set(0,3.4,1.5);scene.add(warm);

const M=(c,r=.85)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:.02});
function box(parent,w,h,d,c,x,y,z,ry=0){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='object'?c:M(c));
  m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function cyl(parent,rt,rb,h,c,x,y,z,seg=12){
  const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),typeof c==='object'?c:M(c));
  m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function sph(parent,r,c,x,y,z,sy=1){
  const m=new THREE.Mesh(new THREE.SphereGeometry(r,14,11),typeof c==='object'?c:M(c));
  m.position.set(x,y,z);m.scale.y=sy;m.castShadow=true;parent.add(m);return m;
}
function cone(parent,r,h,c,x,y,z){
  const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,12),typeof c==='object'?c:M(c));
  m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
}

/* ---------- Environment ---------- */
const ground=new THREE.Mesh(new THREE.CircleGeometry(24,36),M(0xb98d55,1));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const plaza=cyl(scene,6.4,6.6,.12,0xd9b878,0,.06,1.2,36);plaza.castShadow=false;
// sun disc + clouds
const sunDisc=sph(scene,.85,new THREE.MeshBasicMaterial({color:0xffe89a}),7.5,7.6,-12);sunDisc.castShadow=false;
const clouds=[];
for(let i=0;i<5;i++){
  const g=new THREE.Group();const cm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,opacity:.92});
  sph(g,.7,cm,0,0,0,.55);sph(g,.5,cm,.65,-.08,0,.5);sph(g,.45,cm,-.6,-.1,0,.5);
  g.position.set(-10+i*5,6.4+(i%3)*.8,-11-(i%2)*2);g.traverse(o=>o.castShadow=false);
  scene.add(g);clouds.push(g);
}
// buildings + trees
const buildingMats=[];
[-9,-6.2,6.4,9.2].forEach((x,i)=>{
  const h=4.5+i%3*1.4,mat=M([0x9db8c9,0xc9b29d,0xa8c3a2,0xbfa8c9][i]);
  buildingMats.push(mat);
  const b=box(scene,2.2,h,2,mat,x,h/2,-7.5);
  const winM=new THREE.MeshBasicMaterial({color:0xfff3b0});
  for(let r=0;r<Math.floor(h/1.1);r++)for(let c=0;c<2;c++){
    const w=new THREE.Mesh(new THREE.PlaneGeometry(.42,.55),winM);
    w.position.set(x-.5+c,1+r*1.1,-6.48);scene.add(w);
  }
});
[-4.6,4.8,-7.8,7.9].forEach((x,i)=>{
  cyl(scene,.13,.18,1.5,0x7a4a2b,x,.75,-4.6-(i%2));
  sph(scene,.95,0x2e8b57,x,2.15,-4.6-(i%2),1.1);
  sph(scene,.65,0x3aa66a,x+.55,1.75,-4.6-(i%2));
});
// electric pole + wires hint
cyl(scene,.07,.09,5.4,0x5d4a33,-5.6,2.7,-3.4);
box(scene,1.5,.09,.09,0x5d4a33,-5.6,5.15,-3.4);

/* ---------- Shop ---------- */
const shop=new THREE.Group();scene.add(shop);
const wallMat=M(0xfff1d6),postMat=M(0x8a5a2b),counterMat=M(0x9a6a38),awningMats=[M(0x0e7a5f),M(0xfff6e5)];
box(shop,7.4,3.5,.25,wallMat,0,1.95,-2.15);                 // back wall
box(shop,.28,4.1,.28,postMat,-3.55,2.05,-.7);
box(shop,.28,4.1,.28,postMat, 3.55,2.05,-.7);
box(shop,.28,4.1,.28,postMat,-3.55,2.05,-2.1);
box(shop,.28,4.1,.28,postMat, 3.55,2.05,-2.1);
// striped awning (sloped slabs)
const awning=new THREE.Group();shop.add(awning);
for(let i=0;i<10;i++){
  const s=box(awning,.76,.09,2.1,awningMats[i%2],-3.42+i*.76,4.05,-1.25);
  s.rotation.x=.32;
}
// signboard with Bengali canvas texture
const signCanvas=document.createElement('canvas');signCanvas.width=1024;signCanvas.height=192;
const signTex=new THREE.CanvasTexture(signCanvas);signTex.anisotropy=4;
let signText='';
function drawSign(text,tier){
  if(text===signText&&drawSign._tier===tier)return;signText=text;drawSign._tier=tier;
  const c=signCanvas.getContext('2d');
  c.fillStyle=tier>=3?'#17122b':'#0b3d2e';c.fillRect(0,0,1024,192);
  c.strokeStyle=tier>=3?'#ffd98a':'#f5a623';c.lineWidth=12;c.strokeRect(10,10,1004,172);
  c.fillStyle=tier>=3?'#ffd98a':'#fff6e5';c.textAlign='center';c.textBaseline='middle';
  c.font='800 92px "Hind Siliguri","Baloo Da 2",sans-serif';
  if(tier>=3){c.shadowColor='#f5a623';c.shadowBlur=26;}
  c.fillText(text,512,100);signTex.needsUpdate=true;
}
const sign=new THREE.Mesh(new THREE.BoxGeometry(4.6,.86,.14),
  [M(0x0b3d2e),M(0x0b3d2e),M(0x0b3d2e),M(0x0b3d2e),new THREE.MeshBasicMaterial({map:signTex}),M(0x0b3d2e)]);
sign.position.set(0,4.72,-.85);sign.castShadow=true;shop.add(sign);
// shelf + jars/cups
box(shop,5.6,.12,.5,0x8a5a2b,0,3.05,-1.88);
const jarCols=[0xe8a13c,0xc96a2b,0x7ec8f2,0xe88bb0,0x9ad17a,0xf5d76e];
jarCols.forEach((c,i)=>{
  cyl(shop,.17,.19,.42,c,-2.3+i*.92,3.33,-1.88,10);
  cyl(shop,.19,.19,.07,0x6b4423,-2.3+i*.92,3.58,-1.88,10);
});
// price posters
function poster(text,x){
  const cv=document.createElement('canvas');cv.width=256;cv.height=256;
  const c=cv.getContext('2d');c.fillStyle='#fff8e1';c.fillRect(0,0,256,256);
  c.strokeStyle='#0e7a5f';c.lineWidth=10;c.strokeRect(8,8,240,240);
  c.fillStyle='#0b3d2e';c.textAlign='center';c.font='800 64px "Hind Siliguri",sans-serif';
  text.split('\n').forEach((l,i)=>c.fillText(l,128,105+i*78));
  const t=new THREE.CanvasTexture(cv);
  const p=new THREE.Mesh(new THREE.PlaneGeometry(.78,.78),new THREE.MeshBasicMaterial({map:t}));
  p.position.set(x,2.45,-2.0);shop.add(p);
}
poster('চা\n১০৳',-2.9);poster('সিঙ্গারা\n১৫৳',2.9);
// counter + items + stove/kettle
box(shop,6.8,1.12,1.05,counterMat,0,.62,-.95);
box(shop,7.0,.13,1.22,0x6b4423,0,1.24,-.95);
for(let i=0;i<6;i++)box(shop,.06,.95,.03,0x7a5228,-2.9+i*1.16,.62,-.41);
const kettle=new THREE.Group();kettle.position.set(-1.65,1.31,-.95);shop.add(kettle);
sph(kettle,.34,0xc7ccd1,0,.3,0,.85);
const spout=cyl(kettle,.045,.09,.42,0x9aa1a8,-.36,.48,0,8);spout.rotation.z=.9;
const handle=new THREE.Mesh(new THREE.TorusGeometry(.24,.035,8,18,Math.PI),M(0x444444));
handle.position.y=.55;kettle.add(handle);
sph(kettle,.07,0x333333,0,.62,0);
cyl(shop,.4,.46,.16,0x3a3a3a,-1.65,1.36,-.95,14); // stove
const flame=cone(shop,.2,.42,new THREE.MeshBasicMaterial({color:0xff8c2e,transparent:true,opacity:.9}),-1.65,1.55,-.95);
flame.castShadow=false;
// counter goodies: cups, biscuit jar, singara plate
[-.5,.15,.8].forEach((x,i)=>{
  cyl(shop,.14,.1,.2,0xffffff,x,1.41,-.8,10);
  cyl(shop,.125,.125,.03,i?0x7a3b12:0xa85a18,x,1.52,-.8,10);
});
cyl(shop,.3,.32,.62,0xf5c96e,1.7,1.62,-1.05,12);
cyl(shop,.34,.34,.05,0xd9d9d9,2.55,1.34,-.85,16);
cone(shop,.17,.22,0xe8b45a,2.42,1.47,-.85);cone(shop,.17,.22,0xdd9f3e,2.68,1.47,-.8);
// string lights
const bulbMat=new THREE.MeshBasicMaterial({color:0xffd98a});
const bulbs=[];
for(let i=0;i<11;i++){
  const x=-3.3+i*.66,y=3.62-Math.sin(i/10*Math.PI)*.28;
  const b=sph(shop,.075,bulbMat,x,y,-.55);b.castShadow=false;bulbs.push(b);
}
// benches + tables in front
const benchGroup=new THREE.Group();scene.add(benchGroup);
function bench(x,z,ry=0){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;benchGroup.add(g);
  box(g,1.7,.1,.42,0x8a5a2b,0,.48,0);
  box(g,.12,.48,.36,0x6b4423,-.7,.24,0);box(g,.12,.48,.36,0x6b4423,.7,.24,0);
  return g;
}
bench(-2.4,2.5,.12);bench(2.4,2.5,-.12);bench(0,3.6,0);
[[-2.4,1.75],[2.4,1.75]].forEach(([x,z])=>{
  cyl(benchGroup,.5,.5,.07,0xfff6e5,x,.72,z,16);
  cyl(benchGroup,.06,.08,.7,0x6b4423,x,.36,z,8);
});
// cafe glass panels (tier>=3)
const glassMat=new THREE.MeshStandardMaterial({color:0x9fd8f2,transparent:true,opacity:.22,roughness:.1,metalness:.3});
const glassL=box(shop,.06,3.2,1.5,glassMat,-3.55,2.0,-1.4);
const glassR=box(shop,.06,3.2,1.5,glassMat, 3.55,2.0,-1.4);
glassL.visible=glassR.visible=false;

/* ---------- Characters from primitives ---------- */
function limb(parent,x,y,z,len,r,c){
  const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);
  const m=cyl(g,r*.85,r,len,c,0,-len/2,0,8);m.castShadow=true;
  return g;
}
function makePerson(o){
  // o: skin, cloth, cloth2, hair, type
  const g=new THREE.Group();
  const skin=M(o.skin),cloth=M(o.cloth),cloth2=M(o.cloth2),hairM=M(o.hair);
  const kid=o.type==='kid',s=kid?.72:1;g.scale.setScalar(s);
  const long=['panjabi','old'].includes(o.type),dress=['saree','hijab'].includes(o.type);
  // legs / lower garment
  if(dress){
    cyl(g,.30,.46,.95,cloth,0,.48,0,12);
    if(o.type==='saree')cyl(g,.33,.40,.3,M(0xf5a623),0,.78,0,12);
  }else if(long||o.type==='rickshaw'){
    cyl(g,.32,.38,.72,cloth2,0,.62,0,12); // lungi
    limb(g,-.15,.34,0,.34,.085,skin);limb(g,.15,.34,0,.34,.085,skin);
  }else if(kid){
    box(g,.5,.34,.34,cloth2,0,.62,0);
    limb(g,-.14,.46,0,.42,.08,skin);limb(g,.14,.46,0,.42,.08,skin);
  }else{
    limb(g,-.15,.82,0,.8,.11,cloth2);limb(g,.15,.82,0,.8,.11,cloth2);
  }
  box(g,.2,.09,.34,0x333333,-.16,.045,.05);box(g,.2,.09,.34,0x333333,.16,.045,.05);
  // torso
  const torso=cyl(g,.30,.38,long?.95:.78,cloth,0,long?1.28:1.22,0,12);
  if(o.type==='vip'){
    box(g,.3,.55,.06,0xffffff,0,1.32,.30);
    box(g,.11,.5,.07,0xf5a623,0,1.28,.33);
    sph(g,.06,0xffd23c,0,1.12,.36);
  }
  if(o.type==='office'){box(g,.34,.5,.05,0xffffff,0,1.3,.30);box(g,.1,.48,.06,cloth2,0,1.26,.33);}
  if(o.type==='saree'){const drape=box(g,.16,.85,.05,M(0xf5a623),.08,1.25,.32);drape.rotation.z=.7;}
  if(o.gamcha){const gm=box(g,.17,.95,.05,M(0xd94f4f),-.14,1.22,.32);gm.rotation.z=.28;
    box(g,.17,.07,.055,0xffffff,-.20,1.42,.33).rotation.z=.28;
    box(g,.17,.07,.055,0xffffff,-.08,1.02,.33).rotation.z=.28;}
  if(o.apron)box(g,.52,.72,.06,0x2b2b33,0,1.12,.32);
  if(o.type==='student')box(g,.48,.62,.26,cloth2,0,1.25,-.38);
  // arms (shoulder pivots)
  const armL=limb(g,-.40,1.52,0,.62,.095,cloth),armR=limb(g,.40,1.52,0,.62,.095,cloth);
  sph(armL,.1,skin,0,-.66,0);sph(armR,.1,skin,0,-.66,0);
  armL.rotation.z=.22;armR.rotation.z=-.22;
  // head
  const headG=new THREE.Group();headG.position.y=1.86;g.add(headG);
  sph(headG,.30,skin,0,0,0,1.08);
  sph(headG,.075,skin,-.30,0,0);sph(headG,.075,skin,.30,0,0); // ears
  // eyes / brows / mouth (front = +z)
  const eyeM=new THREE.MeshBasicMaterial({color:0x201612});
  if(o.type==='vip'){
    box(headG,.52,.15,.06,0x14141c,0,.05,.27);
  }else{
    const e1=sph(headG,.038,eyeM,-.11,.05,.285);e1.castShadow=false;
    const e2=sph(headG,.038,eyeM,.11,.05,.285);e2.castShadow=false;
  }
  const browL=box(headG,.13,.03,.02,hairM,-.11,.16,.29);
  const browR=box(headG,.13,.03,.02,hairM,.11,.16,.29);
  const mouth=box(headG,.16,.035,.02,0x7c2d12,0,-.13,.29);
  sph(headG,.055,M(0xe88a8a),-.19,-.05,.24);sph(headG,.055,M(0xe88a8a),.19,-.05,.24);
  if(o.beard){
    const b=sph(headG,.27,M(o.type==='old'?0xe8e4da:o.hair),0,-.17,.10,.95);
    b.scale.z=.72;
  }
  // hair / headwear
  if(o.type==='hijab'){
    const h=sph(headG,.37,cloth,0,.05,-.05,1.12);h.scale.z=.95;
    sph(headG,.27,skin,0,-.01,.10,1.05); // face opening
    const e1=sph(headG,.038,eyeM,-.11,.05,.345);e1.castShadow=false;
    const e2=sph(headG,.038,eyeM,.11,.05,.345);e2.castShadow=false;
    box(headG,.16,.035,.02,0x7c2d12,0,-.13,.345);
  }else if(o.type==='saree'){
    sph(headG,.32,hairM,0,.10,-.06,.85);sph(headG,.14,hairM,0,.36,-.16);
    sph(headG,.045,0xc22f35,0,.18,.29);
  }else if(o.type==='rickshaw'){
    cyl(headG,.33,.35,.24,cloth2,0,.22,0,12);
    sph(headG,.1,cloth2,.34,.16,0);
  }else if(o.type==='old'){
    sph(headG,.13,M(0xe8e4da),-.27,.12,-.05);sph(headG,.13,M(0xe8e4da),.27,.12,-.05);
    // glasses
    const gm=new THREE.MeshBasicMaterial({color:0x333333});
    [-.11,.11].forEach(x=>{const t=new THREE.Mesh(new THREE.TorusGeometry(.085,.014,6,18),gm);t.position.set(x,.05,.30);headG.add(t);});
  }else if(kid||o.cap){
    sph(headG,.32,hairM,0,.10,-.05,.8);
    cyl(headG,.33,.34,.16,M(o.capColor||0xe5484d),0,.24,0,12);
    box(headG,.34,.05,.3,M(o.capColor||0xe5484d),0,.18,.36);
  }else if(o.type==='student'){
    sph(headG,.32,hairM,0,.11,-.05,.85);
    cone(headG,.1,.24,hairM,-.14,.38,0);cone(headG,.1,.28,hairM,.05,.4,0);cone(headG,.09,.22,hairM,.2,.36,0);
  }else{
    sph(headG,.32,hairM,0,.10,-.06,.82);
  }
  // accessories in hand
  if(o.type==='office'){box(g,.44,.34,.14,0x7a4a2b,.58,.42,.08);box(g,.44,.06,.15,0xf5a623,.58,.52,.08);}
  if(o.type==='old'){const cane=cyl(g,.025,.025,.95,0x8a5a2b,.55,.48,.15,6);cane.rotation.z=.08;}
  if(o.type==='saree'){box(g,.34,.28,.12,0x8a4a6b,.56,.55,.1);}
  g.userData={armL,armR,headG,browL,browR,mouth,torso};
  return g;
}
// cha-wala + helper
let chaWala=makePerson({type:'panjabi',skin:0xa8703f,cloth:0x0e7a5f,cloth2:0x2e7d6b,hair:0x241812,beard:true,gamcha:true});
chaWala.position.set(.55,0,-1.62);scene.add(chaWala);
const pourKettle=new THREE.Group();
sph(pourKettle,.2,0xc7ccd1,0,0,0,.85);
const pkSpout=cyl(pourKettle,.03,.06,.3,0x9aa1a8,-.24,.12,0,8);pkSpout.rotation.z=1.0;
pourKettle.position.set(0,-.72,.18);chaWala.userData.armR.add(pourKettle);
const cupInHand=cyl(chaWala.userData.armL,.09,.07,.14,0xeaf7ff,0,-.72,.14,10);
let helper=null;
function setHelper(on){
  if(on&&!helper){
    helper=makePerson({type:'kid',skin:0xb07a45,cloth:0xf08a1d,cloth2:0x2a5aa8,hair:0x1d1512,cap:true,capColor:0xe5484d});
    helper.position.set(-2.15,0,-1.55);helper.scale.setScalar(.8);
    const tray=cyl(helper.userData.armL,.3,.3,.035,0xc7ccd1,0,-.7,.2,14);
    cyl(helper.userData.armL,.08,.06,.12,0xffffff,-.12,-.62,.2,8);
    cyl(helper.userData.armL,.08,.06,.12,0xffffff,.12,-.62,.2,8);
    scene.add(helper);
  }
  if(helper)helper.visible=!!on;
}

/* ---------- Particles: steam, rain, coins ---------- */
function makePoints(n,color,size,opacity){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
  const mat=new THREE.PointsMaterial({color,size,transparent:true,opacity,depthWrite:false});
  const p=new THREE.Points(geo,mat);p.frustumCulled=false;scene.add(p);return p;
}
const steam=makePoints(42,0xffffff,.14,.55);
const steamData=Array.from({length:42},()=>({t:Math.random()}));
const rain=makePoints(700,0x9fd0ff,.09,.75);rain.visible=false;
const rainData=Array.from({length:700},()=>({x:(Math.random()-.5)*22,y:Math.random()*11,z:(Math.random()-.5)*14+1}));
const bursts=[];
function coinBurst(pos){
  const p=makePoints(26,0xffd23c,.16,1);
  const vel=Array.from({length:26},()=>({x:(Math.random()-.5)*2.4,y:2+Math.random()*2,z:(Math.random()-.5)*2.4}));
  const arr=p.geometry.attributes.position.array;
  for(let i=0;i<26;i++){arr[i*3]=pos.x;arr[i*3+1]=pos.y;arr[i*3+2]=pos.z;}
  bursts.push({p,vel,t:0});
}
const flyers=[];
const ITEM_COLORS={rong:0xc96a2b,dudh:0xffffff,biscuit:0xd9a45a,singara:0xe8b45a,bon:0xf0c078,lebu:0xf5d76e,ada:0xe8d8a8,coffee:0x7a3b12,cake:0xe88bb0,malai:0xf6e3c2};
function flyItem(from,to,itemId){
  const g=new THREE.Group();
  cyl(g,.13,.09,.2,0xffffff,0,0,0,10);
  cyl(g,.115,.115,.04,ITEM_COLORS[itemId]||0xa85a18,0,.11,0,10);
  g.position.copy(from);scene.add(g);
  flyers.push({g,from:from.clone(),to:to.clone(),t:0});
}

/* ---------- Customers sync ---------- */
const actors=new Map(); // id -> {group,bubble,data,state,seatX,phase}
let menuIcons={};
function seatX(i,total){const span=Math.min(6.4,total*1.55);return total<=1?0:-span/2+span*(i/(total-1));}
function bubbleFor(c){
  const d=document.createElement('div');d.className='bubble3d'+(c.vip?' vip':'');
  d.innerHTML='<div class="bOrder"></div><div class="bPatience"><i></i></div>';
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
      group.position.set(fromLeft?-8.5:8.5,0,2.1);
      group.rotation.y=fromLeft?Math.PI/2:-Math.PI/2;
      scene.add(group);
      a={group,bubble:bubbleFor(c),state:'enter',phase:Math.random()*6.28,exitDir:fromLeft?-1:1};
      actors.set(c.id,a);
    }
    a.data=c;a.seatX=seatX(i,Math.max(totalSeats||customers.length,customers.length));
    a.seatZ=2.05+(i%2)*.55;
    if(c.leaving&&a.state!=='exit'){a.state='exit';a.exitT=0;a.exitMood=c.leaving;}
    // bubble content
    const orderHtml=c.order.map(o=>'<span class="'+(o.done?'done':'')+'">'+(menuIcons[o.id]||'🍵')+'</span>').join('');
    const bo=a.bubble.querySelector('.bOrder');
    if(bo._h!==orderHtml){bo.innerHTML=orderHtml;bo._h=orderHtml;}
    const pct=Math.max(0,Math.min(100,c.patience/c.maxPatience*100));
    const bar=a.bubble.querySelector('.bPatience i');
    bar.style.width=pct+'%';a.bubble.classList.toggle('low',pct<30);
  });
  // removed from game -> walk out as ghost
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
  const actor=byHelper&&helper?helper:chaWala;
  actor.userData.serveT=0;
};
G.completeFx=function(customerId){
  const a=actors.get(customerId);if(!a)return;
  const p=a.group.position.clone();p.y=1.9;coinBurst(p);
};

/* ---------- Tier / event ---------- */
let curTier=-1;
G.setTier=function(tier,sign){
  drawSign(sign||'মামার টং 🍵',tier);
  if(tier===curTier)return;curTier=tier;
  const cafe=tier>=3;
  wallMat.color.set([0xfff1d6,0xd9efc9,0xf2d5ae,0x4a3a63,0x3d2c5a,0x2c1a4d][tier]);
  postMat.color.set(cafe?0xc9a44d:0x8a5a2b);
  counterMat.color.set(cafe?0x4a3626:0x9a6a38);
  awningMats[0].color.set([0x0e7a5f,0x0e7a5f,0xc0392b,0x241a3f,0x241a3f,0x17122b][tier]);
  awningMats[1].color.set(cafe?0x3d2c5a:0xfff6e5);
  glassL.visible=glassR.visible=cafe;
  scene.background.set(cafe?0x1d2a52:tier===2?0xffd9a0:0x8fd3f4);
  scene.fog.color.copy(scene.background);
  hemi.intensity=cafe?.55:.95;sun.intensity=cafe?.55:1.5;
  warm.intensity=cafe?1.6:tier>=1?.7:.25;
  sunDisc.material.color.set(cafe?0xe8eeff:0xffe89a);
  bulbMat.color.set(cafe?0xffc46e:0xffd98a);
  // barista apron at cafe tiers: rebuild cha-wala outfit flag via apron mesh toggle
  chaWala.traverse(o=>{});
  if(cafe&&!chaWala.userData.apronMesh){
    chaWala.userData.apronMesh=box(chaWala,.52,.78,.06,0x2b2b33,0,1.14,.34);
  }
  if(chaWala.userData.apronMesh)chaWala.userData.apronMesh.visible=cafe;
};
G.setHelper=setHelper;
let curEvent=null;
G.setEvent=function(ev){
  if(ev===curEvent)return;curEvent=ev;
  rain.visible=ev==='rain';
  if(ev==='rain'){scene.background.set(0x7d9db5);scene.fog.color.set(0x7d9db5);hemi.intensity=.7;}
  else if(curTier>=0){const t=curTier;curTier=-1;G.setTier(t,signText);}
};

/* ---------- Camera drag parallax ---------- */
let dragging=false,lastPX=0,lastPY=0;
renderer.domElement.style.touchAction='none';
renderer.domElement.addEventListener('pointerdown',e=>{dragging=true;lastPX=e.clientX;lastPY=e.clientY;});
window.addEventListener('pointermove',e=>{
  if(!dragging)return;
  targetYaw=Math.max(-.55,Math.min(.55,targetYaw-(e.clientX-lastPX)*.004));
  targetPitch=Math.max(.16,Math.min(.55,targetPitch+(e.clientY-lastPY)*.0025));
  lastPX=e.clientX;lastPY=e.clientY;
});
window.addEventListener('pointerup',()=>dragging=false);

/* ---------- Resize + loop ---------- */
function resize(){
  const w=sceneEl.clientWidth||innerWidth,h=sceneEl.clientHeight||innerHeight*.5;
  renderer.setSize(w,h,false);
  renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';
  camera.aspect=w/h;
  camDist=camera.aspect<.75?16.5:camera.aspect<1.1?14.5:12.5;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize);resize();
const clock=new THREE.Clock();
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
  // camera
  camYaw+=(targetYaw-camYaw)*.06;camPitch+=(targetPitch-camPitch)*.06;
  if(!dragging)targetYaw*=.995;
  camera.position.set(Math.sin(camYaw)*camDist,Math.sin(camPitch)*camDist+1.2,Math.cos(camYaw)*camDist*.92);
  camera.lookAt(0,1.7,-.4);
  // clouds drift
  clouds.forEach((c,i)=>{c.position.x+=dt*(.14+i*.03);if(c.position.x>13)c.position.x=-13;});
  flame.scale.set(1+Math.sin(t*22)*.18,1+Math.sin(t*27)*.3,1);
  bulbs.forEach((b,i)=>{const s=1+Math.sin(t*3+i)*.16;b.scale.setScalar(s);});
  // cha-wala pouring arm + bob
  const cw=chaWala.userData;
  cw.armR.rotation.x=-1.15+Math.sin(t*1.6)*.22;
  cw.armR.rotation.z=-.35;
  cw.armL.rotation.x=-.75+Math.sin(t*1.6+1)*.06;
  chaWala.position.y=Math.abs(Math.sin(t*2.2))*.035;
  chaWala.rotation.y=Math.sin(t*.7)*.14;
  if(cw.serveT!==undefined&&cw.serveT<.6){cw.serveT+=dt;chaWala.position.y+=Math.sin(cw.serveT/.6*Math.PI)*.16;}
  if(helper&&helper.visible){
    helper.position.y=Math.abs(Math.sin(t*3))*.05;
    helper.userData.armL.rotation.x=-1.25;
    helper.userData.armR.rotation.z=-2.4+Math.sin(t*6)*.45; // wave
    if(helper.userData.serveT!==undefined&&helper.userData.serveT<.6){helper.userData.serveT+=dt;helper.position.y+=Math.sin(helper.userData.serveT/.6*Math.PI)*.2;}
  }
  // steam from kettle
  {
    const arr=steam.geometry.attributes.position.array;
    steamData.forEach((s,i)=>{
      s.t+=dt*.55;if(s.t>1)s.t=0;
      arr[i*3]=-1.65+Math.sin((s.t*6)+i)*.09*s.t;
      arr[i*3+1]=1.95+s.t*1.15;
      arr[i*3+2]=-.95+Math.cos(s.t*5+i)*.06*s.t;
    });
    steam.geometry.attributes.position.needsUpdate=true;
  }
  // rain
  if(rain.visible){
    const arr=rain.geometry.attributes.position.array;
    rainData.forEach((r,i)=>{
      r.y-=dt*9;if(r.y<0)r.y=11;
      arr[i*3]=r.x;arr[i*3+1]=r.y;arr[i*3+2]=r.z;
    });
    rain.geometry.attributes.position.needsUpdate=true;
  }
  // flyers (served item arcs to customer)
  for(let i=flyers.length-1;i>=0;i--){
    const f=flyers[i];f.t+=dt*2.1;
    if(f.t>=1){scene.remove(f.g);flyers.splice(i,1);continue;}
    f.g.position.lerpVectors(f.from,f.to,f.t);
    f.g.position.y+=Math.sin(f.t*Math.PI)*1.15;
    f.g.rotation.y+=dt*7;
  }
  // coin bursts
  for(let i=bursts.length-1;i>=0;i--){
    const b=bursts[i];b.t+=dt;
    const arr=b.p.geometry.attributes.position.array;
    b.vel.forEach((v,j)=>{
      v.y-=dt*5.5;
      arr[j*3]+=v.x*dt;arr[j*3+1]+=v.y*dt;arr[j*3+2]+=v.z*dt;
    });
    b.p.geometry.attributes.position.needsUpdate=true;
    b.p.material.opacity=Math.max(0,1-b.t/1.1);
    if(b.t>1.1){scene.remove(b.p);bursts.splice(i,1);}
  }
  // customers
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
        g.position.y=Math.abs(Math.sin(t*11+a.phase))*.09;
        g.userData.armL.rotation.x=Math.sin(t*11+a.phase)*.7;
        g.userData.armR.rotation.x=-Math.sin(t*11+a.phase)*.7;
      }
    }else if(a.state==='seated'){
      g.rotation.y+=((Math.PI*.80+(a.phase%1)*.25)-g.rotation.y)*.12;
      g.position.x+=(a.seatX-g.position.x)*.08;
      g.position.z+=(a.seatZ-g.position.z)*.08;
      const bounce=mood==='happy'?.07:mood==='angry'?.02:.035;
      g.position.y=Math.abs(Math.sin(t*3.2+a.phase))*bounce;
      if(mood==='angry')g.position.x+=Math.sin(t*38+a.phase)*.012;
      g.userData.armL.rotation.x=Math.sin(t*2.4+a.phase)*.18-.25;
      g.userData.armR.rotation.x=-Math.sin(t*2.4+a.phase)*.18-.25;
      if(mood==='happy')g.userData.armR.rotation.z=-2.3+Math.sin(t*7)*.4;
      else g.userData.armR.rotation.z=-.22;
    }else if(a.state==='exit'){
      a.exitT=(a.exitT||0)+dt;
      if(a.exitT<.55&&a.exitMood==='happy'){
        g.position.y=Math.abs(Math.sin(a.exitT/.55*Math.PI*2))*.34; // happy jumps
        g.userData.armL.rotation.z=2.4;g.userData.armR.rotation.z=-2.4;
      }else{
        const dir=a.exitDir||1;
        g.rotation.y=dir>0?Math.PI/2:-Math.PI/2;
        g.position.x+=dir*dt*3.6;
        g.position.y=Math.abs(Math.sin(t*11+a.phase))*.09;
        g.userData.armL.rotation.x=Math.sin(t*11+a.phase)*.7;
        g.userData.armR.rotation.x=-Math.sin(t*11+a.phase)*.7;
        if(Math.abs(g.position.x)>10){scene.remove(g);a.bubble.remove();actors.delete(id);return;}
      }
    }
    // face mood
    const u=g.userData;
    if(mood==='angry'){u.browL.rotation.z=-.55;u.browR.rotation.z=.55;u.mouth.scale.x=.75;}
    else if(mood==='impatient'){u.browL.rotation.z=.25;u.browR.rotation.z=-.1;u.mouth.scale.x=1;}
    else{u.browL.rotation.z=0;u.browR.rotation.z=0;u.mouth.scale.x=mood==='happy'?1.35:1;}
    u.headG.rotation.z=mood==='impatient'?Math.sin(t*5+a.phase)*.07:0;
    // bubble projection
    tmpV.copy(g.position);tmpV.y+=2.55*(g.scale.y||1);tmpV.project(camera);
    const bx=(tmpV.x*.5+.5)*w,by=(-tmpV.y*.5+.5)*h;
    a.bubble.style.transform='translate(-50%,-100%) translate('+bx.toFixed(1)+'px,'+by.toFixed(1)+'px)';
    a.bubble.style.opacity=tmpV.z<1?'1':'0';
  });
  renderer.render(scene,camera);
}
animate();
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(rafId)cancelAnimationFrame(rafId);rafId=null;}
  else if(!rafId){clock.getDelta();animate();}
});
G.setTier(0,'মামার টং 🍵');
})();
