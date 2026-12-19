/* Supreme Lounge: diễn đàn nhỏ cho thành viên Supreme.
   Quyền vào và quyền đăng do MÁY CHỦ cưỡng chế (quy tắc bảo mật của cơ sở dữ liệu, schema-v11 và v12); trang này chỉ hiển thị.
   Bài của người dùng tự xóa sau 30 ngày. Bài của quản trị viên được giữ lại. Nội dung luôn hiển thị dưới dạng văn bản (không chèn HTML);
   riêng bài của quản trị viên hỗ trợ **in đậm** và liên kết https://. */
(function () {
  "use strict";
  const AUTH = { url: "https://qgmobyxanpfoclgpfwvm.supabase.co", anonKey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71", redirectPath: "forum.html" };
  const IMG_BUCKET = "forum-images", MAX_IMG = 4, MAX_RAW = 8 * 1024 * 1024, OK_TYPES = ["image/jpeg", "image/png", "image/webp"];
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k]);
  const root = $("#fmRoot"); if (!root) return;
  let people = {};

  const T = {
    vi: {
      classT: "Vào khu thành viên", myProfile: "Hồ sơ của tôi", admSig: "ADMIN · WISTONE CAPITAL", seeProfile: "Xem hồ sơ", classD: "Video riêng tư qua link ADMIN gửi, cộng đồng và quyền lợi Supreme.",
      title: "Supreme Lounge", sub: "Nơi dành riêng cho thành viên Supreme: thông báo từ WISTONE CAPITAL và thảo luận giữa các thành viên.",
      loading: "Đang tải…", setup: "Diễn đàn chưa được cài đặt xong. Quản trị viên cần chạy supabase/schema-v11-forum.sql và schema-v12-admin-posts.sql.", loadErr: "Không tải được diễn đàn. Vui lòng thử lại.",
      lockT: "Supreme Lounge chỉ dành cho thành viên", lockG: "Đăng nhập để tiếp tục", signIn: "Đăng nhập bằng Google",
      lockN: "Tài khoản của bạn chưa có quyền Supreme. Chọn một gói bên dưới để mở khóa ngay.", lockD: "Đây là quyền truy cập riêng, tách biệt với các gói thư viện. Khi mở đăng ký, bạn sẽ đăng ký tại đây.",
      f1: "Thông báo trực tiếp từ đội ngũ WISTONE CAPITAL", f2: "Thảo luận riêng giữa các thành viên Supreme", f3: "Bài của bạn tự dọn sau 30 ngày; tin của quản trị viên được giữ lại",
      notify: "Báo cho tôi khi mở đăng ký", notified: "Đã ghi nhận. Chúng tôi sẽ báo khi mở đăng ký Supreme.", out: "Đăng xuất",
      tabA: "Thông báo", tabT: "Thảo luận", note: "Bài của thành viên tự xóa sau 30 ngày. Tin của quản trị viên được giữ lại. Đây là nội dung giáo dục, không phải lời khuyên đầu tư; không đăng mời gọi đầu tư hay quảng cáo.",
      newN: "{n} bài mới từ lần ghé trước", emptyA: "Chưa có thông báo nào.", emptyT: "Chưa có chủ đề nào. Hãy mở chủ đề đầu tiên.",
      newThread: "Mở chủ đề mới", ttl: "Tiêu đề", body: "Nội dung", post: "Đăng", posting: "Đang đăng…",
      reply: "Trả lời", replies: "{n} trả lời", reply1: "1 trả lời", back: "← Quay lại", delete: "Xóa", del: "Bạn chắc chắn muốn xóa bài này?", pinB: "Ghim", unpin: "Bỏ ghim",
      admin: "ADMIN", kept: "Được giữ lại", left: "Tự xóa sau {n} ngày", leftT: "Tự xóa trong hôm nay", pinned: "Đã ghim", yourReply: "Viết trả lời…", errPost: "Không đăng được. Vui lòng thử lại.",
      eFast: "Bạn đăng quá nhanh, vui lòng chờ một chút.", eLen: "Nội dung phải từ 1 đến 3000 ký tự.", eTitle: "Tiêu đề phải từ 3 đến 120 ký tự.", ago: "vừa xong",
      rk_m3: "Bạc", rk_m6: "Vàng", rk_y1: "Kim cương",
      cT: "Đăng bài mới", cSub: "Viết nội dung, thêm ảnh, rồi đăng. Bật gắn tag để nhắc mọi thành viên xem bài.", cTitle: "Tiêu đề bài viết", cBody: "Nội dung bài viết…", cHint: "In đậm: **chữ**. Liên kết bắt đầu bằng https:// tự thành link.",
      cAdd: "Thêm ảnh", cAddH: "JPG, PNG hoặc WebP, tối đa {n} ảnh. Ảnh được tự nén trước khi tải lên.", cRemove: "Bỏ ảnh", cTag: "Gắn tag @everyone: nhắc mọi thành viên Supreme xem bài này", cPin: "Ghim lên đầu",
      cPrev: "Xem trước", cEdit: "Quay lại soạn", cPub: "Đăng bài", cUp: "Đang tải ảnh {a}/{b}…", cImgErr: "Ảnh không hợp lệ (JPG, PNG hoặc WebP, tối đa 8MB).", cMax: "Tối đa {n} ảnh mỗi bài.", cImgFail: "Không tải được ảnh lên. Vui lòng thử lại.", cNoTitle: "Hãy nhập tiêu đề (ít nhất 3 ký tự).", cDone: "Đã đăng bài.",
      every: "@everyone", tagged: "ADMIN đã gắn tag bạn trong {n} bài chưa xem", tagOpen: "Mở", eEdit: "Sửa", eSave: "Lưu", eCancel: "Hủy", eDone: "Đã lưu.", zoomX: "Đóng"
    },
    en: {
      classT: "Open the member area", myProfile: "My profile", admSig: "ADMIN · WISTONE CAPITAL", seeProfile: "View profile", classD: "Private videos via the ADMIN link, community and Supreme benefits.", title: "Supreme Lounge", sub: "A space reserved for Supreme members: announcements from WISTONE CAPITAL and discussion between members.",
      loading: "Loading…", setup: "The forum is not fully set up yet. An administrator needs to run supabase/schema-v11-forum.sql and schema-v12-admin-posts.sql.", loadErr: "Could not load the forum. Please try again.",
      lockT: "A space reserved for Supreme members", lockG: "Sign in to continue", signIn: "Sign in with Google",
      lockN: "Your account does not have Supreme access yet.", lockD: "This is a separate access, independent from the library plans. When registration opens, you will register here.",
      f1: "Announcements straight from WISTONE CAPITAL", f2: "Discussion between Supreme members", f3: "Your posts clear after 30 days; admin posts are kept",
      notify: "Notify me when registration opens", notified: "Noted. We will let you know when Supreme registration opens.", out: "Sign out",
      tabA: "Announcements", tabT: "Discussions", note: "Member posts are removed automatically after 30 days. Admin posts are kept. Content is educational, not investment advice; no solicitations or advertising.",
      newN: "{n} new since your last visit", emptyA: "No announcements yet.", emptyT: "No topics yet. Start the first one.",
      newThread: "Start a new topic", ttl: "Title", body: "Message", post: "Post", posting: "Posting…",
      reply: "Reply", replies: "{n} replies", reply1: "1 reply", back: "← Back", delete: "Delete", del: "Delete this post?", pinB: "Pin", unpin: "Unpin",
      admin: "ADMIN", kept: "Kept", left: "Removed in {n} days", leftT: "Removed today", pinned: "Pinned", yourReply: "Write a reply…", errPost: "Could not post. Please try again.",
      eFast: "You are posting too fast, please wait a moment.", eLen: "Messages must be 1 to 3000 characters.", eTitle: "The title must be 3 to 120 characters.", ago: "just now",
      rk_m3: "Silver", rk_m6: "Gold", rk_y1: "Diamond",
      cT: "Create a post", cSub: "Write your message, add images, then publish. Turn on tagging to remind every member to read it.", cTitle: "Post title", cBody: "Write your post…", cHint: "Bold: **text**. Links starting with https:// become clickable.",
      cAdd: "Add images", cAddH: "JPG, PNG or WebP, up to {n} images. Images are compressed automatically before upload.", cRemove: "Remove image", cTag: "Tag @everyone: remind every Supreme member to read this post", cPin: "Pin to top",
      cPrev: "Preview", cEdit: "Back to editing", cPub: "Publish", cUp: "Uploading image {a}/{b}…", cImgErr: "Invalid image (JPG, PNG or WebP, up to 8MB).", cMax: "Up to {n} images per post.", cImgFail: "Could not upload the image. Please try again.", cNoTitle: "Enter a title (at least 3 characters).", cDone: "Post published.",
      every: "@everyone", tagged: "ADMIN tagged you in {n} unread post(s)", tagOpen: "Open", eEdit: "Edit", eSave: "Save", eCancel: "Cancel", eDone: "Saved.", zoomX: "Close"
    },
  };
  const t = k => (T[lang()] && T[lang()][k]) || T.en[k] || k;

  const configured = /^https:\/\//i.test(AUTH.url) && AUTH.anonKey && window.supabase;
  let sb = null; if (configured) sb = window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) });
  if (sb && window.WC) WC.sb = sb;   // notify.js (chuông thông báo) dùng chung phiên này
  const CROWN = '<svg class="fm-crown" viewBox="0 0 32 24" aria-hidden="true"><path d="M3 8l6 5 7-9 7 9 6-5-3 13H6z" fill="currentColor" fill-opacity=".25" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="3" cy="8" r="1.6" fill="currentColor"/><circle cx="16" cy="4" r="1.6" fill="currentColor"/><circle cx="29" cy="8" r="1.6" fill="currentColor"/></svg>';
  const PIN = '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3zM12 14v7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const SHIELD = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M8.5 12l2.5 2.5L15.5 9.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const IMG_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="10" r="1.8" fill="currentColor"/><path d="M4 18l5.5-5.5 4 4 2.5-2.5L21 18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';

  let session = null, ok = null, isAdm = false, posts = [], interest = false, view = { id: null }, tab = "talk", err = "", note = "", busy = false, setupMissing = false, state = "loading", newCount = 0, seenAt = 0, sig = "";
  let unread = [], readSet = new Set(), imgUrls = {}, imgSignedAt = 0, adminImgs = [], preview = false, editing = null, upMsg = "";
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
  /* Văn bản thành viên: chỉ chữ thuần. Văn bản quản trị viên: thêm **đậm** và liên kết https:// (đã thoát HTML trước nên an toàn). */
  const plain = s => esc(s).replace(/\n/g, "<br>");
  const rich = s => esc(s).replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>").replace(/(https:\/\/[^\s<>"']+)/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer nofollow">${u}</a>`).replace(/\n/g, "<br>");
  const bodyHtml = p => (p.is_staff ? rich(p.body) : plain(p.body));
  const P = () => (window.WC && WC.profile) || null;
  const person = p => people[p.user_id] || { user_id: p.user_id, display_name: p.author_name, is_admin: p.is_staff, tier: p.author_tier, plan: null, exp: 0 };
  const rkCls = p => (P() ? P().rank(person(p)).cls : "");
  /* tên người viết: ảnh đại diện + tên có hiệu ứng theo cấp + huy hiệu. Trong dòng danh sách (vốn là một nút) thì không lồng nút. */
  const who = (p, btn) => {
    const pr = person(p), cls = rkCls(p), pf = P();
    const inner = `${pf ? pf.avatarHtml(pr, btn ? 38 : 26) : ""}<span class="fm-who-t"><b class="pf-name ${cls}">${esc(pr.is_admin ? "WISTONE" : pr.display_name || p.author_name)}</b><span class="fm-who-b">${pf ? pf.badges(pr) : (p.is_staff ? `<i class="fm-badge fm-adm">${SHIELD}${esc(t("admin"))}</i>` : "")}</span></span>`;
    return `<span class="fm-who${p.is_staff ? " is-staff" : ""}">${btn ? `<button type="button" class="pf-who-btn" data-person="${esc(p.user_id)}" title="${esc(t("seeProfile"))}">${inner}</button>` : inner}</span>`;
  };
  const repliesOf = id => posts.filter(p => p.parent_id === id).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const lastAct = p => Math.max(new Date(p.created_at).getTime(), ...repliesOf(p.id).map(r => new Date(r.created_at).getTime()));
  const isUnread = id => unread.some(u => u.id === id);
  const mapErr = e => { const m = String((e && e.message) || ""); if (/quá nhanh/.test(m)) return t("eFast"); if (/1 đến 3000/.test(m)) return t("eLen"); if (/tiêu đề|Tiêu đề/.test(m)) return t("eTitle"); return t("errPost"); };
  const storeUnread = () => { try { localStorage.setItem("wc_fm_unread", String(unread.length)); } catch (e) { } };

  /* ---------- ảnh ---------- */
  function imgsHtml(p) {
    const list = (p.images || []).filter(x => imgUrls[x]);
    if (!list.length) return "";
    return `<div class="fm-imgs n${list.length}">${list.map(x => `<button type="button" class="fm-img" data-zoom="${esc(x)}" aria-label="${esc(p.title || "")}"><img src="${esc(imgUrls[x])}" alt="" loading="lazy" decoding="async"></button>`).join("")}</div>`;
  }
  async function signImages() {
    const all = [...new Set(posts.flatMap(p => p.images || []))]; if (!all.length) return;
    const stale = Date.now() - imgSignedAt > 40 * 60 * 1000, need = stale ? all : all.filter(x => !imgUrls[x]); if (!need.length) return;
    try {
      const r = await sb.storage.from(IMG_BUCKET).createSignedUrls(need, 3600);
      (r.data || []).forEach(x => { if (x && x.signedUrl && !x.error) imgUrls[x.path] = x.signedUrl; });
      imgSignedAt = Date.now();
    } catch (e) { }
  }
  function openZoom(path) {
    const u = imgUrls[path]; if (!u) return;
    const box = document.createElement("div"); box.className = "fm-zoom"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
    box.innerHTML = `<button type="button" class="fm-zoom-x" aria-label="${esc(t("zoomX"))}">×</button><img src="${esc(u)}" alt="">`;
    const close = () => { box.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = e => { if (e.key === "Escape") close(); };
    box.addEventListener("click", close); document.addEventListener("keydown", onKey); document.body.appendChild(box);
  }
  /* Nén ảnh ngay trên máy: cạnh dài tối đa 1600px, WebP (hoặc JPEG nếu trình duyệt không hỗ trợ). */
  async function shrink(file) {
    const bmp = await new Promise((res, rej) => { const i = new Image(), u = URL.createObjectURL(file); i.onload = () => { URL.revokeObjectURL(u); res(i); }; i.onerror = () => { URL.revokeObjectURL(u); rej(new Error("img")); }; i.src = u; });
    const k = Math.min(1, 1600 / Math.max(bmp.naturalWidth, bmp.naturalHeight)), w = Math.max(1, Math.round(bmp.naturalWidth * k)), h = Math.max(1, Math.round(bmp.naturalHeight * k));
    const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise(res => c.toBlob(b => (b && b.type === "image/webp" ? res(b) : c.toBlob(res, "image/jpeg", 0.86)), "image/webp", 0.86));
    if (!blob) throw new Error("img");
    return blob;
  }
  async function addFiles(files) {
    err = "";
    for (const f of files) {
      if (adminImgs.length >= MAX_IMG) { err = fill(t("cMax"), { n: MAX_IMG }); break; }
      if (!OK_TYPES.includes(f.type) || f.size > MAX_RAW) { err = t("cImgErr"); continue; }
      try { const b = await shrink(f); adminImgs.push({ blob: b, url: URL.createObjectURL(b) }); } catch (e) { err = t("cImgErr"); }
    }
    paint();
  }

  /* ---------- giao diện ---------- */
  const bg = () => '<div class="fm-bg" aria-hidden="true"><i class="fm-aur a1"></i><i class="fm-aur a2"></i></div>';
  function lockedView(kind) {
    const rows = [0, 1, 2].map(i => `<div class="fm-ghost" style="--i:${i}"><b></b><i></i><i></i></div>`).join("");
    const cta = kind === "guest"
      ? `<p class="fm-lock-g">${esc(t("lockG"))}</p><button type="button" class="fm-btn fm-btn-gold js-login">${esc(t("signIn"))}</button>`
      : `<p class="fm-lock-g">${esc(t("lockN"))}</p><p class="fm-lock-d">${esc(t("lockD"))}</p>${interest ? `<p class="fm-ok">${esc(t("notified"))}</p>` : `<button type="button" class="fm-btn fm-btn-gold" data-act="interest">${esc(t("notify"))}</button>`}`;
    return `<div class="fm-wrap is-locked">${bg()}
      <header class="fm-head"><div class="fm-crest">${CROWN}</div><div><h1 class="fm-title">${esc(t("title"))}</h1><p class="fm-sub">${esc(t("sub"))}</p></div></header>
      <div class="fm-lock"><div class="fm-lock-card">${CROWN}<h2>${esc(t("lockT"))}</h2><ul class="fm-feat"><li>${esc(t("f1"))}</li><li>${esc(t("f2"))}</li><li>${esc(t("f3"))}</li></ul>${cta}${err ? `<p class="fm-err" role="alert">${esc(err)}</p>` : ""}</div><div class="fm-ghosts" aria-hidden="true">${rows}</div></div>
      <div id="spBar"></div><div id="spJoin"></div>
      ${session ? `<p class="fm-foot"><button type="button" class="fm-link" data-act="out">${esc(t("out"))}</button></p>` : ""}</div>`;
  }

  function composer(kind, parent) {
    const key = kind + (parent || "");
    const d = drafts[key] || { title: "", body: "" };
    const isReply = kind === "reply";
    return `<form class="fm-comp${isReply ? " is-reply" : ""}" data-form="${kind}" data-parent="${parent || ""}" novalidate>
      ${isReply ? "" : `<input class="fm-in" name="title" maxlength="120" autocomplete="off" placeholder="${esc(t("ttl"))}" value="${esc(d.title)}">`}
      <textarea class="fm-in" name="body" maxlength="3000" rows="${isReply ? 3 : 4}" placeholder="${esc(isReply ? t("yourReply") : t("body"))}">${esc(d.body)}</textarea>
      <div class="fm-comp-r"><span></span><button type="submit" class="fm-btn fm-btn-gold"${busy ? " disabled" : ""}>${esc(busy ? t("posting") : isReply ? t("reply") : t("post"))}</button></div>
      ${err && kind === (view.id ? "reply" : "thread") ? `<p class="fm-err" role="alert">${esc(err)}</p>` : ""}</form>`;
  }

  /* Khu soạn bài của ADMIN: nội dung, ảnh, gắn tag, ghim, xem trước, đăng. */
  function adminComposer() {
    const d = drafts.adminpost || { title: "", body: "", notify: true, pin: false };
    const tiles = adminImgs.map((x, i) => `<li class="fm-tile"><img src="${esc(x.url)}" alt=""><button type="button" class="fm-tile-x" data-rmimg="${i}" aria-label="${esc(t("cRemove"))}">×</button></li>`).join("");
    const full = adminImgs.length >= MAX_IMG;
    const prev = preview ? `<div class="fm-prev"><h3 class="fm-th">${d.pin ? `<span class="fm-pin">${PIN}${esc(t("pinned"))}</span>` : ""}${esc(d.title || "…")}${d.notify ? `<span class="fm-everyone">${esc(t("every"))}</span>` : ""}</h3><div class="fm-body">${rich(d.body)}</div>${adminImgs.length ? `<div class="fm-imgs n${adminImgs.length}">${adminImgs.map(x => `<span class="fm-img"><img src="${esc(x.url)}" alt=""></span>`).join("")}</div>` : ""}</div>` : "";
    return `<section class="fm-admin-comp"><header><span class="fm-adm-big">${SHIELD}${esc(t("admin"))}</span><div><h3>${esc(t("cT"))}</h3><p>${esc(t("cSub"))}</p></div></header>
      <form data-form="adminpost" novalidate>
        <div class="fm-edit-area"${preview ? " hidden" : ""}>
          <input class="fm-in" name="title" maxlength="120" autocomplete="off" placeholder="${esc(t("cTitle"))}" value="${esc(d.title)}">
          <textarea class="fm-in" name="body" maxlength="3000" rows="8" placeholder="${esc(t("cBody"))}">${esc(d.body)}</textarea>
          <p class="fm-hint">${esc(t("cHint"))}</p>
          <div class="fm-drop-w"><label class="fm-drop${full ? " is-full" : ""}" data-dropzone>${IMG_ICON}<span><b>${esc(t("cAdd"))}</b><small>${esc(fill(t("cAddH"), { n: MAX_IMG }))}</small></span><input type="file" name="files" accept="image/jpeg,image/png,image/webp" multiple hidden${full ? " disabled" : ""}></label>${tiles ? `<ul class="fm-tiles">${tiles}</ul>` : ""}</div>
        </div>
        ${prev}
        <div class="fm-opts"><label class="fm-chk fm-chk-tag"><input type="checkbox" name="notify"${d.notify ? " checked" : ""}> <span><b>${esc(t("every"))}</b> ${esc(t("cTag").replace(/^[^:]*:\s*/, ""))}</span></label><label class="fm-chk"><input type="checkbox" name="pin"${d.pin ? " checked" : ""}> ${esc(t("cPin"))}</label></div>
        <div class="fm-comp-r"><button type="button" class="fm-btn fm-btn-ghost" data-act="preview">${esc(preview ? t("cEdit") : t("cPrev"))}</button><button type="submit" class="fm-btn fm-btn-gold"${busy ? " disabled" : ""}>${esc(busy ? (upMsg || t("posting")) : t("cPub"))}</button></div>
        ${err && tab === "announce" && !view.id ? `<p class="fm-err" role="alert">${esc(err)}</p>` : ""}${note && tab === "announce" ? `<p class="fm-ok" role="status">${esc(note)}</p>` : ""}
      </form></section>`;
  }

  function chips(p) { return `${p.notify ? `<span class="fm-everyone" title="${esc(t("every"))}">${esc(t("every"))}</span>` : ""}`; }
  function rowHtml(p) {
    const n = repliesOf(p.id).length;
    return `<li><button type="button" class="fm-row ${rkCls(p)}${p.pinned ? " is-pinned" : ""}${p.is_staff ? " is-staff" : ""}${isUnread(p.id) ? " is-unread" : ""}" data-open="${p.id}">
      <span class="fm-row-t">${p.pinned ? `<span class="fm-pin">${PIN}${esc(t("pinned"))}</span>` : ""}<b>${esc(p.title || "")}</b>${chips(p)}${(p.images || []).length ? `<span class="fm-has-img" aria-hidden="true">${IMG_ICON}</span>` : ""}</span>
      <span class="fm-row-m">${who(p)}<span>${esc(ago(p.created_at))}</span>${left(p)}<span class="fm-cnt">${esc(n === 1 ? t("reply1") : fill(t("replies"), { n }))}</span></span></button></li>`;
  }
  function threadList() {
    const kind = tab === "announce" ? "announce" : "thread";
    const list = posts.filter(p => p.kind === kind).sort((a, b) => (b.pinned - a.pinned) || (lastAct(b) - lastAct(a)));
    return list.length ? `<ul class="fm-list">${list.map(rowHtml).join("")}</ul>` : `<p class="fm-empty">${esc(kind === "announce" ? t("emptyA") : t("emptyT"))}</p>`;
  }
  function postCard(p, opt) {
    const mine = session && p.user_id === session.user.id, canDel = isAdm || (mine && !p.keep), canEdit = isAdm && p.is_staff;
    if (editing === p.id) {
      return `<article class="fm-post is-staff is-edit" id="p${p.id}"><form class="fm-comp" data-form="edit" data-id="${p.id}" novalidate>
        ${p.title != null && p.kind !== "reply" ? `<input class="fm-in" name="title" maxlength="120" value="${esc(drafts["edit" + p.id] ? drafts["edit" + p.id].title : p.title)}">` : ""}
        <textarea class="fm-in" name="body" maxlength="3000" rows="7">${esc(drafts["edit" + p.id] ? drafts["edit" + p.id].body : p.body)}</textarea>
        <div class="fm-comp-r"><button type="button" class="fm-btn fm-btn-ghost" data-act="cancel-edit">${esc(t("eCancel"))}</button><button type="submit" class="fm-btn fm-btn-gold"${busy ? " disabled" : ""}>${esc(t("eSave"))}</button></div>${err ? `<p class="fm-err" role="alert">${esc(err)}</p>` : ""}</form></article>`;
    }
    const pr = person(p);
    return `<article class="fm-post ${rkCls(p)}${p.is_staff ? " is-staff" : ""}${opt && opt.root ? " is-root" : ""}" id="p${p.id}">
      <header>${who(p, true)}<span class="fm-time">${esc(ago(p.created_at))}</span>${left(p)}${chips(p)}</header>
      <div class="fm-body">${bodyHtml(p)}</div>${imgsHtml(p)}${pr.is_admin ? `<p class="fm-sig"><img src="img/logo-96.webp" alt="" width="22" height="22"><span>WISTONE</span><i>${esc(t("admSig"))}</i></p>` : ""}
      <footer>${canEdit ? `<button type="button" class="fm-link" data-edit="${p.id}">${esc(t("eEdit"))}</button>` : ""}${isAdm && opt && opt.root ? `<button type="button" class="fm-link" data-pin="${p.id}">${esc(p.pinned ? t("unpin") : t("pinB"))}</button>` : ""}${canDel ? `<button type="button" class="fm-link fm-danger" data-del="${p.id}">${esc(t("delete"))}</button>` : ""}</footer></article>`;
  }
  function threadView() {
    const p = posts.find(x => x.id === view.id);
    if (!p) { view.id = null; return loungeBody(); }
    return `<button type="button" class="fm-back" data-act="back">${esc(t("back"))}</button>
      <h2 class="fm-th">${p.pinned ? `<span class="fm-pin">${PIN}${esc(t("pinned"))}</span>` : ""}${esc(p.title || "")}${chips(p)}</h2>
      ${postCard(p, { root: true })}
      <div class="fm-replies">${repliesOf(p.id).map(r => postCard(r)).join("")}</div>
      ${composer("reply", p.id)}`;
  }
  function loungeBody() {
    const compose = tab === "announce" ? (isAdm ? adminComposer() : "") : `<details class="fm-new"><summary>${esc(t("newThread"))}</summary>${composer("thread")}</details>`;
    return `<div class="fm-tabs" role="tablist"><button type="button" role="tab" class="${tab === "announce" ? "on" : ""}" aria-selected="${tab === "announce"}" data-tab="announce">${esc(t("tabA"))}</button><button type="button" role="tab" class="${tab === "talk" ? "on" : ""}" aria-selected="${tab === "talk"}" data-tab="talk">${esc(t("tabT"))}</button></div>
      ${compose}${threadList()}`;
  }
  function taggedBanner() {
    if (!unread.length || view.id) return "";
    return `<div class="fm-tagged" role="status"><span class="fm-tag-i">@</span><div><b>${esc(fill(t("tagged"), { n: unread.length }))}</b><ul>${unread.slice(0, 5).map(u => `<li><button type="button" data-open="${u.id}">${esc(u.title || "")}<span>${esc(t("tagOpen"))} →</span></button></li>`).join("")}</ul></div></div>`;
  }
  function loungeView() {
    return `<div class="fm-wrap${isAdm ? " is-admin" : ""}">${bg()}
      <header class="fm-head"><div class="fm-crest">${CROWN}</div><div class="fm-head-t"><h1 class="fm-title">${esc(t("title"))}</h1><p class="fm-sub">${esc(t("sub"))}</p></div>
        <div class="fm-head-r">${isAdm ? `<span class="fm-adm-big">${SHIELD}${esc(t("admin"))}</span>` : ""}${newCount > 0 ? `<span class="fm-new-chip">${esc(fill(t("newN"), { n: newCount }))}</span>` : ""}${session && P() ? `<button type="button" class="fm-me" data-act="profile">${P().avatarHtml(people[session.user.id] || { display_name: P().name(), is_admin: isAdm }, 34)}<span>${esc(t("myProfile"))}</span></button>` : ""}<button type="button" class="fm-link" data-act="out">${esc(t("out"))}</button></div></header>
      <p class="fm-note">${esc(t("note"))}</p>
      <div id="spBar"></div>
      <a class="fm-class" href="learn.html"><span class="fm-class-i" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span><span><b>${esc(t("classT"))}</b><small>${esc(t("classD"))}</small></span><em aria-hidden="true">→</em></a>
      ${taggedBanner()}
      <div class="fm-main">${view.id ? threadView() : loungeBody()}</div></div>`;
  }
  function paint() {
    if (!configured) { root.innerHTML = `<div class="fm-wrap"><p class="fm-empty">${esc(t("setup"))}</p></div>`; return; }
    if (state === "loading") { root.innerHTML = `<div class="fm-wrap">${bg()}<p class="fm-empty">${esc(t("loading"))}</p></div>`; return; }
    if (setupMissing) { root.innerHTML = `<div class="fm-wrap">${bg()}<p class="fm-empty">${esc(t("setup"))}</p></div>`; return; }
    root.innerHTML = !session ? lockedView("guest") : !ok ? lockedView("nopass") : loungeView();
    $$(".js-login", root).forEach(b => b.addEventListener("click", login));
    if (window.WC && WC.supreme) { const c = { sb, session, lang: () => lang, login, reload: load }; WC.supreme.join($("#spJoin", root), c); WC.supreme.bar($("#spBar", root), c); }
    const open = $("details.fm-new", root); if (open && drafts.thread && (drafts.thread.body || drafts.thread.title)) open.open = true;
  }

  /* ---------- dữ liệu ---------- */
  async function loadPosts() {
    const r = await sb.from("forum_posts").select("*").order("created_at", { ascending: false }).limit(500);
    if (r.error) { err = t("loadErr"); return false; }
    posts = r.data || []; sig = posts.length + ":" + (posts[0] && posts[0].id) + ":" + posts.map(p => (p.pinned ? 1 : 0) + "" + (p.body || "").length).join("");
    await signImages();
    await loadPeople();
    return true;
  }
  async function loadPeople() {
    const ids = [...new Set(posts.map(p => p.user_id).concat(session ? [session.user.id] : []))].slice(0, 200);
    try { const r = await sb.rpc("forum_people", { p_ids: ids }); if (!r.error && Array.isArray(r.data)) { people = {}; r.data.forEach(x => { people[x.user_id] = x; }); } } catch (e) { }
    if (P() && session && people[session.user.id]) P().myRank = people[session.user.id];
  }
  async function loadUnread() {
    try { const r = await sb.rpc("forum_unread"); unread = r && !r.error && Array.isArray(r.data) ? r.data : []; } catch (e) { unread = []; }
    storeUnread();
  }
  async function load() {
    const { data: s } = await sb.auth.getSession(); session = s && s.session; ok = null; isAdm = false; posts = []; err = ""; setupMissing = false;
    if (!session) { ok = false; state = "ready"; paint(); return; }
    const [fo, ad, wl] = await Promise.all([sb.rpc("forum_ok"), sb.rpc("is_admin"), sb.from("forum_waitlist").select("user_id").maybeSingle()]);
    if (fo.error) { setupMissing = true; state = "ready"; paint(); return; }
    ok = fo.data === true; isAdm = !!(ad && ad.data === true); interest = !!(wl && wl.data);
    if (isAdm && location.hash === "#post") tab = "announce";   // từ nút "Đăng bài mới" trên trang tài khoản
    const deep = /^#p=(\d+)$/.exec(location.hash);   // mở thẳng bài từ thông báo (notify.js)
    if (P()) { await P().load(sb, session); if (!P()._fmHooked) { P()._fmHooked = true; P().onChange(async () => { if (ok) { await loadPeople(); paint(); } }); } }
    if (ok) {
      try { seenAt = Number(localStorage.getItem("fm_seen_" + session.user.id) || 0); } catch (e) { }
      await Promise.all([loadPosts(), loadUnread()]);
      if (deep && posts.some(p => p.id === Number(deep[1]))) { view.id = Number(deep[1]); markRead(view.id); }
      newCount = posts.filter(p => p.user_id !== session.user.id && new Date(p.created_at).getTime() > seenAt && seenAt > 0).length;
      try { if (sessionStorage.getItem("fm_purged") !== "1") { sessionStorage.setItem("fm_purged", "1"); sb.rpc("forum_purge"); } } catch (e) { }   // dọn dẹp bài quá 30 ngày (bài quá hạn đã bị ẩn từ trước)
      setTimeout(() => { try { localStorage.setItem("fm_seen_" + session.user.id, String(Date.now())); } catch (e) { } try { if (window.WC && WC.own) WC.own.set(WC.notify && WC.notify.active ? { fs: Date.now() } : { fs: Date.now(), n: unread.length }); } catch (e) { } }, 3000);
    }
    state = "ready"; paint();
  }
  async function login() { err = ""; try { sessionStorage.setItem("wc_after", "forum.html"); } catch (e) { } const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.WC && WC.loginReturn ? WC.loginReturn("supreme") : new URL(AUTH.redirectPath, location.href).href } }); if (error) { err = error.message; paint(); } }

  async function markRead(id) {   // mở bài được gắn tag thì hết nhắc
    if (!isUnread(id)) return;
    unread = unread.filter(u => u.id !== id); storeUnread();
    try { await sb.from("forum_post_reads").upsert({ user_id: session.user.id, post_id: id }, { onConflict: "user_id,post_id", ignoreDuplicates: true }); } catch (e) { }
  }
  async function submitForm(form) {
    if (busy) return;
    const kind = form.dataset.form;
    if (kind === "adminpost") return publishAdmin(form);
    if (kind === "edit") return saveEdit(form);
    const parent = form.dataset.parent ? Number(form.dataset.parent) : null, key = kind + (parent || "");
    const title = form.elements.title ? form.elements.title.value.trim() : "", body = form.elements.body.value.trim();
    if (!body) { err = t("eLen"); paint(); return; }
    busy = true; err = ""; drafts[key] = { title, body }; paint();
    const r = await sb.from("forum_posts").insert({ user_id: session.user.id, kind, parent_id: parent, title: kind === "reply" ? null : title, body }).select().single();
    busy = false;
    if (r.error || !r.data) { err = mapErr(r.error); paint(); return; }
    posts.unshift(r.data); delete drafts[key]; err = "";
    if (kind === "thread") view.id = r.data.id;
    paint();
  }
  async function publishAdmin(form) {
    const title = form.elements.title.value.trim(), body = form.elements.body.value.trim(), notify = !!form.elements.notify.checked, pin = !!form.elements.pin.checked;
    drafts.adminpost = { title, body, notify, pin };
    if (title.length < 3) { err = t("cNoTitle"); preview = false; paint(); return; }
    if (!body) { err = t("eLen"); preview = false; paint(); return; }
    busy = true; err = ""; note = ""; upMsg = ""; paint();
    const paths = [];
    try {
      for (let i = 0; i < adminImgs.length; i++) {
        upMsg = fill(t("cUp"), { a: i + 1, b: adminImgs.length }); paint();
        const b = adminImgs[i].blob, ext = b.type === "image/webp" ? "webp" : "jpg", path = `${session.user.id}/${Date.now()}-${i}.${ext}`;
        const u = await sb.storage.from(IMG_BUCKET).upload(path, b, { contentType: b.type, upsert: false });
        if (u.error) throw new Error("upload");
        paths.push(path);
      }
      const row = { user_id: session.user.id, kind: "announce", title, body, images: paths, notify };
      if (pin) row.pinned = true;
      const r = await sb.from("forum_posts").insert(row).select().single();
      if (r.error || !r.data) throw Object.assign(new Error("insert"), { src: r.error });
      posts.unshift(r.data); await signImages();
      adminImgs.forEach(x => { try { URL.revokeObjectURL(x.url); } catch (e) { } }); adminImgs = []; delete drafts.adminpost; preview = false;
      busy = false; upMsg = ""; err = ""; note = t("cDone"); view.id = r.data.id; paint();
    } catch (e) {
      if (paths.length) { try { await sb.storage.from(IMG_BUCKET).remove(paths); } catch (e2) { } }   // không để lại ảnh mồ côi khi đăng lỗi
      busy = false; upMsg = ""; err = e.message === "upload" ? t("cImgFail") : mapErr(e.src); preview = false; paint();
    }
  }
  async function saveEdit(form) {
    const id = Number(form.dataset.id), p = posts.find(x => x.id === id); if (!p) return;
    const body = form.elements.body.value.trim(), title = form.elements.title ? form.elements.title.value.trim() : null;
    drafts["edit" + id] = { title: title == null ? "" : title, body };
    if (!body) { err = t("eLen"); paint(); return; }
    if (title != null && title.length < 3) { err = t("eTitle"); paint(); return; }
    busy = true; err = ""; paint();
    const upd = { body }; if (title != null) upd.title = title;
    const r = await sb.from("forum_posts").update(upd).eq("id", id).select().single();
    busy = false;
    if (r.error || !r.data) { err = mapErr(r.error); paint(); return; }
    Object.assign(p, r.data); delete drafts["edit" + id]; editing = null; err = ""; paint();
  }
  async function delPost(id) {
    if (!window.confirm(t("del"))) return;
    const target = posts.find(p => p.id === id), imgs = [(target && target.images) || []].flat();
    const r = await sb.from("forum_posts").delete().eq("id", id).select("id");
    if (r.error || !r.data || !r.data.length) { err = t("errPost"); paint(); return; }
    if (imgs.length) { try { await sb.storage.from(IMG_BUCKET).remove(imgs); } catch (e) { } }
    const gone = new Set([id]); posts.filter(p => p.parent_id === id).forEach(p => gone.add(p.id));
    posts = posts.filter(p => !gone.has(p.id)); unread = unread.filter(u => !gone.has(u.id)); storeUnread(); if (gone.has(view.id)) view.id = null; paint();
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

  window.addEventListener("hashchange", () => { const d = /^#p=(\d+)$/.exec(location.hash); if (d && ok && posts.some(p => p.id === Number(d[1]))) { view.id = Number(d[1]); editing = null; markRead(view.id); paint(); window.scrollTo({ top: root.offsetTop - 80, behavior: "smooth" }); } });
  root.addEventListener("click", e => {
    const pe = e.target.closest("[data-person]"); if (pe && P()) { const id = pe.dataset.person; P().view(people[id] || person(posts.find(x => x.user_id === id) || { user_id: id })); return; }
    const pa = e.target.closest('[data-act="profile"]'); if (pa && P()) { P().edit(); return; }
    const el = e.target.closest("[data-open],[data-tab],[data-act],[data-del],[data-pin],[data-zoom],[data-rmimg],[data-edit]"); if (!el) return;
    if (el.dataset.open) { view.id = Number(el.dataset.open); err = ""; note = ""; editing = null; markRead(view.id); paint(); window.scrollTo({ top: root.offsetTop - 80, behavior: "smooth" }); }
    else if (el.dataset.tab) { tab = el.dataset.tab; view.id = null; err = ""; note = ""; paint(); }
    else if (el.dataset.del) delPost(Number(el.dataset.del));
    else if (el.dataset.pin) togglePin(Number(el.dataset.pin));
    else if (el.dataset.zoom) openZoom(el.dataset.zoom);
    else if (el.dataset.rmimg !== undefined) { const i = Number(el.dataset.rmimg), x = adminImgs[i]; if (x) { try { URL.revokeObjectURL(x.url); } catch (e2) { } adminImgs.splice(i, 1); err = ""; paint(); } }
    else if (el.dataset.edit) { editing = Number(el.dataset.edit); err = ""; paint(); }
    else if (el.dataset.act === "cancel-edit") { editing = null; err = ""; paint(); }
    else if (el.dataset.act === "back") { view.id = null; err = ""; note = ""; editing = null; paint(); }
    else if (el.dataset.act === "preview") { const f = $("form[data-form=adminpost]", root); if (f) drafts.adminpost = { title: f.elements.title.value, body: f.elements.body.value, notify: f.elements.notify.checked, pin: f.elements.pin.checked }; preview = !preview; paint(); }
    else if (el.dataset.act === "out") (window.WC && WC.logout ? WC.logout(sb) : sb.auth.signOut());
    else if (el.dataset.act === "interest") interestIn();
  });
  root.addEventListener("submit", e => { const f = e.target.closest("form[data-form]"); if (!f) return; e.preventDefault(); submitForm(f); });
  root.addEventListener("change", e => { if (e.target.matches('input[type=file][name=files]')) { const fs = [...e.target.files]; e.target.value = ""; const f = $("form[data-form=adminpost]", root); if (f) drafts.adminpost = { title: f.elements.title.value, body: f.elements.body.value, notify: f.elements.notify.checked, pin: f.elements.pin.checked }; addFiles(fs); } });
  root.addEventListener("input", e => {   // giữ bản nháp khi trang vẽ lại
    const f = e.target.closest("form[data-form]"); if (!f) return;
    const kind = f.dataset.form;
    if (kind === "adminpost") drafts.adminpost = { title: f.elements.title.value, body: f.elements.body.value, notify: f.elements.notify.checked, pin: f.elements.pin.checked };
    else if (kind === "edit") drafts["edit" + f.dataset.id] = { title: f.elements.title ? f.elements.title.value : "", body: f.elements.body.value };
    else drafts[kind + (f.dataset.parent || "")] = { title: f.elements.title ? f.elements.title.value : "", body: f.elements.body.value };
  });
  ["dragover", "dragenter"].forEach(ev => root.addEventListener(ev, e => { const z = e.target.closest("[data-dropzone]"); if (z) { e.preventDefault(); z.classList.add("is-over"); } }));
  ["dragleave", "drop"].forEach(ev => root.addEventListener(ev, e => { const z = e.target.closest("[data-dropzone]"); if (z) z.classList.remove("is-over"); }));
  root.addEventListener("drop", e => { const z = e.target.closest("[data-dropzone]"); if (!z) return; e.preventDefault(); const f = $("form[data-form=adminpost]", root); if (f) drafts.adminpost = { title: f.elements.title.value, body: f.elements.body.value, notify: f.elements.notify.checked, pin: f.elements.pin.checked }; addFiles([...(e.dataTransfer ? e.dataTransfer.files : [])]); });

  new MutationObserver(() => paint()).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  if (!configured) { paint(); return; }
  sb.auth.onAuthStateChange(ev => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") load(); });
  paint(); load();
  // làm mới nhẹ mỗi 25 giây khi tab đang mở, không vẽ lại lúc bạn đang gõ
  setInterval(async () => {
    if (document.hidden || !ok || busy || !session || state !== "ready") return;
    const a = document.activeElement; if (a && root.contains(a) && /^(TEXTAREA|INPUT)$/.test(a.tagName)) return;
    const before = sig; if (await loadPosts()) { await loadUnread(); if (sig !== before) paint(); }
  }, 25000);
})();
