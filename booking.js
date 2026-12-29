/* WISTONE CAPITAL · Lịch đặt buổi 1:1 (Supreme Elite và Legacy).
   Dùng chung cho thành viên (lich-1-1.html) và ADMIN (tab "Lịch 1:1" trong admin).
   Dữ liệu thật từ SQL v59 (bảng booking_1on1 + các hàm b11_*). Chưa chạy SQL: hiện thông báo, không báo lỗi lạ.
   Khung giờ (giờ Việt Nam): thứ 2 đến thứ 6, bắt đầu 13h 14h 15h 16h 19h 20h 21h, mỗi buổi 1 giờ. Quy tắc thật nằm ở máy chủ. */
(function () {
  "use strict";
  const HOURS = [13, 14, 15, 16, 19, 20, 21], PM = [13, 14, 15, 16], EV = [19, 20, 21];
  const MIN_LEAD_H = 12, CANCEL_H = 24, MAX_DAYS = 60, TZ = 7 * 3600e3;
  const num = x => Number(x) || 0;
  const okUrl = u => /^https:\/\/[^\s<>"']+$/i.test(u || "");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lang = () => (document.documentElement.lang === "en" ? "en" : "vi");
  const T = {
    vi: {
      title: "Lịch 1:1 với ADMIN", left: "Còn {n}/{q} buổi", noMember: "Lịch 1:1 dành cho thành viên Supreme Elite (3 năm) và Supreme Legacy (trọn đời).", seePlans: "Xem các gói Supreme", login: "Hãy đăng nhập để đặt lịch.", loginBtn: "Đăng nhập",
      noLeft: "Bạn đã dùng hết số buổi 1:1 của gói. Nếu ADMIN báo bận hoặc bạn hủy trước giờ học, buổi sẽ được hoàn lại.",
      week: "Tuần {a} – {b}", prev: "Tuần trước", next: "Tuần sau", pm: "Buổi chiều", ev: "Buổi tối", free: "Còn trống", taken: "Đã kín", mine: "Của bạn", busy: "ADMIN bận", past: "Đã qua", soon: "Quá gần", far: "Chưa mở",
      rule: "Mỗi buổi 1 giờ, giờ Việt Nam. Nhận lịch từ thứ Hai đến thứ Sáu, thứ Bảy và Chủ nhật không có lịch.", ruleLead: "Cần đặt trước ít nhất {h} giờ. Hủy được trước giờ học {c} giờ và buổi sẽ được hoàn lại.",
      confirmT: "Xác nhận đặt lịch", confirmQ: "{t}, {d}", confirmN: "Sẽ trừ 1 buổi, bạn còn {n} buổi sau khi đặt.", ok: "Xác nhận đặt", back: "Quay lại", booking: "Đang đặt…",
      done: "Đã đặt lịch. ADMIN đã nhận được thông báo.", myT: "Buổi của tôi", none: "Bạn chưa đặt buổi nào.", openLink: "Vào buổi học", noLink: "ADMIN sẽ gửi liên kết buổi học tại đây", cancel: "Hủy buổi", cancelSure: "Bấm lần nữa để hủy", cancelled: "Đã hủy, buổi đã hoàn lại", cancelledA: "ADMIN báo bận, buổi đã hoàn lại", doneS: "Đã học", upcoming: "Sắp tới", history: "Lịch sử",
      err: { LOGIN: "Hãy đăng nhập lại.", NOT_MEMBER: "Gói của bạn chưa có buổi 1:1.", NO_LEFT: "Bạn đã hết số buổi 1:1.", BAD_SLOT: "Giờ này không nằm trong khung nhận lịch.", TOO_SOON: "Giờ này quá gần, hãy chọn giờ sau.", TOO_FAR: "Chỉ đặt được trong vòng 60 ngày tới.", TAKEN: "Ô này vừa có người đặt, bạn chọn giờ khác nhé.", EXPIRED: "Giờ này nằm sau ngày hết hạn gói của bạn.", TOO_MANY: "Bạn đã hủy nhiều lần trong 24 giờ qua, hãy thử lại sau.", TOO_LATE: "Đã quá hạn hủy (trước giờ học 24 giờ).", NOT_FOUND: "Không tìm thấy buổi này.", HAS_BOOKING: "Ô này đã có người đặt. Hãy báo bận từ buổi của họ.", BAD_LINK: "Liên kết phải bắt đầu bằng https://" },
      loadErr: "Chưa tải được lịch. Hệ thống lịch có thể chưa được bật, thử lại sau.", retry: "Thử lại", pastB: "Đã qua giờ học", dayN: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"], dayL: ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"], freeN: "{n} giờ trống",
      aMode: "Lịch 1:1 (ADMIN)", aHint: "Bấm ô trống để đánh dấu bận (không cần lý do). Bấm ô bận để mở lại. Buổi đã có người đặt hiện tên thành viên.", dayBusy: "Bận cả ngày", dayOpen: "Mở cả ngày", markBusy: "Đánh dấu bận", reopen: "Mở lại", link: "Liên kết buổi học", saveLink: "Lưu liên kết", markDone: "Đã học", markUndone: "Bỏ đã học", cancelA: "Báo bận và hoàn buổi", cancelASure: "Bấm lần nữa: báo bận và hoàn buổi", cancelAOk: "Đã báo bận, đã hoàn buổi cho thành viên", saved: "Đã lưu", leftOf: "còn {n}/{q} buổi", next7: "Các buổi sắp tới", noneA: "Chưa có ai đặt trong tuần này."
    },
    en: {
      title: "1:1 calendar with ADMIN", left: "{n}/{q} sessions left", noMember: "The 1:1 calendar is for Supreme Elite (3-year) and Supreme Legacy (lifetime) members.", seePlans: "See Supreme plans", login: "Please sign in to book.", loginBtn: "Sign in",
      noLeft: "You have used all 1:1 sessions in your plan. A session is returned if ADMIN is busy or you cancel in time.",
      week: "Week {a} – {b}", prev: "Previous week", next: "Next week", pm: "Afternoon", ev: "Evening", free: "Available", taken: "Booked", mine: "Yours", busy: "ADMIN busy", past: "Past", soon: "Too soon", far: "Not open yet",
      rule: "One hour per session, Vietnam time. Monday to Friday only; no sessions on Saturday or Sunday.", ruleLead: "Book at least {h} hours ahead. You can cancel up to {c} hours before the session and it is returned to you.",
      confirmT: "Confirm booking", confirmQ: "{t}, {d}", confirmN: "This uses 1 session; you will have {n} left.", ok: "Confirm", back: "Back", booking: "Booking…",
      done: "Booked. ADMIN has been notified.", myT: "My sessions", none: "You have no sessions yet.", openLink: "Join session", noLink: "ADMIN will post the session link here", cancel: "Cancel", cancelSure: "Tap again to cancel", cancelled: "Cancelled, session returned", cancelledA: "ADMIN was busy, session returned", doneS: "Completed", upcoming: "Upcoming", history: "History",
      err: { LOGIN: "Please sign in again.", NOT_MEMBER: "Your plan has no 1:1 sessions.", NO_LEFT: "You have no 1:1 sessions left.", BAD_SLOT: "This time is outside the booking hours.", TOO_SOON: "This time is too soon; pick a later one.", TOO_FAR: "You can only book within the next 60 days.", TAKEN: "Someone just booked this slot; please pick another.", EXPIRED: "This time is after your plan expires.", TOO_MANY: "You have cancelled several times in the last 24 hours; please try again later.", TOO_LATE: "Too late to cancel (24 hours before the session).", NOT_FOUND: "Session not found.", HAS_BOOKING: "This slot is booked. Mark busy from their session.", BAD_LINK: "The link must start with https://" },
      loadErr: "Could not load the calendar. It may not be switched on yet; please try again later.", retry: "Try again", pastB: "Session time has passed", dayN: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], dayL: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], freeN: "{n} open",
      aMode: "1:1 calendar (ADMIN)", aHint: "Tap an open slot to mark busy (no reason needed). Tap a busy slot to reopen. Booked slots show the member's name.", dayBusy: "Busy all day", dayOpen: "Open all day", markBusy: "Mark busy", reopen: "Reopen", link: "Session link", saveLink: "Save link", markDone: "Completed", markUndone: "Undo completed", cancelA: "Mark busy and return session", cancelASure: "Tap again: mark busy and return session", cancelAOk: "Marked busy, the session was returned to the member", saved: "Saved", leftOf: "{n}/{q} left", next7: "Upcoming sessions", noneA: "No bookings this week."
    }
  };
  const t = k => T[lang()][k];
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o[k] == null ? "" : o[k]));
  /* giờ Việt Nam: mọi phép tính ngày dùng UTC của (thời điểm + 7 giờ) */
  const vn = ms => new Date(ms + TZ);
  const pad = n => String(n).padStart(2, "0");
  const dkey = d => d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
  const slotMs = (day, h) => Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h) - TZ;
  const mondayOf = ms => { const d = vn(ms), wd = (d.getUTCDay() + 6) % 7; return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - wd)); };
  const addDays = (d, n) => new Date(d.getTime() + n * 86400e3);
  const dm = d => pad(d.getUTCDate()) + "/" + pad(d.getUTCMonth() + 1);
  const hm = h => pad(h) + ":00 – " + pad(h + 1) + ":00";
  const fmtSlot = ms => { const d = vn(ms); return pad(d.getUTCHours()) + ":00, " + t("dayL")[d.getUTCDay()] + " " + dm(d); };

  function mount(el, sb, opt) {
    const admin = !!(opt && opt.admin);
    let week = mondayOf(Date.now()), seq = 0, selDay = null, me = null, rows = [], loaded = false, msg = "", msgKind = "", sheet = null, busy = false, armed = null, session = null;
    const nowMs = () => Date.now();
    const say = (m, k) => { msg = m; msgKind = k || ""; render(); };
    const err = c => (T[lang()].err[c] || c || t("loadErr"));

    if (!admin) { const w0 = (vn(Date.now()).getUTCDay() + 6) % 7; if (w0 > 4) week = addDays(week, 7); }
    async function load() {
      const my = ++seq;
      const from = new Date(slotMs(week, 0)).toISOString(), to = new Date(slotMs(addDays(week, 7), 0)).toISOString();
      try {
        if (admin) {
          const r = await sb.rpc("b11_admin_list", { p_from: from, p_to: to });
          if (r.error) throw r.error;
          if (my !== seq) return;
          rows = r.data || [];
        } else {
          const [m, s] = await Promise.all([sb.rpc("b11_me"), sb.rpc("b11_slots", { p_from: from, p_to: to })]);
          if (m.error || s.error) throw (m.error || s.error);
          if (my !== seq) return;
          me = m.data; rows = s.data || [];
        }
        loaded = true; msg = msg === t("loadErr") ? "" : msg;
      } catch (e) { if (my !== seq) return; loaded = false; msg = t("loadErr"); msgKind = "bad"; }
      if (!selDay || dkey(selDay) < dkey(week) || dkey(selDay) > dkey(addDays(week, 4))) {
        const today = mondayOf(nowMs()).getTime() === week.getTime() ? vn(nowMs()) : null;
        let k = 0; if (today) { const wd = (today.getUTCDay() + 6) % 7; k = wd > 4 ? 4 : wd; }
        selDay = addDays(week, k);
      }
      render();
    }
    const byMs = () => { const m = {}; rows.forEach(r => { m[new Date(r.starts_at).getTime()] = r; }); return m; };
    function state(ms, row) {
      if (row) {
        if (admin) return row.status === "busy" ? "busy" : "booked";
        return row.state === "busy" ? "busy" : (row.mine ? "mine" : "taken");
      }
      if (ms < nowMs()) return "past";
      if (!admin && ms < nowMs() + MIN_LEAD_H * 3600e3) return "soon";
      if (!admin && ms > nowMs() + MAX_DAYS * 86400e3) return "far";
      return "free";
    }

    function slotHtml(ms, h, row) {
      const s = state(ms, row), key = String(ms);
      if (admin) {
        if (s === "booked") {
          const done = row.status === "done", open = armed === "ac" + num(row.id);
          return `<div class="bk-slot is-booked${done ? " is-done" : ""}" data-ms="${key}"><div class="bk-sh"><b>${hm(h)}</b><span class="bk-tag">${done ? esc(t("doneS")) : esc(t("taken"))}</span></div>
            <p class="bk-who"><strong>${esc(row.name || "")}</strong><small>${esc(row.email || "")}${row.quota ? " · " + esc(fill(t("leftOf"), { n: num(row.left_n), q: num(row.quota) })) : ""}</small></p>
            <form class="bk-lk" data-id="${num(row.id)}"><input type="url" inputmode="url" pattern="https://.*" placeholder="https://" value="${esc(row.link || "")}" aria-label="${esc(t("link"))}" maxlength="300"><button type="submit" class="bk-b">${esc(t("saveLink"))}</button></form>
            <div class="bk-act"><button type="button" class="bk-b" data-done="${num(row.id)}" data-v="${done ? 0 : 1}">${esc(done ? t("markUndone") : t("markDone"))}</button><button type="button" class="bk-b is-warn${open ? " is-armed" : ""}" data-ac="${num(row.id)}">${esc(open ? t("cancelASure") : t("cancelA"))}</button></div></div>`;
        }
        if (s === "busy") return `<button type="button" class="bk-slot is-busy" data-busy="${key}" data-v="0" aria-label="${esc(fmtSlot(ms) + ", " + t("reopen"))}"><b>${hm(h)}</b><span class="bk-tag">${esc(t("busy"))}</span><small>${esc(t("reopen"))}</small></button>`;
        if (s === "free") return `<button type="button" class="bk-slot is-free" data-busy="${key}" data-v="1" aria-label="${esc(fmtSlot(ms) + ", " + t("markBusy"))}"><b>${hm(h)}</b><span class="bk-tag">${esc(t("free"))}</span><small>${esc(t("markBusy"))}</small></button>`;
        return `<div class="bk-slot is-past"><b>${hm(h)}</b><span class="bk-tag">${esc(t("past"))}</span></div>`;
      }
      const label = { free: t("free"), taken: t("taken"), mine: t("mine"), busy: t("busy"), past: t("past"), soon: t("soon"), far: t("far") }[s];
      const canPick = s === "free" && me && me.left > 0;
      return canPick ? `<button type="button" class="bk-slot is-free" data-pick="${key}" aria-label="${esc(fmtSlot(ms) + ", " + t("free"))}"><b>${hm(h)}</b><span class="bk-tag">${esc(label)}</span></button>`
        : `<div class="bk-slot is-${s === "free" ? "past" : s}" aria-disabled="true"><b>${hm(h)}</b><span class="bk-tag">${esc(s === "free" ? t("free") : label)}</span></div>`;
    }

    function weekHtml() {
      if (!selDay) selDay = week;
      const m = byMs(), days = [0, 1, 2, 3, 4].map(i => addDays(week, i));
      const nav = `<div class="bk-wk"><button type="button" class="bk-nav" data-w="-1" aria-label="${esc(t("prev"))}"${!admin && week.getTime() <= mondayOf(nowMs()).getTime() ? " disabled" : ""}>‹</button><b>${esc(fill(t("week"), { a: dm(days[0]), b: dm(days[4]) }))}</b><button type="button" class="bk-nav" data-w="1" aria-label="${esc(t("next"))}"${!admin && week.getTime() >= mondayOf(nowMs() + MAX_DAYS * 86400e3).getTime() ? " disabled" : ""}>›</button></div>`;
      const strip = `<div class="bk-days" role="group" aria-label="${esc(t("week").replace(/\{a\}.*$/, ""))}">${days.map(d => {
        const free = HOURS.filter(h => state(slotMs(d, h), m[slotMs(d, h)]) === "free").length, on = dkey(d) === dkey(selDay);
        return `<button type="button" aria-pressed="${on}" class="bk-day${on ? " is-on" : ""}" data-day="${dkey(d)}"><small>${esc(t("dayN")[d.getUTCDay()])}</small><b>${pad(d.getUTCDate())}</b><i>${free ? esc(fill(t("freeN"), { n: free })) : "·"}</i></button>`;
      }).join("")}</div>`;
      const grp = (lbl, hs) => `<div class="bk-grp"><h3>${esc(lbl)}</h3><div class="bk-grid">${hs.map(h => slotHtml(slotMs(selDay, h), h, m[slotMs(selDay, h)])).join("")}</div></div>`;
      const dayBtns = admin ? `<div class="bk-daybtns"><button type="button" class="bk-b" data-bday="1">${esc(t("dayBusy"))}</button><button type="button" class="bk-b" data-bday="0">${esc(t("dayOpen"))}</button></div>` : "";
      return nav + strip + dayBtns + grp(t("pm"), PM) + grp(t("ev"), EV);
    }

    function mineHtml() {
      const list = (me && me.bookings) || [], up = list.filter(b => b.status === "booked" && new Date(b.starts_at).getTime() > nowMs() - 3600e3).sort((a, b) => a.starts_at < b.starts_at ? -1 : 1);
      const hist = list.filter(b => !up.includes(b));
      const item = b => {
        const ms = new Date(b.starts_at).getTime(), can = b.status === "booked" && ms >= nowMs() + CANCEL_H * 3600e3, open = armed === "c" + num(b.id);
        const st = b.status === "cancelled" ? (b.cancelled_by === "admin" ? t("cancelledA") : t("cancelled")) : b.status === "done" ? t("doneS") : "";
        const lk = b.status === "booked" ? (b.link && okUrl(b.link) ? `<a class="bk-b is-gold" href="${esc(b.link)}" target="_blank" rel="noopener noreferrer">${esc(t("openLink"))}</a>` : `<small class="bk-mu">${esc(t("noLink"))}</small>`) : "";
        return `<li class="bk-it${b.status === "cancelled" ? " is-x" : ""}"><div><b>${esc(fmtSlot(ms))}</b>${st ? `<small class="bk-mu">${esc(st)}</small>` : ""}</div><div class="bk-ia">${lk}${can ? `<button type="button" class="bk-b${open ? " is-armed" : ""}" data-c="${num(b.id)}">${esc(open ? t("cancelSure") : t("cancel"))}</button>` : ""}</div></li>`;
      };
      return `<section class="bk-card"><h2>${esc(t("myT"))}</h2>${list.length ? (up.length ? `<h3 class="bk-sub">${esc(t("upcoming"))}</h3><ul class="bk-list">${up.map(item).join("")}</ul>` : "") + (hist.length ? `<h3 class="bk-sub">${esc(t("history"))}</h3><ul class="bk-list">${hist.slice(0, 12).map(item).join("")}</ul>` : "") : `<p class="bk-mu">${esc(t("none"))}</p>`}</section>`;
    }

    function render() {
      let h = "";
      if (!session) { el.innerHTML = `<section class="bk-card bk-center"><p>${esc(t("noMember"))}</p><p class="bk-mu">${esc(t("rule"))}</p><p>${esc(t("login"))}</p><a class="bk-b is-gold" href="account.html">${esc(t("loginBtn"))}</a> <a class="bk-b" href="supreme.html">${esc(t("seePlans"))}</a></section>`; return; }
      if (!admin && loaded && me && !(me.quota > 0)) { el.innerHTML = `<section class="bk-card bk-center"><p>${esc(t("noMember"))}</p><a class="bk-b is-gold" href="supreme.html">${esc(t("seePlans"))}</a></section>`; return; }
      if (!admin && loaded && me) h += `<div class="bk-top"><span class="bk-ring" style="--p:${me.quota ? Math.round(100 * num(me.left) / num(me.quota)) : 0}"><b>${num(me.left)}</b><small>/${num(me.quota)}</small></span><div><h2>${esc(t("title"))}</h2><p class="bk-pill">${esc(fill(t("left"), { n: me.left, q: me.quota }))}</p></div></div>${me.left <= 0 ? `<p class="bk-note">${esc(t("noLeft"))}</p>` : ""}`;
      if (admin) h += `<p class="bk-mu bk-hint">${esc(t("aHint"))}</p>`;
      if (msg) h += `<p class="bk-msg${msgKind ? " is-" + msgKind : ""}" role="status" aria-live="polite">${esc(msg)}</p>`;
      if (!loaded && msg) h += `<button type="button" class="bk-b" data-retry="1">${esc(t("retry"))}</button>`;
      if (loaded) {
        h += `<section class="bk-card">${weekHtml()}<p class="bk-mu bk-rule">${esc(t("rule"))}${admin ? "" : " " + esc(fill(t("ruleLead"), { h: MIN_LEAD_H, c: CANCEL_H }))}</p></section>`;
        if (!admin) h += mineHtml();
      }
      if (sheet != null) {
        const left = me ? me.left - 1 : 0;
        h += `<div class="bk-ov" role="dialog" aria-modal="true" aria-label="${esc(t("confirmT"))}"><div class="bk-sheet"><h3>${esc(t("confirmT"))}</h3><p class="bk-big">${esc(fmtSlot(sheet))}</p><p class="bk-mu">${esc(fill(t("confirmN"), { n: left }))}</p><div class="bk-act"><button type="button" class="bk-b" data-no="1">${esc(t("back"))}</button><button type="button" class="bk-b is-gold" data-yes="1"${busy ? " disabled" : ""}>${esc(busy ? t("booking") : t("ok"))}</button></div></div></div>`;
      }
      el.innerHTML = h;
      if (sheet != null) { const f = el.querySelector("[data-yes]"); if (f) f.focus(); }
    }

    async function act(fn, okMsg) {
      try { const r = await fn(); if (r.error) throw r.error; const c = r.data; if (typeof c === "string" && c !== "OK") { say(err(c), "bad"); await load(); return false; } msg = okMsg || ""; msgKind = okMsg ? "ok" : ""; armed = null; await load(); return true; }
      catch (e) { say(t("loadErr"), "bad"); return false; }
    }

    el.addEventListener("click", async ev => {
      const b = ev.target.closest("button"); if (!b) return;
      if (b.dataset.retry) return load();
      if (b.dataset.w) { week = addDays(week, 7 * +b.dataset.w); selDay = null; msg = ""; armed = null; return load(); }
      if (b.dataset.day) { const [y, mo, d] = b.dataset.day.split("-").map(Number); selDay = new Date(Date.UTC(y, mo - 1, d)); armed = null; return render(); }
      if (b.dataset.pick) { sheet = +b.dataset.pick; msg = ""; return render(); }
      if (b.dataset.no) { sheet = null; return render(); }
      if (b.dataset.yes && sheet != null && !busy) { busy = true; render(); const ms = sheet; const ok = await act(() => sb.rpc("b11_book", { p_start: new Date(ms).toISOString() }), t("done")); busy = false; sheet = null; render(); return; }
      if (b.dataset.c) { if (armed !== "c" + b.dataset.c) { armed = "c" + b.dataset.c; return render(); } return act(() => sb.rpc("b11_cancel", { p_id: +b.dataset.c }), t("cancelled")); }
      if (b.dataset.busy) return act(() => sb.rpc("b11_admin_busy", { p_start: new Date(+b.dataset.busy).toISOString(), p_busy: b.dataset.v === "1" }));
      if (b.dataset.bday) return act(() => sb.rpc("b11_admin_busy_day", { p_day: dkey(selDay), p_busy: b.dataset.bday === "1" }).then(r => (r.error ? r : { data: "OK" })));
      if (b.dataset.done) return act(() => sb.rpc("b11_admin_set", { p_id: +b.dataset.done, p_done: b.dataset.v === "1" }), t("saved"));
      if (b.dataset.ac) { if (armed !== "ac" + b.dataset.ac) { armed = "ac" + b.dataset.ac; return render(); } return act(() => sb.rpc("b11_admin_cancel", { p_id: +b.dataset.ac }), t("cancelAOk")); }
    });
    el.addEventListener("submit", ev => {
      const f = ev.target.closest("form.bk-lk"); if (!f) return; ev.preventDefault();
      const v = f.querySelector("input").value.trim();
      if (v && !okUrl(v)) return say(err("BAD_LINK"), "bad");
      act(() => sb.rpc("b11_admin_set", { p_id: +f.dataset.id, p_link: v }), t("saved"));
    });
    const mo = new MutationObserver(() => { if (!el.isConnected) return mo.disconnect(); if (loaded || msg) render(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    const onKey = e => { if (!el.isConnected) return document.removeEventListener("keydown", onKey); if (e.key === "Escape" && sheet != null && !busy) { sheet = null; render(); } };
    document.addEventListener("keydown", onKey);

    return {
      async start(sess) { session = sess; if (!session) return render(); el.innerHTML = ""; await load(); },
    };
  }
  window.WC_BK = { mount, T };
})();
