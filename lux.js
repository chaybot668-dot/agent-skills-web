/* Chiều sâu cho academy.html và supreme.html: nghiêng theo chuột và bụi sáng nhiều lớp. Tắt khi người dùng giảm chuyển động. */
(() => {
  const root = document.querySelector(".lp.lx");
  if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
  const cv = document.createElement("canvas"); cv.className = "lx-dust"; cv.setAttribute("aria-hidden", "true"); root.prepend(cv);
  const g = cv.getContext("2d"), color = root.classList.contains("lx-sup") ? "#f6d98a" : "#8ff0c6"; let W, H;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + "px"; cv.style.height = H + "px"; g.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener("resize", size);
  const count = (innerWidth < 700 ? 26 : 60) + (root.classList.contains("lx-sup") ? 20 : 0);
  const P = Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random(), z: .25 + Math.random() * .75, f: Math.random() * 6 }));
  const draw = now => { g.clearRect(0, 0, W, H); g.fillStyle = color; for (const p of P) { p.y -= .00025 * p.z; if (p.y < -.02) p.y = 1.02; g.globalAlpha = (.2 + .35 * Math.sin(now / 900 + p.f) ** 2) * p.z; g.beginPath(); g.arc(p.x * W, p.y * H, 2 * p.z, 0, 7); g.fill(); } requestAnimationFrame(draw); };
  requestAnimationFrame(draw);
})();
