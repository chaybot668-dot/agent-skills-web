/* WISTONE CAPITAL: THỬ THÁCH TRI THỨC (đọc tài liệu miễn phí -> nhận voucher riêng cho tài khoản).
   - Khung thử thách tự vẽ vào mọi phần tử có [data-challenge] (trang chủ, thư viện, khu thành viên).
   - library.js gọi WC.challenge.read(id) khi khách đọc hết một tài liệu.
   - Khách chưa đăng nhập: tiến độ lưu trên máy (tối đa 3 tài liệu được tính khi đăng nhập lần đầu).
   - Đã đăng nhập: máy chủ ghi và chống gian lận (supabase/schema-v26-challenge.sql). Mã do máy chủ phát, mỗi tài khoản mỗi cấp 1 mã, dùng 1 lần. */
(function () {
  "use strict";
  const W = (window.WC = window.WC || {});
  const URL0 = "https://qgmobyxanpfoclgpfwvm.supabase.co", KEY = "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71", TOK = "sb-qgmobyxanpfoclgpfwvm-auth-token";
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const VI = {
    k: "Thử thách tri thức", h: "Đọc tài liệu miễn phí, nhận voucher đến {a}",
    sub: "Mỗi tài liệu bạn đọc hết là một bước. Đủ mốc là nhận mã giảm giá riêng cho tài khoản của bạn.",
    read: "Bạn đã đọc {n}/{m} tài liệu", t1n: "Mốc khá", t2n: "Mốc cao nhất", need: "Đọc {n} tài liệu", forMin: "cho đơn từ {m}",
    left: "Còn {n} tài liệu", claim: "Nhận voucher", claiming: "Đang tạo mã…", copy: "Sao chép", copied: "Đã chép", use: "Dùng ngay", used: "Đã dùng", exp: "Hết hạn {d}", expired: "Đã hết hạn",
    guest: "Đăng nhập để lưu tiến độ và nhận quà. Tối đa 3 tài liệu bạn đã đọc trước đó sẽ được tính.", login: "Đăng nhập bằng Google",
    nextT: "Còn {n} tài liệu nữa để nhận {a}", nextGo: "Đọc tiếp", nextDoc: "Gợi ý: {t}", cap: "Hôm nay bạn đã đọc đủ {n} tài liệu. Quay lại ngày mai để đi tiếp nhé.",
    ready: "Bạn đã đủ mốc. Bấm “Nhận voucher” để lấy mã.", done: "Bạn đã chinh phục cả hai mốc. Cảm ơn bạn đã học cùng WISTONE.",
    rules: "Chỉ tính khi đọc hết tài liệu · tối đa {c} tài liệu/ngày · mỗi mã dùng 1 lần, hạn {d} ngày, áp dụng khi thanh toán bằng VND.",
    share: "Chia sẻ cho bạn bè", shareD: "Trở thành đối tác: bạn bè được giảm giá, bạn nhận hoa hồng 10–30%.",
    toastOk: "+1 tài liệu · {n}/{m}", toastT1: "Còn {k} tài liệu để nhận {a}", toastReady: "Đủ mốc! Mở thử thách để nhận voucher {a}", toastGuest: "Đã đọc {n} tài liệu. Đăng nhập để tính vào thử thách.",
    toastFast: "Đọc chậm lại một chút nhé: tài liệu này chưa được tính.", toastCap: "Hôm nay đã đủ {n} tài liệu. Ngày mai tính tiếp.", view: "Xem thử thách", closed: "Thử thách đang tạm dừng.",
    err: "Chưa nhận được mã, hãy thử lại sau ít phút.",
  };
  const EN = {
    k: "Knowledge challenge", h: "Read free documents, earn a voucher up to {a}",
    sub: "Every document you finish is a step. Reach a milestone and get a discount code just for your account.",
    read: "You have read {n}/{m} documents", t1n: "Milestone", t2n: "Top milestone", need: "Read {n} documents", forMin: "on orders from {m}",
    left: "{n} to go", claim: "Claim voucher", claiming: "Creating code…", copy: "Copy", copied: "Copied", use: "Use now", used: "Used", exp: "Expires {d}", expired: "Expired",
    guest: "Sign in to save progress and claim rewards. Up to 3 documents you already read will count.", login: "Sign in with Google",
    nextT: "{n} more to unlock {a}", nextGo: "Keep reading", nextDoc: "Suggested: {t}", cap: "You have read {n} documents today. Come back tomorrow to continue.",
    ready: "Milestone reached. Tap “Claim voucher” to get your code.", done: "You completed both milestones. Thanks for learning with WISTONE.",
    rules: "Counts only when you finish a document · up to {c} per day · each code works once, valid {d} days, for VND payments.",
    share: "Share with friends", shareD: "Become a partner: friends get a discount, you earn 10–30% commission.",
    toastOk: "+1 document · {n}/{m}", toastT1: "{k} more for {a}", toastReady: "Milestone reached! Open the challenge to claim {a}", toastGuest: "{n} read. Sign in to count it toward the challenge.",
    toastFast: "Slow down a little: this one did not count yet.", toastCap: "{n} documents today. More tomorrow.", view: "View challenge", closed: "The challenge is paused.",
    err: "Could not create the code, please try again shortly.",
  };
  const T = k => (lang() === "vi" ? VI : EN)[k] || VI[k] || k;
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o[k] != null ? o[k] : ""));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const vnd = n => Number(n || 0).toLocaleString("vi-VN") + "₫";
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
  const localReads = () => { try { const a = JSON.parse(ls.get("wc_reads") || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const DEF = { open: true, t1_reads: 5, t1_amount: 100000, t1_min: 500000, t2_reads: 20, t2_amount: 500000, t2_min: 6800000, valid_days: 30, daily_cap: 8 };

  function session() { try { const st = W.authStorage, raw = st ? st.getItem(TOK) : localStorage.getItem(TOK), o = raw && JSON.parse(raw); return o && (o.refresh_token || o.access_token) ? o : null; } catch (e) { return null; } }
  const signUrl = () => (W.host && W.host.areaUrl ? W.host.areaUrl("academy") : "account.html");
  const loadScript = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  let sbp = null;
  function client() {
    if (W.sb) return Promise.resolve(W.sb);   // trang đã có sẵn (khu thành viên): dùng chung, tránh 2 phiên song song
    if (sbp) return sbp;
    sbp = (window.supabase ? Promise.resolve() : loadScript("vendor/supabase.js")).then(() => {
      W.sb = window.supabase.createClient(URL0, KEY, { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }, W.authStorage ? { storage: W.authStorage } : {}) });
      return W.sb;
    });
    return sbp;
  }

  let me = null, settings = DEF, state = "idle", busyTier = 0, msg = "", copied = "";
  async function loadSettings() {
    try { const r = await fetch(URL0 + "/rest/v1/challenge_settings?id=eq.1&select=*", { headers: { apikey: KEY, Authorization: "Bearer " + KEY } }); const a = r.ok ? await r.json() : null; if (a && a[0]) settings = Object.assign({}, DEF, a[0]); else if (!r.ok) state = "off"; } catch (e) { }
  }
  async function refresh() {
    if (!document.querySelector("[data-challenge]") && !W.lib) return;
    if (refreshing) return; refreshing = true;
    try { await doRefresh(); } finally { refreshing = false; }
  }
  let refreshing = false;
  async function doRefresh() {
    if (!session()) { me = null; await loadSettings(); state = state === "off" ? "off" : "guest"; paint(); return; }
    try {
      const sb = await client();
      const loc = localReads();
      if (loc.length && !ls.get("wc_ch_imp")) { const r = await sb.rpc("challenge_import", { p_docs: loc.slice(0, 10) }); if (!r.error) ls.set("wc_ch_imp", "1"); }
      const r = await sb.rpc("challenge_me");
      if (r.error) { state = /function|schema cache|does not exist/i.test(r.error.message) ? "off" : "err"; me = null; await loadSettings(); }
      else { me = r.data; settings = Object.assign({}, DEF, me.settings || {}); state = me.login ? "user" : "guest"; }
    } catch (e) { state = "guest"; }
    paint();
  }

  /* ---------- vẽ khung thử thách ---------- */
  const count = () => (state === "user" && me ? (me.reads || []).length : localReads().length);
  const reward = t => (me && me.rewards || []).find(x => x.tier === t);
  function tile(t) {
    const S = settings, need = t === 1 ? S.t1_reads : S.t2_reads, amt = t === 1 ? S.t1_amount : S.t2_amount, mn = t === 1 ? S.t1_min : S.t2_min, n = count(), r = reward(t);
    let act = "";
    if (r) {
      const ex = new Date(r.expires_at), gone = ex.getTime() < Date.now();
      act = r.used ? `<span class="ch-tag is-used">${esc(T("used"))}</span>`
        : gone ? `<span class="ch-tag">${esc(T("expired"))}</span>`
        : `<div class="ch-code"><code>${esc(r.code)}</code><button type="button" class="ch-mini" data-ch-copy="${esc(r.code)}">${esc(copied === r.code ? T("copied") : T("copy"))}</button></div>
           <a class="btn btn-primary btn-sm ch-use" href="${esc(useUrl(t, r.code))}">${esc(T("use"))}</a><small class="ch-exp">${esc(fill(T("exp"), { d: ex.toLocaleDateString(lang() === "vi" ? "vi-VN" : "en-US") }))}</small>`;
    } else if (state === "user" && n >= need) act = `<button type="button" class="btn btn-primary btn-sm ch-claim" data-ch-claim="${t}"${busyTier ? " disabled" : ""}>${esc(busyTier === t ? T("claiming") : T("claim"))}</button>`;
    else act = `<span class="ch-tag">${esc(n >= need ? T("ready").split(".")[0] : fill(T("left"), { n: Math.max(0, need - n) }))}</span>`;
    return `<div class="ch-tile${t === 2 ? " is-top" : ""}${r ? " is-got" : n >= need ? " is-ready" : ""}"><span class="ch-tn">${esc(T(t === 1 ? "t1n" : "t2n"))}</span>
      <b class="ch-amt">${esc(vnd(amt))}</b><span class="ch-min">${esc(fill(T("forMin"), { m: vnd(mn) }))}</span><span class="ch-need">${esc(fill(T("need"), { n: need }))}</span><div class="ch-act">${act}</div></div>`;
  }
  function useUrl(t, code) { return (t === 2 ? "learn.html?vc=" + encodeURIComponent(code) + "#t=unlock" : "account.html?vc=" + encodeURIComponent(code) + "#mbPlans"); }
  function nextDoc() { const L = W.lib && W.lib.docs ? W.lib.docs() : []; const done = new Set(state === "user" && me ? me.reads : localReads()); return L.find(d => !done.has(d.id)) || null; }
  function html() {
    const S = settings, n = count(), max = S.t2_reads, pct = Math.min(100, (n / max) * 100), p1 = (S.t1_reads / max) * 100;
    if (state === "off" || state === "idle" || S.open === false) return "";
    const r1 = reward(1), r2 = reward(2), nd = nextDoc();
    let hint = "", btn = "";
    if (state !== "user") { hint = T("guest"); btn = `<a class="btn btn-primary ch-g" href="${esc(signUrl())}">${G}<span>${esc(T("login"))}</span></a>`; }
    else if (n >= S.t2_reads && r1 && r2) hint = T("done");
    else if ((n >= S.t1_reads && !r1) || (n >= S.t2_reads && !r2)) hint = T("ready");
    else if (me && me.today >= S.daily_cap) hint = fill(T("cap"), { n: S.daily_cap });
    else { const tgt = n < S.t1_reads ? 1 : 2; hint = fill(T("nextT"), { n: (tgt === 1 ? S.t1_reads : S.t2_reads) - n, a: vnd(tgt === 1 ? S.t1_amount : S.t2_amount) }); }
    if (state === "user" && nd && !(me && me.today >= S.daily_cap) && n < S.t2_reads) btn = `<button type="button" class="btn btn-primary ch-next" data-ch-next="${esc(nd.id)}">${esc(T("nextGo"))}${ARR}</button><span class="ch-sug">${esc(fill(T("nextDoc"), { t: nd.title }))}</span>`;
    else if (state === "user" && !nd && n < S.t2_reads && !W.lib) btn = `<a class="btn btn-primary ch-next" href="library.html">${esc(T("nextGo"))}${ARR}</a>`;
    if (state !== "user" && nd) btn += `<button type="button" class="btn btn-ghost ch-next" data-ch-next="${esc(nd.id)}">${esc(T("nextGo"))}</button>`;
    return `<section class="ch" aria-label="${esc(T("k"))}"><div class="ch-glow" aria-hidden="true"></div>
      <div class="ch-head"><p class="ch-k">${TROPHY}${esc(T("k"))}</p><h2>${esc(fill(T("h"), { a: vnd(S.t2_amount) }))}</h2><p class="ch-sub">${esc(T("sub"))}</p></div>
      <div class="ch-track" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(n, max)}" aria-label="${esc(fill(T("read"), { n, m: max }))}">
        <div class="ch-bar"><i style="width:${pct}%"></i></div>
        <span class="ch-pin${n >= S.t1_reads ? " on" : ""}" style="left:${p1}%"><em>${S.t1_reads}</em></span><span class="ch-pin end${n >= max ? " on" : ""}" style="left:100%"><em>${max}</em></span>
        <p class="ch-count">${esc(fill(T("read"), { n: Math.min(n, max), m: max }))}</p></div>
      <div class="ch-tiles">${tile(1)}${tile(2)}</div>
      <div class="ch-hint"><p>${esc(hint)}</p><div class="ch-cta">${btn}</div></div>
      ${msg ? `<p class="ch-msg" role="alert">${esc(msg)}</p>` : ""}
      <div class="ch-foot"><p>${esc(fill(T("rules"), { c: S.daily_cap, d: S.valid_days }))}</p><a class="ch-share" href="partner.html?from=challenge">${SHARE}<span><b>${esc(T("share"))}</b><small>${esc(T("shareD"))}</small></span></a></div></section>`;
  }
  const G = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 01-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0012 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 010-4.6V6.6h-4a12 12 0 000 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 001.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>';
  const ARR = '<svg class="ch-arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const TROPHY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/></svg>';
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
  function paint() { document.querySelectorAll("[data-challenge]").forEach(el => { el.innerHTML = html(); el.dataset.chDone = "1"; }); }

  document.addEventListener("click", async e => {
    const c = e.target.closest("[data-ch-copy]");
    if (c) { const code = c.dataset.chCopy; try { await navigator.clipboard.writeText(code); } catch (x) { } copied = code; paint(); setTimeout(() => { copied = ""; paint(); }, 1800); return; }
    const n = e.target.closest("[data-ch-next]");
    if (n) { e.preventDefault(); if (W.lib && W.lib.open) W.lib.open(n.dataset.chNext); else location.href = "library.html#doc-" + n.dataset.chNext; return; }
    const k = e.target.closest("[data-ch-claim]");
    if (k && !busyTier) {
      busyTier = Number(k.dataset.chClaim); msg = ""; paint();
      try { const sb = await client(); const r = await sb.rpc("challenge_claim", { p_tier: busyTier }); if (r.error || !r.data || !r.data.ok) msg = T("err"); }
      catch (x) { msg = T("err"); }
      busyTier = 0; await refresh();
    }
  });

  /* ---------- thông báo nhỏ sau mỗi tài liệu ---------- */
  let toastEl = null, toastT = 0;
  function toast(text, sub) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "ch-toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
    toastEl.innerHTML = `<span class="ch-toast-i">${TROPHY}</span><div><b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div>`;
    toastEl.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("on"), 4200);
  }
  async function read(id) {
    const S = settings;
    if (!session()) { const n = localReads().length; toast(fill(T("toastGuest"), { n }), ""); paint(); return; }
    try {
      const sb = await client(); const r = await sb.rpc("challenge_read", { p_doc: id }); const v = r && !r.error ? r.data : "";
      if (v === "ok") {
        await refresh(); const n = count(), S2 = settings;
        const tgt = n < S2.t1_reads ? 1 : n < S2.t2_reads ? 2 : 0, ready = (n === S2.t1_reads && !reward(1)) || (n === S2.t2_reads && !reward(2));
        toast(fill(T("toastOk"), { n: Math.min(n, S2.t2_reads), m: S2.t2_reads }), ready ? fill(T("toastReady"), { a: vnd(n >= S2.t2_reads ? S2.t2_amount : S2.t1_amount) }) : tgt ? fill(T("toastT1"), { k: (tgt === 1 ? S2.t1_reads : S2.t2_reads) - n, a: vnd(tgt === 1 ? S2.t1_amount : S2.t2_amount) }) : "");
      } else if (v === "too_fast") toast(T("toastFast"), "");
      else if (v === "daily_cap") toast(fill(T("toastCap"), { n: S.daily_cap }), "");
    } catch (e) { }
  }

  W.challenge = { read, refresh, html, get settings() { return settings; }, count };
  new MutationObserver(() => { if ([...document.querySelectorAll("[data-challenge]")].some(el => !el.dataset.chDone)) { if (state === "idle") refresh(); else paint(); } })
    .observe(document.documentElement, { childList: true, subtree: true });
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refresh); else refresh();
})();
