/* Lịch kinh tế trong khu Supreme (learn.html#t=cal).
   Dữ liệu: bản xuất tuần của Forex Factory qua hàm máy chủ `lich-kinh-te` (Forex Factory không cho trình duyệt đọc trực tiếp).
   Bộ lọc riêng của mỗi người: lưu trên máy (localStorage); đã đăng nhập thì đồng bộ theo tài khoản (user_metadata.cal_prefs). */
(function () {
  "use strict";
  const FN = "https://qgmobyxanpfoclgpfwvm.supabase.co/functions/v1/lich-kinh-te";
  const LEVELS = ["High", "Medium", "Low", "Holiday"];
  const TZ = "Asia/Ho_Chi_Minh";
  // Nguồn chỉ có tin của 9 đồng tiền này; tin chung (country "All") luôn hiện.
  const CURS = ["USD", "EUR", "GBP", "JPY", "CHF", "AUD", "NZD", "CAD", "CNY"];
  const PAIRS = ["EUR/USD", "GBP/USD", "USD/JPY", "USD/CHF", "AUD/USD", "NZD/USD", "USD/CAD", "EUR/GBP", "EUR/JPY", "GBP/JPY", "XAU/USD"];
  const pairCurs = p => p.split("/").filter(c => CURS.includes(c));
  const KEY = "wc_cal_prefs", SAVED = "wc_cal_data", SNAP = "data/lich-kinh-te.json";
  const WAITS = [0, 1500, 3000, 5000];   // nguồn giới hạn số lần gọi nên đôi lúc hàm trả 503: thử lại vài lần
  const T = {
    vi: { k: "THỊ TRƯỜNG", t: "Lịch kinh tế", d: "Tin kinh tế trong tuần, lọc theo mức độ quan trọng. Giờ Việt Nam.", High: "Quan trọng", Medium: "Trung bình", Low: "Thấp", Holiday: "Ngày nghỉ",
      all: "Tất cả", today: "Hôm nay", week: "Cả tuần", time: "Giờ", cur: "Tiền tệ", ev: "Sự kiện", lv: "Mức độ", fc: "Dự báo", pv: "Kỳ trước", none: "Không có tin nào khớp bộ lọc.", load: "Đang tải lịch…", old: "Nguồn đang bận, hiển thị bản đã lưu trước đó.",
      err: "Chưa lấy được lịch. Vui lòng thử lại sau ít phút.", retry: "Thử lại", src: "Nguồn: Forex Factory", day: "Cả ngày",
      fLv: "Mức độ", fPair: "Cặp giao dịch FX", fCur: "Đồng tiền", fTime: "Thời gian", mine: "Bộ lọc của bạn", reset: "Đặt lại", savedAcc: "Đã lưu theo tài khoản của bạn.", savedDev: "Đã lưu trên máy này. Đăng nhập để dùng trên mọi thiết bị.",
      note: "Lịch chỉ để tham khảo, giờ và số liệu có thể thay đổi. Đây không phải tín hiệu mua bán." },
    en: { k: "MARKETS", t: "Economic calendar", d: "This week's economic events, filtered by importance. Vietnam time (GMT+7).", High: "High", Medium: "Medium", Low: "Low", Holiday: "Holiday",
      all: "All", today: "Today", week: "This week", time: "Time", cur: "Currency", ev: "Event", lv: "Impact", fc: "Forecast", pv: "Previous", none: "No events match the filters.", load: "Loading the calendar…", old: "The source is busy; showing an earlier saved copy.",
      err: "The calendar is unavailable. Please try again in a few minutes.", retry: "Retry", src: "Source: Forex Factory", day: "All day",
      fLv: "Impact", fPair: "FX pairs", fCur: "Currencies", fTime: "Period", mine: "Your filters", reset: "Reset", savedAcc: "Saved to your account.", savedDev: "Saved on this device. Sign in to use them everywhere.",
      note: "For reference only; times and figures can change. Not a trading signal." }
  };
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const t = k => T[lang()][k];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const f = { on: new Set(LEVELS), curs: new Set(), today: false };   // curs rỗng = tất cả đồng tiền
  let data = null, old = false, state = "idle", node = null, at = 0, sb = null, uid = "", timer = 0;

  const clean = a => (Array.isArray(a) ? a : []).filter(x => x && LEVELS.includes(x.impact) && !isNaN(Date.parse(x.date))).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const pack = () => ({ lv: LEVELS.filter(l => f.on.has(l)), cur: CURS.filter(c => f.curs.has(c)), today: f.today, at: Date.now() });
  function apply(p) {
    const ok = p && Array.isArray(p.lv) && Array.isArray(p.cur);
    f.on = new Set(ok ? p.lv.filter(l => LEVELS.includes(l)) : LEVELS);
    f.curs = new Set(ok ? p.cur.filter(c => CURS.includes(c)) : []);
    f.today = !!(ok && p.today);
  }
  const local = () => { try { return JSON.parse(localStorage.getItem(KEY + ":" + uid)); } catch (e) { return null; } };
  const keep = p => { try { localStorage.setItem(KEY + ":" + uid, JSON.stringify(p)); } catch (e) { } };
  function save() {
    const p = pack(); keep(p);
    if (!uid || !sb) return;
    clearTimeout(timer);
    timer = setTimeout(() => { sb.auth.updateUser({ data: { cal_prefs: p } }).then(() => { }, () => { }); }, 800);
  }
  // Đổi người đăng nhập: nạp bộ lọc của người đó; bản trên tài khoản mới hơn bản trên máy thì lấy bản tài khoản.
  async function prefs(session) {
    const who = uid; apply(local());
    if (!who || !sb) return;
    let remote = session.user.user_metadata && session.user.user_metadata.cal_prefs;
    try { const r = await sb.auth.getUser(); const u = r && r.data && r.data.user; if (u && u.user_metadata) remote = u.user_metadata.cal_prefs; } catch (e) { }
    const mine = local();
    if (who === uid && remote && (!mine || (remote.at || 0) > (mine.at || 0))) { keep(remote); apply(remote); draw(); }
  }
  async function get(url) {
    const c = new AbortController(), id = setTimeout(() => c.abort(), 10000);
    try { const r = await fetch(url, { signal: c.signal, cache: "no-cache" }); if (!r.ok) throw new Error(r.status); return clean(await r.json()); }
    finally { clearTimeout(id); }
  }
  // Bản xuất chạy theo tuần: bản cũ còn dùng được khi sự kiện cuối chưa lùi quá 36 giờ.
  const fresh = a => a.length > 0 && Date.parse(a[a.length - 1].date) > Date.now() - 36 * 3600e3;
  async function backup() {
    try { const a = clean(JSON.parse(localStorage.getItem(SAVED))); if (fresh(a)) return a; } catch (e) { }
    try { const a = await get(SNAP); if (fresh(a)) return a; } catch (e) { }
    return null;
  }
  async function load() {
    state = data ? "ok" : "loading"; at = Date.now(); draw();
    let rows = null;
    for (const w of WAITS) {
      if (w) await new Promise(r => setTimeout(r, w));
      try { const a = await get(FN); if (fresh(a)) { rows = a; break; } } catch (e) { }
    }
    if (rows) { try { localStorage.setItem(SAVED, JSON.stringify(rows)); } catch (e) { } }
    old = !rows; data = rows || data || await backup(); state = data ? "ok" : "err"; draw();
  }
  const fmt = (d, o) => new Intl.DateTimeFormat(lang() === "vi" ? "vi-VN" : "en-GB", Object.assign({ timeZone: TZ }, o)).format(d);
  const dayKey = d => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
  function table() {
    const today = dayKey(new Date());
    const rows = data.filter(x => f.on.has(x.impact) && (!f.curs.size || x.country === "All" || f.curs.has(x.country)) && (!f.today || dayKey(new Date(x.date)) === today));
    if (!rows.length) return `<p class="cal-empty">${esc(t("none"))}</p>`;
    let last = "", h = "";
    rows.forEach(x => {
      const d = new Date(x.date), k = dayKey(d);
      if (k !== last) { last = k; h += `<tr class="cal-day"><th colspan="6" scope="colgroup">${esc(fmt(d, { weekday: "long", day: "2-digit", month: "2-digit" }))}</th></tr>`; }
      h += `<tr class="cal-r is-${x.impact.toLowerCase()}"><td class="cal-t">${x.impact === "Holiday" ? esc(t("day")) : esc(fmt(d, { hour: "2-digit", minute: "2-digit", hour12: false }))}</td><td class="cal-c">${esc(x.country)}</td><td class="cal-e">${esc(x.title)}</td><td class="cal-l"><span class="cal-b">${esc(t(x.impact))}</span></td><td class="cal-n" data-l="${esc(t("fc"))}">${esc(x.forecast)}</td><td class="cal-n" data-l="${esc(t("pv"))}">${esc(x.previous)}</td></tr>`;
    });
    return `<div class="cal-scroll"><table class="cal-tb"><thead><tr>${["time", "cur", "ev", "lv", "fc", "pv"].map(k => `<th scope="col">${esc(t(k))}</th>`).join("")}</tr></thead><tbody>${h}</tbody></table></div>`;
  }
  function draw() {
    if (!node) return;
    const chip = (attr, on, label, cls) => `<button type="button" class="cal-chip ${cls || ""}${on ? " is-on" : ""}" aria-pressed="${on}" ${attr}>${esc(label)}</button>`;
    const group = (label, chips) => `<div class="cal-g"><span class="cal-gl">${esc(t(label))}</span><div class="cal-bar" role="group" aria-label="${esc(t(label))}">${chips}</div></div>`;
    const isPair = p => { const c = pairCurs(p); return c.length === f.curs.size && c.every(x => f.curs.has(x)); };
    let body;
    if (state === "err") body = `<p class="cal-warn">${esc(t("err"))}</p><div class="cal-bar">${chip("data-retry", false, t("retry"))}</div>`;
    else if (state !== "ok") body = `<p class="cal-empty">${esc(t("load"))}</p>`;
    else body = `<div class="cal-filter"><div class="cal-fh"><b>${esc(t("mine"))}</b>${chip("data-reset", false, t("reset"))}</div>
        ${group("fLv", LEVELS.map(l => chip(`data-lv="${l}"`, f.on.has(l), t(l), "lv-" + l.toLowerCase())).join(""))}
        ${group("fPair", PAIRS.map(p => chip(`data-pair="${p}"`, isPair(p), p)).join(""))}
        ${group("fCur", chip('data-cur=""', !f.curs.size, t("all")) + CURS.map(c => chip(`data-cur="${c}"`, f.curs.has(c), c)).join(""))}
        ${group("fTime", chip('data-today="0"', !f.today, t("week")) + chip('data-today="1"', f.today, t("today")))}
        <p class="cal-fine">${esc(t(uid ? "savedAcc" : "savedDev"))}</p></div>${old ? `<p class="cal-warn">${esc(t("old"))}</p>` : ""}${table()}<p class="cal-fine">${esc(t("src"))}</p>`;
    node.innerHTML = `<header class="ln-ch"><span class="ln-k">${esc(t("k"))}</span><h2 class="ln-h2">${esc(t("t"))}</h2><p class="ln-hp">${esc(t("d"))}</p></header>${body}<p class="cal-fine">${esc(t("note"))}</p>`;
  }
  function build() {
    node = document.createElement("section"); node.className = "cal";
    node.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      const d = b.dataset, attr = [...b.attributes].find(a => a.name.startsWith("data-"));
      if ("retry" in d) { load(); return; }
      if (d.lv) f.on.has(d.lv) ? f.on.delete(d.lv) : f.on.add(d.lv);
      else if (d.pair) f.curs = new Set(pairCurs(d.pair));
      else if (d.cur === "") f.curs.clear();
      else if (d.cur) f.curs.has(d.cur) ? f.curs.delete(d.cur) : f.curs.add(d.cur);
      else if (d.today) f.today = d.today === "1";
      else if ("reset" in d) apply(null);
      else return;
      save(); draw();
      if (attr) { const n = node.querySelector(`[${attr.name}="${attr.value}"]`); if (n) n.focus(); }
    });
  }
  let shown = "", seen = null;
  // learn.js vẽ lại cả trang nhiều lần: giữ nguyên một khung để không mất vị trí và không tải lại dữ liệu.
  function mount(slot, client, session) {
    if (!node) build();
    if (node.parentNode !== slot) slot.appendChild(node);
    sb = client; uid = session && session.user ? session.user.id : "";
    const changed = seen !== uid; seen = uid;
    if (changed) prefs(session);
    if (state === "idle" || (state !== "loading" && Date.now() - at > 15 * 60e3)) load();
    else if (changed || shown !== lang()) draw();
    shown = lang();
  }
  window.WC_CAL = { mount };
})();
