/* Kiểm thử hồi quy Wistone (không cần cài thêm gói: dùng node:test + playwright có sẵn).
   Chạy:  node --test tests/e2e.test.mjs            (bản cục bộ, phục vụ từ thư mục repo)
          LIVE=1 node --test tests/e2e.test.mjs     (thêm các ca trên web thật)
   Không dùng tài khoản thật; các ca cần đăng nhập Google được ghi rõ là chưa tự động hoá được. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import url from "node:url";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };

async function localPage(b, opts = {}) {
  const p = await b.newPage({ viewport: opts.viewport || { width: 1440, height: 900 } });
  await p.route("http://site.test/**", r => { const u = new URL(r.request().url()); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith("/")) f += "index.html"; if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || "application/octet-stream" }); });
  await p.route(/^https?:\/\/(?!site\.test)/, r => r.abort());
  if (opts.lang) await p.addInitScript(l => { localStorage.setItem("lang", l); localStorage.setItem("langSrc", "user"); }, opts.lang);
  return p;
}

test("menu chính có Academy và Supreme trên mọi trang công khai (máy tính + điện thoại)", async () => {
  const b = await chromium.launch();
  for (const f of ["index.html", "library.html", "rankings.html", "academy.html", "supreme.html", "account.html", "partner.html", "privacy.html", "terms.html"]) {
    for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const p = await localPage(b, { viewport: vp });
      await p.goto("http://site.test/" + f + "?intro=1");
      const hrefs = await p.$$eval("#menu a", as => as.map(a => a.getAttribute("href")));
      assert.ok(hrefs.some(h => /academy\.html|account\.html|academy\.wistonecapital/.test(h)), f + ": thiếu Academy");
      assert.ok(hrefs.some(h => /supreme/.test(h)), f + ": thiếu Supreme");
      assert.ok(!hrefs.some(h => !h || h === "#"), f + ": có liên kết rỗng");
      await p.close();
    }
  }
  await b.close();
});

test("đăng xuất: thu hồi phiên, xoá token, về trang chủ, báo đã đăng xuất", async () => {
  const b = await chromium.launch(); const p = await localPage(b, { lang: "vi" });
  await p.goto("http://site.test/privacy.html");
  await p.evaluate(() => { localStorage.setItem("sb-x-auth-token", "{}"); localStorage.setItem("wc_tier", "m3"); localStorage.setItem("wc_own", "%7B%7D"); sessionStorage.setItem("wc_after", "x"); });
  const calls = await p.evaluate(async () => { const c = []; const sb = { auth: { signOut: async o => { c.push(o.scope); return {}; } } }; window.__c = c; WC.logout(sb); await new Promise(r => setTimeout(r, 50)); return c; }).catch(() => ["navigated"]);
  await p.waitForURL(/index\.html\?out=1|index\.html$/, { timeout: 5000 });
  const st = await p.evaluate(() => ({ tok: localStorage.getItem("sb-x-auth-token"), tier: localStorage.getItem("wc_tier"), own: localStorage.getItem("wc_own"), note: (document.querySelector(".wc-out") || {}).textContent || "" }));
  assert.equal(st.tok, null); assert.equal(st.tier, null); assert.equal(st.own, null);
  assert.match(st.note, /đăng xuất/i);
  assert.ok(calls.includes("global") || calls[0] === "navigated");
  await b.close();
});

test("đăng xuất khi máy chủ lỗi vẫn xoá phiên cục bộ và chuyển trang", async () => {
  const b = await chromium.launch(); const p = await localPage(b);
  await p.goto("http://site.test/terms.html");
  await p.evaluate(() => { localStorage.setItem("sb-y-auth-token", "{}"); const sb = { auth: { signOut: async o => { if (o.scope === "global") throw new Error("net"); return {}; } } }; WC.logout(sb); });
  await p.waitForURL(/index\.html/, { timeout: 5000 });
  assert.equal(await p.evaluate(() => localStorage.getItem("sb-y-auth-token")), null);
  await b.close();
});

test("khách chưa đăng nhập thấy nút Đăng nhập ở trang chủ, nút mở khu học viên", async () => {
  const b = await chromium.launch();
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const p = await localPage(b, { viewport: vp, lang: "vi" }); await p.goto("http://site.test/index.html");
    const sel = vp.width > 900 ? ".nav-login" : ".menu-login";
    const a = await p.$(sel); assert.ok(a, "thiếu nút đăng nhập " + vp.width);
    if (vp.width > 900) assert.ok(await a.isVisible(), "nút đăng nhập bị ẩn");
    assert.equal(await p.$eval(sel, e => getComputedStyle(e).display === "none"), false, "nút đăng nhập bị ẩn " + vp.width);
    assert.match(await a.getAttribute("href"), /account\.html/);
    await p.close();
  }
  await b.close();
});

test("Premium Files không nằm trên trang giới thiệu Academy (đặt trong khu học viên)", () => {
  assert.ok(!fs.readFileSync(path.join(ROOT, "academy.html"), "utf8").includes('id="premium-files"'));
  assert.ok(fs.readFileSync(path.join(ROOT, "members.js"), "utf8").includes("function pfShowcase"));
});

test("không lộ nội dung trả phí trong repo công khai", () => {
  const bad = fs.readdirSync(ROOT).filter(f => /^premium-.*\.json$/.test(f));
  assert.deepEqual(bad, []);
});

const LIVE = process.env.LIVE === "1";
test("web thật: mọi tên miền trả về HTTPS 200", { skip: !LIVE }, async () => {
  for (const h of ["wistonecapital.com", "academy.wistonecapital.com", "supreme.wistonecapital.com", "vn.wistonecapital.com", "en.wistonecapital.com"]) {
    const r = await fetch("https://" + h + "/", { redirect: "follow" }); assert.equal(r.status, 200, h);
  }
  const w = await fetch("https://www.wistonecapital.com/", { redirect: "manual" }); assert.ok([301, 302, 308].includes(w.status));
});
test("web thật: Academy mở khu học viên, Supreme mở lớp học, có đường quay về trang chủ", { skip: !LIVE }, async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto("https://wistonecapital.com/", { waitUntil: "networkidle" });
  const acad = await p.$eval('#menu a.menu-acad', a => a.href); assert.match(acad, /^https:\/\/academy\.wistonecapital\.com\//);
  const sup = await p.$eval('#menu a.menu-sup', a => a.href); assert.match(sup, /^https:\/\/supreme\.wistonecapital\.com\//);
  await p.goto(acad, { waitUntil: "networkidle" }); assert.match(p.url(), /academy\.wistonecapital\.com/);
  const home = await p.$eval(".brand", a => a.href); assert.match(home, /wistonecapital\.com/);
  await p.goto("https://academy.wistonecapital.com/account.html", { waitUntil: "networkidle" });
  assert.ok(await p.$(".js-google"), "khách chưa đăng nhập phải thấy nút đăng nhập");
  await p.goto("https://supreme.wistonecapital.com/learn.html", { waitUntil: "networkidle" }); assert.match(p.url(), /supreme\.wistonecapital\.com\/learn\.html/);
  await b.close();
});
