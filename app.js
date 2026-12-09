// 桌遊吧 — personal records in users/{uid}/games, public reviews in reviews/{gameId}__{uid},
// nicknames in profiles/{uid}, games added by players in games/{gameId}.
const FB = "https://www.gstatic.com/firebasejs/10.14.1/";
// 網站版本：每次更新時跟 version.json、index.html 裡的 app.js?v= 一起改。
// 手機（尤其加到主畫面的）常會沿用暫存的舊網頁，發現有新版就自動重新載入一次。
const APP_VERSION = "77";
fetch("version.json?t=" + Date.now(), {cache:"no-store"}).then(r => r.ok ? r.json() : null).then(j => {
  if (!j || !j.v || j.v === APP_VERSION) return;
  let tried = ""; try { tried = sessionStorage.getItem("bgb-reloaded") || ""; } catch (e) {}
  if (tried === j.v) return;
  try { sessionStorage.setItem("bgb-reloaded", j.v); } catch (e) {}
  location.reload();
}).catch(() => {});

const CAT = [
["殖民火星","Terraforming Mars",2016,1,5,120,3.3],["蓋亞計畫","Gaia Project",2017,1,4,150,4.4],["強國爭壩","Barrage",2019,1,4,120,4.0],
["工業革命：伯明翰","Brass: Birmingham",2018,2,4,120,3.9],["天文鐘","Orloj",2025,1,4,120,3.6],["方舟動物園","Ark Nova",2021,1,4,150,3.8],
["Nucleum","Nucleum",2023,1,4,150,4.2],["里斯本","Lisboa",2017,1,4,120,4.5],["SETI","SETI: Search for Extraterrestrial Intelligence",2024,1,4,160,3.84],
["奮進號：深海","Endeavor: Deep Sea",2024,1,4,120,2.94],["神秘大地","Terra Mystica",2012,2,5,150,4.0],["農家樂","Agricola",2007,1,4,120,3.6],
["奧丁的盛宴","A Feast for Odin",2016,1,4,120,3.9],["大西部之路","Great Western Trail",2016,2,4,150,3.7],["歷史巨輪","Through the Ages: A New Story of Civilization",2015,2,4,240,4.4],
["電力公司","Power Grid",2004,2,6,120,3.3],["波多黎各","Puerto Rico",2002,3,5,120,3.3],["康考迪亞","Concordia",2013,2,5,100,3.0],
["勃艮第城堡","The Castles of Burgundy",2011,2,4,90,3.0],["鐮刀戰爭","Scythe",2016,1,5,115,3.4],["茂林源記","Root",2018,2,4,90,3.7],
["沙丘：帝國","Dune: Imperium",2020,1,4,120,3.0],["阿納克遺跡","Lost Ruins of Arnak",2020,1,4,120,2.9],["靈蹤島","Spirit Island",2017,1,4,120,4.1],
["幽港迷城","Gloomhaven",2017,1,4,120,3.9],["星蝕：第二黎明","Eclipse: Second Dawn for the Galaxy",2020,2,6,200,3.7],["冷戰熱鬥","Twilight Struggle",2005,2,2,180,3.6],
["漢薩同盟","Hansa Teutonica",2009,2,5,90,3.1],["石器時代","Stone Age",2008,2,4,90,2.5],["展翅翱翔","Wingspan",2019,1,5,70,2.5],
["七大奇蹟","7 Wonders",2010,2,7,30,2.3],["七大奇蹟：對決","7 Wonders Duel",2015,2,2,30,2.2],["皇輿爭霸","Dominion",2008,2,4,30,2.4],
["卡坦島","CATAN",1995,3,4,90,2.3],["卡卡頌","Carcassonne",2000,2,5,45,1.9],["鐵道任務","Ticket to Ride",2004,2,5,60,1.8],
["璀璨寶石","Splendor",2014,2,4,30,1.8],["璀璨寶石：對決","Splendor Duel",2022,2,2,30,2.0],["花磚物語","Azul",2017,2,4,45,1.8],
["瘟疫危機","Pandemic",2008,2,4,45,2.4],["王國製圖師","Cartographers",2019,1,100,45,1.9],["拼布對決","Patchwork",2014,2,2,30,1.6],
["失落的城市","Lost Cities",1999,2,2,30,1.5],["骰子街","Machi Koro",2012,2,4,30,1.5],["國王骨牌","Kingdomino",2016,2,4,15,1.2],
["迴轉壽司","Sushi Go!",2013,2,5,15,1.2],["富饒之城","Citadels",2000,2,7,60,2.0],["政變","Coup",2012,2,6,15,1.4],
["情書","Love Letter",2012,2,4,20,1.2],["花火","Hanabi",2010,2,5,25,1.7],["船員","The Crew: The Quest for Planet Nine",2019,2,5,20,2.0],
["機密代號","Codenames",2015,2,8,15,1.3],["截碼戰","Decrypto",2018,3,8,45,1.8],["阿瓦隆","The Resistance: Avalon",2012,5,10,30,1.7],
["一夜終極狼人","One Night Ultimate Werewolf",2014,3,10,10,1.3],["妙語說書人","Dixit",2008,3,6,30,1.2],["矮人礦坑","Saboteur",2004,3,10,30,1.2],
["印加寶藏","Incan Gold",2005,3,8,30,1.1],["誰是牛頭王","6 nimmt!",1994,2,10,45,1.2],["德國心臟病","Halli Galli",1990,2,6,15,1.0],
["達文西密碼","Coda",2002,2,4,15,1.4],["拉密","Rummikub",1950,2,4,60,1.7],["爆炸貓","Exploding Kittens",2015,2,5,15,1.1],
["犯罪現場","Deception: Murder in Hong Kong",2014,4,12,20,1.6],["妙探尋兇","Cluedo",1949,2,6,45,1.7],["EXIT 密室逃脫系列","EXIT: The Game",2016,1,4,90,2.3],
["UNLOCK! 解鎖系列","Unlock!",2017,1,6,60,2.0],["奧拉帕礦井","Orapa Mine",2024,2,4,20,null],["奧拉帕宇宙","Orapa Space",2025,2,4,20,null],
["奧拉帕221b","Orapa 221b",2026,2,4,60,null]];
const TAGS = ["美術精美","機制創新","主題感強","燒腦","互動激烈","重開率高","兩人好玩","派對歡樂","規則簡單","適合新手","運氣成分高","收納麻煩"];
const PAL = ["#c8402f","#2f5d8c","#3f7d4e","#cf8a1c","#6b4a8f","#1f7a7a","#a3432f","#2f6a5a","#b5662a","#24446b","#8a2f4f","#5b6b2a"];
const VIEWS = {home:"總覽",all:"全部",played:"玩過",wantplay:"想玩",owned:"已購",wish:"想買",places:"地點",friends:"朋友"};
// 上方分類：遊玩（玩過／想玩）和收藏（已購／想買）各合成一個，點進去再分
const TOP = [["home","總覽"],["all","全部"],["play","遊玩",["played","wantplay"]],["coll","收藏",["owned","wish"]],["places","地點"],["friends","朋友"]];
const GROUP = {played:"play", wantplay:"play", owned:"coll", wish:"coll"};
const lastSub = {play:"played", coll:"owned"};
const SORTS = {rate:"評分高到低",upd:"最近更新",name:"名稱",wt:"重度",price:"價格／預算",comm:"大家的評分"};
const EXTRA = {played:{last:"最近遊玩"},owned:{bought:"購買日期"},wish:{prio:"優先度"}};
const DEF = {all:"upd",played:"rate",wantplay:"comm",owned:"bought",wish:"prio"};

const $ = s => document.querySelector(s);
// 使用說明（登入前後都能開）
document.addEventListener("click", e => {
  const h = e.target.closest("[data-help]"); if (h) { const d = $("#help"), a = $("#acct"); if (a && a.open) a.close(); d.showModal(); d.querySelector(".db").scrollTop = 0; d.scrollTop = 0; return; }
  const g = e.target.closest("[data-goto]"); if (g) { const t = document.getElementById(g.dataset.goto); if (t) t.scrollIntoView({behavior:"smooth", block:"start"}); }
});
const MPS = [["紅","#d63a2a"],["藍","#2f6fd0"],["綠","#2f9a4a"],["黃","#f2c21b"],["紫","#7b4bb8"],["橘","#ee7a1f"],["粉","#e85d9a"],["青","#1fa5a0"],["黑","#2b2b2e"],["白","#f4f1ea"]];
const MP0 = "#d63a2a", MPKEY = "bgb-meeple";
const okColor = c => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c) ? c.toLowerCase() : "";
const inkOn = c => { const n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return (r*299 + g*587 + b*114) / 1000 > 160 ? "#1a1a1a" : "#fff"; };
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60);
const hue = id => { let h = 0; for (const c of String(id)) h = (h*31 + c.charCodeAt(0)) >>> 0; return PAL[h % PAL.length]; };
const today = () => { const d = new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const nt = n => "NT$" + Math.round(n || 0).toLocaleString("en-US");
const fmtD = s => s ? String(s).replace(/-/g,"/") : "";
const fmtT = ms => { if (!ms) return ""; const d = new Date(ms); return d.getFullYear()+"/"+(d.getMonth()+1)+"/"+d.getDate(); };
const numv = x => { if (x === null || x === undefined || x === "") return null; const k = Number(x); return isFinite(k) ? k : null; };
const wl = w => w == null ? "" : w < 2 ? "輕度" : w < 3 ? "中度" : w < 3.7 ? "中重" : "重度";
const first = s => [...String(s || "?")][0];
const pc = g => g.played ? (g.pn ? (g.plays || 0) : Math.max(1, g.plays || 0)) : 0;
// 場數：0 代表「n（不可考）」；某款只要有一筆是 n，這款的總場數就顯示 n；加總時顯示「已知場數+」
const fmtCount = (k, u) => u ? (k ? k + "+" : "n") : String(k);
const playsTxt = g => g.pn ? "n" : String(pc(g));
// 總數一律用「款」；場數是個人想記才記，只在那一款有遊玩記錄時顯示
const playedTxt = g => "玩過" + (g.log && g.log.length ? " " + playsTxt(g) + " 場" : "");
const okId = id => typeof id === "string" && /^[A-Za-z0-9_\-~:@+][A-Za-z0-9_\-.~:@+]{0,119}$/.test(id) && !id.includes("__");
const catalog = CAT.map(r => ({id:slug(r[1]),zh:r[0],en:r[1],year:r[2],pmin:r[3],pmax:r[4],time:r[5],wt:r[6]}));
const CATI = Object.fromEntries(catalog.map(c => [c.id, c]));
// BGG 官方排名檔（boardgames_ranks.csv）：[BGG 編號, 平均評分, 排名（0＝未排名）, 評分人數]
let BGG_DATE = "2026/12/7";
const BGG = {"terraforming-mars":[167791, 8.33, 9, 116147],"gaia-project":[220308, 8.35, 13, 32182],"barrage":[251247, 8.13, 38, 22618],"brass-birmingham":[224517, 8.56, 1, 61369],"orloj":[429405, 7.93, 878, 2621],"ark-nova":[342942, 8.54, 2, 64425],"nucleum":[396790, 8.11, 128, 9346],"lisboa":[161533, 8.16, 71, 13276],"seti-search-for-extraterrestrial-intelligence":[418059, 8.41, 14, 23568],"endeavor-deep-sea":[367966, 8.2, 62, 12527],"terra-mystica":[120677, 8.03, 36, 51649],"agricola":[31260, 7.85, 66, 77607],"a-feast-for-odin":[177736, 8.16, 26, 34589],"great-western-trail":[193738, 8.14, 21, 44363],"through-the-ages-a-new-story-of-civilization":[182028, 8.24, 19, 35395],"power-grid":[2651, 7.8, 76, 70466],"puerto-rico":[3076, 7.9, 58, 75078],"concordia":[124361, 8.07, 30, 46878],"the-castles-of-burgundy":[84876, 8.16, 17, 71198],"scythe":[169786, 8.09, 27, 95410],"root":[237182, 8.07, 34, 67294],"dune-imperium":[316554, 8.41, 6, 60752],"lost-ruins-of-arnak":[312484, 8.09, 29, 59909],"spirit-island":[162886, 8.34, 11, 65723],"gloomhaven":[174430, 8.53, 4, 68095],"eclipse-second-dawn-for-the-galaxy":[246900, 8.38, 23, 18180],"twilight-struggle":[12333, 8.22, 16, 52715],"hansa-teutonica":[43015, 7.76, 146, 17753],"stone-age":[34635, 7.51, 191, 56547],"wingspan":[266192, 7.99, 40, 117124],"7-wonders":[68448, 7.66, 118, 114459],"7-wonders-duel":[173346, 8.07, 24, 111709],"dominion":[36218, 7.6, 147, 97947],"catan":[13, 7.09, 623, 145850],"carcassonne":[822, 7.42, 240, 142730],"ticket-to-ride":[9209, 7.38, 264, 100269],"splendor":[148228, 7.42, 245, 92505],"splendor-duel":[364073, 7.88, 110, 21268],"azul":[230802, 7.71, 101, 112550],"pandemic":[30549, 7.51, 176, 137138],"cartographers":[263918, 7.54, 187, 37466],"patchwork":[163412, 7.57, 150, 75638],"lost-cities":[50, 7.26, 351, 51921],"machi-koro":[143884, 6.59, 1419, 36477],"kingdomino":[204583, 7.29, 337, 54204],"sushi-go":[133473, 6.98, 667, 53636],"citadels":[478, 7.05, 594, 57683],"coup":[131357, 6.97, 729, 53488],"love-letter":[129622, 7.23, 377, 72699],"hanabi":[98778, 7.03, 606, 53519],"the-crew-the-quest-for-planet-nine":[284083, 7.74, 98, 49950],"codenames":[178900, 7.52, 162, 106749],"decrypto":[225694, 7.76, 116, 28575],"the-resistance-avalon":[128882, 7.49, 241, 37329],"one-night-ultimate-werewolf":[147949, 7.03, 698, 31627],"dixit":[39856, 7.18, 444, 72758],"saboteur":[9220, 6.54, 1583, 37224],"incan-gold":[15512, 6.85, 909, 24823],"6-nimmt":[432, 6.99, 672, 33444],"halli-galli":[2944, 5.8, 8129, 3828],"coda":[8946, 6.13, 5102, 2366],"rummikub":[811, 6.54, 1741, 22776],"exploding-kittens":[172225, 6.07, 4077, 43225],"deception-murder-in-hong-kong":[156129, 7.41, 303, 25698],"cluedo":[1294, 5.69, 11096, 22958],"orapa-mine":[424152, 7.52, 1443, 2231],"orapa-space":[448740, 7.95, 3097, 658]};
// BGG 每週更新的資料：data/bgg.json 由 GitHub Actions 抓（BGG 規定要從伺服器呼叫並快取，token 不能放進網頁）。
// 讀到就蓋掉內建的人數、時間、重度、年份、評分和排名，最佳人數改用 BGG 玩家投票，沒有自己的封面就用 BGG 的
let BX = {}, BGG_LIVE = false;
const bxCover = id => (BX[id] && BX[id].img) || "";
function applyBGG(d){
  const slugOf = Object.fromEntries(Object.entries(BGG).map(([s, b]) => [String(b[0]), s]));
  for (const [bid, x] of Object.entries(d.games)) {
    const s = slugOf[bid]; if (!s) continue;
    BX[s] = x;
    if (x.r) BGG[s] = [+bid, x.r, x.k || 0, x.u || 0];
    const c = CATI[s]; if (!c) continue;
    if (x.p && x.p[0]) c.pmin = x.p[0]; if (x.p && x.p[1]) c.pmax = x.p[1]; if (x.t) c.time = x.t; if (x.w) c.wt = x.w; if (x.y) c.year = x.y;
  }
  if (d.date) { const [y, m, dd] = d.date.split("-"); BGG_DATE = `${y}/${+m}/${+dd}`; }
  BGG_LIVE = true;
}
// 先用手機裡存的上一份（馬上就有，不用等網路），再在背景看 GitHub 上有沒有新的；有新的才重畫
function loadBGG(){
  let oldTxt = null;
  try { oldTxt = localStorage.getItem("bgg.v1"); const old = oldTxt && JSON.parse(oldTxt); if (old && old.games) applyBGG(old); else oldTxt = null; } catch (_) { oldTxt = null; }
  fetch("data/bgg.json", {cache:"no-cache"}).then(r => r.ok ? r.text() : null).then(txt => {
    if (!txt || txt === oldTxt) return;
    const d = JSON.parse(txt); if (!d || !d.games) return;
    applyBGG(d); if (me) refresh(); else if ($("#demoShelf").innerHTML) renderDemo();
    try { localStorage.setItem("bgg.v1", txt); } catch (_) {}
  }).catch(() => {});
}
const bggOf = id => { const b = BGG[id]; return b ? {bggId:b[0], bggRating:b[1], bggRank:b[2], bggUsers:b[3]} : {}; };

const validCover = x => typeof x === "string" && ((x.length < 200000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x)) || (x.length < 1000 && /^https:\/\/[^\s"'<>]+$/.test(x))) ? x : "";
const s0 = (x, m) => typeof x === "string" ? x.slice(0, m || 200) : "";
const WHERE = {shop:"桌遊店", home:"家裡"};
function log0(a){
  if (!Array.isArray(a)) return [];
  return a.filter(x => x && typeof x === "object").map(x => ({d:/^\d{4}-\d{2}-\d{2}$/.test(x.d) ? x.d : "", w:x.w === "shop" || x.w === "home" ? x.w : "", n:s0(x.n, 40), c:numv(x.c) === 0 ? 0 : Math.min(99, Math.max(1, Math.round(numv(x.c) || 1))), ...(x.f ? {f:1} : {})}))
    .slice(0, 300);
}
const logSum = l => l.reduce((t, x) => t + (x.c === 0 ? 0 : x.c || 1), 0), logUnk = l => l.some(x => x.c === 0);
// 想玩：哪裡玩得到（哪家桌遊店有、哪個朋友有），只存在自己的記錄裡
const AVW = {shop:"桌遊店", home:"朋友有"};
function avail0(a){
  if (!Array.isArray(a)) return [];
  const seen = new Set();
  return a.filter(x => x && typeof x === "object").map(x => ({w:x.w === "home" ? "home" : "shop", n:s0(x.n, 40).trim()}))
    .filter(x => { if (!x.n) return false; const k = placeKey(x); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 30);
}
const availText = x => x.w === "home" ? x.n.replace(/家$/, "") + "有" : x.n;
const placeText = x => x.w === "shop" ? (x.n ? x.n : "桌遊店") : x.w === "home" ? (x.n ? (/家$/.test(x.n) ? x.n : x.n + "家") : "家裡") : x.n;
function rate0(x){ let r = numv(x); if (r !== null){ r = Math.round(r*2)/2; if (r < .5 || r > 5) r = null; } return r; }
function norm(v){
  v = v && typeof v === "object" ? v : {};
  let prio = numv(v.prio); if (![1,2,3].includes(prio)) prio = 2;
  let wt = numv(v.wt); if (wt !== null && (wt < 1 || wt > 5)) wt = null;
  return {zh:s0(v.zh)||"未命名",en:s0(v.en),year:numv(v.year),pmin:numv(v.pmin),pmax:numv(v.pmax),time:numv(v.time),wt,
    tags:Array.isArray(v.tags)?v.tags.filter(t=>typeof t==="string").map(t=>t.slice(0,20)).slice(0,20):[],
    played:!!v.played,plays:numv(v.plays),pn:!!v.played && !!v.pn,first:v.played && /^\d{4}-\d{2}-\d{2}$/.test(v.first) ? v.first : "",last:s0(v.last,10),want:!!v.want,rating:rate0(v.rating),note:s0(v.note,2000),
    own:v.own==="owned"||v.own==="wish"?v.own:"",price:numv(v.price),bought:s0(v.bought,10),shop:s0(v.shop,60),
    budget:numv(v.budget),prio,added:numv(v.added)||0,upd:numv(v.upd)||0,cover:validCover(v.cover),log:log0(v.log),avail:avail0(v.avail)};
}
function normRev(v){
  v = v && typeof v === "object" ? v : {};
  return {gameId:s0(v.gameId,120),uid:s0(v.uid,128),zh:s0(v.zh)||"未命名",en:s0(v.en),rating:rate0(v.rating),note:s0(v.note,2000),
    tags:Array.isArray(v.tags)?v.tags.filter(t=>typeof t==="string").slice(0,20):[],played:!!v.played,want:!!v.want,upd:numv(v.upd)||0,
    shops:Array.isArray(v.shops)?v.shops.filter(x=>x&&typeof x.n==="string"&&x.n.trim()).map(x=>({n:x.n.trim().slice(0,40),c:Math.min(999,Math.max(1,Math.round(numv(x.c)||1)))})).slice(0,30):[],
    own:v.own === true,
    has:Array.isArray(v.has)?v.has.filter(x=>typeof x==="string"&&x.trim()).map(x=>x.trim().slice(0,40)).slice(0,10):[]};
}
// 公開的只有桌遊店：店名和在那裡玩了幾場；日期和誰家不公開
function shopsOf(log){
  const m = new Map();
  for (const x of log || []) if (x.w === "shop" && (x.n || "").trim()) { const k = x.n.trim().toLowerCase(), e = m.get(k) || {n:x.n.trim(), c:0}; e.c += x.c === 0 ? 0 : x.c || 1; m.set(k, e); }
  return [...m.values()].slice(0, 30);
}
function normMeta(v){
  const n = norm(v), list = a => Array.isArray(a) ? a.filter(x => typeof x === "string" && x).map(x => x.slice(0, 12)).slice(0, 8) : [];
  let best = numv(v && v.best), best2 = numv(v && v.best2); if (best === null && best2 !== null) [best, best2] = [best2, null];
  if (best !== null && (best < 1 || best > 100)) best = null; if (best === null || best2 === null || best2 <= best || best2 > 100) best2 = null;
  return {zh:n.zh,en:n.en,year:n.year,pmin:n.pmin,pmax:n.pmax,best,best2,time:n.time,wt:n.wt,cats:list(v && v.cats),mechs:list(v && v.mechs),cover:validCover(v && v.cover),desc:s0(v && v.desc,300).trim(),bggId:(() => { const b = numv(v && v.bggId); return b && b > 0 && b < 1e7 ? Math.round(b) : null; })(),by:s0(v&&v.by,128),eby:s0(v&&v.eby,128),eupd:numv(v&&v.eupd)||0};
}

/* ---------- state ---------- */
let api = null, me = null, mine = {}, reviews = {}, profiles = {}, shared = {}, COMM = {};
let ready = {mine:false, rev:false}, online = false, view = "home", fl = {}, tt = null, subs = [];
const CORE = ["zh","en","year","pmin","pmax","time","wt"];
function core(id){ const s = CATI[id] || shared[id]; const o = {}; if (s) CORE.forEach(k => { if (s[k] != null && s[k] !== "") o[k] = s[k]; }); return o; }
const all = () => Object.keys(mine).map(id => { const o = Object.assign({id}, mine[id], core(id)); if (!o.cover && shared[id] && shared[id].cover) o.cover = shared[id].cover; if (!o.cover) o.cover = bxCover(id); return o; });
const CATS = ["經濟", "工業／製造", "城市建設", "文明", "領土擴張", "農業", "動物", "環境", "交通運輸", "航海", "太空探索", "科幻", "奇幻", "歷史", "探險", "冒險", "戰鬥", "戰爭", "政治", "醫療", "懸疑", "推理", "解謎", "虛張聲勢", "卡牌遊戲", "派對遊戲", "文字遊戲", "數字", "抽象策略", "幽默"];
const MECHS = ["工人放置", "手牌管理", "引擎構築", "牌庫構築", "輪抽", "集合收集", "圖案建構", "板塊放置", "網路建設", "區域控制", "模組化地圖", "拍賣競標", "市場交易", "合約訂單", "行動選擇", "角色選擇", "同時行動", "變動能力", "擲骰", "拼運氣", "吃墩", "合作", "劇本戰役", "陣營對抗", "隱藏身分", "推理", "談判", "投票", "說故事", "互相攻擊", "紙筆", "即時反應", "輪盤"];
// 內建遊戲的最佳人數、類型、機制（手動整理）；有 BGG 資料時最佳人數改用 BGG 玩家投票（見 loadBGG）
const GD = {"terraforming-mars":["3", "經濟 太空探索 科幻", "手牌管理 引擎構築 板塊放置 輪抽"],"gaia-project":["3,4", "太空探索 科幻 經濟", "網路建設 變動能力 模組化地圖 引擎構築"],"barrage":["4", "經濟 工業／製造 環境", "工人放置 網路建設 變動能力 合約訂單"],"brass-birmingham":["3,4", "經濟 工業／製造 交通運輸", "手牌管理 網路建設 市場交易"],"ark-nova":["2", "動物 環境 經濟", "手牌管理 行動選擇 板塊放置 引擎構築"],"nucleum":["3,4", "經濟 工業／製造 科幻", "網路建設 合約訂單 手牌管理 市場交易"],"lisboa":["3", "城市建設 經濟 政治", "區域控制 手牌管理 板塊放置"],"seti-search-for-extraterrestrial-intelligence":["3", "太空探索 科幻", "區域控制 手牌管理 引擎構築"],"endeavor-deep-sea":["3", "探險 航海 環境", "行動選擇 模組化地圖 劇本戰役"],"terra-mystica":["4", "奇幻 領土擴張 文明", "網路建設 變動能力 行動選擇"],"agricola":["3,4", "農業 經濟 動物", "工人放置 手牌管理 輪抽"],"a-feast-for-odin":["2", "探險 航海 歷史", "工人放置 圖案建構 板塊放置"],"great-western-trail":["3", "經濟 動物 交通運輸", "牌庫構築 手牌管理 行動選擇"],"through-the-ages-a-new-story-of-civilization":["3", "文明 歷史 卡牌遊戲", "行動選擇 引擎構築 輪抽"],"power-grid":["4,5", "經濟 工業／製造", "拍賣競標 網路建設 市場交易"],"puerto-rico":["4", "經濟 農業 歷史", "角色選擇 引擎構築 板塊放置"],"concordia":["4", "經濟 歷史 航海", "手牌管理 牌庫構築 網路建設 市場交易"],"the-castles-of-burgundy":["2", "歷史 領土擴張", "擲骰 板塊放置 集合收集"],"scythe":["4", "經濟 領土擴張 戰鬥", "區域控制 變動能力 引擎構築 行動選擇"],"root":["4", "動物 戰爭 奇幻", "區域控制 變動能力 手牌管理"],"dune-imperium":["3", "科幻 政治", "牌庫構築 工人放置 區域控制"],"lost-ruins-of-arnak":["3", "探險 冒險", "牌庫構築 工人放置 手牌管理"],"spirit-island":["2", "奇幻 環境 領土擴張", "合作 變動能力 手牌管理 區域控制"],"gloomhaven":["3", "奇幻 冒險 戰鬥", "合作 手牌管理 劇本戰役 變動能力"],"eclipse-second-dawn-for-the-galaxy":["4", "科幻 太空探索 文明", "區域控制 板塊放置 擲骰"],"twilight-struggle":["2", "政治 戰爭 歷史", "區域控制 手牌管理 擲骰"],"hansa-teutonica":["5", "經濟 歷史 交通運輸", "網路建設 行動選擇 區域控制"],"stone-age":["4", "歷史 文明", "工人放置 擲骰 集合收集"],"wingspan":["3", "動物 卡牌遊戲", "手牌管理 引擎構築 擲骰 集合收集"],"7-wonders":["4,5", "文明 歷史 卡牌遊戲", "輪抽 同時行動 集合收集"],"7-wonders-duel":["2", "文明 歷史 卡牌遊戲", "輪抽 集合收集 引擎構築"],"dominion":["3", "卡牌遊戲 歷史", "牌庫構築 手牌管理 互相攻擊"],"catan":["4", "經濟 領土擴張", "擲骰 談判 網路建設 模組化地圖"],"carcassonne":["2", "歷史 城市建設 領土擴張", "板塊放置 區域控制"],"ticket-to-ride":["4", "交通運輸", "網路建設 集合收集 手牌管理"],"splendor":["3", "經濟 卡牌遊戲 歷史", "引擎構築 集合收集"],"splendor-duel":["2", "經濟 卡牌遊戲", "引擎構築 集合收集"],"azul":["2", "抽象策略", "圖案建構 輪抽 集合收集"],"pandemic":["4", "醫療", "合作 手牌管理 集合收集 變動能力"],"cartographers":["3,4", "奇幻 探險", "紙筆 圖案建構"],"patchwork":["2", "解謎 抽象策略", "圖案建構 板塊放置"],"lost-cities":["2", "探險 卡牌遊戲 數字", "手牌管理 集合收集"],"machi-koro":["4", "城市建設 卡牌遊戲", "擲骰 引擎構築"],"kingdomino":["2,4", "領土擴張 歷史", "板塊放置 輪抽 圖案建構"],"sushi-go":["4", "卡牌遊戲", "輪抽 集合收集 同時行動"],"citadels":["5", "歷史 城市建設 虛張聲勢", "角色選擇 手牌管理 變動能力"],"coup":["5", "虛張聲勢 卡牌遊戲 政治", "隱藏身分 互相攻擊"],"love-letter":["4", "卡牌遊戲 推理", "手牌管理 推理 互相攻擊"],"hanabi":["4", "卡牌遊戲 推理", "合作 推理 手牌管理"],"the-crew-the-quest-for-planet-nine":["4", "卡牌遊戲 太空探索", "吃墩 合作 劇本戰役"],"codenames":["6,8", "派對遊戲 文字遊戲 推理", "陣營對抗 拼運氣"],"decrypto":["4,6", "派對遊戲 文字遊戲 推理", "陣營對抗 推理"],"the-resistance-avalon":["7", "派對遊戲 虛張聲勢 推理", "隱藏身分 陣營對抗 投票"],"one-night-ultimate-werewolf":["6,7,8", "派對遊戲 虛張聲勢 推理", "隱藏身分 陣營對抗 投票"],"dixit":["6", "派對遊戲 卡牌遊戲", "說故事 投票"],"saboteur":["7,8", "奇幻 派對遊戲 探險", "隱藏身分 陣營對抗 手牌管理 互相攻擊"],"incan-gold":["6,7,8", "冒險 探險 派對遊戲", "拼運氣 同時行動"],"6-nimmt":["5,6", "卡牌遊戲 數字", "同時行動 手牌管理"],"halli-galli":["4", "派對遊戲 卡牌遊戲", "即時反應"],"coda":["4", "推理 數字", "推理"],"rummikub":["4", "數字 抽象策略", "集合收集 手牌管理"],"exploding-kittens":["4,5", "卡牌遊戲 動物 幽默", "互相攻擊 拼運氣 手牌管理"],"deception-murder-in-hong-kong":["6,7,8", "推理 懸疑 派對遊戲", "隱藏身分 推理 陣營對抗"],"cluedo":["4,5", "推理 懸疑", "推理 擲骰"],"exit-the-game":["2", "解謎 推理 懸疑", "合作 推理"],"unlock":["2", "解謎 冒險", "合作 推理"],"orapa-mine":["2", "推理 解謎", "推理"],"orapa-space":["2", "推理 太空探索", "推理"],"orapa-221b":["2", "推理 懸疑", "推理"],"orloj":["3", "歷史", "工人放置 輪盤 集合收集"]};
const gdOf = id => { const d = GD[id]; return d ? {bests:BX[id] && BX[id].b && BX[id].b.length ? BX[id].b : d[0] ? d[0].split(",").map(Number) : [], cats:d[1] ? d[1].split(" ") : [], mechs:d[2] ? d[2].split(" ") : [], manual:true} : {}; };
// 最佳人數：內建遊戲是清單（例如 [2,4]），自訂遊戲是 best～best2 的範圍
// 書背和小封面的顏色看類型：取這款的第一個類型（主要類型）歸到 10 個色系，沒有類型的用中性的棕色
const CAT_GROUPS = [
  ["經濟建設", "#b0702a", ["經濟", "工業／製造", "城市建設", "交通運輸"]],
  ["歷史文明", "#8a2f4f", ["文明", "歷史", "政治", "領土擴張"]],
  ["戰爭戰鬥", "#c0392b", ["戰爭", "戰鬥"]],
  ["自然動物", "#3f7d4e", ["農業", "動物", "環境", "醫療"]],
  ["探險航海", "#1f7a7a", ["探險", "冒險", "航海"]],
  ["太空科幻", "#2a4f96", ["太空探索", "科幻"]],
  ["奇幻", "#7048a0", ["奇幻"]],
  ["推理解謎", "#55555f", ["推理", "懸疑", "解謎"]],
  ["派對社交", "#b4467a", ["派對遊戲", "虛張聲勢", "文字遊戲", "幽默"]],
  ["卡牌抽象", "#7a7f2a", ["卡牌遊戲", "數字", "抽象策略"]]];
const CAT_GROUP = Object.fromEntries(CAT_GROUPS.flatMap(([label, c, L], i) => L.map(x => [x, i])));
const NO_GROUP = ["其他", "#6e5a4a"];
const catsFor = id => GD[id] ? gdOf(id).cats : (shared[id] && shared[id].cats) || [];
const groupOf = id => { const c = catsFor(id).find(x => x in CAT_GROUP); return c ? CAT_GROUP[c] : -1; };
const bookColor = id => { const i = groupOf(id); return i < 0 ? NO_GROUP[1] : CAT_GROUPS[i][1]; };
// 每款一兩句中文簡介：這款遊戲在做什麼（自己寫的，不是 BGG 的文字）
const DESC = {"terraforming-mars":"扮演大企業改造火星：打出各種專案卡，提高溫度、含氧量和海洋，讓火星變得能住人，同時搶分數。","gaia-project":"每人帶領一個能力各異的外星種族，在銀河裡殖民星球、發展科技、建立聯盟。可以把它想成《神秘大地》的太空版。","barrage":"在阿爾卑斯山蓋水壩、導管和發電站，攔下山上流下來的水來發電、完成合約。水往低處流，大家會互相截水。","brass-birmingham":"工業革命時的英國伯明翰一帶，蓋工廠、貸款、鋪運河和鐵路，把貨賣出去。分成運河和鐵路兩個時代。","orloj":"扮演工匠，替布拉格天文鐘打造日曆盤。工人放置搭配像時鐘一樣轉動的輪盤來選行動，比誰得到最多和諧分。","ark-nova":"經營一座現代動物園：蓋園區、引進動物、支持保育計畫。五張行動卡會隨著使用升級，排出好的出牌順序是關鍵。","nucleum":"架空歷史的德國薩克森，用鈾蓋發電廠、鋪鐵路，把電送到城市完成合約。用過的行動板塊還能拿來鋪鐵路，形成連鎖。","lisboa":"1755 年大地震後重建里斯本：跟貴族打交道、開店、清廢墟、蓋公共建築，經濟和聲望兩條線要一起顧。","seti-search-for-extraterrestrial-intelligence":"帶領太空機構發射探測器、用望遠鏡掃描星空、分析資料，搜尋外星生命。玩到後面會真的發現外星物種，規則也跟著變。","endeavor-deep-sea":"帶領研究團隊探索海洋，一路往深處開拓、發現新物種、推動保育，搶先達成研究目標。","terra-mystica":"每人扮演一個奇幻種族，把地形改造成自己的家鄉、蓋建築、發展魔力。住得離鄰居越近越有好處，也越容易互卡。","agricola":"17 世紀的農家：每回合派家人去開墾、種田、養動物、擴建房子，還要定期餵飽全家，總是覺得行動不夠用。","a-feast-for-odin":"維京人的生活：打獵、捕魚、出海貿易和劫掠，再把收穫像拼圖一樣填進自己的領地板塊。","great-western-trail":"扮演牧場主人，把牛群從德州一路趕到堪薩斯城的車站賣掉。沿路蓋建築、雇用牛仔和工程師，讓每趟都更賺。","through-the-ages-a-new-story-of-civilization":"帶領一個文明從古代走到現代，平衡科技、生產、軍事和奇觀，用卡牌寫出自己的文明史。","power-grid":"競標發電廠、買燃料、把電網接到更多城市。燃料價格跟著供需起伏，領先的人反而會被拖慢。","puerto-rico":"殖民時期在波多黎各經營種植園。每回合輪流挑一個角色，所有人都會跟著做那個行動，挑角色的時機是關鍵。","concordia":"羅馬帝國的貿易家族，在地中海各城市建貿易站、生產和賣貨。手牌就是行動，最後的分數看你收集了哪些神祇卡。","the-castles-of-burgundy":"中世紀法國的領主：擲骰決定能拿哪些板塊，拼進自己的領地，蓋城堡、礦場、牧場和城鎮。","scythe":"1920 年代的架空歐洲，派英雄和機甲擴張領土、生產資源、完成目標。真正開打的次數不多，但每一步都在互相牽制。","root":"森林裡的動物派系爭奪控制權，每個派系的規則完全不同：有的擴張、有的游擊、有的靠外交，像同時在玩不同的遊戲。","dune-imperium":"《沙丘》宇宙的家族之爭：牌庫構築加上工人放置，爭取各大勢力的支持，再派兵到戰場搶資源。","lost-ruins-of-arnak":"到一座無人島探險：發現遺跡、對抗守護者、研究古文明。一邊構築牌庫，一邊派人到各地挖掘。","spirit-island":"合作遊戲：大家扮演島上的精靈，一起對抗前來殖民的侵略者，用恐懼和各種力量把他們趕出島嶼。","gloomhaven":"合作的地城冒險戰役：用手牌決定每回合的行動和先後順序，一關一關推進劇情，角色會成長，最後還會退休。","eclipse-second-dawn-for-the-galaxy":"銀河 4X 遊戲：探索星區、殖民擴張、研究科技、自己設計戰艦，跟其他種族開戰或結盟。","twilight-struggle":"兩人對戰的美蘇冷戰：用事件卡在世界各地爭奪影響力，還要小心別讓緊張升級成核戰。","hansa-teutonica":"中世紀的漢薩商人，在城市之間的商路上放人、建貿易站、搶連線，還能把人擠走，同時升級自己的能力。","stone-age":"石器時代的部落：派族人去打獵、採集木頭和石頭、蓋小屋，擲骰決定收穫多少，還要養活大家。","wingspan":"收集各種鳥類放進森林、草原和濕地，每種鳥都有能力，組成越來越強的引擎。卡片上都是真實鳥類的資料。","7-wonders":"大家同時從手牌挑一張、把剩下的傳給下一位，三個時代裡發展文明、蓋奇蹟。人多也玩得很快。","7-wonders-duel":"《七大奇蹟》的兩人版：從金字塔形的牌陣輪流拿牌，除了比分數，也能靠科技或軍事直接獲勝。","dominion":"牌庫構築的始祖：從一副小小的起始牌開始，每回合買卡強化自己的牌庫，最後比誰的領地分數多。","catan":"在卡坦島上開拓：擲骰取得資源，跟大家交易，蓋道路、村莊和城市，先拿到 10 分的人獲勝。","carcassonne":"輪流抽一塊地形板塊，拼出中世紀法國的城市、道路和修道院，再派小人去佔地拿分。","ticket-to-ride":"收集同色的車廂卡，在地圖上鋪鐵路，完成手上的路線任務。規則簡單，很適合入門。","splendor":"拿寶石買發展卡，卡片會變成永久折扣，越買越快，還能吸引貴族來訪拿分。","splendor-duel":"《璀璨寶石》的兩人版：從共用的寶石盤拿寶石，卡片多了特殊能力，獲勝的方式也不只一種。","azul":"輪流從工廠拿同色磁磚，拼到自己的牆上得分。拿太多放不下的會摔破扣分。","pandemic":"合作遊戲：大家扮演不同專長的專家，在世界各地控制疫情、研發解藥，要趕在疫情失控前一起獲勝。","cartographers":"紙筆遊戲：大家依翻出的卡片同時在自己的地圖上畫地形，配合每一季的計分目標，還要防怪物入侵。","patchwork":"兩人用鈕扣買布塊，拼到自己的拼布板上。每塊布都要花時間，最後留下的空洞會扣分。","lost-cities":"兩人卡牌遊戲：把同色的牌照數字由小到大排成探險路線。開了一條路就要走得夠遠，不然反而虧分。","machi-koro":"擲骰觸發建築收錢（有時連對手的也會觸發），再買更多建築，先蓋好所有地標的人獲勝。","kingdomino":"挑選像骨牌一樣的地形板塊，拼出 5×5 的王國。同種地形連成一片、上面有皇冠就加分；這輪挑越好，下一輪就越晚挑。","sushi-go":"大家同時挑一張壽司卡，再把手牌傳給下一位，湊出各種組合拿分，布丁要留到最後比多寡。","citadels":"每輪秘密挑一個角色，像刺客、盜賊、國王，用角色能力蓋建築。猜對手這輪選了誰是最大的樂趣。","coup":"每人有兩張隱藏身分，宣稱自己有某個角色就能用它的能力。可以虛張聲勢，也可能被質疑，最後留下的人獲勝。","love-letter":"只有十幾張牌的推理小品：每回合抽一張、打一張，用角色效果淘汰對手，讓自己的情書送到公主手上。","hanabi":"合作卡牌：看得到別人的牌卻看不到自己的，大家用有限的提示，照順序把煙火打出來。","the-crew-the-quest-for-planet-nine":"合作的吃墩遊戲：大家不能自由溝通，卻要讓指定的人吃到指定的牌。50 個任務會越來越難。","codenames":"兩隊對抗：隊長用一個詞加一個數字當提示，隊員從桌上 25 個詞裡找出自己隊的特務，猜到刺客就直接輸。","decrypto":"兩隊各有四個秘密關鍵字，要用提示把密碼傳給隊友，同時對手會從過去的提示試著破解你們的密碼。","the-resistance-avalon":"亞瑟王的正邪對決：大家投票組隊出任務，壞人混在隊伍裡破壞；好人贏了任務，還要保護梅林不被認出來。","one-night-ultimate-werewolf":"只有一晚的狼人殺：夜裡各角色依序行動、偷換身分，天亮後討論幾分鐘就投票，十分鐘一局。","dixit":"說書人用一句話形容手上的圖卡，其他人挑最像的牌混進去一起猜。說得太明白或太難猜，都拿不到分。","saboteur":"大家是挖金礦的矮人，但裡面藏著破壞者。用路徑卡挖向金礦，同時要找出誰在扯後腿。","incan-gold":"大家一起深入神廟，每翻一張卡就決定要繼續冒險還是帶著寶藏回營。同樣的危險出現兩次，還在裡面的人全部失去。","6-nimmt":"大家同時出一張數字牌，依大小接到四列後面，放到第六張的人要吃下整列的牛頭，牛頭最少的人獲勝。","halli-galli":"輪流翻水果牌，桌上某種水果剛好五個時搶著拍鈴。拍對收牌、拍錯罰牌，考的是眼力和反應。","coda":"每人一排蓋著的數字牌，照大小排好。輪流猜對手某張牌的數字，猜錯就要掀開自己的一張，最後沒被猜光的人獲勝。","rummikub":"用數字牌組成同色順子，或同數字不同色的組合打出，也能重組桌上的牌，先出完手牌的人獲勝。","exploding-kittens":"輪流抽牌，抽到爆炸貓又沒有拆彈卡就出局。用各種功能牌偷看、跳過、把危險丟給別人。","deception-murder-in-hong-kong":"兇手就藏在調查員之中。鑑識人員知道真相卻不能說，只能用線索板暗示，大家要找出兇器和關鍵證據。","cluedo":"在豪宅裡移動、提出推測，靠排除法找出兇手是誰、用了什麼兇器、在哪個房間。","exit-the-game":"裝在盒子裡的密室逃脫：大家合作解謎，過程中要折、剪、寫遊戲道具，所以每盒只能玩一次。","unlock":"卡牌版的密室逃脫：組合卡片上的數字找線索，搭配 App 輸入密碼和計時，合作在時間內逃出去。","orapa-mine":"一方把寶石藏在格子板上，另一方從邊緣發出超音波，看訊號從哪裡出來、變成什麼顏色，推理出寶石的位置和顏色。","orapa-space":"《奧拉帕礦井》的進階版：用雷射探測藏起來的星球，雷射會被反射、轉向、變色，要推出每顆星球的位置、方向和顏色。","orapa-221b":"奧拉帕系列的偵探版：發射腦波和光線，觀察反射的路徑和顏色變化，搶先推理出對手藏起來的物品是什麼、什麼顏色、放在哪裡。"};
const bestsOf = t => t.bests && t.bests.length ? t.bests : t.best ? Array.from({length:(t.best2 || t.best) - t.best + 1}, (_, i) => t.best + i) : [];
const fmtBest = b => !b.length ? "" : b.length > 1 && b[b.length-1] - b[0] === b.length - 1 ? b[0] + "–" + b[b.length-1] : b.join("、");
function introFor(id){
  if (CATI[id]) return Object.assign({}, CATI[id], gdOf(id), bggOf(id), {src:"bgg"}, bxCover(id) ? {cover:bxCover(id)} : {});
  if (shared[id]) {
    const t = Object.assign({id}, shared[id], {src:"custom"}), x = BX[id];
    if (x) { Object.assign(t, {bggRating:x.r, bggRank:x.k || 0, bggUsers:x.u}); if (x.b && x.b.length) t.bests = x.b; if (!t.cover && x.img) t.cover = x.img; }
    return t;
  }
  if (mine[id]) { const m = mine[id]; return {id, zh:m.zh, en:m.en, year:m.year, pmin:m.pmin, pmax:m.pmax, time:m.time, wt:m.wt, src:"custom", by:me && me.uid}; }
  const c = COMM[id]; if (c) return {id, zh:c.zh, en:c.en, src:"custom"};
  return null;
}
const nameOf = uid => (profiles[uid] && profiles[uid].name) || "朋友";
const myName = () => (me && profiles[me.uid] && profiles[me.uid].name) || (me && me.email ? me.email.split("@")[0] : "我");
const loading = () => !ready.mine;

let SHOPS = new Map(), ADMINS = [];
const isAdmin = uid => !!uid && ADMINS.includes(uid);
function buildComm(){
  const m = {}; SHOPS = new Map();
  for (const r of Object.values(reviews)){
    if (!r.gameId) continue;
    const g = m[r.gameId] || (m[r.gameId] = {id:r.gameId,zh:r.zh,en:r.en,rs:[],played:0,want:0,list:[]});
    if (r.upd >= (g.u || 0)){ g.zh = r.zh; g.en = r.en; g.u = r.upd; }
    if (r.rating) g.rs.push(r.rating);
    if (r.played) g.played++;
    if (r.want) g.want++;
    if (r.own) (g.owners || (g.owners = new Set())).add(r.uid);
    g.list.push(r);
    for (const x of r.shops || []) {
      const k = "shop|" + x.n.toLowerCase();
      const gs = g.shops || (g.shops = new Map()), e = gs.get(k) || {name:x.n, users:new Set(), plays:0};
      e.users.add(r.uid); e.plays += x.c; gs.set(k, e);
      if (me && r.uid !== me.uid) {
        const sh = SHOPS.get(k) || {k, name:x.n, games:new Map(), users:new Set()};
        sh.users.add(r.uid);
        const ge = sh.games.get(r.gameId) || {id:r.gameId, zh:r.zh, en:r.en, users:new Set(), plays:0};
        ge.users.add(r.uid); ge.plays += x.c; sh.games.set(r.gameId, ge); SHOPS.set(k, sh);
      }
    }
    for (const n of r.has || []) {
      const k = "shop|" + n.toLowerCase();
      const gs = g.shops || (g.shops = new Map()), e = gs.get(k) || {name:n, users:new Set(), plays:0};
      (e.has || (e.has = new Set())).add(r.uid); gs.set(k, e);
      if (me && r.uid !== me.uid) {
        const sh = SHOPS.get(k) || {k, name:n, games:new Map(), users:new Set()};
        const ge = sh.games.get(r.gameId) || {id:r.gameId, zh:r.zh, en:r.en, users:new Set(), plays:0};
        (ge.has || (ge.has = new Set())).add(r.uid); sh.games.set(r.gameId, ge); SHOPS.set(k, sh);
      }
    }
  }
  for (const g of Object.values(m)){ g.n = g.rs.length; g.avg = g.n ? g.rs.reduce((a,b)=>a+b,0)/g.n : null; g.list.sort((a,b)=>b.upd-a.upd); }
  COMM = m;
}
function metaFor(id){
  if (mine[id]) return mine[id];
  if (shared[id]) return shared[id];
  if (CATI[id]) return CATI[id];
  const c = COMM[id]; return c ? {zh:c.zh, en:c.en} : null;
}

/* ---------- backend ---------- */
async function loadFirebase(){
  const cfgMod = await import("./config.js?v=26");
  const cfg = cfgMod.firebaseConfig || {};
  ADMINS = Array.isArray(cfgMod.ADMINS) ? cfgMod.ADMINS.filter(x => typeof x === "string" && x && !/貼|PASTE/i.test(x)) : [];
  if (!cfg.apiKey || /貼|PASTE/i.test(cfg.apiKey)) throw Object.assign(new Error("no-config"), {code:"no-config"});
  const [{initializeApp}, A, F] = await Promise.all([import(FB+"firebase-app.js"), import(FB+"firebase-auth.js"), import(FB+"firebase-firestore.js")]);
  const app = initializeApp(cfg);
  const auth = A.getAuth(app);
  let db;
  try { db = F.initializeFirestore(app, {localCache: F.persistentLocalCache({tabManager: F.persistentMultipleTabManager()})}); }
  catch (e) { db = F.getFirestore(app); }
  const coll = (...p) => F.collection(db, ...p), d = (...p) => F.doc(db, ...p);
  const watch = (ref, cb, err) => F.onSnapshot(ref, {includeMetadataChanges:true}, s => { const o = {}; s.forEach(x => { o[x.id] = x.data(); }); cb(o, s.metadata.fromCache); }, err);
  return {
    onAuth: cb => A.onAuthStateChanged(auth, u => cb(u ? {uid:u.uid, email:u.email || "", name:u.displayName || ""} : null)),
    signInGoogle: async () => {
      const p = new A.GoogleAuthProvider(); p.setCustomParameters({prompt:"select_account"});
      try { await A.signInWithPopup(auth, p); }
      catch (e) { if (e && (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment")) throw Object.assign(new Error("use-browser"), {code:"bgb/use-browser"}); throw e; }
    },
    redirectResult: () => A.getRedirectResult(auth),
    signOut: () => A.signOut(auth),
    watchMine: (uid, cb, err) => watch(coll("users", uid, "games"), cb, err),
    watchReviews: (cb, err) => watch(coll("reviews"), cb, err),
    watchProfiles: (cb, err) => watch(coll("profiles"), cb, err),
    watchGames: (cb, err) => watch(coll("games"), cb, err),
    saveProfile: (uid, o) => F.setDoc(d("profiles", uid), o),
    commit: async ops => {
      for (let i = 0; i < ops.length; i += 400){
        const b = F.writeBatch(db);
        ops.slice(i, i+400).forEach(o => o.t === "set" ? b.set(d(...o.p), o.data) : b.delete(d(...o.p)));
        await b.commit();
      }
    }
  };
}

const ownersOf = id => { const c = COMM[id]; return c && c.owners ? [...c.owners].filter(u => !me || u !== me.uid).map(nameOf) : []; };
const hasOf = o => { const h = (o.avail || []).filter(x => x.w === "shop").map(x => x.n).slice(0, 10); return h.length ? {has:h} : {}; };
// 有任何要給朋友看的東西，才寫公開的評分文件
const isPub = o => !!(o.played || o.want || o.rating || o.note || o.own === "owned" || hasOf(o).has);
function opsFor(id, o, meta){
  const ops = [{t:"set", p:["users", me.uid, "games", id], data:o}];
  const rid = id + "__" + me.uid;
  if (isPub(o))
    ops.push({t:"set", p:["reviews", rid], data:{gameId:id, uid:me.uid, zh:o.zh, en:o.en, rating:o.rating, note:o.note, tags:o.tags, played:o.played, want:o.want, upd:o.upd, shops:shopsOf(o.log), ...hasOf(o), ...(o.own === "owned" ? {own:true} : {})}});
  else if (reviews[rid]) ops.push({t:"del", p:["reviews", rid]});
  if (meta) ops.push({t:"set", p:["games", id], data:{zh:meta.zh, en:meta.en, year:meta.year, pmin:meta.pmin, pmax:meta.pmax, best:meta.best, ...(meta.best2 ? {best2:meta.best2} : {}), time:meta.time, wt:meta.wt, cats:meta.cats, mechs:meta.mechs, cover:meta.cover, ...(meta.desc ? {desc:meta.desc} : {}), ...(meta.bggId ? {bggId:meta.bggId} : {}), by:(shared[id] && shared[id].by) || me.uid, eby:me.uid, eupd:Date.now()}});
  else if (id.startsWith("c-") && !shared[id] && !COMM[id])
    ops.push({t:"set", p:["games", id], data:{zh:o.zh, en:o.en, year:o.year, pmin:o.pmin, pmax:o.pmax, time:o.time, wt:o.wt, by:me.uid, eby:me.uid, eupd:Date.now()}});
  return ops;
}
// 存檔或讀取失敗時，把原因講清楚（最常見的是 Firestore 規則沒有發布最新版）
function dbWhy(e){
  const c = (e && e.code) || "unknown";
  if (c === "permission-denied") return "資料庫規則擋下了這筆資料：請到 Firebase → Firestore Database →「規則」，貼上最新的 firestore.rules 並按「發布」。";
  if (c === "failed-precondition" || c === "not-found") return "找不到 Firestore 資料庫，請確認 Firebase 裡已經建立資料庫。";
  if (c === "unavailable") return "";
  return "存檔失敗（" + c + "）";
}
function commit(ops){
  let why = "";
  const p = api.commit(ops).then(() => "ok", e => { console.error(e); why = dbWhy(e); return "fail"; });
  const slow = new Promise(r => setTimeout(() => r("slow"), 5000));
  return Promise.race([p, slow]).then(r => {
    if (r === "fail") { toast("沒有存到雲端" + (why ? "，原因寫在最上面" : "，請再試一次")); if (why) warn(why); }
    if (r === "slow") toast("已存在手機裡，連上網路後會自動上傳");
    p.then(x => { if (r === "slow" && x === "fail") { toast("沒有存到雲端"); if (why) warn(why); } });
    return r;
  });
}
function put(id, o, meta){
  if (loading()) { toast("資料還在載入，請稍等一下"); return Promise.resolve("wait"); }
  const ops = opsFor(id, o, meta), rid = id + "__" + me.uid;
  mine[id] = o; if (meta) shared[id] = normMeta(Object.assign({}, meta, {by:(shared[id] && shared[id].by) || me.uid, eby:me.uid, eupd:Date.now()}));
  if (isPub(o)) reviews[rid] = normRev({gameId:id, uid:me.uid, ...o, shops:shopsOf(o.log), ...hasOf(o), own:o.own === "owned"}); else delete reviews[rid];
  buildComm(); refresh();
  return commit(ops);
}
function remove(id){
  const ops = [{t:"del", p:["users", me.uid, "games", id]}], rid = id + "__" + me.uid;
  if (reviews[rid]) { ops.push({t:"del", p:["reviews", rid]}); delete reviews[rid]; }
  delete mine[id]; buildComm(); refresh();
  return commit(ops);
}
function toast(msg, act, fn){
  const t = $("#toast"), b = $("#tact"); $("#tmsg").textContent = msg; b.hidden = !act; b.textContent = act || "";
  b.onclick = () => { t.classList.remove("on"); if (fn) fn(); };
  t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), act ? 6500 : 2800);
}
function warn(m){ const w = $("#warn"); w.textContent = m || ""; w.hidden = !m; }
function setMode(){
  const md = !me ? "登入後，記錄會存在你的帳號裡" : loading() ? "載入中…" : online ? "☁ 已同步" : "離線中：先存在手機裡，連上網路後自動上傳";
  $("#mode").textContent = md; $("#mode").hidden = !md;
}

/* ---------- render helpers ---------- */
const players = g => g.pmin && g.pmax ? (g.pmin === g.pmax ? g.pmin+" 人" : g.pmin+"–"+g.pmax+" 人") : g.pmin ? g.pmin+" 人起" : "";
const meta = g => [players(g), g.time ? g.time+" 分鐘" : "", g.wt ? wl(g.wt)+" "+g.wt.toFixed(1) : ""].filter(Boolean).join(" · ");
const sub = g => [g.en && g.en !== g.zh ? g.en : "", g.year || ""].filter(Boolean).join(" · ");
const commLine = id => { const c = COMM[id]; return c && c.n ? `大家 ${c.avg.toFixed(1)} 分 · ${c.n} 人評` : ""; };
function starsHTML(v, key){ return `<span class="stars" role="slider" tabindex="0" aria-label="評分" aria-valuemin="0" aria-valuemax="5" aria-valuenow="${v||0}" data-rate="${esc(key)}" style="--p:${(v||0)/5*100}%">★★★★★</span>`; }
function sorter(k){
  const nm = (a,b) => a.zh.localeCompare(b.zh, "zh-Hant");
  const ca = g => (COMM[g.id] && COMM[g.id].avg) || 0;
  return {rate:(a,b)=>(b.rating||0)-(a.rating||0)||pc(b)-pc(a)||nm(a,b), upd:(a,b)=>(b.upd||0)-(a.upd||0), name:nm, wt:(a,b)=>(b.wt||0)-(a.wt||0)||nm(a,b),
    price:(a,b)=>((b.price??b.budget)||0)-((a.price??a.budget)||0), last:(a,b)=>(b.last||"").localeCompare(a.last||"")||nm(a,b),
    bought:(a,b)=>(b.bought||"").localeCompare(a.bought||"")||(b.upd||0)-(a.upd||0), prio:(a,b)=>a.prio-b.prio||(b.budget||0)-(a.budget||0),
    comm:(a,b)=>ca(b)-ca(a)||nm(a,b)}[k] || nm;
}
function stat(g){
  const a = [];
  const lp = g.log && g.log.length ? g.log[0] : null, wh = lp ? placeText(lp) : "";
  const ww = g.want ? [...(g.avail || []).map(availText), ...ownersOf(g.id).map(n => n + "有")].filter((x, i, arr) => arr.indexOf(x) === i) : [];
  if (g.played) a.push(`<b>${playedTxt(g)}</b>${g.last ? " · 最近 "+esc(fmtD(g.last)) : ""}${wh ? " 在" + esc(wh) : ""}${g.want ? " · 想再玩" + (ww.length ? "（" + esc(ww.join("、")) + "）" : "") : ""}`);
  else if (g.want) a.push("<b>想玩</b>" + (ww.length ? " · " + esc(ww.join("、")) : ""));
  else if (g.avail && g.avail.length) a.push("<b>玩得到</b> · " + esc(g.avail.map(availText).join("、")));
  if (g.own === "owned") a.push(`<b>已購</b>${g.price != null ? " "+nt(g.price) : ""}${g.shop ? " · "+esc(g.shop) : ""}${g.bought ? " · "+esc(fmtD(g.bought)) : ""}${g.played ? "" : " · 還沒玩過"}`);
  if (g.own === "wish") a.push(`<b>想買</b>${g.budget != null ? " · 預算 "+nt(g.budget) : ""} · 優先${["","高","中","低"][g.prio]}`);
  return a.join("<br>");
}
function coverHTML(g, extra){
  return `<span class="cover${g.cover ? " pic" : ""} ${extra}" style="--c:${bookColor(g.id)}"><span>${esc(first(g.zh))}</span>${g.cover ? `<img src="${esc(g.cover)}" alt="" loading="lazy" onerror="this.parentElement.classList.remove('pic');this.remove()">` : ""}</span>`;
}
function card(g){
  const sc = g.rating ? `<span class="sc"><b>${g.rating.toFixed(1)}</b></span>` : g.played ? `<span class="sc none">待評分</span>` : "<span></span>";
  const cl = commLine(g.id);
  return `<button class="card" type="button" data-open="${esc(g.id)}">${coverHTML(g, "")}<span class="cb"><span class="ttl">${esc(g.zh)}</span>${sub(g)?`<span class="sub">${esc(sub(g))}</span>`:""}${meta(g)?`<span class="meta">${esc(meta(g))}</span>`:""}${cl?`<span class="cm">${esc(cl)}</span>`:""}${g.tags.length?`<span class="tg">${g.tags.map(t=>`<i>${esc(t)}</i>`).join("")}</span>`:""}<span class="stl">${stat(g)}</span>${g.note?`<span class="nt">${esc(g.note)}</span>`:""}</span>${sc}</button>`;
}
function colorOf(uid){ return (profiles[uid] && profiles[uid].color) || hue(uid); }
function avStyle(uid){ const c = colorOf(uid); return `background:${c};color:${inkOn(c)}`; }
function feedItem(r, link){
  const nm = nameOf(r.uid), act = r.rating ? "評了" : r.played ? "玩過" : "想玩";
  const tag = link ? "button" : "div", who = nm + (r.uid === (me && me.uid) ? "（我）" : "");
  // 第一行：遊戲名（遊戲頁裡是人名），分數固定在右邊；第二行誰・日期；再來心得和標籤
  const meta = [link ? who + (r.rating ? "" : " " + act) : (r.rating ? "" : act), fmtT(r.upd)].filter(Boolean).join(" · ");
  return `<li><${tag} ${link ? `type="button" data-game="${esc(r.gameId)}"` : ""} class="fd"><i class="av" style="${avStyle(r.uid)}">${esc(first(nm))}</i><span class="l1"><b>${esc(link ? r.zh : who)}</b></span>${r.rating ? `<span class="mini">★ ${r.rating.toFixed(1)}</span>` : ""}<small class="mt">${esc(meta)}</small>${r.note ? `<span class="tx">${esc(r.note)}</span>` : ""}${r.tags.length ? `<span class="tg">${r.tags.map(t => `<i>${esc(t)}</i>`).join("")}</span>` : ""}</${tag}></li>`;
}

/* ---------- views ---------- */
function renderTabs(){
  const L = all(), c = {all:L.length, played:L.filter(g=>g.played).length, wantplay:L.filter(g=>g.want).length, owned:L.filter(g=>g.own==="owned").length, wish:L.filter(g=>g.own==="wish").length, places:placesData().length};
  $("#tabs").innerHTML = TOP.map(([k, label, subs]) => { const on = k === view || (subs && subs.includes(view));
    return `<a href="#${subs ? lastSub[k] : k}"${on ? ' aria-current="page"' : ""}>${label}${k === "all" && !loading() ? `<b>${c.all}</b>` : ""}</a>`; }).join("");
  const st = $("#subt");
  if (st && GROUP[view]) { const subs = TOP.find(x => x[0] === GROUP[view])[2];
    st.innerHTML = subs.map(k => `<a href="#${k}"${k === view ? ' aria-current="page"' : ""}>${VIEWS[k]}${loading() ? "" : `<b>${c[k]}</b>`}</a>`).join(""); }
}
// 總覽最上面：玩過的遊戲（照最近一次的日期排，標題是玩過幾款）和想玩
const lastPlay = g => (g.log && g.log.find(x => x.d)) || (g.last ? {d:g.last} : null);
// 書背：名字直排在書背上；越重的遊戲書背越厚，高度依遊戲微調，看起來像一排真的書。
// 有封面就在書背上方放一小塊縮圖，評分像圖書館的標籤貼在書背下面
const hnum = id => { let h = 0; for (const c of String(id)) h = (h*31 + c.charCodeAt(0)) >>> 0; return h; };
function boxHTML(g, cls, arranging, demo){
  const w = g.wt ? Math.round(30 + (Math.min(5, Math.max(1, g.wt)) - 1) * 4) : 36, h = 160 + hnum(g.id) % 5 * 6;
  return `<button type="button" class="bk ${cls}" style="--c:${bookColor(g.id)};--w:${w}px;--h:${h}px" ${demo ? 'tabindex="-1"' : arranging ? `data-sid="${esc(g.id)}"` : `data-open="${esc(g.id)}"`} aria-label="${esc(g.zh)}${g.rating ? "，" + g.rating + " 分" : ""}">${g.cover ? `<img class="cv" src="${esc(g.cover)}" alt="" loading="lazy" draggable="false" onerror="this.remove()">` : ""}<span class="t${[...g.zh].length > 8 ? " sm" : ""}">${esc(g.zh)}</span>${g.rating ? `<i class="r">${g.rating}</i>` : ""}</button>`;
}
// 書櫃自己排：順序存在 users/{uid}/games/__shelf，只有自己看得到（id 有「__」，不會被當成一款遊戲）。
// 沒排過就照預設（玩過照最近玩、想玩照大家評分）；排過之後新加的書放最左邊
let SHELF = {played:[], want:[]}, arr = null, drag = null;
const ids0 = a => Array.isArray(a) ? a.filter(x => typeof x === "string" && okId(x)).slice(0, 1000) : [];
const SHELF_SORTS = {played:[["recent", "最近玩"], ["rate", "評分"], ["name", "名稱"], ["wt", "重度"], ["cat", "類型"]],
  want:[["comm", "大家評分"], ["name", "名稱"], ["wt", "重度"], ["cat", "類型"]]};
function shelfSort(list, how){
  const nm = (a, b) => a.zh.localeCompare(b.zh, "zh-Hant"), ca = g => (COMM[g.id] && COMM[g.id].avg) || 0;
  const f = {recent:(a, b) => ((lastPlay(b) || {}).d || "").localeCompare((lastPlay(a) || {}).d || "") || (b.upd || 0) - (a.upd || 0),
    rate:(a, b) => (b.rating || 0) - (a.rating || 0) || nm(a, b), name:nm, wt:(a, b) => (b.wt || 0) - (a.wt || 0) || nm(a, b),
    cat:(a, b) => (groupOf(a.id) + 99) % 99 - (groupOf(b.id) + 99) % 99 || nm(a, b), comm:(a, b) => ca(b) - ca(a) || nm(a, b)}[how] || nm;
  return [...list].sort(f);
}
const applyOrder = (list, ids) => { if (!ids || !ids.length) return list; const pos = new Map(ids.map((id, i) => [id, i]));
  return [...list.filter(g => !pos.has(g.id)), ...list.filter(g => pos.has(g.id)).sort((a, b) => pos.get(a.id) - pos.get(b.id))]; };
function shelfLists(){
  const L = all();
  return {played:shelfSort(L.filter(g => g.played), "recent"), want:shelfSort(L.filter(g => g.want), "comm")};
}
function shelfBlock(k, title, list, link){
  const on = !!(arr && arr.k === k), L = applyOrder(list, on ? arr.ids : SHELF[k]);
  const head = `<div class="shead"><h2>${title}</h2><span class="sha">${on || !list.length ? "" : `<button type="button" class="lnk2" data-arr="${k}">整理</button>`}<a href="#${link}">看全部 →</a></span></div>`;
  const bar = on ? `<div class="arrbar"><p>按住書背左右拖曳，或一鍵排好：</p><div class="sorts">${SHELF_SORTS[k].map(([s, t]) => `<button type="button" data-sort="${s}">${t}</button>`).join("")}</div><div class="arract"><button type="button" class="ab" data-arrx>取消</button><button type="button" class="ab ok" data-arrok>完成</button></div></div>` : "";
  return head + bar + (list.length ? `<div class="rshelf${on ? " arr" : ""}" data-k="${k}">${(on ? L : L.slice(0, 60)).map(g => boxHTML(g, k === "played" ? "own" : "wp", on)).join("")}</div>${legendHTML(list)}` : "");
}
// 書櫃下面的圖例：這排有哪些類型（顏色）、各幾款
function legendHTML(list){
  const cnt = new Map(); for (const g of list) { const i = groupOf(g.id); cnt.set(i, (cnt.get(i) || 0) + 1); }
  return `<div class="lgd">${[...cnt].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([i, n]) => { const [label, c] = i < 0 ? NO_GROUP : CAT_GROUPS[i]; return `<span><i style="--c:${c}"></i>${label} ${n}</span>`; }).join("")}</div>`;
}
// 沒登入時的示意書櫃：跟登入後的書櫃長得一樣，挑幾款不同類型的遊戲
function renderDemo(){
  const pick = (ids, rates) => ids.map((id, i) => CATI[id] && Object.assign({}, CATI[id], {cover:bxCover(id), rating:rates ? rates[i] || null : null})).filter(Boolean);
  const played = pick(["ark-nova", "terraforming-mars", "wingspan", "spirit-island", "the-resistance-avalon", "codenames", "azul", "root", "catan", "pandemic", "dixit", "twilight-struggle"], [4.5, 5, 4, 4.5, 4, 3.5, 4, 5, 3, 4, 3.5, 4.5]);
  const want = pick(["dune-imperium", "brass-birmingham", "seti-search-for-extraterrestrial-intelligence", "gloomhaven", "orloj"]);
  const blk = (title, L, cls) => `<div class="shead"><h2>${title}</h2></div><div class="rshelf">${L.map(g => boxHTML(g, cls, false, true)).join("")}</div>${legendHTML(L)}`;
  $("#demoShelf").innerHTML = blk(`總共玩過 ${played.length} 款`, played, "own") + blk(`想玩<span class="cnt0">${want.length}</span>`, want, "wp");
}
function renderShelf(){
  if (drag) return;
  const el = $("#shelf");
  if (loading()) { el.innerHTML = '<div class="shead"><h2>總共玩過</h2></div><p class="empty-sh">載入中…</p>'; return; }
  const {played, want} = shelfLists();
  el.innerHTML = shelfBlock("played", `總共玩過 ${played.length} 款`, played, "played")
    + (played.length ? "" : '<p class="empty-sh">還沒有玩過的記錄。按「＋」新增遊戲，評分或記一次遊玩就會出現在這裡。</p>')
    + (want.length ? shelfBlock("want", `想玩<span class="cnt0">${want.length}</span>`, want, "wantplay") : "");
}
$("#shelf").addEventListener("click", e => {
  const a = e.target.closest("[data-arr]"); if (a) { const k = a.dataset.arr; arr = {k, ids:applyOrder(shelfLists()[k], SHELF[k]).map(g => g.id)}; renderShelf(); return; }
  if (!arr) return;
  const s = e.target.closest("[data-sort]"); if (s) { arr.ids = shelfSort(shelfLists()[arr.k], s.dataset.sort).map(g => g.id); renderShelf(); return; }
  if (e.target.closest("[data-arrx]")) { arr = null; renderShelf(); return; }
  if (e.target.closest("[data-arrok]")) {
    SHELF = Object.assign({}, SHELF, {[arr.k]:arr.ids}); arr = null; renderShelf();
    api.commit([{t:"set", p:["users", me.uid, "games", "__shelf"], data:{played:SHELF.played, want:SHELF.want, upd:Date.now()}}])
      .then(() => toast("書櫃排好了")).catch(err => toast(dbWhy(err)));
  }
});
// 拖曳：書背跟著手指走，越過隔壁那本的中線就換位置；拖到兩端會自動捲動
function dragStep(){
  const {sp, row} = drag, gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  const place = () => { sp.style.transform = `translate(${drag.x - drag.x0 + (row.scrollLeft - drag.s0) - drag.off}px,-10px)`; };
  place();
  for (let n = 0; n < 80; n++) {
    const r = sp.getBoundingClientRect(), c = r.left + r.width / 2, nx = sp.nextElementSibling, pv = sp.previousElementSibling;
    if (nx) { const q = nx.getBoundingClientRect(); if (c > q.left + q.width / 2) { row.insertBefore(nx, sp); drag.off += q.width + gap; place(); continue; } }
    if (pv) { const q = pv.getBoundingClientRect(); if (c < q.left + q.width / 2) { row.insertBefore(sp, pv); drag.off -= q.width + gap; place(); continue; } }
    break;
  }
}
function autoScroll(){
  if (!drag) return;
  const {row} = drag, r = row.getBoundingClientRect(), edge = 40;
  const v = drag.x < r.left + edge ? -Math.ceil((r.left + edge - drag.x) / 4) : drag.x > r.right - edge ? Math.ceil((drag.x - r.right + edge) / 4) : 0;
  if (v) { const before = row.scrollLeft; row.scrollLeft += v; if (row.scrollLeft !== before) dragStep(); }
  requestAnimationFrame(autoScroll);
}
$("#shelf").addEventListener("pointerdown", e => {
  const sp = e.target.closest(".rshelf.arr .bk"); if (!sp || e.button > 0) return;
  e.preventDefault(); const row = sp.parentElement;
  drag = {sp, row, x0:e.clientX, x:e.clientX, s0:row.scrollLeft, off:0, id:e.pointerId};
  try { sp.setPointerCapture(e.pointerId); } catch (_) {}
  sp.classList.add("drag"); dragStep(); requestAnimationFrame(autoScroll);
});
$("#shelf").addEventListener("pointermove", e => { if (drag && e.pointerId === drag.id) { drag.x = e.clientX; dragStep(); } });
const endDrag = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const {sp, row} = drag; sp.style.transform = ""; sp.classList.remove("drag");
  if (arr) arr.ids = [...row.children].map(x => x.dataset.sid);
  drag = null;
};
$("#shelf").addEventListener("pointerup", endDrag); $("#shelf").addEventListener("pointercancel", endDrag);
function renderHome(){
  const v = $("#view");
  if (loading()) { v.innerHTML = '<section class="band"><div class="in"><p class="ls">載入你的記錄中…</p></div></section>'; return; }
  const L = all(), played = L.filter(g=>g.played), rated = L.filter(g=>g.rating), owned = L.filter(g=>g.own==="owned"), wish = L.filter(g=>g.own==="wish");
  const avg = rated.length ? (rated.reduce((s,g)=>s+g.rating,0)/rated.length).toFixed(1) : "–";
  const spent = owned.reduce((s,g)=>s+(g.price||0),0), budget = wish.reduce((s,g)=>s+(g.budget||0),0), unplayed = owned.filter(g=>!g.played).length;
  const toRate = played.filter(g=>!g.rating).sort(sorter("upd"));
  const top = [...rated].sort(sorter("rate")).slice(0,10);
  const bins = [.5,1,1.5,2,2.5,3,3.5,4,4.5,5].map(x => ({x, n:rated.filter(g=>g.rating===x).length})), mx = Math.max(1, ...bins.map(b=>b.n));
  const ym = today().slice(0, 7), mg = new Set();
  for (const g of L) for (const x of g.log || []) if ((x.d || "").startsWith(ym)) mg.add(g.id);
  const monthGames = mg.size, PL = placesData().filter(p => p.name !== "沒填地點"), placeN = PL.length, topPlace = PL.length ? PL[0].name : "";
  const wantL = L.filter(g => g.want).sort((a, b) => ((COMM[b.id] && COMM[b.id].avg) || 0) - ((COMM[a.id] && COMM[a.id].avg) || 0)).slice(0, 6);
  v.innerHTML = `<section class="band"><div class="in">
 <div class="stats">
  <div class="st"><span class="k">已購</span><b>${owned.length}</b><span class="u">款</span></div>
  <div class="st"><span class="k">平均給分</span><b>${avg}</b><span class="u">${rated.length} 款</span></div>
  <div class="st"><span class="k">這個月玩了</span><b>${monthGames}</b><span class="u">款</span></div>
  <div class="st"><span class="k">去過</span><b>${placeN}</b><span class="u">個地點</span></div>
 </div>
 <div class="home"><div>
  <section class="panel"><h2>待評分${toRate.length ? `<small>${toRate.length}</small>` : ""}</h2><p class="hint">點星星直接評分</p>
   <ul class="rows">${toRate.length ? toRate.map(g => `<li><button type="button" class="nm" data-open="${esc(g.id)}"><b>${esc(g.zh)}</b></button>${starsHTML(0, g.id)}</li>`).join("") : `<li class="none">${played.length ? "玩過的都評完了。" : "還沒有玩過的記錄，評分或記一次遊玩就會出現在這裡。"}</li>`}</ul></section>
  <section class="panel"><h2>評分分布</h2>
   <div class="hist" role="img" aria-label="評分分布">${bins.map(b => `<div><em>${b.n || ""}</em><i style="height:${Math.round(b.n/mx*88)}px"></i><small>${Number.isInteger(b.x) ? b.x+"★" : ""}</small></div>`).join("")}</div></section>
 </div><div>
  <section class="panel"><h2>我的排行榜</h2>
   <ol class="rank">${top.length ? top.map((g,i) => `<li><button type="button" class="rk" data-open="${esc(g.id)}"><span class="n">${i+1}</span><span class="nm"><b>${esc(g.zh)}</b></span><span class="s">${g.rating.toFixed(1)}</span><span class="bar"><i style="width:${g.rating/5*100}%"></i></span></button></li>`).join("") : '<li class="none">評過分的遊戲會在這裡排名。</li>'}</ol></section>

 </div></div></div></section>`;
}
/* ---------- 地點 ---------- */
const ICON = {
  shop:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v10h16V10M3 4h18l1 5a3 3 0 0 1-5.5 1.6A3 3 0 0 1 12 12a3 3 0 0 1-4.5-1.4A3 3 0 0 1 2 9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20v-5h4v5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 4l9 7M5 10v10h14V10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20v-6h4v6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'};
const placeKey = x => { const n = (x.n || "").trim(); return (x.w || "x") + "|" + (x.w === "home" ? n.replace(/家$/, "") : n).toLowerCase(); };
function placesFrom(list){
  const m = new Map();
  for (const g of list) for (const x of g.log || []) {
    const k = placeKey(x), c = x.c || 1;
    let p = m.get(k); if (!p) { p = {k, w:x.w || "x", name:placeText(x) || "沒填地點", games:new Map(), plays:0, pu:false, last:""}; m.set(k, p); }
    if (x.c === 0) p.pu = true; else p.plays += c; if ((x.d || "") > p.last) p.last = x.d;
    let e = p.games.get(g.id); if (!e) { e = {g, plays:0, pu:false, last:""}; p.games.set(g.id, e); }
    if (x.c === 0) e.pu = true; else e.plays += c; if ((x.d || "") > e.last) e.last = x.d;
  }
  return [...m.values()].map(p => Object.assign(p, {been:p.plays > 0 || p.pu})).sort((a, b) => b.games.size - a.games.size || (b.last || "").localeCompare(a.last || ""));
}
const placesData = () => placesFrom(all());
let plf = "all";
function renderPlaces(){
  const v = $("#view");
  if (loading()) { v.innerHTML = '<section class="band"><div class="in"><p class="ls">載入中…</p></div></section>'; return; }
  const raw = $("#q").value.trim(), t = raw.toLowerCase(), L = all();
  const hitName = (zh, en) => !t || [zh, en].some(x => (x || "").toLowerCase().includes(t));
  // 我的地點，加上朋友公開的桌遊店
  const map = new Map(placesData().filter(p => p.name !== "沒填地點").map(p => [p.k, {k:p.k, w:p.w, name:p.name, plays:p.plays, pu:p.pu, been:p.been, last:p.last, rows:new Map([...p.games.values()].map(e => [e.g.id, {id:e.g.id, g:e.g, zh:e.g.zh, en:e.g.en, my:e.plays, mu:e.pu, been:e.plays > 0 || e.pu, last:e.last, fu:0, fp:0}])), fusers:new Set()}]));
  for (const sh of SHOPS.values()) {
    const p = map.get(sh.k) || {k:sh.k, w:"shop", name:sh.name, plays:0, last:"", rows:new Map(), fusers:new Set()};
    sh.users.forEach(u => p.fusers.add(u));
    for (const ge of sh.games.values()) { const r = p.rows.get(ge.id) || {id:ge.id, g:mine[ge.id] ? all().find(x => x.id === ge.id) : null, zh:ge.zh, en:ge.en, my:0, last:"", fu:0, fp:0}; r.fu = ge.users.size; r.fp = ge.plays; r.fh = ge.has ? ge.has.size : 0; p.rows.set(ge.id, r); }
    map.set(sh.k, p);
  }
  // 記在「哪裡玩得到」的桌遊店或朋友家（有勾「想玩」的標「想玩・」）
  for (const g of L) for (const x of g.avail || []) {
    const k = placeKey(x), p = map.get(k) || {k, w:x.w, name:placeText(x), plays:0, last:"", rows:new Map(), fusers:new Set()};
    const r = p.rows.get(g.id) || {id:g.id, g, zh:g.zh, en:g.en, my:0, last:"", fu:0, fp:0}; r.av = true; r.want = !!g.want; p.rows.set(g.id, r); map.set(k, p);
  }
  let P = [...map.values()].map(p => Object.assign(p, {nWant:[...p.rows.values()].filter(r => r.want).length})).map(p => Object.assign(p, {score:[...p.rows.values()].filter(r => r.been).length * 10 + p.fusers.size + p.nWant * 3}));
  if (t) P = P.map(p => p.name.toLowerCase().includes(t) ? p : Object.assign({}, p, {rows:new Map([...p.rows].filter(([, r]) => hitName(r.zh, r.en)))})).filter(p => p.rows.size);
  P.sort((a, b) => b.score - a.score || (b.last || "").localeCompare(a.last || ""));
  const shown = P.filter(p => plf === "all" || p.w === plf);
  const owned = L.filter(g => g.own === "owned"), ownShown = owned.filter(g => hitName(g.zh, g.en));
  const mine0 = P.filter(p => p.been).length, friendsOnly = P.filter(p => !p.been && p.fusers.size).length;
  const cov = r => r.g ? coverHTML(r.g, "sm") : coverHTML({id:r.id, zh:r.zh, cover:(shared[r.id] && shared[r.id].cover) || bxCover(r.id)}, "sm");
  const row = (r, info) => `<li><button type="button" ${r.g ? `data-open="${esc(r.id)}"` : `data-game="${esc(r.id)}"`}>${cov(r)}<span><b>${esc(r.zh)}</b><small>${esc(info)}</small></span></button></li>`;
  const info = r => [r.av ? (r.want ? "想玩・" : "") + (((r.g && r.g.avail || []).find(x => x.w === "home" && placeKey(x) === r.pk)) ? availText(r.g.avail.find(x => x.w === "home" && placeKey(x) === r.pk)) : "這裡有") : "", r.been ? `我玩過 ${fmtCount(r.my, r.mu)} 場${r.last ? "（最近 " + fmtD(r.last) + "）" : ""}` : "", r.fu ? `朋友 ${r.fu} 人玩過` : "", r.fh ? `朋友說這裡有` : "", r.g && r.g.rating ? `我給 ${r.g.rating.toFixed(1)}` : ""].filter(Boolean).join("・");
  const card = p => { const rows = [...p.rows.values()].map(r => Object.assign(r, {pk:p.k})).sort((a, b) => (b.want ? 1e6 : 0) + (b.av ? 1e5 : 0) + (b.been ? 10 : 0) + b.fu - ((a.want ? 1e6 : 0) + (a.av ? 1e5 : 0) + (a.been ? 10 : 0) + a.fu));
    const head = [p.w === "shop" ? "桌遊店" : p.w === "home" ? "家裡" : "其他", `${rows.length} 款`, p.been ? `我玩過 ${rows.filter(r => r.been).length} 款` : "我還沒去過", p.fusers.size ? `朋友 ${p.fusers.size} 人` : "", p.nWant ? `想玩 ${p.nWant} 款` : ""].filter(Boolean).join("・");
    return `<article class="pc${p.been ? "" : " fr"}"><header><i class="pi k-${p.w}">${ICON[p.w] || ICON.x}</i><div><h3>${esc(p.name)}</h3><p>${esc(head)}</p></div></header><ul class="pg">${rows.map(r => row(r, info(r))).join("")}</ul></article>`; };
  const ownCard = (plf !== "shop" && ownShown.length) ? `<article class="pc mine"><header><i class="pi k-home">${ICON.home}</i><div><h3>我的收藏</h3><p>已購的遊戲，在家就能玩・${ownShown.length} 款</p></div></header>
    <ul class="pg">${ownShown.sort(sorter("name")).map(g => row({id:g.id, g, zh:g.zh}, g.played ? playedTxt(g) : "還沒玩過")).join("")}</ul></article>` : "";
  v.innerHTML = `<section class="band"><div class="in">
 <div class="lh"><h2>地點</h2><p class="ls">我去過 ${mine0} 個地點${friendsOnly ? `・朋友另外去過 ${friendsOnly} 家桌遊店` : ""}${t ? `・搜尋「${esc(raw)}」` : ""}</p></div>
 <div class="fl"><span class="seg3 pf" role="group" aria-label="地點類型">${[["all","全部"],["shop","桌遊店"],["home","家裡"]].map(([k, l]) => `<button type="button" data-pf="${k}" aria-pressed="${plf === k}">${l}</button>`).join("")}</span><span class="fine">桌遊店大家看得到，家裡只有你看得到</span></div>
 <div class="pgrid">${ownCard}${shown.map(card).join("") || (ownCard ? "" : `<p class="empty">${t ? "沒有符合的地點或遊戲。" : "還沒有地點。在遊戲的「遊玩記錄」新增一次並填上桌遊店或誰家，就會出現在這裡。"}</p>`)}</div>
</div></section>`;
}
$("#view").addEventListener("click", e => { const b = e.target.closest("[data-pf]"); if (b) { plf = b.dataset.pf; renderPlaces(); } });
function renderFriends(){
  const v = $("#view");
  if (!ready.rev) { v.innerHTML = '<section class="band"><div class="in"><p class="ls">載入大家的評分中…</p></div></section>'; return; }
  const R = Object.values(reviews), G = Object.values(COMM), people = new Set(R.map(r=>r.uid)).size;
  const t = $("#q").value.trim().toLowerCase(), m = g => !t || (g.zh||"").toLowerCase().includes(t) || (g.en||"").toLowerCase().includes(t);
  const rated = G.filter(g => g.n && m(g));
  const min = rated.filter(g => g.n >= 2).length >= 3 ? 2 : 1;
  const top = rated.filter(g => g.n >= min).sort((a,b) => b.avg-a.avg || b.n-a.n).slice(0,15);
  const want = G.filter(g => g.want && m(g)).sort((a,b) => b.want-a.want || (b.avg||0)-(a.avg||0)).slice(0,10);
  const feed = R.filter(r => (r.rating || r.note) && m(r)).sort((a,b) => b.upd-a.upd).slice(0,30);
  v.innerHTML = `<section class="band"><div class="in">
 <div class="lh"><h2>朋友</h2><p class="ls">${people} 位玩家 · ${R.filter(r=>r.rating).length} 則評分 · ${R.filter(r=>r.note).length} 則心得${t ? ` · 搜尋「${esc($("#q").value.trim())}」` : ""}</p></div>
 <div class="home" style="margin-top:20px"><div>
  <section class="panel"><h2>最新心得</h2><ul class="feed">${feed.length ? feed.map(r => feedItem(r, true)).join("") : '<li class="none">還沒有人寫心得。</li>'}</ul></section>
 </div><div>
  <section class="panel"><h2>大家的排行榜</h2><p class="hint">${min > 1 ? "至少 2 人評分的遊戲" : "評分人數還不多，先列出所有評過的遊戲"}</p>
   <ol class="rank">${top.length ? top.map((g,i) => `<li><button type="button" class="rk" data-game="${esc(g.id)}"><span class="n">${i+1}</span><span class="nm"><b>${esc(g.zh)}</b><small>${g.played} 人玩過${mine[g.id] && mine[g.id].rating ? ` · 我給 ${mine[g.id].rating.toFixed(1)}` : ""}</small></span><span class="s">${g.avg.toFixed(1)}<small>${g.n} 人評</small></span><span class="bar"><i style="width:${g.avg/5*100}%"></i></span></button></li>`).join("") : '<li class="none">還沒有評分。</li>'}</ol></section>
  <section class="panel"><h2>最多人想玩</h2>
   <ul class="rows">${want.length ? want.map(g => `<li><button type="button" class="nm" data-game="${esc(g.id)}"><b>${esc(g.zh)}</b><small>${g.want} 人想玩${g.n ? ` · 大家 ${g.avg.toFixed(1)} 分` : ""}</small></button></li>`).join("") : '<li class="none">還沒有人標想玩。</li>'}</ul></section>
 </div></div></div></section>`;
}
const FW = {l:"輕度", m:"中度", mh:"中重", h:"重度"};
const wIn = (k, w) => w != null && {l:w < 2, m:w >= 2 && w < 3, mh:w >= 3 && w < 3.7, h:w >= 3.7}[k];
const F0 = () => ({p:"", best:false, w:[], cats:[], mechs:[], tags:[]});
fl = Object.assign(F0(), {s:"upd", u:false});     // 我的清單
const lfl = F0();                                   // 遊戲庫
let fT = "list";                                    // 篩選面板目前在改哪一個
const FS = () => fT === "lib" ? lfl : fl;
const fCount = f => (f.p ? 1 : 0) + f.w.length + f.cats.length + f.mechs.length + f.tags.length;
function matchF(g, f){
  const it = introFor(g.id) || g, n = +f.p, pmin = g.pmin ?? it.pmin, pmax = g.pmax ?? it.pmax, wt = g.wt ?? it.wt;
  if (f.p) {
    if (f.best) { const b = bestsOf(it); if (!(n === 9 ? b.some(x => x >= 9) : b.includes(n))) return false; }
    else if (n === 9 ? (pmax || 0) < 9 : !(pmin != null && pmax != null && pmin <= n && n <= pmax)) return false;
  }
  if (f.w.length && !f.w.some(k => wIn(k, wt))) return false;
  if (f.cats.length && !(it.cats || []).some(c => f.cats.includes(c))) return false;
  if (f.mechs.length && !(it.mechs || []).some(c => f.mechs.includes(c))) return false;
  if (f.tags.length && !(g.tags || []).some(c => f.tags.includes(c))) return false;
  if (f.u && g.played) return false;
  return true;
}
function listRows(){
  const t = $("#q").value.trim().toLowerCase();
  return all().filter(g => inView(g, view) && (!t || [g.zh, g.en, g.note, ...(g.log || []).map(placeText), ...(g.avail || []).map(x => x.n)].some(x => (x || "").toLowerCase().includes(t))) && matchF(g, fl));
}
const FICON = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4-2v-4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
function buildList(){
  fl.s = DEF[view] || "upd"; fl.u = false;
  const sorts = Object.assign({}, SORTS, EXTRA[view] || {});
  $("#view").innerHTML = `<section class="band"><div class="in"><div class="lh"><h2 id="lt"></h2>${GROUP[view] ? '<nav class="subt" id="subt" aria-label="分類"></nav>' : ""}<p class="ls" id="ls"></p></div>
 <div class="fl">
  <button type="button" class="btn ghost fbtn" id="fltBtn">${FICON}篩選<b id="fltN"></b></button>
  <label class="fsort">排序<select id="fs">${Object.entries(sorts).map(([k,v])=>`<option value="${k}"${k===fl.s?" selected":""}>${v}</option>`).join("")}</select></label>
  ${view === "owned" ? '<label class="tog"><input type="checkbox" id="fu"><span>只看還沒玩過</span></label>' : ""}
 </div>
 <div class="fchips" id="fltChips" data-tg="list"></div>
 <div class="grid" id="grid"></div></div></section>`;
  $("#fs").addEventListener("change", e => { fl.s = e.target.value; renderList(); });
  $("#fltBtn").addEventListener("click", () => openFilter("list"));
  const fu = $("#fu"); if (fu) fu.addEventListener("change", e => { fl.u = e.target.checked; renderList(); });
}
function chipsHTML(f){
  const c = [];
  if (f.p) c.push(["p", "", (f.p === "9" ? "9 人以上" : f.p + " 人") + (f.best ? "・最佳" : "")]);
  f.w.forEach(k => c.push(["w", k, FW[k]]));
  f.cats.forEach(k => c.push(["cats", k, k])); f.mechs.forEach(k => c.push(["mechs", k, k])); f.tags.forEach(k => c.push(["tags", k, k]));
  return c.length ? c.map(([g, k, t]) => `<button type="button" data-rm="${g}" data-k="${esc(k)}">${esc(t)}<i aria-hidden="true">×</i><span class="sr">移除篩選</span></button>`).join("") + '<button type="button" class="clr" data-rm="all">全部清除</button>' : "";
}
function renderFilterChips(){ $("#fltChips").innerHTML = chipsHTML(fl); $("#fltN").textContent = fCount(fl) || ""; }
const fltD = $("#flt");
function fltLabels(list, key, sel){
  const pool = fT === "lib" ? libItems().filter(c => !mine[c.id]) : all();
  const have = new Set(sel); pool.forEach(g => { const it = introFor(g.id) || g; (it[key] || []).forEach(x => have.add(x)); });
  const L = list.filter(x => have.has(x)); return L.length ? L : list;
}
function renderFilter(){
  const f = FS(), chip = (attr, v, label, on) => `<button type="button" data-${attr}="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
  $("#flT").textContent = fT === "lib" ? "篩選遊戲庫" : "篩選";
  $("#fltBody").innerHTML = `
  <section class="fs"><h3>人數</h3><div class="tp">${["1","2","3","4","5","6","7","8","9"].map(n => chip("fp", n, n === "9" ? "9 人以上" : n + " 人", f.p === n)).join("")}</div>
   <label class="tog"><input type="checkbox" id="fbest"${f.best ? " checked" : ""}${f.p ? "" : " disabled"}><span>只看最佳人數</span></label></section>
  <section class="fs"><h3>重度</h3><div class="tp">${Object.entries(FW).map(([k, t]) => chip("fw", k, t, f.w.includes(k))).join("")}</div></section>
  <section class="fs"><h3>類型<small>內建遊戲是手動整理的</small></h3><div class="tp">${fltLabels(CATS, "cats", f.cats).map(k => chip("fc", k, k, f.cats.includes(k))).join("")}</div></section>
  <section class="fs"><h3>機制</h3><div class="tp">${fltLabels(MECHS, "mechs", f.mechs).map(k => chip("fm", k, k, f.mechs.includes(k))).join("")}</div></section>
  ${fT === "lib" ? "" : `<section class="fs"><h3>我的標籤</h3><div class="tp">${TAGS.map(k => chip("ft", k, k, f.tags.includes(k))).join("")}</div></section>`}`;
  $("#fltGo").textContent = `顯示 ${fT === "lib" ? libRows().length : listRows().length} 款`;
}
function openFilter(target){ fT = target; renderFilter(); fltD.showModal(); }
const tgl = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
function filtersChanged(){ renderFilter(); if (fT === "lib") renderAdd(); else renderList(); }
$("#fltBody").addEventListener("click", e => {
  const b = e.target.closest("button"), f = FS(); if (!b) return;
  if (b.dataset.fp) { f.p = f.p === b.dataset.fp ? "" : b.dataset.fp; if (!f.p) f.best = false; }
  else if (b.dataset.fw) f.w = tgl(f.w, b.dataset.fw);
  else if (b.dataset.fc) f.cats = tgl(f.cats, b.dataset.fc);
  else if (b.dataset.fm) f.mechs = tgl(f.mechs, b.dataset.fm);
  else if (b.dataset.ft) f.tags = tgl(f.tags, b.dataset.ft);
  else return;
  filtersChanged();
});
$("#fltBody").addEventListener("change", e => { if (e.target.id === "fbest") { FS().best = e.target.checked; filtersChanged(); } });
$("#fltClear").addEventListener("click", () => { Object.assign(FS(), F0()); filtersChanged(); });
$("#fltGo").addEventListener("click", () => fltD.close());
function removeChip(f, b){
  const g = b.dataset.rm, k = b.dataset.k;
  if (g === "all") Object.assign(f, F0()); else if (g === "p") { f.p = ""; f.best = false; } else f[g] = f[g].filter(x => x !== k);
}
$("#view").addEventListener("click", e => { const b = e.target.closest("#fltChips [data-rm]"); if (b) { removeChip(fl, b); renderList(); } });
const inView = (g, v) => v === "all" ? true : v === "played" ? g.played : v === "wantplay" ? g.want : v === "owned" ? g.own === "owned" : v === "wish" ? g.own === "wish" : true;
function renderList(){
  const grid = $("#grid"); if (!grid) return;
  $("#lt").textContent = GROUP[view] ? (GROUP[view] === "play" ? "遊玩" : "收藏") : VIEWS[view];
  if (loading()) { $("#ls").textContent = ""; grid.innerHTML = '<p class="empty">載入中…</p>'; return; }
  const L = all().filter(g => inView(g, view)), raw = $("#q").value.trim(), t = raw.toLowerCase(), rated = L.filter(g=>g.rating);
  $("#ls").textContent = view === "played" ? `${L.length} 款 · 平均 ${rated.length ? (rated.reduce((s,g)=>s+g.rating,0)/rated.length).toFixed(1) : "–"} 分`
    : view === "owned" ? `${L.length} 款 · 花費 ${nt(L.reduce((s,g)=>s+(g.price||0),0))} · 還沒玩過 ${L.filter(g=>!g.played).length} 款`
    : view === "wish" ? `${L.length} 款 · 預算合計 ${nt(L.reduce((s,g)=>s+(g.budget||0),0))}` : `共 ${L.length} 款`;
  renderFilterChips();
  const R = listRows().sort(sorter(fl.s));
  if (R.length) { grid.innerHTML = R.map(card).join(""); return; }
  const msg = {all:"還沒有任何記錄。", played:"還沒有玩過的記錄。新增遊戲時評分或記一次遊玩就會出現在這裡。", wantplay:"還沒有想玩的遊戲。到「朋友」看看大家推薦什麼。", owned:"還沒有記錄買了什麼。在遊戲裡選「已購買」就會放上櫃子。", wish:"還沒有想買的遊戲。"}[view];
  grid.innerHTML = L.length
    ? `<div class="empty"><span>沒有符合條件的遊戲。</span>${t ? `<button type="button" class="btn ghost" data-add="${esc(raw)}">到遊戲庫找「${esc(raw)}」</button>` : ""}</div>`
    : `<div class="empty"><span>${msg}</span><button type="button" class="btn" data-add="">＋ 新增遊戲</button></div>`;
}
function refresh(){ try { refresh0(); } catch (e) { console.error(e); showErr((e && e.stack) || String(e)); } }
function refresh0(){
  if (!me) return;
  renderTabs(); setMode();
  if (view === "home") { renderShelf(); renderHome(); }
  else if (view === "friends") renderFriends();
  else if (view === "places") renderPlaces();
  else renderList();
  if (ed.open && cur) renderCommBox(cur);
}
function route(){
  const h = location.hash.slice(1);
  view = h === "play" || h === "coll" ? lastSub[h] : VIEWS[h] ? h : "home";
  if (GROUP[view]) lastSub[GROUP[view]] = view;
  $("#q").placeholder = view === "places" ? "搜尋地點或遊戲" : view === "friends" ? "搜尋大家評過的遊戲" : "搜尋名稱、心得、地點";
  $("#shelfBand").hidden = !me || view !== "home";
  if (me && view !== "home" && view !== "friends" && view !== "places") buildList();
  refresh();
}

/* ---------- editor ---------- */
const ed = $("#ed"), add = $("#add"), acct = $("#acct");
let cur = null, isNew = false, edRate = null, edTags = [], delArm = false, edCover = "", curIntro = {}, canEditIntro = false;
function renderIntro(){
  const t = curIntro, id = cur;
  const pic = edCover || t.cover || "";
  const face = (pic ? `<img src="${esc(pic)}" alt="" onerror="this.nextElementSibling.hidden=false;this.remove()">` : "") + `<span class="ph"${pic ? " hidden" : ""}><b>${esc(t.zh || "")}</b></span>`;
  const f = [];
  if (players(t)) f.push(`<span>${esc(players(t))}${bestsOf(t).length ? `・最佳 ${fmtBest(bestsOf(t))} 人` : ""}</span>`);
  if (t.time) f.push(`<span>${esc(t.time)} 分鐘</span>`);
  if (t.wt) f.push(`<span>${wl(t.wt)} ${t.wt.toFixed(1)}</span>`);
  if (t.bggRating) f.push(`<a class="bg" href="https://boardgamegeek.com/boardgame/${t.bggId}" target="_blank" rel="noopener"><i class="bgg">BGG</i> ${t.bggRating.toFixed(1)} 分・${t.bggRank ? `第 ${t.bggRank.toLocaleString("en-US")} 名` : "未排名"}</a>`);
  else if (t.bggId) f.push(`<a class="bg" href="https://boardgamegeek.com/boardgame/${t.bggId}" target="_blank" rel="noopener"><i class="bgg">BGG</i> 看這款</a>`);
  const chips = (lab, arr) => arr && arr.length ? `<p class="chips"><b>${lab}</b>${arr.map(x => `<i>${esc(x)}</i>`).join("")}</p>` : "";
  const nm = uid => !uid || (me && uid === me.uid) ? "你" : esc(nameOf(uid)) + (isAdmin(uid) ? "（管理者）" : "");
  const byLine = !shared[id] ? "由你新增" : `${nm(t.by)}新增` + (t.eby && t.eby !== t.by ? `・${nm(t.eby)}最後修改` : t.eupd ? "・最後修改" : "") + (t.eupd ? `（${fmtT(t.eupd)}）` : "");
  const note = t.src === "bgg"
    ? `<p class="demo">${t.bggRating ? (BX[id] ? `人數、時間、重度、最佳人數、評分和排名來自 BGG，${BGG_DATE} 更新，點一下可以到 BGG 看這款。` : `BGG 評分和排名是 ${BGG_DATE} 的資料，點一下可以到 BGG 看這款。`) : "這款在 BGG 上沒有對應的條目。"}${t.manual ? (BX[id] ? "類型、機制是手動整理的中文分類，簡介是另外寫的中文說明。" : "類型、機制、最佳人數是手動整理的；簡介是另外寫的中文說明。") : ""}</p>`
    : t.bggId ? `<p class="iact">${canEditIntro && $("#introEdit").hidden ? '<button type="button" class="lnk" id="introEditBtn">編輯遊戲資料</button>' : ""}${shared[id] && me && isAdmin(me.uid) ? '<button type="button" class="lnk" id="introDelBtn">刪除這款遊戲</button>' : ""}</p>`
    : `<p class="demo">BGG 上沒有這款・${byLine}${canEditIntro && $("#introEdit").hidden ? '<button type="button" class="lnk" id="introEditBtn">編輯遊戲資料</button>' : ""}${shared[id] && me && isAdmin(me.uid) ? '<button type="button" class="lnk" id="introDelBtn">刪除這款遊戲</button>' : ""}</p>`;
  $("#intro").innerHTML = `<div class="icv" style="--c:${bookColor(id)}">${face}</div><div class="ith"><h3>${esc(t.zh || "未命名")}</h3>${sub(t) ? `<p class="ien">${esc(sub(t))}</p>` : ""}</div>${f.length ? `<div class="facts">${f.join("")}</div>` : ""}${DESC[id] || t.desc ? `<p class="idesc">${esc(DESC[id] || t.desc)}</p>` : ""}${chips("類型", t.cats)}${chips("機制", t.mechs)}${note}`;
}
let inCats = [], inMechs = [], inCover = "";
function paintIntroForm(){
  const chips = (all, sel, key) => all.map(x => `<button type="button" data-${key}="${esc(x)}" aria-pressed="${sel.includes(x)}">${esc(x)}</button>`).join("");
  $("#f-icats").innerHTML = chips(CATS, inCats, "icat"); $("#f-imechs").innerHTML = chips(MECHS, inMechs, "imech");
  $("#f-icvrm").hidden = !inCover;
}
function readIntroForm(){ const v = k => $("#f-"+k).value.trim(); return normMeta({zh:v("zh"), en:v("en"), year:v("year"), pmin:v("pmin"), pmax:v("pmax"), best:v("best"), best2:v("best2"), time:v("time"), wt:v("wt"), cats:inCats, mechs:inMechs, cover:inCover, desc:$("#f-idesc").value, bggId:curIntro.bggId, by:me.uid}); }
function introChanged(){ curIntro = Object.assign({}, curIntro, readIntroForm(), {by:me.uid}); renderIntro(); }
$("#introEdit").addEventListener("click", e => {
  const c = e.target.closest("[data-icat]"), m = e.target.closest("[data-imech]");
  if (c) { const x = c.dataset.icat; inCats = inCats.includes(x) ? inCats.filter(y => y !== x) : [...inCats, x].slice(0, 8); c.setAttribute("aria-pressed", inCats.includes(x)); introChanged(); }
  if (m) { const x = m.dataset.imech; inMechs = inMechs.includes(x) ? inMechs.filter(y => y !== x) : [...inMechs, x].slice(0, 8); m.setAttribute("aria-pressed", inMechs.includes(x)); introChanged(); }
});
$("#f-icvfile").addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  try { inCover = await shrinkImage(f); $("#f-icvurl").value = ""; paintIntroForm(); introChanged(); } catch (x) { console.error(x); toast("讀不到這張照片，換一張試試"); }
});
$("#f-icvurl").addEventListener("change", e => { const u = e.target.value.trim(); if (!u) return; if (!validCover(u)) { toast("圖片網址要用 https:// 開頭"); return; } inCover = u; paintIntroForm(); introChanged(); });
$("#f-icvrm").addEventListener("click", () => { inCover = ""; $("#f-icvurl").value = ""; paintIntroForm(); introChanged(); });
function paintCover(){ $("#f-cvp").innerHTML = edCover ? `<img src="${esc(edCover)}" alt="封面">` : "<span>還沒有封面</span>"; $("#f-cvrm").hidden = !edCover; if (cur) renderIntro(); }
async function shrinkImage(file){
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const M = 320, k = Math.min(1, M / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    let q = .8, d = c.toDataURL("image/jpeg", q);
    while (d.length > 90000 && q > .4) { q -= .1; d = c.toDataURL("image/jpeg", q); }
    return d;
  } finally { URL.revokeObjectURL(url); }
}
$("#f-cvfile").addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  try { edCover = await shrinkImage(f); $("#f-cvurl").value = ""; paintCover(); } catch (x) { console.error(x); toast("讀不到這張照片，換一張試試"); }
});
$("#f-cvurl").addEventListener("change", e => {
  const u = e.target.value.trim(); if (!u) return;
  if (!validCover(u)) { toast("圖片網址要用 https:// 開頭"); return; }
  edCover = u; paintCover();
});
$("#f-cvrm").addEventListener("click", () => { edCover = ""; $("#f-cvurl").value = ""; paintCover(); });
const ownVal = () => (document.querySelector("[name=own]:checked") || {}).value || "";
function paintRate(){ const s = $("#f-rate"); s.style.setProperty("--p", (edRate||0)/5*100+"%"); s.setAttribute("aria-valuenow", edRate||0); $("#f-rv").textContent = edRate ? edRate.toFixed(1)+" 分" : "未評分"; }
function paintTags(){ const extra = edTags.filter(t => !TAGS.includes(t)); $("#f-tags").innerHTML = [...TAGS, ...extra].map(t => `<button type="button" data-tag="${esc(t)}" aria-pressed="${edTags.includes(t)}">${esc(t)}</button>`).join(""); }
const CNT_OPTS = c => `<option value="0"${c === 0 ? " selected" : ""}>n</option>` + Array.from({length:99}, (_, k) => `<option value="${k + 1}"${c === k + 1 ? " selected" : ""}>${k + 1}</option>`).join("");
let edLog = [], edFirstE = {d:"", w:"", n:"", c:1};
// 一筆遊玩：日期、地點、場數（n＝不可考），每一項都可以不填。
// 「這次在哪裡玩」和「這款在哪裡有」是兩件事：地點選單先列這款玩得到的地方（x.p 指向 edAvail 那一筆，改名會跟著變），
// 再列我家、去過的桌遊店和朋友家（edKnown），最後「＋ 其他地點」直接輸入（x.nw）。選後兩種不會加進「哪裡玩得到」
let edKnown = [];
const ME_HOME = {w:"home", n:"我"};
function knownPlaces(){
  const m = new Map(), add = (x, wt) => { const n = (x.n || "").trim(); if (!n) return; const k = placeKey(x); const e = m.get(k) || {w:x.w || "", n, c:0}; e.c += wt; m.set(k, e); };
  add(ME_HOME, 1e9);
  for (const g of Object.values(mine)) { for (const x of g.log || []) add(x, 1); for (const x of g.avail || []) add(x, 0); }
  for (const sh of SHOPS.values()) add({w:"shop", n:sh.name}, 0);
  return [...m.values()].sort((a, b) => b.c - a.c || a.n.localeCompare(b.n, "zh-Hant"));
}
const ensureKnown = x => { if ((x.w || x.n) && !edKnown.some(y => placeKey(y) === placeKey(x))) edKnown.push({w:x.w || "", n:(x.n || "").trim(), c:0}); };
const placeOn = x => x.p ? !!x.p.n.trim() : !!(x.w || x.n.trim());
function placeSel(x){
  if (x.nw) return "new";
  if (x.p) { const i = edAvail.indexOf(x.p); return x.p.n.trim() && i >= 0 ? "a" + i : ""; }
  if (!x.w && !x.n) return "";
  const k = placeKey(x), ai = edAvail.findIndex(a => a.n.trim() && placeKey(a) === k);
  if (ai >= 0) return "a" + ai;
  const ki = edKnown.findIndex(y => placeKey(y) === k); return ki >= 0 ? "k" + ki : "";
}
function placeOpts(x){
  const sel = placeSel(x), o = (v, t) => `<option value="${v}"${sel === v ? " selected" : ""}>${esc(t)}</option>`;
  const av = edAvail.map((a, i) => [a, i]).filter(([a]) => a.n.trim()), ak = new Set(av.map(([a]) => placeKey(a)));
  const kn = edKnown.map((y, i) => [y, i]).filter(([y]) => !ak.has(placeKey(y)));
  const grp = (label, L) => L.length ? `<optgroup label="${label}">${L.join("")}</optgroup>` : "";
  return o("", "地點")
    + grp("這款玩得到", av.map(([a, i]) => o("a" + i, placeText(a))))
    + grp("家裡", kn.filter(([y]) => y.w === "home").map(([y, i]) => o("k" + i, placeText(y))))
    + grp("桌遊店", kn.filter(([y]) => y.w === "shop").map(([y, i]) => o("k" + i, placeText(y))))
    + grp("其他", kn.filter(([y]) => y.w !== "home" && y.w !== "shop").map(([y, i]) => o("k" + i, placeText(y))))
    + o("new", "＋ 其他地點…");
}
const rowOut = x => { const a = x.p ? (x.p.n.trim() ? {w:x.p.w, n:x.p.n.trim()} : {w:"", n:""}) : x.nw && !x.n.trim() ? {w:"", n:""} : {w:x.w, n:x.n.trim()}; return Object.assign({d:x.d, c:x.c}, a, x.f ? {f:1} : {}); };
const rowOf = k => k === "f" ? edFirstE : edLog[+k];
const LPH = {shop:"店家名稱", home:"誰家？例如：阿肯"};
const newPlaceHTML = x => x.nw ? `<span class="nwp"><span class="seg3" role="group" aria-label="地點類型">${Object.entries({shop:"桌遊店", home:"家裡"}).map(([k, t]) => `<button type="button" data-w="${k}" aria-pressed="${x.w === k}">${t}</button>`).join("")}</span><input class="ln" value="${esc(x.n)}" list="${x.w === "home" ? "dl-home" : "dl-shop"}" placeholder="${LPH[x.w] || LPH.shop}" aria-label="${LPH[x.w] || LPH.shop}" autocomplete="off" autocorrect="off" spellcheck="false"></span>` : "";
const rowHTML = (x, key, del) => `<li class="lr plr${del ? "" : " nodel"}${x.nw ? " nw" : ""}" data-i="${key}"><span class="ldw${x.d ? " has" : ""}"><input type="date" class="ld" value="${esc(x.d)}" aria-label="日期"><button type="button" class="clr" data-clr="d" aria-label="清除日期">×</button></span><select class="lp${placeOn(x) || x.nw ? " on" : ""}" aria-label="地點">${placeOpts(x)}</select>${newPlaceHTML(x)}<span class="cnt"><select class="cn" aria-label="這次玩了幾場（n＝不可考）">${CNT_OPTS(x.c === 0 ? 0 : x.c || 1)}</select>場</span>${del ? `<button type="button" class="lx" aria-label="刪除這筆">×</button>` : ""}</li>`;
function refreshPlaceSelects(){
  document.querySelectorAll("#logList .lp, #firstList .lp").forEach(s => { const x = rowOf(s.closest(".lr").dataset.i); if (!x) return; s.innerHTML = placeOpts(x); s.classList.toggle("on", placeOn(x) || !!x.nw); });
  renderLogSum();
}
function renderLogSum(){
  const all0 = [...(firstOn() ? [edFirstE] : []), ...edLog].map(rowOut);
  $("#logN").textContent = edLog.length ? `${edLog.length} 次・${fmtCount(logSum(edLog), logUnk(edLog))} 場` : "";
  const ws = placesFrom([{id:cur, log:log0(all0)}]).filter(p => p.name !== "沒填地點");
  $("#whereSum").innerHTML = ws.length ? "在這些地方玩過：" + ws.map(p => `<b>${esc(p.name)}</b> ${fmtCount(p.plays, p.pu)} 場`).join("、") : "";
}
function renderLog(){
  renderLogSum();
  $("#logList").innerHTML = edLog.length ? edLog.map((x, i) => rowHTML(x, i, true)).join("")
    : '<li class="none">還沒有其他遊玩記錄。想記的話按「＋ 新增一次」。</li>';
}
function renderFirst(){ $("#firstList").innerHTML = rowHTML(edFirstE, "f", false); }
function bindRows(el, get, rerender){
  el.addEventListener("click", e => {
    const li = e.target.closest(".lr"); if (!li) return; const k = li.dataset.i, x = get(k);
    if (e.target.closest("[data-clr]")) { x.d = ""; li.querySelector(".ld").value = ""; li.querySelector(".ldw").classList.remove("has"); renderLogSum(); return; }
    const w = e.target.closest("[data-w]"); if (w) {
      x.w = w.dataset.w; li.querySelectorAll("[data-w]").forEach(b => b.setAttribute("aria-pressed", String(x.w === b.dataset.w)));
      const n = li.querySelector(".ln"); n.placeholder = LPH[x.w]; n.setAttribute("aria-label", LPH[x.w]); n.setAttribute("list", x.w === "home" ? "dl-home" : "dl-shop"); renderLogSum(); return;
    }
    if (e.target.closest(".lx")) { edLog.splice(+k, 1); rerender(); pwarn(); }
  });
  el.addEventListener("change", e => {
    const li = e.target.closest(".lr"); if (!li) return; const x = get(li.dataset.i);
    if (e.target.classList.contains("cn")) { x.c = Number(e.target.value); renderLogSum(); }
    if (e.target.classList.contains("lp")) {
      const v = e.target.value, was = !!x.nw; x.p = null; x.nw = false; x.w = ""; x.n = "";
      if (v[0] === "a") x.p = edAvail[+v.slice(1)] || null;
      else if (v[0] === "k") { const y = edKnown[+v.slice(1)]; if (y) { x.w = y.w; x.n = y.n; } }
      else if (v === "new") { x.nw = true; x.w = "shop"; }
      // 只有切進或切出「＋ 其他地點」時才重畫這一列（要多一行輸入框），其他時候原地更新
      if (was !== x.nw) li.outerHTML = rowHTML(x, li.dataset.i, !li.classList.contains("nodel")); else e.target.classList.toggle("on", placeOn(x));
      renderLogSum();
    }
  });
  el.addEventListener("input", e => {
    const li = e.target.closest(".lr"); if (!li) return; const x = get(li.dataset.i);
    if (e.target.classList.contains("ld")) { x.d = e.target.value; e.target.parentElement.classList.toggle("has", !!e.target.value); }
    if (e.target.classList.contains("ln")) { x.n = e.target.value.slice(0, 40); renderLogSum(); }
  });
}
let edAvail = [];
// 已購買就自動算「我有」，朋友標了已購的也列出來
function renderOwners(){
  const ow = cur ? ownersOf(cur) : [], me0 = ownVal() === "owned";
  $("#ownersSum").innerHTML = [me0 ? "<b>我有</b>（標了已購買）" : "", ow.length ? "朋友裡誰有：" + ow.map(n => `<b>${esc(n)}</b>`).join("、") + "（他們標了已購）" : ""].filter(Boolean).join("・");
  $("#ownersSum").hidden = !$("#ownersSum").innerHTML;
}
// 先列出目前知道的地點（你記過的、朋友公開的桌遊店），點一下就標「這裡有」；沒列到的再按「＋ 新增」輸入
let edChips = [];
function chipPlaces(){
  const me0 = placeKey(ME_HOME), L = edKnown.filter(y => (y.w === "shop" || y.w === "home") && placeKey(y) !== me0).map(y => ({w:y.w, n:y.n}));
  for (const a of edAvail) if (a.n.trim() && !L.some(y => placeKey(y) === placeKey(a))) L.push({w:a.w, n:a.n.trim()});
  return L;
}
const availIdx = y => edAvail.findIndex(a => a.n.trim() && placeKey(a) === placeKey(y));
function renderChips(){
  const grp = (w, label) => { const L = edChips.map((y, i) => [y, i]).filter(([y]) => y.w === w); return L.length ? `<div class="avc"><p class="pl">${label}</p><div class="tp">${L.map(([y, i]) => `<button type="button" data-ci="${i}" aria-pressed="${availIdx(y) >= 0}">${esc(w === "home" ? y.n.replace(/家$/, "") : y.n)}</button>`).join("")}</div></div>` : ""; };
  $("#availChips").innerHTML = grp("shop", "桌遊店") + grp("home", "朋友有");
}
// 從「哪裡玩得到」拿掉一筆：用到它的遊玩記錄保留原來的地點
function removeAvail(i){
  const gone = edAvail.splice(i, 1)[0];
  for (const x of [edFirstE, ...edLog]) if (x.p === gone) { x.p = null; x.w = gone.w; x.n = gone.n.trim(); ensureKnown(x); }
}
function renderAvail(){
  renderOwners(); renderChips();
  const typed = edAvail.map((x, i) => [x, i]).filter(([x]) => x.typed);
  $("#availList").innerHTML = typed.length ? typed.map(([x, i]) => `<li class="lr avl" data-i="${i}"><span class="seg3" role="group" aria-label="類型">${Object.entries(AVW).map(([k, t]) => `<button type="button" data-aw="${k}" aria-pressed="${x.w === k}">${t}</button>`).join("")}</span><input class="an" value="${esc(x.n)}" list="${x.w === "home" ? "dl-home" : "dl-shop"}" placeholder="${x.w === "home" ? "誰有？例如：阿肯" : "店家名稱"}" aria-label="${x.w === "home" ? "誰有" : "店家名稱"}" autocomplete="off" autocorrect="off" spellcheck="false"><button type="button" class="lx" aria-label="刪除">×</button></li>`).join("")
    : edChips.length ? "" : '<li class="none">知道哪家桌遊店有、或哪個朋友有這款，按「＋ 新增」記在這裡。</li>';
}
$("#availAdd").addEventListener("click", () => { edAvail.push({w:(edAvail.filter(x => x.typed).pop() || {}).w || "shop", n:"", typed:true}); renderAvail(); });
$("#availChips").addEventListener("click", e => {
  const b = e.target.closest("[data-ci]"); if (!b) return; const y = edChips[+b.dataset.ci], i = availIdx(y);
  if (i >= 0) removeAvail(i); else edAvail.push({w:y.w, n:y.n});
  renderAvail(); refreshPlaceSelects(); pwarn();
});
$("#availList").addEventListener("click", e => {
  const li = e.target.closest(".lr"); if (!li) return; const i = +li.dataset.i;
  const w = e.target.closest("[data-aw]"); if (w) {
    const x = edAvail[i]; x.w = w.dataset.aw;
    li.querySelectorAll("[data-aw]").forEach(b => b.setAttribute("aria-pressed", String(x.w === b.dataset.aw)));
    const n = li.querySelector(".an"), ph = x.w === "home" ? "誰有？例如：阿肯" : "店家名稱";
    n.placeholder = ph; n.setAttribute("aria-label", x.w === "home" ? "誰有" : "店家名稱"); n.setAttribute("list", x.w === "home" ? "dl-home" : "dl-shop"); refreshPlaceSelects(); return;
  }
  if (e.target.closest(".lx")) { removeAvail(i); renderAvail(); refreshPlaceSelects(); pwarn(); }
});
$("#availList").addEventListener("input", e => { const li = e.target.closest(".lr"); if (li && e.target.classList.contains("an")) { edAvail[+li.dataset.i].n = e.target.value.slice(0, 40); renderChips(); refreshPlaceSelects(); } });
function fillPlaceLists(){
  const shop = new Set(), home = new Set();
  for (const g of Object.values(mine)) for (const x of [...(g.log || []), ...(g.avail || [])]) if (x.n) (x.w === "home" ? home : shop).add(x.w === "home" ? x.n.replace(/家$/, "") : x.n);
  for (const sh of SHOPS.values()) shop.add(sh.name);
  $("#dl-shop").innerHTML = [...shop].map(n => `<option value="${esc(n)}">`).join("");
  $("#dl-home").innerHTML = [...home].map(n => `<option value="${esc(n)}">`).join("");
}
$("#logAdd").addEventListener("click", () => { edLog.unshift({d:"", w:"", n:"", c:1, p:null, nw:false}); renderLog(); pwarn(); });
bindRows($("#logList"), k => edLog[+k], () => renderLog());
bindRows($("#firstList"), () => edFirstE, () => { renderFirst(); renderLogSum(); });
// 你玩過這款嗎：還沒玩過 → 只有「加到想玩」；玩過了 → 問是不是第一次玩，再評分（可不評）和記遊玩
const radioVal = n => (document.querySelector(`[name=${n}]:checked`) || {}).value || "";
const playedOn = () => radioVal("pl") === "yes", firstOn = () => playedOn() && radioVal("fp") === "first";
function sync(){ renderOwners(); const yes = playedOn();
  $("#playedF").hidden = !yes; $("#logS").hidden = !yes; $("#firstF").hidden = !firstOn(); $("#f-wantL").textContent = yes ? "還想再玩" : "加到想玩";  const o = ownVal(); $("#ownF").hidden = o !== "owned"; $("#wishF").hidden = o !== "wish"; }
function renderCommBox(id){
  const c = COMM[id], others = c ? c.list.filter(r => r.uid !== me.uid) : [];
  $("#comm").innerHTML = `<div class="ch"><span class="big${c && c.n ? "" : " no"}">${c && c.n ? c.avg.toFixed(1) : "還沒有評分"}</span><p>${c ? `大家的評分 · ${c.n} 人評 · ${c.played} 人玩過 · ${c.want} 人想玩` : "朋友還沒評過這款，你可以當第一個。"}</p></div>${c && c.shops && c.shops.size ? `<p class="shops">朋友提到的桌遊店：${[...c.shops.values()].sort((a, b) => b.users.size - a.users.size || b.plays - a.plays || ((b.has && b.has.size) || 0) - ((a.has && a.has.size) || 0)).map(e => `<b>${esc(e.name)}</b>（${[e.has && e.has.size ? e.has.size + " 人說有" : "", e.users.size ? e.users.size + " 人在這裡玩過" : ""].filter(Boolean).join("・")}）`).join("、")}</p>` : ""}${others.length ? `<ul class="feed">${others.slice(0,12).map(r => feedItem(r, false)).join("")}</ul>` : ""}`;
}
function openEd(id, base){
  const g = base ? norm(base) : mine[id]; if (!g) return; cur = id; isNew = !!base;
  curIntro = introFor(id) || {id, zh:g.zh, en:g.en, year:g.year, pmin:g.pmin, pmax:g.pmax, time:g.time, wt:g.wt, src:"custom", by:me.uid};
  canEditIntro = id.startsWith("c-") || id.startsWith("bgg-");
  if (pendingBGG && pendingBGG.id === id && !shared[id]) curIntro = Object.assign({id, zh:g.zh, en:g.en, year:g.year, pmin:g.pmin, pmax:g.pmax, time:g.time, wt:g.wt, by:me.uid}, pendingBGG.meta);
  pendingBGG = null;
  if (id.startsWith("bgg-") && !BX[id]) loadShard(+id.slice(4)).then(d => { if (d) { BX[id] = d; if (cur === id) { curIntro = Object.assign(introFor(id) || curIntro, $("#introEdit").hidden ? {} : readIntroForm()); renderIntro(); } } });
  $("#edT").textContent = isNew ? "加入我的記錄" : "遊戲";
  CORE.forEach(k => { $("#f-"+k).value = curIntro[k] ?? ""; }); $("#f-idesc").value = curIntro.desc || "";
  $("#f-best").value = curIntro.best ?? ""; $("#f-best2").value = curIntro.best2 ?? ""; inCats = [...(curIntro.cats || [])]; inMechs = [...(curIntro.mechs || [])]; inCover = curIntro.cover || "";
  $("#f-icvurl").value = inCover.startsWith("https://") ? inCover : ""; paintIntroForm();
  $("#introEdit").hidden = !(canEditIntro && isNew && !shared[id]);
  ["note","price","bought","shop","budget"].forEach(k => { $("#f-"+k).value = g[k] ?? ""; }); paintBought();
  const L0 = g.log && g.log.length ? g.log.map(x => Object.assign({}, x)) : (g.last ? [{d:g.last, w:"", n:"", c:1}] : []), fe = L0.find(x => x.f);
  edLog = L0.filter(x => !x.f); edFirstE = fe ? Object.assign({}, fe) : {d:g.first || today(), w:"", n:"", c:1};
  const pl0 = g.played ? "yes" : base ? "" : "no", fp0 = fe || g.first ? "first" : g.played ? "before" : "";
  document.querySelectorAll("[name=pl]").forEach(r => { r.checked = r.value === pl0; }); document.querySelectorAll("[name=fp]").forEach(r => { r.checked = r.value === fp0; });
  edAvail = (g.avail || []).map(x => Object.assign({}, x)); edKnown = knownPlaces();
  for (const x of [edFirstE, ...edLog]) {
    x.p = null; x.nw = false; if (!x.w && !x.n) continue;
    const k = placeKey(x), a = edAvail.find(y => placeKey(y) === k);
    if (a) x.p = a; else ensureKnown(x);
  }
  edChips = chipPlaces();
  fillPlaceLists(); renderLog(); renderFirst(); renderAvail(); $("#pwarn").hidden = true;
  $("#f-prio").value = String(g.prio); $("#f-want").checked = g.want;
  document.querySelectorAll("[name=own]").forEach(r => { r.checked = r.value === g.own; });
  edRate = g.rating; edTags = [...g.tags]; edCover = (mine[id] && mine[id].cover) || ""; $("#f-cvurl").value = edCover.startsWith("https://") ? edCover : ""; paintCover(); paintRate(); paintTags(); sync(); renderCommBox(id);
  gDelArm = false; delArm = false; const d = $("#edDel"); d.hidden = isNew; d.textContent = "刪除"; d.classList.remove("armed");
  ed.showModal(); ed.scrollTop = 0;
}
function openGame(id){ if (mine[id]) return openEd(id); const m = introFor(id); if (m && okId(id)) openEd(id, {zh:m.zh, en:m.en, year:m.year, pmin:m.pmin, pmax:m.pmax, time:m.time, wt:m.wt, tags:[]}); }
let gDelArm = false;
$("#intro").addEventListener("click", async e => {
  const del = e.target.closest("#introDelBtn");
  if (del) {
    if (!gDelArm) { gDelArm = true; del.textContent = "確定刪除？大家都看不到這款的介紹了"; return; }
    gDelArm = false; const id = cur;
    try { await api.commit([{t:"del", p:["games", id]}]); delete shared[id]; ed.close(); toast("已刪除這款遊戲的介紹"); refresh(); }
    catch (x) { console.error(x); toast("刪除失敗：" + ((x && x.code) || "")); }
  }
});
$("#intro").addEventListener("click", e => { if (e.target.closest("#introEditBtn")) { $("#introEdit").hidden = false; renderIntro(); $("#f-zh").focus(); } });
$("#introEdit").addEventListener("input", e => { if (e.target.id !== "f-icvurl") introChanged(); });
// 存檔前提醒會刪掉的東西：改回「還沒玩過」、或把「第一次玩」改成「之前就玩過」
function pwarn(){
  const msgs = [], w = $("#pwarn"), had = cur && mine[cur];
  if (had && had.played && radioVal("pl") === "no") msgs.push("改成「還沒玩過」存檔後，會刪掉你的評分、標籤、心得和遊玩記錄。");
  else if (playedOn() && !firstOn() && had && had.log && had.log.some(x => x.f)) msgs.push("改成「之前就玩過」存檔後，會刪掉第一次玩的日期和地點。");
  w.textContent = msgs.join(" "); w.hidden = !w.textContent;
}
document.querySelectorAll("[name=pl],[name=fp]").forEach(r => r.addEventListener("change", () => { renderFirst(); renderLogSum(); sync(); pwarn(); }));
$("#f-want").addEventListener("change", () => { sync(); pwarn(); });
document.querySelectorAll("[name=own]").forEach(r => r.addEventListener("change", sync));
// 購買日期選填：空著就不顯示，填了旁邊有 × 可以清掉
const paintBought = () => $("#boughtW").classList.toggle("has", !!$("#f-bought").value);
$("#f-bought").addEventListener("input", paintBought);
$("#boughtClr").addEventListener("click", () => { $("#f-bought").value = ""; paintBought(); });
$("#f-rc").addEventListener("click", () => { edRate = null; paintRate(); });
$("#edF").addEventListener("submit", e => {
  e.preventDefault();
  const v = k => $("#f-"+k).value.trim();
  const editing = canEditIntro && !$("#introEdit").hidden;
  let meta = null, t = curIntro;
  if (editing) { meta = readIntroForm(); if (!$("#f-zh").value.trim()) { $("#f-zh").focus(); return; } if (meta.pmin != null && meta.pmax != null && meta.pmin > meta.pmax) [meta.pmin, meta.pmax] = [meta.pmax, meta.pmin]; t = meta; }
  const zh = t.zh || "未命名";
  const old = isNew ? null : mine[cur], own = ownVal();
  const wantOn = $("#f-want").checked, played = playedOn(), fOn = firstOn();
  const log = played ? log0([...(fOn ? [Object.assign(rowOut(edFirstE), {f:1})] : []), ...edLog.map(rowOut)]).sort((a, b) => (b.d || "").localeCompare(a.d || "")) : [];
  const unk = played && logUnk(log), keepOld = old && !old.played;   // 沒玩過的舊記錄若本來有標籤、心得，原樣留著
  const o = norm({zh, en:t.en, year:t.year, pmin:t.pmin, pmax:t.pmax, time:t.time, wt:t.wt, tags:played ? edTags : keepOld ? old.tags : [], played, plays:played ? (unk ? logSum(log) : Math.max(1, logSum(log))) : "", pn:unk, first:fOn ? edFirstE.d : "", last:played ? ((log.find(x => x.d) || {}).d || "") : "", log,
    want:wantOn, rating:played ? edRate : null, note:played ? v("note") : keepOld ? old.note : "", own, price:own === "owned" ? v("price") : "", bought:own === "owned" ? v("bought") : "", shop:own === "owned" ? v("shop") : "",
    budget:own === "wish" ? v("budget") : "", prio:$("#f-prio").value, avail:edAvail, added:old ? old.added : Date.now(), upd:Date.now(), cover:edCover});
  const id = cur; ed.close();
  put(id, o, meta).then(r => { if (r === "ok") toast(`「${zh}」已存到雲端`); });
});
$("#edDel").addEventListener("click", () => {
  const d = $("#edDel"); if (!delArm) { delArm = true; d.textContent = "確定刪除？"; d.classList.add("armed"); return; }
  const id = cur, g = mine[id]; ed.close(); if (!g) return;
  remove(id).then(r => { if (r === "ok") toast(`已刪除「${g.zh}」`, "復原", () => put(id, g)); });
});

/* ---------- add ---------- */
function libItems(){
  const m = new Map(catalog.map(c => [c.id, c]));
  for (const [id, g] of Object.entries(shared)) if (!m.has(id)) m.set(id, Object.assign({id}, g));
  // 只剩朋友記錄、遊戲本身已被管理者刪掉的自訂／BGG 遊戲，不再列進遊戲庫
  for (const g of Object.values(COMM)) if (!m.has(g.id) && !/^(c|bgg)-/.test(g.id)) m.set(g.id, {id:g.id, zh:g.zh, en:g.en});
  return [...m.values()];
}
// ---------- 搜尋 BGG 上的遊戲 ----------
// 索引（data/bgg-index.json，排名前 10000 名）打開新增視窗時才載入；詳細資料依編號分在 data/bgg-d/NN.json，選了才讀那一片
let IDX = null, IDXload = null, pendingBGG = null;
const SHARD = {};
// BGG 上很多遊戲只有簡體中文名：顯示時逐字轉成繁體，搜尋時兩邊都先轉繁體再比
const S2T = (() => { const p = "这這个個们們来來说說会會对對时時国國过過还還发發开開关關点點机機动動历歷么麼宝寶游遊戏戲电電纪紀号號斗鬥骑騎剑劍兽獸灵靈风風云雲黄黃钟鐘馆館乐樂联聯兰蘭尔爾维維万萬实實验驗门門问問间間闻聞阅閱马馬鸟鳥鱼魚龙龍车車东東长長张張见見页頁头頭买買卖賣读讀语語话話该該请請谁誰让讓认認记記设設许許论論识識证證红紅绿綠蓝藍纸紙织織级級给給经經结結绝絕统統线線练練组組终終罗羅岛島岁歲园園圆圓团團围圍图圖场場块塊声聲处處备備复復奖獎学學宁寧宫宮宽寬寻尋导導将將层層岭嶺币幣师師带帶帮幫广廣庆慶库庫应應庙廟废廢异異弃棄弹彈强強归歸当當录錄彻徹径徑从從态態怀懷总總恋戀恶惡悬懸惊驚惧懼惯慣战戰户戶扑撲执執扩擴扫掃扬揚扰擾抚撫抢搶护護报報担擔拟擬拥擁择擇挂掛挡擋挥揮损損换換据據掷擲摆擺摄攝摇搖无無旧舊显顯晋晉暂暫术術杀殺权權条條杨楊极極构構枪槍柜櫃标標栏欄树樹样樣桥橋档檔梦夢检檢楼樓欢歡欧歐气氣汇匯汉漢汤湯沟溝没沒泪淚泽澤洁潔浅淺测測济濟浓濃涂塗涛濤润潤涨漲渊淵渐漸渔漁湾灣湿濕满滿灭滅灯燈灾災炉爐炼煉烂爛热熱爱愛爷爺牵牽犹猶狱獄独獨猎獵猫貓献獻环環现現玛瑪画畫畅暢疗療疯瘋盐鹽监監盖蓋盘盤矿礦码碼砖磚确確礼禮祸禍离離种種积積称稱稳穩穷窮窃竊竞競笔筆笼籠筑築签簽简簡粮糧紧緊约約纯純纳納纵縱纹紋细細绍紹绕繞绘繪络絡继繼续續绳繩综綜缓緩编編缘緣缩縮网網罚罰习習职職肠腸肤膚胜勝脉脈脑腦脚腳脱脫脸臉舰艦艺藝节節苍蒼苏蘇荐薦荡蕩荣榮药藥获獲营營萨薩虑慮虚虛虫蟲补補装裝观觀规規视視览覽觉覺触觸计計订訂讨討训訓议議讯訊讲講访訪评評诉訴诗詩诚誠详詳误誤诸諸课課调調谈談谋謀谍諜谜謎谢謝谣謠谱譜财財败敗货貨质質贪貪贫貧购購贯貫贵貴费費贺賀贼賊资資赌賭赏賞赔賠赚賺赛賽赞贊赢贏赶趕跃躍践踐踪蹤轨軌转轉轮輪软軟轰轟轻輕载載较較辅輔辆輛辉輝输輸边邊达達迁遷迈邁运運进進远遠违違连連迟遲适適选選递遞逻邏遗遺邮郵邻鄰钢鋼钥鑰钱錢铁鐵铃鈴银銀锁鎖锅鍋锋鋒错錯锦錦键鍵镇鎮镜鏡闪閃闭閉闯闖闹鬧阁閣队隊阳陽阴陰阵陣阶階际際陆陸陈陳险險随隨隐隱难難雾霧须須顶頂项項顺順顾顧预預领領频頻题題颜顏额額飞飛饭飯饮飲饰飾驱驅驾駕骗騙鲁魯鲜鮮鸡雞鸣鳴鹰鷹麦麥齐齊齿齒龟龜义義亚亞伦倫侠俠仓倉优優伟偉传傳伤傷体體侦偵农農冲衝决決净淨凤鳳划劃刘劉则則刚剛创創别別剧劇劳勞势勢勋勳区區华華协協单單卢盧卫衛压壓厅廳县縣双雙变變叶葉吗嗎吴吳员員响響唤喚喷噴严嚴丧喪坛壇坚堅坝壩垒壘堕墮墙牆壮壯壳殼够夠夺奪奋奮妇婦妈媽娱娛婴嬰孙孫宠寵审審宪憲宾賓寿壽尸屍屿嶼岗崗峡峽巩鞏帅帥并並庄莊庐廬弯彎弥彌忆憶忧憂怜憐恳懇悦悅惩懲愿願抛拋拣揀挤擠挣掙捞撈捡撿搅攪携攜摊攤敌敵数數断斷旷曠昼晝晓曉杂雜杆桿杰傑枣棗枫楓柠檸栈棧栋棟桩樁椭橢歼殲残殘毁毀毕畢毙斃汹洶沦淪沧滄沪滬泼潑泻瀉洒灑浆漿浇澆浊濁涡渦涩澀渗滲温溫溃潰滞滯滤濾滥濫潜潛烛燭烟煙烦煩烧燒烫燙焕煥狮獅狰猙猪豬琼瓊疮瘡痒癢瘫癱皱皺盏盞盗盜睁睜矫矯矶磯础礎硕碩碍礙祷禱禅禪秃禿稣穌竖豎笃篤筛篩筹籌篮籃类類纠糾纤纖纬緯纱紗纲綱纷紛纽紐绅紳绑綁绒絨绢絹绣繡绩績绪緒绵綿绸綢缀綴缅緬缆纜缔締缠纏缴繳罢罷羁羈翘翹耸聳聂聶聋聾聪聰肃肅肾腎肿腫胀脹胆膽胁脅胶膠脐臍脓膿腊臘舆輿舱艙艳豔芜蕪芦蘆苇葦苹蘋茧繭荆荊荞蕎荤葷荧熒莱萊莲蓮莹瑩萤螢萧蕭蓟薊虏虜虽雖蚀蝕蚁蟻蚕蠶蛎蠣蛮蠻蛰蟄蜗蝸蝇蠅蝉蟬蝼螻衅釁衔銜衬襯袄襖袜襪袭襲裤褲觅覓誉譽誊謄讣訃讥譏讳諱讶訝讽諷诀訣诅詛诈詐诊診词詞译譯试試诞誕诡詭询詢诫誡诬誣诱誘诵誦诺諾谅諒谊誼谎謊谐諧谓謂谦謙谨謹贝貝贞貞负負贡貢责責贤賢账賬贩販贱賤贴貼贷貸贸貿贿賄赁賃赋賦赎贖赐賜赖賴赠贈赵趙趋趨踊踴轩軒辈輩辑輯辖轄辽遼逊遜邓鄧郑鄭酱醬酿釀释釋鉴鑒针針钉釘钓釣钩鉤钻鑽铅鉛铸鑄铺鋪链鏈销銷锄鋤锈鏽锐銳锡錫锤錘锻鍛镰鐮闰閏闲閒闷悶闸閘阀閥阔闊陇隴隶隸雏雛雳靂静靜韦韋韩韓顽頑顿頓颁頒颂頌颇頗颗顆颠顛飘飄饥饑饱飽饲飼饺餃饼餅馒饅驭馭驯馴驰馳驳駁驴驢驶駛驹駒驻駐驼駝骂罵骄驕骆駱骇駭骚騷骤驟鲸鯨鸦鴉鸭鴨鸽鴿鹅鵝鹏鵬鹤鶴与與乱亂争爭亲親圣聖尽盡庞龐灿燦烬燼铠鎧魇魘镖鏢业業奥奧丝絲乡鄉冈岡岚嵐迹跡虾蝦赃贓浒滸峦巒尘塵粤粵炽熾烁爍筝箏拦攔揽攬栖棲涌湧狞獰珑瓏窝窩窥窺篱籬胧朧艰艱荫蔭莺鶯蔷薔蛊蠱蜡蠟袅裊谒謁谴譴赈賑赘贅轿轎辐輻辗輾辙轍辞辭钝鈍钞鈔钧鈞钮鈕钳鉗铜銅铭銘铲鏟锣鑼镀鍍镶鑲闺閨阎閻阐闡霁霽韧韌韵韻颈頸颖穎饪飪馅餡骏駿髅髏鲨鯊鳄鱷鸥鷗鸾鸞鹦鸚鹉鵡龛龕军軍击擊帐帳帜幟儿兒兴興养養冻凍凉涼减減凯凱剂劑劝勸办辦务務劲勁励勵医醫却卻厉厲厨廚参參叹嘆吓嚇听聽启啟坏壞坟墳夸誇娇嬌寝寢岂豈帘簾产產洼窪滩灘滨濱潇瀟瑶瑤瓮甕砚硯谬謬蹒蹣轶軼辕轅鸿鴻龄齡怼懟愤憤懒懶拨撥拧擰搂摟敛斂涤滌渍漬犷獷狈狽猕獼玮瑋畴疇皑皚", m = new Map(); for (let i = 0; i < p.length; i += 2) m.set(p[i], p[i + 1]); return m; })();
const toTrad = s => String(s || "").replace(/[\u4e00-\u9fff]/g, c => S2T.get(c) || c);
const normQ = s => toTrad(s).toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
function loadIndex(){
  if (IDX || IDXload) return IDXload;
  IDXload = fetch("data/bgg-index.json").then(r => r.ok ? r.json() : null).then(d => {
    IDX = (d && d.games || []).map(r => ({id:r[0], en:r[1], year:r[2], rank:r[3], zs:r[4] || "", ne:normQ(r[1]), nz:normQ(r[4] || "")}));
    if (add.open) renderAdd();
  }).catch(() => { IDXload = null; });
  return IDXload;
}
function loadShard(bid){
  const n = String(bid % 64).padStart(2, "0");
  SHARD[n] = SHARD[n] || fetch(`data/bgg-d/${n}.json`).then(r => r.ok ? r.json() : null).catch(() => null);
  return SHARD[n].then(d => (d && d.games && d.games[String(bid)]) || null);
}
const isCJK = s => /[\u4e00-\u9fff]/.test(s);
const subseq = (q, s) => { let i = 0; for (const c of s) if (c === q[i]) i++; return i === q.length; };
const zhPick = zs => { const L = zs ? zs.split("|") : []; return L.find(v => toTrad(v) === v) || toTrad(L[0] || ""); };   // 有繁體名用繁體，只有簡體就轉成繁體
function bggRows(raw){
  const q = normQ(raw); if (q.length < 2) return {html:"", n:0};
  if (!IDX) return {html:'<li class="none">正在載入 BGG 遊戲清單…</li>', n:0};
  const have = new Set([...Object.values(BGG).map(b => "bgg-" + b[0]), ...Object.keys(mine), ...Object.keys(shared)]);   // 內建的、已經有人加過的，上面的清單已經會列出來
  const cj = isCJK(q), hits = [];
  for (const g of IDX) {
    if (have.has("bgg-" + g.id)) continue;
    const exact = g.ne.startsWith(q) || g.nz.includes(q) ? 0 : g.ne.includes(q) ? 1 : cj && g.nz && subseq(q, g.nz) ? 2 : -1;
    if (exact >= 0) hits.push([exact, g]);
    if (hits.length >= 200) break;
  }
  hits.sort((a, b) => a[0] - b[0] || a[1].rank - b[1].rank);
  const L = hits.slice(0, 25).map(([, g]) => g);
  if (!L.length) return {html:"", n:0};
  wantThumbs(L.map(g => g.id));
  return {n:hits.length, html:`<li class="sec">BGG 上的遊戲${hits.length > L.length ? `（先列前 ${L.length} 款，打更完整的名字可以縮小範圍）` : ""}</li>` + L.map(g => { const zh = zhPick(g.zs);
    // 是靠別的中文名對到的（例如《星球大戰：叛亂》又叫「起義軍」），就把那個名字也列出來
    const aka = cj ? (g.zs ? g.zs.split("|") : []).map(toTrad).find(v => v !== zh && (normQ(v).includes(q) || subseq(q, normQ(v)))) : "";
    return `<li><button type="button" data-bgg="${g.id}">${coverHTML({id:"bgg-" + g.id, zh:zh || g.en, cover:THUMB[g.id] || ""}, "sm")}<span><b>${esc(zh || g.en)}</b><small>${esc([aka ? `又名「${aka}」` : "", zh ? g.en : "", g.year || "", "BGG 第 " + g.rank.toLocaleString("en-US") + " 名"].filter(Boolean).join(" · "))}</small></span><em class="have">BGG</em></button></li>`; }).join("")};
}
// 搜尋結果的縮圖：前 2000 名的詳細資料裡有，讀完那幾片再重畫一次（讀過的會記住）
const THUMB = {};
function wantThumbs(ids){
  const need = ids.filter(id => !(id in THUMB)); if (!need.length) return;
  need.forEach(id => { THUMB[id] = ""; });
  Promise.all(need.map(id => loadShard(id).then(d => { if (d && d.img) THUMB[id] = d.img; return !!(d && d.img); })))
    .then(got => { if (got.some(Boolean) && add.open) renderAdd(); });
}
async function pickBGG(bid){
  const id = "bgg-" + bid; add.close();
  if (mine[id] || shared[id]) return openGame(id);
  const row = (IDX || []).find(g => g.id === bid) || {}, d = await loadShard(bid), b = (d && d.b) || [];
  if (d) BX[id] = d;
  const zh = (d && d.z) || zhPick(row.zs) || (d && d.n) || row.en || "";
  const en = (d && d.n) || row.en || "", p = (d && d.p) || [];
  pendingBGG = {id, meta:{bggId:bid, cover:(d && d.img) || "", best:b[0] || null, best2:b.length > 1 ? b[b.length - 1] : null, src:"custom", ...(d && d.r ? {bggRating:d.r, bggRank:d.k || 0} : {})}};
  openEd(id, {zh, en, year:(d && d.y) || row.year || "", pmin:p[0] || "", pmax:p[1] || "", time:(d && d.t) || "", wt:(d && d.w) || "", tags:[]});
}
function renderAdd(){
  const raw = $("#a-q").value.trim(), t = raw.toLowerCase(), mt = x => !t || (x.zh||"").toLowerCase().includes(t) || (x.en||"").toLowerCase().includes(t);
  const lib = libItems().filter(c => !mine[c.id] && mt(c) && matchF(c, lfl));
  $("#libChips").innerHTML = chipsHTML(lfl); $("#libFltN").textContent = fCount(lfl) || "";
  const rk = c => (BGG[c.id] && BGG[c.id][2]) || 1e9;
  lib.sort((a,b) => (((COMM[b.id] && COMM[b.id].n) || 0) - ((COMM[a.id] && COMM[a.id].n) || 0)) || rk(a) - rk(b));
  const fOn = fCount(lfl) > 0, mineHit = t ? all().filter(g => mt(g) && matchF(g, lfl)).slice(0,5) : [], cat = lib.slice(0, t || fOn ? 60 : 80);
  const info = c => [c.en && c.en !== c.zh ? c.en : "", c.year || "", players(c), BGG[c.id] ? "BGG " + BGG[c.id][1].toFixed(1) : "", commLine(c.id)].filter(Boolean).join(" · ");
  let h = mineHit.map(g => `<li><button type="button" data-open="${esc(g.id)}">${coverHTML(g, "sm")}<span><b>${esc(g.zh)}</b><small>${esc(sub(g))}</small></span><em class="have">已在記錄裡</em></button></li>`).join("");
  h += cat.map(c => `<li><button type="button" data-pick="${esc(c.id)}">${coverHTML(c.cover ? c : Object.assign({}, c, {cover:bxCover(c.id)}), "sm")}<span><b>${esc(c.zh)}</b><small>${esc(info(c))}</small></span></button></li>`).join("");
  $("#addCustom").innerHTML = raw ? `<b>找不到「${esc(raw)}」？</b>自己新增這款遊戲` : "<b>BGG 上找不到？</b>自己新增一款遊戲";
  const bg = fOn ? {html:"", n:0} : bggRows(raw); h += bg.html;   // 有篩選時不列 BGG（BGG 的遊戲沒有中文類型可以篩）
  $("#a-res").innerHTML = h || '<li class="none">遊戲庫的都加過了。</li>';
  $("#a-hd").textContent = t || fOn ? `符合的遊戲 ${lib.length + bg.n} 款` : "遊戲庫（朋友評過的排前面，其餘照 BGG 排名）";
}
function openAdd(t){ $("#a-q").value = t || ""; renderAdd(); add.showModal(); $("#a-q").focus(); loadIndex(); }
$("#a-q").addEventListener("input", renderAdd);
function libRows(){ const t = $("#a-q").value.trim().toLowerCase(); return libItems().filter(c => !mine[c.id] && (!t || (c.zh||"").toLowerCase().includes(t) || (c.en||"").toLowerCase().includes(t)) && matchF(c, lfl)); }
$("#libFltBtn").addEventListener("click", () => openFilter("lib"));
$("#libChips").addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (b) { removeChip(lfl, b); renderAdd(); } });
$("#a-res").addEventListener("click", e => { const b = e.target.closest("[data-bgg]"); if (b) { e.stopPropagation(); pickBGG(+b.dataset.bgg); } });
$("#addCustom").addEventListener("click", () => { const raw = $("#a-q").value.trim(); add.close(); openEd("c-" + Date.now().toString(36) + Math.random().toString(36).slice(2,5), {zh:raw}); if (!raw) $("#f-zh").focus(); });
$("#addBtn").addEventListener("click", () => openAdd(""));

/* ---------- stars ---------- */
function setRate(s, v){
  const k = s.dataset.rate;
  if (k === "__ed") { edRate = v || null; paintRate(); return; }
  const g = mine[k]; if (!g || !v) return;
  put(k, Object.assign({}, g, {rating:v, played:true, plays:g.plays || 1, upd:Date.now()})).then(r => { if (r === "ok") toast(`「${g.zh}」${v} 分，已存到雲端`, "復原", () => put(k, g)); });
}
const rateAt = (s, x) => { const r = s.getBoundingClientRect(); return Math.min(5, Math.max(.5, Math.ceil((x - r.left) / r.width * 10) / 2)); };
document.addEventListener("pointermove", e => { const s = e.target.closest && e.target.closest("[data-rate]"); if (s && e.pointerType === "mouse") s.style.setProperty("--p", rateAt(s, e.clientX)/5*100+"%"); });
document.addEventListener("pointerout", e => { const s = e.target.closest && e.target.closest("[data-rate]"); if (s && !s.contains(e.relatedTarget)) s.style.setProperty("--p", (Number(s.dataset.pv || s.getAttribute("aria-valuenow")) || 0)/5*100+"%"); });
document.addEventListener("keydown", e => {
  const s = e.target.closest && e.target.closest("[data-rate]"); if (!s) return;
  let v = Number(s.dataset.pv || s.getAttribute("aria-valuenow")) || 0; const inEd = s.dataset.rate === "__ed";
  if (e.key === "ArrowRight" || e.key === "ArrowUp") v = Math.min(5, v + .5);
  else if (e.key === "ArrowLeft" || e.key === "ArrowDown") v = Math.max(.5, v - .5);
  else if (e.key === "Enter" && !inEd && s.dataset.pv) { e.preventDefault(); setRate(s, v); return; }
  else if (inEd && (e.key === "Delete" || e.key === "Backspace")) v = 0; else return;
  e.preventDefault();
  if (inEd) setRate(s, v); else { s.dataset.pv = v; s.setAttribute("aria-valuetext", v + " 分，按 Enter 確定"); s.style.setProperty("--p", v/5*100+"%"); }
});

/* ---------- clicks ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest ? e.target : null; if (!el) return;
  const s = el.closest("[data-rate]"); if (s) { setRate(s, rateAt(s, e.clientX)); return; }
  const tg = el.closest("[data-tag]"); if (tg) { const t = tg.dataset.tag; edTags = edTags.includes(t) ? edTags.filter(x => x !== t) : [...edTags, t]; tg.setAttribute("aria-pressed", edTags.includes(t)); return; }
  const o = el.closest("[data-open]"); if (o) { if (add.open) add.close(); openEd(o.dataset.open); return; }
  const gm = el.closest("[data-game]"); if (gm) { openGame(gm.dataset.game); return; }
  const p = el.closest("[data-pick]"); if (p) { const c = libItems().find(x => x.id === p.dataset.pick); if (c) { add.close(); openGame(c.id); } return; }
  const ad = el.closest("[data-add]"); if (ad) { openAdd(ad.dataset.add); return; }
  const x = el.closest("[data-close]"); if (x) { x.closest("dialog").close(); return; }
  if (el.tagName === "DIALOG") el.close();
});
$("#q").addEventListener("input", () => { if (view === "home") { if ($("#q").value.trim()) location.hash = "all"; } else if (view === "friends") renderFriends(); else if (view === "places") renderPlaces(); else renderList(); });

/* ---------- account ---------- */
$("#meBtn").addEventListener("click", () => { $("#ac-name").value = myName(); $("#ac-email").textContent = me.email + (isAdmin(me.uid) ? "・管理者" : ""); $("#ac-uid").textContent = me.uid; acct.showModal(); });
$("#ac-save").addEventListener("click", async () => {
  const n = $("#ac-name").value.trim().slice(0,20); if (!n) return;
  try { await api.saveProfile(me.uid, profileDoc({name:n})); toast("暱稱已更新"); acct.close(); }
  catch (e) { toast("暱稱沒有更新成功，請再試一次"); }
});
$("#ac-uidcp").addEventListener("click", async () => { try { await navigator.clipboard.writeText(me.uid); toast("已複製使用者 ID"); } catch (e) { const r = document.createRange(); r.selectNodeContents($("#ac-uid")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } });
$("#ac-out").addEventListener("click", async () => { acct.close(); await api.signOut(); });

/* ---------- meeple colour ---------- */
function profileDoc(ch){
  const p = profiles[me.uid] || {}, o = {name:p.name || myName(), created:p.created || Date.now(), upd:Date.now()};
  const c = okColor(p.color); if (c) o.color = c;
  return Object.assign(o, ch);
}
function setMp(c){
  c = okColor(c) || MP0; document.documentElement.style.setProperty("--mp", c);
  if (window.bgbIcon) window.bgbIcon(c);
  const mi = $("#meI"); mi.style.background = c; mi.style.color = inkOn(c);
  document.querySelectorAll("#ac-sw button").forEach(b => b.setAttribute("aria-pressed", b.dataset.c === c));
}
function myColor(){ let l = ""; try { l = localStorage.getItem(MPKEY) || ""; } catch (e) {} return okColor(me && profiles[me.uid] && profiles[me.uid].color) || okColor(l) || MP0; }
$("#ac-sw").innerHTML = MPS.map(([n, c]) => `<button type="button" data-c="${c}" aria-pressed="false" style="--mp:${c}"><svg viewBox="0 0 40 40" aria-hidden="true"><use href="#meeple"/></svg>${n}</button>`).join("");
async function saveColor(c){
  c = okColor(c); if (!c || !me) return;
  setMp(c); try { localStorage.setItem(MPKEY, c); } catch (e) {}
  try { await api.saveProfile(me.uid, profileDoc({color:c})); }
  catch (e) { console.error(e); toast("顏色沒有存到雲端，請確認資料庫規則已經更新"); }
}
$("#ac-sw").addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (b) saveColor(b.dataset.c); });
$("#mpBtn").addEventListener("click", () => { if (!me) return; $("#meBtn").click(); setTimeout(() => $("#ac-mp").scrollIntoView({block:"start"}), 50); });

/* ---------- sign in ---------- */
const AERR = {"auth/popup-closed-by-user":"","auth/cancelled-popup-request":"","auth/user-cancelled":"",
  "auth/unauthorized-domain":"這個網址還沒加進 Firebase 的「授權網域」，請找網站管理者",
  "auth/operation-not-allowed":"Firebase 還沒開啟 Google 登入，請找網站管理者",
  "auth/network-request-failed":"連不上網路，請檢查連線後再試一次",
  "auth/web-storage-unsupported":"這個瀏覽器關掉了網站資料，請改用 Safari 或 Chrome",
  "auth/too-many-requests":"嘗試太多次，請稍後再試",
  "bgb/use-browser":"",
  "auth/account-exists-with-different-credential":"這個 Email 之前用別的方式註冊過，請找網站管理者"};
const aerr = e => { const c = e && e.code; return c in AERR ? AERR[c] : "登入沒有成功（" + (c || "unknown") + "），請再試一次"; };
function copyUrl(){ const u = location.origin + location.pathname; (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(() => toast("網址已複製，貼到 Safari 開啟")).catch(() => toast(u)); }
$("#au-inapp").addEventListener("click", e => { if (e.target.closest("#au-copy, #au-copy2")) copyUrl(); });
$("#au-google").addEventListener("click", async () => {
  const er = $("#au-err"), go = $("#au-google"); er.textContent = ""; go.disabled = true;
  try { await api.signInGoogle(); } catch (x) { console.error(x); er.textContent = aerr(x); if (x && x.code === "bgb/use-browser") $("#au-inapp").hidden = false; }
  go.disabled = false;
});
let madeProfile = false;
function ensureProfile(){
  if (!me || madeProfile || profiles[me.uid]) return;
  madeProfile = true;
  const nm = (me.name || (me.email ? me.email.split("@")[0] : "") || "玩家").trim().slice(0, 20) || "玩家";
  const lc = (() => { try { return okColor(localStorage.getItem(MPKEY)); } catch (e) { return ""; } })();
  api.saveProfile(me.uid, Object.assign({name:nm, created:Date.now(), upd:Date.now()}, lc ? {color:lc} : {}))
    .then(() => toast(`暱稱先用「${nm}」，點右上角頭像可以修改`))
    .catch(e => { console.error(e); madeProfile = false; });
}

/* ---------- session ---------- */
function signedOut(){
  subs.forEach(u => { try { u(); } catch (e) {} }); subs = [];
  setMp(MP0); $("#mpBtn").disabled = true;
  me = null; madeProfile = false; mine = {}; SHELF = {played:[], want:[]}; arr = null; reviews = {}; profiles = {}; shared = {}; COMM = {}; ready = {mine:false, rev:false}; online = false;
  document.querySelectorAll(".in-only").forEach(x => { x.hidden = true; });
  $("#authBand").hidden = false; $("#shelfBand").hidden = true; $("#view").innerHTML = ""; warn(""); setMode();
  renderDemo();
}
function signedIn(u){
  me = u;
  document.querySelectorAll(".in-only").forEach(x => { x.hidden = false; });
  $("#authBand").hidden = true;
  const err = e => { console.error(e); warn("讀不到雲端資料（" + ((e && e.code) || "unknown") + "）。" + (e && e.code === "permission-denied" ? "資料庫規則可能還沒發布，請到 Firebase → Firestore Database →「規則」貼上最新版並發布。" : "請重新整理頁面，一直這樣的話截圖給網站管理者。")); };
  subs.push(api.watchMine(u.uid, (o, cache) => { const n = {}; for (const k in o) if (okId(k)) n[k] = norm(o[k]); mine = n; const sh = o.__shelf || {}; SHELF = {played:ids0(sh.played), want:ids0(sh.want)}; ready.mine = true; online = !cache; refresh(); }, err));
  subs.push(api.watchReviews(o => { const n = {}; for (const k in o) n[k] = normRev(o[k]); reviews = n; ready.rev = true; buildComm(); refresh(); }, err));
  subs.push(api.watchProfiles(o => { const n = {}; for (const k in o) n[k] = {name:s0(o[k] && o[k].name, 20), created:numv(o[k] && o[k].created) || 0, color:okColor(o[k] && o[k].color)}; profiles = n; ensureProfile(); { const mc = me && profiles[me.uid] && profiles[me.uid].color; if (mc) try { localStorage.setItem(MPKEY, mc); } catch (e) {} } $("#meN").textContent = myName(); $("#meI").textContent = first(myName()); setMp(myColor()); refresh(); }, err));
  subs.push(api.watchGames(o => { const n = {}; for (const k in o) if (okId(k)) n[k] = normMeta(o[k]); shared = n; }, err));
  $("#meN").textContent = myName(); $("#meI").textContent = first(myName()); setMp(myColor()); $("#mpBtn").disabled = false;
  route();
}

window.addEventListener("hashchange", route);
function showErr(msg, src, line){ const t = $("#errbar") || Object.assign(document.body.appendChild(document.createElement("div")), {id:"errbar"}); t.textContent = `出錯了（v${APP_VERSION}）：${msg}${src ? " @" + String(src).split("/").pop() + ":" + line : ""}`; t.hidden = false; };
window.addEventListener("error", e => showErr(e.message, e.filename, e.lineno));
window.addEventListener("unhandledrejection", e => showErr((e.reason && (e.reason.stack || e.reason.message)) || String(e.reason)));
loadBGG();
setMode();
{
  // In-app browsers: Google refuses sign-in there. LINE can be told to open the page in the phone's own browser.
  const ua = navigator.userAgent || "";
  if (/\bLine\//i.test(ua) && !/openExternalBrowser=1/.test(location.search)) {
    const u = new URL(location.href); u.searchParams.set("openExternalBrowser", "1"); location.replace(u.toString());
  } else if (/\bLine\/|FBAN|FBAV|Instagram|MicroMessenger|Threads/i.test(ua)) {
    $("#au-inapp").hidden = false;
  } else if (navigator.standalone === true || (/iPhone|iPad|iPod/.test(ua) && matchMedia("(display-mode: standalone)").matches)) {
    // iPhone 主畫面上的網頁 App：Google 登入會在另一個視窗完成，拿不回來（iOS 的限制），先說清楚
    $("#au-inapp").innerHTML = '從主畫面打開的網頁 App 沒辦法用 Google 登入（iPhone 的限制）。請先用 Safari 打開這個網站並登入，再從 Safari 重新「加入主畫面」；如果加入時有「以網頁 App 打開」的選項，把它關掉就能一直正常登入。<button type="button" class="lnk" id="au-copy2">複製網址</button>';
    $("#au-inapp").hidden = false;
  }
}
(async () => {
  try { api = window.BGB_MOCK ? window.BGB_MOCK : await loadFirebase(); if (window.BGB_MOCK && Array.isArray(window.BGB_MOCK.admins)) ADMINS = window.BGB_MOCK.admins; }
  catch (e) {
    console.error(e);
    $("#authBand").hidden = false;
    warn(e && e.code === "no-config" ? "網站還沒接上 Firebase：請在 config.js 貼上 firebaseConfig。" : "載入失敗，請檢查網路後重新整理。");
    return;
  }
  if (api.redirectResult) api.redirectResult().catch(x => { console.error(x); $("#au-err").textContent = aerr(x); });
  api.onAuth(u => { if (u) { if (!me || me.uid !== u.uid) { if (me) signedOut(); signedIn(u); } } else signedOut(); });
})();
