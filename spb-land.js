/* Trang giới thiệu Supreme: đổ danh sách quyền lợi và bảng so sánh từ danh mục WC_SPB (supreme-benefits.js), theo ngôn ngữ trang */
(function () {
  "use strict";
  var B = window.WC_SPB; if (!B) return;
  function draw() {
    var lg = document.documentElement.lang === "vi" ? "vi" : "en";
    document.querySelectorAll("[data-spb]").forEach(function (ul) {
      ul.innerHTML = B.listHtml(ul.getAttribute("data-spb"), lg);
    });
    document.querySelectorAll("[data-spb-tag]").forEach(function (p) { p.textContent = B.pick(B.PLANS[p.getAttribute("data-spb-tag")].tag, lg); });
    var pn = document.getElementById("spbPains"); if (pn) pn.innerHTML = B.painsHtml(lg); if (pn) B.observe(pn);
    var ss = document.getElementById("spbSession"); if (ss) ss.innerHTML = B.sessionHtml(lg, "plans");
    var m = document.getElementById("spbMatrix"); if (m) m.innerHTML = B.matrixHtml(lg);
    values(); gifts();
  }
  /* khung giá trị + tổng tiền tiết kiệm trên từng thẻ gói */
  function values() {
    var lg = document.documentElement.lang === "vi" ? "vi" : "en";
    document.querySelectorAll("[data-spb-v]").forEach(function (d) { d.innerHTML = B.valueHtml(d.getAttribute("data-spb-v"), lg, acad); });
  }
  /* trọn bộ quà tặng: giá gói đọc lại từ thẻ gói (số do máy chủ trả về), giá Academy đọc từ bảng công khai */
  var gb = document.getElementById("spbGift"), plan = "sp3", acad = null;
  function gifts() {
    if (!gb) return;
    var lg = document.documentElement.lang === "vi" ? "vi" : "en", c = document.querySelector('.lp-plan[data-usd="' + plan + '"]'), q = function (s) { var e = c && c.querySelector(s); return e ? e.textContent.trim() : ""; };
    var vnd = q("[data-vnd]").replace(/[^\d]/g, ""), html = B.giftHtml(lg, plan, acad, lg === "vi" && vnd ? Number(vnd).toLocaleString("vi-VN") + " đ" : q(".lp-price b"));
    if (html !== gifts.last) { var f = gb.contains(document.activeElement) && document.activeElement.getAttribute("data-gf"); gb.innerHTML = gifts.last = html; if (f) gb.querySelector('[data-gf="' + f + '"]').focus({ preventScroll: true }); }
  }
  if (gb) {
    gb.addEventListener("click", function (e) { var b = e.target.closest("[data-gf]"); if (b) { plan = b.getAttribute("data-gf"); gifts(); } });
    var tm = 0, pl = document.querySelector(".lp-plans");
    if (pl) new MutationObserver(function () { clearTimeout(tm); tm = setTimeout(gifts, 300); }).observe(pl, { childList: true, characterData: true, subtree: true });
    fetch("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/offer?select=price_m3_sale,price_m6_sale,price_y1_sale,usd_m3_sale,usd_m6_sale,usd_y1_sale&id=eq.1", { headers: { apikey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" } })
      .then(function (r) { return r.ok ? r.json() : []; }).then(function (r) { var o = r && r[0]; if (!o) return; acad = B.acadValue(o); values(); gifts(); }).catch(function () { });
  }
  draw();
  new MutationObserver(function () { draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
