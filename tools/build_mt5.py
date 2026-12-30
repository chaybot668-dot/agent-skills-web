#!/usr/bin/env python3
"""Dựng trang mt5/ (Wistone Capital, Wistone Gold) từ thư mục noi_dung của repo bot.
Số liệu lấy thẳng từ du_lieu.json, hướng dẫn lấy từ các tệp .md. Dùng: python3 tools/build_mt5.py <noi_dung>"""
import html, json, pathlib, re, sys
from PIL import Image

SRC = pathlib.Path(sys.argv[1])
OUT = pathlib.Path(__file__).resolve().parent.parent / "mt5"
D = json.loads((SRC / "du_lieu.json").read_text(encoding="utf-8"))["ket_qua"]
V = "2"
MODES = [("ben_vung", "Bền vững", "Steady"), ("can_bang", "Cân bằng", "Balanced"), ("tang_truong", "Tăng trưởng", "Growth")]

def bi(vi, en, tag="span"):
    return f'<{tag} class="vi" lang="vi">{vi}</{tag}><{tag} class="en" lang="en">{en}</{tag}>'

def num(x, lang, dec=0):
    s = f"{x:,.{dec}f}"
    return s.translate(str.maketrans(",.", ".,")) if lang == "vi" else s

def both(x, dec=0, suf=""):
    return bi(num(x, "vi", dec) + suf, num(x, "en", dec) + suf)

SIM = bi("Mô phỏng trên dữ liệu quá khứ, không phải tài khoản thật. Kết quả quá khứ không bảo đảm tương lai.",
         "Backtest on historical data, not a live account. Past results do not guarantee future results.")
DD = bi("*Sụt giảm tính theo lệnh đã đóng, lúc lệnh còn mở có thể sâu hơn.",
        "*Drawdown on closed trades; with open trades it can be deeper.")
METHOD = bi("Cách tính: chế độ cầm tài khoản quỹ, tính từ danh sách lệnh, có giảm cỡ lệnh khi đang sụt giảm, không lãi kép, đã trừ spread và hoa hồng, chưa tính trượt giá.",
            "Method: funded-account mode, computed from the trade list, position size reduced during drawdowns, no compounding, spread and commission deducted, slippage not included.")
RISK = bi("<b>Cảnh báo rủi ro:</b> giao dịch có thể làm bạn mất tiền. Số trên trang này là mô phỏng trên dữ liệu quá khứ, không phải tài khoản thật. Kết quả quá khứ không bảo đảm tương lai.",
          "<b>Risk warning:</b> trading can lose money. Figures on this site are a backtest on historical data, not a live account. Past results do not guarantee future results.")

def table(key):
    R = [D[key][m] for m, _, _ in MODES]
    rows = [
        (bi("Rủi ro mỗi lệnh", "Risk per trade"), [bi(f"{num(r['rui_ro_moi_lenh_pct'],'vi',2).rstrip('0').rstrip(',')}%", f"{r['rui_ro_moi_lenh_pct']:g}%") for r in R]),
        (bi("Lợi nhuận (USD)", "Profit (USD)"), [both(r["tong_loi_usd"]) for r in R]),
        (bi("Lợi nhuận 7 năm", "7-year return"), [both(r["tong_loi_pct"], 1, "%") for r in R]),
        (bi("Trung bình mỗi năm", "Average per year"), [both(r["loi_tb_nam_pct"], 1, "%") for r in R]),
        (bi("Sụt giảm lớn nhất*", "Largest drawdown*"), [both(r["sut_giam_lon_nhat_pct"], 1, "%") for r in R]),
        (bi("Hệ số lợi nhuận", "Profit factor"), [both(r["he_so_loi"], 2) for r in R]),
        (bi("Số lệnh", "Trades"), [both(r["so_lenh"]) for r in R]),
        (bi("Tỷ lệ lệnh thắng", "Win rate"), [both(r.get("ty_le_thang_pct", r.get("ty_le_thang")), 1, "%") for r in R]),
        (bi("Tháng lãi / lỗ", "Winning / losing months"), [f"{r['thang_co_lai']} / {r['thang_lo']}" for r in R]),
    ]
    head = "".join(f'<th scope="col">{bi(v, e)}</th>' for _, v, e in MODES)
    body = "".join(f'<tr><th scope="row">{n}</th>' + "".join(f"<td>{c}</td>" for c in cs) + "</tr>" for n, cs in rows)
    cap = D[key]["ben_vung"]["von_usd"]
    return (f'<p class="sim">{SIM}</p><p class="muted">{bi("Vốn " + num(cap,"vi") + " USD, 01/2020 đến 28/12/2026", "Capital " + num(cap,"en") + " USD, 01/2020 to 28/12/2026")}</p>'
            f'<div class="tw"><table><thead><tr><th></th>{head}</tr></thead><tbody>{body}</tbody></table></div><p class="muted">{DD}</p><p class="muted">{METHOD}</p>')

def charts(key, vi_name, en_name):
    out = ""
    for kind, vt, et in (("von", "đường lợi nhuận", "profit curve"), ("nam", "lợi nhuận từng năm", "profit by year")):
        figs = ""
        for lg, t, n in (("vi", vt, vi_name), ("en", et, en_name)):
            f = f"{key}_{kind}_{lg}"
            im = Image.open(SRC / "bieu_do" / f"{f}.png").convert("RGB")
            im.thumbnail((1600, 1600))
            im.save(OUT / "img" / f"{f}.webp", quality=86, method=6)
            figs += (f'<a class="{lg}" lang="{lg}" href="img/{f}.webp"><img src="img/{f}.webp" width="{im.width}" height="{im.height}" '
                     f'alt="{n}: {t}" loading="lazy" decoding="async"></a>')
        out += f'<figure>{figs}<figcaption>{SIM}</figcaption></figure>'
    return out + f'<p class="muted">{bi("Chạm vào biểu đồ để phóng to.", "Tap a chart to enlarge.")}</p>'

def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    return re.sub(r"\*\*([^*]+)\*\*", r"<b>\1</b>", s)

def md(text):
    """Markdown tối giản cho 4 tệp hướng dẫn; bỏ tiêu đề đầu và mục ghi chú cho người dựng trang."""
    out, lst, rows, skip = [], None, [], False
    def flush():
        nonlocal lst, rows
        if lst: out.append(f"</{lst}>"); lst = None
        if rows:
            h, *b = [r for r in rows if not re.fullmatch(r"\|[-| :]+\|", r)]
            cells = lambda r: [inline(c.strip()) for c in r.strip("|").split("|")]
            out.append('<div class="tw"><table class="guide"><thead><tr>' + "".join(f"<th>{c}</th>" for c in cells(h)) + "</tr></thead><tbody>"
                       + "".join("<tr>" + "".join(f"<td>{c}</td>" for c in cells(r)) + "</tr>" for r in b) + "</tbody></table></div>")
            rows = []
    for line in text.splitlines():
        s = line.strip()
        if s.startswith("## "):
            flush(); skip = "agent" in s or "page builder" in s
            if not skip: out.append(f"<h2>{inline(s[3:])}</h2>")
            continue
        if skip or s.startswith("# ") or s.startswith("©"): continue
        if not s: flush(); continue
        if s.startswith("|"):
            if lst: flush()
            rows.append(s); continue
        m = re.match(r"(-|\d+\.)\s+(.*)", s)
        if m:
            tag = "ul" if m[1] == "-" else "ol"
            if lst != tag:
                flush(); start = "" if tag == "ul" or m[1] == "1." else f' start="{m[1][:-1]}"'
                out.append(f"<{tag}{start}>"); lst = tag
            out.append(f"<li>{inline(m[2])}</li>"); continue
        flush(); out.append(f"<p>{inline(s)}</p>")
    flush()
    return "\n".join(out)

CSP = ("default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self'; font-src 'self'; img-src 'self'; "
       "connect-src 'self' https://qgmobyxanpfoclgpfwvm.supabase.co https://cloudflareinsights.com; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'")

def page(file, tvi, ten, body):
    nav = "".join(f'<a href="{h}"{" aria-current=page" if h == file else ""}>{t}</a>' for h, t in (
        ("./", bi("Tổng quan", "Overview")), ("capital.html", "Capital"), ("gold.html", "Gold"), ("./#dang-ky", bi("Đăng ký mua", "Register"))))
    (OUT / ("index.html" if file == "./" else file)).write_text(f'''<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title data-vi="{tvi}" data-en="{ten}">{tvi}</title>
<link rel="icon" type="image/png" href="../img/favicon-64.png">
<link rel="stylesheet" href="../fonts/fonts.css">
<link rel="stylesheet" href="mt5.css?v={V}">
<script src="mt5.js?v={V}" defer></script>
</head>
<body>
<header class="top"><a class="brand" href="../index.html"><img src="../img/logo-96.webp" alt="" width="20" height="32"> WISTONE CAPITAL</a>
<nav>{nav}</nav><button type="button" id="lg" aria-label="Language">EN</button></header>
<p class="risk">{RISK}</p>
<main>
{body}
</main>
<footer><p>{RISK}</p><p>© 2026 wistonecapital.com · <a href="../privacy.html">{bi("Quyền riêng tư", "Privacy")}</a></p></footer>
</body>
</html>
''', encoding="utf-8")

# Giá bán lẻ (đ), khớp bảng giá trên quant-trading.html. Gold mỗi gói thấp hơn Capital 1 triệu.
PRICES = {"capital": (6800000, 13700000, 22200000), "gold": (5800000, 12700000, 21200000)}

def plans(key, name):
    buy = "../quant-trading.html#goi" + ("-gold" if key == "gold" else "")
    cards = "".join(f'<article><h3>{bi(v, e)}</h3><p class="price">{bi(num(p, "vi") + "đ", "VND " + num(p, "en"))}</p><a class="btn" href="{buy}">{bi("Mua", "Buy")}</a></article>'
                    for (v, e), p in zip((("1 năm", "1 year"), ("3 năm", "3 years"), ("Trọn đời", "Lifetime")), PRICES[key]))
    return (f'<section><h2>{bi("Gói " + name, name + " plans")}</h2><div class="cards three">{cards}</div>'
            f'<p class="muted">{bi("Gói cho tài khoản giao dịch cá nhân. Thành viên Supreme được cả Wistone Capital và Wistone Gold theo thời hạn gói.", "For personal trading accounts. Supreme members get both Wistone Capital and Wistone Gold for their plan term.")} <a href="../supreme.html">Supreme</a></p></section>')

PRODUCTS = [
    ("capital", "Wistone Capital", "Hệ thống giao dịch tự động trên chỉ số Nasdaq 100 (MT5).", "Automated trading system on the Nasdaq 100 index (MT5).",
     "HUONG_DAN_Wistone_Capital_2.16.md", "GUIDE_Wistone_Capital_2.16_EN.md"),
    ("gold", "Wistone Gold", "Hệ thống giao dịch tự động trên vàng XAUUSD (MT5).", "Automated trading system on gold, XAUUSD (MT5).",
     "HUONG_DAN_WEB_Wistone_Gold.md", "GUIDE_WEB_Wistone_Gold_EN.md"),
]

cards = ""
for key, name, dvi, den, gvi, gen in PRODUCTS:
    r = [D[key][m] for m, _, _ in MODES]
    lines = "".join(f'<tr><th scope="row">{bi(v, e)}</th><td>{both(x["tong_loi_pct"],1,"%")}</td><td>{both(x["sut_giam_lon_nhat_pct"],1,"%")}</td></tr>' for (_, v, e), x in zip(MODES, r))
    cards += (f'<article><h2>{name}</h2><p>{bi(dvi, den)}</p><table><thead><tr><th></th><th>{bi("Lợi nhuận 7 năm", "7-year return")}</th><th>{bi("Sụt giảm lớn nhất*", "Largest drawdown*")}</th></tr></thead><tbody>{lines}</tbody></table>'
              f'<p class="sim">{SIM}</p><p class="muted">{DD}</p><a class="btn" href="{key}.html">{bi("Xem " + name, "See " + name)}</a> <a href="{key}-huong-dan.html">{bi("Hướng dẫn cài đặt", "Install guide")}</a></article>')
    page(f"{key}.html", f"{name} · WISTONE CAPITAL", f"{name} · WISTONE CAPITAL",
         f'<section class="hero"><h1>{name}</h1><p>{bi(dvi, den)} {bi("Không giữ lệnh qua đêm.", "No overnight positions.")}</p><p><a class="btn" href="./#dang-ky">{bi("Đăng ký mua", "Register")}</a> <a href="{key}-huong-dan.html">{bi("Hướng dẫn cài đặt", "Install guide")}</a></p></section>'
         f'<section><h2>{bi("Ba mức để chọn", "Three levels")}</h2>{table(key)}</section><section><h2>{bi("Biểu đồ", "Charts")}</h2>{charts(key, name, name)}</section>{plans(key, name)}')
    page(f"{key}-huong-dan.html", f"Hướng dẫn cài đặt {name}", f"{name} install guide",
         f'<article class="doc vi" lang="vi"><h1>Hướng dẫn cài đặt {name}</h1>{md((SRC / gvi).read_text(encoding="utf-8"))}</article>'
         f'<article class="doc en" lang="en"><h1>{name} install guide</h1>{md((SRC / gen).read_text(encoding="utf-8"))}</article>')

# Điểm mạnh số 3 và 4 phải đúng với dữ liệu, sai thì dừng.
for k in ("capital", "ket_hop"):
    for m, _, _ in MODES:
        assert all(v > 0 for v in D[k][m]["theo_nam_usd"].values()), (k, m)

STRONG = [("Bảy năm dữ liệu, 2020 đến 2026, đã trừ spread và hoa hồng.", "Seven years of data, 2020 to 2026, net of spread and commission."),
          ("Ba mức để khách chọn, cả hai hệ không giữ lệnh qua đêm.", "Three levels to choose from; neither system holds trades overnight."),
          ("Wistone Capital: năm nào trong 2020–2026 cũng dương ở cả ba mức (mô phỏng).", "Wistone Capital: every year from 2020 to 2026 was positive at all three levels (backtest)."),
          ("Ghép hai hệ trên hai tài khoản: năm nào cũng dương, sụt giảm thấp hơn từng hệ tính theo tổng vốn (mô phỏng).", "Both systems on two accounts: every year positive, with lower drawdown on total capital than either alone (backtest).")]

def field(name, vi, en, extra=""):
    return f'<label>{bi(vi, en)}<input name="{name}" maxlength="120" {extra}></label>'

form = f'''<section id="dang-ky"><h2>{bi("Đăng ký mua", "Register to buy")}</h2>
<p>{bi("Để lại thông tin, admin liên hệ lại và cấp mã kích hoạt sau khi bạn mua.", "Leave your details. The admin will contact you and issue the activation code after purchase.")}</p>
<form id="reg" novalidate><div class="grid">
{field("name", "Họ và tên", "Full name", 'autocomplete="name" required')}
{field("email", "Email", "Email", 'type="email" autocomplete="email" required')}
{field("contact", "Số Zalo / điện thoại / Telegram", "Zalo / phone / Telegram", 'required')}
{field("account", "Số tài khoản MT5", "MT5 account number", 'inputmode="numeric" required')}
{field("broker", "Tên sàn", "Broker", 'required')}
<label>{bi("Sản phẩm", "Product")}<select name="product"><option>Wistone Capital</option><option>Wistone Gold</option><option value="Capital + Gold">Capital + Gold</option></select></label>
</div><button class="btn" type="submit">{bi("Gửi đăng ký", "Send")}</button><p class="msg" role="status"></p>
<p class="muted">{bi("Chúng tôi chỉ dùng thông tin này để liên hệ và cấp mã.", "We only use these details to contact you and issue your code.")} <a href="../privacy.html">{bi("Quyền riêng tư", "Privacy")}</a></p></form></section>'''

page("./", "Wistone Capital và Wistone Gold · Hệ thống giao dịch tự động", "Wistone Capital and Wistone Gold · Automated trading systems",
     f'<section class="hero"><h1>{bi("Hai hệ thống giao dịch tự động cho MT5", "Two automated trading systems for MT5")}</h1><ul class="strong">'
     + "".join(f"<li>{bi(v, e)}</li>" for v, e in STRONG) + f'</ul><p class="sim">{SIM}</p></section><section class="cards two">{cards}</section>'
     f'<section><h2>{bi("Hai hệ trên hai tài khoản", "Both systems, two accounts")}</h2>{table("ket_hop")}{charts("ket_hop", "Kết hợp", "Combined")}</section>' + plans("capital", "Wistone Capital") + plans("gold", "Wistone Gold") + f'{form}')
