/* Khối lợi nhuận: đổi mức rủi ro. */
(() => {
  "use strict";
  const b = document.querySelectorAll("[data-lvb]"), p = document.querySelectorAll("#loi-nhuan [data-lv]");
  b.forEach(x => x.addEventListener("click", () => {
    b.forEach(y => y.setAttribute("aria-pressed", String(y === x)));
    p.forEach(y => { y.hidden = y.dataset.lv !== x.dataset.lvb; });
  }));
})();
