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
    [["#nguyen-ly", "qt_zero"], ["#mo-phong", "qt_sim_view"], ["#bang-chung", "qt_proof_view"], ["#goi", "qt_price_view"]].forEach(([s, n]) => { const el = $(s); if (el) { el.dataset.ev = n; seen.observe(el); } });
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

  /* ---------- nền móng và tòa tháp: mặt cắt dựng theo bốn bước đọc ---------- */
  const fmS = $("#fmS");
  if (fmS) {
    const G = 420, R = (() => { let s = 7; return () => (s = s * 16807 % 2147483647) / 2147483647; })(), lit = [], dim = [];
    /* mỗi khối: giữa x, nửa rộng mặt trước, mặt bên, đáy, đỉnh */
    const T = [[282, 82, 54, G, 268], [282, 64, 44, 268, 150], [282, 46, 34, 150, 76], [282, 26, 20, 76, 44]];
    const body = T.map(([x, a, b, y0, y1]) => {
      const r = x + a, k = b * .32;
      for (let y = y0 - 10; y > y1 + 5; y -= 7.5) {
        for (let u = x - a + 5; u < r - 5; u += 6) (R() < .36 ? lit : dim).push(`M${u} ${y}h3.4v4h-3.4z`);
        for (let u = 4; u < b - 4; u += 5.5) { const d = -k * u / b; (R() < .2 ? lit : dim).push(`M${r + u} ${(y + d).toFixed(1)}l3 ${(-k * 3 / b).toFixed(1)}v4l-3 ${(k * 3 / b).toFixed(1)}z`); }
      }
      return `<path d="M${x - a} ${y0}V${y1}H${r}V${y0}z" fill="url(#fmA)"/><path d="M${r} ${y0}V${y1}l${b} ${-k}V${y0}z" fill="url(#fmB)"/><path d="M${x - a} ${y1}H${r}l${b} ${-k}H${x - a + b}z" fill="#5b4722"/><path d="M${x - a} ${y0}V${y1}H${r}M${r} ${y0}V${y1}l${b} ${-k}" class="e"/>`;
    }).join("");
    const pile = [0, 1, 2, 3, 4, 5, 6].map(i => { const x = 208 + i * 31, h = 700 - Math.abs(i - 3) * 22; return `<path d="M${x} 494h13V${h}l-6.5 13-6.5-13z" fill="url(#fmP)"/><path d="M${x} 494V${h}" class="e"/>`; }).join("");
    const strata = [[470, 9], [545, -11], [622, 8], [700, -7]].map(([y, d]) => `<path d="M0 ${y}C150 ${y + d} 300 ${y - d} 450 ${y + d / 2}S560 ${y} 600 ${y - d}" class="st"/>`).join("");
    fmS.innerHTML = `<defs><linearGradient id="fmA" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3a2f1c"/><stop offset="1" stop-color="#15120c"/></linearGradient><linearGradient id="fmB" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#1c1710"/><stop offset="1" stop-color="#0b0a08"/></linearGradient><linearGradient id="fmP" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#f0d48c"/><stop offset="1" stop-color="#6d5220"/></linearGradient><linearGradient id="fmE" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#1b150c"/><stop offset="1" stop-color="#080705"/></linearGradient><radialGradient id="fmH"><stop stop-color="#e9b44c" stop-opacity=".34"/><stop offset="1" stop-color="#e9b44c" stop-opacity="0"/></radialGradient><clipPath id="fmU"><rect x="0" y="${G}" width="600" height="0"/></clipPath><clipPath id="fmD"><rect x="0" y="${G}" width="600" height="0"/></clipPath></defs>` +
      `<ellipse cx="300" cy="250" rx="270" ry="250" fill="url(#fmH)" class="halo"/><rect y="${G}" width="600" height="${760 - G}" fill="url(#fmE)"/>${strata}<path d="M0 ${G}V352h46v-28h38v60h34v36zM600 ${G}V336h-40v-34h-44v70h-38v48z" fill="#12100b"/>` +
      `<g clip-path="url(#fmD)"><path d="M176 ${G}h262v40H176z" fill="#2b2213"/><path d="M190 460h234v34H190z" fill="url(#fmP)"/><path d="M176 ${G}v40h14v34M438 ${G}v40h-14v34" class="e"/>${pile}</g>` +
      `<g clip-path="url(#fmU)">${body}<path d="${dim.join("")}" fill="#e9b44c" opacity=".13"/><path d="${lit.join("")}" fill="#ffdf96"/><path d="M292 40V6" stroke="#f6d98a" stroke-width="2"/></g>` +
      `<path d="M0 ${G}H600" class="gl"/><text x="26" y="42">Phần ai cũng thấy</text><text x="26" y="738">Phần chỉ người xây mới biết</text>`;
    const up = fmS.querySelector("#fmU rect"), dn = fmS.querySelector("#fmD rect"), halo = fmS.querySelector(".halo"), pic = fmS.closest(".fm-pic"), li = [...document.querySelectorAll(".fm-st li")];
    const AIM = [[.42, 0], [1, 0], [1, .56], [1, 1]], now = [0, 0]; let aim = AIM[0], raf = 0;
    const put = () => { const h = G * now[1]; up.setAttribute("y", G - h); up.setAttribute("height", h); dn.setAttribute("height", (760 - G) * now[0]); halo.setAttribute("opacity", now[1].toFixed(2)); };
    const tick = () => { let go = false; aim.forEach((a, i) => { const d = a - now[i]; if (Math.abs(d) > .002) { now[i] += Math.sign(d) * Math.min(Math.abs(d), .004 + Math.abs(d) * .045); go = true; } else now[i] = a; }); put(); raf = go ? requestAnimationFrame(tick) : 0; };
    const stage = i => { if (pic.dataset.s === String(i) && raf) return; pic.dataset.s = i; li.forEach((e, k) => e.classList.toggle("on", k <= i)); aim = AIM[i]; if (!raf) raf = requestAnimationFrame(tick); };
    put();
    if (calm || !("IntersectionObserver" in window)) { now[0] = now[1] = 1; put(); li.forEach(e => e.classList.add("on")); }
    else if (matchMedia("(min-width:900px)").matches) {   /* máy tính: hình đứng yên, dựng theo bước đang đọc */
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) stage(li.indexOf(e.target)); }), { rootMargin: "-45% 0px -45% 0px" });
      li.forEach(e => io.observe(e));
    } else {   /* điện thoại: thấy hình là móng xuống trước, tháp lên sau */
      li.forEach(e => e.classList.add("on"));
      const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); aim = AIM[1]; if (!raf) raf = requestAnimationFrame(tick); setTimeout(() => { aim = AIM[3]; if (!raf) raf = requestAnimationFrame(tick); }, 1500); } }, { threshold: .35 });
      io.observe(pic);
    }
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
      $("#simK").innerHTML = kp([[sg(E, 3) + "R", "kỳ vọng mỗi lệnh", "gold"], [sg(E * N, 0) + "R", "kỳ vọng sau " + num(N) + " lệnh"], [p < 1 && loss > 0 ? num(p * win / ((1 - p) * loss), 2) : "∞", "hệ số lợi nhuận"], [num(win / loss, 2) + "×", "lãi so với lỗ trung bình"]]);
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
      $("#bento").innerHTML = kp([[sg(L.net) + " USD", "lãi ròng 2021–2026", "big"], [num(L.pf, 2), "hệ số lợi nhuận"], [num(L.n), "tổng số lệnh"], [num(L.avgW_usd / L.avgL_usd, 2) + "×", "lãi trung bình so với lỗ trung bình"], [sg(L.E_usd) + " USD", "kỳ vọng mỗi lệnh (" + sg(L.E, 3) + "R)"], [sg(L.avgW_usd) + " USD", "lãi trung bình"], ["−" + num(L.avgL_usd) + " USD", "lỗ trung bình"], ["−" + num(L.dd_equity) + " USD", "sụt giảm lớn nhất (equity)", "neg2"], [num(L.sharpe, 2), "Sharpe (năm)"], [num(L.rf, 2), "hệ số hồi phục"]]);
      chart(eq, L.curve, p => p[1], "#f6d98a", "rgba(233,180,76,.16)", "cộng dồn");
      const m = Object.fromEntries(L.months), max = Math.max(...L.months.map(x => Math.abs(x[1])));
      $("#heat").innerHTML = '<span></span>' + Array.from({ length: 12 }, (_, i) => `<span>T${i + 1}</span>`).join("") + Object.keys(L.years).map(y => `<span>${y}</span>` + Array.from({ length: 12 }, (_, i) => { const k = y + "." + String(i + 1).padStart(2, "0"), v = m[k]; return v === undefined ? "<i></i>" : `<button type="button" style="--a:${(.18 + .82 * Math.abs(v) / max).toFixed(2)}" class="${v < 0 ? "neg" : "pos"}" data-t="Tháng ${i + 1}/${y}: ${sg(v)} USD." aria-label="Tháng ${i + 1}/${y}: ${sg(v)} USD">${sg(v / 1000, 1)}k</button>`; }).join("")).join("");
      $("#yt").innerHTML = "<thead><tr><th>Năm</th><th>Lệnh</th><th>Trên vốn</th><th>Lãi ròng USD</th></tr></thead><tbody>" + Object.entries(L.years).map(([y, a]) => `<tr><td>${y}</td><td>${a.n}</td><td>${sg(a.net / 1000, 1)}%</td><td class="${a.net < 0 ? "neg" : "pos"}">${sg(a.net)}</td></tr>`).join("") + "</tbody>";
      $("#pt").innerHTML = "<thead><tr><th>Nhóm</th><th>Lệnh</th><th>Lãi ròng USD</th><th>Kỳ vọng</th></tr></thead><tbody>" + [["2021–2024", L.early], ["2025–2026", L.late], ["Lệnh mua", L.long], ["Lệnh bán", L.short]].map(([t, a]) => `<tr><td>${t}</td><td>${a.n}</td><td>${sg(a.net)}</td><td>${sg(a.E, 3)}R</td></tr>`).join("") + "</tbody>";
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

  const dock = $("#dock"); if (dock) addEventListener("scroll", () => { const atPrice = ["#goi", ".fin2"].some(k => { const g = document.querySelector(k), r = g && g.getBoundingClientRect(); return r && r.top < innerHeight && r.bottom > 0; }); document.body.classList.toggle("qt-price", !!atPrice); /* đang xem bảng giá thì ẩn thanh mua để không che nút */ dock.classList.toggle("show", !atPrice && scrollY > innerHeight && scrollY + innerHeight < document.body.scrollHeight - 420); }, { passive: true });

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
