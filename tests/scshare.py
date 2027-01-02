"""計分板的計分項目大家共用（scitems）：朋友寫過的直接帶入，改了存成自己的，不動到別人的。"""
import sys
from playwright.sync_api import sync_playwright
from helpers import server, launch, page, sign_in, Check

SHOTS = sys.argv[1] if len(sys.argv) > 1 else ""
FL = "window.__SEED=1;window.__SCPUB=1"
get = lambda pg, *p: pg.evaluate("p => window.BGB_MOCK.get(...p)", list(p))
chips = lambda pg: pg.eval_on_selector_all("#scGrp .scgc span", "e => e.map(x => x.textContent)")
txt = lambda pg: pg.inner_text("#scGrp").replace("\n", " ")
mode = lambda pg: pg.get_attribute("[data-scmode='c']", "aria-pressed") == "true"


def board(pg):
    pg.evaluate("location.hash='tools'"); pg.wait_for_timeout(300); pg.click("[data-tool='sc']"); pg.wait_for_timeout(100)


def pick(pg, q, gid):
    if pg.locator("#scPick [data-gpx]").count(): pg.click("#scPick [data-gpx]")
    pg.fill("#scPick .gpq", q); pg.wait_for_timeout(150); pg.click(f"#scPick [data-gpk='{gid}']"); pg.wait_for_timeout(150)


def main():
    errs, ck = [], Check()
    with server() as url, sync_playwright() as p:
        br = launch(p)
        pg = page(br, 390, flags=FL, errors=errs); sign_in(pg, url); board(pg)
        ken0, amy0 = get(pg, "scitems", "u-ken"), get(pg, "scitems", "u-amy")
        # 帶入朋友寫的：兩個人都寫過就用最早寫的那份
        pick(pg, "璀璨", "splendor")
        ck(chips(pg) == ["發展卡", "貴族"] and "阿肯寫的" in txt(pg) and mode(pg), "沒計分過、朋友寫過：直接帶入最早寫的那份，計分方式換成複雜", txt(pg))
        ck("阿肯寫過" in pg.inner_text("#scMH"), "計分方式下面寫是誰寫的", pg.inner_text("#scMH"))
        if SHOTS: pg.locator("#scPick").scroll_into_view_if_needed(); pg.screenshot(path=SHOTS + "/a.png")
        ck((get(pg, "users", "u-me", "games", "__sc") or {}).get("g", {}).get("splendor") is None, "只是選了，還沒存成自己的")
        # 開始計分：每個人都有；沒改就結束，記成自己的但不再分享一份
        pg.fill("#scI", "甲"); pg.click("#scAdd"); pg.fill("#scI", "乙"); pg.click("#scAdd"); pg.click("#scGo"); pg.wait_for_timeout(300)
        ck(pg.eval_on_selector_all(".scp[data-i='1'] .scit", "e => e.map(x => x.textContent)") == ["發展卡", "貴族"], "開始計分：每個人都有朋友寫的項目")
        if SHOTS: pg.screenshot(path=SHOTS + "/b.png")
        pg.click("#scEnd"); pg.wait_for_timeout(100); pg.click("#scSave"); pg.wait_for_timeout(3000)
        d = get(pg, "users", "u-me", "games", "__sc")["g"]["splendor"]
        ck(d["c"] == ["發展卡", "貴族"] and d.get("f") == "u-ken", "計分完存成自己的，記下從誰帶入", d)
        ck(get(pg, "scitems", "u-me") is None, "沒改過的不用再分享一份")
        pg.click("#ed .df [data-close]"); pg.wait_for_timeout(300); pg.click("[data-scopen]"); pg.click("#scDone"); pg.click("#scDone"); pg.wait_for_timeout(200)
        pick(pg, "璀璨", "splendor"); ck("之前計分過" in txt(pg), "下次就是自己的", txt(pg))
        # 朋友後來改了，不會動到我的
        pg.evaluate("Object.assign(window.BGB_MOCK._store['scitems/u-ken'].g.splendor, {c:['全部改掉']}); window.BGB_MOCK.saveProfile('u-me', {name:'測試者', created:1, upd:2})"); pg.wait_for_timeout(200)
        ck(chips(pg) == ["發展卡", "貴族"], "朋友後來改了，不會動到我的", chips(pg))
        pg.evaluate("window.BGB_MOCK._store['scitems/u-ken'].g.splendor.c = ['發展卡','貴族']")

        # 改朋友寫的：存成自己的，朋友那份不動；改過的會分享
        pick(pg, "天文鐘", "orloj")
        ck(chips(pg) == ["鐘面", "使徒", "金幣"] and "小美寫的" in txt(pg), "另一款帶入小美寫的", txt(pg))
        pg.click("#scGrp [data-scge]"); pg.wait_for_timeout(100)
        ck("不會動到小美的" in pg.inner_text("#scGrp .scgf"), "編輯時說明改的是自己的", pg.inner_text("#scGrp .scgf"))
        if SHOTS: pg.locator("#scGrp").scroll_into_view_if_needed(); pg.screenshot(path=SHOTS + "/c.png")
        pg.fill("#scgI", "目標卡"); pg.click("#scgAdd"); pg.click("#scGrp [data-scgok]"); pg.wait_for_timeout(3000)
        me = get(pg, "scitems", "u-me")
        ck(chips(pg) == ["鐘面", "使徒", "金幣", "目標卡"] and "之前計分過" in txt(pg), "改完變成自己的", txt(pg))
        ck(me and list(me["g"]) == ["orloj"] and me["g"]["orloj"]["c"][-1] == "目標卡" and me["g"]["orloj"]["t"] > 1e12 and set(me) == {"g", "upd"}, "改過的分享給還沒寫過的朋友（只有項目名稱）", me)
        ck(get(pg, "scitems", "u-ken") == ken0 and get(pg, "scitems", "u-amy") == amy0, "朋友寫的沒有被動到")
        # 全部刪掉：不會又跑出朋友的，可以自己換回來
        pg.click("#scGrp [data-scge]")
        for _ in range(4): pg.click("#scGrp [data-scgx='0']")
        ck(pg.locator("#scGrp .scgl li").count() == 0, "編輯時全部刪掉就是空的，不會又跑出朋友的")
        pg.click("#scGrp [data-scgok]"); pg.wait_for_timeout(3000)
        ck("已清掉" in txt(pg) and not mode(pg) and get(pg, "scitems", "u-me")["g"] == {}, "清掉後照原本的方式，也不再分享", txt(pg))
        if SHOTS: pg.locator("#scGrp").scroll_into_view_if_needed(); pg.screenshot(path=SHOTS + "/d.png")
        pg.click("#scGrp [data-sclend]"); pg.wait_for_timeout(150)
        ck(chips(pg) == ["鐘面", "使徒", "金幣"] and mode(pg), "按「用小美寫的」換回來", txt(pg))
        # 遊戲頁的「計分」也會帶入；沒有人寫過的照原本的方式
        pick(pg, "機密", "codenames"); ck("還沒計分過" in txt(pg) and not mode(pg), "沒有人寫過的照原本的方式", txt(pg))

        # 已經有自己項目的（v176 以前寫的，沒有時間）：照舊用自己的，打開網站就自動分享
        pg = page(br, 390, flags=FL + ";localStorage.setItem('scCats', JSON.stringify({splendor:['我的分數'], 'c-nosave':['x']}))", errors=errs); sign_in(pg, url); pg.wait_for_timeout(4000)
        me = get(pg, "scitems", "u-me"); board(pg); pick(pg, "璀璨", "splendor")
        ck(chips(pg) == ["我的分數"], "已經有自己項目的照舊用自己的", chips(pg))
        ck(me and me["g"] == {"splendor": {"z": "", "c": ["我的分數"], "t": 0}}, "以前寫的打開網站就分享；還沒存進記錄的自己新增遊戲不分享", me)
        # 同一支手機換帳號：前一個人的不會變成別人分享的
        pg.evaluate("window.__UID='u-new'"); pg.evaluate("window.BGB_MOCK.signOut()"); pg.wait_for_timeout(300); pg.click("#au-google"); pg.wait_for_timeout(4000)
        ck(get(pg, "scitems", "u-new") is None and get(pg, "users", "u-new", "games", "__sc") is None, "同一支手機換帳號：前一個人的項目不會跟過去")
        board(pg); pick(pg, "璀璨", "splendor")
        ck(chips(pg) == ["我的分數"] and "測試者寫的" in txt(pg), "換成新朋友：帶入第一個人寫的", txt(pg))

        # 讀不到（規則還沒發布）：照原本的方式，不出錯
        pg = page(br, 390, flags=FL); sign_in(pg, url)
        pg.evaluate("window.BGB_MOCK.signOut()"); pg.wait_for_timeout(200)
        pg.evaluate("(() => { const M = window.BGB_MOCK, w = M.watchColl; M.watchColl = (n, cb, er) => n === 'scitems' ? (setTimeout(() => er(Object.assign(new Error('x'), {code:'permission-denied'})), 20), () => {}) : w(n, cb, er); })()")
        pg.click("#au-google"); pg.wait_for_timeout(900); board(pg); pick(pg, "璀璨", "splendor")
        ck("還沒計分過" in txt(pg) and not pg.locator("#errbar:visible").count(), "讀不到共用的項目時照原本的方式", txt(pg))

        # 版面：長名字、很多項目，375–430 都不會超出去
        for w in (375, 390, 402, 430):
            pg = page(br, w, flags=FL, errors=errs); sign_in(pg, url)
            pg.evaluate("Object.assign(window.BGB_MOCK._store['profiles/u-amy'], {name:'名字真的很長很長很長的小美同學二十字喔'}); window.BGB_MOCK._store['scitems/u-amy'].g.orloj.c = ['很長很長的計分項目名稱二十個字左右喔喔','使徒','金幣','a','b','c','d','e']; window.BGB_MOCK.saveProfile('u-me', {name:'測試者', created:1, upd:2})")
            board(pg); pick(pg, "天文鐘", "orloj"); over = []
            fit = lambda: pg.evaluate("[document.documentElement.scrollWidth - innerWidth, ...[...document.querySelectorAll('#scGrp *')].map(e => e.getBoundingClientRect().right - innerWidth)].reduce((a, b) => Math.max(a, b))")
            over.append(fit()); pg.click("#scGrp [data-scge]"); pg.wait_for_timeout(100); over.append(fit())
            for _ in range(8): pg.click("#scGrp [data-scgx='0']")
            pg.click("#scGrp [data-scgok]"); pg.wait_for_timeout(150); over.append(fit())
            ck(max(over) <= 0, f"{w} 寬沒有超出畫面", over)
        br.close()
    return ck.done(errs)


if __name__ == "__main__":
    sys.exit(main())
