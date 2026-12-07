-- WISTONE CAPITAL: BÀI KIỂM TRA HIỂU BÀI cho mỗi tài liệu (Thử thách Tri thức v2).
-- Chạy SAU schema-v26-challenge.sql. An toàn khi chạy lại (câu hỏi được cập nhật theo nội dung, không nhân bản).
-- Cách hoạt động:
--   * Tài liệu CHỈ được tính hoàn thành khi người học làm bài trắc nghiệm và đúng >= quiz_pass % (mặc định 95%).
--   * Mỗi lần làm là 1 đề MỚI: máy chủ bốc ngẫu nhiên quiz_n câu (mặc định 5) từ ngân hàng của tài liệu đó
--     và xáo trộn thứ tự phương án. Đáp án KHÔNG bao giờ gửi về máy khách, kể cả sau khi nộp.
--   * Trượt: chờ quiz_cooldown giây (mặc định 60) rồi làm đề mới. Mở đề mới thì đề cũ chưa nộp bị huỷ.
--   * Nộp quá nhanh (< quiz_min_secs giây) bị từ chối; mỗi đề sống 20 phút; tối đa quiz_daily lượt làm/ngày.
--   * Hàm challenge_read cũ (đọc là tính) bị khoá; challenge_import (tính tài liệu đọc lúc chưa đăng nhập) bị tắt.
-- Thêm câu hỏi: insert into public.quiz_questions (doc_id, q, opts) values ('id-tai-lieu', 'Câu hỏi?', array['ĐÚNG','sai 1','sai 2','sai 3']);

alter table public.challenge_settings add column if not exists quiz_n        integer not null default 5   check (quiz_n between 1 and 20);
alter table public.challenge_settings add column if not exists quiz_pass     integer not null default 95  check (quiz_pass between 50 and 100);
alter table public.challenge_settings add column if not exists quiz_cooldown integer not null default 60  check (quiz_cooldown between 0 and 3600);
alter table public.challenge_settings add column if not exists quiz_min_secs integer not null default 10  check (quiz_min_secs between 0 and 600);
alter table public.challenge_settings add column if not exists quiz_daily    integer not null default 60  check (quiz_daily between 1 and 500);

create table if not exists public.quiz_questions (
  id      bigint generated always as identity primary key,
  doc_id  text not null references public.challenge_docs(id) on delete cascade,
  q       text not null,
  opts    text[] not null check (array_length(opts, 1) between 2 and 6),   -- opts[1] là đáp án đúng
  active  boolean not null default true,
  unique (doc_id, q)
);
alter table public.quiz_questions enable row level security;   -- không policy, không grant: máy khách không đọc được đáp án
revoke all on public.quiz_questions from anon, authenticated;

create table if not exists public.quiz_attempts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  doc_id       text not null references public.challenge_docs(id) on delete cascade,
  qids         bigint[] not null,
  perms        jsonb not null,            -- perms[i][j] = vị trí gốc (0 = đúng) của phương án hiển thị thứ j ở câu i
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '20 minutes',
  submitted_at timestamptz,
  correct      integer,
  total        integer,
  passed       boolean
);
create index if not exists quiz_attempts_user_doc on public.quiz_attempts (user_id, doc_id, created_at desc);
alter table public.quiz_attempts enable row level security;
revoke all on public.quiz_attempts from anon, authenticated;

-- NGÂN HÀNG CÂU HỎI (257 câu, 31 tài liệu). Phương án ĐÚNG luôn đứng đầu mảng opts; máy chủ tự xáo trộn khi ra đề.
insert into public.quiz_questions (doc_id, q, opts) values
('quy-tac-cot-loi','Theo tài liệu, vai trò chính của các quy tắc đầu tư là gì?',array['Giới hạn thiệt hại khi sai và giữ bạn ở lại đủ lâu để lãi kép làm việc','Bảo đảm lợi nhuận đều đặn mỗi năm','Giúp chọn đúng thời điểm mua đáy','Giúp tránh được mọi sai lầm']),
('quy-tac-cot-loi','Với tài sản biến động mạnh như cổ phiếu, khung thời gian thường được nhắc cho số tiền đầu tư là bao lâu?',array['Từ năm năm trở lên','Dưới sáu tháng','Đúng một năm','Từ hai đến ba tháng']),
('quy-tac-cot-loi','Quỹ khẩn cấp phổ biến nên bằng bao nhiêu?',array['Ba đến sáu tháng chi tiêu thiết yếu','Một tuần thu nhập','Mười hai tháng lợi nhuận đầu tư','Toàn bộ số tiền đang đầu tư']),
('quy-tac-cot-loi','Vì sao cần có quỹ khẩn cấp trước khi đầu tư?',array['Để không phải bán tài sản đầu tư khi có chi phí bất ngờ','Để có thêm tiền mua khi giá tăng','Để tăng đòn bẩy an toàn hơn','Để trả phí giao dịch']),
('quy-tac-cot-loi','Theo tài liệu, đâu là kết quả chắc chắn duy nhất trong đầu tư?',array['Chi phí','Lợi nhuận','Cổ tức','Mức tăng giá']),
('quy-tac-cot-loi','Tài liệu khuyên gì về đòn bẩy?',array['Tránh đòn bẩy khi chưa trải qua một chu kỳ giảm','Dùng đòn bẩy khi thị trường đang tăng','Dùng đòn bẩy để gỡ lỗ nhanh','Đòn bẩy giúp giảm rủi ro']),
('quy-tac-cot-loi','Nên xem lại danh mục theo cách nào?',array['Theo lịch, mỗi quý hoặc mỗi nửa năm','Kiểm tra giá nhiều lần mỗi ngày','Chỉ khi có tin nóng','Mỗi khi cảm thấy lo lắng']),
('quy-tac-cot-loi','Ba quy tắc đầu tiên trong danh sách bảo vệ bạn khỏi điều gì?',array['Bị buộc phải bán','Cảm xúc của chính mình','Phí giao dịch cao','Lạm phát']),
('quy-tac-cot-loi','Theo tài liệu, cách phổ biến nhất biến một đợt giảm tạm thời thành khoản lỗ thật là gì?',array['Bán vì hoảng loạn','Đa dạng hóa','Giữ quỹ khẩn cấp','Viết kế hoạch đầu tư']),
('phan-bo-von','Câu hỏi đúng hơn "mua gì?" khi bắt đầu phân bổ vốn là gì?',array['Tiền này dùng cho việc gì và bao giờ tôi cần nó?','Mã nào đang tăng mạnh nhất?','Ai đang lãi nhiều nhất?','Sàn nào có phí thấp nhất?']),
('phan-bo-von','"Khả năng chịu rủi ro" (risk capacity) nói về điều gì?',array['Hoàn cảnh tài chính cho phép bạn mất bao nhiêu','Bạn chịu đựng được bao nhiêu về mặt tâm lý','Mức lãi kỳ vọng mỗi năm','Số mã cổ phiếu bạn nắm giữ']),
('phan-bo-von','Khi khả năng và mức độ chịu rủi ro khác nhau, nên dùng mức nào?',array['Mức thấp hơn trong hai mức','Mức cao hơn trong hai mức','Trung bình cộng hai mức','Mức do bảng tính đề xuất']),
('phan-bo-von','Mức độ chịu rủi ro (risk tolerance) thật sự được biết rõ khi nào?',array['Sau khi trải qua một đợt giảm','Khi làm bảng câu hỏi','Khi thị trường đang tăng','Khi mở tài khoản']),
('phan-bo-von','Trong khung ba giỏ tiền, giỏ nào là nơi đầu tư vào cổ phiếu và tài sản biến động mạnh?',array['Giỏ tăng trưởng dài hạn','Giỏ an toàn và thanh khoản','Giỏ mục tiêu trung hạn','Cả ba giỏ như nhau']),
('phan-bo-von','Giỏ "mục tiêu trung hạn" dành cho mục tiêu trong khoảng bao lâu?',array['Khoảng 1 đến 5 năm','Dưới 1 tháng','Trên 20 năm','Không có thời hạn']),
('phan-bo-von','Tài liệu nêu ví dụ nào về rủi ro nền tảng?',array['Sàn FTX sụp đổ tháng 11 năm 2022','Khủng hoảng năm 1929','Bong bóng hoa tulip','Quỹ LTCM năm 1998']),
('phan-bo-von','Theo nhiều nghiên cứu được nhắc, điều gì ảnh hưởng đến mức biến động danh mục nhiều hơn việc chọn từng mã?',array['Cách phân chia giữa các nhóm tài sản','Giờ đặt lệnh trong ngày','Số lần kiểm tra giá','Tên công ty chứng khoán']),
('phan-bo-von','Bản chính sách đầu tư một trang nên ghi lịch xem lại thế nào?',array['Mỗi quý hoặc mỗi nửa năm','Mỗi giờ','Mỗi khi có tin tức trong ngày','Mười năm một lần']),
('dong-tien-dinh-ky','Trong thứ tự ưu tiên của dòng tiền, việc nào đứng trước đầu tư dài hạn?',array['Quỹ khẩn cấp và trả nợ lãi suất cao','Mua tài sản rủi ro cao','Các khoản tùy chọn','Mua thêm khi giá tăng']),
('dong-tien-dinh-ky','Vì sao trả nợ lãi suất cao được ưu tiên?',array['Nó tương đương một mức lợi suất chắc chắn','Vì nợ sẽ tự biến mất','Vì ngân hàng bắt buộc','Vì đầu tư luôn lỗ']),
('dong-tien-dinh-ky','Mua định kỳ (DCA) là gì?',array['Đầu tư số tiền cố định vào những khoảng thời gian cố định, bất kể giá','Chỉ mua khi giá giảm mạnh','Mua toàn bộ một lần khi giá đẹp','Vay tiền để mua đều mỗi tháng']),
('dong-tien-dinh-ky','Điểm mạnh chính của mua định kỳ theo tài liệu là gì?',array['Về hành vi: không phải chọn thời điểm và tạo thói quen','Bảo đảm luôn có lãi','Luôn tốt hơn đầu tư một lần','Không cần đa dạng hóa']),
('dong-tien-dinh-ky','Trong giai đoạn thị trường tăng dài, nhiều nghiên cứu cho thấy điều gì?',array['Đầu tư một lần ngay từ đầu thường cho kết quả tốt hơn','Mua định kỳ luôn thắng','Không nên đầu tư','Nên dùng đòn bẩy']),
('dong-tien-dinh-ky','Danh mục mục tiêu 60/40 trở thành 70/30. Cân bằng lại nghĩa là gì?',array['Bán bớt phần đã tăng và bổ sung phần còn lại để về 60/40','Mua thêm phần đang tăng','Giữ nguyên 70/30','Bán hết cổ phiếu']),
('dong-tien-dinh-ky','Mục đích chính của cân bằng lại là gì?',array['Giữ mức rủi ro danh mục đúng với kế hoạch','Luôn tạo ra lợi nhuận cao hơn','Bắt đúng đỉnh thị trường','Giảm số lượng tài sản']),
('dong-tien-dinh-ky','Để giảm phí và thuế khi cân bằng lại, nên ưu tiên cách nào?',array['Dùng dòng tiền mới trước khi bán','Bán toàn bộ rồi mua lại','Vay tiền để mua','Cân bằng mỗi ngày']),
('dong-tien-dinh-ky','Cân bằng lại theo ngưỡng nghĩa là gì?',array['Cân bằng khi một nhóm tài sản lệch khỏi mục tiêu quá biên độ đã đặt','Cân bằng khi đọc tin xấu','Cân bằng khi giá chạm đáy','Không bao giờ cân bằng']),
('dong-tien-dinh-ky','Mua định kỳ nên dùng loại tiền nào?',array['Dòng tiền thật sự dư, không phải tiền giỏ an toàn','Quỹ khẩn cấp','Tiền vay','Tiền cần dùng trong 3 tháng tới']),
('rui-ro-sut-giam','Theo tài liệu, rủi ro thật là gì?',array['Mất vốn vĩnh viễn hoặc bị buộc phải bán đúng đáy','Giá lên xuống hằng ngày','Thị trường đi ngang','Không có tin tức']),
('rui-ro-sut-giam','Sau khi giảm 50%, cần tăng bao nhiêu để hòa vốn?',array['100%','50%','25%','75%']),
('rui-ro-sut-giam','Sau khi giảm 20%, cần tăng bao nhiêu để hòa vốn?',array['25%','20%','15%','40%']),
('rui-ro-sut-giam','Công thức mức tăng cần để hòa vốn sau khi giảm L% là gì?',array['L chia (100 trừ L), nhân 100','L nhân 2','100 trừ L','L chia 100']),
('rui-ro-sut-giam','Vốn 100 triệu, chấp nhận mất 1%, mức sai cách giá vào 10%. Quy mô vị thế tối đa là bao nhiêu?',array['10 triệu đồng','1 triệu đồng','20 triệu đồng','100 triệu đồng']),
('rui-ro-sut-giam','Nếu mức sai chỉ cách giá vào 5% (vốn 100 triệu, rủi ro 1%), quy mô có thể là bao nhiêu?',array['20 triệu đồng','5 triệu đồng','10 triệu đồng','50 triệu đồng']),
('rui-ro-sut-giam','Trong khủng hoảng, điều gì xảy ra với đa dạng hóa?',array['Nhiều tài sản có xu hướng giảm cùng lúc nên đa dạng hóa kém hiệu quả hơn kỳ vọng','Đa dạng hóa loại bỏ hoàn toàn rủi ro','Tài sản luôn đi ngược nhau','Không ảnh hưởng gì']),
('rui-ro-sut-giam','Tài liệu nói gì về bình quân giá xuống?',array['Không bình quân chỉ để "gỡ"; chỉ mua thêm nếu luận điểm vẫn đúng','Luôn bình quân giá xuống','Bình quân bằng tiền vay','Bình quân là cách chắc chắn hòa vốn']),
('rui-ro-sut-giam','Nên xem mức sụt giảm tối đa trong lịch sử của một tài sản như thế nào?',array['Như một con số tối thiểu, không phải giới hạn','Như mức giảm tối đa có thể xảy ra','Như con số không quan trọng','Như mục tiêu lợi nhuận']),
('khi-khung-hoang','Trong khủng hoảng 2007 - 2009, S&P 500 giảm khoảng bao nhiêu?',array['Khoảng -57%','Khoảng -10%','Khoảng -89%','Khoảng -34%']),
('khi-khung-hoang','Đợt giảm tháng 2 - 3/2020 của S&P 500 quay lại đỉnh khoảng khi nào?',array['Khoảng tháng 8/2020','Khoảng năm 2030','Khoảng năm 2015','Khoảng năm 1954']),
('khi-khung-hoang','Sau khủng hoảng 2000 - 2002, Nasdaq Composite mất khoảng bao lâu để quay lại đỉnh?',array['Đến khoảng năm 2015','Vài tuần','Đến năm 2003','Chưa bao giờ quay lại']),
('khi-khung-hoang','Bài học từ bảng các cuộc khủng hoảng là gì?',array['Có cuộc phục hồi vài tháng, có cuộc mất hàng thập kỷ, và không ai biết trước','Mọi cuộc khủng hoảng đều phục hồi trong một năm','Khủng hoảng có thể dự báo chính xác','Thị trường không bao giờ phục hồi']),
('khi-khung-hoang','Trước khủng hoảng, tiền cần dùng trong bao lâu nên nằm ở tài sản an toàn?',array['12 đến 24 tháng','1 tuần','10 năm','Không cần']),
('khi-khung-hoang','Việc đầu tiên nên làm khi thị trường rơi mạnh là gì?',array['Dừng lại, không ra quyết định lớn trong cùng ngày','Bán toàn bộ ngay','Vay tiền mua thêm','Chuyển hết sang một tài sản']),
('khi-khung-hoang','Nếu muốn mua thêm trong khủng hoảng, tài liệu khuyên thế nào?',array['Chia nhiều đợt từ dòng tiền đã dự phòng, không dồn một lần, không vay','Dồn toàn bộ một lần khi thấy đáy','Vay ngân hàng để mua','Dùng quỹ khẩn cấp']),
('khi-khung-hoang','Sau khủng hoảng, nếu bạn gần như đã bán tháo thì điều đó cho thấy gì?',array['Mức rủi ro trong danh mục cao hơn mức bạn thật sự chịu được','Bạn đã làm đúng','Nên tăng đòn bẩy','Thị trường sẽ không giảm nữa']),
('khi-khung-hoang','Giá giảm có đồng nghĩa luận điểm đầu tư đã sai không?',array['Không; cần đối chiếu lý do mua còn đúng không','Có, luôn luôn','Có, nếu giảm quá 5%','Không cần quan tâm luận điểm']),
('thi-truong-uptrend','Uptrend được mô tả là gì?',array['Giai đoạn giá tạo đỉnh và đáy sau cao hơn đỉnh và đáy trước','Lời dự báo giá sẽ tiếp tục tăng','Giai đoạn giá đi ngang','Giai đoạn mọi tài sản đều an toàn']),
('thi-truong-uptrend','Uptrend là mô tả về điều gì?',array['Những gì đã xảy ra, không phải dự báo','Những gì chắc chắn sẽ xảy ra','Ý kiến của chuyên gia','Mức lãi được bảo đảm']),
('thi-truong-uptrend','FOMO trong uptrend nghĩa là gì?',array['Mua vì thấy người khác đang lãi, không vì có luận điểm','Bán vì sợ lỗ','Giữ tiền mặt quá nhiều','Cân bằng lại theo lịch']),
('thi-truong-uptrend','Theo tài liệu, nhiều người bị thanh lý khi xu hướng đảo chiều vì đã làm gì trong uptrend?',array['Tăng đòn bẩy vì mọi thứ đang "dễ"','Giữ đúng tỷ trọng','Chốt lời từng phần','Viết kế hoạch trước']),
('thi-truong-uptrend','Mục đích của quy tắc chốt lời viết trước là gì?',array['Biến một phần lợi nhuận thành thực tế, không phải bán đúng đỉnh','Bán chính xác tại đỉnh','Mua thêm khi giá tăng','Tránh phải trả thuế']),
('thi-truong-uptrend','Chỉ số P/E, P/S nên được dùng thế nào trong uptrend?',array['Làm bối cảnh về mức giá đang trả, không phải công cụ chọn thời điểm','Để biết chính xác ngày thị trường đảo chiều','Để quyết định vay thêm','Không có ý nghĩa gì']),
('thi-truong-uptrend','Câu hỏi tự kiểm tra nào được tài liệu nêu ra?',array['Nếu tài sản này giảm 40% trong một năm, tôi có giữ đúng kế hoạch không?','Bao giờ tôi sẽ giàu?','Ai đang lãi nhiều nhất nhóm?','Nên vay bao nhiêu?']),
('thi-truong-uptrend','"Nhầm may mắn với kỹ năng" xảy ra vì sao trong thị trường tăng?',array['Vì gần như mọi quyết định đều trông đúng','Vì ai cũng thua lỗ','Vì giá không thay đổi','Vì phí giao dịch bằng 0']),
('thi-truong-downtrend','Mức giảm từ 10% trở lên so với đỉnh gần nhất thường được gọi là gì?',array['Điều chỉnh (correction)','Thị trường gấu','Bong bóng','Uptrend']),
('thi-truong-downtrend','Thị trường gấu (bear market) theo quy ước thông dụng là giảm bao nhiêu từ đỉnh?',array['Từ 20% trở lên','Từ 5% trở lên','Từ 50% trở lên','Từ 1% trở lên']),
('thi-truong-downtrend','Ưu tiên số một trong downtrend theo tài liệu là gì?',array['Bảo vệ khả năng ở lại, không bị buộc phải bán','Bán hết để giữ tiền','Vay tiền mua đáy','Dự đoán đáy chính xác']),
('thi-truong-downtrend','Ví dụ mua 10 triệu mỗi tháng ở giá 100, 80, 60, 80, 100 cho giá vốn trung bình khoảng bao nhiêu?',array['Khoảng 81,1','Đúng 84','Đúng 100','Khoảng 60']),
('thi-truong-downtrend','Ví dụ mua đều khi giá giảm minh họa điều gì?',array['Cơ chế mua được nhiều đơn vị hơn khi giá thấp, không bảo đảm lãi','Chắc chắn có lãi','Giá luôn hồi phục','Nên dồn toàn bộ tiền một lần']),
('thi-truong-downtrend','Điều nào KHÔNG nên làm trong downtrend?',array['Vay để "gỡ" khoản lỗ','Tiếp tục dòng tiền định kỳ nếu thu nhập ổn định','Chia nhỏ khi mua thêm','Tắt thông báo giá']),
('thi-truong-downtrend','Vì sao không nên bán hết rồi chờ "khi nào chắc chắn" mới quay lại?',array['Cảm giác chắc chắn thường chỉ đến sau khi giá đã tăng','Vì phí bán quá cao','Vì thị trường đóng cửa','Vì không được phép bán']),
('thi-truong-downtrend','Khi giá giảm, trước khi mua thêm cần kiểm tra điều gì?',array['Nợ, dòng tiền, khả năng tồn tại của doanh nghiệp và lý do ban đầu','Giá của hôm qua','Số người đang bán','Màu của biểu đồ']),
('thi-truong-downtrend','Tài liệu nói gì về cảm xúc khi mất mát?',array['Người ta đau vì mất mát mạnh hơn vui vì được lợi tương đương','Người ta vui khi lỗ','Mất mát không ảnh hưởng quyết định','Lãi và lỗ gây cảm xúc như nhau']),
('lai-kep','Lãi kép nghĩa là gì?',array['Lãi của kỳ trước được cộng vào vốn để sinh lãi ở kỳ sau','Lãi chỉ tính trên vốn ban đầu','Lãi được rút ra mỗi kỳ','Lãi nhân đôi mỗi năm']),
('lai-kep','Theo tài liệu, biến số mạnh nhất trong đầu tư dài hạn là gì?',array['Thời gian','May mắn','Tin tức','Đòn bẩy']),
('lai-kep','100 triệu tăng đều 7% mỗi năm, sau 30 năm khoảng bao nhiêu?',array['Khoảng 761 triệu','Khoảng 197 triệu','Khoảng 387 triệu','Khoảng 310 triệu']),
('lai-kep','Theo quy tắc 72, ở mức lợi suất 4% vốn tăng gấp đôi sau khoảng bao lâu?',array['Khoảng 18 năm','Khoảng 10 năm','Khoảng 36 năm','Khoảng 4 năm']),
('lai-kep','Theo quy tắc 72, ở mức 7% vốn tăng gấp đôi sau khoảng bao lâu?',array['Khoảng 10 năm','Khoảng 7 năm','Khoảng 18 năm','Khoảng 72 năm']),
('lai-kep','Góp 5 triệu mỗi tháng trong 20 năm với lợi suất giả định 6%/năm, số tiền cuối kỳ khoảng bao nhiêu?',array['Khoảng 2,31 tỷ đồng','Đúng 1,2 tỷ đồng','Khoảng 600 triệu','Khoảng 10 tỷ']),
('lai-kep','Điều nào là "lãi kép chạy ngược" theo tài liệu?',array['Phí hằng năm và nợ lãi cao','Cổ tức tái đầu tư','Góp vốn đều đặn','Bắt đầu sớm']),
('lai-kep','Vì sao bắt đầu sớm lại đáng giá?',array['Vì thời gian cho lãi sinh trên lãi, đường tăng trưởng càng về sau càng dốc','Vì giá luôn rẻ hơn','Vì không phải trả phí','Vì không có rủi ro']),
('lam-phat-lai-suat','Lạm phát là gì?',array['Mức tăng chung của giá hàng hóa và dịch vụ theo thời gian','Mức tăng giá của một cổ phiếu','Lãi suất ngân hàng','Thu nhập tăng thêm']),
('lam-phat-lai-suat','Với lạm phát giả định 4%/năm, 100 triệu để yên sau 18 năm còn sức mua khoảng bao nhiêu?',array['Khoảng 49 triệu đồng hiện nay','Vẫn 100 triệu','Khoảng 200 triệu','Khoảng 4 triệu']),
('lam-phat-lai-suat','Công thức chính xác của lợi suất thực là gì?',array['(1 + danh nghĩa) ÷ (1 + lạm phát) − 1','Danh nghĩa cộng lạm phát','Danh nghĩa nhân lạm phát','Lạm phát trừ danh nghĩa']),
('lam-phat-lai-suat','Lợi suất danh nghĩa 7%, lạm phát 4% cho lợi suất thực khoảng bao nhiêu?',array['Khoảng 2,9%','Đúng 3%','11%','1,75%']),
('lam-phat-lai-suat','Nếu lạm phát cao hơn lợi suất danh nghĩa thì sao?',array['Lợi suất thực âm: bạn nghèo đi dù số dư tăng','Bạn giàu lên nhanh hơn','Không có ảnh hưởng','Lợi suất thực bằng 0']),
('lam-phat-lai-suat','Ngân hàng trung ương thường làm gì để làm nguội lạm phát?',array['Tăng lãi suất','Giảm lãi suất','In thêm tiền','Đóng cửa thị trường']),
('lam-phat-lai-suat','Lãi suất tăng thường ảnh hưởng thế nào đến tài sản định giá cao dựa vào tăng trưởng xa?',array['Nhạy cảm hơn vì giá trị hiện tại của dòng tiền tương lai giảm','Không bị ảnh hưởng','Luôn tăng giá','Được bảo vệ hoàn toàn']),
('lam-phat-lai-suat','Khi so sánh các lựa chọn đầu tư, nên dùng con số nào?',array['Lợi suất thực','Chỉ lợi suất danh nghĩa','Số dư tài khoản','Giá cao nhất từng đạt']),
('doc-bao-cao-tai-chinh','Báo cáo nào cho biết tại một thời điểm doanh nghiệp có gì và nợ gì?',array['Bảng cân đối kế toán','Kết quả kinh doanh','Lưu chuyển tiền tệ','Báo cáo thường niên của đối thủ']),
('doc-bao-cao-tai-chinh','Báo cáo nào cho biết tiền thực sự vào và ra bao nhiêu?',array['Lưu chuyển tiền tệ','Kết quả kinh doanh','Bảng cân đối kế toán','Biên bản họp cổ đông']),
('doc-bao-cao-tai-chinh','Vì sao cần đọc cả ba báo cáo cùng nhau?',array['Vì lợi nhuận kế toán có thể khác tiền thật','Vì luật bắt buộc','Vì một báo cáo luôn sai','Vì ba báo cáo giống hệt nhau']),
('doc-bao-cao-tai-chinh','ROE được tính thế nào?',array['Lợi nhuận ròng chia vốn chủ sở hữu','Doanh thu chia tổng nợ','Giá cổ phiếu chia lợi nhuận','Tiền mặt chia doanh thu']),
('doc-bao-cao-tai-chinh','Vì sao cần xem ROE cùng mức nợ?',array['Nợ cao có thể làm ROE nhìn đẹp một cách giả tạo','Nợ không liên quan đến ROE','Nợ luôn làm ROE bằng 0','Vì ROE chỉ tính tiền mặt']),
('doc-bao-cao-tai-chinh','Dòng tiền tự do là gì?',array['Dòng tiền từ hoạt động trừ chi đầu tư','Doanh thu trừ thuế','Tổng tiền gửi ngân hàng','Lợi nhuận cộng nợ vay']),
('doc-bao-cao-tai-chinh','Dấu hiệu nào cần nhìn kỹ hơn?',array['Doanh thu tăng nhưng dòng tiền hoạt động liên tục âm','Nợ giảm dần','Dòng tiền tự do dương ổn định','Biên lợi nhuận ổn định']),
('doc-bao-cao-tai-chinh','Liên tục phát hành thêm cổ phiếu ảnh hưởng gì đến bạn?',array['Làm loãng phần sở hữu của bạn','Tăng phần sở hữu của bạn','Không ảnh hưởng','Bảo đảm cổ tức']),
('doc-bao-cao-tai-chinh','P/E và P/S chỉ có ý nghĩa khi nào?',array['Khi so với chính doanh nghiệp qua thời gian và với doanh nghiệp cùng ngành','Khi đứng riêng một mình','Khi so với doanh nghiệp khác ngành bất kỳ','Không bao giờ có ý nghĩa']),
('dinh-gia-co-ban','Theo tài liệu, giá và giá trị khác nhau thế nào?',array['Giá là thứ bạn trả, giá trị là thứ bạn nhận','Giá và giá trị luôn bằng nhau','Giá trị là giá hôm qua','Giá là lợi nhuận của công ty']),
('dinh-gia-co-ban','Điểm yếu của phương pháp chiết khấu dòng tiền (DCF) là gì?',array['Kết quả rất nhạy với giả định về tăng trưởng và lãi suất chiết khấu','Không có cơ sở lý thuyết','Chỉ dùng cho ngân hàng','Luôn cho kết quả giống nhau']),
('dinh-gia-co-ban','Biên an toàn là gì?',array['Khoảng đệm khi mua thấp hơn giá trị ước tính để bù sai số','Mức lãi tối thiểu được bảo đảm','Phí giao dịch thấp nhất','Mức giá cao nhất được phép mua']),
('dinh-gia-co-ban','Ước tính giá trị khoảng 100 và chỉ trả tối đa 70 thì biên an toàn là bao nhiêu?',array['30%','70%','100%','7%']),
('dinh-gia-co-ban','"Bẫy giá trị" là gì?',array['Doanh nghiệp suy yếu trông rẻ nhưng không tốt','Tài sản đắt sắp giảm','Doanh nghiệp tốt giá hợp lý','Quỹ chỉ số phí thấp']),
('dinh-gia-co-ban','Tài liệu nói gì về tài sản đắt?',array['Có thể còn đắt hơn trong nhiều năm, không có nghĩa sắp giảm','Chắc chắn sắp giảm','Nên bán khống ngay','Luôn là bong bóng']),
('dinh-gia-co-ban','Với tài sản không tạo dòng tiền rõ ràng, nên làm gì?',array['Giảm quy mô vị thế tương ứng vì định giá bất định hơn','Tăng quy mô vì tiềm năng lớn','Dùng đòn bẩy','Định giá bằng P/E như bình thường']),
('dinh-gia-co-ban','Tỷ số P/E, P/S dễ gây hiểu lầm khi nào?',array['Khi so khác ngành hoặc khi lợi nhuận ở đỉnh hay đáy chu kỳ','Khi so cùng ngành','Khi so qua nhiều năm','Không bao giờ']),
('quy-chi-so-etf','Quỹ chỉ số là gì?',array['Quỹ cố gắng sao chép một chỉ số bằng cách nắm giữ các thành phần của chỉ số','Quỹ chọn vài cổ phiếu nóng nhất','Quỹ chỉ giữ tiền mặt','Quỹ bảo đảm lãi cố định']),
('quy-chi-so-etf','ETF thường được giao dịch thế nào?',array['Trên sàn như một cổ phiếu','Chỉ qua ngân hàng một lần mỗi năm','Không thể giao dịch','Chỉ bằng tiền mã hóa']),
('quy-chi-so-etf','Mục tiêu của đầu tư thụ động là gì?',array['Đi theo thị trường','Vượt thị trường','Chọn đúng thời điểm','Bảo đảm không lỗ']),
('quy-chi-so-etf','Phí của quỹ thụ động so với chủ động thường thế nào?',array['Thường thấp hơn','Thường cao hơn','Luôn bằng nhau','Không có phí']),
('quy-chi-so-etf','Một số nghiên cứu cho thấy điều gì về quỹ chủ động sau khi trừ phí?',array['Nhiều quỹ không vượt được chỉ số tương ứng trong dài hạn','Mọi quỹ chủ động đều thắng','Mọi quỹ chủ động đều kém','Phí không ảnh hưởng kết quả']),
('quy-chi-so-etf','"Tracking difference" là gì?',array['Sai lệch giữa kết quả của quỹ và chỉ số nó theo dõi','Phí rút tiền','Số cổ phiếu trong quỹ','Tên chỉ số']),
('quy-chi-so-etf','Khi thị trường giảm sâu, quỹ chỉ số thế nào?',array['Cũng giảm, vì đa dạng hóa không loại bỏ rủi ro thị trường','Luôn tăng','Không bị ảnh hưởng','Được bảo hiểm toàn bộ']),
('quy-chi-so-etf','Điều nào nên kiểm tra trước khi mua quỹ?',array['Chỉ số theo dõi, tổng chi phí, cấu trúc và nơi lưu ký','Màu logo của quỹ','Số người theo dõi trên mạng','Giá đơn vị càng thấp càng tốt']),
('tam-ly-dau-tu','Theo tài liệu, hầu hết sai lầm đầu tư đến từ đâu?',array['Cách não bộ xử lý rủi ro và mất mát','Thiếu thông tin','Phí giao dịch','Thiếu vốn']),
('tam-ly-dau-tu','Nỗi đau mất mát thường được ước tính mạnh hơn niềm vui của lợi ích tương đương khoảng bao nhiêu?',array['Khoảng gấp đôi','Bằng nhau','Gấp mười','Chỉ bằng một nửa']),
('tam-ly-dau-tu','Cách chống FOMO và hành vi bầy đàn được tài liệu gợi ý là gì?',array['Chờ 48 giờ và viết luận điểm trước khi mua','Mua ngay trước khi lỡ','Hỏi ý kiến nhóm chat','Vay thêm để mua nhiều hơn']),
('tam-ly-dau-tu','"Neo giá" là thiên kiến gì?',array['Bám vào giá mua hoặc giá đỉnh cũ làm chuẩn','Chỉ đọc tin ủng hộ mình','Giao dịch quá nhiều','Mua vì người khác mua']),
('tam-ly-dau-tu','Câu hỏi nào giúp chống neo giá?',array['Nếu hôm nay có tiền mặt, tôi có mua tài sản này ở giá này không?','Giá mua ban đầu của tôi là bao nhiêu?','Đỉnh cũ là bao nhiêu?','Ai đang mua nhiều nhất?']),
('tam-ly-dau-tu','Thiên kiến xác nhận là gì?',array['Chỉ đọc thông tin ủng hộ quan điểm của mình','Đánh giá thấp khả năng của mình','Sợ bỏ lỡ cơ hội','Bám vào giá cũ']),
('tam-ly-dau-tu','Cách chống thiên kiến chi phí chìm là gì?',array['Chỉ xét tương lai: luận điểm hôm nay còn đúng không?','Mua thêm vì đã bỏ nhiều tiền','Giữ mãi để gỡ vốn','Không bao giờ bán']),
('tam-ly-dau-tu','Theo tài liệu, nên chống thiên kiến bằng cách nào?',array['Bằng quy tắc và hệ thống, không bằng ý chí','Bằng cách cố gắng mạnh mẽ hơn','Bằng cách xem giá thường xuyên hơn','Không thể chống được']),
('tam-ly-dau-tu','"Tạo ma sát cho quyết định bốc đồng" có thể là việc gì?',array['Đợi qua đêm, xóa ứng dụng giao dịch khỏi màn hình chính','Bật thông báo giá liên tục','Giao dịch nhanh hơn','Dùng đòn bẩy']),
('nhan-dien-lua-dao','Dấu hiệu cảnh báo lừa đảo nào được nêu?',array['Cam kết lợi nhuận cao hoặc "chắc chắn"','Có giấy phép tra cứu được','Công bố rủi ro rõ ràng','Cho phép rút tiền dễ dàng']),
('nhan-dien-lua-dao','Mô hình Ponzi hoạt động thế nào?',array['Trả lãi cho người cũ bằng tiền của người mới','Đầu tư vào quỹ chỉ số','Cho vay có thế chấp','Bán hàng hóa thật']),
('nhan-dien-lua-dao','Vụ Madoff bị phát hiện năm nào?',array['2008','1998','2020','1929']),
('nhan-dien-lua-dao','Bị yêu cầu nộp thêm "phí" hoặc "thuế" để rút tiền là dấu hiệu gì?',array['Dấu hiệu rất thường gặp của nền tảng giả','Quy trình bình thường','Ưu đãi đặc biệt','Bảo vệ an toàn']),
('nhan-dien-lua-dao','Khi tra giấy phép một nền tảng, nên làm thế nào?',array['Tự tra trên sổ đăng ký của cơ quan quản lý, không dùng đường dẫn người mời gửi','Bấm vào đường dẫn người mời gửi','Hỏi chính nền tảng đó','Tin vào ảnh chụp giấy phép']),
('nhan-dien-lua-dao','Trước khi chuyển nhiều tiền, tài liệu gợi ý thử điều gì?',array['Rút thử một khoản nhỏ và chú ý nếu bị chặn hoặc đòi thêm phí','Nạp gấp đôi để được ưu đãi','Chia sẻ mật khẩu để được hỗ trợ','Mời thêm bạn bè']),
('nhan-dien-lua-dao','Thông tin nào KHÔNG bao giờ được chia sẻ với bất kỳ ai?',array['Mật khẩu, mã xác thực, cụm từ khôi phục ví','Tên sàn bạn dùng','Mức phí giao dịch','Tên quỹ chỉ số']),
('nhan-dien-lua-dao','Nếu nghi mình đã bị lừa, việc đầu tiên nên làm là gì?',array['Dừng chuyển tiền ngay và giữ lại tin nhắn, chứng từ','Nộp thêm phí để rút','Xóa hết tin nhắn','Chờ thêm vài tháng']),
('nhan-dien-lua-dao','Theo tài liệu, kẻ lừa đảo khai thác điều gì?',array['Niềm tin, sự cấp bách và mong muốn thoát khó khăn','Sự thiếu thông minh của nạn nhân','Phí giao dịch thấp','Luật pháp quốc tế']),
('an-toan-tai-san-so','Hai nhóm rủi ro khi giữ tài sản trên sàn là gì?',array['Rủi ro bên thứ ba và rủi ro cá nhân','Rủi ro lạm phát và lãi suất','Rủi ro thời tiết và dịch bệnh','Rủi ro thuế và phí']),
('an-toan-tai-san-so','Vì sao nên tránh xác thực hai lớp bằng SMS khi có lựa chọn khác?',array['Vì SIM có thể bị chiếm','Vì SMS tốn phí','Vì SMS quá chậm','Vì sàn không hỗ trợ']),
('an-toan-tai-san-so','Mật khẩu nên được dùng thế nào?',array['Dài, riêng biệt cho từng dịch vụ, lưu bằng trình quản lý mật khẩu','Dùng chung một mật khẩu dễ nhớ','Ghi lên mạng xã hội','Dùng ngày sinh']),
('an-toan-tai-san-so','Bằng chứng dự trữ của sàn có giới hạn gì?',array['Chỉ là một phần bức tranh nếu không cho thấy cả nghĩa vụ phải trả','Bảo đảm sàn không bao giờ phá sản','Không có ý nghĩa gì','Thay thế giấy phép']),
('an-toan-tai-san-so','Sự kiện nào cho thấy để toàn bộ tài sản ở một bên giữ là rủi ro thật?',array['Sàn FTX sụp đổ tháng 11 năm 2022','Bitcoin mua pizza năm 2010','Black Monday 1987','Bong bóng tulip']),
('an-toan-tai-san-so','Tự lưu ký có đặc điểm gì?',array['Chuyển trách nhiệm sang bạn: mất cụm từ khôi phục thì không ai giúp được','Sàn sẽ giữ hộ cụm từ khôi phục','Không cần bảo quản gì','Luôn an toàn hơn trong mọi trường hợp']),
('an-toan-tai-san-so','Quy tắc đơn giản về số tiền để trên sàn là gì?',array['Chỉ để số tiền chấp nhận có thể phải chờ lâu hoặc mất mà không ảnh hưởng cuộc sống','Để toàn bộ tài sản cho tiện','Để càng nhiều càng tốt','Để quỹ khẩn cấp trên sàn']),
('an-toan-tai-san-so','Nên vào sàn bằng cách nào?',array['Ứng dụng chính thức hoặc đường dẫn bạn tự lưu','Đường dẫn trong quảng cáo','Đường dẫn người lạ gửi','Kết quả tìm kiếm đầu tiên bất kỳ']),
('bat-dau-dau-tu','Bước đầu tiên trong lộ trình bảy bước là gì?',array['Xác định mục tiêu và thời hạn','Mua cổ phiếu đang tăng','Mở tài khoản đòn bẩy','Theo dõi nhóm chat']),
('bat-dau-dau-tu','"Làm vững nền tài chính" gồm những gì?',array['Quỹ khẩn cấp, trả nợ lãi cao, bảo hiểm cơ bản','Vay để đầu tư','Mua nhiều mã cùng lúc','Theo dõi giá mỗi giờ']),
('bat-dau-dau-tu','Cần bao nhiêu vốn để bắt đầu?',array['Không có con số kỳ diệu; bắt đầu với số tiền nhỏ bạn chấp nhận mất','Ít nhất 1 tỷ đồng','Toàn bộ tiền tiết kiệm','Phải vay thêm']),
('bat-dau-dau-tu','Với khoản đầu tư nhỏ, cần lưu ý điều gì?',array['Phí cố định có thể chiếm tỷ lệ lớn','Không cần quan tâm phí','Nên dùng đòn bẩy','Nên dồn một lần']),
('bat-dau-dau-tu','Lý do nào là lý do tốt để bán?',array['Luận điểm đầu tư đã sai','Giá đang giảm','Giá đang tăng','Người khác đang bán']),
('bat-dau-dau-tu','Có nên dồn hết vốn vào một cơ hội tốt?',array['Không, vì một sai lầm có thể phá hủy danh mục','Có, nếu thấy chắc chắn','Có, nếu bạn bè cũng làm','Có, khi thị trường tăng']),
('bat-dau-dau-tu','Khi tìm lời khuyên, nên hỏi người tư vấn điều gì?',array['Họ kiếm tiền bằng cách nào','Họ lái xe gì','Họ có bao nhiêu người theo dõi','Họ đầu tư bao lâu mỗi ngày']),
('bat-dau-dau-tu','Nên đầu tư hay trả nợ trước?',array['Nợ lãi suất cao thường nên được trả trước','Luôn đầu tư trước','Không bao giờ trả nợ','Vay thêm để đầu tư']),
('bat-dau-dau-tu','Nếu tham gia crypto hoặc cổ phiếu token hóa, tài liệu khuyên gì?',array['Chỉ dùng một phần nhỏ trong giỏ tăng trưởng với số tiền chấp nhận mất','Dồn toàn bộ vốn','Dùng quỹ khẩn cấp','Dùng đòn bẩy cao']),
('xstocks-okx','Bảng sàng lọc xStocks được lập vào ngày nào?',array['14/11/2026','01/01/2026','20/04/2020','10/03/2000']),
('xstocks-okx','Từ 181 token xStocks, sau khi loại ETF, cổ phiếu ưu đãi và mã chưa niêm yết còn bao nhiêu cổ phiếu được chấm điểm?',array['147','181','62','28']),
('xstocks-okx','Rổ A gồm những mã nào?',array['Từ 50 điểm trở lên và không bị "né"','Dưới 40 điểm','Có từ hai cờ đỏ','Mọi mã bán dẫn']),
('xstocks-okx','Trọng số lớn nhất trong cách chấm điểm là yếu tố nào?',array['Định giá 30%','Dòng tiền 10%','Tăng trưởng 15%','Sức khỏe tài chính 20%']),
('xstocks-okx','Cột "Vị trí 52T" bằng 100% nghĩa là gì?',array['Giá đang ở đỉnh vùng 52 tuần','Giá ở đáy 52 tuần','Doanh thu tăng 100%','Điểm tối đa']),
('xstocks-okx','Điểm trong bảng có ý nghĩa gì?',array['Xếp hạng tương đối theo công thức, không phải dự báo giá','Dự báo giá năm sau','Khuyến nghị mua','Mức lãi bảo đảm']),
('xstocks-okx','Vì sao nhóm bộ nhớ và lưu trữ có điểm cao nhưng cần cẩn trọng?',array['Lợi nhuận dự báo đang ở đỉnh chu kỳ, có thể là "bẫy rẻ"','Vì không có số liệu','Vì là ETF','Vì bị loại khỏi OKX']),
('xstocks-okx','Token xStocks khác cổ phiếu gốc ở điểm nào?',array['Giá có thể lệch khi thị trường Mỹ đóng cửa; quyền lợi chưa được kiểm chứng','Hoàn toàn giống cổ phiếu gốc','Luôn có cổ tức gấp đôi','Không bao giờ thay đổi danh sách']),
('xstocks-okx','Tài liệu khuyên dùng bảng như thế nào?',array['Như bước sàng lọc ban đầu để biết nên đọc kỹ doanh nghiệp nào','Như danh sách để mua ngay','Như dự báo giá','Như tín hiệu giao dịch hằng ngày']),
('cung-va-cau','Khi nhiều người muốn mua mà ít hàng, giá thường thế nào?',array['Tăng','Giảm','Đứng yên','Về 0']),
('cung-va-cau','Năm 1973, cấm vận dầu làm giá dầu thay đổi thế nào?',array['Tăng gần gấp bốn lần trong vài tháng','Giảm một nửa','Không thay đổi','Âm 37,63 USD']),
('cung-va-cau','Ngày 20/4/2020, hợp đồng dầu WTI giao tháng 5 chốt phiên ở mức nào?',array['Âm 37,63 USD một thùng','12 USD một thùng','100 USD một thùng','3 USD một thùng']),
('cung-va-cau','Vì sao giá dầu âm năm 2020?',array['Cầu sụp đổ do đại dịch trong khi kho chứa gần đầy','Cấm vận dầu','Chiến tranh Yom Kippur','Thiếu dầu trầm trọng']),
('cung-va-cau','Giá rất cao thường dẫn đến điều gì?',array['Kích thích tăng cung và làm giảm cầu','Làm giảm cung','Làm tăng cầu mãi mãi','Không ảnh hưởng gì']),
('cung-va-cau','Cấm vận dầu 1973 đẩy giá từ khoảng 3 USD lên khoảng bao nhiêu một thùng?',array['Khoảng 12 USD','Khoảng 100 USD','Khoảng 4 USD','Khoảng 50 USD']),
('cung-va-cau','Khi một tài sản tăng chỉ vì nhiều người cùng đổ tiền vào mà nguồn cung không đổi, nên tự hỏi gì?',array['Nhu cầu đó có bền không','Có nên vay thêm không','Có nên bán khống ngay không','Có ai đang lãi không']),
('chi-phi-co-hoi','Chi phí cơ hội là gì?',array['Giá trị của lựa chọn bạn bỏ qua khi chọn cái khác','Phí giao dịch','Thuế phải nộp','Lãi suất ngân hàng']),
('chi-phi-co-hoi','Năm 2010, Laszlo Hanyecz trả bao nhiêu Bitcoin cho hai chiếc pizza?',array['10.000 Bitcoin','100 Bitcoin','1 Bitcoin','1.000.000 Bitcoin']),
('chi-phi-co-hoi','Lúc giao dịch, số Bitcoin mua pizza trị giá khoảng bao nhiêu?',array['Khoảng 41 USD','Khoảng 41 triệu USD','Khoảng 4.100 USD','Khoảng 1 USD']),
('chi-phi-co-hoi','Theo tài liệu, chi phí cơ hội đúng nghĩa là gì?',array['Cái bạn so sánh trước khi chọn, không phải tiếc nuối sau khi biết kết quả','Nỗi tiếc nuối sau khi biết kết quả','Lý do để đuổi theo tài sản đang tăng','Phí ẩn của sàn']),
('chi-phi-co-hoi','Giữ tiền mặt để yên có chi phí cơ hội không?',array['Có, cộng thêm lạm phát bào mòn sức mua','Không, tiền mặt luôn an toàn','Không, vì không có phí','Chỉ khi lãi suất âm']),
('chi-phi-co-hoi','Phí cao được xem là gì?',array['Chi phí cơ hội ẩn','Lợi nhuận','Khoản tiết kiệm','Không quan trọng']),
('chi-phi-co-hoi','Tài liệu cảnh báo không nên dùng chi phí cơ hội để làm gì?',array['Biện minh cho việc đuổi theo cái đang tăng','So sánh các lựa chọn','Lập kế hoạch','Tính phí']),
('bong-bong-tai-san','Bong bóng tài sản được mô tả thế nào?',array['Giá tăng vì nhiều người thấy giá tăng nên mua tiếp, cho đến khi cách rất xa giá trị thật','Giá tăng nhờ lợi nhuận doanh nghiệp tăng đều','Giá đứng yên trong thời gian dài','Giá giảm do thiếu người bán']),
('bong-bong-tai-san','Nasdaq Composite đạt đỉnh 5.048,62 điểm vào ngày nào?',array['10/3/2000','9/10/2002','19/10/1987','20/4/2020']),
('bong-bong-tai-san','Từ đỉnh 3/2000 đến đáy 10/2002, Nasdaq giảm khoảng bao nhiêu?',array['Khoảng 78%','Khoảng 20%','Khoảng 37%','Khoảng 99%']),
('bong-bong-tai-san','Nasdaq mất đến năm nào mới lấy lại đỉnh cũ?',array['2015','2003','2008','2030']),
('bong-bong-tai-san','Tài liệu lưu ý gì về câu chuyện hoa tulip?',array['Một số nhà sử học cho rằng thiệt hại bị kể quá lên, không nên coi là con số chính xác','Có số liệu chính xác tuyệt đối','Xảy ra năm 2000','Là bong bóng lớn nhất lịch sử']),
('bong-bong-tai-san','Dấu hiệu nào thường thấy trong bong bóng?',array['Câu chuyện hấp dẫn lấn át số liệu và câu "lần này khác"','Người mới rời bỏ thị trường','Không ai vay để mua','Giá bám sát giá trị']),
('bong-bong-tai-san','Một tài sản giảm 78% cần tăng bao nhiêu để hòa vốn?',array['Hơn 350%','78%','100%','156%']),
('bong-bong-tai-san','Vì không ai chọn chính xác ngày bong bóng vỡ, tài liệu khuyên gì?',array['Giữ quy mô vị thế hợp lý, không đòn bẩy, có kế hoạch chốt lời viết trước','Bán khống ngay khi thấy giá tăng','Vay thêm để tận dụng','Chờ đến đỉnh rồi bán']),
('rui-ro-va-loi-suat','Nguyên tắc chính của tài liệu "Rủi ro và lợi suất" là gì?',array['Phần thưởng cao hơn thường đi với rủi ro cao hơn','Lợi suất cao không có rủi ro','Rủi ro thấp cho lợi suất cao nhất','Rủi ro và lợi suất không liên quan']),
('rui-ro-va-loi-suat','Theo dữ liệu dài hạn của Mỹ, cổ phiếu công ty lớn có lợi suất bình quân danh nghĩa khoảng bao nhiêu mỗi năm?',array['Khoảng 10%','Khoảng 3%','Khoảng 25%','Khoảng 1%']),
('rui-ro-va-loi-suat','Tín phiếu kho bạc ngắn hạn có lợi suất bình quân khoảng bao nhiêu?',array['Khoảng 3%/năm','Khoảng 10%/năm','Khoảng 5%/năm','Khoảng 15%/năm']),
('rui-ro-va-loi-suat','Năm 2008, S&P 500 (tính cả cổ tức) giảm khoảng bao nhiêu?',array['Khoảng 37%','Khoảng 10%','Khoảng 78%','Khoảng 18%']),
('rui-ro-va-loi-suat','Lợi suất kỳ vọng cao có phải là lợi suất được bảo đảm không?',array['Không; chỉ nhận được nếu chịu đựng được những năm giảm','Có, luôn luôn','Có, nếu giữ đủ 1 năm','Có, với cổ phiếu lớn']),
('rui-ro-va-loi-suat','Lời hứa lợi suất cao mà không rủi ro nên được xem là gì?',array['Dấu hiệu cảnh báo','Cơ hội hiếm có','Điều bình thường','Bảo đảm an toàn']),
('rui-ro-va-loi-suat','Trái phiếu chính phủ dài hạn có lợi suất bình quân khoảng bao nhiêu?',array['Khoảng 5%/năm','Khoảng 10%/năm','Khoảng 3%/năm','Khoảng 20%/năm']),
('thi-truong-hieu-qua','Giả thuyết thị trường hiệu quả gắn với nhà kinh tế nào?',array['Eugene Fama','John Maynard Keynes','Harry Markowitz','Nassim Taleb']),
('thi-truong-hieu-qua','Ví dụ lọ kẹo minh họa điều gì?',array['Trung bình dự đoán của đám đông thường rất gần sự thật','Một người luôn đoán đúng','Đám đông luôn sai','Kẹo càng nhiều càng tốt']),
('thi-truong-hieu-qua','Báo cáo SPIVA thường cho thấy điều gì?',array['Phần lớn quỹ cổ phiếu Mỹ chủ động không vượt được S&P 500 trong 10 đến 15 năm','Mọi quỹ chủ động đều thắng chỉ số','Chỉ số luôn thua quỹ','Không thể so sánh']),
('thi-truong-hieu-qua','Trong ván cược của Warren Buffett, quỹ chỉ số S&P 500 tăng khoảng bao nhiêu sau 10 năm?',array['Khoảng 125,8%','Khoảng 36,3%','Khoảng 10%','Khoảng 500%']),
('thi-truong-hieu-qua','Nhóm quỹ phòng hộ trong ván cược của Buffett tăng trung bình khoảng bao nhiêu?',array['Khoảng 36,3%','Khoảng 125,8%','Khoảng 0%','Khoảng 200%']),
('thi-truong-hieu-qua','Ván cược của Buffett kéo dài trong giai đoạn nào?',array['Từ 2008 đến 2017','Từ 1990 đến 2000','Từ 2020 đến 2022','Từ 1929 đến 1954']),
('thi-truong-hieu-qua','Theo tài liệu, thị trường có hoàn toàn hiệu quả không?',array['Không; bong bóng và sụp đổ cho thấy giá có thể lệch giá trị rất xa','Có, tuyệt đối','Có, trừ khi có chiến tranh','Không bao giờ hiệu quả']),
('thi-truong-hieu-qua','Nhiều nhà đầu tư dài hạn chọn lõi đầu tư như thế nào?',array['Đa dạng, chi phí thấp như quỹ chỉ số','Tập trung vào một cổ phiếu','Dùng đòn bẩy cao','Giao dịch hằng ngày']),
('bay-dan-keynes','Keynes ví thị trường chứng khoán với điều gì?',array['Một cuộc thi sắc đẹp trên báo','Một lọ kẹo','Một cái bập bênh','Một quả bóng xà phòng']),
('bay-dan-keynes','Trong "cuộc thi sắc đẹp" của Keynes, người thắng là ai?',array['Người đoán đúng khuôn mặt mà đám đông sẽ chọn','Người chọn khuôn mặt mình thích nhất','Người chọn đầu tiên','Người không chọn']),
('bay-dan-keynes','Keynes đưa ra so sánh này vào năm nào?',array['1936','1987','2007','1952']),
('bay-dan-keynes','Cổ phiếu GameStop đóng cửa khoảng bao nhiêu vào cuối năm 2020?',array['Khoảng 19 USD','Khoảng 347 USD','Khoảng 483 USD','Khoảng 90 USD']),
('bay-dan-keynes','Giá cao nhất trong phiên của GameStop ngày 28/1/2021 là bao nhiêu?',array['483 USD','347,51 USD','40 USD','19 USD']),
('bay-dan-keynes','Đến giữa tháng 2/2021, giá GameStop quay về khoảng bao nhiêu?',array['Khoảng 40 USD','Khoảng 483 USD','Khoảng 300 USD','Khoảng 1 USD']),
('bay-dan-keynes','Khi lý do duy nhất để mua là "người khác đang mua", bạn cần biết điều gì?',array['Khi nào đám đông đổi ý','Giá trị sổ sách','Phí giao dịch','Lịch trả cổ tức']),
('bay-dan-keynes','Bài học chính từ hiệu ứng bầy đàn là gì?',array['Đừng nhầm đà tăng với giá trị','Luôn đi theo đám đông','Mua ở đỉnh là an toàn','Giá luôn bằng giá trị']),
('da-dang-hoa-enron','Ai chứng minh bằng toán học lợi ích của đa dạng hóa năm 1952?',array['Harry Markowitz','Eugene Fama','Warren Buffett','Robert Merton']),
('da-dang-hoa-enron','Markowitz nhận giải Nobel Kinh tế năm nào?',array['1990','1952','2001','1998']),
('da-dang-hoa-enron','Ý tưởng cốt lõi của Markowitz là gì?',array['Kết hợp tài sản không cùng lên xuống giúp giảm rủi ro mà không nhất thiết giảm lợi suất kỳ vọng','Dồn vốn vào tài sản tốt nhất','Đa dạng hóa luôn làm giảm lợi suất','Chỉ nên giữ tiền mặt']),
('da-dang-hoa-enron','Cổ phiếu Enron đạt đỉnh khoảng bao nhiêu vào tháng 8 năm 2000?',array['Khoảng 90 USD','Khoảng 19 USD','Khoảng 483 USD','Khoảng 1 USD']),
('da-dang-hoa-enron','Enron nộp đơn phá sản vào ngày nào?',array['2/12/2001','10/3/2000','17/8/1998','22/5/2010']),
('da-dang-hoa-enron','Vì sao nhiều nhân viên Enron chịu thiệt hại kép?',array['Họ giữ phần lớn tiền hưu trí bằng cổ phiếu chính công ty','Họ vay tiền đầu tư crypto','Họ mua trái phiếu chính phủ','Họ giữ toàn bộ bằng tiền mặt']),
('da-dang-hoa-enron','Đa dạng hóa có loại bỏ rủi ro thị trường không?',array['Không; khi khủng hoảng nhiều tài sản cùng giảm','Có, hoàn toàn','Có, nếu giữ trên 10 mã','Có, nếu mua cổ phiếu công ty mình']),
('da-dang-hoa-enron','Tài liệu ví đa dạng hóa như điều gì cho những gì bạn không lường được?',array['Bảo hiểm','Đòn bẩy','Phí ẩn','Đặt cược']),
('don-bay-ltcm','Có 10 viên bi, mượn thêm 90 viên, thua 10% thì sao?',array['Mất toàn bộ 10 viên của mình và vẫn nợ 90 viên','Mất 1 viên','Không mất gì','Được thêm 10 viên']),
('don-bay-ltcm','LTCM được thành lập năm nào?',array['1994','1998','1987','2008']),
('don-bay-ltcm','LTCM dùng đòn bẩy khoảng bao nhiêu lần?',array['Hơn 25 lần','2 lần','Không dùng đòn bẩy','1,5 lần']),
('don-bay-ltcm','Sự kiện nào làm thị trường biến động vượt mô hình của LTCM?',array['Nga vỡ nợ ngày 17/8/1998','Sàn FTX sụp đổ','Bong bóng dot-com','Black Monday 1987']),
('don-bay-ltcm','LTCM mất khoảng bao nhiêu trong vài tuần năm 1998?',array['Khoảng 4,6 tỷ USD','Khoảng 46 triệu USD','Khoảng 460 tỷ USD','Khoảng 1 triệu USD']),
('don-bay-ltcm','Bao nhiêu ngân hàng lớn góp tiền cứu LTCM?',array['14','2','50','1']),
('don-bay-ltcm','Với tài sản biến động có đòn bẩy, rủi ro đặc biệt là gì?',array['Vị thế có thể bị thanh lý tự động trước khi giá hồi phục','Lãi chắc chắn gấp đôi','Không bao giờ lỗ quá vốn','Không mất phí']),
('don-bay-ltcm','Nguyên tắc an toàn về vay để đầu tư là gì?',array['Không vay để đầu tư khi chưa trải qua một chu kỳ giảm','Vay càng nhiều càng tốt khi thị trường tăng','Vay để gỡ lỗ','Chỉ vay ngắn hạn']),
('lai-suat-trai-phieu','Khi lãi suất tăng, giá trái phiếu cũ thường thế nào?',array['Giảm','Tăng','Không đổi','Gấp đôi']),
('lai-suat-trai-phieu','Năm 2022, Fed nâng lãi suất điều hành từ 0 - 0,25% lên mức nào vào tháng 12?',array['4,25 - 4,5%','1 - 1,25%','10%','0,5%']),
('lai-suat-trai-phieu','Năm 2022, chỉ số trái phiếu tổng hợp Mỹ giảm khoảng bao nhiêu?',array['Khoảng 13%','Khoảng 37%','Khoảng 1%','Không giảm']),
('lai-suat-trai-phieu','Năm 2022, S&P 500 (kể cả cổ tức) giảm khoảng bao nhiêu?',array['Khoảng 18%','Khoảng 57%','Khoảng 5%','Tăng 20%']),
('lai-suat-trai-phieu','Điều bất thường của năm 2022 là gì?',array['Cổ phiếu và trái phiếu giảm cùng lúc','Trái phiếu tăng mạnh','Lãi suất giảm về 0','Cổ phiếu tăng gấp đôi']),
('lai-suat-trai-phieu','Loại trái phiếu nào chịu rủi ro lãi suất lớn hơn?',array['Trái phiếu kỳ hạn dài','Trái phiếu kỳ hạn rất ngắn','Tiền mặt','Không có loại nào']),
('lai-suat-trai-phieu','Kết hợp cổ phiếu và trái phiếu có bảo đảm giảm biến động mọi năm không?',array['Không, thường giúp nhưng không bảo đảm mọi năm','Có, luôn luôn','Có, nếu tỷ lệ 60/40','Không bao giờ giúp']),
('lai-suat-trai-phieu','Vì sao giá trái phiếu cũ trả 3 đồng giảm khi có trái phiếu mới trả 5 đồng?',array['Vì phải giảm giá thì mới có người mua tờ trả lãi thấp hơn','Vì trái phiếu cũ bị hủy','Vì lãi suất giảm','Vì trái phiếu cũ trả nhiều hơn']),
('thien-nga-den','"Thiên nga đen" chỉ loại biến cố nào?',array['Hiếm, tác động rất lớn, sau khi xảy ra ai cũng thấy "đáng lẽ phải biết"','Thường xuyên và dự đoán được','Nhỏ và không ảnh hưởng','Chỉ xảy ra với tài sản số']),
('thien-nga-den','Ai dùng hình ảnh "thiên nga đen" trong cuốn sách năm 2007?',array['Nassim Taleb','Eugene Fama','John Keynes','Harry Markowitz']),
('thien-nga-den','Ngày Black Monday 19/10/1987, Dow Jones giảm khoảng bao nhiêu trong một phiên?',array['Khoảng 22,6%','Khoảng 2%','Khoảng 50%','Khoảng 78%']),
('thien-nga-den','Từ 19/2 đến 23/3/2020, S&P 500 giảm khoảng bao nhiêu?',array['Khoảng 34% trong khoảng 33 ngày','Khoảng 10% trong một năm','Khoảng 89%','Không giảm']),
('thien-nga-den','Cơ chế ngắt giao dịch của sàn Mỹ được kích hoạt bao nhiêu lần trong tháng 3/2020?',array['Bốn lần','Một lần','Mười lần','Không lần nào']),
('thien-nga-den','Điểm cốt lõi về thiên nga đen theo tài liệu là gì?',array['Không dự đoán được, nhưng có thể chuẩn bị để không bị đánh bại','Có thể dự đoán chính xác','Nên bỏ qua vì hiếm','Chỉ cần đòn bẩy để vượt qua']),
('thien-nga-den','Danh mục tốt cần có đặc điểm gì trước thiên nga đen?',array['Chịu được việc bạn dự đoán sai','Dựa vào một dự báo duy nhất','Dùng đòn bẩy cao','Dồn vào một tài sản']),
('thien-nga-den','Sau cú sốc tháng 3/2020, S&P 500 lấy lại đỉnh cũ khoảng khi nào?',array['Khoảng tháng 8/2020','Năm 2030','Năm 2015','Chưa bao giờ']),
('huong-dan-okx','Trên OKX, tiền nạp vào thường nằm ở tài khoản nào?',array['Funding','Trading','Margin','Earn']),
('huong-dan-okx','Lỗi người mới hay mắc khiến lệnh giao ngay không đặt được là gì?',array['Quên chuyển tiền từ Funding sang Trading','Bật xác thực hai lớp','Dùng lệnh giới hạn','Đặt mật khẩu dài']),
('huong-dan-okx','Mã chống lừa đảo (anti-phishing code) dùng để làm gì?',array['Giúp mọi email thật từ sàn có cụm từ riêng của bạn','Tăng tốc độ rút tiền','Giảm phí giao dịch','Thay mật khẩu']),
('huong-dan-okx','Theo trang trợ giúp OKX, việc duyệt KYC có thể mất đến bao lâu?',array['Đến 24 giờ','Đến 30 ngày','Đến 1 năm','Ngay lập tức luôn luôn']),
('huong-dan-okx','Theo tài liệu, sàn đầy đủ của OKX không dành cho cư dân nước nào?',array['Mỹ','Việt Nam','Nhật Bản','Pháp']),
('huong-dan-okx','Nếu không muốn dùng đòn bẩy, cần kiểm tra điều gì?',array['Chế độ ký quỹ (margin) đang tắt','Chế độ tối đang bật','Ngôn ngữ ứng dụng','Ảnh đại diện']),
('huong-dan-okx','Dùng lệnh thị trường với số tiền lớn ở cặp ít thanh khoản dễ dẫn đến điều gì?',array['Trượt giá','Được giảm phí','Lệnh không bao giờ khớp','Được tặng thưởng']),
('huong-dan-okx','Ai KHÔNG được biết mã xác thực hoặc cụm từ khôi phục của bạn?',array['Bất kỳ ai, kể cả người tự xưng là "hỗ trợ"','Chỉ người lạ','Chỉ bạn bè','Chỉ người thân']),
('huong-dan-binance','Binance.com và Binance.US có quan hệ thế nào?',array['Là hai dịch vụ riêng với phí và quy định khác nhau','Là một dịch vụ duy nhất','Binance.US là trang giả','Binance.com chỉ dành cho Mỹ']),
('huong-dan-binance','Muốn giao dịch giao ngay trên Binance, tiền phải nằm ở ví nào?',array['Ví Spot','Ví Funding','Ví P2P','Ví Earn']),
('huong-dan-binance','Danh sách địa chỉ rút tiền (withdrawal whitelist) có tác dụng gì?',array['Chỉ rút được tới địa chỉ đã duyệt trước','Tăng hạn mức rút','Giảm phí rút','Rút tiền nhanh hơn']),
('huong-dan-binance','Theo trang hỗ trợ Binance, việc duyệt KYC thường diễn ra trong khoảng bao lâu?',array['Khoảng hai ngày, có thể lâu hơn','Đúng 5 phút','Một tháng','Không cần duyệt']),
('huong-dan-binance','Đặc điểm của cách mua bằng Convert (đổi nhanh) là gì?',array['Đơn giản nhưng giá đã gồm chênh lệch, có thể kém tối ưu so với giao ngay','Luôn rẻ nhất','Cần hiểu sổ lệnh','Không có phí ẩn']),
('huong-dan-binance','Cách mua nào cho phép kiểm soát giá và phí tốt nhất?',array['Giao dịch giao ngay (Spot)','Convert','Mua bằng thẻ','P2P với người lạ']),
('huong-dan-binance','Lỗi người mới nào được nhắc đến?',array['Giao dịch hợp đồng tương lai khi chưa hiểu rủi ro thanh lý','Bật xác thực hai lớp','Dùng email riêng','Kiểm tra bảng phí']),
('huong-dan-binance','Mức xác minh danh tính trên Binance quyết định điều gì?',array['Hạn mức giao dịch','Màu giao diện','Ngôn ngữ ứng dụng','Số lượng ví']),
('nap-rut-chon-mang','Giao dịch trên blockchain có hoàn tác được không?',array['Không thể hoàn tác','Hoàn tác trong 24 giờ','Sàn luôn hoàn tiền','Hoàn tác khi liên hệ hỗ trợ']),
('nap-rut-chon-mang','ERC-20, TRC-20, BEP-20 là gì?',array['Các mạng (blockchain) mà tài sản đi qua','Các loại địa chỉ email','Tên sàn giao dịch','Mã chống lừa đảo']),
('nap-rut-chon-mang','Memo hoặc tag dùng để làm gì?',array['Mã phụ để sàn biết khoản nạp là của ai','Mật khẩu ví','Phí mạng','Tên mạng']),
('nap-rut-chon-mang','Nếu gửi qua mạng mà nơi nhận không hỗ trợ thì sao?',array['Tài sản có thể mất','Tự động chuyển đúng mạng','Sàn luôn trả lại','Không ảnh hưởng gì']),
('nap-rut-chon-mang','Cách nhập địa chỉ ví an toàn là gì?',array['Sao chép, đừng gõ tay, rồi so lại vài ký tự đầu và cuối','Gõ tay từng ký tự','Chụp ảnh rồi đọc lại','Dùng địa chỉ người lạ gửi']),
('nap-rut-chon-mang','Trước khi gửi số tiền lớn, nên làm gì?',array['Gửi thử một khoản nhỏ và chờ nó về đến nơi','Gửi toàn bộ một lần cho nhanh','Gửi qua nhiều mạng cùng lúc','Bỏ qua memo']),
('nap-rut-chon-mang','Lỗi gây mất tiền phổ biến nào được nêu?',array['Chọn nhầm mạng vì mạng đó phí rẻ hơn','Gửi thử khoản nhỏ','Dùng danh sách địa chỉ được phép','Lấy địa chỉ trong ứng dụng chính thức']),
('nap-rut-chon-mang','Khi khoản nạp chưa được ghi có ngay, nên làm gì?',array['Kiên nhẫn chờ đủ số lần xác nhận thay vì gửi lại','Gửi lại lần nữa','Gửi cho nhân viên hỗ trợ qua tin nhắn riêng','Đổi sang mạng khác']),
('lenh-va-phi','Lệnh thị trường có đặc điểm gì?',array['Khớp nhanh theo giá hiện có nhưng có thể trượt giá','Luôn khớp đúng giá bạn muốn','Không bao giờ khớp','Không mất phí']),
('lenh-va-phi','Lệnh giới hạn có nhược điểm gì?',array['Có thể không khớp','Luôn trượt giá','Phí luôn cao nhất','Không kiểm soát được giá']),
('lenh-va-phi','Lệnh dừng (stop) được kích hoạt khi nào?',array['Khi giá chạm một mức định trước','Ngay lập tức','Mỗi ngày một lần','Khi sàn đóng cửa']),
('lenh-va-phi','Chênh lệch mua bán là gì?',array['Khoảng cách giữa giá người mua sẵn sàng trả và giá người bán sẵn sàng nhận','Phí rút tiền','Lãi suất ký quỹ','Mức thuế giao dịch']),
('lenh-va-phi','Taker là gì?',array['Lệnh khớp ngay với lệnh đang chờ, "lấy" thanh khoản','Lệnh đặt vào sổ và chờ','Người giữ tài sản','Phí rút tiền']),
('lenh-va-phi','Maker thường trả phí thế nào so với taker?',array['Thấp hơn hoặc bằng','Luôn cao hơn','Gấp đôi','Không liên quan']),
('lenh-va-phi','Lệnh trị giá 1.000 USDT với phí 0,10% thì phí là bao nhiêu?',array['1 USDT','10 USDT','0,1 USDT','100 USDT']),
('lenh-va-phi','Cách giảm trượt giá được tài liệu nêu là gì?',array['Chia nhỏ lệnh, dùng lệnh giới hạn, chọn cặp thanh khoản tốt','Đặt lệnh thị trường thật lớn','Giao dịch cặp ít thanh khoản','Bật đòn bẩy'])
on conflict (doc_id, q) do update set opts = excluded.opts, active = true;

-- Khoá đường cũ: đọc/cuộn không còn được tính
create or replace function public.challenge_read(p_doc text) returns text
language sql stable security definer set search_path = public as $$ select 'quiz_required'::text $$;
create or replace function public.challenge_import(p_docs text[]) returns integer
language sql stable security definer set search_path = public as $$ select 0 $$;

-- Ra đề mới. Trả về {ok, attempt, doc, total, need, expires_at, done, questions:[{q, options[]}]} hoặc {ok:false, reason}
-- reason: login | closed | bad_doc | no_questions | cooldown(wait) | daily_limit
create or replace function public.quiz_start(p_doc text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.challenge_settings; lastfail timestamptz; n int; att uuid;
        qs bigint[] := '{}'; ps jsonb := '[]'; out jsonb := '[]'; r record; perm int[]; disp jsonb; today int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  select * into s from public.challenge_settings where id = 1;
  if not coalesce(s.open, false) then return jsonb_build_object('ok', false, 'reason', 'closed'); end if;
  if not exists (select 1 from public.challenge_docs where id = p_doc) then return jsonb_build_object('ok', false, 'reason', 'bad_doc'); end if;
  perform pg_advisory_xact_lock(hashtext('quiz' || uid::text));
  select max(submitted_at) into lastfail from public.quiz_attempts where user_id = uid and doc_id = p_doc and passed = false;
  if lastfail is not null and lastfail > now() - make_interval(secs => s.quiz_cooldown) then
    return jsonb_build_object('ok', false, 'reason', 'cooldown', 'wait', ceil(extract(epoch from lastfail + make_interval(secs => s.quiz_cooldown) - now()))::int);
  end if;
  select count(*) into today from public.quiz_attempts where user_id = uid
    and (created_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  if today >= s.quiz_daily then return jsonb_build_object('ok', false, 'reason', 'daily_limit'); end if;
  select count(*) into n from public.quiz_questions where doc_id = p_doc and active;
  if n = 0 then return jsonb_build_object('ok', false, 'reason', 'no_questions'); end if;
  -- huỷ các đề cũ chưa nộp của tài liệu này
  update public.quiz_attempts set expires_at = now() where user_id = uid and doc_id = p_doc and submitted_at is null and expires_at > now();
  for r in select id, q, opts from public.quiz_questions where doc_id = p_doc and active order by random() limit least(s.quiz_n, n) loop
    select array_agg(i - 1 order by random()) into perm from generate_subscripts(r.opts, 1) i;
    select jsonb_agg(r.opts[p + 1] order by ord) into disp from unnest(perm) with ordinality u(p, ord);
    qs := qs || r.id; ps := ps || jsonb_build_array(to_jsonb(perm));
    out := out || jsonb_build_array(jsonb_build_object('q', r.q, 'options', disp));
  end loop;
  insert into public.quiz_attempts (user_id, doc_id, qids, perms) values (uid, p_doc, qs, ps) returning id into att;
  return jsonb_build_object('ok', true, 'attempt', att, 'doc', p_doc, 'total', array_length(qs, 1),
    'need', ceil(array_length(qs, 1) * s.quiz_pass / 100.0)::int, 'pass', s.quiz_pass,
    'expires_at', now() + interval '20 minutes',
    'done', exists (select 1 from public.challenge_reads where user_id = uid and doc_id = p_doc),
    'questions', out);
end $$;

-- Nộp bài. p_answers[i] = vị trí phương án (0-based) người học chọn ở câu i (-1 / null = bỏ trống).
-- Trả về {ok, passed, correct, total, need, results:[bool], counted: ok|dup|daily_cap|closed|no, reads}
-- hoặc {ok:false, reason: login|not_found|used|expired|too_fast|bad_answers}. Không trả về đáp án đúng.
create or replace function public.quiz_submit(p_attempt uuid, p_answers integer[]) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.challenge_settings; a public.quiz_attempts; tot int; need int; ok int := 0;
        res jsonb := '[]'; i int; pick int; orig int; v_pass boolean; counted text := 'no'; today int;
begin
  if uid is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  select * into s from public.challenge_settings where id = 1;
  perform pg_advisory_xact_lock(hashtext('quiz' || uid::text));
  select * into a from public.quiz_attempts where id = p_attempt and user_id = uid for update;
  if not found then return jsonb_build_object('ok', false, 'reason', 'not_found'); end if;
  if a.submitted_at is not null then return jsonb_build_object('ok', false, 'reason', 'used'); end if;
  if a.expires_at <= now() then return jsonb_build_object('ok', false, 'reason', 'expired'); end if;
  if now() < a.created_at + make_interval(secs => s.quiz_min_secs) then return jsonb_build_object('ok', false, 'reason', 'too_fast'); end if;
  tot := array_length(a.qids, 1);
  if p_answers is null or coalesce(array_length(p_answers, 1), 0) <> tot then return jsonb_build_object('ok', false, 'reason', 'bad_answers'); end if;
  for i in 1..tot loop
    pick := p_answers[i]; orig := null;
    if pick is not null and pick >= 0 and pick < jsonb_array_length(a.perms -> (i - 1)) then
      orig := (a.perms -> (i - 1) ->> pick)::int;
    end if;
    if orig = 0 then ok := ok + 1; res := res || 'true'::jsonb; else res := res || 'false'::jsonb; end if;
  end loop;
  need := ceil(tot * s.quiz_pass / 100.0)::int;
  v_pass := ok >= need;
  update public.quiz_attempts set submitted_at = now(), correct = ok, total = tot, passed = v_pass where id = a.id;
  if v_pass then
    if not coalesce(s.open, false) then counted := 'closed';
    elsif exists (select 1 from public.challenge_reads where user_id = uid and doc_id = a.doc_id) then counted := 'dup';
    else
      select count(*) into today from public.challenge_reads where user_id = uid
        and (read_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date;
      if today >= s.daily_cap then counted := 'daily_cap';
      else insert into public.challenge_reads (user_id, doc_id) values (uid, a.doc_id); counted := 'ok'; end if;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'passed', v_pass, 'correct', ok, 'total', tot, 'need', need, 'results', res,
    'counted', counted, 'wait', case when v_pass then 0 else s.quiz_cooldown end,
    'reads', (select count(*) from public.challenge_reads where user_id = uid));
end $$;

-- challenge_me: thêm thông số bài kiểm tra
create or replace function public.challenge_me() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); s public.challenge_settings;
begin
  select * into s from public.challenge_settings where id = 1;
  return jsonb_build_object(
    'settings', jsonb_build_object('open', s.open, 't1_reads', s.t1_reads, 't1_amount', s.t1_amount, 't1_min', s.t1_min, 't2_reads', s.t2_reads, 't2_amount', s.t2_amount, 't2_min', s.t2_min, 'valid_days', s.valid_days, 'daily_cap', s.daily_cap,
                                   'quiz', true, 'quiz_n', s.quiz_n, 'quiz_pass', s.quiz_pass, 'quiz_cooldown', s.quiz_cooldown),
    'login', uid is not null,
    'reads', case when uid is null then '[]'::jsonb else coalesce((select jsonb_agg(doc_id order by read_at) from public.challenge_reads where user_id = uid), '[]'::jsonb) end,
    'today', case when uid is null then 0 else (select count(*) from public.challenge_reads where user_id = uid and (read_at at time zone 'Asia/Ho_Chi_Minh')::date = (now() at time zone 'Asia/Ho_Chi_Minh')::date) end,
    'rewards', case when uid is null then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('tier', r.tier, 'code', r.code, 'amount', r.amount, 'min_amount', r.min_amount, 'expires_at', r.expires_at,
        'used', exists (select 1 from public.orders o where o.voucher_code = r.code and o.status = 'PAID')) order by r.tier) from public.challenge_rewards r where r.user_id = uid), '[]'::jsonb) end);
end $$;

-- Quản trị: thống kê bài kiểm tra
create or replace function public.quiz_admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'questions', (select count(*) from public.quiz_questions where active),
    'attempts', (select count(*) from public.quiz_attempts where submitted_at is not null),
    'passed', (select count(*) from public.quiz_attempts where passed),
    'by_doc', (select jsonb_object_agg(doc_id, jsonb_build_object('tries', t, 'pass', p)) from
               (select doc_id, count(*) t, count(*) filter (where passed) p from public.quiz_attempts where submitted_at is not null group by doc_id) x));
end $$;

revoke all on function public.quiz_start(text), public.quiz_submit(uuid, integer[]), public.quiz_admin_stats() from public, anon;
grant execute on function public.quiz_start(text), public.quiz_submit(uuid, integer[]), public.quiz_admin_stats() to authenticated;

-- (Tuỳ chọn) Xoá các lượt "đã đọc" được tính theo cách cũ (cuộn trang) trước khi có bài kiểm tra,
-- để mọi người làm lại bằng bài kiểm tra. Bỏ dấu -- ở dòng dưới nếu Sếp muốn áp dụng:
-- delete from public.challenge_reads r where not exists (select 1 from public.quiz_attempts a where a.user_id = r.user_id and a.doc_id = r.doc_id and a.passed);
