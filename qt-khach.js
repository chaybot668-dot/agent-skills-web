/* Khu Quant Trading. Khách: hướng dẫn, tải tệp, gửi yêu cầu kích hoạt, nhắn admin. Admin (mục trong admin.html): nhập mã, trả lời, đăng tệp.
   Quyền do MÁY CHỦ quyết định (SQL v70); mã kích hoạt do Sếp tạo tay, web không tự tạo. */
(() => {
  "use strict";
  const el = (tag, attrs, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) { if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v != null && v !== false) e.setAttribute(k, v === true ? "" : v); } e.append(...kids.flat(Infinity).filter(x => x != null && x !== false)); return e; };
  const when = s => new Date(s).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
  const PNAME = r => r.product === "gold" ? "Quant Trading — GOLD" : "Quant Trading — NASDAQ";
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

  // Nội dung theo bài "Wistone Capital 2.15" Sếp gửi 28/12 (tiếng Việt và tiếng Anh). Chữ trong ngoặc kép là chữ thật trên MT5.
  const code = t => el("code", { class: "qk-code" }, t), p = t => el("p", {}, t);
  const table = (head, rows) => el("table", { class: "qk-tb" }, el("thead", {}, el("tr", {}, head.map(c => el("th", { scope: "col" }, c)))), el("tbody", {}, rows.map(r => el("tr", {}, r.map((c, i) => el("td", { "data-th": head[i] }, c))))));
  const LICENSE_URL = "https://license.wistonecapital.com";
  const T = {
    vi: {
      title: "Quant Trading — NASDAQ 2.15: hướng dẫn cài đặt và sử dụng", lead: "Đi lần lượt bốn chặng dưới đây là hệ thống chạy được.", plan: "Gói của bạn: ",
      path: [["Trước khi cài", "Máy, tài khoản, mã"], ["Cài đặt", "Tải tệp, 3 bước"], ["Kích hoạt", "Mã, thông số, kiểm tra"], ["Vận hành", "Giờ chạy, bảng, sự cố"]],
      before: ["MetaTrader 5 trên máy tính Windows.", "Tài khoản demo, đơn vị USD, kiểu hedging. Tài khoản thật bị từ chối.", "Gói cá nhân và quà tặng Supreme chỉ dùng cho tài khoản giao dịch cá nhân. Tài khoản thi quỹ hoặc quỹ cấp vốn phải mua gói quỹ (trọn đời, 222.000.000đ).", "Mã kích hoạt do admin Wistone Capital cấp theo số tài khoản MT5 của bạn.", "Mỗi tài khoản chỉ chạy một hệ thống. Không đặt lệnh tay, không chạy bot khác trên tài khoản đó."],
      s1: ["Bước 1. Chép tệp", "Trong MT5 chọn \"File\", \"Open Data Folder\". Mở thư mục MQL5\\Experts, chép WistoneCapital.ex5 vào. Trong bảng \"Navigator\", chuột phải \"Expert Advisors\", chọn \"Refresh\"."],
      s2: ["Bước 2. Cho phép kết nối máy chủ cấp phép", "Chọn \"Tools\", \"Options\", thẻ \"Expert Advisors\":", "Tích \"Allow algorithmic trading\".", "Tích \"Allow WebRequest for listed URL\", thêm đúng địa chỉ:", "Bấm \"OK\"."],
      s3: ["Bước 3. Gắn vào biểu đồ", "Mở biểu đồ Nasdaq, khung thời gian nào cũng được: M1, M5, M15... Hệ thống tự đọc dữ liệu, đổi khung không ảnh hưởng (Exness: USTEC, The5ers: NAS100). Kéo \"WistoneCapital\" từ Navigator thả vào biểu đồ. Ở thẻ \"Common\" tích \"Allow Algo Trading\"."],
      s4: ["Bước 4. Điền thẻ \"Inputs\"", "Bấm \"OK\", rồi bấm nút \"Algo Trading\" trên thanh công cụ cho chuyển màu xanh."],
      head: ["Ô", "Chọn gì"],
      inputs: [["\"Tài khoản quỹ\"", "Đúng cỡ tài khoản: 100.000, 50.000, hoặc \"Cỡ khác\" rồi nhập số"], ["\"Phương án\"", "Bền vững, Cân bằng, hoặc Tăng trưởng"], ["\"Giai đoạn\"", "Thi vòng 1, Thi vòng 2, hoặc Cầm tài khoản quỹ"], ["\"Mã kích hoạt\"", "Dán mã admin cấp"], ["\"Tên mã Nasdaq ở sàn này\"", "Exness: USTEC. The5ers: NAS100. Phải trùng mã trên biểu đồ"], ["\"Đồng hồ của máy chủ\"", "The5ers: New York + 7. Exness: Lệch UTC cố định, giờ lệch 0"]],
      s5: ["Bước 5. Kiểm bảng trên biểu đồ", "Đúng khi thấy \"HỆ THỐNG ĐANG CHẠY\" và dòng \"Giấy phép: ...\"."],
      hoursT: "Giờ hệ thống chạy (giờ Việt Nam)", hoursK: ["Phiên", "Chỉ mở lệnh mới"],
      hours: [["Mùa đông (đầu tháng 11 đến giữa tháng 3)", "21:30 đến 04:00", "22:00 đến 03:30"], ["Mùa hè (giữa tháng 3 đến đầu tháng 11)", "20:30 đến 03:00", "21:00 đến 02:30"]],
      hoursNote: "Nghỉ thứ Bảy, Chủ nhật và ngày lễ Mỹ. Không giữ lệnh qua đêm. Trong giờ chạy: máy bật, tắt chế độ ngủ, MT5 mở, có mạng.",
      panelT: "Bảng trên biểu đồ cho biết gì", panel: ["Trạng thái: đang chạy, đã tắt, chưa chạy, mất kết nối.", "\"Lệnh do hệ thống đánh\": lời lỗ hôm nay, tuần này, tháng này, tổng cộng và lệnh đang mở. Chỉ tính lệnh do hệ thống mở.", "\"Không phải của hệ thống\": lệnh đánh tay hoặc của chương trình khác, kể cả lệnh đánh trước khi cài. Phần này không tính vào kết quả của hệ thống.", "Khi thi: số dư cần đạt, còn bao nhiêu nữa tới mục tiêu.", "Khi cầm quỹ: lời cần thêm, số ngày tới kỳ rút, đã đủ điều kiện rút chưa (tính theo gói Winter của The5ers; trước khi rút hãy đối chiếu với trang của quỹ).", "Mức còn được lỗ hôm nay và mức còn lại trước khi mất tài khoản."],
      switchT: "Bật, tắt", sw: ["Nút \"TẮT HỆ THỐNG\": không mở lệnh mới. Lệnh đang mở vẫn được quản lý tới khi đóng.", "Nút \"BẬT HỆ THỐNG\": chạy lại.", "Nút \"Algo Trading\" của MT5 phải màu xanh thì hệ thống mới giao dịch."],
      fixT: "Gặp sự cố", fixHead: ["Thấy gì", "Làm gì"],
      fix: [["\"HỆ THỐNG CHƯA ĐƯỢC KÍCH HOẠT\"", "Đã mua: liên hệ admin Wistone Capital. Chưa mua: đăng ký gói trên wistonecapital.com"], ["\"Chưa nhập mã kích hoạt\"", "Nhấn F7, thẻ \"Inputs\", dán mã"], ["\"Cho phép WebRequest\"", "Làm lại Bước 2"], ["\"HỆ THỐNG CHƯA CHẠY\"", "Bấm nút \"Algo Trading\" hoặc tích \"Allow Algo Trading\" (F7, thẻ Common)"], ["Gắn vào rồi không hiện gì", "Mở thẻ \"Experts\" đọc dòng báo lỗi. Thường do sai tên mã, sai cỡ tài khoản, hoặc tài khoản không phải demo"]],
      noteT: "Lưu ý quan trọng", notes: ["Giao dịch có thể mất tiền. Kết quả quá khứ không bảo đảm tương lai.", "Bạn tự kiểm luật của quỹ trước khi dùng. The5ers, điều khoản 10.1.7, hạn chế bot của bên thứ ba khi người khác mở cùng lệnh và bạn không có mã nguồn. Vi phạm có thể mất tài khoản.", "Cấm bẻ khóa, dịch ngược, vượt rào cản, sao chép hoặc chia sẻ hệ thống. Số tài khoản, tên sàn và mã kích hoạt được gửi về admin. Vi phạm sẽ bị chấm dứt quyền dùng và khóa."]
    },
    en: {
      title: "Quant Trading — NASDAQ 2.15: Installation and User Guide", lead: "Follow the four stages below to get the system running.", plan: "Your plan: ",
      path: [["Before you start", "PC, account, code"], ["Installation", "Download, 3 steps"], ["Activation", "Code, inputs, check"], ["Operation", "Hours, panel, help"]],
      before: ["MetaTrader 5 on a Windows PC.", "A demo account, in USD, hedging type. Real accounts are rejected.", "Individual licences and Supreme gifts are for personal trading accounts only. Prop firm challenge or funded accounts require a fund licence (lifetime only, VND 222,000,000).", "An activation code issued by the Wistone Capital admin for your MT5 account number.", "One system per account. Do not place manual trades or run other robots on that account."],
      s1: ["Step 1. Copy the file", "In MT5 choose \"File\", \"Open Data Folder\". Open MQL5\\Experts and copy WistoneCapital_EN.ex5 into it. In the \"Navigator\" panel, right-click \"Expert Advisors\" and choose \"Refresh\"."],
      s2: ["Step 2. Allow the license server", "Choose \"Tools\", \"Options\", \"Expert Advisors\" tab:", "Tick \"Allow algorithmic trading\".", "Tick \"Allow WebRequest for listed URL\" and add exactly:", "Click \"OK\"."],
      s3: ["Step 3. Attach to a chart", "Open a Nasdaq chart on any timeframe: M1, M5, M15... The system reads its own data, so the chart timeframe does not matter (Exness: USTEC, The5ers: NAS100). Drag \"WistoneCapital_EN\" from the Navigator onto the chart. On the \"Common\" tab tick \"Allow Algo Trading\"."],
      s4: ["Step 4. Fill in the \"Inputs\" tab", "Click \"OK\", then click the \"Algo Trading\" button on the toolbar so it turns green."],
      head: ["Input", "What to choose"],
      inputs: [["\"Fund account\"", "Your account size: 100,000, 50,000, or \"Other size\" and enter it"], ["\"Plan\"", "Steady, Balanced, or Growth"], ["\"Stage\"", "Evaluation step 1, Evaluation step 2, or Funded account"], ["\"Activation code\"", "Paste the code from the admin"], ["\"Nasdaq symbol\"", "Exness: USTEC. The5ers: NAS100. Must match the chart symbol"], ["\"Broker server clock\"", "The5ers: New York + 7. Exness: Fixed UTC offset, offset 0"]],
      s5: ["Step 5. Check the panel", "You should see \"SYSTEM IS RUNNING\" and a \"License: ...\" line."],
      hoursT: "Trading hours (New York time)", hoursK: ["Session", "New trades only"],
      hours: [["Every US trading day", "09:30 to 16:00", "10:00 to 15:30"]],
      hoursNote: "No trading on weekends or US holidays. No overnight positions. Keep the PC on, sleep mode off, MT5 open and online during the session.",
      panelT: "What the panel shows", panel: ["Status: running, off, not running, or disconnected.", "\"Trades by the system\": profit and loss today, this week, this month and all time, plus its open trade. Only trades the system opened.", "\"Not by the system\": manual trades or other programs, including trades made before installation. They do not count as the system's results.", "During evaluation: the balance needed and how much is left to the target.", "When funded: profit still needed, days to the payout date and whether you are eligible (based on The5ers Winter plan; check the fund's website before requesting).", "How much you can still lose today and before the account is lost."],
      switchT: "Turning it on and off", sw: ["\"TURN OFF\": no new trades. An open trade is still managed until it closes.", "\"TURN ON\": resume.", "The MT5 \"Algo Trading\" button must also be green."],
      fixT: "Troubleshooting", fixHead: ["You see", "What to do"],
      fix: [["\"SYSTEM NOT ACTIVATED\"", "Purchased: contact the Wistone Capital admin. Not yet: register a plan at wistonecapital.com"], ["\"No activation code\"", "Press F7, \"Inputs\" tab, paste the code"], ["\"Allow WebRequest\"", "Repeat Step 2"], ["\"SYSTEM NOT RUNNING\"", "Click \"Algo Trading\", or tick \"Allow Algo Trading\" (F7, Common tab)"], ["Nothing appears on the chart", "Read the message in the \"Experts\" tab. Usually a wrong symbol, wrong account size, or a non-demo account"]],
      noteT: "Important notice", notes: ["Trading can lose money. Past results do not guarantee future results.", "Check your prop firm's rules yourself before use. The5ers rule 10.1.7 restricts third-party robots when other people open the same trades and you do not have the source code. A breach can cost you the account.", "Cracking, reverse engineering, bypassing protection, copying or sharing this system is prohibited. Your account number, broker and activation code are sent to the admin. Violations end your license and lock the system."]
    }
  };
  // Gold dùng chung bố cục với Capital; chỉ thay những chỗ khác nhau (theo tài liệu "Wistone Gold 1.0").
  T.vi.gold = {
    title: "Quant Trading — GOLD 1.0: hướng dẫn cài đặt và sử dụng",
    fix: T.vi.fix.slice(0, -1).concat([["Gắn vào rồi không hiện gì", "Mở thẻ \"Experts\" đọc dòng báo lỗi. Thường do chọn sai cỡ tài khoản hoặc gắn sai biểu đồ (phải là XAUUSD)"]]),
    before: ["MetaTrader 5 trên máy tính hoặc VPS Windows.", "Tài khoản MT5 đơn vị USD, kiểu hedging.", "Vốn gợi ý từ 25.000 USD ở phương án Bền vững. Vốn nhỏ hơn thì hệ thống có thể không vào lệnh.", "Gói cá nhân và quà tặng Supreme chỉ dùng cho tài khoản giao dịch cá nhân.", "Mã kích hoạt do admin Wistone Capital cấp. Mỗi mã dùng cho một tài khoản và một máy.", "Tài khoản này chỉ chạy một hệ thống."],
    s1: ["Bước 1. Chép tệp", "Trong MT5 chọn \"File\", \"Open Data Folder\". Mở thư mục MQL5\\Experts, chép WistoneGold.ex5 vào. Trong bảng \"Navigator\", chuột phải \"Expert Advisors\", chọn \"Refresh\"."],
    s3: ["Bước 3. Gắn vào biểu đồ", "Mở biểu đồ XAUUSD, khung thời gian nào cũng được (M1, M5, H1...). Kéo \"WistoneGold\" từ Navigator thả vào biểu đồ. Ở thẻ \"Common\" tích \"Allow Algo Trading\"."],
    inputs: [["\"Tài khoản quỹ\"", "100.000, 50.000, hoặc \"Cỡ khác\" rồi nhập số"], ["\"Phương án\"", "Bền vững, Cân bằng, hoặc Tăng trưởng. Người mới nên chọn Bền vững"], ["\"Giai đoạn\"", "Thi vòng 1, Thi vòng 2, hoặc Cầm tài khoản quỹ. Tài khoản cá nhân chọn Cầm tài khoản quỹ"], ["\"Mã kích hoạt\"", "Dán mã admin cấp"], ["\"Quỹ\"", "Tài khoản cá nhân chọn The5ers High Stakes"], ["\"Giờ máy chủ\"", "Exness: true. The5ers, FTMO: false"]],
    hoursK: ["Mở lệnh mới", "Đóng hết lệnh"],
    hours: [["Mùa hè (giữa tháng 3 đến đầu tháng 11)", "05:05 đến 02:00", "02:50"], ["Mùa đông (đầu tháng 11 đến giữa tháng 3)", "06:05 đến 03:00", "03:50"]],
    hoursNote: "Thứ Sáu ngừng mở lệnh sớm: 00:00 (mùa hè), 01:00 (mùa đông). Nghỉ thứ Bảy, Chủ nhật. Không giữ lệnh qua đêm. Tạm không mở lệnh quanh tin lớn của Mỹ. Trong giờ chạy: máy bật, tắt chế độ ngủ, MT5 mở, có mạng.",
    notes: ["Giao dịch có thể mất tiền. Kết quả quá khứ không bảo đảm tương lai.", "Kiểm luật quỹ trước khi dùng. The5ers, điều khoản 10.1.7, hạn chế bot của bên thứ ba khi người khác mở cùng lệnh và bạn không có mã nguồn. Vi phạm có thể mất tài khoản.", "Cấm chia sẻ mã hoặc tệp, sao chép, dịch ngược, vượt rào cản. Số tài khoản, tên sàn, mã máy (đã mã hóa một chiều) và mã kích hoạt được gửi về admin."]
  };
  T.en.gold = {
    title: "Quant Trading — GOLD 1.0: Installation and User Guide",
    fix: T.en.fix.slice(0, -1).concat([["Nothing appears on the chart", "Read the message in the \"Experts\" tab. Usually a wrong account size or the wrong chart (it must be XAUUSD)"]]),
    before: ["A Windows PC or Windows VPS with MetaTrader 5.", "An MT5 account in USD, hedging type.", "Suggested capital from 25,000 USD on the Steady plan. Below that the system may not open trades.", "Individual licences and Supreme gifts are for personal trading accounts only.", "An activation code from the Wistone Capital admin. One code, one account, one computer.", "Run only this system on the account."],
    s1: ["Step 1. Copy the file", "In MT5 choose \"File\", \"Open Data Folder\". Open MQL5\\Experts and copy WistoneGold_EN.ex5 into it. In the \"Navigator\" panel, right-click \"Expert Advisors\" and choose \"Refresh\"."],
    s3: ["Step 3. Attach to a chart", "Open an XAUUSD chart on any timeframe. Drag \"WistoneGold_EN\" from the Navigator onto the chart. On the \"Common\" tab tick \"Allow Algo Trading\"."],
    inputs: [["\"Fund account\"", "100,000, 50,000, or \"Other size\""], ["\"Plan\"", "Steady, Balanced or Growth. Start with Steady"], ["\"Stage\"", "Evaluation step 1, step 2, or Funded account. Personal account: Funded account"], ["\"Activation code\"", "Paste your code"], ["\"Prop firm\"", "Personal account: The5ers High Stakes"], ["\"Server clock\"", "Exness: true. The5ers, FTMO: false"]],
    hoursK: ["New entries", "All closed by"],
    hours: [["Every trading day (New York time)", "18:05 to 15:00", "15:50"]],
    hoursNote: "No new entries after 13:00 on Friday. Closed on weekends. No overnight positions. No new entries around major US news. Keep the PC on, sleep mode off, MT5 open and online.",
    notes: ["Trading can lose money. Past results do not guarantee future results.", "Check your firm's rules on third-party automated systems before use. The5ers rule 10.1.7 restricts third-party robots when other people open the same trades and you do not have the source code.", "Sharing, copying, reverse engineering or bypassing protection is prohibited. Account number, broker, a one-way device ID and your code are sent to the admin."]
  };
  const num = n => el("span", { class: "qk-no", "aria-hidden": "true" }, n);
  const sub = (title, ...kids) => el("div", { class: "qk-sub" }, el("h3", {}, title), kids);
  const dots = items => el("ul", { class: "qk-dots" }, items.map(x => el("li", {}, x)));
  const d = (cls, ...kids) => el("div", { class: cls }, ...kids);
  // Hình mô phỏng cửa sổ MT5 (không phải ảnh chụp thật, không có số tài khoản hay mã thật).
  const win = (l, title, ...kids) => el("figure", { class: "qk-fig" }, d("qk-win", d("qk-bar", el("i"), el("i"), el("i"), el("span", {}, title)), d("qk-body", ...kids)), el("figcaption", {}, l === "vi" ? "Hình mô phỏng" : "Simulated illustration"));
  const row = (label, value, hot) => d("qk-row" + (hot ? " is-hot" : ""), el("span", {}, label), el("span", {}, value));
  const tick = text => d("qk-tick", el("b", {}, "✓"), el("span", {}, text));
  const MOCK = {
    files: (l, ex) => win(l, "MetaTrader 5", d("qk-split", d("qk-menu", el("b", {}, "File"), d("", "New Chart"), d("is-hot", "Open Data Folder"), d("", "Login to Trade Account")), d("qk-tree", d("", "📁 MQL5"), d("in1", "📁 Experts"), d("in2 is-hot", "📄 " + ex), d("qk-hint", "Navigator › Expert Advisors › Refresh")))),
    connect: l => win(l, "Options", d("qk-tabs", el("span", {}, "Server"), el("span", {}, "Charts"), el("span", { class: "is-on" }, "Expert Advisors")), tick("Allow algorithmic trading"), tick("Allow WebRequest for listed URL"), d("qk-url", LICENSE_URL), d("qk-ok", "OK")),
    attach: (l, ea, sym) => { const c = d("qk-chart"); c.innerHTML = '<svg viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 92 L22 84 L40 90 L62 66 L84 74 L104 58 L128 64 L150 44 L172 56 L196 40 L220 48 L244 28 L268 36 L300 18" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
      c.prepend(el("small", {}, sym)); c.append(el("span", { class: "qk-drag" }, "⇦ " + ea)); return win(l, "MetaTrader 5", d("qk-split", d("qk-tree", d("", "Navigator"), d("in1", "Expert Advisors"), d("in2 is-hot", "⚙ " + ea)), c)); },
    inputs: (l, t, gold) => { const v = l === "vi" ? ["100.000", "Bền vững", "Thi vòng 1", "•••• •••• ••••", "USTEC", "Lệch UTC cố định"] : ["100,000", "Steady", "Evaluation step 1", "•••• •••• ••••", "USTEC", "Fixed UTC offset"];
      if (gold) v.splice(4, 2, "The5ers High Stakes", "true");
      return win(l, "Inputs", d("qk-tabs", el("span", {}, "Common"), el("span", { class: "is-on" }, "Inputs")), t.inputs.map((x, i) => row(x[0].replace(/"/g, ""), v[i], i === 3)), d("qk-ok", "OK")); },
    panel: (l, sym) => win(l, sym, d("qk-pn", d("qk-live", el("i"), el("b", {}, l === "vi" ? "HỆ THỐNG ĐANG CHẠY" : "SYSTEM IS RUNNING")), d("qk-lic", (l === "vi" ? "Giấy phép: " : "License: ") + "..."), d("qk-grp", l === "vi" ? "Lệnh do hệ thống đánh" : "Trades by the system"), d("qk-grp is-dim", l === "vi" ? "Không phải của hệ thống" : "Not by the system"), d("qk-off", l === "vi" ? "TẮT HỆ THỐNG" : "TURN OFF"), d("qk-algo", "▶ Algo Trading")))
  };
  const ART = ["img/hero/compass-m.webp", "img/pz/di-san.webp", "img/qt/earth.webp", "img/qt/discipline.webp", "img/hero/saturn-m.webp", "img/pz/khoi-hanh.webp", "img/qt/time.webp"];
  const W = {
    vi: { hello: "Chào mừng bạn đến với", sub: "Bạn đã chọn kỷ luật thay cho cảm xúc. Bảy bước dưới đây đưa hệ thống vào hoạt động, mỗi lần một bước, rõ ràng và chắc chắn.", start: "Bắt đầu cài đặt", back: "← Quay lại", next: "Bước tiếp theo →", done: "Hoàn tất ✓", of: "Chặng {a} / {b}",
      names: ["Chuẩn bị", "Chép tệp", "Kết nối", "Biểu đồ", "Kích hoạt", "Kiểm tra", "Vận hành"], heads: ["Trước khi cài", "Tải tệp và chép vào MT5", "Kết nối máy chủ cấp phép", "Gắn hệ thống lên biểu đồ", "Lấy mã và điền thông số", "Kiểm bảng trên biểu đồ", "Vận hành hằng ngày"] },
    en: { hello: "Welcome to", sub: "You chose discipline over emotion. Seven steps will bring the system to life, one at a time, clearly and surely.", start: "Start the setup", back: "← Back", next: "Next step →", done: "Finish ✓", of: "Stage {a} / {b}",
      names: ["Prepare", "Copy file", "Connect", "Chart", "Activate", "Check", "Operate"], heads: ["Before you start", "Download and copy into MT5", "Connect the license server", "Attach the system to a chart", "Get your code and set inputs", "Check the panel", "Daily operation"] }
  };
  // Đi từng bước; hai ô "download" và "activate" là phần tải tệp và xin mã của khách.
  const guide = (sys, tabs, plan, download, activate) => {
    const box2 = el("div", { class: "qk-guide" }), get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
    let lang = get("qk_lang"), at = Math.min(6, Math.max(0, Number(get("qk_step")) || 0));
    if (lang !== "vi" && lang !== "en") lang = document.documentElement.lang === "en" ? "en" : "vi";
    const show = scroll => {
      const gold = sys === "gold", l = lang, t = gold ? Object.assign({}, T[l], T[l].gold) : T[l], w = W[l], name = gold ? "Quant Trading — GOLD" : "Quant Trading — NASDAQ", sym = gold ? "XAUUSD" : "USTEC";
      const ex = name.replace(" ", "") + (l === "en" ? "_EN.ex5" : ".ex5"), ea = ex.replace(".ex5", "");
      const lg = (v, label) => el("button", { type: "button", class: "qk-lg" + (l === v ? " is-on" : ""), "aria-pressed": String(l === v), onclick: () => { lang = v; keep("qk_lang", v); show(); } }, label);
      const go = i => { at = i; keep("qk_step", i); show(true); };
      const lead = ([title, ...text]) => [el("h3", {}, title), text.map(p)];
      const PAGES = [
        () => [el("ul", { class: "qk-checks" }, t.before.map(x => el("li", {}, x)))],
        () => [download, lead(t.s1), MOCK.files(l, ex)],
        () => [lead(t.s2.slice(0, 2)), el("ul", { class: "qk-dots" }, el("li", {}, t.s2[2]), el("li", {}, t.s2[3], el("br"), code(LICENSE_URL)), el("li", {}, t.s2[4])), MOCK.connect(l)],
        () => [lead(t.s3), MOCK.attach(l, ea, sym)],
        () => [activate, el("h3", {}, t.s4[0]), table(t.head, t.inputs), p(t.s4[1]), MOCK.inputs(l, t, gold)],
        () => [lead(t.s5), MOCK.panel(l, sym)],
        () => [sub(t.hoursT, d("qk-hours", t.hours.map(([season, a, b]) => d("qk-hour", el("b", {}, season), el("small", {}, t.hoursK[0]), el("strong", {}, a), el("small", {}, t.hoursK[1]), el("strong", {}, b)))), p(t.hoursNote)), sub(t.panelT, dots(t.panel)), sub(t.switchT, dots(t.sw)), sub(t.fixT, table(t.fixHead, t.fix))]];
      const stage = el("section", { class: "qk-stage" },
        d("qk-art", el("img", { src: ART[at], alt: "", decoding: "async" }), d("qk-art-t", el("small", {}, w.of.replace("{a}", at + 1).replace("{b}", 7)), el("h2", {}, w.heads[at]))),
        d("qk-page", PAGES[at]()),
        d("qk-nav", at > 0 ? el("button", { type: "button", class: "btn btn-ghost", onclick: () => go(at - 1) }, w.back) : el("span"), el("button", { type: "button", class: "btn btn-primary", onclick: () => go(at < 6 ? at + 1 : 0) }, at < 6 ? w.next : w.done)));
      const fill = el("i"); fill.style.width = (at / 6 * 100) + "%";
      const rail = el("nav", { class: "qk-rail" }, d("qk-line", fill), w.names.map((n, i) => el("button", { type: "button", class: i === at ? "is-on" : i < at ? "is-past" : "", "aria-current": i === at ? "step" : null, onclick: () => go(i) }, num(i < at ? "✓" : String(i + 1)), el("span", {}, n))));
      box2.setAttribute("lang", l);
      box2.replaceChildren(
        el("header", { class: "qk-hero" }, d("qk-lang", lg("vi", "Tiếng Việt"), lg("en", "English")), el("span", { class: "qk-eyebrow" }, "Quant Trading"), el("p", { class: "qk-hello" }, w.hello), el("h1", {}, name), el("p", { class: "qk-intro" }, w.sub), tabs,
          d("qk-cta", el("button", { type: "button", class: "btn btn-primary", onclick: () => stage.scrollIntoView({ behavior: "smooth", block: "start" }) }, w.start), el("span", { class: "qk-plan" }, t.plan + plan)), el("small", { class: "qk-ver" }, t.title)),
        rail, stage,
        el("aside", { class: "qk-notice" }, el("h2", {}, t.noteT), dots(t.notes), el("p", { class: "qk-soft" }, "© 2026 wistonecapital.com")));
      const on = rail.querySelector(".is-on"); if (on) requestAnimationFrame(() => { rail.scrollLeft = on.offsetLeft - rail.clientWidth / 2 + on.clientWidth / 2; });
      if (scroll) rail.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    show();
    return box2;
  };

  async function customer(root, sb) {
    const s = await sb.auth.getSession(), ss = s.data && s.data.session;
    if (!ss) { root.replaceChildren(box("Khu Quant Trading", el("p", {}, "Đăng nhập bằng tài khoản đã mua để xem hướng dẫn, tải tệp và nhắn admin."), el("button", { type: "button", class: "btn btn-primary", onclick: () => { if (window.WC && WC.setNext) WC.setNext("qt-khach.html"); location.href = "account.html"; } }, "Đăng nhập"))); return; }
    let me;
    try { me = await call(sb, "qt_my"); } catch (e) { root.replaceChildren(box("Khu Quant Trading", el("p", {}, "Khu này đang được mở. Vui lòng quay lại sau."))); return; }
    const reqs = el("div"), msgs = el("div");
    let sys = "capital";
    const paint = () => {
      reqs.replaceChildren(...me.requests.filter(r => (r.product || "capital") === sys).map(r => el("div", { class: "qk-req is-" + r.status }, el("p", {}, el("b", {}, r.status === "done" ? "Mã kích hoạt của bạn" : r.status === "rejected" ? "Yêu cầu chưa được chấp nhận" : "Đang chờ admin cấp mã"), " · " + PNAME(r) + " · MT5 " + r.login + " · " + when(r.at)),
        r.code ? el("p", {}, el("code", { class: "qk-code" }, r.code), el("button", { type: "button", class: "btn btn-sm btn-ghost", onclick: ev => { navigator.clipboard.writeText(r.code); ev.target.textContent = "Đã chép"; } }, "Chép mã")) : null, r.note ? el("p", { class: "qk-soft" }, r.note) : null)));
      msgs.replaceChildren(chat(me.messages, false));
    };
    const reload = async () => { me = await call(sb, "qt_my"); paint(); };
    const contact = box("Nhắn tin với admin", msgs, form("Gửi tin nhắn", el("textarea", { name: "body", rows: "3", maxlength: "1000", required: true, "aria-label": "Nội dung tin nhắn", placeholder: "Nhập nội dung cần hỗ trợ" }), async f => { await call(sb, "qt_send", { p_body: f.body.value }); f.reset(); await reload(); return "Đã gửi. Admin sẽ trả lời ngay tại đây."; }));
    const head = el("header", { class: "qk-head" }, el("h1", {}, "Khu Quant Trading"), el("p", { class: "qk-soft" }, me.ok ? "Gói của bạn: " + ([me.plan && "Capital " + me.plan, me.gold && "Gold " + me.gold].filter(Boolean).join(" · ") || "Quản trị") : "Tài khoản này chưa có gói Quant Trading."));
    if (!me.ok) { root.replaceChildren(head, box("Chưa có gói", el("p", {}, "Hướng dẫn, tệp cài đặt và kích hoạt dành cho khách đã mua hoặc thành viên Supreme còn hạn."), el("a", { class: "btn btn-primary", href: "quant-trading.html#goi" }, "Xem gói Quant Trading")), contact); }
    else {
      const listBox = el("div"), note = el("p", { class: "qk-note", role: "status" });
      // Một giao diện cho cả hai hệ thống: chọn Capital hoặc Gold, tệp tải và yêu cầu mã theo đúng hệ đã chọn.
      // Supreme được cả hai. me.gold chỉ có sau SQL v76, nên thành viên Supreme và admin được nhận ra cả khi chưa chạy.
      const supreme = /^Supreme/.test(me.plan || ""), admin = !me.plan && !me.gold;
      const owned = [(me.plan || admin) && ["capital", me.plan || "Quản trị"], (me.gold || supreme || admin) && ["gold", me.gold || me.plan || "Quản trị"]].filter(Boolean);
      const holder = el("div"), keep = v => { try { localStorage.setItem("qk_sys", v); } catch (e) { } };
      let want = null; try { want = localStorage.getItem("qk_sys"); } catch (e) { }
      const render = id => {
        sys = id;
        const gold = id === "gold", name = gold ? "Quant Trading — GOLD" : "Quant Trading — NASDAQ", list = el("div"), note = el("p", { class: "qk-note", role: "status" });
        const tabs = owned.length < 2 ? null : el("div", { class: "qk-sys", role: "group", "aria-label": "Chọn hệ thống" }, owned.map(([k]) => el("button", { type: "button", class: "qk-lg" + (k === id ? " is-on" : ""), "aria-pressed": String(k === id), onclick: () => { keep(k); render(k); } }, k === "gold" ? "Quant Trading — GOLD" : "Quant Trading — NASDAQ")));
        holder.replaceChildren(guide(id, tabs, owned.find(o => o[0] === id)[1],
          el("div", { class: "qk-act" }, el("h3", {}, "Tải về"), list, note, el("p", { class: "qk-soft" }, "Tệp chỉ dành cho bạn. Không sao chép, chuyển giao hay dịch ngược; vi phạm sẽ bị khóa mã.")),
          el("div", { class: "qk-act" }, el("h3", {}, "Yêu cầu cấp mã " + name), el("p", {}, "Nhập số tài khoản MT5" + (gold ? "" : " demo") + " rồi bấm nút. Admin cấp mã thủ công, mã sẽ hiện ngay tại đây."), el("p", {}, el("b", {}, "Admin chỉ duyệt mã cho nhà giao dịch cá nhân. "), gold ? "Bạn nhận tệp chạy (.ex5), không nhận mã nguồn." : "Tài khoản quỹ chỉ được duyệt khi đã mua gói quỹ. Gói cá nhân nhận tệp chạy (.ex5), không nhận mã nguồn; mã nguồn của gói quỹ do admin giao riêng."), reqs,
            form("Yêu cầu admin cấp mã", [el("input", { name: "login", inputmode: "numeric", pattern: "[0-9]{3,15}", required: true, placeholder: "Số tài khoản MT5", "aria-label": "Số tài khoản MT5" }), el("input", { name: "broker", maxlength: "64", placeholder: "Tên sàn hoặc máy chủ", "aria-label": "Tên sàn hoặc máy chủ" }), el("label", { class: "qk-soft" }, el("input", { type: "checkbox", name: "own", required: true }), gold ? " Đây là tài khoản cá nhân của tôi." : " Đây là tài khoản cá nhân của tôi, hoặc tôi đã mua gói quỹ cho tài khoản này.")], async f => { await call(sb, "qt_activate", Object.assign({ p_login: f.login.value.trim(), p_broker: f.broker.value }, gold ? { p_product: "gold" } : {})); f.reset(); await reload(); return "Đã gửi yêu cầu cho admin."; }))));
        paint();
        files(sb).then(fs => { const mine = fs.filter(f => /gold/i.test(f.name) === gold);
          list.replaceChildren(...(mine.length ? mine.map(f => el("button", { type: "button", class: "btn btn-ghost qk-file", onclick: () => download(sb, f.name, note) }, "Tải " + f.name)) : [el("p", { class: "qk-soft" }, "Admin chưa đăng tệp. Nhắn admin ở mục bên dưới để nhận.")])); },
          () => { note.textContent = "Chưa đọc được danh sách tệp."; });
      };
      root.replaceChildren(holder, contact);
      render((owned.find(o => o[0] === want) || owned[0])[0]);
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
      box("Tệp khách được tải", el("p", { class: "qk-soft" }, "Chỉ đăng bản bán có khóa (WistoneCapital.ex5, WistoneGold.ex5). Chạy SQL v76 TRƯỚC khi đăng tệp Gold."), ...fs.map(x => el("p", {}, x.name + " ", el("button", { type: "button", class: "btn btn-sm btn-ghost", onclick: async () => { if (!confirm("Xóa tệp " + x.name + "?")) return; const r = await sb.storage.from("qt-files").remove([x.name]); if (r.error) note.textContent = r.error.message; else again(); } }, "Xóa"))), upload, note),
      el("p", {}, el("a", { class: "btn btn-ghost", href: "https://license.wistonecapital.com/", target: "_blank", rel: "noopener" }, "Mở trang tạo mã"), " ", el("button", { type: "button", class: "btn btn-ghost", onclick: again }, "Làm mới")),
      ...(rows.length ? rows.map(u => box((u.name || u.email) + (u.plan ? " · Capital " + u.plan : "") + (u.gold ? " · Gold " + u.gold : "") + (u.plan || u.gold ? "" : " · chưa mua"),
        el("p", { class: "qk-soft" }, u.email + (u.zalo ? " · Zalo " + u.zalo : "")),
        u.plan && u.gold ? null : form("Cấp quyền cho khách này", el("select", { name: "g", "aria-label": "Gói cấp quyền" }, el("option", { value: "quant-1y:365" }, "Quant Trading · 1 năm"), el("option", { value: "quant-3y:1095" }, "Quant Trading · 3 năm"), el("option", { value: "quant-life:" }, "Quant Trading · Trọn đời"), el("option", { value: "gold-1y:365" }, "Quant Trading — GOLD · 1 năm"), el("option", { value: "gold-3y:1095" }, "Quant Trading — GOLD · 3 năm"), el("option", { value: "gold-life:" }, "Quant Trading — GOLD · Trọn đời")), async f => {
          const [prod, days] = f.g.value.split(":");
          if (!confirm("Cấp " + f.g.selectedOptions[0].text + " cho " + u.email + " (không thu tiền)?")) return "";
          const r = await sb.rpc("admin_grant_access", { p_email: u.email, p_product: prod, p_days: days ? Number(days) : null }); if (r.error) return "Chưa cấp được: " + r.error.message;
          again(); }),
        ...u.requests.map(r => r.status === "waiting"
          ? el("div", { class: "qk-req is-waiting" }, el("p", {}, "Chờ mã " + PNAME(r) + ": MT5 " + r.login + " · " + r.broker + " · " + when(r.at)),
              el("p", { class: "qk-soft" }, "Chỉ duyệt tài khoản cá nhân. Tài khoản quỹ: chỉ duyệt khi khách đã trả đủ giá gói quỹ trọn đời (222.000.000đ)."),
              form("Gửi cho khách", [el("input", { name: "code", maxlength: "32", placeholder: "Dán mã kích hoạt", "aria-label": "Mã kích hoạt" }), el("input", { name: "note", maxlength: "500", placeholder: "Ghi chú (bắt buộc nếu từ chối)", "aria-label": "Ghi chú" })], async f => { await call(sb, "qt_admin_code", { p_id: r.id, p_code: f.code.value, p_note: f.note.value }); again(); }))
          : el("p", { class: "qk-soft" }, (r.status === "done" ? "Đã cấp " + r.code : "Đã từ chối") + " · " + PNAME(r) + " · MT5 " + r.login + " · " + when(r.at))),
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
