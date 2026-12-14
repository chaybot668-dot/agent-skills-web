/* WISTONE Supreme · CỘNG ĐỒNG TRI THỨC (community.html)
   Dữ liệu thật từ các bảng kh_* (SQL v36). Mọi quyền (thành viên Supreme, chủ bài, ADMIN, nhật ký riêng, số liệu vị thế riêng)
   được kiểm ở máy chủ bằng RLS và hàm security definer — giao diện chỉ ẩn/hiện cho dễ dùng, không phải lớp bảo vệ.
   Không có nguồn dữ liệu giá: KHÔNG hiển thị giá hay số liệu doanh nghiệp tự bịa; mọi con số là thành viên tự khai và được ghi rõ. */
(function () {
  "use strict";
  const root = document.getElementById("khRoot"); if (!root) return;
  const AUTH = { url: "https://qgmobyxanpfoclgpfwvm.supabase.co", anonKey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" };
  const $ = (s, r = root) => r.querySelector(s);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? "" : o[k]));
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const L = (vi, en) => (lang() === "vi" ? vi : en);

  /* ---------- loại bài + mẫu câu hỏi theo từng loại (trường đầu tiên = chế độ nhanh; còn lại = chế độ chi tiết) ---------- */
  const TYPES = {
    question:   { i: "?", vi: "Đặt câu hỏi đầu tư", en: "Ask an investing question", dvi: "Hỏi nhanh hoặc hỏi có cấu trúc về một tài sản, khái niệm hay tình huống.", den: "A quick or structured question about an asset, concept or situation.", asset: 1,
      f: [["problem", "Vấn đề bạn đang gặp là gì?", "What is the problem?"], ["researched", "Bạn đã tìm hiểu được gì?", "What have you researched?"], ["missing", "Còn thiếu thông tin gì?", "What information is missing?"], ["perspectives", "Bạn muốn nghe góc nhìn nào?", "Which perspectives do you want?"]] },
    analysis:   { i: "◆", vi: "Phân tích doanh nghiệp", en: "Company analysis", dvi: "Nghiên cứu có cấu trúc: mô hình kinh doanh, lợi thế, tài chính, định giá, rủi ro.", den: "Structured research: business model, moat, financials, valuation, risks.", asset: 1,
      f: [["thesis", "Luận điểm đầu tư dài hạn", "Long-term investment thesis"], ["business_model", "Mô hình kinh doanh", "Business model"], ["moat", "Lợi thế cạnh tranh", "Competitive advantages"], ["growth", "Tăng trưởng doanh thu", "Revenue growth"], ["profitability", "Biên lợi nhuận", "Profitability"], ["cash_flow", "Dòng tiền", "Cash flow"], ["debt", "Nợ vay", "Debt"], ["management", "Ban lãnh đạo", "Management"], ["valuation", "Định giá", "Valuation"], ["industry", "Triển vọng ngành và cạnh tranh", "Industry outlook and competition"], ["capital_alloc", "Phân bổ vốn", "Capital allocation"], ["risks", "Rủi ro", "Risks"]] },
    position:   { i: "◎", vi: "Review vị thế", en: "Position review", dvi: "Trình bày luận điểm và rủi ro của vị thế. Bạn chọn từng con số muốn chia sẻ, mặc định là riêng tư.", den: "Explain a position's thesis and risks. You choose which numbers to share; private by default.", asset: 1, disc: 1,
      f: [["ask", "Bạn muốn cộng đồng thảo luận điều gì?", "What do you want the community to discuss?"], ["why", "Vì sao bạn vào vị thế này?", "Why did you enter this position?"], ["thesis", "Luận điểm đầu tư", "Investment thesis"], ["evidence", "Bằng chứng ủng hộ", "Supporting evidence"], ["horizon_txt", "Kỳ vọng thời gian nắm giữ", "Expected horizon"], ["risks", "Rủi ro chính", "Main risks"], ["invalidation", "Điều gì làm luận điểm sai?", "What would invalidate the thesis?"], ["change_mind", "Thông tin nào sẽ làm bạn đổi quyết định?", "What information would change your decision?"]] },
    journal:    { i: "✎", vi: "Nhật ký đầu tư", en: "Investment journal", dvi: "Ghi lại giả thuyết, lý do, rủi ro và bài học. Có thể để riêng tư chỉ mình bạn đọc.", den: "Record hypotheses, reasoning, risks and lessons. Can be private to you.", asset: 1, priv: 1,
      f: [["hypothesis", "Giả thuyết", "Hypothesis"], ["reasoning", "Lý do ra quyết định", "Reasoning"], ["risks", "Giả định rủi ro", "Risk assumptions"], ["decision", "Quyết định", "Decision"], ["lesson", "Bài học", "Lessons learned"]] },
    debate:     { i: "⇄", vi: "Phản biện luận điểm", en: "Challenge a thesis", dvi: "Phản biện một luận điểm bằng bằng chứng, không công kích cá nhân.", den: "Challenge a thesis with evidence, never personal attacks.", asset: 1,
      f: [["target", "Luận điểm đang được phản biện", "Thesis being challenged"], ["counter", "Lập luận phản biện", "Counter-argument"], ["evidence", "Bằng chứng / nguồn", "Evidence / sources"], ["question", "Câu hỏi kiểm chứng giả định", "Question that tests the assumptions"]] },
    academy:    { i: "▶", vi: "Thảo luận Academy", en: "Academy discussion", dvi: "Hỏi và trao đổi về một bài học hoặc tài liệu cụ thể.", den: "Ask about a specific lesson or document.",
      f: [["question", "Bạn chưa rõ điều gì trong bài học?", "What is unclear in the lesson?"]] },
    experience: { i: "★", vi: "Chia sẻ kinh nghiệm", en: "Share experience", dvi: "Kể lại tình huống thật, cả thành công lẫn sai lầm, và bài học rút ra.", den: "A real situation, success or mistake, and what you learned.",
      f: [["context", "Bối cảnh", "Context"], ["what", "Điều gì đã xảy ra", "What happened"], ["lesson", "Bài học", "Lesson"]] },
    market:     { i: "≈", vi: "Phân tích thị trường", en: "Market analysis", dvi: "Góc nhìn về chu kỳ, ngành hoặc vĩ mô, kèm bằng chứng và rủi ro.", den: "A view on cycles, sectors or macro, with evidence and risks.", asset: 1,
      f: [["view", "Góc nhìn", "View"], ["evidence", "Bằng chứng", "Evidence"], ["risks", "Rủi ro / điều có thể sai", "Risks / what could be wrong"]] },
  };
  const ASSET_CLASS = { stock: ["Cổ phiếu", "Stock"], etf: ["ETF", "ETF"], crypto: ["Crypto", "Crypto"], bond: ["Trái phiếu", "Bond"], commodity: ["Hàng hóa", "Commodity"], other: ["Khác", "Other"] };
  const STATUS = { open: ["Chờ trả lời", "Waiting for answers"], discussing: ["Đang thảo luận", "Under discussion"], resolved: ["Đã giải quyết", "Resolved"], archived: ["Lưu trữ", "Archived"] };
  const RK = { reply: ["Trả lời", "Reply"], bull: ["Bull case", "Bull case"], bear: ["Bear case", "Bear case"], alt: ["Góc nhìn khác", "Alternative view"], evidence: ["Bằng chứng / nguồn", "Evidence / source"], question: ["Câu hỏi phản biện", "Critical question"], experience: ["Kinh nghiệm thực tế", "Practical experience"] };
  const UPK = { evidence: ["Bằng chứng mới", "New evidence"], thesis: ["Thay đổi luận điểm", "Thesis change"], adjust: ["Điều chỉnh vị thế", "Position adjustment"], outcome: ["Kết quả", "Outcome"], lesson: ["Bài học", "Lesson learned"], note: ["Ghi chú", "Note"] };
  const DISC = { status: { holding: ["Đang nắm giữ", "Currently holding"], researching: ["Đang nghiên cứu", "Researching"], held: ["Đã từng nắm giữ", "Previously held"], closed: ["Đã đóng vị thế", "Position closed"], hypothetical: ["Tình huống giả định", "Hypothetical scenario"] },
    fields: [["avg_cost", "Giá vốn trung bình", "Average cost", "number"], ["entry_zone", "Vùng mua", "Entry zone", "text"], ["ref_price", "Giá tham chiếu hiện tại (tự khai)", "Current reference price (self-reported)", "number"], ["position_size", "Quy mô vị thế", "Position size", "text"], ["allocation_pct", "Tỷ trọng danh mục (%)", "Portfolio allocation (%)", "number"], ["buy_date", "Ngày mua", "Purchase date", "date"], ["horizon", "Thời gian nắm giữ dự kiến", "Investment horizon", "text"], ["exit_plan", "Điều kiện thoát", "Planned exit conditions", "text"], ["risk_limit", "Giới hạn rủi ro", "Risk limits", "text"]] };
  const FILTERS = [["latest", "Mới nhất", "Latest"], ["active", "Đang thảo luận", "Active"], ["unanswered", "Chưa được trả lời", "Unanswered"], ["helpful", "Có câu trả lời hữu ích", "Helpful answers"], ["popular", "Phổ biến", "Popular"], ["following", "Đang theo dõi", "Following"]];
  const REASONS = { spam: ["Spam", "Spam"], manipulation: ["Thao túng / làm giá", "Manipulation / pump"], fake_results: ["Khoe kết quả không kiểm chứng", "Unverified results"], harassment: ["Công kích cá nhân", "Harassment"], privacy: ["Lộ thông tin riêng tư", "Private data"], impersonation: ["Mạo danh", "Impersonation"], promo: ["Quảng cáo", "Promotion"], other: ["Khác", "Other"] };
  const t = k => (T[lang()][k] != null ? T[lang()][k] : k);
  const T = {
    vi: { title: "Cộng đồng tri thức Supreme", sub: "Hỏi, phân tích, phản biện và ghi lại quyết định đầu tư cùng các thành viên Supreme.", newBtn: "Tạo chủ đề", search: "Tìm theo tiêu đề, nội dung, mã tài sản hoặc thẻ…", cats: "LOẠI BÀI", all: "Tất cả", mine: "Bài của tôi", saved: "Đã lưu", my: "CỦA TÔI", syms: "MÃ ĐANG THEO DÕI", noSyms: "Chưa theo dõi mã nào. Mở một mã tài sản và bấm Theo dõi.", unans: "Câu hỏi chưa có trả lời", top: "Đóng góp hữu ích (90 ngày)", topNone: "Chưa có. Câu trả lời được đánh dấu hữu ích sẽ xuất hiện ở đây.", rules: "Nguyên tắc cộng đồng", rulesL: ["Lập luận bằng bằng chứng, nêu rõ giả định.", "Phản biện ý tưởng, không công kích con người.", "Công khai trung thực, kể cả sai lầm.", "Cấm khoe lợi nhuận không kiểm chứng, làm giá, spam, mạo danh, lộ thông tin người khác."], rep: "Uy tín đóng góp của bạn", repD: "+10 mỗi câu trả lời được đánh dấu hữu ích, +2 mỗi lượt hữu ích (tối đa 10/bài), +3 mỗi bài được cập nhật minh bạch. Đăng nhiều không được cộng điểm.",
      empty: "Chưa có bài nào ở mục này.", emptyNew: "Hãy là người mở đầu bằng một câu hỏi.", more: "Xem thêm", loading: "Đang tải…", err: "Không tải được dữ liệu. Thử lại sau.", replies: "trả lời", useful: "hữu ích", helpfulTag: "Có câu trả lời hữu ích", pinned: "Ghim", locked: "Đã khóa", hiddenTag: "Đang ẩn", privTag: "Riêng tư", back: "← Bảng tin",
      lock: "Cộng đồng tri thức dành cho thành viên Supreme.", lockD: "Nâng cấp Supreme để hỏi đáp, phân tích và phản biện cùng cộng đồng.", lockB: "Xem gói Supreme", signIn: "Đăng nhập bằng Google", signD: "Đăng nhập để vào Cộng đồng tri thức.", setup: "Cộng đồng tri thức chưa được kích hoạt trên máy chủ (cần chạy SQL v36).",
      chooseT: "Bạn muốn tạo loại thảo luận nào?", chooseD: "Mỗi loại có mẫu riêng. Muốn hỏi nhanh thì chỉ cần tiêu đề và vài dòng.", fTitle: "Tiêu đề", fBody: "Nội dung chính", fBodyPh: "Viết ngắn gọn. Có thể dán liên kết https:// và nhắc tên bằng @tên.", adv: "Chế độ chi tiết", advD: "Hiện đầy đủ các mục theo mẫu", sym: "Mã tài sản", cls: "Loại tài sản", mkt: "Thị trường", sector: "Ngành", hz: "Khung thời gian", tags: "Thẻ (cách nhau bằng dấu phẩy)", vis: "Ai được đọc?", visM: "Thành viên Supreme", visP: "Chỉ mình tôi (riêng tư)", discT: "Thông tin vị thế (không bắt buộc)", discD: "Mặc định mọi con số là RIÊNG TƯ, chỉ bạn thấy. Tích ô Chia sẻ ở từng mục bạn muốn thành viên khác thấy. Không ai bắt buộc bạn công khai vị thế thật.", discS: "Trạng thái", share: "Chia sẻ", publish: "Đăng bài", saving: "Đang đăng…", draft: "Bản nháp được lưu tự động trên thiết bị này.", cancel: "Hủy", lessonLink: "Gắn với bài học #{n}", needTitle: "Tiêu đề cần từ 3 đến 160 ký tự.",
      disclaim: "Nội dung do thành viên tự viết, chỉ nhằm mục đích học tập và trao đổi, không phải lời khuyên đầu tư cá nhân. Số liệu do tác giả tự khai, chưa được kiểm chứng.", noPrice: "WISTONE chưa kết nối nguồn dữ liệu giá, nên trang này không hiển thị giá hay số liệu doanh nghiệp. Mọi con số trong bài do thành viên tự cung cấp.",
      upT: "Cập nhật theo thời gian", upNone: "Chưa có cập nhật.", upAdd: "Thêm cập nhật", upKind: "Loại cập nhật", upD: "Cập nhật được lưu kèm ngày và không thể sửa, để giữ nguyên lịch sử lập luận.", discPriv: "Chỉ bạn thấy", discSelf: "Tự khai", repT: "Thảo luận", repNone: "Chưa có trả lời. Hãy góp góc nhìn đầu tiên.", repKind: "Loại trả lời", repPh: "Lập luận của bạn. Nêu bằng chứng và giả định.", src: "Nguồn (https://…, không bắt buộc)", send: "Gửi", replyTo: "Trả lời", markH: "Đánh dấu hữu ích", unmarkH: "Bỏ đánh dấu", helpfulB: "Hữu ích với tác giả", helpfulNote: "Được tác giả đánh dấu là hữu ích với họ; không có nghĩa là đúng tuyệt đối hay đảm bảo kết quả đầu tư.", vote: "Hữu ích", save: "Lưu", savedB: "Đã lưu", follow: "Theo dõi", following: "Đang theo dõi", report: "Báo cáo", del: "Xóa", edit: "Sửa", saveEdit: "Lưu thay đổi", status: "Trạng thái", lockedNote: "Bài đã bị khóa, không nhận trả lời mới.", reported: "Đã gửi báo cáo cho ADMIN.", why: "Lý do báo cáo", note: "Ghi chú (không bắt buộc)", confirmDel: "Bấm lần nữa để xóa", lesson: "Bài học liên quan", openLesson: "Mở bài học",
      mod: "Kiểm duyệt", modT: "Báo cáo đang chờ xử lý", modNone: "Không có báo cáo nào đang chờ.", modLog: "Nhật ký kiểm duyệt", hide: "Ẩn", unhide: "Hiện lại", lockP: "Khóa", unlock: "Mở khóa", pin: "Ghim", unpin: "Bỏ ghim", archive: "Lưu trữ", resolve: "Đã xử lý", dismiss: "Bỏ qua",
      assetT: "Mã {s}", assetD: "Các thảo luận, phân tích và câu hỏi của thành viên về {s}.", followA: "Theo dõi mã", unfollowA: "Bỏ theo dõi", by: "bởi", fail: "Chưa thực hiện được: " },
    en: { title: "Supreme knowledge community", sub: "Ask, analyse, challenge and document investment decisions with Supreme members.", newBtn: "New topic", search: "Search titles, text, symbols or tags…", cats: "POST TYPES", all: "All", mine: "My posts", saved: "Saved", my: "MINE", syms: "FOLLOWED SYMBOLS", noSyms: "No symbols followed. Open a symbol and press Follow.", unans: "Unanswered questions", top: "Helpful contributors (90 days)", topNone: "None yet. Replies marked helpful will appear here.", rules: "Community guidelines", rulesL: ["Argue with evidence and state your assumptions.", "Challenge ideas, never people.", "Disclose honestly, mistakes included.", "No unverified profit claims, manipulation, spam, impersonation or sharing others' private data."], rep: "Your contribution reputation", repD: "+10 per reply marked helpful, +2 per helpful vote (max 10 per post), +3 per post updated transparently. Posting more earns nothing.",
      empty: "Nothing here yet.", emptyNew: "Start with a question.", more: "Load more", loading: "Loading…", err: "Could not load data. Please try again later.", replies: "replies", useful: "helpful", helpfulTag: "Has a helpful answer", pinned: "Pinned", locked: "Locked", hiddenTag: "Hidden", privTag: "Private", back: "← Feed",
      lock: "The knowledge community is for Supreme members.", lockD: "Upgrade to Supreme to ask, analyse and debate with the community.", lockB: "See Supreme plans", signIn: "Sign in with Google", signD: "Sign in to enter the knowledge community.", setup: "The knowledge community is not enabled on the server yet (SQL v36 must be run).",
      chooseT: "What kind of discussion do you want to start?", chooseD: "Each type has its own template. For a quick question, a title and a few lines are enough.", fTitle: "Title", fBody: "Main text", fBodyPh: "Keep it short. Paste https:// links and mention people with @name.", adv: "Detailed mode", advD: "Show every section of the template", sym: "Symbol", cls: "Asset class", mkt: "Market", sector: "Sector", hz: "Time horizon", tags: "Tags (comma separated)", vis: "Who can read it?", visM: "Supreme members", visP: "Only me (private)", discT: "Position details (optional)", discD: "Every number is PRIVATE by default and only you can see it. Tick Share on each item you want other members to see. You never have to disclose a real position.", discS: "Status", share: "Share", publish: "Publish", saving: "Publishing…", draft: "Your draft is saved automatically on this device.", cancel: "Cancel", lessonLink: "Linked to lesson #{n}", needTitle: "The title needs 3 to 160 characters.",
      disclaim: "Written by members for learning and discussion only; not personal investment advice. Figures are self-reported by the author and unverified.", noPrice: "WISTONE has no market-data provider connected, so this page shows no prices or company fundamentals. Any figures in posts are supplied by members.",
      upT: "Updates over time", upNone: "No updates yet.", upAdd: "Add update", upKind: "Update type", upD: "Updates are dated and cannot be edited, so the history of the reasoning is preserved.", discPriv: "Only you", discSelf: "Self-reported", repT: "Discussion", repNone: "No replies yet. Add the first perspective.", repKind: "Reply type", repPh: "Your argument. State evidence and assumptions.", src: "Source (https://…, optional)", send: "Send", replyTo: "Reply", markH: "Mark helpful", unmarkH: "Unmark", helpfulB: "Helpful to the author", helpfulNote: "Marked as helpful by the author; this does not mean it is objectively correct or guarantees any investment outcome.", vote: "Helpful", save: "Save", savedB: "Saved", follow: "Follow", following: "Following", report: "Report", del: "Delete", edit: "Edit", saveEdit: "Save changes", status: "Status", lockedNote: "This post is locked and accepts no new replies.", reported: "Report sent to ADMIN.", why: "Reason", note: "Note (optional)", confirmDel: "Click again to delete", lesson: "Related lesson", openLesson: "Open lesson",
      mod: "Moderation", modT: "Open reports", modNone: "No open reports.", modLog: "Moderation log", hide: "Hide", unhide: "Unhide", lockP: "Lock", unlock: "Unlock", pin: "Pin", unpin: "Unpin", archive: "Archive", resolve: "Resolve", dismiss: "Dismiss",
      assetT: "{s}", assetD: "Member discussions, research and questions about {s}.", followA: "Follow symbol", unfollowA: "Unfollow", by: "by", fail: "Not done: " },
  };

  const configured = window.supabase && AUTH.anonKey;
  const sb = configured ? window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) }) : null;
  if (sb && window.WC) WC.sb = sb;   // notify.js dùng chung phiên này

  let session = null, ok = false, isAdm = false, state = "loading", missing = false, err = "", note = "";
  const feed = { items: [], offset: 0, more: false, loading: false, key: "" };
  let side = { unans: [], top: [], rep: null, syms: [] }, post = null, replies = [], updates = [], disc = null, modData = null, editing = false, confirmDel = 0, replyTo = null, reportFor = null, busy = false;

  /* ---------- đường dẫn (#p=12 · #new=question&lesson=3 · #s=FPT · #t=question · #f=saved · #q=... · #mod · #lesson=3) ---------- */
  function route() {
    const h = new URLSearchParams(location.hash.replace(/^#/, ""));
    const r = { p: +h.get("p") || 0, nw: h.has("new") ? (h.get("new") || "") : null, s: (h.get("s") || "").toUpperCase().replace(/[^A-Z0-9.\-]/g, "").slice(0, 20), t: TYPES[h.get("t")] ? h.get("t") : "", f: h.get("f") || "latest", q: (h.get("q") || "").slice(0, 80), mod: h.has("mod"), lesson: +h.get("lesson") || 0 };
    if (!FILTERS.some(x => x[0] === r.f) && !["saved", "mine"].includes(r.f)) r.f = "latest";
    return r;
  }
  const go = h => { if (location.hash === h) onRoute(); else location.hash = h; };
  const hashOf = o => "#" + Object.entries(o).filter(([, v]) => v !== "" && v != null && v !== 0).map(([k, v]) => k + (v === true ? "" : "=" + encodeURIComponent(v))).join("&");

  /* ---------- hiển thị chữ an toàn: đoạn văn, liên kết https, @nhắc tên, **đậm** ---------- */
  function rich(s) {
    return String(s || "").split(/\n{2,}/).map(par => "<p>" + esc(par).replace(/\*\*([^*\n]{1,200})\*\*/g, "<b>$1</b>")
      .replace(/(https:\/\/[^\s<>"']{3,300})/g, m => `<a href="${m}" target="_blank" rel="noopener noreferrer nofollow">${m}</a>`)
      .replace(/(^|\s)@([\p{L}0-9_.]{2,40})/gu, '$1<span class="kh-at">@$2</span>').replace(/\n/g, "<br>") + "</p>").join("");
  }
  const when = iso => { const d = new Date(iso); return d.toLocaleDateString(lang() === "vi" ? "vi-VN" : "en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }) + " " + d.toLocaleTimeString(lang() === "vi" ? "vi-VN" : "en-GB", { hour: "2-digit", minute: "2-digit" }); };
  const typeChip = ty => TYPES[ty] ? `<span class="kh-ty kh-ty-${ty}"><i aria-hidden="true">${TYPES[ty].i}</i>${esc(L(TYPES[ty].vi, TYPES[ty].en))}</span>` : "";
  const symChip = s => s ? `<a class="kh-sym" href="#s=${encodeURIComponent(s)}">$${esc(s)}</a>` : "";
  const isMissing = e => e && (e.code === "42P01" || e.code === "PGRST202" || e.code === "PGRST205" || /does not exist|schema cache|could not find/i.test(e.message || ""));

  /* ---------- tải dữ liệu ---------- */
  async function boot() {
    if (!sb) { state = "err"; paint(); return; }
    const { data: s } = await sb.auth.getSession(); session = s && s.session;
    if (!session) { state = "guest"; paint(); return; }
    const [f, a] = await Promise.all([sb.rpc("forum_ok"), sb.rpc("is_admin")]); ok = !f.error && f.data === true; isAdm = !a.error && a.data === true;
    if (!ok) { state = "locked"; paint(); return; }
    state = "ready"; await onRoute(); loadSide();
  }
  async function loadFeed(reset) {
    const r = route(), key = [r.f, r.t, r.s, r.q, r.lesson].join("|");
    if (reset || key !== feed.key) { feed.items = []; feed.offset = 0; feed.key = key; }
    feed.loading = true; paint();
    const res = await sb.rpc("kh_feed", { p_filter: r.f, p_type: r.t || null, p_symbol: r.s || null, p_q: r.q || null, p_lesson: r.lesson || null, p_limit: 20, p_offset: feed.offset });
    feed.loading = false;
    if (res.error) { if (isMissing(res.error)) missing = true; else err = t("err"); paint(); return; }
    const rows = res.data || []; feed.items = feed.items.concat(rows); feed.offset += rows.length; feed.more = rows.length === 20; paint();
  }
  async function loadSide() {
    const [u, tp, rp, fa] = await Promise.all([sb.rpc("kh_feed", { p_filter: "unanswered", p_type: "question", p_limit: 5, p_offset: 0 }), sb.rpc("kh_top", { p_limit: 5 }), sb.rpc("kh_reputation", {}), sb.from("kh_follow_assets").select("symbol").order("symbol")]);
    if (u.error && isMissing(u.error)) { missing = true; paint(); return; }
    side = { unans: (!u.error && u.data) || [], top: (!tp.error && tp.data) || [], rep: (!rp.error && rp.data) || null, syms: ((!fa.error && fa.data) || []).map(x => x.symbol) };
    paint();
  }
  async function loadPost(id) {
    post = null; replies = []; updates = []; disc = null; editing = false; paint();
    const p = await sb.from("kh_posts").select("*").eq("id", id).maybeSingle();
    if (p.error) { if (isMissing(p.error)) missing = true; else err = t("err"); paint(); return; }
    if (!p.data) { post = { gone: true }; paint(); return; }
    const [rp, up, ds, me] = await Promise.all([
      sb.from("kh_replies").select("*").eq("post_id", id).order("created_at", { ascending: true }),
      sb.from("kh_updates").select("*").eq("post_id", id).order("created_at", { ascending: true }),
      p.data.type === "position" ? sb.rpc("kh_disclosure", { p_post: id }) : Promise.resolve({ data: null }),
      Promise.all([sb.from("kh_bookmarks").select("post_id").eq("post_id", id).maybeSingle(), sb.from("kh_follows").select("post_id").eq("post_id", id).maybeSingle(), sb.from("kh_votes").select("post_id,reply_id")]),
    ]);
    post = p.data; replies = (!rp.error && rp.data) || []; updates = (!up.error && up.data) || []; disc = ds && !ds.error ? ds.data : null;
    const votes = (!me[2].error && me[2].data) || [];
    post._saved = !!(me[0] && me[0].data); post._follow = !!(me[1] && me[1].data); post._voted = votes.some(v => v.post_id === id);
    replies.forEach(x => { x._voted = votes.some(v => v.reply_id === x.id); });
    paint();
  }
  async function loadMod() {
    if (!isAdm) { modData = { reports: [], log: [] }; paint(); return; }
    const [r, l] = await Promise.all([sb.from("kh_reports").select("*").eq("status", "open").order("created_at", { ascending: false }).limit(50), sb.from("kh_mod_log").select("*").order("created_at", { ascending: false }).limit(30)]);
    modData = { reports: (!r.error && r.data) || [], log: (!l.error && l.data) || [] }; paint();
  }
  async function onRoute() {
    if (state !== "ready") return paint();
    const r = route(); err = ""; note = ""; replyTo = null; reportFor = null; confirmDel = 0;
    if (r.p) await loadPost(r.p);
    else if (r.mod) await loadMod();
    else if (r.nw === null) await loadFeed();
    else paint();
    window.scrollTo({ top: Math.max(0, root.offsetTop - 80), behavior: "smooth" });
  }

  /* ---------- giao diện ---------- */
  function shell(center, withSide) {
    const r = route();
    const catLink = (ty, label, ic) => `<a class="kh-cat${(r.t === ty && !r.s && r.f !== "saved" && r.f !== "mine") ? " is-on" : ""}" href="${hashOf({ t: ty })}">${ic ? `<i aria-hidden="true">${ic}</i>` : ""}<span>${esc(label)}</span></a>`;
    const left = `<aside class="kh-left" aria-label="${esc(t("cats"))}"><p class="kh-h">${esc(t("cats"))}</p><nav class="kh-cats">${catLink("", t("all"), "≡")}${Object.keys(TYPES).map(k => catLink(k, L(TYPES[k].vi, TYPES[k].en), TYPES[k].i)).join("")}</nav>
      <p class="kh-h">${esc(t("my"))}</p><nav class="kh-cats"><a class="kh-cat${r.f === "saved" ? " is-on" : ""}" href="#f=saved"><i aria-hidden="true">⚑</i><span>${esc(t("saved"))}</span></a><a class="kh-cat${r.f === "mine" ? " is-on" : ""}" href="#f=mine"><i aria-hidden="true">✎</i><span>${esc(t("mine"))}</span></a><a class="kh-cat${r.f === "following" ? " is-on" : ""}" href="#f=following"><i aria-hidden="true">◉</i><span>${esc(t("following"))}</span></a>${isAdm ? `<a class="kh-cat${r.mod ? " is-on" : ""}" href="#mod"><i aria-hidden="true">⚖</i><span>${esc(t("mod"))}</span></a>` : ""}</nav>
      <p class="kh-h">${esc(t("syms"))}</p>${side.syms.length ? `<div class="kh-syms">${side.syms.map(symChip).join("")}</div>` : `<p class="kh-fine">${esc(t("noSyms"))}</p>`}</aside>`;
    const right = `<aside class="kh-right">${side.rep ? `<section class="kh-box"><h3>${esc(t("rep"))}</h3><p class="kh-rep"><b>${esc(side.rep.score)}</b><span>${esc(side.rep.helpful)} ✓ · ${esc(side.rep.votes)} ▲ · ${esc(side.rep.updated)} ↻</span></p><p class="kh-fine">${esc(t("repD"))}</p></section>` : ""}
      <section class="kh-box"><h3>${esc(t("unans"))}</h3>${side.unans.length ? `<ul class="kh-mini">${side.unans.map(x => `<li><a href="#p=${x.id}">${esc(x.title)}</a>${x.asset_symbol ? " " + symChip(x.asset_symbol) : ""}</li>`).join("")}</ul>` : `<p class="kh-fine">${esc(t("empty"))}</p>`}</section>
      <section class="kh-box"><h3>${esc(t("top"))}</h3>${side.top.length ? `<ol class="kh-mini kh-top">${side.top.map(x => `<li><b>${esc(x.author_name)}</b><span>${esc(x.helpful)} ✓ · ${esc(x.votes)} ▲</span></li>`).join("")}</ol>` : `<p class="kh-fine">${esc(t("topNone"))}</p>`}</section>
      <section class="kh-box"><h3>${esc(t("rules"))}</h3><ul class="kh-rules">${t("rulesL").map(x => `<li>${esc(x)}</li>`).join("")}</ul></section></aside>`;
    return `<div class="kh-app${withSide ? "" : " is-wide"}">${left}<main class="kh-center">${center}</main>${withSide ? right : ""}</div>`;
  }
  function head() { return `<header class="kh-head"><div><p class="kh-k">SUPREME · COMMUNITY</p><h1 class="kh-title">${esc(t("title"))}</h1><p class="kh-sub">${esc(t("sub"))}</p></div><a class="fm-btn fm-btn-gold" href="#new" data-new>${esc(t("newBtn"))} +</a></header>`; }
  function card(x) {
    return `<article class="kh-card${x.pinned ? " is-pin" : ""}"><div class="kh-meta">${typeChip(x.type)}${symChip(x.asset_symbol)}${x.pinned ? `<span class="kh-flag">${esc(t("pinned"))}</span>` : ""}${x.visibility === "private" ? `<span class="kh-flag">${esc(t("privTag"))}</span>` : ""}${x.hidden ? `<span class="kh-flag is-bad">${esc(t("hiddenTag"))}</span>` : ""}${x.locked ? `<span class="kh-flag">${esc(t("locked"))}</span>` : ""}${x.type === "question" ? `<span class="kh-st kh-st-${esc(x.status)}">${esc(L(...STATUS[x.status]))}</span>` : ""}</div>
      <h2 class="kh-ct"><a href="#p=${x.id}">${esc(x.title)}</a></h2>${x.excerpt ? `<p class="kh-ex">${esc(x.excerpt)}</p>` : ""}
      <div class="kh-foot"><span>${esc(t("by"))} <b class="${x.is_staff ? "is-staff" : ""}">${esc(x.author_name)}</b> · ${esc(when(x.created_at))}</span><span class="kh-cnt">${x.has_helpful ? `<em class="kh-ok" title="${esc(t("helpfulTag"))}">✓</em>` : ""}${esc(x.reply_count)} ${esc(t("replies"))} · ${esc(x.useful_count)} ${esc(t("useful"))}${x.bookmarked ? " · ⚑" : ""}${x.following ? " · ◉" : ""}</span></div></article>`;
  }
  function feedView() {
    const r = route();
    const tabs = `<div class="kh-tabs" role="tablist">${FILTERS.map(f => `<a role="tab" class="kh-tab${r.f === f[0] ? " is-on" : ""}" aria-selected="${r.f === f[0]}" href="${hashOf({ f: f[0], t: r.t, s: r.s })}">${esc(L(f[1], f[2]))}</a>`).join("")}</div>`;
    const searchF = `<form class="kh-search" data-search role="search"><input type="search" name="q" value="${esc(r.q)}" placeholder="${esc(t("search"))}" aria-label="${esc(t("search"))}"><button type="submit" class="fm-btn fm-btn-ghost">⌕</button></form>`;
    const asset = r.s ? `<section class="kh-asset"><div><p class="kh-k">ASSET</p><h2>${esc(fill(t("assetT"), { s: r.s }))}</h2><p class="kh-sub">${esc(fill(t("assetD"), { s: r.s }))}</p></div><button type="button" class="fm-btn ${side.syms.includes(r.s) ? "fm-btn-ghost" : "fm-btn-gold"}" data-fasset="${esc(r.s)}">${esc(side.syms.includes(r.s) ? t("unfollowA") : t("followA"))}</button><p class="kh-fine kh-noprice">${esc(t("noPrice"))}</p></section>` : "";
    const lessonNote = r.lesson ? `<p class="kh-note">${esc(fill(t("lessonLink"), { n: r.lesson }))} · <a href="learn.html#l=${r.lesson}">${esc(t("openLesson"))} →</a> · <a href="#new=academy&lesson=${r.lesson}">${esc(t("newBtn"))} +</a></p>` : "";
    const list = feed.items.length ? feed.items.map(card).join("") : feed.loading ? `<div class="kh-skel"></div><div class="kh-skel"></div><div class="kh-skel"></div>` : `<div class="kh-empty"><p>${esc(err || t("empty"))}</p>${err ? "" : `<a class="fm-btn fm-btn-gold" href="#new">${esc(t("emptyNew"))}</a>`}</div>`;
    return shell(head() + asset + lessonNote + searchF + tabs + `<div class="kh-feed" aria-busy="${feed.loading}">${list}</div>${feed.more ? `<button type="button" class="fm-btn fm-btn-ghost kh-more" data-more ${feed.loading ? "disabled" : ""}>${esc(feed.loading ? t("loading") : t("more"))}</button>` : ""}`, true);
  }

  /* ---------- soạn bài ---------- */
  const draftKey = ty => "kh_draft_" + ((session && session.user.id) || "") + "_" + ty;
  function composerView() {
    const r = route(), ty = TYPES[r.nw] ? r.nw : "";
    if (!ty) return shell(`<a class="kh-back" href="#">${esc(t("back"))}</a><h2 class="kh-h2">${esc(t("chooseT"))}</h2><p class="kh-sub">${esc(t("chooseD"))}</p><div class="kh-types">${Object.keys(TYPES).map(k => `<a class="kh-type" href="${hashOf({ new: k, lesson: r.lesson })}"><i aria-hidden="true">${TYPES[k].i}</i><b>${esc(L(TYPES[k].vi, TYPES[k].en))}</b><span>${esc(L(TYPES[k].dvi, TYPES[k].den))}</span></a>`).join("")}</div>`, false);
    const T0 = TYPES[ty]; let d = {}; try { d = JSON.parse(localStorage.getItem(draftKey(ty)) || "{}"); } catch (e) { d = {}; }
    const fv = k => esc((d.fields || {})[k] || ""), adv = !!d.adv;
    const fieldsHtml = T0.f.map((f, i) => `<label class="kh-fl${i > 0 ? " kh-adv" : ""}"${i > 0 && !adv ? " hidden" : ""}><span>${esc(L(f[1], f[2]))}</span><textarea name="f_${f[0]}" rows="${i === 0 ? 3 : 2}" maxlength="3000">${fv(f[0])}</textarea></label>`).join("");
    const assetHtml = T0.asset ? `<div class="kh-grid"><label class="kh-fl"><span>${esc(t("sym"))}</span><input name="asset_symbol" maxlength="20" value="${esc(d.asset_symbol || "")}" placeholder="FPT, VNM, BTC…" autocapitalize="characters"></label><label class="kh-fl"><span>${esc(t("cls"))}</span><select name="asset_class"><option value="">—</option>${Object.keys(ASSET_CLASS).map(k => `<option value="${k}"${d.asset_class === k ? " selected" : ""}>${esc(L(...ASSET_CLASS[k]))}</option>`).join("")}</select></label>
      <label class="kh-fl kh-adv"${adv ? "" : " hidden"}><span>${esc(t("mkt"))}</span><input name="market" maxlength="40" value="${esc(d.market || "")}"></label><label class="kh-fl kh-adv"${adv ? "" : " hidden"}><span>${esc(t("sector"))}</span><input name="sector" maxlength="60" value="${esc(d.sector || "")}"></label><label class="kh-fl kh-adv"${adv ? "" : " hidden"}><span>${esc(t("hz"))}</span><input name="horizon" maxlength="40" value="${esc(d.horizon || "")}"></label></div>` : "";
    const dd = d.disc || {};
    const discHtml = T0.disc ? `<fieldset class="kh-disc"><legend>${esc(t("discT"))}</legend><p class="kh-fine">${esc(t("discD"))}</p><label class="kh-fl"><span>${esc(t("discS"))}</span><select name="d_status"><option value="">—</option>${Object.keys(DISC.status).map(k => `<option value="${k}"${dd.status === k ? " selected" : ""}>${esc(L(...DISC.status[k]))}</option>`).join("")}</select></label>
      <div class="kh-dgrid">${DISC.fields.map(f => `<div class="kh-dfl"><label class="kh-fl"><span>${esc(L(f[1], f[2]))}</span><input name="d_${f[0]}" type="${f[3]}" ${f[3] === "number" ? 'step="any" min="0"' : 'maxlength="200"'} value="${esc(dd[f[0]] || "")}"></label><label class="kh-share"><input type="checkbox" name="s_${f[0]}"${(dd.shown || []).includes(f[0]) ? " checked" : ""}> ${esc(t("share"))}</label></div>`).join("")}</div></fieldset>` : "";
    const visHtml = T0.priv ? `<fieldset class="kh-vis"><legend>${esc(t("vis"))}</legend><label><input type="radio" name="visibility" value="private"${d.visibility !== "members" ? " checked" : ""}> ${esc(t("visP"))}</label><label><input type="radio" name="visibility" value="members"${d.visibility === "members" ? " checked" : ""}> ${esc(t("visM"))}</label></fieldset>` : "";
    return shell(`<a class="kh-back" href="#new">← ${esc(t("chooseT"))}</a><form class="kh-form" data-compose="${ty}"><div class="kh-fh">${typeChip(ty)}<label class="kh-advt"><input type="checkbox" name="adv"${adv ? " checked" : ""}> ${esc(t("adv"))}</label></div>
      ${r.lesson ? `<p class="kh-note">${esc(fill(t("lessonLink"), { n: r.lesson }))}</p><input type="hidden" name="lesson_id" value="${r.lesson}">` : ""}
      <label class="kh-fl"><span>${esc(t("fTitle"))}</span><input name="title" required minlength="3" maxlength="160" value="${esc(d.title || "")}"></label>
      ${assetHtml}${fieldsHtml}<label class="kh-fl"><span>${esc(t("fBody"))}</span><textarea name="body" rows="5" maxlength="20000" placeholder="${esc(t("fBodyPh"))}">${esc(d.body || "")}</textarea></label>
      <label class="kh-fl kh-adv"${adv ? "" : " hidden"}><span>${esc(t("tags"))}</span><input name="tags" maxlength="200" value="${esc(d.tags || "")}"></label>
      ${visHtml}${discHtml}<p class="kh-fine">${esc(t("disclaim"))}</p><p class="kh-fine">${esc(t("draft"))}</p><p class="kh-err" role="alert">${esc(err)}</p>
      <div class="kh-acts"><button type="submit" class="fm-btn fm-btn-gold"${busy ? " disabled" : ""}>${esc(busy ? t("saving") : t("publish"))}</button><a class="fm-btn fm-btn-ghost" href="#">${esc(t("cancel"))}</a></div></form>`, false);
  }
  function readForm(f) {
    const ty = f.dataset.compose, T0 = TYPES[ty], g = n => (f.elements[n] ? String(f.elements[n].value || "").trim() : "");
    const fields = {}; T0.f.forEach(x => { const v = g("f_" + x[0]); if (v) fields[x[0]] = v; });
    const d = { title: g("title"), body: g("body"), fields, asset_symbol: g("asset_symbol").toUpperCase(), asset_class: g("asset_class"), market: g("market"), sector: g("sector"), horizon: g("horizon"), tags: g("tags"), adv: !!(f.elements.adv && f.elements.adv.checked), visibility: f.elements.visibility ? (f.querySelector("[name=visibility]:checked") || {}).value || "private" : "members" };
    if (T0.disc) { d.disc = { status: g("d_status"), shown: DISC.fields.filter(x => f.elements["s_" + x[0]] && f.elements["s_" + x[0]].checked).map(x => x[0]) }; DISC.fields.forEach(x => { const v = g("d_" + x[0]); if (v) d.disc[x[0]] = v; }); }
    return d;
  }
  async function publish(f) {
    if (busy) return; const ty = f.dataset.compose, d = readForm(f);
    if (d.title.length < 3 || d.title.length > 160) { err = t("needTitle"); paint(); return; }
    busy = true; err = ""; paint();
    const row = { type: ty, title: d.title, body: d.body, fields: d.fields, asset_symbol: d.asset_symbol || null, asset_class: d.asset_class || null, market: d.market || null, sector: d.sector || null, horizon: d.horizon || null, visibility: d.visibility, tags: d.tags ? d.tags.split(",").map(x => x.trim()).filter(Boolean).slice(0, 8) : [], lesson_id: f.elements.lesson_id ? +f.elements.lesson_id.value || null : null };
    const r = await sb.from("kh_posts").insert(row).select("id").single();
    if (r.error) { busy = false; err = t("fail") + r.error.message; paint(); return; }
    if (d.disc && d.disc.status) {   // số liệu vị thế: bảng riêng, mặc định riêng tư
      const dr = { post_id: r.data.id, status: d.disc.status, shown: d.disc.shown };
      DISC.fields.forEach(x => { const v = d.disc[x[0]]; if (v != null && v !== "") dr[x[0]] = x[3] === "number" ? Number(v) : v; });
      const q = await sb.from("kh_disclosures").insert(dr); if (q.error) note = t("fail") + q.error.message;
    }
    busy = false; clearTimeout(dt); try { localStorage.removeItem(draftKey(ty)); } catch (e) { } feed.key = ""; go("#p=" + r.data.id); loadSide();
  }

  /* ---------- chi tiết bài ---------- */
  function postView() {
    if (!post) return shell(`<div class="kh-skel is-big"></div><div class="kh-skel"></div>`, true);
    if (post.gone) return shell(`<a class="kh-back" href="#">${esc(t("back"))}</a><div class="kh-empty"><p>${esc(t("empty"))}</p></div>`, true);
    const p = post, me = session.user.id, mine = p.user_id === me, T0 = TYPES[p.type] || { f: [] };
    const fieldsHtml = T0.f.filter(f => p.fields && p.fields[f[0]]).map(f => `<section class="kh-sec"><h3>${esc(L(f[1], f[2]))}</h3>${rich(p.fields[f[0]])}</section>`).join("");
    const assetRow = [p.asset_class && L(...ASSET_CLASS[p.asset_class]), p.market, p.sector, p.horizon].filter(Boolean).map(esc).join(" · ");
    let discHtml = "";
    if (disc) {
      const rows = DISC.fields.filter(f => disc[f[0]] != null && disc[f[0]] !== "").map(f => `<li><span>${esc(L(f[1], f[2]))}</span><b>${esc(disc[f[0]])}${f[0] === "allocation_pct" ? "%" : ""}</b>${disc.mine && !(disc.shown || []).includes(f[0]) ? `<em class="kh-priv">🔒 ${esc(t("discPriv"))}</em>` : ""}</li>`).join("");
      discHtml = `<section class="kh-discv"><h3>${esc(t("discT").replace(/ \(.*\)/, ""))} · <span class="kh-flag">${esc(L(...(DISC.status[disc.status] || ["", ""])))}</span></h3>${rows ? `<ul>${rows}</ul>` : ""}<p class="kh-fine">${esc(t("discSelf"))}. ${esc(t("disclaim"))}</p></section>`;
    }
    const upsHtml = (p.type === "position" || p.type === "journal" || p.type === "analysis" || updates.length || mine) ? `<section class="kh-ups"><h3>${esc(t("upT"))}</h3>${updates.length ? `<ol class="kh-tl">${updates.map(u => `<li><time>${esc(when(u.created_at))}</time><span class="kh-flag">${esc(L(...(UPK[u.kind] || UPK.note)))}</span>${rich(u.body)}</li>`).join("")}</ol>` : `<p class="kh-fine">${esc(t("upNone"))}</p>`}
      ${mine && !p.locked ? `<form class="kh-upf" data-upd><label class="kh-fl"><span>${esc(t("upKind"))}</span><select name="kind">${Object.keys(UPK).map(k => `<option value="${k}">${esc(L(...UPK[k]))}</option>`).join("")}</select></label><textarea name="body" rows="2" maxlength="5000" required></textarea><button class="fm-btn fm-btn-ghost" type="submit">${esc(t("upAdd"))}</button><p class="kh-fine">${esc(t("upD"))}</p></form>` : ""}</section>` : "";
    const actions = `<div class="kh-actions">${!mine ? `<button type="button" class="kh-act${p._voted ? " is-on" : ""}" data-vote="post">▲ ${esc(t("vote"))} · ${esc(p.useful_count)}</button>` : `<span class="kh-act is-static">▲ ${esc(p.useful_count)}</span>`}
      <button type="button" class="kh-act${p._saved ? " is-on" : ""}" data-save>⚑ ${esc(p._saved ? t("savedB") : t("save"))}</button>${p.visibility !== "private" ? `<button type="button" class="kh-act${p._follow ? " is-on" : ""}" data-follow>◉ ${esc(p._follow ? t("following") : t("follow"))}</button>` : ""}
      ${!mine ? `<button type="button" class="kh-act" data-report="post">⚐ ${esc(t("report"))}</button>` : ""}${mine ? `<button type="button" class="kh-act" data-edit>✎ ${esc(t("edit"))}</button>` : ""}${mine || isAdm ? `<button type="button" class="kh-act is-bad" data-delpost>${esc(confirmDel === -1 ? t("confirmDel") : t("del"))}</button>` : ""}
      ${mine && p.type === "question" ? `<label class="kh-stsel">${esc(t("status"))} <select data-status>${Object.keys(STATUS).map(k => `<option value="${k}"${p.status === k ? " selected" : ""}>${esc(L(...STATUS[k]))}</option>`).join("")}</select></label>` : ""}
      ${isAdm ? `<span class="kh-modb">${[[p.hidden ? "unhide" : "hide", p.hidden ? t("unhide") : t("hide")], [p.locked ? "unlock" : "lock", p.locked ? t("unlock") : t("lockP")], [p.pinned ? "unpin" : "pin", p.pinned ? t("unpin") : t("pin")], ["archive", t("archive")]].map(a => `<button type="button" class="kh-act" data-mod="${a[0]}">${esc(a[1])}</button>`).join("")}</span>` : ""}</div>`;
    const reportBox = reportFor && reportFor.kind === "post" ? reportForm() : "";
    const editBox = editing ? `<form class="kh-form" data-editpost><label class="kh-fl"><span>${esc(t("fTitle"))}</span><input name="title" maxlength="160" value="${esc(p.title)}"></label><label class="kh-fl"><span>${esc(t("fBody"))}</span><textarea name="body" rows="6" maxlength="20000">${esc(p.body)}</textarea></label><div class="kh-acts"><button class="fm-btn fm-btn-gold" type="submit">${esc(t("saveEdit"))}</button><button class="fm-btn fm-btn-ghost" type="button" data-canceledit>${esc(t("cancel"))}</button></div></form>` : "";
    const byParent = {}; replies.forEach(x => { (byParent[x.parent_id || 0] = byParent[x.parent_id || 0] || []).push(x); });
    const repOne = (x, nested) => `<li class="kh-rep-i kh-rk-${esc(x.kind)}${x.helpful ? " is-helpful" : ""}${x.hidden ? " is-hidden" : ""}" id="r${x.id}"><div class="kh-rh"><b class="${x.is_staff ? "is-staff" : ""}">${esc(x.author_name)}</b>${x.kind !== "reply" ? `<span class="kh-rk">${esc(L(...RK[x.kind]))}</span>` : ""}${x.helpful ? `<span class="kh-hb" title="${esc(t("helpfulNote"))}">✓ ${esc(t("helpfulB"))}</span>` : ""}${x.hidden ? `<span class="kh-flag is-bad">${esc(t("hiddenTag"))}</span>` : ""}<time>${esc(when(x.created_at))}</time></div>
      <div class="kh-rb">${rich(x.body)}${x.source_url ? `<p class="kh-srcl">↗ <a href="${esc(x.source_url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(x.source_url)}</a></p>` : ""}</div>
      <div class="kh-ra">${x.user_id !== me ? `<button type="button" class="kh-act${x._voted ? " is-on" : ""}" data-vote="${x.id}">▲ ${esc(x.useful_count)}</button>` : `<span class="kh-act is-static">▲ ${esc(x.useful_count)}</span>`}${!nested && !p.locked ? `<button type="button" class="kh-act" data-replyto="${x.id}">↩ ${esc(t("replyTo"))}</button>` : ""}${mine && x.user_id !== me ? `<button type="button" class="kh-act${x.helpful ? " is-on" : ""}" data-helpful="${x.id}">✓ ${esc(x.helpful ? t("unmarkH") : t("markH"))}</button>` : ""}${x.user_id !== me ? `<button type="button" class="kh-act" data-report="${x.id}">⚐</button>` : ""}${x.user_id === me || isAdm ? `<button type="button" class="kh-act is-bad" data-delrep="${x.id}">${esc(confirmDel === x.id ? t("confirmDel") : t("del"))}</button>` : ""}${isAdm ? `<button type="button" class="kh-act" data-modrep="${x.hidden ? "unhide_reply" : "hide_reply"}" data-id="${x.id}">${esc(x.hidden ? t("unhide") : t("hide"))}</button>` : ""}</div>
      ${reportFor && reportFor.kind === x.id ? reportForm() : ""}${replyTo === x.id ? replyForm(x.id) : ""}
      ${!nested && byParent[x.id] ? `<ol class="kh-reps is-nested">${byParent[x.id].map(y => repOne(y, true)).join("")}</ol>` : ""}</li>`;
    const repsHtml = `<section class="kh-thread"><h3>${esc(t("repT"))} · ${esc(replies.length)}</h3>${(byParent[0] || []).length ? `<ol class="kh-reps">${byParent[0].map(x => repOne(x, false)).join("")}</ol>` : `<p class="kh-fine">${esc(t("repNone"))}</p>`}${p.locked ? `<p class="kh-note">${esc(t("lockedNote"))}</p>` : p.visibility === "private" && !mine ? "" : replyTo ? "" : replyForm(null)}</section>`;
    return shell(`<a class="kh-back" href="#">${esc(t("back"))}</a><article class="kh-post"><div class="kh-meta">${typeChip(p.type)}${symChip(p.asset_symbol)}${p.visibility === "private" ? `<span class="kh-flag">${esc(t("privTag"))}</span>` : ""}${p.hidden ? `<span class="kh-flag is-bad">${esc(t("hiddenTag"))}</span>` : ""}${p.locked ? `<span class="kh-flag">${esc(t("locked"))}</span>` : ""}${p.type === "question" ? `<span class="kh-st kh-st-${esc(p.status)}">${esc(L(...STATUS[p.status]))}</span>` : ""}${(p.tags || []).map(x => `<a class="kh-tag" href="#q=${encodeURIComponent(x)}">#${esc(x)}</a>`).join("")}</div>
      <h1 class="kh-pt">${esc(p.title)}</h1><p class="kh-by">${esc(t("by"))} <b class="${p.is_staff ? "is-staff" : ""}">${esc(p.author_name)}</b> · ${esc(when(p.created_at))}${p.updated_at && new Date(p.updated_at) - new Date(p.created_at) > 60000 ? " · ✎" : ""}${assetRow ? " · " + assetRow : ""}</p>
      ${p.lesson_id ? `<p class="kh-note">${esc(t("lesson"))}: <a href="learn.html#l=${esc(p.lesson_id)}">${esc(fill(t("lessonLink"), { n: p.lesson_id }))} →</a></p>` : ""}
      ${editBox || `<div class="kh-body">${rich(p.body)}</div>${fieldsHtml}`}${discHtml}
      ${["question", "academy", "experience"].includes(p.type) ? "" : `<p class="kh-disclaim">${esc(t("disclaim"))}</p>`}${note ? `<p class="kh-note" role="status">${esc(note)}</p>` : ""}${actions}${reportBox}</article>${upsHtml}${repsHtml}`, true);
  }
  function replyForm(parent) {
    return `<form class="kh-rf" data-reply="${parent || ""}"><div class="kh-rfh"><label class="kh-fl"><span>${esc(t("repKind"))}</span><select name="kind">${Object.keys(RK).map(k => `<option value="${k}">${esc(L(...RK[k]))}</option>`).join("")}</select></label></div><textarea name="body" rows="3" maxlength="8000" required placeholder="${esc(t("repPh"))}"></textarea><input name="source_url" type="url" maxlength="400" placeholder="${esc(t("src"))}" pattern="https://.+"><p class="kh-err" role="alert">${esc(err)}</p><div class="kh-acts"><button type="submit" class="fm-btn fm-btn-gold"${busy ? " disabled" : ""}>${esc(t("send"))}</button>${parent ? `<button type="button" class="fm-btn fm-btn-ghost" data-cancelreply>${esc(t("cancel"))}</button>` : ""}</div></form>`;
  }
  function reportForm() {
    return `<form class="kh-rpf" data-reportf><label class="kh-fl"><span>${esc(t("why"))}</span><select name="reason">${Object.keys(REASONS).map(k => `<option value="${k}">${esc(L(...REASONS[k]))}</option>`).join("")}</select></label><input name="note" maxlength="500" placeholder="${esc(t("note"))}"><div class="kh-acts"><button class="fm-btn fm-btn-gold" type="submit">${esc(t("report"))}</button><button class="fm-btn fm-btn-ghost" type="button" data-cancelreport>${esc(t("cancel"))}</button></div></form>`;
  }
  function modView() {
    if (!modData) return shell(`<div class="kh-skel"></div>`, true);
    return shell(`<a class="kh-back" href="#">${esc(t("back"))}</a><h2 class="kh-h2">${esc(t("modT"))}</h2>${modData.reports.length ? `<ul class="kh-modl">${modData.reports.map(x => `<li><span class="kh-flag is-bad">${esc(L(...(REASONS[x.reason] || REASONS.other)))}</span> <a href="#p=${x.post_id || ""}">${x.post_id ? "#" + esc(x.post_id) : ""}${x.reply_id ? " · reply " + esc(x.reply_id) : ""}</a> <em>${esc(x.note)}</em> <time>${esc(when(x.created_at))}</time><span class="kh-acts"><button class="kh-act" data-rep="resolve_report" data-id="${x.id}">${esc(t("resolve"))}</button><button class="kh-act" data-rep="dismiss_report" data-id="${x.id}">${esc(t("dismiss"))}</button></span></li>`).join("")}</ul>` : `<p class="kh-fine">${esc(t("modNone"))}</p>`}
      <h2 class="kh-h2">${esc(t("modLog"))}</h2><ul class="kh-modl">${modData.log.map(x => `<li><b>${esc(x.action)}</b> ${x.post_id ? `<a href="#p=${x.post_id}">#${esc(x.post_id)}</a>` : ""}${x.reply_id ? " · reply " + esc(x.reply_id) : ""} <time>${esc(when(x.created_at))}</time></li>`).join("")}</ul>`, true);
  }
  function paint() {
    const doLogin = `<button type="button" class="fm-btn fm-btn-gold" data-login>${esc(t("signIn"))}</button>`;
    if (state === "loading") { root.innerHTML = `<div class="kh-skel is-big"></div>`; return; }
    if (state === "err") { root.innerHTML = `<div class="kh-gate"><p>${esc(t("err"))}</p></div>`; return; }
    if (state === "guest") { root.innerHTML = `<div class="kh-gate"><h1 class="kh-title">${esc(t("title"))}</h1><p class="kh-sub">${esc(t("signD"))}</p>${doLogin}</div>`; return; }
    if (state === "locked") { root.innerHTML = `<div class="kh-gate"><h1 class="kh-title">${esc(t("title"))}</h1><p class="kh-sub"><b>${esc(t("lock"))}</b> ${esc(t("lockD"))}</p><a class="fm-btn fm-btn-gold" href="learn.html#t=unlock">${esc(t("lockB"))}</a></div>`; return; }
    if (missing) { root.innerHTML = `<div class="kh-gate"><h1 class="kh-title">${esc(t("title"))}</h1><p class="kh-sub">${esc(t("setup"))}</p><a class="fm-btn fm-btn-ghost" href="forum.html">Supreme Lounge →</a></div>`; return; }
    const r = route(), keep = document.activeElement && root.contains(document.activeElement) && document.activeElement.name ? document.activeElement.name : null;
    root.innerHTML = r.p ? postView() : r.mod ? modView() : r.nw !== null ? composerView() : feedView();
    if (keep && r.nw !== null) { const el = root.querySelector(`[name="${keep}"]`); if (el) el.focus(); }
  }

  /* ---------- thao tác ---------- */
  async function act(promise, after) { const r = await promise; if (r && r.error) { note = t("fail") + r.error.message; paint(); return false; } if (after) await after(); return true; }
  root.addEventListener("click", async e => {
    const el = e.target.closest("button,[data-new]"); if (!el) return;
    const d = el.dataset, id = post && post.id;
    if ("login" in d) { try { sessionStorage.setItem("wc_after", "community.html"); } catch (x) { } sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.WC && WC.loginReturn ? WC.loginReturn("supreme") : location.href.split("#")[0] } }); }
    else if ("more" in d) loadFeed(false);
    else if ("fasset" in d) { const s = d.fasset, on = side.syms.includes(s); await act(on ? sb.from("kh_follow_assets").delete().eq("symbol", s) : sb.from("kh_follow_assets").insert({ symbol: s }), loadSide); }
    else if (d.vote) {
      if (d.vote === "post") await act(post._voted ? sb.from("kh_votes").delete().eq("post_id", id) : sb.from("kh_votes").insert({ post_id: id }), () => loadPost(id));
      else { const rid = +d.vote, x = replies.find(y => y.id === rid); await act(x && x._voted ? sb.from("kh_votes").delete().eq("reply_id", rid) : sb.from("kh_votes").insert({ reply_id: rid }), () => loadPost(id)); }
    }
    else if ("save" in d) await act(post._saved ? sb.from("kh_bookmarks").delete().eq("post_id", id) : sb.from("kh_bookmarks").insert({ post_id: id }), () => loadPost(id));
    else if ("follow" in d) await act(post._follow ? sb.from("kh_follows").delete().eq("post_id", id) : sb.from("kh_follows").insert({ post_id: id }), () => loadPost(id));
    else if (d.report) { reportFor = { kind: d.report === "post" ? "post" : +d.report }; paint(); }
    else if ("cancelreport" in d) { reportFor = null; paint(); }
    else if (d.replyto) { replyTo = +d.replyto; err = ""; paint(); }
    else if ("cancelreply" in d) { replyTo = null; paint(); }
    else if (d.helpful) { const x = replies.find(y => y.id === +d.helpful); const r = await sb.rpc("kh_mark_helpful", { p_reply: +d.helpful, p_on: !(x && x.helpful) }); if (r.error || r.data !== "ok") { note = t("fail") + ((r.error && r.error.message) || r.data); paint(); } else loadPost(id); }
    else if ("edit" in d) { editing = true; paint(); }
    else if ("canceledit" in d) { editing = false; paint(); }
    else if ("delpost" in d) { if (confirmDel !== -1) { confirmDel = -1; paint(); return; } if (await act(sb.from("kh_posts").delete().eq("id", id))) { feed.key = ""; go("#"); loadSide(); } }
    else if (d.delrep) { const rid = +d.delrep; if (confirmDel !== rid) { confirmDel = rid; paint(); return; } confirmDel = 0; await act(sb.from("kh_replies").delete().eq("id", rid), () => loadPost(id)); }
    else if (d.mod) { const r = await sb.rpc("kh_moderate", { p_action: d.mod, p_post: id }); if (r.error || r.data !== "ok") { note = t("fail") + ((r.error && r.error.message) || r.data); paint(); } else loadPost(id); }
    else if (d.modrep) { const r = await sb.rpc("kh_moderate", { p_action: d.modrep, p_reply: +d.id }); if (!r.error && r.data === "ok") loadPost(id); }
    else if (d.rep) { const r = await sb.rpc("kh_moderate", { p_action: d.rep, p_report: +d.id }); if (!r.error && r.data === "ok") loadMod(); }
  });
  root.addEventListener("change", async e => {
    const s = e.target.closest("[data-status]"); if (s && post) { await act(sb.from("kh_posts").update({ status: s.value }).eq("id", post.id), () => loadPost(post.id)); return; }
    const a = e.target.closest("[name=adv]"); if (a) { root.querySelectorAll(".kh-adv").forEach(x => { x.hidden = !a.checked; }); saveDraft(a.form); }
  });
  let dt = 0; const saveDraft = f => { if (!f || !f.dataset.compose) return; clearTimeout(dt); dt = setTimeout(() => { if (!f.isConnected) return; try { localStorage.setItem(draftKey(f.dataset.compose), JSON.stringify(readForm(f))); } catch (x) { } }, 400); };
  root.addEventListener("input", e => { const f = e.target.closest("form[data-compose]"); if (f) saveDraft(f); });
  root.addEventListener("submit", async e => {
    const f = e.target; e.preventDefault();
    if (f.matches("[data-search]")) { const r = route(); go(hashOf({ q: f.elements.q.value.trim(), t: r.t, s: r.s })); }
    else if (f.matches("[data-compose]")) publish(f);
    else if (f.matches("[data-reply]")) {
      if (busy) return; const body = f.elements.body.value.trim(), src = f.elements.source_url.value.trim(); if (!body) return;
      busy = true; err = ""; const r = await sb.from("kh_replies").insert({ post_id: post.id, parent_id: f.dataset.reply ? +f.dataset.reply : null, kind: f.elements.kind.value, body, source_url: src || null }); busy = false;
      if (r.error) { err = t("fail") + r.error.message; paint(); return; } replyTo = null; loadPost(post.id);
    }
    else if (f.matches("[data-upd]")) { const body = f.elements.body.value.trim(); if (body) await act(sb.from("kh_updates").insert({ post_id: post.id, kind: f.elements.kind.value, body }), () => loadPost(post.id)); }
    else if (f.matches("[data-editpost]")) { const title = f.elements.title.value.trim(); if (title.length < 3) { note = t("needTitle"); paint(); return; } await act(sb.from("kh_posts").update({ title, body: f.elements.body.value.trim() }).eq("id", post.id), () => loadPost(post.id)); }
    else if (f.matches("[data-reportf]")) {
      const row = { reason: f.elements.reason.value, note: f.elements.note.value.trim() }; if (reportFor.kind === "post") row.post_id = post.id; else { row.reply_id = reportFor.kind; row.post_id = post.id; }
      const r = await sb.from("kh_reports").insert(row); reportFor = null; note = r.error ? (r.error.code === "23505" ? t("reported") : t("fail") + r.error.message) : t("reported"); paint();
    }
  });
  window.addEventListener("hashchange", () => onRoute());
  new MutationObserver(() => paint()).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  boot().catch(() => { state = "err"; paint(); });
})();
