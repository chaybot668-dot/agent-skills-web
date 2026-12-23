# Sinh learn-light.css: chép mọi khai báo màu của khu học, đổi sang bảng màu sáng, giữ nguyên thứ tự cascade.
import re, sys, colorsys
EXTRA = """/* --- chỉnh tay --- */
html[data-theme=light] .ln-hero,html[data-theme=light] .ln-lkbox,html[data-theme=light] .sp-gift{--tx:#efe6d6;--tx2:rgba(239,230,214,.78);--tx3:rgba(239,230,214,.55);--s1:#fff3cf;--s2:#e9b44c}
html[data-theme=light] .ln-body,html[data-theme=light] .sp-host{color-scheme:light}\nhtml[data-theme=light] .ln-sbu b,html[data-theme=light] .ln-sbu b.pf-name{background:none;-webkit-text-fill-color:currentColor;color:#1d1710}\nhtml[data-theme=light] .sp-host .fm-wrap .pf-chip,html[data-theme=light] .sp-host .fm-wrap .pf-chip *{color:#1d1710}\nhtml[data-theme=light] .sp-host .fm-wrap .fm-title,html[data-theme=light] .ln-body .fm-wrap .fm-title,html[data-theme=light] .fm-wrap .fm-who.is-staff b,html[data-theme=light] .sp-ladder h3{background:linear-gradient(115deg,#8a5a0e,#b9771f 45%,#6b4708)!important;-webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent}\nhtml[data-theme=light] .sp-host .fm-wrap .fm-head-r button,html[data-theme=light] .sp-host .fm-wrap .fm-head-r button *{color:#1d1710;-webkit-text-fill-color:currentColor}"""
FILES = ["learn.css", "forum.css", "community.css", "sp-app.css"]
# các khối nổi bật giữ nền tối đen-vàng cả ở giao diện sáng
DARK = re.compile(r"\.ln-hero|\.ln-hero-art|\.ln-lkbox|\.ln-th\b|\.ln-th-bg|\.sp-gift|\.sp-gf")
COLOR = re.compile(r"#[0-9a-fA-F]{3,8}\b|rgba?\([^()]*\)|\b(?:white|black)\b(?![-\w])")
PROPS = re.compile(r"^(color|(-webkit-)?background(-color|-image|-clip|-position|-size|-repeat)?|-webkit-text-fill-color|border(-(top|right|bottom|left))?(-color)?|outline(-color)?|box-shadow|text-shadow|fill|stroke|caret-color|text-decoration-color|--[\w-]+)$")

def parse(c):
    c = c.lower()
    if c == "white": return 255,255,255,1.0
    if c == "black": return 0,0,0,1.0
    if c[0] == "#":
        h = c[1:]
        if len(h) in (3,4): h = "".join(x*2 for x in h)
        return int(h[0:2],16), int(h[2:4],16), int(h[4:6],16), (int(h[6:8],16)/255 if len(h)==8 else 1.0)
    p = [x for x in re.split(r"[,\s/]+", c[c.index("(")+1:-1]) if x]
    return int(float(p[0])), int(float(p[1])), int(float(p[2])), (float(p[3]) if len(p)>3 else 1.0)

def fmt(r,g,b,a):
    if a >= .999: return "#%02x%02x%02x" % (r,g,b)
    return "rgba(%d,%d,%d,%s)" % (r,g,b, ("%.2f"%a).rstrip("0").rstrip(".").lstrip("0") or "0")

def convert(c, kind):
    try: r,g,b,a = parse(c)
    except Exception: return c
    if a == 0: return c
    h,l,s = colorsys.rgb_to_hls(r/255,g/255,b/255)
    warm = .05 < h < .16
    if kind == "text":
        if l < .5: return c
        if max(r,g,b)-min(r,g,b) > 60:                      # chữ màu: làm đậm lại
            if warm: return fmt(138,90,14, max(a,.9))
            rr,gg,bb = colorsys.hls_to_rgb(h, .3, min(s,.8)); return fmt(int(rr*255),int(gg*255),int(bb*255), max(a,.9))
        return fmt(29,23,16, a if a >= .85 else min(.92, a*.5+.42))
    if kind == "bg":
        if r==g==b==255 and a < .5: return fmt(255,255,255, min(1, .45+a*5))
        if l < .24:
            if max(r,g,b) < 14 and a < .95: return fmt(255,255,255, min(.9, .2+a))
            nl = .975 - l*.25
            rr,gg,bb = colorsys.hls_to_rgb(.11, nl, .35); return fmt(int(rr*255),int(gg*255),int(bb*255), a)
        return c
    if kind == "line":
        if r==g==b==255: return fmt(70,52,20, min(.3, a*1.5))
        if l < .24: return fmt(70,52,20, .16*a)
        if warm and l < .9: return fmt(160,112,30, min(1, a*1.35))
        return c
    if kind == "shadow":
        if l < .24: return fmt(90,68,30, a*.2)
        if r==g==b==255: return fmt(255,255,255, a)
        return c
    return c

def kind_of(prop, value):
    if prop in ("color","fill","stroke","caret-color") or re.match(r"--(tx\d?|s1)$", prop): return "text"
    if prop.startswith("background") or prop in ("--ink2",): return "bg"
    if "shadow" in prop: return "shadow"
    if prop.startswith(("border","outline","text-decoration")) or prop == "--ln": return "line"
    if prop in ("--ru","--ru2"): return "bg"
    if prop == "--s2": return "text"
    return None

def blocks(css):
    i = 0
    while i < len(css):
        j = css.find("{", i)
        if j < 0: return
        head = css[i:j].strip().split(";")[-1].strip(); d = 1; k = j+1
        while d and k < len(css):
            d += {"{":1,"}":-1}.get(css[k],0); k += 1
        yield head, css[j+1:k-1]; i = k

def split_top(s, sep):
    out, d, cur = [], 0, ""
    for ch in s:
        if ch == "(": d += 1
        if ch == ")": d -= 1
        if ch == sep and d == 0: out.append(cur); cur = ""
        else: cur += ch
    return out + [cur]

def rules(css):
    out = []
    for head, body in blocks(css):
        if head.startswith(("@media","@supports")):
            inner = rules(body)
            if inner: out.append(head + "{\n" + "\n".join(inner) + "\n}")
            continue
        if head.startswith("@") or "data-theme" in head: continue
        sels = [x.strip() for x in split_top(head, ",") if x.strip()]
        decls = []
        for d in split_top(body, ";"):
            if ":" not in d: continue
            p, v = (x.strip() for x in d.split(":",1))
            if not PROPS.match(p): continue
            if p.startswith("--") and not COLOR.search(v): continue
            decls.append((p, v))
        if not decls: continue
        clip = any("background-clip" in p and "text" in v for p, v in decls)
        for dark in (False, True):
            group = [s for s in sels if bool(DARK.search(s)) == dark]
            if not group: continue
            parts = []
            for p, v in decls:
                k = None if dark else kind_of(p, v)
                if clip and k == "bg": k = "text"   # chữ tô gradient: làm đậm cho đọc được trên nền sáng
                if k and "url(" not in v.split(",")[0]:
                    v = COLOR.sub(lambda m: convert(m.group(0), k), v)
                parts.append(p + ":" + v)
            pref = [("html[data-theme=light]" + s[5:] if s.startswith(":root") else "html[data-theme=light] " + s) for s in group]
            out.append(",".join(pref) + "{" + ";".join(parts) + "}")
    return out

out = ["/* WISTONE — giao diện SÁNG cho khu học (lớp học, Supreme Lounge, cộng đồng).",
       "   Phần trên sinh tự động bằng tools/theme-light.py từ learn/forum/community/sp-app.css; sửa tay ở theme-light.py, đừng sửa file này. */"]
for f in FILES:
    css = re.sub(r"/\*.*?\*/", "", open(f, encoding="utf-8").read(), flags=re.S)
    out.append("/* --- %s --- */" % f); out += rules(css)
out.append(EXTRA)
open("learn-light.css","w",encoding="utf-8").write("\n".join(out) + "\n")
