"""主要功能的冒煙測試：python3 tests/smoke.py（需要 Python 的 playwright）。
登入、記錄一款遊戲（評分區間、每場紀錄、還想再玩）、心得排序與分頁、遊戲幫手、使用說明。"""
import json, sys
from playwright.sync_api import sync_playwright
from helpers import server, launch, page, sign_in, Check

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
    pg.context.close()

    pg = page(br, flags="window.__SEED=1;window.__MANYREV=1", errors=errs)
    sign_in(pg, url, "all")
    ck(pg.locator("#grid [data-open]").count() == 8, "全部分頁列出 8 款")

    # 還想再玩：改成玩過了預設不勾，位置在第一次玩下面
    pg.click("#grid [data-open='orloj']"); pg.wait_for_timeout(400)
    ck(pg.is_checked("#f-want"), "天文鐘原本在想玩")
    pg.click("label.tog:has(input[name=pl][value=yes]) span"); pg.wait_for_timeout(150)
    ck(not pg.is_checked("#f-want"), "改成玩過了，還想再玩預設不勾")
    ck(pg.evaluate("document.querySelector('.wantr').nextElementSibling.classList.contains('rh')"), "還想再玩在我的評分上面")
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
    ck(not d.get("want"), "沒勾還想再玩，就離開想玩")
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
    top, bar = pg.evaluate("[document.querySelector('.panel').getBoundingClientRect().top, document.getElementById('tabbar').getBoundingClientRect().bottom]")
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
    br.close()

sys.exit(ck.done(errs))
