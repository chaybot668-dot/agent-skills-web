/* WISTONE CAPITAL: trang quản trị. Quyền thật do MÁY CHỦ quyết định (bảng admins + Row Level Security + các hàm kiểm tra is_admin()),
   xem supabase/schema-v6-admin.sql và schema-v7-admin-plus.sql. Trang này chỉ là giao diện: người không phải admin vào cũng không ghi được gì. */
(function () {
  "use strict";
  const AUTH = { url: "https://qgmobyxanpfoclgpfwvm.supabase.co", anonKey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71", bucket: "premium-pdfs", redirectPath: "admin.html" };
  const root = document.getElementById("qlRoot");
  if (!root) return;
  // Quản trị mặc định nền tối (xanh đêm); nút ở thanh bên đổi sang sáng, nhớ riêng cho trang quản trị.
  const setTheme = v => { document.documentElement.setAttribute("data-theme", v); document.documentElement.style.colorScheme = v; const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = v === "light" ? "#f2f4f9" : "#0a1020"; };
  let qlTheme = "dark"; try { qlTheme = localStorage.getItem("wc_ad_theme") === "light" ? "light" : "dark"; } catch (e) { }
  setTheme(qlTheme);
  root.addEventListener("click", e => { if (!e.target.closest("[data-adtheme]")) return; qlTheme = qlTheme === "light" ? "dark" : "light"; setTheme(qlTheme); try { localStorage.setItem("wc_ad_theme", qlTheme); } catch (x) { } const c = root.querySelector("#qlBk"); if (c) c.classList.toggle("bk-dark", qlTheme === "dark"); });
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
  const TABS = [["overview", "Tổng quan"], ["users", "Người dùng"], ["growth", "Tăng trưởng"], ["orders", "Đơn hàng"], ["qt", "Quant Trading"], ["offer", "Giá và khuyến mãi"], ["vouchers", "Mã giảm giá"], ["partners", "Đối tác"], ["okx", "Cổng OKX"], ["members", "Khách và quyền"], ["bk", "Lịch 1:1"], ["docs", "Tài liệu"], ["lessons", "Bài học Supreme"], ["yt", "Video YouTube"], ["challenge", "Thử thách tri thức"]];
  const GRP = { overview: "Theo dõi", orders: "Bán hàng", members: "Khách hàng", docs: "Nội dung" };   // tiêu đề nhóm đứng trước mục đầu tiên của nhóm
  const TICON = { growth: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>`, okx: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h14v10H5zM8 11V8a4 4 0 018 0v3"/></svg>`, bk: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v16H4zM4 10h16M8 3v4M16 3v4"/></svg>`, users: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3v18h18M7 15l4-4 3 3 5-6"/></svg>`, yt: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a3 3 0 013-3h12a3 3 0 013 3v10a3 3 0 01-3 3H6a3 3 0 01-3-3zM10 9l5 3-5 3z"/></svg>`, challenge: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/></svg>`, partners: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 20h5v-2a3 3 0 00-5.4-1.8M17 20H7m10 0v-2c0-.7-.1-1.3-.4-1.8M7 20H2v-2a3 3 0 015.4-1.8M7 20v-2c0-.7.1-1.3.4-1.8m0 0a5 5 0 019.2 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>`, overview: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10"/></svg>`, docs: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/></svg>`, offer: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8zM7.5 7.5h.01"/></svg>`, members: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 20v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 10a4 4 0 100-8 4 4 0 000 8zM22 20v-2a4 4 0 00-3-3.9M16 2.1a4 4 0 010 7.8"/></svg>`, orders: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4zM3 6h18M16 10a4 4 0 01-8 0"/></svg>`, lessons: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7l-7 5 7 5zM1 5h15v14H1z"/></svg>`, vouchers: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12v10H4V12M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"/></svg>`, out: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>` };
  const TDESC = { qt: "Nhập mã kích hoạt cho khách, trả lời tin nhắn và đăng tệp khách được tải.", users: "Theo dõi hành trình: khách mới vào web, đăng ký tài khoản, bỏ giỏ hàng, mua hàng và đọc tài liệu.", yt: "Danh mục video học nhóm trên YouTube (riêng tư) và đối chiếu danh sách email Sếp đã thêm bên YouTube với thành viên Supreme.", bk: "Lịch đặt buổi 1:1 của thành viên Elite và Legacy. Bấm ô trống để báo bận, bấm buổi đã đặt để gửi liên kết, đánh dấu đã học hoặc báo bận và hoàn buổi.", okx: "Đăng ký OKX qua link của Sếp + KYC2 thì mở tài liệu riêng. Duyệt tay hoặc thu hồi từng khách.", challenge: "Tiến độ học viên, tỉ lệ vượt bài kiểm tra từng tài liệu và cài đặt mốc voucher.", overview: "Doanh thu, đơn hàng và lối tắt các việc hay làm.", docs: "Tải lên, sửa giá, ẩn hiện tài liệu PDF trong kho Academy.", offer: "Giá các gói thành viên và khuyến mãi theo hạn.", members: "Cấp, thu hồi quyền và danh sách chờ.", orders: "Theo dõi đơn payOS và PayPal, tải CSV đối soát.", lessons: "Đăng, sửa, sắp xếp video bài học của lớp Supreme.", vouchers: "Tạo và bật tắt mã giảm giá.", partners: "Duyệt đối tác, rà soát hoa hồng, khấu trừ thuế và chi trả." };
  const STATUS = { PAID: "Đã trả", PENDING: "Chờ trả", CREATE_FAILED: "Tạo đơn lỗi", AMOUNT_MISMATCH: "Lệch tiền" };

  if (!window.supabase) { root.innerHTML = `<div class="mb-box"><p>Không tải được thư viện Supabase.</p></div>`; return; }
  const sb = window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) });
  let session = null, isAdmin = false, tab = "overview", products = [], orders = [], members = [], waitlist = [], offer = null, stats = null, claimed = null, lessons = null, vouchers = null, chatUrl = "", videoUrl = "";
  let adminName = "", msg = null, busy = false, pdfjs = null, editId = null, dFilter = "all", dQ = "", oFilter = "all";

  const note = (type, text) => { msg = { type, text }; const m = $("#qlMsg"); if (m) { m.className = "ql-msg is-" + type; m.textContent = text; m.hidden = false; m.scrollIntoView({ block: "nearest", behavior: "smooth" }); } };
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
    const card = (v, l) => `<div class="ql-card"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
    const act = products.filter(p => p.active).length;
    const recent = orders.slice(0, 8).map(o => `<tr><td>${esc(o.order_code)}</td><td>${esc(o.email || "")}</td><td>${esc(o.item)}</td><td>${esc(money(o.amount, o.currency))}</td><td><span class="ql-st st-${esc(o.status)}">${esc(STATUS[o.status] || o.status)}</span></td><td>${esc(dt(o.created_at))}</td></tr>`).join("");
    return `<div class="ql-quick"><a class="ql-qbtn" href="forum.html#post">Đăng bài mới trong Supreme Lounge</a><a class="ql-qbtn is-alt" href="forum.html">Mở diễn đàn</a><a class="ql-qbtn is-alt" href="account.html">Trang tài khoản của tôi</a></div><div class="ql-cards">${card(vnd(s.revenue_total || 0), "Doanh thu (đơn đã trả)")}${card(vnd(s.revenue_30d || 0), "Doanh thu 30 ngày")}${s.revenue_usd_total != null ? card(money(s.revenue_usd_total || 0, "USD"), "Doanh thu USD (PayPal)") + card(money(s.revenue_usd_30d || 0, "USD"), "USD 30 ngày") : ""}${card(s.orders_paid || 0, "Đơn đã trả")}${card(s.members_active || 0, "Thành viên đang hoạt động")}${card(`${act}/${products.length}`, "Tài liệu đang bán / tổng")}${card(s.orders_pending || 0, "Đơn chờ trả (24h)")}${s.waitlist != null ? card(s.waitlist, "Danh sách chờ (khách tiếng Anh)") : ""}</div>
      ${s.orders_issue ? `<p class="ql-msg is-err">Có ${s.orders_issue} đơn lỗi hoặc lệch tiền, hãy xem tab Đơn hàng.</p>` : ""}
      <div class="ql-qa"><button type="button" class="btn btn-primary" data-go="docs-new">+ Thêm tài liệu mới</button><button type="button" class="btn btn-ghost" data-go="offer">Chỉnh giá và khuyến mãi</button></div>
      <h2 class="mb-h2">Đơn gần đây</h2>${recent ? `<div class="ql-tw" tabindex="0" role="region" aria-label="Bảng dữ liệu"><table class="ql-t"><thead><tr><th>Mã đơn</th><th>Email</th><th>Mua</th><th>Số tiền</th><th>Trạng thái</th><th>Thời gian</th></tr></thead><tbody>${recent}</tbody></table></div>` : `<p class="mb-empty">Chưa có đơn.</p>`}`;
  }
  function filteredDocs() {
    const q = norm(dQ);
    return products.filter(p => (dFilter === "all" || (dFilter === "on" ? p.active : !p.active)) && (!q || norm(p.title_vi + " " + p.title_en + " " + p.id).includes(q)));
  }
  const hasTierCol = () => products.some(p => "min_tier" in p);
  function vDocs() {
    const list = filteredDocs();
    const rows = list.map((p, i) => `<tr><td><b>${esc(p.title_vi)}</b><br><small>${esc(p.id)} · ${esc(p.file_path)}${p.pages ? " · " + esc(p.pages) + " trang" : ""}</small></td><td>${esc(vnd(p.price_vnd))}</td><td>${esc(catName(p.category))}${p.min_tier ? `<br><span class="ql-st st-PAID">${p.min_tier === "y1" ? "Chỉ Diamond" : "Gold trở lên"}</span>` : ""}</td><td><span class="ql-st ${p.active ? "st-PAID" : "st-OFF"}">${p.active ? "Đang bán" : "Đang ẩn"}</span></td><td>${esc(p.sort)}</td>
      <td class="ql-act"><button type="button" class="btn btn-ghost btn-sm" data-edit="${esc(p.id)}">Sửa</button><button type="button" class="btn btn-ghost btn-sm" data-view="${esc(p.id)}">Xem thử</button><button type="button" class="btn btn-ghost btn-sm" data-toggle="${esc(p.id)}">${p.active ? "Ẩn" : "Hiện"}</button><button type="button" class="btn btn-ghost btn-sm" data-up="${esc(p.id)}" aria-label="Lên">↑</button><button type="button" class="btn btn-ghost btn-sm" data-down="${esc(p.id)}" aria-label="Xuống">↓</button><button type="button" class="btn btn-ghost btn-sm" data-del="${esc(p.id)}">Xóa</button></td></tr>`).join("");
    return `<h2 class="mb-h2 sr-only">Tài liệu</h2><div class="ql-bar"><input type="search" id="dQ" aria-label="Tìm tài liệu" placeholder="Tìm theo tên hoặc mã" value="${esc(dQ)}"><select id="dF" aria-label="Lọc theo trạng thái"><option value="all"${dFilter === "all" ? " selected" : ""}>Tất cả</option><option value="on"${dFilter === "on" ? " selected" : ""}>Đang bán</option><option value="off"${dFilter === "off" ? " selected" : ""}>Đang ẩn</option></select><button type="button" class="btn btn-primary" id="dNew">+ Thêm tài liệu</button></div>
      ${list.length ? `<div class="ql-tw" tabindex="0" role="region" aria-label="Bảng dữ liệu"><table class="ql-t"><thead><tr><th>Tài liệu</th><th>Giá</th><th>Nhóm</th><th>Trạng thái</th><th>Thứ tự</th><th><span class="sr-only">Thao tác</span></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="mb-empty">Không có tài liệu phù hợp.</p>`}
      <p class="mb-fine">Thứ tự nhỏ hơn hiện trước trong kho. Nút "Xem thử" mở PDF trong tab mới (chỉ bạn thấy, liên kết hết hạn sau 2 phút).</p>`;
  }
  function vOffer() {
    const o = offer || {};
    const num = (id, l, v, h) => `<label>${l}<input type="number" id="${id}" min="0" step="1000" value="${esc(v == null ? "" : v)}" inputmode="numeric">${h ? `<small>${h}</small>` : ""}</label>`;
    return `<p class="ql-msg is-ok" id="qlOfferState">${esc(offerStatus())}</p>
      <form id="qlOffer" class="ql-form" novalidate>
        <h2 class="mb-h2 sr-only">Giá và khuyến mãi</h2>
        <h3 class="ql-h3">Gói 6 tháng (Bạc)</h3><div class="ql-two">${num("oM3S", "Giá bán (VND)", o.price_m3_sale)}${num("oM3L", "Giá niêm yết (VND)", o.price_m3_list)}</div>
        ${"price_m6_sale" in o ? `<h3 class="ql-h3">Gói 3 năm (Vàng)</h3><div class="ql-two">${num("oM6S", "Giá bán (VND)", o.price_m6_sale)}${num("oM6L", "Giá niêm yết (VND)", o.price_m6_list)}</div>` : `<p class="mb-fine">Chạy supabase/schema-v14-vnd-6month.sql để thêm gói 6 tháng bằng VND (và deploy lại create-payment, payos-webhook).</p>`}
        <h3 class="ql-h3">Gói trọn đời (Kim cương)</h3><div class="ql-two">${num("oY1S", "Giá bán (VND)", o.price_y1_sale)}${num("oY1L", "Giá niêm yết (VND)", o.price_y1_list)}</div>
        <h3 class="ql-h3">Khách nói tiếng Anh (USD, số nguyên đô la)</h3>
        <p class="mb-fine">Giá niêm yết để trống nếu không có. Chỉ khi có khuyến mãi theo hạn và có giá niêm yết thì trang mới hiện giá gạch.</p>
        <div class="ql-three">${["3", "6", "1"].map(k => { const id = k === "1" ? "y1" : "m" + k; const nm = k === "1" ? "Trọn đời" : k === "3" ? "6 tháng" : k === "6" ? "3 năm" : k + " tháng"; return `<fieldset><legend>${nm}</legend><label>Giá bán<input type="number" id="oU${k}S" min="1" step="1" value="${esc(o["usd_" + id + "_sale"] == null ? "" : o["usd_" + id + "_sale"])}"></label><label>Giá niêm yết<input type="number" id="oU${k}L" min="1" step="1" value="${esc(o["usd_" + id + "_list"] == null ? "" : o["usd_" + id + "_list"])}"></label></fieldset>`; }).join("")}</div>
        <h3 class="ql-h3">Thanh toán PayPal cho khách tiếng Anh</h3>
        ${"paypal_on" in o ? `<label class="ql-sw"><input type="checkbox" id="oPP"${o.paypal_on ? " checked" : ""}> <span><b>Bật thanh toán PayPal cho khách</b><small>Tắt: khách tiếng Anh chỉ thấy nút "Notify me". Bật khi đã đặt khóa PayPal Live và đã tự mua thử một đơn. Bạn luôn thử được bằng đường dẫn có ?paytest=1.</small></span></label>` : `<p class="mb-fine">Chạy supabase/schema-v13-paypal-switch.sql để có công tắc này.</p>`}
        <h3 class="ql-h3">Khuyến mãi theo hạn (tùy chọn)</h3>
        <div class="ql-two"><label>Ngày kết thúc (giờ Việt Nam)<input type="date" id="oEnd" value="${esc(o.promo_end || "")}"><small>Để trống = không có khuyến mãi theo hạn. Khi đặt ngày: còn hạn thì thu GIÁ BÁN, hết hạn hoặc hết suất thì thu GIÁ NIÊM YẾT.</small></label>
        <label>Số suất ưu đãi<input type="number" id="oCap" min="0" step="1" value="${esc(o.promo_cap || "")}" inputmode="numeric"><small>Để trống hoặc 0 = không giới hạn. Đếm theo số gói đã cấp.</small></label></div>
        <p class="mb-fine">Thay đổi có hiệu lực NGAY cho khách (cả giá hiển thị lẫn giá thu tiền). Nếu hết hạn hoặc hết suất, bạn phải giữ đúng cam kết với khách.</p>
        <button type="submit" class="btn btn-primary btn-lg" id="oGo">Lưu giá và khuyến mãi</button></form>`;
  }
  function vMembers() {
    const rows = members.map(m => `<tr><td>${esc(m.email)}</td><td>${esc(m.product_title)}</td><td>${esc(m.source || "")}</td><td>${esc(dday(m.expires_at))}</td><td>${esc(dt(m.created_at))}</td><td><button type="button" class="btn btn-ghost btn-sm" data-revoke="${esc(m.id)}">Thu hồi</button></td></tr>`).join("");
    const grantOpts = `<option value="plan-all">Gói thành viên (toàn bộ kho)</option><option value="plan-forum">Supreme (diễn đàn Supreme Lounge)</option>` + products.map(p => `<option value="${esc(p.id)}">${esc(p.title_vi)}</option>`).join("");
    return `<h2 class="mb-h2">Cấp quyền thủ công</h2>
      <form id="qlGrant" class="ql-form ql-inline" novalidate><label>Email khách<input type="email" id="gEmail" required></label><label>Quyền<select id="gProd">${grantOpts}</select></label><label>Số ngày (trống = vĩnh viễn)<input type="number" id="gDays" min="1" placeholder="90 hoặc 365 cho gói"></label><button type="submit" class="btn btn-primary">Cấp quyền</button></form>
      <p class="mb-fine">Khách phải đăng nhập Google ít nhất một lần để có tài khoản.</p>
      <h2 class="mb-h2">Danh sách chờ thanh toán quốc tế (${waitlist.length})</h2>${waitlist.length ? `<div class="ql-tw" tabindex="0" role="region" aria-label="Bảng dữ liệu"><table class="ql-t"><thead><tr><th>Email</th><th>Gói quan tâm</th><th>Đăng ký lúc</th></tr></thead><tbody>${waitlist.map(w => `<tr><td>${esc(w.email)}</td><td>${esc({ m3: "6 tháng", m6: "3 năm", y1: "Trọn đời" }[w.plan] || w.plan)}</td><td>${esc(dt(w.created_at))}</td></tr>`).join("")}</tbody></table></div>` : `<p class="mb-empty">Chưa có ai.</p>`}
      <h2 class="mb-h2">Quyền đã cấp (${members.length})</h2>${members.length ? `<div class="ql-tw" tabindex="0" role="region" aria-label="Bảng dữ liệu"><table class="ql-t"><thead><tr><th>Email</th><th>Quyền</th><th>Quyền xem · EXP</th><th>Hết hạn</th><th>Ngày cấp</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="mb-empty">Chưa có quyền nào được cấp.</p>`}`;
  }
  /* ---------- MÃ GIẢM GIÁ ---------- */
  function vVouchers() {
    if (vouchers === null) return `<h2 class="mb-h2 sr-only">Mã giảm giá</h2><p class="ql-msg is-warn">Chưa có bảng mã giảm giá: hãy chạy supabase/schema-v16-vouchers.sql trong SQL Editor, rồi tải lại trang.</p>`;
    const used = c => orders.filter(o => (o.voucher_code === c || o.voucher_code2 === c) && o.status === "PAID").length;
    const exp = v => (v.expires_at ? new Date(v.expires_at).getTime() <= Date.now() : false);
    const PL = { m3: "6 tháng", m6: "3 năm", y1: "Trọn đời" };
    const rows = vouchers.map(v => `<tr><td><b>${esc(v.code)}</b>${v.is_default ? ` <span class="ql-st st-PAID">Mặc định</span>` : ""}${v.note ? `<br><small>${esc(v.note)}</small>` : ""}</td><td>${v.kind === "fixed" && v.plan_prices ? Object.keys(v.plan_prices).map(k => esc((PL[k] || k) + ": " + vnd(v.plan_prices[k]))).join("<br>") : v.kind === "percent" ? esc(v.value) + "%" : esc(vnd(v.value))}</td><td>${esc(used(v.code))}${v.max_uses ? " / " + esc(v.max_uses) : " / không giới hạn"}</td><td>${esc(v.per_user)}</td><td>${v.plans && v.plans.length ? esc(v.plans.map(x => PL[x] || x).join(", ")) : "Mọi gói và tài liệu"}</td><td>${v.expires_at ? esc(dt(v.expires_at)) : "Không hết hạn"}</td><td><span class="ql-st ${v.active && !exp(v) ? "st-PAID" : "st-PENDING"}">${exp(v) ? "Hết hạn" : v.active ? "Đang bật" : "Đã tắt"}</span></td><td><button type="button" class="btn btn-ghost btn-sm" data-vtoggle="${esc(v.code)}">${v.active ? "Tắt" : "Bật"}</button>${"is_default" in v ? ` <button type="button" class="btn btn-ghost btn-sm" data-vdef="${v.is_default ? "" : esc(v.code)}">${v.is_default ? "Bỏ mặc định" : "Đặt làm mặc định"}</button>` : ""}</td></tr>`).join("");
    return `<h2 class="mb-h2">Tạo mã giảm giá</h2>
      <form id="qlVch" class="ql-form" novalidate>
        <div class="ql-two"><label>Mã (chữ không dấu, số, - hoặc _; 3–32 ký tự)<input id="vCode" maxlength="32" autocapitalize="characters" autocomplete="off" required placeholder="WISTONE10"></label>
        <label>Kiểu giảm<select id="vKind"><option value="percent">Giảm theo phần trăm (tối đa 90%)</option><option value="amount">Giảm số tiền cố định (VND)</option><option value="fixed">Giá cố định theo gói (đưa giá gói về đúng mức bạn đặt)</option></select></label></div>
        <fieldset class="ql-fs" id="vFixed" hidden><legend>Giá phải trả sau khi nhập mã (VND). Để trống gói nào thì mã không áp dụng cho gói đó</legend><div class="ql-two"><label>Gói 6 tháng (Bạc)<input id="vFx3" type="number" min="1000" step="1000" inputmode="numeric"></label><label>Gói 3 năm (Vàng)<input id="vFx6" type="number" min="1000" step="1000" inputmode="numeric"></label></div><label>Gói trọn đời (Kim cương)<input id="vFx12" type="number" min="1000" step="1000" inputmode="numeric"></label></fieldset>
        <div class="ql-two"><label id="vValW">Giá trị giảm (% hoặc số tiền VND)<input id="vVal" type="number" min="1" step="1" placeholder="10 hoặc 50000"></label>
        <label>Tổng số lượt dùng (trống = không giới hạn)<input id="vMax" type="number" min="1" step="1"></label></div>
        <div class="ql-two"><label>Số lần mỗi tài khoản được dùng<input id="vPer" type="number" min="1" step="1" value="1"></label>
        <label>Hết hạn hết ngày (giờ Việt Nam, trống = không hết hạn)<input id="vEnd" type="date"></label></div>
        <fieldset class="ql-fs" id="vPlans"><legend>Áp dụng cho gói (không chọn = mọi gói và tài liệu lẻ)</legend><label class="ql-chk"><input type="checkbox" name="vPlan" value="m3"> 6 tháng (Bạc)</label> <label class="ql-chk"><input type="checkbox" name="vPlan" value="m6"> 3 năm (Vàng)</label> <label class="ql-chk"><input type="checkbox" name="vPlan" value="y1"> Trọn đời (Kim cương)</label></fieldset>
        <label>Ghi chú nội bộ<input id="vNote" maxlength="120" placeholder="Ví dụ: tặng khách giới thiệu"></label>
        <button type="submit" class="btn btn-primary">Tạo mã</button></form>
      <h2 class="mb-h2">Các mã hiện có (${vouchers.length})</h2>
      ${vouchers.length ? `<div class="ql-tw" tabindex="0" role="region" aria-label="Bảng mã giảm giá"><table class="ql-t"><thead><tr><th>Mã</th><th>Giảm</th><th>Đã dùng</th><th>Mỗi tài khoản</th><th>Áp dụng</th><th>Hết hạn</th><th>Trạng thái</th><th><span class="sr-only">Thao tác</span></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="mb-empty">Chưa có mã nào.</p>`}
      <p class="mb-fine">${vouchers.length && !vouchers.some(v => "is_default" in v) ? "Chưa có cột mã mặc định: chạy sql/schema-v37-voucher-mac-dinh.sql để chọn mã tự gắn cho khách. " : "Mã mặc định: tự gắn cho khách Việt đã đăng nhập ở bước thanh toán và hiện trên trang Academy (chỉ khi mã đang bật, chưa hết hạn, còn lượt). Mức giảm lấy đúng từ mã; không có mã mặc định thì trang không hiện ưu đãi nào. "}Lượt dùng chỉ tính đơn ĐÃ TRẢ TIỀN; đơn đang chờ trả tiền giữ chỗ 35 phút. Mã chỉ áp dụng cho thanh toán VND qua payOS. Mã "giá cố định theo gói" (như TUHAOVIETNAM) hiện chỉ tạo bằng SQL; ở đây bạn bật hoặc tắt được. Để giữ lịch sử đối soát, không có nút xóa mã: hãy tắt mã.</p>`;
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
  /* ---------- THỬ THÁCH TRI THỨC + BÀI KIỂM TRA (schema-v26, v27) ---------- */
  let ch = null, chErr = "";
  async function chLoad() {
    const [a, q, s] = await Promise.all([sb.rpc("challenge_admin_stats"), sb.rpc("quiz_admin_stats"), sb.from("challenge_settings").select("*").eq("id", 1).maybeSingle()]);
    if (a.error || s.error) { ch = null; chErr = /function|does not exist|schema cache|relation/i.test((a.error || s.error).message) ? "setup" : (a.error || s.error).message; return; }
    ch = { a: a.data || {}, q: q.error ? null : q.data || {}, s: s.data || {} }; chErr = "";
  }
  function vChallenge() {
    if (chErr === "setup") return `<p class="ql-msg is-warn">Chưa bật thử thách: hãy chạy supabase/schema-v26-challenge.sql rồi schema-v27-quiz.sql trong SQL Editor, rồi tải lại trang.</p>`;
    if (!ch) return `<p class="mb-fine">${chErr ? esc("Lỗi: " + chErr) : "Đang tải…"}</p>`;
    const A = ch.a, Q = ch.q, S = ch.s;
    const card = (v, l) => `<div class="ql-card"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
    const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "–");
    let warn = Q ? "" : `<p class="ql-msg is-warn">Chưa có bài kiểm tra: hãy chạy supabase/schema-v27-quiz.sql. Khi chưa chạy, tài liệu không được tính.</p>`;
    const rows = Q && Q.by_doc ? Object.entries(Q.by_doc).sort((x, y) => y[1].tries - x[1].tries).map(([d, v]) => `<tr><td>${esc(d)}</td><td>${v.tries}</td><td>${v.pass}</td><td><b>${pct(v.pass, v.tries)}</b></td></tr>`).join("") : "";
    const num = (id, l, v, mn, mx, hint) => `<label>${esc(l)}<input type="number" id="${id}" min="${mn}" max="${mx}" step="1" value="${esc(v != null ? v : "")}">${hint ? `<small>${esc(hint)}</small>` : ""}</label>`;
    return warn + `<div class="ql-cards ql-cards-sm">${card(A.players || 0, "Người tham gia")}${card(A.reads || 0, "Tài liệu đã hoàn thành")}${card(A.claimed1 || 0, "Voucher mốc khá đã nhận")}${card(A.claimed2 || 0, "Voucher mốc cao nhất đã nhận")}${card(A.used || 0, "Voucher đã dùng")}${card(vnd(A.discount_paid || 0), "Tổng tiền đã giảm")}${Q ? card(Q.questions || 0, "Câu hỏi trong ngân hàng") + card(Q.attempts || 0, "Lượt làm bài") + card(pct(Q.passed || 0, Q.attempts || 0), "Tỉ lệ vượt qua") : ""}</div>
      ${rows ? `<h2 class="mb-h2">Tỉ lệ vượt bài kiểm tra theo tài liệu</h2><p class="mb-fine">Tỉ lệ thấp: câu hỏi có thể khó hoặc tài liệu cần viết rõ hơn.</p><div class="ql-tw"><table class="ql-t"><thead><tr><th>Tài liệu</th><th>Lượt làm</th><th>Vượt qua</th><th>Tỉ lệ</th></tr></thead><tbody>${rows}</tbody></table></div>` : ""}
      <h2 class="mb-h2">Cài đặt</h2>
      <form id="chForm" class="ql-form" novalidate>
        <label class="ql-chk"><input type="checkbox" id="chOpen"${S.open ? " checked" : ""}> Đang mở thử thách (bỏ chọn để tạm dừng; mã đã phát vẫn dùng được)</label>
        <div class="ql-two">${num("chT1r", "Mốc khá: số tài liệu", S.t1_reads, 1, 100)}${num("chT1a", "Mốc khá: số tiền giảm (VND)", S.t1_amount, 1000, 100000000)}</div>
        <div class="ql-two">${num("chT1m", "Mốc khá: đơn tối thiểu (VND)", S.t1_min, 0, 1000000000)}${num("chT2r", "Mốc cao nhất: số tài liệu", S.t2_reads, 2, 200, "Phải lớn hơn mốc khá")}</div>
        <div class="ql-two">${num("chT2a", "Mốc cao nhất: số tiền giảm (VND)", S.t2_amount, 1000, 100000000)}${num("chT2m", "Mốc cao nhất: đơn tối thiểu (VND)", S.t2_min, 0, 1000000000)}</div>
        <div class="ql-two">${num("chDays", "Hạn dùng mã (ngày)", S.valid_days, 1, 365)}${num("chCap", "Tối đa tài liệu được tính mỗi ngày", S.daily_cap, 1, 100)}</div>
        ${S.quiz_n != null ? `<div class="ql-two">${num("chQn", "Số câu mỗi đề", S.quiz_n, 1, 20, "Mỗi tài liệu có 12 đến 14 câu trong ngân hàng")}${num("chQp", "Điểm cần đạt (%)", S.quiz_pass, 50, 100, "Đề 10 câu, 90% nghĩa là đúng ít nhất 9 câu")}</div>
        <div class="ql-two">${num("chQc", "Chờ sau khi trượt (giây)", S.quiz_cooldown, 0, 3600)}${num("chQd", "Tối đa lượt làm mỗi ngày", S.quiz_daily, 1, 500)}</div>` : ""}
        <div class="ql-dact"><button type="submit" class="btn btn-primary btn-lg" id="chGo">Lưu cài đặt</button></div>
      </form>`;
  }
  async function onChSave(e) {
    e.preventDefault(); if (busy) return;
    const v = id => { const el = $("#" + id); return el ? Number(el.value) : undefined; };
    const f = { open: $("#chOpen").checked, t1_reads: v("chT1r"), t1_amount: v("chT1a"), t1_min: v("chT1m"), t2_reads: v("chT2r"), t2_amount: v("chT2a"), t2_min: v("chT2m"), valid_days: v("chDays"), daily_cap: v("chCap"), updated_at: new Date().toISOString() };
    if ($("#chQn")) Object.assign(f, { quiz_n: v("chQn"), quiz_pass: v("chQp"), quiz_cooldown: v("chQc"), quiz_daily: v("chQd") });
    for (const [k, x] of Object.entries(f)) if (typeof x === "number" && !Number.isInteger(x)) return note("err", "Các ô số phải là số nguyên.");
    if (f.t2_reads <= f.t1_reads) return note("err", "Số tài liệu của mốc cao nhất phải lớn hơn mốc khá.");
    busy = true;
    const r = await sb.from("challenge_settings").update(f).eq("id", 1).select();
    busy = false;
    if (r.error || !r.data || !r.data.length) return note("err", "Chưa lưu được: " + (r.error ? r.error.message : "không có quyền sửa"));
    msg = { type: "ok", text: "Đã lưu cài đặt thử thách." }; await chLoad(); paint();
  }
  /* ---------- ĐỐI TÁC: duyệt đối tác, rà soát hoa hồng, lập phiếu chi, xuất file ---------- */
  let paCrow = () => "", pa = null, paErr = "", paSel = new Set(), paView = "review", paDetail = "", pv = {}, pau = null, pv42 = false;
  /* Số việc mới trên thanh bên: đơn đã thanh toán kể từ lần mở mục Đơn hàng gần nhất; đối tác chờ duyệt và hoa hồng chờ rà soát */
  const seenKey = k => "ad_seen_" + k;
  const seenAt = k => { try { return Number(localStorage.getItem(seenKey(k)) || 0); } catch (e) { return 0; } };
  const markSeen = k => { try { localStorage.setItem(seenKey(k), String(Date.now())); } catch (e) { } };
  function badge(k) {
    if (k === "orders") { const s = seenAt("orders"); return s ? orders.filter(o => o.status === "PAID" && new Date(o.paid_at || o.created_at).getTime() > s).length : 0; }
    if (k === "partners" && pa) return (pa.partners || []).filter(p => p.status === "pending").length + (pa.commissions || []).filter(c => c.status === "review").length + (pa.commissions || []).filter(clawOf).length + (pau ? (pau.missing || []).length : 0);
    return 0;
  }
  /* Điểm rủi ro hoa hồng: CHỈ để sắp xếp và hiển thị cho người rà soát. Không tự khóa, không tự từ chối, không đổi trạng thái nào.
     "Khách mua lại" không tính điểm vì chính sách hiện tại cho phép hoa hồng mọi đơn của khách đã gắn. */
  const RISK_W = { no_gateway_ref: 40, similar_email: 30, new_account: 25, amount_changed: 40, large_order: 15 };
  function riskOf(c) {
    let n = 0; (c.flags || []).forEach(f => { n += RISK_W[f] || 0; });
    if (c.order_status && c.order_status !== "PAID") n += 40;
    if (c.order_amount_now != null && +c.order_amount_now !== +c.order_amount) n += 40;
    n = Math.min(100, n); return { n, lv: n >= 50 ? "high" : n >= 20 ? "mid" : "low" };
  }
  /* Hoàn tiền SAU KHI đã vào đợt chi / đã chi: hệ thống chỉ hủy được hoa hồng chưa lập phiếu, nên khoản này cần Sếp xử lý TAY.
     Quyết định của Sếp (2026-12-17): chỉ cảnh báo, không tự trừ tiền. Tính trực tiếp từ trạng thái đơn hiện tại, không cần SQL mới. */
  const clawOf = c => !!c && (c.status === "paid" || (!!c.payout_id && c.status === "approved")) && !!c.order_status && c.order_status !== "PAID";
  const RISK_L = { high: "Rủi ro cao", mid: "Rủi ro vừa", low: "Rủi ro thấp" };
  const PFLAG = { similar_email: "Email giống đối tác", new_account: "Tài khoản tạo chưa tới 15 phút đã trả tiền", repeat_buyer: "Khách mua lại", large_order: "Đơn lớn (≥ 20 triệu)", no_gateway_ref: "Thiếu mã giao dịch của cổng", usd_converted: "Đơn USD đã quy đổi", amount_changed: "Số tiền đơn đã thay đổi" };
  const PST = { holding: "Đang giữ", review: "Chờ rà soát", approved: "Đã duyệt", rejected: "Loại", paid: "Đã chi", void: "Đơn bị hủy", ready: "Chờ chuyển khoản", cancelled: "Đã hủy phiếu", pending: "Chờ duyệt", suspended: "Tạm khóa" };
  const curPeriod = () => { const d = new Date(Date.now() + 7 * 3600e3); return d.toISOString().slice(0, 7); };
  let okxA = null, okxErr = "";
  async function okLoad() { const r = await sb.rpc("okx_admin_list"); if (r.error) { okxA = null; okxErr = /function|does not exist|schema cache/i.test(r.error.message) ? "setup" : r.error.message; } else { okxA = r.data; okxErr = ""; } }
  const OKST = { verified: "Đã xác minh", manual: "Đã duyệt", review: "CHỜ DUYỆT", self: "Tự khai (cũ), đã mở", pending: "Chờ KYC", rejected: "Thu hồi" };
  function vOkx() {
    if (okxErr === "setup") return `<div class="mb-box"><p>Cổng OKX chưa được bật trên máy chủ: chạy <b>schema-v46-okx-mo-tai-lieu.sql</b> trong Supabase SQL Editor, rồi tải lại trang.</p></div>`;
    if (okxErr) return `<p class="ql-msg is-err">${esc(okxErr)}</p>`;
    if (!okxA) return `<p class="mb-fine">Đang tải…</p>`;
    const st = okxA.settings || {}, L = okxA.links || [], dt = d => (d ? new Date(d).toLocaleString("vi-VN") : "—");
    return `<section class="ql-detail"><h3 class="mb-h2">Cài đặt</h3><form class="ql-form ql-two" id="okxSet"><label>Link đăng ký OKX của Sếp<input name="link" value="${esc(st.join_link || "")}" placeholder="https://www.okx.com/join/..." maxlength="200"></label>
      <label>Dòng ưu đãi hiển thị cho khách (cần SQL v47; để trống = dòng mặc định)<input name="promo" value="${esc(st.promo || "")}" maxlength="140" placeholder="Nhận hoàn phí giao dịch + 100 USDT thưởng từ sàn OKX"></label>
      <label class="ql-chk"><input type="checkbox" name="self"${st.self_claim ? " checked" : ""}> Cho khách gửi email OKX để Sếp duyệt tay (cần SQL v48 và v50). Khách gửi xong vào hàng "CHỜ DUYỆT", Sếp bấm Duyệt thì tài liệu mở và khách nhận thông báo thành công</label>
      <label class="ql-chk"><input type="checkbox" name="open"${st.open ? " checked" : ""}> Mở cổng cho khách (cần đã đặt link và khóa API ở Supabase)</label><div class="ql-bar"><button type="submit" class="btn btn-primary btn-sm">Lưu</button></div></form>
      <p class="mb-fine">Tài liệu mở khóa: sản phẩm <b>${esc(st.product_id || "premium-okx")}</b> (cần SQL v49 để là Hồ sơ phân tích; sản phẩm phải ở trạng thái Đang bán và đã tải nội dung ở tab Tài liệu). Khóa API OKX (chỉ đọc) đặt trong Supabase secrets: OKX_API_KEY, OKX_API_SECRET, OKX_API_PASSPHRASE.</p></section>
      <section class="ql-detail"><h3 class="mb-h2">Khách đã liên kết (${L.length})</h3>${L.length ? `<div class="ql-tw" tabindex="0" role="region" aria-label="UID OKX"><table class="ql-t"><thead><tr><th>Email web</th><th>UID OKX khách gửi</th><th>Email OKX (cũ)</th><th>Trạng thái</th><th>KYC2</th><th>Quốc gia</th><th>Kiểm tra lúc</th><th></th></tr></thead><tbody>${L.map(l => `<tr><td>${esc(l.email || "")}</td><td><b>${/^(self|manual)-/.test(l.okx_uid || "") ? "—" : esc(l.okx_uid)}</b></td><td>${esc(l.okx_email || "")}</td><td>${esc(OKST[l.status] || l.status)}${l.note ? `<br><small>${esc(l.note)}</small>` : ""}${l.last_error ? `<br><small>${esc(l.last_error)}</small>` : ""}</td><td>${esc(dt(l.kyc_time))}</td><td>${esc(l.region || "")}</td><td>${esc(dt(l.checked_at))}</td><td>${l.status === "review" ? `<button type="button" class="btn btn-sm btn-primary" data-okgrant="${esc(l.user_id)}">Duyệt</button> <button type="button" class="btn btn-sm" data-okrev="${esc(l.user_id)}">Từ chối</button>` : l.status === "self" ? `<button type="button" class="btn btn-sm btn-primary" data-okgrant="${esc(l.user_id)}">Xác nhận</button> <button type="button" class="btn btn-sm" data-okrev="${esc(l.user_id)}">Thu hồi</button>` : l.status === "verified" || l.status === "manual" ? `<button type="button" class="btn btn-sm" data-okrev="${esc(l.user_id)}">Thu hồi</button>` : `<button type="button" class="btn btn-sm btn-primary" data-okgrant="${esc(l.user_id)}">Duyệt tay</button>`}</td></tr>`).join("")}</tbody></table></div>` : `<p class="mb-fine">Chưa có ai.</p>`}
      <form class="ql-form ql-two" id="okxManual"><label>Duyệt tay theo email (người đã có OKX từ trước)<input name="email" type="email" placeholder="email@..." maxlength="120"></label><label>Ghi chú<input name="note" maxlength="120" placeholder="Lý do duyệt"></label><div class="ql-bar"><button type="submit" class="btn btn-sm btn-primary">Duyệt và mở tài liệu</button></div></form></section>`;
  }
  async function okDo(fn) { if (busy) return; busy = true; try { await fn(); } catch (e) { msg = { type: "err", text: "Lỗi: " + (e.message || e) }; } busy = false; await okLoad(); paint(); }
  async function paLoad() {
    const r = await sb.rpc("partner_admin_data");
    if (r.error) { pa = null; paErr = /function|does not exist|schema cache/i.test(r.error.message) ? "setup" : r.error.message; } else { pa = r.data; paErr = ""; }
    /* SQL v42 (không bắt buộc): mã giảm giá của đối tác + đối soát. Chưa chạy thì giao diện vẫn dùng như cũ. */
    const [rv, ra] = await Promise.all([sb.rpc("partner_admin_vouchers"), sb.rpc("partner_admin_audit")]);
    pv42 = !rv.error && !ra.error; pv = {}; pau = pv42 ? ra.data : null;
    if (!rv.error) (rv.data || []).forEach(v => { pv[v.user_id] = v; });
  }
  const pvLabel = v => !v ? "<small>Chưa có</small>" : `${v.kind === "percent" ? esc(v.value) + "%" : esc(vnd(v.value))}${v.min_amount > 0 ? `<br><small>đơn từ ${esc(vnd(v.min_amount))}</small>` : ""}<br><small>${v.active ? "Đang bật" : "Đã tắt"} · đã dùng ${esc(v.used)}</small>`;
  function pDetail(P, C, Y) {
    const p = P.find(x => x.user_id === paDetail); if (!p) return "";
    const cs = C.filter(c => c.partner_id === p.user_id), ys = Y.filter(y => y.partner_id === p.user_id), v = pv[p.user_id];
    const kv = (k, val) => `<div><span class="mb-fine">${esc(k)}</span><br><b>${val || "—"}</b></div>`;
    const sumc = st => cs.filter(c => st.includes(c.status)).reduce((a, c) => a + (+c.amount_vnd || 0), 0);
    return `<section class="ql-detail" aria-label="Chi tiết đối tác"><div class="ql-bar"><h3 class="mb-h2" style="margin:0">Chi tiết đối tác ${esc(p.code)}</h3><button type="button" class="btn btn-sm" data-pdet="">Đóng</button></div>
      <h4 class="mb-h2">Thông tin đăng ký</h4><div class="ql-kv">${kv("Họ tên", esc(p.full_name))}${kv("Email", esc(p.email))}${kv("Điện thoại", esc(p.phone))}${kv("Kênh", esc(p.channel))}${kv("Trạng thái", esc(PST[p.status] || p.status))}${kv("Đăng ký lúc", esc(dt(p.created_at)))}${kv("Duyệt lúc", p.approved_at ? esc(dt(p.approved_at)) : "")}${kv("Link giới thiệu", esc("https://wistonecapital.com/?ref=" + p.code))}</div>
      ${p.audience ? `<p class="mb-fine">Khán giả / cách quảng bá: ${esc(p.audience)}</p>` : ""}${p.admin_note ? `<p class="mb-fine">Ghi chú của admin: ${esc(p.admin_note)}</p>` : ""}
      <h4 class="mb-h2">Thông tin chuyển khoản</h4>${p.bank_account ? `<div class="ql-kv">${kv("Ngân hàng", esc(p.bank_name))}${kv("Số tài khoản", esc(p.bank_account))}${kv("Chủ tài khoản", esc(p.bank_holder))}${kv("MST / CCCD", esc(p.tax_id))}</div>` : `<p class="ql-msg is-warn">Đối tác chưa nhập tài khoản ngân hàng nên chưa thể lập phiếu chi.</p>`}
      <h4 class="mb-h2">Mã giảm giá cho khách</h4>${pv42 ? `<form class="ql-form ql-two" data-pvform="${esc(p.user_id)}"><label>Kiểu giảm<select id="pvk"><option value="percent"${!v || v.kind === "percent" ? " selected" : ""}>Giảm theo % (1 đến 50)</option><option value="amount"${v && v.kind === "amount" ? " selected" : ""}>Giảm số tiền (1.000 đến 5.000.000 đ)</option></select></label><label>Giá trị<input id="pvv" type="number" min="1" required value="${v ? esc(v.value) : ""}"></label><label>Áp dụng cho đơn từ (đ)<input id="pvm" type="number" min="0" step="1000" value="${v ? esc(v.min_amount || 0) : 0}"></label><label>Hết hạn (để trống = không hết hạn)<input id="pve" type="date" value="${v && v.expires_at ? esc(String(v.expires_at).slice(0, 10)) : ""}"></label><label class="ql-chk"><input type="checkbox" id="pva"${!v || v.active ? " checked" : ""}> Đang bật</label><div><button type="submit" class="btn btn-primary btn-sm">Lưu mã giảm giá</button> <small>${v ? "Đã dùng " + esc(v.used) + " lần." : "Chưa có mã giảm giá."} Mã = ${esc(p.code)}.</small></div></form>` : `<p class="mb-fine">Cần chạy supabase/schema-v42-doi-tac-hoan-thien.sql để chỉnh mã giảm giá theo số tiền ngay tại đây. Hiện tại tạo mã ở tab Mã giảm giá (đặt mã đúng bằng ${esc(p.code)}).</p>`}
      <h4 class="mb-h2">Hoa hồng</h4><div class="ql-kv">${kv("Hoa hồng riêng", p.rate_override == null ? "Theo bậc chung" : esc(p.rate_override) + "%")}${kv("Lượt bấm link", esc(p.clicks))}${kv("Khách gắn", esc(p.signups))}${kv("Đơn hợp lệ", esc(p.orders))}${kv("Chờ giữ / rà soát", esc(vnd(sumc(["holding", "review"]))))}${kv("Đã duyệt chưa chi", esc(vnd(p.unpaid)))}${kv("Đã chi (tổng)", esc(vnd(ys.filter(y => y.status === "paid").reduce((a, y) => a + y.gross, 0))))}</div>
      <p class="mb-fine">Đặt hoa hồng riêng ở bảng danh sách phía trên (ô "Hoa hồng riêng"). Chỉ áp dụng cho đơn mới.</p>
      <h4 class="mb-h2">Giao dịch (${cs.length})</h4>${cs.length ? `<div class="ql-tw" tabindex="0" role="region" aria-label="Giao dịch của đối tác"><table class="ql-t"><thead><tr><th>Ngày</th><th>Đối tác</th><th>Đơn</th><th>Khách trả</th><th>Cổng / mã GD</th><th>Đối chiếu</th><th>Tỷ lệ</th><th>Hoa hồng</th><th>Trạng thái</th></tr></thead><tbody>${cs.map(c => paCrow(c)).join("")}</tbody></table></div>` : `<p class="mb-fine">Chưa có giao dịch.</p>`}
      ${ys.length ? `<h4 class="mb-h2">Phiếu chi (${ys.length})</h4><div class="ql-tw" tabindex="0" role="region" aria-label="Phiếu chi của đối tác"><table class="ql-t"><thead><tr><th>Kỳ</th><th>Tổng</th><th>Thuế</th><th>Thực chi</th><th>Trạng thái</th><th>Mã GD</th></tr></thead><tbody>${ys.map(y => `<tr><td>${esc(y.period)}</td><td>${esc(vnd(y.gross))}</td><td>${esc(vnd(y.tax))}</td><td>${esc(vnd(y.net))}</td><td>${esc(PST[y.status] || y.status)}</td><td>${esc(y.transfer_ref || "")}</td></tr>`).join("")}</tbody></table></div>` : ""}</section>`;
  }
  /* ---------- NGƯỜI DÙNG: hành trình khách mới -> đăng ký -> giỏ -> mua -> đọc (SQL v64; máy chủ tự kiểm tra quyền admin) ---------- */
  let us = null, usErr = "", usDays = 30, usSeg = "all", usQ = "", usBusy = false, usMax = 100;
  async function usLoad() {
    if (usBusy) return; usBusy = true; const days = usDays;
    try { const r = await sb.rpc("track_admin", { p_days: days });
      if (r.error) { us = null; usErr = /PGRST202|Could not find|does not exist|schema cache/i.test((r.error.code || "") + r.error.message) ? "setup" : r.error.message; } else { us = r.data || {}; usErr = ""; }
    } catch (e) { us = null; usErr = String(e.message || e); }
    usBusy = false; if (days !== usDays) return usLoad(); paint();
  }
  const usHas = u => (u.cart || []).length > 0;
  const USEG = [["all", "Tất cả", () => true], ["nocart", "Chưa bỏ giỏ, chưa mua", u => !u.cart_first && !u.unpaid && !u.paid], ["cart", "Có giỏ / đơn chờ, chưa mua", u => !u.paid && (usHas(u) || u.unpaid > 0)], ["bought", "Đã mua", u => u.paid > 0], ["noread", "Chưa đọc tài liệu nào", u => !u.docs && !u.quiz_passed], ["read", "Đã đọc tài liệu", u => u.docs > 0 || u.quiz_passed > 0]];
  const usList = () => { const f = (USEG.find(s => s[0] === usSeg) || USEG[0])[2], q = norm(usQ.trim()); return ((us && us.users) || []).filter(u => f(u) && (!q || norm((u.email || "") + " " + (u.name || "") + " " + (u.source || "") + " " + (u.ref_code || "")).includes(q))); };
  const usItem = id => { if (/^prod:/.test(id)) id = id.slice(5); const p = products.find(x => x.id === id); return p ? p.title_vi : ({ m3: "Gói 6 tháng", m6: "Gói 3 năm", y1: "Gói trọn đời", sp1: "Supreme 1 năm", sp3: "Supreme 3 năm", spl: "Supreme trọn đời" }[id] || id); };
  const usVia = p => ({ google: "Google", email: "Email" }[p] || p || "—");
  const usPaid = u => [u.paid_vnd > 0 ? vnd(u.paid_vnd) : "", u.paid_usd > 0 ? money(u.paid_usd, "USD") : ""].filter(Boolean).join(" + ");
  function usRows() {
    const L = usList();
    if (!L.length) return `<p class="mb-empty">Không có ai khớp bộ lọc trong khoảng thời gian này.</p>`;
    return `<div class="ql-tw" tabindex="0" role="region" aria-label="Danh sách người dùng"><table class="ql-t"><thead><tr><th>Tài khoản</th><th>Đăng ký</th><th>Đến từ</th><th>Giỏ hàng</th><th>Đã mua</th><th>Tài liệu đã đọc</th><th>Hoạt động cuối</th></tr></thead><tbody>${L.slice(0, usMax).map(u => `<tr>
      <td><b>${esc(u.email || "—")}</b>${u.name ? `<br><small>${esc(u.name)}</small>` : ""}</td>
      <td>${esc(dt(u.created_at))}<br><small>qua ${esc(usVia(u.provider))}</small></td>
      <td>${esc(u.source || (u.first_visit ? "trực tiếp" : "chưa rõ"))}${u.ref_code ? `<br><small>mã giới thiệu ${esc(u.ref_code)}</small>` : ""}${u.device ? `<br><small>${u.device === "mobile" ? "điện thoại" : "máy tính"}</small>` : ""}</td>
      <td>${usHas(u) ? u.cart.map(i => esc(usItem(i))).join("<br>") : u.cart_first ? "<small>từng có giỏ, giờ trống</small>" : "<small>chưa</small>"}${u.unpaid > 0 ? `<br><small>${+u.unpaid} đơn chưa trả</small>` : ""}</td>
      <td>${u.paid > 0 ? `<b>${esc(usPaid(u) || u.paid + " đơn")}</b><br><small>${+u.paid} đơn${u.items_paid ? ": " + u.items_paid.map(i => esc(usItem(i))).join(", ") : ""}</small>` : "<small>chưa</small>"}</td>
      <td>${u.docs > 0 ? `<details><summary><b>${+u.docs}</b> tài liệu (${+u.docs_done} đọc gần hết)</summary>${(u.doc_list || []).map(x => `<small>${esc(x.kind === "premium" ? usItem(x.id) + " (trả phí)" : x.id)}${x.done ? " ✓" : ""}</small>`).join("<br>")}</details>` : "<small>0</small>"}${u.quiz_passed > 0 ? `<br><small>qua ${+u.quiz_passed} bài kiểm tra</small>` : ""}</td>
      <td>${esc(dt(u.last_seen))}</td></tr>`).join("")}</tbody></table></div>${L.length > usMax ? `<button type="button" class="btn btn-ghost btn-sm" id="usMore">Xem thêm (${L.length - usMax})</button>` : ""}`;
  }
  function vUsers() {
    if (usErr === "setup") return `<p class="ql-msg is-warn">Chưa bật theo dõi người dùng: chạy <b>schema-v64-theo-doi-nguoi-dung.sql</b> trong Supabase SQL Editor, rồi tải lại trang.</p>`;
    if (!us) return `<p class="mb-fine">${usErr ? esc("Lỗi: " + usErr) : "Đang tải…"}</p>`;
    const S = us.summary || {}, card = (v, l) => `<div class="ql-card"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
    const pc = (a, b) => (+b > 0 ? ` · ${Math.round(100 * a / b)}%` : "");
    const days = (us.daily || []).map(x => `<tr><td>${esc(String(x.day).split("-").reverse().join("/"))}</td><td>${+x.visitors}</td><td>${+x.signups}</td></tr>`).join("");
    const srcs = (us.sources || []).map(x => `<tr><td>${esc(x.source)}</td><td>${+x.visitors}</td><td>${+x.signups}</td></tr>`).join("");
    const tbl = (h, rows) => rows ? `<div class="ql-tw" tabindex="0" role="region" aria-label="${esc(h[0])}" style="max-height:320px;overflow:auto"><table class="ql-t"><thead><tr>${h.map(x => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="mb-fine">Chưa có dữ liệu.</p>`;
    return `<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0"><div class="ql-bar" style="flex-wrap:wrap"><label>Khoảng thời gian <select id="usDays">${[[1, "Hôm nay"], [7, "7 ngày"], [30, "30 ngày"], [90, "90 ngày"], [3650, "Toàn bộ"]].map(([d, l]) => `<option value="${d}"${d === usDays ? " selected" : ""}>${l}</option>`).join("")}</select></label></div>
      <div class="ql-cards ql-cards-sm">${card(+S.visitors || 0, "Khách mới vào web")}${card((+S.signups || 0), "Tài khoản đăng ký mới")}${card((+S.with_cart || 0) + pc(S.with_cart, S.signups), "Tài khoản mới đã có giỏ / đơn")}${card((+S.cart_not_bought || 0), "Có giỏ / đơn nhưng chưa mua")}${card((+S.bought || 0) + pc(S.bought, S.signups), "Tài khoản mới đã mua")}${card((+S.read || 0) + pc(S.read, S.signups), "Tài khoản mới đã đọc tài liệu")}${card(+S.users_total || 0, "Tổng tài khoản từ trước tới nay")}</div>
      <p class="mb-fine">Đăng ký, đơn hàng và bài kiểm tra lấy đủ từ trước. Khách mới, nguồn vào, giỏ hàng và lượt đọc chỉ có từ khi bật theo dõi${us.tracking_since ? " (" + esc(dt(us.tracking_since)) + ")" : ""}. Một người dùng hai máy được tính là hai khách; trình duyệt bật Do Not Track không được đếm khi chưa đăng nhập.</p>
      <h3 class="mb-h2">Theo ngày</h3>${tbl(["Ngày", "Khách mới", "Đăng ký mới"], days)}
      <h3 class="mb-h2">Khách đến từ đâu</h3>${tbl(["Nguồn", "Khách mới", "Đã đăng ký"], srcs)}
      <h3 class="mb-h2">Từng tài khoản mới</h3>
      <div class="ql-bar" style="flex-wrap:wrap"><label>Lọc <select id="usSeg">${USEG.map(([k, l]) => `<option value="${k}"${k === usSeg ? " selected" : ""}>${l}</option>`).join("")}</select></label><label>Tìm email, tên, nguồn <input type="search" id="usQ" value="${esc(usQ)}" autocomplete="off"></label></div>
      <div class="ql-bar"><button type="button" class="btn btn-sm" id="usReload">Làm mới</button><button type="button" class="btn btn-sm" id="usCsv">Tải CSV (theo bộ lọc)</button></div>
      <div id="usList">${usRows()}</div></div>`;
  }
  function usCsv() {
    const head = ["Email", "Tên", "Đăng ký lúc", "Cách đăng ký", "Nguồn", "Mã giới thiệu", "Giỏ hàng", "Đơn chưa trả", "Đơn đã trả", "Tiền VND", "Tiền USD", "Tài liệu đã đọc", "Bài kiểm tra đạt", "Hoạt động cuối"];
    const q = v => { let s = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const lines = [head.map(q).join(",")].concat(usList().map(u => [u.email, u.name, u.created_at, usVia(u.provider), u.source, u.ref_code, (u.cart || []).map(usItem).join("; "), u.unpaid, u.paid, u.paid_vnd, u.paid_usd, u.docs, u.quiz_passed, u.last_seen].map(q).join(",")));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" })); a.download = "wistone-nguoi-dung.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function usBind(on) {
    if (tab !== "users") return;
    if (!us && !usErr) usLoad();
    on("#usDays", "change", e => { usDays = +e.target.value || 30; us = null; usErr = ""; usMax = 100; paint(); });
    on("#usReload", "click", () => { us = null; usErr = ""; paint(); });
    on("#usCsv", "click", usCsv);
    const list = () => { const box = $("#usList", root); if (!box) return; box.innerHTML = usRows(); const m = $("#usMore", box); if (m) m.addEventListener("click", () => { usMax += 200; list(); }); };
    on("#usSeg", "change", e => { usSeg = e.target.value; usMax = 100; list(); });
    on("#usQ", "input", e => { usQ = e.target.value; usMax = 100; list(); });
    on("#usMore", "click", () => { usMax += 200; list(); });
  }
  /* ---------- TĂNG TRƯỞNG (chia sẻ): số liệu ẨN DANH từ growth_events (SQL v55). Không dùng để tính tiền. ---------- */
  let gr = null, grErr = "", grDays = 30, grBusy = false;
  const SAFE_FLAGS = ["repeat_buyer", "founder"];
  let grP = null;
  async function grLoad() {
    try { const r = await sb.rpc("growth_admin_summary", { p_days: grDays });
      if (r.error) { gr = null; grErr = /function|does not exist|schema cache/i.test(r.error.message) ? "setup" : r.error.message; } else { gr = r.data; grErr = gr ? "" : "Không có dữ liệu."; }
    } catch (e) { gr = null; grErr = String(e.message || e); }
    try { const r = await sb.rpc("partner_admin_data"); if (!r.error && r.data) { const P = (r.data.partners || []).filter(x => x.status !== "pending"), C = (r.data.commissions || []).filter(x => x.status !== "void" && x.status !== "rejected"); grP = { clicks: P.reduce((t, x) => t + (+x.clicks || 0), 0), signups: P.reduce((t, x) => t + (+x.signups || 0), 0), orders: C.length, amount: C.reduce((t, x) => t + (+x.amount_vnd || 0), 0) }; } else grP = null; } catch (e) { grP = null; }
  }
  function vGrowth() {
    if (grErr === "setup") return `<p class="ql-msg is-warn">Chưa bật số liệu chia sẻ: hãy chạy schema-v55-chia-se-su-kien.sql trong SQL Editor, rồi tải lại trang.</p>`;
    if (!gr) return `<p class="mb-fine">${grErr ? esc("Lỗi: " + grErr) : "Đang tải…"}</p>`;
    const E = gr.by_event || {}, n = k => +E[k] || 0, card = (v, l) => `<div class="ql-card"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
    const PN = { facebook: "Facebook", messenger: "Messenger", zalo: "Zalo", discord: "Discord", tiktok: "TikTok", copy: "Sao chép liên kết", native: "Chia sẻ của thiết bị" };
    const EN = { share_platform_select: "Chọn", share_intent: "Mở cửa sổ/ý định", share_link_copied: "Đã sao chép", native_share_resolved: "Thiết bị đã nhận" };
    const byP = {}; (gr.by_platform || []).forEach(x => { (byP[x.platform] = byP[x.platform] || {})[x.event] = +x.n; });
    const rows = Object.keys(byP).map(k => `<tr><td>${esc(PN[k] || k)}</td>${Object.keys(EN).map(e => `<td>${byP[k][e] || 0}</td>`).join("")}</tr>`).join("");
    const docs = (gr.top_docs || []).map(d => `<tr><td>${esc(d.doc)}</td><td>${+d.n}</td></tr>`).join("");
    return `<div class="ql-two"><label>Khoảng thời gian<select id="grDays">${[7, 30, 90].map(d => `<option value="${d}"${d === grDays ? " selected" : ""}>${d} ngày</option>`).join("")}</select></label></div>
      <div class="ql-cards">${card(n("share_cta_view"), "Lượt thấy CTA cuối bài")}${card(n("share_cta_click"), "Lượt bấm nút chia sẻ")}${card(n("share_modal_open"), "Lượt mở hộp chia sẻ")}${card(n("share_link_copied"), "Lượt sao chép liên kết")}${card(n("referral_visit"), "Lượt vào từ link giới thiệu (mỗi phiên)")}${card(n("affiliate_cta_view"), "Lượt thấy mời đối tác")}${card(n("affiliate_cta_click"), "Lượt bấm mời đối tác")}</div>
      <p class="mb-fine">Đây là lượt thao tác trên trang, KHÔNG phải số người đã nhận hay đã xem link (các nền tảng không cung cấp). Lượt truy cập từ link chia sẻ và giao dịch đủ điều kiện sẽ được đo ở bước sau; hoa hồng chỉ tính từ đơn PAID ở backend, không từ bảng này.</p>
      ${grP ? `<h3 class="ql-h3">Phễu từ link đối tác (toàn thời gian)</h3><div class="ql-cards">${card(grP.clicks, "Lượt bấm link")}${card(grP.signups, "Khách đăng ký/gắn")}${card(grP.orders, "Đơn có hoa hồng (không tính hủy)")}${card(vnd(grP.amount), "Tổng hoa hồng ghi nhận")}</div><p class="mb-fine">Lấy từ dữ liệu đối tác (lượt bấm, khách gắn, đơn từ backend), không phải từ bảng sự kiện bên trên; tỉ lệ giữa các bước chỉ để tham khảo.</p>` : ""}
      <h3 class="ql-h3">Theo nền tảng</h3>${rows ? `<table class="ql-t"><thead><tr><th>Nền tảng</th>${Object.values(EN).map(l => `<th>${esc(l)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>` : `<p class="mb-fine">Chưa có dữ liệu.</p>`}
      <h3 class="ql-h3">Bài được mở hộp chia sẻ nhiều nhất</h3>${docs ? `<table class="ql-t"><thead><tr><th>Bài</th><th>Lượt mở</th></tr></thead><tbody>${docs}</tbody></table>` : `<p class="mb-fine">Chưa có dữ liệu.</p>`}`;
  }
  function vPartners() {
    if (paErr === "setup") return `<p class="ql-msg is-warn">Chưa bật chương trình đối tác: hãy chạy supabase/schema-v25-partners.sql trong SQL Editor, rồi tải lại trang.</p>`;
    if (!pa) return `<p class="mb-fine">${paErr ? esc("Lỗi: " + paErr) : "Đang tải…"}</p>`;
    const P = pa.partners || [], C = pa.commissions || [], Y = pa.payouts || [], S = pa.settings || {};
    const sum = (arr, k) => arr.reduce((s, x) => s + (+x[k] || 0), 0);
    const pend = P.filter(p => p.status === "pending"), rev = C.filter(c => c.status === "review"), hold = C.filter(c => c.status === "holding"), appr = C.filter(c => c.status === "approved" && !c.payout_id), ready = Y.filter(y => y.status === "ready");
    const card = (v, l, c) => `<div class="ql-card${c ? " " + c : ""}"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
    const sub = [["review", `Rà soát (${rev.length})`], ["apps", `Đơn đăng ký (${pend.length})`], ["payout", `Chi trả (${ready.length})`], ["list", `Đối tác (${P.filter(p => p.status === "approved").length})`], ["all", "Lịch sử hoa hồng"], ["audit", `Đối soát${pau && ((pau.missing || []).length || (pau.errors || []).length) ? " (" + ((pau.missing || []).length + (pau.errors || []).length) + ")" : ""}`], ["settings", "Cài đặt"]];
    let body = "";
    const check = c => { const ok = c.order_status === "PAID" && +c.order_amount_now === +c.order_amount && !!c.gateway_ref; return ok ? `<span class="ql-st st-PAID">Khớp</span>` : `<span class="ql-st st-AMOUNT_MISMATCH">Cần xem</span>`; };
    const flags = c => { const r = riskOf(c); return `<span class="ql-flag ql-risk-${r.lv}" title="Chỉ để rà soát thủ công, hệ thống không tự khóa hay từ chối">${RISK_L[r.lv]} · ${r.n}</span> ` + (c.flags || []).map(f => `<span class="ql-flag">${esc(PFLAG[f] || f)}</span>`).join(" "); };
    const crow = (c, sel) => `<tr>${sel ? `<td><input type="checkbox" data-pck="${c.id}"${paSel.has(c.id) ? " checked" : ""} aria-label="Chọn"></td>` : ""}<td>${esc(dt(c.created_at))}</td><td><b>${esc(c.code)}</b><br><small>${esc(c.full_name)}</small></td><td>#${esc(c.order_code)}<br><small>${esc(c.item)} · ${esc(c.buyer_hint)}</small></td><td>${esc(money(c.order_amount, c.currency))}${c.currency === "USD" ? `<br><small>≈ ${esc(vnd(c.base_vnd))}</small>` : ""}</td><td>${esc(c.provider || "")}<br><small>${esc(c.gateway_ref || "—")}</small></td><td>${check(c)} ${flags(c)}</td><td>${esc(c.rate_pct)}% · ${c.source === "code" ? "mã" : "link"}</td><td><b>${esc(vnd(c.amount_vnd))}</b></td>${sel ? "" : `<td>${esc(PST[c.status] || c.status)}${c.review_note ? `<br><small>${esc(c.review_note)}</small>` : ""}</td>`}</tr>`;
    paCrow = c => crow(c, false);
    if (paView === "review") {
      body = `<p class="mb-fine">Hoa hồng được giữ ${esc(S.hold_days)} ngày rồi mới vào danh sách rà soát. Hệ thống đã tự đối chiếu: đơn vẫn PAID, số tiền không đổi, có mã giao dịch của cổng. Dòng "Cần xem" hoặc có cờ thì mở đơn trong cổng thanh toán để kiểm tra trước khi duyệt. Chỉ duyệt được khi đơn vẫn PAID.</p>
        ${rev.length ? `<div class="ql-bar"><button type="button" class="btn btn-sm" data-pall>Chọn tất cả dòng "Khớp" không có cờ nguy cơ (bỏ qua cờ khách mua lại / sáng lập)</button><input id="paNote" placeholder="Ghi chú (bắt buộc khi loại)" maxlength="200"><button type="button" class="btn btn-primary btn-sm" data-prev="1">Duyệt mục đã chọn</button><button type="button" class="btn btn-sm" data-prev="0">Loại mục đã chọn</button></div>
        <div class="ql-tw" tabindex="0" role="region" aria-label="Hoa hồng chờ rà soát"><table class="ql-t"><thead><tr><th></th><th>Ngày</th><th>Đối tác</th><th>Đơn</th><th>Khách trả</th><th>Cổng / mã GD</th><th>Đối chiếu</th><th>Tỷ lệ</th><th>Hoa hồng</th></tr></thead><tbody>${rev.slice().sort((x, y) => riskOf(y).n - riskOf(x).n).map(c => crow(c, true)).join("")}</tbody></table></div>` : `<p class="ql-msg is-ok">Không có hoa hồng nào chờ rà soát.</p>`}
        ${hold.length ? `<h3 class="mb-h2">Đang trong thời gian giữ (${hold.length} dòng · ${esc(vnd(sum(hold, "amount_vnd")))})</h3><div class="ql-tw" tabindex="0" role="region" aria-label="Đang giữ"><table class="ql-t"><thead><tr><th>Ngày</th><th>Đối tác</th><th>Đơn</th><th>Khách trả</th><th>Cổng / mã GD</th><th>Đối chiếu</th><th>Tỷ lệ</th><th>Hoa hồng</th><th>Trạng thái</th></tr></thead><tbody>${hold.map(c => crow(c, false)).join("")}</tbody></table></div>` : ""}`;
    } else if (paView === "apps") {
      body = pend.length ? `<div class="ql-tw" tabindex="0" role="region" aria-label="Đơn đăng ký"><table class="ql-t"><thead><tr><th>Ngày</th><th>Người đăng ký</th><th>Kênh và khán giả</th><th>Mã</th><th>Mã giảm giá cho khách</th><th></th></tr></thead><tbody>${pend.map(p => `<tr><td>${esc(dt(p.created_at))}</td><td><b>${esc(p.full_name)}</b><br><small>${esc(p.email)} · ${esc(p.phone)}</small></td><td>${esc(p.channel)}<br><small>${esc(p.audience)}</small></td><td><b>${esc(p.code)}</b></td><td><span class="ql-rate"><select id="pk-${esc(p.user_id)}" aria-label="Kiểu giảm"><option value="percent">Giảm %</option>${pv42 ? `<option value="amount">Giảm số tiền (đ)</option>` : ""}</select><input type="number" min="0" value="0" id="pd-${esc(p.user_id)}" style="width:110px" aria-label="Giá trị giảm"></span></td><td><button type="button" class="btn btn-primary btn-sm" data-pset="approved" data-u="${esc(p.user_id)}">Duyệt</button> <button type="button" class="btn btn-sm" data-pset="rejected" data-u="${esc(p.user_id)}">Từ chối</button></td></tr>`).join("")}</tbody></table></div><p class="mb-fine">Mã giảm giá cho khách: 0 = không cấp. Nếu lớn hơn 0, hệ thống tạo mã giảm giá trùng mã đối tác (mỗi tài khoản dùng 1 lần); đơn nào dùng mã đó tự tính cho đối tác. Giảm % tối đa 50%; giảm số tiền từ 1.000 đến 5.000.000 đ. ${pv42 ? "" : "Muốn giảm theo số tiền, hãy chạy supabase/schema-v42-doi-tac-hoan-thien.sql."}</p>` : `<p class="ql-msg is-ok">Không có đơn đăng ký nào đang chờ.</p>`;
    } else if (paView === "payout") {
      const noBank = P.filter(p => p.status === "approved" && +p.unpaid > 0 && (!p.bank_account || !p.bank_holder));
      const under = P.filter(p => p.status === "approved" && +p.unpaid > 0 && +p.unpaid < +S.min_payout);
      body = `<form id="paBuild" class="ql-form ql-two"><label>Kỳ chi trả (năm-tháng)<input id="paPeriod" value="${esc(curPeriod())}" pattern="\\d{4}-\\d{2}" required></label><div><button type="submit" class="btn btn-primary">Lập phiếu chi từ ${esc(appr.length)} dòng đã duyệt (${esc(vnd(sum(appr, "amount_vnd")))})</button></div></form>
        <p class="mb-fine">Mỗi đối tác được gộp thành một phiếu nếu tổng ≥ ${esc(vnd(S.min_payout))} và đã có tài khoản ngân hàng. Phiếu từ ${esc(vnd(S.tax_threshold))} trở lên được khấu trừ ${esc(S.tax_rate)}% thuế thu nhập cá nhân; số thuế này doanh nghiệp nộp thay và cấp chứng từ khấu trừ cho đối tác.</p>
        ${noBank.length ? `<p class="ql-msg is-warn">Chưa có tài khoản ngân hàng nên chưa lập phiếu: ${noBank.map(p => esc(p.code)).join(", ")}.</p>` : ""}${under.length ? `<p class="mb-fine">Chưa đủ mức tối thiểu, cộng dồn sang kỳ sau: ${under.map(p => esc(p.code) + " (" + esc(vnd(p.unpaid)) + ")").join(", ")}.</p>` : ""}
        <h3 class="mb-h2">Phiếu chờ chuyển khoản (${ready.length} · thực chi ${esc(vnd(sum(ready, "net")))})</h3>
        ${ready.length ? `<div class="ql-bar"><button type="button" class="btn btn-sm" data-pcsv="bank">Tải CSV chuyển khoản</button></div><div class="ql-tw" tabindex="0" role="region" aria-label="Phiếu chi"><table class="ql-t"><thead><tr><th>Kỳ</th><th>Đối tác</th><th>Ngân hàng</th><th>Tổng</th><th>Thuế TNCN</th><th>Thực chi</th><th>Mã giao dịch và ảnh bill</th><th></th></tr></thead><tbody>${ready.map(y => `<tr><td>${esc(y.period)}</td><td><b>${esc(y.code)}</b><br><small>${esc(y.full_name)} · ${esc(y.n_items)} đơn</small></td><td>${esc(y.bank_name)}<br><b>${esc(y.bank_account)}</b><br><small>${esc(y.bank_holder)}</small></td><td>${esc(vnd(y.gross))}</td><td>${esc(vnd(y.tax))}</td><td><b>${esc(vnd(y.net))}</b></td><td><input id="pr-${y.id}" placeholder="FT…" maxlength="80" style="width:140px"><label class="ql-bill">Ảnh bill (tùy chọn)<input type="file" id="pf-${y.id}" accept="image/jpeg,image/png,image/webp,application/pdf"></label></td><td><button type="button" class="btn btn-primary btn-sm" data-ppay="${y.id}">Đã chuyển khoản</button> <button type="button" class="btn btn-sm" data-pcancel="${y.id}">Hủy phiếu</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="mb-fine">Chưa có phiếu nào chờ chi.</p>`}
        <h3 class="mb-h2">Đã chi</h3><div class="ql-bar"><button type="button" class="btn btn-sm" data-pcsv="tax">Tải CSV thuế đã khấu trừ (để kê khai)</button></div>
        ${Y.filter(y => y.status === "paid").length ? `<div class="ql-tw" tabindex="0" role="region" aria-label="Đã chi"><table class="ql-t"><thead><tr><th>Kỳ</th><th>Đối tác</th><th>Tổng</th><th>Thuế</th><th>Thực chi</th><th>Mã GD</th><th>Ngày chi</th><th>Bill</th></tr></thead><tbody>${Y.filter(y => y.status === "paid").map(y => `<tr><td>${esc(y.period)}</td><td>${esc(y.code)}</td><td>${esc(vnd(y.gross))}</td><td>${esc(vnd(y.tax))}</td><td>${esc(vnd(y.net))}</td><td>${esc(y.transfer_ref)}</td><td>${esc(dt(y.paid_at))}</td><td>${y.receipt_path ? `<button type="button" class="btn btn-sm" data-pbill="${esc(y.receipt_path)}">Xem bill</button>` : `<label class="ql-bill">Tải bill<input type="file" data-pup="${y.id}" accept="image/jpeg,image/png,image/webp,application/pdf"></label>`}</td></tr>`).join("")}</tbody></table></div>` : ""}`;
    } else if (paView === "list") {
      const L2 = P.filter(p => p.status !== "pending");
      body = L2.length ? `<div class="ql-tw" tabindex="0" role="region" aria-label="Đối tác"><table class="ql-t"><thead><tr><th>Mã</th><th>Đối tác</th><th>Trạng thái</th><th>Lượt bấm</th><th>Khách gắn</th><th>Đơn hợp lệ</th><th>Đã duyệt chưa chi</th><th>Ngân hàng</th><th>Mã giảm giá</th><th>Hoa hồng riêng</th><th></th></tr></thead><tbody>${L2.map(p => `<tr><td><b>${esc(p.code)}</b></td><td>${esc(p.full_name)}<br><small>${esc(p.email)}</small></td><td>${esc(PST[p.status] || p.status)}</td><td>${esc(p.clicks)}</td><td>${esc(p.signups)}</td><td>${esc(p.orders)}</td><td>${esc(vnd(p.unpaid))}</td><td>${p.bank_account ? "Có" : "<b>Chưa có</b>"}</td><td>${pvLabel(pv[p.user_id])}</td><td><span class="ql-rate"><input type="number" min="0" max="60" step="0.5" id="pr-${esc(p.user_id)}" value="${p.rate_override == null ? "" : esc(p.rate_override)}" placeholder="theo bậc" aria-label="Hoa hồng riêng (%)"><button type="button" class="btn btn-sm" data-prate="${esc(p.user_id)}">Lưu %</button></span></td><td>${p.status === "approved" ? `<button type="button" class="btn btn-sm" data-pset="suspended" data-u="${esc(p.user_id)}">Tạm khóa</button>` : `<button type="button" class="btn btn-sm" data-pset="approved" data-u="${esc(p.user_id)}">Mở lại</button>`} <button type="button" class="btn btn-sm" data-pdet="${esc(p.user_id)}">Chi tiết</button></td></tr>`).join("")}</tbody></table></div>${pDetail(P, C, Y)}` : `<p class="mb-fine">Chưa có đối tác.</p>`;
    } else if (paView === "audit") {
      if (!pv42) body = `<p class="ql-msg is-warn">Chưa bật đối soát: hãy chạy supabase/schema-v42-doi-tac-hoan-thien.sql trong SQL Editor, rồi tải lại trang.</p>`;
      else { const M = pau.missing || [], E = pau.errors || [];
        body = `<p class="mb-fine">Đối soát tìm đơn ĐÃ TRẢ TIỀN trong 120 ngày gần đây mà lẽ ra phải có hoa hồng cho đối tác (khách dùng mã đối tác ở một trong hai ô mã, hoặc khách đã được gắn qua link còn hạn) nhưng chưa có dòng hoa hồng. "Ghi bù" chỉ tạo dòng hoa hồng còn thiếu, không đổi đơn hay hoa hồng đã có.</p>
        ${M.length ? `<div class="ql-bar"><button type="button" class="btn btn-primary btn-sm" data-pfill="">Ghi bù tất cả (${M.length})</button></div><div class="ql-tw" tabindex="0" role="region" aria-label="Đơn thiếu hoa hồng"><table class="ql-t"><thead><tr><th>Đơn</th><th>Thanh toán</th><th>Mã trong đơn</th><th>Đối tác</th><th>Nguồn</th><th></th></tr></thead><tbody>${M.map(m => `<tr><td>#${esc(m.order_code)}<br><small>${esc(m.item)}</small></td><td>${esc(money(m.amount, m.currency))}<br><small>${esc(dt(m.paid_at))}</small></td><td>${esc([m.voucher_code, m.voucher_code2].filter(Boolean).join(" + ") || "—")}</td><td><b>${esc(m.partner_code)}</b><br><small>${esc(m.full_name)}</small></td><td>${m.source === "code" ? "Mã giảm giá" : "Link giới thiệu"}</td><td><button type="button" class="btn btn-sm" data-pfill="${esc(m.id)}">Ghi bù</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="ql-msg is-ok">Không có đơn nào thiếu hoa hồng.</p>`}
        ${E.length ? `<h3 class="mb-h2">Lỗi hệ thống khi ghi nhận hoa hồng (${E.length})</h3><div class="ql-tw" tabindex="0" role="region" aria-label="Lỗi"><table class="ql-t"><thead><tr><th>Thời điểm</th><th>Mã đơn nội bộ</th><th>Lỗi</th></tr></thead><tbody>${E.map(x => `<tr><td>${esc(dt(x.created_at))}</td><td>${esc(x.order_id)}</td><td>${esc(x.err)}</td></tr>`).join("")}</tbody></table></div><p class="mb-fine">Sau khi sửa nguyên nhân, bấm "Ghi bù tất cả"; lỗi của đơn được ghi bù thành công sẽ tự đóng.</p>` : ""}`; }
    } else if (paView === "all") {
      const done = C.filter(c => !["review", "holding"].includes(c.status));
      body = done.length ? `<div class="ql-tw" tabindex="0" role="region" aria-label="Lịch sử"><table class="ql-t"><thead><tr><th>Ngày</th><th>Đối tác</th><th>Đơn</th><th>Khách trả</th><th>Cổng / mã GD</th><th>Đối chiếu</th><th>Tỷ lệ</th><th>Hoa hồng</th><th>Trạng thái</th></tr></thead><tbody>${done.map(c => crow(c, false)).join("")}</tbody></table></div>` : `<p class="mb-fine">Chưa có dữ liệu.</p>`;
    } else {
      const T = Array.isArray(S.tiers) ? S.tiers : [];
      body = `<form id="paSet" class="ql-form"><fieldset class="ql-fs"><legend>Bậc hoa hồng (số đơn hợp lệ tối thiểu → %)</legend>${T.map((t, i) => `<div class="ql-two"><label>Bậc ${i + 1}: từ số đơn<input type="number" min="0" id="ptm-${i}" value="${esc(t.min)}"${i === 0 ? " readonly" : ""}></label><label>Hoa hồng %<input type="number" min="1" max="60" step="0.5" id="ptp-${i}" value="${esc(t.pct)}"></label></div>`).join("")}</fieldset>
        <div class="ql-two"><label>Số ngày giữ trước khi rà soát<input type="number" id="psH" min="0" max="60" value="${esc(S.hold_days)}"></label><label>Số ngày khách thuộc về đối tác sau khi gắn<input type="number" id="psA" min="1" max="36500" value="${esc(S.attribution_days)}"></label></div>${"cap_per_buyer_vnd" in S ? `<div class="ql-two"><label>Trần hoa hồng mỗi khách (đ) — để trống = không trần<input type="number" id="psCap" min="1000" step="1000" value="${esc(S.cap_per_buyer_vnd ?? "")}"></label></div>` : ""}
        <div class="ql-two"><label>Mức chi tối thiểu (VND)<input type="number" id="psM" min="0" step="10000" value="${esc(S.min_payout)}"></label><label>Ngưỡng khấu trừ thuế mỗi lần chi (VND)<input type="number" id="psT" min="0" step="100000" value="${esc(S.tax_threshold)}"></label></div>
        <div class="ql-two"><label>Thuế suất khấu trừ (%)<input type="number" id="psR" min="0" max="50" step="0.5" value="${esc(S.tax_rate)}"></label><label class="ql-chk"><input type="checkbox" id="psO"${S.open ? " checked" : ""}> Đang nhận đối tác mới</label></div>
        ${S.founder_slots !== undefined ? `<fieldset class="ql-fs"><legend>Đối tác sáng lập (số suất, mức hoa hồng, đồng hồ)</legend>
          <div class="ql-two"><label>Số suất sáng lập<input type="number" id="pfN" min="0" max="1000" value="${esc(S.founder_slots)}"></label><label>Hoa hồng tối thiểu của sáng lập (%)<input type="number" id="pfP" min="1" max="60" step="0.5" value="${esc(S.founder_pct)}"></label></div>
          <div class="ql-two"><label>Hạn nhận suất (để trống = không giới hạn thời gian)<input type="datetime-local" id="pfE" value="${esc(S.founder_ends_at ? new Date(new Date(S.founder_ends_at).getTime() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "")}"></label><label class="ql-chk"><input type="checkbox" id="pfO"${S.founder_open ? " checked" : ""}> Đang nhận suất sáng lập</label></div>
          <p class="mb-fine">Đã cấp ${esc(P.filter(p => p.founder_no).length)}/${esc(S.founder_slots)} suất. Số thứ tự được cấp khi duyệt, theo thứ tự duyệt. Đối tác duyệt TRƯỚC khi bật tính năng này chưa có số: bấm nút dưới để cấp số cho họ theo ngày duyệt (làm ngay sau khi chạy SQL, trước khi duyệt người mới).</p>
          <button type="button" class="btn btn-sm" id="pfBack">Gán số cho đối tác đã duyệt</button></fieldset>` : ""}
        <p class="mb-fine">Đổi tỷ lệ chỉ áp dụng cho đơn mới; hoa hồng đã ghi nhận giữ nguyên tỷ lệ lúc phát sinh. Mặc định thuế theo quy định hiện hành: khấu trừ 10% cho mỗi lần chi từ 2.000.000 đ cho cá nhân không ký hợp đồng lao động. Hãy hỏi kế toán trước khi đổi.</p>
        <button type="submit" class="btn btn-primary">Lưu cài đặt</button></form>`;
    }
    const claw = C.filter(clawOf), clawBox = claw.length ? `<div class="ql-msg is-warn ql-claw" role="alert"><b>⚠ ${claw.length} khoản hoa hồng đã vào đợt chi hoặc đã chi, nhưng đơn đã hoàn/hủy (tổng ${esc(vnd(sum(claw, "amount_vnd")))}).</b> Hệ thống KHÔNG tự trừ tiền. Hãy xử lý thủ công với đối tác trước khi chi tiếp.<div class="ql-tw" tabindex="0" role="region" aria-label="Hoa hồng cần thu hồi"><table class="ql-t"><thead><tr><th>Đối tác</th><th>Đơn</th><th>Trạng thái đơn</th><th>Hoa hồng</th><th>Tình trạng</th></tr></thead><tbody>${claw.map(c => `<tr><td>${esc(c.full_name)} <small>(${esc(c.code)})</small></td><td>#${esc(c.order_code)}</td><td>${esc(c.order_status)}</td><td>${esc(vnd(c.amount_vnd))}</td><td>${c.status === "paid" ? "Đã chi" : "Đã vào phiếu chi, chưa chi"}</td></tr>`).join("")}</tbody></table></div></div>` : "";
    return clawBox + `<div class="ql-cards ql-cards-sm">${card(P.filter(p => p.status === "approved").length, "Đối tác hoạt động")}${card(pend.length, "Đơn đăng ký chờ duyệt")}${card(vnd(sum(rev, "amount_vnd")) || "0 đ", "Chờ rà soát")}${card(vnd(sum(appr, "amount_vnd")) || "0 đ", "Đã duyệt, chưa lập phiếu")}${card(vnd(sum(Y.filter(y => y.status === "paid"), "net")) || "0 đ", "Đã chi (thực nhận)")}</div>
      <div class="ql-subtabs">${sub.map(([k, l]) => `<button type="button" class="btn btn-sm${paView === k ? " btn-primary" : ""}" data-pview="${k}">${esc(l)}</button>`).join("")}</div>${body}`;
  }
  /* nén ảnh bill về WebP ≤1600px (PDF giữ nguyên), tối đa 5 MB */
  function billBlob(file) {
    if (file.type === "application/pdf") return Promise.resolve({ blob: file, ext: "pdf", type: file.type });
    return new Promise((res, rej) => { const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(b => b ? res({ blob: b, ext: "webp", type: "image/webp" }) : rej(new Error("Không xử lý được ảnh")), "image/webp", 0.85); };
      img.onerror = () => { URL.revokeObjectURL(u); rej(new Error("Tệp ảnh không đọc được")); }; img.src = u; });
  }
  async function uploadBill(y, file) {
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(file.type)) throw new Error("Bill phải là ảnh JPG, PNG, WebP hoặc PDF.");
    const b = await billBlob(file); if (b.blob.size > 5 * 1024 * 1024) throw new Error("Bill quá 5 MB.");
    const path = `${y.partner_id}/${y.id}-${Date.now().toString(36)}.${b.ext}`;
    const up = await sb.storage.from("partner-receipts").upload(path, b.blob, { contentType: b.type, upsert: false });
    if (up.error) throw new Error("Không tải được bill: " + up.error.message);
    const r = await sb.rpc("partner_admin_receipt", { p_id: y.id, p_path: path }); if (r.error || r.data !== "ok") throw new Error("Không gắn được bill vào phiếu.");
  }
  async function paDo(fn) { if (busy) return; busy = true; try { await fn(); } catch (e) { msg = { type: "err", text: "Lỗi: " + (e.message || e) }; } busy = false; await paLoad(); paint(); }
  function paWire(on) {
    on("[data-pview]", "click", e => { paView = e.currentTarget.dataset.pview; paSel.clear(); paint(); });
    on("[data-pck]", "change", e => { const id = +e.currentTarget.dataset.pck; e.currentTarget.checked ? paSel.add(id) : paSel.delete(id); });
    on("[data-pall]", "click", () => { (pa.commissions || []).filter(c => c.status === "review" && c.order_status === "PAID" && +c.order_amount_now === +c.order_amount && c.gateway_ref && !(c.flags || []).some(f => !SAFE_FLAGS.includes(f))).forEach(c => paSel.add(c.id)); paint(); });
    on("[data-prev]", "click", e => { const ok = e.currentTarget.dataset.prev === "1", note2 = ($("#paNote") || {}).value || "";
      if (!paSel.size) return note("warn", "Chưa chọn dòng nào."); if (!ok && note2.trim().length < 3) return note("warn", "Nhập lý do khi loại hoa hồng.");
      paDo(async () => { const r = await sb.rpc("partner_admin_review", { p_ids: [...paSel], p_ok: ok, p_note: note2 }); if (r.error) throw r.error; msg = { type: "ok", text: `${ok ? "Đã duyệt" : "Đã loại"} ${r.data} dòng.${ok && r.data < paSel.size ? " Một số dòng không duyệt được vì đơn không còn PAID." : ""}` }; paSel.clear(); }); });
    on("[data-prate]", "click", e => { const u = e.currentTarget.dataset.prate, v = ($("#pr-" + u) || {}).value; const n = v === "" ? null : Number(v);
      if (n != null && !(n >= 0 && n <= 60)) return note("warn", "Hoa hồng riêng phải từ 0 đến 60%. Để trống để dùng bậc chung.");
      paDo(async () => { const r = await sb.rpc("partner_admin_rate", { p_user: u, p_rate: n }); if (r.error) throw r.error; msg = { type: "ok", text: n == null ? "Đã bỏ hoa hồng riêng: đối tác dùng bậc chung." : "Đã đặt hoa hồng riêng " + n + "% cho đơn mới của đối tác này." }; }); });
    on("[data-pdet]", "click", e => { paDetail = e.currentTarget.dataset.pdet; paint(); });
    on("[data-pfill]", "click", e => { const id = e.currentTarget.dataset.pfill;
      paDo(async () => { const r = await sb.rpc("partner_admin_backfill", { p_order: id === "" ? null : Number(id) }); if (r.error) throw r.error; msg = { type: r.data > 0 ? "ok" : "warn", text: r.data > 0 ? `Đã ghi bù ${r.data} dòng hoa hồng.` : "Không ghi bù được dòng nào. Xem bảng lỗi bên dưới (nếu có)." }; }); });
    on("[data-pvform]", "submit", e => { e.preventDefault(); const u = e.currentTarget.dataset.pvform, kind = $("#pvk").value, val = Number($("#pvv").value), mn = Number($("#pvm").value) || 0, ex = $("#pve").value;
      if (kind === "percent" && !(val >= 1 && val <= 50)) return note("warn", "Giảm theo % phải từ 1 đến 50.");
      if (kind === "amount" && !(val >= 1000 && val <= 5000000)) return note("warn", "Giảm số tiền phải từ 1.000 đến 5.000.000 đ.");
      paDo(async () => { const r = await sb.rpc("partner_admin_voucher", { p_user: u, p_kind: kind, p_value: Math.round(val), p_min_amount: Math.round(mn), p_expires: ex ? ex + "T23:59:59+07:00" : null, p_active: $("#pva").checked });
        if (r.error) throw r.error; const m = { ok: "Đã lưu mã giảm giá của đối tác.", code_taken: "Mã này đã là mã giảm giá thường (không phải mã đối tác): đổi ở tab Mã giảm giá.", bad_value: "Giá trị giảm không hợp lệ.", bad_kind: "Kiểu giảm không hợp lệ.", bad_min: "Mức đơn tối thiểu không hợp lệ.", not_found: "Không tìm thấy đối tác." };
        msg = { type: r.data === "ok" ? "ok" : "warn", text: m[r.data] || r.data }; }); });
    on("[data-pset]", "click", e => { const st = e.currentTarget.dataset.pset, u = e.currentTarget.dataset.u, d = $("#pd-" + u), dk = $("#pk-" + u), kind = dk ? dk.value : "percent", dv = d ? Math.round(Number(d.value) || 0) : 0;
      if (st === "approved" && dv > 0) { if (kind === "percent" && dv > 50) return note("warn", "Giảm theo % tối đa 50."); if (kind === "amount" && (dv < 1000 || dv > 5000000)) return note("warn", "Giảm số tiền phải từ 1.000 đến 5.000.000 đ."); }
      if ((st === "rejected" || st === "suspended") && !confirm(st === "rejected" ? "Từ chối đơn đăng ký này?" : "Tạm khóa đối tác này? Mã giảm giá riêng (nếu có) cũng bị tắt.")) return;
      paDo(async () => { const r = await sb.rpc("partner_admin_set", { p_user: u, p_status: st, p_note: null, p_discount: kind === "percent" ? dv : 0 }); if (r.error) throw r.error;
        if (st === "approved" && kind === "amount" && dv > 0) { const r2 = await sb.rpc("partner_admin_voucher", { p_user: u, p_kind: "amount", p_value: dv, p_min_amount: 0, p_expires: null, p_active: true }); if (r2.error || r2.data !== "ok") throw new Error("Đã duyệt đối tác nhưng chưa tạo được mã giảm giá số tiền (" + (r2.error ? r2.error.message : r2.data) + "). Mở Chi tiết để tạo lại."); }
        msg = { type: "ok", text: "Đã cập nhật đối tác." }; }); });
    on("#paBuild", "submit", e => { e.preventDefault(); const per = $("#paPeriod").value.trim(); if (!/^\d{4}-\d{2}$/.test(per)) return note("warn", "Kỳ phải dạng năm-tháng, ví dụ 2026-12.");
      paDo(async () => { const r = await sb.rpc("partner_admin_build", { p_period: per }); if (r.error) throw r.error; msg = { type: "ok", text: `Đã lập ${r.data.made} phiếu chi${r.data.skipped ? `, ${r.data.skipped} đối tác chưa đủ điều kiện (dưới mức tối thiểu hoặc thiếu ngân hàng)` : ""}.` }; }); });
    on("[data-ppay]", "click", e => { const id = +e.currentTarget.dataset.ppay, ref = ($("#pr-" + id) || {}).value || "";
      if (ref.trim().length < 3) return note("warn", "Nhập mã giao dịch ngân hàng sau khi đã chuyển khoản.");
      const fileIn = $("#pf-" + id), file = fileIn && fileIn.files[0], y = (pa.payouts || []).find(x => x.id === id);
      paDo(async () => { if (file && y) await uploadBill(y, file); const r = await sb.rpc("partner_admin_pay", { p_id: id, p_ref: ref }); if (r.error) throw r.error; msg = { type: r.data === "ok" ? "ok" : "warn", text: r.data === "ok" ? "Đã ghi nhận chi trả." : "Phiếu không còn ở trạng thái chờ chi." }; }); });
    on("[data-pup]", "change", e => { const id = +e.currentTarget.dataset.pup, file = e.currentTarget.files[0], y = (pa.payouts || []).find(x => x.id === id); if (!file || !y) return;
      paDo(async () => { await uploadBill(y, file); msg = { type: "ok", text: "Đã lưu bill." }; }); });
    on("[data-pbill]", "click", async e => { const r = await sb.storage.from("partner-receipts").createSignedUrl(e.currentTarget.dataset.pbill, 300); if (r.error) return note("err", "Không mở được bill: " + r.error.message); window.open(r.data.signedUrl, "_blank", "noopener"); });
    on("[data-pcancel]", "click", e => { if (!confirm("Hủy phiếu chi này? Các dòng hoa hồng sẽ quay về trạng thái đã duyệt.")) return; const id = +e.currentTarget.dataset.pcancel;
      paDo(async () => { const r = await sb.rpc("partner_admin_cancel", { p_id: id }); if (r.error) throw r.error; msg = { type: "ok", text: "Đã hủy phiếu." }; }); });
    on("[data-pcsv]", "click", e => { const kind = e.currentTarget.dataset.pcsv, Y = pa.payouts || [];
      const q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
      const rows = kind === "bank" ? [["ky", "ma_doi_tac", "ngan_hang", "so_tai_khoan", "chu_tai_khoan", "so_tien_chuyen", "noi_dung"]].concat(Y.filter(y => y.status === "ready").map(y => [y.period, y.code, y.bank_name, y.bank_account, y.bank_holder, y.net, `WISTONE HOA HONG ${y.period} ${y.code}`]))
        : [["ky", "ma_doi_tac", "ho_ten", "ma_so_thue_hoac_cccd", "tong_thu_nhap", "thue_tncn_da_khau_tru", "thuc_nhan", "ngay_chi", "ma_giao_dich"]].concat(Y.filter(y => y.status === "paid").map(y => [y.period, y.code, y.bank_holder, y.tax_id, y.gross, y.tax, y.net, (y.paid_at || "").slice(0, 10), y.transfer_ref]));
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["﻿" + rows.map(r => r.map(q).join(",")).join("\n")], { type: "text/csv;charset=utf-8" })); a.download = kind === "bank" ? "wistone-chi-tra-doi-tac.csv" : "wistone-thue-tncn-doi-tac.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
    on("#pfBack", "click", () => paDo(async () => { const r = await sb.rpc("partner_founder_backfill"); if (r.error) throw r.error; msg = { type: "ok", text: "Đã gán số sáng lập cho " + r.data + " đối tác." }; }));
    on("#paSet", "submit", e => { e.preventDefault(); const T = (pa.settings.tiers || []).map((t, i) => ({ min: Number($("#ptm-" + i).value), pct: Number($("#ptp-" + i).value) }));
      if (T.some((t, i) => !(t.pct > 0) || !(t.min >= 0) || (i && t.min <= T[i - 1].min))) return note("warn", "Số đơn mỗi bậc phải tăng dần và tỷ lệ phải lớn hơn 0.");
      paDo(async () => { const r = await sb.from("partner_settings").update({ tiers: T, hold_days: Number($("#psH").value), attribution_days: Number($("#psA").value), ...($("#psCap") ? { cap_per_buyer_vnd: $("#psCap").value === "" ? null : Number($("#psCap").value) } : {}), min_payout: Number($("#psM").value), tax_threshold: Number($("#psT").value), tax_rate: Number($("#psR").value), open: $("#psO").checked, ...($("#pfN") ? { founder_slots: Number($("#pfN").value), founder_pct: Number($("#pfP").value), founder_open: $("#pfO").checked, founder_ends_at: $("#pfE").value ? new Date($("#pfE").value).toISOString() : null } : {}), updated_at: new Date().toISOString() }).eq("id", 1); if (r.error) throw r.error; msg = { type: "ok", text: "Đã lưu cài đặt đối tác." }; }); });
  }
  /* ---------- BÀI HỌC VIDEO SUPREME ---------- */
  let lQ = "", lLv = "all", lEdit = null, lMedia = null;
  const PROV = { youtube: "YouTube", vimeo: "Vimeo", storage: "Tệp tải lên" };
  const thumbOf = id => `img/sp/th-${String(((id - 1) % 16 + 16) % 16 + 1).padStart(2, "0")}.webp`;
  function vLessons() {
    if (lessons === null) return `<h2 class="mb-h2 sr-only">Bài học Supreme</h2><p class="ql-msg is-warn">Chưa có bảng bài học: hãy chạy supabase/schema-v22-supreme-learn.sql trong SQL Editor, rồi tải lại trang.</p>`;
    const q = norm(lQ);
    const list = lessons.filter(l => (lLv === "all" || String(l.level) === lLv) && (!q || norm(l.title + " " + l.summary).includes(q)));
    const levels = [...new Set(lessons.map(l => l.level))].sort((a, b) => a - b);
    const pub = lessons.filter(l => l.published).length, free = lessons.filter(l => l.free).length, mins = Math.round(lessons.reduce((s, l) => s + (l.duration_s || 0), 0) / 60);
    const card = (v, l, c) => `<div class="ql-card${c ? " " + c : ""}"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
    const groups = [...new Set(list.map(l => l.level))].sort((a, b) => a - b).map(lv => {
      const ls = list.filter(l => l.level === lv), all = lessons.filter(l => l.level === lv);
      return `<section class="ql-lv"><header class="ql-lvh"><h3>Level ${lv}</h3><span>${all.length} bài · ${Math.round(all.reduce((s, l) => s + (l.duration_s || 0), 0) / 60)} phút · ${all.reduce((s, l) => s + (l.exp || 0), 0)} EXP</span><button type="button" class="btn btn-ghost btn-sm" data-lnew="${lv}">+ Thêm vào level ${lv}</button></header>
        <ol class="ql-ll">${ls.map(l => { const i = all.indexOf(l); return `<li class="ql-li${l.published ? "" : " is-draft"}">
          <span class="ql-li-th" style="background-image:url(${thumbOf(l.id)})"><i>${i + 1}</i></span>
          <div class="ql-li-b"><b>${esc(l.title)}</b><small>${l.duration_s ? Math.round(l.duration_s / 60) + " phút · " : ""}${l.exp} EXP${l.summary ? " · " + esc(l.summary.slice(0, 90)) + (l.summary.length > 90 ? "…" : "") : ""}</small>
            <div class="ql-li-t"><span class="ql-st ${l.published ? "st-PAID" : "st-PENDING"}">${l.published ? "Đang hiện" : "Bản nháp"}</span><span class="ql-st ${l.free ? "st-free" : "st-sup"}">${l.free ? "Xem thử miễn phí" : "Chỉ Supreme"}</span></div></div>
          <div class="ql-li-a"><button type="button" class="ql-ib" data-lmv="${l.id}" data-d="-1" aria-label="Đưa lên"${i === 0 ? " disabled" : ""}>↑</button><button type="button" class="ql-ib" data-lmv="${l.id}" data-d="1" aria-label="Đưa xuống"${i === all.length - 1 ? " disabled" : ""}>↓</button>
            <button type="button" class="btn btn-primary btn-sm" data-ledit="${l.id}">Sửa</button>
            <button type="button" class="btn btn-ghost btn-sm" data-lpub="${l.id}">${l.published ? "Ẩn" : "Hiện"}</button><button type="button" class="btn btn-ghost btn-sm" data-lfree="${l.id}">${l.free ? "Khóa lại" : "Cho xem thử"}</button><button type="button" class="btn btn-ghost btn-sm ql-danger" data-ldel="${l.id}">Xóa</button></div></li>`; }).join("")}</ol></section>`;
    }).join("");
    return `<div class="ql-cards ql-cards-sm">${card(lessons.length, "Tổng số bài")}${card(pub, "Đang hiện")}${card(lessons.length - pub, "Bản nháp")}${card(free, "Bài xem thử")}${card(levels.length, "Level")}${card(mins + " phút", "Tổng thời lượng")}</div>
      <div class="ql-bar"><input type="search" id="lQ" aria-label="Tìm bài học" placeholder="Tìm bài theo tên hoặc mô tả" value="${esc(lQ)}"><select id="lF" aria-label="Lọc theo level"><option value="all">Mọi level</option>${levels.map(v => `<option value="${v}"${lLv === String(v) ? " selected" : ""}>Level ${v}</option>`).join("")}</select><button type="button" class="btn btn-primary" data-lnew="${levels.length ? levels[levels.length - 1] : 1}">+ Thêm bài học</button><a class="btn btn-ghost" href="learn.html" target="_blank" rel="noopener">Mở lớp học</a></div>
      ${lessons.length ? (groups || `<p class="mb-empty">Không có bài phù hợp.</p>`) : `<div class="ql-empty"><b>Chưa có bài học nào</b><p>Website không còn phát video. Học viên xem video qua link riêng tư (đặt ở mục "Link video riêng tư Supreme" bên dưới); danh sách bài chỉ để lưu trữ.</p><button type="button" class="btn btn-primary btn-lg" data-lnew="1">+ Đăng bài đầu tiên</button></div>`}
      <details class="ql-fold"${chatUrl ? "" : " open"}><summary>Link nhóm chat Supreme ${chatUrl ? `<span class="ql-st st-PAID">Đã đặt</span>` : `<span class="ql-st st-PENDING">Chưa đặt</span>`}</summary>
        <form class="ql-form" id="qlChat" novalidate><label>Telegram, Zalo, Discord… (chỉ thành viên Supreme còn hạn thấy)<input id="cUrl" maxlength="300" placeholder="https://t.me/+xxxx" value="${esc(chatUrl)}"></label><button type="submit" class="btn btn-primary">Lưu link nhóm chat</button></form></details>
      <details class="ql-fold"${videoUrl ? "" : " open"}><summary>Link video riêng tư Supreme ${videoUrl ? `<span class="ql-st st-PAID">Đã đặt</span>` : `<span class="ql-st st-PENDING">Chưa đặt</span>`}</summary>
        <form class="ql-form" id="qlVideo" novalidate><label>Link xem video riêng tư cho học viên (https). Video không phát trên website; chỉ thành viên Supreme còn hạn thấy nút mở link<input id="vUrl" maxlength="300" placeholder="https://..." value="${esc(videoUrl)}"></label><button type="submit" class="btn btn-primary">Lưu link video riêng tư</button></form></details>
      <p class="ql-msg is-warn">Website không còn phát video: học viên xem video qua link riêng tư ở mục bên trên. Danh sách bài và tệp video bên dưới chỉ còn để lưu trữ, không hiển thị cho học viên trên website.</p>
      <p class="mb-fine">Mọi người thấy tên bài và lộ trình; video bài khóa chỉ thành viên Supreme còn hạn xem được, bài "Xem thử miễn phí" thì ai đăng nhập cũng xem. Bản nháp chỉ admin thấy. Có thể dán link YouTube (nên để chế độ "Không công khai"), Vimeo, hoặc tải tệp video lên kho riêng của Supabase.</p>
      ${lessonDlg()}`;
  }
  function lessonDlg() {
    const l = (lessons || []).find(x => x.id === lEdit) || {}, add = !l.id, m = lMedia || {};
    const prov = m.provider || "youtube", lv = l.level || Number(lEdit && lEdit.lv) || 1;
    const nextPos = (lessons || []).filter(x => x.level === lv).reduce((a, x) => Math.max(a, x.pos), 0) + 1;
    return `<dialog id="lDlg" class="ql-dlg ql-ldlg"><form id="qlLesson" class="ql-form" novalidate method="dialog">
      <div class="ql-dlgh"><h2 class="mb-h2">${add ? "Thêm bài học" : "Sửa bài học"}</h2><button type="button" class="ql-x" id="lCancelX" aria-label="Đóng">×</button></div>
      <label>Tiêu đề bài<input id="lTitle" type="text" maxlength="160" required placeholder="Ví dụ: Dùng indicator tìm vùng giá trị" value="${esc(l.title || "")}"></label>
      <label>Mô tả ngắn (hiện dưới video)<textarea id="lSum" rows="3" maxlength="1200">${esc(l.summary || "")}</textarea></label>
      <fieldset class="ql-fs ql-vsrc"><legend>Video</legend>
        <div class="ql-seg" role="radiogroup" aria-label="Nguồn video">${Object.entries(PROV).map(([k, v]) => `<label><input type="radio" name="lProv" value="${k}"${prov === k ? " checked" : ""}><span>${v}</span></label>`).join("")}</div>
        <label class="ql-src-url"${prov === "storage" ? " hidden" : ""}>Đường dẫn hoặc mã video<input id="lRef" type="text" maxlength="300" placeholder="https://youtu.be/... hoặc https://vimeo.com/..." value="${esc(prov !== "storage" ? (prov === "youtube" && m.ref ? "https://youtu.be/" + m.ref : prov === "vimeo" && m.ref ? "https://vimeo.com/" + m.ref : "") : "")}"></label>
        <div class="ql-src-file"${prov === "storage" ? "" : " hidden"}>
          <label class="ql-drop"><input id="lFile" type="file" accept="video/mp4,video/webm,video/quicktime"><b>Chọn tệp video</b><span>MP4 hoặc WebM. Gói Supabase miễn phí giới hạn khoảng 50 MB mỗi tệp; video dài nên dùng YouTube "Không công khai".</span></label>
          ${m.provider === "storage" && m.ref ? `<p class="mb-fine">Tệp hiện tại: <code>${esc(m.ref)}</code>. Chọn tệp mới nếu muốn thay.</p>` : ""}
          <div class="ql-prog" id="lProg" hidden><i></i><span>Đang tải lên…</span></div></div>
        <div class="ql-prev" id="lPrev"></div></fieldset>
      <div class="ql-three"><label>Level (1–20)<input id="lLv" type="number" min="1" max="20" value="${lv}"></label><label>Thứ tự trong level<input id="lPos" type="number" min="0" value="${add ? nextPos : l.pos}"></label><label>Thời lượng (phút)<input id="lMin" type="number" min="0" max="600" step="1" value="${add ? 10 : Math.round((l.duration_s || 0) / 60)}"></label></div>
      <div class="ql-two"><label>EXP khi học xong (0–1000)<input id="lExp" type="number" min="0" max="1000" value="${add ? 50 : l.exp}"></label><div class="ql-sws"><label class="ql-chk"><input id="lFree" type="checkbox"${l.free ? " checked" : ""}> Xem thử miễn phí</label><label class="ql-chk"><input id="lPub" type="checkbox"${add || l.published ? " checked" : ""}> Hiện ngay cho học viên</label></div></div>
      <p id="lDlgMsg" class="ql-msg" hidden role="alert"></p>
      <div class="ql-dact"><button type="button" class="btn btn-ghost" id="lCancel">Hủy</button><button type="submit" class="btn btn-primary btn-lg" id="lGo">${add ? "Đăng bài" : "Lưu thay đổi"}</button></div></form></dialog>`;
  }
  function parseRef(prov, raw) {
    raw = String(raw || "").trim();
    if (prov === "youtube") { const m = /(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{6,20})/.exec(raw) || /^([\w-]{6,20})$/.exec(raw); return m ? m[1] : ""; }
    if (prov === "vimeo") { const m = /vimeo\.com\/(?:.*\/)?(\d{5,12})/.exec(raw) || /^(\d{5,12})$/.exec(raw); return m ? m[1] : ""; }
    return /^[\w\-./]{3,300}$/.test(raw) && !raw.includes("..") ? raw : "";
  }
  function lMsg(type, text) { const m = $("#lDlgMsg"); if (m) { m.className = "ql-msg is-" + type; m.textContent = text; m.hidden = false; } }
  const curProv = () => { const r = $('input[name="lProv"]:checked', root); return r ? r.value : "youtube"; };
  function lPreview() {
    const box = $("#lPrev"); if (!box) return; const prov = curProv();
    if (prov === "storage") { box.innerHTML = ""; return; }
    const ref = parseRef(prov, $("#lRef").value);
    box.innerHTML = ref ? `<div class="ql-embed"><iframe src="${prov === "youtube" ? "https://www.youtube-nocookie.com/embed/" + ref : "https://player.vimeo.com/video/" + ref}" title="Xem trước video" allow="encrypted-media; picture-in-picture; fullscreen" loading="lazy"></iframe></div>` : ($("#lRef").value.trim() ? `<p class="mb-fine">Chưa nhận ra ${prov === "youtube" ? "mã YouTube" : "số Vimeo"} trong đường dẫn này.</p>` : "");
  }
  async function openLesson(id, lv) {
    lMedia = null; lEdit = id || { lv };
    if (id) { const r = await sb.from("supreme_lesson_media").select("provider,ref").eq("lesson_id", id).maybeSingle(); lMedia = r && !r.error ? r.data : null; }
    paint();
    const d = $("#lDlg"); if (d && d.showModal) d.showModal(); else if (d) d.setAttribute("open", "");
    lPreview(); const t = $("#lTitle"); if (t) t.focus();
  }
  function closeLesson() { const d = $("#lDlg"); if (d && d.close) d.close(); lEdit = null; lMedia = null; }
  function onFileVid() {
    const f = $("#lFile").files[0]; if (!f) return;
    if (!/^video\//.test(f.type)) return lMsg("err", "Tệp phải là video (MP4 hoặc WebM).");
    if (f.size > 50 * 1024 * 1024) lMsg("warn", `Tệp nặng ${(f.size / 1048576).toFixed(0)} MB. Gói Supabase miễn phí thường chặn tệp trên 50 MB; nếu tải lỗi, hãy nén video hoặc dùng YouTube "Không công khai".`);
    if (!$("#lTitle").value.trim()) $("#lTitle").value = f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim().slice(0, 160);
    try { const v = document.createElement("video"), u = URL.createObjectURL(f); v.preload = "metadata"; v.onloadedmetadata = () => { if (isFinite(v.duration) && v.duration > 0) $("#lMin").value = Math.max(1, Math.round(v.duration / 60)); URL.revokeObjectURL(u); }; v.src = u; } catch (e) { }
  }
  async function onLesson(e) {
    e.preventDefault(); if (busy) return;
    const old = (lessons || []).find(x => x.id === lEdit), add = !old;
    const prov = curProv(), title = $("#lTitle").value.trim(), lv = Number($("#lLv").value), pos = Number($("#lPos").value), min = Number($("#lMin").value || 0), exp = Number($("#lExp").value);
    const file = prov === "storage" ? $("#lFile").files[0] : null;
    let ref = prov === "storage" ? (file ? "" : (lMedia && lMedia.provider === "storage" ? lMedia.ref : "")) : parseRef(prov, $("#lRef").value);
    if (title.length < 3) return lMsg("err", "Tiêu đề phải từ 3 ký tự.");
    if (prov !== "storage" && !ref) return lMsg("err", prov === "youtube" ? "Chưa nhận ra mã YouTube. Hãy dán đường dẫn dạng https://youtu.be/xxxx." : "Chưa nhận ra số Vimeo. Hãy dán đường dẫn dạng https://vimeo.com/123456789.");
    if (prov === "storage" && !file && !ref) return lMsg("err", "Hãy chọn tệp video để tải lên.");
    if (file && !/^video\//.test(file.type)) return lMsg("err", "Tệp phải là video (MP4 hoặc WebM).");
    if (!Number.isInteger(lv) || lv < 1 || lv > 20 || !Number.isInteger(pos) || pos < 0) return lMsg("err", "Level từ 1 đến 20 và thứ tự là số nguyên không âm.");
    if (!Number.isInteger(exp) || exp < 0 || exp > 1000) return lMsg("err", "EXP là số nguyên từ 0 đến 1000.");
    busy = true; const btn = $("#lGo"); btn.disabled = true; btn.textContent = file ? "Đang tải video…" : "Đang lưu…";
    const fail = t => { busy = false; btn.disabled = false; btn.textContent = add ? "Đăng bài" : "Lưu thay đổi"; const p = $("#lProg"); if (p) p.hidden = true; lMsg("err", t); };
    if (file) {
      const p = $("#lProg"); if (p) p.hidden = false;
      const ext = (file.name.match(/\.(mp4|webm|mov|m4v)$/i) || [, "mp4"])[1].toLowerCase();
      const path = `lessons/${Date.now().toString(36)}-${slug(title)}.${ext}`;
      const up = await sb.storage.from("supreme-videos").upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) return fail("Không tải được video lên: " + up.error.message + (/size|large|413/i.test(up.error.message) ? " (tệp vượt giới hạn dung lượng của gói Supabase)" : ""));
      ref = path;
    }
    const fields = { level: lv, pos, title, summary: $("#lSum").value.trim(), duration_s: Math.max(0, Math.min(36000, Math.round(min * 60))), free: $("#lFree").checked, exp, published: $("#lPub").checked };
    let id = old && old.id;
    if (add) {
      const r = await sb.from("supreme_lessons").insert(fields).select("id").single();
      if (r.error || !r.data) return fail("Không thêm được bài: " + (r.error ? r.error.message : ""));
      id = r.data.id;
    } else {
      const r = await sb.from("supreme_lessons").update(fields).eq("id", id);
      if (r.error) return fail("Không lưu được bài: " + r.error.message);
    }
    const m = await sb.from("supreme_lesson_media").upsert({ lesson_id: id, provider: prov, ref }, { onConflict: "lesson_id" });
    if (m.error) { if (add) await sb.from("supreme_lessons").delete().eq("id", id); return fail("Không lưu được video: " + m.error.message); }
    if (!add && lMedia && lMedia.provider === "storage" && lMedia.ref && lMedia.ref !== ref) await sb.storage.from("supreme-videos").remove([lMedia.ref]);
    busy = false; closeLesson();
    msg = { type: "ok", text: add ? `Đã đăng bài "${title}".` : `Đã lưu bài "${title}".` }; await load();
  }
  async function lMove(id, d) {
    if (busy) return; const l = (lessons || []).find(x => x.id === id); if (!l) return;
    const all = lessons.filter(x => x.level === l.level), i = all.indexOf(l), j = i + d; if (j < 0 || j >= all.length) return;
    [all[i], all[j]] = [all[j], all[i]];
    busy = true;
    const ch = all.map((x, k) => ({ x, pos: k + 1 })).filter(o => o.x.pos !== o.pos);
    const rs = await Promise.all(ch.map(o => sb.from("supreme_lessons").update({ pos: o.pos }).eq("id", o.x.id)));
    busy = false; const er = rs.find(r => r.error); if (er) return note("err", er.error.message);
    msg = { type: "ok", text: "Đã đổi thứ tự bài." }; await load();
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
  async function onVideo(e) {
    e.preventDefault(); if (busy) return; const v = $("#vUrl").value.trim();
    if (v && !/^https:\/\/[^\s"'<>]{4,290}$/i.test(v)) return note("err", "Link video riêng tư phải bắt đầu bằng https://");
    busy = true; const r = await sb.from("supreme_settings").upsert({ key: "video_url", value: v }, { onConflict: "key" }); busy = false;
    if (r.error) return note("err", "Không lưu được: " + r.error.message);
    msg = { type: "ok", text: v ? "Đã lưu link video riêng tư." : "Đã xóa link video riêng tư." }; await load();
  }
  async function lDel(id) {
    const l = (lessons || []).find(x => x.id === id); if (!l || !confirm(`Xóa bài "${l.title}"? Tiến độ học của thành viên ở bài này cũng bị xóa. Không hoàn tác được.`)) return;
    const md = await sb.from("supreme_lesson_media").select("provider,ref").eq("lesson_id", id).maybeSingle();
    const r = await sb.from("supreme_lessons").delete().eq("id", id); if (r.error) return note("err", r.error.message);
    if (md && md.data && md.data.provider === "storage") await sb.storage.from("supreme-videos").remove([md.data.ref]);
    msg = { type: "ok", text: "Đã xóa bài." }; await load();
  }
  async function vDefault(code) {   // đặt/bỏ mã mặc định (SQL v37); máy chủ kiểm tra quyền quản trị
    if (busy) return; busy = true;
    const r = await sb.rpc("voucher_set_default", { p_code: code || "" }); busy = false;
    if (r.error) return note("err", /voucher_set_default/.test(r.error.message || "") ? "Chưa có hàm voucher_set_default: hãy chạy sql/schema-v37-voucher-mac-dinh.sql." : r.error.message);
    msg = { type: "ok", text: code ? `Đã đặt ${code} làm mã mặc định.` : "Đã bỏ mã mặc định. Trang web sẽ không tự gắn mã nào." }; await load();
  }
  async function vToggle(code) {
    const v = (vouchers || []).find(x => x.code === code); if (!v) return;
    const r = await sb.from("vouchers").update({ active: !v.active }).eq("code", code);
    if (r.error) return note("err", r.error.message);
    msg = { type: "ok", text: `${v.active ? "Đã tắt" : "Đã bật"} mã ${code}.` }; await load();
  }
  function vOrders() {
    const list = orders.filter(o => oFilter === "all" || o.status === oFilter);
    const rows = list.map(o => `<tr><td>${esc(o.order_code)}</td><td>${esc(o.email || "")}</td><td>${esc(o.item)}</td><td>${esc(money(o.amount, o.currency))}</td><td><span class="ql-st st-${esc(o.status)}">${esc(STATUS[o.status] || o.status)}</span></td><td>${esc(dt(o.created_at))}</td><td>${esc(dt(o.paid_at))}</td></tr>`).join("");
    return `<h2 class="mb-h2 sr-only">Đơn hàng</h2><div class="ql-bar"><select id="oF" aria-label="Lọc theo trạng thái đơn"><option value="all">Tất cả trạng thái</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${oFilter === k ? " selected" : ""}>${esc(v)}</option>`).join("")}</select><button type="button" class="btn btn-ghost" id="oCsv">Tải CSV</button></div>
      ${list.length ? `<div class="ql-tw" tabindex="0" role="region" aria-label="Bảng dữ liệu"><table class="ql-t"><thead><tr><th>Mã đơn</th><th>Email</th><th>Mua</th><th>Số tiền</th><th>Trạng thái</th><th>Tạo lúc</th><th>Trả lúc</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="mb-empty">Không có đơn.</p>`}<p class="mb-fine">Hiển thị tối đa 200 đơn gần nhất.</p>`;
  }
  function dialogHtml() {
    const p = products.find(x => x.id === editId) || {};
    const add = !editId;
    return `<dialog id="qlDlg" class="ql-dlg"><form id="qlForm" class="ql-form" novalidate method="dialog">
      <h2 class="mb-h2">${add ? "Thêm tài liệu mới" : "Sửa tài liệu"}</h2>
      <label>${add ? "Tệp PDF hoặc tài liệu web (.json)" : "Thay tệp PDF / tài liệu web .json (để trống nếu giữ nguyên)"}<input type="file" id="qlFile" accept="application/pdf,application/json,.json"${add ? " required" : ""}></label>
      <label>Tên tiếng Việt<input type="text" id="qlTv" maxlength="120" required value="${esc(p.title_vi || "")}"></label>
      <label>Tên tiếng Anh<input type="text" id="qlTe" maxlength="120" value="${esc(p.title_en || "")}"></label>
      <label>Mô tả tiếng Việt<textarea id="qlDv" rows="2" maxlength="300">${esc(p.desc_vi || "")}</textarea></label>
      <label>Mô tả tiếng Anh<textarea id="qlDe" rows="2" maxlength="300">${esc(p.desc_en || "")}</textarea></label>
      <div class="ql-two"><label>Giá (VND)<input type="number" id="qlPrice" min="1000" step="1000" inputmode="numeric" required value="${esc(p.price_vnd || "")}"></label><label>Giá USD (khách tiếng Anh, tùy chọn)<input type="number" id="qlUsd" min="1" step="1" inputmode="numeric" value="${esc(p.price_usd || "")}"></label></div>
      <label>Số trang<input type="number" id="qlPages" min="1" placeholder="tự đếm khi chọn tệp" value="${esc(p.pages || "")}"></label>
      <div class="ql-two"><label>Nhóm<select id="qlCat">${opt(CATS, p.category)}</select></label><label>Cấp độ<select id="qlLvl">${opt(LEVELS, p.level)}</select></label></div>
      ${hasTierCol() ? `<label>Cấp truy cập (tài liệu cấp cao)<select id="qlMin">${opt([["", "Tất cả các gói"], ["m6", "Gold trở lên (gói 3 năm và trọn đời)"], ["y1", "Chỉ Diamond (gói trọn đời)"]], p.min_tier || "")}</select><small>Máy chủ kiểm soát: gói thấp hơn không đọc được tệp, kể cả khi biết đường dẫn. Người mua lẻ vẫn đọc được tài liệu họ đã mua.</small></label>` : `<p class="mb-fine">Chạy supabase/schema-v15-tiered-docs.sql để đặt cấp truy cập cho tài liệu.</p>`}
      <label>Thứ tự hiển thị (nhỏ hơn hiện trước)<input type="number" id="qlSort" step="1" value="${esc(add ? products.length + 1 : p.sort)}"></label>
      <label class="ql-chk"><input type="checkbox" id="qlActive"${add || p.active ? " checked" : ""}> Đang bán (bỏ chọn để ẩn khỏi kho)</label>
      <p id="qlDlgMsg" class="ql-msg" hidden role="alert"></p>
      <div class="ql-dact"><button type="button" class="btn btn-ghost" id="qlCancel">Hủy</button><button type="submit" class="btn btn-primary btn-lg" id="qlGo">${add ? "Tải lên và tạo" : "Lưu thay đổi"}</button></div></form></dialog>`;
  }

  /* ---------- Video YouTube riêng tư: danh mục + đối chiếu email (SQL v63) ---------- */
  const yt = { loaded: false, busy: false, noSql: false, err: "", vids: [], rec: null, edit: null, mode: "replace", text: "", fname: "", imp: null, note: null };
  const YT_URL = /^https:\/\/([a-z0-9-]+\.)?(youtube\.com|youtu\.be)(\/[^\s"'<>]*)?$/i;
  const ytEmails = txt => { const seen = new Set(), out = []; const m = String(txt || "").replace(/^\uFEFF/, "").match(/[a-z0-9][a-z0-9._%+'-]*@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi) || []; m.forEach(x => { x = x.toLowerCase().replace(/[.'-]+$/, ""); if (x.length <= 254 && !seen.has(x)) { seen.add(x); out.push(x); } }); return out; };
  window.WC_YT = { extract: ytEmails };
  const ytErr = e => { const m = String((e && (e.code || "") + " " + (e && e.message || e)) || ""); if (/PGRST202|42883|Could not find|does not exist|schema cache/i.test(m)) { yt.noSql = true; return "Chưa chạy SQL v63: hãy chạy schema-v63-video-youtube-rieng-tu.sql trong Supabase SQL Editor rồi tải lại trang."; }
    if (/forbidden/.test(m)) return "Tài khoản này không có quyền quản trị."; if (/bad_url/.test(m)) return "Link phải là https và thuộc youtube.com hoặc youtu.be."; if (/bad_title/.test(m)) return "Hãy nhập tiêu đề tiếng Việt."; if (/too_many/.test(m)) return "Tối đa 2000 email mỗi lần nhập."; if (/empty_list/.test(m)) return "Danh sách không có email hợp lệ nào, nên chưa thay đổi gì. Hãy kiểm tra lại tệp hoặc nội dung đã dán."; return String(e && e.message || e); };
  async function ytLoad() {
    yt.busy = true; yt.err = "";
    const [v, r] = await Promise.all([sb.rpc("yt_admin_videos"), sb.rpc("yt_admin_reconcile")]);
    yt.busy = false; yt.loaded = true; yt.noSql = false;
    if (v.error) yt.err = ytErr(v.error); else yt.vids = Array.isArray(v.data) ? v.data : [];
    if (!v.error && r.error) yt.err = ytErr(r.error);
    yt.rec = !r.error && r.data && typeof r.data === "object" ? r.data : null;
    paint();
  }
  const ytLink = u => (YT_URL.test(String(u || "")) ? String(u) : "");
  function ytRecGroup(cls, title, hint, rows, cols) {
    return `<section class="yt-g ${cls}"><header><h3>${esc(title)} <b>${rows.length}</b></h3><p>${esc(hint)}</p></header>${rows.length ? `<ul>${rows.map(x => `<li><span class="yt-em">${esc(x.email)}</span>${cols ? `<small>${esc(x.plan || "")}${x.lifetime ? " · trọn đời" : x.expires_at ? " · đến " + esc(dday(x.expires_at)) : ""}</small>` : ""}</li>`).join("")}</ul>` : `<p class="yt-none">Không có.</p>`}</section>`;
  }
  function vYt() {
    if (yt.noSql) return `<p class="ql-msg is-warn">${esc(yt.err)}</p>`;
    const e = yt.edit || {}, rc = yt.rec, em = ytEmails(yt.text), lim = rc ? +rc.limit || 50 : 50;
    const vids = yt.vids.map(x => { const ok = ytLink(x.youtube_url); return `<tr${x.active ? "" : ` class="is-off"`}><td><b>${esc(x.title_vi)}</b>${x.title_en ? `<br><small>${esc(x.title_en)}</small>` : ""}</td><td>${esc(x.session_date || "")}</td><td>${esc(x.group_tag || "")}</td><td>${ok ? `<a href="${esc(ok)}" target="_blank" rel="noopener noreferrer">Mở ↗</a>` : "Link lỗi"}</td><td><span class="ql-st ${x.active ? "st-PAID" : "st-PENDING"}">${x.active ? "Đang hiện" : "Ẩn"}</span></td><td class="yt-act"><button type="button" class="btn btn-ghost btn-sm" data-ytedit="${esc(x.id)}"${yt.busy ? " disabled" : ""}>Sửa</button><button type="button" class="btn btn-ghost btn-sm" data-yttog="${esc(x.id)}"${yt.busy ? " disabled" : ""}>${x.active ? "Ẩn" : "Hiện"}</button><button type="button" class="btn btn-ghost btn-sm ql-danger" data-ytdel="${esc(x.id)}"${yt.busy ? " disabled" : ""}>Xóa</button></td></tr>`; }).join("");
    let recHtml = `<p class="mb-empty">Chưa có dữ liệu đối chiếu. Dán danh sách email hoặc chọn tệp rồi bấm "Nhập và đối chiếu".</p>`;
    if (rc) {
      const ok = rc.ok || [], miss = rc.missing || [], ex = rc.extra_expired || [], un = rc.extra_unknown || [], total = +rc.yt_total || 0, after = ok.length + miss.length;
      const warn = total > lim ? `<p class="ql-msg is-err" role="alert">Danh sách YouTube đang có ${total} email, vượt giới hạn khoảng ${lim} người xem của một video riêng tư. Hãy gỡ bớt người hết hạn hoặc không khớp.</p>` : after > lim ? `<p class="ql-msg is-err" role="alert">Sau khi thêm ${miss.length} người còn thiếu sẽ có ${after} người xem, vượt giới hạn khoảng ${lim}. Cần chia nhóm sang video khác.</p>` : after >= lim - 5 ? `<p class="ql-msg is-warn" role="status">Sắp chạm giới hạn: ${after}/${lim} người xem sau khi thêm đủ.</p>` : "";
      recHtml = `<div class="ql-cards ql-cards-sm"><div class="ql-card"><b>${total}/${lim}</b><span>Email trên YouTube</span></div><div class="ql-card"><b>${rc.active_total != null ? esc(rc.active_total) : ok.length + miss.length}</b><span>Thành viên Supreme còn hạn</span></div><div class="ql-card yt-c-ok"><b>${ok.length}</b><span>Đã có quyền</span></div><div class="ql-card yt-c-add"><b>${miss.length}</b><span>Cần thêm</span></div><div class="ql-card yt-c-rm"><b>${ex.length + un.length}</b><span>Cần gỡ / xem lại</span></div></div>${warn}
        <div class="ql-qa"><button type="button" class="btn btn-primary" id="ytCopy"${miss.length ? "" : " disabled"}>Sao chép danh sách email cần thêm (${miss.length})</button><button type="button" class="btn btn-ghost" id="ytCsv">Tải báo cáo CSV</button></div>
        <div class="yt-gs">${ytRecGroup("is-add", "Cần thêm vào YouTube", "Thành viên còn hạn nhưng email chưa có trong danh sách. Vào YouTube Studio > video > Chia sẻ riêng tư, dán các email này.", miss, true)}${ytRecGroup("is-ok", "Đã có quyền xem", "Email đã có trên YouTube và gói Supreme còn hạn.", ok, true)}${ytRecGroup("is-rm", "Cần gỡ khỏi YouTube: đã hết hạn", "Email thuộc thành viên đã hết hạn Supreme.", ex, true)}${ytRecGroup("is-rm", "Cần gỡ hoặc xem lại: không khớp thành viên nào", "Email có trên YouTube nhưng không khớp tài khoản Supreme nào (có thể học viên dùng Gmail khác để đăng nhập).", un, false)}</div>`;
    }
    return `${yt.err ? `<p class="ql-msg is-err">${esc(yt.err)}</p>` : ""}${yt.note ? `<p class="ql-msg is-${yt.note.type}" role="status">${esc(yt.note.text)}</p>` : ""}
      <section class="yt-sec"><h2 class="mb-h2">Video học nhóm</h2><p class="mb-fine">Tải video lên YouTube chế độ "Riêng tư", rồi dán link vào đây. Website chỉ lưu link và hiện nút "Mở trên YouTube" cho thành viên Supreme, không nhúng và không phát video.</p>
        <form class="ql-form yt-form" id="ytForm" novalidate><input type="hidden" name="id" value="${esc(e.id || "")}">
          <label>Tiêu đề (tiếng Việt)<input name="title_vi" maxlength="200" value="${esc(e.title_vi || "")}" placeholder="Buổi học nhóm: quản trị danh mục"></label>
          <label>Title (English, tùy chọn)<input name="title_en" maxlength="200" value="${esc(e.title_en || "")}"></label>
          <label>Link YouTube (https)<input name="youtube_url" maxlength="300" value="${esc(e.youtube_url || "")}" placeholder="https://youtu.be/..."></label>
          <label>Ngày buổi học<input type="date" name="session_date" value="${esc(e.session_date || "")}"></label>
          <label>Nhóm<input name="group_tag" maxlength="80" value="${esc(e.group_tag || "")}" placeholder="Nhóm tháng 12"></label>
          <label>Thứ tự<input type="number" name="sort" step="1" value="${esc(e.sort == null ? 0 : e.sort)}"></label>
          <label class="ql-chk"><input type="checkbox" name="active"${e.active === false ? "" : " checked"}> Đang hiện cho thành viên</label>
          <div class="ql-dact"><button type="submit" class="btn btn-primary"${yt.busy ? " disabled" : ""}>${e.id ? "Lưu thay đổi" : "+ Thêm video"}</button>${e.id ? `<button type="button" class="btn btn-ghost" id="ytCancel">Hủy sửa</button>` : ""}</div></form>
        ${yt.vids.length ? `<div class="ql-tw" tabindex="0" role="region" aria-label="Danh mục video"><table class="ql-t yt-t"><thead><tr><th>Tiêu đề</th><th>Ngày</th><th>Nhóm</th><th>Link</th><th>Trạng thái</th><th></th></tr></thead><tbody>${vids}</tbody></table></div>` : `<p class="mb-empty">${yt.loaded ? "Chưa có video nào." : "Đang tải…"}</p>`}</section>
      <section class="yt-sec"><h2 class="mb-h2">Đối chiếu với YouTube</h2><p class="mb-fine">Gửi danh sách email Sếp đã thêm trong YouTube Studio (tệp .csv, .txt, .tsv hoặc dán trực tiếp). Hệ thống tự tìm các địa chỉ email, bỏ trùng, đổi chữ thường và so với thành viên Supreme còn hạn.</p>
        <div class="ql-form yt-imp"><label>Chọn tệp<input type="file" id="ytFile" accept=".csv,.txt,.tsv,text/csv,text/plain"></label>${yt.fname ? `<p class="mb-fine">Đã đọc tệp: ${esc(yt.fname)}</p>` : ""}
          <label>Hoặc dán danh sách email<textarea id="ytText" rows="5" placeholder="a@gmail.com; b@gmail.com&#10;c@gmail.com">${esc(yt.text)}</textarea></label>
          <fieldset class="yt-mode"><legend>Cách nhập</legend><label><input type="radio" name="ytMode" value="replace"${yt.mode === "replace" ? " checked" : ""}> Thay toàn bộ danh sách hiện có</label><label><input type="radio" name="ytMode" value="merge"${yt.mode === "merge" ? " checked" : ""}> Gộp thêm vào danh sách hiện có</label></fieldset>
          <p class="yt-prev" id="ytPrev" role="status"><b>${em.length}</b> email hợp lệ${em.length ? ` (đã bỏ trùng)${em.length > 2000 ? " · vượt 2000, hãy chia nhỏ" : ""}` : ""}</p>
          <div class="ql-dact"><button type="button" class="btn btn-primary" id="ytGo"${em.length && em.length <= 2000 && !yt.busy ? "" : " disabled"}>Nhập và đối chiếu</button><button type="button" class="btn btn-ghost" id="ytRecOnly"${yt.busy ? " disabled" : ""}>Chỉ đối chiếu lại</button></div></div>
        ${yt.imp ? `<p class="ql-msg is-ok">Đã nhập ${esc(yt.imp.valid)} email hợp lệ${yt.imp.invalid ? `, bỏ ${esc(yt.imp.invalid)} dòng không hợp lệ` : ""}. Tổng danh sách YouTube: ${esc(yt.imp.total)}.</p>` : ""}
        ${recHtml}</section>`;
  }
  const ytSay = (type, text) => { yt.note = { type, text }; paint(); };
  async function ytCall(fn) { if (yt.busy) return; yt.busy = true; yt.err = ""; paint(); try { await fn(); } catch (e) { yt.err = ytErr(e); } yt.busy = false; yt.loaded = false; await ytLoad(); }
  function ytCopy(txt, n) {
    const done = () => ytSay("ok", `Đã sao chép ${n} email. Dán vào ô "Mời người xem" trong YouTube Studio.`);
    const fb = () => { const t = document.createElement("textarea"); t.value = txt; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (x) { } t.remove(); ok ? done() : ytSay("warn", "Trình duyệt không cho sao chép tự động. Hãy chọn và sao chép thủ công: " + txt.slice(0, 400)); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fb); else fb();
  }
  function ytCsv() {
    const rc = yt.rec; if (!rc) return; const q = v => { v = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };   // chống chèn công thức khi mở bằng Excel
    const rows = [["nhom", "email", "goi", "het_han"]];
    [["da_co_quyen", rc.ok], ["can_them", rc.missing], ["go_het_han", rc.extra_expired], ["go_khong_khop", rc.extra_unknown]].forEach(([g, a]) => (a || []).forEach(x => rows.push([g, x.email, x.plan || "", x.lifetime ? "tron_doi" : x.expires_at ? String(x.expires_at).slice(0, 10) : ""])));
    const blob = new Blob(["\uFEFF" + rows.map(r => r.map(q).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "doi-chieu-youtube-" + new Date().toISOString().slice(0, 10) + ".csv"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function ytBind(on) {
    if (tab !== "yt") return;
    on("#ytForm", "submit", e => { e.preventDefault(); const f = e.currentTarget, v = f.title_vi.value.trim(), u = f.youtube_url.value.trim();
      if (!v) return note("err", "Hãy nhập tiêu đề tiếng Việt."); if (!YT_URL.test(u) || u.length > 300) return note("err", "Link phải là https và thuộc youtube.com hoặc youtu.be.");
      const p = { id: f.id.value || null, title_vi: v, title_en: f.title_en.value.trim(), youtube_url: u, session_date: f.session_date.value || null, group_tag: f.group_tag.value.trim(), sort: Math.max(-100000, Math.min(100000, Math.trunc(Number(f.sort.value) || 0))), active: f.active.checked };
      ytCall(async () => { const r = await sb.rpc("yt_admin_save_video", { p }); if (r.error) throw r.error; yt.edit = null; yt.note = { type: "ok", text: p.id ? "Đã lưu video." : "Đã thêm video." }; }); });
    on("[data-ytedit]", "click", e => { yt.edit = yt.vids.find(x => String(x.id) === e.currentTarget.dataset.ytedit) || null; yt.note = null; paint(); const f = $("#ytForm", root); if (f) f.scrollIntoView({ block: "center" }); });
    on("#ytCancel", "click", () => { yt.edit = null; paint(); });
    on("[data-yttog]", "click", e => { const x = yt.vids.find(v => String(v.id) === e.currentTarget.dataset.yttog); if (!x) return; ytCall(async () => { const r = await sb.rpc("yt_admin_save_video", { p: Object.assign({}, x, { active: !x.active }) }); if (r.error) throw r.error; }); });
    on("[data-ytdel]", "click", e => { const x = yt.vids.find(v => String(v.id) === e.currentTarget.dataset.ytdel); if (!x || !confirm(`Xóa video "${x.title_vi}" khỏi danh mục? Video trên YouTube không bị ảnh hưởng.`)) return; ytCall(async () => { const r = await sb.rpc("yt_admin_delete_video", { p_id: x.id }); if (r.error) throw r.error; yt.note = { type: "ok", text: "Đã xóa video khỏi danh mục." }; }); });
    on("#ytFile", "change", e => { const f = e.target.files && e.target.files[0]; if (!f) return; if (f.size > 2e6) return note("err", "Tệp quá lớn (tối đa 2 MB)."); const rd = new FileReader(); rd.onload = () => { yt.text = String(rd.result || ""); yt.fname = f.name; yt.imp = null; paint(); }; rd.onerror = () => note("err", "Không đọc được tệp."); rd.readAsText(f); });
    on("#ytText", "input", e => { yt.text = e.target.value; yt.fname = ""; const n = ytEmails(yt.text).length, pv = $("#ytPrev", root), go = $("#ytGo", root); if (pv) pv.innerHTML = `<b>${n}</b> email hợp lệ${n ? " (đã bỏ trùng)" + (n > 2000 ? " · vượt 2000, hãy chia nhỏ" : "") : ""}`; if (go) go.disabled = !n || n > 2000; });
    on("[name=ytMode]", "change", e => { yt.mode = e.target.value; });
    on("#ytGo", "click", () => { const em = ytEmails(yt.text); if (!em.length || em.length > 2000) return;
      if (yt.mode === "replace" && !confirm(`Thay toàn bộ danh sách email YouTube hiện có bằng ${em.length} email này?`)) return;
      ytCall(async () => { const r = await sb.rpc("yt_admin_import", { p_emails: em, p_mode: yt.mode }); if (r.error) throw r.error; yt.imp = r.data || { valid: em.length, invalid: 0, total: em.length }; yt.note = null; }); });
    on("#ytRecOnly", "click", () => { yt.loaded = false; yt.note = null; ytLoad(); });
    on("#ytCopy", "click", () => { const l = ((yt.rec && yt.rec.missing) || []).map(x => x.email); if (l.length) ytCopy(l.join("\n"), l.length); });
    on("#ytCsv", "click", ytCsv);
  }

  function view() {
    if (!session) return `<div class="mb-box"><h1 class="mb-h2">Quản trị</h1><p>Đăng nhập bằng tài khoản Google quản trị để tiếp tục.</p><button type="button" class="btn btn-primary btn-lg" id="qlLogin">Đăng nhập bằng Google</button></div>`;
    if (!isAdmin) return `<div class="mb-box"><h1 class="mb-h2">Không có quyền</h1><p>Tài khoản <b>${esc(session.user.email)}</b> không phải quản trị viên.</p><button type="button" class="btn btn-ghost" id="qlOut">Đăng xuất</button></div>`;
    if (tab === "yt" && !yt.loaded && !yt.busy) ytLoad();
    if (tab === "growth" && !gr && !grErr && !grBusy) { grBusy = true; grLoad().then(() => { grBusy = false; paint(); }); }
    const body = { overview: vOverview, docs: vDocs, offer: vOffer, members: vMembers, orders: vOrders, vouchers: vVouchers, lessons: vLessons, partners: vPartners, growth: vGrowth, users: vUsers, qt: () => `<div id="qlQt" class="qk-root"></div>`, okx: vOkx, challenge: vChallenge, bk: () => `<div id="qlBk" class="bk${qlTheme === "dark" ? " bk-dark" : ""}"></div>`, yt: vYt }[tab]();
    const cur = TABS.find(t => t[0] === tab) || TABS[0];
    return `<div class="ql-shell"><aside class="ql-side"><div class="ql-head"><a class="ql-brand" href="account.html" title="Về khu tài khoản" aria-label="WISTONE: về khu tài khoản"><img src="img/logo-96.webp" alt="" width="22" height="34"><span><b>WISTONE</b><i>Quản trị</i><em class="ql-back" style="font-style:normal">← Khu tài khoản</em></span></a><button type="button" class="ql-theme" data-adtheme aria-label="Đổi giao diện tối/sáng" title="Đổi giao diện tối/sáng">◐</button></div>
        <nav class="ql-tabs" aria-label="Mục quản trị">${TABS.map(([k, l]) => `${GRP[k] ? `<p class="ql-grp">${GRP[k]}</p>` : ""}<button type="button" class="ql-tab${tab === k ? " on" : ""}" data-tab="${k}" aria-pressed="${tab === k}">${TICON[k] || ""}<span>${esc(l)}</span>${k === "lessons" && lessons ? `<em>${lessons.length}</em>` : ""}${badge(k) ? `<b class="ql-new" aria-label="${badge(k)} việc mới">${badge(k)}</b>` : ""}</button>`).join("")}</nav>
        <div class="ql-me"><span class="ql-av">${esc((session.user.email || "?")[0].toUpperCase())}</span><span class="ql-who">${adminName ? `<b>${esc(adminName)}</b><br>` : ""}${esc(session.user.email)}</span><button type="button" class="ql-out" id="qlOut" aria-label="Đăng xuất" title="Đăng xuất">${TICON.out}</button></div>
        <div class="ql-links"><a href="learn.html">Lớp học Supreme</a><a href="forum.html">Diễn đàn</a><a href="account.html">Khu thành viên</a></div></aside>
      <div class="ql-main"><header class="ql-mh"><span class="ql-k">BẢNG QUẢN TRỊ</span><h1>${esc(cur[1])}</h1><p>${esc(TDESC[cur[0]] || "")}</p></header>
      <p id="qlMsg" class="ql-msg${msg ? " is-" + msg.type : ""}" ${msg ? "" : "hidden"} role="status">${msg ? esc(msg.text) : ""}</p>
      <div class="ql-body">${body}</div></div></div>${dialogHtml()}`;
  }

  function paint() {
    const keep = document.activeElement && (document.activeElement.id === "dQ") ? document.activeElement.selectionStart : null;
    let html;
    try { html = view(); }
    catch (e) { console.error(e); if (tab !== "overview") { const bad = (TABS.find(t => t[0] === tab) || [, tab])[1]; tab = "overview"; msg = { type: "err", text: `Mục "${bad}" gặp lỗi hiển thị: ${e && e.message || e}. Chụp màn hình dòng này gửi kỹ thuật.` }; return paint(); }
      root.innerHTML = `<div class="mb-box"><p><b>Trang quản trị gặp lỗi hiển thị.</b></p><p class="mb-fine">${esc(e && e.message || e)}</p></div>`; return; }
    root.innerHTML = html;
    if (tab === "bk" && window.WC_BK && $("#qlBk", root)) window.WC_BK.mount($("#qlBk", root), sb, { admin: true }).start(session);
    if (tab === "qt" && window.WC_QT && $("#qlQt", root)) window.WC_QT.admin($("#qlQt", root), sb);
    { const at = $(".ql-tab.on", root), tb = at && at.parentNode; if (tb && tb.scrollWidth > tb.clientWidth) tb.scrollLeft = at.offsetLeft - tb.offsetLeft - 12; }
    const on = (sel, ev, fn) => $$(sel, root).forEach(e => e.addEventListener(ev, fn));
    on("#qlLogin", "click", () => sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: new URL(AUTH.redirectPath, location.href).href } }));
    on("#qlOut", "click", () => (window.WC && WC.logout ? WC.logout(sb) : sb.auth.signOut()));
    on("#grDays", "change", e => { grDays = +e.target.value || 30; gr = null; grErr = ""; paint(); });
    on("[data-tab]", "click", e => { tab = e.currentTarget.dataset.tab; msg = null; if (tab === "orders") markSeen("orders"); try { history.replaceState(null, "", "#" + tab); } catch (x) { } paint(); window.scrollTo(0, 0); });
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
    on("#qlFile", "change", onFile);
    on("#qlForm", "submit", onSave);
    on("#qlCancel", "click", () => { const d = $("#qlDlg"); if (d && d.close) d.close(); });
    on("#qlGrant", "submit", onGrant);
    on("#qlOffer", "submit", onOffer);
    on("#qlVch", "submit", onVoucher);
    on("#chForm", "submit", onChSave);
    on("#vKind", "change", e => { const f = e.currentTarget.value === "fixed"; $("#vFixed").hidden = !f; $("#vPlans").hidden = f; $("#vValW").hidden = f; });
    on("[data-vtoggle]", "click", e => vToggle(e.currentTarget.dataset.vtoggle));
    on("[data-vdef]", "click", e => vDefault(e.currentTarget.dataset.vdef));
    on("#qlLesson", "submit", onLesson);
    on("[data-lnew]", "click", e => openLesson(null, Number(e.currentTarget.dataset.lnew) || 1));
    on("[data-ledit]", "click", e => openLesson(Number(e.currentTarget.dataset.ledit)));
    on("[data-lmv]", "click", e => lMove(Number(e.currentTarget.dataset.lmv), Number(e.currentTarget.dataset.d)));
    on("#lCancel", "click", closeLesson); on("#lCancelX", "click", closeLesson);
    on("#lDlg", "close", () => { lEdit = null; lMedia = null; });
    on('input[name="lProv"]', "change", () => { const s = curProv() === "storage"; $(".ql-src-url").hidden = s; $(".ql-src-file").hidden = !s; lPreview(); });
    on("#lRef", "input", lPreview);
    on("#lFile", "change", onFileVid);
    on("#lQ", "input", e => { lQ = e.target.value; paint(); const q = $("#lQ"); if (q) { q.focus(); q.setSelectionRange(lQ.length, lQ.length); } });
    on("#lF", "change", e => { lLv = e.target.value; paint(); });
    on("[data-lpub]", "click", e => lToggle(Number(e.currentTarget.dataset.lpub)));
    on("#qlChat", "submit", onChat);
    on("#qlVideo", "submit", onVideo);
    ytBind(on);
    usBind(on);
    on("[data-lfree]", "click", e => lFree(Number(e.currentTarget.dataset.lfree)));
    on("[data-ldel]", "click", e => lDel(Number(e.currentTarget.dataset.ldel)));
    paWire(on);
    on("#okxSet", "submit", e => { e.preventDefault(); const f = e.currentTarget; okDo(async () => { let r = await sb.rpc("okx_admin_save", { p_open: f.open.checked, p_link: f.link.value, p_promo: f.promo.value, p_self: f.self.checked }); if (r.error && /PGRST202|Could not find/.test((r.error.code || "") + (r.error.message || "")) && !f.self.checked) r = await sb.rpc("okx_admin_save", { p_open: f.open.checked, p_link: f.link.value, p_promo: f.promo.value }); if (r.error && /PGRST202|Could not find/.test((r.error.code || "") + (r.error.message || ""))) r = await sb.rpc("okx_admin_save", { p_open: f.open.checked, p_link: f.link.value }); if (r.error) throw new Error(/bad_link/.test(r.error.message) ? "Link phải bắt đầu bằng https://…okx.com/" : /promo_long/.test(r.error.message) ? "Dòng ưu đãi tối đa 140 ký tự." : r.error.message); msg = { type: "ok", text: "Đã lưu cài đặt OKX." }; }); });
    on("[data-okgrant]", "click", e => { const id = e.currentTarget.dataset.okgrant; okDo(async () => { const r = await sb.rpc("okx_admin_set", { p_user: id, p_grant: true, p_note: "Duyệt tay" }); if (r.error) throw new Error(r.error.message); msg = { type: "ok", text: "Đã duyệt và mở tài liệu." }; }); });
    on("[data-okrev]", "click", e => { const id = e.currentTarget.dataset.okrev; okDo(async () => { const r = await sb.rpc("okx_admin_set", { p_user: id, p_grant: false, p_note: "Thu hồi" }); if (r.error) throw new Error(r.error.message); msg = { type: "ok", text: "Đã thu hồi quyền xem tài liệu." }; }); });
    on("#okxManual", "submit", e => { e.preventDefault(); const f = e.currentTarget, em = f.email.value.trim().toLowerCase(); okDo(async () => { const r = await sb.rpc("okx_admin_grant_email", { p_email: em, p_note: f.note.value.trim() || "Duyệt tay" }); if (r.error) throw new Error(r.error.message); if (r.data !== true) throw new Error("Không tìm thấy email này trong danh sách tài khoản."); msg = { type: "ok", text: "Đã duyệt và mở tài liệu cho " + em + "." }; }); });
    if (keep != null) { const q = $("#dQ"); if (q) q.setSelectionRange(keep, keep); }
  }

  function openDlg(id) {
    editId = id; paint();
    const d = $("#qlDlg"); if (d && d.showModal) d.showModal(); else if (d) d.setAttribute("open", "");
  }
  function dlgMsg(type, text) { const m = $("#qlDlgMsg"); if (m) { m.className = "ql-msg is-" + type; m.textContent = text; m.hidden = false; } }

  /* Tài liệu web (Premium Files): tệp .json do WISTONE dựng sẵn, đọc bằng pf-reader.js thay cho trình xem PDF */
  const isJsonFile = f => !!f && (/\.json$/i.test(f.name) || f.type === "application/json");
  async function readWdoc(file) {
    let d; try { d = JSON.parse(await file.text()); } catch (e) { throw new Error("Tệp JSON không đọc được."); }
    if (!d || d.kind !== "wdoc" || !Array.isArray(d.parts)) throw new Error("Tệp JSON không phải tài liệu web WISTONE (thiếu kind: wdoc).");
    return d;
  }
  async function onFile() {
    const file = $("#qlFile").files[0]; if (!file) return;
    if (isJsonFile(file)) {
      try {
        const d = await readWdoc(file);
        if (!$("#qlTv").value) $("#qlTv").value = d.title || "";
        $("#qlPages").value = d.parts.reduce((n, p) => n + (p.lessons || []).length, 0);
        if ($("#qlLvl") && d.level) $("#qlLvl").value = d.level;
        dlgMsg("ok", `Tài liệu web: ${d.parts.length} phần, ${$("#qlPages").value} bài học. Ô "Số trang" lưu số bài học.`);
      } catch (e) { dlgMsg("err", e.message); }
      return;
    }
    if (!$("#qlTv").value) $("#qlTv").value = file.name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ").trim();
    try {
      if (!pdfjs) { pdfjs = await import("./vendor/pdf.min.mjs"); pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", location.href).href; }
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      $("#qlPages").value = pdf.numPages;
    } catch (e) { dlgMsg("warn", "Không đọc được số trang, bạn có thể nhập tay."); }
  }

  async function load() {
    const { data: sess } = await sb.auth.getSession(); session = sess && sess.session;
    isAdmin = false;
    if (session) {
      const r = await sb.rpc("is_admin"); isAdmin = !!(r && r.data === true);
      if (isAdmin) {
        const [p, o, of, st, mb, cl, wl, vc, lsn, cfg, vcfg] = await Promise.all([
          sb.from("products").select("*").not("id", "in", "(plan-all,plan-forum)").order("sort", { ascending: true }),
          sb.from("orders").select("*").order("created_at", { ascending: false }).limit(200),
          sb.from("offer").select("*").eq("id", 1).maybeSingle(),
          sb.rpc("admin_stats"), sb.rpc("admin_members"), sb.rpc("offer_claimed"), sb.rpc("admin_waitlist"),
          sb.from("vouchers").select("*").order("created_at", { ascending: false }),
          sb.from("supreme_lessons").select("*").order("level").order("pos").order("id"),
          sb.from("supreme_settings").select("*").eq("key", "chat_url").maybeSingle(),
          sb.from("supreme_settings").select("*").eq("key", "video_url").maybeSingle(),
        ]);
        try { const pr = await sb.from("profiles").select("display_name").eq("user_id", session.user.id).maybeSingle(); adminName = "WISTONE"; } catch (e) { adminName = ""; }
        await Promise.all([paLoad(), chLoad(), okLoad()]);
        chatUrl = cfg && !cfg.error && cfg.data && cfg.data.value || "";
        videoUrl = vcfg && !vcfg.error && vcfg.data && vcfg.data.value || "";
        lessons = lsn && !lsn.error && Array.isArray(lsn.data) ? lsn.data : null;
        vouchers = vc && !vc.error && Array.isArray(vc.data) ? vc.data : null;
        products = p.data || []; orders = o.data || []; offer = (of && of.data) || null;
        if (!seenAt("orders")) markSeen("orders");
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
    const file = $("#qlFile").files[0], tv = $("#qlTv").value.trim(), price = Number($("#qlPrice").value);
    if (add && !file) return dlgMsg("err", "Hãy chọn một tệp PDF hoặc tài liệu web (.json).");
    const isJson = isJsonFile(file);
    if (file && !isJson && file.type !== "application/pdf") return dlgMsg("err", "Tệp phải là PDF hoặc tài liệu web .json.");
    if (isJson) { try { await readWdoc(file); } catch (e2) { return dlgMsg("err", e2.message); } }
    const ext = isJson ? ".json" : ".pdf", ctype = isJson ? "application/json" : "application/pdf";
    if (!tv) return dlgMsg("err", "Hãy nhập tên tiếng Việt.");
    if (!Number.isInteger(price) || price < 1000) return dlgMsg("err", "Giá phải là số nguyên từ 1.000 đ trở lên.");
    busy = true; const btn = $("#qlGo"); btn.disabled = true; btn.textContent = "Đang xử lý…";
    const fields = { title_vi: tv, title_en: $("#qlTe").value.trim() || tv, desc_vi: $("#qlDv").value.trim() || null, desc_en: $("#qlDe").value.trim() || null, price_vnd: price, price_usd: Number($("#qlUsd").value) || null, pages: Number($("#qlPages").value) || null, category: $("#qlCat").value, level: $("#qlLvl").value, active: $("#qlActive").checked, sort: Number($("#qlSort").value) || 0 };
    if ($("#qlMin")) fields.min_tier = $("#qlMin").value || null;
    let id = old ? old.id : slug(tv), path = old ? old.file_path : null;
    try {
      if (add) {
        const taken = new Set(products.map(p => p.id)); for (let i = 2; taken.has(id); i++) id = slug(tv) + "-" + i;
        path = id + ext;
        const up = await sb.storage.from(AUTH.bucket).upload(path, file, { contentType: ctype, upsert: false });
        if (up.error) throw new Error("Tải tệp lên thất bại: " + up.error.message);
        const ins = await sb.from("products").insert({ id, file_path: path, ...fields });
        if (ins.error) { await sb.storage.from(AUTH.bucket).remove([path]); throw new Error("Tạo sản phẩm thất bại: " + ins.error.message); }
      } else {
        let oldPath = null;
        if (file) {   // thay tệp, giữ nguyên mã sản phẩm để khách đã mua vẫn xem được; đổi PDF <-> tài liệu web thì đổi đuôi tệp
          if (!path || !path.toLowerCase().endsWith(ext)) { oldPath = path; path = id + ext; fields.file_path = path; }
          const up = await sb.storage.from(AUTH.bucket).upload(path, file, { contentType: ctype, upsert: true });
          if (up.error) throw new Error("Thay tệp thất bại: " + up.error.message);
        }
        const upd = await sb.from("products").update(fields).eq("id", id);
        if (upd.error) throw new Error("Lưu thất bại: " + upd.error.message);
        if (oldPath && oldPath !== path) await sb.storage.from(AUTH.bucket).remove([oldPath]);
      }
      busy = false; const d = $("#qlDlg"); if (d && d.close) d.close(); editId = null;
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
  const loadReader = () => (window.WC && WC.pfReader) ? Promise.resolve() : new Promise((res, rej) => {
    if (!document.querySelector('link[href^="pf.css"]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "pf.css?v=20261208p"; document.head.appendChild(l); }
    const sc = document.createElement("script"); sc.src = "pf-reader.js?v=20261208p"; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc);
  });
  async function preview(id) {
    const p = products.find(x => x.id === id); if (!p) return;
    if (/\.json$/i.test(p.file_path || "")) {   // tài liệu web: mở ngay trong trang bằng trình đọc
      try {
        const r = await sb.storage.from(AUTH.bucket).createSignedUrl(p.file_path, 60);
        if (r.error || !r.data) throw new Error((r.error && r.error.message) || "no url");
        const [doc] = await Promise.all([fetch(r.data.signedUrl, { cache: "no-store" }).then(x => x.json()), loadReader()]);
        WC.pfReader.open({ doc, mark: "ADMIN · xem thử", lang: document.documentElement.lang === "en" ? "en" : "vi" });
      } catch (e) { note("err", "Không mở được tài liệu web: " + e.message); }
      return;
    }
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

  { const h = (location.hash || "").slice(1); if (TABS.some(t => t[0] === h)) tab = h; }
  window.addEventListener("hashchange", () => { const h = location.hash.slice(1); if (TABS.some(t => t[0] === h) && h !== tab) { tab = h; msg = null; paint(); } });
  sb.auth.onAuthStateChange(ev => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") load(); });
  root.innerHTML = `<div class="mb-box"><h1 class="mb-h2 sr-only">Quản trị</h1><p>Đang tải…</p></div>`;
  load().catch(e => { console.error(e); root.innerHTML = `<div class="mb-box"><p><b>Không tải được dữ liệu quản trị.</b> Hãy tải lại trang.</p><p class="mb-fine">${esc(e && e.message || e)}</p></div>`; });
})();
