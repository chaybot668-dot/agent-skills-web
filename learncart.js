/* Giỏ hàng chưa thanh toán ở khu học (lớp học, Supreme Lounge, cộng đồng). Chỉ hiển thị bản sao do trang tài khoản ghi (WC.cartm);
   thêm/bớt và thanh toán làm ở account.html#cart để giá và quyền luôn đọc lại từ hệ thống. */
(function () {
  "use strict";
  const W = window.WC; if (!W || !W.cartm) return;
  const TK = "sb-qgmobyxanpfoclgpfwvm-auth-token";
  const vi = () => document.documentElement.lang !== "en";
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => Number(n).toLocaleString("vi-VN") + "đ";
  const pay = () => (W.host && W.host.prod ? "https://academy.wistonecapital.com/account.html" : "account.html") + "#cart";
  const uid = () => { try { const j = JSON.parse((W.authStorage ? W.authStorage.getItem(TK) : localStorage.getItem(TK)) || "null"); return j && j.user ? String(j.user.id).slice(0, 8) : ""; } catch (e) { return ""; } };
  const IC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h2l2.2 10.2a1 1 0 001 .8h8.6a1 1 0 001-.8L20 7H6"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg>';
  let fab = null, box = null, open = false, last = "";
  function draw() {
    const u = uid(), m = u ? W.cartm.get() : null, mine = m && m.u === u && Array.isArray(m.l) ? m : null;
    const key = [u, vi(), open, JSON.stringify(mine)].join("|"); if (key === last) return; last = key;
    if (!u || !vi()) { if (fab) fab.hidden = box.hidden = true; open = false; return; }
    if (!fab) {
      fab = document.createElement("button"); fab.type = "button"; fab.className = "lc-fab"; fab.setAttribute("aria-haspopup", "dialog");
      box = document.createElement("div"); box.className = "lc-box"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Giỏ hàng chưa thanh toán");
      fab.addEventListener("click", () => { open = !open; draw(); });
      document.addEventListener("keydown", e => { if (e.key === "Escape" && open) { open = false; draw(); fab.focus(); } });
      document.body.append(box, fab);
    }
    const n = mine ? mine.n : 0;
    fab.hidden = false; fab.setAttribute("aria-label", "Giỏ hàng: " + n + " mục chưa thanh toán"); fab.setAttribute("aria-expanded", String(open));
    fab.innerHTML = IC + "<span>Giỏ hàng</span>" + (n ? "<b>" + n + "</b>" : "");
    box.hidden = !open;
    box.innerHTML = "<h2>Giỏ hàng chưa thanh toán</h2>" + (mine
      ? "<ul>" + mine.l.map(x => "<li><span><small>" + (x.k === "plan" ? "Gói" : "Tài liệu") + "</small>" + esc(x.n) + "</span><b>" + money(x.p) + "</b></li>").join("") + "</ul>"
        + (mine.n > mine.l.length ? "<p>và " + (mine.n - mine.l.length) + " mục khác</p>" : "")
        + '<div class="lc-t"><span>Tạm tính</span><b>' + money(mine.s) + '</b></div><a class="lc-go" href="' + pay() + '">Thanh toán / chỉnh giỏ</a>'
      : "<p>Giỏ đang trống. Bạn thêm gói hoặc tài liệu ở trang tài khoản, chúng sẽ hiện ở đây.</p><a class=\"lc-go\" href=\"" + pay() + '">Mở trang tài khoản</a>');
  }
  draw(); setInterval(draw, 1500);   // đăng nhập xong hoặc giỏ đổi ở tab khác thì tự cập nhật
})();
