#!/usr/bin/env python3
"""Dựng data/qt-metrics.json (trung tâm dữ liệu trên quant-trading.html) từ số dư MT5 của bộ tài khoản cá nhân (noi_dung/ca_nhan_exness).
Dùng: python3 tools/build_qt_metrics.py <thư mục noi_dung>"""
import csv, datetime as dt, json, os, sys
SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "qt-metrics.json")
LEVELS = (("rui_ro_cao", 3, "Tăng trưởng"), ("than_trong", 2, "Cân bằng"), ("an_toan", 1, "Bền vững"))

def block(rows):
    w = [x for _, x in rows if x > 0]; l = [-x for _, x in rows if x <= 0]
    return {"n": len(rows), "net": round(sum(x for _, x in rows)), "E_usd": round(sum(x for _, x in rows) / len(rows)),
            "avgW_usd": round(sum(w) / len(w)), "avgL_usd": round(sum(l) / len(l)), "pf": round(sum(w) / sum(l), 2)}

out = {"version": "2.16", "updated": "2026-12-28", "levels": {}}
for key, n, name in LEVELS:
    prev, rows = 100000.0, []   # số dư sau từng lệnh trên MT5 (tài khoản cá nhân Exness)
    for r in csv.DictReader(open(os.path.join(SRC, "ca_nhan_exness", f"cap_{n}_balance.csv"), encoding="utf-8-sig")):
        b = float(r["balance_usd"]); rows.append((r["time"][:10], round(b - prev, 2))); prev = b
    total = peak = dd = 0; streak = worst = 0; curve = {}; months = {}; years = {}
    last = dt.date.fromisoformat(rows[0][0]); recovery = 0
    for day, x in rows:
        total += x; d = dt.date.fromisoformat(day)
        if total >= peak: peak = total; recovery = max(recovery, (d - last).days); last = d
        dd = max(dd, peak - total); streak = streak + 1 if x <= 0 else 0; worst = max(worst, streak)
        curve[d.isocalendar()[:2]] = [day, round(total)]
        months[day[:7]] = months.get(day[:7], 0) + x
        years.setdefault(day[:4], []).append((day, x))
    m = [round(v) for _, v in sorted(months.items())]; mu = sum(m) / len(m)
    sd = (sum((v - mu) ** 2 for v in m) / (len(m) - 1)) ** .5; down = (sum(min(0, v) ** 2 for v in m) / len(m)) ** .5
    ratios = {"sharpe": round(mu / sd * 12 ** .5, 2), "sortino": round(mu / down * 12 ** .5, 2), "rf": round(round(total) / round(dd), 2)}
    out["levels"][key] = dict(block(rows), name=name, dd_equity=round(dd), recovery_days=recovery, max_loss_streak=worst,
        curve=list(curve.values()), months=[[m.replace("-", "."), round(v)] for m, v in sorted(months.items())],
        years={y: block(v) for y, v in years.items()},
        early=block([r for r in rows if r[0] < "2024"]), late=block([r for r in rows if r[0] >= "2024"]), **ratios)
json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
for k, v in out["levels"].items(): print(v["name"], v["n"], v["net"], v["pf"], v["dd_equity"], v["avgW_usd"], v["avgL_usd"], v["E_usd"])
