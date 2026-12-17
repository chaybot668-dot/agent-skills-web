/* Nạp muộn bộ thư viện trên trang chủ (~600 KB chưa nén) để không chặn lần hiển thị đầu.
   Nạp khi: có hash trên URL (liên kết sâu #doc-, #cat-, #challenge...), phần #library/#challenge sắp vào khung nhìn,
   người dùng chạm/cuộn/nhấn phím, hoặc nhàn rỗi sau khi trang tải xong. Thứ tự nạp giữ nguyên như trước. */
(function () {
  var v = (document.currentScript && document.currentScript.src.split("?")[1]) || "";
  var LIST = ["lib-src.js", "lib-deep.js", "lib-deep2.js", "lib-crypto.js", "library.js", "challenge.js"];
  var started = false;
  function go() {
    if (started) return; started = true;
    LIST.forEach(function (f) { var s = document.createElement("script"); s.src = f + (v ? "?" + v : ""); s.async = false; document.body.appendChild(s); });
  }
  if (location.hash.length > 1) return go();
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); go(); } }, { rootMargin: "900px 0px" });
    ["library", "challenge"].forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach(function (t) { addEventListener(t, go, { once: true, passive: true }); });
  addEventListener("load", function () { setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2000 }); else go(); }, 2500); });
})();
