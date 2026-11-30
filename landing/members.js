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
  /* Gói thành viên (giá mẫu). buy_url để trống = nút hiện "Sắp mở". Điền đường dẫn thanh toán thật khi sẵn sàng. */
  const PLANS = [
    { id: "single", vnd: null, usd: null, buy: "" },
    { id: "m3", vnd: 810000, usd: 32, buy: "" },
    { id: "y1", vnd: 2990000, usd: 120, buy: "" },
  ];

  const root = document.getElementById("acRoot");
  if (!root) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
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
      plansT: "Cách mua", pl1: "Mua lẻ", pl1d: "Trả một lần cho từng tài liệu.", pl2: "Gói 3 tháng", pl2d: "Mở nhiều tài liệu trong 3 tháng.", pl3: "Gói 12 tháng", pl3d: "Mức tiết kiệm nhất khi dùng lâu dài.", plNote: "Giá hiển thị sau khi bạn đăng nhập.",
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
      pages: "trang", until: "Hết hạn", plansH: "Mua lẻ hay theo gói", plansLead: "Chọn cách phù hợp với cách bạn học. Giá dưới đây là giá mẫu.",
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
      plansT: "Ways to buy", pl1: "Single purchase", pl1d: "Pay once for each document.", pl2: "3-month plan", pl2d: "Unlock more documents for 3 months.", pl3: "12-month plan", pl3d: "Best value for long-term use.", plNote: "Prices are shown after you sign in.",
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
      pages: "pages", until: "Expires", plansH: "Single purchase or a plan", plansLead: "Choose what fits how you learn. The prices below are sample prices.",
      pickPlan: "Choose plan", onetime: "One time", per3: "3 months", per12: "12 months", plPerks1: "Pick each document", plPerks2: "Unlock more documents", plPerks3: "Best value",
      afterPay: "After payment, access is granted to the Google email you sign in with (it can take up to a few hours). Please use the same email when you buy.",
      loadErr: "Could not load data. Please try again.", openErr: "Could not open the document. You may not have access, or access may have expired.",
      notice: "This document is marked with your account name. Please do not share it.", close: "Close", disc: "Documents are for education only and are not investment advice. Investing involves risk, including the possible loss of some or all capital.",
    },
  };
  const t = k => (T[lang()] || T.en)[k];
  const money = (vnd, usd) => {
    const v = lang() === "vi" ? vnd : usd; if (v == null) return "";
    return lang() === "vi" ? Number(v).toLocaleString("vi-VN") + " đ" : "$" + Number(v).toLocaleString("en-US");
  };
  const fmtDate = d => new Date(d).toLocaleDateString(lang() === "vi" ? "vi-VN" : "en-US", { year: "numeric", month: "short", day: "numeric" });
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
  let sb = null, session = null, products = [], owned = new Map(), err = "", fCat = "all", fQ = "", state = "loading";
  if (configured) sb = window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });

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
        ${err ? `<p class="mb-err" role="alert">${esc(err)}</p>` : ""}
      </section>
      <section class="mb-sec"><h2 class="mb-h2">${esc(t("benT"))}</h2><ul class="mb-bens">${ben}</ul></section>
      <section class="mb-sec"><h2 class="mb-h2">${esc(t("howT"))}</h2><ol class="mb-steps">${steps}</ol></section>
      <section class="mb-sec"><h2 class="mb-h2">${esc(t("plansT"))}</h2><ul class="mb-pls">${pl}</ul><p class="mb-fine">${esc(t("plNote"))}</p></section>
      <section class="mb-sec"><h2 class="mb-h2">${esc(t("faqT"))}</h2><div class="mb-faq">${faq}</div></section>
      <section class="mb-final"><h2 class="mb-h2">${esc(t("h1"))}</h2><button type="button" class="btn btn-primary btn-lg js-google">${GSVG} ${esc(t("google"))}</button></section>
      <p class="mb-fine">${esc(t("disc"))}</p>
    </div>`;
  }

  /* ---------- GIAO DIỆN 2: ĐÃ ĐĂNG NHẬP ---------- */
  const catalog = () => (products.length ? products : (SHOW_SAMPLES ? SAMPLES.map(s => ({ ...s, sample: true })) : []));
  function cardHtml(p) {
    const has = owned.has(p.id) && !p.sample, own = owned.get(p.id);
    const title = lang() === "vi" ? p.title_vi : p.title_en, desc = lang() === "vi" ? p.desc_vi : p.desc_en;
    const buyUrl = lang() === "vi" ? (p.buy_url_vi || p.buy_url_en) : (p.buy_url_en || p.buy_url_vi);
    const cat = p.category && ICON[p.category] ? p.category : "foundation";
    let action;
    if (has) action = `<button type="button" class="btn btn-primary" data-open="${esc(p.id)}">${esc(t("read"))}</button>`;
    else if (p.sample) action = `<button type="button" class="btn btn-ghost" disabled>${esc(t("soon"))}</button>`;
    else if (/^https:\/\//i.test(buyUrl || "")) action = `<a class="btn btn-primary" href="${esc(buyUrl)}" target="_blank" rel="noopener noreferrer">${esc(t("buy"))}</a>`;
    else action = `<button type="button" class="btn btn-ghost" disabled>${esc(t("soon"))}</button>`;
    const lvl = p.level && LEVELS[p.level] ? LEVELS[p.level][lang()] : "";
    return `<article class="mb-card${has ? " is-owned" : ""}">
      <div class="mb-cover" aria-hidden="true"><svg viewBox="0 0 24 24">${ICON[cat]}</svg>${p.sample ? `<span class="mb-badge">${esc(t("sample"))}</span>` : ""}${has ? `<span class="mb-badge mb-badge-ok">${esc(t("unlocked"))}</span>` : `<span class="mb-lock"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>`}</div>
      <div class="mb-card-b"><p class="mb-meta">${esc(catName(p.category))}${lvl ? " · " + esc(lvl) : ""}${p.pages ? " · " + esc(p.pages) + " " + esc(t("pages")) : ""}</p>
        <h3>${esc(title)}</h3>${desc ? `<p class="mb-desc">${esc(desc)}</p>` : ""}
        ${has && own && own.expires_at ? `<p class="mb-meta">${esc(t("until"))} ${esc(fmtDate(own.expires_at))}</p>` : ""}
        <div class="mb-card-a">${has ? "" : `<span class="mb-price">${esc(money(p.price_vnd, p.price_usd))}</span>`}${action}</div></div></article>`;
  }
  function filtered() {
    const q = norm(fQ);
    return catalog().filter(p => !owned.has(p.id) || p.sample).filter(p => (fCat === "all" || p.category === fCat) && (!q || norm((p.title_vi || "") + " " + (p.title_en || "") + " " + (p.desc_vi || "") + " " + (p.desc_en || "")).includes(q)));
  }
  function memberView() {
    const email = session.user.email || "";
    const initial = (email[0] || "?").toUpperCase();
    const real = products.length > 0, all = catalog();
    const mine = products.filter(p => owned.has(p.id));
    const cats = CATS.filter(c => all.some(p => p.category === c.id));
    const list = filtered();
    const plans = PLANS.map(pl => {
      const name = pl.id === "single" ? t("pl1") : pl.id === "m3" ? t("pl2") : t("pl3"), per = pl.id === "single" ? t("onetime") : pl.id === "m3" ? t("per3") : t("per12");
      const perk = pl.id === "single" ? t("plPerks1") : pl.id === "m3" ? t("plPerks2") : t("plPerks3");
      const price = pl.vnd == null ? "" : money(pl.vnd, pl.usd);
      const cta = /^https:\/\//i.test(pl.buy) ? `<a class="btn btn-primary" href="${esc(pl.buy)}" target="_blank" rel="noopener noreferrer">${esc(t("pickPlan"))}</a>` : `<button type="button" class="btn btn-ghost" disabled>${esc(t("soon"))}</button>`;
      return `<li class="mb-plan${pl.id === "y1" ? " is-best" : ""}"><h3>${esc(name)}</h3><p class="mb-plan-p">${price ? esc(price) : esc(per)}${price ? `<small> / ${esc(per)}</small>` : ""}</p><p class="mb-plan-d">${esc(pl.id === "single" ? t("pl1d") : pl.id === "m3" ? t("pl2d") : t("pl3d"))}</p><p class="mb-check">${CHECK} ${esc(perk)}</p>${pl.id === "single" ? "" : cta}</li>`;
    }).join("");
    return `<div class="mb-dash">
      <header class="mb-top"><div class="mb-who"><span class="mb-av" aria-hidden="true">${esc(initial)}</span><div><p class="mb-hello">${esc(t("hello"))}</p><p class="mb-mail">${esc(email)}</p></div></div>
        <div class="mb-stats"><div><b>${mine.length}</b><span>${esc(t("unlocked"))}</span></div><div><b>${Math.max(0, all.length - mine.length)}</b><span>${esc(t("locked"))}</span></div><div><b>${esc(t("noPlan"))}</b><span>${esc(lang() === "vi" ? "Gói của bạn" : "Your plan")}</span></div></div>
        <button type="button" class="btn btn-ghost btn-sm" id="acOut">${esc(t("out"))}</button></header>
      ${err ? `<p class="mb-err" role="alert">${esc(err)}</p>` : ""}
      <section class="mb-sec"><h2 class="mb-h2">${esc(t("mine"))}</h2>${mine.length ? `<div class="mb-grid">${mine.map(cardHtml).join("")}</div>` : `<p class="mb-empty">${esc(t("mineEmpty"))}</p>`}</section>
      <section class="mb-sec"><h2 class="mb-h2">${esc(t("browse"))}</h2>
        ${!real && SHOW_SAMPLES ? `<p class="mb-sample-note">${esc(t("sampleNote"))}</p>` : ""}
        ${all.length ? `<div class="mb-tools"><label class="mb-search"><span class="sr-only">${esc(t("search"))}</span><input id="mbQ" type="search" autocomplete="off" spellcheck="false" maxlength="80" placeholder="${esc(t("search"))}" value="${esc(fQ)}"></label>
          <div class="mb-chips" role="group" aria-label="${esc(t("browse"))}"><button type="button" class="mb-chip${fCat === "all" ? " on" : ""}" data-cat="all" aria-pressed="${fCat === "all"}">${esc(t("all"))}</button>${cats.map(c => `<button type="button" class="mb-chip${fCat === c.id ? " on" : ""}" data-cat="${c.id}" aria-pressed="${fCat === c.id}">${esc(c[lang()])}</button>`).join("")}</div>
          <p class="mb-status" role="status" aria-live="polite">${esc(t("shown"))} ${list.length} ${esc(t("of"))} ${all.filter(p => !owned.has(p.id) || p.sample).length} ${esc(t("docs"))}</p></div>
          ${list.length ? `<div class="mb-grid" id="mbGrid">${list.map(cardHtml).join("")}</div>` : `<p class="mb-empty">${esc(t("none"))}</p>`}
          ${real ? `<p class="mb-fine">${esc(t("afterPay"))}</p>` : ""}` : `<p class="mb-empty">${esc(t("empty"))}</p>`}
      </section>
      <section class="mb-sec"><h2 class="mb-h2">${esc(t("plansH"))}</h2><p class="mb-lead2">${esc(t("plansLead"))}</p><ul class="mb-plans">${plans}</ul></section>
      <p class="mb-fine">${esc(t("disc"))}</p>
    </div>`;
  }

  function paint() {
    if (!configured) { root.innerHTML = `<div class="mb-box"><p>${esc(t("setup"))}</p></div>`; return; }
    if (state === "loading") { root.innerHTML = `<div class="mb-box"><p>${esc(t("loading"))}</p></div>`; return; }
    const keepQ = document.activeElement && document.activeElement.id === "mbQ";
    root.innerHTML = session ? memberView() : guestView();
    root.classList.toggle("is-guest", !session); root.classList.toggle("is-member", !!session);
    $$(".js-google", root).forEach(b => b.addEventListener("click", login));
    const out = $("#acOut"); if (out) out.addEventListener("click", async () => { await sb.auth.signOut(); });
    $$("[data-open]", root).forEach(b => b.addEventListener("click", () => openDoc(b.dataset.open)));
    $$(".mb-chip", root).forEach(b => b.addEventListener("click", () => { fCat = b.dataset.cat; paint(); }));
    const q = $("#mbQ"); if (q) { q.addEventListener("input", () => { fQ = q.value; paintGrid(); }); if (keepQ) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
  }
  function paintGrid() {   // chỉ vẽ lại lưới khi gõ tìm kiếm, giữ nguyên ô nhập
    const list = filtered(), host = $("#mbGrid"), st = $(".mb-status", root), total = catalog().filter(p => !owned.has(p.id) || p.sample).length;
    if (st) st.textContent = `${t("shown")} ${list.length} ${t("of")} ${total} ${t("docs")}`;
    if (host) { host.innerHTML = list.map(cardHtml).join(""); $$("[data-open]", host).forEach(b => b.addEventListener("click", () => openDoc(b.dataset.open))); }
    if (!host && list.length) paint();
    if (host && !list.length) { host.outerHTML = `<p class="mb-empty" id="mbGrid">${esc(t("none"))}</p>`; }
  }

  async function login() {
    err = "";
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: new URL(AUTH.redirectPath, location.href).href } });
    if (error) { err = error.message; paint(); }
  }

  async function load() {
    err = "";
    const { data: sess } = await sb.auth.getSession();
    session = sess && sess.session;
    products = []; owned = new Map();
    if (session) {
      const [p, e] = await Promise.all([
        sb.from("products").select("*").eq("active", true).order("sort", { ascending: true }),
        sb.from("entitlements").select("product_id,expires_at"),
      ]);
      if (p.error || e.error) err = t("loadErr");
      products = p.data || [];
      const now = Date.now();
      (e.data || []).forEach(r => { if (!r.expires_at || new Date(r.expires_at).getTime() > now) owned.set(r.product_id, r); });
    }
    state = "ready"; paint();
  }

  /* ---------- trình xem PDF: vẽ lên canvas, không có nút tải, gắn tên tài khoản lên từng trang ---------- */
  const viewer = $("#acViewer"), vPages = $("#acvPages"), vTitle = $("#acvTitle");
  let pdfjs = null;
  async function openDoc(id) {
    const p = products.find(x => x.id === id); if (!p) return;
    viewer.hidden = false; document.body.style.overflow = "hidden";
    vTitle.textContent = lang() === "vi" ? p.title_vi : p.title_en;
    vPages.innerHTML = `<p class="acv-msg">${esc(t("loading"))}</p>`;
    try {
      const row = p;   // file_path đã nằm trong dòng sản phẩm; storage policy vẫn kiểm tra quyền sở hữu ở máy chủ
      if (!row.file_path) throw new Error("no file");
      const { data: signed, error: e2 } = await sb.storage.from(AUTH.bucket).createSignedUrl(row.file_path, 60);
      if (e2 || !signed) throw e2 || new Error("no url");
      const buf = await (await fetch(signed.signedUrl, { cache: "no-store" })).arrayBuffer();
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
    } catch (e) { vPages.innerHTML = `<p class="acv-msg acv-warn">${esc(t("openErr"))}</p>`; }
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
  paint(); load();
})();
