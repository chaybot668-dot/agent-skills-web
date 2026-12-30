/* WISTONE CAPITAL: THÔNG BÁO HOẠT ĐỘNG THẬT (góc dưới bên trái).
   Nguồn: hàm activity_feed() (SQL v41, mở rộng ở v75: thêm giỏ hàng) trả các sự kiện THẬT, ẩn danh: đơn đã trả tiền (72 giờ), đơn đang chờ thanh toán (35 phút), người mới đăng ký (24 giờ).
   Không bịa người, tên, số lượng hay thời gian. Không có sự kiện thật thì không hiện gì. Chưa chạy SQL v41 cũng không hiện gì.
   Không hiện sự kiện về gói/tài liệu mà chính bạn đã có (chỉ gợi ý hạng cao hơn hoặc sản phẩm khác). Tối đa 4 thông báo mỗi lần mở trang, cách nhau ít nhất 30 giây. */
(function () {
  "use strict";
  const W = (window.WC = window.WC || {});
  const URL0 = "https://qgmobyxanpfoclgpfwvm.supabase.co", KEY = "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71";
  const vi = () => document.documentElement.lang === "vi";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const RK = { m3: 1, m6: 2, y1: 3 }, SK = { sp1: 1, sp3: 2, spl: 3 };
  const NAME = { m3: ["Gói Bạc", "the Silver plan"], m6: ["Gói Vàng", "the Gold plan"], y1: ["Gói Kim cương", "the Diamond plan"], sp1: ["Supreme", "Supreme"], sp3: ["Supreme", "Supreme"], spl: ["Supreme", "Supreme"] };
  const own = () => { try { return W.own ? W.own.get() : { a: "", s: "" }; } catch (e) { return { a: "", s: "" }; } };
  const ago = ts => {
    const m = Math.max(0, Math.round((Date.now() - new Date(ts).getTime()) / 6e4));
    if (m < 2) return vi() ? "vừa xong" : "just now";
    if (m < 60) return vi() ? m + " phút trước" : m + " min ago";
    const h = Math.round(m / 60); if (h < 48) return vi() ? h + " giờ trước" : h + " h ago";
    const d = Math.round(h / 24); return vi() ? d + " ngày trước" : d + " days ago";
  };
  /* true nếu người đang xem đã có sản phẩm này: khi đó bỏ sự kiện, không chào bán lại */
  function owned(item) {
    const o = own();
    if (item in RK) return (RK[o.a] || 0) >= RK[item];
    if (item in SK) return (SK[o.s] || (o.s ? 1 : 0)) >= SK[item];
    return !!o.a;   // tài liệu lẻ: ai có gói Academy đã mở sẵn toàn bộ tài liệu tiêu chuẩn
  }
  function line(e) {
    if (e.kind === "cart") return { k: vi() ? "Giỏ hàng" : "Cart", b: vi() ? "Một người vừa thêm tài liệu vào giỏ hàng" : "Someone just added an item to their cart", t: ago(e.ts) };
    const it = e.item, nm = /quant-/.test(it || "") ? "Quant Trading" : NAME[it] ? NAME[it][vi() ? 0 : 1] : (vi() ? "một tài liệu" : "a document");
    if (e.kind === "buy") return { k: vi() ? "Vừa mua" : "Just bought", b: vi() ? "Một học viên vừa mua " + nm : "A learner just bought " + nm, t: ago(e.ts) };
    if (e.kind === "wait") return { k: vi() ? "Đang thanh toán" : "Checking out", b: vi() ? "Một học viên đang thanh toán " + nm : "A learner is checking out " + nm, t: ago(e.ts) };
    return null;
  }
  let el = null, shown = 0, timer = 0;
  function place() {
    if (!el) return;
    const d = document.querySelector(".vdock:not(.is-away)"), w = document.querySelector(".wl-card.on");
    el.style.setProperty("--sp-up", ((d ? d.offsetHeight + 12 : 0) + (w ? w.offsetHeight + 12 : 0)) + "px");
  }
  function show(x) {
    if (!el) { el = document.createElement("aside"); el.className = "sp-toast"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); document.body.appendChild(el); el.addEventListener("click", e => { if (e.target.closest("[data-sp-x]")) hide(); }); }
    el.innerHTML = `<span class="sp-dot" aria-hidden="true"></span><div><span class="sp-k">${esc(x.k)}</span><b>${esc(x.b)}</b>${x.t ? `<small>${esc(x.t)}</small>` : ""}</div><button type="button" class="sp-x" data-sp-x aria-label="${vi() ? "Đóng" : "Close"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
    place(); requestAnimationFrame(() => requestAnimationFrame(() => el && el.classList.add("on")));
    clearTimeout(timer); timer = setTimeout(hide, 7000);
  }
  function hide() { if (el) el.classList.remove("on"); }
  async function feed() {
    try {
      const r = await fetch(URL0 + "/rest/v1/rpc/activity_feed", { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" }, body: "{}" });
      return r.ok ? await r.json() : null;
    } catch (e) { return null; }
  }
  async function run() {
    if (shown >= 4 || document.hidden) return;
    const busy = document.querySelector(".jy.on, .py-ov.is-in, .libr:not([hidden]), .acv:not([hidden]), .pf-modal, .mb-cd-p, .wl-card.on") || (W.welcomeShowing && W.welcomeShowing());
    if (busy) return;
    const f = run.cache || (run.cache = await feed()); if (!f) return;
    const left = run.left || (run.left = (f.events || []).filter(e => e.kind === "join" || !owned(e.item)));
    if (!left.length) return;
    const e = left.shift(); let x = null;
    if (e.kind === "join") { const w = f.joined_7d != null, n = Number(w ? f.joined_7d : f.joined_24h) || 0; if (n > 0) x = { k: vi() ? "Cộng đồng" : "Community", b: vi() ? n + " người mới đăng ký trong " + (w ? "7 ngày" : "24 giờ") + " qua" : n + " new sign-up" + (n > 1 ? "s" : "") + " in the last " + (w ? "7 days" : "24 hours"), t: "" }; }
    else x = line(e);
    if (!x) return;
    shown++; show(x);
  }
  function start() {
    if (new URLSearchParams(location.search).get("nopromo") === "1") return;
    setTimeout(() => { run(); setInterval(run, 32000); }, 14000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  window.addEventListener("scroll", () => { if (el && el.classList.contains("on")) place(); }, { passive: true });
})();
