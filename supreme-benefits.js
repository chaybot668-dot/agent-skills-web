/* Danh mục quyền lợi Supreme: MỘT nguồn dữ liệu duy nhất cho thẻ gói (supreme.js), trang giới thiệu (supreme.html) và bảng so sánh.
   Không chứa giá, khuyến mãi hay thời hạn thanh toán: những thứ đó vẫn lấy từ máy chủ (supreme_offer, create-payment).
   Mỗi quyền lợi: id, from (gói đầu tiên có), on (bật/tắt), order (thứ tự hiển thị), vi/en (mô tả), plan (mô tả riêng theo gói nếu khác).
   Gói cao kế thừa gói thấp: quyền lợi chỉ khai báo MỘT lần ở gói đầu tiên có nó, không cộng dồn trùng.
   Muốn thêm/sửa/ẩn một quyền lợi: sửa đúng một dòng trong ITEMS, không đụng tới giao diện.
   Sau này có thể thay ITEMS bằng dữ liệu đọc từ bảng cơ sở dữ liệu (xem báo cáo kế hoạch), cấu trúc dòng giữ nguyên. */
(function () {
  "use strict";
  var ORDER = ["sp1", "sp3", "spl"], RANK = { sp1: 1, sp3: 2, spl: 3 };

  /* kind: "base" = quyền lợi hiện có từ trước (giữ nguyên) | "new" = quyền lợi theo brief nâng cấp (cần phê duyệt cuối của chủ sở hữu) */
  var ITEMS = [
    /* ---- Quyền lợi hiện có, giữ nguyên nội dung ---- */
    { id: "lounge", from: "sp1", on: true, order: 10, kind: "base", vi: "Vào Supreme Lounge: nhận thông báo trực tiếp và thảo luận cùng các thành viên", en: "Supreme Lounge: live announcements and discussion with members" },
    { id: "entries", from: "sp1", on: true, order: 20, kind: "base", vi: "Xem các điểm vào lệnh ADMIN chia sẻ khi chính họ đầu tư", en: "See the entry points the ADMIN shares when investing" },
    { id: "views", from: "sp1", on: true, order: 30, kind: "base", vi: "Kinh nghiệm, góc nhìn và tầm nhìn dài hạn được chia sẻ thường xuyên", en: "Experience, views and long-term outlook shared regularly" },
    { id: "trends", from: "sp1", on: true, order: 40, kind: "base", vi: "Định hướng danh mục theo xu hướng tương lai: bán dẫn, AI, phần cứng, y tế, chăm sóc sức khỏe", en: "Portfolio direction by future trends: semiconductors, AI, hardware, healthcare, wellness" },
    { id: "classroom", from: "sp1", on: true, order: 50, kind: "base", vi: "Lớp học video theo lộ trình của đội ngũ ADMIN", en: "Video classroom following the ADMIN team's learning path" },
    /* ---- Học nhóm, video, Indicator: chung cho cả ba gói (theo brief) ---- */
    { id: "group10", from: "sp1", on: true, order: 70, kind: "new", vi: "Tham gia 10 buổi học nhóm", en: "Join 10 group learning sessions" },
    { id: "method", from: "sp1", on: true, order: 80, kind: "new", vi: "Tiếp cận kiến thức và phương pháp đầu tư thông qua chương trình học nhóm", en: "Access investing knowledge and methods through the group program" },
    { id: "replay", from: "sp1", on: true, order: 90, kind: "new", vi: "Xem lại video ghi hình và recap sau mỗi buổi học được ghi hình", en: "Rewatch recordings and recaps after each recorded session" },
    { id: "private", from: "sp1", on: true, order: 100, kind: "new", vi: "Truy cập video riêng tư qua tài khoản hoặc email được cấp quyền", en: "Private video access through an authorised account or email" },
    { id: "indicator", from: "sp1", on: true, order: 110, kind: "new", vi: "Sử dụng Indicator độc quyền trong thời hạn thành viên", en: "Use the proprietary Indicator during your membership",
      plan: { sp1: { vi: "Indicator độc quyền trong thời hạn thành viên 1 năm", en: "Proprietary Indicator for the 1-year membership" }, sp3: { vi: "Indicator độc quyền trong thời hạn thành viên 3 năm", en: "Proprietary Indicator for the 3-year membership" }, spl: { vi: "Indicator độc quyền trọn đời theo điều kiện thành viên", en: "Proprietary Indicator for life, per membership terms" } } },
    /* ---- Thêm ở gói 3 năm ---- */
    { id: "one5", from: "sp3", on: true, order: 120, kind: "new", vi: "05 buổi đào tạo cá nhân 1:1", en: "5 personal 1:1 training sessions" },
    { id: "talk", from: "sp3", on: true, order: 130, kind: "new", vi: "Trao đổi trực tiếp về kiến thức và phương pháp đầu tư của từng thành viên", en: "Direct discussion of each member's investing knowledge and methods" },
    { id: "pf_help", from: "sp3", on: true, order: 140, kind: "new", vi: "Hỗ trợ phân tích và xây dựng danh mục đầu tư", en: "Support analysing and building an investment portfolio" },
    { id: "post", from: "sp3", on: true, order: 150, kind: "new", vi: "Quyền đăng bài, gửi câu hỏi hoặc trình bày danh mục để nhận phản hồi chuyên môn", en: "Right to post, ask questions or present a portfolio for expert feedback" },
    { id: "alloc", from: "sp3", on: true, order: 160, kind: "new", vi: "Trao đổi về cơ cấu danh mục và chiến lược phân bổ vốn, trong phạm vi dịch vụ được phê duyệt", en: "Discuss portfolio structure and capital allocation, within the approved service scope" },
    { id: "recap_priv", from: "sp3", on: true, order: 170, kind: "new", vi: "Video recap riêng tư từ các buổi học được ghi hình mà bạn có quyền tham gia", en: "Private recap videos from recorded sessions you are entitled to join" },
    /* ---- Thêm ở gói trọn đời ---- */
    { id: "one10", from: "spl", on: true, order: 180, kind: "new", vi: "Thêm 05 buổi 1:1, tổng cộng 10 buổi đào tạo cá nhân 1:1", en: "5 more 1:1 sessions, 10 personal 1:1 training sessions in total" },
    { id: "extra", from: "spl", on: true, order: 190, kind: "new", vi: "Có thể bổ sung buổi học nhóm hoặc 1:1 tùy nhu cầu kiến thức và vấn đề thực tế, thống nhất trong quá trình đào tạo", en: "Extra group or 1:1 sessions may be added by knowledge needs and real issues, agreed during training" },
    { id: "deep", from: "spl", on: true, order: 200, kind: "new", vi: "Hỗ trợ giải quyết các vấn đề đầu tư ở mức chuyên sâu hơn", en: "Support with investing issues at a deeper level" },
    { id: "pf_deep", from: "spl", on: true, order: 210, kind: "new", vi: "Phân tích chuyên sâu danh mục đầu tư", en: "In-depth portfolio analysis" },
    { id: "pf_rebal", from: "spl", on: true, order: 220, kind: "new", vi: "Hỗ trợ xây dựng và tái cơ cấu danh mục đầu tư", en: "Support building and restructuring the portfolio" },
    { id: "mentor", from: "spl", on: true, order: 230, kind: "new", vi: "Đồng hành trong vai trò cố vấn chuyên môn, trong phạm vi dịch vụ và quy định được phê duyệt", en: "Accompaniment as an expert mentor, within the approved service scope and rules" }
  ];

  /* Bảng so sánh: mỗi hàng một tiêu chí; cell = chữ hiển thị, true = có, false = không. Thứ tự theo brief. */
  var MATRIX = [
    { id: "term", on: true, tier: 1, order: 10, vi: "Thời hạn thành viên", en: "Membership term", c: { sp1: { vi: "1 năm", en: "1 year" }, sp3: { vi: "3 năm", en: "3 years" }, spl: { vi: "Trọn đời", en: "Lifetime" } } },
    { id: "common", on: true, tier: 1, order: 20, vi: "Quyền lợi Supreme hiện có (Lounge, lớp học video, điểm vào lệnh, Academy kèm theo)", en: "Existing Supreme benefits (Lounge, video classroom, entry points, bundled Academy)", c: { sp1: true, sp3: true, spl: true } },
    { id: "group", on: true, tier: 1, order: 30, vi: "Buổi học nhóm", en: "Group sessions", c: { sp1: { vi: "10 buổi", en: "10 sessions" }, sp3: { vi: "10 buổi (cùng 10 buổi của gói 1 năm, không cộng thêm)", en: "10 sessions (the same 10 as the 1-year plan, not added on top)" }, spl: { vi: "10 buổi (cùng 10 buổi của gói 1 năm, không cộng thêm)", en: "10 sessions (the same 10 as the 1-year plan, not added on top)" } } },
    { id: "one", on: true, tier: 2, order: 40, vi: "Buổi đào tạo 1:1", en: "1:1 training sessions", c: { sp1: false, sp3: { vi: "05 buổi", en: "5 sessions" }, spl: { vi: "10 buổi (tổng)", en: "10 sessions (total)" } } },
    { id: "more", on: true, tier: 3, order: 50, vi: "Khả năng bổ sung buổi học", en: "Extra sessions", c: { sp1: false, sp3: false, spl: { vi: "Tùy nhu cầu, thống nhất trong quá trình đào tạo", en: "By need, agreed during training" } } },
    { id: "post", on: true, tier: 2, order: 60, vi: "Quyền đăng bài, gửi câu hỏi, trình bày danh mục", en: "Post, ask questions, present a portfolio", c: { sp1: false, sp3: true, spl: true } },
    { id: "pf", on: true, tier: 2, order: 70, vi: "Hỗ trợ danh mục đầu tư", en: "Portfolio support", c: { sp1: false, sp3: { vi: "Hỗ trợ phân tích và xây dựng", en: "Analysis and building support" }, spl: { vi: "Phân tích chuyên sâu, xây dựng và tái cơ cấu", en: "In-depth analysis, building and restructuring" } } },
    { id: "mentor", on: true, tier: 3, order: 80, vi: "Cố vấn chuyên sâu", en: "In-depth mentoring", c: { sp1: false, sp3: false, spl: true } },
    { id: "recap", on: true, tier: 1, order: 90, vi: "Video ghi hình và recap riêng tư", en: "Private recordings and recaps", c: { sp1: true, sp3: true, spl: true } },
    { id: "ind", on: true, tier: 1, order: 100, vi: "Indicator độc quyền", en: "Proprietary Indicator", c: { sp1: { vi: "Trong 1 năm", en: "For 1 year" }, sp3: { vi: "Trong 3 năm", en: "For 3 years" }, spl: { vi: "Trọn đời theo điều kiện thành viên", en: "For life, per membership terms" } } }
  ];

  /* Tên gói, định vị và nhãn thời hạn: giữ tên hiện có (Supreme / Supreme Elite / Supreme Legacy); đây là chữ hiển thị, KHÔNG phải giá */
  var PLANS = {
    sp1: { name: "Supreme", dur: { vi: "1 năm", en: "1 year" }, tag: { vi: "Xây dựng nền tảng. Phát triển năng lực. Hoàn thiện phương pháp đầu tư.", en: "Build the foundation. Develop skill. Refine your investing method." } },
    sp3: { name: "Supreme Elite", dur: { vi: "3 năm", en: "3 years" }, tag: { vi: "Đào tạo cá nhân hóa. Nâng cao năng lực phân tích và xây dựng danh mục đầu tư.", en: "Personalised training. Stronger analysis and portfolio building." } },
    spl: { name: "Supreme Legacy", dur: { vi: "Trọn đời", en: "Lifetime" }, tag: { vi: "Đồng hành chuyên sâu. Phát triển chiến lược. Cố vấn đầu tư cá nhân hóa.", en: "Deep accompaniment. Strategy development. Personalised mentoring." } }
  };

  /* Ghi chú pháp lý/phạm vi hiển thị cùng bảng so sánh (cần chủ sở hữu duyệt lời văn cuối) */
  var NOTES = {
    vi: ["Nội dung đào tạo và phân tích tham khảo nhằm mục đích giáo dục, không phải tư vấn đầu tư được cấp phép, không khuyến nghị mua bán và không cam kết lợi nhuận hay kết quả đầu tư.",
      "Mọi hỗ trợ danh mục và cố vấn nằm trong phạm vi dịch vụ được phê duyệt. Supreme không quản lý tài sản, không giao dịch thay thành viên.",
      "Buổi học bổ sung của gói trọn đời căn cứ nhu cầu kiến thức và mức độ phức tạp của vấn đề, không phải cam kết học không giới hạn hay hỗ trợ 24/7."],
    en: ["Training and reference analysis are for education only, not licensed investment advice, not a recommendation to buy or sell, and no profit or investment result is promised.",
      "All portfolio support and mentoring stay within the approved service scope. Supreme does not manage assets or trade on a member's behalf.",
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

  /* Danh sách quyền lợi dạng <li>: phần của gói mình + dòng "gồm toàn bộ quyền lợi của gói dưới" (không liệt kê trùng) */
  function listHtml(plan, lg) {
    var below = { sp3: PLANS.sp1.name, spl: PLANS.sp3.name }[plan];
    var head = below ? '<li class="spb-inh">' + CHECK + "<span><b>" + esc(lg === "vi" ? "Bao gồm toàn bộ quyền lợi của " : "Includes every benefit of ") + esc(below) + (lg === "vi" ? ", gồm cả 10 buổi học nhóm" : ", including the 10 group sessions") + "</b></span></li>" : "";
    var mine = shown(plan);
    /* gói 1 năm: tách các quyền lợi hiện có (nền tảng) khỏi phần học tập mới */
    var sg = sessionGift(plan, lg), gl = sg ? '<li class="spb-gift">' + CHECK + "<span><small>" + esc(sg.k) + "</small><b>" + esc(sg.n) + "</b><em>" + esc(sg.v) + "</em></span></li>" : "";
    return head + gl + mine.map(function (i) { return "<li>" + CHECK + "<span>" + esc(text(i, plan, lg)) + "</span></li>"; }).join("");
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
      '<ul class="spb-notes">' + NOTES[lg].map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>";
  }


  /* Buổi gặp 1:1 trực tiếp. usd/phút do chủ sở hữu quy định (Sếp, 2026-12-18); nên chuyển vào DB cùng danh mục quyền lợi.
     Số buổi tặng theo gói lấy từ count; giá trị = count x usd, KHÔNG gõ cứng số tiền. */
  var SESSION = {
    usd: 368, minutes: 60,
    gift: { sp3: { count: 5 }, spl: { count: 10 } },
    vi: {
      title: "Buổi gặp 1:1 trực tiếp với ADMIN", sub: "Một giờ làm việc riêng, tập trung vào đúng vấn đề của bạn.",
      unit: "1 buổi · 60 phút", read: "Đọc kỹ trước khi đăng ký: bạn sẽ nhận được gì",
      get: ["ADMIN trực tiếp giải quyết những vấn đề nhỏ và cá nhân của riêng bạn trong đầu tư tài chính.", "Đi vào giao dịch và cấu trúc thị trường: bạn đang vướng ở đâu, vì sao.", "Học cách tìm vùng cung cầu mang lại giá trị, áp dụng trên chính tài sản bạn quan tâm.", "Cầm tay chỉ việc: làm cùng bạn từng bước thay vì chỉ giải thích lý thuyết."],
      giftK: "QUÀ TẶNG", giftN: "{n} buổi gặp 1:1", giftV: "trị giá {v} theo giá {p} một buổi", giftW: "Đã nằm sẵn trong giá gói, không phải trả thêm.",
      note: "Nội dung đào tạo cá nhân, không phải tư vấn đầu tư được cấp phép, không khuyến nghị mua bán, không cam kết lợi nhuận. Hình thức đặt lịch và nội dung từng buổi thống nhất giữa ADMIN và thành viên.",
      cta: "Xem các gói có kèm buổi 1:1"
    },
    en: {
      title: "Live 1:1 session with the ADMIN", sub: "One hour of private work focused on your own issues.",
      unit: "1 session · 60 minutes", read: "Read before you sign up: what you will receive",
      get: ["The ADMIN works directly on your own small, personal issues in financial investing.", "Go into trading and market structure: where you are stuck and why.", "Learn to find the supply and demand zones that carry value, applied to assets you care about.", "Hands-on guidance: done step by step with you, not just theory."],
      giftK: "INCLUDED GIFT", giftN: "{n} one-on-one sessions", giftV: "worth {v} at {p} per session", giftW: "Already inside the plan price, nothing more to pay.",
      note: "Personal training, not licensed investment advice, no recommendation to buy or sell, no promise of profit. Scheduling and the content of each session are agreed between the ADMIN and the member.",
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


  /* Vì sao khách tìm đến Supreme: vấn đề thật họ gặp -> điều họ sẽ học cách làm. Là nội dung giáo dục, KHÔNG cam kết kết quả.
     Chủ sở hữu sửa/thêm nhóm hoặc mục ở đây, giao diện tự cập nhật. */
  var PAINS = [
 {
  "g": {
   "vi": "Những sai lầm bạn sẽ học cách tránh",
   "en": "Mistakes you will learn to avoid"
  },
  "items": [
   {
    "t": {
     "vi": "Đu đỉnh vì FOMO",
     "en": "Chasing tops out of FOMO"
    },
    "p": {
     "vi": "Giá tăng phi mã, đám đông reo hò, bạn mua ở mức giá tệ nhất.",
     "en": "Prices surge, the crowd cheers and you buy at the worst price."
    },
    "w": {
     "vi": "Khi cả đám đông hô hào mua một tài sản đang tăng nóng, bạn học luật chơi và cách quan sát để không lao theo.",
     "en": "When the whole crowd is shouting to buy a red-hot asset, you learn the rules and how to observe so you do not rush in."
    }
   },
   {
    "t": {
     "vi": "Bán đáy vì sợ hãi",
     "en": "Selling the bottom out of fear"
    },
    "p": {
     "vi": "Thị trường giảm sâu và bạn bán tài sản tốt với giá rẻ.",
     "en": "The market falls hard and you sell good assets cheaply."
    },
    "w": {
     "vi": "Học góc nhìn dòng tiền và chu kỳ để đánh giá bối cảnh và rèn sự bình tĩnh.",
     "en": "Learn cash flow and cycle views to assess the context and train calm."
    }
   },
   {
    "t": {
     "vi": "Mua theo dự đoán, đoán mò",
     "en": "Buying on predictions and guesses"
    },
    "p": {
     "vi": "Mua vì cảm giác \"chắc nó sẽ tăng\", không có tiêu chí nào.",
     "en": "Buying on a hunch that it will rise, with no criteria."
    },
    "w": {
     "vi": "Học cách quyết định theo tiêu chí rõ ràng và xác suất thay vì linh cảm. Không ai chắc thắng.",
     "en": "Learn to decide by clear criteria and probabilities instead of hunches. Nobody wins every time."
    }
   },
   {
    "t": {
     "vi": "Mua theo cảm xúc",
     "en": "Buying on emotion"
    },
    "p": {
     "vi": "Tham lam khi phấn khích, hoảng loạn khi lo lắng.",
     "en": "Greedy when excited, panicked when worried."
    },
    "w": {
     "vi": "Có quy trình lặp lại được để tách cảm xúc ra khỏi quyết định.",
     "en": "Have a repeatable process that separates emotion from the decision."
    }
   },
   {
    "t": {
     "vi": "Mua theo người khác",
     "en": "Buying because someone else did"
    },
    "p": {
     "vi": "Nghe tin đồn, theo nhóm chat, theo người nổi tiếng mà không hiểu vì sao.",
     "en": "Following rumours, chat groups and famous names without knowing why."
    },
    "w": {
     "vi": "Tự phân tích và tự giải thích được vì sao mình hành động, không phụ thuộc vào bất kỳ ai, kể cả đội ngũ ADMIN.",
     "en": "Analyse for yourself and explain why you act, without depending on anyone, the ADMIN team included."
    }
   }
  ]
 },
 {
  "g": {
   "vi": "Hệ thống bạn sẽ có",
   "en": "The system you will have"
  },
  "items": [
   {
    "t": {
     "vi": "Không biết khi nào vào, khi nào đứng ngoài",
     "en": "Not knowing when to be in or out"
    },
    "p": {
     "vi": "Lúc nào cũng phân vân, hoặc lúc nào cũng ở trong thị trường kể cả khi không có lý do.",
     "en": "Always unsure, or always in the market even with no reason."
    },
    "w": {
     "vi": "Hệ thống hóa việc đầu tư tài chính: tiêu chí để vào, điều kiện để đứng ngoài và khi nào giữ tiền mặt.",
     "en": "A system for financial investing: criteria to enter, conditions to stand aside and when to hold cash."
    }
   },
   {
    "t": {
     "vi": "Không phân biệt giá trị thật và câu chuyện",
     "en": "Can't tell real value from a story"
    },
    "p": {
     "vi": "Ý kiến khắp nơi nhưng không có khung phân tích.",
     "en": "Opinions everywhere, no framework to analyse them."
    },
    "w": {
     "vi": "Phân tích dòng tiền tự do và dùng indicator của ADMIN để tham khảo vùng giá trị, không phải tín hiệu mua bán.",
     "en": "Analyse free cash flow and use the ADMIN indicators to reference value zones, not buy or sell signals."
    }
   },
   {
    "t": {
     "vi": "Không hiểu cấu trúc thị trường",
     "en": "Not reading market structure"
    },
    "p": {
     "vi": "Nhìn biểu đồ mà không biết giá đang tăng, giảm hay đi ngang, và vì sao.",
     "en": "Looking at a chart without knowing if price is rising, falling or ranging, or why."
    },
    "w": {
     "vi": "Đọc cấu trúc giá, thanh khoản và vùng cung cầu mang lại giá trị.",
     "en": "Read price structure, liquidity and the supply and demand zones that carry value."
    }
   },
   {
    "t": {
     "vi": "Không có kế hoạch vốn và rủi ro",
     "en": "No plan for capital and risk"
    },
    "p": {
     "vi": "Dồn vốn một chỗ, vay mượn, không có kịch bản khi sai.",
     "en": "All capital in one place, borrowing, no scenario for being wrong."
    },
    "w": {
     "vi": "Chia vốn, giữ tiền mặt, không vay mượn và có kịch bản sai cho mỗi quyết định.",
     "en": "Split capital, hold cash, avoid borrowing and have a failure scenario for every decision."
    }
   }
  ]
 },
 {
  "g": {
   "vi": "Thói quen và công cụ",
   "en": "Habits and tools"
  },
  "items": [
   {
    "t": {
     "vi": "Không có thời gian canh thị trường",
     "en": "No time to watch the market"
    },
    "p": {
     "vi": "",
     "en": ""
    },
    "w": {
     "vi": "Indicator của ADMIN giúp quan sát vùng giá trị để tham khảo điểm vào lệnh, hợp với người bận muốn đầu tư dài hạn có kỷ luật. Không phải tín hiệu mua bán.",
     "en": "The ADMIN indicators help you observe value zones as a reference for entries, suited to busy people investing long term with discipline. Not buy or sell signals."
    }
   },
   {
    "t": {
     "vi": "Lặp lại lỗi cũ mà không biết vì sao",
     "en": "Repeating old mistakes without knowing why"
    },
    "p": {
     "vi": "Thắng thua đều không rõ nguyên nhân nên sai lại sai.",
     "en": "Wins and losses both unexplained, so the same errors return."
    },
    "w": {
     "vi": "Nhật ký ghi lại lý do, cảm xúc và kết quả để nhìn ra lỗi lặp lại của chính mình.",
     "en": "A journal of reason, emotion and result to spot your own repeating mistakes."
    }
   },
   {
    "t": {
     "vi": "Đọc báo cáo tài chính quá tốn thời gian",
     "en": "Financial reports take too long to read"
    },
    "p": {
     "vi": "Báo cáo dài, nhiều số, dễ bỏ qua điều quan trọng.",
     "en": "Long reports full of numbers, easy to miss what matters."
    },
    "w": {
     "vi": "Thiết lập trợ lý AI hỗ trợ đọc và tóm tắt báo cáo. AI tiết kiệm thời gian, quyết định cuối cùng vẫn là của bạn.",
     "en": "Set up an AI assistant that helps read and summarise reports. AI saves time; the final decision stays yours."
    }
   },
   {
    "t": {
     "vi": "Học vụn vặt giữa quá nhiều nguồn",
     "en": "Learning in fragments from too many sources"
    },
    "p": {
     "vi": "Video rời rạc, nguồn tin mâu thuẫn nhau, học xong lại phải học lại.",
     "en": "Scattered videos, conflicting sources, starting over each time."
    },
    "w": {
     "vi": "Một lộ trình bài bản, cộng đồng cùng mục tiêu và thông báo trực tiếp từ ADMIN.",
     "en": "A structured path, a community with the same goal and direct announcements from the ADMIN."
    }
   },
   {
    "t": {
     "vi": "Vấn đề riêng không ai giải đáp",
     "en": "Personal issues nobody answers"
    },
    "p": {
     "vi": "Câu hỏi của riêng bạn không nằm trong video nào.",
     "en": "Your own question is not in any video."
    },
    "w": {
     "vi": "Gói 3 năm và trọn đời có buổi gặp 1:1: ADMIN giải quyết vấn đề cá nhân của bạn và cầm tay chỉ việc.",
     "en": "The 3-year and lifetime plans include 1:1 sessions: the ADMIN works through your personal issues hands-on."
    }
   }
  ]
 },
 {
  "g": {
   "vi": "Nền tảng dài hạn",
   "en": "Long-term foundation"
  },
  "items": [
   {
    "t": {
     "vi": "Hoảng loạn khi khủng hoảng",
     "en": "Panic in a crisis"
    },
    "p": {
     "vi": "Khủng hoảng đến khi bạn chưa có kế hoạch.",
     "en": "A crisis arrives and you have no plan."
    },
    "w": {
     "vi": "Xây thói quen và kế hoạch để quản trị rủi ro khi thị trường giảm sâu. Không gì loại bỏ hoàn toàn rủi ro.",
     "en": "Build habits and a plan to manage risk when markets fall hard. Nothing removes risk entirely."
    }
   },
   {
    "t": {
     "vi": "Tri thức rời rạc, khó truyền lại",
     "en": "Knowledge too scattered to pass on"
    },
    "p": {
     "vi": "Kiến thức đầu tư nằm lộn xộn trong đầu, khó dạy lại cho người thân.",
     "en": "Investing knowledge sits in your head in pieces, hard to teach to family."
    },
    "w": {
     "vi": "Nền tảng kiến thức vững để học cách xây dựng tài sản và một hệ thống tri thức đủ rõ để truyền đạt lại cho thế hệ sau.",
     "en": "A solid knowledge base to learn how to build assets and a system clear enough to hand down to the next generation."
    }
   }
  ]
 }
];
  var PAINS_TXT = {
    vi: { eye: "Vì sao bạn ở đây", h: "Lướt xuống: từng nỗi đau, và cách Supreme giúp bạn học để giải quyết", pain: "Nỗi đau", gain: "Cách giải quyết", fitH: "Supreme hợp với ai", ecoH: "Trong hệ sinh thái Supreme bạn có", note: "Nội dung giáo dục, không phải khuyến nghị mua bán và không cam kết lợi nhuận. Học cách tránh một sai lầm không có nghĩa là không bao giờ mắc lại. Mọi khoản đầu tư đều có rủi ro, kể cả mất vốn.",
      fit: ["Người bận rộn, không có thời gian canh bảng giá", "Người muốn xây tài sản dài hạn bằng kỷ luật", "Người từng đu đỉnh hoặc bán đáy và muốn thôi lặp lại", "Người muốn có hệ thống riêng thay vì nghe theo đám đông"],
      eco: ["Lớp học video theo lộ trình, học về cấu trúc thị trường", "Indicator của ADMIN để quan sát vùng giá trị", "Nhật ký đầu tư để nhìn ra lỗi lặp lại của chính bạn", "Cộng đồng tri thức, Supreme Lounge và phòng chat", "EXP, cấp và theo dõi tiến độ học", "Kho tài liệu Academy đi kèm cùng thời hạn"] },
    en: { eye: "Why you are here", h: "Scroll down: each pain, and how Supreme helps you learn to solve it", pain: "The pain", gain: "How it is solved", fitH: "Who Supreme is for", ecoH: "Inside the Supreme ecosystem you get", note: "Educational content, not a recommendation to buy or sell and no promise of returns. Learning to avoid a mistake does not mean never repeating it. All investing carries risk, including loss of capital.",
      fit: ["Busy people with no time to watch prices", "People building long-term wealth through discipline", "People who chased tops or sold bottoms and want to stop repeating it", "People who want their own system instead of following the crowd"],
      eco: ["Video classroom on a learning path, including market structure", "ADMIN indicators to observe value zones", "An investing journal to spot your own repeating mistakes", "Knowledge community, Supreme Lounge and chat room", "EXP, ranks and learning-progress tracking", "The Academy library included for the same term"] }
  };
  var XI = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  var ARW = '<svg viewBox="0 0 48 16" width="44" height="14" aria-hidden="true" class="spb-arw"><path d="M1 8h44M38 2l7 6-7 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /* Mỗi nỗi đau là một dòng: nỗi đau hiện trước, mũi tên, rồi cách giải quyết. Ngắn gọn, lướt đến đâu hiện đến đó (xem observe) */
  function painsHtml(lg) {
    var X = PAINS_TXT[lg] || PAINS_TXT.vi, n = 0;
    return '<section class="spb-pains" aria-labelledby="spbPh"><p class="spb-eye">' + esc(X.eye) + '</p><h3 id="spbPh">' + esc(X.h) + "</h3>" +
      PAINS.map(function (g) {
        return '<div class="spb-pg"><h4>' + esc(pick(g.g, lg)) + '</h4><ol class="spb-pl">' + g.items.map(function (i) {
          n++;
          return '<li class="spb-pr"><span class="spb-pn" aria-hidden="true">' + (n < 10 ? "0" + n : n) + '</span><div class="spb-pb"><span class="spb-px">' + XI + '</span><b><span class="sr-only">' + esc(X.pain) + ": </span>" + esc(pick(i.t, lg)) + "</b></div>" + ARW +
            '<div class="spb-pv"><span class="sr-only">' + esc(X.gain) + ": </span>" + esc(pick(i.w, lg)) + "</div></li>";
        }).join("") + "</ol></div>";
      }).join("") +
      '<div class="spb-two"><div class="spb-box"><h4>' + esc(X.fitH) + "</h4><ul>" + X.fit.map(function (x) { return "<li>" + CHECK + "<span>" + esc(x) + "</span></li>"; }).join("") + '</ul></div><div class="spb-box is-eco"><h4>' + esc(X.ecoH) + "</h4><ul>" + X.eco.map(function (x) { return "<li>" + CHECK + "<span>" + esc(x) + "</span></li>"; }).join("") + "</ul></div></div>" +
      '<p class="spb-s1-n">' + esc(X.note) + "</p></section>";
  }
  /* Lướt đến đâu hiện đến đó. Không có IntersectionObserver hoặc người dùng tắt chuyển động: hiện hết ngay. */
  function observe(root) {
    var rows = (root || document).querySelectorAll(".spb-pr:not(.in)"); if (!rows.length) return;
    var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still || !("IntersectionObserver" in window)) { rows.forEach(function (r) { r.classList.add("in"); }); return; }
    document.documentElement.classList.add("spb-anim");
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: 0.35, rootMargin: "0px 0px -8% 0px" });
    rows.forEach(function (r) { io.observe(r); });
  }

  window.WC_SPB = { ITEMS: ITEMS, MATRIX: MATRIX, PLANS: PLANS, NOTES: NOTES, ORDER: ORDER, own: own, shown: shown, SESSION: SESSION, sessionGift: sessionGift, sessionHtml: sessionHtml, PAINS: PAINS, painsHtml: painsHtml, observe: observe, all: all, text: text, listHtml: listHtml, matrixHtml: matrixHtml, pick: pick };
})();
