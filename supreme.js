/* WISTONE CAPITAL — đăng ký Supreme Lounge (3 gói) và hiển thị gói đang dùng + số ngày còn lại.
   Giá do MÁY CHỦ tính (bảng supreme_offer: USD x tỷ giá; hàm create-payment); trang này chỉ hiển thị và gửi tên gói + mã giảm giá.
   Thanh toán VND qua payOS dùng cửa sổ QR WC.pay. Gói trọn đời: liên hệ (số tiền quá lớn cho một mã QR).
   Dùng bởi forum.js: WC.supreme.join(el, ctx) cho trang đăng ký, WC.supreme.bar(el, ctx) cho thanh thành viên. */
(function () {
  "use strict";
  const WC = (window.WC = window.WC || {});
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const vnd = n => Number(n).toLocaleString("vi-VN") + " đ";
  const usd = n => "$" + Number(n).toLocaleString("en-US");

  const T = {
    vi: {
      eyebrow: "SUPREME LOUNGE", head: "Đầu tư dài hạn không phải đi một mình", lead: "Supreme Lounge là cộng đồng riêng của WISTONE CAPITAL. Bạn học trực tiếp cách đội ngũ ADMIN đọc thị trường, chọn tài sản và giữ kỷ luật qua từng chu kỳ, cùng công cụ phân tích chỉ thành viên mới có.",
      early: "Vào càng sớm, bạn nhận càng nhiều: mọi chia sẻ, tài liệu, chỉ báo và buổi hướng dẫn mới trong suốt thời hạn gói đều thuộc về bạn. Thời gian đã qua thì không lấy lại được.",
      common: ["Vào Supreme Lounge: nhận thông báo trực tiếp và thảo luận cùng các thành viên", "Xem các điểm vào lệnh ADMIN chia sẻ khi chính họ đầu tư", "Kinh nghiệm, góc nhìn và tầm nhìn dài hạn được chia sẻ thường xuyên", "Định hướng danh mục theo xu hướng tương lai: bán dẫn, AI, phần cứng, y tế, chăm sóc sức khỏe", "Chỉ báo (indicator) do đội ngũ ADMIN phát triển, giúp tìm vùng giá trị cho đầu tư và đầu cơ", "Lớp học video theo lộ trình của đội ngũ ADMIN"],
      plan: { sp1: { name: "Supreme", dur: "1 năm", key: "10 buổi học nhóm", ind: "Chỉ báo dùng trong 1 năm", sub: "Bước vào cộng đồng, bắt đầu học có hệ thống" }, sp3: { name: "Supreme Elite", dur: "3 năm", key: "10 buổi học nhóm và 5 buổi làm việc 1:1", extra: "Gồm cả 10 buổi học nhóm của gói 1 năm", ind: "Chỉ báo dùng trong 3 năm", sub: "Đủ dài để đi qua một chu kỳ thị trường, chi phí mỗi năm thấp hơn" }, spl: { name: "Supreme Legacy", dur: "Trọn đời", key: "10 buổi học nhóm và 10 buổi làm việc 1:1", extra: "Gồm cả quyền lợi của gói 1 năm và 3 năm", ind: "Chỉ báo dùng không giới hạn thời hạn", sub: "Trả một lần, đồng hành trọn đời, có buổi hướng dẫn 1:1" } },
      tier: { sp1: { lv: "BẬC I", step: "Khởi đầu", motto: "Mỗi vị vua từng là một quân tốt dám bước lên.", alt: "Quân tốt mạ vàng in bóng vương miện", cta: "Mở khóa lộ trình của tôi" }, sp3: { lv: "BẬC II", step: "Bứt phá", motto: "Vàng không vội. Giá trị được tôi luyện qua thời gian.", alt: "Thỏi vàng nằm trên đá thô", cta: "Mở khóa tri thức của tôi" }, spl: { lv: "BẬC III", step: "Di sản", motto: "Người đi đến cuối ván cờ là người viết nên di sản.", alt: "Quân vua đứng giữa luồng sáng trên bàn cờ", cta: "Sở hữu tri thức trọn đời" } },
      cmpT: "So sánh quyền lợi ba gói", cmpS: "Gói cao hơn bao gồm toàn bộ quyền lợi của gói thấp hơn, không cộng dồn trùng lặp.", ladT: "Chọn tầm vóc của bạn", ladS: "Ba bậc, một hướng đi lên. Bậc càng cao, quyền lợi càng sâu và chi phí mỗi năm càng thấp.",
      rows: { acad: "Academy tặng kèm", grp: "Hướng dẫn nhóm", one: "Hướng dẫn 1:1", ind: "Chỉ báo của ADMIN", term: "Thời hạn Lounge", keep: "Không bao giờ phải gia hạn" },
      val: { sp1: { acad: "1 năm", grp: "10 buổi", ind: "1 năm", term: "1 năm" }, sp3: { acad: "3 năm", grp: "10 buổi (cùng 10 buổi của gói 1 năm)", one: "5 buổi làm việc 1:1", ind: "3 năm", term: "3 năm" }, spl: { acad: "Trọn đời", grp: "10 buổi (cùng 10 buổi của gói 1 năm)", one: "10 buổi làm việc 1:1", ind: "Không giới hạn", term: "Trọn đời", keep: "Trả một lần duy nhất" } },
      gift: { sp1: "Academy 1 năm", sp3: "Academy 3 năm", spl: "Academy trọn đời" }, giftK: "TẶNG KÈM", giftV: "trị giá {v}", giftL: "Toàn bộ kho tài liệu, không bao giờ phải gia hạn",
      gT: "Mỗi bậc Supreme đều tặng kèm Academy cùng thời hạn", gS: "Đăng ký Supreme là mở luôn toàn bộ kho tài liệu Academy, không phải mua riêng. Bậc càng cao, quà càng lớn.", gN: { sp1: "1 năm", sp3: "3 năm", spl: "Trọn đời" },
      crT: "Đang học Academy? Phần chưa dùng được trừ thẳng khi nâng cấp", crS: "Giá trị Academy còn lại được tính theo từng ngày bạn chưa dùng, trên đúng số tiền bạn đã trả, rồi trừ vào giá Supreme. Không mất ngày nào.",
      crMe: "Academy của bạn còn {d} ngày, trị giá {v}", crMeD: "Khoản này đã được trừ sẵn vào giá từng gói bên dưới. Sau khi nâng cấp, Academy của bạn chuyển thành quà tặng theo gói Supreme đã chọn.",
      crRow: "Bù trừ Academy còn {d} ngày", crBase: "Giá gói", crHow: "Xem cách tính", crPart: "Gói {p} mua ngày {d}, đã trả {v}: còn {u}/{n} ngày chưa dùng", crFree: "{n} ngày còn lại được tặng hoặc cấp tay nên không quy ra tiền", crPl: { m3: "3 tháng", m6: "6 tháng", y1: "12 tháng" },
      lockAt: "Có ở {n}", incl: "Mọi quyền lợi của {n} (gồm cả 10 buổi học nhóm), cộng thêm:", base: "6 quyền lợi nền tảng", baseAll: "Bao gồm 6 quyền lợi nền tảng",
      perDay: "≈ {v} mỗi ngày", upT: "Chỉ thêm {d} để lên Supreme Elite", upD: "Thêm 2 năm, 05 buổi đào tạo 1:1, quyền đăng bài và hỗ trợ danh mục đầu tư.", lifeBe: "Rẻ hơn gia hạn gói 1 năm từ năm thứ {n}", only: "CHỈ CÓ Ở BẬC III",
      ribbon: { sp3: "Giá trị tối ưu: chi phí mỗi năm thấp nhất", spl: "Đẳng cấp cao nhất" }, save: "Tiết kiệm khoảng {p}% mỗi năm so với gói 1 năm", perYear: "khoảng {v} mỗi năm",
      approx: "quy đổi từ {u} theo tỷ giá {r} đ/USD, thanh toán bằng VND", reg: "Mở khóa", renew: "Gia hạn", upTo: "Nâng lên {n}", topTier: "Bạn đang ở hạng cao nhất của Supreme (trọn đời). Không cần gia hạn hay nâng cấp.", pay: "Mở khóa · {p}", renewPay: "Gia hạn · {p}", contact: "Liên hệ để đăng ký", contactD: "Số tiền lớn nên xử lý trực tiếp: bạn liên hệ, chúng tôi hướng dẫn chuyển khoản và mở quyền thủ công.",
      vAsk: "Có mã giảm giá?", vLabel: "Mã giảm giá", vPh: "Nhập mã giảm giá", vApply: "Áp dụng", vRemove: "Bỏ mã", vOk: "Đã áp dụng mã {c}.", vSome: "Đã áp dụng mã {c} cho các gói phù hợp; gói khác giữ nguyên giá.",
      vInvalid: "Mã không hợp lệ.", vEmpty: "Hãy nhập mã giảm giá.", vExpired: "Mã đã hết hạn.", vExhausted: "Mã đã hết lượt dùng.", vUser: "Bạn đã dùng mã này rồi.", vPlan: "Mã không áp dụng cho gói Supreme này.", vMin: "Đơn chưa đủ điều kiện dùng mã.", vMany: "Nhập sai quá nhiều lần. Hãy thử lại sau 10 phút.", vNet: "Không kiểm tra được mã lúc này. Hãy thử lại.", vPP: "Mã này áp dụng khi trả bằng PayPal.", vPPOnly: "Mã USD chỉ dùng với nút PayPal. Bỏ mã nếu muốn trả bằng VND.",
      stT: "Cùng một mục tiêu, hai con đường", stS: "Tính trên bảng giá hiện tại. Các con số dưới đây chỉ là phép tính từ giá niêm yết, không phải lời hứa lợi nhuận.",
      stGain: "Khi bạn chọn đúng gói ngay từ đầu", stLoss: "Khi bạn chần chừ, hoặc chọn gói ngắn rồi gia hạn mãi",
      stSave3: "Chọn Supreme Elite 3 năm thay vì mua gói 1 năm 3 lần", stSave10: "Chọn Supreme Legacy trọn đời thay vì gia hạn gói 1 năm liên tục trong 10 năm", stSave9: "Chọn Supreme Legacy thay vì gia hạn gói 3 năm 4 lần (12 năm)", stSaveU: "tiết kiệm",
      stG1: "Gói Elite chỉ khoảng {v} mỗi năm, thấp hơn gói 1 năm {d} mỗi năm.", stG2: "Gói Legacy khoảng {v} mỗi ngày nếu bạn dùng 10 năm, và hòa vốn so với gói 1 năm liên tục sau {n} năm.", stG3: "Quyền lợi nhóm của gói thấp hơn được gộp sẵn khi bạn lên gói cao, không phải mua riêng.", stG4: "Mọi chia sẻ, tài liệu, chỉ báo và buổi hướng dẫn mới trong thời hạn đều thuộc về bạn.",
      stL1: "Mua gói 1 năm rồi gia hạn 3 lần: bạn trả thêm {a} so với gói 3 năm.", stL2: "Gia hạn gói 1 năm liên tục 10 năm: bạn trả thêm {b} so với gói trọn đời.", stL3: "Mỗi năm chờ là một năm không có điểm vào của ADMIN, chỉ báo và buổi hướng dẫn.", stL4: "Bạn chỉ nhận chia sẻ và tài liệu mới kể từ ngày tham gia; thời gian chờ không quay lại được.", stL5: "Giá tính theo tỷ giá {r} đ/USD. Khi tỷ giá hoặc bảng giá thay đổi, mức mới áp dụng cho đơn sau đó.",
      stCta: "Chọn gói của bạn", stCtaD: "Mỗi gói đều ghi rõ quyền lợi, điều khoản và cảnh báo rủi ro.",
      bnT: "Bạn sẽ thay đổi điều gì khi vào Supreme", bnS: "Học bằng video, áp dụng bằng kỷ luật. Mục tiêu là giúp bạn hiểu thị trường và tự ra quyết định tốt hơn, không phải hứa kết quả.",
      bn: [["Học có lộ trình", "Video bài bản của đội ngũ ADMIN, đi từ nền tảng đến chiến lược, học đến đâu chắc đến đó."], ["Dùng indicator đúng cách", "Biết dùng chỉ báo để lọc ra tài sản có giá trị thật, thay vì chạy theo biểu đồ."], ["Đọc dòng tiền tự do", "Phân tích tài sản qua dòng tiền tự do và xu hướng tương lai, để chuẩn bị trước cho chu kỳ giảm hoặc khủng hoảng."], ["Thoát bẫy FOMO", "Hiểu luật chơi để không mua đỉnh khi giá tăng nóng và không bán đáy khi đám đông hoảng loạn."], ["Làm chủ tham lam và sợ hãi", "Rèn kỷ luật mỗi ngày để cảm xúc không quyết định thay bạn."]],
      barT: "Tổng chi phí sau 12 năm", bar1: "Gia hạn gói 1 năm, 12 lần", bar3: "Gói 3 năm, 4 lần", barL: "Supreme Legacy, trả một lần",
      ack: "Tôi đã đọc và đồng ý với Điều khoản, Chính sách và quy định hoàn tiền, và hiểu rằng nội dung chỉ mang tính giáo dục, không phải khuyến nghị đầu tư.", terms: "Xem Điều khoản", ackNeed: "Hãy tích ô đồng ý trước khi đăng ký.",
      risk: "Nội dung và chỉ báo trong Supreme Lounge dùng để học tập và chia sẻ quan điểm của đội ngũ, không phải lời khuyên hay khuyến nghị mua bán bất kỳ tài sản nào, và không cam kết lợi nhuận. Đầu tư luôn có rủi ro mất vốn. Chỉ báo chỉ lưu hành nội bộ, không sao chép hay chia sẻ ra ngoài.",
      login: "Đăng nhập để đăng ký", loginD: "Bạn cần đăng nhập Google trước khi đăng ký.", closed: "Supreme Lounge đang tạm đóng đăng ký. Bạn có thể quay lại sau.", loadErr: "Chưa tải được bảng giá. Hãy tải lại trang.",
      ppBtn: "Thanh toán PayPal (USD)", ppNote: "Khách quốc tế: trả bằng PayPal, giá USD. Mã thưởng 1 triệu được quy đổi sang USD khi thanh toán.", ppErr: "Chưa tạo được đơn PayPal. Hãy thử lại.", ppCode: "Mã này chưa dùng được trên PayPal: ",
      creating: "Đang tạo mã…", err: "Chưa tạo được đơn thanh toán. Hãy thử lại.", errDown: "Thanh toán đang bảo trì. Hãy thử lại sau ít phút.", errOwned: "Bạn đã có gói Supreme trọn đời.", errMismatch: "Giá hiển thị và giá máy chủ không khớp. Hãy tải lại trang.", errClosed: "Đăng ký đang tạm đóng.", errPending: "Bạn đang có một mã QR nâng cấp chưa thanh toán. Hãy dùng mã đó, hoặc thử lại sau khoảng {m} phút khi mã cũ hết hạn.",
      meTitle: "Gói Supreme của bạn", left: "Còn", days: "ngày", lifeT: "Trọn đời", lifeD: "Không giới hạn thời hạn", expires: "Hết hạn ngày {d}", expired: "Gói đã hết hạn", expiredD: "Gia hạn để tiếp tục dùng Supreme Lounge và chỉ báo.", soon: "Sắp hết hạn", renewSum: "Gia hạn hoặc nâng cấp gói", perks: "Đặc quyền của bạn",
      checking: "Đang xác nhận thanh toán của bạn…", paidOk: "Thanh toán thành công. Gói Supreme của bạn đã được mở.", paidWait: "Chưa thấy xác nhận. Nếu bạn đã chuyển khoản, hệ thống sẽ tự mở khi nhận được tiền (thường trong vài phút).", doneBtn: "Vào Supreme Lounge",
    },
    en: {
      eyebrow: "SUPREME LOUNGE", head: "Long-term investing is not a solo journey", lead: "The Supreme Lounge is WISTONE CAPITAL's private community. Learn first-hand how the ADMIN team reads the market, picks assets and keeps discipline through every cycle, with analysis tools only members get.",
      early: "The earlier you join, the more you receive: every new share, document, indicator and session during your plan is yours. Time that has passed does not come back.",
      common: ["Access the Supreme Lounge: direct announcements and member discussion", "See the entry points the ADMIN shares when investing", "Shared experience, perspectives, views and long-term outlook", "Find a portfolio that fits future trends: semiconductors, AI, hardware, healthcare, wellness", "Trading indicators built by the ADMIN team, to find value zones for investing and speculating", "Learn through the ADMIN team's video content"],
      plan: { sp1: { name: "Supreme", dur: "1 year", key: "10 group sessions", ind: "Indicators for 1 year", sub: "Step into the community and start learning with a system" }, sp3: { name: "Supreme Elite", dur: "3 years", key: "10 group sessions and 5 private 1:1 sessions", extra: "Includes the 10 group sessions of the 1-year plan", ind: "Indicators for 3 years", sub: "Long enough to go through a market cycle, at a lower yearly cost" }, spl: { name: "Supreme Legacy", dur: "Lifetime", key: "10 group sessions and 10 private 1:1 sessions", extra: "Includes every benefit of the 1-year and 3-year plans", ind: "Indicators with no time limit", sub: "Pay once, stay for life, with one-on-one sessions" } },
      tier: { sp1: { lv: "TIER I", step: "Begin", motto: "Every king was once a pawn that dared to step forward.", alt: "A gold pawn casting a crown-shaped shadow", cta: "Unlock my learning path" }, sp3: { lv: "TIER II", step: "Break through", motto: "Gold is never in a hurry. Value is forged over time.", alt: "A gold bar resting on raw stone", cta: "Unlock my knowledge" }, spl: { lv: "TIER III", step: "Legacy", motto: "Whoever reaches the end of the game writes the legacy.", alt: "A king standing in a beam of light on a chessboard", cta: "Own the knowledge for life" } },
      cmpT: "Compare the three plans", cmpS: "A higher plan includes every benefit of the lower plans, with no double counting.", ladT: "Choose your stature", ladS: "Three tiers, one direction: up. The higher the tier, the deeper the benefits and the lower the cost per year.",
      rows: { acad: "Academy included", grp: "Group guidance", one: "One-on-one guidance", ind: "ADMIN indicators", term: "Lounge access", keep: "Never renew again" },
      val: { sp1: { acad: "1 year", grp: "10 sessions", ind: "1 year", term: "1 year" }, sp3: { acad: "3 years", grp: "10 sessions (the same 10 as the 1-year plan)", one: "5 private 1:1 sessions", ind: "3 years", term: "3 years" }, spl: { acad: "Lifetime", grp: "10 sessions (the same 10 as the 1-year plan)", one: "10 private 1:1 sessions", ind: "No time limit", term: "Lifetime", keep: "Pay once, only once" } },
      gift: { sp1: "Academy for 1 year", sp3: "Academy for 3 years", spl: "Academy for life" }, giftK: "INCLUDED GIFT", giftV: "worth {v}", giftL: "The whole document library, never renew again",
      gT: "Every Supreme tier includes Academy for the same term", gS: "Joining Supreme also unlocks the whole Academy library, no separate purchase. The higher the tier, the bigger the gift.", gN: { sp1: "1 year", sp3: "3 years", spl: "Lifetime" },
      crT: "Already on Academy? Your unused days are deducted when you upgrade", crS: "The remaining value of your Academy plan is worked out per unused day, on the amount you actually paid, and taken off the Supreme price. No day is lost.",
      crMe: "Your Academy has {d} days left, worth {v}", crMeD: "This is already deducted from each plan price below. After you upgrade, your Academy becomes the gift that comes with your Supreme plan.",
      crRow: "Academy credit, {d} days left", crBase: "Plan price", crHow: "How it is worked out", crPart: "{p} plan bought on {d}, paid {v}: {u}/{n} days unused", crFree: "{n} remaining days were gifted or granted, so they are not converted to money", crPl: { m3: "3-month", m6: "6-month", y1: "12-month" },
      lockAt: "In {n}", incl: "Everything in {n} (including the 10 group sessions), plus:", base: "6 core benefits", baseAll: "Includes the 6 core benefits",
      perDay: "≈ {v} per day", upT: "Only {d} more for Supreme Elite", upD: "Two more years, 5 one-on-one sessions, posting rights and portfolio support.", lifeBe: "Cheaper than renewing the 1-year plan from year {n}", only: "ONLY IN TIER III",
      ribbon: { sp3: "Optimal value: lowest yearly cost", spl: "Highest tier" }, save: "Save about {p}% per year vs the 1-year plan", perYear: "about {v} per year",
      approx: "converted from {u} at {r} VND/USD, paid in VND", reg: "Unlock", renew: "Renew", upTo: "Upgrade to {n}", topTier: "You hold the highest Supreme tier (lifetime). Nothing to renew or upgrade.", pay: "Unlock · {p}", renewPay: "Renew · {p}", contact: "Contact us to join", contactD: "Because of the large amount we handle this directly: contact us and we will guide the transfer and open access manually.",
      vAsk: "Have a discount code?", vLabel: "Discount code", vPh: "Enter discount code", vApply: "Apply", vRemove: "Remove", vOk: "Code {c} applied.", vSome: "Code {c} applied to eligible plans; other plans keep their price.",
      vInvalid: "Invalid code.", vEmpty: "Please enter a code.", vExpired: "This code has expired.", vExhausted: "This code has no uses left.", vUser: "You have already used this code.", vPlan: "This code does not apply to this Supreme plan.", vMin: "This order does not qualify for the code.", vMany: "Too many wrong attempts. Try again in 10 minutes.", vNet: "Could not check the code right now. Please retry.", vPP: "It applies when you pay with PayPal.", vPPOnly: "This code works with the PayPal button only. Remove it to pay in VND.",
      stT: "Same goal, two paths", stS: "Based on the current price list. Every figure below is arithmetic on the prices above, not a promise of returns.",
      stGain: "When you pick the right plan from the start", stLoss: "When you wait, or pick a short plan and keep renewing",
      stSave3: "Choose Supreme Elite (3 years) instead of buying the 1-year plan 3 times", stSave10: "Choose Supreme Legacy instead of renewing the 1-year plan for 10 years", stSave9: "Choose Supreme Legacy instead of renewing the 3-year plan 4 times (12 years)", stSaveU: "saved",
      stG1: "Elite costs about {v} a year, {d} a year less than the 1-year plan.", stG2: "Legacy is about {v} a day over 10 years and breaks even against renewing the 1-year plan after {n} years.", stG3: "Group-session benefits of lower plans are already included when you move up, no separate purchase.", stG4: "Every new share, document, indicator and session within your term is yours.",
      stL1: "Buying the 1-year plan and renewing 3 times: you pay {a} more than the 3-year plan.", stL2: "Renewing the 1-year plan for 10 years: you pay {b} more than the lifetime plan.", stL3: "Every year of waiting is a year without the ADMIN's entry points, the indicators and the guidance sessions.", stL4: "You only receive new shares and documents from the day you join; waiting time does not come back.", stL5: "Prices follow the rate of {r} VND/USD. If the rate or the price list changes, the new level applies to later orders.",
      stCta: "Choose your plan", stCtaD: "Every plan states its benefits, terms and risk warnings clearly.",
      bnT: "What changes for you inside Supreme", bnS: "Learn by video, apply with discipline. The aim is to help you understand the market, not to promise results.",
      bn: [["Learn by video", "Structured video content by the ADMIN team, taught as a path."], ["Use indicators well", "Learn to use indicators to find assets with real value."], ["Free-cash-flow analysis", "Receive asset analysis through free cash flow and future trends, to prepare for downtrends and market crises."], ["Avoid the FOMO trap", "Understand the rules of the game so you do not chase tops when prices surge."], ["Discipline over greed and fear", "Build the habit of discipline to control your own greed and fear."]],
      barT: "Total cost after 12 years", bar1: "Renewing the 1-year plan, 12 times", bar3: "3-year plan, 4 times", barL: "Supreme Legacy, paid once",
      ack: "I have read and agree to the Terms, Policy and refund rules, and understand the content is educational and not investment advice.", terms: "View Terms", ackNeed: "Please tick the agreement box before joining.",
      risk: "Content and indicators in the Supreme Lounge are for learning and for sharing the team's views. They are not advice or a recommendation to buy or sell any asset, and no profit is promised. Investing always carries a risk of losing capital. Indicators are internal only and must not be copied or shared.",
      login: "Sign in to join", loginD: "Please sign in with Google before joining.", closed: "Supreme Lounge registration is temporarily closed. Please check back later.", loadErr: "Could not load pricing. Please reload.",
      ppBtn: "Pay with PayPal (USD)", ppNote: "International customers: pay with PayPal in USD. A VND reward code is converted to USD at checkout.", ppErr: "Could not create the PayPal order. Please retry.", ppCode: "This code cannot be used with PayPal: ",
      creating: "Creating…", err: "Could not create the payment. Please retry.", errDown: "Payments are under maintenance. Please retry in a few minutes.", errOwned: "You already hold a lifetime Supreme plan.", errMismatch: "The displayed price and the server price differ. Please reload.", errClosed: "Registration is temporarily closed.", errPending: "You already have an unpaid upgrade QR code. Use it, or try again in about {m} minutes when it expires.",
      meTitle: "Your Supreme plan", left: "", days: "days left", lifeT: "Lifetime", lifeD: "No time limit", expires: "Expires {d}", expired: "Your plan has expired", expiredD: "Renew to keep using the Supreme Lounge and the indicators.", soon: "Expiring soon", renewSum: "Renew or upgrade your plan", perks: "Your privileges",
      checking: "Confirming your payment…", paidOk: "Payment received. Your Supreme plan is now open.", paidWait: "No confirmation yet. If you already transferred, access opens automatically once we receive it (usually within minutes).", doneBtn: "Enter the Supreme Lounge",
    },
  };
  const t = k => T[lang()][k];
  const REASON = { invalid: "vInvalid", empty: "vEmpty", expired: "vExpired", exhausted: "vExhausted", user_limit: "vUser", plan_not_allowed: "vPlan", min_amount: "vMin", too_many: "vMany" };
  const TIER = { sp1: "one", sp3: "three", spl: "life" }, RANK = { sp1: 1, sp3: 2, spl: 3 }, DAYS = { sp1: 365, sp3: 1095 };
  const GEM = {
    one: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3l7 6-7 12L5 9z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    three: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z" fill="currentColor" fill-opacity=".22" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    life: '<svg viewBox="0 0 32 24" width="26" height="20" aria-hidden="true"><path d="M3 8l6 5 7-9 7 9 6-5-3 13H6z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="3" cy="8" r="1.6" fill="currentColor"/><circle cx="16" cy="4" r="1.6" fill="currentColor"/><circle cx="29" cy="8" r="1.6" fill="currentColor"/></svg>',
  };
  const CHECK = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const GIFT = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="3.5" y="9" width="17" height="11.5" rx="1.6" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.7"/><path d="M2.5 9h19v-1.2a1.3 1.3 0 00-1.3-1.3H3.8a1.3 1.3 0 00-1.3 1.3zM12 6.5v14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 6.5C10.6 3.4 7 3 7 5.1c0 1.6 2.6 1.4 5 1.4zm0 0c1.4-3.1 5-3.5 5-1.4 0 1.6-2.6 1.4-5 1.4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  /* ---------- trạng thái ---------- */
  let ctx = null, host = null, offer = null, offerState = "idle", mine = undefined, shown = {}, ack = false, busy = "", err = "", banner = "";
  const vch = { text: "", applied: "", quote: null, usd: null, msg: "", kind: "", busy: false };   // usd: giá PayPal sau mã USD (chỉ tiếng Anh)
  let cq = null, acad = null, acadState = "idle", acadOffer = null;   // cq: báo giá có bù trừ Academy (máy chủ tính); acadOffer: giá Academy để ghi giá trị quà tặng
  const seen = new Set();
  const rvA = (k, d) => `data-rv="${k}" style="--d:${d || 0}ms"`;
  const rvC = k => "sp-rv" + (seen.has(k) ? " is-in" : "");
  const sbOf = () => ctx && ctx.sb;
  const vndOf = id => (offer ? Math.round((Number(offer["usd_" + id]) * Number(offer.rate)) / 1000) * 1000 : null);
  const quoted = id => { const q = vch.quote && vch.quote[id]; return q && q.discount > 0 ? q : null; };
  const qOf = id => { const a = vch.quote && vch.quote[id]; if (a && typeof a.total === "number") return a; const b = cq && cq[id]; return b && typeof b.total === "number" ? b : null; };
  const listOf = id => { const q = quoted(id); return q ? q.total + (q.credit || 0) : vndOf(id); };   // giá gói (sau mã giảm giá), CHƯA trừ Academy: dùng cho so sánh giữa các gói
  const creditOf = id => { const q = qOf(id); return q && q.credit > 0 ? q.credit : 0; };
  const priceOf = id => { const q = qOf(id); return q ? q.total : vndOf(id); };   // số tiền thực trả (đã trừ mã giảm giá và Academy), phải khớp máy chủ
  // Giá trị quà Academy theo giá bán 12 tháng hiện hành (giá thật khách phải trả nếu mua riêng), không dùng giá niêm yết gạch ngang.
  // Khách Việt mua Academy 12 tháng với mã TUHAOVIETNAM (tự gắn khi đăng nhập) chỉ 688.000 đ: quà được ghi đúng theo giá họ thực trả, không thổi phồng bằng giá gốc.
  // Giữ khớp VI_PROMO trong members.js và schema-v17. Nếu mã đó tắt, trang Academy và trang này cùng phải sửa số này.
  const VI_CAP = { m3: 668000, m6: 888000 };   // giá sau mã TUHAOVIETNAM của Bạc (6 tháng) và Vàng (3 năm)
  const acadPlan = k => { const o = acadOffer; if (!o) return 0; const end = o.promo_end ? new Date(o.promo_end + "T23:59:59+07:00").getTime() : 0; const v = Number(o.promo_end && end < Date.now() ? (o["price_" + k + "_list"] || o["price_" + k + "_sale"]) : o["price_" + k + "_sale"]); if (!(v > 0)) return 0; return lang() === "vi" ? Math.min(v, VI_CAP[k]) : v; };
  // Quà Academy 1 năm = 2 lần gói Bạc (6 tháng); quà Academy 3 năm = đúng gói Vàng (3 năm). Gói trọn đời: không ghi giá trị.
  const giftVal = id => id === "sp1" ? 2 * acadPlan("m3") : id === "sp3" ? acadPlan("m6") : 0;

  let ppOn = false;
  async function loadOffer() {
    if (offerState === "loading" || offerState === "ok") return;
    offerState = "loading";
    try { const r = await sbOf().from("supreme_offer").select("*").eq("id", 1).maybeSingle(); offer = r && r.data || null; offerState = offer ? "ok" : "err"; } catch (e) { offerState = "err"; }
    try { const a = await sbOf().from("offer").select("price_m3_sale,price_m3_list,price_m6_sale,price_m6_list,promo_end").eq("id", 1).maybeSingle(); acadOffer = a && a.data || null; } catch (e) { acadOffer = null; }
    try { const pp = await sbOf().from("offer").select("paypal_on").eq("id", 1).maybeSingle(); ppOn = !!(pp && pp.data && pp.data.paypal_on === true); } catch (e) { ppOn = false; }
    render(); loadCredit();
  }
  // Phần Academy còn lại quy ra tiền: máy chủ tính (create-payment, quote), trang chỉ hiển thị.
  async function loadCredit(force) {
    if (!ctx || !ctx.session || offerState !== "ok" || !offer || offer.open !== true) return;
    if (!force && (acadState === "loading" || acadState === "ok")) return;
    acadState = "loading";
    try {
      const { data, error } = await sbOf().functions.invoke("create-payment", { body: { quote: true, items: ["sp1", "sp3", "spl"] } });
      if (error || !data || !data.quote) throw new Error("net");
      cq = data.quote; acad = data.academy || null; acadState = "ok";
    } catch (e) { cq = null; acad = null; acadState = "err"; }
    render();
  }
  async function loadMine() {
    if (!ctx || !ctx.session) { mine = null; return; }
    try { const r = await sbOf().rpc("my_supreme"); mine = r && !r.error ? (r.data || null) : null; } catch (e) { mine = null; }
    try { if (window.WC && WC.own) { const live = mine && mine.plan && mine.active !== false && (mine.lifetime || new Date(mine.expires_at).getTime() > Date.now()); WC.own.set(live ? { s: mine.plan, se: mine.lifetime ? 0 : new Date(mine.expires_at).getTime() } : { s: "", se: -1 }); } } catch (e) { }
  }

  /* ---------- mã giảm giá ---------- */
  const normCode = s => String(s || "").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32);
  function clearV(msg, kind) { vch.applied = ""; vch.quote = null; vch.usd = null; vch.msg = msg || ""; vch.kind = msg ? (kind || "bad") : ""; }
  async function applyV(raw) {
    const code = normCode(raw); vch.text = code;
    if (!code) { clearV(t("vEmpty")); render(); return; }
    vch.busy = true; render();
    /* Khách tiếng Anh: thử mã USD qua PayPal trước (hỏi 1 gói; mã VND bị trả "invalid" thì đi tiếp đường VND như cũ). Mã THUONG... là mã VND, giữ đường VND. */
    if (lang() !== "vi" && ppOn && !/^THUONG/.test(code)) {
      try {
        const ask = async id => { const { data, error } = await sbOf().functions.invoke("paypal-pay", { body: { action: "quote", item: id, voucher: code } }); return error || !data ? null : data; };
        const first = await ask("sp1");
        if (first && (first.valid === true || (first.valid === false && first.reason !== "invalid"))) {
          const all = { sp1: first, sp3: await ask("sp3"), spl: await ask("spl") }, ok = {};
          Object.keys(all).forEach(id => { if (all[id] && all[id].valid === true) ok[id] = Number(all[id].total); });
          const n = Object.keys(ok).length;
          if (!n) clearV(t(REASON[first.reason] || "vInvalid"));
          else { vch.applied = code; vch.quote = null; vch.usd = ok; vch.kind = "ok"; vch.msg = fill(t(n < 3 ? "vSome" : "vOk"), { c: code }) + " " + t("vPP"); }
          vch.busy = false; render(); return;
        }
      } catch (e) { /* không hỏi được PayPal: dùng đường VND */ }
    }
    try {
      const { data, error } = await sbOf().functions.invoke("create-payment", { body: { quote: true, items: ["sp1", "sp3", "spl"], voucher: code } });
      if (error || !data || !data.quote) throw new Error("net");
      if (!data.valid) clearV(t(REASON[data.reason] || "vInvalid"));
      else { const n = Object.values(data.quote).filter(x => x && x.discount > 0).length; vch.usd = null; vch.applied = code; vch.quote = data.quote; vch.kind = "ok"; vch.msg = fill(t(n < 2 ? "vSome" : "vOk"), { c: code }); if (data.academy) acad = data.academy; }
    } catch (e) { clearV(t("vNet")); }
    vch.busy = false; render();
  }

  /* ---------- thanh toán PayPal (USD) cho Supreme: máy chủ (paypal-pay) báo giá rồi tạo đơn; trang chỉ so khớp số tiền trước khi chuyển sang PayPal ---------- */
  async function payPal(id) {
    if (busy) return; err = "";
    if (!ctx.session) { ctx.login && ctx.login(); return; }
    if (!ack) { err = t("ackNeed"); render(); const a = host && host.querySelector(".sp-ack"); if (a) a.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    busy = id; render();
    try {
      if (window.WC && WC.refClaim) await WC.refClaim(sbOf());
      const voucher = vch.applied || undefined;
      const qr = await sbOf().functions.invoke("paypal-pay", { body: { action: "quote", item: id, voucher } });
      const qd = qr && qr.data;
      if (qr.error || !qd || typeof qd.total !== "number") { let code = ""; try { const jb = await ((qr.error && qr.error.context) || {}).json(); code = jb.error || ""; } catch (e2) { } throw new Error(code || "x"); }
      if (voucher && qd.valid === false) { const ex = new Error("voucher"); ex.detail = qd.reason || ""; throw ex; }
      const { data, error } = await sbOf().functions.invoke("paypal-pay", { body: { action: "create", item: id, voucher } });
      if (error || !data || !data.approveUrl) {
        let code = "", detail = ""; try { const jb = await ((error && error.context) || {}).json(); code = jb.error || ""; detail = jb.reason ? String(jb.reason).slice(0, 40) : ""; } catch (e2) { }
        const ex = new Error(code || "x"); ex.detail = detail; throw ex;
      }
      if (Number(data.amount) !== Number(qd.total)) throw new Error("price_mismatch");   // lệch giá: KHÔNG chuyển sang PayPal
      if (!/^https:\/\/[a-z0-9.-]*paypal\.com\//i.test(data.approveUrl)) throw new Error("bad_url");
      location.href = data.approveUrl;
    } catch (e) {
      busy = "";
      if (e.message === "voucher") err = t("ppCode") + (e.detail ? "(" + e.detail + ")" : "");
      else err = e.message === "already_owned" ? t("errOwned") : e.message === "price_mismatch" ? t("errMismatch") : e.message === "supreme_closed" ? t("errClosed") : /^(paypal|paypal_auth|paypal_test_mode|server|supreme_not_configured|offer_not_configured)$/.test(e.message) ? t("errDown") : t("ppErr");
      render();
    }
  }
  /* ---------- thanh toán ---------- */
  async function buy(id) {
    if (busy) return; err = "";
    if (!ctx.session) { ctx.login && ctx.login(); return; }
    if (!ack) { err = t("ackNeed"); render(); const a = host && host.querySelector(".sp-ack"); if (a) a.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
    if (vch.usd) { err = t("vPPOnly"); render(); return; }   // mã USD không dùng cho đơn VND: không để khách trả giá đầy đủ mà tưởng đã giảm
    busy = id; render();
    try { sessionStorage.setItem("wc_after", /learn\.html$/.test(location.pathname) ? "learn.html" : "forum.html"); } catch (e2) { }
    try {
      if (window.WC && WC.refClaim) await WC.refClaim(sbOf());
      const { data, error } = await sbOf().functions.invoke("create-payment", { body: { item: id, voucher: vch.applied || undefined } });
      if (error || !data || !data.checkoutUrl) {
        let code = "", detail = ""; try { const jb = await ((error && error.context) || {}).json(); code = jb.error || ""; detail = jb.reason ? String(jb.reason).slice(0, 40) : jb.wait ? String(Math.max(1, Math.ceil(Number(jb.wait) / 60))) : ""; } catch (e2) { }
        const ex = new Error(code || "x"); ex.detail = detail; throw ex;
      }
      if (Number(data.amount) !== Number(priceOf(id))) throw new Error("price_mismatch");   // lệch giá: KHÔNG chuyển sang trả tiền
      if (WC.pay && data.qrCode) {
        busy = ""; render();
        WC.pay.open({ data, sb: sbOf(), lang, okText: l => t("doneBtn"), onPaid: async () => { await new Promise(r => setTimeout(r, 900)); await refresh(); banner = "paidOk"; clearV(""); vch.text = ""; render(); loadCredit(true); ctx.reload && ctx.reload(); }, onRetry: () => buy(id) });
        return;
      }
      location.href = data.checkoutUrl;   // không có mã QR: chuyển sang trang payOS (không giả lập thành công)
    } catch (e) {
      busy = "";
      if (e.message === "price_mismatch") loadCredit(true);   // giá đổi (ví dụ thêm một ngày Academy đã trôi qua): lấy lại báo giá
      if (e.message === "voucher") { clearV(t(REASON[e.detail] || "vInvalid")); err = vch.msg; }
      else err = e.message === "pending_upgrade" ? fill(t("errPending"), { m: e.detail || 15 }) : e.message === "already_owned" ? t("errOwned") : e.message === "price_mismatch" ? t("errMismatch") : e.message === "supreme_closed" ? t("errClosed") : /^(payos|server|supreme_not_configured)$/.test(e.message) ? t("errDown") : t("err");
      render();
    }
  }

  /* ---------- giao diện: trang đăng ký ---------- */
  const LOCK = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8 11V8a4 4 0 018 0v3" fill="none" stroke="currentColor" stroke-width="1.9"/></svg>';
  const IMG = { sp1: "img/sp/tier-1.webp", sp3: "img/sp/tier-2.webp", spl: "img/sp/tier-3.webp" };
  function ladderHtml() {
    const L = T[lang()].tier;
    return `<div class="sp-ladder ${rvC("lad")}" ${rvA("lad")}><h3>${esc(t("ladT"))}</h3><p>${esc(t("ladS"))}</p><ol>${["sp1", "sp3", "spl"].map((id, k) => `<li class="is-${TIER[id]}"><i>${["I", "II", "III"][k]}</i><span><b>${esc(L[id].step)}</b><em>${esc(T[lang()].plan[id].name)}</em></span></li>`).join("")}</ol></div>`;
  }
  function giftHtml() {
    const N = T[lang()].gN, me = acad && acad.credit > 0;
    return `<section class="sp-gifts ${rvC("gifts")}" ${rvA("gifts")} aria-labelledby="spGf"><div class="sp-gf-h"><span class="sp-gift-i" aria-hidden="true">${GIFT}</span><div><h3 id="spGf">${esc(t("gT"))}</h3><p>${esc(t("gS"))}</p></div></div>
      <ol class="sp-gf-l">${["sp1", "sp3", "spl"].map((id, k) => { const gv = giftVal(id); return `<li class="is-${TIER[id]}"><i>${["I", "II", "III"][k]}</i><span><small>${esc(T[lang()].plan[id].name)}</small><b>Academy · ${esc(N[id])}</b><em>${esc(id === "spl" ? t("giftL") : gv ? fill(t("giftV"), { v: vnd(gv) }) : "")}</em></span></li>`; }).join("")}</ol>
      <div class="sp-cred${me ? " is-me" : ""}"><b>${esc(me ? fill(t("crMe"), { d: Math.floor(acad.days), v: vnd(acad.credit) }) : t("crT"))}</b><span>${esc(me ? t("crMeD") : t("crS"))}</span>${me ? credDetail() : ""}</div></section>`;
  }
  function credDetail() {
    const parts = (acad && Array.isArray(acad.parts)) ? acad.parts : [], loc = lang() === "vi" ? "vi-VN" : "en-GB";
    const money = x => x.currency === "USD" ? usd(x.paid) : vnd(x.paid);
    const li = parts.map(x => `<li><span>${esc(fill(t("crPart"), { p: T[lang()].crPl[x.item] || x.item, d: new Date(x.paid_at).toLocaleDateString(loc), v: money(x), u: Math.floor(x.unused), n: x.days }))}</span><b>${esc(vnd(x.value))}</b></li>`);
    const free = Math.floor((acad.left || 0) - (acad.days || 0));
    if (free >= 1) li.push(`<li class="is-free"><span>${esc(fill(t("crFree"), { n: free }))}</span><b>0 đ</b></li>`);
    return li.length ? `<details class="sp-cred-d"><summary>${esc(t("crHow"))}</summary><ul>${li.join("")}</ul></details>` : "";
  }
  function cardHtml(id, own) {
    const P = T[lang()].plan[id], L = T[lang()].tier[id], R = T[lang()].rows, V = T[lang()].val[id], tier = TIER[id], v = vndOf(id), pay = priceOf(id), cur = listOf(id), q = quoted(id), cr = creditOf(id);
    const ribbon = T[lang()].ribbon[id] ? `<span class="sp-ribbon">${esc(T[lang()].ribbon[id])}</span>` : "";
    let save = "";
    if (id === "sp3" && offer) { const p = Math.round((1 - (Number(offer.usd_sp3) / 3) / Number(offer.usd_sp1)) * 100); if (p > 0) save = `<p class="sp-save">${esc(fill(t("save"), { p }))}</p>`; }
    if (id === "spl" && offer) { const p1 = listOf("sp1"); if (p1 > 0 && cur > 0) save = `<p class="sp-save">${esc(fill(t("lifeBe"), { n: Math.ceil(cur / p1) }))}</p>`; }
    const pd = v != null && DAYS[id] ? `<span class="sp-pd">${esc(fill(t("perDay"), { v: vnd(Math.round(cur / DAYS[id] / 100) * 100) }))}</span>` : "";
    const priceHtml = v == null ? "" : `<p class="sp-price"><span class="mb-num sp-num" data-id="${id}" data-val="${pay}"><span class="mb-num-v" aria-hidden="true">${esc(vnd(pay))}</span><span class="sr-only">${esc(vnd(pay))}</span></span></p>${q || cr ? `<p class="sp-was"><del>${esc(vnd(v))}</del>${q ? `<b>−${esc(vnd(q.discount))}</b>` : ""}</p>` : ""}${cr ? `<p class="sp-cr"><b>−${esc(vnd(cr))}</b><span>${esc(fill(t("crRow"), { d: Math.floor((acad && acad.days) || 0) }))}</span></p>` : ""}<p class="sp-usd">${pd}${esc(fill(t("approx"), { u: usd(offer["usd_" + id]), r: Number(offer.rate).toLocaleString("vi-VN") }))}</p>`;
    const lockName = T[lang()].plan.spl.name;
    const row = k => V[k] ? `<li class="sp-row${k === "one" || k === "keep" ? " is-x" : ""}">${CHECK}<span><small>${esc(R[k])}</small><b>${esc(V[k])}</b></span></li>`
      : `<li class="sp-row is-lock">${LOCK}<span><small>${esc(R[k])}</small><b>${esc(fill(t("lockAt"), { n: lockName }))}</b></span></li>`;
    const SPB = window.WC_SPB, sg = SPB && SPB.sessionGift(id, lang()), sgHtml = sg ? `<li class="spb-gift">${CHECK}<span><small>${esc(sg.k)}</small><b>${esc(sg.n)}</b><em>${esc(sg.v)}</em></span></li>` : "", rows = sgHtml + ["term", "keep"].map(row).join("") + (SPB ? SPB.shown(id).filter(i => i.kind === "new").map(i => `<li class="sp-row is-x">${CHECK}<span><b>${esc(SPB.text(i, id, lang()))}</b></span></li>`).join("") : "");
    const gv = giftVal(id), gift = `<div class="sp-gift is-${tier}"><span class="sp-gift-i" aria-hidden="true">${GIFT}</span><span class="sp-gift-t"><small>${esc(t("giftK"))}</small><b>${esc(T[lang()].gift[id])}</b><em>${esc(id === "spl" ? t("giftL") : gv ? fill(t("giftV"), { v: vnd(gv) }) : t("giftL"))}</em></span></div>`;
    const below = id === "sp3" ? T[lang()].plan.sp1.name : id === "spl" ? T[lang()].plan.sp3.name : "";
    const base = `<details class="sp-base"><summary>${esc(id === "sp1" ? t("base") : t("baseAll"))}</summary><ul class="sp-perks">${(window.WC_SPB ? window.WC_SPB.own("sp1").filter(i => i.kind === "base").map(i => window.WC_SPB.text(i, "sp1", lang())) : T[lang()].common).map(x => `<li>${CHECK}<span>${esc(x)}</span></li>`).join("")}</ul></details>`;
    const up = id === "sp1" && listOf("sp3") > cur ? `<p class="sp-up"><b>${esc(fill(t("upT"), { d: vnd(listOf("sp3") - cur) }))}</b><span>${esc(t("upD"))}</span></p>` : "";
    const act = `<button type="button" class="btn sp-buy" data-buy="${id}"${busy ? " disabled" : ""}>${esc(busy === id ? t("creating") : own && id === mine.plan ? t("renew") : own && RANK[id] > (RANK[mine.plan] || 0) ? fill(t("upTo"), { n: T[lang()].plan[id].name }) : L.cta)}</button>`;
    const lifeOwn = own && mine && mine.lifetime;
    const actPP = ppOn && offer && Number(offer["usd_" + id]) > 0 && !lifeOwn ? `<button type="button" class="btn sp-pp" data-pp="${id}"${busy ? " disabled" : ""}>${esc(t("ppBtn"))} · ${esc(usd(vch.usd && vch.usd[id] != null ? vch.usd[id] : offer["usd_" + id]))}</button><p class="sp-ppn">${esc(t("ppNote"))}</p>` : "";
    return `<article class="sp-card is-${tier} ${rvC("c-" + id)}" data-id="${id}" ${rvA("c-" + id, { sp1: 0, sp3: 120, spl: 240 }[id])}><i class="sp-glow" aria-hidden="true"></i>
      <figure class="sp-art"><img src="${IMG[id]}" alt="${esc(L.alt)}" width="760" height="400" decoding="async"><span class="sp-lv">${esc(L.lv)}</span><figcaption>${esc(L.motto)}</figcaption></figure>
      <div class="sp-top"><span class="sp-gem">${GEM[tier]}</span><span class="sp-dur">${esc(P.dur)}</span>${ribbon}</div><h3 class="sp-name">${esc(P.name)}</h3><p class="sp-sub">${esc(P.sub)}</p>${priceHtml}${save}${gift}
      ${below ? `<p class="sp-inc">${esc(fill(t("incl"), { n: below }))}</p>` : ""}<ul class="sp-rows">${rows}</ul>${base}${up}${act}${actPP}</article>`;
  }
  const stNum = (key, v) => `<span class="mb-num sp-stn" data-k="${key}" data-val="${v}"><span class="mb-num-v" aria-hidden="true">${esc(vnd(v))}</span><span class="sr-only">${esc(vnd(v))}</span></span>`;
  const BN_ICON = [
    '<path d="M8 5.5v13l11-6.5z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    '<path d="M4 18l5-6 4 3 7-9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="6" r="1.6" fill="currentColor"/>',
    '<path d="M3 12c3-6 6-6 9 0s6 6 9 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
    '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" fill="currentColor" fill-opacity=".2" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8.5 12l2.5 2.5L15.5 10" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
  ];
  function learnHtml() {
    const items = T[lang()].bn || [];
    return `<section class="sp-learn ${rvC("learn")}" ${rvA("learn")} aria-labelledby="spLn"><h3 id="spLn">${esc(t("bnT"))}</h3><p class="sp-ln-s">${esc(t("bnS"))}</p><ul class="sp-ln-g">${items.map((x, i) => `<li class="sp-ln-c ${rvC("ln" + i)}" ${rvA("ln" + i, 90 * i)}><span class="sp-ln-i"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">${BN_ICON[i] || ""}</svg></span><h4>${esc(x[0])}</h4><p>${esc(x[1])}</p></li>`).join("")}</ul></section>`;
  }
  function stakesHtml() {
    if (!offer || offer.open !== true) return "";
    const p1 = listOf("sp1"), p3 = listOf("sp3"), pl = listOf("spl");
    if (!(p1 > 0 && p3 > 0 && pl > 0)) return "";
    const a = 3 * p1 - p3, b = 10 * p1 - pl, c = 4 * p3 - pl, perY3 = Math.round(p3 / 3 / 1000) * 1000, dY = p1 - perY3, perDay = Math.round(pl / 3650 / 100) * 100, be = Math.ceil(pl / p1);
    const cards = [[a, "stSave3", "three"], [b, "stSave10", "life"], [c, "stSave9", "life"]].filter(x => x[0] > 0)
      .map((x, i) => `<div class="sp-sv is-${x[2]} ${rvC("sv" + i)}" ${rvA("sv" + i, 120 * i)}><p>${esc(t(x[1]))}</p><b>${stNum(x[1], x[0])}</b><span>${esc(t("stSaveU"))}</span></div>`).join("");
    const g = [fill(t("stG1"), { v: vnd(perY3), d: vnd(dY) }), fill(t("stG2"), { v: vnd(perDay), n: be }), t("stG3"), t("stG4")];
    const l = [a > 0 ? fill(t("stL1"), { a: vnd(a) }) : "", b > 0 ? fill(t("stL2"), { b: vnd(b) }) : "", t("stL3"), t("stL4"), fill(t("stL5"), { r: Number(offer.rate).toLocaleString("vi-VN") })].filter(Boolean);
    const CROSS = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
    return `<section class="sp-stakes ${rvC("st")}" ${rvA("st")} aria-labelledby="spSt"><h3 id="spSt">${esc(t("stT"))}</h3><p class="sp-st-s">${esc(t("stS"))}</p>
      <div class="sp-svs">${cards}</div>${barsHtml(p1, p3, pl)}
      <div class="sp-vs"><div class="sp-gain"><h4>${esc(t("stGain"))}</h4><ul>${g.map(x => `<li>${CHECK}<span>${esc(x)}</span></li>`).join("")}</ul></div>
      <div class="sp-loss"><h4>${esc(t("stLoss"))}</h4><ul>${l.map(x => `<li>${CROSS}<span>${esc(x)}</span></li>`).join("")}</ul></div></div>
      <p class="sp-st-cta"><a class="btn sp-buy sp-go" href="#spPlans" data-go>${esc(t("stCta"))}</a><span>${esc(t("stCtaD"))}</span></p></section>`;
  }
  function barsHtml(p1, p3, pl) {
    const rows = [[t("bar1"), 12 * p1, "r"], [t("bar3"), 4 * p3, "b"], [t("barL"), pl, "g"]], mx = Math.max(...rows.map(r => r[1]));
    return `<div class="sp-bars ${rvC("bars")}" ${rvA("bars")}><h4>${esc(t("barT"))}</h4>${rows.map((r, i) => `<div class="sp-bar-r is-${r[2]}"><span class="sp-bl">${esc(r[0])}</span><span class="sp-bt"><i style="--w:${(r[1] / mx * 100).toFixed(1)}%;--bd:${i * 140}ms"></i></span><b class="sp-bv">${esc(vnd(r[1]))}</b></div>`).join("")}</div>`;
  }
  let stShown = {}, stIo = null, rvIo = null;
  function runReveal() {
    if (!host) return; host.classList.add("sp-js");
    const els = [...host.querySelectorAll(".sp-rv:not(.is-in)")]; if (!els.length) return;
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) { els.forEach(e => { e.classList.add("is-in"); seen.add(e.dataset.rv); }); return; }
    if (rvIo) rvIo.disconnect();
    rvIo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("is-in"); seen.add(e.target.dataset.rv); rvIo.unobserve(e.target); } }), { threshold: .12, rootMargin: "0px 0px -6% 0px" });
    els.forEach(e => rvIo.observe(e));
  }
  function runStakes() {
    if (!host) return;
    const els = [...host.querySelectorAll(".sp-stn")]; if (!els.length) return;
    const go = el => { const k = el.dataset.k, to = Number(el.dataset.val); if (stShown[k] === to) return; stShown[k] = to; WC.countUp ? WC.countUp(el, to, { from: 0, fmt: vnd, step: 1000, dur: 1600 }) : 0; };
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) { els.forEach(el => { stShown[el.dataset.k] = Number(el.dataset.val); }); return; }
    if (stIo) stIo.disconnect();
    stIo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { go(e.target); stIo.unobserve(e.target); } }), { threshold: .4 });
    els.forEach(el => { if (stShown[el.dataset.k] === Number(el.dataset.val)) return; stIo.observe(el); });
  }
  function voucherHtml() {
    return `<div class="sp-v"><label class="sp-vt" for="spVc">${esc(t("vAsk"))}</label>${vch.applied
      ? `<span class="sp-vchip"><span>${esc(t("vLabel"))}</span><code>${esc(vch.applied)}</code><button type="button" data-vx>${esc(t("vRemove"))}</button></span>`
      : `<form class="sp-vf" data-vf novalidate><input id="spVc" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="32" placeholder="${esc(t("vPh"))}" value="${esc(vch.text)}"><button type="submit" class="btn btn-ghost"${vch.busy ? " disabled" : ""}>${esc(t("vApply"))}</button></form>`}
      <p class="sp-vm${vch.kind ? " is-" + vch.kind : ""}" role="status" aria-live="polite">${esc(vch.msg)}</p>${vch.applied ? `<span class="vc-hint" data-vc-code="${esc(vch.applied)}"></span>` : ""}</div>`;
  }
  function joinHtml() {
    const own = !!(mine && mine.plan);
    let body;
    if (offerState === "err") body = `<p class="sp-note is-bad" role="alert">${esc(t("loadErr"))}</p>`;
    else if (offerState !== "ok") body = `<p class="sp-note">…</p>`;
    else if (offer.open !== true) body = `<p class="sp-note">${esc(t("closed"))}</p>`;
    else {
      const rank = own ? RANK[mine.plan] || 0 : 0;
      // Đang là thành viên Supreme còn hạn: chỉ hiện gói CAO hơn (và gói đang có khi còn dưới 30 ngày). Hết hạn thì hiện đủ để gia hạn.
      const live = own && mine.active !== false && (mine.lifetime || daysLeft(mine.expires_at) > 0);
      const ids = ["sp1", "sp3", "spl"].filter(id => !live || RANK[id] > rank || (id === mine.plan && !mine.lifetime && daysLeft(mine.expires_at) <= 30));
      body = !ids.length ? `<p class="sp-note">${esc(t("topTier"))}</p>` : `${live ? "" : (window.WC_SPB ? window.WC_SPB.painsHtml(lang()) : learnHtml()) + stakesHtml() + ladderHtml()}${window.WC_SPB ? window.WC_SPB.sessionHtml(lang(), "spPlans") : ""}${giftHtml()}<div class="sp-plans${ids.length < 3 ? " is-" + ids.length : ""}" id="spPlans">${ids.map(id => cardHtml(id, own)).join("")}</div>
        ${ctx.session ? voucherHtml() : `<p class="sp-login"><button type="button" class="btn btn-primary" data-login>${esc(t("login"))}</button><span>${esc(t("loginD"))}</span></p>`}
        ${window.WC_SPB && ids.length > 1 ? `<section class="spb-sec" aria-labelledby="spbH"><h3 id="spbH">${esc(t("cmpT"))}</h3><p class="spb-s">${esc(t("cmpS"))}</p>${window.WC_SPB.matrixHtml(lang())}</section>` : ""}
        <label class="sp-ack"><input type="checkbox" data-ack${ack ? " checked" : ""}><span>${esc(t("ack"))} <a href="terms.html" target="_blank" rel="noopener">${esc(t("terms"))}</a></span></label>
        ${err ? `<p class="sp-err" role="alert">${esc(err)}</p>` : ""}`;
    }
    return `<section class="sp-join" aria-labelledby="spH"><header class="sp-head ${rvC("head")}" ${rvA("head")}><p class="sp-eyebrow">${esc(t("eyebrow"))}</p><h2 id="spH">${esc(t("head"))}</h2><p class="sp-lead">${esc(t("lead"))}</p><p class="sp-early">${esc(t("early"))}</p></header>${banner ? `<p class="sp-banner" role="status">${esc(t(banner))}</p>` : ""}${body}<p class="sp-risk">${esc(t("risk"))}</p></section>`;
  }
  function runNums() {
    if (!host || !WC.countUp) return;
    host.querySelectorAll(".sp-num").forEach(el => {
      const id = el.dataset.id, to = Number(el.dataset.val), from = shown[id] == null ? Math.round(to * 0.6 / 1000) * 1000 : shown[id];
      shown[id] = to; WC.countUp(el, to, { from, fmt: vnd, step: 1000, dur: 900 });
    });
  }
  let vcDone = false;   // mã từ thử thách ("Dùng ngay"): ?vc=MÃ
  function render() {
    if (!vcDone && ctx && ctx.session && offerState === "ok" && !vch.applied && !vch.busy) { const c = new URLSearchParams(location.search).get("vc"); if (c) { vcDone = true; setTimeout(() => applyV(c), 0); } }
    if (!host || !host.isConnected) return;
    const f = document.activeElement && document.activeElement.id === "spVc" ? document.activeElement : null; const keep = f ? [f.selectionStart, f.selectionEnd] : null;
    host.innerHTML = joinHtml(); runNums(); runStakes(); runReveal(); if (window.WC_SPB) window.WC_SPB.observe(host);
    if (keep) { const i = host.querySelector("#spVc"); if (i) { i.focus(); try { i.setSelectionRange(keep[0], keep[1]); } catch (e) { } } }
  }
  function onClick(e) {
    const pb = e.target.closest("[data-pp]"); if (pb) { e.preventDefault(); payPal(pb.dataset.pp); return; }
    const b = e.target.closest("[data-buy]"); if (b) { e.preventDefault(); buy(b.dataset.buy); return; }
    if (e.target.closest("[data-vx]")) { clearV(""); vch.text = ""; render(); return; }
    if (e.target.closest("[data-login]")) { ctx.login && ctx.login(); return; }
    const gt = e.target.closest("[data-go]"); if (gt) { e.preventDefault(); const pl = host.querySelector("#spPlans"); if (pl) pl.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }
  function onSubmit(e) { if (e.target.matches("[data-vf]")) { e.preventDefault(); const i = host.querySelector("#spVc"); applyV(i ? i.value : vch.text); } }
  function onChange(e) { if (e.target.matches("[data-ack]")) { ack = e.target.checked; if (ack) err = ""; render(); } }
  function onInput(e) { if (e.target.id === "spVc") vch.text = e.target.value; }

  async function refresh() { await loadMine(); }
  const wired = new WeakSet();
  function join(el, c) {
    ctx = c; host = el; if (!el) return;
    if (!wired.has(el)) { wired.add(el);
      const fine = matchMedia("(hover: hover) and (pointer: fine)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (fine) {
        el.addEventListener("pointermove", e => { const c = e.target.closest && e.target.closest(".sp-card"); if (!c) return; const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; c.style.setProperty("--mx", x + "px"); c.style.setProperty("--my", y + "px"); c.style.setProperty("--ry", ((x / r.width - .5) * 5).toFixed(2) + "deg"); c.style.setProperty("--rx", ((.5 - y / r.height) * 4).toFixed(2) + "deg"); });
        el.addEventListener("pointerout", e => { const c = e.target.closest && e.target.closest(".sp-card"); if (c && !c.contains(e.relatedTarget)) { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); } });
      } el.addEventListener("click", onClick); el.addEventListener("submit", onSubmit); el.addEventListener("change", onChange); el.addEventListener("input", onInput); }
    render(); loadOffer(); loadCredit();
    if (mine === undefined && c && c.session) loadMine().then(() => { if (host === el) render(); });   // biết gói đang có để không chào bán lại
  }

  /* ---------- thanh thành viên: gói, số ngày còn lại, đặc quyền ---------- */
  function daysLeft(exp) { return Math.max(0, Math.ceil((new Date(exp).getTime() - Date.now()) / 864e5)); }
  async function bar(el, c) {
    ctx = c; if (!el) return;
    if (mine === undefined) { await loadMine(); if (!el.isConnected) return; }
    el.innerHTML = barHtml();
    const n = el.querySelector(".sp-left-n"); if (n && WC.countUp) WC.countUp(n, Number(n.dataset.val), { from: 0, fmt: x => String(x), step: 1, dur: 1100 });
    const rn = document.getElementById("spRenew");
    if (rn) { rn.hidden = !(mine && mine.plan && !mine.lifetime); const s = rn.querySelector("summary"); if (s) s.textContent = t("renewSum"); }
  }
  function barHtml() {
    if (!mine || !mine.plan) return "";
    const id = mine.plan, P = T[lang()].plan[id], tier = TIER[id];
    const total = DAYS[id] || 0, left = mine.lifetime ? null : daysLeft(mine.expires_at), live = mine.active !== false;
    const pct = mine.lifetime ? 100 : Math.max(0, Math.min(100, total ? (left / Math.max(total, left)) * 100 : 0));
    const state = mine.lifetime ? `<div class="sp-left"><b class="sp-inf" aria-hidden="true">∞</b><div><b>${esc(t("lifeT"))}</b><span>${esc(t("lifeD"))}</span></div></div>`
      : live ? `<div class="sp-left"><b class="sp-left-n" data-val="${left}">${left}</b><div><b>${esc(lang() === "vi" ? t("left") + " " + t("days") : t("days"))}</b><span>${esc(fill(t("expires"), { d: new Date(mine.expires_at).toLocaleDateString(lang() === "vi" ? "vi-VN" : "en-GB") }))}${left <= 30 ? ` · <em>${esc(t("soon"))}</em>` : ""}</span></div></div>`
      : `<div class="sp-left is-off"><div><b>${esc(t("expired"))}</b><span>${esc(t("expiredD"))}</span></div></div>`;
    return `<section class="sp-me is-${tier}${live ? "" : " is-expired"}" aria-label="${esc(t("meTitle"))}"><div class="sp-me-h"><span class="sp-gem">${GEM[tier]}</span><div><p class="sp-eyebrow">${esc(t("meTitle"))}</p><h2>${esc(P.name)} · ${esc(P.dur)}</h2></div></div>${state}<div class="sp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" aria-label="${esc(t("meTitle"))}"><i style="width:${pct.toFixed(1)}%"></i></div><p class="sp-me-k"><b>${esc(t("perks"))}:</b> ${esc(P.key)}${P.extra ? " · " + esc(P.extra) : ""} · ${esc(P.ind)}</p>${live && (id === "sp3" || id === "spl") ? `<a class="spb-bklink" href="lich-1-1.html">${esc(lang() === "vi" ? "Đặt lịch làm việc 1:1" : "Book your 1:1 session")} →</a>` : ""}</section>`;
  }

  /* ---------- quay về sau khi trả tiền bằng trang payOS (?order=...) ---------- */
  async function checkReturn(c) {
    ctx = c; const u = new URL(location.href), code = u.searchParams.get("order"); if (!code) return;
    u.searchParams.delete("order"); try { history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (e) { }
    banner = "checking"; render();
    for (let i = 0; i < 30; i++) {
      try { const r = await sbOf().from("orders").select("status").eq("order_code", code).maybeSingle(); if (r && r.data && r.data.status === "PAID") { banner = "paidOk"; await refresh(); render(); ctx.reload && ctx.reload(); return; } } catch (e) { }
      await new Promise(r => setTimeout(r, 3000));
    }
    banner = "paidWait"; render();
  }
  WC.supreme = { join, bar, refresh, checkReturn, _state: () => ({ offer, mine, vch }) };
})();
