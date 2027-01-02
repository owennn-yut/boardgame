// 桌遊吧 — personal records in users/{uid}/games, public reviews in reviews/{gameId}__{uid},
// nicknames in profiles/{uid}, games added by players in games/{gameId}.
const FB = "https://www.gstatic.com/firebasejs/10.14.1/";
// 網站版本：每次更新時跟 version.json、index.html 裡的 app.js?v= 一起改。
// 手機（尤其加到主畫面的）常會沿用暫存的舊網頁，發現有新版就自動重新載入一次。
const APP_VERSION = "178";
fetch("version.json?t=" + Date.now(), {cache:"no-store"}).then(r => r.ok ? r.json() : null).then(j => {
  if (!j || !j.v || j.v === APP_VERSION) return;
  let tried = ""; try { tried = sessionStorage.getItem("bgb-reloaded") || ""; } catch (e) {}
  if (tried === j.v) return;
  try { sessionStorage.setItem("bgb-reloaded", j.v); } catch (e) {}
  location.reload();
}).catch(() => {});

// 早期記錄用英文代號的遊戲：台灣常用的中文名、BGG 上的英文名（代號由英文名產生）。其他資料都從 BGG 抓
const CAT = [
["殖民火星","Terraforming Mars"],["蓋亞計畫","Gaia Project"],["強國爭壩","Barrage"],["工業革命：伯明翰","Brass: Birmingham"],
["天文鐘","Orloj"],["方舟動物園","Ark Nova"],["Nucleum","Nucleum"],["里斯本","Lisboa"],
["SETI","SETI: Search for Extraterrestrial Intelligence"],["奮進號：深海","Endeavor: Deep Sea"],["神秘大地","Terra Mystica"],["農家樂","Agricola"],
["奧丁的盛宴","A Feast for Odin"],["大西部之路","Great Western Trail"],["歷史巨輪","Through the Ages: A New Story of Civilization"],["電力公司","Power Grid"],
["波多黎各","Puerto Rico"],["康考迪亞","Concordia"],["勃艮第城堡","The Castles of Burgundy"],["鐮刀戰爭","Scythe"],
["茂林源記","Root"],["沙丘：帝國","Dune: Imperium"],["阿納克遺跡","Lost Ruins of Arnak"],["靈蹤島","Spirit Island"],
["幽港迷城","Gloomhaven"],["星蝕：第二黎明","Eclipse: Second Dawn for the Galaxy"],["冷戰熱鬥","Twilight Struggle"],["漢薩同盟","Hansa Teutonica"],
["石器時代","Stone Age"],["展翅翱翔","Wingspan"],["七大奇蹟","7 Wonders"],["七大奇蹟：對決","7 Wonders Duel"],
["皇輿爭霸","Dominion"],["卡坦島","CATAN"],["卡卡頌","Carcassonne"],["鐵道任務","Ticket to Ride"],
["璀璨寶石","Splendor"],["璀璨寶石：對決","Splendor Duel"],["花磚物語","Azul"],["瘟疫危機","Pandemic"],
["王國製圖師","Cartographers"],["拼布對決","Patchwork"],["失落的城市","Lost Cities"],["骰子街","Machi Koro"],
["國王骨牌","Kingdomino"],["迴轉壽司","Sushi Go!"],["富饒之城","Citadels"],["政變","Coup"],
["情書","Love Letter"],["花火","Hanabi"],["船員","The Crew: The Quest for Planet Nine"],["機密代號","Codenames"],
["截碼戰","Decrypto"],["阿瓦隆","The Resistance: Avalon"],["一夜終極狼人","One Night Ultimate Werewolf"],["妙語說書人","Dixit"],
["矮人礦坑","Saboteur"],["印加寶藏","Incan Gold"],["誰是牛頭王","6 nimmt!"],["德國心臟病","Halli Galli"],
["達文西密碼","Coda"],["拉密","Rummikub"],["爆炸貓","Exploding Kittens"],["犯罪現場","Deception: Murder in Hong Kong"],
["妙探尋兇","Cluedo"],["奧拉帕礦井","Orapa Mine"],
["奧拉帕宇宙","Orapa Space"],["奧拉帕221b","Orapa 221b"]];
const TAGS = ["美術精美","機制創新","主題感強","燒腦","互動激烈","重開率高","兩人好玩","派對歡樂","規則簡單","適合新手","運氣成分高","收納麻煩"];
const PAL = ["#c8402f","#2f5d8c","#3f7d4e","#cf8a1c","#6b4a8f","#1f7a7a","#a3432f","#2f6a5a","#b5662a","#24446b","#8a2f4f","#5b6b2a"];
const VIEWS = {home:"總覽",all:"全部",played:"玩過",wantplay:"想玩",again:"想再玩",meet:"聚會",owned:"已購",wish:"想買",places:"地點",friends:"朋友",tools:"幫手",tier:"排名圖",fshelf:"書櫃",browse:"逛遊戲"};
// 上方分類：遊玩（玩過／想玩／想再玩／聚會）和收藏（已購／想買）各合成一個，點進去再分
const TOP = [["home","總覽"],["all","全部"],["play","遊玩",["played","wantplay","again","meet"]],["coll","收藏",["owned","wish"]],["places","地點"],["friends","朋友"],["tools","幫手"]];
const GROUP = {played:"play", wantplay:"play", again:"play", meet:"play", owned:"coll", wish:"coll"};
// 不在上方分類列的頁面：亮起哪個分類（逛遊戲的入口是上方的「逛遊戲」按鈕，不亮分類）
const PARENT = {tier:"tools", fshelf:"friends"};
const lastSub = {play:"played", coll:"owned"};
const SORTS = {rate:"評分高到低",rateUp:"評分低到高",upd:"最近更新",name:"名稱",wt:"重度",price:"價格／預算",comm:"大家的評分"};
const EXTRA = {played:{last:"最近遊玩"},again:{last:"最近遊玩"},owned:{bought:"購買日期"},wish:{prio:"優先度"}};
const DEF = {all:"upd",played:"rate",wantplay:"comm",again:"rate",owned:"bought",wish:"prio"};

const $ = s => document.querySelector(s);
// 使用說明（登入前後都能開）
document.addEventListener("click", e => {
  const h = e.target.closest("[data-help]"); if (h) { const d = $("#help"), a = $("#acct"); if (a && a.open) a.close(); d.showModal(); d.querySelector(".db").scrollTop = 0; d.scrollTop = 0;
    const t = h.dataset.help && document.getElementById(h.dataset.help); if (t) requestAnimationFrame(() => t.scrollIntoView({block:"start"})); return; }   // data-help="h-shelf"：直接跳到那一段
  const g = e.target.closest("[data-goto]"); if (g) { const t = document.getElementById(g.dataset.goto); if (t) t.scrollIntoView({behavior:"smooth", block:"start"}); }
});
const MPS = [["紅","#d63a2a"],["藍","#2f6fd0"],["綠","#2f9a4a"],["黃","#f2c21b"],["紫","#7b4bb8"],["橘","#ee7a1f"],["粉","#e85d9a"],["青","#1fa5a0"],["黑","#2b2b2e"],["白","#f4f1ea"]];
const MP0 = "#d63a2a", MPKEY = "bgb-meeple";
const okColor = c => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c) ? c.toLowerCase() : "";
// BGA 個人頁：boardgamearena.com/player?id=數字。bgaIdFrom：空白回 ""、看不懂回 null
const okBgaId = x => typeof x === "string" && /^\d{1,12}$/.test(x) ? x : "";
const bgaURL = id => "https://boardgamearena.com/player?id=" + id;
function bgaIdFrom(s){ s = String(s || "").trim(); if (!s) return ""; if (/^\d{1,12}$/.test(s)) return s;
  const m = s.match(/boardgamearena\.com\/player\/?\?(?:[^#\s]*&)?id=(\d{1,12})(?!\d)/i); return m ? m[1] : null; }
async function copyText(t){
  try { await navigator.clipboard.writeText(t); return true; }
  catch (e) { const a = document.createElement("textarea"); a.value = t; a.setAttribute("readonly", ""); a.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
    document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length); let ok = false; try { ok = document.execCommand("copy"); } catch (x) {} a.remove(); return ok; }
}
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
// 場數：一筆遊玩算一場，沒有另外填的場數（v167 使用者要拿掉；以前一筆填好幾場、填 n 的，讀進來就當一場，見 log0）
const pc = g => g.played ? Math.max(1, g.plays || 0) : 0;
// 總數一律用「款」，哪裡都不寫這款玩過幾場：以前玩過幾場不可考，加起來不準（v169 清單卡片、v171 遊戲頁和地點分頁，使用者要拿掉）。
// 聚會裡同一款當天記了兩筆以上才寫「N 場」，那是一筆一筆記的，不是推算的
const okId = id => typeof id === "string" && /^[A-Za-z0-9_\-~:@+][A-Za-z0-9_\-.~:@+]{0,119}$/.test(id) && !id.includes("__");
const catalog = CAT.map(r => ({id:slug(r[1]), zh:r[0], en:r[1]}));
const CATI = Object.fromEntries(catalog.map(c => [c.id, c]));
// 這些代號對應的 BGG 編號：[BGG 編號, 平均評分, 排名（0＝未排名）, 評分人數]，後三個是還沒讀到 data/bgg.json 時先用的
let BGG_DATE = "2026/12/7";
const BGG = {"terraforming-mars":[167791, 8.33, 9, 116147],"gaia-project":[220308, 8.35, 13, 32182],"barrage":[251247, 8.13, 38, 22618],"brass-birmingham":[224517, 8.56, 1, 61369],"orloj":[429405, 7.93, 878, 2621],"ark-nova":[342942, 8.54, 2, 64425],"nucleum":[396790, 8.11, 128, 9346],"lisboa":[161533, 8.16, 71, 13276],"seti-search-for-extraterrestrial-intelligence":[418059, 8.41, 14, 23568],"endeavor-deep-sea":[367966, 8.2, 62, 12527],"terra-mystica":[120677, 8.03, 36, 51649],"agricola":[31260, 7.85, 66, 77607],"a-feast-for-odin":[177736, 8.16, 26, 34589],"great-western-trail":[193738, 8.14, 21, 44363],"through-the-ages-a-new-story-of-civilization":[182028, 8.24, 19, 35395],"power-grid":[2651, 7.8, 76, 70466],"puerto-rico":[3076, 7.9, 58, 75078],"concordia":[124361, 8.07, 30, 46878],"the-castles-of-burgundy":[84876, 8.16, 17, 71198],"scythe":[169786, 8.09, 27, 95410],"root":[237182, 8.07, 34, 67294],"dune-imperium":[316554, 8.41, 6, 60752],"lost-ruins-of-arnak":[312484, 8.09, 29, 59909],"spirit-island":[162886, 8.34, 11, 65723],"gloomhaven":[174430, 8.53, 4, 68095],"eclipse-second-dawn-for-the-galaxy":[246900, 8.38, 23, 18180],"twilight-struggle":[12333, 8.22, 16, 52715],"hansa-teutonica":[43015, 7.76, 146, 17753],"stone-age":[34635, 7.51, 191, 56547],"wingspan":[266192, 7.99, 40, 117124],"7-wonders":[68448, 7.66, 118, 114459],"7-wonders-duel":[173346, 8.07, 24, 111709],"dominion":[36218, 7.6, 147, 97947],"catan":[13, 7.09, 623, 145850],"carcassonne":[822, 7.42, 240, 142730],"ticket-to-ride":[9209, 7.38, 264, 100269],"splendor":[148228, 7.42, 245, 92505],"splendor-duel":[364073, 7.88, 110, 21268],"azul":[230802, 7.71, 101, 112550],"pandemic":[30549, 7.51, 176, 137138],"cartographers":[263918, 7.54, 187, 37466],"patchwork":[163412, 7.57, 150, 75638],"lost-cities":[50, 7.26, 351, 51921],"machi-koro":[143884, 6.59, 1419, 36477],"kingdomino":[204583, 7.29, 337, 54204],"sushi-go":[133473, 6.98, 667, 53636],"citadels":[478, 7.05, 594, 57683],"coup":[131357, 6.97, 729, 53488],"love-letter":[129622, 7.23, 377, 72699],"hanabi":[98778, 7.03, 606, 53519],"the-crew-the-quest-for-planet-nine":[284083, 7.74, 98, 49950],"codenames":[178900, 7.52, 162, 106749],"decrypto":[225694, 7.76, 116, 28575],"the-resistance-avalon":[128882, 7.49, 241, 37329],"one-night-ultimate-werewolf":[147949, 7.03, 698, 31627],"dixit":[39856, 7.18, 444, 72758],"saboteur":[9220, 6.54, 1583, 37224],"incan-gold":[15512, 6.85, 909, 24823],"6-nimmt":[432, 6.99, 672, 33444],"halli-galli":[2944, 5.8, 8129, 3828],"coda":[8946, 6.13, 5102, 2366],"rummikub":[811, 6.54, 1741, 22776],"exploding-kittens":[172225, 6.07, 4077, 43225],"deception-murder-in-hong-kong":[156129, 7.41, 303, 25698],"cluedo":[1294, 5.69, 11096, 22958],"orapa-mine":[424152, 7.52, 1443, 2231],"orapa-space":[448740, 7.95, 3097, 658],"orapa-221b":[482386, 0, 0, 0]};
// 早期記錄的一些遊戲用英文代號當編號（例如 terraforming-mars，見 const BGG），BGG 編號對到這些代號時沿用舊編號，大家的評分才接得上
const LEGACY = Object.fromEntries(Object.entries(BGG).map(([s, b]) => [b[0], s]));
// 管理者把朋友手動新增的遊戲（c-）連到 BGG 上的同一款：games/{c-id} 寫上 bggId，fix 裡放 "bggId" 鎖住（只有管理者能改，規則本來就擋）。
// 遊戲 ID 不變，所以大家的評分、心得、遊玩記錄一筆都不用動；遊戲資料（封面、人數、時間…）改用 BGG 的。
// C2B：c-id → BGG 編號；B2C：BGG 編號 → c-id（跟舊英文代號一樣，搜尋到 BGG 的那一款就對到這個 ID，遊戲庫裡不會重複）
// SAME：c-id → 合到的那款 c-id（管理者把朋友各自手動新增的同一款合成一款，fix 裡放 same:c-…；BGG 上沒有的也能合）
let C2B = {}, B2C = {}, SAME = {};
const linkBid = id => C2B[id] || 0;
const gidOf = bid => LEGACY[bid] || B2C[bid] || "bgg-" + bid;
const bidOf = id => BGG[id] ? BGG[id][0] : /^bgg-\d+$/.test(id) ? +id.slice(4) : (shared[id] && shared[id].bggId) || 0;
// 同一款遊戲只算一個 ID：連到 BGG 的手動新增遊戲、BGG 版本（bgg-編號）、舊英文代號，都對到 gidOf（搜尋找到的那個）。
// 例：手動「Got Five」連到 BGG 453526 後，bgg-453526 和 c-… 都算 c-…；大家的評分合在一起，每個人自己的記錄打開網站時會自動搬過去（migrateMine）
const canon = id => { id = SAME[id] || id; const b = BGG[id] || /^bgg-\d+$/.test(id) || linkBid(id) ? bidOf(id) : 0; return b ? gidOf(b) : id; };
// 讀 BGG 分片用的編號：bgg-編號，或管理者連到 BGG 的手動新增遊戲
const bxBid = id => /^bgg-\d+$/.test(id) ? +id.slice(4) : linkBid(id);
// 分片裡的一款 → BX 的格式；連到 BGG 的 c- 遊戲記下是哪個編號（_b），改連別款或取消連結時才知道要丟掉
const bxOf = (d, id, b) => { const {d:_, ...x} = d; if (/^c-/.test(id)) x._b = b; return x; };
// BGG 每週更新的資料：data/bgg.json 由 GitHub Actions 抓（BGG 規定要從伺服器呼叫並快取，token 不能放進網頁）。
// 這些遊戲除了中文名，其他資料都用這份：年份、人數、時間、重度、最佳人數（玩家投票）、類型、機制、封面、評分和排名
let BX = {}, BGG_LIVE = false;
// 從 BGG 加進來的遊戲（bgg-編號）：資料在 data/bgg-d 的分片裡。手機裡存一份（不含簡介），打開馬上有書背顏色；
// 每次打開網站再到背景重讀一次，BGG 每週更新的資料就會跟上
let BXC = {}; try { BXC = JSON.parse(localStorage.getItem("bggx.v1") || "{}") || {}; } catch (_) { BXC = {}; }
Object.assign(BX, BXC);
const BXasked = new Set();
// quiet：只是要畫封面（例如地點頁裡朋友提到、我沒記錄的遊戲），沒有資料也不登記補資料
function needBX(ids, quiet){
  const L = ids.filter(id => bxBid(id) && !BXasked.has(id)); if (!L.length) return;
  L.forEach(id => BXasked.add(id));
  Promise.all(L.map(id => { const b = bxBid(id); return loadShard(b).then(d => {
    if (!d && quiet) { BXasked.delete(id); return false; }
    if (!d) { askBGG(b).catch(() => {}); watchPending(id, b); return false; }   // 還沒有資料：請 BGG 補，補好就自動換上
    const x = bxOf(d, id, b), was = JSON.stringify(BXC[id] || null);
    BX[id] = x; BXC[id] = x;
    return JSON.stringify(x) !== was;
  }); })).then(ch => {
    if (!ch.some(Boolean)) return;
    try { localStorage.setItem("bggx.v1", JSON.stringify(BXC)); } catch (_) {}
    refresh();
  });
}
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
const WHERE = {shop:"桌遊店", home:"個人"};
// 管理者整理過的桌遊店名字（places/{id}：f＝記錄裡的寫法，t＝大家看到的名字，h＝不顯示）。
// 只換畫面上的名字，不改任何人的記錄；拿掉那筆就恢復原樣
let PL = new Map();
const shk = n => String(n || "").trim().toLowerCase();
function shopCanon(n){
  let s = String(n || "").trim(); if (!PL.size) return s;
  for (let i = 0; i < 6; i++) { const a = PL.get(shk(s)); if (!a || !a.t) break; const same = shk(a.t) === shk(s); s = a.t; if (same) break; }
  return s;
}
const shopHid = n => { const a = PL.size ? PL.get(shk(shopCanon(n))) : null; return !!(a && a.h); };
// 每次遊玩的紀錄（分數、角色、策略），只存在自己的記錄裡
const MEMO_MAX = 300;
// 屬於哪一場聚會（見「聚會」那段）：log 裡的 pt＝聚會編號
const okPt = x => typeof x === "string" && /^[a-z0-9]{6,24}$/.test(x);
function log0(a){
  if (!Array.isArray(a)) return [];
  return a.filter(x => x && typeof x === "object").map(x => ({d:/^\d{4}-\d{2}-\d{2}$/.test(x.d) ? x.d : "", w:x.w === "shop" || x.w === "home" ? x.w : "", n:s0(x.n, 40), ...(x.f ? {f:1} : {}), ...(s0(x.m, MEMO_MAX).trim() ? {m:s0(x.m, MEMO_MAX).trim()} : {}), ...(okPt(x.pt) ? {pt:x.pt} : {})}))
    .slice(0, 300);
}
// 想玩：哪裡玩得到（哪家桌遊店有、哪個朋友有），只存在自己的記錄裡
const AVW = {shop:"桌遊店", home:"朋友有"};
function avail0(a){
  if (!Array.isArray(a)) return [];
  const seen = new Set();
  return a.filter(x => x && typeof x === "object").map(x => ({w:x.w === "home" ? "home" : "shop", n:s0(x.n, 40).trim()}))
    .filter(x => { if (!x.n) return false; const k = x.w + "|" + (x.w === "home" ? x.n.replace(/家$/, "") : x.n).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 30);
}
// 個人的地點只寫人名（以前記成「伊比家」的也只顯示「伊比」），自己的是「我家」
const homeName = n => { const s = String(n || "").trim(), b = s.replace(/家$/, "").trim(); return b || s; };
const availText = x => x.w === "home" ? homeName(x.n) + "有" : shopCanon(x.n);
const placeText = x => x.w === "shop" ? (x.n ? shopCanon(x.n) || x.n : "桌遊店") : x.w === "home" ? (x.n ? (homeName(x.n) === "我" ? "我家" : homeName(x.n)) : "個人") : x.n;
function rate0(x){ let r = numv(x); if (r !== null){ r = Math.round(r*2)/2; if (r < .5 || r > 5) r = null; } return r; }
function norm(v){
  v = v && typeof v === "object" ? v : {};
  let prio = numv(v.prio); if (![1,2,3].includes(prio)) prio = 2;
  let wt = numv(v.wt); if (wt !== null && (wt < 1 || wt > 5)) wt = null;
  const log = log0(v.log);
  return {zh:s0(v.zh)||"未命名",en:s0(v.en),year:numv(v.year),pmin:numv(v.pmin),pmax:numv(v.pmax),time:numv(v.time),wt,
    tags:Array.isArray(v.tags)?v.tags.filter(t=>typeof t==="string").map(t=>t.slice(0,20)).slice(0,20):[],
    played:!!v.played,plays:v.played ? Math.max(1, log.length) : null,first:v.played && /^\d{4}-\d{2}-\d{2}$/.test(v.first) ? v.first : "",last:s0(v.last,10),want:!!v.want,rating:rate0(v.rating),note:s0(v.note,2000),
    own:v.own==="owned"||v.own==="wish"?v.own:"",price:numv(v.price),bought:s0(v.bought,10),shop:s0(v.shop,60),
    budget:numv(v.budget),prio,added:numv(v.added)||0,upd:numv(v.upd)||0,cover:validCover(v.cover),log,avail:avail0(v.avail)};
}
// 心得的時間：第一次寫下評分或心得的時候（at）；之後只是編輯就不變，不會跑到最新心得的最上面。舊資料沒有 at，用最後更新時間
const revT = r => r.at || r.upd;
function normRev(v){
  v = v && typeof v === "object" ? v : {};
  return {gameId:s0(v.gameId,120),uid:s0(v.uid,128),zh:s0(v.zh)||"未命名",en:s0(v.en),rating:rate0(v.rating),note:s0(v.note,2000),
    tags:Array.isArray(v.tags)?v.tags.filter(t=>typeof t==="string").slice(0,20):[],played:!!v.played,want:!!v.want,upd:numv(v.upd)||0,at:numv(v.at)||0,
    shops:Array.isArray(v.shops)?v.shops.filter(x=>x&&typeof x.n==="string"&&x.n.trim()).map(x=>({n:x.n.trim().slice(0,40)})).slice(0,30):[],
    own:v.own === true,
    has:Array.isArray(v.has)?v.has.filter(x=>typeof x==="string"&&x.trim()).map(x=>x.trim().slice(0,40)).slice(0,10):[]};
}
// 公開的只有桌遊店的店名；日期、誰家、玩了幾場不公開（v171 起不寫 c，舊資料的 c 不看）
function shopsOf(log){
  const m = new Map();
  for (const x of log || []) if (x.w === "shop" && (x.n || "").trim()) { const k = x.n.trim().toLowerCase(); if (!m.has(k)) m.set(k, {n:x.n.trim()}); }
  return [...m.values()].slice(0, 30);
}
// 管理者可以固定的欄位（BGG 的遊戲）：寫在 fix 裡的就用 games/{id} 裡的值，不用 BGG 的
const FIXABLE = ["year", "pmin", "pmax", "best", "best2", "time", "wt", "cats", "mechs", "cover", "desc"];
// fix 裡另外放的管理者標記（規則一樣只讓管理者改）：bggId＝手動新增的遊戲連到 BGG（鎖住連結）、nobgg＝管理者找過了，BGG 上沒有
const FLAGS = ["bggId", "nobgg"];
// same:c-…＝兩個朋友各自手動新增了同一款，管理者把這款合到另一款手動新增的遊戲（見 SAME）
const SAMEK = /^same:c-[A-Za-z0-9_\-.~:@+]{1,118}$/;
const noBGG = id => !!(shared[id] && (shared[id].fix || []).includes("nobgg"));
function normMeta(v){
  const n = norm(v), list = a => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === "string" && x).map(x => x.slice(0, 12)))].slice(0, 30) : [];
  let best = numv(v && v.best), best2 = numv(v && v.best2); if (best === null && best2 !== null) [best, best2] = [best2, null];
  if (best !== null && (best < 1 || best > 100)) best = null; if (best === null || best2 === null || best2 <= best || best2 > 100) best2 = null;
  return {zh:n.zh,en:n.en,year:n.year,pmin:n.pmin,pmax:n.pmax,best,best2,time:n.time,wt:n.wt,cats:list(v && v.cats),mechs:list(v && v.mechs),cover:validCover(v && v.cover),desc:s0(v && v.desc,300).trim(),fix:Array.isArray(v && v.fix) ? [...new Set(v.fix.filter(k => FIXABLE.includes(k) || FLAGS.includes(k) || SAMEK.test(k)))] : [],bggId:(() => { const b = numv(v && v.bggId); return b && b > 0 && b < 1e7 ? Math.round(b) : null; })(),by:s0(v&&v.by,128),eby:s0(v&&v.eby,128),eupd:numv(v&&v.eupd)||0};
}

/* ---------- state ---------- */
let api = null, me = null, mine = {}, reviews = {}, profiles = {}, shared = {}, COMM = {}, REV1 = [];     // REV1：同一款（canon）每人只留最近改的那則
let ready = {mine:false, rev:false}, online = false, view = "home", fl = {}, tt = null, subs = [];
const CORE = ["zh","en","year","pmin","pmax","time","wt"];
function core(id){ const s = CATI[id] || shared[id] || /^bgg-/.test(id) ? introFor(id) : null; const o = {}; if (s) CORE.forEach(k => { if (s[k] != null && s[k] !== "") o[k] = s[k]; }); return o; }
const all = () => Object.keys(mine).map(id => { const o = Object.assign({id}, mine[id], core(id)); if (!o.cover && linkBid(id)) o.cover = (introFor(id) || {}).cover || ""; if (!o.cover && shared[id] && shared[id].cover) o.cover = shared[id].cover; if (!o.cover) o.cover = bxCover(id); return o; });
// BGG 的類型、機制是英文，這裡只把 BGG 的分類名稱翻成中文；每款有哪些類型、機制都照 BGG
const TZ = {
  // 類型
  "Abstract Strategy":"抽象策略","Action / Dexterity":"手眼協調","Adventure":"冒險","Age of Reason":"理性時代","American Civil War":"美國南北戰爭",
  "American Indian Wars":"美洲印第安戰爭","American Revolutionary War":"美國獨立戰爭","American West":"美國西部","Ancient":"古代","Animals":"動物",
  "Arabian":"阿拉伯","Aviation / Flight":"航空","Bluffing":"虛張聲勢","Book":"書本","Card Game":"卡牌遊戲","Children's Game":"兒童遊戲",
  "City Building":"城市建設","Civil War":"內戰","Civilization":"文明","Collectible Components":"收集型配件","Comic Book / Strip":"漫畫",
  "Deduction":"推理","Dice":"骰子","Economic":"經濟","Educational":"教育","Electronic":"電子","Environmental":"環境","Expansion for Base-game":"擴充","Third-party Expansion":"第三方擴充",
  "Exploration":"探險","Fan Expansion":"玩家自製擴充","Fantasy":"奇幻","Farming":"農業","Fighting":"戰鬥","Game System":"遊戲系統","Horror":"恐怖",
  "Humor":"幽默","Industry / Manufacturing":"工業／製造","Korean War":"韓戰","Mafia":"黑幫","Math":"數學","Mature / Adult":"成人","Maze":"迷宮",
  "Medical":"醫療","Medieval":"中世紀","Memory":"記憶","Miniatures":"模型","Modern Warfare":"現代戰爭","Movies / TV / Radio theme":"影視改編",
  "Murder / Mystery":"懸疑","Music":"音樂","Mythology":"神話","Napoleonic":"拿破崙時代","Nautical":"航海","Negotiation":"談判","Novel-based":"小說改編",
  "Number":"數字","Party Game":"派對遊戲","Pike and Shot":"長矛火槍時代","Pirates":"海盜","Political":"政治","Post-Napoleonic":"後拿破崙時代",
  "Prehistoric":"史前","Print & Play":"自印遊戲","Puzzle":"解謎","Racing":"競速","Real-time":"即時反應","Religious":"宗教","Renaissance":"文藝復興",
  "Science Fiction":"科幻","Space Exploration":"太空探索","Spies/Secret Agents":"間諜","Spies / Secret Agents":"間諜","Sports":"運動","Territory Building":"領土擴張","Trains":"火車",
  "Transportation":"交通運輸","Travel":"旅行","Trivia":"益智問答","Video Game Theme":"電玩改編","Vietnam War":"越戰","Wargame":"戰爭","Word Game":"文字遊戲",
  "World War I":"一次大戰","World War II":"二次大戰","Zombies":"殭屍",
  // 機制
  "Acting":"表演","Action Drafting":"行動選擇","Action Points":"行動點數","Action Queue":"行動佇列","Action Retrieval":"行動回收","Action Timer":"行動計時",
  "Action/Event":"行動或事件","Action / Event":"行動或事件","Advantage Token":"優勢標記","Alliances":"結盟","Area Majority / Influence":"區域控制","Area Movement":"區域移動",
  "Area-Impulse":"區域脈衝","Auction Compensation":"拍賣補償","Auction: Dexterity":"手速拍賣","Auction: Dutch":"荷蘭式拍賣","Auction: Dutch Priority":"荷蘭式優先拍賣",
  "Auction: English":"英式拍賣","Auction: Fixed Placement":"固定順位拍賣","Auction: Multiple Lot":"多標的拍賣","Auction: Once Around":"一輪拍賣",
  "Auction: Sealed Bid":"密封競標","Auction: Turn Order Until Pass":"輪流加價拍賣","Auction/Bidding":"拍賣競標","Auction / Bidding":"拍賣競標","Automatic Resource Growth":"資源自動成長",
  "Betting and Bluffing":"下注唬牌","Bias":"偏向","Bids As Wagers":"出價當賭注","Bingo":"賓果","Bribery":"賄賂","Campaign / Battle Card Driven":"卡牌驅動",
  "Card Play Conflict Resolution":"出牌決勝","Catch the Leader":"壓制領先者","Chaining":"連鎖","Chit-Pull System":"抽籤系統","Closed Drafting":"輪抽",
  "Closed Economy Auction":"封閉經濟拍賣","Command Cards":"指令卡","Commodity Speculation":"商品投機","Communication Limits":"溝通限制","Connections":"連線",
  "Constrained Bidding":"限制出價","Contracts":"合約訂單","Cooperative Game":"合作","Crayon Rail System":"畫線鐵路","Critical Hits and Failures":"大成功大失敗",
  "Cube Tower":"方塊塔","Deck Construction":"賽前組牌","Deck, Bag, and Pool Building":"牌庫構築","Delayed Purchase":"延遲購買","Dice Rolling":"擲骰",
  "Die Icon Resolution":"骰面圖示判定","Different Dice Movement":"多種骰子移動","Drawing":"繪畫","Elapsed Real Time Ending":"時間到就結束","Enclosure":"圈地",
  "End Game Bonuses":"終局獎勵","Events":"事件","Finale Ending":"終局決戰","Flicking":"彈指","Follow":"跟隨行動","Force Commitment":"兵力投入",
  "Grid Coverage":"格子覆蓋","Grid Movement":"格子移動","Hand Management":"手牌管理","Hexagon Grid":"六角格","Hidden Movement":"隱藏移動",
  "Hidden Roles":"隱藏身分","Hidden Victory Points":"隱藏分數","Highest-Lowest Scoring":"最高最低計分","Hot Potato":"燙手山芋","I Cut, You Choose":"我分你選",
  "Impulse Movement":"脈衝移動","Income":"收入","Increase Value of Unchosen Resources":"沒人選的會增值","Induction":"歸納推理","Interrupts":"插斷",
  "Investment":"投資","Kill Steal":"搶擊殺","King of the Hill":"佔山頭","Ladder Climbing":"比大小出牌","Layering":"疊放","Legacy Game":"傳承",
  "Line Drawing":"畫線","Line of Sight":"視線","Loans":"貸款","Lose a Turn":"暫停一回合","Mancala":"播棋","Map Addition":"地圖擴展",
  "Map Deformation":"地圖變形","Map Reduction":"地圖縮減","Market":"市場交易","Matching":"配對","Measurement Movement":"量尺移動",
  "Melding and Splaying":"組合展開","Minimap Resolution":"小地圖判定","Modular Board":"模組化地圖","Move Through Deck":"走完牌庫",
  "Movement Points":"移動點數","Movement Template":"移動模板","Moving Multiple Units":"多單位移動","Multi-Use Cards":"多用途卡","Multiple Maps":"多張地圖",
  "Narrative Choice / Paragraph":"劇情選擇","Neighbor Scope":"只跟鄰座互動","Network and Route Building":"網路建設","Once-Per-Game Abilities":"一次性能力",
  "Open Drafting":"公開輪選","Order Counters":"命令標記","Ownership":"所有權","Paper-and-Pencil":"紙筆","Passed Action Token":"傳遞行動標記",
  "Pattern Building":"圖案建構","Pattern Movement":"圖案移動","Pattern Recognition":"圖形辨識","Physical Removal":"實體移除","Pick-up and Deliver":"取貨送貨",
  "Pieces as Map":"配件即地圖","Player Elimination":"玩家淘汰","Player Judge":"玩家當裁判","Point to Point Movement":"點對點移動","Points to Spend":"點數分配",
  "Predictive Bid":"預測出價","Prisoner's Dilemma":"囚徒困境","Programmed Movement":"預先規劃行動","Push Your Luck":"拼運氣","Questions and Answers":"問答",
  "Race":"競賽","Random Production":"隨機產出","Ratio / Combat Results Table":"戰鬥結果表","Re-rolling and Locking":"重擲與鎖定","Real-Time":"即時反應",
  "Relative Movement":"相對移動","Resource Queue":"資源佇列","Resource to Move":"用資源移動","Rock-Paper-Scissors":"剪刀石頭布","Role Playing":"角色扮演",
  "Roles with Asymmetric Information":"不對稱資訊角色","Roll / Spin and Move":"擲骰移動","Rondel":"輪盤","Scenario / Mission / Campaign Game":"劇本戰役",
  "Score-and-Reset Game":"計分後重置","Secret Unit Deployment":"秘密部署","Selection Order Bid":"競標順位","Semi-Cooperative Game":"半合作","Set Collection":"集合收集",
  "Simulation":"模擬","Simultaneous Action Selection":"同時行動","Singing":"唱歌","Single Loser Game":"只有一個輸家","Slide/Push":"滑動推擠","Slide / Push":"滑動推擠",
  "Solo / Solitaire Game":"單人模式","Speed Matching":"快速配對","Spelling":"拼字","Square Grid":"方格","Stacking and Balancing":"堆疊平衡",
  "Stat Check Resolution":"數值檢定","Static Capture":"吃子","Stock Holding":"持股","Storytelling":"說故事","Sudden Death Ending":"提前結束條件","Tags":"標記",
  "Take That":"互相攻擊","Targeted Clues":"指定線索","Team-Based Game":"陣營對抗","Tech Trees / Tech Tracks":"科技樹","Three Dimensional Movement":"立體移動",
  "Tile Placement":"板塊放置","Track Movement":"軌道移動","Trading":"交易","Traitor Game":"叛徒","Trick-taking":"吃墩","Tug of War":"拔河",
  "Turn Order: Auction":"競標行動順序","Turn Order: Claim Action":"搶先手","Turn Order: Pass Order":"先放棄先行動","Turn Order: Progressive":"起始玩家輪替",
  "Turn Order: Random":"隨機行動順序","Turn Order: Role Order":"角色選擇","Turn Order: Stat-Based":"依數值決定順序","Turn Order: Time Track":"時間軌",
  "Variable Phase Order":"可變階段順序","Variable Player Powers":"不對稱能力","Variable Set-up":"可變配置","Victory Points as a Resource":"分數當資源",
  "Voting":"投票","Retirement":"角色退休","Ordering":"排序","Lane Battler":"分路對戰","Single Play":"一次性","Expiring Actions":"限期行動","Handicaps":"讓先手",
  "Algorithmic Resolution":"自動判定","Worker Placement":"工人放置","Worker Placement with Dice Workers":"骰子工人","Worker Placement, Different Worker Types":"多種工人","Zone of Control":"控制區"};
const tz = s => TZ[s] || s;
// 自己新增（BGG 上沒有）的遊戲：類型、機制從這些常見的挑（用的是上面同一套中文名，篩選時才會跟 BGG 的遊戲合在一起）
const PICK_CATS = ["經濟", "工業／製造", "城市建設", "文明", "領土擴張", "農業", "動物", "環境", "交通運輸", "航海", "太空探索", "科幻", "奇幻", "古代", "中世紀", "探險", "冒險", "戰鬥", "戰爭", "政治", "醫療", "恐怖", "懸疑", "推理", "解謎", "虛張聲勢", "談判", "卡牌遊戲", "派對遊戲", "文字遊戲", "數字", "抽象策略", "手眼協調", "幽默"];
const PICK_MECHS = ["工人放置", "手牌管理", "牌庫構築", "輪抽", "公開輪選", "集合收集", "圖案建構", "板塊放置", "網路建設", "區域控制", "模組化地圖", "拍賣競標", "市場交易", "合約訂單", "行動選擇", "角色選擇", "同時行動", "不對稱能力", "擲骰", "拼運氣", "吃墩", "合作", "劇本戰役", "陣營對抗", "隱藏身分", "推理", "談判", "投票", "說故事", "互相攻擊", "紙筆", "即時反應", "輪盤", "科技樹", "單人模式"];
const OLDTAG = {"變動能力":"不對稱能力"};     // 以前自訂遊戲用過、現在改名的標籤（「歷史」「引擎構築」這種 BGG 沒有的照舊顯示）
const tags0 = a => [...new Set((a || []).map(x => x in OLDTAG ? OLDTAG[x] : x).filter(Boolean))];
// 書背和小封面的顏色看類型：BGG 的類型歸到 10 個色系，數最多的那個；一樣多時，越前面的色系越優先。沒有類型的用中性的棕色
// 時代類（古代、中世紀…）多半只是背景，算半個；談判、小說改編這類不歸色系
const CAT_GROUPS = [
  ["太空科幻", "#2a4f96", ["太空探索", "科幻"]],
  ["奇幻", "#7048a0", ["奇幻", "神話", "恐怖", "殭屍"]],
  ["推理解謎", "#55555f", ["推理", "懸疑", "解謎", "間諜", "迷宮", "記憶", "黑幫"]],
  ["戰爭戰鬥", "#c0392b", ["戰爭", "戰鬥", "現代戰爭", "一次大戰", "二次大戰", "韓戰", "越戰", "內戰", "美國南北戰爭", "美國獨立戰爭", "美洲印第安戰爭", "長矛火槍時代", "拿破崙時代", "後拿破崙時代", "模型"]],
  ["自然動物", "#3f7d4e", ["農業", "動物", "環境", "醫療"]],
  ["探險航海", "#1f7a7a", ["探險", "冒險", "航海", "海盜", "旅行", "航空"]],
  ["派對社交", "#b4467a", ["派對遊戲", "虛張聲勢", "文字遊戲", "幽默", "益智問答", "手眼協調", "即時反應", "音樂", "兒童遊戲", "運動", "競速", "成人"]],
  ["歷史文明", "#8a2f4f", ["文明", "歷史", "政治", "領土擴張", "古代", "中世紀", "文藝復興", "理性時代", "美國西部", "史前", "阿拉伯", "宗教"]],
  ["經濟建設", "#b0702a", ["經濟", "工業／製造", "城市建設", "交通運輸", "火車"]],
  ["卡牌抽象", "#7a7f2a", ["卡牌遊戲", "數字", "抽象策略", "骰子", "數學"]]];
const CAT_GROUP = Object.fromEntries(CAT_GROUPS.flatMap(([label, c, L], i) => L.map(x => [x, i])));
const NO_GROUP = ["其他", "#6e5a4a"];
// 這款的類型、機制：有 BGG 資料的照 BGG（翻成中文），自己新增的遊戲用大家填的
// 機制照「常見的核心機制」排前面（PICK_MECHS 的順序），其他照 BGG 的順序
const mechRank = x => { const i = PICK_MECHS.indexOf(x); return i < 0 ? 999 : i; };
const bggTax = (id, k) => { const L = [...new Set((BX[id][k] || []).map(tz))]; return k === "m" ? L.map((x, i) => [x, i]).sort((a, b) => mechRank(a[0]) - mechRank(b[0]) || a[1] - b[1]).map(a => a[0]) : L; };
const catsFor = id => BX[id] ? bggTax(id, "c") : (!/^bgg-/.test(id) && shared[id] && tags0(shared[id].cats)) || [];
const ERA = new Set(["古代", "中世紀", "文藝復興", "理性時代", "美國西部", "史前", "拿破崙時代", "後拿破崙時代", "長矛火槍時代"]);
const groupOf = id => {
  const n = CAT_GROUPS.map(() => 0); catsFor(id).forEach(x => { if (x in CAT_GROUP) n[CAT_GROUP[x]] += ERA.has(x) ? .5 : 1; });
  const top = Math.max(...n); return top ? n.indexOf(top) : -1;
};
const bookColor = id => { const i = groupOf(id); return i < 0 ? NO_GROUP[1] : CAT_GROUPS[i][1]; };
// 使用說明「看懂書櫃」的色系表：直接用上面的 CAT_GROUPS 產生，跟書背顏色永遠一致
{ const tb = $("#h-colors"); if (tb) tb.innerHTML = [...CAT_GROUPS, [NO_GROUP[0], NO_GROUP[1], ["沒有類型，或類型都不在上面（例如只有談判、小說改編）"]]].map(([l, c, L]) => `<tr><td style="white-space:nowrap"><i class="sw" style="--c:${c}"></i>${l}</td><td>${L.join("、")}</td></tr>`).join(""); }
// 評分標準：[最低分, 顯示範圍, 區名, 意思, 顏色, 長條長度]；使用說明和評分時的提示都用這份
const RZ = [[4.5,"4.5–5.0","熱愛區","三不五時想玩","#d97706",100],[3.5,"3.5–4.0","喜歡區","很樂意教人玩","#16a34a",80],[2.5,"2.5–3.0","普通區","有人開可以玩","#9ca3af",60],[1.5,"1.5–2.0","無感區","沒事不會想玩","light-dark(#64748b,#8a9ab0)",40],[0,"0–1.0","踩雷區","給討厭的人玩","#dc2626",20]];
const zoneOf = r => r ? RZ.find(z => r >= z[0]) : null;
const rzHTML = on => RZ.map(z => { const [, n, l, d, c, w] = z; return `<li style="--c:${c}"${z === on ? ' class="on" aria-current="true"' : ""}><span class="n">${n}<em aria-hidden="true">★</em></span><b>${l}</b><small>${d}</small><span class="bar"><i style="--w:${w}%"></i></span></li>`; }).join("");
{ const ul = $("#h-rz"); if (ul) ul.innerHTML = rzHTML(null); }
// 最佳人數：BGG 玩家投票是清單（例如 [2,4]），自訂遊戲是 best～best2 的範圍
const bestsOf = t => t.bests && t.bests.length ? t.bests : t.best ? Array.from({length:(t.best2 || t.best) - t.best + 1}, (_, i) => t.best + i) : [];
const fmtBest = b => !b.length ? "" : b.length > 1 && b[b.length-1] - b[0] === b.length - 1 ? b[0] + "–" + b[b.length-1] : b.join("、");
// 從 BGG 抓的部分：年份、人數、時間、重度、最佳人數（玩家投票）、類型、機制、封面、評分和排名
function bggPart(id){
  const x = BX[id]; if (!x) return {};
  const p = x.p || [];
  return {year:x.y ?? null, pmin:p[0] ?? null, pmax:p[1] ?? null, time:x.t ?? null, wt:x.w ?? null, bests:x.b || [], cats:bggTax(id, "c"), mechs:bggTax(id, "m"),
    ...(x.img ? {cover:x.img} : {}), ...(x.r ? {bggRating:x.r, bggRank:x.k || 0, bggUsers:x.u} : {})};
}
// BGG 的遊戲：BGG 的資料，蓋上管理者固定的欄位（s.fix）；s 是 games/{id}（沒有就是 {}）
function bggView(id, s){
  const x = BX[id] || {}, c = CATI[id], fx = new Set(s.fix || []), ov = {};
  for (const k of fx) {
    if (k === "best" || k === "best2") { const b = bestsOf({best:s.best, best2:s.best2}); if (b.length) ov.bests = b; }
    else if (k === "cats" || k === "mechs") ov[k] = tags0(s[k]);
    else if (s[k] != null && s[k] !== "") ov[k] = s[k];
  }
  return Object.assign({id, zh:s.zh || (c && c.zh) || (mine[id] && mine[id].zh) || x.z || x.n || "", en:x.n || (c && c.en) || s.en || "", year:s.year, pmin:s.pmin, pmax:s.pmax, time:s.time, wt:s.wt, cover:s.cover || "", by:s.by, eby:s.eby, eupd:s.eupd},
    bggOf(id), bggPart(id), ov, {bggId:bidOf(id), src:"bgg", fix:[...fx]});
}
// 只有 BGG 的資料（不含管理者改的），編輯時拿來比較哪些欄位改過
const bggBase = id => Object.assign({year:null, pmin:null, pmax:null, time:null, wt:null, bests:[], cats:[], mechs:[], cover:""}, bggPart(id));
const amAdmin = () => !!(me && isAdmin(me.uid));
// src：bgg＝BGG 上的遊戲（中文名大家可以改，其他資料照 BGG）、custom＝大家自己新增的（資料都是大家填的）
function introFor(id){
  const s = shared[id] || {}, c = CATI[id];
  if (BGG[id] || (/^bgg-/.test(id) && (shared[id] || BX[id])) || linkBid(id)) return bggView(id, s);
  if (shared[id]) return Object.assign({id}, shared[id], {cats:tags0(shared[id].cats), mechs:tags0(shared[id].mechs), src:"custom"});
  if (c) return Object.assign({}, c, {src:"custom"});
  if (mine[id]) { const m = mine[id]; return {id, zh:m.zh, en:m.en, year:m.year, pmin:m.pmin, pmax:m.pmax, time:m.time, wt:m.wt, src:"custom", by:me && me.uid}; }
  const cm = COMM[id]; if (cm) return {id, zh:cm.zh, en:cm.en, src:"custom"};
  return null;
}
const nameOf = uid => (profiles[uid] && profiles[uid].name) || "朋友";
// 自己新增的遊戲是哪個帳號新增的：顯示那個帳號現在的暱稱（改名會跟著變）
const adderOf = id => (shared[id] && shared[id].by) || "";
const acctName = uid => !uid ? "" : me && uid === me.uid ? myName() : nameOf(uid);
const myName = () => (me && profiles[me.uid] && profiles[me.uid].name) || (me && me.email ? me.email.split("@")[0] : "我");
const loading = () => !ready.mine;

let SHOPS = new Map(), ADMINS = [];
const isAdmin = uid => !!uid && ADMINS.includes(uid);
function buildComm(){
  const m = {}, one = new Map(); SHOPS = new Map();
  // 連到 BGG 的同一款算一款；還沒打開網站的朋友可能兩邊都有記錄，每人只算最近改的那則
  for (const r of Object.values(reviews)) { if (!r.gameId) continue; const k = canon(r.gameId) + "|" + r.uid, o = one.get(k); if (!o || (r.upd || 0) > (o.upd || 0)) one.set(k, r); }
  REV1 = [...one.values()];
  for (const r of one.values()){
    const gid = canon(r.gameId);
    const g = m[gid] || (m[gid] = {id:gid,zh:r.zh,en:r.en,rs:[],played:0,want:0,again:0,list:[]});
    if (r.upd >= (g.u || 0)){ g.zh = r.zh; g.en = r.en; g.u = r.upd; }
    if (r.gameId !== gid) g.alias = true;
    if (r.rating) g.rs.push(r.rating);
    if (r.played) g.played++;
    if (wantNew(r)) g.want++; else if (wantAgain(r)) g.again++;     // want＝想玩（還沒玩過），again＝想再玩
    if (r.own) (g.owners || (g.owners = new Set())).add(r.uid);
    g.list.push(r);
    for (const x of r.shops || []) {
      const nm = shopCanon(x.n); if (shopHid(nm)) continue;
      const k = "shop|" + nm.toLowerCase();
      const gs = g.shops || (g.shops = new Map()), e = gs.get(k) || {name:nm, users:new Set()};
      e.users.add(r.uid); gs.set(k, e);
      if (me && r.uid !== me.uid) {
        const sh = SHOPS.get(k) || {k, name:nm, games:new Map(), users:new Set()};
        sh.users.add(r.uid);
        const ge = sh.games.get(gid) || {id:gid, zh:r.zh, en:r.en, users:new Set()};
        ge.users.add(r.uid); sh.games.set(gid, ge); SHOPS.set(k, sh);
      }
    }
    for (const n0 of r.has || []) {
      const n = shopCanon(n0); if (shopHid(n)) continue;
      const k = "shop|" + n.toLowerCase();
      const gs = g.shops || (g.shops = new Map()), e = gs.get(k) || {name:n, users:new Set()};
      (e.has || (e.has = new Set())).add(r.uid); gs.set(k, e);
      if (me && r.uid !== me.uid) {
        const sh = SHOPS.get(k) || {k, name:n, games:new Map(), users:new Set()};
        const ge = sh.games.get(gid) || {id:gid, zh:r.zh, en:r.en, users:new Set()};
        (ge.has || (ge.has = new Set())).add(r.uid); sh.games.set(gid, ge); SHOPS.set(k, sh);
      }
    }
  }
  // 合成一款的（連到 BGG、合到別款）：還沒搬的朋友記錄可能是另一個名字，用遊戲資料上的名字
  for (const g of Object.values(m)) if (g.alias && shared[g.id] && shared[g.id].zh) { g.zh = shared[g.id].zh; g.en = shared[g.id].en || g.en; }
  for (const g of Object.values(m)){ g.n = g.rs.length; g.avg = g.n ? g.rs.reduce((a,b)=>a+b,0)/g.n : null; g.list.sort((a,b)=>revT(b)-revT(a)); }
  COMM = m;
}
// 管理者連到 BGG 的手動新增遊戲（見 C2B）：共用遊戲資料有變就重算，回傳連結有沒有變
function relink(){
  const a = {}, b = {};
  for (const [id, s] of Object.entries(shared)) if (/^c-/.test(id) && s.bggId) a[id] = s.bggId;
  // 好幾款手動新增的都連到同一款 BGG：搜尋時對到最早新增的那款（c- 後面是新增時間，排序越前面越早）
  for (const [id, x] of Object.entries(a)) if (!b[x] || id < b[x]) b[x] = id;
  // 合到另一款手動新增的遊戲：合到的那款又合到別款就一路找到最後那款（繞回自己的不算）
  const sm = {}, S = {};
  for (const [id, s] of Object.entries(shared)) if (/^c-/.test(id) && !s.bggId) { const k = (s.fix || []).find(x => SAMEK.test(x)); if (k && k.slice(5) !== id) sm[id] = k.slice(5); }
  for (const id of Object.keys(sm)) { let t = id; const seen = new Set([id]); while (sm[t]) { t = sm[t]; if (seen.has(t)) { t = id; break; } seen.add(t); } if (t !== id) S[id] = t; }
  const ch = JSON.stringify(a) !== JSON.stringify(C2B) || JSON.stringify(S) !== JSON.stringify(SAME);
  C2B = a; B2C = b; SAME = S;
  // 改連別款或取消連結：手機裡存的舊 BGG 資料不能再用
  let drop = false;
  for (const id of Object.keys(BX)) if (/^c-/.test(id) && BX[id]._b !== a[id]) { delete BX[id]; delete BXC[id]; BXasked.delete(id); drop = true; }
  if (drop) try { localStorage.setItem("bggx.v1", JSON.stringify(BXC)); } catch (_) {}
  return ch;
}
// 自己的記錄搬到同一款的 ID（管理者把手動新增的遊戲連到 BGG 之後）：只動自己的 users/{我}/games 和 reviews/…__我，規則本來就允許。
// 兩筆都有就合成一筆：評分用最近改的那筆、心得兩段都留、遊玩紀錄合在一起、標籤和哪裡玩得到取聯集；心得的時間用比較早的那則
let sharedOK = false, sharedErr = false, migBusy = false;
function mergeRec(a, b){
  const nw = (b.upd || 0) > (a.upd || 0) ? b : a, od = nw === a ? b : a, seen = a.log.map(x => JSON.stringify(x));
  // 兩邊一樣的那筆只留一筆；同一邊自己有兩筆一樣的是同一天玩了兩場，都留著
  const log = log0([...a.log, ...b.log.filter(x => { const i = seen.indexOf(JSON.stringify(x)); if (i < 0) return true; seen.splice(i, 1); return false; })]).sort((x, y) => (y.d || "").localeCompare(x.d || ""));
  const played = a.played || b.played;
  const notes = [...new Set([nw.note, od.note].map(x => (x || "").trim()).filter(Boolean))];
  const own = a.own === "owned" || b.own === "owned" ? "owned" : a.own === "wish" || b.own === "wish" ? "wish" : "", ow = [nw, od].find(x => x.own === own) || nw;
  const firsts = [a.first, b.first].filter(Boolean).sort(), lasts = [a.last, b.last, ...log.map(x => x.d)].filter(Boolean).sort();
  return norm(Object.assign({}, od, nw, {played, log,
    first:played ? firsts[0] || "" : "", last:played ? lasts[lasts.length - 1] || "" : "", rating:played ? (nw.rating != null ? nw.rating : od.rating) : null, note:notes.join("\n\n").slice(0, 2000),
    tags:[...new Set([...nw.tags, ...od.tags])].slice(0, 20), want:a.want || b.want, own, price:own === "owned" ? ow.price : null, bought:own === "owned" ? ow.bought : "", shop:own === "owned" ? ow.shop : "",
    budget:own === "wish" ? ow.budget : null, prio:own === "wish" ? ow.prio : nw.prio, cover:a.cover || b.cover, avail:[...a.avail, ...b.avail], added:Math.min(...[a.added, b.added].filter(Boolean), Date.now()), upd:Date.now()}));
}
function migrateMine(){
  if (migBusy || !me || !ready.mine || !ready.rev || !sharedOK) return;
  const moves = Object.keys(mine).filter(id => canon(id) !== id); if (!moves.length) return;
  const W = {}, ren = {}, rv = id => reviews[id + "__" + me.uid], merged = [];
  for (const id of moves) { const to = canon(id), base = W[to] || mine[to]; ren[id] = to; if (base) merged.push(to); W[to] = base ? mergeRec(base, mine[id]) : Object.assign({}, mine[id], {upd:Date.now()}); }
  // 名字用合到的那款現在的名字（朋友各自新增時可能取了不一樣的名字），朋友那邊看到的才一致
  for (const to of Object.keys(W)) { const it = introFor(to); if (it && it.zh) W[to] = Object.assign({}, W[to], {zh:it.zh, en:it.en || W[to].en || ""}); }
  const ops = [];
  for (const [to, o] of Object.entries(W)) {
    const ats = [to, ...moves.filter(id => ren[id] === to)].map(rv).filter(Boolean).map(revT).filter(Boolean);
    ops.push(...opsFor(to, o, null, ats.length ? Math.min(...ats) : 0));
  }
  for (const id of moves) { ops.push({t:"del", p:["users", me.uid, "games", id]}); if (rv(id)) ops.push({t:"del", p:["reviews", id + "__" + me.uid]}); }
  // 書櫃和排名圖上的順序也換成新的 ID
  const mapIds = L => [...new Set(L.map(id => ren[id] || id))];
  const sh = {played:mapIds(SHELF.played), want:mapIds(SHELF.want)};
  if (JSON.stringify(sh) !== JSON.stringify(SHELF)) { SHELF = sh; ops.push({t:"set", p:["users", me.uid, "games", "__shelf"], data:{played:sh.played, want:sh.want, upd:Date.now()}}); }
  if (TIER.rows.some(r => r.ids.some(id => ren[id]))) {
    const used = new Set(); TIER.rows.forEach(r => { r.ids = r.ids.map(id => ren[id] || id).filter(id => !used.has(id) && used.add(id)); });
    for (const id of moves) delete TIER.x[id];
    Object.keys(W).forEach(id => { mine[id] = W[id]; }); ops.push({t:"set", p:["users", me.uid, "games", "__tier"], data:tierData()});
  }
  migBusy = true;
  api.commit(ops).then(() => {
    const L = [...new Set(merged)];      // 只是換 ID 的不用講；真的有兩筆合成一筆才說
    if (L.length) toast(L.length === 1 ? `你有兩筆「${(introFor(L[0]) || W[L[0]]).zh}」的記錄，已經合成一筆` : `${L.length} 款重複的記錄已經各合成一筆`);
  }, e => { console.error(e); const w = dbWhy(e); if (w) warn(w); }).finally(() => { migBusy = false; });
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
    watchColl: (name, cb, err) => watch(coll(name), cb, err),
    watchQ: (name, f, v, cb, err) => watch(F.query(coll(name), F.where(f, "==", v)), cb, err),
    get: async (...p) => { const x = await F.getDoc(d(...p)); return x.exists() ? x.data() : null; },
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
// 想玩＝還沒玩過、想玩；想再玩＝玩過了、還想再玩（v136 使用者要分開，想玩比較重要）。
// 資料還是同一個 want，照玩過了沒分成兩種：舊資料不用轉（以前玩過又勾「還想再玩」的就是想再玩），reviews／shelves 的規則也不用改。
// 自己的記錄和朋友的 reviews 都有 played、want，兩邊共用
const wantNew = o => !!(o && o.want && !o.played), wantAgain = o => !!(o && o.want && o.played);
const isPub = o => !!(o.played || o.want || o.rating || o.note || o.own === "owned" || hasOf(o).has);
// games/{id} 要存的內容（欄位要跟 firestore.rules 的 validGame 對得上）
const gameDoc = (id, meta) => ({zh:meta.zh, en:meta.en, year:meta.year, pmin:meta.pmin, pmax:meta.pmax, best:meta.best, ...(meta.best2 ? {best2:meta.best2} : {}), time:meta.time, wt:meta.wt, cats:meta.cats, mechs:meta.mechs, cover:meta.cover, ...(meta.desc ? {desc:meta.desc} : {}), ...(meta.bggId ? {bggId:meta.bggId} : {}), ...(meta.fix && meta.fix.length ? {fix:meta.fix} : {}), by:(shared[id] && shared[id].by) || me.uid, eby:me.uid, eupd:Date.now()});
function opsFor(id, o, meta, at0){
  const ops = [{t:"set", p:["users", me.uid, "games", id], data:o}];
  const rid = id + "__" + me.uid;
  // 第一次有評分或心得、或第一次寫心得，才算新的一則（at＝現在）；其他修改保留原本的時間。合併記錄時用 at0（兩則裡比較早的那個）
  const old = reviews[rid], had = !!(old && (old.rating || old.note)), fresh = (o.rating || o.note) && (!had || (!old.note && o.note));
  const at = at0 !== undefined ? at0 : fresh ? Date.now() : had ? revT(old) : (old && old.at) || 0;
  if (isPub(o))
    ops.push({t:"set", p:["reviews", rid], data:{gameId:id, uid:me.uid, zh:o.zh, en:o.en, rating:o.rating, note:o.note, tags:o.tags, played:o.played, want:o.want, upd:o.upd, ...(at ? {at} : {}), shops:shopsOf(o.log), ...hasOf(o), ...(o.own === "owned" ? {own:true} : {})}});
  else if (reviews[rid]) ops.push({t:"del", p:["reviews", rid]});
  if (meta) ops.push({t:"set", p:["games", id], data:gameDoc(id, meta)});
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
function put(id, o, meta, more){
  if (loading()) { toast("資料還在載入，請稍等一下"); return Promise.resolve("wait"); }
  const ops = [...opsFor(id, o, meta), ...(more || [])];   // more：一起寫的（聚會）
  putLocal(id, o, meta); buildComm(); refresh();
  return commit(ops);
}
// 存檔後先改手機裡的資料（不等雲端），畫面馬上換；匯入評分也用這個
function putLocal(id, o, meta){
  const rid = id + "__" + me.uid;
  mine[id] = o; if (meta) shared[id] = normMeta(Object.assign({}, meta, {by:(shared[id] && shared[id].by) || me.uid, eby:me.uid, eupd:Date.now()}));
  if (isPub(o)) reviews[rid] = normRev({gameId:id, uid:me.uid, ...o, shops:shopsOf(o.log), ...hasOf(o), own:o.own === "owned"}); else delete reviews[rid];
}
function remove(id){
  const ops = [{t:"del", p:["users", me.uid, "games", id]}], rid = id + "__" + me.uid;
  if (reviews[rid]) { ops.push({t:"del", p:["reviews", rid]}); delete reviews[rid]; }
  delete mine[id]; buildComm(); refresh();
  return commit(ops);
}
function toast(msg, act, fn){
  const t = $("#toast"), b = $("#tact"); $("#tmsg").textContent = msg;
  // 有開著的視窗（遊戲頁、新增遊戲…）時，提示要放進視窗裡才看得到：視窗蓋在整個頁面的最上層
  const host = [...document.querySelectorAll("dialog[open]")].pop() || document.body; if (t.parentElement !== host) host.appendChild(t); b.hidden = !act; b.textContent = act || "";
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
  return {rate:(a,b)=>(b.rating||0)-(a.rating||0)||pc(b)-pc(a)||nm(a,b), rateUp:(a,b)=>(!a.rating)-(!b.rating)||(a.rating||0)-(b.rating||0)||nm(a,b), upd:(a,b)=>(b.upd||0)-(a.upd||0), name:nm, wt:(a,b)=>(b.wt||0)-(a.wt||0)||nm(a,b),
    price:(a,b)=>((b.price??b.budget)||0)-((a.price??a.budget)||0), last:(a,b)=>(b.last||"").localeCompare(a.last||"")||nm(a,b),
    bought:(a,b)=>(b.bought||"").localeCompare(a.bought||"")||(b.upd||0)-(a.upd||0), prio:(a,b)=>a.prio-b.prio||(b.budget||0)-(a.budget||0),
    comm:(a,b)=>ca(b)-ca(a)||nm(a,b)}[k] || nm;
}
function stat(g){
  const a = [];
  const lp = g.log && g.log.length ? g.log[0] : null, wh = lp ? placeText(lp) : "";
  const ww = g.want ? [...(g.avail || []).map(availText), ...ownersOf(g.id).map(n => n + "有")].filter((x, i, arr) => arr.indexOf(x) === i) : [];
  if (g.played) a.push(`<b>玩過</b>${g.last ? " · 最近 "+esc(fmtD(g.last)) : ""}${wh ? " 在" + esc(wh) : ""}${g.want ? " · 想再玩" + (ww.length ? "（" + esc(ww.join("、")) + "）" : "") : ""}`);
  else if (g.want) a.push("<b>想玩</b>" + (ww.length ? " · " + esc(ww.join("、")) : ""));
  else if (g.avail && g.avail.length) a.push("<b>玩得到</b> · " + esc([...new Set(g.avail.map(availText))].join("、")));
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
  const meta = [link ? who + (r.rating ? "" : " " + act) : (r.rating ? "" : act), fmtT(revT(r))].filter(Boolean).join(" · ");
  return `<li><${tag} ${link ? `type="button" data-game="${esc(r.gameId)}"` : ""} class="fd"><i class="av" style="${avStyle(r.uid)}">${esc(first(nm))}</i><span class="l1"><b>${esc(link ? r.zh : who)}</b></span>${r.rating ? `<span class="mini">★ ${r.rating.toFixed(1)}</span>` : ""}<small class="mt">${esc(meta)}</small>${r.note ? `<span class="tx">${esc(r.note)}</span>` : ""}${r.tags.length ? `<span class="tg">${r.tags.map(t => `<i>${esc(t)}</i>`).join("")}</span>` : ""}</${tag}></li>`;
}

// 心得分頁：每頁 10／25／50／100 則（記在這台裝置），朋友分頁的「最新心得」和遊戲頁的「大家的心得」共用
const PG_N = [10, 25, 50, 100];
const PG = {n:(() => { try { const n = +localStorage.getItem("pgN"); return PG_N.includes(n) ? n : 10; } catch { return 10; } })(), feed:0, comm:0};
function pgSlice(k, L){ const pages = Math.max(1, Math.ceil(L.length / PG.n)); PG[k] = Math.min(Math.max(0, PG[k]), pages - 1); return L.slice(PG[k] * PG.n, PG[k] * PG.n + PG.n); }
function pgBar(k, total){
  if (total <= PG_N[0]) return "";
  const pages = Math.ceil(total / PG.n), p = PG[k];
  return `<div class="pgr" data-pg="${k}"><label>每頁<select data-pgn aria-label="每頁幾則">${PG_N.map(n => `<option${n === PG.n ? " selected" : ""}>${n}</option>`).join("")}</select>則・共 ${total} 則</label>${pages > 1 ? `<span class="pgn"><button type="button" data-pgp="-1"${p ? "" : " disabled"} aria-label="上一頁">‹</button><span>${p + 1} / ${pages}</span><button type="button" data-pgp="1"${p < pages - 1 ? "" : " disabled"} aria-label="下一頁">›</button></span>` : ""}</div>`;
}
// 換頁後捲回這個清單的最上面（扣掉上方固定的分頁列／視窗標題）
function pgRedraw(k){
  if (k === "feed") renderFriends(); else if (cur) renderCommBox(cur);
  const bar = document.querySelector(`.pgr[data-pg="${k}"]`); if (!bar) return;
  if (k === "feed") { const top = bar.closest(".panel"), tb = $("#tabbar"); window.scrollTo({top:Math.max(0, top.getBoundingClientRect().top + window.scrollY - (tb ? tb.offsetHeight : 0) - 10), behavior:"instant"}); }
  else { const top = $("#comm"), dh = ed.querySelector(".dh"); ed.scrollTo({top:Math.max(0, top.getBoundingClientRect().top - ed.getBoundingClientRect().top + ed.scrollTop - (dh ? dh.offsetHeight : 0) - 10), behavior:"instant"}); }
}
document.addEventListener("change", e => { const s = e.target.closest("[data-pgn]"); if (!s) return; const k = s.closest(".pgr").dataset.pg; PG.n = +s.value; PG.feed = PG.comm = 0; try { localStorage.setItem("pgN", PG.n); } catch {} pgRedraw(k); });
document.addEventListener("click", e => { const b = e.target.closest("[data-pgp]"); if (!b) return; const k = b.closest(".pgr").dataset.pg; PG[k] += +b.dataset.pgp; pgRedraw(k); });

/* ---------- views ---------- */
function renderTabs(){
  const L = all(), c = {all:L.length, played:L.filter(g=>g.played).length, wantplay:L.filter(wantNew).length, again:L.filter(wantAgain).length, owned:L.filter(g=>g.own==="owned").length, wish:L.filter(g=>g.own==="wish").length, meet:GROUP[view] === "play" ? ptGroups().length : 0};
  $("#tabs").innerHTML = TOP.map(([k, label, subs]) => { const on = k === view || (subs && subs.includes(view)) || PARENT[view] === k;
    return `<a href="#${subs ? lastSub[k] : k}"${on ? ' aria-current="page"' : ""}>${label}${k === "all" && !loading() ? `<b>${c.all}</b>` : ""}</a>`; }).join("");
  const st = $("#subt");
  if (st && GROUP[view]) { const subs = TOP.find(x => x[0] === GROUP[view])[2];
    st.innerHTML = subs.map(k => `<a href="#${k}"${k === view ? ' aria-current="page"' : ""}>${VIEWS[k]}${loading() ? "" : `<b>${c[k]}</b>`}</a>`).join(""); }
}
// 總覽最上面：玩過的遊戲（照最近一次的日期排，標題是玩過幾款）和想玩
const lastPlay = g => (g.log && g.log.find(x => x.d)) || (g.last ? {d:g.last} : null);
// 書背：名字直排在書背上；越重的遊戲書背越厚，高度依遊戲微調，看起來像一排真的書。
// 書背上方固定一條色帶（有封面就放封面的一段），評分像圖書館的標籤貼在書背下面。
// 書名：每本同一個字型（SPF，可以切換），在色帶和評分中間置中。字的大小照現實的書背（v132 使用者說「大小也跟著現實世界走」）：
// 書越厚字越大（spineFsMax，28px 的書 12px、64px 的書 18px），名字太長就縮小（最小 SP_FS_MIN），還放不下才用「…」。
// 照現實的直排書背（v132 使用者選的）：中文直著寫；一兩位數的數字橫著併成一格（例如 7、12）；四個字母以內的大寫縮寫一個一個直著疊（例如 SETI）；
// 其他英文、三位數以上的數字整段向右轉躺著寫（例如 221b、Harry Potter）；全英文的書名整行躺著寫。網頁和存成圖片用同一套切法，兩邊斷在同一個字
const CJK_CH = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;
const SP_FS_MIN = 10, SP_TOP = 37, SP_BOT = 10, SP_RATE = 22;
const spineFsMax = w => Math.max(12, Math.min(18, Math.round(12 + (w - 28) / 6)));
const spineLs = fs => fs >= 12 ? 1 : 0;       // 12px 以上每個字多 1px 字距，更小就不加
// 書背字體（v134 使用者要「哈利波特風格」，看了樣張說「都做，讓使用者可以自己切換」）：四種可以選。
// v135 使用者說「把字體綁在帳號上 朋友用什麼我看到就是什麼」：選的字體存在 shelves/{uid}.font（朋友讀得到），所有裝置一樣；
// 看朋友的書櫃用朋友選的字體（沒選過的是預設金字）。localStorage spFont 只是這台裝置的暫存，讓打開網站時不用等資料就先用對的字體。
// 不照抄哈利波特招牌字（那是品牌字），只取同一種感覺。
// 中文字型一定要有直排的字高（vmtx）：Google 給的昭源宋體沒有，直排每個字會變高、被切掉，所以不用（Noto Serif TC、霞鶩文楷 TC 有）。
// lat＝躺著寫的英文每個字多寬（用 fontTools 量字型檔的 hmtx，往上進位到 0.05 字寬；表裡沒有的字當一整格）；沒有 lat 的照 Noto Serif TC 估。
// lw＝英文字型真的有的粗細：畫圖時英文用這個粗細（網頁用 font-synthesis:none，不會假粗體；iPhone 的假粗體會讓字變寬）。換字型要重量 lat
const latW = rows => { const m = {}; rows.forEach(([w, t]) => { for (const ch of t) m[ch] = w; }); return m; };
const SP_FONTS = [
  {k:"song", n:"宋體", css:'"Noto Serif TC",serif', wt:900, lw:900, lat:null},
  {k:"gold", n:"金字", css:'"Cinzel Decorative","Noto Serif TC",serif', wt:900, lw:700,
    lat:latW([[.2, "'"], [.25, " ,.:;’"], [.3, "!|"], [.35, "]"], [.4, "\"*-1Jij"], [.45, "()/L[\\{}"], [.5, "+<=>?I_~"], [.55, "7`"], [.6, "#$35^fs"], [.65, "24689SZel"], [.7, "0BEFTYbptz…"], [.75, "%APRVXarvxy"], [.8, "Kck"], [.85, "CUdgu"], [.9, "&DGHNhnoq"], [.95, "OQ"], [1, "@MWmw"]])},
  {k:"book", n:"魔法書", css:'"Almendra","LXGW WenKai TC","Noto Serif TC",serif', wt:700, lw:700,
    lat:latW([[.2, " "], [.25, "|"], [.3, "!'(),-.:;`{}’"], [.35, "1[]ijl"], [.4, "*/7?IJ\\ft"], [.45, "\"crsz"], [.5, "$235689FLSex"], [.55, "#04CEZ^abdgopqv"], [.6, "+<=>GPTYhknuy"], [.65, "ABOQVX~"], [.7, "&DKR_"], [.75, "%HNU…"], [.85, "Mw"], [.9, "@m"], [.95, "W"]])},
  {k:"uncial", n:"古抄本", css:'"Uncial Antiqua","LXGW WenKai TC","Noto Serif TC",serif', wt:700, lw:400,
    lat:latW([[.25, " ',`’"], [.3, "!.:;"], [.35, "\"()ijl|"], [.4, "1J[]^{}"], [.45, "$*I"], [.5, "#/<>\\"], [.55, "+fz~"], [.6, "7cs"], [.65, "-=?Lgrtvx"], [.7, "24F_behkopqy"], [.75, "359CESTYZadnu"], [.8, "&068ABRVX…"], [.85, "%@GKNPQ"], [.9, "DHOU"], [1, "mw"], [1.15, "W"], [1.3, "M"]])},
];
const SPF0 = "gold";        // 預設：金字（使用者一開始最推薦的）
let SPF = (() => { let k = null; try { k = localStorage.getItem("spFont"); } catch {} return SP_FONTS.find(f => f.k === k) || SP_FONTS.find(f => f.k === SPF0); })();
function applySpf(){ const st = document.documentElement.style; st.setProperty("--spf", SPF.css); st.setProperty("--spw", SPF.wt); }
applySpf();
// 宋體的英文（Noto Serif TC Black）每個字大約多寬，取寬一點
const sideU0 = ch => /[MW]/.test(ch) ? 1.1 : /[A-Z]/.test(ch) ? .8 : /[mw]/.test(ch) ? 1 : /[ijlftr]/.test(ch) ? .45 : /[a-z0-9]/.test(ch) ? .62 : ch === " " ? .26 : CJK_CH.test(ch) ? 1 : .5;
const sideU = (ch, F) => F.lat ? F.lat[ch] || 1 : sideU0(ch);
const spfByKey = k => SP_FONTS.find(f => f.k === k) || null;
const spfVars = F => `--spf:${esc(F.css)};--spw:${F.wt}`;
// 書背字體的切換按鈕（書櫃下面）：每顆用自己的字型寫「書 Ab」，看得出長什麼樣子
const spfHTML = () => `<div class="spf"><span class="spfh">書背字體</span><div class="spfs" role="radiogroup" aria-label="書背字體">${SP_FONTS.map(f => `<button type="button" role="radio" aria-checked="${f === SPF}" data-spf="${f.k}"><b style="font-family:${esc(f.css)};font-weight:${f.wt}">書 Ab</b><small>${f.n}</small></button>`).join("")}</div></div>`;
document.addEventListener("click", e => { const b = e.target.closest("[data-spf]"); if (!b) return;
  const f = SP_FONTS.find(x => x.k === b.dataset.spf); if (!f || f === SPF) return;
  setMyFont(f); renderShelf(); saveMyFont(); });
// 切成一段一段：c＝中文（直的）、tcy＝一兩位數（橫著併一格）、up＝大寫縮寫的一個字母（直的）、s＝躺著寫的一個字（英文、長數字）
function spineSegs(name){
  const t = String(name || "").trim(), out = [];
  if (!CJK_CH.test(t)) { for (const ch of t) out.push({k:"s", t:ch}); return out; }
  t.split(/([A-Za-z0-9]+(?:[ .'&\-][A-Za-z0-9]+)*)/).forEach((x, i) => { if (!x) return;
    if (i % 2 === 0) { for (const ch of x) out.push({k:"c", t:ch}); }
    else if (/^\d{1,2}$/.test(x)) out.push({k:"tcy", t:x});
    else if (/^[A-Z]{1,4}$/.test(x)) { for (const ch of x) out.push({k:"up", t:ch}); }
    else for (const ch of x) out.push({k:"s", t:ch}); });
  return out;
}
// 每段佔多高（px）；中文、直疊的字母、併成一格的數字都是一格，空白三分之一格；躺著的字照字寬
const segH = (sg, fs, F) => (sg.k === "s" ? sideU(sg.t, F) : sg.t === " " ? .3 : 1) * fs + spineLs(fs);
function spineTitle(name, room, w, F = SPF){
  let segs = spineSegs(name), fs = spineFsMax(w || 28);
  const total = L => L.reduce((n, sg) => n + segH(sg, fs, F), 0);
  while (fs > SP_FS_MIN && total(segs) > room) fs--;
  const ell = fs + spineLs(fs);
  if (total(segs) > room) {
    // 斷在標點或空白後面的話，先把它拿掉再加「…」（不會變成「七大奇蹟：…」）
    while (segs.length > 1 && total(segs) + ell > room) segs.pop();
    while (segs.length > 1 && SP_CUT.test(segs[segs.length - 1].t)) segs.pop();
    segs.push({k:segs.length && segs[segs.length - 1].k === "s" ? "s" : "c", t:"…"});
  }
  const html = segs.map(sg => sg.k === "tcy" ? `<span class="tcy">${esc(sg.t)}</span>` : sg.k === "up" ? `<span class="up">${esc(sg.t)}</span>` : esc(sg.t)).join("");
  return {segs, html, fs, ls:spineLs(fs)};
}
const SP_CUT = /^[\s：:；;，,、。．.\-－—–~～·・（(「『【《〈&/]$/;
// 書名的範圍：色帶下面到評分上面；沒評分也留著評分的位置，每本書名都在這個範圍裡置中（中心點一致）
const spineRoom = (g, h) => h - SP_TOP - SP_BOT - SP_RATE;
// 厚度＝重度（1～5 分 → 28～64px，重度差 1 分就差 9px），高度＝遊戲時間（15 分鐘以下最矮、180 分鐘以上最高，中間照比例取對數，短遊戲之間也分得出來）；沒有資料的用中間值。
// 高度一定要照遊戲時間（使用者說過，不要改成一樣高）
const spineSize = g => ({w:g.wt ? Math.round(28 + (Math.min(5, Math.max(1, g.wt)) - 1) * 9) : 40,
  h:g.time > 0 ? Math.round(150 + (Math.log(Math.min(180, Math.max(15, g.time))) - Math.log(15)) / (Math.log(180) - Math.log(15)) * 44) : 172});
function boxHTML(g, cls, arranging, demo, link, F){
  const {w, h} = spineSize(g);
  const tt = spineTitle(g.zh, spineRoom(g, h), w, F || SPF);
  return `<button type="button" class="bk ${cls}" style="--c:${bookColor(g.id)};--w:${w}px;--h:${h}px" ${demo ? 'tabindex="-1"' : arranging ? `data-sid="${esc(g.id)}"` : `data-${link ? "game" : "open"}="${esc(g.id)}"`} aria-label="${esc(g.zh)}${g.rating ? "，" + g.rating + " 分" : ""}">${g.cover ? `<img class="cv" src="${esc(g.cover)}" alt="" loading="lazy" draggable="false" onerror="this.outerHTML='<i class=&quot;cv cv0&quot;></i>'">` : '<i class="cv cv0"></i>'}<span class="t" style="font-size:${tt.fs}px;letter-spacing:${tt.ls}px">${tt.html}</span>${g.rating ? `<i class="r">${g.rating}</i>` : '<i class="r r0" aria-hidden="true"></i>'}</button>`;
}
// 書櫃自己排：順序存在 users/{uid}/games/__shelf，只有自己看得到（id 有「__」，不會被當成一款遊戲）。
// 沒排過就照預設（玩過照最近玩、想玩照大家評分）；排過之後新加的書放最左邊。想玩那排只有還沒玩過的（想再玩的在玩過那排）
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
  return {played:shelfSort(L.filter(g => g.played), "recent"), want:shelfSort(L.filter(wantNew), "comm")};     // 想玩那排只放還沒玩過的；想再玩的已經在玩過那排
}
function shelfBlock(k, title, list, link){
  const on = !!(arr && arr.k === k), L = applyOrder(list, on ? arr.ids : SHELF[k]);
  const head = `<div class="shead"><h2>${title}</h2><span class="sha">${k === "played" ? '<button type="button" class="shrule" data-help="h-shelf">書櫃規則</button>' : ""}${on || !list.length ? "" : `<button type="button" class="lnk2" data-arr="${k}">整理</button>`}<a href="#${link}">看全部 →</a></span></div>`;
  const bar = on ? `<div class="arrbar"><p>按住書背拖到想放的位置（可以拖到別層），或一鍵排好：</p><div class="sorts">${SHELF_SORTS[k].map(([s, t]) => `<button type="button" data-sort="${s}">${t}</button>`).join("")}</div><div class="arract"><button type="button" class="ab" data-arrx>取消</button><button type="button" class="ab ok" data-arrok>完成</button></div></div>` : "";
  return head + bar + (list.length ? `<div class="rshelf${on ? " arr" : ""}" data-k="${k}" data-link="${link}">${L.map(g => boxHTML(g, k === "played" ? "own" : "wp", on)).join("")}</div>${legendHTML(list)}` : "");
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
// 遊戲庫（games/{id}）還沒讀到：管理者改過時間、重度的遊戲會先照 BGG 的畫，讀到後書背突然變高變厚（v165 使用者回報），所以書櫃等它到了才畫。
// 讀不到（sharedErr）就不等了，先照 BGG 的畫
const sharedWait = () => !sharedOK && !sharedErr;
function renderShelf(){
  if (drag) return;
  const el = $("#shelf");
  if (loading() || sharedWait()) { el.innerHTML = '<div class="shead"><h2>總共玩過</h2></div><p class="empty-sh">載入中…</p>'; return; }
  const {played, want} = shelfLists();
  el.innerHTML = shelfBlock("played", `總共玩過 ${played.length} 款`, played, "played")
    + (played.length ? "" : '<p class="empty-sh">還沒有玩過的記錄。按「＋」新增遊戲，評分或記一次遊玩就會出現在這裡。</p>')
    + (want.length ? shelfBlock("want", `想玩<span class="cnt0">${want.length}</span>`, want, "wantplay") : "")
    + (arr ? "" : `<div class="shfoot">${played.length || want.length ? '<button type="button" class="shimg" id="shImg">把書櫃存成圖片</button>' : ""}${pubHTML()}${played.length || want.length ? spfHTML() : ""}</div>`);
  el.querySelectorAll(".rshelf:not(.arr)").forEach(capTiers);
}
/* ---------- 書櫃開放給朋友看 ----------
   shelves/{uid}：open（false＝不開放，沒有這份文件或沒寫＝開放，預設開放）、played／want＝書櫃上的順序（遊戲 id）。
   書櫃上有哪些遊戲、評分，朋友那邊是用公開的評分資料（reviews）畫的；這裡只多存「開不開放」和整理好的順序 */
let SHELVES = {}, shelvesOK = false, shelvesErr = false, shSyncT = 0;
const shOpen = uid => !(SHELVES[uid] && SHELVES[uid].open === false);
const normShelf = v => ({open:!(v && v.open === false), played:ids0(v && v.played), want:ids0(v && v.want), upd:numv(v && v.upd) || 0, font:v && spfByKey(v.font) ? v.font : ""});
// 書背字體跟著帳號（shelves/{uid}.font）：別人的用他選的，沒選過的用預設
const fontOf = uid => spfByKey(SHELVES[uid] && SHELVES[uid].font) || spfByKey(SPF0);
function setMyFont(f){ SPF = f; try { localStorage.setItem("spFont", f.k); } catch {} applySpf(); }
// 存到帳號：開放中連書和順序一起寫（跟同步一樣），沒開放就只寫 open:false 和字體
function shelfDoc(){ return shOpen(me.uid) ? {open:true, ...myShelfIds(), upd:Date.now(), font:SPF.k} : {open:false, upd:Date.now(), font:SPF.k}; }
function saveMyFont(){
  if (!me || !shelvesOK || loading()) return;     // 還讀不到書櫃資料：先記在這台裝置，之後同步時一起寫
  clearTimeout(shSyncT); shSyncT = 0;
  const data = shelfDoc(), was = SHELVES[me.uid]; SHELVES = Object.assign({}, SHELVES, {[me.uid]:normShelf(data)});
  api.commit([{t:"set", p:["shelves", me.uid], data}]).catch(err => { console.error(err); SHELVES = Object.assign({}, SHELVES); if (was) SHELVES[me.uid] = was; else delete SHELVES[me.uid]; toast(dbWhy(err) || "字體沒有存到帳號，請再試一次"); });
}
function myShelfIds(){ const {played, want} = shelfLists(); return {played:applyOrder(played, SHELF.played).map(g => g.id).slice(0, 1000), want:applyOrder(want, SHELF.want).map(g => g.id).slice(0, 1000)}; }
const sameIds = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
function pubHTML(){
  if (!shelvesOK) return "";        // 讀不到（規則還沒發布）就先不顯示
  const on = shOpen(me.uid);
  return `<label class="shpub"><input type="checkbox" id="shPub"${on ? " checked" : ""}><span>開放給朋友看</span></label><p class="shpubh">${on ? "朋友在「朋友」分頁看得到你的書櫃" : "只有你看得到這個書櫃"}</p>`;
}
// 開放中：書櫃有變（新玩過、整理過）就把書櫃上的書和順序同步上去，2 秒內的變動合成一次，跟上次一樣就不寫。
// now＝馬上寫（整理完成時）；App 切到背景（iPhone 關掉、切去別的 App）時，還沒寫的也馬上寫，免得朋友看到舊的順序
const canSync = () => me && shelvesOK && !loading() && ready.rev && !arr && shOpen(me.uid);
function pushShelf(){
  shSyncT = 0; if (!canSync()) return;
  const ids = myShelfIds(), c = SHELVES[me.uid];
  if (c && c.upd && c.open && sameIds(c.played, ids.played) && sameIds(c.want, ids.want) && c.font === SPF.k) return;
  api.commit([{t:"set", p:["shelves", me.uid], data:{open:true, played:ids.played, want:ids.want, upd:Date.now(), font:SPF.k}}]).catch(e => console.error(e));
}
function syncShelf(now){
  if (!canSync()) return;
  clearTimeout(shSyncT);
  if (now) pushShelf(); else shSyncT = setTimeout(pushShelf, 2000);
}
const flushShelf = () => { if (shSyncT) { clearTimeout(shSyncT); pushShelf(); } };
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushShelf(); });
window.addEventListener("pagehide", flushShelf);
$("#shelf").addEventListener("change", e => {
  if (e.target.id !== "shPub") return;
  const on = e.target.checked, data = on ? {open:true, ...myShelfIds(), upd:Date.now(), font:SPF.k} : {open:false, upd:Date.now(), font:SPF.k};
  const was = SHELVES[me.uid]; SHELVES = Object.assign({}, SHELVES, {[me.uid]:normShelf(data)}); renderShelf();
  api.commit([{t:"set", p:["shelves", me.uid], data}]).then(() => toast(on ? "書櫃開放給朋友看了" : "書櫃只有你看得到了"))
    .catch(err => { console.error(err); SHELVES = Object.assign({}, SHELVES); if (was) SHELVES[me.uid] = was; else delete SHELVES[me.uid]; renderShelf(); toast(dbWhy(err) || "沒有存到，請再試一次"); });
});
// 朋友的書櫃：書背照我自己的書櫃一樣畫（厚度、高度、顏色、封面），評分是他給的。
// 他用新版打開過網站（shelves 裡有同步的書和順序，exact）：完全照他自己書櫃上的書和順序。
// 還沒有：先用公開的評分資料裡玩過、想玩的遊戲，玩過照最後更新、想玩照大家評分（他最近玩的日期只有他看得到，排不出一樣的）
const hasSync = uid => !!(SHELVES[uid] && SHELVES[uid].upd);
const cids = ids => [...new Set(ids.map(canon))];
function friendShelf(uid){
  // 連到 BGG 的同一款只畫一本：還沒打開新版的朋友，同步的書櫃和公開記錄可能兩個 ID 都有
  const R = new Map(REV1.filter(r => r.uid === uid && r.gameId && okId(r.gameId)).map(r => [canon(r.gameId), r]));
  const mk = (id, r) => { const zh = (r && r.zh) || (introFor(id) || {}).zh || (COMM[id] && COMM[id].zh); if (!zh) return null;
    return Object.assign({id, zh}, core(id), {cover:libCover(id), rating:r ? r.rating : null, upd:r ? r.upd : 0}); };
  // 想玩只列他還沒玩過的：舊版同步的 want 可能還有玩過、想再玩的（那些已經在玩過那排），照他公開的記錄拿掉
  if (hasSync(uid)) { const sh = SHELVES[uid], L = ids => cids(ids).map(id => mk(id, R.get(id))).filter(Boolean); return {played:L(sh.played), want:L(cids(sh.want).filter(id => !(R.get(id) && R.get(id).played))), exact:true}; }
  const nm = (a, b) => a.zh.localeCompare(b.zh, "zh-Hant"), ca = g => (COMM[g.id] && COMM[g.id].avg) || 0, rs = [...R.values()];
  const played = rs.filter(r => r.played).map(r => mk(canon(r.gameId), r)).filter(Boolean).sort((a, b) => b.upd - a.upd || nm(a, b));
  const want = rs.filter(wantNew).map(r => mk(canon(r.gameId), r)).filter(Boolean).sort((a, b) => ca(b) - ca(a) || nm(a, b));
  return {played, want, exact:false};
}
// 朋友分頁上面列出有開放書櫃的朋友（玩過的多的先）
function shelfPeople(){
  const n = new Map();
  for (const r of REV1) {
    if (!r.uid || (me && r.uid === me.uid) || !(r.played || r.want) || !shOpen(r.uid) || hasSync(r.uid)) continue;
    const e = n.get(r.uid) || {uid:r.uid, p:0, w:0}; if (r.played) e.p++; if (wantNew(r)) e.w++; n.set(r.uid, e);
  }
  for (const [uid, sh] of Object.entries(SHELVES)) if (!(me && uid === me.uid) && sh.open && sh.upd && (sh.played.length || sh.want.length)) { const pl = new Set(REV1.filter(r => r.uid === uid && r.played).map(r => canon(r.gameId))); n.set(uid, {uid, p:cids(sh.played).length, w:cids(sh.want).filter(id => !pl.has(id)).length}); }
  return [...n.values()].sort((a, b) => b.p - a.p || b.w - a.w || nameOf(a.uid).localeCompare(nameOf(b.uid), "zh-Hant"));
}
function fshelfPanel(){
  if (!shelvesOK) return "";
  const L = shelfPeople(), on = me && shOpen(me.uid);
  return `<section class="panel"><h2>朋友的書櫃</h2>${L.length ? `<div class="fshl">${L.map(e => `<a class="fsh" href="#fs/${encodeURIComponent(e.uid)}"><i class="av" style="${avStyle(e.uid)}">${esc(first(nameOf(e.uid)))}</i><b>${esc(nameOf(e.uid))}</b><small>玩過 ${e.p}</small>${e.w ? `<small>想玩 ${e.w}</small>` : ""}</a>`).join("")}</div>` : '<p class="hint">還沒有朋友開放書櫃。</p>'}<p class="hint fshme">${on ? '你的書櫃開放中，不想給人看可以到<a href="#home">總覽</a>書櫃下面取消打勾。' : '你的書櫃沒有開放，到<a href="#home">總覽</a>書櫃下面打勾，朋友就看得到。'}</p></section>`;
}
// 朋友分頁：朋友填的 BGA 帳號（打開個人頁／複製名稱）；沒人填過就不出現
function bgaPanel(){
  const L = Object.keys(profiles).filter(u => profiles[u].bga && !(me && u === me.uid) && !REMOVED.has(u)).sort((a, b) => nameOf(a).localeCompare(nameOf(b), "zh-Hant"));
  const my = me && profiles[me.uid] && profiles[me.uid].bga;
  if (!L.length && !my) return "";
  return `<section class="panel" id="bgaP"><h2>朋友的 BGA 帳號</h2><p class="hint">在 Board Game Arena 加好友：按「打開」到他的 BGA 個人頁，或按「複製」再到 BGA 搜尋名稱。</p>`
    + (L.length ? `<ul class="bgal">${L.map(u => { const p = profiles[u]; return `<li><i class="av" style="${avStyle(u)}">${esc(first(nameOf(u)))}</i><span><b>${esc(nameOf(u))}</b><small>${esc(p.bga)}</small></span>${p.bgaId ? `<a class="btn ghost" href="${bgaURL(p.bgaId)}" target="_blank" rel="noopener">打開</a>` : ""}<button type="button" class="btn ghost" data-bgacp="${esc(u)}">複製</button></li>`; }).join("")}</ul>` : '<p class="hint">還沒有朋友填 BGA 帳號。</p>')
    + `<p class="hint fshme">${my ? `你的 BGA：${esc(my)}，<button type="button" class="bgame" data-acbga>修改</button>` : `你還沒填 BGA 帳號，<button type="button" class="bgame" data-acbga>點這裡加上</button>，朋友就找得到你。`}</p></section>`;
}
// 朋友的書櫃頁名字下面：BGA 名稱（有個人頁就能點開）＋複製
function bgaLine(uid){
  const p = profiles[uid]; if (!p || !p.bga) return "";
  return `<p class="bgaln"><span class="bgatag">BGA</span>${p.bgaId ? `<a href="${bgaURL(p.bgaId)}" target="_blank" rel="noopener">${esc(p.bga)}</a>` : `<span class="bgan">${esc(p.bga)}</span>`}<button type="button" class="bgacp" data-bgacp="${esc(uid)}">複製</button></p>`;
}
let FSU = "";
function renderFShelf(){
  const v = $("#view"), uid = FSU, nm = nameOf(uid);
  const back = '<a class="fsback" href="#friends">‹ 朋友</a>';
  if (!ready.rev || !shelvesOK || sharedWait()) { v.innerHTML = `<section class="wall band shelfband fshv"><div class="in">${back}<p class="empty-sh">${shelvesErr ? "現在讀不到朋友的書櫃，請稍後再試。" : "載入中…"}</p></div></section>`; return; }
  const head = `${back}<div class="fshh"><i class="av" style="${avStyle(uid)}">${esc(first(nm))}</i><div class="fshht"><h2>${esc(nm)}的書櫃</h2>${bgaLine(uid)}</div></div>`;
  if (me && uid === me.uid) { location.replace("#home"); return; }
  if (!shOpen(uid)) { v.innerHTML = `<section class="wall band shelfband fshv"><div class="in">${head}<p class="empty-sh">${esc(nm)}沒有開放書櫃。</p></div></section>`; return; }
  const {played, want, exact} = friendShelf(uid);
  needBX([...played, ...want].map(g => g.id), true);
  const note = exact ? "" : `<p class="fshn">順序先照公開的記錄排：${esc(nm)}用新版打開網站後，就會跟他自己看到的一樣。</p>`;
  const F = fontOf(uid);        // 書背用朋友自己選的字體
  const blk = (title, L, cls, rule) => `<div class="shead"><h2>${title}</h2>${rule ? '<span class="sha"><button type="button" class="shrule" data-help="h-shelf">書櫃規則</button></span>' : ""}</div><div class="rshelf">${L.map(g => boxHTML(g, cls, false, false, true, F)).join("")}</div>${legendHTML(L)}`;
  v.innerHTML = `<section class="wall band shelfband fshv" style="${spfVars(F)}"><div class="in">${head}${note}`
    + (played.length ? blk(`總共玩過 ${played.length} 款`, played, "own", true) : '<div class="shead"><h2>總共玩過 0 款</h2></div><p class="empty-sh">還沒有玩過的記錄。</p>')
    + (want.length ? blk(`想玩<span class="cnt0">${want.length}</span>`, want, "wp") : "")
    + `</div></section>`;
}
// 總覽每個書櫃最多放 SHELF_TIERS 層，其餘收起來，給一個「還有幾款」的連結（整理時全部都會出現）
const SHELF_TIERS = 4;
function capTiers(row){
  const B = [...row.children]; if (!B.length) return;
  const t0 = B[0].offsetTop, step = parseFloat(getComputedStyle(row).getPropertyValue("--rowh")) + 13;
  const cut = B.filter(b => Math.round((b.offsetTop - t0) / step) >= SHELF_TIERS);
  cut.forEach(b => b.classList.add("cut"));
  if (cut.length) row.insertAdjacentHTML("afterend", `<a class="shmore" href="#${row.dataset.link}">還有 ${cut.length} 款 →</a>`);
}
// 螢幕寬度改變（轉向、拉視窗）時，每層放得下的書不一樣，重排一次
let shelfW = 0;
window.addEventListener("resize", () => { const w = window.innerWidth; if (w === shelfW) return; shelfW = w;
  clearTimeout(window.__shT); window.__shT = setTimeout(() => { if (me && view === "home" && !drag) renderShelf(); }, 200); });
$("#shelf").addEventListener("click", e => {
  const a = e.target.closest("[data-arr]"); if (a) { const k = a.dataset.arr; arr = {k, ids:applyOrder(shelfLists()[k], SHELF[k]).map(g => g.id)}; renderShelf(); return; }
  if (!arr) return;
  const s = e.target.closest("[data-sort]"); if (s) { arr.ids = shelfSort(shelfLists()[arr.k], s.dataset.sort).map(g => g.id); renderShelf(); return; }
  if (e.target.closest("[data-arrx]")) { arr = null; renderShelf(); return; }
  if (e.target.closest("[data-arrok]")) {
    SHELF = Object.assign({}, SHELF, {[arr.k]:arr.ids}); arr = null; renderShelf();
    api.commit([{t:"set", p:["users", me.uid, "games", "__shelf"], data:{played:SHELF.played, want:SHELF.want, upd:Date.now()}}])
      .then(() => toast("書櫃排好了")).catch(err => toast(dbWhy(err)));
    syncShelf(true);     // 自己的順序先存好，再同步給朋友看
  }
});
// 拖曳：書背跟著手指走（可以拖到別層）。手指停在哪本書的左半邊就插到它前面、右半邊就插到它後面；
// 停在某一層最後一本的右邊、或最下層下面，就放到那層的最後／整排最後。手指靠近螢幕上下緣會自動捲動
function dragStep(){
  const {sp, row, x, y} = drag;
  sp.style.transform = "";
  const others = [...row.children].filter(b => b !== sp), step = parseFloat(getComputedStyle(row).getPropertyValue("--rowh")) + 13;
  let ref, hit = false;
  for (const b of others) {
    const r = b.getBoundingClientRect(), top = r.bottom - step + 13, bot = r.bottom + 13;
    if (y < top || y > bot) continue;                              // 不在這一層
    if (x >= r.left && x <= r.right) { ref = x < r.left + r.width / 2 ? b : b.nextElementSibling; hit = true; break; }
    const nx = b.nextElementSibling === sp ? sp.nextElementSibling : b.nextElementSibling;
    const nr = nx && nx.getBoundingClientRect();
    if (x > r.right && (!nx || nr.bottom > r.bottom + 1)) { ref = b.nextElementSibling; hit = true; break; }   // 這層最後一本的右邊（同一層的書底部都對齊在木板上，高度不同沒關係）
  }
  if (!hit && others.length && y > others[others.length - 1].getBoundingClientRect().bottom + 13) { ref = null; hit = true; }
  if (hit && ref !== sp && ref !== sp.nextElementSibling) row.insertBefore(sp, ref || null);
  const r = sp.getBoundingClientRect();
  sp.style.transform = `translate(${x - drag.gx - r.left}px,${y - drag.gy - r.top - 10}px)`;
}
function autoScroll(){
  if (!drag) return;
  const edge = 60, H = window.innerHeight, y = drag.y;
  const v = y < edge ? -Math.ceil((edge - y) / 5) : y > H - edge ? Math.ceil((y - H + edge) / 5) : 0;
  if (v) { const before = window.scrollY; window.scrollBy(0, v); if (window.scrollY !== before) dragStep(); }
  requestAnimationFrame(autoScroll);
}
$("#shelf").addEventListener("pointerdown", e => {
  const sp = e.target.closest(".rshelf.arr .bk"); if (!sp || e.button > 0) return;
  e.preventDefault(); const row = sp.parentElement, r = sp.getBoundingClientRect();
  drag = {sp, row, x:e.clientX, y:e.clientY, gx:e.clientX - r.left, gy:e.clientY - r.top, id:e.pointerId};
  try { sp.setPointerCapture(e.pointerId); } catch (_) {}
  sp.classList.add("drag"); dragStep(); requestAnimationFrame(autoScroll);
});
$("#shelf").addEventListener("pointermove", e => { if (drag && e.pointerId === drag.id) { drag.x = e.clientX; drag.y = e.clientY; dragStep(); } });
const endDrag = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const {sp, row} = drag; sp.style.transform = ""; sp.classList.remove("drag");
  if (arr) arr.ids = [...row.children].map(x => x.dataset.sid);
  drag = null;
};
$("#shelf").addEventListener("pointerup", endDrag); $("#shelf").addEventListener("pointercancel", endDrag);
/* ---------- 書櫃存成圖片 ----------
   在 canvas 上照書櫃的樣子重畫一次（厚度、高度、顏色、封面、評分都一樣），一層放不下就換下一層，存成 PNG。
   BGG 的封面要對方允許跨網域才能畫進圖片，不允許的那幾本就不畫封面（不會讓整張圖存不了） */
const mixHex = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b);
  return "#" + A.map((x, i) => Math.round(x * t + B[i] * (1 - t)).toString(16).padStart(2, "0")).join(""); };
const loadImg1 = src => new Promise(res => { if (!src) return res(null); const i = new Image(); if (!src.startsWith("data:")) i.crossOrigin = "anonymous";
  const t = setTimeout(() => res(null), 6000); i.onload = () => { clearTimeout(t); res(i); }; i.onerror = () => { clearTimeout(t); res(null); }; i.src = src; });
// BGG 的封面伺服器不讓別的網站拿來畫圖（沒有 CORS），先直接試，不行就透過 wsrv.nl（公開的圖片轉送服務，會加上允許的標頭）再拿一次
const loadImg = async src => (await loadImg1(src)) || (src && /^https:/.test(src) ? await loadImg1("https://wsrv.nl/?url=" + encodeURIComponent(src.replace(/^https:\/\//, ""))) : null);
const ROT = new Set([..."-－—–~～ー（）()「」『』[]【】<>《》〈〉"]);
async function shelfImage(){
  const {played, want} = shelfLists(), P = applyOrder(played, SHELF.played), Wt = applyOrder(want, SHELF.want);
  // 每層放幾本跟畫面上的書櫃一樣：照畫面上書櫃的寬度等比例放大
  const scr = document.querySelector("#shelf .rshelf"), sw = (scr && scr.clientWidth) || 380;
  const W = 1080, pad = 54, k = Math.min(3, Math.max(1.6, (W - pad * 2) / sw)), inner = (sw - 20) * k, ROWH = 204, PL = 13;
  const all2 = [...P, ...Wt];
  // 字型和封面先載好（中文字型是分片載入的，要把用到的字告訴瀏覽器）
  const text = all2.map(g => g.zh).join("") + myName() + "的桌遊書櫃玩過想玩款0123456789.・" + CAT_GROUPS.map(c => c[0]).join("") + NO_GROUP[0] + "桌遊吧";
  try { await Promise.race([Promise.all([document.fonts.load('900 40px "Noto Serif TC"', text), document.fonts.load(`${SPF.wt} 40px ${SPF.css}`, text), document.fonts.load(`${SPF.lw} 40px ${SPF.css}`, text), document.fonts.load('700 40px "Noto Sans TC"', text), document.fonts.load('400 40px "Noto Sans TC"', text), document.fonts.load("700 20px Rubik", "0123456789.")]), new Promise(r => setTimeout(r, 6000))]); } catch (_) {}
  const imgs = new Map(await Promise.all(all2.map(async g => [g.id, await loadImg(g.cover)])));
  const tiers = list => { const T = []; let row = [], x = 0;
    for (const g of list) { const w = spineSize(g).w * k + 3 * k; if (row.length && x + w > inner) { T.push(row); row = []; x = 0; } row.push(g); x += w; }
    if (row.length) T.push(row); return T; };
  const secs = [["玩過", P, "own"], ["想玩", Wt, "wp"]].filter(x => x[1].length).map(([t, L, cls]) => ({t, L, cls, T:tiers(L)}));
  // 圖例：一行放不下就換行
  const lgdRows = L => { const cnt = new Map(); for (const g of L) { const i = groupOf(g.id); cnt.set(i, (cnt.get(i) || 0) + 1); }
    return [...cnt].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([i, n]) => { const [l, c] = i < 0 ? NO_GROUP : CAT_GROUPS[i]; return {t:`${l} ${n}`, c}; }); };
  const cv = document.createElement("canvas"), ctx = cv.getContext("2d");
  ctx.font = '400 28px "Noto Sans TC"';
  const lgdLayout = items => { const out = []; let x = 0, y = 0; for (const it of items) { const w = 30 + ctx.measureText(it.t).width + 34; if (x && x + w > W - pad * 2) { x = 0; y += 44; } out.push(Object.assign({x, y}, it)); x += w; } return {out, h:y + 44}; };
  let H = pad + 90 + 56 + 30;
  for (const sc of secs) { sc.lg = lgdLayout(lgdRows(sc.L)); H += 70 + sc.T.length * (ROWH + PL) * k + 20 + sc.lg.h + 40; }
  H += 60 + pad;
  cv.width = W; cv.height = Math.ceil(H);
  // 背景：深色木紋感的漸層
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#33241a"); bg.addColorStop(1, "#1f150f"); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  let y = pad;
  ctx.fillStyle = "#f3e7da"; ctx.font = '900 64px "Noto Serif TC"'; ctx.textBaseline = "alphabetic"; ctx.fillText(`${myName()} 的桌遊書櫃`, pad, y + 64);
  y += 90; ctx.fillStyle = "#cdb9a6"; ctx.font = '400 30px "Noto Sans TC"'; ctx.fillText(`玩過 ${played.length} 款・想玩 ${want.length} 款`, pad, y + 30); y += 56 + 30;
  for (const sc of secs) {
    ctx.fillStyle = "#f3e7da"; ctx.font = '700 42px "Noto Sans TC"'; ctx.fillText(sc.t, pad, y + 44); y += 70;
    for (const row of sc.T) {
      const base = y + ROWH * k; let x = pad + 10 * k;   // 書櫃左右各留 10px（跟畫面一樣）
      for (const g of row) { drawSpine(ctx, g, x, base, k, sc.cls === "wp", imgs.get(g.id)); x += (spineSize(g).w + 3) * k; }
      ctx.fillStyle = "#d6a06a"; ctx.fillRect(pad, base, W - pad * 2, 3 * k);
      const pg = ctx.createLinearGradient(0, base + 3 * k, 0, base + PL * k); pg.addColorStop(0, "#9b6439"); pg.addColorStop(1, "#673f22");
      ctx.fillStyle = pg; ctx.fillRect(pad, base + 3 * k, W - pad * 2, 10 * k);
      y += (ROWH + PL) * k;
    }
    y += 20; ctx.font = '400 28px "Noto Sans TC"';
    for (const it of sc.lg.out) { ctx.fillStyle = mixHex(it.c, "#140b06", .55); ctx.fillRect(pad + it.x, y + it.y + 6, 18, 28); ctx.strokeStyle = "rgba(201,162,74,.6)"; ctx.lineWidth = 2; ctx.strokeRect(pad + it.x + 1, y + it.y + 7, 16, 26);
      ctx.fillStyle = "#cdb9a6"; ctx.fillText(it.t, pad + it.x + 30, y + it.y + 30); }
    y += sc.lg.h + 40;
  }
  ctx.fillStyle = "#8f7a68"; ctx.font = '400 26px "Noto Sans TC"'; ctx.fillText(`桌遊吧・${today().replace(/-/g, "/")}`, pad, y + 30);
  return cv;
}
function drawSpine(ctx, g, x, base, k, dim, img){
  const {w, h} = spineSize(g), W = w * k, Hh = h * k, top = base - Hh, c = bookColor(g.id);
  ctx.save();
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, top, W, Hh, [3 * k, 3 * k, k, k]) : ctx.rect(x, top, W, Hh);
  ctx.shadowColor = "rgba(0,0,0,.4)"; ctx.shadowBlur = 4 * k; ctx.shadowOffsetX = 2 * k;
  ctx.fillStyle = dim ? mixHex(c, "#2b1e17", .28) : mixHex(c, "#140b06", .55); ctx.fill(); ctx.shadowColor = "transparent";
  ctx.clip();
  if (!dim) { const sh = ctx.createLinearGradient(x, 0, x + W, 0); [[0, "rgba(0,0,0,.5)"], [.16, "rgba(0,0,0,0)"], [.46, "rgba(255,255,255,.13)"], [.78, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,.55)"]].forEach(([o, col]) => sh.addColorStop(o, col)); ctx.fillStyle = sh; ctx.fillRect(x, top, W, Hh); }
  else { ctx.strokeStyle = "rgba(201,162,74,.35)"; ctx.lineWidth = 3 * k; ctx.strokeRect(x, top, W, Hh); }
  // 上下兩條金線
  ctx.fillStyle = `rgba(201,162,74,${dim ? .35 : .85})`;
  for (const yy of [top + 5 * k, top + 9 * k, base - 5 * k, base - 9 * k]) ctx.fillRect(x, yy, W, k);
  // 書背上方的色帶：每本一樣高、一樣的位置；有封面就放封面中間的一段，沒有就是深一點的色帶
  const bx = x + 4 * k, bw = (w - 8) * k, bt = top + 12 * k, bh = 20 * k;
  if (img) {
    const iw = img.naturalWidth, ih = img.naturalHeight, q = Math.max(bw / iw, bh / ih), sw = bw / q, sh = bh / q;
    ctx.save(); ctx.globalAlpha = dim ? .55 : .95; ctx.globalCompositeOperation = "luminosity";
    ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, bx, bt, bw, bh); ctx.restore();
  } else { ctx.fillStyle = mixHex(c, "#0d0704", dim ? .22 : .38); ctx.fillRect(bx, bt, bw, bh); }
  ctx.strokeStyle = `rgba(201,162,74,${dim ? .4 : .75})`; ctx.lineWidth = k; ctx.strokeRect(bx + k / 2, bt + k / 2, bw - k, bh - k);
  const ty = top + SP_TOP * k;
  let by = base - SP_BOT * k;
  if (g.rating) {
    const t = String(g.rating); ctx.font = `700 ${11 * k}px Rubik, sans-serif`; const bw = Math.max(22 * k, ctx.measureText(t).width + 6 * k), bh = 17 * k;
    by -= bh; ctx.fillStyle = "#f1e2b8"; ctx.fillRect(x + (W - bw) / 2, by, bw, bh); ctx.strokeStyle = "#c9a24a"; ctx.lineWidth = k; ctx.strokeRect(x + (W - bw) / 2 + k / 2, by + k / 2, bw - k, bh - k);
    ctx.fillStyle = "#3a2611"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(t, x + W / 2, by + bh / 2 + k * .5);
  }
  // 書名：跟網頁同一套切法和字級（spineTitle），在書名範圍裡置中
  const tt = spineTitle(g.zh, spineRoom(g, h), w, SPF), fs = tt.fs * k, ls = tt.ls * k, cx = x + W / 2;
  const gold = ctx.createLinearGradient(x, 0, x + W, 0); [[0, "#b8862b"], [.45, "#f7e7a6"], [.6, "#d9ad45"], [1, "#9c7023"]].forEach(([o, col]) => gold.addColorStop(o, col));
  ctx.fillStyle = gold; ctx.globalAlpha = dim ? .75 : 1; ctx.shadowColor = "rgba(0,0,0,.8)"; ctx.shadowOffsetY = k; ctx.shadowBlur = k;
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${SPF.wt} ${fs}px ${SPF.css}`; const latF = `${SPF.lw} ${fs}px ${SPF.css}`, cjkF = ctx.font;
  // 跟網頁一樣在書名範圍裡置中：先量整段多高
  // 英文、數字（躺著的、直疊的、併一格的）用英文字型真的有的粗細（lw），中文用 wt
  const fontFor = sg => sg.k === "c" ? cjkF : latF;
  const room = spineRoom(g, h) * k, segPx = sg => sg.k === "s" ? (sg.t === "…" ? fs : (ctx.font = latF, ctx.measureText(sg.t).width)) + ls : (sg.t === " " ? .3 : 1) * fs + ls;
  let cy = ty + Math.max(0, (room - tt.segs.reduce((n, sg) => n + segPx(sg), 0)) / 2);
  const g2 = ctx.createLinearGradient(0, -W / 2, 0, W / 2); [[0, "#9c7023"], [.4, "#d9ad45"], [.55, "#f7e7a6"], [1, "#b8862b"]].forEach(([o, col]) => g2.addColorStop(o, col));
  for (const sg of tt.segs) {
    const a = segPx(sg); ctx.font = fontFor(sg);
    if (sg.k === "s") {
      // 躺著的字：向右轉 90 度，從上往下一個字接一個字（每個字後面多 1px 字距，跟網頁一樣）
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 2); ctx.textAlign = sg.t === "…" ? "center" : "left"; ctx.fillStyle = g2;
      ctx.fillText(sg.t, sg.t === "…" ? fs / 2 : 0, 0); ctx.restore(); cy += a; continue;
    }
    const my = cy + (a - ls) / 2;
    if (sg.k === "tcy") { const tw = ctx.measureText(sg.t).width, sx = Math.min(1, fs * .95 / tw); ctx.save(); ctx.translate(cx, my); ctx.scale(sx, 1); ctx.fillText(sg.t, 0, 0); ctx.restore(); }
    else if (ROT.has(sg.t) || sg.t === "…") { ctx.save(); ctx.translate(cx, my); ctx.rotate(Math.PI / 2); ctx.fillText(sg.t, 0, 0); ctx.restore(); }
    else if (sg.t !== " ") ctx.fillText(sg.t, cx, my);
    cy += a;
  }
  ctx.restore();
}
let shelfBlob = null, imgMeta = {};
// 圖片小視窗：書櫃和排名圖共用。make 畫出 canvas，m 是視窗標題、分享標題、檔名
async function openImage(make, m){
  imgMeta = m; const d = $("#imgD"), pic = $("#shPic"), st = $("#imgSt");
  $("#imgT").textContent = m.head; pic.alt = m.title;
  st.textContent = "畫圖中…"; st.hidden = false; pic.hidden = true; $("#imgShare").disabled = $("#imgSave").disabled = true; d.showModal();
  try {
    const cv = await make();
    shelfBlob = await new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error("toBlob")), "image/png"));
    if (pic.src.startsWith("blob:")) URL.revokeObjectURL(pic.src);
    pic.src = URL.createObjectURL(shelfBlob); pic.hidden = false; st.hidden = true;
    $("#imgShare").disabled = $("#imgSave").disabled = false;
    $("#imgShare").hidden = !(navigator.canShare && navigator.canShare({files:[new File([shelfBlob], "x.png", {type:"image/png"})]}));
  } catch (e) { console.error(e); st.textContent = "畫不出來，請再試一次。"; }
}
const openShelfImage = () => openImage(shelfImage, {head:"書櫃圖片", title:"我的桌遊書櫃", file:"桌遊書櫃"});
const shelfFile = () => new File([shelfBlob], `${imgMeta.file}-${today()}.png`, {type:"image/png"});
document.addEventListener("click", e => {
  if (e.target.closest("#shImg")) { openShelfImage(); return; }
  if (e.target.closest("#imgShare") && shelfBlob) { navigator.share({files:[shelfFile()], title:imgMeta.title}).catch(() => {}); return; }
  if (e.target.closest("#imgSave") && shelfBlob) { const a = document.createElement("a"); a.href = URL.createObjectURL(shelfBlob); a.download = shelfFile().name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
});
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
  const wantL = L.filter(wantNew).sort((a, b) => ((COMM[b.id] && COMM[b.id].avg) || 0) - ((COMM[a.id] && COMM[a.id].avg) || 0)).slice(0, 6);
  v.innerHTML = `<section class="band"><div class="in">
 <div class="stats">
  <div class="st"><span class="k">已購</span><b>${owned.length}</b><span class="u">款</span></div>
  <div class="st"><span class="k">平均給分</span><b>${avg}</b><span class="u">${rated.length} 款</span></div>
  <div class="st"><span class="k">這個月玩了</span><b>${monthGames}</b><span class="u">款</span></div>
  <div class="st"><span class="k">去過</span><b>${placeN}</b><span class="u">個地點</span></div>
 </div>
 <div class="home"><div>
  ${invHome()}
  ${ptHome()}
  <section class="panel"><h2>待評分${toRate.length ? `<small>${toRate.length}</small>` : ""}</h2><p class="hint">點星星直接評分</p>
   <ul class="rows">${toRate.length ? toRate.map(g => `<li><button type="button" class="nm" data-open="${esc(g.id)}"><b>${esc(g.zh)}</b></button>${starsHTML(0, g.id)}</li>`).join("") : `<li class="none">${played.length ? "玩過的都評完了。" : "還沒有玩過的記錄，評分或記一次遊玩就會出現在這裡。"}</li>`}</ul></section>
  <section class="panel"><h2>評分分布<button type="button" class="h2a" data-io>匯入 ›</button></h2>
   <div class="hist" role="img" aria-label="評分分布">${bins.map(b => `<div><em>${b.n || ""}</em><i style="height:${Math.round(b.n/mx*88)}px"></i><small>${Number.isInteger(b.x) ? b.x+"★" : ""}</small></div>`).join("")}</div></section>
 </div><div>
  <section class="panel"><h2>我的排行榜<a class="h2a" href="#tier">做成排名圖 ›</a></h2>
   <ol class="rank">${top.length ? top.map((g,i) => `<li><button type="button" class="rk" data-open="${esc(g.id)}"><span class="n">${i+1}</span><span class="nm"><b>${esc(g.zh)}</b></span><span class="s">${g.rating.toFixed(1)}</span><span class="bar"><i style="width:${g.rating/5*100}%"></i></span></button></li>`).join("") : '<li class="none">評過分的遊戲會在這裡排名。</li>'}</ol></section>

 </div></div></div></section>`;
}
/* ---------- 地點 ---------- */
const ICON = {
  shop:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v10h16V10M3 4h18l1 5a3 3 0 0 1-5.5 1.6A3 3 0 0 1 12 12a3 3 0 0 1-4.5-1.4A3 3 0 0 1 2 9z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20v-5h4v5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 4l9 7M5 10v10h14V10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 20v-6h4v6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  person:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.5 20c.8-3.8 3.9-6 7.5-6s6.7 2.2 7.5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="10" r="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>'};
const placeKey = x => { const n = (x.n || "").trim(); return (x.w || "x") + "|" + (x.w === "home" ? n.replace(/家$/, "") : x.w === "shop" ? shopCanon(n) : n).toLowerCase(); };
function placesFrom(list){
  const m = new Map();
  for (const g of list) for (const x of g.log || []) {
    const k = placeKey(x);
    let p = m.get(k); if (!p) { p = {k, w:x.w || "x", name:placeText(x) || "沒填地點", games:new Map(), last:""}; m.set(k, p); }
    if ((x.d || "") > p.last) p.last = x.d;
    let e = p.games.get(g.id); if (!e) { e = {g, last:""}; p.games.set(g.id, e); }
    if ((x.d || "") > e.last) e.last = x.d;
  }
  return [...m.values()].map(p => Object.assign(p, {been:true})).sort((a, b) => b.games.size - a.games.size || (b.last || "").localeCompare(a.last || ""));
}
const placesData = () => placesFrom(all());
// 地點分成「桌遊店」和「個人」兩頁（記住上次看哪一頁）；每個地點的遊戲清單預設收起，PLOPEN 記哪幾個展開了
let PLS = (() => { try { const v = localStorage.getItem("plSort"); return v === "n" || v === "last" ? v : "g"; } catch (_) { return "g"; } })();   // 地點排序：玩過最多款、去過最多次、最近去過
let plf = (() => { try { return localStorage.getItem("plf") === "me" ? "me" : "shop"; } catch (_) { return "shop"; } })(), PLC = new Map();
const PLOPEN = new Set();
function renderPlaces(){
  const v = $("#view");
  if (loading()) { v.innerHTML = '<section class="band"><div class="in"><p class="ls">載入中…</p></div></section>'; return; }
  const raw = $("#q").value.trim(), t = raw.toLowerCase(), L = all();
  const hitName = (zh, en) => !t || [zh, en].some(x => (x || "").toLowerCase().includes(t));
  // 我的地點，加上朋友公開的桌遊店
  const map = new Map(placesData().filter(p => p.name !== "沒填地點").map(p => [p.k, {k:p.k, w:p.w, name:p.name, been:p.been, last:p.last, rows:new Map([...p.games.values()].map(e => [e.g.id, {id:e.g.id, g:e.g, zh:e.g.zh, en:e.g.en, been:true, last:e.last, fu:0}])), fusers:new Set()}]));
  for (const sh of SHOPS.values()) {
    const p = map.get(sh.k) || {k:sh.k, w:"shop", name:sh.name, last:"", rows:new Map(), fusers:new Set()};
    sh.users.forEach(u => p.fusers.add(u));
    for (const ge of sh.games.values()) { const r = p.rows.get(ge.id) || {id:ge.id, g:mine[ge.id] ? all().find(x => x.id === ge.id) : null, zh:ge.zh, en:ge.en, last:"", fu:0}; r.fu = ge.users.size; r.fh = ge.has ? ge.has.size : 0; p.rows.set(ge.id, r); }
    map.set(sh.k, p);
  }
  // 記在「哪裡玩得到」的桌遊店或朋友家（想玩的標「想玩・」、玩過還想再玩的標「想再玩・」，想玩排比較前面）
  for (const g of L) for (const x of g.avail || []) {
    const k = placeKey(x), p = map.get(k) || {k, w:x.w, name:placeText(x), last:"", rows:new Map(), fusers:new Set()};
    const r = p.rows.get(g.id) || {id:g.id, g, zh:g.zh, en:g.en, last:"", fu:0}; r.av = true; r.want = wantNew(g); r.again = wantAgain(g); p.rows.set(g.id, r); map.set(k, p);
  }
  PLC = map;
  const PV = ptPlaces();      // 每個地點的聚會次數、跟誰去過
  let P = [...map.values()].map(p => Object.assign(p, {nWant:[...p.rows.values()].filter(r => r.want).length, nAgain:[...p.rows.values()].filter(r => r.again).length})).map(p => Object.assign(p, {score:[...p.rows.values()].filter(r => r.been).length * 10 + p.fusers.size + p.nWant * 3 + p.nAgain}));
  if (t) P = P.map(p => p.name.toLowerCase().includes(t) ? p : Object.assign({}, p, {rows:new Map([...p.rows].filter(([, r]) => hitName(r.zh, r.en)))})).filter(p => p.rows.size);
  const pvN = p => (PV.get(p.k) || {n:0}).n, byG = (a, b) => b.score - a.score || (b.last || "").localeCompare(a.last || "");
  P.sort(PLS === "n" ? (a, b) => pvN(b) - pvN(a) || byG(a, b) : PLS === "last" ? (a, b) => (b.last || "").localeCompare(a.last || "") || byG(a, b) : byG);
  // 「我家」和「我的收藏」合成一張：已購的遊戲加上在我家玩過的
  const meK = placeKey(ME_HOME), homeP = P.find(p => p.k === meK);
  const owned = L.filter(g => g.own === "owned"), ownShown = !t || "我家我的收藏".includes(t) ? owned : owned.filter(g => hitName(g.zh, g.en));
  const homeRows = new Map(homeP ? homeP.rows : []);
  for (const g of ownShown) { const r = homeRows.get(g.id) || {id:g.id, g, zh:g.zh, en:g.en, last:"", fu:0}; r.own = true; homeRows.set(g.id, r); }
  const P2 = P.filter(p => p.k !== meK);
  const nShop = P2.filter(p => p.w === "shop").length, nMe = P2.filter(p => p.w !== "shop").length + (homeRows.size ? 1 : 0);
  const shown = P2.filter(p => plf === "shop" ? p.w === "shop" : p.w !== "shop");
  const mine0 = P.filter(p => p.been).length, friendsOnly = P.filter(p => !p.been && p.fusers.size).length;
  // 我沒記錄的遊戲（朋友提到的）：封面跟遊戲頁同一套（libCover），BGG 分片還沒讀過的先讀，讀到就重畫
  needBX(P.flatMap(p => [...p.rows.values()].filter(r => !r.g).map(r => r.id)), true);
  const cov = r => r.g ? coverHTML(r.g, "sm") : coverHTML({id:r.id, zh:r.zh, cover:libCover(r.id)}, "sm");
  const row = (r, info) => `<li><button type="button" ${r.g ? `data-open="${esc(r.id)}"` : `data-game="${esc(r.id)}"`}>${cov(r)}<span><b>${esc(r.zh)}</b><small>${esc(info)}</small></span></button></li>`;
  const info = r => [r.av ? (r.want ? "想玩・" : r.again ? "想再玩・" : "") + (((r.g && r.g.avail || []).find(x => x.w === "home" && placeKey(x) === r.pk)) ? availText(r.g.avail.find(x => x.w === "home" && placeKey(x) === r.pk)) : "這裡有") : "", r.been ? `我玩過${r.last ? "（最近 " + fmtD(r.last) + "）" : ""}` : "", r.fu ? `朋友 ${r.fu} 人玩過` : "", r.fh ? `朋友說這裡有` : "", r.g && r.g.rating ? `我給 ${r.g.rating.toFixed(1)}` : ""].filter(Boolean).join("・");
  const adm = amAdmin();
  const card = p => { const rows = [...p.rows.values()].map(r => Object.assign(r, {pk:p.k})).sort((a, b) => (b.want ? 1e6 : 0) + (b.again ? 5e5 : 0) + (b.av ? 1e5 : 0) + (b.been ? 10 : 0) + b.fu - ((a.want ? 1e6 : 0) + (a.again ? 5e5 : 0) + (a.av ? 1e5 : 0) + (a.been ? 10 : 0) + a.fu));
    const pv = PV.get(p.k), head = [`${rows.length} 款`, pv ? `聚會 ${pv.n} 次` : "", p.been ? `我玩過 ${rows.filter(r => r.been).length} 款` : p.w === "home" ? "還沒一起玩過" : "我還沒去過", p.fusers.size ? `朋友 ${p.fusers.size} 人` : "", p.nWant ? `想玩 ${p.nWant} 款` : "", adm && p.w === "shop" && shopHid(p.name) ? "朋友看不到" : ""].filter(Boolean).join("・");
    return `<article class="pc${p.been ? "" : " fr"}"><header><i class="pi k-${p.w}">${ICON[p.w === "home" ? "person" : p.w] || ICON.x}</i><div><h3>${esc(p.name)}</h3><p>${esc(head)}</p></div>${adm && p.w === "shop" ? `<button type="button" class="pe" data-ped="${esc(p.k)}" aria-label="整理「${esc(p.name)}」">整理</button>` : ""}</header>${p.w === "shop" ? shopBox(p.name) : ""}${ptPlaceBox(pv, p.k, p.name)}${fold(p.k, rows.length, rows.map(r => row(r, info(r))).join(""))}</article>`; };
  // 遊戲清單折疊：按一下展開／收起；搜尋時直接展開，才看得到符合的遊戲
  const fold = (k, n, lis) => { const open = !!t || PLOPEN.has(k); return `<button type="button" class="pgt" data-pgt="${esc(k)}" aria-expanded="${open}"><span>${open ? "收起" : "展開"} ${n} 款遊戲</span><i aria-hidden="true"></i></button><ul class="pg"${open ? "" : " hidden"}>${lis}</ul>`; };
  const ownInfo = r => r.own ? ["已購", r.been ? info(r) : (r.g.played ? "玩過" : "還沒玩過") + (r.g.rating ? `・我給 ${r.g.rating.toFixed(1)}` : "")].join("・") : info(r);
  const ownCard = (plf === "me" && homeRows.size) ? (() => { const rows = [...homeRows.values()].map(r => Object.assign(r, {pk:meK})).sort((a, b) => (b.own ? 1 : 0) - (a.own ? 1 : 0) || (b.been ? 1 : 0) - (a.been ? 1 : 0) || (a.zh || "").localeCompare(b.zh || "", "zh-Hant"));
    const nOwn = rows.filter(r => r.own).length, nBeen = rows.filter(r => r.been).length;
    const pv = PV.get(meK), head = [nOwn ? `收藏 ${nOwn} 款，隨時都能玩` : "", nBeen ? `在這裡玩過 ${nBeen} 款` : "", pv ? `聚會 ${pv.n} 次` : ""].filter(Boolean).join("・");
    return `<article class="pc mine"><header><i class="pi k-home">${ICON.home}</i><div><h3>我家</h3><p>${esc(head)}</p></div></header>${ptPlaceBox(pv, meK, "我家")}${fold(meK, rows.length, rows.map(r => row(r, ownInfo(r))).join(""))}</article>`; })() : "";
  v.innerHTML = `<section class="band"><div class="in">
 <div class="lh"><h2>地點</h2><p class="ls">我去過 ${mine0} 個地點${friendsOnly ? `・朋友另外去過 ${friendsOnly} 家桌遊店` : ""}${t ? `・搜尋「${esc(raw)}」` : ""}</p></div>
 <div class="fl"><span class="seg3 pf" role="group" aria-label="地點類型">${[["shop", "桌遊店", nShop], ["me", "個人", nMe]].map(([k, l, n]) => `<button type="button" data-pf="${k}" aria-pressed="${plf === k}">${l}${n ? ` <small>${n}</small>` : ""}</button>`).join("")}</span><span class="fine">${plf === "shop" ? "桌遊店大家都看得到" : "個人的地點只有你看得到"}</span><label>排序<select id="plSort">${[["g", "玩過最多款"], ["n", "聚會最多次"], ["last", "最近去過"]].map(([k, l]) => `<option value="${k}"${PLS === k ? " selected" : ""}>${l}</option>`).join("")}</select></label></div>
 <div class="pgrid">${ownCard}${shown.map(card).join("") || (ownCard ? "" : `<p class="empty">${t ? "沒有符合的地點或遊戲。" : plf === "shop" ? "還沒有桌遊店。在遊戲的「遊玩記錄」新增一次並選桌遊店，就會出現在這裡。" : "還沒有個人的地點。在遊戲的「遊玩記錄」選朋友家或其他地點，就會出現在這裡。"}</p>`)}</div>
 ${adm && plf === "shop" ? `<p class="pfx">管理者：桌遊店右上角的「整理」可以填地址、營業時間、費用，也可以改名、合併或不顯示，只改大家看到的內容，不會動到任何人的記錄。${plCount() ? `<button type="button" class="lnk" data-plist>整理過的 ${plCount()} 個店名 ›</button>` : ""}</p>` : ""}
</div></section>`;
}
// 桌遊店的資訊（管理者手填）和 Google 地圖連結，大家都看得到
function shopBox(name){
  const i = shopInfo(name), tel = (i.tel || "").replace(/[^\d+]/g, "");
  const L = [["地址", esc(i.addr || "")], ["營業", esc(i.hours || "")], ["費用", esc(i.fee || "")], ["電話", i.tel ? (tel ? `<a href="tel:${esc(tel)}">${esc(i.tel)}</a>` : esc(i.tel)) : ""], ["備註", esc(i.memo || "")]].filter(x => x[1]);
  return `<div class="pinf">${L.length ? `<dl>${L.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>` : ""}<a class="pmap" href="${esc(mapHref(name, i))}" target="_blank" rel="noopener">在 Google 地圖看${i.map ? "" : "（用店名搜尋）"} ↗</a></div>`;
}
$("#view").addEventListener("click", e => {
  const b = e.target.closest("[data-pf]"); if (b) { plf = b.dataset.pf; try { localStorage.setItem("plf", plf); } catch (_) {} renderPlaces(); return; }
  // 展開／收起只改這一張卡，不重畫整頁（不會跳）
  const tg = e.target.closest("[data-pgt]");
  if (tg) { const k = tg.dataset.pgt, open = tg.getAttribute("aria-expanded") !== "true", ul = tg.nextElementSibling;
    if (open) PLOPEN.add(k); else PLOPEN.delete(k);
    tg.setAttribute("aria-expanded", String(open)); ul.hidden = !open; tg.querySelector("span").textContent = (open ? "收起 " : "展開 ") + ul.children.length + " 款遊戲"; return; }
  const ed = e.target.closest("[data-ped]"); if (ed && amAdmin()) { openPL(ed.dataset.ped); return; }
  if (e.target.closest("[data-plist]") && amAdmin()) openPL("");
});

$("#view").addEventListener("change", e => { if (e.target.id !== "plSort") return; PLS = e.target.value; try { localStorage.setItem("plSort", PLS); } catch (_) {} renderPlaces(); });

/* ---------- 聚會 ----------
   一場聚會＝哪天、在哪裡、跟誰、玩了哪幾款（v163，文字版；照片、分享給朋友先不做）。
   遊戲、分數還是記在每款遊戲自己的 log 裡（多一個 pt＝聚會編號），所以場數（一筆算一場）、地點、書櫃照舊會動，不用重複輸入；
   聚會自己的資料（日期、地點、跟誰、這場的紀錄）存在 users/{我}/games/__p{編號}：id 有「__」不會被當成一款遊戲，只有自己看得到，規則不用改。
   在遊戲頁記的（沒有 pt）照「同一天＋同一地點」自動排成一場，只是顯示、不改資料；補上跟誰玩才會存成聚會，沿用原本那幾筆，場數不會多。
   日期和地點以聚會為準：遊戲頁裡屬於聚會的那筆不能改日期地點，要到聚會改；遊戲、紀錄以 log 為準，兩邊都能改 */
const PTK = "__p", WD = "日一二三四五六";
let PTS = {};       // 聚會編號 → {d, w, n, who:[{n 名字, u 帳號}], m 紀錄, at 新增時間, upd, nw:{遊戲 id: 這場帶進來之前的狀態}}
function normPt(v){
  v = v && typeof v === "object" ? v : {};
  const who = [], seen = new Set();
  for (const x of Array.isArray(v.who) ? v.who : []) { const n = s0(x && x.n, 20).trim(), u = s0(x && x.u, 128), k = u || shk(n); if (!n || seen.has(k)) continue; seen.add(k); who.push(u ? {n, u} : {n}); }
  const nw = {}; if (v.nw && typeof v.nw === "object") for (const k of Object.keys(v.nw)) if (okId(k) && /^[nuw]$/.test(v.nw[k])) nw[k] = v.nw[k];
  return {d:/^\d{4}-\d{2}-\d{2}$/.test(v.d) ? v.d : "", w:v.w === "shop" || v.w === "home" ? v.w : "", n:s0(v.n, 40).trim(), who:who.slice(0, 30), m:s0(v.m, 500).trim(), at:numv(v.at) || 0, upd:numv(v.upd) || 0, nw, ...(v.wx && !who.length ? {wx:1} : {})};
}
function ptFromCloud(o){ const n = {}; for (const k in o) if (k.startsWith(PTK) && okPt(k.slice(PTK.length))) n[k.slice(PTK.length)] = normPt(o[k]); PTS = n; }
// 玩伴 {n, u}：u＝從名單選的網站上的朋友（帳號 ID，他改暱稱這裡也跟著變）；沒有 u＝自己輸入的名字。
// 統計時，輸入的名字跟網站上某個朋友的暱稱一樣就算同一個人；要傳東西給對方（邀請、分享）只能用 u，不能用猜的
let WIX = null;
function whoIdx(){
  if (WIX && WIX.p === profiles) return WIX.m;
  const m = new Map(); for (const [u, p] of Object.entries(profiles)) { if (me && u === me.uid) continue; const k = shk(p.name); if (k) m.set(k, m.has(k) ? "" : u); }
  WIX = {p:profiles, m}; return m;
}
const whoUid = x => x.u && profiles[x.u] ? x.u : whoIdx().get(shk(x.n)) || "";
const whoKey = x => { const u = whoUid(x); return u ? "u:" + u : "n:" + shk(x.n); };
const whoName = x => { const u = whoUid(x); return u ? profiles[u].name || x.n : x.n; };
const isMeName = n => { const k = shk(n); return k === "我" || (!!me && k === shk(myName())); };
const whoUniq = L => { const s = new Set(); return L.filter(x => { const k = whoKey(x); if (s.has(k)) return false; s.add(k); return true; }); };
const whoTxt = L => whoUniq(L).map(whoName).join("、");
// 計分板存進紀錄的「計分：PH 88（贏）、小美 76、我 63」（scMemo 寫的，v114 起都是這個寫法）→ 一起玩的人（自己不算）。只認「計分：」開頭的那行，手寫的分數不猜
function memoWho(m){
  const L = [];
  for (const ln of String(m || "").split("\n")) {
    const t = /^\s*計分(?:（低分贏）)?\s*[：:]\s*(.+)$/.exec(ln); if (!t) continue; let cur = "";
    for (const s of t[1].split("、")) { cur = cur ? cur + "、" + s : s; const r = /^\s*(\S.*?)\s+(?:-?\d+(?:\.\d+)?|沒記到)(?:（贏）|（第\d+名）)?\s*$/.exec(cur); if (!r) continue; cur = ""; const n = r[1].slice(0, 20); if (isMeName(n)) continue; const u = uidOf(n); L.push(u ? {n:profiles[u].name || n, u} : {n}); }
  }
  return whoUniq(L);
}
// 早期的記錄只有最後玩的日期、沒有每場紀錄：補成一筆
function logRows(g){
  if (!g) return []; if ((g.log && g.log.length) || !g.played) return g.log || [];
  return g.last ? [{d:g.last, w:"", n:""}] : [];
}
// 全部聚會：存過的（p）加上照日期和地點自動排的（k 開頭是「~」），新的在前面，沒填日期的在最後
function ptGroups(){
  const m = new Map(), by = new Map(), key = x => x.d + "|" + placeKey(x);
  for (const [id, p] of Object.entries(PTS).sort((a, b) => a[1].at - b[1].at)) { const e = {k:id, p, d:p.d, w:p.w, n:p.n, who:p.who, m:p.m, at:p.at, rows:[]}; m.set(id, e); if (p.d && !by.has(key(p))) by.set(key(p), e); }
  for (const id of Object.keys(mine)) for (const x of logRows(mine[id])) {
    let e = x.pt ? m.get(x.pt) : null;
    if (!e) { if (!x.d) continue; const k = key(x); e = by.get(k); if (!e) { e = {k:"~" + k, p:null, d:x.d, w:x.w, n:x.n, who:[], m:"", at:0, rows:[]}; by.set(k, e); m.set(e.k, e); } }
    e.rows.push({id, x});
  }
  // 沒記跟誰玩、但有計分的：從計分紀錄帶入（只是顯示，按「編輯」儲存才寫進聚會）；存檔時特地清空過的（wx）不帶
  for (const e of m.values()) if (!e.who.length && !(e.p && e.p.wx)) { const L = whoUniq(e.rows.flatMap(r => memoWho(r.x.m))).slice(0, 30); if (L.length) { e.who = L; e.auto = true; } }
  return [...m.values()].sort((a, b) => (b.d || "").localeCompare(a.d || "") || b.at - a.at);
}
// 遊戲頁的一筆遊玩屬於哪一場聚會（有編號的照編號，沒有的照同一天＋同一地點）
const ptOfRow = (x, G) => (x.pt && G.find(e => e.k === x.pt)) || (x.d && G.find(e => e.d === x.d && placeKey(e) === placeKey(x))) || null;
const ptFind = k => ptGroups().find(e => e.k === k) || null;
const gmName = id => (introFor(id) || {}).zh || (mine[id] && mine[id].zh) || "未命名";
const gmCover = (id, zh) => coverHTML({id, zh, cover:(mine[id] && mine[id].cover) || libCover(id)}, "sm");
// 一場裡的遊戲：同一款記了好幾筆就合在一起，c＝幾筆（玩了幾場）
function ptGames(e){
  const m = new Map();
  for (const {id, x} of e.rows) { const g = m.get(id) || {id, zh:gmName(id), c:0, f:false, memo:[]}; g.c++; if (x.f) g.f = true; if (x.m) g.memo.push(x.m); m.set(id, g); }
  return [...m.values()];
}
function mates(G){
  const m = new Map();
  for (const e of G) for (const w of whoUniq(e.who)) {
    const k = whoKey(w), o = m.get(k) || {k, name:whoName(w), uid:whoUid(w), n:0, last:"", games:new Map(), places:new Map()};
    o.n++; if ((e.d || "") > o.last) o.last = e.d;
    for (const g of ptGames(e)) { const r = o.games.get(g.id) || {id:g.id, zh:g.zh, n:0, last:""}; r.n++; if ((e.d || "") > r.last) r.last = e.d; o.games.set(g.id, r); }
    const pn = placeText(e); if (pn) { const pk = placeKey(e), r = o.places.get(pk) || {name:pn, n:0}; r.n++; o.places.set(pk, r); }
    m.set(k, o);
  }
  return [...m.values()];
}
const byN = (a, b) => b.n - a.n || (b.last || "").localeCompare(a.last || "") || a.name.localeCompare(b.name, "zh-Hant");
const nTxt = L => L.map(x => `<b>${esc(x.name)}</b> ${x.n} 次`).join("、");
const ptWD = d => { const [y, m, x] = d.split("-").map(Number); return WD[new Date(y, m - 1, x).getDay()]; };
const ptDate = d => d ? `${fmtD(d)}（${ptWD(d)}）` : "沒填日期";

/* 聚會分頁（遊玩裡的小分頁）：時間軸、玩伴 */
const PT_N = 30;
let PTAB = "time", PTF = null, ptShown = PT_N, PTSORT = (() => { try { return localStorage.getItem("ptSort") === "last" ? "last" : "n"; } catch { return "n"; } })();   // PTF：只看跟某個人（who）或某個地點（pl）的聚會
function ptCard(e){
  const G = ptGames(e), pl = placeText(e), who = whoTxt(e.who), zh = G.map(g => g.zh + (g.c < 2 ? "" : ` ${g.c} 場`)).join("、");
  const day = e.d ? `<b>${+e.d.slice(8)}</b><small>週${ptWD(e.d)}</small>` : "<b>?</b><small>沒日期</small>";
  return `<button type="button" class="ptc" data-pt="${esc(e.k)}"><span class="ptd">${day}</span><span class="ptb"><b class="ptp">${esc(pl || "沒填地點")}</b>${who ? `<span class="ptw">跟 ${esc(who)}</span>` : `<span class="ptw no">＋ 補上跟誰玩</span>`}${G.length ? `<span class="ptcv">${G.slice(0, 5).map(g => gmCover(g.id, g.zh)).join("")}${G.length > 5 ? `<i>+${G.length - 5}</i>` : ""}</span><small class="ptz">${esc(zh)}</small>` : '<small class="ptz">還沒記玩了什麼</small>'}</span></button>`;
}
function meetShell(){
  $("#view").innerHTML = `<section class="band"><div class="in" id="ptV"><div class="lh"><h2>聚會</h2><nav class="subt" id="subt" aria-label="分類"></nav><p class="ls" id="ptLs"></p></div>
 <div class="fl ptfl"><button type="button" class="btn" data-ptnew>＋ 記一場聚會</button><span class="seg3 pf" role="group" aria-label="看哪一種" id="ptSeg"></span></div>
 <div id="ptB"></div></div></section>`;
}
function renderMeet(){
  if (!$("#ptV")) { meetShell(); renderTabs(); }
  const box = $("#ptB"); if (loading()) { box.innerHTML = '<p class="ls">載入中…</p>'; return; }
  const G = ptGroups(), M = mates(G), t = $("#q").value.trim().toLowerCase(), hit = L => !t || L.some(x => (x || "").toLowerCase().includes(t));
  needBX(G.flatMap(e => e.rows.map(r => r.id)), true);
  $("#ptLs").textContent = G.length ? `${G.length} 場・跟 ${M.length} 個人玩過${t ? `・搜尋「${$("#q").value.trim()}」` : ""}` : "哪天、在哪裡、跟誰、玩了什麼";
  $("#ptSeg").innerHTML = [["time", "時間軸", 0], ["mates", "玩伴", M.length]].map(([k, l, n]) => `<button type="button" data-ptab="${k}" aria-pressed="${PTAB === k}">${l}${n ? ` <small>${n}</small>` : ""}</button>`).join("");
  if (PTAB === "mates") { renderMates(box, M, hit); return; }
  const L = G.filter(e => (!PTF || (PTF.t === "who" ? e.who.some(w => whoKey(w) === PTF.k) : placeKey(e) === PTF.k)) && hit([placeText(e), whoTxt(e.who), e.m, e.d, fmtD(e.d), ...ptGames(e).flatMap(g => [g.zh, mine[g.id] && mine[g.id].en])]));
  const chip = PTF ? `<div class="fchips"><button type="button" data-ptf0>${esc(PTF.t === "who" ? "跟 " + PTF.n : PTF.n)}<i aria-hidden="true">×</i><span class="sr">移除篩選</span></button><span class="fine">${L.length} 場</span></div>` : "";
  if (!L.length) { box.innerHTML = chip + `<div class="empty"><span>${G.length ? "沒有符合的聚會。" : "還沒有聚會。按「＋ 記一場聚會」，選日期、地點、跟誰玩，再挑玩了哪幾款，那幾款的遊玩記錄會一起記好。在遊戲頁記過日期的，也會自動排進來。"}</span></div>`; return; }
  let h = "", ym = null; const cnt = {}; L.forEach(e => { const k = (e.d || "").slice(0, 7); cnt[k] = (cnt[k] || 0) + 1; });
  for (const e of L.slice(0, ptShown)) { const k = (e.d || "").slice(0, 7); if (k !== ym) { ym = k; h += `<h3 class="ptm">${k ? `${+k.slice(0, 4)} 年 ${+k.slice(5)} 月` : "沒填日期"}<small>${cnt[k]} 場</small></h3>`; } h += ptCard(e); }
  const nod = Object.values(mine).reduce((n, g) => n + logRows(g).filter(x => !x.d && !(x.pt && PTS[x.pt])).length, 0);
  box.innerHTML = chip + `<div class="ptl">${h}</div>` + (L.length > ptShown ? `<button type="button" class="btn ghost ptmore" data-ptmore>再看 ${Math.min(PT_N, L.length - ptShown)} 場</button>` : nod && !PTF && !t ? `<p class="pfx">另外有 ${nod} 筆遊玩記錄沒填日期，所以沒有排進來。</p>` : "");
}
function renderMates(box, M, hit){
  const L = M.filter(o => hit([o.name, ...[...o.games.values()].map(g => g.zh), ...[...o.places.values()].map(p => p.name)])).sort(PTSORT === "last" ? (a, b) => (b.last || "").localeCompare(a.last || "") || byN(a, b) : byN);
  if (!L.length) { box.innerHTML = `<div class="empty"><span>${M.length ? "沒有符合的玩伴。" : "還沒有玩伴。在聚會裡補上跟誰玩，這裡就會統計一起玩過幾次、玩過什麼、去過哪裡。以前的記錄沒有記跟誰玩，打開那場聚會就能補。"}</span></div>`; return; }
  box.innerHTML = `<div class="fl"><label>排序<select id="ptSort"><option value="n"${PTSORT === "n" ? " selected" : ""}>一起玩最多次</option><option value="last"${PTSORT === "last" ? " selected" : ""}>最近一起玩</option></select></label></div><div class="pgrid">${L.map(o => {
    const gs = [...o.games.values()].sort((a, b) => b.n - a.n || (b.last || "").localeCompare(a.last || "")), ps = [...o.places.values()].sort((a, b) => b.n - a.n), k = "m|" + o.k, open = PLOPEN.has(k) || !!$("#q").value.trim();
    return `<article class="pc ptmc"><header><i class="av" style="${o.uid ? avStyle(o.uid) : `background:${hue(o.name)};color:#fff`}">${esc(first(o.name))}</i><div><h3>${esc(o.name)}</h3><p>一起玩 <b>${o.n}</b> 次${o.last ? `・最近 ${esc(fmtD(o.last))}` : ""}</p></div></header>${ps.length ? `<p class="ptpl">一起去過：${nTxt(ps)}</p>` : ""}<button type="button" class="lnk ptgo" data-ptf="who" data-k="${esc(o.k)}" data-n="${esc(o.name)}">看這 ${o.n} 場聚會 ›</button>${gs.length ? `<button type="button" class="pgt" data-pgt="${esc(k)}" aria-expanded="${open}"><span>${open ? "收起" : "展開"} ${gs.length} 款遊戲</span><i aria-hidden="true"></i></button><ul class="pg"${open ? "" : " hidden"}>${gs.map(g => `<li><button type="button" data-game="${esc(g.id)}">${gmCover(g.id, g.zh)}<span><b>${esc(g.zh)}</b><small>一起玩過 ${g.n} 次${g.last ? `（最近 ${esc(fmtD(g.last))}）` : ""}</small></span></button></li>`).join("")}</ul>` : ""}</article>`; }).join("")}</div>`;
}
$("#view").addEventListener("change", e => { if (e.target.id !== "ptSort") return; PTSORT = e.target.value; try { localStorage.setItem("ptSort", PTSORT); } catch {} renderMeet(); });
// 地點頁：每個地點去過幾次、跟誰去過（地點 key → {n, last, who}）
function ptPlaces(){
  const m = new Map();
  for (const e of ptGroups()) { if (!placeText(e)) continue; const k = placeKey(e), o = m.get(k) || {n:0, last:"", who:new Map()}; o.n++; if ((e.d || "") > o.last) o.last = e.d;
    for (const w of whoUniq(e.who)) { const wk = whoKey(w), r = o.who.get(wk) || {name:whoName(w), n:0}; r.n++; o.who.set(wk, r); } m.set(k, o); }
  return m;
}
// 地點卡片上的那一段：跟誰去過、看這幾場聚會
const ptPlaceBox = (o, k, name) => !o ? "" : `<div class="ptpl">${o.who.size ? `跟誰去過：${nTxt([...o.who.values()].sort(byN))}` : ""}<button type="button" class="lnk ptgo" data-ptf="pl" data-k="${esc(k)}" data-n="${esc(name)}">看這 ${o.n} 場聚會 ›</button></div>`;
// 總覽的「聚會」：最近 3 場和「記一場聚會」
function ptHome(){
  const G = ptGroups();
  return `<section class="panel ptpn"><h2>聚會${G.length ? `<small>${G.length}</small>` : ""}${G.length ? '<a class="h2a" href="#meet">全部 ›</a>' : ""}</h2>${G.length ? `<div class="ptl">${G.slice(0, 3).map(ptCard).join("")}</div>` : '<p class="hint">一次記好哪天、在哪裡、跟誰、玩了哪幾款。</p>'}<button type="button" class="btn ghost" data-ptnew>＋ 記一場聚會</button></section>`;
}

/* 朋友送來的計分（invites，to＝我）：總覽最上面列出來。按「加入我的紀錄」帶進聚會（那天、跟誰玩、這款和分數），按儲存才存、同時刪掉邀請；
   那天已經記過這款的話分數接到那一筆，不會多一場。「略過」直接刪掉。規則不能幫別人寫記錄，所以一定要本人按 */
let INV = {}, ivArm = "";
function invFrom(o){
  const n = {};
  for (const [k, x] of Object.entries(o || {})) { if (!x || !me || x.to !== me.uid || typeof x.by !== "string" || !okId(String(x.g || ""))) continue;
    n[k] = {k, by:x.by, at:numv(x.at) || 0, d:/^\d{4}-\d{2}-\d{2}$/.test(x.d) ? x.d : "", g:x.g, zh:s0(x.zh, 200) || x.g, m:s0(x.m, MEMO_MAX).trim(),
      who:(Array.isArray(x.who) ? x.who : []).filter(w => w && typeof w.n === "string" && w.n.trim()).slice(0, 20).map(w => typeof w.u === "string" && w.u ? {n:w.n.trim().slice(0, 20), u:w.u} : {n:w.n.trim().slice(0, 20)})}; }
  INV = n;
}
const invL = () => Object.values(INV).sort((a, b) => b.at - a.at);
const invId = v => { const bm = /^bgg-(\d+)$/.exec(v.g), known = mine[v.g] || shared[v.g] || CATI[v.g] || COMM[v.g], cn = !known && /^c-/.test(v.g); return {id:cn ? v.g : canon(v.g), cn, bid:bm && !known ? +bm[1] : 0}; };
function invHome(){
  const L = invL(); if (!L.length) return "";
  return `<section class="panel ivpn"><h2>朋友送來的計分<small>${L.length}</small></h2>${L.map(v => { const {id} = invId(v), had = !!v.d && logRows(mine[id]).some(x => x.d === v.d);
    return `<div class="ivc"><p class="ivh"><i class="av" style="${avStyle(v.by)}">${esc(first(nameOf(v.by)))}</i><span><b>${esc(nameOf(v.by))}</b> 送來${v.d ? ` ${esc(ptDate(v.d))}` : ""}玩的<b>${esc(v.zh)}</b></span></p>${v.m ? `<p class="ivm">${esc(v.m)}</p>` : ""}${had ? '<p class="fine ivhd">你這天已經記過這款，加入的話分數會寫進那一場，不會多算一場。</p>' : ""}<div class="row ivb"><button type="button" class="btn ghost sm" data-ivno="${esc(v.k)}">${ivArm === v.k ? "確定略過？" : "略過"}</button><button type="button" class="btn sm" data-ivok="${esc(v.k)}">加入我的紀錄</button></div></div>`; }).join("")}</section>`;
}
function invDel(k){ if (!INV[k]) return; delete INV[k]; refresh(); api.commit([{t:"del", p:["invites", k]}]).catch(e => console.error(e)); }
function invAccept(k, sep){
  const v = INV[k]; if (!v) return; if (loading()) { toast("資料還在載入，請稍等一下"); return; }
  const {id, cn, bid} = invId(v), G = ptGroups(), d = v.d && v.d <= today() ? v.d : today();
  // 那天已經記過這款（不管在哪）就用那一場；沒有的話，那天有聚會就加進去
  const e = sep ? null : G.find(x => x.d === d && x.rows.some(r => canon(r.id) === id)) || G.find(x => x.d === d && x.p) || null;
  ptDraft(e); const D = PD; D.inv = k; ivArm = "";
  if (e) D.join = [placeText(e), e.who.length ? "跟 " + whoTxt(e.who) : ""].filter(Boolean).join("，") || ptGames(e).map(x => x.zh).join("、"); else D.d = d;
  for (const w of v.who) { if (me && w.u === me.uid) continue; const x = w.u && profiles[w.u] ? {n:profiles[w.u].name, u:w.u} : mkWho(w.n); if (!x.u && isMeName(x.n)) continue; if (!D.who.some(y => whoKey(y) === whoKey(x)) && D.who.length < 30) D.who.push(x); }
  const g = D.G.find(x => (x.cn ? x.id : canon(x.id)) === id);
  if (g) { if (v.m && !(g.m || "").includes(v.m)) g.m = [g.m, v.m].filter(Boolean).join("\n").slice(0, MEMO_MAX); }
  else { if (bid) needBX([id], true); D.G.push({id, zh:cn ? v.zh : (introFor(id) || {}).zh || v.zh, bid, cn, f:!(mine[id] && mine[id].played), m:v.m, mo:false}); }
  ptShow(); loadIndex();
}
$("#view").addEventListener("click", e => {
  const ok = e.target.closest("[data-ivok]"); if (ok) { invAccept(ok.dataset.ivok, false); return; }
  const no = e.target.closest("[data-ivno]"); if (no) { const k = no.dataset.ivno; if (ivArm !== k) { ivArm = k; no.textContent = "確定略過？"; return; } ivArm = ""; invDel(k); }
});

/* 一場聚會的視窗：先看（mode v），按「編輯」才改（mode e） */
const ptD = $("#ptD");
let PD = null;
function ptShow(){ ptPaint(); if (ptD.open) ptD.close(); ptD.showModal(); ptD.scrollTop = 0; }
function ptOpenView(k){ if (!ptFind(k)) { toast("找不到這場聚會，可能已經改過了"); return; } PD = {k, mode:"v"}; ptShow(); }
// 編輯用的草稿。rows0＝這場原本的幾筆遊玩；G＝這場的遊戲（r 是 rows0 的第幾筆，沒有 r 的是新加的）
function ptDraft(e){
  const rows0 = e ? e.rows.map(({id, x}) => ({id, j:JSON.stringify(x)})) : [];
  PD = {k:e ? e.k : "", id:e && e.p ? e.k : "", mode:"e", d:e ? e.d : today(), who:e ? whoUniq(e.who).map(x => ({...x})) : [], w:e ? e.w : "", n:e ? e.n : "", nw:false, m:e ? e.m : "", rows0,
    G:e ? e.rows.map(({id, x}, r) => ({id, zh:gmName(id), bid:0, cn:false, f:!!x.f, m:x.m || "", mo:false, r})) : [], all:false, arm:false, busy:false, sc:false, join:""};
  PD.known = knownPlaces(); if (PD.w || PD.n) if (!PD.known.some(y => placeKey(y) === placeKey(PD))) PD.known.push({w:PD.w, n:PD.n, c:0});
  const G = ptGroups(); PD.sug = whoSug(G); PD.lastWho = (G.find(x => x.who.length && x.k !== PD.k) || {who:[]}).who;
}
// 選人的名單（聚會和遊戲頁共用）：一起玩過的照次數、網站上的朋友、計分板名單上的
function whoSug(G){
  const sug = mates(G).sort(byN).map(o => o.uid ? {n:o.name, u:o.uid} : {n:o.name});
  for (const [u, p] of Object.entries(profiles)) if (!(me && u === me.uid) && !REMOVED.has(u) && p.name) sug.push({n:p.name, u});
  for (const n of SPN) if (!isMeName(n)) sug.push(mkWho(n));
  return whoUniq(sug);
}
const mkWho = n => { n = String(n || "").trim().slice(0, 20); const u = whoIdx().get(shk(n)); return u ? {n:profiles[u].name, u} : {n}; };
function ptNew(){ if (loading()) { toast("資料還在載入，請稍等一下"); return; } ptDraft(null); ptShow(); loadIndex(); }
function ptEdit(){
  const e = ptFind(PD.k); if (!e) return;
  // 從遊戲頁點進來的：遊戲頁裡有沒存的修改要先存，不然會被蓋掉
  if (ed.open) { if (edState() !== edSnap) { toast("遊戲頁有還沒儲存的修改，先回去按「儲存」再改聚會"); return; } ed.close(); }
  ptDraft(e); ptPaint(); ptD.scrollTop = 0; loadIndex();
}
function ptPaint(){
  if (!PD) return; if (PD.mode === "e") { ptPaintEdit(); return; }
  const e = ptFind(PD.k); if (!e) { if (ptD.open) ptD.close(); return; }
  const G = ptGames(e), pl = placeText(e), who = whoUniq(e.who);
  $("#ptT").textContent = "聚會";
  $("#ptBd").innerHTML = `<div class="ptvh"><b>${esc(ptDate(e.d))}</b><span>${ICON[e.w === "home" ? "home" : e.w === "shop" ? "shop" : "x"]}${esc(pl || "沒填地點")}</span></div>
  <section class="fs"><h3>跟誰玩${who.length ? `<small>${who.length + 1} 個人（含我）${e.auto ? "・從計分帶入" : ""}</small>` : ""}</h3>${who.length ? `<div class="ptwl">${who.map(w => { const u = whoUid(w), n = whoName(w); return `<span><i class="av" style="${u ? avStyle(u) : `background:${hue(n)};color:#fff`}">${esc(first(n))}</i>${esc(n)}</span>`; }).join("")}</div>` : '<p class="hint">還沒記跟誰玩。</p>'}</section>
  <section class="fs"><h3>玩了什麼<small>${G.length ? G.length + " 款" : ""}</small></h3>${G.length ? `<ul class="pg ptgv">${G.map(g => `<li><button type="button" data-game="${esc(g.id)}">${gmCover(g.id, g.zh)}<span><b>${esc(g.zh)}</b><small>${esc([g.c < 2 ? "" : g.c + " 場", g.f ? "第一次玩" : "", mine[g.id] && mine[g.id].rating ? `我給 ${mine[g.id].rating.toFixed(1)}` : ""].filter(Boolean).join("・"))}</small>${g.memo.map(m => `<span class="ptmm">${esc(m)}</span>`).join("")}</span></button>${ptScBtn(e, g)}</li>`).join("")}</ul>` : '<p class="hint">還沒記玩了什麼。</p>'}</section>
  ${e.m ? `<section class="fs"><h3>這場的紀錄</h3><p class="ptnt">${esc(e.m)}</p></section>` : ""}
  ${e.p ? "" : `<p class="fine ptau">這場是照你在遊戲頁記的日期和地點自動排的。${e.auto ? "跟誰玩要改的話按「編輯」，存檔後" : "補上跟誰玩之後"}會存成聚會，用的是原本那幾筆，不會多記。</p>`}`;
  $("#ptFt").innerHTML = `<button type="button" class="btn ghost" data-close>關閉</button><span class="gap"></span><button type="button" class="btn" id="ptEd">${e.who.length ? "編輯" : "補上跟誰玩"}</button>`;
}
/* 從聚會直接計分：玩家帶入這場的人（加上自己），算完存回同一場的那一款，不會多一筆。
   SC.pt＝從哪一場開始的 {k 聚會, d 日期, p 地點}；還沒存成聚會的那種存檔後編號會變，所以也用日期和地點找 */
const SCLN = /^\s*計分(（低分贏）)?\s*[：:]/m;
let SCBK = "";   // 從聚會打開計分畫面的：收起來就回到那場聚會
function scPt(S = SC){
  const p = S && S.pt; if (!p) return null; const G = ptGroups(), id = S.gid ? canon(S.gid) : "";
  return G.find(e => e.k === p.k) || (p.d && (G.find(e => e.d === p.d && placeKey(e) === p.p) || G.find(e => e.d === p.d && e.rows.some(r => canon(r.id) === id)))) || null;
}
// 這場聚會的這款正在計分的那一場（沒有就是 null）；別款、別場的計分各自留著，互不影響
const scHere = (e, id) => { const c = canon(id); return SCS.find(S => S.pt && S.gid && canon(S.gid) === c && (scPt(S) || {}).k === e.k) || null; };
function ptScBtn(e, g){
  const S = scHere(e, g.id), tx = S ? (S.end ? "看結果" : "繼續計分") : "計分";
  return `<button type="button" class="btn ghost sm ptsb${S ? " on" : ""}" data-ptsc="${esc(g.id)}" aria-label="${esc(g.zh)}${S && S.end ? "看計分結果" : tx}">${tx}</button>`;
}
function ptScore(id){
  const e = ptFind(PD.k); if (!e) return; if (loading()) { toast("資料還在載入，請稍等一下"); return; }
  const on = scHere(e, id); if (!on && !scRoom()) return;
  if (ed.open) { if (edState() !== edSnap) { toast("遊戲頁有還沒儲存的修改，先回去按「儲存」再計分"); return; } ed.close(); }
  if (on) SC = on;
  else {
    const n = [SPN.find(isMeName) || myName()];
    for (const w of whoUniq(e.who)) { const x = whoName(w), u = whoUid(w); if (isMeName(x) || n.includes(x) || n.length >= 20) continue; if (u && uidOf(x) !== u) setU(x, u); n.push(x); }
    // 高分贏還是低分贏：照這款上次的計分紀錄，沒有就高分贏（結果那頁可以改）
    const old = logRows(mine[id]).filter(x => SCLN.test(x.m || "")).sort((a, b) => (b.d || "").localeCompare(a.d || ""))[0];
    const S = scNew({id, zh:gmName(id), bid:0, cn:false}, n, scCatsFor(id).length ? "c" : scModeSaved(), !!old && !!SCLN.exec(old.m)[1]);
    S.pt = {k:e.k, d:e.d, p:placeKey(e)}; scAdd(S); paintSC();
  }
  const k = PD.k; ptD.close(); SCBK = k; openSC();
  if (!on && SC.n.length < 2) { plOpen(); toast("這場還沒記跟誰玩，先加一起玩的人"); }
}
// 分數接在原本寫的紀錄後面，原本的字一定留著；放不下明細就只寫總分
function scJoin(old, m){
  old = (old || "").trimEnd(); if (!old) return m;
  const L = [m, m.split("\n")[0]].map(x => old + "\n" + x), ok = L.find(x => x.length <= MEMO_MAX);
  if (!ok) setTimeout(() => toast(`這款的紀錄快滿了（最多 ${MEMO_MAX} 字），分數沒有全部寫進去，存之前看一下`), 0);
  return ok || L[1].slice(0, MEMO_MAX);
}
function ptPlaceOpts(){
  const D = PD, sel = D.nw ? "new" : D.w || D.n ? "k" + D.known.findIndex(y => placeKey(y) === placeKey(D)) : "", o = (y, i) => `<option value="k${i}"${sel === "k" + i ? " selected" : ""}>${esc(placeText(y))}</option>`;
  const grp = (label, f) => { const L = D.known.map((y, i) => [y, i]).filter(([y]) => f(y)); return L.length ? `<optgroup label="${label}">${L.map(([y, i]) => o(y, i)).join("")}</optgroup>` : ""; };
  return `<option value=""${sel ? "" : " selected"}>不填地點</option>` + grp("桌遊店", y => y.w === "shop" && !shopHid(y.n)) + grp("個人", y => y.w === "home") + grp("其他", y => !y.w || (y.w === "shop" && shopHid(y.n))) + `<option value="new"${sel === "new" ? " selected" : ""}>＋ 其他地點…</option>`;
}
function ptPaintEdit(){
  const D = PD;
  $("#ptT").textContent = D.back ? "分數存回這場聚會" : D.k ? (D.join ? (D.d === today() ? "加進今天的聚會" : "加進那天的聚會") : "編輯聚會") : "記一場聚會";
  $("#ptBd").innerHTML = `${D.back ? `<p class="ptjn">「${esc(D.back)}」的分數已經寫進下面這款的紀錄，看過沒問題就按「儲存」。</p>` : D.join ? `<p class="ptjn">${D.d === today() ? "今天" : esc(ptDate(D.d))}已經有一場聚會（${esc(D.join)}），${D.inv ? "分數直接寫進這場" : "這款直接加進去"}。<button type="button" class="lnk" data-ptsep>分開記成另一場</button></p>` : ""}
  <section class="fs"><h3>哪天玩的</h3><span class="ldw${D.d ? " has" : ""}"><input type="date" class="ld" id="ptDt" value="${esc(D.d)}" aria-label="日期"><button type="button" class="clr" data-ptdc aria-label="清除日期">×</button></span></section>
  <section class="fs"><h3>跟誰玩<small id="ptWn"></small></h3><div id="ptWl"></div><div class="spin ptin"><input id="ptWi" maxlength="20" placeholder="其他人的名字，按 Enter 加入" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="其他人的名字"><button type="button" class="btn ghost" data-ptwa>加入</button></div></section>
  <section class="fs"><h3>在哪裡玩</h3><select id="ptPl" aria-label="地點">${ptPlaceOpts()}</select><div id="ptPn"></div></section>
  <section class="fs"><h3>玩了什麼<small id="ptGn"></small></h3><ul class="log" id="ptGl"></ul><div id="ptSd"></div><div class="ptpk"><p class="pl">加一款遊戲</p><div id="ptPk">${gpHTML(null)}</div></div></section>
  <section class="fs"><h3>這場的紀錄<small>選填，只有你看得到</small></h3><textarea id="ptMo" rows="3" maxlength="500" placeholder="誰贏了、發生什麼好笑的事…" aria-label="這場的紀錄">${esc(D.m)}</textarea></section>
  <p class="fine">日期、跟誰玩、個人地點和紀錄只有你看得到。玩過哪些遊戲、桌遊店的店名，跟在遊戲頁記一樣，朋友看得到。</p>
  <p class="pwarn" id="ptWr" role="status" hidden></p>`;
  $("#ptFt").innerHTML = `${D.k && !D.sc ? '<button type="button" class="btn ghost" id="ptDl">刪除</button>' : ""}<span class="gap"></span><button type="button" class="btn ghost" data-ptcancel>取消</button><button type="button" class="btn" id="ptOk">儲存</button>`;
  fillPlaceLists(); ptPaintWho(); ptPaintNew(); ptPaintGs();
}
const whoCnt = L => L.length ? `已選 ${L.length} 人，不用選自己` : "點名字選人，不用選自己";
// 點名字選人：D＝{who 選了誰, sug 名單, lastWho 上次跟誰, all 全部列出來}
function whoChips(D){
  const on = new Set(D.who.map(whoKey)), A = whoUniq([...D.who.filter(x => !D.sug.some(y => whoKey(y) === whoKey(x))), ...D.sug]), N = 14;
  const show = D.all || A.length <= N + 2 ? A : A.filter((x, i) => i < N || on.has(whoKey(x)));
  const last = !D.who.length && D.lastWho.length ? `<button type="button" class="lnk ptlw" data-ptlw>跟上次一樣：${esc(whoTxt(D.lastWho))}</button>` : "";
  return (A.length ? `<div class="tp">${show.map(x => `<button type="button" data-ptw="${esc(whoKey(x))}" aria-pressed="${on.has(whoKey(x))}">${whoUid(x) ? `<i class="av ptw0" style="${avStyle(whoUid(x))}">${esc(first(whoName(x)))}</i>` : ""}${esc(whoName(x))}</button>`).join("")}${show.length < A.length ? `<button type="button" class="lnk" data-ptall>還有 ${A.length - show.length} 個</button>` : ""}</div>` : '<p class="hint">還沒有名單，在下面輸入名字。</p>') + last;
}
// 輸入的名字（可以用頓號一次好幾個）加進 L，回傳加了幾個
function whoType(raw, L){
  let n = 0;
  for (const x of String(raw || "").split(/[、,，;；\/／\n]+/).map(x => x.trim()).filter(Boolean)) { if (isMeName(x)) { toast("不用加自己"); continue; } const w = mkWho(x), k = whoKey(w); if (!w.n || L.some(y => whoKey(y) === k)) continue; if (L.length >= 30) { toast("最多 30 個人"); break; } L.push(w); n++; }
  return n;
}
function ptPaintWho(){ $("#ptWn").textContent = whoCnt(PD.who); $("#ptWl").innerHTML = whoChips(PD); }
function ptWhoAdd(raw){ if (whoType(raw, PD.who)) ptPaintWho(); }
// 「＋ 其他地點」：選桌遊店或個人，再輸入名字
function ptPaintNew(){ const D = PD; $("#ptPn").innerHTML = D.nw ? `<span class="nwp ptnp"><span class="seg3" role="group" aria-label="地點類型">${Object.entries(WHERE).map(([k, t]) => `<button type="button" data-ptpw="${k}" aria-pressed="${D.w === k}">${t}</button>`).join("")}</span><input id="ptPi" type="search" enterkeyhint="done" maxlength="40" value="${esc(D.n)}" list="${D.w === "home" ? "dl-home" : "dl-shop"}" placeholder="${LPH[D.w] || LPH.shop}" aria-label="${LPH[D.w] || LPH.shop}" autocomplete="off" autocorrect="off" spellcheck="false"></span>` : ""; }
// 這款有沒有別的「第一次玩」（不是這場的）：有的話就不問
const ptHasFirst = (id, D) => { const own = new Set(D.rows0.filter(r => r.id === id).map(r => r.j)); return logRows(mine[id]).some(x => x.f && !own.has(JSON.stringify(x))); };
function ptPaintGs(){
  const D = PD, seen = new Set();
  $("#ptGn").textContent = D.G.length ? new Set(D.G.map(g => g.id)).size + " 款" : "";
  $("#ptGl").innerHTML = D.G.map((g, i) => { const dup = seen.has(g.id); seen.add(g.id); const memo = g.mo || g.m;
    return `<li class="ptg" data-i="${i}">${gmCover(g.id, g.zh)}<b>${esc(g.zh)}</b><button type="button" class="lx" data-ptgx aria-label="拿掉${esc(g.zh)}">×</button><div class="ptgo">${dup || ptHasFirst(g.id, D) ? "" : `<label class="tog"><input type="checkbox" data-ptgf${g.f ? " checked" : ""}><span>第一次玩</span></label>`}${memo ? "" : '<button type="button" class="mb" data-ptgm>寫分數、紀錄</button>'}</div>${memo ? `<textarea class="lm" rows="2" maxlength="${MEMO_MAX}" placeholder="分數、角色、這場的策略…（只有你看得到）" aria-label="${esc(g.zh)}的紀錄">${esc(g.m)}</textarea>` : ""}</li>`; }).join("");
  // 同一天在遊戲頁記過、還不在這場裡的：點一下加進來（用原本那筆，不會多一場）
  const took = D.rows0.filter(r => r.add).map(r => r.id + r.j);
  D.same = D.d ? ptGroups().filter(e => !e.p && e.d === D.d && e.k !== D.k).flatMap(e => e.rows.map(({id, x}) => ({id, x, pl:placeText(e), j:JSON.stringify(x)}))).filter(s => { const i = took.indexOf(s.id + s.j); if (i < 0) return true; took.splice(i, 1); return false; }) : [];
  $("#ptSd").innerHTML = D.same.length ? `<p class="pl ptsl">這天在遊戲頁也記了 <span class="fine">點一下加進這場，不會重複算</span></p><div class="tp spsug">${D.same.map((s, i) => `<button type="button" data-ptsd="${i}">＋ ${esc(gmName(s.id))}${s.pl ? `（${esc(s.pl)}）` : ""}</button>`).join("")}</div>` : "";
  const q = $("#ptPk .gpq"); if (q && !q.value.trim()) gpPaint(q);
  ptWarn();
}
const ptGone = () => { const keep = new Set(PD.G.map(g => g.r)); return PD.rows0.filter((r, i) => !keep.has(i) && !r.add); };
function ptWarn(){ const w = $("#ptWr"); if (!w) return; const L = [...new Set(ptGone().map(r => gmName(r.id)))]; w.hidden = !L.length && !PD.arm;
  w.textContent = PD.arm ? (PD.rows0.length ? `會一起刪掉${[...new Set(PD.rows0.map(r => gmName(r.id)))].map(n => `「${n}」`).join("")}這場的遊玩記錄；評分和心得不會刪。` : "") : L.length ? `存檔後會刪掉${L.map(n => `「${n}」`).join("")}這場的遊玩記錄；評分和心得不會刪。` : ""; if (!w.textContent) w.hidden = true; }
function ptAddGame(p){
  const D = PD, id = p.cn ? p.id : canon(p.id);
  const n = D.G.filter(g => g.id === id).length; if (n) toast(`「${p.zh}」加了第 ${n + 1} 場`);     // 同一款再加一次＝又玩了一場，一筆算一場
  if (p.bid) needBX([id], true);
  D.G.push({id, zh:p.cn ? p.zh : (introFor(id) || {}).zh || p.zh, bid:p.bid, cn:p.cn, f:!n && !(mine[id] && mine[id].played), m:"", mo:false});
  $("#ptPk .gpq").value = ""; ptPaintGs();
}

/* 存檔：聚會自己一份，加上裡面每款遊戲的記錄。回傳 {ops, apply}；G 是空的而且 del 就是刪掉整場 */
async function ptPlan(D, del){
  const now = Date.now(), pid = D.id || now.toString(36) + Math.random().toString(36).slice(2, 6), old = PTS[pid] || null;
  const nw = {}; for (const [k, v] of Object.entries((old && old.nw) || {})) nw[canon(k)] = v;
  const pl = D.nw && !D.n.trim() ? {w:"", n:""} : {w:D.w, n:D.n.trim()}, cid = id => mine[id] ? id : canon(id), G = del ? [] : D.G, W = [];
  const kept = new Set(G.filter(g => g.r != null).map(g => g.r)), row = g => log0([{d:D.d, w:pl.w, n:pl.n, f:g.f ? 1 : 0, m:g.m, pt:pid}])[0];
  for (const id of new Set([...D.rows0.map(r => cid(r.id)), ...G.map(g => cid(g.id))])) {
    const g0 = mine[id] || null, mineG = G.filter(g => cid(g.id) === id), log = logRows(g0).map(x => ({...x})), used = new Set(), hadF = log.some(x => x.f);
    const at = j => log.findIndex((x, i) => !used.has(i) && JSON.stringify(x) === j), add = [];
    for (const g of mineG) { const i = g.r == null ? -1 : at(D.rows0[g.r].j); if (i < 0) add.push(g); else { used.add(i); log[i] = row(g); } }
    D.rows0.forEach((r, k) => { if (cid(r.id) !== id || kept.has(k)) return; const i = at(r.j); if (i >= 0) { used.add(i); log[i] = r.add ? log[i] : null; } });
    for (const g of add) {
      // 這天在遊戲頁已經記過同一款（地點一樣或沒填）：就是同一場，用那一筆。從計分板來的是剛玩完的一場，一定是新的
      const i = g.sc || !D.d ? -1 : log.findIndex((x, i) => x && !used.has(i) && !(x.pt && PTS[x.pt]) && x.d === D.d && (placeKey(x) === placeKey(pl) || (!x.w && !x.n)));
      if (i < 0) { used.add(log.length); log.push(row(g)); } else { used.add(i); log[i] = row({...g, f:g.f || x0(log[i]).f, m:[x0(log[i]).m, g.m].filter(Boolean).join("\n")}); }
    }
    const L = log.filter(Boolean); { let f = false; L.sort((a, b) => (a.pt === pid) - (b.pt === pid)).forEach(x => { if (x.f) { if (f) delete x.f; f = true; } }); }   // 第一次玩只會有一筆，原本就有的優先
    L.sort((a, b) => (b.d || "").localeCompare(a.d || ""));
    let o = g0 ? {...g0, tags:[...g0.tags], avail:g0.avail.map(x => ({...x}))} : null, gone = false, meta = null;
    if (!o) { const g = mineG[0]; if (!g) continue; const t = introFor(id) || {};
      o = {zh:g.cn ? g.zh : t.zh || g.zh, en:g.cn ? "" : t.en || "", year:t.year ?? null, pmin:t.pmin ?? null, pmax:t.pmax ?? null, time:t.time ?? null, wt:t.wt ?? null, tags:[], played:false, plays:null, first:"", last:"", log:[], want:false, rating:null, note:"", own:"", price:null, bought:"", shop:"", budget:null, prio:2, added:now, cover:"", avail:[]}; }
    if (mineG.length) { if (!o.played) { nw[id] = !g0 ? "n" : g0.want ? "w" : "u"; o.played = true; o.want = false; } }
    else if (!L.length && nw[id] && o.rating == null && !o.note && !o.tags.length) {
      // 因為這場才變成玩過的，拿掉後改回原本的樣子（本來沒有的就整筆拿掉；後來評過分、寫過心得的留著）
      const s = nw[id]; if (s === "n" && !o.own && !o.avail.length && !o.cover && !o.want) gone = true; else { o.played = false; if (s === "w") o.want = true; } }
    if (!mineG.length) delete nw[id];
    const fe = L.find(x => x.f);
    Object.assign(o, o.played ? {log:L, first:fe ? fe.d : hadF ? "" : o.first, last:(L.find(x => x.d) || {}).d || ""} : {log:[], first:"", last:""});
    if (!g0 && /^bgg-\d+$/.test(id) && !shared[id]) { meta = await ioMeta({id, o}); const t = introFor(id) || {}; CORE.forEach(k => { if (k !== "zh" && o[k] == null && t[k] != null) o[k] = t[k]; }); if (!o.en) o.en = meta.en; }
    o = norm(o); if (g0 && !gone && JSON.stringify({...o, upd:0}) === JSON.stringify({...g0, upd:0})) continue;
    o.upd = now; W.push({id, o, old:g0, gone, meta});
  }
  const doc = del ? null : normPt({d:D.d, w:pl.w, n:pl.n, who:D.who, m:D.m, at:old ? old.at : now, upd:now, nw, wx:!D.who.length && D.G.some(g => memoWho(g.m).length)});
  const delG = id => [{t:"del", p:["users", me.uid, "games", id]}, ...(reviews[id + "__" + me.uid] ? [{t:"del", p:["reviews", id + "__" + me.uid]}] : [])];
  const pdoc = v => v ? {t:"set", p:["users", me.uid, "games", PTK + pid], data:v} : {t:"del", p:["users", me.uid, "games", PTK + pid]};
  // 復原用：心得的時間要維持原本的
  const ats = Object.fromEntries(W.map(x => { const r = reviews[x.id + "__" + me.uid]; return [x.id, r ? (r.rating || r.note ? revT(r) : r.at || 0) : 0]; }));
  return {pid, W, ops:() => [...W.flatMap(x => x.gone ? delG(x.id) : opsFor(x.id, x.o, x.meta)), ...(doc || old ? [pdoc(doc)] : [])],
    apply(){ for (const x of W) { if (x.gone) { delete mine[x.id]; delete reviews[x.id + "__" + me.uid]; } else { putLocal(x.id, x.o, x.meta); if (/^c-/.test(x.id) && !shared[x.id]) shared[x.id] = normMeta({zh:x.o.zh, en:x.o.en, by:me.uid, eby:me.uid, eupd:now}); } } if (doc) PTS[pid] = doc; else delete PTS[pid]; },
    undo(){ const ops = [...W.filter(x => x.old).flatMap(x => opsFor(x.id, x.old, null, ats[x.id])), ...(old ? [pdoc(old)] : [])]; for (const x of W) if (x.old) putLocal(x.id, x.old, null); if (old) PTS[pid] = old; buildComm(); refresh(); return commit(ops); }};
}
const x0 = x => x || {};
async function ptSave(){
  const D = PD; if (!D || D.mode !== "e" || D.busy) return; if (loading()) { toast("資料還在載入，請稍等一下"); return; }
  const wi = $("#ptWi"); if (wi && wi.value.trim()) { ptWhoAdd(wi.value); wi.value = ""; }
  if (D.d && D.d > today()) { toast("這天還沒到，請改成玩的那天"); return; }
  if (!D.who.length && !D.G.length && !D.n.trim() && !D.m.trim()) { toast("至少記一樣：跟誰玩、在哪裡，或玩了什麼"); return; }
  const b = $("#ptOk"); D.busy = true; b.disabled = true;
  try {
    const P = await ptPlan(D, false), ops = P.ops(); if (PD !== D) return;
    if (D.inv && INV[D.inv]) { ops.push({t:"del", p:["invites", D.inv]}); delete INV[D.inv]; }
    P.apply(); ptD.close(); if (D.sc) { scDrop(scGet(D.sc)); paintSC(); }
    buildComm(); refresh();
    const r = await commit(ops); if (r === "ok") toast("這場聚會已存到雲端", view === "meet" ? "" : "看聚會", () => { PTAB = "time"; PTF = null; location.hash = "meet"; });
  } catch (x) { console.error(x); toast("沒有存成功，請再試一次"); }
  finally { D.busy = false; b.disabled = false; }
}
async function ptDelete(){
  const D = PD, b = $("#ptDl"); if (!D.arm) { D.arm = true; b.textContent = "確定刪除？"; b.classList.add("armed"); ptWarn(); const w = $("#ptWr"); if (!w.hidden) w.scrollIntoView({block:"nearest"}); return; }
  if (D.busy) return; D.busy = true;
  const P = await ptPlan(D, true), ops = P.ops(); P.apply(); ptD.close(); buildComm(); refresh();
  const r = await commit(ops); if (r === "ok") toast("已刪除這場聚會", "復原", () => P.undo());
}
// 計分板「存進聚會」：帶入遊戲、分數、玩家，日期是開始計分那天（先保存、過幾天才記完的也是）。那天已經有一場就加進那場（可以改成分開記）
function scToMeet(sep){
  const g = scGame(); if (!g) { const q = scD.querySelector(".gpq"); if (q) q.focus(); toast("先選這場玩的是哪一款遊戲"); return; }
  if (loading()) { toast("資料還在載入，請稍等一下"); return; }
  scRemember(); SCBK = ""; if (scD.open) { kpClose(); scD.close(); }
  // 從聚會開始計分的：存回那一場（以前的日期也是）；那場已經刪掉的話就用那天
  const day = scDay(), back = scPt(), e = back || (sep ? null : ptGroups().find(x => x.d === day) || null), id = g.cn ? g.id : canon(g.id);
  ptDraft(e); const D = PD; D.sc = SC.id; if (!e) D.d = day; if (back) D.back = g.zh; else if (e) D.join = [placeText(e), e.who.length ? "跟 " + whoTxt(e.who) : ""].filter(Boolean).join("，") || ptGames(e).map(x => x.zh).join("、");
  for (const n of SC.n) if (!isMeName(n)) { const u = uidOf(n), w = u ? {n:profiles[u].name, u} : mkWho(n); if (!D.who.some(y => whoKey(y) === whoKey(w))) D.who.push(w); }
  // 那場裡已經有這款：寫進那一筆（記了好幾筆的，先找還沒計分的），不會多一場
  const L = back ? D.G.filter(x => canon(x.id) === id) : [], hit = L.find(x => !SCLN.test(x.m)) || L[L.length - 1];
  if (hit) hit.m = scJoin(hit.m, scMemo());
  else D.G.push({id, zh:g.zh, bid:g.bid, cn:g.cn, f:!(mine[id] && mine[id].played) && !D.G.some(x => x.id === id), m:scMemo(), mo:false, sc:true});
  ptShow(); loadIndex();
}
ptD.addEventListener("click", e => {
  const t = e.target, D = PD; if (!D) return;
  if (t.closest("#ptEd")) { ptEdit(); return; }
  const sb = t.closest("[data-ptsc]"); if (sb) { ptScore(sb.dataset.ptsc); return; }
  if (D.mode !== "e") return;
  if (t.closest("#ptOk")) { ptSave(); return; }
  if (t.closest("#ptDl")) { ptDelete(); return; }
  if (t.closest("[data-ptcancel]")) { if (D.k && !D.sc && !D.inv && ptFind(D.k)) { PD = {k:D.k, mode:"v"}; ptPaint(); ptD.scrollTop = 0; } else ptD.close(); return; }
  if (t.closest("[data-ptsep]")) { if (D.inv) invAccept(D.inv, true); else scToMeet(true); return; }
  if (t.closest("[data-ptdc]")) { D.d = ""; $("#ptDt").value = ""; $("#ptDt").parentElement.classList.remove("has"); ptPaintGs(); return; }
  const w = t.closest("[data-ptw]"); if (w) { const k = w.dataset.ptw, i = D.who.findIndex(x => whoKey(x) === k); if (i >= 0) D.who.splice(i, 1); else { const x = D.sug.find(y => whoKey(y) === k); if (x) D.who.push({...x}); } ptPaintWho(); return; }
  if (t.closest("[data-ptall]")) { D.all = true; ptPaintWho(); return; }
  if (t.closest("[data-ptlw]")) { D.who = whoUniq(D.lastWho).map(x => ({...x})); ptPaintWho(); return; }
  if (t.closest("[data-ptwa]")) { const i = $("#ptWi"); ptWhoAdd(i.value); i.value = ""; i.focus(); return; }
  const pw = t.closest("[data-ptpw]"); if (pw) { D.w = pw.dataset.ptpw; ptPaintNew(); return; }
  const sd = t.closest("[data-ptsd]"); if (sd) { const s = D.same[+sd.dataset.ptsd]; D.rows0.push({id:s.id, j:s.j, add:true}); D.G.push({id:s.id, zh:gmName(s.id), bid:0, cn:false, f:!!s.x.f, m:s.x.m || "", mo:false, r:D.rows0.length - 1}); for (const w of memoWho(s.x.m)) if (D.who.length < 30 && !D.who.some(y => whoKey(y) === whoKey(w))) D.who.push(w); ptPaintWho(); ptPaintGs(); return; }   // 那筆有計分的，一起玩的人也帶進來
  const li = t.closest(".ptg"); if (li) { const i = +li.dataset.i, g = D.G[i];
    if (t.closest("[data-ptgx]")) { D.G.splice(i, 1); if (g.r != null && D.rows0[g.r].add) D.rows0[g.r].j = ""; ptPaintGs(); return; }   // 從「這天也記了」加進來又拿掉的：那筆維持原樣
    if (t.closest("[data-ptgm]")) { g.mo = true; ptPaintGs(); kbFocus($(`#ptGl .ptg[data-i="${i}"] .lm`)); } return; }
  const p = gpPicked(t); if (p) ptAddGame(p);
});
ptD.addEventListener("keydown", e => { if (e.target.id === "ptWi" && e.key === "Enter" && !e.isComposing) { e.preventDefault(); ptWhoAdd(e.target.value); e.target.value = ""; } });
ptD.addEventListener("input", e => { const t = e.target, D = PD; if (!D || D.mode !== "e") return;
  if (t.id === "ptDt") { D.d = t.value; t.parentElement.classList.toggle("has", !!t.value); }
  else if (t.id === "ptPi") D.n = t.value.slice(0, 40);
  else if (t.id === "ptMo") D.m = t.value.slice(0, 500);
  else if (t.classList.contains("lm")) D.G[+t.closest(".ptg").dataset.i].m = t.value.slice(0, MEMO_MAX); });
ptD.addEventListener("change", e => { const t = e.target, D = PD; if (!D || D.mode !== "e") return;
  if (t.id === "ptDt") ptPaintGs();
  else if (t.id === "ptPl") { const v = t.value; D.nw = v === "new"; if (D.nw) { D.w = "shop"; D.n = ""; } else { const y = v[0] === "k" ? D.known[+v.slice(1)] : null; D.w = y ? y.w : ""; D.n = y ? y.n : ""; } ptPaintNew(); if (D.nw) kbFocus($("#ptPi"), t); }
  else if (t.dataset.ptgf != null) D.G[+t.closest(".ptg").dataset.i].f = t.checked; });
document.addEventListener("click", e => {
  const t = e.target.closest ? e.target : null; if (!t || !me) return;
  if (t.closest("[data-ptnew]")) { ptNew(); return; }
  const c = t.closest("[data-pt]"); if (c) { ptOpenView(c.dataset.pt); return; }
  const f = t.closest("[data-ptf]"); if (f) { PTF = {t:f.dataset.ptf, k:f.dataset.k, n:f.dataset.n}; PTAB = "time"; ptShown = PT_N; $("#q").value = ""; if (view === "meet") renderMeet(); else location.hash = "meet"; window.scrollTo(0, 0); return; }
  if (t.closest("[data-ptf0]")) { PTF = null; renderMeet(); return; }
  if (t.closest("[data-ptmore]")) { ptShown += PT_N; renderMeet(); return; }
  const b = t.closest("[data-ptab]"); if (b) { PTAB = b.dataset.ptab; PTF = null; renderMeet(); }
});

/* ---------- 管理者：整理桌遊店的名字 ----------
   桌遊店的名字來自每個人自己的記錄（私人的），朋友打錯字、簡稱、英文名就會變成好幾家。
   管理者不改別人的記錄，只在 places 放對照：記錄裡的寫法（f）→ 大家看到的名字（t），或設成不顯示（h）。
   畫面上所有桌遊店名字都經過 shopCanon()；拿掉那筆對照就恢復原樣 */
const plD = $("#plD");
let PLM = "", plArm = "";
const plId = k => "s-" + k.replace(/%/g, "%25").replace(/\//g, "%2F");
const plIdOf = k => (PL.get(k) && PL.get(k).id) || plId(k);
// 店家資訊（管理者手填）：欄位和長度上限要跟 firestore.rules 的 places 一樣
const INF = {map:1000, addr:120, hours:300, fee:300, tel:30, memo:300};
function setPL(o){
  const m = new Map();
  for (const [id, d] of Object.entries(o || {})) {
    const f = s0(d && d.f, 40).trim(); if (!f) continue;
    const t = s0(d.t, 40).trim(), info = {};
    for (const [k, n] of Object.entries(INF)) { const v = s0(d[k], n).trim(); if (v) info[k] = v; }
    m.set(shk(f), {id, f, ...(t ? {t} : {}), ...(d.h === true ? {h:true} : {}), ...(Object.keys(info).length ? {info} : {}), upd:numv(d.upd) || 0});
  }
  PL = m;
}
const plCount = () => [...PL.values()].filter(a => a.t || a.h).length;
// 貼上的 Google 地圖連結（iPhone 分享常是「店名 https://maps.app.goo.gl/…」）：取出網址，只收 Google 的
function mapUrl(x){
  const m = String(x || "").match(/https:\/\/[^\s"'<>]+/); if (!m) return "";
  let u; try { u = new URL(m[0]); } catch (_) { return ""; }
  return /(^|\.)(google\.[a-z.]+|goo\.gl|g\.co|g\.page)$/i.test(u.hostname) ? u.href.slice(0, INF.map) : "";
}
// 沒貼連結就用店名（和地址）搜尋 Google 地圖：Google 的 Maps URLs，不用金鑰
const mapHref = (name, i) => (i && i.map) || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(name + (i && i.addr ? " " + i.addr : ""));
const shopInfo = name => { const a = PL.get(shk(shopCanon(name))); return (a && a.info) || {}; };
// 大家記錄裡真的出現過的桌遊店寫法：小寫 → 第一次看到的寫法
function rawShops(){
  const m = new Map(), add = n => { n = String(n || "").trim(); if (n && !m.has(shk(n))) m.set(shk(n), n); };
  for (const r of Object.values(reviews)) { for (const x of r.shops || []) add(x.n); for (const n of r.has || []) add(n); }
  for (const g of Object.values(mine)) for (const x of [...(g.log || []), ...(g.avail || [])]) if (x.w === "shop") add(x.n);
  return m;
}
// 這家店（key＝"shop|小寫名字"）包含哪些記錄裡的寫法：key → 寫法
function plNames(k){
  const c = k.slice(5), out = new Map();
  for (const [ak, a] of PL) if (a.t && shk(shopCanon(a.f)) === c) out.set(ak, a.f);
  const rs = rawShops().get(c), a0 = PL.get(c), raw = a0 && (rs || a0.t || a0.h) ? a0.f : rs;   // 只有店家資訊、記錄裡沒人這樣寫的名字不算
  if (!out.has(c) && raw) out.set(c, raw);
  return out;
}
const plName = k => (PLC.get(k) && PLC.get(k).name) || shopCanon((plNames(k).values().next().value) || k.slice(5));
function openPL(k){ PLM = k; plArm = ""; PLG = null; plD.showModal(); paintPL(); plD.querySelector(".db").scrollTop = 0; }
function plInfo(p){ return p ? [p.rows.size ? p.rows.size + " 款" : "", p.been ? "我去過" : "", p.fusers && p.fusers.size ? `朋友 ${p.fusers.size} 人提到` : ""].filter(Boolean).join("・") : ""; }
function paintPL(){
  if (!plD.open || !amAdmin()) return;
  const b = $("#plB");
  if (!PLM) {
    $("#plT").textContent = "整理過的店名";
    const L = [...PL.values()].filter(a => a.t || a.h).sort((a, b) => b.upd - a.upd), mv = L.filter(a => a.t && shk(a.t) !== shk(a.f)), cs = L.filter(a => a.t && shk(a.t) === shk(a.f) && !a.h), hd = L.filter(a => a.h);
    const li = (a, sm, btn) => `<li><span><b>${esc(a.f)}</b><small>${esc(sm)}</small></span>${btn}</li>`;
    b.innerHTML = `<p class="hint">管理者改過名字、合併或設成不顯示的桌遊店。按「復原」就變回朋友原本記的名字。</p>
      <h4>改名、合併 <small>${mv.length + cs.length || ""}</small></h4><ul class="gtl">${[...mv, ...cs].map(a => li(a, `大家看到「${shopCanon(a.f)}」`, `<button type="button" class="btn ghost" data-plun="${esc(shk(a.f))}">復原</button>`)).join("") || '<li class="none">還沒有。</li>'}</ul>
      <h4>不顯示 <small>${hd.length || ""}</small></h4><ul class="gtl">${hd.map(a => li(a, a.t && shk(a.t) === shk(a.f) ? `顯示成「${a.t}」` : "朋友的地點頁、遊戲頁和建議都不會出現", `<button type="button" class="btn ghost" data-plsh="${esc(shk(a.f))}">恢復顯示</button>`)).join("") || '<li class="none">還沒有。</li>'}</ul>`;
    return;
  }
  const k = PLM, c = k.slice(5), name = plName(k), p = PLC.get(k), S = plNames(k), hid = shopHid(name), inf = (PL.get(c) && PL.get(c).info) || {};
  $("#plT").textContent = "整理桌遊店";
  const others = [...PLC.values()].filter(q => q.w === "shop" && q.k !== k && !shopHid(q.name));
  const common = q => { const a = new Set(shk(name)); return [...new Set(shk(q.name))].filter(ch => a.has(ch) && /\S/.test(ch)).length; };
  others.sort((a, b) => common(b) - common(a) || (b.fusers.size + b.rows.size) - (a.fusers.size + a.rows.size) || a.name.localeCompare(b.name, "zh-Hant"));
  const alias = [...S].filter(([ak]) => ak !== c);
  b.innerHTML = `<p class="hint">只改大家在網站上看到的店名，不會動到任何人的記錄；改錯了隨時可以改回來。</p>
    <div class="plh"><i class="pi k-shop">${ICON.shop}</i><div><b>${esc(name)}</b><small>${esc([plInfo(p), hid ? "設成不顯示，朋友看不到" : ""].filter(Boolean).join("・"))}</small></div></div>
    <h4>店家資訊</h4><p class="fine">大家在地點頁都看得到。費用、營業時間照店家公告手填；Google 地圖連結不填，就用店名搜尋。</p>
    <div class="plf">
     <label>Google 地圖連結<input id="plI-map" value="${esc(inf.map || "")}" inputmode="url" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="在 Google 地圖按「分享」複製連結，貼在這裡"></label>
     <label>地址<input id="plI-addr" maxlength="${INF.addr}" value="${esc(inf.addr || "")}" autocomplete="off" placeholder="例如：台北市大安區…"></label>
     <label>營業時間<textarea id="plI-hours" rows="2" maxlength="${INF.hours}" placeholder="例如：平日 14:00–23:00，週末 12:00–24:00，週一公休">${esc(inf.hours || "")}</textarea></label>
     <label>費用<textarea id="plI-fee" rows="2" maxlength="${INF.fee}" placeholder="例如：平日 100 元／人，假日 150 元／人，包場另計">${esc(inf.fee || "")}</textarea></label>
     <label>電話<input id="plI-tel" maxlength="${INF.tel}" value="${esc(inf.tel || "")}" inputmode="tel" autocomplete="off" placeholder="例如：02-1234-5678"></label>
     <label>備註<textarea id="plI-memo" rows="2" maxlength="${INF.memo}" placeholder="例如：要先訂位、有低消、可以帶外食">${esc(inf.memo || "")}</textarea></label>
    </div>
    <div class="row"><button type="button" class="btn ghost" id="plG">用 Google 帶入</button></div><div id="plGR">${plgHTML()}</div>
    <div class="row"><button type="button" class="btn" id="plIs">儲存店家資訊</button><a class="lnk" href="${esc(mapHref(name, inf))}" target="_blank" rel="noopener">在 Google 地圖看 ↗</a></div>
    ${alias.length ? `<h4>這些寫法都算這家</h4><p class="fine">大家記錄裡的寫法。拆開後會變回自己一家。</p><ul class="gtl">${S.has(c) ? `<li><span><b>${esc(S.get(c))}</b><small>${S.get(c) === name ? "現在用的名字" : "現在顯示成「" + esc(name) + "」"}</small></span></li>` : ""}${alias.map(([ak, f]) => `<li><span><b>${esc(f)}</b></span><button type="button" class="btn ghost" data-plsp="${esc(ak)}">${S.has(c) || alias.length > 1 ? "拆開" : "改回這個名字"}</button></li>`).join("")}</ul>` : ""}
    <h4>改名</h4>
    <div class="row"><input id="plN" maxlength="40" value="${esc(name)}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="新的店名" style="flex:1 1 180px"><button type="button" class="btn" id="plRn">改名</button></div>
    <p class="fine">改成另一家店的名字，兩家就會合併成一家。</p>
    <h4>合併到另一家</h4>
    <p class="fine">同一家店被打成不同名字（錯字、簡稱、英文名）時，併進正確的那家，名字用那家的。</p>
    <ul class="gtl">${others.map(q => `<li><span><b>${esc(q.name)}</b><small>${esc(plInfo(q))}</small></span><button type="button" class="btn ${plArm === q.k ? "" : "ghost"}" data-plmg="${esc(q.k)}">${plArm === q.k ? "確定合併" : "併過去"}</button></li>`).join("") || '<li class="none">沒有其他桌遊店。</li>'}</ul>
    <h4>${hid ? "恢復顯示" : "不顯示"}</h4>
    <p class="fine">${hid ? "朋友的地點頁、遊戲頁和輸入店名的建議會再出現這家。" : "不是桌遊店、或打錯又沒有正確的店可以併的名字。朋友的地點頁、遊戲頁和輸入店名的建議都不會再出現；記過的人自己的地點頁還看得到。"}</p>
    <div class="row">${hid ? `<button type="button" class="btn ghost" data-plsh="${esc(c)}">恢復顯示</button>` : `<button type="button" class="btn ghost" data-plhd="${esc(k)}">${plArm === "hide" ? "確定不顯示？" : "不顯示這家店"}</button>`}</div>`;
}
const plSet = (ops, k, d) => ops.push({t:"set", p:["places", plIdOf(k)], data:{...d, by:me.uid, upd:Date.now()}});
const plDel = (ops, k) => { if (PL.has(k)) ops.push({t:"del", p:["places", plIdOf(k)]}); };
// 寫一筆：沒有對照、沒有不顯示、也沒有店家資訊就刪掉
const plWrite = (ops, k, d) => { const info = d.info || {}; if (d.t || d.h || Object.keys(info).length) plSet(ops, k, {f:d.f, ...(d.t ? {t:d.t} : {}), ...(d.h ? {h:true} : {}), ...info}); else plDel(ops, k); };
// 改名或合併：這家店的每一種寫法都對到新名字 T；T 本身是記錄裡的寫法就不用對照（只差大小寫時記下顯示成哪個）
function renameOps(k, N){
  N = N.trim().slice(0, 40); const nk = shk(N), S = plNames(k), ops = [];
  if (!N) return {ops, T:""};
  let T = N;
  if (!S.has(nk) && PL.get(nk) && PL.get(nk).t) T = shopCanon(N);   // 這個名字已經併到別家：一起併過去
  const tk = shk(T), c = k.slice(5), src = c !== tk && PL.get(c);
  for (const [ak, f] of S) if (ak !== tk) plSet(ops, ak, {f, t:T});
  if (src && !S.has(c)) plDel(ops, c);   // 只放店家資訊的那筆：資訊搬到新名字
  // 店家資訊跟著搬：合併到另一家時那家填過的優先，沒填的欄位用這家的
  const a = PL.get(tk), raw = S.get(tk) || (a && a.f) || T;
  plWrite(ops, tk, {f:raw, ...(raw !== T ? {t:T} : {}), info:{...((src && src.info) || {}), ...((a && a.info) || {})}});
  return {ops, T};
}
async function plRun(ops, ok){
  if (!ops.length) return false;
  try { await waitCloud(api.commit(ops)); if (ok) toast(ok); return true; }
  catch (x) { console.error(x); toast(gateWhy(x) + "，沒有存到，請再按一次"); paintPL(); return false; }
}
/* 用 Google 帶入：管理者用自己設定的 Places API (New) 金鑰（config/gplaces，只有管理者讀得到）查店家。
   每按一次搜尋才查一次（Text Search 帶電話和營業時間算 Enterprise，每月前 1,000 次免費），結果先填進表單，管理者確認後才存 */
let GKEY = "", PLG = null;
const GFIELDS = "places.displayName,places.formattedAddress,places.googleMapsUri,places.nationalPhoneNumber,places.regularOpeningHours.weekdayDescriptions";
// Google 的「星期一: 14:00 – 23:00」×7 → 連續一樣的併起來：「週一至週五 14:00–23:00」
function hoursText(L){
  const out = [];
  for (const s of L || []) {
    const m = String(s).match(/^([^:：]{1,6})[:：]\s*(.*)$/), d = m ? m[1].replace(/^星期/, "週") : String(s), t = m ? m[2].replace(/\s*[–-]\s*/g, "–").replace(/\u2009|\u202f/g, " ").trim() : "";
    const last = out[out.length - 1]; if (last && last.t === t) last.d.push(d); else out.push({d:[d], t});
  }
  return out.map(g => (g.d.length > 2 ? g.d[0] + "至" + g.d[g.d.length - 1] : g.d.join("、")) + (g.t ? " " + g.t : "")).join("\n").slice(0, INF.hours);
}
const gAddr = a => String(a || "").replace(/^\d{3,6}/, "").replace(/^台灣/, "").trim().slice(0, INF.addr);
async function gSearch(q){
  const r = await fetch("https://places.googleapis.com/v1/places:searchText", {method:"POST", headers:{"Content-Type":"application/json", "X-Goog-Api-Key":GKEY, "X-Goog-FieldMask":GFIELDS},
    body:JSON.stringify({textQuery:q, languageCode:"zh-TW", regionCode:"TW", pageSize:5})});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error("google"), {status:r.status, msg:(j.error && j.error.message) || ""});
  return (j.places || []).map(p => ({n:(p.displayName && p.displayName.text) || "", addr:gAddr(p.formattedAddress), map:mapUrl(p.googleMapsUri || ""), tel:s0(p.nationalPhoneNumber, INF.tel), hours:hoursText(p.regularOpeningHours && p.regularOpeningHours.weekdayDescriptions)}));
}
const gWhy = x => x.status === 429 ? "今天的查詢次數用完了（Google Cloud 設的每日上限），明天再試。"
  : x.status === 403 || x.status === 400 ? "Google 拒絕了：金鑰不對、Places API (New) 沒有開，或金鑰沒有允許這個網站。" + (x.msg ? "（" + x.msg + "）" : "")
  : x.status ? "Google 回應錯誤（" + x.status + "）" + (x.msg ? "：" + x.msg : "") : "連不到 Google，請再試一次。";
function plgHTML(){
  if (!PLG) return "";
  const {q, list, err, busy} = PLG;
  return `<div class="plg"><div class="row"><input id="plGQ" value="${esc(q)}" maxlength="80" autocomplete="off" enterkeyhint="search" aria-label="在 Google 地圖搜尋" style="flex:1 1 160px"><button type="button" class="btn ghost" id="plGS"${busy ? " disabled" : ""}>${busy ? "搜尋中…" : "搜尋"}</button></div>
    ${err ? `<p class="err">${esc(err)}</p>` : ""}
    ${list ? `<ul class="gtl">${list.map((g, i) => `<li><span><b>${esc(g.n)}</b><small>${esc([g.addr, g.tel].filter(Boolean).join("・") || "Google 上沒有地址")}</small></span><button type="button" class="btn" data-plgi="${i}">帶入</button></li>`).join("") || '<li class="none">Google 地圖找不到，換個關鍵字試試（例如加上地區）。</li>'}</ul>` : ""}
    <p class="fine">每按一次搜尋算一次查詢。帶入會填地址、電話、營業時間和地圖連結，費用和備註還是手填。</p></div>`;
}
const paintPLG = () => { const b = $("#plGR"); if (b) b.innerHTML = plgHTML(); };
async function runPLG(){
  if (!PLG || PLG.busy) return;
  const q = (($("#plGQ") && $("#plGQ").value) || PLG.q).trim(); if (!q) return;
  PLG = {q, busy:true}; paintPLG();
  try { PLG = {q, list:await gSearch(q)}; } catch (x) { console.warn(x); PLG = {q, err:gWhy(x)}; }
  paintPLG();
}
plD.addEventListener("click", async e => {
  const t = e.target;
  if (t.closest("#plG")) {
    if (!GKEY) { toast("先到「我的帳號」設定 Google 地點 API 金鑰"); return; }
    const name = plName(PLM); PLG = {q:/桌遊|board/i.test(name) ? name : name + " 桌遊"}; paintPLG(); runPLG(); return; }
  if (t.closest("#plGS")) { runPLG(); return; }
  const gi = t.closest("[data-plgi]");
  if (gi && PLG && PLG.list) { const g = PLG.list[+gi.dataset.plgi]; if (!g) return;
    for (const [f, v] of [["map", g.map], ["addr", g.addr], ["tel", g.tel], ["hours", g.hours]]) if (v) $("#plI-" + f).value = v;
    PLG = null; paintPLG(); $("#plI-map").closest(".plf").scrollIntoView({block:"nearest"});
    toast(`帶入「${g.n}」的資料了，看過沒問題再按「儲存店家資訊」`); return; }
  const is = t.closest("#plIs");
  if (is) { const k = PLM, c = k.slice(5), a = PL.get(c), name = plName(k), info = {};
    for (const [f, n] of Object.entries(INF)) { const v = $("#plI-" + f).value.trim().slice(0, n); if (v) info[f] = v; }
    if (info.map) { const u = mapUrl(info.map); if (!u) { toast("Google 地圖連結要貼 Google 地圖的網址"); $("#plI-map").focus(); return; } info.map = u; }
    if (JSON.stringify(info) === JSON.stringify((a && a.info) || {})) { toast("店家資訊沒有改"); return; }
    const ops = []; plWrite(ops, c, {f:a ? a.f : (plNames(k).get(c) || name), t:a && a.t, h:a && a.h, info}); is.disabled = true;
    await plRun(ops, `「${name}」的店家資訊存好了`); paintPL(); return; }
  const rn = t.closest("#plRn");
  if (rn) { const k = PLM, old = plName(k), {ops, T} = renameOps(k, $("#plN").value);
    if (!T) { toast("請輸入店名"); return; }
    if (!ops.length) { toast(T === old ? "名字沒有變" : "已經是這個名字"); return; }
    const into = [...PLC.values()].find(q => q.w === "shop" && q.k !== k && q.k === "shop|" + shk(T));
    rn.disabled = true;
    if (await plRun(ops, into ? `已把「${old}」併進「${T}」` : `「${old}」改名成「${T}」`)) { PLM = "shop|" + shk(T); plArm = ""; }
    paintPL(); return; }
  const mg = t.closest("[data-plmg]");
  if (mg) { const q = PLC.get(mg.dataset.plmg); if (!q) return;
    if (plArm !== q.k) { plArm = q.k; paintPL(); return; }
    const old = plName(PLM), {ops} = renameOps(PLM, q.name); mg.disabled = true;
    if (await plRun(ops, `已把「${old}」併進「${q.name}」`)) { PLM = q.k; plArm = ""; }
    paintPL(); return; }
  const sp = t.closest("[data-plsp]");
  if (sp) { const ak = sp.dataset.plsp, a = PL.get(ak); if (!a) return; const ops = []; plWrite(ops, ak, {f:a.f, info:a.info}); sp.disabled = true;
    const gone = !plNames(PLM).has(PLM.slice(5)) && plNames(PLM).size <= 1;
    if (await plRun(ops, `「${a.f}」拆開了，變回自己一家`) && gone) PLM = "shop|" + ak;
    paintPL(); return; }
  const hd = t.closest("[data-plhd]");
  if (hd) { if (plArm !== "hide") { plArm = "hide"; paintPL(); return; }
    const k = hd.dataset.plhd, c = k.slice(5), a = PL.get(c), name = plName(k), ops = [];
    plWrite(ops, c, {f:a ? a.f : (plNames(k).get(c) || name), ...(a && a.t ? {t:a.t} : {}), h:true, info:a && a.info}); hd.disabled = true;
    if (await plRun(ops)) { plArm = ""; plD.close(); toast(rawMine(c) ? `「${name}」朋友看不到了；你自己記過，所以你這裡還看得到` : `「${name}」不會再顯示，可以在「整理過的店名」恢復`); }
    else paintPL();
    return; }
  const sh = t.closest("[data-plsh]");
  if (sh) { const ak = sh.dataset.plsh, a = PL.get(ak); if (!a) return; const ops = [];
    plWrite(ops, ak, {f:a.f, t:a.t, info:a.info}); sh.disabled = true;
    await plRun(ops, `「${shopCanon(a.f)}」恢復顯示`); paintPL(); return; }
  const un = t.closest("[data-plun]");
  if (un) { const ak = un.dataset.plun, a = PL.get(ak); if (!a) return; const ops = [];
    plWrite(ops, ak, {f:a.f, h:a.h, info:a.info}); un.disabled = true;
    await plRun(ops, `「${a.f}」復原了`); paintPL(); return; }
});
plD.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "plN") { e.preventDefault(); $("#plRn").click(); } if (e.key === "Enter" && e.target.id === "plGQ") { e.preventDefault(); runPLG(); } });
// 我自己的記錄裡有沒有這家（設成不顯示後，自己的地點頁還看得到）
const rawMine = c => Object.values(mine).some(g => [...(g.log || []), ...(g.avail || [])].some(x => x.w === "shop" && shk(shopCanon(x.n)) === c));
function renderFriends(){
  const v = $("#view");
  if (!ready.rev) { v.innerHTML = '<section class="band"><div class="in"><p class="ls">載入大家的評分中…</p></div></section>'; return; }
  const R = REV1, G = Object.values(COMM), people = new Set(R.map(r=>r.uid)).size;
  const t = $("#q").value.trim().toLowerCase(), m = g => !t || (g.zh||"").toLowerCase().includes(t) || (g.en||"").toLowerCase().includes(t);
  const rated = G.filter(g => g.n && m(g));
  const min = rated.filter(g => g.n >= 2).length >= 3 ? 2 : 1;
  const top = rated.filter(g => g.n >= min).sort((a,b) => b.avg-a.avg || b.n-a.n).slice(0,15);
  const want = G.filter(g => g.want && m(g)).sort((a,b) => b.want-a.want || b.again-a.again || (b.avg||0)-(a.avg||0)).slice(0,10);     // 只算還沒玩過的想玩，想再玩的人數只是附註
  const feed = R.filter(r => (r.rating || r.note) && m(r)).sort((a,b) => revT(b)-revT(a));
  v.innerHTML = `<section class="band"><div class="in">
 <div class="lh"><h2>朋友</h2><p class="ls">${people} 位玩家 · ${R.filter(r=>r.rating).length} 則評分 · ${R.filter(r=>r.note).length} 則心得${t ? ` · 搜尋「${esc($("#q").value.trim())}」` : ""}</p></div>
 <div class="home" style="margin-top:20px"><div>
  ${fshelfPanel()}
  ${bgaPanel()}
  <section class="panel"><h2>最新心得</h2><ul class="feed">${feed.length ? pgSlice("feed", feed).map(r => feedItem(r, true)).join("") : '<li class="none">還沒有人寫心得。</li>'}</ul>${pgBar("feed", feed.length)}</section>
 </div><div>
  <section class="panel"><h2>大家的排行榜</h2><p class="hint">${min > 1 ? "至少 2 人評分的遊戲" : "評分人數還不多，先列出所有評過的遊戲"}</p>
   <ol class="rank">${top.length ? top.map((g,i) => `<li><button type="button" class="rk" data-game="${esc(g.id)}"><span class="n">${i+1}</span><span class="nm"><b>${esc(g.zh)}</b><small>${g.played} 人玩過${mine[g.id] && mine[g.id].rating ? ` · 我給 ${mine[g.id].rating.toFixed(1)}` : ""}</small></span><span class="s">${g.avg.toFixed(1)}<small>${g.n} 人評</small></span><span class="bar"><i style="width:${g.avg/5*100}%"></i></span></button></li>`).join("") : '<li class="none">還沒有評分。</li>'}</ol></section>
  <section class="panel"><h2>最多人想玩</h2><p class="hint">還沒玩過、想玩的人數</p>
   <ul class="rows">${want.length ? want.map(g => `<li><button type="button" class="nm" data-game="${esc(g.id)}"><b>${esc(g.zh)}</b><small>${g.want} 人想玩${g.again ? ` · ${g.again} 人想再玩` : ""}${g.n ? ` · 大家 ${g.avg.toFixed(1)} 分` : ""}</small></button></li>`).join("") : '<li class="none">還沒有人標想玩。</li>'}</ul></section>
 </div></div></div></section>`;
}
const FW = {l:"輕度", m:"中度", mh:"中重", h:"重度"};
const wIn = (k, w) => w != null && {l:w < 2, m:w >= 2 && w < 3, mh:w >= 3 && w < 3.7, h:w >= 3.7}[k];
const F0 = () => ({p:"", best:false, w:[], cats:[], mechs:[], tags:[]});
fl = Object.assign(F0(), {s:"upd", u:false});     // 我的清單
// 篩選視窗共用：逛遊戲頁用自己的一份（fb，多了時間 t、出版年份 y），其他頁用我的清單的 fl
const FS = () => view === "browse" ? fb : fl;
const F0of = f => f === fb ? FB0() : F0();
const fCount = f => (f.p ? 1 : 0) + f.w.length + f.cats.length + f.mechs.length + f.tags.length + (f.t ? f.t.length : 0) + (f.y ? f.y.length : 0);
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
  return all().filter(g => inView(g, view) && (!t || [g.zh, g.en, g.note, ...(g.log || []).map(placeText), ...(g.avail || []).flatMap(x => [x.n, x.w === "shop" ? shopCanon(x.n) : ""])].some(x => (x || "").toLowerCase().includes(t))) && matchF(g, fl));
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
  $("#fltBtn").addEventListener("click", openFilter);
  const fu = $("#fu"); if (fu) fu.addEventListener("change", e => { fl.u = e.target.checked; renderList(); });
}
function chipsHTML(f){
  const c = [];
  if (f.p) c.push(["p", "", (f.p === "9" ? "9 人以上" : f.p + " 人") + (f.best ? "・最佳" : "")]);
  (f.t || []).forEach(k => c.push(["t", k, BT[k]]));
  f.w.forEach(k => c.push(["w", k, FW[k]]));
  (f.y || []).forEach(k => { const y = BY.find(x => x[0] === k); if (y) c.push(["y", k, y[1]]); });
  f.cats.forEach(k => c.push(["cats", k, k])); f.mechs.forEach(k => c.push(["mechs", k, k])); f.tags.forEach(k => c.push(["tags", k, k]));
  return c.length ? c.map(([g, k, t]) => `<button type="button" data-rm="${g}" data-k="${esc(k)}">${esc(t)}<i aria-hidden="true">×</i><span class="sr">移除篩選</span></button>`).join("") + '<button type="button" class="clr" data-rm="all">全部清除</button>' : "";
}
function renderFilterChips(){ $("#fltChips").innerHTML = chipsHTML(fl); $("#fltN").textContent = fCount(fl) || ""; }
const fltD = $("#flt");
// 類型、機制：只列這些遊戲裡有的，越多款有的排越前面（機制是常見的核心機制先）；太多時先列前 FLT_N 個
const FLT_N = 18, fltOpen = {cats:false, mechs:false};
function fltLabels(key, sel){
  const br = view === "browse", pool = br ? BRL || [] : all(), n = new Map();
  pool.forEach(g => { const it = br ? g : introFor(g.id) || g; new Set(it[key] || []).forEach(x => n.set(x, (n.get(x) || 0) + 1)); });
  sel.forEach(x => { if (!n.has(x)) n.set(x, 0); });
  const core = key === "mechs" ? x => mechRank(x) < 999 ? 0 : 1 : () => 0;    // 機制：常見的核心機制排前面
  return [...n].sort((a, b) => core(a[0]) - core(b[0]) || b[1] - a[1] || a[0].localeCompare(b[0], "zh-Hant")).map(([x]) => x);
}
function fltSection(title, key, attr, sel){
  const L = fltLabels(key, sel), cut = !fltOpen[key] && L.length > FLT_N + 2;
  const show = cut ? [...L.slice(0, FLT_N), ...sel.filter(x => !L.slice(0, FLT_N).includes(x))] : L;
  return `<section class="fs"><h3>${title}</h3>${L.length ? `<div class="tp">${show.map(k => `<button type="button" data-${attr}="${esc(k)}" aria-pressed="${sel.includes(k)}">${esc(k)}</button>`).join("")}${cut ? `<button type="button" class="lnk" data-fmore="${key}">全部 ${L.length} 個</button>` : ""}</div>` : '<p class="hint">這些遊戲還沒有資料。</p>'}</section>`;
}
function renderFilter(){
  const f = FS(), br = view === "browse", chip = (attr, v, label, on) => `<button type="button" data-${attr}="${esc(v)}" aria-pressed="${on}">${esc(label)}</button>`;
  $("#fltBody").innerHTML = `
  <section class="fs"><h3>人數</h3><div class="tp">${["1","2","3","4","5","6","7","8","9"].map(n => chip("fp", n, n === "9" ? "9 人以上" : n + " 人", f.p === n)).join("")}</div>
   <label class="tog"><input type="checkbox" id="fbest"${f.best ? " checked" : ""}${f.p ? "" : " disabled"}><span>只看最佳人數</span></label></section>
  ${br ? `<section class="fs"><h3>時間</h3><div class="tp">${Object.entries(BT).map(([k, t]) => chip("ftm", k, t, f.t.includes(k))).join("")}</div></section>` : ""}
  <section class="fs"><h3>重度</h3><div class="tp">${Object.entries(FW).map(([k, t]) => chip("fw", k, t, f.w.includes(k))).join("")}</div></section>
  ${br ? `<section class="fs"><h3>出版年份</h3><div class="tp">${BY.map(([k, t]) => chip("fy", k, t, f.y.includes(k))).join("")}</div></section>` : ""}
  ${fltSection("類型", "cats", "fc", f.cats)}
  ${fltSection("機制", "mechs", "fm", f.mechs)}
  ${br ? "" : `<section class="fs"><h3>我的標籤</h3><div class="tp">${TAGS.map(k => chip("ft", k, k, f.tags.includes(k))).join("")}</div></section>`}`;
  $("#fltGo").textContent = `顯示 ${(br ? brRows() : listRows()).length.toLocaleString("en-US")} 款`;
}
function openFilter(){ fltOpen.cats = fltOpen.mechs = false; renderFilter(); fltD.showModal(); }
const tgl = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];
function filtersChanged(){ renderFilter(); if (view === "browse") brChanged(); else renderList(); }
$("#fltBody").addEventListener("click", e => {
  const b = e.target.closest("button"), f = FS(); if (!b) return;
  if (b.dataset.fmore) { fltOpen[b.dataset.fmore] = true; renderFilter(); return; }
  if (b.dataset.fp) { f.p = f.p === b.dataset.fp ? "" : b.dataset.fp; if (!f.p) f.best = false; }
  else if (b.dataset.fw) f.w = tgl(f.w, b.dataset.fw);
  else if (b.dataset.fc) f.cats = tgl(f.cats, b.dataset.fc);
  else if (b.dataset.fm) f.mechs = tgl(f.mechs, b.dataset.fm);
  else if (b.dataset.ft) f.tags = tgl(f.tags, b.dataset.ft);
  else if (b.dataset.ftm) f.t = tgl(f.t, b.dataset.ftm);
  else if (b.dataset.fy) f.y = tgl(f.y, b.dataset.fy);
  else return;
  filtersChanged();
});
$("#fltBody").addEventListener("change", e => { if (e.target.id === "fbest") { FS().best = e.target.checked; filtersChanged(); } });
$("#fltClear").addEventListener("click", () => { Object.assign(FS(), F0of(FS())); filtersChanged(); });
$("#fltGo").addEventListener("click", () => fltD.close());
function removeChip(f, b){
  const g = b.dataset.rm, k = b.dataset.k;
  if (g === "all") Object.assign(f, F0of(f)); else if (g === "p") { f.p = ""; f.best = false; } else f[g] = f[g].filter(x => x !== k);
}
$("#view").addEventListener("click", e => { const b = e.target.closest("#fltChips [data-rm]"); if (b) { if (view === "browse") { removeChip(fb, b); brChanged(); } else { removeChip(fl, b); renderList(); } } });
const inView = (g, v) => v === "all" ? true : v === "played" ? g.played : v === "wantplay" ? wantNew(g) : v === "again" ? wantAgain(g) : v === "owned" ? g.own === "owned" : v === "wish" ? g.own === "wish" : true;
function renderList(){
  const grid = $("#grid"); if (!grid) return;
  $("#lt").textContent = GROUP[view] ? (GROUP[view] === "play" ? "遊玩" : "收藏") : VIEWS[view];
  if (loading()) { $("#ls").textContent = ""; grid.innerHTML = '<p class="empty">載入中…</p>'; return; }
  const L = all().filter(g => inView(g, view)), raw = $("#q").value.trim(), t = raw.toLowerCase(), rated = L.filter(g=>g.rating);
  $("#ls").textContent = view === "played" || view === "again" ? `${L.length} 款 · 平均 ${rated.length ? (rated.reduce((s,g)=>s+g.rating,0)/rated.length).toFixed(1) : "–"} 分`
    : view === "owned" ? `${L.length} 款 · 花費 ${nt(L.reduce((s,g)=>s+(g.price||0),0))} · 還沒玩過 ${L.filter(g=>!g.played).length} 款`
    : view === "wish" ? `${L.length} 款 · 預算合計 ${nt(L.reduce((s,g)=>s+(g.budget||0),0))}` : `共 ${L.length} 款`;
  renderFilterChips();
  const R = listRows().sort(sorter(fl.s));
  if (R.length) { grid.innerHTML = R.map(card).join(""); return; }
  const msg = {all:"還沒有任何記錄。", played:"還沒有玩過的記錄。新增遊戲時評分或記一次遊玩就會出現在這裡。", wantplay:"還沒有想玩的遊戲。到「朋友」看看大家推薦什麼。", again:"還沒有想再玩的遊戲。玩過的遊戲勾「想再玩」就會出現在這裡。", owned:"還沒有記錄買了什麼。在遊戲裡選「已購買」就會放上櫃子。", wish:"還沒有想買的遊戲。"}[view];
  grid.innerHTML = L.length
    ? `<div class="empty"><span>沒有符合條件的遊戲。</span>${t ? `<button type="button" class="btn ghost" data-add="${esc(raw)}">到遊戲庫找「${esc(raw)}」</button>` : ""}</div>`
    : `<div class="empty"><span>${msg}</span><button type="button" class="btn" data-add="">＋ 新增遊戲</button></div>`;
}
/* ---------- 逛遊戲：BGG 前 2000 名，只是逛（跟新增遊戲分開），點進去跟新增遊戲一樣可以評分、加進想玩 ---------- */
// v138 使用者要「找遊戲跟加入書櫃分開，單純讓使用者逛遊戲，先以前 2000 名為主，要有篩選」。
// 資料用 data/bgg-d 的 64 片分片（每週同步本來就抓前 2000 名的詳細資料：人數、最佳人數、時間、重度、類型、機制、封面），不用另外的檔案。
// 讀過的分片跟新增遊戲、封面共用（SHARD）。入口：上方「逛遊戲」按鈕（不多一個分頁）、新增遊戲視窗沒打字時的連結。
const BR_TOP = 2000, BR_N = 40;
const BT = {s:"30 分鐘內", m:"30–60 分鐘", l:"1–2 小時", x:"2 小時以上"};
const tIn = (k, t) => !!t && {s:t <= 30, m:t > 30 && t <= 60, l:t > 60 && t <= 120, x:t > 120}[k];
const NOWY = new Date().getFullYear();
const BY = [["n", `${NOWY - 2} 年以後`, y => y >= NOWY - 2], ["a", `${NOWY - 9}–${NOWY - 3}`, y => y >= NOWY - 9 && y <= NOWY - 3],
  ["b", `${NOWY - 19}–${NOWY - 10}`, y => y >= NOWY - 19 && y <= NOWY - 10], ["c", `${NOWY - 20} 年以前`, y => y <= NOWY - 20]];
const yIn = (k, y) => { const b = BY.find(x => x[0] === k); return !!(b && y && b[2](y)); };
const BRS = {rank:"BGG 排名", pop:"BGG 最多人評", new:"最新出版", comm:"朋友的評分", light:"輕到重", heavy:"重到輕", short:"時間短到長"};
const FB0 = () => Object.assign(F0(), {t:[], y:[]});
// 篩選和排序記在這台裝置（localStorage brF），下次打開還是一樣
const fb = (() => { const f = Object.assign(FB0(), {s:"rank", hide:false});
  try { const o = JSON.parse(localStorage.getItem("brF") || "null") || {}, arr = (a, ok) => Array.isArray(a) ? a.filter(x => typeof x === "string" && ok(x)) : [];
    if (/^[1-9]$/.test(o.p)) { f.p = o.p; f.best = !!o.best; }
    f.w = arr(o.w, k => k in FW); f.t = arr(o.t, k => k in BT); f.y = arr(o.y, k => BY.some(b => b[0] === k));
    f.cats = arr(o.cats, () => true).slice(0, 30); f.mechs = arr(o.mechs, () => true).slice(0, 30);
    if (o.s in BRS) f.s = o.s; f.hide = !!o.hide; } catch (_) {}
  return f; })();
const saveBrF = () => { try { const {tags, ...o} = fb; localStorage.setItem("brF", JSON.stringify(o)); } catch (_) {} };
let BRL = null, BRload = null, BRR = [], brShown = BR_N, brIO = null;
const BRD = new Map();      // BGG 編號 → 分片裡的資料（點進去時給遊戲頁用）
function loadBrowse(){
  if (BRL || BRload) return BRload;
  loadIndex();       // 不用等：分片裡沒有中文名的（只有簡體名的），讀到索引後換成跟新增遊戲一樣的中文名
  BRload = Promise.all(Array.from({length:64}, (_, n) => shardN(n))).then(L => {
    const out = [];
    L.forEach(d => { for (const [k, x] of Object.entries((d && d.games) || {})) {
      if (!(x.k >= 1 && x.k <= BR_TOP)) continue;
      const bid = +k, p = x.p || [], ms = [...new Set((x.m || []).map(tz))];
      BRD.set(bid, x);
      out.push({bid, en:x.n || "", z:zhPick(x.z || ""), year:x.y || null, pmin:p[0] ?? null, pmax:p[1] ?? null, time:x.t || null, wt:x.w || null, bests:x.b || [],
        rating:x.r || 0, rank:x.k, users:x.u || 0, cover:x.img || "", cats:[...new Set((x.c || []).map(tz))],
        mechs:ms.map((m, i) => [m, i]).sort((a, b) => mechRank(a[0]) - mechRank(b[0]) || a[1] - b[1]).map(a => a[0]), ne:normQ(x.n || ""), nz:normQ(x.z || "")});
    } });
    if (!out.length) { BRload = null; return; }        // 網路斷了：下次再讀
    BRL = out.sort((a, b) => a.rank - b.rank);
  });
  return BRload;
}
// BGG 索引（data/bgg-index.json）：編號 → 那一列（搜尋用其他中文名 nz、分片沒有中文名時用索引的）
let IDXB = null;
const brIdx = bid => { if (!IDX) return null; if (!IDXB || IDXB.n !== IDX.length) { IDXB = new Map(IDX.map(r => [r.id, r])); IDXB.n = IDX.length; } return IDXB.get(bid) || null; };
const idxZh = bid => { const r = brIdx(bid); if (!r || !r.zs) return ""; if (r.zh0 === undefined) r.zh0 = zhPick(r.zs); return r.zh0; };
// 每次畫的時候才算：遊戲 ID（舊代號、連到 BGG 的手動新增遊戲）、中文名、管理者固定的欄位
function brCur(it){
  const id = gidOf(it.bid), s = shared[id], fx = new Set((s && s.fix) || []);
  const zh = (s && s.zh) || (CATI[id] && CATI[id].zh) || (mine[id] && mine[id].zh) || (COMM[id] && COMM[id].zh) || it.z || idxZh(it.bid) || it.en;
  if (!fx.size) return Object.assign({}, it, {id, zh});
  const o = Object.assign({}, it, {id, zh}), num = k => s[k] != null && s[k] !== "" ? s[k] : null;
  if (fx.has("pmin") && num("pmin") != null) o.pmin = s.pmin; if (fx.has("pmax") && num("pmax") != null) o.pmax = s.pmax;
  if (fx.has("time") && num("time") != null) o.time = s.time; if (fx.has("wt") && num("wt") != null) o.wt = s.wt;
  if (fx.has("best")) { const b = bestsOf({best:s.best, best2:s.best2}); if (b.length) o.bests = b; }
  if (fx.has("cats")) o.cats = tags0(s.cats); if (fx.has("mechs")) o.mechs = tags0(s.mechs);
  if (fx.has("cover") && s.cover) o.cover = s.cover;
  return o;
}
function brMatch(it, f){
  const n = +f.p;
  if (f.p) {
    if (f.best) { if (!(n === 9 ? it.bests.some(x => x >= 9) : it.bests.includes(n))) return false; }
    else if (n === 9 ? (it.pmax || 0) < 9 : !(it.pmin != null && it.pmax != null && it.pmin <= n && n <= it.pmax)) return false;
  }
  if (f.t.length && !f.t.some(k => tIn(k, it.time))) return false;
  if (f.w.length && !f.w.some(k => wIn(k, it.wt))) return false;
  if (f.y.length && !f.y.some(k => yIn(k, it.year))) return false;
  if (f.cats.length && !it.cats.some(c => f.cats.includes(c))) return false;
  if (f.mechs.length && !it.mechs.some(c => f.mechs.includes(c))) return false;
  if (f.hide && mine[it.id]) return false;
  return true;
}
// 搜尋：中文名、英文名；讀到 BGG 索引後也比對其他中文名（簡體、別名）
function brFit(it, q, cj){
  if (!q) return 0;
  const r = brIdx(it.bid), nzh = normQ(it.zh), al = (r && r.nz) || it.nz;
  return it.ne.startsWith(q) || nzh.includes(q) || al.includes(q) ? 0 : it.ne.includes(q) ? 1 : cj && (subseq(q, nzh) || (al && subseq(q, al))) ? 2 : -1;
}
function brSorter(k){
  const ca = it => (COMM[it.id] && COMM[it.id].n) ? COMM[it.id].avg : -1, cn = it => (COMM[it.id] && COMM[it.id].n) || 0;
  return {pop:(a, b) => b.users - a.users, new:(a, b) => (b.year || 0) - (a.year || 0), comm:(a, b) => ca(b) - ca(a) || cn(b) - cn(a),
    light:(a, b) => (a.wt || 9) - (b.wt || 9), heavy:(a, b) => (b.wt || 0) - (a.wt || 0), short:(a, b) => (a.time || 1e4) - (b.time || 1e4)}[k] || (() => 0);
}
function brRows(){
  if (!BRL) return [];
  const raw = $("#q").value.trim(), q = normQ(raw), cj = isCJK(q), srt = brSorter(fb.s), L = [];
  for (const b of BRL) { const it = brCur(b); if (!brMatch(it, fb)) continue; const fit = brFit(it, q, cj); if (fit < 0) continue; it.fit = fit; L.push(it); }
  return L.sort((a, b) => a.fit - b.fit || srt(a, b) || a.rank - b.rank);
}
function brRow(it){
  const g = mine[it.id], cm = COMM[it.id];
  // 人數、最佳人數、時間、重度：每一項不拆開換行
  const facts = [players(it), it.bests.length ? "最佳 " + fmtBest(it.bests) : "", it.time ? it.time + " 分鐘" : "", it.wt ? wl(it.wt) + " " + it.wt.toFixed(1) : ""].filter(Boolean).map(x => `<i>${esc(x)}</i>`).join(" · ");
  const sb = [it.en && it.en !== it.zh ? it.en : "", it.year || "", it.rating ? "BGG " + it.rating.toFixed(1) : ""].filter(Boolean).join(" · ");
  const fr = [cm && cm.n ? `朋友 ${cm.avg.toFixed(1)} 分・${cm.n} 人評` : "", cm && cm.want ? `${cm.want} 人想玩` : ""].filter(Boolean).join("・");
  const st = !g ? "" : g.rating ? `<span class="sc"><b>${g.rating.toFixed(1)}</b></span>` : `<span class="brs">${g.played ? (g.want ? "想再玩" : "玩過") : g.want ? "想玩" : g.own === "owned" ? "已購" : g.own === "wish" ? "想買" : "已記錄"}</span>`;
  return `<li><button type="button" class="brr" data-br="${it.bid}"><span class="brk" aria-label="BGG 第 ${it.rank} 名">${it.rank}</span>${coverHTML({id:it.id, zh:it.zh, cover:it.cover}, "")}<span class="brt"><b>${esc(it.zh)}</b>${sb ? `<small>${esc(sb)}</small>` : ""}${facts ? `<small class="brf">${facts}</small>` : ""}${fr ? `<small class="cm">${esc(fr)}</small>` : ""}</span>${st}</button></li>`;
}
function renderBrowse(){
  if (!$("#brV")) {
    $("#view").innerHTML = `<section class="band" id="brV"><div class="in">
 <div class="lh"><h2>逛遊戲</h2><p class="ls" id="brS"></p></div>
 <div class="fl">
  <button type="button" class="btn ghost fbtn" id="fltBtn">${FICON}篩選<b id="fltN"></b></button>
  <label class="fsort">排序<select id="brSort">${Object.entries(BRS).map(([k, v]) => `<option value="${k}"${k === fb.s ? " selected" : ""}>${v}</option>`).join("")}</select></label>
  <label class="tog"><input type="checkbox" id="brHide"${fb.hide ? " checked" : ""}><span>隱藏記錄過的</span></label>
 </div>
 <div class="fchips" id="fltChips"></div>
 <ul class="brl" id="brL"></ul>
 <div class="brm" id="brMore"></div></div></section>`;
    $("#fltBtn").addEventListener("click", openFilter);
    $("#brSort").addEventListener("change", e => { fb.s = e.target.value; brChanged(); });
    $("#brHide").addEventListener("change", e => { fb.hide = e.target.checked; brChanged(); });
  }
  paintBrowse();
}
function brChanged(){ brShown = BR_N; saveBrF(); paintBrowse(); }
function paintBrowse(){
  const ul = $("#brL"); if (!ul) return;
  $("#fltChips").innerHTML = chipsHTML(fb); $("#fltN").textContent = fCount(fb) || "";
  if (!BRL) {
    $("#brS").textContent = "BGG 排名前 2,000 名";
    ul.innerHTML = '<li class="none">正在載入 BGG 前 2000 名…</li>'; $("#brMore").innerHTML = "";
    const p = loadBrowse(); if (p) p.then(() => { if (view === "browse") { if (BRL) paintBrowse(); else ul.innerHTML = '<li class="none">載入失敗，請檢查網路後重新整理。</li>'; } });
    else ul.innerHTML = '<li class="none">載入失敗，請檢查網路後重新整理。</li>';
    return;
  }
  const R = BRR = brRows(), raw = $("#q").value.trim(), n = fCount(fb) + (fb.hide ? 1 : 0);
  $("#brS").textContent = "BGG 排名前 2,000 名" + (raw ? `・搜尋「${raw}」` : "") + (n || raw ? `・符合 ${R.length.toLocaleString("en-US")} 款` : "");
  brShown = Math.max(BR_N, Math.min(brShown, R.length));
  const h = R.length ? R.slice(0, brShown).map(brRow).join("")
    : `<li class="none"><span>沒有符合的遊戲。</span>${n ? '<button type="button" class="btn ghost" data-brclr>清除篩選</button>' : ""}</li>`;
  if (ul._h !== h) { ul.innerHTML = h; ul._h = h; }     // 資料更新時內容一樣就不重畫（封面不會閃）
  paintBrMore();
}
function paintBrMore(){
  const m = $("#brMore"); if (!m) return;
  const left = BRR.length - brShown;
  m.innerHTML = left > 0 ? `<button type="button" class="btn ghost" data-brmore>再看 ${Math.min(BR_N, left)} 款・還有 ${left.toLocaleString("en-US")} 款</button>` : BRR.length > BR_N ? `<p class="hint">已經列完 ${BRR.length.toLocaleString("en-US")} 款</p>` : "";
  // 捲到快底的時候自動再列下一批（重新 observe 才會再通知一次）
  if (!("IntersectionObserver" in window)) return;
  if (!brIO) brIO = new IntersectionObserver(es => { if (view === "browse" && es.some(e => e.isIntersecting)) brMore(); }, {rootMargin:"0px 0px 900px 0px"});
  brIO.disconnect(); if (left > 0) brIO.observe(m);
}
function brMore(){
  const ul = $("#brL"); if (!ul || brShown >= BRR.length) return;
  const a = brShown; brShown = Math.min(BRR.length, brShown + BR_N);
  const h = BRR.slice(a, brShown).map(brRow).join(""); ul.insertAdjacentHTML("beforeend", h); ul._h += h;
  paintBrMore();
}
// 點一款：記錄過的打開那款；沒有的跟新增遊戲一樣打開「加入我的記錄」（按儲存才加進去）
function brOpen(bid){
  const id = gidOf(bid), d = BRD.get(bid);
  if (d && !BX[id]) BX[id] = bxOf(d, id, bid);
  if (mine[id] || shared[id] || CATI[id] || COMM[id]) openGame(id); else pickBGG(bid);
}
document.addEventListener("click", e => {
  if (e.target.closest("[data-brmore]")) { brMore(); return; }
  if (e.target.closest("[data-brclr]")) { Object.assign(fb, FB0(), {hide:false}); const h = $("#brHide"); if (h) h.checked = false; brChanged(); }
});

/* ---------- 遊戲幫手：玩的時候用得到的小工具（跟評分、記錄分開） ---------- */
const rnd = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
const shuffle = L => { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const FP_COL = ["#e5483a","#f2a300","#2f9e5b","#2f7de1","#9b4dd6","#e0569b","#14a3a3","#8a6a3a","#5a6b7d","#c2d93a"];
let SP = {m:"finger", k:"one"}, SPN = (() => { try { const a = JSON.parse(localStorage.getItem("spNames") || "[]"); return Array.isArray(a) ? a.filter(x => typeof x === "string").slice(0, 20) : []; } catch { return []; } })();
const FZ = {pts:new Map(), t:0, done:false, id:0, at:0};
// 手指選人要先選幾個人。iPhone 的 Safari 一次最多只認得 5 根手指（第 6 根放上去，所有手指都會被取消），
// 所以人數超過這支手機認得的手指數就改成「輪流點一下」：每個人點一下留下圈圈，圈圈會留著，到齊了再選。電腦不能多指，一律輪流點。
let SPC = (() => { try { const v = +localStorage.getItem("spCnt"); return v >= 2 && v <= 10 ? v : 4; } catch { return 4; } })();
const FCAP = (() => { const m = navigator.maxTouchPoints || 0; return !matchMedia("(pointer:coarse)").matches ? 1 : m >= 2 ? Math.min(m, 10) : 5; })();
const fzTap = () => SPC > FCAP;
function renderTools(){
  if ($("#tl")) { toolsLive(); return; }   // 資料更新時不重畫，免得選到一半被洗掉；只更新朋友和遊戲的建議
  $("#view").innerHTML = `<section class="band" id="tl"><div class="in">
 <div class="lh"><h2>遊戲幫手</h2><p class="ls">玩的時候用得到的小工具</p></div>
 <div class="seg2 tsw" role="group" aria-label="小工具"><button type="button" data-tool="sp">決定起始玩家</button><button type="button" data-tool="sc">計分板</button><a href="#tier">排名圖</a></div>
 <section class="panel tool" id="tSP"><h2>決定起始玩家</h2>
  <div class="seg2" role="group" aria-label="方式"><button type="button" data-spm="finger">手指選人</button><button type="button" data-spm="list">抽名單</button></div>
  <div class="seg2 sk" role="group" aria-label="要選什麼"><button type="button" data-spk="one">選起始玩家</button><button type="button" data-spk="order">排出順序</button></div>
  <div id="spF">
   <div class="spc"><span>幾個人</span><div class="stp"><button type="button" data-spc="-1" aria-label="少一個人">−</button><b id="spCn"></b><button type="button" data-spc="1" aria-label="多一個人">＋</button></div><span class="spcm" id="spCm"></span></div>
   <div class="fz" id="fz" aria-label="選起始玩家的框"><p class="fzh" id="fzh"></p><p class="fzb" id="fzb" hidden>點一下框框再來一次</p></div>
  </div>
  <div id="spL" hidden>
   <p class="pl spnl">名單 <span class="fine" id="spCntL"></span></p>
   <div class="spsel" id="spNames"></div>
   <div class="spin"><input id="spI" maxlength="12" placeholder="輸入名字，按 Enter 加入" autocomplete="off" enterkeyhint="done"><button type="button" class="btn ghost" id="spAdd">加入</button></div>
   <p class="pl" id="spSugT">還沒加入的朋友 <span class="fine">點一下加入</span></p><div class="tp spn spsug" id="spSug"></div>
   <div class="row spgo"><button type="button" class="btn" id="spGo"></button><button type="button" class="lnk" id="spClr">清空名單</button></div>
   <div class="spr" id="spR" aria-live="polite"></div>
  </div>
 </section>
 <section class="panel tool" id="tSC"><h2>計分板</h2>
  <div id="scNow"></div>
  <p class="pl">玩什麼 <span class="fine">選填，結束後可以存進聚會或這款的紀錄</span></p>
  <div id="scPick"></div>
  <div id="scGrp"></div>
  <p class="pl">玩家 <span class="fine" id="scCntL"></span></p>
  <div class="spsel" id="scNames"></div>
  <div class="spin"><input id="scI" maxlength="12" placeholder="輸入名字，按 Enter 加入" autocomplete="off" enterkeyhint="done"><button type="button" class="btn ghost" id="scAdd">加入</button></div>
  <p class="pl" id="scSugT">還沒加入的朋友 <span class="fine">點一下加入</span></p><div class="tp spn spsug" id="scSug"></div>
  <p class="pl">計分方式 <span class="fine">開始後每個人可以自己換</span></p>
  <div class="seg2 sk scmode" role="group" aria-label="計分方式"><button type="button" data-scmode="s">簡易：打總分</button><button type="button" data-scmode="c">複雜：分項目加總</button></div>
  <p class="fine scmh" id="scMH"></p>
  <div class="seg2 sk" role="group" aria-label="怎樣算贏"><button type="button" data-sclow="0">分數高的贏</button><button type="button" data-sclow="1">分數低的贏</button></div>
  <div class="row spgo"><button type="button" class="btn" id="scGo">開始計分</button></div>
  <p class="fine scm">玩家名單跟「決定起始玩家」的抽名單是同一份；用抽名單排出順序後，這裡也會照那個順序。</p>
 </section>
</div></section>`;
  paintTool(); paintSP(); paintSC(); fzReset(); bindFZ();
}
function toolsLive(){
  const sug = sugHTML(); $("#spSug").innerHTML = sug; $("#spSugT").hidden = !sug; $("#scSug").innerHTML = sug; $("#scSugT").hidden = !sug;
  const q = $("#scPick .gpq"); if (q) q.parentElement.querySelector(".gpl").innerHTML = gpSug(q.value);
  if (!SCGE) paintSCGrp();
  paintSCNow();
}
function paintTool(){
  document.querySelectorAll("[data-tool]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tool === TOOL)));
  $("#tSP").hidden = TOOL !== "sp"; $("#tSC").hidden = TOOL !== "sc";
}
function paintSP(){
  document.querySelectorAll("[data-spm]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.spm === SP.m)));
  document.querySelectorAll("[data-spk]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.spk === SP.k)));
  $("#spF").hidden = SP.m !== "finger"; $("#spL").hidden = SP.m !== "list";
  $("#spCn").textContent = SPC + " 人"; $("#spCm").textContent = fzTap() ? "輪流點一下" : "一起放手指";
  $("[data-spc='-1']").disabled = SPC <= 2; $("[data-spc='1']").disabled = SPC >= 10;
  $("#spGo").textContent = SP.k === "one" ? "抽起始玩家" : "排出順序";
  $("#spNames").innerHTML = namesHTML(); $("#spCntL").textContent = cntTxt();
  const sug = sugHTML();
  $("#spSug").innerHTML = sug; $("#spSugT").hidden = !sug;
  $("#spGo").disabled = SPN.length < 2; $("#spClr").hidden = !SPN.length;
  if (!FZ.pts.size) fzHint();
  paintSCNames();
}
// 名單（抽名單和計分板共用）：已經加入的人放在上面的框裡（實心、有顏色，跟計分卡片同色），還沒加入的朋友放下面（虛線），點一下加入
// 玩家顏色：點名字前面的圓點可以自己選，照名字記在這台裝置上（localStorage spCol），下次同一個人還是同一個顏色；沒選的照順序用還沒被選走的顏色
const PCOL = [...FP_COL, "#f07c2a", "#6b5bd6"], okHex = c => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
let SPCOL = (() => { try { const o = JSON.parse(localStorage.getItem("spCol") || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch { return {}; } })(), PALI = -1;
function setCol(n, c){ delete SPCOL[n]; SPCOL[n] = c; const k = Object.keys(SPCOL); k.slice(0, Math.max(0, k.length - 100)).forEach(x => delete SPCOL[x]); try { localStorage.setItem("spCol", JSON.stringify(SPCOL)); } catch {} }
function colorsFor(L){ const fixed = L.map(n => okHex(SPCOL[n]) ? SPCOL[n] : ""), used = new Set(fixed), free = PCOL.filter(c => !used.has(c)); let k = 0; return fixed.map(c => c || free[k++ % free.length] || PCOL[0]); }
const swHTML = (cur, attr, others = []) => PCOL.map(c => `<button type="button" class="csw${others.includes(c) ? " used" : ""}" style="--c:${c}" ${attr}="${c}" aria-label="${others.includes(c) ? "別人用的顏色" : "顏色"}" aria-pressed="${c === cur}"></button>`).join("");
const namesHTML = () => { if (!SPN.length) return '<span class="fine">還沒有人。點下面的朋友，或輸入名字加進來。</span>'; const C = colorsFor(SPN);
  return SPN.map((n, i) => `<span class="pch" style="--c:${C[i]}"><button type="button" class="pchd" data-spcol="${i}" aria-label="選${esc(n)}的顏色" aria-expanded="${PALI === i}"></button><button type="button" class="pchx" data-spx="${i}" aria-label="拿掉${esc(n)}">${esc(n)}<span aria-hidden="true">×</span></button></span>`).join("")
    + (PALI >= 0 && PALI < SPN.length ? `<div class="pchp"><p>選「${esc(SPN[PALI])}」的顏色</p>${swHTML(C[PALI], "data-sppick", C.filter((_, k) => k !== PALI))}</div>` : ""); };
const cntTxt = () => SPN.length ? `已加入 ${SPN.length} 人・點圓點換顏色` : "";
const scFriends = ex => [...new Set([me && nameOf(me.uid), ...Object.keys(profiles).map(nameOf)].filter(n => n && n !== "朋友" && !ex.includes(n)))].slice(0, 16);
const sugHTML = () => scFriends(SPN).map(n => `<button type="button" data-spa="${esc(n)}"${spuAttr(n)}>＋ ${esc(n)}</button>`).join("");
const saveSPN = () => { try { localStorage.setItem("spNames", JSON.stringify(SPN)); } catch {} };
// 名單上的名字是網站上的哪位朋友（帳號）：從名單點朋友加入的、或計分完選過的，記在這台（localStorage spUid）；"-"＝選了「不是網站上的人」。
// 沒記過的，名字跟某位朋友的暱稱一模一樣就算他（跟聚會的「跟誰玩」一樣，mkWho）。送邀請只用這裡對到的帳號，不用猜的
let SPU = (() => { try { const o = JSON.parse(localStorage.getItem("spUid") || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch { return {}; } })();
function setU(n, u){ if (!n) return; delete SPU[n]; SPU[n] = u || "-"; const K = Object.keys(SPU); if (K.length > 100) delete SPU[K[0]]; try { localStorage.setItem("spUid", JSON.stringify(SPU)); } catch {} }
const uidOf = n => { if (isMeName(n)) return ""; const u = SPU[n]; if (u === "-") return ""; if (u && profiles[u] && !(me && u === me.uid)) return u; return mkWho(n).u || ""; };
const frU = n => { for (const u of Object.keys(profiles)) if (nameOf(u) === n && !(me && u === me.uid)) return u; return ""; };
const spuAttr = n => { const u = frU(n); return u ? ` data-spu="${esc(u)}"` : ""; };
function spAdd(n){ n = (n || "").trim().slice(0, 12); if (!n || SPN.includes(n) || SPN.length >= 20) return; SPN.push(n); saveSPN(); $("#spR").innerHTML = ""; paintSP(); }
function spGo(){
  const r = $("#spR"), b = $("#spGo"); if (SPN.length < 2 || b.dataset.busy) return;
  if (SP.k === "order") { SPN = shuffle(SPN); saveSPN(); paintSP(); r.innerHTML = `<ol class="spo">${SPN.map((n, i) => `<li${i ? "" : ' class="win"'}><b>${i + 1}</b>${esc(n)}${i ? "" : "<small>起始玩家</small>"}</li>`).join("")}</ol>`; return; }
  // 名字快速輪一圈再停下來，比較有抽籤的感覺
  const win = rnd(SPN.length), steps = 14 + rnd(SPN.length); let i = 0; b.dataset.busy = "1";
  const tick = () => { r.innerHTML = `<p class="spw roll">${esc(SPN[(win + steps - i) % SPN.length])}</p>`; if (i++ < steps) setTimeout(tick, 30 + i * 6); else { r.innerHTML = `<p class="spw"><small>起始玩家</small>${esc(SPN[win])}</p>`; delete b.dataset.busy; navigator.vibrate && navigator.vibrate(60); } };
  tick();
}
$("#view").addEventListener("click", e => {
  if (!$("#tl")) return;
  const tb = e.target.closest("[data-tool]"); if (tb) { TOOL = tb.dataset.tool; try { localStorage.setItem("tool", TOOL); } catch {} fzReset(); paintTool(); return; }
  if (scClick(e.target)) return;
  const m = e.target.closest("[data-spm]"); if (m) { SP.m = m.dataset.spm; fzReset(); paintSP(); return; }
  const c = e.target.closest("[data-spc]"); if (c) { SPC = Math.min(10, Math.max(2, SPC + +c.dataset.spc)); try { localStorage.setItem("spCnt", SPC); } catch {} fzReset(); paintSP(); return; }
  const k = e.target.closest("[data-spk]"); if (k) { SP.k = k.dataset.spk; fzReset(); $("#spR").innerHTML = ""; paintSP(); return; }
  const pc = e.target.closest("[data-spcol]"); if (pc) { PALI = PALI === +pc.dataset.spcol ? -1 : +pc.dataset.spcol; paintSP(); return; }
  const sw = e.target.closest("[data-sppick]"); if (sw) { if (SPN[PALI]) setCol(SPN[PALI], sw.dataset.sppick); PALI = -1; paintSP(); return; }
  const x = e.target.closest("[data-spx]"); if (x) { SPN.splice(+x.dataset.spx, 1); PALI = -1; saveSPN(); $("#spR").innerHTML = ""; paintSP(); return; }
  const a = e.target.closest("[data-spa]"); if (a) { if (a.dataset.spu) setU(a.dataset.spa.trim().slice(0, 12), a.dataset.spu); spAdd(a.dataset.spa); return; }
  if (e.target.closest("#spAdd")) { spAdd($("#spI").value); $("#spI").value = ""; $("#spI").focus(); return; }
  if (e.target.closest("#spGo")) { spGo(); return; }
  if (e.target.closest("#spClr")) { SPN = []; saveSPN(); $("#spR").innerHTML = ""; paintSP(); }
});
$("#view").addEventListener("keydown", e => { if ((e.target.id === "spI" || e.target.id === "scI") && e.key === "Enter" && !e.isComposing) { e.preventDefault(); spAdd(e.target.value); e.target.value = ""; } });
// 手指選人：每個人一根手指放在框裡，選好的人數到齊、停一下就隨機選一個（或排出順序）；手指全部放開就重來。
// 人數比手機認得的手指多（fzTap）時改成輪流點：點一下留下圈圈，再點一次自己的圈圈拿掉，到齊就選，選完點一下框框重來。
function fzHint(){ const h = $("#fzh"); if (!h) return; const n = FZ.pts.size, tap = fzTap(), what = SP.k === "one" ? "選出起始玩家" : "排出順序";
  h.innerHTML = FZ.done ? "" : !n ? (tap
      ? `${SPC} 個人輪流點一下<small>點在靠近自己的地方、記住自己的顏色，到齊就會${what}；點錯了再點一下圈圈就拿掉</small><small class="fzw">${FCAP < 2 ? "電腦沒辦法多指，所以改成輪流點" : `手機一次最多只認得 ${FCAP} 根手指，所以 ${FCAP + 1} 人以上改成輪流點`}</small>`
      : `每個人放一根手指在這裡<small>${SPC} 個人的手指都放好、停 2 秒就會${what}</small>`)
    : n < SPC ? `${n}／${SPC}<small>${tap ? "還沒點的人輪流點一下" : "等其他人放手指…"}</small>` : tap ? "到齊了，準備選…" : "準備選了，手指別動…";
  h.hidden = !h.innerHTML; const b = $("#fzb"); if (b) b.hidden = !(FZ.done && tap); }
function fzReset(){ clearTimeout(FZ.t); FZ.pts.clear(); FZ.done = false; const z = $("#fz"); if (z) { z.querySelectorAll(".fp").forEach(el => el.remove()); z.classList.remove("arm", "done"); } fzHint(); }
function fzArm(){ const z = $("#fz"), full = FZ.pts.size >= SPC; clearTimeout(FZ.t); z.classList.toggle("arm", full); fzHint(); if (full) FZ.t = setTimeout(fzPick, fzTap() ? 1500 : 2000); }
function fzPick(){
  const z = $("#fz"), ids = [...FZ.pts.keys()]; if (!z || ids.length < Math.max(2, SPC)) return;
  FZ.done = true; FZ.at = Date.now(); z.classList.remove("arm"); z.classList.add("done"); fzHint();
  if (SP.k === "one") { const w = ids[rnd(ids.length)]; for (const [id, p] of FZ.pts) { p.el.classList.add(id === w ? "win" : "lose"); if (id === w) p.el.querySelector("b").textContent = "起始"; } }
  else shuffle(ids).forEach((id, i) => { const p = FZ.pts.get(id); p.el.querySelector("b").textContent = i + 1; p.el.classList.add(i ? "ord" : "win"); });
  navigator.vibrate && navigator.vibrate(80);
}
function bindFZ(){
  const z = $("#fz"), pos = (e, p) => { const r = z.getBoundingClientRect(); p.x = e.clientX - r.left; p.y = e.clientY - r.top; p.el.style.left = p.x + "px"; p.el.style.top = p.y + "px"; };
  const add = (key, e) => {
    const used = new Set([...FZ.pts.values()].map(p => p.c)), c = FP_COL.find(x => !used.has(x)) || FP_COL[FZ.pts.size % FP_COL.length];
    const el = document.createElement("div"); el.className = "fp"; el.style.setProperty("--c", c); el.innerHTML = "<b></b>";
    const p = {el, c}; pos(e, p); z.append(el); FZ.pts.set(key, p); fzArm();
  };
  z.addEventListener("pointerdown", e => {
    e.preventDefault();
    if (fzTap()) {   // 輪流點：圈圈留著；點到自己的圈圈就拿掉；選完後點一下重來（剛選完 0.7 秒內不算，免得還沒看清楚就被洗掉）
      if (FZ.done) { if (Date.now() - FZ.at > 700) fzReset(); return; }
      const r = z.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      for (const [k, p] of FZ.pts) if (Math.hypot(p.x - x, p.y - y) < 48) { p.el.remove(); FZ.pts.delete(k); fzArm(); return; }
      if (FZ.pts.size < SPC) add("t" + ++FZ.id, e);
      return;
    }
    if (FZ.done || FZ.pts.size >= SPC || FZ.pts.has(e.pointerId)) return;   // 比選的人數多的手指不算
    add(e.pointerId, e);
  });
  z.addEventListener("pointermove", e => { const p = FZ.pts.get(e.pointerId); if (p && !FZ.done) pos(e, p); });
  const up = e => { const p = FZ.pts.get(e.pointerId); if (!p) return; FZ.pts.delete(e.pointerId);
    if (FZ.done) { if (!FZ.pts.size) setTimeout(() => { if (!FZ.pts.size) fzReset(); }, 1200); return; }
    p.el.remove(); fzArm(); };
  z.addEventListener("pointerup", up); z.addEventListener("pointercancel", up);
  z.addEventListener("contextmenu", e => e.preventDefault());
  z.addEventListener("touchmove", e => e.preventDefault(), {passive:false});
}
/* ---------- 計分板：每個人一張顏色卡片，按鈕或數字鍵加減分；結束後可以存成那款遊戲的一場紀錄 ---------- */
// 還沒存成紀錄的計分可以同時有好幾場（v178）：SCS＝這個帳號的每一場，SC＝現在打開的那一場。
// 每一場各存一份：這台裝置 localStorage「scNow:編號」，也同步到帳號 users/{uid}/games/__n編號（{j 內容, upd}，只有自己讀得到），收起、切 App、重新整理、換手機都能接著記。
// 存成紀錄或刪掉才會清掉。v177 以前只有一場（localStorage scoreNow），第一次打開時搬過來
// SC = {gid 遊戲, zh 名稱, n 玩家, k 每個人的顏色, x 沒記到分數, rk 自己選的名次（0＝照分數）, s 簡易的總分, h 每個人加減的歷史, m 每個人的計分方式（s 簡易／c 複雜）, c 項目名稱（大家共用）, g 每一項每個人的分數（g[項目][玩家]，沒填是 null）,
//       u 復原用, low 低分贏, t 開始時間, end 已結束, pt 從哪一場聚會開始的（見 scPt）,
//       id 編號, o 哪個帳號的, v 最後改的時間, y 雲端確認過的版本（v 比 y 新＝還沒上傳）}
let TOOL = (() => { try { return localStorage.getItem("tool") === "sc" ? "sc" : "sp"; } catch { return "sp"; } })();
let SCLOW = (() => { try { return localStorage.getItem("scLow") === "1"; } catch { return false; } })();
let SCMODE = (() => { try { return localStorage.getItem("scMode") === "c" ? "c" : "s"; } catch { return "s"; } })();
let SCPICK = null, scDoneArm = false, scDelArm = "", SCSAVE = null, scHeld = false, KP = null, WL = null;
const scD = $("#scD"), scCol = i => (SC && SC.k && SC.k[i]) || FP_COL[i % FP_COL.length], fmtPM = d => d >= 0 ? "+" + d : "−" + -d, fmtN = v => v < 0 ? "−" + -v : String(v);
const SCK = "scNow:", SCN = "__n", SCMAX = 20, okSid = x => typeof x === "string" && /^[0-9a-z]{6,24}$/.test(x);
const scSid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5).padEnd(3, "0");
function sc0(o){
  try {
    if (!o || !Array.isArray(o.n)) return null;
    const n = o.n.filter(x => typeof x === "string" && x).slice(0, 20); if (!n.length) return null;
    const num = x => Number.isFinite(x) ? x : 0, C = [], G = [];
    (Array.isArray(o.c) ? o.c : []).slice(0, 30).forEach((x, r) => { if (typeof x !== "string" || !x.trim()) return; const row = Array.isArray(o.g) && Array.isArray(o.g[r]) ? o.g[r] : []; C.push(x.trim().slice(0, 20)); G.push(n.map((_, i) => Number.isFinite(row[i]) ? row[i] : null)); });
    return {id:okSid(o.id) ? o.id : scSid(), o:s0(o.o, 128), v:numv(o.v) || 0, y:numv(o.y) || 0, gid:typeof o.gid === "string" && okId(o.gid) ? o.gid : "", zh:s0(o.zh), bid:Math.max(0, Math.round(numv(o.bid) || 0)), cn:!!o.cn, n, s:n.map((_, i) => num(o.s && o.s[i])), h:n.map((_, i) => Array.isArray(o.h && o.h[i]) ? o.h[i].filter(x => typeof x === "string").slice(-200) : []),
      m:n.map((_, i) => Array.isArray(o.m) && o.m[i] === "c" ? "c" : "s"), c:C, g:G, k:n.map((_, i) => Array.isArray(o.k) && okHex(o.k[i]) ? o.k[i] : FP_COL[i % FP_COL.length]),
      u:(Array.isArray(o.u) ? o.u : []).filter(x => x && Number.isInteger(x.i) && x.i >= 0 && x.i < n.length && (x.r == null ? Number.isFinite(x.b) : Number.isInteger(x.r) && x.r >= 0 && x.r < C.length && (x.b === null || Number.isFinite(x.b)))).slice(-100),
      x:n.map((_, i) => Array.isArray(o.x) && o.x[i] === true), rk:n.map((_, i) => Array.isArray(o.rk) && Number.isInteger(o.rk[i]) && o.rk[i] > 0 && o.rk[i] <= n.length ? o.rk[i] : 0),
      iv:(Array.isArray(o.iv) ? o.iv : []).filter(x => typeof x === "string" && x && x.length <= 128).slice(0, 20),
      low:!!o.low, t:numv(o.t) || Date.now(), end:!!o.end,
      ...(o.pt && typeof o.pt.k === "string" && o.pt.k ? {pt:{k:o.pt.k.slice(0, 200), d:/^\d{4}-\d{2}-\d{2}$/.test(o.pt.d) ? o.pt.d : "", p:s0(o.pt.p, 200)}} : {})};
  } catch { return null; }
}
let SCS = [], SC = null, scsT = 0;
const scsFly = new Map();   // 每一場最後送出去的版本（離線時要等連上網路才會確認）；同一版不重複送
const scGet = id => SCS.find(S => S.id === id) || null;
const scWith = (S, f) => { const o = SC; SC = S; try { return f(); } finally { SC = o; } };   // 算別場的總分、名次
const scPut = S => { try { localStorage.setItem(SCK + S.id, JSON.stringify(S)); } catch {} };
const scRoom = () => SCS.length < SCMAX || (toast(`最多同時 ${SCMAX} 場，先存好或刪掉幾場再開始`), false);
// 改了就先存在這台裝置，過一下子再上傳（不用每按一次就寫一次雲端）；收起來、切走時馬上上傳
function saveSC(S = SC){ if (!S) return; S.v = Math.max(Date.now(), S.v + 1); scPut(S); if (!scsT) scsT = setTimeout(scsPush, 2500); }
const scAdd = S => { SCS.push(S); SC = S; saveSC(); };
function scsPush(){
  clearTimeout(scsT); scsT = 0; if (!me || !api || loading()) return;
  for (const S of SCS) {
    const v = S.v; if (v <= S.y || S.o !== me.uid || scsFly.get(S.id) === v) continue;
    const {o, y, ...d} = S; scsFly.set(S.id, v);
    api.commit([{t:"set", p:["users", me.uid, "games", SCN + S.id], data:{j:JSON.stringify(d), upd:v}}])
      .then(() => { if (SCS.includes(S)) { S.y = Math.max(S.y, v); scPut(S); } }, e => { console.error(e); const w = dbWhy(e); if (w) toast(w); });
  }
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") scsPush(); });
window.addEventListener("pagehide", () => scsPush());
// 拿掉一場（存成紀錄了，或不要了）：這台和雲端都清掉
function scForget(S){ SCS = SCS.filter(x => x !== S); if (SC === S) SC = null; try { localStorage.removeItem(SCK + S.id); } catch {} }
function scDrop(S){
  if (!S) return; scForget(S);
  if (me && api) api.commit([{t:"del", p:["users", me.uid, "games", SCN + S.id]}]).catch(e => console.error(e));
}
// 登入後讀出這台裝置上這個帳號的每一場
function scsLoad(uid){
  const L = [], cur = SC && SC.id;
  try {
    for (const k of Object.keys(localStorage)) { if (!k.startsWith(SCK)) continue; let S = null; try { S = sc0(JSON.parse(localStorage.getItem(k))); } catch {} if (S && SCK + S.id === k && S.o === uid) L.push(S); }
    const S = sc0(JSON.parse(localStorage.getItem("scoreNow") || "null"));
    if (S) { S.o = uid; S.v = Date.now(); S.y = 0; L.push(S); localStorage.setItem(SCK + S.id, JSON.stringify(S)); }
    localStorage.removeItem("scoreNow");
  } catch (e) { console.error(e); }
  SCS = L; SC = L.find(S => S.id === cur) || null;
}
// 雲端的有變（另一台手機接著記、存好或刪掉了）。兩邊都有就用比較新的；這台還沒上傳過的留著、等一下上傳
function scsFromCloud(o, cache){
  for (const k in o) {
    if (!k.startsWith(SCN)) continue; const id = k.slice(SCN.length), v = numv(o[k] && o[k].upd) || 0, S = scGet(id); if (!okSid(id) || (S && S.v >= v)) continue;
    let c = null; try { c = sc0(JSON.parse(o[k].j)); } catch {} if (!c || c.id !== id) continue;
    Object.assign(c, {o:me.uid, v, y:v}); scPut(c);
    if (!S) { SCS.push(c); continue; }
    if (!c.pt) delete S.pt; Object.assign(S, c);
    if (S === SC && scD.open) { kpClose(); renderSCB(); if (S.end) wlOff(); }
  }
  if (!cache) for (const S of SCS.filter(x => x.y && x.v <= x.y && !o[SCN + x.id])) {
    const on = S === SC && scD.open; scForget(S); if (on) { scD.close(); toast("這場計分已經在別的裝置存好或刪掉了"); }
  }
  if (!scsT && SCS.some(S => S.v > S.y)) scsT = setTimeout(scsPush, 1500);
}
// 開始計分的那天：先保存、過幾天才記完的，也記在玩的那天
const scDate = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const scDay = (S = SC) => (S.pt && S.pt.d) || scDate(S.t);
const scWhen = S => { const d = new Date(S.t), x = scDate(S.t); return x === today() ? `今天 ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")} 開始` : `${ptDate(x)}開始`; };
// 名次：同分同名次（1、1、3）
// 事後補記：有選「排名」的人照選的名次；其他有分數的照分數排，依序填進還沒被選走的名次；「沒記到」又沒選排名的不排名次（r＝0，排最後）
function scRank(){
  const L = SC.n.map((n, i) => ({n, s:scTot(i), i, x:!!SC.x[i], m:SC.rk[i] || 0})), taken = new Set(L.filter(y => y.m).map(y => y.m));
  const auto = L.filter(y => !y.m && !y.x).sort((a, b) => SC.low ? a.s - b.s : b.s - a.s);
  let slot = 1;
  for (let k = 0; k < auto.length;) {
    let j = k; while (j < auto.length && auto[j].s === auto[k].s) j++;
    while (taken.has(slot)) slot++;
    for (let q = k; q < j; q++) auto[q].r = slot;
    for (let cnt = j - k; cnt > 0; slot++) if (!taken.has(slot)) cnt--;   // 同分佔掉後面的名次（1、1、3）
    k = j;
  }
  L.forEach(y => { if (y.m) y.r = y.m; else if (y.x) y.r = 0; });
  return L.sort((a, b) => (a.r || 1e9) - (b.r || 1e9) || a.x - b.x || (SC.low ? a.s - b.s : b.s - a.s));
}
function scLeaders(){ if (SC.n.length < 2) return new Set(); const R = scRank(), w = R.filter(y => y.r === 1); return w.length && w.length < R.filter(y => y.r).length ? new Set(w.map(y => y.i)) : new Set(); }
// 每個人的總分：簡易＝直接打的總分；複雜＝每一項加起來。兩種的分數都留著，切換不會不見
const scTot = i => SC.m[i] === "c" ? SC.g.reduce((a, row) => a + (row[i] || 0), 0) : SC.s[i];
// 複雜計分的明細（結果、紀錄、分享用）：「金錢 12、建築 30」
const scBD = (i, sep = "、") => SC.m[i] === "c" ? SC.c.map((t, r) => SC.g[r][i] == null ? "" : `${t} ${fmtN(SC.g[r][i])}`).filter(Boolean).join(sep) : "";
// 每款遊戲的計分項目（項目群組）：可以在計分板設定先寫好，計分時加的項目也會記下來，下次選同一款就自動帶出來。
// 存在帳號裡 users/{uid}/games/__sc（跟書櫃順序一樣只有自己看得到，換手機也在；id 有「__」不會被當成一款遊戲），這台裝置也留一份（localStorage scCats）。
// SCG = {遊戲 id: {z 遊戲名稱, c [項目], t 第一次寫的時間, f 從哪位朋友帶入的}}，最近改的放後面，最多 200 款。c 是空的＝自己清掉了，不要再帶入朋友寫的
// 大家共用（v176）：自己寫的（沒有 f）同步到 scitems/{uid}，朋友讀得到；自己還沒寫過的那款就帶入朋友寫的（SCPUB），好幾個人寫過就用最早寫的那份。
// 帶入後改了、計分完就存成自己的一份，之後各改各的，不會動到別人的
const catsOK = a => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === "string" && x.trim()).map(x => x.trim().slice(0, 20)))].slice(0, 30) : [];
function scg0(o){
  const r = {}; if (!o || typeof o !== "object" || Array.isArray(o)) return r;
  for (const k of Object.keys(o)) { const v = o[k], c = catsOK(Array.isArray(v) ? v : v && v.c); if (!okId(k) || !(c.length || (v && Array.isArray(v.c)))) continue;
    r[k] = {z:s0(v && v.z, 60), c}; const t = numv(v && v.t); if (t) r[k].t = t; const f = s0(v && v.f, 128); if (f) r[k].f = f; }
  return r;
}
let scgOK = false;   // 這個帳號雲端上的 __sc 讀到了（SCG 確定是這個帳號的），才能同步給朋友
let SCG = (() => { try { return scg0(JSON.parse(localStorage.getItem("scCats") || "{}")); } catch { return {}; } })(), scgDirty = false, scgUid = "", scgT = 0, scgMig = false;
const sameC = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const scKeys = gid => { const id = canon(gid); return Object.keys(SCG).filter(k => k === gid || canon(k) === id); };   // 連到 BGG 前後 ID 可能不一樣，都算同一款
const scOwn = gid => (gid && (SCG[gid] || SCG[scKeys(gid)[0]])) || null;
// 朋友寫的：{uid: {遊戲 id: {z, c, t}}}
let SCPUB = {}, SCMY = null, scpT = 0;   // SCMY＝雲端上自己共用的那份（null＝還沒讀到）
function scFrom(gid){
  if (!gid) return null; const id = canon(gid); let b = null;
  for (const u in SCPUB) { if ((me && u === me.uid) || REMOVED.has(u)) continue;
    for (const k in SCPUB[u]) { const v = SCPUB[u][k]; if (!v.c.length || canon(k) !== id) continue; const t = v.t || 0; if (!b || t < b.t || (t === b.t && u < b.u)) b = {u, t, c:v.c}; } }
  return b;
}
// 這款要用的項目：自己有就用自己的，沒有就用朋友寫的
const scCatsFor = gid => { const v = scOwn(gid) || scFrom(gid); return v ? [...v.c] : []; };
// 現在用的是朋友寫的（自己還沒寫過這款）
const scLent = gid => scOwn(gid) ? null : scFrom(gid);
const scgLocal = () => { try { localStorage.setItem("scCats", JSON.stringify(SCG)); if (me) localStorage.setItem("scCatsU", me.uid); } catch {} };
function scgSet(gid, zh, c){
  if (!gid || !okId(gid)) return; c = catsOK(c);
  const old = scOwn(gid), has = old && old.c.length, pub = scFrom(gid);
  const f = has ? (old.f && sameC(old.c, c) ? old.f : "") : pub && sameC(pub.c, c) ? pub.u : "";   // 帶入後沒改過的記下是誰寫的，不用再分享一份
  scKeys(gid).forEach(k => delete SCG[k]);
  if (c.length || pub) { SCG[gid] = {z:s0(zh, 60), c, t:has && !old.f ? old.t || 1 : Date.now()}; if (f) SCG[gid].f = f; }   // 1＝v176 以前寫的，沒有時間，算最早
  const k = Object.keys(SCG); k.slice(0, Math.max(0, k.length - 200)).forEach(x => delete SCG[x]);
  scgLocal(); scgSave();
}
function scgSave(){ scgDirty = true; scgUid = me ? me.uid : ""; clearTimeout(scgT); scgT = setTimeout(scgFlush, 800); }
function scgFlush(){
  clearTimeout(scgT); if (!scgDirty) return; scgDirty = false; if (!me || !api || me.uid !== scgUid) return;
  api.commit([{t:"set", p:["users", me.uid, "games", "__sc"], data:{g:SCG, upd:Date.now()}}]).catch(err => { console.error(err); const w = dbWhy(err); if (w) toast(w); });
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { scgFlush(); pushPub(); } });
window.addEventListener("pagehide", () => { scgFlush(); pushPub(); });
// 自己寫的項目同步給朋友：不含從朋友帶入沒改過的、清掉的、還沒存進記錄的自己新增遊戲（朋友選不到）。跟雲端上的一樣就不寫
function scMine(){
  const r = {}; for (const k in SCG) { const v = SCG[k]; if (!v.f && v.c.length && (!/^c-/.test(k) || mine[k] || shared[k])) r[k] = {z:v.z, c:v.c, t:v.t || 0}; }
  return r;
}
const scKey = g => JSON.stringify(Object.keys(g).sort().map(k => [k, g[k].z, g[k].c, g[k].t || 0]));
const canPub = () => me && SCMY && !loading() && !scgDirty && scgOK;
function pushPub(){
  clearTimeout(scpT); scpT = 0; if (!canPub()) return; const g = scMine(), was = SCMY; if (scKey(g) === scKey(was)) return;
  SCMY = g; api.commit([{t:"set", p:["scitems", me.uid], data:{g, upd:Date.now()}}]).catch(e => { console.error(e); if (SCMY === g) SCMY = was; });
}
function syncPub(){ if (!canPub() || scpT || scKey(scMine()) === scKey(SCMY)) return; scpT = setTimeout(pushPub, 1500); }
// 朋友寫的（或改的）讀到了：正在看的那款如果剛好沒有自己的，就換成朋友寫的
function scPubFrom(o){
  const had = SCPICK ? scCatsFor(SCPICK.id).length : 0, n = {};
  for (const k in o) n[k] = scg0(o[k] && o[k].g); SCPUB = n; SCMY = (me && n[me.uid]) || {};
  syncPub(); if (SCGE) return;
  if (SCPICK && !had && scCatsFor(SCPICK.id).length) { scAutoMode(); paintSC(); } else paintSCGrp();
}
// 雲端的有變（換手機、另一個分頁改了）：自己還有沒存的修改先不蓋掉。雲端還沒有（以前只記在這台裝置上）就把這台的傳上去一次
function scgFromCloud(v, cache){
  if (!cache && v && v.g) scgOK = true;
  if (scgDirty && me && me.uid === scgUid) return;
  if (v && v.g && typeof v.g === "object") { const n = scg0(v.g); if (JSON.stringify(n) === JSON.stringify(SCG)) return; SCG = n; scgLocal(); if (!SCGE) paintSCGrp(); return; }
  if (cache || scgMig) return; scgMig = scgOK = true;
  let lu = ""; try { lu = localStorage.getItem("scCatsU") || ""; } catch {}
  if (lu && me && lu !== me.uid) { SCG = {}; scgLocal(); if (!SCGE) paintSCGrp(); return; }   // 這台裝置上的是別的帳號的
  scgLocal(); if (Object.keys(SCG).length) scgSave();
}
// 計分中加、改、刪的項目記成這款的項目；沒有項目的那場不會把寫好的清掉（要清掉到設定裡編輯）
function scRemember(clear){
  if (!SC || !SC.gid || (!SC.c.length && !clear)) return;
  scgSet(SC.gid, SC.zh, SC.c);
}
// 這場玩的遊戲：記錄過的、遊戲庫裡還沒記錄的（bid＝BGG 編號），或自己新增的新遊戲（cn）
const scGame = () => SC && SC.gid ? {id:SC.gid, zh:(mine[SC.gid] && mine[SC.gid].zh) || SC.zh, bid:SC.bid || 0, cn:!!SC.cn} : null;
const fmtMin = m => m < 60 ? m + " 分鐘" : Math.floor(m / 60) + " 小時" + (m % 60 ? " " + (m % 60) + " 分" : "");
// 選遊戲：沒打字列最近玩過的；打字先找自己的記錄，再找遊戲庫（BGG 前 10000 名＋大家新增的），都沒有就自己新增
function gpRecent(skip){
  const L = all().filter(g => !skip || !skip.has(g.id)).sort((a, b) => ((lastPlay(b) || {}).d || "").localeCompare((lastPlay(a) || {}).d || "") || (b.upd || 0) - (a.upd || 0));
  return L.slice(0, 6);
}
function gpSug(raw, skip){
  const t = (raw || "").trim();
  if (!t) { const L = gpRecent(skip); return L.length ? `<div class="tp spn">${L.map(g => `<button type="button" data-gpk="${esc(g.id)}" data-gpz="${esc(g.zh)}">${esc(g.zh)}</button>`).join("")}</div>` : '<p class="fine gpn">打遊戲名稱搜尋，第一次玩的新遊戲也找得到。</p>'; }
  const q = normQ(t), mineHit = all().filter(g => [g.zh, g.en].some(x => normQ(x).includes(q))).slice(0, 5);
  const lib = IDX ? libMatch(t).slice(0, 8) : [];
  const row = (attrs, zh, info) => `<li><button type="button" ${attrs}><b>${esc(zh)}</b>${info ? `<small>${esc(info)}</small>` : ""}</button></li>`;
  return `<ul class="gpr">${mineHit.map(g => row(`data-gpk="${esc(g.id)}" data-gpz="${esc(g.zh)}"`, g.zh, "已在記錄裡")).join("")}`
    + lib.map(it => row(`data-gpk="${esc(it.id)}" data-gpz="${esc(it.zh)}"${it.bggId ? ` data-gpb="${it.bggId}"` : ""}`, it.zh, [it.en && it.en !== it.zh ? it.en : "", it.year || "", it.user ? "大家新增的" : it.rank ? "BGG 第 " + it.rank.toLocaleString("en-US") + " 名" : "BGG"].filter(Boolean).join(" · "))).join("")
    + (IDX ? "" : '<li class="fine gpn">正在載入遊戲庫…</li>')
    + row(`data-gpc="${esc(t.slice(0, 60))}"`, `＋ 自己新增「${t.slice(0, 60)}」`, "BGG 上找不到的遊戲") + "</ul>";
}
const gpHTML = sel => sel ? `<div class="gpk"><b>${esc(sel.zh)}</b><button type="button" class="lnk" data-gpx>換一款</button></div>`
  : `<input class="gpq" placeholder="搜尋遊戲，中文或英文" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="搜尋遊戲"><div class="gpl">${gpSug("")}</div>`;
const gpPaint = q => { const l = q.parentElement.querySelector(".gpl"); if (l) l.innerHTML = gpSug(q.value, PD && q.closest("#ptPk") ? new Set(PD.G.map(g => g.id)) : null); };   // 聚會裡已經加的遊戲不再建議
document.addEventListener("input", e => { const q = e.target; if (!q.classList || !q.classList.contains("gpq")) return; gpPaint(q); if (!IDX && q.value.trim()) { const p = loadIndex(); if (p) p.then(() => { if (q.isConnected) gpPaint(q); }); } });
document.addEventListener("focusin", e => { if (e.target.classList && e.target.classList.contains("gpq")) loadIndex(); });
// 點了搜尋結果：回傳選到的遊戲 {id, zh, bid, cn}
function gpPicked(t){
  const k = t.closest("[data-gpk]"); if (k) return {id:k.dataset.gpk, zh:(mine[k.dataset.gpk] && mine[k.dataset.gpk].zh) || k.dataset.gpz || "", bid:+k.dataset.gpb || 0, cn:false};
  const c = t.closest("[data-gpc]"); if (c && c.dataset.gpc.trim()) return {id:"c-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), zh:c.dataset.gpc.trim(), bid:0, cn:true};
  return null;
}
// 設定裡「這款的計分項目」：選了之前計分過的遊戲，列出上次的項目（開始後直接套用）；沒計分過但朋友寫過就列朋友寫的；都沒有就照原本的方式。
// 也可以先寫好或修改（一次打好幾個用頓號分開）、改名、排順序、刪掉，改了就存
let SCGE = false;   // 正在編輯
const scgOpts = c => [...new Set([...scUsed(), ...IT_COMMON])].filter(x => !c.includes(x)).slice(0, 24);
// 選了有寫好項目的遊戲，計分方式先換成「複雜」（不存成預設：取消選擇或換一款沒寫的就回到原本的）
const scModeSaved = () => { try { return localStorage.getItem("scMode") === "c" ? "c" : "s"; } catch { return "s"; } };
function scAutoMode(){ SCMODE = SCPICK && scCatsFor(SCPICK.id).length ? "c" : scModeSaved(); }
// 還沒選遊戲：列出計分過（或先寫好項目）的遊戲，點一下就選（還沒存進記錄的自己新增遊戲不列，存的時候找不到）
function scgPicks(){
  const L = Object.keys(SCG).filter(id => SCG[id].c.length).reverse().map(id => ({id, zh:(mine[id] && mine[id].zh) || (shared[id] && shared[id].zh) || SCG[id].z, b:/^bgg-\d+$/.test(id) || BGG[id] ? bidOf(id) : 0}))
    .filter(x => x.zh && (mine[x.id] || shared[x.id] || CATI[x.id] || COMM[x.id] || x.b)).slice(0, 12);
  return L.length ? `<p class="pl">計分過的遊戲 <span class="fine">點一下選，直接套用上次的項目</span></p><div class="tp spn">${L.map(x => `<button type="button" data-gpk="${esc(x.id)}" data-gpz="${esc(x.zh)}"${x.b ? ` data-gpb="${x.b}"` : ""}>${esc(x.zh)}</button>`).join("")}</div>` : "";
}
// 清掉自己的（空的那份），改回用朋友寫的
function scLend(){ const g = SCPICK; if (!g || !scFrom(g.id)) return; scKeys(g.id).forEach(k => delete SCG[k]); scgLocal(); scgSave(); scAutoMode(); paintSC(); }
function paintSCGrp(){
  const el = $("#scGrp"); if (!el) return;
  const g = SCPICK; if (!g) { SCGE = false; el.innerHTML = scgPicks(); return; }
  const c = scCatsFor(g.id), fr = scLent(g.id), pub = fr || scFrom(g.id), nm = pub ? esc(nameOf(pub.u)) : "";
  if (!SCGE) {
    el.innerHTML = c.length ? `<div class="scg"><div class="scgh"><b>這款的計分項目</b><button type="button" class="lnk" data-scge>修改</button></div><div class="scgc">${c.map(x => `<span>${esc(x)}</span>`).join("")}</div><p class="fine">${fr ? `${nm}寫的，開始後直接套用。你改的只會存成你自己的，不會動到${nm}的。` : "之前計分過，開始後直接套用。"}</p></div>`
      : pub ? `<p class="fine scgno">已清掉，照原本的方式計分。<button type="button" class="lnk" data-scge>重新寫</button> <button type="button" class="lnk" data-sclend>用${nm}寫的</button></p>`
      : `<p class="fine scgno">這款還沒計分過，照原本的方式計分。<button type="button" class="lnk" data-scge>先寫好計分項目</button></p>`;
    return;
  }
  el.innerHTML = `<div class="scg ed"><div class="scgh"><b>這款的計分項目</b><span class="fine" id="scgN"></span></div>
   <div id="scgL"></div>
   <div class="spin"><input id="scgI" maxlength="120" placeholder="例如：金錢、卡牌" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="新的計分項目"><button type="button" class="btn ghost" id="scgAdd">加入</button></div>
   <div id="scgO"></div>
   <div class="row scgf"><span class="fine">${fr ? `改了會存成你自己的，不會動到${nm}的` : "改了就會存好；還沒寫過這款的朋友也會用到"}</span><button type="button" class="btn sm" data-scgok>寫好了</button></div></div>`;
  scgParts();
}
// 只重畫項目清單和常用項目（打字的框不動，iPhone 的鍵盤才不會收起來）
function scgParts(){
  if (!SCPICK || !$("#scgL")) return; const c = scCatsFor(SCPICK.id), opts = scgOpts(c);
  $("#scgN").textContent = c.length ? c.length + " 項" : "";
  $("#scgL").innerHTML = c.length ? `<ol class="scgl">${c.map((x, r) => `<li><span class="scgi">${r + 1}</span><input value="${esc(x)}" data-scgn="${r}" maxlength="20" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="第 ${r + 1} 項的名稱"><button type="button" data-scgm="${r}" data-d="-1" aria-label="${esc(x)}往上移"${r ? "" : " disabled"}>↑</button><button type="button" data-scgm="${r}" data-d="1" aria-label="${esc(x)}往下移"${r < c.length - 1 ? "" : " disabled"}>↓</button><button type="button" class="scgx" data-scgx="${r}" aria-label="刪掉${esc(x)}">×</button></li>`).join("")}</ol>`
    : '<p class="fine scgm">還沒有項目：在下面打，或點常用的。</p>';
  $("#scgO").innerHTML = opts.length ? `<p class="fine scgm">常用的，點一下加進去</p><div class="itc">${opts.map(x => `<button type="button" data-scgp="${esc(x)}">＋ ${esc(x)}</button>`).join("")}</div>` : "";
}
function scgAdd(raw, quiet){
  const g = SCPICK; if (!g) return false; const c = scCatsFor(g.id);
  const L = [...new Set(String(raw || "").split(/[、,，;；\/／\n]+/).map(x => x.trim().slice(0, 20)).filter(Boolean))].filter(x => !c.includes(x));
  if (!L.length) { if (!quiet) toast(String(raw || "").trim() ? "這些項目已經有了" : "打項目名稱，例如：金錢"); return false; }
  if (c.length + L.length > 30) { toast("最多 30 個項目"); return false; }
  scgSet(g.id, g.zh, [...c, ...L]); addUsed(L); scgParts(); return true;
}
function scgEdit(fn){ const g = SCPICK; if (!g) return; const c = scCatsFor(g.id); fn(c); scgSet(g.id, g.zh, c); scgParts(); }
function scgRename(inp){
  const g = SCPICK, r = +inp.dataset.scgn; if (!g) return; const c = scCatsFor(g.id), v = inp.value.trim().slice(0, 20);
  if (r >= c.length || v === c[r]) return;
  if (!v) { inp.value = c[r]; toast("項目名稱不能空白，要刪掉請按 ×"); return; }
  if (c.includes(v)) { inp.value = c[r]; toast(`已經有「${v}」這一項了`); return; }
  c[r] = v; scgSet(g.id, g.zh, c); addUsed([v]);
  const o = $("#scgO"); if (o) { const opts = scgOpts(c); o.innerHTML = opts.length ? `<p class="fine scgm">常用的，點一下加進去</p><div class="itc">${opts.map(x => `<button type="button" data-scgp="${esc(x)}">＋ ${esc(x)}</button>`).join("")}</div>` : ""; }
}
// 設定頁的點擊（寫計分項目）；有處理就回傳 true
function scgClick(t){
  if (t.closest("[data-scge]")) { SCGE = true; paintSCGrp(); if (SCPICK && !scCatsFor(SCPICK.id).length) $("#scgI").focus(); return true; }
  if (t.closest("[data-sclend]")) { scLend(); return true; }
  if (t.closest("[data-scgok]")) { const i = $("#scgI"); if (i && i.value.trim()) scgAdd(i.value, true); SCGE = false; scAutoMode(); paintSC(); return true; }
  if (t.closest("#scgAdd")) { const i = $("#scgI"); if (scgAdd(i.value)) i.value = ""; i.focus(); return true; }
  const p = t.closest("[data-scgp]"); if (p) { scgAdd(p.dataset.scgp); return true; }
  const m = t.closest("[data-scgm]"); if (m) { const r = +m.dataset.scgm, d = +m.dataset.d; scgEdit(c => { if (c[r + d] != null) [c[r], c[r + d]] = [c[r + d], c[r]]; }); return true; }
  const x = t.closest("[data-scgx]"); if (x) { const r = +x.dataset.scgx; scgEdit(c => c.splice(r, 1)); return true; }
  return false;
}
$("#view").addEventListener("change", e => { if (e.target.dataset && e.target.dataset.scgn != null) scgRename(e.target); });
$("#view").addEventListener("keydown", e => {
  if (e.key !== "Enter" || e.isComposing) return;
  if (e.target.id === "scgI") { e.preventDefault(); if (scgAdd(e.target.value)) e.target.value = ""; }
  else if (e.target.dataset && e.target.dataset.scgn != null) { e.preventDefault(); e.target.blur(); }
});
// 幫手分頁裡的計分板設定
function paintSC(){
  if (!$("#tSC")) return;
  paintSCNow(); $("#scPick").innerHTML = gpHTML(SCPICK);
  document.querySelectorAll("[data-sclow]").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.sclow === "1") === SCLOW)));
  document.querySelectorAll("[data-scmode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.scmode === SCMODE)));
  const has = SCPICK && scCatsFor(SCPICK.id).length, fr = has && scLent(SCPICK.id);
  $("#scMH").textContent = SCMODE === "c" ? (has ? `${fr ? `這款${nameOf(fr.u)}寫過計分項目，用「複雜」的人開始就直接套用` : "這款之前計分過，用「複雜」的人開始就套用上次的項目"}，各自填分數、自動加總。` : "每個人輸入各個項目（例如金錢、建築）的分數，最後自動加總。") : "點分數打開計算機，直接打總分或加減乘除。";
  paintSCGrp(); paintSCNames();
}
function paintSCNames(){
  if (!$("#tSC")) return;
  const sug = sugHTML(); $("#scNames").innerHTML = namesHTML(); $("#scSug").innerHTML = sug; $("#scSugT").hidden = !sug; $("#scCntL").textContent = cntTxt();
  const b = $("#scGo"); b.disabled = !SPN.length; b.textContent = SCS.length ? "開始新的一場" : "開始計分";
}
// 還沒存成紀錄的每一場：新開始的在上面，按「繼續」接著記
function paintSCNow(){
  const el = $("#scNow"); if (!el) return; const L = [...SCS].sort((a, b) => b.t - a.t);
  el.innerHTML = !L.length ? "" : `<p class="pl">還沒記完的計分 <span class="fine">${L.length} 場，會一直留著</span></p><ul class="scns">${L.map(S => {
    const top = scWith(S, () => [...scLeaders()].map(i => `${S.n[i]} ${fmtN(scTot(i))}`).join("、"));
    const sub = S.end ? "還沒存成紀錄" : S.n.length < 2 ? `目前 ${fmtN(scWith(S, () => scTot(0)))} 分` : top ? `領先：${top}` : "目前同分";
    return `<li class="scnow"><div><b>${esc(S.zh || "計分")}・${S.end ? "已結束" : "計分中"}</b><span>${S.n.length} 人：${esc(S.n.join("、"))}</span><small>${esc(sub)}・<i>${esc(scWhen(S))}</i></small></div><div class="scnb"><button type="button" class="btn sm" data-scopen="${S.id}">${S.end ? "看結果" : "繼續"}</button><button type="button" class="lnk" data-scndel="${S.id}">${scDelArm === S.id ? "確定刪掉？" : "刪掉"}</button></div></li>`; }).join("")}</ul>`;
}
const scNew = (g, n, mode, low) => { const cats = g ? scCatsFor(g.id) : [];
  return {id:scSid(), o:me ? me.uid : "", v:0, y:0, gid:g ? g.id : "", zh:g ? g.zh : "", bid:g ? g.bid : 0, cn:!!(g && g.cn), n:[...n], s:n.map(() => 0), h:n.map(() => []),
    m:n.map(() => mode), k:colorsFor(n), c:cats, g:cats.map(() => n.map(() => null)), x:n.map(() => false), rk:n.map(() => 0), iv:[], u:[], low, t:Date.now(), end:false}; };
function scStart(){
  if (!SPN.length || !scRoom()) return;
  scAdd(scNew(SCPICK, SPN, SCMODE, SCLOW)); SCPICK = null; SCGE = false; scDelArm = ""; scAutoMode();   // 選好的遊戲用掉了，下一場再選
  paintSC(); openSC();
}
// 幫手分頁的點擊（設定、選遊戲）；有處理就回傳 true
function scClick(t){
  const lw = t.closest("[data-sclow]"); if (lw) { SCLOW = lw.dataset.sclow === "1"; try { localStorage.setItem("scLow", SCLOW ? "1" : "0"); } catch {} paintSC(); return true; }
  const md = t.closest("[data-scmode]"); if (md) { SCMODE = md.dataset.scmode; try { localStorage.setItem("scMode", SCMODE); } catch {} paintSC(); return true; }
  if (t.closest("#scAdd")) { spAdd($("#scI").value); $("#scI").value = ""; $("#scI").focus(); return true; }
  if (t.closest("#scGo")) { scStart(); return true; }
  const op = t.closest("[data-scopen]"); if (op) { const S = scGet(op.dataset.scopen); scDelArm = ""; if (S) { SC = S; openSC(); } else paintSC(); return true; }
  const dl = t.closest("[data-scndel]"); if (dl) { const k = dl.dataset.scndel; if (scDelArm !== k) { scDelArm = k; paintSCNow(); return true; } scDelArm = ""; scDrop(scGet(k)); paintSC(); toast("已刪掉這場計分"); return true; }
  if (scgClick(t)) return true;
  const pk = gpPicked(t); if (pk) { SCPICK = pk; SCGE = false; scAutoMode(); paintSC(); return true; }
  if (t.closest("[data-gpx]")) { SCPICK = null; SCGE = false; scAutoMode(); paintSC(); const q = $("#scPick .gpq"); if (q) q.focus(); return true; }
  return false;
}
// 計分畫面（全螢幕）
async function wlOn(){ try { if ("wakeLock" in navigator && !WL && document.visibilityState === "visible") { WL = await navigator.wakeLock.request("screen"); WL.addEventListener("release", () => { WL = null; }); } } catch {} }
function wlOff(){ if (WL) { WL.release().catch(() => {}); WL = null; } }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && scD.open && SC && !SC.end) wlOn(); });
function openSC(){ if (!SC) return; kpClose(); scDoneArm = false; renderSCB(); if (!scD.open) scD.showModal(); scD.scrollTop = 0; if (!SC.end) wlOn(); }
// 同時在記的別場：排在最上面，點一下就換過去（照開始的順序，位置不會跳來跳去）。最多列 4 場，其他的到幫手的計分板看
function scTabs(){
  const A = SCS.filter(S => !S.end || S === SC); if (A.length < 2) return "";
  const L = [...A].sort((a, b) => (b === SC) - (a === SC) || b.v - a.v).slice(0, 4).sort((a, b) => a.t - b.t), sig = S => S.zh + "|" + S.n.join("|");
  return `<div class="sctb" role="group" aria-label="換一場計分">${L.map(S => `<button type="button" data-scto="${S.id}" aria-pressed="${S === SC}"><b>${esc(S.zh || "計分")}</b><small>${esc((L.some(x => x !== S && sig(x) === sig(S)) ? scWhen(S) + "・" : "") + S.n.join("、"))}</small></button>`).join("")}${A.length > L.length ? `<button type="button" class="scta" data-scall>看全部 ${A.length} 場</button>` : ""}</div>`;
}
function scTo(S){ if (!S || S === SC) return; kpClose(); SC = S; scDoneArm = false; renderSCB(); scD.scrollTop = 0; if (S.end) wlOff(); else wlOn(); }
function renderSCB(){
  $("#scT").innerHTML = esc(SC.zh || "計分") + (SC.zh ? "<small>計分</small>" : "");
  $("#scUndo").hidden = SC.end;
  if (SC.end) { renderSCEnd(); return; }
  $("#scB").innerHTML = `${scTabs()}<ul class="scl">${SC.n.map(scCard).join("")}</ul><button type="button" class="scpl" id="scPl">＋ 加人・拿掉人</button>`;
  $("#scF").innerHTML = '<span class="fine" id="scInfo"></span><span class="gap"></span><button type="button" class="btn ghost" id="scHold">先保存</button><button type="button" class="btn" id="scEnd">結束計分</button>';
  updSC();
}
// 每個人一張卡片，自己選怎麼計分：簡易＝點分數用計算機打總分或加減；複雜＝一項一項填，自動加總（例如幫對手只打總分，自己分項目算）
const scCard = (n, i) => { const cx = SC.m[i] === "c"; return `<li class="scp${cx ? " cx" : ""}" style="--c:${scCol(i)}" data-i="${i}">
   <div class="sch"><button type="button" class="scdot" data-sccol="${i}" aria-label="換${esc(n)}的顏色"></button><button type="button" class="scn" data-sck="${i}"><b><span class="nm">${esc(n)}</span><span class="lead" hidden>領先</span></b><small></small></button></div>
   <button type="button" class="scv" data-sck="${i}"></button>
   <div class="scx2"><button type="button" class="scnr" data-scx="${i}" aria-pressed="false">沒記到</button><select class="scrk" data-scrk="${i}" aria-label="${esc(n)}的排名"><option value="0">排名</option>${SC.n.map((_, k) => `<option value="${k + 1}">第${k + 1}名</option>`).join("")}</select></div>
   <div class="scmd" role="group" aria-label="${esc(n)}怎麼計分"><button type="button" data-scm="s">簡易</button><button type="button" data-scm="c">複雜</button></div>
   ${cx ? `<ul class="sci">${SC.c.map((t, r) => `<li><button type="button" class="scit" data-scr="${r}">${esc(t)}</button><button type="button" class="sciv" data-scc="${r}"></button></li>`).join("")}<li class="sciadd"><button type="button" data-scadd>＋ 加項目</button></li></ul>` : ""}</li>`; };
function updSC(){
  const L = scLeaders();
  document.querySelectorAll("#scB .scp").forEach(li => {
    const i = +li.dataset.i, h = SC.h[i], cx = SC.m[i] === "c", t = scTot(i), v = li.querySelector(".scv"), done = SC.g.filter(row => row[i] != null).length;
    const unk = !!SC.x[i]; v.textContent = unk ? "?" : fmtN(t); v.classList.toggle("unk", unk); v.setAttribute("aria-label", `${SC.n[i]} ${unk ? "沒記到分數" : t + " 分"}，${cx ? "點一下輸入項目分數" : "點一下用計算機輸入"}`);
    li.querySelector("[data-scx]").setAttribute("aria-pressed", String(unk)); li.querySelector("[data-scrk]").value = String(SC.rk[i] || 0);
    li.querySelector(".scn small").textContent = unk ? "沒記到分數" : cx ? (SC.c.length ? `${done}／${SC.c.length} 項・自動加總` : "先按下面的「＋ 加項目」") : h.length ? (h.length > 8 ? "… " : "") + h.slice(-8).join(" ") : "點分數用計算機輸入";
    li.querySelector(".lead").hidden = !L.has(i);
    li.querySelectorAll("[data-scm]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.scm === SC.m[i])));
    li.querySelectorAll("[data-scc]").forEach(b => { const r = +b.dataset.scc, x = SC.g[r][i]; b.textContent = x == null ? "—" : fmtN(x); b.classList.toggle("nil", x == null); b.setAttribute("aria-label", `${SC.c[r]}：${x == null ? "還沒填" : x + " 分"}`); });
  });
  $("#scUndo").disabled = !SC.u.length;
  const m = Math.floor((Date.now() - SC.t) / 60000), info = $("#scInfo");
  if (info) info.textContent = (SC.low ? "分數低的贏" : "分數高的贏") + (m >= 720 ? "・" + scWhen(SC) : m >= 1 ? "・" + fmtMin(m) : "");
}
function scSet(i, v, label){
  if (!SC || SC.end || !Number.isFinite(v)) return;
  v = Math.max(-999999, Math.min(999999, Math.round(v)));
  SC.u.push({i, b:SC.s[i], hl:SC.h[i].length}); if (SC.u.length > 100) SC.u.shift();
  SC.s[i] = v; SC.h[i].push(label); saveSC(); updSC();
}
function scCell(r, i, v){
  if (!SC || SC.end || !SC.g[r]) return; const b = SC.g[r][i];
  v = v == null ? null : Math.max(-999999, Math.min(999999, Math.round(v))); if (b === v) return;
  SC.u.push({i, r, b}); if (SC.u.length > 100) SC.u.shift();
  SC.g[r][i] = v; saveSC(); updSC();
}
function scUndo(){
  const u = SC && SC.u.pop(); if (!u) return;
  if (u.r != null) { if (SC.g[u.r]) SC.g[u.r][u.i] = u.b; saveSC(); updSC(); toast(`已復原：${SC.n[u.i]}的「${SC.c[u.r] || "項目"}」回到 ${u.b == null ? "空白" : fmtN(u.b)}`); return; }
  SC.s[u.i] = u.b; SC.h[u.i].length = Math.min(SC.h[u.i].length, u.hl); saveSC(); updSC();
  toast(`已復原：${SC.n[u.i]} 回到 ${fmtN(u.b)} 分`);
}
// 計算機：直接打數字＝新的分數；先按 ＋ − × ÷ 就從目前的分數接著算（例如 ＋12）。也可以打 3×5＋2 這種算式（先乘除後加減，÷ 無條件捨去）
// KP = {i 玩家, r 項目（−1＝總分）, t 算式（數字和運算符號，"-5" 是負數）, cont 從目前的分數接著算}；KP.it＝在加或改項目名稱
const OPS = ["+", "−", "×", "÷"], isOp = x => OPS.includes(x), okV = v => Number.isFinite(v) && Math.abs(v) <= 999999;
const KEYS = [["c", "C", "fn"], ["bs", "⌫", "fn"], ["÷", "÷", "op"], ["×", "×", "op"], ["7"], ["8"], ["9"], ["−", "−", "op"], ["4"], ["5"], ["6"], ["+", "＋", "op"], ["1"], ["2"], ["3"], ["=", "=", "eq"], ["neg", "±", "fn"], ["0", "0", "z"]];
const KLAB = {c:"全部清掉", bs:"刪掉一個字", neg:"正負", "÷":"除", "×":"乘", "−":"減", "+":"加", "=":"算出來"};
const KMAP = {"+":"+", "-":"−", "*":"×", x:"×", X:"×", "/":"÷", "=":"=", Backspace:"bs", Delete:"c", Escape:"", c:"c", C:"c"};
function calcEval(t){
  const L = [...t]; while (L.length && (isOp(L[L.length - 1]) || L[L.length - 1] === "-")) L.pop();
  if (!L.length) return null;
  const nums = [], ops = []; let acc = +L[0];
  for (let k = 1; k < L.length; k += 2) {
    const o = L[k], v = +L[k + 1];
    if (o === "×") acc *= v; else if (o === "÷") { if (!v) return NaN; acc = Math.trunc(acc / v); } else { nums.push(acc); ops.push(o); acc = v; }
  }
  nums.push(acc);
  return ops.reduce((a, o, k) => o === "+" ? a + nums[k + 1] : a - nums[k + 1], nums[0]) || 0;
}
const fmtTok = (x, k) => isOp(x) ? ` ${x === "+" ? "＋" : x} ` : x[0] === "-" ? (k ? `(−${x.slice(1)})` : "−" + x.slice(1)) : x;
const kpBase = () => KP.r < 0 ? SC.s[KP.i] : SC.g[KP.r][KP.i];
// 「下一個」：簡易＝下一個用簡易的人（一路打完每個人的總分）；複雜＝同一個人的下一項
const kpNext = (i, r) => { if (r >= 0) return r + 1 < SC.c.length ? {i, r:r + 1} : null; for (let j = i + 1; j < SC.n.length; j++) if (SC.m[j] !== "c") return {i:j, r:-1}; return null; };
// 點卡片：簡易打開計算機；複雜打開第一個還沒填的項目（沒有項目就先加項目）
function scTap(i){ if (SC.m[i] !== "c") { kpOpen(i); return; } if (!SC.c.length) { itOpen(-1, i); return; } const r = SC.g.findIndex(row => row[i] == null); kpOpen(i, r < 0 ? 0 : r); }
function kpOpen(i, r = -1){
  if (!SC || SC.end || (r >= 0 && !SC.g[r])) return;
  KP = {i, r, t:[], cont:false}; const k = $("#kp"), w = $("#kpW"), nx = kpNext(i, r);
  k.style.setProperty("--c", scCol(i)); k.setAttribute("aria-label", r < 0 ? "輸入分數" : "輸入項目分數");
  k.innerHTML = `<div class="kph"><i></i><b>${esc(SC.n[i])}${r < 0 ? "" : `<em>${esc(SC.c[r])}</em>`}</b>${nx ? `<button type="button" class="kpnx" id="kpNx">${r < 0 ? "下一個人" : "下一項"} ›</button>` : ""}<span id="kpNow"></span></div>
  <div class="kpd"><small id="kpE"></small><output id="kpD"></output></div>
  <div class="kpg">${KEYS.map(([v, l = v, c = ""]) => `<button type="button"${c ? ` class="${c}"` : ""} data-kpn="${v}"${KLAB[v] ? ` aria-label="${KLAB[v]}"` : ""}>${l}</button>`).join("")}</div>
  <div class="kpf${r >= 0 ? " kpf3" : ""}"><button type="button" class="btn ghost" data-kpx>取消</button>${r >= 0 ? '<button type="button" class="btn ghost" id="kpAdd">＋ 加一項</button>' : ""}<button type="button" class="btn" id="kpOk">完成</button></div>`;
  w.classList.remove("mid"); w.hidden = false; scD.classList.add("kpon"); kpFit(); paintKP(); kpReveal();
}
function kpClose(){
  KP = null; const w = $("#kpW"); w.hidden = true; w.classList.remove("mid"); scD.classList.remove("kpon"); kpFit();
  document.querySelectorAll("#scB .on").forEach(x => x.classList.remove("on"));
}
// 正在輸入的那個人（或那一項）標出來，捲到計算機上面看得到的地方
function kpReveal(){
  document.querySelectorAll("#scB .on").forEach(x => x.classList.remove("on"));
  const li = KP && scD.querySelector(`#scB .scp[data-i="${KP.i}"]`); if (!li) return;
  const cell = KP.r >= 0 && li.querySelector(`[data-scc="${KP.r}"]`), el = cell ? cell.parentElement : li; el.classList.add("on");
  if (KP.it) return;
  requestAnimationFrame(() => {
    if (!KP) return;
    const top = scD.querySelector(".dh").getBoundingClientRect().bottom + 8, bot = $("#kp").offsetTop - 8, r = el.getBoundingClientRect();
    if (r.bottom > bot) scD.scrollTop += Math.min(r.bottom - bot, r.top - top); else if (r.top < top) scD.scrollTop -= top - r.top;
  });
}
function paintKP(){
  if (!KP || KP.it) return;
  const b = kpBase(), t = KP.t, has = t.length > 0, v = calcEval(t), bs = b == null ? "—" : fmtN(b);
  $("#kpNow").textContent = has && okV(v) && v !== b ? `${bs} → ${fmtN(v)}` : `目前 ${bs}`;
  const e = $("#kpE"); e.classList.toggle("hint", !has);
  e.textContent = has ? (t.length > 1 || KP.cont ? t.map(fmtTok).join("") : "") : b == null ? "打這一項的分數，也可以打 3×5 這樣算" : `直接打新的分數，或先按 ＋ − 從 ${bs} 接著算`;
  const d = $("#kpD"); d.classList.toggle("dim", !has); d.classList.toggle("err", has && v != null && !okV(v));
  d.textContent = !has ? bs : v == null ? "—" : Number.isNaN(v) ? "不能除以 0" : !okV(v) ? "太大了" : fmtN(v);
}
function kpKey(k){
  if (!KP || KP.it) return; const t = KP.t, last = t[t.length - 1], b = kpBase();
  if (/^\d$/.test(k)) {
    if (!t.length || isOp(last)) t.push(k);
    else if (last.replace("-", "").length < 6) t[t.length - 1] = /^-?0$/.test(last) ? last.replace("0", "") + k : last + k;
  } else if (isOp(k)) {
    if (!t.length) { if (b != null) { t.push(String(b), k); KP.cont = true; } else if (k === "−") t.push("-"); }
    else if (last === "-") {}
    else if (isOp(last)) t[t.length - 1] = k;
    else t.push(k);
  } else if (k === "neg") {
    if (!t.length || isOp(last)) t.push("-"); else if (last === "-") t.pop(); else t[t.length - 1] = last[0] === "-" ? last.slice(1) : "-" + last;
  } else if (k === "bs") { if (isOp(last) || (last && last.length <= 1)) t.pop(); else if (last) t[t.length - 1] = last.slice(0, -1); }
  else if (k === "c") t.length = 0;
  else if (k === "=") { const v = calcEval(t); if (okV(v)) t.splice(0, t.length, String(v)); }
  if (!t.length) KP.cont = false;
  paintKP();
}
// 把算出來的分數寫進去；算不出來（除以 0、太大）就不關
function kpApply(){
  if (!KP || KP.it || !KP.t.length) return true;
  const v = calcEval(KP.t), b = kpBase(); if (v == null) return true;
  if (!okV(v)) { toast(Number.isNaN(v) ? "不能除以 0" : "分數太大了"); return false; }
  if (SC.x[KP.i]) { SC.x[KP.i] = false; saveSC(); updSC(); }   // 打了分數就不是「沒記到」了
  if (KP.r >= 0) scCell(KP.r, KP.i, v);
  else if (v !== b) scSet(KP.i, v, KP.cont ? fmtPM(v - b) : "=" + fmtN(v));
  return true;
}
function kpOk(){ if (kpApply()) kpClose(); }
function kpGo(){ if (!KP || !kpApply()) return; const nx = kpNext(KP.i, KP.r); if (nx) kpOpen(nx.i, nx.r); else kpClose(); }
// 項目名稱：大家共用（用「複雜」的人都有這些項目，各填各的分數）；同一款遊戲下次會自動帶出來
// 加項目時列出常用的（自己打過的放前面，記在 localStorage scUsed），點一下勾選、可以一次加好幾個
const IT_COMMON = ["金錢", "卡牌", "建築", "任務", "目標", "獎勵", "資源", "區域", "軍事", "科技", "回合分", "終局分"];
const scUsed = () => { try { const a = JSON.parse(localStorage.getItem("scUsed") || "[]"); return Array.isArray(a) ? a.filter(x => typeof x === "string" && x.trim()).map(x => x.trim().slice(0, 20)) : []; } catch { return []; } };
const addUsed = L => { try { localStorage.setItem("scUsed", JSON.stringify([...new Set([...L, ...scUsed()])].slice(0, 24))); } catch {} };
// iPhone 的鍵盤是蓋在畫面上面（視窗大小不變），程式自己把游標放進輸入框時又不會往上捲，畫面下半部的輸入框會整個被擋住。
// 所以會自動跳鍵盤的按鈕都用 kbFocus：先把輸入框捲到標題列下面再放游標（from＝要一起露出來的東西，例如它上面的按鈕）。
// 下面內容不夠長、捲不上去就先墊高（--kb），離開輸入框再拿掉
const TOUCH = matchMedia("(pointer:coarse)").matches, KBF = "textarea,input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=range])";
function kbUp(el, from, top0){
  const d = el.closest("dialog:not(.sm)"), h = d && d.querySelector(".dh"), b = d && d.querySelector(".db"); if (!h || !b) return;
  const t = x => x.getBoundingClientRect().top; if (!from || el.getBoundingClientRect().bottom - t(from) > innerHeight * .3) from = el;
  const dy = t(from) - Math.max(h.getBoundingClientRect().bottom, top0 || 0) - 12; if (dy <= 0) return;
  const lack = Math.ceil(d.scrollTop + dy - (d.scrollHeight - d.clientHeight)); if (lack > 0) b.style.setProperty("--kb", (parseFloat(b.style.getPropertyValue("--kb")) || 0) + lack + "px");
  d.scrollTop += dy;
}
function kbFocus(el, from){ if (TOUCH && el.getBoundingClientRect().bottom > innerHeight * .4) kbUp(el, from); el.focus(); }
document.addEventListener("focusout", e => {
  const d = e.target.closest && e.target.closest("dialog"), b = d && d.querySelector(".db"); if (!b || !b.style.getPropertyValue("--kb")) return;
  setTimeout(() => { const a = document.activeElement; if (!(d.open && d.contains(a) && a.matches(KBF))) b.style.removeProperty("--kb"); }, 300);
});
// 自己點輸入框時 iPhone 通常會捲好；鍵盤出來後還是被擋住的話補捲一次。鍵盤上面還有一條浮著的列，多留 60
if (window.visualViewport) visualViewport.addEventListener("resize", () => {
  const v = visualViewport, a = document.activeElement;
  if (!TOUCH || !a || !a.matches(KBF) || a.closest(".kpw") || v.scale > 1.01 || innerHeight - v.height < 120) return;
  if (a.getBoundingClientRect().bottom > v.offsetTop + v.height - 60) kbUp(a, a, v.offsetTop);
});
// 視窗放在看得到的範圍正中間；iPhone 打字時鍵盤會擋住下面，所以照 visualViewport 的大小放
function kpFit(){
  const w = $("#kpW"), v = window.visualViewport; if (!w) return; const on = !!v && !w.hidden && w.classList.contains("mid");
  w.style.top = on ? v.offsetTop + "px" : ""; w.style.height = on ? v.height + "px" : ""; w.style.bottom = on ? "auto" : "";
}
if (window.visualViewport) { visualViewport.addEventListener("resize", kpFit); visualViewport.addEventListener("scroll", kpFit); }
function itOpen(r, i){
  if (!SC || SC.end) return;
  const opts = r < 0 ? [...new Set([...scUsed(), ...IT_COMMON])].filter(x => !SC.c.includes(x)).slice(0, 24) : [];
  KP = {it:true, r, i, del:false, opts, pick:new Set()}; const k = $("#kp"), w = $("#kpW");
  k.style.setProperty("--c", scCol(i)); k.setAttribute("aria-label", r < 0 ? "加項目" : "改項目");
  k.innerHTML = `<div class="kph"><b>${r < 0 ? "加項目" : "改項目名稱"}</b></div>
  ${opts.length ? `<p class="fine itm">常用的點一下就勾選，可以一次選好幾個</p><div class="itc">${opts.map(x => `<button type="button" data-itp="${esc(x)}" aria-pressed="false">${esc(x)}</button>`).join("")}</div>` : ""}
  <input class="itn" id="itN" maxlength="20" placeholder="${r < 0 ? "沒有的自己打，例如：奇蹟" : "項目名稱"}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="項目名稱" value="${r < 0 ? "" : esc(SC.c[r])}">
  <p class="fine itm">項目大家共用：用「複雜」計分的人都會有這一項，各填各的分數。${SC.gid ? "下次計同一款遊戲會自動帶出來。" : ""}</p>
  ${r < 0 ? "" : '<button type="button" class="lnk itdel" id="itDel">刪掉這一項</button>'}
  <div class="kpf"><button type="button" class="btn ghost" data-kpx>取消</button><button type="button" class="btn" id="itOk">${r < 0 ? "加進去" : "改好了"}</button></div>`;
  w.classList.add("mid"); w.hidden = false; scD.classList.add("kpon"); kpFit(); kpReveal();
  if (r >= 0 || !opts.length) $("#itN").focus();
}
// 勾了幾個（加上自己打的）就顯示「加進去（3 項）」
const itNew = () => { const t = ($("#itN").value || "").trim().slice(0, 20); return [...new Set([...KP.opts.filter(x => KP.pick.has(x)), t].filter(Boolean))].filter(x => !SC.c.includes(x)); };
function itPaint(){ if (!KP || !KP.it || KP.r >= 0 || KP.col) return; const n = itNew().length; $("#itOk").textContent = n > 1 ? `加進去（${n} 項）` : "加進去"; }
function itOk(){
  if (!KP || !KP.it || KP.col) return;
  const {r, i} = KP;
  if (r < 0) {
    const L = itNew(), t = ($("#itN").value || "").trim();
    if (!L.length) { toast(t ? `已經有「${t}」這一項了` : "勾選常用的項目，或自己打一個"); return; }
    if (SC.c.length + L.length > 30) { toast("最多 30 個項目"); return; }
    const first = SC.c.length; L.forEach(x => { SC.c.push(x); SC.g.push(SC.n.map(() => null)); }); addUsed(L);
    saveSC(); scRemember(); kpClose(); renderSCB(); kpOpen(i, first);   // 加好項目，直接輸入這個人第一項的分數
    return;
  }
  const v = ($("#itN").value || "").trim().slice(0, 20);
  if (!v) { toast("打項目名稱，例如：金錢"); $("#itN").focus(); return; }
  if (SC.c.some((x, k) => x === v && k !== r)) { toast(`已經有「${v}」這一項了`); return; }
  SC.c[r] = v; addUsed([v]); saveSC(); scRemember(); kpClose(); renderSCB();
}
// 計分中改玩家：加人、拿掉人，其他人的分數都留著；名單也跟著改（下次開始計分是同一份）
function plOpen(){ if (!SC || SC.end) return; KP = {it:true, pl:true, i:0, r:-1, del:-1}; const w = $("#kpW"); $("#kp").style.setProperty("--c", "var(--red)"); $("#kp").setAttribute("aria-label", "改玩家"); plPaint(); w.classList.add("mid"); w.hidden = false; scD.classList.add("kpon"); kpFit(); }
function plPaint(){
  if (!KP || !KP.pl) return; const k = $("#kp"), ex = SC.n, sug = [...new Set([...SPN.filter(n => !ex.includes(n)), ...scFriends(ex)])].slice(0, 16), keep = $("#plI") ? $("#plI").value : "";
  k.innerHTML = `<div class="kph"><b>加人・拿掉人</b></div>
  <p class="fine itm">其他人的分數都會留著。拿掉的人，他的分數也會一起拿掉。</p>
  <ul class="pll">${SC.n.map((n, i) => `<li style="--c:${scCol(i)}"><i></i><span>${esc(n)}</span><small>${SC.x[i] ? "沒記到" : fmtN(scTot(i)) + " 分"}</small>${SC.n.length > 1 ? `<button type="button" class="lnk" data-plx="${i}">${KP.del === i ? "確定拿掉？" : "拿掉"}</button>` : ""}</li>`).join("")}</ul>
  <div class="spin"><input id="plI" maxlength="12" placeholder="輸入名字加入" autocomplete="off" enterkeyhint="done" aria-label="新玩家的名字"><button type="button" class="btn ghost" id="plAdd">加入</button></div>
  ${sug.length ? `<div class="itc">${sug.map(n => `<button type="button" data-pla="${esc(n)}"${spuAttr(n)}>＋ ${esc(n)}</button>`).join("")}</div>` : ""}
  <div class="kpf kpf1"><button type="button" class="btn" data-kpx>完成</button></div>`;
  $("#plI").value = keep;
}
// 抽名單那份跟著這場改；從聚會開始的、或開始後名單已經換成別場的人，就不動
const scIsN = () => !SC.pt && SPN.length === SC.n.length && SPN.every(n => SC.n.includes(n)), scSyncN = on => { if (!on) return; SPN = [...SC.n]; saveSPN(); };
function scAddP(n){
  n = (n || "").trim().slice(0, 12); if (!n) return false;
  if (SC.n.includes(n)) { toast(`已經有「${n}」了`); return false; } if (SC.n.length >= 20) { toast("最多 20 人"); return false; }
  const used = new Set(SC.k), c = okHex(SPCOL[n]) ? SPCOL[n] : PCOL.find(x => !used.has(x)) || PCOL[SC.n.length % PCOL.length];
  const nc = SC.m.filter(x => x === "c").length, sy = scIsN();   // 新的人跟大部分人用一樣的計分方式
  SC.n.push(n); SC.s.push(0); SC.h.push([]); SC.m.push(nc * 2 > SC.m.length ? "c" : "s"); SC.k.push(c); SC.x.push(false); SC.rk.push(0); SC.g.forEach(row => row.push(null));
  scSyncN(sy); saveSC(); renderSCB(); KP.del = -1; plPaint(); return true;
}
function scDelP(i){
  const used = SC.s[i] || SC.x[i] || SC.rk[i] || SC.g.some(row => row[i] != null) || SC.h[i].length;
  if (used && KP.del !== i) { KP.del = i; plPaint(); return; }
  const sy = scIsN(); ["n", "s", "h", "m", "k", "x", "rk"].forEach(f => SC[f].splice(i, 1)); SC.g.forEach(row => row.splice(i, 1));
  SC.u = SC.u.filter(u => u.i !== i).map(u => u.i > i ? {...u, i:u.i - 1} : u);
  SC.rk = SC.rk.map(v => v > SC.n.length ? 0 : v);
  KP.del = -1; scSyncN(sy); saveSC(); renderSCB(); plPaint();
}
// 計分卡片上的圓點：換這個人的顏色（也記到名單上，下次一樣）
function colOpen(i){
  if (!SC || SC.end) return;
  KP = {it:true, col:true, i, r:-1}; const k = $("#kp"), w = $("#kpW"), cur = scCol(i);
  k.style.setProperty("--c", cur); k.setAttribute("aria-label", "選顏色");
  k.innerHTML = `<div class="kph"><i></i><b>${esc(SC.n[i])} 的顏色</b></div>
  <div class="cswg">${swHTML(cur, "data-scpick", SC.n.map((_, j) => scCol(j)).filter((_, j) => j !== i))}</div>
  <p class="fine itm">會記住，下次 ${esc(SC.n[i])} 還是這個顏色。顏色比較淡的是別人在用的。</p>
  <div class="kpf kpf1"><button type="button" class="btn ghost" data-kpx>取消</button></div>`;
  w.classList.remove("mid"); w.hidden = false; scD.classList.add("kpon"); kpFit(); kpReveal();
}
function itDel(){
  if (!KP || !KP.it || KP.r < 0) return; const r = KP.r;
  if (SC.g[r].some(x => x != null) && !KP.del) { KP.del = true; $("#itDel").textContent = "確定刪掉？大家這一項的分數都會不見"; return; }
  SC.c.splice(r, 1); SC.g.splice(r, 1);
  SC.u = SC.u.filter(u => u.r !== r).map(u => u.r != null && u.r > r ? {...u, r:u.r - 1} : u);
  saveSC(); scRemember(true); kpClose(); renderSCB();
}
// 結束：看排名、存成一場紀錄、分享
function renderSCEnd(){
  const r = scRank(), solo = SC.n.length < 2, e = scPt(), dd = scDay(), td = dd === today();
  $("#scB").innerHTML = `${scTabs()}<ol class="spo scr">${r.map(x => `<li${x.r === 1 && !solo ? ' class="win"' : ""}><b>${x.r || "–"}</b><span class="scrn"><span>${esc(x.n)}${x.r === 1 && !solo ? "<small>贏</small>" : ""}</span>${scBD(x.i) && !x.x ? `<em>${esc(scBD(x.i, "・"))}</em>` : ""}</span><span class="sv${x.x ? " unk" : ""}">${x.x ? "沒記到" : fmtN(x.s)}</span></li>`).join("")}</ol>
  ${SC.pt && !solo ? `<div class="sclw"><span class="seg3" role="group" aria-label="怎麼算贏">${[["", "分數高的贏"], ["1", "分數低的贏"]].map(([v, l]) => `<button type="button" data-sclw="${v}" aria-pressed="${SC.low === !!v}">${l}</button>`).join("")}</span></div>` : ""}
  <div class="scgp"><p class="pl">玩什麼</p>${gpHTML(scGame())}</div>
  ${scInvBox()}
  ${e ? `<p class="fine scm">按「存進聚會」會存回${esc(ptDate(e.d) + placeText(e))}那場，${e.rows.some(x => SC.gid && canon(x.id) === canon(SC.gid)) ? "分數寫進這款原本的紀錄，不會多一筆" : "這款會加進那場"}。</p>
  <div class="row scx"><button type="button" class="lnk" id="scShare">分享結果</button><button type="button" class="lnk" id="scDone">不存了</button></div>` : `<p class="fine scm">「存進聚會」會帶入${td ? "今天的日期" : `開始計分那天的日期（${esc(ptDate(dd))}）`}、玩家、這款遊戲和分數，選好地點就能存；${td ? "今天" : "那天"}已經有聚會的話直接加進去。只想記在這款遊戲，按「只存這款遊戲」。</p>
  <div class="row scx"><button type="button" class="lnk" id="scSave">只存這款遊戲</button><button type="button" class="lnk" id="scShare">分享結果</button><button type="button" class="lnk" id="scDone">不存了</button></div>`}`;
  $("#scF").innerHTML = '<button type="button" class="btn ghost" id="scBack">改分數</button><span class="gap"></span><button type="button" class="btn" id="scMeet">存進聚會</button>';
}
// 送給一起玩的朋友（有在用桌遊吧的）：每人一份邀請（invites），他按「加入我的紀錄」才會存進他自己的記錄
const scU = i => uidOf(SC.n[i]);
const scOthers = () => SC.n.map((_, i) => i).filter(i => !isMeName(SC.n[i]));
function scInvBox(){
  if (!me || !scOthers().length) return "";
  const T = [...new Set(scOthers().map(scU).filter(Boolean))], sent = T.filter(u => SC.iv.includes(u)), rest = T.filter(u => !SC.iv.includes(u)), nm = L => L.map(nameOf).join("、");
  return `<div class="scinv"><button type="button" class="btn ghost" id="scInv">${sent.length ? "送給其他朋友" : "送給一起玩的朋友"}</button><p class="fine">${sent.length ? `已送給 ${esc(nm(sent))}，他按接受就會存進自己的紀錄。` : rest.length ? `${esc(nm(rest))} 有在用桌遊吧，可以把這場送給他存。` : "一起玩的人有在用桌遊吧的話，可以把這場送給他存。"}</p></div>`;
}
const ivFriends = () => Object.entries(profiles).filter(([u, p]) => p.name && !(me && u === me.uid) && !REMOVED.has(u)).sort((a, b) => a[1].name.localeCompare(b[1].name, "zh-Hant"));
const ivTargets = () => [...new Set(scOthers().map(scU).filter(u => u && !SC.iv.includes(u)))];
function ivOpen(){
  if (!SC || !SC.end || !me) return;
  if (!scGame()) { toast("先選這場玩的是哪一款遊戲"); const q = scD.querySelector(".gpq"); if (q) q.focus(); return; }
  KP = {it:true, iv:true, i:0, r:-1}; const w = $("#kpW"); $("#kp").style.setProperty("--c", "var(--red)"); $("#kp").setAttribute("aria-label", "送給朋友");
  ivPaint(); w.classList.add("mid"); w.hidden = false; scD.classList.add("kpon"); kpFit();
}
function ivPaint(){
  if (!KP || !KP.iv) return; const F = ivFriends(), T = ivTargets();
  $("#kp").innerHTML = `<div class="kph"><b>送給一起玩的朋友</b></div>
  <p class="fine itm">選了朋友的人會收到這場的分數，他按「加入我的紀錄」才會存進他的紀錄。自己打的名字，選一下是哪位朋友，下次就記得。</p>
  <ul class="pll ivl">${scOthers().map(i => { const u = scU(i), sent = !!u && SC.iv.includes(u);
    return `<li style="--c:${scCol(i)}"><i></i><span>${esc(SC.n[i])}</span>${sent ? `<small>已送給 ${esc(nameOf(u))}</small>` : `<select class="ivs" data-ivu="${i}" aria-label="${esc(SC.n[i])} 是網站上的哪位朋友"><option value="-">不是網站上的人</option>${F.map(([v, p]) => `<option value="${esc(v)}"${v === u ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select>`}</li>`; }).join("")}</ul>
  <div class="kpf"><button type="button" class="btn ghost" data-kpx>取消</button><button type="button" class="btn" id="ivGo"${T.length && !KP.busy ? "" : " disabled"}>${T.length ? `送出（${T.length} 位）` : "送出"}</button></div>`;
}
async function ivSend(){
  const g = scGame(), T = ivTargets(); if (!g || !T.length || !KP || KP.busy || !me) return;
  const id = g.cn ? g.id : canon(g.id), bm = /^bgg-(\d+)$/.exec(id), at = Date.now();
  const nm = i => isMeName(SC.n[i]) ? myName() : scU(i) ? profiles[scU(i)].name : SC.n[i], m = scMemo(nm), pe = scPt(), d = (pe && pe.d) || scDay(), S = SC;   // 從以前的聚會計分的、先保存過幾天才記完的：送玩的那天的日期
  const who = u => [{n:myName(), u:me.uid}, ...scOthers().filter(i => scU(i) !== u).map(i => scU(i) ? {n:profiles[scU(i)].name, u:scU(i)} : {n:SC.n[i]})].slice(0, 20);
  const ops = T.map((u, k) => ({t:"set", p:["invites", at.toString(36) + k + Math.random().toString(36).slice(2, 8)], data:{by:me.uid, to:u, at, d, g:id, zh:s0(g.zh, 200) || id, ...(bm ? {bid:+bm[1]} : {}), m, who:who(u)}}));
  KP.busy = true; ivPaint();
  const r = await commit(ops);
  if (r === "fail") { if (KP && KP.iv) { KP.busy = false; ivPaint(); } return; }
  S.iv.push(...T); if (SCS.includes(S)) saveSC(S); if (SC === S) { if (KP && KP.iv) kpClose(); if (S.end) renderSCB(); } toast(`已經送給 ${T.map(nameOf).join("、")}`);
}
// 紀錄欄：先寫總分和誰贏；用複雜計分的人，字數夠的話再一行一行寫每一項
const scMemo = (nm = i => SC.n[i]) => {
  const solo = SC.n.length < 2, R = scRank().map(x => ({...x, n:nm(x.i)})), man = R.some(x => x.x || SC.rk[x.i]);   // 有人沒記到或自己選名次：每個人都寫第幾名
  const top = "計分" + (SC.low ? "（低分贏）" : "") + "：" + R.map(x => `${x.n} ${x.x ? "沒記到" : x.s}${!solo && x.r === 1 ? "（贏）" : man && x.r ? `（第${x.r}名）` : ""}`).join("、");
  const det = R.map(x => !x.x && scBD(x.i) && `\n${x.n}：${scBD(x.i)}`).filter(Boolean).join("");
  return (top + det).length <= MEMO_MAX ? top + det : top.slice(0, MEMO_MAX);
};
const scText = () => `${SC.zh || "桌遊"} 計分${SC.low ? "（低分贏）" : ""}\n` + scRank().map(x => `${x.r || "–"}. ${x.n} ${x.x ? "沒記到" : x.s + " 分"}${scBD(x.i) && !x.x ? `（${scBD(x.i)}）` : ""}`).join("\n");
async function scShare(){
  const text = scText();
  if (navigator.share) { try { await navigator.share({text}); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(text); toast("結果已複製，可以貼到 LINE"); } catch { toast("沒辦法分享，可以直接截圖"); }
}
// 打開那款遊戲，新增一筆開始計分那天的遊玩（紀錄欄帶入分數）；按「儲存」後這場計分才算完成
async function scToGame(){
  const g = scGame(); if (!g) { const q = scD.querySelector(".gpq"); if (q) q.focus(); toast("先選這場玩的是哪一款遊戲"); return; }
  scRemember();
  const id = g.id, sid = SC.id, row = {d:scDay(), w:"", n:"", m:scMemo(), mo:true, p:null, nw:false};
  kpClose(); scD.close();
  // 還沒記錄過的遊戲：跟從「＋」新增一樣，打開「加入我的記錄」
  if (mine[id]) openEd(id);
  else if (g.cn) openEd(id, {zh:g.zh});
  else if (g.bid && !shared[id] && !CATI[id] && !COMM[id]) await pickBGG(g.bid);
  else openGame(id);
  if (!ed.open || cur !== id) { toast("打不開這款遊戲，請到「全部」按＋新增後再存"); return; }
  if (playedOn()) { edLog.unshift(row); renderLog(); }
  else {
    Object.assign(edFirstE, row);
    const y = document.querySelector("[name=pl][value=yes]"), f = document.querySelector("[name=fp][value=first]");
    y.checked = true; f.checked = true; y.dispatchEvent(new Event("change"));
  }
  SCSAVE = {g:id, s:sid}; $("#edScore").hidden = true;
  requestAnimationFrame(() => { const el = edLog[0] === row ? $("#logList .lr") : $("#firstList .lr"); if (el) el.scrollIntoView({block:"center"}); });
  toast("已帶入這場的分數，選好地點後按「儲存」");
}
scD.addEventListener("click", e => {
  const t = e.target; if (!SC) return;
  if (t.id === "kpW") { kpClose(); return; }
  const n = t.closest("[data-kpn]"); if (n) { kpKey(n.dataset.kpn); return; }
  if (t.closest("[data-kpx]")) { kpClose(); return; }
  if (t.closest("#kpOk")) { kpOk(); return; }
  if (t.closest("#kpNx")) { kpGo(); return; }
  if (t.closest("#kpAdd")) { const i = KP.i; if (kpApply()) { kpClose(); itOpen(-1, i); } return; }
  if (t.closest("#itOk")) { itOk(); return; }
  if (t.closest("#itDel")) { itDel(); return; }
  if (KP && KP.iv && t.closest("#ivGo")) { ivSend(); return; }
  if (KP && KP.pl) {
    const a = t.closest("[data-pla]"); if (a) { if (a.dataset.spu) setU(a.dataset.pla.trim().slice(0, 12), a.dataset.spu); scAddP(a.dataset.pla); return; }
    if (t.closest("#plAdd")) { if (scAddP($("#plI").value)) $("#plI").value = ""; $("#plI").focus(); return; }
    const x = t.closest("[data-plx]"); if (x) { scDelP(+x.dataset.plx); return; }
  }
  const ip = t.closest("[data-itp]"); if (ip && KP && KP.pick) { const v = ip.dataset.itp, on = !KP.pick.has(v); on ? KP.pick.add(v) : KP.pick.delete(v); ip.setAttribute("aria-pressed", String(on)); itPaint(); return; }
  const cp = t.closest("[data-scpick]"); if (cp && KP && KP.col) { const i = KP.i; SC.k[i] = cp.dataset.scpick; setCol(SC.n[i], SC.k[i]); saveSC(); kpClose(); renderSCB(); return; }
  if (t.closest("#kp")) return;
  const dt = t.closest("[data-sccol]"); if (dt) { colOpen(+dt.dataset.sccol); return; }
  if (t.closest("#scPl")) { plOpen(); return; }
  const nr = t.closest("[data-scx]"); if (nr) { const i = +nr.dataset.scx; SC.x[i] = !SC.x[i]; saveSC(); updSC(); return; }
  const md = t.closest("[data-scm]"); if (md) { const i = +md.closest(".scp").dataset.i; if (SC.m[i] !== md.dataset.scm) { SC.m[i] = md.dataset.scm; saveSC(); renderSCB(); } return; }
  const c = t.closest("[data-scc]"); if (c) { kpOpen(+c.closest(".scp").dataset.i, +c.dataset.scc); return; }
  const rn = t.closest("[data-scr]"); if (rn) { itOpen(+rn.dataset.scr, +rn.closest(".scp").dataset.i); return; }
  const ad = t.closest("[data-scadd]"); if (ad) { itOpen(-1, +ad.closest(".scp").dataset.i); return; }
  const k = t.closest("[data-sck]"); if (k) { scTap(+k.dataset.sck); return; }
  if (t.closest("#scUndo")) { scUndo(); return; }
  const to = t.closest("[data-scto]"); if (to) { scTo(scGet(to.dataset.scto)); return; }
  if (t.closest("[data-scall]")) { SCBK = ""; scD.close(); TOOL = "sc"; try { localStorage.setItem("tool", "sc"); } catch {} if (location.hash !== "#tools") location.hash = "tools"; else { paintTool(); paintSC(); } return; }
  if (t.closest("#scHold")) { scHeld = true; scD.close(); return; }
  if (t.closest("#scEnd")) { SC.end = true; saveSC(); wlOff(); renderSCB(); scD.scrollTop = 0; return; }
  if (t.closest("#scBack")) { SC.end = false; saveSC(); renderSCB(); wlOn(); return; }
  const lw = t.closest("[data-sclw]"); if (lw) { SC.low = !!lw.dataset.sclw; saveSC(); renderSCB(); return; }
  if (t.closest("#scSave")) { scToGame(); return; }
  if (t.closest("#scMeet")) { scToMeet(false); return; }
  if (t.closest("#scShare")) { scShare(); return; }
  if (t.closest("#scInv")) { ivOpen(); return; }
  if (t.closest("#scDone")) { if (!scDoneArm) { scDoneArm = true; t.closest("#scDone").textContent = "確定不存？再按一次"; return; } scDrop(SC); scD.close(); return; }
  const pk = gpPicked(t); if (pk) { Object.assign(SC, {gid:pk.id, zh:pk.zh, bid:pk.bid, cn:pk.cn}); saveSC(); scRemember(); renderSCB(); return; }
  if (t.closest("[data-gpx]")) { Object.assign(SC, {gid:"", zh:"", bid:0, cn:false}); saveSC(); renderSCB(); const q = scD.querySelector(".gpq"); if (q) q.focus(); }
});
scD.addEventListener("keydown", e => {
  if (!KP) return;
  if (e.target.id === "itN") { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); itOk(); } return; }
  if (e.target.id === "plI") { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); if (scAddP(e.target.value)) $("#plI").value = ""; $("#plI").focus(); } return; }
  if (KP.it || e.target.tagName === "INPUT" || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = /^\d$/.test(e.key) ? e.key : KMAP[e.key];
  if (e.key === "Enter") kpOk(); else if (k) kpKey(k); else return;
  e.preventDefault();
});
scD.addEventListener("input", e => { if (e.target.id === "itN") itPaint(); });
scD.addEventListener("change", e => { const s = e.target.closest && e.target.closest("[data-scrk]"); if (s && SC) { SC.rk[+s.dataset.scrk] = +s.value || 0; saveSC(); updSC(); }
  const v = e.target.closest && e.target.closest("[data-ivu]"); if (v && SC && KP && KP.iv) { setU(SC.n[+v.dataset.ivu], v.value === "-" ? "" : v.value); ivPaint(); if (SC.end) renderSCB(); } });
scD.addEventListener("cancel", e => { if (KP) { e.preventDefault(); kpClose(); } });
scD.addEventListener("close", () => {
  kpClose(); wlOff(); scsPush(); paintSC(); const k = SCBK, held = scHeld; SCBK = ""; scHeld = false;
  const back = k && !scD.open && !ptD.open && !ed.open && ptFind(k); if (back) ptOpenView(k);   // 從聚會開始的：收起來回到那場
  if (held) toast(back ? "已保存，回到這場按「繼續計分」就能接著記" : "已保存，到幫手的計分板按「繼續」就能接著記");
});
// 遊戲頁上的「計分」：直接到幫手的計分板，這款遊戲已經選好（計分過的會帶出上次的項目，沒計分過的帶出朋友寫的），確認玩家後按開始
$("#edScore").addEventListener("click", () => {
  const id = cur; if (!id) return; const zh = (mine[id] && mine[id].zh) || (curIntro && curIntro.zh) || $("#f-zh").value.trim() || "";
  const bm = /^bgg-(\d+)$/.exec(id), known = mine[id] || shared[id] || CATI[id] || COMM[id];
  SCPICK = {id, zh, bid:bm && !known ? +bm[1] : 0, cn:!known && /^c-/.test(id)}; SCGE = false; scAutoMode();
  TOOL = "sc"; try { localStorage.setItem("tool", "sc"); } catch {}
  ed.close();
  if (location.hash !== "#tools") location.hash = "tools"; else if ($("#tl")) { paintTool(); paintSC(); }
  setTimeout(() => { const p = $("#tSC"); if (p) p.scrollIntoView({block:"start", behavior:"smooth"}); }, 200);
});
// 從計分帶過去的那筆存檔了，這場計分就完成（存檔失敗時資料仍在手機裡，會自動上傳）
// （這段比遊戲頁的存檔程式早註冊，所以等存檔程式跑完、遊戲頁關掉後再檢查）
$("#edF").addEventListener("submit", () => { const x = SCSAVE; if (x) setTimeout(() => { if (!$("#ed").open && cur === x.g) { scDrop(scGet(x.s)); SCSAVE = null; paintSC(); } }, 0); });
$("#ed").addEventListener("close", () => { setTimeout(() => { SCSAVE = null; }, 0); });
/* ---------- 排名圖：把自己的遊戲排成幾個等級，存成圖片分享 ----------
   排法和樣式存在 users/{uid}/games/__tier（跟書櫃的順序一樣，只有自己看得到）。
   畫面上的排名圖就是存出來的樣子：存圖片時照畫面上每一格的位置重畫到 canvas，再乘上選的解析度 */
const TFONT = '"Noto Sans TC",system-ui,sans-serif';
const TCOL = ["#e5483a","#f08a24","#f2c21b","#8cc63f","#2fa66a","#1fa5a0","#2f7de1","#7b4bb8","#e0569b","#8a6a3a","#5a6b7d","#f4f1ea"];
// 等級樣式：都是 5 級。「評分區間」的名字和顏色跟評分標準（RZ）一樣；「ㄅㄆㄇㄈㄦ」是注音版的 S～D（最後一級用注音的最後一個符號）
const TPRE = [
  ["sd", "S～D", [["S", "#e5483a"], ["A", "#f08a24"], ["B", "#f2c21b"], ["C", "#8cc63f"], ["D", "#2f7de1"]]],
  ["bpm", "ㄅㄆㄇㄈㄦ", [["ㄅ", "#e5483a"], ["ㄆ", "#f08a24"], ["ㄇ", "#f2c21b"], ["ㄈ", "#8cc63f"], ["ㄦ", "#2f7de1"]]],
  ["rz", "評分區間", RZ.map(z => [z[2].replace(/區$/, ""), /^#/.test(z[4]) ? z[4] : "#64748b"])],
  ["go", "揪團度", [["天天想開", "#e0569b"], ["會主動揪", "#f08a24"], ["有人開就玩", "#f2c21b"], ["看心情", "#1fa5a0"], ["不想再碰", "#5a6b7d"]]],
  ["star", "星星", [["5★", "#ffc21a"], ["4★", "#f5d36b"], ["3★", "#e6dbb4"], ["2★", "#c7c0ad"], ["1★", "#9d978a"]]]];
// 背景：上下兩個顏色的漸層（一樣就是單色）
const TBG = [["walnut", "胡桃木", "#3d2a1f", "#22170f"], ["felt", "桌布綠", "#25573f", "#15382a"], ["night", "夜空藍", "#26385e", "#131b31"], ["wine", "酒紅", "#5c2331", "#2e1018"],
  ["ink", "石墨黑", "#222327", "#161719"], ["kraft", "牛皮紙", "#f3e9d6", "#e4d3b5"], ["white", "純白", "#ffffff", "#ffffff"]];
const TSET0 = {sz:60, gap:4, fs:100, names:false, bg:"walnut", bgc:"#2a1c15", title:"", tpos:"top", talign:"center", tsize:"m", tcolor:"auto", tframe:false, res:3, src:"played"};
const TSET_OK = {bg:[...TBG.map(b => b[0]), "c"], tpos:["top", "bottom"], talign:["left", "center", "right"], tsize:["s", "m", "l"], tcolor:["auto", "light", "dark"], res:[2, 3, 4], src:["played", "want", "all"]};
const TRANGE = {sz:[40, 100, 2, "px"], gap:[0, 12, 1, "px"], fs:[60, 160, 10, "%"]};
const clampN = (v, a, b, d) => { const n = Number(v); return isFinite(n) ? Math.min(b, Math.max(a, Math.round(n))) : d; };
function tier0(v){
  const seen = new Set(), rows = (Array.isArray(v && v.rows) ? v.rows : []).slice(0, 10).map((r, i) => ({l:s0(r && r.l, 12), c:okColor(r && r.c) || TCOL[i % TCOL.length],
    ids:ids0(r && r.ids).filter(id => !seen.has(id) && seen.add(id))}));
  const x = (v && v.set) || {}, s = Object.assign({}, TSET0);
  for (const k in TRANGE) s[k] = clampN(x[k], TRANGE[k][0], TRANGE[k][1], TSET0[k]);
  for (const k in TSET_OK) if (TSET_OK[k].includes(x[k])) s[k] = x[k];
  s.names = x.names === true; s.tframe = x.tframe === true; s.title = s0(x.title, 40); s.bgc = okColor(x.bgc) || TSET0.bgc;
  // 排上去的遊戲庫遊戲（還沒記錄過的）：記下名字和封面，換手機、遊戲庫還沒載入時也畫得出來
  const xs = {}, X = v && v.x && typeof v.x === "object" && !Array.isArray(v.x) ? v.x : {};
  for (const r of rows) for (const id of r.ids) { const m = X[id]; if (m && typeof m.z === "string" && m.z.trim()) xs[id] = {z:s0(m.z, 80), v:validCover(m.v)}; }
  return {rows:rows.length ? rows : TPRE[0][2].map(([l, c]) => ({l, c, ids:[]})), set:s, x:xs};
}
let TIER = tier0(null), tierDirty = false, tierUid = "", tierT = 0, tierUndo = null, tierG = {}, TD = null, tdJust = 0, TQ = null, TL = -1;
// 存的時候：自己的記錄（刪掉的就拿掉）＋排上去的遊戲庫遊戲（記錄裡沒有的才另外記名字和封面）
function tierData(){
  const x = {}, keep = id => !!mine[id] || !!(TIER.x[id] && (x[id] = {z:TIER.x[id].z, v:(tierG[id] && tierG[id].cover) || TIER.x[id].v}));
  return {rows:TIER.rows.map(r => ({l:r.l, c:r.c, ids:r.ids.filter(keep)})), set:TIER.set, x, upd:Date.now()};
}
function tierSave(){ tierDirty = true; tierUid = me ? me.uid : ""; clearTimeout(tierT); tierT = setTimeout(tierFlush, 1200); }
function tierFlush(){
  clearTimeout(tierT); if (!tierDirty) return; tierDirty = false; if (!me || !api || me.uid !== tierUid) return;
  api.commit([{t:"set", p:["users", me.uid, "games", "__tier"], data:tierData()}]).catch(err => { console.error(err); const w = dbWhy(err); if (w) toast(w); });
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") tierFlush(); });
window.addEventListener("pagehide", tierFlush);
// 雲端的排名圖有變（換手機、另一個分頁改了）：自己還有沒存的修改、或正在拖曳時先不蓋掉
function tierFromCloud(v){ if ((tierDirty && me && me.uid === tierUid) || TD) return; tierDirty = false; TIER = tier0(v); }
// 中文字型是分片載入的：字型到了以後重新斷行，名字才不會被切掉
if (document.fonts) document.fonts.addEventListener("loadingdone", () => { if (view === "tier" && !TD) paintBoard(); });
function tierKeep(){ tierUndo = JSON.stringify(TIER); }
function tierBack(){ if (!tierUndo) return; TIER = tier0(JSON.parse(tierUndo)); tierUndo = null; tierSave(); paintTier(true); }

// 量字寬、斷行：畫面和存出來的圖片用同一份斷行結果，兩邊才會一模一樣
const MC = document.createElement("canvas").getContext("2d");
function wrapLines(t, maxW, font, maxLines){
  MC.font = font; const w = s => MC.measureText(s).width, sp = s => /^\s+$/.test(s);
  const L = []; let cur = "";
  for (const tk of String(t || "").match(/[A-Za-z0-9'’.:&!?+-]+|\s+|[\s\S]/gu) || []) {
    if (!cur && sp(tk)) continue;
    if (w(cur + tk) <= maxW) { cur += tk; continue; }
    if (sp(tk)) { L.push(cur); cur = ""; continue; }
    if (cur) { L.push(cur.trimEnd()); cur = ""; }
    if (w(tk) > maxW) { for (const ch of tk) { if (cur && w(cur + ch) > maxW) { L.push(cur); cur = ""; } cur += ch; } }   // 很長的英文字只好拆開
    else cur = tk;
  }
  if (cur.trim()) L.push(cur.trimEnd());
  if (L.length <= maxLines) return {L, ok:true};
  const out = L.slice(0, maxLines); let last = out[maxLines - 1];
  while (last && w(last + "…") > maxW) last = [...last].slice(0, -1).join("");
  out[maxLines - 1] = last + "…"; return {L:out, ok:false};
}
// 等級名稱：字越多字越小，最多 3 行。排一行只小一點點的話就排一行（「看心情」不要拆成「看心／情」）
function fitLabel(t, w, h, base){
  if (!t) return {px:Math.round(base), L:[]};
  const fit = maxL => { for (let px = Math.round(base); px >= 9; px--) { const r = wrapLines(t, w, `900 ${px}px ${TFONT}`, maxL); if (r.ok && r.L.length * px * 1.12 <= h) return {px, L:r.L}; } return null; };
  const one = fit(1), any = fit(3);
  if (one && (!any || any.L.length === 1 || one.px >= any.px * .72)) return one;
  return any || {px:9, L:wrapLines(t, w, `900 9px ${TFONT}`, Math.max(1, Math.floor(h / 10.1))).L};
}
const tnPx = sz => Math.max(9, Math.round(sz * .17));
const tlw = s => Math.round(Math.max(52, s.sz * 1.05));
const tbgOf = s => s.bg === "c" ? [s.bgc, s.bgc] : (TBG.find(b => b[0] === s.bg) || TBG[0]).slice(2);
function tierLook(s){
  const [c1, c2] = tbgOf(s), dark = inkOn(c1) === "#fff";
  return {c1, c2, bg:c1 === c2 ? c1 : `linear-gradient(180deg,${c1},${c2})`, dark, row:dark ? "rgba(255,255,255,.07)" : "rgba(0,0,0,.055)",
    ink:s.tcolor === "light" ? "#ffffff" : s.tcolor === "dark" ? "#1a1a1a" : dark ? "#ffffff" : "#1a1a1a", mute:dark ? "rgba(255,255,255,.5)" : "rgba(0,0,0,.45)"};
}
// 一格遊戲：封面（沒有封面就寫名字）；「顯示遊戲名稱」時封面下緣加一條名字；還沒排的那區另外標出自己的評分
function tileHTML(g, sz, pool){
  const px = tnPx(sz), nm = g.zh || g.en || "?", showN = pool || TIER.set.names;
  const ph = wrapLines(nm, sz - 8, `700 ${px}px ${TFONT}`, Math.max(2, Math.floor((sz - 8) / (px * 1.2)))).L;
  const nl = showN && g.cover ? wrapLines(nm, sz - 6, `700 ${px}px ${TFONT}`, 2).L : null;
  return `<span class="tt${g.cover ? "" : " noimg"}" data-tid="${esc(g.id)}" role="button" tabindex="0" aria-label="${esc(nm)}${g.rating ? "，" + g.rating + " 分" : ""}" style="--c:${bookColor(g.id)}"><b class="tph">${ph.map(esc).join("<br>")}</b>${g.cover ? `<img src="${esc(g.cover)}" alt="" draggable="false" onerror="this.parentNode.classList.add('noimg');this.remove()">` : ""}${nl ? `<i class="tn">${nl.map(esc).join("<br>")}</i>` : ""}${pool && g.rating ? `<em class="trt">${g.rating}</em>` : ""}</span>`;
}
// 還沒排的遊戲：平常照上面選的玩過／想玩／全部；有打字搜尋時找全部的記錄（沒評分、還沒玩過的也找得到），再找遊戲庫
const tierQ = () => normQ((($("#tQ") || {}).value || "").trim());
const tierHit = (g, q) => normQ(g.zh).includes(q) || normQ(g.en).includes(q);
// 遊戲庫的遊戲（還沒記錄過）：lib 標記，只在搜尋時列出；排上去以後名字和封面記在 TIER.x
const libCover = id => { const it = introFor(id) || {}, b = bidOf(id); return (!linkBid(id) && shared[id] && validCover(shared[id].cover)) || validCover(it.cover) || bxCover(id) || (b && THUMB[b]) || ""; };
function libTG(id, zh, cover){
  if (mine[id]) return tierG[id];
  const g = tierG[id] && tierG[id].lib ? tierG[id] : (tierG[id] = {id, zh:zh || id, en:"", lib:true, cover:""});
  if (zh) g.zh = zh;
  g.cover = libCover(id) || cover || g.cover;
  return g;
}
function poolList(){
  const placed = new Set(TIER.rows.flatMap(r => r.ids)), src = TIER.set.src, q = tierQ();
  return Object.values(tierG).filter(g => !g.lib && !placed.has(g.id) && (q ? tierHit(g, q) : src === "played" ? g.played : src === "want" ? wantNew(g) : true))
    .sort((a, b) => (b.rating || 0) - (a.rating || 0) || a.zh.localeCompare(b.zh, "zh-Hant"));
}
function renderTier(){
  tierG = Object.fromEntries(all().map(g => [g.id, g]));
  for (const [id, m] of Object.entries(TIER.x)) libTG(id, m.z, m.v);
  wantThumbs(Object.keys(TIER.x).filter(id => tierG[id] && !tierG[id].cover).map(bidOf).filter(Boolean));
  if (!$("#tierV")) {
    const seg = (k, opts) => `<div class="tsg" role="group" data-tk="${k}">${opts.map(([v, t]) => `<button type="button" data-tv="${v}">${t}</button>`).join("")}</div>`;
    $("#view").innerHTML = `<section class="band" id="tierV"><div class="in">
 <a class="tback" href="#tools">‹ 幫手</a>
 <div class="lh"><h2>排名圖</h2><p class="ls">把自己的遊戲排成等級，存成圖片分享</p></div>
 <p class="hint">按住封面拖到想要的等級，或點一下封面選等級。點左邊的等級可以改名字、換顏色。</p>
 <div class="tb" id="tb"></div>
 <div class="tact"><button type="button" class="btn" data-timg>存成圖片</button><button type="button" class="btn ghost sm" id="tAuto">照我的評分排</button><button type="button" class="lnk" id="tClr">全部移回</button></div>
 <section class="panel tpw" id="tpw"><div class="tpoolh"><h2>還沒排的遊戲<small id="tpN"></small></h2>${seg("src", [["played", "玩過"], ["want", "想玩"], ["all", "全部"]])}</div>
  <input class="tin" id="tQ" type="search" placeholder="找遊戲（記錄和遊戲庫都會找）" autocomplete="off" enterkeyhint="search" aria-label="找遊戲">
  <div class="tpool" id="tpool"></div></section>
 <section class="panel tset" id="tset"><h2>樣式</h2>
  <p class="pl">等級樣式</p><div class="tp" id="tPre">${TPRE.map(([k, t]) => `<button type="button" data-tpre="${k}">${t}</button>`).join("")}</div>
  <div class="trg">${[["sz", "封面大小"], ["gap", "封面間距"], ["fs", "等級字級"]].map(([k, t]) => { const [a, b, st] = TRANGE[k]; return `<label><span>${t}</span><input type="range" data-tr="${k}" min="${a}" max="${b}" step="${st}"><output id="tro-${k}"></output></label>`; }).join("")}</div>
  <p class="pl">遊戲名稱</p>${seg("names", [["false", "不顯示"], ["true", "寫在封面下緣"]])}
  <p class="pl">背景</p><div class="tbgs">${TBG.map(([k, t, a, b]) => `<button type="button" data-tbg="${k}" style="--a:${a};--b:${b}"><i></i>${t}</button>`).join("")}<label class="tbgc" data-tbg="c"><input type="color" id="tBgc" aria-label="自訂背景顏色"><i></i>自訂</label></div>
  <h3>標題</h3>
  <input class="tin" id="tTitle" maxlength="40" placeholder="例如：我的 2026 桌遊排名" autocomplete="off" enterkeyhint="done" aria-label="標題">
  <div class="tg2"><div><p class="pl">位置</p>${seg("tpos", [["top", "圖的上方"], ["bottom", "圖的下方"]])}</div><div><p class="pl">外框</p>${seg("tframe", [["false", "無框"], ["true", "有框"]])}</div>
   <div class="w"><p class="pl">對齊</p>${seg("talign", [["left", "靠左"], ["center", "置中"], ["right", "靠右"]])}</div>
   <div class="w"><p class="pl">字級</p>${seg("tsize", [["s", "小"], ["m", "中"], ["l", "大"]])}</div>
   <div class="w"><p class="pl">顏色</p>${seg("tcolor", [["auto", "跟著背景"], ["light", "淺色字"], ["dark", "深色字"]])}</div></div>
  <h3>圖片解析度</h3>${seg("res", [["2", "標準 2×"], ["3", "高清 3×"], ["4", "超清 4×"]])}
  <p class="fine">解析度越高，圖片越清楚、檔案也越大。BGG 的封面本身不大，超清主要讓字更銳利。</p>
  <button type="button" class="btn" data-timg>存成圖片</button>
 </section>
</div></section>`;
    paintSet();
  }
  if (!TD) paintTier();
}
// 樣式設定的按鈕、滑桿跟著目前的設定
function paintSet(){
  const s = TIER.set, v = $("#tierV"); if (!v) return;
  v.querySelectorAll("[data-tk]").forEach(g => g.querySelectorAll("[data-tv]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tv === String(s[g.dataset.tk])))));
  v.querySelectorAll("[data-tr]").forEach(r => { r.value = s[r.dataset.tr]; $("#tro-" + r.dataset.tr).textContent = s[r.dataset.tr] + TRANGE[r.dataset.tr][3]; });
  v.querySelectorAll("[data-tbg]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tbg === s.bg)));
  $("#tBgc").value = s.bgc; $(".tbgc").style.setProperty("--a", s.bgc);
  if (document.activeElement !== $("#tTitle")) $("#tTitle").value = s.title;
  const pre = TPRE.find(p => TIER.rows.length === p[2].length && p[2].every(([l, c], i) => TIER.rows[i].l === l && TIER.rows[i].c === c));
  v.querySelectorAll("[data-tpre]").forEach(b => b.setAttribute("aria-pressed", String(!!pre && b.dataset.tpre === pre[0])));
}
function paintTier(withSet){ paintBoard(); paintPool(); if (withSet) paintSet(); }
function paintBoard(){
  const b = $("#tb"); if (!b) return;
  const s = TIER.set, k = tierLook(s), lw = tlw(s), rh = s.sz + s.gap * 2, W = b.clientWidth || 358;
  b.style.cssText = `--sz:${s.sz}px;--gap:${s.gap}px;--lw:${lw}px;--tn:${tnPx(s.sz)}px;--tbg:${k.bg};--trow:${k.row};--tink:${k.ink};--tmute:${k.mute}`;
  const rows = TIER.rows.map((r, i) => { const f = fitLabel(r.l, lw - 8, rh - 8, s.sz * .4 * s.fs / 100);
    return `<div class="tr"><button type="button" class="tl" data-tl="${i}" style="background:${r.c};color:${inkOn(r.c)};font-size:${f.px}px" aria-label="編輯等級：${esc(r.l) || "沒有名字"}"><span>${f.L.map(esc).join("<br>")}</span></button><div class="tc" data-r="${i}">${r.ids.filter(id => tierG[id]).map(id => tileHTML(tierG[id], s.sz, false)).join("")}</div></div>`; }).join("");
  let tt = "";
  if (s.title.trim()) {
    const px = {s:18, m:24, l:32}[s.tsize], L = wrapLines(s.title.trim(), W - 36 - (s.tframe ? 28 : 0), `900 ${px}px ${TFONT}`, 3).L;
    tt = `<div class="tbt ${s.tpos}" style="text-align:${s.talign};font-size:${px}px"><span${s.tframe ? ' class="fr"' : ""}>${L.map(esc).join("<br>")}</span></div>`;
  }
  b.innerHTML = (s.tpos === "top" ? tt : "") + `<div class="trs">${rows}</div>` + (s.tpos === "bottom" ? tt : "") + `<p class="tbf">桌遊吧・${today().replace(/-/g, "/")}</p>`;
  const n = TIER.rows.reduce((a, r) => a + r.ids.filter(id => tierG[id]).length, 0);
  $("#tClr").hidden = !n;
}
const TLIB_N = 12;
function paintPool(){
  const p = $("#tpool"); if (!p) return;
  const L = poolList(), q = $("#tQ").value.trim(), lq = tierQ(), src = TIER.set.src;
  $("#tpN").textContent = L.length || "";
  p.style.cssText = "--sz:56px;--tn:" + tnPx(56) + "px";
  if (!q) {
    p.innerHTML = L.length ? L.map(g => tileHTML(g, 56, true)).join("")
      : `<p class="fine">${all().length ? (src === "played" ? "玩過的遊戲都排好了。" : src === "want" ? "想玩的遊戲都排好了。" : "全部的遊戲都排好了。") + "可以拖回這裡移出排名圖。" : "還沒有任何記錄。在上面打遊戲名稱，遊戲庫的遊戲也可以直接排。"}</p>`;
    return;
  }
  // 搜尋：先列自己的記錄，再列遊戲庫（BGG 前 10000 名＋大家新增的）裡還沒記錄過的，點了就能排上去，不會加進記錄
  const placed = new Set(TIER.rows.flatMap(r => r.ids));
  const lib = IDX && lq ? libMatch(q).filter(it => !placed.has(it.id)).slice(0, TLIB_N).map(it => libTG(it.id, it.zh)) : [];
  if (IDX && lq) wantThumbs(lib.filter(g => !g.cover).map(g => bidOf(g.id)).filter(Boolean));
  else if (lq) { const w = loadIndex(); if (w) w.then(() => { if ($("#tpool") && tierQ()) paintPool(); }); }
  // 順便列出已經排好的，免得以為找不到
  const on = lq ? TIER.rows.flatMap(r => r.ids.filter(id => tierG[id] && tierHit(tierG[id], lq)).map(id => `${tierG[id].zh}（${r.l || "沒有名字的那一級"}）`)) : [];
  const done = on.length ? `<p class="fine tpon">已經排在排名圖上：${esc(on.slice(0, 6).join("、"))}${on.length > 6 ? ` 等 ${on.length} 款` : ""}</p>` : "";
  const libH = !lq ? "" : !IDX ? '<p class="fine tpon">正在找遊戲庫…</p>'
    : lib.length ? `<p class="fine tpon tlibh">遊戲庫裡還沒記錄過的${L.length ? "" : "（點了就能排，不會加進記錄）"}</p>` + lib.map(g => tileHTML(g, 56, true)).join("")
    : L.length || on.length ? "" : `<p class="fine tpon">你的記錄和遊戲庫裡都沒有「${esc(q)}」。<button type="button" class="lnk" data-add="${esc(q)}">自己新增這款</button></p>`;
  p.innerHTML = L.map(g => tileHTML(g, 56, true)).join("") + done + libH;
}
// 照我的評分排：熱愛、喜歡、普通、無感、踩雷依序放到第 1～5 級（不是 5 級時照比例分），同一級裡分數高的在前面；沒評分的不動
function tierAuto(){
  const n = TIER.rows.length, R = Object.values(tierG).filter(g => g.rating);
  if (!R.length) { toast("還沒有評過分的遊戲，先去評分吧"); return; }
  tierKeep();
  const at = g => { const zi = RZ.indexOf(zoneOf(g.rating)); return n >= RZ.length ? zi : Math.round(zi * (n - 1) / (RZ.length - 1)); };
  const ids = new Set(R.map(g => g.id));
  TIER.rows.forEach((r, i) => { r.ids = [...R.filter(g => at(g) === i).sort((a, b) => b.rating - a.rating || a.zh.localeCompare(b.zh, "zh-Hant")).map(g => g.id), ...r.ids.filter(id => !ids.has(id))]; });
  tierSave(); paintTier();
  toast(`照評分排好 ${R.length} 款`, "復原", tierBack);
}
function tierPreset(k){
  const p = TPRE.find(x => x[0] === k); if (!p) return;
  tierKeep();
  p[2].forEach(([l, c], i) => { if (TIER.rows[i]) Object.assign(TIER.rows[i], {l, c}); else TIER.rows.push({l, c, ids:[]}); });
  tierSave(); paintTier(true);
}
function tierMove(id, ri, at){
  for (const r of TIER.rows) r.ids = r.ids.filter(x => x !== id);
  if (ri >= 0) { const L = TIER.rows[ri].ids; L.splice(at == null ? L.length : at, 0, id); }
  const g = tierG[id]; if (ri >= 0 && g && g.lib) TIER.x[id] = {z:g.zh, v:g.cover || ""};
  tierSave(); paintBoard(); paintPool();
}
// 點封面：選要放哪一級。從「還沒排」點進來的，選完自動換下一款，可以一路排下去
function openTQ(id, flow){ TQ = {id, flow}; paintTQ(); const d = $("#tierD"); if (!d.open) d.showModal(); }
function paintTQ(){
  const g = tierG[TQ.id]; if (!g) { $("#tierD").close(); return; }
  const ri = TIER.rows.findIndex(r => r.ids.includes(g.id)), at = ri < 0 ? -1 : TIER.rows[ri].ids.indexOf(g.id), z = zoneOf(g.rating), left = poolList().filter(x => x.id !== g.id).length;
  $("#tdT").textContent = ri < 0 ? "放到哪一級？" : "換到哪一級？";
  $("#tdB").innerHTML = `<div class="tdg">${coverHTML(g, "")}<div><b>${esc(g.zh)}</b><small>${g.rating ? `我的評分 ${g.rating}${z ? "・" + z[2] : ""}` : g.lib ? "遊戲庫・還沒記錄過" : "還沒評分"}</small>${ri < 0 && TQ.flow ? `<small>${left ? `還有 ${left} 款沒排` : "最後一款了"}</small>` : ""}</div></div>
<div class="tdl">${TIER.rows.map((r, i) => `<button type="button" data-tto="${i}" style="background:${r.c};color:${inkOn(r.c)}"${i === ri ? ' aria-pressed="true"' : ""}>${esc(r.l) || "（沒有名字）"}</button>`).join("")}</div>
<div class="tdm">${ri < 0 ? `${TQ.flow && left ? '<button type="button" class="btn ghost sm" data-tq="skip">跳過這款</button>' : ""}<span class="gap"></span><button type="button" class="btn sm" data-close>完成</button>`
  : `<button type="button" class="btn ghost sm" data-tq="prev"${at ? "" : " disabled"} aria-label="往前移">‹ 往前</button><button type="button" class="btn ghost sm" data-tq="next"${at < TIER.rows[ri].ids.length - 1 ? "" : " disabled"} aria-label="往後移">往後 ›</button><span class="gap"></span><button type="button" class="btn ghost sm" data-tq="out">移回還沒排</button>`}</div>`;
}
// 換下一款：照「還沒排」的順序往下，排到最後再回頭找跳過的。剛放好的那款已經不在清單裡，用放之前的順序（TQ.order）找它後面那款
function tqNext(){
  const L = poolList(), O = TQ.order || L.map(x => x.id), j = O.indexOf(TQ.id), left = new Set(L.map(x => x.id));
  const nx = [...O.slice(j + 1), ...O.slice(0, Math.max(0, j))].find(id => id !== TQ.id && left.has(id)) || (L.find(x => x.id !== TQ.id) || {}).id;
  TQ.order = null;
  if (!nx) { $("#tierD").close(); toast("都排好了，可以存成圖片"); return; }
  TQ.id = nx; paintTQ();
}
$("#tierD").addEventListener("click", e => {
  if (!TQ) return;
  const t = e.target.closest("[data-tto]");
  if (t) {
    const ri = +t.dataset.tto, was = TIER.rows.findIndex(r => r.ids.includes(TQ.id));
    if (was < 0 && TQ.flow) { TQ.order = poolList().map(x => x.id); tierMove(TQ.id, ri); tqNext(); return; }
    if (was !== ri) tierMove(TQ.id, ri);
    $("#tierD").close(); return;
  }
  const q = e.target.closest("[data-tq]"); if (!q) return;
  const ri = TIER.rows.findIndex(r => r.ids.includes(TQ.id));
  if (q.dataset.tq === "skip") tqNext();
  else if (q.dataset.tq === "out") { tierMove(TQ.id, -1); $("#tierD").close(); }
  else if (ri >= 0) { const L = TIER.rows[ri].ids, at = L.indexOf(TQ.id), to = at + (q.dataset.tq === "prev" ? -1 : 1); if (to < 0 || to >= L.length) return; tierMove(TQ.id, ri, to); paintTQ(); }
});
// 點等級：改名字、換顏色、上下移、刪掉（不能新增等級：使用者覺得多一級版面會跑掉，換等級樣式會補回 5 級）
function openTL(i){ TL = i; paintTL(); $("#tierL").showModal(); }
function paintTL(){
  const r = TIER.rows[TL]; if (!r) { $("#tierL").close(); return; }
  $("#tlB").innerHTML = `<label>名稱<input id="tlN" maxlength="12" value="${esc(r.l)}" autocomplete="off" enterkeyhint="done"></label>
<p class="pl">顏色</p><div class="tcs">${TCOL.map(c => `<button type="button" data-tlc="${c}" style="--c:${c}" aria-label="顏色 ${c}"${c === r.c ? ' aria-pressed="true"' : ""}></button>`).join("")}<label class="tcx" style="--c:${r.c}" aria-label="自訂顏色"${TCOL.includes(r.c) ? "" : ' aria-pressed="true"'}><input type="color" id="tlC" value="${r.c}"></label></div>
<div class="tlm"><button type="button" class="btn ghost sm" data-tlm="up"${TL ? "" : " disabled"}>↑ 往上移</button><button type="button" class="btn ghost sm" data-tlm="down"${TL < TIER.rows.length - 1 ? "" : " disabled"}>↓ 往下移</button></div>
<div class="tdm"><button type="button" class="lnk" data-tlm="del"${TIER.rows.length > 1 ? "" : " hidden"}>刪掉這一級</button><span class="gap"></span><button type="button" class="btn sm" data-close>完成</button></div>`;
}
$("#tierL").addEventListener("input", e => {
  const r = TIER.rows[TL]; if (!r) return;
  if (e.target.id === "tlN") r.l = e.target.value.slice(0, 12);
  else if (e.target.id === "tlC") { const c = okColor(e.target.value); if (!c) return; r.c = c; e.target.parentElement.style.setProperty("--c", c); }
  else return;
  tierSave(); paintBoard(); paintSet();
});
$("#tierL").addEventListener("change", e => { if (e.target.id === "tlC") paintTL(); });
$("#tierL").addEventListener("keydown", e => { if (e.target.id === "tlN" && e.key === "Enter" && !e.isComposing) { e.preventDefault(); $("#tierL").close(); } });
$("#tierL").addEventListener("click", e => {
  const r = TIER.rows[TL]; if (!r) return;
  const c = e.target.closest("[data-tlc]"); if (c) { r.c = c.dataset.tlc; tierSave(); paintBoard(); paintSet(); paintTL(); return; }
  const m = e.target.closest("[data-tlm]"); if (!m) return;
  const a = m.dataset.tlm, R = TIER.rows;
  if (a === "up" && TL > 0) { [R[TL - 1], R[TL]] = [R[TL], R[TL - 1]]; TL--; }
  else if (a === "down" && TL < R.length - 1) { [R[TL + 1], R[TL]] = [R[TL], R[TL + 1]]; TL++; }
  else if (a === "del" && R.length > 1) { tierKeep(); const [x] = R.splice(TL, 1); $("#tierL").close(); tierSave(); paintTier(true); toast(`刪掉了「${x.l || "沒有名字"}」${x.ids.length ? "，裡面的遊戲移回還沒排" : ""}`, "復原", tierBack); return; }
  else return;
  tierSave(); paintBoard(); paintSet(); paintTL();
});
// 「樣式」在排名圖下面：調大小、間距、標題會讓排名圖變高變矮，把正在按的滑桿、按鈕留在手指下面（iPhone 不會自動補位，CSS 也關掉瀏覽器自己的補位，兩邊才一致）
function tierHold(el, fn){
  const y0 = el.getBoundingClientRect().top; fn();
  if (!el.isConnected) return;
  const d = el.getBoundingClientRect().top - y0; if (Math.abs(d) >= .5) window.scrollBy(0, d);
}
$("#view").addEventListener("click", e => {
  if (!$("#tierV")) return;
  if (e.target.closest("[data-timg]")) { tierFlush(); openImage(tierImage, {head:"排名圖", title:"我的桌遊排名", file:"桌遊排名"}); return; }
  const t = e.target.closest(".tt"); if (t) { if (Date.now() - tdJust < 400) return; openTQ(t.dataset.tid, !!t.closest("#tpool") && !(tierG[t.dataset.tid] || {}).lib); return; }
  const l = e.target.closest("[data-tl]"); if (l) { openTL(+l.dataset.tl); return; }
  const sv = e.target.closest("[data-tv]"); if (sv) { const k = sv.parentElement.dataset.tk, v = sv.dataset.tv; TIER.set[k] = v === "true" ? true : v === "false" ? false : /^\d+$/.test(v) ? +v : v;
    tierSave(); paintSet(); if (k === "src") paintPool(); else if (k !== "res") tierHold(sv, paintBoard); return; }
  const bg = e.target.closest("button[data-tbg]"); if (bg) { TIER.set.bg = bg.dataset.tbg; tierSave(); paintSet(); paintBoard(); return; }
  const p = e.target.closest("[data-tpre]"); if (p) { tierHold(p, () => tierPreset(p.dataset.tpre)); return; }
  if (e.target.closest("#tAuto")) { tierAuto(); return; }
  if (e.target.closest("#tClr")) { tierKeep(); TIER.rows.forEach(r => { r.ids = []; }); tierSave(); paintTier(); toast("全部移回還沒排了", "復原", tierBack); }
});
$("#view").addEventListener("input", e => {
  if (!$("#tierV")) return;
  const r = e.target.closest("[data-tr]");
  if (r) { const k = r.dataset.tr; TIER.set[k] = clampN(r.value, TRANGE[k][0], TRANGE[k][1], TSET0[k]); $("#tro-" + k).textContent = TIER.set[k] + TRANGE[k][3]; tierSave(); tierHold(r, paintBoard); return; }
  if (e.target.id === "tTitle") { TIER.set.title = e.target.value.slice(0, 40); tierSave(); tierHold(e.target, paintBoard); return; }
  if (e.target.id === "tBgc") { const c = okColor(e.target.value); if (!c) return; Object.assign(TIER.set, {bg:"c", bgc:c}); tierSave(); paintSet(); paintBoard(); return; }
  if (e.target.id === "tQ") paintPool();
});
$("#view").addEventListener("keydown", e => {
  if (!$("#tierV")) return;
  const t = e.target.closest(".tt"); if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openTQ(t.dataset.tid, !!t.closest("#tpool") && !(tierG[t.dataset.tid] || {}).lib); }
  if (e.target.id === "tTitle" && e.key === "Enter" && !e.isComposing) e.target.blur();
});
$("#view").addEventListener("contextmenu", e => { if (e.target.closest("#tierV .tt")) e.preventDefault(); });
// 拖曳：滑鼠按住拖動就開始；手機要按住一下（約 0.25 秒）才開始，手指一放上去就滑動是在捲畫面。
// 原本那格留在畫面上當影子，跟著手指移到要放的位置；手指靠近螢幕上下緣會自動捲動
function tdBegin(){
  const d = TD, r = d.el.getBoundingClientRect(); d.on = true; d.gx = d.x0 - r.left; d.gy = d.y0 - r.top;
  const gh = d.el.cloneNode(true); gh.classList.add("tghost"); gh.removeAttribute("data-tid");
  gh.style.cssText = `width:${r.width}px;height:${r.height}px;--tn:${getComputedStyle(d.el).getPropertyValue("--tn")};--c:${d.el.style.getPropertyValue("--c")}`;
  document.body.appendChild(gh); d.gh = gh; d.el.classList.add("tsrc"); document.body.classList.add("tdrag");
  if (navigator.vibrate) navigator.vibrate(15);
  tdMove(d.x, d.y); requestAnimationFrame(tdScroll);
}
function tdMove(x, y){
  const d = TD; if (!d) return; d.x = x; d.y = y; if (!d.on) return;
  d.gh.style.transform = `translate(${x - d.gx}px,${y - d.gy}px) scale(1.08)`;
  const hit = document.elementFromPoint(x, y), pw = $("#tpw");
  let c = hit && (hit.closest(".tc") || (hit.closest(".tr") && hit.closest(".tr").querySelector(".tc")));
  const toPool = !c && hit && pw.contains(hit);
  pw.classList.toggle("on", !!toPool && !d.el.closest("#tpool"));
  if (toPool) { d.to = "pool"; if (!d.el.closest("#tpool")) d.el.hidden = true; return; }
  if (!c) return;
  d.to = "row"; d.el.hidden = false;
  let ref = null;
  for (const k of c.children) { if (k === d.el) continue; const r = k.getBoundingClientRect(); if (y < r.top || (y <= r.bottom && x < r.left + r.width / 2)) { ref = k; break; } }
  if (d.el.parentElement !== c || (ref !== d.el.nextElementSibling)) c.insertBefore(d.el, ref);
}
function tdScroll(){
  const d = TD; if (!d || !d.on) return;
  const tb = $("#tabbar"), top = (tb && !tb.hidden ? tb.getBoundingClientRect().bottom : 0) + 50, bot = window.innerHeight - 60, y = d.y;
  const v = y < top ? -Math.ceil((top - y) / 4) : y > bot ? Math.ceil((y - bot) / 4) : 0;
  if (v) { const b4 = window.scrollY; window.scrollBy(0, Math.max(-24, Math.min(24, v))); if (window.scrollY !== b4) tdMove(d.x, d.y); }
  requestAnimationFrame(tdScroll);
}
function tdEnd(cancel){
  const d = TD; if (!d) return; TD = null; clearTimeout(d.t);
  if (!d.on) return;
  d.gh.remove(); document.body.classList.remove("tdrag"); $("#tpw").classList.remove("on"); tdJust = Date.now();
  if (!cancel) {
    const c = d.el.parentElement;
    if (d.to === "pool" || !c || !c.classList.contains("tc")) { for (const r of TIER.rows) r.ids = r.ids.filter(x => x !== d.id); }
    else { for (const r of TIER.rows) r.ids = r.ids.filter(x => x !== d.id); TIER.rows[+c.dataset.r].ids = [...c.children].map(k => k.dataset.tid).filter(Boolean); }
    tierSave();
  }
  paintTier();
}
$("#view").addEventListener("pointerdown", e => {
  if (e.pointerType !== "mouse" || e.button > 0) return;   // 手指用下面的 touch 事件，才分得出是要拖還是要捲動
  const el = e.target.closest("#tierV .tt"); if (!el) return;
  e.preventDefault(); TD = {el, id:el.dataset.tid, x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, on:false, mouse:true};
});
window.addEventListener("pointermove", e => { if (!TD || !TD.mouse) return; if (!TD.on && Math.hypot(e.clientX - TD.x0, e.clientY - TD.y0) > 5) { TD.x = e.clientX; TD.y = e.clientY; tdBegin(); } tdMove(e.clientX, e.clientY); });
window.addEventListener("pointerup", () => { if (TD && TD.mouse) tdEnd(); });
$("#view").addEventListener("touchstart", e => {
  if (TD && !TD.on) { clearTimeout(TD.t); TD = null; }
  const el = e.target.closest && e.target.closest("#tierV .tt"); if (!el || e.touches.length > 1 || TD) return;
  const t = e.touches[0];
  TD = {el, id:el.dataset.tid, x0:t.clientX, y0:t.clientY, x:t.clientX, y:t.clientY, on:false, tid:t.identifier};
  TD.t = setTimeout(() => { if (TD && !TD.on && !TD.mouse) tdBegin(); }, 250);
}, {passive:true});
document.addEventListener("touchmove", e => {
  if (!TD || TD.mouse) return;
  const t = [...e.changedTouches].find(x => x.identifier === TD.tid); if (!t) return;
  if (!TD.on) { if (Math.hypot(t.clientX - TD.x0, t.clientY - TD.y0) > 8) { clearTimeout(TD.t); TD = null; } return; }
  e.preventDefault(); tdMove(t.clientX, t.clientY);
}, {passive:false});
document.addEventListener("touchend", e => { if (!TD || TD.mouse || ![...e.changedTouches].some(x => x.identifier === TD.tid)) return; if (TD.on) e.preventDefault(); tdEnd(); }, {passive:false});
document.addEventListener("touchcancel", () => { if (TD && !TD.mouse) tdEnd(true); });
// 存成圖片：字型載好、重新斷行之後，照畫面上每一格的位置畫到 canvas
const rrect = (ctx, x, y, w, h, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); };
async function tierImage(){
  const b = $("#tb"), s = TIER.set;
  const text = TIER.rows.map(r => r.l).join("") + s.title + Object.values(tierG).map(g => g.zh).join("") + "桌遊吧・0123456789/…";
  try { await Promise.race([Promise.all([document.fonts.load(`900 24px ${TFONT}`, text), document.fonts.load(`700 12px ${TFONT}`, text)]), new Promise(r => setTimeout(r, 6000))]); } catch (_) {}
  paintBoard(); await new Promise(r => requestAnimationFrame(() => setTimeout(r, 30)));
  const R = b.getBoundingClientRect(), W = R.width, H = R.height, look = tierLook(s);
  const k = Math.max(1, Math.min(s.res, Math.sqrt(16e6 / (W * H)), 16000 / H, 8000 / W));   // iPhone 的 canvas 太大會畫不出來
  const rel = el => { const r = el.getBoundingClientRect(); return {x:r.left - R.left, y:r.top - R.top, w:r.width, h:r.height}; };
  const tiles = [...b.querySelectorAll(".tt")];
  const imgs = new Map(await Promise.all(tiles.map(async t => { const g = tierG[t.dataset.tid]; return [t.dataset.tid, g && g.cover && !t.classList.contains("noimg") ? await loadImg(g.cover) : null]; })));
  const cv = document.createElement("canvas"); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
  const ctx = cv.getContext("2d"); ctx.scale(k, k); ctx.textBaseline = "middle";
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, look.c1); bg.addColorStop(1, look.c2); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const lines = (L, font, color, box, lh, align) => { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || "center";
    const x = align === "left" ? box.x : align === "right" ? box.x + box.w : box.x + box.w / 2, y0 = box.y + box.h / 2 - (L.length * lh) / 2 + lh / 2;
    L.forEach((t, i) => ctx.fillText(t, x, y0 + i * lh)); };
  const linesOf = el => el ? el.innerHTML.split("<br>").map(h => { const d = document.createElement("i"); d.innerHTML = h; return d.textContent; }).filter(t => t !== "") : [];
  for (const row of b.querySelectorAll(".tr")) {
    const rr = rel(row), lab = row.querySelector(".tl"), lr = rel(lab), fs = parseFloat(lab.style.fontSize);
    ctx.save(); rrect(ctx, rr.x, rr.y, rr.w, rr.h, 6); ctx.clip(); ctx.fillStyle = look.row; ctx.fillRect(rr.x, rr.y, rr.w, rr.h);
    ctx.fillStyle = TIER.rows[+lab.dataset.tl].c; ctx.fillRect(lr.x, lr.y, lr.w, lr.h); ctx.restore();
    lines(linesOf(lab.querySelector("span")), `900 ${fs}px ${TFONT}`, getComputedStyle(lab).color, lr, fs * 1.12);
  }
  const tn = parseFloat(getComputedStyle(b).getPropertyValue("--tn")) || 10;
  for (const t of tiles) {
    const r = rel(t), g = tierG[t.dataset.tid] || {}, img = imgs.get(t.dataset.tid);
    ctx.save(); rrect(ctx, r.x, r.y, r.w, r.h, 3); ctx.clip();
    if (img) { const iw = img.naturalWidth, ih = img.naturalHeight, q = Math.max(r.w / iw, r.h / ih), sw = r.w / q, sh = r.h / q; ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, r.x, r.y, r.w, r.h); }
    else {
      ctx.fillStyle = mixHex(bookColor(g.id || ""), "#140b06", .55); ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = "rgba(201,162,74,.75)"; ctx.lineWidth = 1; ctx.strokeRect(r.x + 3.5, r.y + 3.5, r.w - 7, r.h - 7);
      lines(wrapLines(g.zh || "?", r.w - 8, `700 ${tn}px ${TFONT}`, Math.max(2, Math.floor((r.w - 8) / (tn * 1.2)))).L, `700 ${tn}px ${TFONT}`, "#f1dc9a", r, tn * 1.2);
    }
    const n = img && t.querySelector(".tn");
    if (n) { const nr = rel(n), gr = ctx.createLinearGradient(0, nr.y, 0, nr.y + nr.h); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(.35, "rgba(0,0,0,.62)"); gr.addColorStop(1, "rgba(0,0,0,.85)");
      ctx.fillStyle = gr; ctx.fillRect(nr.x, nr.y, nr.w, nr.h); const L = linesOf(n); lines(L, `700 ${tn}px ${TFONT}`, "#fff", {x:nr.x, y:nr.y + nr.h - 3 - L.length * tn * 1.15, w:nr.w, h:L.length * tn * 1.15}, tn * 1.15); }
    ctx.restore();
  }
  const tt = b.querySelector(".tbt span");
  if (tt) {
    const r = rel(tt), fs = parseFloat(tt.parentElement.style.fontSize), cs = getComputedStyle(tt), pl = parseFloat(cs.paddingLeft) + (parseFloat(cs.borderLeftWidth) || 0), pt = parseFloat(cs.paddingTop) + (parseFloat(cs.borderTopWidth) || 0);
    if (s.tframe) { ctx.strokeStyle = look.ink; ctx.lineWidth = 2; rrect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 10); ctx.stroke(); }
    lines(linesOf(tt), `900 ${fs}px ${TFONT}`, look.ink, {x:r.x + pl, y:r.y + pt, w:r.w - pl * 2, h:r.h - pt * 2}, fs * 1.25, s.talign);
  }
  const f = b.querySelector(".tbf"), fr = rel(f);
  ctx.font = `400 11px ${TFONT}`; ctx.fillStyle = look.mute; ctx.textAlign = "right"; ctx.fillText(f.textContent, fr.x + fr.w - parseFloat(getComputedStyle(f).paddingRight), fr.y + fr.h - 8);
  return cv;
}
function refresh(){ try { refresh0(); } catch (e) { console.error(e); showErr((e && e.stack) || String(e)); } }
function refresh0(){
  if (!me) return;
  needBX(Object.keys(mine)); migrateMine();
  renderTabs(); setMode();
  if (view === "home") { renderShelf(); renderHome(); }
  else if (view === "friends") renderFriends();
  else if (view === "fshelf") renderFShelf();
  else if (view === "places") renderPlaces();
  else if (view === "tools") renderTools();
  else if (view === "tier") renderTier();
  else if (view === "browse") renderBrowse();
  else if (view === "meet") renderMeet();
  else renderList();
  if (ed.open && cur) renderCommBox(cur);
  if (ptD.open && PD && PD.mode === "v") ptPaint();
  syncShelf(); syncPub();
}
function route(){
  const h = location.hash.slice(1), was = view;
  if (h.startsWith("fs/")) { view = "fshelf"; try { FSU = decodeURIComponent(h.slice(3)); } catch (_) { FSU = ""; } }
  else view = h === "play" || h === "coll" ? lastSub[h] : VIEWS[h] && h !== "fshelf" ? h : "home";
  if (GROUP[view]) lastSub[GROUP[view]] = view;
  if (view === "friends" && was !== "friends") PG.feed = 0;   // 從別的分頁回到朋友，心得從第一頁開始
  $("#q").placeholder = view === "places" ? "搜尋地點或遊戲" : view === "friends" || view === "fshelf" ? "搜尋大家評過的遊戲" : view === "browse" ? "搜尋 BGG 前 2000 名" : view === "meet" ? "搜尋人、地點或遊戲" : "搜尋名稱、心得、地點";
  { const b = $("#brBtn"); if (b) { if (view === "browse") b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); } }
  $("#shelfBand").hidden = !me || view !== "home";
  document.body.dataset.view = view;
  if (me && (view === "tools" || view === "tier")) $("#view").innerHTML = "";
  if (me && view === "fshelf" && was !== "fshelf") window.scrollTo(0, 0);
  if (me && view === "browse" && was !== "browse") { brShown = BR_N; window.scrollTo(0, 0); }
  if (me && view !== "home" && view !== "friends" && view !== "places" && view !== "tools" && view !== "tier" && view !== "fshelf" && view !== "browse" && view !== "meet") buildList();
  if (me && view === "meet") { if (was !== "meet") { ptShown = PT_N; window.scrollTo(0, 0); } meetShell(); }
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
  // 機制常常十幾個：先列 8 個，其餘按「還有 N 個」再展開
  const chips = (lab, arr, max) => arr && arr.length ? `<p class="chips${max && arr.length > max + 1 ? " cut" : ""}"><b>${lab}</b>${arr.map((x, i) => `<i${max && i >= max ? ' class="cx"' : ""}>${esc(x)}</i>`).join("")}${max && arr.length > max + 1 ? `<button type="button" class="lnk" data-unfold>還有 ${arr.length - max} 個</button>` : ""}</p>` : "";
  const by = t.by || adderOf(id), nm = uid => esc(acctName(uid));
  const byLine = !by || (!shared[id] && !CATI[id]) ? "" : `${nm(by)} 新增` + (t.eby && t.eby !== by ? `・${nm(t.eby)} 最後修改` : t.eupd ? "・最後修改" : "") + (t.eupd ? `（${fmtT(t.eupd)}）` : "");
  const admin = me && isAdmin(me.uid);
  const btns = (canEditIntro && $("#introEdit").hidden ? '<button type="button" class="lnk" id="introEditBtn">編輯遊戲資料</button>' : "")
    + (admin && t.src === "bgg" && t.bggId ? (FORCED.has(t.bggId) ? '<button type="button" class="lnk ok" disabled>✓ 已登記重新抓資料</button>' : '<button type="button" class="lnk" id="introBggBtn">從 BGG 重新抓資料</button>') : "")
    // 朋友手動新增的遊戲：管理者找到 BGG 上的同一款就連過去（遊戲資料改用 BGG 的，大家的評分、記錄不動）
    + (admin && /^c-/.test(id) && (shared[id] || COMM[id]) ? (linkBid(id) ? '<button type="button" class="lnk" id="introLinkBtn">改連別款</button><button type="button" class="lnk" id="introUnlinkBtn">取消連結 BGG</button>' : '<button type="button" class="lnk" id="introLinkBtn">連到 BGG</button>') : "")
    + (shared[id] && admin ? '<button type="button" class="lnk" id="introDelBtn">刪除這款遊戲</button>' : "");
  const qa = t.src === "bgg" ? ASKED.get(t.bggId) : 0;    // 負的＝那次登記已經處理過了，還是沒資料
  const asked = !qa ? "" : qa < 0 ? `<span class="askd">已在 ${hhmm(-qa)} 請 BGG 補資料，但 BGG 上沒有這款的詳細資料。管理者可以按「從 BGG 重新抓資料」再試一次。</span>`
    : `<span class="askd">已在 ${hhmm(qa)} 請 BGG ${FORCED.has(t.bggId) ? "重新抓資料" : "補資料"}，還在排隊。通常 1–2 小時內會補上，補好會自動換上${admin ? `<a class="ghq" href="${QURL}" target="_blank" rel="noopener">到 GitHub 立刻補 ↗</a>` : ""}</span>`;
  // 來源：BGG 的遊戲看上面的 BGG 那格；自己新增的寫出是哪個帳號新增的
  const lkd = linkBid(id) && byLine ? `<span>${byLine}・已連到 BGG</span>` : "";
  const nob = admin && noBGG(id) && !linkBid(id) ? "・管理者找過了，BGG 上沒有" : "";
  const act = t.src === "bgg" && !btns && !asked && !lkd ? "" : `<p class="iact">${t.src === "custom" && byLine ? `<span>${byLine}${nob}</span>` : lkd}${asked}${btns}</p>`;
  // 簡介只有自己新增的遊戲才有（大家填的）；BGG 的英文介紹不放
  const ds = t.src === "custom" || (t.fix || []).includes("desc") ? (t.desc || "").trim() : "";
  const desc = ds ? `<p class="idesc">${esc(ds)}</p>` : "";
  $("#intro").innerHTML = `<div class="icv" style="--c:${bookColor(id)}">${face}</div><div class="ith"><h3>${esc(t.zh || "未命名")}</h3>${sub(t) ? `<p class="ien">${esc(sub(t))}</p>` : ""}</div>${f.length ? `<div class="facts">${f.join("")}</div>` : ""}${desc}${chips("類型", t.cats)}${chips("機制", t.mechs, 8)}${act}`;
}
let inCats = [], inMechs = [], inCover = "";
function paintIntroForm(){
  const chips = (all, sel, key) => all.map(x => `<button type="button" data-${key}="${esc(x)}" aria-pressed="${sel.includes(x)}">${esc(x)}</button>`).join("");
  const opts = (L, sel) => [...L, ...sel.filter(x => !L.includes(x))];
  $("#f-icats").innerHTML = chips(opts(PICK_CATS, inCats), inCats, "icat"); $("#f-imechs").innerHTML = chips(opts(PICK_MECHS, inMechs), inMechs, "imech");
  $("#f-icvrm").hidden = !inCover;
}
function readIntroForm(){
  const v = k => $("#f-"+k).value.trim(), t = curIntro;
  // 從 BGG 加進來的：只有中文名是大家填的；其他存一份 BGG 的資料，遊戲庫列表不用另外讀 BGG 檔就能顯示
  if (t.src === "bgg" && !amAdmin()) {
    const s = shared[cur], zh = s0(v("zh")) || "未命名";
    if (s) return Object.assign({}, s, {zh});     // 一般人只改中文名，其他（包括管理者固定的欄位）原樣存回去
    const b = bestsOf(t); return normMeta({zh, en:t.en, year:t.year, pmin:t.pmin, pmax:t.pmax, best:b[0], best2:b.length > 1 ? b[b.length - 1] : null, time:t.time, wt:t.wt, cover:t.cover, bggId:t.bggId, by:me.uid});
  }
  if (t.src === "bgg") {
    // 管理者：跟 BGG 不一樣的欄位就固定下來；清空或改回跟 BGG 一樣，就恢復跟著 BGG
    const m = normMeta({zh:v("zh"), en:t.en, year:v("year"), pmin:v("pmin"), pmax:v("pmax"), best:v("best"), best2:v("best2"), time:v("time"), wt:v("wt"), cats:inCats, mechs:inMechs, cover:inCover, desc:$("#f-idesc").value, bggId:t.bggId, by:me.uid});
    const B = bggBase(cur), same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null), sset = a => [...(a || [])].sort(), fix = [];
    for (const k of ["year", "pmin", "pmax", "time", "wt"]) { if (m[k] != null && !same(m[k], B[k])) fix.push(k); else m[k] = B[k] ?? null; }
    const fb = bestsOf(m);
    if (fb.length && !same(fb, B.bests)) fix.push("best", "best2"); else { m.best = B.bests[0] ?? null; m.best2 = B.bests.length > 1 ? B.bests[B.bests.length - 1] : null; }
    for (const k of ["cats", "mechs"]) { if (m[k].length && !same(sset(m[k]), sset(B[k]))) fix.push(k); else m[k] = []; }
    if (m.cover && m.cover !== (B.cover || "")) fix.push("cover"); else m.cover = B.cover || "";
    if (m.desc) fix.push("desc");
    if (linkBid(cur)) fix.push("bggId");      // 連到 BGG 的手動新增遊戲：連結一直鎖著，只有管理者能改
    m.fix = fix; return m;
  }
  return normMeta({zh:v("zh"), en:v("en"), year:v("year"), pmin:v("pmin"), pmax:v("pmax"), best:v("best"), best2:v("best2"), time:v("time"), wt:v("wt"), cats:inCats, mechs:inMechs, cover:inCover, desc:$("#f-idesc").value, bggId:curIntro.bggId, fix:curIntro.fix, by:me.uid}); }
function introChanged(){
  if (curIntro.src === "bgg" && amAdmin()) { const m = readIntroForm(); curIntro = Object.assign(bggView(cur, Object.assign({}, shared[cur] || {}, m)), {zh:m.zh}); }
  else curIntro = Object.assign({}, curIntro, curIntro.src === "bgg" ? {zh:$("#f-zh").value.trim()} : readIntroForm(), {by:me.uid});
  renderIntro();
}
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
function paintRate(){ const s = $("#f-rate"); s.style.setProperty("--p", (edRate||0)/5*100+"%"); s.setAttribute("aria-valuenow", edRate||0); $("#f-rv").textContent = edRate ? edRate.toFixed(1)+" 分" : "未評分"; paintZone(edRate); }
function paintZone(r){ const z = zoneOf(r); $("#f-rz").innerHTML = z ? `<i style="--c:${z[4]}"></i><b>${z[2]}</b>${z[3]}` : ""; }
// 評分旁的「評分標準」：小視窗列出每一區，目前的分數在哪一區會標出來
$("#f-rzb").addEventListener("click", () => { const d = $("#rzD"); $("#rzL").innerHTML = rzHTML(zoneOf(edRate)); d.showModal(); });
$("#rzD").addEventListener("click", e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
function paintTags(){ const extra = edTags.filter(t => !TAGS.includes(t)); $("#f-tags").innerHTML = [...TAGS, ...extra].map(t => `<button type="button" data-tag="${esc(t)}" aria-pressed="${edTags.includes(t)}">${esc(t)}</button>`).join(""); }
let edLog = [], edFirstE = {d:"", w:"", n:""};
// 一筆遊玩＝一場：日期、地點、紀錄，每一項都可以不填。
// 「哪裡玩得到」是「我的記錄」上面自己一個大標題，遊玩記錄的地點選單只列這款玩得到的地方：「哪裡玩得到」標的（x.p 指向 edAvail 那一筆，改名會跟著變），
// 加上標了已購買的我家、標了已購的朋友（edKnown 的那一筆）。記錄原本的地點不在裡面的話照樣列在「其他」；
// 不在選單裡的（帶自己的遊戲去桌遊店）選「＋ 其他地點」直接輸入（x.nw），不會加進「哪裡玩得到」
let edKnown = [];
const ME_HOME = {w:"home", n:"我"};
// 網站上的朋友（基本資料的名字）：選個人地點、「朋友有」都先列出來，不在裡面才自己輸入
const friendNames = () => [...new Set(Object.keys(profiles).filter(u => !(me && u === me.uid) && !REMOVED.has(u)).map(u => homeName(profiles[u].name)).filter(n => n && n !== "朋友" && n !== "我"))].sort((a, b) => a.localeCompare(b, "zh-Hant"));
function knownPlaces(){
  const m = new Map(), add = (x, wt, my) => { const n0 = (x.n || "").trim(); if (!n0) return; const n = x.w === "shop" ? shopCanon(n0) : n0, k = placeKey(x); const e = m.get(k) || {w:x.w || "", n, c:0}; e.c += wt; if (my) e.my = 1; m.set(k, e); };
  add(ME_HOME, 1e9);
  for (const g of Object.values(mine)) { for (const x of g.log || []) add(x, 1, 1); for (const x of g.avail || []) add(x, 0, 1); }
  for (const p of Object.values(PTS)) add(p, 0, 1);   // my＝自己記過的地點（其他是朋友去過的店、網站上的朋友）
  for (const sh of SHOPS.values()) add({w:"shop", n:sh.name}, 0);
  for (const n of friendNames()) add({w:"home", n}, 0);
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
// 不用另外標的玩得到：標了已購買就是我家，朋友標了已購也算（跟「哪裡玩得到」上面的「我有」「朋友裡誰有」一樣），回傳 edKnown 的位置
function ownPlaces(){
  const L = [...(ownVal() === "owned" ? [ME_HOME] : []), ...(cur ? ownersOf(cur) : []).map(homeName).filter(n => n && n !== "朋友" && n !== "我").map(n => ({w:"home", n}))];
  return [...new Set(L.map(y => { ensureKnown(y); return edKnown.findIndex(k => placeKey(k) === placeKey(y)); }).filter(i => i >= 0))];
}
function placeOpts(x){
  const sel = placeSel(x), o = (v, t) => `<option value="${v}"${sel === v ? " selected" : ""}>${esc(t)}</option>`;
  const av = edAvail.map((a, i) => [a, i]).filter(([a]) => a.n.trim()), ak = new Set(av.map(([a]) => placeKey(a)));
  const ow = ownPlaces().filter(i => !ak.has(placeKey(edKnown[i])));
  const L = [...ow.map(i => o("k" + i, placeText(edKnown[i]))), ...av.map(([a, i]) => o("a" + i, placeText(a)))];
  const ki = sel[0] === "k" ? +sel.slice(1) : -1, keep = ki >= 0 && !ow.includes(ki) && edKnown[ki] ? `<optgroup label="其他">${o(sel, placeText(edKnown[ki]))}</optgroup>` : "";
  return o("", "地點")
    + (L.length ? `<optgroup label="這款玩得到">${L.join("")}</optgroup>` : `<option disabled>先在上面標記哪裡玩得到</option>`)
    + keep + o("new", "＋ 其他地點…");
}
const rowOut = x => { const a = x.p ? (x.p.n.trim() ? {w:x.p.w, n:x.p.n.trim()} : {w:"", n:""}) : x.nw && !x.n.trim() ? {w:"", n:""} : {w:x.w, n:x.n.trim()}; return Object.assign({d:x.d}, a, x.f ? {f:1} : {}, (x.m || "").trim() ? {m:x.m.trim()} : {}, x.pt && PTS[x.pt] ? {pt:x.pt} : {}); };
const rowOf = k => k === "f" ? edFirstE : edLog[+k];
// 地點輸入框：iPhone 看到「名稱」「名字」會以為要填自己的姓名，在鍵盤上面跳「自動填寫聯絡人」（autocomplete=off 擋不掉），
// 所以提示文字不寫這些字，並用 type=search（不會自動填聯絡人）
const LPH = {shop:"哪一家店？", home:"誰家？例如：阿肯"};
const newPlaceHTML = x => x.nw ? `<span class="nwp"><span class="seg3" role="group" aria-label="地點類型">${Object.entries(WHERE).map(([k, t]) => `<button type="button" data-w="${k}" aria-pressed="${x.w === k}">${t}</button>`).join("")}</span><input class="ln" type="search" enterkeyhint="done" value="${esc(x.n)}" list="${x.w === "home" ? "dl-home" : "dl-shop"}" placeholder="${LPH[x.w] || LPH.shop}" aria-label="${LPH[x.w] || LPH.shop}" autocomplete="off" autocorrect="off" spellcheck="false"></span>` : "";
const memoOn = x => !!(x.mo || (x.m || "").trim());
// 屬於聚會的那筆：日期、地點、跟誰玩在聚會裡改，這裡只能改紀錄
const inPt = x => !!(x.pt && PTS[x.pt]);
const ptRowTop = x => { const w = (ptFind(x.pt) || PTS[x.pt]).who; return `<span class="ptrd">${esc(ptDate(x.d))}</span><button type="button" class="ptrl" data-pt="${esc(x.pt)}"><b>${esc(placeText(x) || "沒填地點")}</b><small>${esc(w.length ? "跟 " + whoTxt(w) : "聚會")} ›</small></button>`; };
/* 遊玩記錄直接標跟誰玩（v170）：選了人（x.wt，x.who）按「儲存」就變成一場聚會；同一天同一個地點已經有存過的聚會就加進那場，不另開一場。
   沒選過的只顯示：那天那場聚會的人，或從計分帶入的。x.wr＝特地拿掉的人，加進原有的聚會時才會從那場拿掉 */
let RW = null;   // 選人的名單，打開遊戲頁後第一次用到才算
const rwG = () => { if (!RW) { const GS = ptGroups(); RW = {GS, sug:whoSug(GS), lastWho:(GS.find(e => e.who.length) || {who:[]}).who}; } return RW; };
const rwPt = y => { const L = y.d ? Object.entries(PTS).filter(([, p]) => p.d === y.d && placeKey(p) === placeKey(y)).sort((a, b) => a[1].at - b[1].at) : []; return L.length ? L[0][0] : ""; };
function rwWho(x){ if (x.wt) return x.who; const e = ptOfRow(rowOut(x), rwG().GS); return e && (e.who.length || (e.p && e.p.wx)) ? whoUniq(e.who) : memoWho(x.m); }
function rwNote(x){ if (!x.wt || !x.who.length) return ""; const y = rowOut(x), id = rwPt(y); return `<p class="fine rwn">${id ? `按「儲存」會加進 ${esc([fmtD(y.d), placeText(y)].filter(Boolean).join(" "))} 那場聚會` : "按「儲存」會變成一場聚會"}</p>`; }
function rwIn(x){
  const L = rwWho(x), t = whoTxt(L);
  if (!x.wo) return `<button type="button" class="rwb${t ? " on" : ""}" data-rw aria-expanded="false">${t ? "跟 " + esc(t) : "＋ 跟誰玩"}</button>${rwNote(x)}`;
  return `<div class="rwx"><p class="pl">跟誰玩<small>${whoCnt(L)}</small><button type="button" class="lnk" data-rw aria-expanded="true">收起</button></p><div class="ptwp">${whoChips({who:L, sug:rwG().sug, lastWho:rwG().lastWho, all:x.wall})}</div><div class="spin ptin"><input class="rwi" maxlength="20" placeholder="其他人的名字" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="其他人的名字"><button type="button" class="btn ghost" data-rwa>加入</button></div></div>${rwNote(x)}`;
}
// 改了日期或地點，那天可能已經有聚會：更新每一筆的「跟誰玩」。正在輸入名字的那格不重畫，免得字和鍵盤不見
function paintRW(){ document.querySelectorAll("#logList .rw, #firstList .rw").forEach(b => { const x = rowOf(b.closest(".lr").dataset.i); if (x && !b.contains(document.activeElement)) b.innerHTML = rwIn(x); }); }
function rwClick(e, x, li){
  const b = li.querySelector(".rw"); if (!b || !b.contains(e.target)) return false;
  const t = e.target, paint = () => { b.innerHTML = rwIn(x); renderLogSum(); }, start = () => { if (!x.wt) { x.who = rwWho(x).map(w => ({...w})); x.wt = true; x.wr = []; } };
  if (t.closest("[data-rw]")) { rwType(x, li); x.wo = !x.wo; paint(); return true; }
  const w = t.closest("[data-ptw]"); if (w) { start(); const k = w.dataset.ptw, i = x.who.findIndex(y => whoKey(y) === k); if (i >= 0) { x.who.splice(i, 1); x.wr.push(k); } else { const y = rwG().sug.find(y => whoKey(y) === k); if (y) x.who.push({...y}); x.wr = x.wr.filter(z => z !== k); } paint(); return true; }
  if (t.closest("[data-ptall]")) { x.wall = true; paint(); return true; }
  if (t.closest("[data-ptlw]")) { start(); x.who = whoUniq(rwG().lastWho).map(y => ({...y})); paint(); return true; }
  if (t.closest("[data-rwa]")) { if (rwType(x, li)) paint(); const i = b.querySelector(".rwi"); if (i) { i.value = ""; i.focus(); } }
  return true;
}
// 輸入框裡打好、還沒按「加入」的名字
function rwType(x, li){
  const i = li.querySelector(".rwi"), v = i && i.value.trim(); if (!v) return 0; i.value = "";
  const L = rwWho(x).map(w => ({...w})), n = whoType(v, L); if (!n) return 0;
  if (!x.wt) { x.wt = true; x.wr = []; } x.who = L; const on = new Set(L.map(whoKey)); x.wr = x.wr.filter(k => !on.has(k)); return n;
}
// 存檔：選了人的那幾筆變成聚會（或加進那天那個地點原有的），那幾筆記上聚會編號。回傳要一起寫的聚會編號
function rwSave(L){
  const now = Date.now(), ids = new Set();
  for (const x of L) {
    if (!x.wt || inPt(x)) continue;
    const y = rowOut(x), auto = memoWho(x.m).length > 0, k = rwPt(y), p = k ? PTS[k] : null; if (!p && !x.who.length && !auto) continue;
    const id = k || now.toString(36) + ids.size.toString(36) + Math.random().toString(36).slice(2, 6).padEnd(4, "0"), rm = new Set(x.wr);
    const who = whoUniq([...(p ? p.who.filter(w => !rm.has(whoKey(w))) : []), ...x.who]);
    PTS[id] = normPt({...(p || {d:y.d, w:y.w, n:y.n, m:"", at:now, nw:{}}), who, upd:now, wx:!who.length && (auto || !!(p && p.wx))}); x.pt = id; ids.add(id);
  }
  return [...ids];
}
const rowHTML = (x, key, del) => `<li class="lr plr${inPt(x) ? " ptr" : ""}${del ? "" : " nodel"}${x.nw ? " nw" : ""}${memoOn(x) ? " mo" : ""}" data-i="${key}">${inPt(x) ? ptRowTop(x) : `<span class="ldw${x.d ? " has" : ""}"><input type="date" class="ld" value="${esc(x.d)}" aria-label="日期"><button type="button" class="clr" data-clr="d" aria-label="清除日期">×</button></span><select class="lp${placeOn(x) || x.nw ? " on" : ""}" aria-label="地點">${placeOpts(x)}</select>${newPlaceHTML(x)}<div class="rw">${rwIn(x)}</div>`}${del ? `<button type="button" class="lx" aria-label="刪除這筆">×</button>` : ""}${memoOn(x) ? `<textarea class="lm" rows="2" maxlength="${MEMO_MAX}" placeholder="分數、角色、這場的策略…（只有你看得到）" aria-label="這次的紀錄">${esc(x.m || "")}</textarea>` : `<button type="button" class="mb" data-memo aria-label="寫這次的紀錄（分數、角色、策略）">紀錄</button>`}</li>`;
function refreshPlaceSelects(){
  document.querySelectorAll("#logList .lp, #firstList .lp").forEach(s => { const x = rowOf(s.closest(".lr").dataset.i); if (!x || inPt(x)) return; s.innerHTML = placeOpts(x); s.classList.toggle("on", placeOn(x) || !!x.nw); });
  renderLogSum();
}
function renderLogSum(){
  const all0 = [...(firstOn() ? [edFirstE] : []), ...edLog].map(rowOut);
  const ds = all0.map(x => x.d).filter(Boolean).sort(), WM = new Map(), done = new Set(), GS = ptGroups();
  $("#histSum").innerHTML = ds.length ? `第一次 <b>${esc(fmtD(ds[0]))}</b>${ds.length > 1 && ds[ds.length - 1] !== ds[0] ? `・最近 <b>${esc(fmtD(ds[ds.length - 1]))}</b>` : ""}` : "";
  const raw = [...(firstOn() ? [edFirstE] : []), ...edLog];
  for (const [i, x] of all0.entries()) { const t = raw[i].wt && !inPt(raw[i]), p = t ? null : ptOfRow(x, GS); if (p && done.has(p)) continue; if (p) done.add(p); for (const w of t ? raw[i].who : p ? whoUniq(p.who) : memoWho(x.m)) { const k = whoKey(w), r = WM.get(k) || {name:whoName(w), n:0}; r.n++; WM.set(k, r); } }
  $("#withSum").innerHTML = WM.size ? "跟這些人玩過：" + nTxt([...WM.values()].sort(byN)) : "";
  const ws = placesFrom([{id:cur, log:log0(all0)}]).filter(p => p.name !== "沒填地點");
  $("#whereSum").innerHTML = ws.length ? "在這些地方玩過：" + ws.map(p => `<b>${esc(p.name)}</b>`).join("、") : "";
  paintRW();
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
    if (rwClick(e, x, li)) return;
    if (e.target.closest("[data-clr]")) { x.d = ""; li.querySelector(".ld").value = ""; li.querySelector(".ldw").classList.remove("has"); renderLogSum(); return; }
    const w = e.target.closest("[data-w]"); if (w) {
      x.w = w.dataset.w; li.querySelectorAll("[data-w]").forEach(b => b.setAttribute("aria-pressed", String(x.w === b.dataset.w)));
      const n = li.querySelector(".ln"); n.placeholder = LPH[x.w]; n.setAttribute("aria-label", LPH[x.w]); n.setAttribute("list", x.w === "home" ? "dl-home" : "dl-shop"); renderLogSum(); return;
    }
    if (e.target.closest(".lx")) { edLog.splice(+k, 1); rerender(); pwarn(); return; }
    if (e.target.closest("[data-memo]")) { x.mo = true; const n = document.createElement("template"); n.innerHTML = rowHTML(x, k, !li.classList.contains("nodel")); const nl = n.content.firstElementChild; li.replaceWith(nl); kbFocus(nl.querySelector(".lm"), nl); }
  });
  el.addEventListener("change", e => {
    const li = e.target.closest(".lr"); if (!li) return; const x = get(li.dataset.i);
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
    if (e.target.classList.contains("ld")) { x.d = e.target.value; e.target.parentElement.classList.toggle("has", !!e.target.value); paintRW(); }
    if (e.target.classList.contains("ln")) { x.n = e.target.value.slice(0, 40); renderLogSum(); }
    if (e.target.classList.contains("lm")) x.m = e.target.value.slice(0, MEMO_MAX);
  });
  // 名字按 Enter 是加入，不是存檔
  el.addEventListener("keydown", e => { if (!e.target.classList.contains("rwi") || e.key !== "Enter" || e.isComposing) return; e.preventDefault(); const li = e.target.closest(".lr"); li.querySelector("[data-rwa]").click(); });
}
let edAvail = [];
// 已購買就自動算「我有」，朋友標了已購的也列出來
function renderOwners(){
  const ow = cur ? ownersOf(cur) : [], me0 = ownVal() === "owned";
  $("#ownersSum").innerHTML = [me0 ? "<b>我有</b>（標了已購買）" : "", ow.length ? "朋友裡誰有：" + ow.map(n => `<b>${esc(n)}</b>`).join("、") + "（他們標了已購）" : ""].filter(Boolean).join("・");
  $("#ownersSum").hidden = !$("#ownersSum").innerHTML;
}
// 先列出目前知道的地點（你記過的、朋友公開的桌遊店），點一下就標「這裡有」；沒列到的再按「＋ 新增」輸入
// 名單很長，平常只露出 AVMIN 個：標記的一定在，不夠再補自己常去的；其他收在「還有 N 家」，點了才展開。
// 這次點過的（edShow）不會因為取消標記就突然不見
let edChips = [], edShow = new Set(), edMore = {};
const AVMIN = 3, AVMORE = {shop:"家", home:"位"};
function resetChips(){
  edChips = chipPlaces(); edMore = {}; edShow = new Set(edChips.map((y, i) => i).filter(i => availIdx(edChips[i]) >= 0));
  for (const w of Object.keys(AVMORE)) { let n = [...edShow].filter(i => edChips[i].w === w).length; edChips.forEach((y, i) => { if (n < AVMIN && y.w === w && y.my && !edShow.has(i)) { edShow.add(i); n++; } }); }
}
function chipPlaces(){
  const me0 = placeKey(ME_HOME), L = edKnown.filter(y => (y.w === "shop" || y.w === "home") && placeKey(y) !== me0).map(y => ({w:y.w, n:y.n, my:y.my}));
  for (const a of edAvail) if (a.n.trim() && !L.some(y => placeKey(y) === placeKey(a))) L.push({w:a.w, n:a.n.trim()});
  return L;
}
const availIdx = y => edAvail.findIndex(a => a.n.trim() && placeKey(a) === placeKey(y));
function renderChips(){
  const grp = (w, label) => {
    const L = edChips.map((y, i) => [y, i, availIdx(y) >= 0]).filter(([y]) => y.w === w), S = L.filter(([, i, on]) => on || edShow.has(i)), more = L.length - S.length;
    // 只剩一個沒露出來就直接列，不用為了它多一顆按鈕
    const V = edMore[w] || more < 2 ? L : S, bt = more < 2 ? "" : `<button type="button" class="avm" data-cm="${w}" aria-expanded="${!!edMore[w]}">${edMore[w] ? "收起 ▴" : `${S.length ? "還有" : "看全部"} ${more} ${AVMORE[w]} ▾`}</button>`;
    return L.length ? `<div class="avc"><p class="pl">${label}</p><div class="tp">${V.map(([y, i, on]) => `<button type="button" data-ci="${i}" aria-pressed="${on}">${esc(w === "home" ? homeName(y.n) : y.n)}</button>`).join("")}${bt}</div></div>` : "";
  };
  $("#availChips").innerHTML = grp("shop", "桌遊店") + grp("home", "朋友有");
}
// 從「哪裡玩得到」拿掉一筆：用到它的遊玩記錄保留原來的地點
function removeAvail(i){
  const gone = edAvail.splice(i, 1)[0];
  for (const x of [edFirstE, ...edLog]) if (x.p === gone) { x.p = null; x.w = gone.w; x.n = gone.n.trim(); ensureKnown(x); }
}
function renderAvail(){
  renderOwners(); renderChips();
  const typed = edAvail.map((x, i) => [x, i]).filter(([x]) => x.typed).reverse();   // 最新加的排最上面，緊接在「＋ 新增」下面
  $("#availList").innerHTML = typed.length ? typed.map(([x, i]) => `<li class="lr avl" data-i="${i}"><span class="seg3" role="group" aria-label="類型">${Object.entries(AVW).map(([k, t]) => `<button type="button" data-aw="${k}" aria-pressed="${x.w === k}">${t}</button>`).join("")}</span><input class="an" type="search" enterkeyhint="done" value="${esc(x.n)}" list="${x.w === "home" ? "dl-home" : "dl-shop"}" placeholder="${x.w === "home" ? "誰有？例如：阿肯" : "哪一家店？"}" aria-label="${x.w === "home" ? "誰有" : "哪一家店"}" autocomplete="off" autocorrect="off" spellcheck="false"><button type="button" class="lx" aria-label="刪除">×</button></li>`).join("")
    : edChips.length ? "" : '<li class="none">知道哪家桌遊店有、或哪個朋友有這款，按「＋ 新增」記在這裡。</li>';
}
// 按「＋ 新增」：輸入框出現在按鈕正下方（桌遊店名單很長，放在名單後面會在畫面外、看起來像沒反應），游標直接放進去。
// 已經有一格還沒填就用那格，不再多加；focus 要在 click 裡同步做，iPhone 才會跳出鍵盤
$("#availAdd").addEventListener("click", () => {
  const T = edAvail.filter(x => x.typed); let x = T.find(y => !y.n.trim());
  if (!x) { x = {w:(T.pop() || {}).w || "shop", n:"", typed:true}; edAvail.push(x); }
  renderAvail();
  const li = $(`#availList .lr[data-i="${edAvail.indexOf(x)}"]`); li.classList.add("in"); kbFocus(li.querySelector(".an"), $("#availAdd"));
});
// 鍵盤的「前往／換行」只收起鍵盤，不要把整張記錄存檔關掉
for (const q of ["#availList", "#logList", "#firstList"]) $(q).addEventListener("keydown", e => { if (e.target.matches(".an, .ln") && e.key === "Enter" && !e.isComposing) { e.preventDefault(); e.target.blur(); } });
$("#availChips").addEventListener("click", e => {
  const m = e.target.closest("[data-cm]"); if (m) { const w = m.dataset.cm; edMore[w] = !edMore[w]; renderChips(); $(`#availChips [data-cm="${w}"]`).focus({preventScroll:edMore[w]}); return; }
  const b = e.target.closest("[data-ci]"); if (!b) return; const y = edChips[+b.dataset.ci], i = availIdx(y); edShow.add(+b.dataset.ci);
  if (i >= 0) removeAvail(i); else edAvail.push({w:y.w, n:y.n});
  renderAvail(); refreshPlaceSelects(); pwarn();
});
$("#availList").addEventListener("click", e => {
  const li = e.target.closest(".lr"); if (!li) return; const i = +li.dataset.i;
  const w = e.target.closest("[data-aw]"); if (w) {
    const x = edAvail[i]; x.w = w.dataset.aw;
    li.querySelectorAll("[data-aw]").forEach(b => b.setAttribute("aria-pressed", String(x.w === b.dataset.aw)));
    const n = li.querySelector(".an"), ph = x.w === "home" ? "誰有？例如：阿肯" : "哪一家店？";
    n.placeholder = ph; n.setAttribute("aria-label", x.w === "home" ? "誰有" : "哪一家店"); n.setAttribute("list", x.w === "home" ? "dl-home" : "dl-shop"); refreshPlaceSelects(); return;
  }
  if (e.target.closest(".lx")) { removeAvail(i); renderAvail(); refreshPlaceSelects(); pwarn(); }
});
$("#availList").addEventListener("input", e => { const li = e.target.closest(".lr"); if (li && e.target.classList.contains("an")) { edAvail[+li.dataset.i].n = e.target.value.slice(0, 40); renderChips(); refreshPlaceSelects(); } });
function fillPlaceLists(){
  const shop = new Set(), home = new Set();
  for (const g of Object.values(mine)) for (const x of [...(g.log || []), ...(g.avail || [])]) if (x.n) (x.w === "home" ? home : shop).add(x.w === "home" ? x.n.replace(/家$/, "") : x.w === "shop" ? shopCanon(x.n) : x.n);
  for (const sh of SHOPS.values()) shop.add(sh.name);
  for (const n of friendNames()) home.add(n);
  $("#dl-shop").innerHTML = [...shop].map(n => `<option value="${esc(n)}">`).join("");
  $("#dl-home").innerHTML = [...home].map(n => `<option value="${esc(n)}">`).join("");
}
$("#logAdd").addEventListener("click", () => { edLog.unshift({d:"", w:"", n:"", p:null, nw:false}); renderLog(); pwarn(); });
bindRows($("#logList"), k => edLog[+k], () => renderLog());
bindRows($("#firstList"), () => edFirstE, () => { renderFirst(); renderLogSum(); });
// 你玩過這款嗎：還沒玩過 → 只有「加到想玩」；玩過了 → 問是不是第一次玩，再評分（可不評）和記遊玩，勾「想再玩」放進想再玩
const radioVal = n => (document.querySelector(`[name=${n}]:checked`) || {}).value || "";
const playedOn = () => radioVal("pl") === "yes", firstOn = () => playedOn() && radioVal("fp") === "first";
function sync(){ renderOwners(); const yes = playedOn();
  // 「想再玩」放在「第一次玩」下面；還沒玩過時「加到想玩」留在原位
  { const w = $(".wantr"), pf = $("#playedF"); if (yes && w.parentElement !== pf) pf.insertBefore(w, $("#playedF .rh")); else if (!yes && w.parentElement === pf) pf.after(w); }
  $("#playedF").hidden = !yes; $("#logS").hidden = !yes; $("#firstF").hidden = !firstOn(); $("#f-wantL").textContent = yes ? "想再玩" : "加到想玩";  const o = ownVal(); $("#ownF").hidden = o !== "owned"; $("#wishF").hidden = o !== "wish"; }
function renderCommBox(id){
  const c = COMM[id], others = c ? c.list.filter(r => r.uid !== me.uid) : [];
  $("#comm").innerHTML = `<div class="ch"><span class="big${c && c.n ? "" : " no"}">${c && c.n ? c.avg.toFixed(1) : "還沒有評分"}</span><p>${c ? `大家的評分 · ${c.n} 人評 · ${c.played} 人玩過 · ${c.want} 人想玩${c.again ? ` · ${c.again} 人想再玩` : ""}` : "朋友還沒評過這款，你可以當第一個。"}</p></div>${c && c.shops && c.shops.size ? `<p class="shops">朋友提到的桌遊店：${[...c.shops.values()].sort((a, b) => b.users.size - a.users.size || ((b.has && b.has.size) || 0) - ((a.has && a.has.size) || 0)).map(e => `<b>${esc(e.name)}</b>（${[e.has && e.has.size ? e.has.size + " 人說有" : "", e.users.size ? e.users.size + " 人在這裡玩過" : ""].filter(Boolean).join("・")}）`).join("、")}</p>` : ""}${others.length ? `<ul class="feed">${pgSlice("comm", others).map(r => feedItem(r, false)).join("")}</ul>${pgBar("comm", others.length)}` : ""}`;
}
function openEd(id, base){
  const g = base ? norm(base) : mine[id]; if (!g) return; cur = id; isNew = !!base; $("#edScore").hidden = false;
  curIntro = introFor(id) || {id, zh:g.zh, en:g.en, year:g.year, pmin:g.pmin, pmax:g.pmax, time:g.time, wt:g.wt, src:"custom", by:me.uid};
  canEditIntro = !!curIntro.src && okId(id);     // BGG 的遊戲只能改中文名；自己新增的都能改
  if (isNew && /^bgg-/.test(id) && !shared[id]) curIntro.zh = g.zh;   // 剛從 BGG 搜尋選的：中文名用搜尋時挑好的
  // 從 BGG 加進來的遊戲（和連到 BGG 的手動新增遊戲）：資料在分片裡，還沒讀過就讀
  const bb = bxBid(id);
  if (bb && !BX[id]) loadShard(bb).then(d => {
    if (!d) { if (!ASKED.has(bb)) checkQueued(id, bb); return; }
    BX[id] = bxOf(d, id, bb);
    if (cur === id && ed.open) { const zh = $("#introEdit").hidden ? null : $("#f-zh").value.trim(); curIntro = Object.assign(introFor(id) || curIntro, zh ? {zh} : {}); renderIntro(); }
  });
  $("#edT").textContent = isNew ? "加入我的記錄" : "遊戲";
  CORE.forEach(k => { $("#f-"+k).value = curIntro[k] ?? ""; }); $("#f-idesc").value = curIntro.desc || "";
  { const b = bestsOf(curIntro); $("#f-best").value = b[0] ?? ""; $("#f-best2").value = b.length > 1 ? b[b.length - 1] : ""; }
  inCats = [...(curIntro.cats || [])]; inMechs = [...(curIntro.mechs || [])]; inCover = curIntro.cover || "";
  { // 管理者改 BGG 遊戲時，每格的提示字寫 BGG 原本的值（清空就恢復用這個）
    const B = curIntro.src === "bgg" ? bggBase(id) : null, ph = (k, val) => { $("#f-" + k).placeholder = B ? (val != null && val !== "" ? "BGG：" + val : "BGG 沒有") : ""; };
    ph("year", B && B.year); ph("pmin", B && B.pmin); ph("pmax", B && B.pmax); ph("time", B && B.time); ph("wt", B && B.wt); ph("best", B && B.bests[0]); ph("best2", B && B.bests.length > 1 ? B.bests[B.bests.length - 1] : "");
    if (!B) { $("#f-pmin").placeholder = "最少"; $("#f-pmax").placeholder = "最多"; $("#f-best").placeholder = "從"; $("#f-best2").placeholder = "到"; }
    $("#f-idesc").value = curIntro.src === "bgg" ? ((curIntro.fix || []).includes("desc") ? (shared[id] && shared[id].desc) || "" : "") : $("#f-idesc").value;
  }
  $("#f-icvurl").value = inCover.startsWith("https://") ? inCover : ""; paintIntroForm();
  $("#introEdit").hidden = !(canEditIntro && isNew && !shared[id] && !CATI[id]);   // 剛從 BGG 搜尋加的、自己新增的：先打開讓你填中文名
  const fromBGG = curIntro.src === "bgg", adm = fromBGG && amAdmin(); $("#introMore").hidden = fromBGG && !adm; $("#f-enL").hidden = fromBGG;
  $("#introHint").textContent = adm ? "管理者可以改所有欄位：改過的會固定用你填的，每週 BGG 更新不會蓋掉；清空或改回跟 BGG 一樣（灰字），就恢復跟著 BGG" : fromBGG ? "中文名稱大家都可以改，其他資料每週從 BGG 更新" : "BGG 上沒有的遊戲，大家都可以補充和修改";
  ["note","price","bought","shop","budget"].forEach(k => { $("#f-"+k).value = g[k] ?? ""; }); paintBought();
  const L0 = g.log && g.log.length ? g.log.map(x => Object.assign({}, x)) : (g.last ? [{d:g.last, w:"", n:""}] : []), fe = L0.find(x => x.f);
  RW = null; edLog = L0.filter(x => !x.f); edFirstE = fe ? Object.assign({}, fe) : {d:g.first || today(), w:"", n:""};
  const pl0 = g.played ? "yes" : base ? "" : "no", fp0 = fe || g.first ? "first" : g.played ? "before" : "";
  document.querySelectorAll("[name=pl]").forEach(r => { r.checked = r.value === pl0; }); document.querySelectorAll("[name=fp]").forEach(r => { r.checked = r.value === fp0; });
  edAvail = (g.avail || []).map(x => Object.assign({}, x)); edKnown = knownPlaces();
  for (const x of [edFirstE, ...edLog]) {
    x.p = null; x.nw = false; if ((!x.w && !x.n) || inPt(x)) continue;
    const k = placeKey(x), a = edAvail.find(y => placeKey(y) === k);
    if (a) x.p = a; else ensureKnown(x);
  }
  resetChips();
  fillPlaceLists(); renderLog(); renderFirst(); renderAvail(); $("#pwarn").hidden = true;
  $("#f-prio").value = String(g.prio); $("#f-want").checked = g.want;
  document.querySelectorAll("[name=own]").forEach(r => { r.checked = r.value === g.own; });
  edRate = g.rating; edTags = [...g.tags]; edCover = (mine[id] && mine[id].cover) || ""; $("#f-cvurl").value = edCover.startsWith("https://") ? edCover : ""; paintCover(); paintRate(); paintTags(); sync(); PG.comm = 0; renderCommBox(id);
  gDelArm = false; gUnArm = false; delArm = false; const d = $("#edDel"); d.hidden = isNew; d.textContent = "刪除"; d.classList.remove("armed");
  edSnap = edState(); ed.showModal(); ed.scrollTop = 0;
}
// 遊戲頁現在填的內容；跟打開時（edSnap）不一樣就是有還沒存的修改
let edSnap = "";
const edState = () => JSON.stringify([[...$("#edF").querySelectorAll("input:not([type=file]):not(.ld):not(.ln):not(.an):not(.rwi),textarea:not(.lm)")].map(x => x.type === "checkbox" || x.type === "radio" ? x.checked : x.value), $("#f-bought").value, $("#f-prio").value, rowOut(edFirstE), edLog.map(rowOut), [edFirstE, ...edLog].map(x => x.wt ? x.who : 0), edAvail.map(x => [x.w, x.n]), edRate, edTags, edCover, inCats, inMechs, inCover]);
function openGame(id){ if (!mine[id] && canon(id) !== id) id = canon(id); if (mine[id]) return openEd(id); const m = introFor(id); if (m && okId(id)) openEd(id, {zh:m.zh, en:m.en, year:m.year, pmin:m.pmin, pmax:m.pmax, time:m.time, wt:m.wt, tags:[]}); }
let gDelArm = false, gUnArm = false;
$("#intro").addEventListener("click", async e => {
  const rb = e.target.closest("#introBggBtn");
  if (rb) {
    // 按下去馬上有反應：先變「登記中…」，成功後按鈕變成「✓ 已登記」，上面多一行說明；網路太慢就先當作已送出（連上網路後會自動送）
    const bid = curIntro.bggId; rb.disabled = true; rb.textContent = "登記中…";
    const r = await Promise.race([askBGG(bid, true).then(() => "ok", x => x), new Promise(res => setTimeout(() => res("slow"), 6000))]);
    if (r === "ok" || r === "slow") {
      FORCED.add(bid); PENDING.set(curIntro.id, bid); if (!pollT) pollT = setTimeout(pollPending, 60000);   // 重新抓好也會自動換上
      if (cur === curIntro.id) renderIntro();
      toast(r === "ok" ? "已登記，通常 1–2 小時內會換上；要馬上換可以按「到 GitHub 立刻補」" : "網路比較慢，連上網路後會自動登記");
    } else {
      console.error(r); ASKED.delete(bid); rb.disabled = false; rb.textContent = "登記失敗，再按一次";
      toast("登記失敗：" + ((r && r.code) || "請再試一次"));
    }
    return;
  }
  if (e.target.closest("#introLinkBtn")) { openLink(cur); return; }
  const ul = e.target.closest("#introUnlinkBtn");
  if (ul) {
    if (!gUnArm) { gUnArm = true; ul.textContent = "確定取消？會改回朋友填的資料"; return; }
    gUnArm = false; ul.disabled = true;
    try { const nm = cgName(cur); await setLink(cur, 0); toast(`「${nm}」已改回朋友填的資料`); }
    catch (x) { console.error(x); toast(gateWhy(x) + "，沒有取消成功，請再按一次"); renderIntro(); }
    return;
  }
  const del = e.target.closest("#introDelBtn");
  if (del) {
    if (!gDelArm) { gDelArm = true; del.textContent = "確定刪除？大家都看不到這款的介紹了"; return; }
    gDelArm = false; const id = cur;
    try { await api.commit([{t:"del", p:["games", id]}]); delete shared[id]; ed.close(); toast("已刪除這款遊戲的介紹"); refresh(); }
    catch (x) { console.error(x); toast("刪除失敗：" + ((x && x.code) || "")); }
  }
});
$("#intro").addEventListener("click", e => {
  const u = e.target.closest("[data-unfold]"); if (u) { u.parentElement.classList.remove("cut"); u.remove(); return; }
  if (e.target.closest("#introEditBtn")) { $("#introEdit").hidden = false; renderIntro(); $("#f-zh").focus(); } });
$("#introEdit").addEventListener("input", e => { if (e.target.id !== "f-icvurl") introChanged(); });
// 存檔前提醒會刪掉的東西：改回「還沒玩過」、或把「第一次玩」改成「之前就玩過」
function pwarn(){
  const msgs = [], w = $("#pwarn"), had = cur && mine[cur];
  if (had && had.played && radioVal("pl") === "no") msgs.push("改成「還沒玩過」存檔後，會刪掉你的評分、標籤、心得和遊玩記錄。");
  else if (playedOn() && !firstOn() && had && had.log && had.log.some(x => x.f && !inPt(x))) msgs.push("改成「之前就玩過」存檔後，會刪掉第一次玩的日期和地點。");
  w.textContent = msgs.join(" "); w.hidden = !w.textContent;
}
// 第一次玩的那筆屬於聚會時，改成「之前就玩過」只拿掉「第一次」，那筆移到下面其他場次（改回來再移上去）
function moveFirst(){
  if (!playedOn()) return;
  if (!firstOn()) { if (inPt(edFirstE)) { edLog.unshift(Object.assign(edFirstE, {f:0, wf:1})); edFirstE = {d:today(), w:"", n:"", p:null, nw:false}; renderLog(); } }
  else { const i = edLog.findIndex(x => x.wf); if (i >= 0) { edFirstE = edLog.splice(i, 1)[0]; edFirstE.wf = 0; renderLog(); } }
}
document.querySelectorAll("[name=pl],[name=fp]").forEach(r => r.addEventListener("change", () => { moveFirst(); if (r.name === "pl" && r.value === "yes" && !(cur && mine[cur] && mine[cur].played)) $("#f-want").checked = false; renderFirst(); renderLogSum(); sync(); pwarn(); }));
$("#f-want").addEventListener("change", () => { sync(); pwarn(); });
document.querySelectorAll("[name=own]").forEach(r => r.addEventListener("change", () => { sync(); refreshPlaceSelects(); }));   // 已購買會讓「我家」出現在地點選單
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
  if (editing) { meta = readIntroForm(); if (!$("#f-zh").value.trim()) { $("#f-zh").focus(); return; } if (meta.pmin != null && meta.pmax != null && meta.pmin > meta.pmax) [meta.pmin, meta.pmax] = [meta.pmax, meta.pmin]; t = curIntro.src === "bgg" ? Object.assign({}, curIntro, {zh:meta.zh}) : meta; }
  const zh = t.zh || "未命名";
  const old = isNew ? null : mine[cur], own = ownVal();
  const wantOn = $("#f-want").checked, played = playedOn(), fOn = firstOn();
  document.querySelectorAll("#edF .rwi").forEach(i => { const li = i.closest(".lr"), x = rowOf(li.dataset.i); if (x) rwType(x, li); });
  const pts = played && !loading() ? rwSave([...(fOn ? [edFirstE] : []), ...edLog]) : [];
  const log = played ? log0([...(fOn ? [Object.assign(rowOut(edFirstE), {f:1})] : []), ...edLog.map(rowOut)]).sort((a, b) => (b.d || "").localeCompare(a.d || "")) : [];
  const keepOld = old && !old.played;   // 沒玩過的舊記錄若本來有標籤、心得，原樣留著
  const o = norm({zh, en:t.en, year:t.year, pmin:t.pmin, pmax:t.pmax, time:t.time, wt:t.wt, tags:played ? edTags : keepOld ? old.tags : [], played, first:fOn ? edFirstE.d : "", last:played ? ((log.find(x => x.d) || {}).d || "") : "", log,
    want:wantOn, rating:played ? edRate : null, note:played ? v("note") : keepOld ? old.note : "", own, price:own === "owned" ? v("price") : "", bought:own === "owned" ? v("bought") : "", shop:own === "owned" ? v("shop") : "",
    budget:own === "wish" ? v("budget") : "", prio:$("#f-prio").value, avail:edAvail, added:old ? old.added : Date.now(), upd:Date.now(), cover:edCover});
  const id = cur; ed.close();
  put(id, o, meta, pts.map(k => ({t:"set", p:["users", me.uid, "games", PTK + k], data:PTS[k]}))).then(r => { if (r !== "ok") return; if (pts.length) toast(`「${zh}」已存，也記進聚會了`, "看聚會", () => { PTAB = "time"; PTF = null; location.hash = "meet"; }); else toast(`「${zh}」已存到雲端`); });
});
$("#edDel").addEventListener("click", () => {
  const d = $("#edDel"); if (!delArm) { delArm = true; d.textContent = "確定刪除？"; d.classList.add("armed"); return; }
  const id = cur, g = mine[id]; ed.close(); if (!g) return;
  remove(id).then(r => { if (r === "ok") toast(`已刪除「${g.zh}」`, "復原", () => put(id, g)); });
});

/* ---------- add ---------- */
// 遊戲庫＝BGG 上的遊戲（data/bgg-index.json，排名前 10000 名）＋大家自己新增的遊戲。
function libItems(){
  const m = new Map();
  for (const g of IDX || []) { const id = gidOf(g.id); m.set(id, {id, bggId:g.id, en:g.en, year:g.year, rank:g.rank, zs:g.zs, ne:g.ne, nz:g.nz}); }
  // 索引還沒載入，或排名在 10000 名以後的：舊代號的遊戲、大家加過的 BGG 遊戲、自己新增的遊戲
  for (const c of catalog) if (BGG[c.id] && !m.has(c.id)) m.set(c.id, {id:c.id, bggId:BGG[c.id][0], en:(BX[c.id] && BX[c.id].n) || c.en, year:BX[c.id] && BX[c.id].y, rank:(BX[c.id] && BX[c.id].k) || BGG[c.id][2] || 0});
  // 連到同一款 BGG 的（BGG 版本、另一款也連過去的手動新增遊戲）只列一個：搜尋 BGG 那款時對到的那個 ID
  for (const [id, g] of Object.entries(shared)) { const b = bidOf(id); if (!m.has(id) && !SAME[id] && (!b || !/^(c|bgg)-/.test(id) || gidOf(b) === id)) m.set(id, {id, bggId:b, en:g.en || "", year:g.year}); }
  // 朋友有記錄、但不在上面的（只剩朋友記錄、遊戲本身已被管理者刪掉的自訂／BGG 遊戲不列）
  for (const g of Object.values(COMM)) if (!m.has(g.id) && !/^(c|bgg)-/.test(g.id)) m.set(g.id, {id:g.id, bggId:bidOf(g.id), en:g.en || ""});
  for (const it of m.values()) {
    it.zh = (shared[it.id] && shared[it.id].zh) || (CATI[it.id] && CATI[it.id].zh) || (COMM[it.id] && COMM[it.id].zh) || zhPick(it.zs) || it.en;
    it.user = !it.bggId;                                         // 來源：BGG 上有的就是 BGG，其他是某個帳號自己新增的
  }
  return [...m.values()];
}
// ---------- 搜尋 BGG 上的遊戲 ----------
// 索引（data/bgg-index.json，排名前 10000 名）打開新增視窗時才載入；詳細資料依編號分在 data/bgg-d/NN.json，選了才讀那一片
let IDX = null, IDXload = null;
const SHARD = {};
// BGG 上很多遊戲只有簡體中文名：顯示時逐字轉成繁體，搜尋時兩邊都先轉繁體再比
const S2T = (() => { const p = "这這个個们們来來说說会會对對时時国國过過还還发發开開关關点點机機动動历歷么麼宝寶游遊戏戲电電纪紀号號斗鬥骑騎剑劍兽獸灵靈风風云雲黄黃钟鐘馆館乐樂联聯兰蘭尔爾维維万萬实實验驗门門问問间間闻聞阅閱马馬鸟鳥鱼魚龙龍车車东東长長张張见見页頁头頭买買卖賣读讀语語话話该該请請谁誰让讓认認记記设設许許论論识識证證红紅绿綠蓝藍纸紙织織级級给給经經结結绝絕统統线線练練组組终終罗羅岛島岁歲园園圆圓团團围圍图圖场場块塊声聲处處备備复復奖獎学學宁寧宫宮宽寬寻尋导導将將层層岭嶺币幣师師带帶帮幫广廣庆慶库庫应應庙廟废廢异異弃棄弹彈强強归歸当當录錄彻徹径徑从從态態怀懷总總恋戀恶惡悬懸惊驚惧懼惯慣战戰户戶扑撲执執扩擴扫掃扬揚扰擾抚撫抢搶护護报報担擔拟擬拥擁择擇挂掛挡擋挥揮损損换換据據掷擲摆擺摄攝摇搖无無旧舊显顯晋晉暂暫术術杀殺权權条條杨楊极極构構枪槍柜櫃标標栏欄树樹样樣桥橋档檔梦夢检檢楼樓欢歡欧歐气氣汇匯汉漢汤湯沟溝没沒泪淚泽澤洁潔浅淺测測济濟浓濃涂塗涛濤润潤涨漲渊淵渐漸渔漁湾灣湿濕满滿灭滅灯燈灾災炉爐炼煉烂爛热熱爱愛爷爺牵牽犹猶狱獄独獨猎獵猫貓献獻环環现現玛瑪画畫畅暢疗療疯瘋盐鹽监監盖蓋盘盤矿礦码碼砖磚确確礼禮祸禍离離种種积積称稱稳穩穷窮窃竊竞競笔筆笼籠筑築签簽简簡粮糧紧緊约約纯純纳納纵縱纹紋细細绍紹绕繞绘繪络絡继繼续續绳繩综綜缓緩编編缘緣缩縮网網罚罰习習职職肠腸肤膚胜勝脉脈脑腦脚腳脱脫脸臉舰艦艺藝节節苍蒼苏蘇荐薦荡蕩荣榮药藥获獲营營萨薩虑慮虚虛虫蟲补補装裝观觀规規视視览覽觉覺触觸计計订訂讨討训訓议議讯訊讲講访訪评評诉訴诗詩诚誠详詳误誤诸諸课課调調谈談谋謀谍諜谜謎谢謝谣謠谱譜财財败敗货貨质質贪貪贫貧购購贯貫贵貴费費贺賀贼賊资資赌賭赏賞赔賠赚賺赛賽赞贊赢贏赶趕跃躍践踐踪蹤轨軌转轉轮輪软軟轰轟轻輕载載较較辅輔辆輛辉輝输輸边邊达達迁遷迈邁运運进進远遠违違连連迟遲适適选選递遞逻邏遗遺邮郵邻鄰钢鋼钥鑰钱錢铁鐵铃鈴银銀锁鎖锅鍋锋鋒错錯锦錦键鍵镇鎮镜鏡闪閃闭閉闯闖闹鬧阁閣队隊阳陽阴陰阵陣阶階际際陆陸陈陳险險随隨隐隱难難雾霧须須顶頂项項顺順顾顧预預领領频頻题題颜顏额額飞飛饭飯饮飲饰飾驱驅驾駕骗騙鲁魯鲜鮮鸡雞鸣鳴鹰鷹麦麥齐齊齿齒龟龜义義亚亞伦倫侠俠仓倉优優伟偉传傳伤傷体體侦偵农農冲衝决決净淨凤鳳划劃刘劉则則刚剛创創别別剧劇劳勞势勢勋勳区區华華协協单單卢盧卫衛压壓厅廳县縣双雙变變叶葉吗嗎吴吳员員响響唤喚喷噴严嚴丧喪坛壇坚堅坝壩垒壘堕墮墙牆壮壯壳殼够夠夺奪奋奮妇婦妈媽娱娛婴嬰孙孫宠寵审審宪憲宾賓寿壽尸屍屿嶼岗崗峡峽巩鞏帅帥并並庄莊庐廬弯彎弥彌忆憶忧憂怜憐恳懇悦悅惩懲愿願抛拋拣揀挤擠挣掙捞撈捡撿搅攪携攜摊攤敌敵数數断斷旷曠昼晝晓曉杂雜杆桿杰傑枣棗枫楓柠檸栈棧栋棟桩樁椭橢歼殲残殘毁毀毕畢毙斃汹洶沦淪沧滄沪滬泼潑泻瀉洒灑浆漿浇澆浊濁涡渦涩澀渗滲温溫溃潰滞滯滤濾滥濫潜潛烛燭烟煙烦煩烧燒烫燙焕煥狮獅狰猙猪豬琼瓊疮瘡痒癢瘫癱皱皺盏盞盗盜睁睜矫矯矶磯础礎硕碩碍礙祷禱禅禪秃禿稣穌竖豎笃篤筛篩筹籌篮籃类類纠糾纤纖纬緯纱紗纲綱纷紛纽紐绅紳绑綁绒絨绢絹绣繡绩績绪緒绵綿绸綢缀綴缅緬缆纜缔締缠纏缴繳罢罷羁羈翘翹耸聳聂聶聋聾聪聰肃肅肾腎肿腫胀脹胆膽胁脅胶膠脐臍脓膿腊臘舆輿舱艙艳豔芜蕪芦蘆苇葦苹蘋茧繭荆荊荞蕎荤葷荧熒莱萊莲蓮莹瑩萤螢萧蕭蓟薊虏虜虽雖蚀蝕蚁蟻蚕蠶蛎蠣蛮蠻蛰蟄蜗蝸蝇蠅蝉蟬蝼螻衅釁衔銜衬襯袄襖袜襪袭襲裤褲觅覓誉譽誊謄讣訃讥譏讳諱讶訝讽諷诀訣诅詛诈詐诊診词詞译譯试試诞誕诡詭询詢诫誡诬誣诱誘诵誦诺諾谅諒谊誼谎謊谐諧谓謂谦謙谨謹贝貝贞貞负負贡貢责責贤賢账賬贩販贱賤贴貼贷貸贸貿贿賄赁賃赋賦赎贖赐賜赖賴赠贈赵趙趋趨踊踴轩軒辈輩辑輯辖轄辽遼逊遜邓鄧郑鄭酱醬酿釀释釋鉴鑒针針钉釘钓釣钩鉤钻鑽铅鉛铸鑄铺鋪链鏈销銷锄鋤锈鏽锐銳锡錫锤錘锻鍛镰鐮闰閏闲閒闷悶闸閘阀閥阔闊陇隴隶隸雏雛雳靂静靜韦韋韩韓顽頑顿頓颁頒颂頌颇頗颗顆颠顛飘飄饥饑饱飽饲飼饺餃饼餅馒饅驭馭驯馴驰馳驳駁驴驢驶駛驹駒驻駐驼駝骂罵骄驕骆駱骇駭骚騷骤驟鲸鯨鸦鴉鸭鴨鸽鴿鹅鵝鹏鵬鹤鶴与與乱亂争爭亲親圣聖尽盡庞龐灿燦烬燼铠鎧魇魘镖鏢业業奥奧丝絲乡鄉冈岡岚嵐迹跡虾蝦赃贓浒滸峦巒尘塵粤粵炽熾烁爍筝箏拦攔揽攬栖棲涌湧狞獰珑瓏窝窩窥窺篱籬胧朧艰艱荫蔭莺鶯蔷薔蛊蠱蜡蠟袅裊谒謁谴譴赈賑赘贅轿轎辐輻辗輾辙轍辞辭钝鈍钞鈔钧鈞钮鈕钳鉗铜銅铭銘铲鏟锣鑼镀鍍镶鑲闺閨阎閻阐闡霁霽韧韌韵韻颈頸颖穎饪飪馅餡骏駿髅髏鲨鯊鳄鱷鸥鷗鸾鸞鹦鸚鹉鵡龛龕军軍击擊帐帳帜幟儿兒兴興养養冻凍凉涼减減凯凱剂劑劝勸办辦务務劲勁励勵医醫却卻厉厲厨廚参參叹嘆吓嚇听聽启啟坏壞坟墳夸誇娇嬌寝寢岂豈帘簾产產洼窪滩灘滨濱潇瀟瑶瑤瓮甕砚硯谬謬蹒蹣轶軼辕轅鸿鴻龄齡怼懟愤憤懒懶拨撥拧擰搂摟敛斂涤滌渍漬犷獷狈狽猕獼玮瑋畴疇皑皚缤繽", m = new Map(); for (let i = 0; i < p.length; i += 2) m.set(p[i], p[i + 1]); return m; })();
const toTrad = s => String(s || "").replace(/[\u4e00-\u9fff]/g, c => S2T.get(c) || c);
const normQ = s => toTrad(s).toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
function loadIndex(){
  if (IDX || IDXload) return IDXload;
  IDXload = fetch("data/bgg-index.json").then(r => r.ok ? r.json() : null).then(d => {
    IDX = (d && d.games || []).map(r => ({id:r[0], en:r[1], year:r[2], rank:r[3], zs:r[4] || "", ne:normQ(r[1]), nz:normQ(r[4] || "")}));
    if (add.open) renderAdd();
    paintCG(); if (lkD.open && LK && !LK.bid) paintLKRes();
    if (me && view === "browse") paintBrowse();     // 逛遊戲：讀到索引後補上分片裡沒有的中文名，搜尋也比對其他中文名（簡體、別名）
  }).catch(() => { IDXload = null; });
  return IDXload;
}
// 一片分片（00–63）：讀過的記住；逛遊戲頁一次讀全部 64 片
const shardN = n => { n = String(n).padStart(2, "0"); return SHARD[n] = SHARD[n] || fetch(`data/bgg-d/${n}.json`, {cache:"no-cache"}).then(r => r.ok ? r.json() : null).catch(() => null); };
function loadShard(bid){
  return shardN(bid % 64).then(d => (d && d.games && d.games[String(bid)]) || null);
}
// 請 BGG 補資料：登記到 Firestore 的 bggq，GitHub Actions 排程每 10 分鐘抓一次（瀏覽器不能直接跟 BGG 拿資料）
// 但 GitHub 的排程常常被延後，實際上大約 1–2 小時才跑一次，所以畫面上寫 1–2 小時；管理者可以用 QURL 到 GitHub 按 Run workflow 立刻跑
const QURL = "https://github.com/owennn-yut/boardgame/actions/workflows/bgg-queue.yml";
// 已經有人登記過、還在排隊的就不再登記，時間維持第一次登記的那一刻；管理者按「從 BGG 重新抓資料」才會用新的時間再登記一次
const ASKED = new Map(), FORCED = new Set();       // BGG 編號 → 登記時間；FORCED＝管理者這次按了重新抓
async function askBGG(bid, force){
  if (!force) {
    try { const q = await api.get("bggq", String(bid)); if (q && q.at) { ASKED.set(bid, q.at); return; } } catch (_) {}
  }
  const at = Date.now(); ASKED.set(bid, at);
  return api.commit([{t:"set", p:["bggq", String(bid)], data:{at}}]);
}
// 打開一款還沒有 BGG 資料的遊戲：登記補資料（已經登記過就沿用原本的時間）；那次登記已經處理過的話，重讀一次最新的分片，
// 有資料就直接顯示，還是沒有才說 BGG 上沒有
async function checkQueued(id, b){
  try {
    const [, q] = await Promise.all([askBGG(b), loadQDone()]);
    if ((q[String(b)] || 0) >= (ASKED.get(b) || Infinity)) {
      const n = String(b % 64).padStart(2, "0"); delete SHARD[n];
      const d = await loadShard(b);
      if (d) { BX[id] = bxOf(d, id, b); ASKED.delete(b); }
      else ASKED.set(b, -ASKED.get(b));
    } else watchPending(id, b);
  } catch (e) { console.error(e); }
  if (cur === id && ed.open) { curIntro = Object.assign(introFor(id) || curIntro, $("#introEdit").hidden ? {} : {zh:$("#f-zh").value.trim()}); renderIntro(); }
}
// 等 BGG 補資料的遊戲（遊戲 ID → BGG 編號）：網站開著時每分鐘看一次補好了沒，補好就直接換上，不用重開網站
const PENDING = new Map();
let pollT = 0;
function watchPending(id, bid){
  if (BX[id] && BX[id].p) return;
  PENDING.set(id, bid); if (!pollT) pollT = setTimeout(pollPending, 60000);
}
async function pollPending(){
  pollT = 0; if (!PENDING.size) return;
  if (document.visibilityState === "visible") {
    let q = {}; try { q = await fetch("data/bgg-queue.json", {cache:"no-cache"}).then(r => r.ok ? r.json() : {}); } catch (_) {}
    QDONE = Promise.resolve(q);
    const got = [];
    for (const [id, bid] of [...PENDING]) {
      const done = q[String(bid)] || 0, at = Math.abs(ASKED.get(bid) || 0);
      if (!done || (at && done < at)) continue;                       // 還沒做到這次登記
      delete SHARD[String(bid % 64).padStart(2, "0")];
      const d = await loadShard(bid); PENDING.delete(id);
      if (d) { const x = bxOf(d, id, bid); BX[id] = x; BXC[id] = x; ASKED.delete(bid); got.push(id); }
      else if (ASKED.has(bid)) ASKED.set(bid, -at);                  // 做完了還是沒有：BGG 上沒有這款的資料
    }
    if (got.length) {
      try { localStorage.setItem("bggx.v1", JSON.stringify(BXC)); } catch (_) {}
      refresh();
      if (ed.open && got.includes(cur)) { curIntro = Object.assign(introFor(cur) || curIntro, $("#introEdit").hidden ? {} : {zh:$("#f-zh").value.trim()}); renderIntro(); }
      const nm = id => (introFor(id) || {}).zh || "遊戲";
      toast(got.length === 1 ? `「${nm(got[0])}」的 BGG 資料補好了` : `${got.length} 款遊戲的 BGG 資料補好了`);
    }
  }
  if (PENDING.size) pollT = setTimeout(pollPending, 60000);
}
// 切回網站時馬上看一次
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && PENDING.size) { clearTimeout(pollT); pollPending(); } });
// 補資料的工作做完的會記在 data/bgg-queue.json（編號 → 處理的是哪一次登記）：做完了還是沒資料，就是 BGG 上沒有
let QDONE = null;
const loadQDone = () => QDONE || (QDONE = fetch("data/bgg-queue.json", {cache:"no-cache"}).then(r => r.ok ? r.json() : {}).catch(() => ({})));
const hhmm = ms => { const d = new Date(ms), t = d.getHours() + ":" + String(d.getMinutes()).padStart(2, "0");
  return new Date().toDateString() === d.toDateString() ? t : `${d.getMonth() + 1}/${d.getDate()} ${t}`; };
const isCJK = s => /[\u4e00-\u9fff]/.test(s);
const subseq = (q, s) => { let i = 0; for (const c of s) if (c === q[i]) i++; return i === q.length; };
const zhPick = zs => { const L = zs ? zs.split("|") : []; return L.find(v => toTrad(v) === v) || toTrad(L[0] || ""); };   // 有繁體名用繁體，只有簡體就轉成繁體
// 搜尋結果的縮圖：前 2000 名的詳細資料裡有，讀完那幾片再重畫一次（讀過的會記住）
const THUMB = {};
function wantThumbs(ids){
  const need = ids.filter(id => !(id in THUMB)); if (!need.length) return;
  need.forEach(id => { THUMB[id] = ""; });
  Promise.all(need.map(id => loadShard(id).then(d => { if (d && d.img) THUMB[id] = d.img; return !!(d && d.img); })))
    .then(got => { if (!got.some(Boolean)) return; if (add.open) renderAdd(); if (view === "tier" && !TD) renderTier(); if (lkD.open && LK && !LK.bid) paintLKRes(); if ($("#ioD").open) ioThumbs(); });
}
async function pickBGG(bid){
  const id = gidOf(bid); add.close();
  if (mine[id] || shared[id] || CATI[id]) return openGame(id);
  const row = (IDX || []).find(g => g.id === bid) || {}, d = await loadShard(bid), hint = LINK && LINK.bid === bid ? LINK.name : "";
  if (d) { const {d:_, ...x} = d; BX[id] = x; }
  else { BX[id] = {n:row.en || hint || "BGG #" + bid, y:row.year, k:row.rank}; askBGG(bid).catch(() => {}); watchPending(id, bid); }   // 排名 2000 名以後的先只有名字、年份、排名，同時請 BGG 補資料
  // 貼連結或編號加進來的：剛剛搜不到的中文名就是大家叫它的名字，先填進中文名（存檔後朋友搜這個名字就找得到）
  const viaLink = !!(LINK && LINK.bid === bid), mq = viaLink ? missQ() : "";
  if (mq) setMiss("");
  if (viaLink) { setGQW(""); setPGW(""); }
  const zh = mq || (d && d.z) || zhPick(row.zs) || (d && d.n) || row.en || hint || "";
  openEd(id, {zh, en:(d && d.n) || row.en || hint || "", tags:[]});
}
// 沒打字：只列朋友評過分的遊戲（評的人多的先）；有打字：搜尋全部（BGG 前 10000 名＋大家自己新增的），名字對得越準的越前面，再來是朋友評過的、BGG 排名
const LIB_N = 50;
function libMatches(){ return libMatch($("#a-q").value.trim()); }
// 名字對得多準：0 開頭或包含、1 英文名中間有、2 中文字照順序都有、-1 不符合
function libFit(it, q, cj){
  if (!q) return 0;
  const nzh = it.zh !== it.en ? normQ(it.zh) : "", ne = it.ne ?? normQ(it.en), nz = it.nz ?? "";   // 中文名常常很短，有包含就算對得準
  return ne.startsWith(q) || (nzh && nzh.includes(q)) || nz.includes(q) ? 0 : ne.includes(q) ? 1 : cj && ((nzh && subseq(q, nzh)) || (nz && subseq(q, nz))) ? 2 : -1;
}
function libMatch(raw){
  const q = normQ(raw), cj = isCJK(q), fit = it => libFit(it, q, cj);
  const rated = id => (COMM[id] && COMM[id].n) || 0, L = [];
  for (const it of libItems()) { if (mine[it.id] || (!q && !rated(it.id))) continue; const f = fit(it); if (f >= 0) { it.fit = f; L.push(it); } }
  return L.sort((a, b) => a.fit - b.fit || (rated(b.id) > 0) - (rated(a.id) > 0) || rated(b.id) - rated(a.id) || ((COMM[b.id] && COMM[b.id].avg) || 0) - ((COMM[a.id] && COMM[a.id].avg) || 0) || (a.rank || 1e9) - (b.rank || 1e9));
}
function libRow(it, q){
  const sh = shared[it.id], lk = linkBid(it.id), cv = (sh && !lk && sh.cover) || bxCover(it.id) || THUMB[it.bggId] || (sh && sh.cover) || "";
  // 是靠別的中文名對到的（例如《星球大戰：叛亂》又叫「起義軍」），就把那個名字也列出來
  const aka = q && isCJK(q) && it.zs ? it.zs.split("|").map(toTrad).find(v => v !== it.zh && (normQ(v).includes(q) || subseq(q, normQ(v)))) : "";
  const meta = introFor(it.id) || {};
  const info = [aka ? `又名「${aka}」` : "", it.en && it.en !== it.zh ? it.en : "", it.year || meta.year || "", players(meta),
    !it.user && it.rank ? "BGG 第 " + it.rank.toLocaleString("en-US") + " 名" : "",
    commLine(it.id)].filter(Boolean).join(" · ");
  return `<li><button type="button" data-pick="${esc(it.id)}"${it.bggId ? ` data-bgg="${it.bggId}"` : ""}>${coverHTML({id:it.id, zh:it.zh, cover:cv}, "sm")}<span><b>${esc(it.zh)}</b><small>${esc(info)}</small></span>${it.user ? (adderOf(it.id) ? `<em class="src u">${esc(acctName(adderOf(it.id)))}</em>` : "") : '<em class="src">BGG</em>'}</button></li>`;
}
// 貼 BGG 連結：boardgamegeek.com/boardgame/482386/orapa-street-221b → 編號 482386、暫用的英文名「Orapa Street 221b」
// 從 Google 結果複製的連結可能是 google.com/url?q=https%3A%2F%2Fboardgamegeek.com…，先解開再找
const bggLink = s => { s = String(s || ""); try { s = decodeURIComponent(s); } catch (_) {}
  const m = s.match(/boardgamegeek\.com\/(?:boardgame|boardgameexpansion|thing)\/(\d{1,8})(?:\/([\w-]+))?/i);
  return m ? {bid:+m[1], url:"https://" + m[0], name:(m[2] || "").split("-").filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(" ")} : null; };
// 只打數字（3–7 位）：也當成 BGG 編號列出那一款（1830 這種數字遊戲名一樣照常搜尋，編號那款列在最後）
const bggNum = s => /^#?\d{3,7}$/.test(String(s || "").trim()) ? +String(s).trim().replace("#", "") : 0;
// BGG 其他種類的網頁（版本頁 boardgameversion/412048/chinese-edition、圖片、討論…）：網址裡的數字不是遊戲編號，不能直接用。
// 網頁沒辦法直接問 BGG 這個版本屬於哪款（要伺服器和 token），所以請使用者在那頁點最上面的遊戲名稱，進遊戲頁再複製網址
const BGGKIND = {boardgameversion:"版本頁（例如中文版）", image:"圖片頁", video:"影片頁", thread:"討論頁", article:"討論頁", geeklist:"清單頁", file:"檔案頁", boardgamepublisher:"出版社頁", boardgamedesigner:"設計師頁", boardgameartist:"美術頁", boardgamefamily:"系列頁", market:"市集頁"};
const bggOther = s => { s = String(s || ""); try { s = decodeURIComponent(s); } catch (_) {}
  const m = s.match(/boardgamegeek\.com\/([a-z]+)\/(\d{1,9})(?:\/([\w-]+))?/i);
  return m && !/^(boardgame|boardgameexpansion|thing)$/i.test(m[1]) ? {kind:BGGKIND[m[1].toLowerCase()] || "其他網頁", ver:/^boardgameversion$/i.test(m[1]) ? +m[2] : 0, url:`https://boardgamegeek.com/${m[1]}/${m[2]}${m[3] ? "/" + m[3] : ""}`} : null; };
// st：版本頁的狀態。ask＝剛請 BGG 查（還沒查好）、none＝BGG 查不到屬於哪款、""＝其他種類的網頁
function otherHTML(o){
  // BGG 公開的資料介面沒辦法用版本編號查是哪一款（2026-12 試過，回傳空的），所以只能請使用者點進遊戲頁
  const msg = o.ver ? "版本頁的數字不是遊戲編號，網站查不到它屬於哪一款。" : "網址裡的數字不是遊戲編號。";
  return `<li class="gq bgo"><p><b>這是 BGG 的${esc(o.kind)}，不是遊戲頁</b></p><small>${msg}請打開那一頁，點最上面的遊戲名稱進到遊戲頁，再複製網址回來貼上。</small><div class="gqa"><a href="${esc(o.url)}" target="_blank" rel="noopener" data-pg>打開這個網頁 ↗</a></div></li>`;
}
try { localStorage.removeItem("verPend"); } catch (_) {}   // v136 試做「版本頁自動換成遊戲」留下的
// BGG 前 10000 名以外、或只有台灣譯名的遊戲搜不到：開 Google 找 BGG 那一頁，複製網址回來貼（不用 API 金鑰）
// 搜「遊戲名稱 bgg」（使用者給的做法）：Google 會把 BGG 那頁和編號找出來。不用 site:boardgamegeek.com，BGG 網頁上通常沒有中文名，加 site: 常常整個找不到
const gURL = q => "https://www.google.com/search?q=" + encodeURIComponent(q + " bgg");
// 搜不到的中文名先記 30 分鐘：之後貼 BGG 連結加進來時，先填成中文名
const MISSK = "addMiss";
function setMiss(q){ try { if (q) localStorage.setItem(MISSK, JSON.stringify({q, t:Date.now()})); else localStorage.removeItem(MISSK); } catch (_) {} }
function missQ(){ try { const m = JSON.parse(localStorage.getItem(MISSK) || "null"); return m && m.q && isCJK(m.q) && Date.now() - m.t < 1800000 ? m.q : ""; } catch (_) { return ""; } }
let LINK = null;
function linkRows(lk){
  const id = gidOf(lk.bid), it = libItems().find(x => x.bggId === lk.bid) || {id, bggId:lk.bid, en:lk.name || "BGG #" + lk.bid, zh:lk.name || "BGG #" + lk.bid};
  const known = !!(IDX && IDX.some(g => g.id === lk.bid)) || shared[id] || CATI[id], mq = missQ();
  if (mine[id]) return `<li><button type="button" data-open="${esc(id)}">${coverHTML(all().find(g => g.id === id) || {id, zh:it.zh}, "sm")}<span><b>${esc(mine[id].zh)}</b><small>${esc(it.en)}</small></span><em class="have">已在記錄裡</em></button></li>`;
  const isNew = !shared[id] && !CATI[id] && !COMM[id];
  return libRow(it, "") + (known ? "" : '<li class="none">搜尋找不到這款（BGG 排名 10000 名以後，或太新還沒排名）。選了就會加進遊戲庫，同時請 BGG 補資料，通常 1–2 小時內就會補上封面和人數這些資料。</li>')
    + (isNew && mq ? `<li class="none zhm">中文名會先填你剛剛搜尋的「${esc(mq)}」，可以再改。存檔後朋友搜「${esc(mq)}」也找得到。</li>` : "");
}
function renderLink(lk){
  LINK = lk; $("#addCustom").hidden = false;
  $("#a-hd").textContent = "BGG 連結";
  $("#addCustom").innerHTML = "<b>不是這款？</b>自己新增一款遊戲";
  $("#a-res").innerHTML = linkRows(lk);
}
// 搜不到時的「用 Google 找」：開 Google 搜尋分頁，回來把 BGG 網址貼在搜尋框
function gqCard(raw, none){
  return `<li class="gq">${none ? "<p>沒有符合的遊戲。搜尋只找得到 BGG 前 10000 名和大家加過的遊戲，其他的用 Google 找 BGG 網頁。</p>" : "<p>沒有你要的那款？</p>"}<div class="gqb"><a href="${esc(gURL(raw))}" target="_blank" rel="noopener" data-gq="${esc(raw)}"><i class="gg" aria-hidden="true">G</i><span>用 Google 找 ↗</span></a></div><small>在 Google 點進 BGG 的遊戲網頁、複製網址，回來長按搜尋框貼上，就會列出那一款。</small>${none ? `<button type="button" class="mk" data-custom><b>BGG 上也沒有？</b>自己新增「${esc(raw)}」</button>` : ""}</li>`;
}
// 按了「用 Google 找」之後：搜尋框清空，提示字改成「在這裡貼上 BGG 網址」，用 iPhone 平常的長按貼上，貼了就列出那一款
// 不用 navigator.clipboard.readText：iPhone 的網頁一定會多跳一個「貼上」泡泡（網站跳不過），使用者覺得多此一舉，剪貼簿不是 BGG 網址時也像沒反應（v129 拿掉）
// 等貼網址的狀態記 30 分鐘（iPhone 切回來網站可能重新載入，重開「新增遊戲」還是這個畫面）；貼好加入、或按「回到搜尋」就結束
const QPH = "中文、英文，或貼 BGG 連結", GQK = "addGQ";
let GQW = "";
// 等貼網址的狀態：GQW＝按了 Google 的搜尋字；PGW＝按了「打開這個網頁」的 BGG 版本頁／圖片頁網址（點進遊戲頁再回來貼）
let PGW = ""; const PGK = "addPG";
function waitUI(){ const w = !!(GQW || PGW); $("#a-q").placeholder = w ? "在這裡貼上 BGG 網址" : QPH; add.classList.toggle("gqw", w); }
function keepW(k, v){ try { if (v) localStorage.setItem(k, JSON.stringify({q:v, t:Date.now()})); else localStorage.removeItem(k); } catch (_) {} }
function setGQW(q){ GQW = q; keepW(GQK, q); waitUI(); }
function setPGW(u){ PGW = u; keepW(PGK, u); waitUI(); }
function wStored(k){ try { const m = JSON.parse(localStorage.getItem(k) || "null"); return m && m.q && Date.now() - m.t < 1800000 ? m.q : ""; } catch (_) { return ""; } }
const gqStored = () => wStored(GQK);
const BADURL = '<li class="none bad">這不是 BGG 遊戲網頁的網址。請點進 BGG 的遊戲網頁，複製最上面的網址（裡面有 boardgamegeek.com/boardgame/ 和一串數字）。</li>';
function pgWait(u){
  return `<li class="gq gqw"><p><b>從 BGG 回來後</b></p><ol><li>點那一頁最上面的遊戲名稱，進到遊戲頁</li><li>複製遊戲頁的網址</li><li>長按上面的搜尋框，選「貼上」</li></ol><div class="gqa"><a href="${esc(u)}" target="_blank" rel="noopener">再打開一次那一頁 ↗</a><button type="button" data-pgback>取消</button></div></li>`;
}
function gqWait(q){
  return `<li class="gq gqw"><p><b>從 Google 回來後</b></p><ol><li>在 BGG 的遊戲網頁複製網址</li><li>長按上面的搜尋框，選「貼上」</li></ol><small>貼上就會列出那一款。也可以打網址裡 /boardgame/ 後面的數字（BGG 編號）。</small><div class="gqa"><a href="${esc(gURL(q))}" target="_blank" rel="noopener" data-gq="${esc(q)}">再開一次 Google ↗</a><button type="button" data-gqback>回到「${esc(q)}」的搜尋</button></div></li>`;
}
function renderAdd(){
  $("#addBr").hidden = $("#addIo").hidden = true;
  const lk = bggLink($("#a-q").value); if (lk) return renderLink(lk);
  LINK = null;
  const raw = $("#a-q").value.trim();
  // 等貼 BGG 網址：搜尋框空的、或貼了不是 BGG 遊戲頁的網址
  const ob = bggOther(raw), badUrl = !ob && /^https?:\/\/|^www\./i.test(raw);
  if (ob || badUrl || ((GQW || PGW) && !raw)) {
    $("#addCustom").hidden = true; $("#a-hd").textContent = "貼上 BGG 網址";
    $("#a-res").innerHTML = (ob ? otherHTML(ob) : badUrl ? BADURL : "") + (PGW && !ob ? pgWait(PGW) : GQW ? gqWait(GQW) : "");
    return;
  }
  const q = normQ(raw), L = libMatches(), show = raw ? L.slice(0, LIB_N) : L;
  const mineHit = raw ? all().filter(g => (canon(g.id) === g.id || !mine[canon(g.id)]) && [g.zh, g.en].some(x => normQ(x).includes(q))).slice(0, 5) : [];
  let h = mineHit.map(g => `<li><button type="button" data-open="${esc(g.id)}">${coverHTML(g, "sm")}<span><b>${esc(g.zh)}</b><small>${esc(sub(g))}</small></span><em class="have">已在記錄裡</em></button></li>`).join("");
  h += show.map(it => libRow(it, q)).join("");
  const num = bggNum(raw);
  if (num) { LINK = {bid:num, name:""}; h += `<li class="sec">BGG 編號 ${num}</li>` + linkRows(LINK); }
  if (raw && !IDX) h += '<li class="none">正在載入 BGG 遊戲清單…</li>';
  const none = !h;
  if (raw && IDX) { if (none && isCJK(raw)) setMiss(raw); h += gqCard(raw, none); }
  $("#addCustom").hidden = !!(raw && IDX && none);
  $("#addBr").hidden = $("#addIo").hidden = !!raw;        // 沒打字時：只是想逛逛的話，到逛遊戲頁；很多款要加的話，從試算表匯入   // 找不到時先建議用 Google 找 BGG，「自己新增」移到卡片最下面，避免跟 BGG 上的遊戲重複
  wantThumbs(show.filter(it => it.bggId && !(shared[it.id] && shared[it.id].cover && !linkBid(it.id)) && !bxCover(it.id)).map(it => it.bggId));
  $("#addCustom").innerHTML = raw ? `<b>找不到「${esc(raw)}」？</b>自己新增這款遊戲` : "<b>BGG 上找不到？</b>自己新增一款遊戲";
  $("#a-res").innerHTML = h || `<li class="none">${raw ? "沒有符合的遊戲。" : Object.values(COMM).some(c => c.n) ? "朋友評過的遊戲你都加過了，用上面的搜尋找其他遊戲。" : "朋友還沒評過遊戲，用上面的搜尋找 BGG 上的遊戲。"}</li>`;
  $("#a-hd").textContent = raw ? `符合的遊戲 ${L.length.toLocaleString("en-US")} 款` + (L.length > LIB_N ? `，先列前 ${LIB_N} 款` : "") : L.length ? `朋友評過分的遊戲 ${L.length} 款，其他用上面的搜尋找` : "朋友評過分的遊戲";
}
function openAdd(t){ setGQW(t ? "" : gqStored()); setPGW(t ? "" : wStored(PGK)); $("#a-q").value = t || ""; renderAdd(); add.showModal(); $("#a-q").focus(); loadIndex(); }
$("#a-q").addEventListener("input", renderAdd);
$("#a-res").addEventListener("click", e => {
  // Google 分頁打開後（新分頁已經開了才換畫面），這邊換成等貼網址
  const g = e.target.closest("[data-gq]"); if (g) { const q = g.dataset.gq; if (isCJK(q)) setMiss(q); setTimeout(() => { setPGW(""); setGQW(q); $("#a-q").value = ""; renderAdd(); }, 400); return; }
  // 「打開這個網頁」（BGG 版本頁等）：一樣把搜尋框清掉，回來直接長按貼上
  const pg = e.target.closest("a[data-pg]"); if (pg) { const u = pg.getAttribute("href"); setTimeout(() => { setPGW(u); $("#a-q").value = ""; renderAdd(); }, 400); return; }
  if (e.target.closest("[data-pgback]")) { setPGW(""); renderAdd(); $("#a-q").focus(); return; }
  if (e.target.closest("[data-gqback]")) { const q = GQW; setGQW(""); $("#a-q").value = q; renderAdd(); $("#a-q").focus(); return; }
  if (e.target.closest("[data-custom]")) $("#addCustom").click();
});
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

/* ---------- 從試算表匯入 ---------- */
// 從 Google 試算表、Numbers、Excel 一次新增或更新很多款遊戲（v152 起；v153 拿掉匯出，欄位改成跟手動新增「我的記錄」一樣，一列一款、遊玩只記第一次玩）。
// 手機上用複製貼上：試算表選取後複製，貼回網站就好；電腦也可以選 CSV 檔。欄位照第一列的名稱對（順序不拘、不用的欄可以整欄刪掉）；沒有欄位名稱就照 IOC 的順序讀。
// 匯入先全部檢查：每一格的格式、前後對不對得上（還沒玩過卻有評分…）、遊戲名稱對到哪一款（自己的記錄、BGG 遊戲庫、大家新增的），對不到或同名好幾款就讓使用者點選，
// 預覽要新增、更新哪些，按了才寫進去。空白的格子不改網站上的資料，也不刪任何東西（玩過的不會改回沒玩過、記過的第一次玩不會刪、哪裡玩得到只會加），同一個檔案匯入兩次結果一樣
const IOC = [
  ["name", "遊戲名稱", ["遊戲", "名稱", "遊戲名", "中文名", "名字", "桌遊", "name"], "必填，中文或英文名都可以"],
  ["played", "你玩過這款嗎", ["玩過了嗎", "玩過了沒", "玩過沒", "玩過", "有沒有玩過", "played"], "還沒玩過／玩過了。新加的遊戲一定要寫；有填評分、標籤、心得或第一次玩，就當作玩過了"],
  ["first", "是第一次玩嗎", ["第一次玩嗎", "是不是第一次玩", "第一次玩"], "玩過了才填：第一次玩／之前就玩過。有填第一次玩的日期、地點這些，就當作第一次玩"],
  ["fd", "第一次玩的日期", ["第一次玩日期", "第一次日期", "日期", "遊玩日期", "date"], "例如 2024-05-03"],
  ["fw", "第一次玩的地點", ["第一次玩地點", "第一次地點", "地點", "遊玩地點", "place"], "網站上有的地點直接寫名字；自己家寫「我家」，朋友家寫「阿哲家」，新的桌遊店寫「桌遊店：店名」"],
  ["fc", "第一次玩的場數", ["第一次玩場數", "第一次場數", "場數", "count"], "", 1],
  ["fm", "第一次玩的紀錄", ["第一次玩紀錄", "第一次紀錄", "紀錄", "記錄", "memo"], "分數、角色或策略，300 字以內，只有你看得到"],
  ["rating", "我的評分", ["評分", "分數", "星數", "rating", "score"], "0.5 到 5，0.5 一跳（例如 4 或 4.5）"],
  ["tags", "標籤", ["tag", "tags"], "用「、」分開，只能用網站上的 12 個標籤"],
  ["note", "心得", ["評語", "note", "comment"], "2000 字以內，朋友看得到"],
  ["want", "想玩／想再玩", ["想玩", "想再玩", "加到想玩", "want"], "是／否。還沒玩過的是「想玩」，玩過了的是「想再玩」"],
  ["avail", "哪裡玩得到", ["哪裡有", "玩得到", "在哪裡玩得到", "where"], "用「、」分開：桌遊店寫店名（網站上還沒有的寫「桌遊店：店名」），朋友有寫「阿哲有」"],
  ["own", "收藏", ["收藏狀態", "購買狀態", "own"], "沒有／已購買／想買"],
  ["price", "價格", ["價錢", "售價", "price"], "已購買才填，數字（NT$）"],
  ["bought", "購買日期", ["買的日期", "購買日", "bought"], "已購買才填，例如 2024-05-03"],
  ["shop", "通路", ["購買通路", "在哪買", "哪裡買的"], "已購買才填，例如桌遊店、群募、二手"],
  ["budget", "預算", ["budget"], "想買才填，數字（NT$）"],
  ["prio", "優先度", ["優先順序", "優先", "priority"], "想買才填：高／中／低"],
  ["bgg", "BGG編號", ["bgg", "bggid", "bgg連結", "bgg網址", "bggurl"], "選填：BGG 遊戲網頁的網址或編號；BGG 上沒有的寫「自己新增」", 1]];
// 第 5 項有寫的：模板和說明不列（v155 使用者說不需要 BGG編號），以前的模板有這欄，貼進來還是認得；第一次玩的場數 v167 拿掉（一筆算一場），以前的模板貼進來就略過
const IOV = IOC.filter(c => !c[4]);
const ioHK = s => String(s || "").normalize("NFKC").replace(/[(（][^)）]*[)）]/g, "").replace(/nt\$|ntd|元$/gi, "").replace(/[\s_\-—–:：・·\/／.#*＊?？]/g, "").toLowerCase();
const IOH = new Map(IOC.flatMap(([k, h, al]) => [h, ...al].map(x => [ioHK(x), k])));
const IOLAB = Object.fromEntries(IOC.map(c => [c[0], c[1]]));
const ioCol = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : "") + String.fromCharCode(65 + i % 26);
const IOMAX = 3000;
// 模板：第一列是欄位名稱，下面最多 3 列用自己的記錄當範例（v155 使用者要的：玩過的、還沒玩過的、有收藏的各挑寫得最完整的一款）。
// 寫法跟匯入讀得懂的一樣，原樣匯入跟網站上一樣、不會改任何東西；寫不回去的地點就空白（空白＝不改）
const ioTpl = () => [IOV.map(c => c[1]), ...ioExRows().map(x => IOV.map(c => x[c[0]] ?? ""))];
function ioPlaceT(x, avail){
  if (!x.n && !x.w) return "";
  const n = (x.n || "").trim(), h = homeName(n);
  const C = x.w === "shop" ? (n ? [n, "桌遊店：" + n] : avail ? [] : ["桌遊店"]) : x.w === "home" ? (h === "我" ? (avail ? [] : ["我家"]) : !n ? (avail ? [] : ["個人"]) : avail ? [h + "有", "朋友有：" + h] : [h, h + "家", "個人：" + h]) : [];
  return C.find(s => { const r = ioPlace(s, avail); return r.v && r.v.w === x.w && (avail ? placeKey(r.v) === placeKey(x) : r.v.n === x.n); }) ?? null;
}
function ioExRows(){
  IOKP = null;
  const L = all().filter(g => canon(g.id) === g.id || !mine[canon(g.id)]);
  const sc = g => [g.played, g.log.some(x => x.f), g.rating != null, !!g.note, g.tags.length, g.want, g.avail.length, g.own, g.price != null || g.budget != null, g.bought, g.shop].filter(Boolean).length;
  const best = f => L.filter(g => f(g) && !pick.includes(g)).sort((a, b) => sc(b) - sc(a))[0], pick = [];
  for (const f of [g => g.played, g => !g.played, g => g.own]) { const g = best(f); if (g) pick.push(g); }
  return pick.map(g => {
    const fe = g.played ? g.log.find(x => x.f) : null, r = {name:g.zh, played:g.played ? "玩過了" : "還沒玩過", want:g.want ? "是" : "否", own:OWNT[g.own]};
    if (g.played) Object.assign(r, {first:fe ? "第一次玩" : "之前就玩過", rating:g.rating != null ? String(g.rating) : "", tags:g.tags.join("、"), note:g.note});
    if (fe) Object.assign(r, {fd:fe.d, fw:ioPlaceT(fe, false) ?? "", fm:fe.m || ""});
    r.avail = g.avail.map(a => ioPlaceT(a, true)).filter(Boolean).join("、");
    if (g.own === "owned") Object.assign(r, {price:g.price != null ? String(g.price) : "", bought:g.bought, shop:g.shop});
    if (g.own === "wish") Object.assign(r, {budget:g.budget != null ? String(g.budget) : "", prio:PRIOT[g.prio]});
    return r;
  });
}
const csvCell = s => /[",\r\n]|^\s|\s$/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
const toCSV = R => "﻿" + R.map(r => r.map(x => csvCell(String(x ?? ""))).join(",")).join("\r\n") + "\r\n";      // BOM：Excel 打開中文不會亂碼
const toTSV = R => R.map(r => r.map(x => { x = String(x ?? ""); return /[\t"\r\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join("\t")).join("\n");
const toHTMLT = R => "<table>" + R.map(r => "<tr>" + r.map(x => `<td>${esc(x).replace(/\r?\n/g, "<br>")}</td>`).join("") + "</tr>").join("") + "</table>";
// 複製成表格：試算表貼上時用 HTML 表格（換行也不會亂），其他地方用 tab 分隔的文字
async function ioCopy(R){
  const tsv = toTSV(R);
  try { await navigator.clipboard.write([new ClipboardItem({"text/plain":new Blob([tsv], {type:"text/plain"}), "text/html":new Blob([toHTMLT(R)], {type:"text/html"})})]); return true; }
  catch (_) { return copyText(tsv); }
}
const ioFile = (name, R) => new File([toCSV(R)], name, {type:"text/csv"});
function ioDownload(f){ const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }

// 讀 CSV／試算表複製出來的文字：分隔符號看第一列（tab、逗號、分號哪個多），引號照 CSV 的規則（"" 是一個引號）
function ioSplit(text){
  text = String(text || "").replace(/^﻿/, "");
  const head = text.split(/\r\n|\r|\n/, 1)[0] || "";
  let D = "\t", bn = -1;
  for (const d of ["\t", ",", ";"]) { let n = 0, q = false; for (const c of head) { if (c === '"') q = !q; else if (c === d && !q) n++; } if (n > bn) { bn = n; D = d; } }
  const rows = []; let row = [], cell = "", q = false, at = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"' && !cell.trim()) { q = true; cell = ""; at = rows.length + 1; continue; }   // 只有格子開頭的引號才算，內容中間的引號照原樣留著
    if (c === D) { row.push(cell); cell = ""; continue; }
    if (c === "\r" || c === "\n") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; continue; }
    cell += c;
  }
  if (q) return {err:`第 ${at} 列有一個引號（"）沒有關起來，後面的內容都被當成同一格了。請檢查那一列的引號`};
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return {rows};
}
// 從試算表複製時剪貼簿裡也有 HTML 表格：直接照格子讀，最準
function ioHtmlRows(h){
  try {
    const t = new DOMParser().parseFromString(h, "text/html").querySelector("table"); if (!t) return null;
    t.querySelectorAll("br").forEach(b => b.replaceWith("\n"));
    return [...t.rows].map(r => [...r.cells].map(c => c.textContent));
  } catch (_) { return null; }
}
// 表格 → 要匯入的列。欄位名稱那一列：前 3 列（空白和 # 開頭的不算）裡有「遊戲名稱」的那列；都沒有就照模板的順序讀
function ioTable(rows){
  const T = {items:[], fatal:"", gerr:[], gwarn:[], skip:0, nohdr:false};
  rows = rows.map(r => r.map(c => String(c ?? "").replace(/ /g, " ").replace(/\r\n?/g, "\n").trim()));
  const blank = r => r.every(c => !c), cmt = r => (r.find(c => c) || "").startsWith("#");
  let hi = -1, hdr = null;
  for (let i = 0, seen = 0; i < rows.length && seen < 3; i++) {
    const r = rows[i]; if (blank(r) || cmt(r)) continue; seen++;
    const ks = r.map(c => IOH.get(ioHK(c)));
    if (ks.includes("name")) { hi = i; hdr = ks; break; }
    if (ks.some(Boolean)) { T.fatal = `第 ${i + 1} 列有欄位名稱，卻沒有「遊戲名稱」這一欄。遊戲名稱一定要有`; return T; }
  }
  const cols = {};
  if (hdr) {
    const hr = rows[hi];
    hdr.forEach((k, i) => { if (!k) return; if (k in cols) T.fatal = T.fatal || `「${IOLAB[k]}」這一欄出現了兩次（第 ${ioCol(cols[k])} 欄和第 ${ioCol(i)} 欄），請刪掉一欄`; else cols[k] = i; });
    const unk = hr.map((c, i) => c && !hdr[i] ? `「${c}」` : "").filter(Boolean);
    if ("fc" in cols) T.gwarn.push("「第一次玩的場數」不用填了，一筆遊玩算一場，這一欄不會匯入");
    if (unk.length) T.gwarn.push(`這幾欄網站不認得，不會匯入：${unk.join("")}。欄位名稱請照模板寫`);
    const above = rows.slice(0, hi).filter(r => !blank(r) && !cmt(r)).length;
    if (above) T.gwarn.push(`欄位名稱在第 ${hi + 1} 列，上面的 ${above} 列不會匯入`);
  } else { IOV.forEach((c, i) => { cols[c[0]] = i; }); T.nohdr = true; }
  if (T.fatal) return T;
  const last = hdr ? rows[hi].reduce((m, c, i) => c ? i : m, 0) : IOV.length - 1, emptyCol = new Set();
  for (let i = hi + 1; i < rows.length; i++) {
    const r = rows[i]; if (blank(r)) continue;
    if (cmt(r)) { T.skip++; continue; }
    const it = {r:i + 1, v:{}, err:[]};
    for (const [k] of IOC) it.v[k] = k in cols ? r[cols[k]] || "" : "";
    it.name = it.v.name;
    if (hdr) r.forEach((c, j) => { if (c && j <= last && !rows[hi][j]) emptyCol.add(j); });
    const extra = r.slice(last + 1).filter(Boolean).length;
    if (extra) it.err.push(`第 ${it.r} 列` + (T.nohdr ? `：沒有欄位名稱時只讀前 ${IOV.length} 欄，這一列多了 ${extra} 格` : `比欄位名稱多了 ${extra} 格，可能是內容裡有逗號，卻沒有用引號包起來`));
    if (!it.name) { if (extra || IOC.some(([k]) => it.v[k])) T.gerr.push(`第 ${it.r} 列沒有遊戲名稱，這一列不會匯入`); continue; }
    T.items.push(it);
  }
  if (emptyCol.size) T.gwarn.push(`第 ${[...emptyCol].map(ioCol).join("、")} 欄沒有欄位名稱，這幾欄不會匯入`);
  if (T.nohdr && T.items.length) T.gwarn.push(`沒有欄位名稱，照模板的順序讀：${IOV.map(c => c[1]).join("、")}`);
  if (T.items.length > IOMAX) T.fatal = `一次最多匯入 ${IOMAX} 列，這次有 ${T.items.length} 列，請分幾次匯入`;
  else if (!T.items.length && !T.gerr.length) T.fatal = T.skip ? "只有開頭有 # 的列（不會匯入），還沒有要匯入的遊戲" : "沒有讀到任何遊戲";
  return T;
}
// BGG 編號那一格：網址或數字；BGG 上沒有的寫「自己新增」
function ioBgg(s){
  s = s.normalize("NFKC").trim(); if (!s) return null;
  if (/^(自己新增|自訂|手動新增|自己加的|無|沒有|none|custom|-)$/i.test(s)) return {custom:true};
  const lk = bggLink(s); if (lk) return {bid:lk.bid, url:true};
  const ob = bggOther(s); if (ob) return {err:`是 BGG 的${ob.kind}，不是遊戲頁的網址：打開那一頁，點最上面的遊戲名稱進到遊戲頁，再複製網址`};
  const m = s.match(/^#?(\d{1,8})(?:\.0+)?$/); if (m && +m[1] > 0) return {bid:+m[1]};
  return {err:`寫「${s}」，看不懂：要寫數字，或貼 BGG 遊戲網頁的網址`};
}
// 選項的寫法：跟表單上的字一樣，也接受「是／否」「Y／N」這些
const IOY = ["是", "有", "要", "對", "y", "yes", "v", "✓", "✔", "o", "○", "true", "1"], ION = ["否", "不", "不要", "不是", "沒有", "無", "n", "no", "x", "✗", "×", "false", "0", "-"];
const IOCH = {
  played:{hint:"「還沒玩過」或「玩過了」", yes:["玩過了", "玩過", "有玩過", "已玩", "玩了", ...IOY], no:["還沒玩過", "沒玩過", "還沒玩", "未玩", "沒玩", ...ION]},
  first:{hint:"「第一次玩」或「之前就玩過」", first:["第一次玩", "第一次", "是第一次", ...IOY], before:["之前就玩過", "之前玩過", "之前就玩", "以前玩過", "以前就玩過", "不是第一次", ...ION]},
  want:{hint:"「是」或「否」", yes:["想玩", "想再玩", "加到想玩", "想", ...IOY], no:["不想玩", "不想再玩", "不想", ...ION]},
  own:{hint:"「沒有」「已購買」或「想買」", "":["沒有", "無", "沒買", "否", "-", "none", "no", "n", "x"], owned:["已購買", "已購", "已買", "買了", "有買", "購買", "有", "擁有", "已有", "owned", "own"], wish:["想買", "願望清單", "wish", "wishlist"]},
  prio:{hint:"「高」「中」或「低」", 1:["高", "1"], 2:["中", "2", "普通"], 3:["低", "3"]}};
const ioWord = s => s.normalize("NFKC").toLowerCase().replace(/[\s。.!！]/g, "");
const ioPick = (k, s) => { const t = ioWord(s); for (const [val, L] of Object.entries(IOCH[k])) if (val !== "hint" && L.includes(t)) return val; };
// 日期：2024-05-03、2024/5/3、2024年5月3日（試算表複製出來可能帶時間，去掉）
function ioDate(s){
  s = s.normalize("NFKC").trim().replace(/[ T]\d{1,2}:\d{2}(:\d{2})?.*$/, "");
  const m = s.match(/^(\d{4})\s*[-\/.年]\s*(\d{1,2})\s*[-\/.月]\s*(\d{1,2})\s*日?$/);
  if (!m) return {err:/^\d{1,2}[\/.-]\d{1,2}[\/.-]\d{4}$/.test(s) ? "看不出是哪一天，請寫成年-月-日，例如 2024-05-03" : /^(民國)?\d{2,3}\s*[-\/.年]\s*\d{1,2}\s*[-\/.月]\s*\d{1,2}\s*日?$/.test(s) ? "民國年請改成西元年（加 1911），例如 2024-05-03" : "要寫成年-月-日，例如 2024-05-03"};
  const y = +m[1], mo = +m[2], d = +m[3], dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return {err:"沒有這一天"};
  const v = `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  if (v > today()) return {err:"是還沒到的日期"};
  if (y < 1900) return {err:"年份太早了"};
  return {v};
}
function ioMoney(s){
  const t = s.normalize("NFKC").replace(/nt\$|ntd|\$|元|塊|,|\s/gi, "");
  if (!/^\d+(\.\d+)?$/.test(t)) return {err:"要寫數字，例如 1200"};
  const x = Math.round(+t); return x > 1e6 ? {err:"太大了，最多 1000000"} : {v:x};
}
// 地點：網站上有的（你記過的、地點分頁的桌遊店、網站上的朋友）直接寫名字；其他的要說是桌遊店還是朋友家
let IOKP = null;
const ioMeWord = s => /^(我|我家|自己家|家裡|自己|我自己|自宅)$/.test(s);
function ioPlace(s, avail){
  s = s.normalize("NFKC").trim().replace(/\s+/g, " "); if (!s) return {};
  const K = IOKP || (IOKP = knownPlaces()), long = n => [...n].length > 40 ? {err:"名字太長，最多 40 個字"} : null;
  const shop = n => long(n) || {v:{w:"shop", n}};
  const home = n => { n = homeName(n); if (ioMeWord(n)) return avail ? {err:"自己有的寫在「收藏」：已購買"} : {v:{...ME_HOME}}; return long(n) || {v:{w:"home", n:(K.find(y => y.w === "home" && normQ(homeName(y.n)) === normQ(n)) || {}).n || n}}; };
  let m;
  if ((m = s.match(/^(桌遊店|店)\s*:\s*(.+)$/))) return shop(m[2].trim());
  if ((m = s.match(avail ? /^(朋友有|朋友|個人)\s*:\s*(.+)$/ : /^(個人|朋友家|朋友)\s*:\s*(.+)$/))) return home(m[2].trim());
  if (ioMeWord(s)) return avail ? {err:"自己有的寫在「收藏」：已購買"} : {v:{...ME_HOME}};
  if (!avail && s === "桌遊店") return {v:{w:"shop", n:""}};
  if (!avail && s === "個人") return {v:{w:"home", n:""}};
  const isShop = K.some(y => y.w === "shop" && shk(y.n) === shk(shopCanon(s)));
  const hn = avail && /.有$/.test(s) ? s.slice(0, -1) : s, isHome = K.some(y => y.w === "home" && normQ(homeName(y.n)) === normQ(homeName(hn)));
  if (isShop && isHome) return {err:`「${s}」是桌遊店，也是朋友的名字：桌遊店寫「桌遊店：${s}」，朋友` + (avail ? `有寫「${homeName(s)}有」` : `家寫「${homeName(s)}家」`)};
  if (isShop) return shop(s);
  if (isHome || /.家$/.test(s) || hn !== s) return home(hn);
  return {err:`網站上沒有這個地點，不知道是桌遊店還是朋友：桌遊店寫「桌遊店：${s}」，` + (avail ? `朋友有寫「${s}有」` : `朋友家寫「${s}家」`)};
}
// 每一格的格式（還不管跟你的記錄合不合）
function ioParse(it){
  const v = it.v, R = `第 ${it.r} 列`, p = {err:[...it.err]};
  const cut = s => [...s].length > 24 ? [...s].slice(0, 24).join("") + "…" : s;
  const bad = (k, why) => p.err.push(`${R}的${IOLAB[k]}寫「${cut(v[k])}」：${why}`);
  const len = (k, n) => { if ([...v[k]].length > n) { p.err.push(`${R}的${IOLAB[k]}有 ${[...v[k]].length} 字，最多 ${n} 字`); return null; } return v[k]; };
  if ([...it.name].length > 200) p.err.push(`${R}的遊戲名稱太長，最多 200 個字`);
  for (const k of ["played", "first", "want", "own", "prio"]) {
    p[k] = null; if (!v[k]) continue;
    const x = ioPick(k, v[k]); if (x === undefined) { bad(k, "要寫" + IOCH[k].hint); continue; }
    p[k] = k === "want" ? x === "yes" : k === "prio" ? +x : x;
  }
  const one = (k, f) => { p[k] = null; if (!v[k]) return; const r = f(v[k]); if (r.err) bad(k, r.err); else p[k] = r.v; };
  one("fd", ioDate); one("bought", ioDate); one("price", ioMoney); one("budget", ioMoney); one("fw", s => ioPlace(s, false));
  p.fm = v.fm ? len("fm", MEMO_MAX) : null; p.note = v.note ? len("note", 2000) : null; p.shop = v.shop ? len("shop", 60) : null;
  p.rating = null;
  if (v.rating) {
    const s = v.rating.normalize("NFKC").replace(/[★☆分星\s]/g, "").replace(/\/5(\.0+)?$/, ""), x = /^\d+(\.\d+)?$/.test(s) ? +s : NaN;
    if (x >= .5 && x <= 5 && Number.isInteger(Math.round(x * 1e6) / 5e5)) p.rating = Math.round(x * 2) / 2;
    else bad("rating", x > 5 && x <= 10 ? "網站的評分最高 5 分（BGG 是 10 分制，請除以 2，再取到 0.5）" : x === 0 ? "最低 0.5 分，還不想評分就空白" : x > 0 && x < 5 ? "要是 0.5 一跳，例如 4 或 4.5" : "要寫 0.5 到 5 的數字，例如 4 或 4.5");
  }
  p.tags = null;
  if (v.tags) { p.tags = [...new Set(v.tags.split(/[、,，;；\/／|\s]+/).map(t => toTrad(t.trim())).filter(Boolean))]; if (p.tags.length > 20) p.err.push(`${R}的標籤太多，最多 20 個`); }
  p.avail = null;
  if (v.avail) {
    const L = [], E = [];
    for (const s of v.avail.split(/[、,，;；\n]+/).map(x => x.trim()).filter(Boolean)) { const r = ioPlace(s, true); if (r.err) E.push(`「${cut(s)}」${r.err}`); else if (r.v && !L.some(y => placeKey(y) === placeKey(r.v))) L.push(r.v); }
    if (E.length) p.err.push(`${R}的哪裡玩得到：${E.join("；")}`); else p.avail = L;
  }
  p.bg = null;
  if (v.bgg) { const b = ioBgg(v.bgg); if (b && b.err) p.err.push(`${R}的 BGG編號${b.err}`); else p.bg = b; }
  return p;
}
// 名字一模一樣（不分大小寫、空白、標點，簡體也算）的遊戲：0＝自己的記錄、1＝網站上已經有的（大家加過、評過）、2＝BGG 前 10000 名
let IOX = null, LIBM = null, IOFZ = null;
function ioIndex(){
  const m = new Map(), put = (s, id, pri) => { const k = normQ(s); if (!k) return; const L = m.get(k) || []; const e = L.find(x => x.id === id); if (e) e.pri = Math.min(e.pri, pri); else L.push({id, pri}); m.set(k, L); };
  LIBM = new Map(libItems().map(it => [it.id, it]));
  for (const [id0, g] of Object.entries(mine)) { const id = canon(id0), t = introFor(id) || {}; [g.zh, g.en, t.zh, t.en].forEach(s => put(s, id, 0)); }
  for (const it of LIBM.values()) { const pri = shared[it.id] || CATI[it.id] || COMM[it.id] ? 1 : 2; put(it.zh, it.id, pri); put(it.en, it.id, pri); for (const z of (it.zs || "").split("|")) put(z, it.id, pri); }
  IOFZ = null; return m;
}
const ioRank = id => { const it = LIBM && LIBM.get(id); return (it && it.rank) || 1e9; };
// 對到哪一款：{id}、{amb:[…]}（好幾款，要選）、{none:true}（找不到）、{custom:true}（自己新增）
function ioResolve(name, bg){
  const ex = IOX.get(normQ(name)) || [];
  if (bg && bg.custom) { const c = ex.find(x => /^c-/.test(x.id) && !linkBid(x.id)); return c ? {id:c.id, how:"exact"} : {custom:true, how:"custom"}; }
  if (bg && bg.bid) { const id = canon(gidOf(bg.bid)); if (ex.length && !ex.some(x => x.id === id)) return {amb:[id, ...ex.map(x => x.id)], why:"bgg"}; return {id, how:"bgg"}; }
  if (!ex.length) return {none:true};
  const mn = ex.filter(x => x.pri === 0);
  if (mn.length === 1) return {id:mn[0].id, how:"exact"};
  if (ex.length === 1) return {id:ex[0].id, how:"exact"};
  return {amb:(mn.length ? mn : ex).sort((a, b) => a.pri - b.pri || ioRank(a.id) - ioRank(b.id)).map(x => x.id)};
}
// 打錯字也找得到：名字的兩字一組有多少一樣（「殖民火新」→ 殖民火星）
const ioGrams = s => { const a = [...s], g = new Set(); if (a.length < 2) a.forEach(c => g.add(c)); else for (let i = 0; i < a.length - 1; i++) g.add(a[i] + a[i + 1]); return g; };
function ioFuzzy(q, n){
  const g = ioGrams(q); if (!g.size) return [];
  if (!IOFZ) { IOFZ = []; for (const [k, L] of IOX) { const gs = ioGrams(k); for (const x of L) IOFZ.push([x.id, gs, x.pri]); } }
  const best = new Map();
  for (const [id, gs, pri] of IOFZ) { let c = 0; for (const x of g) if (gs.has(x)) c++; if (!c) continue; const s = 2 * c / (g.size + gs.size) + (pri === 0 ? .05 : 0); if (s >= .4 && s > (best.get(id) || 0)) best.set(id, s); }
  return [...best].sort((a, b) => b[1] - a[1] || ioRank(a[0]) - ioRank(b[0])).slice(0, n).map(a => a[0]);
}
// 選單裡的候選：貼 BGG 連結／編號就是那一款；否則自己的記錄、搜尋（跟新增遊戲一樣）、打錯字的相近名字
const IONM = {};
function ioSug(q){
  q = String(q || "").trim();
  const lk = bggLink(q), num = !lk && bggNum(q);
  if (lk || num) { const bid = lk ? lk.bid : num, id = gidOf(bid); if (lk && lk.name) IONM[id] = lk.name; return [id]; }
  const nq = normQ(q); if (!nq) return [];
  const mh = [...new Set(Object.keys(mine).map(canon))].filter(id => { const t = introFor(id) || mine[id] || {}; return [t.zh, t.en, mine[id] && mine[id].zh].some(x => normQ(x).includes(nq)); }).slice(0, 3);
  return [...new Set([...mh, ...libMatch(q).slice(0, 5).map(it => it.id), ...ioFuzzy(nq, 6)])].slice(0, 6);
}
function ioInfo(id){
  const it = (LIBM && LIBM.get(id)) || {}, t = introFor(id) || {}, m = mine[id], b = bidOf(id) || it.bggId || (/^bgg-\d+$/.test(id) ? +id.slice(4) : 0);
  const zh = t.zh || it.zh || (m && m.zh) || IONM[id] || "BGG #" + b, en = t.en || it.en || "", year = t.year || it.year || "", rank = it.rank || t.bggRank || 0;
  const user = /^c-/.test(id) && !linkBid(id);
  const sub = [en && en !== zh ? en : "", year, rank ? "BGG 第 " + rank.toLocaleString("en-US") + " 名" : user ? "大家新增的" : b && !it.id && !t.zh ? "BGG 前一萬名以外" : ""].filter(Boolean).join(" · ");
  return {zh, en, year, b, sub, mine:!!m, user};
}

// 寫進去會改什麼：跟匯入前的記錄比，每一項一句話（沒有任何一句＝跟網站上一樣）
const OWNT = {owned:"已購買", wish:"想買", "":"沒有"}, PRIOT = {1:"高", 2:"中", 3:"低"};
const ioZone = r => { const z = zoneOf(r); return z ? z[2] : ""; };
const ioNT = x => "NT$" + Number(x).toLocaleString("en-US");
const ioFirstT = e => [e.d || "沒寫日期", e.w || e.n ? placeText(e) : "", e.m ? "有紀錄" : ""].filter(Boolean).join(" ");
function ioDiff(old, o){
  const ch = [], J = JSON.stringify, o0 = old || {}, wl = o.played ? "想再玩" : "想玩";
  if (!old) ch.push(o.played ? "玩過了" : "還沒玩過");
  else if (o.played !== old.played) ch.push(old.want ? "從想玩改成玩過了" : "改成玩過了");
  const f0 = (o0.log || []).find(x => x.f), f1 = o.log.find(x => x.f);
  if (f1 && J(f0) !== J(f1)) ch.push((f0 ? "第一次玩改成：" : "第一次玩：") + ioFirstT(f1));
  if (o.rating != null && o.rating !== o0.rating) ch.push((o0.rating ? `評分 ${o0.rating} → ${o.rating} 分` : `評分 ${o.rating} 分`) + " " + ioZone(o.rating));
  if (J([...o.tags].sort()) !== J([...(o0.tags || [])].sort())) ch.push("標籤：" + o.tags.join("、"));
  if (o.note !== (o0.note || "")) ch.push(o0.note ? "心得改了" : "有心得");
  if (!old) { if (o.want) ch.push(wl); }
  else if (o.played !== old.played) { if (o.want) ch.push("想再玩"); }     // 從想玩改成玩過了：跟在網站上改一樣離開想玩，又寫了想再玩就放進想再玩
  else if (o.want !== old.want) ch.push((o.want ? "加到" : "拿掉") + wl);
  const add = o.avail.filter(a => !(o0.avail || []).some(y => placeKey(y) === placeKey(a)));
  if (add.length) ch.push("哪裡玩得到：" + (old && old.avail.length ? "加上 " : "") + add.map(availText).join("、"));
  if (o.own !== (o0.own || "")) ch.push("收藏：" + OWNT[o.own] + (old && old.own === "owned" && (old.price != null || old.bought || old.shop) ? "（價格、購買日期、通路會清掉）" : old && old.own === "wish" && old.budget != null ? "（預算會清掉）" : ""));
  if (o.own === "owned") {
    if (o.price != null && o.price !== o0.price) ch.push("價格 " + ioNT(o.price));
    if (o.bought && o.bought !== o0.bought) ch.push("購買日期 " + o.bought);
    if (o.shop && o.shop !== o0.shop) ch.push("通路 " + o.shop);
  }
  if (o.own === "wish") {
    if (o.budget != null && o.budget !== o0.budget) ch.push("預算 " + ioNT(o.budget));
    if (old && old.own === "wish" ? o.prio !== old.prio : true) ch.push("優先度 " + PRIOT[o.prio]);
  }
  return ch;
}

// 檢查結果。IO：讀進來的表格；IORES：使用者點選的（k＝第幾個名字）；IOCID：自己新增的遊戲先給好 ID，重新檢查也不變
let IO = null, IOP = null, IORES = {}, IOCID = {}, IOOPEN = new Set(), IOQ = {}, IOBUSY = false, IODONE = "", IOUNDO = null, ioHtml = null;
const IOF1 = ["fd", "fw", "fm"], IOPO = ["rating", "tags", "note"], IOB = ["price", "bought", "shop"], IOW = ["budget", "prio"];
const ioLabs = ks => ks.map(k => "「" + IOLAB[k] + "」").join("");
function ioPlan(){
  const T = IO.T, P = {ok:[], same:[], bad:[], pend:[], skip:[], gerr:T.gerr, gwarn:[...T.gwarn]};
  IOX = IOX || ioIndex();
  if (!IDX) P.gwarn.push("BGG 遊戲清單沒有載入成功，只比對了你的記錄和網站上已經有的遊戲。網路好一點時再按一次「檢查」");
  const byK = new Map();
  for (const it of T.items) {
    const p = it.p || (it.p = ioParse(it)), key = normQ(it.name) + "|" + (p.bg ? (p.bg.custom ? "c" : p.bg.bid) : "");
    let k = IO.keys.indexOf(key); if (k < 0) k = IO.keys.push(key) - 1;
    it.k = k; (byK.get(k) || byK.set(k, []).get(k)).push(it);
  }
  const G = new Map();
  for (const [k, L] of byK) {
    const r = IORES[k] || ioResolve(L[0].name, L[0].p.bg);
    if (r.skip) { P.skip.push({k, L}); continue; }
    let id = r.id;
    if (!id && r.custom) id = IOCID[k] || (IOCID[k] = "c-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5) + k);
    if (!id || IOOPEN.has(k)) { P.pend.push({k, L, r}); continue; }
    id = canon(id);
    const g = G.get(id) || G.set(id, {id, L:[], ks:[], how:r.how, custom:!!r.custom}).get(id);
    g.L.push(...L); g.ks.push(k);
  }
  const now = Date.now();
  for (const g of G.values()) {
    const {id} = g, old = mine[id] || null, err = g.L.flatMap(it => it.p.err), warn = [], R = "第 " + g.L.map(it => it.r).join("、") + " 列";
    // 同一款寫了好幾列：每一欄只能有一個寫法（哪裡玩得到合在一起）
    const f = {};
    for (const [k] of IOC) {
      if (k === "name" || k === "bgg") continue;
      const H = g.L.filter(it => it.p[k] != null);
      if (k === "avail") { f.avail = H.length ? H.flatMap(it => it.p.avail).filter((a, i, A) => A.findIndex(y => placeKey(y) === placeKey(a)) === i) : null; continue; }
      const V = new Set(H.map(it => JSON.stringify(k === "tags" ? [...it.p[k]].sort() : it.p[k])));
      if (V.size > 1) err.push(`${IOLAB[k]}：${H.map(it => `第 ${it.r} 列寫「${it.v[k].length > 12 ? [...it.v[k]].slice(0, 12).join("") + "…" : it.v[k]}」`).join("、")}，同一款只能寫一個`);
      f[k] = H.length ? H[0].p[k] : null;
    }
    // 前後要對得上：還沒玩過就沒有評分和第一次玩；之前就玩過就沒有第一次玩；已購買、想買各有各的欄位
    const F1 = IOF1.filter(k => f[k] != null), PO = [...(f.first ? ["first"] : []), ...F1, ...IOPO.filter(k => f[k] != null)];
    if (f.played === "no" && PO.length) err.push(`${R}寫還沒玩過，就不能填${ioLabs(PO)}，這些玩過了才能填。玩過的話改成「玩過了」`);
    if (f.first === "before" && F1.length) err.push(`${R}寫之前就玩過，就不用填${ioLabs(F1)}，那是第一次玩的資料。要記的話改成「第一次玩」`);
    const B = IOB.filter(k => f[k] != null), W = IOW.filter(k => f[k] != null);
    let own = f.own;
    if (own === "owned" && W.length) err.push(`${R}的收藏是已購買，${ioLabs(W)}是想買才填的`);
    if (own === "wish" && B.length) err.push(`${R}的收藏是想買，${ioLabs(B)}是已購買才填的`);
    if (own === "" && (B.length || W.length)) err.push(`${R}的收藏是沒有，就不用填${ioLabs([...B, ...W])}`);
    if (own == null && B.length && W.length) err.push(`${R}填了${ioLabs(B)}（已購買才填）也填了${ioLabs(W)}（想買才填），請在「收藏」寫已購買或想買`);
    else if (own == null && (B.length || W.length)) {
      const need = B.length ? "owned" : "wish";      // 收藏空白、只填了價格這些：當作已購買（只填預算、優先度：想買）
      if (old && old.own && old.own !== need) err.push(`${R}填了${ioLabs(B.length ? B : W)}，但你的記錄收藏是${OWNT[old.own]}：要改的話在「收藏」寫${OWNT[need]}`);
      else own = need;
    }
    const pl = f.played || (PO.length ? "yes" : null);
    if (!pl && !old) err.push(`${R}要寫「你玩過這款嗎」：還沒玩過或玩過了（你的記錄裡還沒有這款）`);
    if (err.length) { P.bad.push({g, err}); continue; }
    const bg = (g.L.find(it => it.p.bg && it.p.bg.bid) || {p:{}}).p.bg;
    // 只打數字、又不在前一萬名裡：網站查不到名字，可能打錯（貼網址的不會）
    if (bg && !bg.url && !old && !shared[id] && !CATI[id] && !(LIBM.get(id) || {}).rank) warn.push(`BGG 編號 ${bg.bid} 不在 BGG 前一萬名裡，網站查不到它的名字，請確認沒有打錯。匯入後網站會請 BGG 補封面這些資料，通常 1–2 小時內補好`);
    if (g.L.length > 1) warn.push(`${R}是同一款，合成一筆`);
    const typed = g.L[0].name, t = introFor(id) || {}, li = LIBM.get(id) || {};
    let o;
    if (old) o = Object.assign({}, old, {tags:[...old.tags], log:old.log.map(x => ({...x})), avail:old.avail.map(x => ({...x}))});
    else {
      // 網站上還沒有的 BGG 遊戲：中文名用 BGG 的；是靠 BGG 編號或自己選的、又寫了中文名，就用寫的（大家叫它的名字，朋友之後也搜得到）
      const zh = g.custom ? typed : t.zh && (shared[id] || CATI[id]) ? t.zh : g.how !== "exact" && isCJK(typed) ? toTrad(typed) : t.zh || li.zh || IONM[id] || typed;
      o = {zh, en:g.custom ? "" : t.en || li.en || "", year:t.year ?? li.year ?? null, pmin:t.pmin ?? null, pmax:t.pmax ?? null, time:t.time ?? null, wt:t.wt ?? null, tags:[], played:false, plays:null, first:"", last:"", log:[], want:false,
        rating:null, note:"", own:"", price:null, bought:"", shop:"", budget:null, prio:2, added:now, cover:"", avail:[]};
    }
    // 玩過了沒：玩過的不會改回還沒玩過（會刪掉評分和遊玩記錄，要到網站上改）；沒玩過改成玩過，跟在網站上改一樣離開想玩
    if (pl === "no" && old && old.played) warn.push("你的記錄是玩過了，匯入不會改成還沒玩過（會刪掉評分和遊玩記錄）。真的要改，請到網站上這款遊戲改");
    if (pl === "yes" && !o.played) Object.assign(o, {played:true, want:false, log:[], first:"", last:""});
    if (o.played) {
      const fe = o.log.find(x => x.f);
      if (f.first === "before" && fe) warn.push("你的記錄有記第一次玩，匯入不會刪掉。真的要刪，請到網站上這款遊戲改");
      if (f.first === "first" || F1.length) {
        const i = o.log.indexOf(fe), e = fe ? {...fe} : {d:o.first || "", w:"", n:"", f:1};
        if (f.fd != null) e.d = f.fd; if (f.fw != null) { e.w = f.fw.w; e.n = f.fw.n; } if (f.fm != null) e.m = f.fm;
        if (fe && fe.pt && (e.d !== fe.d || placeKey(e) !== placeKey(fe))) delete e.pt;      // 改了日期或地點：就不是原本那場聚會了
        if (i >= 0) o.log[i] = e;
        else {
          if (!o.log.length && o.last) o.log.push({d:o.last, w:"", n:""});    // 舊的記錄只有最後玩的日期：跟網站上編輯一樣變成一筆
          o.log.push(e);
        }
        o.log = log0(o.log).sort((a, b) => (b.d || "").localeCompare(a.d || ""));
        o.first = e.d; o.last = (o.log.find(x => x.d) || {}).d || "";
        if (e.d && o.log.some(x => !x.f && x.d && x.d < e.d)) warn.push(`第一次玩的日期 ${e.d} 比你記錄裡其他場還晚，請確認日期`);
      }
      if (f.rating != null) o.rating = f.rating; if (f.tags) o.tags = f.tags; if (f.note != null) o.note = f.note;
    }
    if (f.tags) { const bad = f.tags.filter(x => !TAGS.includes(x) && !(old && old.tags.includes(x))); if (bad.length) { P.bad.push({g, err:[`${R}的標籤${bad.map(x => "「" + x + "」").join("")}不是網站上的標籤。可以用：${TAGS.join("、")}`]}); continue; } }
    if (f.want != null) o.want = f.want;
    if (f.avail) for (const a of f.avail) if (!o.avail.some(y => placeKey(y) === placeKey(a))) o.avail.push(a);
    // 收藏：跟網站上一樣，價格、購買日期、通路只記已購買的，預算、優先度只記想買的
    if (own != null && own !== o.own) { if (o.own === "owned") Object.assign(o, {price:null, bought:"", shop:""}); if (o.own === "wish") o.budget = null; o.own = own; }
    if (o.own === "owned") for (const k of IOB) if (f[k] != null) o[k] = f[k];
    if (o.own === "wish") for (const k of IOW) if (f[k] != null) o[k] = f[k];
    if (o.avail.length > 30) warn.push("哪裡玩得到最多記 30 個，多的不會存");
    o.upd = now; o = norm(o);
    const ch = ioDiff(old, o);
    if (old && !ch.length) { P.same.push({g, o:old, warn}); continue; }
    const need = !old && /^bgg-\d+$/.test(id) && !shared[id];
    P.ok.push({g, id, old, o, ch, warn, isNew:!old, need, typed});
  }
  return P;
}
function ioOkHTML(x){
  const f = ioInfo(x.id), g = x.g, rows = "第 " + g.L.map(it => it.r).join("、") + " 列";
  const how = g.custom ? "自己新增的遊戲" : g.how === "bgg" ? (g.L.some(it => it.p.bg && it.p.bg.url) ? "照 BGG 連結" : "照 BGG 編號") : g.how === "pick" ? "你選的" : normQ(x.typed) !== normQ(x.o.zh) ? `你寫「${x.typed}」` : "";
  return `<li class="ioi"><div class="ioh"><b>${esc(x.o.zh)}</b><em class="iot${x.isNew ? " nw" : ""}">${x.isNew ? "新增" : "更新"}</em></div>
<small>${esc([rows, how, g.custom ? "" : f.sub].filter(Boolean).join(" · "))}</small><p>${esc(x.ch.join("・"))}</p>${x.warn.map(w => `<p class="iow">${esc(w)}</p>`).join("")}
${g.ks.map(k => `<button type="button" class="lnk" data-iochg="${k}">${g.ks.length > 1 ? `「${esc(IO.T.items.find(it => it.k === k).name)}」` : ""}不是這款？</button>`).join("")}</li>`;
}
function ioCandHTML(k, ids){
  if (!ids.length) return '<li class="none">沒有相近的遊戲。換個名字搜尋，或用 Google 找到 BGG 網頁後，把網址貼在上面。</li>';
  wantThumbs(ids.map(id => ioInfo(id).b).filter(b => b && !THUMB[b]));
  return ids.map(id => { const f = ioInfo(id); return `<li><button type="button" data-iopk="${k}" data-id="${esc(id)}">${coverHTML({id, zh:f.zh, cover:libCover(id)}, "sm")}<span><b>${esc(f.zh)}</b><small>${esc(f.sub)}</small></span>${f.mine ? '<em class="have">在記錄裡</em>' : ""}</button></li>`; }).join("");
}
// 候選的封面讀到了：只換封面，不重畫（正在打字的搜尋框不會被打斷）
function ioThumbs(){ document.querySelectorAll("#ioD [data-iopk]").forEach(b => { const id = b.dataset.id, c = libCover(id), cv = b.querySelector(".cover"); if (c && cv && !cv.classList.contains("pic")) cv.outerHTML = coverHTML({id, zh:ioInfo(id).zh, cover:c}, "sm"); }); }
function ioPendHTML(x){
  const {k, L, r} = x, n0 = L[0].name, q = IOQ[k] ?? n0, rows = "第 " + L.map(it => it.r).join("、") + " 列", err = L.flatMap(it => it.p.err);
  const msg = r.amb ? (r.why === "bgg" ? `「${n0}」跟 BGG 編號 ${L[0].p.bg.bid} 對到的不是同一款，是哪一款？` : `叫「${n0}」的遊戲有 ${r.amb.length} 款，是哪一款？`) : r.id || r.custom ? "要換成哪一款？" : `找不到「${n0}」，是下面哪一款嗎？`;
  const ids = r.amb && IOQ[k] == null ? r.amb : ioSug(q);
  return `<li class="ioi need" data-iok="${k}"><div class="ioh"><b>${esc(n0)}</b><small>${rows}</small></div><p class="ioer">${esc(msg)}</p>${err.length ? `<ul class="ioer">${err.map(e => `<li>${esc(e)}</li>`).join("")}</ul>` : ""}
<input class="ioq" data-ioq="${k}" value="${esc(q)}" placeholder="搜尋遊戲，或貼 BGG 連結、編號" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="搜尋「${esc(n0)}」是哪一款">
<ul class="iocs" data-iocs="${k}">${ioCandHTML(k, ids)}</ul>
<div class="ioa"><a href="${esc(gURL(q))}" target="_blank" rel="noopener" data-iog="${k}">用 Google 找 BGG ↗</a><button type="button" class="lnk" data-iocu="${k}">BGG 上沒有，自己新增</button><button type="button" class="lnk" data-ioskip="${k}">這款不匯入</button>${IOOPEN.has(k) ? `<button type="button" class="lnk" data-iocl="${k}">不用換</button>` : ""}</div></li>`;
}
function ioPaint(){
  const box = $("#io-res"), ft = $("#io-f");
  if (!IO) { box.hidden = !IODONE; box.innerHTML = IODONE; ft.hidden = true; return; }
  box.hidden = false;
  if (IO.T.fatal) { box.innerHTML = IODONE + `<h3>檢查結果</h3><p class="ioe1">${esc(IO.T.fatal)}</p>`; ft.hidden = true; return; }
  const P = IOP = ioPlan(), nNew = P.ok.filter(x => x.isNew).length, need = P.pend.length + P.bad.length;
  const T = IO.T, li = (L, cls) => L.length ? `<ul class="${cls}">${L.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : "";
  const sw = P.same.filter(x => x.warn.length);
  let h = IODONE + `<h3>檢查結果<small>${T.items.length} 列${T.skip ? `，略過 ${T.skip} 列開頭有 # 的` : ""}</small></h3>
<p class="ios">${P.ok.length ? `可以匯入 <b>${P.ok.length} 款</b>（新增 ${nNew}、更新 ${P.ok.length - nNew}）` : "沒有要匯入的變動"}${P.same.length ? `，${P.same.length} 款跟網站上一樣，不用改` : ""}。${need ? `<b class="bad">有 ${need} 款要先處理</b>，處理好才會匯入。` : ""}</p>`;
  if (need || P.gerr.length) h += `<h4 class="bad">要處理${need ? ` ${need} 款` : ""}</h4>${li(P.gerr, "iow1")}<ul class="iol">${P.pend.map(ioPendHTML).join("")}${P.bad.map(({g, err}) => `<li class="ioi need"><div class="ioh"><b>${esc((introFor(g.id) || {}).zh || g.L[0].name)}</b><small>第 ${g.L.map(it => it.r).join("、")} 列</small></div><ul class="ioer">${err.map(e => `<li>${esc(e)}</li>`).join("")}</ul></li>`).join("")}</ul>`;
  const gw = [...P.gwarn, ...sw.flatMap(x => x.warn.map(w => `${x.o.zh}：${w}`))];
  if (gw.length) h += `<h4>提醒</h4>${li(gw, "iow1")}`;
  if (P.ok.length) h += `<h4>要匯入的 ${P.ok.length} 款</h4><ul class="iol">${P.ok.map(ioOkHTML).join("")}</ul>`;
  if (P.same.length) h += `<details class="iod"><summary>跟網站上一樣的 ${P.same.length} 款</summary><p class="fine">${esc(P.same.map(x => x.o.zh).join("、"))}</p></details>`;
  if (P.skip.length) h += `<details class="iod" open><summary>不匯入的 ${P.skip.length} 款</summary><ul class="iol">${P.skip.map(({k, L}) => `<li class="ioi"><div class="ioh"><b>${esc(L[0].name)}</b><small>第 ${L.map(it => it.r).join("、")} 列</small></div><button type="button" class="lnk" data-iounskip="${k}">改回要匯入</button></li>`).join("")}</ul></details>`;
  box.innerHTML = h;
  ft.hidden = !P.ok.length && !IOBUSY;
  const run = $("#io-run"); if (!IOBUSY) { run.disabled = !P.ok.length; run.textContent = `匯入 ${P.ok.length} 款`; }
  $("#io-fs").textContent = need ? `還有 ${need} 款要處理，這次不會匯入` : "";
}
function ioLoad(rows, src){
  IORES = {}; IOCID = {}; IOOPEN = new Set(); IOQ = {}; IODONE = ""; IOUNDO = null; IOX = null; IOKP = null;
  IO = {T:ioTable(rows), keys:[], src};
  const go = () => { ioPaint(); if (IO && !IO.T.fatal) $("#io-res").scrollIntoView({block:"start", behavior:"smooth"}); };
  if (IDX) return go();
  $("#io-res").hidden = false; $("#io-res").innerHTML = '<p class="ios">正在載入 BGG 遊戲清單…</p>';
  (loadIndex() || Promise.resolve()).then(() => { IOX = null; go(); });
}
function ioCheckText(){
  const raw = $("#io-txt").value;
  if (!raw.trim()) { toast("先把試算表的內容貼在框裡"); return; }
  if (ioHtml && ioHtml.text === raw) return ioLoad(ioHtml.rows, "paste");
  const s = ioSplit(raw); if (s.err) { IO = {T:{fatal:s.err, items:[]}, keys:[]}; return ioPaint(); }
  ioLoad(s.rows, "paste");
}
// 選檔案：UTF-8（大多數）、UTF-16（Excel 的 Unicode 文字）、Big5（舊版 Excel 存的 CSV）都讀得懂；Excel、Numbers 檔請另存成 CSV 或複製貼上
async function ioReadFile(f){
  const bad = m => { IO = {T:{fatal:m, items:[]}, keys:[]}; IODONE = ""; ioPaint(); };
  if (f.size > 5e6) return bad("檔案太大了（超過 5 MB），請分成幾個檔案");
  const b = new Uint8Array(await f.arrayBuffer());
  if ((b[0] === 0x50 && b[1] === 0x4b) || (b[0] === 0xd0 && b[1] === 0xcf)) return bad("這是 Excel 或 Numbers 的檔案，網站讀不了：打開它，選取表格複製，貼到上面的框；或另存成 CSV 再選");
  let text;
  if (b[0] === 0xff && b[1] === 0xfe) text = new TextDecoder("utf-16le").decode(b);
  else if (b[0] === 0xfe && b[1] === 0xff) text = new TextDecoder("utf-16be").decode(b);
  else { try { text = new TextDecoder("utf-8", {fatal:true}).decode(b); } catch (_) { try { text = new TextDecoder("big5").decode(b); } catch (__) { return bad("讀不懂這個檔案的文字編碼，請存成 UTF-8 的 CSV"); } } }
  if (/\u0000/.test(text.slice(0, 2000))) return bad("這不是文字檔，請選 CSV 檔");
  const s = ioSplit(text); if (s.err) return bad(s.err);
  ioLoad(s.rows, "file");
}
// 新的 BGG 遊戲：跟新增遊戲選 BGG 那款一樣，讀分片拿封面、人數這些資料，建一份共用的遊戲資料；分片裡沒有就請 BGG 補
async function ioMeta(x){
  const bid = +x.id.slice(4), d = await loadShard(bid), row = (IDX || []).find(g => g.id === bid) || {};
  if (d) { const {d:_, ...y} = d; BX[x.id] = y; } else if (!BX[x.id]) { BX[x.id] = {n:row.en || IONM[x.id] || x.o.zh, y:row.year, k:row.rank}; askBGG(bid).catch(() => {}); watchPending(x.id, bid); }
  const t = introFor(x.id) || {}, b = bestsOf(t);
  return normMeta({zh:x.o.zh, en:t.en || row.en || "", year:t.year, pmin:t.pmin, pmax:t.pmax, best:b[0], best2:b.length > 1 ? b[b.length - 1] : null, time:t.time, wt:t.wt, cover:t.cover, bggId:bid, by:me.uid});
}
// 分批寫進雲端（一批最多 150 筆寫入，同一款的不拆開）：一批一批確認，中途失敗也只會有整款寫好或整款沒寫
async function ioWrite(L, opsOf, done){
  let i = 0, n = 0;
  while (i < L.length) {
    const B = [], ops = [];
    while (i < L.length) { const o = opsOf(L[i]); if (B.length && ops.length + o.length > 150) break; B.push(L[i]); ops.push(...o); i++; }
    await waitCloud(api.commit(ops), 30000);
    B.forEach(done); n += B.length; $("#io-run").textContent = `匯入中 ${n}／${L.length}`;
  }
}
async function ioRun(){
  if (IOBUSY || !IOP || !IOP.ok.length) return;
  if (loading()) { toast("資料還在載入，請稍等一下"); return; }
  if (!online || navigator.onLine === false) { toast("要連上網路才能匯入"); return; }
  const L = IOP.ok, run = $("#io-run"); IOBUSY = true; run.disabled = true; run.textContent = "準備中…";
  const U = []; let err = null;
  try {
    for (const x of L) if (x.need) x.meta = await ioMeta(x);
    await ioWrite(L, x => opsFor(x.id, x.o, x.meta || null), x => {
      U.push([x.id, x.old]); putLocal(x.id, x.o, x.meta || null);
      if (/^c-/.test(x.id) && !shared[x.id]) shared[x.id] = normMeta({zh:x.o.zh, en:x.o.en, by:me.uid, eby:me.uid, eupd:Date.now()});   // 自己新增的遊戲：opsFor 已經寫了共用資料
    });
  } catch (e) { console.error(e); err = e; }
  IOBUSY = false; IOX = null; IOKP = null; buildComm(); refresh();
  const nU = U.filter(u => !u[1]).length;
  IOUNDO = U.length ? U : null;
  IODONE = U.length ? `<div class="iodone" role="status"><p><b>✓ 已匯入 ${U.length} 款</b>（新增 ${nU}、更新 ${U.length - nU}）</p>${err ? `<p class="bad">${esc(ioWhy(err))}，還有 ${L.length - U.length} 款沒匯入。整份再按一次匯入就好，已經匯入的不會重複。</p>` : ""}<button type="button" class="lnk" id="io-undo">復原這次匯入</button></div>`
    : `<div class="iodone bad" role="status"><p>${esc(ioWhy(err))}，這次沒有匯入任何遊戲，請再試一次。</p></div>`;
  if (U.length) toast(err ? `已匯入 ${U.length} 款，還有 ${L.length - U.length} 款沒匯入` : `已匯入 ${U.length} 款`);
  ioPaint(); $("#io-res").scrollIntoView({block:"start", behavior:"smooth"});
}
const ioWhy = e => e && e.code === "timeout" ? "網路太慢，雲端沒有回應（已經送出的會在連上網路後自動上傳）" : e && e.code === "permission-denied" ? "資料庫規則擋下來了" : "匯入失敗（" + ((e && e.code) || "unknown") + "）";
// 復原：匯入前沒有的刪掉，原本就有的改回匯入前的樣子
let ioUndoArm = false;
async function ioUndo(b){
  if (!IOUNDO || IOBUSY) return;
  if (!ioUndoArm) { ioUndoArm = true; b.textContent = "確定復原？會改回匯入前的樣子"; return; }
  ioUndoArm = false; IOBUSY = true; b.disabled = true; b.textContent = "復原中…";
  const L = IOUNDO, back = []; let err = null;
  try {
    await ioWrite(L, ([id, old]) => old ? opsFor(id, old, null) : [{t:"del", p:["users", me.uid, "games", id]}, ...(reviews[id + "__" + me.uid] ? [{t:"del", p:["reviews", id + "__" + me.uid]}] : [])], u => {
      const [id, old] = u; back.push(u); if (old) putLocal(id, old, null); else { delete mine[id]; delete reviews[id + "__" + me.uid]; }
    });
  } catch (e) { console.error(e); err = e; }
  IOBUSY = false; IOKP = null; buildComm(); refresh();
  IOUNDO = err ? L.filter(u => !back.includes(u)) : null;
  IODONE = `<div class="iodone${err ? " bad" : ""}" role="status"><p>${err ? esc(ioWhy(err)) + `：${back.length} 款已改回，還有 ${IOUNDO.length} 款沒改回。` : `已復原，${back.length} 款改回匯入前的樣子。`}</p>${err ? '<button type="button" class="lnk" id="io-undo">再試一次復原</button>' : ""}</div>`;
  toast(err ? "復原沒有全部完成" : "已復原這次匯入");
  if (IO) IOX = null;
  ioPaint();
}
function ioOpen(){
  if (!me) return; if (acct.open) acct.close(); if (add.open) add.close();
  loadIndex();
  if (IO && !IOBUSY) { IOX = null; IOKP = null; }
  ioPaint(); $("#ioD").showModal(); $("#ioD .db").scrollTop = 0;
}
{
  const d = $("#ioD");
  d.addEventListener("click", async e => {
    const t = e.target;
    if (t.closest("#io-tcp")) { const ok = await ioCopy(ioTpl()); toast(ok ? "模板已複製，到試算表點 A1 貼上" : "沒有複製成功，請改用下載"); return; }
    if (t.closest("#io-tdl")) { ioDownload(ioFile("桌遊吧匯入模板.csv", ioTpl())); return; }
    if (t.closest("#io-go")) { ioCheckText(); return; }
    if (t.closest("#io-clr")) { $("#io-txt").value = ""; ioHtml = null; IO = null; IOP = null; IODONE = ""; $("#io-clr").hidden = true; ioPaint(); return; }
    const ub = t.closest("#io-undo"); if (ub) { ioUndo(ub); return; }
    if (t.closest("#io-run")) { ioRun(); return; }
    const pk = t.closest("[data-iopk]"); if (pk) { const k = +pk.dataset.iopk; IORES[k] = {id:pk.dataset.id, how:"pick"}; IOOPEN.delete(k); ioPaint(); return; }
    const cu = t.closest("[data-iocu]"); if (cu) { const k = +cu.dataset.iocu; IORES[k] = {custom:true, how:"custom"}; IOOPEN.delete(k); ioPaint(); return; }
    const sk = t.closest("[data-ioskip]"); if (sk) { IORES[+sk.dataset.ioskip] = {skip:true}; IOOPEN.delete(+sk.dataset.ioskip); ioPaint(); return; }
    const us = t.closest("[data-iounskip]"); if (us) { delete IORES[+us.dataset.iounskip]; ioPaint(); return; }
    const chg = t.closest("[data-iochg]"); if (chg) { const k = +chg.dataset.iochg; IOOPEN.add(k); ioPaint(); const q = d.querySelector(`[data-ioq="${k}"]`); if (q) q.scrollIntoView({block:"center"}); return; }
    // 用 Google 找：新分頁開了以後，這一格清空等貼 BGG 網址（跟新增遊戲一樣，回來長按貼上）
    const gg = t.closest("[data-iog]"); if (gg) { const k = +gg.dataset.iog; setTimeout(() => { const q = d.querySelector(`[data-ioq="${k}"]`), ul = d.querySelector(`[data-iocs="${k}"]`); if (!q) return; IOQ[k] = ""; q.value = ""; q.placeholder = "在這裡貼上 BGG 網址";
      if (ul) ul.innerHTML = '<li class="none">在 Google 點進 BGG 的遊戲網頁、複製網址，回來長按上面的框貼上，就會列出那一款。</li>'; }, 400); return; }
    const cl = t.closest("[data-iocl]"); if (cl) { IOOPEN.delete(+cl.dataset.iocl); ioPaint(); return; }
  });
  // 在選單裡重新搜尋：只換候選清單，輸入框不重畫（打字不會被打斷）
  d.addEventListener("input", e => {
    const q = e.target.closest("[data-ioq]"); if (q) { const k = +q.dataset.ioq; IOQ[k] = q.value; const ul = d.querySelector(`[data-iocs="${k}"]`); if (ul) ul.innerHTML = ioCandHTML(k, ioSug(q.value)); const g = d.querySelector(`[data-iog="${k}"]`); if (g) g.href = gURL(q.value.trim() || IO.T.items.find(it => it.k === k).name); return; }
    if (e.target.id === "io-txt") { $("#io-clr").hidden = !e.target.value; if (ioHtml && e.target.value !== ioHtml.text) ioHtml = null; }
  });
  // 貼上：試算表複製的有 HTML 表格就照格子讀，貼好馬上檢查
  $("#io-txt").addEventListener("paste", e => {
    const h = !e.target.value.trim() && e.clipboardData && e.clipboardData.getData("text/html"), rows = h && /<table/i.test(h) ? ioHtmlRows(h) : null;   // 框裡本來有字就照文字讀
    setTimeout(() => { const v = $("#io-txt").value; ioHtml = rows ? {text:v, rows} : null; $("#io-clr").hidden = !v; if (v.trim()) ioCheckText(); }, 0);
  });
  $("#io-file").addEventListener("change", e => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) ioReadFile(f).catch(x => { console.error(x); toast("讀不到這個檔案"); }); });
  // 使用說明「從試算表匯入」的欄位表：直接用 IOC 產生
  const tb = $("#h-iocols"); if (tb) tb.innerHTML = IOV.map(c => `<tr><td>${c[1]}</td><td>${esc(c[3])}</td></tr>`).join("");
}

/* ---------- clicks ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest ? e.target : null; if (!el) return;
  const bc = el.closest("[data-bgacp]"); if (bc) { const n = (profiles[bc.dataset.bgacp] || {}).bga; if (n) copyText(n).then(ok => toast(ok ? `已複製「${n}」，到 BGA 搜尋就能加好友` : `BGA 名稱：${n}`)); return; }
  if (el.closest("[data-acbga]")) { if (me) { $("#meBtn").click(); setTimeout(() => $("#ac-bgas").scrollIntoView({block:"start"}), 50); } return; }
  const s = el.closest("[data-rate]"); if (s) { setRate(s, rateAt(s, e.clientX)); return; }
  const tg = el.closest("[data-tag]"); if (tg) { const t = tg.dataset.tag; edTags = edTags.includes(t) ? edTags.filter(x => x !== t) : [...edTags, t]; tg.setAttribute("aria-pressed", edTags.includes(t)); return; }
  const o = el.closest("[data-open]"); if (o) { if (add.open) add.close(); openEd(o.dataset.open); return; }
  const gm = el.closest("[data-game]"); if (gm) { openGame(gm.dataset.game); return; }
  const bo = el.closest("[data-br]"); if (bo) { brOpen(+bo.dataset.br); return; }
  const p = el.closest("[data-pick]"); if (p) { const id = p.dataset.pick, bid = +p.dataset.bgg || 0; add.close(); if (bid && !mine[id] && !shared[id] && !CATI[id] && !COMM[id]) pickBGG(bid); else openGame(id); return; }
  const ad = el.closest("[data-add]"); if (ad) { openAdd(ad.dataset.add); return; }
  if (el.closest("[data-io]")) { ioOpen(); return; }
  const x = el.closest("[data-close]"); if (x) { x.closest("dialog").close(); return; }
  if (el.tagName === "DIALOG") el.close();
});
$("#q").addEventListener("input", () => { if (view === "home") { if ($("#q").value.trim()) location.hash = "all"; } else if (view === "fshelf") { if ($("#q").value.trim()) location.hash = "friends"; } else if (view === "friends") { PG.feed = 0; renderFriends(); } else if (view === "places") renderPlaces(); else if (view === "browse") { brShown = BR_N; paintBrowse(); } else if (view === "meet") { ptShown = PT_N; renderMeet(); } else renderList(); });

/* ---------- account ---------- */
$("#meBtn").addEventListener("click", () => { $("#ac-name").value = myName(); paintBgaForm(); $("#ac-email").textContent = me.email + (isAdmin(me.uid) ? "・管理者" : ""); $("#ac-uid").textContent = me.uid; acct.showModal();
  if (amAdmin()) { paintCG(); loadIndex(); } });
$("#ac-save").addEventListener("click", async () => {
  const n = $("#ac-name").value.trim().slice(0,20); if (!n) return;
  try { await api.saveProfile(me.uid, profileDoc({name:n})); toast("暱稱已更新"); acct.close(); }
  catch (e) { toast("暱稱沒有更新成功，請再試一次"); }
});
// BGA（Board Game Arena）帳號：名稱必填；個人頁網址選填，只存 player?id= 後面的數字，朋友就能直接點開
function paintBgaForm(){
  const p = (me && profiles[me.uid]) || {};
  $("#ac-bga").value = p.bga || ""; $("#ac-bgau").value = p.bgaId ? bgaURL(p.bgaId).replace("https://", "") : "";
  $("#ac-bgadel").hidden = !p.bga;
}
async function saveBga(n, id){
  try { await api.saveProfile(me.uid, profileDoc({bga:n, bgaId:id})); paintBgaForm(); toast(n ? "BGA 帳號已更新，朋友在「朋友」頁看得到" : "已清除 BGA 帳號"); }
  catch (e) { console.error(e); toast("BGA 帳號沒有存成功，請再試一次"); }
}
$("#ac-bgasave").addEventListener("click", () => {
  const ni = $("#ac-bga"), ui = $("#ac-bgau");
  let n = ni.value.trim(), u = ui.value.trim();
  if (/boardgamearena\.com|^\d+$/i.test(n)) { if (!u) ui.value = u = n; ni.value = n = ""; }   // 網址或編號貼到名稱那格：移到網址那格
  const id = bgaIdFrom(u);
  if (id === null) { toast("看不懂這個網址，請貼 BGA 個人頁的網址（裡面有 player?id=）"); ui.focus(); return; }
  if (!n) { toast(id ? "也請填 BGA 上的名稱，朋友才認得出是你" : "請填 BGA 上的名稱"); ni.focus(); return; }
  if (n.length > 40) { toast("BGA 名稱最多 40 個字"); ni.focus(); return; }
  saveBga(n, id);
});
$("#ac-bgadel").addEventListener("click", () => saveBga("", ""));
$("#ac-uidcp").addEventListener("click", async () => { try { await navigator.clipboard.writeText(me.uid); toast("已複製使用者 ID"); } catch (e) { const r = document.createRange(); r.selectNodeContents($("#ac-uid")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } });
$("#ac-out").addEventListener("click", async () => { acct.close(); await api.signOut(); });

/* ---------- meeple colour ---------- */
function profileDoc(ch){
  const p = profiles[me.uid] || {}, o = {name:p.name || myName(), created:p.created || Date.now(), upd:Date.now()};
  const c = okColor(p.color); if (c) o.color = c;
  if (p.bga) { o.bga = p.bga; if (p.bgaId) o.bgaId = p.bgaId; }
  Object.assign(o, ch);
  if (!o.bga) delete o.bga;                    // 沒填 BGA 名稱就不存 BGA（整份覆蓋，清除就是拿掉欄位）
  if (!o.bga || !o.bgaId) delete o.bgaId;
  return o;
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
  me = null; madeProfile = false; mine = {}; PTS = {}; INV = {}; PTF = null; if (ptD.open) ptD.close(); SCBK = ""; scHeld = false; SCS = []; SC = null; clearTimeout(scsT); scsT = 0; scsFly.clear(); if (scD.open) scD.close(); SHELF = {played:[], want:[]}; arr = null; SHELVES = {}; shelvesOK = shelvesErr = false; clearTimeout(shSyncT); clearTimeout(scpT); scpT = 0; SCPUB = {}; SCMY = null; scgOK = scgMig = false; reviews = {}; profiles = {}; shared = {}; COMM = {}; REV1 = []; C2B = {}; B2C = {}; SAME = {}; sharedOK = sharedErr = false; ready = {mine:false, rev:false}; online = false;
  document.querySelectorAll(".in-only").forEach(x => { x.hidden = true; });
  $("#gateBand").hidden = true; REQS = {}; MEMBERS = {}; INVITE = ""; PL = new Map(); GKEY = ""; $("#meBtn").classList.remove("dot"); $("#ac-gate").hidden = true; $("#ac-cg").hidden = true; $("#ac-gp").hidden = true;
  $("#authBand").hidden = false; $("#shelfBand").hidden = true; $("#view").innerHTML = ""; warn(""); setMode();
  renderDemo();
}
/* ---------- 只讓朋友使用 ----------
   管理者打開 config/gate 後，要在 members 名單裡才能用。不在名單的人登入後看到加入畫面：輸入邀請碼馬上加入，或送申請等管理者核准。
   真正擋資料的是 firestore.rules 的 member()；這裡只是決定要顯示哪個畫面 */
let GATE = {on:false}, REQS = {}, MEMBERS = {}, INVITE = "", REMOVED = new Set();   // REMOVED：管理者移除過的人，重新打開限制時不會被自動加回來
const inviteCode = () => { const q = new URLSearchParams(location.search).get("invite"); if (q) try { sessionStorage.setItem("bgb-invite", q.trim()); } catch (_) {}
  try { return (q || sessionStorage.getItem("bgb-invite") || "").trim(); } catch (_) { return (q || "").trim(); } };
async function canUse(u){
  if (isAdmin(u.uid)) return true;
  let g = null; try { g = await api.get("config", "gate"); } catch (e) { console.error(e); return true; }   // 讀不到（離線）就先讓他用，資料庫規則會把關
  GATE = {on:!!(g && g.on)};
  if (!GATE.on) return true;
  try { if (await api.get("members", u.uid)) return true; } catch (e) { console.error(e); }
  const code = inviteCode(); if (code && await joinCode(u, code, true)) return true;   // 從邀請連結進來：自動加入
  return false;
}
async function joinCode(u, code, quiet){
  const er = $("#gt-err"); if (!quiet) er.textContent = "";
  if (code.length < 4) { if (!quiet) er.textContent = "邀請碼至少 4 個字。"; return false; }
  try {
    await api.commit([{t:"set", p:["members", u.uid], data:{at:Date.now(), name:(u.name || (u.email || "").split("@")[0] || "朋友").slice(0, 40), code, via:"code"}}]);
    try { sessionStorage.removeItem("bgb-invite"); } catch (_) {}
    return true;
  } catch (e) { console.error(e); if (!quiet) er.textContent = e && e.code === "permission-denied" ? "邀請碼不對，請再跟朋友確認一次。" : "加入失敗（" + ((e && e.code) || "") + "），請再試一次。"; return false; }
}
function showGate(u){
  $("#authBand").hidden = true; $("#shelfBand").hidden = true; $("#view").innerHTML = ""; $("#gateBand").hidden = false;
  $("#gt-email").textContent = u.email || u.name || "這個帳號"; $("#gt-code").value = inviteCode(); $("#gt-err").textContent = "";
  $("#gt-asked").hidden = true; $("#gt-ask").hidden = false;
  api.get("requests", u.uid).then(r => { if (r && me === u) { $("#gt-asked").hidden = false; $("#gt-ask").hidden = true; } }).catch(() => {});
}
$("#gt-join").addEventListener("click", async () => { const u = me, b = $("#gt-join"); if (!u) return; b.disabled = true;
  if (await joinCode(u, $("#gt-code").value.trim())) { $("#gateBand").hidden = true; startApp(u); } b.disabled = false; });
$("#gt-code").addEventListener("keydown", e => { if (e.key === "Enter") $("#gt-join").click(); });
$("#gt-ask").addEventListener("click", async () => {
  const u = me, b = $("#gt-ask"); if (!u) return; b.disabled = true; $("#gt-err").textContent = "";
  try { await api.commit([{t:"set", p:["requests", u.uid], data:{name:(u.name || (u.email || "").split("@")[0] || "朋友").slice(0, 40), email:(u.email || "").slice(0, 120), at:Date.now()}}]); $("#gt-asked").hidden = false; b.hidden = true; }
  catch (e) { console.error(e); $("#gt-err").textContent = "送出失敗（" + ((e && e.code) || "") + "），請再試一次。"; }
  b.disabled = false;
});
$("#gt-out").addEventListener("click", () => api.signOut());
// 等核准的人回到這個畫面時（切回 App），再看一次是不是已經核准了
document.addEventListener("visibilitychange", async () => {
  if (document.visibilityState !== "visible" || !me || $("#gateBand").hidden) return;
  const u = me; if (await canUse(u) && me === u) { $("#gateBand").hidden = true; startApp(u); }
});
async function signedIn(u){
  me = u; $("#authBand").hidden = true;
  if (!(await canUse(u))) { if (me === u) showGate(u); return; }
  if (me === u) startApp(u);
}
function startApp(u){
  scsLoad(u.uid);
  $("#gateBand").hidden = true;
  document.querySelectorAll(".in-only").forEach(x => { x.hidden = false; });
  $("#authBand").hidden = true;
  const err = e => { console.error(e); warn("讀不到雲端資料（" + ((e && e.code) || "unknown") + "）。" + (e && e.code === "permission-denied" ? "資料庫規則可能還沒發布，請到 Firebase → Firestore Database →「規則」貼上最新版並發布。" : "請重新整理頁面，一直這樣的話截圖給網站管理者。")); };
  subs.push(api.watchMine(u.uid, (o, cache) => { const n = {}; for (const k in o) if (okId(k)) n[k] = norm(o[k]); mine = n; ptFromCloud(o); scsFromCloud(o, cache); const sh = o.__shelf || {}; SHELF = {played:ids0(sh.played), want:ids0(sh.want)}; tierFromCloud(o.__tier); scgFromCloud(o.__sc, cache); ready.mine = true; online = !cache; refresh(); }, err));
  subs.push(api.watchReviews(o => { const n = {}; for (const k in o) n[k] = normRev(o[k]); reviews = n; ready.rev = true; buildComm(); refresh(); }, err));
  subs.push(api.watchProfiles(o => { const n = {}; for (const k in o) n[k] = {name:s0(o[k] && o[k].name, 20), created:numv(o[k] && o[k].created) || 0, color:okColor(o[k] && o[k].color), bga:s0(o[k] && o[k].bga, 40).trim(), bgaId:okBgaId(o[k] && o[k].bgaId)}; profiles = n; ensureProfile(); { const mc = me && profiles[me.uid] && profiles[me.uid].color; if (mc) try { localStorage.setItem(MPKEY, mc); } catch (e) {} } $("#meN").textContent = myName(); $("#meI").textContent = first(myName()); setMp(myColor()); refresh(); }, err));
  subs.push(api.watchQ("invites", "to", u.uid, o => { invFrom(o); refresh(); }, e => { console.error(e); INV = {}; }));
  subs.push(api.watchColl("places", o => { setPL(o); buildComm(); refresh(); if (!plD.contains(document.activeElement) || !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)) paintPL(); }, e => console.error(e)));
  subs.push(api.watchColl("scitems", scPubFrom, e => { console.error(e); SCPUB = {}; SCMY = null; }));   // 大家寫的計分項目；讀不到就只用自己的
  subs.push(api.watchColl("shelves", o => { const n = {}; for (const k in o) n[k] = normShelf(o[k]); SHELVES = n; shelvesOK = true; shelvesErr = false;
    const mf = spfByKey(n[u.uid] && n[u.uid].font); if (mf && mf !== SPF) setMyFont(mf);   // 帳號上存的字體（別的裝置選的）優先
    refresh(); }, e => { console.error(e); shelvesOK = false; shelvesErr = true; refresh(); }));
  subs.push(api.watchGames(o => { const n = {}; for (const k in o) if (okId(k)) n[k] = normMeta(o[k]);
    const same = sharedOK && JSON.stringify(n) === JSON.stringify(shared); shared = n; sharedOK = true;     // 第一次讀到、或有人改過才重畫（書櫃在等這份資料）
    if (relink()) { buildComm(); refresh(); paintCG(); } else if (!same) refresh(); else migrateMine(); }, e => { err(e); if (!sharedOK) { sharedErr = true; refresh(); } }));
  $("#meN").textContent = myName(); $("#meI").textContent = first(myName()); setMp(myColor()); $("#mpBtn").disabled = false;
  if (isAdmin(u.uid)) watchGate(err);
  $("#ac-cg").hidden = !isAdmin(u.uid); $("#ac-gp").hidden = !isAdmin(u.uid);
  route();
}
// 管理者：看申請和朋友名單（我的帳號裡），有人申請時頭像上出現紅點
function watchGate(err){
  api.get("config", "gplaces").then(v => { GKEY = s0(v && v.key, 100); paintGP(); }).catch(e => console.error(e));
  api.get("config", "gate").then(g => { GATE = {on:!!(g && g.on)}; paintGate(); }).catch(e => console.error(e));
  api.get("config", "invite").then(v => { INVITE = (v && v.code) || ""; paintGate(); }).catch(e => console.error(e));
  api.get("config", "removed").then(v => { REMOVED = new Set((v && v.uids) || []); paintGate(); }).catch(e => console.error(e));
  subs.push(api.watchColl("requests", o => { REQS = o; paintGate(); }, e => console.error(e)));
  subs.push(api.watchColl("members", o => { MEMBERS = o; paintGate(); }, e => console.error(e)));
}
const inviteLink = c => location.origin + location.pathname + "?invite=" + encodeURIComponent(c);
// 管理者的設定要等雲端確認才算數；網路卡住時不要一直等，20 秒就停下來說清楚
const waitCloud = (p, ms = 20000) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error("timeout"), {code:"timeout"})), ms))]);
const gateWhy = x => x && x.code === "timeout" ? "網路太慢，等了 20 秒雲端還沒回應" : x && x.code === "permission-denied" ? "資料庫規則擋下來了" : "出錯了（" + ((x && x.code) || "") + "）";
function paintGate(){
  if (!me || !isAdmin(me.uid)) return;
  const rq = Object.entries(REQS).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)), mem = Object.entries(MEMBERS);
  $("#meBtn").classList.toggle("dot", rq.length > 0);
  $("#ac-gate").hidden = false;
  $("#gt-on").checked = GATE.on;
  $("#gt-onst").textContent = GATE.on ? "已打開：不在朋友名單裡的人登入後，要輸入邀請碼或等你核准。" : "還沒打開：任何 Google 帳號登入都能用。打開時，現在已經在用的人會自動加進朋友名單。";
  if (document.activeElement !== $("#gt-inv")) $("#gt-inv").value = INVITE;
  $("#gt-linkp").hidden = !INVITE; $("#gt-link").textContent = INVITE ? inviteLink(INVITE) : "";
  $("#gt-rqn").textContent = rq.length ? rq.length + " 人" : "";
  $("#gt-rq").innerHTML = rq.length ? rq.map(([uid, r]) => `<li><span><b>${esc(r.name || "朋友")}</b><small>${esc(r.email || "")}・${fmtT(r.at)}</small></span><button type="button" class="btn" data-gok="${esc(uid)}">核准</button><button type="button" class="btn ghost" data-gno="${esc(uid)}">拒絕</button></li>`).join("") : '<li class="none">沒有人在等。</li>';
  const nm = uid => (profiles[uid] && profiles[uid].name) || (MEMBERS[uid] && MEMBERS[uid].name) || "朋友";
  $("#gt-mn").textContent = mem.length ? mem.length + " 人" : "";
  $("#gt-mem").innerHTML = mem.length ? mem.sort((a, b) => nm(a[0]).localeCompare(nm(b[0]), "zh-Hant")).map(([uid, m]) => `<li><span><b>${esc(nm(uid))}</b><small>${{code:"用邀請碼加入", approved:"管理者核准", existing:"打開限制前就在用"}[m.via] || ""}${m.at ? "・" + fmtT(m.at) : ""}</small></span>${isAdmin(uid) ? "<small>管理者</small>" : `<button type="button" class="btn ghost" data-grm="${esc(uid)}">移除</button>`}</li>`).join("") : '<li class="none">還沒有人。打開「只讓朋友使用」時，現在在用的人會自動加進來。</li>';
}
$("#gt-on").addEventListener("change", async e => {
  const on = e.target.checked, st = $("#gt-onst"); e.target.disabled = true;
  try {
    if (on) {
      // 先把現在已經在用的人（有暱稱或有評分記錄的）都加進朋友名單，才不會把大家鎖在外面
      // 被你移除過的人不會再加回來（他們要用邀請碼或等你核准）
      const uids = new Set([me.uid, ...Object.keys(profiles), ...Object.values(reviews).map(r => r.uid)].filter(x => x && !MEMBERS[x] && !REMOVED.has(x)));
      st.textContent = `把現在在用的 ${uids.size} 人加進朋友名單…`;
      const ops = [...uids].map(uid => ({t:"set", p:["members", uid], data:{at:Date.now(), name:((profiles[uid] && profiles[uid].name) || "朋友").slice(0, 40), via:"existing"}}));
      if (ops.length) await waitCloud(api.commit(ops));
      st.textContent = "朋友名單好了，正在打開限制…";
    }
    await waitCloud(api.commit([{t:"set", p:["config", "gate"], data:{on, upd:Date.now()}}]));
    GATE = {on}; e.target.disabled = false; paintGate(); toast(on ? "已打開：只讓朋友使用" : "已關閉：任何人登入都能用");
  } catch (x) {
    console.error(x); e.target.checked = !on; e.target.disabled = false; paintGate();
    st.textContent = `${gateWhy(x)}，所以${on ? "還沒打開" : "還沒關掉"}，大家都不受影響。請換個網路（例如 Wi-Fi）再按一次。`;
  }
});
$("#gt-new").addEventListener("click", () => { const A = "abcdefghjkmnpqrstuvwxyz23456789"; $("#gt-inv").value = Array.from({length:8}, () => A[Math.floor(Math.random() * A.length)]).join(""); });
$("#gt-invsave").addEventListener("click", async () => {
  const c = $("#gt-inv").value.trim(); if (c && c.length < 4) return toast("邀請碼至少 4 個字");
  const b = $("#gt-invsave"); b.disabled = true; b.textContent = "儲存中…";
  try { await waitCloud(api.commit([{t:"set", p:["config", "invite"], data:{code:c, upd:Date.now()}}])); INVITE = c; paintGate(); toast(c ? "邀請碼存好了，舊的邀請碼不能再用" : "已拿掉邀請碼，只能等你核准"); }
  catch (x) { console.error(x); toast(gateWhy(x) + "，邀請碼沒有存到，請再按一次"); }
  b.disabled = false; b.textContent = "儲存";
});
$("#gt-copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(inviteLink(INVITE)); toast("已複製邀請連結"); } catch (_) { toast("複製不了，請長按連結手動複製"); } });
// 分享：跳出手機的分享選單（LINE、訊息…），電腦上沒有分享選單就改成複製
$("#gt-share").addEventListener("click", async () => {
  const url = inviteLink(INVITE), text = "一起來桌遊吧記錄玩過的桌遊！點連結用 Google 登入就會自動加入：";
  if (navigator.share) { try { await navigator.share({title:"桌遊吧", text, url}); } catch (_) {} return; }
  try { await navigator.clipboard.writeText(text + url); toast("已複製邀請訊息，貼給朋友就好"); } catch (_) { toast("複製不了，請長按連結手動複製"); }
});
let gRmArm = "";
$("#ac-gate").addEventListener("click", async e => {
  const ok = e.target.closest("[data-gok]"), no = e.target.closest("[data-gno]"), rm = e.target.closest("[data-grm]");
  try {
    if (ok) { const uid = ok.dataset.gok, r = REQS[uid] || {}; ok.disabled = true;
      const back = REMOVED.has(uid) ? [{t:"set", p:["config", "removed"], data:{uids:[...REMOVED].filter(x => x !== uid), upd:Date.now()}}] : [];
      await waitCloud(api.commit([{t:"set", p:["members", uid], data:{at:Date.now(), name:(r.name || "朋友").slice(0, 40), via:"approved"}}, {t:"del", p:["requests", uid]}, ...back]));
      if (back.length) REMOVED.delete(uid); toast(`已核准「${r.name || "朋友"}」`); }
    if (no) { const uid = no.dataset.gno; no.disabled = true; await waitCloud(api.commit([{t:"del", p:["requests", uid]}])); toast("已拒絕"); }
    if (rm) { const uid = rm.dataset.grm;
      if (gRmArm !== uid) { gRmArm = uid; rm.textContent = "確定移除？"; return; }
      gRmArm = ""; rm.disabled = true;
      await waitCloud(api.commit([{t:"del", p:["members", uid]}, {t:"set", p:["config", "removed"], data:{uids:[...new Set([...REMOVED, uid])], upd:Date.now()}}]));
      REMOVED.add(uid); toast("已移除，他之後要用邀請碼或等你核准才能再加入"); }
  } catch (x) { console.error(x); toast(gateWhy(x) + "，沒有成功，請再按一次"); paintGate(); }
});

/* ---------- 管理者：整理朋友手動新增的遊戲 ----------
   朋友在遊戲庫找不到就會自己新增（c-），常常跟 BGG 上的遊戲重複（例如「Got Five」跟 BGG 的「五猜繽紛 Got Five!」）。
   管理者找到 BGG 上的同一款就「連到 BGG」：只改 games/{c-id}（寫上 bggId，fix 裡放 "bggId" 鎖住），遊戲 ID 不變，
   所以大家的評分、心得、遊玩記錄都不動；原本朋友填的資料留在文件裡，取消連結就恢復 */
const cgD = $("#cgD"), lkD = $("#lkD");
let CGTAB = "todo", LK = null, cgArm = "";
// 手動新增的遊戲：共用遊戲資料裡的 c-，加上只剩朋友記錄的 c-
const customIds = () => [...new Set([...Object.keys(shared), ...Object.keys(COMM)])].filter(id => /^c-/.test(id) && okId(id));
const recN = id => (COMM[id] && COMM[id].list.length) || 0;
const cgName = id => (shared[id] && shared[id].zh) || (COMM[id] && COMM[id].zh) || "未命名";
const rankTxt = k => k ? "BGG 第 " + k.toLocaleString("en-US") + " 名" : "";
// 建議：名字一模一樣（不分大小寫、空白、標點，簡體當繁體）的 BGG 遊戲
let IDXN = null;
function nameIndex(){
  if (IDXN || !IDX) return IDXN;
  IDXN = new Map(); const put = (k, g) => { if (k.length < 2) return; const L = IDXN.get(k) || []; if (!L.includes(g)) L.push(g); IDXN.set(k, L); };
  for (const g of IDX) { put(g.ne, g); for (const z of (g.zs || "").split("|")) put(normQ(z.replace(/[(（].*?[)）]/g, "")), g); }
  return IDXN;
}
function suggestBGG(id){
  const ix = nameIndex(); if (!ix) return null;
  const s = shared[id] || COMM[id] || {}, keys = [...new Set([s.zh, s.en].map(normQ).filter(k => k.length >= 2))];
  return keys.flatMap(k => ix.get(k) || []).filter(g => gidOf(g.id) !== id).sort((a, b) => (a.rank || 1e9) - (b.rank || 1e9))[0] || null;
}
// 朋友也手動新增過同名的：只在該合過去的那款（記錄少的；一樣多就是比較晚新增的）提示，另一款不提示
const cgKeys = id => { const s = shared[id] || COMM[id] || {}; return [...new Set([s.zh, s.en].map(normQ).filter(k => k.length >= 2))]; };
function dupOf(id, ids){
  const ks = cgKeys(id); if (!ks.length) return "";
  return ids.filter(o => o !== id && !SAME[o] && cgKeys(o).some(k => ks.includes(k)))
    .filter(o => recN(id) < recN(o) || (recN(id) === recN(o) && id > o)).sort((a, b) => recN(b) - recN(a) || (a < b ? -1 : 1))[0] || "";
}
const idxRow = bid => (IDX || []).find(g => g.id === bid) || null;
// 連到的 BGG 那款叫什麼（列表上寫「連到 BGG：…」）
const linkedName = id => { const b = linkBid(id), x = BX[id] || {}, r = idxRow(b) || {}; return [x.n || r.en || "BGG #" + b, x.y || r.year].filter(Boolean).join("，"); };
function openCG(){ CGTAB = "todo"; cgArm = ""; cgD.showModal(); paintCG(); cgD.querySelector(".db").scrollTop = 0; loadIndex(); }
function paintCG(){
  if (!me || !amAdmin()) return;
  const ids = customIds(), merged = ids.filter(id => SAME[id]), live = ids.filter(id => !SAME[id]);
  const todo = live.filter(id => !linkBid(id) && !noBGG(id)), linked = live.filter(id => linkBid(id)), none = live.filter(id => !linkBid(id) && noBGG(id)), done = [...linked, ...merged];
  const sug = new Map(todo.map(id => [id, suggestBGG(id)])), ns = [...sug.values()].filter(Boolean).length;
  const dup = new Map([...todo, ...none].map(id => [id, dupOf(id, live)])), nd = [...dup.values()].filter(Boolean).length;
  $("#cg-st").textContent = !ids.length ? "朋友還沒有自己新增過遊戲。"
    : (todo.length ? `還沒整理的有 ${todo.length} 款${ns ? `，其中 ${ns} 款在 BGG 上有同名的遊戲` : ""}` : "都整理好了") + (nd ? `；${nd} 款跟別人手動新增的同名` : "") + (linked.length ? `；已連到 BGG ${linked.length} 款` : "") + (merged.length ? `；合到別款 ${merged.length} 款` : "") + (none.length ? `；找過 BGG 上沒有的 ${none.length} 款` : "") + "。";
  if (!cgD.open) return;
  $("#cgTabs").innerHTML = [["todo", "待整理", todo], ["done", "已整理", done], ["none", "找不到", none]].map(([k, l, L]) => `<button type="button" data-cgtab="${k}" aria-pressed="${CGTAB === k}">${l} ${L.length}</button>`).join("");
  const upd = id => (shared[id] && shared[id].eupd) || 0;
  const head = (id, info, cover) => `<button type="button" class="cgo" data-game="${esc(id)}">${coverHTML({id, zh:cgName(id), cover}, "sm")}<span><b>${esc(cgName(id))}</b><small>${esc(info.filter(Boolean).join(" · "))}</small></span></button>`;
  const who = id => { const by = adderOf(id), n = recN(id); return [by ? acctName(by) + " 新增" : "", n ? n + " 人有記錄" : "沒有人公開記錄"]; };
  let h;
  // 朋友也手動新增過同名的：合過去
  const dupBox = id => { const o = dup.get(id); if (!o) return "";
    return `<div class="cgs"><span>${esc(adderOf(o) ? acctName(adderOf(o)) : "朋友")}也新增過<b>${esc(cgName(o))}</b><small>${esc([recN(o) ? recN(o) + " 人有記錄" : "", linkBid(o) ? "已連到 BGG" : noBGG(o) ? "BGG 上沒有" : ""].filter(Boolean).join(" · ") || "手動新增")}</small></span><button type="button" class="btn sm" data-cgsm="${esc(id)}" data-to="${esc(o)}">合過去</button></div>`; };
  const smBtn = id => `<button type="button" class="lnk" data-cgsm="${esc(id)}">跟別款是同一款</button>`;
  if (CGTAB === "todo") {
    const L = todo.sort((a, b) => !!(sug.get(b) || dup.get(b)) - !!(sug.get(a) || dup.get(a)) || recN(b) - recN(a) || upd(b) - upd(a));
    h = L.map(id => { const g = sug.get(id), gn = g ? zhPick(g.zs) || g.en : "";
      return `<li>${head(id, [...who(id), upd(id) ? fmtT(upd(id)) : ""], libCover(id))}`
        + (g ? `<div class="cgs"><span>BGG 上有同名的<b>${esc(gn)}</b><small>${esc([g.en !== gn ? g.en : "", g.year || "", rankTxt(g.rank)].filter(Boolean).join(" · "))}</small></span><button type="button" class="btn sm" data-cgpick="${esc(id)}" data-bid="${g.id}">連過去</button></div>` : "")
        + dupBox(id)
        + `<div class="cga"><button type="button" class="lnk" data-cglk="${esc(id)}">${g ? "不是這款，找別款" : "找 BGG 上的這款"}</button><button type="button" class="lnk" data-cgno="${esc(id)}">BGG 上找不到</button>${smBtn(id)}</div></li>`; }).join("")
      || `<li class="none">${done.length || none.length ? "都整理好了，沒有還沒看過的手動新增遊戲。" : "朋友還沒有自己新增過遊戲。"}</li>`;
    if (!IDX) h = '<li class="none">正在載入 BGG 遊戲清單…</li>' + h;
  } else if (CGTAB === "none") {
    h = none.sort((a, b) => !!dup.get(b) - !!dup.get(a) || upd(b) - upd(a)).map(id => `<li>${head(id, ["找過了，BGG 上沒有", ...who(id)], libCover(id))}${dupBox(id)}<div class="cga"><button type="button" class="lnk" data-cglk="${esc(id)}">再找找看</button><button type="button" class="lnk" data-cgre="${esc(id)}">移回待整理</button>${smBtn(id)}</div></li>`).join("")
      || '<li class="none">還沒有標成「BGG 上找不到」的遊戲。在待整理按「BGG 上找不到」，就會移到這裡，下次不用再找。</li>';
  } else {
    needBX(linked, true);
    h = done.sort((a, b) => upd(b) - upd(a)).map(id => SAME[id]
      ? `<li>${head(id, [`合到「${cgName(SAME[id])}」`, adderOf(id) ? acctName(adderOf(id)) + " 新增" : ""], shared[id] && shared[id].cover)}<div class="cga"><button type="button" class="lnk" data-cgus="${esc(id)}">${cgArm === id ? "確定取消合併？" : "取消合併"}</button></div></li>`
      : `<li>${head(id, ["連到 BGG：" + linkedName(id), ...who(id)], libCover(id))}<div class="cga"><button type="button" class="lnk" data-cglk="${esc(id)}">改連別款</button><button type="button" class="lnk" data-cgun="${esc(id)}">${cgArm === id ? "確定取消？會改回朋友填的資料" : "取消連結"}</button></div></li>`).join("")
      || '<li class="none">還沒有整理好的遊戲：連到 BGG 或合到別款的會列在這裡。</li>';
  }
  $("#cgL").innerHTML = h;
}
$("#cg-open").addEventListener("click", openCG);
// 管理者：Google 地點 API 金鑰（config/gplaces，只有管理者讀得到）
function paintGP(){
  if (!me || !amAdmin()) return;
  $("#gp-st").textContent = GKEY ? `已設定（結尾 ${GKEY.slice(-4)}），整理桌遊店時可以「用 Google 帶入」。` : "還沒設定。";
  $("#gp-del").hidden = !GKEY;
}
async function saveGP(key){
  try { await waitCloud(api.commit([{t:"set", p:["config", "gplaces"], data:{key, upd:Date.now()}}])); GKEY = key; $("#gp-key").value = ""; paintGP(); toast(key ? "金鑰存好了，只有管理者讀得到" : "已拿掉金鑰"); }
  catch (x) { console.error(x); toast(gateWhy(x) + "，沒有存到，請再按一次"); }
}
$("#gp-save").addEventListener("click", () => {
  const k = $("#gp-key").value.trim();
  if (!/^[A-Za-z0-9_-]{20,100}$/.test(k)) { toast("金鑰看起來不對：通常是 AIza 開頭、39 個英數字"); return; }
  saveGP(k);
});
$("#gp-del").addEventListener("click", () => saveGP(""));
cgD.addEventListener("click", async e => {
  const tb = e.target.closest("[data-cgtab]"); if (tb) { CGTAB = tb.dataset.cgtab; cgArm = ""; paintCG(); return; }
  const pk = e.target.closest("[data-cgpick]"); if (pk) { openLink(pk.dataset.cgpick, +pk.dataset.bid); return; }
  const lk = e.target.closest("[data-cglk]"); if (lk) { openLink(lk.dataset.cglk); return; }
  const sm = e.target.closest("[data-cgsm]"); if (sm) { openSame(sm.dataset.cgsm, sm.dataset.to); return; }
  const us = e.target.closest("[data-cgus]");
  if (us) { const id = us.dataset.cgus; if (cgArm !== id) { cgArm = id; paintCG(); return; }
    cgArm = ""; us.disabled = true;
    try { await setSame(id, ""); toast(`「${cgName(id)}」取消合併，之後搜尋會再出現（已經搬過去的記錄不會搬回來）`); } catch (x) { console.error(x); toast(gateWhy(x) + "，沒有取消成功，請再按一次"); paintCG(); }
    return; }
  const no = e.target.closest("[data-cgno], [data-cgre]");
  if (no) { const id = no.dataset.cgno || no.dataset.cgre, on = !!no.dataset.cgno; no.disabled = true;
    try { await setNoBGG(id, on); toast(on ? `「${cgName(id)}」標成 BGG 上找不到，移到「找不到」` : `「${cgName(id)}」移回待整理`); }
    catch (x) { console.error(x); toast(gateWhy(x) + "，沒有存到，請再按一次"); paintCG(); }
    return; }
  const un = e.target.closest("[data-cgun]");
  if (un) {
    const id = un.dataset.cgun; if (cgArm !== id) { cgArm = id; paintCG(); return; }
    cgArm = ""; un.disabled = true;
    try { await setLink(id, 0); toast(`「${cgName(id)}」已改回朋友填的資料`); } catch (x) { console.error(x); toast(gateWhy(x) + "，沒有取消成功，請再按一次"); paintCG(); }
  }
});
// 連到 BGG：先找 BGG 上的那一款（搜尋或貼連結），選了再確認
function openLink(cid, bid){
  LK = {cid, bid:0, q:cgName(cid), mode:"bgg"}; $("#lk-ok").textContent = "連過去";
  if (bid) pickLK(bid); else renderLK();
  if (!lkD.open) lkD.showModal();
  lkD.querySelector(".db").scrollTop = 0; loadIndex();
}
function renderLK(){
  const {cid} = LK, by = adderOf(cid), n = recN(cid);
  LK.bid = 0; $("#lkT").textContent = linkBid(cid) ? "改連 BGG 的哪一款？" : "連到 BGG 的哪一款？"; $("#lkF").hidden = true;
  $("#lkB").innerHTML = `<p class="hint">「${esc(cgName(cid))}」是${by ? esc(acctName(by)) : "朋友"}自己新增的${n ? `，${n} 人有記錄` : ""}。選 BGG 上的同一款，遊戲資料就改用 BGG 的；大家的評分、心得和遊玩記錄都不會動。</p>
<label>搜尋 BGG 上的遊戲<input id="lk-q" type="search" value="${esc(LK.q)}" placeholder="中文、英文，或貼 BGG 連結" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>
<p class="lkhd" id="lk-hd"></p><ul class="res" id="lk-res"></ul>`;
  paintLKRes();
}
function paintLKRes(){
  if (!$("#lk-res")) return;
  const raw = LK.q.trim(), lk = bggLink(raw), q = normQ(raw), cj = isCJK(q), num = lk ? 0 : bggNum(raw);
  const byBid = (bid, name) => libItems().find(x => x.bggId === bid) || {id:"bgg-" + bid, bggId:bid, en:name || "BGG #" + bid, zh:name || "BGG #" + bid};
  let L = [];
  if (lk) L = [byBid(lk.bid, lk.name)];
  else if (q) { for (const it of libItems()) { if (!it.bggId || it.id === LK.cid) continue; const f = libFit(it, q, cj); if (f >= 0) { it.fit = f; L.push(it); } }
    L = L.sort((a, b) => a.fit - b.fit || (a.rank || 1e9) - (b.rank || 1e9)).slice(0, 30);
    if (num && !L.some(it => it.bggId === num)) L.push(byBid(num)); }
  // BGG 那款的名字：對到別的手動新增遊戲時，列 BGG 上的名字，不列朋友取的
  const bn = it => (/^c-/.test(it.id) ? zhPick(it.zs) || it.en : it.zh) || it.en;
  $("#lk-hd").textContent = lk ? "BGG 連結" : !raw ? "打中文或英文名，找 BGG 上的遊戲" : !IDX ? "正在載入 BGG 遊戲清單…" : L.length ? `符合的 BGG 遊戲${L.length >= 30 ? "（先列前 30 款）" : ""}` : "";
  $("#lk-res").innerHTML = L.map(it => { const nm = bn(it), cur = it.bggId === linkBid(LK.cid);
    const info = [it.en && it.en !== nm ? it.en : "", it.year || "", rankTxt(it.rank), recN(it.id) && it.id !== LK.cid ? recN(it.id) + " 人有記錄" : ""].filter(Boolean).join(" · ");
    return `<li><button type="button" data-lkb="${it.bggId}">${coverHTML({id:it.id, zh:nm, cover:bxCover(it.id) || THUMB[it.bggId] || ""}, "sm")}<span><b>${esc(nm)}</b><small>${esc(info)}</small></span>${cur ? '<em class="have">現在連到這款</em>' : '<em class="src">BGG</em>'}</button></li>`; }).join("")
    + (raw && IDX && !lk ? `<li class="gq"><p>${L.length ? "沒有要的那款？" : "BGG 前 10000 名裡沒有符合的。"}用 Google 找 BGG 網頁，複製網址回來貼上。</p><div class="gqb"><a href="${esc(gURL(raw))}" target="_blank" rel="noopener"><i class="gg" aria-hidden="true">G</i><span>用 Google 找 ↗</span></a><button type="button" data-lkpaste>貼上連結</button></div>`
      + (noBGG(LK.cid) || linkBid(LK.cid) ? "" : `<button type="button" class="mk" data-lkno><b>真的找不到？</b>標成「BGG 上找不到」，下次不用再找</button>`) + "</li>" : "");
  wantThumbs(L.filter(it => !bxCover(it.id)).map(it => it.bggId));
}
async function pickLK(bid){
  if (bid === linkBid(LK.cid)) { toast("現在就是連到這款"); return; }
  Object.assign(LK, {bid, d:undefined, zh:cgName(LK.cid)}); renderLKC();
  const d = await loadShard(bid); if (!LK || LK.bid !== bid) return;
  LK.d = d || null; LK.zh = $("#lk-zh") ? $("#lk-zh").value : LK.zh; renderLKC();
}
// 確認：現在的資料 → BGG 的資料、中文名要不要換、會不會跟已經有人加過的 BGG 版本分開
function renderLKC(){
  const {cid, bid, d} = LK, r = idxRow(bid) || {}, now = introFor(cid) || {zh:cgName(cid)};
  const bz = zhPick(d && d.z) || zhPick(r.zs), b = d ? {zh:bz || d.n, en:d.n, year:d.y, pmin:(d.p || [])[0], pmax:(d.p || [])[1], time:d.t, wt:d.w, cover:d.img, rank:d.k}
    : {zh:bz || r.en || "BGG #" + bid, en:r.en, year:r.year, rank:r.rank, cover:THUMB[bid] || ""};
  const card = (g, id) => `<div class="lkx">${coverHTML({id, zh:g.zh, cover:g.cover || ""}, "sm")}<span><b>${esc(g.zh)}</b><small>${esc([g.en && g.en !== g.zh ? g.en : "", g.year || "", players(g), g.time ? g.time + " 分鐘" : "", g.wt ? wl(g.wt) + " " + g.wt.toFixed(1) : "", rankTxt(g.rank)].filter(Boolean).join(" · ") || "沒有其他資料")}</small></span></div>`;
  const bv = LEGACY[bid] || "bgg-" + bid, cn = recN(bv), other = Object.keys(C2B).filter(x => x !== cid && C2B[x] === bid);
  const warns = [cn || shared[bv] ? `BGG 上的這款已經有人直接用 BGG 加過${cn ? `（${cn} 人有記錄）` : ""}。連過去後會合成一款：大家的評分和心得一起算，每個人下次打開網站時，自己的記錄會自動搬過來；兩邊都有記錄的人會合成一筆（評分用最近改的那筆，心得和遊玩紀錄都留著）。搬過來的記錄之後取消連結也不會搬回去，請先確認是同一款。`
      : CATI[bv] ? "這款是網站內建的遊戲：連過去後會併進內建那款，每個人下次打開網站時，自己的記錄會自動搬過去。" : "",
    other.length ? `手動新增的「${other.map(cgName).join("」「")}」也連到這款，會一起合成一款。` : "",
    d === null ? "BGG 上這款的封面、人數這些資料還沒抓，連過去後會自動請 BGG 補，通常 1–2 小時內補上。" : ""].filter(Boolean);
  $("#lkT").textContent = "確認連到 BGG";
  $("#lkB").innerHTML = `<p class="lkl">${linkBid(cid) ? "現在連到的" : "朋友填的"}</p>${card(now, cid)}<p class="lkl">改用 BGG 的</p>${d === undefined ? '<p class="fine">讀取 BGG 資料中…</p>' : card(b, "bgg-" + bid)}
<label class="lkz">中文名稱<input id="lk-zh" maxlength="200" value="${esc(LK.zh)}"></label>${bz && bz !== LK.zh ? `<button type="button" class="lnk" data-lkzh="${esc(bz)}">改用 BGG 的中文名「${esc(bz)}」</button>` : ""}
${warns.map(w => `<p class="lkw">${esc(w)}</p>`).join("")}<p class="fine">大家的評分、心得和遊玩記錄都不會動。連錯了可以到遊戲頁按「取消連結 BGG」，改回朋友填的資料。</p>`;
  $("#lkF").hidden = false; $("#lk-ok").disabled = d === undefined;
}
lkD.addEventListener("input", e => { if (e.target.id === "sm-q") { LK.q = e.target.value; paintSMRes(); return; } if (e.target.id === "lk-q") { LK.q = e.target.value; paintLKRes(); } else if (e.target.id === "lk-zh") LK.zh = e.target.value; });
lkD.addEventListener("click", e => {
  const b = e.target.closest("[data-lkb]"); if (b) { pickLK(+b.dataset.lkb); return; }
  const sp = e.target.closest("[data-smpick]"); if (sp) { pickSM(sp.dataset.smpick); return; }
  if (e.target.closest("[data-lkpaste]")) { lkPaste(); return; }
  const no = e.target.closest("[data-lkno]");
  if (no) { const id = LK.cid; no.disabled = true;
    setNoBGG(id, true).then(() => { lkD.close(); toast(`「${cgName(id)}」標成 BGG 上找不到`); }, x => { console.error(x); no.disabled = false; toast(gateWhy(x) + "，沒有存到，請再按一次"); });
    return; }
  const z = e.target.closest("[data-lkzh]"); if (z) { LK.zh = z.dataset.lkzh; $("#lk-zh").value = LK.zh; z.remove(); }
});
$("#lk-back").addEventListener("click", () => { if (LK && LK.mode === "same") renderSM(); else renderLK(); lkD.querySelector(".db").scrollTop = 0; });
$("#lk-ok").addEventListener("click", async () => {
  if (LK && LK.mode === "same") { okSame(); return; }
  if (!LK || !LK.bid) return;
  const {cid, bid, d} = LK, zh = s0(($("#lk-zh").value || "").trim() || cgName(cid)), btn = $("#lk-ok");
  btn.disabled = true; btn.textContent = "連結中…";
  try { await setLink(cid, bid, zh, d); lkD.close(); toast(`「${zh}」已改用 BGG 的資料`); }
  catch (x) { console.error(x); toast(gateWhy(x) + "，沒有連成功，請再按一次"); }
  btn.disabled = false; btn.textContent = "連過去";
});
// 連到 BGG 的搜尋框：讀剪貼簿裡的 BGG 網址（iPhone 會跳出「貼上」讓你按）
async function lkPaste(){
  let t = ""; try { if (navigator.clipboard && navigator.clipboard.readText) t = await navigator.clipboard.readText(); } catch (_) {}
  const lk = bggLink(t), n = lk ? 0 : bggNum(t), q = $("#lk-q");
  if (lk || n) { LK.q = q.value = lk ? lk.url : String(n); paintLKRes(); return; }
  q.focus(); q.select(); toast(t ? "剪貼簿裡不是 BGG 遊戲網頁的網址，請在 BGG 那頁複製網址" : "長按上面的搜尋框，選「貼上」");
}
// 跟別款是同一款：兩個朋友各自手動新增了同一款（BGG 上沒有也可以），把這款合到另一款手動新增的遊戲。
// 只改 games/{這款}（fix 裡放 same:另一款）；大家的記錄由每個人自己的網站搬過去（migrateMine），跟連到 BGG 一樣
function openSame(cid, to){
  LK = {cid, mode:"same", q:"", to:""};
  if (to) pickSM(to); else renderSM();
  if (!lkD.open) lkD.showModal();
  lkD.querySelector(".db").scrollTop = 0;
}
function renderSM(){
  const {cid} = LK, by = adderOf(cid), n = recN(cid);
  LK.to = ""; $("#lkT").textContent = "跟哪一款是同一款？"; $("#lkF").hidden = true;
  $("#lkB").innerHTML = `<p class="hint">「${esc(cgName(cid))}」是${by ? esc(acctName(by)) : "朋友"}自己新增的${n ? `，${n} 人有記錄` : ""}。選另一款手動新增的同一款，兩款就合成一款，BGG 上沒有的也可以合。</p>
<label>搜尋手動新增的遊戲<input id="sm-q" type="search" value="${esc(LK.q)}" placeholder="打名字找" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>
<p class="lkhd" id="sm-hd"></p><ul class="res" id="sm-res"></ul>`;
  paintSMRes();
}
function paintSMRes(){
  if (!$("#sm-res")) return;
  const {cid} = LK, q = normQ(LK.q), ks = cgKeys(cid);
  const L = customIds().filter(id => id !== cid && !SAME[id] && (!q || cgKeys(id).some(k => k.includes(q)) || normQ(cgName(id)).includes(q)))
    .map(id => ({id, same:cgKeys(id).some(k => ks.includes(k))})).sort((a, b) => b.same - a.same || recN(b.id) - recN(a.id) || cgName(a.id).localeCompare(cgName(b.id), "zh-Hant")).slice(0, 40);
  $("#sm-hd").textContent = L.length ? (q ? "符合的手動新增遊戲" : "手動新增的遊戲（同名的排前面）") : q ? "沒有符合的手動新增遊戲。BGG 上有的話，回上一頁用「找 BGG 上的這款」。" : "沒有其他手動新增的遊戲。";
  $("#sm-res").innerHTML = L.map(({id, same}) => { const by = adderOf(id);
    const info = [by ? acctName(by) + " 新增" : "", recN(id) ? recN(id) + " 人有記錄" : "", linkBid(id) ? "已連到 BGG" : noBGG(id) ? "BGG 上沒有" : ""].filter(Boolean).join(" · ");
    return `<li><button type="button" data-smpick="${esc(id)}">${coverHTML({id, zh:cgName(id), cover:libCover(id)}, "sm")}<span><b>${esc(cgName(id))}</b><small>${esc(info)}</small></span>${same ? '<em class="have">同名</em>' : ""}</button></li>`; }).join("");
}
// 確認：這款 → 合到哪一款
function pickSM(to){
  LK.to = to; const {cid} = LK, n = recN(cid);
  const card = id => { const g = introFor(id) || {zh:cgName(id)}; return `<div class="lkx">${coverHTML({id, zh:cgName(id), cover:libCover(id)}, "sm")}<span><b>${esc(cgName(id))}</b><small>${esc([adderOf(id) ? acctName(adderOf(id)) + " 新增" : "", players(g), g.time ? g.time + " 分鐘" : "", recN(id) ? recN(id) + " 人有記錄" : "", linkBid(id) ? "已連到 BGG" : ""].filter(Boolean).join(" · ") || "沒有其他資料")}</small></span></div>`; };
  $("#lkT").textContent = "確認合成一款";
  $("#lkB").innerHTML = `<p class="lkl">這款</p>${card(cid)}<p class="lkl">合到</p>${card(to)}
<p class="lkw">${esc(`合過去之後，搜尋只會出現「${cgName(to)}」，名字和遊戲資料都用它的。${n ? "大家在這款的評分、心得和遊玩記錄，每個人下次打開網站時會自動搬過去；兩邊都有記錄的人會合成一筆（評分用最近改的那筆，心得和遊玩紀錄都留著）。" : ""}搬過去的記錄之後取消合併也不會搬回來，請先確認是同一款。`)}</p>`;
  $("#lkF").hidden = false; const ok = $("#lk-ok"); ok.disabled = false; ok.textContent = "合過去";
  if (!lkD.open) lkD.showModal();
}
async function okSame(){
  const {cid, to} = LK, btn = $("#lk-ok"); if (!to) return;
  btn.disabled = true; btn.textContent = "合併中…";
  try { await setSame(cid, to); lkD.close(); toast(`「${cgName(cid)}」合到「${cgName(to)}」了`); }
  catch (x) { console.error(x); toast(gateWhy(x) + "，沒有合成功，請再按一次"); }
  btn.disabled = false; btn.textContent = "合過去";
}
// 寫進 games/{c-id}：to＝"" 是取消合併。合過去時拿掉 nobgg（不用再列在找不到）
async function setSame(cid, to){
  const s = shared[cid] || normMeta({zh:cgName(cid), en:(COMM[cid] && COMM[cid].en) || ""}), fix = (s.fix || []).filter(k => !SAMEK.test(k) && (!to || k !== "nobgg"));
  const data = gameDoc(cid, Object.assign({}, s, {fix:to ? [...fix, "same:" + to] : fix}));
  await waitCloud(api.commit([{t:"set", p:["games", cid], data}]));
  shared[cid] = normMeta(data); relink(); buildComm(); refresh(); paintCG();
}
// 管理者找過了、BGG 上沒有：fix 裡放 nobgg，清單移到「找不到」；on＝false 移回待整理
async function setNoBGG(cid, on){
  const s = shared[cid] || normMeta({zh:cgName(cid), en:(COMM[cid] && COMM[cid].en) || ""}), fix = (s.fix || []).filter(k => k !== "nobgg");
  const data = gameDoc(cid, Object.assign({}, s, {fix:on ? [...fix, "nobgg"] : fix}));
  await waitCloud(api.commit([{t:"set", p:["games", cid], data}]));
  shared[cid] = normMeta(data); paintCG();
  if (ed.open && cur === cid) renderIntro();
}
// 寫進 games/{c-id}：bid＝0 是取消連結。原本朋友填的欄位都留著，取消連結就恢復
async function setLink(cid, bid, zh, d){
  const s = shared[cid] || normMeta({zh:cgName(cid), en:(COMM[cid] && COMM[cid].en) || ""}), fix = (s.fix || []).filter(k => k !== "bggId" && k !== "nobgg");
  const data = gameDoc(cid, Object.assign({}, s, {bggId:bid || null, fix:bid ? [...fix, "bggId"] : fix}, zh ? {zh} : {}));
  await waitCloud(api.commit([{t:"set", p:["games", cid], data}]));
  shared[cid] = normMeta(data); relink(); buildComm();
  if (bid) {
    if (d) { const x = bxOf(d, cid, bid); BX[cid] = x; BXC[cid] = x; try { localStorage.setItem("bggx.v1", JSON.stringify(BXC)); } catch (_) {} }
    else { BXasked.delete(cid); needBX([cid]); }      // 還沒有 BGG 資料：請 BGG 補，補好自動換上
  }
  refresh(); paintCG();
  if (ed.open && cur === cid) { curIntro = introFor(cid) || curIntro; renderIntro(); }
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
  inviteCode();   // 從邀請連結打開：先記下邀請碼，登入後自動加入
  if (api.get) api.get("config", "gate").then(g => { if (g && g.on) $("#au-gate").hidden = false; }).catch(() => {});
  if (api.redirectResult) api.redirectResult().catch(x => { console.error(x); $("#au-err").textContent = aerr(x); });
  api.onAuth(u => { if (u) { if (!me || me.uid !== u.uid) { if (me) signedOut(); signedIn(u); } } else signedOut(); });
})();
