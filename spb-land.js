/* Trang giới thiệu Supreme: đổ danh sách quyền lợi và bảng so sánh từ danh mục WC_SPB (supreme-benefits.js), theo ngôn ngữ trang */
(function () {
  "use strict";
  var B = window.WC_SPB; if (!B) return;
  function draw() {
    var lg = document.documentElement.lang === "vi" ? "vi" : "en";
    document.querySelectorAll("[data-spb]").forEach(function (ul) {
      Array.prototype.slice.call(ul.children).forEach(function (li) { if (!li.classList.contains("lp-gift")) ul.removeChild(li); });
      ul.insertAdjacentHTML("beforeend", B.listHtml(ul.getAttribute("data-spb"), lg));
    });
    document.querySelectorAll("[data-spb-tag]").forEach(function (p) { p.textContent = B.pick(B.PLANS[p.getAttribute("data-spb-tag")].tag, lg); });
    var pn = document.getElementById("spbPains"); if (pn) pn.innerHTML = B.painsHtml(lg); if (pn) B.observe(pn);
    var ss = document.getElementById("spbSession"); if (ss) ss.innerHTML = B.sessionHtml(lg, "plans");
    var m = document.getElementById("spbMatrix"); if (m) m.innerHTML = B.matrixHtml(lg);
  }
  draw();
  new MutationObserver(function () { draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
