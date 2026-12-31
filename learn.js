/* Supreme: KHU THÀNH VIÊN. Website KHÔNG còn lưu hay phát video: học viên xem video qua link riêng tư do ADMIN đặt (supreme_settings.video_url).
   Khách và người chưa có Supreme chỉ thấy cổng đăng ký Supreme. Trang này hiển thị: link video riêng tư, EXP và cấp, cộng đồng, thư viện Academy, quyền lợi.
   Nội dung luôn thoát ký tự HTML. EXP lấy từ hoạt động Supreme Lounge (máy chủ tính). */
(function () {
  "use strict";
  const AUTH = { url: "https://qgmobyxanpfoclgpfwvm.supabase.co", anonKey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" };
  const $ = (s, r = document) => r.querySelector(s);
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const root = $("#lnRoot"); if (!root) return;
  const host = document.createElement("div"); document.body.appendChild(host);   // hộp lên cấp nằm ngoài vùng trang để phủ kín màn hình
  const RANKS = [0, 100, 300, 600, 1000, 1600, 2500, 4000, 8000];   // EXP cần để đạt cấp 1..9 (cấp 9 Huyền thoại rất khó)
  const T = {
    vi: {
      title: "Khu thành viên Supreme", sub: "Video riêng tư, cộng đồng và quyền lợi dành cho học viên Supreme đã đăng ký.", back: "← Về Supreme Lounge", loading: "Đang tải…", err: "Không tải được lớp học. Vui lòng tải lại trang.",
      tLearn: "Video riêng tư", tExp: "Cấp & EXP", tComm: "Cộng đồng", sbHome: "Trang chủ", sbCont: "Học tiếp", sbCm: "CỘNG ĐỒNG", sbForum: "Supreme Lounge", sbChat: "Nhóm chat", sbLib: "Thư viện Academy", sbComp: "THI ĐUA", sbAcad: "Academy", sbUp: "Nâng cấp SUPREME", sbMem: "SUPREME", sbFree: "MIỄN PHÍ", sbBrand: "KHU THÀNH VIÊN",
      signIn: "Đăng nhập bằng Google", out: "Đăng xuất", join: "Mở khóa Supreme", plans: "Xem các gói Supreme",
      gm: "Chào buổi sáng", gn: "Chào buổi trưa", ga: "Chào buổi chiều", ge: "Chào buổi tối", guest: "bạn", 
      
      mExp: "EXP CỦA TÔI", mExpD: "Bài học + đóng góp Lounge", libNone: "Tài liệu thành viên đang được cập nhật. Khi ADMIN đăng tài liệu thật, chúng sẽ hiện ở đây.", 
      free: "Miễn phí", pro: "SUPREME", adm: "Quản lý bài học",
      gotExp: "+{n} EXP",
      upT: "Mở khoá trọn lộ trình", 
      lkT: "Bài này dành cho thành viên Supreme", 
      ck: "Bắt đầu hành trình", ck1: "Đăng nhập tài khoản", ck4: "Ghé khu thảo luận", ck5: "Mở khóa Supreme", ck6: "Vào nhóm chat Supreme", ckOf: "{a}/{b} bước",
      xT: "Cấp & EXP", xRank: "CẤP {n}", xTo: "Còn {n} EXP để lên cấp {m}", xMax: "Bạn đã đạt cấp cao nhất", xTotal: "Tổng EXP", xLad: "Các cấp", xNote: "EXP đến từ bài học bạn hoàn thành và tương tác trong Supreme Lounge: mở chủ đề +15, trả lời +5, được người khác trả lời +3 (tối đa 60 EXP mỗi ngày từ Lounge). Cấp 9 Huyền thoại cần 8.000 EXP, dành cho người bền bỉ nhất.",
      ranks: ["Người mới", "Học việc", "Người quan sát", "Có kỷ luật", "Săn giá trị", "Chiến lược gia", "Bậc thầy dòng tiền", "Đại sư", "Huyền thoại"],
      luT: "LÊN CẤP!", luD: "Bạn đã đạt cấp {n}: {name}", luB: "Tiếp tục học",
      cT: "Cộng đồng Supreme", cD: "Nơi trao đổi, đặt câu hỏi và học cùng các thành viên khác. Không có tín hiệu mua bán, chỉ chia sẻ tư duy và kỷ luật.",
      cForum: "Supreme Lounge", cForumD: "Đăng bài, hỏi đáp và đọc thông báo từ đội ngũ ADMIN trong Supreme Lounge.", cForumB: "Vào thảo luận",
      cChat: "Nhóm chat Supreme", cChatD: "Trò chuyện nhanh với các thành viên khác trong nhóm riêng.", cChatB: "Mở nhóm chat", cChatNone: "Quản trị viên chưa cập nhật link nhóm chat.", chT: "Phòng chat Supreme", chD: "Trò chuyện trực tiếp với thành viên Supreme ngay trong lớp học. Tin nhắn mới hiện ngay không cần tải lại trang.", chPh: "Nhập tin nhắn… (Enter để gửi, Shift+Enter xuống dòng)", chSend: "Gửi", chEmpty: "Chưa có tin nhắn nào. Hãy là người mở lời.", chErr: "Không tải được phòng chat. Thử lại sau.", chLoad: "Đang tải tin nhắn…", chDel: "Xóa tin nhắn", chExt: "Nhóm chat bên ngoài", chRule: "Không chia sẻ tín hiệu mua bán, không quảng cáo, tôn trọng mọi người. ADMIN có thể xóa tin vi phạm.", chFail: "Chưa gửi được: ", sbLearnH: "HỌC TẬP", sbKh: "Bảng tin cộng đồng", khD: "Hỏi đáp đầu tư, phân tích doanh nghiệp, review vị thế và phản biện có cấu trúc.", khB: "Vào bảng tin", sbJournal: "Nhật ký đầu tư", sbMemH: "HỘI VIÊN", sbGrowH: "PHÁT TRIỂN", sbBen: "Quyền lợi của tôi", sbPart: "Chương trình đối tác", sbJn: "Nhật ký giao dịch", bT: "Quyền lợi của tôi", bD: "Mọi gói và tài liệu bạn đang sở hữu, thời hạn và nơi sử dụng. Dữ liệu lấy trực tiếp từ hồ sơ mua hàng của bạn.", bLoad: "Đang tải quyền lợi…", bErr: "Không tải được quyền lợi. Thử lại sau.", bNone: "Bạn chưa có gói nào. Xem các gói Supreme và Academy để bắt đầu.", bSee: "Xem các gói", bActive: "Đang hiệu lực", bExp: "Đã hết hạn", bLife: "Trọn đời", bUntil: "Đến {d} · còn {n} ngày", bEnded: "Hết hạn ngày {d}", bUse: "Sử dụng", bRenew: "Gia hạn", bSoon: "Sắp hết hạn", bInc: "Bao gồm", bSup: ["Link video riêng tư của ADMIN", "Supreme Lounge và thông báo ADMIN", "Phòng chat Supreme", "Thư viện Academy đi kèm"], bAca: ["Thư viện tài liệu Academy theo hạng gói", "Trình đọc an toàn trên mọi thiết bị"], bDoc: "Tài liệu mua lẻ", bTier: { m3: "Gói 3 tháng", m6: "Gói 6 tháng", y1: "Gói 1 năm" }, bPartT: "Chương trình đối tác", bPart: { none: "Giới thiệu WISTONE và nhận hoa hồng theo chính sách công khai.", pending: "Hồ sơ đang chờ duyệt.", approved: "Bạn là đối tác đang hoạt động.", suspended: "Tài khoản đối tác đang tạm dừng.", rejected: "Hồ sơ chưa được duyệt." }, bPartGo: { none: "Đăng ký làm đối tác", other: "Mở trang đối tác" }, bSign: "Đăng nhập để xem quyền lợi của bạn.",
      risk: "Nội dung chỉ mang tính giáo dục và chia sẻ quan điểm của đội ngũ, không phải lời khuyên hay khuyến nghị mua bán, và không cam kết lợi nhuận. Link video riêng tư chỉ dành cho học viên, không sao chép hay chia sẻ ra ngoài.",
      
      meT: "Thi đua của tôi", meD: "Tích lũy EXP từ hoạt động trong Supreme Lounge để lên cấp. Thành viên Supreme có link video riêng tư và vào cộng đồng.", meGo: "Xem Cấp & EXP",
      annT: "Kênh thông báo", annAll: "Xem tất cả", annNone: "Chưa có thông báo nào. Bài mới sẽ hiện ở đây.", annLock: "Thông báo từ đội ngũ ADMIN chỉ dành cho thành viên Supreme.",
      upK: "SUPREME", upL: ["Link video riêng tư do ADMIN gửi", "Supreme Lounge: thông báo và thảo luận", "Nhóm chat riêng của thành viên", "EXP, cấp và thi đua cùng cộng đồng"], upFrom: "Chỉ từ", upY: "/năm",
      smpTag: "MẪU", prof: "Sửa hồ sơ cá nhân", jGo: "Xem các gói", close: "Đóng",
      libT: "Thư viện Academy", libD: "Tài liệu đầu tư của Academy: cẩm nang miễn phí cho mọi người và tài liệu chuyên sâu cho thành viên.", libFree: "Cẩm nang miễn phí", libFreeD: "Đọc ngay, không cần gói.", libMem: "Tài liệu thành viên Academy", libMemD: "Đọc trong trình xem bảo mật của Academy. Thành viên có gói mở được toàn bộ kho.", libRead: "Đọc", libOpen: "Đọc trong Academy", libLock: "Mở khóa trong Academy", libSmp: "Tài liệu MẪU để xem trước giao diện, chưa phải nội dung thật.", libPages: "trang", libOwn: "ĐÃ MỞ", libGo: "Xem các gói Academy",
      sbSite: "Về trang WISTONE", sbLang: "English", 
      ytK: "VIDEO HỌC NHÓM", ytT: "Video học nhóm", ytD: "Bản ghi các buổi học nhóm Supreme, xem riêng tư trên YouTube. Website không phát video; hãy đăng nhập YouTube bằng đúng Gmail đã đăng ký.",
      ytOkT: "Đã được cấp quyền xem", ytOkD: "Email {e} đã được ADMIN thêm vào danh sách người xem trên YouTube. Bấm \"Mở trên YouTube\" và đăng nhập YouTube bằng đúng Gmail này.",
      ytNoT: "ADMIN chưa thêm email Gmail của bạn vào YouTube", ytNoD: "Email đăng nhập của bạn là {e}. Hãy nhắn ADMIN trong cộng đồng Supreme (nhóm chat hoặc Supreme Lounge) kèm Gmail bạn muốn xem video, ADMIN sẽ thêm trong YouTube Studio. Nếu bạn dùng Gmail khác để xem, hãy báo kèm email đó.",
      ytAdmT: "Bạn đang xem với tư cách ADMIN", ytAdmD: "Tài khoản ADMIN luôn thấy danh sách video. Quyền xem thật trên YouTube vẫn do danh sách người xem trong YouTube Studio quyết định.", ytGo: "Mở trên YouTube (riêng tư)", ytNone: "Chưa có video nào được đăng. Khi có buổi học mới, video sẽ hiện ở đây.", ytSes: "Buổi học {d}", ytFine: "Link mở ở tab mới trên YouTube. Chỉ người có tên trong danh sách ADMIN mới xem được; vui lòng không chia sẻ link.",
      pvK: "VIDEO RIÊNG TƯ",
      pvT: "Video riêng tư dành cho học viên",
      pvD: "Video không còn được lưu trữ hay phát trên website. Học viên Supreme xem video qua link riêng tư do ADMIN cung cấp. Vui lòng không chia sẻ link ra ngoài.",
      pvB: "Mở video riêng tư",
      pvN: "Link mở ở tab mới. Chỉ dành cho học viên Supreme, không chia sẻ.",
      pvNone: "ADMIN sẽ gửi link xem riêng tư qua email bạn đã đăng ký; nếu chưa nhận được, hãy nhắn ADMIN trong cộng đồng.",
      gT: "Khu thành viên dành cho học viên Supreme",
      gD: "Đăng ký Supreme để nhận link video riêng tư, vào cộng đồng, nhận EXP và các quyền lợi khác. Video không phát trên website.",
    },
    en: {
      title: "Supreme member area", sub: "Private videos, community and benefits for enrolled Supreme students.", back: "← Back to Supreme Lounge", loading: "Loading…", err: "Could not load the classroom. Please reload.",
      tLearn: "Private videos", tExp: "Rank & EXP", tComm: "Community", sbHome: "Home", sbCont: "Continue", sbCm: "COMMUNITY", sbForum: "Supreme Lounge", sbChat: "Group chat", sbLib: "Academy library", sbComp: "COMPETE", sbAcad: "Academy", sbUp: "Upgrade to SUPREME", sbMem: "SUPREME", sbFree: "FREE", sbBrand: "MEMBER AREA",
      signIn: "Sign in with Google", out: "Sign out", join: "Unlock Supreme", plans: "See the Supreme plans",
      gm: "Good morning", gn: "Good day", ga: "Good afternoon", ge: "Good evening", guest: "there", 
      
      mExp: "MY EXP", mExpD: "Lessons + Lounge contributions", libNone: "Member documents are being updated. Real documents posted by ADMIN will appear here.", 
      free: "Free", pro: "SUPREME", adm: "Manage lessons",
      gotExp: "+{n} EXP",
      upT: "Unlock the full path", 
      lkT: "This lesson is for Supreme members", 
      ck: "Start your journey", ck1: "Sign in", ck4: "Visit the discussion", ck5: "Unlock Supreme", ck6: "Join the Supreme chat", ckOf: "{a}/{b} steps",
      xT: "Rank & EXP", xRank: "RANK {n}", xTo: "{n} EXP to rank {m}", xMax: "You have reached the top rank", xTotal: "Total EXP", xLad: "Ranks", xNote: "EXP comes from lessons you complete and from Supreme Lounge activity: new topic +15, reply +5, receiving a reply +3 (up to 60 EXP a day from the Lounge). Rank 9 Legend needs 8,000 EXP and is for the most consistent members.",
      ranks: ["Newcomer", "Apprentice", "Observer", "Disciplined", "Value hunter", "Strategist", "Cash-flow master", "Grandmaster", "Legend"],
      luT: "LEVEL UP!", luD: "You reached rank {n}: {name}", luB: "Keep learning",
      cT: "The Supreme community", cD: "A place to discuss, ask questions and learn with other members. No trade signals, only thinking and discipline.",
      cForum: "Supreme Lounge", cForumD: "Post, ask questions and read announcements from the ADMIN team in the Supreme Lounge.", cForumB: "Open discussion",
      cChat: "Supreme group chat", cChatD: "Quick conversation with other members in a private group.", cChatB: "Open group chat", cChatNone: "The admin has not set the chat link yet.", chT: "Supreme chat room", chD: "Talk with Supreme members right inside the classroom. New messages appear instantly, no reload needed.", chPh: "Type a message… (Enter to send, Shift+Enter for a new line)", chSend: "Send", chEmpty: "No messages yet. Start the conversation.", chErr: "Could not load the chat room. Please try again later.", chLoad: "Loading messages…", chDel: "Delete message", chExt: "External group chat", chRule: "No trading signals, no advertising, be respectful. ADMIN may remove messages that break the rules.", chFail: "Not sent: ", sbLearnH: "LEARNING", sbKh: "Community feed", khD: "Investing Q&A, company research, position reviews and structured debate.", khB: "Open the feed", sbJournal: "Investment journal", sbMemH: "MEMBERSHIP", sbGrowH: "GROWTH", sbBen: "My benefits", sbPart: "Partner program", sbJn: "Trading journal", bT: "My benefits", bD: "Every plan and document you own, how long it lasts and where to use it. Read live from your purchase records.", bLoad: "Loading your benefits…", bErr: "Could not load your benefits. Please try again later.", bNone: "You do not have a plan yet. See the Supreme and Academy plans to get started.", bSee: "See plans", bActive: "Active", bExp: "Expired", bLife: "Lifetime", bUntil: "Until {d} · {n} days left", bEnded: "Expired on {d}", bUse: "Open", bRenew: "Renew", bSoon: "Ending soon", bInc: "Includes", bSup: ["The private video link from ADMIN", "Supreme Lounge and ADMIN announcements", "The Supreme chat room", "The bundled Academy library"], bAca: ["Academy documents for your plan level", "A secure reader on any device"], bDoc: "Single document", bTier: { m3: "3-month plan", m6: "6-month plan", y1: "1-year plan" }, bPartT: "Partner program", bPart: { none: "Refer WISTONE and earn commission under the published policy.", pending: "Your application is under review.", approved: "You are an active partner.", suspended: "Your partner account is paused.", rejected: "Your application was not approved." }, bPartGo: { none: "Apply to be a partner", other: "Open partner page" }, bSign: "Sign in to see your benefits.",
      risk: "Content is educational and shares the team's views; it is not advice or a recommendation to buy or sell, and no profit is promised. The private video link is for students only and must not be copied or shared.",
      
      meT: "My progress", meD: "Earn EXP from your activity in the Supreme Lounge to rank up. Supreme members get the private video link and the community.", meGo: "See Rank & EXP",
      annT: "Announcements", annAll: "See all", annNone: "No announcements yet. New posts will appear here.", annLock: "Announcements from the ADMIN team are for Supreme members only.",
      upK: "SUPREME", upL: ["The private video link from ADMIN", "Supreme Lounge: announcements and discussion", "A private members' group chat", "EXP, ranks and progress with the community"], upFrom: "From", upY: "/year",
      smpTag: "SAMPLE", prof: "Edit your profile", jGo: "See plans", close: "Close",
      libT: "Academy library", libD: "Academy investing documents: free guides for everyone and in-depth documents for members.", libFree: "Free guides", libFreeD: "Read now, no plan needed.", libMem: "Academy member documents", libMemD: "Read in Academy's secure viewer. Members with a plan open the whole library.", libRead: "Read", libOpen: "Read in Academy", libLock: "Unlock in Academy", libSmp: "SAMPLE documents to preview the layout, not real content yet.", libPages: "pages", libOwn: "UNLOCKED", libGo: "See Academy plans",
      sbSite: "Back to WISTONE", sbLang: "Tiếng Việt", 
      ytK: "GROUP SESSION REPLAYS", ytT: "Group session replays", ytD: "Recordings of the Supreme group sessions, watched privately on YouTube. The website does not play video; sign in to YouTube with the exact Gmail you registered.",
      ytOkT: "Viewing access granted", ytOkD: "ADMIN has added {e} to the YouTube viewer list. Press \"Open on YouTube\" and sign in to YouTube with this exact Gmail.",
      ytNoT: "ADMIN has not added your Gmail to YouTube yet", ytNoD: "Your sign-in email is {e}. Please message ADMIN in the Supreme community (chat group or Supreme Lounge) with the Gmail you want to watch with; ADMIN will add it in YouTube Studio. If you watch with a different Gmail, tell ADMIN that address.",
      ytAdmT: "You are viewing as ADMIN", ytAdmD: "ADMIN accounts always see the video list. Actual viewing rights on YouTube are still decided by the viewer list in YouTube Studio.", ytGo: "Open on YouTube (private)", ytNone: "No videos have been posted yet. New session videos will appear here.", ytSes: "Session {d}", ytFine: "Opens in a new tab on YouTube. Only people on ADMIN's viewer list can watch; please do not share the link.",
      pvK: "PRIVATE VIDEOS",
      pvT: "Private videos for students",
      pvD: "Videos are no longer hosted or played on the website. Supreme students watch them through the private link provided by ADMIN. Please do not share the link.",
      pvB: "Open private videos",
      pvN: "Opens in a new tab. For Supreme students only; do not share.",
      pvNone: "ADMIN will send the private viewing link to the email you registered with; if you have not received it, message ADMIN in the community.",
      gT: "The member area is for Supreme students",
      gD: "Join Supreme to receive the private video link, join the community, earn EXP and more. Videos do not play on the website.",
    },
  };
  const t = k => T[lang()][k];
  const configured = window.supabase && /^https:\/\//i.test(AUTH.url) && AUTH.anonKey;
  let sb = null; if (configured) sb = window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) });
  if (sb && window.WC) WC.sb = sb;   // challenge.js dùng chung phiên này (thẻ voucher nổi)
  let session = null, ok = false, isAdm = false, state = "loading", flash = "", chatUrl = "", videoUrl = "", anns = [], modal = null, ytv = null;

  let libDocs = null, libOwned = null;
  const chat = { st: "idle", rows: [], err: "", ch: null, busy: false, note: "" };   // phòng chat Supreme (bảng chat_messages, v35)
  let ben = null, benSt = "idle";   // quyền lợi của tôi (entitlements + products + partner_me)
  const FREE_DOCS = [["doc-quy-khan-cap", "Quỹ khẩn cấp", "Emergency fund"], ["doc-lai-kep-camnang", "Lãi kép", "Compound interest"], ["doc-lam-phat-camnang", "Lạm phát", "Inflation"], ["doc-ngan-sach-ca-nhan", "Ngân sách cá nhân", "Personal budget"], ["doc-dca-camnang", "DCA", "DCA"], ["doc-etf-camnang", "ETF", "ETF"], ["doc-quan-tri-rui-ro-camnang", "Quản trị rủi ro", "Risk management"], ["doc-tam-ly-camnang", "Tâm lý đầu tư", "Investor psychology"], ["doc-nhan-dien-lua-dao-camnang", "Nhận diện lừa đảo", "Spotting scams"], ["doc-da-dang-hoa-camnang", "Đa dạng hóa", "Diversification"]];
  const SAMPLE_DOCS = [["foundation", 24, "Lộ trình tài chính cá nhân từ con số 0", "A personal finance roadmap from zero"], ["strategy", 32, "Xây danh mục dài hạn theo mục tiêu", "Building a long-term portfolio around goals"], ["risk", 28, "Quản trị rủi ro: sổ tay thực hành", "Risk management: a practical handbook"], ["tools", 12, "Bộ biểu mẫu theo dõi danh mục", "Portfolio tracking template pack"], ["strategy", 36, "Đọc chu kỳ thị trường qua dữ liệu lịch sử", "Reading market cycles through historical data"], ["foundation", 20, "Tâm lý đầu tư và hệ thống tự kiểm soát", "Investor psychology and a self-control system"]]
    .map((x, i) => ({ id: "s" + (i + 1), category: x[0], pages: x[1], title_vi: x[2], title_en: x[3], sample: true }));
  const CAT = { foundation: ["Nền tảng", "Foundations"], strategy: ["Chiến lược", "Strategy"], risk: ["Quản trị rủi ro", "Risk"], tools: ["Công cụ và mẫu biểu", "Tools"] };
  const I = p => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${p}</svg>`;
  const ICON = {
    play: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: I('<rect x="5" y="11" width="14" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="1.8"/>'),
    stack: I('<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
    film: I('<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 10h18M8 5v5M16 5v5" fill="none" stroke="currentColor" stroke-width="1.8"/>'),
    clock: I('<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'),
    spark: I('<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
    chat: I('<path d="M4 5h16v11H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
    forum: I('<path d="M3 6h12v8H8l-3 3v-3H3zM17 9h4v8h-2v3l-3-3h-4v-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>'),
  };
  const THEMEI = '<svg class="th-sun" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="th-moon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>';
  const CROWN = '<svg class="fm-crown" viewBox="0 0 34 26" aria-hidden="true"><path d="M2 8l7 6 8-11 8 11 7-6-3 15H5z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  /* ---------- tiện ích dữ liệu ---------- */
  let forumXp = 0;   // điểm tương tác Supreme Lounge, máy chủ tính (my_forum_xp)
  const totalExp = () => forumXp;
  const rankOf = exp => { let r = 1; RANKS.forEach((x, i) => { if (exp >= x) r = i + 1; }); return r; };
  const rankName = n => (t("ranks")[n - 1]) || "";
  const member = () => ok || isAdm;   // quyền vào khu thành viên: gói Supreme còn hạn hoặc ADMIN
  const curTab = () => { const m = /[#&]t=(exp|community|unlock|class|library|benefits|quant|cal)/.exec(location.hash), k = m ? m[1] : "learn"; return !member() && (k === "learn" || k === "class") ? "unlock" : k; };
  let offer = null;
  const spCtx = () => ({ sb, session, lang, login: doLogin, reload: () => load() });
  function doLogin() { try { sessionStorage.setItem("wc_after", "learn.html"); if (/^#t=\w+$/.test(location.hash)) sessionStorage.setItem("wc_lhash", location.hash); } catch (e) { } return sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.WC && WC.loginReturn ? WC.loginReturn("supreme") : location.href.split("#")[0] } }); }
  const flag = (k, v) => { try { if (v) localStorage.setItem("ln_" + k, "1"); else return localStorage.getItem("ln_" + k) === "1"; } catch (e) { } return false; };
  /* ---------- giao diện ---------- */
  const bg = () => '<div class="fm-bg" aria-hidden="true"><i class="fm-aur a1"></i><i class="fm-aur a2"></i></div>';
  const head = () => `<header class="fm-head"><div class="fm-crest">${CROWN}</div><div class="fm-head-t"><h1 class="fm-title">${esc(t("title"))}</h1><p class="fm-sub">${esc(t("sub"))}</p></div><div class="fm-head-r">${isAdm ? `<a class="fm-link" href="admin.html#lessons">${esc(t("adm"))}</a>` : ""}${session ? `<button type="button" class="fm-link" data-act="out">${esc(t("out"))}</button>` : ""}</div></header>`;
  const risk = () => `<p class="ln-risk">${esc(t("risk"))}</p>`;
  const tabs = cur => `<nav class="ln-tabs" aria-label="${esc(t("title"))}">${[["learn", "tLearn", "#"], ["exp", "tExp", "#t=exp"], ["community", "tComm", "#t=community"]].map(x => `<a href="${x[2]}" data-tab="${x[0]}" class="${cur === x[0] ? "is-cur" : ""}" ${cur === x[0] ? 'aria-current="page"' : ""}>${esc(t(x[1]))}</a>`).join("")}<a href="#t=quant">Quant Trading</a><a href="#t=cal">${lang() === "vi" ? "Lịch kinh tế" : "Economic calendar"}</a></nav>`;
  function greet() { const h = new Date().getHours(); return t(h < 11 ? "gm" : h < 14 ? "gn" : h < 18 ? "ga" : "ge"); }
  const PF = () => (window.WC && WC.profile) || null;
  function userName() { if (isAdm) return "WISTONE"; const pm = PF() && PF().me; if (pm && pm.display_name) return pm.display_name; const u = session && session.user || {}, m = u.user_metadata || {}; return m.name || m.full_name || (u.email ? u.email.split("@")[0] : "") || t("guest"); }
  const myPerson = () => Object.assign({ user_id: session && session.user.id, display_name: userName(), is_admin: isAdm, exp: totalExp(), plan: ok ? "sp1" : null }, (PF() && PF().me && !PF().me._missing) ? { avatar_path: PF().me.avatar_path } : {}, (PF() && PF().myRank && PF().myRank.plan) ? { plan: PF().myRank.plan } : {});
  const dateLabel = () => new Date().toLocaleDateString(lang() === "vi" ? "vi-VN" : "en-GB", { weekday: "long", day: "2-digit", month: "2-digit" }).toUpperCase();
  const signBtn = () => `<button type="button" class="fm-btn fm-btn-gold" data-act="in">${esc(t("signIn"))}</button>`;
  const unlockBtn = (k, cls) => `<a class="fm-btn ${cls || "fm-btn-gold"}" href="#t=unlock" data-unlock>${ICON.lock}${esc(t(k || "upB"))}</a>`;
  function checklist() {
    const steps = [[!!session, "ck1"], [flag("forum"), "ck4"], member() ? [flag("chat"), "ck6"] : [false, "ck5"]];
    const n = steps.filter(s => s[0]).length; if (n === steps.length) return "";
    return `<section class="ln-ck" aria-label="${esc(t("ck"))}"><div class="ln-ckh"><h3>${esc(t("ck"))}</h3><span>${esc(fill(t("ckOf"), { a: n, b: steps.length }))}</span></div><ol>${steps.map(s => `<li class="${s[0] ? "is-on" : ""}"><i>${s[0] ? ICON.check : ""}</i><span>${esc(t(s[1]))}</span></li>`).join("")}</ol></section>`;
  }
  const priceTag = () => offer && offer.open === true && Number(offer.usd_sp1) > 0 ? { usd: "$" + Number(offer.usd_sp1).toLocaleString("en-US"), vnd: Number(offer.rate) > 0 ? (Math.round(offer.usd_sp1 * offer.rate / 1000) * 1000).toLocaleString("vi-VN") + " đ" : "" } : null;
  function meHtml() {
    const exp = totalExp(), r = rankOf(exp), nx = RANKS[r], lo = RANKS[r - 1], pct = nx ? Math.round((exp - lo) / (nx - lo) * 100) : 100;
    return `<section class="ln-me"><div class="ln-me-t"><h2 class="ln-h2">${esc(t("meT"))}</h2><p class="ln-hp">${esc(t("meD"))}</p></div>
      ${session ? `<div class="ln-me-r"><div class="ln-badge" aria-hidden="true">${r}</div><div class="ln-me-x"><p class="ln-k">${esc(fill(t("xRank"), { n: r }))} · ${esc(rankName(r))}</p><div class="ln-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div><p class="ln-fine">${exp} EXP · ${nx ? esc(fill(t("xTo"), { n: nx - exp, m: r + 1 })) : esc(t("xMax"))}</p></div></div>` : ""}
      <div class="ln-me-a">${ok ? `<a class="fm-btn fm-btn-ghost" href="#t=exp" data-tab="exp">${esc(t("meGo"))} →</a>` : unlockBtn("sbUp")}</div></section>`;
  }
  function upBox() {
    if (member()) return ""; const pt = priceTag();
    return `<section class="ln-upbox"><i class="ln-upbox-art" aria-hidden="true"></i><span class="ln-tag is-pro">${esc(t("upK"))}</span><h3>${esc(t("upT"))}</h3><ul>${t("upL").map(x => `<li>${ICON.check}<span>${esc(fill(x, { n: 0 }))}</span></li>`).join("")}</ul>
      ${pt ? `<p class="ln-upbox-p"><small>${esc(t("upFrom"))}</small> <b>${esc(pt.usd)}</b><small>${esc(t("upY"))}</small>${pt.vnd ? ` <span>≈ ${esc(pt.vnd)}</span>` : ""}</p>` : ""}${unlockBtn("plans", "fm-btn-gold ln-upbox-b")}</section>`;
  }
  function annHtml() {
    const fmt = d => new Date(d).toLocaleDateString(lang() === "vi" ? "vi-VN" : "en-GB");
    const body = !ok ? `<p class="ln-ann-e">${ICON.lock}<span>${esc(t("annLock"))}</span></p>` : anns.length ? `<ul class="ln-ann-l">${anns.map(a => `<li><a href="forum.html" data-flag="forum"><b>${esc(a.title || "")}</b><time>${esc(fmt(a.created_at))}</time></a></li>`).join("")}</ul>` : `<p class="ln-ann-e">${esc(t("annNone"))}</p>`;
    return `<section class="ln-ann"><div class="ln-sech"><h3><span class="ln-ann-i">${ICON.forum}</span>${esc(t("annT"))}</h3>${ok ? `<a class="ln-hlink" href="forum.html" data-flag="forum">${esc(t("annAll"))} →</a>` : ""}</div>${body}</section>`;
  }
  function learnTab() {
    return `<header class="ln-ch"><span class="ln-k">${esc(t("sbBrand"))}</span><h2 class="ln-h2">${esc(greet())}, ${esc(userName())}</h2><p class="ln-hp">${esc(t("sub"))}</p></header>` + videoBlock() + meHtml() + `<div class="ln-two"><div class="ln-two-l">${annHtml()}</div><div class="ln-two-r">${upBox()}${checklist()}</div></div>`;
  }
  const MDOC_ART = [[/con số 0|from zero|lộ trình tài chính|roadmap/i, "stairs"], [/biểu mẫu|template|theo dõi|tracker/i, "journal"], [/danh mục|portfolio|mục tiêu|goal/i, "compass"], [/rủi ro|risk/i, "king"], [/chu kỳ|cycle|lịch sử|history/i, "hourglass"], [/tâm lý|psycholog|kiểm soát|self-control/i, "mirror"], [/định giá|valuation|báo cáo|report/i, "reader"], [/kỷ luật|discipline/i, "forge"]];
  const MDOC_CAT = { foundation: "ascent", strategy: "chess", risk: "king", tools: "notebook" };
  function mdocArt(p) { const s = (p.title_vi || "") + " " + (p.title_en || ""); for (const [re, k] of MDOC_ART) if (re.test(s)) return k; return MDOC_CAT[p.category] || "reader"; }
  function libraryTab() {
    const L = lang() === "vi" ? 1 : 2, hasAll = libOwned && libOwned.has("plan-all");
    const free = FREE_DOCS.map(d => `<a class="ln-doc" href="library.html#${d[0]}"><i class="ln-doc-i"><img src="img/lib/${d[0].replace(/^doc-/, "")}.webp" alt="" width="96" height="54" loading="lazy" decoding="async"></i><b>${esc(d[L])}</b><span class="ln-tag is-free">${esc(t("free"))}</span><em>${esc(t("libRead"))} →</em></a>`).join("");
    const real = !!(libDocs && libDocs.length), docs = real ? libDocs : (isAdm || !session ? SAMPLE_DOCS : []), smp = !real && docs.length > 0;   // hội viên không thấy tài liệu mẫu
    const mem = docs.map((p, i) => { const own = hasAll || (!p.sample && libOwned && libOwned.has(p.id)), title = lang() === "vi" ? p.title_vi : p.title_en, c = CAT[p.category] || CAT.foundation;
      return `<a class="ln-mdoc${own ? " is-own" : " is-lk"}" href="${own ? "account.html" : "account.html#mbPlans"}"><span class="ln-mdoc-c" style="--art:url(img/lux/${mdocArt(p)}.webp)">${p.sample ? `<span class="ln-tag is-new">${esc(t("smpTag"))}</span>` : ""}<span class="ln-mdoc-l">${own ? ICON.check : ICON.lock}</span></span><span class="ln-mdoc-b"><small>${esc(c[L - 1])}${p.pages ? " · " + esc(p.pages) + " " + esc(t("libPages")) : ""}</small><b>${esc(title || "")}</b><em>${esc(own ? t("libOpen") : t("libLock"))} →</em></span></a>`; }).join("");
    return `<header class="ln-ch ln-libh"><span class="ln-k">ACADEMY</span><h2 class="ln-h2">${esc(t("libT"))}</h2><p class="ln-hp">${esc(t("libD"))}</p></header>
      <section class="ln-libs"><div class="ln-sech"><div><h2 class="ln-h2">${esc(t("libMem"))}</h2><p class="ln-hp">${esc(t("libMemD"))}</p></div>${hasAll ? "" : `<a class="fm-btn fm-btn-gold" href="account.html#mbPlans">${esc(t("libGo"))} →</a>`}</div>${smp ? `<p class="ln-smp">${esc(t("libSmp"))}</p>` : ""}${docs.length ? `<div class="ln-mdocs">${mem}</div>` : `<p class="ln-hp">${esc(t("libNone"))}</p>`}</section>
      <section class="ln-libs"><div class="ln-sech"><div><h2 class="ln-h2">${esc(t("libFree"))}</h2><p class="ln-hp">${esc(t("libFreeD"))}</p></div></div><div class="ln-docs">${free}</div></section>`;
  }
  async function loadLib() {
    if (libDocs !== null) return; libDocs = []; libOwned = new Set();
    if (!session) { paint(); return; }
    try {
      const [p, en] = await Promise.all([sb.from("products").select("id,title_vi,title_en,category,pages,sort").eq("active", true).order("sort", { ascending: true }), sb.from("entitlements").select("product_id,expires_at")]);
      libDocs = p && !p.error && Array.isArray(p.data) ? p.data.filter(x => !/^(quant|gold)-/.test(x.id)) : [];
      ((en && en.data) || []).forEach(r => { if (!r.expires_at || new Date(r.expires_at).getTime() > Date.now()) libOwned.add(r.product_id); });
      if (isAdm) libOwned.add("plan-all");
    } catch (e) { }
    paint();
  }
  function videoCard() {   // video không còn phát trên website: chỉ mở link riêng tư do ADMIN đặt (supreme_settings.video_url)
    const link = /^https:\/\/[^\s"'<>]+$/i.test(videoUrl) ? videoUrl : "";
    return `<section class="ln-pv" aria-labelledby="lnPvT"><i class="ln-pv-art" aria-hidden="true"></i><span class="ln-pv-i">${ICON.lock}</span><div class="ln-pv-b"><span class="ln-k">${esc(t("pvK"))}</span><h2 class="ln-h2" id="lnPvT">${esc(t("pvT"))}</h2><p class="ln-hp">${esc(t("pvD"))}</p>`
      + (link ? `<div class="ln-pv-a"><a class="fm-btn fm-btn-gold ln-pv-go" href="${esc(link)}" target="_blank" rel="noopener noreferrer" data-flag="video">${ICON.play}${esc(t("pvB"))} ↗</a></div><p class="ln-fine">${esc(t("pvN"))}</p>` : `<p class="ln-pv-none" role="note">${esc(t("pvNone"))}</p>`) + `</div></section>`;
  }
  const ytSafe = u => (/^https:\/\/([a-z0-9-]+\.)?(youtube\.com|youtu\.be)(\/[^\s"'<>]*)?$/i.test(String(u || "")) ? String(u) : "");
  function ytPortal() {   // cổng "Video học nhóm": danh sách link YouTube riêng tư + trạng thái quyền của chính thành viên (SQL v63). Không nhúng, không phát video.
    const d = ytv, vids = (d.videos || []).map(v => ({ v, u: ytSafe(v.url) })).filter(x => x.u), mail = session && session.user && session.user.email || "";
    const banner = d.admin ? `<div class="ln-yt-b is-ok" role="status"><span class="ln-yt-dot" aria-hidden="true">i</span><div><b>${esc(t("ytAdmT"))}</b><p>${esc(t("ytAdmD"))}</p></div></div>` : d.access ? `<div class="ln-yt-b is-ok" role="status"><span class="ln-yt-dot" aria-hidden="true">✓</span><div><b>${esc(t("ytOkT"))}</b><p>${esc(fill(t("ytOkD"), { e: mail }))}</p></div></div>`
      : `<div class="ln-yt-b is-no" role="status"><span class="ln-yt-dot" aria-hidden="true">!</span><div><b>${esc(t("ytNoT"))}</b><p>${esc(fill(t("ytNoD"), { e: mail }))}</p></div></div>`;
    const list = vids.length ? `<ol class="ln-yt-l">${vids.map(({ v, u }) => { const ti = (lang() === "vi" ? v.title_vi : v.title_en || v.title_vi) || v.title_vi || "", dt = v.session_date ? String(v.session_date).slice(0, 10) : "";
      return `<li class="ln-yt-i"><div class="ln-yt-m"><b>${esc(ti)}</b><small>${dt ? esc(fill(t("ytSes"), { d: dt })) : ""}${dt && v.group_tag ? " · " : ""}${v.group_tag ? esc(v.group_tag) : ""}</small></div><a class="fm-btn fm-btn-gold ln-yt-go" href="${esc(u)}" target="_blank" rel="noopener noreferrer" data-flag="video">${ICON.play}${esc(t("ytGo"))} ↗</a></li>`; }).join("")}</ol><p class="ln-fine">${esc(t("ytFine"))}</p>` : `<p class="ln-pv-none" role="note">${esc(t("ytNone"))}</p>`;
    return `<section class="ln-yt" aria-labelledby="lnYtT"><header><span class="ln-k">${esc(t("ytK"))}</span><h2 class="ln-h2" id="lnYtT">${esc(t("ytT"))}</h2><p class="ln-hp">${esc(t("ytD"))}</p></header>${banner}${list}</section>`;
  }
  function videoBlock() {
    const portal = ytv && ytv.allowed;   // RPC chưa có (chưa chạy v63) hoặc không có video: giữ thẻ link riêng tư cũ làm dự phòng
    return (portal ? ytPortal() : "") + (!portal || !(ytv.videos || []).some(v => ytSafe(v.url)) ? videoCard() : "");
  }
  function classTab() {
    return `<header class="ln-ch"><span class="ln-k">${esc(t("pvK"))}</span><h2 class="ln-h2">${esc(t("tLearn"))}</h2><p class="ln-hp">${esc(t("sub"))}</p></header>` + videoBlock();
  }
  function expTab() {
    const exp = totalExp(), r = rankOf(exp), nx = RANKS[r], lo = RANKS[r - 1], pct = nx ? Math.round((exp - lo) / (nx - lo) * 100) : 100;
    return `<section class="ln-xp"><div class="ln-xp-h"><div class="ln-badge" aria-hidden="true">${r}</div><div><p class="ln-k">${esc(fill(t("xRank"), { n: r }))}</p><h2>${esc(rankName(r))}</h2><p class="ln-hp">${nx ? esc(fill(t("xTo"), { n: nx - exp, m: r + 1 })) : esc(t("xMax"))}</p></div><div class="ln-xp-n"><b>${exp}</b><span>${esc(t("xTotal"))}</span></div></div>
      <div class="ln-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
      <h3 class="ln-h3">${esc(t("xLad"))}</h3><ol class="ln-lad">${RANKS.map((x, i) => `<li class="${exp >= x ? "is-on" : ""}${i + 1 === r ? " is-cur" : ""}"><i>${i + 1}</i><span>${esc(rankName(i + 1))}</span><em>${x} EXP</em></li>`).join("")}${isAdm ? `<li class="is-on is-cur ln-lad-top"><i>★</i><span>${esc(PF() ? PF().lvName(10) || (document.documentElement.lang === "en" ? "Supreme Founder" : "Tối Thượng") : "Tối Thượng")}</span><em>ADMIN</em></li>` : ""}</ol>
      <p class="ln-fine">${esc(t("xNote"))}</p></section>`;
  }
  function commTab() {
    const chatOk = ok && /^https:\/\/[^\s"'<>]+$/i.test(chatUrl);
    const card = (ic, h, d, body, locked) => `<article class="ln-cm${locked ? " is-lk" : ""}"><span class="ln-cm-i">${ic}</span><h3>${esc(h)}${locked ? `<span class="ln-tag is-pro">${esc(t("pro"))}</span>` : ""}</h3><p>${esc(d)}</p>${body}</article>`;
    const forumB = ok ? `<a class="fm-btn fm-btn-gold" href="forum.html" data-flag="forum">${esc(t("cForumB"))}</a>` : unlockBtn("lkB");
    const ext = chatOk ? `<a class="fm-btn fm-btn-ghost" href="${esc(chatUrl)}" target="_blank" rel="noopener noreferrer" data-flag="chat">${esc(chat.st === "missing" ? t("cChatB") : t("chExt"))} ↗</a>` : "";
    if (!ok || chat.st === "missing") {   // chưa có quyền, hoặc máy chủ chưa chạy v35: giữ cách cũ (link nhóm chat do ADMIN đặt)
      const chatB = !ok ? unlockBtn("lkB") : chatOk ? ext : `<p class="ln-fine">${esc(t("cChatNone"))}</p>`;
      return `<section class="ln-comm"><h2 class="ln-h2">${esc(t("cT"))}</h2><p class="ln-hp">${esc(t("cD"))}</p><div class="ln-cms">${card(ICON.forum, t("cForum"), t("cForumD"), forumB, !ok)}${card(ICON.chat, t("cChat"), t("cChatD"), chatB, !ok)}</div></section>`;
    }
    return `<section class="ln-comm"><h2 class="ln-h2">${esc(t("cT"))}</h2><p class="ln-hp">${esc(t("cD"))}</p>
      <section class="ln-chat" aria-label="${esc(t("chT"))}"><header class="ln-chat-h"><span class="ln-cm-i">${ICON.chat}</span><div><h3>${esc(t("chT"))}</h3><p>${esc(t("chD"))}</p></div>${ext}</header>
        <ol class="ln-chat-l" id="lnChatL" aria-live="polite"></ol>
        <form class="ln-chat-f" data-chat><textarea name="body" rows="2" maxlength="2000" placeholder="${esc(t("chPh"))}" aria-label="${esc(t("chPh"))}"></textarea><button type="submit" class="fm-btn fm-btn-gold">${esc(t("chSend"))}</button></form>
        <p class="ln-fine ln-chat-n" role="status"></p><p class="ln-fine">${esc(t("chRule"))}</p></section>
      <div class="ln-cms">${card(ICON.stack, t("sbKh"), t("khD"), `<a class="fm-btn fm-btn-gold" href="community.html">${esc(t("khB"))}</a>`, false)}${card(ICON.forum, t("cForum"), t("cForumD"), forumB, false)}</div></section>`;
  }
  const chatTime = iso => { const d = new Date(iso), same = d.toDateString() === new Date().toDateString(); return d.toLocaleString(lang() === "vi" ? "vi-VN" : "en-GB", same ? { hour: "2-digit", minute: "2-digit" } : { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); };
  function renderChat(stick) {
    const l = document.getElementById("lnChatL"); if (!l) return;
    const near = stick || l.scrollHeight - l.scrollTop - l.clientHeight < 80, me = session && session.user.id;
    l.innerHTML = chat.st === "loading" || chat.st === "idle" ? `<li class="ln-chat-e">${esc(t("chLoad"))}</li>` : chat.st === "err" ? `<li class="ln-chat-e">${esc(t("chErr"))}</li>` : !chat.rows.length ? `<li class="ln-chat-e">${esc(t("chEmpty"))}</li>`
      : chat.rows.map(m => `<li class="ln-msg${m.user_id === me ? " is-me" : ""}${m.is_staff ? " is-staff" : ""}"><i class="ln-msg-a" aria-hidden="true">${esc((m.author_name || "?").charAt(0).toUpperCase())}</i><div class="ln-msg-b"><p class="ln-msg-m"><b>${esc(m.author_name || "Member")}</b>${m.is_staff ? '<span class="ln-tag is-pro">ADMIN</span>' : ""}<time datetime="${esc(m.created_at)}">${esc(chatTime(m.created_at))}</time>${m.user_id === me || isAdm ? `<button type="button" class="ln-msg-x" data-cdel="${m.id}" aria-label="${esc(t("chDel"))}" title="${esc(t("chDel"))}">×</button>` : ""}</p><p class="ln-msg-t">${esc(m.body)}</p></div></li>`).join("");
    if (near) l.scrollTop = l.scrollHeight;
    const f = $("form[data-chat]", root); if (f && f.elements.body.value !== chat.draft) f.elements.body.value = chat.draft;
    const n = $(".ln-chat-n", root); if (n) n.textContent = chat.note;
  }
  async function loadChat() {
    if (!ok || !session || chat.st === "loading" || chat.st === "ready" || chat.st === "missing") return;
    chat.st = "loading"; renderChat();
    const r = await sb.from("chat_messages").select("id,user_id,author_name,is_staff,body,created_at").eq("room", "supreme").order("created_at", { ascending: false }).limit(80);
    if (r.error) { const miss = r.error.code === "42P01" || r.error.code === "PGRST205" || /does not exist|schema cache/i.test(r.error.message || ""); chat.st = miss ? "missing" : "err"; if (miss) paint(); else renderChat(); return; }
    chat.rows = (r.data || []).reverse(); chat.st = "ready"; renderChat(true);
    if (!chat.ch && sb.channel) {
      try {
        chat.ch = sb.channel("ln-chat").on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: "room=eq.supreme" }, p => { const m = p && p.new; if (!m || chat.rows.some(x => x.id === m.id)) return; chat.rows.push(m); chat.rows = chat.rows.slice(-200); renderChat(); })
          .on("postgres_changes", { event: "DELETE", schema: "public", table: "chat_messages" }, p => { const id = p && p.old && p.old.id; if (!id) return; chat.rows = chat.rows.filter(x => x.id !== id); renderChat(); }).subscribe();
      } catch (e) { chat.ch = null; }
    }
  }
  async function sendChat(form) {
    const body = form.elements.body.value.trim(); if (!body || chat.busy) return;
    chat.busy = true; chat.note = ""; const btn = form.querySelector("button"); if (btn) btn.disabled = true;
    const r = await sb.from("chat_messages").insert({ body }).select("id,user_id,author_name,is_staff,body,created_at").single();
    chat.busy = false; if (btn) btn.disabled = false;
    if (r.error) { chat.note = t("chFail") + (r.error.message || ""); renderChat(); return; }
    chat.draft = ""; form.elements.body.value = ""; if (r.data && !chat.rows.some(x => x.id === r.data.id)) chat.rows.push(r.data); renderChat(true); form.elements.body.focus();
  }
  async function delChat(id) {
    const r = await sb.from("chat_messages").delete().eq("id", id);
    if (!r.error) { chat.rows = chat.rows.filter(x => x.id !== id); renderChat(); } else { chat.note = t("chFail") + (r.error.message || ""); renderChat(); }
  }

  /* ---------- QUYỀN LỢI CỦA TÔI: chỉ đọc dữ liệu thật (entitlements của chính mình, RLS) ---------- */
  async function loadBen() {
    if (!session || benSt === "loading" || benSt === "ready") return;
    benSt = "loading";
    try {
      const [e, pm] = await Promise.all([sb.from("entitlements").select("product_id,tier,expires_at,created_at"), sb.rpc("partner_me").then(r => r, () => ({ error: 1 }))]);
      if (e.error) throw e.error;
      const rows = e.data || [], ids = [...new Set(rows.map(x => x.product_id))];
      let names = {}; if (ids.length) { const pr = await sb.from("products").select("id,title_vi,title_en").in("id", ids); (pr && !pr.error && pr.data || []).forEach(x => { names[x.id] = x; }); }
      ben = { rows, names, partner: pm && !pm.error && pm.data ? String(pm.data.status || "none") : "none" }; benSt = "ready";
    } catch (err) { ben = null; benSt = "err"; }
    if (curTab() === "benefits") paint();
  }
  function benefitsTab() {
    const head = `<header class="ln-ch"><span class="ln-k">${esc(t("sbMemH"))}</span><h2 class="ln-h2">${esc(t("bT"))}</h2><p class="ln-hp">${esc(t("bD"))}</p></header>`;
    if (!session) return `<section class="ln-ben">${head}<p class="ln-hp">${esc(t("bSign"))}</p>${signBtn()}</section>`;
    if (benSt !== "ready") return `<section class="ln-ben">${head}<p class="ln-hp">${esc(benSt === "err" ? t("bErr") : t("bLoad"))}</p></section>`;
    const vi = lang() === "vi", fmt = d => new Date(d).toLocaleDateString(vi ? "vi-VN" : "en-GB");
    const ACAD = window.WC && WC.host && WC.host.prod ? "https://academy.wistonecapital.com/account.html" : "account.html";
    const cards = ben.rows.map(r => {
      const live = !r.expires_at || new Date(r.expires_at) > new Date(), left = r.expires_at ? Math.ceil((new Date(r.expires_at) - Date.now()) / 864e5) : null;
      const sup = r.product_id === "plan-forum", aca = r.product_id === "plan-all", nm = ben.names[r.product_id];
      const title = sup ? "WISTONE Supreme" : aca ? "WISTONE Academy" : nm ? (vi ? nm.title_vi : nm.title_en) : ({ "premium-co-ban": "Premium Files · " + (vi ? "Cơ bản" : "Essentials"), "premium-nang-cao": "Premium Files · " + (vi ? "Nâng cao" : "Advanced") }[r.product_id] || r.product_id);
      const sub = sup ? "" : aca ? (t("bTier")[r.tier] || "") : t("bDoc");
      const soon = live && left != null && left <= (sup ? 30 : 21);
      const when = !r.expires_at ? t("bLife") : live ? fill(t("bUntil"), { d: fmt(r.expires_at), n: left }) : fill(t("bEnded"), { d: fmt(r.expires_at) });
      const inc = sup ? t("bSup") : aca ? t("bAca") : [];
      const use = sup ? `<a class="fm-btn fm-btn-gold" href="#t=class" data-tab="class">${esc(t("bUse"))}</a>` : `<a class="fm-btn ${live ? "fm-btn-gold" : "fm-btn-ghost"}" href="${esc(ACAD)}${aca || !/^premium-/.test(r.product_id) ? "" : "#premium-files"}">${esc(t("bUse"))}</a>`;
      const renew = (!live || soon) ? (sup ? `<a class="fm-btn ${live ? "fm-btn-ghost" : "fm-btn-gold"}" href="#t=unlock" data-unlock>${esc(t("bRenew"))}</a>` : aca ? `<a class="fm-btn ${live ? "fm-btn-ghost" : "fm-btn-gold"}" href="${esc(ACAD)}">${esc(t("bRenew"))}</a>` : "") : "";
      return { live, sup, aca, html: `<article class="ln-bc${live ? "" : " is-off"}${sup ? " is-sup" : ""}"><div class="ln-bc-h"><span class="ln-cm-i">${sup ? ICON.spark : aca ? BOOKI : ICON.stack}</span><div><h3>${esc(title)}</h3>${sub ? `<small>${esc(sub)}</small>` : ""}</div><span class="ln-tag ${live ? "is-pro" : ""}">${esc(live ? (soon ? t("bSoon") : t("bActive")) : t("bExp"))}</span></div><p class="ln-bc-w">${esc(when)}</p>${inc.length && live ? `<p class="ln-k">${esc(t("bInc"))}</p><ul class="ln-bc-i">${inc.map(x => `<li>${ICON.check}<span>${esc(x)}</span></li>`).join("")}</ul>` : ""}<div class="ln-bc-a">${live ? use : ""}${renew}</div></article>` };
    }).sort((a, b) => (b.live - a.live) || (b.sup - a.sup) || (b.aca - a.aca));
    const ps = ben.partner in t("bPart") ? ben.partner : "none";
    const part = `<article class="ln-bc ln-bc-p"><div class="ln-bc-h"><span class="ln-cm-i">${ICON.forum}</span><div><h3>${esc(t("bPartT"))}</h3></div>${ps === "approved" ? `<span class="ln-tag is-pro">${esc(t("bActive"))}</span>` : ""}</div><p class="ln-bc-w">${esc(t("bPart")[ps])}</p><div class="ln-bc-a"><a class="fm-btn fm-btn-ghost" href="partner.html">${esc(ps === "none" ? t("bPartGo").none : t("bPartGo").other)}</a></div></article>`;
    const empty = !cards.length ? `<div class="ln-bc ln-bc-e"><p class="ln-hp">${esc(t("bNone"))}</p><a class="fm-btn fm-btn-gold" href="#t=unlock" data-unlock>${esc(t("bSee"))}</a></div>` : "";
    return `<section class="ln-ben">${head}<div class="ln-bcs">${empty}${cards.map(c => c.html).join("")}${part}</div></section>`;
  }

  const HOMEI = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 11l8-6 8 6v8a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';
  const BOOKI = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 6v13.5" stroke="currentColor" stroke-width="1.8"/></svg>';
  const BACKI = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const GLOBEI = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
  const ACAD_URL = () => (window.WC && WC.host && WC.host.prod) ? "https://academy.wistonecapital.com/account.html" : "account.html";   // "Về trang WISTONE": về khu học viên
  function sidebar(cur) {
    const it = (href, ic, label, on, extra, attrs) => `<a href="${href}" class="ln-sbi${on ? " is-cur" : ""}" ${on ? 'aria-current="page"' : ""} ${attrs || ""}>${ic}<span>${esc(label)}</span>${extra || ""}</a>`;
    const nm = userName(), mem = ok ? t("sbMem") : t("sbFree");
    return `<aside class="ln-sb" aria-label="${esc(t("title"))}"><div class="ln-sbb"><img src="img/logo-96.webp" alt="" width="26" height="40"><div><b>WISTONE</b><span>${esc(t("sbBrand"))}</span></div><button type="button" class="ln-sblang ln-sbth" data-act="theme" aria-label="${lang() === "vi" ? "Đổi giao diện sáng/tối" : "Toggle light/dark"}" title="${lang() === "vi" ? "Đổi giao diện sáng/tối" : "Toggle light/dark"}">${THEMEI}</button><button type="button" class="ln-sblang" data-act="lang" title="${esc(t("sbLang"))}">${GLOBEI}<span>${lang() === "vi" ? "EN" : "VI"}</span></button></div>
      <nav class="ln-sbn"><div class="ln-sbg">
        ${it("#", HOMEI, t("sbHome"), cur === "learn", "", 'data-tab="learn"')}</div>
        <p class="ln-sbh">${esc(t("sbLearnH"))}</p><div class="ln-sbg">
        ${it("#t=class", ICON.film, t("tLearn"), cur === "class", "", 'data-tab="class"')}
        ${it("#t=library", BOOKI, t("sbLib"), cur === "library", "", 'data-tab="library"')}
        ${it("#t=quant", ICON.spark, "Quant Trading", cur === "quant", "", 'data-tab="quant"')}
        ${it("#t=cal", ICON.clock, lang() === "vi" ? "Lịch kinh tế" : "Economic calendar", cur === "cal", "", 'data-tab="cal"')}</div>
        <p class="ln-sbh">${esc(t("sbCm"))}</p><div class="ln-sbg">
        ${it("community.html", ICON.forum, t("sbKh"), false, "", 'data-flag="kh"')}
        ${it("community.html#t=journal", ICON.stack, t("sbJournal"), false, "", "")}
        ${it("forum.html", ICON.chat, t("sbForum"), false, "", 'data-flag="forum"')}
        ${it("#t=community", ICON.chat, t("sbChat"), cur === "community", "", 'data-tab="community"')}</div>
        ${session ? `<p class="ln-sbh">${esc(t("sbMemH"))}</p><div class="ln-sbg">
        ${it("#t=benefits", ICON.stack, t("sbBen"), cur === "benefits", "", 'data-tab="benefits"')}</div>` : ""}
        <p class="ln-sbh">${esc(t("sbGrowH"))}</p><div class="ln-sbg">
        ${it("#t=exp", ICON.spark, t("tExp"), cur === "exp", "", 'data-tab="exp"')}
        ${it("journal.html", ICON.stack, t("sbJn"), false, "", "")}
        ${it("partner.html", ICON.forum, t("sbPart"), false, "", 'data-flag="partner"')}
        ${it(ACAD_URL(), BACKI, t("sbSite"), false, "", 'data-site')}
        </div></nav>
      <div class="ln-sbf">${member() ? "" : `<a class="ln-sbup${cur === "unlock" ? " is-cur" : ""}" href="#t=unlock" data-unlock>${CROWN}<span>${esc(t("sbUp"))}</span></a>`}
        ${session ? `<div class="ln-sbrow"><div class="ln-sbu"><button type="button" class="ln-sbme" data-act="profile" title="${esc(t("prof"))}">${PF() ? PF().avatarHtml(myPerson(), 40) : `<i>${esc(nm.charAt(0).toUpperCase())}</i>`}<div><b class="pf-name ${PF() ? PF().rank(myPerson()).cls : ""}">${esc(nm)}</b><span class="${ok ? "is-pro" : ""}">${isAdm ? "ADMIN" : esc(mem)}</span></div></button></div><span class="ln-ntslot" data-nt-slot></span></div>${isAdm ? `<a class="ln-sba" href="admin.html#lessons">${esc(t("adm"))}</a>` : ""}` : `<button type="button" class="fm-btn fm-btn-gold ln-sbin" data-act="in">${esc(t("signIn"))}</button>`}</div></aside>`;
  }
  function shell(inner, cur) { return `<div class="ln-app">${sidebar(cur)}<div class="ln-am"><h1 class="fm-title ln-sr">${esc(t("title"))}</h1>${inner}</div></div>`; }
  function unlockTab() { return `<section class="ln-unlock" aria-label="${esc(t("sbUp"))}"><div class="ln-gate"><span class="ln-gate-i">${ICON.lock}</span><div><h2 class="ln-h2">${esc(t("gT"))}</h2><p class="ln-hp">${esc(t("gD"))}</p></div></div><div id="spJoin"></div></section>`; }
  function homeView() {
    const cur = curTab();
    return `<div class="fm-wrap ln-wrap">${bg()}${shell((cur === "exp" ? expTab() : cur === "community" ? commTab() : cur === "unlock" ? unlockTab() : cur === "class" ? classTab() : cur === "library" ? libraryTab() : cur === "benefits" ? benefitsTab() : cur === "quant" ? `<div id="lnQt"></div>` : cur === "cal" ? `<div id="lnCal"></div>` : learnTab()) + risk(), cur)}</div>`;
  }
  function modalHtml() {
    if (!modal) return "";
    if (modal.join) return `<div class="ln-modal ln-jm" role="dialog" aria-modal="true" aria-label="${esc(t("sbUp"))}" data-modal><div class="ln-jmc"><button type="button" class="ln-jx" data-act="close" aria-label="${esc(t("close"))}">×</button>${modal.title ? `<div class="ln-jl"><span class="ln-up-i">${ICON.lock}</span><div><b>${esc(t("lkT"))}</b><small>${esc(modal.title)}</small></div><button type="button" class="fm-btn fm-btn-gold ln-jgo" data-act="plans">${esc(t("jGo"))} ↓</button></div>` : ""}<div id="spJoinM"></div></div></div>`;
    return `<div class="ln-modal" role="dialog" aria-modal="true" aria-labelledby="lnMt" data-modal><div class="ln-mc"><div class="ln-badge is-big" aria-hidden="true">${modal.rank}</div><p class="ln-k" id="lnMt">${esc(t("luT"))}</p><h2>${esc(fill(t("luD"), { n: modal.rank, name: rankName(modal.rank) }))}</h2><p class="ln-hp">${esc(fill(t("gotExp"), { n: modal.gain }))} · ${esc(t("xTotal"))} ${modal.total}</p><button type="button" class="fm-btn fm-btn-gold" data-act="close">${esc(t("luB"))}</button></div></div>`;
  }
  // Khung Quant Trading giữ nguyên qua các lần vẽ lại (không mất chữ đang gõ); đổi người đăng nhập thì dựng lại.
  let qtNode = null, qtUser = null;
  function quantTab() {
    const slot = document.getElementById("lnQt"), uid = session && session.user ? session.user.id : "";
    if (!slot || !window.WC_QT) return;
    if (!qtNode || qtUser !== uid) { qtNode = document.createElement("div"); qtNode.className = "qk-root"; qtUser = uid; WC_QT.customer(qtNode, sb); }
    slot.appendChild(qtNode);
  }
  function paint() {
    if (!configured) { root.innerHTML = `<div class="fm-wrap ln-wrap"><p class="ln-empty">${esc(t("err"))}</p></div>`; return; }
    if (state === "loading") { root.innerHTML = `<div class="fm-wrap ln-wrap">${bg()}<p class="ln-empty">${esc(t("loading"))}</p></div>`; return; }
    if (state === "error") { root.innerHTML = `<div class="fm-wrap ln-wrap">${bg()}<p class="ln-empty">${esc(t("err"))}</p></div>`; return; }
    root.innerHTML = homeView(); host.innerHTML = modalHtml();
    { const cu = root.querySelector(".ln-sbi.is-cur"), nv = cu && cu.closest(".ln-sbn"); if (nv && nv.scrollWidth > nv.clientWidth + 4) nv.scrollLeft = Math.max(0, cu.offsetLeft - nv.offsetLeft - 16); }
    document.documentElement.classList.toggle("ln-lockscroll", !!(modal && modal.join));
    if (modal && modal.join && window.WC && WC.supreme) WC.supreme.join(document.getElementById("spJoinM"), spCtx());
    if (curTab() === "unlock" && window.WC && WC.supreme) WC.supreme.join(document.getElementById("spJoin"), spCtx());
    if (curTab() === "community") renderChat(true);
    if (curTab() === "quant") quantTab();
    if (curTab() === "cal" && window.WC_CAL) WC_CAL.mount(document.getElementById("lnCal"), sb, session);
    if (window.WC && WC.notify) WC.notify.remount();
    const c = $('[data-act="close"]', host); if (c && !(modal && modal.join && modal.focused)) { c.focus(); if (modal && modal.join) modal.focused = true; }
  }

  /* ---------- dữ liệu ---------- */
  async function load() {
    try {
      const { data: s } = await sb.auth.getSession(); session = s && s.session; try { const h = sessionStorage.getItem("wc_lhash"); if (h) { sessionStorage.removeItem("wc_lhash"); if (session && (!location.hash || location.hash === "#")) history.replaceState(null, "", h); } } catch (e) { } ok = false; isAdm = false; chatUrl = ""; videoUrl = ""; benSt = "idle"; ben = null;
      if (session) {
        const [f, a, ms, , fx] = await Promise.all([sb.rpc("forum_ok"), sb.rpc("is_admin"), sb.rpc("my_supreme"), PF() ? PF().load(sb, session) : null, sb.rpc("my_forum_xp").then(r => r, () => ({ error: 1 }))]); ok = !f.error && f.data === true; isAdm = !a.error && a.data === true; forumXp = fx && !fx.error && Number.isFinite(+fx.data) ? Math.max(0, +fx.data | 0) : 0;
        try { if (window.WC && WC.own && !ms.error) { const m = ms.data; const live = m && m.plan && m.active !== false; WC.own.set(live ? { s: m.plan, se: m.lifetime ? 0 : new Date(m.expires_at).getTime() } : { s: "", se: -1 }); } } catch (e) { }
        if (PF()) { PF().myRank = { is_admin: isAdm, plan: ms && !ms.error && ms.data && ms.data.active ? ms.data.plan : null }; if (!PF()._lnHooked) { PF()._lnHooked = true; PF().onChange(() => paint()); } }
      }
      const jobs = [];   // video không còn phát trên web: không đọc bảng bài học, tiến độ hay tệp video
      if (ok || isAdm) jobs.push(sb.from("supreme_settings").select("value").eq("key", "chat_url").maybeSingle(), sb.from("supreme_settings").select("value").eq("key", "video_url").maybeSingle());
      ytv = null; if (ok || isAdm) jobs.push(sb.rpc("yt_member_videos").then(r => r, () => ({ error: 1 })));
      const [cs, vs, yr] = await Promise.all(jobs);
      ytv = yr && !yr.error && yr.data && typeof yr.data === "object" && yr.data.allowed === true ? yr.data : null;
      if (cs && cs.data) chatUrl = String(cs.data.value || "");
      if (vs && vs.data) videoUrl = String(vs.data.value || "");
      anns = [];
      if (ok) { try { const an = await sb.from("forum_posts").select("id,title,created_at,pinned").eq("kind", "announce").is("parent_id", null).order("created_at", { ascending: false }).limit(4); anns = an && !an.error && Array.isArray(an.data) ? an.data : []; } catch (e) { anns = []; } }
      state = "ready";
      try { const o = await sb.from("supreme_offer").select("usd_sp1,usd_sp3,usd_spl,rate,open").eq("id", 1).maybeSingle(); offer = o && o.data || null; } catch (e) { offer = null; }
    } catch (e) { state = "error"; }
    if (state === "ready" && /[?&]order=/.test(location.search) && window.WC && WC.supreme) {   // quay về từ thanh toán: hiện trạng thái và mở khóa tự động
      history.replaceState(null, "", location.pathname + location.search + "#t=unlock"); await route(); WC.supreme.checkReturn(spCtx()); return;
    }
    await route();
  }
  async function route() {
    if (/[#&]l=\d+/.test(location.hash)) { history.replaceState(null, "", location.pathname + location.search); }   // đường dẫn bài học cũ: về trang chủ khu thành viên
    const tb = curTab();
    if (tb === "library") loadLib();
    if (tb === "benefits") loadBen();
    paint();
    if (tb === "community") loadChat();
    if (tb !== "learn") window.scrollTo({ top: Math.max(0, root.offsetTop - 70), behavior: "smooth" });
  }
  function closeModal() { const wasJoin = modal && modal.join; modal = null; paint(); if (wasJoin && ok) route(); }
  const onClick = e => {
    const a = e.target.closest("[data-act]"), act = a && a.dataset.act, fl = e.target.closest("[data-flag]");
    if (fl) flag(fl.dataset.flag, 1);
    const jp = e.target.closest("[data-jump]"); if (jp) { e.preventDefault(); const el = document.getElementById(jp.dataset.jump); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const sc = e.target.closest("[data-scroll]"); if (sc) { const r = $(".ln-rail", root); if (r) r.scrollBy({ left: Number(sc.dataset.scroll) * Math.max(240, r.clientWidth * .8), behavior: "smooth" }); return; }
    if (act === "theme") { const b = document.querySelector(".nav [data-theme-toggle]"); if (b) b.click(); return; }   // thanh trên bị ẩn trong lớp học trên máy tính
    if (act === "lang") { const nl = lang() === "vi" ? "en" : "vi"; try { if (typeof I18N !== "undefined") I18N.set(nl, true); } catch (e2) { } const u = window.WC && WC.langSwitch && WC.langSwitch(nl); if (u) location.assign(u); return; }
    if (!member()) {   // người chưa có quyền: bấm nút mở khóa thì bật bảng đăng ký Supreme ngay tại chỗ (trừ khi đang ở trang đăng ký)
      const un = e.target.closest("[data-unlock]");
      if (un && !un.classList.contains("ln-sbup") && curTab() !== "unlock") { e.preventDefault(); modal = { join: true, title: "" }; paint(); return; }
    }
    const cd = e.target.closest("[data-cdel]"); if (cd) { delChat(Number(cd.dataset.cdel)); return; }
    if (act === "plans") { const pl = document.querySelector("#spJoinM #spPlans"); if (pl) pl.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (act === "in") doLogin();
    else if (act === "profile") { if (PF()) PF().edit(); }
    else if (act === "out") (window.WC && WC.logout ? WC.logout(sb) : sb.auth.signOut());
    else if (act === "close") closeModal();
    else if (e.target.matches("[data-modal]")) closeModal();
    else if (e.target.closest("[data-home]")) { e.preventDefault(); history.pushState(null, "", location.pathname + location.search); route(); }
    else { const tb = e.target.closest("[data-tab]"); if (tb && tb.dataset.tab === "learn") { e.preventDefault(); history.pushState(null, "", location.pathname + location.search); route(); } }
  };
  root.addEventListener("click", onClick); host.addEventListener("click", onClick);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && modal) closeModal(); });
  window.addEventListener("hashchange", () => { if (state === "ready") route(); });
  root.addEventListener("submit", e => { const f = e.target.closest("form[data-chat]"); if (f) { e.preventDefault(); sendChat(f); } });
  root.addEventListener("input", e => { if (e.target.closest("form[data-chat]")) chat.draft = e.target.value; });
  root.addEventListener("keydown", e => { const f = e.target.closest("form[data-chat]"); if (f && e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendChat(f); } });
  new MutationObserver(() => paint()).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  if (!configured) { paint(); return; }
  sb.auth.onAuthStateChange(ev => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") load(); });
  paint(); load();
})();
