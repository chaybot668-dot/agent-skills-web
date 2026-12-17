/* Vai C-06 (Khách đọc màn hình): ảnh thiếu alt, nút/link không tên, ô nhập không nhãn. Dùng: node tests/qa/bots-a11y.mjs . */
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const ROOT = path.resolve(process.argv[2]); const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const b = await chromium.launch(); const out = {};
for (const f of ["index", "academy", "supreme", "library", "learn", "community", "forum", "partner", "account", "rankings", "privacy", "terms"]) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.addInitScript(() => { sessionStorage.setItem("wc_intro", "1"); localStorage.setItem("lang", "vi"); localStorage.setItem("langSrc", "user"); });
  await p.route("http://site.test/**", r => { const u = new URL(r.request().url()); let fp = path.join(ROOT, decodeURIComponent(u.pathname)); if (!fs.existsSync(fp)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ body: fs.readFileSync(fp), contentType: T[path.extname(fp)] || "application/octet-stream" }); });
  await p.route(/^https?:\/\/(?!site\.test)/, r => r.abort());
  await p.goto(`http://site.test/${f}.html`, { waitUntil: "load" }); await p.waitForTimeout(900);
  out[f] = await p.evaluate(() => {
    const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
    const name = e => (e.getAttribute("aria-label") || e.getAttribute("title") || e.textContent || "").trim() || (e.querySelector("img[alt]:not([alt=''])") ? "x" : "");
    const d = (e) => e.tagName.toLowerCase() + (e.id ? "#" + e.id : "") + (typeof e.className === "string" && e.className ? "." + e.className.trim().split(/\s+/)[0] : "");
    return {
      imgNoAlt: [...document.images].filter(i => !i.hasAttribute("alt") && vis(i)).map(d).slice(0, 5),
      btnNoName: [...document.querySelectorAll("button,a[href]")].filter(e => vis(e) && !name(e)).map(d).slice(0, 6),
      inputNoLabel: [...document.querySelectorAll("input:not([type=hidden]),select,textarea")].filter(e => vis(e) && !e.getAttribute("aria-label") && !e.getAttribute("placeholder") && !(e.id && document.querySelector(`label[for="${e.id}"]`)) && !e.closest("label")).map(d).slice(0, 5),
      smallTap: [...document.querySelectorAll("button,a[href],input,select")].filter(e => { if (!vis(e)) return false; const r = e.getBoundingClientRect(); return (r.width < 32 || r.height < 32) && !(e.tagName === "A" && e.closest("p,li,span,td") && e.textContent.trim().length > 3 && e.parentElement.textContent.length > e.textContent.length + 10); }).length,
      noH1: document.querySelectorAll("h1").length === 0
    };
  }); await p.close();
}
await b.close(); console.log(JSON.stringify(out, null, 1));
