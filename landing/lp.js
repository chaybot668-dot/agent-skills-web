/* Landing Supreme / Academy: hiện dần khi cuộn, ánh sáng theo con trỏ, thanh nút cố định trên điện thoại, giá Supreme lấy từ máy chủ.
   Không có đếm ngược, số lượng chỗ hay lời chứng thực giả. Khách quay về từ thanh toán hoặc đăng nhập (?order=, ?code=, #access_token) được chuyển tiếp sang trang ứng dụng. */
(function () {
  "use strict";
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = document.documentElement.dataset.app || "";   // trang ứng dụng của khu này
  if (app && (/[?&](order|code|error|error_description)=/.test(location.search) || /access_token|refresh_token/.test(location.hash))) { location.replace(app + location.search + location.hash); return; }

  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const items = $$("[data-rv]");
  if (reduce || !("IntersectionObserver" in window)) items.forEach(e => e.classList.add("is-in"));
  else { const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } }), { threshold: .12, rootMargin: "0px 0px -40px 0px" }); items.forEach(e => io.observe(e)); }

  $$(".lp-card").forEach(c => c.addEventListener("pointermove", e => { const r = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px"); }));
  const mock = $(".lp-mock"); if (mock && !reduce) {
    const hero = mock.closest(".lp-hero");
    hero.addEventListener("pointermove", e => { const r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; mock.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 6}deg)`; mock.style.animation = "none"; });
    hero.addEventListener("pointerleave", () => { mock.style.transform = ""; mock.style.animation = ""; });
  }
  function $(s) { return document.querySelector(s); }

  /* chiều sâu: thị sai nền khi cuộn, nghiêng 3D và ánh sáng theo con trỏ cho thẻ ảnh */
  if (!reduce) {
    const px = $$(".lp-hero-art, .lp-sec.has-bg"); let tk = false;
    const upd = () => { tk = false; const vh = innerHeight; px.forEach(e => { const r = e.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return; e.style.setProperty("--py", Math.round(((r.top + r.height / 2) / vh - .5) * -56) + "px"); }); };
    addEventListener("scroll", () => { if (!tk) { tk = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
    if (matchMedia("(hover:hover)").matches) $$(".lp-lx").forEach(c => {
      c.addEventListener("pointermove", e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; c.style.setProperty("--ry", ((x - .5) * 9).toFixed(2) + "deg"); c.style.setProperty("--rx", ((.5 - y) * 7).toFixed(2) + "deg"); c.style.setProperty("--gx", (x * 100) + "%"); c.style.setProperty("--gy", (y * 100) + "%"); });
      c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    });
  }
  /* máy tính lãi kép: chỉ là phép tính minh họa theo số người dùng nhập, không gửi đi đâu */
  const cc = document.getElementById("lpCalc");
  if (cc) {
    const g = id => document.getElementById(id), vi = () => document.documentElement.lang === "vi";
    const nf = n => Math.round(n).toLocaleString(vi() ? "vi-VN" : "en-US");
    const calc = () => {
      const p = Math.max(0, +g("cPrin").value || 0), a = Math.max(0, +g("cAdd").value || 0), r = Math.min(60, Math.max(0, +g("cRate").value || 0)) / 100, y = Math.min(60, Math.max(0, Math.round(+g("cYrs").value || 0)));
      const i = r / 12; let v = p; for (let k = 0; k < y * 12; k++) v = v * (1 + i) + a;
      const put = p + a * y * 12;
      g("cOut").textContent = nf(v); g("cIn").textContent = nf(put); g("cGain").textContent = nf(Math.max(0, v - put));
      g("cBar").style.width = (v > 0 ? Math.max(0, Math.min(100, (v - put) / v * 100)) : 0).toFixed(1) + "%";
    };
    cc.addEventListener("input", calc); calc();
    new MutationObserver(calc).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  const sticky = $(".lp-sticky"), hero = $(".lp-hero");
  if (sticky && hero && "IntersectionObserver" in window) new IntersectionObserver(es => sticky.classList.toggle("is-on", !es[0].isIntersecting)).observe(hero);

  const top = document.getElementById("lpTop");
  if (top) { addEventListener("scroll", () => top.classList.toggle("is-on", scrollY > 900), { passive: true }); top.addEventListener("click", () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })); }
  function countUp(el, to, pre) { if (reduce || !("requestAnimationFrame" in window)) { el.textContent = pre + to.toLocaleString("en-US"); return; } const t0 = performance.now(), from = Math.round(to * .6); (function f(t) { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = pre + Math.round(from + (to - from) * e).toLocaleString("en-US"); if (k < 1) requestAnimationFrame(f); })(t0); }

  /* giá Supreme: đọc bảng công khai supreme_offer; lỗi thì giữ giá mặc định ghi sẵn trong trang */
  const plans = $$("[data-usd]");
  if (plans.length) {
    const fmt = n => n.toLocaleString("en-US");
    fetch("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/supreme_offer?select=usd_sp1,usd_sp3,usd_spl,rate,open&id=eq.1", { headers: { apikey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" } })
      .then(r => r.ok ? r.json() : Promise.reject()).then(rows => {
        const o = rows && rows[0]; if (!o) return;
        plans.forEach(p => {
          const usd = Number(o["usd_" + p.dataset.usd]); if (!(usd > 0)) return;
          const b = p.querySelector(".lp-price b"); if (b) countUp(b, usd, "$");
          const v = p.querySelector("[data-vnd]"); if (v && o.rate > 0) v.textContent = "≈ " + fmt(Math.round(usd * o.rate / 1000) * 1000) + " đ";
        });
        if (o.open === false) $$("[data-join]").forEach(a => { a.setAttribute("aria-disabled", "true"); a.textContent = document.documentElement.lang === "vi" ? "Tạm đóng đăng ký" : "Registration closed"; a.removeAttribute("href"); });
      }).catch(() => { });
  }
})();
