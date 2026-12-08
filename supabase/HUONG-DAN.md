# Mở khu thành viên (đăng nhập Google + bán PDF)

Mã giao diện đã nằm sẵn trong website (`account.html`, `members.js`). Khu thành viên chỉ bật khi bạn điền xong 2 giá trị ở bước 5. Tên nút trên các trang Supabase/Google có thể khác một chút do họ hay đổi giao diện.

## 1. Tạo dự án Supabase
Vào supabase.com, tạo tài khoản, tạo **New project**. Dùng gói **Pro** khi bán thật: gói miễn phí tự tạm dừng nếu 1 tuần không có truy cập.

## 2. Tạo bảng và quy tắc bảo mật
Mở **SQL Editor**, dán toàn bộ nội dung `supabase/schema.sql`, bấm Run. Bước này tạo bảng sản phẩm, bảng quyền xem, kho PDF riêng tư và quy tắc "chỉ người đã mua mới đọc được tệp".

## 3. Bật đăng nhập Google
1. Google Cloud Console: tạo dự án, vào **APIs & Services > Credentials > Create credentials > OAuth client ID** (loại Web application). Màn hình đồng ý (consent screen) chọn External, điền tên WISTONE CAPITAL và email hỗ trợ.
2. Trong Supabase: **Authentication > Providers > Google**, bật lên. Ô hiển thị sẵn **Callback URL** (dạng `https://<mã>.supabase.co/auth/v1/callback`): copy dán vào **Authorized redirect URIs** bên Google.
3. Copy **Client ID** và **Client Secret** từ Google dán vào Supabase, lưu lại.
4. Supabase: **Authentication > URL Configuration**: Site URL là `https://wistonecapital.com`; thêm vào Redirect URLs: `https://wistonecapital.com/account.html`.

## 4. Đưa PDF trả phí lên kho riêng
**Storage > premium-pdfs > Upload**. Không để PDF trả phí trong thư mục `docs/` của website vì thư mục đó công khai.

## 5. Điền khóa vào website
Supabase: **Project Settings > API**. Lấy **Project URL** và khóa **anon public**, dán vào đầu `landing/members.js` (hai trường `url` và `anonKey`).
Tuyệt đối **không** dán khóa `service_role` vào website.

## 5b. Thêm cột nhóm và cấp độ (nếu bạn đã chạy schema.sql bản đầu)
Chạy tệp `supabase/schema-v2-migration.sql` một lần trong SQL Editor. Hai cột này chỉ dùng để lọc theo nhóm và hiện cấp độ trong kho tài liệu.

## 6. Thêm sản phẩm
Khi bảng `products` còn trống, kho hiện vài tài liệu MẪU (có nhãn MẪU, không bán được). Thêm sản phẩm thật thì mục mẫu tự biến mất.
SQL Editor, ví dụ:
```sql
insert into products (id, title_vi, title_en, desc_vi, desc_en, price_vnd, price_usd, buy_url_vi, buy_url_en, file_path, pages, category, level, sort)
values ('pdf-01', 'Tên tài liệu', 'Document title', 'Mô tả ngắn', 'Short description', 199000, 9,
        'https://trang-thanh-toan-qr', 'https://trang-thanh-toan-quoc-te', 'ten-file.pdf', 20, 'strategy', 'beginner', 1);
-- category: foundation | strategy | risk | tools      level: beginner | intermediate | advanced
```

## 6b. Bật gói thành viên (mở toàn bộ kho)
Chạy tệp `supabase/schema-v3-membership.sql` một lần trong SQL Editor. Sau đó cấp gói bằng:
```sql
select grant_access('email-khach@gmail.com', 'plan-all', 90);    -- gói 3 tháng
select grant_access('email-khach@gmail.com', 'plan-all', 365);   -- gói 12 tháng
```

## 6c. Khuyến mãi thật (hạn chót và số suất)
Trong `landing/members.js`, mục `PROMO`:
- `end`: ngày kết thúc THẬT, dạng `"2026-12-31"`. Có ngày này thì trang hiện giá gạch, "Tiết kiệm %" và đồng hồ đếm ngược. Để `""` thì không có khuyến mãi.
- `cap`: số suất ưu đãi THẬT (ví dụ `100`). Số suất còn lại được đếm từ dữ liệu thật, cần chạy `supabase/schema-v4-offer.sql` một lần.
- Khi hết hạn hoặc hết suất, trang tự về GIÁ NIÊM YẾT. Bạn phải điền `buyList` (trang thanh toán ở giá niêm yết) cho từng gói, và đổi giá thật ở cổng thanh toán cho khớp. Không để trang hiện một giá mà cổng thu một giá khác.

## 7. Mở quyền cho người mua (bước làm tay, cho giai đoạn đầu)
Khi nhận được tiền, bảo khách đăng nhập Google một lần (để có tài khoản), rồi chạy:
```sql
select grant_access('email-khach@gmail.com', 'pdf-01');        -- mua lẻ, vĩnh viễn
select grant_access('email-khach@gmail.com', 'pdf-01', 90);    -- thuê bao 90 ngày
```
Cổng thanh toán tự mở quyền (không cần làm tay) là giai đoạn kế tiếp.

## Giới hạn cần biết
Trình xem chặn tải, in, chuột phải và gắn email người xem lên từng trang. Nó **không** ngăn được chụp màn hình hay quay màn hình. Mục đích là gây khó và truy ra nguồn nếu bị lộ.

## 8. Thanh toán tự động bằng payOS (khách trả tiền xong là mở khóa ngay)
Chạy theo đúng thứ tự. **Chưa bật cho khách thật cho tới khi thử xong bước 8.6.**

**8.1. Chạy SQL.** Trong SQL Editor chạy `supabase/schema-v5-payments.sql` (bảng đơn hàng và bảng cấu hình giá/ưu đãi). Nếu dùng số suất ưu đãi, chạy thêm `supabase/schema-v4-offer.sql`.

**8.2. Lưu 3 khóa payOS vào kho bí mật của Supabase** (KHÔNG dán vào website, KHÔNG gửi cho ai):
Supabase > Edge Functions > Secrets, thêm: `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY` (lấy ở my.payos.vn, phần kênh thanh toán). Tùy chọn: `SITE_URL` = `https://wistonecapital.com`.

**8.3. Đưa 2 hàm lên Supabase** (Edge Functions > Deploy a new function > Via Editor):
- Tên `create-payment`, dán nội dung `supabase/functions/create-payment/index.ts`.
- Tên `payos-webhook`, dán nội dung `supabase/functions/payos-webhook/index.ts`.
- Với CẢ HAI hàm, vào phần cài đặt của hàm và **tắt "Verify JWT"** (hàm tự kiểm tra người dùng/chữ ký bên trong; payOS không gửi JWT).

**8.4. Đăng ký địa chỉ nhận thông báo cho payOS.** Địa chỉ là:
`https://<mã-dự-án>.supabase.co/functions/v1/payos-webhook`
Trong my.payos.vn, mục cài đặt kênh thanh toán, dán vào ô Webhook URL rồi bấm xác nhận. payOS sẽ gửi một thông báo mẫu để kiểm tra. Nếu báo thành công thì chữ ký đã khớp. Nếu báo lỗi, gửi tôi nội dung lỗi (không gửi khóa).

**8.5. Đặt giá và khuyến mãi** (một nguồn duy nhất cho cả giao diện và máy chủ):
```sql
update public.offer set promo_end = '2026-12-31', promo_cap = 100 where id = 1;   -- ưu đãi thật; null để tắt
```

**8.6. Thử bằng tiền thật, số nhỏ.** Tạo một sản phẩm thử giá thấp, đăng nhập bằng tài khoản của bạn, tích xác nhận, mua, quét QR trả tiền. Kiểm tra: (a) quay về trang thấy "Thanh toán thành công", (b) tài liệu đã mở, (c) bảng `orders` có dòng trạng thái `PAID`. Rồi tự xử lý hoàn tiền cho chính bạn.

**8.7. Bật thanh toán.** Báo tôi, hoặc đổi `PAYMENTS.enabled` thành `true` trong `landing/members.js`.

Giá khi thanh toán do máy chủ quyết định (từ bảng `offer` và `products`), nên khách không sửa được số tiền từ trình duyệt. Thanh toán hiện chỉ có tiền Việt (VND); khách dùng tiếng Anh thấy "Thanh toán quốc tế sắp mở".

## 9. Trang quản trị: chọn PDF là tự tạo sản phẩm
Địa chỉ: `https://wistonecapital.com/admin.html` (không có đường dẫn từ website, không được lập chỉ mục).
1. Chạy `supabase/schema-v6-admin.sql` một lần trong SQL Editor.
2. Chạy riêng câu này, thay bằng email Google của bạn:
```sql
insert into public.admins (email) values ('email-cua-ban@gmail.com') on conflict do nothing;
```
3. Vào trang `admin.html`, đăng nhập Google. Chỉ email trong bảng `admins` mới thấy biểu mẫu; người khác thấy "Không có quyền" và không ghi được gì (máy chủ chặn).
4. Thêm tài liệu: chọn PDF (tự điền tên từ tên tệp và tự đếm số trang), nhập tên, giá, nhóm, cấp độ, bấm **Tải lên và tạo sản phẩm**.
5. Cùng trang có: ẩn/hiện/xóa tài liệu, **cấp quyền thủ công** theo email, xem 20 đơn hàng gần nhất.

## 10. Quản trị nâng cao (tổng quan, sửa tài liệu, chỉnh giá, khách và quyền, đơn hàng)
Chạy `supabase/schema-v7-admin-plus.sql` một lần trong SQL Editor (sau v6). Sau đó trang `admin.html` có 5 mục:
- **Tổng quan:** doanh thu tổng và 30 ngày, số đơn đã trả, thành viên đang hoạt động, đơn lỗi.
- **Tài liệu:** tìm, lọc, thêm, **sửa** (tên, mô tả, giá, nhóm, cấp độ, thứ tự), **thay tệp PDF** (giữ nguyên đường dẫn nên khách đã mua vẫn xem được), xem thử, ẩn/hiện, đổi thứ tự, xóa.
- **Giá và khuyến mãi:** sửa giá gói 3 tháng và 12 tháng, ngày kết thúc và số suất ưu đãi. Có hiệu lực ngay cho cả giá hiển thị lẫn giá thu tiền.
- **Khách và quyền:** danh sách quyền đã cấp kèm email, cấp thủ công, thu hồi.
- **Đơn hàng:** 200 đơn gần nhất, lọc theo trạng thái, tải CSV.

## 11. Giao diện và giá cho khách nói tiếng Anh (USD)
Chạy `supabase/schema-v8-international.sql` một lần trong SQL Editor. Khách có trình duyệt tiếng Anh thấy trang bán hàng viết riêng, 3 gói: **3 tháng 39 USD, 6 tháng 69 USD, 12 tháng 99 USD** (mặc định, sửa được trong trang quản trị, mục Giá và khuyến mãi).
- **Chưa có cổng thanh toán quốc tế:** khách đăng nhập bấm "Notify me" để vào danh sách chờ; bạn xem danh sách ở trang quản trị, mục Khách và quyền.
- **Thanh toán quốc tế bằng PayPal:** xem mục 12 (tự động mở khóa, không cần làm tay).
- Khuyến mãi theo hạn dùng chung ngày kết thúc và số suất với bản tiếng Việt. Chỉ hiện giá gạch khi bạn điền **giá niêm yết USD** và có khuyến mãi thật đang chạy.


## 12. Thanh toán PayPal (USD) cho khách tiếng Anh
Khách trả bằng thẻ hoặc tài khoản PayPal; trả xong **tự động mở khóa**. Gói bán là thanh toán một lần (không tự gia hạn).

**Bước 1. Tài khoản và khóa**
1. Tạo tài khoản **PayPal Business** (paypal.com, đăng ký Business). Cần hoàn tất xác minh danh tính và ngân hàng thì mới nhận tiền thật.
2. Vào https://developer.paypal.com, Apps & Credentials, tạo một ứng dụng loại Merchant ở chế độ **Sandbox** để thử trước. Lấy `Client ID` và `Secret`.
3. **Không gửi hai giá trị này vào khung chat.** Điền thẳng vào Supabase: Edge Functions, Secrets: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`. (Chưa đặt `PAYPAL_ENV` nghĩa là đang chạy sandbox thử nghiệm.)

**Bước 2. Cơ sở dữ liệu và hàm**
1. SQL Editor: chạy `supabase/schema-v9-paypal.sql` một lần (thêm cột cổng, loại tiền, giá USD cho tài liệu lẻ, thống kê doanh thu USD).
2. Edge Functions: tạo hàm tên đúng `paypal-pay`, dán nội dung `supabase/functions/paypal-pay/index.ts`, **tắt "Verify JWT"**, Deploy.

**Bước 3. Thử ở sandbox (chưa mất tiền thật)**
1. Mở `https://wistonecapital.com/account.html?paytest=1` bằng trình duyệt tiếng Anh, đăng nhập, chọn gói, tích ô xác nhận, bấm mua.
2. Đăng nhập PayPal bằng tài khoản người mua **sandbox** (tạo ở developer.paypal.com, Sandbox, Accounts) và duyệt.
3. Quay về trang tài khoản: phải thấy "Payment received", và tab Đơn hàng trong trang quản trị có đơn USD ở trạng thái "Đã trả".

**Bước 4. Chạy thật**
1. Trong ứng dụng PayPal, chuyển sang **Live**, lấy Client ID và Secret thật, cập nhật hai secret ở trên và đặt `PAYPAL_ENV` = `live` (đúng chữ thường).
2. Trong `landing/members.js` đổi `const PAYPAL = { enabled: false` thành `enabled: true`, rồi nhờ cập nhật trang.
3. Tự mua một gói giá thấp bằng thẻ thật để kiểm tra trọn vẹn một lần.

**Cần biết**
- Tiền chỉ bị trừ khi máy chủ chốt thanh toán thành công; khách đóng trang giữa chừng thì không mất tiền.
- Giá luôn do máy chủ quyết định (bảng offer), trình duyệt không đổi được. Số tiền và loại tiền PayPal trả về được đối chiếu trước khi mở khóa.
- PayPal có thể xảy ra tranh chấp hoặc hoàn tiền do ngân hàng của khách (chargeback) dù chính sách của bạn là không hoàn tiền. Lưu lại email và thời điểm mở khóa của từng đơn để phản hồi.
- Thuế (VAT/GST, thuế thu nhập) là trách nhiệm của bạn; nên hỏi kế toán trước khi bán cho khách nước ngoài.
- Việc tài khoản PayPal Business ở Việt Nam có nhận được tiền thật và rút về ngân hàng hay không cần kiểm tra thực tế trên tài khoản của bạn.

## 13. Hạng thành viên (Silver / Gold / Diamond)
Chạy `supabase/schema-v10-tiers.sql` một lần. Hạng hiện trên trang tài khoản, theo độ dài gói đã mua (3 tháng: Silver, 6 tháng: Gold, 12 tháng: Diamond). Hạng do cơ sở dữ liệu tự gán khi cấp hoặc gia hạn gói, không cần deploy lại hàm thanh toán. Hiện tại hạng chỉ là địa vị hiển thị; mọi gói đều mở toàn bộ thư viện.

## 14. Supreme Lounge (diễn đàn riêng, đặc quyền cao nhất)
Một diễn đàn nhỏ: thông báo từ bạn và thảo luận giữa các thành viên. Chỉ người có quyền **Supreme** mới vào được, quyền này tách hẳn khỏi các gói thư viện.

**Cài đặt**
1. SQL Editor: chạy `supabase/schema-v11-forum.sql` một lần. (Nếu báo chưa bật pg_cron thì vẫn ổn, xem mục "Dọn dẹp" bên dưới.)
2. Trang web có sẵn `forum.html`. Khách đăng nhập nhưng chưa có quyền sẽ thấy màn hình khóa và nút "Báo cho tôi khi mở đăng ký". Những người bấm nút đó hiện trong trang quản trị, mục Khách và quyền (cột gói ghi `sp`).

**Cấp quyền Supreme (hiện làm tay)**
- Trang quản trị, tab Khách và quyền, ô Cấp quyền: chọn **Supreme (diễn đàn Supreme Lounge)**, nhập email và số ngày (để trống = không hết hạn). Hết hạn thì tự mất quyền vào.
- Để chính bạn đăng thông báo: tài khoản email bạn đã nằm trong bảng quản trị nên vào diễn đàn là có ô "Đăng thông báo", ghim, và xóa được mọi bài.

**Quy tắc đã cài trong cơ sở dữ liệu (không thể lách bằng giao diện)**
- Chỉ người có quyền Supreme còn hạn hoặc admin đọc và đăng được.
- Chỉ admin đăng thông báo và ghim bài. Tên hiển thị lấy từ hồ sơ Google (không lộ email); bài của admin luôn ghi "WISTONE CAPITAL" kèm nhãn Staff.
- Mỗi người tối đa 5 bài trong 60 giây; mỗi bài 1 đến 3000 ký tự; nội dung luôn hiển thị là chữ thuần nên không chèn được mã.

**Dọn dẹp 30 ngày**
- Bài của thành viên quá 30 ngày bị **ẩn ngay** với mọi người, và bị xóa hẳn mỗi ngày lúc 3 giờ sáng UTC nếu pg_cron bật được (Supabase, Database, Extensions, bật `pg_cron`, rồi chạy lại file SQL).
- Nếu không bật pg_cron: mỗi lần có thành viên mở diễn đàn trong một phiên, trang tự gọi hàm dọn dẹp, nên dữ liệu vẫn được xóa.
- **Bài của admin không bao giờ bị dọn.** Chủ đề nào admin đã trả lời cũng được giữ lại để không mất ngữ cảnh.

**Chưa có thanh toán tự động cho Supreme.** Cần bạn quyết định giá và thời hạn trước (xem phần trao đổi), rồi tôi nối vào payOS và PayPal.

## 15. Quản trị viên (ADMIN) và công cụ đăng bài
Chạy `supabase/schema-v12-admin-posts.sql` một lần, **sau** v10 và v11. File này:
- Thêm email quản trị mặc định (ghi ngay trong file v12, dòng `insert into public.admins`). Đăng nhập Google bằng đúng email đó là có mọi quyền quản trị. Thêm admin khác: thêm một dòng tương tự vào bảng `admins`.
- Tạo kho ảnh riêng tư `forum-images` (chỉ thành viên Supreme và admin xem được; chỉ admin tải lên).
- Thêm tag @everyone và thông báo chưa đọc.

**ADMIN có gì khác mọi người:** nút Tài khoản trên thanh điều hướng đổi thành **ADMIN** (trắng, vàng, đỏ rực, viền xoay); trang tài khoản có thẻ ADMIN nổi nhất, mở toàn bộ tài liệu và diễn đàn không cần gói; mọi bài của bạn trong diễn đàn mang nhãn **ADMIN** và viền đỏ vàng.

**Đăng bài:** vào trang tài khoản, bấm **Create a post** (hoặc mở `forum.html#post`).
1. Nhập tiêu đề và nội dung. Hỗ trợ **in đậm** bằng `**chữ**`; liên kết bắt đầu bằng `https://` tự thành link.
2. Bấm **Add images**: kéo thả hoặc chọn tối đa 4 ảnh JPG, PNG hoặc WebP. Ảnh tự nén (cạnh dài tối đa 1600 px) trước khi tải lên.
3. Bấm **Preview** để xem trước. Ô **@everyone** bật sẵn: mọi thành viên Supreme thấy banner "ADMIN đã gắn tag bạn", chấm đỏ trên nút Tài khoản và nhãn @everyone cho tới khi họ mở bài.
4. Bấm **Publish**. Bài đã đăng sửa được (tiêu đề, nội dung), ghim hoặc xóa. Xóa bài sẽ xóa luôn ảnh trong kho.

**Lưu ý:** "mọi người" ở đây là **thành viên Supreme** (người duy nhất đọc được diễn đàn). Hệ thống chưa gửi email hay thông báo đẩy; nhắc nhở hiện trong website khi họ mở trang. Bài của admin không bao giờ bị dọn sau 30 ngày.

## 16. Gói 6 tháng và mức giá VND mới (bản tiếng Việt giống bản tiếng Anh)
Bản tiếng Việt giờ có 3 gói, 3 hạng: **Bạc (3 tháng), Vàng (6 tháng), Kim cương (12 tháng)**, cùng cấu trúc với bản tiếng Anh (thẻ gói theo màu hạng, thẻ Kim cương to nhất, bảng so sánh, câu hỏi thường gặp).

**Thứ tự làm (quan trọng):**
1. Supabase, Edge Functions: dán lại code mới của **create-payment** và **payos-webhook** (đã hỗ trợ gói 6 tháng), Deploy (giữ Verify JWT tắt).
2. SQL Editor: chạy `supabase/schema-v14-vnd-6month.sql`. File này thêm giá 6 tháng và đặt lại mức giá mới. Chạy lại không ghi đè giá bạn đã chỉnh.
3. Chưa làm bước 1 và 2 thì web tiếng Việt vẫn chạy bình thường với 2 gói (3 và 12 tháng), không có lỗi.

**Mức giá mới (sửa được trong trang quản trị, tab Giá và khuyến mãi):**
| Gói | Giá bán | Niêm yết (chỉ dùng khi bạn đặt hạn khuyến mãi thật) |
|---|---|---|
| 3 tháng (Bạc) | 249.000 đ | 299.000 đ |
| 6 tháng (Vàng) | 449.000 đ | 549.000 đ |
| 12 tháng (Kim cương) | 799.000 đ | 999.000 đ |
Chưa đặt ngày kết thúc khuyến mãi thì khách trả giá bán và trang **không** hiện giá gạch hay đồng hồ đếm ngược.

**Ô đồng ý** đã rút gọn còn một dòng: "Tôi chấp nhận mọi điều khoản, chính sách và quy định hoàn tiền" kèm liên kết Điều khoản.

**Công tắc PayPal:** chạy `schema-v13-paypal-switch.sql`, rồi trong trang quản trị, tab Giá và khuyến mãi, bật "Bật thanh toán PayPal cho khách". Mặc định TẮT (khách tiếng Anh chỉ thấy "Notify me"). Bạn luôn thử được với `account.html?paytest=1`.

## 17. Tài liệu cấp cao theo hạng
Chạy `supabase/schema-v15-tiered-docs.sql` một lần (sau v10). Rồi trong trang quản trị, tab Tài liệu, sửa một tài liệu, chọn **Cấp truy cập**:
- **Tất cả các gói:** mọi thành viên có gói đều đọc (như trước).
- **Gold trở lên:** gói 6 tháng và 12 tháng.
- **Chỉ Diamond:** chỉ gói 12 tháng.

Máy chủ kiểm soát việc này: gói thấp hơn không tải được tệp PDF kể cả khi biết đường dẫn. Người mua **lẻ** một tài liệu vẫn đọc được tài liệu đó. Admin đọc được tất cả. Gói cũ chưa có hạng được coi là Bạc (an toàn).

Đặc quyền Kim cương hiển thị trên trang bán hàng là các điều có thật: tài liệu cấp cao chỉ dành cho Kim cương, gồm cả tài liệu cấp Vàng, nhận diện nổi bật nhất, giá mỗi tháng thấp nhất khóa trong 12 tháng. Khi chưa có tài liệu cấp Kim cương nào, trang nói thẳng "chưa có", không bịa số.


## 18. Tên miền phụ: academy và supreme
Mục tiêu: đăng nhập xong vào **academy.wistonecapital.com** (khu học viên); khu Supreme ở **supreme.wistonecapital.com**; trang giới thiệu vẫn ở wistonecapital.com.

**Vì sao cần Cloudflare Worker:** GitHub Pages chỉ cho một tên miền riêng mỗi site. Worker (miễn phí) cho hai tên miền phụ cùng đọc website hiện có: gốc `/` của academy mở `account.html`, gốc của supreme mở `forum.html`, mọi tệp khác chuyển tiếp nguyên vẹn. Không phải nhân đôi mã nguồn.

Làm theo thứ tự (mọi thứ ở Cloudflare, tên miền đã nằm trong Cloudflare):
1. **Workers & Pages > Create > Worker**, đặt tên `wistone-subdomains`, bấm Deploy, rồi Edit code, dán toàn bộ nội dung tệp `cloudflare/subdomain-worker.js`, Deploy.
2. **DNS > Records**, thêm 2 bản ghi, **bật đám mây cam (Proxied)**:
   - Type `A`, Name `academy`, IPv4 `192.0.2.1` (địa chỉ giữ chỗ, không dùng thật)
   - Type `A`, Name `supreme`, IPv4 `192.0.2.1`
3. Trong Worker vừa tạo, **Settings > Domains & Routes > Add > Route**, thêm 2 route: `academy.wistonecapital.com/*` và `supreme.wistonecapital.com/*`, Zone `wistonecapital.com`.
4. **Supabase > Authentication > URL Configuration**: thêm vào *Redirect URLs* ba dòng `https://academy.wistonecapital.com/**`, `https://supreme.wistonecapital.com/**`, `https://wistonecapital.com/**`; đặt *Site URL* là `https://academy.wistonecapital.com`. (Google không cần sửa: Google vẫn chỉ trả về địa chỉ callback của Supabase.)
5. **Supabase > Edge Functions > create-payment > Secrets**: thêm `ACADEMY_URL` = `https://academy.wistonecapital.com` để sau khi trả tiền khách quay về đúng khu học viên. Chỉ đặt biến này SAU khi academy đã mở được, nếu không khách trả tiền xong sẽ quay về trang lỗi. Rồi deploy lại `create-payment` (và `paypal-pay` nếu dùng).
6. Mở thử https://academy.wistonecapital.com và https://supreme.wistonecapital.com. Nếu thấy trang đăng nhập và diễn đàn là xong.

**Trang web tự bật chuyển khu, không cần sửa mã:** `wc-host.js` kiểm tra hai tên miền phụ có thật sự mở được không (nhớ kết quả 12 giờ). Chưa dựng xong thì mọi thứ vẫn chạy như cũ trên tên miền chính; dựng xong thì `account.html` tự chuyển sang academy, `forum.html` sang supreme, các nút "Khu thành viên", "Diễn đàn" trỏ đúng nơi, và đăng nhập Google quay về academy (đăng nhập từ cổng Supreme thì quay về Supreme).

**Đăng nhập một lần dùng cho cả hai khu:** phiên được lưu ở cookie `.wistonecapital.com` (Secure, SameSite=Lax, chia nhỏ để không vượt 4KB). Khách đang đăng nhập bằng cách cũ **không phải đăng nhập lại** (phiên cũ tự chuyển sang). Lưu ý bảo mật cần biết: cookie này JavaScript đọc được như localStorage (mức rủi ro XSS không đổi), nhưng trình duyệt gửi nó kèm mọi yêu cầu tới `*.wistonecapital.com`. Worker đã bỏ cookie trước khi gọi trang gốc. Khuyến nghị thêm ở Cloudflare **Rules > Transform Rules > Modify Request Header > Remove** header `cookie` cho tên miền chính để GitHub không nhận cookie.

**Hạn chế còn lại:** (a) Tên miền chính có `<link rel="canonical">` trỏ về `account.html` và `forum.html`; các trang này không cần xếp hạng tìm kiếm nên giữ nguyên. (b) Lần đầu mở bằng `www.wistonecapital.com` thì cần ~2 giây kiểm tra rồi mới chuyển (kết quả nhớ theo từng tên miền). (c) Chặn truy cập theo gói vẫn do Supabase cưỡng chế ở máy chủ (RLS), tên miền riêng chỉ là cách tổ chức, không phải lớp bảo mật.

## 19. Mã giảm giá (voucher)
1. Chạy `supabase/schema-v16-vouchers.sql` một lần trong SQL Editor (chạy lại an toàn, không đụng dữ liệu cũ).
2. Deploy lại hàm `create-payment` (đã hiểu mã giảm giá và báo giá). Hàm `payos-webhook` **không cần sửa**: số tiền đơn đã là số sau giảm.
3. Trang quản trị, tab **Mã giảm giá**: tạo mã (giảm % tối đa 90% hoặc số tiền cố định), giới hạn tổng lượt, số lần mỗi tài khoản, hạn dùng, gói được áp dụng. Không có nút xóa để giữ lịch sử đối soát: hãy **Tắt** mã.

**Cách hoạt động và độ an toàn:** khách nhập mã ở trang gói (bản tiếng Việt); trang hỏi máy chủ giá sau giảm của từng gói (báo giá, chưa tạo đơn). Khi bấm mua, trình duyệt chỉ gửi gói và mã, **không gửi số tiền**; máy chủ tự tính lại và payOS nhận đúng số sau giảm (kiểm thử đã chứng minh). Sai mã khi đang tạo đơn thì báo lỗi, không lặng lẽ tính giá đầy đủ. Lượt dùng tính theo đơn ĐÃ TRẢ cộng đơn đang chờ trong 35 phút (chống dùng đúp); đơn lỗi hoặc quá hạn không chiếm lượt. Mỗi tài khoản nhập sai quá 10 lần trong 10 phút bị khóa tạm (chống dò mã). Giới hạn đã biết: hai người cùng bấm mua đúng lúc ở lượt cuối của một mã có thể cùng qua (chưa dùng khóa giao dịch); với mã giới hạn nhỏ, hãy đặt dư vài lượt. Mã chỉ áp dụng cho thanh toán VND qua payOS, chưa áp dụng cho PayPal (USD).

## 20. Giao diện thanh toán quét mã QR
Sau khi bấm mua, một cửa sổ thanh toán mở ngay trong trang (không chuyển sang trang lạ): mã VietQR tự vẽ từ dữ liệu payOS, tóm tắt đơn (giá gốc, mã giảm, tổng), thông tin chuyển khoản có nút Chép, đồng hồ đếm ngược theo đúng hạn của đơn (15 phút), tự kiểm tra trạng thái mỗi 3 giây. Chỉ khi máy chủ ghi đơn là **PAID** (do webhook payOS xác nhận có chữ ký) giao diện mới hiện "Thanh toán thành công". Hết hạn thì mờ mã, cho "Tạo mã mới"; chuyển khoản muộn vẫn được ghi nhận. Nếu payOS không trả mã QR, trang chuyển sang trang thanh toán của payOS như trước (không bao giờ vẽ mã giả). Mã QR dùng thư viện `qrcode-generator` (MIT) đặt sẵn trong `vendor/qrcode.js`, không gọi dịch vụ ngoài.
Số tiền ở các gói có hiệu ứng chạy số khi cuộn tới và khi đổi giá (nhập mã); người bật "giảm chuyển động" của hệ điều hành thấy ngay giá cuối.

## 21. Tên miền theo ngôn ngữ: vn và en, và mã TUHAOVIETNAM

**Tên miền theo ngôn ngữ.** `vn.wistonecapital.com` luôn hiện tiếng Việt, `en.wistonecapital.com` luôn hiện tiếng Anh. Khách vào tên miền chính sẽ được chuyển sang đúng tên miền theo lựa chọn của khách hoặc theo ngôn ngữ trình duyệt, nhưng CHỈ khi hai tên miền này đã truy cập được (trang tự kiểm tra, chưa dựng thì mọi thứ chạy như cũ). Khách bấm đổi ngôn ngữ thì sang tên miền kia; ngôn ngữ được nhớ chung cho academy và supreme.

Cách dựng, làm giống academy:
1. Cloudflare > Workers & Pages > `wistone-subdomains` > Edit code: dán toàn bộ nội dung `cloudflare/subdomain-worker.js` mới, bấm Deploy.
2. Cloudflare > DNS > Add record, làm hai lần: Type `AAAA`, Name `vn` (rồi `en`), IPv6 `100::`, Proxy status **Proxied** (đám mây cam), Save. (Nếu academy của bạn dùng kiểu bản ghi khác, dùng đúng kiểu đó.)
3. Worker > Settings > Domains & Routes > Add > Route: `vn.wistonecapital.com/*` rồi `en.wistonecapital.com/*`, Zone `wistonecapital.com`.
4. Kiểm tra: mở `https://vn.wistonecapital.com` (phải ra trang chủ tiếng Việt) và `https://en.wistonecapital.com` (tiếng Anh).

**Mã TUHAOVIETNAM** (giá cố định theo gói: 6 tháng còn 568.000 đ, 12 tháng còn 688.000 đ; gói 3 tháng và PDF không thuộc mã; mỗi tài khoản 1 lần; chỉ thanh toán VND qua payOS).
Một tỷ lệ phần trăm không thể đưa cả hai gói về đúng hai mức này, nên mã dùng "giá cố định": máy chủ đưa giá gói về đúng mức đã định, không bao giờ làm tăng giá.
Thứ tự làm:
1. Supabase > SQL Editor: chạy `supabase/schema-v17-voucher-tuhaovietnam.sql` (tạo mã).
2. Deploy lại hàm `create-payment` (bản mới hiểu mã giá cố định), vẫn để Verify JWT tắt như cũ.
3. Chạy BƯỚC 1 của `supabase/schema-v18-vnd-parity.sql` để xem trước giá gốc mới (USD × tỷ giá) và tỷ lệ giảm tương ứng. Đồng ý thì mới bỏ dấu `/*` `*/` ở BƯỚC 2 và chạy. Bước 2 sửa giá thật của gói 6 tháng, 12 tháng và các PDF.
Tắt/bật mã tại trang quản trị > Mã giảm giá.

## 22. Supreme Lounge (3 gói: 1 năm, 3 năm, trọn đời)

1. Supabase > SQL Editor: dán và chạy toàn bộ `supabase/schema-v19-supreme.sql`. Nếu trước đó đã chạy bản cũ (giá trọn đời 3568), chạy thêm: `update public.supreme_offer set usd_spl = 1268, updated_at = now() where id = 1;`
2. Deploy lại 2 Edge Function: `create-payment` (dán `functions/create-payment/index.ts`) và `payos-webhook` (dán `functions/payos-webhook/index.ts`).
3. (Tùy chọn) Secret `SUPREME_URL` = địa chỉ trang Supreme (ví dụ https://supreme.wistonecapital.com) để payOS đưa khách về đúng chỗ.
4. Giá: bảng `supreme_offer` (usd_sp1 368, usd_sp3 568, usd_spl 1268, rate 26000, open). Đổi tỷ giá hoặc đóng đăng ký bằng `update` bảng này.
5. Cấp tay (khách chuyển khoản trực tiếp): `select public.grant_supreme('email@gmail.com', 'sp1');` (sp1 | sp3 | spl).
6. Mã giảm giá cho Supreme: cột `plans` của mã phải liệt kê rõ `sp1`, `sp3` hoặc `spl`.
7. Các buổi hướng dẫn và chỉ báo được giao thủ công; hệ thống chỉ mở quyền vào Lounge.

## 23. Lớp học video Supreme (learn.html): bài xem thử miễn phí, bài khóa, EXP, cộng đồng

Người chưa trả tiền vào được learn.html: thấy lộ trình, bài miễn phí xem được (khi đăng nhập), bài khóa có ổ khóa và nhãn PRO, bấm vào sẽ thấy nút "Mở khóa" dẫn tới các gói Supreme. Thành viên Supreme còn hạn xem tất cả, nhận EXP, lên cấp, vào thảo luận và nhóm chat.

1. Supabase > SQL Editor: dán và chạy toàn bộ `supabase/schema-v22-supreme-learn.sql` (chạy lại được, không xóa dữ liệu). Phải có v11 (diễn đàn) và v19 (Supreme) trước.
2. Trang quản trị > tab "Bài học Supreme":
   - Thêm bài: level, thứ tự, tiêu đề, mô tả, nguồn video (dán đường dẫn YouTube "Không công khai" hoặc Vimeo), thời lượng, EXP khi học xong.
   - Tick "Miễn phí xem thử" cho những bài bạn muốn người chưa trả tiền xem. Nút "Cho xem thử / Khóa lại" đổi sau này. Bài "Bản nháp" chỉ admin thấy.
   - Ô "Link nhóm chat": dán link Telegram/Zalo/Discord (phải bắt đầu bằng https). Chỉ thành viên còn hạn thấy link.
3. Bảo mật: đường dẫn video nằm ở bảng riêng `supreme_lesson_media`; máy chủ chỉ trả về cho thành viên còn hạn hoặc cho bài miễn phí (khách phải đăng nhập). Người chưa trả tiền không lấy được video bài khóa dù mở công cụ nhà phát triển.
4. Giới hạn cần biết:
   - EXP và cấp tính từ các bài người học TỰ đánh dấu hoàn thành (nút chỉ mở sau một khoảng thời gian xem). Đây là cơ chế khuyến khích, không phải chấm điểm; không dùng EXP để trao thưởng có giá trị tiền.
   - Video nhúng YouTube/Vimeo "Không công khai" vẫn có thể bị người có đường link chia sẻ lại. Cần chống tải/chia sẻ chặt hơn thì dùng host video có chữ ký (Bunny, Mux...), chưa làm.
   - Kho riêng `supreme-videos` của Supabase giới hạn dung lượng mỗi tệp theo gói.

## 24. Landing riêng cho supreme. và academy. (làm khi bạn nói "cập nhật")

`supreme.wistonecapital.com` và `academy.wistonecapital.com` giờ mở trang giới thiệu riêng (`supreme.html`, `academy.html`), tách khỏi trang chủ. Ứng dụng nằm ở `/forum.html` (Supreme Lounge), `/learn.html` (lớp học) và `/account.html` (khu học viên) trên cùng tên miền phụ đó.
1. Sau khi trang được cập nhật, vào Cloudflare > Workers & Pages > `wistone-subdomains` > Edit code: dán toàn bộ `cloudflare/subdomain-worker.js` mới (gốc "/" của supreme và academy giờ trỏ tới hai landing), bấm Deploy. KHÔNG làm bước này trước khi trang đã cập nhật, nếu không gốc tên miền sẽ báo lỗi.
2. Không cần đổi gì ở Supabase: đăng nhập và thanh toán vẫn quay về gốc "/", landing tự chuyển tiếp (kèm `?order=`, `?code=`) sang trang ứng dụng.
3. Nhãn khóa hiển thị "SUPREME" (không dùng "PRO"). Landing không có đếm ngược, số chỗ hay lời chứng thực giả; giá Supreme đọc trực tiếp từ bảng `supreme_offer`.

## 25. Luồng Academy → Supreme (dashboard lớp học mới)

Không cần chạy SQL, không cần deploy lại Edge Function, không cần sửa Cloudflare Worker. Chỉ cần cập nhật trang (gh-pages).
- **Đăng nhập xong vào Academy:** như trước, đăng nhập Google quay về `academy.wistonecapital.com`. Mới: người đã đăng nhập mở gốc academy thì vào thẳng khu học viên (`account.html`), mở gốc supreme thì vào thẳng lớp học (`learn.html`). Muốn xem lại trang giới thiệu: thêm `?intro=1`.
- **Khu học viên (Academy) theo thứ tự:** hạng thành viên (nay có cả hạng Vàng khi gói 6 tháng đang bán) → thư viện của tôi và kho tài liệu → các gói thanh toán (giá và logic thanh toán giữ nguyên) → khối **Lớp học Supreme** với nút **Vào học** (mở lớp học trên tên miền supreme) và **Nâng cấp SUPREME**. Đầu trang cũng có nút Vào học.
- **Lớp học Supreme (`learn.html`)** dạng dashboard toàn màn hình trên máy tính: thanh bên (Trang chủ, Lớp học, Thảo luận, Nhóm chat, Thư viện Academy, Cấp & EXP, đổi ngôn ngữ), lời chào và bài học tiếp, thống kê, Thi đua của tôi, Mới cập nhật, Lộ trình học theo Level, khối nâng cấp, Kênh thông báo (5 thông báo ADMIN mới nhất, chỉ thành viên Supreme thấy). Trên điện thoại vẫn dùng thanh menu của website.
- **Nâng cấp SUPREME** mở trang đăng ký Supreme ngay trong lớp học (`learn.html#t=unlock`), cùng nội dung chữ, giá và thanh toán QR như `forum.html`; giao diện làm lại theo tông đen–vàng.
- Ảnh minh họa nằm ở `landing/img/sp/` (ảnh bìa bài học được gán theo số thứ tự bài, 16 ảnh xoay vòng).

## v30. Supreme tặng kèm Academy và bù trừ Academy theo ngày

Làm ĐÚNG thứ tự:
1. SQL Editor: chạy `supabase/schema-v30-supreme-academy.sql` (thêm 4 cột cho bảng orders, sửa hàm cấp Supreme bằng tay để tặng kèm Academy). Kết quả cuối hiện 4 dòng: credit_amount, credit_days, gift_ok, credit_conflict.
2. Edge Functions: dán lại code mới của **create-payment** rồi Deploy (giữ Verify JWT tắt).
3. Edge Functions: dán lại code mới của **payos-webhook** rồi Deploy (giữ Verify JWT tắt).

Quy tắc:
- Supreme 1 năm tặng Academy 1 năm, 3 năm tặng 3 năm, trọn đời tặng trọn đời. Đang có Academy thì cộng dồn; đã trọn đời giữ trọn đời.
- Khách đang có Academy còn hạn: giá trị còn lại = (số tiền THỰC TRẢ của từng đơn Academy / số ngày của gói) x số ngày chưa dùng, làm tròn xuống 1.000 đ, trừ thẳng vào giá Supreme. Phần thời hạn được tặng hoặc cấp tay không quy ra tiền. Số ngày đã quy ra tiền không được cộng lại vào Academy (không hưởng hai lần).
- Đơn có `gift_ok = false`: Supreme đã mở nhưng tặng Academy lỗi, cấp tay bằng trang quản trị.

### v30 bổ sung: chặn PayPal thử nghiệm
- Hàm **paypal-pay** mới: khi chưa đặt `PAYPAL_ENV = live` (đang ở chế độ thử, tiền ảo), chỉ tài khoản ADMIN tạo và chốt được đơn PayPal. Đơn thử được đánh dấu `sandbox = true` và không bao giờ được quy ra tiền khi nâng cấp Supreme.
- Dán lại code **paypal-pay** và Deploy (giữ Verify JWT tắt).
- Đơn thử cũ (trước khi vá): chạy `supabase/fix-paypal-sandbox-dominik.sql` sau khi xác nhận đó là tiền ảo.

## v31. Bài kiểm tra 10 câu, đạt 90%
1. SQL Editor: chạy `supabase/schema-v31-quiz-10-cau.sql` (thêm 254 câu hỏi để mọi tài liệu có ít nhất 12 câu mỗi ngôn ngữ, đặt đề 10 câu cần đúng 90% tức 9/10, và hạn voucher thử thách 30 ngày kể từ lúc nhận). Chạy lại vẫn an toàn.
2. Kết quả cuối có 2 bảng: `it_nhat` phải là 12 trở lên, và `quiz_n | quiz_pass | valid_days` là `10 | 90 | 30`.
3. Có thể chỉnh lại số câu và tỉ lệ đạt trong trang Quản trị > Thử thách.
