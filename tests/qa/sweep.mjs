/* Quét giao diện: chạy `node tests/qa/sweep.mjs [vi|en]` -> in JSON các lỗi (tràn ngang, ảnh lỗi, link nội bộ chết, lỗi console, chữ bị cắt).
   Chạy cục bộ (không mạng ngoài), chế độ khách. Mock Supabase không nạp -> các trang cần đăng nhập hiện trạng thái khách. */
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "../..");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json", ".webmanifest": "application/json", ".woff2": "font/woff2" };
const lang = process.argv[2] || "vi";
const AUTH = process.argv[3] === "auth"; // đăng nhập giả lập (tests/mock-supabase.js, dữ liệu minh hoạ)
const MOCK = fs.readFileSync(path.join(ROOT, "tests/mock-supabase.js"));
const PAGES = AUTH ? ["account","learn","forum","community","partner"].map(x => x + ".html") : ["index", "academy", "supreme", "library", "rankings", "account", "learn", "forum", "community", "partner", "privacy", "terms", "admin", "offline"].map(x => x + ".html");
const VPS = [[3840,2160],[2560,1440],[1920,1080],[1600,900],[1440,900],[1366,768],[1280,800],[1024,768],[820,1180],[768,1024],[430,932],[412,915],[390,844],[375,812],[360,800],[320,640]];
const b = await chromium.launch(); const out = []; const dead = new Set();
for (const f of PAGES) for (const [w, h] of VPS) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = [], bad = [];
  p.on("pageerror", e => errs.push("js: " + String(e.message).slice(0, 120)));
  p.on("console", m => { if (m.type() === "error" && !/net::ERR_FAILED|Failed to load resource/.test(m.text())) errs.push("console: " + m.text().slice(0, 120)); });
  p.on("response", r => { const u = r.url(); if (u.startsWith("http://site.test") && r.status() >= 400) bad.push(r.status() + " " + u.replace("http://site.test", "")); });
  await p.addInitScript(l => { localStorage.setItem("lang", l); localStorage.setItem("langSrc", "user"); sessionStorage.setItem("wc_intro", "1"); }, lang);
  await p.route("http://site.test/**", r => { const u = new URL(r.request().url()); let fp = path.join(ROOT, decodeURIComponent(u.pathname)); if (fp.endsWith("/")) fp += "index.html"; if (!fs.existsSync(fp)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ body: fs.readFileSync(fp), contentType: T[path.extname(fp)] || "application/octet-stream" }); });
  await p.route(/^https?:\/\/(?!site\.test)/, r => r.abort());
  if (AUTH) { await p.route("http://site.test/vendor/supabase.js", r => r.fulfill({ body: MOCK, contentType: "text/javascript" })); await p.addInitScript(() => { window.__db = { supreme: true, products: [{ id: "doc-a", name: "Tài liệu A rất dài để thử xuống dòng trong thẻ sản phẩm", price: 299000, active: true }], rpc: {} }; }); }
  try { await p.goto("http://site.test/" + f + "?intro=1", { waitUntil: "load" }); await p.waitForTimeout(900);
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } window.scrollTo(0, 0); });
    await p.waitForTimeout(400);
  } catch (e) { errs.push("load: " + e.message.slice(0, 100)); }
  const r = await p.evaluate(() => {
    const de = document.documentElement, vw = de.clientWidth, o = [];
    const imgs = [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.currentSrc).map(i => i.currentSrc.replace(location.origin, ""));
    const wide = []; for (const el of document.body.querySelectorAll("*")) { const cs = getComputedStyle(el); if (cs.position === "fixed" || cs.display === "none") continue; const b = el.getBoundingClientRect(); if (b.width && (b.right > vw + 1) && !el.closest("[hidden],.mb-cd,table,pre,.scroll-x,[class*=marquee],[class*=ticker],svg")) { const pc = el.parentElement && getComputedStyle(el.parentElement); if (pc && /(auto|scroll|hidden|clip)/.test(pc.overflowX)) continue; wide.push(el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/)[0] : "") + ":" + Math.round(b.right - vw)); if (wide.length > 4) break; } }
    const clip = []; for (const el of document.body.querySelectorAll("h1,h2,h3,h4,p,a,button,li,span,label,td,th")) { if (!el.childElementCount && el.textContent.trim().length > 1) { const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") continue; if (el.scrollWidth > el.clientWidth + 2 && /(hidden|clip)/.test(cs.overflowX) && cs.textOverflow !== "ellipsis" && el.clientWidth > 0) { clip.push(el.tagName.toLowerCase() + ":" + el.textContent.trim().slice(0, 30)); if (clip.length > 4) break; } } }
    const small = [...document.querySelectorAll("a[href],button,input,select")].filter(e => { const b = e.getBoundingClientRect(); return b.width && b.height && (b.height < 24 || b.width < 24) && getComputedStyle(e).visibility !== "hidden" && !e.closest("[hidden]") && e.type !== "hidden" && e.type !== "checkbox" && e.type !== "radio" }).length;
    const links = [...document.querySelectorAll("a[href]")].map(a => a.getAttribute("href")).filter(h => h && !/^(#|mailto:|tel:|https?:|javascript:)/.test(h));
    const bad = [...document.querySelectorAll("a[href]")].map(a => a.getAttribute("href")).filter(h => h === "" || h === "#" || /^javascript:/.test(h));
    return { sw: de.scrollWidth - vw, imgs, wide, clip, small, links, bad, title: document.title };
  });
  for (const l of r.links) { const lp = l.split(/[?#]/)[0]; if (lp && !fs.existsSync(path.join(ROOT, lp.replace(/^\//, ""))) && !fs.existsSync(path.join(ROOT, lp.replace(/^\//, ""), "index.html"))) dead.add(f + " -> " + l); }
  if (r.sw > 1 || r.imgs.length || r.wide.length || r.clip.length || errs.length || bad.length || r.bad.length) out.push({ page: f, vp: w + "x" + h, ...(r.sw > 1 ? { overflowX: r.sw } : {}), ...(r.wide.length ? { wide: r.wide } : {}), ...(r.imgs.length ? { brokenImgs: r.imgs } : {}), ...(r.clip.length ? { clipped: r.clip } : {}), ...(errs.length ? { errs } : {}), ...(bad.length ? { http: bad } : {}), ...(r.bad.length ? { emptyLinks: r.bad } : {}) });
  await p.close();
}
await b.close();
console.log(JSON.stringify({ lang, issues: out, deadInternalLinks: [...dead] }, null, 1));
