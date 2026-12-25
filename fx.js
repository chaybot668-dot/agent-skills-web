/* Chiều sâu khi rê chuột (trang chủ, Supreme). Chỉ chạy với chuột và khi người dùng không tắt chuyển động. */
(() => {
  if (!matchMedia("(hover: hover)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const SEL = "#ecosystem .card, .sys-card, .lp-plan";
  let cur = null;
  const off = () => { if (cur) { cur.classList.remove("fx-on"); cur = null; } };
  document.addEventListener("pointermove", e => {
    const el = e.target.closest(SEL);
    if (el !== cur) off();
    if (!el) return;
    cur = el; const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    el.style.setProperty("--fx-x", (-y * 5).toFixed(2) + "deg"); el.style.setProperty("--fx-y", (x * 6).toFixed(2) + "deg");
    el.classList.add("fx-on");
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", off);
})();
