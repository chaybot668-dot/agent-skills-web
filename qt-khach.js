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

  // Nội dung theo bài "Wistone Capital 2.14: hướng dẫn cài đặt và sử dụng" Sếp gửi 28/12. Chữ trong ngoặc kép là chữ thật trên MT5.
  const li = (...k) => el("li", {}, ...k), code = t => el("code", { class: "qk-code" }, t), p = t => el("p", {}, t), h3 = t => el("h3", {}, t);
  const list = (tag, ...items) => el(tag, { class: "qk-ol" }, items.map(x => li(...[].concat(x))));
  const table = (head, ...rows) => el("table", { class: "qk-tb" }, el("thead", {}, el("tr", {}, head.map(c => el("th", { scope: "col" }, c)))), el("tbody", {}, rows.map(r => el("tr", {}, r.map((c, i) => el("td", { "data-th": head[i] }, c))))));
  const more = (title, open, ...kids) => el("details", { class: "mb-box qk-box qk-more", open }, el("summary", {}, title), ...kids);
  const GUIDE = () => [
    el("h2", { class: "mb-h2" }, "Wistone Capital 2.14: hướng dẫn cài đặt và sử dụng"),
    more("Trước khi cài", true,
      list("ul", "MetaTrader 5 trên máy tính Windows.",
        "Tài khoản demo (tài khoản thi quỹ dạng demo), đơn vị USD, kiểu hedging. Tài khoản thật bị từ chối.",
        "Mã kích hoạt do admin Wistone Capital cấp theo số tài khoản MT5 của bạn.",
        "Mỗi tài khoản chỉ chạy một hệ thống. Không đặt lệnh tay, không chạy bot khác trên tài khoản đó.")),
    more("Cài đặt", false,
      h3("Bước 1. Chép tệp"),
      p("Trong MT5 chọn \"File\", \"Open Data Folder\". Mở thư mục MQL5\\Experts, chép WistoneCapital.ex5 vào. Trong bảng \"Navigator\", chuột phải \"Expert Advisors\", chọn \"Refresh\"."),
      h3("Bước 2. Cho phép kết nối máy chủ cấp phép"),
      p("Chọn \"Tools\", \"Options\", thẻ \"Expert Advisors\":"),
      list("ul", "Tích \"Allow algorithmic trading\".",
        ["Tích \"Allow WebRequest for listed URL\", thêm đúng địa chỉ:", code("https://license.wistonecapital.com")],
        "Bấm \"OK\"."),
      h3("Bước 3. Gắn vào biểu đồ"),
      p("Mở biểu đồ Nasdaq, khung M1 (Exness: USTEC, The5ers: NAS100). Kéo \"WistoneCapital\" từ Navigator thả vào biểu đồ. Ở thẻ \"Common\" tích \"Allow Algo Trading\"."),
      h3("Bước 4. Điền thẻ \"Inputs\""),
      table(["Ô", "Chọn gì"],
        ["\"Tài khoản quỹ\"", "Đúng cỡ tài khoản: 100.000, 50.000, hoặc \"Cỡ khác\" rồi nhập số"],
        ["\"Phương án\"", "Bền vững, Cân bằng, hoặc Tăng trưởng"],
        ["\"Giai đoạn\"", "Thi vòng 1, Thi vòng 2, hoặc Cầm tài khoản quỹ"],
        ["\"Mã kích hoạt\"", "Dán mã admin cấp"],
        ["\"Tên mã Nasdaq ở sàn này\"", "Exness: USTEC. The5ers: NAS100. Phải trùng mã trên biểu đồ"],
        ["\"Đồng hồ của máy chủ\"", "The5ers: New York + 7. Exness: Lệch UTC cố định, giờ lệch 0"]),
      p("Bấm \"OK\", rồi bấm nút \"Algo Trading\" trên thanh công cụ cho chuyển màu xanh."),
      h3("Bước 5. Kiểm bảng trên biểu đồ"),
      p("Đúng khi thấy \"HỆ THỐNG ĐANG CHẠY\" và dòng \"Giấy phép: ...\".")),
    more("Giờ hệ thống chạy (giờ Việt Nam)", false,
      table(["Mùa ở Mỹ", "Phiên", "Chỉ mở lệnh mới"],
        ["Mùa đông (đầu tháng 11 đến giữa tháng 3)", "21:30 đến 04:00", "22:00 đến 03:30"],
        ["Mùa hè (giữa tháng 3 đến đầu tháng 11)", "20:30 đến 03:00", "21:00 đến 02:30"]),
      p("Nghỉ thứ Bảy, Chủ nhật và ngày lễ Mỹ. Không giữ lệnh qua đêm. Trong giờ chạy: máy bật, tắt chế độ ngủ, MT5 mở, có mạng.")),
    more("Bảng trên biểu đồ cho biết gì", false,
      list("ul", "Trạng thái: đang chạy, đã tắt, chưa chạy, mất kết nối.",
        "Lời lỗ hôm nay, tuần này, tháng này, tổng cộng (tính mọi lệnh đã đóng trên tài khoản) và lệnh đang mở.",
        "Khi thi: số dư cần đạt, còn bao nhiêu nữa tới mục tiêu.",
        "Khi cầm quỹ: lời cần thêm, số ngày tới kỳ rút, đã đủ điều kiện rút chưa (tính theo gói Winter của The5ers; trước khi rút hãy đối chiếu với trang của quỹ).",
        "Mức còn được lỗ hôm nay và mức còn lại trước khi mất tài khoản.")),
    more("Bật, tắt", false,
      list("ul", "Nút \"TẮT HỆ THỐNG\": không mở lệnh mới. Lệnh đang mở vẫn được quản lý tới khi đóng.",
        "Nút \"BẬT HỆ THỐNG\": chạy lại.",
        "Nút \"Algo Trading\" của MT5 phải màu xanh thì hệ thống mới giao dịch.")),
    more("Gặp sự cố", false,
      table(["Thấy gì", "Làm gì"],
        ["\"HỆ THỐNG CHƯA ĐƯỢC KÍCH HOẠT\"", "Đã mua: liên hệ admin Wistone Capital. Chưa mua: đăng ký gói trên wistonecapital.com"],
        ["\"Chưa nhập mã kích hoạt\"", "Nhấn F7, thẻ \"Inputs\", dán mã"],
        ["\"Cho phép WebRequest\"", "Làm lại Bước 2"],
        ["\"HỆ THỐNG CHƯA CHẠY\"", "Bấm nút \"Algo Trading\" hoặc tích \"Allow Algo Trading\" (F7, thẻ Common)"],
        ["Gắn vào rồi không hiện gì", "Mở thẻ \"Experts\" đọc dòng báo lỗi. Thường do sai tên mã, sai cỡ tài khoản, hoặc tài khoản không phải demo"])),
    more("Lưu ý quan trọng", true,
      list("ul", "Giao dịch có thể mất tiền. Kết quả quá khứ không bảo đảm tương lai.",
        "Bạn tự kiểm luật của quỹ trước khi dùng. The5ers, điều khoản 10.1.7, hạn chế bot của bên thứ ba khi người khác mở cùng lệnh và bạn không có mã nguồn. Vi phạm có thể mất tài khoản.",
        "Cấm bẻ khóa, dịch ngược, vượt rào cản, sao chép hoặc chia sẻ hệ thống. Số tài khoản, tên sàn và mã kích hoạt được gửi về admin. Vi phạm sẽ bị chấm dứt quyền dùng và khóa."),
      el("p", { class: "qk-soft" }, "© 2026 wistonecapital.com"))];

  // Bản tiếng Anh theo bài "Wistone Capital 2.14: Installation and User Guide" Sếp gửi 28/12 (tệp WistoneCapital_EN.ex5).
  const GUIDE_EN = () => [
    el("h2", { class: "mb-h2" }, "Wistone Capital 2.14: Installation and User Guide"),
    more("Before you start", true,
      list("ul", "MetaTrader 5 on a Windows PC.",
        "A demo account (including demo-type prop firm accounts), in USD, hedging type. Real accounts are rejected.",
        "An activation code issued by the Wistone Capital admin for your MT5 account number.",
        "One system per account. Do not place manual trades or run other robots on that account.")),
    more("Installation", false,
      h3("Step 1. Copy the file"),
      p("In MT5 choose \"File\", \"Open Data Folder\". Open MQL5\\Experts and copy WistoneCapital_EN.ex5 into it. In the \"Navigator\" panel, right-click \"Expert Advisors\" and choose \"Refresh\"."),
      h3("Step 2. Allow the license server"),
      p("Choose \"Tools\", \"Options\", \"Expert Advisors\" tab:"),
      list("ul", "Tick \"Allow algorithmic trading\".",
        ["Tick \"Allow WebRequest for listed URL\" and add exactly:", code("https://license.wistonecapital.com")],
        "Click \"OK\"."),
      h3("Step 3. Attach to a chart"),
      p("Open a Nasdaq chart, M1 timeframe (Exness: USTEC, The5ers: NAS100). Drag \"WistoneCapital_EN\" from the Navigator onto the chart. On the \"Common\" tab tick \"Allow Algo Trading\"."),
      h3("Step 4. Fill in the \"Inputs\" tab"),
      table(["Input", "What to choose"],
        ["\"Fund account\"", "Your account size: 100,000, 50,000, or \"Other size\" and enter it"],
        ["\"Plan\"", "Steady, Balanced, or Growth"],
        ["\"Stage\"", "Evaluation step 1, Evaluation step 2, or Funded account"],
        ["\"Activation code\"", "Paste the code from the admin"],
        ["\"Nasdaq symbol\"", "Exness: USTEC. The5ers: NAS100. Must match the chart symbol"],
        ["\"Broker server clock\"", "The5ers: New York + 7. Exness: Fixed UTC offset, offset 0"]),
      p("Click \"OK\", then click the \"Algo Trading\" button on the toolbar so it turns green."),
      h3("Step 5. Check the panel"),
      p("You should see \"SYSTEM IS RUNNING\" and a \"License: ...\" line.")),
    more("Trading hours (New York time)", false,
      list("ul", "Session: 09:30 to 16:00.", "New trades only from 10:00 to 15:30.", "No trading on weekends or US holidays. No overnight positions.", "Keep the PC on, sleep mode off, MT5 open and online during the session.")),
    more("What the panel shows", false,
      list("ul", "Status: running, off, not running, or disconnected.",
        "Profit and loss today, this week, this month and all time (all closed trades on the account), plus the open trade.",
        "During evaluation: the balance needed and how much is left to the target.",
        "When funded: profit still needed, days to the payout date and whether you are eligible (based on The5ers Winter plan; check the fund's website before requesting).",
        "How much you can still lose today and before the account is lost.")),
    more("Turning it on and off", false,
      list("ul", "\"TURN OFF\": no new trades. An open trade is still managed until it closes.", "\"TURN ON\": resume.", "The MT5 \"Algo Trading\" button must also be green.")),
    more("Troubleshooting", false,
      table(["You see", "What to do"],
        ["\"SYSTEM NOT ACTIVATED\"", "Purchased: contact the Wistone Capital admin. Not yet: register a plan at wistonecapital.com"],
        ["\"No activation code\"", "Press F7, \"Inputs\" tab, paste the code"],
        ["\"Allow WebRequest\"", "Repeat Step 2"],
        ["\"SYSTEM NOT RUNNING\"", "Click \"Algo Trading\", or tick \"Allow Algo Trading\" (F7, Common tab)"],
        ["Nothing appears on the chart", "Read the message in the \"Experts\" tab. Usually a wrong symbol, wrong account size, or a non-demo account"])),
    more("Important notice", true,
      list("ul", "Trading can lose money. Past results do not guarantee future results.",
        "Check your prop firm's rules yourself before use. The5ers rule 10.1.7 restricts third-party robots when other people open the same trades and you do not have the source code. A breach can cost you the account.",
        "Cracking, reverse engineering, bypassing protection, copying or sharing this system is prohibited. Your account number, broker and activation code are sent to the admin. Violations end your license and lock the system."),
      el("p", { class: "qk-soft" }, "© 2026 wistonecapital.com"))];
  // Chọn ngôn ngữ hướng dẫn: mặc định theo ngôn ngữ trang, khách bấm đổi được và được nhớ.
  const guide = () => {
    const box2 = el("div", { class: "qk-guide" });
    let saved; try { saved = localStorage.getItem("qk_lang"); } catch (e) { }
    const show = l => {
      const btn = (v, label) => el("button", { type: "button", class: "btn btn-sm " + (l === v ? "btn-primary" : "btn-ghost"), "aria-pressed": String(l === v), onclick: () => { try { localStorage.setItem("qk_lang", v); } catch (e) { } show(v); } }, label);
      box2.setAttribute("lang", l);
      box2.replaceChildren(el("div", { class: "qk-lang" }, btn("vi", "Tiếng Việt"), btn("en", "English")), ...(l === "en" ? GUIDE_EN() : GUIDE()));
    };
    show(saved === "vi" || saved === "en" ? saved : document.documentElement.lang === "en" ? "en" : "vi");
    return box2;
  };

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
      root.replaceChildren(head, guide(),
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
    const upload = form("Đăng tệp", el("input", { type: "file", name: "f", accept: ".ex5,.pdf", required: true, "aria-label": "Chọn tệp" }), async f => {
      const file = f.f.files[0];
      if (!/\.(ex5|pdf)$/i.test(file.name)) return "Chỉ nhận .ex5, .pdf. Không đăng mã nguồn .mq5 hay .mqh.";
      const r = await sb.storage.from("qt-files").upload(file.name.replace(/[^A-Za-z0-9._-]+/g, "-"), file, { upsert: true }); if (r.error) return "Chưa đăng được: " + r.error.message;
      again(); });
    root.replaceChildren(
      box("Tệp khách được tải", el("p", { class: "qk-soft" }, "Chỉ đăng bản bán có khóa (WistoneCapital.ex5)."), ...fs.map(x => el("p", {}, x.name + " ", el("button", { type: "button", class: "btn btn-sm btn-ghost", onclick: async () => { if (!confirm("Xóa tệp " + x.name + "?")) return; const r = await sb.storage.from("qt-files").remove([x.name]); if (r.error) note.textContent = r.error.message; else again(); } }, "Xóa"))), upload, note),
      el("p", {}, el("a", { class: "btn btn-ghost", href: "https://license.wistonecapital.com/", target: "_blank", rel: "noopener" }, "Mở trang tạo mã"), " ", el("button", { type: "button", class: "btn btn-ghost", onclick: again }, "Làm mới")),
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
