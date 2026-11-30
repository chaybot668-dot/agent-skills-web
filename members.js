/* WISTONE CAPITAL — khu thành viên: đăng nhập Google, danh sách tài liệu trả phí, trình xem PDF có watermark.
   Quyền xem được kiểm tra Ở MÁY CHỦ (Supabase Row Level Security + Storage policy), không phải ở trình duyệt.
   url và anonKey là khóa CÔNG KHAI (an toàn khi để trong mã nguồn); KHÔNG BAO GIỜ đặt service_role key ở đây. */
(function () {
  "use strict";
  const AUTH = {
    url: "https://qgmobyxanpfoclgpfwvm.supabase.co",
    anonKey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71",   // khóa công khai (publishable), an toàn khi để ở đây
    bucket: "premium-pdfs",
    redirectPath: "account.html",
  };

  const root = document.getElementById("acRoot");
  if (!root) return;
  const $ = (s, r = document) => r.querySelector(s);
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const T = {
    vi: {
      setup: "Khu thành viên đang được thiết lập và chưa mở đăng nhập. Vui lòng quay lại sau.",
      google: "Đăng nhập bằng Google", signedAs: "Đã đăng nhập:", out: "Đăng xuất",
      why: "Đăng nhập để xem tài liệu bạn đã mua và mua thêm tài liệu nâng cao. Chúng tôi chỉ dùng email Google để nhận diện tài khoản và gắn tên vào tài liệu bạn xem.",
      mine: "Tài liệu của bạn", more: "Tài liệu nâng cao", none: "Chưa có tài liệu nâng cao nào được mở bán. Vui lòng quay lại sau.",
      view: "Xem tài liệu", buy: "Mua", locked: "Cần mua để xem", owned: "Đã mở khóa", until: "Hết hạn",
      afterPay: "Sau khi thanh toán, quyền xem được mở cho đúng email Google bạn đăng nhập (có thể mất đến vài giờ). Hãy dùng cùng email khi mua.",
      loadErr: "Không tải được dữ liệu. Vui lòng thử lại.", openErr: "Không mở được tài liệu. Có thể bạn chưa có quyền xem hoặc quyền đã hết hạn.",
      loading: "Đang tải…", pages: "trang", notice: "Tài liệu có gắn tên tài khoản của bạn. Vui lòng không chia sẻ.",
    },
    en: {
      setup: "The member area is being set up and sign-in is not open yet. Please check back soon.",
      google: "Sign in with Google", signedAs: "Signed in as:", out: "Sign out",
      why: "Sign in to read the documents you bought and to buy more advanced material. We only use your Google email to identify your account and to mark it on the documents you view.",
      mine: "Your documents", more: "Advanced documents", none: "No advanced documents are on sale yet. Please check back soon.",
      view: "Read document", buy: "Buy", locked: "Purchase required", owned: "Unlocked", until: "Expires",
      afterPay: "After payment, access is granted to the Google email you sign in with (it can take up to a few hours). Please use the same email when you buy.",
      loadErr: "Could not load data. Please try again.", openErr: "Could not open the document. You may not have access, or access may have expired.",
      loading: "Loading…", pages: "pages", notice: "This document is marked with your account name. Please do not share it.",
    },
  };
  const t = k => (T[lang()] || T.en)[k];
  const money = p => {
    const v = lang() === "vi" ? p.price_vnd : p.price_usd;
    if (v == null) return "";
    return lang() === "vi" ? Number(v).toLocaleString("vi-VN") + " đ" : "$" + Number(v).toLocaleString("en-US");
  };
  const fmtDate = d => new Date(d).toLocaleDateString(lang() === "vi" ? "vi-VN" : "en-US", { year: "numeric", month: "short", day: "numeric" });

  if (!/^https:\/\//i.test(AUTH.url) || !AUTH.anonKey || !window.supabase) { paint("setup"); watchLang(() => paint("setup")); return; }

  const sb = window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  let session = null, products = [], owned = new Map(), err = "";

  function paint(state) {
    if (state === "setup") { root.innerHTML = `<div class="ac-box glass"><p>${esc(t("setup"))}</p></div>`; return; }
    if (state === "loading") { root.innerHTML = `<div class="ac-box glass"><p>${esc(t("loading"))}</p></div>`; return; }
    if (!session) {
      root.innerHTML = `<div class="ac-box glass"><p>${esc(t("why"))}</p>
        <button type="button" class="btn btn-primary btn-lg" id="acGoogle"><svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path fill="currentColor" d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.64 4.1-5.35 4.1a5.9 5.9 0 1 1 0-11.8c1.9 0 3.17.8 3.9 1.5l2.66-2.57C17.5 3.7 15 2.6 12 2.6a9.4 9.4 0 1 0 0 18.8c5.43 0 9.03-3.82 9.03-9.2 0-.62-.07-1.1-.18-1.1z"/></svg> ${esc(t("google"))}</button>
        ${err ? `<p class="ac-err" role="alert">${esc(err)}</p>` : ""}</div>`;
      $("#acGoogle").addEventListener("click", login);
      return;
    }
    const email = session.user.email || "";
    const mine = products.filter(p => owned.has(p.id)), rest = products.filter(p => !owned.has(p.id));
    const card = p => {
      const own = owned.get(p.id), has = owned.has(p.id);
      const title = lang() === "vi" ? p.title_vi : p.title_en, desc = lang() === "vi" ? p.desc_vi : p.desc_en;
      const buyUrl = lang() === "vi" ? (p.buy_url_vi || p.buy_url_en) : (p.buy_url_en || p.buy_url_vi);
      const action = has
        ? `<button type="button" class="btn btn-primary" data-open="${esc(p.id)}">${esc(t("view"))}</button>`
        : (/^https:\/\//i.test(buyUrl || "") ? `<a class="btn btn-primary" href="${esc(buyUrl)}" target="_blank" rel="noopener noreferrer">${esc(t("buy"))} · ${esc(money(p))}</a>` : `<span class="ac-muted">${esc(money(p))}</span>`);
      const status = has ? `<span class="ac-tag ac-ok">${esc(t("owned"))}${own && own.expires_at ? " · " + esc(t("until")) + " " + esc(fmtDate(own.expires_at)) : ""}</span>` : `<span class="ac-tag">${esc(t("locked"))}</span>`;
      return `<article class="ac-card glass"><div class="ac-card-h">${status}${p.pages ? `<span class="ac-muted">${esc(p.pages)} ${esc(t("pages"))}</span>` : ""}</div>
        <h3>${esc(title)}</h3>${desc ? `<p>${esc(desc)}</p>` : ""}<div class="ac-card-a">${action}</div></article>`;
    };
    root.innerHTML = `<div class="ac-user"><span>${esc(t("signedAs"))} <b>${esc(email)}</b></span><button type="button" class="btn btn-ghost btn-sm" id="acOut">${esc(t("out"))}</button></div>
      ${err ? `<p class="ac-err" role="alert">${esc(err)}</p>` : ""}
      ${mine.length ? `<h3 class="ac-h">${esc(t("mine"))}</h3><div class="ac-grid">${mine.map(card).join("")}</div>` : ""}
      <h3 class="ac-h">${esc(t("more"))}</h3>
      ${rest.length ? `<div class="ac-grid">${rest.map(card).join("")}</div><p class="ac-muted ac-note">${esc(t("afterPay"))}</p>` : (products.length ? "" : `<p class="ac-muted">${esc(t("none"))}</p>`)}`;
    $("#acOut").addEventListener("click", async () => { await sb.auth.signOut(); });
    root.querySelectorAll("[data-open]").forEach(b => b.addEventListener("click", () => openDoc(b.dataset.open)));
  }

  async function login() {
    err = "";
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: new URL(AUTH.redirectPath, location.href).href } });
    if (error) { err = error.message; paint(); }
  }

  async function load() {
    err = "";
    const { data: sess } = await sb.auth.getSession();
    session = sess && sess.session;
    products = []; owned = new Map();
    if (session) {
      const [p, e] = await Promise.all([
        sb.from("products").select("id,title_vi,title_en,desc_vi,desc_en,price_vnd,price_usd,buy_url_vi,buy_url_en,pages,sort").eq("active", true).order("sort", { ascending: true }),
        sb.from("entitlements").select("product_id,expires_at"),
      ]);
      if (p.error || e.error) err = t("loadErr");
      products = p.data || [];
      const now = Date.now();
      (e.data || []).forEach(r => { if (!r.expires_at || new Date(r.expires_at).getTime() > now) owned.set(r.product_id, r); });
    }
    paint();
  }

  /* ---------- trình xem PDF: vẽ lên canvas, không có nút tải, gắn tên tài khoản lên từng trang ---------- */
  const viewer = $("#acViewer"), vPages = $("#acvPages"), vTitle = $("#acvTitle");
  let pdfjs = null;
  async function openDoc(id) {
    const p = products.find(x => x.id === id); if (!p) return;
    viewer.hidden = false; document.body.style.overflow = "hidden";
    vTitle.textContent = lang() === "vi" ? p.title_vi : p.title_en;
    vPages.innerHTML = `<p class="acv-msg">${esc(t("loading"))}</p>`;
    try {
      // file_path chỉ lấy khi bấm xem, và storage policy vẫn kiểm tra quyền sở hữu ở máy chủ
      const { data: row, error: e1 } = await sb.from("products").select("file_path").eq("id", id).single();
      if (e1 || !row) throw e1 || new Error("no row");
      const { data: signed, error: e2 } = await sb.storage.from(AUTH.bucket).createSignedUrl(row.file_path, 60);
      if (e2 || !signed) throw e2 || new Error("no url");
      const buf = await (await fetch(signed.signedUrl, { cache: "no-store" })).arrayBuffer();
      if (!pdfjs) { pdfjs = await import("./vendor/pdf.min.mjs"); pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", location.href).href; }
      const pdf = await pdfjs.getDocument({ data: buf }).promise;
      vPages.innerHTML = `<p class="acv-msg acv-warn">${esc(t("notice"))}</p>`;
      const mark = (session.user.email || "") + " · " + new Date().toISOString().slice(0, 10);
      const dpr = Math.min(window.devicePixelRatio || 1, 2), width = Math.min(vPages.clientWidth - 24, 900);
      for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n), v1 = page.getViewport({ scale: 1 }), scale = (width / v1.width) * dpr, vp = page.getViewport({ scale });
        const c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height; c.style.width = vp.width / dpr + "px"; c.style.height = vp.height / dpr + "px"; c.className = "acv-page";
        vPages.appendChild(c);
        const ctx = c.getContext("2d"); await page.render({ canvasContext: ctx, viewport: vp }).promise;
        ctx.save(); ctx.globalAlpha = 0.13; ctx.fillStyle = "#555"; ctx.font = `600 ${Math.round(16 * dpr)}px sans-serif`; ctx.rotate(-Math.PI / 6);
        const stepX = ctx.measureText(mark).width + 70 * dpr, stepY = 120 * dpr;
        for (let y = -c.width; y < c.height + c.width; y += stepY) for (let x = -c.height; x < c.width + c.height; x += stepX) ctx.fillText(mark, x + ((y / stepY) % 2) * stepX / 2, y);
        ctx.restore();
      }
    } catch (e) { vPages.innerHTML = `<p class="acv-msg acv-warn">${esc(t("openErr"))}</p>`; }
  }
  function closeDoc() { viewer.hidden = true; vPages.innerHTML = ""; document.body.style.overflow = ""; }
  $("#acvClose").addEventListener("click", closeDoc);
  document.addEventListener("keydown", e => {
    if (viewer.hidden) return;
    if (e.key === "Escape") closeDoc();
    if ((e.ctrlKey || e.metaKey) && /^[ps]$/i.test(e.key)) e.preventDefault();   // chỉ là rào cản mỏng, không phải bảo vệ tuyệt đối
  });
  viewer.addEventListener("contextmenu", e => e.preventDefault());

  function watchLang(fn) { new MutationObserver(fn).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] }); }
  watchLang(() => { if (!viewer.hidden) return; paint(); });
  sb.auth.onAuthStateChange((ev) => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT" || ev === "TOKEN_REFRESHED") load(); });
  paint("loading"); load();
})();
