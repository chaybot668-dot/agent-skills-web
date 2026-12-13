/* Supreme: lớp học VIDEO. Quyền xem do MÁY CHỦ cưỡng chế (schema-v22): tên bài, lộ trình công khai; đường dẫn video chỉ trả về cho thành viên Supreme còn hạn
   hoặc cho bài được đánh dấu "miễn phí xem thử". Trang này chỉ hiển thị: lộ trình, khóa/mở khóa, tiến độ, EXP và cấp, cộng đồng. Nội dung luôn thoát ký tự HTML.
   EXP và cấp được tính từ các bài đã đánh dấu hoàn thành (dựa trên sự tự giác, không phải chấm điểm). */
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
      title: "Lớp học Supreme", sub: "Học qua video do đội ngũ ADMIN thực hiện. Mỗi bài một ý chính, học đều để thành thói quen.", back: "← Về Supreme Lounge", loading: "Đang tải…", err: "Không tải được lớp học. Vui lòng tải lại trang.",
      tLearn: "Lớp học", tExp: "Cấp & EXP", tComm: "Cộng đồng", sbHome: "Trang chủ", sbCont: "Học tiếp", sbCm: "CỘNG ĐỒNG", sbForum: "Supreme Lounge", sbChat: "Nhóm chat", sbLib: "Thư viện Academy", sbComp: "THI ĐUA", sbAcad: "Academy", sbUp: "Nâng cấp SUPREME", sbMem: "SUPREME", sbFree: "MIỄN PHÍ", sbBrand: "LỚP HỌC SUPREME",
      signIn: "Đăng nhập bằng Google", out: "Đăng xuất", join: "Mở khóa Supreme", plans: "Xem các gói Supreme",
      gm: "Chào buổi sáng", gn: "Chào buổi trưa", ga: "Chào buổi chiều", ge: "Chào buổi tối", guest: "bạn", welcome: "Chào mừng đến lớp học Supreme", welcomeD: "Xem thử các bài miễn phí ngay bây giờ. Đăng nhập để lưu tiến độ và nhận EXP.",
      prog: "Bạn đã hoàn thành {a}/{b} bài", cont: "HỌC TIẾP", start: "BẮT ĐẦU", contBtn: "Học tiếp", startBtn: "Bắt đầu học", review: "Xem lại từ đầu", allDone: "Bạn đã hoàn thành toàn bộ bài học hiện có. Hãy quay lại khi có bài mới.",
      sLevel: "LEVEL", mDone: "BÀI ĐÃ HOÀN THÀNH", mDoneD: "Trên số bài bạn được học", mMin: "PHÚT ĐÃ HỌC", mMinD: "Tính theo bài đã hoàn thành", mOpen: "ĐANG HỌC DỞ", mOpenD: "Bài đã mở, chưa xong", mExp: "EXP CỦA TÔI", mExpD: "Bài học + đóng góp Lounge", libNone: "Tài liệu thành viên đang được cập nhật. Khi ADMIN đăng tài liệu thật, chúng sẽ hiện ở đây.", sLessons: "BÀI HỌC", sHours: "GIỜ VIDEO", sNew: "BÀI MỚI 30 NGÀY", sLevelD: "Lộ trình theo cấp", sLessonsD: "Trong lộ trình", sHoursD: "Tổng thời lượng", sNewD: "Cập nhật liên tục",
      lvl: "Level {n}", lvlProg: "{a}/{b} bài", fresh: "Mới", done: "Đã học", free: "Miễn phí", pro: "SUPREME", min: "phút", empty: "Nội dung đang được chuẩn bị. Bài học đầu tiên sẽ xuất hiện ở đây.", emptyLib: "Đọc Thư viện Academy miễn phí", emptyAdm: "Chưa có bài học nào. Thêm bài trong Quản trị > Bài học Supreme.", adm: "Quản lý bài học",
      markDone: "Đánh dấu đã học", markWait: "Xem thêm {s} giây để đánh dấu", markUndo: "Bỏ đánh dấu", next: "Bài tiếp theo", prev: "Bài trước", list: "Danh sách bài", vidErr: "Không mở được video này. Hãy tải lại trang hoặc báo quản trị viên.", draft: "Bản nháp", gotExp: "+{n} EXP",
      upP: "Gói 1 năm từ {a} (≈ {v} đ) · trọn đời {b}. Thanh toán QR, mở khóa tự động.", upT: "Mở khoá trọn lộ trình", upD: "Còn {n} bài giá trị đang khóa. Mở khóa Supreme để xem tiếp, nhận EXP và vào cộng đồng.", upB: "Mở khóa ngay",
      lkT: "Bài này dành cho thành viên Supreme", lkD: "Bạn đang xem thử miễn phí. Mở khóa Supreme để xem tiếp bài này và toàn bộ lộ trình.", lkG: "Đăng nhập để xem bài miễn phí này", lkB: "Mở khóa để xem tiếp",
      ck: "Bắt đầu hành trình", ck1: "Đăng nhập tài khoản", ck2: "Xem một bài học", ck3: "Hoàn thành một bài để nhận EXP", ck4: "Ghé khu thảo luận", ck5: "Mở khóa Supreme", ck6: "Vào nhóm chat Supreme", ckOf: "{a}/{b} bước",
      xT: "Cấp & EXP", xRank: "CẤP {n}", xTo: "Còn {n} EXP để lên cấp {m}", xMax: "Bạn đã đạt cấp cao nhất", xTotal: "Tổng EXP", xLad: "Các cấp", xHist: "Bài đã hoàn thành", xNone: "Chưa có bài nào hoàn thành. Học xong một bài để nhận EXP.", xNote: "EXP đến từ bài học bạn hoàn thành và tương tác trong Supreme Lounge: mở chủ đề +15, trả lời +5, được người khác trả lời +3 (tối đa 60 EXP mỗi ngày từ Lounge). Cấp 9 Huyền thoại cần 8.000 EXP, dành cho người bền bỉ nhất.",
      ranks: ["Người mới", "Học việc", "Người quan sát", "Có kỷ luật", "Săn giá trị", "Chiến lược gia", "Bậc thầy dòng tiền", "Đại sư", "Huyền thoại"],
      luT: "LÊN CẤP!", luD: "Bạn đã đạt cấp {n}: {name}", luB: "Tiếp tục học",
      cT: "Cộng đồng Supreme", cD: "Nơi trao đổi, đặt câu hỏi và học cùng các thành viên khác. Không có tín hiệu mua bán, chỉ chia sẻ tư duy và kỷ luật.",
      cForum: "Supreme Lounge", cForumD: "Đăng bài, hỏi đáp và đọc thông báo từ đội ngũ ADMIN trong Supreme Lounge.", cForumB: "Vào thảo luận",
      cChat: "Nhóm chat Supreme", cChatD: "Trò chuyện nhanh với các thành viên khác trong nhóm riêng.", cChatB: "Mở nhóm chat", cChatNone: "Quản trị viên chưa cập nhật link nhóm chat.", chT: "Phòng chat Supreme", chD: "Trò chuyện trực tiếp với thành viên Supreme ngay trong lớp học. Tin nhắn mới hiện ngay không cần tải lại trang.", chPh: "Nhập tin nhắn… (Enter để gửi, Shift+Enter xuống dòng)", chSend: "Gửi", chEmpty: "Chưa có tin nhắn nào. Hãy là người mở lời.", chErr: "Không tải được phòng chat. Thử lại sau.", chLoad: "Đang tải tin nhắn…", chDel: "Xóa tin nhắn", chExt: "Nhóm chat bên ngoài", chRule: "Không chia sẻ tín hiệu mua bán, không quảng cáo, tôn trọng mọi người. ADMIN có thể xóa tin vi phạm.", chFail: "Chưa gửi được: ", sbLearnH: "HỌC TẬP", sbKh: "Bảng tin cộng đồng", khD: "Hỏi đáp đầu tư, phân tích doanh nghiệp, review vị thế và phản biện có cấu trúc.", khB: "Vào bảng tin", sbJournal: "Nhật ký đầu tư", discuss: "Thảo luận bài học này", discussSee: "Xem các thảo luận", sbMemH: "HỘI VIÊN", sbGrowH: "PHÁT TRIỂN", sbBen: "Quyền lợi của tôi", sbPart: "Chương trình đối tác", sbJn: "Nhật ký giao dịch", bT: "Quyền lợi của tôi", bD: "Mọi gói và tài liệu bạn đang sở hữu, thời hạn và nơi sử dụng. Dữ liệu lấy trực tiếp từ hồ sơ mua hàng của bạn.", bLoad: "Đang tải quyền lợi…", bErr: "Không tải được quyền lợi. Thử lại sau.", bNone: "Bạn chưa có gói nào. Xem các gói Supreme và Academy để bắt đầu.", bSee: "Xem các gói", bActive: "Đang hiệu lực", bExp: "Đã hết hạn", bLife: "Trọn đời", bUntil: "Đến {d} · còn {n} ngày", bEnded: "Hết hạn ngày {d}", bUse: "Sử dụng", bRenew: "Gia hạn", bSoon: "Sắp hết hạn", bInc: "Bao gồm", bSup: ["Toàn bộ lớp học Supreme", "Supreme Lounge và thông báo ADMIN", "Phòng chat Supreme", "Thư viện Academy đi kèm"], bAca: ["Thư viện tài liệu Academy theo hạng gói", "Trình đọc an toàn trên mọi thiết bị"], bDoc: "Tài liệu mua lẻ", bTier: { m3: "Gói 3 tháng", m6: "Gói 6 tháng", y1: "Gói 1 năm" }, bPartT: "Chương trình đối tác", bPart: { none: "Giới thiệu WISTONE và nhận hoa hồng theo chính sách công khai.", pending: "Hồ sơ đang chờ duyệt.", approved: "Bạn là đối tác đang hoạt động.", suspended: "Tài khoản đối tác đang tạm dừng.", rejected: "Hồ sơ chưa được duyệt." }, bPartGo: { none: "Đăng ký làm đối tác", other: "Mở trang đối tác" }, bSign: "Đăng nhập để xem quyền lợi của bạn.",
      risk: "Nội dung chỉ mang tính giáo dục và chia sẻ quan điểm của đội ngũ, không phải lời khuyên hay khuyến nghị mua bán, và không cam kết lợi nhuận. Video chỉ dành cho thành viên, không sao chép hay chia sẻ ra ngoài.",
      newT: "Mới cập nhật", newN: "{n} bài trong 30 ngày", pathK: "LỘ TRÌNH HỌC", pathT: "Hành trình {n} Level", pathGo: "Vào lớp học", pathSee: "Xem lộ trình", lvlSum: "{n} bài · {m} phút",
      meT: "Thi đua của tôi", meD: "Học xong mỗi bài để nhận EXP và lên cấp. Thành viên Supreme học toàn bộ lộ trình và vào cộng đồng.", meGo: "Xem Cấp & EXP",
      annT: "Kênh thông báo", annAll: "Xem tất cả", annNone: "Chưa có thông báo nào. Bài mới sẽ hiện ở đây.", annLock: "Thông báo từ đội ngũ ADMIN chỉ dành cho thành viên Supreme.",
      upK: "SUPREME", upL: ["Toàn bộ {n} bài trong lộ trình", "Supreme Lounge: thông báo và thảo luận", "Nhóm chat riêng của thành viên", "EXP, cấp và thi đua cùng cộng đồng"], upFrom: "Chỉ từ", upY: "/năm",
      smpTag: "MẪU", prof: "Sửa hồ sơ cá nhân", jGo: "Xem các gói", smpNote: "Đây là các bài học MẪU để xem trước giao diện và cách khóa, mở khóa. Bài thật do đội ngũ ADMIN đăng sẽ tự thay thế.", smpVid: "VIDEO MẪU", smpVidD: "Video minh họa để xem trước. Video thật sẽ do đội ngũ ADMIN tải lên.", smpDone: "Bài mẫu: tiến độ không được lưu.", close: "Đóng",
      libT: "Thư viện Academy", libD: "Tài liệu đầu tư của Academy: cẩm nang miễn phí cho mọi người và tài liệu chuyên sâu cho thành viên.", libFree: "Cẩm nang miễn phí", libFreeD: "Đọc ngay, không cần gói.", libMem: "Tài liệu thành viên Academy", libMemD: "Đọc trong trình xem bảo mật của Academy. Thành viên có gói mở được toàn bộ kho.", libRead: "Đọc", libOpen: "Đọc trong Academy", libLock: "Mở khóa trong Academy", libSmp: "Tài liệu MẪU để xem trước giao diện, chưa phải nội dung thật.", libPages: "trang", libOwn: "ĐÃ MỞ", libGo: "Xem các gói Academy",
      sbSite: "Về trang WISTONE", sbLang: "English", contK: "HỌC TIẾP", doneK: "Đã hoàn thành lộ trình", learning: "Đang học",
    },
    en: {
      title: "Supreme classroom", sub: "Learn through videos by the ADMIN team. One key idea per lesson; learn steadily until it becomes a habit.", back: "← Back to Supreme Lounge", loading: "Loading…", err: "Could not load the classroom. Please reload.",
      tLearn: "Classroom", tExp: "Rank & EXP", tComm: "Community", sbHome: "Home", sbCont: "Continue", sbCm: "COMMUNITY", sbForum: "Supreme Lounge", sbChat: "Group chat", sbLib: "Academy library", sbComp: "COMPETE", sbAcad: "Academy", sbUp: "Upgrade to SUPREME", sbMem: "SUPREME", sbFree: "FREE", sbBrand: "SUPREME CLASSROOM",
      signIn: "Sign in with Google", out: "Sign out", join: "Unlock Supreme", plans: "See the Supreme plans",
      gm: "Good morning", gn: "Good day", ga: "Good afternoon", ge: "Good evening", guest: "there", welcome: "Welcome to the Supreme classroom", welcomeD: "Try the free lessons right now. Sign in to save progress and earn EXP.",
      prog: "You have completed {a}/{b} lessons", cont: "CONTINUE", start: "START", contBtn: "Continue", startBtn: "Start learning", review: "Review from the start", allDone: "You have completed every available lesson. Come back when new ones arrive.",
      sLevel: "LEVELS", mDone: "LESSONS COMPLETED", mDoneD: "Out of the lessons open to you", mMin: "MINUTES LEARNED", mMinD: "From completed lessons", mOpen: "IN PROGRESS", mOpenD: "Opened, not finished", mExp: "MY EXP", mExpD: "Lessons + Lounge contributions", libNone: "Member documents are being updated. Real documents posted by ADMIN will appear here.", sLessons: "LESSONS", sHours: "HOURS OF VIDEO", sNew: "NEW IN 30 DAYS", sLevelD: "A path by level", sLessonsD: "In the path", sHoursD: "Total length", sNewD: "Updated regularly",
      lvl: "Level {n}", lvlProg: "{a}/{b} lessons", fresh: "New", done: "Done", free: "Free", pro: "SUPREME", min: "min", empty: "Content is being prepared. The first lesson will appear here.", emptyLib: "Read the free Academy library", emptyAdm: "No lessons yet. Add them in Admin > Supreme lessons.", adm: "Manage lessons",
      markDone: "Mark as done", markWait: "Watch {s} more seconds to mark", markUndo: "Undo", next: "Next lesson", prev: "Previous", list: "Lesson list", vidErr: "This video could not be opened. Reload or tell the admin.", draft: "Draft", gotExp: "+{n} EXP",
      upP: "1-year plan from {a} (≈ {v} VND) · lifetime {b}. Pay by QR, unlocks automatically.", upT: "Unlock the full path", upD: "{n} valuable lessons are still locked. Unlock Supreme to keep watching, earn EXP and join the community.", upB: "Unlock now",
      lkT: "This lesson is for Supreme members", lkD: "You are previewing for free. Unlock Supreme to keep watching this lesson and the whole path.", lkG: "Sign in to watch this free lesson", lkB: "Unlock to keep watching",
      ck: "Start your journey", ck1: "Sign in", ck2: "Watch a lesson", ck3: "Finish a lesson to earn EXP", ck4: "Visit the discussion", ck5: "Unlock Supreme", ck6: "Join the Supreme chat", ckOf: "{a}/{b} steps",
      xT: "Rank & EXP", xRank: "RANK {n}", xTo: "{n} EXP to rank {m}", xMax: "You have reached the top rank", xTotal: "Total EXP", xLad: "Ranks", xHist: "Completed lessons", xNone: "No lesson completed yet. Finish one to earn EXP.", xNote: "EXP comes from lessons you complete and from Supreme Lounge activity: new topic +15, reply +5, receiving a reply +3 (up to 60 EXP a day from the Lounge). Rank 9 Legend needs 8,000 EXP and is for the most consistent members.",
      ranks: ["Newcomer", "Apprentice", "Observer", "Disciplined", "Value hunter", "Strategist", "Cash-flow master", "Grandmaster", "Legend"],
      luT: "LEVEL UP!", luD: "You reached rank {n}: {name}", luB: "Keep learning",
      cT: "The Supreme community", cD: "A place to discuss, ask questions and learn with other members. No trade signals, only thinking and discipline.",
      cForum: "Supreme Lounge", cForumD: "Post, ask questions and read announcements from the ADMIN team in the Supreme Lounge.", cForumB: "Open discussion",
      cChat: "Supreme group chat", cChatD: "Quick conversation with other members in a private group.", cChatB: "Open group chat", cChatNone: "The admin has not set the chat link yet.", chT: "Supreme chat room", chD: "Talk with Supreme members right inside the classroom. New messages appear instantly, no reload needed.", chPh: "Type a message… (Enter to send, Shift+Enter for a new line)", chSend: "Send", chEmpty: "No messages yet. Start the conversation.", chErr: "Could not load the chat room. Please try again later.", chLoad: "Loading messages…", chDel: "Delete message", chExt: "External group chat", chRule: "No trading signals, no advertising, be respectful. ADMIN may remove messages that break the rules.", chFail: "Not sent: ", sbLearnH: "LEARNING", sbKh: "Community feed", khD: "Investing Q&A, company research, position reviews and structured debate.", khB: "Open the feed", sbJournal: "Investment journal", discuss: "Discuss this lesson", discussSee: "See discussions", sbMemH: "MEMBERSHIP", sbGrowH: "GROWTH", sbBen: "My benefits", sbPart: "Partner program", sbJn: "Trading journal", bT: "My benefits", bD: "Every plan and document you own, how long it lasts and where to use it. Read live from your purchase records.", bLoad: "Loading your benefits…", bErr: "Could not load your benefits. Please try again later.", bNone: "You do not have a plan yet. See the Supreme and Academy plans to get started.", bSee: "See plans", bActive: "Active", bExp: "Expired", bLife: "Lifetime", bUntil: "Until {d} · {n} days left", bEnded: "Expired on {d}", bUse: "Open", bRenew: "Renew", bSoon: "Ending soon", bInc: "Includes", bSup: ["The full Supreme classroom", "Supreme Lounge and ADMIN announcements", "The Supreme chat room", "The bundled Academy library"], bAca: ["Academy documents for your plan level", "A secure reader on any device"], bDoc: "Single document", bTier: { m3: "3-month plan", m6: "6-month plan", y1: "1-year plan" }, bPartT: "Partner program", bPart: { none: "Refer WISTONE and earn commission under the published policy.", pending: "Your application is under review.", approved: "You are an active partner.", suspended: "Your partner account is paused.", rejected: "Your application was not approved." }, bPartGo: { none: "Apply to be a partner", other: "Open partner page" }, bSign: "Sign in to see your benefits.",
      risk: "Content is educational and shares the team's views; it is not advice or a recommendation to buy or sell, and no profit is promised. Videos are for members only and must not be copied or shared.",
      newT: "Recently added", newN: "{n} lessons in 30 days", pathK: "LEARNING PATH", pathT: "A {n}-level journey", pathGo: "Open the classroom", pathSee: "See the path", lvlSum: "{n} lessons · {m} min",
      meT: "My progress", meD: "Finish each lesson to earn EXP and rank up. Supreme members get the whole path and the community.", meGo: "See Rank & EXP",
      annT: "Announcements", annAll: "See all", annNone: "No announcements yet. New posts will appear here.", annLock: "Announcements from the ADMIN team are for Supreme members only.",
      upK: "SUPREME", upL: ["All {n} lessons in the path", "Supreme Lounge: announcements and discussion", "A private members' group chat", "EXP, ranks and progress with the community"], upFrom: "From", upY: "/year",
      smpTag: "SAMPLE", prof: "Edit your profile", jGo: "See plans", smpNote: "These are SAMPLE lessons to preview the layout and how locking works. Real lessons posted by the ADMIN team replace them automatically.", smpVid: "SAMPLE VIDEO", smpVidD: "An illustrative video for preview. Real videos will be uploaded by the ADMIN team.", smpDone: "Sample lesson: progress is not saved.", close: "Close",
      libT: "Academy library", libD: "Academy investing documents: free guides for everyone and in-depth documents for members.", libFree: "Free guides", libFreeD: "Read now, no plan needed.", libMem: "Academy member documents", libMemD: "Read in Academy's secure viewer. Members with a plan open the whole library.", libRead: "Read", libOpen: "Read in Academy", libLock: "Unlock in Academy", libSmp: "SAMPLE documents to preview the layout, not real content yet.", libPages: "pages", libOwn: "UNLOCKED", libGo: "See Academy plans",
      sbSite: "Back to WISTONE", sbLang: "Tiếng Việt", contK: "CONTINUE", doneK: "Path completed", learning: "In progress",
    },
  };
  const t = k => T[lang()][k];
  const configured = window.supabase && /^https:\/\//i.test(AUTH.url) && AUTH.anonKey;
  let sb = null; if (configured) sb = window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) });
  if (sb && window.WC) WC.sb = sb;   // challenge.js dùng chung phiên này (thẻ voucher nổi)
  let session = null, ok = false, isAdm = false, lessons = [], prog = new Map(), state = "loading", media = "", vidErr = false, flash = "", chatUrl = "", anns = [], modal = null, gate = 0, gateTimer = null;

  /* BÀI HỌC MẪU: chỉ hiện khi bảng supreme_lessons chưa có bài nào (để xem trước giao diện); có bài thật là tự biến mất. Không ghi tiến độ cho bài mẫu. */
  const SAMPLE_LESSONS = [
    [1, "Bài 1 - Vì sao kỷ luật quan trọng hơn kiến thức", 12, true], [1, "Bài 2 - Lãi kép: kẻ thù của sự nóng vội", 9, true], [1, "Bài 3 - Quỹ khẩn cấp trước, đầu tư sau", 11, true], [1, "Bài 4 - Đọc báo cáo tài chính trong 20 phút", 20, false],
    [2, "Bài 5 - Dòng tiền tự do: thước đo giá trị thật", 18, false], [2, "Bài 6 - Dùng indicator tìm vùng giá trị", 22, false], [2, "Bài 7 - Quản trị rủi ro: quy mô vị thế", 15, false],
    [3, "Bài 8 - Tâm lý đám đông và chu kỳ thị trường", 17, false], [3, "Bài 9 - Xây danh mục theo xu hướng tương lai", 21, false], [3, "Bài 10 - Nhật ký đầu tư và tự đánh giá", 10, false],
  ].map((x, i) => ({ id: i + 1, level: x[0], pos: i, title: x[1], summary: "Bài học mẫu để xem trước giao diện lớp học Supreme.", duration_s: x[2] * 60, exp: 50, free: x[3], published: true, sample: true, created_at: new Date(Date.now() - i * 3 * 864e5).toISOString() }));
  let sampleMode = false, libDocs = null, libOwned = null;
  const chat = { st: "idle", rows: [], err: "", ch: null, draft: "", busy: false, note: "" };   // phòng chat Supreme (bảng chat_messages, v35)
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
  const CROWN = '<svg class="fm-crown" viewBox="0 0 34 26" aria-hidden="true"><path d="M2 8l7 6 8-11 8 11 7-6-3 15H5z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  /* ---------- tiện ích dữ liệu ---------- */
  const isDone = id => !!(prog.get(id) && prog.get(id).done);
  const canWatch = l => ok || !!l.free;
  const expOf = l => Math.max(0, Number(l.exp) || 0);
  const lessonExp = () => lessons.reduce((s, l) => s + (isDone(l.id) && canWatch(l) ? expOf(l) : 0), 0);
  let forumXp = 0;   // điểm tương tác Supreme Lounge, máy chủ tính (my_forum_xp)
  const totalExp = () => lessonExp() + forumXp;
  const rankOf = exp => { let r = 1; RANKS.forEach((x, i) => { if (exp >= x) r = i + 1; }); return r; };
  const rankName = n => (t("ranks")[n - 1]) || "";
  const mins = s => Math.max(1, Math.round((s || 0) / 60));
  const isFresh = l => Date.now() - new Date(l.created_at).getTime() < 30 * 864e5;
  const curId = () => { const m = /[#&]l=(\d+)/.exec(location.hash); return m ? Number(m[1]) : null; };
  const curTab = () => { const m = /[#&]t=(exp|community|unlock|class|library|benefits)/.exec(location.hash); return m ? m[1] : "learn"; };
  let offer = null;
  const spCtx = () => ({ sb, session, lang, login: doLogin, reload: () => load() });
  function doLogin() { try { sessionStorage.setItem("wc_after", "learn.html"); if (/^#(l=\d+|t=\w+)$/.test(location.hash)) sessionStorage.setItem("wc_lhash", location.hash); } catch (e) { } return sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.WC && WC.loginReturn ? WC.loginReturn("supreme") : location.href.split("#")[0] } }); }
  const byId = id => lessons.find(l => l.id === id);
  const flag = (k, v) => { try { if (v) localStorage.setItem("ln_" + k, "1"); else return localStorage.getItem("ln_" + k) === "1"; } catch (e) { } return false; };
  function nextTarget() {   // bài "học tiếp": mở gần nhất mà chưa xong, nếu không thì bài chưa xong đầu tiên
    const open = [...prog.entries()].filter(([id, p]) => !p.done && byId(id) && canWatch(byId(id))).sort((a, b) => new Date(b[1].opened_at) - new Date(a[1].opened_at))[0];
    if (open) return { lesson: byId(open[0]), started: true };
    const first = lessons.find(l => canWatch(l) && !isDone(l.id)); return first ? { lesson: first, started: prog.size > 0 } : null;
  }
  function thumb(l, big) {
    const lk = !canWatch(l), num = `<span class="ln-th-n">${esc(fill(t("lvl"), { n: l.level }))} · ${lessons.filter(x => x.level === l.level).findIndex(x => x.id === l.id) + 1}</span>`;
    const lkUi = lk ? `<span class="ln-lock">${ICON.lock}</span>` : `<span class="ln-play">${ICON.play}</span>`;
    const art = `<img src="img/sp/th-${String(((Math.abs(Number(l.id) || 1) - 1) % 16) + 1).padStart(2, "0")}.webp" alt="" loading="lazy" decoding="async">`;
    return `<div class="ln-th${big ? " is-big" : ""}${lk ? " is-lk" : ""}">${art}<i class="ln-th-bg" aria-hidden="true"></i>${num}${lkUi}${l.duration_s ? `<span class="ln-dur">${mins(l.duration_s)} ${esc(t("min"))}</span>` : ""}</div>`;
  }
  async function mediaFor(l) {
    vidErr = false; media = "";
    if (l.sample) { if (canWatch(l)) media = `<div class="ln-demo" style="--art:url(img/sp/th-${String(((l.id - 1) % 16) + 1).padStart(2, "0")}.webp)"><span class="ln-tag is-pro">${esc(t("smpVid"))}</span><button type="button" class="ln-demo-p" data-act="demo" aria-label="${esc(t("smpVid"))}">${ICON.play}</button><p>${esc(t("smpVidD"))}</p><div class="ln-demo-bar"><i></i><span>00:00 / ${String(Math.round(l.duration_s / 60)).padStart(2, "0")}:00</span></div></div>`; return; }
    if (!canWatch(l) || !session) return;
    try {
      const r = await sb.from("supreme_lesson_media").select("provider,ref").eq("lesson_id", l.id).maybeSingle();
      const m = r && r.data; if (!m) throw new Error("none");
      if (m.provider === "youtube" && /^[\w-]{6,20}$/.test(m.ref)) media = `<iframe src="https://www.youtube-nocookie.com/embed/${esc(m.ref)}?rel=0&modestbranding=1&playsinline=1" title="${esc(l.title)}" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      else if (m.provider === "vimeo" && /^\d{5,12}$/.test(m.ref)) media = `<iframe src="https://player.vimeo.com/video/${esc(m.ref)}?dnt=1" title="${esc(l.title)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
      else if (m.provider === "storage") {
        const s = await sb.storage.from("supreme-videos").createSignedUrl(m.ref, 3600);
        if (s.error || !s.data) throw new Error("sign");
        media = `<video controls playsinline controlsList="nodownload" preload="metadata" src="${esc(s.data.signedUrl)}"></video>`;
      } else throw new Error("bad");
    } catch (e) { vidErr = true; }
  }

  /* ---------- giao diện ---------- */
  const bg = () => '<div class="fm-bg" aria-hidden="true"><i class="fm-aur a1"></i><i class="fm-aur a2"></i></div>';
  const head = () => `<header class="fm-head"><div class="fm-crest">${CROWN}</div><div class="fm-head-t"><h1 class="fm-title">${esc(t("title"))}</h1><p class="fm-sub">${esc(t("sub"))}</p></div><div class="fm-head-r">${isAdm ? `<a class="fm-link" href="admin.html#lessons">${esc(t("adm"))}</a>` : ""}${session ? `<button type="button" class="fm-link" data-act="out">${esc(t("out"))}</button>` : ""}</div></header>`;
  const risk = () => `<p class="ln-risk">${esc(t("risk"))}</p>`;
  const tabs = cur => `<nav class="ln-tabs" aria-label="${esc(t("title"))}">${[["learn", "tLearn", "#"], ["exp", "tExp", "#t=exp"], ["community", "tComm", "#t=community"]].map(x => `<a href="${x[2]}" data-tab="${x[0]}" class="${cur === x[0] ? "is-cur" : ""}" ${cur === x[0] ? 'aria-current="page"' : ""}>${esc(t(x[1]))}</a>`).join("")}</nav>`;
  function greet() { const h = new Date().getHours(); return t(h < 11 ? "gm" : h < 14 ? "gn" : h < 18 ? "ga" : "ge"); }
  const PF = () => (window.WC && WC.profile) || null;
  function userName() { if (isAdm) return "WISTONE"; const pm = PF() && PF().me; if (pm && pm.display_name) return pm.display_name; const u = session && session.user || {}, m = u.user_metadata || {}; return m.name || m.full_name || (u.email ? u.email.split("@")[0] : "") || t("guest"); }
  const myPerson = () => Object.assign({ user_id: session && session.user.id, display_name: userName(), is_admin: isAdm, exp: totalExp(), plan: ok ? "sp1" : null }, (PF() && PF().me && !PF().me._missing) ? { avatar_path: PF().me.avatar_path } : {}, (PF() && PF().myRank && PF().myRank.plan) ? { plan: PF().myRank.plan } : {});
  const dateLabel = () => new Date().toLocaleDateString(lang() === "vi" ? "vi-VN" : "en-GB", { weekday: "long", day: "2-digit", month: "2-digit" }).toUpperCase();
  const signBtn = () => `<button type="button" class="fm-btn fm-btn-gold" data-act="in">${esc(t("signIn"))}</button>`;
  const unlockBtn = (k, cls) => `<a class="fm-btn ${cls || "fm-btn-gold"}" href="#t=unlock" data-unlock>${ICON.lock}${esc(t(k || "upB"))}</a>`;
  function cardHtml(l) {
    const d = isDone(l.id), lk = !canWatch(l);
    return `<a class="ln-card${d ? " is-done" : ""}${lk ? " is-lk" : ""}" href="#l=${l.id}" data-l="${l.id}">${thumb(l)}<div class="ln-cb"><div class="ln-tags">${!l.published ? `<span class="ln-tag is-draft">${esc(t("draft"))}</span>` : ""}${lk ? `<span class="ln-tag is-pro">${esc(t("pro"))}</span>` : l.free && !ok ? `<span class="ln-tag is-free">${esc(t("free"))}</span>` : ""}${isFresh(l) ? `<span class="ln-tag is-new">${esc(t("fresh"))}</span>` : ""}${d ? `<span class="ln-tag is-done">${ICON.check}${esc(t("done"))}</span>` : ""}</div><h4>${esc(l.title)}</h4></div></a>`;
  }
  function checklist() {
    const steps = [[!!session, "ck1"], [prog.size > 0, "ck2"], [lessons.some(l => isDone(l.id) && canWatch(l)), "ck3"], [flag("forum"), "ck4"], ok ? [flag("chat"), "ck6"] : [false, "ck5"]];
    const n = steps.filter(s => s[0]).length; if (n === steps.length) return "";
    return `<section class="ln-ck" aria-label="${esc(t("ck"))}"><div class="ln-ckh"><h3>${esc(t("ck"))}</h3><span>${esc(fill(t("ckOf"), { a: n, b: steps.length }))}</span></div><ol>${steps.map(s => `<li class="${s[0] ? "is-on" : ""}"><i>${s[0] ? ICON.check : ""}</i><span>${esc(t(s[1]))}</span></li>`).join("")}</ol></section>`;
  }
  const pctDone = () => { const openN = lessons.filter(canWatch).length, doneN = lessons.filter(l => isDone(l.id) && canWatch(l)).length; return { openN, doneN, pct: openN ? Math.round(doneN / openN * 100) : 0 }; };
  const priceTag = () => offer && offer.open === true && Number(offer.usd_sp1) > 0 ? { usd: "$" + Number(offer.usd_sp1).toLocaleString("en-US"), vnd: Number(offer.rate) > 0 ? (Math.round(offer.usd_sp1 * offer.rate / 1000) * 1000).toLocaleString("vi-VN") + " đ" : "" } : null;
  function heroHtml() {
    const total = lessons.length, { openN, doneN, pct } = pctDone(), nt = session ? nextTarget() : (lessons.find(canWatch) ? { lesson: lessons.find(canWatch), started: false } : null);
    const chips = `<div class="ln-hchips">${ok ? `<span class="ln-tag is-pro">${esc(t("sbMem"))}</span>` : `<span class="ln-tag is-free">${esc(t("sbFree"))}</span>`}<a class="ln-hlink" href="#lnPath" data-jump="lnPath">${esc(t("pathSee"))} ↓</a></div>`;
    const left = session ? `<p class="ln-date">${esc(dateLabel())}</p><h2 class="ln-hi">${esc(greet())}, <span>${esc(userName())}</span></h2><p class="ln-hp">${openN ? esc(fill(t("prog"), { a: doneN, b: openN })) : esc(t("sub"))}</p>${chips}`
      : `<p class="ln-date">${esc(dateLabel())}</p><h2 class="ln-hi">${esc(t("welcome"))}</h2><p class="ln-hp">${esc(t("welcomeD"))}</p><div class="ln-hcta">${signBtn()}</div>${chips}`;
    let right = "";
    if (nt) {
      const l = nt.lesson;
      right = `<div class="ln-feat"><a class="ln-feat-v" href="#l=${l.id}" data-l="${l.id}" aria-label="${esc(l.title)}">${thumb(l, true)}</a><div class="ln-nb"><span class="ln-k">${esc(t(nt.started ? "contK" : "start"))}</span><h3><a href="#l=${l.id}" data-l="${l.id}">${esc(l.title)}</a></h3><span class="ln-lvt">${esc(fill(t("lvl"), { n: l.level }))}</span><a class="ln-go" href="#l=${l.id}" data-l="${l.id}">${esc(t(nt.started ? "contBtn" : "startBtn"))} →</a>
        ${session && openN ? `<div class="ln-fp"><span>${esc(fill(t("prog"), { a: doneN, b: openN }))}</span><em>${esc(t("learning"))}</em><b>${pct}%</b></div><div class="ln-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>` : ""}</div></div>`;
    } else if (session && total && openN) right = `<div class="ln-feat is-end"><div class="ln-nb"><span class="ln-k">${esc(t("doneK"))}</span><h3>${esc(t("allDone"))}</h3><a class="ln-go" href="#l=${lessons[0].id}" data-l="${lessons[0].id}">${esc(t("review"))} →</a></div></div>`;
    return `<section class="ln-hero"><i class="ln-hero-art" aria-hidden="true"></i><div class="ln-hero-l">${left}</div>${right}</section>`;
  }
  function upsell() {
    if (ok) return ""; const n = lessons.filter(l => !l.free).length; if (!n) return "";
    const pr = offer && offer.open === true && Number(offer.usd_sp1) > 0 ? `<p class="ln-upp">${esc(fill(t("upP"), { a: "$" + Number(offer.usd_sp1).toLocaleString("en-US"), b: Number(offer.usd_spl) > 0 ? "$" + Number(offer.usd_spl).toLocaleString("en-US") : "—", v: Number(offer.rate) > 0 ? (Math.round(offer.usd_sp1 * offer.rate / 1000) * 1000).toLocaleString("vi-VN") : "…" }))}</p>` : "";
    return `<section class="ln-up"><span class="ln-up-i">${ICON.lock}</span><div><h3>${esc(t("upT"))}</h3><p>${esc(fill(t("upD"), { n }))}</p>${pr}</div>${unlockBtn("upB")}</section>`;
  }
  function statsHtml() {
    if (sampleMode) return "";   // không hiện số liệu dựng từ bài mẫu
    let rows;
    if (session) {   // số liệu CỦA HỘI VIÊN đang đăng nhập (supreme_progress), không phải số cố định
      const mine = lessons.filter(l => canWatch(l)), done = mine.filter(l => isDone(l.id)), learning = [...prog.entries()].filter(([id, p]) => !p.done && byId(id) && canWatch(byId(id))).length;
      const minsDone = Math.round(done.reduce((a, l) => a + (l.duration_s || 0), 0) / 60);
      rows = [[ICON.check, done.length + "/" + mine.length, "mDone", "mDoneD"], [ICON.clock, minsDone, "mMin", "mMinD"], [ICON.film, learning, "mOpen", "mOpenD"], [ICON.spark, totalExp(), "mExp", "mExpD"]];
    } else {
      const levels = [...new Set(lessons.map(l => l.level))], hours = lessons.reduce((a, l) => a + (l.duration_s || 0), 0) / 3600, fresh = lessons.filter(isFresh).length;
      rows = [[ICON.stack, levels.length, "sLevel", "sLevelD"], [ICON.film, lessons.length, "sLessons", "sLessonsD"], [ICON.clock, hours.toFixed(1).replace(/\.0$/, ""), "sHours", "sHoursD"], [ICON.spark, fresh, "sNew", "sNewD"]];
    }
    return `<ul class="ln-stats">${rows.map(s => `<li><span class="ln-si">${s[0]}</span><b>${esc(s[1])}</b><span class="ln-sk">${esc(t(s[2]))}</span><span class="ln-sd">${esc(t(s[3]))}</span></li>`).join("")}</ul>`;
  }
  function meHtml() {
    const exp = totalExp(), r = rankOf(exp), nx = RANKS[r], lo = RANKS[r - 1], pct = nx ? Math.round((exp - lo) / (nx - lo) * 100) : 100;
    return `<section class="ln-me"><div class="ln-me-t"><h2 class="ln-h2">${esc(t("meT"))}</h2><p class="ln-hp">${esc(t("meD"))}</p></div>
      ${session ? `<div class="ln-me-r"><div class="ln-badge" aria-hidden="true">${r}</div><div class="ln-me-x"><p class="ln-k">${esc(fill(t("xRank"), { n: r }))} · ${esc(rankName(r))}</p><div class="ln-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div><p class="ln-fine">${exp} EXP · ${nx ? esc(fill(t("xTo"), { n: nx - exp, m: r + 1 })) : esc(t("xMax"))}</p></div></div>` : ""}
      <div class="ln-me-a">${ok ? `<a class="fm-btn fm-btn-ghost" href="#t=exp" data-tab="exp">${esc(t("meGo"))} →</a>` : unlockBtn("sbUp")}</div></section>`;
  }
  function newHtml() {
    const list = [...lessons].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 12); if (!list.length) return "";
    const n = lessons.filter(isFresh).length, fmt = d => new Date(d).toLocaleDateString(lang() === "vi" ? "vi-VN" : "en-GB", { day: "2-digit", month: "2-digit" });
    return `<section class="ln-new" aria-labelledby="lnNewT"><div class="ln-sech"><h2 class="ln-h2" id="lnNewT">${esc(t("newT"))}</h2><span class="ln-k">${esc(fill(t("newN"), { n }))}</span><span class="ln-arr"><button type="button" data-scroll="-1" aria-label="‹">‹</button><button type="button" data-scroll="1" aria-label="›">›</button></span></div>
      <div class="ln-rail" tabindex="0">${list.map(l => { const lk = !canWatch(l); return `<a class="ln-rc${lk ? " is-lk" : ""}" href="#l=${l.id}" data-l="${l.id}">${thumb(l)}<h4>${esc(l.title)}</h4><p>${lk ? `<span class="ln-tag is-pro">${esc(t("pro"))}</span>` : isFresh(l) ? `<span class="ln-tag is-new">${esc(t("fresh"))}</span>` : l.free && !ok ? `<span class="ln-tag is-free">${esc(t("free"))}</span>` : ""}<time>${esc(fmt(l.created_at))}</time></p></a>`; }).join("")}</div></section>`;
  }
  function pathHtml() {
    const levels = [...new Set(lessons.map(l => l.level))].sort((a, b) => a - b), nt = session ? nextTarget() : null, curLv = nt ? nt.lesson.level : levels[0];
    const lv = n => { const ls = lessons.filter(l => l.level === n), a = ls.filter(l => isDone(l.id) && canWatch(l)).length, m = Math.round(ls.reduce((s, l) => s + (l.duration_s || 0), 0) / 60), lk = ls.every(l => !canWatch(l));
      return `<li class="ln-pl${a === ls.length ? " is-done" : ""}"><span class="ln-pnum" aria-hidden="true">${a === ls.length ? ICON.check : n}</span><details class="ln-pd"${n === curLv ? " open" : ""}><summary><span class="ln-k">LEVEL ${String(n).padStart(2, "0")}${lk ? ` <span class="ln-tag is-pro">${esc(t("pro"))}</span>` : ""}</span><b>${esc(fill(t("lvl"), { n }))}</b><small>${esc(fill(t("lvlSum"), { n: ls.length, m }))} · ${esc(fill(t("lvlProg"), { a, b: ls.length }))}</small></summary>
        <ol class="ln-rows">${ls.map((l, i) => { const w = canWatch(l), d = isDone(l.id) && w; return `<li><a href="#l=${l.id}" data-l="${l.id}" class="${d ? "is-done" : ""}${w ? "" : " is-lk"}"><i>${d ? ICON.check : String(i + 1).padStart(2, "0")}</i><span>${esc(l.title)}</span>${isFresh(l) ? `<em class="ln-tag is-new">${esc(t("fresh"))}</em>` : ""}<time>${l.duration_s ? esc(mins(l.duration_s) + "′") : ""}</time><b aria-hidden="true">${w ? ICON.play : ICON.lock}</b></a></li>`; }).join("")}</ol></details></li>`; };
    return `<section class="ln-path" id="lnPath"><div class="ln-sech"><div><span class="ln-k">${esc(t("pathK"))}</span><h2 class="ln-h2">${esc(fill(t("pathT"), { n: levels.length }))}</h2></div><a class="ln-hlink" href="#t=class" data-tab="class">${esc(t("pathGo"))} →</a></div><ol class="ln-tl">${levels.map(lv).join("")}</ol></section>`;
  }
  function upBox() {
    if (ok) return ""; const pt = priceTag();
    return `<section class="ln-upbox"><i class="ln-upbox-art" aria-hidden="true"></i><span class="ln-tag is-pro">${esc(t("upK"))}</span><h3>${esc(t("upT"))}</h3><ul>${t("upL").map(x => `<li>${ICON.check}<span>${esc(fill(x, { n: lessons.length }))}</span></li>`).join("")}</ul>
      ${pt ? `<p class="ln-upbox-p"><small>${esc(t("upFrom"))}</small> <b>${esc(pt.usd)}</b><small>${esc(t("upY"))}</small>${pt.vnd ? ` <span>≈ ${esc(pt.vnd)}</span>` : ""}</p>` : ""}${unlockBtn("plans", "fm-btn-gold ln-upbox-b")}</section>`;
  }
  function annHtml() {
    const fmt = d => new Date(d).toLocaleDateString(lang() === "vi" ? "vi-VN" : "en-GB");
    const body = !ok ? `<p class="ln-ann-e">${ICON.lock}<span>${esc(t("annLock"))}</span></p>` : anns.length ? `<ul class="ln-ann-l">${anns.map(a => `<li><a href="forum.html" data-flag="forum"><b>${esc(a.title || "")}</b><time>${esc(fmt(a.created_at))}</time></a></li>`).join("")}</ul>` : `<p class="ln-ann-e">${esc(t("annNone"))}</p>`;
    return `<section class="ln-ann"><div class="ln-sech"><h3><span class="ln-ann-i">${ICON.forum}</span>${esc(t("annT"))}</h3>${ok ? `<a class="ln-hlink" href="forum.html" data-flag="forum">${esc(t("annAll"))} →</a>` : ""}</div>${body}</section>`;
  }
  function emptyBox() { return `<div class="ln-empty-box"><p class="ln-empty">${esc(t(isAdm ? "emptyAdm" : "empty"))}</p>${isAdm ? "" : `<div class="ln-empty-act"><a class="fm-btn fm-btn-gold" href="#t=unlock" data-unlock>${esc(t("bSee"))}</a><a class="fm-btn fm-btn-ghost" href="library.html">${esc(t("emptyLib"))}</a></div>`}</div>`; }
  function learnTab() {
    if (!lessons.length) return emptyBox();
    return (sampleMode ? `<p class="ln-smp">${esc(t("smpNote"))}</p>` : "") + heroHtml() + statsHtml() + meHtml() + newHtml() + `<div class="ln-two"><div class="ln-two-l">${pathHtml()}</div><div class="ln-two-r">${upBox()}${annHtml()}${checklist()}</div></div>`;
  }
  // Ảnh bìa tài liệu thành viên: chọn theo chủ đề (tiêu đề), không theo thứ tự. Ảnh dọc độ phân giải cao, hợp khung thẻ dọc.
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
      libDocs = p && !p.error && Array.isArray(p.data) ? p.data : [];
      ((en && en.data) || []).forEach(r => { if (!r.expires_at || new Date(r.expires_at).getTime() > Date.now()) libOwned.add(r.product_id); });
      if (isAdm) libOwned.add("plan-all");
    } catch (e) { }
    paint();
  }
  function classTab() {
    if (!lessons.length) return emptyBox();
    const levels = [...new Set(lessons.map(l => l.level))].sort((a, b) => a - b);
    const groups = levels.map(n => { const ls = lessons.filter(l => l.level === n), a = ls.filter(l => isDone(l.id) && canWatch(l)).length;
      return `<section class="ln-lv"><div class="ln-lh"><h3>${esc(fill(t("lvl"), { n }))}</h3><span>${esc(fill(t("lvlProg"), { a, b: ls.length }))}</span><i class="ln-lbar"><b style="width:${Math.round(a / ls.length * 100)}%"></b></i></div><div class="ln-grid">${ls.map(cardHtml).join("")}</div></section>`; }).join("");
    return (sampleMode ? `<p class="ln-smp">${esc(t("smpNote"))}</p>` : "") + `<header class="ln-ch"><span class="ln-k">${esc(t("pathK"))}</span><h2 class="ln-h2">${esc(t("title"))}</h2><p class="ln-hp">${esc(t("sub"))}</p></header>` + upsell() + groups;
  }
  function expTab() {
    const exp = totalExp(), r = rankOf(exp), nx = RANKS[r], lo = RANKS[r - 1], pct = nx ? Math.round((exp - lo) / (nx - lo) * 100) : 100;
    const hist = lessons.filter(l => isDone(l.id) && canWatch(l));
    return `<section class="ln-xp"><div class="ln-xp-h"><div class="ln-badge" aria-hidden="true">${r}</div><div><p class="ln-k">${esc(fill(t("xRank"), { n: r }))}</p><h2>${esc(rankName(r))}</h2><p class="ln-hp">${nx ? esc(fill(t("xTo"), { n: nx - exp, m: r + 1 })) : esc(t("xMax"))}</p></div><div class="ln-xp-n"><b>${exp}</b><span>${esc(t("xTotal"))}</span></div></div>
      <div class="ln-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
      <h3 class="ln-h3">${esc(t("xLad"))}</h3><ol class="ln-lad">${RANKS.map((x, i) => `<li class="${exp >= x ? "is-on" : ""}${i + 1 === r ? " is-cur" : ""}"><i>${i + 1}</i><span>${esc(rankName(i + 1))}</span><em>${x} EXP</em></li>`).join("")}${isAdm ? `<li class="is-on is-cur ln-lad-top"><i>★</i><span>${esc(PF() ? PF().lvName(10) || (document.documentElement.lang === "en" ? "Supreme Founder" : "Tối Thượng") : "Tối Thượng")}</span><em>ADMIN</em></li>` : ""}</ol>
      <h3 class="ln-h3">${esc(t("xHist"))}</h3>${hist.length ? `<ul class="ln-hist">${hist.map(l => `<li><a href="#l=${l.id}" data-l="${l.id}">${esc(l.title)}</a><b>${esc(fill(t("gotExp"), { n: expOf(l) }))}</b></li>`).join("")}</ul>` : `<p class="ln-hp">${esc(t("xNone"))}</p>`}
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
    const nt = session ? nextTarget() : null;
    const it = (href, ic, label, on, extra, attrs) => `<a href="${href}" class="ln-sbi${on ? " is-cur" : ""}" ${on ? 'aria-current="page"' : ""} ${attrs || ""}>${ic}<span>${esc(label)}</span>${extra || ""}</a>`;
    const nm = userName(), mem = ok ? t("sbMem") : t("sbFree");
    return `<aside class="ln-sb" aria-label="${esc(t("title"))}"><div class="ln-sbb"><img src="img/logo-96.webp" alt="" width="26" height="40"><div><b>WISTONE</b><span>${esc(t("sbBrand"))}</span></div><button type="button" class="ln-sblang" data-act="lang" title="${esc(t("sbLang"))}">${GLOBEI}<span>${lang() === "vi" ? "EN" : "VI"}</span></button></div>
      <nav class="ln-sbn"><div class="ln-sbg">
        ${it("#", HOMEI, t("sbHome"), cur === "learn", "", 'data-tab="learn"')}</div>
        <p class="ln-sbh">${esc(t("sbLearnH"))}</p><div class="ln-sbg">
        ${it("#t=class", ICON.film, t("tLearn"), cur === "class", nt ? `<em class="ln-sbp">${esc(t("sbCont"))}</em>` : "", 'data-tab="class"')}
        ${it("#t=library", BOOKI, t("sbLib"), cur === "library", "", 'data-tab="library"')}</div>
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
      <div class="ln-sbf">${ok ? "" : `<a class="ln-sbup${cur === "unlock" ? " is-cur" : ""}" href="#t=unlock" data-unlock>${CROWN}<span>${esc(t("sbUp"))}</span></a>`}
        ${session ? `<div class="ln-sbrow"><div class="ln-sbu"><button type="button" class="ln-sbme" data-act="profile" title="${esc(t("prof"))}">${PF() ? PF().avatarHtml(myPerson(), 40) : `<i>${esc(nm.charAt(0).toUpperCase())}</i>`}<div><b class="pf-name ${PF() ? PF().rank(myPerson()).cls : ""}">${esc(nm)}</b><span class="${ok ? "is-pro" : ""}">${isAdm ? "ADMIN" : esc(mem)}</span></div></button></div><span class="ln-ntslot" data-nt-slot></span></div>${isAdm ? `<a class="ln-sba" href="admin.html#lessons">${esc(t("adm"))}</a>` : ""}` : `<button type="button" class="fm-btn fm-btn-gold ln-sbin" data-act="in">${esc(t("signIn"))}</button>`}</div></aside>`;
  }
  function shell(inner, cur) { return `<div class="ln-app">${sidebar(cur)}<div class="ln-am"><h1 class="fm-title ln-sr">${esc(t("title"))}</h1>${inner}</div></div>`; }
  function unlockTab() { return `<section class="ln-unlock" aria-label="${esc(t("sbUp"))}"><div id="spJoin"></div></section>`; }
  function homeView() {
    const cur = curTab();
    return `<div class="fm-wrap ln-wrap">${bg()}${shell((cur === "exp" ? expTab() : cur === "community" ? commTab() : cur === "unlock" ? unlockTab() : cur === "class" ? classTab() : cur === "library" ? libraryTab() : cur === "benefits" ? benefitsTab() : learnTab()) + risk(), cur)}</div>`;
  }
  function lessonView(l) {
    const lv = lessons.filter(x => x.level === l.level), i = lessons.findIndex(x => x.id === l.id), prev = lessons[i - 1], next = lessons[i + 1], d = isDone(l.id), watch = canWatch(l);
    const side = `<aside class="ln-side" aria-label="${esc(t("list"))}"><h4>${esc(fill(t("lvl"), { n: l.level }))}</h4><ol>${lv.map((x, k) => `<li><a href="#l=${x.id}" data-l="${x.id}" class="${x.id === l.id ? "is-cur" : ""}${isDone(x.id) ? " is-done" : ""}${canWatch(x) ? "" : " is-lk"}" ${x.id === l.id ? 'aria-current="true"' : ""}><i>${isDone(x.id) && canWatch(x) ? ICON.check : canWatch(x) ? k + 1 : ICON.lock}</i><span>${esc(x.title)}</span><em>${x.duration_s ? mins(x.duration_s) + "′" : ""}</em></a></li>`).join("")}</ol></aside>`;
    const player = !watch ? `<div class="ln-lkbox"><span class="ln-up-i">${ICON.lock}</span><h3>${esc(t("lkT"))}</h3><p>${esc(t("lkD"))}</p>${unlockBtn("lkB")}</div>`
      : !session ? `<div class="ln-lkbox"><span class="ln-up-i">${ICON.play}</span><h3>${esc(t("lkG"))}</h3>${signBtn()}</div>`
      : vidErr ? `<p class="ln-verr">${esc(t("vidErr"))}</p>` : media;
    const act = watch && session ? `<button type="button" class="fm-btn ${d ? "fm-btn-ghost" : "fm-btn-gold"}" data-act="done" ${!d && gate > 0 ? "disabled" : ""}>${d ? ICON.check + esc(t("markUndo")) : esc(gate > 0 ? fill(t("markWait"), { s: gate }) : t("markDone"))}</button>${flash ? `<span class="ln-flash" role="status">${esc(flash)}</span>` : ""}` : "";
    return `<div class="fm-wrap ln-wrap">${bg()}${shell(`<p class="ln-crumb"><a href="learn.html" data-home>${esc(t("title"))}</a> › ${esc(fill(t("lvl"), { n: l.level }))}</p>
      <div class="ln-play-grid"><div class="ln-main"><div class="ln-video${watch && session ? "" : " is-box"}">${player}</div>
        <div class="ln-meta"><h2>${esc(l.title)}</h2>${l.summary ? `<p>${esc(l.summary)}</p>` : ""}${ok && !l.sample ? `<p class="ln-disc"><a class="fm-btn fm-btn-ghost" href="community.html#new=academy&amp;lesson=${l.id}">${ICON.chat}${esc(t("discuss"))}</a><a class="ln-hlink" href="community.html#lesson=${l.id}">${esc(t("discussSee"))} →</a></p>` : ""}</div>
        <div class="ln-act">${act}<span class="ln-pn">${prev ? `<a class="fm-btn fm-btn-ghost" href="#l=${prev.id}" data-l="${prev.id}">← ${esc(t("prev"))}</a>` : ""}${next ? `<a class="fm-btn fm-btn-gold" href="#l=${next.id}" data-l="${next.id}">${esc(t("next"))} →</a>` : ""}</span></div></div>${side}</div>${risk()}`, "class")}</div>`;
  }
  function modalHtml() {
    if (!modal) return "";
    if (modal.join) return `<div class="ln-modal ln-jm" role="dialog" aria-modal="true" aria-label="${esc(t("sbUp"))}" data-modal><div class="ln-jmc"><button type="button" class="ln-jx" data-act="close" aria-label="${esc(t("close"))}">×</button>${modal.title ? `<div class="ln-jl"><span class="ln-up-i">${ICON.lock}</span><div><b>${esc(t("lkT"))}</b><small>${esc(modal.title)}</small></div><button type="button" class="fm-btn fm-btn-gold ln-jgo" data-act="plans">${esc(t("jGo"))} ↓</button></div>` : ""}<div id="spJoinM"></div></div></div>`;
    return `<div class="ln-modal" role="dialog" aria-modal="true" aria-labelledby="lnMt" data-modal><div class="ln-mc"><div class="ln-badge is-big" aria-hidden="true">${modal.rank}</div><p class="ln-k" id="lnMt">${esc(t("luT"))}</p><h2>${esc(fill(t("luD"), { n: modal.rank, name: rankName(modal.rank) }))}</h2><p class="ln-hp">${esc(fill(t("gotExp"), { n: modal.gain }))} · ${esc(t("xTotal"))} ${modal.total}</p><button type="button" class="fm-btn fm-btn-gold" data-act="close">${esc(t("luB"))}</button></div></div>`;
  }
  function paint() {
    if (!configured) { root.innerHTML = `<div class="fm-wrap ln-wrap"><p class="ln-empty">${esc(t("err"))}</p></div>`; return; }
    if (state === "loading") { root.innerHTML = `<div class="fm-wrap ln-wrap">${bg()}<p class="ln-empty">${esc(t("loading"))}</p></div>`; return; }
    if (state === "error") { root.innerHTML = `<div class="fm-wrap ln-wrap">${bg()}<p class="ln-empty">${esc(t("err"))}</p></div>`; return; }
    const id = curId(), l = id && byId(id);
    root.innerHTML = l ? lessonView(l) : homeView(); host.innerHTML = modalHtml();
    { const cu = root.querySelector(".ln-sbi.is-cur"), nv = cu && cu.closest(".ln-sbn"); if (nv && nv.scrollWidth > nv.clientWidth + 4) nv.scrollLeft = Math.max(0, cu.offsetLeft - nv.offsetLeft - 16); }
    document.documentElement.classList.toggle("ln-lockscroll", !!(modal && modal.join));
    if (modal && modal.join && window.WC && WC.supreme) WC.supreme.join(document.getElementById("spJoinM"), spCtx());
    if (!l && curTab() === "unlock" && window.WC && WC.supreme) WC.supreme.join(document.getElementById("spJoin"), spCtx());
    if (!l && curTab() === "community") renderChat(true);
    if (window.WC && WC.notify) WC.notify.remount();
    const c = $('[data-act="close"]', host); if (c && !(modal && modal.join && modal.focused)) { c.focus(); if (modal && modal.join) modal.focused = true; }
  }

  /* ---------- dữ liệu ---------- */
  async function load() {
    try {
      const { data: s } = await sb.auth.getSession(); session = s && s.session; try { const h = sessionStorage.getItem("wc_lhash"); if (h) { sessionStorage.removeItem("wc_lhash"); if (session && (!location.hash || location.hash === "#")) history.replaceState(null, "", h); } } catch (e) { } ok = false; isAdm = false; prog = new Map(); chatUrl = ""; benSt = "idle"; ben = null;
      if (session) {
        const [f, a, ms, , fx] = await Promise.all([sb.rpc("forum_ok"), sb.rpc("is_admin"), sb.rpc("my_supreme"), PF() ? PF().load(sb, session) : null, sb.rpc("my_forum_xp").then(r => r, () => ({ error: 1 }))]); ok = !f.error && f.data === true; isAdm = !a.error && a.data === true; forumXp = fx && !fx.error && Number.isFinite(+fx.data) ? Math.max(0, +fx.data | 0) : 0;
        try { if (window.WC && WC.own && !ms.error) { const m = ms.data; const live = m && m.plan && m.active !== false; WC.own.set(live ? { s: m.plan, se: m.lifetime ? 0 : new Date(m.expires_at).getTime() } : { s: "", se: -1 }); } } catch (e) { }
        if (PF()) { PF().myRank = { is_admin: isAdm, plan: ms && !ms.error && ms.data && ms.data.active ? ms.data.plan : null }; if (!PF()._lnHooked) { PF()._lnHooked = true; PF().onChange(() => paint()); } }
      }
      const jobs = [sb.from("supreme_lessons").select("*").order("level").order("pos").order("id")];
      if (session) jobs.push(sb.from("supreme_progress").select("lesson_id,done,opened_at"));
      if (ok) jobs.push(sb.from("supreme_settings").select("value").eq("key", "chat_url").maybeSingle());
      const [ls, ps, cs] = await Promise.all(jobs);
      if (ls.error && session) throw ls.error; lessons = (!ls.error && ls.data) || [];   // khách chưa đăng nhập: máy chủ không cho đọc danh sách bài, hiện bài mẫu + nút đăng nhập thay vì báo lỗi
      sampleMode = !lessons.length && (!session || isAdm); if (sampleMode) lessons = SAMPLE_LESSONS.map(x => ({ ...x }));
      if (session) prog = new Map(((ps && ps.data) || []).map(p => [p.lesson_id, p]));
      if (ok && cs && cs.data) chatUrl = String(cs.data.value || "");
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
  function startGate(l) {
    clearInterval(gateTimer); gate = 0;
    if (!l || !session || !canWatch(l) || isDone(l.id) || l.sample) return;
    gate = Math.max(5, Math.min(120, Math.round((l.duration_s || 0) * 0.3)));
    gateTimer = setInterval(() => {
      gate = Math.max(0, gate - 1); const b = $('[data-act="done"]', root); if (!b) return clearInterval(gateTimer);
      if (gate > 0) b.textContent = fill(t("markWait"), { s: gate }); else { b.disabled = false; b.textContent = t("markDone"); clearInterval(gateTimer); }
    }, 1000);
  }
  async function route() {
    const id = curId(), l = id && byId(id);
    clearInterval(gateTimer); gate = 0; flash = "";
    if (l) { await mediaFor(l); startGate(l); touch(l); }
    if (curTab() === "library") loadLib();
    if (curTab() === "benefits") loadBen();
    paint();
    if (!l && curTab() === "community") loadChat();
    if (l || curTab() !== "learn") window.scrollTo({ top: Math.max(0, root.offsetTop - 70), behavior: "smooth" });
  }
  async function touch(l) {   // ghi nhận "đã mở bài" để biết học tiếp ở đâu; lỗi ghi không chặn việc xem
    if (!session || !canWatch(l) || l.sample) return; const cur = prog.get(l.id);
    const row = { user_id: session.user.id, lesson_id: l.id, done: !!(cur && cur.done), opened_at: new Date().toISOString() };
    prog.set(l.id, row); try { await sb.from("supreme_progress").upsert(row, { onConflict: "user_id,lesson_id" }); } catch (e) { }
  }
  async function toggleDone() {
    const l = byId(curId()); if (!l || !session || !canWatch(l)) return; const cur = prog.get(l.id), done = !(cur && cur.done);
    if (l.sample) { flash = t("smpDone"); paint(); setTimeout(() => { flash = ""; const f = $(".ln-flash", root); if (f) f.remove(); }, 2500); return; }
    if (done && gate > 0) return;
    const before = totalExp(), row = { user_id: session.user.id, lesson_id: l.id, done, opened_at: (cur && cur.opened_at) || new Date().toISOString() };
    const r = await sb.from("supreme_progress").upsert(row, { onConflict: "user_id,lesson_id" });
    if (!r.error) {
      prog.set(l.id, row); const after = totalExp();
      if (done) { flash = fill(t("gotExp"), { n: expOf(l) }); if (rankOf(after) > rankOf(before)) modal = { rank: rankOf(after), gain: expOf(l), total: after }; } else flash = "";
    }
    paint(); setTimeout(() => { flash = ""; const f = $(".ln-flash", root); if (f) f.remove(); }, 2500);
  }
  function closeModal() { const wasJoin = modal && modal.join; modal = null; paint(); if (wasJoin && ok) route(); }
  const onClick = e => {
    const a = e.target.closest("[data-act]"), act = a && a.dataset.act, fl = e.target.closest("[data-flag]");
    if (fl) flag(fl.dataset.flag, 1);
    const jp = e.target.closest("[data-jump]"); if (jp) { e.preventDefault(); const el = document.getElementById(jp.dataset.jump); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const sc = e.target.closest("[data-scroll]"); if (sc) { const r = $(".ln-rail", root); if (r) r.scrollBy({ left: Number(sc.dataset.scroll) * Math.max(240, r.clientWidth * .8), behavior: "smooth" }); return; }
    if (act === "lang") { const nl = lang() === "vi" ? "en" : "vi"; try { if (typeof I18N !== "undefined") I18N.set(nl, true); } catch (e2) { } const u = window.WC && WC.langSwitch && WC.langSwitch(nl); if (u) location.assign(u); return; }
    if (!ok) {   // người chưa có quyền: bấm bài khóa hoặc nút mở khóa thì bật bảng đăng ký Supreme ngay tại chỗ
      const ll = e.target.closest("[data-l]"), lk = ll && byId(Number(ll.dataset.l)), un = e.target.closest("[data-unlock]");
      if ((lk && !canWatch(lk)) || (un && !un.classList.contains("ln-sbup"))) { e.preventDefault(); modal = { join: true, title: lk ? lk.title : "" }; paint(); return; }
    }
    const cd = e.target.closest("[data-cdel]"); if (cd) { delChat(Number(cd.dataset.cdel)); return; }
    if (act === "plans") { const pl = document.querySelector("#spJoinM #spPlans"); if (pl) pl.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (act === "demo") { const d = e.target.closest(".ln-demo"); if (d) d.classList.toggle("is-on"); return; }
    if (act === "in") doLogin();
    else if (act === "profile") { if (PF()) PF().edit(); }
    else if (act === "out") (window.WC && WC.logout ? WC.logout(sb) : sb.auth.signOut());
    else if (act === "done") toggleDone();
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
