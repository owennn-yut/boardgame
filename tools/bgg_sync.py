#!/usr/bin/env python3
"""從 BGG XML API 抓遊戲資料，存成網站直接讀的靜態檔案。

BGG 規定要從伺服器呼叫並把結果存起來，不能讓每個人的瀏覽器直接打 API，所以由
GitHub Actions 每週跑一次。token 放在 repo secret BGG_TOKEN，不會出現在網站裡。

輸入
  app.js 裡的 const BGG：內建 70 款的 BGG 編號
  data/bgg-ranks.json：BGG 排名資料（data_dumps/bg_ranks）前 10000 名的本體遊戲
輸出
  data/bgg.json         內建遊戲的資料（每次打開網站都會讀，所以只放內建的，也不放簡介）
  data/bgg-index.json   搜尋用：前 10000 名的編號、英文名、年份、排名、中文名
  data/bgg-d/NN.json    前 TOP 名＋內建遊戲的詳細資料，依編號分 64 個小檔，新增遊戲時才讀

另外也抓網站上「排隊要補資料」的遊戲（Firestore 的 bggq，排名 2000 名以後、大家加進來的遊戲，
或管理者按了「從 BGG 重新抓資料」的遊戲）。bggq 只有 BGG 編號和登記時間，設成不用登入也讀得到。
有人貼了 BGG 的「版本頁」（boardgameversion/編號）時，網站登記在 bggv，這裡查那個版本屬於哪款遊戲，
存在 data/bgg-versions.json（{版本編號: [遊戲編號, 英文名, 登記時間]}，查不到的遊戲編號是 0），並順便補那款遊戲的資料。

用法：BGG_TOKEN=... python3 tools/bgg_sync.py            （每週：全部重抓，在 repo 根目錄跑）
      BGG_TOKEN=... python3 tools/bgg_sync.py --queue    （每 10 分鐘：只抓排隊中、還沒抓過的遊戲）
      python3 tools/bgg_sync.py --parse sample.xml       （只解析本機的 XML，測試用）
"""
import datetime, html, json, os, re, sys, time, urllib.error, urllib.request
import xml.etree.ElementTree as ET

API = "https://boardgamegeek.com/xmlapi2/thing?stats=1&id="
VAPI = "https://boardgamegeek.com/xmlapi2/thing?type=boardgameversion&id="   # 版本：查屬於哪款遊戲
TOP = 2000          # 前幾名抓詳細資料（封面、人數、時間、重度、最佳人數、中文名、類型、機制）
WITH_DESC = False   # 要不要存 BGG 的英文介紹（網站目前不顯示，先不存，分片小一點）
DESC_MAX = 900      # 簡介最多留幾個字（BGG 的介紹很長，網站上只放開頭幾段）
SHARDS = 64

# 判斷中文名是繁體還是簡體用的常見字（只求大致分得出來）
SIMP = set("这个们来说会对时国过还发开关点机动历么宝游戏电纪号斗骑剑兽灵风云黄钟馆乐联兰尔维万实验门问间闻阅马鸟鱼龙车东长张见页头买卖读语话该请谁让认记设许论识证红绿蓝纸织级给经结绝统线练组终罗岛岁园圆团围图场块声处备复奖学宁宫宽寻导将层岭币师带帮广庆库应庙废异弃弹强归当录彻径从态怀总恋恶悬惊惧惯战户扑执扩扫扬扰抚抢护报担拟拥择挂挡挥损换据掷摆摄摇无旧显晋暂术杀权条杨极构枪柜标栏树样桥档梦检楼欢欧气汇汉汤沟没泪泽洁浅测济浓涂涛润涨渊渐渔湾湿满灭灯灾炉炼烂热爱爷牵犹狱独猎猫献环现玛琐电画畅疗疯盏盐监盖盘矿码砖础确碍礼祸离种积称稳穷窃竖竞笔笼筑签简粮紧纠约纯纲纳纵纹纺纽细绍绕绘络继绩续绳绵综缓编缘缠缩网罚罢习聋职肃肠肤胀胜脉脏脑脚脱脸舍舰艺节苍苏荐荡荣药获营萨虏虑虚虫蚁补装见观规视览觉触誉计订讨训议讯讲访评诈诉诗诚询详误诸读课调谈谊谋谍谜谢谣谨谱财败账货质贪贫购贯贵费贺贼资赌赏赔赖赚赛赞赢赶跃践踪轨转轮软轰轻载较辅辆辉输边达迁迈运进远违连迟适选递逊逻遗邮邻钉针钓钢钥钩钱铁铃银锁锅锋错锦键镇镜闪闭闯闲闹阁阔队阳阴阵阶际陆陈险随隐难雾须顶项顺顾顿预领频颗题颜额飘飞饭饮饰饱馆驱驰驾骂骄骗鲁鲜鸡鸣鹰麦齐齿龟")
TRAD = set("這個們來說會對時國過還發開關點機動歷麼寶遊戲電紀號鬥騎劍獸靈風雲黃鐘館樂聯蘭爾維萬實驗門問間聞閱馬鳥魚龍車東長張見頁頭買賣讀語話該請誰讓認記設許論識證紅綠藍紙織級給經結絕統線練組終羅島歲園圓團圍圖場塊聲處備復獎學寧宮寬尋導將層嶺幣師帶幫廣慶庫應廟廢異棄彈強歸當錄徹徑從態懷總戀惡懸驚懼慣戰戶撲執擴掃揚擾撫搶護報擔擬擁擇掛擋揮損換據擲擺攝搖無舊顯晉暫術殺權條楊極構槍櫃標欄樹樣橋檔夢檢樓歡歐氣匯漢湯溝沒淚澤潔淺測濟濃塗濤潤漲淵漸漁灣濕滿滅燈災爐煉爛熱愛爺牽猶獄獨獵貓獻環現瑪瑣畫暢療瘋盞鹽監蓋盤礦碼磚礎確礙禮禍離種積稱穩窮竊豎競筆籠築簽簡糧緊糾約純綱納縱紋紡紐細紹繞繪絡繼績續繩綿綜緩編緣纏縮網罰罷習聾職肅腸膚脹勝脈臟腦腳脫臉捨艦藝節蒼蘇薦蕩榮藥獲營薩虜慮虛蟲蟻補裝觀規視覽覺觸譽計訂討訓議訊講訪評詐訴詩誠詢詳誤諸課調談誼謀諜謎謝謠謹譜財敗賬貨質貪貧購貫貴費賀賊資賭賞賠賴賺賽贊贏趕躍踐蹤軌轉輪軟轟輕載較輔輛輝輸邊達遷邁運進遠違連遲適選遞遜邏遺郵鄰釘針釣鋼鑰鉤錢鐵鈴銀鎖鍋鋒錯錦鍵鎮鏡閃閉闖閒鬧閣闊隊陽陰陣階際陸陳險隨隱難霧須頂項順顧頓預領頻顆題顏額飄飛飯飲飾飽驅馳駕罵驕騙魯鮮雞鳴鷹麥齊齒龜")
CJK = re.compile(r"[一-鿿]")
KANA_HANGUL = re.compile(r"[぀-ヿ가-힯]")


PROJECT = "boardgame-bar"
QUEUE_MAX = 100     # 每次最多補幾款（bggq 誰登入都能登記，免得一次被塞太多）


def api_key():
    m = re.search(r'apiKey:\s*"([^"]+)"', open("config.js", encoding="utf-8").read())
    return m.group(1) if m else ""


def queued_since(since, coll="bggq"):
    """只讀 since（毫秒）之後才登記的。Firestore 照讀到幾筆算錢，這樣每 10 分鐘的讀取量固定很小，不會隨清單變長"""
    url = ("https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents:runQuery?key=%s" % (PROJECT, api_key()))
    body = json.dumps({"structuredQuery": {"from": [{"collectionId": coll}], "limit": 500, "where": {"fieldFilter": {
        "field": {"fieldPath": "at"}, "op": "GREATER_THAN", "value": {"integerValue": str(int(since))}}}}}).encode()
    try:
        req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=30) as r:
            rows = json.load(r)
    except Exception as e:
        print("讀不到排隊清單：", e); return {}
    out = {}
    for row in rows:
        d = row.get("document")
        if not d:
            continue
        bid = d["name"].rsplit("/", 1)[-1]
        at = d.get("fields", {}).get("at", {})
        if bid.isdigit():
            out[int(bid)] = int(float(at.get("integerValue") or at.get("doubleValue") or 0))
    return out


def queued():
    """網站上排隊要補資料的遊戲（全部，每週更新用）：{BGG 編號: 登記時間(毫秒)}"""
    base = ("https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/bggq?pageSize=300&key=%s"
            % (PROJECT, api_key()))
    out, tok = {}, ""
    for _ in range(50):
        try:
            with urllib.request.urlopen(base + ("&pageToken=" + tok if tok else ""), timeout=30) as r:
                data = json.load(r)
        except Exception as e:                      # 讀不到就當沒有排隊的，不影響每週更新
            print("讀不到排隊清單：", e); break
        for d in data.get("documents", []):
            bid = d["name"].rsplit("/", 1)[-1]
            at = d.get("fields", {}).get("at", {})
            if bid.isdigit():
                out[int(bid)] = int(float(at.get("integerValue") or at.get("doubleValue") or 0))
        tok = data.get("nextPageToken", "")
        if not tok:
            break
    return out


def catalog_ids():
    """內建遊戲的 BGG 編號：取自 app.js 裡的 const BGG = {"slug":[id, ...], ...}"""
    src = open("app.js", encoding="utf-8").read()
    m = re.search(r"const BGG = (\{.*?\});", src)
    return sorted({int(x) for x in re.findall(r'"[a-z0-9-]+":\[(\d+),', m.group(1))})


def fetch(ids, token, api=API):
    req = urllib.request.Request(api + ",".join(map(str, ids)), headers={
        "Authorization": "Bearer " + token, "User-Agent": "boardgame-bar (github.com/owennn-yut/boardgame)"})
    for attempt in range(6):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                if r.status == 202:          # BGG 還在準備資料，稍等再要一次
                    time.sleep(5 * (attempt + 1)); continue
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 500, 502, 503, 504):
                time.sleep(10 * (attempt + 1)); continue
            raise
        except urllib.error.URLError:
            time.sleep(10 * (attempt + 1)); continue
    raise RuntimeError("BGG 一直沒有回應：%s" % ids[:3])


def num(el, path, cast=float):
    x = el.find(path)
    v = x.get("value") if x is not None else None
    try:
        return cast(v) if v not in (None, "", "Not Ranked") else None
    except ValueError:
        return None


def parse_counts(text):
    """「Best with 3–4 players」「Best with 2, 4 players」→ [3, 4] / [2, 4]"""
    out = []
    for part in re.findall(r"\d+\s*[–-]\s*\d+|\d+", text or ""):
        a = [int(n) for n in re.findall(r"\d+", part)]
        out += list(range(a[0], a[1] + 1)) if len(a) == 2 else a
    return sorted(set(n for n in out if 0 < n < 30))


def best_counts(item):
    s = item.find("poll-summary[@name='suggested_numplayers']/result[@name='bestwith']")
    if s is not None:
        b = parse_counts(s.get("value"))
        if b:
            return b
    best = []                                   # 沒有摘要就自己算：Best 票數最多的人數
    for res in item.findall("poll[@name='suggested_numplayers']/results"):
        n = res.get("numplayers", "")
        if not n.isdigit():
            continue
        v = {r.get("value"): int(r.get("numvotes") or 0) for r in res.findall("result")}
        b, rec, no = v.get("Best", 0), v.get("Recommended", 0), v.get("Not Recommended", 0)
        if b and b >= rec and b >= no:
            best.append(int(n))
    return best


def chinese_names(item):
    """所有中文別名（排除日文、韓文），和最像繁體的那一個"""
    names = []
    for n in item.findall("name"):
        v = (n.get("value") or "").strip()
        if v and CJK.search(v) and not KANA_HANGUL.search(v) and v not in names:
            names.append(v)
    def score(v):   # 有繁體字的優先，再挑最短的（通常就是正式譯名，不是某個版本）
        return (any(c in TRAD for c in v), -len(v))
    trad = [v for v in names if not any(c in SIMP for c in v) or sum(c in TRAD for c in v) > sum(c in SIMP for c in v)]
    return names, (max(trad, key=score) if trad else "")


def description(item):
    """BGG 的介紹：把 &#10; 等轉回文字，留開頭幾段，太長就在句號處截斷"""
    t = html.unescape(html.unescape(item.findtext("description") or "")).replace("\r", "")
    paras = [re.sub(r"\s+", " ", p).strip() for p in re.split(r"\n+", t)]
    out, n = [], 0
    for p in (p for p in paras if p):
        if n + len(p) <= DESC_MAX:
            out.append(p); n += len(p) + 2; continue
        if not out:                                  # 第一段就太長：截在最後一個句號
            cut = p[:DESC_MAX]
            m = max(cut.rfind(". "), cut.rfind("! "), cut.rfind("? "))
            out.append((cut[:m + 1] if m > DESC_MAX // 3 else cut.rsplit(" ", 1)[0]) + " …")
        else:
            out[-1] += " …"
        break
    return "\n\n".join(out)


def links(item, kind):
    return [l.get("value") for l in item.findall("link[@type='%s']" % kind) if l.get("value")]


def parse(xml_bytes):
    games = {}
    for it in ET.fromstring(xml_bytes).findall("item"):
        name = it.find("name[@type='primary']")
        st = "statistics/ratings/"
        avg, wt = num(it, st + "average"), num(it, st + "averageweight")
        zs, z = chinese_names(it)
        g = {
            "n": name.get("value") if name is not None else "",
            "z": z,
            "y": num(it, "yearpublished", int),
            "p": [num(it, "minplayers", int), num(it, "maxplayers", int)],
            "t": num(it, "playingtime", int),
            "w": round(wt, 2) if wt else None,
            "r": round(avg, 2) if avg else None,
            "k": num(it, st + "ranks/rank[@name='boardgame']", int),
            "u": num(it, st + "usersrated", int),
            "b": best_counts(it),
            "img": (it.findtext("thumbnail") or "").strip(),
            "c": links(it, "boardgamecategory"),
            "m": links(it, "boardgamemechanic"),
            "d": description(it) if WITH_DESC else "",
            "zs": zs,
        }
        games[it.get("id")] = {k: v for k, v in g.items() if v not in (None, "", [], [None, None])}
    return games


def parse_versions(xml_bytes):
    """版本 → 它屬於哪款遊戲：{版本編號: [遊戲編號, 英文名]}。
    版本裡指回遊戲的是 inbound 的連結（BGG 用 type="boardgameversion"，也接受 boardgame／boardgameexpansion）"""
    out = {}
    for it in ET.fromstring(xml_bytes).findall("item"):
        vid = it.get("id")
        for l in it.findall("link"):
            if l.get("inbound") == "true" and l.get("type") in ("boardgameversion", "boardgame", "boardgameexpansion") and l.get("id") not in (None, vid):
                out[vid] = [int(l.get("id")), l.get("value") or ""]
                break
    return out


def run_versions(token):
    """查排隊中的版本屬於哪款遊戲，回傳查到的遊戲編號（給 run_queue 順便補資料）"""
    vers = load("data/bgg-versions.json", {})
    since = max((v[2] for v in vers.values() if len(v) > 2), default=0) - 86400000
    q = queued_since(max(since, 0), "bggv")
    need = sorted(v for v in q if str(v) not in vers)[:QUEUE_MAX]
    if not need:
        return []
    found = {}
    for i in range(0, len(need), 20):
        if i: time.sleep(5)
        xml = fetch(need[i:i + 20], token, VAPI)
        got = parse_versions(xml)
        if len(got) < len(need[i:i + 20]):      # 有查不到的：把 BGG 回的開頭印在紀錄裡，方便看格式
            print("BGG 版本回傳（開頭）：", xml[:1500].decode("utf-8", "replace"))
        found.update(got)
    for v in need:                              # 查不到的也記下來（遊戲編號 0），網站就會說 BGG 查不到
        vers[str(v)] = found.get(str(v), [0, ""]) + [q[v]]
    dump("data/bgg-versions.json", dict(sorted(vers.items(), key=lambda kv: int(kv[0]))))
    print("查了 %d 個版本：%s" % (len(need), ", ".join("%s→%s" % (v, vers[str(v)][0]) for v in need)))
    return [g for g, _ in found.values()]


def slim(g, drop=("zs",)):
    return {k: v for k, v in g.items() if k not in drop}


def load(path, default):
    try:
        return json.load(open(path, encoding="utf-8"))
    except (OSError, ValueError):
        return default


def fetch_all(ids, token):
    games = {}
    for i in range(0, len(ids), 20):            # 一次最多 20 款，中間停 5 秒，對 BGG 客氣一點
        if i: time.sleep(5)
        games.update(parse(fetch(ids[i:i + 20], token)))
        if i and i % 400 == 0:
            print("已抓 %d / %d" % (i, len(ids)), flush=True)
    return games


def run_queue(token):
    """只補排隊中的遊戲：分片裡還沒有這款，或登記時間比上次抓的還新（管理者要求重抓）"""
    done = load("data/bgg-queue.json", {})
    # 只看最近登記的：比處理過的最新一筆再早一天開始算（手機時間不準也不會漏掉），更早的每週更新會全部重抓
    since = max(done.values(), default=0) - 86400000
    q = queued_since(since) if since > 0 else queued()
    shards = {}
    def shard(bid):
        n = bid % SHARDS
        if n not in shards:
            shards[n] = load("data/bgg-d/%02d.json" % n, {"date": "", "games": {}})
        return shards[n]
    need = sorted(b for b, at in q.items() if str(b) not in shard(b)["games"] or at > done.get(str(b), 0))[:QUEUE_MAX]
    try:                                        # 版本頁查到的遊戲：分片裡還沒有就一起補
        parents = run_versions(token)
    except Exception as e:                      # 查版本失敗不影響補遊戲資料
        print("查版本失敗：", e); parents = []
    need += [b for b in sorted(set(parents)) if b not in need and str(b) not in shard(b)["games"]]
    if not need:
        print("沒有要補的遊戲（最近登記的 %d 款都處理過了）" % len(q)); return
    games = fetch_all(need, token)
    catalog, bj, touched = set(catalog_ids()), load("data/bgg.json", {"date": "", "games": {}}), set()
    for k, g in games.items():
        sh = shard(int(k)); sh["games"][k] = slim(g); touched.add(int(k) % SHARDS)
        if int(k) in catalog:
            bj["games"][k] = slim(g, ("zs", "d"))
    for n in touched:
        sh = shards[n]
        dump("data/bgg-d/%02d.json" % n, {"date": sh.get("date", ""), "games": dict(sorted(sh["games"].items(), key=lambda kv: int(kv[0])))})
    if any(int(k) in catalog for k in games):
        dump("data/bgg.json", bj)
    now = int(time.time() * 1000)
    for b in need:                              # BGG 沒回傳的也記下來，免得每 10 分鐘一直重抓（版本頁查到的遊戲沒有登記時間，用現在）
        done[str(b)] = q.get(b, now)
    dump("data/bgg-queue.json", dict(sorted(done.items(), key=lambda kv: int(kv[0]))))
    print("補了 %d 款：%s" % (len(games), ", ".join(sorted(games, key=int))))


def dump(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))


def main():
    if len(sys.argv) == 3 and sys.argv[1] == "--parse":
        print(json.dumps(parse(open(sys.argv[2], "rb").read()), ensure_ascii=False, indent=1)); return
    token = os.environ.get("BGG_TOKEN", "").strip()
    if not token:
        sys.exit("沒有 BGG_TOKEN：請到 repo 的 Settings → Secrets and variables → Actions 新增。")
    if len(sys.argv) == 2 and sys.argv[1] == "--queue":
        run_queue(token); return
    ranks = json.load(open("data/bgg-ranks.json", encoding="utf-8"))["games"]   # [id, 英文名, 年份, 排名, 平均, 人數]
    catalog = catalog_ids()
    q = queued()                                # 排隊補過資料的遊戲也一起重抓，才不會每週被洗掉
    vg = {v[0] for v in load("data/bgg-versions.json", {}).values() if v and v[0]}   # 版本頁查到的遊戲也是
    ids = sorted(set(catalog) | {g[0] for g in ranks[:TOP]} | set(q) | vg)
    games = fetch_all(ids, token)
    today = datetime.date.today().isoformat()
    dump("data/bgg-queue.json", dict(sorted(((str(b), at) for b, at in q.items()), key=lambda kv: int(kv[0]))))
    # 內建遊戲：每次打開網站都會讀，所以不放簡介（簡介在分片裡，打開那款才讀）
    dump("data/bgg.json", {"date": today, "games": {str(i): slim(games[str(i)], ("zs", "d")) for i in catalog if str(i) in games}})
    # 詳細資料分片：新增遊戲時才讀那一片
    shards = {}
    for k, g in games.items():
        shards.setdefault(int(k) % SHARDS, {})[k] = slim(g)
    for n in range(SHARDS):
        dump("data/bgg-d/%02d.json" % n, {"date": today, "games": dict(sorted(shards.get(n, {}).items(), key=lambda kv: int(kv[0])))})
    # 搜尋索引：[編號, 英文名, 年份, 排名, 中文名們（用 | 隔開）]
    index = []
    for gid, en, year, rank, _avg, _users in ranks:
        d = games.get(str(gid), {})
        row = [gid, d.get("n") or en, d.get("y") or year or 0, d.get("k") or rank]
        if d.get("zs"):
            row.append("|".join(d["zs"]))
        index.append(row)
    index.sort(key=lambda r: r[3] or 1e9)
    dump("data/bgg-index.json", {"date": today, "games": index})
    missing = [i for i in ids if str(i) not in games]
    print("抓到 %d 款（內建 %d、前 %d 名），沒回傳的編號：%s" % (len(games), len(catalog), TOP, missing[:20]))


if __name__ == "__main__":
    main()
