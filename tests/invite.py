"""計分完送給朋友（計分邀請 invites）的測試：python3 tests/invite.py（需要 Python 的 playwright）。
送的人：名單點朋友加入會對到帳號、自己打的名字在送出前選是哪位朋友（會記住）、送出的內容、已送過的不重送、沒選遊戲要先選、存進聚會帶帳號。
收的人：總覽列出邀請、加入我的紀錄（新的一場／那天已經記過就寫進那一場）、略過要按兩次，和 360–430 寬的版面。"""
import sys
from playwright.sync_api import sync_playwright
from helpers import server, launch, page, sign_in, Check, fan_out

ck, errs = Check(), []
STORE = "window.BGB_MOCK._store"
invs = lambda pg: pg.evaluate(f"Object.entries({STORE}).filter(([k]) => k.startsWith('invites/')).map(([k, v]) => ({{k, ...v}}))")
game = lambda pg, id: pg.evaluate(f"id => {STORE}['users/u-me/games/' + id] || null", id)
parts = lambda pg: pg.evaluate(f"Object.entries({STORE}).filter(([k]) => k.startsWith('users/u-me/games/__p')).map(([k, v]) => v)")
today = lambda pg: pg.evaluate("new Date().toLocaleDateString('sv')")
OVER = """sel => { const W = document.documentElement.clientWidth, L = [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).position !== 'fixed' && (r.right > W + 0.5 || r.left < -0.5); }).map(e => e.tagName + '#' + e.id + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().right));
  const T = [...document.querySelectorAll(sel)].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1).map(e => 'track ' + e.tagName + '#' + e.id + '.' + e.className);
  return [...L.slice(0, 5), ...T, ...(document.documentElement.scrollWidth > W ? ['page ' + document.documentElement.scrollWidth] : [])]; }"""


def keys(pg, ks):
    for k in ks:
        pg.click(f"#kp [data-kpn='{k}']")


def score(pg, i, v):
    pg.click(f".scp[data-i='{i}'] .scv"); keys(pg, v); pg.click("#kpOk"); pg.wait_for_timeout(80)


def setup(pg, names):
    """計分板：點朋友或打名字加入、選強國爭壩、簡易計分開始。"""
    pg.evaluate("location.hash='tools'"); pg.wait_for_timeout(300); pg.click("[data-tool='sc']"); pg.wait_for_timeout(200)
    for n in names:
        if pg.locator(f"#scSug [data-spa='{n}']").count():
            pg.click(f"#scSug [data-spa='{n}']")
        else:
            pg.fill("#scI", n); pg.press("#scI", "Enter")
    if pg.locator("#scPick .gpq").count():
        pg.fill("#scPick .gpq", "強國"); pg.wait_for_timeout(300); pg.click("#scPick [data-gpk='barrage']"); pg.wait_for_timeout(100)
    pg.click("[data-scmode='s']"); pg.click("#scGo"); pg.wait_for_timeout(300)


def part_send(br, url):
    pg = page(br, 390, errors=errs); sign_in(pg, url)
    pg.evaluate("location.hash='tools'"); pg.wait_for_timeout(300); pg.click("[data-tool='sc']"); pg.wait_for_timeout(200)
    ck(pg.get_attribute("#scSug [data-spa='小美']", "data-spu") == "u-amy", "名單上網站上的朋友帶著他的帳號")
    setup(pg, ["小美", "肯肯", "測試者"])
    ck(pg.evaluate("JSON.parse(localStorage.getItem('spUid') || '{}')").get("小美") == "u-amy", "從名單點朋友加入，記住是哪個帳號")
    score(pg, 0, "120"); score(pg, 1, "90"); score(pg, 2, "98")
    pg.click("#scEnd"); pg.wait_for_timeout(200)
    box = pg.inner_text(".scinv")
    ck("送給一起玩的朋友" in box and "小美 有在用桌遊吧" in box and "阿肯" not in box, "結束畫面：列出有在用桌遊吧的人（自己打的名字還沒對到）", box.replace("\n", " "))
    pg.click("#scInv"); pg.wait_for_timeout(200)
    rows = pg.eval_on_selector_all("#kp .ivl li span", "e => e.map(x => x.textContent)")
    ck(rows == ["小美", "肯肯"], "送給朋友：不列自己", rows)
    ck(pg.input_value("#kp [data-ivu='0']") == "u-amy" and pg.input_value("#kp [data-ivu='1']") == "-", "點名單加入的已經對好，自己打的是「不是網站上的人」")
    ck(pg.inner_text("#ivGo") == "送出（1 位）", "送出按鈕寫幾位", pg.inner_text("#ivGo"))
    pg.select_option("#kp [data-ivu='1']", "u-ken"); pg.wait_for_timeout(100)
    ck(pg.inner_text("#ivGo") == "送出（2 位）" and pg.evaluate("JSON.parse(localStorage.getItem('spUid'))['肯肯']") == "u-ken", "自己打的名字選了朋友：一起送，也記住了")
    pg.click("#ivGo"); pg.wait_for_timeout(500)
    L = sorted(invs(pg), key=lambda x: x["to"]); d = today(pg)
    ck(len(L) == 2 and [x["to"] for x in L] == ["u-amy", "u-ken"] and all(x["by"] == "u-me" and x["g"] == "barrage" and x["zh"] == "強國爭壩" and x["d"] == d for x in L), "每位朋友各一份邀請（誰送的、送給誰、哪天、哪款）", L)
    ck(L and L[0]["m"] == "計分：小美 120（贏）、測試者 98、阿肯 90", "分數用暱稱寫（自己打的名字換成朋友的暱稱）", L and L[0]["m"])
    ck(L and L[0]["who"] == [{"n": "測試者", "u": "u-me"}, {"n": "阿肯", "u": "u-ken"}] and L[1]["who"] == [{"n": "測試者", "u": "u-me"}, {"n": "小美", "u": "u-amy"}], "一起玩的人：送的人加上其他人，不含收的人", [x["who"] for x in L])
    ck("已經送給 小美、阿肯" in pg.inner_text("#toast") and pg.is_hidden("#kpW"), "送出後說送給誰、面板收起")
    box = pg.inner_text(".scinv")
    ck("已送給 小美、阿肯" in box and "送給其他朋友" in box, "結束畫面寫已送給誰", box.replace("\n", " "))
    pg.click("#scInv"); pg.wait_for_timeout(200)
    ck(pg.locator("#kp [data-ivu]").count() == 0 and "已送給 小美" in pg.inner_text("#kp .ivl") and pg.is_disabled("#ivGo"), "已經送過的人不會再送一次")
    pg.click("#kp [data-kpx]"); pg.wait_for_timeout(100)
    # 沒選遊戲不能送
    pg.click("#scB [data-gpx]"); pg.wait_for_timeout(100); pg.click("#scInv"); pg.wait_for_timeout(200)
    ck("先選這場玩的是哪一款遊戲" in pg.inner_text("#toast") and pg.is_hidden("#kpW"), "沒選遊戲：先選遊戲才能送")
    pg.fill("#scB .gpq", "強國"); pg.wait_for_timeout(300); pg.click("#scB [data-gpk='barrage']"); pg.wait_for_timeout(100)
    # 存進聚會：跟誰玩用對到的帳號
    pg.click("#scMeet"); pg.wait_for_timeout(500)
    on = pg.eval_on_selector_all("#ptWl [aria-pressed='true']", "e => e.map(x => x.lastChild.textContent)")
    ck(sorted(on) == sorted(["小美", "阿肯"]), "存進聚會：自己打的「肯肯」帶成網站上的阿肯", on)
    pg.click("[data-ptcancel]"); pg.wait_for_timeout(200)
    # 下次同一個名字記得是誰
    pg.click("[data-scopen]"); pg.wait_for_timeout(200); pg.click("#scDone"); pg.click("#scDone"); pg.wait_for_timeout(200)
    setup(pg, []); pg.click("#scEnd"); pg.wait_for_timeout(200)
    ck("小美、阿肯 有在用桌遊吧" in pg.inner_text(".scinv"), "下次計分，同一個名字記得是哪位朋友", pg.inner_text(".scinv").replace("\n", " "))
    pg.click("#scInv"); pg.select_option("#kp [data-ivu='1']", "-"); pg.wait_for_timeout(100)
    ck(pg.evaluate("JSON.parse(localStorage.getItem('spUid'))['肯肯']") == "-" and pg.inner_text("#ivGo") == "送出（1 位）", "改成「不是網站上的人」就不送，也記住")
    pg.context.close()


def accept(pg):
    pg.click("[data-ivok]"); pg.wait_for_timeout(500)


def part_recv(br, url):
    # ---- 新的一場 ----
    pg = page(br, 390, flags="window.__SEED=1;window.__MEET=1;window.__INV=1", errors=errs); sign_in(pg, url)
    t = pg.inner_text(".ivpn")
    ck("朋友送來的計分" in t and "小美" in t and "強國爭壩" in t and "小美 120（贏）" in t and "已經記過" not in t, "總覽最上面列出朋友送來的計分", t.replace("\n", " "))
    pg.click("[data-ivno]"); pg.wait_for_timeout(100)
    ck(pg.inner_text("[data-ivno]") == "確定略過？" and len(invs(pg)) == 1, "略過要按兩次")
    plays0 = len(game(pg, "barrage").get("log") or [])   # 一筆算一場
    accept(pg)
    yd = invs(pg)[0]["d"]
    on = pg.eval_on_selector_all("#ptWl [aria-pressed='true']", "e => e.map(x => x.lastChild.textContent)")
    ck(pg.inner_text("#ptT") == "記一場聚會" and pg.input_value("#ptDt") == yd, "加入我的紀錄：打開記一場聚會，日期是那天", pg.input_value("#ptDt"))
    ck(sorted(on) == sorted(["小美", "阿肯", "路人甲"]), "跟誰玩：送的人和其他一起玩的人（不含自己）", on)
    ck(pg.locator("#ptGl .ptg").count() == 1 and "強國爭壩" in pg.inner_text("#ptGl") and pg.input_value("#ptGl .lm") == "計分：小美 120（贏）、測試者 98、阿肯 90、路人甲 沒記到", "這款和分數帶進來", pg.input_value("#ptGl .lm") if pg.locator("#ptGl .lm").count() else "")
    pg.click("#ptOk"); pg.wait_for_timeout(700)
    g = game(pg, "barrage"); row = next((x for x in g["log"] if x.get("d") == yd), None)
    ck(row and row.get("m", "").startswith("計分：小美 120") and row.get("pt") and g["plays"] == plays0 + 1, "存好：多一場，分數在那一場的紀錄", row)
    P = [p for p in parts(pg) if p["d"] == yd]
    ck(P and sorted(w.get("u", w["n"]) for w in P[0]["who"]) == sorted(["u-amy", "u-ken", "路人甲"]), "聚會的跟誰玩：網站上的朋友記帳號", P and P[0]["who"])
    ck(not invs(pg) and pg.locator(".ivpn").count() == 0, "存好後邀請刪掉，總覽不再列出")
    pg.context.close()
    # ---- 那天已經記過這款：寫進那一場，不多算 ----
    pg = page(br, 390, flags="window.__SEED=1;window.__MEET=1;window.__INV=1;window.__INVD='2026-11-20'", errors=errs); sign_in(pg, url)
    ck("你這天已經記過這款" in pg.inner_text(".ivpn"), "那天已經記過這款：先提醒")
    g0 = game(pg, "barrage"); accept(pg)
    ck(pg.inner_text("#ptT") == "加進那天的聚會" and "分數直接寫進這場" in pg.inner_text(".ptjn") and pg.locator("#ptGl .ptg").count() >= 1, "打開那天那一場", pg.inner_text(".ptjn") if pg.locator(".ptjn").count() else "")
    memo = pg.eval_on_selector_all("#ptGl .lm", "e => e.map(x => x.value)")
    ck(any("小美 120" in m for m in memo) and sum(1 for x in pg.eval_on_selector_all("#ptGl .ptg b", "e => e.map(x => x.textContent)") if x == "強國爭壩") == 1, "分數接到同一款，不會多一項", memo)
    pg.click("#ptOk"); pg.wait_for_timeout(700)
    g = game(pg, "barrage"); rows = [x for x in g["log"] if x.get("d") == "2026-11-20"]
    ck(g["plays"] == len(g["log"]) == len(g0["log"]) and len(rows) == 1 and "小美 120" in rows[0].get("m", "") and rows[0].get("pt"), "場數不變，分數寫進那天那一筆", rows)
    ck(not invs(pg), "存好後邀請刪掉")
    pg.context.close()
    # ---- 略過 ----
    pg = page(br, 390, flags="window.__SEED=1;window.__INV=1", errors=errs); sign_in(pg, url)
    pg.click("[data-ivno]"); pg.click("[data-ivno]"); pg.wait_for_timeout(300)
    ck(not invs(pg) and pg.locator(".ivpn").count() == 0, "按兩次略過：邀請刪掉、不存任何東西")
    pg.context.close()
    # ---- 取消：邀請留著 ----
    pg = page(br, 390, flags="window.__SEED=1;window.__INV=1", errors=errs); sign_in(pg, url)
    accept(pg); pg.click("[data-ptcancel]"); pg.wait_for_timeout(300)
    ck(len(invs(pg)) == 1 and pg.locator(".ivpn").count() == 1 and not pg.evaluate("document.getElementById('ptD').open"), "按取消：邀請還在")
    pg.context.close()


def part_width(br, url, w):
    pg = page(br, w, flags="window.__SEED=1;window.__INV=1", errors=errs); sign_in(pg, url); pg.set_default_timeout(6000)
    pg.evaluate(f"""async () => {{ const s = {STORE}; s['invites/iv1'].m = '計分：名字很長很長的朋友 120（贏）、VeryLongEnglishName 98、阿肯 90\\n名字很長很長的朋友：金錢 8、建物 12、科技 30、水壩 22'; s['invites/iv1'].zh = '工業革命：伯明翰（豪華版）名字很長';
      s['profiles/u-long'] = {{name: '名字很長很長很長的朋友二十', created: 1, upd: 1}}; await window.BGB_MOCK.commit([]); }}"""); pg.wait_for_timeout(400)
    r = pg.evaluate(OVER, ".ivpn, .ivpn *"); ck(not r, f"{w} 寬：朋友送來的計分沒有超出畫面", r or "")
    setup(pg, ["名字很長很長很長的", "小美", "VeryLongName"]); pg.click("#scEnd"); pg.wait_for_timeout(200)
    r = pg.evaluate(OVER, "#scD *"); ck(not r, f"{w} 寬：結束畫面（送給朋友）沒有超出畫面", r or "")
    pg.click("#scInv"); pg.wait_for_timeout(200); pg.select_option("#kp [data-ivu='0']", "u-long"); pg.wait_for_timeout(100)
    r = pg.evaluate(OVER, "#kp, #kp *"); ck(not r, f"{w} 寬：選朋友的面板沒有超出畫面", r or "")
    small = pg.evaluate("[...document.querySelectorAll('#kp select')].filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).length")
    ck(not small, f"{w} 寬：選單的字夠大，iPhone 點了不會自動放大")
    pg.context.close()


PARTS = {"send": part_send, "recv": part_recv, **{str(w): (lambda br, url, w=w: part_width(br, url, w)) for w in (360, 375, 390, 402, 430)}}
if not sys.argv[1:]:
    sys.exit(fan_out(__file__, [["send"], ["recv"], ["360", "375", "390"], ["402", "430"]]))
with server() as url, sync_playwright() as p:
    br = launch(p)
    for k in sys.argv[1:]: PARTS[k](br, url)
    sys.exit(ck.done(errs))
