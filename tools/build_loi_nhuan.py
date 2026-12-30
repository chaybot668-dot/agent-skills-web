# Dựng khối "Lợi nhuận" trên quant-trading.html từ số tài khoản cá nhân Exness.
# Chạy: python3 -I tools/build_loi_nhuan.py <thư mục BAN_HANG/noi_dung/ca_nhan_exness>
import csv, json, sys, pathlib

src = pathlib.Path(sys.argv[1]); page = pathlib.Path(__file__).resolve().parent.parent / "quant-trading.html"
data = json.load(open(src / "so_lieu.json", encoding="utf-8"))
LV = [("Bền vững", 1), ("Cân bằng", 2), ("Tăng trưởng", 3)]
YEARS = [str(y) for y in range(2020, 2027)]

def vn(x, d=0):
    return f"{x:,.{d}f}".replace(",", "_").replace(".", ",").replace("_", ".")

def trades(sys_, lv):
    prev, out = 100000.0, []
    for r in list(csv.reader(open(src / f"{sys_}_{lv}_balance.csv", encoding="utf-8-sig")))[1:]:
        v = float(r[-1]); out.append((r[0], v - prev)); prev = v
    return out

def stats(ev, start):
    bal = peak = start; dd = 0.0; years = {}
    for t, p in ev:
        bal += p; peak = max(peak, bal); dd = max(dd, (peak - bal) / peak * 100)
        years[t[:4]] = years.get(t[:4], 0) + p
    return {"net": bal - start, "pct": (bal - start) / start * 100, "dd": dd, "years": years}

BANK = 0.07    # lãi gửi ngân hàng theo yêu cầu của Sếp (30/12): 7%/năm, không lãi kép
VON = 10000    # vốn hiển thị; bản mô phỏng gốc chạy 100.000 USD mỗi hệ, ở đây quy theo tỷ lệ
OUT = page.parent / "img" / "ln"
MONTHS = [f"{y}-{m:02d}" for y in YEARS for m in range(1, 13)]
C_CAP, C_GOLD, C_BANK, INK, DIM = "#3fa9f5", "#f5c542", "#ff6b6b", "#ffffff", "#a9a395"

def monthly(ev):
    by = {}
    for t, p in ev: by[t[:7]] = by.get(t[:7], 0) + p
    out, acc = [0.0], 0.0
    for m in MONTHS:
        acc += by.get(m, 0); out.append(acc)
    return out

def kf(v): return f"{round(v):,}".replace(",", ".")

def text(x, y, t, size, fill=INK, anchor="start", weight=600):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{t}</text>'

def frame(W, H, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Inter,Segoe UI,Roboto,Arial,sans-serif">'
            f'<rect width="{W}" height="{H}" rx="18" fill="#0b0b0f"/>{body}</svg>')

def legend(x, y, step, size):
    out = ""
    for i, (n, c) in enumerate((("Nasdaq (Capital)", C_CAP), ("Vàng (Gold)", C_GOLD), ("Gửi ngân hàng", C_BANK))):
        cx, cy = x + step[0] * i, y + step[1] * i
        out += f'<rect x="{cx}" y="{cy - size + 3}" width="{size}" height="{size}" rx="3" fill="{c}"/>' + text(cx + size + 8, cy + 1, n, size + 1, DIM)
    return out

def line_chart(cap, gold, wide):
    W, H = (1100, 520) if wide else (400, 500)
    L, R, T, B = (64, 150, 96, 46) if wide else (44, 14, 162, 36)
    fs = 15 if wide else 13
    total = [a + b for a, b in zip(cap, gold)]
    bank = [VON * BANK * i / 12 for i in range(len(total))]
    top = (int(max(max(total), max(bank)) * 1.08 / 2000) + 1) * 2000
    n = len(total) - 1
    X = lambda i: L + (W - L - R) * i / n
    Y = lambda v: H - B - (H - T - B) * v / top
    path = lambda a: " ".join(f"{X(i):.1f},{Y(v):.1f}" for i, v in enumerate(a))
    body = text(L - (48 if wide else 30), 38, "Chạy song song Nasdaq + Vàng", 24 if wide else 19, weight=800)
    body += text(L - (48 if wide else 30), 64 if wide else 62, "Lãi cộng dồn trên vốn 10.000 USD (USD)", fs, DIM)
    body += legend(520, 62, (180, 0), 14) if wide else legend(16, 92, (0, 22), 13)
    for v in range(0, top + 1, 2000):
        body += f'<line x1="{L}" x2="{W - R}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="#ffffff" stroke-opacity=".09"/>' + text(L - 8, Y(v) + 5, kf(v), fs - 1, DIM, "end")
    for j, yr in enumerate(YEARS):
        body += text(X(j * 12 + 6), H - 12, yr if wide else "\u2019" + yr[2:], fs - 1, DIM, "middle")
    body += f'<polygon points="{X(0):.1f},{Y(0):.1f} {path(cap)} {X(n):.1f},{Y(0):.1f}" fill="{C_CAP}" fill-opacity=".55"/>'
    body += f'<polygon points="{path(cap)} ' + " ".join(f"{X(i):.1f},{Y(total[i]):.1f}" for i in range(n, -1, -1)) + f'" fill="{C_GOLD}" fill-opacity=".55"/>'
    body += f'<polyline points="{path(total)}" fill="none" stroke="#fff3c4" stroke-width="{5 if wide else 4}" stroke-linejoin="round"/>'
    body += f'<polyline points="{path(bank)}" fill="none" stroke="{C_BANK}" stroke-width="{4 if wide else 3}" stroke-dasharray="10 7"/>'
    for a, c, name in ((total, "#fff3c4", "Cả hai"), (bank, C_BANK, "Ngân hàng")):
        body += f'<circle cx="{X(n):.1f}" cy="{Y(a[-1]):.1f}" r="6" fill="{c}"/>'
        if wide:
            body += text(X(n) + 14, Y(a[-1]) - 2, "+" + kf(a[-1]), 28, c, weight=800) + text(X(n) + 14, Y(a[-1]) + 18, name, 14, DIM)
        else:
            body += '<g stroke="#0b0b0f" stroke-width="5" paint-order="stroke">' + text(X(n) - 8, Y(a[-1]) + (-12 if name == "Cả hai" else 26), f"{name} +{kf(a[-1])}", 17, c, "end", 800) + '</g>'
    return frame(W, H, body)

def bar_chart(cy, gy, wide):
    W, H = (1100, 460) if wide else (400, 440)
    L, R, T, B = (64, 20, 110, 46) if wide else (48, 8, 158, 36)
    bank = [VON * BANK] * len(YEARS)
    top = (int(max(c + g for c, g in zip(cy, gy)) * 1.15 / 500) + 1) * 500
    Y = lambda v: H - B - (H - T - B) * v / top
    slot = (W - L - R) / len(YEARS); bw = slot * .36
    body = text(16, 38, "Từng năm: hai hệ thống và ngân hàng", 24 if wide else 18, weight=800)
    body += text(16, 64, "Tiền lãi mỗi năm trên vốn 10.000 USD", 15 if wide else 13, DIM)
    body += legend(520, 64, (180, 0), 14) if wide else legend(16, 92, (0, 22), 13)
    for v in range(0, top + 1, 500):
        body += f'<line x1="{L}" x2="{W - R}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="#ffffff" stroke-opacity=".09"/>' + text(L - 6, Y(v) + 5, kf(v), 12, DIM, "end")
    for i, yr in enumerate(YEARS):
        x = L + slot * i + slot * .1
        t = cy[i] + gy[i]
        body += f'<rect x="{x:.1f}" y="{Y(cy[i]):.1f}" width="{bw:.1f}" height="{H - B - Y(cy[i]):.1f}" fill="{C_CAP}"/>'
        body += f'<rect x="{x:.1f}" y="{Y(t):.1f}" width="{bw:.1f}" height="{Y(cy[i]) - Y(t):.1f}" fill="{C_GOLD}"/>'
        body += f'<rect x="{x + bw + 3:.1f}" y="{Y(bank[i]):.1f}" width="{bw:.1f}" height="{H - B - Y(bank[i]):.1f}" fill="{C_BANK}"/>'
        body += text(x + bw / 2, Y(t) - 8, kf(t), 18 if wide else 13, "#fff3c4", "middle", 800)
        body += text(x + bw, H - 12, yr if wide else "\u2019" + yr[2:], 13, DIM, "middle")
    return frame(W, H, body)

def pic(name, alt, svg_m, svg_w):
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"{name}.svg").write_text(svg_m, encoding="utf-8"); (OUT / f"{name}_rong.svg").write_text(svg_w, encoding="utf-8")
    w, h = svg_m.split('viewBox="0 0 ')[1].split('"')[0].split()
    ww, wh = svg_w.split('viewBox="0 0 ')[1].split('"')[0].split()
    return (f'<picture class="ln-ch"><source media="(min-width:761px)" srcset="img/ln/{name}_rong.svg?v=5" width="{ww}" height="{wh}">'
            f'<img src="img/ln/{name}.svg?v=5" width="{w}" height="{h}" alt="{alt}"></picture>')

panels = []
for name, lv in LV:
    scaled = lambda sys_, f: [(t, p * f) for t, p in trades(sys_, lv)]
    for k, sys_ in (("Capital", "cap"), ("Gold", "gold")):   # CSV phải khớp bảng số gốc
        assert abs(stats(trades(sys_, lv), 100000)["net"] - data[f"Wistone {k} | {name}"]["net_usd"]) < 1, (k, name)
    cap, gold = stats(scaled("cap", VON / 100000), VON), stats(scaled("gold", VON / 100000), VON)
    half = VON / 2 / 100000
    both = stats(sorted(scaled("cap", half) + scaled("gold", half)), VON)
    cap_half, gold_half = stats(scaled("cap", half), VON / 2), stats(scaled("gold", half), VON / 2)
    one = {k: data[f"Wistone {k} | {name}"] for k in ("Capital", "Gold")}
    def card(title, sub, s, extra="", cls=""):
        return (f'<article class="ln-c{cls}"><h3>{title}</h3><p class="ln-s">{sub}</p><p class="ln-n">+{vn(s["pct"],1)}%</p>'
                f'<p class="ln-u">+{vn(s["net"])} USD trong 7 năm</p><dl><dt>Sụt giảm lớn nhất, lệnh đã đóng</dt><dd>{vn(s["dd"],1)}%</dd>{extra}</dl></article>')
    def open_dd(k):
        return f'<dt>Tính cả lệnh đang mở</dt><dd>{vn(one[k]["max_equity_drawdown_pct"],1)}%</dd>'
    bank_net = VON * BANK * len(YEARS)   # không lãi kép, giống hai hệ thống
    cm, gm = monthly(scaled("cap", half)), monthly(scaled("gold", half))
    charts = (pic(f"song_song_{lv}", f"Mức {name}: hai hệ thống chạy song song lãi {vn(both['net'])} USD, gửi ngân hàng lãi {vn(bank_net)} USD", line_chart(cm, gm, False), line_chart(cm, gm, True))
              + pic(f"tung_nam_{lv}", f"Mức {name}: lãi từng năm của hai hệ thống so với gửi ngân hàng", bar_chart([cap_half["years"][y] for y in YEARS], [gold_half["years"][y] for y in YEARS], False), bar_chart([cap_half["years"][y] for y in YEARS], [gold_half["years"][y] for y in YEARS], True)))
    bank_card = (f'<article class="ln-c ln-bank"><h3>Gửi ngân hàng</h3><p class="ln-s">7%/năm · vốn 10.000 USD, mỗi năm 700 USD</p><p class="ln-n">+{vn(bank_net / VON * 100, 1)}%</p>'
                 f'<p class="ln-u">+{vn(bank_net)} USD trong 7 năm</p><dl><dt>Gốc</dt><dd>Không sụt giảm</dd></dl></article>')
    diff = both["net"] - bank_net
    verdict = (f"nhiều hơn gửi ngân hàng <b>{vn(diff)} USD</b>" if diff > 0 else f"<b>ít hơn gửi ngân hàng {vn(-diff)} USD</b>")
    rows = "".join(f'<tr><th scope="row">{y}</th><td>+{vn(cap_half["years"][y])}</td><td>+{vn(gold_half["years"][y])}</td><td><b>+{vn(both["years"][y])}</b></td></tr>' for y in YEARS)
    panels.append(f'<div class="ln-p" data-lv="{lv}"{"" if lv == 3 else " hidden"}><div class="ln-g">'
        + card("Wistone Capital", "Nasdaq 100 · vốn 10.000 USD", cap, open_dd("Capital"))
        + card("Wistone Gold", "Vàng XAUUSD · vốn 10.000 USD", gold, open_dd("Gold"))
        + card("Chạy song song", "Vốn 10.000 USD, mỗi hệ 5.000", both, cls=" ln-both")
        + bank_card
        + f'</div><p class="ln-why">Chạy cả hai: lãi <b>+{vn(both["net"])} USD</b>, sụt giảm trên tổng vốn <b>{vn(both["dd"],1)}%</b>, thấp hơn Capital ({vn(cap["dd"],1)}%) và Gold ({vn(gold["dd"],1)}%) chạy riêng. Sau 7 năm {verdict}.</p>{charts}'
        + f'<div class="tbw"><table class="tb"><caption>Lãi từng năm khi chạy song song (USD), mức {name}, mỗi hệ 5.000</caption><thead><tr><th scope="col">Năm</th><th scope="col">Capital</th><th scope="col">Gold</th><th scope="col">Cả hai</th></tr></thead><tbody>{rows}</tbody></table></div></div>')

tabs = "".join(f'<button type="button" data-lvb="{lv}" aria-pressed="{"true" if lv == 3 else "false"}">{n}</button>' for n, lv in LV)
def figs(key, title):
    return (f'<details class="ln-d"{" open" if key == "ket_hop" else ""}><summary>Biểu đồ {title}</summary>'
            + "".join(f'<a href="img/ln/{key}_{k}_vi.svg" target="_blank" rel="noopener"><img src="img/ln/{key}_{k}_vi.svg" width="1000" height="520" loading="lazy" alt="{title}: {a}"></a>'
                      for k, a in (("so_du", "đường số dư"), ("nam", "lãi từng năm"), ("sut_giam", "sụt giảm"))) + '</details>')

block = (f'<!--ln--><section id="loi-nhuan" class="v2 dark"><div class="q-w"><p class="eyebrow">Kết quả 2020 – 2026</p><h2>Hai hệ thống, <span>bảy năm số liệu.</span></h2>'
    f'<p class="ln-note">Mô phỏng trên dữ liệu quá khứ, không phải tài khoản thật. Kết quả quá khứ không bảo đảm tương lai. Số trên vốn 10.000 USD là quy đổi theo tỷ lệ, chưa chạy thử riêng: tài khoản nhỏ có thể không vào được lệnh (Gold gợi ý từ 25.000 USD).</p>'
    f'<div class="pz-sw ln-sw" role="group" aria-label="Chọn mức rủi ro">{tabs}</div>{"".join(panels)}'
    f'<p class="cta"><a class="btn main" href="#goi">Sở hữu Capital</a><a class="btn" href="#goi-gold">Sở hữu Gold</a></p>'
    + figs("capital", "Wistone Capital") + figs("gold", "Wistone Gold")
    + '<p class="ln-foot">Nguồn: MetaTrader 5 Strategy Tester, máy chủ demo Exness, đã tính spread, phí và swap, khớp trễ 200 ms. Vốn cố định, không lãi kép. Vàng: chỉ 14% giai đoạn có tick thật, phần còn lại dựng từ nến phút. Loại tài khoản khác cho số khác. Mục chạy song song cộng hai tài khoản theo thứ tự thời gian, sụt giảm tính trên lệnh đã đóng. Biểu đồ đường lấy theo cuối tháng. Số gốc mô phỏng trên 100.000 USD mỗi hệ, quy về vốn 10.000 USD theo tỷ lệ. Ngân hàng: giả định lãi 7%/năm, không lãi kép, áp cho cả 7 năm; tiền gửi có bảo hiểm trong hạn mức, còn giao dịch có thể mất vốn. Chưa trừ giá mua hệ thống.</p></div></section><!--/ln-->')

s = page.read_text(encoding="utf-8")
if "<!--ln-->" in s:
    a, b = s.index("<!--ln-->"), s.index("<!--/ln-->") + len("<!--/ln-->"); s = s[:a] + block + s[b:]
else:
    a = s.index('<nav class="qnav"'); s = s[:a] + block + "\n" + s[a:]
page.write_text(s, encoding="utf-8")
