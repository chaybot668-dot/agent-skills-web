/* WISTONE CAPITAL · Nhật ký giao dịch cá nhân.
   - Dữ liệu lưu trên trình duyệt (localStorage), tách theo tài khoản đăng nhập; chưa đăng nhập thì lưu ở khóa "khách".
   - Không có mô hình giao dịch dựng sẵn: người dùng tự đặt tên phương pháp / cặp giao dịch.
   - Mọi con số (R, đường vốn, tỷ lệ thắng, sụt giảm) tính ngay trên máy từ các lệnh đã nhập. */
(function () {
  "use strict";
  const AUTH = { url: "https://qgmobyxanpfoclgpfwvm.supabase.co", anonKey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" };
  const $ = s => document.querySelector(s);
  const vi = () => document.documentElement.lang !== "en";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const VI = {
    jn: "Nhật ký", newJ: "Nhật ký mới", del: "Xóa nhật ký", delSure: "Bấm lần nữa để xóa nhật ký này", set: "Thiết lập", name: "Tên nhật ký", cur: "Đơn vị tiền", start: "Vốn ban đầu", risk: "1R = % tài khoản", riskH: "Phần trăm vốn bạn chấp nhận mất ở mỗi lệnh (thua = -1R).", method: "Phương pháp của bạn", methodH: "Tự ghi: bạn dùng phương pháp nào, khung thời gian nào.", owner: "Người thực hiện", saveSet: "Lưu thiết lập",
    guest: "Bạn chưa đăng nhập: nhật ký đang lưu ở chế độ khách trên trình duyệt này. Đăng nhập để nhật ký gắn với tài khoản của bạn.", login: "Đăng nhập", signed: "Nhật ký của {n}",
    kTrades: "Số lệnh", kWin: "Tỷ lệ thắng", kR: "Tổng R", kEq: "Vốn hiện tại", kExp: "Kỳ vọng / lệnh", kPF: "Profit factor", kDD: "Sụt giảm tối đa", kStr: "Chuỗi thắng / thua dài nhất", kAvg: "R trung bình", kEqv: "Tương đương {p}% tài khoản", kTP: "TP", kSL: "SL", kBE: "BE", kNone: "Chưa có",
    add: "Thêm lệnh", edit: "Sửa lệnh", date: "Ngày", time: "Giờ", pair: "Cặp / mã", dir: "Hướng", buy: "Mua", sell: "Bán", setup: "Setup / lý do vào lệnh", setupH: "Tự đặt tên theo cách bạn giao dịch", rr: "R:R dự kiến", res: "Kết quả", r: "R thực nhận", rH: "Tự tính theo kết quả, có thể sửa (ví dụ chốt một phần).", ltf: "Ảnh khung nhỏ (liên kết)", htf: "Ảnh khung lớn (liên kết)", note: "Ghi chú / bài học", saveT: "Lưu lệnh", upd: "Cập nhật lệnh", cancel: "Hủy", errPair: "Hãy nhập cặp / mã giao dịch.", errDate: "Hãy chọn ngày.", errRR: "R:R phải là số lớn hơn 0.", errR: "R thực nhận phải là một số.",
    list: "Danh sách lệnh", empty: "Chưa có lệnh nào. Thêm lệnh đầu tiên ở khung bên trên.", all: "Tất cả", c_date: "Ngày", c_pair: "Cặp", c_dir: "Hướng", c_rr: "R:R", c_res: "KQ", c_r: "R", c_eq: "Vốn", c_setup: "Setup", c_act: "", e: "Sửa", x: "Xóa", xs: "Bấm lần nữa",
    curve: "Đường vốn", curveH: "Tính lãi kép: mỗi lệnh = vốn × {r}% × R.", byPair: "Theo cặp", bySetup: "Theo setup", byMonth: "Theo tháng", cN: "Lệnh", cWR: "Thắng", cR: "Tổng R", noSetup: "(chưa ghi)",
    bk: "Sao lưu", csv: "Tải CSV", json: "Tải sao lưu (JSON)", imp: "Nhập sao lưu", impOk: "Đã nhập {n} nhật ký.", impBad: "File sao lưu không hợp lệ.", saved: "Đã lưu.", needTrades: "Cần ít nhất 2 lệnh để vẽ đường vốn.", ltfL: "LTF", htfL: "HTF", defName: "Nhật ký của tôi", pairs: "Cặp thường dùng",
  };
  const EN = {
    jn: "Journal", newJ: "New journal", del: "Delete journal", delSure: "Click again to delete this journal", set: "Settings", name: "Journal name", cur: "Currency", start: "Starting balance", risk: "1R = % of account", riskH: "The share of capital you accept to lose per trade (a loss = -1R).", method: "Your method", methodH: "Write what you trade and on which timeframes.", owner: "Trader", saveSet: "Save settings",
    guest: "You are not signed in: the journal is saved in guest mode on this browser. Sign in to tie it to your account.", login: "Sign in", signed: "{n}'s journal",
    kTrades: "Trades", kWin: "Win rate", kR: "Total R", kEq: "Current balance", kExp: "Expectancy / trade", kPF: "Profit factor", kDD: "Max drawdown", kStr: "Longest win / loss streak", kAvg: "Average R", kEqv: "Equals {p}% of account", kTP: "TP", kSL: "SL", kBE: "BE", kNone: "None yet",
    add: "Add trade", edit: "Edit trade", date: "Date", time: "Time", pair: "Pair / symbol", dir: "Side", buy: "Buy", sell: "Sell", setup: "Setup / reason for entry", setupH: "Name it your own way", rr: "Planned R:R", res: "Result", r: "Realised R", rH: "Computed from the result; editable (for example a partial close).", ltf: "Lower-timeframe image (link)", htf: "Higher-timeframe image (link)", note: "Notes / lesson", saveT: "Save trade", upd: "Update trade", cancel: "Cancel", errPair: "Enter the pair / symbol.", errDate: "Pick a date.", errRR: "R:R must be a number above 0.", errR: "Realised R must be a number.",
    list: "Trades", empty: "No trades yet. Add your first one in the form above.", all: "All", c_date: "Date", c_pair: "Pair", c_dir: "Side", c_rr: "R:R", c_res: "Result", c_r: "R", c_eq: "Balance", c_setup: "Setup", c_act: "", e: "Edit", x: "Delete", xs: "Click again",
    curve: "Equity curve", curveH: "Compounded: each trade = balance × {r}% × R.", byPair: "By pair", bySetup: "By setup", byMonth: "By month", cN: "Trades", cWR: "Win", cR: "Total R", noSetup: "(not set)",
    bk: "Backup", csv: "Download CSV", json: "Download backup (JSON)", imp: "Import backup", impOk: "Imported {n} journal(s).", impBad: "Invalid backup file.", saved: "Saved.", needTrades: "At least 2 trades are needed to draw the curve.", ltfL: "LTF", htfL: "HTF", defName: "My journal", pairs: "Common pairs",
  };
  const T = (k, o) => { let s = (vi() ? VI : EN)[k]; if (s == null) s = k; return o ? s.replace(/\{(\w+)\}/g, (_, x) => o[x]) : s; };
  const DEF_PAIRS = ["XAU/USD", "XAG/USD", "EUR/USD", "GBP/USD", "AUD/USD", "USD/JPY", "BTC/USD", "ETH/USD", "NAS100"];
  const num = (v, d) => { const n = parseFloat(String(v).replace(",", ".")); return isFinite(n) ? n : d; };
  const fmt = (n, d) => (isFinite(n) ? (+n).toLocaleString(vi() ? "vi-VN" : "en-US", { maximumFractionDigits: d == null ? 2 : d }) : "0");
  const sR = n => (n > 0 ? "+" : "") + fmt(n, 2);
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const nowT = () => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
  const dShow = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? `${m[3]}/${m[2]}/${m[1]}` : esc(s || ""); };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const safeUrl = u => { u = String(u || "").trim(); return /^https?:\/\//i.test(u) ? u : ""; };

  let session = null, userId = "guest", S = null, editing = null, filter = "all", armedDel = null, armedJ = false, msg = "";
  const KEY = () => "wc_jn_" + userId;
  function blank(name) { return { id: uid(), name: name || T("defName"), cur: "USD", start: 200, risk: 5, method: "", owner: "", trades: [] }; }
  function load() {
    let d = null; try { d = JSON.parse(localStorage.getItem(KEY()) || "null"); } catch (e) { }
    if (!d && userId !== "guest") { try { d = JSON.parse(localStorage.getItem("wc_jn_guest") || "null"); } catch (e) { } }   /* đăng nhập lần đầu: nhận lại nhật ký đã ghi ở chế độ khách */
    if (!d || !Array.isArray(d.journals) || !d.journals.length) { const j = blank(); d = { v: 1, active: j.id, journals: [j] }; }
    if (!d.journals.some(j => j.id === d.active)) d.active = d.journals[0].id;
    S = d;
  }
  function save() { try { localStorage.setItem(KEY(), JSON.stringify(S)); } catch (e) { msg = "⚠ " + (e && e.message || ""); } }
  const cur = () => S.journals.find(j => j.id === S.active) || S.journals[0];
  const autoR = (res, rr) => (res === "TP" ? rr : res === "SL" ? -1 : 0);

  /* ---------- tính toán ---------- */
  function sortTrades(j) { return j.trades.slice().sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")) || a.n - b.n); }
  function calc(j) {
    const tr = sortTrades(j), risk = num(j.risk, 0) / 100; let bal = num(j.start, 0), peak = bal, dd = 0;
    const rows = tr.map(t => { bal += bal * risk * t.r; if (bal > peak) peak = bal; const d = peak > 0 ? (peak - bal) / peak : 0; if (d > dd) dd = d; return Object.assign({}, t, { eq: bal }); });
    const n = rows.length, tp = rows.filter(t => t.res === "TP").length, sl = rows.filter(t => t.res === "SL").length, be = n - tp - sl;
    const sum = rows.reduce((a, t) => a + t.r, 0), pos = rows.filter(t => t.r > 0).reduce((a, t) => a + t.r, 0), neg = -rows.filter(t => t.r < 0).reduce((a, t) => a + t.r, 0);
    let w = 0, l = 0, bw = 0, bl = 0; rows.forEach(t => { if (t.r > 0) { w++; l = 0; } else if (t.r < 0) { l++; w = 0; } else { w = 0; l = 0; } bw = Math.max(bw, w); bl = Math.max(bl, l); });
    return { rows, n, tp, sl, be, wr: tp + sl ? tp / (tp + sl) : 0, sum, avg: n ? sum / n : 0, pf: neg ? pos / neg : pos ? Infinity : 0, dd, bw, bl, bal, start: num(j.start, 0) };
  }
  function group(rows, keyf) {
    const m = new Map(); rows.forEach(t => { const k = keyf(t); if (!m.has(k)) m.set(k, []); m.get(k).push(t); });
    return [...m.entries()].map(([k, a]) => { const tp = a.filter(t => t.res === "TP").length, sl = a.filter(t => t.res === "SL").length; return { k, n: a.length, wr: tp + sl ? tp / (tp + sl) : null, r: a.reduce((s, t) => s + t.r, 0) }; });
  }

  /* ---------- vẽ ---------- */
  function curve(c, j) {
    if (c.rows.length < 2) return `<p class="jn-mute">${esc(T("needTrades"))}</p>`;
    const W = 720, H = 220, P = 28, pts = [c.start].concat(c.rows.map(t => t.eq)), mn = Math.min.apply(null, pts), mx = Math.max.apply(null, pts), rg = mx - mn || 1;
    const X = i => P + (i / (pts.length - 1)) * (W - 2 * P), Y = v => H - P - ((v - mn) / rg) * (H - 2 * P);
    const line = pts.map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join(" "), area = line + ` L${X(pts.length - 1).toFixed(1)} ${H - P} L${X(0).toFixed(1)} ${H - P} Z`;
    const base = Y(c.start).toFixed(1), up = pts[pts.length - 1] >= c.start;
    return `<svg class="jn-svg ${up ? "is-up" : "is-dn"}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(T("curve"))}"><defs><linearGradient id="jnG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9b44c" stop-opacity=".35"/><stop offset="1" stop-color="#e9b44c" stop-opacity="0"/></linearGradient></defs><line x1="${P}" x2="${W - P}" y1="${base}" y2="${base}" class="jn-base"/><path d="${area}" fill="url(#jnG)"/><path d="${line}" class="jn-line"/>${pts.map((v, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${pts.length > 40 ? 0 : 3.2}" class="jn-dot"/>`).join("")}<text x="${P}" y="14" class="jn-ax">${esc(fmt(mx, 0))}</text><text x="${P}" y="${H - 8}" class="jn-ax">${esc(fmt(mn, 0))}</text></svg>`;
  }
  function kpis(c, j) {
    const pf = c.pf === Infinity ? "∞" : fmt(c.pf, 2), risk = num(j.risk, 0), chg = c.start ? (c.bal / c.start - 1) * 100 : 0;
    const k = (l, v, s, cls) => `<div class="jn-k ${cls || ""}"><span>${esc(l)}</span><b>${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;
    return `<div class="jn-kpis">${k(T("kTrades"), fmt(c.n, 0), `${esc(T("kTP"))} ${c.tp} · ${esc(T("kSL"))} ${c.sl} · ${esc(T("kBE"))} ${c.be}`)}
      ${k(T("kWin"), c.n ? fmt(c.wr * 100, 1) + "%" : "–", "")}
      ${k(T("kR"), c.n ? sR(c.sum) + "R" : "–", c.n ? esc(T("kEqv", { p: fmt(c.sum * risk, 1) })) : "", c.sum > 0 ? "is-pos" : c.sum < 0 ? "is-neg" : "")}
      ${k(T("kEq"), fmt(c.bal, 2) + " " + esc(j.cur || ""), c.n ? (chg > 0 ? "+" : "") + fmt(chg, 1) + "%" : "", chg > 0 ? "is-pos" : chg < 0 ? "is-neg" : "")}
      ${k(T("kExp"), c.n ? sR(c.avg) + "R" : "–", "")}
      ${k(T("kPF"), c.n ? pf : "–", "")}
      ${k(T("kDD"), c.n ? fmt(c.dd * 100, 1) + "%" : "–", "")}
      ${k(T("kStr"), c.n ? `${c.bw} / ${c.bl}` : "–", "")}</div>`;
  }
  function tbl(title, arr) {
    if (!arr.length) return "";
    arr = arr.slice().sort((a, b) => b.n - a.n).slice(0, 12);
    return `<div class="jn-card"><h3>${esc(title)}</h3><div class="jn-tw"><table class="jn-t jn-t-s"><thead><tr><th></th><th>${esc(T("cN"))}</th><th>${esc(T("cWR"))}</th><th>${esc(T("cR"))}</th></tr></thead><tbody>${arr.map(a => `<tr><td>${esc(a.k)}</td><td>${a.n}</td><td>${a.wr == null ? "–" : fmt(a.wr * 100, 0) + "%"}</td><td class="${a.r > 0 ? "is-pos" : a.r < 0 ? "is-neg" : ""}">${sR(a.r)}R</td></tr>`).join("")}</tbody></table></div></div>`;
  }
  function form(j, c) {
    const e = editing ? j.trades.find(t => t.id === editing) : null, d = e || { date: today(), time: nowT(), pair: "", dir: "buy", setup: "", rr: 2, res: "TP", r: 2, ltf: "", htf: "", note: "" };
    const pairs = [...new Set(DEF_PAIRS.concat(j.trades.map(t => t.pair)))], setups = [...new Set(j.trades.map(t => t.setup).filter(Boolean))];
    return `<form class="jn-card jn-form" id="jnForm" novalidate><h3>${esc(e ? T("edit") : T("add"))}</h3>
      <div class="jn-g">
        <label>${esc(T("date"))}<input type="date" name="date" value="${esc(d.date)}" required></label>
        <label>${esc(T("time"))}<input type="time" name="time" value="${esc(d.time || "")}"></label>
        <label>${esc(T("pair"))}<input name="pair" list="jnPairs" maxlength="24" value="${esc(d.pair)}" autocomplete="off" required></label>
        <label>${esc(T("dir"))}<select name="dir"><option value="buy"${d.dir === "buy" ? " selected" : ""}>${esc(T("buy"))}</option><option value="sell"${d.dir === "sell" ? " selected" : ""}>${esc(T("sell"))}</option></select></label>
        <label>${esc(T("rr"))}<input name="rr" inputmode="decimal" value="${esc(d.rr)}"></label>
        <label>${esc(T("res"))}<select name="res"><option value="TP"${d.res === "TP" ? " selected" : ""}>TP</option><option value="SL"${d.res === "SL" ? " selected" : ""}>SL</option><option value="BE"${d.res === "BE" ? " selected" : ""}>BE</option></select></label>
        <label>${esc(T("r"))}<input name="r" inputmode="decimal" value="${esc(d.r)}"><small>${esc(T("rH"))}</small></label>
        <label class="jn-w2">${esc(T("setup"))}<input name="setup" list="jnSetups" maxlength="60" value="${esc(d.setup)}" autocomplete="off"><small>${esc(T("setupH"))}</small></label>
        <label>${esc(T("ltf"))}<input name="ltf" type="url" inputmode="url" maxlength="300" value="${esc(d.ltf)}" placeholder="https://"></label>
        <label>${esc(T("htf"))}<input name="htf" type="url" inputmode="url" maxlength="300" value="${esc(d.htf)}" placeholder="https://"></label>
        <label class="jn-w4">${esc(T("note"))}<textarea name="note" rows="2" maxlength="500">${esc(d.note)}</textarea></label>
      </div>
      <datalist id="jnPairs">${pairs.map(p => `<option value="${esc(p)}">`).join("")}</datalist><datalist id="jnSetups">${setups.map(p => `<option value="${esc(p)}">`).join("")}</datalist>
      <p class="jn-err" id="jnErr" role="alert" hidden></p>
      <div class="jn-act"><button type="submit" class="jn-btn jn-gold">${esc(e ? T("upd") : T("saveT"))}</button>${e ? `<button type="button" class="jn-btn" data-a="cancel">${esc(T("cancel"))}</button>` : ""}</div></form>`;
  }
  function list(j, c) {
    const pairs = [...new Set(c.rows.map(t => t.pair))];
    const rows = c.rows.filter(t => filter === "all" || t.pair === filter).slice().reverse();
    const body = rows.length ? rows.map(t => `<tr><td>${dShow(t.date)}<small>${esc(t.time || "")}</small></td><td><b>${esc(t.pair)}</b>${t.setup ? `<small>${esc(t.setup)}</small>` : ""}</td><td><i class="jn-dir is-${t.dir}">${esc(T(t.dir))}</i></td><td>1:${fmt(t.rr, 2)}</td><td><i class="jn-res is-${t.res}">${t.res}</i></td><td class="${t.r > 0 ? "is-pos" : t.r < 0 ? "is-neg" : ""}">${sR(t.r)}</td><td>${fmt(t.eq, 2)}</td><td class="jn-ops">${safeUrl(t.ltf) ? `<a href="${esc(safeUrl(t.ltf))}" target="_blank" rel="noopener noreferrer">${esc(T("ltfL"))}</a>` : ""}${safeUrl(t.htf) ? `<a href="${esc(safeUrl(t.htf))}" target="_blank" rel="noopener noreferrer">${esc(T("htfL"))}</a>` : ""}<button type="button" data-a="edit" data-id="${esc(t.id)}">${esc(T("e"))}</button><button type="button" data-a="del" data-id="${esc(t.id)}" class="${armedDel === t.id ? "is-armed" : ""}">${esc(armedDel === t.id ? T("xs") : T("x"))}</button></td></tr>${t.note ? `<tr class="jn-nr"><td></td><td colspan="7">${esc(t.note)}</td></tr>` : ""}`).join("") : `<tr><td colspan="8" class="jn-mute">${esc(T("empty"))}</td></tr>`;
    return `<div class="jn-card"><div class="jn-lh"><h3>${esc(T("list"))}</h3>${pairs.length > 1 ? `<select id="jnFilter"><option value="all">${esc(T("all"))}</option>${pairs.map(p => `<option${p === filter ? " selected" : ""}>${esc(p)}</option>`).join("")}</select>` : ""}</div>
      <div class="jn-tw"><table class="jn-t"><thead><tr><th>${esc(T("c_date"))}</th><th>${esc(T("c_pair"))}</th><th>${esc(T("c_dir"))}</th><th>${esc(T("c_rr"))}</th><th>${esc(T("c_res"))}</th><th>${esc(T("c_r"))}</th><th>${esc(T("c_eq"))}</th><th></th></tr></thead><tbody>${body}</tbody></table></div></div>`;
  }
  function settings(j) {
    const f = (k, l, v, extra) => `<label>${esc(T(l))}<input name="${k}" value="${esc(v)}" ${extra || ""}>${extra && /data-h/.test(extra) ? "" : ""}</label>`;
    return `<details class="jn-card jn-set"><summary>${esc(T("set"))}</summary><form id="jnSet" novalidate><div class="jn-g">
      <label>${esc(T("name"))}<input name="name" maxlength="40" value="${esc(j.name)}"></label>
      <label>${esc(T("cur"))}<input name="cur" maxlength="8" value="${esc(j.cur)}"></label>
      <label>${esc(T("start"))}<input name="start" inputmode="decimal" value="${esc(j.start)}"></label>
      <label>${esc(T("risk"))}<input name="risk" inputmode="decimal" value="${esc(j.risk)}"><small>${esc(T("riskH"))}</small></label>
      <label class="jn-w2">${esc(T("method"))}<input name="method" maxlength="80" value="${esc(j.method)}"><small>${esc(T("methodH"))}</small></label>
      <label>${esc(T("owner"))}<input name="owner" maxlength="40" value="${esc(j.owner)}"></label></div>
      <div class="jn-act"><button type="submit" class="jn-btn jn-gold">${esc(T("saveSet"))}</button>
      <button type="button" class="jn-btn jn-danger${armedJ ? " is-armed" : ""}" data-a="delJ">${esc(armedJ ? T("delSure") : T("del"))}</button></div></form></details>`;
  }
  function render() {
    const app = $("#jnApp"); if (!app) return;
    if (!S) load();
    const j = cur(), c = calc(j);
    const who = session ? esc(T("signed", { n: (session.user.user_metadata && (session.user.user_metadata.full_name || session.user.user_metadata.name)) || (session.user.email || "").split("@")[0] })) : "";
    const byMonth = group(c.rows, t => (t.date || "").slice(0, 7)).sort((a, b) => b.k.localeCompare(a.k));
    app.innerHTML = `${session ? `<p class="jn-who">${who}</p>` : `<p class="jn-guest">${esc(T("guest"))} <a href="account.html">${esc(T("login"))}</a></p>`}
      <div class="jn-bar"><div class="jn-tabs" role="tablist">${S.journals.map(x => `<button type="button" role="tab" aria-selected="${x.id === j.id}" class="${x.id === j.id ? "is-on" : ""}" data-a="pick" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join("")}<button type="button" class="jn-plus" data-a="newJ">＋ ${esc(T("newJ"))}</button></div>
        <p class="jn-meta">${j.method ? esc(j.method) + " · " : ""}${j.owner ? esc(j.owner) + " · " : ""}${esc(T("start"))}: ${fmt(num(j.start, 0), 2)} ${esc(j.cur)} · 1R = ${fmt(num(j.risk, 0), 2)}%</p></div>
      ${kpis(c, j)}
      <div class="jn-two"><div class="jn-card"><h3>${esc(T("curve"))}</h3><p class="jn-mute">${esc(T("curveH", { r: fmt(num(j.risk, 0), 2) }))}</p>${curve(c, j)}</div>
        <div class="jn-stack">${tbl(T("byPair"), group(c.rows, t => t.pair))}${tbl(T("bySetup"), group(c.rows, t => t.setup || T("noSetup")))}</div></div>
      ${form(j, c)}${list(j, c)}${tbl(T("byMonth"), byMonth)}${settings(j)}
      <div class="jn-card jn-bk"><h3>${esc(T("bk"))}</h3><div class="jn-act"><button type="button" class="jn-btn" data-a="csv">${esc(T("csv"))}</button><button type="button" class="jn-btn" data-a="json">${esc(T("json"))}</button><label class="jn-btn">${esc(T("imp"))}<input type="file" id="jnImp" accept="application/json,.json" hidden></label></div><p class="jn-ok" id="jnMsg" role="status"${msg ? "" : " hidden"}>${esc(msg)}</p></div>`;
  }

  /* ---------- hành động ---------- */
  function dl(name, text, type) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function csv(j) {
    const c = calc(j), q = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"';
    const head = ["date", "time", "pair", "side", "setup", "rr", "result", "r", "balance", "ltf", "htf", "note"];
    return "﻿" + [head.join(",")].concat(c.rows.map(t => [t.date, t.time, t.pair, t.dir, t.setup, t.rr, t.res, t.r, t.eq.toFixed(2), t.ltf, t.htf, t.note].map(q).join(","))).join("\r\n");
  }
  function cleanTrade(t, i) {
    if (!t || typeof t !== "object") return null;
    const res = ["TP", "SL", "BE"].includes(t.res) ? t.res : "BE", rr = Math.max(0.01, num(t.rr, 1)), r = num(t.r, autoR(res, rr));
    return { id: String(t.id || uid()), n: i, date: /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : today(), time: /^\d{2}:\d{2}$/.test(t.time) ? t.time : "", pair: String(t.pair || "?").slice(0, 24), dir: t.dir === "sell" ? "sell" : "buy", setup: String(t.setup || "").slice(0, 60), rr, res, r, ltf: String(t.ltf || "").slice(0, 300), htf: String(t.htf || "").slice(0, 300), note: String(t.note || "").slice(0, 500) };
  }
  function onSubmit(e) {
    const f = e.target;
    if (f.id === "jnForm") {
      e.preventDefault(); const j = cur(), v = Object.fromEntries(new FormData(f)), err = $("#jnErr"), bad = k => { err.textContent = T(k); err.hidden = false; };
      if (!v.pair.trim()) return bad("errPair"); if (!v.date) return bad("errDate");
      const rr = num(v.rr, NaN); if (!(rr > 0)) return bad("errRR");
      const r = String(v.r).trim() === "" ? autoR(v.res, rr) : num(v.r, NaN); if (!isFinite(r)) return bad("errR");
      const t = { id: editing || uid(), n: j.trades.length, date: v.date, time: v.time || "", pair: v.pair.trim().slice(0, 24), dir: v.dir, setup: v.setup.trim().slice(0, 60), rr, res: v.res, r, ltf: v.ltf.trim(), htf: v.htf.trim(), note: v.note.trim() };
      if (editing) { const i = j.trades.findIndex(x => x.id === editing); if (i >= 0) { t.n = j.trades[i].n; j.trades[i] = t; } } else j.trades.push(t);
      editing = null; msg = ""; save(); render(); return;
    }
    if (f.id === "jnSet") {
      e.preventDefault(); const j = cur(), v = Object.fromEntries(new FormData(f));
      j.name = (v.name || "").trim().slice(0, 40) || T("defName"); j.cur = (v.cur || "").trim().slice(0, 8) || "USD"; j.start = Math.max(0, num(v.start, 0)); j.risk = Math.min(100, Math.max(0, num(v.risk, 0)));
      j.method = (v.method || "").trim(); j.owner = (v.owner || "").trim(); msg = T("saved"); save(); render();
    }
  }
  function onChange(e) {
    const f = e.target.closest("#jnForm"), n = e.target.name;
    if (f && (n === "res" || n === "rr")) { const rr = num(f.rr.value, 0); if (rr > 0 || f.res.value !== "TP") f.r.value = autoR(f.res.value, rr); }
    if (e.target.id === "jnFilter") { filter = e.target.value; render(); }
    if (e.target.id === "jnImp") {
      const file = e.target.files && e.target.files[0]; if (!file) return;
      const rd = new FileReader(); rd.onload = () => {
        try {
          const d = JSON.parse(rd.result), js = (d && d.journals) || (d && d.trades ? [d] : null); if (!Array.isArray(js)) throw 0;
          js.forEach(x => { const j = Object.assign(blank(String(x.name || "").slice(0, 40) || undefined), { cur: String(x.cur || "USD").slice(0, 8), start: Math.max(0, num(x.start, 200)), risk: Math.min(100, Math.max(0, num(x.risk, 5))), method: String(x.method || "").slice(0, 80), owner: String(x.owner || "").slice(0, 40) }); j.trades = (x.trades || []).map(cleanTrade).filter(Boolean); S.journals.push(j); S.active = j.id; });
          msg = T("impOk", { n: js.length }); save();
        } catch (er) { msg = T("impBad"); }
        render();
      }; rd.readAsText(file);
    }
  }
  function onClick(e) {
    const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a, j = cur();
    if (a !== "del") armedDel = null; if (a !== "delJ") armedJ = false;
    if (a === "pick") { S.active = b.dataset.id; editing = null; filter = "all"; save(); render(); }
    else if (a === "newJ") { const x = blank(T("defName") + " " + (S.journals.length + 1)); S.journals.push(x); S.active = x.id; editing = null; save(); render(); }
    else if (a === "edit") { editing = b.dataset.id; render(); const f = $("#jnForm"); if (f) f.scrollIntoView({ block: "center", behavior: "smooth" }); }
    else if (a === "cancel") { editing = null; render(); }
    else if (a === "del") { if (armedDel !== b.dataset.id) { armedDel = b.dataset.id; render(); } else { j.trades = j.trades.filter(t => t.id !== armedDel); armedDel = null; if (editing && !j.trades.some(t => t.id === editing)) editing = null; save(); render(); } }
    else if (a === "delJ") { if (!armedJ) { armedJ = true; render(); const d = $(".jn-set"); if (d) d.open = true; } else { armedJ = false; S.journals = S.journals.filter(x => x.id !== j.id); if (!S.journals.length) S.journals.push(blank()); S.active = S.journals[0].id; save(); render(); } }
    else if (a === "csv") dl("nhat-ky-" + (j.name || "wistone").replace(/[^\w\-]+/g, "_") + ".csv", csv(j), "text/csv;charset=utf-8");
    else if (a === "json") dl("wistone-nhat-ky-" + today() + ".json", JSON.stringify({ app: "wistone-journal", v: 1, journals: S.journals }, null, 1), "application/json");
  }
  function boot() {
    const app = $("#jnApp"); if (!app) return;
    app.addEventListener("submit", onSubmit); app.addEventListener("change", onChange); app.addEventListener("click", onClick);
    new MutationObserver(() => render()).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    load(); render();
    const sb = window.supabase ? window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) }) : null;
    if (!sb) return;
    sb.auth.getSession().then(r => { session = r && r.data && r.data.session; if (session && session.user) { userId = session.user.id; load(); } render(); }).catch(() => { });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
