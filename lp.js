/* Landing Supreme / Academy: hiện dần khi cuộn, ánh sáng theo con trỏ, thanh nút cố định trên điện thoại, giá Supreme lấy từ máy chủ.
   Không có đếm ngược, số lượng chỗ hay lời chứng thực giả. Khách quay về từ thanh toán hoặc đăng nhập (?order=, ?code=, #access_token) được chuyển tiếp sang trang ứng dụng. */
(function () {
  "use strict";
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = document.documentElement.dataset.app || "";   // trang ứng dụng của khu này
  if (app && (/[?&](order|code|error|error_description)=/.test(location.search) || /access_token|refresh_token/.test(location.hash))) {
    let dest = app; try { const w = sessionStorage.getItem("wc_after"); if (app === "forum.html" && /^(forum|learn)\.html$/.test(w || "")) dest = w; sessionStorage.removeItem("wc_after"); } catch (e) { }
    location.replace(dest + location.search + location.hash); return;
  }
  /* đã đăng nhập (có phiên lưu sẵn): gốc academy mở thẳng khu học viên, gốc supreme mở thẳng lớp học. ?intro=1 để xem lại trang giới thiệu */
  if (app && !/[?&]intro=1/.test(location.search)) {
    let has = false;
    try { const k = "sb-qgmobyxanpfoclgpfwvm-auth-token", st = window.WC && WC.authStorage, raw = st ? st.getItem(k) : localStorage.getItem(k), o = raw && JSON.parse(raw); has = !!(o && (o.refresh_token || (o.currentSession && o.currentSession.refresh_token))); } catch (e) { }
    if (has && app === "account.html") {   /* Academy: người đã đăng nhập vẫn xem trang giới thiệu bình thường, có thanh lối tắt vào khu thành viên */
      document.documentElement.classList.add("lp-signed");
      const bar = document.createElement("div"); bar.className = "lp-memb"; bar.setAttribute("role", "note");
      const vi = document.documentElement.lang === "vi";
      bar.innerHTML = '<span data-i18n data-vi="Bạn đang đăng nhập" data-en="You are signed in">' + (vi ? "Bạn đang đăng nhập" : "You are signed in") + '</span><a class="lp-btn lp-btn-gold" href="account.html"><span data-i18n data-vi="Vào khu thành viên của tôi" data-en="Open my member area">' + (vi ? "Vào khu thành viên của tôi" : "Open my member area") + '</span></a>';
      const main = document.getElementById("main"); if (main) main.insertBefore(bar, main.firstChild);
    } else if (has) { location.replace(app === "forum.html" ? "learn.html" : app); return; }
  }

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
  /* cái giá của một lần sai: chỉ là phép tính minh họa theo số người dùng nhập, không gửi đi đâu */
  const cc = document.getElementById("lpCalc");
  if (cc) {
    const g = id => document.getElementById(id), vi = () => document.documentElement.lang === "vi";
    const nf = n => Math.round(n).toLocaleString(vi() ? "vi-VN" : "en-US");
    const calc = () => {
      const p = Math.max(0, +g("cPrin").value || 0), a = Math.max(0, +g("cAdd").value || 0), r = Math.min(60, Math.max(0, +g("cRate").value || 0)) / 100, y = Math.min(60, Math.max(1, Math.round(+g("cYrs").value || 0)));
      const loss = +cc.querySelector('[name="cLoss"]:checked').value / 100, w = g("cWhen");
      w.max = y; const n = Math.min(y, +w.value || 1); g("cWhenV").textContent = n;
      const i = r / 12; let ok = p, bad = p; const A = [p], B = [p];
      for (let k = 1; k <= y * 12; k++) {
        ok = ok * (1 + i) + a; bad = bad * (1 + i) + a;
        if (k === n * 12) { A.push(ok); B.push(bad); bad *= 1 - loss; A.push(ok); B.push(bad); }
        else { A.push(ok); B.push(bad); }
      }
      g("cOut").textContent = nf(ok); g("cBad").textContent = nf(bad); g("cLost").textContent = nf(ok - bad);
      const top = ok || 1, at = k => (k > n * 12 ? k - 1 : k) / (y * 12) * 320;
      const line = V => V.map((v, k) => (k ? "L" : "M") + at(k).toFixed(1) + " " + (116 - v / top * 110).toFixed(1)).join("");
      g("cLineOk").setAttribute("d", line(A)); g("cLineBad").setAttribute("d", line(B));
      g("cArea").setAttribute("d", line(A) + B.map((v, k) => "L" + at(k).toFixed(1) + " " + (116 - v / top * 110).toFixed(1)).reverse().join("") + "Z");
      /* số tháng để riêng phần lãi bù lại cú lỗ, không tính tiền góp thêm */
      const need = Math.round(loss / (1 - loss) * 100), m = i > 0 ? Math.ceil(Math.log(1 / (1 - loss)) / Math.log(1 + i)) : 0;
      const yy = Math.floor(m / 12), mm = m % 12;
      const span = vi() ? [yy && yy + " năm", mm && mm + " tháng"].filter(Boolean).join(" ") : [yy && yy + (yy > 1 ? " years" : " year"), mm && mm + (mm > 1 ? " months" : " month")].filter(Boolean).join(" ");
      g("cBack").textContent = vi()
        ? `Lỗ ${loss * 100}% thì phải lãi ${need}% mới hòa vốn.` + (m ? ` Với lãi suất bạn nhập, riêng việc gỡ lại đã mất ${span}.` : "")
        : `A ${loss * 100}% loss needs a ${need}% gain to break even.` + (m ? ` At your rate, just getting back takes ${span}.` : "");
    };
    cc.addEventListener("input", calc); calc();
    new MutationObserver(calc).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }
  const sticky = $(".lp-sticky"), hero = $(".lp-hero");
  if (sticky && hero && "IntersectionObserver" in window) new IntersectionObserver(es => sticky.classList.toggle("is-on", !es[0].isIntersecting)).observe(hero);

  const top = document.getElementById("lpTop");
  if (top) { addEventListener("scroll", () => top.classList.toggle("is-on", scrollY > 900), { passive: true }); top.addEventListener("click", () => scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })); }
  function countUp(el, to, pre) { if (reduce || !("requestAnimationFrame" in window)) { el.textContent = pre + to.toLocaleString("en-US"); return; } const t0 = performance.now(), from = Math.round(to * .6); (function f(t) { const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = pre + Math.round(from + (to - from) * e).toLocaleString("en-US"); if (k < 1) requestAnimationFrame(f); })(t0); }

  /* Khách đã có gói (WC.own, chỉ để hiển thị): không chào bán lại gói đang có hay thấp hơn.
     Academy: ẩn hạng đã có, còn lại các hạng cao hơn; có hạng cao nhất thì thay bảng giá bằng lời mời lên Supreme.
     Supreme: ẩn gói đã có và thấp hơn; nút đăng ký đổi thành vào lớp học. */
  const own = window.WC && WC.own ? WC.own.get() : { a: "", s: "" };
  const RK = { m3: 1, m6: 2, y1: 3, admin: 9, sp1: 1, sp3: 2, spl: 3, sp: 1 };
  const bi = (vi, en) => `data-i18n data-vi="${vi}" data-en="${en}"`;
  const biT = (vi, en) => document.documentElement.lang === "vi" ? vi : en;
  const supHref = () => { const h = window.WC && WC.host; return h && h.prod && h.active() ? h.origin("supreme") + "/learn.html" : "learn.html"; };
  function ownedNote(sec, html) { const w = sec && sec.querySelector(".lp-w"); if (!w) return; const n = document.createElement("div"); n.className = "lp-own"; n.innerHTML = html; w.appendChild(n); }
  if (app === "account.html" && own.a) {
    const r = RK[own.a] || 0, sec = document.getElementById("plans");
    $$("[data-ac]").forEach(c => { if ((RK[c.dataset.ac] || 0) <= r) c.classList.add("is-owned"); });
    if (sec && !$$("[data-ac]").some(c => !c.classList.contains("is-owned"))) {
      sec.classList.add("is-owned-all");
      ownedNote(sec, `<p class="lp-eye" ${bi("Bạn đã là thành viên", "You are already a member")}>${biT("Bạn đã là thành viên", "You are already a member")}</p><h2 ${bi("Bước tiếp theo: học cùng Supreme", "Next step: learn with Supreme")}>${biT("Bước tiếp theo: học cùng Supreme", "Next step: learn with Supreme")}</h2><p ${bi("Bạn đang giữ hạng cao nhất của Academy. Supreme thêm video riêng tư, cộng đồng và bù trừ phần Academy chưa dùng vào giá.", "You hold the top Academy rank. Supreme adds private videos, the community, and credits your unused Academy days against the price.")}>${biT("Bạn đang giữ hạng cao nhất của Academy. Supreme thêm video riêng tư, cộng đồng và bù trừ phần Academy chưa dùng vào giá.", "You hold the top Academy rank. Supreme adds private videos, the community, and credits your unused Academy days against the price.")}</p><p class="lp-own-a"><a class="lp-btn lp-btn-gold" href="account.html" ${bi("Vào khu học viên", "Open the member area")}>${biT("Vào khu học viên", "Open the member area")}</a>${own.s ? "" : `<a class="lp-btn lp-btn-ghost" href="${supHref()}#t=unlock" ${bi("Khám phá Supreme", "Explore Supreme")}>${biT("Khám phá Supreme", "Explore Supreme")}</a>`}</p>`);
    }
  }
  if (app === "forum.html" && own.s) {
    const r = RK[own.s] || 0, sec = document.getElementById("plans");
    $$("[data-usd]").forEach(c => { if ((RK[c.dataset.usd] || 0) <= r) c.classList.add("is-owned"); });
    $$("[data-join]").forEach(a => { a.setAttribute("href", supHref()); a.removeAttribute("data-join"); a.setAttribute("data-vi", "Vào khu thành viên"); a.setAttribute("data-en", "Open the member area"); a.setAttribute("data-i18n", ""); a.textContent = biT("Vào khu thành viên", "Open the member area"); });
    if (sec && !$$("[data-usd]").some(c => !c.classList.contains("is-owned"))) {
      sec.classList.add("is-owned-all");
      ownedNote(sec, `<p class="lp-eye" ${bi("Thành viên Supreme", "Supreme member")}>${biT("Thành viên Supreme", "Supreme member")}</p><h2 ${bi("Bạn đang giữ hạng cao nhất", "You hold the highest tier")}>${biT("Bạn đang giữ hạng cao nhất", "You hold the highest tier")}</h2><p class="lp-own-a"><a class="lp-btn lp-btn-gold" href="${supHref()}" ${bi("Vào khu thành viên", "Open the member area")}>${biT("Vào khu thành viên", "Open the member area")}</a></p>`);
    }
  }

  /* giá Academy: đọc bảng công khai offer (cùng nguồn với trang thành viên). Lỗi hoặc thiếu giá thì ẩn thẻ, không hiện số đoán */
  const acp = $$("[data-ac]");
  if (acp.length) {
    const num = n => Number.isFinite(+n) && +n > 0 ? +n : 0;
    const usdOf = (o, id) => num(o["usd_" + id + "_sale"]);
    fetch("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/offer?select=*&id=eq.1", { headers: { apikey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" } })
      .then(r => r.ok ? r.json() : Promise.reject()).then(rows => {
        const o = rows && rows[0]; if (!o) return; const vi = document.documentElement.lang === "vi";
        acp.forEach(c => {
          const id = c.dataset.ac, sale = num(o["price_" + id + "_sale"]), list = num(o["price_" + id + "_list"]), usd = num(o["usd_" + id + "_sale"]), usdl = num(o["usd_" + id + "_list"]);
          const useUsd = !vi && usd > 0, s = useUsd ? usd : sale, l = useUsd ? usdl : list; if (!s) return;
          const f = n => useUsd ? "$" + n.toLocaleString("en-US") : n.toLocaleString("vi-VN") + " đ";
          $$("[data-acp]", c).forEach(b => b.textContent = f(s)); $$("[data-acl]", c).forEach(b => b.textContent = l > s ? f(l) : "");
          const mo = +c.dataset.m || 0, base = (useUsd ? usdOf(o, "m3") : num(o.price_m3_sale)), perM = mo ? s / mo : 0, step = useUsd ? 1 : 1000;
          $$("[data-acm]", c).forEach(b => b.textContent = mo ? (vi ? "khoảng " : "about ") + f(Math.round(perM / step) * step) + (vi ? " mỗi tháng" : " per month") : (vi ? "Trả một lần, dùng mãi" : "Pay once, keep it for life"));
          const sv = base > 0 && mo > 6 ? Math.round((1 - perM / (base / 6)) * 100) : 0;
          $$("[data-acs]", c).forEach(b => { if (sv > 0) { b.hidden = false; b.textContent = (vi ? "Tiết kiệm " : "Save ") + sv + (vi ? "% mỗi tháng so với gói 6 tháng" : "% per month vs the 6-month plan"); } });
          c.hidden = false;
        });
        if (!acp.some(c => !c.hidden)) { const sec = document.getElementById("plans"); if (sec) sec.hidden = true; }
      }).catch(() => { const sec = document.getElementById("plans"); if (sec) sec.hidden = true; });
  }
  /* ưu đãi mặc định Academy (SQL v37): quản trị chọn mã; trang chỉ hiển thị đúng kiểu và mức giảm máy chủ trả về.
     Không có hàm hoặc không có mã đang hiệu lực thì không hiện gì. Số tiền cuối cùng tính ở máy chủ khi thanh toán. */
  const vbox = document.getElementById("acVch");
  if (vbox && app === "account.html") {
    fetch("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/academy_default_voucher", { method: "POST", headers: { apikey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71", "Content-Type": "application/json" }, body: "{}" })
      .then(r => r.ok ? r.json() : Promise.reject()).then(v => {
        if (!v || !v.code || !/^[A-Z0-9_-]{3,32}$/.test(v.code)) return;
        const vi = () => document.documentElement.lang === "vi", vnd = n => Number(n).toLocaleString("vi-VN") + " đ";
        const PN = { m3: ["gói 6 tháng", "6-month plan"], m6: ["gói 3 năm", "3-year plan"], y1: ["gói trọn đời", "lifetime plan"] };
        const draw = () => {
          const L = vi() ? 0 : 1, esc = x => String(x).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
          let what = "";
          if (v.kind === "percent" && v.value > 0) what = (vi() ? "giảm " : "") + Number(v.value) + "%" + (vi() ? "" : " off");
          else if (v.kind === "amount" && v.value > 0) what = (vi() ? "giảm " : "") + vnd(v.value) + (vi() ? "" : " off");
          else if (v.plan_prices && typeof v.plan_prices === "object") what = Object.keys(v.plan_prices).filter(k => PN[k] && Number(v.plan_prices[k]) > 0).map(k => PN[k][L] + (vi() ? " còn " : " at ") + vnd(v.plan_prices[k])).join(", ");
          if (!what) { vbox.hidden = true; return; }
          const scope = v.plans && v.plans.length && !(v.plan_prices && v.kind !== "percent" && v.kind !== "amount") ? (vi() ? " · áp dụng cho " : " · for the ") + v.plans.filter(k => PN[k]).map(k => PN[k][L]).join(", ") : "";
          const until = v.expires_at ? (vi() ? " · đến hết " : " · until ") + new Date(v.expires_at).toLocaleDateString(vi() ? "vi-VN" : "en-GB", { timeZone: "Asia/Ho_Chi_Minh" }) : "";
          vbox.innerHTML = vi()
            ? `<b>Ưu đãi đang áp dụng:</b> mã <code>${esc(v.code)}</code>, ${esc(what)}${esc(scope)}${esc(until)}. Mã tự gắn ở bước thanh toán cho tài khoản đủ điều kiện; máy chủ kiểm tra mã và tính số tiền cuối cùng. Thanh toán bằng VND.`
            : `<b>Current offer:</b> code <code>${esc(v.code)}</code>, ${esc(what)}${esc(scope)}${esc(until)}. It is added at checkout for eligible accounts; the server checks the code and calculates the final amount. Payment in VND.`;
          vbox.hidden = false;
        };
        draw(); new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
      }).catch(() => { });
  }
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
          const v = p.querySelector("[data-vnd]"); if (v && o.rate > 0) v.textContent = "≈ " + (Math.round(usd * o.rate / 1000) * 1000).toLocaleString("vi-VN") + " đ";
          const y = p.querySelector("[data-yr]"); if (y) { const mo = Number(y.dataset.yr), pm = fmt(Math.round(usd / mo)), py = fmt(Math.round(usd / mo * 12)); y.setAttribute("data-i18n", ""); y.setAttribute("data-vi", "≈ $" + pm + " mỗi tháng · $" + py + " mỗi năm"); y.setAttribute("data-en", "≈ $" + pm + " / month · $" + py + " / year"); y.textContent = document.documentElement.lang === "vi" ? y.getAttribute("data-vi") : y.getAttribute("data-en"); }
        });
        if (o.open === false) $$("[data-join]").forEach(a => { a.setAttribute("aria-disabled", "true"); a.textContent = document.documentElement.lang === "vi" ? "Tạm đóng đăng ký" : "Registration closed"; a.removeAttribute("href"); });
      }).catch(() => { });
  }
})();
