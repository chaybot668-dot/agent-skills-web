/* Danh mục quyền lợi Supreme: MỘT nguồn dữ liệu duy nhất cho thẻ gói (supreme.js), trang giới thiệu (supreme.html) và bảng so sánh.
   Không chứa giá, khuyến mãi hay thời hạn thanh toán: những thứ đó vẫn lấy từ máy chủ (supreme_offer, create-payment).
   Mỗi quyền lợi: id, from (gói đầu tiên có), on (bật/tắt), order (thứ tự hiển thị), vi/en (mô tả), plan (mô tả riêng theo gói nếu khác).
   hi: true = quyền lợi nổi bật, đứng đầu danh sách trên thẻ gói.
   Gói cao kế thừa gói thấp: quyền lợi chỉ khai báo MỘT lần ở gói đầu tiên có nó, không cộng dồn trùng.
   Muốn thêm/sửa/ẩn một quyền lợi: sửa đúng một dòng trong ITEMS, không đụng tới giao diện.
   Sau này có thể thay ITEMS bằng dữ liệu đọc từ bảng cơ sở dữ liệu (xem báo cáo kế hoạch), cấu trúc dòng giữ nguyên. */
(function () {
  "use strict";
  var ORDER = ["sp1", "sp3", "spl"], RANK = { sp1: 1, sp3: 2, spl: 3 };

  /* kind: "base" = quyền lợi hiện có từ trước (giữ nguyên) | "new" = quyền lợi theo brief nâng cấp (cần phê duyệt cuối của chủ sở hữu) */
  var ITEMS = [
    /* ---- Quyền lợi hiện có, giữ nguyên nội dung ---- */
    { id: "lounge", hi: true, from: "sp1", on: true, order: 10, kind: "base", vi: "Vào phòng trao đổi Supreme Lounge: nhận thông báo trực tiếp và thảo luận cùng các thành viên", en: "Supreme Lounge: live announcements and discussion with members" },
    { id: "entries", hi: true, from: "sp1", on: true, order: 20, kind: "base", vi: "Xem các điểm vào lệnh ADMIN chia sẻ khi chính họ đầu tư", en: "See the entry points the ADMIN shares when investing" },
    { id: "views", from: "sp1", on: true, order: 30, kind: "base", vi: "Kinh nghiệm, góc nhìn và tầm nhìn dài hạn được chia sẻ thường xuyên", en: "Experience, views and long-term outlook shared regularly" },
    { id: "trends", from: "sp1", on: true, order: 40, kind: "base", vi: "Định hướng danh mục theo xu hướng tương lai: bán dẫn, AI, phần cứng, y tế, chăm sóc sức khỏe", en: "Portfolio direction by future trends: semiconductors, AI, hardware, healthcare, wellness" },
    { id: "classroom", from: "sp1", on: true, order: 50, kind: "base", vi: "Video riêng tư theo lộ trình của đội ngũ ADMIN, xem qua link ADMIN gửi", en: "Private videos on the ADMIN team's learning path, watched via the link ADMIN sends" },
    /* ---- Học nhóm, video, Indicator: chung cho cả ba gói (theo brief) ---- */
    { id: "group10", from: "sp1", on: true, order: 70, kind: "new", vi: "Tham gia 10 buổi học nhóm", en: "Join 10 group learning sessions" },
    { id: "method", from: "sp1", on: true, order: 80, kind: "new", vi: "Tiếp cận kiến thức và phương pháp đầu tư thông qua chương trình học nhóm", en: "Access investing knowledge and methods through the group program" },
    { id: "replay", hi: true, from: "sp1", on: true, order: 90, kind: "new", vi: "Xem lại video và bản tóm tắt sau mỗi buổi học được ghi hình", en: "Rewatch recordings and recaps after each recorded session" },
    { id: "private", hi: true, from: "sp1", on: true, order: 100, kind: "new", vi: "Xem video riêng tư (YouTube) qua đúng email bạn đăng ký, được ADMIN cấp quyền xem", en: "Private video (YouTube) viewed through the email you registered, with viewing access granted by ADMIN" },
    { id: "indicator", from: "sp1", on: true, order: 110, kind: "new", vi: "Sử dụng Công cụ chỉ báo riêng trong thời hạn thành viên", en: "Use the proprietary Indicator during your membership",
      plan: { sp1: { vi: "Công cụ chỉ báo riêng trên TradingView và các nền tảng được hỗ trợ, trong thời hạn thành viên 1 năm", en: "Proprietary Indicator on TradingView and other supported platforms, for the 1-year membership" }, sp3: { vi: "Công cụ chỉ báo riêng trên TradingView và các nền tảng được hỗ trợ, trong thời hạn thành viên 3 năm", en: "Proprietary Indicator on TradingView and other supported platforms, for the 3-year membership" }, spl: { vi: "Công cụ chỉ báo riêng trên TradingView và các nền tảng được hỗ trợ, trọn đời theo điều kiện thành viên", en: "Proprietary Indicator on TradingView and other supported platforms, for life per membership terms" } } },
    { id: "auto", from: "sp1", on: true, order: 60, kind: "new", vi: "Quant Trading — NASDAQ và Quant Trading — GOLD theo thời hạn thành viên, chỉ cho nhà giao dịch cá nhân", en: "Quant Trading — NASDAQ and Quant Trading — GOLD for your membership term, individual traders only",
      plan: { sp1: { vi: "Quant Trading — NASDAQ và Quant Trading — GOLD trong 1 năm, cho giao dịch cá nhân", en: "Quant Trading — NASDAQ and Quant Trading — GOLD for 1 year, for individual trading" }, sp3: { vi: "Quant Trading — NASDAQ và Quant Trading — GOLD trong 3 năm, cho giao dịch cá nhân", en: "Quant Trading — NASDAQ and Quant Trading — GOLD for 3 years, for individual trading" }, spl: { vi: "Quant Trading — NASDAQ và Quant Trading — GOLD trọn đời, cho giao dịch cá nhân", en: "Quant Trading — NASDAQ and Quant Trading — GOLD for life, for individual trading" } } },
    /* ---- Thêm ở gói 3 năm ---- */
    { id: "one5", from: "sp3", on: true, order: 120, kind: "new", vi: "05 buổi đào tạo cá nhân 1:1", en: "5 personal 1:1 training sessions" },
    { id: "talk", from: "sp3", on: true, order: 130, kind: "new", vi: "Trao đổi trực tiếp về kiến thức và phương pháp đầu tư của từng thành viên", en: "Direct discussion of each member's investing knowledge and methods" },
    { id: "pf_help", hi: true, from: "sp3", on: true, order: 140, kind: "new", vi: "Hỗ trợ phân tích và xây dựng danh mục đầu tư", en: "Support analysing and building an investment portfolio" },
    { id: "post", hi: true, from: "sp3", on: true, order: 150, kind: "new", vi: "Được đăng bài, gửi câu hỏi hoặc danh sách khoản đầu tư để ADMIN góp ý", en: "Right to post, ask questions or present a portfolio for expert feedback" },
    { id: "alloc", hi: true, from: "sp3", on: true, order: 160, kind: "new", vi: "Trao đổi về cơ cấu danh mục và chiến lược phân bổ vốn, trong phạm vi dịch vụ được phê duyệt", en: "Discuss portfolio structure and capital allocation, within the approved service scope" },
    { id: "recap_priv", hi: true, from: "sp3", on: true, order: 170, kind: "new", vi: "Video tóm tắt riêng tư từ các buổi học được ghi hình mà bạn có quyền tham gia", en: "Private recap videos from recorded sessions you are entitled to join" },
    /* ---- Thêm ở gói trọn đời ---- */
    { id: "one10", from: "spl", on: true, order: 180, kind: "new", vi: "Thêm 05 buổi 1:1, tổng cộng 10 buổi đào tạo cá nhân 1:1", en: "5 more 1:1 sessions, 10 personal 1:1 training sessions in total" },
    { id: "extra", from: "spl", on: true, order: 190, kind: "new", vi: "Có thể bổ sung buổi học nhóm hoặc 1:1 tùy nhu cầu kiến thức và vấn đề thực tế, thống nhất trong quá trình đào tạo", en: "Extra group or 1:1 sessions may be added by knowledge needs and real issues, agreed during training" },
    { id: "deep", hi: true, from: "spl", on: true, order: 200, kind: "new", vi: "Hỗ trợ giải quyết các vấn đề đầu tư ở mức chuyên sâu hơn", en: "Support with investing issues at a deeper level" },
    { id: "pf_deep", hi: true, from: "spl", on: true, order: 210, kind: "new", vi: "Phân tích chuyên sâu danh mục đầu tư", en: "In-depth portfolio analysis" },
    { id: "pf_rebal", hi: true, from: "spl", on: true, order: 220, kind: "new", vi: "Hỗ trợ xây dựng và tái cơ cấu danh mục đầu tư", en: "Support building and restructuring the portfolio" },
    { id: "mentor", hi: true, from: "spl", on: true, order: 230, kind: "new", vi: "Tham vấn danh mục của chính bạn: ADMIN góp ý hướng xử lý để bạn tham khảo và tự quyết định", en: "Consultation on your own portfolio: ADMIN offers views on how to approach it, for you to consider and decide" }
  ];

  /* Bảng so sánh: mỗi hàng một tiêu chí; cell = chữ hiển thị, true = có, false = không. Thứ tự theo brief. */
  var MATRIX = [
    { id: "term", on: true, tier: 1, order: 10, vi: "Thời hạn thành viên", en: "Membership term", c: { sp1: { vi: "1 năm", en: "1 year" }, sp3: { vi: "3 năm", en: "3 years" }, spl: { vi: "Trọn đời", en: "Lifetime" } } },
    { id: "common", on: true, tier: 1, order: 20, vi: "Quyền lợi Supreme hiện có (Lounge, video riêng tư, điểm vào lệnh, Academy kèm theo)", en: "Existing Supreme benefits (Lounge, private videos, entry points, bundled Academy)", c: { sp1: true, sp3: true, spl: true } },
    { id: "group", on: true, tier: 1, order: 30, vi: "Buổi học nhóm", en: "Group sessions", c: { sp1: { vi: "10 buổi", en: "10 sessions" }, sp3: { vi: "10 buổi (cùng 10 buổi của gói 1 năm, không cộng thêm)", en: "10 sessions (the same 10 as the 1-year plan, not added on top)" }, spl: { vi: "10 buổi (cùng 10 buổi của gói 1 năm, không cộng thêm)", en: "10 sessions (the same 10 as the 1-year plan, not added on top)" } } },
    { id: "one", on: true, tier: 2, order: 40, vi: "Buổi đào tạo 1:1", en: "1:1 training sessions", c: { sp1: false, sp3: { vi: "05 buổi", en: "5 sessions" }, spl: { vi: "10 buổi (tổng)", en: "10 sessions (total)" } } },
    { id: "more", on: true, tier: 3, order: 50, vi: "Khả năng bổ sung buổi học", en: "Extra sessions", c: { sp1: false, sp3: false, spl: { vi: "Tùy nhu cầu, thống nhất trong quá trình đào tạo", en: "By need, agreed during training" } } },
    { id: "auto", on: true, tier: 1, order: 35, vi: "Quant Trading — NASDAQ và Quant Trading — GOLD (chỉ cho cá nhân, không dùng cho quỹ)", en: "Quant Trading — NASDAQ and Quant Trading — GOLD (individuals only, not for funds)", c: { sp1: { vi: "Trong 1 năm", en: "For 1 year" }, sp3: { vi: "Trong 3 năm", en: "For 3 years" }, spl: { vi: "Trọn đời", en: "Lifetime" } } },
    { id: "post", on: true, tier: 2, order: 60, vi: "Quyền đăng bài, gửi câu hỏi, trình bày danh mục", en: "Post, ask questions, present a portfolio", c: { sp1: false, sp3: true, spl: true } },
    { id: "pf", on: true, tier: 2, order: 70, vi: "Hỗ trợ danh mục đầu tư", en: "Portfolio support", c: { sp1: false, sp3: { vi: "Hỗ trợ phân tích và xây dựng", en: "Analysis and building support" }, spl: { vi: "Phân tích chuyên sâu, xây dựng và tái cơ cấu", en: "In-depth analysis, building and restructuring" } } },
    { id: "mentor", on: true, tier: 3, order: 80, vi: "Tham vấn danh mục chuyên sâu", en: "In-depth portfolio consultation", c: { sp1: false, sp3: false, spl: true } },
    { id: "recap", on: true, tier: 1, order: 90, vi: "Video xem lại và bản tóm tắt riêng tư", en: "Private recordings and recaps", c: { sp1: true, sp3: true, spl: true } },
    { id: "ind", on: true, tier: 1, order: 100, vi: "Công cụ chỉ báo riêng", en: "Proprietary Indicator", c: { sp1: { vi: "Trong 1 năm", en: "For 1 year" }, sp3: { vi: "Trong 3 năm", en: "For 3 years" }, spl: { vi: "Trọn đời theo điều kiện thành viên", en: "For life, per membership terms" } } }
  ];

  /* Tên gói, định vị và nhãn thời hạn: giữ tên hiện có (Supreme / Supreme Elite / Supreme Legacy); đây là chữ hiển thị, KHÔNG phải giá */
  var PLANS = {
    sp1: { name: "Supreme", dur: { vi: "1 năm", en: "1 year" }, tag: { vi: "Học nền tảng, nâng khả năng và hoàn thiện cách đầu tư của bạn.", en: "Build the foundation. Develop skill. Refine your investing method." } },
    sp3: { name: "Supreme Elite", dur: { vi: "3 năm", en: "3 years" }, tag: { vi: "Dạy riêng theo nhu cầu của bạn. Phân tích và xây danh mục tốt hơn.", en: "Personalised training. Stronger analysis and portfolio building." } },
    spl: { name: "Supreme Legacy", dur: { vi: "Trọn đời", en: "Lifetime" }, tag: { vi: "Kèm kỹ hơn, cùng xây chiến lược và góp ý danh mục riêng của bạn.", en: "Deep accompaniment. Strategy development. Personalised portfolio consultation." } }
  };

  /* Ghi chú pháp lý/phạm vi hiển thị cùng bảng so sánh (cần chủ sở hữu duyệt lời văn cuối) */
  var NOTES = {
    vi: ["Nội dung đào tạo và phân tích tham khảo nhằm mục đích giáo dục, không phải tư vấn đầu tư được cấp phép, không khuyến nghị mua bán và không cam kết lợi nhuận hay kết quả đầu tư.",
      "Phần tham vấn danh mục là ý kiến chuyên môn mang tính tham khảo trên danh mục của chính thành viên; mọi quyết định mua, bán, phân bổ do thành viên tự đưa ra và tự chịu trách nhiệm. Supreme không quản lý tài sản, không giao dịch thay thành viên.",
      "Mọi trao đổi trong Supreme, kể cả các buổi 1:1 và phần góp ý về danh mục, chỉ là lời khuyên mang tính tham khảo, không phải khuyến nghị đầu tư. WISTONE CAPITAL và ADMIN từ chối trách nhiệm đối với các quyết định đầu tư và kết quả phát sinh của thành viên.",
      "Buổi học bổ sung của gói trọn đời căn cứ nhu cầu kiến thức và mức độ phức tạp của vấn đề, không phải cam kết học không giới hạn hay hỗ trợ 24/7."],
    en: ["Training and reference analysis are for education only, not licensed investment advice, not a recommendation to buy or sell, and no profit or investment result is promised.",
      "Portfolio consultation is professional opinion for reference on the member's own portfolio; every decision to buy, sell or allocate is the member's own and at their own responsibility. Supreme does not manage assets or trade on a member's behalf.",
      "Everything discussed in Supreme, including the 1:1 sessions and any portfolio comments, is advice for reference only and not an investment recommendation. WISTONE CAPITAL and ADMIN disclaim responsibility for members' investment decisions and their results.",
      "Extra lifetime sessions depend on knowledge needs and the complexity of the issue, and are not a promise of unlimited study or 24/7 support."]
  };

  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var pick = function (o, lg) { return o ? (o[lg] || o.vi) : ""; };
  var live = function (x) { return x.on !== false; };
  var byOrder = function (a, b) { return a.order - b.order; };

  /* quyền lợi chỉ có ở đúng gói này (không kế thừa) */
  function own(plan) { return ITEMS.filter(function (i) { return live(i) && i.from === plan; }).sort(byOrder); }
  /* quyền lợi hiển thị trên thẻ gói: của riêng gói + quyền lợi kế thừa nhưng có lời văn riêng theo gói (ví dụ Indicator theo thời hạn) */
  function shown(plan) { return ITEMS.filter(function (i) { return live(i) && (i.from === plan || (i.plan && i.plan[plan] && RANK[i.from] < RANK[plan])); }).sort(byOrder); }
  /* toàn bộ quyền lợi gói này được hưởng (kế thừa), mỗi quyền lợi một lần */
  function all(plan) { return ITEMS.filter(function (i) { return live(i) && RANK[i.from] <= RANK[plan]; }).sort(byOrder); }
  function text(item, plan, lg) { return pick(item.plan && item.plan[plan], lg) || pick(item, lg); }

  var CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var DASH = '<span aria-hidden="true">—</span>';

  /* Những quyền lợi đã nằm trong khung giá trị (valueHtml): không liệt kê lại ở danh sách bên dưới */
  var VALUED = { auto: 1, one5: 1, one10: 1, group10: 1, indicator: 1 };
  /* quyền lợi còn lại của gói, nổi bật đứng trước */
  function listed(plan) { return own(plan).filter(function (i) { return !VALUED[i.id]; }).sort(function (a, b) { return (b.hi ? 1 : 0) - (a.hi ? 1 : 0) || a.order - b.order; }); }
  /* Danh sách quyền lợi dạng <li>: dòng "gồm toàn bộ quyền lợi của gói dưới" + phần của gói mình (không liệt kê trùng) */
  function listHtml(plan, lg) {
    var below = { sp3: PLANS.sp1.name, spl: PLANS.sp3.name }[plan];
    var head = below ? '<li class="spb-inh">' + CHECK + "<span><b>" + esc(lg === "vi" ? "Bao gồm toàn bộ quyền lợi của " : "Includes every benefit of ") + esc(below) + "</b></span></li>" : "";
    return head + listed(plan).map(function (i) { return "<li" + (i.hi ? ' class="spb-hi"' : "") + ">" + CHECK + "<span>" + esc(text(i, plan, lg)) + "</span></li>"; }).join("");
  }

  function cell(v, lg) {
    if (v === true) return '<span class="y" aria-label="' + (lg === "vi" ? "Có" : "Included") + '">✓</span>';
    if (v === false || v == null) return '<span class="n" aria-label="' + (lg === "vi" ? "Không có" : "Not included") + '">—</span>';
    return "<span>" + esc(pick(v, lg)) + "</span>";
  }
  /* Bảng so sánh ba gói. Cột đầu là tiêu chí; mỗi ô có chữ cụ thể để đọc được trên màn hình đọc */
  var TIER_HEAD = { 1: { vi: "Có ở cả ba gói", en: "In all three plans" }, 2: { vi: "Thêm từ gói 3 năm", en: "Added from the 3-year plan" }, 3: { vi: "Chỉ có ở gói trọn đời", en: "Only in the lifetime plan" } };
  function matrixHtml(lg) {
    var rows = MATRIX.filter(live).sort(function (a, b) { return (a.tier - b.tier) || (a.order - b.order); }), last = 0, out = "";
    rows.forEach(function (r) {
      if (r.tier !== last) { last = r.tier; out += '<tr class="spb-grp"><th scope="colgroup" colspan="4">' + esc(pick(TIER_HEAD[r.tier], lg)) + "</th></tr>"; }
      out += '<tr><th scope="row">' + esc(pick(r, lg)) + "</th>" + ORDER.map(function (p) {
        var v = r.c[p], isNew = r.tier > 1 && v && RANK[p] >= r.tier;
        return '<td data-l="' + esc(PLANS[p].name) + '" class="is-' + p + (isNew ? " is-new" : "") + '">' + cell(v, lg) + "</td>";
      }).join("") + "</tr>";
    });
    return '<div class="spb-wrap" role="region" tabindex="0" aria-label="' + (lg === "vi" ? "Bảng so sánh quyền lợi ba gói Supreme" : "Supreme plan benefit comparison") + '"><table class="spb-tbl"><caption class="sr-only">' + (lg === "vi" ? "So sánh quyền lợi giữa Supreme 1 năm, 3 năm và trọn đời" : "Benefit comparison across Supreme 1 year, 3 years and lifetime") + "</caption><thead><tr><th scope=\"col\">" + (lg === "vi" ? "Quyền lợi" : "Benefit") + "</th>" +
      ORDER.map(function (p) { return '<th scope="col" class="is-' + p + '"><b>' + esc(PLANS[p].name) + "</b><small>" + esc(pick(PLANS[p].dur, lg)) + "</small></th>"; }).join("") + "</tr></thead><tbody>" + out + "</tbody></table></div>" +
      '<p class="spb-notes"><a href="terms.html#hoc-vien">' + (lg === "vi" ? "Điều khoản &amp; công bố rủi ro" : "Terms &amp; risk disclosure") + "</a></p>";
  }


  /* Buổi gặp 1:1 trực tiếp. usd/phút do chủ sở hữu quy định (Sếp, 2026-12-18); nên chuyển vào DB cùng danh mục quyền lợi.
     Số buổi tặng theo gói lấy từ count; giá trị = count x usd, KHÔNG gõ cứng số tiền. */
  var SESSION = {
    usd: 368, minutes: 60,
    gift: { sp3: { count: 5 }, spl: { count: 10 } },
    vi: {
      title: "Buổi làm việc 1:1 với ADMIN", sub: "Một giờ làm việc riêng, tập trung vào đúng những vấn đề của bạn.",
      unit: "1 buổi · 60 phút", read: "Những gì bạn nhận được",
      get: ["Đồng hành cài đặt và vận hành Quant Trading — NASDAQ và Quant Trading — GOLD trong suốt thời hạn gói Supreme của bạn, trên tài khoản cá nhân.", "ADMIN trực tiếp đồng hành giải quyết những vấn đề đặc thù và cá nhân trong đầu tư tài chính.", "Đi sâu vào giao dịch và cấu trúc thị trường: xác định điểm nghẽn và nguyên nhân.", "Thực hành tìm các vùng cung cầu mang lại giá trị, trên chính những tài sản bạn quan tâm.", "Làm việc từng bước cùng ADMIN, theo hướng ứng dụng thay vì chỉ lý thuyết."],
      giftK: "ĐẶC QUYỀN", giftN: "{n} buổi làm việc 1:1", giftV: "giá trị {v}, theo đơn giá lẻ {p} mỗi buổi", giftW: "Đã bao gồm trong giá gói, không phát sinh thêm.",
      note: "Hình thức đặt lịch và nội dung từng buổi thống nhất giữa ADMIN và thành viên.",
      cta: "Xem các gói có kèm buổi 1:1"
    },
    en: {
      title: "Private 1:1 session with the ADMIN", sub: "One hour of private work focused on your own issues.",
      unit: "1 session · 60 minutes", read: "What you receive",
      get: ["Guidance to set up and run Quant Trading — NASDAQ and Quant Trading — GOLD for the term of your Supreme plan, on your personal account.", "The ADMIN works with you directly on your specific, personal issues in financial investing.", "A deep look at trading and market structure: where the bottleneck is and why.", "Practise finding the supply and demand zones that carry value, on assets you care about.", "Work step by step with the ADMIN, applied rather than purely theoretical."],
      giftK: "PRIVILEGE", giftN: "{n} private 1:1 sessions", giftV: "value {v}, at the standalone rate of {p} per session", giftW: "Included in the plan price, nothing further to pay.",
      note: "Scheduling and the content of each session are agreed between the ADMIN and the member.",
      cta: "See the plans that include 1:1 sessions"
    }
  };
  var fmtUsd = function (n) { return "$" + Number(n).toLocaleString("en-US"); };
  var fill = function (t, o) { return t.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); };
  /* quà tặng 1:1 của một gói (null nếu gói không có) */
  function sessionGift(plan, lg) {
    var g = SESSION.gift[plan]; if (!g) return null; var L = SESSION[lg] || SESSION.vi;
    return { k: L.giftK, n: fill(L.giftN, { n: g.count }), v: fill(L.giftV, { v: fmtUsd(g.count * SESSION.usd), p: fmtUsd(SESSION.usd) }), w: L.giftW, value: g.count * SESSION.usd };
  }
  /* Mục "Buổi gặp 1:1": nằm TRƯỚC thẻ gói để người đọc biết mình nhận gì trước khi đăng ký */
  function sessionHtml(lg, anchor) {
    var L = SESSION[lg] || SESSION.vi;
    var gifts = ["sp3", "spl"].map(function (p) { var g = sessionGift(p, lg); return '<li class="is-' + p + '"><small>' + esc(PLANS[p].name) + '</small><b>' + esc(g.n) + '</b><em>' + esc(g.v) + "</em></li>"; }).join("");
    return '<section class="spb-s1 spb-sec" aria-labelledby="spbS1"><div class="spb-s1-h"><div><h3 id="spbS1">' + esc(L.title) + '</h3><p class="spb-s">' + esc(L.sub) + '</p></div><p class="spb-s1-p"><b>' + fmtUsd(SESSION.usd) + "</b><span>" + esc(L.unit) + "</span></p></div>" +
      '<h4>' + esc(L.read) + '</h4><ul class="spb-s1-g">' + L.get.map(function (x) { return "<li>" + CHECK + "<span>" + esc(x) + "</span></li>"; }).join("") + "</ul>" +
      '<div class="spb-s1-gf"><span class="spb-s1-k">' + esc(L.giftK) + "</span><ul>" + gifts + "</ul><p>" + esc(L.giftW) + "</p></div>" +
      '<p class="spb-s1-n">' + esc(L.note) + '</p><a class="spb-s1-c" href="#' + (anchor || "plans") + '">' + esc(L.cta) + "</a></section>";
  }


  /* Trọn bộ quà tặng theo gói. quant = giá niêm yết Capital + giá bán lẻ Gold (đ, USD) trên trang Quant Trading; buổi 1:1 lấy từ SESSION; Academy (acad) do trang truyền vào từ bảng giá công khai.
     Món không bán lẻ thì ghi rõ "chỉ có trong Supreme", KHÔNG gán giá. */
  var QUANT = { sp1: { vnd: 14700000, usd: 565 }, sp3: { vnd: 30600000, usd: 1176 }, spl: { vnd: 50200000, usd: 1930 } }, RATE = 26000;
  var GT = {
    vi: { only: "Chỉ có trong Supreme", inc: "Đi kèm", from: "Mở từ gói Elite", save: "Bạn tiết kiệm", saveD: "Tiền mua riêng {x} theo giá công bố, nay đã gồm trong gói.", vq: "Quant Trading — NASDAQ và Quant Trading — GOLD", vs: "60 phút mỗi buổi, giá lẻ {p}", vi: "Trên TradingView, {d}", vg: "Có video xem lại và bản tóm tắt buổi học", pay: "Giá gói", plus: "Học nhóm, công cụ chỉ báo, phòng trao đổi và video riêng tư không bán lẻ ở đâu khác.", cta: "Đăng ký {p}", pick: "Chọn gói để xem quà tặng",
      dur: { sp1: "trong 1 năm", sp3: "trong 3 năm", spl: "trọn đời" },
      it: [["Quant Trading", "Hai hệ thống giao dịch tự động: Capital (Nasdaq 100) và Gold (vàng), {d}, chỉ cho nhà giao dịch cá nhân. Không tặng cho tài khoản quỹ."], ["{n} buổi 1:1 cùng ADMIN", "Mỗi buổi 60 phút, đi thẳng vào vấn đề của bạn, kèm hướng dẫn cài đặt và vận hành Quant Trading."], ["Thư viện Academy", "Mở theo thời hạn Supreme, {d}, gồm cả tài liệu mới. Không phải mua gói riêng."], ["10 buổi học nhóm", "Trao đổi trực tiếp cùng ADMIN và thành viên, xem lại được các buổi có ghi hình."], ["Công cụ chỉ báo riêng", "Dùng trên TradingView {d}, giúp quan sát vùng giá trị."], ["Phòng trao đổi Supreme Lounge và video riêng tư", "Xem điểm vào lệnh ADMIN chia sẻ, thảo luận kín và học theo lộ trình."]] },
    en: { only: "Only in Supreme", inc: "Included", from: "From the Elite plan", save: "You save", saveD: "The published price of buying {x} separately, now included in your plan.", vq: "Quant Trading — NASDAQ and Quant Trading — GOLD", vs: "60 minutes each, {p} standalone", vi: "On TradingView, {d}", vg: "With recordings and recaps to rewatch", pay: "Plan price", plus: "Group sessions, the Indicator, the Lounge and private videos are not sold anywhere else.", cta: "Join {p}", pick: "Pick a plan to see what is included",
      dur: { sp1: "for 1 year", sp3: "for 3 years", spl: "for life" },
      it: [["Quant Trading", "Two automated trading systems, Capital (Nasdaq 100) and Gold, {d}, for individual traders only. Not included for fund accounts."], ["{n} private 1:1 sessions", "60 minutes each, straight to your own questions, with help setting up and running Quant Trading."], ["Academy library", "Opens with your Supreme term, {d}, new material included. No separate plan to buy."], ["10 group sessions", "Live discussion with the ADMIN and members, with replays of recorded sessions."], ["Proprietary Indicator", "On TradingView {d}, to help you observe value zones."], ["Supreme Lounge and private videos", "See the entries the ADMIN shares, talk in private and follow a learning path."]] }
  };
  var GI = ['<path d="M4 17l5-5 4 3 7-8"/><path d="M15 7h5v5"/>', '<circle cx="8.500" cy="8.500" r="3"/><circle cx="16.500" cy="9.500" r="2.300"/><path d="M3 19c0-3 2.500-5 5.500-5s5.500 2 5.500 5M16 14.200c2.800 0 5 1.800 5 4.300"/>', '<path d="M4 5.500c3-1 5.500-.6 8 1 2.500-1.600 5-2 8-1V18c-3-1-5.500-.6-8 1-2.500-1.600-5-2-8-1zM12 6.500V19"/>', '<path d="M4 5h16v11h-9l-4 3.500V16H4z"/>', '<path d="M4 20V10M9.300 20V5M14.600 20v-8M20 20V8"/>', '<rect x="4" y="10" width="16" height="10" rx="2"/><path d="M8 10V7.500a4 4 0 018 0V10"/>'];
  /* giá niêm yết Academy theo thời hạn gói, đọc từ bảng công khai offer. Gói 1 năm: cách mua rẻ nhất để đủ 1 năm (2 lần gói 6 tháng hoặc gói 3 năm) */
  function acadValue(o) {
    if (!o) return null;
    var one = function (k) { var m3 = 2 * (+o[k + "_m3_sale"] || 0), m6 = +o[k + "_m6_sale"] || 0; return m3 && m6 ? Math.min(m3, m6) : m3 || m6; };
    return { sp1: { vnd: one("price"), usd: one("usd") }, sp3: { vnd: +o.price_m6_sale || 0, usd: +o.usd_m6_sale || 0 }, spl: { vnd: +o.price_y1_sale || 0, usd: +o.usd_y1_sale || 0 } };
  }
  function giftValue(plan, lg, acad) {   /* các món có giá niêm yết; vi: đồng, en: USD */
    var vi = lg === "vi", s = SESSION.gift[plan], a = acad && acad[plan];
    var v = { quant: vi ? QUANT[plan].vnd : QUANT[plan].usd, one: s ? s.count * SESSION.usd * (vi ? RATE : 1) : 0, acad: a ? (vi ? a.vnd : a.usd) || 0 : 0 };
    v.sum = v.quant + v.one + v.acad; return v;
  }
  var money = function (n, lg) { return lg === "vi" ? n.toLocaleString("vi-VN") + " đ" : fmtUsd(n); };
  /* câu giải thích số tiết kiệm: chỉ nêu đúng những món đã cộng */
  function saveNote(plan, lg, v) {
    var s = SESSION.gift[plan], x = ["Quant Trading"], L = GT[lg] || GT.vi;
    if (s) x.push(lg === "vi" ? s.count + " buổi 1:1" : s.count + " private 1:1 sessions"); if (v.acad) x.push("Academy");
    var last = x.pop(); return fill(L.saveD, { x: x.length ? x.join(", ") + (lg === "vi" ? " và " : " and ") + last : last });
  }
  /* Khung giá trị trên thẻ gói: món đáng tiền kèm giá niêm yết, rồi tổng tiền tiết kiệm */
  function valueHtml(plan, lg, acad) {
    var L = GT[lg] || GT.vi, v = giftValue(plan, lg, acad), s = SESSION.gift[plan], d = L.dur[plan];
    var rows = [[0, L.vq, d + (lg === "vi" ? ", chỉ cho cá nhân" : ", individuals only"), money(v.quant, lg)]];
    if (s) rows.push([1, fill(L.it[1][0], { n: s.count }), fill(L.vs, { p: fmtUsd(SESSION.usd) }), money(v.one, lg)]);
    rows.push([2, L.it[2][0], d, v.acad ? money(v.acad, lg) : L.inc], [4, L.it[4][0], fill(L.vi, { d: d }), L.only], [3, L.it[3][0], L.vg, L.only]);
    return '<div class="spb-v"><ul>' + rows.map(function (r) {
      return '<li class="' + (r[0] ? "" : "top") + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + GI[r[0]] + "</svg><span><b>" + esc(r[1]) + "</b><small>" + esc(r[2]) + "</small></span><em" + (/\d/.test(r[3]) ? ' class="n"' : "") + ">" + esc(r[3]) + "</em></li>";
    }).join("") + '</ul><p class="spb-v-s"><small>' + esc(L.save) + "</small><strong>" + esc(money(v.sum, lg)) + "</strong>" + (lg === "vi" ? "<i>≈ " + esc(fmtUsd(giftValue(plan, "en", acad).sum)) + " USD</i>" : "") + "<span>" + esc(saveNote(plan, lg, v)) + "</span></p></div>";
  }
  function giftHtml(lg, plan, acad, price) {
    var L = GT[lg] || GT.vi, vi = lg === "vi", v = giftValue(plan, lg, acad), s = SESSION.gift[plan];
    var val = [money(v.quant, lg), s ? money(v.one, lg) : L.from, v.acad ? money(v.acad, lg) : L.inc, L.only, L.only, L.only];
    var li = L.it.map(function (x, i) {
      var off = i === 1 && !s, n = off ? (vi ? "Buổi 1:1 cùng ADMIN" : "Private 1:1 sessions") : fill(x[0], { n: s ? s.count : "" });
      return '<li class="' + (off ? "off" : i < 3 ? "big" : "") + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + GI[i] + "</svg><div><b>" + esc(n) + "</b><span>" + esc(fill(x[1], { d: L.dur[plan] })) + "</span></div><em" + (/\d/.test(val[i]) ? ' class="n"' : "") + ">" + esc(val[i]) + "</em></li>";
    }).join("");
    return '<div class="gf"><div class="gf-t" role="group" aria-label="' + esc(L.pick) + '">' + ORDER.map(function (p) { return '<button type="button" data-gf="' + p + '" aria-pressed="' + (p === plan) + '"><b>' + esc(PLANS[p].name.replace(/^Supreme (?=.)/, "")) + "</b><small>" + esc(pick(PLANS[p].dur, lg)) + "</small></button>"; }).join("") + "</div><ul>" + li + '</ul><div class="gf-f">' + "<div><small>" + esc(L.save) + "</small><strong>" + esc(money(v.sum, lg)) + "</strong></div>" + (price ? "<div><small>" + esc(L.pay) + "</small><strong class=\"p\">" + esc(price) + "</strong></div>" : "") + '<a class="lp-btn lp-btn-gold" href="#plans"><span>' + esc(fill(L.cta, { p: PLANS[plan].name })) + "</span></a><p>" + esc(saveNote(plan, lg, v) + " " + L.plus) + "</p></div></div>";
  }

  /* Vì sao khách tìm đến Supreme. FEAT: 3 chuyển đổi lớn (Trước -> Sau). MORE: các nỗi đau còn lại, mỗi cái một dòng ngắn.
     Là nội dung giáo dục: nói về thói quen và hệ thống ra quyết định, KHÔNG cam kết lợi nhuận hay kết quả đầu tư.
     Chủ sở hữu sửa/thêm ở đây, giao diện tự cập nhật. */
  var FEAT = [
    { img: "mountain", t: { vi: "Biết lúc nào nên mua, lúc nào nên đứng ngoài", en: "Command of your market timing" },
      b: { vi: "Khi thị trường sôi động và đồng thuận cao, rất dễ tham gia ở vùng giá đã phản ánh quá nhiều kỳ vọng.", en: "When the market is exuberant and consensus is high, it is easy to enter at prices that already reflect too much expectation." },
      a: { vi: "Bạn được trang bị bộ nguyên tắc để nhận diện vùng giá nóng và quyết định khi nào nên đứng ngoài, thay vì đi theo số đông.", en: "You are equipped with principles to recognise overheated price zones and decide when to stand aside, rather than follow the crowd." } },
    { img: "psych", t: { vi: "Quyết định bằng quy trình, không bằng cảm xúc", en: "Decisions by process, not by emotion" },
      b: { vi: "Hưng phấn và lo âu làm lệch phán đoán của cả những nhà đầu tư giàu kinh nghiệm.", en: "Exhilaration and anxiety skew the judgement of even seasoned investors." },
      a: { vi: "Mỗi quyết định đi qua một quy trình có thể lặp lại, cùng nhật ký đầu tư giúp bạn nhận diện những thiên kiến của chính mình.", en: "Every decision passes through a repeatable process, with an investing journal that reveals your own biases." } },
    { img: "chess", t: { vi: "Một hệ thống ra quyết định nhất quán", en: "One consistent decision system" },
      b: { vi: "Quyết định rời rạc, thiếu tiêu chí chung, khó giải thích lý do và khó rà soát lại.", en: "Scattered decisions with no shared criteria, hard to explain and hard to review." },
      a: { vi: "Bạn xây dựng khung riêng: tiêu chí tham gia, điều kiện đứng ngoài, quản trị vốn và lý do rõ ràng cho từng quyết định.", en: "You build your own framework: entry criteria, conditions to stand aside, capital management and a clear rationale for every decision." } }
  ];
  /* Đồng hành chuyên môn: 3 điều khách nhận từ ADMIN. Điểm vào chỉ để tham khảo, không phải tín hiệu. */
  var GUIDE = [
    { k: "grp", tag: { vi: "Cả ba gói", en: "All three plans" }, t: { vi: "Các buổi học nhóm", en: "Group sessions" }, d: { vi: "10 buổi học nhóm: trao đổi trực tiếp, lắng nghe câu hỏi của các thành viên khác và quan sát ADMIN vận dụng phương pháp vào những tình huống thực tế.", en: "10 group sessions: direct discussion, hearing other members' questions and watching the ADMIN apply the method to real situations." } },
    { k: "one", tag: { vi: "Gói 3 năm và trọn đời", en: "3-year and lifetime plans" }, t: { vi: "Buổi làm việc 1:1", en: "Private 1:1 sessions" }, d: { vi: "Một giờ làm việc riêng về những vấn đề đặc thù của bạn. ADMIN cùng bạn đi từng bước: sàng lọc tài sản, xác định vùng vào lệnh để cân nhắc, đọc cấu trúc thị trường.", en: "A private hour on your own specific issues. The ADMIN works through it with you step by step: screening assets, defining entry zones to consider, reading market structure." } },
    { k: "entry", tag: { vi: "Cả ba gói", en: "All three plans" }, t: { vi: "Góc nhìn từ ADMIN", en: "The ADMIN's perspective" }, d: { vi: "Các điểm vào lệnh ADMIN công bố khi chính họ đầu tư, kèm lý do. Đây là góc nhìn để bạn học cách tư duy.", en: "The entries the ADMIN shares when investing, with the reasoning. A perspective to learn how they think." } }
  ];
  var MORE = [
    { t: { vi: "Biến động và tâm lý thị trường", en: "Volatility and market psychology" }, s: { vi: "Góc nhìn dòng tiền và chu kỳ giúp bạn giữ sự điềm tĩnh khi thị trường điều chỉnh.", en: "Cash flow and cycle perspectives help you stay composed when markets correct." } },
    { t: { vi: "Nhận diện giá trị thực", en: "Identifying real value" }, s: { vi: "Phân tích số tiền doanh nghiệp thật sự còn lại và công cụ chỉ báo riêng để tham chiếu các vùng giá trị.", en: "Free cash flow analysis and the proprietary Indicator to reference value zones." } },
    { t: { vi: "Cấu trúc thị trường", en: "Market structure" }, s: { vi: "Đọc cấu trúc giá, thanh khoản và các vùng cung cầu có ý nghĩa.", en: "Read price structure, liquidity and the supply and demand zones that matter." } },
    { t: { vi: "Quản trị vốn và rủi ro", en: "Capital and risk management" }, s: { vi: "Phân bổ vốn, duy trì tiền mặt hợp lý, hạn chế đòn bẩy và chuẩn bị kịch bản cho từng quyết định.", en: "Allocate capital, hold sensible cash, limit leverage and prepare scenarios for every decision." } },
    { t: { vi: "Bạn ít thời gian", en: "Limited time" }, s: { vi: "Công cụ chỉ báo giúp quan sát vùng giá trị hiệu quả, phù hợp với người bận rộn.", en: "The Indicator helps you observe value zones efficiently, suited to busy people." } },
    { t: { vi: "Phân tích báo cáo tài chính", en: "Financial report analysis" }, s: { vi: "Cách đọc báo cáo tài chính và số tiền doanh nghiệp thật sự còn lại. Quyết định cuối cùng luôn thuộc về bạn.", en: "How to read financial reports and free cash flow. The final decision is always yours." } },
    { t: { vi: "Hệ thống kiến thức bài bản", en: "A structured body of knowledge" }, s: { vi: "Lộ trình có cấu trúc, đi cùng một cộng đồng chung định hướng dài hạn.", en: "A structured path alongside a community with a shared long-term outlook." } },
    { t: { vi: "Vấn đề đặc thù của riêng bạn", en: "Your own specific questions" }, s: { vi: "Các buổi làm việc 1:1 (gói 3 năm và trọn đời) dành riêng cho tình huống của bạn.", en: "Private 1:1 sessions (3-year and lifetime plans) dedicated to your situation." } },
    { t: { vi: "Giai đoạn thị trường suy giảm", en: "Market downturns" }, s: { vi: "Thói quen và kế hoạch quản trị rủi ro cho những giai đoạn thị trường suy giảm sâu.", en: "Habits and a risk-management plan for deep market downturns." } },
    { t: { vi: "Kiến thức để lại", en: "A legacy of knowledge" }, s: { vi: "Nền tảng kiến thức để xây dựng tài sản và truyền đạt lại cho thế hệ kế tiếp.", en: "A knowledge foundation to build assets and pass on to the next generation." } }
  ];
  var PAINS_TXT = {
    vi: { eye: "Triết lý đầu tư", h: "Đầu tư theo quy tắc, đừng phản ứng vội", lead: "Supreme dành cho những nhà đầu tư coi trọng kỷ luật. Mỗi quyết định của bạn đều dựa trên cách phân tích rõ ràng, trong một cộng đồng học tập riêng.", before: "Thách thức", after: "Cách Supreme đồng hành", guideEye: "Đồng hành chuyên môn", guideH: "Có người hướng dẫn bạn", guideLead: "Bạn không phải tự định hướng giữa khối lượng thông tin khổng lồ. ADMIN đồng hành để bạn xác định rõ điều nên ưu tiên và điều nên tránh.", moreH: "Những khía cạnh khác Supreme đồng hành cùng bạn", fitH: "Dành cho ai", ecoH: "Hệ sinh thái Supreme", note: "",
      fit: ["Nhà đầu tư bận rộn, ưu tiên hiệu quả về thời gian", "Người xây dựng tài sản dài hạn bằng kỷ luật", "Người muốn chuyển từ quyết định theo kinh nghiệm sang một quy trình có hệ thống", "Người ưu tiên tự chủ trong phân tích thay vì phụ thuộc vào ý kiến số đông"],
      eco: [["Lớp học video", "Lộ trình có cấu trúc, ghi nhận tiến độ"], ["Công cụ chỉ báo của ADMIN", "Quan sát vùng giá trị"], ["Học nhóm", "Trao đổi trực tiếp"], ["Buổi 1:1", "Gói 3 năm và trọn đời"], ["Nhật ký đầu tư", "Nhận diện thiên kiến của chính bạn"], ["Cộng đồng tri thức", "Lounge và phòng chat riêng"], ["Góc nhìn từ ADMIN", "Điểm vào để tham khảo"], ["Academy", "Đi kèm cùng thời hạn gói"]] },
    en: { eye: "Investment philosophy", h: "Invest by system, not by reflex", lead: "Supreme is for investors who value discipline. Every decision rests on a clear analytical framework, inside a private knowledge community.", before: "The challenge", after: "How Supreme accompanies you", guideEye: "Expert accompaniment", guideH: "A guide beside you", guideLead: "You do not have to navigate an enormous volume of information alone. The ADMIN accompanies you so you are clear on what to prioritise and what to avoid.", moreH: "Other areas where Supreme accompanies you", fitH: "Who it is for", ecoH: "The Supreme ecosystem", note: "",
      fit: ["Busy investors who value time efficiency", "People building long-term wealth through discipline", "People moving from experience-based decisions to a systematic process", "People who prefer independence in analysis over dependence on the majority view"],
      eco: [["Private videos", "A structured path, watched via the ADMIN link"], ["ADMIN Indicator", "Observe value zones"], ["Group sessions", "Direct discussion"], ["1:1 sessions", "3-year and lifetime plans"], ["Investing journal", "Recognise your own biases"], ["Knowledge community", "Lounge and private chat room"], ["The ADMIN's perspective", "Entries to reference"], ["Academy", "Included for the same term"]] }
  };
  var XI = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 3l8 9-8 9-8-9z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  function painsHtml(lg) {
    var X = PAINS_TXT[lg] || PAINS_TXT.vi;
    var feat = FEAT.map(function (f, i) {
      return '<article class="spb-ft spb-rv" style="--img:url(img/lux/' + f.img + '.webp)"><span class="spb-fn" aria-hidden="true">0' + (i + 1) + "</span><h4>" + esc(pick(f.t, lg)) + '</h4><p class="spb-fb"><small>' + XI + esc(X.before) + "</small>" + esc(pick(f.b, lg)) + '</p><p class="spb-fa"><small>' + CHECK + esc(X.after) + "</small>" + esc(pick(f.a, lg)) + "</p></article>";
    }).join("");
    var more = MORE.map(function (m) {
      return '<li class="spb-mr spb-rv"><span class="spb-px">' + XI + "</span><div><b>" + esc(pick(m.t, lg)) + "</b><span>" + esc(pick(m.s, lg)) + "</span></div></li>";
    }).join("");
    return '<section class="spb-pains" aria-labelledby="spbPh"><p class="spb-eye">' + esc(X.eye) + '</p><h3 id="spbPh">' + esc(X.h) + '</h3><p class="spb-s">' + esc(X.lead) + '</p><div class="spb-fts">' + feat + "</div>" +
      '<div class="spb-guide"><p class="spb-eye">' + esc(X.guideEye) + '</p><h4 class="spb-gh">' + esc(X.guideH) + '</h4><p class="spb-s">' + esc(X.guideLead) + '</p><div class="spb-gl">' + GUIDE.map(function (g) { return '<article class="spb-g spb-rv"><span class="spb-gt">' + esc(pick(g.tag, lg)) + '</span><h5>' + esc(pick(g.t, lg)) + '</h5><p>' + esc(pick(g.d, lg)) + '</p></article>'; }).join("") + '</div></div>' + '<h4 class="spb-mh">' + esc(X.moreH) + '</h4><ul class="spb-ml">' + more + "</ul>" +
      '<div class="spb-two"><div class="spb-box is-eco"><h4>' + esc(X.ecoH) + '</h4><ul class="spb-eco">' + X.eco.map(function (x) { return "<li>" + CHECK + "<span><b>" + esc(x[0]) + "</b>" + esc(x[1]) + "</span></li>"; }).join("") + '</ul></div><div class="spb-box"><h4>' + esc(X.fitH) + "</h4><ul>" + X.fit.map(function (x) { return "<li>" + CHECK + "<span>" + esc(x) + "</span></li>"; }).join("") + "</ul></div></div>" +
      '<p class="spb-s1-n">' + esc(X.note) + "</p></section>";
  }
  /* Lướt đến đâu hiện đến đó. Không có IntersectionObserver hoặc người dùng tắt chuyển động: hiện hết ngay. */
  function observe(root) {
    var rows = (root || document).querySelectorAll(".spb-rv:not(.in)"); if (!rows.length) return;
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !("IntersectionObserver" in window)) { rows.forEach(function (r) { r.classList.add("in"); }); return; }
    document.documentElement.classList.add("spb-anim");
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: 0.25, rootMargin: "0px 0px -6% 0px" });
    rows.forEach(function (r) { io.observe(r); });
  }

  window.WC_SPB = { ITEMS: ITEMS, MATRIX: MATRIX, PLANS: PLANS, NOTES: NOTES, ORDER: ORDER, own: own, shown: shown, SESSION: SESSION, sessionGift: sessionGift, sessionHtml: sessionHtml, giftHtml: giftHtml, giftValue: giftValue, acadValue: acadValue, valueHtml: valueHtml, listed: listed, FEAT: FEAT, MORE: MORE, GUIDE: GUIDE, painsHtml: painsHtml, observe: observe, all: all, text: text, listHtml: listHtml, matrixHtml: matrixHtml, pick: pick };
})();
