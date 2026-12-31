/* Lịch kinh tế trong khu Supreme (learn.html#t=cal).
   Dữ liệu: bản xuất tuần của Forex Factory qua hàm máy chủ `lich-kinh-te` (Forex Factory không cho trình duyệt đọc trực tiếp).
   Hàm chưa bật hoặc lỗi: dùng bản chụp data/lich-kinh-te.json; bản chụp đã cũ thì mở widget Myfxbook (màu gốc). */
(function () {
  "use strict";
  const FN = "https://qgmobyxanpfoclgpfwvm.supabase.co/functions/v1/lich-kinh-te";
  const SNAP = "data/lich-kinh-te.json";
  const MFB = "https://widget.mfbcdn.net/widget/calendar.html?lang=en&impacts=0,1,2,3&symbols=AUD,CAD,CHF,CNY,EUR,GBP,JPY,NZD,USD";
  const LEVELS = ["High", "Medium", "Low", "Holiday"];
  const TZ = "Asia/Ho_Chi_Minh";
  const T = {
    vi: { k: "THỊ TRƯỜNG", t: "Lịch kinh tế", d: "Tin kinh tế trong tuần, lọc theo mức độ quan trọng. Giờ Việt Nam.", High: "Quan trọng", Medium: "Trung bình", Low: "Thấp", Holiday: "Ngày nghỉ",
      all: "Tất cả đồng tiền", today: "Hôm nay", week: "Cả tuần", time: "Giờ", cur: "Tiền tệ", ev: "Sự kiện", lv: "Mức độ", fc: "Dự báo", pv: "Kỳ trước", none: "Không có tin nào khớp bộ lọc.", load: "Đang tải lịch…",
      snap: "Đang hiển thị bản lưu lúc {d}, chưa tự cập nhật.", stale: "Chưa lấy được lịch tuần này. Xem tạm bản Myfxbook bên dưới.", src: "Nguồn: Forex Factory", own: "Bảng màu", mfb: "Bản Myfxbook", day: "Cả ngày",
      note: "Lịch chỉ để tham khảo, giờ và số liệu có thể thay đổi. Đây không phải tín hiệu mua bán." },
    en: { k: "MARKETS", t: "Economic calendar", d: "This week's economic events, filtered by importance. Vietnam time (GMT+7).", High: "High", Medium: "Medium", Low: "Low", Holiday: "Holiday",
      all: "All currencies", today: "Today", week: "This week", time: "Time", cur: "Currency", ev: "Event", lv: "Impact", fc: "Forecast", pv: "Previous", none: "No events match the filters.", load: "Loading the calendar…",
      snap: "Showing a copy saved at {d}; it does not update yet.", stale: "This week's calendar is unavailable. The Myfxbook version is shown below.", src: "Source: Forex Factory", own: "Colour table", mfb: "Myfxbook view", day: "All day",
      note: "For reference only; times and figures can change. Not a trading signal." }
  };
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const t = k => T[lang()][k];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const f = { on: new Set(LEVELS), cur: "", today: false };
  let data = null, stamp = "", state = "idle", view = "", node = null, at = 0;

  const clean = a => (Array.isArray(a) ? a : []).filter(x => x && LEVELS.includes(x.impact) && !isNaN(Date.parse(x.date))).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  // Bản xuất chạy theo tuần: coi là còn dùng được khi sự kiện cuối chưa lùi quá 36 giờ.
  const fresh = a => a.length > 0 && Date.parse(a[a.length - 1].date) > Date.now() - 36 * 3600e3;
  async function get(url) {
    const c = new AbortController(), id = setTimeout(() => c.abort(), 8000);
    try { const r = await fetch(url, { signal: c.signal, cache: "no-cache" }); if (!r.ok) throw new Error(r.status); return { rows: clean(await r.json()), mod: r.headers.get("last-modified") }; }
    finally { clearTimeout(id); }
  }
  async function load() {
    state = "loading"; at = Date.now(); draw();
    let got = null, snap = "";
    try { const r = await get(FN); if (fresh(r.rows)) got = r.rows; } catch (e) { }
    if (!got) try { const r = await get(SNAP); if (fresh(r.rows)) { got = r.rows; snap = r.mod || "-"; } } catch (e) { }
    data = got; stamp = snap; state = got ? "ok" : "stale"; draw();
  }
  const fmt = (d, o) => new Intl.DateTimeFormat(lang() === "vi" ? "vi-VN" : "en-GB", Object.assign({ timeZone: TZ }, o)).format(d);
  const dayKey = d => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
  function table() {
    const today = dayKey(new Date());
    const rows = data.filter(x => f.on.has(x.impact) && (!f.cur || x.country === f.cur) && (!f.today || dayKey(new Date(x.date)) === today));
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
    const v = view || (state === "stale" ? "mfb" : "own");
    const chip = (attr, on, label, cls) => `<button type="button" class="cal-chip ${cls || ""}${on ? " is-on" : ""}" aria-pressed="${on}" ${attr}>${esc(label)}</button>`;
    const curs = data ? [...new Set(data.map(x => x.country))].sort() : [];
    let body;
    if (v === "mfb") body = (state === "stale" ? `<p class="cal-warn">${esc(t("stale"))}</p>` : "") + `<div class="cal-mfb"><iframe src="${esc(MFB)}" title="Myfxbook Economic Calendar" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div><p class="cal-fine"><a href="https://www.myfxbook.com/forex-economic-calendar?utm_source=widget13&amp;utm_medium=link&amp;utm_campaign=copyright" target="_blank" rel="noopener">Economic Calendar</a> by Myfxbook.com</p>`;
    else if (state !== "ok") body = `<p class="cal-empty">${esc(t(state === "stale" ? "stale" : "load"))}</p>`;
    else body = `<div class="cal-bar" role="group">${LEVELS.map(l => chip(`data-lv="${l}"`, f.on.has(l), t(l), "lv-" + l.toLowerCase())).join("")}</div>
      <div class="cal-bar">${chip('data-today="0"', !f.today, t("week"))}${chip('data-today="1"', f.today, t("today"))}<select class="cal-sel" data-cur aria-label="${esc(t("cur"))}"><option value="">${esc(t("all"))}</option>${curs.map(c => `<option value="${esc(c)}"${c === f.cur ? " selected" : ""}>${esc(c)}</option>`).join("")}</select></div>
      ${stamp ? `<p class="cal-warn">${esc(t("snap").replace("{d}", stamp === "-" ? "?" : fmt(new Date(stamp), { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })))}</p>` : ""}${table()}<p class="cal-fine">${esc(t("src"))}</p>`;
    node.innerHTML = `<header class="ln-ch"><span class="ln-k">${esc(t("k"))}</span><h2 class="ln-h2">${esc(t("t"))}</h2><p class="ln-hp">${esc(t("d"))}</p></header>
      <div class="cal-bar cal-views">${chip('data-view="own"', v === "own", t("own"))}${chip('data-view="mfb"', v === "mfb", t("mfb"))}</div>${body}<p class="cal-fine">${esc(t("note"))}</p>`;
  }
  function build() {
    node = document.createElement("section"); node.className = "cal";
    node.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.lv) { f.on.has(b.dataset.lv) ? f.on.delete(b.dataset.lv) : f.on.add(b.dataset.lv); }
      else if (b.dataset.today) f.today = b.dataset.today === "1";
      else if (b.dataset.view) view = b.dataset.view;
      else return;
      draw();
    });
    node.addEventListener("change", e => { if (e.target.matches("[data-cur]")) { f.cur = e.target.value; draw(); } });
  }
  let shown = "";
  // learn.js vẽ lại cả trang nhiều lần: giữ nguyên một khung để không tải lại widget và không mất bộ lọc.
  function mount(slot) {
    if (!node) build();
    if (node.parentNode !== slot) slot.appendChild(node);
    if (state === "idle" || (state !== "loading" && Date.now() - at > 15 * 60e3)) load();
    else if (shown !== lang()) draw();
    shown = lang();
  }
  window.WC_CAL = { mount };
})();
