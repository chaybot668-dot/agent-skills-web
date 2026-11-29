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
    free: { vi: "Miễn phí", en: "Free" },
    disc: {
      vi: "Nội dung chỉ mang tính giáo dục và tham khảo, không phải lời khuyên đầu tư cá nhân hóa. Mọi khoản đầu tư đều có rủi ro, bao gồm khả năng mất vốn. Các ví dụ và con số minh họa không phải khuyến nghị.",
      en: "This content is for education and reference only and is not personalised investment advice. All investments involve risk, including the possible loss of capital. Examples and figures are illustrative, not recommendations.",
    },
  };

  const CATS = [
    { id: "rules", vi: "Nguyên tắc", en: "Principles" },
    { id: "capital", vi: "Vốn & dòng tiền", en: "Capital & cash flow" },
    { id: "cycles", vi: "Chu kỳ thị trường", en: "Market cycles" },
    { id: "data", vi: "Dữ liệu", en: "Data" },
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
          { vi: "Nợ lãi suất cao. Trả khoản nợ lãi suất cao tương đương một mức lợi suất chắc chắn, thường khó tìm được ở tài sản đầu tư.", en: "High-interest debt. Repaying it is equivalent to a certain return that is usually hard to find in investments." },
          { vi: "Đầu tư dài hạn đều đặn theo bản chính sách đầu tư.", en: "Steady long-term investing according to your investment policy." },
          { vi: "Các khoản tùy chọn, bao gồm tài sản rủi ro cao, nếu còn dư và trong giới hạn đã đặt.", en: "Optional items, including higher-risk assets, only if there is room and within your set limits." },
        ] },
        { t: "h", vi: "Mua định kỳ (DCA)", en: "Regular buying (dollar-cost averaging)" },
        { t: "p", vi: "Mua định kỳ là đầu tư một số tiền cố định vào những khoảng thời gian cố định, bất kể giá lúc đó. Điểm mạnh của nó là hành vi: bạn không phải chọn thời điểm, không bị cám dỗ chờ \"giá đẹp\", và việc đầu tư trở thành thói quen. Điểm yếu cần nói thẳng: nó không bảo đảm lãi, và trong những giai đoạn thị trường tăng dài, nhiều nghiên cứu cho thấy đầu tư một lần ngay từ đầu thường (không phải luôn luôn) cho kết quả tốt hơn vì tiền được đầu tư sớm hơn.", en: "Regular buying means investing a fixed amount at fixed intervals regardless of price. Its strength is behavioural: you do not have to pick a moment, you are not tempted to wait for a \"good price\", and investing becomes a habit. Its weakness should be said plainly: it does not guarantee a profit, and in long rising markets many studies find that investing a lump sum upfront often (not always) does better because the money is invested earlier." },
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
        { vi: "Mua định kỳ giúp hành vi, không bảo đảm lãi.", en: "Regular buying helps behaviour; it does not guarantee a profit." },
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
        { t: "p", vi: "Ví dụ: vốn 100 triệu đồng, chấp nhận mất tối đa 1% (1 triệu đồng) cho một vị thế. Nếu mức bạn thừa nhận sai cách giá vào 10%, quy mô tối đa là 1 triệu ÷ 0,10 = 10 triệu đồng, tức 10% vốn. Nếu mức đó chỉ cách 5%, quy mô có thể là 20 triệu đồng. Mức 1% chỉ là ví dụ minh họa; mỗi người tự đặt con số của mình.", en: "Example: capital of 100 million VND, accepting a maximum loss of 1% (1 million VND) on one position. If the level at which you admit you are wrong is 10% below entry, the maximum size is 1 million ÷ 0.10 = 10 million VND, or 10% of capital. If that level is only 5% away, the size could be 20 million VND. The 1% is only an illustration; each person sets their own number." },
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
        { t: "p", vi: "Khi đang ở giữa đợt giảm, không thể biết nó sẽ dừng ở mức điều chỉnh hay trở thành thị trường gấu kéo dài. Vì vậy hành vi của bạn nên dựa trên kế hoạch, không dựa trên dự đoán.", en: "In the middle of a decline you cannot know whether it will stop at a correction or become a prolonged bear market. So your behaviour should rest on a plan, not on a prediction." },
        { t: "h", vi: "Ưu tiên theo thứ tự", en: "Priorities in order" },
        { t: "ol", items: [
          { vi: "<b>Bảo vệ khả năng ở lại.</b> Đảm bảo thu nhập, quỹ khẩn cấp và tiền cần dùng gần hạn không bị đụng đến. Người không bị buộc phải bán thì không phải hiện thực hóa khoản lỗ.", en: "<b>Protect your ability to stay.</b> Make sure income, the emergency fund and near-term money are untouched. Someone who is not forced to sell does not have to realise the loss." },
          { vi: "<b>Tách giá giảm khỏi luận điểm sai.</b> Giá giảm có thể là cơ hội, hoặc cảnh báo. Hãy kiểm tra: nợ, dòng tiền, khả năng tồn tại của doanh nghiệp, và lý do ban đầu. Đừng bình quân giá xuống ở thứ mà luận điểm đã đổ vỡ.", en: "<b>Separate a falling price from a broken thesis.</b> A falling price can be an opportunity or a warning. Check debt, cash flow, the business's ability to survive and your original reason. Do not average down on something whose thesis has collapsed." },
          { vi: "<b>Tiếp tục dòng tiền định kỳ nếu thu nhập ổn định.</b> Mua đều trong lúc giá giảm giúp mua được nhiều đơn vị hơn với cùng số tiền.", en: "<b>Continue regular contributions if income is stable.</b> Buying steadily while prices fall buys more units for the same money." },
          { vi: "<b>Chia nhỏ khi mua thêm.</b> Nếu có tiền dự phòng để thêm vốn, chia thành nhiều đợt thay vì \"bắt dao rơi\" toàn bộ.", en: "<b>Split any extra buying.</b> If you have reserved cash to add, spread it over several tranches instead of \"catching the falling knife\" all at once." },
          { vi: "<b>Kiểm soát cảm xúc.</b> Người ta đau vì mất mát mạnh hơn vui vì được lợi tương đương. Tắt thông báo, đặt lịch xem lại, nói chuyện với người có kỷ luật thay vì đám đông.", en: "<b>Manage emotions.</b> People feel losses more strongly than equal gains. Turn off alerts, set a review schedule, and talk to disciplined people rather than the crowd." },
        ] },
        { t: "h", vi: "Ví dụ số: mua đều khi giá giảm", en: "A numeric example: steady buying while prices fall" },
        { t: "p", vi: "Giả sử mỗi tháng bạn mua 10 triệu đồng một tài sản đã chọn có chủ đích, trong năm tháng liên tiếp với giá 100, 80, 60, 80 và 100 đơn vị tiền. Số đơn vị mua được lần lượt tỷ lệ với 10 triệu chia cho giá: 100.000; 125.000; 166.667; 125.000; 100.000. Tổng 616.667 đơn vị cho 50 triệu đồng, tức giá vốn trung bình khoảng 81,1, thấp hơn giá trung bình số học là 84. Ví dụ này minh họa cơ chế, không bảo đảm lãi: nếu giá không hồi phục, bạn vẫn lỗ.", en: "Suppose each month you buy 10 million VND of an asset chosen for good reasons, over five consecutive months at prices of 100, 80, 60, 80 and 100. The units bought are 10 million divided by the price: 100,000; 125,000; 166,667; 125,000; 100,000. That is 616,667 units for 50 million VND, an average cost of about 81.1, below the arithmetic average price of 84. The example illustrates the mechanism and does not guarantee a profit: if prices never recover, you still lose." },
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
      id: "xstocks-okx", cat: "data", num: "08", read: 6, upd: "14/11/2026", fmt: { vi: "PDF · 7 trang", en: "PDF · 7 pages" },
      title: { vi: "Bảng sàng lọc cổ phiếu xStocks trên OKX: cách đọc", en: "OKX xStocks screening table: how to read it" },
      sum: { vi: "Tài liệu PDF phân loại các cổ phiếu token hóa trên OKX theo điểm, kèm hướng dẫn đọc và những giới hạn cần nhớ.", en: "A PDF that scores tokenised stocks on OKX, with a guide to reading it and the limits to keep in mind." },
      blocks: [
        { t: "dl", href: "docs/okx-xstocks-sang-loc-14-11-2026.pdf", vi: "Tải tài liệu PDF (7,8 MB)", en: "Download the PDF (7.8 MB)" },
        { t: "h", vi: "Tài liệu này là gì", en: "What this document is" },
        { t: "p", vi: "Đây là bảng sàng lọc và xếp điểm tương đối cho nhóm cổ phiếu token hóa (xStocks) được niêm yết trên OKX, lập vào ngày 14/11/2026. Danh sách token lấy từ OKX, số liệu tài chính lấy từ Yahoo Finance, mã biểu đồ đối chiếu với TradingView. Trang đầu của tài liệu ghi rõ: đây không phải khuyến nghị đầu tư.", en: "This is a relative screening and scoring table for tokenised stocks (xStocks) listed on OKX, prepared on 14 November 2026. The token list comes from OKX, financial data from Yahoo Finance and chart symbols were cross-checked with TradingView. The first page states clearly: this is not investment advice." },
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
            [{ vi: "Cờ đỏ", en: "Red flags" }, { vi: "Lỗ ròng, biên hoạt động âm, dòng tiền tự do âm, P/E trên 60 hoặc âm, P/S trên 30, nợ trên vốn trên 150%, vốn hóa dưới 2 tỷ USD", en: "Net loss, negative operating margin, negative free cash flow, P/E above 60 or negative, P/S above 30, debt-to-equity above 150%, market cap under USD 2bn" }],
          ] },
        { t: "h", vi: "Những giới hạn cần nhớ", en: "Limits to keep in mind" },
        { t: "ul", items: [
          { vi: "<b>Điểm cao không có nghĩa là an toàn.</b> Chính tài liệu cảnh báo nhóm bộ nhớ và lưu trữ có điểm cao vì lợi nhuận dự báo đang ở đỉnh chu kỳ, có thể là \"bẫy rẻ\". Trong rổ A, 30 trên 62 mã là bán dẫn và phần cứng nên dễ cùng tăng cùng giảm.", en: "<b>A high score does not mean safe.</b> The document itself warns that memory and storage names score high because forecast earnings are at a cycle peak, possibly a \"value trap\". In group A, 30 of 62 tickers are semiconductors and hardware, so they tend to rise and fall together." },
          { vi: "<b>Giá thấp không có nghĩa là rẻ.</b> Mã đang chạm đáy 52 tuần vẫn có thể giảm tiếp.", en: "<b>A low price does not mean cheap.</b> A ticker at its 52-week low can keep falling." },
          { vi: "<b>Token không phải cổ phiếu gốc.</b> Giá token có thể lệch giá cổ phiếu thật khi thị trường Mỹ đóng cửa; quyền cổ tức và quy đổi chưa được kiểm chứng trong tài liệu. Khả dụng tùy khu vực và loại tài khoản, và OKX có thể thay đổi danh sách.", en: "<b>A token is not the underlying share.</b> Token prices can deviate from the real share price when US markets are closed; dividend and conversion rights were not verified in the document. Availability depends on region and account type, and OKX may change the list." },
          { vi: "<b>Số liệu có ngày.</b> Dữ liệu lấy ngày 14/11/2026 và đã cũ theo thời gian. Mã nước ngoài báo cáo bằng tiền tệ khác USD chưa được kiểm tra độc lập.", en: "<b>The data is dated.</b> It was taken on 14 November 2026 and ages quickly. Foreign tickers reporting in non-USD currencies were not independently checked." },
        ] },
        { t: "h", vi: "Dùng tài liệu này như thế nào", en: "How to use it" },
        { t: "p", vi: "Dùng bảng như bước sàng lọc ban đầu để biết nên đọc kỹ doanh nghiệp nào, không phải danh sách để mua. Trước khi quyết định, hãy quay lại các tài liệu về nguyên tắc, phân bổ vốn và rủi ro trong thư viện này: quy mô vị thế, giới hạn tập trung theo ngành, và việc tiền này thuộc giỏ nào.", en: "Use the table as an initial screen to decide which companies deserve a closer read, not as a list to buy. Before deciding, return to the documents on principles, capital allocation and risk in this library: position size, sector concentration limits and which bucket the money belongs to." },
      ],
      take: [
        { vi: "Điểm là xếp hạng tương đối, không dự báo giá.", en: "The score is a relative ranking, not a price forecast." },
        { vi: "Cổ phiếu token hóa có rủi ro riêng: lệch giá, quyền lợi, khu vực, danh sách thay đổi.", en: "Tokenised stocks carry their own risks: price gaps, rights, region, list changes." },
        { vi: "Dữ liệu ngày 14/11/2026; hãy kiểm chứng lại trước khi dùng.", en: "Data is from 14 November 2026; verify again before using it." },
      ],
    },
  ];

  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const tx = o => (o && (o[lang()] || o.en)) || "";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let cat = "all", openId = null, lastFocus = null;

  /* ---------- lưới tài liệu ---------- */
  const renderFilters = () => {
    filters.innerHTML = "";
    [{ id: "all", vi: L.all.vi, en: L.all.en }, ...CATS].forEach(c => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "lib-chip" + (c.id === cat ? " on" : ""); b.dataset.cat = c.id;
      b.setAttribute("aria-pressed", String(c.id === cat)); b.textContent = tx(c);
      filters.appendChild(b);
    });
  };
  const catName = id => tx(CATS.find(c => c.id === id));
  const renderGrid = () => {
    grid.innerHTML = "";
    DOCS.filter(d => cat === "all" || d.cat === cat).forEach(d => {
      const a = document.createElement("article");
      a.className = "lib-card glass";
      a.innerHTML =
        `<div class="lib-top"><span class="lib-num" aria-hidden="true">${d.num}</span><span class="lib-cat">${esc(catName(d.cat))}</span></div>` +
        `<h3>${esc(tx(d.title))}</h3><p>${esc(tx(d.sum))}</p>` +
        `<ul class="lib-meta"><li>${esc(tx(d.fmt))}</li><li>${d.read} ${esc(tx(L.read))}</li><li>${esc(tx(L.upd))} ${d.upd}</li><li class="lib-free">${esc(tx(L.free))}</li></ul>` +
        `<button type="button" class="btn btn-ghost lib-open" data-doc="${d.id}">${esc(tx(L.open))}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`;
      grid.appendChild(a);
    });
  };

  /* ---------- trình đọc ---------- */
  const block = b => {
    switch (b.t) {
      case "h": return `<h3>${tx(b)}</h3>`;
      case "p": return `<p>${tx(b)}</p>`;
      case "note": return `<p class="lr-note">${tx(b)}</p>`;
      case "ul": return `<ul>${b.items.map(i => `<li>${tx(i)}</li>`).join("")}</ul>`;
      case "ol": return `<ol>${b.items.map(i => `<li>${tx(i)}</li>`).join("")}</ol>`;
      case "tbl": return `<div class="lr-tbl"><table><thead><tr>${b.head.map(h => `<th>${tx(h)}</th>`).join("")}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map(c => `<td>${tx(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      case "dl": return `<p class="lr-dl"><a class="btn btn-primary" href="${esc(b.href)}" target="_blank" rel="noopener" download>${tx(b)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 11l5 5 5-5M5 20h14"/></svg></a></p>`;
      default: return "";
    }
  };
  const renderDoc = () => {
    const i = DOCS.findIndex(d => d.id === openId); if (i < 0) return;
    const d = DOCS[i], p = DOCS[i - 1], n = DOCS[i + 1];
    body.innerHTML =
      `<header class="lr-head"><p class="eyebrow">${esc(catName(d.cat))}</p><h2 id="libRTitle">${esc(tx(d.title))}</h2>` +
      `<ul class="lib-meta"><li>${esc(tx(d.fmt))}</li><li>${d.read} ${esc(tx(L.read))}</li><li>${esc(tx(L.upd))} ${d.upd}</li><li class="lib-free">${esc(tx(L.free))}</li></ul></header>` +
      `<div class="lr-body">${d.blocks.map(block).join("")}</div>` +
      `<aside class="lr-take"><h3>${esc(tx(L.take))}</h3><ul>${d.take.map(t => `<li>${esc(tx(t))}</li>`).join("")}</ul></aside>` +
      `<p class="lr-disc">${esc(tx(L.disc))}</p>` +
      `<nav class="lr-nav" aria-label="Documents">` +
      (p ? `<button type="button" data-doc="${p.id}"><small>${esc(tx(L.prev))}</small><b>${esc(tx(p.title))}</b></button>` : `<span></span>`) +
      (n ? `<button type="button" data-doc="${n.id}" class="nx"><small>${esc(tx(L.next))}</small><b>${esc(tx(n.title))}</b></button>` : `<span></span>`) + `</nav>`;
    $("#libRBack").textContent = tx(L.back);
    $("#libRClose").setAttribute("aria-label", tx(L.close));
    reader.scrollTop = 0;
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
    if (!fromPop && /^#doc-/.test(location.hash)) { try { history.pushState({}, "", location.pathname + location.search + "#journey"); } catch { } }
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };

  filters.addEventListener("click", e => {
    const b = e.target.closest(".lib-chip"); if (!b) return;
    cat = b.dataset.cat; renderFilters(); renderGrid();
  });
  grid.addEventListener("click", e => { const b = e.target.closest("[data-doc]"); if (b) open(b.dataset.doc); });
  body.addEventListener("click", e => { const b = e.target.closest("[data-doc]"); if (b) { openId = b.dataset.doc; renderDoc(); try { history.replaceState({ doc: openId }, "", "#doc-" + openId); } catch { } body.focus({ preventScroll: true }); } });
  $("#libRClose").addEventListener("click", () => close());
  $("#libRBack").addEventListener("click", () => close());
  addEventListener("keydown", e => { if (e.key === "Escape" && !reader.hidden) close(); });
  addEventListener("popstate", () => { const m = /^#doc-(.+)$/.exec(location.hash); if (m) open(m[1], true); else close(true); });
  new MutationObserver(() => { renderFilters(); renderGrid(); if (!reader.hidden) renderDoc(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  renderFilters(); renderGrid();
  const m = /^#doc-(.+)$/.exec(location.hash); if (m) open(m[1], true);
})();
