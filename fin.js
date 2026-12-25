/* Nền "tài chính · công nghệ": lưới phối cảnh trôi, dải nến, đường giá phát sáng và mạng điểm nối. Vẽ bằng canvas nên nét ở mọi màn hình.
   Nằm chìm sau nội dung; người dùng giảm chuyển động thì chỉ vẽ một khung tĩnh. */
(() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lp = document.querySelector(".lp.lx"), qt = document.querySelector("body > .bg"), home = !lp && !qt;
  const host = document.createElement("div"); host.className = home ? "fin fin-page" : "fin"; host.setAttribute("aria-hidden", "true");
  const cv = document.createElement("canvas"); host.appendChild(cv);
  const g = cv.getContext("2d"), tone = lp && !lp.classList.contains("lx-sup") ? "61,220,154" : "233,180,76";
  const put = () => {
    if (lp) { const b = lp.querySelector(".lx-bg"); if (b) b.appendChild(host); else lp.prepend(host); }
    else if (qt) {
      /* trang hệ thống: thêm cảnh ảnh đổi dần theo đoạn cuộn */
      const names = ["sp-3", "qt-1", "sp-1", "qt-2"], sc = names.map(n => { const d = document.createElement("div"); d.className = "qt-scene"; d.innerHTML = "<i></i>"; qt.appendChild(d); return d; });
      let at = -1; const pick = () => { const k = Math.floor(scrollY / (innerHeight * 1.6)) % names.length; if (k === at) return; const i = sc[k].firstChild; if (!i.style.backgroundImage) i.style.backgroundImage = `url(img/bg/${names[k]}.webp)`; if (at >= 0) sc[at].classList.remove("on"); sc[k].classList.add("on"); at = k; };
      addEventListener("scroll", pick, { passive: true }); pick(); qt.appendChild(host);
    } else document.body.prepend(host);
  };
  put();
  let W, H, pts, bars, seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    pts = Array.from({ length: W < 700 ? 22 : 52 }, () => ({ x: rnd() * W, y: rnd() * H, vx: (rnd() - .5) * .22, vy: (rnd() - .5) * .22 }));
    let v = .5; bars = Array.from({ length: 160 }, () => { const o = v; v = Math.max(.12, Math.min(.88, v + (rnd() - .47) * .14)); return { o, c: v, h: Math.max(o, v) + rnd() * .06, l: Math.min(o, v) - rnd() * .06 }; });
  };
  const c = a => `rgba(${tone},${a})`;
  const draw = t => {
    const light = document.documentElement.getAttribute("data-theme") === "light", m = light ? .75 : 1;
    g.clearRect(0, 0, W, H); g.lineWidth = 1;
    /* lưới phối cảnh tiến về phía người xem */
    const top = H * .66; g.strokeStyle = c(.13 * m); g.beginPath();
    for (let i = -14; i <= 14; i++) { g.moveTo(W / 2 + i * W * .028, top); g.lineTo(W / 2 + i * W * .16, H); }
    for (let i = 0; i < 9; i++) { const k = ((i + (t / 2600) % 1) / 9) ** 2, y = top + (H - top) * k; g.moveTo(0, y); g.lineTo(W, y); }
    g.stroke();
    /* dải nến trôi ngang */
    const step = W < 700 ? 14 : 20, off = (t / 90) % (step * bars.length), base = H * .28, amp = H * .5;
    for (let i = 0; i <= W / step + 1; i++) {
      const b = bars[(i + Math.floor(off / step)) % bars.length], x = i * step - (off % step), up = b.c >= b.o, y = v => base + (1 - v) * amp;
      g.strokeStyle = g.fillStyle = up ? c(.16 * m) : `rgba(150,160,175,${.11 * m})`;
      g.beginPath(); g.moveTo(x, y(b.h)); g.lineTo(x, y(b.l)); g.stroke(); g.fillRect(x - step * .24, y(Math.max(b.o, b.c)), step * .48, Math.max(2, Math.abs(b.c - b.o) * amp));
    }
    /* đường giá phát sáng */
    g.beginPath();
    for (let x = 0; x <= W; x += 14) { const u = x / W, y = H * .7 - u * H * .34 + Math.sin(u * 11 + t / 2100) * 22 + Math.sin(u * 27 - t / 1300) * 9; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.strokeStyle = c(.42 * m); g.lineWidth = 1.6; g.shadowColor = c(.9); g.shadowBlur = 14; g.stroke(); g.shadowBlur = 0; g.lineWidth = 1;
    /* mạng điểm nối */
    for (const p of pts) { if (!calm) { p.x = (p.x + p.vx + W) % W; p.y = (p.y + p.vy + H) % H; } g.fillStyle = c(.5 * m); g.fillRect(p.x - 1, p.y - 1, 2, 2); }
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 150) { g.strokeStyle = c((1 - d / 150) * .2 * m); g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); } }
  };
  size(); addEventListener("resize", () => { size(); if (calm) draw(0); });
  if (calm) { draw(0); return; }
  let last = 0; const loop = t => { if (t - last > 32) { last = t; draw(t); } requestAnimationFrame(loop); }; requestAnimationFrame(loop);
})();
