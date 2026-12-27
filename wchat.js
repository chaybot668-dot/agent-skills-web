/* Trợ lý hỏi đáp: trả lời từ data/kb.json (nội dung đã kiểm), chạy ngay trên trình duyệt, không gửi câu hỏi đi đâu, không tự bật. */
(() => {
  "use strict";
  const viPage = () => document.documentElement.lang === "vi" || !!document.querySelector("#edge, .lg");   // bộ trả lời hiện chỉ có tiếng Việt
  const norm = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const track = n => { try { window.WC && WC.track && WC.track.event && WC.track.event(n); } catch (e) { } };
  let kb = null, box = null, log = null, input = null;
  const fab = el("button", "wch-fab", "Hỏi đáp"); fab.type = "button"; fab.setAttribute("aria-haspopup", "dialog"); fab.setAttribute("aria-expanded", "false");
  const find = q => {
    const t = " " + norm(q) + " ";
    let best = null, score = 0;
    for (const it of kb.items) { let s = 0; for (const k of it.k) if (t.includes(" " + k + " ")) s += k.length; if (s > score) { score = s; best = it; } }
    return best || kb.fallback;
  };
  const say = (who, r) => {
    const m = el("div", "wch-m " + who); m.appendChild(el("p", "", r.a));
    (r.links || []).forEach(([t, h]) => { const a = el("a", "", t + " →"); a.href = h; a.addEventListener("click", () => close()); m.appendChild(a); });
    if (r.chips) { const c = el("div", "wch-chips"); r.chips.forEach(x => { const b = el("button", "", x); b.type = "button"; b.addEventListener("click", () => ask(x)); c.appendChild(b); }); m.appendChild(c); }
    log.appendChild(m); log.scrollTop = who === "bot" ? m.offsetTop - 8 : log.scrollHeight;
  };
  const ask = q => { q = q.trim().slice(0, 200); if (!q || !kb) return; say("me", { a: q }); const r = find(q); say("bot", r); track("chat_" + (r.id || "fallback")); };
  const close = () => { if (!box) return; box.hidden = true; fab.setAttribute("aria-expanded", "false"); };
  const open = async () => {
    if (box) { box.hidden = !box.hidden; fab.setAttribute("aria-expanded", String(!box.hidden)); return; }
    box = el("div", "wch"); box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Trợ lý hỏi đáp WISTONE");
    const head = el("div", "wch-h"); head.appendChild(el("b", "", "Trợ lý WISTONE")); head.appendChild(el("span", "", "Tự động, không phải người")); const x = el("button", "", "×"); x.type = "button"; x.setAttribute("aria-label", "Đóng"); x.addEventListener("click", () => { close(); fab.focus(); }); head.appendChild(x);
    log = el("div", "wch-log"); log.setAttribute("aria-live", "polite");
    const f = el("form"); input = el("input"); input.placeholder = "Nhập câu hỏi…"; input.maxLength = 200; input.setAttribute("aria-label", "Câu hỏi"); const go = el("button", "", "Gửi"); go.type = "submit"; f.append(input, go);
    f.addEventListener("submit", e => { e.preventDefault(); ask(input.value); input.value = ""; });
    box.append(head, log, f); document.body.appendChild(box); fab.setAttribute("aria-expanded", "true");
    box.addEventListener("keydown", e => { if (e.key === "Escape") { close(); fab.focus(); } });
    track("chat_open");
    try { const r = await fetch("data/kb.json"); if (!r.ok) throw 0; kb = await r.json(); say("bot", kb.start); }
    catch (e) { say("bot", { a: "Chưa tải được nội dung hỏi đáp. Bạn liên hệ WISTONE qua biểu mẫu nhé.", links: [["Liên hệ", "index.html#contact-form"]] }); }
  };
  fab.addEventListener("click", open);
  document.body.appendChild(fab);
  /* ở đầu trang Supreme (mọi cỡ), Academy và trang chủ (màn hình hẹp) nút nổi nghỉ, để không đè lên chữ */
  const hero = document.querySelector(".sup-hero") || (matchMedia("(max-width:1100px)").matches && document.querySelector(".lp-hero,#home"));
  if (hero && "IntersectionObserver" in window) new IntersectionObserver(es => document.documentElement.classList.toggle("fab-rest", es[0].isIntersecting), { rootMargin: "-55% 0px 0px 0px" }).observe(hero);
  const sync = () => { fab.hidden = !viPage(); if (fab.hidden) close(); };
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] }); sync();
})();
