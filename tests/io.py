"""從試算表匯入的測試：python3 tests/io.py（需要 Python 的 playwright）。
欄位跟手動新增的「我的記錄」一樣（玩過了沒、第一次玩、評分、標籤、心得、想玩、哪裡玩得到、收藏、BGG 編號）。
入口（新增遊戲、總覽、我的帳號）、沒有匯出、模板、貼上、選檔、格式和前後矛盾的檢查、對遊戲（找不到、同名好幾款、BGG 編號、自己新增、不匯入）、
預覽、寫進去、復原、再匯入一次不會重複，和 375–430 寬的版面。"""
import csv, io, sys
from playwright.sync_api import sync_playwright
from helpers import server, launch, page, sign_in, Check

ck, errs = Check(), []
HEAD = ["遊戲名稱", "你玩過這款嗎", "是第一次玩嗎", "第一次玩的日期", "第一次玩的地點", "第一次玩的紀錄", "我的評分", "標籤", "心得",
        "想玩／想再玩", "哪裡玩得到", "收藏", "價格", "購買日期", "通路", "預算", "優先度", "BGG編號"]


def tsv(cols, rows):
    """cols：欄位名稱；rows：每列一個 dict（欄位名稱 → 內容）。"""
    return "\n".join(["\t".join(cols)] + ["\t".join(r.get(c, "") for c in cols) for r in rows])


def open_io(pg):
    pg.evaluate("location.hash='home'"); pg.wait_for_timeout(300)
    pg.click("section.panel [data-io]"); pg.wait_for_timeout(500)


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


def find_mine(pg, zh):
    return pg.evaluate("zh => Object.entries(window.BGB_MOCK._store).filter(([k, v]) => k.startsWith('users/u-me/games/') && v.zh === zh).map(([k, v]) => [k.split('/').pop(), v])", zh)


with server() as url, sync_playwright() as p:
    br = launch(p)
    pg = page(br, flags="window.__SEED=1;window.__CUSTOM=1", errors=errs)
    sign_in(pg, url, "home")

    # 入口：新增遊戲（沒打字時）、總覽評分分布旁、我的帳號
    ck(pg.locator("section.panel h2:has-text('評分分布') [data-io]").inner_text() == "匯入 ›", "總覽評分分布旁有匯入")
    pg.click("#addBtn"); pg.wait_for_timeout(500)
    ck(pg.is_visible("#addIo") and "從試算表匯入" in pg.inner_text("#addIo"), "新增遊戲視窗有從試算表匯入")
    pg.fill("#a-q", "卡"); pg.wait_for_timeout(300)
    ck(pg.is_hidden("#addIo"), "打字後入口收起來")
    pg.fill("#a-q", ""); pg.wait_for_timeout(300)
    pg.click("#addIo"); pg.wait_for_timeout(500)
    ck(pg.evaluate("document.getElementById('ioD').open && !document.getElementById('add').open"), "從新增遊戲打開匯入視窗，新增視窗關掉")
    ck(pg.inner_text("#ioT") == "從試算表匯入", "視窗標題", pg.inner_text("#ioT"))
    ck(pg.locator("#io-cp, #io-dl, #io-sh, #io-exn").count() == 0, "沒有匯出")

    # 模板：18 欄（沒有 BGG編號），下面用自己的記錄當範例：玩過的、還沒玩過的、有收藏的
    tname, ttext = download(pg, "#io-tdl")
    trows = list(csv.reader(io.StringIO(ttext)))
    ck(tname == "桌遊吧匯入模板.csv", "模板檔名", tname)
    ck(trows[0] == HEAD[:-1], "模板的欄位跟手動新增一樣，沒有 BGG編號", trows[0])
    ck(len(trows) == 4 and trows[1][1] == "玩過了" and trows[2][1] == "還沒玩過" and trows[3][11] in ("已購買", "想買"), "模板有 3 列自己的記錄當範例", trows)
    tm0 = next((r for r in trows if r[0] == "殖民火星"), None)
    ck(tm0 and tm0[6] == "4.5" and tm0[11] == "已購買" and tm0[12] == "2200" and tm0[2] == "之前就玩過", "範例照網站上的資料寫", tm0)
    paste_check(pg, ttext)
    ck("沒有要匯入的變動" in res(pg) and "3 款跟網站上一樣" in res(pg), "範例原樣匯入不會改任何東西", res(pg)[:200])
    thead = ttext.split("\n")[0] + "\n"
    pg.context.grant_permissions(["clipboard-read", "clipboard-write"], origin=url.rstrip("/"))
    pg.click("#io-tcp"); pg.wait_for_timeout(400)
    clip = pg.evaluate("navigator.clipboard.readText()")
    ck(clip.split("\n")[0] == "\t".join(HEAD[:-1]), "複製模板是 tab 分隔", clip[:80])
    paste_check(pg, thead + "#我的備註\n")
    ck("只有開頭有 # 的列" in res(pg), "只有表頭和 # 列時說還沒有要匯入的", res(pg)[:120])

    # 從試算表貼上：剪貼簿裡的 HTML 表格照格子讀（心得換行不會亂）
    pg.evaluate("""() => { const t = document.getElementById('io-txt'); t.value = ''; const dt = new DataTransfer();
      dt.setData('text/html', '<meta charset="utf-8"><google-sheets-html-origin><table><tr><td>遊戲名稱</td><td>你玩過這款嗎</td><td>心得</td></tr><tr><td>機密代號</td><td>玩過了</td><td>第一行<br>第二行</td></tr></table>');
      dt.setData('text/plain', '遊戲名稱\\t你玩過這款嗎\\t心得\\n機密代號\\t玩過了\\t第一行\\n第二行');   // 文字版沒加引號（照文字讀會多出一列「第二行」）
      t.dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true})); t.value = dt.getData('text/plain'); }""")
    pg.wait_for_timeout(700)
    ck("可以匯入 1 款" in res(pg) and "有心得" in res(pg) and "要處理" not in res(pg), "貼上試算表後馬上檢查，照 HTML 表格的格子讀", res(pg)[:200])

    # 各種格式錯誤、前後對不上
    cols = HEAD[:11] + ["收藏", "價格", "預算", "優先度", "玩過日期"]
    bad = [
        {"遊戲名稱": "花磚物語", "你玩過這款嗎": "還沒玩過", "我的評分": "4"},                                     # 2
        {"遊戲名稱": "卡卡頌", "你玩過這款嗎": "玩過了", "是第一次玩嗎": "之前就玩過", "第一次玩的日期": "2024-02-30", "第一次玩的地點": "我家"},  # 3
        {"遊戲名稱": "璀璨寶石", "你玩過這款嗎": "玩過", "第一次玩的日期": "2099-01-01"},                          # 4
        {"遊戲名稱": "機密代號", "你玩過這款嗎": "有", "第一次玩的日期": "5/3/2024"},                              # 5
        {"遊戲名稱": "七大奇蹟", "你玩過這款嗎": "玩過了", "是第一次玩嗎": "第一次玩", "第一次玩的日期": "113/5/3"},  # 6
        {"遊戲名稱": "卡坦島", "你玩過這款嗎": "不知道"},                                                         # 7
        {"遊戲名稱": "殖民火星", "第一次玩的地點": "某某地方"},                                                    # 8
        {"遊戲名稱": "方舟動物園", "第一次玩的日期": "昨天"},                                                        # 9
        {"遊戲名稱": "強國爭壩", "我的評分": "8"},                                                                 # 10
        {"遊戲名稱": "天文鐘", "想玩／想再玩": "也許"},                                                            # 11
        {"遊戲名稱": "蓋亞計畫", "哪裡玩得到": "我有"},                                                            # 12
        {"遊戲名稱": "Got Five", "收藏": "已購買", "預算": "2000"},                                                 # 13
        {"遊戲名稱": "工業革命：伯明翰", "價格": "1200", "預算": "1000"},                                           # 14
        {"遊戲名稱": "展翅翱翔", "想玩／想再玩": "是"},                                                            # 15
        {"遊戲名稱": "Azul", "你玩過這款嗎": "還沒玩過", "優先度": "超高", "標籤": "燒腦袋"},                       # 16
        {"遊戲名稱": "", "我的評分": "4"},                                                                         # 17
    ]
    paste_check(pg, tsv(cols, bad))
    t = res(pg)
    ck("「玩過日期」" in t, "不認得的欄位會提醒", t[:300])
    ck("第 2、16 列寫還沒玩過，就不能填「我的評分」" in t or "第 2 列寫還沒玩過，就不能填「我的評分」" in t, "還沒玩過不能有評分", t)
    ck("沒有這一天" in t, "2 月 30 日")
    ck("寫之前就玩過，就不用填「第一次玩的地點」" in t, "之前就玩過不用填第一次玩")
    ck("還沒到的日期" in t, "未來的日期")
    ck("看不出是哪一天" in t, "月/日/年")
    ck("民國年請改成西元年" in t, "民國年")
    ck("第 7 列的你玩過這款嗎寫「不知道」：要寫「還沒玩過」或「玩過了」" in t, "玩過了沒的寫法")
    ck("網站上沒有這個地點" in t and "桌遊店：某某地方" in t and "某某地方家" in t, "不知道的地點要寫是桌遊店還是朋友家")
    ck("第 9 列的第一次玩的日期寫「昨天」" in t, "日期寫昨天")
    ck("BGG 是 10 分制" in t, "寫 8 分提醒 BGG 是 10 分制")
    ck("第 11 列的想玩／想再玩寫「也許」：要寫「是」或「否」" in t, "想玩的寫法")
    ck("自己有的寫在「收藏」" in t, "哪裡玩得到寫我有")
    ck("收藏是已購買，「預算」是想買才填的" in t, "已購買不能填預算")
    ck("請在「收藏」寫已購買或想買" in t, "價格和預算都填")
    ck("第 15 列要寫「你玩過這款嗎」" in t, "新加的遊戲一定要寫玩過了沒", t)
    ck("要寫「高」「中」或「低」" in t, "優先度的寫法")
    ck("第 17 列沒有遊戲名稱" in t, "沒有遊戲名稱的列")
    ck("第 2、16 列寫「4」" not in t, "花磚物語和 Azul 是同一款，合起來檢查")
    ck("可以匯入" not in t, "這份全部都有問題", t[:200])

    # 找不到、同名好幾款、BGG 編號、自己新增、不匯入
    mix = "\n".join([
        "遊戲名稱,你玩過這款嗎,我的評分,標籤,心得,BGG編號",
        "殖民火新,玩過了,4,,,",                     # 打錯字
        "Dune,玩過了,4,,,",                          # BGG 上有好幾款叫 Dune
        "我家自創骰子,玩過了,3,,自己做的,自己新增",
        "喵喵咪呀,玩過了,3.5,派對歡樂,,https://boardgamegeek.com/boardgame/262447/meowmeow-mia",
        'Wingspan,玩過了,5,"美術精美、適合新手","鳥很漂亮,""好玩""",266192',
        "天文鐘,,4,燒腦,,",                          # 玩過了沒空白，有評分就當作玩過了
        "隨便亂打的遊戲XYZ,玩過了,2,,,",
        "強國爭壩,,5,,,",
        "卡坦島,還沒玩過,,,,",
    ])
    paste_check(pg, mix)
    t = res(pg)
    ck("找不到「殖民火新」" in t, "打錯字找不到", t[:400])
    ck(pg.locator("[data-iok] [data-iopk][data-id='terraforming-mars']").count() >= 1, "打錯字列出相近的殖民火星")
    ck("叫「Dune」的遊戲有" in t, "同名好幾款要選")
    ck("要處理 3 款" in t, "要處理 3 款（打錯字、同名、亂打）", t[:300])
    ck("可以匯入 5 款" in t and "1 款跟網站上一樣" in t, "可以匯入 5 款、強國爭壩一樣", t[:300])
    ck("從想玩改成玩過了" in t, "天文鐘從想玩改成玩過了")
    ck("自己新增的遊戲" in t, "寫自己新增的是自己新增的遊戲")
    ck("照 BGG 編號" in t, "有 BGG 編號照編號")
    ck(pg.inner_text("#io-run") == "匯入 5 款", "匯入按鈕寫幾款", pg.inner_text("#io-run"))
    pg.click("[data-iok] [data-iopk][data-id='terraforming-mars']"); pg.wait_for_timeout(300)
    dune = pg.locator("[data-iok]").filter(has_text="Dune")
    ck(dune.locator("[data-iopk]").count() >= 2, "Dune 列出好幾款", dune.locator("[data-iopk]").count())
    dune.locator("[data-iopk]").first.click(); pg.wait_for_timeout(300)
    pg.locator("[data-iok]").filter(has_text="隨便亂打").locator("[data-ioskip]").click(); pg.wait_for_timeout(300)
    t = res(pg)
    ck("要處理" not in t and "不匯入的 1 款" in t, "都處理好了", t[:300])
    ck(pg.inner_text("#io-run") == "匯入 7 款", "匯入 7 款", pg.inner_text("#io-run"))
    pg.locator(".ioi").filter(has_text="殖民火星").locator("[data-iochg]").first.click(); pg.wait_for_timeout(300)
    pg.fill("[data-iok] .ioq", "璀璨"); pg.wait_for_timeout(300)
    ck(pg.locator("[data-iok] [data-iopk][data-id='splendor']").count() == 1, "選單裡重新搜尋找得到璀璨寶石")
    pg.click("[data-iok] [data-iocl]"); pg.wait_for_timeout(300)

    before = store(pg, "users", "u-me", "games", "terraforming-mars")
    pg.click("#io-run"); pg.wait_for_timeout(1500)
    t = res(pg)
    ck("已匯入 7 款" in t, "匯入完成", t[:200])
    tm = store(pg, "users", "u-me", "games", "terraforming-mars")
    ck(tm["rating"] == 4 and tm["note"] == before["note"] and tm["tags"] == before["tags"] and tm["plays"] == 1 and tm["price"] == 2200, "殖民火星評分改成 4，空白的不動", tm)
    ws = store(pg, "users", "u-me", "games", "wingspan")
    ck(ws and ws["played"] and ws["rating"] == 5 and ws["note"] == '鳥很漂亮,"好玩"' and ws["tags"] == ["美術精美", "適合新手"], "Wingspan 新增：評分、引號和逗號、標籤", ws)
    dn = pg.evaluate("Object.entries(window.BGB_MOCK._store).filter(([k, v]) => k.startsWith('games/bgg-') && /^Dune/.test(v.en || '')).map(([k, v]) => [k, v.by, v.bggId])")
    ck(len(dn) == 1 and dn[0][1] == "u-me" and dn[0][2], "選的 Dune 是網站上還沒有的 BGG 遊戲：建了共用資料", dn)
    mm = store(pg, "users", "u-me", "games", "bgg-262447")
    ck(mm and mm["zh"] == "喵喵咪呀" and mm["rating"] == 3.5 and mm["played"], "貼連結的喵喵咪呀用寫的中文名", mm and mm["zh"])
    ol = store(pg, "users", "u-me", "games", "orloj")
    ck(ol["played"] and not ol["want"] and ol["rating"] == 4 and ol["tags"] == ["燒腦"], "天文鐘改成玩過、離開想玩", ol)
    ct = find_mine(pg, "卡坦島")
    ck(len(ct) == 1 and not ct[0][1]["played"] and not ct[0][1]["want"] and ct[0][1]["rating"] is None, "卡坦島新增成還沒玩過", ct)
    ck(not store(pg, "reviews", ct[0][0] + "__u-me") if ct else False, "還沒玩過、沒想玩的不公開")
    cu = find_mine(pg, "我家自創骰子")
    ck(len(cu) == 1 and cu[0][0].startswith("c-") and (store(pg, "games", cu[0][0]) or {}).get("by") == "u-me", "自己新增的遊戲建了一筆和共用資料", cu)
    rv = store(pg, "reviews", "wingspan__u-me")
    ck(rv and rv["rating"] == 5 and rv.get("at"), "朋友看得到新的評分")

    # 同一份再匯入一次：不會重複
    paste_check(pg, mix)
    ck(pg.locator("[data-iok]").count() == 2, "再匯入一次：Dune 已在記錄裡，不用再選", pg.locator("[data-iok] .ioh b").all_inner_texts())
    pg.click("[data-iok] [data-iopk][data-id='terraforming-mars']"); pg.wait_for_timeout(200)
    pg.locator("[data-iok]").filter(has_text="隨便亂打").locator("[data-ioskip]").click(); pg.wait_for_timeout(300)
    ck("沒有要匯入的變動" in res(pg), "同一份再匯入一次：都一樣", res(pg)[:300])

    # 每一欄都用到：第一次玩、想再玩、哪裡玩得到、收藏
    full = [
        {"遊戲名稱": "蓋亞計畫", "是第一次玩嗎": "第一次玩", "第一次玩的日期": "2022/3/5", "第一次玩的地點": "小美",
         "第一次玩的紀錄": "拿了人類", "想玩／想再玩": "是", "收藏": "想買", "預算": "3000", "優先度": "低"},
        {"遊戲名稱": "璀璨寶石", "你玩過這款嗎": "玩過了", "是第一次玩嗎": "第一次玩", "第一次玩的日期": "2024年5月3日", "第一次玩的地點": "我家",
         "我的評分": "4", "標籤": "規則簡單", "哪裡玩得到": "阿肯有、桌遊店：貓頭鷹", "價格": "NT$1,200", "購買日期": "2024-05-01", "通路": "二手"},
        {"遊戲名稱": "機密代號", "你玩過這款嗎": "還沒玩過"},
        {"遊戲名稱": "方舟動物園", "收藏": "已購買", "價格": "2600"},
        {"遊戲名稱": "工業革命：伯明翰", "是第一次玩嗎": "第一次玩", "第一次玩的地點": "伊比家"},
    ]
    paste_check(pg, tsv(HEAD, full))
    t = res(pg)
    ck("可以匯入 4 款" in t and "1 款跟網站上一樣" in t and "要處理" not in t, "全部欄位：4 款要改，機密代號不變", t[:400])
    ck("機密代號：你的記錄是玩過了，匯入不會改成還沒玩過" in t, "玩過的不會改回還沒玩過，會提醒", t)
    ck("第一次玩：2022-03-05 小美" in t and "加到想再玩" in t and "收藏：想買" in t and "預算 NT$3,000" in t and "優先度 低" in t, "蓋亞計畫的變動", t)
    ck("改成玩過了" in t and "第一次玩：2024-05-03 我家" in t and " 場" not in t and "哪裡玩得到：阿肯有、貓頭鷹" in t and "價格 NT$1,200" in t and "通路 二手" in t, "璀璨寶石的變動", t)
    ck("收藏：已購買（預算會清掉）" in t and "價格 NT$2,600" in t, "方舟動物園從想買改成已購買", t)
    ck("第一次玩：沒寫日期 伊比" in t, "伯明翰：朋友家、沒寫日期", t)
    pg.click("#io-run"); pg.wait_for_timeout(1500)
    ga = store(pg, "users", "u-me", "games", "gaia-project")
    fe = [x for x in ga["log"] if x.get("f")]
    ck(fe and fe[0] == {"d": "2022-03-05", "w": "home", "n": "小美", "f": 1, "m": "拿了人類"} and ga["first"] == "2022-03-05", "蓋亞計畫的第一次玩", ga["log"])
    ck(ga["plays"] == 1 and ga["want"] and ga["own"] == "wish" and ga["budget"] == 3000 and ga["prio"] == 3, "一筆算一場（以前填的 2 場不留）、想再玩、想買", ga)
    sp = store(pg, "users", "u-me", "games", "splendor")
    ck(sp["played"] and sp["plays"] == 1 and sp["first"] == "2024-05-03" and sp["last"] == "2024-05-03" and sp["log"][0]["w"] == "home" and sp["log"][0]["n"] == "我", "璀璨寶石改成玩過、第一次在我家玩", sp)
    ck(sp["own"] == "owned" and sp["price"] == 1200 and sp["bought"] == "2024-05-01" and sp["shop"] == "二手" and sp["rating"] == 4 and sp["tags"] == ["規則簡單"], "璀璨寶石的收藏和評分", sp)
    ck(sp["avail"] == [{"w": "home", "n": "阿肯"}, {"w": "shop", "n": "貓頭鷹"}], "哪裡玩得到", sp["avail"])
    ak = store(pg, "users", "u-me", "games", "ark-nova")
    ck(ak["own"] == "owned" and ak["price"] == 2600 and ak["budget"] is None and not ak["played"], "方舟動物園改成已購買", ak)
    bb = store(pg, "users", "u-me", "games", "brass-birmingham")
    ck("c" not in [x for x in bb["log"] if x.get("f")][0] and bb["plays"] == 1 and bb["rating"] == 4.5, "伯明翰的第一次玩：沒有場數，算一場", bb)
    ck(store(pg, "users", "u-me", "games", "codenames")["played"], "機密代號還是玩過")
    paste_check(pg, tsv(HEAD, full))
    ck("沒有要匯入的變動" in res(pg) and "5 款跟網站上一樣" in res(pg), "全部欄位再匯入一次：都一樣", res(pg)[:300])
    # 有第一次玩、哪裡玩得到、想買的記錄當範例：原樣匯入也不會改
    _, t2 = download(pg, "#io-tdl")
    r2 = list(csv.reader(io.StringIO(t2)))
    ck(any(r[2] == "第一次玩" and r[3] and r[4] for r in r2[1:]), "範例有第一次玩的日期和地點", r2)
    paste_check(pg, t2)
    ck("沒有要匯入的變動" in res(pg) and f"{len(r2) - 1} 款跟網站上一樣" in res(pg), "這些範例原樣匯入也不會改", [r2, res(pg)[:300]])
    # 哪裡玩得到只會加上去
    paste_check(pg, "遊戲名稱\t哪裡玩得到\n璀璨寶石\t小美有")
    ck("哪裡玩得到：加上 小美有" in res(pg), "哪裡玩得到只加上去", res(pg)[:300])

    # 照模板填：開頭有 # 的備註列略過
    paste_check(pg, thead + "#備註\n" + ",".join(["殖民火星", "玩過了", "", "", "", "", "4.5"]))
    t = res(pg)
    ck("可以匯入 1 款" in t and "略過 1 列開頭有 # 的" in t and "要處理" not in t, "照模板填一列：# 列略過", t[:300])

    # 以前的模板有「第一次玩的場數」：略過那一欄，其他照樣讀
    paste_check(pg, "遊戲名稱\t第一次玩的日期\t第一次玩的場數\n強國爭壩\t2023-01-02\t5")
    t = res(pg)
    ck("「第一次玩的場數」不用填了" in t and "第一次玩：2023-01-02" in t and "要處理" not in t and "5 場" not in t, "以前模板的場數欄略過", t[:300])

    # 復原：重新匯入一份、再復原
    paste_check(pg, "遊戲名稱,我的評分\n殖民火星,2\n花磚物語,3")
    ck("可以匯入 2 款" in res(pg), "復原測試：2 款", res(pg)[:200])
    pg.click("#io-run"); pg.wait_for_timeout(1200)
    ck(store(pg, "users", "u-me", "games", "terraforming-mars")["rating"] == 2 and store(pg, "users", "u-me", "games", "azul"), "匯入了")
    pg.click("#io-undo"); pg.wait_for_timeout(200)
    ck("確定復原" in pg.inner_text("#io-undo"), "復原要按兩次")
    pg.click("#io-undo"); pg.wait_for_timeout(1200)
    ck(store(pg, "users", "u-me", "games", "terraforming-mars")["rating"] == 4 and not store(pg, "users", "u-me", "games", "azul"), "復原：改回 4 分、新增的花磚物語刪掉")
    ck(not store(pg, "reviews", "azul__u-me"), "復原：花磚物語的公開評分也刪掉")
    ck("已復原" in res(pg), "寫出已復原")

    # 沒有欄位名稱：只貼一欄遊戲名稱，新的遊戲要寫玩過了沒
    paste_check(pg, "卡卡頌\n璀璨寶石")
    t = res(pg)
    ck("沒有欄位名稱" in t and "要寫「你玩過這款嗎」" in t and "1 款跟網站上一樣" in t, "沒有欄位名稱照模板順序讀", t[:400])

    # 選檔：Big5 的 CSV、Excel 檔
    big5 = "遊戲名稱,我的評分\r\n卡卡頌,3.5\r\n".encode("big5")
    pg.set_input_files("#io-file", files=[{"name": "old.csv", "mimeType": "text/csv", "buffer": big5}]); pg.wait_for_timeout(700)
    ck("可以匯入 1 款" in res(pg) and "卡卡頌" in res(pg), "Big5 的 CSV 讀得懂", res(pg)[:200])
    pg.set_input_files("#io-file", files=[{"name": "a.xlsx", "mimeType": "application/octet-stream", "buffer": b"PK\x03\x04xxxx"}]); pg.wait_for_timeout(500)
    ck("Excel 或 Numbers" in res(pg), "Excel 檔說要複製貼上或另存 CSV")
    paste_check(pg, '遊戲名稱,心得\n卡卡頌,"沒有關起來')
    ck("引號" in res(pg) and "沒有關起來" in res(pg), "引號沒關好", res(pg)[:200])
    paste_check(pg, "名稱,評分,我的評分\n卡卡頌,3,4")
    ck("出現了兩次" in res(pg), "同一欄出現兩次")
    paste_check(pg, "我的評分,心得\n4,好玩")
    ck("沒有「遊戲名稱」" in res(pg), "沒有遊戲名稱這一欄")

    # 從我的帳號也打得開；說明裡有這一段
    pg.click("#ioD [data-close]"); pg.wait_for_timeout(200)
    pg.click("#meBtn"); pg.wait_for_timeout(300)
    pg.click("#acct [data-io]"); pg.wait_for_timeout(400)
    ck(pg.evaluate("document.getElementById('ioD').open && !document.getElementById('acct').open"), "我的帳號裡也能打開")
    pg.click("#ioD [data-help]"); pg.wait_for_timeout(400)
    ck(pg.locator("#h-iocols tr").count() == 17 and "場數" not in pg.inner_text("#h-iocols"), "說明裡的欄位表 17 欄（沒有場數、BGG編號）", pg.locator("#h-iocols tr").count())
    pg.context.close()

    # 版面：375–430 寬沒有東西超出畫面
    for w in (375, 390, 402, 430):
        pg = page(br, width=w, flags="window.__SEED=1;window.__CUSTOM=1", errors=errs)
        sign_in(pg, url, "home")
        pg.click("#addBtn"); pg.wait_for_timeout(500)
        if w == 390:
            pg.screenshot(path="/tmp/io-add-390.png")
        over = pg.evaluate("""() => { const d = document.getElementById('add'), W = d.clientWidth; return [...d.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).map(e => e.tagName + '.' + e.className).slice(0, 5); }""")
        ck(not over, f"{w} 寬：新增遊戲視窗沒有超出畫面", over)
        pg.click("#addIo"); pg.wait_for_timeout(500)
        if w == 390:
            pg.screenshot(path="/tmp/io-open-390.png")
        paste_check(pg, mix + "\n" + "\n".join(",".join([r.get(c, "") for c in ["遊戲名稱", "你玩過這款嗎", "我的評分"]]) for r in bad[:3]))
        over = pg.evaluate("""() => { const d = document.getElementById('ioD'), W = d.clientWidth; return [...d.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 1 || r.left < -1); }).map(e => e.tagName + '.' + e.className).slice(0, 5); }""")
        ck(not over, f"{w} 寬：匯入結果沒有超出畫面", over)
        ck(pg.evaluate("document.querySelector('#ioD .db').scrollWidth <= document.querySelector('#ioD .db').clientWidth"), f"{w} 寬：沒有左右滑")
        if w == 390:
            pg.screenshot(path="/tmp/io-390.png")
            paste_check(pg, tsv(HEAD, full))
            pg.locator("#io-res").screenshot(path="/tmp/io-res-390.png")
        pg.context.close()

    sys.exit(ck.done(errs))
