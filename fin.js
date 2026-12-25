/* Nền riêng của Wistone: "dòng chảy thị trường", các đường đồng mức mảnh trôi rất chậm. Không nhấp nháy, không phát sáng.
   Người dùng giảm chuyển động thì chỉ vẽ một khung tĩnh. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lp = document.querySelector(".lp.lx"), qt = document.querySelector("body > .bg");
  const host = document.createElement("div"); host.className = !lp && !qt ? "fin fin-page" : "fin"; host.setAttribute("aria-hidden", "true");
  const cv = document.createElement("canvas"); host.appendChild(cv);
  if (lp) { const b = lp.querySelector(".lx-bg"); if (b) b.appendChild(host); else lp.prepend(host); }
  else if (qt) qt.appendChild(host);
  else document.body.prepend(host);
  const g = cv.getContext("2d"), tone = lp && !lp.classList.contains("lx-sup") ? "96,190,150" : "201,162,75";
  let W, H;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
  const draw = t => {
    const k = t / 14000, light = document.documentElement.getAttribute("data-theme") === "light";
    g.clearRect(0, 0, W, H); g.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const p = i / 15;
      g.beginPath();
      for (let x = 0; x <= W + 16; x += 16) {
        const u = x / W, y = H * (.92 - .5 * u) + (p - .5) * H * .42 * (.45 + .55 * Math.sin(u * 3.1 + k * .7) ** 2) + Math.sin(u * 4.2 + k + p * 2.4) * H * .055;
        x ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.strokeStyle = `rgba(${tone},${(i % 5 === 0 ? .2 : .09) * (light ? 1.2 : 1)})`; g.stroke();
    }
  };
  size(); addEventListener("resize", () => { size(); draw(performance.now()); });
  draw(0);
  if (calm) return;
  let last = 0; const loop = t => { if (t - last > 48) { last = t; draw(t); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
})();
