'use strict';
/* Cha-Wala Tycoon part 2: panels, dashboard, share card, heartbeat.
   Loaded after app.js; shares its global scope. Split for deploy size. */
/* ---------- Panels ---------- */
function openSheet(title,html){if(!html||!html.trim())return;$('#sheetTitle').textContent=title;$('#sheetBody').innerHTML=html;
 $('#sheet').hidden=false;$('#sheetBackdrop').hidden=false;}
function closeSheet(){$('#sheet').hidden=true;$('#sheetBackdrop').hidden=true;document.querySelectorAll('#bottomNav button').forEach(x=>x.classList.toggle('active',x.dataset.panel==='play'));}
$('#sheetClose').onclick=closeSheet;$('#sheetBackdrop').onclick=closeSheet;
function showModal(html){$('#modalBody').innerHTML=html;$('#modal').hidden=false;$('#modalBackdrop').hidden=false;}
function hideModal(){$('#modal').hidden=true;$('#modalBackdrop').hidden=true;}

let mapCountry='bd';
function outletCardHTML(r,locked){
  const owned=!!S.outlets[r.id],cur=S.currentOutlet===r.id,lv=outletLevel(r.id);
  const tier=owned?outletTier(r.id):0,next=TIERS[tier+1];
  const upCost=owned?outletUpgradeCost(r.id):0;
  const ctry=countryById(r.country);
  return `<div class="card outletCard"><div class="cardTop">${tierPreviewHTML(tier,true)}
   <div class="grow"><b>${ctry.flag} ${r.name}</b> ${cur?'✅ এখন এখানে':''}<small>${r.desc}</small>
   ${owned?`<small>${TIERS[tier].icon} <b>${TIERS[tier].name}</b> • Lv.${BN(lv)}/${BN(MAX_OUTLET_LEVEL)} ${tierDotsHTML(tier)}</small>
   <small>${next?'পরের ধাপ: '+next.icon+' '+next.name+' — '+next.desc:'👑 সর্বোচ্চ ধাপ (MAX)!'}</small>`
    :`<small>শুরু হবে ${TIERS[0].icon} <b>${TIERS[0].name}</b> হিসেবে — আপগ্রেডে ধাপে ধাপে বদলাবে</small>`}
   <small>আয়ের গুণ ×${BN(r.mult)}${owned&&!cur?' • প্যাসিভ আয় ৳'+BN(Math.round(outletPassivePerSec(r.id)*60*(1+S.prestige*.25)))+'/মিনিট':''}</small>
   ${owned?`<small>নিজের আপগ্রেড: ${UPGRADES.map(u=>u.icon+BN(outletUpgrades(r.id)[u.id])).join(' ')}</small>`
    :'<small>সব আপগ্রেড (কেটলি/চুলা/বেঞ্চ/হেল্পার/সাজ/কাপ) বেস থেকে শুরু হবে</small>'}</div></div>
   <div class="cardActions">
   ${owned?`${cur?'':`<button class="buyBtn" data-play="${r.id}">▶️ খেলুন</button>`}
     ${next?`<button class="buyBtn alt" data-upoutlet="${r.id}" ${S.taka<upCost?'disabled':''}>⬆️ ${next.name} ৳${BN(upCost)}</button>`
       :'<button class="buyBtn alt" disabled>👑 MAX</button>'}`
    :locked?`<button class="buyBtn" disabled>🔒 লক করা</button>`
    :`<button class="buyBtn" data-buy="${r.id}" ${S.taka<r.cost?'disabled':''}>কিনুন ৳${BN(r.cost)}</button>`}
   </div></div>`;
}
function mapPanel(countryId){
 if(countryId)mapCountry=countryId;
 const ctry=countryById(mapCountry);
 const unlocked=countryUnlocked(ctry);
 const chips=ALL_COUNTRIES.map(c=>{
  const un=countryUnlocked(c),own=countryOwned(c);
  return `<button class="countryChip${c.id===mapCountry?' active':''}${un?'':' locked'}" data-country="${c.id}">${un?c.flag:'🔒'} ${c.name} <small>${BN(own)}/${BN(c.cities.length)}</small></button>`;
 }).join('');
 let mapHtml='';
 if(ctry.id==='bd'){
  const pins=REGIONS.map(r=>{
   const owned=!!S.outlets[r.id],cur=S.currentOutlet===r.id;
   return `<button class="pin ${owned?'owned':'locked'} ${cur?'current':''}" data-region="${r.id}" style="left:${r.x}%;top:${r.y}%">
    <span class="dot">${owned?'🏪':'📍'}</span><span class="lbl ${r.side||'r'}">${r.name}${owned?' Lv.'+BN(S.outlets[r.id].level):''}</span></button>`;
  }).join('');
  mapHtml=`<div id="bdMap"><svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMid meet">
   <defs><linearGradient id="bdLand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b7e6b0"/><stop offset="1" stop-color="#7cc98a"/></linearGradient></defs>
   <path d="M14.6,5.9 L37.5,9.8 L62.5,17.7 L79.2,13.8 L83.3,29.5 L97.9,33.4 L120.8,43.3 L125,53.1 L150,59 L166.7,61 L179.2,70.8 L181.2,94.4 L175,110.2 L181.2,129.8 L191.7,149.5 L193.8,177 L181.2,200.7 L179.2,224.3 L168.7,234.1 L162.5,208.5 L154.2,188.9 L143.8,175.1 L129.2,173.1 L120.8,163.3 L104.2,171.1 L91.7,179 L79.2,183 L58.3,186.9 L43.7,184.9 L39.6,169.2 L35.4,149.5 L16.7,141.6 L10.4,122 L14.6,102.3 L8.3,82.6 L6.3,63 L14.6,43.3 L4.2,27.5 Z" fill="url(#bdLand)" stroke="#0e7a5f" stroke-width="2" stroke-linejoin="round"/>
   <path d="M96,44 C92,80 98,105 104,132 C108,152 106,168 100,182" fill="none" stroke="#5db9e8" stroke-width="3" stroke-linecap="round" opacity=".8"/>
   <path d="M150,62 C138,86 126,104 112,124 C104,136 102,152 100,182" fill="none" stroke="#5db9e8" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
   <path d="M62,20 C70,48 84,74 96,96 C100,106 102,120 104,132" fill="none" stroke="#5db9e8" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>
   </svg><span class="seaLbl">বঙ্গোপসাগর 🌊</span>${pins}</div>`;
 }else{
  const wpins=ALL_COUNTRIES.map(c=>{
   const un=countryUnlocked(c);
   return `<button class="worldPin${c.id===mapCountry?' current':''}${un?'':' locked'}" data-country="${c.id}" style="left:${c.wx}%;top:${c.wy}%" title="${c.name}"><span>${un?c.flag:'🔒'}</span><small>${c.name}</small></button>`;
  }).join('');
  const cpins=ctry.cities.map(r=>{
   const owned=!!S.outlets[r.id],cur=S.currentOutlet===r.id;
   return `<button class="pin ${owned?'owned':'locked'} ${cur?'current':''}" data-region="${r.id}" style="left:${r.x}%;top:${r.y}%">
    <span class="dot">${owned?'🏪':'📍'}</span><span class="lbl ${r.side||'r'}">${r.name}${owned?' Lv.'+BN(S.outlets[r.id].level):''}</span></button>`;
  }).join('');
  mapHtml=`<div class="worldMap"><span class="worldLbl">🌍 বিশ্ব মানচিত্র</span>${wpins}</div>
   <div class="countryMap"><span class="worldLbl">${ctry.flag} ${ctry.name}</span>${cpins}</div>`;
 }
 const nextC=ALL_COUNTRIES[ALL_COUNTRIES.indexOf(ctry)+1];
 const progress=unlocked
  ?(countryMaxed(ctry)?'👑 এই দেশের সব আউটলেট MAX!'+(nextC?' পরের দেশ '+nextC.flag+' '+nextC.name+' খুলেছে!':'')
    :'খোলা '+BN(countryOwned(ctry))+'/'+BN(ctry.cities.length)+' • MAX (Lv.'+BN(MAX_OUTLET_LEVEL)+') '+BN(ctry.cities.filter(r=>S.outlets[r.id]&&S.outlets[r.id].level>=MAX_OUTLET_LEVEL).length)+'/'+BN(ctry.cities.length)
     +(nextC?(ctry.id==='bd'?' — সব খুললেই '+nextC.flag+' '+nextC.name+'!':' — সব MAX হলেই '+nextC.flag+' '+nextC.name+'!'):''))
  :unlockText(ctry);
 openSheet('🗺️ '+ctry.flag+' '+ctry.name+'-এর আউটলেট',`
  <div class="countryChips">${chips}</div>
  ${mapHtml}
  <p class="mapProgress">${progress}</p>
  <p style="margin:4px 2px">💰 আপনার টাকা: <b>৳${BN(Math.floor(S.taka))}</b> • প্যাসিভ আয়: <b>৳${BN(Math.round(passivePerSec()*60))}/মিনিট</b> • মোট আউটলেট <b>${BN(Object.keys(S.outlets).length)}/${BN(totalPlaces())}</b></p>
  ${ctry.cities.map(r=>outletCardHTML(r,!unlocked)).join('')}`);
 document.querySelectorAll('[data-country]').forEach(b=>b.onclick=()=>mapPanel(b.dataset.country));
 document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{
  const r=placeById(b.dataset.buy),c=countryById(r.country);
  if(!countryUnlocked(c)){toast(unlockText(c),3600);return;}
  if(S.taka<r.cost||S.outlets[r.id])return;
  const before=ALL_COUNTRIES.filter(x=>countryUnlocked(x)).map(x=>x.id);
  S.taka-=r.cost;S.outlets[r.id]={level:1,upgrades:baseUpgrades()};save();
  const newly=ALL_COUNTRIES.find(x=>countryUnlocked(x)&&!before.includes(x.id));
  toast(newly?'🌍🎉 নতুন দেশ খুলল: '+newly.flag+' '+newly.name+'! ম্যাপের উপরে দেশ বেছে আউটলেট খুলুন'
    :'🎉 '+r.name+'-এ নতুন '+TIERS[0].name+' খুললেন! সব আপগ্রেড বেস থেকে — আলাদা করে বড় করুন',3800);
  checkAchievements();renderAll();mapPanel();});
 document.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>{
  S.currentOutlet=b.dataset.play;save();customers=[];combo=0;
  closeSheet();renderAll();
  toast('🏪 '+countryById(region().country).flag+' '+region().name+' — '+TIERS[outletTier()].icon+' '+TIERS[outletTier()].name+' (Lv.'+BN(outletLevel())+') • হেল্পার Lv.'+BN(curUp().helper)+' • আসন '+BN(seats()));});
 document.querySelectorAll('[data-upoutlet]').forEach(b=>b.onclick=()=>{
  if(upgradeOutlet(b.dataset.upoutlet)){renderAll();mapPanel();}});
 document.querySelectorAll('.pin').forEach(p=>p.onclick=()=>{
  const r=placeById(p.dataset.region);
  toast(countryById(r.country).flag+' '+r.name+' — '+(S.outlets[r.id]?TIERS[outletTier(r.id)].name+' Lv.'+BN(S.outlets[r.id].level):'দাম ৳'+BN(r.cost)+' • আয়ের গুণ ×'+BN(r.mult)+' • শুরু '+TIERS[0].name));});
}
function upgradesPanel(){
 const tier=tierOf(S);
 const next=TIERS[tier+1];
 const cards=UPGRADES.map(u=>{
  const lv=curUp()[u.id],maxed=lv>=u.max,cost=maxed?0:upgradeCost(u);
  return `<div class="card"><div style="font-size:28px">${u.icon}</div>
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
  return `<div class="card"><div style="font-size:28px">🎯</div>
   <div class="grow"><b>${g.name}</b><small>${BN(Math.min(g.now,g.target))} / ${BN(g.target)} • পুরস্কার ৳${BN(g.reward)}</small>
   <div class="goalBar"><i style="width:${clamp(g.now/g.target*100,0,100)}%"></i></div></div>
   <button class="buyBtn" data-goal="${g.id}" ${!done||claimed?'disabled':''}>${claimed?'নেওয়া হয়েছে':'নিন ৳'+BN(g.reward)}</button></div>`;
 }).join('');
 const mission=MISSIONS[S.fun.mission];
 const missionCard=mission?`<h3 class="funH">🗺️ মিশন চেইন ${BN(S.fun.mission+1)}/${BN(MISSIONS.length)}</h3>
  <div class="card"><div style="font-size:28px">🗺️</div><div class="grow"><b>${mission.name}</b>
  <small>${BN(Math.min(mission.now(),mission.target))} / ${BN(mission.target)} • পুরস্কার ৳${BN(mission.reward)}</small>
  <div class="goalBar"><i style="width:${clamp(mission.now()/mission.target*100,0,100)}%"></i></div></div>
  <button class="buyBtn alt" id="missionClaim" ${mission.now()<mission.target?'disabled':''}>নিন ৳${BN(mission.reward)}</button></div>`
  :'<div class="card"><div class="grow"><b>👑 সব মিশন শেষ! আপনি সত্যিকারের চা-ওয়ালা টাইকুন!</b></div></div>';
 openSheet('🎯 আজকের লক্ষ্য (দিন '+BN(S.day)+')',missionCard+
  '<h3 class="funH">🎯 দৈনিক লক্ষ্য</h3>'+cards+
  '<p style="margin:6px 2px">প্রতিদিন নতুন লক্ষ্য আসে। মিশন শেষ হলে পরের মিশন খুলবে!</p>'+
  '<button class="bigBtn" id="goalsFunBtn">📦 বাজার ও রেসিপি</button>');
 const mc=$('#missionClaim');
 if(mc)mc.onclick=()=>{const m=MISSIONS[S.fun.mission];if(!m||m.now()<m.target)return;
  S.taka+=m.reward;S.fun.mission++;save();
  toast('🗺️ মিশন পুরস্কার +৳'+BN(m.reward)+'! পরের মিশন খুলল',3200);beep(1174,.15);
  renderHeader();goalsPanel();};
 $('#goalsFunBtn').onclick=()=>funPanel();
 document.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>{
  const g=dailyGoals().find(x=>x.id===b.dataset.goal);
  S.goalsClaimed[S.day+':'+g.id]=true;S.taka+=g.reward;save();
  toast('🎯 পুরস্কার +৳'+BN(g.reward));renderHeader();goalsPanel();});
}
function achievementsPanel(){
 const cards=ACHIEVEMENTS.map(a=>{
  const got=!!S.achievements[a.id];
  return `<div class="card" style="${got?'':'opacity:.55'}"><div style="font-size:28px">${got?a.icon:'🔒'}</div>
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
  <div class="card"><div style="font-size:28px">👑</div><div class="grow">
   <b>প্রেস্টিজ লেভেল: ${BN(S.prestige)}</b>
   <small>প্রেস্টিজ করলে টাকা, দিন আর সব আউটলেটের আপগ্রেড রিসেট হবে, কিন্তু আউটলেটের ধাপ আর অর্জন থাকবে — আর সব আয়ে স্থায়ী +২৫% বোনাস পাবেন!</small>
   <small>${can?'✅ এখন প্রেস্টিজ করতে পারবেন':'🔒 দিন ১০-এ পৌঁছালে প্রেস্টিজ খুলবে (এখন দিন '+BN(S.day)+')'}</small></div></div>
  <button class="bigBtn" id="prestigeBtn" ${can?'':'disabled style="opacity:.5"'}>👑 প্রেস্টিজ করুন (+২৫% আয়)</button>
  <button class="ghostBtn" id="resetBtn" style="color:#e5484d;width:100%">🗑️ সব ডেটা মুছে নতুন করে শুরু</button>`);
 const pb=$('#prestigeBtn');
 if(pb&&can)pb.onclick=()=>{
  S.prestige++;S.taka=100;S.day=1;Object.values(S.outlets).forEach(o=>o.upgrades=baseUpgrades());
  S.fun.stock={milk:30,sugar:30,leaf:30};S.fun.incomeHistory=[];
  customers=[];playing=false;delivery=null;packing=false;feverTime=0;feverMeter=0;renderDelivery();
  save();closeSheet();
  $('#startOverlay').style.display='flex';
  toast('👑 প্রেস্টিজ ×'+BN(S.prestige)+'! আয় বোনাস চালু');renderAll();};
 $('#resetBtn').onclick=()=>{
  if(confirm('সব ডেটা মুছে যাবে। নিশ্চিত?')){S=defaultSave();save();customers=[];playing=false;
   closeSheet();$('#startOverlay').style.display='flex';renderAll();toast('নতুন করে শুরু!');}};
}

/* ---------- 📊 Dashboard: empire overview ---------- */
function dashboardPanel(){
 const owned=ALL_PLACES.filter(r=>S.outlets[r.id]);
 const passiveMin=Math.round(passivePerSec()*60);
 const outletScore=id=>outletLevel(id)*1000+outletPassivePerSec(id)*60
  +Object.values(outletUpgrades(id)).reduce((a,b)=>a+b,0)*10;
 const best=owned.slice().sort((a,b)=>outletScore(b.id)-outletScore(a.id))[0];
 const stat=(icon,label,val,sub)=>`<div class="dashStat"><span>${icon}</span><small>${label}</small>
  <b>${val}</b>${sub?`<em>${sub}</em>`:''}</div>`;
 const outletCards=owned.map(r=>{
  const lv=outletLevel(r.id),tier=outletTier(r.id),u=outletUpgrades(r.id);
  const upTotal=Object.values(u).reduce((a,b)=>a+b,0);
  const upMax=UPGRADES.reduce((a,x)=>a+x.max,0);
  const menu=MENU.filter(m=>!m.special&&unlocked(m,r.id));
  const pMin=Math.round(outletPassivePerSec(r.id)*60*(1+S.prestige*.25));
  return `<div class="dashOutlet${r.id===S.currentOutlet?' current':''}">
   <div class="dashOutletHead">${tierPreviewHTML(tier,true)}
    <div class="grow"><b>${countryById(r.country).flag} ${r.name}</b>${r.id===best.id?' 👑':''}${r.id===S.currentOutlet?' <span class="dashHere">এখন এখানে</span>':''}
    <small>${TIERS[tier].icon} ${TIERS[tier].name} • Lv.${BN(lv)}/${BN(MAX_OUTLET_LEVEL)} ${tierDotsHTML(tier)}</small>
    <small>💸 প্যাসিভ ৳${BN(pMin)}/মিনিট${r.id===S.currentOutlet?' (খেলার সময় বাদে)':''}</small></div></div>
   <div class="dashUp">${UPGRADES.map(x=>`<span title="${x.name}">${x.icon}${BN(u[x.id])}</span>`).join('')}
    <b>মোট ${BN(upTotal)}/${BN(upMax)}</b></div>
   <div class="goalBar"><i style="width:${clamp(upTotal/upMax*100,0,100)}%"></i></div>
   <small class="dashMenu">🍵 মেনু ${BN(menu.length)}/${BN(MENU.filter(m=>!m.special).length)}: ${menu.map(m=>m.name).join(', ')}</small>
  </div>`;}).join('');
 const hist=S.fun.incomeHistory.slice(-7);
 const maxHist=Math.max(1,...hist.map(h=>h.total));
 const chart=hist.length?`<div class="dashChart">${hist.map(h=>`
   <div class="dashBar" title="দিন ${BN(h.day)}: ৳${BN(h.total)}">
    <small>৳${BN(h.total)}</small>
    <div class="dashBarTrack"><i style="height:${clamp(h.total/maxHist*100,4,100)}%"></i></div>
    <span>দিন ${BN(h.day)}</span></div>`).join('')}</div>
  <small class="dashNote">সর্বশেষ ${BN(hist.length)} দিনের মোট আয় (খেলা + প্যাসিভ) • সেরা দিন ৳${BN(S.stats.bestDay)}</small>`
  :'<p class="dashEmpty">📈 এখনো আয়ের হিসাব নেই — একটা দিন শেষ করলেই এখানে চার্ট দেখা যাবে।</p>';
 const stockCards=INGREDIENTS.map(ing=>{
  const n=S.fun.stock[ing.id],low=n<=5;
  return `<div class="dashStock${low?' low':''}"><span>${ing.icon}</span><b>${BN(n)}</b>
   <small>${ing.name}${low?' ⚠️ কম':''}</small>
   <div class="goalBar"><i style="width:${clamp(n/60*100,0,100)}%"></i></div></div>`;}).join('');
 const recipeChips=RECIPES.map(r=>{
  const got=!!S.fun.recipes[r.id],active=S.fun.activeRecipe===r.id;
  return `<span class="dashChip${got?' got':''}${active?' active':''}">${got?r.icon:'🔒'} ${r.name}${active?' ✅':''}</span>`;}).join('');
 const regularRows=REGULARS.map(r=>{
  const visits=S.fun.regulars[r.name]||0,lv=clamp(Math.floor(visits/3)+1,1,5);
  return `<div class="dashRow"><span>⭐ ${r.name}</span>
   <span class="lvlDots">${'●'.repeat(lv)}${'○'.repeat(5-lv)}</span>
   <b>Lv.${BN(lv)} • ${BN(visits)} বার</b></div>`;}).join('');
 const mission=MISSIONS[S.fun.mission];
 const achGot=ACHIEVEMENTS.filter(a=>S.achievements[a.id]).length;
 openSheet('📊 ড্যাশবোর্ড — চা সাম্রাজ্য',`
  <div class="dashGrid">
   ${stat('💰','টাকা','৳'+BN(Math.floor(S.taka)))}
   ${stat('⭐','তারা',BN(S.stars))}
   ${stat('📅','দিন',BN(S.day),BN(S.stats.daysPlayed)+' দিন খেলেছেন')}
   ${stat('👑','প্রেস্টিজ','×'+BN(S.prestige),'+'+BN(S.prestige*25)+'% আয়')}
   ${stat('🏪','আউটলেট',BN(owned.length)+' / '+BN(totalPlaces()))}
   ${stat('💸','প্যাসিভ আয়','৳'+BN(passiveMin)+'/মিনিট','অন্য আউটলেট থেকে')}
  </div>
  <h3 class="funH">👑 মালিকের নাম</h3>
  <div class="card ownerCard"><div style="font-size:28px">👑</div><div class="grow">
   <b>${ownerName()?'মালিক: '+escHtml(ownerName()):'মালিকের নাম বসানো হয়নি'}</b>
   <small>নামটা দোকানের সাইনবোর্ড, শেয়ার কার্ড আর সাম্রাজ্যের কার্ডে দেখা যাবে।</small>
   <div class="ownerEdit">
    <input id="ownerNameInput" type="text" maxlength="24" autocomplete="name"
     placeholder="যেমন: Ahmed Akash / আহমেদ আকাশ" value="${escHtml(ownerName())}"
     aria-label="মালিকের নাম">
    <button class="buyBtn" id="ownerSaveBtn">সেভ করুন</button>
   </div>
   <small class="dashNote">বাংলা বা English • সর্বোচ্চ ২৪ অক্ষর • খালি রাখলেও চলবে</small>
  </div></div>
  <div class="card dashBest"><div style="font-size:28px">👑</div><div class="grow">
   <b>সেরা আউটলেট: ${best.name}</b>
   <small>${TIERS[outletTier(best.id)].icon} ${TIERS[outletTier(best.id)].name} Lv.${BN(outletLevel(best.id))}
   • প্যাসিভ ৳${BN(Math.round(outletPassivePerSec(best.id)*60*(1+S.prestige*.25)))}/মিনিট
   • আপগ্রেড মোট ${BN(Object.values(outletUpgrades(best.id)).reduce((a,b)=>a+b,0))} লেভেল</small></div></div>
  <h3 class="funH">🌍 দেশের অগ্রগতি</h3>
  ${ALL_COUNTRIES.map(c=>{const un=countryUnlocked(c),own=countryOwned(c),
    mx=c.cities.filter(r=>S.outlets[r.id]&&S.outlets[r.id].level>=MAX_OUTLET_LEVEL).length;
   return `<div class="dashRow"><span>${un?c.flag:'🔒'} ${c.name}</span>
    <b>${un?'খোলা '+BN(own)+'/'+BN(c.cities.length)+' • MAX '+BN(mx)+'/'+BN(c.cities.length):'লক করা'}</b></div>
    <div class="goalBar"><i style="width:${clamp(own/c.cities.length*100,0,100)}%"></i></div>`;}).join('')}
  <small class="dashNote">🇧🇩 সব আউটলেট খুললেই 🇮🇳 ভারত — তারপর প্রতিটা দেশের সব আউটলেট Lv.${BN(MAX_OUTLET_LEVEL)} (MAX) হলেই পরের দেশ!</small>
  <h3 class="funH">🎮 গ্রাফিক্স কোয়ালিটি</h3>
  <div class="dashRow"><span>✨ 3D গ্রাফিক্স</span>
   <span class="gfxToggle">
    <button class="buyBtn${S.graphics==='high'?'':' alt'}" data-gfx="high">High</button>
    <button class="buyBtn${S.graphics==='balanced'?'':' alt'}" data-gfx="balanced">Balanced</button>
   </span></div>
  <small class="dashNote">High = সবচেয়ে ঝকঝকে (ডিফল্ট) • ফোন ধীর হলে Balanced বেছে নিন</small>
  <h3 class="funH">📈 আয়ের চার্ট</h3>${chart}
  <h3 class="funH">🏪 সব আউটলেট (${BN(owned.length)})</h3>
  <div class="dashOutlets">${outletCards}</div>
  <h3 class="funH">🎮 মোট রেকর্ড</h3>
  <div class="dashGrid">
   ${stat('🍵','মোট সার্ভ',BN(S.stats.served)+' জন')}
   ${stat('💰','মোট আয়','৳'+BN(Math.floor(S.stats.totalEarned)))}
   ${stat('✨','পারফেক্ট ঢালা',BN(S.fun.perfect)+' বার')}
   ${stat('📱','ডেলিভারি',BN(S.fun.deliveries)+'টি')}
   ${stat('🔥','সেরা কম্বো','×'+BN(S.stats.bestCombo))}
   ${stat('🔥','ফিভার মোড',BN(S.fun.feverCount)+' বার')}
  </div>
  <h3 class="funH">📦 স্টক</h3><div class="dashStocks">${stockCards}</div>
  <button class="ghostBtn dashLink" id="dashMarket">📦 বাজার ও রেসিপি খুলুন</button>
  <h3 class="funH">🧪 রেসিপি (${BN(Object.keys(S.fun.recipes).length)}/${BN(RECIPES.length)})</h3>
  <div class="dashChips">${recipeChips}</div>
  <h3 class="funH">⭐ নিয়মিত কাস্টমার</h3>${regularRows}
  <h3 class="funH">🎯 মিশন ও অর্জন</h3>
  <div class="dashRow"><span>🗺️ মিশন চেইন</span><b>${BN(Math.min(S.fun.mission,MISSIONS.length))}/${BN(MISSIONS.length)} শেষ</b></div>
  <div class="goalBar"><i style="width:${clamp(S.fun.mission/MISSIONS.length*100,0,100)}%"></i></div>
  ${mission?`<small class="dashNote">চলমান: ${mission.name} (${BN(Math.min(mission.now(),mission.target))}/${BN(mission.target)})</small>`
   :'<small class="dashNote">👑 সব মিশন শেষ!</small>'}
  <div class="dashRow"><span>🏆 অর্জন</span><b>${BN(achGot)}/${BN(ACHIEVEMENTS.length)}</b></div>
  <div class="goalBar"><i style="width:${clamp(achGot/ACHIEVEMENTS.length*100,0,100)}%"></i></div>
  <div class="dashActions">
   <button class="buyBtn" id="dashGoals">🎯 লক্ষ্য</button>
   <button class="buyBtn alt" id="dashAch">🏆 অর্জন</button>
   <button class="buyBtn" id="dashMap">🗺️ ম্যাপ</button>
  </div>`);
 const go=(id,fn)=>{const el=$(id);if(el)el.onclick=fn;};
 document.querySelectorAll('[data-gfx]').forEach(b=>b.onclick=()=>{
  S.graphics=b.dataset.gfx;save();
  if(window.Game3D&&Game3D.setQuality)Game3D.setQuality(S.graphics);
  toast('🎮 গ্রাফিক্স: '+(S.graphics==='high'?'High ✨':'Balanced ⚖️'));dashboardPanel();});
 const ownerInput=$('#ownerNameInput'),ownerSave=$('#ownerSaveBtn');
 const saveOwner=()=>{S.ownerName=cleanOwnerName(ownerInput?ownerInput.value:'');save();renderAll();
  toast(S.ownerName?'👑 মালিক: '+S.ownerName:'👑 মালিকের নাম মুছে ফেলা হলো');
  if(typeof sendHeartbeat==='function')sendHeartbeat();dashboardPanel();};
 if(ownerSave)ownerSave.onclick=saveOwner;
 if(ownerInput)ownerInput.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();saveOwner();}};
 go('#dashMarket',funPanel);go('#dashGoals',goalsPanel);
 go('#dashAch',achievementsPanel);go('#dashMap',mapPanel);
}

const PANELS={dashboard:dashboardPanel,map:mapPanel,upgrades:upgradesPanel,goals:goalsPanel,achievements:achievementsPanel,prestige:prestigePanel};
document.querySelectorAll('#bottomNav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('#bottomNav button').forEach(x=>x.classList.toggle('active',x===b));if(b.dataset.panel==='play'){closeSheet();return;}PANELS[b.dataset.panel]();});

/* ---------- Start / help ---------- */
$('#startBtn').onclick=showDayChoice;
const ownerLineEl=$('#ownerLine');if(ownerLineEl){ownerLineEl.style.cursor='pointer';
 ownerLineEl.title='মালিকের নাম বসাতে ড্যাশবোর্ড খুলুন';ownerLineEl.onclick=()=>dashboardPanel();}
$('#howBtn').onclick=()=>showModal(`<div style="font-size:28px">🍵</div><h2>কীভাবে খেলবেন?</h2>
 <p style="text-align:left;line-height:1.55">
 ১️⃣ কাস্টমারের মাথার উপরে অর্ডার দেখুন।<br>
 ২️⃣ নিচের মেনু থেকে সেই আইটেমে ট্যাপ করুন।<br>
 ৩️⃣ ধৈর্যের বার শেষ হওয়ার আগেই সার্ভ করুন — দ্রুত হলে টিপস + কম্বো!<br>
 ৪️⃣ প্রতিটা আউটলেটের সবকিছু আলাদা — ধাপ, কেটলি, চুলা, বেঞ্চ, হেল্পার, সাজ, কাপ, এমনকি মেনুও। নতুন আউটলেট রাস্তার টং + বেস আপগ্রেড থেকে শুরু!<br>
 ৫️⃣ 🗺️ ম্যাপ থেকে সারা বাংলাদেশে আউটলেট খুলুন — অন্য আউটলেট নিজে নিজে আয় করবে!<br>
 ৬️⃣ বৃষ্টি, VIP, পুলিশ — ইভেন্টে সাবধান! 🚓<br>
 ৭️⃣ ✨ <b>গোল্ডেন অর্ডার:</b> মার্কার সোনালি জায়গায় থাকতে ঢালুন — পারফেক্ট হলে বড় টিপস!<br>
 ৮️⃣ 🔥 কম্বো আর পারফেক্ট সার্ভে <b>ফিভার মোড</b> — ১২ সেকেন্ড আয় ×২!<br>
 ৯️⃣ 📱 <b>ডেলিভারি:</b> ফোনের অর্ডার ক্রম অনুযায়ী প্যাক করুন।<br>
 🔟 📦 চায়ের <b>স্টক</b> (দুধ/চিনি/পাতা) খেয়াল রাখুন, 🧪 দুটি আইটেম মিলিয়ে <b>স্পেশাল রেসিপি</b> বানান, ⭐ নিয়মিত কাস্টমারদের লেভেল বাড়ান!<br>
 ১️⃣১️⃣ প্রতিদিন আবহাওয়া দেখে <b>ছাড় / প্রিমিয়াম / উৎসব</b> দিন বেছে নিন, দিন শেষে 🎡 লাকি স্পিন!<br>📊 <b>ড্যাশবোর্ডে</b> পুরো সাম্রাজ্যের হিসাব — আউটলেট, আয়ের চার্ট, স্টক, রেকর্ড!<br>🌍 <b>বিশ্বজয়:</b> বাংলাদেশের সব আউটলেট খুললেই 🇮🇳 ভারত খুলবে — তারপর প্রতিটা দেশের সব আউটলেট MAX (Lv.৬) হলেই পরের দেশ: নেপাল, শ্রীলঙ্কা, থাইল্যান্ড, মালয়েশিয়া, দুবাই, লন্ডন, নিউইয়র্ক! প্রতিটা জায়গার পেছনের দৃশ্যও আলাদা।<br>🎮 গ্রাফিক্স <b>High/Balanced</b> ড্যাশবোর্ড থেকে বদলানো যায়।<br>👑 <b>মালিকের নাম</b> ড্যাশবোর্ড থেকে বসান — সাইনবোর্ড আর শেয়ার কার্ডে আপনার নাম দেখা যাবে!<br>🌟 <b>আজকের স্পেশাল</b> আইটেমে দাম +৫০%, আর 📸 <b>কার্ড</b> বোতামে নিজের স্কোরের ছবি শেয়ার করুন!</p>
 <button class="bigBtn" onclick="document.querySelector('#modal').hidden=true;document.querySelector('#modalBackdrop').hidden=true">বুঝেছি!</button>`);
/* ---------- 📸 Share score card (canvas image) ---------- */
async function shareScoreCard(){
 const tier=tierOf(S),cv=document.createElement('canvas');cv.width=1080;cv.height=1350;
 const c=cv.getContext('2d');
 const g=c.createLinearGradient(0,0,0,1350);
 g.addColorStop(0,'#0b3d2e');g.addColorStop(.55,'#116149');g.addColorStop(1,'#071f17');
 c.fillStyle=g;c.fillRect(0,0,1080,1350);
 c.strokeStyle='#f5a623';c.lineWidth=14;c.strokeRect(36,36,1008,1278);
 c.textAlign='center';c.fillStyle='#ffe9b0';
 c.font='800 92px "Baloo Da 2","Hind Siliguri",sans-serif';
 c.fillText('🍵 চা-ওয়ালা টাইকুন',540,190);
 c.font='700 54px "Hind Siliguri",sans-serif';c.fillStyle='#fff6e5';
 c.fillText(TIERS[tier].icon+' '+region().name+' • '+TIERS[tier].name+' Lv.'+BN(outletLevel()),540,290);
 c.font='600 44px "Hind Siliguri",sans-serif';c.fillStyle='#ffd98a';
 c.fillText(ownerName()?'👑 মালিক: '+ownerName():'মামার টং থেকে প্রিমিয়াম ক্যাফে!',540,365);
 const rows=[['📅 দিন',BN(S.day)],['💰 টাকা','৳'+BN(Math.floor(S.taka))],
  ['⭐ তারা',BN(S.stars)],['🏪 আউটলেট',BN(Object.keys(S.outlets).length)+' / '+BN(totalPlaces())],
  ['🍵 মোট সার্ভ',BN(S.stats.served)+' জন'],['🔥 সেরা কম্বো','×'+BN(S.stats.bestCombo)],
  ['🌟 আজকের স্পেশাল',chaOfDay().name]];
 c.font='600 52px "Hind Siliguri",sans-serif';
 rows.forEach((r,i)=>{const y=520+i*104;
  c.fillStyle='rgba(255,255,255,.10)';
  c.beginPath();if(c.roundRect)c.roundRect(120,y-64,840,88,24);else c.rect(120,y-64,840,88);c.fill();
  c.fillStyle='#cfe8dc';c.textAlign='left';c.fillText(r[0],170,y);
  c.fillStyle='#fff';c.textAlign='right';c.fillText(r[1],910,y);c.textAlign='center';});
 c.fillStyle='#ffe9b0';c.font='800 46px "Hind Siliguri",sans-serif';
 c.fillText('cha-wala-tycoon.vercel.app',540,1280);
 const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
 if(!blob){toast('📸 কার্ড বানানো গেল না');return;}
 const file=new File([blob],'cha-wala-tycoon.png',{type:'image/png'});
 try{
  if(navigator.canShare&&navigator.canShare({files:[file]})){
   await navigator.share({files:[file],title:'চা-ওয়ালা টাইকুন',
    text:(ownerName()?'👑 মালিক '+ownerName()+'-এর ':'আমার ')+'চা সাম্রাজ্য! 🍵 দিন '+BN(S.day)+' • '+TIERS[tier].name});
   toast('📸 শেয়ার হয়ে গেছে!');return;}
 }catch(e){if(e&&e.name==='AbortError')return;}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);
 a.download='cha-wala-tycoon.png';a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),4000);
 toast('📸 কার্ড ডাউনলোড হলো — বন্ধুদের পাঠান!');
}
const shareBtnEl=$('#shareBtn');if(shareBtnEl)shareBtnEl.onclick=()=>shareScoreCard();
/* ---------- Player stats heartbeat (admin dashboard) ----------
   Anonymous: a random player id kept on this phone, latest progress
   sent to the Mamar Tong Supabase project every 45s and at day end so
   Iron can see how many people play. No account, no email. Failures
   (offline, backend not set up yet) are silent and retried later. */
const STATS_URL='https://ssjqzjlhmulbutryqtij.supabase.co/rest/v1/rpc/heartbeat_game';
const STATS_KEY='sb_publishable_9tFVszHNkv9Ihi_tYotX-A_hkazxvY9';
function statsPlayerId(){
 let id=null;try{id=localStorage.getItem('cha-wala-player-id');}catch(e){}
 if(!id){id='p-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
  try{localStorage.setItem('cha-wala-player-id',id);}catch(e){}}
 return id;
}
function statsPlayerName(){
 if(ownerName())return ownerName().slice(0,40);
 try{
  const q=new URLSearchParams(location.search);
  const fromUrl=q.get('player')||q.get('name')||q.get('username');
  if(fromUrl){localStorage.setItem('cha-wala-player-name',fromUrl.slice(0,40));return fromUrl.slice(0,40);}
  const saved=localStorage.getItem('cha-wala-player-name')
    ||localStorage.getItem('mamar-tong-username')||localStorage.getItem('mamarTongUsername');
  if(saved)return String(saved).slice(0,40);
 }catch(e){}
 return 'Guest-'+statsPlayerId().slice(-4).toUpperCase();
}
let statsPending=false,statsSending=false;
function sendHeartbeat(){
 if(statsSending)return;
 if(!navigator.onLine){statsPending=true;return;}
 statsSending=true;
 const body={p_game:'cha-wala-tycoon',p_player_id:statsPlayerId(),
  p_player_name:statsPlayerName(),p_day:S.day,p_taka:Math.floor(S.taka),
  p_outlets:Object.keys(S.outlets||{}).length,p_prestige:S.prestige,
  p_served:S.stats.served,p_play_seconds:Math.floor(S.stats.playSeconds||0)};
 fetch(STATS_URL,{method:'POST',keepalive:true,
  headers:{'Content-Type':'application/json',apikey:STATS_KEY,
   Authorization:'Bearer '+STATS_KEY},
  body:JSON.stringify(body)})
  .then(r=>{statsPending=!r.ok;})
  .catch(()=>{statsPending=true;})
  .finally(()=>{statsSending=false;});
}
/* Cumulative playing time: 1s tick, visible tab only, saved periodically */
let playTickCount=0;
setInterval(()=>{if(document.hidden)return;S.stats.playSeconds=(S.stats.playSeconds||0)+1;if(++playTickCount>=15){playTickCount=0;save();}},1000);
window.addEventListener('pagehide',()=>save());
sendHeartbeat();
setInterval(()=>{if(!document.hidden||statsPending)sendHeartbeat();},45000);
window.addEventListener('online',()=>{if(statsPending)sendHeartbeat();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sendHeartbeat();});

renderAll();

