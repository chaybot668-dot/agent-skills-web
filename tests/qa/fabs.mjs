/* Kiểm tra các nút nổi (giỏ hàng, OKX, đối tác) không chồng nhau, không tràn khỏi màn hình và hộp OKX vừa màn hình.
   Chạy: node tests/qa/fabs.mjs  -> in JSON; thoát mã 1 nếu có lỗi. Chạy cục bộ, không mạng ngoài. */
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "../..");
const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const MOCK = fs.readFileSync(path.join(ROOT, "tests/mock-supabase.js"));
const b = await chromium.launch(); const bad = [];
const VPS = [[320, 568], [360, 640], [390, 844], [768, 1024], [1280, 800], [1920, 1080]];
for (const auth of [false, true]) for (const [w, h] of VPS) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.addInitScript(() => { localStorage.setItem("lang", "vi"); localStorage.setItem("langSrc", "user"); sessionStorage.setItem("wc_intro", "1"); });
  await p.route("http://site.test/**", r => { const u = new URL(r.request().url()); let fp = path.join(ROOT, decodeURIComponent(u.pathname)); if (fp.endsWith("/")) fp += "index.html"; if (!fs.existsSync(fp)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ body: fs.readFileSync(fp), contentType: T[path.extname(fp)] || "application/octet-stream" }); });
  await p.route(/^https?:\/\/(?!site\.test)/, r => r.abort());
  await p.route("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/okx_public", r => r.fulfill({ json: { open: true, promo: null, join_link: "https://okx.com/join/WISTONE" } }));
  await p.route("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/partner_founder_public", r => r.fulfill({ json: { open: true, founder_open: true, slots: 20, taken: 7, pct: 20, base_pct: 10, ends_at: null, now: new Date().toISOString() } }));
  if (auth) { await p.route("http://site.test/vendor/supabase.js", r => r.fulfill({ body: MOCK, contentType: "text/javascript" })); await p.addInitScript(() => { window.__db = { products: [], rpc: {} }; }); }
  await p.goto("http://site.test/" + (auth ? "account.html" : "library.html") + "?intro=1"); await p.waitForTimeout(1800);
  if (auth) { try { await p.evaluate(() => { const c = document.querySelector(".mb-fab"); if (c) c.hidden = false; }); } catch (e) { } }
  const r = await p.evaluate(() => {
    const els = [...document.querySelectorAll(".mb-fab:not([hidden]), #wcOkxFab, #wcPtFab")].map(e => { const b = e.getBoundingClientRect(); return { id: e.id || e.className.split(" ")[0], x: b.left, y: b.top, r: b.right, b: b.bottom }; });
    const out = []; for (let i = 0; i < els.length; i++) { const a = els[i]; if (a.x < 0 || a.y < 0 || a.r > innerWidth + 1 || a.b > innerHeight + 1) out.push("ngoài màn hình: " + a.id); for (let j = i + 1; j < els.length; j++) { const c = els[j]; if (a.x < c.r && c.x < a.r && a.y < c.b && c.y < a.b) out.push("chồng nhau: " + a.id + " & " + c.id); } }
    const fab = document.getElementById("wcOkxFab"); let pop = null;
    if (fab) { fab.click(); const pp = document.getElementById("wcOkxPop"), b = pp && pp.getBoundingClientRect(); if (b && (b.top < 0 || b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.left < 0)) pop = "hộp OKX tràn màn hình: " + JSON.stringify({ t: Math.round(b.top), b: Math.round(b.bottom), h: innerHeight }); }
    return { els: els.map(e => e.id), out, pop };
  });
  if (r.out.length || r.pop) bad.push({ vp: w + "x" + h, auth, els: r.els, issues: r.out.concat(r.pop ? [r.pop] : []) });
  await p.close();
}
await b.close(); console.log(JSON.stringify(bad, null, 1)); process.exit(bad.length ? 1 : 0);
