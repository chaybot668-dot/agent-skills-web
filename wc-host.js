/* WISTONE CAPITAL — tên miền phụ và phiên đăng nhập dùng chung.
     wistonecapital.com          trang giới thiệu, thư viện công khai
     academy.wistonecapital.com  khu học viên (đăng nhập xong vào đây)
     supreme.wistonecapital.com  khu Supreme (diễn đàn riêng)
   AN TOÀN KHI CHƯA CẤU HÌNH: trang chỉ chuyển sang tên miền phụ khi tên miền phụ THỰC SỰ truy cập được (có kiểm tra trước, kết quả nhớ 12 giờ).
   Chưa dựng Cloudflare Worker thì mọi thứ vẫn chạy như cũ trên tên miền chính; không ai bị đưa tới trang hỏng.
   Ngoài tên miền thật (localhost, github.io, xem thử) không làm gì cả. Hướng dẫn: supabase/HUONG-DAN.md mục 18. */
(function () {
  "use strict";
  const ROOT = "wistonecapital.com", W = (window.WC = window.WC || {});
  const host = location.hostname.toLowerCase();
  const SUBS = ["academy", "supreme", "vn", "en"];   // vn / en: trang giới thiệu theo ngôn ngữ (tiếng Việt / tiếng Anh)
  const sub = SUBS.find(s => host === s + "." + ROOT);
  const area = sub || ((host === ROOT || host === "www." + ROOT) ? "main" : "");
  const prod = area !== "";
  const inCore = area === "academy" || area === "supreme";   // khu học viên / Supreme
  const origin = a => "https://" + (a === "main" ? "" : a + ".") + ROOT;
  const KEY = "wc_sub_ok", KEY_L = "wc_sub_lang", TTL_OK = 12 * 3600e3, TTL_BAD = 10 * 60e3;
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };

  /* ---------- tên miền phụ có truy cập được không (hai nhóm kiểm tra riêng: khu academy/supreme và trang theo ngôn ngữ vn/en) ---------- */
  function cached(key) {
    try { const o = JSON.parse(ls.get(key || KEY) || "null"); if (o && Date.now() - o.t < (o.ok ? TTL_OK : TTL_BAD)) return !!o.ok; } catch (e) { }
    return null;
  }
  let active = area === "academy" || area === "supreme" ? true : cached() === true;
  let langActive = area === "vn" || area === "en" ? true : cached(KEY_L) === true;
  function probe(cb, names, key) {   // nạp tệp wc-ping.js (rỗng) từ các tên miền phụ: chỉ khi nhận 200 và đúng là mã JS mới coi là sẵn sàng
    names = names || ["academy", "supreme"]; key = key || KEY;
    let left = names.length, ok = true; const done = r => { ok = ok && r; if (--left === 0) { ls.set(key, JSON.stringify({ ok, t: Date.now() })); cb(ok); } };
    names.forEach(a => {
      const s = document.createElement("script"); s.src = origin(a) + "/wc-ping.js?t=" + Date.now(); s.async = true; let fin = false;
      const end = r => { if (fin) return; fin = true; s.remove(); done(r); };
      s.onload = () => end(true); s.onerror = () => end(false); setTimeout(() => end(false), 6000);
      document.head.appendChild(s);
    });
  }

  /* ---------- địa chỉ từng khu ---------- */
  const PAGE = { academy: "account.html", supreme: "forum.html" };
  function areaUrl(a, rest) {   // rest: phần sau tên trang, ví dụ "?order=1" hoặc "#post"
    rest = rest || "";
    if (!prod || !active) return (PAGE[a] || "index.html") + rest;
    return origin(a) + "/" + (PAGE[a] || "") + rest;      // gốc "/" của tên miền phụ là landing (supreme.html, academy.html); trang ứng dụng nằm ở account.html, forum.html
  }
  W.host = { prod, area, active: () => active, areaUrl, origin };
  /* nơi quay lại sau khi đăng nhập Google: học viên vào khu academy; đăng nhập từ cổng Supreme thì quay lại Supreme */
  W.loginReturn = function (kind) {
    const a = kind === "supreme" ? "supreme" : "academy";
    return prod && active ? origin(a) + "/" : new URL(PAGE[a], location.href).href;
  };

  /* ---------- chuyển khu ---------- */
  const path = location.pathname.replace(/\/index\.html$/, "/");
  const target = () => {
    if (!prod || (!active && !inCore)) return "";
    const p = path.replace(/^\//, "");
    if (area !== "academy" && p === "academy.html") return origin("academy") + "/";
    if (area !== "supreme" && p === "supreme.html") return origin("supreme") + "/";
    if (area !== "academy" && p === "account.html") return areaUrl("academy");
    if (area !== "supreme" && p === "forum.html") return areaUrl("supreme");
    if (area !== "supreme" && p === "learn.html") return origin("supreme") + "/learn.html";
    if (inCore && /^(library|rankings|privacy|terms)\.html$/.test(p)) return mainBase() + "/" + p;   // trang công khai không nằm ở academy/supreme
    return "";
  };
  function go() { const t = target(); if (t) location.replace(t + location.search + location.hash); }
  go();   // đã biết tên miền phụ sẵn sàng: chuyển ngay, trước khi trang kịp vẽ

  /* ---------- viết lại liên kết "Khu thành viên", "Diễn đàn" sang đúng tên miền ---------- */
  const RE = /^(?:\.\/)?(account|forum)\.html([?#].*)?$/;
  const PUB = /^(?:\.\/)?(?:(index|library|rankings|privacy|terms)\.html)?([?#].*)?$/;   // trang công khai ở tên miền chính / vn / en
  function mainBase() {   // nơi đặt trang công khai: tên miền ngôn ngữ nếu đã sẵn sàng, không thì tên miền chính
    const l = typeof W.langPref === "function" ? (W.langPref() || detectLang()) : "";
    return langActive && l ? origin(l === "vi" ? "vn" : "en") : origin("main");
  }
  function rewritePub(root) {   // khu academy/supreme: "Trang chủ", "Thư viện"... phải đưa khách ra trang chính, không ở lại academy
    if (!inCore) return;
    const base = mainBase();
    (root || document).querySelectorAll("a[href]").forEach(a => {
      const h = a.dataset.wcPub || a.getAttribute("href") || ""; if (!h || h.charAt(0) === "#") return;   // dataset.wcPub: liên kết gốc, để đổi lại được khi đổi ngôn ngữ
      const m = PUB.exec(h); if (!m || (!m[1] && h !== "/" && h !== "./")) return;   // chỉ khi là tên trang công khai hoặc "/"
      a.dataset.wcPub = h;
      a.setAttribute("href", base + "/" + (m[1] && m[1] !== "index" ? m[1] + ".html" : "") + (m[2] || ""));
    });
  }
  W.relink = () => { rewritePub(); rewrite(); };   // gọi lại khi đổi ngôn ngữ
  function rewrite(root) {
    rewritePub(root);
    if (!prod || !active) return;
    (root || document).querySelectorAll('a[href]').forEach(a => {   // "Vào học": lớp học video luôn mở ở tên miền Supreme
      const lh = a.getAttribute("href") || ""; if (/^learn\.html(?:[?#].*)?$/.test(lh) && area !== "supreme") { a.setAttribute("href", origin("supreme") + "/" + lh); return; }
      const lm = /^(?:\.\/)?(academy|supreme)\.html([?#].*)?$/.exec(lh); if (lm && area !== lm[1]) { a.setAttribute("href", origin(lm[1]) + "/" + (lm[2] || "")); return; }   // trang giới thiệu Academy/Supreme: mở thẳng ở tên miền riêng, không chuyển hai lần
      const m = RE.exec(a.getAttribute("href") || ""); if (!m) return;
      const to = m[1] === "account" ? "academy" : "supreme";
      if (area === to) { a.setAttribute("href", "/" + PAGE[to] + (m[2] || "")); return; }
      a.setAttribute("href", origin(to) + "/" + PAGE[to] + (m[2] || ""));
    });
  }
  let raf = 0; const sched = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; rewrite(); }); };
  function start() { rewrite(); if ("MutationObserver" in window && document.body) new MutationObserver(sched).observe(document.body, { childList: true, subtree: true }); }
  if (prod) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start(); }
  if ((area === "main" || area === "vn" || area === "en") && cached() === null) {   // lần đầu (hoặc hết hạn nhớ): kiểm tra rồi mới bật
    const run = () => probe(ok => { if (ok && !active) { active = true; go(); rewrite(); } });
    if (document.readyState === "complete") setTimeout(run, 800); else window.addEventListener("load", () => setTimeout(run, 800));
  }

  /* ---------- LƯU PHIÊN ĐĂNG NHẬP DÙNG CHUNG GIỮA CÁC TÊN MIỀN PHỤ ----------
     Đăng nhập một lần ở academy thì supreme cũng đã đăng nhập. Phiên được lưu thành cookie trên .wistonecapital.com
     (SameSite=Lax, Secure), chia nhỏ để không vượt 4KB, mã hoá base64url để không phình kích thước.
     Phiên cũ đang nằm trong localStorage được chuyển sang tự động (không bắt đăng nhập lại).
     Lưu ý: cookie này đọc được bằng JavaScript như localStorage (giống mức rủi ro XSS); khác biệt là trình duyệt gửi nó kèm mọi request tới *.wistonecapital.com. */
  const CH = 3000, ATTR = "; Domain=." + ROOT + "; Path=/; SameSite=Lax; Secure";
  const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const b64 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64 = s => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));
  const ck = n => { const m = document.cookie.match(new RegExp("(?:^|; )" + n + "=([^;]*)")); return m ? m[1] : null; };
  const setCk = (n, v, days) => { document.cookie = n + "=" + v + ATTR + "; Max-Age=" + Math.round(days * 86400); };
  const delCk = n => { document.cookie = n + "=; Max-Age=0" + ATTR; };
  const delCkAny = n => { delCk(n); document.cookie = n + "=; Max-Age=0; Path=/"; };
  const nm = k => "wcs" + h32(k);
  /* ---------- GÓI ĐÃ SỞ HỮU (bộ nhớ hiển thị, dùng chung mọi khu) ----------
     Trang có máy chủ (khu học viên, lớp Supreme) ghi lại: a = hạng Academy (m3/m6/y1/admin), ae = hạn Academy (ms, 0 = trọn đời),
     s = gói Supreme (sp1/sp3/spl), se = hạn Supreme, pf = tài liệu mua lẻ. Trang công khai đọc để ẩn gói khách đã có và gợi ý bước tiếp theo.
     CHỈ để hiển thị: quyền thật vẫn do máy chủ kiểm. Trên tên miền thật lưu bằng cookie chung để mọi tên miền phụ cùng thấy. */
  const OWN = "wc_own";
  W.own = {
    get() {
      let o = null; try { o = JSON.parse(decodeURIComponent((prod ? ck(OWN) : ls.get(OWN)) || "null")); } catch (e) { o = null; }
      if (!o || typeof o !== "object") return { a: "", s: "", pf: [] };
      const live = e => e === 0 || (Number(e) > Date.now());
      return { a: o.a && live(o.ae) ? String(o.a) : "", ae: o.ae, s: o.s && live(o.se) ? String(o.s) : "", se: o.se, pf: Array.isArray(o.pf) ? o.pf : [] };
    },
    set(patch) {
      let o = {}; try { o = JSON.parse(decodeURIComponent((prod ? ck(OWN) : ls.get(OWN)) || "{}")) || {}; } catch (e) { o = {}; }
      Object.assign(o, patch || {}); const v = encodeURIComponent(JSON.stringify(o));
      if (prod) setCk(OWN, v, 30); else ls.set(OWN, v);
      W.own.mark();

    },
    clear() { if (prod) delCk(OWN); ls.del(OWN); W.own.mark(); },
    mark() { const o = W.own.get(), d = document.documentElement; if (o.a) d.dataset.ownA = o.a; else delete d.dataset.ownA; if (o.s) d.dataset.ownS = o.s; else delete d.dataset.ownS; },
  };
  W.own.mark();

  /* ---------- GIỎ HÀNG DÙNG CHUNG ----------
     members.js ghi bản sao giỏ (giỏ gốc nằm trong localStorage của từng tên miền) để khu học hiển thị. */
  const CARTM = "wc_cartm";
  W.cartm = {
    get() { try { const v = prod ? ck(CARTM) : ls.get(CARTM); return v ? JSON.parse(decodeURIComponent(v)) : null; } catch (e) { return null; } },
    set(o) { if (!o) { W.cartm.clear(); return; } const v = encodeURIComponent(JSON.stringify(o)); if (prod) setCk(CARTM, v, 30); else ls.set(CARTM, v); },
    clear() { if (prod) delCk(CARTM); ls.del(CARTM); },
  };

  /* ---------- ĐĂNG XUẤT DÙNG CHUNG ----------
     1) thu hồi phiên ở máy chủ (scope global: mọi thiết bị dùng refresh token này); lỗi mạng thì vẫn xoá phiên cục bộ
     2) xoá token đăng nhập (cookie chung + localStorage), bộ nhớ gói, cờ hạng, sessionStorage
     3) chuyển về trang chủ công khai đúng ngôn ngữ bằng location.replace (nút Back không trả lại trang thành viên) */
  W.logout = async function (sb) {
    try { if (sb) { const r = await sb.auth.signOut({ scope: "global" }); if (r && r.error) await sb.auth.signOut({ scope: "local" }); } } catch (e) { try { await sb.auth.signOut({ scope: "local" }); } catch (e2) { } }
    try { Object.keys(localStorage).forEach(k => { if (/^sb-.+-auth-token/.test(k) || /^(wc_tier|wc_fm_unread|wc_own|wc_pt|wc_pt_code|wc_share_pt|wc_cartm)$/.test(k)) localStorage.removeItem(k); }); } catch (e) { }
    try { (document.cookie || "").split("; ").forEach(c => { const n = c.split("=")[0]; if (/^wcs/.test(n) || n === "wc_own" || n === "wc_cartm") { delCkAny(n); } }); if (prod) setCk("wclo", "1", 400); } catch (e) { }
    try { sessionStorage.clear(); } catch (e) { }
    W.own.mark();
    const l = (typeof W.langPref === "function" && W.langPref()) || document.documentElement.lang || "en";
    const home = !prod ? "index.html" : (langActive ? origin(l === "vi" ? "vn" : "en") : origin("main")) + "/";
    location.replace(home + (home.indexOf("?") < 0 ? "?out=1" : ""));
  };
  W.authStorage = prod ? {
    getItem(k) {
      try {
        const n = ck(nm(k) + "_n");
        if (n) { let s = ""; for (let i = 0; i < +n; i++) { const c = ck(nm(k) + "_" + i); if (c == null) { s = null; break; } s += c; } if (s != null) return unb64(s); }
      } catch (e) { }
      const old = ls.get(k);                               // phiên cũ chưa chuyển sang cookie
      if (old != null && ck("wclo")) { ls.del(k); return null; }   // đã đăng xuất ở một khu nào đó: không hồi sinh phiên cũ còn sót trong localStorage của tên miền khác
      if (old != null) { try { this.setItem(k, old); } catch (e) { } }
      return old;
    },
    setItem(k, v) {
      const enc = b64(String(v)), parts = []; for (let i = 0; i < enc.length; i += CH) parts.push(enc.slice(i, i + CH));
      const prev = +(ck(nm(k) + "_n") || 0);
      parts.forEach((p, i) => setCk(nm(k) + "_" + i, p, 400)); setCk(nm(k) + "_n", String(parts.length), 400);
      for (let i = parts.length; i < prev; i++) delCk(nm(k) + "_" + i);
      ls.del(k);                                           // đã có bản dùng chung, bỏ bản cũ cho gọn
    },
    removeItem(k) { const prev = +(ck(nm(k) + "_n") || 0); for (let i = 0; i < prev; i++) delCk(nm(k) + "_" + i); delCk(nm(k) + "_n"); ls.del(k);
      if (/-auth-token$/.test(k)) { setCk("wclo", "1", 400); ["wc_tier", "wc_fm_unread"].forEach(ls.del); W.own.clear(); W.cartm.clear(); } },
  } : undefined;

  /* ---------- NGÔN NGỮ THEO TÊN MIỀN ----------
     vn.wistonecapital.com luôn là tiếng Việt, en.wistonecapital.com luôn là tiếng Anh.
     Khách vào tên miền chính: nếu hai tên miền ngôn ngữ ĐÃ truy cập được thì chuyển sang đúng tên miền theo lựa chọn của khách
     (đã chọn thủ công) hoặc theo ngôn ngữ trình duyệt. Chưa dựng thì ở yên như cũ (không ai bị đưa tới trang hỏng).
     Lựa chọn ngôn ngữ được ghi vào cookie dùng chung để academy/supreme hiển thị cùng ngôn ngữ. */
  const LANGCK = "wcl", okL = v => (v === "vi" || v === "en" ? v : "");
  const hostLang = area === "vn" ? "vi" : area === "en" ? "en" : "";
  const detectLang = () => { const L = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]; for (const x of L) { const c = String(x).toLowerCase(); if (c.startsWith("vi")) return "vi"; if (c.startsWith("en")) return "en"; } return "en"; };
  const explicitLang = () => (ls.get("langSrc") === "user" ? okL(ls.get("lang")) : "");
  const eligible = /^\/(?:(?:library|rankings|privacy|terms)\.html)?$/.test(path);   // chỉ các trang công khai; admin, tài khoản, diễn đàn không chuyển theo ngôn ngữ
  W.langPref = () => (prod ? hostLang || explicitLang() || okL(ck(LANGCK)) : explicitLang());
  W.langSave = l => { if (prod && okL(l)) setCk(LANGCK, l, 365); };
  W.langSwitch = l => {   // địa chỉ cần chuyển tới khi khách chọn ngôn ngữ l; rỗng = ở yên trang này
    if (!prod || !okL(l)) return "";
    if (isLangHost() && l !== hostLang) return origin(l === "vi" ? "vn" : "en") + location.pathname + location.search + location.hash;
    if (area === "main" && langActive && eligible) return origin(l === "vi" ? "vn" : "en") + location.pathname + location.search + location.hash;
    return "";
  };
  function isLangHost() { return area === "vn" || area === "en"; }
  function langGo() { if (area !== "main" || !langActive || !eligible) return; location.replace(origin((W.langPref() || detectLang()) === "vi" ? "vn" : "en") + location.pathname + location.search + location.hash); }
  langGo();
  if (((area === "main" && eligible) || inCore) && cached(KEY_L) === null) {   // lần đầu: kiểm tra hai tên miền ngôn ngữ rồi mới bật
    const runL = () => probe(ok => { if (ok && !langActive) { langActive = true; langGo(); if (W.relink) W.relink(); } }, ["vn", "en"], KEY_L);
    if (document.readyState === "complete") setTimeout(runL, 800); else window.addEventListener("load", () => setTimeout(runL, 800));
  }

  /* ---------- MÃ GIỚI THIỆU ĐỐI TÁC ----------
     ?ref=MA trên bất kỳ trang nào: nhớ 30 ngày (cookie dùng chung các tên miền phụ), đếm một lượt bấm.
     Khi khách đã đăng nhập, WC.refClaim(sb) gắn khách với đối tác (máy chủ tự kiểm tra: khách mới, không tự giới thiệu). */
  (function () {
    const RK = "wc_ref", okc = c => /^[A-Z0-9]{4,20}$/.test(c);
    const save = c => { try { if (prod) setCk(RK, c, 30); localStorage.setItem(RK, JSON.stringify({ c, t: Date.now() })); } catch (e) { } };
    const read = () => { try { const v = prod ? ck(RK) : null; if (v && okc(v)) return v; const j = JSON.parse(localStorage.getItem(RK) || "null"); if (j && okc(j.c) && Date.now() - j.t < 30 * 864e5) return j.c; } catch (e) { } return null; };
    const drop = () => { try { if (prod) delCk(RK); localStorage.removeItem(RK); } catch (e) { } };
    let q = null; try { q = new URLSearchParams(location.search).get("ref"); } catch (e) { }
    if (q) {
      const c = q.toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (okc(c)) {
        save(c);
        try { if (sessionStorage.getItem("wc_refc") !== c) { sessionStorage.setItem("wc_refc", c);
          fetch("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/partner_click", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", apikey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" }, body: JSON.stringify({ p_code: c }) }).catch(() => { });
          /* lượt vào từ link giới thiệu, ẩn danh (SQL v57): một lần mỗi phiên và mỗi mã; không IP, không cookie; tôn trọng Do Not Track. KHÔNG dùng để tính hoa hồng. */
          if (navigator.doNotTrack !== "1" && navigator.globalPrivacyControl !== true) {
            let sd = sessionStorage.getItem("wcs_sid"); if (!sd) { sd = Array.from(crypto.getRandomValues(new Uint8Array(8)), x => x.toString(16).padStart(2, "0")).join(""); sessionStorage.setItem("wcs_sid", sd); }
            const dm = /^#doc-([a-z0-9-]{2,60})$/.exec(location.hash);
            fetch("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/growth_log", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", apikey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" }, body: JSON.stringify({ p_event: "referral_visit", p_doc: dm ? dm[1] : null, p_ref: c, p_sid: sd, p_lang: document.documentElement.lang === "en" ? "en" : "vi" }) }).catch(() => { });
          } } } catch (e) { }
      }
    }
    W.refCode = read;
    /* quay lại đúng trang sau khi đăng nhập Google (đăng nhập luôn trả về khu thành viên) */
    const NK = "wc_next", safe = u => { try { const x = new URL(u, location.href); return (x.origin === location.origin || x.hostname === ROOT || x.hostname.endsWith("." + ROOT)) && x.protocol === location.protocol ? x.href : null; } catch (e) { return null; } };
    W.setNext = u => { const v = safe(u); if (!v) return; try { if (prod) setCk(NK, encodeURIComponent(v), 1 / 144); else localStorage.setItem(NK, JSON.stringify({ v, t: Date.now() })); } catch (e) { } };
    W.takeNext = () => { let v = null; try { if (prod) { const c = ck(NK); v = c ? decodeURIComponent(c) : null; delCk(NK); } else { const j = JSON.parse(localStorage.getItem(NK) || "null"); localStorage.removeItem(NK); v = j && Date.now() - j.t < 6e5 ? j.v : null; } } catch (e) { } v = v && safe(v); return v && v !== location.href ? v : null; };
    W.refClaim = async sb => {
      const c = read(); if (!c || !sb) return null;
      try { const r = await sb.rpc("partner_claim", { p_code: c }); const v = r && !r.error ? r.data : null;
        if (v && v !== "login") drop();   // đã xử lý xong (gắn được hoặc không đủ điều kiện): không gọi lại
        return v; } catch (e) { return null; }
    };
  })();

  /* ---------- THEO DÕI NGƯỜI DÙNG (SQL v64, xem ở Admin > Người dùng) ----------
     Ghi: khách mới (mã ngẫu nhiên, không IP), nguồn vào, tài liệu mở/đọc xong, giỏ hàng. Khách chưa đăng nhập bật Do Not Track thì không ghi.
     Chưa chạy SQL v64 thì các lệnh gọi lỗi âm thầm, web vẫn chạy bình thường. */
  (function () {
    const noop = () => { };
    W.track = { doc: noop, cart: noop, event: noop };
    if ((!prod && !window.__wcTrackTest) || /\/(admin|pay-stub|offline)(\.html)?$/.test(location.pathname)) return;
    const API = "https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/", KEY = "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71", TK = "sb-qgmobyxanpfoclgpfwvm-auth-token";
    const dnt = () => navigator.doNotTrack === "1" || navigator.globalPrivacyControl === true;
    function auth() {
      try { const j = JSON.parse((W.authStorage ? W.authStorage.getItem(TK) : localStorage.getItem(TK)) || "null"); if (j && j.access_token && j.user && (!j.expires_at || j.expires_at * 1000 > Date.now() + 5000)) return { t: j.access_token, u: j.user.id }; } catch (e) { }
      return null;
    }
    function vid() {
      let v = null; try { v = prod ? ck("wc_vid") : localStorage.getItem("wc_vid"); } catch (e) { }
      if (!v || !/^[a-f0-9]{16,32}$/.test(v)) {
        v = Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, "0")).join("");
        if (prod) setCk("wc_vid", v, 400); else ls.set("wc_vid", v);
      }
      return v;
    }
    function call(fn, body, a) {
      const h = { "Content-Type": "application/json", apikey: KEY }; if (a) h.Authorization = "Bearer " + a.t;
      try { fetch(API + fn, { method: "POST", keepalive: true, headers: h, body: JSON.stringify(body) }).catch(noop); } catch (e) { }
    }
    function source() {
      try {
        const q = new URLSearchParams(location.search).get("utm_source"); if (q) return q.slice(0, 80);
        const h = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : "";
        return !h || h === ROOT || h.endsWith("." + ROOT) || h === "accounts.google.com" || h.endsWith(".supabase.co") ? null : h;
      } catch (e) { return null; }
    }
    const src = source();   // lấy ngay: tham số trên địa chỉ có thể bị trang xóa sau đó
    function visit() {
      const a = auth(); if (!a && dnt()) return;
      const who = a ? a.u : "anon"; let was = null; try { was = sessionStorage.getItem("wc_tk"); } catch (e) { }
      if (was === who || (!a && was)) return;
      try { sessionStorage.setItem("wc_tk", who); } catch (e) { }
      call("track_visit", { p_vid: vid(), p_source: src, p_ref: W.refCode ? W.refCode() : null, p_landing: location.pathname.slice(0, 120), p_lang: document.documentElement.lang === "en" ? "en" : "vi", p_device: matchMedia("(max-width: 720px)").matches ? "mobile" : "desktop", p_new_session: !was }, a);
    }
    W.track = {
      doc(id, kind, finished) { const a = auth(); if (!a && dnt()) return; visit(); call("track_doc", { p_vid: vid(), p_doc: id, p_kind: kind, p_finished: !!finished }, a); },
      event(name) { if (dnt()) return; const k = "wc_ev_" + name; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, "1"); } catch (e) { } call("track_event", { p_vid: vid(), p_name: name, p_path: location.pathname.slice(0, 60) }, auth()); },
      cart(items) { const a = auth(); if (!a) return; const s = a.u + ":" + items.join(","); try { if (sessionStorage.getItem("wc_tkc") === s) return; sessionStorage.setItem("wc_tkc", s); } catch (e) { } call("track_cart", { p_items: items }, a); },
    };
    const run = () => { visit(); setTimeout(visit, 4000); setTimeout(visit, 15000); };   // đăng nhập Google xong phiên mới được lưu: thử lại để gắn khách với tài khoản
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
  })();

  /* ---------- NÚT ĐỐI TÁC NỔI ----------
     Mời mọi người "kiếm thêm thu nhập, trở thành đối tác". Chỉ hiện khi chương trình còn nhận đối tác mới (partner_settings.open).
     Trạng thái của chính người dùng (wc_pt) do trang đối tác ghi lại: đã duyệt thì nút dẫn tới bảng điều khiển, đang chờ thì báo đang chờ. */
  (function () {
    if (/\/(admin|pay-stub|partner)(\.html)?$/.test(location.pathname)) return;
    const vi = () => document.documentElement.lang !== "en", KEY = "wc_pt_pub", XK = "wc_ptx";
    let open = null;
    const st = () => { try { return localStorage.getItem("wc_pt") || "none"; } catch (e) { return "none"; } };
    const L = () => {
      const s = st();
      if (s === "approved") return vi() ? { k: "ĐỐI TÁC WISTONE", t: "Bảng điều khiển đối tác" } : { k: "WISTONE PARTNER", t: "Partner dashboard" };
      if (s === "pending") return vi() ? { k: "ĐỐI TÁC WISTONE", t: "Đơn đang chờ duyệt" } : { k: "WISTONE PARTNER", t: "Application pending" };
      if (FDI) return vi() ? { k: "KIẾM THÊM THU NHẬP", t: `Còn ${FDI.left}/${FDI.slots} suất hoa hồng ${FDI.pct}%` } : { k: "EARN EXTRA INCOME", t: `${FDI.left}/${FDI.slots} spots left at ${FDI.pct}%` };
      return vi() ? { k: "KIẾM THÊM THU NHẬP", t: "Trở thành đối tác" } : { k: "EARN EXTRA INCOME", t: "Become a partner" };
    };
    let FDI = null;
    async function load() {
      try { const j = JSON.parse(sessionStorage.getItem(KEY) || "null"); if (j && Date.now() - j.t < 120000) { FDI = j.f || null; return (open = j.o); } } catch (e) { }
      const H = { "Content-Type": "application/json", apikey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" };
      try {
        let d = null;
        try { const r = await fetch("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/partner_founder_public", { method: "POST", headers: H, body: "{}" }); d = r.ok ? await r.json() : null; } catch (e) { d = null; }
        if (d && typeof d === "object" && !Array.isArray(d) && "open" in d) {
          open = d.open !== false;
          const left = (+d.slots || 0) - (+d.taken || 0), live = d.founder_open && left > 0 && !(d.ends_at && new Date(d.ends_at).getTime() <= Date.now());
          FDI = live ? { left, slots: +d.slots, pct: +d.pct } : null;
        } else {
          const r2 = await fetch("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/partner_settings?id=eq.1&select=open", { headers: { apikey: H.apikey } });
          const d2 = r2.ok ? await r2.json() : null; open = !(d2 && d2[0] && d2[0].open === false);
        }
        try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), o: open, f: FDI })); } catch (e) { }
      } catch (e) { open = true; }
      return open;
    }
    function paint() {
      if (!document.body) return;   // đổi ngôn ngữ lúc trang chưa dựng xong: chờ DOMContentLoaded
      let b = document.getElementById("wcPtFab"), skip = false;
      try { skip = sessionStorage.getItem(XK) === "1"; } catch (e) { }
      if (open === false || skip) { if (b) b.remove(); return; }
      const t = L();
      if (!b) {
        b = document.createElement("div"); b.id = "wcPtFab"; b.className = "wc-ptfab";
        b.innerHTML = '<a class="wc-ptgo" href="partner.html#apply"><span class="wc-pti"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM8 12a3 3 0 100-6 3 3 0 000 6zM2.5 19c.4-2.6 2.6-4.5 5.5-4.5s5.1 1.9 5.5 4.5M13.5 19c.4-2.3 2.2-4 4.5-4s4 1.7 4.5 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="wc-ptt"><b></b><i></i></span></a><button type="button" class="wc-ptx" aria-label="Close">×</button>';
        b.querySelector(".wc-ptx").addEventListener("click", () => { try { sessionStorage.setItem(XK, "1"); } catch (e) { } b.remove(); });
        document.body.appendChild(b);
      }
      b.querySelector(".wc-ptt b").textContent = t.k; b.querySelector(".wc-ptt i").textContent = t.t;
      b.querySelector(".wc-ptx").setAttribute("aria-label", vi() ? "Đóng" : "Close");
      b.querySelector(".wc-ptgo").setAttribute("href", st() === "approved" || st() === "pending" ? "partner.html" : "partner.html#apply");
    }
    W.partnerCta = { state: st, text: L, fd: () => FDI };
    addEventListener("scroll", () => document.documentElement.classList.toggle("wc-scr", scrollY > 600), { passive: true });
    const go = () => load().then(paint);
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
    new MutationObserver(() => paint()).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  })();

  /* ---------- NÚT OKX NỔI + DÒNG ƯU ĐÃI ----------
     Link đăng ký và dòng ưu đãi do admin đặt (Admin > Cổng OKX, SQL v46/v47). Chưa bật cổng thì không hiện gì.
     WC.okx.info() trả về {open, join_link, promo} đã lưu tạm 10 phút; hộp hồ sơ và khu thành viên dùng chung nguồn này. */
  (function () {
    if (/\/(admin|pay-stub)(\.html)?$/.test(location.pathname)) return;
    const KEY = "wc_okx_pub", vi = () => document.documentElement.lang !== "en";
    const DEF = { vi: "Nhận hoàn phí giao dịch + 100 USDT thưởng từ sàn OKX", en: "Get trading-fee rebates + a 100 USDT bonus from OKX" };
    let info = null;
    const okLink = u => typeof u === "string" && /^https:\/\/([a-z0-9-]+\.)*okx\.com\//i.test(u);
    const line = () => (info && info.promo) || DEF[vi() ? "vi" : "en"];
    const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    function read() { try { const j = JSON.parse(sessionStorage.getItem(KEY) || "null"); if (j && Date.now() - j.t < 600000) return j.d; } catch (e) { } return null; }
    async function load() {
      const c = read(); if (c) return (info = c);
      try {
        const r = await fetch("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/okx_public", { method: "POST", headers: { "Content-Type": "application/json", apikey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" }, body: "{}" });
        const d = r.ok ? await r.json() : null; info = d && d.open && okLink(d.join_link) ? d : { open: false };
        try { sessionStorage.setItem(KEY, JSON.stringify({ t: Date.now(), d: info })); } catch (e) { }
      } catch (e) { info = { open: false }; }
      return info;
    }
    const L = () => vi() ? { fab: "Mở tài khoản OKX", fk: "HOÀN PHÍ GIAO DỊCH", fs: "Ưu đãi từ sàn OKX", t: "Mở tài khoản OKX qua WISTONE", go: "Mở tài khoản OKX", ver: "Đã đăng ký? Gửi email để WISTONE duyệt và mở Hồ sơ phân tích", x: "Đóng",
      fine: "Hoàn phí và phần thưởng do OKX cấp theo điều kiện của chương trình hiện hành (có thể thay đổi, thường cần tài khoản mới đăng ký qua link, hoàn tất KYC và đạt mức nạp hoặc giao dịch tối thiểu). WISTONE nhận hoa hồng giới thiệu từ OKX. Không phải lời khuyên đầu tư; giao dịch tiền mã hóa có rủi ro mất vốn và quy định khác nhau theo nơi bạn sinh sống." }
      : { fab: "Open an OKX account", fk: "TRADING-FEE REBATE", fs: "Offer from OKX", t: "Open an OKX account via WISTONE", go: "Open an OKX account", ver: "Already signed up? Send your email for WISTONE to approve and unlock the Analysis Dossier", x: "Close",
      fine: "Rebates and bonuses are provided by OKX under its current programme terms (subject to change; usually new accounts opened through the link, completed KYC and a minimum deposit or trading volume). WISTONE earns a referral commission from OKX. Not investment advice; crypto trading can lose capital and rules differ by where you live." };
    function paint() {
      if (!document.body) return;
      let b = document.getElementById("wcOkxFab"), pop = document.getElementById("wcOkxPop");
      if (!info || !info.open) { if (b) b.remove(); if (pop) pop.remove(); return; }
      const t = L();
      if (!b) {
        b = document.createElement("button"); b.type = "button"; b.id = "wcOkxFab"; b.className = "wc-okxfab"; b.setAttribute("aria-haspopup", "dialog"); b.setAttribute("aria-expanded", "false");
        b.innerHTML = '<span class="wc-okxi"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="8.5" y="8.5" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg></span><span class="wc-okxt"><b></b><i></i></span><span class="wc-okxd" aria-hidden="true"></span>';
        b.addEventListener("click", () => { const p = document.getElementById("wcOkxPop"); const open = p.hidden; p.hidden = !open; b.setAttribute("aria-expanded", String(open)); });
        document.body.appendChild(b);
        document.addEventListener("keydown", e => { if (e.key === "Escape") { const p = document.getElementById("wcOkxPop"); if (p && !p.hidden) { p.hidden = true; b.setAttribute("aria-expanded", "false"); b.focus(); } } });
      }
      b.setAttribute("aria-label", t.fab); b.title = t.fab; b.querySelector(".wc-okxt b").textContent = t.fk; b.querySelector(".wc-okxt i").textContent = t.fs;
      if (!pop) { pop = document.createElement("div"); pop.id = "wcOkxPop"; pop.className = "wc-okxpop"; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", t.t); pop.hidden = true; document.body.appendChild(pop); }
      pop.innerHTML = `<button type="button" class="wc-okxx" aria-label="${esc(t.x)}">×</button><p class="wc-okxk">OKX</p><h3>${esc(t.t)}</h3><p class="wc-okxl">${esc(line())}</p>
        <a class="wc-okxgo" href="${esc(info.join_link)}" target="_blank" rel="noopener noreferrer sponsored">${esc(t.go)} ↗</a><a class="wc-okxv" href="account.html#okx">${esc(t.ver)}</a><p class="wc-okxf">${esc(t.fine)}</p>`;
      pop.querySelector(".wc-okxx").addEventListener("click", () => { pop.hidden = true; b.setAttribute("aria-expanded", "false"); b.focus(); });
    }
    W.okx = { info: () => info, line, load, paint };
    const go = () => load().then(() => { paint(); document.dispatchEvent(new CustomEvent("wc-okx")); });
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
    new MutationObserver(() => paint()).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  })();
})();
