/* WISTONE CAPITAL: trang quản trị. Quyền thật do MÁY CHỦ quyết định (bảng admins + Row Level Security + các hàm kiểm tra is_admin()),
   xem supabase/schema-v6-admin.sql và schema-v7-admin-plus.sql. Trang này chỉ là giao diện: người không phải admin vào cũng không ghi được gì. */
(function () {
  "use strict";
  const AUTH = { url: "https://qgmobyxanpfoclgpfwvm.supabase.co", anonKey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71", bucket: "premium-pdfs", redirectPath: "admin.html" };
  const root = document.getElementById("adRoot");
  if (!root) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase();
  const slug = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "tai-lieu";
  const vnd = n => (n == null || n === "" ? "" : Number(n).toLocaleString("vi-VN") + " đ");
  const money = (n, c) => (c === "USD" ? "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 }) : vnd(n));
  const dt = d => (d ? new Date(d).toLocaleString("vi-VN") : "");
  const dday = d => (d ? new Date(d).toLocaleDateString("vi-VN") : "Vĩnh viễn");
  const CATS = [["foundation", "Nền tảng"], ["strategy", "Chiến lược"], ["risk", "Quản trị rủi ro"], ["tools", "Công cụ và mẫu biểu"]];
  const LEVELS = [["beginner", "Cơ bản"], ["intermediate", "Trung cấp"], ["advanced", "Nâng cao"]];
  const catName = v => (CATS.find(c => c[0] === v) || [, v || ""])[1];
  const TABS = [["overview", "Tổng quan"], ["docs", "Tài liệu"], ["offer", "Giá và khuyến mãi"], ["members", "Khách và quyền"], ["orders", "Đơn hàng"], ["lessons", "Bài học Supreme"], ["vouchers", "Mã giảm giá"]];
  const STATUS = { PAID: "Đã trả", PENDING: "Chờ trả", CREATE_FAILED: "Tạo đơn lỗi", AMOUNT_MISMATCH: "Lệch tiền" };

  if (!window.supabase) { root.innerHTML = `<div class="mb-box"><p>Không tải được thư viện Supabase.</p></div>`; return; }
  const sb = window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) });
  let session = null, isAdmin = false, tab = "overview", products = [], orders = [], members = [], waitlist = [], offer = null, stats = null, claimed = null, lessons = null, vouchers = null, chatUrl = "";
  let msg = null, busy = false, pdfjs = null, editId = null, dFilter = "all", dQ = "", oFilter = "all";

  const note = (type, text) => { msg = { type, text }; const m = $("#adMsg"); if (m) { m.className = "ad-msg is-" + type; m.textContent = text; m.hidden = false; m.scrollIntoView({ block: "nearest", behavior: "smooth" }); } };
  const opt = (a, sel) => a.map(([v, l]) => `<option value="${v}"${v === sel ? " selected" : ""}>${esc(l)}</option>`).join("");

  /* ---------- giá hiện hành theo cùng quy tắc với máy chủ ---------- */
  function offerStatus() {
    if (!offer) return "";
    const end = offer.promo_end ? new Date(offer.promo_end + "T23:59:59+07:00").getTime() : 0;
    if (!offer.promo_end) return "Không có khuyến mãi theo hạn: khách đang thấy và trả GIÁ BÁN.";
    const cap = offer.promo_cap || 0;
    const gone = cap > 0 && claimed != null && claimed >= cap;
    if (end <= Date.now()) return "Khuyến mãi ĐÃ HẾT HẠN: khách thấy và trả GIÁ NIÊM YẾT.";
    if (gone) return `Khuyến mãi ĐÃ HẾT SUẤT (${claimed}/${cap}): khách thấy và trả GIÁ NIÊM YẾT.`;
    return `Khuyến mãi ĐANG CHẠY đến ${new Date(offer.promo_end).toLocaleDateString("vi-VN")}${cap > 0 ? `, đã dùng ${claimed == null ? "?" : claimed}/${cap} suất` : ""}: khách thấy và trả GIÁ BÁN.`;
  }

  /* ---------- các tab ---------- */
  function vOverview() {
    const s = stats || {};
    const card = (v, l) => `<div class="ad-card"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
    const act = products.filter(p => p.active).length;
    const recent = orders.slice(0, 8).map(o => `<tr><td>${esc(o.order_code)}</td><td>${esc(o.email || "")}</td><td>${esc(o.item)}</td><td>${esc(money(o.amount, o.currency))}</td><td><span class="ad-st st-${esc(o.status)}">${esc(STATUS[o.status] || o.status)}</span></td><td>${esc(dt(o.created_at))}</td></tr>`).join("");
    return `<div class="ad-quick"><a class="ad-qbtn" href="forum.html#post">Đăng bài mới trong Supreme Lounge</a><a class="ad-qbtn is-alt" href="forum.html">Mở diễn đàn</a><a class="ad-qbtn is-alt" href="account.html">Trang tài khoản của tôi</a></div><div class="ad-cards">${card(vnd(s.revenue_total || 0), "Doanh thu (đơn đã trả)")}${card(vnd(s.revenue_30d || 0), "Doanh thu 30 ngày")}${s.revenue_usd_total != null ? card(money(s.revenue_usd_total || 0, "USD"), "Doanh thu USD (PayPal)") + card(money(s.revenue_usd_30d || 0, "USD"), "USD 30 ngày") : ""}${card(s.orders_paid || 0, "Đơn đã trả")}${card(s.members_active || 0, "Thành viên đang hoạt động")}${card(`${act}/${products.length}`, "Tài liệu đang bán / tổng")}${card(s.orders_pending || 0, "Đơn chờ trả (24h)")}${s.waitlist != null ? card(s.waitlist, "Danh sách chờ (khách tiếng Anh)") : ""}</div>
      ${s.orders_issue ? `<p class="ad-msg is-err">Có ${s.orders_issue} đơn lỗi hoặc lệch tiền, hãy xem tab Đơn hàng.</p>` : ""}
      <div class="ad-qa"><button type="button" class="btn btn-primary" data-go="docs-new">+ Thêm tài liệu mới</button><button type="button" class="btn btn-ghost" data-go="offer">Chỉnh giá và khuyến mãi</button></div>
      <h2 class="mb-h2">Đơn gần đây</h2>${recent ? `<div class="ad-tw" tabindex="0" role="region" aria-label="Bảng dữ liệu"><table class="ad-t"><thead><tr><th>Mã đơn</th><th>Email</th><th>Mua</th><th>Số tiền</th><th>Trạng thái</th><th>Thời gian</th></tr></thead><tbody>${recent}</tbody></table></div>` : `<p class="mb-empty">Chưa có đơn.</p>`}`;
  }
  function filteredDocs() {
    const q = norm(dQ);
    return products.filter(p => (dFilter === "all" || (dFilter === "on" ? p.active : !p.active)) && (!q || norm(p.title_vi + " " + p.title_en + " " + p.id).includes(q)));
  }
  const hasTierCol = () => products.some(p => "min_tier" in p);
  function vDocs() {
    const list = filteredDocs();
    const rows = list.map((p, i) => `<tr><td><b>${esc(p.title_vi)}</b><br><small>${esc(p.id)} · ${esc(p.file_path)}${p.pages ? " · " + esc(p.pages) + " trang" : ""}</small></td><td>${esc(vnd(p.price_vnd))}</td><td>${esc(catName(p.category))}${p.min_tier ? `<br><span class="ad-st st-PAID">${p.min_tier === "y1" ? "Chỉ Diamond" : "Gold trở lên"}</span>` : ""}</td><td><span class="ad-st ${p.active ? "st-PAID" : "st-OFF"}">${p.active ? "Đang bán" : "Đang ẩn"}</span></td><td>${esc(p.sort)}</td>
      <td class="ad-act"><button type="button" class="btn btn-ghost btn-sm" data-edit="${esc(p.id)}">Sửa</button><button type="button" class="btn btn-ghost btn-sm" data-view="${esc(p.id)}">Xem thử</button><button type="button" class="btn btn-ghost btn-sm" data-toggle="${esc(p.id)}">${p.active ? "Ẩn" : "Hiện"}</button><button type="button" class="btn btn-ghost btn-sm" data-up="${esc(p.id)}" aria-label="Lên">↑</button><button type="button" class="btn btn-ghost btn-sm" data-down="${esc(p.id)}" aria-label="Xuống">↓</button><button type="button" class="btn btn-ghost btn-sm" data-del="${esc(p.id)}">Xóa</button></td></tr>`).join("");
    return `<h2 class="mb-h2 sr-only">Tài liệu</h2><div class="ad-bar"><input type="search" id="dQ" aria-label="Tìm tài liệu" placeholder="Tìm theo tên hoặc mã" value="${esc(dQ)}"><select id="dF" aria-label="Lọc theo trạng thái"><option value="all"${dFilter === "all" ? " selected" : ""}>Tất cả</option><option value="on"${dFilter === "on" ? " selected" : ""}>Đang bán</option><option value="off"${dFilter === "off" ? " selected" : ""}>Đang ẩn</option></select><button type="button" class="btn btn-primary" id="dNew">+ Thêm tài liệu</button></div>
      ${list.length ? `<div class="ad-tw" tabindex="0" role="region" aria-label="Bảng dữ liệu"><table class="ad-t"><thead><tr><th>Tài liệu</th><th>Giá</th><th>Nhóm</th><th>Trạng thái</th><th>Thứ tự</th><th><span class="sr-only">Thao tác</span></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="mb-empty">Không có tài liệu phù hợp.</p>`}
      <p class="mb-fine">Thứ tự nhỏ hơn hiện trước trong kho. Nút "Xem thử" mở PDF trong tab mới (chỉ bạn thấy, liên kết hết hạn sau 2 phút).</p>`;
  }
  function vOffer() {
    const o = offer || {};
    const num = (id, l, v, h) => `<label>${l}<input type="number" id="${id}" min="0" step="1000" value="${esc(v == null ? "" : v)}" inputmode="numeric">${h ? `<small>${h}</small>` : ""}</label>`;
    return `<p class="ad-msg is-ok" id="adOfferState">${esc(offerStatus())}</p>
      <form id="adOffer" class="ad-form" novalidate>
        <h2 class="mb-h2 sr-only">Giá và khuyến mãi</h2>
        <h3 class="ad-h3">Gói 3 tháng</h3><div class="ad-two">${num("oM3S", "Giá bán (VND)", o.price_m3_sale)}${num("oM3L", "Giá niêm yết (VND)", o.price_m3_list)}</div>
        ${"price_m6_sale" in o ? `<h3 class="ad-h3">Gói 6 tháng</h3><div class="ad-two">${num("oM6S", "Giá bán (VND)", o.price_m6_sale)}${num("oM6L", "Giá niêm yết (VND)", o.price_m6_list)}</div>` : `<p class="mb-fine">Chạy supabase/schema-v14-vnd-6month.sql để thêm gói 6 tháng bằng VND (và deploy lại create-payment, payos-webhook).</p>`}
        <h3 class="ad-h3">Gói 12 tháng</h3><div class="ad-two">${num("oY1S", "Giá bán (VND)", o.price_y1_sale)}${num("oY1L", "Giá niêm yết (VND)", o.price_y1_list)}</div>
        <h3 class="ad-h3">Khách nói tiếng Anh (USD, số nguyên đô la)</h3>
        <p class="mb-fine">Giá niêm yết để trống nếu không có. Chỉ khi có khuyến mãi theo hạn và có giá niêm yết thì trang mới hiện giá gạch.</p>
        <div class="ad-three">${["3", "6", "1"].map(k => { const id = k === "1" ? "y1" : "m" + k; const nm = k === "1" ? "12 tháng" : k + " tháng"; return `<fieldset><legend>${nm}</legend><label>Giá bán<input type="number" id="oU${k}S" min="1" step="1" value="${esc(o["usd_" + id + "_sale"] == null ? "" : o["usd_" + id + "_sale"])}"></label><label>Giá niêm yết<input type="number" id="oU${k}L" min="1" step="1" value="${esc(o["usd_" + id + "_list"] == null ? "" : o["usd_" + id + "_list"])}"></label></fieldset>`; }).join("")}</div>
        <h3 class="ad-h3">Thanh toán PayPal cho khách tiếng Anh</h3>
        ${"paypal_on" in o ? `<label class="ad-sw"><input type="checkbox" id="oPP"${o.paypal_on ? " checked" : ""}> <span><b>Bật thanh toán PayPal cho khách</b><small>Tắt: khách tiếng Anh chỉ thấy nút "Notify me". Bật khi đã đặt khóa PayPal Live và đã tự mua thử một đơn. Bạn luôn thử được bằng đường dẫn có ?paytest=1.</small></span></label>` : `<p class="mb-fine">Chạy supabase/schema-v13-paypal-switch.sql để có công tắc này.</p>`}
        <h3 class="ad-h3">Khuyến mãi theo hạn (tùy chọn)</h3>
        <div class="ad-two"><label>Ngày kết thúc (giờ Việt Nam)<input type="date" id="oEnd" value="${esc(o.promo_end || "")}"><small>Để trống = không có khuyến mãi theo hạn. Khi đặt ngày: còn hạn thì thu GIÁ BÁN, hết hạn hoặc hết suất thì thu GIÁ NIÊM YẾT.</small></label>
        <label>Số suất ưu đãi<input type="number" id="oCap" min="0" step="1" value="${esc(o.promo_cap || "")}" inputmode="numeric"><small>Để trống hoặc 0 = không giới hạn. Đếm theo số gói đã cấp.</small></label></div>
        <p class="mb-fine">Thay đổi có hiệu lực NGAY cho khách (cả giá hiển thị lẫn giá thu tiền). Nếu hết hạn hoặc hết suất, bạn phải giữ đúng cam kết với khách.</p>
        <button type="submit" class="btn btn-primary btn-lg" id="oGo">Lưu giá và khuyến mãi</button></form>`;
  }
  function vMembers() {
    const rows = members.map(m => `<tr><td>${esc(m.email)}</td><td>${esc(m.product_title)}</td><td>${esc(m.source || "")}</td><td>${esc(dday(m.expires_at))}</td><td>${esc(dt(m.created_at))}</td><td><button type="button" class="btn btn-ghost btn-sm" data-revoke="${esc(m.id)}">Thu hồi</button></td></tr>`).join("");
    const grantOpts = `<option value="plan-all">Gói thành viên (toàn bộ kho)</option><option value="plan-forum">Supreme (diễn đàn Supreme Lounge)</option>` + products.map(p => `<option value="${esc(p.id)}">${esc(p.title_vi)}</option>`).join("");
    return `<h2 class="mb-h2">Cấp quyền thủ công</h2>
      <form id="adGrant" class="ad-form ad-inline" novalidate><label>Email khách<input type="email" id="gEmail" required></label><label>Quyền<select id="gProd">${grantOpts}</select></label><label>Số ngày (trống = vĩnh viễn)<input type="number" id="gDays" min="1" placeholder="90 hoặc 365 cho gói"></label><button type="submit" class="btn btn-primary">Cấp quyền</button></form>
      <p class="mb-fine">Khách phải đăng nhập Google ít nhất một lần để có tài khoản.</p>
      <h2 class="mb-h2">Danh sách chờ thanh toán quốc tế (${waitlist.length})</h2>${waitlist.length ? `<div class="ad-tw" tabindex="0" role="region" aria-label="Bảng dữ liệu"><table class="ad-t"><thead><tr><th>Email</th><th>Gói quan tâm</th><th>Đăng ký lúc</th></tr></thead><tbody>${waitlist.map(w => `<tr><td>${esc(w.email)}</td><td>${esc({ m3: "3 tháng", m6: "6 tháng", y1: "12 tháng" }[w.plan] || w.plan)}</td><td>${esc(dt(w.created_at))}</td></tr>`).join("")}</tbody></table></div>` : `<p class="mb-empty">Chưa có ai.</p>`}
      <h2 class="mb-h2">Quyền đã cấp (${members.length})</h2>${members.length ? `<div class="ad-tw" tabindex="0" role="region" aria-label="Bảng dữ liệu"><table class="ad-t"><thead><tr><th>Email</th><th>Quyền</th><th>Quyền xem · EXP</th><th>Hết hạn</th><th>Ngày cấp</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="mb-empty">Chưa có quyền nào được cấp.</p>`}`;
  }
  /* ---------- MÃ GIẢM GIÁ ---------- */
  function vVouchers() {
    if (vouchers === null) return `<h2 class="mb-h2 sr-only">Mã giảm giá</h2><p class="ad-msg is-warn">Chưa có bảng mã giảm giá: hãy chạy supabase/schema-v16-vouchers.sql trong SQL Editor, rồi tải lại trang.</p>`;
    const used = c => orders.filter(o => o.voucher_code === c && o.status === "PAID").length;
    const exp = v => (v.expires_at ? new Date(v.expires_at).getTime() <= Date.now() : false);
    const PL = { m3: "3 tháng", m6: "6 tháng", y1: "12 tháng" };
    const rows = vouchers.map(v => `<tr><td><b>${esc(v.code)}</b>${v.note ? `<br><small>${esc(v.note)}</small>` : ""}</td><td>${v.kind === "fixed" && v.plan_prices ? Object.keys(v.plan_prices).map(k => esc((PL[k] || k) + ": " + vnd(v.plan_prices[k]))).join("<br>") : v.kind === "percent" ? esc(v.value) + "%" : esc(vnd(v.value))}</td><td>${esc(used(v.code))}${v.max_uses ? " / " + esc(v.max_uses) : " / không giới hạn"}</td><td>${esc(v.per_user)}</td><td>${v.plans && v.plans.length ? esc(v.plans.map(x => PL[x] || x).join(", ")) : "Mọi gói và tài liệu"}</td><td>${v.expires_at ? esc(dt(v.expires_at)) : "Không hết hạn"}</td><td><span class="ad-st ${v.active && !exp(v) ? "st-PAID" : "st-PENDING"}">${exp(v) ? "Hết hạn" : v.active ? "Đang bật" : "Đã tắt"}</span></td><td><button type="button" class="btn btn-ghost btn-sm" data-vtoggle="${esc(v.code)}">${v.active ? "Tắt" : "Bật"}</button></td></tr>`).join("");
    return `<h2 class="mb-h2">Tạo mã giảm giá</h2>
      <form id="adVch" class="ad-form" novalidate>
        <div class="ad-two"><label>Mã (chữ không dấu, số, - hoặc _; 3–32 ký tự)<input id="vCode" maxlength="32" autocapitalize="characters" autocomplete="off" required placeholder="WISTONE10"></label>
        <label>Kiểu giảm<select id="vKind"><option value="percent">Giảm theo phần trăm (tối đa 90%)</option><option value="amount">Giảm số tiền cố định (VND)</option><option value="fixed">Giá cố định theo gói (đưa giá gói về đúng mức bạn đặt)</option></select></label></div>
        <fieldset class="ad-fs" id="vFixed" hidden><legend>Giá phải trả sau khi nhập mã (VND). Để trống gói nào thì mã không áp dụng cho gói đó</legend><div class="ad-two"><label>Gói 3 tháng<input id="vFx3" type="number" min="1000" step="1000" inputmode="numeric"></label><label>Gói 6 tháng<input id="vFx6" type="number" min="1000" step="1000" inputmode="numeric"></label></div><label>Gói 12 tháng<input id="vFx12" type="number" min="1000" step="1000" inputmode="numeric"></label></fieldset>
        <div class="ad-two"><label id="vValW">Giá trị giảm (% hoặc số tiền VND)<input id="vVal" type="number" min="1" step="1" placeholder="10 hoặc 50000"></label>
        <label>Tổng số lượt dùng (trống = không giới hạn)<input id="vMax" type="number" min="1" step="1"></label></div>
        <div class="ad-two"><label>Số lần mỗi tài khoản được dùng<input id="vPer" type="number" min="1" step="1" value="1"></label>
        <label>Hết hạn hết ngày (giờ Việt Nam, trống = không hết hạn)<input id="vEnd" type="date"></label></div>
        <fieldset class="ad-fs" id="vPlans"><legend>Áp dụng cho gói (không chọn = mọi gói và tài liệu lẻ)</legend><label class="ad-chk"><input type="checkbox" name="vPlan" value="m3"> 3 tháng</label> <label class="ad-chk"><input type="checkbox" name="vPlan" value="m6"> 6 tháng</label> <label class="ad-chk"><input type="checkbox" name="vPlan" value="y1"> 12 tháng</label></fieldset>
        <label>Ghi chú nội bộ<input id="vNote" maxlength="120" placeholder="Ví dụ: tặng khách giới thiệu"></label>
        <button type="submit" class="btn btn-primary">Tạo mã</button></form>
      <h2 class="mb-h2">Các mã hiện có (${vouchers.length})</h2>
      ${vouchers.length ? `<div class="ad-tw" tabindex="0" role="region" aria-label="Bảng mã giảm giá"><table class="ad-t"><thead><tr><th>Mã</th><th>Giảm</th><th>Đã dùng</th><th>Mỗi tài khoản</th><th>Áp dụng</th><th>Hết hạn</th><th>Trạng thái</th><th><span class="sr-only">Thao tác</span></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="mb-empty">Chưa có mã nào.</p>`}
      <p class="mb-fine">Lượt dùng chỉ tính đơn ĐÃ TRẢ TIỀN; đơn đang chờ trả tiền giữ chỗ 35 phút. Mã chỉ áp dụng cho thanh toán VND qua payOS. Mã "giá cố định theo gói" (như TUHAOVIETNAM) hiện chỉ tạo bằng SQL; ở đây bạn bật hoặc tắt được. Để giữ lịch sử đối soát, không có nút xóa mã: hãy tắt mã.</p>`;
  }
  async function onVoucher(e) {
    e.preventDefault(); if (busy) return;
    const code = $("#vCode").value.trim().toUpperCase(), kind = $("#vKind").value, val = Number($("#vVal").value), max = $("#vMax").value.trim(), per = Number($("#vPer").value || 1), end = $("#vEnd").value;
    const plans = $$('input[name="vPlan"]:checked', root).map(x => x.value);
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) return note("err", "Mã chỉ gồm chữ không dấu, số, - hoặc _ và dài 3–32 ký tự.");
    let planPrices = null, fixedPlans = null;
    if (kind === "fixed") {
      planPrices = {}; for (const [id, sel] of [["m3", "#vFx3"], ["m6", "#vFx6"], ["y1", "#vFx12"]]) { const raw = $(sel).value.trim(); if (raw === "") continue; const n = Number(raw); if (!Number.isInteger(n) || n < 1000) return note("err", "Giá cố định phải là số nguyên từ 1.000 đ trở lên."); planPrices[id] = n; }
      fixedPlans = Object.keys(planPrices); if (!fixedPlans.length) return note("err", "Nhập giá cố định cho ít nhất một gói.");
    }
    if (kind !== "fixed" && (!Number.isInteger(val) || val < 1)) return note("err", "Giá trị giảm phải là số nguyên dương.");
    if (kind === "percent" && val > 90) return note("err", "Giảm theo phần trăm tối đa 90%.");
    if (kind === "amount" && val < 1000) return note("err", "Số tiền giảm tối thiểu 1.000 đ.");
    if (max !== "" && (!Number.isInteger(Number(max)) || Number(max) < 1)) return note("err", "Tổng số lượt phải là số nguyên dương.");
    if (!Number.isInteger(per) || per < 1) return note("err", "Số lần mỗi tài khoản phải là số nguyên dương.");
    busy = true;
    const r = await sb.from("vouchers").insert({ code, kind, value: kind === "fixed" ? 1 : val, plan_prices: planPrices, max_uses: max === "" ? null : Number(max), per_user: per, plans: kind === "fixed" ? fixedPlans : (plans.length ? plans : null), expires_at: end ? end + "T23:59:59+07:00" : null, note: $("#vNote").value.trim() || null });
    busy = false;
    if (r.error) return note("err", /duplicate|unique|23505/i.test(r.error.message) ? "Mã này đã tồn tại." : "Không tạo được mã: " + r.error.message);
    msg = { type: "ok", text: `Đã tạo mã ${code}.` }; await load();
  }
  /* ---------- BÀI HỌC VIDEO SUPREME ---------- */
  function vLessons() {
    if (lessons === null) return `<h2 class="mb-h2 sr-only">Bài học Supreme</h2><p class="ad-msg is-warn">Chưa có bảng bài học: hãy chạy supabase/schema-v22-supreme-learn.sql trong SQL Editor, rồi tải lại trang.</p>`;
    const rows = lessons.map(l => `<tr><td>${l.level}.${l.pos}</td><td><b>${esc(l.title)}</b></td><td>${l.free ? "Miễn phí xem thử" : "Chỉ Supreme"} · ${l.exp} EXP</td><td>${l.duration_s ? Math.round(l.duration_s / 60) + " phút" : ""}</td><td><span class="ad-st ${l.published ? "st-PAID" : "st-PENDING"}">${l.published ? "Đang hiện" : "Bản nháp"}</span></td><td><button type="button" class="btn btn-ghost" data-lpub="${l.id}">${l.published ? "Ẩn" : "Hiện"}</button> <button type="button" class="btn btn-ghost" data-lfree="${l.id}">${l.free ? "Khóa lại" : "Cho xem thử"}</button> <button type="button" class="btn btn-ghost" data-ldel="${l.id}">Xóa</button></td></tr>`).join("");
    return `<h2 class="mb-h2">Bài học video Supreme (${lessons.length})</h2><p class="mb-fine">Mọi người xem được tên bài và lộ trình tại learn.html; video của bài khóa chỉ thành viên Supreme còn hạn xem được, bài "Miễn phí xem thử" thì ai đăng nhập cũng xem. Bài ở trạng thái Bản nháp chỉ admin thấy. Video nên đặt YouTube "Không công khai" hoặc Vimeo rồi dán đường dẫn vào ô bên dưới.</p>
      <form class="ad-form" id="adLesson" novalidate><div class="ad-two"><label>Level (1 đến 20)<input id="lLv" type="number" min="1" max="20" value="1"></label><label>Thứ tự trong level (nhỏ hiện trước)<input id="lPos" type="number" min="0" value="${(lessons.filter(x => x.level === 1).length + 1)}"></label></div>
        <label>Tiêu đề bài<input id="lTitle" maxlength="160" placeholder="Ví dụ: Dùng indicator tìm vùng giá trị"></label>
        <label>Mô tả ngắn (không bắt buộc)<textarea id="lSum" rows="3" maxlength="1200"></textarea></label>
        <div class="ad-two"><label>Nguồn video<select id="lProv"><option value="youtube">YouTube (dán đường dẫn hoặc mã)</option><option value="vimeo">Vimeo (dán đường dẫn hoặc số)</option><option value="storage">Kho riêng supreme-videos (đường dẫn tệp)</option></select></label><label>Đường dẫn / mã video<input id="lRef" maxlength="300" placeholder="https://youtu.be/..."></label></div>
        <div class="ad-two"><label>Thời lượng (phút)<input id="lMin" type="number" min="0" max="600" value="10"></label><label>EXP khi học xong (0 đến 1000)<input id="lExp" type="number" min="0" max="1000" value="50"></label></div>
        <div class="ad-two"><label class="ad-chk"><input id="lFree" type="checkbox"> Miễn phí xem thử (ai đăng nhập cũng xem)</label><label class="ad-chk"><input id="lPub" type="checkbox" checked> Hiện ngay</label></div>
        <button type="submit" class="btn btn-primary">Thêm bài</button></form>
      <form class="ad-form" id="adChat" novalidate><label>Link nhóm chat Supreme (Telegram, Zalo, Discord... chỉ thành viên còn hạn thấy)<input id="cUrl" maxlength="300" placeholder="https://t.me/+xxxx" value="${esc(chatUrl)}"></label><button type="submit" class="btn btn-primary">Lưu link nhóm chat</button></form>
      ${lessons.length ? `<div class="ad-tw" tabindex="0" role="region" aria-label="Bảng bài học"><table class="ad-t"><thead><tr><th>Level.Số</th><th>Bài</th><th>Nguồn</th><th>Thời lượng</th><th>Trạng thái</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="mb-fine">Chưa có bài nào.</p>`}`;
  }
  function parseRef(prov, raw) {
    raw = String(raw || "").trim();
    if (prov === "youtube") { const m = /(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{6,20})/.exec(raw) || /^([\w-]{6,20})$/.exec(raw); return m ? m[1] : ""; }
    if (prov === "vimeo") { const m = /vimeo\.com\/(?:.*\/)?(\d{5,12})/.exec(raw) || /^(\d{5,12})$/.exec(raw); return m ? m[1] : ""; }
    return /^[\w\-./]{3,300}$/.test(raw) && !raw.includes("..") ? raw : "";
  }
  async function onLesson(e) {
    e.preventDefault(); if (busy) return;
    const prov = $("#lProv").value, ref = parseRef(prov, $("#lRef").value), title = $("#lTitle").value.trim(), lv = Number($("#lLv").value), pos = Number($("#lPos").value), min = Number($("#lMin").value || 0);
    if (title.length < 3) return note("err", "Tiêu đề phải từ 3 ký tự.");
    if (!ref) return note("err", prov === "youtube" ? "Chưa nhận ra mã YouTube. Hãy dán đường dẫn dạng https://youtu.be/xxxx." : prov === "vimeo" ? "Chưa nhận ra số Vimeo. Hãy dán đường dẫn dạng https://vimeo.com/123456789." : "Đường dẫn tệp không hợp lệ.");
    if (!Number.isInteger(lv) || lv < 1 || lv > 20 || !Number.isInteger(pos) || pos < 0) return note("err", "Level từ 1 đến 20 và thứ tự là số nguyên không âm.");
    const exp = Number($("#lExp").value); if (!Number.isInteger(exp) || exp < 0 || exp > 1000) return note("err", "EXP là số nguyên từ 0 đến 1000.");
    busy = true;
    const r = await sb.from("supreme_lessons").insert({ level: lv, pos, title, summary: $("#lSum").value.trim(), duration_s: Math.max(0, Math.min(36000, Math.round(min * 60))), free: $("#lFree").checked, exp, published: $("#lPub").checked }).select("id").single();
    if (r.error || !r.data) { busy = false; return note("err", "Không thêm được bài: " + (r.error ? r.error.message : "")); }
    const m = await sb.from("supreme_lesson_media").insert({ lesson_id: r.data.id, provider: prov, ref });
    if (m.error) { await sb.from("supreme_lessons").delete().eq("id", r.data.id); busy = false; return note("err", "Không lưu được video: " + m.error.message); }
    busy = false;
    msg = { type: "ok", text: `Đã thêm bài "${title}".` }; await load();
  }
  async function lToggle(id) {
    const l = (lessons || []).find(x => x.id === id); if (!l) return;
    const r = await sb.from("supreme_lessons").update({ published: !l.published }).eq("id", id); if (r.error) return note("err", r.error.message);
    msg = { type: "ok", text: l.published ? "Đã ẩn bài." : "Đã hiện bài." }; await load();
  }
  async function lFree(id) {
    const l = (lessons || []).find(x => x.id === id); if (!l) return;
    const r = await sb.from("supreme_lessons").update({ free: !l.free }).eq("id", id); if (r.error) return note("err", r.error.message);
    msg = { type: "ok", text: l.free ? "Đã khóa lại bài (chỉ thành viên Supreme xem)." : "Đã cho xem thử miễn phí." }; await load();
  }
  async function onChat(e) {
    e.preventDefault(); if (busy) return; const v = $("#cUrl").value.trim();
    if (v && !/^https:\/\/[^\s]{4,290}$/i.test(v)) return note("err", "Link nhóm chat phải bắt đầu bằng https://");
    busy = true; const r = await sb.from("supreme_settings").upsert({ key: "chat_url", value: v }, { onConflict: "key" }); busy = false;
    if (r.error) return note("err", "Không lưu được: " + r.error.message);
    msg = { type: "ok", text: v ? "Đã lưu link nhóm chat." : "Đã xóa link nhóm chat." }; await load();
  }
  async function lDel(id) {
    const l = (lessons || []).find(x => x.id === id); if (!l || !confirm(`Xóa bài "${l.title}"? Tiến độ học của thành viên ở bài này cũng bị xóa. Không hoàn tác được.`)) return;
    const r = await sb.from("supreme_lessons").delete().eq("id", id); if (r.error) return note("err", r.error.message);
    msg = { type: "ok", text: "Đã xóa bài." }; await load();
  }
  async function vToggle(code) {
    const v = (vouchers || []).find(x => x.code === code); if (!v) return;
    const r = await sb.from("vouchers").update({ active: !v.active }).eq("code", code);
    if (r.error) return note("err", r.error.message);
    msg = { type: "ok", text: `${v.active ? "Đã tắt" : "Đã bật"} mã ${code}.` }; await load();
  }
  function vOrders() {
    const list = orders.filter(o => oFilter === "all" || o.status === oFilter);
    const rows = list.map(o => `<tr><td>${esc(o.order_code)}</td><td>${esc(o.email || "")}</td><td>${esc(o.item)}</td><td>${esc(money(o.amount, o.currency))}</td><td><span class="ad-st st-${esc(o.status)}">${esc(STATUS[o.status] || o.status)}</span></td><td>${esc(dt(o.created_at))}</td><td>${esc(dt(o.paid_at))}</td></tr>`).join("");
    return `<h2 class="mb-h2 sr-only">Đơn hàng</h2><div class="ad-bar"><select id="oF" aria-label="Lọc theo trạng thái đơn"><option value="all">Tất cả trạng thái</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${oFilter === k ? " selected" : ""}>${esc(v)}</option>`).join("")}</select><button type="button" class="btn btn-ghost" id="oCsv">Tải CSV</button></div>
      ${list.length ? `<div class="ad-tw" tabindex="0" role="region" aria-label="Bảng dữ liệu"><table class="ad-t"><thead><tr><th>Mã đơn</th><th>Email</th><th>Mua</th><th>Số tiền</th><th>Trạng thái</th><th>Tạo lúc</th><th>Trả lúc</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="mb-empty">Không có đơn.</p>`}<p class="mb-fine">Hiển thị tối đa 200 đơn gần nhất.</p>`;
  }
  function dialogHtml() {
    const p = products.find(x => x.id === editId) || {};
    const add = !editId;
    return `<dialog id="adDlg" class="ad-dlg"><form id="adForm" class="ad-form" novalidate method="dialog">
      <h2 class="mb-h2">${add ? "Thêm tài liệu mới" : "Sửa tài liệu"}</h2>
      <label>${add ? "Tệp PDF" : "Thay tệp PDF (để trống nếu giữ nguyên)"}<input type="file" id="adFile" accept="application/pdf"${add ? " required" : ""}></label>
      <label>Tên tiếng Việt<input type="text" id="adTv" maxlength="120" required value="${esc(p.title_vi || "")}"></label>
      <label>Tên tiếng Anh<input type="text" id="adTe" maxlength="120" value="${esc(p.title_en || "")}"></label>
      <label>Mô tả tiếng Việt<textarea id="adDv" rows="2" maxlength="300">${esc(p.desc_vi || "")}</textarea></label>
      <label>Mô tả tiếng Anh<textarea id="adDe" rows="2" maxlength="300">${esc(p.desc_en || "")}</textarea></label>
      <div class="ad-two"><label>Giá (VND)<input type="number" id="adPrice" min="1000" step="1000" inputmode="numeric" required value="${esc(p.price_vnd || "")}"></label><label>Giá USD (khách tiếng Anh, tùy chọn)<input type="number" id="adUsd" min="1" step="1" inputmode="numeric" value="${esc(p.price_usd || "")}"></label></div>
      <label>Số trang<input type="number" id="adPages" min="1" placeholder="tự đếm khi chọn tệp" value="${esc(p.pages || "")}"></label>
      <div class="ad-two"><label>Nhóm<select id="adCat">${opt(CATS, p.category)}</select></label><label>Cấp độ<select id="adLvl">${opt(LEVELS, p.level)}</select></label></div>
      ${hasTierCol() ? `<label>Cấp truy cập (tài liệu cấp cao)<select id="adMin">${opt([["", "Tất cả các gói"], ["m6", "Gold trở lên (gói 6 và 12 tháng)"], ["y1", "Chỉ Diamond (gói 12 tháng)"]], p.min_tier || "")}</select><small>Máy chủ kiểm soát: gói thấp hơn không đọc được tệp, kể cả khi biết đường dẫn. Người mua lẻ vẫn đọc được tài liệu họ đã mua.</small></label>` : `<p class="mb-fine">Chạy supabase/schema-v15-tiered-docs.sql để đặt cấp truy cập cho tài liệu.</p>`}
      <label>Thứ tự hiển thị (nhỏ hơn hiện trước)<input type="number" id="adSort" step="1" value="${esc(add ? products.length + 1 : p.sort)}"></label>
      <label class="ad-chk"><input type="checkbox" id="adActive"${add || p.active ? " checked" : ""}> Đang bán (bỏ chọn để ẩn khỏi kho)</label>
      <p id="adDlgMsg" class="ad-msg" hidden role="alert"></p>
      <div class="ad-dact"><button type="button" class="btn btn-ghost" id="adCancel">Hủy</button><button type="submit" class="btn btn-primary btn-lg" id="adGo">${add ? "Tải lên và tạo" : "Lưu thay đổi"}</button></div></form></dialog>`;
  }

  function view() {
    if (!session) return `<div class="mb-box"><h1 class="mb-h2">Quản trị</h1><p>Đăng nhập bằng tài khoản Google quản trị để tiếp tục.</p><button type="button" class="btn btn-primary btn-lg" id="adLogin">Đăng nhập bằng Google</button></div>`;
    if (!isAdmin) return `<div class="mb-box"><h1 class="mb-h2">Không có quyền</h1><p>Tài khoản <b>${esc(session.user.email)}</b> không phải quản trị viên.</p><button type="button" class="btn btn-ghost" id="adOut">Đăng xuất</button></div>`;
    const body = { overview: vOverview, docs: vDocs, offer: vOffer, members: vMembers, orders: vOrders, vouchers: vVouchers, lessons: vLessons }[tab]();
    return `<div class="ad-top"><h1 class="mb-h2">Quản trị WISTONE</h1><div><span class="ad-who">${esc(session.user.email)}</span><button type="button" class="btn btn-ghost btn-sm" id="adOut">Đăng xuất</button></div></div>
      <nav class="ad-tabs" aria-label="Mục quản trị">${TABS.map(([k, l]) => `<button type="button" class="ad-tab${tab === k ? " on" : ""}" data-tab="${k}" aria-pressed="${tab === k}">${esc(l)}</button>`).join("")}</nav>
      <p id="adMsg" class="ad-msg${msg ? " is-" + msg.type : ""}" ${msg ? "" : "hidden"} role="status">${msg ? esc(msg.text) : ""}</p>
      <div class="ad-body">${body}</div>${dialogHtml()}`;
  }

  function paint() {
    const keep = document.activeElement && (document.activeElement.id === "dQ") ? document.activeElement.selectionStart : null;
    root.innerHTML = view();
    const on = (sel, ev, fn) => $$(sel, root).forEach(e => e.addEventListener(ev, fn));
    on("#adLogin", "click", () => sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: new URL(AUTH.redirectPath, location.href).href } }));
    on("#adOut", "click", async () => { await sb.auth.signOut(); });
    on("[data-tab]", "click", e => { tab = e.currentTarget.dataset.tab; msg = null; paint(); });
    on("[data-go]", "click", e => { const g = e.currentTarget.dataset.go; if (g === "docs-new") { tab = "docs"; paint(); openDlg(null); } else { tab = g; paint(); } });
    on("#dNew", "click", () => openDlg(null));
    on("[data-edit]", "click", e => openDlg(e.currentTarget.dataset.edit));
    on("[data-view]", "click", e => preview(e.currentTarget.dataset.view));
    on("[data-toggle]", "click", e => toggle(e.currentTarget.dataset.toggle));
    on("[data-up]", "click", e => move(e.currentTarget.dataset.up, -1));
    on("[data-down]", "click", e => move(e.currentTarget.dataset.down, 1));
    on("[data-del]", "click", e => remove(e.currentTarget.dataset.del));
    on("[data-revoke]", "click", e => revoke(e.currentTarget.dataset.revoke));
    on("#dQ", "input", e => { dQ = e.target.value; paint(); const q = $("#dQ"); if (q) { q.focus(); q.setSelectionRange(dQ.length, dQ.length); } });
    on("#dF", "change", e => { dFilter = e.target.value; paint(); });
    on("#oF", "change", e => { oFilter = e.target.value; paint(); });
    on("#oCsv", "click", csv);
    on("#adFile", "change", onFile);
    on("#adForm", "submit", onSave);
    on("#adCancel", "click", () => { const d = $("#adDlg"); if (d && d.close) d.close(); });
    on("#adGrant", "submit", onGrant);
    on("#adOffer", "submit", onOffer);
    on("#adVch", "submit", onVoucher);
    on("#vKind", "change", e => { const f = e.currentTarget.value === "fixed"; $("#vFixed").hidden = !f; $("#vPlans").hidden = f; $("#vValW").hidden = f; });
    on("[data-vtoggle]", "click", e => vToggle(e.currentTarget.dataset.vtoggle));
    on("#adLesson", "submit", onLesson);
    on("[data-lpub]", "click", e => lToggle(Number(e.currentTarget.dataset.lpub)));
    on("#adChat", "submit", onChat);
    on("[data-lfree]", "click", e => lFree(Number(e.currentTarget.dataset.lfree)));
    on("[data-ldel]", "click", e => lDel(Number(e.currentTarget.dataset.ldel)));
    if (keep != null) { const q = $("#dQ"); if (q) q.setSelectionRange(keep, keep); }
  }

  function openDlg(id) {
    editId = id; paint();
    const d = $("#adDlg"); if (d && d.showModal) d.showModal(); else if (d) d.setAttribute("open", "");
  }
  function dlgMsg(type, text) { const m = $("#adDlgMsg"); if (m) { m.className = "ad-msg is-" + type; m.textContent = text; m.hidden = false; } }

  async function onFile() {
    const file = $("#adFile").files[0]; if (!file) return;
    if (!$("#adTv").value) $("#adTv").value = file.name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ").trim();
    try {
      if (!pdfjs) { pdfjs = await import("./vendor/pdf.min.mjs"); pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", location.href).href; }
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      $("#adPages").value = pdf.numPages;
    } catch (e) { dlgMsg("warn", "Không đọc được số trang, bạn có thể nhập tay."); }
  }

  async function load() {
    const { data: sess } = await sb.auth.getSession(); session = sess && sess.session;
    isAdmin = false;
    if (session) {
      const r = await sb.rpc("is_admin"); isAdmin = !!(r && r.data === true);
      if (isAdmin) {
        const [p, o, of, st, mb, cl, wl, vc, lsn, cfg] = await Promise.all([
          sb.from("products").select("*").not("id", "in", "(plan-all,plan-forum)").order("sort", { ascending: true }),
          sb.from("orders").select("*").order("created_at", { ascending: false }).limit(200),
          sb.from("offer").select("*").eq("id", 1).maybeSingle(),
          sb.rpc("admin_stats"), sb.rpc("admin_members"), sb.rpc("offer_claimed"), sb.rpc("admin_waitlist"),
          sb.from("vouchers").select("*").order("created_at", { ascending: false }),
          sb.from("supreme_lessons").select("*").order("level").order("pos").order("id"),
          sb.from("supreme_settings").select("*").eq("key", "chat_url").maybeSingle(),
        ]);
        chatUrl = cfg && !cfg.error && cfg.data && cfg.data.value || "";
        lessons = lsn && !lsn.error && Array.isArray(lsn.data) ? lsn.data : null;
        vouchers = vc && !vc.error && Array.isArray(vc.data) ? vc.data : null;
        products = p.data || []; orders = o.data || []; offer = (of && of.data) || null;
        stats = st && !st.error ? st.data : null; members = mb && !mb.error && Array.isArray(mb.data) ? mb.data : [];
        waitlist = wl && !wl.error && Array.isArray(wl.data) ? wl.data : [];
        claimed = cl && !cl.error && typeof cl.data === "number" ? cl.data : null;
        if (st && st.error) msg = msg || { type: "warn", text: "Chưa có thống kê và danh sách khách: hãy chạy supabase/schema-v7-admin-plus.sql." };
      }
    }
    paint();
  }

  async function onSave(e) {
    e.preventDefault(); if (busy) return;
    const add = !editId, old = products.find(x => x.id === editId);
    const file = $("#adFile").files[0], tv = $("#adTv").value.trim(), price = Number($("#adPrice").value);
    if (add && !file) return dlgMsg("err", "Hãy chọn một tệp PDF.");
    if (file && file.type !== "application/pdf") return dlgMsg("err", "Tệp phải là PDF.");
    if (!tv) return dlgMsg("err", "Hãy nhập tên tiếng Việt.");
    if (!Number.isInteger(price) || price < 1000) return dlgMsg("err", "Giá phải là số nguyên từ 1.000 đ trở lên.");
    busy = true; const btn = $("#adGo"); btn.disabled = true; btn.textContent = "Đang xử lý…";
    const fields = { title_vi: tv, title_en: $("#adTe").value.trim() || tv, desc_vi: $("#adDv").value.trim() || null, desc_en: $("#adDe").value.trim() || null, price_vnd: price, price_usd: Number($("#adUsd").value) || null, pages: Number($("#adPages").value) || null, category: $("#adCat").value, level: $("#adLvl").value, active: $("#adActive").checked, sort: Number($("#adSort").value) || 0 };
    if ($("#adMin")) fields.min_tier = $("#adMin").value || null;
    let id = old ? old.id : slug(tv), path = old ? old.file_path : null;
    try {
      if (add) {
        const taken = new Set(products.map(p => p.id)); for (let i = 2; taken.has(id); i++) id = slug(tv) + "-" + i;
        path = id + ".pdf";
        const up = await sb.storage.from(AUTH.bucket).upload(path, file, { contentType: "application/pdf", upsert: false });
        if (up.error) throw new Error("Tải tệp lên thất bại: " + up.error.message);
        const ins = await sb.from("products").insert({ id, file_path: path, ...fields });
        if (ins.error) { await sb.storage.from(AUTH.bucket).remove([path]); throw new Error("Tạo sản phẩm thất bại: " + ins.error.message); }
      } else {
        if (file) {   // thay tệp PDF, giữ nguyên đường dẫn để khách đã mua vẫn xem được
          const up = await sb.storage.from(AUTH.bucket).upload(path, file, { contentType: "application/pdf", upsert: true });
          if (up.error) throw new Error("Thay tệp thất bại: " + up.error.message);
        }
        const upd = await sb.from("products").update(fields).eq("id", id);
        if (upd.error) throw new Error("Lưu thất bại: " + upd.error.message);
      }
      busy = false; const d = $("#adDlg"); if (d && d.close) d.close(); editId = null;
      msg = { type: "ok", text: add ? `Đã tạo "${tv}" (mã ${id}, ${vnd(price)}).` : `Đã lưu "${tv}".` }; await load();
    } catch (err) { busy = false; dlgMsg("err", err.message); btn.disabled = false; btn.textContent = add ? "Tải lên và tạo" : "Lưu thay đổi"; }
  }

  async function toggle(id) {
    const p = products.find(x => x.id === id); if (!p) return;
    const r = await sb.from("products").update({ active: !p.active }).eq("id", id);
    if (r.error) return note("err", r.error.message); msg = { type: "ok", text: `${p.active ? "Đã ẩn" : "Đã hiện"}: ${p.title_vi}` }; await load();
  }
  async function move(id, dir) {
    const i = products.findIndex(x => x.id === id), j = i + dir; if (i < 0 || j < 0 || j >= products.length) return;
    const a = products[i], b = products[j]; let sa = a.sort, sb2 = b.sort;
    if (sa === sb2) { sa = i + 1; sb2 = j + 1; }
    const r1 = await sb.from("products").update({ sort: sb2 }).eq("id", a.id), r2 = await sb.from("products").update({ sort: sa }).eq("id", b.id);
    if (r1.error || r2.error) return note("err", (r1.error || r2.error).message); msg = null; await load();
  }
  async function remove(id) {
    const p = products.find(x => x.id === id); if (!p) return;
    if (!confirm(`Xóa "${p.title_vi}" và tệp PDF của nó? Không hoàn tác được. Khách đã mua sẽ mất quyền xem.`)) return;
    const r = await sb.from("products").delete().eq("id", id);
    if (r.error) return note("err", r.error.message);
    await sb.storage.from(AUTH.bucket).remove([p.file_path]); msg = { type: "ok", text: `Đã xóa: ${p.title_vi}` }; await load();
  }
  async function preview(id) {
    const p = products.find(x => x.id === id); if (!p) return;
    const w = window.open("", "_blank");
    const r = await sb.storage.from(AUTH.bucket).createSignedUrl(p.file_path, 120);
    if (r.error || !r.data) { if (w) w.close(); return note("err", "Không tạo được liên kết xem thử: " + ((r.error && r.error.message) || "")); }
    if (w) w.location.href = r.data.signedUrl; else note("warn", "Trình duyệt chặn cửa sổ mới, hãy cho phép cửa sổ bật lên rồi thử lại.");
  }
  async function revoke(id) {
    const m = members.find(x => String(x.id) === String(id)); if (!m) return;
    if (!confirm(`Thu hồi quyền "${m.product_title}" của ${m.email}?`)) return;
    const r = await sb.rpc("admin_revoke", { p_id: Number(id) });
    if (r.error) return note("err", r.error.message); msg = { type: "ok", text: `Đã thu hồi quyền của ${m.email}.` }; await load();
  }
  async function onGrant(e) {
    e.preventDefault();
    const email = $("#gEmail").value.trim(), prod = $("#gProd").value, d = $("#gDays").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return note("err", "Email không hợp lệ.");
    const r = await sb.rpc("admin_grant_access", { p_email: email, p_product: prod, p_days: d ? Number(d) : null });
    if (r.error) return note("err", r.error.message);
    if (r.data !== "OK") return note("warn", String(r.data));
    msg = { type: "ok", text: `Đã cấp quyền cho ${email}.` }; await load();
  }
  async function onOffer(e) {
    e.preventDefault();
    const n = id => { const v = $(id).value.trim(); return v === "" ? null : Number(v); };
    const v = { price_m3_sale: n("#oM3S"), price_m3_list: n("#oM3L"), price_y1_sale: n("#oY1S"), price_y1_list: n("#oY1L"), promo_end: $("#oEnd").value || null, promo_cap: n("#oCap") || null };
    for (const k of ["price_m3_sale", "price_m3_list", "price_y1_sale", "price_y1_list"]) if (!Number.isInteger(v[k]) || v[k] < 1000) return note("err", "Mỗi mức giá phải là số nguyên từ 1.000 đ trở lên.");
    if (v.price_m3_sale > v.price_m3_list || v.price_y1_sale > v.price_y1_list) return note("err", "Giá bán không được cao hơn giá niêm yết.");
    if (v.promo_end && !/^\d{4}-\d{2}-\d{2}$/.test(v.promo_end)) return note("err", "Ngày kết thúc không hợp lệ.");
    const un = id => { const x = $(id).value.trim(); return x === "" ? null : Number(x); };
    const usdv = { usd_m3_sale: un("#oU3S"), usd_m3_list: un("#oU3L"), usd_m6_sale: un("#oU6S"), usd_m6_list: un("#oU6L"), usd_y1_sale: un("#oU1S"), usd_y1_list: un("#oU1L") };
    for (const k of ["usd_m3_sale", "usd_m6_sale", "usd_y1_sale"]) if (!Number.isInteger(usdv[k]) || usdv[k] < 1) return note("err", "Giá USD bán phải là số nguyên dương.");
    for (const p of ["m3", "m6", "y1"]) { const l = usdv["usd_" + p + "_list"]; if (l != null && (!Number.isInteger(l) || l < usdv["usd_" + p + "_sale"])) return note("err", "Giá USD niêm yết (nếu có) phải là số nguyên và không thấp hơn giá bán."); }
    Object.assign(v, usdv);
    if ($("#oM6S")) {
      v.price_m6_sale = n("#oM6S"); v.price_m6_list = n("#oM6L");
      if (!Number.isInteger(v.price_m6_sale) || v.price_m6_sale < 1000 || !Number.isInteger(v.price_m6_list) || v.price_m6_list < 1000) return note("err", "Giá gói 6 tháng phải là số nguyên từ 1.000 đ trở lên.");
      if (v.price_m6_sale > v.price_m6_list) return note("err", "Giá bán gói 6 tháng không được cao hơn giá niêm yết.");
    }
    if ($("#oPP")) v.paypal_on = $("#oPP").checked;
    const r = await sb.from("offer").update(v).eq("id", 1);
    if (r.error) return note("err", "Lưu thất bại: " + r.error.message + ". Bạn đã chạy schema-v7 và schema-v8-international.sql chưa?");
    msg = { type: "ok", text: "Đã lưu giá và khuyến mãi. Khách thấy thay đổi ngay." }; await load();
  }
  function csv() {
    const head = ["order_code", "email", "item", "amount", "currency", "provider", "status", "created_at", "paid_at"];
    const q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    const lines = [head.join(",")].concat(orders.filter(o => oFilter === "all" || o.status === oFilter).map(o => head.map(h => q(o[h])).join(",")));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" })); a.download = "wistone-orders.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  sb.auth.onAuthStateChange(ev => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") load(); });
  root.innerHTML = `<div class="mb-box"><h1 class="mb-h2 sr-only">Quản trị</h1><p>Đang tải…</p></div>`; load();
})();
