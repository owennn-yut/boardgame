"""還沒記完的計分：先保存、同時記好幾場、換手機接著記、以前只有一場的搬過來。
用法：scmulti.py（全部，分段同時跑）或 scmulti.py multi cloud old 375 390…；環境變數 SHOTS=資料夾 會存截圖"""
import json, os, sys
from playwright.sync_api import sync_playwright
from helpers import SCORES, server, launch, page, sign_in, Check, fan_out

ck, errs, SHOTS = Check(), [], os.environ.get("SHOTS")
FL = "window.__SEED=1"
OVER = """sel => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > W + 0.5 || r.left < -0.5); }).map(e => e.tagName + '#' + e.id + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().right)); }"""


def board(pg):
    pg.evaluate("location.hash='tools'"); pg.wait_for_timeout(300); pg.click("[data-tool='sc']"); pg.wait_for_timeout(100)
    while pg.locator("#scNames [data-spx]").count(): pg.click("#scNames [data-spx] >> nth=0")


def names(pg, *L):
    while pg.locator("#scNames [data-spx]").count(): pg.click("#scNames [data-spx] >> nth=0")
    for n in L: pg.fill("#scI", n); pg.press("#scI", "Enter")


def start(pg, q, gid):
    if q: pg.fill("#scPick .gpq", q); pg.wait_for_timeout(150); pg.click(f"#scPick [data-gpk='{gid}']"); pg.wait_for_timeout(100)
    pg.click("#scGo"); pg.wait_for_timeout(300)


def pts(pg, *L):
    for i, x in enumerate(L):
        pg.click(f".scp[data-i='{i}'] .scv"); [pg.click(f"#kp [data-kpn='{d}']") for d in str(x)]; pg.click("#kpOk")


vals = lambda pg: pg.locator("#scB .scv").all_inner_texts()
title = lambda pg: pg.inner_text("#scT")
cards = lambda pg: pg.locator("#scNow .scnow b").all_inner_texts()
toast = lambda pg: pg.inner_text("#tmsg")
cloud = lambda pg: {k.split("/")[-1]: json.loads(v["j"]) for k, v in pg.evaluate("window.BGB_MOCK._store").items() if k.startswith("users/u-me/games/__n")}
game = lambda pg, i: pg.evaluate(f"window.BGB_MOCK.get('users','u-me','games','{i}')")


def part_multi(br, url):
    pg = page(br, 390, flags=FL, errors=errs); sign_in(pg, url); pg.set_default_timeout(6000); board(pg)
    ck(pg.inner_text("#scNow") == "" and pg.inner_text("#scGo") == "開始計分", "沒有計分時不列")
    names(pg, "測試者", "小美", "阿肯"); start(pg, "天文", "orloj"); pts(pg, 15, 20)
    ck(pg.locator("#scB .sctb").count() == 0 and pg.locator("#scHold").is_visible(), "只有一場：不列別場，下面有「先保存」")
    pg.click("#scHold"); pg.wait_for_timeout(300)
    ck(not pg.evaluate("document.getElementById('scD').open") and "已保存" in toast(pg) and cards(pg) == ["天文鐘・計分中"] and "3 人：測試者、小美、阿肯" in pg.inner_text("#scNow") and "領先：小美 20" in pg.inner_text("#scNow") and "今天" in pg.inner_text("#scNow"),
       "先保存：收起來，列在「還沒記完的計分」", pg.inner_text("#scNow").replace("\n", " "))
    ck(len(cloud(pg)) == 1 and list(cloud(pg).values())[0]["s"] == [15, 20, 0], "按先保存就存到帳號", cloud(pg))
    ck(pg.inner_text("#scGo") == "開始新的一場" and pg.locator("#scPick .gpq").count() == 1, "可以直接開始新的一場，遊戲重新選")
    # 第二場：不同人
    names(pg, "甲", "乙"); start(pg, "璀璨", "splendor"); pts(pg, 7)
    ck(pg.locator("#scB [data-scto] b").all_inner_texts() == ["天文鐘", "璀璨寶石"] and pg.get_attribute("#scB [data-scto] >> nth=1", "aria-pressed") == "true" and vals(pg) == ["7", "0"], "第二場直接開始，最上面列出兩場", pg.locator("#scB [data-scto]").all_inner_texts())
    pg.click("#scB [data-scto] >> nth=0"); pg.wait_for_timeout(200)
    ck("天文鐘" in title(pg) and vals(pg) == ["15", "20", "0"], "點一下換到另一場，各記各的", (title(pg), vals(pg)))
    pts(pg, 30); pg.click("#scUndo"); ck(vals(pg) == ["15", "20", "0"], "復原只退這一場", vals(pg))
    # 在第一場加人：現在的名單是第二場的，不要被換掉
    pg.click("#scPl"); pg.fill("#plI", "晚到的"); pg.press("#plI", "Enter"); pg.click("#kp [data-kpx]")
    ck(pg.evaluate("JSON.parse(localStorage.getItem('spNames'))") == ["甲", "乙"] and len(vals(pg)) == 4, "在舊的那場加人，不會動到現在的名單")
    pg.click("#scB [data-scto] >> nth=1"); pg.wait_for_timeout(200); ck(vals(pg) == ["7", "0"], "換回來，分數沒變", vals(pg))
    # 結束並存好一場，另一場還在
    pg.click("#scEnd"); pg.wait_for_timeout(200); ck(pg.locator("#scB [data-scto]").count() == 2, "結束畫面也能換到還沒記完的那場")
    pg.click("#scB [data-scto] >> nth=0"); pg.wait_for_timeout(200); ck("天文鐘" in title(pg) and pg.locator("#scB [data-scto]").count() == 0, "換回去記；已經結束的不再列在上面")
    pg.click("#scD [data-close]"); pg.wait_for_timeout(300)
    ck(cards(pg) == ["璀璨寶石・已結束", "天文鐘・計分中"], "幫手列出兩場，新開始的在上面", cards(pg))
    pg.fill("#scPick .gpq", "機密"); pg.wait_for_timeout(150); pg.click("#scPick [data-gpk='codenames']")
    pg.click("#scNow [data-scopen] >> nth=0"); pg.wait_for_timeout(200); pg.click("#scMeet"); pg.wait_for_timeout(400); pg.click("#ptOk"); pg.wait_for_timeout(500)
    ck(cards(pg) == ["天文鐘・計分中"] and len(cloud(pg)) == 1 and "計分：甲 7（贏）、乙 0" in json.dumps(game(pg, "splendor")["log"], ensure_ascii=False), "存進聚會只清掉那一場，另一場還在", (cards(pg), game(pg, "splendor")["log"]))
    ck("機密代號" in pg.inner_text("#scPick"), "正在選的下一場遊戲不會被清掉")
    pg.click("#scNow [data-scopen] >> nth=0"); pg.wait_for_timeout(200); pg.click("#scEnd"); pg.click("#scSave"); pg.wait_for_timeout(500); pg.click("#edF button[type=submit]"); pg.wait_for_timeout(500)
    ck(pg.inner_text("#scNow") == "" and cloud(pg) == {} and pg.evaluate(SCORES) == [] and game(pg, "orloj")["played"], "「只存這款遊戲」也一樣，全部記完就不列了")
    # 刪掉要按兩次
    start(pg, "", ""); pg.click("#scD [data-close]"); pg.wait_for_timeout(200); start(pg, "殖民", "terraforming-mars"); pg.click("#scD [data-close]"); pg.wait_for_timeout(200)
    pg.click("#scNow [data-scndel] >> nth=1"); ck(pg.inner_text("#scNow [data-scndel] >> nth=1") == "確定刪掉？" and len(cards(pg)) == 2, "刪掉要按兩次")
    pg.click("#scNow [data-scndel] >> nth=1"); pg.wait_for_timeout(200); ck(cards(pg) == ["殖民火星・計分中"] and len(cloud(pg)) == 1, "只刪掉那一場", cards(pg))
    # 很多場：最上面最多列 4 場，其他的回幫手看；最多 20 場
    for _ in range(5): start(pg, "", ""); pg.click("#scD [data-close]"); pg.wait_for_timeout(150)
    pg.click("#scNow [data-scopen] >> nth=5"); pg.wait_for_timeout(200)
    ck(pg.locator("#scB [data-scto]").count() == 4 and "看全部 6 場" in pg.inner_text("#scB .sctb") and "殖民火星" in pg.inner_text("#scB [data-scto][aria-pressed=true]"), "很多場時最多列 4 場，現在這場一定在", pg.inner_text("#scB .sctb").replace("\n", " "))
    pg.click("[data-scall]"); pg.wait_for_timeout(300); ck(not pg.evaluate("document.getElementById('scD').open") and len(cards(pg)) == 6, "「看全部」回到幫手")
    for _ in range(14): start(pg, "", ""); pg.click("#scD [data-close]"); pg.wait_for_timeout(60)
    pg.click("#scGo"); pg.wait_for_timeout(200); ck("最多同時 20 場" in toast(pg) and len(pg.evaluate(SCORES)) == 20 and not pg.evaluate("document.getElementById('scD').open"), "最多 20 場", toast(pg))
    pg.context.close()


def part_cloud(br, url):
    # 重新整理、換手機（這台裝置的資料清掉）、別台改了或存好了、換帳號
    pg = page(br, 390, flags=FL, errors=errs); sign_in(pg, url); pg.set_default_timeout(6000); board(pg)
    names(pg, "測試者", "小美"); start(pg, "天文", "orloj"); pts(pg, 15, 20); pg.click("#scD [data-close]"); pg.wait_for_timeout(200); start(pg, "璀璨", "splendor"); pts(pg, 3)
    pg.wait_for_timeout(2800); ck(len(cloud(pg)) == 2 and len([x for x in pg.evaluate(SCORES) if x["y"] == x["v"]]) == 2, "過一下子自動上傳，記下雲端確認過", [(x["v"], x["y"]) for x in pg.evaluate(SCORES)])
    pg.reload(); pg.wait_for_timeout(400); pg.click("#au-google"); pg.wait_for_timeout(900)
    ck(cards(pg) == ["璀璨寶石・計分中", "天文鐘・計分中"], "重新整理後兩場都在", cards(pg))
    pg.evaluate("Object.keys(localStorage).filter(k => k.startsWith('scNow:')).forEach(k => localStorage.removeItem(k))"); pg.reload(); pg.wait_for_timeout(400); pg.click("#au-google"); pg.wait_for_timeout(900)
    pg.click("#scNow [data-scopen] >> nth=1"); pg.wait_for_timeout(200); ck("天文鐘" in title(pg) and vals(pg) == ["15", "20"], "換手機（這台沒有資料）：從帳號帶出來接著記", vals(pg))
    sid = pg.evaluate(SCORES)[1]["id"]
    edit = """([id, s, dt]) => { const k = 'users/u-me/games/__n' + id, x = window.BGB_MOCK._store[k], o = JSON.parse(x.j); o.s = s; return window.BGB_MOCK.commit([{t:'set', p:k.split('/'), data:{j:JSON.stringify(o), upd:x.upd + dt}}]); }"""
    pg.click(".scp[data-i='0'] .scv"); pg.evaluate(edit, [sid, [99, 20], 5]); pg.wait_for_timeout(200)
    ck(vals(pg) == ["99", "20"] and not pg.locator("#kpW").is_visible(), "另一台手機接著記，這台正在看的也跟著變", vals(pg))
    pg.evaluate(edit, [sid, [1, 1], -50]); pg.wait_for_timeout(200); ck(vals(pg) == ["99", "20"], "比較舊的不會蓋掉", vals(pg))
    pts(pg, 50); pg.click("#scHold"); pg.wait_for_timeout(300); ck(cloud(pg)["__n" + sid]["s"] == [50, 20], "接著改的存回雲端", cloud(pg)["__n" + sid]["s"])
    pg.click("#scNow [data-scopen] >> nth=1"); pg.wait_for_timeout(200); pg.evaluate(f"window.BGB_MOCK.commit([{{t:'del', p:['users','u-me','games','__n{sid}']}}])"); pg.wait_for_timeout(300)
    ck(not pg.evaluate("document.getElementById('scD').open") and "別的裝置" in toast(pg) and cards(pg) == ["璀璨寶石・計分中"], "另一台已經存好或刪掉：這台也收起來", (toast(pg), cards(pg)))
    # 存不到雲端（離線、規則擋住）：分數留在這台，不會一直重送
    pg.evaluate("window.__n = []; window.BGB_MOCK._c = window.BGB_MOCK.commit; window.BGB_MOCK.commit = async ops => { window.__n.push(ops[0].p.join('/') + ' ' + JSON.stringify(ops[0].data).slice(0, 300)); throw Object.assign(new Error('perm'), {code:'unavailable'}); }; 0"); n0 = len(errs)
    pg.click("#scNow [data-scopen]"); pg.wait_for_timeout(200); pts(pg, 8); pg.click("#scHold"); pg.wait_for_timeout(200); pg.evaluate("window.BGB_MOCK.saveProfile('u-me', {name:'測試者', created:1, upd:2})"); pg.wait_for_timeout(2000)
    ck(len([x for x in pg.evaluate("window.__n") if "/__n" in x]) == 1 and pg.evaluate(SCORES)[0]["s"] == [8, 0], "存不到雲端：分數還在這台，同一份不會一直重送", pg.evaluate("window.__n")); del errs[n0:]
    pg.evaluate("window.BGB_MOCK.commit = window.BGB_MOCK._c; 0"); pg.reload(); pg.wait_for_timeout(400); pg.click("#au-google"); pg.wait_for_timeout(2600)
    ck([x["s"] for x in cloud(pg).values()] == [[8, 0]], "下次打開會補上傳", cloud(pg)); pg.context.close()
    # 同一台手機換帳號：看不到別人的，換回來還在
    pg = page(br, 390, flags="window.__UID='u-new'", errors=errs); pg.add_init_script("if (!localStorage.getItem('scNow:abcdef1')) localStorage.setItem('scNow:abcdef1', JSON.stringify({id:'abcdef1', o:'u-me', v:5, y:0, zh:'別人的', n:['某人'], s:[3], t:5}))")
    sign_in(pg, url); pg.evaluate("location.hash='tools'"); pg.wait_for_timeout(300); pg.click("[data-tool='sc']"); ck(pg.inner_text("#scNow") == "" and len(pg.evaluate(SCORES)) == 1, "同一台手機換帳號：看不到別人還沒記完的，也不會刪掉"); pg.context.close()


def part_old(br, url):
    # v177 以前記到一半的那一場（localStorage scoreNow）：更新後還在，三天前開始的存檔時用那天的日期
    pg = page(br, 390, flags=FL, errors=errs); pg.set_default_timeout(6000)
    pg.add_init_script("""if (!localStorage.getItem('moved')) { localStorage.setItem('moved', '1'); localStorage.setItem('scoreNow', JSON.stringify({gid:'barrage', zh:'強國爭壩', bid:0, cn:false, n:['測試者','小美'], s:[40, 55], h:[['=40'],['=55']], m:['s','s'], c:['金錢'], g:[[null, 3]],
      k:['#2f7de1','#e5483a'], x:[false,false], rk:[0,0], iv:[], u:[{i:0, b:0, hl:0}], low:false, t:Date.now() - 3 * 86400000, end:false})); }""")
    sign_in(pg, url); pg.evaluate("location.hash='tools'"); pg.wait_for_timeout(300); pg.click("[data-tool='sc']")
    day = pg.evaluate("new Date(Date.now() - 3 * 86400000).toLocaleDateString('sv')")
    ck(cards(pg) == ["強國爭壩・計分中"] and "領先：小美 55" in pg.inner_text("#scNow") and pg.evaluate("localStorage.getItem('scoreNow')") is None and len(pg.evaluate(SCORES)) == 1, "以前記到一半的那場搬過來了", pg.inner_text("#scNow").replace("\n", " "))
    pg.wait_for_timeout(2000); ck(len(cloud(pg)) == 1, "也存到帳號")
    pg.click("[data-scopen]"); pg.wait_for_timeout(200); ck(vals(pg) == ["40", "55"] and "開始" in pg.inner_text("#scInfo") and "小時" not in pg.inner_text("#scInfo"), "分數都在", (vals(pg), pg.inner_text("#scInfo")))
    pts(pg, 60); pg.click("#scEnd"); pg.wait_for_timeout(200); ck("開始計分那天的日期" in pg.inner_text("#scB"), "結果頁寫清楚會用哪天的日期")
    pg.click("#scMeet"); pg.wait_for_timeout(400); ck(pg.input_value("#ptDt") == day, "存進聚會用開始計分那天的日期", (pg.input_value("#ptDt"), day))
    pg.click("[data-ptcancel]"); pg.wait_for_timeout(200); pg.click("[data-scopen]"); pg.wait_for_timeout(200); pg.click("#scSave"); pg.wait_for_timeout(500); pg.click("#edF button[type=submit]"); pg.wait_for_timeout(500)
    L = game(pg, "barrage")["log"]; ck(any(x["d"] == day and "測試者 60（贏）" in x["m"] for x in L) and pg.evaluate(SCORES) == [], "只存這款遊戲也是那天", L)
    pg.context.close()


def part_width(br, url, w):
    pg = page(br, w, flags=FL, errors=errs); sign_in(pg, url); pg.set_default_timeout(6000); board(pg)
    def chk(t, sel="body *"): r = pg.evaluate(OVER, sel); ck(not r, f"{w} 寬：{t}沒有超出畫面", r or "")
    names(pg, "測試者", "小美", "阿肯"); start(pg, "工業", "brass-birmingham"); pts(pg, 120, 98, 131); pg.click("#scD [data-close]"); pg.wait_for_timeout(150)
    names(pg, "名字很長很長很長很長", "VeryLongName", "丙", "丁", "戊", "己"); start(pg, "璀璨", "splendor"); pts(pg, 15, 12); chk("計分畫面兩場", "#scD, #scD *")
    f = pg.evaluate("[...document.querySelectorAll('#scF button')].map(b => [b.offsetHeight, b.scrollWidth <= b.clientWidth + 1])"); ck(all(h <= 50 and ok for h, ok in f), f"{w} 寬：下面的按鈕都在一行", f)
    ck(pg.evaluate("getComputedStyle(document.querySelector('.sctb b')).whiteSpace") == "nowrap" and pg.locator("#scB [data-scto]").first.bounding_box()["height"] >= 44, f"{w} 寬：換場的按鈕夠大好按")
    if SHOTS: pg.evaluate("document.getElementById('scD').scrollTop = 0"); pg.wait_for_timeout(200); pg.screenshot(path=f"{SHOTS}/{w}-兩場.png")
    pg.click("#scHold"); pg.wait_for_timeout(400); chk("還沒記完的計分"); pg.evaluate("document.querySelector('#tSC').scrollIntoView()"); pg.wait_for_timeout(3200)
    if SHOTS: pg.screenshot(path=f"{SHOTS}/{w}-清單.png")
    pg.context.close()


PARTS = {"multi": part_multi, "cloud": part_cloud, "old": part_old, **{str(w): (lambda br, url, w=w: part_width(br, url, w)) for w in (360, 375, 390, 402, 430)}}
if not sys.argv[1:]:
    sys.exit(fan_out(__file__, [["multi"], ["cloud"], ["old"], ["360", "375", "390"], ["402", "430"]]))
with server() as url, sync_playwright() as p:
    br = launch(p)
    for k in sys.argv[1:]: PARTS[k](br, url)
    br.close()
sys.exit(ck.done(errs))
