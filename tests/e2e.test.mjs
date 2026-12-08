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
/* ---------- Supreme hub (v35): dùng Supabase GIẢ tests/mock-supabase.js, không chạm máy chủ thật ---------- */
const MOCK = fs.readFileSync(path.join(ROOT, "tests/mock-supabase.js"));
async function mockPage(b, data, opts = {}) {
  const p = await localPage(b, opts);
  await p.route("http://site.test/vendor/supabase.js", r => r.fulfill({ body: MOCK, contentType: "text/javascript" }));
  p.setDefaultTimeout(8000);
  await p.addInitScript(d => { window.__db = d; }, data);
  return p;
}
const ago = h => new Date(Date.now() - h * 36e5).toISOString();
const inDays = d => new Date(Date.now() + d * 864e5).toISOString();

test("phòng chat Supreme: hiện tin thật, gửi bằng Enter, nhận tin realtime, không còn ô 'chưa cập nhật link'", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: true, chat_messages: [{ id: 1, room: "supreme", user_id: "u2", author_name: "Lan", is_staff: false, body: "Chào cả nhà", created_at: ago(2) }, { id: 2, room: "supreme", user_id: "a1", author_name: "WISTONE CAPITAL", is_staff: true, body: "Chào mừng", created_at: ago(1) }] }, { lang: "vi" });
  await p.goto("http://site.test/learn.html#t=community");
  await p.waitForSelector(".ln-msg");
  assert.equal(await p.locator(".ln-msg").count(), 2);
  assert.equal(await p.locator("text=chưa cập nhật link").count(), 0);
  assert.equal(await p.locator(".ln-msg.is-staff .ln-tag").first().textContent(), "ADMIN");
  await p.fill("form[data-chat] textarea", "Xin chào <b>test</b>");
  await p.press("form[data-chat] textarea", "Enter");
  await p.waitForFunction(() => document.querySelectorAll(".ln-msg").length === 3);
  assert.equal(await p.locator(".ln-msg.is-me .ln-msg-t").textContent(), "Xin chào <b>test</b>");   // hiển thị dạng chữ, không chèn HTML
  assert.equal(await p.inputValue("form[data-chat] textarea"), "");
  await p.evaluate(() => window.__emit("chat_messages", "INSERT", { id: 77, room: "supreme", user_id: "u3", author_name: "Minh", is_staff: false, body: "Tin realtime", created_at: new Date().toISOString() }));
  await p.waitForFunction(() => document.querySelectorAll(".ln-msg").length === 4);
  await p.evaluate(() => window.__emit("chat_messages", "DELETE", { id: 77 }));
  await p.waitForFunction(() => document.querySelectorAll(".ln-msg").length === 3);
  await b.close();
});

test("phòng chat: máy chủ chưa chạy v35 thì quay về thẻ nhóm chat cũ, không báo lỗi", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: true, missing: ["chat_messages", "notifications"] }, { lang: "vi" });
  await p.goto("http://site.test/learn.html#t=community");
  await p.waitForSelector(".ln-cm");
  assert.equal(await p.locator(".ln-chat").count(), 0);
  assert.ok(await p.locator("text=chưa cập nhật link").count() > 0);
  assert.equal(await p.locator(".nt-btn").count(), 0, "không hiện chuông khi chưa có bảng thông báo");
  await b.close();
});

test("người chưa có Supreme không thấy phòng chat (chỉ thấy nút mở khóa)", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: false, chat_messages: [{ id: 1, room: "supreme", user_id: "u2", author_name: "Lan", body: "bí mật", created_at: ago(1) }] }, { lang: "vi" });
  await p.goto("http://site.test/learn.html#t=community");
  await p.waitForSelector(".ln-cm");
  assert.equal(await p.locator(".ln-chat").count(), 0);
  assert.equal(await p.locator("text=bí mật").count(), 0);
  assert.ok(await p.locator(".ln-cm [data-unlock]").count() > 0);
  await b.close();
});

test("Quyền lợi của tôi: đọc đúng gói, hạn dùng, gói hết hạn và trạng thái đối tác", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: true, partner: "approved",
    entitlements: [{ product_id: "plan-forum", expires_at: inDays(12), created_at: ago(100) }, { product_id: "plan-all", tier: "m6", expires_at: inDays(90), created_at: ago(100) }, { product_id: "premium-co-ban", expires_at: null, created_at: ago(50) }, { product_id: "doc-x", expires_at: ago(48), created_at: ago(500) }],
    products: [{ id: "doc-x", title_vi: "Tài liệu X", title_en: "Doc X" }] }, { lang: "vi" });
  await p.goto("http://site.test/learn.html#t=benefits");
  await p.waitForSelector(".ln-bc");
  const txt = await p.locator(".ln-bcs").innerText();
  assert.match(txt, /WISTONE Supreme/); assert.match(txt, /Sắp hết hạn/i); assert.match(txt, /còn 12 ngày/);
  assert.match(txt, /WISTONE Academy/); assert.match(txt, /Gói 6 tháng/);
  assert.match(txt, /Premium Files · Cơ bản/); assert.match(txt, /Trọn đời/);
  assert.match(txt, /Tài liệu X/); assert.match(txt, /Đã hết hạn/i);
  assert.match(txt, /đối tác đang hoạt động/);
  assert.ok(await p.locator('.ln-bc.is-sup a[href="#t=unlock"]').count() === 1, "Supreme sắp hết hạn có nút gia hạn");
  assert.ok(await p.locator('.ln-sbi[data-tab="benefits"].is-cur').count() === 1);
  await b.close();
});

test("chuông thông báo: số chưa đọc, realtime, đánh dấu đã đọc, ẩn khi là khách", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: true, notifications: [{ id: 1, user_id: "u1", kind: "reply", title: "Lan đã trả lời: Hello", body: "ok", link: "forum.html#p=5", read_at: null, created_at: ago(1) }, { id: 2, user_id: "u1", kind: "benefit", title: "Đã mở khóa", body: "", link: "javascript:alert(1)", read_at: null, created_at: ago(3) }, { id: 3, user_id: "u1", kind: "announce", title: "Cũ", body: "", link: "", read_at: ago(5), created_at: ago(9) }] }, { lang: "vi" });
  await p.goto("http://site.test/learn.html");
  await p.waitForSelector(".nt-btn");
  assert.equal(await p.locator(".nt-n").textContent(), "2");
  await p.click(".nt-btn");
  await p.waitForSelector(".nt-list li");
  assert.equal(await p.locator(".nt-list li").count(), 3);
  assert.equal(await p.locator('.nt-list a[href^="javascript"]').count(), 0, "liên kết lạ bị chặn");
  await p.evaluate(() => window.__emit("notifications", "INSERT", { id: 9, user_id: "u1", kind: "announce", title: "Thông báo mới", body: "", link: "forum.html#p=9", read_at: null, created_at: new Date().toISOString() }));
  await p.waitForFunction(() => document.querySelector(".nt-n").textContent === "3");
  await p.click('[data-nt="all"]');
  await p.waitForFunction(() => document.querySelector(".nt-n").hidden);
  assert.ok((await p.evaluate(() => window.__rpc.map(x => x[0]))).includes("notif_mark"));
  await p.click('[data-nt="prefs"]');
  await p.click('[data-pref="announce"]');
  await p.waitForFunction(() => (window.__writes || []).some(w => w.table === "notification_prefs" && w.payload.announce === false));
  const g = await mockPage(b, { guest: true }, { lang: "vi" });
  await g.goto("http://site.test/learn.html"); await g.waitForTimeout(800);
  assert.equal(await g.locator(".nt-btn").count(), 0);
  assert.equal(await g.locator('.ln-sbi[data-tab="benefits"]').count(), 0);
  await b.close();
});

test("menu bên Supreme có đủ nhóm Học tập / Cộng đồng / Hội viên / Phát triển và không có liên kết rỗng", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: true }, { lang: "vi" });
  await p.goto("http://site.test/learn.html"); await p.waitForSelector(".ln-sbn");
  const heads = await p.$$eval(".ln-sbh", x => x.map(e => e.textContent.trim()));
  for (const h of ["HỌC TẬP", "CỘNG ĐỒNG", "HỘI VIÊN", "PHÁT TRIỂN"]) assert.ok(heads.includes(h), "thiếu nhóm " + h);
  const hrefs = await p.$$eval(".ln-sbn a", as => as.map(a => a.getAttribute("href")));
  assert.ok(hrefs.some(h => /partner\.html/.test(h))); assert.ok(!hrefs.some(h => !h));
  await b.close();
});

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
