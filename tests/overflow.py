"""檢查每個分頁在常見手機寬度下，有沒有東西超出畫面、或多出可以左右滑的區塊：python3 tests/overflow.py"""
import json, sys
from playwright.sync_api import sync_playwright
from helpers import server, launch, page, sign_in, Check, fan_out

WIDTHS = [360, 375, 390, 402, 430]
VIEWS = ["home", "all", "played", "wantplay", "again", "meet", "owned", "wish", "places", "friends", "fs/u-amy", "tools", "tier"]
SCAN = """(sel => { const W = document.documentElement.clientWidth, name = e => e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList].join('.');
  const out = [], tracks = [];
  for (const e of document.querySelectorAll(sel)) {
    const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    if (r.width && c.position !== 'fixed' && (r.right > W + 0.5 || r.left < -0.5)) out.push(name(e) + ' ' + Math.round(r.left) + '~' + Math.round(r.right));
    if ((c.overflowX === 'auto' || c.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 1) tracks.push(name(e) + ' ' + e.scrollWidth + '/' + e.clientWidth);
  }
  return {page: document.documentElement.scrollWidth - W, out: out.slice(0, 8), tracks}; })"""

TOASTS = [("「郎中闖江湖」已存，也記進聚會了", "看聚會", 2), ("已刪除這場聚會", "復原", 1), ("已刪除「郎中闖江湖」", "復原", 1), ("「郎中闖江湖」4.5 分，已存到雲端", "復原", 2),
          ("照評分排好 124 款", "復原", 1), ("刪掉了「沒有名字」，裡面的遊戲移回還沒排", "復原", 2), ("已刪除「" + "很長的遊戲名字" * 5 + "Twilight Imperium: Prophecy of Kings」", "復原", 5), ("已經送給 小美、阿肯", "", 1)]
TOAST = """([host, msg, act]) => { const t = document.querySelector('#toast'), m = document.querySelector('#tmsg'), b = document.querySelector('#tact'), d = host && document.querySelector(host), was = t.parentElement;
  if (d) { d.showModal(); d.appendChild(t); }
  t.style.transition = 'none'; m.textContent = msg; b.textContent = act; b.hidden = !act; t.classList.add('on');
  const T = t.getBoundingClientRect(), M = m.getBoundingClientRect(), B = b.getBoundingClientRect(), W = document.documentElement.clientWidth, R = document.createRange(); R.selectNodeContents(m);
  const lines = new Set([...R.getClientRects()].map(r => Math.round(r.top))).size;
  const out = {in: !act || (B.right <= T.right - 4 && B.left >= M.right && B.height >= 40 && B.width >= 44), fit: T.left >= 12 && T.right <= W - 12 && T.bottom <= innerHeight && Math.abs(T.left + T.right - W) < 2, lines, box: [T.left, T.right, M.right, B.left, B.right].map(Math.round)};
  t.classList.remove('on'); t.style.transition = ''; if (d) { was.appendChild(t); d.close(); } return out; }"""

if not sys.argv[1:]:
    sys.exit(fan_out(__file__, [[str(w)] for w in WIDTHS]))   # 沒指定寬度就每個寬度同時跑
ck, errs = Check(), []
with server() as url, sync_playwright() as p:
    br = launch(p)
    for w in map(int, sys.argv[1:]):
        pg = page(br, width=w, flags="window.__SEED=1;window.__MANYREV=1;window.__FSHELF=1;window.__BGA=1;window.__MEET=1", errors=errs)
        sign_in(pg, url)
        pg.evaluate("document.querySelector('#tabs a b') && (document.querySelector('#tabs a b').textContent = '124')")  # 「全部」顯示三位數時也要放得下
        for v in VIEWS:
            pg.evaluate(f"location.hash='{v}'"); pg.wait_for_timeout(300)
            if v == "places":   # 地點的遊戲清單預設收起：全部展開再檢查
                pg.evaluate("document.querySelectorAll('[data-pgt][aria-expanded=false]').forEach(b => b.click())"); pg.wait_for_timeout(200)
            r = pg.evaluate(SCAN + "('body *')")
            ck(r["page"] <= 0 and not r["out"] and not r["tracks"], f"{w} {v}", "" if r["page"] <= 0 and not r["out"] and not r["tracks"] else r)
        # 逛遊戲：上方多一顆按鈕、清單、篩選視窗（篩選後的標籤）
        pg.evaluate("location.hash='browse'"); pg.wait_for_timeout(1500)
        r = pg.evaluate(SCAN + "('body *')")
        ck(r["page"] <= 0 and not r["out"] and not r["tracks"], f"{w} 逛遊戲", "" if r["page"] <= 0 and not r["out"] and not r["tracks"] else r)
        pg.click("#fltBtn"); pg.wait_for_timeout(200)
        for sel in ["[data-fp='4']", "[data-ftm='l']", "[data-fw='mh']", "[data-fy='a']", "[data-fc] >> nth=0", "[data-fm] >> nth=0"]: pg.click("#fltBody " + sel)
        r = pg.evaluate(SCAN + "('#flt *')")
        ck(not r["out"] and not r["tracks"], f"{w} 逛遊戲篩選", "" if not r["out"] and not r["tracks"] else r)
        pg.click("#fltGo"); pg.wait_for_timeout(300)
        r = pg.evaluate(SCAN + "('body *')")
        ck(r["page"] <= 0 and not r["out"] and not r["tracks"], f"{w} 逛遊戲（篩選後）", "" if r["page"] <= 0 and not r["out"] and not r["tracks"] else r)
        pg.evaluate("localStorage.removeItem('brF')")
        # 下面跳出來的提示：按鈕要留在框裡，框不能超出畫面，短的不該換成好幾行
        for host in ["", "#ed", "#ptD"]:
            for msg, act, most in TOASTS:
                r = pg.evaluate(TOAST, [host, msg, act])
                ck(r["in"] and r["fit"] and r["lines"] <= most, f"{w} 提示{'（' + host + '）' if host else ''}：{msg[:12]}", r)
        # 計分板：設定、計分中（長名字、大分數）、數字鍵、結束
        pg.evaluate("location.hash='tools'"); pg.wait_for_timeout(300)
        pg.click("[data-tool='sc']"); pg.wait_for_timeout(200)
        for n in ["超級長的名字十二個字哈哈", "小明", "阿肯", "小美", "測試者", "小華"]:
            pg.fill("#scI", n); pg.press("#scI", "Enter")
        pg.fill("#scPick .gpq", "terraforming"); pg.wait_for_timeout(1200)
        r = pg.evaluate(SCAN + "('#tSC *')")
        ck(r["page"] <= 0 and not r["out"] and not r["tracks"], f"{w} 計分板搜尋遊戲", "" if r["page"] <= 0 and not r["out"] and not r["tracks"] else r)
        pg.click("#scPick .gpr [data-gpk] >> nth=0"); pg.click("#scNames [data-spcol='0']")
        r = pg.evaluate(SCAN + "('#tSC *')")
        ck(r["page"] <= 0 and not r["out"] and not r["tracks"], f"{w} 計分板設定", "" if r["page"] <= 0 and not r["out"] and not r["tracks"] else r)
        pg.click("#scGo"); pg.wait_for_timeout(300)
        keys = lambda ks: [pg.click(f"#kp [data-kpn='{k}']") for k in ks]
        pg.click(".scp[data-i='0'] [data-sccol]")
        r = pg.evaluate(SCAN + "('#kp *')")
        ck(not r["out"] and not r["tracks"], f"{w} 選顏色", "" if not r["out"] and not r["tracks"] else r)
        pg.click("#kp [data-kpx]")
        pg.click(".scp[data-i='0'] .scv")
        keys(["neg"] + list("999999") + ["+"] + list("999999") + ["×", "neg"] + list("999999"))
        r = pg.evaluate(SCAN + "('#kp *')")
        ck(not r["out"] and not r["tracks"], f"{w} 計算機（很長的算式）", "" if not r["out"] and not r["tracks"] else r)
        keys(["c", "neg"] + list("999999")); pg.click("#kpOk"); pg.wait_for_timeout(100)
        pg.click(".scp[data-i='1'] [data-scm='c']"); pg.click(".scp[data-i='1'] [data-scadd]")
        pg.evaluate("document.querySelectorAll('#kp [data-itp]').forEach(b => b.click())")
        pg.fill("#itN", "超級長的項目名稱二十個字哈哈哈哈哈哈哈哈哈")
        r = pg.evaluate(SCAN + "('#kp *')")
        ck(not r["out"] and not r["tracks"], f"{w} 加項目", "" if not r["out"] and not r["tracks"] else r)
        pg.click("#itOk"); pg.wait_for_timeout(100); keys(list("999999")); pg.click("#kp [data-kpx]")
        pg.click(".scp[data-i='1'] .sci li:not(.sciadd) >> nth=-1 >> .sciv"); pg.click("#kpAdd"); pg.fill("#itN", "金錢二"); pg.click("#itOk"); pg.wait_for_timeout(100)
        r = pg.evaluate(SCAN + "('#kp *')")
        ck(not r["out"] and not r["tracks"], f"{w} 項目的計算機", "" if not r["out"] and not r["tracks"] else r)
        keys(["neg"] + list("99999")); pg.click("#kpOk"); pg.wait_for_timeout(100)
        pg.click(".scp[data-i='2'] [data-scx]"); pg.select_option(".scp[data-i='2'] [data-scrk]", "6")
        pg.click("#scPl"); pg.wait_for_timeout(200); pg.fill("#plI", "超級長的名字十二個字哈哈哈"); pg.click("#kp [data-plx='0']")
        r = pg.evaluate(SCAN + "('#kp *')")
        ck(not r["out"] and not r["tracks"], f"{w} 加人・拿掉人", "" if not r["out"] and not r["tracks"] else r)
        pg.click("#kp [data-kpx]"); pg.wait_for_timeout(100)
        r = pg.evaluate(SCAN + "('#scD *')")
        ck(not r["out"] and not r["tracks"], f"{w} 計分中", "" if not r["out"] and not r["tracks"] else r)
        pg.click("#scEnd"); pg.wait_for_timeout(200)
        r = pg.evaluate(SCAN + "('#scD *')")
        ck(not r["out"] and not r["tracks"], f"{w} 計分結果", "" if not r["out"] and not r["tracks"] else r)
        pg.click("#scD [data-close]"); pg.wait_for_timeout(200)
        pg.evaluate("location.hash='all'"); pg.wait_for_timeout(300)
        pg.click("#grid [data-open='terraforming-mars']"); pg.wait_for_timeout(500)
        r = pg.evaluate(SCAN + "('#ed *')")
        ck(not r["out"] and not r["tracks"], f"{w} 遊戲頁", "" if not r["out"] and not r["tracks"] else r)
        pg.context.close()
        # 管理者整理手動新增的遊戲：我的帳號、清單（待整理／已連到 BGG）、連到 BGG 的搜尋和確認、遊戲頁的按鈕
        pg = page(br, width=w, flags="window.__SEED=1;window.__CUSTOM=1;window.__SHOPS=1", errors=errs)
        pg.context.add_init_script("window.BGB_MOCK.admins = ['u-me']; window.BGB_MOCK._store['reviews/codenames__u-ken'].shops.push({n: '超級長的桌遊店名字台北信義區分店二樓靠窗那一家BoardGameCafe', c: 1})")
        pg.context.add_init_script("window.BGB_MOCK._store['config/gplaces'] = {key: 'AIzaSyTestKey1234567890abcdefghijklmn'}")
        pg.context.route("https://places.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="application/json", headers={"Access-Control-Allow-Origin": "*"}, body=json.dumps({"places": [
            {"displayName": {"text": "超級長的桌遊店名字台北信義區分店二樓靠窗那一家BoardGameCafe"}, "formattedAddress": "110台灣台北市信義區松仁路一百二十三巷四十五弄六十七號八樓之九", "googleMapsUri": "https://maps.google.com/?cid=1", "nationalPhoneNumber": "02 2345 6789"}]}, ensure_ascii=False)))
        sign_in(pg, url)
        pg.click("#meBtn"); pg.wait_for_timeout(1200)
        scan = lambda sel, nm: (lambda r: ck(not r["out"] and not r["tracks"], f"{w} {nm}", "" if not r["out"] and not r["tracks"] else r))(pg.evaluate(SCAN + f"('{sel}')"))
        scan("#acct *", "我的帳號（管理者）")
        pg.click("#cg-open"); pg.wait_for_timeout(800)
        scan("#cgD *", "手動新增的遊戲清單")
        pg.click("[data-cglk='c-mgotfive']"); pg.wait_for_timeout(600)
        scan("#lkD *", "連到 BGG 搜尋")
        pg.click("#lk-res [data-lkb='453526']"); pg.wait_for_timeout(600)
        scan("#lkD *", "連到 BGG 確認")
        pg.click("#lk-ok"); pg.wait_for_timeout(600)
        pg.click("[data-cgtab='done']"); pg.wait_for_timeout(300)
        scan("#cgD *", "已連到 BGG 清單")
        pg.click("[data-cgtab='todo']"); pg.wait_for_timeout(200); pg.click("[data-cgno='c-nfamily']"); pg.wait_for_timeout(400)
        pg.click("[data-cgtab='none']"); pg.wait_for_timeout(200)
        scan("#cgD *", "BGG 上找不到清單")
        pg.click("[data-cglk='c-nfamily']"); pg.wait_for_timeout(600)
        scan("#lkD *", "連到 BGG 搜尋沒結果（Google、真的找不到）")
        pg.click("#lkD [data-close]"); pg.wait_for_timeout(200)
        pg.click("[data-cgsm='c-nfamily']:not([data-to])"); pg.wait_for_timeout(500)
        scan("#lkD *", "跟別款是同一款：選哪一款")
        pg.click("#sm-res [data-smpick='c-mgotfive']"); pg.wait_for_timeout(400)
        scan("#lkD *", "合成一款確認")
        pg.click("#lk-ok"); pg.wait_for_timeout(600)
        pg.click("[data-cgtab='done']"); pg.wait_for_timeout(200)
        scan("#cgD *", "已整理（連到 BGG＋合到別款）")
        pg.click("#cgL [data-game='c-mgotfive']"); pg.wait_for_timeout(600)
        scan("#ed *", "連到 BGG 的遊戲頁")
        pg.evaluate("document.querySelectorAll('dialog[open]').forEach(d => d.close())"); pg.wait_for_timeout(200)
        # 管理者整理桌遊店：地點頁的「整理」、整理視窗（很長的店名）、合併後的寫法清單、整理過的店名
        pg.evaluate("location.hash='places'"); pg.wait_for_timeout(500)
        scan("body *", "地點（管理者，有整理按鈕）")
        pg.click("[data-pf='me']"); pg.wait_for_timeout(300)
        pg.evaluate("document.querySelectorAll('[data-pgt][aria-expanded=false]').forEach(b => b.click())"); pg.wait_for_timeout(200)
        scan("body *", "地點（個人，展開）")
        pg.click("[data-pf='shop']"); pg.wait_for_timeout(300)
        pg.click(".pc:has(h3:text-is('卡卡城')) [data-ped]"); pg.wait_for_timeout(300)
        scan("#plD *", "整理桌遊店")
        pg.fill("#plI-map", "https://www.google.com/maps/place/%E5%8D%A1%E5%8D%A1%E5%9F%8E/@25.0339639,121.5644722,17z/data=!3m1!4b1!4m6!3m5!1s0x3442abb6da9c9e1f:0x1206bcf082fd10a6")
        pg.fill("#plI-addr", "台北市大安區復興南路一段一百二十三巷四十五弄六十七號八樓之九"); pg.fill("#plI-hours", "週一至週五 14:00–23:00（最後入場 22:00）週末與國定假日 12:00–24:00"); pg.fill("#plI-fee", "平日 100 元／人，假日 150 元／人，計時 50 元／小時，包場另計 VeryLongEnglishWordWithoutSpaces"); pg.fill("#plI-tel", "(02) 2345-6789 #123")
        pg.click("#plIs"); pg.wait_for_timeout(400)
        scan("#plD *", "整理桌遊店（填了店家資訊）")
        pg.click("#plG"); pg.wait_for_timeout(500)
        scan("#plD *", "整理桌遊店（Google 帶入的搜尋結果）")
        pg.click("#plD [data-close]"); pg.wait_for_timeout(200)
        scan("body *", "地點（有店家資訊的卡片）")
        pg.click(".pc:has(h3:text-is('卡卡城')) [data-ped]"); pg.wait_for_timeout(300)
        pg.click("#plB [data-plmg='shop|卡卡城桌遊']"); pg.click("#plB [data-plmg='shop|卡卡城桌遊']"); pg.wait_for_timeout(400)
        scan("#plD *", "整理桌遊店（合併後）")
        pg.click("#plD [data-close]"); pg.wait_for_timeout(200)
        pg.click(".pc h3:has-text('超級長的桌遊店名字') >> xpath=ancestor::header//button[@data-ped]"); pg.wait_for_timeout(300)
        pg.click("#plB [data-plhd]"); pg.click("#plB [data-plhd]"); pg.wait_for_timeout(400)
        pg.click("[data-plist]"); pg.wait_for_timeout(300)
        scan("#plD *", "整理過的店名")
        pg.context.close()
    br.close()
sys.exit(ck.done(errs))
