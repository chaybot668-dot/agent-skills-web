# WISTONE CAPITAL — Content Design System

Bộ quy tắc biên tập dùng chung cho website (EN + VI). Mọi nội dung mới phải qua danh sách kiểm tra ở cuối tài liệu.

## 1. Brand voice
Chuyên nghiệp, phân tích, tự tin, súc tích, mang tính tổ chức. Mỗi đoạn có một luận điểm, một lời giải thích, dẫn chứng nếu có, và một ý nghĩa thực tiễn. Không viết như quảng cáo, diễn giả truyền động lực hay mạng xã hội đại trà.

- Câu chủ động, một ý một câu. Ưu tiên danh từ cụ thể (hệ thống, quy tắc, dữ liệu, rủi ro) hơn tính từ.
- Chỉ nêu điều có thể kiểm chứng. Con số, ngày tháng, giấy phép, điểm đánh giá lấy đúng từ nguồn gốc đã xác minh; không suy diễn và không tự tạo dữ liệu.
- Ngôi xưng: “chúng tôi / we” cho thương hiệu và cộng đồng; chỉ dùng “tôi” khi trích lời một cá nhân đã được cho phép công bố. Không trộn trong cùng một đoạn.

## 2. Từ ngữ cấm (VI và EN tương đương)
Tiến hóa · bứt phá giới hạn · khai phá tiềm năng · chinh phục đỉnh cao · thay đổi cuộc chơi · vươn tầm thế giới · định nghĩa lại cuộc chơi · kiến tạo tương lai · đánh thức sức mạnh · đột phá không giới hạn · hành trình vươn tới thành công · thành công vượt trội · tư duy triệu phú · bí quyết thành công.
EN: evolve/evolution (khi nghĩa là “phát triển”), unlock your potential, game-changing, breakthrough, conquer, unleash, secret to success.

## 3. Từ ngữ ưu tiên
Phát triển · hoàn thiện · cải thiện · nâng cao · tối ưu · mở rộng · tăng trưởng · tích lũy · xây dựng · củng cố · thích ứng · điều chỉnh.
Chọn theo nghĩa thực tế: “cải thiện liên tục” cho quy trình, “xây dựng” cho hệ thống, “tích lũy” cho kinh nghiệm hoặc vốn.

## 4. Tiêu đề
- Nêu nội dung, không hô khẩu hiệu. Tối đa khoảng 8 từ cho H2.
- Phần nhấn (màu vàng, `<em>`) là cụm có nghĩa trọn vẹn, không phải một từ lẻ.
- Không dấu chấm than. Không câu hỏi tu từ.

## 5. Đoạn văn
- Chiều rộng đọc 55–70 ký tự; line-height 1.55–1.75; heading 1.1–1.3.
- Đoạn ngắn (≤ 4 dòng): `text-wrap: balance`. Đoạn dài: `text-wrap: pretty`. Heading: `balance`.
- Không dùng `<br>` hay khoảng trắng để ép dòng. Ngoại lệ duy nhất: tiêu đề hai vế có chủ đích (`.fs-big`), mỗi vế tự cân dòng.

## 6. CTA
Động từ + đối tượng, 2–4 từ, không giục giã. Ví dụ: “Khám phá tài nguyên”, “Liên hệ”, “Gửi tin nhắn”. Tránh “Đăng ký ngay”, “Đừng bỏ lỡ”.

## 7. Typography tiếng Việt
- Letter-spacing 0 cho đoạn văn; chỉ nhãn viết hoa (eyebrow, mono) mới có tracking, tối đa 0.16em.
- Giữ nguyên thuật ngữ quốc tế (affiliate, portfolio, asset allocation) khi chưa có từ tương đương được dùng rộng rãi; dùng nhất quán một cách viết trên toàn site.
- Nhãn nhỏ nhất 12px. Không dùng font weight dưới 400 cho nội dung chính.

## 8. Typography tiếng Anh
- Chính tả Anh–Anh nhất quán (recognised, behaviour, practise); riêng tên riêng của nền tảng hoặc sản phẩm giữ nguyên như nguồn.
- Không dịch máy từ tiếng Việt; viết lại theo văn phong tài chính tự nhiên.
- Title Case cho tên riêng và nhãn điều hướng; sentence case cho heading mô tả.

## 9. Typography responsive
- Cỡ chữ dùng `clamp()` qua token `--fs-*`; không cố định một cỡ cho mọi thiết bị.
- Kiểm ở 320, 360, 375, 390, 430, 768, 820, 1024, 1280, 1440, 1920 px: không tràn, không từ mồ côi, không heading gãy bất thường.

## 10. Danh sách kiểm tra trước khi đăng
1. Không có từ trong mục 2.
2. Mỗi đoạn có một luận điểm; không lặp ý giữa các đoạn.
3. Mọi con số, ngày tháng, giấy phép, đánh giá đối chiếu được với nguồn đã xác minh.
4. EN và VI cùng nghĩa, mỗi bản đọc tự nhiên.
5. Quét orphan/overflow ở các breakpoint ở mục 9.

## 11. Nguyên tắc nội dung của WISTONE CAPITAL
- Định vị: nền tảng tri thức đầu tư và cộng đồng nhà đầu tư. Không bán khóa học trading, không cung cấp tín hiệu, không khoe lợi nhuận, không khuyến khích đầu cơ ngắn hạn.
- Không hứa lợi nhuận, không giục giao dịch, không tuyên bố một nền tảng “an toàn tuyệt đối”, không quảng cáo giấy phép khi chưa xác minh.
- Không tuyên bố WISTONE CAPITAL là quỹ đầu tư, tổ chức quản lý tài sản hoặc đơn vị được cấp phép nếu chưa có cơ sở pháp lý.
- Xếp hạng nền tảng: chỉ công bố khi có dữ liệu đã xác minh, kèm thời điểm cập nhật; tách dữ kiện, đánh giá và ý kiến biên tập; thứ hạng không đổi theo hoa hồng; liên kết affiliate và nội dung tài trợ phải được đánh dấu rõ.
- Testimonial chỉ dùng phản hồi thật đã xác minh và được phép công bố.
