'use strict';
/* চা-ওয়ালা টাইকুন — standalone static game, localStorage save */
const $=s=>document.querySelector(s);
const BN=n=>Number(n).toLocaleString('bn-BD');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];

/* ---------- Data ---------- */
const MENU=[
 {id:'rong', name:'রং চা',   icon:'🍵', price:10, unlockDay:1},
 {id:'dudh', name:'দুধ চা',  icon:'☕', price:15, unlockDay:1},
 {id:'biscuit',name:'বিস্কুট',icon:'🍪', price:10, unlockDay:1},
 {id:'singara',name:'সিঙ্গারা',icon:'🥟', price:15, unlockDay:2},
 {id:'bon',  name:'বনরুটি',  icon:'🍞', price:20, unlockDay:3},
 {id:'lebu', name:'লেবু চা', icon:'🍋', price:20, unlockDay:4},
 {id:'ada',  name:'আদা চা',  icon:'🫚', price:25, unlockDay:5},
 {id:'coffee',name:'কফি',    icon:'🥤', price:40, unlockDay:7},
 {id:'cake', name:'কেক',     icon:'🍰', price:50, unlockDay:9},
 {id:'malai',name:'মালাই চা',icon:'🧋', price:60, unlockDay:12},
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
const TIERS=[
 {name:'মামার টং', sign:'মামার টং 🍵', decor:'', tables:'🪑🪑'},
 {name:'উন্নত টং', sign:'মামার টং 🍵✨', decor:'🏮', tables:'🪑🪑🪑'},
 {name:'চা ঘর', sign:'চা ঘর ☕', decor:'🏮🪴', tables:'🪑🪑🪑🪑'},
 {name:'ক্যাফে', sign:'BANABO Café ☕', decor:'🪴💡', tables:'🛋️🪑🛋️'},
 {name:'প্রিমিয়াম ক্যাফে', sign:'✨ Premium Café ✨', decor:'🪴💡🎨', tables:'🛋️🛋️🛋️'},
 {name:'লাক্সারি লাউঞ্জ', sign:'👑 Luxury Tea Lounge 👑', decor:'💎🪴💡🎨', tables:'🛋️🛋️🛋️🛋️'},
];
const FACES=['🧑🏽','👨🏽','👩🏽','👴🏽','👵🏽','🧕🏽','👦🏽','👧🏽','🧔🏽','👱🏽‍♀️','🕵🏽','👷🏽'];
const ACHIEVEMENTS=[
 {id:'serve50', name:'প্রথম ৫০ কাস্টমার', icon:'🍵', check:s=>s.stats.served>=50, reward:200},
 {id:'serve500',name:'৫০০ কাস্টমার সার্ভ', icon:'☕', check:s=>s.stats.served>=500, reward:1500},
 {id:'earn10k', name:'মোট আয় ৳১০,০০০', icon:'💰', check:s=>s.stats.totalEarned>=10000, reward:1000},
 {id:'earn100k',name:'মোট আয় ৳১,০০,০০০',icon:'🤑', check:s=>s.stats.totalEarned>=100000, reward:8000},
 {id:'combo10', name:'১০ কম্বো', icon:'🔥', check:s=>s.stats.bestCombo>=10, reward:500},
 {id:'outlets3',name:'৩টি আউটলেট', icon:'🗺️', check:s=>Object.keys(s.outlets).length>=3, reward:2000},
 {id:'outlets10',name:'সারা বাংলাদেশ!',icon:'🇧🇩',check:s=>Object.keys(s.outlets).length>=10, reward:20000},
 {id:'day10',   name:'১০ দিন পার', icon:'📅', check:s=>s.day>=10, reward:1000},
 {id:'cafe',    name:'ক্যাফে মালিক', icon:'🏪', check:s=>tierOf(s)>=3, reward:3000},
 {id:'luxury',  name:'লাক্সারি লাউঞ্জ',icon:'👑',check:s=>tierOf(s)>=5, reward:15000},
];

/* ---------- Save ---------- */
const SAVE_KEY='cha-wala-tycoon-save-v1';
function defaultSave(){return{
 taka:100, stars:0, day:1, prestige:0,
 upgrades:{seat:0,kettle:0,stove:0,helper:0,decor:0,cup:0},
 outlets:{dhaka:{level:1}}, currentOutlet:'dhaka',
 achievements:{}, goalDay:0, goalsClaimed:{},
 stats:{served:0,totalEarned:0,bestCombo:0,bestDay:0,daysPlayed:0},
};}
let S;
try{S=Object.assign(defaultSave(),JSON.parse(localStorage.getItem(SAVE_KEY)||'{}'));}catch(e){S=defaultSave();}
S.upgrades=Object.assign(defaultSave().upgrades,S.upgrades||{});
S.stats=Object.assign(defaultSave().stats,S.stats||{});
if(!S.outlets||!S.outlets.dhaka)S.outlets={dhaka:{level:1}};
function save(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(S));}catch(e){}}

/* ---------- Derived ---------- */
function region(){return REGIONS.find(r=>r.id===S.currentOutlet)||REGIONS[0];}
function outletLevel(id){return (S.outlets[id||S.currentOutlet]||{}).level||0;}
function totalUpgradeLevels(){return Object.values(S.upgrades).reduce((a,b)=>a+b,0);}
function tierOf(s){const t=Object.values(s.upgrades).reduce((a,b)=>a+b,0)+Object.values(s.outlets).reduce((a,o)=>a+o.level,0);
 return t>=55?5:t>=38?4:t>=24?3:t>=14?2:t>=6?1:0;}
function seats(){return 3+S.upgrades.seat+(outletLevel()>=3?1:0);}
function priceMult(){return region().mult*(1+S.upgrades.kettle*.05+S.upgrades.cup*.04)*(1+S.prestige*.25)*(1+(outletLevel()-1)*.12);}
function patienceBase(){return 16*(1+S.upgrades.stove*.08);}
function dayTarget(){return Math.round((250+S.day*90)*region().mult*(1+S.prestige*.2));}
function upgradeCost(u){return Math.round(u.base*Math.pow(1.65,S.upgrades[u.id]));}
function outletUpgradeCost(id){return Math.round(600*Math.pow(1.9,outletLevel(id))*(REGIONS.find(r=>r.id===id).mult));}
function passivePerSec(){let p=0;for(const id in S.outlets){if(id===S.currentOutlet)continue;
 const r=REGIONS.find(x=>x.id===id);p+=r.mult*S.outlets[id].level*0.9;}return p*(1+S.prestige*.25);}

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
 $('#shopTierLabel').textContent=TIERS[tier].name+(S.prestige?' 👑×'+BN(S.prestige):'');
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
 $('#signboard').textContent=TIERS[tier].sign;
 $('#decor').textContent=TIERS[tier].decor;
 $('#tables').textContent=TIERS[tier].tables;
 $('#lights').textContent=tier>=1?'● ● ● ● ● ● ●':'· · · · · · ·';
 $('#helper').hidden=S.upgrades.helper<1;
 scene.classList.toggle('raining',activeEvent==='rain');
 $('#darkOverlay').hidden=activeEvent!=='loadshedding';
}
function unlocked(item){return S.day>=item.unlockDay||S.prestige>0;}
function renderMenu(){
 const needed=new Set();
 customers.forEach(c=>c.order.forEach(o=>{if(!o.done)needed.add(o.id);}));
 $('#menu').innerHTML=MENU.map(m=>{
  const un=unlocked(m);
  return `<button class="menuItem ${un?'':'locked'} ${needed.has(m.id)?'needed':''}" data-item="${m.id}">
   ${un?'':'<span class="lockTag">🔒</span>'}
   <span class="ic">${m.icon}</span><span class="nm">${m.name}</span>
   <span class="pr">${un?'৳'+BN(Math.round(m.price*priceMult())):'দিন '+BN(m.unlockDay)}</span></button>`;
 }).join('');
 document.querySelectorAll('.menuItem').forEach(b=>b.onclick=()=>serveItem(b.dataset.item));
}
function renderCustomers(){
 $('#customers').innerHTML=customers.map(c=>{
  const pct=clamp(c.patience/c.maxPatience*100,0,100);
  return `<div class="customer ${c.vip?'vip':''}" data-id="${c.id}">
   <div class="face">${c.face}</div><div class="body"></div>
   <div class="order">${c.order.map(o=>`<span class="${o.done?'done':''}">${MENU.find(m=>m.id===o.id).icon}</span>`).join('')}</div>
   <div class="patience ${pct<30?'low':''}"><i style="width:${pct}%"></i></div></div>`;
 }).join('');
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
 customers.push({id:nextId++,face:vip?'🤴🏽':pick(FACES),order,patience:pat,maxPatience:pat,vip});
 renderCustomers();renderMenu();
}
function serveItem(itemId,byHelper=false){
 if(!playing)return;
 const item=MENU.find(m=>m.id===itemId);
 if(!unlocked(item)){toast('🔒 '+item.name+' আনলক হবে দিন '+BN(item.unlockDay)+'-এ');return;}
 const c=customers.find(c=>c.order.some(o=>o.id===itemId&&!o.done));
 if(!c){if(!byHelper){combo=0;beep(180,.08,'square',.04);renderHeader();}return;}
 c.order.find(o=>o.id===itemId&&!o.done).done=true;
 beep(660+combo*30,.08);
 if(c.order.every(o=>o.done))completeCustomer(c);
 else{renderCustomers();renderMenu();}
}
function completeCustomer(c){
 const base=c.order.reduce((sum,o)=>sum+MENU.find(m=>m.id===o.id).price,0)*priceMult();
 const patienceRatio=c.patience/c.maxPatience;
 combo++;bestComboToday=Math.max(bestComboToday,combo);
 S.stats.bestCombo=Math.max(S.stats.bestCombo,combo);
 const tip=base*(patienceRatio*.35)*(1+S.upgrades.decor*.1)*(c.vip?2.5:1);
 const comboBonus=combo>=3?base*.05*(combo-2):0;
 const total=Math.round(base+tip+comboBonus);
 dayEarned+=total;S.taka+=total;S.stats.served++;S.stats.totalEarned+=total;servedToday++;
 customers=customers.filter(x=>x.id!==c.id);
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
 customers.forEach(c=>{c.patience-=dt;});
 const leaving=customers.filter(c=>c.patience<=0);
 if(leaving.length){customers=customers.filter(c=>c.patience>0);combo=0;changed=true;
  toast('😡 কাস্টমার রেগে চলে গেলেন!');beep(200,.15,'square',.05);}
 // helper auto-serve
 if(S.upgrades.helper>0){helperTimer-=dt;
  if(helperTimer<=0){helperTimer=Math.max(1.6,4.5-S.upgrades.helper*.6);
   const c=customers[0];if(c){const o=c.order.find(o=>!o.done);if(o)serveItem(o.id,true);}}}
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
  const upCost=owned?outletUpgradeCost(r.id):0;
  return `<div class="card"><div style="font-size:30px">${owned?'🏪':'📍'}</div>
   <div class="grow"><b>${r.name}</b> ${cur?'✅ এখন এখানে':''}<small>${r.desc}</small>
   <small>আয়ের গুণ ×${BN(r.mult)}${owned?' • লেভেল '+BN(lv)+(cur?'':' • প্যাসিভ আয় চলছে'):''}</small></div>
   <div style="display:flex;flex-direction:column;gap:6px">
   ${owned?`${cur?'':`<button class="buyBtn" data-play="${r.id}">▶️ খেলুন</button>`}
     <button class="buyBtn alt" data-upoutlet="${r.id}" ${S.taka<upCost?'disabled':''}>⬆️ ৳${BN(upCost)}</button>`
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
  if(S.taka<r.cost)return;S.taka-=r.cost;S.outlets[r.id]={level:1};save();
  toast('🎉 '+r.name+' আউটলেট খুললেন!');checkAchievements();renderAll();mapPanel();});
 document.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>{
  S.currentOutlet=b.dataset.play;save();customers=[];combo=0;
  toast('🏪 এখন '+region().name+' আউটলেটে খেলছেন');closeSheet();renderAll();});
 document.querySelectorAll('[data-upoutlet]').forEach(b=>b.onclick=()=>{
  const id=b.dataset.upoutlet,cost=outletUpgradeCost(id);
  if(S.taka<cost)return;S.taka-=cost;S.outlets[id].level++;save();
  toast('⬆️ আউটলেট লেভেল '+BN(S.outlets[id].level)+'!');renderAll();mapPanel();});
 document.querySelectorAll('.pin').forEach(p=>p.onclick=()=>{
  const r=REGIONS.find(x=>x.id===p.dataset.region);
  toast(r.name+' — '+(S.outlets[r.id]?'লেভেল '+BN(S.outlets[r.id].level):'দাম ৳'+BN(r.cost)));});
}
function upgradesPanel(){
 const tier=tierOf(S);
 const next=TIERS[tier+1];
 const cards=UPGRADES.map(u=>{
  const lv=S.upgrades[u.id],maxed=lv>=u.max,cost=maxed?0:upgradeCost(u);
  return `<div class="card"><div style="font-size:32px">${u.icon}</div>
   <div class="grow"><b>${u.name}</b> <span class="lvlDots">${'●'.repeat(lv)}${'○'.repeat(u.max-lv)}</span>
   <small>${u.desc}</small><small>লেভেল ${BN(lv)}/${BN(u.max)}</small></div>
   <button class="buyBtn" data-up="${u.id}" ${maxed||S.taka<cost?'disabled':''}>${maxed?'MAX':'⬆️ ৳'+BN(cost)}</button></div>`;
 }).join('');
 openSheet('⬆️ আপগ্রেড',`
  <div class="card"><div style="font-size:34px">🏪</div><div class="grow">
   <b>এখন: ${TIERS[tier].name}</b><small>${next?'পরের ধাপ: '+next.name+' — আপগ্রেড আর আউটলেট বাড়ালেই দোকানের চেহারা বদলে যাবে!':'সর্বোচ্চ ধাপে পৌঁছে গেছেন! 👑'}</small>
   <small>ধাপ: টং → উন্নত টং → চা ঘর → ক্যাফে → প্রিমিয়াম ক্যাফে → লাক্সারি লাউঞ্জ</small></div></div>
  <p style="margin:4px 2px">💰 টাকা: <b>৳${BN(Math.floor(S.taka))}</b></p>${cards}`);
 document.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{
  const u=UPGRADES.find(x=>x.id===b.dataset.up),cost=upgradeCost(u);
  if(S.taka<cost||S.upgrades[u.id]>=u.max)return;
  S.taka-=cost;S.upgrades[u.id]++;save();checkAchievements();
  toast(u.icon+' '+u.name+' লেভেল '+BN(S.upgrades[u.id])+'!');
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
   <small>প্রেস্টিজ করলে টাকা, দিন আর আপগ্রেড রিসেট হবে, কিন্তু আউটলেট আর অর্জন থাকবে — আর সব আয়ে স্থায়ী +২৫% বোনাস পাবেন!</small>
   <small>${can?'✅ এখন প্রেস্টিজ করতে পারবেন':'🔒 দিন ১০-এ পৌঁছালে প্রেস্টিজ খুলবে (এখন দিন '+BN(S.day)+')'}</small></div></div>
  <button class="bigBtn" id="prestigeBtn" ${can?'':'disabled style="opacity:.5"'}>👑 প্রেস্টিজ করুন (+২৫% আয়)</button>
  <button class="ghostBtn" id="resetBtn" style="color:#e5484d;width:100%">🗑️ সব ডেটা মুছে নতুন করে শুরু</button>`);
 const pb=$('#prestigeBtn');
 if(pb&&can)pb.onclick=()=>{
  S.prestige++;S.taka=100;S.day=1;S.upgrades={seat:0,kettle:0,stove:0,helper:0,decor:0,cup:0};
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
 ৪️⃣ টাকা জমিয়ে আপগ্রেড করুন, দোকান টং থেকে ক্যাফে হবে।<br>
 ৫️⃣ 🗺️ ম্যাপ থেকে সারা বাংলাদেশে আউটলেট খুলুন — অন্য আউটলেট নিজে নিজে আয় করবে!<br>
 ৬️⃣ বৃষ্টি, VIP, পুলিশ — ইভেন্টে সাবধান! 🚓</p>
 <button class="bigBtn" onclick="document.querySelector('#modal').hidden=true;document.querySelector('#modalBackdrop').hidden=true">বুঝেছি!</button>`);
renderAll();
