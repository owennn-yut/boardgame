"""測試共用工具：開本機伺服器、開好注入假 Firebase 的手機頁面、收集錯誤。"""
import os, shutil, socket, struct, subprocess, sys, time, zlib
from contextlib import contextmanager
from pathlib import Path

TESTS = Path(__file__).resolve().parent
ROOT = TESTS.parent
MOCK = TESTS / "mock.js"
NET_NOISE = ("net::", "Failed to load resource")


def _free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@contextmanager
def server():
    """在 repo 根目錄開 http.server，回傳網址。"""
    port = _free_port()
    p = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1", "--directory", str(ROOT)],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        for _ in range(50):
            try:
                socket.create_connection(("127.0.0.1", port), 0.1).close()
                break
            except OSError:
                time.sleep(0.1)
        yield f"http://127.0.0.1:{port}/"
    finally:
        p.terminate()


def launch(p):
    """有設定 CHROME 或系統裝了 Chrome 就用它，否則用 Playwright 自己的 Chromium。"""
    exe = os.environ.get("CHROME") or shutil.which("google-chrome") or shutil.which("chromium")
    return p.chromium.launch(executable_path=exe) if exe else p.chromium.launch()


def _png(w=200, h=280, rgb=(150, 90, 60)):
    """產生一張單色 PNG，代替 BGG 封面（測試環境通常連不到 geekdo）。"""
    raw = b"".join(b"\x00" + bytes(rgb) * w for _ in range(h))
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b"")


COVER = _png()


# iPhone 點到字小於 16px 的輸入框會自動把整頁放大，之後就能左右滑（v175 使用者回報）；開過的每個輸入框和選單都檢查，太小就算頁面錯誤
SMALL = """(() => { const seen = new Set(), scan = () => { for (const e of document.querySelectorAll('input,select,textarea,[contenteditable]')) {
  if (/^(radio|checkbox|file|range|color|hidden|button|submit)$/.test(e.type)) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (!(f < 16)) continue;
  const n = (e.id ? '#' + e.id : e.tagName.toLowerCase() + '.' + e.className) + ' in #' + ((e.parentElement && e.parentElement.closest('[id]') || {}).id || '') + ' ' + f + 'px'; if (!seen.has(n)) { seen.add(n); console.error('輸入框字太小：' + n); } } };
  document.addEventListener('focusin', scan, true); setInterval(scan, 300); })()"""


def page(browser, width=390, height=844, flags="window.__SEED=1", errors=None):
    """開一個手機大小的分頁，先注入開關和假 Firebase。errors 會收到頁面錯誤。"""
    ctx = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=2, has_touch=True, is_mobile=width < 700)
    ctx.route("**/cf.geekdo-images.com/**", lambda r: r.fulfill(body=COVER, content_type="image/png", headers={"Access-Control-Allow-Origin": "*"}))
    ctx.route("**/fonts.googleapis.com/**", lambda r: r.abort())
    ctx.route("**/fonts.gstatic.com/**", lambda r: r.abort())
    ctx.route("**/accounts.google.com/**", lambda r: r.abort())
    if flags:
        ctx.add_init_script(flags)
    ctx.add_init_script(path=str(MOCK))
    if width < 700:
        ctx.add_init_script(SMALL)
    pg = ctx.new_page()
    if errors is not None:
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and not any(n in m.text for n in NET_NOISE) and errors.append("console: " + m.text))
    return pg


# 還沒存成紀錄的計分：這台裝置 localStorage「scNow:編號」，一場一份，新開始的在前面
SCORES = "Object.keys(localStorage).filter(k => k.startsWith('scNow:')).map(k => JSON.parse(localStorage.getItem(k))).sort((a, b) => b.t - a.t)"


def sign_in(pg, url, hash_=""):
    pg.goto(url + (("#" + hash_) if hash_ else ""))
    pg.wait_for_timeout(400)
    pg.click("#au-google")
    pg.wait_for_timeout(900)


def fan_out(script, groups):
    """把一支測試分成幾段同時跑：groups 是每一段要帶的參數。印出每一段的結果，全部通過回傳 0。"""
    ps = [subprocess.Popen([sys.executable, str(script), *g], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) for g in groups]
    code = 0
    for g, p in zip(groups, ps):
        out = p.communicate()[0]
        print(f"== {' '.join(g)}", out, sep="\n")
        code = code or p.returncode
    return code


class Check:
    """簡單的檢查清單：check(條件, 說明)，最後 done() 印結果並回傳結束碼。"""
    def __init__(self):
        self.fail = 0

    def __call__(self, ok, msg, detail=""):
        print(("PASS " if ok else "FAIL ") + msg + (f"  ({detail})" if detail != "" else ""))
        self.fail += 0 if ok else 1

    def done(self, errors=()):
        for e in errors:
            print("PAGE ERROR", e)
        n = self.fail + len(errors)
        print("全部通過" if not n else f"有 {n} 項沒過")
        return 1 if n else 0
