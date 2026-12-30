# Dựng data/loi-nhuan.json (khối lợi nhuận trên quant-trading.html) từ danh sách lệnh của bộ dữ liệu bán hàng.
# Chạy: python3 -I tools/build_loi_nhuan.py <thư mục BAN_HANG/noi_dung>
# Hai bộ số, không trộn: "mt5" = tài khoản cá nhân (MT5 Strategy Tester, Exness); "quy" = tài khoản quỹ (tính theo phí The5ers).
import csv, datetime as dt, json, pathlib, sys

src = pathlib.Path(sys.argv[1]); out = pathlib.Path(__file__).resolve().parent.parent / "data" / "loi-nhuan.json"
LV = [("ben_vung", 1), ("can_bang", 2), ("tang_truong", 3)]
D = dt.date.fromisoformat
# Sụt giảm sâu nhất trong từng năm 2020–2026 của bộ tài khoản quỹ: lấy đúng bảng Sếp gửi 31/12 (không tự tính lại).
YDD = {"cap": {1: [2539,2137,1730,1368,975,1338,2095], 2: [4063,3419,2769,2188,1559,2141,3352], 3: [4797,4274,3461,2735,1949,2676,4190]},
       "gold": {1: [1449,1203,1696,1639,1177,1020,1203], 2: [2319,1925,2714,2623,1882,1633,1925], 3: [2899,2407,3393,3279,2353,2041,2406]},
       "both": {1: [2301,2387,1422,2152,1429,1387,2261], 2: [3682,3820,2275,3443,2286,2220,3618], 3: [4603,4775,2844,4304,2858,2775,4522]}}
exness = json.load(open(src / "ca_nhan_exness" / "so_lieu.json", encoding="utf-8"))
NAMES = {1: "Bền vững", 2: "Cân bằng", 3: "Tăng trưởng"}

def fund(sys_, lv):
    with open(src / f"lenh_{sys_}_{lv}.csv", encoding="utf-8-sig") as f:
        return sorted(((r["ngay"], float(r["loi_usd"])) for r in csv.DictReader(f)), key=lambda x: x[0])

def mt5(prefix, n):
    prev, rows = 100000.0, []
    with open(src / "ca_nhan_exness" / f"{prefix}_{n}_balance.csv", encoding="utf-8-sig") as f:
        for r in csv.DictReader(f):
            b = float(r["balance_usd"]); rows.append((r["time"], round(b - prev, 2))); prev = b
    return rows

def stats(rows, cap):
    total = peak = dd = 0.0; peak_day = first = D(rows[0][0][:10]); dd_from = dd_to = first; gap = 0
    ls = [0, 0.0]; ws = [0, 0.0]; worst_ls = [0, 0.0]; best_ws = [0, 0.0]
    days, months, years, curve = {}, {}, {}, {}
    for t, x in rows:
        day = t[:10]; total += x
        if total >= peak - 1e-9:
            gap = max(gap, (D(day) - peak_day).days); peak, peak_day = total, D(day)
        elif peak - total > dd:
            dd, dd_from, dd_to = peak - total, peak_day, D(day)
        if x > 0: ws = [ws[0] + 1, ws[1] + x]; ls = [0, 0.0]
        else: ls = [ls[0] + 1, ls[1] + x]; ws = [0, 0.0]
        if (ls[0], -ls[1]) > (worst_ls[0], -worst_ls[1]): worst_ls = ls[:]
        if (ws[0], ws[1]) > (best_ws[0], best_ws[1]): best_ws = ws[:]
        days[day] = days.get(day, 0) + x; months[day[:7]] = months.get(day[:7], 0) + x
        years.setdefault(day[:4], []).append(x)
        curve[D(day).isocalendar()[:2]] = [day, round(total), round(total - peak)]
    def ydd(a):
        c = m = 0.0; p = float("-inf")
        for x in a: c += x; p = max(p, c); m = max(m, p - c)
        return round(m)
    w = [x for _, x in rows if x > 0]; l = [-x for _, x in rows if x <= 0]
    lo, hi = lambda a: min(a.items(), key=lambda k: k[1]), lambda a: max(a.items(), key=lambda k: k[1])
    py = {y: round(sum(a)) for y, a in years.items()}
    pair = lambda kv: [round(kv[1]), kv[0]]
    pts = list(curve.values())
    for day, v in ((dd_from, None), (dd_to, None)):   # đỉnh và đáy của đợt sụt lớn nhất luôn có trên biểu đồ
        c = p = 0.0; last = None
        for t, x in rows:
            c += x; p = max(p, c)
            if t[:10] == day.isoformat(): last = [t[:10], round(c), round(c - p) if day == dd_to else 0]
        if last and day == dd_to: pts = [q for q in pts if q[0] != last[0]] + [[last[0], last[1], -round(dd)]]
    return {"net": round(total), "pct": round(total / cap * 100, 1), "avg_year": round(total / cap * 100 / 7, 1),
        "dd": round(dd), "dd_pct": round(dd / cap * 100, 1), "dd_from": dd_from.isoformat(), "dd_to": dd_to.isoformat(), "gap": gap,
        "ls": [worst_ls[0], round(worst_ls[1])], "ws": [best_ws[0], round(best_ws[1])],
        "worst_day": pair(lo(days)), "best_day": pair(hi(days)), "worst_month": pair(lo(months)), "best_month": pair(hi(months)),
        "best_year": pair(hi(py)), "worst_year": pair(lo(py)), "n": len(rows), "win": round(len(w) / len(rows) * 100, 1), "pf": round(sum(w) / sum(l), 2),
        "years": py, "year_dd": {y: ydd(a) for y, a in years.items()}, "curve": sorted(pts)}

data = {}
for lv, n in LV:
    a, g = mt5("cap", n), mt5("gold", n)
    m = {"cap": stats(a, 100000), "gold": stats(g, 100000), "both": stats(sorted(a + g, key=lambda r: r[0]), 200000)}
    for key, name in (("cap", "Wistone Capital"), ("gold", "Wistone Gold")):
        e = exness[f"{name} | {NAMES[n]}"]
        assert abs(m[key]["net"] - e["net_usd"]) <= 1 and m[key]["n"] == e["trades"], (key, n)
        m[key]["dd_open"] = round(e["max_equity_drawdown_pct"], 1)
    for k in ("cap", "both"):
        m[k].pop("best_day")   # MT5 Nasdaq: ngày đẹp nhất là lệnh đóng muộn sau giờ nghỉ, không đăng
    q = {key: stats(fund(s, lv), c) for key, s, c in (("cap", "capital", 100000), ("gold", "gold", 100000), ("both", "ket_hop", 200000))}
    du = json.load(open(src / "du_lieu.json", encoding="utf-8"))["ket_qua"]
    for key, s in (("cap", "capital"), ("gold", "gold"), ("both", "ket_hop")):
        assert q[key]["net"] == du[s][lv]["tong_loi_usd"] or abs(q[key]["net"] - du[s][lv]["tong_loi_usd"]) <= 1
        q[key]["avg_year"] = du[s][lv]["loi_tb_nam_pct"]
        q[key]["year_dd"] = dict(zip(sorted(q[key]["years"]), YDD[key][n]))
    data.setdefault("mt5", {})[n] = m; data.setdefault("quy", {})[n] = q
for acc in data.values():
    for x in acc.values():
        if acc is data["mt5"]:   # bộ cá nhân không có bảng sụt giảm từng năm
            for m in x.values(): m.pop("year_dd")
out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
for acc, v in data.items():
    for n, x in v.items():
        for s_, m in x.items(): print(acc, n, s_, m["net"], m["dd"], list(m.get("year_dd", {}).values()))
