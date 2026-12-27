/* WISTONE CAPITAL · Trang Đối tác
   - Bậc hoa hồng và máy tính ước tính (tỷ lệ lấy từ máy chủ: bảng partner_settings).
   - Đăng ký đối tác (đăng nhập Google), bảng điều khiển thật, thông tin nhận tiền.
   Mọi con số tiền đều do máy chủ tính (supabase/schema-v25-partners.sql); trang này chỉ hiển thị. */
(function () {
  "use strict";
  document.documentElement.dataset.theme = "dark"; document.documentElement.style.colorScheme = "dark"; /* trang này chỉ có nền tối, tránh chữ tối trên nền tối */
  const AUTH = { url: "https://qgmobyxanpfoclgpfwvm.supabase.co", anonKey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" };
  let TIERS = [
    { min: 0, pct: 10 }, { min: 5, pct: 15 }, { min: 15, pct: 20 }, { min: 40, pct: 25 }, { min: 100, pct: 30 },
  ];
  let SET = { hold_days: 7, min_payout: 500000, tax_threshold: 2000000, tax_rate: 10, open: true };
  const NAMES = [["Cộng sự", "Associate"], ["Đối tác", "Partner"], ["Đối tác Bạch kim", "Platinum Partner"], ["Đại sứ", "Ambassador"], ["Đại sứ Kim cương", "Diamond Ambassador"]];
  const PERKS = [["Link giới thiệu riêng, theo dõi số liệu trực tiếp", "Your own link with live stats"], ["Bộ tài liệu chia sẻ có sẵn", "Ready-made sharing kit"], ["Nhóm đối tác riêng, hỗ trợ ưu tiên", "Private partner group, priority support"], ["Mã giảm giá riêng cho khán giả của bạn", "Your own discount code for your audience"], ["Gặp 1:1 với ADMIN mỗi quý, chương trình riêng", "Quarterly 1:1 with the ADMIN, custom campaigns"]];
  const GEMS = [
    '<path d="M12 3l3 6 6 .9-4.5 4.3 1 6.3L12 17.6 6.5 20.5l1-6.3L3 9.9 9 9z"/>',
    '<path d="M12 2l5 7-5 13-5-13z"/>',
    '<path d="M6 3h12l4 6-10 12L2 9z"/>',
    '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l3 6 3-6" fill="none"/>',
  ];
  const $ = s => document.querySelector(s);
  const vi = () => document.documentElement.lang !== "en";
  const L = (a, b) => (vi() ? a : b);
  const money = n => Math.round(+n || 0).toLocaleString("vi-VN") + "₫";
  const tierOf = n => { let k = 0; TIERS.forEach((t, i) => { if (n >= t.min) k = i; }); return k; };
  const tName = i => (NAMES[i] ? NAMES[i][vi() ? 0 : 1] : "");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const date = d => (d ? new Date(d).toLocaleDateString(vi() ? "vi-VN" : "en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }) : "");
  const ITEM = { m3: "Academy · 6 tháng", m6: "Academy · 3 năm", y1: "Academy · Trọn đời", sp1: "Supreme · 1 năm", sp3: "Supreme · 3 năm", spl: "Supreme · Trọn đời" };

  const sb = window.supabase ? window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) }) : null;
  if (sb && window.WC) WC.sb = sb;   // notify.js dùng chung phiên này
  let session = null, me = null, state = "loading", busy = false, flash = null, curTier = 0, FD = null, fdNo = null, fdOff = 0, fdTimer = 0;

  /* ---------- bậc + máy tính ---------- */
  function tiers(cur) {
    const box = $("#ptTiers"); if (!box) return;
    box.innerHTML = TIERS.map((t, i) => {
      const nx = TIERS[i + 1];
      const need = i === 0 ? L("Ngay khi được duyệt", "On approval") : `${t.min}${nx ? "–" + (nx.min - 1) : "+"} ${L("đơn", "orders")}`;
      return `<article class="pt-tier${i === cur ? " is-cur" : ""}" data-i="${i}" data-cur="${L("BẬC CỦA BẠN", "YOUR TIER")}"><span class="pt-gem"><svg viewBox="0 0 24 24" fill="currentColor" stroke="#0b0a08" stroke-width=".8" stroke-linejoin="round">${GEMS[i] || GEMS[4]}</svg></span>
        <h3>${esc(tName(i))}</h3><p class="pt-pct">${t.pct}<small>%</small></p><p class="pt-need">${esc(need)}</p><p class="pt-perk">${esc(PERKS[i] ? PERKS[i][vi() ? 0 : 1] : "")}</p></article>`;
    }).join("");
  }
  function calc() {
    if (!$("#ptN")) return;
    const n = +$("#ptN").value, v = Math.max(0, +$("#ptV").value || 0), p = +$("#ptP").value;
    $("#ptNo").textContent = n; $("#ptPo").textContent = p;
    const sumOf = k => { let s = 0; for (let i = 0; i < k; i++) s += v * TIERS[tierOf(p + i)].pct / 100; return s; };
    const end = tierOf(p + n), nx = TIERS[end + 1], t = TIERS[end];
    $("#ptRes").innerHTML = `<div class="is-big"><span>${L("Hoa hồng ước tính tháng này", "Estimated commission this month")}</span><b>${money(sumOf(n))}</b></div><div><span>${L("Bậc sau tháng này", "Tier after this month")}</span><b>${esc(tName(end))} · ${t.pct}%</b></div><div><span>${L("Đơn cần để lên bậc tiếp", "Orders to next tier")}</span><b>${nx ? nx.min - (p + n) : L("Bậc cao nhất", "Top tier")}</b></div><div style="grid-column:1/-1"><span>${L("Nếu giữ nhịp này 12 tháng", "If you keep this pace for 12 months")}</span><b>${money(sumOf(n * 12))}</b></div>`;
    if (!me || me.status !== "approved") tiers(end);
  }

  /* ---------- bảng điều khiển thật ---------- */
  const ST = { holding: ["Đang giữ", "Holding", "is-wait"], review: ["Chờ rà soát", "In review", "is-wait"], approved: ["Đã duyệt", "Approved", "is-ok"], paid: ["Đã chi", "Paid", "is-ok"], rejected: ["Không hợp lệ", "Rejected", "is-bad"], void: ["Đơn bị hủy", "Cancelled", "is-bad"], ready: ["Chờ chuyển khoản", "Payout ready", "is-wait"] };
  const st = k => { const x = ST[k] || [k, k, ""]; return `<em class="${x[2]}">${esc(L(x[0], x[1]))}</em>`; };
  /* Liên kết theo bài: lấy danh sách từ s/index.json (chỉ bài công khai), dựng link /s/<id>.html?ref=MÃ. Mã chỉ là nhãn giới thiệu, không phải quyền truy cập. */
  let docsIdx = null;
  async function docsList(box) {
    const ul = box.querySelector("[data-pt-docl]"), q = box.querySelector("[data-pt-docq]"), code = me && me.code; if (!ul || !/^[A-Z0-9]{4,20}$/.test(code || "")) return;
    try { if (!docsIdx) { const r = await fetch("s/index.json", { cache: "no-cache" }); docsIdx = r.ok ? await r.json() : []; } } catch (e) { docsIdx = []; }
    const draw = () => { const f = (q.value || "").toLowerCase().trim(), en = !vi();
      const rows = docsIdx.filter(d => /^[a-z0-9-]{2,60}$/.test(d.id) && (!f || (d.vi + " " + d.en).toLowerCase().includes(f))).slice(0, 60);
      ul.innerHTML = rows.length ? rows.map(d => { const u = `https://wistonecapital.com/s/${en ? "en/" : ""}${d.id}.html?ref=${code}`; return `<li><span>${esc(en ? d.en : d.vi)}</span><button type="button" data-copy="${esc(u)}">${L("Sao chép", "Copy")}</button></li>`; }).join("") : `<li class="pt-fine">${L("Không có bài phù hợp.", "No matching article.")}</li>`; };
    q.oninput = draw; draw();
  }
  function dash() {
    const d = me, box = $("#ptDash"); if (!box || !d || d.status !== "approved") return;
    const nx = TIERS[d.tier + 1], link = `https://wistonecapital.com/?ref=${d.code}`;
    const pct = nx ? Math.min(100, Math.round((d.orders - TIERS[d.tier].min) / (nx.min - TIERS[d.tier].min) * 100)) : 100;
    box.innerHTML = `<p class="pt-dash-tag">${L("Bảng điều khiển đối tác của bạn", "Your partner dashboard")}</p>
      <div class="pt-dash-h"><span class="pt-dash-av">${esc((d.full_name || "?").trim().split(/\s+/).slice(-2).map(w => w[0]).join("").toUpperCase())}</span><div><b>${esc(d.full_name)}</b><span class="pt-tier-chip">★ <span>${esc(tName(d.tier))} · ${fdNo && FD ? Math.max(+d.pct, +FD.pct) : d.pct}%</span></span></div></div>
      ${fdNo ? `<p class="pt-fd-me">★ ${L("Đối tác sáng lập", "Founding partner")} <b>#${two(fdNo)}</b> · ${L("hoa hồng tối thiểu", "minimum commission")} ${FD ? FD.pct : 20}%</p>` : ""}
      <div class="pt-link"><code>${esc(link)}</code><button type="button" data-copy="${esc(link)}">${L("Sao chép", "Copy")}</button></div>
      <details class="pt-docs" data-pt-docs><summary>${L("Liên kết theo bài viết (tài liệu miễn phí)", "Links per article (free documents)")}</summary><div class="pt-docs-b"><input type="search" class="pt-docs-q" data-pt-docq placeholder="${esc(L("Tìm bài viết…", "Search articles…"))}" aria-label="${esc(L("Tìm bài viết", "Search articles"))}"><ul class="pt-docs-l" data-pt-docl><li class="pt-fine">${L("Đang tải…", "Loading…")}</li></ul><p class="pt-fine">${L("Liên kết dẫn tới trang chia sẻ công khai của bài, chỉ đọc được tài liệu miễn phí; mã của bạn không mở khóa nội dung trả phí.", "Links go to the article's public share page, free documents only; your code never unlocks paid content.")}</p></div></details>
      <p class="pt-fine" style="margin:-8px 0 14px">${L("Mã giới thiệu", "Referral code")}: <b data-pt-code>${esc(d.code)}</b>. ${L("Gắn ?ref=" + d.code + " vào cuối bất kỳ đường dẫn nào của WISTONE cũng được.", "You can add ?ref=" + d.code + " to any WISTONE link.")}</p>
      <div class="pt-kpi"><div><b>${(+d.clicks).toLocaleString("vi-VN")}</b><span>${L("Lượt bấm", "Clicks")}</span></div><div><b>${(+d.signups).toLocaleString("vi-VN")}</b><span>${L("Khách đã gắn", "Linked customers")}</span></div><div><b>${(+d.orders).toLocaleString("vi-VN")}</b><span>${L("Đơn hợp lệ", "Valid orders")}</span></div></div>
      <div class="pt-prog"><p><span>${nx ? L("Lên " + tName(d.tier + 1), "To " + tName(d.tier + 1)) : L("Bậc cao nhất", "Top tier")}</span><b>${nx ? `${d.orders} / ${nx.min}` : "★"}</b></p><div class="pt-bar"><i style="width:${pct}%"></i></div><p class="pt-fine">${nx ? L(`Còn ${nx.min - d.orders} đơn để nhận ${nx.pct}%`, `${nx.min - d.orders} more orders to reach ${nx.pct}%`) : L("Bạn đang hưởng tỷ lệ cao nhất", "You are on the highest rate")}</p></div>
      <div class="pt-money"><div><span>${L("Đang giữ / rà soát", "Holding / review")}</span><b>${money(d.holding)}</b></div><div><span>${L("Đã duyệt, chờ chi", "Approved, unpaid")}</span><b>${money(d.approved)}</b></div><div><span>${L("Đã nhận (sau thuế)", "Received (after tax)")}</span><b>${money(d.paid_net)}</b></div></div>
      ${(d.recent || []).length ? `<table class="pt-tbl"><thead><tr><th>${L("Ngày", "Date")}</th><th>${L("Gói", "Plan")}</th><th>${L("Hoa hồng", "Commission")}</th><th>${L("Trạng thái", "Status")}</th></tr></thead><tbody>${d.recent.slice(0, 8).map(r => `<tr><td>${esc(date(r.created_at))}</td><td>${esc(ITEM[r.item] || r.item)}<br><small>${esc(r.buyer_hint)}</small></td><td>${money(r.amount_vnd)}<br><small>${r.rate_pct}% × ${money(r.base_vnd)}</small></td><td>${st(r.status)}</td></tr>`).join("")}</tbody></table>` : `<p class="pt-fine">${L("Chưa có đơn nào. Hãy chia sẻ link của bạn tới những người thật sự cần.", "No orders yet. Share your link with people who truly need it.")}</p>`}
      ${(d.payouts || []).length ? `<h3 class="pt-h3">${L("Các lần chi trả", "Payouts")}</h3><table class="pt-tbl"><thead><tr><th>${L("Kỳ", "Period")}</th><th>${L("Tổng", "Gross")}</th><th>${L("Thuế TNCN", "Tax")}</th><th>${L("Thực nhận", "Net")}</th><th>${L("Trạng thái", "Status")}</th></tr></thead><tbody>${d.payouts.map(p => `<tr><td>${esc(p.period)}</td><td>${money(p.gross)}</td><td>${money(p.tax)}</td><td><b>${money(p.net)}</b>${p.transfer_ref ? `<br><small>${esc(p.transfer_ref)}</small>` : ""}</td><td>${st(p.status)}${p.receipt_path ? `<br><button type="button" class="pt-mini" data-bill="${esc(p.receipt_path)}">${L("Xem bill", "View receipt")}</button>` : ""}</td></tr>`).join("")}</tbody></table>` : ""}`;
    tiers(d.tier);
    const dd = box.querySelector("[data-pt-docs]"); if (dd) dd.addEventListener("toggle", () => { if (dd.open) docsList(dd); }, { once: true });
  }


  /* ---------- SUẤT ĐỐI TÁC SÁNG LẬP: đếm số thứ tự + đồng hồ (số liệu từ máy chủ: partner_founder_public, SQL v52) ---------- */
  const two = n => String(n).padStart(2, "0");
  function fdClock() {
    const el = $("#ptFdClk"); if (!el || !FD || !FD.ends_at) return;
    const ms = new Date(FD.ends_at).getTime() - (Date.now() + fdOff);
    if (ms <= 0) { clearInterval(fdTimer); fdTimer = 0; founder(); return; }
    const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
    el.innerHTML = `<span><b>${two(d)}</b>${L("ngày", "days")}</span><span><b>${two(h)}</b>${L("giờ", "hrs")}</span><span><b>${two(m)}</b>${L("phút", "min")}</span><span><b>${two(s)}</b>${L("giây", "sec")}</span>`;
  }
  function founder() {
    const sec = $("#ptFd"), box = $("#ptFdBox"); if (!sec || !box) return;
    const f = FD;
    if (!f || !f.open || !f.founder_open || !(+f.slots > 0)) { sec.hidden = true; return; }
    const slots = +f.slots, taken = Math.min(slots, +f.taken || 0), left = slots - taken, ended = f.ends_at && new Date(f.ends_at).getTime() <= Date.now() + fdOff, over = left <= 0 || ended;
    const chips = Array.from({ length: slots }, (_, i) => `<li class="${i < taken ? "is-on" : i === taken && !over ? "is-next" : ""}"${fdNo === i + 1 ? ' data-me="1"' : ""}>${two(i + 1)}</li>`).join("");
    const head = over
      ? L(`Đã đủ ${slots} suất sáng lập`, `All ${slots} founding spots are taken`)
      : L(`${slots} suất Đối tác sáng lập`, `${slots} founding partner spots`);
    const lead = over
      ? L(`Từ người thứ ${slots + 1}, hoa hồng bắt đầu ${f.base_pct}% rồi lên bậc dần tới ${TIERS[TIERS.length - 1].pct}% theo số đơn.`, `From partner #${slots + 1}, commission starts at ${f.base_pct}% and climbs to ${TIERS[TIERS.length - 1].pct}% with your order count.`)
      : L(`${slots} đối tác được duyệt đầu tiên nhận hoa hồng tối thiểu ${f.pct}% ngay từ đơn đầu, thay vì ${f.base_pct}%. Vẫn lên bậc cao hơn khi đủ đơn. Từ người thứ ${slots + 1}, hoa hồng bắt đầu ${f.base_pct}% rồi mới lên bậc.`, `The first ${slots} approved partners earn at least ${f.pct}% from their first order, instead of ${f.base_pct}%. You still climb higher tiers as orders grow. From partner #${slots + 1}, commission starts at ${f.base_pct}% and then climbs.`);
    const mine = fdNo ? `<p class="pt-fd-me">★ ${L("Bạn là Đối tác sáng lập", "You are founding partner")} <b>#${two(fdNo)}</b> · ${L("hoa hồng tối thiểu", "minimum commission")} ${f.pct}%</p>` : "";
    box.innerHTML = `<p class="pt-eye">${L("ƯU ĐÃI SÁNG LẬP", "FOUNDING OFFER")}</p><h2 class="pt-h2">${esc(head)}</h2><p class="pt-lead">${esc(lead)}</p>
      <div class="pt-fd-row"><div class="pt-fd-n"><b>${two(taken)}</b><span>/ ${slots}</span><small>${over ? L("đã có người nhận", "claimed") : L(`Còn ${left} suất`, `${left} left`)}</small></div>${!over && f.ends_at ? `<div class="pt-fd-clk" id="ptFdClk" role="timer" aria-label="${L("Thời gian còn lại", "Time left")}"></div>` : ""}</div>
      <div class="pt-bar pt-fd-bar"><i style="width:${Math.round(taken / slots * 100)}%"></i></div><ol class="pt-fd-chips" aria-label="${L("Số thứ tự đối tác sáng lập", "Founding partner numbers")}">${chips}</ol>${mine}
      <p class="pt-fine">${L("Số thứ tự được cấp khi đơn được duyệt, theo thứ tự duyệt. Mức mới chỉ áp dụng cho hoa hồng phát sinh sau khi được duyệt.", "Numbers are assigned on approval, in order of approval. The rate applies to commissions earned after approval.")}</p>`;
    sec.hidden = false;
    clearInterval(fdTimer); fdTimer = 0;
    if (!over && f.ends_at) { fdClock(); fdTimer = setInterval(fdClock, 1000); }
  }
  async function loadFounder() {
    if (!sb) return;
    try {
      const r = await sb.rpc("partner_founder_public");
      if (!r.error && r.data) { FD = r.data; fdOff = r.data.now ? new Date(r.data.now).getTime() - Date.now() : 0; }
    } catch (e) { }
    if (session) { try { const m = await sb.rpc("partner_founder_me"); if (!m.error && m.data) fdNo = +m.data; } catch (e) { } }
    founder();
    if (me && me.status === "approved" && fdNo) dash();
  }
  /* ---------- khu đăng ký / thông tin nhận tiền ---------- */
  function apply() {
    const box = $("#ptApply"); if (!box) return;
    const msg = flash ? `<p class="pt-msg${flash.t === "err" ? " is-err" : ""}" role="status">${esc(flash.m)}</p>` : "";
    if (!sb) { box.innerHTML = `<p class="pt-msg is-err">${L("Không tải được hệ thống đăng nhập. Vui lòng tải lại trang.", "Sign-in could not load. Please reload.")}</p>`; return; }
    if (state === "loading") { box.innerHTML = `<p class="pt-fine">${L("Đang tải…", "Loading…")}</p>`; return; }
    if (!session) {
      box.innerHTML = `<div class="pt-form pt-gate"><p class="pt-full">${L("Đăng nhập bằng tài khoản Google để đăng ký. Tài khoản này cũng là nơi bạn theo dõi hoa hồng.", "Sign in with Google to apply. This account is also where you track your commissions.")}</p><button type="button" class="pt-btn pt-btn-gold pt-full" data-act="login">${L("Đăng nhập Google để đăng ký", "Sign in with Google to apply")}</button></div>`; return;
    }
    if (state === "nosetup") { box.innerHTML = `<p class="pt-msg is-err">${L("Chương trình đối tác chưa được bật trên máy chủ.", "The partner program is not enabled on the server yet.")}</p>`; return; }
    const s = me ? me.status : "none";
    if (s === "pending") { box.innerHTML = `${msg}<div class="pt-form"><p class="pt-full"><b>${L("Đơn của bạn đang chờ duyệt.", "Your application is under review.")}</b> ${L("Mã dự kiến", "Proposed code")}: <b>${esc(me.code)}</b>. ${L("Chúng tôi sẽ phản hồi trong 3 ngày làm việc. Bạn có thể điền sẵn thông tin nhận tiền bên dưới.", "We will reply within 3 business days. You can fill in your payout details below in the meantime.")}</p></div>${bankForm()}`; return; }
    if (s === "suspended") { box.innerHTML = `<p class="pt-msg is-err">${L("Tài khoản đối tác đang tạm khóa. Vui lòng liên hệ WISTONE.", "Your partner account is suspended. Please contact WISTONE.")}</p>`; return; }
    if (s === "approved") { box.innerHTML = `${msg}<p class="pt-sub" style="margin-bottom:14px">${L("Bạn đã là đối tác. Bảng điều khiển ở phía trên. Hãy giữ thông tin nhận tiền chính xác để được chi trả đúng hạn.", "You are a partner. Your dashboard is above. Keep your payout details accurate to be paid on time.")}</p>${bankForm()}`; return; }
    if (SET.open === false) { box.innerHTML = `<p class="pt-msg">${L("Chương trình tạm ngừng nhận đối tác mới.", "The program is not accepting new partners right now.")}</p>`; return; }
    box.innerHTML = `${msg}${s === "rejected" ? `<p class="pt-msg is-err">${L("Đơn trước chưa được duyệt. Bạn có thể bổ sung thông tin và gửi lại.", "Your previous application was not approved. You can update it and apply again.")}</p>` : ""}
      <form class="pt-form" id="ptForm" novalidate>
        <label><span>${L("Họ và tên", "Full name")}</span><input id="fName" required maxlength="80" autocomplete="name" value="${esc((session.user.user_metadata || {}).full_name || "")}"></label>
        <label><span>Email</span><input value="${esc(session.user.email || "")}" disabled></label>
        <label><span>${L("Số điện thoại / Zalo", "Phone / Zalo")}</span><input id="fPhone" type="tel" maxlength="30" autocomplete="tel"></label>
        <label><span>${L("Kênh bạn sẽ chia sẻ", "Where you will share")}</span><select id="fCh"><option>Facebook</option><option>TikTok</option><option>YouTube</option><option>Zalo / Telegram</option><option>${L("Website / Blog", "Website / Blog")}</option><option>${L("Cộng đồng offline", "Offline community")}</option><option>${L("Khác", "Other")}</option></select></label>
        <label class="pt-full"><span>${L("Link kênh và vài dòng về khán giả của bạn", "Channel link and a few lines about your audience")}</span><textarea id="fAud" rows="3" maxlength="600"></textarea></label>
        <label class="pt-full"><span>${L("Mã giới thiệu mong muốn (4–20 chữ cái không dấu hoặc số, để trống sẽ tự tạo)", "Preferred referral code (4–20 letters or digits, leave empty to auto-generate)")}</span><input id="fCode" maxlength="20" autocapitalize="characters" autocomplete="off" placeholder="MINHANH"></label>
        <label class="pt-chk pt-full"><input type="checkbox" id="fOk" required><span>${L("Tôi đồng ý với quy tắc đối tác ở trên.", "I agree to the partner rules above.")}</span></label>
        <button class="pt-btn pt-btn-gold pt-full" type="submit"${busy ? " disabled" : ""}>${busy ? L("Đang gửi…", "Sending…") : L("Gửi đơn đăng ký", "Submit application")}</button>
      </form>`;
  }
  function bankForm() {
    const d = me || {};
    return `<form class="pt-form" id="ptBank" novalidate style="margin-top:14px"><h3 class="pt-h3 pt-full" style="margin:0">${L("Thông tin nhận tiền", "Payout details")}</h3>
      <label><span>${L("Ngân hàng", "Bank")}</span><input id="bName" maxlength="80" value="${esc(d.bank_name || "")}" placeholder="Vietcombank"></label>
      <label><span>${L("Số tài khoản", "Account number")}</span><input id="bAcc" maxlength="40" inputmode="numeric" value="${esc(d.bank_account || "")}"></label>
      <label><span>${L("Tên chủ tài khoản (không dấu)", "Account holder name")}</span><input id="bHold" maxlength="80" value="${esc(d.bank_holder || "")}" placeholder="NGUYEN VAN A"></label>
      <label><span>${L("Mã số thuế cá nhân hoặc CCCD", "Personal tax ID or national ID")}</span><input id="bTax" maxlength="20" value="${esc(d.tax_id || "")}"></label>
      <p class="pt-fine pt-full">${L(`Tên chủ tài khoản phải trùng tên người đăng ký. Mỗi lần chi từ ${money(SET.tax_threshold)} trở lên được khấu trừ ${SET.tax_rate}% thuế thu nhập cá nhân và cấp chứng từ khấu trừ theo mã số thuế hoặc CCCD này.`, `The account holder must match the applicant. Each payout of ${money(SET.tax_threshold)} or more has ${SET.tax_rate}% personal income tax withheld, with a certificate issued under this ID.`)}</p>
      <button class="pt-btn pt-full" type="submit">${L("Lưu thông tin nhận tiền", "Save payout details")}</button></form>`;
  }

  function paint() { calc(); dash(); apply(); founder(); }

  async function load() {
    if (!sb) { state = "ready"; return paint(); }
    try { const r = await sb.from("partner_settings").select("*").eq("id", 1).maybeSingle(); if (r.data) { SET = r.data; if (Array.isArray(r.data.tiers) && r.data.tiers.length) TIERS = r.data.tiers.map(x => ({ min: +x.min, pct: +x.pct })); } } catch (e) { }
    const { data } = await sb.auth.getSession(); session = data && data.session;
    if (session) {
      if (window.WC && WC.refClaim) WC.refClaim(sb);
      const r = await sb.rpc("partner_me");
      if (r.error) state = /function|does not exist|schema cache/i.test(r.error.message) ? "nosetup" : "ready";
      else { me = r.data; state = "ready"; try { localStorage.setItem("wc_pt", (me && me.status) || "none"); if (me && me.status === "approved" && /^[A-Z0-9]{4,20}$/.test(me.code || "")) localStorage.setItem("wc_pt_code", me.code); else localStorage.removeItem("wc_pt_code"); } catch (e) { } }
    } else state = "ready";
    paint();
    loadFounder();
  }

  async function onSubmit(e) {
    const f = e.target; if (!f || !f.id) return;
    if (f.id === "ptForm") {
      e.preventDefault(); if (busy) return;
      const name = $("#fName").value.trim();
      if (name.length < 2) { flash = { t: "err", m: L("Vui lòng nhập họ tên.", "Please enter your name.") }; return apply(); }
      if (!$("#fOk").checked) { flash = { t: "err", m: L("Bạn cần đồng ý với quy tắc đối tác.", "Please accept the partner rules.") }; return apply(); }
      busy = true; apply();
      const r = await sb.rpc("partner_apply", { p_name: name, p_phone: $("#fPhone") ? $("#fPhone").value : "", p_channel: $("#fCh").value, p_audience: $("#fAud").value, p_code: $("#fCode").value });
      busy = false;
      const M = { ok: L("Đã gửi đơn. Chúng tôi sẽ phản hồi trong 3 ngày làm việc.", "Application sent. We will reply within 3 business days."), code_taken: L("Mã này đã có người dùng, hãy chọn mã khác.", "That code is taken, please choose another."), bad_code: L("Mã chỉ gồm 4–20 chữ cái không dấu hoặc số, và không chứa ADMIN, WISTONE, SUPREME.", "Code must be 4–20 letters or digits and must not contain ADMIN, WISTONE or SUPREME."), closed: L("Chương trình tạm ngừng nhận đối tác mới.", "The program is closed to new partners."), bad_input: L("Thông tin chưa hợp lệ, vui lòng kiểm tra lại.", "Some details are invalid.") };
      if (r.error) flash = { t: "err", m: L("Không gửi được: ", "Could not send: ") + r.error.message };
      else flash = { t: r.data === "ok" ? "ok" : "err", m: M[r.data] || String(r.data) };
      if (!r.error && r.data === "ok") { const m2 = await sb.rpc("partner_me"); me = m2.data; }
      return paint();
    }
    if (f.id === "ptBank") {
      e.preventDefault();
      const r = await sb.rpc("partner_save_bank", { p_bank: $("#bName").value, p_account: $("#bAcc").value, p_holder: $("#bHold").value, p_tax_id: $("#bTax").value });
      flash = r.error || r.data !== "ok" ? { t: "err", m: L("Không lưu được thông tin nhận tiền.", "Could not save payout details.") } : { t: "ok", m: L("Đã lưu thông tin nhận tiền.", "Payout details saved.") };
      const m2 = await sb.rpc("partner_me"); if (!m2.error) me = m2.data;
      return paint();
    }
  }
  async function onClick(e) {
    const a = e.target.closest("[data-act],[data-copy],[data-bill]"); if (!a) return;
    if (a.dataset.bill && sb) { const r = await sb.storage.from("partner-receipts").createSignedUrl(a.dataset.bill, 300); if (!r.error) window.open(r.data.signedUrl, "_blank", "noopener"); return; }
    if (a.dataset.copy) { try { await navigator.clipboard.writeText(a.dataset.copy); } catch (x) { } a.textContent = L("Đã chép", "Copied"); setTimeout(() => { a.textContent = L("Sao chép", "Copy"); }, 1400); return; }
    if (a.dataset.act === "login" && sb) {
      const back = location.href.split("#")[0] + "#apply";
      if (window.WC && WC.setNext) WC.setNext(back);
      await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.WC && WC.loginReturn ? WC.loginReturn("academy") : new URL("account.html", location.href).href } });
    }
  }

  function init() {
    if (!$("#ptN")) return;
    ["#ptN", "#ptV", "#ptP"].forEach(s => $(s).addEventListener("input", calc));
    document.addEventListener("submit", onSubmit);
    document.addEventListener("click", onClick);
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    paint(); load();
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", init) : init();
})();

/* Khách đến từ nút "Chia sẻ" của thử thách đọc tài liệu: giải thích cách chia sẻ có lợi hơn (link đối tác) */
(function fromChallenge() {
  if (!/[?&]from=challenge/.test(location.search)) return;
  const vi = document.documentElement.lang === "vi", hero = document.querySelector(".pt-hero .pt-w"); if (!hero) return;
  const b = document.createElement("div"); b.className = "pt-chb";
  b.innerHTML = vi
    ? `<b>Chia sẻ thử thách, nhận hoa hồng</b><p>Mã voucher của bạn chỉ dùng được 1 lần. Muốn chia sẻ cho nhiều người: đăng ký đối tác để có link riêng. Bạn bè vào đọc tài liệu và làm thử thách như bạn, khi họ mua gói bạn nhận 10–30% hoa hồng.</p><div><a class="btn btn-primary" href="#ptApply">Đăng ký đối tác miễn phí</a><button type="button" class="btn btn-ghost" data-chcp>Sao chép link thử thách</button></div>`
    : `<b>Share the challenge, earn commission</b><p>Your voucher works once. To share with many people, become a partner and get your own link. Friends read and take the challenge like you did; when they buy, you earn 10–30% commission.</p><div><a class="btn btn-primary" href="#ptApply">Become a partner, free</a><button type="button" class="btn btn-ghost" data-chcp>Copy challenge link</button></div>`;
  hero.prepend(b);
  b.querySelector("[data-chcp]").addEventListener("click", async e => {
    const code = (document.querySelector("[data-pt-code]") || {}).textContent || "";
    const url = "https://wistonecapital.com/library.html" + ((code || "").trim() ? "?ref=" + encodeURIComponent(code.trim()) : "") + "#challenge";
    try { await navigator.clipboard.writeText(url); e.target.textContent = vi ? "Đã sao chép" : "Copied"; } catch (x) { prompt("", url); }
  });
})();
