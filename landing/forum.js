/* Supreme Lounge: diễn đàn nhỏ cho thành viên Supreme.
   Quyền vào và quyền đăng do MÁY CHỦ cưỡng chế (quy tắc bảo mật của cơ sở dữ liệu, schema-v11-forum.sql); trang này chỉ hiển thị.
   Bài của người dùng tự xóa sau 30 ngày. Bài của quản trị viên được giữ lại. Nội dung luôn hiển thị dưới dạng văn bản thuần (không chèn HTML). */
(function () {
  "use strict";
  const AUTH = { url: "https://qgmobyxanpfoclgpfwvm.supabase.co", anonKey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71", redirectPath: "forum.html" };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const root = $("#fmRoot"); if (!root) return;

  const T = {
    vi: {
      title: "Supreme Lounge", sub: "Nơi dành riêng cho thành viên Supreme: thông báo từ WISTONE CAPITAL và thảo luận giữa các thành viên.",
      loading: "Đang tải…", setup: "Diễn đàn chưa được cài đặt xong. Quản trị viên cần chạy supabase/schema-v11-forum.sql.", loadErr: "Không tải được diễn đàn. Vui lòng thử lại.",
      lockT: "Khu vực dành riêng cho thành viên Supreme", lockG: "Đăng nhập để tiếp tục", signIn: "Đăng nhập bằng Google",
      lockN: "Tài khoản của bạn chưa có quyền Supreme.", lockD: "Đây là quyền truy cập riêng, tách biệt với các gói thư viện. Khi mở đăng ký, bạn sẽ đăng ký tại đây.",
      f1: "Thông báo trực tiếp từ WISTONE CAPITAL", f2: "Thảo luận giữa các thành viên Supreme", f3: "Bài của bạn tự dọn sau 30 ngày; tin của quản trị viên được giữ lại",
      notify: "Báo cho tôi khi mở đăng ký", notified: "Đã ghi nhận. Chúng tôi sẽ báo khi mở đăng ký Supreme.", out: "Đăng xuất",
      tabA: "Thông báo", tabT: "Thảo luận", note: "Bài của thành viên tự xóa sau 30 ngày. Tin của quản trị viên được giữ lại. Đây là nội dung giáo dục, không phải lời khuyên đầu tư; không đăng mời gọi đầu tư hay quảng cáo.",
      newN: "{n} bài mới từ lần ghé trước", emptyA: "Chưa có thông báo nào.", emptyT: "Chưa có chủ đề nào. Hãy mở chủ đề đầu tiên.",
      newThread: "Mở chủ đề mới", newAnn: "Đăng thông báo", ttl: "Tiêu đề", body: "Nội dung", post: "Đăng", posting: "Đang đăng…", pin: "Ghim lên đầu",
      reply: "Trả lời", replies: "{n} trả lời", reply1: "1 trả lời", back: "← Quay lại", delete: "Xóa", del: "Bạn chắc chắn muốn xóa bài này?", pinB: "Ghim", unpin: "Bỏ ghim",
      staff: "Quản trị viên", kept: "Được giữ lại", left: "Tự xóa sau {n} ngày", leftT: "Tự xóa trong hôm nay", pinned: "Đã ghim", yourReply: "Viết trả lời…", errPost: "Không đăng được. Vui lòng thử lại.",
      eFast: "Bạn đăng quá nhanh, vui lòng chờ một chút.", eLen: "Nội dung phải từ 1 đến 3000 ký tự.", eTitle: "Tiêu đề phải từ 3 đến 120 ký tự.", ago: "vừa xong", expired: "Quyền Supreme của bạn đã hết hạn.",
      rk_m3: "Bạc", rk_m6: "Vàng", rk_y1: "Kim cương"
    },
    en: {
      title: "Supreme Lounge", sub: "A space reserved for Supreme members: announcements from WISTONE CAPITAL and discussion between members.",
      loading: "Loading…", setup: "The forum is not fully set up yet. An administrator needs to run supabase/schema-v11-forum.sql.", loadErr: "Could not load the forum. Please try again.",
      lockT: "A space reserved for Supreme members", lockG: "Sign in to continue", signIn: "Sign in with Google",
      lockN: "Your account does not have Supreme access yet.", lockD: "This is a separate access, independent from the library plans. When registration opens, you will register here.",
      f1: "Announcements straight from WISTONE CAPITAL", f2: "Discussion between Supreme members", f3: "Your posts clear after 30 days; staff posts are kept",
      notify: "Notify me when registration opens", notified: "Noted. We will let you know when Supreme registration opens.", out: "Sign out",
      tabA: "Announcements", tabT: "Discussions", note: "Member posts are removed automatically after 30 days. Staff posts are kept. Content is educational, not investment advice; no solicitations or advertising.",
      newN: "{n} new since your last visit", emptyA: "No announcements yet.", emptyT: "No topics yet. Start the first one.",
      newThread: "Start a new topic", newAnn: "Post an announcement", ttl: "Title", body: "Message", post: "Post", posting: "Posting…", pin: "Pin to top",
      reply: "Reply", replies: "{n} replies", reply1: "1 reply", back: "← Back", delete: "Delete", del: "Delete this post?", pinB: "Pin", unpin: "Unpin",
      staff: "Staff", kept: "Kept", left: "Removed in {n} days", leftT: "Removed today", pinned: "Pinned", yourReply: "Write a reply…", errPost: "Could not post. Please try again.",
      eFast: "You are posting too fast, please wait a moment.", eLen: "Messages must be 1 to 3000 characters.", eTitle: "The title must be 3 to 120 characters.", ago: "just now", expired: "Your Supreme access has expired.",
      rk_m3: "Silver", rk_m6: "Gold", rk_y1: "Diamond"
    },
  };
  const t = k => (T[lang()] && T[lang()][k]) || T.en[k] || k;

  const configured = /^https:\/\//i.test(AUTH.url) && AUTH.anonKey && window.supabase;
  let sb = null; if (configured) sb = window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  const CROWN = '<svg class="fm-crown" viewBox="0 0 32 24" aria-hidden="true"><path d="M3 8l6 5 7-9 7 9 6-5-3 13H6z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="3" cy="8" r="1.6" fill="currentColor"/><circle cx="16" cy="4" r="1.6" fill="currentColor"/><circle cx="29" cy="8" r="1.6" fill="currentColor"/></svg>';
  const PIN = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  let session = null, ok = null, isAdm = false, posts = [], interest = false, view = { id: null }, tab = "talk", err = "", busy = false, setupMissing = false, state = "loading", newCount = 0, seenAt = 0, sig = "";
  const drafts = {};

  const ago = iso => {
    const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
    if (s < 45) return t("ago");
    try { const f = new Intl.RelativeTimeFormat(lang() === "vi" ? "vi" : "en", { numeric: "auto" }); if (s < 3600) return f.format(-Math.round(s / 60), "minute"); if (s < 86400) return f.format(-Math.round(s / 3600), "hour"); return f.format(-Math.round(s / 86400), "day"); } catch (e) { return new Date(iso).toLocaleDateString(); }
  };
  const left = p => {
    if (p.keep) return `<span class="fm-keep">${esc(t("kept"))}</span>`;
    const d = Math.ceil(30 - (Date.now() - new Date(p.created_at).getTime()) / 864e5);
    return `<span class="fm-left">${esc(d <= 0 ? t("leftT") : fill(t("left"), { n: d }))}</span>`;
  };
  const text = s => esc(s).replace(/\n/g, "<br>");
  const who = p => `<span class="fm-who${p.is_staff ? " is-staff" : ""}"><b>${esc(p.author_name)}</b>${p.is_staff ? `<i class="fm-badge">${esc(t("staff"))}</i>` : (p.author_tier ? `<i class="fm-tier" data-t="${esc(p.author_tier)}">${esc(t("rk_" + p.author_tier))}</i>` : "")}</span>`;
  const repliesOf = id => posts.filter(p => p.parent_id === id).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const lastAct = p => Math.max(new Date(p.created_at).getTime(), ...repliesOf(p.id).map(r => new Date(r.created_at).getTime()));
  const mapErr = e => { const m = String((e && e.message) || ""); if (/quá nhanh/.test(m)) return t("eFast"); if (/1 đến 3000/.test(m)) return t("eLen"); if (/tiêu đề|Tiêu đề/.test(m)) return t("eTitle"); return t("errPost"); };

  /* ---------- giao diện ---------- */
  function lockedView(kind) {
    const rows = [0, 1, 2].map(i => `<div class="fm-ghost" style="--i:${i}"><b></b><i></i><i></i></div>`).join("");
    const cta = kind === "guest"
      ? `<p class="fm-lock-g">${esc(t("lockG"))}</p><button type="button" class="fm-btn fm-btn-gold js-login">${esc(t("signIn"))}</button>`
      : `<p class="fm-lock-g">${esc(t("lockN"))}</p><p class="fm-lock-d">${esc(t("lockD"))}</p>${interest ? `<p class="fm-ok">${esc(t("notified"))}</p>` : `<button type="button" class="fm-btn fm-btn-gold" data-act="interest">${esc(t("notify"))}</button>`}`;
    return `<div class="fm-wrap is-locked">${bg()}
      <header class="fm-head"><div class="fm-crest">${CROWN}</div><div><h1 class="fm-title">${esc(t("title"))}</h1><p class="fm-sub">${esc(t("sub"))}</p></div></header>
      <div class="fm-lock"><div class="fm-lock-card">${CROWN}<h2>${esc(t("lockT"))}</h2><ul class="fm-feat"><li>${esc(t("f1"))}</li><li>${esc(t("f2"))}</li><li>${esc(t("f3"))}</li></ul>${cta}${err ? `<p class="fm-err" role="alert">${esc(err)}</p>` : ""}</div><div class="fm-ghosts" aria-hidden="true">${rows}</div></div>
      ${session ? `<p class="fm-foot"><button type="button" class="fm-link" data-act="out">${esc(t("out"))}</button></p>` : ""}</div>`;
  }
  const bg = () => '<div class="fm-bg" aria-hidden="true"><i class="fm-aur a1"></i><i class="fm-aur a2"></i></div>';

  function composer(kind, parent) {
    const key = kind + (parent || "");
    const d = drafts[key] || { title: "", body: "", pin: false };
    const isReply = kind === "reply";
    return `<form class="fm-comp${isReply ? " is-reply" : ""}" data-form="${kind}" data-parent="${parent || ""}" novalidate>
      ${isReply ? "" : `<input class="fm-in" name="title" maxlength="120" autocomplete="off" placeholder="${esc(t("ttl"))}" value="${esc(d.title)}">`}
      <textarea class="fm-in" name="body" maxlength="3000" rows="${isReply ? 3 : 4}" placeholder="${esc(isReply ? t("yourReply") : t("body"))}">${esc(d.body)}</textarea>
      <div class="fm-comp-r">${kind === "announce" ? `<label class="fm-chk"><input type="checkbox" name="pin"${d.pin ? " checked" : ""}> ${esc(t("pin"))}</label>` : "<span></span>"}<button type="submit" class="fm-btn fm-btn-gold"${busy ? " disabled" : ""}>${esc(busy ? t("posting") : isReply ? t("reply") : t("post"))}</button></div>
      ${err && kind === (view.id ? "reply" : tab === "announce" ? "announce" : "thread") ? `<p class="fm-err" role="alert">${esc(err)}</p>` : ""}</form>`;
  }
  function rowHtml(p) {
    const n = repliesOf(p.id).length;
    return `<li><button type="button" class="fm-row${p.pinned ? " is-pinned" : ""}${p.is_staff ? " is-staff" : ""}" data-open="${p.id}">
      <span class="fm-row-t">${p.pinned ? `<span class="fm-pin">${PIN}${esc(t("pinned"))}</span>` : ""}<b>${esc(p.title || "")}</b></span>
      <span class="fm-row-m">${who(p)}<span>${esc(ago(p.created_at))}</span>${left(p)}<span class="fm-cnt">${esc(n === 1 ? t("reply1") : fill(t("replies"), { n }))}</span></span></button></li>`;
  }
  function threadList() {
    const kind = tab === "announce" ? "announce" : "thread";
    const list = posts.filter(p => p.kind === kind).sort((a, b) => (b.pinned - a.pinned) || (lastAct(b) - lastAct(a)));
    return list.length ? `<ul class="fm-list">${list.map(rowHtml).join("")}</ul>` : `<p class="fm-empty">${esc(kind === "announce" ? t("emptyA") : t("emptyT"))}</p>`;
  }
  function postCard(p, opt) {
    const mine = session && p.user_id === session.user.id, canDel = isAdm || (mine && !p.keep);
    return `<article class="fm-post${p.is_staff ? " is-staff" : ""}${opt && opt.root ? " is-root" : ""}" id="p${p.id}">
      <header>${who(p)}<span class="fm-time">${esc(ago(p.created_at))}</span>${left(p)}</header>
      <div class="fm-body">${text(p.body)}</div>
      <footer>${isAdm && opt && opt.root ? `<button type="button" class="fm-link" data-pin="${p.id}">${esc(p.pinned ? t("unpin") : t("pinB"))}</button>` : ""}${canDel ? `<button type="button" class="fm-link fm-danger" data-del="${p.id}">${esc(t("delete"))}</button>` : ""}</footer></article>`;
  }
  function threadView() {
    const p = posts.find(x => x.id === view.id);
    if (!p) { view.id = null; return loungeBody(); }
    return `<button type="button" class="fm-back" data-act="back">${esc(t("back"))}</button>
      <h2 class="fm-th">${p.pinned ? `<span class="fm-pin">${PIN}${esc(t("pinned"))}</span>` : ""}${esc(p.title || "")}</h2>
      ${postCard(p, { root: true })}
      <div class="fm-replies">${repliesOf(p.id).map(r => postCard(r)).join("")}</div>
      ${composer("reply", p.id)}`;
  }
  function loungeBody() {
    return `<div class="fm-tabs" role="tablist"><button type="button" role="tab" class="${tab === "announce" ? "on" : ""}" aria-selected="${tab === "announce"}" data-tab="announce">${esc(t("tabA"))}</button><button type="button" role="tab" class="${tab === "talk" ? "on" : ""}" aria-selected="${tab === "talk"}" data-tab="talk">${esc(t("tabT"))}</button></div>
      ${tab === "announce" ? (isAdm ? `<details class="fm-new"><summary>${esc(t("newAnn"))}</summary>${composer("announce")}</details>` : "") : `<details class="fm-new"><summary>${esc(t("newThread"))}</summary>${composer("thread")}</details>`}
      ${threadList()}`;
  }
  function loungeView() {
    return `<div class="fm-wrap">${bg()}
      <header class="fm-head"><div class="fm-crest">${CROWN}</div><div class="fm-head-t"><h1 class="fm-title">${esc(t("title"))}</h1><p class="fm-sub">${esc(t("sub"))}</p></div>
        <div class="fm-head-r">${newCount > 0 ? `<span class="fm-new-chip">${esc(fill(t("newN"), { n: newCount }))}</span>` : ""}<button type="button" class="fm-link" data-act="out">${esc(t("out"))}</button></div></header>
      <p class="fm-note">${esc(t("note"))}</p>
      <div class="fm-main">${view.id ? threadView() : loungeBody()}</div></div>`;
  }
  function paint() {
    if (!configured) { root.innerHTML = `<div class="fm-wrap"><p class="fm-empty">${esc(t("setup"))}</p></div>`; return; }
    if (state === "loading") { root.innerHTML = `<div class="fm-wrap">${bg()}<p class="fm-empty">${esc(t("loading"))}</p></div>`; return; }
    if (setupMissing) { root.innerHTML = `<div class="fm-wrap">${bg()}<p class="fm-empty">${esc(t("setup"))}</p></div>`; return; }
    root.innerHTML = !session ? lockedView("guest") : !ok ? lockedView("nopass") : loungeView();
    $$(".js-login", root).forEach(b => b.addEventListener("click", login));
    const open = $("details.fm-new", root); if (open && (drafts.thread || drafts.announce) && (drafts.thread?.body || drafts.thread?.title || drafts.announce?.body)) open.open = true;
  }

  /* ---------- dữ liệu ---------- */
  async function loadPosts() {
    const r = await sb.from("forum_posts").select("*").order("created_at", { ascending: false }).limit(500);
    if (r.error) { err = t("loadErr"); return false; }
    posts = r.data || []; sig = posts.length + ":" + (posts[0] && posts[0].id) + ":" + posts.map(p => p.pinned ? 1 : 0).join("");
    return true;
  }
  async function load() {
    const { data: s } = await sb.auth.getSession(); session = s && s.session; ok = null; isAdm = false; posts = []; err = ""; setupMissing = false;
    if (!session) { ok = false; state = "ready"; paint(); return; }
    const [fo, ad, wl] = await Promise.all([sb.rpc("forum_ok"), sb.rpc("is_admin"), sb.from("forum_waitlist").select("user_id").maybeSingle()]);
    if (fo.error) { setupMissing = true; state = "ready"; paint(); return; }
    ok = fo.data === true; isAdm = !!(ad && ad.data === true); interest = !!(wl && wl.data);
    if (ok) {
      try { seenAt = Number(localStorage.getItem("fm_seen_" + session.user.id) || 0); } catch (e) { }
      await loadPosts();
      newCount = posts.filter(p => p.user_id !== session.user.id && new Date(p.created_at).getTime() > seenAt && seenAt > 0).length;
      try { if (sessionStorage.getItem("fm_purged") !== "1") { sessionStorage.setItem("fm_purged", "1"); sb.rpc("forum_purge"); } } catch (e) { }   // dọn dẹp bài quá 30 ngày (bài quá hạn đã bị ẩn từ trước)
      setTimeout(() => { try { localStorage.setItem("fm_seen_" + session.user.id, String(Date.now())); } catch (e) { } }, 3000);
    }
    state = "ready"; paint();
  }
  async function login() { err = ""; const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: new URL(AUTH.redirectPath, location.href).href } }); if (error) { err = error.message; paint(); } }

  async function submitForm(form) {
    if (busy) return;
    const kind = form.dataset.form, parent = form.dataset.parent ? Number(form.dataset.parent) : null, key = kind + (parent || "");
    const title = form.elements.title ? form.elements.title.value.trim() : "", body = form.elements.body.value.trim(), pin = !!(form.elements.pin && form.elements.pin.checked);
    if (!body) { err = t("eLen"); paint(); return; }
    busy = true; err = ""; drafts[key] = { title, body, pin }; paint();
    const row = { user_id: session.user.id, kind, parent_id: parent, title: kind === "reply" ? null : title, body };
    if (kind === "announce" && pin) row.pinned = true;
    const r = await sb.from("forum_posts").insert(row).select().single();
    busy = false;
    if (r.error || !r.data) { err = mapErr(r.error); paint(); return; }
    posts.unshift(r.data); delete drafts[key]; err = "";
    if (kind === "thread" || kind === "announce") view.id = r.data.id;
    paint();
  }
  async function delPost(id) {
    if (!window.confirm(t("del"))) return;
    const r = await sb.from("forum_posts").delete().eq("id", id).select("id");
    if (r.error || !r.data || !r.data.length) { err = t("errPost"); paint(); return; }
    const gone = new Set([id]); posts.filter(p => p.parent_id === id).forEach(p => gone.add(p.id));
    posts = posts.filter(p => !gone.has(p.id)); if (gone.has(view.id)) view.id = null; paint();
  }
  async function togglePin(id) {
    const p = posts.find(x => x.id === id); if (!p) return;
    const r = await sb.from("forum_posts").update({ pinned: !p.pinned }).eq("id", id).select().single();
    if (!r.error && r.data) { Object.assign(p, r.data); paint(); }
  }
  async function interestIn() {
    const r = await sb.from("forum_waitlist").insert({ user_id: session.user.id, email: session.user.email });
    if (r.error && !/duplicate|23505/.test(String(r.error.message || r.error.code))) { err = t("errPost"); paint(); return; }
    interest = true; err = ""; paint();
  }

  root.addEventListener("click", e => {
    const el = e.target.closest("[data-open],[data-tab],[data-act],[data-del],[data-pin]"); if (!el) return;
    if (el.dataset.open) { view.id = Number(el.dataset.open); err = ""; paint(); window.scrollTo({ top: root.offsetTop - 80, behavior: "smooth" }); }
    else if (el.dataset.tab) { tab = el.dataset.tab; view.id = null; err = ""; paint(); }
    else if (el.dataset.del) delPost(Number(el.dataset.del));
    else if (el.dataset.pin) togglePin(Number(el.dataset.pin));
    else if (el.dataset.act === "back") { view.id = null; err = ""; paint(); }
    else if (el.dataset.act === "out") sb.auth.signOut();
    else if (el.dataset.act === "interest") interestIn();
  });
  root.addEventListener("submit", e => { const f = e.target.closest("form[data-form]"); if (!f) return; e.preventDefault(); submitForm(f); });
  root.addEventListener("input", e => {   // giữ bản nháp khi trang vẽ lại
    const f = e.target.closest("form[data-form]"); if (!f) return;
    const kind = f.dataset.form, key = kind + (f.dataset.parent || "");
    drafts[key] = { title: f.elements.title ? f.elements.title.value : "", body: f.elements.body.value, pin: !!(f.elements.pin && f.elements.pin.checked) };
  });

  new MutationObserver(() => paint()).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  if (!configured) { paint(); return; }
  sb.auth.onAuthStateChange(ev => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") load(); });
  paint(); load();
  // làm mới nhẹ mỗi 25 giây khi tab đang mở, không vẽ lại lúc bạn đang gõ
  setInterval(async () => {
    if (document.hidden || !ok || busy || !session || state !== "ready") return;
    const a = document.activeElement; if (a && root.contains(a) && /^(TEXTAREA|INPUT)$/.test(a.tagName)) return;
    const before = sig; if (await loadPosts() && sig !== before) paint();
  }, 25000);
})();
