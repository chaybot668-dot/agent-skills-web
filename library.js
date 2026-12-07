/* =====================================================================
   WISTONE CAPITAL — Thư viện đầu tư (kho tài liệu đọc trực tuyến)
   Thêm tài liệu: thêm một đối tượng vào DOCS bên dưới (id, cat, num, read, upd, title, sum, blocks, take).
   Mỗi chuỗi có hai ngôn ngữ {vi, en}. Khối nội dung (blocks): h = tiêu đề, p = đoạn, ul/ol = danh sách, tbl = bảng, note = ghi chú, dl = nút tải.
   Chỉ viết nội dung giáo dục: không hứa lợi nhuận, không khuyến nghị mua/bán một tài sản cụ thể.
   ===================================================================== */
(function library() {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const grid = $("#libGrid"), filters = $("#libFilters"), reader = $("#libReader"), body = $("#libRBody");
  const tools = $("#libTools"), levelsEl = $("#libLevels"), search = $("#libSearch"), status = $("#libStatus");
  if (!grid || !reader) return;

  const L = {
    read: { vi: "phút đọc", en: "min read" },
    upd: { vi: "Cập nhật", en: "Updated" },
    open: { vi: "Đọc tài liệu", en: "Read document" },
    all: { vi: "Tất cả", en: "All" },
    back: { vi: "Thư viện", en: "Library" },
    close: { vi: "Đóng", en: "Close" },
    prev: { vi: "Tài liệu trước", en: "Previous" },
    next: { vi: "Tài liệu tiếp theo", en: "Next" },
    take: { vi: "Điểm cốt lõi", en: "Key takeaways" },
    more: { vi: "Xem thêm", en: "See more" },
    docs: { vi: "tài liệu", en: "documents" },
    less: { vi: "Thu gọn thư viện", en: "Collapse library" },
    comm: { vi: "Thảo luận chủ đề này trong cộng đồng", en: "Discuss this topic in the community" },
    lvlAll: { vi: "Mọi cấp độ", en: "All levels" },
    lvl: { beginner: { vi: "Người mới", en: "Beginner" }, intermediate: { vi: "Trung cấp", en: "Intermediate" }, advanced: { vi: "Nâng cao", en: "Advanced" } },
    ph: { vi: "Tìm chủ đề, ví dụ: lãi kép, đòn bẩy, OKX…", en: "Search topics, e.g. compounding, leverage, OKX…" },
    sLabel: { vi: "Tìm trong thư viện", en: "Search the library" },
    shown: { vi: "Hiển thị", en: "Showing" },
    of: { vi: "trên", en: "of" },
    clear: { vi: "Xóa bộ lọc", en: "Clear filters" },
    none: { vi: "Không có tài liệu phù hợp. Hãy thử từ khóa khác hoặc xóa bộ lọc.", en: "No matching documents. Try another keyword or clear the filters." },
    signup: { vi: "Đăng ký", en: "Sign up on" },
    refNote: { vi: "Liên kết giới thiệu: WISTONE CAPITAL có thể nhận hoa hồng khi bạn đăng ký qua các nút trên. Điều đó không thay đổi nội dung hướng dẫn.", en: "Referral links: WISTONE CAPITAL may receive a commission when you sign up through the buttons above. It does not change the content of the guide." },
    commBtn: { vi: "Vào cộng đồng", en: "Join the community" },
    commSub: { vi: "Đặt câu hỏi và chia sẻ góc nhìn cùng những nhà đầu tư khác.", en: "Ask questions and share views with other investors." },
    free: { vi: "Miễn phí", en: "Free" },
    disc: {
      vi: "Nội dung chỉ mang tính giáo dục và tham khảo, không phải lời khuyên đầu tư cá nhân hóa. Mọi khoản đầu tư đều có rủi ro, bao gồm khả năng mất vốn. Các ví dụ và con số minh họa không phải khuyến nghị.",
      en: "This content is for education and reference only and is not personalized investment advice. All investments involve risk, including the possible loss of capital. Examples and figures are illustrative, not recommendations.",
    },
  };

  const CATS = [
    { id: "basics", vi: "Kiến thức nền", en: "Fundamentals" },
    { id: "rules", vi: "Nguyên tắc", en: "Principles" },
    { id: "capital", vi: "Vốn & dòng tiền", en: "Capital & cash flow" },
    { id: "cycles", vi: "Chu kỳ thị trường", en: "Market cycles" },
    { id: "safety", vi: "Tâm lý & an toàn", en: "Mindset & safety" },
    { id: "theory", vi: "Lý thuyết kinh tế", en: "Economic theory" },
    { id: "guide", vi: "Hướng dẫn ứng dụng", en: "App guides" },
    { id: "data", vi: "Dữ liệu", en: "Data" },
    { id: "handbook", vi: "Cẩm nang PDF", en: "PDF handbooks" },
  ];

  const DOCS = [
    /* ---------------------------------------------------------------- 01 */
    {
      id: "quy-tac-cot-loi", cat: "rules", num: "01", read: 7, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Mười quy tắc đầu tư cốt lõi", en: "Ten core investing rules" },
      sum: { vi: "Những nguyên tắc không giúp bạn đoán đúng thị trường, nhưng giúp bạn tránh các sai lầm không thể sửa.", en: "Rules that will not help you predict the market, but will help you avoid mistakes that cannot be undone." },
      blocks: [
        { t: "p", vi: "Không quy tắc nào bảo đảm lợi nhuận. Vai trò của quy tắc là khác: chúng giới hạn thiệt hại khi bạn sai, và giữ bạn ở lại đủ lâu để lãi kép có thời gian làm việc. Dưới đây là mười quy tắc được dùng rộng rãi trong đầu tư dài hạn, kèm lý do đứng sau từng quy tắc.", en: "No rule guarantees returns. Rules do something else: they limit the damage when you are wrong and keep you invested long enough for compounding to work. Below are ten rules widely used in long-term investing, with the reason behind each." },
        { t: "ol", items: [
          { vi: "<b>Chỉ đầu tư số tiền bạn không cần dùng trong thời gian dài.</b> Với tài sản biến động mạnh như cổ phiếu, khung thường được nhắc là từ năm năm trở lên. Tiền cần dùng trong 12 tháng tới không nên nằm ở nơi có thể giảm 30% đúng lúc bạn cần.", en: "<b>Invest only money you will not need for a long time.</b> For volatile assets such as stocks, five years or more is a commonly cited horizon. Money you need within 12 months should not sit where it can fall 30% just when you need it." },
          { vi: "<b>Có quỹ khẩn cấp trước khi đầu tư.</b> Hướng dẫn phổ biến là ba đến sáu tháng chi tiêu thiết yếu ở dạng thanh khoản cao. Quỹ này ngăn bạn phải bán tài sản đầu tư để trả chi phí bất ngờ.", en: "<b>Build an emergency fund before investing.</b> A common guideline is three to six months of essential expenses in a liquid form. It stops you from being forced to sell investments to pay for surprises." },
          { vi: "<b>Hiểu thứ bạn mua.</b> Nếu không giải thích được bằng vài câu việc tài sản đó tạo ra giá trị như thế nào và điều gì có thể làm nó sai, bạn đang đoán chứ không đầu tư.", en: "<b>Understand what you buy.</b> If you cannot explain in a few sentences how the asset creates value and what could make you wrong, you are guessing, not investing." },
          { vi: "<b>Đa dạng hóa có chủ đích.</b> Không đặt toàn bộ vốn vào một tài sản, một ngành, một quốc gia hay một nền tảng. Đa dạng hóa không loại bỏ rủi ro thị trường, nhưng giảm thiệt hại từ một sai lầm đơn lẻ.", en: "<b>Diversify on purpose.</b> Do not put all your capital in one asset, one sector, one country or one platform. Diversification does not remove market risk, but it reduces the damage from a single mistake." },
          { vi: "<b>Quyết định mức rủi ro trước khi vào, không phải sau khi lỗ.</b> Xác định bạn chấp nhận mất tối đa bao nhiêu trên mỗi vị thế và trên toàn danh mục khi còn bình tĩnh.", en: "<b>Decide your risk before you enter, not after you lose.</b> Define the maximum you accept to lose per position and for the whole portfolio while you are still calm." },
          { vi: "<b>Chi phí là kết quả chắc chắn duy nhất.</b> Phí giao dịch, phí quản lý, chênh lệch giá mua bán và thuế cộng dồn qua năm tháng. Lợi nhuận thì không chắc chắn, chi phí thì có.", en: "<b>Costs are the only certain outcome.</b> Trading fees, management fees, spreads and taxes compound over the years. Returns are uncertain; costs are not." },
          { vi: "<b>Tránh đòn bẩy khi bạn chưa trải qua một chu kỳ giảm.</b> Đòn bẩy khuếch đại cả lãi lẫn lỗ và có thể khiến bạn mất nhiều hơn số vốn bỏ ra. Nó cũng buộc bạn bán đúng lúc xấu nhất.", en: "<b>Avoid leverage until you have lived through a down cycle.</b> Leverage magnifies gains and losses, and you can lose more than you put in. It also forces you to sell at the worst moment." },
          { vi: "<b>Viết kế hoạch ra giấy.</b> Ghi lý do mua, mục tiêu, thời gian nắm giữ và điều kiện khiến bạn bán. Khi thị trường rung lắc, kế hoạch viết lúc bình tĩnh là điểm tựa.", en: "<b>Write the plan down.</b> Record why you buy, the goal, the holding period and the conditions that would make you sell. When markets shake, a plan written in calm is your anchor." },
          { vi: "<b>Kiên nhẫn là một lợi thế có thể đo được.</b> Bán vì hoảng loạn là cách phổ biến nhất để biến một đợt giảm tạm thời thành khoản lỗ thật. Lãi kép cần thời gian và cần bạn không rời khỏi cuộc chơi.", en: "<b>Patience is a measurable edge.</b> Panic selling is the most common way to turn a temporary decline into a real loss. Compounding needs time and needs you to stay in the game." },
          { vi: "<b>Xem lại theo lịch, không xem theo cảm xúc.</b> Đánh giá danh mục mỗi quý hoặc mỗi nửa năm. Kiểm tra giá hằng ngày làm tăng lo lắng mà không làm tăng thông tin hữu ích.", en: "<b>Review on a schedule, not on a mood.</b> Review your portfolio quarterly or twice a year. Checking prices daily raises anxiety without adding useful information." },
        ] },
        { t: "note", vi: "Thứ tự không ngẫu nhiên: ba quy tắc đầu bảo vệ bạn khỏi việc bị buộc phải bán, ba quy tắc tiếp theo giới hạn thiệt hại, bốn quy tắc cuối bảo vệ bạn khỏi chính cảm xúc của mình.", en: "The order is deliberate: the first three protect you from being forced to sell, the next three limit damage, and the last four protect you from your own emotions." },
      ],
      take: [
        { vi: "Quy tắc giúp bạn sống sót qua sai lầm, không giúp bạn tránh mọi sai lầm.", en: "Rules help you survive mistakes; they do not prevent every mistake." },
        { vi: "Tiền cần dùng sớm không nên nằm ở tài sản biến động mạnh.", en: "Money you need soon should not sit in highly volatile assets." },
        { vi: "Viết kế hoạch khi bình tĩnh, làm theo khi thị trường rung lắc.", en: "Write the plan when calm; follow it when markets shake." },
      ],
    },
    /* ---------------------------------------------------------------- 02 */
    {
      id: "phan-bo-von", cat: "capital", num: "02", read: 8, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Phân bổ vốn: tiền nào cho mục đích nào", en: "Capital allocation: which money for which purpose" },
      sum: { vi: "Cách chia vốn theo thời hạn và mục tiêu trước khi chọn bất kỳ tài sản nào.", en: "How to divide capital by time horizon and purpose before choosing any asset." },
      blocks: [
        { t: "p", vi: "Phần lớn người mới bắt đầu bằng câu hỏi \"mua gì?\". Câu hỏi đúng hơn là \"tiền này dùng cho việc gì, và bao giờ tôi cần nó?\". Phân bổ vốn trả lời câu hỏi đó trước, rồi mới đến chuyện chọn tài sản cụ thể. Nhiều nghiên cứu về danh mục đầu tư cho thấy cách phân chia giữa các nhóm tài sản ảnh hưởng đến mức biến động của danh mục nhiều hơn việc chọn từng mã riêng lẻ.", en: "Most beginners start with the question \"what should I buy?\". A better question is \"what is this money for, and when will I need it?\". Capital allocation answers that first; only then do you choose specific assets. Many portfolio studies suggest the split between asset classes affects a portfolio's volatility more than the choice of individual securities." },
        { t: "h", vi: "Hai khái niệm cần tách bạch", en: "Two concepts to keep apart" },
        { t: "ul", items: [
          { vi: "<b>Khả năng chịu rủi ro</b> (risk capacity): hoàn cảnh tài chính của bạn cho phép mất bao nhiêu. Phụ thuộc vào thu nhập ổn định, nợ, người phụ thuộc, quỹ khẩn cấp và thời gian còn lại đến khi cần tiền.", en: "<b>Risk capacity</b>: how much loss your financial situation can absorb. It depends on stable income, debt, dependants, an emergency fund and the time left until you need the money." },
          { vi: "<b>Mức độ chịu rủi ro</b> (risk tolerance): bạn thực sự chịu được bao nhiêu về mặt tâm lý khi tài khoản giảm. Chỉ biết điều này thật sự sau khi trải qua một đợt giảm, không phải qua bảng câu hỏi.", en: "<b>Risk tolerance</b>: how much decline you can actually stand emotionally. You only truly learn this after living through a drawdown, not from a questionnaire." },
        ] },
        { t: "p", vi: "Hãy dùng mức thấp hơn trong hai mức. Một người có khả năng chịu rủi ro cao nhưng bán tháo ở mức giảm 15% thì danh mục của họ phải được thiết kế cho mức 15%, không phải cho mức mà bảng tính cho phép.", en: "Use the lower of the two. A person with high capacity who panic-sells at a 15% decline should have a portfolio designed for 15%, not for what a spreadsheet allows." },
        { t: "h", vi: "Khung ba giỏ tiền (ví dụ minh họa)", en: "A three-bucket framework (illustrative)" },
        { t: "tbl", head: [{ vi: "Giỏ", en: "Bucket" }, { vi: "Mục đích và thời hạn", en: "Purpose and horizon" }, { vi: "Đặc điểm cần có", en: "Required traits" }],
          rows: [
            [{ vi: "1. An toàn và thanh khoản", en: "1. Safe and liquid" }, { vi: "Quỹ khẩn cấp, chi tiêu trong 12 tháng", en: "Emergency fund, spending over the next 12 months" }, { vi: "Giá trị ổn định, rút được nhanh; ưu tiên an toàn hơn lợi suất", en: "Stable value, quick to withdraw; safety over yield" }],
            [{ vi: "2. Mục tiêu trung hạn", en: "2. Medium-term goals" }, { vi: "Mục tiêu cụ thể trong khoảng 1 đến 5 năm", en: "Specific goals in roughly 1 to 5 years" }, { vi: "Biến động thấp đến vừa; tránh phải bán lúc thị trường giảm", en: "Low to moderate volatility; avoid forced selling in a downturn" }],
            [{ vi: "3. Tăng trưởng dài hạn", en: "3. Long-term growth" }, { vi: "Mục tiêu trên 5 năm, ví dụ hưu trí", en: "Goals beyond 5 years, such as retirement" }, { vi: "Chấp nhận biến động lớn để đổi lấy tiềm năng tăng trưởng; cần đa dạng hóa", en: "Accepts large swings in exchange for growth potential; needs diversification" }],
          ] },
        { t: "p", vi: "Chỉ giỏ thứ ba mới là nơi đầu tư vào cổ phiếu, quỹ chỉ số hay các tài sản biến động mạnh khác. Đây là điều khiến bạn không phải bán tài sản tăng trưởng đúng lúc thị trường giảm: tiền cần dùng đã nằm ở hai giỏ đầu.", en: "Only the third bucket holds stocks, index funds or other volatile assets. This is what keeps you from selling growth assets in a downturn: the money you need is already in the first two buckets." },
        { t: "p", only: "en", en: "For US readers: bank deposits at FDIC-insured banks are typically covered up to $250,000 per depositor, per insured bank, per ownership category, and brokerage accounts at SIPC member firms are protected up to $500,000 (including up to $250,000 in cash) if the firm fails. That protection does not cover market losses, and it generally does not apply to crypto held on an exchange." },
        { t: "h", vi: "Giới hạn tập trung", en: "Concentration limits" },
        { t: "p", vi: "Hãy đặt giới hạn bằng văn bản cho từng vị thế, ngành, quốc gia và nền tảng lưu giữ tài sản. Con số cụ thể tùy mỗi người; điều quan trọng là có con số. Ví dụ minh họa: không quá một tỷ lệ nhất định vốn tăng trưởng vào một mã, và không giữ toàn bộ tài sản ở một nền tảng duy nhất. Rủi ro nền tảng là có thật: sự sụp đổ của sàn FTX vào tháng 11 năm 2022 khiến nhiều người dùng không rút được tài sản.", en: "Write limits down for each position, sector, country and the platform that holds your assets. The exact numbers are personal; what matters is having them. For example: no more than a set share of growth capital in a single security, and not all assets on a single platform. Platform risk is real: the collapse of the FTX exchange in November 2022 left many users unable to withdraw their assets." },
        { t: "h", vi: "Bản chính sách đầu tư một trang", en: "A one-page investment policy" },
        { t: "ul", items: [
          { vi: "Mục tiêu của từng giỏ và thời điểm cần tiền.", en: "The goal of each bucket and when the money is needed." },
          { vi: "Tỷ trọng mục tiêu và biên độ cho phép (ví dụ lệch tối đa vài điểm phần trăm trước khi cân bằng lại).", en: "Target weights and the tolerated range (for example, a few percentage points of drift before rebalancing)." },
          { vi: "Giới hạn tập trung theo vị thế, ngành, nền tảng.", en: "Concentration limits by position, sector and platform." },
          { vi: "Điều kiện được phép thay đổi kế hoạch, và điều kiện không được phép (ví dụ: không thay đổi chỉ vì tin tức trong ngày).", en: "Conditions under which the plan may change, and conditions under which it may not (for example, not because of today's news)." },
          { vi: "Lịch xem lại: mỗi quý hoặc mỗi nửa năm.", en: "Review schedule: quarterly or twice a year." },
        ] },
      ],
      take: [
        { vi: "Hỏi \"tiền này để làm gì, bao giờ cần\" trước khi hỏi \"mua gì\".", en: "Ask \"what is this money for and when do I need it\" before \"what should I buy\"." },
        { vi: "Dùng mức thấp hơn giữa khả năng và mức độ chịu rủi ro.", en: "Use the lower of risk capacity and risk tolerance." },
        { vi: "Tiền cần dùng sớm nằm ở giỏ an toàn; chỉ vốn dài hạn mới chịu biến động.", en: "Money needed soon stays in the safe bucket; only long-term capital takes volatility." },
      ],
    },
    /* ---------------------------------------------------------------- 03 */
    {
      id: "dong-tien-dinh-ky", cat: "capital", num: "03", read: 7, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Dòng tiền định kỳ: mua đều, cân bằng lại và kỷ luật", en: "Regular cash flow: steady buying, rebalancing and discipline" },
      sum: { vi: "Thứ tự ưu tiên của dòng tiền, ưu và nhược điểm của mua định kỳ, và cách cân bằng lại danh mục.", en: "The order of priority for cash flow, the pros and cons of regular buying, and how to rebalance a portfolio." },
      blocks: [
        { t: "h", vi: "Thứ tự ưu tiên của dòng tiền", en: "The order of priority for cash flow" },
        { t: "ol", items: [
          { vi: "Chi tiêu thiết yếu và các nghĩa vụ bắt buộc.", en: "Essential spending and mandatory obligations." },
          { vi: "Quỹ khẩn cấp đủ ba đến sáu tháng chi tiêu.", en: "An emergency fund of three to six months of spending." },
          { only: "en", en: "If your employer offers a retirement-plan match (for example a 401(k) match in the US), capturing the full match is often prioritized before taxable investing, because it is an immediate return. Tax-advantaged accounts such as 401(k)s and IRAs have contribution limits and rules that change every year; check the IRS website or a tax professional." },
          { vi: "Nợ lãi suất cao. Trả khoản nợ lãi suất cao tương đương một mức lợi suất chắc chắn, thường khó tìm được ở tài sản đầu tư.", en: "High-interest debt. Repaying it is equivalent to a certain return that is usually hard to find in investments." },
          { vi: "Đầu tư dài hạn đều đặn theo bản chính sách đầu tư.", en: "Steady long-term investing according to your investment policy." },
          { vi: "Các khoản tùy chọn, bao gồm tài sản rủi ro cao, nếu còn dư và trong giới hạn đã đặt.", en: "Optional items, including higher-risk assets, only if there is room and within your set limits." },
        ] },
        { t: "h", vi: "Mua định kỳ (DCA)", en: "Regular buying (dollar-cost averaging)" },
        { t: "p", vi: "Mua định kỳ là đầu tư một số tiền cố định vào những khoảng thời gian cố định, bất kể giá lúc đó. Điểm mạnh của nó là hành vi: bạn không phải chọn thời điểm, không bị cám dỗ chờ \"giá đẹp\", và việc đầu tư trở thành thói quen. Điểm yếu cần nói thẳng: nó không bảo đảm lãi, và trong những giai đoạn thị trường tăng dài, nhiều nghiên cứu cho thấy đầu tư một lần ngay từ đầu thường (không phải luôn luôn) cho kết quả tốt hơn vì tiền được đầu tư sớm hơn.", en: "Regular buying means investing a fixed amount at fixed intervals regardless of price. Its strength is behavioral: you do not have to pick a moment, you are not tempted to wait for a \"good price\", and investing becomes a habit. Its weakness should be said plainly: it does not guarantee a profit, and in long rising markets many studies find that investing a lump sum upfront often (not always) does better because the money is invested earlier." },
        { t: "ul", items: [
          { vi: "Số tiền cố định, chu kỳ cố định, tự động hóa nếu có thể.", en: "Fixed amount, fixed schedule, automated if possible." },
          { vi: "Áp dụng cho tài sản đã được chọn vì lý do rõ ràng và đã đa dạng hóa, không phải cho một tài sản có luận điểm đã sai.", en: "Apply it to assets chosen for clear reasons and already diversified, not to an asset whose thesis has failed." },
          { vi: "Chỉ dùng dòng tiền thật sự dư, không dùng tiền thuộc giỏ an toàn.", en: "Use only genuinely spare cash flow, never money belonging to the safe bucket." },
        ] },
        { t: "h", vi: "Cân bằng lại danh mục", en: "Rebalancing" },
        { t: "p", vi: "Theo thời gian, tài sản tăng nhanh sẽ chiếm tỷ trọng lớn hơn mức bạn định. Ví dụ: danh mục mục tiêu 60% cổ phiếu và 40% tài sản ổn định, sau một giai đoạn cổ phiếu tăng mạnh trở thành 70/30. Cân bằng lại là đưa về 60/40: bán bớt phần đã tăng, bổ sung phần còn lại. Cơ chế này làm bạn mua tài sản đang yếu và bán một phần tài sản đang mạnh theo quy tắc, không theo cảm xúc.", en: "Over time, fast-growing assets take a larger share than you intended. Example: a 60% stocks and 40% stable assets target becomes 70/30 after a strong run in stocks. Rebalancing returns it to 60/40: trim what has grown and top up the rest. The mechanism makes you buy what is weak and trim part of what is strong by rule, not by emotion." },
        { t: "ul", items: [
          { vi: "<b>Theo lịch:</b> mỗi sáu hoặc mười hai tháng.", en: "<b>By calendar:</b> every six or twelve months." },
          { vi: "<b>Theo ngưỡng:</b> khi một nhóm tài sản lệch khỏi mục tiêu quá biên độ đã đặt, ví dụ năm điểm phần trăm.", en: "<b>By threshold:</b> when an asset group drifts beyond the tolerated band, for example five percentage points." },
          { vi: "Ưu tiên dùng dòng tiền mới để cân bằng trước khi bán, để giảm phí và thuế.", en: "Prefer using new cash flow to rebalance before selling, to reduce fees and taxes." },
        ] },
        { t: "note", vi: "Cân bằng lại không giúp bạn lãi nhiều hơn trong mọi hoàn cảnh. Mục đích chính của nó là giữ mức rủi ro của danh mục đúng với kế hoạch.", en: "Rebalancing will not make you more money in every situation. Its main purpose is to keep the portfolio's risk level in line with the plan." },
      ],
      take: [
        { vi: "Quỹ khẩn cấp và nợ lãi cao đứng trước đầu tư.", en: "Emergency fund and high-interest debt come before investing." },
        { vi: "Mua định kỳ giúp hành vi, không bảo đảm lãi.", en: "Regular buying helps behavior; it does not guarantee a profit." },
        { vi: "Cân bằng lại để giữ rủi ro đúng kế hoạch.", en: "Rebalance to keep risk in line with the plan." },
      ],
    },
    /* ---------------------------------------------------------------- 04 */
    {
      id: "rui-ro-sut-giam", cat: "rules", num: "04", read: 8, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Rủi ro và toán học của sụt giảm", en: "Risk and the mathematics of drawdowns" },
      sum: { vi: "Vì sao giảm 50% cần tăng 100% để hòa vốn, và cách tính quy mô vị thế để một sai lầm không phá hủy danh mục.", en: "Why a 50% fall needs a 100% gain to break even, and how to size positions so one mistake cannot wreck a portfolio." },
      blocks: [
        { t: "h", vi: "Biến động không phải là rủi ro", en: "Volatility is not risk" },
        { t: "p", vi: "Giá lên xuống là biến động. Rủi ro thật là mất vốn vĩnh viễn, hoặc bị buộc phải bán đúng đáy vì cần tiền hay vì hoảng loạn. Một tài sản biến động mạnh trong danh mục dài hạn, được cân đối hợp lý, ít nguy hiểm hơn một khoản đòn bẩy nhỏ có thể bị thanh lý.", en: "Prices moving up and down is volatility. Real risk is a permanent loss of capital, or being forced to sell at the bottom because you need the money or you panic. A volatile asset in a sensibly sized long-term portfolio is less dangerous than a small leveraged position that can be liquidated." },
        { t: "h", vi: "Phép tính bất đối xứng", en: "The asymmetry of losses" },
        { t: "p", vi: "Mức tăng cần thiết để hòa vốn sau khi giảm L% là L chia (100 trừ L), nhân 100. Mức giảm càng sâu, đường quay lại càng dốc.", en: "The gain needed to break even after a fall of L% is L divided by (100 minus L), times 100. The deeper the fall, the steeper the road back." },
        { t: "tbl", head: [{ vi: "Mức giảm", en: "Decline" }, { vi: "Mức tăng cần để hòa vốn", en: "Gain needed to break even" }],
          rows: [
            [{ vi: "-10%", en: "-10%" }, { vi: "+11,1%", en: "+11.1%" }],
            [{ vi: "-20%", en: "-20%" }, { vi: "+25%", en: "+25%" }],
            [{ vi: "-30%", en: "-30%" }, { vi: "+42,9%", en: "+42.9%" }],
            [{ vi: "-50%", en: "-50%" }, { vi: "+100%", en: "+100%" }],
            [{ vi: "-70%", en: "-70%" }, { vi: "+233%", en: "+233%" }],
            [{ vi: "-90%", en: "-90%" }, { vi: "+900%", en: "+900%" }],
          ] },
        { t: "p", vi: "Bài học thực tế: tránh những khoản lỗ sâu quan trọng hơn việc tìm kiếm những khoản lãi lớn. Hai thập kỷ đầu tư có thể bị xóa bởi một vị thế tập trung giảm 80%.", en: "The practical lesson: avoiding deep losses matters more than hunting for large gains. Two decades of investing can be erased by one concentrated position that falls 80%." },
        { t: "h", vi: "Tính quy mô vị thế", en: "Position sizing" },
        { t: "p", vi: "Công thức đơn giản: <b>Quy mô vị thế = (Vốn × % rủi ro chấp nhận) ÷ % khoảng cách từ giá vào đến mức bạn thừa nhận mình sai</b>.", en: "A simple formula: <b>Position size = (Capital × % risk you accept) ÷ % distance from entry to the level at which you admit you are wrong</b>." },
        { t: "p", vi: "Ví dụ: vốn 100 triệu đồng, chấp nhận mất tối đa 1% (1 triệu đồng) cho một vị thế. Nếu mức bạn thừa nhận sai cách giá vào 10%, quy mô tối đa là 1 triệu ÷ 0,10 = 10 triệu đồng, tức 10% vốn. Nếu mức đó chỉ cách 5%, quy mô có thể là 20 triệu đồng. Mức 1% chỉ là ví dụ minh họa; mỗi người tự đặt con số của mình.", en: "Example: capital of $100,000, accepting a maximum loss of 1% ($1,000) on one position. If the level at which you admit you are wrong is 10% below entry, the maximum size is $1,000 ÷ 0.10 = $10,000, or 10% of capital. If that level is only 5% away, the size could be $20,000. The 1% is only an illustration; each person sets their own number." },
        { t: "h", vi: "Khi mọi thứ cùng giảm", en: "When everything falls together" },
        { t: "p", vi: "Trong khủng hoảng, nhiều tài sản vốn ít liên quan có xu hướng giảm cùng lúc; đa dạng hóa kém hiệu quả hơn bạn kỳ vọng. Điều thật sự bảo vệ bạn là tiền mặt và tài sản an toàn đã dự phòng, tỷ trọng đã giới hạn, và việc không dùng đòn bẩy.", en: "In a crisis, many normally unrelated assets tend to fall at the same time; diversification works less well than you expected. What really protects you is cash and safe assets set aside, limited weights and not using leverage." },
        { t: "ul", items: [
          { vi: "Đặt giới hạn lỗ tối đa cho từng vị thế và cho toàn danh mục trước khi vào.", en: "Set a maximum loss for each position and for the whole portfolio before entering." },
          { vi: "Không bình quân giá xuống chỉ để \"gỡ\"; chỉ mua thêm nếu luận điểm đầu tư vẫn đúng.", en: "Do not average down just to \"get even\"; add only if the investment thesis still holds." },
          { vi: "Xem mức sụt giảm tối đa lịch sử của tài sản như một con số tối thiểu, không phải giới hạn.", en: "Treat an asset's historical maximum drawdown as a minimum, not a limit." },
        ] },
      ],
      take: [
        { vi: "Giảm 50% cần tăng 100% để hòa vốn.", en: "A 50% fall needs a 100% gain to break even." },
        { vi: "Quy mô vị thế = vốn × % rủi ro ÷ % khoảng cách đến mức sai.", en: "Position size = capital × % risk ÷ % distance to the level that proves you wrong." },
        { vi: "Rủi ro thật là mất vốn vĩnh viễn hoặc bị buộc phải bán đáy.", en: "Real risk is permanent loss or being forced to sell the bottom." },
      ],
    },
    /* ---------------------------------------------------------------- 05 */
    {
      id: "khi-khung-hoang", cat: "cycles", num: "05", read: 9, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Khi khủng hoảng: cẩm nang trước, trong và sau", en: "In a crisis: a playbook for before, during and after" },
      sum: { vi: "Các cuộc khủng hoảng lớn trong lịch sử, và một quy trình cụ thể để hành xử thay vì phản ứng.", en: "Major crises in history, and a concrete process for acting instead of reacting." },
      blocks: [
        { t: "p", vi: "Khủng hoảng không báo trước và không giống nhau. Điều có thể chuẩn bị là cách bạn hành xử. Bảng dưới đây cho thấy mức giảm và thời gian quay lại đỉnh của một số cuộc khủng hoảng lớn. Đây là con số xấp xỉ của các chỉ số giá, chưa tính cổ tức.", en: "Crises give no warning and are never alike. What you can prepare is how you behave. The table shows the decline and time to regain the prior peak in some major crises. Figures are approximate price-index values, excluding dividends." },
        { t: "tbl", head: [{ vi: "Giai đoạn", en: "Period" }, { vi: "Chỉ số", en: "Index" }, { vi: "Mức giảm từ đỉnh (xấp xỉ)", en: "Decline from peak (approx.)" }, { vi: "Lấy lại đỉnh cũ", en: "Regained prior peak" }],
          rows: [
            [{ vi: "1929 - 1932", en: "1929 - 1932" }, { vi: "Dow Jones", en: "Dow Jones" }, { vi: "khoảng -89%", en: "about -89%" }, { vi: "khoảng năm 1954", en: "around 1954" }],
            [{ vi: "2000 - 2002", en: "2000 - 2002" }, { vi: "Nasdaq Composite", en: "Nasdaq Composite" }, { vi: "khoảng -78%", en: "about -78%" }, { vi: "khoảng năm 2015", en: "around 2015" }],
            [{ vi: "2007 - 2009", en: "2007 - 2009" }, { vi: "S&P 500", en: "S&P 500" }, { vi: "khoảng -57%", en: "about -57%" }, { vi: "khoảng tháng 3/2013", en: "around March 2013" }],
            [{ vi: "Tháng 2 - 3/2020", en: "Feb - Mar 2020" }, { vi: "S&P 500", en: "S&P 500" }, { vi: "khoảng -34% trong khoảng một tháng", en: "about -34% in roughly a month" }, { vi: "khoảng tháng 8/2020", en: "around August 2020" }],
          ] },
        { t: "p", vi: "Hai điều rút ra: một số cuộc khủng hoảng phục hồi trong vài tháng, số khác mất hàng thập kỷ; và không ai biết trước cuộc nào là cuộc nào. Vì vậy kế hoạch phải chịu được trường hợp xấu.", en: "Two takeaways: some crises recover within months and others take decades, and nobody knows in advance which is which. So the plan has to withstand the bad case." },
        { t: "h", vi: "Trước khủng hoảng: chuẩn bị khi bình tĩnh", en: "Before: prepare while calm" },
        { t: "ul", items: [
          { vi: "Quỹ khẩn cấp và tiền cần dùng trong 12 đến 24 tháng nằm ở tài sản an toàn.", en: "An emergency fund and money needed over the next 12 to 24 months sits in safe assets." },
          { vi: "Không dùng đòn bẩy có thể bị thanh lý; không dùng tiền vay để đầu tư.", en: "No leverage that can be liquidated; no borrowed money for investing." },
          { vi: "Kế hoạch bằng văn bản: mức sụt giảm bạn đã chuẩn bị chịu, và việc bạn sẽ làm khi nó xảy ra.", en: "A written plan: the drawdown you have prepared to bear, and what you will do when it happens." },
          { vi: "Không giữ toàn bộ tài sản ở một nền tảng, đặc biệt với tài sản số.", en: "Do not keep all assets on a single platform, especially with digital assets." },
        ] },
        { t: "h", vi: "Trong khủng hoảng: hành xử thay vì phản ứng", en: "During: act, do not react" },
        { t: "ol", items: [
          { vi: "<b>Dừng lại.</b> Không ra quyết định lớn trong cùng ngày thị trường rơi mạnh.", en: "<b>Pause.</b> Make no big decision on the same day the market falls sharply." },
          { vi: "<b>Kiểm tra tiền cần dùng.</b> Phần tiền bạn cần trong 12 tháng tới đã an toàn chưa? Nếu rồi, một đợt giảm của tài sản dài hạn là tạm thời trên giấy.", en: "<b>Check the money you need.</b> Is the money you need within 12 months safe? If so, a decline in long-term assets is a paper loss for now." },
          { vi: "<b>Đối chiếu luận điểm.</b> Giá giảm không đồng nghĩa luận điểm sai. Hỏi: lý do tôi mua có còn đúng không? Doanh nghiệp hoặc tài sản đó có còn khả năng tồn tại không?", en: "<b>Check the thesis.</b> A falling price does not mean the thesis is wrong. Ask: is my reason for buying still valid? Can the business or asset still survive?" },
          { vi: "<b>Chỉ thêm vốn theo kế hoạch.</b> Nếu muốn mua thêm, chia thành nhiều đợt từ dòng tiền đã dự phòng, không dồn một lần và không vay.", en: "<b>Add capital only by plan.</b> If you want to buy more, split it into several tranches from cash already set aside, not all at once and not with borrowed money." },
          { vi: "<b>Giảm nhiễu.</b> Tắt thông báo giá, hạn chế đọc tin tiêu cực liên tục.", en: "<b>Reduce noise.</b> Turn off price alerts and limit constant negative news." },
        ] },
        { t: "h", vi: "Sau khủng hoảng: học và điều chỉnh", en: "After: learn and adjust" },
        { t: "ul", items: [
          { vi: "Ghi lại bạn đã cảm thấy gì và đã làm gì. Nếu bạn gần như bán tháo, mức rủi ro trong danh mục cao hơn mức bạn thật sự chịu được.", en: "Write down what you felt and what you did. If you nearly panic-sold, the portfolio risk is higher than you can truly bear." },
          { vi: "Cân bằng lại theo kế hoạch.", en: "Rebalance according to the plan." },
          { vi: "Đánh giá lại nền tảng và nơi lưu giữ tài sản.", en: "Re-evaluate the platforms and places where you hold assets." },
        ] },
        { t: "note", vi: "Không ai biết đáy trước khi nó đi qua. Kế hoạch tốt không dựa vào việc chọn đúng đáy.", en: "Nobody knows the bottom until it has passed. A good plan does not rely on picking the exact bottom." },
      ],
      take: [
        { vi: "Chuẩn bị khi bình tĩnh: tiền an toàn, không đòn bẩy, kế hoạch viết sẵn.", en: "Prepare while calm: safe money, no leverage, a written plan." },
        { vi: "Kiểm tra tiền cần dùng và luận điểm trước khi hành động.", en: "Check the money you need and the thesis before acting." },
        { vi: "Thêm vốn theo từng đợt và từ dòng tiền đã dự phòng.", en: "Add capital in tranches and from cash already set aside." },
      ],
    },
    /* ---------------------------------------------------------------- 06 */
    {
      id: "thi-truong-uptrend", cat: "cycles", num: "06", read: 7, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Thị trường uptrend: giữ kỷ luật khi mọi thứ đều đang tăng", en: "Uptrends: staying disciplined when everything is rising" },
      sum: { vi: "Cạm bẫy tâm lý của giai đoạn tăng giá và những quy tắc giúp bạn không tăng rủi ro đúng lúc nguy hiểm nhất.", en: "The psychological traps of rising markets and the rules that stop you adding risk at the most dangerous time." },
      blocks: [
        { t: "h", vi: "Uptrend là gì", en: "What an uptrend is" },
        { t: "p", vi: "Uptrend là giai đoạn giá tạo các đỉnh và đáy sau cao hơn các đỉnh và đáy trước. Đó là một mô tả về những gì đã xảy ra, không phải lời dự báo về những gì sắp xảy ra. Xu hướng có thể tiếp tục, dừng, hay đảo chiều mà không báo trước.", en: "An uptrend is a period when prices make higher highs and higher lows than before. It describes what has happened, not a forecast of what will. A trend can continue, stall or reverse without warning." },
        { t: "h", vi: "Những cạm bẫy thường gặp", en: "Common traps" },
        { t: "ul", items: [
          { vi: "<b>FOMO (sợ bỏ lỡ):</b> mua vì thấy người khác đang lãi, không vì có luận điểm.", en: "<b>FOMO (fear of missing out):</b> buying because others are making money, not because you have a thesis." },
          { vi: "<b>Nới lỏng tiêu chuẩn:</b> chấp nhận định giá, rủi ro hay chất lượng mà bình thường bạn từ chối.", en: "<b>Loosening standards:</b> accepting valuations, risks or quality you would normally reject." },
          { vi: "<b>Tăng đòn bẩy:</b> vay thêm vì mọi thứ đang \"dễ\". Đây là điểm mà nhiều người bị thanh lý khi xu hướng đảo chiều.", en: "<b>Adding leverage:</b> borrowing more because everything seems \"easy\". This is where many get liquidated when the trend reverses." },
          { vi: "<b>\"Lần này khác\":</b> tin rằng các quy luật cũ về định giá và chu kỳ không còn áp dụng.", en: "<b>\"This time is different\":</b> believing the old laws of valuation and cycles no longer apply." },
          { vi: "<b>Nhầm may mắn với kỹ năng:</b> trong thị trường tăng, gần như mọi quyết định đều trông đúng.", en: "<b>Mistaking luck for skill:</b> in a rising market almost every decision looks right." },
        ] },
        { t: "h", vi: "Quy tắc giữ kỷ luật", en: "Rules for staying disciplined" },
        { t: "ol", items: [
          { vi: "<b>Giữ đúng tỷ trọng.</b> Khi tài sản tăng làm lệch mục tiêu, cân bằng lại theo ngưỡng đã đặt thay vì để rủi ro tự phình ra.", en: "<b>Keep the weights.</b> When gains push you off target, rebalance by your set threshold instead of letting risk swell on its own." },
          { vi: "<b>Có quy tắc chốt lời viết trước.</b> Ví dụ chốt từng phần theo mức tăng hoặc theo tỷ trọng. Mục đích không phải bán đúng đỉnh mà là biến một phần lợi nhuận thành thực tế.", en: "<b>Have a written profit-taking rule.</b> For example, trim in stages by gain or by weight. The aim is not to sell the exact top but to turn part of the gain into reality." },
          { vi: "<b>Không dồn thêm vốn chỉ vì giá tăng.</b> Quyết định thêm vốn theo kế hoạch dòng tiền, không theo cảm giác \"đang chạy\".", en: "<b>Do not pile in just because prices are rising.</b> Decide additions by your cash-flow plan, not by the feeling that it is \"running\"." },
          { vi: "<b>Dùng định giá làm bối cảnh.</b> Các chỉ số như P/E hay P/S cho biết bạn đang trả giá như thế nào so với lợi nhuận hoặc doanh thu. Chúng không phải công cụ chọn thời điểm: thị trường đắt có thể còn đắt hơn trong thời gian dài.", en: "<b>Use valuation as context.</b> Ratios such as P/E or P/S tell you what you are paying relative to earnings or revenue. They are not timing tools: an expensive market can stay expensive for a long time." },
          { vi: "<b>Không tăng đòn bẩy.</b> Giữ nguyên nguyên tắc về vay mượn bất kể thị trường ra sao.", en: "<b>Do not add leverage.</b> Keep the same borrowing rules whatever the market is doing." },
        ] },
        { t: "h", vi: "Câu hỏi tự kiểm tra", en: "Self-check questions" },
        { t: "ul", items: [
          { vi: "Nếu tài sản này giảm 40% trong một năm, tôi có giữ đúng kế hoạch không?", en: "If this asset fell 40% in a year, would I stick to my plan?" },
          { vi: "Tôi đang mua vì luận điểm hay vì giá vừa tăng?", en: "Am I buying because of a thesis or because the price just rose?" },
          { vi: "Tỷ trọng rủi ro trong danh mục hiện cao hơn hay thấp hơn một năm trước, và đó có phải quyết định có chủ đích?", en: "Is the risk share of my portfolio higher or lower than a year ago, and was that a deliberate decision?" },
        ] },
      ],
      take: [
        { vi: "Uptrend mô tả quá khứ, không bảo đảm tương lai.", en: "An uptrend describes the past; it does not guarantee the future." },
        { vi: "Cạm bẫy lớn nhất là tăng rủi ro đúng lúc cảm thấy an toàn nhất.", en: "The biggest trap is adding risk exactly when it feels safest." },
        { vi: "Quy tắc chốt lời và cân bằng lại phải viết trước, không nghĩ ra lúc đang hưng phấn.", en: "Profit-taking and rebalancing rules must be written first, not invented in euphoria." },
      ],
    },
    /* ---------------------------------------------------------------- 07 */
    {
      id: "thi-truong-downtrend", cat: "cycles", num: "07", read: 8, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Thị trường downtrend: sống sót, tích lũy và chờ hồi phục", en: "Downtrends: surviving, accumulating and waiting for recovery" },
      sum: { vi: "Phân biệt điều chỉnh với thị trường gấu, và cách hành xử khi giá giảm kéo dài.", en: "Telling a correction from a bear market, and how to behave when prices fall for a long time." },
      blocks: [
        { t: "h", vi: "Các mức giảm thường được gọi tên", en: "Commonly named declines" },
        { t: "ul", items: [
          { vi: "<b>Điều chỉnh (correction):</b> giảm từ 10% trở lên so với đỉnh gần nhất.", en: "<b>Correction:</b> a decline of 10% or more from the latest peak." },
          { vi: "<b>Thị trường gấu (bear market):</b> giảm từ 20% trở lên so với đỉnh. Đây là quy ước thông dụng, không phải định luật.", en: "<b>Bear market:</b> a decline of 20% or more from the peak. This is a common convention, not a law." },
        ] },
        { t: "p", vi: "Khi đang ở giữa đợt giảm, không thể biết nó sẽ dừng ở mức điều chỉnh hay trở thành thị trường gấu kéo dài. Vì vậy hành vi của bạn nên dựa trên kế hoạch, không dựa trên dự đoán.", en: "In the middle of a decline you cannot know whether it will stop at a correction or become a prolonged bear market. So your behavior should rest on a plan, not on a prediction." },
        { t: "h", vi: "Ưu tiên theo thứ tự", en: "Priorities in order" },
        { t: "ol", items: [
          { vi: "<b>Bảo vệ khả năng ở lại.</b> Đảm bảo thu nhập, quỹ khẩn cấp và tiền cần dùng gần hạn không bị đụng đến. Người không bị buộc phải bán thì không phải hiện thực hóa khoản lỗ.", en: "<b>Protect your ability to stay.</b> Make sure income, the emergency fund and near-term money are untouched. Someone who is not forced to sell does not have to realize the loss." },
          { vi: "<b>Tách giá giảm khỏi luận điểm sai.</b> Giá giảm có thể là cơ hội, hoặc cảnh báo. Hãy kiểm tra: nợ, dòng tiền, khả năng tồn tại của doanh nghiệp, và lý do ban đầu. Đừng bình quân giá xuống ở thứ mà luận điểm đã đổ vỡ.", en: "<b>Separate a falling price from a broken thesis.</b> A falling price can be an opportunity or a warning. Check debt, cash flow, the business's ability to survive and your original reason. Do not average down on something whose thesis has collapsed." },
          { vi: "<b>Tiếp tục dòng tiền định kỳ nếu thu nhập ổn định.</b> Mua đều trong lúc giá giảm giúp mua được nhiều đơn vị hơn với cùng số tiền.", en: "<b>Continue regular contributions if income is stable.</b> Buying steadily while prices fall buys more units for the same money." },
          { vi: "<b>Chia nhỏ khi mua thêm.</b> Nếu có tiền dự phòng để thêm vốn, chia thành nhiều đợt thay vì \"bắt dao rơi\" toàn bộ.", en: "<b>Split any extra buying.</b> If you have reserved cash to add, spread it over several tranches instead of \"catching the falling knife\" all at once." },
          { vi: "<b>Kiểm soát cảm xúc.</b> Người ta đau vì mất mát mạnh hơn vui vì được lợi tương đương. Tắt thông báo, đặt lịch xem lại, nói chuyện với người có kỷ luật thay vì đám đông.", en: "<b>Manage emotions.</b> People feel losses more strongly than equal gains. Turn off alerts, set a review schedule, and talk to disciplined people rather than the crowd." },
        ] },
        { t: "h", vi: "Ví dụ số: mua đều khi giá giảm", en: "A numeric example: steady buying while prices fall" },
        { t: "p", vi: "Giả sử mỗi tháng bạn mua 10 triệu đồng một tài sản đã chọn có chủ đích, trong năm tháng liên tiếp với giá 100, 80, 60, 80 và 100 đơn vị tiền. Số đơn vị mua được lần lượt tỷ lệ với 10 triệu chia cho giá: 100.000; 125.000; 166.667; 125.000; 100.000. Tổng 616.667 đơn vị cho 50 triệu đồng, tức giá vốn trung bình khoảng 81,1, thấp hơn giá trung bình số học là 84. Ví dụ này minh họa cơ chế, không bảo đảm lãi: nếu giá không hồi phục, bạn vẫn lỗ.", en: "Suppose each month you buy $1,000 of an asset chosen for good reasons, over five consecutive months at prices of 100, 80, 60, 80 and 100. The units bought are $1,000 divided by the price: 10; 12.5; 16.67; 12.5; 10. That is 61.67 units for $5,000, an average cost of about $81.1, below the arithmetic average price of $84. The example illustrates the mechanism and does not guarantee a profit: if prices never recover, you still lose." },
        { t: "h", vi: "Điều không nên làm", en: "What not to do" },
        { t: "ul", items: [
          { vi: "Vay để \"gỡ\" khoản lỗ.", en: "Borrow to \"win back\" a loss." },
          { vi: "Bán toàn bộ vì hoảng loạn rồi chờ \"khi nào chắc chắn\" mới quay lại. Cảm giác chắc chắn thường chỉ đến sau khi giá đã tăng.", en: "Sell everything in panic and wait until \"it is certain\" to return. The feeling of certainty usually arrives after prices have risen." },
          { vi: "Tin vào người hứa biết đáy.", en: "Trust anyone who promises to know the bottom." },
        ] },
      ],
      take: [
        { vi: "Bảo vệ khả năng ở lại: không bị buộc phải bán.", en: "Protect your ability to stay: do not be forced to sell." },
        { vi: "Tách giá giảm khỏi luận điểm sai trước khi mua thêm.", en: "Separate a falling price from a broken thesis before buying more." },
        { vi: "Mua thêm theo từng đợt, từ tiền đã dự phòng, không vay.", en: "Add in tranches, from reserved cash, never borrowed." },
      ],
    },
    /* ---------------------------------------------------------------- 08 */
    {
      id: "lai-kep", cat: "basics", num: "08", read: 6, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Lãi kép: sức mạnh của thời gian", en: "Compound growth: the power of time" },
      sum: { vi: "Vì sao thời gian và sự đều đặn quan trọng hơn việc tìm mức lợi suất cao, kèm các phép tính minh họa.", en: "Why time and consistency matter more than chasing a high return, with worked examples." },
      blocks: [
        { t: "p", vi: "Lãi kép nghĩa là lãi của kỳ trước được cộng vào vốn để sinh lãi ở kỳ sau. Ở những năm đầu, đường tăng trưởng gần như thẳng. Càng về sau, nó càng dốc, vì bạn nhận lãi trên cả lãi. Điều này khiến thời gian trở thành biến số mạnh nhất trong đầu tư dài hạn, và cũng là lý do bắt đầu sớm đáng giá hơn đầu tư nhiều hơn nhưng muộn hơn.", en: "Compounding means the return of one period is added to capital and earns a return in the next. In the early years the growth line looks almost straight. Later it steepens, because you earn on top of earlier gains. That makes time the strongest variable in long-term investing, and it is why starting early is worth more than investing more but later." },
        { t: "h", vi: "Ví dụ một lần", en: "A lump-sum example" },
        { t: "p", vi: "Giả sử 100 triệu đồng tăng đều 7% mỗi năm (một giả định minh họa, không phải dự báo). Sau 10 năm thành khoảng 197 triệu, sau 20 năm khoảng 387 triệu, sau 30 năm khoảng 761 triệu. Mười năm cuối cùng tạo ra nhiều giá trị hơn hai mươi năm đầu cộng lại.", en: "Suppose $10,000 grows a steady 7% a year (an illustrative assumption, not a forecast). After 10 years it is about $19,700, after 20 years about $38,700 and after 30 years about $76,100. The last ten years create more value than the first twenty combined." },
        { t: "tbl", head: [{ vi: "Số năm", en: "Years" }, { vi: "Giá trị của 100 triệu ở mức 7%/năm", en: "Value of $10,000 at 7% a year" }],
          rows: [
            [{ vi: "10", en: "10" }, { vi: "khoảng 197 triệu", en: "about $19,700" }],
            [{ vi: "20", en: "20" }, { vi: "khoảng 387 triệu", en: "about $38,700" }],
            [{ vi: "30", en: "30" }, { vi: "khoảng 761 triệu", en: "about $76,100" }],
          ] },
        { t: "h", vi: "Quy tắc 72", en: "The rule of 72" },
        { t: "p", vi: "Chia 72 cho mức lợi suất hằng năm để ước lượng số năm vốn tăng gấp đôi. Ở 7%, khoảng 10 năm; ở 4%, khoảng 18 năm; ở 2%, khoảng 36 năm. Đây là phép ước lượng nhanh, không chính xác tuyệt đối.", en: "Divide 72 by the annual return to estimate the years needed to double. At 7%, about 10 years; at 4%, about 18; at 2%, about 36. It is a quick estimate, not an exact figure." },
        { t: "h", vi: "Đóng góp đều đặn", en: "Regular contributions" },
        { t: "p", vi: "Nếu bạn góp thêm 5 triệu đồng mỗi tháng trong 20 năm với mức lợi suất giả định 6%/năm (0,5% mỗi tháng), số tiền cuối kỳ khoảng 2,31 tỷ đồng, trong khi tổng số tiền bạn bỏ ra là 1,2 tỷ. Phần chênh là lãi sinh ra theo thời gian. Lợi suất thật không đều và có thể âm trong nhiều năm; ví dụ này chỉ minh họa cơ chế.", en: "If you add $500 a month for 20 years at an assumed 6% a year (0.5% a month), the end value is about $231,000, against $120,000 contributed. The difference is the return generated over time. Real returns are uneven and can be negative for years; this example only illustrates the mechanism." },
        { t: "h", vi: "Lãi kép cũng hoạt động ngược", en: "Compounding works in reverse too" },
        { t: "ul", items: [
          { vi: "<b>Phí:</b> mức phí 2% mỗi năm có vẻ nhỏ, nhưng cộng dồn qua nhiều thập kỷ nó lấy đi một phần đáng kể kết quả.", en: "<b>Fees:</b> a 2% annual fee looks small, but over decades it takes a significant share of the outcome." },
          { vi: "<b>Nợ lãi cao:</b> lãi kép trên khoản nợ làm nợ phình lên nhanh hơn thu nhập từ đầu tư.", en: "<b>High-interest debt:</b> compounding on debt makes it grow faster than investment income." },
          { vi: "<b>Gián đoạn:</b> bán ra trong lúc hoảng loạn làm đứt chuỗi tăng trưởng đúng lúc nó cần thời gian nhất.", en: "<b>Interruption:</b> panic selling breaks the growth chain exactly when it needs time most." },
        ] },
      ],
      take: [
        { vi: "Thời gian là biến số mạnh nhất; bắt đầu sớm giá trị hơn đầu tư nhiều hơn nhưng muộn hơn.", en: "Time is the strongest variable; starting early beats investing more but later." },
        { vi: "Quy tắc 72 ước lượng thời gian tăng gấp đôi.", en: "The rule of 72 estimates the doubling time." },
        { vi: "Phí và nợ lãi cao là lãi kép chạy ngược.", en: "Fees and high-interest debt are compounding in reverse." },
      ],
    },
    /* ---------------------------------------------------------------- 09 */
    {
      id: "lam-phat-lai-suat", cat: "basics", num: "09", read: 6, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Lạm phát và lợi suất thực", en: "Inflation and real returns" },
      sum: { vi: "Vì sao tiền nằm yên mất dần sức mua, và cách tính lợi suất thực sau lạm phát.", en: "Why idle money loses purchasing power, and how to compute the real return after inflation." },
      blocks: [
        { t: "p", vi: "Lạm phát là mức tăng chung của giá hàng hóa và dịch vụ theo thời gian. Khi giá tăng, cùng một số tiền mua được ít hàng hơn. Vì vậy con số trên tài khoản chưa nói hết điều gì thật sự quan trọng: sức mua của khoản tiền đó.", en: "Inflation is the general rise in prices of goods and services over time. When prices rise, the same amount of money buys less. So the number on an account does not tell the whole story: what matters is that money's purchasing power." },
        { t: "h", vi: "Sức mua bị bào mòn như thế nào", en: "How purchasing power erodes" },
        { t: "p", vi: "Với lạm phát giả định 4% mỗi năm, 100 triệu đồng để yên sau 18 năm chỉ còn sức mua tương đương khoảng 49 triệu đồng hiện nay, tức mất gần một nửa mà không có bất kỳ giao dịch nào. Mức 4% chỉ là giả định để tính; lạm phát thực tế thay đổi theo thời kỳ và quốc gia.", en: "With an assumed 4% annual inflation, $10,000 left idle for 18 years has the purchasing power of only about $4,900 today: nearly half gone without any transaction. The 4% is an assumption for the calculation; actual inflation varies by period and country." },
        { t: "p", only: "en", en: "In the US, inflation is commonly tracked by the Consumer Price Index (CPI), published by the Bureau of Labor Statistics. Savings accounts, Treasury bills and inflation-linked Treasury securities (TIPS) are common reference points when comparing safe options with inflation." },
        { t: "h", vi: "Lợi suất danh nghĩa và lợi suất thực", en: "Nominal and real returns" },
        { t: "p", vi: "Lợi suất danh nghĩa là con số bạn thấy. Lợi suất thực là phần còn lại sau lạm phát. Công thức chính xác: <b>(1 + danh nghĩa) ÷ (1 + lạm phát) − 1</b>. Ví dụ, danh nghĩa 7% và lạm phát 4% cho lợi suất thực khoảng 2,9%, không phải đúng 3%. Nếu lạm phát cao hơn lợi suất danh nghĩa, lợi suất thực là số âm: bạn nghèo đi dù số dư tăng.", en: "The nominal return is the number you see. The real return is what remains after inflation. The exact formula: <b>(1 + nominal) ÷ (1 + inflation) − 1</b>. For example, 7% nominal and 4% inflation give a real return of about 2.9%, not exactly 3%. If inflation exceeds the nominal return, the real return is negative: you get poorer even as the balance rises." },
        { t: "h", vi: "Lãi suất và lạm phát liên hệ thế nào", en: "How interest rates and inflation relate" },
        { t: "ul", items: [
          { vi: "Ngân hàng trung ương thường tăng lãi suất để làm nguội lạm phát và giảm lãi suất để kích thích kinh tế. Đây là xu hướng chung, không phải quy luật tuyệt đối.", en: "Central banks typically raise interest rates to cool inflation and cut them to stimulate the economy. This is a general tendency, not an absolute rule." },
          { vi: "Lãi suất tăng thường làm giảm giá trị hiện tại của dòng tiền tương lai, nên tài sản định giá cao dựa vào tăng trưởng xa thường nhạy cảm hơn.", en: "Rising rates usually reduce the present value of future cash flows, so richly valued assets that depend on distant growth tend to be more sensitive." },
          { vi: "Tiền gửi an toàn có thể có lợi suất thực thấp hoặc âm; tài sản tăng trưởng có biến động lớn nhưng lịch sử cho thấy tiềm năng vượt lạm phát trong dài hạn. Đó là lý do đa dạng hóa theo mục tiêu và thời hạn.", en: "Safe deposits may have a low or negative real return; growth assets are volatile but have historically shown potential to outpace inflation over the long run. That is why you diversify by goal and horizon." },
        ] },
        { t: "note", vi: "Không có tài sản nào luôn thắng lạm phát. Hãy xem lợi suất thực, không chỉ lợi suất danh nghĩa, khi so sánh các lựa chọn.", en: "No asset always beats inflation. Look at real returns, not just nominal ones, when comparing options." },
      ],
      take: [
        { vi: "Tiền để yên mất dần sức mua theo thời gian.", en: "Idle money loses purchasing power over time." },
        { vi: "Lợi suất thực = (1 + danh nghĩa) ÷ (1 + lạm phát) − 1.", en: "Real return = (1 + nominal) ÷ (1 + inflation) − 1." },
        { vi: "So sánh các lựa chọn bằng lợi suất thực.", en: "Compare options on real returns." },
      ],
    },
    /* ---------------------------------------------------------------- 10 */
    {
      id: "doc-bao-cao-tai-chinh", cat: "basics", num: "10", read: 8, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Đọc báo cáo tài chính căn bản", en: "Reading financial statements: the basics" },
      sum: { vi: "Ba báo cáo cốt lõi, các tỷ số thường dùng và những dấu hiệu cảnh báo.", en: "The three core statements, the ratios in common use and the warning signs." },
      blocks: [
        { t: "p", vi: "Khi mua cổ phiếu, bạn mua một phần của doanh nghiệp. Báo cáo tài chính là nơi doanh nghiệp tự công bố tình hình của mình. Biết đọc những điều căn bản giúp bạn không phụ thuộc hoàn toàn vào lời bình luận của người khác.", en: "When you buy a stock you buy a share of a business. Financial statements are where the business reports its own condition. Knowing the basics keeps you from depending entirely on other people's commentary." },
        { t: "h", vi: "Ba báo cáo cốt lõi", en: "The three core statements" },
        { t: "tbl", head: [{ vi: "Báo cáo", en: "Statement" }, { vi: "Trả lời câu hỏi", en: "Answers the question" }, { vi: "Nhìn vào đâu", en: "Look at" }],
          rows: [
            [{ vi: "Kết quả kinh doanh", en: "Income statement" }, { vi: "Trong kỳ, doanh nghiệp lãi hay lỗ?", en: "Did the business make or lose money in the period?" }, { vi: "Doanh thu, biên lợi nhuận, lợi nhuận ròng, xu hướng qua nhiều kỳ", en: "Revenue, margins, net profit, the trend over several periods" }],
            [{ vi: "Bảng cân đối kế toán", en: "Balance sheet" }, { vi: "Tại một thời điểm, doanh nghiệp có gì và nợ gì?", en: "At a point in time, what does it own and owe?" }, { vi: "Tiền mặt, nợ vay, vốn chủ sở hữu", en: "Cash, debt, shareholders' equity" }],
            [{ vi: "Lưu chuyển tiền tệ", en: "Cash-flow statement" }, { vi: "Tiền thực sự vào và ra bao nhiêu?", en: "How much cash actually came in and went out?" }, { vi: "Dòng tiền hoạt động, chi đầu tư, dòng tiền tự do", en: "Operating cash flow, capital spending, free cash flow" }],
          ] },
        { t: "p", vi: "Lợi nhuận kế toán có thể khác với tiền thật. Một doanh nghiệp có thể báo lãi nhưng cạn tiền vì khách chưa trả, hàng tồn kho tăng hoặc chi đầu tư lớn. Vì vậy cần xem cả ba báo cáo cùng nhau.", en: "Accounting profit can differ from real cash. A business can report a profit yet run short of cash because customers have not paid, inventory is piling up or capital spending is heavy. So read all three statements together." },
        { t: "p", only: "en", en: "US-listed companies file annual reports (Form 10-K) and quarterly reports (Form 10-Q) with the SEC, and you can read them for free on the SEC's EDGAR database. Start there rather than with someone's summary." },
        { t: "h", vi: "Các tỷ số thường dùng", en: "Ratios in common use" },
        { t: "ul", items: [
          { vi: "<b>Biên lợi nhuận hoạt động:</b> lợi nhuận hoạt động chia doanh thu. Cho biết doanh nghiệp giữ lại bao nhiêu từ mỗi đồng bán ra.", en: "<b>Operating margin:</b> operating profit divided by revenue. It shows how much is kept from each unit of sales." },
          { vi: "<b>ROE:</b> lợi nhuận ròng chia vốn chủ sở hữu. Đo hiệu quả dùng vốn của cổ đông; cần xem cùng mức nợ, vì nợ cao có thể làm ROE nhìn đẹp một cách giả tạo.", en: "<b>ROE:</b> net income divided by shareholders' equity. It measures how efficiently shareholder capital is used; read it with debt, since high debt can make ROE look flattering." },
          { vi: "<b>Nợ trên vốn:</b> tổng nợ chia vốn chủ sở hữu. Càng cao, doanh nghiệp càng nhạy với lãi suất và suy thoái.", en: "<b>Debt to equity:</b> total debt divided by equity. The higher it is, the more sensitive the business is to interest rates and downturns." },
          { vi: "<b>Dòng tiền tự do:</b> dòng tiền từ hoạt động trừ chi đầu tư. Là lượng tiền còn lại có thể trả nợ, trả cổ tức hoặc tái đầu tư.", en: "<b>Free cash flow:</b> operating cash flow minus capital spending. It is the cash left to repay debt, pay dividends or reinvest." },
          { vi: "<b>P/E và P/S:</b> giá cổ phiếu chia lợi nhuận hoặc doanh thu trên mỗi cổ phiếu. Cho biết bạn đang trả bao nhiêu cho mỗi đồng lợi nhuận hoặc doanh thu; chỉ có ý nghĩa khi so với chính doanh nghiệp qua thời gian và với các doanh nghiệp cùng ngành.", en: "<b>P/E and P/S:</b> share price divided by earnings or sales per share. They show what you pay per unit of earnings or sales; they mean something only against the company's own history and against peers in the same industry." },
        ] },
        { t: "h", vi: "Những dấu hiệu cần nhìn kỹ hơn", en: "Signs that deserve a closer look" },
        { t: "ul", items: [
          { vi: "Doanh thu tăng nhưng dòng tiền hoạt động liên tục âm.", en: "Revenue rising while operating cash flow stays negative." },
          { vi: "Nợ tăng nhanh hơn doanh thu hoặc lợi nhuận.", en: "Debt growing faster than revenue or profit." },
          { vi: "Lợi nhuận phụ thuộc vào khoản thu nhập bất thường, không lặp lại.", en: "Profit that relies on one-off income that will not repeat." },
          { vi: "Liên tục phát hành thêm cổ phiếu, làm loãng phần sở hữu của bạn.", en: "Constantly issuing new shares, diluting your ownership." },
          { vi: "Số liệu khó hiểu hoặc thay đổi cách trình bày giữa các năm.", en: "Figures that are hard to follow or presentation that changes between years." },
        ] },
        { t: "note", vi: "Một tỷ số đứng riêng không kết luận được gì. Hãy so sánh qua nhiều năm và với các doanh nghiệp cùng ngành.", en: "A single ratio on its own tells you little. Compare over several years and against peers in the same industry." },
      ],
      take: [
        { vi: "Đọc ba báo cáo cùng nhau: lãi kế toán khác tiền thật.", en: "Read the three statements together: accounting profit is not cash." },
        { vi: "Luôn xem nợ và dòng tiền tự do, không chỉ lợi nhuận.", en: "Always look at debt and free cash flow, not just profit." },
        { vi: "So sánh theo thời gian và theo ngành, không đọc tỷ số đơn lẻ.", en: "Compare over time and by industry; never read a ratio alone." },
      ],
    },
    /* ---------------------------------------------------------------- 11 */
    {
      id: "dinh-gia-co-ban", cat: "basics", num: "11", read: 7, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Định giá cơ bản: giá và giá trị", en: "Valuation basics: price versus value" },
      sum: { vi: "Phân biệt giá với giá trị, các cách nhìn định giá thông dụng và vì sao cần biên an toàn.", en: "Telling price from value, common ways of looking at valuation and why a margin of safety matters." },
      blocks: [
        { t: "p", vi: "Giá là số tiền bạn phải trả hôm nay. Giá trị là thứ bạn nhận được, tức khả năng tạo ra dòng tiền của tài sản trong tương lai. Hai thứ này có thể lệch nhau rất xa và rất lâu. Định giá là nỗ lực ước lượng giá trị để so với giá.", en: "Price is what you pay today. Value is what you receive: the asset's ability to generate cash flow in the future. The two can diverge widely and for a long time. Valuation is the attempt to estimate value to compare it with price." },
        { t: "h", vi: "Ba cách nhìn thông dụng", en: "Three common lenses" },
        { t: "ol", items: [
          { vi: "<b>Tỷ số định giá (P/E, P/S):</b> nhanh và dễ so sánh, nhưng dễ gây hiểu lầm nếu so khác ngành hoặc khi lợi nhuận đang ở đỉnh hay đáy chu kỳ.", en: "<b>Valuation ratios (P/E, P/S):</b> quick and easy to compare, but misleading across industries or when earnings are at a cycle peak or trough." },
          { vi: "<b>Chiết khấu dòng tiền (DCF):</b> ước lượng dòng tiền tương lai rồi quy về hiện tại. Mạnh về lý thuyết, nhưng kết quả rất nhạy với giả định về tăng trưởng và lãi suất chiết khấu: thay đổi nhỏ trong giả định cho ra con số rất khác.", en: "<b>Discounted cash flow (DCF):</b> estimate future cash flows and bring them to the present. Strong in theory, but the result is very sensitive to growth and discount-rate assumptions: small changes give very different numbers." },
          { vi: "<b>So với lịch sử và đối thủ:</b> doanh nghiệp đang được định giá thế nào so với chính nó trong quá khứ và so với các doanh nghiệp tương tự.", en: "<b>Against history and peers:</b> how the business is priced relative to its own past and to similar businesses." },
        ] },
        { t: "h", vi: "Biên an toàn", en: "Margin of safety" },
        { t: "p", vi: "Vì mọi ước lượng đều có sai số, nhà đầu tư giá trị thường chỉ mua khi giá thấp hơn giá trị ước tính một khoảng đáng kể. Khoảng đệm đó gọi là biên an toàn. Ví dụ minh họa: nếu bạn ước tính giá trị khoảng 100 và chỉ sẵn sàng trả tối đa 70, bạn có đệm 30% cho các sai sót trong ước lượng. Con số 30% chỉ là ví dụ.", en: "Because every estimate has error, value investors typically buy only when the price is meaningfully below estimated value. That cushion is called a margin of safety. As an illustration: if you estimate value at about 100 and are only willing to pay up to 70, you have a 30% cushion for errors in your estimate. The 30% is only an example." },
        { t: "h", vi: "Những điều cần nhớ", en: "Things to remember" },
        { t: "ul", items: [
          { vi: "Rẻ không có nghĩa là tốt. Doanh nghiệp suy yếu thường trông rẻ, đó là \"bẫy giá trị\".", en: "Cheap does not mean good. A deteriorating business often looks cheap: a “value trap”." },
          { vi: "Đắt không có nghĩa là sắp giảm. Tài sản đắt có thể còn đắt hơn trong nhiều năm.", en: "Expensive does not mean about to fall. Expensive assets can stay expensive for years." },
          { vi: "Chất lượng quan trọng ngang giá: doanh nghiệp tốt ở giá hợp lý thường bền hơn doanh nghiệp kém ở giá rẻ.", en: "Quality matters as much as price: a good business at a fair price is often more durable than a poor business at a low price." },
          { vi: "Với tài sản không tạo dòng tiền rõ ràng, việc định giá khó và bất định hơn nhiều; hãy giảm quy mô vị thế tương ứng.", en: "For assets without a clear cash flow, valuation is much harder and more uncertain; size positions accordingly." },
        ] },
      ],
      take: [
        { vi: "Giá là thứ bạn trả, giá trị là thứ bạn nhận.", en: "Price is what you pay; value is what you get." },
        { vi: "Mọi định giá đều có sai số, nên cần biên an toàn.", en: "Every valuation has error, hence the margin of safety." },
        { vi: "Rẻ chưa chắc tốt, đắt chưa chắc sắp giảm.", en: "Cheap is not necessarily good, expensive is not necessarily about to fall." },
      ],
    },
    /* ---------------------------------------------------------------- 12 */
    {
      id: "quy-chi-so-etf", cat: "basics", num: "12", read: 6, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Quỹ chỉ số và ETF: đầu tư thụ động và chủ động", en: "Index funds and ETFs: passive and active investing" },
      sum: { vi: "Quỹ chỉ số và ETF là gì, ưu và nhược điểm của đầu tư thụ động so với chủ động.", en: "What index funds and ETFs are, and the pros and cons of passive versus active investing." },
      blocks: [
        { t: "h", vi: "Quỹ chỉ số và ETF", en: "Index funds and ETFs" },
        { t: "p", vi: "Quỹ chỉ số là quỹ cố gắng sao chép một chỉ số thị trường, ví dụ nhóm 500 công ty lớn của Mỹ trong S&P 500, bằng cách nắm giữ các thành phần của chỉ số đó. ETF (quỹ hoán đổi danh mục) thường là quỹ chỉ số được giao dịch trên sàn như một cổ phiếu. Khi mua một đơn vị, bạn sở hữu một phần của cả rổ tài sản.", en: "An index fund tries to replicate a market index, for example the 500 large US companies in the S&P 500, by holding its components. An ETF (exchange-traded fund) is usually an index fund that trades on an exchange like a stock. When you buy a unit you own a slice of the whole basket." },
        { t: "h", vi: "Thụ động và chủ động", en: "Passive and active" },
        { t: "tbl", head: [{ vi: "", en: "" }, { vi: "Thụ động", en: "Passive" }, { vi: "Chủ động", en: "Active" }],
          rows: [
            [{ vi: "Mục tiêu", en: "Goal" }, { vi: "Đi theo thị trường", en: "Track the market" }, { vi: "Cố gắng vượt thị trường", en: "Try to beat the market" }],
            [{ vi: "Phí", en: "Fees" }, { vi: "Thường thấp", en: "Usually low" }, { vi: "Thường cao hơn", en: "Usually higher" }],
            [{ vi: "Đa dạng hóa", en: "Diversification" }, { vi: "Rộng theo chỉ số", en: "Broad, by index" }, { vi: "Tùy người quản lý", en: "Depends on the manager" }],
            [{ vi: "Rủi ro đặc thù", en: "Specific risk" }, { vi: "Chịu toàn bộ rủi ro thị trường", en: "Bears the full market risk" }, { vi: "Thêm rủi ro chọn sai và người quản lý", en: "Adds the risk of wrong picks and the manager" }],
          ] },
        { t: "p", vi: "Một số nghiên cứu cho thấy sau khi trừ phí, nhiều quỹ chủ động không vượt được chỉ số tương ứng trong dài hạn. Điều này không có nghĩa mọi quỹ chủ động đều kém, mà cho thấy chi phí là một rào cản có thật.", en: "Some studies find that after fees, many active funds fail to beat their benchmark over the long run. This does not mean every active fund is poor; it shows that cost is a real hurdle." },
        { t: "h", vi: "Những điều cần kiểm tra trước khi mua", en: "What to check before buying" },
        { t: "ul", items: [
          { vi: "<b>Chỉ số theo dõi:</b> quỹ theo dõi gì, có tập trung vào vài công ty hoặc vài ngành không?", en: "<b>Index tracked:</b> what does the fund follow, and is it concentrated in a few companies or sectors?" },
          { vi: "<b>Tổng chi phí:</b> phí quản lý hằng năm, chênh lệch giá mua bán, phí giao dịch.", en: "<b>Total cost:</b> annual management fee, bid-ask spread, trading fees." },
          { vi: "<b>Sai lệch so với chỉ số</b> (tracking difference): quỹ có bám sát chỉ số không?", en: "<b>Tracking difference:</b> does the fund follow the index closely?" },
          { vi: "<b>Cấu trúc và nơi lưu ký:</b> quỹ nắm giữ tài sản thật hay dùng sản phẩm phái sinh; ai giữ tài sản.", en: "<b>Structure and custody:</b> does the fund hold the real assets or use derivatives, and who holds the assets." },
          { vi: "<b>Tiền tệ và thuế:</b> tài sản định giá bằng đồng tiền nào và bạn chịu thuế ra sao ở nơi cư trú.", en: "<b>Currency and tax:</b> which currency the assets are priced in and how you are taxed where you live." },
        ] },
        { t: "p", only: "en", en: "In the US, many broad index funds and ETFs charge very low expense ratios. Check each fund's expense ratio and how its distributions are taxed in your account type." },
        { t: "note", vi: "Quỹ chỉ số đa dạng hóa rủi ro doanh nghiệp đơn lẻ nhưng không loại bỏ rủi ro thị trường: khi thị trường giảm sâu, quỹ chỉ số cũng giảm.", en: "An index fund diversifies single-company risk but does not remove market risk: when the market falls sharply, the index fund falls too." },
      ],
      take: [
        { vi: "Quỹ chỉ số và ETF cho bạn quyền sở hữu một rổ tài sản trong một lần mua.", en: "Index funds and ETFs give you a basket of assets in one purchase." },
        { vi: "Phí là rào cản có thật của đầu tư chủ động.", en: "Fees are a real hurdle for active investing." },
        { vi: "Đa dạng hóa không loại bỏ rủi ro thị trường.", en: "Diversification does not remove market risk." },
      ],
    },
    /* ---------------------------------------------------------------- 13 */
    {
      id: "tam-ly-dau-tu", cat: "safety", num: "13", read: 7, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Tâm lý đầu tư: những thiên kiến phổ biến", en: "Investor psychology: common biases" },
      sum: { vi: "Sáu thiên kiến hay khiến nhà đầu tư quyết định sai, và cách chống lại từng thiên kiến bằng quy tắc.", en: "Six biases that often lead investors astray, and how to counter each with a rule." },
      blocks: [
        { t: "p", vi: "Hầu hết sai lầm đầu tư không đến từ thiếu thông tin mà từ cách não bộ xử lý rủi ro và mất mát. Biết tên các thiên kiến này không làm bạn miễn nhiễm, nhưng giúp bạn thiết kế quy tắc để chống lại chúng.", en: "Most investing mistakes come not from missing information but from how the brain handles risk and loss. Knowing the names of these biases does not make you immune, but it helps you design rules to counter them." },
        { t: "tbl", head: [{ vi: "Thiên kiến", en: "Bias" }, { vi: "Biểu hiện", en: "How it shows up" }, { vi: "Quy tắc đối phó", en: "A countermeasure" }],
          rows: [
            [{ vi: "Né tránh mất mát", en: "Loss aversion" }, { vi: "Nỗi đau mất mát thường được ước tính mạnh hơn khoảng gấp đôi niềm vui của lợi ích tương đương; dẫn đến giữ mãi khoản lỗ hoặc bán sớm khoản lãi", en: "The pain of a loss is often estimated at roughly twice the pleasure of an equal gain; it leads to holding losers forever or selling winners too early" }, { vi: "Đặt điều kiện bán bằng văn bản trước khi mua", en: "Write sell conditions down before buying" }],
            [{ vi: "FOMO và hành vi bầy đàn", en: "FOMO and herding" }, { vi: "Mua vì mọi người đang mua", en: "Buying because everyone is buying" }, { vi: "Chờ 48 giờ và viết luận điểm trước khi mua", en: "Wait 48 hours and write the thesis before buying" }],
            [{ vi: "Quá tự tin", en: "Overconfidence" }, { vi: "Đánh giá quá cao khả năng dự đoán; giao dịch quá nhiều", en: "Overrating your ability to predict; trading too much" }, { vi: "Ghi nhật ký quyết định và kết quả để đối chiếu", en: "Keep a journal of decisions and outcomes to check" }],
            [{ vi: "Neo giá", en: "Anchoring" }, { vi: "Bám vào giá mua hoặc giá đỉnh cũ làm chuẩn", en: "Fixating on your purchase price or an old peak" }, { vi: "Hỏi: nếu hôm nay có tiền mặt, tôi có mua tài sản này ở giá này không?", en: "Ask: if I held cash today, would I buy this at this price?" }],
            [{ vi: "Thiên kiến xác nhận", en: "Confirmation bias" }, { vi: "Chỉ đọc thông tin ủng hộ quan điểm của mình", en: "Reading only information that supports your view" }, { vi: "Chủ động tìm lập luận phản bác mạnh nhất", en: "Actively look for the strongest counter-argument" }],
            [{ vi: "Chi phí chìm", en: "Sunk cost" }, { vi: "Giữ hoặc mua thêm vì đã bỏ nhiều vào đó", en: "Holding or adding because you have put a lot in" }, { vi: "Chỉ xét tương lai: luận điểm hôm nay còn đúng không?", en: "Consider only the future: does the thesis still hold today?" }],
          ] },
        { t: "h", vi: "Biến quy tắc thành hệ thống", en: "Turning rules into a system" },
        { t: "ul", items: [
          { vi: "<b>Tự động hóa</b> những gì có thể: góp tiền định kỳ, cân bằng lại theo lịch.", en: "<b>Automate</b> what you can: regular contributions, scheduled rebalancing." },
          { vi: "<b>Tạo ma sát</b> cho quyết định bốc đồng: đợi qua đêm, xóa ứng dụng giao dịch khỏi màn hình chính.", en: "<b>Add friction</b> to impulsive decisions: sleep on it, remove trading apps from the home screen." },
          { vi: "<b>Giảm tần suất xem</b> giá và tin tức.", en: "<b>Check less often:</b> prices and news." },
          { vi: "<b>Có người phản biện:</b> một người có kỷ luật sẽ hỏi bạn những câu khó.", en: "<b>Have a challenger:</b> a disciplined person who asks you the hard questions." },
        ] },
      ],
      take: [
        { vi: "Thiên kiến là mặc định của con người; hãy chống bằng quy tắc, không bằng ý chí.", en: "Bias is the human default; counter it with rules, not willpower." },
        { vi: "Viết điều kiện mua và bán trước khi vào lệnh.", en: "Write the buy and sell conditions before entering." },
        { vi: "Tạo ma sát cho quyết định bốc đồng.", en: "Add friction to impulsive decisions." },
      ],
    },
    /* ---------------------------------------------------------------- 14 */
    {
      id: "nhan-dien-lua-dao", cat: "safety", num: "14", read: 6, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Nhận diện lừa đảo đầu tư", en: "Spotting investment scams" },
      sum: { vi: "Các dấu hiệu cảnh báo phổ biến và danh sách kiểm tra trước khi đưa tiền cho bất kỳ ai.", en: "Common warning signs and a checklist before you hand money to anyone." },
      blocks: [
        { t: "p", vi: "Lừa đảo đầu tư tồn tại ở mọi thời kỳ và mọi loại tài sản, và ngày càng tinh vi nhờ mạng xã hội và tài liệu giả. Người bị lừa không phải là người kém thông minh: kẻ lừa đảo khai thác niềm tin, sự cấp bách và mong muốn thoát khỏi khó khăn.", en: "Investment scams exist in every era and every asset class, and are getting more sophisticated through social media and forged documents. Victims are not unintelligent: scammers exploit trust, urgency and the wish to escape hardship." },
        { t: "h", vi: "Các dấu hiệu cảnh báo", en: "Warning signs" },
        { t: "ul", items: [
          { vi: "<b>Cam kết lợi nhuận cao hoặc \"chắc chắn\".</b> Không có khoản đầu tư hợp pháp nào bảo đảm lợi nhuận cao mà không có rủi ro.", en: "<b>Promises of high or “guaranteed” returns.</b> No legitimate investment guarantees high returns without risk." },
          { vi: "<b>Thúc giục.</b> \"Chỉ còn hôm nay\", \"chỉ còn vài suất\".", en: "<b>Pressure.</b> “Today only”, “only a few spots left”." },
          { vi: "<b>Lợi nhuận đều đặn bất thường</b> mà không giải thích được nguồn gốc. Mô hình Ponzi trả lãi cho người cũ bằng tiền của người mới; vụ Madoff bị phát hiện năm 2008 liên quan đến hàng chục tỷ USD số dư không có thật.", en: "<b>Unusually steady returns</b> with no explainable source. A Ponzi scheme pays old investors with new investors' money; the Madoff case uncovered in 2008 involved tens of billions of dollars in non-existent balances." },
          { vi: "<b>Yêu cầu nộp thêm \"phí\" hoặc \"thuế\" để rút tiền.</b> Đây là dấu hiệu rất thường gặp của nền tảng giả.", en: "<b>Demands for extra “fees” or “taxes” to withdraw.</b> A very common sign of a fake platform." },
          { vi: "<b>Mời qua tin nhắn riêng, nhóm kín, người lạ thân thiện</b> dẫn dắt bạn sang ứng dụng hoặc trang web không rõ nguồn gốc.", en: "<b>Invitations through private messages, closed groups, friendly strangers</b> steering you to an app or site of unknown origin." },
          { vi: "<b>Mạo danh người nổi tiếng</b> hoặc tổ chức uy tín, đôi khi bằng video giả.", en: "<b>Impersonation of famous people</b> or reputable organizations, sometimes with fake video." },
          { vi: "<b>Không có thông tin pháp lý rõ ràng</b> hoặc giấy phép không tra cứu được tại cơ quan quản lý.", en: "<b>No clear legal information</b> or a license that cannot be found at the regulator." },
        ] },
        { t: "h", vi: "Danh sách kiểm tra trước khi chuyển tiền", en: "Checklist before you transfer money" },
        { t: "ol", items: [
          { vi: "Tự tra tên pháp nhân và giấy phép trên sổ đăng ký của cơ quan quản lý, không dùng đường dẫn do người mời gửi.", en: "Look up the legal entity and license yourself on the regulator's register; do not use a link the inviter sent." },
          { vi: "Tìm cảnh báo về tên nền tảng hoặc người mời trên các trang của cơ quan quản lý và báo chí uy tín.", en: "Search for warnings about the platform or inviter on regulators' pages and reputable press." },
          { vi: "Hỏi: tiền kiếm được từ đâu, ai là bên giữ tiền của tôi, tôi rút bằng cách nào?", en: "Ask: where does the return come from, who holds my money, how do I withdraw?" },
          { vi: "Thử rút một khoản nhỏ trước, và chú ý nếu bị chặn hoặc bị đòi thêm phí.", en: "Test a small withdrawal first, and watch for blocks or extra fee demands." },
          { vi: "Không bao giờ chia sẻ mật khẩu, mã xác thực hay cụm từ khôi phục ví với bất kỳ ai.", en: "Never share passwords, authentication codes or wallet recovery phrases with anyone." },
        ] },
        { t: "note", vi: "Nếu bạn nghi ngờ mình đã bị lừa: dừng chuyển tiền ngay, giữ lại toàn bộ tin nhắn và chứng từ, và liên hệ ngân hàng cùng cơ quan chức năng tại nơi bạn sống.", en: "If you suspect you have been scammed: stop sending money at once, keep all messages and receipts, and contact your bank and the authorities where you live." },
      ],
      take: [
        { vi: "Lợi nhuận cao “chắc chắn” là dấu hiệu cảnh báo đỏ.", en: "“Guaranteed” high returns are a red flag." },
        { vi: "Tự tra giấy phép, đừng dùng đường dẫn do người mời gửi.", en: "Check licenses yourself; do not use links the inviter sends." },
        { vi: "Bị đòi thêm phí để rút tiền là dấu hiệu nền tảng giả.", en: "Being asked for extra fees to withdraw signals a fake platform." },
      ],
    },
    /* ---------------------------------------------------------------- 15 */
    {
      id: "an-toan-tai-san-so", cat: "safety", num: "15", read: 7, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "An toàn khi dùng sàn giao dịch và tài sản số", en: "Staying safe on exchanges and with digital assets" },
      sum: { vi: "Danh sách kiểm tra bảo mật tài khoản, lựa chọn nền tảng và cách giảm rủi ro khi giữ tài sản trên sàn.", en: "A checklist for account security, choosing a platform and reducing risk when holding assets on an exchange." },
      blocks: [
        { t: "p", vi: "Khi giữ tài sản trên một sàn giao dịch, bạn đối mặt hai nhóm rủi ro: rủi ro bên thứ ba (sàn gặp sự cố, bị tấn công hoặc phá sản) và rủi ro cá nhân (tài khoản của bạn bị chiếm đoạt hoặc bạn bị lừa). Cả hai đều có thể giảm bớt bằng thói quen cụ thể.", en: "Holding assets on an exchange exposes you to two kinds of risk: third-party risk (the exchange has an incident, is hacked or fails) and personal risk (your account is taken over or you are scammed). Both can be reduced with specific habits." },
        { t: "h", vi: "Bảo mật tài khoản", en: "Securing your account" },
        { t: "ul", items: [
          { vi: "Dùng mật khẩu dài, riêng biệt cho từng dịch vụ, lưu bằng trình quản lý mật khẩu.", en: "Use long, unique passwords for each service, stored in a password manager." },
          { vi: "Bật xác thực hai lớp bằng ứng dụng xác thực hoặc khóa bảo mật; tránh dùng tin nhắn SMS khi có lựa chọn khác, vì SIM có thể bị chiếm.", en: "Turn on two-factor authentication with an authenticator app or security key; avoid SMS where there is an alternative, because SIMs can be hijacked." },
          { vi: "Dùng một địa chỉ email riêng, được bảo vệ tốt, cho tài khoản đầu tư.", en: "Use a separate, well-protected email address for investment accounts." },
          { vi: "Bật các tính năng của sàn như mã chống lừa đảo trong email, danh sách địa chỉ rút tiền được phép, và giới hạn rút.", en: "Enable platform features such as an anti-phishing code in emails, a withdrawal address allowlist and withdrawal limits." },
          { vi: "Chỉ vào sàn bằng ứng dụng chính thức hoặc đường dẫn bạn tự lưu; cẩn thận với quảng cáo và đường dẫn giả.", en: "Reach the exchange only through the official app or a link you saved yourself; beware of ads and spoofed links." },
        ] },
        { t: "h", vi: "Chọn và đánh giá nền tảng", en: "Choosing and evaluating a platform" },
        { t: "ul", items: [
          { vi: "<b>Pháp lý:</b> pháp nhân nào phục vụ bạn, ở quốc gia nào, có giấy phép hay đăng ký nào, và giấy phép đó có phạm vi dịch vụ đến đâu. Tra cứu trên sổ đăng ký của cơ quan quản lý.", en: "<b>Regulation:</b> which legal entity serves you, in which country, with which license or registration, and what services that license covers. Check the regulator's register." },
          { vi: "<b>Lịch sử và minh bạch:</b> thời gian hoạt động, sự cố bảo mật trước đây, cách xử lý với người dùng.", en: "<b>Track record and transparency:</b> time in operation, past security incidents, how users were treated." },
          { vi: "<b>Bằng chứng dự trữ:</b> một số sàn công bố bằng chứng dự trữ. Hãy hiểu rằng nó chỉ là một phần bức tranh nếu không cho thấy cả nghĩa vụ phải trả.", en: "<b>Proof of reserves:</b> some exchanges publish it. Understand that it is only part of the picture if it does not show liabilities as well." },
          { vi: "<b>Chi phí và thanh khoản:</b> phí, độ sâu sổ lệnh, tốc độ nạp rút.", en: "<b>Costs and liquidity:</b> fees, order-book depth, deposit and withdrawal speed." },
        ] },
        { t: "h", vi: "Giảm rủi ro khi giữ tài sản trên sàn", en: "Reducing risk when holding assets on an exchange" },
        { t: "p", vi: "Sự sụp đổ của sàn FTX vào tháng 11 năm 2022 cho thấy việc để toàn bộ tài sản ở một bên giữ là rủi ro thật. Hãy chỉ để trên sàn số tiền bạn cần cho giao dịch, chia tài sản giữa nhiều nơi nếu quy mô lớn, và cân nhắc tự lưu ký đối với phần dài hạn nếu bạn hiểu rõ cách bảo quản. Tự lưu ký chuyển trách nhiệm sang bạn: mất cụm từ khôi phục thì không ai giúp được.", en: "The collapse of the FTX exchange in November 2022 showed that leaving all assets with a single custodian is a real risk. Keep on an exchange only what you need for trading, split larger holdings across places, and consider self-custody for the long-term portion if you fully understand how to safeguard it. Self-custody moves responsibility to you: if you lose the recovery phrase, nobody can help." },
        { t: "p", only: "en", en: "For US readers: assets held on a crypto exchange are generally not covered by FDIC or SIPC insurance, unlike bank deposits and brokerage cash and securities at SIPC member firms. Treat exchange balances as uninsured." },
        { t: "note", vi: "Quy tắc đơn giản: chỉ để trên sàn số tiền mà bạn chấp nhận có thể phải chờ lâu để lấy lại, hoặc mất, mà không ảnh hưởng đến cuộc sống.", en: "A simple rule: keep on an exchange only what you could accept waiting a long time to recover, or losing, without affecting your life." },
      ],
      take: [
        { vi: "Bật xác thực hai lớp bằng ứng dụng, dùng mật khẩu riêng cho từng dịch vụ.", en: "Enable app-based two-factor authentication and use a unique password for each service." },
        { vi: "Tự tra giấy phép của pháp nhân phục vụ bạn.", en: "Check the license of the entity serving you yourself." },
        { vi: "Đừng để toàn bộ tài sản ở một nơi.", en: "Do not keep all your assets in one place." },
      ],
    },
    /* ---------------------------------------------------------------- 16 */
    {
      id: "bat-dau-dau-tu", cat: "basics", num: "16", read: 9, upd: "29/11/2026", fmt: { vi: "Bài đọc", en: "Article" },
      title: { vi: "Bắt đầu đầu tư từ đâu: lộ trình 7 bước và 10 câu hỏi thường gặp", en: "Where to start investing: a 7-step roadmap and 10 common questions" },
      sum: { vi: "Lộ trình cho người mới và câu trả lời thẳng thắn cho những câu hỏi nhà đầu tư hỏi nhiều nhất: bao nhiêu vốn, mua gì, khi nào mua, khi nào bán.", en: "A roadmap for beginners and straight answers to what investors ask most: how much capital, what to buy, when to buy, when to sell." },
      blocks: [
        { t: "p", vi: "Câu hỏi nhà đầu tư quan tâm nhất thường là \"mua gì, khi nào?\". Câu trả lời trung thực là: không ai biết chắc, và bất kỳ ai hứa chắc đều đáng nghi. Điều có thể làm là xây một quy trình để quyết định tốt trong điều kiện không chắc chắn. Bài này gom lại quy trình đó thành bảy bước, rồi trả lời mười câu hỏi phổ biến nhất.", en: "The question investors care about most is usually “what to buy and when?”. The honest answer is that nobody knows for sure, and anyone who promises certainty deserves suspicion. What you can do is build a process for deciding well under uncertainty. This article gathers that process into seven steps, then answers the ten most common questions." },
        { t: "h", vi: "Lộ trình bảy bước", en: "A seven-step roadmap" },
        { t: "ol", items: [
          { vi: "<b>Xác định mục tiêu và thời hạn.</b> Tiền này dùng để làm gì và bao giờ cần? Mục tiêu khác nhau cần cách đầu tư khác nhau (xem tài liệu 02).", en: "<b>Define the goal and horizon.</b> What is this money for and when is it needed? Different goals need different approaches (see document 02)." },
          { vi: "<b>Làm vững nền tài chính.</b> Quỹ khẩn cấp ba đến sáu tháng chi tiêu, trả nợ lãi cao, bảo hiểm cơ bản (xem tài liệu 03).", en: "<b>Firm up your finances.</b> An emergency fund of three to six months, repaying high-interest debt, basic insurance (see document 03)." },
          { vi: "<b>Học nền tảng trước khi bỏ tiền.</b> Lãi kép, lạm phát, rủi ro và sụt giảm (tài liệu 08, 09, 04). Bạn không cần biết tất cả, nhưng cần hiểu điều mình mua.", en: "<b>Learn the basics before committing money.</b> Compounding, inflation, risk and drawdowns (documents 08, 09, 04). You do not need to know everything, but you need to understand what you buy." },
          { vi: "<b>Viết bản chính sách đầu tư một trang.</b> Tỷ trọng mục tiêu, giới hạn tập trung, điều kiện thay đổi kế hoạch (tài liệu 02).", en: "<b>Write a one-page investment policy.</b> Target weights, concentration limits, conditions for changing the plan (document 02)." },
          { vi: "<b>Chọn công cụ đơn giản và nền tảng an toàn.</b> Người mới thường bắt đầu từ công cụ đa dạng hóa, chi phí thấp như quỹ chỉ số (tài liệu 12), và kiểm tra pháp lý, bảo mật của nền tảng (tài liệu 15).", en: "<b>Choose simple tools and a safe platform.</b> Beginners often start with diversified, low-cost tools such as index funds (document 12), and check the platform's regulation and security (document 15)." },
          { vi: "<b>Bắt đầu nhỏ và đều đặn.</b> Góp định kỳ một số tiền bạn chấp nhận mất mà không ảnh hưởng cuộc sống. Học bằng số tiền nhỏ trước khi tăng quy mô (tài liệu 03).", en: "<b>Start small and steady.</b> Contribute regularly an amount you could lose without affecting your life. Learn with small sums before scaling up (document 03)." },
          { vi: "<b>Xem lại theo lịch và ghi nhật ký.</b> Mỗi quý hoặc mỗi nửa năm: cân bằng lại, đối chiếu kế hoạch, ghi bài học (tài liệu 13).", en: "<b>Review on a schedule and keep a journal.</b> Each quarter or half-year: rebalance, check against the plan, record lessons (document 13)." },
        ] },
        { t: "h", vi: "Mười câu hỏi thường gặp", en: "Ten common questions" },
        { t: "h3", vi: "1. Cần bao nhiêu vốn để bắt đầu?", en: "1. How much capital do I need to start?" },
        { t: "p", vi: "Không có con số kỳ diệu. Hãy bắt đầu với số tiền nhỏ bạn chấp nhận mất. Thói quen đều đặn và hiểu biết quan trọng hơn quy mô ban đầu. Chỉ cần lưu ý phí cố định, vì với khoản nhỏ phí có thể chiếm tỷ lệ lớn.", en: "There is no magic number. Start with a small amount you accept losing. A steady habit and understanding matter more than the initial size. Just watch fixed fees, since on small sums they can take a large share." },
        { t: "p", only: "en", en: "In the US, many brokerages let you start with small amounts and buy fractional shares. Compare fees, and check that the broker is a SIPC member." },
        { t: "h3", vi: "2. Nên mua gì?", en: "2. What should I buy?" },
        { t: "p", vi: "Không thể trả lời chung cho mọi người, vì phụ thuộc mục tiêu, thời hạn và mức chịu rủi ro của bạn. Quy tắc an toàn: không mua thứ bạn không giải thích được, và ưu tiên đa dạng hóa trước khi tìm cơ hội cụ thể.", en: "There is no answer that fits everyone; it depends on your goal, horizon and risk tolerance. A safe rule: do not buy what you cannot explain, and prioritize diversification before hunting for specific opportunities." },
        { t: "h3", vi: "3. Khi nào là thời điểm tốt để mua?", en: "3. When is a good time to buy?" },
        { t: "p", vi: "Không ai biết trước. Nghiên cứu về thời điểm thị trường cho thấy rất khó chọn đúng liên tục. Mua đều theo kế hoạch giúp bạn không phải đoán (tài liệu 03).", en: "Nobody knows in advance. Research on market timing shows it is very hard to get right repeatedly. Buying steadily by plan means you do not have to guess (document 03)." },
        { t: "h3", vi: "4. Khi nào nên bán?", en: "4. When should I sell?" },
        { t: "p", vi: "Có lý do tốt: luận điểm đầu tư đã sai; bạn cần tiền cho mục tiêu đã định; tỷ trọng vượt kế hoạch và cần cân bằng lại; hoặc bạn đã phân tích có chứng cứ một lựa chọn tốt hơn. \"Giá đang giảm\" hay \"giá đang tăng\" tự nó không phải lý do.", en: "Good reasons: the thesis has failed; you need the money for the defined goal; the weight exceeds the plan and needs rebalancing; or you have analyzed, with evidence, a better option. “The price is falling” or “the price is rising” is not a reason by itself." },
        { t: "h3", vi: "5. Có nên dồn hết vốn vào một cơ hội tốt?", en: "5. Should I put everything into one great opportunity?" },
        { t: "p", vi: "Không. Dồn vốn làm một sai lầm có thể phá hủy danh mục (tài liệu 04). Hãy đặt giới hạn tập trung bằng văn bản.", en: "No. Concentrating capital lets one mistake wreck the portfolio (document 04). Set written concentration limits." },
        { t: "h3", vi: "6. Lợi nhuận bao nhiêu là hợp lý?", en: "6. What return is reasonable?" },
        { t: "p", vi: "Không có con số bảo đảm. Lợi suất cao thường đi cùng rủi ro cao. Hãy cảnh giác với mọi lời hứa lợi nhuận cao hoặc đều đặn (tài liệu 14).", en: "There is no guaranteed number. High returns usually come with high risk. Be wary of any promise of high or steady returns (document 14)." },
        { t: "h3", vi: "7. Nên tin ai khi tìm lời khuyên?", en: "7. Whom should I trust for advice?" },
        { t: "p", vi: "Hãy hỏi người đó kiếm tiền bằng cách nào. Hoa hồng, quảng cáo hay phí quản lý đều tạo động cơ. Chính WISTONE CAPITAL có thể nhận hoa hồng từ các liên kết giới thiệu ở mục xếp hạng sàn crypto, vì vậy hãy xem nội dung của chúng tôi là thông tin để tham khảo và tự kiểm chứng, không phải lời khuyên cá nhân hóa.", en: "Ask how the person makes money. Commissions, advertising and management fees all create incentives. WISTONE CAPITAL itself may earn commissions from the referral links in the crypto exchange rankings, so treat our content as information to reference and verify, not personalized advice." },
        { t: "h3", vi: "8. Crypto hoặc cổ phiếu token hóa có nên dùng không?", en: "8. Should I use crypto or tokenised stocks?" },
        { t: "p", vi: "Chúng thường biến động mạnh hơn và có rủi ro riêng về nền tảng, lưu ký, pháp lý. Nếu tham gia, hãy chỉ dùng một phần nhỏ trong giỏ tăng trưởng, với số tiền bạn chấp nhận mất, và hiểu rõ nền tảng (tài liệu 15 và 17).", en: "They are usually more volatile and carry their own platform, custody and regulatory risks. If you take part, use only a small part of the growth bucket, an amount you accept losing, and understand the platform well (documents 15 and 17)." },
        { t: "h3", vi: "9. Tôi đang lỗ nặng, nên làm gì?", en: "9. I am down heavily. What should I do?" },
        { t: "p", vi: "Dừng việc vay thêm hoặc dồn thêm để \"gỡ\". Kiểm tra tiền cần dùng và luận điểm đầu tư trước khi hành động (tài liệu 05 và 07). Nếu mức lỗ ảnh hưởng đến cuộc sống, hãy nói chuyện với một chuyên gia tài chính độc lập.", en: "Stop borrowing or piling in to “win it back”. Check the money you need and the thesis before acting (documents 05 and 07). If the loss affects your life, talk to an independent financial professional." },
        { t: "h3", vi: "10. Nên đầu tư hay trả nợ trước?", en: "10. Should I invest or repay debt first?" },
        { t: "p", vi: "Nợ lãi suất cao thường nên được trả trước, vì trả nợ tương đương lợi suất chắc chắn bằng mức lãi đó, khó tìm ở tài sản đầu tư. Nợ lãi suất thấp thì cần cân nhắc theo hoàn cảnh (tài liệu 03).", en: "High-interest debt should usually be repaid first, because repaying it is equivalent to a certain return at that rate, hard to find in investments. Low-interest debt needs weighing by circumstance (document 03)." },
        { t: "note", vi: "Không có bước nào trong lộ trình này bảo đảm lợi nhuận. Mục đích của nó là giúp bạn ra quyết định có kỷ luật và sống sót đủ lâu để tri thức và thời gian phát huy tác dụng.", en: "No step in this roadmap guarantees returns. Its purpose is to help you decide with discipline and last long enough for knowledge and time to do their work." },
      ],
      take: [
        { vi: "Không ai biết \"mua gì, khi nào\"; hãy xây quy trình thay vì tìm câu trả lời chắc chắn.", en: "Nobody knows “what and when”; build a process instead of seeking a certain answer." },
        { vi: "Nền tài chính vững trước, rồi mới đầu tư; bắt đầu nhỏ và đều.", en: "Solid finances first, then invest; start small and steady." },
        { vi: "Hỏi người tư vấn kiếm tiền bằng cách nào, kể cả với chúng tôi.", en: "Ask how any adviser makes money, including us." },
      ],
    },
    /* ---------------------------------------------------------------- 17 */
    {
      id: "xstocks-okx", cat: "data", num: "17", read: 6, upd: "14/11/2026", fmt: { vi: "PDF · 7 trang", en: "PDF · 7 pages" },
      title: { vi: "Bảng sàng lọc cổ phiếu xStocks trên OKX: cách đọc", en: "OKX xStocks screening table: how to read it" },
      sum: { vi: "Tài liệu PDF phân loại các cổ phiếu token hóa trên OKX theo điểm, kèm hướng dẫn đọc và những giới hạn cần nhớ.", en: "A PDF that scores tokenised stocks on OKX, with a guide to reading it and the limits to keep in mind." },
      blocks: [
        { t: "dl", href: "docs/okx-xstocks-sang-loc-14-11-2026.pdf", vi: "Tải tài liệu PDF (7,8 MB)", en: "Download the PDF (7.8 MB)" },
        { t: "h", vi: "Tài liệu này là gì", en: "What this document is" },
        { t: "p", vi: "Đây là bảng sàng lọc và xếp điểm tương đối cho nhóm cổ phiếu token hóa (xStocks) được niêm yết trên OKX, lập vào ngày 14/11/2026. Danh sách token lấy từ OKX, số liệu tài chính lấy từ Yahoo Finance, mã biểu đồ đối chiếu với TradingView. Trang đầu của tài liệu ghi rõ: đây không phải khuyến nghị đầu tư.", en: "This is a relative screening and scoring table for tokenised stocks (xStocks) listed on OKX, prepared on November 14, 2026. The token list comes from OKX, financial data from Yahoo Finance and chart symbols were cross-checked with TradingView. The first page states clearly: this is not investment advice." },
        { t: "h", vi: "Cách tài liệu lọc và chia nhóm", en: "How the document filters and groups" },
        { t: "ul", items: [
          { vi: "Từ 181 token xStocks của OKX, bỏ 32 quỹ ETF, 1 cổ phiếu ưu đãi và 1 mã chưa niêm yết, còn 147 cổ phiếu được chấm điểm. Loại tiếp 2 mã sàn Hồng Kông và 3 mã chưa xác định chắc chắn công ty, còn 142 mã.", en: "From 181 OKX xStocks tokens, 32 ETFs, 1 preferred share and 1 unlisted ticker are removed, leaving 147 stocks scored. A further 2 Hong Kong tickers and 3 whose company is uncertain are dropped, leaving 142." },
          { vi: "<b>Rổ A:</b> từ 50 điểm trở lên và không bị \"né\" (62 mã). <b>Rổ B:</b> dưới 50 điểm nhưng không bị né (28 mã). <b>Nhóm đã loại:</b> điểm dưới 40 hoặc có từ hai cờ đỏ trở lên (52 mã).", en: "<b>Group A:</b> 50 points or more and not flagged (62 tickers). <b>Group B:</b> under 50 points but not flagged (28). <b>Excluded:</b> under 40 points or two or more red flags (52)." },
          { vi: "Trọng số điểm, theo tài liệu: định giá 30%, sinh lời 25%, sức khỏe tài chính 20%, tăng trưởng 15%, dòng tiền 10%.", en: "Score weights, per the document: valuation 30%, profitability 25%, financial health 20%, growth 15%, cash flow 10%." },
        ] },
        { t: "h", vi: "Đọc từng cột", en: "Reading each column" },
        { t: "tbl", head: [{ vi: "Cột", en: "Column" }, { vi: "Ý nghĩa", en: "Meaning" }],
          rows: [
            [{ vi: "Điểm", en: "Score" }, { vi: "Xếp hạng tương đối theo công thức trên, không phải dự báo giá", en: "A relative ranking by the formula above, not a price forecast" }],
            [{ vi: "P/E TL", en: "P/E fwd" }, { vi: "Giá chia lợi nhuận dự báo. Số rất thấp ở ngành chu kỳ có thể phản ánh lợi nhuận đang ở đỉnh", en: "Price divided by forecast earnings. A very low number in cyclical industries may reflect peak earnings" }],
            [{ vi: "P/S", en: "P/S" }, { vi: "Giá chia doanh thu trên mỗi cổ phiếu", en: "Price divided by revenue per share" }],
            [{ vi: "Tăng DT", en: "Rev growth" }, { vi: "Tăng trưởng doanh thu", en: "Revenue growth" }],
            [{ vi: "Biên HĐ", en: "Op. margin" }, { vi: "Biên lợi nhuận hoạt động", en: "Operating margin" }],
            [{ vi: "Vị trí 52T", en: "52w position" }, { vi: "Giá đang nằm ở đâu trong vùng 52 tuần (100% là ở đỉnh)", en: "Where the price sits in its 52-week range (100% is at the high)" }],
            [{ vi: "So đỉnh", en: "From peak" }, { vi: "Mức giảm so với đỉnh gần nhất", en: "Decline from the latest peak" }],
            [{ vi: "Cờ đỏ", en: "Red flags" }, { vi: "Lỗ ròng, biên hoạt động âm, dòng tiền tự do âm, P/E trên 60 hoặc âm, P/S trên 30, nợ trên vốn trên 150%, vốn hóa dưới 2 tỷ USD", en: "Net loss, negative operating margin, negative free cash flow, P/E above 60 or negative, P/S above 30, debt-to-equity above 150%, market cap under $2bn" }],
          ] },
        { t: "h", vi: "Những giới hạn cần nhớ", en: "Limits to keep in mind" },
        { t: "ul", items: [
          { vi: "<b>Điểm cao không có nghĩa là an toàn.</b> Chính tài liệu cảnh báo nhóm bộ nhớ và lưu trữ có điểm cao vì lợi nhuận dự báo đang ở đỉnh chu kỳ, có thể là \"bẫy rẻ\". Trong rổ A, 30 trên 62 mã là bán dẫn và phần cứng nên dễ cùng tăng cùng giảm.", en: "<b>A high score does not mean safe.</b> The document itself warns that memory and storage names score high because forecast earnings are at a cycle peak, possibly a \"value trap\". In group A, 30 of 62 tickers are semiconductors and hardware, so they tend to rise and fall together." },
          { vi: "<b>Giá thấp không có nghĩa là rẻ.</b> Mã đang chạm đáy 52 tuần vẫn có thể giảm tiếp.", en: "<b>A low price does not mean cheap.</b> A ticker at its 52-week low can keep falling." },
          { vi: "<b>Token không phải cổ phiếu gốc.</b> Giá token có thể lệch giá cổ phiếu thật khi thị trường Mỹ đóng cửa; quyền cổ tức và quy đổi chưa được kiểm chứng trong tài liệu. Khả dụng tùy khu vực và loại tài khoản, và OKX có thể thay đổi danh sách.", en: "<b>A token is not the underlying share.</b> Token prices can deviate from the real share price when US markets are closed; dividend and conversion rights were not verified in the document. Availability depends on region and account type, and OKX may change the list." },
          { vi: "<b>Số liệu có ngày.</b> Dữ liệu lấy ngày 14/11/2026 và đã cũ theo thời gian. Mã nước ngoài báo cáo bằng tiền tệ khác USD chưa được kiểm tra độc lập.", en: "<b>The data is dated.</b> It was taken on November 14, 2026 and ages quickly. Foreign tickers reporting in non-USD currencies were not independently checked." },
        ] },
        { t: "p", only: "en", en: "The document states that xStocks are not intended for people in the US, so US residents should not treat it as an actionable list." },
        { t: "h", vi: "Dùng tài liệu này như thế nào", en: "How to use it" },
        { t: "p", vi: "Dùng bảng như bước sàng lọc ban đầu để biết nên đọc kỹ doanh nghiệp nào, không phải danh sách để mua. Trước khi quyết định, hãy quay lại các tài liệu về nguyên tắc, phân bổ vốn và rủi ro trong thư viện này: quy mô vị thế, giới hạn tập trung theo ngành, và việc tiền này thuộc giỏ nào.", en: "Use the table as an initial screen to decide which companies deserve a closer read, not as a list to buy. Before deciding, return to the documents on principles, capital allocation and risk in this library: position size, sector concentration limits and which bucket the money belongs to." },
      ],
      take: [
        { vi: "Điểm là xếp hạng tương đối, không dự báo giá.", en: "The score is a relative ranking, not a price forecast." },
        { vi: "Cổ phiếu token hóa có rủi ro riêng: lệch giá, quyền lợi, khu vực, danh sách thay đổi.", en: "Tokenised stocks carry their own risks: price gaps, rights, region, list changes." },
        { vi: "Dữ liệu ngày 14/11/2026; hãy kiểm chứng lại trước khi dùng.", en: "Data is from November 14, 2026; verify again before using it." },
      ],
    },
    /* ================================================================ LÝ THUYẾT KINH TẾ (18 - 27) ================================================================ */
    /* ---------------------------------------------------------------- 18 */
    {
      id: "cung-va-cau", cat: "theory", num: "18", read: 6, upd: "29/11/2026", fmt: { vi: "Lý thuyết", en: "Theory" },
      title: { vi: "Cung và cầu: vì sao giá lên xuống", en: "Supply and demand: why prices rise and fall" },
      sum: { vi: "Quy luật đơn giản nhất của mọi thị trường, kèm hai câu chuyện dầu mỏ có thật: 1973 và 2020.", en: "The simplest law of every market, with two real oil stories: 1973 and 2020." },
      blocks: [
        { t: "h", vi: "Hiểu trong một phút", en: "Understand it in a minute" },
        { t: "p", vi: "Hãy tưởng tượng một quầy nước chanh trước cổng trường. Hôm nay trời nóng và có mười bạn khát nước nhưng chỉ có một ly chanh: ai cũng muốn mua, giá sẽ bị đẩy lên. Hôm sau trời mát, có mười quầy nước chanh mà chỉ một bạn khát: các quầy phải giảm giá để có người mua. <b>Nhiều người muốn mua, ít hàng thì giá lên. Ít người muốn mua, nhiều hàng thì giá xuống.</b> Đó là cung (lượng hàng có) và cầu (lượng người muốn mua).", en: "Picture a lemonade stand outside a school. On a hot day ten thirsty kids want a drink but there is only one cup: everyone wants it and the price gets pushed up. The next day is cool, there are ten lemonade stands and only one thirsty kid: the stands must cut prices to find a buyer. <b>Many buyers and little supply push the price up. Few buyers and lots of supply push it down.</b> That is supply (how much exists) and demand (how many want to buy)." },
        { t: "h", vi: "Chuyện có thật: dầu mỏ", en: "A true story: oil" },
        { t: "p", vi: "Cuối năm 1973, sau chiến tranh Yom Kippur, các nước Ả Rập xuất khẩu dầu cấm vận dầu với một số quốc gia phương Tây. Nguồn cung giảm trong khi nhu cầu vẫn còn nguyên, và giá dầu tăng gần gấp bốn lần chỉ trong vài tháng. Gần nửa thế kỷ sau, tháng 4 năm 2020, đại dịch làm nhu cầu nhiên liệu sụp đổ trong khi các kho chứa gần đầy. Hợp đồng dầu thô WTI giao tháng 5 chốt phiên ngày 20/4/2020 ở mức <b>âm 37,63 USD</b> một thùng: người bán phải trả tiền để người khác nhận dầu.", en: "In late 1973, after the Yom Kippur war, Arab oil exporters embargoed oil shipments to some Western countries. Supply fell while demand stayed the same, and the price of oil rose nearly fourfold in a few months. Almost half a century later, in April 2020, the pandemic crushed fuel demand while storage was nearly full. The May WTI crude contract settled on April 20, 2020 at <b>negative $37.63</b> a barrel: sellers paid to have someone take the oil." },
        { t: "h", vi: "Con số lịch sử", en: "Historical figures" },
        { t: "tbl", head: [{ vi: "Thời điểm", en: "When" }, { vi: "Điều xảy ra", en: "What happened" }, { vi: "Giá dầu", en: "Oil price" }],
          rows: [
            [{ vi: "10/1973 đến đầu 1974", en: "Oct 1973 to early 1974" }, { vi: "Cấm vận làm nguồn cung giảm", en: "Embargo cuts supply" }, { vi: "từ khoảng 3 USD lên khoảng 12 USD một thùng", en: "from about $3 to about $12 a barrel" }],
            [{ vi: "20/4/2020", en: "Apr 20, 2020" }, { vi: "Cầu sụp đổ, kho chứa đầy", en: "Demand collapses, storage fills" }, { vi: "WTI giao tháng 5 chốt phiên -37,63 USD", en: "May WTI settles at -$37.63" }],
          ] },
        { t: "h", vi: "Bài học cho nhà đầu tư", en: "What it means for investors" },
        { t: "ul", items: [
          { vi: "Giá không tự nhiên cao hay thấp: nó phản ánh cung và cầu tại thời điểm đó, và cả hai đều thay đổi.", en: "A price is not high or low by nature: it reflects supply and demand at that moment, and both change." },
          { vi: "Giá rất cao thường kích thích tăng cung và làm giảm cầu; giá rất thấp thì ngược lại. Vì vậy các chu kỳ hàng hóa hay đảo chiều.", en: "Very high prices tend to encourage more supply and reduce demand; very low prices do the opposite. That is why commodity cycles often turn." },
          { vi: "Khi một tài sản tăng chỉ vì nhiều người cùng đổ tiền vào mà nguồn cung không đổi, hãy tự hỏi nhu cầu đó có bền không.", en: "When an asset rises only because many pile in while supply does not change, ask whether that demand will last." },
        ] },
      ],
      take: [
        { vi: "Nhiều người mua ít hàng thì giá lên; ngược lại thì giá xuống.", en: "Many buyers and little supply raise prices; the reverse lowers them." },
        { vi: "Dầu thô từng tăng gần gấp bốn năm 1973 và từng âm 37,63 USD năm 2020.", en: "Oil rose nearly fourfold in 1973 and went to negative $37.63 in 2020." },
        { vi: "Cả cung và cầu đều thay đổi, nên giá không đứng yên.", en: "Both supply and demand change, so prices do not stand still." },
      ],
    },
    /* ---------------------------------------------------------------- 19 */
    {
      id: "chi-phi-co-hoi", cat: "theory", num: "19", read: 6, upd: "29/11/2026", fmt: { vi: "Lý thuyết", en: "Theory" },
      title: { vi: "Chi phí cơ hội: cái giá của điều bạn không chọn", en: "Opportunity cost: the price of what you do not choose" },
      sum: { vi: "Mọi lựa chọn đều có một thứ bị bỏ lại; câu chuyện hai chiếc pizza năm 2010.", en: "Every choice leaves something behind; the story of two pizzas in 2010." },
      blocks: [
        { t: "h", vi: "Hiểu trong một phút", en: "Understand it in a minute" },
        { t: "p", vi: "Bạn có đúng một đồng xu để mua kẹo hoặc mua bút chì, không mua được cả hai. Nếu mua kẹo, cái bạn mất là cây bút chì. Phần bị bỏ lại đó gọi là <b>chi phí cơ hội</b>. Tiền, thời gian và sự chú ý của bạn đều có hạn, nên chọn cái này nghĩa là nói không với cái khác.", en: "You have one coin to buy candy or a pencil, not both. If you buy the candy, what you lose is the pencil. What is left behind is the <b>opportunity cost</b>. Your money, time and attention are limited, so choosing one thing means saying no to another." },
        { t: "h", vi: "Chuyện có thật: hai chiếc pizza", en: "A true story: two pizzas" },
        { t: "p", vi: "Ngày 22/5/2010, một lập trình viên tên Laszlo Hanyecz trả 10.000 Bitcoin để mua hai chiếc pizza, thường được nhắc đến như giao dịch mua hàng thực tế đầu tiên bằng Bitcoin. Lúc đó số Bitcoin ấy trị giá khoảng 41 USD. Về sau giá Bitcoin tăng rất mạnh, nên ở các đỉnh giá sau này 10.000 Bitcoin có giá trị hàng trăm triệu USD. Chi phí cơ hội của hai chiếc pizza hóa ra rất lớn.", en: "On May 22, 2010 a programmer named Laszlo Hanyecz paid 10,000 Bitcoin for two pizzas, often cited as the first real-world purchase made with Bitcoin. At that moment the Bitcoin was worth about $41. Bitcoin's price later rose enormously, so at later price peaks 10,000 Bitcoin was worth hundreds of millions of dollars. The opportunity cost of two pizzas turned out to be huge." },
        { t: "p", vi: "Nhưng hãy cẩn thận: nhìn lại mới thấy \"đáng lẽ\". Lúc đó không ai biết Bitcoin sẽ ra sao, và nhiều tài sản khác từng tăng rồi về không. Chi phí cơ hội đúng là cái bạn so sánh <b>trước khi chọn</b>, không phải nỗi tiếc nuối sau khi biết kết quả.", en: "But be careful: only in hindsight does it look like a “should have”. Nobody knew then what Bitcoin would become, and many other assets rose and then went to zero. The right opportunity cost is what you compare <b>before choosing</b>, not regret after you know the result." },
        { t: "h", vi: "Con số lịch sử", en: "Historical figures" },
        { t: "tbl", head: [{ vi: "Thời điểm", en: "When" }, { vi: "Sự kiện", en: "Event" }, { vi: "Giá trị lúc đó", en: "Value at the time" }],
          rows: [[{ vi: "22/5/2010", en: "May 22, 2010" }, { vi: "10.000 Bitcoin đổi lấy hai chiếc pizza", en: "10,000 Bitcoin exchanged for two pizzas" }, { vi: "khoảng 41 USD", en: "about $41" }]] },
        { t: "h", vi: "Bài học cho nhà đầu tư", en: "What it means for investors" },
        { t: "ul", items: [
          { vi: "Trước khi đầu tư hay chi tiêu, hãy hỏi: tiền này còn dùng được cho việc gì khác, và việc nào tốt hơn?", en: "Before investing or spending, ask: what else could this money do, and which use is better?" },
          { vi: "Giữ tiền mặt để yên cũng có chi phí cơ hội, cộng thêm lạm phát bào mòn sức mua (xem tài liệu 09).", en: "Holding idle cash also has an opportunity cost, plus inflation eroding purchasing power (see document 09)." },
          { vi: "Phí cao là chi phí cơ hội ẩn: phần tiền đáng lẽ sinh lãi lại thành phí (xem tài liệu 08).", en: "High fees are a hidden opportunity cost: money that could have compounded becomes fees (see document 08)." },
          { vi: "Đừng dùng chi phí cơ hội để biện minh cho việc đuổi theo cái đang tăng; hãy so sánh các lựa chọn bằng dữ liệu và kế hoạch.", en: "Do not use opportunity cost to justify chasing what is rising; compare options with data and a plan." },
        ] },
      ],
      take: [
        { vi: "Chọn cái này là mất cái khác; phần mất đó là chi phí cơ hội.", en: "Choosing one thing loses another; that loss is the opportunity cost." },
        { vi: "Hai chiếc pizza năm 2010 mua bằng 10.000 Bitcoin, khoảng 41 USD lúc đó.", en: "Two pizzas in 2010 cost 10,000 Bitcoin, about $41 at the time." },
        { vi: "So sánh trước khi chọn, không tiếc nuối sau khi biết kết quả.", en: "Compare before choosing; do not regret after the outcome is known." },
      ],
    },
    /* ---------------------------------------------------------------- 20 */
    {
      id: "bong-bong-tai-san", cat: "theory", num: "20", read: 7, upd: "29/11/2026", fmt: { vi: "Lý thuyết", en: "Theory" },
      title: { vi: "Bong bóng tài sản: khi giá bay xa giá trị", en: "Asset bubbles: when price flies far from value" },
      sum: { vi: "Vì sao bong bóng hình thành và vỡ, với hoa tulip năm 1637 và bong bóng dot-com năm 2000.", en: "How bubbles form and burst, with tulips in 1637 and the dot-com bubble in 2000." },
      blocks: [
        { t: "h", vi: "Hiểu trong một phút", en: "Understand it in a minute" },
        { t: "p", vi: "Hãy thổi một bong bóng xà phòng. Càng thổi nó càng to, càng mỏng và càng lấp lánh, rồi bỗng nhiên <i>póc</i>. Bong bóng tài sản cũng vậy: giá tăng vì nhiều người thấy giá tăng nên mua tiếp, đẩy giá cao hơn nữa, cho đến khi giá cách rất xa giá trị thật và không còn ai mua cao hơn.", en: "Blow a soap bubble. The more you blow, the bigger, thinner and shinier it gets, and then suddenly <i>pop</i>. An asset bubble is similar: prices rise because many people see prices rising and buy more, pushing prices higher still, until the price is far from real value and nobody is left to buy higher." },
        { t: "h", vi: "Chuyện có thật 1: hoa tulip, Hà Lan 1636 - 1637", en: "True story 1: tulips, Netherlands 1636 - 1637" },
        { t: "p", vi: "Theo các ghi chép phổ biến, giá hành tulip tăng vọt vào mùa đông 1636 - 1637 rồi sụp đổ vào tháng 2 năm 1637, và có những củ được kể là đắt như một ngôi nhà. Cần nói thêm: một số nhà sử học hiện đại cho rằng mức độ thiệt hại kinh tế của vụ này bị kể quá lên, nên đây là câu chuyện kinh điển nhưng không nên coi là con số chính xác.", en: "According to popular accounts, tulip bulb prices surged in the winter of 1636 - 1637 and collapsed in February 1637, with some bulbs said to cost as much as a house. A caveat: some modern historians argue the economic damage was exaggerated, so this is a classic story but not an exact figure." },
        { t: "h", vi: "Chuyện có thật 2: bong bóng dot-com", en: "True story 2: the dot-com bubble" },
        { t: "p", vi: "Cuối thập niên 1990, nhà đầu tư đổ tiền vào các công ty internet, nhiều công ty chưa có lợi nhuận. Chỉ số Nasdaq Composite đóng cửa ở đỉnh <b>5.048,62 điểm ngày 10/3/2000</b>, rồi giảm xuống đáy <b>1.114,11 điểm ngày 9/10/2002</b>, tức giảm khoảng 78%. Phải đến năm 2015 chỉ số này mới lấy lại đỉnh cũ.", en: "In the late 1990s investors poured money into internet companies, many without profits. The Nasdaq Composite closed at its peak of <b>5,048.62 on March 10, 2000</b>, then fell to a low of <b>1,114.11 on October 9, 2002</b>, a decline of about 78%. It took until 2015 for the index to regain its old peak." },
        { t: "h", vi: "Con số lịch sử", en: "Historical figures" },
        { t: "tbl", head: [{ vi: "Bong bóng", en: "Bubble" }, { vi: "Đỉnh", en: "Peak" }, { vi: "Đáy", en: "Trough" }, { vi: "Mức giảm", en: "Decline" }],
          rows: [
            [{ vi: "Tulip (Hà Lan)", en: "Tulips (Netherlands)" }, { vi: "mùa đông 1636 - 1637", en: "winter 1636 - 1637" }, { vi: "sụp đổ tháng 2/1637", en: "collapsed Feb 1637" }, { vi: "không có số liệu chính xác", en: "no precise data" }],
            [{ vi: "Nasdaq (dot-com)", en: "Nasdaq (dot-com)" }, { vi: "5.048,62 (10/3/2000)", en: "5,048.62 (Mar 10, 2000)" }, { vi: "1.114,11 (9/10/2002)", en: "1,114.11 (Oct 9, 2002)" }, { vi: "khoảng -78%", en: "about -78%" }],
          ] },
        { t: "h", vi: "Dấu hiệu thường thấy", en: "Common signs" },
        { t: "ul", items: [
          { vi: "Câu chuyện hấp dẫn lấn át số liệu: \"công nghệ mới thay đổi tất cả\".", en: "A compelling story overrides the numbers: “the new technology changes everything”." },
          { vi: "Người mới ồ ạt tham gia, người ngoài ngành bắt đầu đem chuyện đầu tư ra bàn.", en: "Newcomers pile in and non-experts start talking about investing." },
          { vi: "Vay mượn để mua, và câu \"lần này khác\".", en: "Borrowing to buy, and the phrase “this time is different”." },
        ] },
        { t: "h", vi: "Bài học cho nhà đầu tư", en: "What it means for investors" },
        { t: "p", vi: "Không ai chỉ ra được chính xác ngày bong bóng vỡ, và giá có thể còn tăng thêm nhiều năm trước khi đảo chiều. Vì vậy hãy giữ quy mô vị thế hợp lý, không dùng đòn bẩy và có kế hoạch chốt lời viết trước (xem tài liệu 06). Một tài sản đã giảm 78% cần tăng hơn 350% để hòa vốn (xem tài liệu 04).", en: "Nobody can name the exact day a bubble pops, and prices can keep rising for years before turning. So keep position sizes sensible, avoid leverage and have a written profit-taking plan (see document 06). An asset that has fallen 78% needs a gain of more than 350% to break even (see document 04)." },
      ],
      take: [
        { vi: "Bong bóng: giá tăng vì giá tăng, cách xa giá trị thật.", en: "Bubble: prices rise because prices rise, far from real value." },
        { vi: "Nasdaq giảm khoảng 78% từ 3/2000 đến 10/2002 và mất đến 2015 để lấy lại đỉnh.", en: "The Nasdaq fell about 78% from Mar 2000 to Oct 2002 and took until 2015 to regain its peak." },
        { vi: "Không ai chọn chính xác đỉnh; hãy dựa vào quy mô vị thế và kế hoạch.", en: "Nobody picks the exact top; rely on position size and a plan." },
      ],
    },
    /* ---------------------------------------------------------------- 21 */
    {
      id: "rui-ro-va-loi-suat", cat: "theory", num: "21", read: 6, upd: "29/11/2026", fmt: { vi: "Lý thuyết", en: "Theory" },
      title: { vi: "Rủi ro và lợi suất: không có bữa trưa miễn phí", en: "Risk and return: there is no free lunch" },
      sum: { vi: "Vì sao tài sản có tiềm năng sinh lời cao hơn luôn đi kèm biến động lớn hơn, với số liệu dài hạn của thị trường Mỹ.", en: "Why assets with higher return potential always come with bigger swings, with long-run US market data." },
      blocks: [
        { t: "h", vi: "Hiểu trong một phút", en: "Understand it in a minute" },
        { t: "p", vi: "Cầu trượt thấp thì an toàn nhưng chẳng vui lắm. Tàu lượn siêu tốc thì vui hơn nhiều nhưng bạn có thể chóng mặt, sợ hãi. Muốn nhiều \"vui\" hơn, bạn phải chịu nhiều \"sóng gió\" hơn. Trong đầu tư, phần thưởng cao hơn thường đến từ việc chấp nhận rủi ro cao hơn: <b>bạn được trả công vì chịu đựng sự bất định</b>.", en: "A low slide is safe but not very exciting. A roller coaster is far more fun but may leave you dizzy and scared. To get more “fun” you must take more “turbulence”. In investing, a higher reward usually comes from accepting higher risk: <b>you are paid for enduring uncertainty</b>." },
        { t: "h", vi: "Thị trường đã chứng minh điều này chưa?", en: "Has the market shown this?" },
        { t: "p", vi: "Dữ liệu dài hạn của Mỹ từ năm 1926 đến nay (như các bộ dữ liệu Ibbotson/Morningstar) cho thấy cổ phiếu công ty lớn có lợi suất bình quân danh nghĩa khoảng 10% mỗi năm, trái phiếu chính phủ dài hạn khoảng 5%, và tín phiếu kho bạc ngắn hạn khoảng 3%. Đây là con số xấp xỉ và thay đổi tùy giai đoạn tính. Đổi lại, cổ phiếu cũng có những năm rất tệ: năm 2008, chỉ số S&P 500 giảm khoảng 37% (tính cả cổ tức).", en: "Long-run US data from 1926 to the present (such as the Ibbotson/Morningstar datasets) show large-company stocks averaging about 10% a year in nominal terms, long-term government bonds about 5%, and short-term Treasury bills about 3%. These are approximate and vary by the period measured. In return, stocks also had very bad years: in 2008 the S&P 500 fell about 37% (including dividends)." },
        { t: "tbl", head: [{ vi: "Loại tài sản (Mỹ, từ 1926)", en: "Asset type (US, since 1926)" }, { vi: "Lợi suất bình quân danh nghĩa (xấp xỉ)", en: "Average nominal return (approx.)" }, { vi: "Mức biến động", en: "Volatility" }],
          rows: [
            [{ vi: "Cổ phiếu công ty lớn", en: "Large-company stocks" }, { vi: "khoảng 10%/năm", en: "about 10% a year" }, { vi: "cao: năm 2008 khoảng -37%", en: "high: about -37% in 2008" }],
            [{ vi: "Trái phiếu chính phủ dài hạn", en: "Long-term government bonds" }, { vi: "khoảng 5%/năm", en: "about 5% a year" }, { vi: "trung bình", en: "moderate" }],
            [{ vi: "Tín phiếu kho bạc", en: "Treasury bills" }, { vi: "khoảng 3%/năm", en: "about 3% a year" }, { vi: "rất thấp", en: "very low" }],
          ] },
        { t: "h", vi: "Bài học cho nhà đầu tư", en: "What it means for investors" },
        { t: "ul", items: [
          { vi: "Lợi suất kỳ vọng cao không phải là lợi suất được bảo đảm; bạn nhận phần thưởng đó chỉ khi chịu đựng được những năm giảm.", en: "A high expected return is not a guaranteed return; you collect the reward only if you can endure the down years." },
          { vi: "Ai hứa lợi suất cao mà không rủi ro, hoặc lợi nhuận đều đặn bất thường, đang nói điều trái với quy luật này (xem tài liệu 14).", en: "Anyone promising high returns with no risk, or unusually steady profits, contradicts this rule (see document 14)." },
          { vi: "Hãy chọn mức rủi ro mà bạn thật sự chịu được về tâm lý và tài chính (xem tài liệu 02).", en: "Choose a level of risk you can truly bear emotionally and financially (see document 02)." },
        ] },
      ],
      take: [
        { vi: "Phần thưởng cao hơn thường đi với rủi ro cao hơn.", en: "A higher reward usually comes with higher risk." },
        { vi: "Cổ phiếu Mỹ khoảng 10%/năm nhưng từng giảm khoảng 37% trong năm 2008.", en: "US stocks about 10% a year, but fell about 37% in 2008." },
        { vi: "Lời hứa lợi nhuận cao không rủi ro là dấu hiệu cảnh báo.", en: "A promise of high returns without risk is a warning sign." },
      ],
    },
    /* ---------------------------------------------------------------- 22 */
    {
      id: "thi-truong-hieu-qua", cat: "theory", num: "22", read: 7, upd: "29/11/2026", fmt: { vi: "Lý thuyết", en: "Theory" },
      title: { vi: "Thị trường hiệu quả: vì sao khó thắng thị trường", en: "Efficient markets: why beating the market is hard" },
      sum: { vi: "Vì sao đa số quỹ chủ động khó vượt chỉ số, và ván cược mười năm của Warren Buffett.", en: "Why most active funds struggle to beat the index, and Warren Buffett's ten-year bet." },
      blocks: [
        { t: "h", vi: "Hiểu trong một phút", en: "Understand it in a minute" },
        { t: "p", vi: "Có một lọ kẹo, mỗi bạn trong lớp đoán số kẹo bên trong. Từng người đoán sai, nhưng trung bình của cả lớp thường rất gần số thật. Thị trường cũng giống vậy: hàng triệu người cùng đoán và trả giá, nên giá hiện tại đã chứa rất nhiều thông tin. Vì thế <b>rất khó để một người liên tục đoán tốt hơn cả đám đông</b>. Lý thuyết này được gọi là giả thuyết thị trường hiệu quả, gắn với nhà kinh tế Eugene Fama.", en: "There is a jar of candy and every kid in the class guesses how many pieces are inside. Each guess is off, but the class average is usually very close to the truth. Markets work the same way: millions of people guess and bid, so today's price already contains a lot of information. So <b>it is very hard for one person to keep guessing better than the crowd</b>. This idea is called the efficient market hypothesis, associated with economist Eugene Fama." },
        { t: "h", vi: "Thị trường đã chứng minh điều này chưa?", en: "Has the market shown this?" },
        { t: "p", vi: "Các báo cáo SPIVA của S&P Dow Jones Indices, vốn so sánh quỹ chủ động với chỉ số, thường cho thấy phần lớn quỹ cổ phiếu Mỹ chủ động không vượt được chỉ số S&P 500 trong khoảng mười đến mười lăm năm, với tỷ lệ kém hơn thường vào khoảng 85% đến 90% ở nhiều kỳ báo cáo. Con số cụ thể thay đổi theo từng báo cáo và kỳ tính.", en: "SPIVA reports from S&P Dow Jones Indices, which compare active funds with indices, typically show that most active US equity funds fail to beat the S&P 500 over about ten to fifteen years, with underperformance often around 85% to 90% in many reports. The exact figures vary by report and period." },
        { t: "p", vi: "Một câu chuyện nổi tiếng: năm 2007 Warren Buffett đặt cược 1 triệu USD rằng một quỹ chỉ số S&P 500 chi phí thấp sẽ thắng một nhóm quỹ phòng hộ do Protégé Partners chọn trong mười năm, từ 2008 đến 2017. Theo thư gửi cổ đông Berkshire Hathaway năm 2017, quỹ chỉ số tăng khoảng 125,8%, còn nhóm quỹ phòng hộ tăng trung bình khoảng 36,3%.", en: "A famous story: in 2007 Warren Buffett bet $1 million that a low-cost S&P 500 index fund would beat a group of hedge funds chosen by Protégé Partners over ten years, 2008 to 2017. According to Berkshire Hathaway's 2017 shareholder letter, the index fund gained about 125.8% while the hedge fund group gained an average of about 36.3%." },
        { t: "tbl", head: [{ vi: "So sánh 2008 - 2017", en: "Comparison 2008 - 2017" }, { vi: "Kết quả cộng dồn", en: "Cumulative result" }],
          rows: [
            [{ vi: "Quỹ chỉ số S&P 500 (chi phí thấp)", en: "S&P 500 index fund (low cost)" }, { vi: "khoảng +125,8%", en: "about +125.8%" }],
            [{ vi: "Nhóm quỹ phòng hộ (trung bình, sau phí)", en: "Hedge fund group (average, after fees)" }, { vi: "khoảng +36,3%", en: "about +36.3%" }],
          ] },
        { t: "h", vi: "Điều cần công bằng", en: "To be fair" },
        { t: "ul", items: [
          { vi: "Thị trường không hoàn toàn hiệu quả: bong bóng và các cú sụp đổ cho thấy giá có thể lệch giá trị rất xa (xem tài liệu 20).", en: "Markets are not perfectly efficient: bubbles and crashes show prices can stray far from value (see document 20)." },
          { vi: "Một số nhà đầu tư giỏi thật sự vượt thị trường, nhưng rất ít và rất khó nhận ra trước.", en: "Some investors genuinely beat the market, but very few, and they are hard to spot in advance." },
          { vi: "Chi phí là yếu tố quyết định: phí cao làm mất lợi thế dù người quản lý giỏi.", en: "Cost is decisive: high fees erase an edge even when the manager is skilled." },
        ] },
        { t: "h", vi: "Bài học cho nhà đầu tư", en: "What it means for investors" },
        { t: "p", vi: "Nhiều nhà đầu tư dài hạn chọn một lõi đầu tư đa dạng, chi phí thấp như quỹ chỉ số (xem tài liệu 12), rồi chỉ dùng một phần nhỏ vốn cho những lựa chọn chủ động nếu họ hiểu rõ mình đang làm gì.", en: "Many long-term investors choose a diversified, low-cost core such as index funds (see document 12), then use only a small part of capital for active choices if they truly understand what they are doing." },
      ],
      take: [
        { vi: "Giá thị trường đã chứa nhiều thông tin nên khó thắng liên tục.", en: "Market prices already hold a lot of information, so beating them repeatedly is hard." },
        { vi: "Ván cược của Buffett: khoảng +125,8% (quỹ chỉ số) so với khoảng +36,3% (quỹ phòng hộ).", en: "Buffett's bet: about +125.8% (index fund) versus about +36.3% (hedge funds)." },
        { vi: "Chi phí thấp và đa dạng hóa là lõi đơn giản và bền.", en: "Low cost and diversification form a simple, durable core." },
      ],
    },
    /* ---------------------------------------------------------------- 23 */
    {
      id: "bay-dan-keynes", cat: "theory", num: "23", read: 7, upd: "29/11/2026", fmt: { vi: "Lý thuyết", en: "Theory" },
      title: { vi: "Hiệu ứng bầy đàn và cuộc thi sắc đẹp của Keynes", en: "Herding and Keynes's beauty contest" },
      sum: { vi: "Vì sao giá đôi khi chạy theo đám đông thay vì giá trị, với vụ GameStop tháng 1 năm 2021.", en: "Why prices sometimes follow the crowd rather than value, with the GameStop episode of January 2021." },
      blocks: [
        { t: "h", vi: "Hiểu trong một phút", en: "Understand it in a minute" },
        { t: "p", vi: "Cả lớp được yêu cầu chọn món đồ chơi mà <i>nhiều bạn nhất sẽ chọn</i>, không phải món bạn thích nhất. Lúc đó bạn không còn nghĩ \"mình thích gì\" mà là \"các bạn khác nghĩ gì\". Nhà kinh tế John Maynard Keynes, năm 1936, ví thị trường chứng khoán với một cuộc thi sắc đẹp trên báo như vậy: người chiến thắng là người đoán đúng khuôn mặt mà <b>đám đông</b> sẽ chọn. Khi nhiều người làm như thế, giá bị đẩy bởi kỳ vọng về hành vi của nhau, không chỉ bởi giá trị.", en: "The whole class is asked to pick the toy that <i>most kids will pick</i>, not the one you like best. You stop thinking “what do I like” and start thinking “what do the others think”. In 1936 economist John Maynard Keynes compared the stock market to such a newspaper beauty contest: the winner is whoever guesses the face the <b>crowd</b> will choose. When many people do this, prices are pushed by expectations about each other's behavior, not only by value." },
        { t: "h", vi: "Chuyện có thật: GameStop, tháng 1/2021", en: "A true story: GameStop, January 2021" },
        { t: "p", vi: "GameStop là chuỗi cửa hàng game, cổ phiếu đóng cửa quanh 19 USD vào cuối năm 2020. Trong tháng 1/2021, một làn sóng nhà đầu tư cá nhân, cùng nhau trao đổi trên mạng, đẩy giá lên rất mạnh trong khi nhiều quỹ đang bán khống phải mua lại. Cổ phiếu đóng cửa ở 347,51 USD ngày 27/1 và chạm 483 USD trong phiên ngày 28/1/2021. Giữa tháng 2, giá đã quay về khoảng 40 USD. Những người mua gần đỉnh chịu lỗ rất nặng.", en: "GameStop is a video-game retail chain whose shares closed around $19 at the end of 2020. In January 2021 a wave of retail investors, coordinating online, pushed the price up sharply while many funds that had sold the stock short had to buy back. The shares closed at $347.51 on January 27 and touched $483 intraday on January 28, 2021. By mid-February the price was back near $40. Those who bought near the top suffered heavy losses." },
        { t: "h", vi: "Con số lịch sử", en: "Historical figures" },
        { t: "tbl", head: [{ vi: "Thời điểm", en: "When" }, { vi: "Giá cổ phiếu GameStop (xấp xỉ)", en: "GameStop share price (approx.)" }],
          rows: [
            [{ vi: "Cuối 12/2020", en: "End Dec 2020" }, { vi: "khoảng 19 USD", en: "about $19" }],
            [{ vi: "27/1/2021 (đóng cửa)", en: "Jan 27, 2021 (close)" }, { vi: "347,51 USD", en: "$347.51" }],
            [{ vi: "28/1/2021 (cao nhất trong phiên)", en: "Jan 28, 2021 (intraday high)" }, { vi: "483 USD", en: "$483" }],
            [{ vi: "Giữa 2/2021", en: "Mid Feb 2021" }, { vi: "khoảng 40 USD", en: "about $40" }],
          ] },
        { t: "h", vi: "Bài học cho nhà đầu tư", en: "What it means for investors" },
        { t: "ul", items: [
          { vi: "Giá có thể rất xa giá trị trong một thời gian; đừng nhầm đà tăng với giá trị.", en: "Price can be far from value for a while; do not mistake momentum for value." },
          { vi: "Khi lý do duy nhất để mua là \"người khác đang mua\", bạn đang đứng trong cuộc thi sắc đẹp và cần biết khi nào đám đông đổi ý.", en: "When your only reason to buy is “others are buying”, you are in the beauty contest and need to know when the crowd changes its mind." },
          { vi: "Hãy viết lý do mua và điều kiện bán trước, và không dùng tiền bạn không thể mất (xem tài liệu 13).", en: "Write your reason to buy and your sell conditions first, and never use money you cannot lose (see document 13)." },
        ] },
      ],
      take: [
        { vi: "Đôi khi giá chạy theo kỳ vọng về đám đông hơn là giá trị.", en: "Sometimes price follows expectations of the crowd more than value." },
        { vi: "GameStop: khoảng 19 USD cuối 2020, đỉnh 483 USD ngày 28/1/2021, rồi về khoảng 40 USD giữa tháng 2.", en: "GameStop: about $19 at end 2020, $483 peak on Jan 28, 2021, then about $40 by mid-February." },
        { vi: "Không dùng tiền bạn không thể mất để đuổi theo đám đông.", en: "Do not chase the crowd with money you cannot lose." },
      ],
    },
    /* ---------------------------------------------------------------- 24 */
    {
      id: "da-dang-hoa-enron", cat: "theory", num: "24", read: 6, upd: "29/11/2026", fmt: { vi: "Lý thuyết", en: "Theory" },
      title: { vi: "Đa dạng hóa: đừng bỏ hết trứng vào một giỏ", en: "Diversification: do not put all your eggs in one basket" },
      sum: { vi: "Lý thuyết danh mục của Markowitz và bài học từ sự sụp đổ của Enron năm 2001.", en: "Markowitz's portfolio theory and the lesson from Enron's collapse in 2001." },
      blocks: [
        { t: "h", vi: "Hiểu trong một phút", en: "Understand it in a minute" },
        { t: "p", vi: "Bạn mang mười quả trứng đi chợ. Nếu để cả mười quả trong một giỏ và bị vấp ngã, bạn mất hết. Nếu chia vào nhiều giỏ, vấp ngã một lần chỉ làm vỡ vài quả. Năm 1952, nhà kinh tế Harry Markowitz chứng minh bằng toán học ý tưởng này cho đầu tư: kết hợp các tài sản không cùng lên xuống một lúc giúp giảm rủi ro mà không nhất thiết giảm lợi suất kỳ vọng. Ông nhận giải Nobel Kinh tế năm 1990 nhờ công trình này.", en: "You carry ten eggs to the market. Put all ten in one basket and trip, and you lose them all. Spread them across several baskets and one trip breaks only a few. In 1952 economist Harry Markowitz put this idea into mathematics for investing: combining assets that do not rise and fall together reduces risk without necessarily lowering expected return. He won the Nobel Prize in Economics in 1990 for this work." },
        { t: "h", vi: "Chuyện có thật: Enron, 2001", en: "A true story: Enron, 2001" },
        { t: "p", vi: "Enron là một công ty năng lượng của Mỹ từng được khen ngợi là hình mẫu đổi mới. Cổ phiếu đạt đỉnh khoảng 90 USD vào tháng 8 năm 2000. Sau khi các sai phạm kế toán bị phơi bày, công ty nộp đơn phá sản ngày 2/12/2001 và cổ phiếu xuống dưới 1 USD. Nhiều nhân viên đã giữ phần lớn khoản tiết kiệm hưu trí của mình bằng cổ phiếu chính công ty, nên họ mất cả công việc lẫn tiền hưu trí cùng lúc.", en: "Enron was a US energy company once praised as a model of innovation. Its shares peaked at about $90 in August 2000. After accounting wrongdoing came to light, the company filed for bankruptcy on December 2, 2001 and the shares fell below $1. Many employees held most of their retirement savings in the company's own stock, so they lost both their jobs and their retirement money at once." },
        { t: "h", vi: "Con số lịch sử", en: "Historical figures" },
        { t: "tbl", head: [{ vi: "Thời điểm", en: "When" }, { vi: "Sự kiện", en: "Event" }, { vi: "Cổ phiếu Enron", en: "Enron shares" }],
          rows: [
            [{ vi: "8/2000", en: "Aug 2000" }, { vi: "Đỉnh giá", en: "Price peak" }, { vi: "khoảng 90 USD", en: "about $90" }],
            [{ vi: "2/12/2001", en: "Dec 2, 2001" }, { vi: "Nộp đơn phá sản", en: "Bankruptcy filing" }, { vi: "dưới 1 USD (đã giảm trước đó)", en: "below $1 (fell before)" }],
          ] },
        { t: "h", vi: "Bài học cho nhà đầu tư", en: "What it means for investors" },
        { t: "ul", items: [
          { vi: "Đừng để một doanh nghiệp, kể cả nơi bạn làm việc, chiếm phần quá lớn trong tài sản (xem tài liệu 02).", en: "Do not let one company, even your employer, make up too large a share of your assets (see document 02)." },
          { vi: "Doanh nghiệp tốt vẫn có thể gặp sự cố; đa dạng hóa là bảo hiểm cho điều bạn không lường được.", en: "Even good companies can fail; diversification is insurance against what you cannot foresee." },
          { vi: "Đa dạng hóa không loại bỏ rủi ro thị trường: khi khủng hoảng, nhiều tài sản cùng giảm (xem tài liệu 04).", en: "Diversification does not remove market risk: in a crisis many assets fall together (see document 04)." },
        ] },
      ],
      take: [
        { vi: "Chia vốn vào các tài sản không cùng lên xuống để giảm rủi ro.", en: "Spreading capital across assets that do not move together reduces risk." },
        { vi: "Enron từ khoảng 90 USD (8/2000) xuống dưới 1 USD và phá sản ngày 2/12/2001.", en: "Enron went from about $90 (Aug 2000) to below $1 and bankruptcy on Dec 2, 2001." },
        { vi: "Đặt giới hạn tập trung cho từng vị thế.", en: "Set concentration limits for each position." },
      ],
    },
    /* ---------------------------------------------------------------- 25 */
    {
      id: "don-bay-ltcm", cat: "theory", num: "25", read: 7, upd: "29/11/2026", fmt: { vi: "Lý thuyết", en: "Theory" },
      title: { vi: "Đòn bẩy: khuếch đại cả lãi lẫn lỗ", en: "Leverage: it magnifies gains and losses alike" },
      sum: { vi: "Vì sao vay để đầu tư nguy hiểm, với vụ sụp đổ của quỹ LTCM năm 1998.", en: "Why borrowing to invest is dangerous, with the 1998 collapse of the LTCM fund." },
      blocks: [
        { t: "h", vi: "Hiểu trong một phút", en: "Understand it in a minute" },
        { t: "p", vi: "Bạn có 10 viên bi và mượn thêm 90 viên để chơi một ván lớn. Nếu thắng 10%, bạn được 10 viên, gấp đôi vốn của bạn. Nhưng nếu thua chỉ 10%, bạn mất 10 viên: toàn bộ số bi của bạn, và vẫn phải trả 90 viên đã mượn. <b>Đòn bẩy là dùng tiền vay để lãi lớn hơn, nhưng nó làm lỗ lớn hơn cùng một cách.</b> Và người cho vay có thể đòi lại đúng lúc bạn đang thua.", en: "You have 10 marbles and borrow another 90 to play a big game. If you win 10%, you gain 10 marbles, doubling your own stake. But if you lose just 10%, you lose 10 marbles: all your own, and you still owe the 90 you borrowed. <b>Leverage means using borrowed money to gain more, but it makes losses larger in exactly the same way.</b> And the lender can call the money back just when you are losing." },
        { t: "h", vi: "Chuyện có thật: LTCM, 1998", en: "A true story: LTCM, 1998" },
        { t: "p", vi: "Long-Term Capital Management (LTCM) là quỹ phòng hộ lập năm 1994, có sự tham gia của hai nhà kinh tế sau này đoạt giải Nobel là Robert Merton và Myron Scholes. Quỹ dùng đòn bẩy rất cao, tài sản lớn hơn vốn chủ sở hữu hơn 25 lần. Sau khi Nga vỡ nợ ngày 17/8/1998, thị trường biến động vượt quá mô hình của quỹ. LTCM mất khoảng 4,6 tỷ USD trong vài tuần. Ngày 23/9/1998, 14 ngân hàng lớn đã góp khoảng 3,6 tỷ USD để cứu quỹ, dưới sự điều phối của Cục Dự trữ Liên bang New York, vì sợ sự đổ vỡ lan sang toàn hệ thống.", en: "Long-Term Capital Management (LTCM) was a hedge fund founded in 1994 that included two later Nobel laureates in economics, Robert Merton and Myron Scholes. It used very high leverage, with assets more than 25 times its equity. After Russia defaulted on August 17, 1998, markets moved beyond what the fund's models allowed. LTCM lost about $4.6 billion within weeks. On September 23, 1998, 14 major banks put in about $3.6 billion to rescue the fund, coordinated by the Federal Reserve Bank of New York, for fear the failure would spread through the system." },
        { t: "h", vi: "Con số lịch sử", en: "Historical figures" },
        { t: "tbl", head: [{ vi: "Thời điểm", en: "When" }, { vi: "Sự kiện", en: "Event" }],
          rows: [
            [{ vi: "1994", en: "1994" }, { vi: "LTCM thành lập, về sau dùng đòn bẩy hơn 25 lần", en: "LTCM founded; later leverage above 25 times" }],
            [{ vi: "17/8/1998", en: "Aug 17, 1998" }, { vi: "Nga vỡ nợ, thị trường biến động mạnh", en: "Russia defaults, markets swing sharply" }],
            [{ vi: "Hè đến mùa thu 1998", en: "Summer to autumn 1998" }, { vi: "LTCM mất khoảng 4,6 tỷ USD", en: "LTCM loses about $4.6 billion" }],
            [{ vi: "23/9/1998", en: "Sep 23, 1998" }, { vi: "14 ngân hàng góp khoảng 3,6 tỷ USD cứu quỹ", en: "14 banks put in about $3.6 billion to rescue the fund" }],
          ] },
        { t: "h", vi: "Bài học cho nhà đầu tư", en: "What it means for investors" },
        { t: "ul", items: [
          { vi: "Ngay cả những người giỏi nhất cũng không thể loại trừ \"ngày xấu\"; với đòn bẩy cao, một ngày xấu là đủ để bị xóa sổ.", en: "Even the smartest people cannot rule out “bad days”; with high leverage, one bad day is enough to be wiped out." },
          { vi: "Với tài sản biến động mạnh có đòn bẩy (hợp đồng tương lai, ký quỹ, giao dịch đòn bẩy trên sàn crypto), vị thế có thể bị thanh lý tự động trước khi giá hồi phục.", en: "With leveraged, volatile assets (futures, margin, leveraged crypto trading), positions can be liquidated automatically before prices recover." },
          { vi: "Nguyên tắc an toàn: không vay để đầu tư khi chưa trải qua một chu kỳ giảm, và chỉ dùng tiền bạn sẵn sàng mất (xem tài liệu 01 và 04).", en: "A safe rule: do not borrow to invest until you have lived through a down cycle, and use only money you are willing to lose (see documents 01 and 04)." },
        ] },
      ],
      take: [
        { vi: "Đòn bẩy khuếch đại cả lãi lẫn lỗ và có thể buộc bạn bán đúng đáy.", en: "Leverage magnifies gains and losses and can force you to sell the bottom." },
        { vi: "LTCM (đòn bẩy hơn 25 lần) mất khoảng 4,6 tỷ USD năm 1998 và phải được 14 ngân hàng cứu.", en: "LTCM (leverage above 25 times) lost about $4.6 billion in 1998 and was rescued by 14 banks." },
        { vi: "Không vay để đầu tư khi chưa trải qua chu kỳ giảm.", en: "Do not borrow to invest before living through a down cycle." },
      ],
    },
    /* ---------------------------------------------------------------- 26 */
    {
      id: "lai-suat-trai-phieu", cat: "theory", num: "26", read: 7, upd: "29/11/2026", fmt: { vi: "Lý thuyết", en: "Theory" },
      title: { vi: "Lãi suất và trái phiếu: cái bập bênh", en: "Interest rates and bonds: the see-saw" },
      sum: { vi: "Vì sao lãi suất tăng làm giá trái phiếu giảm, với năm 2022 khi cả cổ phiếu và trái phiếu cùng giảm.", en: "Why rising rates push bond prices down, with 2022 when stocks and bonds fell together." },
      blocks: [
        { t: "h", vi: "Hiểu trong một phút", en: "Understand it in a minute" },
        { t: "p", vi: "Trái phiếu giống tờ giấy hứa trả lãi cố định. Hãy tưởng tượng bạn có tờ giấy hứa trả 3 đồng mỗi năm. Rồi một tờ giấy mới ra, hứa trả 5 đồng mỗi năm. Ai còn muốn mua tờ giấy cũ 3 đồng với giá cũ? Muốn bán nó, bạn phải giảm giá. Lãi suất và giá trái phiếu giống một cái bập bênh: <b>lãi suất lên thì giá trái phiếu cũ xuống, lãi suất xuống thì giá trái phiếu cũ lên</b>.", en: "A bond is like a note promising fixed interest. Imagine you hold a note promising 3 coins a year. Then a new note appears promising 5 coins a year. Who still wants your old 3-coin note at the old price? To sell it, you must cut the price. Interest rates and bond prices work like a see-saw: <b>when rates go up, old bond prices go down; when rates go down, old bond prices go up</b>." },
        { t: "h", vi: "Chuyện có thật: năm 2022", en: "A true story: 2022" },
        { t: "p", vi: "Để chống lạm phát tăng cao, Cục Dự trữ Liên bang Mỹ nâng lãi suất điều hành từ mức 0 - 0,25% hồi tháng 3 năm 2022 lên 4,25 - 4,5% vào tháng 12 năm 2022. Chỉ số trái phiếu tổng hợp của Mỹ (Bloomberg US Aggregate) giảm khoảng 13% trong năm 2022, mức giảm một năm tệ nhất kể từ khi có chỉ số. Cùng năm đó, chỉ số S&P 500 giảm khoảng 18% (tính cả cổ tức). Cổ phiếu và trái phiếu giảm cùng lúc, trái với kỳ vọng rằng trái phiếu luôn đỡ cho cổ phiếu.", en: "To fight high inflation, the US Federal Reserve raised its policy rate from 0 - 0.25% in March 2022 to 4.25 - 4.5% in December 2022. The US bond index (Bloomberg US Aggregate) fell about 13% in 2022, its worst one-year drop since the index began. In the same year the S&P 500 fell about 18% (including dividends). Stocks and bonds fell together, contrary to the expectation that bonds always cushion stocks." },
        { t: "h", vi: "Con số lịch sử", en: "Historical figures" },
        { t: "tbl", head: [{ vi: "Năm 2022", en: "2022" }, { vi: "Kết quả (xấp xỉ)", en: "Result (approx.)" }],
          rows: [
            [{ vi: "Lãi suất điều hành của Fed", en: "Fed policy rate" }, { vi: "từ 0 - 0,25% (3/2022) lên 4,25 - 4,5% (12/2022)", en: "from 0 - 0.25% (Mar 2022) to 4.25 - 4.5% (Dec 2022)" }],
            [{ vi: "Trái phiếu tổng hợp Mỹ", en: "US aggregate bonds" }, { vi: "khoảng -13%", en: "about -13%" }],
            [{ vi: "S&P 500 (kể cả cổ tức)", en: "S&P 500 (incl. dividends)" }, { vi: "khoảng -18%", en: "about -18%" }],
          ] },
        { t: "h", vi: "Bài học cho nhà đầu tư", en: "What it means for investors" },
        { t: "ul", items: [
          { vi: "Trái phiếu không phải \"an toàn tuyệt đối\": chúng có rủi ro lãi suất, nhất là trái phiếu kỳ hạn dài.", en: "Bonds are not “absolutely safe”: they carry interest-rate risk, especially long-dated ones." },
          { vi: "Sự kết hợp cổ phiếu và trái phiếu thường giúp giảm biến động, nhưng không bảo đảm trong mọi năm (xem tài liệu 04).", en: "Combining stocks and bonds usually reduces volatility, but it is not guaranteed every year (see document 04)." },
          { vi: "Lãi suất cũng ảnh hưởng đến giá cổ phiếu, nhất là các doanh nghiệp được định giá dựa trên tăng trưởng xa (xem tài liệu 09).", en: "Interest rates also affect stock prices, especially companies valued on distant growth (see document 09)." },
        ] },
      ],
      take: [
        { vi: "Lãi suất lên thì giá trái phiếu cũ xuống, như cái bập bênh.", en: "When rates rise, old bond prices fall, like a see-saw." },
        { vi: "Năm 2022: trái phiếu Mỹ khoảng -13%, S&P 500 khoảng -18%, cả hai cùng giảm.", en: "In 2022 US bonds were about -13% and the S&P 500 about -18%: both fell together." },
        { vi: "Trái phiếu có rủi ro lãi suất; đa dạng hóa không bảo đảm mọi năm.", en: "Bonds carry interest-rate risk; diversification is not a guarantee every year." },
      ],
    },
    /* ---------------------------------------------------------------- 27 */
    {
      id: "thien-nga-den", cat: "theory", num: "27", read: 7, upd: "29/11/2026", fmt: { vi: "Lý thuyết", en: "Theory" },
      title: { vi: "Thiên nga đen: điều hiếm nhưng làm đổi tất cả", en: "Black swans: the rare event that changes everything" },
      sum: { vi: "Những biến cố ít ai dự đoán nhưng tác động rất lớn, với Black Monday năm 1987 và cú sốc tháng 3 năm 2020.", en: "Events few foresee yet with huge impact, with Black Monday in 1987 and the shock of March 2020." },
      blocks: [
        { t: "h", vi: "Hiểu trong một phút", en: "Understand it in a minute" },
        { t: "p", vi: "Suốt đời bạn chỉ thấy những con thiên nga trắng, nên bạn tin rằng mọi con thiên nga đều trắng. Rồi một ngày bạn thấy một con thiên nga đen. Điều bạn tin hóa ra chỉ đúng vì bạn chưa gặp ngoại lệ. Nhà văn Nassim Taleb, trong cuốn sách năm 2007, dùng hình ảnh này để chỉ những biến cố hiếm, tác động rất lớn, và sau khi xảy ra thì ai cũng thấy \"đáng lẽ phải biết\". Điểm cốt lõi: <b>chúng ta không dự đoán được chúng, nhưng có thể chuẩn bị để không bị chúng đánh bại</b>.", en: "All your life you have seen only white swans, so you believe every swan is white. Then one day you see a black swan. What you believed was only true because you had not met the exception. Writer Nassim Taleb used this image in his 2007 book for events that are rare, very high-impact, and that after they happen everyone says “we should have known”. The core point: <b>we cannot predict them, but we can prepare so they do not defeat us</b>." },
        { t: "h", vi: "Chuyện có thật 1: Black Monday, 1987", en: "True story 1: Black Monday, 1987" },
        { t: "p", vi: "Ngày 19/10/1987, chỉ số Dow Jones giảm khoảng 22,6% chỉ trong một phiên, từ 2.246 xuống 1.739 điểm, mức giảm một ngày lớn nhất trong lịch sử chỉ số. Khi đó không có một tin xấu duy nhất nào đủ giải thích mức giảm ấy.", en: "On October 19, 1987 the Dow Jones fell about 22.6% in a single session, from 2,246 to 1,739, the largest one-day drop in the index's history. No single piece of bad news fully explained a fall of that size." },
        { t: "h", vi: "Chuyện có thật 2: tháng 3/2020", en: "True story 2: March 2020" },
        { t: "p", vi: "Từ 19/2 đến 23/3/2020, S&P 500 giảm khoảng 34% trong khoảng 33 ngày, một trong những đợt giảm nhanh nhất lịch sử. Cơ chế ngắt giao dịch tự động của sàn Mỹ được kích hoạt bốn lần trong tháng 3/2020 (ngày 9, 12, 16 và 18). Kỳ lạ là chỉ số lấy lại đỉnh cũ vào khoảng tháng 8/2020, nhanh hơn rất nhiều so với những cú sốc trước.", en: "From February 19 to March 23, 2020 the S&P 500 fell about 34% in roughly 33 days, one of the fastest drops in history. The automatic trading halts on US exchanges were triggered four times in March 2020 (the 9th, 12th, 16th and 18th). Strikingly, the index regained its prior peak around August 2020, far faster than after earlier shocks." },
        { t: "h", vi: "Con số lịch sử", en: "Historical figures" },
        { t: "tbl", head: [{ vi: "Biến cố", en: "Event" }, { vi: "Mức giảm", en: "Decline" }, { vi: "Thời gian", en: "Duration" }],
          rows: [
            [{ vi: "Black Monday (Dow Jones)", en: "Black Monday (Dow Jones)" }, { vi: "khoảng -22,6%", en: "about -22.6%" }, { vi: "một phiên, 19/10/1987", en: "one session, Oct 19, 1987" }],
            [{ vi: "Đại dịch (S&P 500)", en: "Pandemic (S&P 500)" }, { vi: "khoảng -34%", en: "about -34%" }, { vi: "khoảng 33 ngày, 19/2 đến 23/3/2020", en: "about 33 days, 19 Feb to Mar 23, 2020" }],
          ] },
        { t: "h", vi: "Bài học cho nhà đầu tư", en: "What it means for investors" },
        { t: "ul", items: [
          { vi: "Đừng dựa vào một dự báo duy nhất; hãy xây danh mục chịu được việc bạn sai (xem tài liệu 04 và 05).", en: "Do not rely on a single forecast; build a portfolio that can survive your being wrong (see documents 04 and 05)." },
          { vi: "Giữ tiền an toàn cho nhu cầu gần hạn và không dùng đòn bẩy để một cú sốc không ép bạn bán (xem tài liệu 25).", en: "Keep safe money for near-term needs and avoid leverage so a shock does not force you to sell (see document 25)." },
          { vi: "Lịch sử cho thấy có cú sốc phục hồi trong vài tháng, có cú sốc mất nhiều năm; kế hoạch phải chịu được cả hai.", en: "History shows some shocks recover in months and others take years; a plan must withstand both." },
        ] },
      ],
      take: [
        { vi: "Biến cố hiếm, tác động lớn, không dự đoán được; hãy chuẩn bị thay vì cố đoán.", en: "Rare, high-impact, unpredictable events: prepare instead of trying to guess." },
        { vi: "Dow giảm khoảng 22,6% trong một ngày 19/10/1987; S&P 500 giảm khoảng 34% trong khoảng 33 ngày năm 2020.", en: "The Dow fell about 22.6% in one day on Oct 19, 1987; the S&P 500 fell about 34% in about 33 days in 2020." },
        { vi: "Danh mục tốt chịu được việc bạn dự đoán sai.", en: "A good portfolio survives your being wrong." },
      ],
    },
    /* ================================================================ HƯỚNG DẪN SỬ DỤNG ỨNG DỤNG (28 - 31) ================================================================ */
    /* ---------------------------------------------------------------- 28 */
    {
      id: "huong-dan-okx", cat: "guide", num: "28", read: 8, upd: "29/11/2026", fmt: { vi: "Hướng dẫn", en: "Guide" },
      title: { vi: "Bắt đầu với OKX: tài khoản, bảo mật và lệnh mua đầu tiên", en: "Getting started with OKX: account, security and your first buy" },
      sum: { vi: "Từng bước cơ bản từ tạo tài khoản, xác minh danh tính, bật bảo mật đến đặt lệnh mua giao ngay đầu tiên.", en: "The basic steps from creating an account, verifying identity and enabling security to placing a first spot buy." },
      blocks: [
        { t: "note", vi: "Giao diện ứng dụng thay đổi theo phiên bản, khu vực và loại tài khoản. Tên menu dưới đây mang tính hướng dẫn; hãy đối chiếu với Trung tâm trợ giúp chính thức của OKX. WISTONE CAPITAL là đơn vị độc lập, không phải OKX.", en: "App interfaces change by version, region and account type. The menu names below are indicative; check them against OKX's official Help Center. WISTONE CAPITAL is independent and is not OKX." },
        { t: "note", only: "en", en: "For US readers: OKX states that its full global exchange is not available to US residents. Check OKX's current US offering and terms before signing up; this guide describes the general flow of the global platform." },
        { t: "h", vi: "Trước khi bắt đầu", en: "Before you start" },
        { t: "ul", items: [
          { vi: "Kiểm tra OKX có phục vụ quốc gia bạn không và quy định địa phương về tài sản mã hóa. Một số khu vực bị hạn chế dịch vụ; OKX nêu rằng sàn đầy đủ không dành cho cư dân Mỹ.", en: "Check whether OKX serves your country and what local rules say about crypto assets. Some regions are restricted; OKX states that the full exchange is not available to US residents." },
          { vi: "Chỉ dùng ứng dụng hoặc đường dẫn chính thức, không dùng đường dẫn từ tin nhắn lạ (xem tài liệu 14 và 15).", en: "Use only the official app or links, never links from stray messages (see documents 14 and 15)." },
          { vi: "Chỉ dùng số tiền bạn chấp nhận mất, và đừng dùng đòn bẩy khi mới bắt đầu (xem tài liệu 25).", en: "Use only money you can afford to lose, and avoid leverage when starting (see document 25)." },
        ] },
        { t: "h", vi: "Bước 1: tạo tài khoản", en: "Step 1: create an account" },
        { t: "p", vi: "Đăng ký bằng email hoặc số điện thoại, đặt mật khẩu dài và riêng biệt, lưu bằng trình quản lý mật khẩu. Nên dùng một địa chỉ email riêng cho tài khoản đầu tư.", en: "Sign up with an email or phone number and set a long, unique password stored in a password manager. Use a separate email address for investment accounts." },
        { t: "h", vi: "Bước 2: bật bảo mật ngay", en: "Step 2: enable security right away" },
        { t: "ol", items: [
          { vi: "Vào phần bảo mật của tài khoản và bật xác thực hai lớp bằng ứng dụng xác thực hoặc khóa bảo mật. Tránh dùng SMS khi có lựa chọn khác.", en: "Open the account security section and enable two-factor authentication with an authenticator app or security key. Avoid SMS where there is an alternative." },
          { vi: "Bật mã chống lừa đảo (anti-phishing code) để mọi email thật từ sàn đều có cụm từ riêng của bạn.", en: "Enable the anti-phishing code so every genuine exchange email carries your own phrase." },
          { vi: "Bật danh sách địa chỉ rút tiền được phép và đặt giới hạn rút nếu có (xem tài liệu 15).", en: "Enable the withdrawal address allowlist and set withdrawal limits if available (see document 15)." },
        ] },
        { t: "h", vi: "Bước 3: xác minh danh tính (KYC)", en: "Step 3: verify your identity (KYC)" },
        { t: "p", vi: "OKX yêu cầu xác minh danh tính theo quy định. Bạn tải giấy tờ tùy thân và ảnh nhận diện. Theo trang trợ giúp của OKX, việc gửi hồ sơ thường mất vài phút và việc duyệt có thể mất đến 24 giờ. Hãy dùng đúng thông tin giấy tờ của chính bạn.", en: "OKX requires identity verification to comply with regulations. You upload an ID and a selfie. According to OKX's help pages, submitting typically takes a few minutes and review can take up to 24 hours. Use the exact details on your own ID." },
        { t: "h", vi: "Bước 4: hiểu hai loại tài khoản", en: "Step 4: understand the two accounts" },
        { t: "p", vi: "Trên OKX, tiền nạp vào thường nằm ở tài khoản <b>Funding</b> (nạp, rút). Muốn giao dịch giao ngay, bạn chuyển sang tài khoản <b>Trading</b> trong mục Assets, chọn Transfer, từ Funding sang Trading. Đây là bước người mới hay quên khiến lệnh không đặt được.", en: "On OKX, deposits usually land in the <b>Funding</b> account (deposits, withdrawals). To trade spot you move funds to the <b>Trading</b> account: in Assets choose Transfer, from Funding to Trading. Beginners often forget this step, and orders then fail." },
        { t: "h", vi: "Bước 5: đặt lệnh mua giao ngay đầu tiên", en: "Step 5: place your first spot buy" },
        { t: "ol", items: [
          { vi: "Mở mục Trade, chọn Spot, chọn cặp giao dịch, ví dụ BTC/USDT.", en: "Open Trade, choose Spot and pick a trading pair, for example BTC/USDT." },
          { vi: "Chọn Buy. Với lần đầu, nên dùng <b>lệnh giới hạn</b> (bạn tự đặt giá) hoặc lệnh thị trường với số tiền nhỏ (xem tài liệu 31).", en: "Choose Buy. For a first order, use a <b>limit order</b> (you set the price) or a market order with a small amount (see document 31)." },
          { vi: "Kiểm tra phí và tổng tiền trước khi xác nhận. Phí giao ngay cơ bản của OKX được tham chiếu ở mục xếp hạng sàn.", en: "Check the fee and the total before confirming. OKX's base spot fee is referenced in the exchange rankings." },
          { vi: "Nếu không muốn dùng đòn bẩy, hãy chắc chắn chế độ ký quỹ (margin) đang tắt vì ở một số tài khoản nó có thể được bật sẵn.", en: "If you do not want leverage, make sure margin mode is off, since on some accounts it may be enabled by default." },
        ] },
        { t: "h", vi: "Những lỗi người mới hay mắc", en: "Common beginner mistakes" },
        { t: "ul", items: [
          { vi: "Quên chuyển tiền từ Funding sang Trading.", en: "Forgetting to transfer from Funding to Trading." },
          { vi: "Dùng lệnh thị trường với số tiền lớn ở cặp ít thanh khoản, bị trượt giá.", en: "Using a market order with a large amount on an illiquid pair and suffering slippage." },
          { vi: "Chia sẻ mã xác thực hoặc cụm từ khôi phục cho người tự xưng là \"hỗ trợ\".", en: "Sharing authentication codes or a recovery phrase with someone claiming to be “support”." },
          { vi: "Nạp hoặc rút nhầm mạng (xem tài liệu 30).", en: "Depositing or withdrawing on the wrong network (see document 30)." },
        ] },
        { t: "ref", keys: ["okx"] },
      ],
      take: [
        { vi: "Bảo mật trước, giao dịch sau: xác thực hai lớp, mã chống lừa đảo, danh sách rút.", en: "Security first, trading second: two-factor authentication, anti-phishing code, withdrawal allowlist." },
        { vi: "Nhớ chuyển tiền từ Funding sang Trading trước khi đặt lệnh giao ngay.", en: "Remember to move funds from Funding to Trading before a spot order." },
        { vi: "Bắt đầu bằng số tiền nhỏ và không dùng đòn bẩy.", en: "Start with a small amount and no leverage." },
      ],
    },
    /* ---------------------------------------------------------------- 29 */
    {
      id: "huong-dan-binance", cat: "guide", num: "29", read: 8, upd: "29/11/2026", fmt: { vi: "Hướng dẫn", en: "Guide" },
      title: { vi: "Bắt đầu với Binance: tài khoản, bảo mật và lệnh mua đầu tiên", en: "Getting started with Binance: account, security and your first buy" },
      sum: { vi: "Từng bước cơ bản từ tạo tài khoản, xác minh danh tính, bật bảo mật đến các cách mua tài sản đầu tiên.", en: "The basic steps from creating an account, verifying identity and enabling security to the ways of making a first purchase." },
      blocks: [
        { t: "note", vi: "Giao diện ứng dụng thay đổi theo phiên bản, khu vực và loại tài khoản. Tên menu dưới đây mang tính hướng dẫn; hãy đối chiếu với Trung tâm trợ giúp chính thức của Binance. WISTONE CAPITAL là đơn vị độc lập, không phải Binance.", en: "App interfaces change by version, region and account type. The menu names below are indicative; check them against Binance's official Help Center. WISTONE CAPITAL is independent and is not Binance." },
        { t: "note", only: "en", en: "For US readers: Binance.com does not serve US residents. Binance.US is a separate service with its own products, fees and rules, so the steps below may differ there." },
        { t: "h", vi: "Trước khi bắt đầu", en: "Before you start" },
        { t: "ul", items: [
          { vi: "Kiểm tra Binance có phục vụ quốc gia bạn không và quy định địa phương về tài sản mã hóa. Binance.com và Binance.US là hai dịch vụ riêng với mức phí và quy định khác nhau.", en: "Check whether Binance serves your country and what local rules say about crypto assets. Binance.com and Binance.US are separate services with different fees and rules." },
          { vi: "Chỉ dùng ứng dụng hoặc đường dẫn chính thức (xem tài liệu 14 và 15).", en: "Use only the official app or links (see documents 14 and 15)." },
          { vi: "Chỉ dùng số tiền bạn chấp nhận mất, và đừng dùng đòn bẩy khi mới bắt đầu (xem tài liệu 25).", en: "Use only money you can afford to lose, and avoid leverage when starting (see document 25)." },
        ] },
        { t: "h", vi: "Bước 1: tạo tài khoản", en: "Step 1: create an account" },
        { t: "p", vi: "Đăng ký bằng email hoặc số điện thoại, đặt mật khẩu dài và riêng biệt. Nên dùng email riêng cho tài khoản đầu tư.", en: "Sign up with an email or phone number and set a long, unique password. Use a separate email for investment accounts." },
        { t: "h", vi: "Bước 2: bật bảo mật ngay", en: "Step 2: enable security right away" },
        { t: "ol", items: [
          { vi: "Bật xác thực hai lớp bằng ứng dụng xác thực hoặc khóa bảo mật.", en: "Enable two-factor authentication with an authenticator app or security key." },
          { vi: "Đặt <b>mã chống lừa đảo</b> (anti-phishing code) trong phần Security để nhận diện email thật.", en: "Set an <b>anti-phishing code</b> in the Security section to recognize genuine emails." },
          { vi: "Bật <b>danh sách địa chỉ rút tiền</b> (withdrawal whitelist) để chỉ rút được tới địa chỉ đã duyệt trước (xem tài liệu 15).", en: "Enable the <b>withdrawal whitelist</b> so you can withdraw only to pre-approved addresses (see document 15)." },
        ] },
        { t: "h", vi: "Bước 3: xác minh danh tính (KYC)", en: "Step 3: verify your identity (KYC)" },
        { t: "p", vi: "Binance yêu cầu hoàn tất xác minh danh tính trước khi mua tài sản; mức xác minh quyết định hạn mức giao dịch. Theo trang hỗ trợ, việc duyệt thường diễn ra trong vòng khoảng hai ngày nhưng có thể lâu hơn. Dùng đúng thông tin giấy tờ của chính bạn.", en: "Binance requires identity verification before you buy assets, and the verification level sets your limits. According to its support pages, review is usually completed within about two days but can take longer. Use the exact details on your own ID." },
        { t: "h", vi: "Bước 4: hiểu các ví", en: "Step 4: understand the wallets" },
        { t: "p", vi: "Binance chia tài sản vào các ví khác nhau, thường gồm ví <b>Spot</b> (giao dịch giao ngay) và ví <b>Funding</b> (các dịch vụ như P2P và thanh toán). Muốn giao dịch giao ngay, hãy chắc rằng tiền nằm ở ví Spot; bạn chuyển giữa các ví bằng chức năng Transfer trong mục Wallet. Tên và cách bố trí ví có thể khác theo phiên bản.", en: "Binance splits assets into different wallets, typically including a <b>Spot</b> wallet (spot trading) and a <b>Funding</b> wallet (services such as P2P and payments). To trade spot, make sure the money is in the Spot wallet; move between wallets with Transfer in the Wallet section. Names and layout can differ by version." },
        { t: "h", vi: "Bước 5: ba cách mua tài sản đầu tiên", en: "Step 5: three ways to make a first purchase" },
        { t: "tbl", head: [{ vi: "Cách", en: "Method" }, { vi: "Phù hợp khi", en: "Good when" }, { vi: "Lưu ý", en: "Watch out" }],
          rows: [
            [{ vi: "Mua bằng thẻ, chuyển khoản hoặc P2P", en: "Buy with card, bank transfer or P2P" }, { vi: "Bạn nạp tiền pháp định lần đầu", en: "You are depositing fiat for the first time" }, { vi: "Phí và tỷ giá khác nhau giữa các cách; P2P cần cẩn trọng với đối tác (xem tài liệu 14)", en: "Fees and rates differ between methods; with P2P be careful with counterparties (see document 14)" }],
            [{ vi: "Convert (đổi nhanh)", en: "Convert (quick swap)" }, { vi: "Muốn đổi đơn giản, không cần sổ lệnh", en: "You want a simple swap without an order book" }, { vi: "Giá đã bao gồm chênh lệch; so với giao ngay có thể kém tối ưu", en: "The price includes a spread; it can be less efficient than spot" }],
            [{ vi: "Giao dịch giao ngay (Spot)", en: "Spot trading" }, { vi: "Muốn kiểm soát giá và phí", en: "You want control over price and fees" }, { vi: "Cần hiểu lệnh giới hạn và thị trường (xem tài liệu 31)", en: "You need to understand limit and market orders (see document 31)" }],
          ] },
        { t: "p", vi: "Phí giao ngay cơ bản của Binance và việc giảm phí khi trả bằng BNB được tham chiếu ở mục xếp hạng sàn; hãy kiểm tra bảng phí hiện hành trong tài khoản của bạn.", en: "Binance's base spot fee and the discount for paying with BNB are referenced in the exchange rankings; check the current fee schedule in your own account." },
        { t: "h", vi: "Những lỗi người mới hay mắc", en: "Common beginner mistakes" },
        { t: "ul", items: [
          { vi: "Mua ở cặp không đúng hoặc nhầm ví nên lệnh không khớp.", en: "Choosing the wrong pair or wallet so the order does not fill." },
          { vi: "Giao dịch hợp đồng tương lai hoặc đòn bẩy khi chưa hiểu rủi ro bị thanh lý.", en: "Trading futures or leverage without understanding liquidation risk." },
          { vi: "Chia sẻ mã xác thực hoặc nhấp vào đường dẫn lạ nhận \"thưởng\".", en: "Sharing authentication codes or clicking strange links promising “rewards”." },
          { vi: "Rút nhầm mạng (xem tài liệu 30).", en: "Withdrawing on the wrong network (see document 30)." },
        ] },
        { t: "ref", keys: ["binance"] },
      ],
      take: [
        { vi: "Bật xác thực hai lớp, mã chống lừa đảo và danh sách địa chỉ rút ngay từ đầu.", en: "Enable two-factor authentication, the anti-phishing code and the withdrawal whitelist from day one." },
        { vi: "Chọn đúng ví và đúng cách mua: thẻ hoặc P2P, Convert, hay Spot.", en: "Pick the right wallet and purchase method: card or P2P, Convert or Spot." },
        { vi: "Không dùng đòn bẩy và hợp đồng tương lai khi chưa hiểu rủi ro.", en: "Avoid leverage and futures until you understand the risk." },
      ],
    },
    /* ---------------------------------------------------------------- 30 */
    {
      id: "nap-rut-chon-mang", cat: "guide", num: "30", read: 7, upd: "29/11/2026", fmt: { vi: "Hướng dẫn", en: "Guide" },
      title: { vi: "Nạp, rút và chọn đúng mạng: tránh mất tiền", en: "Deposits, withdrawals and choosing the right network" },
      sum: { vi: "Địa chỉ, mạng, memo là gì, danh sách kiểm tra trước khi rút và những lỗi gây mất tiền phổ biến nhất.", en: "What addresses, networks and memos are, a checklist before withdrawing and the most common mistakes that lose money." },
      blocks: [
        { t: "p", vi: "Giao dịch trên blockchain không thể hoàn tác. Nếu gửi nhầm địa chỉ hoặc nhầm mạng, thường không có ai có thể lấy lại giúp bạn. Vì vậy phần nạp và rút là nơi cần cẩn thận nhất khi dùng bất kỳ sàn nào, gồm OKX và Binance.", en: "Blockchain transactions cannot be undone. If you send to the wrong address or on the wrong network, usually nobody can recover it for you. So deposits and withdrawals are where to be most careful on any exchange, including OKX and Binance." },
        { t: "h", vi: "Ba khái niệm cần phân biệt", en: "Three concepts to keep apart" },
        { t: "tbl", head: [{ vi: "Khái niệm", en: "Concept" }, { vi: "Giải thích đơn giản", en: "Plain explanation" }],
          rows: [
            [{ vi: "Địa chỉ", en: "Address" }, { vi: "\"Số tài khoản\" nhận tài sản, một chuỗi ký tự dài. Chỉ sai một ký tự là sai nơi nhận", en: "The “account number” that receives the asset, a long string of characters. One wrong character means a wrong destination" }],
            [{ vi: "Mạng (blockchain)", en: "Network (blockchain)" }, { vi: "\"Con đường\" mà tài sản đi qua, ví dụ ERC-20, TRC-20, BEP-20. Cùng một loại tài sản có thể chạy trên nhiều mạng, và mỗi mạng có phí khác nhau", en: "The “road” the asset travels on, for example ERC-20, TRC-20, BEP-20. The same asset can run on several networks, each with different fees" }],
            [{ vi: "Memo hoặc tag", en: "Memo or tag" }, { vi: "Mã phụ mà một số tài sản cần để sàn biết khoản nạp là của ai. Thiếu memo có thể làm khoản nạp không được ghi có", en: "An extra code some assets need so the exchange knows whose deposit it is. A missing memo can leave a deposit uncredited" }],
          ] },
        { t: "h", vi: "Danh sách kiểm tra trước khi rút", en: "Checklist before withdrawing" },
        { t: "ol", items: [
          { vi: "<b>Mạng phải khớp.</b> Mạng bạn chọn khi rút phải giống mạng mà nơi nhận hỗ trợ. Nếu gửi qua mạng mà nơi nhận không hỗ trợ, tài sản có thể mất.", en: "<b>The network must match.</b> The network you choose when withdrawing must be one the receiving side supports. Sending over an unsupported network can lose the asset." },
          { vi: "<b>Sao chép địa chỉ, đừng gõ tay,</b> rồi so lại vài ký tự đầu và cuối. Cẩn thận với phần mềm độc hại thay địa chỉ trong bộ nhớ tạm.", en: "<b>Copy the address, do not type it,</b> then compare the first and last characters. Beware of malware that swaps the address in the clipboard." },
          { vi: "<b>Điền memo hoặc tag</b> nếu nơi nhận yêu cầu.", en: "<b>Fill in the memo or tag</b> if the destination requires it." },
          { vi: "<b>Gửi thử một khoản nhỏ trước.</b> Chờ đến khi nó về đến nơi rồi mới gửi số lớn. Chi phí gửi thử thường nhỏ hơn rất nhiều so với rủi ro.", en: "<b>Send a small test first.</b> Wait until it arrives before sending the full amount. The cost of a test is usually far smaller than the risk." },
          { vi: "<b>Xem phí mạng và số tiền tối thiểu.</b> Phí rút thay đổi theo mạng và thời điểm; mỗi tài sản có mức rút tối thiểu.", en: "<b>Check the network fee and minimum amount.</b> Withdrawal fees vary by network and time; each asset has a minimum withdrawal." },
          { vi: "<b>Dùng danh sách địa chỉ rút được phép</b> để chặn kẻ tấn công đổi địa chỉ nhận (xem tài liệu 15).", en: "<b>Use the withdrawal address allowlist</b> to stop an attacker changing the destination (see document 15)." },
        ] },
        { t: "h", vi: "Khi nạp tiền vào sàn", en: "When depositing to an exchange" },
        { t: "ul", items: [
          { vi: "Lấy địa chỉ nạp trực tiếp trong ứng dụng chính thức, đúng loại tài sản và đúng mạng.", en: "Get the deposit address directly in the official app, for the exact asset and network." },
          { vi: "Một số khoản nạp cần số lần xác nhận trên blockchain trước khi được ghi có; hãy kiên nhẫn thay vì gửi lại.", en: "Some deposits need a number of blockchain confirmations before being credited; be patient instead of sending again." },
          { vi: "Nạp tài sản mà sàn không hỗ trợ có thể làm mất khoản đó.", en: "Depositing an asset the exchange does not support can lose it." },
        ] },
        { t: "h", vi: "Những lỗi gây mất tiền phổ biến", en: "The most common money-losing mistakes" },
        { t: "ul", items: [
          { vi: "Chọn nhầm mạng vì mạng đó phí rẻ hơn.", en: "Choosing the wrong network because it has lower fees." },
          { vi: "Gửi tới địa chỉ do người lạ cung cấp, ví dụ người tự xưng là \"nhân viên hỗ trợ\" hoặc \"người tư vấn\".", en: "Sending to an address supplied by a stranger, such as someone claiming to be “support staff” or an “adviser”." },
          { vi: "Chia sẻ mã xác thực hoặc cụm từ khôi phục ví với bất kỳ ai (xem tài liệu 14).", en: "Sharing authentication codes or a wallet recovery phrase with anyone (see document 14)." },
        ] },
        { t: "ref", keys: ["okx", "binance"] },
      ],
      take: [
        { vi: "Giao dịch blockchain không thể hoàn tác; kiểm tra kỹ trước khi gửi.", en: "Blockchain transactions cannot be undone; check carefully before sending." },
        { vi: "Mạng phải khớp, địa chỉ phải đúng, memo phải đủ; gửi thử một khoản nhỏ trước.", en: "Network must match, address must be right, memo must be complete; send a small test first." },
        { vi: "Chỉ lấy địa chỉ nạp trong ứng dụng chính thức.", en: "Get deposit addresses only in the official app." },
      ],
    },
    /* ---------------------------------------------------------------- 31 */
    {
      id: "lenh-va-phi", cat: "guide", num: "31", read: 7, upd: "29/11/2026", fmt: { vi: "Hướng dẫn", en: "Guide" },
      title: { vi: "Lệnh thị trường, lệnh giới hạn và phí giao dịch", en: "Market orders, limit orders and trading fees" },
      sum: { vi: "Hiểu các loại lệnh cơ bản, trượt giá, maker và taker để đặt lệnh đúng và biết mình trả bao nhiêu phí.", en: "Understand the basic order types, slippage, maker and taker so you place orders correctly and know what you pay in fees." },
      blocks: [
        { t: "h", vi: "Các loại lệnh cơ bản", en: "Basic order types" },
        { t: "tbl", head: [{ vi: "Loại lệnh", en: "Order type" }, { vi: "Cách hoạt động", en: "How it works" }, { vi: "Ưu điểm", en: "Pro" }, { vi: "Nhược điểm", en: "Con" }],
          rows: [
            [{ vi: "Lệnh thị trường", en: "Market order" }, { vi: "Mua hoặc bán ngay theo giá hiện có", en: "Buys or sells immediately at the available price" }, { vi: "Khớp nhanh", en: "Fills quickly" }, { vi: "Có thể trượt giá; thường trả phí taker", en: "Can suffer slippage; usually pays the taker fee" }],
            [{ vi: "Lệnh giới hạn", en: "Limit order" }, { vi: "Bạn đặt giá mong muốn; lệnh chỉ khớp khi thị trường chạm giá đó", en: "You set the price; it fills only when the market reaches it" }, { vi: "Kiểm soát giá; có thể trả phí maker thấp hơn", en: "Price control; may pay the lower maker fee" }, { vi: "Có thể không khớp", en: "May never fill" }],
            [{ vi: "Lệnh dừng (stop)", en: "Stop order" }, { vi: "Chỉ được kích hoạt khi giá chạm một mức định trước", en: "Is triggered only when price reaches a preset level" }, { vi: "Tự động hóa việc cắt lỗ hoặc vào lệnh", en: "Automates cutting losses or entering" }, { vi: "Có thể khớp ở giá xấu hơn khi thị trường nhảy giá", en: "Can fill at a worse price when the market gaps" }],
          ] },
        { t: "h", vi: "Trượt giá và chênh lệch mua bán", en: "Slippage and the bid-ask spread" },
        { t: "p", vi: "Mỗi thị trường có giá người mua sẵn sàng trả (giá mua) và giá người bán sẵn sàng nhận (giá bán); khoảng cách giữa hai giá là <b>chênh lệch mua bán</b>. Với tài sản ít thanh khoản, khoảng cách này lớn hơn. Khi bạn đặt lệnh thị trường lớn, lệnh có thể ăn qua nhiều mức giá và khớp ở giá trung bình xấu hơn giá bạn thấy lúc bấm: đó là <b>trượt giá</b>. Cách giảm: chia nhỏ lệnh, dùng lệnh giới hạn, giao dịch ở cặp có thanh khoản tốt.", en: "Every market has a price buyers will pay (bid) and a price sellers will accept (ask); the gap between them is the <b>bid-ask spread</b>. For illiquid assets the gap is wider. When you place a large market order, it can eat through several price levels and fill at an average worse than the price you saw when you clicked: that is <b>slippage</b>. To reduce it: split the order, use limit orders, trade pairs with good liquidity." },
        { t: "h", vi: "Maker, taker và phí", en: "Maker, taker and fees" },
        { t: "ul", items: [
          { vi: "<b>Taker</b> là lệnh khớp ngay với lệnh đang chờ, nên \"lấy\" thanh khoản. <b>Maker</b> là lệnh đặt vào sổ lệnh và chờ, nên \"tạo\" thanh khoản. Maker thường có phí thấp hơn hoặc bằng taker.", en: "A <b>taker</b> order matches an existing resting order at once, so it “takes” liquidity. A <b>maker</b> order is placed on the book and waits, so it “makes” liquidity. Makers usually pay a fee lower than or equal to takers." },
          { vi: "Phí thường là tỷ lệ phần trăm trên giá trị lệnh. Ví dụ minh họa: lệnh trị giá 1.000 USDT với mức phí 0,10% là 1 USDT.", en: "The fee is usually a percentage of the order value. For example: an order worth 1,000 USDT at a 0.10% fee is 1 USDT." },
          { vi: "Phí cơ bản của từng sàn được tham chiếu ở mục xếp hạng sàn; mức thực tế còn phụ thuộc cấp tài khoản, khối lượng giao dịch và ưu đãi (như trả phí bằng token của sàn).", en: "Each exchange's base fee is referenced in the exchange rankings; the actual rate also depends on account tier, trading volume and promotions (such as paying fees in the exchange's token)." },
          { vi: "Phí cộng dồn: giao dịch quá nhiều làm phí ăn mòn kết quả (xem tài liệu 08).", en: "Fees compound: trading too much lets fees erode results (see document 08)." },
        ] },
        { t: "h", vi: "Danh sách kiểm tra trước khi bấm xác nhận", en: "Checklist before you confirm" },
        { t: "ol", items: [
          { vi: "Đã chọn đúng cặp giao dịch và đúng chiều mua hay bán chưa?", en: "Is it the right pair and the right side, buy or sell?" },
          { vi: "Loại lệnh có đúng ý định không: cần khớp ngay hay cần giá cụ thể?", en: "Is the order type what you intend: do you need an instant fill or a specific price?" },
          { vi: "Số lượng và tổng tiền có đúng, đã kiểm tra phí chưa?", en: "Are the amount and total right, and have you checked the fee?" },
          { vi: "Chế độ ký quỹ hoặc đòn bẩy đang tắt nếu bạn không muốn dùng?", en: "Is margin or leverage off if you do not want it?" },
          { vi: "Số tiền này có nằm trong giới hạn rủi ro bạn đã đặt trước không (xem tài liệu 04)?", en: "Is this amount within the risk limit you set beforehand (see document 04)?" },
        ] },
        { t: "ref", keys: ["okx", "binance"] },
      ],
      take: [
        { vi: "Lệnh thị trường khớp nhanh nhưng có thể trượt giá; lệnh giới hạn kiểm soát giá nhưng có thể không khớp.", en: "Market orders fill fast but can slip; limit orders control price but may not fill." },
        { vi: "Maker đặt lệnh chờ, taker khớp ngay; maker thường trả phí thấp hơn.", en: "Makers rest orders, takers fill at once; makers usually pay less." },
        { vi: "Phí là phần trăm giá trị lệnh và cộng dồn theo thời gian.", en: "Fees are a percentage of order value and compound over time." },
      ],
    },
  ];

  const LVL_EXTRA = {};
  /* ================================================================ CẨM NANG PDF (32 - 42) ================================================================ */
  const HANDBOOKS = [
 {
  "id": "quy-khan-cap",
  "cat": "handbook",
  "num": "32",
  "read": 5,
  "upd": "30/11/2026",
  "fmt": {
   "vi": "Cẩm nang PDF · 7 trang",
   "en": "PDF handbook · 7 pages"
  },
  "title": {
   "vi": "Quỹ khẩn cấp: lá chắn đầu tiên",
   "en": "Emergency fund: your first shield"
  },
  "sum": {
   "vi": "Vì sao quỹ khẩn cấp phải có trước mọi khoản đầu tư, cần bao nhiêu và xây dần theo 4 bước.",
   "en": "Why an emergency fund comes before any investment, how much you need and how to build it in four steps."
  },
  "blocks": [
   {
    "t": "dl",
    "href": "docs/Wistone-01-quy-khan-cap.pdf",
    "vi": "Tải cẩm nang PDF (1,1 MB)",
    "en": "Download the PDF (1.1 MB)"
   },
   {
    "t": "p",
    "only": "en",
    "en": "The PDF handbook is written in Vietnamese. The summary below is in English; the PDF itself has not been translated."
   },
   {
    "t": "h",
    "vi": "Bạn sẽ nhận được",
    "en": "What you get"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "Cách tính quy mô quỹ phù hợp",
      "en": "How to size the fund"
     },
     {
      "vi": "Nơi giữ quỹ: an toàn và rút nhanh",
      "en": "Where to keep it: safe and quick to withdraw"
     },
     {
      "vi": "Lộ trình xây quỹ 4 bước",
      "en": "A four-step build plan"
     },
     {
      "vi": "Checklist rà soát mỗi năm",
      "en": "A yearly review checklist"
     }
    ]
   },
   {
    "t": "h",
    "vi": "Ý chính của cẩm nang",
    "en": "The core ideas"
   },
   {
    "t": "p",
    "vi": "Quỹ khẩn cấp là một khoản tiền tách riêng, chỉ dùng cho tình huống bất ngờ như mất thu nhập, ốm đau hay sửa chữa gấp. Nó không phải tiền đầu tư và cũng không phải tiền tiêu: mục tiêu là sẵn sàng, không phải sinh lời cao. Phần lớn quyết định tài chính tồi không đến từ thiếu hiểu biết mà từ việc bị dồn vào thế phải có tiền ngay.",
    "en": "An emergency fund is a separate pot of money used only for surprises such as losing income, illness or an urgent repair. It is neither investment money nor spending money: the goal is readiness, not high returns. Most bad financial decisions come not from lack of knowledge but from being forced to find cash immediately."
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "Tình huống",
      "en": "Situation"
     },
     {
      "vi": "Mức tham khảo",
      "en": "Reference level"
     }
    ],
    "rows": [
     [
      {
       "vi": "Thu nhập ổn định, không người phụ thuộc",
       "en": "Stable income, no dependants"
      },
      {
       "vi": "Khoảng 3 tháng chi tiêu thiết yếu",
       "en": "About 3 months of essential spending"
      }
     ],
     [
      {
       "vi": "Có gia đình, con nhỏ",
       "en": "Family with young children"
      },
      {
       "vi": "Khoảng 6 tháng",
       "en": "About 6 months"
      }
     ],
     [
      {
       "vi": "Thu nhập tự do, kinh doanh",
       "en": "Freelance or business income"
      },
      {
       "vi": "6 đến 12 tháng",
       "en": "6 to 12 months"
      }
     ]
    ]
   },
   {
    "t": "p",
    "vi": "Đây là mức tham khảo phổ biến trong giáo dục tài chính, không phải quy định; hãy tính theo chi tiêu thiết yếu của chính bạn.",
    "en": "These are common reference levels in financial education, not rules; calculate from your own essential spending."
   },
   {
    "t": "h",
    "vi": "Lộ trình 4 bước",
    "en": "The four steps"
   },
   {
    "t": "ol",
    "items": [
     {
      "vi": "<b>Tính chi tiêu thiết yếu:</b> nhà ở, ăn uống, đi lại, bảo hiểm, nợ tối thiểu.",
      "en": "<b>Work out essential spending:</b> housing, food, transport, insurance, minimum debt payments."
     },
     {
      "vi": "<b>Đặt mục tiêu nhỏ trước:</b> mốc 1 tháng giúp bạn có động lực.",
      "en": "<b>Set a small first target:</b> a one-month milestone keeps you motivated."
     },
     {
      "vi": "<b>Tự động hóa:</b> chuyển tiền vào quỹ ngay ngày nhận lương.",
      "en": "<b>Automate:</b> move money into the fund on payday."
     },
     {
      "vi": "<b>Dùng xong thì bù lại:</b> ưu tiên bù quỹ trước khi đầu tư tiếp.",
      "en": "<b>Refill after use:</b> top the fund back up before investing more."
     }
    ]
   },
   {
    "t": "h",
    "vi": "Để quỹ ở đâu",
    "en": "Where to keep it"
   },
   {
    "t": "p",
    "vi": "Nên: tài khoản tiết kiệm linh hoạt hoặc kênh rút được nhanh, rủi ro thấp. Không nên: cổ phiếu, crypto, bất động sản, vì giá có thể giảm đúng lúc bạn cần tiền.",
    "en": "Good: a flexible savings account or another low-risk place you can withdraw from quickly. Avoid: stocks, crypto or property, because prices can fall just when you need the cash."
   },
   {
    "t": "p",
    "vi": "Ví dụ minh họa trong cẩm nang: chi tiêu 10 triệu đồng mỗi tháng, để dành 2 triệu đồng mỗi tháng, sau 30 tháng đạt quỹ 60 triệu đồng (6 tháng chi tiêu). Con số chỉ để minh họa.",
    "en": "Illustration from the handbook: spending $1,000 a month and saving $200 a month reaches a $6,000 fund (6 months of spending) after 30 months. Figures are illustrative only."
   },
   {
    "t": "h",
    "vi": "Đọc tiếp trong thư viện",
    "en": "Keep reading in the library"
   },
   {
    "t": "p",
    "vi": "Xem thêm tài liệu 01 (quy tắc cốt lõi) và 02 (phân bổ vốn: giỏ an toàn và thanh khoản).",
    "en": "See also documents 01 (core rules) and 02 (capital allocation: the safe and liquid bucket)."
   },
   {
    "t": "note",
    "vi": "Cẩm nang chỉ nhằm mục đích giáo dục, không phải lời khuyên đầu tư. Các ví dụ và con số chỉ để minh họa; đầu tư có rủi ro, có thể mất một phần hoặc toàn bộ vốn.",
    "en": "The handbook is for education only and is not investment advice. Examples and figures are illustrative; investing involves risk, including the possible loss of some or all capital."
   }
  ],
  "take": [
   {
    "vi": "Quỹ khẩn cấp để sẵn sàng, không để sinh lời.",
    "en": "An emergency fund is for readiness, not returns."
   },
   {
    "vi": "Tách tài khoản riêng và tự động chuyển ngay ngày nhận lương.",
    "en": "Keep it in a separate account and automate transfers on payday."
   },
   {
    "vi": "Dùng xong thì bù lại trước khi đầu tư tiếp.",
    "en": "Refill it after use before investing more."
   }
  ]
 },
 {
  "id": "lai-kep-camnang",
  "cat": "handbook",
  "num": "33",
  "read": 5,
  "upd": "30/11/2026",
  "fmt": {
   "vi": "Cẩm nang PDF · 7 trang",
   "en": "PDF handbook · 7 pages"
  },
  "title": {
   "vi": "Lãi kép: cơ chế và những thứ âm thầm phá hỏng nó",
   "en": "Compounding: how it works and what quietly breaks it"
  },
  "sum": {
   "vi": "Lãi đơn khác lãi kép thế nào, ba biến số quyết định kết quả và bốn thứ ăn mòn lãi kép.",
   "en": "How simple and compound interest differ, the three variables that decide the outcome and four things that erode it."
  },
  "blocks": [
   {
    "t": "dl",
    "href": "docs/Wistone-02-lai-kep.pdf",
    "vi": "Tải cẩm nang PDF (1,1 MB)",
    "en": "Download the PDF (1.1 MB)"
   },
   {
    "t": "p",
    "only": "en",
    "en": "The PDF handbook is written in Vietnamese. The summary below is in English; the PDF itself has not been translated."
   },
   {
    "t": "h",
    "vi": "Bạn sẽ nhận được",
    "en": "What you get"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "Cơ chế lãi kép dễ hiểu",
      "en": "A plain-language mechanism"
     },
     {
      "vi": "3 biến số quyết định kết quả",
      "en": "The 3 variables that decide results"
     },
     {
      "vi": "Những thứ ăn mòn lãi kép",
      "en": "What erodes compounding"
     },
     {
      "vi": "Cách áp dụng ngay",
      "en": "How to apply it now"
     }
    ]
   },
   {
    "t": "h",
    "vi": "Ý chính của cẩm nang",
    "en": "The core ideas"
   },
   {
    "t": "p",
    "vi": "Lãi kép là khi tiền lãi tiếp tục sinh ra lãi. Giai đoạn đầu gần như vô hình, rồi tăng tốc khi đủ thời gian. Lãi đơn chỉ tính trên vốn gốc nên tăng theo đường thẳng; lãi kép tính trên vốn gốc cộng lãi đã có nên là đường cong tăng tốc và thời gian trở thành yếu tố quyết định.",
    "en": "Compounding means interest earns interest. It is almost invisible at first, then accelerates given enough time. Simple interest is calculated only on the original principal and grows in a straight line; compound interest is calculated on principal plus accumulated interest, so it curves upward and time becomes the deciding factor."
   },
   {
    "t": "h",
    "vi": "Ba biến số quyết định",
    "en": "Three variables that decide the outcome"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "<b>Thời gian:</b> bắt đầu sớm vài năm có thể tạo khác biệt rất lớn ở cuối hành trình.",
      "en": "<b>Time:</b> starting a few years earlier can make a very large difference at the end."
     },
     {
      "vi": "<b>Số tiền góp đều:</b> đều đặn quan trọng hơn một khoản lớn một lần.",
      "en": "<b>Regular contributions:</b> consistency matters more than one large sum."
     },
     {
      "vi": "<b>Tỷ suất lợi nhuận:</b> cao hơn thường đi kèm rủi ro cao hơn. Và đừng rút giữa chừng, vì mỗi lần rút là cắt đứt chuỗi tăng trưởng.",
      "en": "<b>Rate of return:</b> higher usually comes with higher risk. And do not withdraw midway: each withdrawal breaks the growth chain."
     }
    ]
   },
   {
    "t": "p",
    "vi": "<b>Quy tắc 72:</b> chia 72 cho lợi nhuận %/năm để ước số năm tiền tăng gấp đôi; ví dụ 72 chia 8 là khoảng 9 năm. Đây chỉ là ước lượng nhanh.",
    "en": "<b>Rule of 72:</b> divide 72 by the annual return in percent to estimate the years to double; for example 72 divided by 8 is about 9 years. It is only a quick estimate."
   },
   {
    "t": "h",
    "vi": "Bốn thứ âm thầm phá lãi kép",
    "en": "Four things that quietly break compounding"
   },
   {
    "t": "ol",
    "items": [
     {
      "vi": "<b>Phí cao:</b> vài phần trăm phí mỗi năm cũng được nhân lên theo thời gian.",
      "en": "<b>High fees:</b> even a few percent a year multiplies over time."
     },
     {
      "vi": "<b>Lạm phát:</b> hãy nhìn lợi nhuận thực, không chỉ con số danh nghĩa.",
      "en": "<b>Inflation:</b> look at real return, not only the nominal figure."
     },
     {
      "vi": "<b>Bán khi hoảng loạn:</b> rời thị trường lúc giảm làm mất phần phục hồi.",
      "en": "<b>Panic selling:</b> leaving during a decline forfeits the recovery."
     },
     {
      "vi": "<b>Bắt đầu muộn:</b> thời gian đã qua không mua lại được.",
      "en": "<b>Starting late:</b> time that has passed cannot be bought back."
     }
    ]
   },
   {
    "t": "h",
    "vi": "Ví dụ minh họa",
    "en": "Illustrative example"
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "Thời gian",
      "en": "Time"
     },
     {
      "vi": "Giá trị (góp 1 triệu đồng/tháng, giả định 7%/năm)",
      "en": "Value ($100 a month, assumed 7% a year)"
     }
    ],
    "rows": [
     [
      {
       "vi": "5 năm",
       "en": "5 years"
      },
      {
       "vi": "khoảng 72 triệu đồng",
       "en": "about $7,200"
      }
     ],
     [
      {
       "vi": "10 năm",
       "en": "10 years"
      },
      {
       "vi": "khoảng 173 triệu đồng",
       "en": "about $17,300"
      }
     ],
     [
      {
       "vi": "20 năm",
       "en": "20 years"
      },
      {
       "vi": "khoảng 521 triệu đồng",
       "en": "about $52,100"
      }
     ],
     [
      {
       "vi": "30 năm",
       "en": "30 years"
      },
      {
       "vi": "khoảng 1.220 triệu đồng, trong khi tổng số tiền góp là 360 triệu đồng",
       "en": "about $122,000, against $36,000 contributed"
      }
     ]
    ]
   },
   {
    "t": "note",
    "vi": "Đây là ví dụ với lợi nhuận cố định 7%/năm ghép theo tháng. Thực tế lợi nhuận biến động và có thể âm trong nhiều năm.",
    "en": "This example assumes a constant 7% a year compounded monthly. In reality returns fluctuate and can be negative for years."
   },
   {
    "t": "h",
    "vi": "Đọc tiếp trong thư viện",
    "en": "Keep reading in the library"
   },
   {
    "t": "p",
    "vi": "Xem thêm tài liệu 08 (lãi kép), 09 (lạm phát và lãi suất) và 03 (dòng tiền định kỳ).",
    "en": "See also documents 08 (compounding), 09 (inflation and interest rates) and 03 (regular contributions)."
   },
   {
    "t": "note",
    "vi": "Cẩm nang chỉ nhằm mục đích giáo dục, không phải lời khuyên đầu tư. Các ví dụ và con số chỉ để minh họa; đầu tư có rủi ro, có thể mất một phần hoặc toàn bộ vốn.",
    "en": "The handbook is for education only and is not investment advice. Examples and figures are illustrative; investing involves risk, including the possible loss of some or all capital."
   }
  ],
  "take": [
   {
    "vi": "Thời gian và sự đều đặn quan trọng hơn số tiền lớn một lần.",
    "en": "Time and consistency matter more than one large sum."
   },
   {
    "vi": "Phí, lạm phát và bán tháo là ba kẻ ăn mòn lãi kép.",
    "en": "Fees, inflation and panic selling are three erosions of compounding."
   },
   {
    "vi": "Quy tắc 72 chỉ là ước lượng nhanh.",
    "en": "The rule of 72 is only a quick estimate."
   }
  ]
 },
 {
  "id": "lam-phat-camnang",
  "cat": "handbook",
  "num": "34",
  "read": 5,
  "upd": "30/11/2026",
  "fmt": {
   "vi": "Cẩm nang PDF · 7 trang",
   "en": "PDF handbook · 7 pages"
  },
  "title": {
   "vi": "Lạm phát: bảo vệ sức mua của đồng tiền",
   "en": "Inflation: protecting the purchasing power of money"
  },
  "sum": {
   "vi": "Lạm phát là gì, lợi nhuận thực khác danh nghĩa ra sao và bốn hướng bảo vệ sức mua.",
   "en": "What inflation is, how real return differs from nominal return and four ways to protect purchasing power."
  },
  "blocks": [
   {
    "t": "dl",
    "href": "docs/Wistone-03-lam-phat.pdf",
    "vi": "Tải cẩm nang PDF (1,1 MB)",
    "en": "Download the PDF (1.1 MB)"
   },
   {
    "t": "p",
    "only": "en",
    "en": "The PDF handbook is written in Vietnamese. The summary below is in English; the PDF itself has not been translated."
   },
   {
    "t": "h",
    "vi": "Bạn sẽ nhận được",
    "en": "What you get"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "Lạm phát là gì, đo thế nào",
      "en": "What inflation is and how it is measured"
     },
     {
      "vi": "Lợi nhuận thực và danh nghĩa",
      "en": "Real versus nominal return"
     },
     {
      "vi": "Tài sản nào chịu tác động ra sao",
      "en": "How different assets are affected"
     },
     {
      "vi": "Checklist bảo vệ sức mua",
      "en": "A purchasing-power checklist"
     }
    ]
   },
   {
    "t": "h",
    "vi": "Ý chính của cẩm nang",
    "en": "The core ideas"
   },
   {
    "t": "p",
    "vi": "Số tiền trong tài khoản có thể không đổi, nhưng thứ nó mua được thì luôn thay đổi. Lạm phát hiếm khi gây chú ý trong một ngày nhưng tích lũy qua nhiều năm thì rất rõ rệt. CPI (chỉ số giá tiêu dùng) là thước đo phổ biến, do cơ quan thống kê công bố.",
    "en": "The number in your account may not change, but what it buys always does. Inflation rarely stands out in a single day but accumulates visibly over years. CPI (the consumer price index) is a common measure, published by statistical agencies."
   },
   {
    "t": "note",
    "vi": "Công thức nhanh: lợi nhuận thực xấp xỉ lợi nhuận danh nghĩa trừ lạm phát. Ví dụ lãi 5% và lạm phát 4% thì sức mua thực tế chỉ tăng khoảng 1%.",
    "en": "Quick formula: real return is roughly nominal return minus inflation. For example, a 5% return with 4% inflation raises purchasing power by only about 1%."
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "Sau",
      "en": "After"
     },
     {
      "vi": "Sức mua của 100 đơn vị tiền (giả định lạm phát 4%/năm)",
      "en": "Purchasing power of 100 units (assumed 4% annual inflation)"
     }
    ],
    "rows": [
     [
      {
       "vi": "5 năm",
       "en": "5 years"
      },
      {
       "vi": "khoảng 82",
       "en": "about 82"
      }
     ],
     [
      {
       "vi": "10 năm",
       "en": "10 years"
      },
      {
       "vi": "khoảng 68",
       "en": "about 68"
      }
     ],
     [
      {
       "vi": "15 năm",
       "en": "15 years"
      },
      {
       "vi": "khoảng 56",
       "en": "about 56"
      }
     ],
     [
      {
       "vi": "20 năm",
       "en": "20 years"
      },
      {
       "vi": "khoảng 46",
       "en": "about 46"
      }
     ]
    ]
   },
   {
    "t": "p",
    "vi": "Đây là ví dụ với tỷ lệ giả định cố định, không phải số liệu thực tế.",
    "en": "This is an example with a fixed assumed rate, not actual data."
   },
   {
    "t": "h",
    "vi": "Bốn cách bảo vệ sức mua",
    "en": "Four ways to protect purchasing power"
   },
   {
    "t": "ol",
    "items": [
     {
      "vi": "<b>Đừng để quá nhiều tiền nhàn rỗi.</b> Ngoài quỹ khẩn cấp, tiền mặt dư lâu dài dễ mất giá trị thực.",
      "en": "<b>Do not hold too much idle cash.</b> Beyond the emergency fund, surplus cash loses real value over time."
     },
     {
      "vi": "<b>Hiểu tài sản mình giữ.</b> Mỗi loại tài sản phản ứng khác nhau với lạm phát.",
      "en": "<b>Understand what you hold.</b> Each asset type reacts differently to inflation."
     },
     {
      "vi": "<b>Đa dạng hóa.</b> Không đặt cược vào một kênh duy nhất.",
      "en": "<b>Diversify.</b> Do not bet on a single channel."
     },
     {
      "vi": "<b>Tăng giá trị bản thân.</b> Kỹ năng và thu nhập tăng là hàng rào chống lạm phát bền nhất.",
      "en": "<b>Raise your own value.</b> Growing skills and income are the most durable hedge against inflation."
     }
    ]
   },
   {
    "t": "note",
    "vi": "Không có tài sản nào chắc chắn thắng lạm phát trong mọi giai đoạn.",
    "en": "No asset reliably beats inflation in every period."
   },
   {
    "t": "p",
    "only": "en",
    "en": "In the US, inflation is commonly tracked by the Consumer Price Index (CPI) published by the Bureau of Labor Statistics. The handbook itself points Vietnamese readers to their national statistics office."
   },
   {
    "t": "h",
    "vi": "Đọc tiếp trong thư viện",
    "en": "Keep reading in the library"
   },
   {
    "t": "p",
    "vi": "Xem thêm tài liệu 09 (lạm phát và lãi suất) và 26 (lãi suất và trái phiếu).",
    "en": "See also documents 09 (inflation and interest rates) and 26 (interest rates and bonds)."
   },
   {
    "t": "note",
    "vi": "Cẩm nang chỉ nhằm mục đích giáo dục, không phải lời khuyên đầu tư. Các ví dụ và con số chỉ để minh họa; đầu tư có rủi ro, có thể mất một phần hoặc toàn bộ vốn.",
    "en": "The handbook is for education only and is not investment advice. Examples and figures are illustrative; investing involves risk, including the possible loss of some or all capital."
   }
  ],
  "take": [
   {
    "vi": "Lợi nhuận thực mới là con số quan trọng.",
    "en": "Real return is the number that matters."
   },
   {
    "vi": "Tiền mặt nhàn rỗi lâu dài mất sức mua.",
    "en": "Idle cash loses purchasing power over time."
   },
   {
    "vi": "Không tài sản nào chắc chắn thắng lạm phát.",
    "en": "No asset is guaranteed to beat inflation."
   }
  ]
 },
 {
  "id": "ngan-sach-ca-nhan",
  "cat": "handbook",
  "num": "35",
  "read": 5,
  "upd": "30/11/2026",
  "fmt": {
   "vi": "Cẩm nang PDF · 7 trang",
   "en": "PDF handbook · 7 pages"
  },
  "title": {
   "vi": "Ngân sách cá nhân: nhìn thấy dòng tiền, trả cho mình trước",
   "en": "Personal budgeting: see your cash flow, pay yourself first"
  },
  "sum": {
   "vi": "Ba bước theo dõi dòng tiền, chia ngân sách theo khung 50/30/20 và cắt các khoản chi rò rỉ.",
   "en": "Three steps to track cash flow, split a budget with the 50/30/20 framework and cut leaky spending."
  },
  "blocks": [
   {
    "t": "dl",
    "href": "docs/Wistone-04-ngan-sach-ca-nhan.pdf",
    "vi": "Tải cẩm nang PDF (1,1 MB)",
    "en": "Download the PDF (1.1 MB)"
   },
   {
    "t": "p",
    "only": "en",
    "en": "The PDF handbook is written in Vietnamese. The summary below is in English; the PDF itself has not been translated."
   },
   {
    "t": "h",
    "vi": "Bạn sẽ nhận được",
    "en": "What you get"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "Cách theo dõi dòng tiền",
      "en": "How to track cash flow"
     },
     {
      "vi": "Khung chia ngân sách mẫu",
      "en": "A sample budget framework"
     },
     {
      "vi": "Cắt chi phí rò rỉ",
      "en": "Cutting leaky spending"
     },
     {
      "vi": "Thói quen rà soát hằng tháng",
      "en": "A monthly review habit"
     }
    ]
   },
   {
    "t": "h",
    "vi": "Ý chính của cẩm nang",
    "en": "The core ideas"
   },
   {
    "t": "p",
    "vi": "Ngân sách không phải để cấm bạn tiêu tiền, mà để mỗi đồng đi đúng nơi bạn đã chọn. Nhiều người thu nhập không thấp nhưng cuối tháng vẫn hết tiền; vấn đề thường nằm ở dòng tiền không được nhìn thấy.",
    "en": "A budget is not meant to stop you spending; it makes each dollar go where you chose. Many people with decent income still run out of money by month-end; the problem is often cash flow that is not visible."
   },
   {
    "t": "h",
    "vi": "Bước 1: nhìn thấy dòng tiền",
    "en": "Step 1: see your cash flow"
   },
   {
    "t": "p",
    "vi": "Ghi lại mọi khoản chi trong 30 ngày, không phán xét, chỉ quan sát, rồi chia thành bốn nhóm: chi cố định (nhà, điện nước, bảo hiểm, trả nợ), chi biến đổi (ăn uống, đi lại, mua sắm), chi rò rỉ (phí đăng ký không dùng, mua vội, giao đồ ăn) và chi cho tương lai (quỹ khẩn cấp, đầu tư, học tập).",
    "en": "Record every expense for 30 days without judging, just observing, then sort it into four groups: fixed (housing, utilities, insurance, debt), variable (food, transport, shopping), leaks (unused subscriptions, impulse buys, delivery) and future (emergency fund, investing, learning)."
   },
   {
    "t": "h",
    "vi": "Bước 2: chia ngân sách (khung 50/30/20)",
    "en": "Step 2: split the budget (the 50/30/20 framework)"
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "Nhóm",
      "en": "Group"
     },
     {
      "vi": "Tỷ lệ tham khảo",
      "en": "Reference share"
     },
     {
      "vi": "Câu hỏi tự kiểm",
      "en": "Self-check question"
     }
    ],
    "rows": [
     [
      {
       "vi": "Thiết yếu: nhà, ăn, đi lại",
       "en": "Needs: housing, food, transport"
      },
      {
       "vi": "50%",
       "en": "50%"
      },
      {
       "vi": "Có cắt giảm được không?",
       "en": "Can it be reduced?"
      }
     ],
     [
      {
       "vi": "Mong muốn: giải trí, du lịch",
       "en": "Wants: entertainment, travel"
      },
      {
       "vi": "30%",
       "en": "30%"
      },
      {
       "vi": "Có thật sự mang lại giá trị?",
       "en": "Does it really add value?"
      }
     ],
     [
      {
       "vi": "Tương lai: tiết kiệm, đầu tư",
       "en": "Future: saving, investing"
      },
      {
       "vi": "20%",
       "en": "20%"
      },
      {
       "vi": "Đã trả cho mình trước chưa?",
       "en": "Have you paid yourself first?"
      }
     ]
    ]
   },
   {
    "t": "p",
    "vi": "Khung 50/30/20 chỉ là điểm xuất phát phổ biến; hãy điều chỉnh theo hoàn cảnh của bạn.",
    "en": "50/30/20 is only a popular starting point; adjust it to your circumstances."
   },
   {
    "t": "h",
    "vi": "Bước 3: trả cho mình trước",
    "en": "Step 3: pay yourself first"
   },
   {
    "t": "ol",
    "items": [
     {
      "vi": "Ngày nhận lương, chuyển ngay phần tiết kiệm sang tài khoản riêng.",
      "en": "On payday, move the savings portion to a separate account straight away."
     },
     {
      "vi": "Tiêu phần còn lại thoải mái trong giới hạn.",
      "en": "Spend the rest freely within the limit."
     },
     {
      "vi": "Mỗi tháng tìm và dừng 3 khoản rò rỉ.",
      "en": "Find and stop three leaks each month."
     },
     {
      "vi": "Cuối tháng dành 15 phút so sánh kế hoạch và thực tế.",
      "en": "At month-end spend 15 minutes comparing plan and reality."
     }
    ]
   },
   {
    "t": "note",
    "vi": "Mẹo: đặt tên từng tài khoản theo mục tiêu (ví dụ \"Quỹ khẩn cấp\", \"Học tập\") để bạn ngại rút tiền sai mục đích.",
    "en": "Tip: name each account after its goal (for example “Emergency fund”, “Learning”) so you hesitate to withdraw for the wrong purpose."
   },
   {
    "t": "h",
    "vi": "Đọc tiếp trong thư viện",
    "en": "Keep reading in the library"
   },
   {
    "t": "p",
    "vi": "Xem thêm tài liệu 03 (dòng tiền định kỳ) và 02 (phân bổ vốn).",
    "en": "See also documents 03 (regular contributions) and 02 (capital allocation)."
   },
   {
    "t": "note",
    "vi": "Cẩm nang chỉ nhằm mục đích giáo dục, không phải lời khuyên đầu tư. Các ví dụ và con số chỉ để minh họa; đầu tư có rủi ro, có thể mất một phần hoặc toàn bộ vốn.",
    "en": "The handbook is for education only and is not investment advice. Examples and figures are illustrative; investing involves risk, including the possible loss of some or all capital."
   }
  ],
  "take": [
   {
    "vi": "Ghi chép 30 ngày là bước đầu tiên.",
    "en": "Thirty days of tracking is the first step."
   },
   {
    "vi": "Trả cho mình trước, tiêu phần còn lại.",
    "en": "Pay yourself first, spend the rest."
   },
   {
    "vi": "Khung 50/30/20 chỉ là điểm xuất phát.",
    "en": "50/30/20 is only a starting point."
   }
  ]
 },
 {
  "id": "dca-camnang",
  "cat": "handbook",
  "num": "36",
  "read": 5,
  "upd": "30/11/2026",
  "fmt": {
   "vi": "Cẩm nang PDF · 7 trang",
   "en": "PDF handbook · 7 pages"
  },
  "title": {
   "vi": "DCA: đầu tư định kỳ để không phải đoán đỉnh đáy",
   "en": "DCA: invest regularly instead of guessing tops and bottoms"
  },
  "sum": {
   "vi": "DCA hoạt động thế nào qua một ví dụ số, ưu nhược điểm, cách thiết lập kế hoạch và các sai lầm thường gặp.",
   "en": "How DCA works through a numeric example, its pros and limits, how to set up a plan and common mistakes."
  },
  "blocks": [
   {
    "t": "dl",
    "href": "docs/Wistone-05-dca.pdf",
    "vi": "Tải cẩm nang PDF (1,1 MB)",
    "en": "Download the PDF (1.1 MB)"
   },
   {
    "t": "p",
    "only": "en",
    "en": "The PDF handbook is written in Vietnamese. The summary below is in English; the PDF itself has not been translated."
   },
   {
    "t": "h",
    "vi": "Bạn sẽ nhận được",
    "en": "What you get"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "Cơ chế DCA bằng ví dụ",
      "en": "DCA mechanics by example"
     },
     {
      "vi": "Ưu điểm và giới hạn",
      "en": "Strengths and limits"
     },
     {
      "vi": "Cách thiết lập kế hoạch",
      "en": "How to set up a plan"
     },
     {
      "vi": "Sai lầm thường gặp",
      "en": "Common mistakes"
     }
    ]
   },
   {
    "t": "h",
    "vi": "Ý chính của cẩm nang",
    "en": "The core ideas"
   },
   {
    "t": "p",
    "vi": "DCA (dollar-cost averaging) nghĩa là đầu tư một số tiền cố định theo chu kỳ đều đặn, bất kể giá lên hay xuống. Cùng một số tiền, giá thấp mua được nhiều đơn vị hơn, giá cao mua được ít hơn.",
    "en": "DCA (dollar-cost averaging) means investing a fixed amount at regular intervals regardless of whether prices rise or fall. With the same amount, a low price buys more units and a high price buys fewer."
   },
   {
    "t": "h",
    "vi": "Ví dụ bằng số",
    "en": "A numeric example"
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "Tháng",
      "en": "Month"
     },
     {
      "vi": "Giá giả định",
      "en": "Assumed price"
     },
     {
      "vi": "Đơn vị mua được (1 triệu đồng)",
      "en": "Units bought ($100)"
     }
    ],
    "rows": [
     [
      {
       "vi": "1",
       "en": "1"
      },
      {
       "vi": "10.000 đ",
       "en": "$10.00"
      },
      {
       "vi": "100",
       "en": "10"
      }
     ],
     [
      {
       "vi": "2",
       "en": "2"
      },
      {
       "vi": "8.000 đ",
       "en": "$8.00"
      },
      {
       "vi": "125",
       "en": "12.5"
      }
     ],
     [
      {
       "vi": "3",
       "en": "3"
      },
      {
       "vi": "12.500 đ",
       "en": "$12.50"
      },
      {
       "vi": "80",
       "en": "8"
      }
     ],
     [
      {
       "vi": "4",
       "en": "4"
      },
      {
       "vi": "10.500 đ",
       "en": "$10.50"
      },
      {
       "vi": "khoảng 95",
       "en": "about 9.5"
      }
     ]
    ]
   },
   {
    "t": "p",
    "vi": "Tổng 4 triệu đồng mua khoảng 400,2 đơn vị, giá vốn trung bình khoảng 9.994 đồng, thấp hơn giá trung bình cộng của bốn tháng (10.250 đồng). Đây là ví dụ giả định, không phải dự báo.",
    "en": "A total of $400 buys about 40.0 units, an average cost of about $9.99, below the simple average of the four prices ($10.25). This is a hypothetical example, not a forecast."
   },
   {
    "t": "h",
    "vi": "Ưu điểm và giới hạn",
    "en": "Strengths and limits"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "Giảm áp lực tâm lý: không phải quyết định \"đã đúng thời điểm chưa\".",
      "en": "Reduces psychological pressure: no need to decide whether the timing is right."
     },
     {
      "vi": "Xây thói quen: đầu tư thành việc định kỳ như trả hóa đơn, phù hợp thu nhập đều.",
      "en": "Builds a habit: investing becomes routine like paying a bill, and suits steady income."
     },
     {
      "vi": "<b>Không loại bỏ rủi ro:</b> nếu tài sản giảm dài hạn thì DCA vẫn lỗ, và nó không bảo đảm có lãi.",
      "en": "<b>Does not remove risk:</b> if the asset falls over the long run DCA still loses, and it guarantees no profit."
     }
    ]
   },
   {
    "t": "h",
    "vi": "Thiết lập kế hoạch DCA",
    "en": "Setting up a DCA plan"
   },
   {
    "t": "ol",
    "items": [
     {
      "vi": "Chọn tài sản bạn hiểu và tin tưởng dài hạn, thường là quỹ hoặc ETF đa dạng.",
      "en": "Choose an asset you understand and trust for the long term, usually a diversified fund or ETF."
     },
     {
      "vi": "Chọn số tiền và chu kỳ phù hợp ngân sách, ví dụ hằng tháng.",
      "en": "Pick an amount and cycle that fit your budget, for example monthly."
     },
     {
      "vi": "Tự động hóa để loại bỏ cảm xúc.",
      "en": "Automate it to remove emotion."
     },
     {
      "vi": "Rà soát mỗi quý hoặc mỗi năm, không phải mỗi ngày.",
      "en": "Review each quarter or year, not each day."
     }
    ]
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "Sai lầm",
      "en": "Mistake"
     },
     {
      "vi": "Hậu quả",
      "en": "Consequence"
     }
    ],
    "rows": [
     [
      {
       "vi": "Dừng góp khi thị trường giảm",
       "en": "Stopping when the market falls"
      },
      {
       "vi": "Bỏ lỡ giai đoạn mua giá thấp",
       "en": "Missing the low-price stretch"
      }
     ],
     [
      {
       "vi": "DCA vào tài sản không hiểu",
       "en": "DCA into something you do not understand"
      },
      {
       "vi": "Rủi ro mất vốn lớn",
       "en": "Risk of large capital loss"
      }
     ],
     [
      {
       "vi": "Phí giao dịch cao mỗi lần",
       "en": "High fee on every purchase"
      },
      {
       "vi": "Ăn mòn lợi nhuận",
       "en": "Erodes returns"
      }
     ]
    ]
   },
   {
    "t": "h",
    "vi": "Đọc tiếp trong thư viện",
    "en": "Keep reading in the library"
   },
   {
    "t": "p",
    "vi": "Xem thêm tài liệu 03 (dòng tiền định kỳ), 12 (quỹ chỉ số và ETF) và 32 (quỹ khẩn cấp: nên có trước khi DCA).",
    "en": "See also documents 03 (regular contributions), 12 (index funds and ETFs) and 32 (emergency fund: have one before you DCA)."
   },
   {
    "t": "note",
    "vi": "Cẩm nang chỉ nhằm mục đích giáo dục, không phải lời khuyên đầu tư. Các ví dụ và con số chỉ để minh họa; đầu tư có rủi ro, có thể mất một phần hoặc toàn bộ vốn.",
    "en": "The handbook is for education only and is not investment advice. Examples and figures are illustrative; investing involves risk, including the possible loss of some or all capital."
   }
  ],
  "take": [
   {
    "vi": "DCA giảm áp lực chọn thời điểm, không loại bỏ rủi ro.",
    "en": "DCA eases timing pressure; it does not remove risk."
   },
   {
    "vi": "Tự động hóa để loại bỏ cảm xúc.",
    "en": "Automate to remove emotion."
   },
   {
    "vi": "Có quỹ khẩn cấp trước khi bắt đầu.",
    "en": "Have an emergency fund before you start."
   }
  ]
 },
 {
  "id": "etf-camnang",
  "cat": "handbook",
  "num": "37",
  "read": 5,
  "upd": "30/11/2026",
  "fmt": {
   "vi": "Cẩm nang PDF · 7 trang",
   "en": "PDF handbook · 7 pages"
  },
  "title": {
   "vi": "ETF: sở hữu cả rổ tài sản trong một chứng chỉ",
   "en": "ETFs: owning a basket of assets in one fund"
  },
  "sum": {
   "vi": "ETF khác cổ phiếu riêng lẻ thế nào, các loại ETF phổ biến, 5 tiêu chí chọn quỹ và rủi ro cần biết.",
   "en": "How ETFs differ from single stocks, common ETF types, five criteria for choosing a fund and the risks to know."
  },
  "blocks": [
   {
    "t": "dl",
    "href": "docs/Wistone-06-etf.pdf",
    "vi": "Tải cẩm nang PDF (1,1 MB)",
    "en": "Download the PDF (1.1 MB)"
   },
   {
    "t": "p",
    "only": "en",
    "en": "The PDF handbook is written in Vietnamese. The summary below is in English; the PDF itself has not been translated."
   },
   {
    "t": "h",
    "vi": "Bạn sẽ nhận được",
    "en": "What you get"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "ETF là gì, khác gì cổ phiếu",
      "en": "What an ETF is and how it differs from a stock"
     },
     {
      "vi": "Các loại ETF phổ biến",
      "en": "Common ETF types"
     },
     {
      "vi": "5 tiêu chí chọn ETF",
      "en": "Five criteria for choosing an ETF"
     },
     {
      "vi": "Rủi ro cần biết",
      "en": "Risks to know"
     }
    ]
   },
   {
    "t": "h",
    "vi": "Ý chính của cẩm nang",
    "en": "The core ideas"
   },
   {
    "t": "p",
    "vi": "ETF là quỹ được giao dịch trên sàn như một cổ phiếu, thường mô phỏng một chỉ số hoặc một rổ tài sản. Khi chưa đủ thời gian phân tích từng doanh nghiệp, việc sở hữu cả rổ là một cách đơn giản để bắt đầu.",
    "en": "An ETF is a fund traded on an exchange like a stock, usually tracking an index or a basket of assets. When you lack the time to analyze each company, owning the basket is a simple way to start."
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "",
      "en": ""
     },
     {
      "vi": "Cổ phiếu riêng lẻ",
      "en": "Single stock"
     },
     {
      "vi": "ETF",
      "en": "ETF"
     }
    ],
    "rows": [
     [
      {
       "vi": "Sở hữu",
       "en": "You own"
      },
      {
       "vi": "1 công ty",
       "en": "One company"
      },
      {
       "vi": "Rổ nhiều tài sản",
       "en": "A basket of assets"
      }
     ],
     [
      {
       "vi": "Đa dạng hóa",
       "en": "Diversification"
      },
      {
       "vi": "Thấp",
       "en": "Low"
      },
      {
       "vi": "Cao hơn",
       "en": "Higher"
      }
     ],
     [
      {
       "vi": "Công sức phân tích",
       "en": "Research effort"
      },
      {
       "vi": "Nhiều",
       "en": "A lot"
      },
      {
       "vi": "Ít hơn",
       "en": "Less"
      }
     ],
     [
      {
       "vi": "Chi phí",
       "en": "Costs"
      },
      {
       "vi": "Phí giao dịch",
       "en": "Trading fee"
      },
      {
       "vi": "Phí giao dịch cộng tỷ lệ chi phí (expense ratio)",
       "en": "Trading fee plus expense ratio"
      }
     ]
    ]
   },
   {
    "t": "h",
    "vi": "Các loại ETF phổ biến",
    "en": "Common ETF types"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "<b>Index ETF:</b> mô phỏng chỉ số thị trường rộng.",
      "en": "<b>Index ETF:</b> tracks a broad market index."
     },
     {
      "vi": "<b>Bond ETF:</b> rổ trái phiếu.",
      "en": "<b>Bond ETF:</b> a basket of bonds."
     },
     {
      "vi": "<b>Sector ETF:</b> tập trung một ngành.",
      "en": "<b>Sector ETF:</b> concentrates on one industry."
     },
     {
      "vi": "<b>Leveraged ETF:</b> dùng đòn bẩy, rủi ro rất cao, không dành cho người mới.",
      "en": "<b>Leveraged ETF:</b> uses leverage, very high risk, not for beginners."
     }
    ]
   },
   {
    "t": "h",
    "vi": "5 tiêu chí chọn ETF",
    "en": "Five criteria for choosing an ETF"
   },
   {
    "t": "ol",
    "items": [
     {
      "vi": "<b>Expense Ratio thấp:</b> phí quản lý hằng năm.",
      "en": "<b>Low expense ratio:</b> the annual management fee."
     },
     {
      "vi": "<b>Quy mô và thanh khoản:</b> quỹ lớn, giao dịch nhiều thường dễ mua bán.",
      "en": "<b>Size and liquidity:</b> large, heavily traded funds are usually easier to buy and sell."
     },
     {
      "vi": "<b>Tracking Error nhỏ:</b> bám sát chỉ số tham chiếu.",
      "en": "<b>Small tracking error:</b> follows the reference index closely."
     },
     {
      "vi": "<b>Hiểu chỉ số mô phỏng:</b> đọc bản cáo bạch (prospectus).",
      "en": "<b>Understand the index:</b> read the prospectus."
     },
     {
      "vi": "<b>Đơn vị phát hành uy tín:</b> kiểm tra giấy phép.",
      "en": "<b>Reputable issuer:</b> check their license."
     }
    ]
   },
   {
    "t": "note",
    "vi": "Rủi ro: ETF vẫn giảm giá khi thị trường giảm; ETF nước ngoài có rủi ro tỷ giá; Leveraged và Inverse ETF có thể mất giá nhanh khi nắm giữ lâu.",
    "en": "Risks: ETFs still fall when markets fall; foreign ETFs carry currency risk; leveraged and inverse ETFs can lose value quickly if held for long."
   },
   {
    "t": "p",
    "vi": "Ví dụ minh họa trong cẩm nang: một danh mục chỉ gồm 3 ETF (60% cổ phiếu toàn cầu, 30% trái phiếu, 10% chủ đề hoặc khu vực). Đây là cách kết hợp để minh họa, không phải khuyến nghị.",
    "en": "Illustration from the handbook: a portfolio of just three ETFs (60% global stocks, 30% bonds, 10% thematic or regional). It shows how to combine funds and is not a recommendation."
   },
   {
    "t": "h",
    "vi": "Đọc tiếp trong thư viện",
    "en": "Keep reading in the library"
   },
   {
    "t": "p",
    "vi": "Xem thêm tài liệu 12 (quỹ chỉ số và ETF) và 36 (DCA).",
    "en": "See also documents 12 (index funds and ETFs) and 36 (DCA)."
   },
   {
    "t": "note",
    "vi": "Cẩm nang chỉ nhằm mục đích giáo dục, không phải lời khuyên đầu tư. Các ví dụ và con số chỉ để minh họa; đầu tư có rủi ro, có thể mất một phần hoặc toàn bộ vốn.",
    "en": "The handbook is for education only and is not investment advice. Examples and figures are illustrative; investing involves risk, including the possible loss of some or all capital."
   }
  ],
  "take": [
   {
    "vi": "Hiểu chỉ số quỹ mô phỏng và đọc bản cáo bạch.",
    "en": "Understand the index a fund tracks and read the prospectus."
   },
   {
    "vi": "So sánh expense ratio và quy mô quỹ.",
    "en": "Compare expense ratio and fund size."
   },
   {
    "vi": "Leveraged ETF không dành cho người mới.",
    "en": "Leveraged ETFs are not for beginners."
   }
  ]
 },
 {
  "id": "quan-tri-rui-ro-camnang",
  "cat": "handbook",
  "num": "38",
  "read": 5,
  "upd": "30/11/2026",
  "fmt": {
   "vi": "Cẩm nang PDF · 7 trang",
   "en": "PDF handbook · 7 pages"
  },
  "title": {
   "vi": "Quản trị rủi ro: Position Sizing, Stop Loss và Risk/Reward",
   "en": "Risk management: position sizing, stop loss and risk/reward"
  },
  "sum": {
   "vi": "Toán học của thua lỗ, công thức tính khối lượng lệnh, Stop Loss và Risk/Reward bằng ví dụ dễ hiểu.",
   "en": "The math of losses, a position-size formula, stop loss and risk/reward, with easy examples."
  },
  "blocks": [
   {
    "t": "dl",
    "href": "docs/Wistone-07-quan-tri-rui-ro.pdf",
    "vi": "Tải cẩm nang PDF (1,0 MB)",
    "en": "Download the PDF (1.0 MB)"
   },
   {
    "t": "p",
    "only": "en",
    "en": "The PDF handbook is written in Vietnamese. The summary below is in English; the PDF itself has not been translated."
   },
   {
    "t": "h",
    "vi": "Bạn sẽ nhận được",
    "en": "What you get"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "Toán học của thua lỗ",
      "en": "The math of losses"
     },
     {
      "vi": "Công thức Position Sizing",
      "en": "The position-sizing formula"
     },
     {
      "vi": "Stop Loss và Risk/Reward",
      "en": "Stop loss and risk/reward"
     },
     {
      "vi": "Checklist trước mỗi lệnh",
      "en": "A pre-trade checklist"
     }
    ]
   },
   {
    "t": "h",
    "vi": "Ý chính của cẩm nang",
    "en": "The core ideas"
   },
   {
    "t": "p",
    "vi": "Câu hỏi đầu tiên không phải \"có thể lãi bao nhiêu\" mà là \"nếu sai, tôi mất bao nhiêu\". Một khoản lỗ lớn có thể xóa sạch nhiều khoản lãi nhỏ, vì vậy quản trị rủi ro luôn đi trước tìm kiếm lợi nhuận.",
    "en": "The first question is not “how much can I make” but “if I am wrong, how much do I lose”. One large loss can wipe out many small gains, so risk management comes before chasing returns."
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "Mức lỗ",
      "en": "Loss"
     },
     {
      "vi": "Cần lãi để hòa vốn",
      "en": "Gain needed to break even"
     }
    ],
    "rows": [
     [
      {
       "vi": "10%",
       "en": "10%"
      },
      {
       "vi": "khoảng 11%",
       "en": "about 11%"
      }
     ],
     [
      {
       "vi": "25%",
       "en": "25%"
      },
      {
       "vi": "khoảng 33%",
       "en": "about 33%"
      }
     ],
     [
      {
       "vi": "50%",
       "en": "50%"
      },
      {
       "vi": "100%",
       "en": "100%"
      }
     ],
     [
      {
       "vi": "75%",
       "en": "75%"
      },
      {
       "vi": "300%",
       "en": "300%"
      }
     ]
    ]
   },
   {
    "t": "p",
    "vi": "Đây là phép tính số học: lỗ X% thì cần lãi X chia (100 trừ X) để về hòa.",
    "en": "This is plain arithmetic: after losing X%, you need a gain of X divided by (100 minus X) to get back to even."
   },
   {
    "t": "h",
    "vi": "Position Sizing",
    "en": "Position sizing"
   },
   {
    "t": "p",
    "vi": "Quyết định mua bao nhiêu dựa trên số tiền bạn chấp nhận mất nếu sai, không dựa trên cảm giác. Công thức: khối lượng bằng (vốn nhân phần trăm rủi ro mỗi lệnh) chia (giá mua trừ giá Stop Loss).",
    "en": "Decide how much to buy from the amount you accept losing if wrong, not from feeling. Formula: size equals (capital times risk percent per trade) divided by (entry price minus stop-loss price)."
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "Ví dụ minh họa",
      "en": "Illustrative example"
     },
     {
      "vi": "Giá trị",
      "en": "Value"
     }
    ],
    "rows": [
     [
      {
       "vi": "Vốn",
       "en": "Capital"
      },
      {
       "vi": "100.000.000 đồng",
       "en": "$10,000"
      }
     ],
     [
      {
       "vi": "Rủi ro mỗi lệnh",
       "en": "Risk per trade"
      },
      {
       "vi": "1%, tức 1.000.000 đồng",
       "en": "1%, or $100"
      }
     ],
     [
      {
       "vi": "Giá mua / Stop Loss",
       "en": "Entry / stop loss"
      },
      {
       "vi": "50.000 / 47.500 đồng (rủi ro 2.500 đồng mỗi cổ phiếu)",
       "en": "$50 / $47.50 ($2.50 risk per share)"
      }
     ],
     [
      {
       "vi": "Khối lượng tối đa",
       "en": "Maximum size"
      },
      {
       "vi": "400 cổ phiếu",
       "en": "40 shares"
      }
     ]
    ]
   },
   {
    "t": "h",
    "vi": "Stop Loss và Risk/Reward",
    "en": "Stop loss and risk/reward"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "<b>Stop Loss:</b> mức giá bạn xác nhận mình sai và thoát, đặt trước khi vào lệnh.",
      "en": "<b>Stop loss:</b> the price at which you accept you are wrong and exit, set before entering."
     },
     {
      "vi": "<b>Risk/Reward:</b> so sánh phần có thể mất với phần kỳ vọng; rủi ro 1, kỳ vọng 2 là tỷ lệ 1:2.",
      "en": "<b>Risk/reward:</b> compares what you could lose with what you hope to gain; risking 1 to gain 2 is 1:2."
     },
     {
      "vi": "Không dời Stop Loss xa hơn khi giá đi ngược, và không dồn toàn bộ vốn vào một vị thế (All-in).",
      "en": "Do not move the stop further away when price goes against you, and do not put all your capital into one position (all-in)."
     }
    ]
   },
   {
    "t": "h",
    "vi": "Checklist trước mỗi lệnh",
    "en": "Pre-trade checklist"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "Biết rõ lý do vào lệnh",
      "en": "You know exactly why you are entering"
     },
     {
      "vi": "Đã xác định Stop Loss",
      "en": "A stop loss is set"
     },
     {
      "vi": "Đã tính khối lượng theo công thức",
      "en": "Size is calculated from the formula"
     },
     {
      "vi": "Risk/Reward hợp lý",
      "en": "Risk/reward is reasonable"
     },
     {
      "vi": "Chấp nhận được nếu mất phần rủi ro",
      "en": "You can accept losing the risked amount"
     }
    ]
   },
   {
    "t": "h",
    "vi": "Đọc tiếp trong thư viện",
    "en": "Keep reading in the library"
   },
   {
    "t": "p",
    "vi": "Xem thêm tài liệu 04 (rủi ro và mức sụt giảm), 01 (quy tắc cốt lõi) và 31 (lệnh và phí).",
    "en": "See also documents 04 (risk and drawdowns), 01 (core rules) and 31 (orders and fees)."
   },
   {
    "t": "note",
    "vi": "Cẩm nang chỉ nhằm mục đích giáo dục, không phải lời khuyên đầu tư. Các ví dụ và con số chỉ để minh họa; đầu tư có rủi ro, có thể mất một phần hoặc toàn bộ vốn.",
    "en": "The handbook is for education only and is not investment advice. Examples and figures are illustrative; investing involves risk, including the possible loss of some or all capital."
   }
  ],
  "take": [
   {
    "vi": "Lỗ càng sâu, mức lãi cần để hòa càng tăng nhanh.",
    "en": "The deeper the loss, the faster the gain needed to recover grows."
   },
   {
    "vi": "Tính khối lượng từ số tiền chấp nhận mất, không từ cảm giác.",
    "en": "Size positions from the amount you accept losing, not from feeling."
   },
   {
    "vi": "Đặt Stop Loss trước khi vào lệnh.",
    "en": "Set the stop loss before you enter."
   }
  ]
 },
 {
  "id": "tam-ly-camnang",
  "cat": "handbook",
  "num": "39",
  "read": 5,
  "upd": "30/11/2026",
  "fmt": {
   "vi": "Cẩm nang PDF · 7 trang",
   "en": "PDF handbook · 7 pages"
  },
  "title": {
   "vi": "Tâm lý đầu tư: 6 thiên kiến và hệ thống tự kiểm soát",
   "en": "Investor psychology: six biases and a self-control system"
  },
  "sum": {
   "vi": "Gọi tên 6 thiên kiến phổ biến, dấu hiệu nhận biết nhanh và 5 thói quen giúp kiểm soát cảm xúc.",
   "en": "Name six common biases, spot them fast and use five habits to keep emotion in check."
  },
  "blocks": [
   {
    "t": "dl",
    "href": "docs/Wistone-08-tam-ly-dau-tu.pdf",
    "vi": "Tải cẩm nang PDF (1,1 MB)",
    "en": "Download the PDF (1.1 MB)"
   },
   {
    "t": "p",
    "only": "en",
    "en": "The PDF handbook is written in Vietnamese. The summary below is in English; the PDF itself has not been translated."
   },
   {
    "t": "h",
    "vi": "Bạn sẽ nhận được",
    "en": "What you get"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "6 thiên kiến phổ biến",
      "en": "Six common biases"
     },
     {
      "vi": "Dấu hiệu nhận biết",
      "en": "Warning signs"
     },
     {
      "vi": "Hệ thống tự kiểm soát",
      "en": "A self-control system"
     },
     {
      "vi": "Nhật ký đầu tư mẫu",
      "en": "A sample investing journal"
     }
    ]
   },
   {
    "t": "h",
    "vi": "Ý chính của cẩm nang",
    "en": "The core ideas"
   },
   {
    "t": "p",
    "vi": "Thị trường kiểm tra kiến thức của bạn một lần, nhưng kiểm tra cảm xúc của bạn mỗi ngày. Nhiều sai lầm đầu tư không đến từ thiếu thông tin mà từ cách bộ não phản ứng với tiền, nỗi sợ và đám đông. Các khái niệm dưới đây lấy từ tài chính hành vi (behavioral finance).",
    "en": "The market tests your knowledge once but tests your emotions every day. Many investing mistakes come not from missing information but from how the brain reacts to money, fear and crowds. The concepts below come from behavioral finance."
   },
   {
    "t": "h",
    "vi": "6 thiên kiến phổ biến",
    "en": "Six common biases"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "<b>FOMO:</b> sợ bỏ lỡ, mua đuổi khi giá đã tăng mạnh.",
      "en": "<b>FOMO:</b> fear of missing out, chasing after a big rise."
     },
     {
      "vi": "<b>Loss Aversion:</b> nỗi đau mất tiền lớn hơn niềm vui được tiền, dẫn tới giữ lệnh lỗ quá lâu.",
      "en": "<b>Loss aversion:</b> the pain of losing outweighs the joy of gaining, leading to holding losers too long."
     },
     {
      "vi": "<b>Overconfidence:</b> đánh giá quá cao khả năng của mình.",
      "en": "<b>Overconfidence:</b> overrating your own ability."
     },
     {
      "vi": "<b>Confirmation Bias:</b> chỉ tìm thông tin ủng hộ quan điểm sẵn có.",
      "en": "<b>Confirmation bias:</b> seeking only information that supports your existing view."
     },
     {
      "vi": "<b>Anchoring:</b> bám vào một mức giá cũ làm mốc.",
      "en": "<b>Anchoring:</b> clinging to an old price as a reference."
     },
     {
      "vi": "<b>Herd Behavior:</b> làm theo đám đông.",
      "en": "<b>Herd behavior:</b> following the crowd."
     }
    ]
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "Câu bạn tự nói",
      "en": "What you tell yourself"
     },
     {
      "vi": "Thiên kiến",
      "en": "Bias"
     }
    ],
    "rows": [
     [
      {
       "vi": "\"Mọi người đều đang mua\"",
       "en": "“Everyone is buying”"
      },
      {
       "vi": "FOMO / Herd",
       "en": "FOMO / herd"
      }
     ],
     [
      {
       "vi": "\"Chờ về giá mua rồi bán\"",
       "en": "“I'll sell when it gets back to my price”"
      },
      {
       "vi": "Loss Aversion",
       "en": "Loss aversion"
      }
     ],
     [
      {
       "vi": "\"Tôi chắc chắn đúng\"",
       "en": "“I'm sure I'm right”"
      },
      {
       "vi": "Overconfidence",
       "en": "Overconfidence"
      }
     ],
     [
      {
       "vi": "\"Tin này xác nhận tôi đúng\"",
       "en": "“This news proves I'm right”"
      },
      {
       "vi": "Confirmation Bias",
       "en": "Confirmation bias"
      }
     ]
    ]
   },
   {
    "t": "h",
    "vi": "Hệ thống tự kiểm soát",
    "en": "A self-control system"
   },
   {
    "t": "ol",
    "items": [
     {
      "vi": "<b>Viết kế hoạch trước khi mua:</b> lý do, mức Stop Loss, mục tiêu.",
      "en": "<b>Write the plan before buying:</b> reason, stop loss, target."
     },
     {
      "vi": "<b>Quy tắc 24 giờ:</b> chờ một ngày với mọi quyết định do cảm xúc.",
      "en": "<b>The 24-hour rule:</b> wait a day on any emotional decision."
     },
     {
      "vi": "<b>Giảm tần suất xem giá:</b> ít nhìn hơn, ít phản ứng hơn.",
      "en": "<b>Check prices less often:</b> look less, react less."
     },
     {
      "vi": "<b>Tìm ý kiến phản biện:</b> hỏi \"điều gì khiến mình sai?\".",
      "en": "<b>Seek counter-arguments:</b> ask “what would prove me wrong?”."
     },
     {
      "vi": "<b>Ghi nhật ký đầu tư:</b> xem lại để thấy khuôn mẫu sai lặp lại.",
      "en": "<b>Keep an investing journal:</b> review it to spot repeating mistakes."
     }
    ]
   },
   {
    "t": "note",
    "vi": "Nhật ký mẫu gồm: ngày, tài sản, lý do, cảm xúc lúc quyết định (thang 1 đến 10), kết quả và bài học.",
    "en": "A sample journal row: date, asset, reason, emotion when deciding (scale 1 to 10), outcome and lesson."
   },
   {
    "t": "h",
    "vi": "Đọc tiếp trong thư viện",
    "en": "Keep reading in the library"
   },
   {
    "t": "p",
    "vi": "Xem thêm tài liệu 13 (tâm lý đầu tư), 04 (rủi ro và sụt giảm) và 05 (khi khủng hoảng).",
    "en": "See also documents 13 (investor psychology), 04 (risk and drawdowns) and 05 (during a crisis)."
   },
   {
    "t": "note",
    "vi": "Cẩm nang chỉ nhằm mục đích giáo dục, không phải lời khuyên đầu tư. Các ví dụ và con số chỉ để minh họa; đầu tư có rủi ro, có thể mất một phần hoặc toàn bộ vốn.",
    "en": "The handbook is for education only and is not investment advice. Examples and figures are illustrative; investing involves risk, including the possible loss of some or all capital."
   }
  ],
  "take": [
   {
    "vi": "Gọi tên thiên kiến giúp bạn thấy nó đang tác động.",
    "en": "Naming a bias helps you notice it at work."
   },
   {
    "vi": "Quy tắc 24 giờ cho mọi quyết định cảm xúc.",
    "en": "Apply a 24-hour rule to emotional decisions."
   },
   {
    "vi": "Nhật ký đầu tư phơi bày khuôn mẫu sai lặp lại.",
    "en": "A journal exposes repeated mistakes."
   }
  ]
 },
 {
  "id": "nhan-dien-lua-dao-camnang",
  "cat": "handbook",
  "num": "40",
  "read": 5,
  "upd": "30/11/2026",
  "fmt": {
   "vi": "Cẩm nang PDF · 7 trang",
   "en": "PDF handbook · 7 pages"
  },
  "title": {
   "vi": "Nhận diện lừa đảo tài chính: 7 dấu hiệu và quy trình kiểm chứng",
   "en": "Spotting financial scams: seven warning signs and a verification routine"
  },
  "sum": {
   "vi": "Lời hứa lợi nhuận so với thực tế, 7 dấu hiệu cảnh báo, quy trình kiểm chứng 5 bước và việc cần làm nếu đã bị lừa.",
   "en": "Promises versus reality, seven warning signs, a five-step verification routine and what to do if you were scammed."
  },
  "blocks": [
   {
    "t": "dl",
    "href": "docs/Wistone-09-nhan-dien-lua-dao.pdf",
    "vi": "Tải cẩm nang PDF (1,1 MB)",
    "en": "Download the PDF (1.1 MB)"
   },
   {
    "t": "p",
    "only": "en",
    "en": "The PDF handbook is written in Vietnamese. The summary below is in English; the PDF itself has not been translated."
   },
   {
    "t": "h",
    "vi": "Bạn sẽ nhận được",
    "en": "What you get"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "7 dấu hiệu cảnh báo",
      "en": "Seven warning signs"
     },
     {
      "vi": "Các kịch bản lừa đảo phổ biến",
      "en": "Common scam scripts"
     },
     {
      "vi": "Quy trình kiểm chứng 5 bước",
      "en": "A five-step verification routine"
     },
     {
      "vi": "Việc cần làm nếu bị lừa",
      "en": "What to do if you were scammed"
     }
    ]
   },
   {
    "t": "h",
    "vi": "Ý chính của cẩm nang",
    "en": "The core ideas"
   },
   {
    "t": "p",
    "vi": "Lừa đảo tài chính ngày càng tinh vi: website giả, nhóm tín hiệu, người lạ làm quen, ứng dụng đầu tư không phép. Khi một lời mời hứa hẹn lợi nhuận cao, chắc chắn và nhanh chóng, đó là lúc cần dừng lại và kiểm chứng. Nguyên tắc chung: lợi nhuận cao luôn đi kèm rủi ro cao.",
    "en": "Financial scams are increasingly sophisticated: fake websites, signal groups, strangers striking up conversations, unlicensed investment apps. When an offer promises high, certain and fast returns, stop and verify. The general principle: high returns always come with high risk."
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "Lời mời nói",
      "en": "The pitch"
     },
     {
      "vi": "Thực tế cần hiểu",
      "en": "The reality"
     }
    ],
    "rows": [
     [
      {
       "vi": "\"Lãi cố định mỗi ngày\"",
       "en": "“Fixed profit every day”"
      },
      {
       "vi": "Không đầu tư thật nào bảo đảm điều này",
       "en": "No real investment guarantees this"
      }
     ],
     [
      {
       "vi": "\"Không rủi ro\"",
       "en": "“No risk”"
      },
      {
       "vi": "Mọi khoản đầu tư đều có rủi ro",
       "en": "Every investment carries risk"
      }
     ],
     [
      {
       "vi": "\"Chỉ hôm nay\"",
       "en": "“Today only”"
      },
      {
       "vi": "Tạo áp lực để bạn không kịp suy nghĩ",
       "en": "Pressure meant to stop you thinking"
      }
     ]
    ]
   },
   {
    "t": "h",
    "vi": "7 dấu hiệu cảnh báo",
    "en": "Seven warning signs"
   },
   {
    "t": "ol",
    "items": [
     {
      "vi": "Hứa lợi nhuận cao, cố định.",
      "en": "Promises high, fixed returns."
     },
     {
      "vi": "Thúc giục chuyển tiền gấp.",
      "en": "Urges you to send money quickly."
     },
     {
      "vi": "Người lạ chủ động nhắn tin làm quen.",
      "en": "A stranger reaches out to befriend you."
     },
     {
      "vi": "Thưởng khi mời thêm người, dấu hiệu mô hình đa cấp hoặc Ponzi.",
      "en": "Rewards for recruiting others, a sign of pyramid or Ponzi schemes."
     },
     {
      "vi": "Không rõ pháp nhân, giấy phép.",
      "en": "Unclear legal entity or license."
     },
     {
      "vi": "Nạp dễ, rút khó, đòi thêm phí để rút tiền.",
      "en": "Deposits are easy, withdrawals hard, with extra fees demanded."
     },
     {
      "vi": "Yêu cầu mã OTP, mật khẩu.",
      "en": "Asks for OTP codes or passwords."
     }
    ]
   },
   {
    "t": "h",
    "vi": "Quy trình kiểm chứng 5 bước",
    "en": "Five-step verification"
   },
   {
    "t": "ol",
    "items": [
     {
      "vi": "Tự tra giấy phép trên trang của cơ quan quản lý, không dùng đường dẫn người mời gửi.",
      "en": "Look up the license yourself on the regulator's site, never through a link the inviter sent."
     },
     {
      "vi": "Tìm tên pháp nhân và địa chỉ thật.",
      "en": "Find the real legal entity and address."
     },
     {
      "vi": "Tìm cảnh báo trên báo chí chính thống và cơ quan chức năng.",
      "en": "Search for warnings in mainstream press and from authorities."
     },
     {
      "vi": "Hỏi người am hiểu độc lập, không liên quan.",
      "en": "Ask an independent, unrelated expert."
     },
     {
      "vi": "Đừng nạp thêm tiền để \"thử\".",
      "en": "Do not deposit more money “to test it”."
     }
    ]
   },
   {
    "t": "note",
    "vi": "Nếu đã bị lừa: dừng chuyển tiền ngay, lưu bằng chứng (tin nhắn, giao dịch), liên hệ ngân hàng và trình báo cơ quan chức năng.",
    "en": "If you were scammed: stop sending money immediately, keep evidence (messages, transactions), contact your bank and report it to the authorities."
   },
   {
    "t": "p",
    "only": "en",
    "en": "In the US, you can report fraud to the Federal Trade Commission at ReportFraud.ftc.gov, and securities fraud to the SEC. Check your local authority if you live elsewhere."
   },
   {
    "t": "h",
    "vi": "Đọc tiếp trong thư viện",
    "en": "Keep reading in the library"
   },
   {
    "t": "p",
    "vi": "Xem thêm tài liệu 14 (nhận diện lừa đảo) và 15 (an toàn tài sản số).",
    "en": "See also documents 14 (spotting scams) and 15 (digital asset safety)."
   },
   {
    "t": "note",
    "vi": "Cẩm nang chỉ nhằm mục đích giáo dục, không phải lời khuyên đầu tư. Các ví dụ và con số chỉ để minh họa; đầu tư có rủi ro, có thể mất một phần hoặc toàn bộ vốn.",
    "en": "The handbook is for education only and is not investment advice. Examples and figures are illustrative; investing involves risk, including the possible loss of some or all capital."
   }
  ],
  "take": [
   {
    "vi": "Lợi nhuận cao, chắc chắn và nhanh là dấu hiệu cần dừng lại.",
    "en": "High, certain and fast returns are a signal to stop."
   },
   {
    "vi": "Tự tra giấy phép, đừng dùng đường dẫn người lạ gửi.",
    "en": "Check licenses yourself, never via a stranger's link."
   },
   {
    "vi": "Không bao giờ chia sẻ OTP hoặc mật khẩu.",
    "en": "Never share OTP codes or passwords."
   }
  ]
 },
 {
  "id": "da-dang-hoa-camnang",
  "cat": "handbook",
  "num": "41",
  "read": 5,
  "upd": "30/11/2026",
  "fmt": {
   "vi": "Cẩm nang PDF · 7 trang",
   "en": "PDF handbook · 7 pages"
  },
  "title": {
   "vi": "Đa dạng hóa: Asset Allocation và Rebalancing",
   "en": "Diversification: asset allocation and rebalancing"
  },
  "sum": {
   "vi": "4 lớp đa dạng hóa, phân bổ theo thời gian đầu tư, cách cân bằng lại danh mục và sai lầm \"đa dạng giả\".",
   "en": "Four layers of diversification, allocation by time horizon, how to rebalance and the “fake diversification” trap."
  },
  "blocks": [
   {
    "t": "dl",
    "href": "docs/Wistone-10-da-dang-hoa.pdf",
    "vi": "Tải cẩm nang PDF (1,1 MB)",
    "en": "Download the PDF (1.1 MB)"
   },
   {
    "t": "p",
    "only": "en",
    "en": "The PDF handbook is written in Vietnamese. The summary below is in English; the PDF itself has not been translated."
   },
   {
    "t": "h",
    "vi": "Bạn sẽ nhận được",
    "en": "What you get"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "4 lớp đa dạng hóa",
      "en": "Four layers of diversification"
     },
     {
      "vi": "Asset Allocation theo mục tiêu",
      "en": "Asset allocation by goal"
     },
     {
      "vi": "Cách Rebalancing",
      "en": "How to rebalance"
     },
     {
      "vi": "Sai lầm \"đa dạng giả\"",
      "en": "The “fake diversification” mistake"
     }
    ]
   },
   {
    "t": "h",
    "vi": "Ý chính của cẩm nang",
    "en": "The core ideas"
   },
   {
    "t": "p",
    "vi": "Không ai biết trước tài sản nào sẽ tốt nhất trong năm tới. Đa dạng hóa là cách khiêm tốn trước sự bất định đó: nó không giúp bạn thắng lớn nhất mà giúp bạn ở lại thị trường đủ lâu.",
    "en": "Nobody knows in advance which asset will do best next year. Diversification is a humble response to that uncertainty: it will not make you the biggest winner but helps you stay in the market long enough."
   },
   {
    "t": "h",
    "vi": "4 lớp đa dạng hóa",
    "en": "Four layers of diversification"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "<b>Loại tài sản:</b> cổ phiếu, trái phiếu, tiền mặt, tài sản khác.",
      "en": "<b>Asset type:</b> stocks, bonds, cash, other assets."
     },
     {
      "vi": "<b>Địa lý:</b> nhiều quốc gia, khu vực.",
      "en": "<b>Geography:</b> several countries and regions."
     },
     {
      "vi": "<b>Ngành:</b> không tập trung một lĩnh vực.",
      "en": "<b>Sector:</b> do not concentrate in one field."
     },
     {
      "vi": "<b>Thời gian:</b> giải ngân dần, không một lần.",
      "en": "<b>Time:</b> invest gradually, not all at once."
     }
    ]
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "Thời gian đầu tư",
      "en": "Investment horizon"
     },
     {
      "vi": "Xu hướng phân bổ (tham khảo)",
      "en": "Allocation tendency (reference)"
     }
    ],
    "rows": [
     [
      {
       "vi": "Dưới 3 năm",
       "en": "Under 3 years"
      },
      {
       "vi": "Ưu tiên an toàn, thanh khoản",
       "en": "Favor safety and liquidity"
      }
     ],
     [
      {
       "vi": "3 đến 10 năm",
       "en": "3 to 10 years"
      },
      {
       "vi": "Cân bằng tăng trưởng và ổn định",
       "en": "Balance growth and stability"
      }
     ],
     [
      {
       "vi": "Trên 10 năm",
       "en": "Over 10 years"
      },
      {
       "vi": "Có thể chấp nhận biến động nhiều hơn",
       "en": "Can accept more volatility"
      }
     ]
    ]
   },
   {
    "t": "p",
    "vi": "Ví dụ minh họa trong cẩm nang: 45% cổ phiếu toàn cầu, 25% cổ phiếu trong nước, 20% trái phiếu, 10% tiền mặt. Đây không phải khuyến nghị; tỷ lệ phù hợp tùy mục tiêu, thời gian và khẩu vị rủi ro.",
    "en": "Illustration from the handbook: 45% global stocks, 25% domestic stocks, 20% bonds, 10% cash. It is not a recommendation; the right mix depends on goals, horizon and risk appetite."
   },
   {
    "t": "h",
    "vi": "Rebalancing",
    "en": "Rebalancing"
   },
   {
    "t": "p",
    "vi": "Theo thời gian tỷ lệ bị lệch; rebalancing là đưa danh mục về tỷ lệ mục tiêu.",
    "en": "Over time the weights drift; rebalancing returns the portfolio to its target mix."
   },
   {
    "t": "ol",
    "items": [
     {
      "vi": "Đặt tỷ lệ mục tiêu và ngưỡng lệch cho phép.",
      "en": "Set target weights and an allowed drift."
     },
     {
      "vi": "Kiểm tra định kỳ mỗi 6 đến 12 tháng.",
      "en": "Check every 6 to 12 months."
     },
     {
      "vi": "Điều chỉnh bằng tiền góp mới hoặc bán phần vượt.",
      "en": "Adjust with new contributions or by selling the excess."
     },
     {
      "vi": "Lưu ý chi phí giao dịch và thuế.",
      "en": "Mind trading costs and taxes."
     }
    ]
   },
   {
    "t": "note",
    "vi": "Đa dạng giả: mua 10 cổ phiếu cùng một ngành, hay 5 quỹ cùng mô phỏng một chỉ số, không phải đa dạng hóa thật.",
    "en": "Fake diversification: ten stocks in one sector, or five funds tracking the same index, is not real diversification."
   },
   {
    "t": "h",
    "vi": "Đọc tiếp trong thư viện",
    "en": "Keep reading in the library"
   },
   {
    "t": "p",
    "vi": "Xem thêm tài liệu 02 (phân bổ vốn), 24 (đa dạng hóa và vụ Enron) và 37 (ETF).",
    "en": "See also documents 02 (capital allocation), 24 (diversification and Enron) and 37 (ETFs)."
   },
   {
    "t": "note",
    "vi": "Cẩm nang chỉ nhằm mục đích giáo dục, không phải lời khuyên đầu tư. Các ví dụ và con số chỉ để minh họa; đầu tư có rủi ro, có thể mất một phần hoặc toàn bộ vốn.",
    "en": "The handbook is for education only and is not investment advice. Examples and figures are illustrative; investing involves risk, including the possible loss of some or all capital."
   }
  ],
  "take": [
   {
    "vi": "Đa dạng hóa giúp ở lại thị trường, không giúp thắng lớn nhất.",
    "en": "Diversification keeps you in the market; it does not make you win the most."
   },
   {
    "vi": "Rebalancing mỗi 6 đến 12 tháng.",
    "en": "Rebalance every 6 to 12 months."
   },
   {
    "vi": "Cẩn thận \"đa dạng giả\".",
    "en": "Beware of fake diversification."
   }
  ]
 },
 {
  "id": "dau-tu-toan-cau",
  "cat": "handbook",
  "num": "42",
  "read": 5,
  "upd": "30/11/2026",
  "fmt": {
   "vi": "Cẩm nang PDF · 7 trang",
   "en": "PDF handbook · 7 pages"
  },
  "title": {
   "vi": "Cẩm nang khởi đầu đầu tư toàn cầu",
   "en": "Starter handbook for global investing"
  },
  "sum": {
   "vi": "Vì sao nhìn ra thế giới, 5 nguyên tắc trước khi bắt đầu, 5 điều cần kiểm tra khi chọn nền tảng và checklist hành động.",
   "en": "Why look beyond one market, five principles before you start, five things to check when choosing a platform and an action checklist."
  },
  "blocks": [
   {
    "t": "dl",
    "href": "docs/Wistone-Cam-nang-dau-tu.pdf",
    "vi": "Tải cẩm nang PDF (1,1 MB)",
    "en": "Download the PDF (1.1 MB)"
   },
   {
    "t": "p",
    "only": "en",
    "en": "The PDF handbook is written in Vietnamese. The summary below is in English; the PDF itself has not been translated."
   },
   {
    "t": "h",
    "vi": "Bạn sẽ nhận được",
    "en": "What you get"
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "Khung tư duy đầu tư toàn cầu",
      "en": "A global-investing mindset"
     },
     {
      "vi": "5 nguyên tắc trước khi bắt đầu",
      "en": "Five principles before you start"
     },
     {
      "vi": "Bộ tiêu chí chọn nền tảng an toàn",
      "en": "Criteria for choosing a safe platform"
     },
     {
      "vi": "Checklist hành động từng bước",
      "en": "A step-by-step checklist"
     }
    ]
   },
   {
    "t": "h",
    "vi": "Ý chính của cẩm nang",
    "en": "The core ideas"
   },
   {
    "t": "p",
    "vi": "Cẩm nang này không hứa hẹn lợi nhuận nhanh. Nó giúp bạn trả lời những câu hỏi quan trọng trước khi bước ra thị trường Mỹ và quốc tế. Đặt toàn bộ tài sản vào một thị trường nghĩa là toàn bộ rủi ro cũng phụ thuộc vào một nền kinh tế duy nhất.",
    "en": "This handbook does not promise quick profits. It helps you answer the important questions before stepping into US and international markets. Putting all your assets in a single market means all your risk depends on one economy."
   },
   {
    "t": "ul",
    "items": [
     {
      "vi": "<b>Đa dạng hóa:</b> phân bổ vốn qua nhiều quốc gia, ngành và loại tài sản.",
      "en": "<b>Diversification:</b> spread capital across countries, sectors and asset types."
     },
     {
      "vi": "<b>Tiếp cận doanh nghiệp toàn cầu</b> mà sản phẩm của họ bạn dùng hằng ngày.",
      "en": "<b>Access to global companies</b> whose products you use every day."
     },
     {
      "vi": "<b>ETF:</b> một chứng chỉ quỹ có thể đại diện cho cả rổ hàng trăm cổ phiếu.",
      "en": "<b>ETFs:</b> a single fund share can represent a basket of hundreds of stocks."
     },
     {
      "vi": "<b>Tài sản theo đồng tiền khác</b> đi kèm rủi ro tỷ giá cần hiểu rõ.",
      "en": "<b>Assets in other currencies</b> come with exchange-rate risk you need to understand."
     }
    ]
   },
   {
    "t": "h",
    "vi": "5 nguyên tắc trước khi bắt đầu",
    "en": "Five principles before you start"
   },
   {
    "t": "ol",
    "items": [
     {
      "vi": "<b>Có quỹ khẩn cấp trước:</b> tiền đầu tư là tiền bạn không cần dùng gấp.",
      "en": "<b>Emergency fund first:</b> investment money is money you will not need soon."
     },
     {
      "vi": "<b>Hiểu thứ mình mua:</b> không giải thích được trong 2 câu thì chưa nên mua.",
      "en": "<b>Understand what you buy:</b> if you cannot explain it in two sentences, do not buy it yet."
     },
     {
      "vi": "<b>Đầu tư định kỳ (DCA):</b> chia nhỏ khoản đầu tư theo thời gian.",
      "en": "<b>Invest regularly (DCA):</b> split the investment over time."
     },
     {
      "vi": "<b>Kiểm soát chi phí:</b> phí giao dịch, phí quỹ, phí chuyển tiền ăn mòn lợi nhuận dài hạn.",
      "en": "<b>Control costs:</b> trading, fund and transfer fees erode long-term returns."
     },
     {
      "vi": "<b>Tránh FOMO:</b> tin \"mã này sắp x10\" thường là dấu hiệu nên dừng lại.",
      "en": "<b>Avoid FOMO:</b> a “this one will 10x” tip is usually a sign to stop."
     }
    ]
   },
   {
    "t": "h",
    "vi": "Chọn nền tảng: 5 điều cần kiểm tra",
    "en": "Choosing a platform: five checks"
   },
   {
    "t": "tbl",
    "head": [
     {
      "vi": "Tiêu chí",
      "en": "Criterion"
     },
     {
      "vi": "Câu hỏi cần trả lời",
      "en": "Question to answer"
     }
    ],
    "rows": [
     [
      {
       "vi": "Giấy phép",
       "en": "License"
      },
      {
       "vi": "Được cơ quan quản lý nào cấp phép? Tra cứu được trên trang của cơ quan đó không?",
       "en": "Which regulator licenses it, and can you verify it on the regulator's own site?"
      }
     ],
     [
      {
       "vi": "Bảo vệ tài sản",
       "en": "Asset protection"
      },
      {
       "vi": "Tài sản khách hàng có tách biệt khỏi tài sản công ty không?",
       "en": "Are client assets segregated from company assets?"
      }
     ],
     [
      {
       "vi": "Chi phí",
       "en": "Costs"
      },
      {
       "vi": "Phí giao dịch, nạp/rút, đổi ngoại tệ là bao nhiêu?",
       "en": "What are trading, deposit/withdrawal and currency-conversion fees?"
      }
     ],
     [
      {
       "vi": "Sản phẩm",
       "en": "Products"
      },
      {
       "vi": "Có cổ phiếu, ETF của thị trường bạn muốn không?",
       "en": "Does it offer the stocks and ETFs of the market you want?"
      }
     ],
     [
      {
       "vi": "Hỗ trợ",
       "en": "Support"
      },
      {
       "vi": "Có hỗ trợ ngôn ngữ của bạn và xử lý khiếu nại rõ ràng không?",
       "en": "Does it support your language and handle complaints clearly?"
      }
     ]
    ]
   },
   {
    "t": "note",
    "vi": "Cảnh báo lừa đảo: nền tảng hứa lợi nhuận cố định, nhóm \"tín hiệu\" thu phí, hay người lạ nhắn tin mời nạp tiền đều là dấu hiệu cần tránh.",
    "en": "Scam warning: platforms promising fixed returns, paid “signal” groups and strangers messaging you to deposit money are all signs to avoid."
   },
   {
    "t": "p",
    "vi": "Ví dụ minh họa trong cẩm nang: danh mục mẫu 40% cổ phiếu toàn cầu (ETF), 25% cổ phiếu Mỹ, 20% trái phiếu, 10% tiền mặt hoặc quỹ khẩn cấp, 5% tài sản khác. Tỷ lệ chỉ để minh họa cách phân bổ, không phải khuyến nghị.",
    "en": "Illustration from the handbook: a sample portfolio of 40% global stocks (ETFs), 25% US stocks, 20% bonds, 10% cash or emergency fund and 5% other assets. The weights only illustrate allocation and are not a recommendation."
   },
   {
    "t": "h",
    "vi": "Đọc tiếp trong thư viện",
    "en": "Keep reading in the library"
   },
   {
    "t": "p",
    "vi": "Xem thêm tài liệu 16 (bắt đầu đầu tư), 41 (đa dạng hóa) và 40 (nhận diện lừa đảo).",
    "en": "See also documents 16 (getting started), 41 (diversification) and 40 (spotting scams)."
   },
   {
    "t": "note",
    "vi": "Cẩm nang chỉ nhằm mục đích giáo dục, không phải lời khuyên đầu tư. Các ví dụ và con số chỉ để minh họa; đầu tư có rủi ro, có thể mất một phần hoặc toàn bộ vốn.",
    "en": "The handbook is for education only and is not investment advice. Examples and figures are illustrative; investing involves risk, including the possible loss of some or all capital."
   }
  ],
  "take": [
   {
    "vi": "Kiểm tra giấy phép bằng nguồn của cơ quan quản lý.",
    "en": "Verify licenses from the regulator's own source."
   },
   {
    "vi": "Có quỹ khẩn cấp và đầu tư định kỳ trước khi mở rộng ra thế giới.",
    "en": "Have an emergency fund and invest regularly before going global."
   },
   {
    "vi": "Không có kênh nào chắc chắn lãi.",
    "en": "No channel is certain to profit."
   }
  ]
 }
];
  DOCS.push(...HANDBOOKS);
  Object.assign(LVL_EXTRA, {"quy-khan-cap": "beginner", "lai-kep-camnang": "beginner", "lam-phat-camnang": "beginner", "ngan-sach-ca-nhan": "beginner", "dca-camnang": "beginner", "etf-camnang": "beginner", "quan-tri-rui-ro-camnang": "intermediate", "tam-ly-camnang": "beginner", "nhan-dien-lua-dao-camnang": "beginner", "da-dang-hoa-camnang": "beginner", "dau-tu-toan-cau": "beginner"});

  // Cấp độ gợi ý để nhà đầu tư học theo sức mình: beginner / intermediate / advanced
  const LVL = {
    "quy-tac-cot-loi": "beginner", "phan-bo-von": "beginner", "dong-tien-dinh-ky": "beginner", "rui-ro-sut-giam": "intermediate",
    "khi-khung-hoang": "intermediate", "thi-truong-uptrend": "intermediate", "thi-truong-downtrend": "intermediate",
    "lai-kep": "beginner", "lam-phat-lai-suat": "beginner", "doc-bao-cao-tai-chinh": "intermediate", "dinh-gia-co-ban": "advanced",
    "quy-chi-so-etf": "beginner", "tam-ly-dau-tu": "beginner", "nhan-dien-lua-dao": "beginner", "an-toan-tai-san-so": "beginner",
    "bat-dau-dau-tu": "beginner", "xstocks-okx": "intermediate",
    "cung-va-cau": "beginner", "chi-phi-co-hoi": "beginner", "bong-bong-tai-san": "intermediate", "rui-ro-va-loi-suat": "beginner",
    "thi-truong-hieu-qua": "intermediate", "bay-dan-keynes": "intermediate", "da-dang-hoa-enron": "beginner", "don-bay-ltcm": "intermediate",
    "lai-suat-trai-phieu": "advanced", "thien-nga-den": "intermediate",
    "huong-dan-okx": "beginner", "huong-dan-binance": "beginner", "nap-rut-chon-mang": "beginner", "lenh-va-phi": "beginner",
  };
  DOCS.forEach(d => { d.lvl = LVL[d.id] || LVL_EXTRA[d.id] || "beginner"; });

  // ngày cập nhật lưu dạng dd/mm/yyyy; tiếng Anh hiển thị kiểu Mỹ (Nov 29, 2026) để không gây nhầm ngày/tháng
  const dtx = s => {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
    if (!m || document.documentElement.lang === "vi") return s;
    return new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  };
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const tx = o => (o && (o[lang()] || o.en)) || "";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const FEATURED = ["quy-tac-cot-loi", "phan-bo-von", "rui-ro-sut-giam", "khi-khung-hoang", "lai-kep", "bat-dau-dau-tu"];   // 6 tài liệu hiện ở ngoài
  const moreBtn = $("#libMore");
  const FULL = !!tools;   // trang library.html có đủ bộ công cụ và hiện toàn bộ kho; trang chủ chỉ hiện 6 tài liệu và nút dẫn sang trang riêng
  let cat = "all", lvl = "all", q = "", openId = null, lastFocus = null, expanded = FULL;

  /* ---------- lưới tài liệu ---------- */
  const renderFilters = () => {
    if (!filters) return;
    filters.innerHTML = "";
    [{ id: "all", vi: L.all.vi, en: L.all.en }, ...CATS].forEach(c => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "lib-chip" + (c.id === cat ? " on" : ""); b.dataset.cat = c.id;
      b.setAttribute("aria-pressed", String(c.id === cat)); b.textContent = tx(c);
      filters.appendChild(b);
    });
  };
  const catName = id => tx(CATS.find(c => c.id === id));
  const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase();
  const strip = h => String(h || "").replace(/<[^>]+>/g, " ");
  const flat = o => { // gom toàn bộ chữ (cả hai ngôn ngữ) của một tài liệu để tìm kiếm
    if (o == null) return "";
    if (typeof o === "string") return strip(o) + " ";
    if (Array.isArray(o)) return o.map(flat).join("");
    if (typeof o === "object") return Object.values(o).map(flat).join("");
    return "";
  };
  const index = d => d._ix || (d._ix = norm(flat([d.title, d.sum, d.blocks, d.take]) + " " + catName(d.cat) + " " + tx({ vi: "", en: "" })));
  const lvlName = k => tx(L.lvl[k]);
  const active = () => cat !== "all" || lvl !== "all" || q.trim() !== "";
  const matches = () => {
    const qn = norm(q.trim());
    const out = DOCS.filter(d => (cat === "all" || d.cat === cat) && (lvl === "all" || d.lvl === lvl) && (!qn || index(d).includes(qn)));
    if (!qn) return out;
    // tài liệu có từ khóa ở tiêu đề hoặc tóm tắt đứng trước; còn lại giữ thứ tự gốc
    const score = d => (norm(flat(d.title)).includes(qn) ? 2 : 0) + (norm(flat(d.sum)).includes(qn) ? 1 : 0);
    return out.map((d, i) => [d, i]).sort((x, y) => score(y[0]) - score(x[0]) || x[1] - y[1]).map(x => x[0]);
  };
  const renderLevels = () => {
    if (!levelsEl) return;
    levelsEl.innerHTML = "";
    [["all", L.lvlAll], ["beginner", L.lvl.beginner], ["intermediate", L.lvl.intermediate], ["advanced", L.lvl.advanced]].forEach(([id, lab]) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "lib-chip lib-chip-lv" + (id === lvl ? " on" : ""); b.dataset.lvl = id;
      b.setAttribute("aria-pressed", String(id === lvl)); b.textContent = tx(lab);
      levelsEl.appendChild(b);
    });
    search.placeholder = tx(L.ph); search.setAttribute("aria-label", tx(L.sLabel));
  };
  const renderStatus = n => {
    if (!status) return;
    if (!expanded) { status.textContent = ""; return; }
    status.innerHTML = "";
    const t = document.createElement("span");
    t.textContent = n ? `${tx(L.shown)} ${n} ${tx(L.of)} ${DOCS.length} ${tx(L.docs)}` : tx(L.none);
    status.appendChild(t);
    if (active()) { const c = document.createElement("button"); c.type = "button"; c.className = "lib-clear"; c.id = "libClear"; c.textContent = tx(L.clear); status.appendChild(c); }
  };
  const renderGrid = () => {
    grid.innerHTML = "";
    const list = expanded ? matches() : DOCS.filter(d => FEATURED.includes(d.id));
    list.forEach(d => {
      const a = document.createElement("article");
      a.className = "lib-card glass" + (qDone(d.id) ? " is-done" : "");
      a.innerHTML =
        `<div class="lib-top"><span class="lib-num" aria-hidden="true">${d.num}</span><span class="lib-cat">${esc(catName(d.cat))}</span></div>` +
        `<h3>${esc(tx(d.title))}</h3><p>${esc(tx(d.sum))}</p>` +
        `<ul class="lib-meta"><li>${esc(tx(d.fmt))}</li><li>${esc(lvlName(d.lvl))}</li><li>${d.read} ${esc(tx(L.read))}</li><li>${esc(tx(L.upd))} ${dtx(d.upd)}</li><li class="lib-free">${esc(tx(L.free))}</li>${qDone(d.id) ? `<li class="lib-done">✓ ${esc(tx(Q.doneTag))}</li>` : ""}</ul>` +
        `<button type="button" class="btn btn-ghost lib-open" data-doc="${d.id}">${esc(tx(L.open))}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`;
      grid.appendChild(a);
    });
    renderStatus(list.length);
  };

  const renderMore = () => {   // trang chủ: nút "Xem thêm N tài liệu" dẫn sang library.html
    if (!moreBtn) return;
    $(".lm-text", moreBtn).textContent = `${tx(L.more)} ${DOCS.length - FEATURED.length} ${tx(L.docs)}`;
  };

  /* ---------- trình đọc ---------- */
  const only = o => !o.only || o.only === lang();   // mục chỉ dành cho một ngôn ngữ (ví dụ nội dung riêng cho người dùng USD)
  const block = b => {
    switch (b.t) {
      case "h": return `<h3>${tx(b)}</h3>`;
      case "h3": return `<h4>${tx(b)}</h4>`;
      case "ref": return refBlock(b.keys);
      case "p": return `<p>${tx(b)}</p>`;
      case "note": return `<p class="lr-note">${tx(b)}</p>`;
      case "ul": return `<ul>${b.items.filter(only).map(i => `<li>${tx(i)}</li>`).join("")}</ul>`;
      case "ol": return `<ol>${b.items.filter(only).map(i => `<li>${tx(i)}</li>`).join("")}</ol>`;
      case "tbl": return `<div class="lr-tbl"><table><thead><tr>${b.head.map(h => `<th>${tx(h)}</th>`).join("")}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map((c, k) => `<td data-l="${esc(tx(b.head[k]))}">${tx(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      case "dl": return `<p class="lr-dl"><a class="btn btn-primary" href="${esc(b.href)}" target="_blank" rel="noopener" download>${tx(b)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg></a></p>`;
      default: return "";
    }
  };
  // Lối vào cộng đồng: dùng link cộng đồng nếu có, nếu không dùng link Telegram trong cấu hình SITE; chưa có thì về mục Liên hệ
  const commUrl = () => {
    try {
      const l = (typeof SITE !== "undefined" && SITE.links) || {};
      const ok = u => typeof u === "string" && /^https:\/\//i.test(u.trim());
      if (ok(l.community)) return l.community.trim();
      if (ok(l.telegram)) return l.telegram.trim();
    } catch { }
    return "";
  };
  const refBlock = keys => {
    const refs = (typeof SITE !== "undefined" && SITE.links && SITE.links.exchangeRefs) || {};
    const names = { okx: "OKX", binance: "Binance" };
    const btns = (keys || []).map((k, i) => {
      const u = String(refs[k] || "").trim();
      if (!/^https:\/\//i.test(u)) return "";
      return `<a class="btn ${i === 0 ? "btn-primary" : "btn-ghost"}" href="${esc(u)}" target="_blank" rel="sponsored noopener noreferrer">${esc(tx(L.signup))} ${names[k] || esc(k)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`;
    }).join("");
    return btns ? `<div class="lr-ref"><div class="lr-ref-btns">${btns}</div><p>${esc(tx(L.refNote))}</p></div>` : "";
  };
  const commBlock = () => {
    const u = commUrl();
    const attrs = u ? `href="${esc(u)}" target="_blank" rel="noopener noreferrer"` : `href="index.html#contact" data-close="1"`;
    return `<aside class="lr-comm"><div><b>${esc(tx(L.comm))}</b><span>${esc(tx(L.commSub))}</span></div>` +
      `<a class="btn btn-primary" ${attrs}>${esc(tx(L.commBtn))}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a></aside>`;
  };
  const renderDoc = () => {
    const i = DOCS.findIndex(d => d.id === openId); if (i < 0) return;
    const d = DOCS[i], p = DOCS[i - 1], n = DOCS[i + 1];
    body.innerHTML =
      `<header class="lr-head"><p class="eyebrow">${esc(catName(d.cat))}</p><h2 id="libRTitle">${esc(tx(d.title))}</h2>` +
      `<ul class="lib-meta"><li>${esc(tx(d.fmt))}</li><li>${d.read} ${esc(tx(L.read))}</li><li>${esc(tx(L.upd))} ${dtx(d.upd)}</li><li class="lib-free">${esc(tx(L.free))}</li></ul></header>` +
      `<div class="lr-body">${d.blocks.filter(only).map(block).join("")}</div>` +
      `<aside class="lr-take"><h3>${esc(tx(L.take))}</h3><ul>${d.take.map(t => `<li>${esc(tx(t))}</li>`).join("")}</ul></aside>` +
      `<section class="qz" id="libQuiz" aria-live="polite">${qHtml()}</section>` +
      commBlock() +
      `<p class="lr-disc">${esc(tx(L.disc))}</p>` +
      `<nav class="lr-nav" aria-label="Documents">` +
      (p ? `<button type="button" data-doc="${p.id}"><small>${esc(tx(L.prev))}</small><b>${esc(tx(p.title))}</b></button>` : `<span></span>`) +
      (n ? `<button type="button" data-doc="${n.id}" class="nx"><small>${esc(tx(L.next))}</small><b>${esc(tx(n.title))}</b></button>` : `<span></span>`) + `</nav>`;
    $("#libRBack").textContent = tx(L.back);
    $("#libRClose").setAttribute("aria-label", tx(L.close));
    if (qz.doc !== openId) { reader.scrollTop = 0; jSeen = false; qReset(); }   // đổi ngôn ngữ thì giữ nguyên bài đang làm
  };
  const open = (id, fromHash) => {
    if (!DOCS.some(d => d.id === id)) return;
    lastFocus = document.activeElement; openId = id;
    renderDoc(); reader.hidden = false;
    document.documentElement.classList.add("lib-lock");
    if (!fromHash) { try { history.pushState({ doc: id }, "", "#doc-" + id); } catch { location.hash = "doc-" + id; } }
    requestAnimationFrame(() => body.focus({ preventScroll: true }));
  };
  const close = (fromPop) => {
    if (reader.hidden) return;
    reader.hidden = true; openId = null;
    document.documentElement.classList.remove("lib-lock");
    if (jSeen) setTimeout(jNudge, 500);   // vừa đọc xong rồi thoát ra: lúc phù hợp nhất để mời, không cắt ngang khi đang đọc
    if (!fromPop && /^#doc-/.test(location.hash)) { try { history.pushState({}, "", location.pathname + location.search + "#library"); } catch { } }
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };

  if (levelsEl) levelsEl.addEventListener("click", e => {
    const b = e.target.closest(".lib-chip"); if (!b) return;
    lvl = b.dataset.lvl; renderLevels(); renderGrid();
  });
  if (search) search.addEventListener("input", () => { q = search.value; renderGrid(); });
  if (status) status.addEventListener("click", e => {
    if (!e.target.closest("#libClear")) return;
    cat = "all"; lvl = "all"; q = ""; search.value = ""; renderFilters(); renderLevels(); renderGrid();
  });
  if (filters) filters.addEventListener("click", e => {
    const b = e.target.closest(".lib-chip"); if (!b) return;
    cat = b.dataset.cat; renderFilters(); renderGrid();
  });
  grid.addEventListener("click", e => { const b = e.target.closest("[data-doc]"); if (b) open(b.dataset.doc); });
  body.addEventListener("click", e => { if (e.target.closest("[data-close]")) { close(); return; } const b = e.target.closest("[data-doc]"); if (b) { openId = b.dataset.doc; renderDoc(); try { history.replaceState({ doc: openId }, "", "#doc-" + openId); } catch { } body.focus({ preventScroll: true }); } });
  $("#libRClose").addEventListener("click", () => close());
  $("#libRBack").addEventListener("click", () => close());
  addEventListener("keydown", e => { if (e.key === "Escape" && !reader.hidden) close(); });
  addEventListener("popstate", () => { const m = /^#doc-(.+)$/.exec(location.hash); if (m) open(m[1], true); else close(true); });
  new MutationObserver(() => { renderFilters(); renderLevels(); renderGrid(); renderMore(); if (!reader.hidden) renderDoc(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });


  /* ---------- HÀNH TRÌNH: cho đọc thử miễn phí trước, mời tạo tài khoản sau ----------
     Không chặn nội dung. Mời đúng lúc (đọc xong một tài liệu), có nút "để sau", để sau thì 3 ngày không hỏi lại. Đã đăng nhập thì không mời. */
  const J = {
    t: { vi: "Bắt đầu hành trình của bạn", en: "Start your journey" },
    s: { vi: "Miễn phí và đi từng bước. Đọc thử trước, đăng ký khi bạn thấy hợp.", en: "Free, one step at a time. Read first, sign up when it feels right." },
    s1: { vi: "Đọc thử ngay", en: "Read now" }, s1d: { vi: "Không cần đăng ký. Chọn một tài liệu nền tảng:", en: "No sign-up needed. Pick a starter document:" },
    s1ok: { vi: "Bạn đã đọc {n} tài liệu. Đọc thêm:", en: "You have read {n} so far. Read another:" },
    s2: { vi: "Tạo tài khoản miễn phí", en: "Create a free account" }, s2d: { vi: "Đăng nhập bằng Google trong 10 giây. Không cần thẻ thanh toán.", en: "Sign in with Google in 10 seconds. No card needed." },
    b1: { vi: "Xem các bài video học thử của lớp Supreme", en: "Watch the free preview lessons of the Supreme class" },
    b2: { vi: "Đọc tài liệu mẫu trong kho Academy", en: "Read sample documents in the Academy vault" },
    b3: { vi: "Có hồ sơ riêng, cấp độ và EXP khi học", en: "Get your own profile, levels and EXP as you learn" },
    go: { vi: "Tạo tài khoản miễn phí", en: "Create a free account" },
    s3: { vi: "Học chuyên sâu", en: "Go deeper" }, s3d: { vi: "Khi đã sẵn sàng: kho tài liệu Academy và lớp video Supreme.", en: "When you are ready: the Academy vault and the Supreme video class." },
    s3b: { vi: "Xem các gói", en: "See plans" }, next: { vi: "Bước tiếp theo", en: "Next step" },
    later: { vi: "Để sau", en: "Maybe later" }, close: { vi: "Đóng", en: "Close" },
    nT: { vi: "Bạn vừa đọc xong một tài liệu", en: "You just finished a document" },
    nD: { vi: "Tài khoản miễn phí mở thêm video học thử, tài liệu mẫu Academy, cấp độ và EXP. Chỉ cần Google, 10 giây.", en: "A free account unlocks preview lessons, Academy samples, levels and EXP. Just Google, 10 seconds." },
    eT: { vi: "Muốn đi xa hơn tài liệu này?", en: "Want to go further than this?" },
    eD: { vi: "Tạo tài khoản miễn phí để xem video học thử, đọc tài liệu mẫu Academy và lên cấp khi học.", en: "Create a free account to watch preview lessons, read Academy samples and level up as you learn." },
  };
  const jls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
  const jReads = () => { try { const a = JSON.parse(jls.get("wc_reads") || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const jMark = id => { const a = jReads(); if (!a.includes(id)) { a.push(id); jls.set("wc_reads", JSON.stringify(a.slice(-50))); } };
  function jGuest() {
    try { const k = "sb-qgmobyxanpfoclgpfwvm-auth-token", st = window.WC && WC.authStorage, raw = st ? st.getItem(k) : localStorage.getItem(k), o = raw && JSON.parse(raw); return !(o && (o.refresh_token || o.access_token)); } catch (e) { return true; }
  }
  const jSign = () => (window.WC && WC.host && WC.host.areaUrl ? WC.host.areaUrl("academy") : "account.html");
  const jIc = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>';
  const jArrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const jG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 01-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0012 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 010-4.6V6.6h-4a12 12 0 000 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 001.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>';
  const jCh = () => {   // một dòng về thử thách (theo cài đặt máy chủ nếu đã tải)
    const S = window.WC && WC.challenge ? WC.challenge.settings : null; if (!S || S.open === false) return "";
    const v = n => Number(n).toLocaleString("vi-VN") + "₫";
    return lang() === "vi" ? `Thử thách: vượt bài kiểm tra của ${S.t1_reads} tài liệu nhận voucher ${v(S.t1_amount)}, ${S.t2_reads} tài liệu nhận ${v(S.t2_amount)}.`
      : `Challenge: pass the quiz on ${S.t1_reads} documents for a ${v(S.t1_amount)} voucher, ${S.t2_reads} for ${v(S.t2_amount)}.`;
  };
  function jEndBlock() {
    const c = jCh();
    return `<aside class="lr-join"><div><b>${esc(tx(J.eT))}</b><span>${esc(tx(J.eD))}</span>${c ? `<span class="lr-join-ch">${esc(c)}</span>` : ""}</div><a class="btn btn-primary jy-g" href="${esc(jSign())}">${jG}<span>${esc(tx(J.go))}</span></a></aside>`;
  }
  let jSeen = false, jNudged = false;
  function jNudge() {
    if (jNudged || !jGuest() || Date.now() < +(jls.get("wc_nudge_until") || 0)) return;
    jNudged = true;
    const n = document.createElement("div"); n.className = "jy-nudge"; n.setAttribute("role", "status");
    n.innerHTML = `<span class="jy-nudge-i">${jIc}</span><div><b>${esc(tx(J.nT))}</b><p>${esc(jCh() || tx(J.nD))}</p><div class="jy-nudge-a"><a class="btn btn-primary btn-sm jy-g" href="${esc(jSign())}">${jG}<span>${esc(tx(J.go))}</span></a><button type="button" class="jy-later">${esc(tx(J.later))}</button></div></div><button type="button" class="jy-nx" aria-label="${esc(tx(J.close))}">×</button>`;
    const bye = () => { jls.set("wc_nudge_until", String(Date.now() + 3 * 864e5)); n.classList.remove("on"); setTimeout(() => n.remove(), 400); };
    n.querySelector(".jy-later").addEventListener("click", bye); n.querySelector(".jy-nx").addEventListener("click", bye);
    document.body.appendChild(n); requestAnimationFrame(() => requestAnimationFrame(() => n.classList.add("on")));
  }
  reader.addEventListener("scroll", () => {   // đọc tới 65% tài liệu: ghi nhận trên máy (để gợi ý), KHÔNG tính vào thử thách
    if (jSeen || !openId) return;
    const max = reader.scrollHeight - reader.clientHeight; if (max <= 0 || reader.scrollTop / max < .65) return;
    jSeen = true; jMark(openId);
  }, { passive: true });
  /* ---------- BÀI KIỂM TRA HIỂU BÀI (cuối mỗi tài liệu) ----------
     Máy chủ bốc đề ngẫu nhiên + xáo phương án mỗi lần, chấm điểm, không trả đáp án. Đúng từ quiz_pass % mới tính hoàn thành. */
  const Q = {
    k: { vi: "Kiểm tra hiểu bài", en: "Check your understanding" },
    t: { vi: "Làm bài trắc nghiệm để hoàn thành tài liệu", en: "Take the quiz to complete this document" },
    d: { vi: "{n} câu hỏi ngẫu nhiên từ nội dung bạn vừa đọc. Cần đúng {k}/{n} ({p}%) để hoàn thành. Mỗi lần làm là một đề mới.", en: "{n} random questions from what you just read. You need {k}/{n} ({p}%) to complete it. Every try is a new set." },
    viOnly: { vi: "", en: "Questions are in Vietnamese." },
    go: { vi: "Bắt đầu kiểm tra", en: "Start the quiz" }, again: { vi: "Làm lại để ôn tập", en: "Retake to review" },
    guest: { vi: "Đăng nhập miễn phí để làm bài kiểm tra, lưu tiến độ và tính vào Thử thách tri thức.", en: "Sign in for free to take the quiz, save progress and count it toward the Knowledge challenge." },
    login: { vi: "Đăng nhập bằng Google", en: "Sign in with Google" },
    doneT: { vi: "Bạn đã hoàn thành tài liệu này", en: "You have completed this document" }, doneTag: { vi: "Đã hoàn thành", en: "Completed" },
    loading: { vi: "Đang tạo đề…", en: "Preparing questions…" }, sending: { vi: "Đang chấm…", en: "Grading…" },
    of: { vi: "Câu {i}/{n}", en: "Question {i}/{n}" }, submit: { vi: "Nộp bài", en: "Submit" }, left: { vi: "Còn {n} câu chưa chọn", en: "{n} unanswered" },
    passT: { vi: "Xuất sắc! Đúng {c}/{n} câu", en: "Excellent! {c}/{n} correct" },
    passD: { vi: "Tài liệu đã được tính vào Thử thách tri thức.", en: "This document now counts toward the Knowledge challenge." },
    passDup: { vi: "Bạn đã hoàn thành tài liệu này từ trước. Ôn lại rất tốt!", en: "You had already completed this one. Great review!" },
    passCap: { vi: "Hôm nay bạn đã đạt giới hạn tài liệu được tính. Ngày mai làm lại bài này để được tính nhé.", en: "You reached today's limit. Retake this quiz tomorrow to count it." },
    failT: { vi: "Đúng {c}/{n} câu, cần {k}/{n}", en: "{c}/{n} correct, {k}/{n} needed" },
    failD: { vi: "Các câu sai đã được đánh dấu. Hãy đọc lại phần liên quan; lần sau sẽ là bộ câu hỏi mới.", en: "Wrong answers are marked. Re-read the related parts; next time you get a new set." },
    reread: { vi: "Đọc lại tài liệu", en: "Re-read the document" }, wait: { vi: "Làm đề mới sau {s} giây", en: "New quiz in {s}s" }, retry: { vi: "Làm đề mới", en: "New quiz" },
    next: { vi: "Tài liệu tiếp theo", en: "Next document" },
    e_cooldown: { vi: "Hãy đọc lại tài liệu. Bạn có thể làm đề mới sau {s} giây.", en: "Re-read the document. You can try a new quiz in {s}s." },
    e_daily_limit: { vi: "Hôm nay bạn đã làm nhiều lượt. Nghỉ ngơi và quay lại ngày mai nhé.", en: "That is a lot of tries today. Come back tomorrow." },
    e_expired: { vi: "Đề này đã hết hạn hoặc đã được thay bằng đề mới. Hãy làm đề mới.", en: "This quiz expired or was replaced. Start a new one." },
    e_too_fast: { vi: "Bạn nộp nhanh quá. Hãy đọc kỹ từng câu rồi nộp lại.", en: "Too fast. Read each question carefully, then submit again." },
    e_used: { vi: "Đề này đã được nộp. Hãy làm đề mới.", en: "This quiz was already submitted. Start a new one." },
    e_closed: { vi: "Thử thách đang tạm dừng.", en: "The challenge is paused." },
    e_off: { vi: "Bài kiểm tra sắp ra mắt.", en: "Quizzes are coming soon." },
    e_no_questions: { vi: "Tài liệu này chưa có bài kiểm tra.", en: "No quiz for this document yet." },
    e_err: { vi: "Chưa kết nối được, hãy thử lại.", en: "Could not connect, please try again." },
  };
  const qf = (o, v) => tx(o).replace(/\{(\w+)\}/g, (_, k) => (v[k] != null ? v[k] : ""));
  const qC = () => (window.WC && WC.challenge) || null;
  const qDone = id => { const c = qC(); return !!(c && c.done && c.done(id)); };
  let qz = { doc: null }, qTick = 0;
  function qReset() { clearInterval(qTick); qz = { doc: openId, phase: "intro" }; }
  function qPaint() { const el = $("#libQuiz"); if (el && qz.doc === openId) el.innerHTML = qHtml(); }
  function qHtml() {
    const c = qC(), S = (c && c.settings) || { quiz_n: 5, quiz_pass: 95, open: true }, n = S.quiz_n || 5, k = Math.ceil(n * (S.quiz_pass || 95) / 100);
    const head = (t, d) => `<p class="qz-k">${jIc}${esc(tx(Q.k))}</p><h3>${esc(t)}</h3>${d ? `<p class="qz-d">${esc(d)}</p>` : ""}`;
    const ph = qz.phase || "intro", done = qDone(openId);
    if (ph === "intro") {
      if (jGuest()) return head(tx(Q.t), qf(Q.d, { n, k, p: S.quiz_pass })) + `<p class="qz-note">${esc(tx(Q.guest))}${jCh() ? `<span class="lr-join-ch">${esc(jCh())}</span>` : ""}</p><div class="qz-act"><a class="btn btn-primary jy-g" href="${esc(jSign())}">${jG}<span>${esc(tx(Q.login))}</span></a></div>`;
      return (done ? head(tx(Q.doneT), "") : head(tx(Q.t), qf(Q.d, { n, k, p: S.quiz_pass }) + (tx(Q.viOnly) ? " " + tx(Q.viOnly) : ""))) +
        (qz.err ? `<p class="qz-err" role="alert">${esc(qz.err)}</p>` : "") +
        `<div class="qz-act"><button type="button" class="btn ${done ? "btn-ghost" : "btn-primary"}" data-qz="start"${qz.wait > 0 ? " disabled" : ""}>${esc(qz.wait > 0 ? qf(Q.wait, { s: qz.wait }) : tx(done ? Q.again : Q.go))}</button></div>`;
    }
    if (ph === "loading") return head(tx(Q.t), "") + `<p class="qz-d">${esc(tx(Q.loading))}</p>`;
    const A = qz.data, R = qz.res, tot = A.questions.length, left = qz.ans.filter(x => x < 0).length;
    const qs = A.questions.map((q, i) => {
      const st = R ? (R.results[i] ? " is-ok" : " is-bad") : "";
      return `<fieldset class="qz-q${st}"><legend><small>${esc(qf(Q.of, { i: i + 1, n: tot }))}${R ? (R.results[i] ? " · ✓" : " · ✗") : ""}</small>${esc(q.q)}</legend>` +
        q.options.map((o, j) => `<label class="qz-o${qz.ans[i] === j ? " is-on" : ""}"><input type="radio" name="qz${i}" value="${j}" data-qi="${i}"${qz.ans[i] === j ? " checked" : ""}${R || qz.phase === "sending" ? " disabled" : ""}><span>${esc(o)}</span></label>`).join("") + `</fieldset>`;
    }).join("");
    let top = head(tx(Q.t), qf(Q.d, { n: tot, k: A.need, p: A.pass || S.quiz_pass })), foot = "";
    if (R && R.passed) {
      const i = DOCS.findIndex(d => d.id === openId), nx = DOCS.slice(i + 1).concat(DOCS.slice(0, i)).find(d => !qDone(d.id));
      top = `<div class="qz-res is-pass"><b>${esc(qf(Q.passT, { c: R.correct, n: R.total }))}</b><p>${esc(tx(R.counted === "dup" ? Q.passDup : R.counted === "daily_cap" ? Q.passCap : Q.passD))}</p>` +
        (nx ? `<div class="qz-act"><button type="button" class="btn btn-primary" data-doc="${esc(nx.id)}">${esc(tx(Q.next))}: ${esc(tx(nx.title))}</button></div>` : "") + `</div>`;
      return top;   // vượt qua: gọn lại, không cần hiện lại đề
    }
    if (R) {
      foot = `<div class="qz-act"><button type="button" class="btn btn-ghost" data-qz="top">${esc(tx(Q.reread))}</button><button type="button" class="btn btn-primary" data-qz="start"${qz.wait > 0 ? " disabled" : ""}>${esc(qz.wait > 0 ? qf(Q.wait, { s: qz.wait }) : tx(Q.retry))}</button></div>`;
      top = `<div class="qz-res is-fail"><b>${esc(qf(Q.failT, { c: R.correct, n: R.total, k: R.need }))}</b><p>${esc(tx(Q.failD))}</p>${foot}</div>`;
    } else {
      foot = (qz.err ? `<p class="qz-err" role="alert">${esc(qz.err)}</p>` : "") +
        `<div class="qz-act"><button type="button" class="btn btn-primary" data-qz="submit"${left || qz.phase === "sending" ? " disabled" : ""}>${esc(qz.phase === "sending" ? tx(Q.sending) : tx(Q.submit))}</button>${left ? `<small class="qz-left">${esc(qf(Q.left, { n: left }))}</small>` : ""}</div>`;
    }
    return top + `<div class="qz-list">${qs}</div>` + foot;
  }
  function qCount(s) {   // đếm ngược trước khi được làm đề mới
    clearInterval(qTick); qz.wait = Math.max(0, s | 0); if (!qz.wait) return;
    const doc = qz.doc; qTick = setInterval(() => { if (qz.doc !== doc) return clearInterval(qTick); qz.wait--; if (qz.wait <= 0) { qz.wait = 0; clearInterval(qTick); } qPaint(); }, 1000);
  }
  async function qStart() {
    const c = qC(); if (!c || !c.quiz) return;
    const doc = openId; qz = { doc, phase: "loading" }; qPaint();
    const r = await c.quiz.start(doc); if (qz.doc !== doc) return;
    if (r && r.ok && r.questions && r.questions.length) { qz = { doc, phase: "quiz", data: r, ans: r.questions.map(() => -1) }; qPaint(); const el = $("#libQuiz"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const why = (r && r.reason) || "err"; qz = { doc, phase: "intro", err: qf(Q["e_" + why] || Q.e_err, { s: r && r.wait || 0 }) };
    if (why === "cooldown") qCount(r.wait); qPaint();
  }
  async function qSubmit() {
    const c = qC(); if (!c || !qz.data || qz.ans.some(x => x < 0)) return;
    const doc = qz.doc; qz.phase = "sending"; qz.err = ""; qPaint();
    const r = await c.quiz.submit(qz.data.attempt, qz.ans); if (qz.doc !== doc) return;
    if (r && r.ok) { qz.phase = "result"; qz.res = r; if (!r.passed) qCount(r.wait); qPaint(); renderGrid(); const el = $("#libQuiz"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    const why = (r && r.reason) || "err";
    if (why === "too_fast" || why === "err") { qz.phase = "quiz"; qz.err = tx(Q["e_" + why]); }
    else qz = { doc, phase: "intro", err: tx(Q["e_" + why] || Q.e_err) };
    qPaint();
  }
  body.addEventListener("change", e => { const r = e.target.closest("input[data-qi]"); if (!r || !qz.ans) return; qz.ans[+r.dataset.qi] = +r.value; qz.err = ""; qPaint(); });
  body.addEventListener("click", e => {
    const b = e.target.closest("[data-qz]"); if (!b) return;
    if (b.dataset.qz === "start") qStart(); else if (b.dataset.qz === "submit") qSubmit(); else if (b.dataset.qz === "top") reader.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.addEventListener("wc:challenge", () => { renderGrid(); if (!reader.hidden && (qz.phase || "intro") === "intro") qPaint(); });

  window.WC = window.WC || {};
  WC.lib = { docs: () => DOCS.map(d => ({ id: d.id, title: tx(d.title) })), open: id => open(id) };

  function jOpen(from) {
    const reads = jReads(), done = reads.length > 0;
    const pick = FEATURED.map(id => DOCS.find(d => d.id === id)).filter(Boolean).sort((a, b) => (reads.includes(a.id) ? 1 : 0) - (reads.includes(b.id) ? 1 : 0)).slice(0, 3);
    const host = document.createElement("div"); host.className = "jy"; host.setAttribute("role", "dialog"); host.setAttribute("aria-modal", "true"); host.setAttribute("aria-labelledby", "jyT");
    host.innerHTML = `<div class="jy-bg" data-jx></div><div class="jy-card"><button type="button" class="jy-x" data-jx aria-label="${esc(tx(J.close))}">×</button>
      <p class="eyebrow">WISTONE CAPITAL</p><h2 id="jyT">${esc(tx(J.t))}</h2><p class="jy-sub">${esc(tx(J.s))}</p>
      <ol class="jy-steps">
        <li class="jy-st${done ? " is-done" : " is-cur"}"><i>${done ? jIc : "1"}</i><div><b>${esc(tx(J.s1))}</b><span>${esc(done ? tx(J.s1ok).replace("{n}", reads.length) : tx(J.s1d))}</span>${jCh() ? `<span class="jy-ch">${esc(jCh())}</span>` : ""}
          <div class="jy-docs">${pick.map(d => `<button type="button" class="jy-doc" data-jdoc="${esc(d.id)}"><em>${esc(d.num)}</em><span><b>${esc(tx(d.title))}</b><small>${d.read} ${esc(tx(L.read))}${reads.includes(d.id) ? " · ✓" : ""}</small></span>${jArrow}</button>`).join("")}</div></div></li>
        <li class="jy-st${done ? " is-cur" : ""}"><i>2</i><div><b>${esc(tx(J.s2))}${done ? ` <small class="jy-next">${esc(tx(J.next))}</small>` : ""}</b><span>${esc(tx(J.s2d))}</span>
          <ul class="jy-ben"><li>${jIc}${esc(tx(J.b1))}</li><li>${jIc}${esc(tx(J.b2))}</li><li>${jIc}${esc(tx(J.b3))}</li></ul>
          <a class="btn ${done ? "btn-primary" : "btn-ghost"} jy-g" href="${esc(jSign())}">${jG}<span>${esc(tx(J.go))}</span></a></div></li>
        <li class="jy-st"><i>3</i><div><b>${esc(tx(J.s3))}</b><span>${esc(tx(J.s3d))}</span><a class="jy-link" href="academy.html">${esc(tx(J.s3b))} ${jArrow}</a></div></li>
      </ol></div>`;
    const last = document.activeElement;
    const shut = () => { host.classList.remove("on"); document.documentElement.classList.remove("lib-lock"); document.removeEventListener("keydown", key); setTimeout(() => host.remove(), 300); if (last && last.focus) last.focus({ preventScroll: true }); };
    const key = e => { if (e.key === "Escape") shut(); };
    host.addEventListener("click", e => {
      if (e.target.closest("[data-jx]")) return shut();
      const b = e.target.closest("[data-jdoc]"); if (b) { shut(); setTimeout(() => open(b.dataset.jdoc), 60); }
    });
    document.addEventListener("keydown", key);
    document.body.appendChild(host); document.documentElement.classList.add("lib-lock");
    requestAnimationFrame(() => { host.classList.add("on"); const f = host.querySelector(done ? ".jy-g" : ".jy-doc"); if (f) f.focus({ preventScroll: true }); });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-journey]"); if (!b) return;
    e.preventDefault();
    if (!jGuest()) { location.href = jSign(); return; }   // đã có tài khoản: vào thẳng khu học viên
    jOpen(b.dataset.journey);
  });
  if (/^#(journey|bat-dau)$/.test(location.hash)) setTimeout(() => jOpen("hash"), 400);

  renderFilters(); renderLevels(); renderGrid(); renderMore();
  const m = /^#doc-(.+)$/.exec(location.hash); if (m) open(m[1], true);
})();
