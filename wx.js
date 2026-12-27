/* Công cụ tương tác chạy hoàn toàn trên trình duyệt: giá của thời gian, tự đánh giá phù hợp. Không gửi câu trả lời đi đâu. */
(() => {
  "use strict";
  const num = (n, d = 0) => n.toLocaleString("vi-VN", { maximumFractionDigits: d });
  const track = n => { try { window.WC && WC.track && WC.track.event && WC.track.event(n); } catch (e) { } };

  /* ---------- giá của thời gian ---------- */
  document.querySelectorAll('[data-tool="time"]').forEach(box => {
    const F = [["h", "Giờ theo dõi thị trường mỗi ngày", .5, 12, .5, 2.5, v => num(v, 1) + " giờ"], ["d", "Số ngày mỗi tuần", 1, 7, 1, 5, v => v + " ngày"], ["v", "Một giờ của bạn đáng giá", 50, 3000, 50, 300, v => num(v) + ".000đ"], ["y", "Nếu tiếp tục trong", 1, 20, 1, 5, v => v + " năm"]];
    box.innerHTML = `<form class="wx-in">${F.map(([k, t, a, b, s, v]) => `<label><span>${t}<output id="t-${k}"></output></span><input type="range" name="${k}" min="${a}" max="${b}" step="${s}" value="${v}"></label>`).join("")}</form>
      <div class="wx-out" aria-live="polite"><p>Mỗi năm</p><b data-o="hy"></b><p data-o="wd"></p><hr><p data-o="tot"></p><b class="s" data-o="val"></b><p class="note">Tính theo 50 tuần mỗi năm, ngày làm việc 8 giờ, và mức giá trị một giờ do bạn tự nhập. Đây là phép nhân đơn giản, không phải khoản tiền bạn chắc chắn kiếm được nếu làm việc khác. Hệ thống tự động cũng cần thời gian cài đặt và giám sát.</p></div>`;
    const f = box.querySelector("form"), o = k => box.querySelector(`[data-o="${k}"]`);
    const run = () => {
      const v = {}; F.forEach(([k, , , , , , s]) => { v[k] = +f.elements[k].value; const t = s(v[k]); box.querySelector("#t-" + k).textContent = t; f.elements[k].setAttribute("aria-valuetext", t); });
      const hy = v.h * v.d * 50;
      o("hy").textContent = num(hy) + " giờ"; o("wd").textContent = `tương đương ${num(hy / 8)} ngày làm việc`;
      o("tot").textContent = `Sau ${v.y} năm: ${num(hy * v.y)} giờ, theo giá trị bạn đặt là`;
      const m = hy * v.y * v.v / 1000; o("val").textContent = m >= 1000 ? num(m / 1000, 2) + " tỷ đồng" : num(m) + " triệu đồng";
    };
    f.addEventListener("input", run); f.addEventListener("submit", e => e.preventDefault()); f.addEventListener("change", () => track("tool_time"), { once: true }); run();
  });

  /* ---------- tự đánh giá: 0 = ổn, 1 = nên học thêm, 2 = chưa nên ---------- */
  const Q = [
    ["Tiền bạn định dùng đến từ đâu?", ["Tiền nhàn rỗi, không cần trong vài năm", 0], ["Tiền có thể cần trong 12 tháng tới", 2, "Khoản tiền này bạn có thể sớm cần đến. Nên để nó ngoài thị trường."], ["Tiền vay hoặc ứng trước", 2, "Không nên giao dịch bằng tiền vay: lỗ thì vẫn phải trả nợ."]],
    ["Quỹ dự phòng của bạn thế nào?", ["Đủ ít nhất 6 tháng chi tiêu", 0], ["Có một phần", 1, "Quỹ dự phòng chưa đủ dễ buộc bạn dừng giữa chừng, đúng lúc xấu nhất."], ["Chưa có", 2, "Hãy lập quỹ dự phòng trước khi nghĩ tới giao dịch."]],
    ["Bạn định đánh giá kết quả sau bao lâu?", ["Trên một năm", 0], ["Vài tháng", 1, "Vài tháng thường chưa đủ lệnh để biết hệ thống tốt hay chỉ gặp may."], ["Vài tuần", 2, "Trong kiểm thử có lúc mất 186 ngày mới lập đỉnh mới. Kỳ hạn vài tuần dễ khiến bạn dừng vì nhiễu."]],
    ["Nếu tài khoản giảm 10% trong vài tháng?", ["Theo kế hoạch đã định từ trước", 0], ["Lo lắng, cần tìm hiểu thêm", 1, "Nên viết sẵn mức giảm khiến bạn dừng trước khi bắt đầu."], ["Không thể chấp nhận", 2, "Mức Rủi ro cao từng giảm 10,5% so với vốn ban đầu trong kiểm thử, thực tế có thể sâu hơn."]],
    ["Bạn hiểu các khái niệm kỳ vọng, sụt giảm, kiểm thử quá khứ tới đâu?", ["Giải thích lại được cho người khác", 0], ["Có nghe qua", 1, "Đọc tám cặp khái niệm và thử công cụ mô phỏng sẽ giúp bạn đọc số liệu đúng hơn."], ["Chưa biết", 2, "Hãy bắt đầu từ phần khái niệm. Đừng mua thứ mình chưa đọc hiểu được số liệu."]],
    ["Bạn có thể kiểm tra MetaTrader 5 định kỳ không?", ["Có, hằng ngày hoặc vài ngày một lần", 0], ["Cần người hướng dẫn", 1, "Bạn cần chuẩn bị máy hoặc VPS và biết cách dừng hệ thống bằng tay."], ["Không", 2, "Tự động không có nghĩa là bỏ mặc. Mất mạng hoặc lỗi sàn vẫn cần người xử lý."]],
    ["Bạn mong điều gì nhất?", ["Chạy tài khoản demo để tự đánh giá trước", 0], ["Chạy tiền thật ngay", 2, "Phiên bản hiện tại chỉ chạy tài khoản demo."], ["Có thu nhập đều hằng tháng", 2, "Không hệ thống nào bảo đảm thu nhập đều. Kiểm thử có 18 trên 72 tháng lỗ."]],
  ];
  document.querySelectorAll('[data-tool="fit"]').forEach(box => {
    let i = 0, ans = [];
    const show = focus => {
      if (i < Q.length) {
        const [t, ...opt] = Q[i];
        box.innerHTML = `<div class="wx-pg" role="progressbar" aria-label="Tiến độ" aria-valuemin="0" aria-valuemax="${Q.length}" aria-valuenow="${i}"><i style="transform:scaleX(${i / Q.length})"></i></div><p class="wx-c">Câu ${i + 1} trên ${Q.length}</p><h3 tabindex="-1">${t}</h3><div class="wx-op">${opt.map((o, k) => `<button type="button" data-k="${k}">${o[0]}</button>`).join("")}</div>${i ? '<button type="button" class="wx-back">← Câu trước</button>' : ""}`;
      } else {
        const got = ans.map((k, n) => Q[n][k + 1]), stop = got.filter(a => a[1] === 2), mid = got.filter(a => a[1] === 1);
        const r = stop.length ? ["stop", "Chưa phù hợp lúc này", "Có điều nên giải quyết trước khi bỏ tiền mua hệ thống:"] : mid.length ? ["mid", "Nên học thêm trước", "Nền tảng của bạn khá ổn, nhưng điểm sau cần rõ hơn trước khi quyết định:"] : ["ok", "Có thể tìm hiểu tiếp", "Câu trả lời của bạn không cho thấy trở ngại lớn. Đây không phải lời khuyên mua; hãy xem kỹ dữ liệu và phần chưa kiểm chứng."];
        const why = [...stop, ...mid].map(a => `<li>${a[2]}</li>`).join("");
        const go = r[0] === "ok" ? '<a class="btn main" href="quant-trading.html#bang-chung">Xem kết quả nghiên cứu</a><a class="btn" href="quant-trading.html#do-ben">Xem phần chưa kiểm chứng</a>' : r[0] === "mid" ? '<a class="btn main" href="nghien-cuu.html#khai-niem">Đọc tám khái niệm</a><a class="btn" href="academy.html">Học ở Academy</a>' : '<a class="btn main" href="library.html">Đọc thư viện miễn phí</a><a class="btn" href="nghien-cuu.html#khai-niem">Đọc tám khái niệm</a>';
        box.innerHTML = `<div class="wx-res ${r[0]}"><p class="wx-c">Kết quả của bạn</p><h3 tabindex="-1">${r[1]}</h3><p>${r[2]}</p>${why ? `<ul>${why}</ul>` : ""}<p class="cta">${go}</p><button type="button" class="wx-back" data-re>Làm lại từ đầu</button><p class="note">Bài này chỉ để tự soi lại, không phải tư vấn đầu tư cá nhân.</p></div>`;
        track("tool_fit_done");
      }
      if (focus) box.querySelector("h3").focus({ preventScroll: true });
    };
    box.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.k) { if (!i) track("tool_fit_start"); ans[i++] = +b.dataset.k; } else if ("re" in b.dataset) { i = 0; ans = []; } else i--;
      show(true);
    });
    show(false);
  });
})();
