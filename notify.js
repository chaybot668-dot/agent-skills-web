/* WISTONE · Trung tâm thông báo (chuông + số chưa đọc + realtime + tùy chọn).
   Dữ liệu thật từ bảng public.notifications (chỉ máy chủ tạo, RLS: mỗi người chỉ đọc của mình).
   Chưa chạy SQL v35 hoặc chưa đăng nhập: không hiện chuông, không báo lỗi. */
(function () {
  "use strict";
  const W = window, D = document;
  const lang = () => (D.documentElement.lang === "en" ? "en" : "vi");
  const T = {
    vi: { t: "Thông báo", all: "Đọc hết", none: "Chưa có thông báo nào. Khi có người trả lời bài của bạn, ADMIN đăng thông báo hoặc quyền lợi thay đổi, bạn sẽ thấy ở đây.", prefs: "Tùy chọn", back: "Quay lại", reply: "Có người trả lời bài của tôi", announce: "Thông báo từ ADMIN (Supreme)", partner: "Chương trình đối tác", benefit: "Quyền lợi mở khóa và gia hạn", err: "Không tải được thông báo. Thử lại sau.", saved: "Đã lưu", open: "Mở thông báo", now: "vừa xong", m: "{n} phút", h: "{n} giờ", d: "{n} ngày", del: "Xóa" },
    en: { t: "Notifications", all: "Mark all read", none: "No notifications yet. Replies to your posts, ADMIN announcements and changes to your benefits will show up here.", prefs: "Settings", back: "Back", reply: "Replies to my posts", announce: "ADMIN announcements (Supreme)", partner: "Partner program", benefit: "Benefits unlocked and renewed", err: "Could not load notifications. Please try again later.", saved: "Saved", open: "Open notifications", now: "just now", m: "{n}m", h: "{n}h", d: "{n}d", del: "Delete" },
  };
  const t = k => T[lang()][k];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ago = iso => { const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000); if (s < 60) return t("now"); if (s < 3600) return t("m").replace("{n}", Math.floor(s / 60)); if (s < 86400) return t("h").replace("{n}", Math.floor(s / 3600)); return t("d").replace("{n}", Math.floor(s / 86400)); };
  const safeLink = l => (/^[a-z0-9_-]+\.html(#[A-Za-z0-9_=&-]*)?$/i.test(l || "") ? l : "");
  const BELL = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15zM10 20a2 2 0 004 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  const KI = { reply: "↩", announce: "@", partner: "%", benefit: "★", system: "i" };

  let panel = null, sb = null, uid = "", items = [], unread = 0, open = false, mode = "list", prefs = null, err = "", ch = null, box = null, listeners = [];
  let active = false;
  const emit = () => { listeners.forEach(f => { try { f(unread); } catch (e) { } }); if (active) { try { if (W.WC.own) W.WC.own.set({ n: unread }); } catch (e) { } } };   // số trên nút Tài khoản = đúng số trên chuông

  let wired = false;
  function target() {   // trang có thanh bên riêng (lớp học Supreme) đặt ô [data-nt-slot]; còn lại gắn vào thanh menu trên
    const slot = [...D.querySelectorAll("[data-nt-slot]")].find(x => x.offsetParent !== null);
    return slot || D.querySelector(".nav-end");
  }
  function mount() {
    if (!uid) return null;
    const end = target(); if (!end) return null;
    if (!box) {
      box = D.createElement("div"); box.className = "nt";
      box.innerHTML = `<button type="button" class="nt-btn" aria-haspopup="dialog" aria-expanded="false">${BELL}<span class="nt-n" hidden></span></button><div class="nt-panel" role="dialog" hidden></div>`;
      box.querySelector(".nt-btn").addEventListener("click", e => { e.stopPropagation(); toggle(!open); });
      panel = box.querySelector(".nt-panel"); panel.addEventListener("click", onPanel); panel.addEventListener("change", onPref);
    }
    if (!wired) {
      wired = true;
      D.addEventListener("click", e => { if (open && box && e.target.isConnected && !box.contains(e.target) && !panel.contains(e.target)) toggle(false); });   // nút vừa bị vẽ lại (đã rời DOM) không tính là bấm ra ngoài
      D.addEventListener("keydown", e => { if (open && box && e.key === "Escape") { toggle(false); box.querySelector(".nt-btn").focus(); } });
      let rt = 0; W.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (box && target() !== box.parentNode) { mount(); paint(); } }, 200); });
    }
    const slotted = end.hasAttribute("data-nt-slot");   // thanh bên lớp học: đưa bảng ra <body> để không bị khung thanh bên cắt mất
    panel.classList.toggle("nt-fly", slotted); if (slotted) { if (panel.parentNode !== D.body) D.body.appendChild(panel); } else if (panel.parentNode !== box) box.appendChild(panel);
    if (box.parentNode !== end) { box.classList.toggle("is-slot", slotted); if (end.hasAttribute("data-nt-slot")) end.appendChild(box); else { const th = end.querySelector(".theme-toggle"); end.insertBefore(box, th || end.firstChild); } }
    return box;
  }
  function toggle(v) { open = v; if (!v) mode = "list"; paint(); if (v && !items.length && !err) load(); }
  function paintBtn() {
    if (!box) return; const b = box.querySelector(".nt-btn"), n = box.querySelector(".nt-n");
    b.setAttribute("aria-expanded", String(open)); b.setAttribute("aria-label", t("open") + (unread ? ` (${unread})` : ""));
    n.hidden = !unread; n.textContent = unread > 99 ? "99+" : String(unread);
  }
  function paint() {
    if (!box) return; paintBtn();
    const p = panel; p.hidden = !open; p.setAttribute("aria-label", t("t")); if (!open) return;
    if (mode === "prefs") {
      const row = k => `<label class="nt-pref"><input type="checkbox" data-pref="${k}" ${!prefs || prefs[k] !== false ? "checked" : ""}><span>${esc(t(k))}</span></label>`;
      p.innerHTML = `<div class="nt-h"><b>${esc(t("prefs"))}</b><button type="button" class="nt-lnk" data-nt="back">${esc(t("back"))}</button></div><div class="nt-prefs">${["reply", "announce", "benefit", "partner"].map(row).join("")}</div><p class="nt-ok" role="status"></p>`;
      return;
    }
    const list = items.length ? `<ul class="nt-list">${items.map(x => { const l = safeLink(x.link); const inner = `<i class="nt-k nt-k-${esc(x.kind)}" aria-hidden="true">${KI[x.kind] || "i"}</i><span class="nt-tx"><b>${esc(x.title)}</b>${x.body ? `<small>${esc(x.body)}</small>` : ""}<em>${esc(ago(x.created_at))}</em></span>`;
      return `<li class="${x.read_at ? "" : "is-new"}">${l ? `<a href="${esc(l)}" data-nid="${x.id}">${inner}</a>` : `<div data-nid="${x.id}">${inner}</div>`}<button type="button" class="nt-x" data-del="${x.id}" aria-label="${esc(t("del"))}">×</button></li>`; }).join("")}</ul>`
      : `<p class="nt-empty">${esc(err || t("none"))}</p>`;
    p.innerHTML = `<div class="nt-h"><b>${esc(t("t"))}</b><span>${unread ? `<button type="button" class="nt-lnk" data-nt="all">${esc(t("all"))}</button>` : ""}<button type="button" class="nt-lnk" data-nt="prefs">${esc(t("prefs"))}</button></span></div>${list}`;
  }
  async function mark(id) {
    const it = items.find(x => x.id === id); if (it && it.read_at) return;
    if (it) it.read_at = new Date().toISOString(); unread = Math.max(0, unread - (it ? 1 : 0)); paint(); emit();
    try { await Promise.race([sb.rpc("notif_mark", { p_id: id }), new Promise(r => setTimeout(r, 900))]); } catch (e) { }
  }
  async function onPanel(e) {
    const a = e.target.closest("[data-nt]"), del = e.target.closest("[data-del]"), it = e.target.closest("[data-nid]");
    if (a) { e.preventDefault(); const k = a.dataset.nt;
      if (k === "all") { items.forEach(x => { if (!x.read_at) x.read_at = new Date().toISOString(); }); unread = 0; paint(); emit(); try { await sb.rpc("notif_mark", { p_id: null }); } catch (e2) { } }
      else if (k === "prefs") { mode = "prefs"; if (!prefs) { try { const r = await sb.from("notification_prefs").select("reply,announce,partner,benefit").maybeSingle(); prefs = (r && !r.error && r.data) || {}; } catch (e2) { prefs = {}; } } paint(); }
      else if (k === "back") { mode = "list"; paint(); }
      return; }
    if (del) { e.preventDefault(); const id = Number(del.dataset.del), x = items.find(y => y.id === id); items = items.filter(y => y.id !== id); if (x && !x.read_at) unread = Math.max(0, unread - 1); paint(); emit(); try { await sb.from("notifications").delete().eq("id", id); } catch (e2) { } return; }
    if (it) { const id = Number(it.dataset.nid); if (it.tagName === "A") { e.preventDefault(); const href = it.href; await mark(id); toggle(false); if (href.split("#")[0] === location.href.split("#")[0]) { location.hash = new URL(href).hash; } else location.assign(href); } else mark(id); }
  }
  async function onPref(e) {
    const c = e.target.closest("[data-pref]"); if (!c) return; prefs = prefs || {}; prefs[c.dataset.pref] = c.checked;
    const row = Object.assign({ user_id: uid, reply: true, announce: true, partner: true, benefit: true }, prefs, { updated_at: new Date().toISOString() });
    const r = await sb.from("notification_prefs").upsert(row, { onConflict: "user_id" }); const ok = panel && panel.querySelector(".nt-ok"); if (ok) ok.textContent = r && !r.error ? t("saved") : t("err");
  }
  async function count() {
    const r = await sb.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
    if (r.error) return false; unread = r.count || 0; return true;
  }
  async function load() {
    const r = await sb.from("notifications").select("id,kind,title,body,link,read_at,created_at").order("created_at", { ascending: false }).limit(30);
    if (r.error) { err = t("err"); items = []; } else { err = ""; items = r.data || []; }
    paint();
  }
  function live() {
    if (ch || !sb.channel) return;
    try {
      ch = sb.channel("nt-" + uid).on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: "user_id=eq." + uid }, p => {
        const x = p && p.new; if (!x || items.some(y => y.id === x.id)) return; items.unshift(x); items = items.slice(0, 30); if (!x.read_at) unread++; paint(); emit();
        if (box) { const b = box.querySelector(".nt-btn"); b.classList.remove("is-ping"); void b.offsetWidth; b.classList.add("is-ping"); }
      }).subscribe();
    } catch (e) { ch = null; }
  }
  async function start(session) {
    if (!session || !session.user) { if (box) { box.remove(); box = null; } if (panel) { panel.remove(); panel = null; } open = false; if (ch) { try { sb.removeChannel(ch); } catch (e) { } ch = null; } uid = ""; unread = 0; emit(); return; }
    if (uid === session.user.id) return; uid = session.user.id; items = []; prefs = null;
    let ok = false; try { ok = await count(); } catch (e) { ok = false; }
    active = ok; if (!ok) return;   // bảng chưa có (chưa chạy v35) hoặc lỗi mạng: không hiện chuông
    mount(); paint(); emit(); live();
    setInterval(() => { if (!D.hidden && uid) count().then(o => { if (o) { paintBtn(); emit(); } }, () => { }); }, 120000);   // dự phòng nếu realtime rớt
  }
  function boot() {
    sb = W.WC && W.WC.sb; if (!sb) return false;
    sb.auth.getSession().then(r => start(r && r.data && r.data.session), () => { });
    try { sb.auth.onAuthStateChange((ev, s) => { if (ev === "SIGNED_OUT") start(null); else if (s) start(s); }); } catch (e) { }
    return true;
  }
  W.WC = W.WC || {};
  W.WC.notify = { get unread() { return unread; }, get active() { return active; }, onChange(f) { listeners.push(f); }, remount() { if (box || uid) { mount(); paint(); } }, refresh() { return sb && uid ? count().then(() => { paintBtn(); emit(); }) : null; } };
  if (!boot()) { let n = 0; const iv = setInterval(() => { if (boot() || ++n > 60) clearInterval(iv); }, 250); }
})();
