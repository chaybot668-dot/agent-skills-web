/* Trang Quant Trading: vòng roulette giáo dục, công cụ mô phỏng lợi thế, trung tâm dữ liệu (data/qt-metrics.json), hiện dần khi cuộn. */
(() => {
  "use strict";
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  document.documentElement.dataset.theme = "dark"; document.documentElement.style.colorScheme = "dark"; /* trang này chỉ có nền tối */
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const num = (n, d = 0) => (n < 0 ? "−" : "") + Math.abs(n).toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d });
  const sg = (n, d = 0) => (n > 0 ? "+" : "") + num(n, d);
  const track = n => { try { window.WC && WC.track && WC.track.event && WC.track.event(n); } catch (e) { } };
  const kp = a => a.map(([v, t, c]) => `<div${c ? ` class="${c}"` : ""}><b>${v}</b><span>${t}</span></div>`).join("");

  /* ---------- hiện dần khi cuộn: chỉ ẩn khi JS chạy ---------- */
  if (!calm && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -4% 0px" });
    $$("[data-rv]").forEach(el => { el.classList.add("rv"); io.observe(el); });
  }
  if ("IntersectionObserver" in window) {
    const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { track(e.target.dataset.ev); seen.unobserve(e.target); } }), { threshold: 0.05 });
    [["#phu-hop", "qt_fit_view"], ["#nguyen-ly", "qt_zero"], ["#mo-phong", "qt_sim_view"], ["#bang-chung", "qt_proof_view"], ["#goi", "qt_price_view"]].forEach(([s, n]) => { const el = $(s); if (el) { el.dataset.ev = n; seen.observe(el); } });
  }
  track("qt_view");
  document.addEventListener("click", e => { const a = e.target.closest(".cta a, .qnav a, [data-buy], #buyGo"); if (!a) return; track(a.id === "buyGo" ? "qt_checkout" : a.dataset.buy ? "qt_buy_open" : "qt_cta"); }, true);

  /* ---------- hoạt ảnh số 0: tự chạy 5 bước ---------- */
  const cine = $("#edge");
  if (cine) {
    const wheel = $("#wheel"), lis = $$(".cine-steps li"), dots = $$(".cine-dot"), play = $("#cPlay");
    const DUR = [4500, 4500, 6000, 7000, 10000];
    const pt = (r, a) => `${(r * Math.sin(a)).toFixed(2)} ${(-r * Math.cos(a)).toFixed(2)}`;
    let zero = null;
    const draw = z37 => {
      if (z37 === zero) return; zero = z37;
      const n = z37 ? 37 : 36, step = 2 * Math.PI / n; let s = "";
      for (let i = 0; i < n; i++) {
        const z = z37 && i === 0, c = z ? "z" : ((z37 ? i : i + 1) % 2 ? "o" : "e"), a = i * step - step / 2, b = a + step;
        const seg = `<path class="${c}" d="M${pt(100, a)}A100 100 0 0 1 ${pt(100, b)}L${pt(62, b)}A62 62 0 0 0 ${pt(62, a)}Z"/><text transform="rotate(${i * 360 / n}) translate(0 -84)">${z37 ? i : i + 1}</text>`;
        s += z ? `<g class="zseg">${seg}</g>` : seg;
      }
      wheel.innerHTML = `<circle r="106" class="rim"/><g class="spin">${s}</g><circle r="56" class="hub2"/><text class="c1" y="-4">${n}</text><text class="c2" y="16">Ô</text><path class="ptr" d="M-6 -110L6 -110L0 -97Z"/>`;
    };
    /* một lần mô phỏng 5.000 ván từ phía nhà cái, hạt giống cố định */
    const rounds = () => {
      let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      let c = 0; const v = [0];
      for (let i = 1; i <= 5000; i++) { c += rnd() < 19 / 37 ? 1 : -1; if (i % 25 === 0) v.push(c); }
      const lo = Math.min(-20, ...v), hi = Math.max(150, ...v), X = i => 10 + i / (v.length - 1) * 380, Y = y => 280 - (y - lo) / (hi - lo) * 240;
      $("#cRounds").innerHTML = `<path class="zl" d="M10 ${Y(0)}H390"/><path class="exp" d="M10 ${Y(0)}L390 ${Y(135)}"/><path class="ln" pathLength="1" d="M${v.map((y, i) => X(i).toFixed(1) + " " + Y(y).toFixed(1)).join("L")}"/><text x="10" y="24">Phía nhà cái, sau từng ván</text>`;
    };
    let quant = false;
    const equity = () => {
      if (quant) return; quant = true;
      fetch("data/qt-metrics.json").then(r => r.json()).then(d => {
        const v = d.levels.rui_ro_cao.curve.map(p => p[1]), lo = Math.min(0, ...v), hi = Math.max(...v), X = i => 10 + i / (v.length - 1) * 380, Y = y => 270 - (y - lo) / (hi - lo) * 230;
        const line = v.map((y, i) => X(i).toFixed(1) + " " + Y(y).toFixed(1)).join("L");
        $("#cQuant").innerHTML = `<path class="area" d="M${line}L390 ${Y(0)}L10 ${Y(0)}Z"/><path class="ln" pathLength="1" d="M${line}"/><text x="10" y="24">Kiểm thử 2021–2026, mức Rủi ro cao</text><text x="390" y="${Y(v[v.length - 1]) - 10}" text-anchor="end" class="end">${sg(d.levels.rui_ro_cao.net)} USD</text>`;
      }).catch(() => { quant = false; });
    };
    let cur = 0, on = false, paused = false, timer = 0, left = DUR[0], t0 = 0;
    const show = i => {
      cur = i; cine.dataset.step = i; draw(i >= 2); if (i >= 3) equity();
      lis.forEach((l, k) => l.classList.toggle("on", k === i)); dots.forEach((d, k) => { d.classList.toggle("on", k === i); d.classList.toggle("done", k < i); d.setAttribute("aria-current", k === i ? "step" : "false"); });
      cine.style.setProperty("--dur", DUR[i] + "ms");
    };
    const stop = () => { if (timer) { clearTimeout(timer); timer = 0; left -= Date.now() - t0; } cine.classList.add("halt"); };
    const go = () => {
      if (calm || paused || !on || timer) return;
      cine.classList.remove("halt"); t0 = Date.now();
      timer = setTimeout(() => { timer = 0; if (cur < 4) { show(cur + 1); left = DUR[cur]; go(); } else { paused = true; cine.classList.add("end"); label(); } }, Math.max(400, left));
    };
    const label = () => { const end = cine.classList.contains("end"); play.textContent = end ? "↻" : paused ? "▶" : "❚❚"; play.setAttribute("aria-label", end ? "Xem lại" : paused ? "Phát tiếp" : "Tạm dừng"); };
    const jump = i => { stop(); cine.classList.remove("end"); show(i); left = DUR[i]; };
    play.addEventListener("click", () => {
      if (cine.classList.contains("end")) { jump(0); paused = false; } else { paused = !paused; if (paused) stop(); }
      label(); go(); track("qt_zero_ctl");
    });
    dots.forEach(d => d.addEventListener("click", () => { jump(+d.dataset.s); paused = true; label(); }));
    rounds(); show(0); cine.classList.add("halt");
    if (calm) { cine.classList.add("static"); draw(true); equity(); cine.dataset.step = 4; }
    else if ("IntersectionObserver" in window) new IntersectionObserver(es => { on = es[0].isIntersecting; if (on) go(); else stop(); }, { threshold: 0.3 }).observe(cine.querySelector(".cine-screen"));
    else { on = true; go(); }
  }

  /* ---------- công cụ mô phỏng ---------- */
  const simF = $("#simF");
  if (simF) {
    const ids = ["sW", "sAW", "sAL", "sC", "sR", "sN"], init = ids.map(i => $("#" + i).value), RUNS = 2000;
    const cv = $("#simC");
    let timer = 0, last = null;
    const rand = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const read = () => { const v = {}; ids.forEach(i => { const el = $("#" + i); v[i] = +el.value; const u = el.dataset.suf; $("#" + i + "O").textContent = i === "sR" ? num(v[i], 2) + "% vốn" : num(v[i], i === "sN" ? 0 : i === "sW" ? 1 : 2) + u; }); return v; };
    const run = () => {
      const v = read(), p = v.sW / 100, win = v.sAW - v.sC, loss = v.sAL + v.sC, N = v.sN, E = p * v.sAW - (1 - p) * v.sAL - v.sC;
      $("#simK").innerHTML = kp([[num(100 * loss / (v.sAW + v.sAL), 1) + "%", "tỷ lệ thắng hòa vốn"], [sg(E, 3) + "R", "kỳ vọng mỗi lệnh", "gold"], [sg(E * N, 0) + "R", "kỳ vọng sau " + num(N) + " lệnh"], [num(N * p), "lệnh thắng kỳ vọng"], [num(N * (1 - p)), "lệnh thua kỳ vọng"]]);
      const rnd = rand(20261226), step = Math.max(1, Math.floor(N / 100)), cols = [], ends = [], dds = [], ls = [], ws = [], paths = [];
      for (let r = 0; r < RUNS; r++) {
        let c = 0, peak = 0, dd = 0, l = 0, w = 0, ml = 0, mw = 0, k = 0; const path = r < 40 ? [0] : null;
        for (let i = 1; i <= N; i++) {
          if (rnd() < p) { c += win; w++; l = 0; if (w > mw) mw = w; } else { c -= loss; l++; w = 0; if (l > ml) ml = l; }
          if (c > peak) peak = c; else if (peak - c > dd) dd = peak - c;
          if (i % step === 0 || i === N) { (cols[k] || (cols[k] = [])).push(c); if (path) path.push(c); k++; }
        }
        ends.push(c); dds.push(dd); ls.push(ml); ws.push(mw); if (path) paths.push(path);
      }
      const q = (a, x) => a[Math.min(a.length - 1, Math.floor(x * a.length))], srt = a => a.sort((x, y) => x - y);
      srt(ends); srt(dds); srt(ls); srt(ws); cols.forEach(srt);
      $("#simK2").innerHTML = kp([[sg(q(ends, .5)) + "R", "kết quả trung vị"], [sg(q(ends, .05)) + "R", "kịch bản bất lợi (5%)"], [sg(q(ends, .95)) + "R", "kịch bản thuận (95%)"], [num(q(dds, .5)) + "R ≈ " + num(q(dds, .5) * v.sR, 1) + "%", "sụt giảm trung vị"], [num(q(dds, .95)) + "R ≈ " + num(q(dds, .95) * v.sR, 1) + "%", "sụt giảm xấu (95%)"], [num(q(ls, .5)) + " / " + num(q(ws, .5)), "chuỗi thua / thắng dài nhất (trung vị)"], [num(100 * ends.filter(x => x < 0).length / RUNS, 1) + "%", "xác suất âm theo giả định", "neg2"]]);
      last = { paths, q5: [0].concat(cols.map(c => q(c, .05))), q50: [0].concat(cols.map(c => q(c, .5))), q95: [0].concat(cols.map(c => q(c, .95))) };
      draw();
    };
    const draw = () => {
      if (!last) return;
      const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, devicePixelRatio || 1); if (!w) return;
      cv.width = w * dpr; cv.height = h * dpr;
      const g = cv.getContext("2d"); g.scale(dpr, dpr);
      const all = [last.q5, last.q95, ...last.paths].flat(), lo = Math.min(0, ...all), hi = Math.max(1, ...all), Y = y => h - 8 - (y - lo) / (hi - lo) * (h - 16);
      const line = (a, color, width) => { g.beginPath(); a.forEach((y, i) => g[i ? "lineTo" : "moveTo"](i / (a.length - 1) * w, Y(y))); g.strokeStyle = color; g.lineWidth = width; g.stroke(); };
      last.paths.forEach(p => line(p, "rgba(214,228,255,.13)", 1));
      line([0, 0], "rgba(255,255,255,.3)", 1);
      line(last.q95, "rgba(233,180,76,.55)", 1.5); line(last.q5, "rgba(239,107,94,.75)", 1.5); line(last.q50, "#f6d98a", 2.5);
    };
    simF.addEventListener("input", () => { read(); clearTimeout(timer); timer = setTimeout(run, 120); });
    simF.addEventListener("change", () => track("qt_sim_use"));
    $("#sHalf").addEventListener("click", () => { const v = read(), E = v.sW / 100 * v.sAW - (1 - v.sW / 100) * v.sAL - v.sC; if (E <= 0) return; $("#sW").value = Math.max(20, Math.round(200 * (E / 2 + v.sAL + v.sC) / (v.sAW + v.sAL)) / 2); run(); track("qt_sim_half"); });
    $("#sReset").addEventListener("click", () => { ids.forEach((i, k) => { $("#" + i).value = init[k]; }); run(); });
    addEventListener("resize", () => { clearTimeout(timer); timer = setTimeout(draw, 150); });
    read();
    if ("IntersectionObserver" in window) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); run(); } }, { rootMargin: "600px 0px" }).observe(simF); else run();
  }

  /* ---------- trung tâm dữ liệu ---------- */
  const eq = $("#eq");
  if (eq) {
    let D = null, cur = "rui_ro_cao";
    const say = t => { $("#read").textContent = t; };
    const chart = (svg, pts, pick, color, fill, label) => {
      const w = svg.clientWidth, h = svg.clientHeight; if (!w) return;
      const v = pts.map(pick), lo = Math.min(0, ...v), hi = Math.max(0, ...v), X = i => i / (v.length - 1) * (w - 4), Y = y => 6 + (hi - y) / (hi - lo || 1) * (h - 26);
      const d = "M" + v.map((y, i) => X(i).toFixed(1) + " " + Y(y).toFixed(1)).join("L");
      const yrs = pts.map((p, i) => [p[0].slice(0, 4), i]).filter(([y, i]) => !i || pts[i - 1][0].slice(0, 4) !== y);
      svg.innerHTML = yrs.map(([y, i]) => `<path d="M${X(i)} 0V${h - 18}" class="grid"/><text x="${X(i) + 4}" y="${h - 4}">${y}</text>`).join("") + `<path d="${d}L${w - 4} ${Y(0)}L0 ${Y(0)}Z" fill="${fill}"/><path class="ln" d="${d}" fill="none" stroke="${color}"/><path d="M0 ${Y(0)}H${w}" class="zl"/>`;
      svg.onpointermove = svg.onpointerdown = e => { const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(v.length - 1, Math.round((e.clientX - r.left) / (r.width - 4) * (v.length - 1)))); const [a, m, dd] = pts[i][0].split("-"); say(`Tuần ${dd}/${m}/${a}: ${label} ${sg(v[i])} USD.`); };
    };
    const paint = () => {
      const L = D.levels[cur];
      $("#bento").innerHTML = kp([[sg(L.net) + " USD", "lãi ròng 2021–2026", "big"], [num(L.pf, 2), "hệ số lợi nhuận"], [num(L.n), "tổng số lệnh"], [num(L.win, 1) + "%", "tỷ lệ thắng"], [sg(L.E_usd) + " USD", "kỳ vọng mỗi lệnh (" + sg(L.E, 3) + "R)"], [sg(L.avgW_usd) + " USD", "lãi trung bình"], ["−" + num(L.avgL_usd) + " USD", "lỗ trung bình"], ["−" + num(L.dd_equity) + " USD", "sụt giảm lớn nhất (equity)", "neg2"], [num(L.recovery_days) + " ngày", "lâu nhất để lập đỉnh mới", "neg2"], [num(L.max_loss_streak) + " lệnh", "chuỗi thua dài nhất", "neg2"]]);
      $("#ra").innerHTML = kp([[num(L.sharpe, 2), "Sharpe (năm)"], [num(L.sortino, 2), "Sortino (năm)"], [num(L.rf, 2), "hệ số hồi phục"], [num(L.uw) + "%", "tuần có lệnh kết thúc dưới đỉnh cũ"], [num(L.worst_month) + " USD", "tháng xấu nhất"], [num(L.neg_months) + "/72", "tháng lỗ"]]);
      chart(eq, L.curve, p => p[1], "#f6d98a", "rgba(233,180,76,.16)", "cộng dồn");
      chart($("#dd"), L.curve, p => p[2], "#ef6b5e", "rgba(239,107,94,.2)", "dưới đỉnh");
      const m = Object.fromEntries(L.months), max = Math.max(...L.months.map(x => Math.abs(x[1])));
      $("#heat").innerHTML = '<span></span>' + Array.from({ length: 12 }, (_, i) => `<span>T${i + 1}</span>`).join("") + Object.keys(L.years).map(y => `<span>${y}</span>` + Array.from({ length: 12 }, (_, i) => { const k = y + "." + String(i + 1).padStart(2, "0"), v = m[k]; return v === undefined ? "<i></i>" : `<button type="button" style="--a:${(.18 + .82 * Math.abs(v) / max).toFixed(2)}" class="${v < 0 ? "neg" : "pos"}" data-t="Tháng ${i + 1}/${y}: ${sg(v)} USD." aria-label="Tháng ${i + 1}/${y}: ${sg(v)} USD">${sg(v / 1000, 1)}k</button>`; }).join("")).join("");
      $("#yt").innerHTML = "<thead><tr><th>Năm</th><th>Lệnh</th><th>Thắng</th><th>Lãi ròng USD</th></tr></thead><tbody>" + Object.entries(L.years).map(([y, a]) => `<tr><td>${y}</td><td>${a.n}</td><td>${num(a.win, 1)}%</td><td class="${a.net < 0 ? "neg" : "pos"}">${sg(a.net)}</td></tr>`).join("") + "</tbody>";
      $("#pt").innerHTML = "<thead><tr><th>Nhóm</th><th>Lệnh</th><th>Thắng</th><th>Kỳ vọng</th></tr></thead><tbody>" + [["2021–2024 (chọn luật)", L.early], ["2025–2026 (về sau)", L.late], ["Lệnh mua", L.long], ["Lệnh bán", L.short]].map(([t, a]) => `<tr><td>${t}</td><td>${a.n}</td><td>${num(a.win, 1)}%</td><td>${sg(a.E, 3)}R</td></tr>`).join("") + "</tbody>";
      const h = $("#hist");
      if (h) {
        const w = h.clientWidth, H = h.clientHeight, vals = L.months.map(x => x[1]), lo = Math.floor(Math.min(...vals) / 1000) * 1000, hi = Math.ceil(Math.max(...vals) / 1000) * 1000, k = Math.round((hi - lo) / 1000), c = Array(k).fill(0);
        vals.forEach(v => c[Math.min(k - 1, Math.floor((v - lo) / 1000))]++);
        const bw = w / k, top = Math.max(...c);
        h.innerHTML = c.map((n, i) => { const bh = n / top * (H - 40); return `<rect x="${i * bw + 2}" y="${H - 20 - bh}" width="${bw - 4}" height="${bh}" rx="3" fill="${lo + i * 1000 < 0 ? "#ef6b5e" : "#e9b44c"}"/>${n ? `<text x="${i * bw + bw / 2}" y="${H - 25 - bh}" text-anchor="middle">${n}</text>` : ""}<text x="${i * bw + 2}" y="${H - 5}">${(lo + i * 1000) / 1000}k</text>`; }).join("");
      }
    };
    $("#heat").addEventListener("click", e => { const b = e.target.closest("button"); if (b) say(b.dataset.t); });
    $("#heat").addEventListener("pointerover", e => { const b = e.target.closest("button"); if (b) say(b.dataset.t); });
    $$("#lv button").forEach(b => b.addEventListener("click", () => { cur = b.dataset.k; $$("#lv button").forEach(x => x.setAttribute("aria-pressed", x === b)); if (D) paint(); track("qt_proof_level"); }));
    const load = () => fetch("data/qt-metrics.json").then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => { D = d; paint(); }).catch(() => say("Chưa tải được dữ liệu. Tải lại trang để thử lại."));
    if ("IntersectionObserver" in window) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { o.disconnect(); load(); } }, { rootMargin: "800px 0px" }).observe(eq); else load();
    let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => D && paint(), 150); });
  }

  /* ---------- bài toán phí thi (mô phỏng) ---------- */
  const SIM = { 2: { lo: 0, mid: 1552, hi: 4619 }, 3: { lo: 527, mid: 5443, hi: 8405 } };
  let acc = 1, yr = 2;
  const usd = n => num(Math.round(n)) + " USD";
  const calc = () => { if (!$("#fee")) return; const s = SIM[yr], k = 1.5 * acc;
    $("#fee").textContent = "≈ " + usd(218 * acc); $("#cap").textContent = usd(150000 * acc);
    $("#mid").textContent = usd(s.mid * k); $("#lo").textContent = usd(s.lo * k); $("#hi").textContent = usd(s.hi * k); };
  $$("[data-acc],[data-y]").forEach(b => b.addEventListener("click", () => { if (b.dataset.acc) acc = +b.dataset.acc; else yr = +b.dataset.y;
    b.parentNode.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); calc(); }));
  calc();

  const dock = $("#dock"); if (dock) addEventListener("scroll", () => { const atPrice = ["#phu-hop", "#goi", ".fin2"].some(k => { const g = document.querySelector(k), r = g && g.getBoundingClientRect(); return r && r.top < innerHeight && r.bottom > 0; }); document.body.classList.toggle("qt-price", !!atPrice); /* đang xem bảng giá thì ẩn thanh mua để không che nút */ dock.classList.toggle("show", !atPrice && scrollY > innerHeight && scrollY + innerHeight < document.body.scrollHeight - 420); }, { passive: true });

  if (calm || !matchMedia("(hover: hover)").matches) return;
  $$("[data-tilt]").forEach(el => {
    el.addEventListener("pointermove", e => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.setProperty("--rx", (-y * 5).toFixed(2) + "deg"); el.style.setProperty("--ry", (x * 6).toFixed(2) + "deg"); });
    el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
  });
})();
/* thẻ hoàn phí mở đúng hộp OKX của website; chưa có nút thì sang khu thành viên */
document.querySelector('a[href="#okx"]')?.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); const f = document.getElementById("wcOkxFab"); if (f) f.click(); else location.href = "account.html#okx"; });
// Màn hình đầu trên điện thoại: tạm ẩn nút nổi để không che nút chính.
(() => { const h = document.querySelector(".qx-hero"); if (h && "IntersectionObserver" in window) new IntersectionObserver(e => document.body.classList.toggle("qt-top", e[0].intersectionRatio > 0.45), { threshold: [0, 0.45, 0.46, 1] }).observe(h); })();

/* thẻ gói: quầng sáng đi theo con trỏ */
document.querySelectorAll(".pz").forEach(el => el.addEventListener("pointermove", e => { const r = el.getBoundingClientRect(); el.style.setProperty("--mx", (e.clientX - r.left) + "px"); el.style.setProperty("--my", (e.clientY - r.top) + "px"); }, { passive: true }));
