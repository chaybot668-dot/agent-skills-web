/* WISTONE CAPITAL — giao diện thanh toán.
   1) WC.countUp: số tiền chạy từ giá trị cũ sang giá trị mới (tôn trọng "giảm chuyển động").
   2) WC.pay.open: cửa sổ thanh toán VietQR: mã QR tự vẽ từ dữ liệu payOS, đồng hồ đếm ngược theo hạn thật của đơn,
      tự kiểm tra trạng thái đơn mỗi 3 giây, các trạng thái: chờ / thành công / hết hạn / lỗi.
   Không bao giờ hiện "thành công" nếu máy chủ chưa ghi đơn là PAID. Tiền tính ở máy chủ, giao diện chỉ hiển thị. */
(function () {
  "use strict";
  const WC = (window.WC = window.WC || {});
  const calm = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (s, r) => (r || document).querySelector(s);

  /* ---------- SỐ CHẠY ---------- */
  function setText(el, s) { const v = el.querySelector(".mb-num-v") || el; if (v.textContent !== s) v.textContent = s; }
  function countUp(el, to, o) {
    o = o || {};
    const fmt = o.fmt || (n => String(n));
    const from = o.from == null ? to : o.from;
    if (el._cu) { cancelAnimationFrame(el._cu); el._cu = 0; }
    el.dataset.val = String(to);
    if (calm() || from === to || !isFinite(from) || !isFinite(to)) { setText(el, fmt(to)); return; }
    const dur = Math.max(250, Math.min(o.dur || 900, 1600)), step = o.step || 1, t0 = performance.now();
    const ease = x => 1 - Math.pow(1 - x, 3);
    const frame = now => {
      const k = Math.min(1, (now - t0) / dur);
      const v = k >= 1 ? to : Math.round((from + (to - from) * ease(k)) / step) * step;
      setText(el, fmt(v));
      if (k < 1) el._cu = requestAnimationFrame(frame); else { el._cu = 0; setText(el, fmt(to)); }
    };
    setText(el, fmt(from)); el._cu = requestAnimationFrame(frame);
  }
  WC.countUp = countUp;

  /* ---------- TỪ ĐIỂN ---------- */
  const T = {
    vi: {
      title: "Thanh toán đơn hàng", close: "Đóng", s1: "Chọn gói", s2: "Quét mã", s3: "Hoàn tất",
      scan: "Quét mã bằng ứng dụng ngân hàng", scanSub: "Mở ứng dụng ngân hàng, chọn quét mã QR rồi xác nhận. Số tiền và nội dung đã được điền sẵn.",
      left: "Mã hết hạn sau", min: "phút", waiting: "Đang chờ bạn thanh toán…", checking: "Đang kiểm tra giao dịch", secure: "Thanh toán an toàn qua payOS. Chúng tôi không lưu thông tin thẻ hay tài khoản của bạn.",
      order: "Đơn hàng", listPrice: "Giá gốc", voucher: "Mã giảm giá", total: "Cần thanh toán", acc: "Chủ tài khoản", accNo: "Số tài khoản", bank: "Ngân hàng", amount: "Số tiền", content: "Nội dung chuyển khoản",
      copy: "Sao chép", copied: "✓ Đã chép", copyAll: "Sao chép toàn bộ thông tin", save: "Bạn tiết kiệm được", planTag: "Gói bạn đã chọn", warnT: "KHÔNG sửa nội dung chuyển khoản", warnD: "Hệ thống nhận dạng đơn hàng và tự mở khóa dựa trên đúng nội dung này. Nếu bạn sửa, xóa hoặc thêm chữ, hệ thống sẽ không nhận ra khoản thanh toán và không mở khóa được. Hãy quét mã QR hoặc bấm Chép rồi dán nguyên văn. Số tiền cũng phải đúng.", open: "Mở trang thanh toán payOS", cancel: "Hủy thanh toán",
      okT: "Thanh toán thành công", okD: "Quyền truy cập của bạn đã được mở. Cảm ơn bạn đã tin tưởng WISTONE CAPITAL.", okBtn: "Vào xem tài liệu",
      exT: "Mã thanh toán đã hết hạn", exD: "Chưa nhận được tiền cho đơn này. Nếu bạn đã chuyển khoản, vui lòng chờ ít phút: hệ thống sẽ tự mở quyền khi nhận được tiền.", exBtn: "Tạo mã mới",
      misT: "Cần kiểm tra thủ công", misD: "Số tiền nhận được không khớp với đơn hàng. Quyền chưa được mở. Vui lòng liên hệ hỗ trợ kèm mã đơn.",
      noQr: "Chưa lấy được mã QR. Hãy mở trang thanh toán payOS để thanh toán:", code: "Mã đơn", step1: "Mở ứng dụng ngân hàng", step2: "Quét mã QR", step3: "Xác nhận thanh toán",
      alt: "Mã QR thanh toán VietQR", netErr: "Mạng không ổn định, đang thử lại…", late: "Đã hết hạn nhưng vẫn đang kiểm tra giao dịch muộn…",
    },
    en: {
      title: "Complete your payment", close: "Close", s1: "Choose plan", s2: "Scan code", s3: "Done",
      scan: "Scan with your banking app", scanSub: "Open your banking app, choose scan QR and confirm. The amount and reference are filled in for you.",
      left: "Code expires in", min: "min", waiting: "Waiting for your payment…", checking: "Checking your transfer", secure: "Secure payment through payOS. We never store your card or account details.",
      order: "Order", listPrice: "List price", voucher: "Voucher", total: "Amount due", acc: "Account name", accNo: "Account number", bank: "Bank", amount: "Amount", content: "Transfer reference",
      copy: "Copy", copied: "✓ Copied", copyAll: "Copy all payment details", save: "You save", planTag: "Your selected plan", warnT: "Do NOT change the transfer reference", warnD: "Our system identifies your order and unlocks access from this exact reference. If you edit, delete or add anything, we cannot recognise the payment and access will not unlock. Scan the QR or use Copy and paste it exactly. The amount must match too.", open: "Open the payOS payment page", cancel: "Cancel payment",
      okT: "Payment received", okD: "Your access is now open. Thank you for choosing WISTONE CAPITAL.", okBtn: "Go to my documents",
      exT: "This payment code has expired", exD: "We have not received money for this order. If you already transferred, please wait a few minutes: access opens automatically once we receive it.", exBtn: "Create a new code",
      misT: "Needs a manual check", misD: "The amount received does not match the order. Access has not been opened. Please contact support with your order code.",
      noQr: "We could not load the QR code. Open the payOS payment page to pay:", code: "Order code", step1: "Open your banking app", step2: "Scan the QR code", step3: "Confirm payment",
      alt: "VietQR payment code", netErr: "Connection unstable, retrying…", late: "Expired, but still checking for a late transfer…",
    },
  };
  /* Mã ngân hàng (BIN) phổ biến để hiện tên; không có trong danh sách thì ẩn dòng, không đoán. */
  const BANKS = { 970422: "MB Bank", 970436: "Vietcombank", 970415: "VietinBank", 970418: "BIDV", 970407: "Techcombank", 970432: "VPBank", 970423: "TPBank", 970416: "ACB", 970403: "Sacombank", 970405: "Agribank" };

  /* ---------- MÃ QR (SVG) ---------- */
  function qrSvg(text, label) {
    if (!text || typeof window.qrcode !== "function") return "";
    try {
      const q = window.qrcode(0, "M"); q.addData(String(text)); q.make();
      const n = q.getModuleCount(), m = 4; let d = "";
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += "M" + (c + m) + " " + (r + m) + "h1v1h-1z";
      const s = n + m * 2;
      return `<svg class="py-qr-svg" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges" role="img" aria-label="${esc(label)}"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#0b0f19"/></svg>`;
    } catch (e) { return ""; }
  }
  WC.qrSvg = qrSvg;

  const planName = (label, lg) => { if (/^Supreme Lounge tron doi$/i.test(String(label || ""))) return lg === "en" ? "Supreme Lounge Lifetime" : "Supreme Lounge trọn đời"; const sp = /^Supreme Lounge (\d+) nam$/i.exec(String(label || "")); if (sp) return lg === "en" ? "Supreme Lounge " + sp[1] + (sp[1] === "1" ? " year" : " years") : "Supreme Lounge " + sp[1] + " năm"; const m = /^Goi thanh vien(?: (\d+) thang)?$/i.exec(String(label || "")); return m ? (lg === "en" ? (m[1] ? m[1] + "-month membership" : "Membership") : "Gói thành viên" + (m[1] ? " " + m[1] + " tháng" : "")) : String(label || ""); };
  const fmtVnd = n => Number(n).toLocaleString("vi-VN") + " đ";
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
  const RING = 2 * Math.PI * 26;

  function open(opts) {
    const d = opts.data || {}, lang = () => ((opts.lang && opts.lang()) === "en" ? "en" : "vi"), tx = k => T[lang()][k];
    const sb = opts.sb, code = d.orderCode;
    const now0 = Date.now(), expiresAt = Number(d.expiresAt) || now0 + 15 * 60_000, total = Math.max(60_000, expiresAt - now0);
    const prevFocus = document.activeElement;
    let state = "wait", closed = false, pollT = 0, tickT = 0, netErr = false, lateChecks = 0;

    const ov = document.createElement("div"); ov.className = "py-ov"; ov.dataset.state = "wait";
    const hasQr = !!d.qrCode, qr = hasQr ? qrSvg(d.qrCode, tx("alt")) : "";
    const bank = BANKS[String(d.bin)] || "";
    const rows = [
      d.accountName ? ["acc", d.accountName, false] : null, d.accountNumber ? ["accNo", d.accountNumber, true] : null, bank ? ["bank", bank, false] : null,
      ["amount", fmtVnd(d.amount), true, String(d.amount)], d.description ? ["content", d.description, true] : null,
    ].filter(Boolean).map(([k, v, cp, raw]) => `<div class="py-row${k === "content" ? " is-hot" : k === "acc" || k === "accNo" || k === "amount" ? " is-key" : ""}"><dt>${esc(tx(k))}</dt><dd><span class="py-v${k === "accNo" || k === "content" ? " is-mono" : ""}">${esc(v)}</span>${cp ? `<button type="button" class="py-copy" data-copy="${esc(raw || v)}" aria-label="${esc(tx("copy") + ": " + tx(k))}">${esc(tx("copy"))}</button>` : ""}</dd></div>`).join("");
    const discount = Number(d.discount) > 0;
    ov.innerHTML = `<div class="py-modal" role="dialog" aria-modal="true" aria-labelledby="pyT" tabindex="-1">
      <header class="py-head"><div><p class="py-brand">WISTONE CAPITAL</p><h2 id="pyT">${esc(tx("title"))}</h2></div><button type="button" class="py-x" data-close aria-label="${esc(tx("close"))}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></header>
      <ol class="py-steps" aria-label="${esc(tx("s1") + " / " + tx("s2") + " / " + tx("s3"))}"><li class="is-done"><i>1</i><span>${esc(tx("s1"))}</span></li><li class="is-now" data-step="2"><i>2</i><span>${esc(tx("s2"))}</span></li><li data-step="3"><i>3</i><span>${esc(tx("s3"))}</span></li></ol>
      <div class="py-body">
        <section class="py-left" aria-labelledby="pyS"><h3 id="pyS" class="py-h">${esc(tx("scan"))}</h3><p class="py-sub">${esc(tx("scanSub"))}</p>
          <div class="py-qr${hasQr && qr ? "" : " is-none"}">${hasQr && qr ? `<div class="py-qr-f">${qr}<i class="py-scanline" aria-hidden="true"></i><span class="py-c c1"></span><span class="py-c c2"></span><span class="py-c c3"></span><span class="py-c c4"></span></div>` : `<p class="py-noqr">${esc(tx("noQr"))}${d.checkoutUrl ? ` <a class="py-open" href="${esc(d.checkoutUrl)}" target="_blank" rel="noopener noreferrer">${esc(tx("open"))}</a>` : ""}</p>`}
            <div class="py-over py-over-ex" hidden><b>${esc(tx("exT"))}</b></div></div>
          <div class="py-timer"><svg viewBox="0 0 60 60" width="56" height="56" aria-hidden="true"><circle cx="30" cy="30" r="26" class="py-ring-bg"/><circle cx="30" cy="30" r="26" class="py-ring" style="stroke-dasharray:${RING.toFixed(2)};stroke-dashoffset:0" transform="rotate(-90 30 30)"/></svg>
            <div><span class="py-tl">${esc(tx("left"))}</span><b class="py-time" role="timer" aria-live="off">${mmss(expiresAt - now0)}</b></div></div>
          <p class="py-live" role="status" aria-live="polite"><i class="py-dot" aria-hidden="true"></i><span class="py-live-t">${esc(tx("waiting"))}</span></p>
        </section>
        <section class="py-right" aria-label="${esc(tx("order"))}">
          <div class="py-sum"><p class="py-tag">${esc(tx("planTag"))}</p><p class="py-item"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor" opacity=".18"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${esc(planName(d.label, lang()))}</span></p>${discount ? `<p class="py-line"><span>${esc(tx("listPrice"))}</span><del>${esc(fmtVnd(d.listAmount))}</del></p><p class="py-line is-off"><span>${esc(tx("voucher"))}${d.voucher ? ` <code>${esc(d.voucher)}</code>` : ""}</span><b>−${esc(fmtVnd(d.discount))}</b></p><p class="py-save">✦ ${esc(tx("save"))} <b>${esc(fmtVnd(d.discount))}</b></p>` : ""}
            <p class="py-total"><span>${esc(tx("total"))}</span><b class="mb-num py-num" data-val="${esc(d.amount)}"><span class="mb-num-v" aria-hidden="true">${esc(fmtVnd(d.amount))}</span><span class="sr-only">${esc(fmtVnd(d.amount))}</span></b></p></div>
          <dl class="py-dl">${rows}</dl><button type="button" class="py-copyall" data-copy="${esc([bank, d.accountName, d.accountNumber, d.amount ? tx("amount") + ": " + d.amount : "", d.description ? tx("content") + ": " + d.description : ""].filter(Boolean).join("\n"))}">${esc(tx("copyAll"))}</button><div class="py-warn" role="note"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 3l10 18H2L12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v5M12 18.3v.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><div><b>${esc(tx("warnT"))}</b><p>${esc(tx("warnD"))}</p></div></div>
          <div class="py-act"><button type="button" class="py-cancel" data-close>${esc(tx("cancel"))}</button></div>
          <p class="py-secure"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>${esc(tx("secure"))} <span class="py-code">${esc(tx("code"))}: ${esc(code)}</span></p>
        </section>
      </div>
      <div class="py-done" hidden><div class="py-big" aria-hidden="true"></div><h3 class="py-done-t"></h3><p class="py-done-d"></p><button type="button" class="btn btn-primary py-done-b"></button></div>
    </div>`;
    document.body.appendChild(ov); document.documentElement.classList.add("py-lock");
    const modal = $(".py-modal", ov), q = s => $(s, ov);
    const numEl = q(".py-num");
    if (numEl && !calm()) countUp(numEl, Number(d.amount), { from: Math.round(Number(d.amount) * 0.6 / 1000) * 1000, fmt: fmtVnd, step: 1000, dur: 900 });
    requestAnimationFrame(() => ov.classList.add("is-in")); modal.focus({ preventScroll: true });

    const live = t => { const e = q(".py-live-t"); if (e) e.textContent = t; };
    function finish(kind) {   // kind: ok | ex | mis
      if (state === kind) return; state = kind; ov.dataset.state = kind;
      clearInterval(tickT);
      const L = q(".py-live"); if (L) L.hidden = kind === "ok";
      if (kind === "ok") {
        clearTimeout(pollT);
        const dn = q(".py-done"); dn.hidden = false; modal.classList.add("is-done");
        q(".py-done-t").textContent = tx("okT"); q(".py-done-d").textContent = (opts.okDesc && opts.okDesc(lang())) || tx("okD"); const b = q(".py-done-b"); b.textContent = opts.okText ? opts.okText(lang) : tx("okBtn");
        q(".py-big").innerHTML = '<svg viewBox="0 0 52 52" width="72" height="72"><circle class="py-ck-c" cx="26" cy="26" r="24" fill="none" stroke-width="3"/><path class="py-ck-p" d="M15 27l8 8 15-17" fill="none" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        $$s(".py-steps li", ov).forEach(li => { li.classList.remove("is-now"); li.classList.add("is-done"); });
        dn.setAttribute("role", "status");
        if (!calm()) dn.insertAdjacentHTML("afterbegin", `<span class="py-confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${(i % 7) * 90}ms;--h:${[42, 48, 150, 36][i % 4]}"></i>`).join("")}</span>`); b.focus({ preventScroll: true });
        try { opts.onPaid && opts.onPaid(); } catch (e) { }
      } else if (kind === "ex") {
        q(".py-over-ex").hidden = false; q(".py-qr").classList.add("is-expired"); live(tx("late")); q(".py-time").textContent = "00:00";
        const act = q(".py-act"); if (opts.onRetry && !q(".py-retry")) act.insertAdjacentHTML("afterbegin", `<button type="button" class="btn btn-primary py-retry">${esc(tx("exBtn"))}</button>`);
        q(".py-sub").textContent = tx("exD");
      } else if (kind === "mis") {
        clearTimeout(pollT); q(".py-over-ex").hidden = false; q(".py-over-ex b").textContent = tx("misT"); q(".py-qr").classList.add("is-expired"); q(".py-sub").textContent = tx("misD"); live(tx("misT"));
      }
    }
    const $$s = (s, r) => Array.from((r || document).querySelectorAll(s));
    function tick() {
      const left = expiresAt - Date.now();
      const tm = q(".py-time"), rg = q(".py-ring");
      if (left <= 0) { if (state === "wait") finish("ex"); return; }
      tm.textContent = mmss(left); rg.style.strokeDashoffset = String(RING * (1 - Math.max(0, Math.min(1, left / total))));
      ov.classList.toggle("is-low", left <= 60_000);
      if (Math.ceil(left / 1000) % 60 === 0 || left <= 10_000) tm.setAttribute("aria-label", mmss(left));   // thông báo thưa, không đọc từng giây
    }
    async function poll() {
      if (closed || state === "ok" || state === "mis") return;
      let delay = 3000;
      try {
        const r = await (opts.poll ? opts.poll(code) : sb.from("orders").select("status").eq("order_code", code).maybeSingle().then(x => { if (x.error) throw x.error; return x.data && x.data.status; }));
        if (netErr) { netErr = false; live(state === "ex" ? tx("late") : tx("waiting")); }
        if (r === "PAID") return finish("ok");
        if (r === "AMOUNT_MISMATCH") return finish("mis");
      } catch (e) { if (!netErr) { netErr = true; live(tx("netErr")); } delay = 6000; }
      if (state === "ex" && ++lateChecks > 40) return;   // sau khi hết hạn chỉ kiểm tra muộn thêm ~2 phút
      if (document.hidden) delay = 8000;
      pollT = setTimeout(poll, delay);
    }
    const onVis = () => { if (!document.hidden && !closed && state !== "ok") { clearTimeout(pollT); poll(); } };
    document.addEventListener("visibilitychange", onVis);

    function close(reason) {
      if (closed) return; closed = true;
      clearInterval(tickT); clearTimeout(pollT); document.removeEventListener("visibilitychange", onVis); document.removeEventListener("keydown", onKey, true);
      ov.classList.remove("is-in"); document.documentElement.classList.remove("py-lock");
      setTimeout(() => ov.remove(), calm() ? 0 : 200);
      try { prevFocus && prevFocus.focus && prevFocus.focus({ preventScroll: true }); } catch (e) { }
      try { opts.onClose && opts.onClose(reason || (state === "ok" ? "paid" : "cancel")); } catch (e) { }
    }
    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key !== "Tab") return;
      const f = $$s('button:not([disabled]),a[href],[tabindex="0"]', modal).filter(x => !x.closest("[hidden]") && x.offsetParent !== null);
      if (!f.length) return; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === a || document.activeElement === modal)) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
    document.addEventListener("keydown", onKey, true);
    ov.addEventListener("click", e => {
      const row = e.target.closest(".py-row");
      const c = e.target.closest("[data-copy]") || (row && !String(window.getSelection()) && row.querySelector("[data-copy]"));
      if (c) {
        if (c.classList.contains("is-ok")) return;
        const flash = c.closest(".py-row") || c; flash.classList.add("is-flash"); setTimeout(() => flash.classList.remove("is-flash"), 700); copy(c.dataset.copy).then(() => { const o = c.textContent; c.textContent = tx("copied"); c.classList.add("is-ok"); live(tx("copied")); setTimeout(() => { c.textContent = o; c.classList.remove("is-ok"); live(state === "ex" ? tx("late") : tx("waiting")); }, 1600); }); return; }
      if (e.target.closest(".py-retry")) { close("retry"); try { opts.onRetry && opts.onRetry(); } catch (x) { } return; }
      if (e.target.closest(".py-done-b")) { close("paid"); return; }
      if (e.target.closest("[data-close]") || e.target === ov) close();
    });
    tickT = setInterval(tick, 500); tick(); pollT = setTimeout(poll, 1500);
    return { close, state: () => state };
  }
  function copy(s) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(s).catch(() => legacy(s));
    return legacy(s);
  }
  function legacy(s) { return new Promise(res => { const a = document.createElement("textarea"); a.value = s; a.setAttribute("readonly", ""); a.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(a); a.select(); try { document.execCommand("copy"); } catch (e) { } a.remove(); res(); }); }
  WC.pay = { open };
})();
