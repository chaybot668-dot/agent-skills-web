/* Mua lẻ Wistone Quant Trading. Giá và mã giảm giá do MÁY CHỦ quyết định (create-payment); trang chỉ hiển thị và đối chiếu.
   Lệch số tiền thì dừng, không chuyển khách sang trả. Khóa dưới đây là khóa công khai, giống members.js. */
(() => {
  "use strict";
  const PLAN = {
    "quant-1y": { n: "Quant Trading · 1 năm", old: 8900000, now: 6800000, code: "" },
    "quant-3y": { n: "Quant Trading · 3 năm", old: 17900000, now: 13700000, code: "WISTONE1TR" },
    "quant-life": { n: "Quant Trading · Trọn đời", old: 29000000, now: 22200000, code: "WISTONE1TR" },
  };
  const ADMIN_ZALO = "";   // điền số Zalo admin (chỉ chữ số) để hiện ngay trong ô sau thanh toán; để trống thì không hiện số
  const AFTER = "Vui lòng liên hệ admin để nhận mã kích hoạt." + (ADMIN_ZALO ? " Zalo admin: " + ADMIN_ZALO + "." : " Admin cũng sẽ liên hệ bạn qua Zalo hoặc email của tài khoản.");
  const CODES = { WISTONE1TR: { off: 1000000, min: 10000000 } };
  const $ = s => document.querySelector(s), vnd = n => n.toLocaleString("vi-VN") + "đ";
  const dlg = $("#buyDlg"), code = $("#buyCode"), zalo = $("#buyZalo"), ack = $("#buyAck"), msg = $("#buyMsg"), go = $("#buyGo");
  if (!dlg) return;
  const sb = window.supabase ? window.supabase.createClient("https://qgmobyxanpfoclgpfwvm.supabase.co", "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71",
    { auth: Object.assign({ persistSession: true, autoRefreshToken: true }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) }) : null;
  let id = "";
  const expected = () => { const p = PLAN[id], c = CODES[code.value.trim().toUpperCase()]; return p.now - (c && p.now >= c.min ? c.off : 0); };
  const show = () => { const p = PLAN[id], e = expected(); $("#buyImg").src = "img/pz/" + { "quant-1y": "khoi-hanh", "quant-3y": "tich-luy", "quant-life": "di-san" }[id] + ".webp"; $("#buyT").textContent = p.n; $("#buyOld").textContent = vnd(p.old); $("#buyNew").textContent = vnd(e); };
  const open = k => { id = k; code.value = PLAN[k].code; ack.checked = false; msg.textContent = ""; go.disabled = false; show(); dlg.showModal(); };
  document.querySelectorAll("[data-buy]").forEach(b => b.addEventListener("click", () => open(b.dataset.buy)));
  code.addEventListener("input", show);
  const login = () => { try { sessionStorage.setItem("qt_buy", id); } catch (e) { } if (window.WC && WC.setNext) WC.setNext("quant-trading.html#goi"); location.href = "account.html"; };
  const WHY = { already_owned: "Tài khoản này đã sở hữu gói đang chọn. Vui lòng liên hệ admin để nhận mã kích hoạt.", product_unavailable: "Thanh toán gói này đang được mở. Vui lòng liên hệ WISTONE để được giữ giá khai trương.", voucher: "Mã ưu đãi không dùng được cho đơn này. Xóa mã rồi thử lại.", not_signed_in: "Vui lòng đăng nhập lại." };
  go.addEventListener("click", async () => {
    msg.textContent = "";
    if (!ack.checked) { msg.textContent = "Vui lòng tích đồng ý điều khoản."; return; }
    if (!sb) { msg.textContent = "Chưa tải được cổng thanh toán. Tải lại trang rồi thử lại."; return; }
    go.disabled = true;
    try {
      const s = await sb.auth.getSession();
      if (!s.data || !s.data.session) return login();
      if (window.WC && WC.refClaim) await WC.refClaim(sb);
      const z = zalo.value.trim().slice(0, 30);
      if (z) { try { await sb.auth.updateUser({ data: { zalo: z } }); } catch (e) { } }   // chỉ để admin liên hệ; lỗi thì vẫn thanh toán
      const c = code.value.trim().toUpperCase();
      const { data, error } = await sb.functions.invoke("create-payment", { body: c ? { item: "prod:" + id, voucher: c } : { item: "prod:" + id } });
      if (error || !data || !data.checkoutUrl) { let k = ""; try { k = (await error.context.json()).error || ""; } catch (e) { } throw new Error(k || "x"); }
      if (Number(data.amount) !== expected()) throw new Error("price");
      dlg.close();
      if (window.WC && WC.pay && data.qrCode) WC.pay.open({ data, sb, lang: () => "vi", okText: () => "Hoàn tất", okDesc: () => AFTER, onPaid: async () => { } });
      else location.href = data.checkoutUrl;
    } catch (e) {
      msg.textContent = WHY[e.message] || (e.message === "price" ? "Giá đang được cập nhật, chưa trừ tiền. Vui lòng liên hệ WISTONE." : "Chưa tạo được đơn. Vui lòng thử lại sau ít phút.");
    }
    go.disabled = false;
  });
  try { const k = sessionStorage.getItem("qt_buy"); if (k && PLAN[k] && sb) sb.auth.getSession().then(s => { if (s.data && s.data.session) { sessionStorage.removeItem("qt_buy"); open(k); } }); } catch (e) { }
})();
