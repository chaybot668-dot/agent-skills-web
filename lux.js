/* Chiều sâu cho academy.html và supreme.html: thẻ nghiêng theo chuột. Người dùng giảm chuyển động thì chỉ còn nền tĩnh. */
(() => {
  const root = document.querySelector(".lp.lx");
  if (!root) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm) return;
  if (matchMedia("(hover: hover)").matches) {
    let cur = null;
    const off = () => { if (cur) { cur.style.removeProperty("--lx"); cur.style.removeProperty("--ly"); cur = null; } };
    root.addEventListener("pointermove", e => {
      const el = e.target.closest("[data-lxt], .lp-card, .lp-step");
      if (el !== cur) off();
      if (!el) return;
      cur = el; const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.setProperty("--lx", (-y * 6).toFixed(2) + "deg"); el.style.setProperty("--ly", (x * 7).toFixed(2) + "deg");
    }, { passive: true });
    root.addEventListener("pointerleave", off);
  }
})();
