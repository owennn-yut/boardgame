// 測試用的假 Firebase：用 Playwright 的 add_init_script 在 app.js 之前注入，app.js 看到 window.BGB_MOCK 就不會連真的 Firebase。
// 資料只存在記憶體，重新整理就清空（只有還沒記完的計分 users/{uid}/games/__n… 記在 sessionStorage，重新整理後還在，才能測接著記）。可用的開關（在注入 mock 之前先設定）：
//   window.__SEED = 1      先放 8 款我的遊戲和幾則心得
//   window.__MANYREV = 1   另外放 37 則別人的心得（測心得分頁）
//   window.__UID = 'u-x'   用別的帳號登入（新朋友）
//   window.__ADMIN = 1     u-me 可以刪共用遊戲
//   window.__CUSTOM = 1    小美手動新增的「Got Five」（BGG 上有：五猜繽紛 453526，測管理者連到 BGG）和阿肯的「家庭自創卡牌」
//   window.__FAIL = 'auth/xxx'  Google 登入失敗
//   window.__FSHELF = 1    小美多玩過幾款、書櫃有自己排的順序（測朋友的書櫃）
//   window.__SHOPS = 1     朋友把同一家店打成「卡卡城／卡卡城桌遊／KKC」，還有一家「asdf」（測管理者整理桌遊店）
//   window.__MEET = 1      幾款遊戲有每場紀錄（日期、地點），會自動排成聚會（測聚會）
//   window.__INV = 1      小美送來一場強國爭壩的計分（invites/iv1，跟阿肯和「路人甲」一起玩，昨天；__INVD 改日期），測收到的邀請
//   window.__SCPUB = 1    阿肯和小美寫過計分項目（scitems：璀璨寶石兩個人都寫過，阿肯比較早；天文鐘只有小美），測計分項目共用
//   window.__BGA = 1       小美填了 BGA 帳號和個人頁、阿肯只填名稱（很長）（測朋友的 BGA 帳號）
// 讀資料：await window.BGB_MOCK.get('users','u-me','games','orloj')
window.BGB_MOCK = (() => {
  const store = {}, listeners = []; let authCb = null, user = null;
  const colOf = p => p.split('/').slice(0, -1).join('/');
  const KEEP = /^users\/[^/]+\/games\/__n/; try { Object.assign(store, JSON.parse(sessionStorage.getItem('mockScores') || '{}')); } catch {}
  const keep = () => { try { sessionStorage.setItem('mockScores', JSON.stringify(Object.fromEntries(Object.entries(store).filter(([k]) => KEEP.test(k))))); } catch {} };
  const snap = col => { const o = {}; for (const k in store) if (colOf(k) === col) o[k.split('/').pop()] = JSON.parse(JSON.stringify(store[k])); return o; };
  const emit = () => listeners.forEach(l => l.cb(snap(l.col), false));
  const watch = (col, cb) => { const l = {col, cb}; listeners.push(l); setTimeout(() => cb(snap(col), false), 30); return () => listeners.splice(listeners.indexOf(l), 1); };
  const now = Date.now();
  store['profiles/u-amy'] = {name: '小美', created: 1, upd: 1};
  store['profiles/u-ken'] = {name: '阿肯', created: 1, upd: 1};
  store['reviews/barrage__u-amy'] = {gameId: 'barrage', uid: 'u-amy', zh: '強國爭壩', en: 'Barrage', rating: 5, note: '水壩互卡超緊張，四人局最好玩', tags: ['燒腦', '互動激烈'], played: true, want: false, upd: now - 86400000};
  store['reviews/barrage__u-ken'] = {gameId: 'barrage', uid: 'u-ken', zh: '強國爭壩', en: 'Barrage', rating: 4, note: '', tags: [], played: true, want: false, upd: now - 3600000};
  store['reviews/ark-nova__u-ken'] = {gameId: 'ark-nova', uid: 'u-ken', zh: '方舟動物園', en: 'Ark Nova', rating: 4.5, note: '卡牌組合很多，重開率高', tags: ['重開率高'], played: true, want: false, upd: now - 7200000};
  store['reviews/c-xyz__u-amy'] = {gameId: 'c-xyz', uid: 'u-amy', zh: '奧拉帕宇宙（自製）', en: '', rating: null, note: '', tags: [], played: false, want: true, upd: now - 1000};
  store['shelves/u-ken'] = {open: false, upd: 1};   // 阿肯沒開放書櫃
  store['games/c-xyz'] = {zh: '奧拉帕宇宙（自製）', en: '', year: null, pmin: 2, pmax: 4, time: 30, wt: null, by: 'u-amy'};

  const mk = (id, o) => { store['users/u-me/games/' + id] = Object.assign({tags: [], played: false, plays: null, last: '', want: false, rating: null, note: '', own: '', price: null, bought: '', shop: '', budget: null, prio: 2, added: now, upd: now, cover: ''}, o); };
  if (window.__MANYREV) for (let i = 0; i < 37; i++) { store['profiles/u-p' + i] = {name: '玩家' + i, created: 1, upd: 1}; store['reviews/barrage__u-p' + i] = {gameId: 'barrage', uid: 'u-p' + i, zh: '強國爭壩', en: 'Barrage', rating: 1 + (i % 9) / 2, note: '第 ' + i + ' 則心得', tags: [], played: true, want: false, upd: now - 100000 - i * 1000}; }
  if (window.__CUSTOM) {
    store['games/c-mgotfive'] = {zh: 'Got Five', en: '', year: null, pmin: 3, pmax: 6, time: 20, wt: null, cover: '', desc: '猜數字的派對遊戲', by: 'u-amy', eby: 'u-amy', eupd: now - 86400000};
    store['reviews/c-mgotfive__u-amy'] = {gameId: 'c-mgotfive', uid: 'u-amy', zh: 'Got Five', en: '', rating: 4, note: '五個人玩最熱鬧', tags: [], played: true, want: false, upd: now - 86400000, at: now - 86400000};
    store['games/c-nfamily'] = {zh: '家庭自創卡牌', en: '', year: null, pmin: 2, pmax: 4, time: 15, wt: null, by: 'u-ken'};
    store['users/u-me/games/c-mgotfive'] = {zh: 'Got Five', en: '', tags: [], played: true, plays: 2, last: '', want: false, rating: 3.5, note: '我的心得', own: '', price: null, bought: '', shop: '', budget: null, prio: 2, added: now, upd: now, cover: ''};
    store['reviews/c-mgotfive__u-me'] = {gameId: 'c-mgotfive', uid: 'u-me', zh: 'Got Five', en: '', rating: 3.5, note: '我的心得', tags: [], played: true, want: false, upd: now, at: now};
  }
  if (window.__SHOPS) {   // 朋友把同一家店打成不同名字（測管理者整理桌遊店）
    store['reviews/azul__u-amy'] = {gameId: 'azul', uid: 'u-amy', zh: '花磚物語', en: 'Azul', rating: 4, note: '', tags: [], played: true, want: false, upd: now - 9000, shops: [{n: '卡卡城', c: 2}]};
    store['reviews/codenames__u-ken'] = {gameId: 'codenames', uid: 'u-ken', zh: '機密代號', en: 'Codenames', rating: 3.5, note: '', tags: [], played: true, want: false, upd: now - 8000, shops: [{n: '卡卡城桌遊', c: 1}, {n: 'asdf', c: 1}], has: ['KKC']};
    store['reviews/barrage__u-amy'].shops = [{n: '貓頭鷹桌遊', c: 3}];
  }
  if (window.__INV) store['invites/iv1'] = {by: 'u-amy', to: window.__UID || 'u-me', at: now - 60000, d: window.__INVD || new Date(now - 86400000).toLocaleDateString('sv'), g: 'barrage', zh: '強國爭壩', m: '計分：小美 120（贏）、測試者 98、阿肯 90、路人甲 沒記到', who: [{n: '小美', u: 'u-amy'}, {n: '阿肯', u: 'u-ken'}, {n: '路人甲'}]};
  if (window.__SCPUB) {
    store['scitems/u-amy'] = {g: {splendor: {z: '璀璨寶石', c: ['寶石', '小美的項目'], t: 500}, orloj: {z: '天文鐘', c: ['鐘面', '使徒', '金幣'], t: 100}}, upd: 1};
    store['scitems/u-ken'] = {g: {splendor: {z: '璀璨寶石', c: ['發展卡', '貴族'], t: 100}}, upd: 1};
  }
  if (window.__BGA) {
    Object.assign(store['profiles/u-amy'], {bga: 'amy_meeple', bgaId: '84467469'});
    Object.assign(store['profiles/u-ken'], {bga: 'KenTheVeryLongBoardGamerName_TW2026'});
  }
  if (window.__FSHELF) {
    const fr = (id, zh, o) => { store['reviews/' + id + '__u-amy'] = Object.assign({gameId: id, uid: 'u-amy', zh, en: '', rating: null, note: '', tags: [], played: true, want: false, upd: now - 50000}, o); };
    fr('codenames', '機密代號', {rating: 3.5}); fr('azul', '花磚物語', {rating: 4}); fr('terraforming-mars', '殖民火星', {}); fr('orloj', '天文鐘', {played: false, want: true});
    store['shelves/u-amy'] = {open: true, played: ['codenames', 'barrage', 'terraforming-mars', 'azul'], want: ['orloj', 'c-xyz', 'wingspan'], upd: 1, font: 'uncial'};   // 展翅翱翔沒有評分資料，只在他的書櫃上
  }
  if (window.__SEED) {
    mk('terraforming-mars', {zh: '殖民火星', en: 'Terraforming Mars', year: 2016, pmin: 1, pmax: 5, time: 120, wt: 3.3, played: true, plays: 6, rating: 4.5, own: 'owned', price: 2200, shop: '桌遊店', tags: ['重開率高', '燒腦'], note: '卡牌組合很多，每局都不一樣'});
    mk('gaia-project', {zh: '蓋亞計畫', en: 'Gaia Project', year: 2017, pmin: 1, pmax: 4, time: 150, wt: 4.4, played: true, plays: 2});
    mk('barrage', {zh: '強國爭壩', en: 'Barrage', year: 2019, pmin: 1, pmax: 4, time: 120, wt: 4.0, played: true, plays: 3, rating: 5, own: 'owned', price: 2600});
    mk('brass-birmingham', {zh: '工業革命：伯明翰', en: 'Brass: Birmingham', year: 2018, pmin: 2, pmax: 4, time: 120, wt: 3.9, played: true, rating: 4.5});
    mk('ark-nova', {zh: '方舟動物園', en: 'Ark Nova', year: 2021, pmin: 1, pmax: 4, time: 150, wt: 3.8, own: 'wish', budget: 2400, prio: 1});
    mk('orloj', {zh: '天文鐘', en: 'Orloj', want: true});
    mk('splendor', {zh: '璀璨寶石', en: 'Splendor', year: 2014, pmin: 2, pmax: 4, time: 30, wt: 1.8, own: 'owned', price: 1100});
    mk('codenames', {zh: '機密代號', en: 'Codenames', year: 2015, pmin: 2, pmax: 8, time: 15, wt: 1.3, played: true, rating: 4});
    if (window.__MEET) {
      const lg = (id, log) => Object.assign(store['users/u-me/games/' + id], {log, last: (log.find(x => x.d) || {}).d || '', plays: log.reduce((n, x) => n + x.c, 0)});
      lg('terraforming-mars', [{d: '2026-11-20', w: 'shop', n: '卡卡城', c: 2, m: '我 82 分'}, {d: '2026-10-02', w: 'home', n: '阿肯', c: 1}, {d: '', w: '', n: '', c: 3}]);
      lg('barrage', [{d: '2026-11-20', w: 'shop', n: '卡卡城', c: 1}, {d: '2026-09-01', w: 'home', n: '我', c: 2, f: 1}]);
      lg('codenames', [{d: '2026-11-20', w: '', n: '', c: 1}]);
    }
    store['profiles/u-me'] = {name: '測試者', created: 1, upd: 1, color: '#2f6fd0'};
    store['reviews/terraforming-mars__u-me'] = {gameId: 'terraforming-mars', uid: 'u-me', zh: '殖民火星', en: 'Terraforming Mars', rating: 4.5, note: '卡牌組合很多，每局都不一樣', tags: ['重開率高'], played: true, want: false, upd: now - 5000};
  }
  return {
    onAuth(cb) { authCb = cb; setTimeout(() => cb(user), 10); },
    async signInGoogle() { if (window.__FAIL) throw Object.assign(new Error('x'), {code: window.__FAIL}); user = {uid: window.__UID || 'u-me', email: (window.__UID || 'tester') + '@example.com', name: window.__UID ? '新朋友' : '測試者'}; authCb(user); },
    async signIn(e, p) { if (p !== 'secret1') throw Object.assign(new Error('x'), {code: 'auth/invalid-credential'}); user = {uid: 'u-me', email: e}; authCb(user); },
    async signUp(e, p, name) { user = {uid: 'u-me', email: e}; authCb(user); store['profiles/u-me'] = {name, created: 1, upd: 1}; emit(); },
    async signOut() { user = null; authCb(null); }, async reset() {},
    watchMine: (uid, cb) => watch('users/' + uid + '/games', cb), watchReviews: cb => watch('reviews', cb),
    watchProfiles: cb => watch('profiles', cb), watchGames: cb => watch('games', cb), watchColl: (n, cb) => watch(n, cb),
    watchQ: (n, f, v, cb) => watch(n, o => { const r = {}; for (const k in o) if (o[k][f] === v) r[k] = o[k]; cb(r, false); }),
    async get(...p) { const k = p.join('/'); return store[k] ? JSON.parse(JSON.stringify(store[k])) : null; },
    async saveProfile(uid, o) {   // 跟 firestore.rules 的 profiles 一樣檢查
      const bad = !user || uid !== user.uid || Object.keys(o).some(k => !['name', 'created', 'upd', 'color', 'bga', 'bgaId'].includes(k))
        || typeof o.name !== 'string' || !o.name || o.name.length > 20 || ('color' in o && !/^#[0-9a-fA-F]{6}$/.test(o.color))
        || ('bga' in o && (typeof o.bga !== 'string' || !o.bga || o.bga.length > 40)) || ('bgaId' in o && !/^[0-9]{1,12}$/.test(o.bgaId));
      if (bad) throw Object.assign(new Error('perm'), {code: 'permission-denied'});
      store['profiles/' + uid] = o; emit(); },
    async commit(ops) {
      for (const o of ops) {
        const p = o.p.join('/');
        if (o.t === 'set' && p.startsWith('reviews/') && (o.data.uid !== user.uid || p !== 'reviews/' + o.data.gameId + '__' + user.uid)) throw Object.assign(new Error('perm'), {code: 'permission-denied'});
        if (o.t === 'set' && p.startsWith('games/') && (store[p] ? (o.data.by !== store[p].by || o.data.eby !== user.uid) : (o.data.by !== user.uid))) throw Object.assign(new Error('perm'), {code: 'permission-denied'});
        if (o.t === 'del' && p.startsWith('games/') && !(window.__ADMIN && user.uid === 'u-me')) throw Object.assign(new Error('perm'), {code: 'permission-denied'});
        if (o.t === 'del' && p.startsWith('reviews/') && !p.endsWith('__' + user.uid)) throw Object.assign(new Error('perm'), {code: 'permission-denied'});
        const adm = (window.BGB_MOCK.admins || []).includes(user.uid), perm = () => { throw Object.assign(new Error('perm'), {code: 'permission-denied'}); };
        if (p.startsWith('config/') && !adm) perm();
        // places（管理者整理過的桌遊店名字）：只有管理者能改，欄位要在規則的名單裡
        if (p.startsWith('places/') && (!adm || (o.t === 'set' && (Object.keys(o.data).some(k => !['f', 't', 'h', 'by', 'upd', 'map', 'addr', 'hours', 'fee', 'tel', 'memo'].includes(k)) || !o.data.f || o.data.f.length > 40 || (o.data.t || '').length > 40)))) perm();
        // games：欄位要在 validGame 的名單裡；fix（管理者固定的欄位，含連到 BGG 的 bggId）和 fix 裡的欄位只有管理者能改
        if (o.t === 'set' && p.startsWith('games/')) {
          const GK = ['zh', 'en', 'year', 'pmin', 'pmax', 'best', 'best2', 'time', 'wt', 'cats', 'mechs', 'cover', 'desc', 'bggId', 'fix', 'by', 'eby', 'eupd'], old = store[p];
          if (Object.keys(o.data).some(k => !GK.includes(k))) perm();
          if (!adm && !old && (o.data.fix || []).length) perm();
          const same = k => (k in old) === (k in o.data) && JSON.stringify(old[k]) === JSON.stringify(o.data[k]);
          if (!adm && old && [...(old.fix || []), 'fix'].some(k => !same(k))) perm();
        }
        // scitems（共用的計分項目）：跟 firestore.rules 一樣，只能改自己的，只有 g 和 upd，最多 200 款
        if (p.startsWith('scitems/') && (p !== 'scitems/' + user.uid || (o.t === 'set' && (Object.keys(o.data).some(k => !['g', 'upd'].includes(k)) || !o.data.g || typeof o.data.g !== 'object' || Array.isArray(o.data.g) || Object.keys(o.data.g).length > 200 || typeof o.data.upd !== 'number')))) perm();
        if (p.startsWith('shelves/') && p !== 'shelves/' + user.uid) perm();
        // invites（計分邀請）：跟 firestore.rules 一樣，只能用自己的帳號送、不能送給自己、收的人要有暱稱；不能改；送的人或收的人可以刪
        if (p.startsWith('invites/')) {
          const d = o.data, old = store[p];
          if (o.t === 'set' && (old || Object.keys(d).some(k => !['by', 'to', 'at', 'd', 'g', 'zh', 'bid', 'm', 'who'].includes(k)) || d.by !== user.uid || typeof d.to !== 'string' || d.to === user.uid || !store['profiles/' + d.to]
            || typeof d.at !== 'number' || !/^\d{4}-\d{2}-\d{2}$/.test(d.d) || typeof d.g !== 'string' || !d.g || d.g.length > 80 || typeof d.zh !== 'string' || d.zh.length > 200
            || ('bid' in d && typeof d.bid !== 'number') || typeof d.m !== 'string' || d.m.length > 300 || !Array.isArray(d.who) || d.who.length > 20)) perm();
          if (o.t === 'del' && (!old || (old.by !== user.uid && old.to !== user.uid))) perm();
        }
        if (p.startsWith('members/') && !adm && (o.t !== 'set' || p !== 'members/' + user.uid || !store['config/invite'] || o.data.code !== store['config/invite'].code)) perm();
      }
      for (const o of ops) { const p = o.p.join('/'); if (o.t === 'set') store[p] = JSON.parse(JSON.stringify(o.data)); else delete store[p]; }
      keep(); emit();
    },
    _store: store
  };
})();
