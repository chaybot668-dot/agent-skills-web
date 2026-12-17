/* WISTONE CAPITAL · Chia sẻ thông minh (Smart Share)
   - CTA cuối bài + nút nhỏ ở tiêu đề + hộp chia sẻ (desktop: modal, điện thoại: bottom sheet).
   - KHÔNG nạp SDK mạng xã hội, KHÔNG tracking bên thứ ba. Biểu tượng là SVG nội tuyến.
   - Trung thực về kết quả: chỉ Facebook có cửa sổ chia sẻ trực tiếp (sharer.php, không chính thức hoá bằng tài liệu nhưng được dùng rộng rãi).
     Messenger / Zalo / Discord / TikTok: không có web share intent công khai không cần App ID/SDK => sao chép liên kết + hướng dẫn dán.
     Native Share (navigator.share) dùng khi trình duyệt có; "resolved" chỉ nghĩa là hệ thống đã nhận, không biết người nhận.
     Không bao giờ báo "đã chia sẻ thành công" khi chỉ mở cửa sổ hoặc sao chép.
   - Liên kết chia sẻ là trang tĩnh /s/<id>.html (OG riêng từng bài) rồi chuyển về thư viện. Mã đối tác chỉ gắn khi người dùng BẬT lựa chọn. */
(function () {
  "use strict";
  const W = (window.WC = window.WC || {});
  const URL0 = "https://qgmobyxanpfoclgpfwvm.supabase.co", KEY = "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71";
  const vi = () => document.documentElement.lang !== "en";
  const L = (a, b) => (vi() ? a : b);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ID_OK = /^[a-z0-9-]{2,60}$/;
  const ICON = {
    share: '<path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3A4 4 0 0011 18.7l1-1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    facebook: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z",
    messenger: "M.001 11.639C.001 4.949 5.241 0 12.001 0S24 4.95 24 11.639c0 6.689-5.24 11.638-12 11.638-1.21 0-2.38-.16-3.47-.46a.96.96 0 00-.64.05l-2.39 1.05a.96.96 0 01-1.35-.85l-.07-2.14a.97.97 0 00-.32-.68A11.39 11.389 0 01.002 11.64zm8.32-2.19l-3.52 5.6c-.35.53.32 1.139.82.75l3.79-2.87c.26-.2.6-.2.87 0l2.8 2.1c.84.63 2.04.4 2.6-.48l3.52-5.6c.35-.53-.32-1.13-.82-.75l-3.79 2.87c-.25.2-.6.2-.86 0l-2.8-2.1a1.8 1.8 0 00-2.61.48z",
    zalo: "M12.49 10.2722v-.4496h1.3467v6.3218h-.7704a.576.576 0 01-.5763-.5729l-.0006.0005a3.273 3.273 0 01-1.9372.6321c-1.8138 0-3.2844-1.4697-3.2844-3.2823 0-1.8125 1.4706-3.2822 3.2844-3.2822a3.273 3.273 0 011.9372.6321l.0006.0005zM6.9188 7.7896v.205c0 .3823-.051.6944-.2995 1.0605l-.03.0343c-.0542.0615-.1815.206-.2421.2843L2.024 14.8h4.8948v.7682a.5764.5764 0 01-.5767.5761H0v-.3622c0-.4436.1102-.6414.2495-.8476L4.8582 9.23H.1922V7.7896h6.7266zm8.5513 8.3548a.4805.4805 0 01-.4803-.4798v-7.875h1.4416v8.3548H15.47zM20.6934 9.6C22.52 9.6 24 11.0807 24 12.9044c0 1.8252-1.4801 3.306-3.3066 3.306-1.8264 0-3.3066-1.4808-3.3066-3.306 0-1.8237 1.4802-3.3044 3.3066-3.3044zm-10.1412 5.253c1.0675 0 1.9324-.8645 1.9324-1.9312 0-1.065-.865-1.9295-1.9324-1.9295s-1.9324.8644-1.9324 1.9295c0 1.0667.865 1.9312 1.9324 1.9312zm10.1412-.0033c1.0737 0 1.945-.8707 1.945-1.9453 0-1.073-.8713-1.9436-1.945-1.9436-1.0753 0-1.945.8706-1.945 1.9436 0 1.0746.8697 1.9453 1.945 1.9453z",
    discord: "M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189z",
    tiktok: "M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z",
  };
  const svg = (k, n) => `<svg viewBox="0 0 24 24" width="${n || 20}" height="${n || 20}" aria-hidden="true" focusable="false">${ICON[k].charAt(0) === "<" ? ICON[k] : `<path fill="currentColor" d="${ICON[k]}"/>`}</svg>`;
  /* mode: direct = mở cửa sổ chia sẻ của nền tảng; copy = sao chép + hướng dẫn dán */
  const PLAT = [
    { id: "facebook", name: "Facebook", mode: "direct", color: "#1877F2" },
    { id: "messenger", name: "Messenger", mode: "copy", color: "#0A7CFF" },
    { id: "zalo", name: "Zalo", mode: "copy", color: "#0068FF" },
    { id: "discord", name: "Discord", mode: "copy", color: "#5865F2" },
    { id: "tiktok", name: "TikTok", mode: "copy", color: "#FE2C55" },
  ];

  /* ---------- đo lường ẩn danh (RPC growth_log, SQL v55). Không cookie, không IP, không nội dung tin nhắn ---------- */
  const sid = (() => { try { let s = sessionStorage.getItem("wcs_sid"); if (!s) { s = Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, "0")).join(""); sessionStorage.setItem("wcs_sid", s); } return s; } catch (e) { return "0".repeat(16); } })();
  const dnt = () => navigator.doNotTrack === "1" || navigator.globalPrivacyControl === true;
  const seen = {};
  function log(ev, doc, plat, extra) {
    try {
      if (dnt() || W.growthOff) return;
      const ref = W.refCode && W.refCode() || null;
      const body = { p_event: ev, p_doc: doc || null, p_platform: plat || null, p_ref: ref, p_sid: sid, p_lang: vi() ? "vi" : "en" };
      if (extra && extra.mode) body.p_mode = extra.mode;
      W.__growthLog = (W.__growthLog || []); W.__growthLog.push({ ev, doc, plat }); if (W.__growthLog.length > 50) W.__growthLog.shift();
      fetch(URL0 + "/rest/v1/rpc/growth_log", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json", apikey: KEY }, body: JSON.stringify(body) }).catch(() => { });
    } catch (e) { }
  }
  const once = (k, fn) => { if (seen[k]) return; seen[k] = 1; fn(); };

  /* ---------- trạng thái đối tác (do partner.js ghi) ---------- */
  const pst = () => { try { return localStorage.getItem("wc_pt") || "none"; } catch (e) { return "none"; } };
  const pcode = () => { try { const c = localStorage.getItem("wc_pt_code") || ""; return /^[A-Z0-9]{4,20}$/.test(c) ? c : ""; } catch (e) { return ""; } };
  const progOpen = () => { try { const j = JSON.parse(sessionStorage.getItem("wc_pt_pub") || "null"); return !(j && j.o === false); } catch (e) { return true; } };
  const usePt = () => { try { return localStorage.getItem("wc_share_pt") === "1"; } catch (e) { return false; } };

  /* ---------- URL chia sẻ: trang tĩnh /s/<id>.html (OG riêng), chỉ gắn ?ref khi người dùng chọn ---------- */
  function shareUrl(id, withRef) {
    const o = /^https?:\/\/(www\.)?wistonecapital\.com$/.test(location.origin) || /^https?:\/\/(vn|en|academy|supreme)\.wistonecapital\.com$/.test(location.origin) ? "https://wistonecapital.com" : location.origin;
    let u = o + "/s/" + (vi() ? "" : "en/") + id + ".html";
    const c = withRef ? pcode() : "";
    if (c) u += "?ref=" + encodeURIComponent(c);
    return u;
  }

  /* ---------- HTML của CTA ---------- */
  function mini(id, title) {
    if (!ID_OK.test(id)) return "";
    return `<button type="button" class="wcs-mini" data-wcs="${esc(id)}" data-wcs-t="${esc(title)}" data-wcs-src="header">${svg("share", 16)}<span>${esc(L("Chia sẻ", "Share"))}</span></button>`;
  }
  function cta(id, title, sum) {
    if (!ID_OK.test(id)) return "";
    return `<aside class="wcs-cta" data-wcs-view="${esc(id)}" aria-labelledby="wcsCtaT"><div class="wcs-cta-t"><h3 id="wcsCtaT">${esc(L("Kiến thức có giá trị hơn khi được chia sẻ.", "Knowledge is worth more when shared."))}</h3>` +
      `<p>${esc(L("Nếu bài viết này hữu ích, hãy chia sẻ đến những người bạn quan tâm đến đầu tư.", "If this article helped, share it with people you know who care about investing."))}</p></div>` +
      `<button type="button" class="btn btn-primary wcs-cta-b" data-wcs="${esc(id)}" data-wcs-t="${esc(title)}" data-wcs-src="end">${svg("share", 18)} ${esc(L("Chia sẻ bài viết", "Share this article"))}</button></aside>`;
  }
  /* quan sát CTA hiển thị (một lần mỗi bài) */
  let io = null;
  function scan(root) {
    if (!("IntersectionObserver" in window)) return;
    io = io || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const id = e.target.getAttribute("data-wcs-view"); io.unobserve(e.target); once("v" + id, () => log("share_cta_view", id)); } }), { threshold: 0.6 });
    (root || document).querySelectorAll("[data-wcs-view]").forEach(n => io.observe(n));
  }

  /* ---------- hộp chia sẻ ---------- */
  let ov = null, last = null, cur = null, trapFn = null;
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])';
  function say(msg, kind) { const s = ov && ov.querySelector("[data-wcs-st]"); if (!s) return; s.textContent = msg; s.className = "wcs-st" + (kind ? " is-" + kind : ""); }
  async function copy(text) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch (e) { }
    try { const i = ov.querySelector("[data-wcs-url]"); i.focus(); i.select(); return document.execCommand("copy"); } catch (e) { return false; }
  }
  const curUrl = () => shareUrl(cur.id, usePt() && pcode() && cur.pt !== false);
  function refreshUrl() { const i = ov && ov.querySelector("[data-wcs-url]"); if (i) i.value = curUrl(); }

  function affiliateBlock() {
    const s = pst();
    if (s === "approved") {
      const c = pcode();
      return `<div class="wcs-aff"><label class="wcs-tg"><input type="checkbox" data-wcs-pt ${usePt() && c ? "checked" : ""} ${c ? "" : "disabled"}><span><b>${esc(L("Chia sẻ bằng liên kết đối tác", "Share with my partner link"))}</b><small>${esc(c ? L("Tắt: liên kết thông thường, không gắn mã. Bật: gắn mã đối tác của bạn.", "Off: plain link, no code. On: adds your partner code.") : L("Mở bảng điều khiển đối tác một lần để lấy mã của bạn.", "Open your partner dashboard once to load your code."))}</small></span></label><a class="wcs-lk" href="partner.html" data-wcs-aff="dash">${esc(L("Xem hiệu quả giới thiệu", "View referral results"))}</a></div>`;
    }
    if (!progOpen()) return "";
    if (s === "pending") return `<div class="wcs-aff"><div class="wcs-aff-t"><b>${esc(L("Hồ sơ đối tác đang chờ duyệt", "Your partner application is under review"))}</b><small>${esc(L("Chúng tôi sẽ cập nhật trạng thái ngay khi có kết quả.", "We will update the status as soon as there is a result."))}</small></div><a class="wcs-lk" href="partner.html" data-wcs-aff="status">${esc(L("Xem trạng thái", "View status"))}</a></div>`;
    return `<div class="wcs-aff" data-wcs-affview><div class="wcs-aff-t"><b>${esc(L("Chia sẻ giá trị. Tạo thêm thu nhập.", "Share value. Create extra income."))}</b><small>${esc(L("Trở thành đối tác, giới thiệu những kiến thức hữu ích và có cơ hội nhận hoa hồng từ các giao dịch đủ điều kiện.", "Become a partner, refer useful knowledge and have a chance to earn commission on eligible transactions."))}</small></div>` +
      `<div class="wcs-aff-a"><a class="btn btn-ghost wcs-aff-b" href="partner.html#apply" data-wcs-aff="join">${esc(L("Trở thành đối tác", "Become a partner"))}</a><a class="wcs-lk" href="partner.html" data-wcs-aff="learn">${esc(L("Tìm hiểu chương trình đối tác", "Learn about the partner program"))}</a></div></div>`;
  }

  function build() {
    const n = typeof navigator.share === "function";
    ov = document.createElement("div");
    ov.className = "wcs-ov"; ov.setAttribute("data-wcs-ov", "");
    ov.innerHTML = `<div class="wcs-bd" data-wcs-close></div><div class="wcs-box" role="dialog" aria-modal="true" aria-labelledby="wcsT" tabindex="-1"><span class="wcs-grip" aria-hidden="true"></span>` +
      `<div class="wcs-hd"><div><h2 id="wcsT">${esc(L("Chia sẻ bài viết", "Share this article"))}</h2><p class="wcs-doc" data-wcs-doc></p></div><button type="button" class="wcs-x" data-wcs-close aria-label="${esc(L("Đóng", "Close"))}">×</button></div>` +
      (n ? `<button type="button" class="btn btn-primary wcs-native" data-wcs-native>${svg("share", 18)} ${esc(L("Chia sẻ qua thiết bị…", "Share via device…"))}</button>` : "") +
      `<ul class="wcs-grid">${PLAT.map(p => `<li><button type="button" class="wcs-p" data-wcs-p="${p.id}" style="--pc:${p.color}"><span class="wcs-pi">${svg(p.id, 22)}</span><span class="wcs-pn">${p.name}</span><small>${esc(p.mode === "direct" ? L("Mở cửa sổ chia sẻ", "Opens share window") : L("Sao chép + dán", "Copy + paste"))}</small></button></li>`).join("")}` +
      `<li><button type="button" class="wcs-p" data-wcs-p="copy"><span class="wcs-pi">${svg("link", 22)}</span><span class="wcs-pn">${esc(L("Sao chép liên kết", "Copy link"))}</span><small>${esc(L("Dán ở bất kỳ đâu", "Paste anywhere"))}</small></button></li></ul>` +
      `<div class="wcs-ur"><input class="wcs-url" data-wcs-url readonly aria-label="${esc(L("Liên kết chia sẻ", "Share link"))}"></div>` +
      `<p class="wcs-st" data-wcs-st role="status" aria-live="polite"></p>` + `<div data-wcs-aff-slot></div></div>`;
    document.body.appendChild(ov);
    ov.addEventListener("click", onClick);
    ov.addEventListener("change", e => { if (e.target.matches("[data-wcs-pt]")) { try { localStorage.setItem("wc_share_pt", e.target.checked ? "1" : "0"); } catch (x) { } refreshUrl(); say(e.target.checked ? L("Liên kết đang gắn mã đối tác của bạn.", "Link now carries your partner code.") : L("Liên kết thông thường, không gắn mã.", "Plain link, no code."), ""); } });
  }
  const HINT = { messenger: ["Messenger", "Mở Messenger, chọn cuộc trò chuyện và dán liên kết.", "Open Messenger, pick a chat and paste the link."], zalo: ["Zalo", "Mở Zalo, chọn cuộc trò chuyện và dán liên kết.", "Open Zalo, pick a chat and paste the link."], discord: ["Discord", "Mở Discord, chọn kênh hoặc tin nhắn và dán liên kết.", "Open Discord, pick a channel or DM and paste the link."], tiktok: ["TikTok", "Mở TikTok, dán liên kết vào bio, bình luận hoặc tin nhắn.", "Open TikTok and paste the link into your bio, a comment or a message."] };
  async function onClick(e) {
    const t = e.target;
    if (t.closest("[data-wcs-close]")) { close(); return; }
    const a = t.closest("[data-wcs-aff]");
    if (a) { log("affiliate_cta_click", cur && cur.id, null, { mode: a.getAttribute("data-wcs-aff") }); return; }
    if (t.closest("[data-wcs-native]")) {
      const url = curUrl(); log("share_intent", cur.id, "native");
      try { await navigator.share({ title: cur.title, text: cur.title, url }); log("native_share_resolved", cur.id, "native"); say(L("Hệ thống đã nhận yêu cầu chia sẻ. Hoàn tất việc gửi ở cửa sổ của thiết bị.", "Your device accepted the share request. Finish sending in the device sheet."), "ok"); }
      catch (x) { if (x && x.name === "AbortError") say(L("Đã hủy chia sẻ.", "Share cancelled."), ""); else say(L("Thiết bị không mở được cửa sổ chia sẻ. Hãy sao chép liên kết.", "The device could not open its share sheet. Please copy the link."), "err"); }
      return;
    }
    const b = t.closest("[data-wcs-p]"); if (!b) return;
    const id = b.getAttribute("data-wcs-p"), url = curUrl();
    log("share_platform_select", cur.id, id);
    if (id === "copy") { const ok = await copy(url); if (ok) { log("share_link_copied", cur.id, "copy"); say(L("Đã sao chép liên kết. Bạn dán nó vào nơi muốn gửi.", "Link copied. Paste it wherever you want to send it."), "ok"); } else say(L("Không sao chép tự động được. Hãy chọn liên kết ở ô bên dưới và sao chép thủ công.", "Could not copy automatically. Select the link below and copy it manually."), "err"); return; }
    const p = PLAT.find(x => x.id === id);
    if (p.mode === "direct") {
      log("share_intent", cur.id, id);
      const w = window.open("https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(url), "_blank");   // KHÔNG dùng "noopener" trong tham số: trình duyệt khi đó luôn trả null nên không phân biệt được bị chặn popup
      if (w) { try { w.opener = null; } catch (x) { } }
      say(w ? L("Đã mở cửa sổ Facebook. Việc đăng bài chỉ hoàn tất khi bạn xác nhận ở đó.", "Facebook window opened. Nothing is posted until you confirm there.") : L("Trình duyệt chặn cửa sổ mới. Hãy cho phép cửa sổ bật lên hoặc sao chép liên kết.", "The browser blocked the window. Allow pop-ups or copy the link."), w ? "" : "err");
      return;
    }
    log("share_intent", cur.id, id);
    const ok = await copy(url), h = HINT[id];
    if (ok) log("share_link_copied", cur.id, id);
    say(ok ? L("Đã sao chép liên kết. ", "Link copied. ") + L(h[1], h[2]) : L("Không sao chép tự động được. Hãy sao chép ở ô bên dưới rồi mở ", "Could not copy automatically. Copy from the box below, then open ") + h[0] + ".", ok ? "ok" : "err");
  }
  function open(d) {
    if (!d || !ID_OK.test(d.id)) return;
    cur = d; last = document.activeElement;
    if (!ov) build();
    ov.querySelector("[data-wcs-doc]").textContent = d.title || "";
    ov.querySelector("[data-wcs-aff-slot]").innerHTML = affiliateBlock();
    refreshUrl(); say("", "");
    document.documentElement.classList.add("wcs-lock");
    ov.hidden = false; requestAnimationFrame(() => ov.classList.add("is-on"));
    const box = ov.querySelector(".wcs-box"); setTimeout(() => box.focus({ preventScroll: true }), 30);
    trapFn = ev => {
      if (ev.key === "Escape") { ev.stopPropagation(); ev.preventDefault(); close(); return; }
      if (ev.key !== "Tab") return;
      const f = [...box.querySelectorAll(FOCUSABLE)].filter(x => x.offsetParent !== null); if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (ev.shiftKey && (document.activeElement === a || document.activeElement === box)) { z.focus(); ev.preventDefault(); } else if (!ev.shiftKey && document.activeElement === z) { a.focus(); ev.preventDefault(); }
    };
    document.addEventListener("keydown", trapFn, true);
    log("share_modal_open", d.id, null, { mode: d.src });
    if (ov.querySelector("[data-wcs-affview]")) once("av" + d.id, () => log("affiliate_cta_view", d.id));
  }
  function close() {
    if (!ov || ov.hidden) return;
    ov.classList.remove("is-on"); document.documentElement.classList.remove("wcs-lock");
    document.removeEventListener("keydown", trapFn, true);
    const o = ov; setTimeout(() => { if (!o.classList.contains("is-on")) o.hidden = true; }, 220);
    if (last && last.focus && document.contains(last)) last.focus({ preventScroll: true });
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-wcs]"); if (!b || b.closest("[data-wcs-ov]")) return;
    const src = b.getAttribute("data-wcs-src") || "";
    log("share_cta_click", b.getAttribute("data-wcs"), null, { mode: src });
    open({ id: b.getAttribute("data-wcs"), title: b.getAttribute("data-wcs-t") || document.title, src });
  });
  W.share = { mini, cta, scan, open, close, _url: shareUrl };
})();
