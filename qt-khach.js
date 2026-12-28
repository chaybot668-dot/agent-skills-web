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

  // Nội dung theo bài "Hướng dẫn cài đặt và sử dụng Định Lượng" Sếp gửi 28/12. Chuỗi báo lỗi khớp với bản bán (giay_phep.mqh).
  const li = (...k) => el("li", {}, ...k), code = t => el("code", { class: "qk-code" }, t);
  const list = (tag, ...items) => el(tag, { class: "qk-ol" }, items.map(x => li(...[].concat(x))));
  const more = (title, open, ...kids) => el("details", { class: "mb-box qk-box qk-more", open }, el("summary", {}, title), ...kids);
  const GUIDE = () => [
    more("1. Người mới bắt đầu", true,
      el("p", {}, "Định Lượng là phần mềm chạy trên MetaTrader 5 (MT5), tự vào và đóng lệnh Nasdaq theo quy tắc lập trình sẵn. Phiên bản hiện tại chỉ chạy trên tài khoản DEMO."),
      list("ul", "Cài MetaTrader 5, tải miễn phí từ sàn của bạn (ví dụ Exness, The5ers).",
        "Mở tài khoản demo USD kiểu hedging.",
        "Ghi lại số tài khoản MT5 và tên sàn (server) sẽ chạy.",
        "Mỗi mã kích hoạt chỉ dùng cho một tài khoản MT5 và một sàn.")),
    more("2. Cài đặt phần mềm", false,
      list("ol", "Bấm nút tải ở mục Tải về để nhận file DinhLuongBan.ex5. Không cần cài thêm gì ngoài MetaTrader 5.",
        "Mở MT5, đăng nhập đúng tài khoản sẽ chạy.",
        "Mở File, Open Data Folder, vào thư mục MQL5 rồi Experts, chép file DinhLuongBan.ex5 vào đó.",
        "Quay lại MT5, bấm chuột phải vào Expert Advisors trong cửa sổ Navigator, chọn Refresh. Sẽ hiện tên DinhLuongBan.",
        ["Vào Tools, Options, Expert Advisors, tích \"Allow WebRequest for listed URL\", bấm Add và dán đúng địa chỉ:", code("https://dinhluong-capphep.blueinvest0046.workers.dev"), "Bấm OK. Thiếu bước này hệ thống báo chưa kiểm được giấy phép và không mở lệnh."]),
      el("h3", {}, "Gắn vào biểu đồ"),
      list("ol", "Mở biểu đồ Nasdaq đúng theo sàn (Exness: USTEC, The5ers: NAS100).",
        "Kéo thả DinhLuongBan từ Navigator vào biểu đồ.",
        "Ở tab Inputs: dán Mã kích hoạt admin cấp; chọn Tài khoản quỹ, Phương án, Giai đoạn đúng với tài khoản của bạn; nhập InpSymbol đúng tên mã ở sàn; kiểm tra Đồng hồ của máy chủ. Chưa rõ thì nhắn admin.",
        "Bấm OK, bật nút Algo Trading trên thanh công cụ (phải sáng xanh).")),
    more("3. Chạy thử và kiểm tra", false,
      el("p", {}, "Chạy thử trực tiếp trên tài khoản demo. Bản này không chạy trong Strategy Tester."),
      list("ul", "Mở tab Experts (hoặc Journal) ở cuối MT5, tìm dòng \"Giấy phép: dùng đến...\" hoặc \"dùng trọn đời\": mã đã được xác nhận.",
        "Nếu báo mã không dành cho tài khoản này hoặc mã đã bị KHÓA: dừng lại và nhắn admin. Đừng thử nhiều lần với tài khoản khác, mã sẽ tự khóa.",
        "Hệ thống chỉ vào lệnh trong giờ quy định, có ngày không có lệnh nào. Đây là bình thường.",
        "Giữ máy (hoặc VPS) và MT5 mở trong phiên Mỹ.")),
    more("4. Cách lấy mã kích hoạt", false,
      list("ol", "Kéo xuống mục Yêu cầu cấp mã, nhập số tài khoản MT5 và tên sàn.",
        "Bấm \"Yêu cầu admin cấp mã\".",
        "Admin duyệt và cấp mã. Mã hiện ngay tại đây, chuông thông báo trên web cũng báo cho bạn.",
        "Dán mã vào ô Mã kích hoạt khi gắn hệ thống.")),
    more("Lưu ý quan trọng", false,
      list("ul", "Không mở, dịch ngược, sao chép hay chuyển giao file cho người khác. Hệ thống sẽ khóa mã nếu phát hiện dùng sai tài khoản đã đăng ký.",
        "Thời hạn tính từ lần đầu kích hoạt thành công, không phải từ lúc mua.",
        "Mất mạng hoặc tắt máy trong thời gian ngắn không sao, trạng thái hợp lệ được nhớ trong vài ngày. Tắt lâu thì mở lại cần có mạng để xác nhận.",
        "Phiên bản hiện tại chỉ chạy tài khoản demo, dùng để làm quen và thi vòng thử của quỹ. Dùng cho tài khoản quỹ thật hoặc tiền thật chỉ khi admin thông báo mở.",
        "Có vấn đề gì, nhắn admin ở cuối trang. Không tự sửa file hay cài nhiều bản khác nhau."))];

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
      const listBox = el("div"), note = el("p", { class: "qk-note", role: "status" });
      root.replaceChildren(head, ...GUIDE(),
        box("Tải về", listBox, note, el("p", { class: "qk-soft" }, "Tệp chỉ dành cho bạn. Không sao chép, chuyển giao hay dịch ngược; vi phạm sẽ bị khóa mã.")),
        box("Yêu cầu cấp mã", el("p", {}, "Nhập số tài khoản MT5 demo rồi bấm nút. Admin cấp mã thủ công, mã sẽ hiện ngay tại đây."), reqs,
          form("Yêu cầu admin cấp mã", [el("input", { name: "login", inputmode: "numeric", pattern: "[0-9]{3,15}", required: true, placeholder: "Số tài khoản MT5", "aria-label": "Số tài khoản MT5" }), el("input", { name: "broker", maxlength: "64", placeholder: "Tên sàn hoặc máy chủ", "aria-label": "Tên sàn hoặc máy chủ" })], async f => { await call(sb, "qt_activate", { p_login: f.login.value.trim(), p_broker: f.broker.value }); f.reset(); await reload(); return "Đã gửi yêu cầu cho admin."; })),
        contact);
      try { const fs = await files(sb); listBox.replaceChildren(...(fs.length ? fs.map(f => el("button", { type: "button", class: "btn btn-ghost qk-file", onclick: () => download(sb, f.name, note) }, "Tải " + f.name)) : [el("p", { class: "qk-soft" }, "Admin chưa đăng tệp. Nhắn admin ở mục bên dưới để nhận.")])); }
      catch (e) { note.textContent = "Chưa đọc được danh sách tệp."; }
    }
    paint();
    setInterval(() => { if (!document.hidden && root.isConnected) reload().catch(() => { }); }, 30000);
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
        u.plan ? null : form("Cấp quyền cho khách này", el("select", { name: "g", "aria-label": "Gói cấp quyền" }, el("option", { value: "quant-1y:365" }, "Quant Trading · 1 năm"), el("option", { value: "quant-3y:1095" }, "Quant Trading · 3 năm"), el("option", { value: "quant-life:" }, "Quant Trading · Trọn đời")), async f => {
          const [prod, days] = f.g.value.split(":");
          if (!confirm("Cấp " + f.g.selectedOptions[0].text + " cho " + u.email + " (không thu tiền)?")) return "";
          const r = await sb.rpc("admin_grant_access", { p_email: u.email, p_product: prod, p_days: days ? Number(days) : null }); if (r.error) return "Chưa cấp được: " + r.error.message;
          again(); }),
        ...u.requests.map(r => r.status === "waiting"
          ? el("div", { class: "qk-req is-waiting" }, el("p", {}, "Chờ mã: MT5 " + r.login + " · " + r.broker + " · " + when(r.at)),
              form("Gửi cho khách", [el("input", { name: "code", maxlength: "32", placeholder: "Dán mã kích hoạt", "aria-label": "Mã kích hoạt" }), el("input", { name: "note", maxlength: "500", placeholder: "Ghi chú (bắt buộc nếu từ chối)", "aria-label": "Ghi chú" })], async f => { await call(sb, "qt_admin_code", { p_id: r.id, p_code: f.code.value, p_note: f.note.value }); again(); }))
          : el("p", { class: "qk-soft" }, (r.status === "done" ? "Đã cấp " + r.code : "Đã từ chối") + " · MT5 " + r.login + " · " + when(r.at))),
        chat(u.messages, true),
        form("Trả lời", el("textarea", { name: "body", rows: "2", maxlength: "1000", required: true, "aria-label": "Trả lời khách" }), async f => { await call(sb, "qt_admin_reply", { p_user: u.user, p_body: f.body.value }); again(); })))
        : [el("p", { class: "qk-soft" }, "Chưa có yêu cầu hay tin nhắn.")]));
  }
  window.WC_QT = { admin, customer };
  const root = document.getElementById("qkRoot");
  if (root) {
    if (!window.supabase) root.textContent = "Chưa tải được trang. Vui lòng tải lại.";
    else { const sb = window.supabase.createClient("https://qgmobyxanpfoclgpfwvm.supabase.co", "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71",
      { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) });
      if (window.WC) WC.sb = sb;   // notify.js (chuông thông báo) dùng chung phiên này
      customer(root, sb); }
  }
})();
