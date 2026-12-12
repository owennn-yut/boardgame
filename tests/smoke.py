"""主要功能的冒煙測試：python3 tests/smoke.py（需要 Python 的 playwright）。
登入、記錄一款遊戲（評分區間、每場紀錄、想再玩）、想玩和想再玩分開、心得排序與分頁、遊戲幫手（起始玩家、計分板）、排名圖、書櫃開放給朋友看、管理者整理桌遊店、使用說明。"""
import json, sys
from playwright.sync_api import sync_playwright
from helpers import server, launch, page, sign_in, Check, ROOT

ck, errs = Check(), []


def rate(pg, stars):
    pg.locator("#f-rate").evaluate("e => e.scrollIntoView({block:'center'})")
    pg.wait_for_timeout(100)
    b = pg.locator("#f-rate").bounding_box()
    pg.mouse.click(b["x"] + b["width"] * (stars / 5 - 0.05), b["y"] + b["height"] / 2)
    pg.wait_for_timeout(80)


with server() as url, sync_playwright() as p:
    br = launch(p)

    # 使用說明（登入前也看得到）
    pg = page(br, errors=errs)
    pg.goto(url); pg.wait_for_timeout(400)
    pg.click("#authBand [data-help]"); pg.wait_for_timeout(300)
    ck(pg.locator("#h-rate .rz li").count() == 5, "說明裡的評分標準有 5 區")
    ck(pg.locator("#h-tools").count() == 1, "說明裡有遊戲幫手")
    ck(pg.locator("#h-tier").count() == 1, "說明裡有排名圖")
    pg.context.close()

    pg = page(br, flags="window.__SEED=1;window.__MANYREV=1", errors=errs)
    sign_in(pg, url, "all")
    ck(pg.locator("#grid [data-open]").count() == 8, "全部分頁列出 8 款")

    # 想再玩：改成玩過了預設不勾，位置在第一次玩下面
    pg.click("#grid [data-open='orloj']"); pg.wait_for_timeout(400)
    ck(pg.is_checked("#f-want"), "天文鐘原本在想玩")
    pg.click("label.tog:has(input[name=pl][value=yes]) span"); pg.wait_for_timeout(150)
    ck(not pg.is_checked("#f-want"), "改成玩過了，想再玩預設不勾")
    ck(pg.evaluate("document.querySelector('.wantr').nextElementSibling.classList.contains('rh')"), "想再玩在我的評分上面")
    pg.click("label.tog:has(input[name=fp][value=first]) span"); pg.wait_for_timeout(150)

    # 評分區間
    for v, zone in [(5, "熱愛區"), (3.5, "喜歡區"), (2.5, "普通區"), (1.5, "無感區"), (1, "踩雷區")]:
        rate(pg, v)
        ck(zone in pg.inner_text("#f-rz"), f"{v} 分顯示{zone}", pg.inner_text("#f-rz"))
    rate(pg, 4.5)
    pg.click("#f-rzb"); pg.wait_for_timeout(250)
    ck(pg.evaluate("document.getElementById('rzD').open") and pg.inner_text("#rzL li.on b") == "熱愛區", "評分標準小視窗標出目前的區")
    pg.mouse.click(10, 10); pg.wait_for_timeout(200)
    ck(not pg.evaluate("document.getElementById('rzD').open") and pg.evaluate("document.getElementById('ed').open"), "點外面關掉小視窗，遊戲頁還開著")

    # 每場紀錄
    pg.click("#firstList [data-memo]"); pg.keyboard.type("我 82 分，走時間軸")
    pg.click("#logAdd"); pg.wait_for_timeout(100)
    pg.click("#logList [data-memo]"); pg.keyboard.type("太晚蓋塔")
    pg.click("#edF button[type=submit]"); pg.wait_for_timeout(500)
    d = pg.evaluate("window.BGB_MOCK.get('users','u-me','games','orloj')")
    ck([x.get("m") for x in d["log"]] == ["我 82 分，走時間軸", "太晚蓋塔"], "每場紀錄存進自己的記錄", [x.get("m") for x in d["log"]])
    ck(not d.get("want"), "沒勾想再玩，就離開想玩")
    r = pg.evaluate("window.BGB_MOCK.get('reviews','orloj__u-me')")
    ck("時間軸" not in json.dumps(r, ensure_ascii=False), "紀錄不會出現在公開的心得")
    ck(bool(r.get("at")), "新的心得有第一次寫下的時間")

    # 只是編輯，心得時間不變
    before = pg.evaluate("window.BGB_MOCK.get('reviews','terraforming-mars__u-me')")
    pg.click("#grid [data-open='terraforming-mars']"); pg.wait_for_timeout(400)
    pg.fill("#f-note", "改一下心得內容"); pg.click("#edF button[type=submit]"); pg.wait_for_timeout(500)
    after = pg.evaluate("window.BGB_MOCK.get('reviews','terraforming-mars__u-me')")
    ck(after.get("at") == (before.get("at") or before["upd"]), "編輯舊心得不會變成最新")

    # 心得分頁
    pg.evaluate("location.hash='friends'"); pg.wait_for_timeout(400)
    pg.select_option(".panel [data-pgn]", "10"); pg.wait_for_timeout(200)
    ck(pg.locator(".panel .feed li").count() == 10, "最新心得每頁 10 則")
    ck(pg.inner_text(".panel .feed li .l1 b >> nth=0") == "天文鐘", "剛寫的心得在最上面", pg.inner_text(".panel .feed li .l1 b >> nth=0"))
    pg.locator(".panel .pgr").scroll_into_view_if_needed()
    pg.click(".panel [data-pgp='1']"); pg.wait_for_timeout(300)
    top, bar = pg.evaluate("[document.querySelector('.panel:has(.feed)').getBoundingClientRect().top, document.getElementById('tabbar').getBoundingClientRect().bottom]")
    ck(pg.inner_text(".panel .pgn span").startswith("2 /") and bar - 2 <= top <= bar + 40, "換到第 2 頁並捲回清單開頭", f"top={top:.0f} 分頁列底={bar:.0f}")
    pg.evaluate("location.hash='all'"); pg.wait_for_timeout(300); pg.evaluate("location.hash='friends'"); pg.wait_for_timeout(400)
    ck(pg.inner_text(".panel .pgn span").startswith("1 /"), "離開再回來朋友頁，回到第 1 頁")

    # 遊戲幫手：手指選人（用 CDP 模擬多點觸控）、抽名單
    pg.evaluate("location.hash='tools'"); pg.wait_for_timeout(400)
    cdp = pg.context.new_cdp_session(pg)
    z = pg.locator("#fz").bounding_box()
    pts = [(z["x"] + 80, z["y"] + 100), (z["x"] + 280, z["y"] + 150), (z["x"] + 170, z["y"] + 330)]
    touch = lambda t, ps: cdp.send("Input.dispatchTouchEvent", {"type": t, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(ps)]})
    touch("touchStart", pts); pg.wait_for_timeout(2400)
    ck(pg.locator("#fz .fp.win").count() == 1 and pg.locator("#fz .fp.lose").count() == 2, "三根手指，選出一位起始玩家")
    touch("touchEnd", []); pg.wait_for_timeout(1500)
    ck(pg.locator("#fz .fp").count() == 0, "手指放開後重來")
    pg.click("[data-spk='order']"); touch("touchStart", pts); pg.wait_for_timeout(2400)
    ck(sorted(pg.eval_on_selector_all("#fz .fp b", "e => e.map(x => x.textContent)")) == ["1", "2", "3"], "排出順序 1、2、3")
    touch("touchEnd", []); pg.wait_for_timeout(1500)
    pg.click("[data-spm='list']"); pg.click("[data-spk='one']")
    pg.fill("#spI", "小明"); pg.press("#spI", "Enter"); pg.click("#spSug button >> nth=0")
    pg.click("#spGo"); pg.wait_for_timeout(2000)
    ck("起始玩家" in pg.inner_text("#spR"), "抽名單抽出起始玩家", pg.inner_text("#spR").replace("\n", " "))
    pg.click("[data-spk='order']"); pg.click("#spGo"); pg.wait_for_timeout(200)
    order = pg.eval_on_selector_all("#spR .spo li", "e => e.map(x => x.childNodes[1].textContent)")
    ck(order == pg.evaluate("JSON.parse(localStorage.getItem('spNames'))"), "排出順序後名單照順序排", order)

    # 計分板：名單共用、加減分、數字鍵、復原、重新整理不見、結束後存成一場紀錄
    pg.click("[data-tool='sc']"); pg.wait_for_timeout(200)
    ck(pg.locator("#tSC").is_visible() and not pg.locator("#tSP").is_visible(), "切到計分板")
    ck(pg.eval_on_selector_all("#scNames button", "e => e.length") == 2, "計分板的玩家跟抽名單同一份")
    pg.fill("#scI", "小華"); pg.press("#scI", "Enter")
    pg.fill("#scPick .gpq", "天文"); pg.wait_for_timeout(100)
    pg.click("#scPick [data-gpk='orloj']"); pg.wait_for_timeout(100)
    ck("天文鐘" in pg.inner_text("#scPick"), "選了天文鐘")
    pg.click("#scGo"); pg.wait_for_timeout(300)
    ck(pg.evaluate("document.getElementById('scD').open") and pg.locator("#scB .scp").count() == 3, "開始計分，3 張玩家卡片")
    pg.click(".scp[data-i='0'] [data-scd='10']"); pg.click(".scp[data-i='0'] [data-scd='5']"); pg.click(".scp[data-i='1'] [data-scd='1']")
    pg.click(".scp[data-i='1'] .scv"); pg.wait_for_timeout(200)
    for k in ["2", "0"]: pg.click(f"#kp [data-kpn='{k}']")
    ck(pg.inner_text("#kpOk") == "加 20 分" and "1 → 21" in pg.inner_text("#kpNow"), "數字鍵顯示加 20 分", pg.inner_text("#kpOk"))
    pg.click("#kpOk"); pg.wait_for_timeout(100)
    pg.click(".scp[data-i='2'] .kb"); pg.click("#kp [data-kpm='set']"); pg.click("#kp [data-kpn='7']"); pg.click("#kpOk")
    vals = lambda: pg.eval_on_selector_all("#scB .scv", "e => e.map(x => x.textContent)")
    ck(vals() == ["15", "21", "7"], "加減分和改總分", vals())
    ck(pg.locator(".scp[data-i='1'] .lead").is_visible() and not pg.locator(".scp[data-i='0'] .lead").is_visible(), "領先標在最高分的人")
    pg.click("#scUndo"); pg.wait_for_timeout(100)
    ck(vals() == ["15", "21", "0"], "復原上一步", vals())
    pg.reload(); pg.wait_for_timeout(400); pg.click("#au-google"); pg.wait_for_timeout(900)   # 假 Firebase 重新整理會登出
    ck("計分中" in pg.inner_text("#scNow"), "重新整理後還有進行中的計分", pg.inner_text("#scNow").replace("\n", " "))
    pg.click("[data-scopen]"); pg.wait_for_timeout(300)
    ck(vals() == ["15", "21", "0"], "繼續計分，分數還在", vals())
    pg.click("#scEnd"); pg.wait_for_timeout(200)
    ck(pg.eval_on_selector_all("#scB .scr li", "e => e.map(x => x.textContent.replace(/\\s+/g, ''))")[0].startswith("1"), "結束後列出名次")
    pg.click("#scSave"); pg.wait_for_timeout(600)
    ck(pg.evaluate("document.getElementById('ed').open") and pg.is_checked("input[name=fp][value=first]"), "沒玩過的遊戲：打開遊戲頁，設成第一次玩")
    memo = pg.input_value("#firstList .lm")
    ck(memo.startswith("計分：") and "21（贏）" in memo, "紀錄欄帶入分數", memo)
    pg.click("#edF button[type=submit]"); pg.wait_for_timeout(500)
    d = pg.evaluate("window.BGB_MOCK.get('users','u-me','games','orloj')")
    ck(d["played"] and d["log"] and d["log"][0].get("m") == memo and d["log"][0].get("f") == 1, "存成天文鐘的第一場紀錄", d.get("log"))
    ck(pg.evaluate("localStorage.getItem('scoreNow')") is None and pg.inner_text("#scNow") == "", "存好後計分完成")

    # 玩過的遊戲：新增一筆在最上面
    pg.click("#scGo"); pg.wait_for_timeout(300)
    pg.click(".scp[data-i='0'] [data-scd='5']"); pg.click("#scEnd"); pg.wait_for_timeout(200)
    pg.fill("#scB .gpq", "強國"); pg.wait_for_timeout(100); pg.click("#scB [data-gpk='barrage']"); pg.wait_for_timeout(100)
    pg.click("#scSave"); pg.wait_for_timeout(600)
    ck(pg.locator("#logList .lr").count() >= 1 and pg.input_value("#logList .lr >> nth=0 >> .lm").startswith("計分："), "玩過的遊戲：新增一筆今天的遊玩")
    pg.click("#ed .df [data-close]"); pg.wait_for_timeout(300)
    ck("已結束" in pg.inner_text("#scNow"), "沒按儲存，計分還留著")

    # 第一次玩、還沒記錄過的新遊戲：從遊戲庫選，存的時候一起加進記錄
    pg.click("[data-scopen]"); pg.wait_for_timeout(300); pg.click("#scB [data-gpx]"); pg.wait_for_timeout(100)
    pg.fill("#scB .gpq", "azul"); pg.wait_for_timeout(1500)
    btn = pg.locator("#scB .gpr [data-gpb] >> nth=0")
    nid = btn.get_attribute("data-gpk")
    ck(nid and "已在記錄裡" not in btn.inner_text(), "搜尋得到還沒記錄過的遊戲", f"{nid} {btn.inner_text()}".replace("\n", " "))
    btn.click(); pg.wait_for_timeout(100)
    pg.click("#scSave"); pg.wait_for_timeout(1200)
    ck(pg.evaluate("document.getElementById('ed').open") and pg.inner_text("#edT") == "加入我的記錄", "新遊戲打開「加入我的記錄」")
    ck(pg.input_value("#firstList .lm").startswith("計分："), "新遊戲的第一次玩帶入分數")
    pg.click("#edF button[type=submit]"); pg.wait_for_timeout(600)
    d = pg.evaluate(f"window.BGB_MOCK.get('users','u-me','games','{nid}')")
    ck(d and d["played"] and d["log"][0]["m"].startswith("計分："), "新遊戲加進記錄，也存了這場", (d or {}).get("log"))

    # BGG 上沒有的：自己新增
    pg.click("#scGo"); pg.wait_for_timeout(300); pg.click("#scEnd"); pg.wait_for_timeout(200)
    pg.fill("#scB .gpq", "阿肯自創卡牌"); pg.wait_for_timeout(200)
    pg.click("#scB [data-gpc]"); pg.wait_for_timeout(100)
    ck("阿肯自創卡牌" in pg.inner_text("#scB .gpk"), "可以自己新增遊戲名稱")
    pg.click("#scSave"); pg.wait_for_timeout(600)
    ck(pg.evaluate("document.getElementById('ed').open") and pg.input_value("#f-zh") == "阿肯自創卡牌", "自己新增的遊戲打開新增畫面")
    pg.click("#edF button[type=submit]"); pg.wait_for_timeout(600)
    ck(pg.evaluate("localStorage.getItem('scoreNow')") is None, "自己新增的遊戲存好後計分完成")

    # 排名圖：照評分排、點封面選等級、按住拖曳（CDP 模擬手指）、短滑是捲動、拖回還沒排、存檔、存成圖片
    pg.evaluate("location.hash='tools'"); pg.wait_for_timeout(300)
    pg.click(".tsw a[href='#tier']"); pg.wait_for_timeout(400)
    ck(pg.locator("#tb .tr").count() == 5 and pg.inner_text("#tb .tl >> nth=0") == "S", "排名圖預設 S～D 五級")
    ck(pg.locator("#tabs a[aria-current]").inner_text() == "幫手", "排名圖在幫手分類下")
    pg.click("#tAuto"); pg.wait_for_timeout(200)
    row = lambda i: pg.eval_on_selector_all(f".tc[data-r='{i}'] .tt", "e => e.map(x => x.dataset.tid)")
    ck(row(0)[:1] == ["barrage"] and "terraforming-mars" in row(0) and row(1) == ["codenames"], "照評分排：熱愛區在 S、喜歡區在 A", [row(0), row(1)])
    pg.set_viewport_size({"width": 390, "height": 1300}); pg.wait_for_timeout(200)
    pg.click("[data-tk=src] [data-tv=all]"); pg.wait_for_timeout(100)
    pg.click("#tpool .tt >> nth=0"); pg.wait_for_timeout(200)
    first = pg.inner_text("#tdB .tdg b")
    pg.click("#tierD [data-tto='3']"); pg.wait_for_timeout(200)
    ck(pg.evaluate("document.getElementById('tierD').open") and pg.inner_text("#tdB .tdg b") != first, "點封面選等級，選完換下一款", first)
    pg.click("#tierD [data-close]"); pg.wait_for_timeout(100)
    gid = pg.get_attribute("#tpool .tt >> nth=0", "data-tid")
    cdp = pg.context.new_cdp_session(pg)
    touch1 = lambda t, xy: cdp.send("Input.dispatchTouchEvent", {"type": t, "touchPoints": [{"x": xy[0], "y": xy[1], "id": 0}] if xy else []})
    mid = lambda sel: (lambda b: (b["x"] + b["width"] / 2, b["y"] + b["height"] / 2))(pg.locator(sel).bounding_box())
    (x, y), (tx, ty) = mid("#tpool .tt >> nth=0"), mid("#tb .tr >> nth=2")
    touch1("touchStart", (x, y)); pg.wait_for_timeout(400)
    for i in range(1, 16): touch1("touchMove", (x + (tx + 40 - x) * i / 15, y + (ty - y) * i / 15)); pg.wait_for_timeout(16)
    touch1("touchEnd", None); pg.wait_for_timeout(300)
    ck(gid in row(2) and not pg.evaluate("document.getElementById('tierD').open"), "按住封面拖到 B 級", row(2))
    pg.set_viewport_size({"width": 390, "height": 600}); pg.wait_for_timeout(200)
    pg.evaluate("document.getElementById('tb').scrollIntoView()"); y0 = pg.evaluate("scrollY"); (x, y) = mid("#tb .tt >> nth=0")
    touch1("touchStart", (x, y))
    for i in range(1, 8): touch1("touchMove", (x, y - i * 20)); pg.wait_for_timeout(16)
    touch1("touchEnd", None); pg.wait_for_timeout(300)
    ck(pg.evaluate("scrollY") != y0 and not pg.locator(".tghost").count(), "手指直接滑動是捲畫面，不會拖", pg.evaluate("scrollY") - y0)
    pg.set_viewport_size({"width": 390, "height": 1300}); pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(200)
    (x, y), (tx, ty) = mid(".tc[data-r='2'] .tt >> nth=0"), mid("#tpool")
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(tx, ty, steps=8); pg.mouse.up(); pg.wait_for_timeout(300)
    ck(gid not in row(2) and pg.locator(f"#tpool [data-tid='{gid}']").count() == 1, "用滑鼠拖回還沒排")
    pg.click("#tb .tl >> nth=0"); pg.wait_for_timeout(200)
    pg.fill("#tlN", "神作"); pg.click("#tierL [data-close]"); pg.wait_for_timeout(1500)
    t = pg.evaluate("window.BGB_MOCK.get('users','u-me','games','__tier')") or {}
    ck(t.get("rows", [{}])[0].get("l") == "神作" and "barrage" in t["rows"][0]["ids"], "排名圖存進自己的記錄（__tier）", t.get("rows", [{}])[0])
    ck(pg.locator("#grid").count() == 0 and "__tier" not in pg.evaluate("Object.keys(window.BGB_MOCK)"), "排名圖不會被當成一款遊戲")
    pg.fill("#tTitle", "年度桌遊排名"); pg.wait_for_timeout(100)
    ck(pg.inner_text("#tb .tbt") == "年度桌遊排名", "標題出現在排名圖上")
    # 拉「封面大小」滑桿：排名圖變大，滑桿要留在手指下面（不然會一直跳）
    pg.set_viewport_size({"width": 390, "height": 700}); pg.wait_for_timeout(200)
    sl = pg.locator("[data-tr=sz]"); sl.scroll_into_view_if_needed(); pg.wait_for_timeout(100)
    b = sl.bounding_box(); y0 = b["y"]
    pg.mouse.move(b["x"] + 4, y0 + b["height"] / 2); pg.mouse.down()
    for i in range(1, 21): pg.mouse.move(b["x"] + 4 + (b["width"] - 8) * i / 20, y0 + b["height"] / 2); pg.wait_for_timeout(16)
    pg.mouse.up(); pg.wait_for_timeout(100)
    ck(abs(sl.bounding_box()["y"] - y0) < 2 and sl.input_value() == "100", "拉封面大小時滑桿不會跟著跑", [y0, sl.bounding_box()["y"], sl.input_value()])
    pg.evaluate("(() => { const r = document.querySelector('[data-tr=sz]'); r.value = 60; r.dispatchEvent(new Event('input', {bubbles:true})); })()")
    pg.set_viewport_size({"width": 390, "height": 1300}); pg.evaluate("window.scrollTo(0, 0)"); pg.wait_for_timeout(200)
    pg.click("[data-tk=src] [data-tv=played]"); pg.fill("#tQ", "璀璨"); pg.wait_for_timeout(100)
    own = pg.evaluate("(() => { const h = document.querySelector('#tpool .tlibh'); return [...document.querySelectorAll('#tpool > .tt')].filter(x => !h || x.compareDocumentPosition(h) & 4).map(x => x.dataset.tid); })()")
    ck(own == ["splendor"], "沒評分、沒玩過的遊戲也搜尋得到（記錄排在遊戲庫前面）", own)
    pg.fill("#tQ", "強國"); pg.wait_for_timeout(100)
    ck("已經排在排名圖上：強國爭壩" in pg.inner_text("#tpool"), "搜尋已經排好的遊戲，寫出排在哪一級", pg.inner_text("#tpool"))
    pg.fill("#tQ", "不存在的遊戲"); pg.wait_for_timeout(1500)
    ck(pg.locator("#tpool [data-add]").count() == 1, "記錄和遊戲庫都沒有的，可以自己新增", pg.inner_text("#tpool"))
    # 還沒記錄過的遊戲：搜尋列出遊戲庫，點了直接排上去，不會加進記錄
    pg.fill("#tQ", "展翅"); pg.wait_for_timeout(1500)
    lib = pg.eval_on_selector_all("#tpool .tt", "e => e.map(x => x.dataset.tid)")
    ck("wingspan" in lib and "遊戲庫" in pg.inner_text("#tpool .tlibh"), "搜尋列出遊戲庫裡還沒記錄過的遊戲", lib)
    pg.click("#tpool [data-tid='wingspan']"); pg.wait_for_timeout(200)
    ck("遊戲庫" in pg.inner_text("#tdB .tdg small") and pg.locator("#tierD [data-tq=skip]").count() == 0, "遊戲庫的遊戲點了可以選等級", pg.inner_text("#tdB .tdg"))
    pg.click("#tierD [data-tto='1']"); pg.wait_for_timeout(200)
    ck("wingspan" in row(1) and not pg.evaluate("document.getElementById('tierD').open") and "已經排在排名圖上：展翅翱翔" in pg.inner_text("#tpool"), "遊戲庫的遊戲排上去了", [row(1), pg.inner_text("#tpool")])
    pg.wait_for_timeout(1500)
    t = pg.evaluate("window.BGB_MOCK.get('users','u-me','games','__tier')") or {}
    ck("wingspan" in t["rows"][1]["ids"] and t.get("x", {}).get("wingspan", {}).get("z") == "展翅翱翔" and t["x"]["wingspan"].get("v", "").startswith("https://")
       and pg.evaluate("window.BGB_MOCK.get('users','u-me','games','wingspan')") is None, "存了名字和封面，沒有加進記錄", t.get("x"))
    pg.fill("#tQ", ""); pg.evaluate("location.hash='tools'"); pg.wait_for_timeout(300); pg.evaluate("location.hash='tier'"); pg.wait_for_timeout(400)
    ck("wingspan" in row(1) and pg.locator(".tc[data-r='1'] [data-tid='wingspan'] img").count() == 1 and pg.locator("#tpool [data-tid='wingspan']").count() == 0, "重新打開排名圖，遊戲庫的遊戲還在、有封面", row(1))
    pg.click("[data-tpre=bpm]"); pg.wait_for_timeout(100)
    ck(pg.eval_on_selector_all("#tb .tl", "e => e.map(x => x.textContent)") == list("ㄅㄆㄇㄈㄦ") and pg.locator("[data-tpre=bpm][aria-pressed=true]").count() == 1 and "barrage" in row(0), "換成ㄅㄆㄇㄈㄦ，排好的遊戲不動")
    pg.click("[data-timg] >> nth=0"); pg.wait_for_timeout(2500)
    wh = pg.evaluate("[document.getElementById('shPic').naturalWidth, document.getElementById('tb').getBoundingClientRect().width]")
    ck(not pg.locator("#shPic").is_hidden() and abs(wh[0] - wh[1] * 3) <= 2 and pg.inner_text("#imgT") == "排名圖", "存成圖片：寬度是畫面的 3 倍", wh)
    pg.click("#imgD [data-close]")
    pg.evaluate("location.hash='all'"); pg.wait_for_timeout(300)
    ck(pg.locator("#grid [data-open]").count() == 10, "全部分頁是 10 款（原本 8 款＋計分板加的 2 款，排名圖不算一款）")

    # 地點：朋友提到、我沒記錄的 BGG 遊戲，共用資料裡沒存封面（加的時候 BGG 資料還沒補好），也要用 BGG 分片的封面
    pg.evaluate("""async () => { const s = window.BGB_MOCK._store;
      s['reviews/bgg-436205__u-amy'] = {gameId:'bgg-436205', uid:'u-amy', zh:'歸野南美', en:'Rewild: South America', rating:null, note:'', tags:[], played:false, want:false, has:['她的遊戲'], upd:Date.now()};
      s['games/bgg-436205'] = {zh:'歸野南美', en:'Rewild: South America', cover:'', by:'u-amy'};
      await window.BGB_MOCK.commit([]); }""")
    pg.evaluate("location.hash='places'"); pg.wait_for_timeout(1500)
    li = pg.locator(".pc li:has(button[data-game='bgg-436205'])")
    src = li.locator(".cover img").get_attribute("src") if li.locator(".cover img").count() else ""
    ck(li.count() == 1 and "朋友說這裡有" in li.inner_text() and "pic8814760" in (src or "") and li.locator(".cover.pic").count() == 1, "地點頁：朋友提到的遊戲有 BGG 封面", [li.count(), src])
    pg.context.close()

    # 想玩和想再玩分開（v136）：想玩＝還沒玩過、想玩；想再玩＝玩過了、還想再玩。書櫃的想玩只放還沒玩過的；朋友那邊以還沒玩過的想玩為主
    pg = page(br, flags="window.__SEED=1;window.__FSHELF=1", errors=errs)
    sign_in(pg, url, "wantplay"); pg.wait_for_timeout(600)
    pg.evaluate("""async () => { const s = window.BGB_MOCK._store;
      s['users/u-me/games/codenames'].want = true;                    // 我玩過機密代號、還想再玩
      s['reviews/terraforming-mars__u-amy'].want = true;              // 小美玩過殖民火星、還想再玩
      s['reviews/azul__u-ken'] = {gameId:'azul', uid:'u-ken', zh:'花磚物語', en:'Azul', rating:null, note:'', tags:[], played:false, want:true, upd:1};
      s['shelves/u-amy'].want = ['orloj', 'terraforming-mars', 'c-xyz', 'wingspan'];   // 舊版同步的想玩混了玩過的
      await window.BGB_MOCK.commit([]); }""")
    pg.wait_for_timeout(500)
    sub = pg.evaluate("[...document.querySelectorAll('#subt a')].map(a => a.textContent)")
    ck(sub == ["玩過5", "想玩1", "想再玩1"], "遊玩分成玩過、想玩、想再玩三個小分頁", sub)
    ids = lambda: pg.evaluate("[...document.querySelectorAll('#grid .card')].map(c => c.dataset.open)")
    ck(ids() == ["orloj"], "想玩只列還沒玩過的", ids())
    pg.click("#subt a[href='#again']"); pg.wait_for_timeout(300)
    ck(ids() == ["codenames"] and "想再玩" in pg.inner_text("#grid .card") and pg.input_value("#fs") == "rate", "想再玩列玩過、還想再玩的（照評分排）", ids())
    pg.click("#tabs a[href='#home']"); pg.wait_for_timeout(300)
    pg.click("#tabs a[href='#again']"); pg.wait_for_timeout(300)
    ck(pg.evaluate("location.hash") == "#again", "回到遊玩記得上次看的想再玩")
    pg.evaluate("location.hash='home'"); pg.wait_for_timeout(2600)
    ck(pg.evaluate("[...document.querySelectorAll('#shelf .rshelf')[1].children].map(b => b.dataset.open)") == ["orloj"], "書櫃想玩那排只放還沒玩過的（想再玩的在玩過那排）")
    ck(pg.evaluate("window.BGB_MOCK.get('shelves','u-me')").get("want") == ["orloj"], "同步給朋友的想玩也只有還沒玩過的")
    pg.evaluate("location.hash='fs/u-amy'"); pg.wait_for_timeout(500)
    fw = pg.evaluate("[...document.querySelectorAll('.fshv .rshelf')[1].children].map(b => b.dataset.game)")
    ck(fw == ["orloj", "c-xyz", "wingspan"], "朋友的書櫃：想玩拿掉他玩過的（舊版同步的也是）", fw)
    pg.evaluate("location.hash='friends'"); pg.wait_for_timeout(500)
    amy = pg.inner_text(".fsh[href='#fs/u-amy']")
    ck("想玩 3" in amy, "朋友名單的想玩只算還沒玩過的", amy)
    mw = pg.evaluate("[...document.querySelectorAll('.panel')].find(p => p.querySelector('h2').textContent.startsWith('最多人想玩')).innerText")
    ck("殖民火星" not in mw and "花磚物語" in mw and "1 人想玩" in mw, "最多人想玩只算還沒玩過的", mw)
    pg.evaluate("location.hash='all'"); pg.wait_for_timeout(300)
    pg.click("#grid [data-open='terraforming-mars']"); pg.wait_for_timeout(500)
    ck("1 人想再玩" in pg.inner_text("#comm .ch"), "遊戲頁另外寫幾人想再玩", pg.inner_text("#comm .ch"))
    pg.click("#ed .df [data-close]"); pg.wait_for_timeout(300)
    pg.click("#grid [data-open='codenames']"); pg.wait_for_timeout(500)
    ck(pg.is_checked("#f-want") and pg.inner_text("#f-wantL") == "想再玩", "玩過的遊戲勾的是「想再玩」")
    pg.context.close()

    # 還沒用新版打開過網站的朋友（沒有 shelves）：書櫃先照公開記錄排，寫出順序是暫時的
    pg = page(br, flags="window.__SEED=1", errors=errs)
    sign_in(pg, url, "fs/u-amy"); pg.wait_for_timeout(800)
    ck("小美用新版打開網站後" in pg.inner_text(".fshn") and pg.locator(".fshv .bk").count() == 2, "朋友還沒同步：先照公開記錄排，並說明順序是暫時的", pg.locator(".fshv .bk").count())
    pg.context.close()

    # 書櫃開放給朋友看：預設打勾；開放時書櫃順序同步到 shelves/{uid}；朋友分頁列出開放的朋友（阿肯沒開放，不列），點進去看他排好的書櫃
    pg = page(br, flags="window.__SEED=1;window.__FSHELF=1", errors=errs)
    sign_in(pg, url); pg.wait_for_timeout(2600)
    order = lambda: pg.evaluate("[...document.querySelector('#shelf .rshelf').children].map(b => b.dataset.open)")
    shelf = lambda: pg.evaluate("window.BGB_MOCK.get('shelves','u-me')") or {}
    ck(pg.is_checked("#shPub") and "朋友在「朋友」分頁看得到" in pg.inner_text("#shelf .shfoot"), "書櫃的「開放給朋友看」預設打勾")
    ck(shelf().get("open") is True and shelf().get("played") == order() and shelf().get("want") == ["orloj"], "開放時，書櫃上的順序存進 shelves", shelf())
    # 書背的字統一：同一個字級、每本的第一個字都從書背頂端往下同一個位置開始；兩位數以內的數字橫著併成一格；太長的用「…」
    pg.evaluate("""async () => { const s = window.BGB_MOCK._store, now = Date.now();
      const mk = (id, o) => { s['users/u-me/games/' + id] = Object.assign({tags:[], played:true, plays:1, last:'', want:false, rating:null, note:'', own:'', price:null, bought:'', shop:'', budget:null, prio:2, added:now, upd:now, cover:''}, o); };
      mk('c-p12', {zh:'12個人的超級派對大亂鬥', time:15, wt:1, rating:3}); mk('c-en', {zh:'Hues and Cues', time:30, wt:1.2});
      await window.BGB_MOCK.commit([]); }""")
    pg.wait_for_timeout(400)
    sp = pg.evaluate("""[...document.querySelectorAll('#shelf .bk')].map(b => { const t = b.querySelector('.t'), br = b.getBoundingClientRect(), tb = t.getBoundingClientRect();
      return {top: Math.round(tb.top - br.top), gap: Math.round(br.height - tb.height), al: getComputedStyle(t).textAlign, h: Math.round(br.height), tx: t.textContent, fit: t.scrollHeight <= t.clientHeight + 1}; })""")
    fsz = pg.evaluate("[...document.querySelectorAll('#shelf .bk')].map(b => [parseFloat(getComputedStyle(b).getPropertyValue('--w')), parseFloat(getComputedStyle(b.querySelector('.t')).fontSize), b.querySelector('.t').textContent])")
    thick = max(fsz, key=lambda x: x[0]); thin = min(fsz, key=lambda x: x[0])
    ck(all(10 <= x[1] <= 18 for x in fsz) and thick[1] > thin[1], "字的大小照現實：厚的書字比較大（10～18px）", [thin, thick])
    ck(all(x["top"] == 37 and x["gap"] == 69 and x["al"] == "center" for x in sp), "每本書名都在色帶和評分中間置中（沒評分的也留評分的位置）", [(x["top"], x["gap"], x["al"]) for x in sp])
    ck(len({x["h"] for x in sp}) > 1, "書本高度還是照遊戲時間（不是一樣高）", sorted({x["h"] for x in sp}))
    p12 = next(x for x in sp if x["tx"].startswith("12"))
    ck(pg.locator("#shelf .bk[data-open='c-p12'] .tcy").inner_text() == "12" and p12["tx"].endswith("…") and all(x["fit"] for x in sp), "兩位數橫著併成一格，太長的用「…」而且都放得下", p12["tx"])
    pg.click("#shImg"); pg.wait_for_timeout(2500)
    ck(pg.evaluate("document.getElementById('shPic').naturalWidth") == 1080, "書櫃存成圖片還是正常")
    pg.click("#imgD [data-close]"); pg.wait_for_timeout(200)
    # 書背字體可以切換（四種，跟著帳號存在 shelves 的 font）
    ck(pg.locator("#shelf .spfs [data-spf]").count() == 4 and pg.get_attribute("[data-spf=gold]", "aria-checked") == "true", "書背字體有四種可以選，預設是金字")
    pg.click("[data-spf=book]"); pg.wait_for_timeout(300)
    ff = pg.evaluate("getComputedStyle(document.querySelector('#shelf .bk .t')).fontFamily")
    ck(pg.get_attribute("[data-spf=book]", "aria-checked") == "true" and "Almendra" in ff and shelf().get("font") == "book" and shelf().get("played") == order(), "換成魔法書：書背改用那個字體，存到帳號（書和順序照樣在）", [ff, shelf().get("font")])
    pg.evaluate("async () => { const s = window.BGB_MOCK._store; s['shelves/u-me'] = Object.assign({}, s['shelves/u-me'], {font:'song'}); await window.BGB_MOCK.commit([]); }"); pg.wait_for_timeout(300)
    ck(pg.get_attribute("[data-spf=song]", "aria-checked") == "true" and "Almendra" not in pg.evaluate("getComputedStyle(document.querySelector('#shelf .bk .t')).fontFamily"), "別的裝置換了字體，這台也跟著換")
    pg.click("[data-spf=gold]"); pg.wait_for_timeout(300)
    ck(shelf().get("font") == "gold", "換回金字也存到帳號", shelf().get("font"))
    pg.click("[data-arr=played]"); pg.click("[data-sort=name]"); pg.click("[data-arrok]"); pg.wait_for_timeout(300)
    ck(shelf().get("played") == order() and order()[0] != "terraforming-mars", "整理完成馬上同步，朋友看到的順序跟著改", [order(), shelf().get("played")])
    pg.evaluate("location.hash='friends'"); pg.wait_for_timeout(400)
    ppl = pg.eval_on_selector_all(".fsh b", "e => e.map(x => x.textContent)")
    ck(ppl == ["小美"] and pg.inner_text(".fsh small >> nth=0") == "玩過 4" and pg.inner_text(".fsh small >> nth=1") == "想玩 3" and "開放中" in pg.inner_text(".fshme"), "朋友分頁列出開放書櫃的朋友（阿肯沒開放）", ppl)
    pg.click(".fsh"); pg.wait_for_timeout(600)
    rows = pg.evaluate("[...document.querySelectorAll('.fshv .rshelf')].map(r => [...r.children].map(b => b.dataset.game))")
    ck(pg.evaluate("location.hash") == "#fs/u-amy" and "小美的書櫃" in pg.inner_text(".fshh") and pg.locator("#tabs a[aria-current]").inner_text().startswith("朋友"), "點朋友打開他的書櫃，上面「朋友」亮著")
    ck(rows == [["codenames", "barrage", "terraforming-mars", "azul"], ["orloj", "c-xyz", "wingspan"]] and pg.locator(".fshn").count() == 0, "朋友的書櫃完全照他書櫃上的書和順序（沒有評分資料的也在）", rows)
    ck(pg.inner_text(".fshv .bk[data-game=codenames] .r") == "3.5" and "總共玩過 4 款" in pg.inner_text(".fshv"), "書背上是朋友給的評分")
    fff = pg.evaluate("getComputedStyle(document.querySelector('.fshv .bk .t')).fontFamily")
    ck("Uncial" in fff and "Cinzel" not in fff, "朋友的書櫃用朋友自己選的字體（小美選古抄本，我是金字）", fff)
    pg.click(".fshv .bk[data-game=azul]"); pg.wait_for_timeout(500)
    ck(pg.evaluate("document.getElementById('ed').open") and "Azul" in pg.inner_text("#ed"), "點朋友書櫃上的書打開遊戲頁")
    pg.click("#ed [data-close] >> nth=0"); pg.wait_for_timeout(200)
    pg.evaluate("location.hash='fs/u-ken'"); pg.wait_for_timeout(400)
    ck("阿肯沒有開放書櫃" in pg.inner_text(".fshv") and pg.locator(".fshv .bk").count() == 0, "沒開放的朋友看不到書櫃")
    pg.evaluate("location.hash='home'"); pg.wait_for_timeout(400)
    pg.click("#shPub"); pg.wait_for_timeout(400)
    ck(shelf() .get("open") is False and "played" not in shelf() and not pg.is_checked("#shPub") and "只有你看得到" in pg.inner_text("#shelf .shfoot"), "取消打勾：書櫃不開放，順序也不留在公開資料", shelf())
    pg.wait_for_timeout(2500)
    ck(shelf().get("open") is False, "取消打勾後不會被自動改回開放")
    pg.evaluate("location.hash='friends'"); pg.wait_for_timeout(300)
    ck("沒有開放" in pg.inner_text(".fshme"), "朋友分頁寫出我的書櫃沒有開放")
    pg.evaluate("location.hash='home'"); pg.wait_for_timeout(300); pg.click("#shPub"); pg.wait_for_timeout(400)
    ck(shelf().get("open") is True and shelf().get("played") == order(), "再打勾就重新開放")
    pg.context.close()

    # BGG 補資料排隊中：寫實際的 1–2 小時（GitHub 排程常延後）；管理者多一個「到 GitHub 立刻補」，一般人沒有；四種手機寬都不超出
    for w in (375, 390, 402, 430):
        for adm in (True, False):
            pg = page(br, width=w, flags="window.__SEED=1", errors=errs)
            if adm:
                pg.context.add_init_script("window.BGB_MOCK.admins = ['u-me']")
            sign_in(pg, url)
            pg.evaluate("""async () => { const s = window.BGB_MOCK._store;
              s['reviews/bgg-999999937__u-amy'] = {gameId:'bgg-999999937', uid:'u-amy', zh:'排隊中的新遊戲', en:'Queued Game', rating:3, note:'', tags:[], played:true, want:false, has:['她的遊戲'], upd:Date.now()};
              s['games/bgg-999999937'] = {zh:'排隊中的新遊戲', en:'Queued Game', cover:'', by:'u-amy'};
              s['bggq/999999937'] = {at: Date.now() - 1800000};
              await window.BGB_MOCK.commit([]); }""")
            pg.evaluate("location.hash='places'"); pg.wait_for_timeout(1200)
            pg.click(".pc li button[data-game='bgg-999999937']"); pg.wait_for_timeout(1500)
            box = pg.locator("#intro .askd")
            txt = box.inner_text() if box.count() else ""
            link = pg.locator("#intro .askd a.ghq")
            fits = pg.evaluate("""() => { const a = document.querySelector('#intro .askd'), d = document.getElementById('ed');
              if (!a) return false; const r = a.getBoundingClientRect(), l = a.querySelector('a');
              return r.right <= innerWidth && (!l || l.getBoundingClientRect().right <= r.right + 1) && d.scrollWidth <= d.clientWidth + 1; }""")
            ok = "還在排隊" in txt and "1–2 小時" in txt and "10–20" not in txt and fits
            if adm:
                ok = ok and link.count() == 1 and link.get_attribute("href").endswith("/actions/workflows/bgg-queue.yml") and link.get_attribute("target") == "_blank"
            else:
                ok = ok and link.count() == 0
            ck(ok, f"{w} 寬{'管理者' if adm else '一般人'}：排隊說明寫 1–2 小時{'、有到 GitHub 立刻補' if adm else '、沒有 GitHub 連結'}、沒超出畫面", txt)
            if adm and w == 390:
                pg.locator("#intro").screenshot(path="/tmp/v124-queue.png")
            pg.context.close()

    # 管理者整理朋友手動新增的遊戲：小美手動新增的「Got Five」BGG 上有（五猜繽紛 453526）→ 連到 BGG，評分和記錄不動
    pg = page(br, flags="window.__SEED=1;window.__CUSTOM=1", errors=errs)
    pg.context.add_init_script("window.BGB_MOCK.admins = ['u-me']")
    sign_in(pg, url)
    g = lambda: pg.evaluate("window.BGB_MOCK.get('games','c-mgotfive')")
    before = [pg.evaluate("window.BGB_MOCK.get('users','u-me','games','c-mgotfive')"), pg.evaluate("window.BGB_MOCK.get('reviews','c-mgotfive__u-amy')"), pg.evaluate("window.BGB_MOCK.get('reviews','c-mgotfive__u-me')")]
    pg.click("#addBtn"); pg.fill("#a-q", "got five"); pg.wait_for_timeout(1500)
    ck(pg.locator("#a-res [data-pick='bgg-453526']").count() == 1, "連結前：搜尋 got five 會多一款 BGG 的五猜繽紛")
    pg.click("#add [data-close]"); pg.wait_for_timeout(200)
    pg.click("#meBtn"); pg.wait_for_timeout(800)
    ck(pg.locator("#ac-cg").is_visible() and "1 款在 BGG 上有同名" in pg.inner_text("#cg-st"), "我的帳號：管理者看得到手動新增的遊戲", pg.inner_text("#cg-st"))
    pg.click("#cg-open"); pg.wait_for_timeout(800)
    first = pg.locator("#cgL > li").first
    ck("Got Five" in first.inner_text() and "五猜繽紛" in first.inner_text() and "小美 新增" in first.inner_text(), "清單：同名的排最前面，建議 BGG 的五猜繽紛", first.inner_text())
    pg.click("[data-cgpick='c-mgotfive']"); pg.wait_for_timeout(700)
    t = pg.inner_text("#lkB")
    ck("3–6 人" in t and "2–4 人" in t and "15 分鐘" in t and pg.input_value("#lk-zh") == "Got Five", "確認畫面：朋友填的和 BGG 的資料並排，中文名先留原本的", t)
    pg.click("[data-lkzh]"); pg.click("#lk-ok"); pg.wait_for_timeout(700)
    d = g()
    ck(d.get("bggId") == 453526 and d.get("fix") == ["bggId"] and d.get("by") == "u-amy" and d.get("zh") == "五猜繽紛" and d.get("pmin") == 3, "連過去：共用資料寫上 BGG 編號並鎖住，新增者不變，朋友填的留著", d)
    after = [pg.evaluate("window.BGB_MOCK.get('users','u-me','games','c-mgotfive')"), pg.evaluate("window.BGB_MOCK.get('reviews','c-mgotfive__u-amy')"), pg.evaluate("window.BGB_MOCK.get('reviews','c-mgotfive__u-me')")]
    ck(after == before, "評分、心得、遊玩記錄一筆都沒動")
    ck("已連 BGG 1" in pg.inner_text("#cgTabs") and pg.locator("[data-cgpick]").count() == 0, "清單：移到已連到 BGG")
    # BGG 上真的找不到：按了移到「找不到」，其他管理者也看得到；可以移回待整理
    pg.click("[data-cgno='c-nfamily']"); pg.wait_for_timeout(500)
    d = pg.evaluate("window.BGB_MOCK.get('games','c-nfamily')")
    ck(d.get("fix") == ["nobgg"] and d.get("by") == "u-ken" and "找不到 1" in pg.inner_text("#cgTabs") and pg.locator("[data-cgno='c-nfamily']").count() == 0, "BGG 上找不到：記在共用資料，移到找不到那欄", d)
    pg.click("[data-cgtab='none']"); pg.wait_for_timeout(200)
    ck("找過了，BGG 上沒有" in pg.inner_text("#cgL") and pg.locator("[data-cgre='c-nfamily']").count() == 1, "找不到那欄列出來，可以移回")
    pg.click("[data-cgre='c-nfamily']"); pg.wait_for_timeout(500)
    ck("fix" not in pg.evaluate("window.BGB_MOCK.get('games','c-nfamily')") and "找不到 0" in pg.inner_text("#cgTabs"), "移回待整理")
    pg.click("[data-cgtab='todo']"); pg.wait_for_timeout(200)
    pg.click("[data-cglk='c-xyz']"); pg.wait_for_timeout(700)
    ck(pg.locator("#lk-res .gq a[href*='google.com/search']").count() == 1 and pg.locator("#lk-res [data-lkno]").count() == 1, "連到 BGG 的搜尋：有用 Google 找和「真的找不到」")
    pg.click("#lk-res [data-lkno]"); pg.wait_for_timeout(500)
    ck(pg.evaluate("window.BGB_MOCK.get('games','c-xyz')").get("fix") == ["nobgg"] and not pg.evaluate("document.getElementById('lkD').open"), "搜尋畫面按真的找不到：標好、關掉")
    pg.click("[data-cgtab='none']"); pg.wait_for_timeout(200); pg.click("[data-cglk='c-xyz']"); pg.wait_for_timeout(500)
    pg.fill("#lk-q", "coup"); pg.wait_for_timeout(500); pg.click("#lk-res [data-lkb='131357']"); pg.wait_for_timeout(600); pg.click("#lk-ok"); pg.wait_for_timeout(600)
    d = pg.evaluate("window.BGB_MOCK.get('games','c-xyz')")
    ck(d.get("fix") == ["bggId"] and d.get("bggId") == 131357, "找不到的後來找到了：連過去就拿掉找不到的標記", d)
    pg.click("[data-cgtab='done']"); pg.wait_for_timeout(200); pg.click("[data-cgun='c-xyz']"); pg.click("[data-cgun='c-xyz']"); pg.wait_for_timeout(500)
    pg.click("#cgD [data-close]"); pg.click("#acct [data-close]"); pg.wait_for_timeout(200)
    pg.click("#addBtn"); pg.fill("#a-q", "got five"); pg.wait_for_timeout(800)
    ck(pg.locator("#a-res li:not(.gq)").count() == 1 and pg.locator("#a-res [data-pick='bgg-453526']").count() == 0, "連結後：搜尋只剩一款（最後是 Google 那格）", pg.inner_text("#a-res"))
    pg.click("#add [data-close]"); pg.wait_for_timeout(200)
    pg.evaluate("location.hash='all'"); pg.wait_for_timeout(500)
    card_t = pg.inner_text("#grid [data-open='c-mgotfive']")
    ck("2–4 人 · 15 分鐘" in card_t and "3.5" in card_t and pg.locator("#grid [data-open='c-mgotfive'] img").count() == 1, "我的記錄：資料和封面換成 BGG 的，我的評分還在", card_t)
    pg.click("#grid [data-open='c-mgotfive']"); pg.wait_for_timeout(600)
    ck("BGG 7.5 分" in pg.inner_text("#intro") and pg.locator("#introUnlinkBtn").count() == 1, "遊戲頁：BGG 評分和取消連結")
    pg.click("#introUnlinkBtn"); pg.click("#introUnlinkBtn"); pg.wait_for_timeout(700)
    d = g()
    ck("bggId" not in d and "fix" not in d and "3–6 人" in pg.inner_text("#intro") and pg.locator("#introLinkBtn").count() == 1, "取消連結：改回朋友填的資料", d)
    pg.context.close()

    # 一般朋友：看到 BGG 的資料、可以改中文名，但看不到整理的入口、也改不了連結
    pg = page(br, flags="window.__CUSTOM=1;window.__UID='u-amy'", errors=errs)
    pg.context.add_init_script("""(() => { const s = window.BGB_MOCK._store; Object.assign(s['games/c-mgotfive'], {bggId: 453526, fix: ['bggId']});
      s['users/u-amy/games/c-mgotfive'] = {zh: 'Got Five', en: '', tags: [], played: true, plays: 1, want: false, rating: 4, note: '五個人玩最熱鬧', prio: 2, added: 1, upd: 1, cover: ''}; })()""")
    sign_in(pg, url, "all")
    ck("2–4 人" in pg.inner_text("#grid [data-open='c-mgotfive']"), "朋友那邊也換成 BGG 的資料")
    pg.click("#grid [data-open='c-mgotfive']"); pg.wait_for_timeout(600)
    ck(pg.locator("#introLinkBtn, #introUnlinkBtn").count() == 0, "一般人沒有連到 BGG 的按鈕")
    pg.click("#introEditBtn"); pg.fill("#f-zh", "五猜繽紛"); pg.click("#edF button[type=submit]"); pg.wait_for_timeout(700)
    d = g()
    ck(d.get("zh") == "五猜繽紛" and d.get("bggId") == 453526, "一般人改中文名存得進去，連結不變", d)
    r = pg.evaluate("""async () => { const d = await window.BGB_MOCK.get('games','c-mgotfive'); d.bggId = 1; d.eby = 'u-amy';
      try { await window.BGB_MOCK.commit([{t:'set', p:['games','c-mgotfive'], data:d}]); return 'ok'; } catch (e) { return e.code; } }""")
    ck(r == "permission-denied", "一般人改不了連結（規則擋）", r)
    pg.click("#meBtn"); pg.wait_for_timeout(300)
    ck(pg.locator("#ac-cg").is_hidden(), "一般人的我的帳號沒有手動新增的遊戲這區")
    pg.context.close()

    # 標成 BGG 上找不到的手動新增遊戲：新增的朋友照樣能改資料，標記留著
    pg = page(br, flags="window.__CUSTOM=1;window.__UID='u-ken'", errors=errs)
    pg.context.add_init_script("""(() => { const s = window.BGB_MOCK._store; s['games/c-nfamily'].fix = ['nobgg'];
      s['users/u-ken/games/c-nfamily'] = {zh: '家庭自創卡牌', en: '', tags: [], played: true, plays: 1, want: false, rating: 3, note: '', prio: 2, added: 1, upd: 1, cover: ''}; })()""")
    sign_in(pg, url, "all")
    pg.click("#grid [data-open='c-nfamily']"); pg.wait_for_timeout(500)
    ck("BGG 上沒有" not in pg.inner_text("#intro"), "一般人看不到管理者的找不到標記")
    pg.click("#introEditBtn"); pg.fill("#f-time", "25"); pg.click("#edF button[type=submit]"); pg.wait_for_timeout(700)
    d = pg.evaluate("window.BGB_MOCK.get('games','c-nfamily')")
    ck(d.get("time") == 25 and d.get("fix") == ["nobgg"], "朋友改手動新增遊戲的資料存得進去，找不到的標記留著", d)
    pg.context.close()

    # 搜尋找不到（喵喵咪呀：BGG 262447，排名 10000 名以後）→ 用 Google 找 → 貼上連結 → 中文名先填剛剛搜的 → 朋友搜得到；四種手機寬都不超出
    GQ = """() => { const c = document.querySelector('#a-res .gq'), d = document.getElementById('add'); if (!c) return false;
      const r = c.getBoundingClientRect(); return [...c.querySelectorAll('a,button')].every(x => x.getBoundingClientRect().right <= r.right + 1) && r.right <= innerWidth && d.scrollWidth <= d.clientWidth + 1; }"""
    for w in (375, 390, 402, 430):
        pg = page(br, width=w, flags="window.__SEED=1", errors=errs)
        sign_in(pg, url)
        pg.click("#addBtn"); pg.fill("#a-q", "喵喵咪呀"); pg.wait_for_timeout(1500)
        a = pg.locator("#a-res .gq a[data-gq]")
        href = a.get_attribute("href") if a.count() else ""
        ok = a.count() == 1 and href.startswith("https://www.google.com/search?q=") and href.endswith("%20bgg") and "site%3A" not in href and a.get_attribute("target") == "_blank"
        ck(ok and pg.locator("#addCustom").is_hidden() and pg.locator("#a-res [data-custom]").count() == 1 and pg.evaluate(GQ),
           f"{w} 寬：搜不到時有「用 Google 找」，自己新增移到下面，沒超出畫面", href)
        if w == 390:
            pg.locator("#add").screenshot(path="/tmp/v128-google.png")
        if w == 375:
            pg.fill("#a-q", "a very long game name that nobody has ever heard of in the world"); pg.wait_for_timeout(300)
            ck(pg.evaluate(GQ), "375 寬：很長的關鍵字也不超出")
            pg.fill("#a-q", "terraforming"); pg.wait_for_timeout(300)
            ck(pg.locator("#a-res .gq").count() == 1 and "沒有你要的那款" in pg.inner_text("#a-res .gq") and pg.locator("#addCustom").is_visible() and pg.locator("#a-res [data-custom]").count() == 0,
               "有結果時：Google 那格在最後面，自己新增照舊在上面")
        pg.evaluate("document.querySelector('#a-res a[data-gq]').addEventListener('click', e => e.preventDefault())")
        pg.click("#a-res a[data-gq]"); pg.wait_for_timeout(700)
        ck(pg.locator("#a-res .gqw").count() == 1 and pg.evaluate(GQ.replace(".gq'", ".gqw'")), f"{w} 寬：等貼網址的畫面沒超出")
        pg.fill("#a-q", "https://boardgamegeek.com/boardgameversion/412048/chinese-edition"); pg.wait_for_timeout(300)
        ck(pg.locator("#a-res .bgo").count() == 1 and pg.evaluate(GQ.replace(".gq'", ".bgo'")), f"{w} 寬：貼到版本頁的提醒沒超出")
        pg.context.close()

    pg = page(br, flags="window.__SEED=1", errors=errs)
    sign_in(pg, url)
    pg.click("#addBtn"); pg.fill("#a-q", "喵喵咪呀"); pg.wait_for_timeout(1500)
    pg.evaluate("document.querySelector('#a-res a[data-gq]').addEventListener('click', e => e.preventDefault())")
    pg.click("#a-res a[data-gq]"); pg.wait_for_timeout(700)
    ck(json.loads(pg.evaluate("localStorage.getItem('addMiss')") or "{}").get("q") == "喵喵咪呀", "按「用 Google 找」記下剛剛搜的中文名")
    ck(pg.input_value("#a-q") == "" and pg.get_attribute("#a-q", "placeholder") == "在這裡貼上 BGG 網址" and pg.locator("#a-res .gqw").count() == 1
       and "長按上面的搜尋框" in pg.inner_text("#a-res .gqw") and pg.locator("[data-paste]").count() == 0 and pg.evaluate(GQ.replace(".gq'", ".gqw'")),
       "按了 Google：搜尋框清空、提示「在這裡貼上 BGG 網址」，沒有要多按一次貼上的按鈕", pg.inner_text("#a-res"))
    pg.locator("#add").screenshot(path="/tmp/v129-wait.png")
    pg.click("[data-gqback]"); pg.wait_for_timeout(300)
    ck(pg.input_value("#a-q") == "喵喵咪呀" and pg.locator("#a-res a[data-gq]").count() == 1 and pg.get_attribute("#a-q", "placeholder") != "在這裡貼上 BGG 網址", "回到「喵喵咪呀」的搜尋")
    pg.evaluate("document.querySelector('#a-res a[data-gq]').addEventListener('click', e => e.preventDefault())")
    pg.click("#a-res a[data-gq]"); pg.wait_for_timeout(700)
    pg.click("#add [data-close]"); pg.wait_for_timeout(200); pg.click("#addBtn"); pg.wait_for_timeout(500)
    ck(pg.locator("#a-res .gqw").count() == 1, "關掉再打開新增遊戲（像 iPhone 切回來重新載入）還是等貼網址的畫面")
    pg.fill("#a-q", "https://www.google.com/goto?url=CAESbwHEIkXX"); pg.wait_for_timeout(300)
    ck("不是 BGG 遊戲網頁的網址" in pg.inner_text("#a-res") and pg.locator("#a-res .gqw").count() == 1, "貼錯網址：畫面上直接說不是 BGG 的網址")
    VMAP = {}
    pg.route("**/data/bgg-versions.json", lambda r: r.fulfill(body=json.dumps(VMAP), content_type="application/json"))
    pg.fill("#a-q", "https://boardgamegeek.com/boardgameversion/412048/chinese-edition"); pg.wait_for_timeout(600)
    vt, va = pg.inner_text("#a-res"), pg.locator("#a-res .bgo a")
    ck("版本頁" in vt and "已經請 BGG 查" in vt and "點最上面的遊戲名稱" in vt and va.count() == 1 and va.get_attribute("href") == "https://boardgamegeek.com/boardgameversion/412048/chinese-edition"
       and va.get_attribute("target") == "_blank" and pg.locator("#a-res [data-pick]").count() == 0 and pg.locator("#a-res .gqw").count() == 1 and pg.evaluate(GQ.replace(".gq'", ".bgo'")),
       "貼到還沒查過的 BGG 版本頁：說已經請 BGG 查、急的話點進遊戲頁，附打開那頁的按鈕，不會當成遊戲編號", vt)
    ck(pg.evaluate("window.BGB_MOCK.get('bggv','412048')") is not None and "412048" in json.loads(pg.evaluate("localStorage.getItem('verPend')") or "{}"), "版本頁登記到 bggv 排隊，手機記著要提醒")
    pg.locator("#add").screenshot(path="/tmp/v136-version.png")
    VMAP["412048"] = [262447, "MeowMeow Mia", 1]
    pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(600)
    ck("版本頁查好了" in pg.inner_text("#toast") and "MeowMeow Mia" in pg.inner_text("#toast"), "查好後切回網站：提醒版本頁查好了", pg.inner_text("#toast"))
    pg.click("#tact"); pg.wait_for_timeout(500)
    ck(pg.locator("#a-res [data-pick='bgg-262447']").count() == 1 and pg.evaluate("localStorage.getItem('verPend')") is None, "按「加入」打開新增遊戲、列出那款遊戲")
    pg.fill("#a-q", ""); pg.fill("#a-q", "https://boardgamegeek.com/boardgameversion/412048/chinese-edition"); pg.wait_for_timeout(400)
    ck(pg.locator("#a-res [data-pick='bgg-262447']").count() == 1 and "已經換成它的遊戲" in pg.inner_text("#a-res"), "查過的版本頁：貼上直接換成那款遊戲", pg.inner_text("#a-res"))
    # 過了一分鐘：讀過的對照表舊了，貼新的版本頁會先重讀一次（剛查好的就不用再排隊）
    VMAP["5"] = [0, "", 1]; pg.evaluate("(() => { const n = Date.now; Date.now = () => n() + 61000; })()")
    pg.fill("#a-q", "https://boardgamegeek.com/boardgameversion/5/x"); pg.wait_for_timeout(600)
    ck("BGG 查不到這個版本" in pg.inner_text("#a-res"), "BGG 查不到的版本頁：說查不到、請點進遊戲頁")
    pg.fill("#a-q", "https://boardgamegeek.com/image/4344570/meowmeow-mia"); pg.wait_for_timeout(300)
    ck("圖片頁" in pg.inner_text("#a-res") and pg.locator("#a-res [data-pick]").count() == 0, "貼到圖片頁：說不是遊戲頁")
    pg.fill("#a-q", "https://www.google.com/url?q=https%3A%2F%2Fboardgamegeek.com%2Fboardgame%2F262447%2Fmeowmeow-mia&sa=U"); pg.wait_for_timeout(500)
    ck(pg.locator("#a-res [data-pick='bgg-262447']").count() == 1 and "喵喵咪呀" in pg.inner_text("#a-res .zhm"),
       "貼上 BGG 網址（Google 轉址的也可以）：直接列出那一款，說中文名會先填喵喵咪呀")
    pg.locator("#add").screenshot(path="/tmp/v129-paste.png")
    pg.click("#a-res [data-pick='bgg-262447']"); pg.wait_for_timeout(900)
    ck(pg.input_value("#f-zh") == "喵喵咪呀" and (pg.evaluate("window.BGB_MOCK.get('bggq','262447')") is not None or "262447" in json.load(open(ROOT / "data/bgg-d/47.json"))["games"]) and pg.evaluate("localStorage.getItem('addGQ')") is None, "加入：中文名先填喵喵咪呀（BGG 上沒有中文名），還沒資料的同時排隊補，等貼網址的畫面結束", pg.input_value("#f-zh"))
    pg.click("label.tog:has(input[name=pl][value=no]) span"); pg.click("#edF button[type=submit]"); pg.wait_for_timeout(700)
    d = pg.evaluate("window.BGB_MOCK.get('games','bgg-262447')") or {}
    ck(d.get("zh") == "喵喵咪呀" and pg.evaluate("localStorage.getItem('addMiss')") is None, "存檔：共用資料的中文名是喵喵咪呀，記下的名字用完就清掉", d)
    pg.click("#addBtn"); pg.fill("#a-q", "262447"); pg.wait_for_timeout(1200)
    ck("BGG 編號 262447" in pg.inner_text("#a-res") and pg.locator("#a-res [data-open='bgg-262447']").count() >= 1, "打 BGG 編號也列出那一款（已在記錄裡）", pg.inner_text("#a-res"))
    pg.fill("#a-q", "999999"); pg.wait_for_timeout(300)
    ck(pg.locator("#a-res [data-pick='bgg-999999']").count() == 1, "打不認得的 BGG 編號也能選")
    pg.context.close()

    pg = page(br, flags="window.__UID='u-amy'", errors=errs)
    pg.context.add_init_script("""(() => { const s = window.BGB_MOCK._store; s['games/bgg-262447'] = {zh: '喵喵咪呀', en: 'Meowmeow Mia', cover: '', by: 'u-me'}; })()""")
    sign_in(pg, url)
    pg.click("#addBtn"); pg.fill("#a-q", "喵喵咪呀"); pg.wait_for_timeout(1500)
    ck(pg.locator("#a-res [data-pick='bgg-262447']").count() == 1 and pg.locator("#a-res .gq").count() == 1 and "沒有你要的那款" in pg.inner_text("#a-res .gq"), "朋友存過之後，別人搜喵喵咪呀就找得到")
    pg.context.close()

    # 管理者整理桌遊店的名字（改名、合併、不顯示、拆開、復原）：只放對照，不改任何人的記錄
    pg = page(br, flags="window.__SEED=1;window.__SHOPS=1", errors=errs)
    pg.context.add_init_script("window.BGB_MOCK.admins = ['u-me']")
    # my own record at 卡卡城
    pg.context.add_init_script("""(() => { const s = window.BGB_MOCK._store; s['users/u-me/games/terraforming-mars'].log = [{d:'2026-12-01', w:'shop', n:'卡卡城', c:1}]; })()""")
    sign_in(pg, url, "places")
    pg.wait_for_timeout(500)
    names = pg.locator(".pc h3").all_inner_texts()
    ck(all(n in names for n in ["卡卡城", "卡卡城桌遊", "KKC", "asdf", "貓頭鷹桌遊"]), "五家店都在")
    ck(pg.locator(".pc [data-ped]").count() == 5, "管理者每家桌遊店都有整理", pg.locator(".pc [data-ped]").count())
    pg.screenshot(path="/tmp/v132-places.png", full_page=True)
    pg.click(".pc:has(h3:text-is('卡卡城')) [data-ped]"); pg.wait_for_timeout(300)
    pg.screenshot(path="/tmp/v132-tidy.png", full_page=False)
    pg.click("#plB [data-plmg='shop|卡卡城桌遊']"); pg.wait_for_timeout(150)
    ck(pg.locator("#plB [data-plmg='shop|卡卡城桌遊']").inner_text() == "確定合併", "第一下要確認")
    pg.click("#plB [data-plmg='shop|卡卡城桌遊']"); pg.wait_for_timeout(400)
    d = pg.evaluate("window.BGB_MOCK.get('places','s-卡卡城')")
    ck(d and d["f"] == "卡卡城" and d["t"] == "卡卡城桌遊", "存了對照", d)
    ck(pg.locator("#plB .plh b").inner_text() == "卡卡城桌遊", "視窗換成合併後那家", pg.locator("#plB .plh b").inner_text())
    ck(pg.locator("#plB [data-plsp]").count() == 1, "列出合併進來的寫法")
    pg.screenshot(path="/tmp/v132-merged.png")
    # rename
    pg.fill("#plN", "卡卡城桌遊店"); pg.click("#plRn"); pg.wait_for_timeout(400)
    st = pg.evaluate("window.BGB_MOCK._store")
    pls = {k: v for k, v in st.items() if k.startswith("places/")}
    ck(len(pls) == 2 and all(v["t"] == "卡卡城桌遊店" for v in pls.values()), "改名後兩種寫法都對到新名字")
    pg.click("#plD [data-close]"); pg.wait_for_timeout(300)
    names = pg.locator(".pc h3").all_inner_texts()
    ck("卡卡城桌遊店" in names and "卡卡城" not in names and "卡卡城桌遊" not in names, "地點頁只剩一家")
    card = pg.locator(".pc:has(h3:text-is('卡卡城桌遊店'))")
    ck(card.locator(".pg li").count() == 3, "合併後三款遊戲", card.locator(".pg li").count())
    # merge KKC by typing existing name
    pg.click(".pc:has(h3:text-is('KKC')) [data-ped]"); pg.wait_for_timeout(300)
    pg.fill("#plN", "卡卡城桌遊店"); pg.click("#plRn"); pg.wait_for_timeout(400)
    ck(pg.locator("#plB .plh b").inner_text() == "卡卡城桌遊店" and pg.locator("#plB [data-plsp]").count() == 3, "打另一家的名字就合併", pg.locator("#plB [data-plsp]").count())
    pg.click("#plD [data-close]"); pg.wait_for_timeout(300)
    # hide asdf
    pg.click(".pc:has(h3:text-is('asdf')) [data-ped]"); pg.wait_for_timeout(300)
    pg.click("#plB [data-plhd]"); pg.wait_for_timeout(100); pg.click("#plB [data-plhd]"); pg.wait_for_timeout(400)
    ck(not pg.locator("#plD").evaluate("d => d.open"), "不顯示後關掉視窗")
    names = pg.locator(".pc h3").all_inner_texts()
    ck("asdf" not in names, "asdf 不見了")
    ck(pg.locator("[data-plist]").count() == 1, "下面有整理過的店名")
    pg.screenshot(path="/tmp/v132-hidden.png", full_page=True)
    pg.click("[data-plist]"); pg.wait_for_timeout(300)
    pg.screenshot(path="/tmp/v132-list.png")
    pg.click("#plB [data-plsh]"); pg.wait_for_timeout(400)
    ck(pg.evaluate("window.BGB_MOCK.get('places','s-asdf')") is None, "恢復顯示刪掉那筆")
    pg.click("#plD [data-close]"); pg.wait_for_timeout(300)
    ck("asdf" in pg.locator(".pc h3").all_inner_texts(), "asdf 回來了")
    # split 卡卡城 back out
    pg.click(".pc:has(h3:text-is('卡卡城桌遊店')) [data-ped]"); pg.wait_for_timeout(300)
    rows = pg.locator("#plB .gtl").first.locator("li").all_inner_texts()
    ck(len(rows) == 3 and any(r.startswith("KKC") for r in rows), "三種寫法都列出來，KKC 照原本的大小寫", rows)
    pg.screenshot(path="/tmp/v132-names.png")
    pg.click("#plB [data-plsp='卡卡城']"); pg.wait_for_timeout(400)
    ck(pg.evaluate("window.BGB_MOCK.get('places','s-卡卡城')") is None, "拆開刪掉那筆")
    pg.click("#plD [data-close]"); pg.wait_for_timeout(300)
    names = pg.locator(".pc h3").all_inner_texts()
    ck("卡卡城" in names and "卡卡城桌遊店" in names, "卡卡城變回自己一家")
    # merge again for later checks
    pg.click(".pc:has(h3:text-is('卡卡城')) [data-ped]"); pg.wait_for_timeout(300)
    pg.click("#plB [data-plmg='shop|卡卡城桌遊店']"); pg.click("#plB [data-plmg='shop|卡卡城桌遊店']"); pg.wait_for_timeout(400)
    pg.click("#plD [data-close]"); pg.wait_for_timeout(300)
    # game page friend shops for azul
    pg.goto(url + "#home"); pg.wait_for_timeout(300)
    pg.evaluate("location.hash='#places'"); pg.wait_for_timeout(300)
    pg.click(".pc:has(h3:text-is('卡卡城桌遊店')) [data-game='azul'], .pc:has(h3:text-is('卡卡城桌遊店')) [data-open='azul']"); pg.wait_for_timeout(500)
    sh = pg.locator("#comm .shops").inner_text() if pg.locator("#comm .shops").count() else ""
    ck("卡卡城桌遊店" in sh and "卡卡城（" not in sh, "遊戲頁朋友提到的桌遊店用新名字", sh)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
    # my own record editor shows canonical, save keeps raw
    pg.goto(url + "#all"); pg.wait_for_timeout(500)
    pg.click("#grid [data-open='terraforming-mars']"); pg.wait_for_timeout(500)
    sel = pg.evaluate("[...document.querySelectorAll('#logList .lp, #firstList .lp')].map(s => s.selectedOptions[0] && s.selectedOptions[0].textContent)")
    ck("卡卡城桌遊店" in sel, "編輯畫面地點顯示新名字", sel)
    pg.click("#ed .df button[type=submit]")
    pg.wait_for_timeout(500)
    d = pg.evaluate("window.BGB_MOCK.get('users','u-me','games','terraforming-mars')")
    ck(d["log"][0]["n"] == "卡卡城", "存檔後自己的記錄還是原本的寫法", d["log"])
    store = pg.evaluate("Object.fromEntries(Object.entries(window.BGB_MOCK._store).filter(([k]) => k.startsWith('places/')))")
    pg.context.close()
    # friend (not admin) sees canonical names, no edit buttons, can't write
    pg = page(br, flags="window.__SEED=1;window.__SHOPS=1;window.__UID='u-amy'", errors=errs)
    pg.context.add_init_script("window.BGB_MOCK.admins = ['u-me']; (() => { const s = window.BGB_MOCK._store; Object.assign(s, " + json.dumps(store, ensure_ascii=False) + "); })()")
    sign_in(pg, url, "places"); pg.wait_for_timeout(600)
    names = pg.locator(".pc h3").all_inner_texts()
    ck("卡卡城桌遊店" in names and "KKC" not in names and "卡卡城" not in names, "朋友看到整理過的名字", names)
    ck(pg.locator("[data-ped], [data-plist]").count() == 0, "朋友沒有整理按鈕")
    r = pg.evaluate("window.BGB_MOCK.commit([{t:'set', p:['places','s-x'], data:{f:'x', t:'y'}}]).then(() => 'ok', e => e.code)")
    ck(r == "permission-denied", "朋友不能改", r)
    pg.context.close()
    br.close()

sys.exit(ck.done(errs))
