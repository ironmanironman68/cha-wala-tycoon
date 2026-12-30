'use strict';
/* চা-ওয়ালা টাইকুন — standalone static game, localStorage save */
const $=s=>document.querySelector(s);
const BN=n=>Number(n).toLocaleString('bn-BD');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.floor(Math.random()*a.length)];
/* Owner name: Bengali/English, max 24 characters, blank by default */
function cleanOwnerName(v){return [...String(v||'').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim()].slice(0,24).join('').trim();}
function ownerName(){return cleanOwnerName(S&&S.ownerName);}
function escHtml(v){return String(v||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}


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
 {id:'special',name:'স্পেশাল চা',icon:teaGlass('#a85a18','#ffd98a','<circle cx="24" cy="17" r="3" fill="#fff3d6"/>'),price:85,unlockDay:1,unlockLevel:1,special:true},
];
/* ---------- Fun mechanics data (v9) ---------- */
const INGREDIENTS=[
 {id:'milk',name:'দুধ',icon:'🥛',base:6},
 {id:'sugar',name:'চিনি',icon:'🍬',base:4},
 {id:'leaf',name:'চা পাতা',icon:'🍃',base:5},
];
const ITEM_STOCK={rong:{leaf:1,sugar:1},dudh:{leaf:1,milk:1,sugar:1},lebu:{leaf:1,sugar:1},
 ada:{leaf:1,sugar:1},coffee:{milk:1,sugar:1},malai:{leaf:1,milk:2,sugar:1},
 special:{leaf:1,milk:1,sugar:1},biscuit:{},singara:{},bon:{},cake:{sugar:1}};
const RECIPES=[
 {id:'gur',name:'গুড়ের চা',icon:teaGlass('#8a4a12','#e8a33c'),price:75,combo:['rong','dudh'],clue:'রং চা + দুধ চা',desc:'গুড়ের মিষ্টি ঘ্রাণ'},
 {id:'mint',name:'পুদিনা চা',icon:teaGlass('#3f9e5f','#bfe9c9','<path d="M18 16c-3-4-1-7 3-7 0 4-1 6-3 7Z" fill="#2e9e5b"/>'),price:80,combo:['lebu','rong'],clue:'লেবু চা + রং চা',desc:'ঠান্ডা-তাজা পুদিনা'},
 {id:'masala',name:'মাসালা চা',icon:teaGlass('#b85c14','#ffb52e','<circle cx="20" cy="17" r="2.4" fill="#7a3b12"/><circle cx="28" cy="16" r="2.4" fill="#c0392b"/>'),price:95,combo:['ada','dudh'],clue:'আদা চা + দুধ চা',desc:'মসলার ঝাঁজ, শীতের সেরা'},
 {id:'choco',name:'চকলেট চা',icon:teaGlass('#5d3410','#a8703f','<rect x="19" y="13" width="10" height="6" rx="2" fill="#3a1e08"/>'),price:130,combo:['coffee','malai'],clue:'কফি + মালাই চা',desc:'প্রিমিয়াম চকলেট-মালাই'},
];
const STORIES=[
 {id:'exam',type:'student',tag:'📚 পরীক্ষার্থী',want:['ada','coffee','dudh'],bonus:.45,patience:.85,
  line:'পরীক্ষার আগে কড়া চা চাই!'},
 {id:'tired',type:'rickshaw',tag:'🛺 ক্লান্ত রিকশাওয়ালা',want:['rong','dudh'],bonus:.4,patience:1.05,
  line:'সারাদিন রিকশা চালিয়ে ক্লান্ত…'},
 {id:'couple',type:'saree',tag:'💑 ডেটে এসেছে',want:['malai','cake','dudh'],bonus:.5,patience:1.25,
  line:'দুজনের স্পেশাল মুহূর্ত!'},
 {id:'poet',type:'old',tag:'✍️ কবি স্যার',want:['rong','lebu'],bonus:.45,patience:1.15,
  line:'চা খেয়ে কবিতা লিখবেন।'},
];
const REGULARS=[
 {name:'রফিক মামা',type:'panjabi',want:['dudh','rong']},
 {name:'শিউলি আপা',type:'saree',want:['lebu','malai','dudh']},
 {name:'তানভীর',type:'student',want:['coffee','ada','dudh']},
 {name:'জসিম ভাই',type:'rickshaw',want:['rong','singara']},
 {name:'কবি স্যার',type:'old',want:['rong','lebu']},
];
const MISSIONS=[
 {id:'m1',name:'মোট ১০ জনকে সার্ভ করুন',target:10,now:()=>S.stats.served,reward:200},
 {id:'m2',name:'১ বার পারফেক্ট ঢালুন ✨',target:1,now:()=>S.fun.perfect,reward:300},
 {id:'m3',name:'১টি ডেলিভারি প্যাক করুন 📱',target:1,now:()=>S.fun.deliveries,reward:350},
 {id:'m4',name:'🔥 ×৮ কম্বো করুন',target:8,now:()=>S.stats.bestCombo,reward:450},
 {id:'m5',name:'১টি স্পেশাল রেসিপি বানান 🧪',target:1,now:()=>Object.keys(S.fun.recipes).length,reward:500},
 {id:'m6',name:'মোট ৭৫ জনকে সার্ভ করুন',target:75,now:()=>S.stats.served,reward:700},
 {id:'m7',name:'৫ বার পারফেক্ট ঢালুন ✨',target:5,now:()=>S.fun.perfect,reward:900},
 {id:'m8',name:'৫টি ডেলিভারি সম্পূর্ণ করুন 📱',target:5,now:()=>S.fun.deliveries,reward:1100},
 {id:'m9',name:'৩ বার ফিভার মোড চালু করুন 🔥',target:3,now:()=>S.fun.feverCount,reward:1400},
 {id:'m10',name:'মোট ২৫০ জনকে সার্ভ করুন',target:250,now:()=>S.stats.served,reward:2500},
];
const DAY_MODES={
 discount:{name:'🏷️ ছাড়ের দিন',desc:'দাম −১০%, কিন্তু কাস্টমার অনেক বেশি!',price:.9,spawn:.62,patience:1,target:.9},
 premium:{name:'👑 প্রিমিয়াম দিন',desc:'দাম +২০%, কাস্টমার একটু অধৈর্য।',price:1.2,spawn:1.15,patience:.88,target:1.1},
 festival:{name:'🎉 উৎসবের দিন',desc:'গোল্ডেন অর্ডার, গল্পের কাস্টমার আর স্পেশাল বেশি!',price:1.05,spawn:.85,patience:1.05,target:1.05},
};
const WEATHERS={
 sunny:{name:'☀️ রোদেলা',desc:'সব আইটেমের স্বাভাবিক চাহিদা।',spawn:1,patience:1},
 rainy:{name:'🌧️ বৃষ্টির দিন',desc:'চায়ের চাহিদা বেশি, কাস্টমারও বেশি!',spawn:.8,patience:1.05},
 cold:{name:'🥶 ঠান্ডা দিন',desc:'আদা চা আর কফির চাহিদা তুঙ্গে!',spawn:.95,patience:1.05},
 hot:{name:'🥵 গরম দিন',desc:'লেবু চা সবাই চাইবে!',spawn:1,patience:.92},
};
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

/* ---------- 🌍 World expansion (v17) ----------
   Bangladesh first. Opening all 10 BD outlets unlocks India; after that a
   country must be fully opened AND every outlet maxed (Lv.6) to unlock
   the next country. Outlet ids are keyed country:city; BD ids unchanged
   so old saves migrate additively. */
const PLACE_BG={dhaka:'dhaka',mymensingh:'mymensingh',sylhet:'sylhet',rajshahi:'rajshahi',
 rangpur:'rangpur',khulna:'khulna',barishal:'barishal',cumilla:'cumilla',
 chattogram:'chattogram',coxsbazar:'coxsbazar'};
REGIONS.forEach(r=>{r.country='bd';r.bg=PLACE_BG[r.id]||'dhaka';});
function city(country,id,name,x,y,cost,mult,bg,desc){
 return{id:country+':'+id,country,name,x,y,side:x>55?'l':'r',cost,mult,bg,desc};}
const COUNTRIES=[
 {id:'india',name:'ভারত',flag:'🇮🇳',wx:63,wy:42,cities:[
  city('india','kolkata','কলকাতা',72,46,50000,2.8,'kolkata','হাওড়া ব্রিজের পাশে ভাঁড়ের চা — আড্ডা জমজমাট!'),
  city('india','delhi','দিল্লি',42,24,90000,3.4,'delhi','রাজধানীর ব্যস্ত রাস্তায় কুলহড় চা।'),
  city('india','mumbai','মুম্বাই',30,62,140000,4.2,'mumbai','সমুদ্রপাড়ের শহর, কাটিং চায়ের রাজত্ব!'),
  city('india','bengaluru','বেঙ্গালুরু',46,84,180000,4.8,'bengaluru','টেক সিটিতে প্রিমিয়াম চা-কফি আড্ডা।')]},
 {id:'nepal',name:'নেপাল',flag:'🇳🇵',wx:65,wy:36,cities:[
  city('nepal','kathmandu','কাঠমান্ডু',52,42,260000,5.6,'kathmandu','পাহাড়ের কোলে মসলা চা, পর্যটক ভিড়!'),
  city('nepal','pokhara','পোখারা',30,55,340000,6.2,'pokhara','লেকের পাড়ে হিমালয় দেখে চা।')]},
 {id:'srilanka',name:'শ্রীলঙ্কা',flag:'🇱🇰',wx:63,wy:52,cities:[
  city('srilanka','colombo','কলম্বো',38,62,450000,7,'colombo','সমুদ্রপাড়ের রাজধানী, সিলন চায়ের দেশ!'),
  city('srilanka','kandy','ক্যান্ডি',56,42,560000,7.8,'kandy','পাহাড়ি শহরে চা বাগানের ঘ্রাণ।')]},
 {id:'thailand',name:'থাইল্যান্ড',flag:'🇹🇭',wx:72,wy:46,cities:[
  city('thailand','bangkok','ব্যাংকক',48,58,750000,9,'bangkok','থাই টি-র শহর — কমলা রঙের মিষ্টি চা!'),
  city('thailand','chiangmai','চিয়াং মাই',38,26,950000,10,'chiangmai','উত্তরের পাহাড়ি শহরে শান্ত আড্ডা।')]},
 {id:'malaysia',name:'মালয়েশিয়া',flag:'🇲🇾',wx:73,wy:55,cities:[
  city('malaysia','kualalumpur','কুয়ালালামপুর',44,62,1250000,11.5,'kualalumpur','টুইন টাওয়ারের নিচে তেহ তারিক!'),
  city('malaysia','penang','পেনাং',34,34,1550000,12.5,'penang','খাবারের স্বর্গ — চায়ের আড্ডাও সেরা।')]},
 {id:'uae',name:'সংযুক্ত আরব আমিরাত',flag:'🇦🇪',wx:57,wy:38,cities:[
  city('uae','dubai','দুবাই',56,40,2100000,15,'dubai','বুর্জ খলিফার ছায়ায় কারাক চা — লাক্সারি!'),
  city('uae','abudhabi','আবুধাবি',34,52,2800000,17,'abudhabi','রাজধানীর প্রিমিয়াম ক্যাফে পাড়া।')]},
 {id:'uk',name:'যুক্তরাজ্য',flag:'🇬🇧',wx:47,wy:24,cities:[
  city('uk','london','লন্ডন',50,48,4000000,22,'london','টেমসের পাড়ে ইংলিশ টি — আভিজাত্য!')]},
 {id:'usa',name:'আমেরিকা',flag:'🇺🇸',wx:20,wy:32,cities:[
  city('usa','newyork','নিউইয়র্ক',72,40,6000000,30,'newyork','ম্যানহাটনের ভিড়ে চা সাম্রাজ্যের শেষ ধাপ!')]},
];
const BD_COUNTRY={id:'bd',name:'বাংলাদেশ',flag:'🇧🇩',wx:66,wy:41,cities:REGIONS};
const ALL_COUNTRIES=[BD_COUNTRY,...COUNTRIES];
const ALL_PLACES=[...REGIONS,...COUNTRIES.flatMap(c=>c.cities)];
const placeById=id=>ALL_PLACES.find(r=>r.id===id);
const countryById=id=>ALL_COUNTRIES.find(c=>c.id===id)||BD_COUNTRY;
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
 {id:'outlets10',name:'সারা বাংলাদেশ!',icon:'🇧🇩',check:s=>REGIONS.every(r=>s.outlets[r.id]), reward:20000},
 {id:'india',name:'ভারতে পা রাখলেন!',icon:'🇮🇳',check:s=>!!s.outlets['india:kolkata'],reward:50000},
 {id:'world',name:'বিশ্বজয়ী চা-ওয়ালা!',icon:'🌍',check:s=>!!s.outlets['usa:newyork'],reward:500000},
 {id:'day10',   name:'১০ দিন পার', icon:'📅', check:s=>s.day>=10, reward:1000},
 {id:'cafe',    name:'চা হাউস মালিক', icon:'🏪', check:s=>bestOutletTier(s)>=3, reward:3000},
 {id:'luxury',  name:'প্রিমিয়াম ক্যাফে',icon:'👑',check:s=>bestOutletTier(s)>=5, reward:15000},
];

/* ---------- Save ---------- */
const SAVE_KEY='cha-wala-tycoon-save-v1';
const SAVE_BACKUP_KEY='cha-wala-tycoon-save-v1-backup';
function saveScore(o){try{if(!o||typeof o!=='object')return -1;
 return (Math.max(0,+o.day||0)*100000)+(Object.keys(o.outlets||{}).length*10000)
  +Math.max(0,+(o.stats&&o.stats.served)||0)+Math.min(9999,Math.max(0,+o.taka||0)/1000);}catch(e){return -1;}}
function readSaveRaw(key){try{const raw=localStorage.getItem(key);if(!raw)return null;
 const parsed=JSON.parse(raw);return parsed&&typeof parsed==='object'&&!Array.isArray(parsed)?parsed:null;}catch(e){return null;}}
function baseUpgrades(){return{seat:0,kettle:0,stove:0,helper:0,decor:0,cup:0};}
function defaultSave(){return{
 taka:100, stars:0, day:1, prestige:0,
 outlets:{dhaka:{level:1,upgrades:baseUpgrades()}}, currentOutlet:'dhaka', graphics:'high', ownerName:'',
 achievements:{}, goalDay:0, goalsClaimed:{},
 stats:{served:0,totalEarned:0,bestCombo:0,bestDay:0,daysPlayed:0,playSeconds:0},
 fun:{stock:{milk:30,sugar:30,leaf:30},recipes:{},activeRecipe:null,regulars:{},
  mission:0,perfect:0,deliveries:0,feverCount:0,lastSpinDay:0,emergencyDay:0,seen:{},incomeHistory:[]},
};}
function defaultFun(){return defaultSave().fun;}
let S;
(function loadSave(){
 const main=readSaveRaw(SAVE_KEY),backup=readSaveRaw(SAVE_BACKUP_KEY);
 /* Recover from backup if main is missing/corrupt, or if a broken build
    overwrote main with a fresh day-1 save while backup kept real progress. */
 let chosen=main;
 if(backup&&(!main||saveScore(backup)>saveScore(main)+5000))chosen=backup;
 if(!chosen){try{const raw=localStorage.getItem(SAVE_KEY);
   if(raw)localStorage.setItem(SAVE_KEY+'-corrupt',raw);}catch(e){}}
 S=Object.assign(defaultSave(),chosen||{});
})();
const legacyUpgrades=Object.assign(baseUpgrades(),S.upgrades||{});
S.stats=Object.assign(defaultSave().stats,(S.stats&&typeof S.stats==='object')?S.stats:{});
['taka','stars','prestige'].forEach(k=>S[k]=Math.max(0,Math.floor(+S[k])||0));
S.day=Math.max(1,Math.floor(+S.day)||1);
['achievements','goalsClaimed'].forEach(k=>{if(!S[k]||typeof S[k]!=='object'||Array.isArray(S[k]))S[k]={};});
if(!S.fun||typeof S.fun!=='object'||Array.isArray(S.fun))S.fun={};
if(!S.outlets||typeof S.outlets!=='object'||Array.isArray(S.outlets))S.outlets={};
for(const id in S.outlets){const o=(S.outlets[id]&&typeof S.outlets[id]==='object')?S.outlets[id]:{};
 o.level=clamp(Math.round(o.level)||1,1,MAX_OUTLET_LEVEL);
 o.upgrades=Object.assign(baseUpgrades(),o.upgrades||{});
 UPGRADES.forEach(u=>o.upgrades[u.id]=clamp(Math.round(o.upgrades[u.id])||0,0,u.max));
 S.outlets[id]=o;}
/* Unknown outlet ids are KEPT (never pruned): a mixed old/new build must
   not delete progress it does not recognise yet. */
if(!S.outlets.dhaka)S.outlets.dhaka={level:1,upgrades:baseUpgrades()};
if(!S.outlets[S.currentOutlet])S.currentOutlet='dhaka';
S.graphics=S.graphics==='balanced'?'balanced':'high';
S.ownerName=cleanOwnerName(S.ownerName);
S.stats.playSeconds=Math.max(0,Math.min(100000000,Math.floor(S.stats.playSeconds)||0));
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
/* v9 fun mechanics: additive only — old saves gain stock/recipes/etc. */
S.fun=Object.assign(defaultFun(),S.fun||{});
S.fun.stock=Object.assign({milk:30,sugar:30,leaf:30},(S.fun.stock&&typeof S.fun.stock==='object')?S.fun.stock:{});
INGREDIENTS.forEach(i=>S.fun.stock[i.id]=clamp(Math.round(S.fun.stock[i.id])||0,0,999));
['recipes','regulars','seen'].forEach(k=>{if(!S.fun[k]||typeof S.fun[k]!=='object'||Array.isArray(S.fun[k]))S.fun[k]={};});
if(!S.fun.stock||typeof S.fun.stock!=='object')S.fun.stock={milk:30,sugar:30,leaf:30};
['mission','perfect','deliveries','feverCount','lastSpinDay','emergencyDay'].forEach(k=>S.fun[k]=Math.max(0,Math.round(S.fun[k])||0));
if(S.fun.activeRecipe&&!S.fun.recipes[S.fun.activeRecipe])S.fun.activeRecipe=null;
/* v13 dashboard: daily income history (additive, old saves start empty) */
S.fun.incomeHistory=Array.isArray(S.fun.incomeHistory)?S.fun.incomeHistory
 .filter(h=>h&&isFinite(h.day)&&isFinite(h.total)).slice(-14)
 .map(h=>({day:Math.max(1,Math.round(h.day)),earned:Math.max(0,Math.round(h.earned)||0),
  passive:Math.max(0,Math.round(h.passive)||0),total:Math.max(0,Math.round(h.total)||0),
  served:Math.max(0,Math.round(h.served)||0),stars:clamp(Math.round(h.stars)||0,0,3)})):[];
function save(){try{const raw=JSON.stringify(S);
  const existing=readSaveRaw(SAVE_KEY);
  /* A fresh/default state must never overwrite a progressed save. */
  if(existing&&saveScore(existing)>saveScore(S)+5000)return;
  localStorage.setItem(SAVE_KEY,raw);
  const backup=readSaveRaw(SAVE_BACKUP_KEY);
  if(!backup||saveScore(S)>=saveScore(backup))localStorage.setItem(SAVE_BACKUP_KEY,raw);
 }catch(e){}}

/* ---------- Derived ---------- */
function region(){return ALL_PLACES.find(r=>r.id===S.currentOutlet)||REGIONS[0];}
function outletLevel(id){return (S.outlets[id||S.currentOutlet]||{}).level||0;}
function outletUpgrades(id){const o=S.outlets[id||S.currentOutlet];
 if(!o)return baseUpgrades();if(!o.upgrades)o.upgrades=baseUpgrades();return o.upgrades;}
function curUp(){return outletUpgrades(S.currentOutlet);}
function totalUpgradeLevels(){return Object.values(S.outlets).reduce((a,o)=>a+Object.values(o.upgrades||{}).reduce((x,y)=>x+(y||0),0),0);}
/* Visual tier belongs to EACH outlet: level 1..6 -> tier 0..5. */
function outletTier(id){return clamp(outletLevel(id)-1,0,5);}
function tierOf(s){return clamp(((s.outlets[s.currentOutlet]||{}).level||1)-1,0,5);}
function bestOutletTier(s){return Math.max(0,...Object.values(s.outlets).map(o=>clamp((o.level||1)-1,0,5)));}
function tierSign(id){const r=ALL_PLACES.find(x=>x.id===(id||S.currentOutlet))||REGIONS[0];
 const owner=ownerName();
 return r.name+' • '+TIERS[outletTier(r.id)].sign+(owner?' • মালিক: '+owner:'');}
function seats(id){return 3+outletUpgrades(id).seat+(outletLevel(id)>=3?1:0);}
let dayMode='festival',dayWeather='sunny';
function modeDef(){return DAY_MODES[dayMode]||DAY_MODES.festival;}
function weatherDef(){return WEATHERS[dayWeather]||WEATHERS.sunny;}
function priceMult(id){const r=ALL_PLACES.find(x=>x.id===(id||S.currentOutlet))||REGIONS[0],u=outletUpgrades(id);
 const mode=(!id||id===S.currentOutlet)?modeDef().price:1;
 return r.mult*(1+u.kettle*.05+u.cup*.04)*(1+S.prestige*.25)*(1+(outletLevel(id)-1)*.12)*mode;}
function patienceBase(){return 16*(1+curUp().stove*.08)*modeDef().patience*weatherDef().patience;}
function dayTarget(){return Math.round((250+S.day*90)*region().mult*(1+S.prestige*.2)*modeDef().target);}
function stockPrice(ing){/* market price changes daily (deterministic per day) */
 const seed=Math.sin(S.day*127.1+ing.id.length*311.7)*10000,frac=seed-Math.floor(seed);
 return Math.max(2,Math.round(ing.base*(0.7+frac*0.9)));}
function activeRecipe(){return RECIPES.find(r=>r.id===S.fun.activeRecipe)||null;}
function chaOfDay(){const pool=MENU.filter(m=>!m.special&&unlocked(m));
 return pool.length?pool[(S.day*7+3)%pool.length]:MENU[0];}
function itemPrice(item){const base=item.id==='special'&&activeRecipe()?activeRecipe().price:item.price;
 return item.id===chaOfDay().id?base*1.5:base;}
function canAffordStock(itemId){const need=ITEM_STOCK[itemId]||{};
 return Object.entries(need).every(([k,v])=>(S.fun.stock[k]||0)>=v);}
function consumeStock(itemId){const need=ITEM_STOCK[itemId]||{};
 Object.entries(need).forEach(([k,v])=>S.fun.stock[k]=Math.max(0,(S.fun.stock[k]||0)-v));}
function stockLow(){return INGREDIENTS.some(i=>S.fun.stock[i.id]<=5);}
function upgradeCost(u,id){return Math.round(u.base*Math.pow(1.65,outletUpgrades(id)[u.id]));}
function outletUpgradeCost(id){if(outletLevel(id)>=MAX_OUTLET_LEVEL||!placeById(id))return 0;
 return Math.round(600*Math.pow(1.9,outletLevel(id))*(placeById(id).mult));}
function outletPassivePerSec(id){const r=placeById(id);if(!r||!S.outlets[id])return 0;const u=outletUpgrades(id);
 return r.mult*S.outlets[id].level*0.9*(1+u.kettle*.05+u.cup*.04+u.decor*.06+u.helper*.1+u.seat*.03+u.stove*.02);}
function passivePerSec(){let p=0;for(const id in S.outlets){if(id===S.currentOutlet)continue;
 p+=outletPassivePerSec(id);}return p*(1+S.prestige*.25);}


/* ---------- 🌍 Country unlocks ---------- */
function countryOwned(c){return c.cities.filter(r=>S.outlets[r.id]).length;}
function countryOpenedAll(c){return countryOwned(c)>=c.cities.length;}
function countryMaxed(c){return c.cities.every(r=>S.outlets[r.id]&&S.outlets[r.id].level>=MAX_OUTLET_LEVEL);}
function countryUnlocked(c){
 const i=ALL_COUNTRIES.indexOf(c);if(i<=0)return true;
 if(i===1)return countryOpenedAll(BD_COUNTRY); /* all BD opened -> India */
 return countryMaxed(ALL_COUNTRIES[i-1]);      /* then: opened + all Lv.6 */
}
function unlockText(c){
 const i=ALL_COUNTRIES.indexOf(c);if(i<=0||countryUnlocked(c))return'';
 const prev=ALL_COUNTRIES[i-1];
 if(i===1)return '🔒 বাংলাদেশের সব '+BN(BD_COUNTRY.cities.length)+'টি আউটলেট খুললেই '+c.flag+' '+c.name+' খুলবে ('+BN(countryOwned(BD_COUNTRY))+'/'+BN(BD_COUNTRY.cities.length)+')';
 const maxed=prev.cities.filter(r=>S.outlets[r.id]&&S.outlets[r.id].level>=MAX_OUTLET_LEVEL).length;
 return '🔒 '+prev.flag+' '+prev.name+'-এর সব আউটলেট খুলে প্রতিটা Lv.'+BN(MAX_OUTLET_LEVEL)+' (MAX) করলেই খুলবে — খোলা '+BN(countryOwned(prev))+'/'+BN(prev.cities.length)+' • MAX '+BN(maxed)+'/'+BN(prev.cities.length);
}
function totalPlaces(){return ALL_PLACES.length;}

/* ---------- Game state ---------- */
let playing=false, timeLeft=0, dayEarned=0, combo=0, customers=[], nextId=1,
    spawnTimer=0, helperTimer=0, eventTimer=0, activeEvent=null, eventTimeLeft=0,
    policeTimeLeft=0, lastTick=0, servedToday=0, bestComboToday=0;
const DAY_LEN=75;
/* v9 fun state */
let feverMeter=0,feverTime=0,delivery=null,deliveryTimer=16,packing=false,
    pourPending=null,goldenGuarantee=false,craftSel=[];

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
 $('#shopTierLabel').textContent=TIERS[tier].name+' • Lv.'+BN(outletLevel())+(ownerName()?' • মালিক: '+ownerName():'')+(S.prestige?' 👑×'+BN(S.prestige):'');
 $('#outletName').textContent=region().name+' আউটলেট Lv.'+BN(outletLevel());
 $('#targetLabel').textContent='লক্ষ্য ৳'+BN(dayTarget());
 $('#earnLabel').textContent='আয় ৳'+BN(Math.floor(dayEarned));
 $('#timeLabel').textContent='⏰ '+BN(Math.max(0,Math.ceil(timeLeft)));
 $('#comboLabel').textContent=feverTime>0?'🔥🔥 ফিভার ×২! ('+BN(Math.ceil(feverTime))+')'
  :combo>=2?'🔥 কম্বো ×'+BN(combo):'';
 updateFunBar();
 const ow=$('#ownerLine');if(ow)ow.textContent=ownerName()?'👑 মালিক: '+ownerName():'👑 মালিকের নাম বসান — ড্যাশবোর্ড থেকে';
 const cd=$('#chaDayLine');
 if(cd){const m=chaOfDay();cd.innerHTML='🌟 আজকের স্পেশাল: <b>'+m.name+'</b> — দাম +৫০%, চাহিদাও বেশি!';}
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
 if(window.Game3D&&Game3D.active){if(Game3D.setQuality)Game3D.setQuality(S.graphics);Game3D.setTier(tier,tierSign(),region().bg);Game3D.setHelper(curUp().helper>=1);Game3D.setEvent(activeEvent);}
}
function unlocked(item,id){return outletLevel(id)>=(item.unlockLevel||1);}
function renderMenu(){
 const needed=new Set();
 customers.forEach(c=>{if(!c.leaving)c.order.forEach(o=>{if(!o.done)needed.add(o.id);});});
 $('#menu').innerHTML=MENU.filter(m=>!m.special).map(m=>{
  const un=unlocked(m),noStock=un&&!canAffordStock(m.id);
  const packNext=packing&&delivery&&delivery.seq[delivery.idx]===m.id;
  const isChaDay=un&&m.id===chaOfDay().id;
  return `<button class="menuItem ${un?'':'locked'} ${needed.has(m.id)?'needed':''} ${noStock?'noStock':''} ${packNext?'packNext':''} ${isChaDay?'chaDay':''}" data-item="${m.id}">
   ${isChaDay?'<span class="chaDayTag" title="আজকের স্পেশাল +৫০%">🌟</span>':''}
   ${un?(noStock?'<span class="lockTag">📦⚠️</span>':''):'<span class="lockTag">🔒</span>'}
   <span class="ic">${m.icon}</span><span class="nm">${m.name}</span>
   <span class="pr">${un?(noStock?'স্টক নেই!':'৳'+BN(Math.round(itemPrice(m)*priceMult()))):'আউটলেট Lv.'+BN(m.unlockLevel||1)}</span></button>`;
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
  return `<div class="customer ${c.vip?'vip':''} ${c.golden?'golden':''} mood-${mood} ${c.fresh?'fresh':''}" data-id="${c.id}">
   ${c.tag?`<div class="storyTag">${c.tag}</div>`:''}
   <div class="order">${c.golden?'<span class="goldStar">✨</span>':''}${c.order.map(o=>`<span class="${o.done?'done':''}">${o.id==='special'&&activeRecipe()?activeRecipe().icon:MENU.find(m=>m.id===o.id).icon}</span>`).join('')}</div>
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
window.__chaSync3D=function(){renderScene();renderCustomers();}; /* late 3D load resync */

/* ---------- v9 fun UI: fun bar, pour overlay, delivery card ---------- */
(function buildFunUI(){
 const bar=document.createElement('div');bar.id='funBar';
 bar.innerHTML=`<button id="funStockBtn" title="বাজার ও রেসিপি">📦 <span id="funStock"></span></button>
  <div id="feverWrap" title="ফিভার মিটার"><span>🔥</span><div id="feverBar"><i id="feverFill"></i></div></div>
  <button id="funSpecialBtn" hidden></button>
  <button id="funMarketBtn">🧪 রেসিপি</button>`;
 const scene=$('#scene');scene.parentNode.insertBefore(bar,scene);
 const pour=document.createElement('div');pour.id='pourOverlay';pour.hidden=true;
 pour.innerHTML=`<div class="pourCard"><h3>✨ গোল্ডেন অর্ডার!</h3>
  <p>মার্কারটা <b>সোনালি জায়গায়</b> থাকতে ট্যাপ করুন — পারফেক্ট ঢাললে বড় টিপস!</p>
  <div id="pourTrack"><div class="pourGood"></div><div class="pourPerfect"></div><div id="pourMarker"></div></div>
  <button id="pourBtn" class="bigBtn">🫖 ঢালুন!</button></div>`;
 document.body.appendChild(pour);
 const del=document.createElement('div');del.id='deliveryCard';del.hidden=true;
 scene.appendChild(del);
 $('#funStockBtn').onclick=()=>funPanel();
 $('#funMarketBtn').onclick=()=>funPanel();
 $('#funSpecialBtn').onclick=()=>serveItem('special');
 $('#pourBtn').onclick=resolvePour;
 pour.onclick=e=>{if(e.target===pour)resolvePour();};
})();
function updateFunBar(){
 const st=$('#funStock');if(!st)return;
 st.textContent=INGREDIENTS.map(i=>i.icon+BN(S.fun.stock[i.id])).join(' ');
 $('#funStockBtn').classList.toggle('low',stockLow());
 const fill=$('#feverFill');
 fill.style.width=(feverTime>0?100:clamp(feverMeter,0,100))+'%';
 document.body.classList.toggle('fever',feverTime>0);
 const sb=$('#funSpecialBtn'),rec=activeRecipe();
 const sp=MENU.find(m=>m.id==='special');
 if(rec){sp.icon=rec.icon;sp.name=rec.name;sp.price=rec.price;}
 if(rec){sb.hidden=false;
  sb.innerHTML=rec.icon+' '+rec.name+' ৳'+BN(Math.round(rec.price*priceMult()));
  sb.classList.toggle('needed',customers.some(c=>!c.leaving&&c.order.some(o=>o.id==='special'&&!o.done)));
  sb.classList.toggle('noStock',!canAffordStock('special'));
 }else sb.hidden=true;
 /* recipe button shares the stock panel; hide it when the special
    button is showing so the fun bar fits 360px on one row */
 const mb=$('#funMarketBtn');if(mb)mb.hidden=!!rec;
}
function gainFever(amount){
 if(feverTime>0)return;
 feverMeter=clamp(feverMeter+amount,0,100);
 if(feverMeter>=100){feverMeter=0;feverTime=12;S.fun.feverCount++;
  toast('🔥🔥 ফিভার মোড! ১২ সেকেন্ড সব আয় ×২!',3000);
  [660,880,1100,1320].forEach((f,i)=>setTimeout(()=>beep(f,.14,'triangle',.08),i*90));save();}
 updateFunBar();
}
function missionCheck(){
 const m=MISSIONS[S.fun.mission];
 if(m&&m.now()>=m.target&&!S.fun.seen['missionToast'+S.fun.mission]){
  S.fun.seen['missionToast'+S.fun.mission]=1;
  toast('🎯 মিশন পূরণ! লক্ষ্য প্যানেল থেকে পুরস্কার নিন',3200);save();}
}
function renderDelivery(){
 const card=$('#deliveryCard');
 if(!delivery){card.hidden=true;return;}
 card.hidden=false;
 card.classList.toggle('packing',packing);
 card.innerHTML=`<div class="delHead">📱 ডেলিভারি অর্ডার <b>৳${BN(delivery.reward)}</b>
   <span class="delTime">⏰ ${BN(Math.max(0,Math.ceil(delivery.time)))}</span></div>
  <div class="delSeq">${delivery.seq.map((id,i)=>{
   const m=MENU.find(x=>x.id===id);
   return `<span class="${i<delivery.idx?'done':i===delivery.idx?'next':''}">${m.icon}</span>${i<delivery.seq.length-1?'<i>➜</i>':''}`;}).join('')}</div>
  <div class="delBtns">${packing
   ?'<span class="delHint">ক্রম অনুযায়ী মেনুতে ট্যাপ করুন!</span><button id="delCancel">বাতিল</button>'
   :'<button id="delPack" class="buyBtn">📦 প্যাক করুন</button><button id="delCancel">বাদ দিন</button>'}</div>`;
 const pack=$('#delPack'),cancel=$('#delCancel');
 if(pack)pack.onclick=()=>{packing=true;
  if(!S.fun.seen.delivery){S.fun.seen.delivery=1;toast('📱 আইকনগুলোর ক্রম অনুযায়ী ট্যাপ করুন — ভুল হলে আবার শুরু!',3400);save();}
  renderDelivery();renderMenu();};
 if(cancel)cancel.onclick=()=>{delivery=null;packing=false;deliveryTimer=rand(22,34);
  renderDelivery();renderMenu();toast('ডেলিভারি বাদ দেওয়া হলো');};
}
function createDelivery(){
 const avail=MENU.filter(m=>unlocked(m)&&!m.special);
 if(avail.length<2)return;
 const seq=[];while(seq.length<3){const id=pick(avail).id;
  if(seq[seq.length-1]!==id)seq.push(id);}
 const base=seq.reduce((s,id)=>s+MENU.find(m=>m.id===id).price,0)*priceMult();
 delivery={seq,idx:0,time:24,reward:Math.round(base*1.8+80)};
 packing=false;renderDelivery();
 toast('📱 ফোনে ডেলিভারি অর্ডার এসেছে! বোনাসসহ ৳'+BN(delivery.reward),3000);
 beep(990,.12,'triangle',.07);setTimeout(()=>beep(990,.12,'triangle',.07),180);
}
function packItem(itemId){
 if(!delivery)return;
 if(itemId!==delivery.seq[delivery.idx]){
  delivery.idx=0;delivery.time=Math.max(3,delivery.time-2);
  beep(190,.14,'square',.06);toast('❌ ভুল ক্রম! আবার শুরু থেকে প্যাক করুন');
  const card=$('#deliveryCard');card.classList.remove('shake');void card.offsetWidth;card.classList.add('shake');
  renderDelivery();renderMenu();return;}
 if(!canAffordStock(itemId)){stockBlocked(itemId);return;}
 consumeStock(itemId);delivery.idx++;beep(760+delivery.idx*120,.09);
 if(delivery.idx>=delivery.seq.length){
  const total=Math.round(delivery.reward*(feverTime>0?2:1));
  dayEarned+=total;S.taka+=total;S.stats.totalEarned+=total;S.fun.deliveries++;
  gainFever(18);delivery=null;packing=false;deliveryTimer=rand(26,40);
  toast('📦 ডেলিভারি সম্পূর্ণ! +৳'+BN(total),3200);
  [880,1174,1568].forEach((f,i)=>setTimeout(()=>beep(f,.13),i*90));
  missionCheck();save();renderDelivery();renderAll();return;}
 renderDelivery();renderMenu();updateFunBar();
}
function stockBlocked(itemId){
 const need=ITEM_STOCK[itemId]||{};
 const missing=INGREDIENTS.filter(i=>(need[i.id]||0)>(S.fun.stock[i.id]||0));
 toast('📦⚠️ স্টক শেষ: '+missing.map(i=>i.icon+i.name).join(', ')+' — 📦 বাজার থেকে কিনুন!',3400);
 beep(220,.14,'square',.06);
 const b=$('#funStockBtn');b.classList.remove('pulse');void b.offsetWidth;b.classList.add('pulse');
 updateFunBar();
}
/* Golden pour timing mini-game */
function openPour(itemId,customerId){
 pourPending={itemId,customerId,start:performance.now()};
 $('#pourOverlay').hidden=false;
 if(!S.fun.seen.pour){S.fun.seen.pour=1;save();}
}
function pourPos(){
 if(!pourPending)return 0;
 const t=((performance.now()-pourPending.start)%1100)/1100;
 return t<.5?t*200:(1-t)*200; /* 0..100..0 triangle */
}
function resolvePour(){
 if(!pourPending)return;
 const pos=pourPos(),{itemId,customerId}=pourPending;
 pourPending=null;$('#pourOverlay').hidden=true;
 const quality=(pos>=45&&pos<=55)?'perfect':(pos>=32&&pos<=68)?'good':'spill';
 doServe(itemId,false,quality,customerId);
}

/* ---------- Gameplay ---------- */
function pickOrderItem(avail){
 const weights=avail.map(m=>{
  let w=m.id===chaOfDay().id?2.6:1; /* আজকের স্পেশাল: চাহিদা বেশি */
  if(dayWeather==='rainy'&&['rong','dudh','ada','lebu','malai'].includes(m.id))w=2.2;
  if(dayWeather==='cold'&&['ada','coffee'].includes(m.id))w=3;
  if(dayWeather==='hot'&&m.id==='lebu')w=3.2;
  if(activeEvent==='rain'&&['rong','dudh','ada'].includes(m.id))w*=1.8;
  return w;});
 let r=Math.random()*weights.reduce((a,b)=>a+b,0);
 for(let i=0;i<avail.length;i++){r-=weights[i];if(r<=0)return avail[i].id;}
 return avail[avail.length-1].id;
}
function spawnCustomer(vip=false){
 if(customers.length>=seats())return;
 const avail=MENU.filter(m=>unlocked(m)&&!m.special);
 const festival=dayMode==='festival';
 /* story / regular customers */
 let story=null,regular=null;
 if(!vip&&Math.random()<(festival?.22:.16))regular=pick(REGULARS);
 else if(!vip&&Math.random()<(festival?.42:.3))story=pick(STORIES);
 const type=vip?'vip':regular?regular.type:story?story.type:pick(CHAR_TYPES);
 const n=1+(Math.random()<.45?1:0)+(S.day>=6&&Math.random()<.3?1:0);
 const order=[];for(let i=0;i<n;i++)order.push({id:pickOrderItem(avail),done:false});
 const want=(regular||story||{}).want;
 if(want){const pref=want.filter(id=>avail.some(m=>m.id===id));
  if(pref.length)order[0].id=pick(pref);}
 /* special recipe order */
 const rec=activeRecipe();
 if(rec&&!vip&&Math.random()<(festival?.24:.15))order[order.length-1].id='special';
 const golden=!vip&&(goldenGuarantee||Math.random()<(festival?.22:.13));
 if(golden)goldenGuarantee=false;
 const pat=patienceBase()*rand(.85,1.15)*(vip?1.3:1)*(story?story.patience:1);
 const regLevel=regular?clamp(Math.floor((S.fun.regulars[regular.name]||0)/3)+1,1,5):0;
 const tag=regular?'⭐ '+regular.name+' Lv.'+BN(regLevel):story?story.tag:'';
 const c={id:nextId++,type,skin:pick(SKINS),hair:pick(HAIRS),
  cloth:pick(CLOTHS[type]),cloth2:pick(CLOTHS2[type]),variant:Math.floor(rand(0,4)),
  order,patience:pat,maxPatience:pat,vip,fresh:true,leaving:null,moodShown:'neutral',
  golden,goldenDone:false,bonusPct:0,story:story?story.id:null,
  regular:regular?regular.name:null,regLevel,tag};
 customers.push(c);
 if(golden&&!S.fun.seen.pour)toast('✨ গোল্ডেন অর্ডার! আইটেমে ট্যাপ করে পারফেক্ট ঢালুন!',3400);
 else if(regular)toast('⭐ নিয়মিত কাস্টমার '+regular.name+' এসেছেন (Lv.'+BN(regLevel)+')',2400);
 else if(story&&Math.random()<.5)toast(story.tag+': '+story.line,2600);
 renderCustomers();renderMenu();updateFunBar();
}
function serveItem(itemId,byHelper=false){
 if(!playing||pourPending)return;
 if(packing&&delivery&&!byHelper){packItem(itemId);return;}
 const item=MENU.find(m=>m.id===itemId);
 if(itemId==='special'&&!activeRecipe()){toast('🧪 আগে রেসিপি বানান — 🧪 বোতামে যান');funPanel();return;}
 if(!unlocked(item)){toast('🔒 '+item.name+' এই আউটলেটে আনলক হবে Lv.'+BN(item.unlockLevel||1)+'-এ');return;}
 const c=customers.find(c=>!c.leaving&&c.order.some(o=>o.id===itemId&&!o.done));
 if(!c){if(!byHelper){combo=0;beep(180,.08,'square',.04);renderHeader();}return;}
 if(c.golden&&!c.goldenDone&&!byHelper){openPour(itemId,c.id);return;}
 doServe(itemId,byHelper,null,c.id);
}
function doServe(itemId,byHelper=false,quality=null,customerId=null){
 if(!playing)return;
 const item=MENU.find(m=>m.id===itemId);
 const c=customers.find(x=>x.id===customerId&&!x.leaving&&x.order.some(o=>o.id===itemId&&!o.done))
  ||customers.find(x=>!x.leaving&&x.order.some(o=>o.id===itemId&&!o.done));
 if(!c)return;
 if(!canAffordStock(itemId)){if(!byHelper)stockBlocked(itemId);renderMenu();updateFunBar();return;}
 consumeStock(itemId);
 if(c.golden&&!c.goldenDone){
  c.goldenDone=true;
  if(quality==='perfect'){c.bonusPct+=.6;S.fun.perfect++;gainFever(35);
   toast('✨ পারফেক্ট ঢালা! বড় টিপস আসছে!',2600);
   [1046,1318,1568].forEach((f,i)=>setTimeout(()=>beep(f,.13),i*80));missionCheck();}
  else if(quality==='good'){c.bonusPct+=.15;gainFever(10);toast('👍 ভালো ঢালা! +বোনাস');}
  else if(quality==='spill'){const fine=Math.min(S.taka,15);S.taka-=fine;combo=0;
   toast('💦 একটু পড়ে গেল! −৳'+BN(Math.round(fine)));beep(240,.15,'square',.05);}
  save();
 }
 c.order.find(o=>o.id===itemId&&!o.done).done=true;
 const actor=$(byHelper?'#helper':'#chaWala');
 actor.classList.remove('serving');void actor.offsetWidth;actor.classList.add('serving');
 clearTimeout(actor._serveH);actor._serveH=setTimeout(()=>actor.classList.remove('serving'),650);
 beep(660+combo*30,.08);
 if(window.Game3D&&Game3D.active)Game3D.serveFx(c.id,itemId,byHelper);
 if(c.order.every(o=>o.done))completeCustomer(c);
 else{renderCustomers();renderMenu();updateFunBar();}
}
function completeCustomer(c){
 const base=c.order.reduce((sum,o)=>sum+itemPrice(MENU.find(m=>m.id===o.id)),0)*priceMult();
 const patienceRatio=c.patience/c.maxPatience;
 combo++;bestComboToday=Math.max(bestComboToday,combo);
 S.stats.bestCombo=Math.max(S.stats.bestCombo,combo);
 const tip=base*(patienceRatio*.35)*(1+curUp().decor*.1)*(c.vip?2.5:1);
 const comboBonus=combo>=3?base*.05*(combo-2):0;
 /* story / regular / golden bonuses */
 let storyBonus=0;
 const story=STORIES.find(s=>s.id===c.story);
 if(story&&(patienceRatio>.4||combo>=3))storyBonus=base*story.bonus;
 if(c.regular){
  storyBonus+=base*(.12+c.regLevel*.08);
  S.fun.regulars[c.regular]=(S.fun.regulars[c.regular]||0)+1;
  const newLv=clamp(Math.floor(S.fun.regulars[c.regular]/3)+1,1,5);
  if(newLv>c.regLevel)toast('⭐ '+c.regular+' এখন Lv.'+BN(newLv)+' নিয়মিত কাস্টমার! বোনাস বাড়ল',3000);
 }
 const goldenBonus=base*(c.bonusPct||0);
 const feverMult=feverTime>0?2:1;
 const total=Math.round((base+tip+comboBonus+storyBonus+goldenBonus)*feverMult);
 dayEarned+=total;S.taka+=total;S.stats.served++;S.stats.totalEarned+=total;servedToday++;
 gainFever(11+(patienceRatio>.7?6:0)+(story||c.regular?8:0));
 c.leaving='happy';
 if(window.Game3D&&Game3D.active)Game3D.completeFx(c.id);
 setTimeout(()=>{customers=customers.filter(x=>x.id!==c.id);renderCustomers();renderMenu();updateFunBar();},520);
 const scene=$('#scene').getBoundingClientRect();
 floater('+৳'+BN(total)+(feverMult>1?' 🔥×২':goldenBonus>0?' ✨':storyBonus>0?' ⭐':tip>base*.15?' 💸টিপস':''),
  scene.width/2+rand(-70,70),scene.height*.55);
 beep(880+(feverTime>0?220:0),.1);setTimeout(()=>beep(1174+(feverTime>0?220:0),.12),70);
 checkAchievements();missionCheck();save();renderAll();
}
function showDayChoice(){
 dayWeather=pick(['sunny','sunny','rainy','cold','hot']);
 const w=weatherDef();
 showModal(`<div style="font-size:28px">🌤️</div><h2>দিন ${BN(S.day)} — আজকের প্ল্যান?</h2>
  <p class="choiceWeather"><b>${w.name}</b> — ${w.desc}</p>
  <p style="margin:4px 0 10px">📦 স্টক: ${INGREDIENTS.map(i=>i.icon+BN(S.fun.stock[i.id])).join(' ')}
   ${stockLow()?' <b style="color:#c0392b">⚠️ কম! বাজার থেকে কিনুন</b>':''}</p>
  ${Object.entries(DAY_MODES).map(([id,m])=>`<button class="choiceBtn" data-mode="${id}">
    <b>${m.name}</b><small>${m.desc}</small></button>`).join('')}
  <button class="ghostBtn" id="choiceMarket">📦 বাজার ও রেসিপি দেখুন</button>`);
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{hideModal();startDay(b.dataset.mode);});
 $('#choiceMarket').onclick=()=>{hideModal();funPanel();};
}
function startDay(mode){
 if(mode)dayMode=mode;
 playing=true;timeLeft=DAY_LEN;dayEarned=0;combo=0;customers=[];servedToday=0;bestComboToday=0;
 spawnTimer=0;helperTimer=0;eventTimer=rand(14,22);activeEvent=null;policeTimeLeft=0;
 feverMeter=0;feverTime=0;delivery=null;packing=false;deliveryTimer=rand(15,20);
 pourPending=null;$('#pourOverlay').hidden=true;renderDelivery();
 goldenGuarantee=!S.fun.seen.pour;
 INGREDIENTS.forEach(i=>S.fun.stock[i.id]=clamp(S.fun.stock[i.id]+8,0,999));save();
 $('#startOverlay').style.display='none';$('#policeBtn').hidden=true;$('#eventBanner').hidden=true;
 spawnCustomer();spawnCustomer();
 toast(weatherDef().name+' • '+modeDef().name+' — লক্ষ্য ৳'+BN(dayTarget()),3200);
 renderAll();
}
function endDay(){
 playing=false;delivery=null;packing=false;renderDelivery();feverTime=0;
 const finishedDay=S.day;
 S.stats.daysPlayed++;
 S.stats.bestDay=Math.max(S.stats.bestDay,Math.floor(dayEarned));
 const target=dayTarget(),ratio=dayEarned/target;
 const stars=ratio>=1.6?3:ratio>=1?2:ratio>=.6?1:0;
 S.stars+=stars;
 const passive=Math.round(passivePerSec()*DAY_LEN);
 if(passive>0){S.taka+=passive;S.stats.totalEarned+=passive;}
 S.fun.incomeHistory.push({day:finishedDay,earned:Math.floor(dayEarned),passive,
  total:Math.floor(dayEarned)+passive,served:servedToday,stars});
 S.fun.incomeHistory=S.fun.incomeHistory.slice(-14);
 S.day++;save();checkAchievements();renderAll();sendHeartbeat();
 showModal(`<div style="font-size:28px">${stars?'🎉':'🌙'}</div>
  <h2>দিন শেষ!</h2><div class="starsBig">${'⭐'.repeat(stars)}${'☆'.repeat(3-stars)}</div>
  <div class="row"><span>আজকের আয়</span><b>৳${BN(Math.floor(dayEarned))}</b></div>
  <div class="row"><span>লক্ষ্য ছিল</span><b>৳${BN(target)}</b></div>
  <div class="row"><span>সার্ভ করেছেন</span><b>${BN(servedToday)} জন</b></div>
  <div class="row"><span>সেরা কম্বো</span><b>🔥 ×${BN(bestComboToday)}</b></div>
  ${passive?`<div class="row"><span>অন্য আউটলেটের আয়</span><b>+৳${BN(passive)}</b></div>`:''}
  ${S.fun.lastSpinDay!==finishedDay?`<div class="spinWrap"><div id="spinWheel"><span>🎡</span></div>
   <button class="buyBtn alt" id="spinBtn">🎡 লাকি স্পিন (ফ্রি)</button>
   <small id="spinResult">৳৫০ থেকে ৳১,০০০ বা ফ্রি স্টক!</small></div>`:''}
  <button class="bigBtn" id="nextDayBtn">▶️ পরের দিন (দিন ${BN(S.day)})</button>
  <button class="ghostBtn" id="shareDayBtn">📸 শেয়ার কার্ড</button>
  <button class="ghostBtn" id="restBtn">বিশ্রাম নিন</button>`);
 const sdb=$('#shareDayBtn');if(sdb)sdb.onclick=()=>shareScoreCard();
 const spinBtn=$('#spinBtn');
 if(spinBtn)spinBtn.onclick=()=>{
  spinBtn.disabled=true;S.fun.lastSpinDay=finishedDay;save();
  const rewards=[50,100,200,'stock',300,500,100,1000];
  const idx=Math.floor(Math.random()*rewards.length),reward=rewards[idx];
  const wheel=$('#spinWheel');
  wheel.style.transition='transform 2.6s cubic-bezier(.12,.8,.16,1)';
  wheel.style.transform='rotate('+(1440+idx*45+rand(-14,14))+'deg)';
  let ticks=0;const tickH=setInterval(()=>{beep(700+(ticks++%5)*90,.05,'square',.035);
   if(ticks>22)clearInterval(tickH);},110);
  setTimeout(()=>{
   if(reward==='stock'){INGREDIENTS.forEach(i=>S.fun.stock[i.id]=clamp(S.fun.stock[i.id]+15,0,999));
    $('#spinResult').textContent='🎁 ফ্রি স্টক! প্রতিটা +১৫';}
   else{S.taka+=reward;S.stats.totalEarned+=reward;
    $('#spinResult').textContent='🎉 জিতলেন ৳'+BN(reward)+'!';}
   beep(1174,.16);setTimeout(()=>beep(1568,.2),110);
   save();renderHeader();updateFunBar();
  },2750);
 };
 $('#nextDayBtn').onclick=()=>{hideModal();showDayChoice();};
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
 if(pourPending){/* timing mini-game pauses the day — fair and quick */
  const marker=$('#pourMarker');if(marker)marker.style.left=pourPos()+'%';
  if(performance.now()-pourPending.start>3200)resolvePour();
  return;}
 if(!playing)return;
 if(feverTime>0){feverTime-=dt;if(feverTime<=0){feverTime=0;toast('🔥 ফিভার শেষ');updateFunBar();}}
 /* delivery phone orders */
 if(delivery){delivery.time-=dt;
  const timeEl=document.querySelector('#deliveryCard .delTime');
  if(timeEl)timeEl.textContent='⏰ '+BN(Math.max(0,Math.ceil(delivery.time)));
  if(delivery.time<=0){delivery=null;packing=false;deliveryTimer=rand(24,36);
   toast('📱 ডেলিভারির সময় শেষ! অর্ডার বাতিল');beep(220,.15,'square',.05);
   renderDelivery();renderMenu();}}
 else{deliveryTimer-=dt;if(deliveryTimer<=0){createDelivery();deliveryTimer=rand(28,42);}}
 timeLeft-=dt;
 if(timeLeft<=0){timeLeft=0;renderHeader();endDay();return;}
 // spawn
 spawnTimer-=dt;
 const spawnRate=((activeEvent==='rain'||activeEvent==='rush')?1.4:2.6)*modeDef().spawn*weatherDef().spawn;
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
   const c=customers.find(x=>!x.leaving&&!(x.golden&&!x.goldenDone))||customers.find(x=>!x.leaving);
   if(c){const o=c.order.find(o=>!o.done);if(o)serveItem(o.id,true);}}}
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
 const beforeUnlocked=ALL_COUNTRIES.filter(x=>countryUnlocked(x)).map(x=>x.id);
 S.taka-=cost;S.outlets[id].level=lv+1;save();checkAchievements();
 const r=placeById(id),tier=outletTier(id);
 if(id===S.currentOutlet){
  renderAll();
  if(window.Game3D&&Game3D.active&&Game3D.celebrate)Game3D.celebrate();
  const scene=$('#scene').getBoundingClientRect();
  floater('🎉 '+TIERS[tier].name+'!',scene.width/2,scene.height*.32,'#ffd23c');
  beep(880,.14);setTimeout(()=>beep(1174,.16),110);setTimeout(()=>beep(1568,.2),230);
 }
 const newly=ALL_COUNTRIES.find(x=>countryUnlocked(x)&&!beforeUnlocked.includes(x.id));
 toast(newly?'🌍🎉 নতুন দেশ খুলল: '+newly.flag+' '+newly.name+'! ম্যাপে দেশ বেছে আউটলেট খুলুন'
  :'🎉 '+r.name+' আউটলেট এখন '+TIERS[tier].icon+' '+TIERS[tier].name+' (Lv.'+BN(lv+1)+')!',4000);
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

/* ---------- v9 fun panel: market, recipes, regulars ---------- */
function funPanel(){
 const market=INGREDIENTS.map(ing=>{
  const price=stockPrice(ing),pack=20,cost=price*pack,low=S.fun.stock[ing.id]<=5;
  return `<div class="card"><div style="font-size:28px">${ing.icon}</div>
   <div class="grow"><b>${ing.name}: ${BN(S.fun.stock[ing.id])}</b>${low?' <span style="color:#c0392b">⚠️ কম!</span>':''}
   <small>আজকের বাজারদর ৳${BN(price)}/একক (প্রতিদিন বদলায়)</small></div>
   <button class="buyBtn" data-stock="${ing.id}" ${S.taka<cost?'disabled':''}>+${BN(pack)} • ৳${BN(cost)}</button></div>`;
 }).join('');
 const emergency=S.fun.emergencyDay!==S.day&&stockLow();
 const recipeCards=RECIPES.map(r=>{
  const owned=!!S.fun.recipes[r.id],active=S.fun.activeRecipe===r.id;
  return `<div class="card"><div style="font-size:28px">${r.icon}</div>
   <div class="grow"><b>${r.name}</b> ${active?'✅ চালু':''}
   <small>${r.desc} • বিক্রি ৳${BN(r.price)}</small>
   <small>${owned?'রেসিপি: '+r.clue:'ইঙ্গিত: দুটি আইটেম মিলিয়ে বানান — '+r.clue.split(' + ').map(()=> '❓').join(' + ')}</small></div>
   ${owned?`<button class="buyBtn ${active?'alt':''}" data-activate="${r.id}" ${active?'disabled':''}>${active?'চালু আছে':'চালু করুন'}</button>`:''}
  </div>`;
 }).join('');
 const craftItems=MENU.filter(m=>!m.special&&unlocked(m));
 const regularCards=REGULARS.map(r=>{
  const visits=S.fun.regulars[r.name]||0,lv=clamp(Math.floor(visits/3)+1,1,5);
  return `<div class="card"><div style="font-size:28px">⭐</div><div class="grow">
   <b>${r.name}</b> <span class="lvlDots">${'●'.repeat(lv)}${'○'.repeat(5-lv)}</span>
   <small>এসেছেন ${BN(visits)} বার • Lv.${BN(lv)} বোনাস +${BN(Math.round((.12+lv*.08)*100))}%</small></div></div>`;
 }).join('');
 openSheet('📦 বাজার ও রেসিপি',`
  <p style="margin:4px 2px">💰 টাকা: <b>৳${BN(Math.floor(S.taka))}</b> • চা বানাতে দুধ/চিনি/চা পাতা লাগে। স্টক শেষ হলে সেই আইটেম সার্ভ হবে না!</p>
  ${market}
  ${emergency?'<button class="bigBtn" id="emergencyBtn">🆘 বাকিতে স্টক নিন (প্রতিটা +১০, দিনে ১ বার)</button>':''}
  <h3 class="funH">🧪 স্পেশাল রেসিপি বানান</h3>
  <p style="margin:4px 2px">নিচে <b>দুটি আইটেম</b> বেছে “বানান” চাপুন। সঠিক জুটি হলে রেসিপি খুলবে (খরচ ৳১০০)। চালু রেসিপি কাস্টমার অর্ডার করবে — উপরের স্পেশাল বোতামে সার্ভ করুন!</p>
  <div class="craftGrid">${craftItems.map(m=>`<button class="craftItem ${craftSel.includes(m.id)?'sel':''}" data-craft="${m.id}">
    <span>${m.icon}</span>${m.name}</button>`).join('')}</div>
  <button class="bigBtn" id="craftBtn" ${craftSel.length!==2?'disabled style="opacity:.5"':''}>🧪 বানান (${BN(craftSel.length)}/২ বাছাই)</button>
  ${recipeCards}
  <h3 class="funH">⭐ নিয়মিত কাস্টমার</h3>${regularCards}
  <h3 class="funH">🎮 আপনার রেকর্ড</h3>
  <div class="card"><div class="grow"><b>✨ পারফেক্ট ঢালা: ${BN(S.fun.perfect)} বার</b>
  <small>📱 ডেলিভারি: ${BN(S.fun.deliveries)}টি • 🔥 ফিভার মোড: ${BN(S.fun.feverCount)} বার</small></div></div>`);
 document.querySelectorAll('[data-stock]').forEach(b=>b.onclick=()=>{
  const ing=INGREDIENTS.find(i=>i.id===b.dataset.stock),cost=stockPrice(ing)*20;
  if(S.taka<cost)return;S.taka-=cost;S.fun.stock[ing.id]=clamp(S.fun.stock[ing.id]+20,0,999);
  save();toast(ing.icon+' '+ing.name+' +২০ কিনলেন');beep(880,.1);
  renderHeader();renderMenu();updateFunBar();funPanel();});
 const em=$('#emergencyBtn');
 if(em)em.onclick=()=>{S.fun.emergencyDay=S.day;
  INGREDIENTS.forEach(i=>S.fun.stock[i.id]=clamp(S.fun.stock[i.id]+10,0,999));
  save();toast('🆘 বাকিতে স্টক পেলেন!');renderMenu();updateFunBar();funPanel();};
 document.querySelectorAll('[data-craft]').forEach(b=>b.onclick=()=>{
  const id=b.dataset.craft;
  craftSel=craftSel.includes(id)?craftSel.filter(x=>x!==id):[...craftSel.slice(-1),id];
  funPanel();});
 const craftBtn=$('#craftBtn');
 if(craftBtn)craftBtn.onclick=()=>{
  const sorted=[...craftSel].sort().join('+');
  const recipe=RECIPES.find(r=>[...r.combo].sort().join('+')===sorted);
  if(!recipe){toast('🤔 এই জুটিতে কিছু হলো না… অন্য জুটি চেষ্টা করুন!');beep(240,.13,'square',.05);craftSel=[];funPanel();return;}
  if(S.fun.recipes[recipe.id]){S.fun.activeRecipe=recipe.id;craftSel=[];save();
   toast(recipe.icon+' '+recipe.name+' চালু হলো!');renderAll();funPanel();return;}
  if(S.taka<100){toast('💰 রেসিপি বানাতে ৳১০০ লাগবে');return;}
  S.taka-=100;S.fun.recipes[recipe.id]=true;S.fun.activeRecipe=recipe.id;craftSel=[];
  save();missionCheck();
  toast('🧪🎉 নতুন রেসিপি: '+recipe.name+'! কাস্টমার এখন অর্ডার করবে',3600);
  [880,1174,1568].forEach((f,i)=>setTimeout(()=>beep(f,.14),i*100));
  renderAll();funPanel();};
 document.querySelectorAll('[data-activate]').forEach(b=>b.onclick=()=>{
  S.fun.activeRecipe=b.dataset.activate;save();
  toast(activeRecipe().icon+' '+activeRecipe().name+' চালু হলো!');
  renderAll();funPanel();});
}

