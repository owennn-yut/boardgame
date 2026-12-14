"""評分匯入／匯出的測試：python3 tests/io.py（需要 Python 的 playwright）。
匯出（下載 CSV、模板）、匯入（貼上、選檔、格式檢查、對遊戲：找不到、同名好幾款、BGG 編號、自己新增、不匯入）、預覽、寫進去、復原、再匯入一次不會重複，和 375–430 寬的版面。"""
import csv, io, json, sys
from playwright.sync_api import sync_playwright
from helpers import server, launch, page, sign_in, Check

ck, errs = Check(), []


def open_io(pg):
    pg.evaluate("location.hash='home'"); pg.wait_for_timeout(300)
    pg.click("[data-io]"); pg.wait_for_timeout(500)


def paste_check(pg, text):
    pg.fill("#io-txt", text)
    pg.click("#io-go"); pg.wait_for_timeout(700)


def res(pg):
    return pg.inner_text("#io-res")


def download(pg, sel):
    with pg.expect_download() as d:
        pg.click(sel)
    path = d.value.path()
    return d.value.suggested_filename, open(path, encoding="utf-8-sig").read()


def store(pg, *p):
    return pg.evaluate("p => window.BGB_MOCK.get(...p)", list(p))


with server() as url, sync_playwright() as p:
    br = launch(p)
    pg = page(br, flags="window.__SEED=1;window.__CUSTOM=1", errors=errs)
    sign_in(pg, url, "home")
    ck(pg.locator("section.panel h2:has-text('評分分布') [data-io]").count() == 1, "總覽評分分布旁有匯入／匯出")
    open_io(pg)
    ck(pg.evaluate("document.getElementById('ioD').open"), "打開匯入／匯出視窗")
    ck("玩過的 6 款" in pg.inner_text("#io-exn"), "匯出寫出玩過幾款", pg.inner_text("#io-exn"))

    # 匯出：玩過的遊戲，評分高到低，BGG 編號、自己新增
    name, text = download(pg, "#io-dl")
    rows = list(csv.reader(io.StringIO(text)))
    ck(name.startswith("桌遊吧評分-") and name.endswith(".csv"), "匯出檔名", name)
    ck(rows[0] == ["遊戲名稱", "評分", "標籤", "心得", "BGG編號"], "匯出的欄位名稱", rows[0])
    names = [r[0] for r in rows[1:]]
    ck(names[:2] == ["強國爭壩", "工業革命：伯明翰"] or names[0] == "強國爭壩", "照評分高到低排", names)
    ck("方舟動物園" not in names and "天文鐘" not in names, "沒玩過的不匯出", names)
    tm = next(r for r in rows if r[0] == "殖民火星")
    ck(tm[1] == "4.5" and tm[2] == "重開率高、燒腦" and tm[4] == "167791", "殖民火星的評分、標籤、BGG 編號", tm)
    gf = next(r for r in rows if r[0] == "Got Five")
    ck(gf[4] == "自己新增" and gf[3] == "我的心得", "自己新增的遊戲寫「自己新增」", gf)
    tname, ttext = download(pg, "#io-tdl")
    trows = list(csv.reader(io.StringIO(ttext)))
    ck(trows[0][0] == "遊戲名稱" and all(r[0].startswith("#") for r in trows[1:]), "模板：欄位名稱＋開頭 # 的說明和範例", trows)

    # 複製表格：tab 分隔的文字（試算表貼上會分成格子）
    pg.context.grant_permissions(["clipboard-read", "clipboard-write"], origin=url.rstrip("/"))
    pg.click("#io-cp"); pg.wait_for_timeout(400)
    clip = pg.evaluate("navigator.clipboard.readText()")
    ck(clip.split("\n")[0] == "遊戲名稱\t評分\t標籤\t心得\tBGG編號" and "殖民火星\t4.5\t重開率高、燒腦" in clip, "複製表格是 tab 分隔", clip[:80])

    # 從試算表貼上：剪貼簿裡的 HTML 表格照格子讀（心得換行不會亂）
    pg.evaluate("""() => { const t = document.getElementById('io-txt'); t.value = ''; const dt = new DataTransfer();
      dt.setData('text/html', '<meta charset="utf-8"><google-sheets-html-origin><table><tr><td>遊戲名稱</td><td>心得</td></tr><tr><td>機密代號</td><td>第一行<br>第二行</td></tr></table>');
      dt.setData('text/plain', '遊戲名稱\\t心得\\n機密代號\\t第一行\\n第二行');   // 文字版沒加引號（照文字讀會多出一列「第二行」）
      t.dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true})); t.value = dt.getData('text/plain'); }""")
    pg.wait_for_timeout(700)
    ck("可以匯入 1 款" in res(pg) and "加上心得" in res(pg) and "要處理" not in res(pg), "貼上試算表後馬上檢查，照 HTML 表格的格子讀", res(pg)[:200])

    # 匯出的檔案原封不動匯回來：全部跟網站上一樣
    paste_check(pg, text)
    t = res(pg)
    ck("沒有要匯入的變動" in t and "6 款跟網站上一樣" in t, "原封不動匯回來：不用改", t[:200])
    ck(pg.is_hidden("#io-f"), "沒有要匯入的就不出現匯入按鈕")

    # 模板的說明和範例列不會匯入
    paste_check(pg, ttext)
    ck("只有說明和範例列" in res(pg), "只有說明和範例列時說還沒有要匯入的", res(pg)[:120])

    # 各種格式錯誤
    bad = "\n".join([
        "遊戲名稱\t評分\t標籤\t心得\t玩過日期",
        "花磚物語\t4\t\t\t",
        "機密代號\t8\t\t\t",
        "璀璨寶石\t4.3\t燒腦袋\t\t",
        "卡卡頌\t0\t\t\t",
        "\t4\t\t\t",
        "Azul\t3.5\t\t\t",
        "七大奇蹟\t4\t\t\t\t多一格",
    ])
    paste_check(pg, bad)
    t = res(pg)
    ck("「玩過日期」" in t, "不認得的欄位會提醒", t[:300])
    ck("第 4 列的評分寫「4.3」：要是 0.5 一跳" in t, "評分要 0.5 一跳", t)
    ck("BGG 是 10 分制" in t, "寫 8 分提醒 BGG 是 10 分制")
    ck("「燒腦袋」不是網站上的標籤" in t, "標籤不在 12 個裡")
    ck("最低 0.5 分" in t, "0 分")
    ck("第 6 列沒有遊戲名稱" in t, "沒有遊戲名稱的列")
    ck("比欄位名稱多了 1 格" in t, "多出來的格子")
    ck("第 2 列寫「4」、第 7 列寫「3.5」，同一款只能寫一個" in t, "花磚物語和 Azul 是同一款、評分不一樣", t)

    # 找不到、同名好幾款、BGG 編號、自己新增、不匯入
    mix = "\n".join([
        "遊戲名稱,評分,標籤,心得,BGG編號",
        "殖民火新,4,,,",                     # 打錯字
        "Dune,4,,,",                          # BGG 上有好幾款叫 Dune
        "我家自創骰子,3,,自己做的,自己新增",
        "喵喵咪呀,3.5,派對歡樂,,https://boardgamegeek.com/boardgame/262447/meowmeow-mia",
        'Wingspan,5,"美術精美、適合新手","鳥很漂亮,""好玩""",266192',
        "天文鐘,4,燒腦,,",
        "隨便亂打的遊戲XYZ,2,,,",
        "強國爭壩,5,,,",
    ])
    paste_check(pg, mix)
    t = res(pg)
    ck("找不到「殖民火新」" in t, "打錯字找不到", t[:400])
    ck(pg.locator("[data-iok] [data-iopk][data-id='terraforming-mars']").count() >= 1, "打錯字列出相近的殖民火星")
    ck("叫「Dune」的遊戲有" in t, "同名好幾款要選")
    ck("要處理 3 款" in t, "要處理 3 款（打錯字、同名、亂打）", t[:300])
    ck("可以匯入 4 款" in t and "1 款跟網站上一樣" in t, "可以匯入 4 款、強國爭壩一樣", t[:300])
    ck("從想玩改成玩過" in t, "天文鐘從想玩改成玩過")
    ck("自己新增的遊戲" in t, "寫自己新增的是自己新增的遊戲")
    ck("照 BGG 編號" in t, "有 BGG 編號照編號")
    ck(pg.inner_text("#io-run") == "匯入 4 款", "匯入按鈕寫幾款", pg.inner_text("#io-run"))
    # 點選相近的、選同名的其中一款、不匯入亂打的
    pg.click("[data-iok] [data-iopk][data-id='terraforming-mars']"); pg.wait_for_timeout(300)
    dune = pg.locator("[data-iok]").filter(has_text="Dune")
    ck(dune.locator("[data-iopk]").count() >= 2, "Dune 列出好幾款", dune.locator("[data-iopk]").count())
    dune.locator("[data-iopk]").first.click(); pg.wait_for_timeout(300)
    pg.locator("[data-iok]").filter(has_text="隨便亂打").locator("[data-ioskip]").click(); pg.wait_for_timeout(300)
    t = res(pg)
    ck("要處理" not in t and "不匯入的 1 款" in t, "都處理好了", t[:300])
    ck(pg.inner_text("#io-run") == "匯入 6 款", "匯入 6 款", pg.inner_text("#io-run"))
    # 在選單裡搜尋：貼 BGG 編號也能選
    pg.locator(".ioi").filter(has_text="殖民火星").locator("[data-iochg]").first.click(); pg.wait_for_timeout(300)
    pg.fill("[data-iok] .ioq", "璀璨"); pg.wait_for_timeout(300)
    ck(pg.locator("[data-iok] [data-iopk][data-id='splendor']").count() == 1, "選單裡重新搜尋找得到璀璨寶石")
    pg.click("[data-iok] [data-iocl]"); pg.wait_for_timeout(300)

    before = store(pg, "users", "u-me", "games", "terraforming-mars")
    pg.click("#io-run"); pg.wait_for_timeout(1500)
    t = res(pg)
    ck("已匯入 6 款" in t, "匯入完成", t[:200])
    tm = store(pg, "users", "u-me", "games", "terraforming-mars")
    ck(tm["rating"] == 4 and tm["note"] == before["note"] and tm["tags"] == before["tags"], "殖民火星評分改成 4，空白的心得和標籤不動", tm)
    ws = store(pg, "users", "u-me", "games", "wingspan")   # 展翅翱翔是早期用英文代號的遊戲
    ck(ws and ws["played"] and ws["rating"] == 5 and ws["note"] == '鳥很漂亮,"好玩"' and ws["tags"] == ["美術精美", "適合新手"], "Wingspan 新增：評分、引號和逗號、標籤", ws)
    dn = pg.evaluate("Object.entries(window.BGB_MOCK._store).filter(([k, v]) => k.startsWith('games/bgg-') && /^Dune/.test(v.en || '')).map(([k, v]) => [k, v.by, v.bggId])")
    ck(len(dn) == 1 and dn[0][1] == "u-me" and dn[0][2], "選的 Dune 是網站上還沒有的 BGG 遊戲：建了共用資料", dn)
    ck(store(pg, "users", "u-me", "games", dn[0][0].split("/")[1]) if dn else False, "Dune 加進記錄")
    mm = store(pg, "users", "u-me", "games", "bgg-262447")
    ck(mm and mm["zh"] == "喵喵咪呀" and mm["rating"] == 3.5, "貼連結的喵喵咪呀用寫的中文名", mm and mm["zh"])
    ck((store(pg, "games", "bgg-262447") or {}).get("zh") == "喵喵咪呀", "喵喵咪呀的中文名存進共用資料")
    ol = store(pg, "users", "u-me", "games", "orloj")
    ck(ol["played"] and not ol["want"] and ol["rating"] == 4 and ol["tags"] == ["燒腦"], "天文鐘改成玩過、離開想玩", ol)
    cu = pg.evaluate("Object.entries(window.BGB_MOCK._store).filter(([k, v]) => k.startsWith('users/u-me/games/c-') && v.zh === '我家自創骰子').map(([k]) => k.split('/').pop())")
    ck(len(cu) == 1, "自己新增的遊戲建了一筆", cu)
    if cu:
        ck((store(pg, "games", cu[0]) or {}).get("by") == "u-me", "自己新增的遊戲有共用資料")
    rv = store(pg, "reviews", "wingspan__u-me")
    ck(rv and rv["rating"] == 5 and rv.get("at"), "朋友看得到新的評分")
    ck(not store(pg, "users", "u-me", "games", "bgg-0"), "沒有亂建記錄")

    # 同一份再匯入一次：不會重複
    paste_check(pg, mix)
    ck(pg.locator("[data-iok]").count() == 2, "再匯入一次：Dune 已在記錄裡，不用再選", pg.locator("[data-iok] .ioh b").all_inner_texts())
    pg.click("[data-iok] [data-iopk][data-id='terraforming-mars']"); pg.wait_for_timeout(200)
    pg.locator("[data-iok]").filter(has_text="隨便亂打").locator("[data-ioskip]").click(); pg.wait_for_timeout(300)
    t = res(pg)
    ck("沒有要匯入的變動" in t, "同一份再匯入一次：都一樣", t[:300])

    # 復原：重新匯入一份、再復原
    paste_check(pg, "遊戲名稱,評分\n殖民火星,2\n花磚物語,3")
    ck("可以匯入 2 款" in res(pg), "復原測試：2 款", res(pg)[:200])
    pg.click("#io-run"); pg.wait_for_timeout(1200)
    ck(store(pg, "users", "u-me", "games", "terraforming-mars")["rating"] == 2 and store(pg, "users", "u-me", "games", "azul"), "匯入了")
    pg.click("#io-undo"); pg.wait_for_timeout(200)
    ck("確定復原" in pg.inner_text("#io-undo"), "復原要按兩次")
    pg.click("#io-undo"); pg.wait_for_timeout(1200)
    ck(store(pg, "users", "u-me", "games", "terraforming-mars")["rating"] == 4 and not store(pg, "users", "u-me", "games", "azul"), "復原：改回 4 分、新增的花磚物語刪掉")
    ck(not store(pg, "reviews", "azul__u-me"), "復原：花磚物語的公開評分也刪掉")
    ck("已復原" in res(pg), "寫出已復原")

    # 沒有欄位名稱：只貼一欄遊戲名稱
    paste_check(pg, "卡坦島\n璀璨寶石")
    t = res(pg)
    ck("沒有欄位名稱" in t and "可以匯入 2 款" in t, "沒有欄位名稱照模板順序讀", t[:300])

    # 選檔：Big5 的 CSV、Excel 檔
    big5 = "遊戲名稱,評分\r\n卡卡頌,3.5\r\n".encode("big5")
    pg.set_input_files("#io-file", files=[{"name": "old.csv", "mimeType": "text/csv", "buffer": big5}]); pg.wait_for_timeout(700)
    ck("可以匯入 1 款" in res(pg) and "卡卡頌" in res(pg), "Big5 的 CSV 讀得懂", res(pg)[:200])
    pg.set_input_files("#io-file", files=[{"name": "a.xlsx", "mimeType": "application/octet-stream", "buffer": b"PK\x03\x04xxxx"}]); pg.wait_for_timeout(500)
    ck("Excel 或 Numbers" in res(pg), "Excel 檔說要複製貼上或另存 CSV")
    paste_check(pg, '遊戲名稱,心得\n卡卡頌,"沒有關起來')
    ck("引號" in res(pg) and "沒有關起來" in res(pg), "引號沒關好", res(pg)[:200])
    paste_check(pg, "名稱,評分,評分\n卡卡頌,3,4")
    ck("出現了兩次" in res(pg), "同一欄出現兩次")
    paste_check(pg, "評分,心得\n4,好玩")
    ck("沒有「遊戲名稱」" in res(pg), "沒有遊戲名稱這一欄")

    # 從我的帳號也打得開；說明裡有這一段
    pg.click("#ioD [data-close]"); pg.wait_for_timeout(200)
    pg.click("#meBtn"); pg.wait_for_timeout(300)
    pg.click("#acct [data-io]"); pg.wait_for_timeout(400)
    ck(pg.evaluate("document.getElementById('ioD').open && !document.getElementById('acct').open"), "我的帳號裡也能打開")
    pg.click("#ioD [data-help]"); pg.wait_for_timeout(400)
    ck(pg.locator("#h-iocols tr").count() == 5, "說明裡的欄位表")
    pg.context.close()

    # 版面：375–430 寬沒有東西超出畫面
    for w in (375, 390, 402, 430):
        pg = page(br, width=w, flags="window.__SEED=1;window.__CUSTOM=1", errors=errs)
        sign_in(pg, url, "home"); open_io(pg)
        paste_check(pg, mix)
        over = pg.evaluate("""() => { const d = document.getElementById('ioD'), W = d.clientWidth; return [...d.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).map(e => e.tagName + '.' + e.className).slice(0, 5); }""")
        ck(not over, f"{w} 寬：匯入結果沒有超出畫面", over)
        ck(pg.evaluate("document.querySelector('#ioD .db').scrollWidth <= document.querySelector('#ioD .db').clientWidth"), f"{w} 寬：沒有左右滑")
        if w == 390:
            pg.screenshot(path="/tmp/io-390.png", full_page=False)
            pg.locator("#io-res").screenshot(path="/tmp/io-res-390.png")
        pg.context.close()

    sys.exit(ck.done(errs))
