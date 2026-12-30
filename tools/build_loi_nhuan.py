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

panels = []
for name, lv in LV:
    cap, gold = stats(trades("cap", lv), 100000), stats(trades("gold", lv), 100000)
    both = stats(sorted(trades("cap", lv) + trades("gold", lv)), 200000)
    one = {k: data[f"Wistone {k} | {name}"] for k in ("Capital", "Gold")}
    for k, s in (("Capital", cap), ("Gold", gold)):
        assert abs(s["net"] - one[k]["net_usd"]) < 1, (k, name)   # CSV phải khớp bảng số
    def card(title, sub, s, extra="", cls=""):
        return (f'<article class="ln-c{cls}"><h3>{title}</h3><p class="ln-s">{sub}</p><p class="ln-n">+{vn(s["pct"],1)}%</p>'
                f'<p class="ln-u">+{vn(s["net"])} USD trong 7 năm</p><dl><dt>Sụt giảm lớn nhất, lệnh đã đóng</dt><dd>{vn(s["dd"],1)}%</dd>{extra}</dl></article>')
    def open_dd(k):
        return f'<dt>Tính cả lệnh đang mở</dt><dd>{vn(one[k]["max_equity_drawdown_pct"],1)}%</dd>'
    rows = "".join(f'<tr><th scope="row">{y}</th><td>+{vn(cap["years"][y])}</td><td>+{vn(gold["years"][y])}</td><td><b>+{vn(both["years"][y])}</b></td></tr>' for y in YEARS)
    panels.append(f'<div class="ln-p" data-lv="{lv}"{"" if lv == 3 else " hidden"}><div class="ln-g">'
        + card("Wistone Capital", "Nasdaq 100 · vốn 100.000 USD", cap, open_dd("Capital"))
        + card("Wistone Gold", "Vàng XAUUSD · vốn 100.000 USD", gold, open_dd("Gold"))
        + card("Chạy song song", "Hai tài khoản · tổng 200.000 USD", both, cls=" ln-both")
        + f'</div><p class="ln-why">Chạy cả hai: lãi <b>+{vn(both["net"])} USD</b>, sụt giảm trên tổng vốn <b>{vn(both["dd"],1)}%</b>, thấp hơn Capital ({vn(cap["dd"],1)}%) và Gold ({vn(gold["dd"],1)}%) chạy riêng.</p>'
        + f'<div class="tbw"><table class="tb"><caption>Lãi từng năm (USD), mức {name}</caption><thead><tr><th scope="col">Năm</th><th scope="col">Capital</th><th scope="col">Gold</th><th scope="col">Cả hai</th></tr></thead><tbody>{rows}</tbody></table></div></div>')

tabs = "".join(f'<button type="button" data-lvb="{lv}" aria-pressed="{"true" if lv == 3 else "false"}">{n}</button>' for n, lv in LV)
def figs(key, title):
    return (f'<details class="ln-d"{" open" if key == "ket_hop" else ""}><summary>Biểu đồ {title}</summary>'
            + "".join(f'<a href="img/ln/{key}_{k}_vi.svg" target="_blank" rel="noopener"><img src="img/ln/{key}_{k}_vi.svg" width="1000" height="520" loading="lazy" alt="{title}: {a}"></a>'
                      for k, a in (("so_du", "đường số dư"), ("nam", "lãi từng năm"), ("sut_giam", "sụt giảm"))) + '</details>')

block = (f'<!--ln--><section id="loi-nhuan" class="v2 dark"><div class="q-w"><p class="eyebrow">Kết quả 2020 – 2026</p><h2>Hai hệ thống, <span>bảy năm số liệu.</span></h2>'
    f'<p class="ln-note">Mô phỏng trên dữ liệu quá khứ, không phải tài khoản thật. Kết quả quá khứ không bảo đảm tương lai.</p>'
    f'<div class="pz-sw ln-sw" role="group" aria-label="Chọn mức rủi ro">{tabs}</div>{"".join(panels)}'
    f'<p class="cta"><a class="btn main" href="#goi">Sở hữu Capital</a><a class="btn" href="#goi-gold">Sở hữu Gold</a></p>'
    + figs("ket_hop", "chạy song song") + figs("capital", "Wistone Capital") + figs("gold", "Wistone Gold")
    + '<p class="ln-foot">Nguồn: MetaTrader 5 Strategy Tester, máy chủ demo Exness, đã tính spread, phí và swap, khớp trễ 200 ms. Vốn cố định, không lãi kép. Vàng: chỉ 14% giai đoạn có tick thật, phần còn lại dựng từ nến phút. Loại tài khoản khác cho số khác. Mục chạy song song cộng hai tài khoản theo thứ tự thời gian, sụt giảm tính trên lệnh đã đóng.</p></div></section><!--/ln-->')

s = page.read_text(encoding="utf-8")
if "<!--ln-->" in s:
    a, b = s.index("<!--ln-->"), s.index("<!--/ln-->") + len("<!--/ln-->"); s = s[:a] + block + s[b:]
else:
    a = s.index('<nav class="qnav"'); s = s[:a] + block + "\n" + s[a:]
page.write_text(s, encoding="utf-8")
