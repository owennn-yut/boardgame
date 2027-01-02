# 測試

用 Playwright 開手機大小的瀏覽器，搭配假的 Firebase（`mock.js`）測網站，不會碰到真的資料庫。

## 需要

- Python 3 和 Python 版 Playwright（`pip install playwright`）
- Chrome：有裝 Google Chrome 會自動用；也可以用環境變數 `CHROME` 指定路徑，或用 `playwright install chromium` 裝 Playwright 自己的 Chromium

## 執行

在 repo 根目錄：

```
python3 tests/smoke.py      # 主要功能：記錄遊戲、評分區間、每場紀錄、想玩和想再玩分開、評分低到高排序、心得排序與分頁、遊戲幫手（起始玩家、計分板、計分過的遊戲直接套用上次的項目）、排名圖、BGG 補資料排隊、管理者把手動新增的遊戲連到 BGG、搜不到時用 Google 找（貼連結、打編號、中文名記下來）、管理者整理桌遊店（改名、合併、不顯示）、逛遊戲（BGG 前 2000 名、篩選、點進去加進記錄）、書背一出現就是正確高度（遊戲庫晚到時不會突然長高）、BGA 帳號（填寫、朋友分頁、朋友書櫃頁、清除）、說明
python3 tests/meet.py       # 聚會紀錄：自動排成一場、補上跟誰玩、新增和編輯、拿掉遊戲還原、刪除和復原、玩伴、地點次數、遊戲頁、計分板存進聚會、360–430 寬的版面（分成幾段同時跑）
python3 tests/scshare.py    # 計分項目大家共用：帶入朋友寫的（最早寫的那份）、改了存成自己的、不動到別人的、自己寫的同步給朋友、清掉和換回來、換帳號、375–430 寬的版面
python3 tests/scmulti.py    # 還沒記完的計分：先保存、同時記好幾場互相切換、存好或刪掉只影響那一場、最多 20 場、重新整理和換手機接著記、別台改了跟著變、存不到雲端時留在這台、v177 以前只有一場的搬過來、360–430 寬的版面
python3 tests/io.py         # 從試算表匯入：入口、模板（欄位跟手動新增一樣）、貼上、選檔、格式和前後矛盾的檢查、地點、收藏、第一次玩、找不到和同名好幾款的遊戲、BGG 編號、自己新增、不匯入、寫進去、復原、再匯入不重複、375–430 寬的版面
python3 tests/overflow.py   # 360–430 寬的手機上，每個分頁（含聚會、遊戲頁、計分板、排名圖、逛遊戲和它的篩選）有沒有東西超出畫面或多出左右滑的區塊（每個寬度同時跑，只跑一個寬度：overflow.py 390）
```

每一項會印 PASS 或 FAIL，全部通過時結束碼是 0。腳本會自己在本機開伺服器，不用另外開。

## 檔案

- `mock.js`：假的 Firebase，在 app.js 之前注入。開關寫在檔案開頭（`__SEED`、`__MANYREV`、`__UID`、`__ADMIN`、`__FAIL`、`__FSHELF`、`__CUSTOM`、`__SHOPS`、`__BGA`、`__MEET`、`__SCPUB`），用 `window.BGB_MOCK.get(...)` 讀存進去的資料
- `helpers.py`：開伺服器、開好注入 mock 的分頁、模擬 BGG 封面、PASS/FAIL 清單
- 測試環境連不到 BGG 圖片和 Google 字型，封面會換成單色圖、字型用系統預設，所以截圖的字寬和真的手機可能差一點

## 寫新測試

複製 `smoke.py` 的開頭，用 `page(browser, width, flags)` 開分頁、`sign_in(pg, url)` 登入，再用 `Check` 記錄結果。改了畫面或流程，順手把這裡的測試一起更新。
