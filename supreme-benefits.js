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


  /* Vì sao khách tìm đến Supreme. FEAT: 3 chuyển đổi lớn (Trước -> Sau). MORE: các nỗi đau còn lại, mỗi cái một dòng ngắn.
     Là nội dung giáo dục: nói về thói quen và hệ thống ra quyết định, KHÔNG cam kết lợi nhuận hay kết quả đầu tư.
     Chủ sở hữu sửa/thêm ở đây, giao diện tự cập nhật. */
  var FEAT = [
    { img: "mountain", t: { vi: "Thôi đu đỉnh", en: "Stop chasing tops" },
      b: { vi: "Thấy cả đám đông hô hào mua một tài sản đang tăng nóng là lao vào.", en: "The whole crowd shouts to buy a red-hot asset and you rush in." },
      a: { vi: "Bạn có luật rõ ràng để nhận ra đỉnh nóng và biết khi nào nên đứng ngoài, thay vì chạy theo đám đông.", en: "You have clear rules to spot a hot top and know when to stand aside, instead of following the crowd." } },
    { img: "psych", t: { vi: "Thôi mua bán theo cảm xúc", en: "Stop trading on emotion" },
      b: { vi: "Tham lam khi phấn khích, hoảng loạn khi lo lắng. Mỗi lần một kiểu.", en: "Greedy when excited, panicked when worried. A different call every time." },
      a: { vi: "Mỗi quyết định đi qua một quy trình bạn làm lại được, và nhật ký giúp bạn nhìn ra lỗi lặp lại của chính mình.", en: "Every decision goes through a process you can repeat, and a journal shows you your own repeating mistakes." } },
    { img: "chess", t: { vi: "Quyết định thành một hệ thống logic", en: "Decisions become a logical system" },
      b: { vi: "Mua theo dự đoán, đoán mò hoặc theo người khác. Không rõ khi nào vào, khi nào đứng ngoài.", en: "Buying on predictions, guesses or other people. Unclear when to be in or out." },
      a: { vi: "Bạn có hệ thống riêng: tiêu chí để vào, điều kiện để đứng ngoài, quản trị vốn và lý do cho từng quyết định.", en: "You have your own system: criteria to enter, conditions to stand aside, capital management and a reason for every decision." } }
  ];
  /* Người dẫn đường: 3 điều khách nhận được từ ADMIN. Điểm vào chỉ để tham khảo, không phải tín hiệu. */
  var GUIDE = [
    { k: "grp", tag: { vi: "Cả ba gói", en: "All three plans" }, t: { vi: "Học nhóm cùng ADMIN", en: "Group learning with the ADMIN" }, d: { vi: "10 buổi học nhóm: hỏi trực tiếp, nghe câu hỏi của người khác và xem ADMIN áp dụng phương pháp vào tình huống thật.", en: "10 group sessions: ask directly, hear other members' questions and watch the ADMIN apply the method to real situations." } },
    { k: "one", tag: { vi: "Gói 3 năm và trọn đời", en: "3-year and lifetime plans" }, t: { vi: "Gặp 1:1, cầm tay chỉ việc", en: "1:1 sessions, hands-on" }, d: { vi: "Một giờ riêng cho vấn đề của bạn. ADMIN làm cùng bạn từng bước: cách tìm tài sản, cách xác định điểm vào để cân nhắc, cách đọc cấu trúc thị trường.", en: "A private hour for your own issues. The ADMIN works through it with you step by step: how to find assets, how to define entries to consider, how to read market structure." } },
    { k: "entry", tag: { vi: "Cả ba gói", en: "All three plans" }, t: { vi: "Điểm vào ADMIN chia sẻ", en: "Entries the ADMIN shares" }, d: { vi: "Xem điểm vào ADMIN công bố khi chính họ đầu tư, kèm lý do. Đây là góc nhìn để tham khảo và học cách suy nghĩ, không phải tín hiệu ai cũng phải làm theo.", en: "See the entries the ADMIN shares when investing, with the reasoning. A view to reference and learn how they think, not a signal anyone must follow." } }
  ];
  var MORE = [
    { t: { vi: "Bán đáy vì sợ hãi", en: "Selling the bottom out of fear" }, s: { vi: "Góc nhìn dòng tiền và chu kỳ để giữ bình tĩnh khi thị trường rung lắc.", en: "Cash flow and cycle views to stay calm when markets shake." } },
    { t: { vi: "Không phân biệt giá trị thật và câu chuyện", en: "Can't tell value from a story" }, s: { vi: "Phân tích dòng tiền tự do, dùng indicator của ADMIN để tham khảo vùng giá trị.", en: "Analyse free cash flow and use the ADMIN indicators to reference value zones." } },
    { t: { vi: "Không hiểu cấu trúc thị trường", en: "Not reading market structure" }, s: { vi: "Đọc cấu trúc giá, thanh khoản và vùng cung cầu mang lại giá trị.", en: "Read price structure, liquidity and the supply and demand zones that carry value." } },
    { t: { vi: "Không có kế hoạch vốn và rủi ro", en: "No plan for capital and risk" }, s: { vi: "Chia vốn, giữ tiền mặt, không vay mượn, có kịch bản khi sai.", en: "Split capital, hold cash, avoid borrowing, have a scenario for being wrong." } },
    { t: { vi: "Không có thời gian canh thị trường", en: "No time to watch the market" }, s: { vi: "Indicator giúp quan sát vùng giá trị, hợp người bận. Không phải tín hiệu mua bán.", en: "Indicators help you observe value zones, suited to busy people. Not buy or sell signals." } },
    { t: { vi: "Đọc báo cáo tài chính quá tốn thời gian", en: "Financial reports take too long" }, s: { vi: "Trợ lý AI hỗ trợ đọc và tóm tắt. Quyết định cuối cùng vẫn là của bạn.", en: "An AI assistant helps read and summarise. The final decision stays yours." } },
    { t: { vi: "Học vụn vặt giữa quá nhiều nguồn", en: "Learning in fragments" }, s: { vi: "Một lộ trình bài bản cùng cộng đồng có chung mục tiêu.", en: "A structured path with a community that shares your goal." } },
    { t: { vi: "Vấn đề riêng không ai giải đáp", en: "Personal issues nobody answers" }, s: { vi: "Gói 3 năm và trọn đời có buổi gặp 1:1, ADMIN cầm tay chỉ việc.", en: "The 3-year and lifetime plans include 1:1 sessions, hands-on with the ADMIN." } },
    { t: { vi: "Hoảng loạn khi khủng hoảng", en: "Panic in a crisis" }, s: { vi: "Thói quen và kế hoạch quản trị rủi ro khi thị trường giảm sâu.", en: "Habits and a plan to manage risk when markets fall hard." } },
    { t: { vi: "Tri thức rời rạc, khó truyền lại", en: "Knowledge too scattered to pass on" }, s: { vi: "Nền tảng kiến thức để xây tài sản và truyền đạt lại cho thế hệ sau.", en: "A knowledge base to build assets and hand down to the next generation." } }
  ];
  var PAINS_TXT = {
    vi: { eye: "Vì sao bạn ở đây", h: "Vào Supreme, cách bạn ra quyết định thay đổi", lead: "Supreme không chỉ dạy kiến thức. Nó biến việc đầu tư của bạn thành một hệ thống, trong một môi trường giúp bạn giữ được kỷ luật đó.", before: "Trước", after: "Sau khi vào Supreme", guideEye: "Người dẫn đường", guideH: "Có người cầm lái cùng bạn", guideLead: "Bạn không phải tự mò trong biển thông tin. ADMIN dẫn dắt để bạn biết mình nên làm gì và nên tránh điều gì.", moreH: "Và còn nhiều điều nữa Supreme giúp bạn giải quyết", fitH: "Supreme hợp với ai", ecoH: "Môi trường để bạn phát triển", note: "Nội dung giáo dục, không phải khuyến nghị mua bán và không cam kết lợi nhuận. Kết quả mỗi người khác nhau và không ai chắc thắng. Mọi khoản đầu tư đều có rủi ro, kể cả mất vốn.",
      fit: ["Người bận rộn, không có thời gian canh bảng giá", "Người muốn xây tài sản dài hạn bằng kỷ luật", "Người từng đu đỉnh hoặc bán đáy và muốn thôi lặp lại", "Người muốn có hệ thống riêng thay vì nghe theo đám đông"],
      eco: [["Lớp học video", "Theo lộ trình, có EXP và tiến độ"], ["Indicator của ADMIN", "Quan sát vùng giá trị"], ["Học nhóm", "Hỏi trực tiếp, học cùng nhau"], ["Gặp 1:1", "Gói 3 năm và trọn đời"], ["Nhật ký đầu tư", "Nhìn ra lỗi lặp lại của chính bạn"], ["Cộng đồng", "Tri thức, Lounge và phòng chat"], ["Điểm vào ADMIN chia sẻ", "Để tham khảo góc nhìn"], ["Academy kèm theo", "Cùng thời hạn gói"]] },
    en: { eye: "Why you are here", h: "Inside Supreme, the way you decide changes", lead: "Supreme does more than teach knowledge. It turns your investing into a system, in an environment that helps you keep that discipline.", before: "Before", after: "After joining Supreme", guideEye: "A captain beside you", guideH: "A captain steers with you", guideLead: "You do not have to grope through an ocean of information. The ADMIN guides you so you know what to do and what to avoid.", moreH: "And more that Supreme helps you solve", fitH: "Who Supreme is for", ecoH: "An environment to grow in", note: "Educational content, not a recommendation to buy or sell and no promise of returns. Results differ for everyone and nobody wins every time. All investing carries risk, including loss of capital.",
      fit: ["Busy people with no time to watch prices", "People building long-term wealth through discipline", "People who chased tops or sold bottoms and want to stop repeating it", "People who want their own system instead of following the crowd"],
      eco: [["Video classroom", "On a path, with EXP and progress"], ["ADMIN indicators", "Observe value zones"], ["Group learning", "Ask directly, learn together"], ["1:1 sessions", "3-year and lifetime plans"], ["Investing journal", "Spot your own repeating mistakes"], ["Community", "Knowledge hub, Lounge and chat room"], ["ADMIN entries", "A view to reference"], ["Academy included", "For the same term"]] }
  };
  var XI = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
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

  window.WC_SPB = { ITEMS: ITEMS, MATRIX: MATRIX, PLANS: PLANS, NOTES: NOTES, ORDER: ORDER, own: own, shown: shown, SESSION: SESSION, sessionGift: sessionGift, sessionHtml: sessionHtml, FEAT: FEAT, MORE: MORE, GUIDE: GUIDE, painsHtml: painsHtml, observe: observe, all: all, text: text, listHtml: listHtml, matrixHtml: matrixHtml, pick: pick };
})();
