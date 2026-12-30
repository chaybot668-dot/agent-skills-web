/* Hiện giá bằng USD theo tỷ giá thị trường trong ngày (currency-api). Khách vẫn trả bằng VND qua VietQR.
   Không lấy được tỷ giá thì giữ nguyên giá VND, không dùng tỷ giá cũ. */
(() => {
  "use strict";
  const roots = ["#goi", "#goi-quy", "#buyDlg", "#faq", "#dock"].map(s => document.querySelector(s)).filter(Boolean);
  if (!roots.length) return;
  const FULL = /(\d{1,3}(?:\.\d{3})+)\s*đ(?![\p{L}])/gu, MIL = /((?:\d+(?:,\d)?\s*\/\s*)*\d+(?:,\d)?)\s*triệu/g;
  let rate = 0;
  const usd = v => "$" + Math.round(v / rate).toLocaleString("en-US");
  const swap = t => t.replace(FULL, (_, n) => usd(Number(n.replace(/\./g, ""))))
    .replace(MIL, (_, list) => list.split("/").map(x => usd(Number(x.trim().replace(",", ".")) * 1e6)).join(" / "));
  // Giá lớn giữ kèm một dòng VND: đó là số tiền khách thật sự chuyển.
  const keepVnd = el => {
    const t = el.textContent, box = el.closest(".pz-new, .buy-p");
    if (!box || !t.match(FULL) || (box.classList.contains("buy-p") && el.id !== "buyNew")) return;
    let n = box.nextElementSibling;
    if (!n || !n.classList.contains("pz-vnd")) { n = document.createElement("p"); n.className = "pz-vnd"; box.after(n); }
    n.textContent = "Thanh toán " + t.trim() + " qua VietQR";
  };
  const convert = root => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) if (!n.parentElement.closest(".pz-vnd, .usd-note")) list.push(n);
    list.forEach(n => { const s = swap(n.nodeValue); if (s !== n.nodeValue) { keepVnd(n.parentElement); n.nodeValue = s; } });
  };
  fetch("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json", { signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined })
    .then(r => r.json()).then(j => {
      const v = Number(j && j.usd && j.usd.vnd);
      if (!(v > 15000 && v < 50000)) return;
      rate = v;
      const note = document.createElement("p");
      note.className = "usd-note";
      note.textContent = "Giá USD quy đổi theo tỷ giá " + Math.round(v).toLocaleString("vi-VN") + "đ/USD (ngày " + String(j.date).split("-").reverse().join("/") + "). Bạn thanh toán bằng VND.";
      const sw = document.querySelector("#goi .pz-sw"); if (sw) sw.after(note);
      const watch = new MutationObserver(() => run());
      const run = () => { watch.disconnect(); roots.forEach(convert); roots.forEach(r => watch.observe(r, { childList: true, characterData: true, subtree: true })); };
      run();
    }).catch(() => { });
})();
