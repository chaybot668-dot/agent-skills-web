/* Sinh trang chia sẻ tĩnh /s/<id>.html (+ /s/en/) và Social Card 1200x630 cho MỌI bài trong Thư viện.
   Chạy:  node scripts/build-share.mjs [--force]      (cần playwright có sẵn; không cần mạng)
   - Social Card chỉ render MỘT LẦN (bỏ qua nếu img/og/<id>.jpg đã có, trừ --force). Không bao giờ render lúc người dùng bấm chia sẻ.
   - Thứ tự ảnh: ảnh bìa bài (img/lib/<id>.webp) -> mẫu thương hiệu. Chỉ dùng bài có trong DOCS (đều miễn phí). */
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path"; import url from "node:url";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."); const FORCE = process.argv.includes("--force");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
await pg.route("http://site.test/**", r => { const u = new URL(r.request().url()); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith("/")) f += "index.html";
  if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) }); });
await pg.route(/^https?:\/\/(?!site\.test)/, r => r.abort());
await pg.goto("http://site.test/library.html?intro=1");
const docs = await pg.evaluate(() => (window.WC_LIB_DOCS || []).map(d => ({ id: d.id, cat: d.cat, title: d.title, sum: d.sum })));
if (!docs.length) throw new Error("Không đọc được WC_LIB_DOCS");
fs.mkdirSync(path.join(ROOT, "s/en"), { recursive: true }); fs.mkdirSync(path.join(ROOT, "img/og"), { recursive: true });
const strip = s => s.replace(/<[^>]+>/g, "");
let rendered = 0;
for (const d of docs) {
  if (!/^[a-z0-9-]{2,60}$/.test(d.id)) throw new Error("id không hợp lệ: " + d.id);
  const out = path.join(ROOT, "img/og", d.id + ".jpg");
  if (FORCE || !fs.existsSync(out)) {
    const cover = path.join(ROOT, "img/lib", d.id + ".webp"), hasCover = fs.existsSync(cover);
    const img = hasCover ? "data:image/webp;base64," + fs.readFileSync(cover).toString("base64") : "";
    const logo = "data:image/png;base64," + fs.readFileSync(path.join(ROOT, "img/logo.png")).toString("base64");
    await pg.setContent(`<style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#08090A;font-family:Manrope,Inter,system-ui,sans-serif;color:#F5F4F0;position:relative;overflow:hidden}
.im{position:absolute;inset:0;background:url(${img}) center/cover;opacity:.7}.sh{position:absolute;inset:0;background:linear-gradient(90deg,#08090A 8%,rgba(8,9,10,.82) 52%,rgba(8,9,10,.25))}
.c{position:absolute;left:72px;top:72px;right:380px;bottom:72px;display:flex;flex-direction:column;justify-content:space-between}
.k{font:600 22px/1 Inter,sans-serif;letter-spacing:.2em;color:#C6A66B}h1{font:700 62px/1.12 Manrope,sans-serif;letter-spacing:-.02em;text-wrap:balance}
.f{display:flex;align-items:center;gap:16px;font:500 24px Inter,sans-serif;color:#BFC3C6}.f img{width:44px;height:44px}.ln{position:absolute;left:0;right:0;bottom:0;height:6px;background:linear-gradient(90deg,#80613B,#C6A66B,#DFCB9F)}</style>
<div class="im"></div><div class="sh"></div><div class="c"><div class="k">WISTONE CAPITAL · THƯ VIỆN ĐẦU TƯ</div><h1>${esc(d.title.vi)}</h1><div class="f"><img src="${logo}" alt="">wistonecapital.com</div></div><div class="ln"></div>`);
    await pg.waitForTimeout(150);
    await pg.screenshot({ path: out, type: "jpeg", quality: 82 }); rendered++;
  }
  for (const [lang, dir] of [["vi", "s"], ["en", "s/en"]]) {
    const title = esc(d.title[lang] + " | WISTONE CAPITAL"), desc = esc(strip(d.sum[lang] || d.sum.vi)), base = "https://wistonecapital.com", self = `${base}/${dir}/${d.id}.html`, im = `${base}/img/og/${d.id}.jpg`;
    const html = `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}"><meta name="robots" content="noindex, follow">
<link rel="canonical" href="${self}">
<meta property="og:type" content="article"><meta property="og:site_name" content="WISTONE CAPITAL"><meta property="og:locale" content="${lang === "vi" ? "vi_VN" : "en_US"}">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${self}">
<meta property="og:image" content="${im}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(d.title[lang])}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${desc}"><meta name="twitter:image" content="${im}">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin"><link rel="icon" type="image/png" sizes="32x32" href="/img/favicon-32.png"></head>
<body style="background:#08090A;color:#EAE7DF;font-family:system-ui,sans-serif;padding:32px"><script src="/s/go.js"></script>
<noscript><p><a href="/library.html#doc-${d.id}" style="color:#C6A66B">${esc(d.title[lang])}</a></p></noscript>
<p><a href="/library.html#doc-${d.id}" style="color:#C6A66B">${lang === "vi" ? "Đang mở bài viết…" : "Opening the article…"}</a></p></body></html>
`;
    fs.writeFileSync(path.join(ROOT, dir, d.id + ".html"), html);
  }
}
fs.writeFileSync(path.join(ROOT, "s/index.json"), JSON.stringify(docs.map(d => ({ id: d.id, vi: d.title.vi, en: d.title.en }))));   // danh sách bài cho bảng điều khiển đối tác (chỉ bài công khai)
await b.close();
console.log(`Trang chia sẻ: ${docs.length * 2}; Social Card mới render: ${rendered}/${docs.length}`);
