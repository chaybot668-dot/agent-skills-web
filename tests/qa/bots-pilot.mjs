/* Chạy thử 12 vai (6 Đội Đỏ + 6 Khách ảo) trên BẢN LOCAL của site (gh-pages).
   Dùng:  node tests/qa/bots-pilot.mjs .
   An toàn: chỉ đọc tệp local; mọi request ra Internet bị chặn; không tài khoản thật; không ghi gì. */
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const ROOT = path.resolve(process.argv[2] || "."); const T = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const htmls = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));
const res = []; const add = (id, name, status, evidence) => res.push({ id, name, status, evidence });
async function page(b, vp = { width: 1440, height: 900 }, extra = {}) {
  const p = await b.newPage({ viewport: vp }); p.__net = [];
  await p.addInitScript(() => { sessionStorage.setItem("wc_intro", "1"); localStorage.setItem("lang", "vi"); localStorage.setItem("langSrc", "user"); });
  await p.route("http://site.test/**", r => { const u = new URL(r.request().url()); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith("/")) f += "index.html"; if (!fs.existsSync(f) || !f.startsWith(ROOT)) return r.fulfill({ status: 404, body: "" }); const body = fs.readFileSync(f); p.__net.push([u.pathname, body.length]); r.fulfill({ body, contentType: T[path.extname(f)] || "application/octet-stream" }); });
  await p.route(/^https?:\/\/(?!site\.test)/, r => r.abort());
  return p;
}
const b = await chromium.launch();

// R-18 (XSS) XSS phản chiếu: tiêm payload vào query/hash của mọi trang
{ const bad = []; const PAY = ['"><img src=x onerror=window.__pwn=1>', "<svg onload=window.__pwn=1>", "javascript:window.__pwn=1"];
  for (const f of htmls) for (const pl of PAY) { const p = await page(b); try {
    await p.goto(`http://site.test/${f}?ref=${encodeURIComponent(pl)}&q=${encodeURIComponent(pl)}&lang=${encodeURIComponent(pl)}&next=${encodeURIComponent(pl)}#${encodeURIComponent(pl)}`, { waitUntil: "load" }); await p.waitForTimeout(250);
    if (await p.evaluate(() => window.__pwn === 1)) bad.push(f + " <- " + pl); } catch (e) {} await p.close(); }
  add("R-18", "XSS phản chiếu qua query/hash (" + htmls.length + " trang x 3 payload)", bad.length ? "FAIL" : "PASS", bad.length ? bad.join("; ") : "0 payload chạy được"); }

// R-46 (secret) Quét secret trong mọi tệp được phục vụ
{ const hits = []; const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.name === ".git" ? [] : e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const RX = [[/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "private key"], [/sk_live_[0-9A-Za-z]{10,}/, "stripe live"], [/sb_secret_[A-Za-z0-9_-]{10,}/, "Supabase secret key"], [/eyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/, "JWT"], [/(client_secret|PAYOS_[A-Z_]*KEY|PAYPAL_SECRET)["']?\s*[:=]\s*["'][A-Za-z0-9_-]{16,}/, "secret gán cứng"], [/AKIA[0-9A-Z]{16}/, "AWS key"]];
  let n = 0; for (const f of walk(ROOT)) { if (!/\.(js|html|json|md|css|mjs|txt|webmanifest)$/.test(f) || fs.statSync(f).size > 3e6) continue; n++; const s = fs.readFileSync(f, "utf8"); for (const [r, nm] of RX) if (r.test(s)) hits.push(path.relative(ROOT, f) + ": " + nm); }
  const jwt = hits.filter(h => /JWT/.test(h)); /* JWT: giải mã kiểm role; chỉ FAIL nếu role=service_role */ for (const f of walk(ROOT)) { if (!/\.(js|html|json)$/.test(f) || fs.statSync(f).size > 3e6) continue; for (const m of fs.readFileSync(f, "utf8").matchAll(/eyJ[\w-]{15,}\.(eyJ[\w-]{15,})\.[\w-]{10,}/g)) { try { const r = JSON.parse(Buffer.from(m[1], "base64url")).role; if (r && r !== "anon") hits.push(path.relative(ROOT, f) + ": JWT role=" + r); } catch {} } } const other = hits.filter(h => !/: JWT$/.test(h));
  add("R-46", "Quét secret trong " + n + " tệp công khai", other.length ? "FAIL" : "PASS", other.length ? other.join("; ") : "Không secret. JWT thấy ở: " + (jwt.map(h => h.split(":")[0]).join(", ") || "không") + " (khóa public/anon là đúng thiết kế, cần xác nhận role=anon)"); }

// R-03 CSP + liên kết target=_blank thiếu noopener
{ const noCsp = [], blank = []; for (const f of htmls) { const s = fs.readFileSync(path.join(ROOT, f), "utf8"); if (!/Content-Security-Policy/i.test(s)) noCsp.push(f); for (const m of s.matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gi)) if (!/rel=["'][^"']*noopener/i.test(m[0])) blank.push(f); }
  add("R-44", "CSP trên mọi trang + target=_blank có noopener", noCsp.length || blank.length ? "FAIL" : "PASS", `thiếu CSP: ${noCsp.join(",") || "không"}; _blank thiếu noopener (tĩnh): ${[...new Set(blank)].join(",") || "không"}`); }

// R-04 Khách vào trang quản trị: không thấy nội dung admin
{ const p = await page(b); await p.goto("http://site.test/admin.html", { waitUntil: "load" }); await p.waitForTimeout(800);
  const t = await p.evaluate(() => document.body.innerText.slice(0, 400).replace(/\s+/g, " ")); const rows = await p.evaluate(() => document.querySelectorAll("table tbody tr").length);
  add("R-11", "Khách ẩn danh vào /admin.html", rows > 0 ? "FAIL" : "PASS", `${rows} dòng dữ liệu; chữ hiển thị: "${t.slice(0, 160)}"`); await p.close(); }

// R-05 Chuyển hướng mở (open redirect) ở /s/<id>.html và go.js
{ const p = await page(b); const bad = [];
  for (const q of ["?ref=//evil.example", "?ref=https://evil.example", "?next=https://evil.example", "?to=//evil.example", "?r=javascript:alert(1)"]) { await p.goto("http://site.test/s/bat-dau-dau-tu.html" + q, { waitUntil: "load" }).catch(() => {}); await p.waitForTimeout(500); if (/evil\.example/.test(p.url())) bad.push(q); }
  add("R-05", "Open redirect ở trang chia sẻ /s/ (5 biến thể)", bad.length ? "FAIL" : "PASS", bad.length ? bad.join(",") : "Không chuyển sang miền ngoài; URL cuối: " + p.url().slice(0, 90)); await p.close(); }

// R-06 Tệp thừa công khai
{ const ex = ["vercel.json", "tests", "scripts", "tools", ".github", "package.json", ".env", "CNAME"].filter(x => fs.existsSync(path.join(ROOT, x)));
  add("R-46b", "Tệp/thư mục kỹ thuật bị phục vụ công khai", ex.some(x => x !== "CNAME") ? "FINDING" : "PASS", "Có: " + ex.join(", ") + " (tests/scripts/tools công khai là P3, không chứa secret)"); }

// C-01 Điện thoại 360px, khách mới: tràn ngang + nút kêu gọi
{ const bad = []; for (const f of ["index.html", "academy.html", "supreme.html", "library.html", "partner.html"]) { const p = await page(b, { width: 360, height: 780 }); await p.goto("http://site.test/" + f, { waitUntil: "load" }); await p.waitForTimeout(700);
  const o = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, btn: document.querySelectorAll("a.btn,button,.cta,a[class*=btn]").length })); if (o.over > 1) bad.push(`${f}: tràn ${o.over}px`); await p.close(); }
  add("C-01", "Khách mới trên điện thoại 360px: tràn ngang (5 trang)", bad.length ? "FAIL" : "PASS", bad.join("; ") || "Không tràn ngang"); }

// C-02 Link nội bộ chết (mọi html)
{ const dead = new Set(); for (const f of htmls) { const s = fs.readFileSync(path.join(ROOT, f), "utf8"); for (const m of s.matchAll(/(?:href|src)=["'](\/?[^"'#?:]+?\.(?:html|js|css|png|jpg|webp|svg|json))["'#?]/g)) { const t = m[1].replace(/^\//, ""); if (!/^https?|^\/\//.test(m[1]) && !fs.existsSync(path.join(ROOT, t))) dead.add(f + " -> " + t); } }
  add("C-20", "Link/tài nguyên nội bộ chết trong " + htmls.length + " trang", dead.size ? "FAIL" : "PASS", dead.size ? [...dead].slice(0, 10).join("; ") : "0 link chết"); }

// C-03 Mạng chậm: tải trang chủ lần đầu nặng bao nhiêu
{ const p = await page(b, { width: 390, height: 844 }); await p.goto("http://site.test/index.html", { waitUntil: "load" }); await p.waitForTimeout(1500); const kb = Math.round(p.__net.reduce((a, x) => a + x[1], 0) / 1024);
  add("C-02", "Dung lượng tải lần đầu trang chủ (local, chưa nén)", kb > 1500 ? "FINDING" : "PASS", `${kb} KB / ${p.__net.length} tệp. 3G ~400 kbps => ~${Math.round(kb * 8 / 400)} giây (chưa nén; gzip thực tế nhỏ hơn 3-4 lần)`); await p.close(); }

// C-04 Mọi bài thư viện có trang chia sẻ /s/ và đích tồn tại
{ const idx = JSON.parse(fs.readFileSync(path.join(ROOT, "s/index.json"), "utf8")); const miss = idx.filter(d => !fs.existsSync(path.join(ROOT, "s", d.id + ".html")) || !fs.existsSync(path.join(ROOT, "img/og", d.id + ".jpg")));
  const lib = fs.readFileSync(path.join(ROOT, "library.js"), "utf8"); const notInLib = idx.filter(d => !lib.includes(d.id));
  add("C-03", "Bài chia sẻ: có trang /s/ + ảnh OG + còn trong thư viện (" + idx.length + " bài)", miss.length || notInLib.length ? "FAIL" : "PASS", `thiếu trang/ảnh: ${miss.map(d => d.id).join(",") || "không"}; mồ côi: ${notInLib.map(d => d.id).join(",") || "không"}`); }

// C-05 Offline: sw.js precache tồn tại
{ const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8"); const m = sw.match(/SHELL\s*=\s*\[([\s\S]*?)\]/); const list = m ? [...m[1].matchAll(/["']([^"']+)["']/g)].map(x => x[1]) : []; const miss = list.filter(x => !/^https?:/.test(x) && x !== "/" && !fs.existsSync(path.join(ROOT, x.replace(/^\//, "").split("?")[0])));
  add("C-39", "Dùng ngoại tuyến: tệp trong service worker còn tồn tại (" + list.length + " tệp)", !list.length ? "NOT TESTED" : miss.length ? "FAIL" : "PASS", miss.length ? "thiếu: " + miss.join(",") : "đủ; addAll sẽ không vỡ"); }

// C-06 Lỗi console/JS khi khách xem 8 trang
{ const errs = []; for (const f of ["index.html", "academy.html", "supreme.html", "library.html", "learn.html", "community.html", "forum.html", "partner.html", "account.html", "rankings.html"]) { const p = await page(b); p.on("pageerror", e => errs.push(f + ": " + String(e.message).slice(0, 90))); await p.goto("http://site.test/" + f, { waitUntil: "load" }); await p.waitForTimeout(700); await p.close(); }
  add("C-01b", "Lỗi JavaScript khi khách xem 10 trang", errs.length ? "FAIL" : "PASS", errs.slice(0, 8).join("; ") || "0 lỗi JS"); }

await b.close();
console.log(JSON.stringify(res, null, 1));
