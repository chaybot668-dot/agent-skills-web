/* WISTONE CAPITAL: THỬ THÁCH TRI THỨC (đọc tài liệu miễn phí -> nhận voucher riêng cho tài khoản).
   - Khung thử thách tự vẽ vào mọi phần tử có [data-challenge] (trang chủ, thư viện, khu thành viên).
   - Tài liệu CHỈ được tính khi người học vượt bài kiểm tra trắc nghiệm ở cuối tài liệu (library.js, WC.challenge.quiz).
     Đề do máy chủ bốc ngẫu nhiên mỗi lần, đáp án không bao giờ gửi về máy (supabase/schema-v27-quiz.sql).
   - Khách chưa đăng nhập: được đọc thoải mái, nhưng phải đăng nhập mới làm bài kiểm tra và được tính. Mã do máy chủ phát, mỗi tài khoản mỗi cấp 1 mã, dùng 1 lần. */
(function () {
  "use strict";
  const W = (window.WC = window.WC || {});
  const URL0 = "https://qgmobyxanpfoclgpfwvm.supabase.co", KEY = "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71", TOK = "sb-qgmobyxanpfoclgpfwvm-auth-token";
  const lang = () => (document.documentElement.lang === "vi" ? "vi" : "en");
  const VI = {
    k: "Thử thách tri thức", h: "Học tài liệu miễn phí, vượt bài kiểm tra, nhận voucher đến {a}",
    sub: "Đọc xong mỗi tài liệu, bạn làm một bài trắc nghiệm ngắn. Đúng từ {p}% là hoàn thành tài liệu đó. Đủ mốc là nhận mã giảm giá riêng cho tài khoản của bạn.",
    read: "Bạn đã hoàn thành {n}/{m} tài liệu", t1n: "Mốc khá", t2n: "Mốc cao nhất", need: "Hoàn thành {n} tài liệu", forMin: "cho đơn từ {m}",
    left: "Còn {n} tài liệu", claim: "Nhận voucher", claiming: "Đang tạo mã…", copy: "Sao chép", copied: "Đã chép", use: "Dùng ngay", used: "Đã dùng", exp: "Hết hạn {d}", expired: "Đã hết hạn",
    guest: "Đăng nhập để làm bài kiểm tra, lưu tiến độ và nhận quà. Đọc thử thì không cần đăng nhập.", login: "Đăng nhập bằng Google",
    nextT: "Còn {n} tài liệu nữa để nhận {a}", nextGo: "Học tiếp", nextDoc: "Gợi ý: {t}", cap: "Hôm nay bạn đã hoàn thành đủ {n} tài liệu. Quay lại ngày mai để đi tiếp nhé.",
    ready: "Bạn đã đủ mốc. Bấm “Nhận voucher” để lấy mã.", done: "Bạn đã chinh phục cả hai mốc. Cảm ơn bạn đã học cùng WISTONE.",
    rules: "Chỉ tính khi vượt bài kiểm tra (đúng từ {p}%, đề mới mỗi lần làm) · tối đa {c} tài liệu/ngày · mỗi mã dùng 1 lần, hạn {d} ngày kể từ lúc nhận, áp dụng khi thanh toán bằng VND.",
    share: "Chia sẻ cho bạn bè", shareD: "Trở thành đối tác: bạn bè được giảm giá, bạn nhận hoa hồng 10–30%.",
    toastOk: "+1 tài liệu · {n}/{m}", toastT1: "Còn {k} tài liệu để nhận {a}", toastReady: "Đủ mốc! Mở thử thách để nhận voucher {a}", toastGuest: "Đăng nhập để làm bài kiểm tra và tính vào thử thách.",
    toastFast: "Đọc chậm lại một chút nhé: tài liệu này chưa được tính.", toastCap: "Hôm nay đã đủ {n} tài liệu. Ngày mai tính tiếp.", view: "Xem thử thách", closed: "Thử thách đang tạm dừng.",
    err: "Chưa nhận được mã, hãy thử lại sau ít phút.",
    cdK: "Mã hết hạn sau", warnT: "Sắp hết hạn, dùng sớm nhé", hotT: "Hết hạn trong 24 giờ tới", endAt: "Hạn cuối {d}", units: "ngày|giờ|phút|giây", dd: "{n} ngày",
    wmMiss: "Hết giờ là mã mất hẳn: bạn mất luôn khoản giảm {a} và không nhận lại được.", rmK_d3: "Đừng để lỡ", rmH_d3: "Voucher {a} của bạn sắp hết hạn", rmD_d3: "Còn chưa đến 3 ngày. Hết hạn là không lấy lại được.", rmK_d1: "24 giờ cuối", rmH_d1: "Hôm nay là cơ hội cuối để giảm {a}", rmD_d1: "Qua giờ này, mã tự mất hiệu lực.", rmK_gone: "Bạn đã bỏ lỡ", rmH_gone: "Voucher {a} đã hết hạn", rmD_gone: "Mã này không khôi phục được. Lần sau có ưu đãi, hãy dùng sớm.", rmD_back: "Còn một cơ hội cuối: đọc một tài liệu miễn phí ở thư viện và làm đạt bài kiểm tra để nhận lại mã.", rmGoBack: "Đọc một tài liệu để nhận lại", dockK: "Voucher của bạn", dockUse: "Dùng ngay", dockMin: "Thu nhỏ", dockOpen: "Mở voucher {a}, {t}", hint: "Mã của bạn còn hạn", chipL: "còn",
    welK: "Quà chào mừng", welH: "Tặng bạn {a} cho đơn từ {m}", welD: "Tạo tài khoản miễn phí để nhận ngay. Mã dùng 1 lần, có hiệu lực {h} ngày kể từ lúc bạn nhận.", welGo: "Tạo tài khoản nhận quà", welLater: "Để sau", wmK: "Quà chào mừng", wmHi: "Chào mừng {n} đến với WISTONE CAPITAL", wmHi0: "Chào mừng bạn đến với WISTONE CAPITAL", wmFresh: "Chúng tôi vừa tặng bạn một voucher dành riêng cho tài khoản của bạn. Dùng trước khi hết giờ để có mức giá tốt nhất cho khóa học đầu tiên.", wmBack: "Voucher dành riêng cho bạn vẫn còn hiệu lực. Dùng trước khi hết giờ nhé.", wmFor: "cho đơn từ {m}", gQuant: "cho Wistone Quant Trading", gSup: "cho đơn Supreme từ {m}", welH2: "Tặng bạn 2 voucher {a}", wmAlso: "Kèm thêm mã {a} {f}.", wmSecond: "Bạn đã hoàn thành bài đọc. Đây là cơ hội thứ hai: mã được cấp lại, có hạn mới.", wmCd: "Voucher hết hạn sau", wmGo: "Dùng voucher ngay", wmD: "ngày", welGot: "Đã tặng bạn voucher {a}", welGotD: "Dùng trước {t}. Mở Voucher của bạn để lấy mã.",
  };
  const EN = {
    k: "Knowledge challenge", h: "Study free documents, pass the quiz, earn a voucher up to {a}",
    sub: "After each document you take a short multiple-choice quiz. Score {p}% or more and the document is complete. Reach a milestone and get a discount code just for your account.",
    read: "You have completed {n}/{m} documents", t1n: "Milestone", t2n: "Top milestone", need: "Complete {n} documents", forMin: "on orders from {m}",
    left: "{n} to go", claim: "Claim voucher", claiming: "Creating code…", copy: "Copy", copied: "Copied", use: "Use now", used: "Used", exp: "Expires {d}", expired: "Expired",
    guest: "Sign in to take the quizzes, save progress and claim rewards. Reading needs no account.", login: "Sign in with Google",
    nextT: "{n} more to unlock {a}", nextGo: "Keep learning", nextDoc: "Suggested: {t}", cap: "You have read {n} documents today. Come back tomorrow to continue.",
    ready: "Milestone reached. Tap “Claim voucher” to get your code.", done: "You completed both milestones. Thanks for learning with WISTONE.",
    rules: "Counts only when you pass the quiz ({p}% or more, new questions every try) · up to {c} per day · each code works once, valid {d} days from claiming, for VND payments.",
    share: "Share with friends", shareD: "Become a partner: friends get a discount, you earn 10–30% commission.",
    toastOk: "+1 document · {n}/{m}", toastT1: "{k} more for {a}", toastReady: "Milestone reached! Open the challenge to claim {a}", toastGuest: "Sign in to take the quiz and count it toward the challenge.",
    toastFast: "Slow down a little: this one did not count yet.", toastCap: "{n} documents today. More tomorrow.", view: "View challenge", closed: "The challenge is paused.",
    err: "Could not create the code, please try again shortly.",
    cdK: "Code expires in", warnT: "Expiring soon, use it early", hotT: "Expires within 24 hours", endAt: "Valid until {d}", units: "days|hrs|min|sec", dd: "{n}d",
    wmMiss: "When the timer ends the code is gone, and so is your {a} discount.", rmK_d3: "Do not miss it", rmH_d3: "Your {a} voucher is ending soon", rmD_d3: "Less than 3 days left. Expired codes cannot be restored.", rmK_d1: "Last 24 hours", rmH_d1: "Today is your last chance to save {a}", rmD_d1: "After that the code stops working.", rmK_gone: "You missed it", rmH_gone: "Your {a} voucher has expired", rmD_gone: "This code cannot be restored. Next time, use it early.", rmD_back: "One last chance: read a free library document and pass its quiz to get the code back.", rmGoBack: "Read a document to get it back", dockK: "Your voucher", dockUse: "Use now", dockMin: "Minimize", dockOpen: "Open voucher {a}, {t}", hint: "Your code is valid for", chipL: "left",
    welK: "Welcome gift", welH: "{a} off orders from {m}", welD: "Create a free account to get it. Single use, valid for {h} days after you receive it.", welGo: "Create account", welLater: "Later", welGot: "You received a {a} voucher", welGotD: "Use it before {t}.", wmK: "Welcome gift", wmHi: "Welcome to WISTONE CAPITAL, {n}", wmHi0: "Welcome to WISTONE CAPITAL", wmFresh: "We just added a voucher to your account. Use it before the timer runs out.", wmBack: "Your voucher is still valid. Use it before the timer runs out.", wmFor: "on orders from {m}", gQuant: "for Wistone Quant Trading", gSup: "on Supreme orders from {m}", welH2: "Two {a} vouchers for you", wmAlso: "Plus a {a} code {f}.", wmSecond: "You finished the reading. Here is your second chance: a new code with a new deadline.", wmCd: "Voucher expires in", wmGo: "Use my voucher", wmD: "d",
  };
  const T = k => (lang() === "vi" ? VI : EN)[k] || VI[k] || k;
  const fill = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o[k] != null ? o[k] : ""));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const vnd = n => Number(n || 0).toLocaleString("vi-VN") + "₫";
  /* Loại tiền theo ngôn ngữ: tiếng Việt = VND (PayOS), tiếng Anh = USD (PayPal). Mã thưởng USD là mã riêng (SQL v39), không lẫn với mã VND. */
  const cur = () => (lang() === "vi" ? "VND" : "USD");
  const money = n => (cur() === "USD" ? "$" + Number(n || 0).toLocaleString("en-US") : vnd(n));
  const rcur = r => r.currency || "VND";
  const myRewards = () => ((me && me.rewards) || []).filter(r => rcur(r) === cur());
  const amtOf = t => (cur() === "USD" ? settings["usd_t" + t + "_amount"] : settings["t" + t + "_amount"]);
  const minOf = t => (cur() === "USD" ? settings["usd_t" + t + "_min"] : settings["t" + t + "_min"]);
  const ls = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { } } };
  const DEF = { usd_t1_amount: 20, usd_t1_min: 70, usd_t2_amount: 100, usd_t2_min: 500, open: true, t1_reads: 5, t1_amount: 100000, t1_min: 500000, t2_reads: 20, t2_amount: 500000, t2_min: 6800000, valid_days: 30, daily_cap: 8, quiz_n: 10, quiz_pass: 90, quiz_cooldown: 60 };

  function session() { try { const st = W.authStorage, raw = st ? st.getItem(TOK) : localStorage.getItem(TOK), o = raw && JSON.parse(raw); return o && (o.refresh_token || o.access_token) ? o : null; } catch (e) { return null; } }
  const signUrl = () => (W.host && W.host.areaUrl ? W.host.areaUrl("academy") : "account.html");
  const loadScript = src => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  let sbp = null;
  function client() {
    if (W.sb) return Promise.resolve(W.sb);   // trang đã có sẵn (khu thành viên): dùng chung, tránh 2 phiên song song
    if (sbp) return sbp;
    sbp = (window.supabase ? Promise.resolve() : loadScript("vendor/supabase.js")).then(() => {
      W.sb = window.supabase.createClient(URL0, KEY, { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }, W.authStorage ? { storage: W.authStorage } : {}) });
      return W.sb;
    });
    return sbp;
  }

  let me = null, settings = DEF, state = "idle", busyTier = 0, msg = "", copied = "";
  async function loadSettings() {
    try { const r = await fetch(URL0 + "/rest/v1/challenge_settings?id=eq.1&select=*", { headers: { apikey: KEY, Authorization: "Bearer " + KEY } }); const a = r.ok ? await r.json() : null; if (a && a[0]) settings = Object.assign({}, DEF, a[0]); else if (!r.ok) state = "off"; } catch (e) { }
  }
  async function refresh() {
    if (!document.querySelector("[data-challenge]") && !W.lib && !session()) return;   // trang khác: chỉ cần khi đã đăng nhập (thẻ voucher nổi)
    if (refreshing) return; refreshing = true;
    try { await doRefresh(); } finally { refreshing = false; }
  }
  let refreshing = false;
  async function doRefresh() {
    if (session()) client().then(sb => sb.rpc("launch_mine")).catch(() => { });   // nhận giá khai trương 30 ngày + chuông báo (SQL v77)
    if (!session()) { me = null; await loadSettings(); state = state === "off" ? "off" : "guest"; paint(); return; }
    try {
      const sb = await client();
      const r = await sb.rpc("challenge_me");
      if (r.error) { state = /function|schema cache|does not exist/i.test(r.error.message) ? "off" : "err"; me = null; await loadSettings(); }
      else { me = r.data; settings = Object.assign({}, DEF, me.settings || {}); state = me.login ? "user" : "guest"; }
    } catch (e) { state = "guest"; }
    paint(); welcomeUser().then(remind);
  }


  /* ---------- VOUCHER CHÀO MỪNG (SQL v41): tài khoản mới nhận ngay 1 mã cá nhân, hạn do máy chủ ghi. Khách chưa có tài khoản thấy lời mời sau vài giây.
     Số tiền, đơn tối thiểu, số giờ lấy từ welcome_offer() (bảng welcome_settings), trang không tự đặt số. Chưa chạy v41 thì không hiện gì. ---------- */
  const WELK = "wc_wel_x", WELD = 3 * 864e5;
  const WEL_T = [3, 5, 6, 7, 8];   // 3: quà Supreme; 7: quà Quant (SQL v73); 5, 6, 8: lấy lại sau khi đọc bài
  const QT = [7, 8], SUP = [3, 5];
  const giftFor = r => (QT.includes(r.tier) ? T("gQuant") : fill(T(SUP.includes(r.tier) ? "gSup" : "wmFor"), { m: money(r.min_amount) }));
  const big = n => Number(n) >= (cur() === "USD" ? 38 : 1e6);   // chỉ mời/khoe quà từ 1 triệu ($38); quà 100k khi đăng ký đã bỏ
  const isWel = r => WEL_T.includes(r.tier);
  const liveWel = () => myRewards().filter(r => isWel(r) && !r.used && new Date(r.expires_at).getTime() > Date.now()).sort((a, b) => b.amount - a.amount);
  const WELM = "wc_wel_seen";   // lần gần nhất hiện hộp chào mừng cho một mã (tối đa 1 lần / 24 giờ / mã, trừ lúc vừa tặng)
  function userName() {
    try { const o = session(), u = (o && o.user) || {}, m = u.user_metadata || {}, n = m.full_name || m.name || (u.email ? String(u.email).split("@")[0] : ""); return String(n).trim().split(/\s+/).slice(-2).join(" ").slice(0, 28); } catch (e) { return ""; }
  }
  async function welcomeUser() {
    if (state !== "user" || !me) return;
    const have = () => liveWel()[0];
    /* Lưu dự phòng mã chào mừng trên máy này (theo tài khoản) để mã không bị mất khi mạng lỗi hoặc tải chậm; máy chủ vẫn quyết định mã còn dùng được hay không */
    const keep = async g => { try { if (!g || !g.code || cur() !== "VND") return; const sb = await client(), { data } = await sb.auth.getSession(), uid = data && data.session && data.session.user && data.session.user.id; if (!uid) return; const all = JSON.parse(ls.get("wc_wel_bk") || "{}"); all[uid] = { code: g.code, amount: g.amount, min_amount: g.min_amount, expires_at: g.expires_at }; ls.set("wc_wel_bk", JSON.stringify(all)); } catch (e) { } };
    if (!myRewards().some(r => r.tier === 3)) {
      const tried = "wc_wel_try" + (cur() === "USD" ? "_usd" : "");
      if (ss.get(tried)) return;
      ss.set(tried, "1");
      try {
        const sb = await client(), r = await sb.rpc("welcome_claim", cur() === "USD" ? { p_currency: "USD" } : undefined);
        if (r && !r.error && r.data && r.data.ok && !r.data.again) { await doRefresh(); const g = have() || { tier: 3, code: r.data.code, amount: r.data.amount, min_amount: r.data.min_amount, expires_at: r.data.expires_at }; keep(g); if (g.code && big(g.amount) && new Date(g.expires_at).getTime() > Date.now()) welcomeModal(g, true); }
      } catch (e) { /* chưa chạy SQL v41: bỏ qua */ }
      return;
    }
    if (await welcomeBack()) return;
    const g = have(); if (!g) return;
    keep(g);
    if (!big(g.amount) && g.tier === 3) return;
    if (ss.get("wc_wel_mod")) return;
    let last = 0; try { last = Number((JSON.parse(ls.get(WELM) || "{}"))[g.code] || 0); } catch (e) { }
    if (Date.now() - last > DAY) welcomeModal(g, false);
  }
  /* CƠ HỘI THỨ HAI: quà chào mừng quá hạn chưa dùng + đạt kiểm tra thêm một tài liệu. Máy chủ (welcome_back) quyết định, trang chỉ hỏi. */
  const missed = () => myRewards().find(r => (r.tier === 3 || r.tier === 7) && !r.used && new Date(r.expires_at).getTime() <= Date.now() && !myRewards().some(x => [5, 6, 8].includes(x.tier)));
  async function welcomeBack() {
    if (state !== "user" || !me || !missed()) return false;
    const k = "wc_wel_back" + cur(), n = String((me.reads || []).length);
    if (ss.get(k) === n) return false;
    ss.set(k, n);
    try {
      const sb = await client(), r = await sb.rpc("welcome_back", { p_currency: cur() });
      if (!r || r.error || !r.data || !r.data.ok || r.data.again) return false;
      await doRefresh();
      const g = liveWel()[0]; if (!g) return false;
      ss.set("wc_wel_mod", ""); welcomeModal(g, true, true); remindBell();
      return true;
    } catch (e) { return false; }   // chưa chạy SQL v72
  }
  async function remindBell() { try { const sb = await client(); await sb.rpc("welcome_remind"); } catch (e) { /* chưa chạy SQL v66 */ } }
  /* NHẮC HẠN quà chào mừng: chuông (welcome_remind, SQL v66) + hộp nhắc ở mốc 3 ngày, 24 giờ, và khi đã lỡ. Mọi mốc theo hạn thật trên máy chủ; mỗi mốc hiện một lần. */
  let reminded = false;
  async function remind() {
    if (reminded || state !== "user" || !me) return;
    const r = liveWel()[0] || missed(); if (!r) return;
    reminded = true;
    await remindBell();
    const left = endOf(r) - Date.now(), k = left <= 0 ? "gone" : left <= DAY ? "d1" : left <= 3 * DAY ? "d3" : "";
    if (!k || left < -7 * DAY) return;
    const key = "wc_wel_r_" + r.code + "_" + k; if (ls.get(key)) return;
    const show = () => {
      if (document.querySelector(".wlm, .py-ov.is-in, .jy.on, .libr:not([hidden]), .acv:not([hidden]), .cd-ov.is-in")) { setTimeout(show, 4000); return; }
      ls.set(key, "1");
      const el = document.createElement("aside"); el.className = "wl-card wl-rm is-" + k; el.setAttribute("role", "alert");
      el.innerHTML = `<button type="button" class="wl-x" data-rm aria-label="${esc(T("welLater"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        <span class="wl-i">${k === "gone" ? CLOCK : GIFT}</span><div class="wl-b"><span class="wl-k">${esc(T("rmK_" + k))}</span><b>${esc(fill(T("rmH_" + k), { a: money(r.amount) }))}</b><small>${esc(T(k === "gone" && missed() ? "rmD_back" : "rmD_" + k))}</small>
        ${k === "gone" ? (missed() ? `<div class="wl-a"><a class="btn btn-primary btn-sm" href="library.html">${esc(T("rmGoBack"))}</a></div>` : "") : `<p class="wl-cd"><span data-vc-cd="${endOf(r)}" data-u="t">${esc(short(left))}</span></p><div class="wl-a"><a class="btn btn-primary btn-sm" href="${esc(useUrl(r.tier, r.code))}">${esc(T("wmGo"))}</a></div>`}</div>`;
      document.body.appendChild(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
      el.addEventListener("click", e => { if (e.target.closest("[data-rm]")) { el.classList.remove("on"); setTimeout(() => el.remove(), 300); } });
    };
    show();
  }
  let welM = null;
  function welcomeModal(r, fresh, second) {
    if (welM || ss.get("wc_wel_mod")) return;
    if (document.querySelector("dialog[open], .jy.on, .py-ov.is-in, .libr:not([hidden]), .acv:not([hidden]), .cd-ov.is-in")) { setTimeout(() => welcomeModal(r, fresh, second), 4000); return; }
    ss.set("wc_wel_mod", "1");
    try { const o = JSON.parse(ls.get(WELM) || "{}"); o[r.code] = Date.now(); ls.set(WELM, JSON.stringify(o)); } catch (e) { }
    const end = new Date(r.expires_at).getTime(), nm = userName(), go = useUrl(r.tier, r.code);
    const also = liveWel().filter(x => x.code !== r.code);
    welM = document.createElement("div"); welM.className = "wlm"; welM.setAttribute("role", "dialog"); welM.setAttribute("aria-modal", "true"); welM.setAttribute("aria-label", T("wmK"));
    welM.innerHTML = `<div class="wlm-b"><button type="button" class="wl-x" data-wm="x" aria-label="${esc(T("welLater"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <span class="wl-i">${GIFT}</span><span class="wl-k">${esc(T("wmK"))}</span>
      <h2>${esc(fill(T(nm ? "wmHi" : "wmHi0"), { n: nm }))}</h2>
      <p class="wlm-p">${esc(second ? T("wmSecond") : fresh ? T("wmFresh") : T("wmBack"))}</p>
      <div class="wlm-v"><b>${esc(kAmt(r.amount))}</b><span>${esc(giftFor(r))}</span></div>
      ${also.map(x => `<p class="wlm-p">${esc(fill(T("wmAlso"), { a: money(x.amount), f: giftFor(x) }))}</p>`).join("")}
      <ol class="wlm-days" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7].map(i => `<li class="${i <= Math.ceil((end - Date.now()) / DAY) ? "on" : ""}"></li>`).join("")}</ol><p class="wlm-miss">${esc(fill(T("wmMiss"), { a: money(r.amount) }))}</p>
      <div class="wlm-cd" data-wm-cd="${end}"><small>${esc(T("wmCd"))}</small><span class="wlm-t">--:--:--</span><small>${esc(fill(T("endAt"), { d: fmtEnd(end) }))}</small></div>
      <div class="wl-a"><a class="btn btn-primary" data-wm="go" href="${esc(go)}">${esc(T("wmGo"))}</a><button type="button" class="wl-l" data-wm="x">${esc(T("welLater"))}</button></div></div>`;
    document.body.appendChild(welM);
    const t = welM.querySelector(".wlm-t"), tick2 = () => { const left = end - Date.now(); if (left <= 0) { close(); return; } const q = parts(left); t.textContent = (q.d ? q.d + " " + T("wmD") + " " : "") + p2(q.h) + ":" + p2(q.m) + ":" + p2(q.s); };
    tick2(); const iv = setInterval(tick2, 1000), prev = document.activeElement;
    function close() { clearInterval(iv); document.removeEventListener("keydown", key); if (!welM) return; const x = welM; welM = null; x.classList.remove("on"); setTimeout(() => x.remove(), 300); try { prev && prev.focus && prev.focus(); } catch (e) { } }
    function key(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", key);
    welM.addEventListener("click", e => { const a = e.target.closest("[data-wm]"); if (a) { close(); return; } if (e.target === welM) close(); });
    requestAnimationFrame(() => requestAnimationFrame(() => { welM && welM.classList.add("on"); const g = welM && welM.querySelector('[data-wm="go"]'); g && g.focus(); }));
  }
  let welEl = null;
  async function welcomeGuest() {
    if (session() || welEl || document.querySelector(".jy.on, .py-ov.is-in, .libr:not([hidden]), .acv:not([hidden])")) return;
    try { if (Date.now() - Number(ls.get(WELK) || 0) < WELD) return; } catch (e) { }
    let o = null;
    try { const r = await fetch(URL0 + "/rest/v1/rpc/welcome_offer", { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" }, body: "{}" }); o = r.ok ? await r.json() : null; } catch (e) { }
    if (!o || !o.open) return;
    const amount = cur() === "USD" ? o.usd_amount : o.amount, min = cur() === "USD" ? o.usd_min : o.min_amount;   // chưa chạy SQL v65: không có số USD, không mời
    if (!big(amount)) return;
    if (document.querySelector("dialog[open], .wlm, .py-ov.is-in, .jy.on")) return;
    welEl = document.createElement("div"); welEl.className = "wlm wlm-guest"; welEl.setAttribute("role", "dialog"); welEl.setAttribute("aria-modal", "true"); welEl.setAttribute("aria-label", T("welK"));
    welEl.innerHTML = `<div class="wlm-b"><button type="button" class="wl-x" data-wl="x" aria-label="${esc(T("welLater"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <span class="wl-i">${GIFT}</span><span class="wl-k">${esc(T("welK"))}</span>
      ${o.quant_amount && cur() === "VND" ? `<div class="wlm-v"><b>${esc(kAmt(o.quant_amount))}</b><span>${esc(T("gQuant"))}</span></div><div class="wlm-v"><b>${esc(kAmt(amount))}</b><span>${esc(fill(T("gSup"), { m: money(min) }))}</span></div>
      <h2>${esc(fill(T("welH2"), { a: money(amount) }))}</h2>` : `<div class="wlm-v"><b>${esc(kAmt(amount))}</b><span>${esc(fill(T("wmFor"), { m: money(min) }))}</span></div>
      <h2>${esc(fill(T("welH"), { a: money(amount), m: money(min) }))}</h2>`}<p class="wlm-p">${esc(fill(T("welD"), { h: Math.round(o.valid_hours / 24) }))}</p>
      <div class="wl-a"><a class="btn btn-primary" href="${esc(signUrl())}">${esc(T("welGo"))}</a><button type="button" class="wl-l" data-wl="x">${esc(T("welLater"))}</button></div></div>`;
    document.body.appendChild(welEl); requestAnimationFrame(() => requestAnimationFrame(() => welEl && welEl.classList.add("on")));
    const dismiss = () => { if (!welEl) return; ls.set(WELK, String(Date.now())); welEl.classList.remove("on"); const x = welEl; welEl = null; document.removeEventListener("keydown", esck); setTimeout(() => x.remove(), 300); };
    const back = document.activeElement, go = welEl.querySelector(".btn-primary"); setTimeout(() => go && go.focus({ preventScroll: true }), 60);
    const esck = e => {
      if (e.key === "Escape") { dismiss(); if (back && back.focus) back.focus({ preventScroll: true }); return; }
      if (e.key !== "Tab" || !welEl) return;
      const f = welEl.querySelectorAll("a[href],button"), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === a || !welEl.contains(document.activeElement))) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && (document.activeElement === z || !welEl.contains(document.activeElement))) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener("keydown", esck);
    welEl.addEventListener("click", e => { if (e.target.closest("[data-wl]") || e.target === welEl || e.target.closest("a")) dismiss(); });
  }
  W.welcomeShowing = () => !!welEl;
  setTimeout(welcomeGuest, 8000);   // lướt khoảng 8 giây thì mời; chỉ khách chưa đăng nhập, tối đa 1 lần mỗi 3 ngày

  /* ---------- vẽ khung thử thách ---------- */
  const count = () => (state === "user" && me ? (me.reads || []).length : 0);   // chỉ tài liệu đã vượt bài kiểm tra mới được tính
  const reward = t => myRewards().find(x => x.tier === t);
  /* ---------- VOUCHER: đồng hồ đếm ngược theo ĐÚNG hạn do máy chủ ghi (expires_at = lúc nhận + valid_days ngày).
     Không có hạn giả: hết giờ là mã hết hiệu lực thật (create-payment từ chối mã quá hạn). ---------- */
  const DAY = 864e5, p2 = n => String(n).padStart(2, "0");
  const endOf = r => new Date(r.expires_at).getTime();
  const live = () => (state === "user" ? myRewards() : []).filter(r => !r.used && endOf(r) > Date.now());
  const byCode = c => (state === "user" ? myRewards() : []).find(r => r.code === c);
  const parts = ms => { ms = Math.max(0, ms); return { d: Math.floor(ms / DAY), h: Math.floor(ms % DAY / 36e5), m: Math.floor(ms % 36e5 / 6e4), s: Math.floor(ms % 6e4 / 1e3) }; };
  const lvl = ms => (ms <= DAY ? "hot" : ms <= 3 * DAY ? "warn" : "calm");
  const lvlK = l => T(l === "hot" ? "hotT" : l === "warn" ? "warnT" : "cdK");
  const pct = (ms, days) => Math.max(2, Math.min(100, ms / ((days || settings.valid_days || 30) * DAY) * 100));
  const spanOf = r => (r && isWel(r) ? 7 : 0);   // quà chào mừng: 7 ngày (SQL v66)
  const short = ms => { const p = parts(ms); return (p.d ? fill(T("dd"), { n: p.d }) + " " : "") + p2(p.h) + ":" + p2(p.m) + ":" + p2(p.s); };
  const fmtEnd = ms => new Date(ms).toLocaleString(lang() === "vi" ? "vi-VN" : "en-GB", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
  const kAmt = n => (cur() === "USD" ? "$" + Number(n || 0).toLocaleString("en-US") : n >= 1e6 ? (n / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) + "TR" : Math.round(n / 1e3) + "K");
  function cdBig(r) {
    const end = endOf(r), left = end - Date.now(), p = parts(left), l = lvl(left), U = T("units").split("|");
    return `<div class="vcd is-${l}" data-vc-cd="${end}">
      <div class="vcd-top"><span class="vcd-k" data-vk>${esc(lvlK(l))}</span><span class="vcd-end">${esc(fill(T("endAt"), { d: fmtEnd(end) }))}</span></div>
      <div class="vcd-clock" aria-hidden="true">${["d", "h", "m", "s"].map((k, i) => `<span class="vcd-u"><b data-u="${k}">${k === "d" ? p.d : p2(p[k])}</b><i>${esc(U[i])}</i></span>`).join("")}</div>
      <div class="vcd-bar" aria-hidden="true"><i data-days="${spanOf(r)}" style="width:${pct(left, spanOf(r))}%"></i></div>
      <span class="sr-only">${esc(fill(T("endAt"), { d: fmtEnd(end) }))}</span></div>`;
  }
  /* Ô gợi ý trong khung thanh toán: members.js / supreme.js chỉ cần vẽ <span class="vc-hint" data-vc-code="MÃ"></span> */
  function fillHints() {
    document.querySelectorAll(".vc-hint[data-vc-code]").forEach(el => {
      if (el.dataset.vcOn) return;
      const r = byCode(el.dataset.vcCode); if (!r || r.used || endOf(r) <= Date.now()) return;
      const end = endOf(r), l = lvl(end - Date.now());
      el.dataset.vcOn = "1"; el.className = "vc-hint is-" + l;
      el.innerHTML = `${CLOCK}<span>${esc(T("hint"))}</span> <b data-vc-cd="${end}" data-u="t">${esc(short(end - Date.now()))}</b><small>${esc(fill(T("endAt"), { d: fmtEnd(end) }))}</small>`;
    });
  }
  /* Thẻ voucher nổi: chỉ hiện khi bạn có mã còn hạn chưa dùng. Tự ẩn khi đang thấy chính mã đó (ô thử thách, ô thanh toán) hoặc khi có hộp thoại khác. */
  const DK = "wc_vdock";
  const ss = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { } } };
  let dockEl = null, dockKey = "";
  function dock() {
    const L = live().sort((a, b) => endOf(a) - endOf(b)), r = L[0];
    if (!r) { if (dockEl) { dockEl.remove(); dockEl = null; dockKey = ""; } return; }
    const pref = ss.get(DK), L0 = lvl(endOf(r) - Date.now()), mini = pref ? pref === "min" : (L0 === "calm" || window.innerWidth < 640), key = r.code + "|" + mini + "|" + lang() + "|" + L0;   // mặc định thu gọn; máy tính tự mở khi mã còn dưới 7 ngày
    if (!dockEl) { dockEl = document.createElement("aside"); dockEl.className = "vdock"; dockEl.setAttribute("aria-label", T("dockK")); document.body.appendChild(dockEl); requestAnimationFrame(() => requestAnimationFrame(() => dockEl && dockEl.classList.add("on"))); }
    if (key !== dockKey) {
      dockKey = key; dockEl.classList.toggle("is-mini", mini); dockEl.classList.toggle("is-warn", L0 === "warn"); dockEl.classList.toggle("is-hot", L0 === "hot"); dockEl.setAttribute("aria-label", T("dockK"));
      const left = endOf(r) - Date.now();
      dockEl.innerHTML = mini
        ? `<button type="button" class="vdock-chip" data-vd="open" aria-label="${esc(fill(T("dockOpen"), { a: money(r.amount), t: fill(T("endAt"), { d: fmtEnd(endOf(r)) }) }))}">${GIFT}<b>${esc(kAmt(r.amount))}</b><small aria-hidden="true">${esc(T("chipL"))}</small><span data-vc-cd="${endOf(r)}" data-u="t" aria-hidden="true">${esc(short(left))}</span></button>`
        : `<button type="button" class="vdock-x" data-vd="min" aria-label="${esc(T("dockMin"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg></button>
           <div class="vdock-h"><span class="vdock-i">${GIFT}</span><div><span class="vdock-k">${esc(T("dockK"))}</span><b class="vdock-amt">${esc(money(r.amount))}</b><small>${esc(fill(T("forMin"), { m: money(r.min_amount) }))}</small></div></div>
           ${cdBig(r)}
           <div class="vdock-a"><code>${esc(r.code)}</code><a class="btn btn-primary btn-sm" href="${esc(useUrl(r.tier, r.code))}">${esc(T("dockUse"))}${ARR}</a></div>`;
    }
    // ẩn khi đang thấy chính mã này trên trang, hoặc có lớp phủ/thông báo khác chiếm chỗ
    const seen = [...document.querySelectorAll(".vc-hint[data-vc-code], [data-ch-copy]")].some(el => {
      if ((el.dataset.vcCode || el.dataset.chCopy) !== r.code) return false;
      const b = el.getBoundingClientRect(); return b.width > 0 && b.bottom > 0 && b.top < window.innerHeight;
    });
    const busy = !!document.querySelector(".jy-nudge.on, .ch-toast.on, .wl-rm.on, .libr:not([hidden]), .acv:not([hidden]), .py-ov.is-in, .jy.on, .ln-modal, .pf-modal");
    dockEl.classList.toggle("is-away", seen || busy);
    const bar = document.querySelector(".lp-sticky.is-on"); dockEl.style.setProperty("--vd-b", bar && bar.offsetHeight ? bar.offsetHeight + 12 + "px" : "0px");
  }
  function tick() {
    if (document.hidden) return;
    const now = Date.now(); let gone = false;
    document.querySelectorAll("[data-vc-cd]").forEach(el => {
      const left = Number(el.dataset.vcCd) - now;
      if (left <= 0) { gone = true; return; }
      if (el.dataset.u === "t") { const v = short(left); if (el.textContent !== v) el.textContent = v; return; }
      const p = parts(left), l = lvl(left);
      if (!el.classList.contains("is-" + l)) { el.className = "vcd is-" + l; const k = el.querySelector("[data-vk]"); if (k) k.textContent = lvlK(l); }
      el.querySelectorAll("b[data-u]").forEach(b => { const v = b.dataset.u === "d" ? String(p.d) : p2(p[b.dataset.u]); if (b.textContent !== v) { b.textContent = v; b.classList.remove("tk"); void b.offsetWidth; b.classList.add("tk"); } });
      const i = el.querySelector(".vcd-bar i"); if (i) i.style.width = pct(left, Number(i.dataset.days)) + "%";
    });
    if (gone) { dockKey = ""; paint(); return; }
    fillHints(); dock();
  }
  let tickT = 0;
  function clock() { const on = live().length > 0; if (on && !tickT) tickT = setInterval(tick, 1000); else if (!on && tickT) { clearInterval(tickT); tickT = 0; } fillHints(); dock(); }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-vd]"); if (!b) return;
    ss.set(DK, b.dataset.vd === "min" ? "min" : "open"); dockKey = ""; dock();
    const f = dockEl && dockEl.querySelector(b.dataset.vd === "min" ? ".vdock-chip" : ".vdock-x"); if (f) f.focus();
  });
  window.addEventListener("scroll", () => { if (dockEl) { clearTimeout(dockEl._t); dockEl._t = setTimeout(dock, 120); } }, { passive: true });
  function tile(t) {
    const S = settings, need = t === 1 ? S.t1_reads : S.t2_reads, amt = amtOf(t), mn = minOf(t), n = count(), r = reward(t);
    let act = "";
    if (r) {
      const ex = new Date(r.expires_at), gone = ex.getTime() < Date.now();
      act = r.used ? `<span class="ch-tag is-used">${esc(T("used"))}</span>`
        : gone ? `<span class="ch-tag">${esc(T("expired"))}</span>`
        : `<div class="ch-code"><code>${esc(r.code)}</code><button type="button" class="ch-mini" data-ch-copy="${esc(r.code)}">${esc(copied === r.code ? T("copied") : T("copy"))}</button></div>
           <a class="btn btn-primary btn-sm ch-use" href="${esc(useUrl(t, r.code))}">${esc(T("use"))}</a>${cdBig(r)}`;
    } else if (state === "user" && n >= need) act = `<button type="button" class="btn btn-primary btn-sm ch-claim" data-ch-claim="${t}"${busyTier ? " disabled" : ""}>${esc(busyTier === t ? T("claiming") : T("claim"))}</button>`;
    else act = `<span class="ch-tag">${esc(n >= need ? T("ready").split(".")[0] : fill(T("left"), { n: Math.max(0, need - n) }))}</span>`;
    return `<div class="ch-tile${t === 2 ? " is-top" : ""}${r ? " is-got" : n >= need ? " is-ready" : ""}"><span class="ch-tn">${esc(T(t === 1 ? "t1n" : "t2n"))}</span>
      <b class="ch-amt">${esc(money(amt))}</b><span class="ch-min">${esc(fill(T("forMin"), { m: money(mn) }))}</span><span class="ch-need">${esc(fill(T("need"), { n: need }))}</span><div class="ch-act">${act}</div></div>`;
  }
  function useUrl(t, code) { if (t === 7 || t === 8) return "quant-trading.html?vc=" + encodeURIComponent(code) + "#goi"; if (t === 3 || t === 5) return "forum.html?vc=" + encodeURIComponent(code); return (t === 2 ? "learn.html?vc=" + encodeURIComponent(code) + "#t=unlock" : "account.html?vc=" + encodeURIComponent(code) + "#mbPlans"); }
  function nextDoc() { const L = W.lib && W.lib.docs ? W.lib.docs() : []; const done = new Set(state === "user" && me ? me.reads : []); return L.find(d => !done.has(d.id)) || null; }
  function html() {
    const S = settings, n = count(), max = S.t2_reads, pct = Math.min(100, (n / max) * 100), p1 = (S.t1_reads / max) * 100;
    if (state === "off" || state === "idle" || S.open === false) return "";
    const r1 = reward(1), r2 = reward(2), nd = nextDoc();
    let hint = "", btn = "";
    if (state !== "user") { hint = T("guest"); btn = `<a class="btn btn-primary ch-g" href="${esc(signUrl())}">${G}<span>${esc(T("login"))}</span></a>`; }
    else if (n >= S.t2_reads && r1 && r2) hint = T("done");
    else if ((n >= S.t1_reads && !r1) || (n >= S.t2_reads && !r2)) hint = T("ready");
    else if (me && me.today >= S.daily_cap) hint = fill(T("cap"), { n: S.daily_cap });
    else { const tgt = n < S.t1_reads ? 1 : 2; hint = fill(T("nextT"), { n: (tgt === 1 ? S.t1_reads : S.t2_reads) - n, a: money(amtOf(tgt)) }); }
    if (state === "user" && nd && !(me && me.today >= S.daily_cap) && n < S.t2_reads) btn = `<button type="button" class="btn btn-primary ch-next" data-ch-next="${esc(nd.id)}">${esc(T("nextGo"))}${ARR}</button><span class="ch-sug">${esc(fill(T("nextDoc"), { t: nd.title }))}</span>`;
    else if (state === "user" && !nd && n < S.t2_reads && !W.lib) btn = `<a class="btn btn-primary ch-next" href="library.html">${esc(T("nextGo"))}${ARR}</a>`;
    if (state !== "user" && nd) btn += `<button type="button" class="btn btn-ghost ch-next" data-ch-next="${esc(nd.id)}">${esc(T("nextGo"))}</button>`;
    return `<section class="ch" aria-label="${esc(T("k"))}"><div class="ch-glow" aria-hidden="true"></div>
      <div class="ch-head"><p class="ch-k">${TROPHY}${esc(T("k"))}</p><h2>${esc(fill(T("h"), { a: money(amtOf(2)) }))}</h2><p class="ch-sub">${esc(fill(T("sub"), { p: S.quiz_pass }))}</p></div>
      <div class="ch-track" role="progressbar" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${Math.min(n, max)}" aria-label="${esc(fill(T("read"), { n, m: max }))}">
        <div class="ch-bar"><i style="width:${pct}%"></i></div>
        <span class="ch-pin${n >= S.t1_reads ? " on" : ""}" style="left:${p1}%"><em>${S.t1_reads}</em></span><span class="ch-pin end${n >= max ? " on" : ""}" style="left:100%"><em>${max}</em></span>
        <p class="ch-count">${esc(fill(T("read"), { n: Math.min(n, max), m: max }))}</p></div>
      <div class="ch-tiles">${tile(1)}${tile(2)}</div>
      <div class="ch-hint"><p>${esc(hint)}</p><div class="ch-cta">${btn}</div></div>
      ${msg ? `<p class="ch-msg" role="alert">${esc(msg)}</p>` : ""}
      <div class="ch-foot"><p>${esc(fill(T("rules"), { c: S.daily_cap, d: S.valid_days, p: S.quiz_pass }))}</p><a class="ch-share" href="partner.html?from=challenge">${SHARE}<span><b>${esc(T("share"))}</b><small>${esc(T("shareD"))}</small></span></a></div></section>`;
  }
  const G = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 01-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0012 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 010-4.6V6.6h-4a12 12 0 000 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 001.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>';
  const ARR = '<svg class="ch-arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const TROPHY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/></svg>';
  const GIFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"/></svg>';
  const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>';
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
  function paint() {
    document.querySelectorAll("[data-challenge]").forEach(el => { el.innerHTML = html(); el.dataset.chDone = "1"; });
    dockKey = ""; clock();
    try { document.dispatchEvent(new CustomEvent("wc:challenge")); } catch (e) { }   // thư viện đánh dấu tài liệu đã hoàn thành
  }

  document.addEventListener("click", async e => {
    const c = e.target.closest("[data-ch-copy]");
    if (c) { const code = c.dataset.chCopy; try { await navigator.clipboard.writeText(code); } catch (x) { } copied = code; paint(); setTimeout(() => { copied = ""; paint(); }, 1800); return; }
    const n = e.target.closest("[data-ch-next]");
    if (n) { e.preventDefault(); if (W.lib && W.lib.open) W.lib.open(n.dataset.chNext); else location.href = "library.html#doc-" + n.dataset.chNext; return; }
    const k = e.target.closest("[data-ch-claim]");
    if (k && !busyTier) {
      busyTier = Number(k.dataset.chClaim); msg = ""; paint();
      try { const sb = await client(); let r = await sb.rpc("challenge_claim", { p_tier: busyTier, p_currency: cur() }); if (r.error && cur() === "VND") r = await sb.rpc("challenge_claim", { p_tier: busyTier }); /* chưa chạy SQL v39: vẫn nhận mã VND như cũ */ if (r.error || !r.data || !r.data.ok) msg = T("err"); }
      catch (x) { msg = T("err"); }
      busyTier = 0; await refresh();
    }
  });

  /* ---------- thông báo nhỏ sau mỗi tài liệu ---------- */
  let toastEl = null, toastT = 0;
  function toast(text, sub) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "ch-toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
    toastEl.innerHTML = `<span class="ch-toast-i">${TROPHY}</span><div><b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</div>`;
    toastEl.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("on"), 4200);
  }
  function celebrate() {   // gọi sau khi vượt bài kiểm tra và được tính
    const n = count(), S2 = settings;
    const tgt = n < S2.t1_reads ? 1 : n < S2.t2_reads ? 2 : 0, ready = (n === S2.t1_reads && !reward(1)) || (n === S2.t2_reads && !reward(2));
    toast(fill(T("toastOk"), { n: Math.min(n, S2.t2_reads), m: S2.t2_reads }), ready ? fill(T("toastReady"), { a: money(n >= S2.t2_reads ? amtOf(2) : amtOf(1)) }) : tgt ? fill(T("toastT1"), { k: (tgt === 1 ? S2.t1_reads : S2.t2_reads) - n, a: money(amtOf(tgt)) }) : "");
  }
  async function read() { if (!session()) toast(T("toastGuest"), ""); }   // giữ cho tương thích: đọc không còn được tính
  /* ---------- bài kiểm tra: máy chủ ra đề + chấm ---------- */
  const quiz = {
    async start(doc) {
      if (!session()) return { ok: false, reason: "login" };
      try { const sb = await client();
        let r = await sb.rpc("quiz_start", { p_doc: doc, p_lang: lang() });
        if (r.error && /function|schema cache|does not exist/i.test(r.error.message)) r = await sb.rpc("quiz_start", { p_doc: doc });   // chưa chạy v28: dùng bản cũ
        if (r.error) return { ok: false, reason: /function|schema cache|does not exist/i.test(r.error.message) ? "off" : "err" }; return r.data; }
      catch (e) { return { ok: false, reason: "err" }; }
    },
    async submit(attempt, answers) {
      try {
        const sb = await client(); const r = await sb.rpc("quiz_submit", { p_attempt: attempt, p_answers: answers });
        if (r.error) return { ok: false, reason: "err" };
        if (r.data && r.data.ok && r.data.passed) { await refresh(); if (r.data.counted === "ok") celebrate(); else if (r.data.counted === "daily_cap") toast(fill(T("toastCap"), { n: settings.daily_cap }), ""); welcomeBack(); }
        return r.data;
      } catch (e) { return { ok: false, reason: "err" }; }
    },
  };
  const done = id => !!(state === "user" && me && (me.reads || []).includes(id));
  const today = () => (me ? me.today || 0 : 0);
  const user = () => state === "user";

  W.challenge = { read, refresh, html, get settings() { return settings; }, count, quiz, done, today, user, toast };
  new MutationObserver(() => { if (document.querySelector(".vc-hint[data-vc-code]:not([data-vc-on])")) fillHints(); if ([...document.querySelectorAll("[data-challenge]")].some(el => !el.dataset.chDone)) { if (state === "idle") refresh(); else paint(); } })
    .observe(document.documentElement, { childList: true, subtree: true });
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refresh); else refresh();
})();
