/* WISTONE CAPITAL — khu thành viên.
   Hai giao diện tách biệt: (1) chưa đăng nhập = trang giới thiệu để đăng nhập; (2) đã đăng nhập = bảng điều khiển kho tài liệu.
   Quyền xem được kiểm tra Ở MÁY CHỦ (Supabase Row Level Security + Storage policy), không phải ở trình duyệt.
   url và anonKey là khóa CÔNG KHAI; KHÔNG BAO GIỜ đặt service_role / secret key ở đây. */
(function () {
  "use strict";
  const AUTH = {
    url: "https://qgmobyxanpfoclgpfwvm.supabase.co",
    anonKey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71",   // khóa công khai (publishable)
    bucket: "premium-pdfs",
    redirectPath: "account.html",
  };
  /* DỮ LIỆU MẪU: chỉ hiện khi bảng products còn trống, luôn gắn nhãn "MẪU" và KHÔNG bán được.
     Khi đã thêm sản phẩm thật vào Supabase, các mục mẫu tự biến mất. Đặt SHOW_SAMPLES = false để tắt hẳn. */
  const SHOW_SAMPLES = true;
  /* GÓI THÀNH VIÊN. list = giá niêm yết, sale = giá bán thật. Chỉ hiện giá gạch khi giá niêm yết là giá bạn THỰC SỰ từng/đang áp dụng.
     buy để trống = nút hiện "Sắp mở"; điền đường dẫn thanh toán thật khi sẵn sàng. USD là quy đổi gần đúng, hãy chỉnh theo cổng thanh toán. */
  const PLANS = [
    { id: "m3", days: 183, months: 6, list: { vi: 1014000, en: 39 }, sale: { vi: 1014000, en: 39 } },
    { id: "m6", days: 1095, months: 36, list: { vi: 1794000, en: 69 }, sale: { vi: 1794000, en: 69 } },
    { id: "y1", days: null, months: null, life: true, list: { vi: 3668000, en: 139 }, sale: { vi: 3668000, en: 139 } },
  ];
  /* GÓI CHO KHÁCH NÓI TIẾNG ANH (USD). sale = giá bán; list = giá niêm yết (null = không có, không hiện giá gạch).
     Giá sửa được trong trang quản trị (bảng public.offer); các số dưới đây chỉ là mặc định khi chưa có bảng. */
  const PLANS_EN = [
    { id: "m3", days: 183, months: 6, sale: 39, list: null },
    { id: "m6", days: 1095, months: 36, sale: 69, list: null },
    { id: "y1", days: null, months: null, life: true, sale: 139, list: null },
  ];
  /* THANH TOÁN QUỐC TẾ (USD): điền đường dẫn thanh toán của nhà cung cấp (ví dụ Lemon Squeezy, Paddle hoặc Stripe Payment Link) cho từng gói khi đã sẵn sàng.
     Để trống: khách đã đăng nhập thấy nút "Notify me" (vào danh sách chờ). emailParam: tên tham số điền sẵn email khách vào trang thanh toán ("" để tắt). */
  const INTL = { checkout: { m3: "", m6: "", y1: "" }, emailParam: "checkout[email]" };
  /* THANH TOÁN payOS (qua Supabase Edge Function): bật enabled = true SAU KHI đã deploy 2 hàm và đăng ký webhook (xem supabase/HUONG-DAN.md).
     Giá khi thanh toán do MÁY CHỦ quyết định; giá hiển thị lấy từ bảng public.offer, cùng một nguồn với máy chủ. */
  const PAYMENTS = { enabled: true, fn: "create-payment" };
  /* Chế độ thử: mở trang với ?paytest=1 thì CHỈ phiên đó thấy nút thanh toán, khách bình thường vẫn thấy "Sắp mở".
     Khi sẵn sàng bán thật, đổi enabled thành true. (Đây chỉ là cách ẩn nút trong giai đoạn thử, không phải bảo mật.) */
  let testPay = false;
  try { if (new URLSearchParams(location.search).get("paytest") === "1") sessionStorage.setItem("wc_paytest", "1"); testPay = sessionStorage.getItem("wc_paytest") === "1"; } catch (e) { }
  const payOn = () => PAYMENTS.enabled || testPay;
  const PAYPAL = { enabled: false, remote: false, fn: "paypal-pay" };   // bật true khi đã deploy hàm paypal-pay và thử xong ở sandbox; ?paytest=1 để thử riêng
  const ppOn = () => PAYPAL.enabled || PAYPAL.remote || testPay;
  const ALL_ID = "plan-all";   // dòng quyền đặc biệt: người có dòng này (còn hạn) mở được toàn bộ kho
  /* KHUYẾN MÃI THẬT (không có đồng hồ giả, không có số suất giả):
     end  = "YYYY-MM-DD" ngày kết thúc THẬT (giờ Việt Nam). Để "" = không có khuyến mãi: chỉ hiện giá bán, không gạch giá, không đếm ngược.
     cap  = số suất ưu đãi THẬT (0 = không giới hạn). Số suất còn lại được ĐẾM TỪ DỮ LIỆU THẬT (cần chạy schema-v4-offer.sql).
     listConfirmed = true CHỈ KHI giá niêm yết từng/đang thực sự được bán và bạn dùng giá gạch mà không có hạn chót.
     Hết hạn hoặc hết suất: giao diện và máy chủ tự về GIÁ NIÊM YẾT. Bạn phải giữ đúng cam kết này. */
  const PROMO = { end: "", cap: 0, listConfirmed: false };   // mặc định khi chưa có bảng offer; bảng public.offer (nếu có) ghi đè các giá trị này

  const root = document.getElementById("acRoot");
  if (!root) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  /* Ý ĐỊNH MUA (gói, mã, nguồn) giữ qua bước đăng nhập Google: lưu trong máy khách tối đa 1 giờ, chỉ để chọn sẵn gói. Không chứa giá. */
  const INTENT_K = "wc_intent", PLAN_IDS = ["m3", "m6", "y1"];
  const readIntent = () => { try { const j = JSON.parse(localStorage.getItem(INTENT_K) || "null"); return j && Date.now() - j.t < 36e5 ? j : null; } catch (e) { return null; } };
  const saveIntent = o => { try { localStorage.setItem(INTENT_K, JSON.stringify(Object.assign({}, readIntent() || {}, o, { t: Date.now() }))); } catch (e) { } };
  const dropIntent = () => { try { localStorage.removeItem(INTENT_K); } catch (e) { } };
  try {
    const u = new URLSearchParams(location.search), pl = (u.get("plan") || "").toLowerCase(), vc = (u.get("vc") || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32), src = (u.get("utm_campaign") || u.get("src") || "").replace(/[^\w-]/g, "").slice(0, 40);
    if (PLAN_IDS.includes(pl) || vc) saveIntent(Object.assign({}, PLAN_IDS.includes(pl) ? { plan: pl } : {}, vc ? { vc } : {}, src ? { src } : {}, { lang: document.documentElement.lang === "vi" ? "vi" : "en" }));
  } catch (e) { }
  let sel = null;   // gói đang chọn để thanh toán (m3/m6/y1)
  const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase();

  const CATS = [
    { id: "foundation", vi: "Nền tảng", en: "Foundations" },
    { id: "strategy", vi: "Chiến lược", en: "Strategy" },
    { id: "risk", vi: "Quản trị rủi ro", en: "Risk management" },
    { id: "tools", vi: "Công cụ và mẫu biểu", en: "Tools and templates" },
  ];
  const SAMPLES = [
    { id: "s1", category: "foundation", pages: 24, level: "beginner", price_vnd: 149000, price_usd: 7, title_vi: "Lộ trình tài chính cá nhân từ con số 0", title_en: "A personal finance roadmap from zero", desc_vi: "Khung từng bước để dựng nền tài chính trước khi đầu tư.", desc_en: "A step-by-step frame for building your financial base before investing." },
    { id: "s2", category: "strategy", pages: 32, level: "intermediate", price_vnd: 249000, price_usd: 10, title_vi: "Xây danh mục dài hạn theo mục tiêu", title_en: "Building a long-term portfolio around goals", desc_vi: "Cách chia vốn theo thời hạn, mục tiêu và khẩu vị rủi ro.", desc_en: "How to split capital by horizon, goals and risk appetite." },
    { id: "s3", category: "risk", pages: 28, level: "intermediate", price_vnd: 199000, price_usd: 8, title_vi: "Quản trị rủi ro: sổ tay thực hành", title_en: "Risk management: a practical handbook", desc_vi: "Quy mô vị thế, giới hạn thua lỗ và quy trình trước mỗi quyết định.", desc_en: "Position size, loss limits and a routine before each decision." },
    { id: "s4", category: "tools", pages: 12, level: "beginner", price_vnd: 99000, price_usd: 5, title_vi: "Bộ biểu mẫu theo dõi danh mục", title_en: "Portfolio tracking template pack", desc_vi: "Mẫu bảng tính và nhật ký đầu tư để ghi chép có kỷ luật.", desc_en: "Spreadsheet and journal templates for disciplined record keeping." },
    { id: "s5", category: "strategy", pages: 36, level: "advanced", price_vnd: 299000, price_usd: 12, title_vi: "Đọc chu kỳ thị trường qua dữ liệu lịch sử", title_en: "Reading market cycles through historical data", desc_vi: "Các giai đoạn tăng, giảm và những bài học rút ra từ dữ liệu.", desc_en: "Rising and falling phases and the lessons drawn from the data." },
    { id: "s6", category: "foundation", pages: 20, level: "beginner", price_vnd: 129000, price_usd: 6, title_vi: "Tâm lý đầu tư và hệ thống tự kiểm soát", title_en: "Investor psychology and a self-control system", desc_vi: "Nhận diện thiên kiến và xây thói quen ra quyết định bình tĩnh.", desc_en: "Spot biases and build habits for calm decisions." },
  ];
  const LEVELS = { beginner: { vi: "Cơ bản", en: "Beginner" }, intermediate: { vi: "Trung cấp", en: "Intermediate" }, advanced: { vi: "Nâng cao", en: "Advanced" } };

  const T = {
    vi: {
      setup: "Khu thành viên đang được thiết lập và chưa mở đăng nhập. Vui lòng quay lại sau.", loading: "Đang tải…",
      google: "Đăng nhập bằng Google", out: "Đăng xuất", free: "Đăng nhập miễn phí. Bạn chỉ trả tiền khi chọn mua tài liệu.",
      eyebrow: "Khu thành viên", h1: "Kho tài liệu nâng cao cho nhà đầu tư dài hạn.",
      lead: "Cẩm nang chuyên sâu, mẫu biểu và phân tích, viết cho mục đích giáo dục. Đăng nhập để xem những gì bạn đã mua và khám phá phần còn lại.",
      toLib: "Xem thư viện miễn phí", benT: "Bên trong có gì",
      b1t: "Tài liệu chuyên sâu", b1d: "Cẩm nang, mẫu biểu và phân tích đi sâu hơn thư viện miễn phí.",
      b2t: "Trình xem bảo mật", b2d: "Đọc ngay trên web, không có nút tải; email của bạn được in mờ lên từng trang.",
      b3t: "Mua lẻ hoặc theo gói", b3d: "Chỉ mua đúng tài liệu bạn cần, hoặc chọn gói để mở nhiều tài liệu hơn.",
      b4t: "Cập nhật theo thời gian", b4d: "Kho tài liệu được bổ sung dần; tài liệu đã mua giữ nguyên trong tài khoản của bạn.",
      howT: "Cách hoạt động", s1t: "Đăng nhập", s1d: "Dùng tài khoản Google, không cần tạo mật khẩu.", s2t: "Chọn tài liệu", s2d: "Xem mô tả và giá, mua lẻ hoặc chọn gói.", s3t: "Đọc ngay", s3d: "Quyền xem được mở cho đúng email bạn đăng nhập.",
      plansT: "Cách mua", pl1: "Mua lẻ", pl1d: "Trả một lần cho từng tài liệu.", pl2: "Gói 6 tháng", pl2d: "Mở nhiều tài liệu trong 6 tháng.", pl3: "Gói trọn đời", pl3d: "Trả một lần, dùng mãi mãi.", plNote: "Giá hiển thị sau khi bạn đăng nhập.",
      faqT: "Câu hỏi thường gặp",
      q1: "Đăng nhập có mất phí không?", a1: "Không. Đăng nhập miễn phí; bạn chỉ trả tiền khi chọn mua một tài liệu hoặc gói.",
      q2: "Tôi có tải tài liệu về được không?", a2: "Không. Tài liệu xem trong trình xem bảo mật và gắn email của bạn lên từng trang. Vui lòng không chia sẻ.",
      q3: "Tôi nên dùng email nào khi mua?", a3: "Dùng đúng email Google bạn đăng nhập, để quyền xem được mở cho đúng tài khoản.",
      q4: "Dữ liệu của tôi được dùng thế nào?", a4: "Chúng tôi chỉ dùng email, tên và hồ sơ truy cập để xác nhận tài khoản và mở khóa tài liệu. Xem Chính sách quyền riêng tư.",
      hello: "Xin chào", signed: "Đã đăng nhập", unlocked: "Đã mở khóa", locked: "Chưa mở khóa", noPlan: "Chưa có gói",
      mine: "Thư viện của tôi", mineEmpty: "Bạn chưa có tài liệu nào. Chọn một tài liệu bên dưới để bắt đầu.", browse: "Khám phá tài liệu",
      search: "Tìm theo tên hoặc nội dung", all: "Tất cả", shown: "Hiển thị", of: "trên", docs: "tài liệu", none: "Không có tài liệu phù hợp.",
      empty: "Chưa có tài liệu nào được mở bán. Vui lòng quay lại sau.",
      read: "Đọc ngay", buy: "Mua", soon: "Sắp mở", sample: "MẪU", sampleNote: "Đây là tài liệu MẪU để xem trước giao diện, chưa bán và chưa có nội dung thật.",
      pages: "trang", lessons: "bài học", webDoc: "đọc trên web", until: "Hết hạn", plansH: "Mua lẻ hay theo gói", plansLead: "Chọn cách phù hợp với cách bạn học. Giá dưới đây là giá mẫu.",
      pickPlan: "Chọn gói", onetime: "Một lần", per3: "3 tháng", per12: "12 tháng", plPerks1: "Chọn từng tài liệu", plPerks2: "Mở nhiều tài liệu", plPerks3: "Tiết kiệm nhất",
      afterPay: "Sau khi thanh toán, quyền xem được mở cho đúng email Google bạn đăng nhập (có thể mất đến vài giờ). Hãy dùng cùng email khi mua.",
      loadErr: "Không tải được dữ liệu. Vui lòng thử lại.", openErr: "Không mở được tài liệu. Có thể bạn chưa có quyền xem hoặc quyền đã hết hạn.",
      notice: "Tài liệu có gắn tên tài khoản của bạn. Vui lòng không chia sẻ.", close: "Đóng", disc: "Tài liệu chỉ nhằm mục đích giáo dục, không phải lời khuyên đầu tư. Đầu tư có rủi ro, có thể mất một phần hoặc toàn bộ vốn.",
    },
    en: {
      setup: "The member area is being set up and sign-in is not open yet. Please check back soon.", loading: "Loading…",
      google: "Sign in with Google", out: "Sign out", free: "Signing in is free. You only pay when you choose to buy a document.",
      eyebrow: "Member area", h1: "An advanced document library for long-term investors.",
      lead: "In-depth handbooks, templates and analysis written for education. Sign in to read what you bought and explore the rest.",
      toLib: "Browse the free library", benT: "What is inside",
      b1t: "In-depth documents", b1d: "Handbooks, templates and analysis that go further than the free library.",
      b2t: "Secure viewer", b2d: "Read right on the web with no download button; your email is faintly printed on every page.",
      b3t: "Single or by plan", b3d: "Buy just the document you need, or choose a plan to unlock more.",
      b4t: "Updated over time", b4d: "The library grows gradually; documents you bought stay in your account.",
      howT: "How it works", s1t: "Sign in", s1d: "Use your Google account; no password to create.", s2t: "Pick a document", s2d: "See the description and price, buy single or choose a plan.", s3t: "Read at once", s3d: "Access is opened for the exact email you sign in with.",
      plansT: "Ways to buy", pl1: "Single purchase", pl1d: "Pay once for each document.", pl2: "6-month plan", pl2d: "Unlock more documents for 6 months.", pl3: "Lifetime plan", pl3d: "Pay once, keep it for life.", plNote: "Prices are shown after you sign in.",
      faqT: "Frequently asked questions",
      q1: "Does signing in cost anything?", a1: "No. Signing in is free; you only pay when you choose to buy a document or plan.",
      q2: "Can I download the documents?", a2: "No. Documents are read in a secure viewer with your email marked on every page. Please do not share them.",
      q3: "Which email should I use when buying?", a3: "Use the exact Google email you sign in with, so access opens for the right account.",
      q4: "How is my data used?", a4: "We only use your email, name and access records to verify your account and unlock documents. See the Privacy Policy.",
      hello: "Hello", signed: "Signed in", unlocked: "Unlocked", locked: "Locked", noPlan: "No plan",
      mine: "My library", mineEmpty: "You have no documents yet. Pick one below to get started.", browse: "Explore documents",
      search: "Search by title or topic", all: "All", shown: "Showing", of: "of", docs: "documents", none: "No matching documents.",
      empty: "No documents are on sale yet. Please check back soon.",
      read: "Read now", buy: "Buy", soon: "Coming soon", sample: "SAMPLE", sampleNote: "This is a SAMPLE document to preview the layout; it is not for sale and has no real content yet.",
      pages: "pages", lessons: "lessons", webDoc: "web reader", until: "Expires", plansH: "Single purchase or a plan", plansLead: "Choose what fits how you learn. The prices below are sample prices.",
      pickPlan: "Choose plan", onetime: "One time", per3: "3 months", per12: "12 months", plPerks1: "Pick each document", plPerks2: "Unlock more documents", plPerks3: "Best value",
      afterPay: "After payment, access is granted to the Google email you sign in with (it can take up to a few hours). Please use the same email when you buy.",
      loadErr: "Could not load data. Please try again.", openErr: "Could not open the document. You may not have access, or access may have expired.",
      notice: "This document is marked with your account name. Please do not share it.", close: "Close", disc: "Documents are for education only and are not investment advice. Investing involves risk, including the possible loss of some or all capital.",
    },
  };
  Object.assign(T.vi, {"upEy": "Trở thành thành viên", "upH": "Mở toàn bộ kho tri thức với gói trọn đời: trả một lần, dùng mãi.", "upLead": "Một khoản nhỏ mỗi ngày để học đều đặn. Tri thức tích lũy theo thời gian, và trong suốt thời hạn gói bạn mở được toàn bộ kho.", "offer": "Ưu đãi ra mắt", "offerUntil": "đến", "save": "Tiết kiệm", "listPrice": "Giá niêm yết", "best": "Giá trị tốt nhất", "pn3": "Gói 3 tháng", "pn12": "Gói 12 tháng", "per3": "3 tháng", "per12": "12 tháng", "pickPlan": "Chọn gói", "renew": "Gia hạn gói", "signToPick": "Đăng nhập để chọn gói", "payNote": "Thanh toán sẽ mở sớm. Nút chọn gói sẽ sáng lên khi sẵn sàng.", "inc1": "Toàn bộ tài liệu trong kho thành viên", "inc2": "Tài liệu mới thêm vào kho trong thời hạn gói đều mở cho bạn", "inc3": "Trình xem bảo mật, đọc trên mọi thiết bị", "inc4": "Tài liệu bạn đã mua lẻ vẫn thuộc về bạn", "tlT": "Học đều quan trọng hơn học nhiều", "tl1t": "Tháng 1", "tl1d": "Dựng nền: ngân sách, quỹ khẩn cấp và các quy tắc cốt lõi.", "tl3t": "Tháng 3", "tl3d": "Có quy trình: phân bổ vốn, quản trị rủi ro và nhật ký đầu tư.", "tl12t": "Tháng 12", "tl12d": "Thành thói quen: tri thức tích lũy, quyết định bình tĩnh qua nhiều chu kỳ thị trường.", "tlNote": "Đây là lộ trình học gợi ý. Không tài liệu nào bảo đảm kết quả đầu tư.", "clearT": "Minh bạch trước khi bạn mua", "yesT": "Bạn nhận được", "noT": "Bạn không nhận được", "y1": "Toàn bộ tài liệu của kho trong thời hạn gói", "y2": "Quyền đọc trên trình xem bảo mật", "y3": "Tài liệu mới được bổ sung theo thời gian", "n1": "Tín hiệu mua bán hoặc lời khuyên đầu tư cá nhân", "n2": "Bất kỳ cam kết nào về lợi nhuận hay kết quả đầu tư", "n3": "Quyền tải tệp về máy hay chia sẻ cho người khác", "refundYes": "Hoàn tiền trong {n} ngày nếu bạn không hài lòng.", "refundNo": "Giá, phương thức thanh toán và điều kiện hoàn tiền hiển thị ở bước thanh toán, trước khi bạn trả tiền.", "u1": "Hết hạn gói thì sao?", "ua1": "Quyền theo gói kết thúc khi hết hạn. Tài liệu bạn đã mua lẻ vẫn giữ nguyên. Bạn có thể gia hạn bất cứ lúc nào.", "cmpSum": "Tổng giá lẻ của {n} tài liệu hiện có là {x}. Gói trọn đời chỉ {y}, trả một lần, và còn nhận thêm tài liệu mới.", "xsell": "Hoặc mở toàn bộ kho tri thức trọn đời: chỉ", "banner": "Gói 12 tháng mở toàn bộ kho, chỉ", "bannerBtn": "Xem gói", "memT": "Bạn đang là thành viên", "memUntil": "Quyền truy cập toàn bộ kho đến", "memNone": "Quyền truy cập toàn bộ kho không giới hạn thời gian", "plan": "Thành viên", "yourPlan": "Gói của bạn", "endT": "Thích tài liệu này?", "endD": "Gói trọn đời mở toàn bộ kho, chỉ", "endBtn": "Xem gói thành viên", "perDay": "khoảng {x} mỗi ngày", "perMonth": "khoảng {x} mỗi tháng", "gap": "Gói trọn đời chỉ hơn gói 3 năm {x}, nhưng dùng mãi mãi."});
  Object.assign(T.en, {"upEy": "Become a member", "upH": "Unlock the whole knowledge library with the lifetime plan: pay once, keep it for life.", "upLead": "A small daily amount for steady learning. Knowledge compounds over time, and throughout your plan you can open the entire library.", "offer": "Launch offer", "offerUntil": "until", "save": "Save", "listPrice": "List price", "best": "Best value", "pn3": "3-month plan", "pn12": "12-month plan", "per3": "3 months", "per12": "12 months", "pickPlan": "Choose plan", "renew": "Renew plan", "signToPick": "Sign in to choose a plan", "payNote": "Payments will open soon. The plan buttons will light up when ready.", "inc1": "The entire member library", "inc2": "New documents added during your plan are open to you", "inc3": "Secure viewer, readable on any device", "inc4": "Documents you bought separately stay yours", "tlT": "Steady beats a lot", "tl1t": "Month 1", "tl1d": "Build the base: budgeting, an emergency fund and the core rules.", "tl3t": "Month 3", "tl3d": "Have a process: capital allocation, risk management and an investing journal.", "tl12t": "Month 12", "tl12d": "Make it a habit: knowledge that compounds and calm decisions through market cycles.", "tlNote": "This is a suggested learning path. No document guarantees an investment result.", "clearT": "Clear before you buy", "yesT": "What you get", "noT": "What you do not get", "y1": "The whole library for the length of your plan", "y2": "Reading access in the secure viewer", "y3": "New documents added over time", "n1": "Buy or sell signals or personal investment advice", "n2": "Any promise of profit or investment results", "n3": "The right to download files or share them with others", "refundYes": "Money back within {n} days if you are not satisfied.", "refundNo": "Price, payment methods and refund conditions are shown at checkout, before you pay.", "u1": "What happens when my plan ends?", "ua1": "Plan access ends at expiry. Documents you bought separately stay yours. You can renew at any time.", "cmpSum": "The documents currently available add up to {x} bought one by one ({n} documents). The lifetime plan is just {y}, paid once, and it also adds new documents.", "xsell": "Or unlock the whole library for life: just", "banner": "The 12-month plan unlocks the whole library, just", "bannerBtn": "See plans", "memT": "You are a member", "memUntil": "Access to the whole library until", "memNone": "Access to the whole library with no end date", "plan": "Member", "yourPlan": "Your plan", "endT": "Enjoying this document?", "endD": "The lifetime plan unlocks the whole library, just", "endBtn": "See membership plans", "perDay": "about {x} a day", "perMonth": "about {x} a month", "gap": "The lifetime plan costs just {x} more than the 3-year plan, and never expires."});
  Object.assign(T.vi, {"upgEy": "Nâng hạng", "upgH": "Lên hạng {r}: mở thêm tài liệu cấp cao", "upgLead": "Bạn đang ở hạng {c}. Ở đây chỉ hiện các hạng cao hơn hạng của bạn. Thời hạn mới được cộng nối tiếp vào gói đang có, không mất ngày nào.", "renEy": "Sắp hết hạn", "renH": "Gói {c} còn {d} ngày", "renLead": "Gia hạn trước để không bị gián đoạn. Thời hạn mới được cộng nối tiếp vào ngày hết hạn hiện tại.", "spNext": "Bước tiếp theo của bạn", "buySolo": "Hoặc mua lẻ", "docLogin": "Bạn cần đăng nhập để truy cập tài liệu này.", "docExpired": "Phiên truy cập đã hết hạn. Vui lòng đăng nhập lại.", "docDenied": "Bạn chưa có quyền truy cập tài liệu này.", "docMissing": "Tài liệu hiện không khả dụng. Vui lòng thử lại sau.", "docRetry": "Chưa tải được tài liệu. Vui lòng thử lại.", "docLoginB": "Đăng nhập", "docRetryB": "Thử lại", "pfT": "Hai bộ tài liệu chuyên sâu, đọc ngay trên web", "pfD": "Đúc kết từ nhật ký giao dịch thực tế. Cơ bản mở cho mọi gói Academy, Nâng cao mở từ hạng Vàng; cả hai đều có thể mua lẻ. Đọc bằng tiếng Việt hoặc tiếng Anh."});
  Object.assign(T.en, {"upgEy": "Move up", "upgH": "Move up to {r}: unlock the advanced documents", "upgLead": "You are on {c}. Only the ranks above yours are shown here. The new term is added on top of your current plan, so you lose no days.", "renEy": "Expiring soon", "renH": "Your {c} plan has {d} days left", "renLead": "Renew early to avoid a gap. The new term starts from your current expiry date.", "spNext": "Your next step", "buySolo": "Or buy it alone", "docLogin": "Please sign in to open this document.", "docExpired": "Your session has expired. Please sign in again.", "docDenied": "You do not have access to this document yet.", "docMissing": "This document is not available right now. Please try again later.", "docRetry": "The document could not be loaded. Please try again.", "docLoginB": "Sign in", "docRetryB": "Try again", "pfT": "Two in-depth sets, read right on the web", "pfD": "Distilled from a real trading journal. Basic opens with every Academy plan, Advanced from Gold; both can be bought on their own. Read in English or Vietnamese."});
  Object.assign(T.vi, {"promoEnds": "Ưu đãi ra mắt kết thúc sau", "ended": "Ưu đãi đã kết thúc. Giá hiện tại là giá niêm yết.", "seatsLeft": "Còn {n}/{c} suất ưu đãi", "seatsCap": "Giới hạn {c} suất ưu đãi", "seatsGone": "Đã hết suất ưu đãi", "revert": "Sau ưu đãi, giá trở lại {p}.", "refundPolicy": "Sản phẩm số mở ngay khi thanh toán nên không hoàn tiền, trừ khi pháp luật yêu cầu hoặc do lỗi thanh toán từ phía chúng tôi.", "termsLink": "Xem Điều khoản", "ackLabel": "Tôi chấp nhận mọi điều khoản, chính sách và quy định hoàn tiền.", "ackNeed": "Vui lòng tích đồng ý để tiếp tục.", "nr": "Không hoàn tiền"});
  Object.assign(T.en, {"promoEnds": "Launch offer ends in", "ended": "The offer has ended. Today's price is the list price.", "seatsLeft": "{n} of {c} offer spots left", "seatsCap": "Limited to {c} offer spots", "seatsGone": "Offer spots are gone", "revert": "After the offer, the price returns to {p}.", "refundPolicy": "Digital product, access opens immediately: no refunds, except where the law requires it or if we made a payment error.", "termsLink": "See Terms", "ackLabel": "I accept all terms, policies and the refund policy.", "ackNeed": "Please tick the box to continue.", "nr": "Non-refundable"});
  Object.assign(T.vi, {"creating": "Đang tạo đơn…", "priceMismatch": "Giá vừa thay đổi. Vui lòng tải lại trang rồi thử lại. Chưa có khoản nào bị trừ.", "payErr": "Không tạo được đơn thanh toán. Vui lòng thử lại.", "alreadyOwned": "Bạn đã sở hữu tài liệu này.", "intlSoon": "Thanh toán quốc tế sắp mở", "intlNote": "Hiện thanh toán qua chuyển khoản ngân hàng Việt Nam (VND). Thanh toán quốc tế sẽ mở sau.", "payWait": "Đang xác nhận thanh toán của bạn… Vui lòng không đóng trang.", "payOk": "Thanh toán thành công. Quyền truy cập của bạn đã được mở.", "paySlow": "Thanh toán của bạn đang được xử lý. Quyền truy cập sẽ mở trong ít phút. Nếu quá lâu, hãy liên hệ chúng tôi kèm mã đơn {c}.", "payCancel": "Bạn đã hủy thanh toán.", "payIssue": "Đơn {c} có vấn đề. Vui lòng liên hệ chúng tôi kèm mã đơn này."});
  Object.assign(T.en, {"creating": "Creating order…", "priceMismatch": "The price just changed. Please reload the page and try again. You have not been charged.", "payErr": "Could not create the payment order. Please try again.", "alreadyOwned": "You already own this document.", "intlSoon": "International payments coming soon", "intlNote": "Payment is currently by Vietnamese bank transfer (VND). International payments will open later.", "payWait": "Confirming your payment… Please do not close this page.", "payOk": "Payment received. Your access is now open.", "paySlow": "Your payment is being processed. Access will open within a few minutes. If it takes too long, contact us with order code {c}.", "payCancel": "You cancelled the payment.", "payIssue": "Order {c} has a problem. Please contact us with this order code."});
  Object.assign(T.en, {"eyebrow": "Member area", "h1": "The investing library for people who think in decades.", "lead": "Plain-English guides, frameworks and templates on capital allocation, risk and market cycles, written for education. Sign in to read what you own and see what else is inside.", "b1t": "Frameworks, not hot takes", "b1d": "Step-by-step guides for allocating capital, sizing risk and reading market cycles.", "b2t": "Read anywhere, safely", "b2d": "A secure online viewer on any device. Your email is faintly marked on every page.", "b3t": "Buy one or unlock all", "b3d": "Pick the single document you need, or open the entire library with a plan.", "b4t": "A library that keeps growing", "b4d": "New documents are added over time. While your plan is active, they open automatically.", "s1t": "Sign in", "s1d": "One click with Google. No new password.", "s2t": "Choose your access", "s2d": "A single document, or a plan for the whole library.", "s3t": "Start reading", "s3d": "Access opens for the exact email you signed in with.", "waitOk": "You are on the list. We will let you know as soon as checkout opens."});
  Object.assign(T.vi, {"upTo": "Nâng lên hạng {r}", "only_y1": "Chỉ dành cho Kim cương", "only_m6": "Từ hạng Vàng trở lên", "privT": "Đặc quyền Kim cương", "privCmp": "Mỗi hạng mở ra điều gì", "privDocs": "Tài liệu tiêu chuẩn", "privGold": "Tài liệu cấp Vàng", "privDia": "Tài liệu cấp cao chỉ dành cho Kim cương", "privView": "Trình xem bảo mật trên mọi thiết bị", "privLook": "Nhận diện hạng trên tài khoản và menu", "privMo": "Giá mỗi tháng", "diaN": "Hiện có {n} tài liệu cấp Kim cương.", "diaNone": "Chưa có tài liệu cấp Kim cương nào được đăng; chúng sẽ xuất hiện ở đây khi có.", "look_m3": "Ánh bạc", "look_m6": "Quầng vàng", "look_y1": "Viền ngũ sắc chuyển động"});
  Object.assign(T.en, {"upTo": "Upgrade to {r}", "only_y1": "Diamond only", "only_m6": "Gold and above", "privT": "Diamond privileges", "privCmp": "What each rank unlocks", "privDocs": "Standard documents", "privGold": "Gold-level documents", "privDia": "Advanced Diamond-only documents", "privView": "Secure viewer on any device", "privLook": "Rank identity on your account and menu", "privMo": "Price per month", "diaN": "{n} Diamond-level document(s) available now.", "diaNone": "No Diamond-level documents have been published yet; they will appear here when they are.", "look_m3": "Silver shine", "look_m6": "Gold glow", "look_y1": "Animated iridescent border"});
  Object.assign(T.vi, {"pn6": "Gói 6 tháng", "per6": "6 tháng", "pn36": "Gói 3 năm", "per36": "3 năm", "pnL": "Gói trọn đời", "perL": "trọn đời", "payOnce": "Trả một lần, dùng mãi", "coDurL": "Trọn đời, trả một lần, không cần gia hạn."});
  Object.assign(T.en, {"pn6": "6-month plan", "per6": "6 months", "pn36": "3-year plan", "per36": "3 years", "pnL": "Lifetime plan", "perL": "lifetime", "payOnce": "Pay once, keep it for life", "coDurL": "Lifetime access, one payment, no renewal."});
  Object.assign(T.en, {"pn6": "6-month plan", "per6": "6 months"});
  Object.assign(T.vi, {"payDown": "Thanh toán đang tạm thời không khả dụng. Vui lòng thử lại sau ít phút.", "fit_m3": "Đủ dài để học trọn một nhịp và xem kho tri thức có hợp với bạn.", "fit_m6": "Ba năm để đi qua cả một chu kỳ thị trường, giá mỗi tháng thấp hơn nhiều.", "fit_y1": "Trả một lần, dùng mãi mãi: toàn bộ kho và mọi tài liệu mới.", "rankOn": "Hạng {r} trên tài khoản của bạn", "saveMo": "Tiết kiệm {p}% mỗi tháng so với gói 6 tháng"});
  Object.assign(T.en, {"payDown": "Payment is temporarily unavailable. Please try again in a few minutes.", "fit_m3": "Long enough to build a steady rhythm and see if the library fits you.", "fit_m6": "Three years to go through a full market cycle, at a much lower price per month.", "fit_y1": "Pay once, keep it for life: the whole library and every new document.", "rankOn": "{r} rank on your account", "saveMo": "Save {p}% per month vs the 6-month plan"});
  Object.assign(T.vi, {"editProf": "Sửa hồ sơ", "adminLessons": "Quản lý bài học", "rk_admin": "ADMIN", "adminT": "Quản trị viên", "adminD": "Toàn quyền: mọi tài liệu, diễn đàn, đơn hàng, thành viên và giá bán.", "adminPanel": "Bảng điều khiển", "adminPost": "Đăng bài mới", "adminForum": "Vào phòng trao đổi Supreme Lounge", "adminFull": "Bạn là ADMIN: toàn quyền với mọi phần của website, không giới hạn thời gian.", "tagged": "ADMIN đã gắn tag bạn trong {n} bài chưa xem", "taggedGo": "Xem ngay"});
  Object.assign(T.en, {"editProf": "Edit profile", "adminLessons": "Manage lessons", "rk_admin": "ADMIN", "adminT": "Administrator", "adminD": "Full control: every document, the forum, orders, members and pricing.", "adminPanel": "Control panel", "adminPost": "Create a post", "adminForum": "Enter the Supreme Lounge", "adminFull": "You are the ADMIN: full control over every part of the website, with no time limit.", "tagged": "ADMIN tagged you in {n} unread post(s)", "taggedGo": "Read now"});
  Object.assign(T.vi, {"goT": "Khu thành viên Supreme", "goD": "Video riêng tư do đội ngũ ADMIN thực hiện, xem qua link ADMIN gửi cho học viên. Kèm cộng đồng và quyền lợi Supreme.", "goBtn": "Khu thành viên", "goUp": "Nâng cấp SUPREME"});
  Object.assign(T.en, {"goT": "Supreme member area", "goD": "Private videos by the ADMIN team, watched via the link ADMIN sends to students. Plus the community and Supreme benefits.", "goBtn": "Member area", "goUp": "Upgrade to SUPREME"});
  Object.assign(T.vi, {"spCr": "Nâng cấp lên Supreme: phần Academy chưa dùng được quy đổi theo từng ngày và trừ thẳng vào giá, kèm Academy tặng theo gói 1 năm, 3 năm hoặc trọn đời.", "spGift": "Mỗi gói Supreme tặng kèm Academy cùng thời hạn: 1 năm, 3 năm hoặc trọn đời."});
  Object.assign(T.en, {"spCr": "Upgrade to Supreme: your unused Academy days are converted day by day and taken off the price, plus Academy included for 1 year, 3 years or life.", "spGift": "Every Supreme plan includes Academy for the same term: 1 year, 3 years or lifetime."});
  Object.assign(T.vi, {"spT": "Supreme Lounge", "spD": "Diễn đàn riêng: thông báo từ WISTONE CAPITAL và thảo luận giữa các thành viên Supreme.", "spEnter": "Vào phòng trao đổi Supreme Lounge", "spLocked": "Chỉ dành cho thành viên Supreme", "spLearn": "Xem chi tiết", "spPill": "Supreme"});
  Object.assign(T.en, {"spT": "Supreme Lounge", "spD": "A private forum: announcements from WISTONE CAPITAL and discussion between Supreme members.", "spEnter": "Enter the Supreme Lounge", "spLocked": "Reserved for Supreme members", "spLearn": "Learn more", "spPill": "Supreme"});
  Object.assign(T.vi, {"rk_none": "Khám phá", "rk_m3": "Bạc", "rk_m6": "Vàng", "rk_y1": "Kim cương", "rkMember": "Thành viên {r}", "rkExplorer": "Chưa có gói", "rkLadder": "Hạng thành viên", "rkDur_none": "Chưa có gói", "rkDur_m3": "6 tháng", "rkDur_m6": "3 năm", "rkDur_y1": "Trọn đời", "rkNext": "Hạng kế tiếp", "rkTop": "Bạn đang ở hạng cao nhất.", "rkHere": "Hạng của bạn", "rkNote": "Hạng thể hiện theo độ dài gói bạn đã mua. Mọi gói đều mở toàn bộ kho tài liệu.", "rkUp": "Nâng lên"});
  Object.assign(T.en, {"rk_none": "Explorer", "rk_m3": "Silver", "rk_m6": "Gold", "rk_y1": "Diamond", "rkMember": "{r} Member", "rkExplorer": "No plan yet", "rkLadder": "Membership ranks", "rkDur_none": "No plan", "rkDur_m3": "6 months", "rkDur_m6": "3 years", "rkDur_y1": "Lifetime", "rkNext": "Next rank", "rkTop": "You hold the highest rank.", "rkHere": "Your rank", "rkNote": "Rank reflects the length of your plan. Every plan opens the whole library.", "rkUp": "Upgrade"});
  Object.assign(T.vi, {"waitOk": "Bạn đã vào danh sách chờ.", "ppWaiting": "PayPal đang giữ khoản thanh toán của bạn để xử lý. Quyền truy cập sẽ tự mở khi PayPal hoàn tất. Bạn không cần thanh toán lại.", "ppDeclined": "PayPal đã từ chối khoản thanh toán (đơn {c}). Chưa có khoản nào bị trừ. Vui lòng thử phương thức khác."});
  Object.assign(T.en, {"ppWaiting": "PayPal is holding your payment for processing. Your access will open automatically once PayPal completes it. You do not need to pay again.", "ppDeclined": "PayPal declined the payment (order {c}). You have not been charged. Please try another payment method."});
  Object.assign(T.vi, {"vchAsk": "Có mã giảm giá?", "vchLabel": "Mã giảm giá", "vchPh": "Nhập mã giảm giá", "vchApply": "Áp dụng", "vchRemove": "Bỏ mã", "vchOff": "Mã giảm", "vchOk": "Đã áp dụng mã {c}. Giá mới hiện ở các gói được áp dụng.", "vchSome": "Mã {c} chỉ áp dụng cho một số gói, xem giá bên dưới.",
    "vch_invalid": "Mã không hợp lệ.", "vch_expired": "Mã đã hết hạn.", "vch_exhausted": "Mã đã hết lượt sử dụng.", "vch_user_limit": "Bạn đã dùng mã này rồi.", "vch_plan_not_allowed": "Mã này không áp dụng cho gói bạn chọn.", "vch_min_amount": "Đơn chưa đạt giá trị tối thiểu của mã.", "vch_too_many": "Bạn nhập sai quá nhiều lần. Vui lòng thử lại sau 10 phút.", "vch_empty": "Hãy nhập mã giảm giá.", "vch_net": "Chưa kiểm tra được mã. Vui lòng thử lại."});
  Object.assign(T.vi, {"ackMT": "Xác nhận trước khi thanh toán", "ackMGo": "Đồng ý và thanh toán", "ackMX": "Để sau", "vchHd": "Mã giảm giá", "vchHdD": "Cộng dồn tối đa 3 mã: một mã chung, một mã thưởng Thử thách, một mã chào mừng.", "vchSg": "Mã gợi ý cho bạn", "vchSgAdd": "Thêm", "vchSgNone": "Chưa có mã riêng? Làm Thử thách đọc tài liệu để nhận mã giảm đến 500.000 đ.", "vchSgMin": "Đơn từ {m}", "vchSgAny": "Mọi đơn", "vchSgGo": "Làm Thử thách", "vchSgSaved": "Đã lưu trong ví voucher của bạn"});
  Object.assign(T.en, {"ackMT": "Confirm before you pay", "ackMGo": "Agree and pay", "ackMX": "Not now", "vchHd": "Discount code", "vchHdD": "", "vchSg": "Suggested codes", "vchSgAdd": "Add", "vchSgNone": "", "vchSgMin": "Orders from {m}", "vchSgAny": "Any order", "vchSgGo": "Take the Challenge", "vchSgSaved": "Saved in your voucher wallet"});
  Object.assign(T.vi, {"coEy": "Đơn hàng của bạn", "coDur": "Thời hạn {d} ngày, trả một lần, không tự gia hạn.", "coBase": "Giá gói", "coVc": "Mã {c}", "coTot": "Số tiền thanh toán", "coSrv": "Số tiền do máy chủ tính lại khi tạo mã QR. Nếu khác số trên, hệ thống dừng lại và không tạo thanh toán.", "coPay": "Thanh toán {p} bằng QR", "coAfter": "Quyền truy cập được mở tự động khi cổng payOS xác nhận đã nhận tiền. Trang sẽ tự cập nhật.", "coChange": "Đổi gói", "coPick": "Chọn gói này", "coPicked": "Đang chọn", "coNoVc": "Mã {c} không áp dụng cho gói này: {r}", "coKeep": "Bạn đã chọn {p}. Đăng nhập bằng Google để tiếp tục, gói bạn chọn được giữ nguyên.", "coOwned": "Bạn đã có gói này hoặc hạng cao hơn, nên không cần mua lại.", "coDefault": "ưu đãi mặc định", "vk_percent": "Giảm {v}%", "vk_amount": "Giảm {v}", "vk_fixed": "Giá ưu đãi cố định cho gói", "vk_other": "Mã giảm giá", "vk_own": "Mã thưởng của bạn", "vchAsk2": "Có mã thưởng từ Thử thách? Nhập để cộng dồn (tối đa 3 mã)", "vchLabelDef": "Ưu đãi mặc định", "vchLabelOwn": "Mã của bạn", "vch_stack_not_allowed": "Hai mã này không dùng chung được. Mỗi đơn dùng tối đa 3 mã khác loại: 1 mã ưu đãi chung (như TUHAOVIETNAM), 1 mã thưởng từ Thử thách và 1 mã chào mừng. Hai mã cùng loại không dùng chung được.", "vch_too_many_codes": "Chỉ dùng tối đa 3 mã.", "vch_max2": "Đã đủ 3 mã. Hãy bỏ một mã trước khi thêm mã khác.", "vch_dup": "Mã này đã được áp dụng.", "vch_stack_unsupported": "Hệ thống thanh toán chưa hỗ trợ dùng nhiều mã cùng lúc. Bạn vẫn dùng được từng mã riêng.", "vch_stack_unavailable": "Chưa thể dùng nhiều mã cùng lúc lúc này. Vui lòng thử lại sau hoặc dùng từng mã riêng.", "coSave": "Bạn tiết kiệm {d} ({p}%) so với giá gói", "coStep": "Mã {c}", "coDisc": "Tổng giảm"});
  Object.assign(T.en, {"coEy": "Your order", "coDur": "{d} days, paid once, no auto-renewal.", "coBase": "Plan price", "coVc": "Code {c}", "coTot": "Amount to pay", "coSrv": "The server recalculates this amount when it creates the QR code. If it differs, checkout stops and no payment is created.", "coPay": "Pay {p} by QR", "coAfter": "Access opens automatically once payOS confirms the payment. This page updates by itself.", "coChange": "Change plan", "coPick": "Choose this plan", "coPicked": "Selected", "coNoVc": "Code {c} does not apply to this plan: {r}", "coKeep": "You picked {p}. Sign in with Google to continue; your plan stays selected.", "coOwned": "You already hold this plan or a higher one, so there is nothing to buy again.", "coDefault": "default offer", "vk_percent": "{v}% off", "vk_amount": "{v} off", "vk_fixed": "Fixed offer price for the plan", "vk_other": "Discount code", "vchAsk": "Have a discount code?", "vchLabel": "Discount code", "vchPh": "Enter a discount code", "vchApply": "Apply", "vchRemove": "Remove", "vchOff": "Code", "vchOk": "Code {c} applied. New prices show on the eligible plans.", "vchSome": "Code {c} applies to some plans only; see the prices below.", "vch_invalid": "This code is not valid.", "vch_expired": "This code has expired.", "vch_exhausted": "This code has no uses left.", "vch_user_limit": "You have already used this code.", "vch_plan_not_allowed": "This code does not apply to the plan you picked.", "vch_min_amount": "The order is below this code's minimum amount.", "vch_too_many": "Too many wrong attempts. Please try again in 10 minutes.", "vch_empty": "Please enter a code.", "vch_net": "Could not check the code. Please try again."});
  Object.assign(T.vi, {"okQueued": "Đã nhận email. WISTONE đang đối chiếu; duyệt xong bạn sẽ nhận thông báo thành công ở chuông thông báo.", "okMailMany": "Bạn đã gửi tối đa 3 lần. Hãy nhắn WISTONE để được hỗ trợ.", "okWaitT": "Đang chờ WISTONE duyệt", "okWaitD": "Email đã gửi: {m}. Khi được duyệt, tài liệu tự mở và bạn nhận thông báo. Gửi nhầm email thì sửa lại bên dưới (tối đa 3 lần).", "okApproved": "Đã duyệt thành công. Hồ sơ phân tích đã mở cho bạn.", "okRejT": "Chưa duyệt được", "okRejD": "WISTONE chưa tìm thấy tài khoản OKX khớp với email bạn gửi. Nếu có nhầm lẫn, hãy nhắn WISTONE.", "okNoDoc": "Tài liệu đang được cập nhật, bạn quay lại sau ít phút.", "okS3m": "Gửi email đã đăng ký OKX để được duyệt", "okS3md": "Nhập đúng email đăng ký OKX qua link của WISTONE. WISTONE đối chiếu và duyệt thủ công; duyệt xong bạn nhận thông báo thành công ở chuông thông báo và tài liệu được mở.", "okMailPh": "email@ban-dang-ky-okx.com", "okMailGo": "Gửi để WISTONE duyệt", "okMailNote": "Mỗi email OKX chỉ dùng cho một tài khoản WISTONE, tối đa 3 lần gửi. Email không khớp danh sách đăng ký qua link sẽ bị từ chối và không gửi lại được.", "okMailBad": "Email chưa hợp lệ.", "okMailTaken": "Email OKX này đã được dùng cho một tài khoản WISTONE khác.", "okMailRej": "Quyền của tài khoản này đã bị khóa sau khi đối chiếu. Hãy nhắn WISTONE nếu có nhầm lẫn.", "okDoneSelf": "Đã mở theo thông tin bạn khai. WISTONE sẽ đối chiếu email với danh sách đăng ký OKX; nếu không khớp, quyền xem có thể bị khóa lại. Bạn đọc miễn phí:", "okLine": "Nhận hoàn phí giao dịch + 100 USDT thưởng từ sàn OKX", "okT": "Đăng ký OKX để mở khóa miễn phí Hồ sơ phân tích", "okLead": "Mở tài khoản OKX qua link của WISTONE, hoàn tất đăng ký rồi gửi email để WISTONE duyệt. Duyệt xong, Hồ sơ phân tích mở miễn phí cho bạn (tài liệu đang bán lẻ).", "okS1": "Đăng ký OKX bằng link của WISTONE", "okS1d": "Chỉ tài khoản mới đăng ký qua link này mới được OKX ghi nhận là thành viên giới thiệu. Theo chương trình của OKX, bạn có thể được hoàn một phần phí giao dịch (mức hoàn do OKX quy định và có thể thay đổi).", "okS1b": "Mở link đăng ký OKX", "okNoLink": "Link đăng ký đang được cập nhật.", "okS2": "Hoàn tất đăng ký tài khoản OKX", "okS2d": "Xác nhận email, đặt mật khẩu và bật bảo mật. Nên hoàn tất KYC để nhận được các ưu đãi của sàn.", "okS3": "Dán UID OKX và bấm Xác minh", "okS3d": "Tìm UID trong OKX: Hồ sơ cá nhân. Mỗi UID chỉ dùng cho một tài khoản WISTONE.", "okPh": "UID OKX (chỉ gồm số)", "okGo": "Xác minh và mở khóa", "okBusy": "Đang kiểm tra…", "okOk": "Đã ghi nhận. Hồ sơ phân tích đã mở cho bạn.", "okDone": "Tài khoản OKX của bạn đã được ghi nhận. Bạn đọc miễn phí:", "okBad": "UID không hợp lệ: chỉ nhập số, từ 6 chữ số.", "okNoKyc": "Đã ghi nhận UID nhưng OKX chưa thấy bạn hoàn tất KYC cấp 2. Hoàn tất KYC rồi bấm lại.", "okNotInv": "UID này không thuộc tài khoản đăng ký qua link của WISTONE. Nếu bạn đã có OKX từ trước, hãy nhắn WISTONE để được duyệt thủ công.", "okTaken": "UID này đã được gắn với một tài khoản WISTONE khác.", "okFast": "Bạn thử lại sau vài giây.", "okClosed": "Cổng OKX đang tạm đóng.", "okSys": "Hệ thống xác minh tạm chưa sẵn sàng. Thử lại sau, hoặc nhắn WISTONE để được duyệt thủ công.", "okRisk": "Công bố: WISTONE nhận hoa hồng giới thiệu từ OKX khi bạn giao dịch qua link này. Nội dung chỉ mang tính giáo dục, không phải lời khuyên đầu tư. Giao dịch tiền mã hóa có rủi ro mất một phần hoặc toàn bộ vốn, và quy định về tiền mã hóa khác nhau theo nơi bạn sinh sống: hãy tự kiểm tra trước khi tham gia."});
  Object.assign(T.en, {"okQueued": "Email received. WISTONE is checking it; you will get a success notification in the bell once approved.", "okMailMany": "You have reached 3 submissions. Message WISTONE for help.", "okWaitT": "Waiting for WISTONE to review", "okWaitD": "Email sent: {m}. Once approved the document opens and you get a notification. If you sent the wrong email, correct it below (up to 3 times).", "okApproved": "Approved. The Analysis Dossier is now open for you.", "okRejT": "Not approved", "okRejD": "WISTONE could not find an OKX account matching the email you sent. If this is a mistake, message WISTONE.", "okNoDoc": "The document is being updated, please check back shortly.", "okS3m": "Send the email you registered on OKX for review", "okS3md": "Enter the exact email you registered on OKX through the WISTONE link. WISTONE checks and approves manually; once approved you get a success notification in the bell and the document opens.", "okMailPh": "email-you-used-on-okx@example.com", "okMailGo": "Send for review", "okMailNote": "Each OKX email can be used for one WISTONE account, up to 3 submissions. An email that does not match the referral list is declined and cannot be resubmitted.", "okMailBad": "That email does not look valid.", "okMailTaken": "This OKX email is already used by another WISTONE account.", "okMailRej": "Access for this account was locked after review. Message WISTONE if this is a mistake.", "okDoneSelf": "Unlocked based on the details you gave. WISTONE will cross-check the email against OKX referrals; if it does not match, access may be locked again. You can read for free:", "okLine": "Get trading-fee rebates + a 100 USDT bonus from OKX", "okT": "Sign up to OKX to unlock the Analysis Dossier for free", "okLead": "Open an OKX account through the WISTONE link, finish signing up, then send your email for WISTONE to review. Once approved, the Analysis Dossier opens for you for free (it is normally sold separately).", "okS1": "Sign up to OKX with the WISTONE link", "okS1d": "Only new accounts created through this link are recorded by OKX as referred members. Under OKX's programme you may receive a rebate on part of your trading fees (the rate is set by OKX and can change).", "okS1b": "Open the OKX sign-up link", "okNoLink": "The sign-up link is being updated.", "okS2": "Finish creating your OKX account", "okS2d": "Confirm your email, set a password and turn on security. Completing KYC is recommended to receive the exchange's offers.", "okS3": "Paste your OKX UID and press Verify", "okS3d": "Find your UID in OKX under your profile. Each UID can be used with one WISTONE account.", "okPh": "OKX UID (digits only)", "okGo": "Verify and unlock", "okBusy": "Checking…", "okOk": "Recorded. The Analysis Dossier is now open.", "okDone": "Your OKX account is recorded. You can read for free:", "okBad": "Invalid UID: digits only, at least 6.", "okNoKyc": "We recorded your UID but OKX does not show level-2 KYC yet. Finish KYC and try again.", "okNotInv": "This UID does not belong to an account opened through the WISTONE link. If you already had OKX before, message WISTONE for a manual review.", "okTaken": "This UID is already linked to another WISTONE account.", "okFast": "Please try again in a few seconds.", "okClosed": "The OKX gate is temporarily closed.", "okSys": "Verification is not available right now. Try again later or message WISTONE for a manual review.", "okRisk": "Disclosure: WISTONE earns a referral commission from OKX when you trade through this link. Content is educational only and not investment advice. Crypto trading can lose part or all of your capital, and crypto rules differ by where you live: check them yourself before taking part."});
  Object.assign(T.vi, {"okQueued": "Đã nhận UID. WISTONE đang đối chiếu; duyệt xong bạn sẽ nhận thông báo thành công ở chuông thông báo.", "okWaitD": "UID đã gửi: {m}. Khi được duyệt, tài liệu tự mở và bạn nhận thông báo. Gửi nhầm UID thì sửa lại bên dưới (tối đa 3 lần).", "okRejD": "WISTONE chưa thấy UID bạn gửi trong danh sách đăng ký qua link của WISTONE. Nếu có nhầm lẫn, hãy nhắn WISTONE.", "okS3m": "Nhập UID OKX để WISTONE duyệt", "okS3md": "Mở OKX, vào Hồ sơ cá nhân để lấy UID (dãy số) rồi nhập vào đây. WISTONE đối chiếu UID với danh sách đăng ký qua link và duyệt thủ công; duyệt xong bạn nhận thông báo thành công ở chuông và tài liệu được mở.", "okMailPh": "UID OKX (chỉ gồm số)", "okMailGo": "Gửi UID để WISTONE duyệt", "okMailNote": "Mỗi UID chỉ dùng cho một tài khoản WISTONE, tối đa 3 lần gửi. UID không có trong danh sách đăng ký qua link sẽ bị từ chối và không gửi lại được.", "okMailBad": "UID không hợp lệ: chỉ nhập số, từ 6 chữ số.", "okMailTaken": "UID OKX này đã được dùng cho một tài khoản WISTONE khác.", "okLead": "Mở tài khoản OKX qua link của WISTONE, hoàn tất đăng ký rồi nhập UID để WISTONE duyệt. Duyệt xong, Hồ sơ phân tích mở miễn phí cho bạn (tài liệu đang bán lẻ).", "okDoneSelf": "Đã được duyệt. Bạn đọc miễn phí:"});
  Object.assign(T.en, {"okQueued": "UID received. WISTONE is checking it; you will get a success notification in the bell once approved.", "okWaitD": "UID sent: {m}. Once approved the document opens and you get a notification. If you sent the wrong UID, correct it below (up to 3 times).", "okRejD": "WISTONE could not find the UID you sent in the list of sign-ups through the WISTONE link. If this is a mistake, message WISTONE.", "okS3m": "Enter your OKX UID for review", "okS3md": "Open OKX and find your UID (a number) under your profile, then enter it here. WISTONE checks it against sign-ups through the link and approves manually; once approved you get a success notification in the bell and the document opens.", "okMailPh": "OKX UID (digits only)", "okMailGo": "Send UID for review", "okMailNote": "Each UID can be used with one WISTONE account, up to 3 submissions. A UID that is not in the referral list is declined and cannot be resubmitted.", "okMailBad": "Invalid UID: digits only, at least 6.", "okMailTaken": "This OKX UID is already used by another WISTONE account.", "okLead": "Open an OKX account through the WISTONE link, finish signing up, then enter your UID for WISTONE to review. Once approved, the Analysis Dossier opens for you for free (it is normally sold separately).", "okDoneSelf": "Approved. You can read for free:"});
  Object.assign(T.vi, {"jnLink": "Nhật ký giao dịch"});
  Object.assign(T.en, {"jnLink": "Trading journal"});
  Object.assign(T.vi, {"walRep": "Thưởng mua hàng", "walT": "Voucher của tôi", "walRule": "Mỗi đơn dùng tối đa 3 mã khác loại: mã chung (TUHAOVIETNAM), mã thưởng Thử thách và mã chào mừng. Mỗi mã chỉ dùng 1 lần.", "walUse": "Dùng mã", "walDef": "Mã ưu đãi chung", "walCh": "Thưởng thử thách", "walWel": "Quà chào mừng", "walMin": "Đơn từ {m}", "walEnd": "Hết hạn {d}", "walOpen": "Không giới hạn thời gian", "walLeft": "Còn", "walAny": "Mọi đơn Academy", "walCnt": "{n} voucher đang có", "cartFab": "Mở giỏ hàng"});
  Object.assign(T.vi, {"cartBtn": "Giỏ hàng", "cartT": "Giỏ hàng của bạn", "cartEmpty": "Giỏ hàng đang trống. Bấm Thêm vào giỏ ở gói hoặc tài liệu bạn quan tâm. Nếu bạn bấm thanh toán rồi thoát giữa chừng, món đó cũng tự nằm lại trong giỏ.", "cartAdd": "Thêm vào giỏ", "cartIn": "Trong giỏ ✓", "cartAdded": "Đã thêm vào giỏ hàng.", "cartRm": "Xóa", "cartPlan": "Gói", "cartDoc": "Tài liệu", "cartCovered": "Đã gồm trong gói", "cartTotal": "Tổng giá niêm yết", "cartTotalNote": "Mã giảm giá (nếu có) và số tiền cuối cùng hiện ở bước thanh toán, do máy chủ tính. Mỗi lần thanh toán một mục.", "cartPayPlan": "Thanh toán gói · {p}", "cartPayDoc": "Thanh toán · {p}", "cartAband": "Bạn chưa hoàn tất thanh toán. Món này đã nằm trong giỏ hàng, bạn thanh toán lại bất cứ lúc nào.", "cartLater": "Thêm vào giỏ, thanh toán sau", "cartHintCode": "Bạn có mã giảm {a} chưa dùng (hạn {d}). Dùng cho gói trong giỏ.", "cartUseCode": "Dùng mã", "cartHintClaim": "Bạn đã đủ điều kiện nhận mã giảm {a}. Nhận ở mục Thử thách tri thức.", "cartClaim": "Nhận mã", "cartHintRead": "Đọc thêm {n} tài liệu miễn phí để nhận mã giảm {a} cho gói thành viên.", "cartReadGo": "Mở thư viện", "cartHintSum": "Mua lẻ {k} tài liệu này hết {s}, cao hơn gói {g} ({p}). Gói mở toàn bộ các tài liệu đó.", "cartSeePlans": "Xem gói", "cartGeneric": "Giỏ hàng của bạn còn {n} mục chưa thanh toán.", "cartOpen": "Xem giỏ hàng", "cartClose": "Đóng", "cartAckErr": "Hãy tích xác nhận điều khoản trước khi thanh toán."});
  const t = k => (T[lang()] || T.en)[k];
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const money = (vnd, usd) => {
    const v = lang() === "vi" ? vnd : usd; if (v == null) return "";
    return lang() === "vi" ? Number(v).toLocaleString("vi-VN") + " đ" : "$" + Number(v).toLocaleString("en-US");
  };
  const fmtDate = d => new Date(d).toLocaleDateString(lang() === "vi" ? "vi-VN" : "en-US", { year: "numeric", month: "short", day: "numeric" });
  /* Ảnh bìa cho thẻ sản phẩm (tài liệu web Premium Files); sản phẩm khác dùng biểu tượng theo nhóm */
  let deepDone = false;
  const PF_COVER = { "premium-co-ban": "img/pf/co-ban-cover.webp", "premium-nang-cao": "img/pf/nang-cao-cover.webp", "premium-ho-so-phan-tich": "img/pf/ho-so-card.webp", "premium-okx": "img/pf/okx-cover.webp" };
  const ICON = {
    foundation: '<path d="M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6"/>',
    strategy: '<path d="M4 19V5M4 19h16M8 15l4-4 3 3 5-6"/>',
    risk: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM12 8v5M12 16v.5"/>',
    tools: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  };
  const catName = id => { const c = CATS.find(x => x.id === id); return c ? c[lang()] : ""; };
  const GSVG = '<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.64 4.1-5.35 4.1a5.9 5.9 0 1 1 0-11.8c1.9 0 3.17.8 3.9 1.5l2.66-2.57C17.5 3.7 15 2.6 12 2.6a9.4 9.4 0 1 0 0 18.8c5.43 0 9.03-3.82 9.03-9.2 0-.62-.07-1.1-.18-1.1z"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const configured = /^https:\/\//i.test(AUTH.url) && AUTH.anonKey && window.supabase;
  let okx = null, okxUid = "", okxBusy = false, okxMsg = null, sb = null, session = null, products = [], owned = new Map(), err = "", fCat = "all", fQ = "", state = "loading";
  if (configured) sb = window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) });
  if (sb && window.WC) WC.sb = sb;   // challenge.js dùng chung phiên này


  /* ---------- NÂNG CẤP THÀNH VIÊN (up-sell) ---------- */
  const pv = o => (lang() === "vi" ? o.vi : o.en);
  const fm = o => money(o.vi, o.en);
  let offerClaimed = null, ack = false, tickTimer = null;
  const endMs = () => (PROMO.end && /^\d{4}-\d{2}-\d{2}$/.test(PROMO.end) ? new Date(PROMO.end + "T23:59:59+07:00").getTime() : 0);
  const timeUp = () => endMs() > 0 && Date.now() > endMs();
  const seatsGone = () => PROMO.cap > 0 && offerClaimed != null && offerClaimed >= PROMO.cap;
  const promoOn = () => endMs() > 0 && !timeUp() && !seatsGone();
  const priceNow = pl => (endMs() > 0 && !promoOn() ? pl.list : pl.sale);           // hết ưu đãi -> giá niêm yết
  const showStrike = () => promoOn() || (endMs() === 0 && PROMO.listConfirmed);
  const pctOff = pl => Math.round((1 - pv(pl.sale) / pv(pl.list)) * 100);
  /* Từ 14/12/2026: Bạc = 6 tháng, Vàng = 3 năm, Kim cương = trọn đời (months/days = null) */
  const plVi = pl => (pl.life ? "Trọn đời" : pl.months >= 36 ? pl.months / 12 + " năm" : pl.months + " tháng");
  const plEn = pl => (pl.life ? "Lifetime" : pl.months >= 36 ? pl.months / 12 + " years" : pl.months + " months");
  const pkOf = pl => (pl.life ? "L" : String(pl.months));
  const perDay = (pl, ov) => { if (!pl.days) return ""; const v = (lang() === "vi" ? (ov != null ? ov : curVnd(pl)) : pv(priceNow(pl))) / pl.days; return fill(t("perDay"), { x: lang() === "vi" ? (Math.round(v / 100) * 100).toLocaleString("vi-VN") + " đ" : "$" + v.toFixed(2) }); };
  const perMonth = pl => { if (!pl.months) return ""; const v = (lang() === "vi" ? curVnd(pl) : pv(priceNow(pl))) / pl.months; return fill(t("perMonth"), { x: lang() === "vi" ? (Math.round(v / 1000) * 1000).toLocaleString("vi-VN") + " đ" : "$" + v.toFixed(2) }); };
  let isAdminUser = false, unreadTags = [];
  const hasAll = () => owned.has(ALL_ID);
  const hasForum = () => owned.has("plan-forum");   // quyền Supreme (diễn đàn), tách khỏi gói thư viện
  /* ---------- HẠNG THÀNH VIÊN: none < m3 (Silver) < m6 (Gold) < y1 (Diamond). Hạng do máy chủ lưu (cột tier); thiếu thì ước lượng theo thời hạn còn lại. ---------- */
  const TIERS = ["none", "m3", "m6", "y1"];
  const GEM = { admin: '<path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.5 12l2.5 2.5L15.5 9.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>', none: '<circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/>', m3: '<path d="M12 4l7 8-7 8-7-8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>', m6: '<path d="M7 4h10l4 6-9 11L3 10z M3 10h18 M9 4l3 6 3-6 M12 10v11" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>', y1: '<path d="M7 3h10l4.5 6L12 22 2.5 9z M2.5 9h19 M9 3L7 9l5 13 5-13-2-6 M7 9h10" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M19.5 2.5v3M18 4h3M4.5 15v2.4M3.3 16.2h2.4" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>' };
  const gem = (k, sz) => `<svg class="mb-gem" viewBox="0 0 24 24" width="${sz || 18}" height="${sz || 18}" aria-hidden="true">${GEM[k]}</svg>`;
  function tierNow() {
    if (isAdminUser) return "admin";
    const r = owned.get(ALL_ID); if (!r) return "none";
    if (TIERS.indexOf(r.tier) > 0) return r.tier;
    if (!r.expires_at) return "y1";
    const d = (new Date(r.expires_at).getTime() - Date.now()) / 864e5;
    return d <= 190 ? "m3" : d <= 1200 ? "m6" : "y1";
  }
  const rkName = k => t("rk_" + k);
  /* Tài liệu cấp cao: min_tier = "m6" (Gold trở lên) hoặc "y1" (chỉ Diamond). Máy chủ cưỡng chế (schema-v15); đây chỉ là hiển thị. Mua lẻ thì đọc được đúng tài liệu đã mua. */
  const RANK = { none: 0, m3: 1, m6: 2, y1: 3, admin: 9 };
  const tierOK = p => (RANK[p.min_tier] || 0) <= (RANK[tierNow()] || 0);
  const canRead = p => !p.sample && (owned.has(p.id) || (hasAll() && tierOK(p)));
  const tierLockedDoc = p => hasAll() && !owned.has(p.id) && !p.sample && !tierOK(p);
  function spotlightBest() {
    const el = $(".mb-up-plan.is-best", root); if (!el) return;
    const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fits = el.getBoundingClientRect().height < innerHeight - 140;   // thẻ vừa màn hình thì căn giữa, cao hơn thì căn lên đầu để thấy giá và đặc quyền
    el.scrollIntoView({ block: fits ? "center" : "start", behavior: calm ? "auto" : "smooth" });
    el.classList.remove("is-spot"); void el.offsetWidth; el.classList.add("is-spot");
    clearTimeout(spotTimer); spotTimer = setTimeout(() => el.classList.remove("is-spot"), 2800);
  }
  let spotTimer = 0, newPosts = 0;
  const ackText = () => esc(t("ackLabel")) + ` <a href="terms.html" target="_blank" rel="noopener">${esc(t("termsLink"))}</a>`;

  /* Cuộn mượt tới một khối rồi căn lại vài lần cho tới khi bố cục hết xê dịch (nội dung nạp muộn, ảnh, đếm ngược). Người dùng chạm hoặc cuộn thì dừng ngay. */
  function settleTo(el, block) {
    if (!el) return;
    const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: block || "start", behavior: calm ? "auto" : "smooth" });
    let n = 0, stop = false; const evs = ["wheel", "touchstart", "keydown", "mousedown"], halt = () => { stop = true; evs.forEach(x => removeEventListener(x, halt)); };
    evs.forEach(x => addEventListener(x, halt, { passive: true }));
    const pad = () => (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
    const step = () => {
      if (stop || n++ > 9 || !el.isConnected) { halt(); return; }
      const r = el.getBoundingClientRect(), off = block === "center" ? r.top + r.height / 2 - innerHeight / 2 : r.top - pad();
      if (Math.abs(off) > 6) scrollBy({ top: off, behavior: "auto" });
      setTimeout(step, 280);
    };
    setTimeout(step, 650);
  }
  /* Giá nổi bật cho khách Việt: giá SAU mã ưu đãi (TUHAOVIETNAM tự gắn khi đăng nhập). Số này CHỈ để hiển thị, máy chủ vẫn tự tính giá khi thanh toán. Giữ khớp với mã trong schema-v17/v21. */
  const viFeat = () => { const f = featured(), q = vq(f.id); return q ? q.total : priceNow(f).vi; };   // chỉ hiện giá sau mã khi MÁY CHỦ đã báo giá; không có số ưu đãi viết cứng ở trang
  const fprice = () => (lang() === "vi" ? vnd(viFeat()) : usd(enPrice(enOf("y1"))));
  const fday = () => t("payOnce");
  const featured = () => PLANS.find(p => p.id === "y1") || PLANS[PLANS.length - 1];
  const viPlans = () => PLANS.filter(p => p.id !== "m6" || vi6);
  /* Thành viên đã có gói: không chào bán lại hạng đang có hoặc thấp hơn. Chỉ hiện hạng cao hơn; hạng hiện tại chỉ quay lại khi gói còn dưới RENEW_DAYS ngày. */
  const RENEW_DAYS = 21;
  const allLeft = () => { const r = owned.get(ALL_ID); return r && r.expires_at ? Math.max(0, Math.ceil((new Date(r.expires_at).getTime() - Date.now()) / 864e5)) : Infinity; };
  const isUpg = () => !!session && hasAll();
  const forMe = list => !isUpg() ? list : list.filter(p => (RANK[p.id] || 0) > (RANK[tierNow()] || 0) || ((RANK[p.id] || 0) === (RANK[tierNow()] || 0) && allLeft() <= RENEW_DAYS));
  const ctaWord = pl => !hasAll() ? null : pl.id === tierNow() ? t("renew") : fill(t("upTo"), { r: rkName(pl.id) });
  function upgHead(plans) {   // tiêu đề khối nâng hạng / gia hạn cho người đã là thành viên
    const up = plans.filter(p => p.id !== tierNow()), top = up[up.length - 1], tk = tierNow();
    return up.length ? `<p class="eyebrow">${esc(t("upgEy"))}</p><h2 class="mb-h2 mb-up-h">${esc(fill(t("upgH"), { r: rkName(top.id) }))}</h2><p class="mb-lead2">${esc(fill(t("upgLead"), { c: rkName(tk) }))}</p>`
      : `<p class="eyebrow">${esc(t("renEy"))}</p><h2 class="mb-h2 mb-up-h">${esc(fill(t("renH"), { c: rkName(tk), d: allLeft() }))}</h2><p class="mb-lead2">${esc(t("renLead"))}</p>`;
  }
  const countdown = () => `<b class="mb-count" aria-live="off"></b>`;
  const seatsHtml = mode => {
    if (!(PROMO.cap > 0) || !(promoOn() || seatsGone())) return "";
    if (seatsGone()) return `<p class="mb-seats"><span>${esc(t("seatsGone"))}</span></p>`;
    if (mode === "member" && offerClaimed != null) { const left = Math.max(0, PROMO.cap - offerClaimed), pct = Math.min(100, Math.round(offerClaimed / PROMO.cap * 100)); return `<p class="mb-seats"><span>${esc(fill(t("seatsLeft"), { n: left, c: PROMO.cap }))}</span><i style="--w:${pct}%"></i></p>`; }
    return `<p class="mb-seats"><span>${esc(fill(t("seatsCap"), { c: PROMO.cap }))}</span></p>`;
  };
  /* Số tiền có thể chạy (WC.countUp trong pay.js). Chữ cuối cùng luôn có sẵn trong HTML; bản đọc cho trình đọc màn hình là giá cuối, không đọc từng bước chạy. */
  const numHtml = (v, cur, id) => { const f = cur === "usd" ? usd(v) : vnd(v); return `<span class="mb-num" data-cur="${cur}" data-id="${esc(id)}" data-val="${esc(v)}"><span class="mb-num-v" aria-hidden="true">${esc(f)}</span><span class="sr-only">${esc(f)}</span></span>`; };
  const shown = {};   // giá đã hiển thị theo gói: đổi giá (nhập mã, hết ưu đãi) thì chạy từ giá cũ sang giá mới
  function runNums() {
    if (!window.WC || !WC.countUp) return;
    const vis = [];
    $$(".mb-num[data-id]", root).forEach(el => {
      const key = el.dataset.cur + ":" + el.dataset.id, to = Number(el.dataset.val), had = shown[key];
      if (!isFinite(to)) return;
      const fmt = el.dataset.cur === "usd" ? usd : vnd, step = el.dataset.cur === "usd" ? 1 : 1000;
      if (had == null) { vis.push([el, key, to, fmt, step]); return; }          // lần đầu: chờ cuộn tới rồi mới chạy
      shown[key] = to; if (had !== to) WC.countUp(el, to, { from: had, fmt, step, dur: 700 });
    });
    if (!vis.length) return;
    const go = ([el, key, to, fmt, step]) => { shown[key] = to; WC.countUp(el, to, { from: step === 1 ? Math.max(0, Math.round(to * 0.6)) : Math.round(to * 0.6 / step) * step, fmt, step, dur: 1000 }); };
    if (!("IntersectionObserver" in window)) { vis.forEach(go); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const it = vis.find(v => v[0] === e.target); if (it && it[0].isConnected) go(it); }), { threshold: .6 });
    vis.forEach(v => io.observe(v[0]));
  }
  function planCard(pl, mode) {
    const best = pl.id === "y1", name = t("pn" + pkOf(pl)), per = t("per" + pkOf(pl));
    const payable = payOn() && lang() === "vi";
    let cta;
    if (mode === "guest") cta = `<button type="button" class="btn ${best ? "btn-primary" : "btn-ghost"} js-google" data-plan="${pl.id}">${esc(t("signToPick"))}</button>`;
    else if (payable) cta = sel === pl.id ? `<button type="button" class="btn btn-ghost mb-pick is-on" data-sel="${pl.id}" aria-pressed="true">✓ ${esc(t("coPicked"))} · ${esc(vnd(curVnd(pl)))}</button>` : `<button type="button" class="btn btn-primary mb-pick" data-sel="${pl.id}" aria-pressed="false">${esc(ctaWord(pl) || t("coPick"))} · ${esc(vnd(curVnd(pl)))}</button>`;
    else cta = `<button type="button" class="btn btn-ghost" disabled>${esc(t(payOn() ? "intlSoon" : "soon"))}</button>`;
    const incList = (pl.id === "m3" ? ["Toàn bộ tài liệu tiêu chuẩn trong kho thành viên", "Tài liệu mới thêm vào kho trong thời hạn gói đều mở cho bạn", "Trình xem bảo mật, đọc trên mọi thiết bị", "Tài liệu bạn đã mua lẻ vẫn thuộc về bạn"] : pl.id === "m6" ? ["Toàn bộ tài liệu tiêu chuẩn trong kho thành viên", "Tài liệu cấp Vàng", "Tài liệu mới thêm vào kho trong thời hạn gói đều mở cho bạn", "Trình xem bảo mật, đọc trên mọi thiết bị", "Tài liệu bạn đã mua lẻ vẫn thuộc về bạn"] : ["Mọi tài liệu trong kho, gồm cả tài liệu cấp cao chỉ dành cho Kim cương", "Tài liệu mới thêm vào kho trong thời hạn gói đều mở cho bạn", "Trình xem bảo mật, đọc trên mọi thiết bị", "Tài liệu bạn đã mua lẻ vẫn thuộc về bạn"]).concat([fill(t("rankOn"), { r: rkName(pl.id) })]);
    const inc = incList.map(x => `<li>${CHECK}<span>${esc(x)}</span></li>`).join("");
    const tag = promoOn() ? `<p class="mb-up-tag">${esc(t("offer"))}</p>` : (endMs() > 0 ? `<p class="mb-up-tag is-off">${esc(t("ended").split(".")[0])}</p>` : "");
    const was = showStrike() && pl.list.vi > pl.sale.vi ? `<p class="mb-up-was"><span class="sr-only">${esc(t("listPrice"))}: </span><del>${esc(fm(pl.list))}</del><span class="mb-off">${esc(t("save"))} ${pctOff(pl)}%</span></p>` : "";
    const revert = promoOn() && best ? `<p class="mb-revert">${esc(fill(t("revert"), { p: fm(pl.list) }))}</p>` : "";
    const p3 = priceNow(PLANS[0]).vi, price = priceNow(pl).vi, moPct = pl.id === "m3" || pl.life ? 0 : Math.round((1 - (price / pl.months) / (p3 / PLANS[0].months)) * 100);
    const save = moPct > 0 ? `<p class="mb-up-save">${esc(fill(t("saveMo"), { p: moPct }))}</p>` : "";
    return `<li class="mb-up-plan${best ? " is-best" : ""}${sel === pl.id ? " is-sel" : ""}" data-t="${pl.id}">${best ? `<span class="mb-ribbon">${esc(t("best"))}</span>` : ""}
      ${tag}<h3>${esc(name)}</h3><p class="mb-rank-chip" data-t="${pl.id}">${gem(pl.id, 14)}<span>${esc(rkName(pl.id))}</span></p><p class="mb-up-fit">${esc(t("fit_" + pl.id))}</p>${was}
      ${vq(pl.id) ? `<p class="mb-up-vo"><del>${esc(fm(priceNow(pl)))}</del><span>${esc(t("vchOff"))} −${esc(vnd(vq(pl.id).discount))}</span></p>` : ""}
      <p class="mb-up-price">${numHtml(curVnd(pl), "vnd", pl.id)}<small> / ${esc(per)}</small></p>
      <p class="mb-up-day">${[perDay(pl), perMonth(pl)].filter(Boolean).map((x, i) => (i === 0 && best ? `<b>${esc(x)}</b>` : esc(x))).join(" · ") || esc(t("payOnce"))}</p>${revert}${best ? seatsHtml(mode) : ""}
      ${save}<ul class="mb-up-list">${inc}</ul>${best ? privBox() : ""}${cta}</li>`;
  }

  /* ---------- TRANG BÁN HÀNG TIẾNG ANH (nội dung viết riêng, giá USD, 3 gói) ---------- */
  let waitPlan = null;
  const enOf = id => PLANS_EN.find(p => p.id === id);
  const usd = n => "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
  const usd2 = n => "$" + (Number.isInteger(n) ? n : Number(n).toFixed(2));
  const enEnded = () => endMs() > 0 && !promoOn();
  const enPrice = pl => (enEnded() && pl.list != null ? pl.list : pl.sale);
  const enStrike = pl => promoOn() && pl.list != null && pl.list > pl.sale;   // giá gạch chỉ khi khuyến mãi THẬT đang chạy và có giá niêm yết USD
  const intlUrl = pl => {
    const u = INTL.checkout[pl.id] || ""; if (!/^https:\/\//i.test(u)) return "";
    if (!INTL.emailParam || !session) return u;
    try { const x = new URL(u); x.searchParams.set(INTL.emailParam, session.user.email || ""); return x.href; } catch (e) { return u; }
  };
  const anyIntl = () => PLANS_EN.some(p => intlUrl(p));
  const enPay = () => ppOn() || anyIntl();
  /* ===== Mã giảm giá USD (thử thách quốc tế): chỉ tiếng Anh + PayPal. Giá sau mã do MÁY CHỦ tính (paypal-pay, action "quote"). ===== */
  const evc = { code: "", q: {}, busy: false, msg: "", asked: false, auto: false };
  const EVC_PLANS = ["m3", "m6", "y1"];
  const evcOk = id => evc.q[id] && evc.q[id].valid ? evc.q[id] : null;
  const evcMin = code => { const d = chData && !chData.none ? chData : null; const r = d && (d.rewards || []).find(x => x.code === code); return r ? Number(r.min_amount) : (d && d.settings ? Number(d.settings.usd_t1_min) : 70) || 70; };
  const evcWhy = (r, q) => ({ min_amount: "an order of at least $" + (Number(q.min) || 70), exhausted: "this code was already used", user_limit: "this code was already used", expired: "this code has expired", too_many: "too many attempts, try again in 10 minutes", plan_not_allowed: "this plan", invalid: "this code is not valid for your account" }[r] || "this code is not valid");
  function evcOwn() {   // mã USD thật của chính khách (từ Thử thách), chưa dùng, còn hạn
    const d = chData && !chData.none ? chData : null; if (!d) return null;
    return (d.rewards || []).find(x => x.currency === "USD" && !x.used && (!x.expires_at || new Date(x.expires_at).getTime() > Date.now()) && x.code !== evc.code) || null;
  }
  function enVchBox(mode) {
    if (mode === "guest" || !ppOn() || lang() !== "en" || !session) return "";
    if (!evc.asked) { evc.asked = true; loadCh().then(() => paint()); }
    const own = evcOwn(), applied = EVC_PLANS.some(evcOk);
    /* "Use my voucher" (?vc=MÃ): mã USD của chính khách thì tự áp */
    const want = String(new URLSearchParams(location.search).get("vc") || "").toUpperCase();
    if (!evc.auto && want && chData && !chData.none && (chData.rewards || []).some(x => x.code === want && x.currency === "USD" && !x.used)) { evc.auto = true; setTimeout(() => evcApply(want), 0); }
    const ownHtml = own ? `<p class="mb-evc-own">You earned <b>$${Number(own.amount).toLocaleString("en-US")} off</b> an order of $${Number(own.min_amount).toLocaleString("en-US")} or more. <button type="button" class="mb-evc-use" data-evc-use="${esc(own.code)}">Use my code</button></p>` : "";
    return `<div class="mb-evc" id="mbEvc"><p class="mb-evc-h">Have a discount code?</p>${ownHtml}
      <form class="mb-evc-f" id="mbEvcF" novalidate><label class="sr-only" for="mbEvcI">Discount code</label><input id="mbEvcI" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" placeholder="Enter code" value="${esc(evc.code)}"${evc.busy ? " disabled" : ""}>
      <button type="submit" class="btn btn-ghost"${evc.busy ? " disabled" : ""}>${evc.busy ? "Checking…" : "Apply"}</button>${applied ? `<button type="button" class="btn btn-ghost" data-evc-clear>Clear</button>` : ""}</form>
      <p class="mb-evc-m${applied ? " is-ok" : ""}" role="status" aria-live="polite">${esc(evc.msg)}</p></div>`;
  }
  async function evcApply(code) {
    code = String(code || "").trim().toUpperCase().slice(0, 40); if (!code || evc.busy) return;
    evc.busy = true; evc.code = code; evc.msg = ""; paint();
    try {
      const rs = await Promise.all(EVC_PLANS.map(async id => { const { data, error } = await sb.functions.invoke(PAYPAL.fn, { body: { action: "quote", item: id, voucher: code } }); return [id, error || !data ? null : data]; }));
      evc.q = {}; const ok = [], no = [];
      for (const [id, d] of rs) { if (!d) continue; evc.q[id] = { valid: d.valid === true, total: Number(d.total), discount: Number(d.discount), reason: d.reason, base: Number(d.amount), min: evcMin(code) }; (d.valid === true ? ok : no).push(id); }
      const nm = id => plEn(enOf(id)), first = EVC_PLANS.find(id => evc.q[id]);
      if (!first) evc.msg = "We could not check this code right now. Please try again.";
      else if (ok.length) evc.msg = "Applied: " + ok.map(id => nm(id) + " (-$" + evc.q[id].discount + ")").join(", ") + "." + (no.length ? " Not for " + no.map(nm).join(" and ") + ": needs " + evcWhy(evc.q[no[0]].reason, evc.q[no[0]]) + "." : "");
      else evc.msg = "This code cannot be applied: " + evcWhy(evc.q[first].reason, evc.q[first]) + ".";
    } catch (e) { evc.q = {}; evc.msg = "We could not check this code right now. Please try again."; }
    evc.busy = false; paint();
  }
  function evcClear() { evc.code = ""; evc.q = {}; evc.msg = ""; paint(); }
  function enCta(pl, mode) {
    const best = pl.id === "y1", cls = best ? "btn-primary" : "btn-ghost";
    if (mode === "guest") return `<button type="button" class="btn ${cls} js-google" data-plan="${pl.id}">Sign in to choose</button>`;
    if (ppOn()) { const q = evcOk(pl.id); return `<button type="button" class="btn ${cls} mb-buy" data-pp="${pl.id}">${esc(ctaWord(pl) || "Get " + plEn(pl))} · ${esc(usd(q ? q.total : enPrice(pl)))}${q ? ` <small class="mb-evc-was">(was ${esc(usd(enPrice(pl)))})</small>` : ""}</button>`; }
    const u = intlUrl(pl);
    if (u) return `<a class="btn ${cls} mb-buy" data-intl="${pl.id}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(ctaWord(pl) || "Get " + plEn(pl))} · ${esc(usd(enPrice(pl)))}</a>`;
    if (waitPlan === pl.id) return `<button type="button" class="btn btn-ghost" disabled>On the list: ${plEn(pl)} ✓</button>`;
    return `<button type="button" class="btn ${cls}" data-wait="${pl.id}">Notify me · ${plEn(pl)}</button>`;
  }
  function enCard(pl, mode) {
    const best = pl.id === "y1", price = enPrice(pl);
    const perks = (pl.id === "m3" ? ["Every standard document in the member library", "New documents added during your plan", "Secure online viewer on any device", "Price locked for the full term", fill(t("rankOn"), { r: rkName(pl.id) })] : pl.id === "m6" ? ["Every standard document in the member library", "Gold-level documents", "New documents added during your plan", "Secure online viewer on any device", "Price locked for the full term", fill(t("rankOn"), { r: rkName(pl.id) })] : ["Every document in the library, including Diamond-only advanced documents", "New documents added during your plan", "Secure online viewer on any device", "Price locked for the full term", fill(t("rankOn"), { r: rkName(pl.id) })]).map(x => `<li>${CHECK}<span>${esc(x)}</span></li>`).join("");
    const tag = promoOn() && pl.list != null ? `<p class="mb-up-tag">Founding-member price</p>` : (enEnded() && pl.list != null ? `<p class="mb-up-tag is-off">Founding offer ended</p>` : "");
    const was = enStrike(pl) ? `<p class="mb-up-was"><span class="sr-only">List price: </span><del>${esc(usd(pl.list))}</del><span class="mb-off">Save ${Math.round((1 - pl.sale / pl.list) * 100)}%</span></p>` : "";
    const revert = best && promoOn() && pl.list != null ? `<p class="mb-revert">After the offer ends, this plan is ${esc(usd(pl.list))}.</p>` : "";
    const p3 = enPrice(enOf("m3")), moPct = pl.id === "m3" || pl.life ? 0 : Math.round((1 - (price / pl.months) / (p3 / enOf("m3").months)) * 100);
    const save = moPct > 0 ? `<p class="mb-up-save">${esc(fill(t("saveMo"), { p: moPct }))}</p>` : "";
    return `<li class="mb-up-plan${best ? " is-best" : ""}${sel === pl.id ? " is-sel" : ""}" data-t="${pl.id}">${best ? `<span class="mb-ribbon">Best value</span>` : ""}${tag}
      <h3>${plEn(pl)}</h3><p class="mb-rank-chip" data-t="${pl.id}">${gem(pl.id, 14)}<span>${esc(rkName(pl.id))}</span></p><p class="mb-up-fit">${esc(t("fit_" + pl.id))}</p>${was}
      <p class="mb-up-price">${numHtml(price, "usd", pl.id)}<small> one-time</small></p>
      <p class="mb-up-day">${pl.life ? "Pay once, keep it for life" : `${best ? `<b>about ${esc(usd2(price / pl.days))} a day</b> · ` : ""}${esc(usd2(price / pl.months))} a month`}</p>${revert}${best ? seatsHtml(mode) : ""}
      ${save}<ul class="mb-up-list">${perks}</ul>${best ? privBox() : ""}${enCta(pl, mode)}</li>`;
  }
  function upsellBlockEN(mode) {
    const m3 = enOf("m3"), m6 = enOf("m6"), y1 = enOf("y1"), p3 = enPrice(m3), p6 = enPrice(m6), p12 = enPrice(y1);
    const quarterly = p3 * 6, saveQ = quarterly - p6, pctQ = Math.round(saveQ / quarterly * 100);   // renew the 6-month plan six times = 3 years
    const monthGap = p3 / 6 - p6 / 36;
    const real = products.filter(p => p.id !== ALL_ID && !p.sample), sum = real.reduce((s, p) => s + (Number(p.price_usd) || 0), 0);
    const endTxt = PROMO.end ? new Date(PROMO.end + "T12:00:00+07:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "";
    const promo = promoOn() ? `<div class="mb-promo"><span>Founding-member price ends in</span>${countdown()}</div>` : (timeUp() ? `<p class="mb-fine">The founding offer has ended. Today's price is the list price.</p>` : "");
    const loss = [
      saveQ > 0 ? `Every month on the 6-month plan costs you <b>${esc(usd2(monthGap))} more</b> than the 3-year plan (${esc(usd2(p3 / 6))} vs ${esc(usd2(p6 / 36))}).` : "",
      saveQ > 0 ? `Renewing the 6-month plan six times (3 years) costs <b>${esc(usd(quarterly))}</b>. The 3-year plan is ${esc(usd(p6))}: you keep <b>${esc(usd(saveQ))}</b> (${pctQ}%).` : "",
      promoOn() && y1.list != null && endTxt ? `The founding-member price ends on <b>${esc(endTxt)}</b>. After that, the lifetime plan is ${esc(usd(y1.list))}.` : "",
      real.length >= 2 && sum > p6 ? `Buying our current ${real.length} documents one by one adds up to <b>${esc(usd(sum))}</b>, more than the whole 3-year plan.` : "",
      "Knowledge compounds with time. Every month without a structured process is a month of decisions made without one.",
    ].filter(Boolean).map(x => `<li>${x}</li>`).join("");
    const rows = [[m3, "Baseline", usd2(p3 / 6), usd2(p3 / 183)], [m6, (saveQ === 0 ? "Same" : (saveQ > 0 ? "-" : "+") + usd(Math.abs(saveQ))) + " vs six 6-month renewals", usd2(p6 / 36), usd2(p6 / 1095)], [y1, "Pay once, keep it for life", "—", "—"]]
      .map(([pl, vs, pm, pd]) => `<tr${pl.id === "y1" ? ' class="is-best"' : ""}><td><b>${esc(plEn(pl))}</b></td><td>${esc(usd(enPrice(pl)))}</td><td>${esc(pm)}</td><td>${esc(pd)}</td><td>${esc(vs)}</td></tr>`).join("");
    const path = [["Month 1", "Lay the base: budgeting, an emergency fund and the core rules."], ["Month 3", "Build a process: capital allocation, position sizing and a decision journal."], ["Month 6", "Stress-test it: market cycles, drawdowns and your own behavior."], ["Month 12", "Make it a habit: decisions you can explain, in any market."]]
      .map(([a, b]) => `<li class="mb-tl-i"><b>${a}</b><p>${esc(b)}</p></li>`).join("");
    const yes = ["Every document available at your rank for the whole term", "A secure viewer: read online, on any device", "New documents as we add them"].map(x => `<li>${CHECK}<span>${esc(x)}</span></li>`).join("");
    const no = ["Buy or sell signals or personal investment advice", "Any promise of profit or investment results", "Downloads, or the right to share documents with others"].map(x => `<li><svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>${esc(x)}</span></li>`).join("");
    const faq = [
      ["Is this financial advice?", "No. Everything here is educational. We do not give personalized advice or signals, and investing involves risk, including the loss of some or all of your capital."],
      ["Is it a subscription? Will you charge me again?", "No. Each plan is paid once for a fixed term and does not renew automatically. You can renew when you choose."],
      ["Can I get a refund?", "Documents unlock the moment you pay, so purchases are final once access is open, except where the law requires otherwise or if we made a payment error. See the Terms."],
      ["What happens when my plan ends?", "Plan access ends at expiry. Documents you bought separately stay yours. You can renew at any time."],
      ["Which currency and payment methods?", "Prices are in US dollars. Payment methods are shown at checkout, before you pay."],
    ].map(([q, a]) => `<details class="mb-q"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("");
    const ackBox = mode === "member" && enPay() ? `<div class="mb-ack-w"><label class="mb-ack"><input type="checkbox" id="mbAck"${ack ? " checked" : ""}><span>${ackText()}</span></label><p class="mb-ack-err" role="alert" hidden>${esc(t("ackNeed"))}</p>${payErr ? `<p class="mb-err" id="mbPayErr" role="alert">${esc(payErr)}</p>` : ""}</div>` : (payErr ? `<p class="mb-err" id="mbPayErr" role="alert">${esc(payErr)}</p>` : "");
    const noPay = mode === "member" && !enPay() ? `<p class="mb-fine">${esc(waitPlan ? "You are on the waiting list. We will let you know as soon as international checkout (USD) opens." : "International checkout (USD) opens soon. Tap Notify me on the plan you want and we will let you know the moment it does.")}</p>` : "";
    if (mode === "member" && isUpg()) {
      const mine = forMe(PLANS_EN); if (!mine.length) return "";
      return `<section class="mb-sec mb-up is-upg" id="mbPlans">${upgHead(mine)}${promo}${ackBox}
      <ul class="mb-up-plans${mine.length === 3 ? " is-3" : mine.length === 1 ? " is-1" : ""}">${mine.map(p => enCard(p, mode)).join("")}</ul>${enVchBox(mode)}${noPay}
      <p class="mb-fine mb-policy">${esc(t("refundPolicy"))} <a href="terms.html">${esc(t("termsLink"))}</a></p></section>`;
    }
    return `<section class="mb-sec mb-up" id="mbPlans">
      <p class="eyebrow">Become a member</p>
      <h2 class="mb-h2 mb-up-h">Get the whole library for life: ${esc(usd(p12))}, paid once.</h2>
      <p class="mb-lead2">One payment. Full access to every guide, framework and template in the member library for the length of your plan, including everything we add while it is active.</p>
      ${promo}
      ${ackBox}
      <ul class="mb-up-plans is-3">${PLANS_EN.map(p => enCard(p, mode)).join("")}</ul>
      ${enVchBox(mode)}${noPay}
      ${privTable(PLANS_EN, id => usd2(enPrice(enOf(id)) / enOf(id).months) + "/mo")}
      ${saveQ > 0 ? `<p class="mb-gap">Choose 3 years and pay <b>${esc(usd(saveQ))} less</b> than renewing the 6-month plan six times (${esc(usd(quarterly))}). That is ${esc(usd2(p6 / 36))} a month instead of ${esc(usd2(p3 / 6))}.</p>` : ""}
      <h3 class="mb-h3">What you will actually read inside</h3><ul class="mb-bens"><li class="mb-ben"><h3>Price and market structure</h3><p>Read a candle, swings, BOS and CHOCH, and how the market really moves instead of reacting by feel.</p></li><li class="mb-ben"><h3>Cash flow and liquidity</h3><p>What liquidity is, sweeps, negative and positive order flow, and why shakeouts come before price moves on.</p></li><li class="mb-ben"><h3>Supply and demand zones</h3><p>Order blocks, FVG, how to score a price zone and the cases where you should stay out.</p></li><li class="mb-ben"><h3>Psychology and traps</h3><p>Spot liquidity traps, why the crowd enters at the wrong place, and a pre-trade checklist so emotion does not decide.</p></li><li class="mb-ben"><h3>Cycles and trends</h3><p>Measure the drop in each cycle, find the stuck zones, plan deployment and profit-taking discipline for stocks, Bitcoin and gold.</p></li><li class="mb-ben"><h3>Risk management</h3><p>Position sizing, planned stop-losses and diversification, so one mistake does not erase years of progress.</p></li></ul><h3 class="mb-h3">The three costliest beginner mistakes</h3><ul class="mb-bens"><li class="mb-ben"><h3>Chasing the top out of FOMO</h3><p>Price jumps, everyone talks about it, you finally buy, and much of the move is over. Defence: split buying into steps and never buy just because price rose.</p></li><li class="mb-ben"><h3>Missing the uptrend by waiting</h3><p>Waiting for cheaper while the trend has turned up. Defence: define entry conditions in advance with clear criteria.</p></li><li class="mb-ben"><h3>Panic selling near the bottom</h3><p>Price falls hard, you sell to stop the fear, then the market recovers. Defence: know how much drop you can bear and have a plan for each scenario.</p></li></ul><h3 class="mb-h3">Uptrend, sideways, downtrend: know where you are</h3><ul class="mb-bens"><li class="mb-ben"><h3>Uptrend: higher highs and lows</h3><p>Stay disciplined; do not pour in all your capital after a hot run.</p></li><li class="mb-ben"><h3>Sideways: a range</h3><p>Be patient, trade less, observe and prepare your plan.</p></li><li class="mb-ben"><h3>Downtrend: using it to buy cheaper</h3><p>Only consider assets you understand with solid fundamentals. Split capital, buy in steps by plan (DCA), keep some cash, avoid borrowed money. A 50% loss needs a 100% gain to break even.</p></li></ul><p class="mb-fine">These are topic names and simplified educational descriptions, not a recommendation to buy or sell or a market forecast, and no returns are guaranteed.</p>
      <h3 class="mb-h3">What waiting costs you</h3><ul class="mb-loss">${loss}</ul>
      <h3 class="mb-h3">Compare the plans</h3>
      <div class="ql-tw" tabindex="0" role="region" aria-label="Plan comparison"><table class="ql-t mb-cmp-t"><thead><tr><th>Plan</th><th>Total</th><th>Per month</th><th>Per day</th><th>Cost vs shorter plans</th></tr></thead><tbody>${rows}</tbody></table></div>
      <h3 class="mb-h3">A suggested path through the year</h3><ol class="mb-tl is-4">${path}</ol><p class="mb-fine">This is a suggested learning path. No document guarantees an investment result.</p>
      <h3 class="mb-h3">Clear before you buy</h3>
      <div class="mb-clear"><div><h4>What you get</h4><ul class="mb-yn mb-yes">${yes}</ul></div><div><h4>What you do not get</h4><ul class="mb-yn mb-no">${no}</ul></div></div>
      <p class="mb-fine mb-policy">${esc(t("refundPolicy"))} <a href="terms.html">${esc(t("termsLink"))}</a></p>
      <div class="mb-faq mb-faq-up">${faq}</div>
    </section>`;
  }
  const diaCount = () => products.filter(p => p.min_tier === "y1" && !p.sample).length;
  function privBox() {   // hộp đặc quyền trong thẻ Diamond
    const n = diaCount(), note = session ? (n > 0 ? fill(t("diaN"), { n }) : t("diaNone")) : "";
    const L = lang() === "vi"
      ? ["Mở tài liệu cấp cao chỉ dành cho Kim cương", "Gồm cả mọi tài liệu cấp Vàng", "Nhận diện nổi bật nhất: viền ngũ sắc chuyển động trên tài khoản và menu"]
      : ["Open advanced documents reserved for Diamond", "Every Gold-level document included", "The most prominent identity: animated iridescent border on your account and menu"];
    return `<div class="mb-privs"><p class="mb-privs-t">${gem("y1", 16)}<b>${esc(t("privT"))}</b></p><ul>${L.map(x => `<li>${esc(x)}</li>`).join("")}</ul>${note ? `<p class="mb-privs-n">${esc(note)}</p>` : ""}</div>`;
  }
  function privTable(plans, price) {   // bảng "mỗi hạng mở ra điều gì"
    const Y = '<span class="mb-yes-c" aria-label="yes">✓</span>', N = '<span class="mb-no-c" aria-label="no">—</span>', ids = plans.map(p => p.id);
    const row = (label, f) => `<tr><td>${esc(label)}</td>${ids.map(id => `<td${id === "y1" ? ' class="is-best"' : ""}>${f(id)}</td>`).join("")}</tr>`;
    return `<h3 class="mb-h3">${esc(t("privCmp"))}</h3><div class="ql-tw" tabindex="0" role="region" aria-label="${esc(t("privCmp"))}"><table class="ql-t mb-cmp-t mb-priv-t"><thead><tr><th><span class="sr-only">${esc(t("privCmp"))}</span></th>${plans.map(p => `<th data-t="${p.id}"${p.id === "y1" ? ' class="is-best"' : ""}>${gem(p.id, 14)} ${esc(rkName(p.id))}</th>`).join("")}</tr></thead><tbody>
      ${row(t("privDocs"), () => Y)}${row(t("privGold"), id => (id === "m3" ? N : Y))}${row(t("privDia"), id => (id === "y1" ? Y : N))}${row(t("privView"), () => Y)}${row(t("privLook"), id => esc(t("look_" + id)))}${row(t("privMo"), id => `<b>${esc(price(id))}</b>`)}
      </tbody></table></div>`;
  }
  const vnd = n => Number(n).toLocaleString("vi-VN") + " đ";
  const vnd1k = n => vnd(Math.round(n / 1000) * 1000);
  function upsellBlock(mode) {
    return lang() === "en" ? upsellBlockEN(mode) : upsellBlockVI(mode);
  }
  /* KHUNG THANH TOÁN 2 CỘT: trái là tóm tắt đơn (giá gói, mã, số tiền), phải là mã giảm giá, xác nhận và nút trả tiền.
     Mọi con số lấy từ bảng offer hoặc từ báo giá của máy chủ (create-payment, quote). Trang không tự tính giảm giá. */
  /* VOUCHER CỦA TÔI: liệt kê mã đang có (mã chung do quản trị chọn + mã cá nhân từ thử thách và chào mừng), số lượng và hạn. Dữ liệu từ máy chủ; hạn là hạn thật. */
  const walFmt = ms => { ms = Math.max(0, ms); const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s2 = Math.floor(ms % 6e4 / 1e3), p = n => String(n).padStart(2, "0"); return (d ? d + " ngày " : "") + p(h) + ":" + p(m) + ":" + p(s2); };
  function walletList() {
    if (lang() !== "vi") return [];
    const out = [], d = chData && !chData.none ? chData : null;
    if (defVch && defVch.code && !defVch.legacy && (!defVch.expires_at || new Date(defVch.expires_at).getTime() > Date.now())) out.push({ code: defVch.code, kind: "def", end: defVch.expires_at ? new Date(defVch.expires_at).getTime() : 0, label: vchType(defVch.code).replace(" · " + t("coDefault"), ""), min: Number(defVch.min_amount) || 0 });
    if (d) (d.rewards || []).filter(r => (r.currency || "VND") === "VND" && !r.used && new Date(r.expires_at).getTime() > Date.now()).forEach(r => out.push({ code: r.code, tier: r.tier, kind: [3, 5, 6, 7, 8].includes(r.tier) ? "wel" : r.tier === 4 ? "rep" : "ch", end: new Date(r.expires_at).getTime(), label: money(r.amount), min: Number(r.min_amount) || 0 }));
    /* Bản lưu dự phòng của mã chào mừng trên máy này: nếu máy chủ chưa trả về (lỗi mạng, tải chậm) thì mã vẫn hiện, máy chủ vẫn là nơi quyết định mã còn dùng được hay không */
    try {
      const uid = session && session.user && session.user.id, all = JSON.parse(localStorage.getItem("wc_wel_bk") || "{}");
      if (d) (d.rewards || []).filter(r => r.tier === 3 && (r.currency || "VND") === "VND" && !r.used && new Date(r.expires_at).getTime() > Date.now()).forEach(r => { if (uid) { all[uid] = { code: r.code, amount: r.amount, min_amount: r.min_amount, expires_at: r.expires_at }; localStorage.setItem("wc_wel_bk", JSON.stringify(all)); } });
      const b = uid && all[uid], known = d && (d.rewards || []).some(r => b && r.code === b.code);
      if (b && !known && new Date(b.expires_at).getTime() > Date.now() && !out.some(x => x.code === b.code)) out.push({ code: b.code, kind: "wel", end: new Date(b.expires_at).getTime(), label: money(b.amount), min: Number(b.min_amount) || 0 });
    } catch (e) { }
    return out;
  }
  function walletBox() {
    const L = walletList(); if (!L.length) return "";
    return `<section class="mb-wal" id="mbWal" aria-label="${esc(t("walT"))}"><div class="mb-wal-h"><h2>${esc(t("walT"))}</h2><span class="mb-wal-n" aria-hidden="true">${L.length}</span><span class="sr-only">${esc(fill(t("walCnt"), { n: L.length }))}</span></div>
      <p class="mb-wal-r">${esc(t("walRule"))}</p><ul class="mb-wal-l">${L.map(v => {
        const left = v.end ? v.end - Date.now() : 0, hot = v.end && left <= 864e5;
        return `<li class="mb-wal-i${hot ? " is-hot" : ""}"><span class="mb-wal-k">${esc(t(v.kind === "def" ? "walDef" : v.kind === "wel" ? "walWel" : v.kind === "rep" ? "walRep" : "walCh"))}</span><b class="mb-wal-v">${esc(v.label)}</b><span class="mb-wal-m">${esc(v.min ? fill(t("walMin"), { m: vnd(v.min) }) : t("walAny"))}</span>
          <span class="mb-wal-e${hot ? " is-hot" : ""}">${v.end ? esc(fill(t("walEnd"), { d: fmtDate(v.end) })) + ` · <b data-vc-cd="${v.end}" data-u="t">${esc(walFmt(left))}</b>` : esc(t("walOpen"))}</span>
          <div class="mb-wal-c"><code>${esc(v.code)}</code><button type="button" class="btn btn-primary btn-sm" data-wuse="${esc(v.code)}">${esc(t("walUse"))}</button></div></li>`;
      }).join("")}</ul></section>`;
  }
  function vchType(code) {
    if (/^WELCOME/.test(code)) return "Quà chào mừng";
    const d = defVch && defVch.code === code && !defVch.legacy ? defVch : null; if (!d) return defVch && defVch.code === code ? t("vk_other") + " · " + t("coDefault") : t("vk_own");
    const k = d.kind === "percent" ? fill(t("vk_percent"), { v: d.value }) : d.kind === "amount" ? fill(t("vk_amount"), { v: vnd(d.value) }) : d.kind === "fixed" ? t("vk_fixed") : t("vk_other");
    return k + " · " + t("coDefault");
  }
  /* Khấu trừ khi nâng cấp gói (máy chủ tính, create-payment quote): phần chưa dùng của số tiền đã trả */
  let upQ = null;
  function loadUp() {
    if (upQ || !session || !isUpg()) return;
    upQ = {};
    sb.functions.invoke(PAYMENTS.fn, { body: { quote: true, items: viPlans().map(p => p.id) } }).then(({ data }) => {
      let any = false; Object.entries((data && data.quote) || {}).forEach(([k, v]) => { if (v && v.upgrade > 0) { upQ[k] = v.upgrade; any = true; } });
      if (any) paint();
    }, () => { });
  }
  function coPanel(mode, vchBox, ackBox) {
    if (mode !== "member" || !payOn() || lang() !== "vi" || !sel) return "";
    const pl = PLANS.find(p => p.id === sel); if (!pl || !viPlans().includes(pl) || !forMe(viPlans()).includes(pl)) return "";
    loadUp();
    const base = priceNow(pl).vi, qa = vch.quote && vch.quote[pl.id], q = vq(pl.id), upg = (upQ && upQ[pl.id]) || 0, tot = Math.max(1000, (q ? q.total : base) - upg);
    const rj = (qa && qa.reasons) || {}, bad = vch.codes.filter(c => rj[c]);
    const miss = bad.map(c => `<p class="mb-co-no" role="status">${esc(fill(t("coNoVc"), { c, r: t("vch_" + rj[c]) || t("vch_invalid") }))}</p>`).join("");
    const steps = stepsOf(pl.id), saved = q ? q.discount : 0;
    return `<div class="mb-co" id="mbCo" data-plan="${pl.id}">
      <div class="mb-co-l"><p class="eyebrow">${esc(t("coEy"))}</p><h3 class="mb-co-h">${esc(t("pn" + pkOf(pl)))} <span class="mb-rank-chip" data-t="${pl.id}">${gem(pl.id, 14)}<span>${esc(rkName(pl.id))}</span></span></h3>
        <p class="mb-co-d">${esc(pl.life ? t("coDurL") : fill(t("coDur"), { d: pl.days }))}</p>
        <dl class="mb-co-s"><div><dt>${esc(t("coBase"))}</dt><dd data-co="base">${esc(vnd(q ? q.base : base))}</dd></div>
        ${steps.map((x, i) => `<div class="is-vc"><dt>${esc(fill(t("coVc"), { c: x.code }))}<small>${esc(vchType(x.code))}</small></dt><dd data-co="${steps.length > 1 ? "disc" + (i + 1) : "disc"}">−${esc(vnd(x.discount))}</dd></div>`).join("")}
        ${steps.length > 1 ? `<div class="is-vc is-sum"><dt>${esc(t("coDisc"))}</dt><dd data-co="disc">−${esc(vnd(saved))}</dd></div>` : ""}
        ${upg > 0 ? `<div class="is-vc"><dt>Khấu trừ phần chưa dùng của gói đang có</dt><dd data-co="upg">−${esc(vnd(upg))}</dd></div>` : ""}
        <div class="is-tot"><dt>${esc(t("coTot"))}</dt><dd data-co="total">${esc(vnd(tot))}</dd></div></dl>
        ${saved > 0 ? `<p class="mb-co-save" data-co="save">${esc(fill(t("coSave"), { d: vnd(saved), p: Math.round(saved / (q.base || base) * 100) }))}</p>` : ""}${miss}
        <p class="mb-fine">${esc(t("coSrv"))}</p>
        <button type="button" class="mb-co-x" id="mbCoX">${esc(t("coChange"))}</button> <button type="button" class="mb-co-x" data-cart="${pl.id}">${esc(t("cartLater"))}</button></div>
      <div class="mb-co-r">${vchBox}${ackBox}<button type="button" class="btn btn-primary btn-lg mb-buy mb-co-pay" data-pay="${pl.id}">${esc(fill(t("coPay"), { p: vnd(tot) }))}</button><p class="mb-fine">${esc(t("coAfter"))}</p></div>
    </div>`;
  }
  function upsellBlockVI(mode) {
    const plans = viPlans(), m3 = PLANS[0], m6 = PLANS[1], y1 = PLANS[2];
    const p3 = priceNow(m3).vi, p6 = priceNow(m6).vi, p12 = priceNow(y1).vi;
    const quarterly = p3 * 6, saveQ = quarterly - p6, pctQ = Math.round(saveQ / quarterly * 100), monthGap = p3 / 6 - p6 / 36;   // gia hạn gói 6 tháng 6 lần = 3 năm
    const real = products.filter(p => p.id !== ALL_ID && !p.sample), sum = real.reduce((s2, p) => s2 + (Number(p.price_vnd) || 0), 0);
    const endTxt = PROMO.end ? new Date(PROMO.end + "T12:00:00+07:00").toLocaleDateString("vi-VN", { day: "numeric", month: "long", year: "numeric" }) : "";
    const promo = promoOn() ? `<div class="mb-promo"><span>${esc(t("promoEnds"))}</span>${countdown()}</div>` : (timeUp() ? `<p class="mb-fine">${esc(t("ended"))}</p>` : "");
    const loss = [
      saveQ > 0 ? `Mỗi tháng ở gói 6 tháng tốn thêm <b>${esc(vnd1k(monthGap))}</b> so với gói 3 năm (${esc(vnd1k(p3 / 6))} so với ${esc(vnd1k(p6 / 36))}).` : "",
      saveQ > 0 ? `Gia hạn gói 6 tháng 6 lần (đủ 3 năm) tốn <b>${esc(vnd(quarterly))}</b>. Gói 3 năm là ${esc(vnd(p6))}: bạn giữ lại <b>${esc(vnd(saveQ))}</b> (${pctQ}%).` : "",
      promoOn() && endTxt ? `Giá ưu đãi kết thúc ngày <b>${esc(endTxt)}</b>. Sau đó gói trọn đời là ${esc(vnd(y1.list.vi))}.` : "",
      real.length >= 2 && sum > p6 ? `Mua lẻ ${real.length} tài liệu hiện có cộng lại <b>${esc(vnd(sum))}</b>, cao hơn cả gói 3 năm.` : "",
      "Tri thức tích lũy theo thời gian. Mỗi tháng thiếu một quy trình rõ ràng là một tháng ra quyết định thiếu nền tảng.",
    ].filter(Boolean).map(x => `<li>${x}</li>`).join("");
    const rows = plans.map(pl => {
      const pr = priceNow(pl).vi, vs = pl.id === "m3" ? "Mốc so sánh" : pl.id === "m6" ? (saveQ === 0 ? "Bằng" : (saveQ > 0 ? "-" : "+") + vnd(Math.abs(saveQ))) + " so với gia hạn gói 6 tháng 6 lần" : "Trả một lần, dùng mãi";
      return `<tr${pl.id === "y1" ? ' class="is-best"' : ""}><td><b>${esc(plVi(pl))}</b></td><td>${esc(vnd(pr))}</td><td>${pl.months ? esc(vnd1k(pr / pl.months)) : "—"}</td><td>${pl.days ? esc(vnd(Math.round(pr / pl.days / 100) * 100)) : "—"}</td><td>${esc(vs)}</td></tr>`;
    }).join("");
    const path = [["Tháng 1", "Dựng nền: ngân sách, quỹ khẩn cấp và các nguyên tắc cốt lõi."], ["Tháng 3", "Có quy trình: phân bổ vốn, quy mô vị thế và nhật ký quyết định."], ["Tháng 6", "Thử sức bền: chu kỳ thị trường, mức sụt giảm và hành vi của chính bạn."], ["Tháng 12", "Thành thói quen: quyết định có thể giải thích được, trong mọi thị trường."]]
      .map(([a2, b2]) => `<li class="mb-tl-i"><b>${a2}</b><p>${esc(b2)}</p></li>`).join("");
    const yes = ["Toàn bộ tài liệu theo hạng của bạn suốt thời hạn gói", "Trình xem bảo mật: đọc trực tuyến trên mọi thiết bị", "Tài liệu mới được thêm trong thời gian bạn còn gói"].map(x => `<li>${CHECK}<span>${esc(x)}</span></li>`).join("");
    const no = ["Tín hiệu mua bán hoặc tư vấn đầu tư cá nhân", "Bất kỳ cam kết nào về lợi nhuận hay kết quả đầu tư", "Quyền tải tệp về hoặc chia sẻ tài liệu cho người khác"].map(x => `<li><svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>${esc(x)}</span></li>`).join("");
    const faq = [
      ["Đây có phải lời khuyên đầu tư không?", "Không. Mọi nội dung chỉ nhằm mục đích giáo dục. Chúng tôi không đưa ra tư vấn cá nhân hay tín hiệu giao dịch, và đầu tư luôn có rủi ro, kể cả mất một phần hoặc toàn bộ vốn."],
      ["Có tự động gia hạn không?", "Không. Mỗi gói trả một lần cho một thời hạn cố định và không tự gia hạn. Bạn gia hạn khi muốn."],
      ["Gói hết hạn thì sao?", "Quyền xem theo gói kết thúc khi hết hạn. Tài liệu bạn mua lẻ vẫn thuộc về bạn. Bạn có thể gia hạn bất cứ lúc nào."],
      ["Thanh toán bằng cách nào?", "Quét mã VietQR hoặc chuyển khoản ngân hàng (VND) qua cổng payOS. Hệ thống tự mở quyền ngay khi nhận được tiền."],
    ].map(([q, a2]) => `<details class="mb-q"><summary>${esc(q)}</summary><p>${esc(a2)}</p></details>`).join("");
    const ackBox = mode === "member" ? `<div class="mb-ack-w"><label class="mb-ack"><input type="checkbox" id="mbAck"${ack ? " checked" : ""}><span>${ackText()}</span></label><p class="mb-ack-err" role="alert" hidden>${esc(t("ackNeed"))}</p>${payErr ? `<p class="mb-err" id="mbPayErr" role="alert">${esc(payErr)}</p>` : ""}</div>` : "";
    const noPay = mode === "member" && !payOn() ? `<p class="mb-fine">${esc(t("payNote"))}</p>` : "";
    const chips = vch.codes.map(c => `<span class="mb-vch-chip"><span>${esc(defVch && defVch.code === c ? t("vchLabelDef") : t("vchLabelOwn"))}</span><code>${esc(c)}</code><button type="button" data-vx="${esc(c)}">${esc(t("vchRemove"))}</button></span>`).join("");
    const TICKET = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9a2 2 0 002-2V6h14v1a2 2 0 002 2v1a2 2 0 000 4v1a2 2 0 00-2 2v1H5v-1a2 2 0 00-2-2v-1a2 2 0 000-4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 7v10" stroke="currentColor" stroke-width="1.7" stroke-dasharray="2 3"/></svg>';
    const sugg = walletList().filter(v => !vch.codes.includes(v.code)).slice(0, 4);
    const sgHtml = vch.codes.length < 3 ? (sugg.length
      ? `<div class="mb-vch-sg"><p class="mb-vch-sg-t">${esc(t("vchSg"))}</p><ul>${sugg.map(v => `<li><button type="button" class="mb-vch-sgb is-${v.kind}" data-vsg="${esc(v.code)}"><span class="mb-vch-sg-k">${esc(t(v.kind === "def" ? "walDef" : v.kind === "wel" ? "walWel" : v.kind === "rep" ? "walRep" : "walCh"))}</span><b>${esc(v.label)}</b><code class="mb-vch-sg-c">${esc(v.code)}</code><span class="mb-vch-sg-m">${esc(v.min ? fill(t("vchSgMin"), { m: vnd(v.min) }) : t("vchSgAny"))}</span><span class="mb-vch-sg-a">${esc(t("vchSgAdd"))}</span></button></li>`).join("")}</ul>${sugg.some(v => v.kind === "wel") ? `<p class="mb-vch-sg-s">${esc(t("vchSgSaved"))}</p>` : ""}</div>`
      : `<p class="mb-vch-sg-n">${esc(t("vchSgNone"))} <a href="#challenge">${esc(t("vchSgGo"))}</a></p>`) : "";
    const vchBox = mode === "member" && payOn() ? `<div class="mb-vch" id="mbVch"><div class="mb-vch-card">
      <div class="mb-vch-hd"><span class="mb-vch-ic">${TICKET}</span><div><label class="mb-vch-t" id="mbVchT" for="mbVc">${esc(t("vchHd"))}</label><p class="mb-vch-hs">${esc(t("vchHdD"))}</p></div></div>
      ${chips ? `<div class="mb-vch-on">${chips}</div>` : ""}${vch.codes.length < 3
      ? `<form class="mb-vch-f" id="mbVchF" novalidate><span class="mb-vch-in">${TICKET}<input id="mbVc" type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="32" placeholder="${esc(t("vchPh"))}" aria-label="${esc(t(vch.codes.length ? "vchAsk2" : "vchAsk"))}"></span><button type="submit" class="btn btn-primary"${vch.busy ? " disabled" : ""}>${esc(t("vchApply"))}</button></form>` : ""}
      <p class="mb-vch-m${vch.kind ? " is-" + vch.kind : ""}" role="status" aria-live="polite">${esc(vch.msg)}</p>${vch.codes.length ? `<span class="vc-hint" data-vc-code="${esc(vch.codes[vch.codes.length - 1])}"></span>` : ""}${sgHtml}</div></div>` : "";
    if (mode === "member" && isUpg()) {   // đã là thành viên: chỉ hạng cao hơn (hoặc gia hạn khi sắp hết), bỏ phần thuyết phục dành cho khách mới
      const mine = forMe(plans); if (!mine.length) return "";
      const co = coPanel(mode, vchBox, ackBox);
      return `<section class="mb-sec mb-up is-upg" id="mbPlans">${upgHead(mine)}${promo}${co || ackBox}
      <ul class="mb-up-plans${mine.length === 3 ? " is-3" : mine.length === 1 ? " is-1" : ""}">${mine.map(p => planCard(p, mode)).join("")}</ul>${co ? "" : vchBox}${noPay}
      <p class="mb-fine mb-policy">${esc(t("refundPolicy"))} <a href="terms.html">${esc(t("termsLink"))}</a></p></section>`;
    }
    return `<section class="mb-sec mb-up" id="mbPlans">
      <p class="eyebrow">${esc(t("upEy"))}</p>
      <h2 class="mb-h2 mb-up-h">${esc(fill(t("upH"), { x: fday() }))}</h2><p class="mb-lead2">${esc(t("upLead"))}</p>
      ${promo}
      ${coPanel(mode, vchBox, ackBox) || ackBox}
      <ul class="mb-up-plans${plans.length === 3 ? " is-3" : ""}">${plans.map(p => planCard(p, mode)).join("")}</ul>
      ${coPanel(mode, vchBox, ackBox) ? "" : vchBox}
      ${noPay}
      ${privTable(plans, id => (PLANS.find(p => p.id === id).months ? vnd1k(priceNow(PLANS.find(p => p.id === id)).vi / PLANS.find(p => p.id === id).months) + "/tháng" : "trả một lần"))}
      ${saveQ > 0 ? `<p class="mb-gap">Chọn 3 năm để trả <b>ít hơn ${esc(vnd(saveQ))}</b> so với gia hạn gói 6 tháng 6 lần (${esc(vnd(quarterly))}). Chỉ ${esc(vnd1k(p6 / 36))} mỗi tháng thay vì ${esc(vnd1k(p3 / 6))}.</p>` : ""}
      <h3 class="mb-h3">Bạn sẽ thực sự đọc được gì bên trong</h3><ul class="mb-bens"><li class="mb-ben"><h3>Giá và cấu trúc thị trường</h3><p>Đọc nến, đỉnh đáy, lúc xu hướng tiếp tục và lúc đảo chiều, cách thị trường thực sự di chuyển thay vì phản ứng theo cảm tính.</p></li><li class="mb-ben"><h3>Dòng tiền và thanh khoản</h3><p>Thanh khoản là gì, vì sao giá quét qua vùng nhiều lệnh chờ rồi quay đầu, vì sao có cú rũ bỏ trước khi giá đi tiếp.</p></li><li class="mb-ben"><h3>Vùng cung cầu: mua bán ở đâu</h3><p>Vùng giá có nhiều lệnh lớn và khoảng trống giá, cách chấm điểm một vùng giá và các trường hợp nên đứng ngoài.</p></li><li class="mb-ben"><h3>Tâm lý và bẫy thị trường</h3><p>Nhận diện bẫy thanh khoản, vì sao đám đông hay vào sai chỗ, và checklist trước mỗi lệnh để không quyết định bằng cảm xúc.</p></li><li class="mb-ben"><h3>Chu kỳ và xu hướng</h3><p>Đo mức giảm theo từng chu kỳ, tìm vùng kẹt cứng, kế hoạch giải ngân và kỷ luật chốt lời cho cổ phiếu, Bitcoin và vàng.</p></li><li class="mb-ben"><h3>Quản trị rủi ro</h3><p>Quy mô vị thế, cắt lỗ có kế hoạch và đa dạng hóa, để một sai lầm không xóa sạch thành quả nhiều năm.</p></li></ul><h3 class="mb-h3">Ba sai lầm tốn tiền nhất của người mới</h3><ul class="mb-bens"><li class="mb-ben"><h3>Đu đỉnh vì sợ lỡ cơ hội</h3><p>Giá tăng nhanh, ai cũng nhắc, bạn mới vào, lúc đó phần lớn đà tăng đã qua. Cách phòng: chia nhỏ lệnh mua và không mua chỉ vì giá vừa tăng.</p></li><li class="mb-ben"><h3>Bỏ lỡ chu kỳ tăng vì chờ quá lâu</h3><p>Chờ giá rẻ hơn trong khi xu hướng đã đổi sang tăng. Cách phòng: định trước điều kiện vào lệnh bằng tiêu chí rõ ràng.</p></li><li class="mb-ben"><h3>Bán tháo ở đáy vì hoảng loạn</h3><p>Giá giảm sâu, bạn bán để hết sợ rồi thị trường hồi phục. Cách phòng: biết trước mình chịu được mức giảm bao nhiêu và có kế hoạch cho từng kịch bản.</p></li></ul><h3 class="mb-h3">Thị trường tăng, đi ngang, giảm: biết mình đang ở đâu</h3><ul class="mb-bens"><li class="mb-ben"><h3>Thị trường tăng: đỉnh và đáy sau cao hơn</h3><p>Giữ kỷ luật, không dồn toàn bộ vốn khi giá đã tăng nóng.</p></li><li class="mb-ben"><h3>Thị trường đi ngang</h3><p>Kiên nhẫn, giao dịch ít hơn, quan sát và chuẩn bị kế hoạch.</p></li><li class="mb-ben"><h3>Thị trường giảm: vận dụng để mua tài sản giá thấp</h3><p>Chỉ xem xét tài sản bạn hiểu và có nền tảng tốt. Chia vốn, mua dần theo kế hoạch, giữ một phần tiền mặt, không dùng vốn vay. Lỗ 50% cần lãi 100% mới hòa vốn.</p></li></ul><p class="mb-fine">Đây là tên chủ đề và phần mô tả giáo dục, đơn giản hóa, không phải khuyến nghị mua bán hay dự báo thị trường, và không đảm bảo lợi nhuận.</p>
      <h3 class="mb-h3">Chờ thêm sẽ khiến bạn mất gì</h3><ul class="mb-loss">${loss}</ul>
      <h3 class="mb-h3">So sánh các gói</h3>
      <div class="ql-tw" tabindex="0" role="region" aria-label="So sánh các gói"><table class="ql-t mb-cmp-t"><thead><tr><th>Gói</th><th>Tổng</th><th>Mỗi tháng</th><th>Mỗi ngày</th><th>So với gói ngắn hơn</th></tr></thead><tbody>${rows}</tbody></table></div>
      <h3 class="mb-h3">Lộ trình gợi ý trong một năm</h3><ol class="mb-tl is-4">${path}</ol><p class="mb-fine">Đây là lộ trình học gợi ý. Không tài liệu nào bảo đảm kết quả đầu tư.</p>
      <h3 class="mb-h3">Rõ ràng trước khi bạn mua</h3>
      <div class="mb-clear"><div><h4>Bạn nhận được</h4><ul class="mb-yn mb-yes">${yes}</ul></div><div><h4>Bạn không nhận được</h4><ul class="mb-yn mb-no">${no}</ul></div></div>
      <p class="mb-fine mb-policy">${esc(t("refundPolicy"))} <a href="terms.html">${esc(t("termsLink"))}</a></p>
      <div class="mb-faq mb-faq-up">${faq}</div>
    </section>`;
  }

  /* ---------- GIAO DIỆN 1: CHƯA ĐĂNG NHẬP ---------- */
  function guestView() {
    const ben = [["b1t", "b1d", "tools"], ["b2t", "b2d", "risk"], ["b3t", "b3d", "strategy"], ["b4t", "b4d", "foundation"]]
      .map(([a, b, ic]) => `<li class="mb-ben"><span class="mb-ico"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[ic]}</svg></span><h3>${esc(t(a))}</h3><p>${esc(t(b))}</p></li>`).join("");
    const steps = [["s1t", "s1d"], ["s2t", "s2d"], ["s3t", "s3d"]].map(([a, b], i) => `<li class="mb-step"><span class="mb-n">0${i + 1}</span><h3>${esc(t(a))}</h3><p>${esc(t(b))}</p></li>`).join("");
    const pl = [["pl1", "pl1d"], ["pl2", "pl2d"], ["pl3", "pl3d"]].map(([a, b], i) => `<li class="mb-pl${i === 2 ? " is-best" : ""}"><h3>${esc(t(a))}</h3><p>${esc(t(b))}</p></li>`).join("");
    const faq = [1, 2, 3, 4].map(i => `<details class="mb-q"><summary>${esc(t("q" + i))}</summary><p>${esc(t("a" + i))}${i === 4 ? ` <a href="privacy.html">${esc(lang() === "vi" ? "Chính sách quyền riêng tư" : "Privacy Policy")}</a>.` : ""}</p></details>`).join("");
    return `<div class="mb-guest">
      <section class="mb-hero">
        <p class="eyebrow">${esc(t("eyebrow"))}</p>
        <h1 class="mb-h1">${esc(t("h1"))}</h1>
        <p class="lead">${esc(t("lead"))}</p>
        <div class="mb-cta"><button type="button" class="btn btn-primary btn-lg js-google">${GSVG} ${esc(t("google"))}</button><a class="btn btn-ghost btn-lg" href="library.html">${esc(t("toLib"))}</a></div>
        <p class="mb-fine">${esc(t("free"))}</p>
        ${location.hash === "#okx" ? `<p class="mb-keep" role="status">${esc(lang() === "vi" ? "Đăng nhập xong, bạn xác minh tài khoản OKX ngay tại trang này." : "Sign in, then verify your OKX account on this page.")}</p>` : ""}
        ${(() => { const it = readIntent(); return it && PLAN_IDS.includes(it.plan) ? `<p class="mb-keep" role="status">${esc(fill(t("coKeep"), { p: t(({ m3: "pn6", m6: "pn36", y1: "pnL" })[it.plan]) + " · " + rkName(it.plan) }))}</p>` : ""; })()}
        ${err ? `<p class="mb-err" role="alert">${esc(err)}</p>` : ""}
      </section>
      <section class="mb-sec"><h2 class="mb-h2">${esc(t("benT"))}</h2><ul class="mb-bens">${ben}</ul></section>
      <section class="mb-sec"><h2 class="mb-h2">${esc(t("howT"))}</h2><ol class="mb-steps">${steps}</ol></section>
      ${upsellBlock("guest")}
      <section class="mb-sec"><h2 class="mb-h2">${esc(t("faqT"))}</h2><div class="mb-faq">${faq}</div></section>
      <section class="mb-final"><h2 class="mb-h2">${esc(t("h1"))}</h2><button type="button" class="btn btn-primary btn-lg js-google">${GSVG} ${esc(t("google"))}</button></section>
      <p class="mb-fine">${esc(t("disc"))}</p>
    </div>`;
  }

  /* ---------- GIAO DIỆN 2: ĐÃ ĐĂNG NHẬP ---------- */
  const catalog = () => (products.length ? products : (SHOW_SAMPLES ? SAMPLES.map(s => ({ ...s, sample: true })) : []));
  function cardHtml(p) {
    const has = canRead(p), tl = tierLockedDoc(p), own = owned.get(p.id) || (hasAll() ? owned.get(ALL_ID) : null);
    const title = lang() === "vi" ? p.title_vi : p.title_en, desc = lang() === "vi" ? p.desc_vi : p.desc_en;
    const cat = p.category && ICON[p.category] ? p.category : "foundation";
    let action;
    if (has) action = `<button type="button" class="btn btn-primary" data-open="${esc(p.id)}">${esc(t("read"))}</button>`;
    else if (tl) {   // chưa đủ hạng: gợi ý nâng hạng, vẫn cho mua lẻ riêng tài liệu này nếu có giá
      const solo = payOn() && lang() === "vi" && p.price_vnd > 0 ? `<button type="button" class="btn btn-ghost mb-buy" data-pay="prod:${esc(p.id)}">${esc(t("buySolo"))} · ${esc(money(p.price_vnd, p.price_usd))}</button>`
        : ppOn() && lang() === "en" && Number(p.price_usd) > 0 ? `<button type="button" class="btn btn-ghost mb-buy" data-pp="prod:${esc(p.id)}">${esc(t("buySolo"))} · ${esc(money(p.price_vnd, p.price_usd))}</button>` : "";
      action = `<a class="btn btn-primary mb-upg" href="#mbPlans" data-t="${esc(p.min_tier)}">${esc(fill(t("upTo"), { r: rkName(p.min_tier === "y1" ? "y1" : "m6") }))} →</a>${solo}`;
    }
    else if (p.sample) action = `<button type="button" class="btn btn-ghost" disabled>${esc(t("soon"))}</button>`;
    else if (payOn() && lang() === "vi" && p.price_vnd > 0) action = `<button type="button" class="btn btn-primary mb-buy" data-pay="prod:${esc(p.id)}">${esc(t("buy"))}</button>`;
    else if (ppOn() && lang() === "en" && Number(p.price_usd) > 0) action = `<button type="button" class="btn btn-primary mb-buy" data-pp="prod:${esc(p.id)}">${esc(t("buy"))}</button>`;
    else action = `<button type="button" class="btn btn-ghost" disabled>${esc(t(payOn() && lang() !== "vi" ? "intlSoon" : "soon"))}</button>`;
    const lvl = p.level && LEVELS[p.level] ? LEVELS[p.level][lang()] : "";
    const web = /\.json$/i.test(p.file_path || ""), cov = PF_COVER[p.id];
    return `<article class="mb-card${has ? " is-owned" : ""}${cov ? " has-img" : ""}" id="doc-${esc(p.id)}">
      <div class="mb-cover" aria-hidden="true">${cov ? `<img src="${esc(cov)}" alt="" loading="lazy" decoding="async">` : `<svg viewBox="0 0 24 24">${ICON[cat]}</svg>`}${p.sample ? `<span class="mb-badge">${esc(t("sample"))}</span>` : ""}${has ? `<span class="mb-badge mb-badge-ok">${esc(t("unlocked"))}</span>` : `<span class="mb-lock"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>`}</div>
      <div class="mb-card-b"><p class="mb-meta">${esc(catName(p.category))}${lvl ? " · " + esc(lvl) : ""}${p.pages ? " · " + esc(p.pages) + " " + esc(t(web ? "lessons" : "pages")) : ""}${web ? " · " + esc(t("webDoc")) : ""}</p>${p.min_tier ? `<p class="mb-rank-chip mb-only" data-t="${esc(p.min_tier)}">${gem(p.min_tier, 14)}<span>${esc(t("only_" + p.min_tier))}</span></p>` : ""}
        <h3>${esc(title)}</h3>${desc ? `<p class="mb-desc">${esc(desc)}</p>` : ""}
        ${has && own && own.expires_at ? `<p class="mb-meta">${esc(t("until"))} ${esc(fmtDate(own.expires_at))}</p>` : ""}
        ${has ? "" : okxCardHtml(p)}
        <div class="mb-card-a">${has || tl ? "" : `<span class="mb-price">${esc(money(p.price_vnd, p.price_usd))}</span>`}${action}${cartOn() && !has && !p.sample && p.price_vnd > 0 ? (inCart("prod:" + p.id) ? `<button type="button" class="mb-cart-add is-in" data-cartopen>${esc(t("cartIn"))}</button>` : `<button type="button" class="mb-cart-add" data-cart="prod:${esc(p.id)}">${esc(t("cartAdd"))}</button>`) : ""}</div>
        ${has || p.sample || tl ? "" : `<p class="mb-nr">${esc(t("nr"))}</p>`}
        ${has || tl ? "" : `<a class="mb-xsell" href="#mbPlans">${esc(t("xsell"))} <b>${esc(fprice())}</b> <small>(${esc(fday())})</small></a>`}</div></article>`;
  }
  function okxCardHtml(p) {   // thẻ tài liệu gắn với cổng OKX: giữ giá làm mốc, thêm lối mở miễn phí bằng đăng ký OKX (dẫn xuống khối #okx)
    if (!okx || !okx.open || okx.product_id !== p.id) return "";
    const st = okx.link && okx.link.status;
    if (st === "rejected") return "";
    return `<div class="mb-okx-card"><p>${esc(t(st === "review" ? "okWaitT" : "okCardT"))}</p><a class="btn btn-primary" href="#okx">${esc(t(st === "review" ? "okCardView" : "okCardB"))}</a></div>`;
  }
  function filtered() {
    const q = norm(fQ);
    return catalog().filter(p => !PF_COVER[p.id]).filter(p => hasAll() || !owned.has(p.id) || p.sample).filter(p => (fCat === "all" || p.category === fCat) && (!q || norm((p.title_vi || "") + " " + (p.title_en || "") + " " + (p.desc_vi || "") + " " + (p.desc_en || "")).includes(q)));
  }
  function ladderHtml(cur) {
    if (cur === "admin") return "";
    const steps = TIERS.filter(k => lang() === "en" || k !== "m6" || vi6 || cur === "m6");   // bản tiếng Việt chỉ bày hạng Vàng khi gói 6 tháng đang bán (giá 6 tháng có trong bảng offer) hoặc bạn đang giữ
    const ci = steps.indexOf(cur), next = steps[ci + 1];
    const li = steps.map((k, i) => `<li class="mb-step ${i < ci ? "is-done" : i === ci ? "is-on" : "is-up"}" data-t="${k}"${i === ci ? ' aria-current="step"' : ""}><span class="mb-step-g">${gem(k, 22)}</span><b>${esc(rkName(k))}</b><small>${esc(t("rkDur_" + k))}</small>${i === ci ? `<span class="mb-here">${esc(t("rkHere"))}</span>` : ""}</li>`).join("");
    const foot = next ? `<a class="mb-ladder-n" href="#mbPlans" data-t="${next}">${esc(t("rkNext"))}: <b>${esc(rkName(next))}</b> · ${esc(t("rkDur_" + next))} <span aria-hidden="true">→</span></a>` : `<p class="mb-ladder-n is-top" data-t="${cur}">${esc(t("rkTop"))}</p>`;
    return `<section class="mb-sec mb-ladder-w" aria-label="${esc(t("rkLadder"))}"><h2 class="mb-h2">${esc(t("rkLadder"))}</h2><ol class="mb-ladder">${li}</ol>${foot}<p class="mb-fine">${esc(t("rkNote"))}</p></section>`;
  }
  const CROWN = '<svg class="mb-crown" viewBox="0 0 32 24" width="22" height="17" aria-hidden="true"><path d="M3 8l6 5 7-9 7 9 6-5-3 13H6z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  function adminCard() {
    if (!isAdminUser) return "";
    return `<section class="mb-sec"><div class="mb-admincard"><span class="mb-ad-i">${gem("admin", 30)}</span><span class="mb-ad-t"><b>${esc(t("adminT"))}</b><small>${esc(t("adminD"))}</small></span><span class="mb-ad-b"><a href="admin.html#lessons" class="mb-ad-btn is-alt">${esc(t("adminLessons"))}</a><a href="admin.html" class="mb-ad-btn">${esc(t("adminPanel"))}</a><a href="forum.html#post" class="mb-ad-btn is-alt">${esc(t("adminPost"))}</a><a href="forum.html" class="mb-ad-btn is-alt">${esc(t("adminForum"))}</a></span></div></section>`;
  }
  function taggedBox() {
    if (!unreadTags.length) return "";
    return `<a class="mb-tagged" href="forum.html"><span class="mb-tag-i">@</span><span><b>${esc(fill(t("tagged"), { n: unreadTags.length }))}</b><small>${esc(unreadTags.slice(0, 3).map(u => u.title || "").join(" · "))}</small></span><span class="mb-tag-b">${esc(t("taggedGo"))} →</span></a>`;
  }
  function supremeCard(next) {   // khối "Vào học": mở lớp học Supreme (tên miền supreme); chưa có quyền thì có thêm nút nâng cấp, có quyền thì vào Lounge
    const on = hasForum();
    return `<section class="mb-sec mb-go${next ? " is-next" : ""}" aria-labelledby="mbGoT">${next ? `<p class="eyebrow mb-go-ey">${esc(t("spNext"))}</p>` : ""}<div class="mb-go-c"><i class="mb-go-art" aria-hidden="true"></i><span class="mb-sp-i">${CROWN}</span>
      <div class="mb-go-t"><p class="mb-go-k">SUPREME${on ? ` · <b>${esc(t("spPill"))}</b>` : ""}</p><h2 id="mbGoT">${esc(t("goT"))}</h2><p>${esc(t("goD"))}</p><p class="mb-go-s"><b>${esc(t("spT"))}</b> · ${esc(on ? t("spD") : t("spLocked") + ". " + t("spD"))}</p>${on ? "" : `<p class="mb-go-cr">${esc(t(hasAll() ? "spCr" : "spGift"))}</p>`}</div>
      <div class="mb-go-b">${next && !on ? `<a class="btn btn-primary btn-lg" href="learn.html#t=unlock">${CROWN} ${esc(t("goUp"))}</a><a class="btn btn-ghost" href="learn.html">${esc(t("goBtn"))} →</a>` : `<a class="btn btn-primary btn-lg" href="learn.html">${esc(t("goBtn"))} →</a>${on ? `<a class="btn btn-ghost" href="forum.html">${esc(t("spEnter"))}</a>` : `<a class="btn btn-ghost" href="learn.html#t=unlock">${CROWN} ${esc(t("goUp"))}</a>`}`}</div></div></section>`;
  }
  function pfShowcase() {   // Premium Files: khối riêng trong khu học viên, ngay dưới phần tài khoản
    const list = products.filter(p => PF_COVER[p.id] && p.id !== "premium-okx"); if (!list.length) return "";
    return `<section class="mb-sec mb-pfs" id="premium-files" aria-labelledby="mbPfT"><p class="eyebrow">Premium Files</p><h2 class="mb-h2" id="mbPfT">${esc(t("pfT"))}</h2><p class="mb-lead2">${esc(t("pfD"))}</p><div class="mb-grid mb-pf-grid">${list.map(cardHtml).join("")}</div></section>`;
  }
  Object.assign(T.vi, { okCardT: "Mở miễn phí khi bạn đăng ký OKX qua WISTONE", okCardB: "Mở khóa bằng OKX", okCardView: "Xem trạng thái" });
  Object.assign(T.en, { okCardT: "Free to unlock when you sign up to OKX via WISTONE", okCardB: "Unlock with OKX", okCardView: "View status" });
  const OKX_ERR = { bad_uid: "okBad", closed: "okClosed", too_fast: "okFast", not_configured: "okSys", okx_error: "okSys", okx_unreachable: "okSys", server: "okSys", save_failed: "okSys", not_signed_in: "okSys" };
  function okxBlock() {   // cổng OKX: đăng ký OKX qua link WISTONE + KYC2, xác minh UID bằng máy chủ rồi mở tài liệu gắn với cổng (product_id trong okx_settings, hiện là Hồ sơ phân tích)
    if (!okx || !okx.open) return "";
    setTimeout(okxWatch, 0);
    const pid = okx.product_id || "premium-okx", doc = products.find(p => p.id === pid), ok = owned.has(pid), lk = okx.link || {};
    const head = `<p class="eyebrow">OKX</p><h2 class="mb-h2" id="mbOkxT">${esc(t("okT"))}</h2>`;
    if (ok) return `<section class="mb-sec mb-okx is-ok" id="okx" aria-labelledby="mbOkxT">${head}<p class="mb-lead2">${esc(t(lk.status === "self" ? "okDoneSelf" : "okDone"))}</p>${doc ? `<p><button type="button" class="btn btn-primary" data-open="${esc(doc.id)}">${esc(lang() === "vi" ? doc.title_vi : doc.title_en || doc.title_vi)} →</button></p>` : `<p class="mb-fine">${esc(t("okNoDoc"))}</p>`}</section>`;
    const m = okxMsg ? t(okxMsg) : lk.status === "pending" && lk.last_error === "no_kyc" ? t("okNoKyc") : "";
    const waiting = lk.status === "review", rej = lk.status === "rejected" && okx.self_claim;
    const stat = waiting ? `<div class="mb-okx-w"><b>${esc(t("okWaitT"))}</b><p>${esc(t("okWaitD").replace("{m}", /^(self|manual)-/.test(lk.okx_uid || "") ? (lk.okx_email || "") : (lk.okx_uid || "")))}</p></div>` : rej ? `<div class="mb-okx-w is-rej"><b>${esc(t("okRejT"))}</b><p>${esc(t("okRejD"))}</p></div>` : "";
    const link = okx.join_link ? `<a class="btn btn-primary" href="${esc(okx.join_link)}" target="_blank" rel="noopener noreferrer sponsored">${esc(t("okS1b"))} ↗</a>` : `<span class="mb-fine">${esc(t("okNoLink"))}</span>`;
    return `<section class="mb-sec mb-okx" id="okx" aria-labelledby="mbOkxT">${head}<p class="mb-lead2">${esc(t("okLead"))}</p>
      <ol class="mb-okx-s"><li><i>1</i><div><b>${esc(t("okS1"))}</b><p>${esc(t("okS1d"))}</p>${link}</div></li>
      <li><i>2</i><div><b>${esc(t("okS2"))}</b><p>${esc(t("okS2d"))}</p></div></li>
      <li><i>3</i><div><b>${esc(t(okx.self_claim ? "okS3m" : "okS3"))}</b><p>${esc(t(okx.self_claim ? "okS3md" : "okS3d"))}</p>
        ${stat}${rej || (waiting && (lk.attempts || 0) >= 3) ? "" : okx.self_claim ? `<form class="mb-okx-f" id="okxMail" novalidate><input name="uid" inputmode="numeric" pattern="[0-9]*" maxlength="24" autocomplete="off" placeholder="${esc(t("okMailPh"))}" value="${esc(okxUid || (lk.okx_uid && !/^(self|manual)-/.test(lk.okx_uid) ? lk.okx_uid : ""))}" aria-label="UID OKX"><button type="submit" class="btn btn-primary"${okxBusy ? " disabled" : ""}>${esc(okxBusy ? t("okBusy") : t("okMailGo"))}</button></form><p class="mb-fine">${esc(t("okMailNote"))}</p>` : `<form class="mb-okx-f" id="okxForm" novalidate><input name="uid" inputmode="numeric" maxlength="24" autocomplete="off" placeholder="${esc(t("okPh"))}" value="${esc(okxUid || (lk.okx_uid && !/^manual-/.test(lk.okx_uid) ? lk.okx_uid : ""))}" aria-label="UID OKX"><button type="submit" class="btn btn-primary"${okxBusy ? " disabled" : ""}>${esc(okxBusy ? t("okBusy") : t("okGo"))}</button></form>`}
        <p class="mb-okx-m${okxMsg === "okOk" ? " is-ok" : ""}" role="status"${m ? "" : " hidden"}>${esc(m)}</p></div></li></ol>
      <p class="mb-fine mb-okx-d">${esc(t("okRisk"))}</p></section>`;
  }
  async function okxRefresh() {   // đọc lại trạng thái cổng OKX và quyền xem tài liệu
    const r = await sb.rpc("okx_my"); if (r && r.data) okx = r.data;
    const en = await sb.from("entitlements").select("product_id,expires_at,source").eq("user_id", session.user.id); (en.data || []).forEach(x => { if (!owned.has(x.product_id)) owned.set(x.product_id, x); });
  }
  let okxTimer = null;
  function okxWatch() {   // đang chờ duyệt: 45 giây hỏi lại một lần, duyệt xong thì tự mở và báo
    const wait = okx && okx.link && okx.link.status === "review";
    if (!wait) { if (okxTimer) { clearInterval(okxTimer); okxTimer = null; } return; }
    if (okxTimer) return;
    okxTimer = setInterval(async () => {
      if (document.hidden || !session) return;
      try { await okxRefresh(); } catch (e) { return; }
      const st = okx && okx.link && okx.link.status;
      if (st !== "review") { okxMsg = st === "rejected" ? null : "okApproved"; paint(); }
    }, 45000);
  }
  async function okxMailSubmit(mail) {   // nhập UID OKX -> hàng chờ duyệt
    okxUid = mail; okxBusy = true; okxMsg = null; paint();
    try {
      const { data, error } = await sb.rpc("okx_submit_uid", { p_uid: mail });
      if (error) okxMsg = "okSys";
      else if (data === "queued") { okxMsg = "okQueued"; const r = await sb.rpc("okx_my"); if (r && r.data) okx = r.data; }
      else if (data === "already") { okxMsg = "okOk"; await okxRefresh(); }
      else okxMsg = { bad_uid: "okMailBad", taken: "okMailTaken", rejected: "okMailRej", closed: "okClosed", too_many: "okMailMany" }[data] || "okSys";
    } catch (x) { okxMsg = "okSys"; }
    okxBusy = false; paint();
  }
  async function okxSubmit(uid) {
    okxUid = uid; okxBusy = true; okxMsg = null; paint();
    try {
      const { data, error } = await sb.functions.invoke("okx-verify", { body: { uid } });
      let d = data, e = error;
      if (e && e.context && typeof e.context.json === "function") { try { d = await e.context.json(); } catch (x) { } }
      if (d && d.status === "verified") { okxMsg = "okOk"; const r = await sb.rpc("okx_my"); if (r && r.data) okx = r.data; const en = await sb.from("entitlements").select("product_id,expires_at,source").eq("user_id", session.user.id); (en.data || []).forEach(x => { if (!owned.has(x.product_id)) owned.set(x.product_id, x); }); }
      else if (d && d.status) okxMsg = { no_kyc: "okNoKyc", not_invitee: "okNotInv", taken: "okTaken" }[d.status] || "okSys";
      else okxMsg = OKX_ERR[(d && d.error) || ""] || "okSys";
    } catch (x) { okxMsg = "okSys"; }
    okxBusy = false; paint();
  }
  function memberView() {
    const email = session.user.email || "";
    const initial = (email[0] || "?").toUpperCase();
    const real = products.length > 0, all = catalog();
    const mine = hasAll() ? [] : products.filter(p => owned.has(p.id) && !PF_COVER[p.id]);
    const cats = CATS.filter(c => all.some(p => p.category === c.id));
    const list = filtered();
    const tk = tierNow(), spark = (tk === "y1" || tk === "admin") ? '<i class="mb-sp s1"></i><i class="mb-sp s2"></i><i class="mb-sp s3"></i><i class="mb-sp s4"></i><i class="mb-sp s5"></i>' : "";
    return `<div class="mb-dash" data-tier="${tk}">
      <h1 class="sr-only">${esc(t("eyebrow"))}</h1>
      <header class="mb-top">${spark}<div class="mb-who"><button type="button" class="mb-avb" id="acProf" title="${esc(t("editProf"))}">${window.WC && WC.profile ? WC.profile.avatarHtml({ display_name: WC.profile.name() || email, avatar_path: WC.profile.me && WC.profile.me.avatar_path, is_admin: isAdminUser, tier: tk === "admin" ? null : tk === "none" ? null : tk }, 56) : `<span class="mb-av" aria-hidden="true">${esc(initial)}</span>`}</button><div><p class="mb-hello">${esc(t("hello"))}${window.WC && WC.profile && WC.profile.name() ? ", <b class=\"pf-name " + (isAdminUser ? "rk-admin" : "") + "\">" + esc(WC.profile.name()) + "</b>" : ""}</p><p class="mb-mail">${esc(email)}</p><p class="mb-rank" data-t="${tk}">${gem(tk, 16)}<span>${esc(tk === "none" ? t("rkExplorer") : tk === "admin" ? t("rk_admin") : fill(t("rkMember"), { r: rkName(tk) }))}</span></p>${hasForum() ? `<p class="mb-rank mb-rank-sp">${CROWN}<span>${esc(t("spPill"))}</span></p>` : ""}<p class="mb-editw"><button type="button" class="mb-editp" id="acProf2">✎ ${esc(t("editProf"))}</button> <a class="mb-editp mb-jn" href="journal.html">📈 ${esc(t("jnLink"))}</a><button type="button" class="mb-editp mb-outb" id="acOut">${esc(t("out"))}</button></p>${okx && okx.open && /^https:\/\//.test(okx.join_link || "") ? `<p class="mb-editw mb-okxw"><a class="mb-okxl" href="${esc(okx.join_link)}" target="_blank" rel="noopener noreferrer sponsored">🎁 ${esc(okx.promo || t("okLine"))} →</a></p>` : ""}</div></div>
        <div class="mb-stats"><div><b>${hasAll() ? all.filter(p => !tierLockedDoc(p)).length : mine.length}</b><span>${esc(t("unlocked"))}</span></div><div><b>${hasAll() ? all.filter(tierLockedDoc).length : Math.max(0, all.length - mine.length)}</b><span>${esc(t("locked"))}</span></div><div><b class="mb-rk-name">${esc(rkName(tk))}</b><span>${esc(t("yourPlan"))}</span></div></div>
        <div class="mb-top-a">${cartOn() ? `<button type="button" class="btn btn-ghost btn-sm mb-cart-b" id="mbCartB" aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M3 4h2l2.2 10.2a1 1 0 001 .8h8.6a1 1 0 001-.8L19 8H6.2M9 19.5a1 1 0 100 .01M17 19.5a1 1 0 100 .01" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg> ${esc(t("cartBtn"))} <b class="mb-cart-n"${cartList().length ? "" : " hidden"}>${cartList().length}</b></button>` : ""}<a class="btn btn-primary btn-sm" href="learn.html">${esc(t("goBtn"))} →</a>${isAdminUser ? `<a class="btn btn-ghost btn-sm" href="admin.html#lessons">${esc(t("adminLessons"))}</a>` : ""}</div></header>
      ${payBanner ? `<div class="mb-pay-b is-${payBanner.k}" role="status">${esc(fill(t(payBanner.k), { c: payBanner.c }))}</div>` : ""}
      ${taggedBox()}
      ${err ? `<p class="mb-err" role="alert">${esc(err)}</p>` : ""}
      ${hasAll() ? `<div class="mb-member-on"><b>${esc(isAdminUser ? t("rk_admin") : fill(t("rkMember"), { r: rkName(tk) }))}</b><span>${isAdminUser ? esc(t("adminFull")) : owned.get(ALL_ID).expires_at ? esc(t("memUntil")) + " " + esc(fmtDate(owned.get(ALL_ID).expires_at)) : esc(t("memNone"))}</span></div>`
        : `<a class="mb-banner" href="#mbPlans"><span>${esc(t("banner"))} <b>${esc(fprice())}</b> <small>(${esc(fday())})</small>${promoOn() ? ` <small class="mb-count-w">· ${esc(t("promoEnds"))} ${countdown()}</small>` : ""}</span><span class="mb-banner-b">${esc(t("bannerBtn"))} →</span></a>`}
      ${adminCard()}
      ${hasAll() && !hasForum() && !isAdminUser ? supremeCard(true) : ""}
      ${walletBox()}
      ${pfShowcase()}
      ${okxBlock()}
      <div class="ch-host ch-in-mb" id="challenge" data-challenge></div>
      ${ladderHtml(tk)}
      ${hasAll() ? "" : `<section class="mb-sec"><h2 class="mb-h2">${esc(t("mine"))}</h2>${mine.length ? `<div class="mb-grid">${mine.map(cardHtml).join("")}</div>` : `<p class="mb-empty">${esc(t("mineEmpty"))}</p>`}</section>`}
      <section class="mb-sec"><h2 class="mb-h2">${esc(t("browse"))}</h2>
        ${!real && SHOW_SAMPLES ? `<p class="mb-sample-note">${esc(t("sampleNote"))}</p>` : ""}
        ${all.length ? `<div class="mb-tools"><label class="mb-search"><span class="sr-only">${esc(t("search"))}</span><input id="mbQ" type="search" autocomplete="off" spellcheck="false" maxlength="80" placeholder="${esc(t("search"))}" value="${esc(fQ)}"></label>
          <div class="mb-chips" role="group" aria-label="${esc(t("browse"))}"><button type="button" class="mb-chip${fCat === "all" ? " on" : ""}" data-cat="all" aria-pressed="${fCat === "all"}">${esc(t("all"))}</button>${cats.map(c => `<button type="button" class="mb-chip${fCat === c.id ? " on" : ""}" data-cat="${c.id}" aria-pressed="${fCat === c.id}">${esc(c[lang()])}</button>`).join("")}</div>
          <p class="mb-status" role="status" aria-live="polite">${esc(t("shown"))} ${list.length} ${esc(t("of"))} ${all.filter(p => hasAll() || !owned.has(p.id) || p.sample).length} ${esc(t("docs"))}</p></div>
          ${list.length ? `<div class="mb-grid" id="mbGrid">${list.map(cardHtml).join("")}</div>` : `<p class="mb-empty">${esc(t("none"))}</p>`}
          ${real ? `<p class="mb-fine">${esc(t("afterPay"))}</p>` : ""}` : `<p class="mb-empty">${esc(t("empty"))}</p>`}
      </section>
      ${upsellBlock("member")}
      ${hasAll() && !hasForum() && !isAdminUser ? "" : supremeCard()}
      <p class="mb-fine">${esc(t("disc"))}</p>
    </div>`;
  }

  function paint() {
    if (!configured) { root.innerHTML = `<div class="mb-box"><p>${esc(t("setup"))}</p></div>`; return; }
    if (state === "loading") { root.innerHTML = `<div class="mb-box"><p>${esc(t("loading"))}</p></div>`; return; }
    const keepQ = document.activeElement && document.activeElement.id === "mbQ";
    root.innerHTML = session ? memberView() : guestView();
    root.classList.toggle("is-guest", !session); root.classList.toggle("is-member", !!session);
    cartFab(); { const n = cartList().length; $$(".mb-fab .mb-cart-n").forEach(e => { e.textContent = n; e.hidden = !n; }); }
    $$(".js-google", root).forEach(b => b.addEventListener("click", login));
    const out = $("#acOut"); if (out) out.addEventListener("click", () => (window.WC && WC.logout ? WC.logout(sb) : sb.auth.signOut()));
    ["#acProf", "#acProf2"].forEach(id => { const b = $(id); if (b) b.addEventListener("click", () => { if (window.WC && WC.profile) WC.profile.edit(); }); });
    { const f = $("#okxMail"); if (f) f.addEventListener("submit", e => { e.preventDefault(); const u = String(f.uid.value || "").replace(/\s+/g, ""); if (!/^\d{6,24}$/.test(u)) { okxMsg = "okMailBad"; paint(); return; } okxMailSubmit(u); }); }
    { const f = $("#okxForm"); if (f) f.addEventListener("submit", e => { e.preventDefault(); const u = String(f.uid.value || "").trim(); if (!/^\d{6,24}$/.test(u)) { okxMsg = "okBad"; paint(); return; } okxSubmit(u); }); }
    $$("[data-open]", root).forEach(b => b.addEventListener("click", () => openDoc(b.dataset.open)));
    $$(".mb-chip", root).forEach(b => b.addEventListener("click", () => { fCat = b.dataset.cat; paint(); }));
    $$(".mb-buy", root).forEach(a => a.classList.toggle("is-locked", !ack));
    const ak = $("#mbAck"); if (ak) ak.addEventListener("change", () => { ack = ak.checked; $$(".mb-buy", root).forEach(a => a.classList.toggle("is-locked", !ack)); const m = $(".mb-ack-err", root); if (m) m.hidden = true; if (ack) spotlightBest(); });
    const vcUrl = (new URLSearchParams(location.search).get("vc") || (readIntent() || {}).vc || "").trim();   // mã từ thử thách ("Dùng ngay") hoặc giữ lại qua bước đăng nhập
    if (session && lang() === "vi" && payOn() && !vch.auto && !vch.codes.length) {   // mã mặc định + mã từ liên kết Thử thách (nếu có), một lần mỗi lần mở trang
      const dc = defVch && defVch.code ? cleanCode(defVch.code) : "", vcc = cleanCode(vcUrl);
      if (dc || vcc) { vch.auto = true; vch.vcDone = true; initVouchers(dc, vcc); }
    } else if (session && payOn() && vcUrl && !vch.vcDone && !vch.codes.length) { vch.vcDone = true; vch.auto = true; applyVoucher(vcUrl); }   // mã mặc định do quản trị chọn (máy chủ kiểm tra; im lặng nếu không hợp lệ)
    $$(".js-google[data-plan]", root).forEach(b => b.addEventListener("click", () => saveIntent({ plan: b.dataset.plan }), { capture: true }));
    const cb = $("#mbCartB"); if (cb) cb.addEventListener("click", () => openCart());
    $$("[data-wuse]").forEach(b => b.addEventListener("click", () => { const w = walletList().find(x => x.code === b.dataset.wuse); if (w && [3, 5, 7, 8].includes(w.tier)) { location.href = (w.tier >= 7 ? "quant-trading.html?vc=" + encodeURIComponent(w.code) + "#goi" : "forum.html?vc=" + encodeURIComponent(w.code)); return; }   // quà Quant / Supreme: không dùng ở gói Academy
      const pp = $("#mbPlans"); applyVoucher(b.dataset.wuse); if (pp) settleTo(pp, "start"); }));
    $$("[data-cart]", root).forEach(b => b.addEventListener("click", () => { cartAdd(b.dataset.cart); cartFlash(t("cartAdded")); paint(); }));
    $$("[data-cartopen]", root).forEach(b => b.addEventListener("click", () => openCart()));
    $$("[data-sel]", root).forEach(b => b.addEventListener("click", () => { sel = b.dataset.sel; saveIntent({ plan: sel }); paint(); const co = $("#mbCo"); if (co) settleTo(co, "start"); }));
    const cx = $("#mbCoX"); if (cx) cx.addEventListener("click", () => { sel = null; saveIntent({ plan: "" }); paint(); const pp = $(".mb-up-plans", root); if (pp) settleTo(pp, "start"); });
    if (vch.focusCo) { vch.focusCo = false; const co = $("#mbCo") || $(`.mb-up-plan.is-sel`, root); if (co) setTimeout(() => { const c2 = $("#mbCo") || $(".mb-up-plan.is-sel", root); if (c2) settleTo(c2, "start"); }, 400); }
    tick(); if (!tickTimer && $$(".mb-count", root).length) tickTimer = setInterval(tick, 1000);
    $$("[data-vsg]", root).forEach(b => b.addEventListener("click", () => applyVoucher(b.dataset.vsg)));
    const vf = $("#mbVchF"); if (vf) vf.addEventListener("submit", e => { e.preventDefault(); if (!vch.busy) applyVoucher($("#mbVc").value); });
    $$("[data-vx]", root).forEach(b => b.addEventListener("click", async () => {
      const rest = vch.codes.filter(c => c !== b.dataset.vx); vch.msg = ""; vch.kind = ""; vch.open = false;
      if (!rest.length) { clearVoucher(""); paintKeep(); return; }
      vch.busy = true; const r = await quoteCodes(rest); vch.busy = false;   // còn 1 mã: hỏi lại máy chủ để giá luôn đúng
      if (r.ok) setCodes(r.codes, r.quote); else clearVoucher("");
      paintKeep();
    }));
    if (vch.refocus) { vch.refocus = false; const vi = $("#mbVc"); if (vi) { vi.focus({ preventScroll: true }); } }
    runNums();
    const q = $("#mbQ"); if (q) { q.addEventListener("input", () => { fQ = q.value; paintGrid(); }); if (keepQ) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
  }
  function tick() {
    const els = $$(".mb-count", root);
    if (!els.length) { clearInterval(tickTimer); tickTimer = null; return; }
    const left = endMs() - Date.now();
    if (left <= 0) { clearInterval(tickTimer); tickTimer = null; paint(); return; }
    const d = Math.floor(left / 864e5), h = Math.floor(left % 864e5 / 36e5), m = Math.floor(left % 36e5 / 6e4), s = Math.floor(left % 6e4 / 1e3), f = n => String(n).padStart(2, "0");
    const txt = (d > 0 ? d + (lang() === "vi" ? " ngày " : "d ") : "") + f(h) + ":" + f(m) + ":" + f(s);
    els.forEach(e => { e.textContent = txt; });
  }
  let paying = false, payBanner = null, payErr = "", payFrom = "plan";
  /* ---------- MÃ GIẢM GIÁ (chỉ thanh toán VND qua payOS). Máy chủ tính giá; giao diện chỉ hiển thị kết quả báo giá. ---------- */
  /* Mã mặc định: quản trị chọn trong trang quản trị (SQL v37, hàm academy_default_voucher). Trang không biết trước mã hay mức giảm.
     Chỉ khi máy chủ CHƯA có hàm v37 mới dùng lại mã đang tự gắn trước đây, để không đổi hành vi trước khi chạy SQL; mức giảm vẫn do máy chủ quyết định. */
  let defVch = null;
  const vch = { failed: false, auto: false, open: false, applied: "", codes: [], quote: null, msg: "", kind: "", busy: false, refocus: false };
  const vq = id => { const q = vch.quote && vch.quote[id]; return q && q.discount > 0 ? q : null; };
  const curVnd = pl => { const q = vq(pl.id); return q ? q.total : priceNow(pl).vi; };
  const cleanCode = raw => String(raw || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32);
  const payCodes = id => { const q = vch.quote && vch.quote[id], rj = (q && q.reasons) || {}; return vch.codes.filter(c => !rj[c]); };   // mã thực sự áp dụng cho gói này (theo báo giá của máy chủ)
  const stepsOf = id => { const q = vq(id); if (!q) return []; if (q.steps && q.steps.length) return q.steps; const c = payCodes(id)[0]; return c ? [{ code: c, discount: q.discount, total: q.total }] : []; };
  function clearVoucher(msg) { vch.codes = []; vch.applied = ""; vch.quote = null; vch.msg = msg || ""; vch.kind = msg ? "bad" : ""; }
  const setCodes = (codes, quote) => { vch.codes = codes; vch.applied = codes[0] || ""; vch.quote = quote; };
  /* Hỏi máy chủ giá của danh sách mã (tối đa 3). Trả về { ok, reason }. Máy chủ quyết định mọi thứ; trang chỉ hiển thị. */
  async function quoteCodes(list) {
    try {
      const { data, error } = await sb.functions.invoke(PAYMENTS.fn, { body: { quote: true, items: viPlans().map(p => p.id), voucher: list[0], vouchers: list } });
      if (error || !data || !data.quote) return { ok: false, reason: "net" };
      if (list.length > 1 && !data.stack) return { ok: false, reason: "stack_unsupported" };
      if (!data.valid) return { ok: false, reason: data.reason || "invalid" };
      const used = list.filter(c => (data.codes || [c]).includes(c));
      return { ok: true, codes: used.length ? used : list, quote: data.quote, rejected: data.rejected || {} };
    } catch (e) { return { ok: false, reason: "net" }; }
  }
  /* Giữ nguyên vị trí ô mã trên màn hình khi vẽ lại (tránh trang nhảy lên xuống mỗi lần thêm/bỏ mã) */
  function paintKeep() {
    const el = $("#mbVch"), y0 = el ? el.getBoundingClientRect().top : null;
    paint();
    const e2 = $("#mbVch"); if (y0 == null || !e2) return;
    const d = e2.getBoundingClientRect().top - y0; if (Math.abs(d) > 1) window.scrollBy({ top: d, left: 0, behavior: "instant" });
  }
  async function applyVoucher(raw, silent) {
    const code = cleanCode(raw);
    if (!silent) { vch.open = true; vch.refocus = true; }
    if (!code) { vch.msg = t("vch_empty"); vch.kind = "bad"; paintKeep(); return; }
    if (vch.codes.includes(code)) { vch.msg = t("vch_dup"); vch.kind = "bad"; paintKeep(); return; }
    if (vch.codes.length >= 3) { vch.msg = t("vch_max2"); vch.kind = "bad"; paintKeep(); return; }
    vch.busy = true;
    const r = await quoteCodes([...vch.codes, code]);
    vch.busy = false;
    if (!r.ok) { if (silent) { vch.failed = true; return; } vch.msg = t("vch_" + r.reason) || t("vch_invalid"); vch.kind = "bad"; paintKeep(); return; }
    setCodes(r.codes, r.quote); vch.kind = "ok";
    const n = Object.values(r.quote).filter(x => x && x.discount > 0).length;
    vch.msg = r.codes.length > 1 ? fill(t("vchOk"), { c: r.codes.join(" + ") }) : fill(t(n < viPlans().length ? "vchSome" : "vchOk"), { c: r.codes[0] });
    paintKeep();
  }
  /* Lúc mở trang: gắn mã mặc định (do quản trị chọn) và mã đến từ liên kết "Dùng ngay" của Thử thách, cộng dồn nếu máy chủ cho phép */
  async function initVouchers(def, vc) {
    vch.busy = true;
    let r = null;
    if (def && vc && def !== vc) { r = await quoteCodes([def, vc]); if (r.ok) { setCodes(r.codes, r.quote); vch.kind = "ok"; vch.msg = fill(t("vchOk"), { c: r.codes.join(" + ") }); vch.busy = false; paint(); return; } }
    if (def) { const d = await quoteCodes([def]); if (d.ok) setCodes(d.codes, d.quote); else vch.failed = true; }
    vch.busy = false;
    if (vc && !vch.codes.includes(vc)) { await applyVoucher(vc); return; }   // báo lý do nếu mã từ Thử thách không dùng được
    paint();
  }
  /* ---------- GIỎ HÀNG (chỉ thanh toán VND). Chỉ lưu mã mặt hàng trong máy; giá, tên và quyền sở hữu luôn đọc lại từ hệ thống. ---------- */
  const CART_K = "wc_cart", CART_TTL = 30 * 864e5, REM_K = "wc_cart_rem";
  let cartOpen = false, cartNote = "", cartErr = "", chData = null, chBusy = false, cartFlashT = 0, cartLast = null;
  const cartKey = () => CART_K + (session ? "_" + String(session.user.id).slice(0, 8) : "");
  const cartOn = () => !!session && lang() === "vi" && payOn();
  function cartRaw() { try { const a = JSON.parse(localStorage.getItem(cartKey()) || "[]"); return Array.isArray(a) ? a.filter(x => x && typeof x.id === "string" && Date.now() - x.t < CART_TTL) : []; } catch (e) { return []; } }
  function cartSave(a) { try { localStorage.setItem(cartKey(), JSON.stringify(a.slice(0, 20))); } catch (e) { } cartTrack(a); }
  const cartTrack = a => { if (session && window.WC && WC.track) WC.track.cart(a.slice(0, 20).map(x => x.id)); };
  const inCart = id => cartRaw().some(x => x.id === id);
  function cartList() {
    if (!cartOn()) return [];
    const raw = cartRaw(), out = [], pi = raw.find(x => PLAN_IDS.includes(x.id));
    const pl = pi && viPlans().find(q => q.id === pi.id), plOK = !!pl && forMe(viPlans()).includes(pl);
    raw.forEach(x => {
      if (PLAN_IDS.includes(x.id)) { if (x === pi && plOK) out.push({ id: x.id, kind: "plan", t: x.t, name: t("pn" + pkOf(pl)) + " · " + rkName(pl.id), price: priceNow(pl).vi, pl }); return; }
      if (x.id.startsWith("prod:")) { const p = products.find(q => q.id === x.id.slice(5)); if (p && !p.sample && !canRead(p) && p.price_vnd > 0) out.push({ id: x.id, kind: "doc", t: x.t, name: p.title_vi, price: p.price_vnd, p }); }
    });
    out.forEach(it => { if (it.kind === "doc" && plOK && (RANK[it.p.min_tier] || 0) <= RANK[pl.id]) it.covered = true; });
    return out;
  }
  function cartClean() { if (!cartOn() || !products.length) return; const ok = cartList().map(x => x.id), raw = cartRaw(); if (raw.some(x => !ok.includes(x.id))) cartSave(raw.filter(x => ok.includes(x.id))); else if (raw.length) cartTrack(raw); }
  function cartFab() {
    let b = $("#mbFab");
    if (!cartOn()) { if (b) b.hidden = true; return; }
    if (!b) { b = document.createElement("button"); b.type = "button"; b.id = "mbFab"; b.className = "mb-fab"; b.setAttribute("aria-haspopup", "dialog"); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.2 10.2a1 1 0 001 .8h8.6a1 1 0 001-.8L19 8H6.2"/><circle cx="9.5" cy="19" r="1.3"/><circle cx="16.5" cy="19" r="1.3"/></svg><span class="mb-cart-n" hidden>0</span>'; b.addEventListener("click", () => openCart()); document.body.appendChild(b); }
    b.setAttribute("aria-label", t("cartFab")); b.hidden = false;
    cartMirror();
  }
  /* Bản sao giỏ (tên + giá đang hiển thị) để khu học ở tên miền khác thấy được. Chỉ để hiển thị; thanh toán vẫn đọc lại giá ở máy chủ. */
  function cartMirror() {
    if (!products.length || !window.WC || !WC.cartm) return;
    const l = cartList().filter(x => !x.covered);
    WC.cartm.set(l.length ? { u: String(session.user.id).slice(0, 8), n: l.length, s: l.reduce((q, x) => q + x.price, 0), l: l.slice(0, 8).map(x => ({ k: x.kind, n: String(x.name).slice(0, 60), p: x.price })) } : null);
  }
  function cartSync() { cartFab(); const n = cartList().length; $$(".mb-cart-n").forEach(e => { e.textContent = n; e.hidden = !n; }); if (cartOpen) drawCart(); }
  function cartFlash(msg) {
    let f = $("#mbCartF"); if (!f) { f = document.createElement("div"); f.id = "mbCartF"; f.className = "mb-cart-flash"; f.setAttribute("role", "status"); document.body.appendChild(f); }
    f.textContent = msg; f.classList.add("is-on"); clearTimeout(cartFlashT); cartFlashT = setTimeout(() => f.classList.remove("is-on"), 2200);
  }
  function cartAdd(id, o) {
    if (!cartOn()) return;
    const old = cartRaw(), ex = old.find(x => x.id === id), a = old.filter(x => x.id !== id && !(PLAN_IDS.includes(id) && PLAN_IDS.includes(x.id)));
    a.push({ id, t: ex ? ex.t : Date.now(), tried: !!(o && o.tried) || !!(ex && ex.tried) }); cartSave(a); cartSync();
  }
  function cartRemove(id) { cartSave(cartRaw().filter(x => x.id !== id)); cartSync(); }
  async function loadCh() {
    if (chData || chBusy || !session) return; chBusy = true;
    try { const r = await sb.rpc("challenge_me"); chData = r && !r.error && r.data && r.data.settings ? r.data : { none: true }; } catch (e) { chData = { none: true }; }
    chBusy = false; if (cartOpen) drawCart();
  }
  /* Gợi ý theo dữ liệu THẬT của tài khoản (Thử thách tri thức, giá hiện hành); không có dữ liệu thì không gợi ý, không bao giờ dựng ưu đãi hay hạn chót giả. */
  function smartHint(list) {
    const plan = list.find(x => x.kind === "plan"), docs = list.filter(x => x.kind === "doc" && !x.covered);
    const d = chData && !chData.none ? chData : null;
    if (plan && d) {
      const S = d.settings || {}, rw = (d.rewards || []).filter(x => (x.currency || "VND") === "VND"), now = Date.now();
      const r = rw.find(x => !x.used && (!x.expires_at || new Date(x.expires_at).getTime() > now) && plan.price >= (x.min_amount || 0) && !vch.codes.includes(x.code));
      if (r) return { k: "code", code: r.code, text: fill(t("cartHintCode"), { a: vnd(r.amount), d: r.expires_at ? fmtDate(r.expires_at) : "" }), btn: t("cartUseCode") };
      if (S.open && !rw.some(x => x.tier === 1)) {
        const n = (d.reads || []).length, need = Number(S.t1_reads) || 0;
        if (need > 0 && n >= need) return { k: "claim", text: fill(t("cartHintClaim"), { a: vnd(S.t1_amount) }), btn: t("cartClaim") };
        if (need > n) return { k: "read", text: fill(t("cartHintRead"), { n: need - n, a: vnd(S.t1_amount) }), btn: t("cartReadGo") };
      }
    }
    if (!plan && docs.length >= 2) {
      const sum = docs.reduce((q, x) => q + x.price, 0);
      const g = forMe(viPlans()).filter(pl => docs.every(x => (RANK[x.p.min_tier] || 0) <= RANK[pl.id])).sort((a, b) => priceNow(a).vi - priceNow(b).vi)[0];
      if (g && sum > priceNow(g).vi) return { k: "plans", text: fill(t("cartHintSum"), { k: docs.length, s: vnd(sum), g: t("pn" + pkOf(g)), p: vnd(priceNow(g).vi) }), btn: t("cartSeePlans") };
    }
    return null;
  }
  function drawCart() {
    let d = $("#mbCartD"); if (!d) { d = document.createElement("div"); d.id = "mbCartD"; d.className = "mb-cd"; document.body.appendChild(d); d.addEventListener("click", cartClick); document.addEventListener("keydown", e => { if (e.key === "Escape" && cartOpen) closeCart(); }); d.addEventListener("change", e => { if (e.target.id === "mbCartAck") { ack = e.target.checked; cartErr = ""; $$(".mb-buy", root).forEach(a => a.classList.toggle("is-locked", !ack)); drawCart(); } }); }
    d.hidden = !cartOpen; if (!cartOpen) { document.body.classList.remove("mb-cd-lock"); return; }
    document.body.classList.add("mb-cd-lock");
    const list = cartList(), pay = list.filter(x => !x.covered), total = pay.reduce((q, x) => q + x.price, 0), hint = smartHint(list), hasPlan = list.some(x => x.kind === "plan");
    const rows = list.map(x => `<li class="mb-cd-i${x.covered ? " is-cov" : ""}"><div><span class="mb-cd-k">${esc(t(x.kind === "plan" ? "cartPlan" : "cartDoc"))}</span><b>${esc(x.name)}</b>${x.covered ? `<small>${esc(t("cartCovered"))}</small>` : ""}</div><div class="mb-cd-r"><span class="mb-cd-pr">${x.covered ? "" : esc(vnd(x.price))}</span>${x.kind === "doc" && !x.covered && !hasPlan ? `<button type="button" class="btn btn-ghost btn-sm" data-cpay="${esc(x.id)}">${esc(fill(t("cartPayDoc"), { p: vnd(x.price) }))}</button>` : ""}<button type="button" class="mb-cd-x" data-crm="${esc(x.id)}" aria-label="${esc(t("cartRm"))}: ${esc(x.name)}">${esc(t("cartRm"))}</button></div></li>`).join("");
    const plan = list.find(x => x.kind === "plan");
    d.innerHTML = `<div class="mb-cd-bg" data-cclose></div><aside class="mb-cd-p" role="dialog" aria-modal="true" aria-labelledby="mbCdT" tabindex="-1">
      <header><h2 id="mbCdT">${esc(t("cartT"))}</h2><button type="button" class="mb-cd-c" data-cclose aria-label="${esc(t("cartClose"))}">×</button></header>
      <div class="mb-cd-b">${cartNote ? `<p class="mb-cd-note" role="status">${esc(cartNote)}</p>` : ""}
      ${list.length ? `<ul class="mb-cd-l">${rows}</ul>${hint ? `<div class="mb-cd-hint"><p>${esc(hint.text)}</p><button type="button" class="btn btn-ghost btn-sm" data-chint="${hint.k}"${hint.code ? ` data-ccode="${esc(hint.code)}"` : ""}>${esc(hint.btn)}</button></div>` : ""}
        <div class="mb-cd-t"><span>${esc(t("cartTotal"))}</span><b>${esc(vnd(total))}</b></div><p class="mb-fine">${esc(t("cartTotalNote"))}</p>
        <label class="mb-ack mb-cd-ack"><input type="checkbox" id="mbCartAck"${ack ? " checked" : ""}><span>${ackText()}</span></label>${cartErr ? `<p class="mb-err" role="alert">${esc(cartErr)}</p>` : ""}
        ${plan ? `<button type="button" class="btn btn-primary btn-lg mb-cd-go" data-cplan="${esc(plan.id)}">${esc(fill(t("cartPayPlan"), { p: vnd(plan.price) }))}</button>` : ""}`
        : `<p class="mb-empty">${esc(t("cartEmpty"))}</p><a class="btn btn-primary" href="#mbPlans" data-cclose>${esc(t("cartSeePlans"))}</a>`}</div></aside>`;
    const pnl = d.querySelector(".mb-cd-p"); if (pnl && cartLast !== cartOpen) { pnl.focus(); }
    cartLast = cartOpen;
  }
  function openCart(note) { if (!cartOn()) return; cartOpen = true; cartNote = note || ""; cartErr = ""; cartLast = null; drawCart(); loadCh(); const tt = $("#mbCartT"); if (tt) tt.remove(); }
  function closeCart() { cartOpen = false; cartNote = ""; drawCart(); const b = $("#mbCartB"); if (b) b.focus(); }
  function cartClick(e) {
    const g = sel2 => e.target.closest(sel2);
    if (g("[data-cclose]")) { closeCart(); return; }
    const rm = g("[data-crm]"); if (rm) { cartRemove(rm.dataset.crm); return; }
    const pl = g("[data-cplan]"); if (pl) { if (!ack) { cartErr = t("cartAckErr"); drawCart(); return; } closeCart(); sel = pl.dataset.cplan; saveIntent({ plan: sel }); vch.focusCo = true; paint(); return; }
    const dp = g("[data-cpay]"); if (dp) { if (!ack) { cartErr = t("cartAckErr"); drawCart(); return; } const id = dp.dataset.cpay; closeCart(); startPay({ dataset: { pay: id }, closest: () => null, textContent: "", disabled: false }); return; }
    const h = g("[data-chint]"); if (h) {
      const k = h.dataset.chint;
      if (k === "code") { const pi = cartList().find(x => x.kind === "plan"); closeCart(); if (pi) { sel = pi.id; saveIntent({ plan: sel }); vch.focusCo = true; paint(); } applyVoucher(h.dataset.ccode); }
      else if (k === "claim") { closeCart(); const c = document.getElementById("challenge"); if (c) settleTo(c, "start"); }
      else if (k === "read") location.href = "library.html";
      else { closeCart(); const pp = $("#mbPlans"); if (pp) settleTo(pp, "start"); }
    }
  }
  /* Nhắc nhẹ, tối đa 1 lần mỗi 24 giờ và chỉ khi có mục nằm trong giỏ trên 10 phút. Có thể đóng; không chặn thao tác; không đếm ngược hay khan hiếm giả. */
  async function cartRemind() {
    if (!cartOn() || cartOpen || $("#mbCartT")) return;
    const list = cartList(); if (!list.length) return;
    try { if (Date.now() - Number(localStorage.getItem(REM_K) || 0) < 864e5) return; } catch (e) { return; }
    if (!list.some(x => Date.now() - x.t > 6e5)) return;
    await loadCh(); if (!cartOn() || cartOpen || !cartList().length) return;
    const hint = smartHint(cartList());
    try { localStorage.setItem(REM_K, String(Date.now())); } catch (e) { }
    const el = document.createElement("div"); el.id = "mbCartT"; el.className = "mb-cart-toast"; el.setAttribute("role", "status");
    el.innerHTML = `<p>${esc(hint ? hint.text : fill(t("cartGeneric"), { n: cartList().length }))}</p><div><button type="button" class="btn btn-primary btn-sm" data-o>${esc(t("cartOpen"))}</button><button type="button" class="mb-cd-c" data-x aria-label="${esc(t("cartClose"))}">×</button></div>`;
    el.addEventListener("click", e => { if (e.target.closest("[data-o]")) openCart(); else if (e.target.closest("[data-x]")) el.remove(); });
    document.body.appendChild(el); setTimeout(() => { if (el.isConnected) el.remove(); }, 30000);
  }
  async function startPay(btn) {
    if (paying) return; paying = true; payErr = ""; err = ""; payFrom = btn.closest(".mb-up-plan") ? "plan" : "card";
    const old = btn.textContent; btn.disabled = true; btn.textContent = t("creating");
    try {
      if (window.WC && WC.refClaim) await WC.refClaim(sb);
      const { data, error } = await sb.functions.invoke(PAYMENTS.fn, { body: (() => { const cs = payCodes(btn.dataset.pay); const rc = window.WC && WC.refCode && WC.refCode(), p = { item: btn.dataset.pay, partner_ok: true, upgrade_ok: true, ...(rc ? { ref: rc } : {}) }; return cs.length ? { ...p, voucher: cs[0], vouchers: cs } : p; })() });
      if (error || !data || !data.checkoutUrl) {
        let code = "", detail = ""; try { const jb = await ((error && error.context) || {}).json(); code = jb.error || ""; detail = jb.detail ? String(jb.detail).slice(0, 120) : (jb.reason ? String(jb.reason).slice(0, 40) : ""); } catch (e2) { }
        const ex = new Error(code || "x"); ex.detail = detail; throw ex;
      }
      const it = btn.dataset.pay, plan = PLANS.find(p => p.id === it), prod = it.startsWith("prod:") ? products.find(p => p.id === it.slice(5)) : null;
      const expected = plan ? curVnd(plan) : (prod ? prod.price_vnd : null);
      if (expected != null && Number(data.amount) + Number(data.partner || 0) + Number(data.upgrade || 0) !== Number(expected)) throw new Error("price_mismatch");   // máy chủ và trang lệch giá (data.partner: giảm qua link đối tác): KHÔNG chuyển sang trả tiền
      cartAdd(it, { tried: true });   // đã tạo đơn: món này nằm trong giỏ cho tới khi trả tiền xong (thoát giữa chừng thì vẫn còn)
      if (window.WC && WC.pay && data.qrCode) {   // giao diện QR của chúng ta; không có QR thì chuyển sang trang payOS như cũ (không bao giờ giả lập thành công)
        const b = btn; b.disabled = false; b.textContent = old; paying = false;
        WC.pay.open({ data, sb, lang, onClose: r => { if (r === "cancel" && cartList().some(x => x.id === it)) openCart(t("cartAband")); }, onPaid: async () => { cartRemove(it); dropIntent(); sel = null; await new Promise(r => setTimeout(r, 900)); await load(); payBanner = { k: "payOk", c: "" }; clearVoucher(""); paint(); }, onRetry: () => { const again = $(`.mb-buy[data-pay="${CSS.escape(it)}"]`, root); if (again) startPay(again); } });
        return;
      }
      location.href = data.checkoutUrl;           // sang trang thanh toán của payOS; sau khi trả tiền payOS đưa khách về account.html?order=...
    } catch (e) {
      paying = false;
      if (e.message === "voucher") { clearVoucher(t("vch_" + (e.detail || "invalid"))); vch.open = true; payErr = t("vch_" + (e.detail || "invalid")); err = payErr; paint(); return; }
      const base = e.message === "voucher" ? "This discount code can no longer be applied. Clear it or check the code and try again." : e.message === "already_owned" ? t("alreadyOwned") : e.message === "price_mismatch" ? t("priceMismatch") : /^(payos|paypal|paypal_auth|paypal_test_mode|server|offer_not_configured)$/.test(e.message) ? t("payDown") : t("payErr");
      payErr = base + (e.message && e.message !== "x" && e.message !== "already_owned" && e.message !== "price_mismatch" ? " [" + e.message + (e.detail ? ": " + e.detail : "") + "]" : "");
      err = payErr; paint();
      setTimeout(() => { const el = payFrom === "plan" ? $("#mbPayErr") : $(".mb-err", root); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 60);
    }
  }
  /* Hộp xác nhận trước khi mua lẻ: hiện giá, tích đồng ý điều khoản và quy định hoàn tiền, rồi tạo đơn luôn. */
  function askAck(a) {
    const id = a.dataset.pay || a.dataset.pp || "", pid = id.replace(/^prod:/, ""), p = products.find(x => x.id === pid);
    const title = p ? (lang() === "vi" ? p.title_vi : p.title_en) : "", price = p ? money(p.price_vnd, p.price_usd) : "";
    const old = document.getElementById("mbAckM"); if (old) old.remove();
    const d = document.createElement("div"); d.id = "mbAckM"; d.className = "mb-ackm"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", t("ackMT"));
    d.innerHTML = `<div class="mb-ackm-b"><button type="button" class="mb-ackm-x" data-am="x" aria-label="${esc(t("ackMX"))}">×</button><p class="eyebrow">${esc(t("ackMT"))}</p><h3>${esc(title)}</h3>${price ? `<p class="mb-ackm-p">${esc(price)}</p>` : ""}
      <label class="mb-ack"><input type="checkbox" id="mbAckM1"><span>${ackText()}</span></label><p class="mb-ack-err" role="alert" hidden>${esc(t("ackNeed"))}</p>
      <div class="mb-ackm-a"><button type="button" class="btn btn-primary" data-am="go">${esc(t("ackMGo"))}</button><button type="button" class="btn btn-ghost" data-am="x">${esc(t("ackMX"))}</button></div></div>`;
    document.body.appendChild(d); const prev = document.activeElement, cb = d.querySelector("#mbAckM1");
    const close = () => { document.removeEventListener("keydown", key); d.remove(); try { prev && prev.focus && prev.focus(); } catch (e) { } };
    const key = e => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", key);
    d.addEventListener("click", e => {
      if (e.target === d || e.target.closest('[data-am="x"]')) { close(); return; }
      if (e.target.closest('[data-am="go"]')) {
        if (!cb.checked) { d.querySelector(".mb-ack-err").hidden = false; cb.focus(); return; }
        ack = true; close(); $$(".mb-buy", root).forEach(x => x.classList.remove("is-locked")); const ak = $("#mbAck"); if (ak) ak.checked = true;
        const btn = root.querySelector('.mb-buy[data-pay="' + CSS.escape(id) + '"], .mb-buy[data-pp="' + CSS.escape(id) + '"]') || a;
        if (btn.dataset.pay) startPay(btn); else if (btn.dataset.pp) startPP(btn);
      }
    });
    requestAnimationFrame(() => cb.focus());
  }
  root.addEventListener("click", e => {   // Mua / Chọn gói: phải tích xác nhận không hoàn tiền trước, rồi mới tạo đơn
    const a = e.target.closest(".mb-buy"); if (!a) return;
    e.preventDefault();
    if (!ack) {
      if (a.closest(".mb-card")) { askAck(a); return; }   // mua lẻ tài liệu: hỏi đồng ý ngay tại chỗ, không đẩy người dùng lên đầu trang
      const box = $("#mbAck"); if (box) { settleTo(box, "center"); box.focus(); const m = $(".mb-ack-err", root); if (m) m.hidden = false; } return;
    }
    if (a.dataset.pay) startPay(a);
    else if (a.dataset.pp) startPP(a);
    else if (a.dataset.intl) window.open(a.href, "_blank", "noopener");
  });
  root.addEventListener("input", e => { if (e.target.id === "mbEvcI") evc.code = e.target.value; });
  root.addEventListener("submit", e => { if (e.target.id !== "mbEvcF") return; e.preventDefault(); const i = $("#mbEvcI"); evcApply(i ? i.value : ""); });
  root.addEventListener("click", e => { const u = e.target.closest("[data-evc-use]"); if (u) { evcApply(u.dataset.evcUse); return; } if (e.target.closest("[data-evc-clear]")) evcClear(); });
  root.addEventListener("click", e => { const w = e.target.closest("[data-wait]"); if (w) joinWait(w.dataset.wait); });
  async function joinWait(plan) {   // chưa có thanh toán quốc tế: ghi nhận quan tâm để báo khi mở
    if (!session) return;
    const r = await sb.from("waitlist").upsert({ user_id: session.user.id, email: session.user.email, plan }, { onConflict: "user_id" });
    if (r.error) { payErr = "Could not save your spot. Please try again."; err = payErr; paint(); return; }
    waitPlan = plan; payBanner = { k: "waitOk", c: "" }; err = ""; payErr = ""; paint();
  }
  async function startPP(btn) {      // PayPal (USD): máy chủ tạo đơn với giá của máy chủ, rồi chuyển khách sang PayPal
    if (paying) return; paying = true; payErr = ""; err = ""; payFrom = btn.closest(".mb-up-plan") ? "plan" : "card";
    btn.disabled = true; btn.textContent = t("creating");
    try {
      if (window.WC && WC.refClaim) await WC.refClaim(sb);
      const { data, error } = await sb.functions.invoke(PAYPAL.fn, { body: Object.assign({ action: "create", item: btn.dataset.pp }, evcOk(btn.dataset.pp) ? { voucher: evc.code } : {}) });
      if (error || !data || !data.approveUrl) {
        let code = "", detail = ""; try { const jb = await ((error && error.context) || {}).json(); code = jb.error || ""; detail = jb.detail ? String(jb.detail).slice(0, 120) : (jb.reason ? String(jb.reason).slice(0, 40) : ""); } catch (e2) { }
        const ex = new Error(code || "x"); ex.detail = detail; throw ex;
      }
      const it = btn.dataset.pp, plan = enOf(it), prod = it.startsWith("prod:") ? products.find(p => p.id === it.slice(5)) : null;
      const expected = plan ? (evcOk(it) ? evcOk(it).total : enPrice(plan)) : (prod ? Number(prod.price_usd) : null);
      if (expected != null && Number(data.amount) !== Number(expected)) throw new Error("price_mismatch");   // lệch giá: KHÔNG chuyển sang PayPal
      if (!/^https:\/\/[a-z0-9.-]*paypal\.com\//i.test(data.approveUrl)) throw new Error("bad_url");
      location.href = data.approveUrl;
    } catch (e) {
      paying = false;
      const base = e.message === "already_owned" ? t("alreadyOwned") : e.message === "price_mismatch" ? t("priceMismatch") : /^(payos|paypal|paypal_auth|paypal_test_mode|server|offer_not_configured)$/.test(e.message) ? t("payDown") : t("payErr");
      payErr = base + (e.message && e.message !== "x" && e.message !== "already_owned" && e.message !== "price_mismatch" ? " [" + e.message + (e.detail ? ": " + e.detail : "") + "]" : "");
      err = payErr; paint();
      setTimeout(() => { const el = payFrom === "plan" ? $("#mbPayErr") : $(".mb-err", root); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }, 60);
    }
  }
  async function syncPP() {   // đơn PayPal đã duyệt nhưng chưa mở khóa (đóng trang giữa chừng, hoặc PayPal giữ tiền rồi mới hoàn tất); mỗi lần mở trang kiểm tra một lần
    if (!session || !ppOn() || lang() !== "en") return;
    try { if (sessionStorage.getItem("wc_pp_sync") === String(session.user.id)) return; sessionStorage.setItem("wc_pp_sync", String(session.user.id)); } catch (e) { }
    try {
      const { data } = await sb.functions.invoke(PAYPAL.fn, { body: { action: "sync" } });
      if (!data || data.status !== "synced") return;
      if (data.paid > 0) { await load(); payBanner = { k: "payOk", c: "" }; paint(); }
      else if (data.error) { payBanner = { k: "paySlow", c: "(" + String(data.error).slice(0, 90) + ")" }; paint(); }
      else if (data.waiting > 0) { payBanner = { k: "ppWaiting", c: "" }; paint(); }
    } catch (e) { }
  }
  async function captureOrder(code, token) {   // khách đã duyệt trên PayPal và quay về: máy chủ chốt thanh toán rồi mới mở khóa
    payBanner = { k: "payWait", c: code }; paint(); let info = "";
    for (let i = 0; i < 4; i++) {
      try {
        const { data, error } = await sb.functions.invoke(PAYPAL.fn, { body: { action: "capture", orderCode: code, token } });
        let st = data && data.status; info = st ? st + (data.detail ? ": " + data.detail : "") : info;
        if (error) { try { const jb = await ((error && error.context) || {}).json(); st = jb.status || st; info = (jb.status || jb.error || "error") + (jb.detail || jb.reason ? ": " + (jb.detail || jb.reason) : ""); } catch (e2) { info = "http_error"; } }
        if (st === "paid") { await load(); payBanner = { k: "payOk", c: code }; paint(); return; }
        if (st === "declined") { payBanner = { k: "ppDeclined", c: code }; paint(); return; }
        if (st === "issue") { payBanner = { k: "payIssue", c: code }; paint(); return; }
      } catch (e) { }
      await new Promise(res => setTimeout(res, 3000));
    }
    payBanner = { k: "paySlow", c: code + (info ? " (" + String(info).slice(0, 80) + ")" : "") }; paint();
  }
  async function pollOrder(code) {      // sau khi payOS đưa khách về: chờ máy chủ nhận thông báo rồi mở khóa
    payBanner = { k: "payWait", c: code }; paint();
    for (let i = 0; i < 40; i++) {
      try {
        const r = await sb.from("orders").select("status").eq("order_code", code).maybeSingle();
        const st = r && r.data && r.data.status;
        if (st === "PAID") { await load(); payBanner = { k: "payOk", c: code }; paint(); return; }
        if (st === "AMOUNT_MISMATCH" || st === "CREATE_FAILED") { payBanner = { k: "payIssue", c: code }; paint(); return; }
      } catch (e) { }
      await new Promise(res => setTimeout(res, 3000));
    }
    payBanner = { k: "paySlow", c: code }; paint();
  }
  function paintGrid() {   // chỉ vẽ lại lưới khi gõ tìm kiếm, giữ nguyên ô nhập
    const list = filtered(), host = $("#mbGrid"), st = $(".mb-status", root), total = catalog().filter(p => hasAll() || !owned.has(p.id) || p.sample).length;
    if (st) st.textContent = `${t("shown")} ${list.length} ${t("of")} ${total} ${t("docs")}`;
    if (host) { host.innerHTML = list.map(cardHtml).join(""); $$("[data-open]", host).forEach(b => b.addEventListener("click", () => openDoc(b.dataset.open))); }
    if (!host && list.length) paint();
    if (host && !list.length) { host.outerHTML = `<p class="mb-empty" id="mbGrid">${esc(t("none"))}</p>`; }
  }

  async function login() {
    err = "";
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.WC && WC.loginReturn ? WC.loginReturn("academy") : new URL(AUTH.redirectPath, location.href).href } });
    if (error) { err = error.message; paint(); }
  }

  let vi6 = false;   // gói 6 tháng (VND) chỉ hiện khi bảng offer đã có giá 6 tháng
  function applyOffer(r) {
    const n = v => (Number.isFinite(+v) && +v > 0 ? +v : null);
    if (n(r.price_m3_sale)) PLANS[0].sale.vi = +r.price_m3_sale;
    if (n(r.price_m3_list)) PLANS[0].list.vi = +r.price_m3_list;
    if (n(r.price_y1_sale)) PLANS[2].sale.vi = +r.price_y1_sale;
    if (n(r.price_y1_list)) PLANS[2].list.vi = +r.price_y1_list;
    vi6 = n(r.price_m6_sale) != null && n(r.price_m6_list) != null;
    if (vi6) { PLANS[1].sale.vi = +r.price_m6_sale; PLANS[1].list.vi = +r.price_m6_list; }
    ["m3", "m6", "y1"].forEach(id => { const pl = enOf(id); const s = +r["usd_" + id + "_sale"], l = +r["usd_" + id + "_list"]; if (s > 0) pl.sale = s; pl.list = l > 0 ? l : null; });
    PAYPAL.remote = r.paypal_on === true;   // bật trong trang quản trị, mục Giá và khuyến mãi
    PROMO.end = r.promo_end ? String(r.promo_end).slice(0, 10) : "";
    PROMO.cap = n(r.promo_cap) || 0;
  }
  async function load() {
    err = "";
    try { const g = await sb.auth.getSession(); if (!(g.data && g.data.session)) { session = null; state = "ready"; paint(); } } catch (e) { }   // khách: vẽ ngay, giá cập nhật sau
    try {   // giá và khuyến mãi lấy từ bảng public.offer (cùng nguồn với máy chủ); thiếu bảng thì dùng mặc định trong tệp
      const o = await sb.from("offer").select("*").eq("id", 1).maybeSingle();
      if (o && o.data) applyOffer(o.data);
    } catch (e) { }
    try {
      const r = await sb.rpc("academy_default_voucher");
      defVch = r && !r.error && r.data && r.data.code ? r.data : (r && r.error && /PGRST202|42883|Could not find the function/i.test((r.error.code || "") + " " + (r.error.message || "")) ? { code: "TUHAOVIETNAM", legacy: true } : null);
    } catch (e) { defVch = null; }
    const { data: sess } = await sb.auth.getSession();
    session = sess && sess.session;
    products = []; owned = new Map();
    if (session) {
      if (window.WC && WC.refClaim) await WC.refClaim(sb);   // gắn khách với đối tác giới thiệu (nếu có mã)
      { const nx = window.WC && WC.takeNext && WC.takeNext(); if (nx) { location.replace(nx); return; } }
      const [p, e] = await Promise.all([
        sb.from("products").select("*").eq("active", true).order("sort", { ascending: true }),
        sb.from("entitlements").select("*"),
      ]);
      if (p.error || e.error) err = t("loadErr");
      products = (p.data || []).filter(x => !/^(quant|gold)-/.test(x.id));   // Quant Trading bán ở trang riêng, không phải tài liệu
      const now = Date.now();
      (e.data || []).forEach(r => { if (!r.expires_at || new Date(r.expires_at).getTime() > now) owned.set(r.product_id, r); });
      try { const a = await sb.rpc("is_admin"); isAdminUser = !!(a && a.data === true); } catch (e2) { isAdminUser = false; }
      if (window.WC && WC.profile) { await WC.profile.load(sb, session); if (!WC.profile._mbHooked) { WC.profile._mbHooked = true; WC.profile.onChange(() => paint()); } }
      if (isAdminUser) { owned.set(ALL_ID, { product_id: ALL_ID, expires_at: null, tier: "admin" }); owned.set("plan-forum", { product_id: "plan-forum", expires_at: null }); }   // quản trị viên: mở mọi thứ
      unreadTags = [];
      if (hasForum()) { try { const u = await sb.rpc("forum_unread"); unreadTags = u && !u.error && Array.isArray(u.data) ? u.data : []; } catch (e3) { } }
      newPosts = 0;
      if (hasForum()) {   // bài mới trong Supreme Lounge kể từ lần vào gần nhất (mốc lưu chung mọi tên miền phụ)
        try { const fs = (window.WC && WC.own && Number(WC.own.get().fs)) || 0; if (fs > 0) { const c = await sb.from("forum_posts").select("id", { count: "exact", head: true }).is("parent_id", null).neq("user_id", session.user.id).gt("created_at", new Date(fs).toISOString()); newPosts = c && !c.error ? (c.count || 0) : 0; } } catch (e4) { newPosts = 0; }
      }
    } else { isAdminUser = false; unreadTags = []; }
    try { const tk = session ? tierNow() : "none"; if (tk !== "none") localStorage.setItem("wc_tier", tk); else localStorage.removeItem("wc_tier"); localStorage.setItem("wc_fm_unread", String(unreadTags.length + newPosts)); if (window.WC && WC.own && session) WC.own.set({ n: unreadTags.length + newPosts }); document.querySelectorAll("[data-acct]").forEach(a => { if (tk !== "none") a.dataset.tier = tk; else a.removeAttribute("data-tier"); if (tk === "admin") a.textContent = "ADMIN"; if (unreadTags.length + newPosts) a.dataset.unread = String(Math.min(99, unreadTags.length + newPosts)); else a.removeAttribute("data-unread"); }); } catch (e) { }
    try {   // gói đã sở hữu: các trang khác đọc để không chào bán lại gói khách đã có
      if (window.WC && WC.own) {
        if (!session) WC.own.clear();
        else {
          const ex = r => (r && r.expires_at ? new Date(r.expires_at).getTime() : 0), tk = tierNow(), fr = owned.get("plan-forum"), prev = WC.own.get();
          WC.own.set({ a: tk === "none" ? "" : tk, ae: hasAll() ? ex(owned.get(ALL_ID)) : -1, s: hasForum() ? (prev.s || "sp") : "", se: hasForum() ? ex(fr) : -1, pf: products.filter(p => owned.has(p.id) && /^premium-/.test(p.id)).map(p => p.id) });
        }
      }
    } catch (e) { }
    waitPlan = null;
    if (session) { try { const w = await sb.from("waitlist").select("plan").maybeSingle(); waitPlan = w && w.data ? w.data.plan : null; } catch (e) { } }
    if (session && PROMO.cap > 0) {   // số suất đã dùng đếm từ dữ liệu thật; lỗi thì không hiện số (không đoán)
      try { const r = await sb.rpc("offer_claimed"); offerClaimed = r && !r.error && typeof r.data === "number" ? r.data : null; } catch (e) { offerClaimed = null; }
    }
    if (session && !sel) {   // gói khách đã chọn trước khi đăng nhập: chọn sẵn và đưa tới khung thanh toán (không chào bán lại gói đã có)
      const it = readIntent();
      if (it && PLAN_IDS.includes(it.plan)) {
        const pool = lang() === "vi" ? viPlans() : PLANS_EN, pl = pool.find(p => p.id === it.plan);
        if (pl && forMe(pool).includes(pl)) { sel = it.plan; vch.focusCo = true; } else if (pl) { payBanner = { k: "coOwned", c: "" }; saveIntent({ plan: "" }); }
      }
    }
    okx = null; if (session) { try { const r = await sb.rpc("okx_my"); okx = r && !r.error && r.data ? r.data : null; } catch (e) { okx = null; } }
    state = "ready"; cartClean(); paint(); cartSync(); if (session && lang() === "vi") loadCh().then(() => paint());   /* nạp mã đang có để vẽ Voucher của tôi */ setTimeout(cartRemind, 1500);
    if (!deepDone && location.hash === "#cart" && cartOn()) { deepDone = true; openCart(); }   // nút "Thanh toán" ở khu học
    if (!deepDone && /^#doc-[\w-]+$/.test(location.hash)) {   // liên kết từ trang Academy: account.html#doc-<mã>
      deepDone = true; const el = document.getElementById(location.hash.slice(1));
      if (el) setTimeout(() => { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.classList.add("is-flash"); setTimeout(() => el.classList.remove("is-flash"), 1800); }, 300);
    }
  }

  /* ---------- trình xem PDF: vẽ lên canvas, không có nút tải, gắn tên tài khoản lên từng trang ---------- */
  const viewer = $("#acViewer"), vPages = $("#acvPages"), vTitle = $("#acvTitle");
  let pdfjs = null;
  const isWebDoc = p => /\.json$/i.test((p && p.file_path) || "") && !!(window.WC && WC.pfReader);
  /* liên kết giữa các tài liệu web: mở nếu đã có quyền, nếu chưa thì về thẻ sản phẩm để mua/nâng cấp */
  function navDoc(id) {
    if (id === "plan-forum") { location.href = window.WC && WC.host && WC.host.areaUrl ? WC.host.areaUrl("supreme") : "supreme.html"; return; }
    const p = products.find(x => x.id === id);
    WC.pfReader.close();
    if (p && canRead(p)) { openDoc(id); return; }
    const el = document.getElementById("doc-" + id); if (el) { el.scrollIntoView({ behavior: "smooth", block: "center" }); el.classList.add("is-flash"); setTimeout(() => el.classList.remove("is-flash"), 1800); }
  }
  async function openDoc(id) {
    const p = products.find(x => x.id === id); if (!p || !canRead(p)) return;
    if (window.WC && WC.track) WC.track.doc(id, "premium");
    viewer.hidden = false; document.body.style.overflow = "hidden";
    vTitle.textContent = lang() === "vi" ? p.title_vi : p.title_en;
    vPages.innerHTML = `<p class="acv-msg">${esc(t("loading"))}</p>`;
    try {
      const row = p;   // file_path đã nằm trong dòng sản phẩm; storage policy vẫn kiểm tra quyền sở hữu ở máy chủ
      if (!row.file_path) throw new Error("no file");
      const { data: signed, error: e2 } = await sb.storage.from(AUTH.bucket).createSignedUrl(row.file_path, 60);
      if (e2 || !signed) throw e2 || new Error("no url");
      const res = await fetch(signed.signedUrl, { cache: "no-store" });
      if (!res.ok) throw new Error("http " + res.status);
      const buf = await res.arrayBuffer(), head = new TextDecoder().decode(new Uint8Array(buf.slice(0, 64))).trim();
      if (head[0] === "{" || isWebDoc(row)) {   // Premium Files: nhận diện theo NỘI DUNG tệp (không phụ thuộc đuôi tệp), đọc bằng pf-reader.js
        const doc = JSON.parse(new TextDecoder().decode(buf));
        if (!(window.WC && WC.pfReader)) throw new Error("reader");
        viewer.hidden = true; vPages.innerHTML = "";
        const mark = (session.user.email || "") + " · " + new Date().toISOString().slice(0, 10);
        WC.pfReader.open({ doc, mark, lang: lang(), onClose: () => { document.body.style.overflow = ""; }, onNav: navDoc });
        return;
      }
      if (!/^%PDF/.test(head)) throw new Error("not pdf");
      if (!pdfjs) { pdfjs = await import("./vendor/pdf.min.mjs"); pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", location.href).href; }
      const pdf = await pdfjs.getDocument({ data: buf }).promise;
      vPages.innerHTML = `<p class="acv-msg acv-warn">${esc(t("notice"))}</p>`;
      const mark = (session.user.email || "") + " · " + new Date().toISOString().slice(0, 10);
      const dpr = Math.min(window.devicePixelRatio || 1, 2), width = Math.min(vPages.clientWidth - 24, 900);
      for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n), v1 = page.getViewport({ scale: 1 }), scale = (width / v1.width) * dpr, vp = page.getViewport({ scale });
        const c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height; c.style.width = vp.width / dpr + "px"; c.style.height = vp.height / dpr + "px"; c.className = "acv-page";
        vPages.appendChild(c);
        const ctx = c.getContext("2d"); await page.render({ canvasContext: ctx, viewport: vp }).promise;
        ctx.save(); ctx.globalAlpha = 0.13; ctx.fillStyle = "#555"; ctx.font = `600 ${Math.round(16 * dpr)}px sans-serif`; ctx.rotate(-Math.PI / 6);
        const stepX = ctx.measureText(mark).width + 70 * dpr, stepY = 120 * dpr;
        for (let y = -c.width; y < c.height + c.width; y += stepY) for (let x = -c.height; x < c.width + c.height; x += stepX) ctx.fillText(mark, x + ((y / stepY) % 2) * stepX / 2, y);
        ctx.restore();
      }
      if (!hasAll()) {
        const end = document.createElement("div"); end.className = "acv-end";
        end.innerHTML = `<h3>${esc(t("endT"))}</h3><p>${esc(t("endD"))} <b>${esc(fprice())}</b> (${esc(fday())})</p><button type="button" class="btn btn-primary">${esc(t("endBtn"))}</button>`;
        end.querySelector("button").addEventListener("click", () => { closeDoc(); const el = document.getElementById("mbPlans"); if (el) el.scrollIntoView({ behavior: "smooth" }); });
        vPages.appendChild(end);
      }
    } catch (e) {
      console.warn("openDoc", id, e);
      // Phân biệt rõ: chưa đăng nhập / phiên hết hạn / chưa có quyền / tệp không còn / lỗi tạm thời. Không hiện lỗi kỹ thuật thô cho học viên.
      const m = String((e && (e.message || e.error)) || e || "").toLowerCase(), code = Number(e && (e.statusCode || e.status)) || (/http (\d+)/.exec(m) || [])[1] | 0;
      const kind = !session ? "docLogin" : /jwt|expired|token/.test(m) ? "docExpired" : /not.?found|no file|404|^http 400/.test(m) || code === 404 ? "docMissing" : /row-level|policy|denied|unauthori|forbidden|403|401/.test(m) || code === 403 || code === 401 ? "docDenied" : "docRetry";
      const act = kind === "docLogin" || kind === "docExpired" ? `<button type="button" class="btn btn-primary js-relog">${esc(t("docLoginB"))}</button>` : kind === "docRetry" || kind === "docMissing" ? `<button type="button" class="btn btn-primary js-retry">${esc(t("docRetryB"))}</button>` : "";
      vPages.innerHTML = `<div class="acv-msg acv-warn acv-err"><p>${esc(t(kind))}</p>${act}${isAdminUser ? `<small>ADMIN: ${esc(m || "?")} · ${esc(p.file_path || "")}${kind === "docMissing" ? " · Tệp chưa có trong kho: vào Quản trị > Tài liệu > Sửa tài liệu này > chọn tệp > Lưu." : ""}</small>` : ""}</div>`;
      const rb = vPages.querySelector(".js-retry"); if (rb) rb.addEventListener("click", () => openDoc(id));
      const lb = vPages.querySelector(".js-relog"); if (lb) lb.addEventListener("click", () => { closeDoc(); login(); });
    }
  }
  function closeDoc() { viewer.hidden = true; vPages.innerHTML = ""; document.body.style.overflow = ""; }
  $("#acvClose").addEventListener("click", closeDoc);
  document.addEventListener("keydown", e => {
    if (viewer.hidden) return;
    if (e.key === "Escape") closeDoc();
    if ((e.ctrlKey || e.metaKey) && /^[ps]$/i.test(e.key)) e.preventDefault();   // chỉ là rào cản mỏng, không phải bảo vệ tuyệt đối
  });
  viewer.addEventListener("contextmenu", e => e.preventDefault());

  new MutationObserver(() => { if (viewer.hidden) paint(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  if (!configured) { paint(); return; }
  sb.auth.onAuthStateChange(ev => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT" || ev === "TOKEN_REFRESHED") load(); });
  paint();
  load().then(() => {
    const q = new URLSearchParams(location.search), oc = q.get("order"), cx = q.get("cancel") || q.get("pp_cancel"), pc = q.get("pp"), pt = q.get("token");
    if (oc || cx || pc) { try { history.replaceState(null, "", location.pathname); } catch (e) { } }
    if (session && cx) { payBanner = { k: "payCancel", c: "" }; paint(); if (cartList().length) openCart(t("cartAband")); }
    else if (session && /^\d{6,20}$/.test(oc || "")) pollOrder(+oc);
    else if (session && /^\d{6,20}$/.test(pc || "") && /^[A-Z0-9]{5,36}$/.test(pt || "")) captureOrder(+pc, pt).then(syncPP);
    else syncPP();
  });
})();
