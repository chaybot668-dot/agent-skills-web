/* Chiều sâu cho academy.html và supreme.html: nền chuyển động chậm, nghiêng theo chuột. Người dùng giảm chuyển động thì chỉ còn nền tĩnh. */
(() => {
  const root = document.querySelector(".lp.lx");
  if (!root) return;
  const sup = root.classList.contains("lx-sup"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!sup) {
    /* Academy: ảnh chìm rất mờ, cứ ba khối thì đổi. Supreme không dùng, giữ nền tối giản. */
    const bg = document.createElement("div"); bg.className = "lx-bg"; bg.setAttribute("aria-hidden", "true");
    const names = ["ac-1", "ac-2", "ac-3"];
    const scenes = names.map(() => { const d = document.createElement("div"); d.className = "lx-scene"; d.appendChild(document.createElement("i")); bg.appendChild(d); return d; });
    const secs = [...root.querySelectorAll(":scope > section")]; let at = -1, tick = false;
    const load = k => { const i = scenes[k].firstChild; if (!i.style.backgroundImage) i.style.backgroundImage = `url(img/bg/${names[k]}.webp)`; };
    const pick = () => {
      tick = false;
      let s = secs.findIndex(x => x.getBoundingClientRect().bottom > innerHeight * .5); if (s < 0) s = secs.length - 1;
      const k = s < 1 ? -1 : Math.floor((s - 1) / 3) % names.length; /* khối đầu chỉ có ảnh la bàn */
      if (k !== at) { if (at >= 0) scenes[at].classList.remove("on"); if (k >= 0) { load(k); load((k + 1) % names.length); scenes[k].classList.add("on"); } at = k; }
      if (!calm && secs[s]) { const r = secs[s].getBoundingClientRect(); bg.style.setProperty("--sy", (Math.max(-1, Math.min(1, (r.top + r.height / 2) / innerHeight - .5)) * 34).toFixed(1) + "px"); }
    };
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(pick); } }, { passive: true });
    root.prepend(bg); pick();
  }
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
