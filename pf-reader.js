/* =====================================================================
   WISTONE CAPITAL: TRÌNH ĐỌC PREMIUM FILES (tài liệu web, không phải PDF)
   Nội dung KHÔNG nằm trong website công khai: tệp .json được tải từ kho riêng (bucket premium-pdfs)
   bằng đường dẫn ký tạm thời, quyền đọc do máy chủ kiểm tra (storage policy). Tệp này chỉ là phần hiển thị.
   Dùng: WC.pfReader.open({ doc, mark, onNav(id), onClose() })
   ===================================================================== */
(function () {
  "use strict";
  const W = (window.WC = window.WC || {});
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const strip = s => String(s || "").replace(/<[^>]*>/g, "");
  const pad = n => String(n).padStart(2, "0");
  const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const I = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
    toc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5M11 8v6M8 11h6"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };
  const LVL = { beginner: "Người mới", intermediate: "Trung cấp", advanced: "Nâng cao" };

  let root = null, doc = null, opts = {}, figs = [], io = null, lbIdx = -1, lastFocus = null;

  /* ---------------- khối nội dung ---------------- */
  function fig(key, cap, wide) {
    const im = doc.images && doc.images[key]; if (!im) return "";
    const i = figs.push({ key, cap }) - 1;
    const tall = im.h / im.w > 0.72;
    return `<figure class="pfr-fig${wide && !tall ? " is-wide" : ""}${tall ? " is-tall" : ""}"><button type="button" class="pfr-zoom" data-fig="${i}" aria-label="Phóng to: ${esc(strip(cap))}">` +
      `<img src="${im.src}" width="${im.w}" height="${im.h}" alt="${esc(strip(cap))}" loading="lazy" decoding="async" draggable="false">` +
      `<span class="pfr-wm" aria-hidden="true">${esc(opts.mark || "")}</span><i class="pfr-zi" aria-hidden="true">${I.zoom}</i></button>` +
      `<figcaption>${esc(cap)}</figcaption></figure>`;
  }
  function bars(b) {
    const max = 100;
    const line = (o, cls) => o ? `<span class="pfr-bl ${cls}" style="--x:${(o.v / max) * 100}%"></span>` : "";
    const leg = [[b.avg, "is-avg"], [b.mark, "is-mark"]].filter(x => x[0]).map(([o, c]) => `<span class="${c}">${esc(o.l)}</span>`).join("");
    return `<figure class="pfr-bars"><figcaption>${esc(b.k)}</figcaption><div class="pfr-bars-g">` +
      b.items.map(r => `<div class="pfr-br${r.star ? " is-star" : ""}"><span class="pfr-bk">${esc(r.l)}</span><span class="pfr-btr"><span class="pfr-bf" style="--w:${(r.v / max) * 100}%"></span></span><b>−${String(r.v).replace(".", ",")}%</b></div>`).join("") +
      `<div class="pfr-bls" aria-hidden="true">${line(b.avg, "is-avg")}${line(b.mark, "is-mark")}</div></div>` +
      (leg ? `<p class="pfr-leg">${leg}</p>` : "") + (b.note ? `<p class="pfr-bn">${esc(b.note)}</p>` : "") + `</figure>`;
  }
  function block(b) {
    switch (b.t) {
      case "p": return `<p>${b.h}</p>`;
      case "h": return `<h4>${b.h}</h4>`;
      case "def": return `<div class="pfr-def"><span>${esc(b.k)}</span><p>${b.h}</p></div>`;
      case "note": return `<aside class="pfr-note is-${esc(b.tone || "info")}"><b>${esc(b.k)}</b><p>${b.h}</p></aside>`;
      case "tbl": return `<div class="lr-tbl pfr-tbl${b.compact ? " is-compact" : ""}"><table><thead><tr>${b.head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>` +
        b.rows.map(r => `<tr>${r.map((c, k) => `<td data-l="${esc(strip(b.head[k]))}">${c}</td>`).join("")}</tr>`).join("") + `</tbody></table></div>`;
      case "fig": return fig(b.img, b.cap, b.wide);
      case "figs": return `<div class="pfr-figs">${b.items.map(x => fig(x.img, x.cap)).join("")}</div>`;
      case "steps": return `<ol class="pfr-steps">${b.items.map((h, i) => `<li><i>${pad(i + 1)}</i><div>${h}</div></li>`).join("")}</ol>`;
      case "check": {
        const st = lsGet("pf:chk:" + b.k, []);
        return `<div class="pfr-check" data-k="${esc(b.k)}"><div class="pfr-check-h"><span>Checklist</span><b data-cc>${st.filter(Boolean).length}/${b.items.length}</b><button type="button" data-reset>Làm lại</button></div><ul>` +
          b.items.map((h, i) => `<li><label><input type="checkbox" data-i="${i}"${st[i] ? " checked" : ""}><span class="pfr-cb" aria-hidden="true">${I.check}</span><span>${h}</span></label></li>`).join("") + `</ul></div>`;
      }
      case "cmp": return `<div class="pfr-cmp">${b.cols.map(c => `<div class="is-${esc(c.tone || "mute")}"><b>${esc(c.k)}</b><p>${c.h}</p></div>`).join("")}</div>`;
      case "flow": return `<ol class="pfr-flow">${b.items.map((h, i) => `<li><i>${pad(i + 1)}</i><span>${esc(h)}</span></li>`).join("")}</ol>`;
      case "svg": return `<figure class="pfr-svg">${b.h}<figcaption>${esc(b.cap)}</figcaption></figure>`;
      case "bars": return bars(b);
      case "xref": return `<p class="pfr-xref"><a href="${esc(b.href)}">${esc(b.h)}${I.arrow}</a></p>`;
      default: return "";
    }
  }

  /* ---------------- dựng trang ---------------- */
  function lessonsAll() { return doc.parts.flatMap(p => p.lessons); }
  function render() {
    figs = [];
    const seen = new Set(lsGet("pf:seen:" + doc.id, []));
    const total = lessonsAll().length;
    const st = doc.stats || {};
    const last = lsGet("pf:last:" + doc.id, null);
    const lastL = last && lessonsAll().find(l => l.id === last);
    const toc = doc.parts.map(p => `<li class="pfr-tp"><p><i>${esc(p.n)}</i>${esc(p.title)}</p><ol>` +
      p.lessons.map(l => `<li><a href="#${esc(l.id)}" data-l="${esc(l.id)}"${seen.has(l.id) ? ' class="is-seen"' : ""}><i>${esc(l.no)}</i><span>${esc(l.title)}</span><b aria-hidden="true">${I.check}</b></a></li>`).join("") + `</ol></li>`).join("");

    const hero = `<header class="pfr-hero"><div class="pfr-hero-t">
        <p class="pfr-kick"><span>${esc(doc.series)}</span><b>${esc(doc.edition)}</b></p>
        <h1>${esc(doc.title.split(" · ")[0])}<em>${esc(doc.edition)}</em></h1><p class="pfr-sub">${esc(doc.sub)}</p>
        <ul class="pfr-stats"><li><b>${st.parts || doc.parts.length}</b><span>phần</span></li><li><b>${st.lessons || total}</b><span>bài học</span></li><li><b>${st.charts || 0}</b><span>biểu đồ thật</span></li><li><b>${esc(LVL[doc.level] || "")}</b><span>cấp độ</span></li></ul>
        <div class="pfr-hero-a">${lastL && last !== lessonsAll()[0].id ? `<a class="btn btn-primary" href="#${esc(lastL.id)}">Đọc tiếp: ${esc(lastL.no)} ${esc(lastL.title)}</a><a class="btn btn-ghost" href="#${esc(lessonsAll()[0].id)}">Đọc từ đầu</a>` : `<a class="btn btn-primary" href="#${esc(lessonsAll()[0].id)}">Bắt đầu đọc${I.arrow}</a>`}</div>
      </div><figure class="pfr-hero-i"><img src="${esc(doc.cover)}" alt="" decoding="async"><blockquote>“${esc(doc.quote)}”<cite>WISTONE CAPITAL</cite></blockquote></figure></header>
      <section class="pfr-intro">
        <div class="pfr-ib"><h2>Lời mở đầu</h2><p>${esc(doc.lead)}</p>${doc.prereq ? `<p class="pfr-pre"><span>Nên đọc trước</span>${esc(doc.prereq.h)} <a href="#" data-doc="${esc(doc.prereq.id)}">Premium Files · Cơ bản${I.arrow}</a></p>` : ""}</div>
        <div class="pfr-ib"><h3>Bạn sẽ nhận được</h3><ul class="pfr-gets">${doc.gets.map(g => `<li>${I.check}<span>${esc(g)}</span></li>`).join("")}</ul></div>
        <div class="pfr-ib"><h3>Cách đọc hiệu quả</h3><ol class="pfr-how">${(doc.how || []).map(g => `<li>${esc(g)}</li>`).join("")}</ol></div>
      </section>
      <nav class="pfr-map" aria-label="Nội dung"><h2>Nội dung</h2><ol>${doc.parts.map(p => `<li><a href="#pfr-part-${esc(p.n)}"><i>${esc(p.n)}</i><span><b>${esc(p.title)}</b><small>${p.lessons.length} bài · ${esc(p.sub)}</small></span>${I.arrow}</a></li>`).join("")}</ol></nav>`;

    const parts = doc.parts.map((p, pi) => `<section class="pfr-part" id="pfr-part-${esc(p.n)}">
        <header class="pfr-ph"><figure><img src="${esc(p.img)}" alt="" loading="lazy" decoding="async"></figure><div><p class="pfr-pn">Phần ${esc(p.n)}</p><h2>${esc(p.title)}</h2><p>${esc(p.sub)}</p>
          <ol>${p.lessons.map(l => `<li><a href="#${esc(l.id)}"><i>${esc(l.no)}</i>${esc(l.title)}</a></li>`).join("")}</ol></div></header>
        ${p.lessons.map(l => `<article class="pfr-l" id="${esc(l.id)}" data-l="${esc(l.id)}">
          <header class="pfr-lh${l.img ? " has-img" : ""}"><div><p class="pfr-no"><i>${esc(l.no)}</i><span>Phần ${esc(p.n)} · ${esc(p.title)}</span></p><h3>${esc(l.title)}</h3>${l.lead ? `<p class="pfr-lead">${esc(l.lead)}</p>` : ""}</div>${l.img ? `<img src="${esc(l.img)}" alt="" loading="lazy" decoding="async">` : ""}</header>
          <div class="lr-body pfr-lb">${l.blocks.map(block).join("")}</div></article>`).join("")}
      </section>`).join("");

    const nx = doc.next;
    const end = `<section class="pfr-end">
        ${nx ? `<div class="pfr-next"><p>${esc(nx.k)}</p><h2>${esc(nx.title)}</h2><p>${esc(nx.h)}</p><a class="btn btn-primary" href="#" data-doc="${esc(nx.id)}">${nx.id === "plan-forum" ? "Tìm hiểu Supreme" : "Mở " + esc(nx.title)}${I.arrow}</a></div>` : ""}
        <div class="pfr-outro"><img src="img/pf/pf-end.webp" alt="" loading="lazy" decoding="async"><div><h2>Cảm ơn bạn đã đồng hành.</h2><p>Đầu tư là hành trình dài. Hãy bắt đầu bằng hiểu biết, đi tiếp bằng kỷ luật và để thời gian làm phần việc của nó.</p>
          <ol class="pfr-4"><li><i>01</i><b>Học</b><span>Đọc thư viện kiến thức</span></li><li><i>02</i><b>Kết nối</b><span>Tham gia cộng đồng</span></li><li><i>03</i><b>Hành động</b><span>Bắt đầu nhỏ, kỷ luật</span></li><li><i>04</i><b>Tích lũy</b><span>Để thời gian làm việc</span></li></ol>
          <p class="pfr-links"><a href="library.html">Thư viện kiến thức miễn phí${I.arrow}</a><a href="index.html#connect">Kết nối với Wistone${I.arrow}</a></p></div></div>
        <p class="pfr-disc">${esc(doc.disc)}</p>
        <p class="pfr-mk">${esc(opts.mark || "")} · © ${new Date().getFullYear()} WISTONE CAPITAL</p>
      </section>`;

    root.innerHTML = `<div class="pfr-bar"><button type="button" class="pfr-ib-btn" data-close aria-label="Đóng tài liệu">${I.back}<span>Khu học viên</span></button>
        <p class="pfr-bt"><span>${esc(doc.series)}</span><b>${esc(doc.edition)}</b></p>
        <span class="pfr-pct" data-pct>${seen.size}/${total}</span>
        <button type="button" class="pfr-ib-btn pfr-tocb" data-toc aria-expanded="false" aria-controls="pfrSide">${I.toc}<span>Mục lục</span></button>
        <button type="button" class="pfr-x" data-close aria-label="Đóng">${I.x}</button>
        <span class="pfr-prog" aria-hidden="true"><span data-prog></span></span></div>
      <div class="pfr-body" data-scroll>
        <aside class="pfr-side" id="pfrSide"><div class="pfr-side-h"><b>Mục lục</b><span data-seen>${seen.size}/${total} bài đã đọc</span></div><ol>${toc}</ol></aside>
        <div class="pfr-scrim" data-toc></div>
        <main class="pfr-main">${hero}${parts}${end}</main>
      </div>
      <div class="pfr-lbx" hidden role="dialog" aria-modal="true" aria-label="Xem biểu đồ"><div class="pfr-lbx-bar"><span data-lbc></span><button type="button" data-lbz>Phóng to</button><button type="button" class="pfr-x" data-lbx aria-label="Đóng">${I.x}</button></div>
        <div class="pfr-lbx-s" data-lbs><img alt="" draggable="false"><span class="pfr-wm" aria-hidden="true">${esc(opts.mark || "")}</span></div>
        <div class="pfr-lbx-n"><button type="button" data-lbp aria-label="Biểu đồ trước">‹</button><button type="button" data-lbn aria-label="Biểu đồ sau">›</button></div></div>`;
  }

  /* ---------------- tương tác ---------------- */
  const scroller = () => root.querySelector("[data-scroll]");
  function go(id) {
    const el = root.querySelector("#" + CSS.escape(id)); if (!el) return;
    toggleToc(false);
    scroller().scrollTo({ top: el.getBoundingClientRect().top - scroller().getBoundingClientRect().top + scroller().scrollTop - 12, behavior: "smooth" });
  }
  function toggleToc(on) {
    const open = on == null ? !root.classList.contains("toc-open") : on;
    root.classList.toggle("toc-open", open);
    root.querySelectorAll("[aria-controls=pfrSide]").forEach(b => b.setAttribute("aria-expanded", String(open)));
  }
  function markSeen(id) {
    const k = "pf:seen:" + doc.id, s = new Set(lsGet(k, []));
    lsSet("pf:last:" + doc.id, id);
    if (s.has(id)) return; s.add(id); lsSet(k, [...s]);
    const a = root.querySelector(`.pfr-side a[data-l="${CSS.escape(id)}"]`); if (a) a.classList.add("is-seen");
    const total = lessonsAll().length;
    root.querySelector("[data-seen]").textContent = `${s.size}/${total} bài đã đọc`;
    root.querySelector("[data-pct]").textContent = `${s.size}/${total}`;
  }
  function setActive(id) {
    root.querySelectorAll(".pfr-side a.is-on").forEach(a => a.classList.remove("is-on"));
    const a = root.querySelector(`.pfr-side a[data-l="${CSS.escape(id)}"]`);
    if (a) { a.classList.add("is-on"); const s = root.querySelector(".pfr-side"); const r = a.getBoundingClientRect(), rs = s.getBoundingClientRect(); if (r.top < rs.top + 60 || r.bottom > rs.bottom - 20) s.scrollTop += r.top - rs.top - rs.height / 3; }
  }
  function openLb(i) {
    if (i < 0 || i >= figs.length) return;
    lbIdx = i; const f = figs[i], im = doc.images[f.key], lb = root.querySelector(".pfr-lbx");
    const img = lb.querySelector("img"); img.src = im.src; img.alt = strip(f.cap);
    lb.querySelector("[data-lbc]").textContent = `${i + 1}/${figs.length} · ${f.cap}`;
    lb.querySelector("[data-lbs]").classList.remove("is-z"); lb.querySelector("[data-lbz]").textContent = "Phóng to";
    if (lb.hidden) { lastFocus = document.activeElement; lb.hidden = false; lb.querySelector("[data-lbx]").focus(); }
  }
  function closeLb() { const lb = root.querySelector(".pfr-lbx"); if (!lb || lb.hidden) return false; lb.hidden = true; lbIdx = -1; if (lastFocus) lastFocus.focus(); return true; }

  function bind() {
    const sc = scroller(), prog = root.querySelector("[data-prog]");
    let raf = 0;
    sc.addEventListener("scroll", () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const m = sc.scrollHeight - sc.clientHeight; prog.style.width = (m > 0 ? (sc.scrollTop / m) * 100 : 0) + "%"; }); }, { passive: true });
    io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) { const id = e.target.dataset.l; setActive(id); markSeen(id); } });
    }, { root: sc, rootMargin: "-20% 0px -65% 0px" });
    root.querySelectorAll("article.pfr-l").forEach(a => io.observe(a));
  }
  function bindOnce() {
    root.addEventListener("click", e => {
      const t = e.target;
      const c = t.closest("[data-close]"); if (c) { e.preventDefault(); close(); return; }
      if (t.closest("[data-toc]")) { toggleToc(); return; }
      const z = t.closest("[data-fig]"); if (z) { openLb(+z.dataset.fig); return; }
      if (t.closest("[data-lbx]") || t.matches(".pfr-lbx")) { closeLb(); return; }
      if (t.closest("[data-lbp]")) { openLb(lbIdx - 1); return; }
      if (t.closest("[data-lbn]")) { openLb(lbIdx + 1); return; }
      if (t.closest("[data-lbz]")) { const s = root.querySelector("[data-lbs]"); s.classList.toggle("is-z"); t.closest("[data-lbz]").textContent = s.classList.contains("is-z") ? "Vừa màn hình" : "Phóng to"; return; }
      const rs = t.closest("[data-reset]"); if (rs) { const box = rs.closest(".pfr-check"); box.querySelectorAll("input").forEach(i => { i.checked = false; }); saveChk(box); return; }
      const d = t.closest("[data-doc]"); if (d) { e.preventDefault(); if (opts.onNav) opts.onNav(d.dataset.doc); return; }
      const a = t.closest('a[href^="#"]'); if (a && a.getAttribute("href").length > 1) { e.preventDefault(); go(a.getAttribute("href").slice(1)); }
    });
    root.addEventListener("change", e => { const box = e.target.closest(".pfr-check"); if (box) saveChk(box); });
    root.addEventListener("contextmenu", e => { if (e.target.closest(".pfr-main,.pfr-lbx")) e.preventDefault(); });
    root.addEventListener("dragstart", e => { if (e.target.tagName === "IMG") e.preventDefault(); });
  }
  function saveChk(box) {
    const v = [...box.querySelectorAll("input")].map(i => i.checked);
    lsSet("pf:chk:" + box.dataset.k, v);
    box.querySelector("[data-cc]").textContent = `${v.filter(Boolean).length}/${v.length}`;
    box.classList.toggle("is-done", v.every(Boolean));
  }
  function onKey(e) {
    if (!root || root.hidden) return;
    if ((e.ctrlKey || e.metaKey) && /^[ps]$/i.test(e.key)) { e.preventDefault(); return; }
    if (e.key === "Escape") { if (!closeLb()) { if (root.classList.contains("toc-open")) toggleToc(false); else close(); } }
    if (lbIdx >= 0 && e.key === "ArrowLeft") openLb(lbIdx - 1);
    if (lbIdx >= 0 && e.key === "ArrowRight") openLb(lbIdx + 1);
  }

  function open(o) {
    opts = o || {}; doc = opts.doc;
    if (!doc || doc.kind !== "wdoc" || !Array.isArray(doc.parts)) throw new Error("bad doc");
    if (!root) { root = document.createElement("div"); root.className = "pfr"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); document.body.appendChild(root); document.addEventListener("keydown", onKey); bindOnce(); }
    root.setAttribute("aria-label", doc.title);
    root.classList.remove("toc-open"); root.hidden = false;
    document.body.style.overflow = "hidden";
    render(); bind();
    root.querySelectorAll(".pfr-check").forEach(b => b.classList.toggle("is-done", [...b.querySelectorAll("input")].every(i => i.checked)));
    root.setAttribute("tabindex", "-1"); root.focus({ preventScroll: true });
  }
  function close() {
    if (!root || root.hidden) return;
    if (io) { io.disconnect(); io = null; }
    root.hidden = true; root.innerHTML = ""; doc = null; figs = [];
    document.body.style.overflow = "";
    const cb = opts.onClose; opts = {}; if (cb) cb();
  }
  W.pfReader = { open, close, isDoc: d => !!d && d.kind === "wdoc" };
})();
