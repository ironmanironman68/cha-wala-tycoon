'use strict';
/* চা-ওয়ালা টাইকুন — standalone static game, localStorage save */
const $=s=>document.querySelector(s);
const BN=n=>Number(n).toLocaleString('bn-BD');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];


/* Tea-glass sticker icons (SVG) — malai cha is a glass of milky tea with cream, not boba */
const teaGlass=(fill,top,extra='')=>`<svg class="itemIcon" viewBox="0 0 48 48" aria-hidden="true"><path d="M17 5c-2 3 2 4 0 7M26 4c-2 3 2 4 0 7M34 5c-2 3 2 4 0 7" fill="none" stroke="#9db8ad" stroke-width="2.4" stroke-linecap="round"/><path d="M11 15h27l-3.2 24a3 3 0 0 1-3 2.6H17.2a3 3 0 0 1-3-2.6Z" fill="rgba(190,225,235,.45)" stroke="#7fa8b5" stroke-width="2"/><path d="M13.4 21h22.2l-2.2 17.4a2 2 0 0 1-2 1.7H17.6a2 2 0 0 1-2-1.7Z" fill="${fill}"/><ellipse cx="24.5" cy="20.5" rx="11.4" ry="3.2" fill="${top}"/>${extra}<ellipse cx="24.5" cy="44.6" rx="13" ry="2.2" fill="#c9d8d2"/></svg>`;
const MALAI_ICON=teaGlass('#c97e35','#fff3d6','<path d="M15 20c1 5 4 5 5 1 1.4 6 5 6 6 .5 1.2 4.5 4.5 4 5.5-.5.8 3 3 2.6 3.4-.5" fill="#fff3d6"/><circle cx="20" cy="17.5" r="3.4" fill="#fff8e6"/><circle cx="26" cy="16.6" r="4" fill="#fff3d6"/><circle cx="31.5" cy="17.8" r="3" fill="#fff8e6"/>');
const LEBU_ICON=teaGlass('#d98a2b','#f2b04d','<circle cx="36" cy="17" r="6" fill="#ffe066" stroke="#e8b90f" stroke-width="2"/><path d="M36 12v10M31.5 14.5l9 5M40.5 14.5l-9 5" stroke="#e8b90f" stroke-width="1.4"/><path d="M14 16c-3-4-1-7 3-7 0 4-1 6-3 7Z" fill="#2e9e5b"/>');
const ADA_ICON=teaGlass('#b96a28','#e0a050','<path d="M35 34c5-1 7 3 4 6-2 2-6 1-7-2-3 1-6-2-4-5 1.6-2.4 5-1.6 7 1Z" fill="#e8cf9e" stroke="#c9a35e" stroke-width="1.6"/>');
const COFFEE_ICON=`<svg class="itemIcon" viewBox="0 0 48 48" aria-hidden="true"><path d="M17 5c-2 3 2 4 0 7M26 4c-2 3 2 4 0 7" fill="none" stroke="#9db8ad" stroke-width="2.4" stroke-linecap="round"/><path d="M10 16h26v13a9 9 0 0 1-9 9h-8a9 9 0 0 1-9-9Z" fill="#fff" stroke="#8a6a4a" stroke-width="2"/><path d="M36 19h3a6 6 0 0 1 0 12h-3.6" fill="none" stroke="#8a6a4a" stroke-width="3"/><ellipse cx="23" cy="17.5" rx="11.5" ry="2.8" fill="#4a2410"/><ellipse cx="23" cy="44" rx="14" ry="2.4" fill="#d8c6ae"/><ellipse cx="20" cy="29" rx="3" ry="4.2" fill="#7a3b12" transform="rotate(-18 20 29)"/><path d="M18.6 25.6c2 2.4 1 4.6 2.8 6.8" fill="none" stroke="#f0dcc0" stroke-width="1.4"/></svg>`;

/* ---------- Data ---------- */
const MENU=[
 {id:'rong', name:'রং চা',   icon:'🍵', price:10, unlockDay:1, unlockLevel:1},
 {id:'dudh', name:'দুধ চা',  icon:'☕', price:15, unlockDay:1, unlockLevel:1},
 {id:'biscuit',name:'বিস্কুট',icon:'🍪', price:10, unlockDay:1, unlockLevel:1},
 {id:'singara',name:'সিঙ্গারা',icon:'🥟', price:15, unlockDay:2, unlockLevel:1},
 {id:'bon',  name:'বনরুটি',  icon:'🍞', price:20, unlockDay:3, unlockLevel:2},
 {id:'lebu', name:'লেবু চা', icon:LEBU_ICON, price:20, unlockDay:4, unlockLevel:2},
 {id:'ada',  name:'আদা চা',  icon:ADA_ICON, price:25, unlockDay:5, unlockLevel:3},
 {id:'coffee',name:'কফি',    icon:COFFEE_ICON, price:40, unlockDay:7, unlockLevel:3},
 {id:'cake', name:'কেক',     icon:'🍰', price:50, unlockDay:9, unlockLevel:4},
 {id:'malai',name:'মালাই চা',icon:MALAI_ICON, price:60, unlockDay:12, unlockLevel:5},
];
const REGIONS=[
 {id:'dhaka',   name:'ঢাকা',       x:50.2,y:47.4,side:'l',cost:0,     mult:1,   desc:'রাজধানীর আড্ডা, কাস্টমার সবচেয়ে বেশি!'},
 {id:'mymensingh',name:'ময়মনসিংহ',x:50,y:32,side:'l',cost:2500,  mult:1.15,desc:'ব্রহ্মপুত্রের পাড়ে চায়ের আড্ডা।'},
 {id:'sylhet',  name:'সিলেট',      x:80.6,y:29.5,side:'l',cost:4000,  mult:1.3, desc:'চা বাগানের দেশ — মালাই চার চাহিদা তুঙ্গে!'},
 {id:'rajshahi',name:'রাজশাহী',    x:12.5,y:38.2,side:'r',cost:3500,  mult:1.2, desc:'আমের শহরে সকালের চা।'},
 {id:'rangpur', name:'রংপুর',      x:26,y:15.6,side:'r',cost:3000,  mult:1.1, desc:'উত্তরের ঠান্ডায় গরম চা জমে ওঠে।'},
 {id:'khulna',  name:'খুলনা',      x:32.7,y:63.6,side:'l',cost:4500,  mult:1.35,desc:'সুন্দরবনের গেটওয়ে, পর্যটক ভিড়।'},
 {id:'barishal',name:'বরিশাল',     x:49.2,y:65.6,side:'r',cost:4000,  mult:1.3, desc:'নদীর পাড়ে বিকেলের আড্ডা।'},
 {id:'cumilla', name:'কুমিল্লা',   x:66.3,y:53.1,side:'r',cost:5000,  mult:1.45,desc:'রসমালাইয়ের শহরে চা-ও জমজমাট।'},
 {id:'chattogram',name:'চট্টগ্রাম',x:78.8,y:71.1,side:'l',cost:8000,  mult:1.7, desc:'বন্দর শহর, রাতভর কাস্টমার!'},
 {id:'coxsbazar',name:"কক্সবাজার", x:83.3,y:86.1,side:'l',cost:15000, mult:2.2, desc:'সমুদ্র সৈকতে প্রিমিয়াম ক্যাফে!'},
];
const UPGRADES=[
 {id:'seat',  name:'বাড়তি বেঞ্চ', icon:'🪑', max:6,  base:300,  desc:'একসাথে বেশি কাস্টমার বসতে পারবে।'},
 {id:'kettle',name:'বড় কেটলি',    icon:'🫖', max:10, base:250,  desc:'চায়ের দাম +৫% করে বাড়বে প্রতি লেভেলে।'},
 {id:'stove', name:'ভালো চুলা',    icon:'🔥', max:10, base:250,  desc:'কাস্টমারের ধৈর্য +৮% প্রতি লেভেলে।'},
 {id:'helper',name:'হেল্পার ছেলে',  icon:'🧒🏽',max:5,  base:800,  desc:'নিজে নিজে অর্ডার সার্ভ করবে।'},
 {id:'decor', name:'সাজসজ্জা',     icon:'🏮', max:10, base:200,  desc:'টিপস +১০% প্রতি লেভেলে।'},
 {id:'cup',   name:'বড় কাপ',      icon:'🏆', max:10, base:400,  desc:'সব আইটেমের দাম +৪% প্রতি লেভেলে।'},
];
/* Per-outlet visual tiers: outlet level 1..6 maps to tier 0..5.
   A newly bought outlet always starts at level 1 = basic roadside tong. */
const MAX_OUTLET_LEVEL=6;
const TIERS=[
 {name:'রাস্তার টং', sign:'মামার টং 🍵', icon:'🛖', decor:'', tables:'🪑🪑',
  desc:'বাঁশ-টিনের ছোট্ট রাস্তার টং', preview:'linear-gradient(180deg,#8fd3f4 0 45%,#c9a86a 46% 100%)'},
 {name:'উন্নত টং', sign:'মামার টং 🍵✨', icon:'🏮', decor:'🏮', tables:'🪑🪑🪑',
  desc:'রঙিন ছাউনি, বেঞ্চ আর ঝুলন্ত বাতি', preview:'linear-gradient(180deg,#a8ddff 0 40%,#0e7a5f 41% 58%,#b98d55 59% 100%)'},
 {name:'চা দোকান', sign:'চা দোকান ☕', icon:'🏪', decor:'🏮🪴', tables:'🪑🪑🪑🪑',
  desc:'ইটের দেয়াল, কাচের কাউন্টার, টেবিল-চেয়ার', preview:'linear-gradient(180deg,#ffd9a0 0 38%,#c0392b 39% 55%,#9c7a4d 56% 100%)'},
 {name:'চা হাউস', sign:'Tea House ☕', icon:'🏠', decor:'🪴💡', tables:'🛋️🪑🛋️',
  desc:'কাচের জানালা, গরম আলো, আরামদায়ক বসার জায়গা', preview:'linear-gradient(180deg,#2b3a67 0 42%,#6e5570 43% 62%,#4a3b2c 63% 100%)'},
 {name:'টি লাউঞ্জ', sign:'✨ Tea Lounge ✨', icon:'🛋️', decor:'🪴💡🎨', tables:'🛋️🛋️🛋️',
  desc:'আধুনিক লাউঞ্জ, নিয়ন সাইন, মার্বেল কাউন্টার', preview:'linear-gradient(180deg,#1c2340 0 42%,#3d2c5a 43% 64%,#241a12 65% 100%)'},
 {name:'প্রিমিয়াম ক্যাফে', sign:'👑 Premium Café 👑', icon:'👑', decor:'💎🪴💡🎨', tables:'🛋️🛋️🛋️🛋️',
  desc:'লাক্সারি ক্যাফে — সোনালি সাজ, পুরো কাচের সামনে', preview:'linear-gradient(180deg,#120e2a 0 40%,#2c1a4d 41% 62%,#c9a44d 63% 70%,#170f08 71% 100%)'},
];
const CHAR_TYPES=['panjabi','saree','hijab','student','rickshaw','office','old','kid'];
const SKINS=['#8d5524','#a0662c','#b07a45','#c68850','#96613a'];
const HAIRS=['#1d1512','#2b1d16','#3a2a1c','#14100e'];
const CLOTHS={
 panjabi:['#14957a','#3d7bd9','#e8e0cc','#7a5fc0'], saree:['#d94f7a','#e0653a','#7a5fc0','#14957a'],
 hijab:['#5d439e','#14957a','#c2436d','#2a5aa8'], student:['#f0a13c','#3d7bd9','#e5484d','#17a589'],
 rickshaw:['#e0653a','#3d9bd9','#e8c33c'], office:['#f4f6f8','#dbe9f6','#f6ead8'],
 old:['#efe6d0','#e2d8c2','#d8e2d0'], kid:['#ffd23c','#ff7a59','#4dc9e6','#8be04d'], vip:['#23232e']};
const CLOTHS2={
 panjabi:['#2e7d6b','#7a4a2b','#3d7bd9','#8a5a2b'], saree:['#f5a623','#ffd23c','#e88bb0','#ffd98a'],
 hijab:['#ffd98a','#bfe9d8','#f6c9d8','#c9dcf6'], student:['#2b3a55','#333','#5d439e'],
 rickshaw:['#2e7d6b','#c2436d','#3d7bd9'], office:['#2b3a55','#333a45','#4a3b2c'],
 old:['#8a7a5c','#6b7a5c','#7a5c4a'], kid:['#2a5aa8','#c2436d','#2e7d46'], vip:['#f5a623']};
const ACHIEVEMENTS=[
 {id:'serve50', name:'প্রথম ৫০ কাস্টমার', icon:'🍵', check:s=>s.stats.served>=50, reward:200},
 {id:'serve500',name:'৫০০ কাস্টমার সার্ভ', icon:'☕', check:s=>s.stats.served>=500, reward:1500},
 {id:'earn10k', name:'মোট আয় ৳১০,০০০', icon:'💰', check:s=>s.stats.totalEarned>=10000, reward:1000},
 {id:'earn100k',name:'মোট আয় ৳১,০০,০০০',icon:'🤑', check:s=>s.stats.totalEarned>=100000, reward:8000},
 {id:'combo10', name:'১০ কম্বো', icon:'🔥', check:s=>s.stats.bestCombo>=10, reward:500},
 {id:'outlets3',name:'৩টি আউটলেট', icon:'🗺️', check:s=>Object.keys(s.outlets).length>=3, reward:2000},
 {id:'outlets10',name:'সারা বাংলাদেশ!',icon:'🇧🇩',check:s=>Object.keys(s.outlets).length>=10, reward:20000},
 {id:'day10',   name:'১০ দিন পার', icon:'📅', check:s=>s.day>=10, reward:1000},
 {id:'cafe',    name:'চা হাউস মালিক', icon:'🏪', check:s=>bestOutletTier(s)>=3, reward:3000},
 {id:'luxury',  name:'প্রিমিয়াম ক্যাফে',icon:'👑',check:s=>bestOutletTier(s)>=5, reward:15000},
];

/* ---------- Save ---------- */
const SAVE_KEY='cha-wala-tycoon-save-v1';
function baseUpgrades(){return{seat:0,kettle:0,stove:0,helper:0,decor:0,cup:0};}
function defaultSave(){return{
 taka:100, stars:0, day:1, prestige:0,
 outlets:{dhaka:{level:1,upgrades:baseUpgrades()}}, currentOutlet:'dhaka',
 achievements:{}, goalDay:0, goalsClaimed:{},
 stats:{served:0,totalEarned:0,bestCombo:0,bestDay:0,daysPlayed:0},
};}
let S;
try{S=Object.assign(defaultSave(),JSON.parse(localStorage.getItem(SAVE_KEY)||'{}'));}catch(e){S=defaultSave();}
const legacyUpgrades=Object.assign(baseUpgrades(),S.upgrades||{});
S.stats=Object.assign(defaultSave().stats,S.stats||{});
if(!S.outlets||!S.outlets.dhaka)S.outlets={dhaka:{level:1}};
for(const id in S.outlets){const o=S.outlets[id]||{};
 o.level=clamp(Math.round(o.level)||1,1,MAX_OUTLET_LEVEL);
 o.upgrades=Object.assign(baseUpgrades(),o.upgrades||{});
 UPGRADES.forEach(u=>o.upgrades[u.id]=clamp(Math.round(o.upgrades[u.id])||0,0,u.max));
 S.outlets[id]=o;}
if(!S.outlets[S.currentOutlet])S.currentOutlet='dhaka';
/* Migrate pre-per-outlet saves: the old global tier becomes Dhaka's own
   outlet level so its view is preserved; other outlets keep their level,
   and every newly bought outlet starts at level 1 (roadside tong). */
if(!S.outletTierV){
 const oldTotal=Object.values(legacyUpgrades).reduce((a,b)=>a+(b||0),0)
  +Object.values(S.outlets).reduce((a,o)=>a+o.level,0);
 const oldTier=oldTotal>=55?5:oldTotal>=38?4:oldTotal>=24?3:oldTotal>=14?2:oldTotal>=6?1:0;
 S.outlets.dhaka.level=Math.max(S.outlets.dhaka.level,oldTier+1);
 S.outletTierV=1;
}
/* Per-outlet upgrades: every outlet (kettle/stove/seats/helper/decor/cup)
   has its OWN levels. Old global upgrades migrate into Dhaka only;
   other/new outlets start at base. */
if(!S.perOutletUpgradesV){
 UPGRADES.forEach(u=>{
  S.outlets.dhaka.upgrades[u.id]=clamp(Math.max(S.outlets.dhaka.upgrades[u.id]||0,legacyUpgrades[u.id]||0),0,u.max);});
 S.perOutletUpgradesV=1;
}
delete S.upgrades;
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(S));}catch(e){}}

/* ---------- Derived ---------- */
function region(){return REGIONS.find(r=>r.id===S.currentOutlet)||REGIONS[0];}
function outletLevel(id){return (S.outlets[id||S.currentOutlet]||{}).level||0;}
function outletUpgrades(id){const o=S.outlets[id||S.currentOutlet];
 if(!o)return baseUpgrades();if(!o.upgrades)o.upgrades=baseUpgrades();return o.upgrades;}
function curUp(){return outletUpgrades(S.currentOutlet);}
function totalUpgradeLevels(){return Object.values(S.outlets).reduce((a,o)=>a+Object.values(o.upgrades||{}).reduce((x,y)=>x+(y||0),0),0);}
/* Visual tier belongs to EACH outlet: level 1..6 -> tier 0..5. */
function outletTier(id){return clamp(outletLevel(id)-1,0,5);}
function tierOf(s){return clamp(((s.outlets[s.currentOutlet]||{}).level||1)-1,0,5);}
function bestOutletTier(s){return Math.max(0,...Object.values(s.outlets).map(o=>clamp((o.level||1)-1,0,5)));}
function tierSign(id){const r=REGIONS.find(x=>x.id===(id||S.currentOutlet))||REGIONS[0];
 return r.name+' • '+TIERS[outletTier(r.id)].sign;}
function seats(id){return 3+outletUpgrades(id).seat+(outletLevel(id)>=3?1:0);}
function priceMult(id){const r=REGIONS.find(x=>x.id===(id||S.currentOutlet))||REGIONS[0],u=outletUpgrades(id);
 return r.mult*(1+u.kettle*.05+u.cup*.04)*(1+S.prestige*.25)*(1+(outletLevel(id)-1)*.12);}
function patienceBase(){return 16*(1+curUp().stove*.08);}
function dayTarget(){return Math.round((250+S.day*90)*region().mult*(1+S.prestige*.2));}
function upgradeCost(u,id){return Math.round(u.base*Math.pow(1.65,outletUpgrades(id)[u.id]));}
function outletUpgradeCost(id){if(outletLevel(id)>=MAX_OUTLET_LEVEL)return 0;
 return Math.round(600*Math.pow(1.9,outletLevel(id))*(REGIONS.find(r=>r.id===id).mult));}
function outletPassivePerSec(id){const r=REGIONS.find(x=>x.id===id),u=outletUpgrades(id);
 return r.mult*S.outlets[id].level*0.9*(1+u.kettle*.05+u.cup*.04+u.decor*.06+u.helper*.1+u.seat*.03+u.stove*.02);}
function passivePerSec(){let p=0;for(const id in S.outlets){if(id===S.currentOutlet)continue;
 p+=outletPassivePerSec(id);}return p*(1+S.prestige*.25);}

/* ---------- Game state ---------- */
let playing=false, timeLeft=0, dayEarned=0, combo=0, customers=[], nextId=1,
    spawnTimer=0, helperTimer=0, eventTimer=0, activeEvent=null, eventTimeLeft=0,
    policeTimeLeft=0, lastTick=0, servedToday=0, bestComboToday=0;
const DAY_LEN=75;

function toast(msg,ms=2200){const t=$('#toast');t.textContent=msg;t.hidden=false;
 clearTimeout(t._h);t._h=setTimeout(()=>t.hidden=true,ms);}
let audioCtx=null;
function beep(freq,dur=.09,type='sine',vol=.06){try{
 audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
 const o=audioCtx.createOscillator(),g=audioCtx.createGain();
 o.type=type;o.frequency.value=freq;g.gain.value=vol;
 o.connect(g);g.connect(audioCtx.destination);o.start();
 g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+dur);o.stop(audioCtx.currentTime+dur);
}catch(e){}}

/* ---------- Render: header/scene/menu ---------- */
function renderHeader(){
 $('#taka').textContent=BN(Math.floor(S.taka));
 $('#stars').textContent=BN(S.stars);
 $('#dayLabel').textContent='দিন '+BN(S.day);
 const tier=tierOf(S);
 $('#shopTierLabel').textContent=TIERS[tier].name+' • Lv.'+BN(outletLevel())+(S.prestige?' 👑×'+BN(S.prestige):'');
 $('#outletName').textContent=region().name+' আউটলেট Lv.'+BN(outletLevel());
 $('#targetLabel').textContent='লক্ষ্য ৳'+BN(dayTarget());
 $('#earnLabel').textContent='আয় ৳'+BN(Math.floor(dayEarned));
 $('#timeLabel').textContent='⏰ '+BN(Math.max(0,Math.ceil(timeLeft)));
 $('#comboLabel').textContent=combo>=2?'🔥 কম্বো ×'+BN(combo):'';
 $('#earnProgress').style.width=clamp(dayEarned/dayTarget()*100,0,100)+'%';
 $('#dayProgress').style.transform='scaleX('+clamp(timeLeft/DAY_LEN,0,1)+')';
}
function renderScene(){
 const tier=tierOf(S),scene=$('#scene');
 scene.dataset.tier=tier;
 $('#signboard').textContent=tierSign();
 $('#decor').textContent=TIERS[tier].decor;
 $('#tables').textContent=TIERS[tier].tables;
 $('#lights').textContent=tier>=1?'● ● ● ● ● ● ●':'· · · · · · ·';
 $('#helper').hidden=curUp().helper<1;
 $('#chaWala').classList.toggle('cafe',tier>=3);
 scene.classList.toggle('raining',activeEvent==='rain');
 $('#darkOverlay').hidden=activeEvent!=='loadshedding';
 if(window.Game3D&&Game3D.active){Game3D.setTier(tier,tierSign());Game3D.setHelper(curUp().helper>=1);Game3D.setEvent(activeEvent);}
}
function unlocked(item,id){return outletLevel(id)>=(item.unlockLevel||1);}
function renderMenu(){
 const needed=new Set();
 customers.forEach(c=>{if(!c.leaving)c.order.forEach(o=>{if(!o.done)needed.add(o.id);});});
 $('#menu').innerHTML=MENU.map(m=>{
  const un=unlocked(m);
  return `<button class="menuItem ${un?'':'locked'} ${needed.has(m.id)?'needed':''}" data-item="${m.id}">
   ${un?'':'<span class="lockTag">🔒</span>'}
   <span class="ic">${m.icon}</span><span class="nm">${m.name}</span>
   <span class="pr">${un?'৳'+BN(Math.round(m.price*priceMult())):'আউটলেট Lv.'+BN(m.unlockLevel||1)}</span></button>`;
 }).join('');
 document.querySelectorAll('.menuItem').forEach(b=>b.onclick=()=>serveItem(b.dataset.item));
}
/* ---------- Illustrated characters (SVG) ---------- */
function moodOf(c){
 if(c.leaving==='happy')return'happy';
 if(c.leaving==='angry')return'angry';
 const r=c.patience/c.maxPatience;
 if(r<.25)return'angry';
 if(r<.5)return'impatient';
 if(c.order.some(o=>o.done))return'happy';
 return'neutral';
}
function faceSVG(c,mood){
 const skin=c.skin,hair=c.hair,t=c.type;
 let eyes='',brows='',mouth='',extra='';
 if(t==='vip'){
  eyes=`<path d="M25 24 h30 l-3 8 q-6 3-12 0 q-6 3-12 0Z" fill="#14141c"/><path d="M28 26 l7 4M44 26 l7 4" stroke="#8fd3f4" stroke-width="2" stroke-linecap="round"/>`;
 }else if(mood==='happy'){
  eyes=`<path d="M29 27 q3.5-4 7 0M44 27 q3.5-4 7 0" stroke="#201612" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
 }else{
  const dx=mood==='impatient'?2:0;
  eyes=`<circle cx="${32.5+dx}" cy="26" r="2.2" fill="#201612"/><circle cx="${47.5+dx}" cy="26" r="2.2" fill="#201612"/>`;
 }
 if(mood==='angry')brows=`<path d="M28 20 l9 4M52 20 l-9 4" stroke="${hair}" stroke-width="2.8" stroke-linecap="round"/>`;
 else if(mood==='impatient')brows=`<path d="M28 19 q4.5-2 9 0M43 21 q4.5-1 9 1" stroke="${hair}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
 else if(t!=='vip')brows=`<path d="M28 20.5 q4.5-2.5 9 0M43 20.5 q4.5-2.5 9 0" stroke="${hair}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
 if(mood==='happy')mouth=`<path d="M33 35 Q40 42 47 35 Q45 42 40 42 Q35 42 33 35Z" fill="#7c2d12"/><path d="M35 36.5 Q40 39 45 36.5" stroke="#fff" stroke-width="2.2" fill="none"/>`;
 else if(mood==='angry')mouth=`<path d="M34 40 Q40 35.5 46 40" stroke="#7c2d12" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
 else if(mood==='impatient')mouth=`<path d="M34 38 h12" stroke="#7c2d12" stroke-width="2.6" stroke-linecap="round"/>`;
 else mouth=`<path d="M34.5 36.5 Q40 40 45.5 36.5" stroke="#7c2d12" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
 const cheek=mood==='happy'?.6:mood==='angry'?.75:.3;
 const cheekX=t==='hijab'?[31,49]:[28.5,51.5];
 extra+=`<circle cx="${cheekX[0]}" cy="33" r="3.4" fill="#e86a6a" opacity="${cheek}"/><circle cx="${cheekX[1]}" cy="33" r="3.4" fill="#e86a6a" opacity="${cheek}"/>`;
 if(mood==='impatient'||mood==='angry')
  extra+=`<path class="sweat" d="M58 16 q4 6 0 9 q-4-3 0-9" fill="#7ec8f2"/>`;
 if(mood==='angry')
  extra+=`<path class="steamPuff" d="M20 12 q-4-5 1-8M60 12 q4-5-1-8" stroke="rgba(120,120,130,.8)" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
 if(t==='old'||(t==='office'&&c.variant%2===0))
  extra+=`<g stroke="#333" stroke-width="1.9" fill="rgba(200,230,255,.18)"><circle cx="32.5" cy="26" r="6"/><circle cx="47.5" cy="26" r="6"/><path d="M38.5 26 h3M26.5 24 l-4-2M53.5 24 l4-2" fill="none"/></g>`;
 if(t==='saree')extra+=`<circle cx="40" cy="19" r="1.9" fill="#c22f35"/><circle cx="23.5" cy="33" r="2.2" fill="#f5a623"/><circle cx="56.5" cy="33" r="2.2" fill="#f5a623"/>`;
 const beard=(t==='panjabi'&&c.variant%2===0)||t==='rickshaw'||t==='old';
 const beardCol=t==='old'?'#e8e4da':hair;
 return `${beard?`<path d="M26 29 Q28 46 40 47 Q52 46 54 29 Q50 41 40 41 Q30 41 26 29Z" fill="${beardCol}" opacity="${t==='rickshaw'?.75:.95}"/>`:''}
  ${eyes}${brows}<path d="M40 27 q2 3.5 0 5.5" stroke="#7c4a21" stroke-width="1.8" fill="none" stroke-linecap="round"/>${mouth}${extra}`;
}
function hairSVG(c){
 const hair=c.hair,t=c.type,cloth=c.cloth,cloth2=c.cloth2;
 switch(t){
  case 'saree':return `<circle cx="40" cy="7" r="6.5" fill="${hair}"/><path d="M23 27 Q23 9 40 9 Q57 9 57 27 Q52 15 40 15 Q28 15 23 27Z" fill="${hair}"/><circle cx="40" cy="7" r="2.4" fill="#f5a623"/>`;
  case 'hijab':return `<path d="M20 34 Q18 6 40 6 Q62 6 60 34 Q60 54 50 58 L30 58 Q20 54 20 34Z" fill="${cloth}"/><path d="M20 34 Q18 6 40 6 Q62 6 60 34 Q58 20 40 19 Q22 20 20 34Z" fill="rgba(255,255,255,.22)"/>`;
  case 'student':return `<path d="M23 25 L27 10 L33 18 L38 7 L43 17 L49 8 L53 18 L57 13 L57 26 Q48 15 40 15 Q30 15 23 25Z" fill="${hair}"/>`;
  case 'rickshaw':return `<path d="M22 22 Q24 8 40 8 Q56 8 58 22 L58 26 Q40 19 22 26Z" fill="${cloth2}"/><path d="M23 20 Q40 13 57 20M24 15 Q40 9 56 15" stroke="#fff" stroke-width="2.4" fill="none"/><circle cx="58" cy="20" r="4" fill="${cloth2}"/><path d="M58 23 q5 6 2 13 l-5-2 q2-6 0-10Z" fill="${cloth2}"/>`;
  case 'old':return `<path d="M23 28 Q22 16 29 12 Q26 20 27 28Z" fill="#e8e4da"/><path d="M57 28 Q58 16 51 12 Q54 20 53 28Z" fill="#e8e4da"/>`;
  case 'kid':return `<path d="M23 24 Q25 9 40 9 Q55 9 57 24 L57 20 Q40 14 23 20Z" fill="${hair}"/><path d="M22 19 Q40 7 58 19 L58 15 Q40 4 22 15Z" fill="${cloth2}"/><path d="M56 17 q11-2 14 3 q-7 4-14 1Z" fill="${cloth2}"/><circle cx="40" cy="9" r="2.6" fill="#fff"/>`;
  case 'vip':return `<path d="M23 26 Q23 8 41 8 Q57 8 57 25 Q54 13 40 14 Q28 15 23 26Z" fill="#14100e"/><path d="M32 12 q8-3 16 0" stroke="#5a4a3a" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  case 'office':return `<path d="M23 26 Q23 9 40 9 Q57 9 57 26 Q53 14 39 15 Q28 16 23 26Z" fill="${hair}"/><path d="M30 13 q10-3 19 1" stroke="rgba(255,255,255,.35)" stroke-width="2" fill="none"/>`;
  default:return `<path d="M23 26 Q23 9 40 9 Q57 9 57 26 Q52 15 40 15 Q28 15 23 26Z" fill="${hair}"/>`;
 }
}
function charSVG(c){
 const mood=moodOf(c),t=c.type,skin=c.skin,cloth=c.cloth,cloth2=c.cloth2;
 const long=['panjabi','old'].includes(t),dress=['saree','hijab'].includes(t);
 let behind='',legs='',torso='',arms='',front='';
 if(t==='student')behind=`<rect x="52" y="42" width="17" height="30" rx="7" fill="${cloth2}"/><rect x="56" y="50" width="9" height="12" rx="3" fill="rgba(255,255,255,.35)"/>`;
 if(dress){
  legs=`<path d="M27 62 L53 62 L58 96 L22 96Z" fill="${t==='saree'?cloth:cloth}"/><path d="M27 62 L53 62 L54 70 L26 70Z" fill="${cloth2}" opacity=".8"/>
   <ellipse cx="33" cy="98" rx="6" ry="2.6" fill="#5d3a1a"/><ellipse cx="48" cy="98" rx="6" ry="2.6" fill="#5d3a1a"/>`;
 }else if(t==='kid'){
  legs=`<path d="M28 68 h24 l2 14 h-11 l-3-8-3 8H26Z" fill="${cloth2}"/>
   <path d="M31 82 v12M49 82 v12" stroke="${skin}" stroke-width="7.5" stroke-linecap="round"/>
   <ellipse cx="30" cy="97" rx="7" ry="3" fill="#e5484d"/><ellipse cx="50" cy="97" rx="7" ry="3" fill="#e5484d"/>`;
 }else if(long||t==='rickshaw'){
  legs=`<path d="M26 68 L54 68 L56 94 L24 94Z" fill="${cloth2}"/>
   <path d="M32 68 v26M40 68 v26M48 68 v26M25 77 h30M24.5 86 h31" stroke="rgba(255,255,255,.4)" stroke-width="2"/>
   <ellipse cx="32" cy="97" rx="6.5" ry="2.6" fill="#5d3a1a"/><ellipse cx="49" cy="97" rx="6.5" ry="2.6" fill="#5d3a1a"/>`;
 }else{
  legs=`<path d="M27 66 h11 v28 h-10Z" fill="${cloth2}"/><path d="M42 66 h11 l1 28 H43Z" fill="${cloth2}"/>
   <path d="M27 66 h27 v6 H27Z" fill="rgba(0,0,0,.18)"/>
   <ellipse cx="31" cy="97" rx="7" ry="3" fill="#26221e"/><ellipse cx="50" cy="97" rx="7" ry="3" fill="#26221e"/>`;
 }
 if(t==='vip'){
  torso=`<path d="M23 42 Q40 35 57 42 L59 74 Q40 79 21 74Z" fill="${cloth}"/>
   <path d="M33 39 L40 58 L47 39 L43 37 L40 44 L37 37Z" fill="#fff"/>
   <path d="M40 44 l-3 5 3 17 3-17Z" fill="#f5a623"/>
   <path d="M33 39 L27 44 L34 62 L38 48Z" fill="#33333f"/><path d="M47 39 L53 44 L46 62 L42 48Z" fill="#33333f"/>
   <rect x="49" y="52" width="6" height="5" fill="#fff"/><path d="M31 47 Q40 55 49 47" stroke="#f5a623" stroke-width="2.6" fill="none"/><circle cx="40" cy="53" r="2.6" fill="#ffd23c"/>`;
 }else if(t==='saree'){
  torso=`<path d="M24 42 Q40 35 56 42 L57 66 Q40 71 23 66Z" fill="${cloth2}"/>
   <path d="M23 44 L57 62 L57 72 L23 56Z" fill="${cloth}"/><path d="M23 50 L57 68" stroke="#f5a623" stroke-width="3"/>
   <circle cx="34" cy="52" r="2" fill="#ffd98a"/><circle cx="45" cy="58" r="2" fill="#ffd98a"/>`;
 }else if(long){
  torso=`<path d="M23 42 Q40 35 57 42 L59 76 Q40 82 21 76Z" fill="${cloth}"/>
   <path d="M34 39 L40 47 L46 39 L43 37 L40 42 L37 37Z" fill="rgba(255,255,255,.75)"/>
   <path d="M40 47 v29" stroke="rgba(0,0,0,.2)" stroke-width="2.2"/>
   <circle cx="40" cy="53" r="1.6" fill="#ffd98a"/><circle cx="40" cy="61" r="1.6" fill="#ffd98a"/><circle cx="40" cy="69" r="1.6" fill="#ffd98a"/>
   <path d="M23 70 Q40 76 57 70" stroke="rgba(0,0,0,.15)" stroke-width="3" fill="none"/>`;
 }else if(t==='office'){
  torso=`<path d="M24 42 Q40 35 56 42 L57 70 Q40 75 23 70Z" fill="${cloth}"/>
   <path d="M34 39 L40 46 L46 39 L43 37 L40 41 L37 37Z" fill="#fff"/>
   <path d="M40 42 l-2.6 4L40 62l2.6-16Z" fill="${cloth2}"/>
   <path d="M40 46 v24" stroke="rgba(0,0,0,.14)" stroke-width="2"/>`;
 }else if(t==='rickshaw'){
  torso=`<path d="M24 42 Q40 35 56 42 L57 70 Q40 75 23 70Z" fill="${cloth}"/>
   <path d="M30 38 v34M40 36 v37M50 38 v34M24 50 h32M23.5 61 h33" stroke="rgba(255,255,255,.45)" stroke-width="2.4"/>
   <path d="M35 39 L40 45 L45 39" stroke="rgba(0,0,0,.25)" stroke-width="2.4" fill="none"/>`;
 }else{
  torso=`<path d="M24 42 Q40 35 56 42 L57 70 Q40 75 23 70Z" fill="${cloth}"/>
   <path d="M33 38 Q40 45 47 38 Q44 34 40 34 Q36 34 33 38Z" fill="rgba(0,0,0,.18)"/>
   ${t==='student'?`<path d="M29 39 L33 70M51 39 L47 70" stroke="${cloth2}" stroke-width="5"/>`:''}
   ${t==='kid'?`<circle cx="40" cy="56" r="7" fill="#fff" opacity=".85"/><path d="M35 56 q5-6 10 0 q-5 5-10 0" fill="#0e7a5f"/>`:''}
   ${t==='hijab'?`<path d="M28 52 Q40 58 52 52" stroke="${cloth2}" stroke-width="3.4" fill="none"/>`:''}`;
 }
 const sleeve=cloth,shortSleeve=['rickshaw','kid','saree','student'].includes(t);
 const armL=`<path d="M25 46 Q15 54 14 66" stroke="${sleeve}" stroke-width="9.5" fill="none" stroke-linecap="round"/>
  <path d="M14 64 Q14 72 17 76" stroke="${shortSleeve?skin:sleeve}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="17.5" cy="77" r="4" fill="${skin}"/>`;
 let armR=`<path d="M55 46 Q65 54 66 66" stroke="${sleeve}" stroke-width="9.5" fill="none" stroke-linecap="round"/>
  <path d="M66 64 Q66 72 63 76" stroke="${shortSleeve?skin:sleeve}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="62.5" cy="77" r="4" fill="${skin}"/>`;
 if(t==='panjabi'||t==='hijab'){
  armR=`<path d="M55 46 Q66 50 65 60" stroke="${sleeve}" stroke-width="9.5" fill="none" stroke-linecap="round"/>
   <circle cx="64" cy="62" r="4" fill="${skin}"/>
   <path d="M58 62 l1.6-8 h9 l1.6 8Z" fill="#eaf7ff" stroke="#9fc6d8"/><ellipse cx="64" cy="54" rx="4.6" ry="1.5" fill="#a85a18"/>`;
 }else if(t==='student'){
  front=`<rect x="8" y="66" width="15" height="19" rx="2" transform="rotate(-10 15 75)" fill="#2a5aa8"/><rect x="11" y="69" width="9" height="3" transform="rotate(-10 15 75)" fill="#ffd23c"/>`;
 }else if(t==='office'){
  front=`<path d="M56 76 q6-6 12 0" stroke="#5d3a1a" stroke-width="2.6" fill="none"/><rect x="52" y="76" width="21" height="15" rx="3" fill="#7a4a2b"/><path d="M52 82 h21" stroke="#f5a623" stroke-width="2.4"/><rect x="59" y="80" width="6" height="4" fill="#ffd23c"/>`;
 }else if(t==='old'){
  front=`<path d="M64 74 L69 97" stroke="#8a5a2b" stroke-width="3.4" stroke-linecap="round"/><path d="M64 74 q-5-4-8 0" stroke="#8a5a2b" stroke-width="3.4" fill="none"/>`;
 }else if(t==='kid'){
  armR=`<g class="waveArm"><path d="M55 46 Q66 42 69 32" stroke="${sleeve}" stroke-width="9" fill="none" stroke-linecap="round"/>
   <path d="M68 35 Q71 28 71 23" stroke="${skin}" stroke-width="6.5" fill="none" stroke-linecap="round"/><circle cx="71" cy="21" r="4" fill="${skin}"/></g>`;
 }else if(t==='saree'){
  front=`<path d="M58 74 q5-7 10 0" stroke="#8a5a2b" stroke-width="2.4" fill="none"/><rect x="54" y="74" width="17" height="13" rx="3" fill="#8a4a6b"/><circle cx="62.5" cy="80" r="2.2" fill="#f5a623"/>`;
 }else if(t==='vip'){
  armR=`<path d="M55 46 Q64 56 52 63" stroke="${sleeve}" stroke-width="9.5" fill="none" stroke-linecap="round"/><circle cx="50" cy="63" r="4" fill="${skin}"/><circle cx="56" cy="59" r="3" fill="#ffd23c"/>`;
  front=`<path d="M25 46 Q18 58 31 64" stroke="${sleeve}" stroke-width="9.5" fill="none" stroke-linecap="round"/>`;
  return `<svg class="charSvg" viewBox="0 0 80 104" aria-hidden="true"><ellipse cx="40" cy="100" rx="23" ry="3.6" fill="rgba(60,35,5,.35)"/>
   ${legs}${torso}${front}${armR}
   <rect x="35" y="36" width="10" height="10" rx="4" fill="${skin}"/>
   <circle cx="23.5" cy="26" r="4" fill="${skin}"/><circle cx="56.5" cy="26" r="4" fill="${skin}"/>
   <circle cx="40" cy="25" r="16.5" fill="${skin}"/>${hairSVG(c)}${faceSVG(c,mood)}</svg>`;
 }
 const head=t==='hijab'
  ?`<ellipse cx="40" cy="27" rx="11.5" ry="13.5" fill="${skin}"/>`
  :`<rect x="35" y="36" width="10" height="10" rx="4" fill="${skin}"/>
    <circle cx="23.5" cy="26" r="4" fill="${skin}"/><circle cx="56.5" cy="26" r="4" fill="${skin}"/>
    <circle cx="40" cy="25" r="16.5" fill="${skin}"/>`;
 return `<svg class="charSvg" viewBox="0 0 80 104" aria-hidden="true"><ellipse cx="40" cy="100" rx="23" ry="3.6" fill="rgba(60,35,5,.35)"/>
  ${behind}${legs}${armL}${torso}${armR}${front}
  ${t==='hijab'?hairSVG(c)+head:head+hairSVG(c)}${faceSVG(c,mood)}</svg>`;
}
function renderCustomers(){
 $('#customers').innerHTML=customers.map(c=>{
  const pct=clamp(c.patience/c.maxPatience*100,0,100),mood=moodOf(c);
  c.moodShown=mood;
  return `<div class="customer ${c.vip?'vip':''} mood-${mood} ${c.fresh?'fresh':''}" data-id="${c.id}">
   <div class="order">${c.order.map(o=>`<span class="${o.done?'done':''}">${MENU.find(m=>m.id===o.id).icon}</span>`).join('')}</div>
   <div class="charWrap">${charSVG(c)}</div>
   <div class="patience ${pct<30?'low':''}"><i style="width:${pct}%"></i></div></div>`;
 }).join('');
 customers.forEach(c=>c.fresh=false);
 if(window.Game3D&&Game3D.active)Game3D.sync(customers,MENU,seats());
}
function floater(text,x,y,color){
 const f=document.createElement('div');f.className='floater';f.textContent=text;
 f.style.left=x+'px';f.style.top=y+'px';if(color)f.style.color=color;
 $('#floaters').appendChild(f);setTimeout(()=>f.remove(),1150);
}
function renderAll(){renderHeader();renderScene();renderMenu();renderCustomers();}

/* ---------- Gameplay ---------- */
function spawnCustomer(vip=false){
 if(customers.length>=seats())return;
 const avail=MENU.filter(unlocked);
 const n=1+(Math.random()<.45?1:0)+(S.day>=6&&Math.random()<.3?1:0);
 const order=[];for(let i=0;i<n;i++)order.push({id:pick(avail).id,done:false});
 const pat=patienceBase()*rand(.85,1.15)*(vip?1.3:1);
 const type=vip?'vip':pick(CHAR_TYPES);
 customers.push({id:nextId++,type,skin:pick(SKINS),hair:pick(HAIRS),
  cloth:pick(CLOTHS[type]),cloth2:pick(CLOTHS2[type]),variant:Math.floor(rand(0,4)),
  order,patience:pat,maxPatience:pat,vip,fresh:true,leaving:null,moodShown:'neutral'});
 renderCustomers();renderMenu();
}
function serveItem(itemId,byHelper=false){
 if(!playing)return;
 const item=MENU.find(m=>m.id===itemId);
 if(!unlocked(item)){toast('🔒 '+item.name+' এই আউটলেটে আনলক হবে Lv.'+BN(item.unlockLevel||1)+'-এ');return;}
 const c=customers.find(c=>!c.leaving&&c.order.some(o=>o.id===itemId&&!o.done));
 if(!c){if(!byHelper){combo=0;beep(180,.08,'square',.04);renderHeader();}return;}
 c.order.find(o=>o.id===itemId&&!o.done).done=true;
 const actor=$(byHelper?'#helper':'#chaWala');
 actor.classList.remove('serving');void actor.offsetWidth;actor.classList.add('serving');
 clearTimeout(actor._serveH);actor._serveH=setTimeout(()=>actor.classList.remove('serving'),650);
 beep(660+combo*30,.08);
 if(window.Game3D&&Game3D.active)Game3D.serveFx(c.id,itemId,byHelper);
 if(c.order.every(o=>o.done))completeCustomer(c);
 else{renderCustomers();renderMenu();}
}
function completeCustomer(c){
 const base=c.order.reduce((sum,o)=>sum+MENU.find(m=>m.id===o.id).price,0)*priceMult();
 const patienceRatio=c.patience/c.maxPatience;
 combo++;bestComboToday=Math.max(bestComboToday,combo);
 S.stats.bestCombo=Math.max(S.stats.bestCombo,combo);
 const tip=base*(patienceRatio*.35)*(1+curUp().decor*.1)*(c.vip?2.5:1);
 const comboBonus=combo>=3?base*.05*(combo-2):0;
 const total=Math.round(base+tip+comboBonus);
 dayEarned+=total;S.taka+=total;S.stats.served++;S.stats.totalEarned+=total;servedToday++;
 c.leaving='happy';
 if(window.Game3D&&Game3D.active)Game3D.completeFx(c.id);
 setTimeout(()=>{customers=customers.filter(x=>x.id!==c.id);renderCustomers();renderMenu();},520);
 const scene=$('#scene').getBoundingClientRect();
 floater('+৳'+BN(total)+(tip>base*.15?' 💸টিপস':''),scene.width/2+rand(-70,70),scene.height*.55);
 beep(880,.1);setTimeout(()=>beep(1174,.12),70);
 checkAchievements();save();renderAll();
}
function startDay(){
 playing=true;timeLeft=DAY_LEN;dayEarned=0;combo=0;customers=[];servedToday=0;bestComboToday=0;
 spawnTimer=0;helperTimer=0;eventTimer=rand(14,22);activeEvent=null;policeTimeLeft=0;
 $('#startOverlay').style.display='none';$('#policeBtn').hidden=true;$('#eventBanner').hidden=true;
 spawnCustomer();spawnCustomer();
 toast('☀️ দিন '+BN(S.day)+' শুরু! লক্ষ্য ৳'+BN(dayTarget()));
 renderAll();
}
function endDay(){
 playing=false;S.stats.daysPlayed++;
 S.stats.bestDay=Math.max(S.stats.bestDay,Math.floor(dayEarned));
 const target=dayTarget(),ratio=dayEarned/target;
 const stars=ratio>=1.6?3:ratio>=1?2:ratio>=.6?1:0;
 S.stars+=stars;
 const passive=Math.round(passivePerSec()*DAY_LEN);
 if(passive>0){S.taka+=passive;S.stats.totalEarned+=passive;}
 S.day++;save();checkAchievements();renderAll();
 showModal(`<div style="font-size:44px">${stars?'🎉':'🌙'}</div>
  <h2>দিন শেষ!</h2><div class="starsBig">${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}</div>
  <div class="row"><span>আজকের আয়</span><b>৳${BN(Math.floor(dayEarned))}</b></div>
  <div class="row"><span>লক্ষ্য ছিল</span><b>৳${BN(target)}</b></div>
  <div class="row"><span>সার্ভ করেছেন</span><b>${BN(servedToday)} জন</b></div>
  <div class="row"><span>সেরা কম্বো</span><b>🔥 ×${BN(bestComboToday)}</b></div>
  ${passive?`<div class="row"><span>অন্য আউটলেটের আয়</span><b>+৳${BN(passive)}</b></div>`:''}
  <button class="bigBtn" id="nextDayBtn">▶️ পরের দিন (দিন ${BN(S.day)})</button>
  <button class="ghostBtn" id="restBtn">বিশ্রাম নিন</button>`);
 $('#nextDayBtn').onclick=()=>{hideModal();startDay();};
 $('#restBtn').onclick=()=>{hideModal();$('#startOverlay').style.display='flex';};
}
function triggerEvent(){
 const ev=pick(['rain','rush','loadshedding','vip','police']);
 activeEvent=ev;eventTimeLeft=ev==='police'?5:12;
 const banner=$('#eventBanner');
 const msgs={rain:'🌧️ বৃষ্টি! কাস্টমার বেশি আসছে!',rush:'🏃 রাশ আওয়ার! ভিড় জমেছে!',
  loadshedding:'🕯️ লোডশেডিং! মোমবাতির আলোয় চা চলবে',vip:'🤴🏽 VIP কাস্টমার এসেছেন! বড় টিপস!',
  police:'🚓 পুলিশ আসছে!'};
 banner.textContent=msgs[ev];banner.hidden=false;
 if(ev==='vip')spawnCustomer(true);
 if(ev==='police'){policeTimeLeft=5;$('#policeBtn').hidden=false;}
 beep(ev==='police'?300:520,.15,'triangle',.07);
 renderScene();
}
$('#policeBtn').onclick=()=>{
 $('#policeBtn').hidden=true;policeTimeLeft=0;activeEvent=null;$('#eventBanner').hidden=true;
 toast('😮‍💨 বাঁচলেন! দোকান গুটিয়ে ফেলেছেন');beep(740,.12);renderScene();
};
function tick(ts){
 requestAnimationFrame(tick);
 const dt=Math.min(.1,(ts-lastTick)/1000||0);lastTick=ts;
 if(!playing)return;
 timeLeft-=dt;
 if(timeLeft<=0){timeLeft=0;renderHeader();endDay();return;}
 // spawn
 spawnTimer-=dt;
 const spawnRate=(activeEvent==='rain'||activeEvent==='rush')?1.4:2.6;
 if(spawnTimer<=0){spawnTimer=spawnRate*rand(.7,1.3);spawnCustomer();}
 // patience
 let changed=false;
 customers.forEach(c=>{if(!c.leaving)c.patience-=dt;});
 const leaving=customers.filter(c=>!c.leaving&&c.patience<=0);
 if(leaving.length){leaving.forEach(c=>{c.leaving='angry';
   setTimeout(()=>{customers=customers.filter(x=>x.id!==c.id);renderCustomers();renderMenu();},600);});
  combo=0;changed=true;
  toast('😡 কাস্টমার রেগে চলে গেলেন!');beep(200,.15,'square',.05);}
 if(customers.some(c=>moodOf(c)!==c.moodShown))changed=true;
 // helper auto-serve
 if(curUp().helper>0){helperTimer-=dt;
  if(helperTimer<=0){helperTimer=Math.max(1.6,4.5-curUp().helper*.6);
   const c=customers.find(x=>!x.leaving);if(c){const o=c.order.find(o=>!o.done);if(o)serveItem(o.id,true);}}}
 // events
 eventTimer-=dt;
 if(eventTimer<=0&&!activeEvent){triggerEvent();eventTimer=rand(18,30);}
 if(activeEvent){eventTimeLeft-=dt;
  if(activeEvent==='police'){policeTimeLeft-=dt;$('#policeTimer').textContent=BN(Math.ceil(policeTimeLeft));
   if(policeTimeLeft<=0){$('#policeBtn').hidden=true;activeEvent=null;$('#eventBanner').hidden=true;
    const fine=Math.min(S.taka,150+S.day*10);S.taka-=fine;dayEarned=Math.max(0,dayEarned-fine);
    toast('🚓 জরিমানা ৳'+BN(Math.round(fine))+'!');save();}}
  else if(eventTimeLeft<=0){activeEvent=null;$('#eventBanner').hidden=true;renderScene();}}
 // passive income from other outlets
 const p=passivePerSec();if(p>0)S.taka+=p*dt;
 renderHeader();
 if(changed){renderCustomers();renderMenu();}
 else if(window.Game3D&&Game3D.active){Game3D.sync(customers,MENU,seats());}
 else{ // update patience bars cheaply
  document.querySelectorAll('.customer').forEach((el,i)=>{const c=customers[i];if(!c)return;
   const bar=el.querySelector('.patience i'),wrap=el.querySelector('.patience');
   const pct=clamp(c.patience/c.maxPatience*100,0,100);
   if(bar)bar.style.width=pct+'%';if(wrap)wrap.classList.toggle('low',pct<30);});}
}
requestAnimationFrame(tick);

/* ---------- Achievements & goals ---------- */
function checkAchievements(){
 ACHIEVEMENTS.forEach(a=>{if(!S.achievements[a.id]&&a.check(S)){
  S.achievements[a.id]=true;S.taka+=a.reward;
  toast('🏆 অর্জন: '+a.name+' +৳'+BN(a.reward),3200);beep(1046,.15);}});
}
function dailyGoals(){
 const d=S.day;
 return[
  {id:'serve',name:'আজ '+BN(12+d*2)+' জনকে সার্ভ করুন',target:12+d*2,now:servedToday,reward:150+d*20},
  {id:'earn',name:'আজ ৳'+BN(dayTarget())+' আয় করুন',target:dayTarget(),now:Math.floor(dayEarned),reward:200+d*25},
  {id:'combo',name:'🔥 ×'+BN(5+Math.min(10,d))+' কম্বো করুন',target:5+Math.min(10,d),now:bestComboToday,reward:250+d*20},
 ];
}

/* ---------- Outlet upgrade (per-outlet visual tier) ---------- */
function upgradeOutlet(id){
 const lv=outletLevel(id);
 if(lv>=MAX_OUTLET_LEVEL)return false;
 const cost=outletUpgradeCost(id);
 if(S.taka<cost)return false;
 S.taka-=cost;S.outlets[id].level=lv+1;save();checkAchievements();
 const r=REGIONS.find(x=>x.id===id),tier=outletTier(id);
 if(id===S.currentOutlet){
  renderAll();
  if(window.Game3D&&Game3D.active&&Game3D.celebrate)Game3D.celebrate();
  const scene=$('#scene').getBoundingClientRect();
  floater('🎉 '+TIERS[tier].name+'!',scene.width/2,scene.height*.32,'#ffd23c');
  beep(880,.14);setTimeout(()=>beep(1174,.16),110);setTimeout(()=>beep(1568,.2),230);
 }
 toast('🎉 '+r.name+' আউটলেট এখন '+TIERS[tier].icon+' '+TIERS[tier].name+' (Lv.'+BN(lv+1)+')!',3400);
 renderHeader();
 return true;
}
function tierPreviewHTML(tier,small){
 const t=TIERS[tier];
 return `<div class="tierPreview${small?' small':''}" style="background:${t.preview}">
  <span class="tierPreviewIcon">${t.icon}</span><span class="tierPreviewName">${t.name}</span></div>`;
}
function tierDotsHTML(tier){
 return `<span class="lvlDots" title="আউটলেট ধাপ">${TIERS.map((t,i)=>i<=tier?'●':'○').join('')}</span>`;
}

/* ---------- Panels ---------- */
function openSheet(title,html){if(!html||!html.trim())return;$('#sheetTitle').textContent=title;$('#sheetBody').innerHTML=html;
 $('#sheet').hidden=false;$('#sheetBackdrop').hidden=false;}
function closeSheet(){$('#sheet').hidden=true;$('#sheetBackdrop').hidden=true;document.querySelectorAll('#bottomNav button').forEach(x=>x.classList.toggle('active',x.dataset.panel==='play'));}
$('#sheetClose').onclick=closeSheet;$('#sheetBackdrop').onclick=closeSheet;
function showModal(html){$('#modalBody').innerHTML=html;$('#modal').hidden=false;$('#modalBackdrop').hidden=false;}
function hideModal(){$('#modal').hidden=true;$('#modalBackdrop').hidden=true;}

function mapPanel(){
 const pins=REGIONS.map(r=>{
  const owned=!!S.outlets[r.id],cur=S.currentOutlet===r.id;
  return `<button class="pin ${owned?'owned':'locked'} ${cur?'current':''}" data-region="${r.id}" style="left:${r.x}%;top:${r.y}%">
   <span class="dot">${owned?'🏪':'📍'}</span><span class="lbl ${r.side||'r'}">${r.name}${owned?' Lv.'+BN(S.outlets[r.id].level):''}</span></button>`;
 }).join('');
 const cards=REGIONS.map(r=>{
  const owned=!!S.outlets[r.id],cur=S.currentOutlet===r.id,lv=outletLevel(r.id);
  const tier=owned?outletTier(r.id):0,next=TIERS[tier+1];
  const upCost=owned?outletUpgradeCost(r.id):0;
  return `<div class="card outletCard"><div class="cardTop">${tierPreviewHTML(tier,true)}
   <div class="grow"><b>${r.name}</b> ${cur?'✅ এখন এখানে':''}<small>${r.desc}</small>
   ${owned?`<small>${TIERS[tier].icon} <b>${TIERS[tier].name}</b> • Lv.${BN(lv)}/${BN(MAX_OUTLET_LEVEL)} ${tierDotsHTML(tier)}</small>
   <small>${next?'পরের ধাপ: '+next.icon+' '+next.name+' — '+next.desc:'👑 সর্বোচ্চ ধাপ!'}</small>`
    :`<small>শুরু হবে ${TIERS[0].icon} <b>${TIERS[0].name}</b> হিসেবে — আপগ্রেডে ধাপে ধাপে বদলাবে</small>`}
   <small>আয়ের গুণ ×${BN(r.mult)}${owned&&!cur?' • প্যাসিভ আয় ৳'+BN(Math.round(outletPassivePerSec(r.id)*60*(1+S.prestige*.25)))+'/মিনিট':''}</small>
   ${owned?`<small>নিজের আপগ্রেড: ${UPGRADES.map(u=>u.icon+BN(outletUpgrades(r.id)[u.id])).join(' ')}</small>`
    :'<small>সব আপগ্রেড (কেটলি/চুলা/বেঞ্চ/হেল্পার/সাজ/কাপ) বেস থেকে শুরু হবে</small>'}</div></div>
   <div class="cardActions">
   ${owned?`${cur?'':`<button class="buyBtn" data-play="${r.id}">▶️ খেলুন</button>`}
     ${next?`<button class="buyBtn alt" data-upoutlet="${r.id}" ${S.taka<upCost?'disabled':''}>⬆️ ${next.name} ৳${BN(upCost)}</button>`
       :'<button class="buyBtn alt" disabled>👑 MAX</button>'}`
    :`<button class="buyBtn" data-buy="${r.id}" ${S.taka<r.cost?'disabled':''}>কিনুন ৳${BN(r.cost)}</button>`}
   </div></div>`;
 }).join('');
 openSheet('🗺️ বাংলাদেশের আউটলেট',`
  <div id="bdMap"><svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMid meet">
   <defs><linearGradient id="bdLand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b7e6b0"/><stop offset="1" stop-color="#7cc98a"/></linearGradient></defs>
   <path d="M14.6,5.9 L37.5,9.8 L62.5,17.7 L79.2,13.8 L83.3,29.5 L97.9,33.4 L120.8,43.3 L125,53.1 L150,59 L166.7,61 L179.2,70.8 L181.2,94.4 L175,110.2 L181.2,129.8 L191.7,149.5 L193.8,177 L181.2,200.7 L179.2,224.3 L168.7,234.1 L162.5,208.5 L154.2,188.9 L143.8,175.1 L129.2,173.1 L120.8,163.3 L104.2,171.1 L91.7,179 L79.2,183 L58.3,186.9 L43.7,184.9 L39.6,169.2 L35.4,149.5 L16.7,141.6 L10.4,122 L14.6,102.3 L8.3,82.6 L6.3,63 L14.6,43.3 L4.2,27.5 Z" fill="url(#bdLand)" stroke="#0e7a5f" stroke-width="2" stroke-linejoin="round"/>
   <path d="M96,44 C92,80 98,105 104,132 C108,152 106,168 100,182" fill="none" stroke="#5db9e8" stroke-width="3" stroke-linecap="round" opacity=".8"/>
   <path d="M150,62 C138,86 126,104 112,124 C104,136 102,152 100,182" fill="none" stroke="#5db9e8" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
   <path d="M62,20 C70,48 84,74 96,96 C100,106 102,120 104,132" fill="none" stroke="#5db9e8" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>
   </svg><span class="seaLbl">বঙ্গোপসাগর 🌊</span>${pins}</div>
  <p style="margin:4px 2px">💰 আপনার টাকা: <b>৳${BN(Math.floor(S.taka))}</b> • অন্য আউটলেট থেকে প্যাসিভ আয়: <b>৳${BN(Math.round(passivePerSec()*60))}/মিনিট</b></p>
  ${cards}`);
 document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{
  const r=REGIONS.find(x=>x.id===b.dataset.buy);
  if(S.taka<r.cost)return;S.taka-=r.cost;S.outlets[r.id]={level:1,upgrades:baseUpgrades()};save();
  toast('🎉 '+r.name+'-এ নতুন '+TIERS[0].name+' খুললেন! সব আপগ্রেড বেস থেকে — আলাদা করে বড় করুন',3400);
  checkAchievements();renderAll();mapPanel();});
 document.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>{
  S.currentOutlet=b.dataset.play;save();customers=[];combo=0;
  closeSheet();renderAll();
  toast('🏪 '+region().name+' — '+TIERS[outletTier()].icon+' '+TIERS[outletTier()].name+' (Lv.'+BN(outletLevel())+') • হেল্পার Lv.'+BN(curUp().helper)+' • আসন '+BN(seats()));});
 document.querySelectorAll('[data-upoutlet]').forEach(b=>b.onclick=()=>{
  if(upgradeOutlet(b.dataset.upoutlet)){renderAll();mapPanel();}});
 document.querySelectorAll('.pin').forEach(p=>p.onclick=()=>{
  const r=REGIONS.find(x=>x.id===p.dataset.region);
  toast(r.name+' — '+(S.outlets[r.id]?TIERS[outletTier(r.id)].name+' Lv.'+BN(S.outlets[r.id].level):'দাম ৳'+BN(r.cost)+' • শুরু '+TIERS[0].name));});
}
function upgradesPanel(){
 const tier=tierOf(S);
 const next=TIERS[tier+1];
 const cards=UPGRADES.map(u=>{
  const lv=curUp()[u.id],maxed=lv>=u.max,cost=maxed?0:upgradeCost(u);
  return `<div class="card"><div style="font-size:32px">${u.icon}</div>
   <div class="grow"><b>${u.name}</b> <span class="lvlDots">${'●'.repeat(lv)}${'○'.repeat(u.max-lv)}</span>
   <small>${u.desc}</small><small>লেভেল ${BN(lv)}/${BN(u.max)}</small></div>
   <button class="buyBtn" data-up="${u.id}" ${maxed||S.taka<cost?'disabled':''}>${maxed?'MAX':'⬆️ ৳'+BN(cost)}</button></div>`;
 }).join('');
 const upCost=outletUpgradeCost(S.currentOutlet);
 openSheet('⬆️ '+region().name+' আউটলেটের আপগ্রেড',`
  <div class="card outletCard"><div class="cardTop">${tierPreviewHTML(tier)}
   <div class="grow"><b>${region().name} আউটলেট: ${TIERS[tier].icon} ${TIERS[tier].name}</b>
   <small>Lv.${BN(outletLevel())}/${BN(MAX_OUTLET_LEVEL)} ${tierDotsHTML(tier)} — ${TIERS[tier].desc}</small>
   ${next?`<small>পরের ধাপ: ${next.icon} <b>${next.name}</b> — ${next.desc}</small>`
     :'<small>👑 এই আউটলেট সর্বোচ্চ ধাপে!</small>'}
   <small>প্রতিটা আউটলেটের নিজের ধাপ — নতুন আউটলেট ${TIERS[0].name} থেকে শুরু হয়।</small></div></div>
   ${next?`<div class="cardActions nextRow"><span class="nextLbl">পরের ধাপ ➜</span>${tierPreviewHTML(tier+1,true)}
     <button class="buyBtn" id="upCurrentOutlet" ${S.taka<upCost?'disabled':''}>⬆️ আপগ্রেড ৳${BN(upCost)}</button></div>`:''}
  </div>
  <p style="margin:4px 2px">💰 টাকা: <b>৳${BN(Math.floor(S.taka))}</b> • নিচের আপগ্রেড শুধু <b>${region().name}</b> আউটলেটের — প্রতিটা আউটলেটের কেটলি/চুলা/বেঞ্চ/হেল্পার/সাজ/কাপ আলাদা, নতুন আউটলেট বেস থেকে শুরু।</p>${cards}`);
 const uco=$('#upCurrentOutlet');
 if(uco)uco.onclick=()=>{if(upgradeOutlet(S.currentOutlet)){renderAll();upgradesPanel();}};
 document.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{
  const u=UPGRADES.find(x=>x.id===b.dataset.up),cost=upgradeCost(u);
  if(S.taka<cost||curUp()[u.id]>=u.max)return;
  S.taka-=cost;curUp()[u.id]++;save();checkAchievements();
  toast(region().name+': '+u.icon+' '+u.name+' লেভেল '+BN(curUp()[u.id])+'!');
  renderAll();upgradesPanel();});
}
function goalsPanel(){
 const goals=dailyGoals();
 const cards=goals.map(g=>{
  const done=g.now>=g.target,claimed=S.goalsClaimed[S.day+':'+g.id];
  return `<div class="card"><div style="font-size:30px">🎯</div>
   <div class="grow"><b>${g.name}</b><small>${BN(Math.min(g.now,g.target))} / ${BN(g.target)} • পুরস্কার ৳${BN(g.reward)}</small>
   <div class="goalBar"><i style="width:${clamp(g.now/g.target*100,0,100)}%"></i></div></div>
   <button class="buyBtn" data-goal="${g.id}" ${!done||claimed?'disabled':''}>${claimed?'নেওয়া হয়েছে':'নিন ৳'+BN(g.reward)}</button></div>`;
 }).join('');
 openSheet('🎯 আজকের লক্ষ্য (দিন '+BN(S.day)+')',cards+
  '<p style="margin:6px 2px">প্রতিদিন নতুন লক্ষ্য আসে। খেলতে খেলতে পূরণ করুন!</p>');
 document.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>{
  const g=dailyGoals().find(x=>x.id===b.dataset.goal);
  S.goalsClaimed[S.day+':'+g.id]=true;S.taka+=g.reward;save();
  toast('🎯 পুরস্কার +৳'+BN(g.reward));renderHeader();goalsPanel();});
}
function achievementsPanel(){
 const cards=ACHIEVEMENTS.map(a=>{
  const got=!!S.achievements[a.id];
  return `<div class="card" style="${got?'':'opacity:.55'}"><div style="font-size:32px">${got?a.icon:'🔒'}</div>
   <div class="grow"><b>${a.name}</b><small>পুরস্কার ৳${BN(a.reward)}${got?' • ✅ অর্জিত':''}</small></div></div>`;
 }).join('');
 openSheet('🏆 অর্জন',`<div class="card"><div class="grow">
  <b>মোট সার্ভ: ${BN(S.stats.served)} জন</b>
  <small>মোট আয় ৳${BN(Math.floor(S.stats.totalEarned))} • সেরা কম্বো 🔥×${BN(S.stats.bestCombo)} • সেরা দিন ৳${BN(S.stats.bestDay)}</small>
  </div></div>`+cards+'<button class="bigBtn" id="goPrestige">👑 প্রেস্টিজ</button>');
 const gp=$('#goPrestige');if(gp)gp.onclick=prestigePanel;
}
function prestigePanel(){
 const can=S.day>=10;
 openSheet('👑 প্রেস্টিজ',`
  <div class="card"><div style="font-size:36px">👑</div><div class="grow">
   <b>প্রেস্টিজ লেভেল: ${BN(S.prestige)}</b>
   <small>প্রেস্টিজ করলে টাকা, দিন আর সব আউটলেটের আপগ্রেড রিসেট হবে, কিন্তু আউটলেটের ধাপ আর অর্জন থাকবে — আর সব আয়ে স্থায়ী +২৫% বোনাস পাবেন!</small>
   <small>${can?'✅ এখন প্রেস্টিজ করতে পারবেন':'🔒 দিন ১০-এ পৌঁছালে প্রেস্টিজ খুলবে (এখন দিন '+BN(S.day)+')'}</small></div></div>
  <button class="bigBtn" id="prestigeBtn" ${can?'':'disabled style="opacity:.5"'}>👑 প্রেস্টিজ করুন (+২৫% আয়)</button>
  <button class="ghostBtn" id="resetBtn" style="color:#e5484d;width:100%">🗑️ সব ডেটা মুছে নতুন করে শুরু</button>`);
 const pb=$('#prestigeBtn');
 if(pb&&can)pb.onclick=()=>{
  S.prestige++;S.taka=100;S.day=1;Object.values(S.outlets).forEach(o=>o.upgrades=baseUpgrades());
  customers=[];playing=false;save();closeSheet();
  $('#startOverlay').style.display='flex';
  toast('👑 প্রেস্টিজ ×'+BN(S.prestige)+'! আয় বোনাস চালু');renderAll();};
 $('#resetBtn').onclick=()=>{
  if(confirm('সব ডেটা মুছে যাবে। নিশ্চিত?')){S=defaultSave();save();customers=[];playing=false;
   closeSheet();$('#startOverlay').style.display='flex';renderAll();toast('নতুন করে শুরু!');}};
}
const PANELS={map:mapPanel,upgrades:upgradesPanel,goals:goalsPanel,achievements:achievementsPanel,prestige:prestigePanel};
document.querySelectorAll('#bottomNav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#bottomNav button').forEach(x=>x.classList.toggle('active',x===b));if(b.dataset.panel==='play'){closeSheet();return;}PANELS[b.dataset.panel]();});

/* ---------- Start / help ---------- */
$('#startBtn').onclick=startDay;
$('#howBtn').onclick=()=>showModal(`<div style="font-size:40px">🍵</div><h2>কীভাবে খেলবেন?</h2>
 <p style="text-align:left;line-height:1.7">
 ১️⃣ কাস্টমারের মাথার উপরে অর্ডার দেখুন।<br>
 ২️⃣ নিচের মেনু থেকে সেই আইটেমে ট্যাপ করুন।<br>
 ৩️⃣ ধৈর্যের বার শেষ হওয়ার আগেই সার্ভ করুন — দ্রুত হলে টিপস + কম্বো!<br>
 ৪️⃣ প্রতিটা আউটলেটের সবকিছু আলাদা — ধাপ, কেটলি, চুলা, বেঞ্চ, হেল্পার, সাজ, কাপ, এমনকি মেনুও। নতুন আউটলেট রাস্তার টং + বেস আপগ্রেড থেকে শুরু!<br>
 ৫️⃣ 🗺️ ম্যাপ থেকে সারা বাংলাদেশে আউটলেট খুলুন — অন্য আউটলেট নিজে নিজে আয় করবে!<br>
 ৬️⃣ বৃষ্টি, VIP, পুলিশ — ইভেন্টে সাবধান! 🚓</p>
 <button class="bigBtn" onclick="document.querySelector('#modal').hidden=true;document.querySelector('#modalBackdrop').hidden=true">বুঝেছি!</button>`);
renderAll();
