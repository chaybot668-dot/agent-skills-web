/* Khu Quant Trading. Khách: hướng dẫn, tải tệp, gửi yêu cầu kích hoạt, nhắn admin. Admin (mục trong admin.html): nhập mã, trả lời, đăng tệp.
   Quyền do MÁY CHỦ quyết định (SQL v70); mã kích hoạt do Sếp tạo tay, web không tự tạo. */
(() => {
  "use strict";
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) { if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v != null && v !== false) e.setAttribute(k, v === true ? "" : v); } e.append(...kids.flat().filter(x => x != null && x !== false)); return e; };
  const when = s => new Date(s).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
  const WHY = { waiting: "Bạn đang có một yêu cầu chờ admin xử lý.", busy: "Bạn gửi quá nhiều lần hôm nay. Vui lòng thử lại sau.", invalid: "Thông tin chưa đúng. Kiểm tra lại rồi gửi.", no_access: "Tài khoản chưa có gói Quant Trading.", login: "Vui lòng đăng nhập lại." };
  const chat = (list, meAdmin) => el("div", { class: "qk-chat" }, list.length ? list.map(m => el("p", { class: "qk-msg" + (m.admin === meAdmin ? " is-me" : "") }, el("b", {}, m.admin ? "Admin" : "Khách"), " " + when(m.at), el("span", {}, m.body))) : el("p", { class: "qk-soft" }, "Chưa có tin nhắn."));
  const box = (title, ...kids) => el("section", { class: "mb-box qk-box" }, el("h2", { class: "mb-h2" }, title), ...kids);
  async function call(sb, fn, args) { const r = await sb.rpc(fn, args); if (r.error) throw r.error; if (r.data && r.data.ok === false && r.data.error) throw new Error(r.data.error); return r.data; }

  // Một biểu mẫu: khóa nút khi đang gửi, báo lỗi ngay dưới.
  function form(label, fields, send) {
    const note = el("p", { class: "qk-note", role: "status" }), btn = el("button", { type: "submit", class: "btn btn-primary" }, label);
    return el("form", { class: "qk-form", onsubmit: async ev => { ev.preventDefault(); btn.disabled = true; note.textContent = "";
      try { note.textContent = await send(ev.target) || ""; } catch (e) { note.textContent = WHY[e.message] || "Chưa gửi được. Vui lòng thử lại sau."; } btn.disabled = false; } }, fields, btn, note);
  }

  async function files(sb) {
    const r = await sb.storage.from("qt-files").list("", { sortBy: { column: "name", order: "asc" } });
    if (r.error) throw r.error;
    return (r.data || []).filter(f => f.id);
  }
  async function download(sb, name, note) {
    const r = await sb.storage.from("qt-files").createSignedUrl(name, 120, { download: true });
    if (r.error) { note.textContent = "Chưa tải được tệp. Vui lòng thử lại."; return; }
    location.href = r.data.signedUrl;
  }

  const GUIDE = () => [
    box("1. Cài đặt", el("ol", { class: "qk-ol" },
      el("li", {}, "Cài MetaTrader 5 và đăng nhập tài khoản DEMO kiểu hedging. Bản hiện tại không chạy trên tài khoản thật."),
      el("li", {}, "Tải tệp .ex5 ở mục Tải tệp bên dưới."),
      el("li", {}, "Trong MT5 chọn File, Open Data Folder, mở MQL5, Experts rồi chép tệp .ex5 vào. Khởi động lại MT5."),
      el("li", {}, "Vào Tools, Options, Expert Advisors: bật Allow algorithmic trading, bật Allow WebRequest và thêm địa chỉ:", el("code", { class: "qk-code" }, "https://dinhluong-capphep.blueinvest0046.workers.dev")))),
    box("2. Sử dụng", el("ol", { class: "qk-ol" },
      el("li", {}, "Gửi yêu cầu kích hoạt ở cuối trang và chờ admin trả mã."),
      el("li", {}, "Mở biểu đồ Nasdaq của sàn (ví dụ USTEC hoặc NAS100), kéo hệ thống từ Navigator vào biểu đồ."),
      el("li", {}, "Ở bảng Inputs: dán Mã kích hoạt, chọn cỡ tài khoản, Phương án, Giai đoạn, nhập đúng tên mã Nasdaq và giờ máy chủ của sàn."),
      el("li", {}, "Bật nút Algo Trading. Máy (hoặc VPS) và MT5 phải mở suốt phiên Mỹ."),
      el("li", {}, "Mỗi tài khoản chỉ gắn một bản. Mã gắn với một tài khoản và một sàn; muốn đổi tài khoản hãy nhắn admin TRƯỚC khi gắn, dùng sai nhiều lần mã sẽ bị khóa.")))];

  async function customer(root, sb) {
    const s = await sb.auth.getSession(), ss = s.data && s.data.session;
    if (!ss) { root.replaceChildren(box("Khu Quant Trading", el("p", {}, "Đăng nhập bằng tài khoản đã mua để xem hướng dẫn, tải tệp và nhắn admin."), el("button", { type: "button", class: "btn btn-primary", onclick: () => { if (window.WC && WC.setNext) WC.setNext("qt-khach.html"); location.href = "account.html"; } }, "Đăng nhập"))); return; }
    let me;
    try { me = await call(sb, "qt_my"); } catch (e) { root.replaceChildren(box("Khu Quant Trading", el("p", {}, "Khu này đang được mở. Vui lòng quay lại sau."))); return; }
    const reqs = el("div"), msgs = el("div");
    const paint = () => {
      reqs.replaceChildren(...me.requests.map(r => el("div", { class: "qk-req is-" + r.status }, el("p", {}, el("b", {}, r.status === "done" ? "Mã kích hoạt của bạn" : r.status === "rejected" ? "Yêu cầu chưa được chấp nhận" : "Đang chờ admin cấp mã"), " · MT5 " + r.login + " · " + when(r.at)),
        r.code ? el("p", {}, el("code", { class: "qk-code" }, r.code), el("button", { type: "button", class: "btn btn-sm btn-ghost", onclick: ev => { navigator.clipboard.writeText(r.code); ev.target.textContent = "Đã chép"; } }, "Chép mã")) : null, r.note ? el("p", { class: "qk-soft" }, r.note) : null)));
      msgs.replaceChildren(chat(me.messages, false));
    };
    const reload = async () => { me = await call(sb, "qt_my"); paint(); };
    const contact = box("Nhắn tin với admin", msgs, form("Gửi tin nhắn", el("textarea", { name: "body", rows: "3", maxlength: "1000", required: true, "aria-label": "Nội dung tin nhắn", placeholder: "Nhập nội dung cần hỗ trợ" }), async f => { await call(sb, "qt_send", { p_body: f.body.value }); f.reset(); await reload(); return "Đã gửi. Admin sẽ trả lời ngay tại đây."; }));
    const head = el("header", { class: "qk-head" }, el("h1", {}, "Khu Quant Trading"), el("p", { class: "qk-soft" }, me.ok ? "Gói của bạn: " + (me.plan || "Quản trị") : "Tài khoản này chưa có gói Quant Trading."));
    if (!me.ok) { root.replaceChildren(head, box("Chưa có gói", el("p", {}, "Hướng dẫn, tệp cài đặt và kích hoạt dành cho khách đã mua hoặc thành viên Supreme còn hạn."), el("a", { class: "btn btn-primary", href: "quant-trading.html#goi" }, "Xem gói Quant Trading")), contact); }
    else {
      const list = el("div"), note = el("p", { class: "qk-note", role: "status" });
      root.replaceChildren(head, ...GUIDE(),
        box("3. Tải tệp", list, note, el("p", { class: "qk-soft" }, "Tệp chỉ dành cho bạn. Không sao chép, chuyển giao hay dịch ngược; vi phạm sẽ bị khóa mã.")),
        box("4. Kích hoạt", el("p", {}, "Tải tệp xong, nhập số tài khoản MT5 demo rồi bấm nút. Admin cấp mã thủ công, mã sẽ hiện ngay tại đây."), reqs,
          form("Kích hoạt hệ thống giao dịch của bạn", [el("input", { name: "login", inputmode: "numeric", pattern: "[0-9]{3,15}", required: true, placeholder: "Số tài khoản MT5", "aria-label": "Số tài khoản MT5" }), el("input", { name: "broker", maxlength: "64", placeholder: "Tên sàn hoặc máy chủ", "aria-label": "Tên sàn hoặc máy chủ" })], async f => { await call(sb, "qt_activate", { p_login: f.login.value.trim(), p_broker: f.broker.value }); f.reset(); await reload(); return "Đã gửi yêu cầu cho admin."; })),
        contact);
      try { const fs = await files(sb); list.replaceChildren(...(fs.length ? fs.map(f => el("button", { type: "button", class: "btn btn-ghost qk-file", onclick: () => download(sb, f.name, note) }, "Tải " + f.name)) : [el("p", { class: "qk-soft" }, "Admin chưa đăng tệp. Nhắn admin ở mục bên dưới để nhận.")])); }
      catch (e) { note.textContent = "Chưa đọc được danh sách tệp."; }
    }
    paint();
    setInterval(() => { if (!document.hidden) reload().catch(() => { }); }, 30000);
  }

  async function admin(root, sb) {
    let rows, fs;
    try { rows = await call(sb, "qt_admin_list"); fs = await files(sb); }
    catch (e) { root.replaceChildren(box("Quant Trading", el("p", {}, "Chưa đọc được. Sếp chạy tệp schema-v70-khu-quant-trading.sql trong Supabase rồi tải lại trang."))); return; }
    const again = () => admin(root, sb), note = el("p", { class: "qk-note", role: "status" });
    const upload = form("Đăng tệp", el("input", { type: "file", name: "f", accept: ".ex5,.set,.pdf", required: true, "aria-label": "Chọn tệp" }), async f => {
      const file = f.f.files[0];
      if (!/\.(ex5|set|pdf)$/i.test(file.name)) return "Chỉ nhận .ex5, .set, .pdf. Không đăng mã nguồn .mq5 hay .mqh.";
      const r = await sb.storage.from("qt-files").upload(file.name.replace(/[^A-Za-z0-9._-]+/g, "-"), file, { upsert: true }); if (r.error) return "Chưa đăng được: " + r.error.message;
      again(); });
    root.replaceChildren(
      box("Tệp khách được tải", el("p", { class: "qk-soft" }, "Chỉ đăng bản bán có khóa (DinhLuongBan.ex5)."), ...fs.map(x => el("p", {}, x.name + " ", el("button", { type: "button", class: "btn btn-sm btn-ghost", onclick: async () => { if (!confirm("Xóa tệp " + x.name + "?")) return; const r = await sb.storage.from("qt-files").remove([x.name]); if (r.error) note.textContent = r.error.message; else again(); } }, "Xóa"))), upload, note),
      el("p", {}, el("a", { class: "btn btn-ghost", href: "https://dinhluong-capphep.blueinvest0046.workers.dev", target: "_blank", rel: "noopener" }, "Mở trang tạo mã"), " ", el("button", { type: "button", class: "btn btn-ghost", onclick: again }, "Làm mới")),
      ...(rows.length ? rows.map(u => box((u.name || u.email) + (u.plan ? " · gói " + u.plan : " · chưa mua"),
        el("p", { class: "qk-soft" }, u.email + (u.zalo ? " · Zalo " + u.zalo : "")),
        ...u.requests.map(r => r.status === "waiting"
          ? el("div", { class: "qk-req is-waiting" }, el("p", {}, "Chờ mã: MT5 " + r.login + " · " + r.broker + " · " + when(r.at)),
              form("Gửi cho khách", [el("input", { name: "code", maxlength: "32", placeholder: "Dán mã kích hoạt", "aria-label": "Mã kích hoạt" }), el("input", { name: "note", maxlength: "500", placeholder: "Ghi chú (bắt buộc nếu từ chối)", "aria-label": "Ghi chú" })], async f => { await call(sb, "qt_admin_code", { p_id: r.id, p_code: f.code.value, p_note: f.note.value }); again(); }))
          : el("p", { class: "qk-soft" }, (r.status === "done" ? "Đã cấp " + r.code : "Đã từ chối") + " · MT5 " + r.login + " · " + when(r.at))),
        chat(u.messages, true),
        form("Trả lời", el("textarea", { name: "body", rows: "2", maxlength: "1000", required: true, "aria-label": "Trả lời khách" }), async f => { await call(sb, "qt_admin_reply", { p_user: u.user, p_body: f.body.value }); again(); })))
        : [el("p", { class: "qk-soft" }, "Chưa có yêu cầu hay tin nhắn.")]));
  }
  window.WC_QT = { admin };
  const root = document.getElementById("qkRoot");
  if (root) {
    if (!window.supabase) root.textContent = "Chưa tải được trang. Vui lòng tải lại.";
    else customer(root, window.supabase.createClient("https://qgmobyxanpfoclgpfwvm.supabase.co", "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71",
      { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) }));
  }
})();
