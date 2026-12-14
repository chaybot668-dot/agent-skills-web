/* WISTONE CAPITAL: hồ sơ cá nhân dùng chung cho khu thành viên, lớp học và Supreme Lounge.
   - WC.profile.load(sb, session): đọc hồ sơ của mình (tên gọi, ảnh đại diện, giới thiệu).
   - WC.profile.edit(): mở hộp sửa hồ sơ (tên, ảnh, nơi sống, giới thiệu). Ảnh được cắt vuông và nén 256px ngay trên máy trước khi tải lên.
   - WC.profile.view(person): xem thẻ hồ sơ của người khác (chỉ đọc) kèm cấp, gói và huy hiệu.
   - WC.profile.rank(person): tính lớp hiệu ứng (ADMIN, gói Supreme, cấp EXP) dùng chung cho mọi trang.
   Quyền thật do máy chủ quyết định (bảng profiles + kho avatars, xem supabase/schema-v23-profiles.sql). */
(function () {
  "use strict";
  const W = (window.WC = window.WC || {});
  const URL0 = "https://qgmobyxanpfoclgpfwvm.supabase.co";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const vi = () => document.documentElement.lang !== "en";
  const T = k => (vi() ? VI : EN)[k] || k;
  const VI = {
    title: "Hồ sơ của tôi", photo: "Ảnh đại diện", pick: "Chọn ảnh", rm: "Bỏ ảnh", name: "Tên gọi", nameH: "2 đến 40 ký tự. Tên này hiện trong lớp học và Supreme Lounge.",
    loc: "Nơi sống (tùy chọn)", bio: "Giới thiệu ngắn (tùy chọn)", bioH: "Tối đa 280 ký tự: bạn đầu tư theo phong cách nào, đang học gì…", email: "Email đăng nhập",
    out: "Đăng xuất", outSure: "Bấm lần nữa để đăng xuất", save: "Lưu hồ sơ", saving: "Đang lưu…", cancel: "Đóng", saved: "Đã lưu hồ sơ.", errName: "Tên gọi cần từ 2 đến 40 ký tự.", errImg: "Ảnh phải là JPG, PNG hoặc WebP.",
    errSetup: "Hồ sơ chưa được bật trên máy chủ: quản trị viên cần chạy supabase/schema-v23-profiles.sql.", errSave: "Không lưu được: ", errUp: "Không tải được ảnh: ",
    lv: "Cấp {n}", admin: "ADMIN", admNameH: "Tên và ảnh của ADMIN được cố định: WISTONE và logo thương hiệu.", lvTop: "Tối Thượng", lvTopT: "Cấp riêng của ADMIN, cao hơn mọi cấp thành viên", lvNames: ["Người mới", "Học việc", "Người quan sát", "Có kỷ luật", "Săn giá trị", "Chiến lược gia", "Bậc thầy dòng tiền", "Đại sư", "Huyền thoại"], joined: "Tham gia {d}", noBio: "Chưa có lời giới thiệu.", edit: "Sửa hồ sơ", exp: "{n} EXP",
    p_sp1: "Supreme", p_sp3: "Supreme Elite", p_spl: "Supreme Legacy", t_m3: "Academy Bạc", t_m6: "Academy Vàng", t_y1: "Academy Kim cương", member: "Thành viên", jn: "Nhật ký giao dịch", jnD: "Ghi lệnh, xem đường vốn, tỷ lệ thắng và sụt giảm của riêng bạn.", jnGo: "Mở", okGo: "Nhận ưu đãi", okK: "HOÀN PHÍ GIAO DỊCH · OKX",
  };
  const EN = {
    title: "My profile", photo: "Profile photo", pick: "Choose photo", rm: "Remove photo", name: "Display name", nameH: "2 to 40 characters. Shown in the classroom and Supreme Lounge.",
    loc: "Location (optional)", bio: "Short bio (optional)", bioH: "Up to 280 characters: your investing style, what you are learning…", email: "Sign-in email",
    out: "Sign out", outSure: "Click again to sign out", save: "Save profile", saving: "Saving…", cancel: "Close", saved: "Profile saved.", errName: "Display name must be 2 to 40 characters.", errImg: "Photo must be JPG, PNG or WebP.",
    errSetup: "Profiles are not enabled on the server yet: an admin needs to run supabase/schema-v23-profiles.sql.", errSave: "Could not save: ", errUp: "Could not upload photo: ",
    lv: "Level {n}", admin: "ADMIN", admNameH: "The ADMIN name and photo are fixed: WISTONE and the brand logo.", lvTop: "Supreme Founder", lvTopT: "ADMIN-only rank, above every member level", lvNames: ["Newcomer", "Apprentice", "Observer", "Disciplined", "Value hunter", "Strategist", "Cash-flow master", "Grandmaster", "Legend"], joined: "Joined {d}", noBio: "No bio yet.", edit: "Edit profile", exp: "{n} EXP",
    p_sp1: "Supreme", p_sp3: "Supreme Elite", p_spl: "Supreme Legacy", t_m3: "Academy Silver", t_m6: "Academy Gold", t_y1: "Academy Diamond", member: "Member", jn: "Trading journal", jnD: "Log trades and see your own equity curve, win rate and drawdown.", jnGo: "Open", okGo: "Claim offer", okK: "TRADING-FEE REBATE · OKX",
  };
  const ptRow = () => { const C = W.partnerCta, s = C ? C.state() : "none"; const vi = document.documentElement.lang !== "en";
    const k = s === "approved" ? (vi ? "ĐỐI TÁC WISTONE" : "WISTONE PARTNER") : (vi ? "KIẾM THÊM THU NHẬP" : "EARN EXTRA INCOME");
    const d = s === "approved" ? (vi ? "Xem mã giới thiệu, hoa hồng và các lần chi trả của bạn" : "See your referral code, commissions and payouts") : s === "pending" ? (vi ? "Đơn đối tác của bạn đang chờ duyệt" : "Your partner application is pending") : (C && C.fd && C.fd()) ? (vi ? `Còn ${C.fd().left}/${C.fd().slots} suất sáng lập: hoa hồng tối thiểu ${C.fd().pct}%` : `${C.fd().left}/${C.fd().slots} founding spots left: ${C.fd().pct}% minimum commission`) : (vi ? "Giới thiệu khách mới và nhận hoa hồng trên đơn họ thanh toán" : "Refer new customers and earn commission on what they pay");
    const b = s === "approved" ? (vi ? "Mở bảng điều khiển" : "Open dashboard") : s === "pending" ? (vi ? "Xem đơn" : "View") : (vi ? "Trở thành đối tác" : "Become a partner");
    return `<a class="pf-pt" href="${s === "none" ? "partner.html#apply" : "partner.html"}"><span><b>${esc(k)}</b><i>${esc(d)}</i></span><em>${esc(b)} →</em></a>`; };
  const okxRow = () => { const i = W.okx && W.okx.info && W.okx.info(); return i && i.open && i.join_link ? `<a class="pf-okx" href="${esc(i.join_link)}" target="_blank" rel="noopener noreferrer sponsored"><span><b>${esc(T("okK"))}</b><i>${esc(W.okx.line())}</i></span><em>${esc(T("okGo"))} →</em></a>` : ""; };
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k]);
  /* 9 cấp. EXP = bài học hoàn thành + điểm tương tác Lounge (máy chủ tính, có giới hạn mỗi ngày). Cấp 9 rất khó: 8.000 EXP. Giống learn.js */
  const RANKS = [0, 100, 300, 600, 1000, 1600, 2500, 4000, 8000];
  const ADMIN_NAME = "WISTONE", LOGO = "img/admin-avatar.webp";
  const lvName = n => (n >= 10 ? T("lvTop") : (T("lvNames")[n - 1]) || "");
  const levelOf = exp => { let r = 1; RANKS.forEach((x, i) => { if ((exp || 0) >= x) r = i + 1; }); return r; };

  let sb = null, session = null, me = null, listeners = [];
  const avatarUrl = p => (p ? `${URL0}/storage/v1/object/public/avatars/${p.split("/").map(encodeURIComponent).join("/")}` : "");
  const metaName = () => { const u = session && session.user || {}, m = u.user_metadata || {}; return m.full_name || m.name || (u.email ? u.email.split("@")[0] : ""); };
  let isAdm = false;
  const myName = () => (isAdm ? ADMIN_NAME : (me && me.display_name) || metaName());
  const disp = p => (p && p.is_admin ? ADMIN_NAME : (p && p.display_name) || T("member"));
  const initial = n => (String(n || "?").trim().charAt(0) || "?").toUpperCase();

  /* lớp hiệu ứng: admin > Legacy > Elite > Supreme > hạng Academy; cấp EXP tăng độ sáng */
  function rank(p) {
    p = p || {};
    const lv = levelOf(p.exp || 0);
    const role = p.is_admin ? "admin" : p.plan === "spl" ? "spl" : p.plan === "sp3" ? "sp3" : p.plan === "sp1" ? "sp1" : p.tier ? "t" + p.tier : "mem";
    const combo = !p.is_admin && p.plan && p.tier ? ` combo ac-t${p.tier}` : "";   // Supreme + Academy: khung xếp chồng
    return { role, lv, cls: `rk-${role} lv-${lv}${lv >= 9 ? " lv-hi lv-max" : lv >= 7 ? " lv-hi" : lv >= 4 ? " lv-mid" : ""}${combo}` };
  }
  function avatarHtml(p, size) {
    const r = rank(p), url = avatarUrl(p && p.avatar_path), nm = (p && p.display_name) || "?";
    if (p && p.is_admin) return `<span class="pf-av ${r.cls}" style="--s:${size || 36}px" aria-hidden="true"><img class="pf-logo" src="${LOGO}" alt="" decoding="async"></span>`;
    return `<span class="pf-av ${r.cls}" style="--s:${size || 36}px" aria-hidden="true">${url ? `<img src="${esc(url)}" alt="" loading="lazy" decoding="async">` : `<i>${esc(initial(nm))}</i>`}</span>`;
  }
  function badges(p) {
    const r = rank(p), out = [];
    if (p.is_admin) out.push(`<em class="pf-b pf-b-admin">${CROWN}${esc(T("admin"))}</em>`);
    if (!p.is_admin && p.plan) out.push(`<em class="pf-b pf-b-${esc(p.plan)}">${p.plan === "spl" ? DIAMOND : GEM}${esc(T("p_" + p.plan))}</em>`);
    if (!p.is_admin && p.tier) out.push(`<em class="pf-b pf-b-t${esc(p.tier)}">${BOOK}${esc(T("t_" + p.tier))}</em>`);
    if (p.is_admin) out.push(`<em class="pf-b pf-b-lv lv-top" title="${esc(T("lvTopT"))}">${STAR}${esc(T("lvTop"))}${STAR}</em>`);
    if (!p.is_admin) out.push(`<em class="pf-b pf-b-lv lv-${r.lv}" title="${esc(fill(T("lv"), { n: r.lv }))} · ${esc(fill(T("exp"), { n: p.exp || 0 }))}">${r.lv >= 9 ? STAR : ""}${esc(lvName(r.lv))}</em>`);
    return out.join("");
  }
  const CROWN = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z" fill="currentColor"/></svg>';
  const BOOK = '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z" fill="currentColor" fill-opacity=".85"/></svg>';
  const STAR = '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z" fill="currentColor"/></svg>';
  const GEM = '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9z" fill="currentColor" fill-opacity=".85"/></svg>';

  const DIAMOND = '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 3h12l4 6-10 12L2 9z" fill="#5b7cff"/><path d="M2 9h20M9 3l3 6 3-6M12 9v12M6 3l3 6-7 0M18 3l-3 6h7" fill="none" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/><path d="M20 1.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z" fill="#fff"/></svg>';

  async function load(client, sess) {
    sb = client; session = sess; me = null; isAdm = false;
    if (!sb || !session) return null;
    try { const a = await sb.rpc("is_admin"); isAdm = !!(a && a.data === true); } catch (e) { isAdm = false; }
    try { const r = await sb.from("profiles").select("*").eq("user_id", session.user.id).maybeSingle(); me = !r.error && r.data ? r.data : (r.error ? { _missing: /relation|does not exist|404|schema cache/i.test(r.error.message || "") } : null); } catch (e) { me = null; }
    return me;
  }
  const onChange = fn => listeners.push(fn);
  const emit = () => listeners.forEach(fn => { try { fn(me); } catch (e) { } });

  /* cắt vuông giữa ảnh và nén 256px WebP (giảm dung lượng, tránh ảnh méo hay quá nặng) */
  function squareBlob(file) {
    return new Promise((res, rej) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => { const s = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement("canvas"); c.width = c.height = 256;
        c.getContext("2d").drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 256, 256); URL.revokeObjectURL(u);
        c.toBlob(b => (b ? res(b) : rej(new Error("encode"))), "image/webp", 0.86); };
      img.onerror = () => { URL.revokeObjectURL(u); rej(new Error("decode")); };
      img.src = u;
    });
  }

  let host = null, lastFocus = null;
  function mount(html) {
    close(); lastFocus = document.activeElement;
    host = document.createElement("div"); host.className = "pf-modal"; host.setAttribute("role", "dialog"); host.setAttribute("aria-modal", "true");
    host.innerHTML = `<div class="pf-card">${html}</div>`;
    document.body.appendChild(host); document.documentElement.classList.add("pf-lock");
    host.addEventListener("click", e => { if (e.target === host || e.target.closest("[data-pf-x]")) close(); });
    document.addEventListener("keydown", onKey);
    const f = host.querySelector("input,button"); if (f) f.focus();
  }
  function onKey(e) { if (e.key === "Escape") close(); }
  function close() { if (!host) return; host.remove(); host = null; document.documentElement.classList.remove("pf-lock"); document.removeEventListener("keydown", onKey); if (lastFocus && lastFocus.focus) lastFocus.focus(); }

  function edit() {
    if (!sb || !session) return;
    const p = Object.assign({ display_name: myName(), bio: "", location: "", avatar_path: null }, me && !me._missing ? me : {});
    let blob = null, removeAv = false;
    const prev = () => { const box = host && host.querySelector(".pf-ed-av"); if (!box) return; const url = isAdm ? LOGO : blob ? URL.createObjectURL(blob) : (!removeAv && avatarUrl(p.avatar_path)); box.innerHTML = url ? `<img src="${esc(url)}" alt="">` : `<i>${esc(initial(host.querySelector("#pfName").value))}</i>`; };
    mount(`<button type="button" class="pf-x" data-pf-x aria-label="${esc(T("cancel"))}">×</button>
      <h2 class="pf-h">${esc(T("title"))}</h2>
      ${me && me._missing ? `<p class="pf-msg is-err">${esc(T("errSetup"))}</p>` : ""}
      <form class="pf-form" novalidate>
        <div class="pf-ed-top"><span class="pf-ed-av pf-av ${rank(Object.assign({}, p, W.profile.myRank || {}, { is_admin: isAdm })).cls}" style="--s:96px"></span>
          <div class="pf-ed-btns"${isAdm ? " hidden" : ""}><b>${esc(T("photo"))}</b><label class="pf-btn pf-btn-gold"><input type="file" id="pfFile" accept="image/jpeg,image/png,image/webp" hidden>${esc(T("pick"))}</label><button type="button" class="pf-btn" id="pfRm">${esc(T("rm"))}</button></div></div>
        <label>${esc(T("name"))}<input id="pfName" maxlength="40" required value="${esc(isAdm ? ADMIN_NAME : p.display_name || "")}"${isAdm ? " readonly" : ""}><small>${esc(T(isAdm ? "admNameH" : "nameH"))}</small></label>
        <label>${esc(T("loc"))}<input id="pfLoc" maxlength="60" value="${esc(p.location || "")}"></label>
        <label>${esc(T("bio"))}<textarea id="pfBio" rows="3" maxlength="280">${esc(p.bio || "")}</textarea><small>${esc(T("bioH"))}</small></label>
        <label>${esc(T("email"))}<input value="${esc(session.user.email || "")}" disabled></label>
        ${okxRow()}
        ${ptRow()}
        <a class="pf-jn" href="journal.html"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V5M4 19h16M8 15l3-4 3 2 5-7"/></svg><span><b>${esc(T("jn"))}</b><small>${esc(T("jnD"))}</small></span><em>${esc(T("jnGo"))} →</em></a>
        <p class="pf-msg" id="pfMsg" hidden role="status"></p>
        <div class="pf-act"><button type="button" class="pf-btn pf-out" id="pfOut"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>${esc(T("out"))}</button><button type="button" class="pf-btn" data-pf-x>${esc(T("cancel"))}</button><button type="submit" class="pf-btn pf-btn-gold" id="pfGo">${esc(T("save"))}</button></div>
      </form>`);
    prev();
    const msg = (type, text) => { const m = host.querySelector("#pfMsg"); m.className = "pf-msg is-" + type; m.textContent = text; m.hidden = false; };
    host.querySelector("#pfName").addEventListener("input", prev);
    { const ob = host.querySelector("#pfOut"); let armed = 0;   // bấm 2 lần mới đăng xuất, tránh học viên lỡ tay thoát ra
      ob.addEventListener("click", async () => {
        if (!armed) { armed = setTimeout(() => { armed = 0; ob.classList.remove("is-armed"); ob.lastChild.textContent = T("out"); }, 4000); ob.classList.add("is-armed"); ob.lastChild.textContent = T("outSure"); return; }
        clearTimeout(armed); ob.disabled = true; close(); if (window.WC && WC.logout) { WC.logout(sb); return; } try { await sb.auth.signOut(); } catch (e) { } location.reload(); }); }
    host.querySelector("#pfRm").addEventListener("click", () => { blob = null; removeAv = true; prev(); });
    host.querySelector("#pfFile").addEventListener("change", async e => {
      const f = e.target.files[0]; if (!f) return;
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return msg("err", T("errImg"));
      try { blob = await squareBlob(f); removeAv = false; prev(); } catch (x) { msg("err", T("errImg")); }
    });
    host.querySelector("form").addEventListener("submit", async e => {
      e.preventDefault();
      const name = host.querySelector("#pfName").value.trim().replace(/\s+/g, " ");
      if (name.length < 2 || name.length > 40) return msg("err", T("errName"));
      const btn = host.querySelector("#pfGo"); btn.disabled = true; btn.textContent = T("saving");
      const fail = t => { btn.disabled = false; btn.textContent = T("save"); msg("err", t); };
      let path = removeAv ? null : p.avatar_path || null;
      if (blob) {
        path = `${session.user.id}/av-${Date.now().toString(36)}.webp`;
        const up = await sb.storage.from("avatars").upload(path, blob, { contentType: "image/webp", upsert: true, cacheControl: "31536000" });
        if (up.error) return fail(T("errUp") + up.error.message);
      }
      const row = { user_id: session.user.id, display_name: name, location: host.querySelector("#pfLoc").value.trim(), bio: host.querySelector("#pfBio").value.trim(), avatar_path: path };
      const r = await sb.from("profiles").upsert(row, { onConflict: "user_id" }).select("*").single();
      if (r.error) return fail(/relation|does not exist|schema cache/i.test(r.error.message) ? T("errSetup") : T("errSave") + r.error.message);
      if (p.avatar_path && p.avatar_path !== path) sb.storage.from("avatars").remove([p.avatar_path]).catch(() => { });
      me = r.data; msg("ok", T("saved")); btn.disabled = false; btn.textContent = T("save"); emit();
      setTimeout(close, 700);
    });
  }

  function view(p) {
    if (!p) return;
    if (session && p.user_id === session.user.id) return edit();
    const r = rank(p), d = p.joined ? new Date(p.joined).toLocaleDateString(vi() ? "vi-VN" : "en-US", { month: "long", year: "numeric" }) : "";
    mount(`<button type="button" class="pf-x" data-pf-x aria-label="${esc(T("cancel"))}">×</button>
      <div class="pf-view ${r.cls}"><div class="pf-cover"></div>${avatarHtml(p, 104)}
        <h2 class="pf-vn pf-name ${r.cls}">${esc(disp(p))}</h2>
        <div class="pf-bs">${badges(p)}</div>
        ${p.is_admin ? `<p class="pf-exp">${esc(T("lvTopT"))}</p>` : `<p class="pf-exp">${esc(fill(T("lv"), { n: r.lv }))} · ${esc(lvName(r.lv))} · ${esc(fill(T("exp"), { n: p.exp || 0 }))}</p>`}
        <p class="pf-bio">${esc(p.bio || T("noBio"))}</p>
        <p class="pf-meta">${p.location ? esc(p.location) + " · " : ""}${d ? esc(fill(T("joined"), { d })) : ""}</p></div>`);
  }

  W.profile = { load, edit, view, close, rank, levelOf, lvName, disp, RANKS, ADMIN_NAME, LOGO, get isAdmin() { return isAdm; }, avatarHtml, badges, avatarUrl, onChange, name: myName, get me() { return me; }, myRank: null, esc };
})();
