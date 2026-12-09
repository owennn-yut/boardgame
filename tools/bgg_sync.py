#!/usr/bin/env python3
"""從 BGG XML API 抓內建遊戲的資料，存成 data/bgg.json，網站直接讀這個檔案。

BGG 規定要從伺服器呼叫並把結果存起來，不能讓每個人的瀏覽器直接打 API，所以由
GitHub Actions 每週跑一次。token 放在 repo secret BGG_TOKEN，不會出現在網站裡。
用法：BGG_TOKEN=... python3 tools/bgg_sync.py            （在 repo 根目錄跑）
      python3 tools/bgg_sync.py --parse sample.xml       （只解析本機的 XML，測試用）
"""
import datetime, json, os, re, sys, time, urllib.error, urllib.request
import xml.etree.ElementTree as ET

API = "https://boardgamegeek.com/xmlapi2/thing?stats=1&id="
OUT = "data/bgg.json"


def catalog_ids():
    """內建遊戲的 BGG 編號：取自 app.js 裡的 const BGG = {"slug":[id, ...], ...}"""
    src = open("app.js", encoding="utf-8").read()
    m = re.search(r"const BGG = (\{.*?\});", src)
    return sorted({int(x) for x in re.findall(r'"[a-z0-9-]+":\[(\d+),', m.group(1))})


def fetch(ids, token):
    req = urllib.request.Request(API + ",".join(map(str, ids)), headers={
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
    raise RuntimeError("BGG 一直沒有回應：%s" % ids)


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


def parse(xml_bytes):
    games = {}
    for it in ET.fromstring(xml_bytes).findall("item"):
        name = it.find("name[@type='primary']")
        st = "statistics/ratings/"
        avg, wt = num(it, st + "average"), num(it, st + "averageweight")
        g = {
            "n": name.get("value") if name is not None else "",
            "y": num(it, "yearpublished", int),
            "p": [num(it, "minplayers", int), num(it, "maxplayers", int)],
            "t": num(it, "playingtime", int),
            "w": round(wt, 2) if wt else None,
            "r": round(avg, 2) if avg else None,
            "k": num(it, st + "ranks/rank[@name='boardgame']", int),
            "u": num(it, st + "usersrated", int),
            "b": best_counts(it),
            "img": (it.findtext("thumbnail") or "").strip(),
        }
        games[it.get("id")] = {k: v for k, v in g.items() if v not in (None, "", [], [None, None])}
    return games


def main():
    if len(sys.argv) == 3 and sys.argv[1] == "--parse":
        print(json.dumps(parse(open(sys.argv[2], "rb").read()), ensure_ascii=False, indent=1)); return
    token = os.environ.get("BGG_TOKEN", "").strip()
    if not token:
        sys.exit("沒有 BGG_TOKEN：請到 repo 的 Settings → Secrets and variables → Actions 新增。")
    ids, games = catalog_ids(), {}
    for i in range(0, len(ids), 20):            # 一次最多 20 款，中間停 5 秒，對 BGG 客氣一點
        if i: time.sleep(5)
        games.update(parse(fetch(ids[i:i + 20], token)))
    missing = [i for i in ids if str(i) not in games]
    if missing:
        print("BGG 沒有回傳這些編號：", missing)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    data = {"date": datetime.date.today().isoformat(), "games": dict(sorted(games.items(), key=lambda kv: int(kv[0])))}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print("抓到 %d 款，存到 %s" % (len(games), OUT))


if __name__ == "__main__":
    main()
