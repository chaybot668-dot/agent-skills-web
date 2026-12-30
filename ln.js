/* Khối lợi nhuận (#loi-nhuan): hai bộ số (tài khoản cá nhân MT5, tài khoản quỹ), ba hệ, ba mức. Số đọc từ data/loi-nhuan.json. */
(() => {
  "use strict";
  const root = document.getElementById("kq");
  if (!root) return;
  const st = { acc: "mt5", sys: "both", lv: "3" };
  let data = null, hit = null;
  const en = () => document.documentElement.lang === "en";
  const T = (vi, e) => (en() ? e : vi);
  const loc = () => T("vi-VN", "en-US");
  const num = (x, d = 0) => Math.abs(x).toLocaleString(loc(), { minimumFractionDigits: d, maximumFractionDigits: d });
  const money = x => (x > 0 ? "+" : x < 0 ? "−" : "") + num(x);
  const pc = x => num(x, 1) + "%";
  const day = s => { const [y, m, d] = s.split("-"); return d ? `${d}/${m}/${y}` : `${m}/${y}`; };
  const at = a => `${money(a[0])} USD · ${a[1].length === 4 ? a[1] : day(a[1])}`;
  const streak = a => `${a[0]} ${T("lệnh", "trades")} (${money(a[1])} USD)`;
  const LV = () => [["1", T("Bền vững", "Steady")], ["2", T("Cân bằng", "Balanced")], ["3", T("Tăng trưởng", "Growth")]];
  const RISK = { 1: 0.25, 2: 0.4, 3: 0.5 };
  const SYS = () => [["both", T("Cả hai", "Both")], ["cap", "NASDAQ"], ["gold", "GOLD"]];
  const ACC = () => [["mt5", T("Tài khoản cá nhân", "Personal account")], ["quy", T("Tài khoản quỹ", "Prop-firm account")]];
  const sw = (key, list, label) => `<div class="kq-sw" role="group" aria-label="${label}">` + list.map(([v, n]) => `<button type="button" data-${key}="${v}" aria-pressed="${st[key] === v}">${n}</button>`).join("") + "</div>";
  const dl = rows => "<dl>" + rows.filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("") + "</dl>";

  function chart(box, m, cap) {
    const W = Math.max(280, box.clientWidth), wide = W > 640, H1 = wide ? 250 : 190, H2 = wide ? 96 : 80, gap = 30, L = 40, R = 8, H = H1 + gap + H2 + 22;
    const t = p => Date.parse(p[0]), t0 = Date.parse("2020-01-01"), t1 = Date.parse("2026-12-31");
    const X = v => L + (W - L - R) * (v - t0) / (t1 - t0);
    const top = Math.max(...m.curve.map(p => p[1]), 1), low = Math.min(...m.curve.map(p => p[1]), 0), floor = Math.min(...m.curve.map(p => p[2]), -1);
    const step = [2000, 5000, 10000, 20000, 50000].find(s => (top - low) / s <= 5) || 50000;
    const hi = Math.ceil(top / step) * step, lo = Math.min(0, low * 1.3);
    const Y = v => 8 + (H1 - 8) * (hi - v) / (hi - lo), Y2 = v => H1 + gap + H2 * v / floor;
    const line = f => m.curve.map((p, i) => (i ? "L" : "M") + X(t(p)).toFixed(1) + " " + f(p).toFixed(1)).join("");
    const k = v => (v ? num(v / 1000) + "k" : "0");
    let g = "";
    for (let v = Math.ceil(lo / step) * step || 0; v <= hi; v += step) g += `<path class="g${v === 0 ? " z" : ""}" d="M${L} ${Y(v)}H${W - R}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v < 0 ? "−" : ""}${k(v)}</text>`;
    for (let y = 2020; y <= 2026; y++) g += `<text x="${X(Date.parse(y + "-07-01"))}" y="${H - 6}" text-anchor="middle">${wide ? y : "’" + String(y).slice(2)}</text>`;
    const a = X(Date.parse(m.dd_from)), b = X(Date.parse(m.dd_to));
    g += `<rect class="band" x="${a}" y="8" width="${Math.max(2, b - a)}" height="${H1 - 8}"/><rect class="band" x="${a}" y="${H1 + gap}" width="${Math.max(2, b - a)}" height="${H2}"/>`;
    g += `<path class="area" d="${line(p => Y(p[1]))}L${X(t(m.curve[m.curve.length - 1]))} ${Y(0)}L${X(t(m.curve[0]))} ${Y(0)}Z"/><path class="eq" d="${line(p => Y(p[1]))}"/>`;
    g += `<text class="cap" x="${L}" y="${H1 + gap - 10}">${T("Đang thấp hơn đỉnh bao nhiêu (USD)", "Distance below the previous high (USD)")}</text>`;
    g += `<path class="dd" d="M${X(t(m.curve[0]))} ${Y2(0)}${line(p => Y2(p[2])).replace("M", "L")}L${X(t(m.curve[m.curve.length - 1]))} ${Y2(0)}Z"/><path class="g z" d="M${L} ${Y2(0)}H${W - R}"/>`;
    g += `<text x="${L - 6}" y="${Y2(0) + 4}" text-anchor="end">0</text><text class="neg" x="${L - 6}" y="${Y2(floor) + 2}" text-anchor="end">−${num(floor / 1000, 1)}k</text>`;
    g += `<path class="cur" d="" />`;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${T("Lãi cộng dồn và mức sụt giảm 2020–2026", "Cumulative profit and drawdown 2020–2026")}">${g}</svg>`;
    const svg = box.firstChild, cur = svg.querySelector(".cur"), out = root.querySelector(".kq-read");
    const idle = out.textContent;
    hit = e => {
      const r = svg.getBoundingClientRect(), v = t0 + (t1 - t0) * ((e.clientX - r.left) * W / r.width - L) / (W - L - R);
      let p = m.curve[0]; for (const q of m.curve) { if (t(q) > v) break; p = q; }
      cur.setAttribute("d", `M${X(t(p))} 8V${H1 + gap + H2}`);
      out.textContent = `${day(p[0])}: ${T("lãi cộng dồn", "total profit")} ${money(p[1])} USD (${money(Math.round(p[1] / cap * 1000) / 10 || 0) === "0" ? "0" : (p[1] < 0 ? "−" : "+") + pc(p[1] / cap * 100)}), ${T("dưới đỉnh", "below the high")} ${num(p[2])} USD.`;
    };
    svg.addEventListener("pointermove", hit); svg.addEventListener("pointerdown", hit);
    svg.addEventListener("pointerleave", () => { cur.setAttribute("d", ""); out.textContent = idle; });
  }

  function paint() {
    if (!data) return;
    const m = data[st.acc][st.lv][st.sys], cap = st.sys === "both" ? 200000 : 100000, mt5 = st.acc === "mt5";
    const sysName = st.sys === "both" ? T("NASDAQ và GOLD chạy song song, hai tài khoản", "NASDAQ and GOLD side by side, two accounts") : st.sys === "cap" ? "Quant Trading — NASDAQ" : "Quant Trading — GOLD";
    const max = Math.max(...Object.values(m.years).map(Math.abs));
    const years = Object.entries(m.years).map(([y, v]) => `<li><span class="y">${y}</span><span class="bar"><i class="${v < 0 ? "neg" : ""}" style="width:${(Math.abs(v) / max * 100).toFixed(1)}%"></i></span><b class="${v < 0 ? "neg" : ""}">${money(v)}</b>${m.year_dd ? `<em>−${num(m.year_dd[y])}</em>` : ""}</li>`).join("");
    const all = LV().map(([k]) => data[st.acc][k][st.sys]);
    const row = (name, f) => `<tr><th scope="row">${name}</th>${all.map((x, i) => `<td${String(i + 1) === st.lv ? ' class="on"' : ""}>${f(x, i)}</td>`).join("")}</tr>`;
    const two = (a, b) => `<span>${a}</span><small>${b}</small>`;
    const table = [
      row(T("Rủi ro mỗi lệnh", "Risk per trade"), (x, i) => num(RISK[i + 1], 2) + "%"),
      row(T("Lợi nhuận (USD)", "Profit (USD)"), x => money(x.net)),
      row(T("Lợi nhuận 7 năm", "7-year return"), x => "+" + pc(x.pct)),
      row(T("Trung bình mỗi năm", "Average per year"), x => pc(x.avg_year)),
      row(T("Sụt giảm lớn nhất", "Largest drawdown"), x => two(pc(x.dd_pct), num(x.dd) + " USD")),
      row(T("Thời gian sụt giảm lớn nhất", "When it happened"), x => two(day(x.dd_from), day(x.dd_to))),
      mt5 && st.sys !== "both" ? row(T("Sụt giảm tính cả lệnh đang mở", "Drawdown incl. open trades"), x => pc(x.dd_open)) : "",
      row(T("Lâu nhất chưa lập đỉnh mới", "Longest without a new high"), x => x.gap + " " + T("ngày", "days")),
      row(T("Chuỗi thua dài nhất", "Longest losing streak"), x => two(x.ls[0] + " " + T("lệnh", "trades"), money(x.ls[1]) + " USD")),
      row(T("Chuỗi thắng dài nhất", "Longest winning streak"), x => two(x.ws[0] + " " + T("lệnh", "trades"), money(x.ws[1]) + " USD")),
      row(T("Ngày tệ nhất", "Worst day"), x => two(money(x.worst_day[0]), day(x.worst_day[1]))),
      m.best_day ? row(T("Ngày đẹp nhất", "Best day"), x => two(money(x.best_day[0]), day(x.best_day[1]))) : "",
      row(T("Tháng tệ nhất", "Worst month"), x => two(money(x.worst_month[0]), day(x.worst_month[1]))),
      row(T("Tháng tốt nhất", "Best month"), x => two(money(x.best_month[0]), day(x.best_month[1]))),
      row(T("Năm kém nhất", "Worst year"), x => two(money(x.worst_year[0]), x.worst_year[1])),
      row(T("Năm tốt nhất", "Best year"), x => two(money(x.best_year[0]), x.best_year[1])),
      row(T("Số lệnh", "Trades"), x => num(x.n)),
      row(T("Tỷ lệ lệnh thắng", "Win rate"), x => pc(x.win)),
      row(T("Hệ số lợi nhuận", "Profit factor"), x => num(x.pf, 2)),
    ].join("");
    const src = mt5
      ? T("Tài khoản cá nhân: MetaTrader 5 Strategy Tester trên máy chủ demo Exness, đã tính spread, phí và swap máy chủ đó áp, khớp trễ 200 ms, không lãi kép. Sụt giảm, ngày tệ nhất và chuỗi thua tính theo lệnh đã đóng; khi lệnh còn mở có thể sâu hơn.",
          "Personal account: MetaTrader 5 Strategy Tester on an Exness demo server, with its spread, fees and swap applied, 200 ms execution delay, no compounding. Drawdown, worst day and losing streak are measured on closed trades; open trades can go deeper.")
        + (st.sys === "gold" ? "" : " " + T("NASDAQ: 122 lệnh (2021–2024) đóng sau giờ nghỉ, có lệnh qua cuối tuần, vì dữ liệu hồi đó dừng sớm.", "NASDAQ: 122 trades (2021–2024) closed after the session break, some over a weekend, because the data then stopped early."))
      : T("Tài khoản quỹ (cần gói quỹ): tính từ danh sách lệnh theo phí The5ers, chế độ cầm tài khoản quỹ, không lãi kép, giảm cỡ lệnh khi đang sụt giảm, đã trừ spread và hoa hồng, chưa tính trượt giá. Chưa trừ phí thi quỹ và phần quỹ chia. Sụt giảm tính theo lệnh đã đóng. GOLD lỗ trong năm 2022.",
          "Prop-firm account (needs the fund licence): computed from the trade list with The5ers costs, funded-account mode, no compounding, smaller size during drawdowns, spread and commission deducted, slippage not included. Challenge fee and profit split not deducted. Drawdown is on closed trades. GOLD lost money in 2022.");
    root.innerHTML =
      `<p class="eyebrow">${T("Kết quả 01/2020 – 12/2026", "Results 01/2020 – 12/2026")}</p><h2>${T("Lãi bao nhiêu, <span>và đã từng giảm bao nhiêu.</span>", "What it made, <span>and how far it fell on the way.</span>")}</h2>` +
      `<p class="kq-must">${T("Mô phỏng trên dữ liệu quá khứ, không phải tài khoản thật. Kết quả quá khứ không bảo đảm tương lai.", "Backtest on historical data, not a live account. Past results do not guarantee future results.")}</p>` +
      `<div class="kq-ctl">${sw("acc", ACC(), T("Loại tài khoản", "Account type"))}${sw("sys", SYS(), T("Hệ thống", "System"))}${sw("lv", LV(), T("Mức rủi ro", "Risk level"))}</div>` +
      `<p class="kq-sub">${sysName} · ${T("vốn", "capital")} ${num(cap)} USD${mt5 ? "" : " · " + T("dùng trên tài khoản quỹ cần ", "prop-firm use needs the ") + `<a href="#goi-quy">${T("gói quỹ", "fund licence")}</a>`}</p>` +
      `<div class="kq-two"><article class="kq-card up"><h3>${T("Lợi nhuận", "Profit")}</h3><p class="big">${money(m.net)} <small>USD</small></p><p class="of">+${pc(m.pct)} ${T("trong 7 năm, trung bình", "in 7 years, average")} ${pc(m.avg_year)} ${T("mỗi năm", "a year")}</p>` +
      dl([[T("Năm tốt nhất", "Best year"), at(m.best_year)], [T("Tháng tốt nhất", "Best month"), at(m.best_month)], m.best_day && [T("Ngày đẹp nhất", "Best day"), at(m.best_day)], [T("Chuỗi thắng dài nhất", "Longest winning streak"), streak(m.ws)]]) + `</article>` +
      `<article class="kq-card down"><h3>${T("Sụt giảm", "Drawdown")}</h3><p class="big">−${num(m.dd)} <small>USD</small></p><p class="of">${pc(m.dd_pct)} ${T("vốn, từ", "of capital, from")} ${day(m.dd_from)} ${T("đến", "to")} ${day(m.dd_to)}</p>` +
      dl([[T("Chuỗi thua dài nhất", "Longest losing streak"), streak(m.ls)], [T("Ngày tệ nhất", "Worst day"), at(m.worst_day)], [T("Tháng tệ nhất", "Worst month"), at(m.worst_month)], [T("Lâu nhất chưa lập đỉnh mới", "Longest without a new high"), m.gap + " " + T("ngày", "days")]]) + `</article></div>` +
      `<figure class="kq-fig"><figcaption>${T("Đường lãi và đường sụt giảm, cùng một trục thời gian", "Profit and drawdown on the same timeline")}<span><i></i>${T("vùng mờ: đợt sụt lớn nhất", "shaded: the largest drawdown")}</span></figcaption><div class="kq-ch"></div><p class="kq-read" aria-live="polite">${T("Chạm vào biểu đồ để xem từng thời điểm.", "Touch the chart to read any point.")}</p></figure>` +
      `<figure class="kq-fig"><figcaption>${T("Từng năm (USD)", "Year by year (USD)")}${m.year_dd ? `<span>${T("cột đỏ: sụt sâu nhất trong năm", "red figure: deepest fall within the year")}</span>` : ""}</figcaption><ol class="kq-yr${m.year_dd ? " has-dd" : ""}">${years}</ol></figure>` +
      `<details class="kq-all"${root.clientWidth > 640 ? " open" : ""}><summary>${T("So cả ba mức", "Compare all three levels")}</summary><div class="kq-tw"><table><thead><tr><th scope="col">${T("Chỉ số", "Metric")}</th>${LV().map(([k, n]) => `<th scope="col"${k === st.lv ? ' class="on"' : ""}>${n}</th>`).join("")}</tr></thead><tbody>${table}</tbody></table></div></details>` +
      `<p class="cta"><a class="btn main" href="#goi">${T("Sở hữu NASDAQ", "Get NASDAQ")}</a><a class="btn" href="#goi-gold">${T("Sở hữu GOLD", "Get GOLD")}</a></p><p class="kq-foot">${src} ${T("Phần trăm sụt giảm tính trên vốn ban đầu. Chưa trừ giá mua hệ thống.", "Drawdown percentages are on starting capital. The system's price is not deducted.")}</p>`;
    chart(root.querySelector(".kq-ch"), m, cap);
  }

  root.addEventListener("click", e => {
    const b = e.target.closest(".kq-sw button"); if (!b) return;
    const [k, v] = Object.entries(b.dataset)[0]; if (st[k] === v) return;
    st[k] = v; const open = root.querySelector(".kq-all").open; paint(); root.querySelector(".kq-all").open = open;
    root.querySelector(`[data-${k}="${v}"]`).focus({ preventScroll: true });
  });
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  let w = 0, timer = 0;
  addEventListener("resize", () => { clearTimeout(timer); timer = setTimeout(() => { if (root.clientWidth !== w) { w = root.clientWidth; paint(); } }, 150); });
  fetch("data/loi-nhuan.json?v=20261231c").then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => { data = d; w = root.clientWidth; paint(); if (location.hash === "#loi-nhuan") root.scrollIntoView(); })
    .catch(() => { root.querySelector(".kq-wait").textContent = T("Chưa tải được số liệu. Tải lại trang để thử lại.", "Could not load the figures. Please reload the page."); });
})();
