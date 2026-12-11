"""檢查每個分頁在常見手機寬度下，有沒有東西超出畫面、或多出可以左右滑的區塊：python3 tests/overflow.py"""
import sys
from playwright.sync_api import sync_playwright
from helpers import server, launch, page, sign_in, Check

WIDTHS = [360, 375, 390, 402, 430]
VIEWS = ["home", "all", "played", "wantplay", "owned", "wish", "places", "friends", "tools"]
SCAN = """(sel => { const W = document.documentElement.clientWidth, name = e => e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + [...e.classList].join('.');
  const out = [], tracks = [];
  for (const e of document.querySelectorAll(sel)) {
    const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    if (r.width && c.position !== 'fixed' && (r.right > W + 0.5 || r.left < -0.5)) out.push(name(e) + ' ' + Math.round(r.left) + '~' + Math.round(r.right));
    if ((c.overflowX === 'auto' || c.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 1) tracks.push(name(e) + ' ' + e.scrollWidth + '/' + e.clientWidth);
  }
  return {page: document.documentElement.scrollWidth - W, out: out.slice(0, 8), tracks}; })"""

ck, errs = Check(), []
with server() as url, sync_playwright() as p:
    br = launch(p)
    for w in WIDTHS:
        pg = page(br, width=w, flags="window.__SEED=1;window.__MANYREV=1", errors=errs)
        sign_in(pg, url)
        pg.evaluate("document.querySelector('#tabs a b') && (document.querySelector('#tabs a b').textContent = '124')")  # 「全部」顯示三位數時也要放得下
        for v in VIEWS:
            pg.evaluate(f"location.hash='{v}'"); pg.wait_for_timeout(300)
            r = pg.evaluate(SCAN + "('body *')")
            ck(r["page"] <= 0 and not r["out"] and not r["tracks"], f"{w} {v}", "" if r["page"] <= 0 and not r["out"] and not r["tracks"] else r)
        pg.evaluate("location.hash='all'"); pg.wait_for_timeout(300)
        pg.click("#grid [data-open='terraforming-mars']"); pg.wait_for_timeout(500)
        r = pg.evaluate(SCAN + "('#ed *')")
        ck(not r["out"] and not r["tracks"], f"{w} 遊戲頁", "" if not r["out"] and not r["tracks"] else r)
        pg.context.close()
    br.close()
sys.exit(ck.done(errs))
