"""聚會紀錄的測試：python3 tests/meet.py（需要 Python 的 playwright）。
自動排成一場、補上跟誰玩、時間軸、玩伴、地點次數、新增（沒記錄過的遊戲、想玩的、自己新增的）、改日期地點、拿掉遊戲還原、
刪除和復原、遊戲頁鎖住日期地點、計分板存進聚會、有計分的自動帶入跟誰玩、遊戲頁直接標跟誰玩、從聚會直接計分，和 375–430 寬的版面。"""
import re, sys
from playwright.sync_api import sync_playwright
from helpers import SCORES, server, launch, page, sign_in, Check, fan_out

ck, errs = Check(), []
FL = "window.__SEED=1;window.__MEET=1"
STORE = "window.BGB_MOCK._store"
game = lambda pg, id: pg.evaluate(f"id => {STORE}['users/u-me/games/' + id] || null", id)
rev = lambda pg, id: pg.evaluate(f"id => {STORE}['reviews/' + id + '__u-me'] || null", id)
parts = lambda pg: pg.evaluate(f"Object.entries({STORE}).filter(([k]) => k.startsWith('users/u-me/games/__p')).map(([k, v]) => ({{id: k.split('__p')[1], ...v}}))")
toast = lambda pg: pg.inner_text("#toast")
snap = lambda pg: pg.evaluate(f"JSON.parse(JSON.stringify({STORE}))")


def go(pg, v):
    pg.evaluate(f"location.hash='{v}'"); pg.wait_for_timeout(350)


def cards(pg):
    return pg.evaluate("[...document.querySelectorAll('#ptB .ptc')].map(c => c.innerText.replace(/\\n+/g, '|'))")


def add_game(pg, q, sel):
    pg.fill("#ptPk .gpq", q); pg.wait_for_timeout(1200)
    pg.click(f"#ptPk .gpr {sel}"); pg.wait_for_timeout(200)


def save(pg):
    pg.click("#ptOk"); pg.wait_for_timeout(600)


def clean(o, *drop):
    """拿來比較前後的資料：拿掉每次存檔都會變的時間。"""
    return {k: v for k, v in (o or {}).items() if k not in ("upd", "at") + drop}



def part_rec(br, url):
    pg = page(br, 390, flags=FL, errors=errs); sign_in(pg, url); pg.set_default_timeout(6000)
    today = pg.evaluate("(() => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); })()")

    # ---- 舊紀錄自動排成一場 ----
    ck("聚會" in pg.inner_text("section.ptpn h2") and pg.locator("section.ptpn .ptc").count() == 3, "總覽有「聚會」，列最近 3 場")
    ck(pg.evaluate("getComputedStyle(document.querySelector('.hist[role=img]')).display") == "flex", "評分分布的圖沒有被聚會的樣式蓋掉")
    before = snap(pg)
    go(pg, "meet")
    ck(pg.locator("#subt a").all_inner_texts() == ["玩過 5", "想玩 1", "想再玩 0", "聚會 4"] or [re.sub(r"\s", "", x) for x in pg.locator("#subt a").all_inner_texts()] == ["玩過5", "想玩1", "想再玩0", "聚會4"], "遊玩下面多一個「聚會」小分頁", pg.locator("#subt a").all_inner_texts())
    c = cards(pg)
    ck(len(c) == 4 and "卡卡城" in c[0] and "殖民火星、強國爭壩" in c[0], "同一天同一個地點的自動排成一場，新的在前面", c)
    ck(pg.locator(".ptm").all_inner_texts()[0].startswith("2026 年 11 月"), "照月份分段", pg.locator(".ptm").all_inner_texts())
    ck("沒填日期" in pg.inner_text("#ptB .pfx"), "沒日期的不排進時間軸，但有說明", pg.inner_text("#ptB .pfx"))
    now = snap(pg); ck(now == before, "只是看，不會改到資料", "" if now == before else [(k, before.get(k), now.get(k)) for k in {**before, **now} if before.get(k) != now.get(k)])

    # ---- 補上跟誰玩 ----
    pg.click("#ptB .ptc >> nth=0"); pg.wait_for_timeout(300)
    t = pg.inner_text("#ptBd")
    ck("2026/11/20（五）" in t and "我 82 分" in t and "自動排的" in t and pg.inner_text("#ptEd") == "補上跟誰玩", "打開看得到日期、地點、遊戲、分數", t)
    pg.click("#ptEd"); pg.wait_for_timeout(300)
    ck(pg.input_value("#ptDt") == "2026-11-20" and pg.evaluate("document.querySelector('#ptPl').selectedOptions[0].textContent") == "卡卡城", "編輯時帶入日期和地點")
    sug = pg.locator("#ptPk .gpl button").all_inner_texts()
    ck("殖民火星" not in sug and "強國爭壩" not in sug, "加遊戲的建議不列已經加的", sug)
    pg.click("[data-ptw='u:u-amy']"); pg.fill("#ptWi", "表弟、測試者"); pg.press("#ptWi", "Enter"); pg.wait_for_timeout(150)
    ck("不用加自己" in toast(pg) and "已選 2 人" in pg.inner_text("#ptWn"), "可以一次輸入好幾個名字，自己的名字不會加", pg.inner_text("#ptWn"))
    pg.fill("#ptWi", "阿肯"); pg.click("[data-ptwa]"); pg.wait_for_timeout(150)
    ck(pg.get_attribute("[data-ptw='u:u-ken']", "aria-pressed") == "true", "輸入的名字是網站上的朋友，會直接選到那個朋友")
    pg.click("[data-ptw='u:u-ken']"); pg.wait_for_timeout(100)
    pg.click("[data-ptsd='0']"); pg.wait_for_timeout(150)
    ck("3 款" in pg.inner_text("#ptGn") and not pg.locator("[data-ptsd]").count(), "同一天在遊戲頁記的可以點一下加進來")
    pg.fill("#ptMo", "表弟第一次來"); save(pg)
    P = parts(pg)
    ck(len(P) == 1 and P[0]["who"] == [{"n": "小美", "u": "u-amy"}, {"n": "表弟"}] and P[0]["d"] == "2026-11-20" and P[0]["n"] == "卡卡城" and P[0]["m"] == "表弟第一次來", "聚會存了日期、地點、跟誰（朋友記帳號、其他人只記名字）", P)
    tm, cn = game(pg, "terraforming-mars"), game(pg, "codenames")
    ck(tm["plays"] == 3 and len(tm["log"]) == 3 and "c" not in tm["log"][0] and tm["log"][0]["pt"] == P[0]["id"] and tm["log"][0]["m"] == "我 82 分", "用的是原本那一筆，沒有變多；以前填的場數不留，一筆算一場", tm["log"])
    ck(cn["plays"] == 1 and cn["log"] == [{"d": "2026-11-20", "w": "shop", "n": "卡卡城", "pt": P[0]["id"]}], "加進來的那筆補上地點，也沒有多一場", cn["log"])
    ck("pt" not in str(rev(pg, "codenames")) and "小美" not in str(rev(pg, "terraforming-mars")) and "2026-11-20" not in str(rev(pg, "terraforming-mars")), "朋友看得到的那份沒有日期、沒有跟誰玩", rev(pg, "terraforming-mars"))
    c = cards(pg); ck(len(c) == 3 and "跟 小美、表弟" in c[0], "時間軸顯示跟誰玩", c)

    # ---- 新增一場：沒記錄過的 BGG 遊戲、想玩的、還沒玩過的、自己新增的 ----
    pg.click(".ptfl [data-ptnew]"); pg.wait_for_timeout(300)
    ck(pg.input_value("#ptDt") == today, "新增時日期預設今天", pg.input_value("#ptDt"))
    ck("跟上次一樣：小美、表弟" in pg.inner_text("#ptWl"), "可以選「跟上次一樣」", pg.inner_text("#ptWl"))
    pg.click("#ptOk"); pg.wait_for_timeout(150)
    ck(pg.evaluate("document.querySelector('#ptD').open") and "至少記一樣" in toast(pg), "什麼都沒填不會存", toast(pg))
    pg.fill("#ptDt", "2027-06-01"); pg.click("[data-ptlw]"); pg.click("#ptOk"); pg.wait_for_timeout(150)
    ck(pg.evaluate("document.querySelector('#ptD').open") and "還沒到" in toast(pg), "未來的日期不會存", toast(pg))
    pg.fill("#ptDt", "2026-12-05")
    pg.select_option("#ptPl", "new"); pg.wait_for_timeout(150); pg.fill("#ptPi", "貓頭鷹桌遊")
    add_game(pg, "cascadia", "[data-gpk^='bgg-'] >> nth=0")
    pg.fill("#ptPk .gpq", "天文鐘"); pg.wait_for_timeout(300); pg.click("#ptPk .gpr [data-gpk='orloj']")
    pg.fill("#ptPk .gpq", "璀璨"); pg.wait_for_timeout(300); pg.click("#ptPk .gpr [data-gpk='splendor']")
    add_game(pg, "我家自創的牌", "[data-gpc]")
    G = pg.locator("#ptGl .ptg > b").all_inner_texts()
    ck(len(G) == 4 and G[3] == "我家自創的牌", "一場可以加好幾款", G)
    ck(pg.locator("#ptGl [data-ptgf]:checked").count() == 4, "第一次玩的遊戲會自動勾「第一次玩」")
    ck(not pg.locator("#ptGl select").count(), "聚會裡也沒有場數選單")
    pg.fill("#ptPk .gpq", "天文鐘"); pg.wait_for_timeout(300); pg.click("#ptPk .gpr [data-gpk='orloj']"); pg.wait_for_timeout(150)
    ck("加了第 2 場" in toast(pg) and pg.locator("#ptGl .ptg").count() == 5 and pg.locator("#ptGl [data-ptgf]").count() == 4, "同一款再加一次就是第 2 場，不再問是不是第一次", toast(pg))
    pg.locator("#ptGl .ptg").nth(1).locator("[data-ptgm]").click(); pg.locator("#ptGl .ptg").nth(1).locator(".lm").fill("小美 90、我 88")
    ids0 = set(pg.evaluate(f"Object.keys({STORE})")); old = snap(pg)
    save(pg)
    new = [k for k in pg.evaluate(f"Object.keys({STORE})") if k not in ids0]
    P2 = next(x for x in parts(pg) if x["d"] == "2026-12-05"); pid = P2["id"]
    ck(P2["w"] == "shop" and P2["n"] == "貓頭鷹桌遊" and len(P2["who"]) == 2, "新增的聚會存好了", P2)
    wing = next(k.split("/")[-1] for k in new if k.startswith("users/u-me/games/bgg-")); cust = next(k.split("/")[-1] for k in new if k.startswith("users/u-me/games/c-"))
    w = game(pg, wing); ck(w["played"] and w["plays"] == 1 and w["first"] == "2026-12-05" and w["log"][0].get("f") == 1, "沒記錄過的遊戲會自動加進記錄、算玩過", w)
    ck(any(k == "games/" + wing for k in new) and any(k == "games/" + cust for k in new) and rev(pg, wing)["played"], "新遊戲也加進共用遊戲、朋友看得到玩過", new)
    o = game(pg, "orloj"); ck(o["played"] and not o["want"] and o["plays"] == 2 and len(o["log"]) == 2 and "小美 90、我 88" in [x.get("m") for x in o["log"]], "想玩的變成玩過、離開想玩清單", o)
    ck(game(pg, "splendor")["played"] and game(pg, "splendor")["own"] == "owned", "還沒玩過的收藏變成玩過，收藏資料不動")
    ck(P2["nw"] == {wing: "n", "orloj": "w", "splendor": "u", cust: "n"}, "記住這場之前的狀態", P2["nw"])

    # ---- 編輯：改日期地點、拿掉遊戲 ----
    pg.click("#ptB .ptc >> nth=0"); pg.wait_for_timeout(200); pg.click("#ptEd"); pg.wait_for_timeout(300)
    pg.fill("#ptDt", "2026-12-06"); pg.select_option("#ptPl", label="我家")
    ck("天文鐘 2 場" in " ".join(cards(pg)), "同一場玩兩次會寫 2 場", cards(pg))
    for _ in range(2): pg.locator("#ptGl .ptg").filter(has_text="天文鐘").first.locator("[data-ptgx]").click(); pg.wait_for_timeout(100)
    ck("天文鐘" in pg.inner_text("#ptWr") and "評分和心得不會刪" in pg.inner_text("#ptWr"), "拿掉遊戲前有提醒", pg.inner_text("#ptWr"))
    save(pg)
    o = game(pg, "orloj"); ck(not o["played"] and o["want"] and not o["log"] and o["plays"] is None, "拿掉後變回想玩", o)
    ck(all(game(pg, i)["log"][0]["d"] == "2026-12-06" and game(pg, i)["log"][0]["w"] == "home" for i in [wing, "splendor", cust]), "改日期和地點，裡面每款遊戲的記錄一起改")
    ck(game(pg, "splendor")["first"] == "2026-12-06" and game(pg, "splendor")["last"] == "2026-12-06", "第一次玩、最近玩的日期也跟著改")
    pg.click("#ptB .ptc >> nth=0"); pg.wait_for_timeout(200); pg.click("#ptEd"); pg.wait_for_timeout(300)
    pg.click("[data-ptw='u:u-amy']"); pg.click("[data-ptcancel]"); pg.wait_for_timeout(200)
    ck("小美" in pg.inner_text("#ptBd") and pg.inner_text("#ptT") == "聚會", "按取消不會改到")

    # ---- 刪除、復原 ----
    pg.click("#ptEd"); pg.wait_for_timeout(200); s1 = snap(pg)
    pg.click("#ptDl"); pg.wait_for_timeout(100)
    ck(pg.inner_text("#ptDl") == "確定刪除？" and parts(pg)[1:] and "璀璨寶石" in pg.inner_text("#ptWr"), "刪除要按兩次，會說會刪掉哪些", pg.inner_text("#ptWr"))
    pg.click("#ptDl"); pg.wait_for_timeout(500)
    ck(len(parts(pg)) == 1 and game(pg, wing) is None and game(pg, cust) is None and not game(pg, "splendor")["played"], "刪掉聚會，因為這場才加的遊戲也恢復原狀")
    ck(clean(game(pg, "splendor"), "pn", "first", "log", "avail") == clean(old["users/u-me/games/splendor"], "log"), "原本的收藏資料沒有變", game(pg, "splendor"))
    pg.click("#toast button"); pg.wait_for_timeout(600); s2 = snap(pg)
    diff = [k for k in s1 if k.startswith(("users/", "reviews/")) and clean(s1[k]) != clean(s2.get(k))]
    ck(not diff, "按復原會全部回來", [(k, s1[k], s2.get(k)) for k in diff][:3])

    # ---- 玩伴、地點 ----
    pg.click("[data-ptab='mates']"); pg.wait_for_timeout(300)
    m = pg.locator(".ptmc").all_inner_texts()
    ck(len(m) == 2 and "一起玩 2 次" in m[0].replace("\n", " ").replace("  ", " ") and "最近 2026/12/06" in m[0].replace("\n", " "), "玩伴：次數、最近一起玩", m)
    ck("卡卡城" in m[0] and "我家" in m[0], "玩伴：一起去過哪裡", m[0])
    pg.click(".ptmc >> nth=0 >> [data-pgt]"); pg.wait_for_timeout(150)
    ck("殖民火星" in pg.inner_text(".ptmc >> nth=0") and "一起玩過 1 次" in pg.inner_text(".ptmc >> nth=0"), "玩伴：一起玩過哪些遊戲")
    pg.click(".ptmc >> nth=0 >> [data-ptf]"); pg.wait_for_timeout(300)
    ck(len(cards(pg)) == 2 and pg.locator("[data-ptf0]").count() == 1, "點「看這幾場聚會」只列跟他的", cards(pg))
    pg.click("[data-ptf0]"); pg.wait_for_timeout(200)
    pg.fill("#q", "表弟"); pg.wait_for_timeout(400); ck(len(cards(pg)) == 2, "搜尋可以找人", cards(pg)); pg.fill("#q", ""); pg.wait_for_timeout(300)
    # 朋友改暱稱：跟著變
    pg.evaluate(f"async () => {{ {STORE}['profiles/u-amy'].name = '小美美'; await window.BGB_MOCK.commit([]); }}"); pg.wait_for_timeout(400)
    ck("小美美" in cards(pg)[0], "朋友改暱稱，聚會裡也跟著變", cards(pg)[0])
    go(pg, "places")
    t = pg.inner_text("#view")
    ck("聚會 1 次" in t and "跟誰去過" in t, "地點卡片有聚會次數和跟誰去過", t[:400])
    pg.select_option("#plSort", "n"); pg.wait_for_timeout(200)
    ck("卡卡城" in pg.locator("#view .pc h3").first.inner_text(), "地點可以照聚會次數排", pg.locator("#view .pc h3").all_inner_texts())
    pg.locator("#view .pc").filter(has_text="卡卡城").first.locator("[data-ptf]").click(); pg.wait_for_timeout(400)
    ck(len(cards(pg)) == 1 and "卡卡城" in cards(pg)[0], "從地點看那裡的聚會", cards(pg))
    pg.click("[data-ptf0]")

    # ---- 遊戲頁 ----
    go(pg, "played"); L = pg.locator("#grid .card").all_inner_texts()
    ck(any("玩過 · 最近 2026/11/20 在卡卡城" in x for x in L) and not any(" 場" in x for x in L), "遊戲清單的卡片不寫玩過幾場，最近日期和地點還在", L)
    pg.click("#grid [data-open='terraforming-mars']"); pg.wait_for_timeout(500)
    t = pg.inner_text(".pthi")
    ck("小美美" in t and "表弟" in t and "卡卡城" in t, "遊戲頁：跟誰玩過、在哪裡玩過", t)
    row = pg.locator("#logList .ptr").first
    ck(row.count() == 1 and row.locator("[data-pt]").count() == 1 and not row.locator("input[type=date]").count(), "屬於聚會的那筆不能在這裡改日期", row.locator("[data-pt]").all_inner_texts())
    ck(not pg.locator("#ed .plr select:not(.lp)").count() and " 場" not in pg.inner_text("#playF") and "在這些地方玩過：卡卡城、" in pg.inner_text("#whereSum"), "遊玩記錄沒有場數選單，也不寫玩過幾場", pg.inner_text("#playF"))
    row.locator(".lm").fill("我 85 分"); pg.click("#logAdd"); pg.wait_for_timeout(150); pg.locator("#logList .ld").first.fill("2026-11-20"); pg.click("#logList .ptr [data-pt]"); pg.wait_for_timeout(300); pg.click("#ptEd"); pg.wait_for_timeout(200)
    ck("還沒儲存的修改" in toast(pg), "遊戲頁有沒存的修改，先提醒", toast(pg))
    pg.click("#ptFt [data-close]"); pg.wait_for_timeout(200); pg.click("#edF [type=submit]"); pg.wait_for_timeout(600)
    tm = game(pg, "terraforming-mars"); ck(tm["plays"] == 4 and [x["m"] for x in tm["log"] if x.get("pt") == P[0]["id"]] == ["我 85 分"], "遊戲頁改紀錄存得進去，還是同一場聚會；多記一筆就多一場", tm["log"])
    go(pg, "meet"); ck(not any("殖民火星 2 場" in x for x in cards(pg)), "那場只記一筆，就不寫場數", cards(pg))
    pg.context.close()


def part_score(br, url):
    # ---- 計分板存進聚會 ----
    pg = page(br, 390, flags="window.__SEED=1", errors=errs); sign_in(pg, url, "tools"); pg.set_default_timeout(6000)
    today = pg.evaluate("(() => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); })()")
    pg.click("[data-tool='sc']"); pg.wait_for_timeout(200)

    def play(names, gid):
        go(pg, "tools")
        for n in names:
            if not pg.locator(f"#scNames .spsel >> text={n}").count():
                pg.fill("#scI", n); pg.press("#scI", "Enter")
        pg.wait_for_timeout(100)
        if pg.locator("#scPick [data-gpx]").count(): pg.click("#scPick [data-gpx]")
        pg.fill("#scPick .gpq", gid); pg.wait_for_timeout(400); pg.click("#scPick .gpr [data-gpk] >> nth=0")
        pg.click("#scGo"); pg.wait_for_timeout(300)
        for i, s in enumerate(["50", "45", "38"][:len(names)]):
            pg.click(f".scp[data-i='{i}'] .scv"); [pg.click(f"#kp [data-kpn='{d}']") for d in s]; pg.click("#kpOk")
        pg.click("#scEnd"); pg.wait_for_timeout(300)

    play(["測試者", "小美", "表弟"], "強國")
    pg.click("#scMeet"); pg.wait_for_timeout(400)
    ck("已選 2 人" in pg.inner_text("#ptWn") and pg.input_value("#ptDt") == today and "50" in pg.input_value("#ptGl .lm"), "計分板「存進聚會」帶入玩家、今天、分數（自己不算）", pg.inner_text("#ptBd")[:120])
    ck(len(pg.evaluate(SCORES)) == 1, "還沒存之前，計分留著")
    save(pg)
    P = parts(pg); b = game(pg, "barrage")
    ck(len(P) == 1 and P[0]["who"] == [{"n": "小美", "u": "u-amy"}, {"n": "表弟"}] and P[0]["d"] == today, "計分板的玩家存成跟誰玩：選到朋友就記帳號", P)
    ck(b["plays"] == 1 and any(x.get("pt") == P[0]["id"] and "50" in x["m"] for x in b["log"]), "遊戲多一場，分數在紀錄裡", b["log"])
    ck(pg.evaluate(SCORES) == [], "存好後計分清掉")
    play(["測試者", "小美", "表弟"], "殖民")
    pg.click("#scMeet"); pg.wait_for_timeout(400)
    ck(pg.locator(".ptjn").count() == 1 and pg.locator("#ptGl .ptg").count() == 2, "今天已經有一場，第二款直接加進去", pg.inner_text("#ptBd")[:120])
    save(pg); P = parts(pg)
    ck(len(P) == 1 and game(pg, "terraforming-mars")["plays"] == 1 and game(pg, "barrage")["plays"] == 1, "還是同一場聚會，兩款遊戲，前一款沒有重複算", (len(P), game(pg, "barrage")["log"]))
    play(["測試者", "小美", "表弟"], "機密")
    pg.click("#scMeet"); pg.wait_for_timeout(300); pg.click("[data-ptsep]"); pg.wait_for_timeout(300)
    ck(not pg.locator(".ptjn").count() and pg.locator("#ptGl .ptg").count() == 1, "可以分開記成另一場")
    save(pg); ck(len(parts(pg)) == 2, "同一天有兩場", parts(pg))
    go(pg, "meet"); ck(len(cards(pg)) == 2, "時間軸列兩場", cards(pg))
    pg.context.close()


def part_auto(br, url):
    """紀錄裡有計分的：跟誰玩自動帶入（以前的紀錄也有），只是顯示，存檔才寫進聚會；清空過的不再帶。"""
    pg = page(br, 390, flags="window.__SEED=1;localStorage.setItem('spUid', JSON.stringify({PH: 'u-ken'}))", errors=errs); sign_in(pg, url); pg.set_default_timeout(6000)
    pg.evaluate("""async () => { const s = window.BGB_MOCK._store, set = (id, log) => { const g = s['users/u-me/games/' + id]; g.played = true; g.log = log; g.plays = log.length; g.last = log[0].d; };
      set('terraforming-mars', [{d: '2026-12-18', w: 'shop', n: '她的遊戲', c: 1, m: '計分：PH 88（贏）、Jyunyan Lin 76、測試者 63\\nPH：軌道 37、星星 16、目標1 5\\nJyunyan Lin：軌道 37、目標1 13\\n測試者：軌道 37、資源 4'}, {d: '', w: '', n: '', c: 1, m: '計分：小美 9（贏）、測試者 3'}]);
      set('barrage', [{d: '2026-12-18', w: 'shop', n: '她的遊戲', c: 1}, {d: '2026-12-10', w: 'home', n: '我', c: 1, m: '很好玩\\n計分（低分贏）：小美 -5（第1名）、玩家 1 12（第2名）、王、李 沒記到（第3名）、我 20（第4名）'}]);
      set('codenames', [{d: '2026-12-08', w: '', n: '', c: 1, m: '小美 90、我 88，計分很快'}]);
      await window.BGB_MOCK.commit([]); }"""); pg.wait_for_timeout(400)
    before = snap(pg); go(pg, "meet"); c = cards(pg)
    ck("跟 阿肯、Jyunyan Lin" in c[0] and "測試者" not in c[0], "有計分的聚會自動帶入跟誰玩，自己不算，計分板對過的名字算那位朋友", c[0])
    ck("跟 小美、玩家 1、王、李|" in c[1], "低分贏、負分、沒記到、名字有數字或頓號都讀得出來", c[1])
    ck("補上跟誰玩" in c[2], "不是計分板寫的文字不會亂猜", c[2])
    pg.click("[data-ptab='mates']"); pg.wait_for_timeout(200)
    ck(pg.locator(".ptmc").count() == 5, "玩伴統計也算進去", pg.locator(".ptmc h3").all_inner_texts()); pg.click("[data-ptab='time']"); pg.wait_for_timeout(200)
    ck(snap(pg) == before, "只是看，不會改到資料")
    go(pg, "played"); pg.click("#grid [data-open='terraforming-mars']"); pg.wait_for_timeout(400)
    ck(all(x in pg.inner_text("#withSum") for x in ["阿肯", "Jyunyan Lin", "小美"]), "遊戲頁的「跟這些人玩過」也有（沒填日期的那筆也算）", pg.inner_text("#withSum")); pg.click("#edF .x")
    # 存檔後寫進聚會
    go(pg, "meet"); pg.click("#ptB .ptc >> nth=0"); pg.wait_for_timeout(200); t = pg.inner_text("#ptBd")
    ck("從計分帶入" in t and "3 個人" in t and pg.inner_text("#ptEd") == "編輯", "打開會寫是從計分帶入的", t[:80])
    pg.click("#ptEd"); pg.wait_for_timeout(200); ck("已選 2 人" in pg.inner_text("#ptWn"), "編輯時已經選好", pg.inner_text("#ptWn")); save(pg)
    P = parts(pg); ck(len(P) == 1 and P[0]["who"] == [{"n": "阿肯", "u": "u-ken"}, {"n": "Jyunyan Lin"}] and "wx" not in P[0], "存檔後寫進聚會", P)
    ck(game(pg, "terraforming-mars")["plays"] == 2 and game(pg, "barrage")["plays"] == 2, "場數沒有變多")
    # 特地清空的：不再自動帶
    pg.click("#ptB .ptc >> nth=0"); pg.wait_for_timeout(200); pg.click("#ptEd"); pg.wait_for_timeout(200)
    pg.click("[data-ptw='u:u-ken']"); pg.click("[data-ptw^='n:']"); save(pg)
    ck("補上跟誰玩" in cards(pg)[0], "自己清空的就不再帶入", (cards(pg)[0], parts(pg)))
    # 新增一場，把那天有計分的加進來
    pg.click(".ptfl [data-ptnew]"); pg.wait_for_timeout(300); pg.fill("#ptDt", "2026-12-10"); pg.press("#ptDt", "Tab"); pg.wait_for_timeout(200)
    pg.click("[data-ptsd='0']"); pg.wait_for_timeout(150)
    ck("已選 3 人" in pg.inner_text("#ptWn"), "加進同一天有計分的遊戲，玩家一起帶進來", pg.inner_text("#ptWn"))
    pg.context.close()


def part_game(br, url):
    """遊戲頁的遊玩記錄直接標跟誰玩：存檔變成聚會，同一天同一個地點已經有的加進去；沒選人的照原本的方式。"""
    pg = page(br, 390, flags=FL, errors=errs); sign_in(pg, url, "played"); pg.set_default_timeout(6000)
    submit = lambda: (pg.click("#edF [type=submit]"), pg.wait_for_timeout(600))
    pick = lambda n, v: pg.click(f"#ed label:has([name={n}][value={v}])")
    def open_game(id):
        pg.evaluate("location.hash='all'"); pg.wait_for_timeout(300); pg.click(f"#grid [data-open='{id}']"); pg.wait_for_timeout(400)
    def place(row, name):
        row.locator("select.lp").select_option("new"); pg.wait_for_timeout(100); row.locator(".ln").fill(name)

    # 第一次玩：選朋友、打名字
    open_game("ark-nova"); pick("pl", "yes"); pick("fp", "first"); pg.wait_for_timeout(150)
    row = pg.locator("#firstList .lr")
    ck(row.locator("[data-rw]").inner_text() == "＋ 跟誰玩", "第一次玩那格有「跟誰玩」", row.locator(".rw").inner_text())
    row.locator(".ld").fill("2026-12-20"); place(row, "貓頭鷹桌遊"); row.locator("[data-rw]").click(); pg.wait_for_timeout(100)
    row.locator("[data-ptw='u:u-amy']").click(); row.locator(".rwi").fill("測試者、表弟"); row.locator(".rwi").press("Enter"); pg.wait_for_timeout(150)
    t = row.locator(".rw").inner_text(); ck("已選 2 人" in t and "會變成一場聚會" in t and pg.evaluate("document.querySelector('#ed').open"), "選法跟聚會一樣，按 Enter 是加名字、不會存檔，自己不會加", t)
    row.locator("[data-rw]").click(); pg.wait_for_timeout(100); ck(row.locator(".rwb").inner_text() == "跟 小美、表弟", "收起後寫跟誰玩", row.locator(".rwb").inner_text())
    ck("小美" in pg.inner_text("#withSum"), "上面的「跟這些人玩過」馬上算進去", pg.inner_text("#withSum")); submit()
    P = parts(pg); g = game(pg, "ark-nova")
    ck(len(P) == 1 and P[0]["who"] == [{"n": "小美", "u": "u-amy"}, {"n": "表弟"}] and (P[0]["d"], P[0]["w"], P[0]["n"]) == ("2026-12-20", "shop", "貓頭鷹桌遊"), "儲存後變成一場聚會", P)
    ck(g["played"] and len(g["log"]) == 1 and g["log"][0]["pt"] == P[0]["id"] and g["log"][0]["f"] == 1 and "小美" not in str(rev(pg, "ark-nova")), "只有一筆遊玩，朋友看不到跟誰玩", g["log"])
    ck("也記進聚會了" in toast(pg) and "看聚會" in toast(pg), "提示可以去看聚會", toast(pg))
    # 另一款，同一天同一個地點：加進那場
    open_game("splendor"); pick("pl", "yes"); pick("fp", "before"); pg.click("#logAdd"); pg.wait_for_timeout(150)
    row = pg.locator("#logList .lr").first; row.locator(".ld").fill("2026-12-20"); place(row, "貓頭鷹桌遊"); pg.wait_for_timeout(150)
    ck(row.locator("[data-rw]").inner_text() == "跟 小美、表弟", "那天那個地點已經有聚會，直接列出那場的人", row.locator(".rw").inner_text())
    row.locator("[data-rw]").click(); row.locator("[data-ptw='u:u-ken']").click(); pg.wait_for_timeout(100)
    ck("會加進 2026/12/20 貓頭鷹桌遊 那場聚會" in row.locator(".rwn").inner_text(), "說明會加進那場", row.locator(".rwn").inner_text())
    row.locator("[data-ptw='n:表弟']").click(); row.locator(".rwi").fill("小華"); submit()   # 打好名字沒按加入就存
    P = parts(pg); ck(len(P) == 1 and [x["n"] for x in P[0]["who"]] == ["小美", "阿肯", "小華"], "加進同一場，不另開；拿掉的人拿掉，沒按「加入」的名字也算", P)
    ck(game(pg, "splendor")["log"][0]["pt"] == P[0]["id"], "那筆記上同一場聚會"); go(pg, "meet")
    ck("方舟動物園" in cards(pg)[0] and "璀璨寶石" in cards(pg)[0], "時間軸同一場有兩款", cards(pg)[0])
    # 沒選人：照原本的方式
    open_game("gaia-project"); pg.click("#logAdd"); pg.wait_for_timeout(100); pg.locator("#logList .ld").first.fill("2026-12-21"); submit()
    ck(len(parts(pg)) == 1 and "pt" not in game(pg, "gaia-project")["log"][0] and "聚會" not in toast(pg), "沒選人就只記遊玩", game(pg, "gaia-project")["log"])
    # 以前的一筆補上人；同一次存兩筆同一天同地點的只有一場；沒日期的自己一場
    open_game("terraforming-mars"); L = pg.locator("#logList .lr"); n0 = L.count()
    L.nth(0).locator("[data-rw]").click(); L.nth(0).locator("[data-ptw='u:u-amy']").click(); pg.wait_for_timeout(100)
    pg.click("#logAdd"); pg.wait_for_timeout(150); L.nth(0).locator(".ld").fill("2026-11-20"); place(L.nth(0), "卡卡城"); L.nth(0).locator("[data-rw]").click(); L.nth(0).locator("[data-ptw='u:u-ken']").click()
    L.nth(n0).locator("[data-rw]").click(); L.nth(n0).locator(".rwi").fill("表弟"); L.nth(n0).locator("[data-rwa]").click(); pg.wait_for_timeout(100); submit()
    P = {x["d"]: x for x in parts(pg)}; ck(len(P) == 3 and {x["n"] for x in P["2026-11-20"]["who"]} == {"小美", "阿肯"} and P[""]["who"] == [{"n": "表弟"}], "以前的紀錄也能補；同一次存的同一天同地點只有一場；沒日期的自己一場", P)
    ck(len(game(pg, "terraforming-mars")["log"]) == n0 + 1, "場數沒有多算", game(pg, "terraforming-mars")["log"])
    # 取消不會存；選了人沒存就去改聚會會提醒
    s0 = snap(pg); open_game("codenames"); r = pg.locator("#logList .lr").first; r.locator("[data-rw]").click(); r.locator("[data-ptw='u:u-amy']").click(); pg.click("#ed .df [data-close]"); pg.wait_for_timeout(200)
    ck(snap(pg) == s0, "按取消不會存")
    open_game("terraforming-mars"); r = pg.locator("#logList .lr:not(.ptr)").first; r.locator("[data-rw]").click(); r.locator("[data-ptw='u:u-amy']").click(); pg.click("#logList .ptr [data-pt] >> nth=0"); pg.wait_for_timeout(200); pg.click("#ptEd"); pg.wait_for_timeout(200)
    ck("還沒儲存的修改" in toast(pg), "選了人還沒存，先提醒", toast(pg))
    pg.context.close()


def part_sc(br, url):
    # ---- 從聚會直接計分，存回同一場的那一款 ----
    pg = page(br, 390, flags=FL, errors=errs); sign_in(pg, url); pg.set_default_timeout(6000)
    today = pg.evaluate("(() => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); })()")
    pg.evaluate(f"""async t => {{ const s = {STORE}, g = id => s['users/u-me/games/' + id];
      s['users/u-me/games/__ptodayone'] = {{d: t, w: 'home', n: '我', who: [{{n: '阿肯', u: 'u-ken'}}], m: '', at: 9, upd: 9, nw: {{}}}};
      s['users/u-me/games/__poldone11'] = {{d: '2026-12-18', w: 'shop', n: '她的遊戲', who: [{{n: '小美', u: 'u-amy'}}, {{n: '表弟'}}], m: '好玩', at: 8, upd: 8, nw: {{}}}};
      const add = (id, r) => {{ const x = g(id); x.played = true; x.log = [r, ...(x.log || [])]; }};
      add('gaia-project', {{d: t, w: 'home', n: '我', pt: 'todayone'}});
      add('barrage', {{d: '2026-12-18', w: 'shop', n: '她的遊戲', m: '水壩被堵死', pt: 'oldone11'}}); add('codenames', {{d: '2026-12-18', w: 'shop', n: '她的遊戲', pt: 'oldone11'}});
      await window.BGB_MOCK.commit([]); }}""", today); pg.wait_for_timeout(400)
    sc = lambda i=0: (pg.evaluate(SCORES) + [None] * 9)[i]   # 0＝最新開始的那場
    names = lambda: pg.locator(".scp .nm").all_inner_texts()
    count = lambda: {k.split("/")[-1]: len(v.get("log") or []) for k, v in snap(pg).items() if k.startswith("users/u-me/games/") and "/__" not in k}
    dlg = lambda: pg.evaluate("[...document.querySelectorAll('dialog[open]')].map(d => d.id)")
    def pts(*L):
        for i, x in enumerate(L):
            pg.click(f".scp[data-i='{i}'] .scv"); [pg.click(f"#kp [data-kpn='{d}']") for d in x]; pg.click("#kpOk")
    def meet(text):
        go(pg, "meet"); pg.click(f"#ptB .ptc:has-text('{text}')"); pg.wait_for_timeout(300)
    spn = pg.evaluate("localStorage.getItem('spNames')"); n0 = count(); np = len(parts(pg))

    meet("她的遊戲")
    ck(pg.locator("#ptD [data-ptsc]").all_inner_texts() == ["計分", "計分"], "聚會裡每款遊戲旁邊有「計分」", pg.locator("#ptD [data-ptsc]").all_inner_texts())
    pg.click("#ptD [data-ptsc='barrage']"); pg.wait_for_timeout(300)
    ck(dlg() == ["scD"] and names() == ["測試者", "小美", "表弟"] and "強國爭壩" in pg.inner_text("#scT"), "直接開始計分，玩家自動帶入，自己也在", (dlg(), names()))
    ck(pg.evaluate("localStorage.getItem('spNames')") == spn, "抽名單的名單沒有被換掉")
    pts("50", "45"); pg.click("#scD [data-close]"); pg.wait_for_timeout(400)
    ck(dlg() == ["ptD"] and pg.inner_text("#ptD [data-ptsc='barrage']") == "繼續計分", "收起來回到那場聚會，按鈕變成「繼續計分」", (dlg(), pg.inner_text("#ptD [data-ptsc='barrage']")))
    # 另一款也要計分：直接開始，兩場各自留著，計分畫面上可以互相切換
    pg.click("#ptD [data-ptsc='codenames']"); pg.wait_for_timeout(300)
    ck(dlg() == ["scD"] and len(pg.evaluate(SCORES)) == 2 and sc(1)["s"][:2] == [50, 45] and sc(0)["pt"]["k"] == sc(1)["pt"]["k"], "同一場聚會的另一款直接開始計分，原本那場的分數還在", (dlg(), sc(1)["s"]))
    pts("7"); ck(pg.locator("#scB [data-scto] b").all_inner_texts() == ["強國爭壩", "機密代號"], "計分畫面列出同時在記的兩場", pg.locator("#scB [data-scto] b").all_inner_texts())
    pg.click("#scB [data-scto] >> nth=0"); pg.wait_for_timeout(200); ck("強國爭壩" in pg.inner_text("#scT") and pg.locator(".scp .scv").all_inner_texts()[:2] == ["50", "45"], "點一下換回那場，分數都在", pg.inner_text("#scT"))
    pg.click("#scHold"); pg.wait_for_timeout(400)
    ck(dlg() == ["ptD"] and pg.locator("#ptD [data-ptsc]").all_inner_texts() == ["繼續計分", "繼續計分"] and "已保存" in pg.inner_text("#tmsg") and pg.locator("#ptD #toast").count() == 1, "按「先保存」回到聚會，兩款都能繼續", (dlg(), pg.inner_text("#tmsg")))
    # 重新整理也接得回來，從幫手繼續
    pg.reload(); pg.wait_for_timeout(300)
    if not pg.locator("#tabs a").first.is_visible(): sign_in(pg, url)
    pg.evaluate(f"0"); go(pg, "tools"); pg.wait_for_timeout(300)
    ck(sc()["pt"]["d"] == "2026-12-18", "重新整理後還記得是哪一場", sc()["pt"])
    pg.context.close()

    # 第二輪：一路算完存檔（重新整理會清掉假資料庫，所以重開）
    pg = page(br, 390, flags=FL, errors=errs); sign_in(pg, url); pg.set_default_timeout(6000)
    pg.evaluate(f"""async t => {{ const s = {STORE}, g = id => s['users/u-me/games/' + id];
      s['users/u-me/games/__ptodayone'] = {{d: t, w: 'home', n: '我', who: [{{n: '阿肯', u: 'u-ken'}}], m: '', at: 9, upd: 9, nw: {{}}}};
      s['users/u-me/games/__poldone11'] = {{d: '2026-12-18', w: 'shop', n: '她的遊戲', who: [{{n: '小美', u: 'u-amy'}}, {{n: '表弟'}}], m: '好玩', at: 8, upd: 8, nw: {{}}}};
      const add = (id, r) => {{ const x = g(id); x.played = true; x.log = [r, ...(x.log || [])]; }};
      add('gaia-project', {{d: t, w: 'home', n: '我', m: '滿'.repeat(290), pt: 'todayone'}});
      add('barrage', {{d: '2026-12-18', w: 'shop', n: '她的遊戲', m: '水壩被堵死', pt: 'oldone11'}}); add('codenames', {{d: '2026-12-18', w: 'shop', n: '她的遊戲', m: '計分（低分贏）：小美 3（贏）、測試者 9', pt: 'oldone11'}}); add('codenames', {{d: '2026-12-18', w: 'shop', n: '她的遊戲', pt: 'oldone11'}});
      await window.BGB_MOCK.commit([]); }}""", today); pg.wait_for_timeout(400)
    n0 = count(); np = len(parts(pg)); inv = lambda: [v for k, v in snap(pg).items() if k.startswith("invites/")]
    meet("她的遊戲"); pg.click("#ptD [data-ptsc='barrage']"); pg.wait_for_timeout(300); pts("50", "45", "38"); pg.click("#scEnd"); pg.wait_for_timeout(300)
    b = pg.inner_text("#scB"); ck("存回2026/12/18（五）她的遊戲那場" in b and "她的遊戲" in b and "不會多一筆" in b and not pg.locator("#scSave").count(), "結果頁寫清楚會存回哪一場", b[-160:])
    pg.click("[data-sclw='1']"); ck("表弟" in pg.locator(".scr li").first.inner_text(), "可以改成分數低的贏", pg.locator(".scr li").first.inner_text()); pg.click("[data-sclw='']")
    pg.click("#scInv"); pg.wait_for_timeout(200); pg.click("#ivGo"); pg.wait_for_timeout(400); ck([x["d"] for x in inv()] == ["2026-12-18"], "送給朋友的是那天的日期", inv())
    pg.click("#scMeet"); pg.wait_for_timeout(400)
    ck(dlg() == ["ptD"] and pg.input_value("#ptDt") == "2026-12-18" and pg.locator("#ptGl .ptg").count() == 3 and "強國爭壩" in pg.inner_text(".ptjn") and not pg.locator("[data-ptsep]").count(), "帶回那一場（不是今天的），沒有多一款", (dlg(), pg.input_value("#ptDt"), pg.inner_text(".ptjn")))
    ck("已選 2 人" in pg.inner_text("#ptWn"), "跟誰玩沒有重複", pg.inner_text("#ptWn"))
    pg.click("[data-ptcancel]"); pg.wait_for_timeout(200); ck(sc() and sc()["end"], "按取消：分數還在")
    pg.click("#ptB .ptc:has-text('她的遊戲')"); pg.wait_for_timeout(200); ck(pg.inner_text("#ptD [data-ptsc='barrage']") == "看結果", "回到聚會按「看結果」"); pg.click("#ptD [data-ptsc='barrage']"); pg.wait_for_timeout(200); pg.click("#scMeet"); pg.wait_for_timeout(400)
    save(pg); L = game(pg, "barrage")["log"]
    ck(count() == n0 and len(parts(pg)) == np, "沒有多一筆，也沒有多一場", (n0, count(), len(parts(pg))))
    ck([x["m"] for x in L if x.get("pt") == "oldone11"] == ["水壩被堵死\n計分：測試者 50（贏）、小美 45、表弟 38"], "分數接在原本的紀錄後面", L)
    P = {x["id"]: x for x in parts(pg)}; ck(P["oldone11"]["who"] == [{"n": "小美", "u": "u-amy"}, {"n": "表弟"}] and P["oldone11"]["m"] == "好玩" and P["todayone"]["who"] == [{"n": "阿肯", "u": "u-ken"}], "聚會原本的資料都還在，今天那場沒被動到", P)
    ck(not sc(), "存好後計分清掉")
    # 同一款記了兩筆：寫進還沒計分的那筆；上次是低分贏就照低分贏
    meet("她的遊戲"); pg.click("#ptD [data-ptsc='codenames']"); pg.wait_for_timeout(300); ck(sc()["low"] is True, "照這款上次的：分數低的贏"); pts("7", "4", "5"); pg.click("#scEnd"); pg.click("#scMeet"); pg.wait_for_timeout(400); save(pg)
    L = [x.get("m", "") for x in game(pg, "codenames")["log"] if x.get("pt") == "oldone11"]
    ck(sorted(L) == sorted(["計分（低分贏）：小美 3（贏）、測試者 9", "計分（低分贏）：小美 4（贏）、表弟 5、測試者 7"]) and count() == n0, "同一款有兩筆：寫進還沒計分的那筆，另一筆沒動", L)
    # 紀錄快滿了：原本的字留著，提醒
    meet("我家"); pg.click("#ptD [data-ptsc='gaia-project']"); pg.wait_for_timeout(300); pts("50", "45"); pg.click("#scEnd"); pg.click("#scMeet"); pg.wait_for_timeout(500)
    v = pg.input_value("#ptGl .lm"); ck(v.startswith("滿" * 290 + "\n計分：") and len(v) <= 300 and "快滿了" in toast(pg), "紀錄快滿了：原本的字都在，會提醒", (len(v), toast(pg))); pg.click("[data-ptcancel]"); pg.wait_for_timeout(200)
    # 自動排的那場（還沒存成聚會、沒記跟誰玩）：清掉上一場、先加人，存檔後變成聚會，用原本那筆
    meet("卡卡城"); pg.click("#ptD [data-ptsc='terraforming-mars']"); pg.wait_for_timeout(400)
    ck(names() == ["測試者"] and pg.locator("#kp #plI").is_visible() and "先加一起玩的人" in toast(pg), "沒記跟誰玩：先有自己，直接打開加人", (names(), toast(pg)))
    pg.click("#kp [data-pla='小美']"); pg.fill("#plI", "表弟"); pg.press("#plI", "Enter"); pg.click("#kp [data-kpx]"); pts("80", "70", "60"); pg.click("#scEnd"); pg.click("#scMeet"); pg.wait_for_timeout(400); save(pg)
    P = [x for x in parts(pg) if x["d"] == "2026-11-20"]; L = [x for x in game(pg, "terraforming-mars")["log"] if x["d"] == "2026-11-20"]
    ck(len(P) == 1 and P[0]["who"] == [{"n": "小美", "u": "u-amy"}, {"n": "表弟"}] and [(x["m"], x.get("pt")) for x in L] == [("我 82 分\n計分：測試者 80（贏）、小美 70、表弟 60", P[0]["id"])] and count() == n0, "自動排的那場存成聚會，用原本那筆", (P, L))
    # 遊戲頁有沒存的修改：先提醒
    go(pg, "played"); pg.click("#grid [data-open='barrage']"); pg.wait_for_timeout(300); pg.fill("#f-note", "改到一半"); pg.click("#logList .ptr [data-pt] >> nth=0"); pg.wait_for_timeout(200); pg.click("#ptD [data-ptsc='barrage']"); pg.wait_for_timeout(200)
    ck("還沒儲存的修改" in toast(pg) and [x["gid"] for x in pg.evaluate(SCORES)] == ["gaia-project"], "遊戲頁有沒存的修改，先提醒，不會開始新的計分（剛才取消的那場還留著）", toast(pg))
    pg.context.close()


OVER = """sel => { const W = document.documentElement.clientWidth, L = [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).position !== 'fixed' && (r.right > W + 0.5 || r.left < -0.5); }).map(e => e.tagName + '#' + e.id + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().right));
  const T = [...document.querySelectorAll(sel)].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1).map(e => 'track ' + e.tagName + '#' + e.id + '.' + e.className);
  return [...L.slice(0, 5), ...T, ...(document.documentElement.scrollWidth > W ? ['page ' + document.documentElement.scrollWidth] : [])]; }"""


def part_width(br, url, w):
    """長名字、長地點、很多人很多款的時候，每個畫面都不能超出去。"""
    pg = page(br, w, flags=FL, errors=errs); sign_in(pg, url); pg.set_default_timeout(6000)
    pg.evaluate(f"""async () => {{ const s = {STORE}, g = id => s['users/u-me/games/' + id];
      s['users/u-me/games/__plongone1'] = {{d: '2026-12-24', w: 'shop', n: '名字很長很長的桌遊店台北車站地下街旗艦店二樓', who: [{{n: '小美', u: 'u-amy'}}, {{n: '阿肯', u: 'u-ken'}}, ...Array.from({{length: 12}}, (_, i) => ({{n: '名字長達十個字的朋友' + i}})), {{n: 'VeryLongEnglishName20'.slice(0, 20)}}], m: '很長的紀錄'.repeat(40), at: 5, upd: 5, nw: {{}}}};
      for (const id of ['terraforming-mars', 'gaia-project', 'barrage', 'brass-birmingham', 'codenames', 'splendor']) {{ const x = g(id); x.played = true; x.log = [{{d: '2026-12-24', w: 'shop', n: '名字很長很長的桌遊店台北車站地下街旗艦店二樓', c: 12, m: '小美 90、阿肯 88、我 120（贏）'.repeat(3), pt: 'longone1'}}, ...(x.log || [])]; x.plays = (x.plays || 0) + 12; }}
      await window.BGB_MOCK.commit([]); }}"""); pg.wait_for_timeout(400)
    def chk(name, sel="body *"):
        r = pg.evaluate(OVER, sel); ck(not r, f"{w} 寬：{name}沒有超出畫面", r or "")
    chk("總覽")
    go(pg, "meet"); chk("時間軸")
    tops = pg.evaluate("[...document.querySelectorAll('#subt a')].map(a => Math.round(a.getBoundingClientRect().top))"); ck(len(set(tops)) == 1, f"{w} 寬：四個小分頁在同一行", tops)
    pg.click("[data-ptab='mates']"); pg.wait_for_timeout(200); pg.click(".ptmc >> nth=0 >> [data-pgt]"); chk("玩伴")
    pg.click("[data-ptab='time']"); pg.wait_for_timeout(200)
    pg.click("#ptB .ptc >> nth=0"); pg.wait_for_timeout(300); chk("一場聚會", "#ptD, #ptD *")
    pg.click("#ptD [data-ptsc] >> nth=0"); pg.wait_for_timeout(300); chk("從聚會計分", "#scD, #scD *"); pg.click("#scD [data-close]"); pg.wait_for_timeout(300); pg.click("#ptD [data-ptsc] >> nth=2"); pg.wait_for_timeout(300); chk("同時計分的兩場", "#scD, #scD *"); pg.click("#scHold"); pg.wait_for_timeout(300); chk("保存後回到聚會", "#ptD, #ptD *")
    pg.click("#ptEd"); pg.wait_for_timeout(300); pg.select_option("#ptPl", "new"); pg.wait_for_timeout(100); chk("編輯聚會", "#ptD, #ptD *")
    small = pg.evaluate("[...document.querySelectorAll('#ptD input, #ptD select, #ptD textarea')].filter(e => e.type !== 'checkbox' && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.id || e.className)")
    ck(not small, f"{w} 寬：輸入框的字夠大，iPhone 點了不會自動放大", small)
    pg.click("[data-ptcancel]"); pg.click("#ptFt [data-close]")
    go(pg, "places"); chk("地點")
    go(pg, "played"); pg.click("#grid [data-open='barrage']"); pg.wait_for_timeout(400); pg.evaluate("document.querySelectorAll('#logList [data-rw]').forEach(b => b.click())"); pg.wait_for_timeout(150); pg.click("#logList .rw [data-ptw] >> nth=0"); chk("遊戲頁", "#ed, #ed *")
    small = pg.evaluate("[...document.querySelectorAll('#ed .rwi')].filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).length"); ck(pg.locator("#ed .rwi").count() and not small, f"{w} 寬：遊戲頁輸入名字的字夠大", small)
    pg.context.close()


def part_empty(br, url):
    # ---- 還沒有任何聚會 ----
    pg = page(br, 390, flags="window.__UID='u-new'", errors=errs); sign_in(pg, url, "meet")
    ck("還沒有聚會" in pg.inner_text("#ptB"), "沒有聚會時有說明", pg.inner_text("#ptB"))
    pg.context.close()


PARTS = {"rec": part_rec, "score": part_score, "empty": part_empty, "auto": part_auto, "game": part_game, "sc": part_sc, **{str(w): (lambda br, url, w=w: part_width(br, url, w)) for w in (360, 375, 390, 402, 430)}}
if not sys.argv[1:]:
    sys.exit(fan_out(__file__, [["rec"], ["score", "empty"], ["auto"], ["game"], ["sc"], ["360", "375", "390"], ["402", "430"]]))   # 沒指定就分成幾段同時跑
with server() as url, sync_playwright() as p:
    br = launch(p)
    for k in sys.argv[1:]: PARTS[k](br, url)
    sys.exit(ck.done(errs))
