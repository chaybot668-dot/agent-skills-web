/* Chiều sâu cho academy.html và supreme.html: nền chuyển động, nghiêng theo chuột, bụi sáng. Người dùng giảm chuyển động thì chỉ còn nền tĩnh. */
(() => {
  const root = document.querySelector(".lp.lx");
  if (!root) return;
  const sup = root.classList.contains("lx-sup"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* nền nhiều cảnh: cứ hai khối nội dung thì chuyển sang cảnh kế tiếp */
  const bg = document.createElement("div"); bg.className = "lx-bg"; bg.setAttribute("aria-hidden", "true");
  const names = (sup ? ["sp-1", "sp-2", "sp-3", "sp-4"] : ["ac-1", "ac-2", "ac-3", "ac-4"]);
  const scenes = names.map(() => { const d = document.createElement("div"); d.className = "lx-scene"; d.appendChild(document.createElement("i")); bg.appendChild(d); return d; });
  if (!calm) bg.insertAdjacentHTML("beforeend", '<span class="lx-beam"></span><span class="lx-beam"></span>');
  const secs = [...root.querySelectorAll(":scope > section")]; let at = -1, tick = false;
  const load = k => { const i = scenes[k].firstChild; if (!i.style.backgroundImage) i.style.backgroundImage = `url(img/bg/${names[k]}.webp)`; };
  const pick = () => {
    tick = false;
    let s = secs.findIndex(x => x.getBoundingClientRect().bottom > innerHeight * .5); if (s < 0) s = secs.length - 1;
    const k = Math.floor(s / 2) % names.length;
    if (k !== at) { load(k); load((k + 1) % names.length); if (at >= 0) scenes[at].classList.remove("on"); scenes[k].classList.add("on"); at = k; }
    if (!calm && secs[s]) { const r = secs[s].getBoundingClientRect(); bg.style.setProperty("--sy", (Math.max(-1, Math.min(1, (r.top + r.height / 2) / innerHeight - .5)) * 34).toFixed(1) + "px"); }
  };
  addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(pick); } }, { passive: true });
  root.prepend(bg); pick();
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
  const cv = document.createElement("canvas"); cv.className = "lx-dust"; cv.setAttribute("aria-hidden", "true"); bg.after(cv);
  const g = cv.getContext("2d"), color = root.classList.contains("lx-sup") ? "#f6d98a" : "#8ff0c6"; let W, H;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; cv.style.width = W + "px"; cv.style.height = H + "px"; g.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener("resize", size);
  const count = (innerWidth < 700 ? 26 : 60) + (root.classList.contains("lx-sup") ? 20 : 0);
  const P = Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random(), z: .25 + Math.random() * .75, f: Math.random() * 6 }));
  const draw = now => { g.clearRect(0, 0, W, H); g.fillStyle = color; for (const p of P) { p.y -= .00025 * p.z; if (p.y < -.02) p.y = 1.02; g.globalAlpha = (.2 + .35 * Math.sin(now / 900 + p.f) ** 2) * p.z; g.beginPath(); g.arc(p.x * W, p.y * H, 2 * p.z, 0, 7); g.fill(); } requestAnimationFrame(draw); };
  requestAnimationFrame(draw);
})();
