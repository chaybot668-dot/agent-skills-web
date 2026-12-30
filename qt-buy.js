/* Mua lẻ Wistone Quant Trading. Giá và mã giảm giá do MÁY CHỦ quyết định (create-payment); trang chỉ hiển thị và đối chiếu.
   Lệch số tiền thì dừng, không chuyển khách sang trả. Khóa dưới đây là khóa công khai, giống members.js. */
(() => {
  "use strict";
  const PLAN = {
    "quant-1y": { n: "Quant Trading — NASDAQ · 1 năm", old: 8900000, now: 6800000 },
    "quant-3y": { n: "Quant Trading — NASDAQ · 3 năm", old: 17900000, now: 13700000 },
    "quant-life": { n: "Quant Trading — NASDAQ · Trọn đời", old: 29000000, now: 22200000 },
    "gold-1y": { n: "Quant Trading — GOLD · 1 năm", now: 5800000 },
    "gold-3y": { n: "Quant Trading — GOLD · 3 năm", now: 12700000 },
    "gold-life": { n: "Quant Trading — GOLD · Trọn đời", now: 21200000 },
  };
  const AFTER = "Vào Khu Quant Trading để tải tệp, gửi yêu cầu kích hoạt và nhắn admin nhận mã.";
  const CODES = {};
  let gift = "";   // mã quà Quant 1 triệu của chính tài khoản (SQL v73; chưa chạy v73 thì dùng mã chào mừng v72)
  async function loadGift() {
    if (!sb) return;
    try {
      const o = await sb.rpc("welcome_offer");
      if (!(o.data && o.data.min_amount >= 10000000)) { CODES.WISTONE1TR = { off: 1000000, min: 10000000 }; gift = "WISTONE1TR"; return; }
      const s = await sb.auth.getSession(); if (!s.data || !s.data.session) return;
      const me = await sb.rpc("challenge_me");
      const tiers = o.data.quant_amount ? [7, 8] : [3, 5];
      const r = ((me.data && me.data.rewards) || []).filter(x => tiers.includes(x.tier) && (x.currency || "VND") === "VND" && !x.used && new Date(x.expires_at).getTime() > Date.now()).sort((a, b) => b.amount - a.amount)[0];
      if (r) { CODES[r.code] = { off: r.amount, min: r.min_amount, end: new Date(r.expires_at) }; gift = r.code; }
    } catch (e) { /* không đọc được: khách vẫn tự nhập mã */ }
  }
  const $ = s => document.querySelector(s), vnd = n => n.toLocaleString("vi-VN") + "đ";
  const dlg = $("#buyDlg"), code = $("#buyCode"), ack = $("#buyAck"), msg = $("#buyMsg"), go = $("#buyGo");
  if (!dlg) return;
  const ref = $("#buyRef");
  const sb = window.supabase ? window.supabase.createClient("https://qgmobyxanpfoclgpfwvm.supabase.co", "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71",
    { auth: Object.assign({ persistSession: true, autoRefreshToken: true }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) }) : null;
  let id = "", upg = 0;
  /* Giá khai trương có hạn 30 ngày kể từ ngày tài khoản nhận (SQL v77). Hết hạn thì về giá niêm yết; chưa chạy v77 thì giữ nguyên. */
  const day = d => d.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });
  const note = text => { const at = $("#goi .pz-sw"); if (!at) return; let n = $("#lwNote"); if (!n) { n = document.createElement("p"); n.id = "lwNote"; n.className = "note mid"; at.before(n); } n.textContent = text; };
  const listPrice = () => {
    Object.keys(PLAN).filter(k => PLAN[k].old).forEach(k => {
      const p = PLAN[k]; p.now = p.old; delete p.old;
      const card = $('#goi [data-buy="' + k + '"]').closest(".pz"), months = k.endsWith("1y") ? 12 : k.endsWith("3y") ? 36 : 0;
      card.querySelector(".pz-old").remove();
      card.querySelector(".pz-new").textContent = vnd(p.now);
      if (months) card.querySelector(".pz-mo").textContent = "Khoảng " + vnd(Math.round(p.now / months / 1000) * 1000) + " mỗi tháng";
      const v = card.querySelector(".pz-v"); if (v.dataset.qg) v.dataset.qg = "Dùng quà chào mừng 1 triệu, chỉ còn <b>" + vnd(p.now - 1000000) + "</b>";
      if (v.querySelector("b")) v.querySelector("b").textContent = vnd(p.now - 1000000);
    });
    document.querySelectorAll("#goi .s-gold .pz-old").forEach(e => e.remove());   // câu "thấp hơn Capital 1 triệu" không còn đúng khi Capital về giá niêm yết
    document.querySelectorAll("#goi .pz-cmp tbody tr").forEach((tr, i) => {
      if (i === 0) tr.querySelector("th").textContent = "Giá";
      tr.querySelectorAll("td .s-cap").forEach((c, j) => {
        const n = [8.9, 17.9, 29][j] - i;
        if (c.dataset.qg) c.dataset.qg = n.toLocaleString("vi-VN") + " triệu";
        if (i === 0 || (i === 1 && c.textContent !== "Không áp dụng")) c.textContent = n.toLocaleString("vi-VN") + " triệu";
      });
    });
    const soft = $("#goi .soft"); if (soft) soft.textContent = "Một lần quyết định, hệ thống làm việc theo đúng thời hạn bạn chọn.";
    const eb = $("#goi .eyebrow"); if (eb) eb.textContent = "Nhà giao dịch cá nhân";
    const dock = $("#dock span"); if (dock) dock.innerHTML = "<b>Quant Trading</b> Từ 5.800.000đ.";
  };
  const launch = (async () => {
    if (!sb) return;
    try {
      const r = await sb.rpc("launch_mine"), w = r && r.data;
      if (!w || !w.days) return;
      if (!w.ends_at) return note("Giá khai trương được giữ " + w.days + " ngày kể từ ngày bạn nhận: đăng nhập là nhận.");
      if (w.active) return note("Giá khai trương của bạn có hạn đến " + day(new Date(w.ends_at)) + ".");
      listPrice(); note("Giá khai trương của bạn đã hết hạn ngày " + day(new Date(w.ends_at)) + ".");
      if (dlg.open) show();
    } catch (e) { /* không đọc được: máy chủ vẫn quyết định giá khi thanh toán */ }
  })();
  // chỉ hứa quà gói 1 năm và giảm qua đối tác khi máy chủ đã bật (SQL v73)
  if (sb) sb.rpc("welcome_offer").then(async o => { if (!(o.data && o.data.quant_amount)) return; await launch; document.querySelectorAll("[data-qg]").forEach(e => { e.innerHTML = e.dataset.qg; }); document.querySelectorAll("[data-qg-show]").forEach(e => { e.style.display = ""; }); }, () => { });
  const expected = () => { const p = PLAN[id], c = CODES[code.value.trim().toUpperCase()]; return p.now - (c && p.now >= c.min ? c.off : 0) - upg; };
  const show = () => { const p = PLAN[id], e = expected(); $("#buyImg").src = "img/pz/" + { "1y": "khoi-hanh", "3y": "tich-luy", life: "di-san" }[id.split("-")[1]] + ".webp"; $("#buyT").textContent = p.n; $("#buyOld").textContent = p.old ? vnd(p.old) : ""; const demo = $("#buyDemo"); if (demo) demo.hidden = id.startsWith("gold-"); $("#buyNew").textContent = vnd(e); const c = CODES[code.value.trim().toUpperCase()]; msg.textContent = (upg > 0 ? "Đã khấu trừ " + vnd(upg) + " từ phần chưa dùng của gói đang có. " : "") + (c && c.end && p.now >= c.min ? "Quà chào mừng đã được áp, hạn đến " + c.end.toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) + "." : ""); };
  const loadUp = async k => {
    try { const s = await sb.auth.getSession(); if (!s.data || !s.data.session) return;
      const r = await sb.functions.invoke("create-payment", { body: { quote: true, items: ["prod:" + k] } });
      const u = r.data && r.data.quote && r.data.quote["prod:" + k]; if (id === k && u && u.upgrade > 0) { upg = u.upgrade; show(); }
    } catch (e) { }
  };
  const open = async k => { upg = 0; id = k; code.value = ""; ref.value = (window.WC && WC.refCode && WC.refCode()) || ""; ack.checked = false; msg.textContent = ""; go.disabled = false; show(); dlg.showModal(); if (sb) loadUp(k); await loadGift(); const c = CODES[gift]; if (id === k && !code.value && c && PLAN[k].now >= c.min) { code.value = gift; show(); } };
  // Một bộ ba gói cho cả hai hệ thống: nút chuyển Capital / Gold (đường dẫn #goi-gold mở sẵn Gold).
  const goi = $("#goi"), tabs = document.querySelectorAll("[data-sys]");
  const pick = sys => { goi.classList.toggle("is-gold", sys === "gold"); tabs.forEach(t => t.setAttribute("aria-pressed", String(t.dataset.sys === sys))); };
  tabs.forEach(t => t.addEventListener("click", () => pick(t.dataset.sys)));
  const byHash = () => { if (location.hash === "#goi-gold") pick("gold"); };
  addEventListener("hashchange", byHash); byHash();
  document.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => open(b.dataset.buy)));
  code.addEventListener("input", show);
  const login = () => { try { sessionStorage.setItem("qt_buy", id); } catch (e) { } if (window.WC && WC.setNext) WC.setNext("quant-trading.html#goi" + (id.startsWith("gold-") ? "-gold" : "")); location.href = "account.html"; };
  const WHY = { already_owned: "Tài khoản này đã sở hữu gói đang chọn. Mở trang qt-khach.html để tải tệp và kích hoạt.", product_unavailable: "Thanh toán gói này đang được mở. Vui lòng liên hệ WISTONE.", voucher: "Mã ưu đãi không dùng được cho đơn này. Xóa mã rồi thử lại.", not_signed_in: "Vui lòng đăng nhập lại." };
  go.addEventListener("click", async () => {
    msg.textContent = "";
    if (!ack.checked) { msg.textContent = "Vui lòng tích đồng ý điều khoản."; return; }
    if (!sb) { msg.textContent = "Chưa tải được cổng thanh toán. Tải lại trang rồi thử lại."; return; }
    go.disabled = true;
    try {
      const s = await sb.auth.getSession();
      if (!s.data || !s.data.session) return login();
      if (window.WC && WC.refClaim) await WC.refClaim(sb);
      await launch;
      const c = code.value.trim().toUpperCase();
      const { data, error } = await sb.functions.invoke("create-payment", { body: { item: "prod:" + id, voucher: c || undefined, partner_ok: true, upgrade_ok: true, ref: ref.value.trim().slice(0, 32) || undefined } });
      if (error || !data || !data.checkoutUrl) { let k = ""; try { k = (await error.context.json()).error || ""; } catch (e) { } throw new Error(k || "x"); }
      if (Number(data.amount) + Number(data.partner || 0) + Number(data.upgrade || 0) !== expected() + upg) throw new Error("price");
      dlg.close();
      if (window.WC && WC.pay && data.qrCode) WC.pay.open({ data, sb, lang: () => "vi", okText: () => "Vào Khu Quant Trading", okDesc: () => AFTER, onClose: why => { if (why === "paid") location.href = "qt-khach.html"; }, onPaid: async () => { } });
      else location.href = data.checkoutUrl;
    } catch (e) {
      msg.textContent = WHY[e.message] || (e.message === "price" ? "Giá đang được cập nhật, chưa trừ tiền. Vui lòng liên hệ WISTONE." : "Chưa tạo được đơn. Vui lòng thử lại sau ít phút.");
    }
    go.disabled = false;
  });
  try { const k = sessionStorage.getItem("qt_buy"); if (k && PLAN[k] && sb) sb.auth.getSession().then(s => { if (s.data && s.data.session) { sessionStorage.removeItem("qt_buy"); open(k); } }); } catch (e) { }
})();

/* Form liên hệ gói quỹ: gửi vào hộp thư liên hệ có sẵn (contact_submit, SQL v69), máy chủ báo Telegram cho admin. */
(() => {
  "use strict";
  const f = document.getElementById("form-quy");
  if (!f) return;
  const msg = f.querySelector(".qf-m"), btn = f.querySelector("button[type=submit]");
  const WHY = { busy: "Bạn đã gửi vài tin gần đây. Vui lòng chờ admin phản hồi.", closed_hour: "Hộp thư đang quá tải. Vui lòng thử lại sau một giờ.", invalid: "Thông tin chưa đúng. Kiểm tra lại rồi gửi." };
  f.addEventListener("input", ev => ev.target.classList.remove("err"));
  f.addEventListener("submit", async ev => {
    ev.preventDefault();
    const v = n => f.elements[n].value.trim();
    const bad = ["name", "email", "zalo"].filter(n => !v(n) || (n === "email" && !/^\S+@\S+\.\S+$/.test(v(n))));
    ["name", "email", "zalo"].forEach(n => f.elements[n].classList.toggle("err", bad.includes(n)));
    if (bad.length) { msg.textContent = "Vui lòng điền họ tên, email đúng và số Zalo."; return; }
    btn.disabled = true; msg.textContent = "Đang gửi...";
    const body = "[GÓI QUỸ 222tr] Zalo: " + v("zalo") + (v("fund") ? " · Quỹ: " + v("fund") : "") + (v("message") ? "\n" + v("message") : "");
    try {
      const r = await fetch("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/contact_submit", { method: "POST", signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined, headers: { "Content-Type": "application/json", apikey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" }, body: JSON.stringify({ p_name: v("name"), p_email: v("email"), p_message: body, p_lang: "vi" }) });
      const j = r.ok ? await r.json() : null;
      if (j && j.ok) { f.reset(); msg.textContent = "Đã gửi. Admin sẽ liên hệ lại với bạn."; }
      else msg.textContent = WHY[j && j.error] || "Chưa gửi được. Vui lòng thử lại sau ít phút.";
    } catch (e) { msg.textContent = "Chưa gửi được. Kiểm tra mạng rồi thử lại."; }
    btn.disabled = false;
  });
})();
