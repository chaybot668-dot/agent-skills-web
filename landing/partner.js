/* WISTONE CAPITAL · Trang Đối tác: bậc hoa hồng, máy tính ước tính, đơn đăng ký (bản xem trước, chưa gửi dữ liệu) */
(function () {
  "use strict";
  // Bậc theo tổng số đơn thành công đã giới thiệu. Chỉnh tỷ lệ ở đây.
  const TIERS = [
    { min: 0, pct: 10, vi: "Cộng sự", en: "Associate", pv: "Link và mã giảm giá riêng", pe: "Your own link and discount code" },
    { min: 5, pct: 15, vi: "Đối tác", en: "Partner", pv: "Bộ tài liệu chia sẻ có sẵn", pe: "Ready-made sharing kit" },
    { min: 15, pct: 20, vi: "Đối tác Bạch kim", en: "Platinum Partner", pv: "Nhóm đối tác riêng, hỗ trợ ưu tiên", pe: "Private partner group, priority support" },
    { min: 40, pct: 25, vi: "Đại sứ", en: "Ambassador", pv: "Mã giảm giá cao hơn cho khán giả của bạn", pe: "Bigger discount code for your audience" },
    { min: 100, pct: 30, vi: "Đại sứ Kim cương", en: "Diamond Ambassador", pv: "Gặp 1:1 với ADMIN mỗi quý, chương trình riêng", pe: "Quarterly 1:1 with the ADMIN, custom campaigns" },
  ];
  const GEMS = [
    '<path d="M12 3l3 6 6 .9-4.5 4.3 1 6.3L12 17.6 6.5 20.5l1-6.3L3 9.9 9 9z"/>',
    '<path d="M12 2l5 7-5 13-5-13z"/>',
    '<path d="M6 3h12l4 6-10 12L2 9z"/>',
    '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l3 6 3-6" fill="none"/>',
  ];
  const $ = s => document.querySelector(s);
  const vi = () => document.documentElement.lang !== "en";
  const money = n => Math.round(n).toLocaleString("vi-VN") + "₫";
  const tierOf = n => { let k = 0; TIERS.forEach((t, i) => { if (n >= t.min) k = i; }); return k; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function tiers(cur) {
    const box = $("#ptTiers"); if (!box) return;
    box.innerHTML = TIERS.map((t, i) => {
      const nx = TIERS[i + 1];
      const need = i === 0 ? (vi() ? "Ngay khi được duyệt" : "On approval") : (vi() ? `${t.min}${nx ? "–" + (nx.min - 1) : "+"} đơn` : `${t.min}${nx ? "–" + (nx.min - 1) : "+"} orders`);
      return `<article class="pt-tier${i === cur ? " is-cur" : ""}" data-i="${i}" data-cur="${vi() ? "BẬC CỦA BẠN" : "YOUR TIER"}"><span class="pt-gem"><svg viewBox="0 0 24 24" fill="currentColor" stroke="#0b0a08" stroke-width=".8" stroke-linejoin="round">${GEMS[i]}</svg></span>
        <h3>${esc(vi() ? t.vi : t.en)}</h3><p class="pt-pct">${t.pct}<small>%</small></p><p class="pt-need">${esc(need)}</p><p class="pt-perk">${esc(vi() ? t.pv : t.pe)}</p></article>`;
    }).join("");
  }

  function calc() {
    const n = +$("#ptN").value, v = Math.max(0, +$("#ptV").value || 0), p = +$("#ptP").value;
    $("#ptNo").textContent = n; $("#ptPo").textContent = p;
    // Mỗi đơn tính theo bậc tại thời điểm đơn đó phát sinh
    const sumOf = k => { let s = 0; for (let i = 0; i < k; i++) s += v * TIERS[tierOf(p + i)].pct / 100; return s; };
    const end = tierOf(p + n), nx = TIERS[end + 1], t = TIERS[end];
    const L = vi() ? { m: "Hoa hồng ước tính tháng này", y: "Nếu giữ nhịp này 12 tháng", b: "Bậc sau tháng này", nx: "Đơn cần để lên bậc tiếp", max: "Bậc cao nhất" }
      : { m: "Estimated commission this month", y: "If you keep this pace for 12 months", b: "Tier after this month", nx: "Orders to next tier", max: "Top tier" };
    $("#ptRes").innerHTML = `<div class="is-big"><span>${L.m}</span><b>${money(sumOf(n))}</b></div><div><span>${L.b}</span><b>${esc(vi() ? t.vi : t.en)} · ${t.pct}%</b></div><div><span>${L.nx}</span><b>${nx ? nx.min - (p + n) : esc(L.max)}</b></div><div style="grid-column:1/-1"><span>${L.y}</span><b>${money(sumOf(n * 12))}</b></div>`;
    tiers(end);
  }

  function init() {
    if (!$("#ptN")) return;
    ["#ptN", "#ptV", "#ptP"].forEach(s => $(s).addEventListener("input", calc));
    calc();
    new MutationObserver(calc).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    const cp = $("#ptCopy"); if (cp) cp.addEventListener("click", () => { cp.textContent = vi() ? "Đã chép" : "Copied"; setTimeout(() => { cp.textContent = vi() ? "Sao chép" : "Copy"; }, 1400); });
    const f = $("#ptForm"); if (f) f.addEventListener("submit", e => {
      e.preventDefault(); const m = $("#ptMsg"); m.hidden = false;
      m.textContent = vi() ? "Bản xem trước: đơn chưa được gửi đi. Khi chương trình được duyệt, đơn sẽ lưu vào trang quản trị." : "Preview: the application was not sent. Once the program is approved, applications will be saved to the admin page.";
    });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
})();
