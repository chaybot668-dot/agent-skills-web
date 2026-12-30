# Dựng khối "Lợi nhuận" trên quant-trading.html từ số gốc chế độ tài khoản quỹ (du_lieu.json).
# Chạy: python3 -I tools/build_loi_nhuan.py <thư mục BAN_HANG/noi_dung>
import json, sys, pathlib

src = pathlib.Path(sys.argv[1]); page = pathlib.Path(__file__).resolve().parent.parent / "quant-trading.html"
data = json.load(open(src / "du_lieu.json", encoding="utf-8"))["ket_qua"]
LV = [("Bền vững", "ben_vung", 1), ("Cân bằng", "can_bang", 2), ("Tăng trưởng", "tang_truong", 3)]
YEARS = [str(y) for y in range(2020, 2027)]

def vn(x, d=0):
    return f"{x:,.{d}f}".replace(",", "_").replace(".", ",").replace("_", ".")

OUT = page.parent / "img" / "ln"
MONTHS = [f"{y}-{m:02d}" for y in YEARS for m in range(1, 13)]
C_CAP, C_GOLD, INK, DIM = "#3fa9f5", "#f5c542", "#ffffff", "#a9a395"

def monthly(v):
    out, acc = [0.0], 0.0
    for m in MONTHS:
        acc += v["theo_thang_usd"].get(m, 0); out.append(acc)
    return out

def ax(v): return f"{v // 1000}k" if v else "0"
def kf(v): return f"{round(v):,}".replace(",", ".")

def text(x, y, t, size, fill=INK, anchor="start", weight=600):
    return f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" fill="{fill}" text-anchor="{anchor}" font-weight="{weight}">{t}</text>'

def frame(W, H, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Inter,Segoe UI,Roboto,Arial,sans-serif">'
            f'<rect width="{W}" height="{H}" rx="18" fill="#0b0b0f"/>{body}</svg>')

def legend(x, y, step, size):
    out = ""
    for i, (n, c) in enumerate((("NASDAQ", C_CAP), ("GOLD", C_GOLD))):
        cx, cy = x + step[0] * i, y + step[1] * i
        out += f'<rect x="{cx}" y="{cy - size + 3}" width="{size}" height="{size}" rx="3" fill="{c}"/>' + text(cx + size + 8, cy + 1, n, size + 1, DIM)
    return out

def line_chart(cap, gold, wide):
    W, H = (1100, 520) if wide else (400, 500)
    L, R, T, B = (64, 150, 96, 46) if wide else (44, 14, 162, 36)
    fs = 15 if wide else 13
    total = [a + b for a, b in zip(cap, gold)]
    top = (int(max(total) * 1.08 / 25000) + 1) * 25000
    n = len(total) - 1
    X = lambda i: L + (W - L - R) * i / n
    Y = lambda v: H - B - (H - T - B) * v / top
    path = lambda a: " ".join(f"{X(i):.1f},{Y(v):.1f}" for i, v in enumerate(a))
    body = text(L - (48 if wide else 30), 38, "Chạy song song Nasdaq + Vàng", 24 if wide else 19, weight=800)
    body += text(L - (48 if wide else 30), 64 if wide else 62, "Lãi cộng dồn, hai tài khoản quỹ 100.000 USD (USD)", fs, DIM)
    body += legend(520, 62, (180, 0), 14) if wide else legend(16, 92, (0, 22), 13)
    for v in range(0, top + 1, 25000):
        body += f'<line x1="{L}" x2="{W - R}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="#ffffff" stroke-opacity=".09"/>' + text(L - 8, Y(v) + 5, ax(v), fs - 1, DIM, "end")
    for j, yr in enumerate(YEARS):
        body += text(X(j * 12 + 6), H - 12, yr if wide else "\u2019" + yr[2:], fs - 1, DIM, "middle")
    body += f'<polygon points="{X(0):.1f},{Y(0):.1f} {path(cap)} {X(n):.1f},{Y(0):.1f}" fill="{C_CAP}" fill-opacity=".55"/>'
    body += f'<polygon points="{path(cap)} ' + " ".join(f"{X(i):.1f},{Y(total[i]):.1f}" for i in range(n, -1, -1)) + f'" fill="{C_GOLD}" fill-opacity=".55"/>'
    body += f'<polyline points="{path(total)}" fill="none" stroke="#fff3c4" stroke-width="{5 if wide else 4}" stroke-linejoin="round"/>'
    for a, c, name in ((total, "#fff3c4", "Cả hai"),):
        body += f'<circle cx="{X(n):.1f}" cy="{Y(a[-1]):.1f}" r="6" fill="{c}"/>'
        if wide:
            body += text(X(n) + 14, Y(a[-1]) - 2, "+" + kf(a[-1]), 28, c, weight=800) + text(X(n) + 14, Y(a[-1]) + 18, name, 14, DIM)
        else:
            body += '<g stroke="#0b0b0f" stroke-width="5" paint-order="stroke">' + text(X(n) - 8, Y(a[-1]) - 12, f"{name} +{kf(a[-1])}", 17, c, "end", 800) + '</g>'
    return frame(W, H, body)

def bar_chart(cy, gy, wide):
    W, H = (1100, 460) if wide else (400, 440)
    L, R, T, B = (64, 20, 110, 46) if wide else (48, 8, 158, 36)
    step = 5000 if max(c + g for c, g in zip(cy, gy)) < 20000 else 10000
    top = (int(max(c + max(g, 0) for c, g in zip(cy, gy)) * 1.1 / step) + 1) * step
    low = -step if min(gy) < 0 else 0
    Y = lambda v: H - B - (H - T - B) * (v - low) / (top - low)
    slot = (W - L - R) / len(YEARS); bw = slot * .62
    body = text(16, 38, "Lãi từng năm: Nasdaq + Vàng", 24 if wide else 18, weight=800)
    body += text(16, 64, "Hai tài khoản quỹ 100.000 USD (USD)", 15 if wide else 13, DIM)
    body += legend(520, 64, (180, 0), 14) if wide else legend(16, 92, (0, 22), 13)
    for v in range(low, top + 1, step):
        body += f'<line x1="{L}" x2="{W - R}" y1="{Y(v):.1f}" y2="{Y(v):.1f}" stroke="#ffffff" stroke-opacity="{".35" if v == 0 else ".09"}"/>' + text(L - 6, Y(v) + 5, ax(v), 12, DIM, "end")
    for i, yr in enumerate(YEARS):
        x = L + slot * i + slot * .19
        c, g = cy[i], gy[i]
        body += f'<rect x="{x:.1f}" y="{Y(c):.1f}" width="{bw:.1f}" height="{Y(0) - Y(c):.1f}" fill="{C_CAP}"/>'
        a, b = (c + g, c) if g >= 0 else (0, g)
        body += f'<rect x="{x:.1f}" y="{Y(a):.1f}" width="{bw:.1f}" height="{Y(b) - Y(a):.1f}" fill="{C_GOLD}"/>'
        body += text(x + bw / 2, Y(c + max(g, 0)) - 8, f"{(c + g) / 1000:.1f}k".replace(".", ","), 18 if wide else 13, "#fff3c4", "middle", 800)
        body += text(x + bw / 2, H - 12, yr if wide else "\u2019" + yr[2:], 13, DIM, "middle")
    return frame(W, H, body)

def pic(name, alt, svg_m, svg_w):
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / f"{name}.svg").write_text(svg_m, encoding="utf-8"); (OUT / f"{name}_rong.svg").write_text(svg_w, encoding="utf-8")
    w, h = svg_m.split('viewBox="0 0 ')[1].split('"')[0].split()
    ww, wh = svg_w.split('viewBox="0 0 ')[1].split('"')[0].split()
    return (f'<picture class="ln-ch"><source media="(min-width:761px)" srcset="img/ln/{name}_rong.svg?v=9" width="{ww}" height="{wh}">'
            f'<img src="img/ln/{name}.svg?v=9" width="{w}" height="{h}" alt="{alt}"></picture>')

panels = []
for name, key, lv in LV:
    cap, gold, both = data["capital"][key], data["gold"][key], data["ket_hop"][key]
    assert abs(cap["tong_loi_usd"] + gold["tong_loi_usd"] - both["tong_loi_usd"]) <= 2
    def card(title, sub, v, cls=""):
        return (f'<article class="ln-c{cls}"><h3>{title}</h3><p class="ln-s">{sub}</p><p class="ln-n">+{vn(v["tong_loi_pct"],1)}%</p>'
                f'<p class="ln-u">+{vn(v["tong_loi_usd"])} USD trong 7 năm</p><dl><dt>Trung bình mỗi năm</dt><dd>{vn(v["loi_tb_nam_pct"],1)}%</dd>'
                f'<dt>Sụt giảm lớn nhất*</dt><dd>{vn(v["sut_giam_lon_nhat_pct"],1)}%</dd></dl></article>')
    money = lambda v: ("+" if v >= 0 else "−") + vn(abs(v))
    charts = (pic(f"song_song_{lv}", f"Mức {name}: hai hệ thống chạy song song lãi {vn(both['tong_loi_usd'])} USD", line_chart(monthly(cap), monthly(gold), False), line_chart(monthly(cap), monthly(gold), True))
              + pic(f"tung_nam_{lv}", f"Mức {name}: lãi từng năm của hai hệ thống", bar_chart([cap["theo_nam_usd"][y] for y in YEARS], [gold["theo_nam_usd"][y] for y in YEARS], False), bar_chart([cap["theo_nam_usd"][y] for y in YEARS], [gold["theo_nam_usd"][y] for y in YEARS], True)))
    rows = "".join(f'<tr><th scope="row">{y}</th><td>{money(cap["theo_nam_usd"][y])}</td><td>{money(gold["theo_nam_usd"][y])}</td><td><b>{money(both["theo_nam_usd"][y])}</b></td></tr>' for y in YEARS)
    panels.append(f'<div class="ln-p" data-lv="{lv}"{"" if lv == 3 else " hidden"}><div class="ln-g">'
        + card("Chạy song song", "Hai tài khoản quỹ · tổng 200.000 USD", both, " ln-both")
        + card("Quant Trading — NASDAQ", "Nasdaq 100 · tài khoản quỹ 100.000 USD", cap)
        + card("Quant Trading — GOLD", "Vàng XAUUSD · tài khoản quỹ 100.000 USD", gold)
        + f'</div><p class="ln-why">Chạy cả hai: lãi <b>+{vn(both["tong_loi_usd"])} USD</b>, sụt giảm trên tổng vốn <b>{vn(both["sut_giam_lon_nhat_pct"],1)}%</b>, thấp hơn NASDAQ ({vn(cap["sut_giam_lon_nhat_pct"],1)}%) và GOLD ({vn(gold["sut_giam_lon_nhat_pct"],1)}%) chạy riêng.</p>{charts}'
        + f'<div class="tbw"><table class="tb"><caption>Lãi từng năm (USD), mức {name}</caption><thead><tr><th scope="col">Năm</th><th scope="col">NASDAQ</th><th scope="col">GOLD</th><th scope="col">Cả hai</th></tr></thead><tbody>{rows}</tbody></table></div></div>')

tabs = "".join(f'<button type="button" data-lvb="{lv}" aria-pressed="{"true" if lv == 3 else "false"}">{n}</button>' for n, _, lv in LV)
def figs(key, title):
    return (f'<details class="ln-d"><summary>Biểu đồ {title}</summary>'
            + "".join(f'<a href="img/ln/{key}_{k}_vi.png" target="_blank" rel="noopener"><img src="img/ln/{key}_{k}_vi.png" loading="lazy" alt="{title}: {a}"></a>'
                      for k, a in (("von", "đường lợi nhuận"), ("nam", "lãi từng năm"))) + '</details>')

block = (f'<!--ln--><section id="loi-nhuan" class="v2 dark"><div class="q-w"><p class="eyebrow">Kết quả 2020 – 2026</p><h2>Hai hệ thống, <span>bảy năm số liệu.</span></h2>'
    f'<p class="ln-note">Mô phỏng trên dữ liệu quá khứ, không phải tài khoản thật. Kết quả quá khứ không bảo đảm tương lai. Số tính ở chế độ tài khoản quỹ; dùng trên tài khoản quỹ cần <a href="#goi-quy"><u>gói quỹ</u></a>.</p>'
    f'<div class="pz-sw ln-sw" role="group" aria-label="Chọn mức rủi ro">{tabs}</div>{"".join(panels)}'
    f'<p class="cta"><a class="btn main" href="#goi">Sở hữu NASDAQ</a><a class="btn" href="#goi-gold">Sở hữu GOLD</a></p>'
    + figs("capital", "Quant Trading — NASDAQ") + figs("gold", "Quant Trading — GOLD")
    + '<p class="ln-foot">*Sụt giảm tính theo lệnh đã đóng, lúc lệnh còn mở có thể sâu hơn. Phần trăm sụt giảm tính trên vốn ban đầu. Cách tính: chế độ cầm tài khoản quỹ, tính từ danh sách lệnh, có giảm cỡ lệnh khi đang sụt giảm, không lãi kép, đã trừ spread và hoa hồng, chưa tính trượt giá. Chưa trừ giá mua hệ thống, phí thi quỹ và phần quỹ chia.</p></div></section><!--/ln-->')

s = page.read_text(encoding="utf-8")
if "<!--ln-->" in s:
    a, b = s.index("<!--ln-->"), s.index("<!--/ln-->") + len("<!--/ln-->"); s = s[:a] + block + s[b:]
else:
    a = s.index('<nav class="qnav"'); s = s[:a] + block + "\n" + s[a:]
page.write_text(s, encoding="utf-8")
