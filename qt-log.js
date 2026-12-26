/* Nhật ký vào lệnh: chỉ ngày giờ, chiều, giá. Dữ liệu trong data/qt-entries.json. */
(() => {
  "use strict";
  document.documentElement.dataset.theme = "dark"; document.documentElement.style.colorScheme = "dark";
  const $ = s => document.querySelector(s);
  fetch("data/qt-entries.json").then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
    const rows = d.rows, years = [...new Set(rows.map(r => r[0].slice(0, 4)))];
    const buy = rows.filter(r => r[1] === 1).length;
    $("#lgSum").innerHTML = [[rows.length, "lệnh đã vào"], [buy, "lệnh mua"], [rows.length - buy, "lệnh bán"], [years.length + " năm", "2021 tới 2026"]].map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join("");
    const draw = y => {
      $("#lgBody").innerHTML = rows.map((r, i) => [r, i + 1]).filter(([r]) => r[0].startsWith(y)).map(([r, n]) => { const [day, t] = r[0].split(" "), [a, m, dd] = day.split("-");
        return `<tr><td>${n}</td><td>${dd}/${m}/${a}</td><td>${t}</td><td class="${r[1] === 1 ? "b" : "s"}">${r[1] === 1 ? "Mua" : "Bán"}</td><td>${r[2].toLocaleString("vi-VN", { minimumFractionDigits: 2 })}</td></tr>`; }).join("");
      document.querySelectorAll("#lgYear button").forEach(b => b.setAttribute("aria-pressed", b.dataset.y === y));
      $(".lg-wrap").scrollTop = 0;
    };
    $("#lgYear").innerHTML = years.map(y => `<button type="button" data-y="${y}">${y}</button>`).join("");
    $("#lgYear").addEventListener("click", e => { const b = e.target.closest("button"); if (b) draw(b.dataset.y); });
    draw(years[years.length - 1]);
  }).catch(() => { $("#lgBody").innerHTML = '<tr><td colspan="5">Chưa tải được dữ liệu. Tải lại trang để thử lại.</td></tr>'; });
})();
