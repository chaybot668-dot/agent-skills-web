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
  p.setDefaultTimeout(6000); p.on("pageerror", e => console.log("PAGEERR", e.message));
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

/* ---------- Cộng đồng tri thức (v36) ---------- */
test("cộng đồng tri thức: bảng tin, lọc theo loại và mã, tìm kiếm, người không có Supreme bị chặn", async () => {
  const b = await chromium.launch();
  const posts = [{ id: 1, user_id: "u2", type: "question", title: "FPT có phù hợp đầu tư dài hạn?", body: "Đang nghiên cứu FPT", asset_symbol: "FPT", author_name: "Lan", reply_count: 0 }, { id: 2, user_id: "u3", type: "analysis", title: "Phân tích VNM", body: "Biên lợi nhuận", asset_symbol: "VNM", author_name: "Minh", reply_count: 3, useful_count: 2, has_helpful: true }];
  const p = await mockPage(b, { supreme: true, kh_posts: posts }, { lang: "vi" });
  await p.goto("http://site.test/community.html");
  await p.waitForSelector(".kh-card");
  assert.equal(await p.locator(".kh-feed .kh-card").count(), 2);
  await p.click('.kh-cat[href="#t=question"]'); await p.waitForFunction(() => document.querySelectorAll(".kh-feed .kh-card").length === 1);
  await p.goto("http://site.test/community.html#s=VNM"); await p.waitForSelector(".kh-asset");
  assert.match(await p.locator(".kh-asset").innerText(), /không hiển thị giá/);
  assert.equal(await p.locator(".kh-feed .kh-card").count(), 1);
  await p.goto("http://site.test/community.html#q=bi%C3%AAn"); await p.waitForFunction(() => document.querySelectorAll(".kh-feed .kh-card").length === 1);
  const g = await mockPage(b, { supreme: false, kh_posts: posts }, { lang: "vi" });
  await g.goto("http://site.test/community.html"); await g.waitForSelector(".kh-gate");
  assert.equal(await g.locator(".kh-card").count(), 0); assert.ok(await g.locator('a[href="learn.html#t=unlock"]').count() === 1);
  const m = await mockPage(b, { supreme: true, missing: ["kh_posts"] }, { lang: "vi" });
  await m.goto("http://site.test/community.html"); await m.waitForSelector(".kh-gate");
  assert.match(await m.locator(".kh-gate").innerText(), /SQL v36/);
  await b.close();
});

test("soạn Review vị thế: chọn loại, số liệu mặc định riêng tư, chỉ chia sẻ mục đã tích", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: true, kh_posts: [] }, { lang: "vi" });
  await p.goto("http://site.test/community.html#new");
  await p.waitForSelector(".kh-type");
  assert.equal(await p.locator(".kh-type").count(), 8);
  await p.click('.kh-type[href="#new=position"]'); await p.waitForSelector("form[data-compose=position]");
  assert.equal(await p.locator(".kh-adv").first().isHidden(), true, "chế độ nhanh ẩn các mục chi tiết");
  await p.fill("[name=title]", "Review vị thế FPT"); await p.fill("[name=asset_symbol]", "fpt"); await p.fill("[name=f_ask]", "Định giá hiện tại có hợp lý?");
  await p.selectOption("[name=d_status]", "holding"); await p.fill("[name=d_avg_cost]", "95.5"); await p.fill("[name=d_entry_zone]", "90-100"); await p.check("[name=s_entry_zone]");
  await p.click("form[data-compose] button[type=submit]");
  await p.waitForFunction(() => /#p=\d+/.test(location.hash));
  const st = await p.evaluate(() => ({ post: window.__db.kh_posts[0], disc: (window.__db.kh_disclosures || [])[0] }));
  assert.equal(st.post.type, "position"); assert.equal(st.post.asset_symbol, "FPT"); assert.equal(st.post.fields.ask, "Định giá hiện tại có hợp lý?");
  assert.equal(st.disc.avg_cost, 95.5); assert.deepEqual(st.disc.shown, ["entry_zone"]);
  assert.equal(await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("kh_draft_")).length), 0, "đăng xong thì xóa bản nháp");
  await b.close();
});

test("chi tiết bài: trả lời có loại (bull/bear), không hiện số liệu riêng tư của người khác, tác giả đánh dấu hữu ích", async () => {
  const b = await chromium.launch();
  const db = { supreme: true,
    kh_posts: [{ id: 5, user_id: "u1", type: "position", title: "Vị thế của tôi", body: "Luận điểm **chính**  <script>x</script>", fields: { risks: "Định giá cao" }, asset_symbol: "FPT", status: "open", author_name: "Tester", created_at: new Date().toISOString() }, { id: 6, user_id: "u2", type: "position", title: "Vị thế của Lan", body: "x", fields: {}, status: "open", author_name: "Lan", created_at: new Date().toISOString() }],
    kh_replies: [{ id: 9, post_id: 5, user_id: "u2", kind: "bear", body: "Rủi ro cạnh tranh", author_name: "Lan", helpful: false, useful_count: 0, created_at: new Date().toISOString() }],
    disc: { 5: { mine: true, status: "holding", avg_cost: 95.5, entry_zone: "90-100", shown: ["entry_zone"] }, 6: { status: "researching", shown: [] } } };
  try {
  const p = await mockPage(b, db, { lang: "vi" });
  await p.goto("http://site.test/community.html#p=5"); await p.waitForSelector(".kh-post");
  assert.equal(await p.locator(".kh-body script").count(), 0); assert.equal(await p.locator(".kh-body b").textContent(), "chính");
  assert.match(await p.locator(".kh-discv").innerText(), /Chỉ bạn thấy/);
  assert.match(await p.locator(".kh-rep-i.kh-rk-bear").innerText(), /Bear case/);
  await p.click('[data-helpful="9"]');
  await p.waitForFunction(() => window.__rpc.some(x => x[0] === "kh_mark_helpful"));
  await p.selectOption("form[data-reply] [name=kind]", "bull"); await p.fill("form[data-reply] [name=body]", "Tăng trưởng tốt");
  await p.click("form[data-reply] button[type=submit]");
  await p.waitForFunction(() => (window.__db.kh_replies || []).some(r => r.kind === "bull" && r.post_id === 5));
  await p.goto("http://site.test/community.html#p=6"); await p.waitForSelector(".kh-post h1");
  await p.waitForFunction(() => document.querySelector(".kh-pt").textContent === "Vị thế của Lan");
  const d6 = await p.locator(".kh-discv").innerText();
  assert.doesNotMatch(d6, /95|Chỉ bạn thấy/); assert.match(d6, /đang nghiên cứu/i);
  assert.equal(await p.locator('[data-edit]').count(), 0, "không sửa được bài người khác");
  } finally { await b.close(); }
});

/* ---------- Academy: trang giới thiệu, thư viện, giữ gói qua đăng nhập, voucher mặc định, khung thanh toán ---------- */
const OFFER = [{ id: 1, price_m3_sale: 1014000, price_m3_list: 1014000, price_m6_sale: 1794000, price_m6_list: 1794000, price_y1_sale: 3668000, price_y1_list: 3668000 }];
const DEFV = { code: "DEFX", kind: "fixed", value: 1, plan_prices: { y1: 688000 }, plans: ["y1"] };
const QDEFX = { valid: true, code: "DEFX", quote: { m3: { base: 1014000, discount: 0, total: 1014000, reason: "plan_not_allowed", reasons: { DEFX: "plan_not_allowed" } }, m6: { base: 1794000, discount: 0, total: 1794000, reason: "plan_not_allowed", reasons: { DEFX: "plan_not_allowed" } }, y1: { base: 3668000, discount: 2980000, total: 688000 } } };
const QP10 = { valid: true, code: "PCT10", quote: { m3: { base: 1014000, discount: 101400, total: 912600 }, m6: { base: 1794000, discount: 179400, total: 1614600 }, y1: { base: 3668000, discount: 366800, total: 3301200 } } };
const QEXP = { valid: false, code: "OLD", quote: {}, reason: "expired" };
const QPERS = { valid: true, code: "DOC100-AAAAAAA", quote: { m3: { base: 1014000, discount: 100000, total: 914000 }, m6: { base: 1794000, discount: 100000, total: 1694000 }, y1: { base: 3668000, discount: 100000, total: 3568000 } } };
const QBOTH = { valid: true, stack: true, code: "DEFX", codes: ["DEFX", "DOC100-AAAAAAA"], quote: { m3: { base: 1014000, discount: 100000, total: 914000, reasons: { DEFX: "plan_not_allowed" }, reason: "plan_not_allowed" }, m6: { base: 1794000, discount: 200000, total: 1594000, reasons: { DEFX: "plan_not_allowed" }, reason: "plan_not_allowed" }, y1: { base: 3668000, discount: 3080000, total: 588000, steps: [{ code: "DEFX", discount: 2980000, total: 688000 }, { code: "DOC100-AAAAAAA", discount: 100000, total: 588000 }] } } };
const QPUB = { valid: false, stack: true, code: "DEFX", quote: {}, reason: "stack_not_allowed" };
const acDb = extra => Object.assign({ offer: OFFER, rpc: { academy_default_voucher: DEFV }, quotes: { DEFX: QDEFX, PCT10: QP10, OLD: QEXP, "DOC100-AAAAAAA": QPERS, "DEFX+DOC100-AAAAAAA": QBOTH, "DEFX+PCT10": QPUB, "PCT10+DEFX": QPUB } }, extra || {});
async function acPage(b, db, url, opts = {}) {
  const p = await mockPage(b, db, Object.assign({ lang: "vi" }, opts));
  if (opts.intent) await p.addInitScript(i => localStorage.setItem("wc_intent", JSON.stringify(Object.assign({ t: Date.now() }, i))), opts.intent);
  await p.goto("http://site.test/" + url);
  return p;
}

test("Academy: tiêu đề và mô tả đúng nguyên văn, 2 nút chính, không còn hình minh hoạ giả", async () => {
  const b = await chromium.launch();
  try {
    const p = await localPage(b, { lang: "vi" });
    await p.goto("http://site.test/academy.html");
    assert.equal((await p.locator(".lp-hero h1").innerText()).replace(/\s+/g, " ").trim(), "Đầu tư khi đã hiểu. Tích lũy có kỷ luật.");
    assert.equal((await p.locator(".lp-hero .lp-lead").innerText()).trim(), "Wistone Academy là thư viện kiến thức đầu tư được tổ chức bài bản, giúp bạn hiểu các nguyên tắc tài chính, nghiên cứu doanh nghiệp, quản trị rủi ro và xây dựng tư duy đầu tư dài hạn.");
    const ctas = await p.locator(".lp-hero .lp-cta a").evaluateAll(a => a.map(x => [x.innerText.trim(), x.getAttribute("href")]));
    assert.deepEqual(ctas, [["Khám phá thư viện Academy", "library.html"], ["Xem các gói thành viên", "#plans"]]);
    assert.equal(await p.locator(".lp-mock").count(), 0);
    assert.ok(!/MINH HỌA/.test(await p.locator(".lp-hero").innerText()));
  } finally { await b.close(); }
});

test("Academy: bản tiếng Anh đầy đủ cho phần mới (không sót tiếng Việt)", async () => {
  const b = await chromium.launch();
  try {
    const p = await localPage(b, { lang: "en" });
    await p.goto("http://site.test/academy.html");
    assert.match(await p.locator(".lp-hero h1").innerText(), /Invest with knowledge\.\s*Build wealth with discipline\./);
    for (const id of ["#for", "#learn", "#steps", "#vs"]) {
      const tx = await p.locator(id).innerText();
      assert.ok(!/[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(tx), id + " còn tiếng Việt: " + tx.slice(0, 120));
    }
  } finally { await b.close(); }
});

test("Academy: nút chọn gói mang theo đúng gói; chủ đề lấy đúng nhóm có trong thư viện", async () => {
  const b = await chromium.launch();
  try {
    const p = await localPage(b, { lang: "vi" });
    await p.goto("http://site.test/academy.html");
    const hrefs = await p.locator("[data-ac] a.lp-btn").evaluateAll(a => a.map(x => x.getAttribute("href")));
    assert.deepEqual(hrefs, ["account.html?plan=m3", "account.html?plan=m6", "account.html?plan=y1"]);
    const topics = await p.locator(".lp-topics a").evaluateAll(a => a.map(x => x.getAttribute("href").replace("library.html#cat-", "")));
    const lib = fs.readFileSync(path.join(ROOT, "library.js"), "utf8");
    const cats = [...lib.slice(lib.indexOf("const CATS = ["), lib.indexOf("];", lib.indexOf("const CATS = ["))).matchAll(/id: "(\w+)"/g)].map(m => m[1]);
    assert.deepEqual(topics, cats);
  } finally { await b.close(); }
});

test("Academy: không hiện ưu đãi khi máy chủ không có mã mặc định; có mã thì hiện đúng mức máy chủ trả", async () => {
  const b = await chromium.launch();
  try {
    for (const [body, want] of [[null, null], [{ code: "DEFX", kind: "fixed", value: 1, plan_prices: { y1: 688000 }, plans: ["y1"] }, /DEFX.*gói trọn đời còn 688\.000 đ/]]) {
      const p = await localPage(b, { lang: "vi" });
      await p.route("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/academy_default_voucher", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }));
      await p.goto("http://site.test/academy.html"); await p.waitForTimeout(400);
      if (!want) assert.equal(await p.locator("#acVch").isHidden(), true);
      else assert.match(await p.locator("#acVch").innerText(), want);
      await p.close();
    }
  } finally { await b.close(); }
});

test("thư viện: nói rõ phần miễn phí, theo gói và mua lẻ; không còn câu 'Tất cả đều miễn phí'", async () => {
  const b = await chromium.launch();
  try {
    const p = await localPage(b, { lang: "vi" });
    await p.goto("http://site.test/library.html#cat-crypto");
    const head = await p.locator(".sec-head").innerText();
    assert.ok(!/Tất cả đều miễn phí/.test(head));
    assert.match(head, /Miễn phí/i); assert.match(head, /Theo gói thành viên/i); assert.match(head, /Mua lẻ/i);
    assert.equal(await p.locator('.lib-chip.on[data-cat="crypto"]').count(), 1);
  } finally { await b.close(); }
});

test("khách bấm chọn gói ở trang đăng nhập: gói được lưu để giữ qua bước Google", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, acDb({ guest: true }), "account.html?plan=m6");
    await p.waitForSelector(".mb-keep");
    assert.match(await p.locator(".mb-keep").innerText(), /3 năm · Vàng/);   // mã m6 là gói 3 năm
    await p.locator('.js-google[data-plan="y1"]').click();
    const it = await p.evaluate(() => JSON.parse(localStorage.getItem("wc_intent")));
    assert.equal(it.plan, "y1"); assert.ok(!("price" in it) && !("amount" in it));
  } finally { await b.close(); }
});

test("sau đăng nhập: mở thẳng khung thanh toán đúng gói, voucher mặc định do máy chủ báo giá", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, acDb(), "account.html", { intent: { plan: "y1" } });
    await p.waitForSelector("#mbCo [data-co=disc]");
    assert.equal(await p.locator("#mbCo").getAttribute("data-plan"), "y1");
    assert.equal(await p.locator("[data-co=base]").innerText(), "3.668.000 đ");
    assert.equal(await p.locator("[data-co=disc]").innerText(), "−2.980.000 đ");
    assert.equal(await p.locator("[data-co=total]").innerText(), "688.000 đ");
    assert.match(await p.locator("#mbCo").innerText(), /Mã DEFX/);
    const q = await p.evaluate(() => window.__fn.find(x => x[1].quote));
    assert.equal(q[0], "create-payment"); assert.equal(q[1].voucher, "DEFX");
  } finally { await b.close(); }
});

test("voucher: bỏ mã thì về giá gói; nhập mã khác thì thay; mã hết hạn báo đúng lý do", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, acDb(), "account.html", { intent: { plan: "m3" } });
    await p.waitForSelector("#mbCo [data-vx]");
    assert.equal(await p.locator("[data-co=total]").innerText(), "1.014.000 đ");   // DEFX không áp dụng gói 3 tháng
    assert.match(await p.locator(".mb-co-no").innerText(), /không áp dụng cho gói/);
    await p.locator("[data-vx]").first().click();
    await p.locator("#mbVchT").click(); await p.fill("#mbVc", "pct10"); await p.locator("#mbVchF button").click();
    await p.waitForSelector("[data-co=disc]");
    assert.equal(await p.locator("[data-co=total]").innerText(), "912.600 đ");
    await p.locator("[data-vx]").first().click();
    await p.locator("#mbVchT").click(); await p.fill("#mbVc", "OLD"); await p.locator("#mbVchF button").click();
    await p.waitForFunction(() => /hết hạn/.test(document.querySelector(".mb-vch-m").textContent));
    assert.equal(await p.locator("[data-co=total]").innerText(), "1.014.000 đ");
  } finally { await b.close(); }
});

test("thanh toán: phải tích xác nhận; gửi máy chủ đúng gói và mã, không gửi số tiền", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, acDb(), "account.html", { intent: { plan: "y1" } });
    await p.waitForSelector("#mbCo [data-co=disc]");
    await p.locator(".mb-co-pay").click();
    assert.ok(!(await p.evaluate(() => (window.__fn || []).some(x => x[1].item))));
    assert.equal(await p.locator(".mb-ack-err").isVisible(), true);
    await p.locator("#mbAck").check(); await p.locator(".mb-co-pay").click();
    await p.waitForFunction(() => (window.__fn || []).some(x => x[1].item));
    const body = await p.evaluate(() => window.__fn.find(x => x[1].item)[1]);
    assert.deepEqual(Object.keys(body).sort(), ["item", "partner_ok", "upgrade_ok", "voucher", "vouchers"]); assert.equal(body.item, "y1"); assert.equal(body.voucher, "DEFX");
  } finally { await b.close(); }
});

test("không chào bán lại: đã có Kim cương mà link chọn gói 3 tháng thì không mở khung thanh toán", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, acDb({ entitlements: [{ product_id: "plan-all", tier: "y1", expires_at: inDays(300) }] }), "account.html", { intent: { plan: "m3" } });
    await p.waitForSelector(".mb-dash");
    assert.equal(await p.locator("#mbCo").count(), 0);
    assert.match(await p.locator(".mb-pay-b").innerText(), /không cần mua lại/);
  } finally { await b.close(); }
});

test("máy chủ chưa chạy v37: vẫn tự gắn mã cũ như trước (không đổi hành vi), không lỗi trang", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, acDb({ missing: ["v37"], quotes: { TUHAOVIETNAM: QDEFX } }), "account.html", { intent: { plan: "y1" } });
    await p.waitForSelector("#mbCo [data-co=disc]");
    assert.equal(await p.evaluate(() => window.__fn.find(x => x[1].quote)[1].voucher), "TUHAOVIETNAM");
  } finally { await b.close(); }
});

test("quản trị chưa chọn mã mặc định: không tự gắn mã nào", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, acDb({ rpc: { academy_default_voucher: null } }), "account.html", { intent: { plan: "y1" } });
    await p.waitForSelector("#mbCo");
    await p.waitForTimeout(300);
    assert.ok(!(await p.evaluate(() => (window.__fn || []).some(x => x[1].quote))));
    assert.equal(await p.locator("[data-co=total]").innerText(), "3.668.000 đ");
  } finally { await b.close(); }
});

test("cộng dồn 2 mã: mã mặc định + mã thưởng Thử thách, hiện từng dòng giảm, tổng giảm và số tiền tiết kiệm", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, acDb(), "account.html?vc=DOC100-AAAAAAA", { intent: { plan: "y1" } });
    await p.waitForSelector("#mbCo [data-co=disc1]");
    assert.equal(await p.locator("[data-co=disc1]").innerText(), "−2.980.000 đ");
    assert.equal(await p.locator("[data-co=disc2]").innerText(), "−100.000 đ");
    assert.equal(await p.locator("[data-co=disc]").innerText(), "−3.080.000 đ");
    assert.equal(await p.locator("[data-co=total]").innerText(), "588.000 đ");
    assert.match(await p.locator("[data-co=save]").innerText(), /tiết kiệm 3\.080\.000 đ \(84%\)/);
    assert.equal(await p.locator("[data-vx]").count(), 2);
    assert.equal(await p.locator("#mbVc").count(), 1, "mới 2 mã: vẫn còn ô nhập mã thứ 3");
    await p.locator("#mbAck").check(); await p.locator(".mb-co-pay").click();
    await p.waitForFunction(() => (window.__fn || []).some(x => x[1].item));
    const body = await p.evaluate(() => window.__fn.find(x => x[1].item)[1]);
    assert.deepEqual(body, { item: "y1", partner_ok: true, upgrade_ok: true, voucher: "DEFX", vouchers: ["DEFX", "DOC100-AAAAAAA"] });
  } finally { await b.close(); }
});

test("nhập tay mã thứ hai cộng dồn với mã mặc định; bỏ mã mặc định thì còn mã của bạn", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, acDb(), "account.html", { intent: { plan: "y1" } });
    await p.waitForSelector("#mbCo [data-vx]");
    assert.equal(await p.locator("[data-co=total]").innerText(), "688.000 đ");
    await p.locator("#mbVchT").click(); await p.fill("#mbVc", "doc100-aaaaaaa"); await p.locator("#mbVchF button").click();
    await p.waitForSelector("[data-co=disc2]");
    assert.equal(await p.locator("[data-co=total]").innerText(), "588.000 đ");
    await p.locator('[data-vx="DEFX"]').click();
    await p.waitForFunction(() => document.querySelectorAll("[data-vx]").length === 1);
    assert.equal(await p.locator("[data-co=total]").innerText(), "3.568.000 đ");
    const q = await p.evaluate(() => window.__fn.filter(x => x[1].quote).map(x => x[1].vouchers.join("+")));
    assert.deepEqual(q, ["DEFX", "DEFX+DOC100-AAAAAAA", "DOC100-AAAAAAA"]);
  } finally { await b.close(); }
});

test("hai mã chung không cộng dồn: báo lý do, giữ nguyên mã đang dùng", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, acDb(), "account.html", { intent: { plan: "y1" } });
    await p.waitForSelector("#mbCo [data-vx]");
    await p.locator("#mbVchT").click(); await p.fill("#mbVc", "pct10"); await p.locator("#mbVchF button").click();
    await p.waitForFunction(() => /không dùng chung/.test(document.querySelector(".mb-vch-m").textContent));
    assert.equal(await p.locator("[data-co=total]").innerText(), "688.000 đ");
    assert.equal(await p.locator("[data-vx]").count(), 1);
  } finally { await b.close(); }
});

test("máy chủ cũ chưa hỗ trợ 2 mã: báo rõ, không gửi cặp mã đi thanh toán", async () => {
  const b = await chromium.launch();
  try {
    const old = Object.assign({}, QBOTH); delete old.stack;
    const p = await mockPage(b, acDb({ quotes: { DEFX: QDEFX, "DEFX+DOC100-AAAAAAA": old } }), { lang: "vi" });
    await p.route("http://site.test/vendor/supabase.js", r => r.fulfill({ body: MOCK.toString().replace('Object.assign(list.length > 1 || r.stack ? { stack: true } : {}, r)', 'r'), contentType: "text/javascript" }));
    await p.addInitScript(i => localStorage.setItem("wc_intent", JSON.stringify(Object.assign({ t: Date.now() }, i))), { plan: "y1" });
    await p.goto("http://site.test/account.html");
    await p.waitForSelector("#mbCo [data-vx]");
    await p.locator("#mbVchT").click(); await p.fill("#mbVc", "DOC100-AAAAAAA"); await p.locator("#mbVchF button").click();
    await p.waitForFunction(() => /chưa hỗ trợ dùng nhiều mã/.test(document.querySelector(".mb-vch-m").textContent));
    assert.equal(await p.locator("[data-co=total]").innerText(), "688.000 đ");
  } finally { await b.close(); }
});

/* ---------- Giỏ hàng ---------- */
const PRODS = [
  { id: "doc-a", active: true, sort: 1, title_vi: "Cẩm nang A", title_en: "Guide A", price_vnd: 299000, price_usd: 12, category: "foundation", min_tier: null },
  { id: "doc-b", active: true, sort: 2, title_vi: "Cẩm nang B", title_en: "Guide B", price_vnd: 599000, price_usd: 24, category: "foundation", min_tier: null },
  { id: "doc-c", active: true, sort: 3, title_vi: "Cẩm nang C", title_en: "Guide C", price_vnd: 899000, price_usd: 30, category: "foundation", min_tier: null },
];
const CH = (over = {}) => ({ settings: { open: true, t1_reads: 5, t1_amount: 100000, t1_min: 500000, t2_reads: 20, t2_amount: 500000, t2_min: 6800000 }, login: true, reads: ["a", "b"], rewards: [], ...over });
const cartDb = (extra = {}) => acDb(Object.assign({ products: PRODS, rpc: { academy_default_voucher: null, challenge_me: CH() } }, extra));
const seedCart = (items) => ({ cart: items });
async function cartPage(b, db, items, opts = {}) {
  const p = await mockPage(b, db, Object.assign({ lang: "vi" }, opts));
  await p.addInitScript(([it, rem]) => { if (it && localStorage.getItem("wc_cart_u1") === null) localStorage.setItem("wc_cart_u1", JSON.stringify(it.map(x => ({ tried: false, ...x })))); if (rem === false && localStorage.getItem("wc_cart_rem") === null) localStorage.setItem("wc_cart_rem", "0");  }, [items, opts.rem]);
  await p.goto("http://site.test/account.html");
  return p;
}

test("giỏ hàng: thêm tài liệu và gói, số lượng hiện trên nút, xoá được, gói chỉ có một", async () => {
  const b = await chromium.launch();
  try {
    const p = await cartPage(b, cartDb(), null);
    await p.waitForSelector("#mbCartB");
    await p.locator('[data-cart="prod:doc-a"]').click();
    assert.equal(await p.locator(".mb-cart-n").first().innerText(), "1");
    await p.locator('[data-cart="prod:doc-b"]').click();
    await p.locator("#mbCartB").click();
    await p.waitForSelector("#mbCartD .mb-cd-l");
    assert.match(await p.locator("#mbCartD").innerText(), /Cẩm nang A[\s\S]*299\.000 đ[\s\S]*Cẩm nang B[\s\S]*599\.000 đ/);
    assert.equal(await p.locator(".mb-cd-t b").innerText(), "898.000 đ");
    await p.locator('[data-crm="prod:doc-a"]').click();
    assert.equal(await p.locator(".mb-cd-t b").innerText(), "599.000 đ");
    await p.keyboard.press("Escape");
    assert.equal(await p.locator("#mbCartD").isHidden(), true);
    // gói: thêm 2 gói chỉ giữ gói sau
    await p.locator('[data-sel="m3"]').first().click();
    await p.locator('#mbCo [data-cart="m3"]').click();
    await p.locator('[data-sel="y1"]').first().click();
    await p.locator('#mbCo [data-cart="y1"]').click();
    const raw = await p.evaluate(() => JSON.parse(localStorage.getItem("wc_cart_u1")).map(x => x.id));
    assert.deepEqual(raw.filter(x => !x.startsWith("prod:")), ["y1"]);
  } finally { await b.close(); }
});

test("giỏ hàng: bấm thanh toán rồi thoát giữa chừng thì món nằm lại trong giỏ và giỏ tự mở", async () => {
  const b = await chromium.launch();
  try {
    const p = await cartPage(b, cartDb({ payOk: { amount: 299000 } }), null);
    await p.waitForSelector('[data-pay="prod:doc-a"]');
    await p.locator("#mbAck").check();
    await p.locator('[data-pay="prod:doc-a"]').click();
    await p.waitForSelector(".py-cancel");
    assert.ok((await p.evaluate(() => localStorage.getItem("wc_cart_u1"))).includes("prod:doc-a"), "đơn tạo xong là vào giỏ");
    await p.locator(".py-cancel").click();
    await p.waitForSelector("#mbCartD .mb-cd-note");
    assert.match(await p.locator(".mb-cd-note").innerText(), /chưa hoàn tất thanh toán/);
    assert.match(await p.locator("#mbCartD").innerText(), /Cẩm nang A/);
  } finally { await b.close(); }
});

test("giỏ hàng: mục đã sở hữu tự biến mất; tài liệu nằm trong gói đang chọn thì không tính tiền hai lần", async () => {
  const b = await chromium.launch();
  try {
    const p = await cartPage(b, cartDb({ entitlements: [{ product_id: "doc-b", user_id: "u1", expires_at: null }] }), [{ id: "prod:doc-a", t: Date.now() }, { id: "prod:doc-b", t: Date.now() }, { id: "y1", t: Date.now() }]);
    await p.locator("#mbCartB").click();
    const tx = await p.locator("#mbCartD").innerText();
    assert.ok(!/Cẩm nang B/.test(tx), "doc-b đã mua");
    assert.match(tx, /Đã gồm trong gói/);
    assert.equal(await p.locator(".mb-cd-t b").innerText(), "3.668.000 đ", "chỉ tính gói");
    assert.equal(await p.locator("[data-cpay]").count(), 0, "có gói thì không bán lẻ tài liệu đã gồm");
  } finally { await b.close(); }
});

test("giỏ hàng: nhắc mã thưởng 100K chưa dùng đúng dữ liệu thật; chỉ nhắc 1 lần mỗi ngày; đóng được", async () => {
  const b = await chromium.launch();
  try {
    const rw = [{ tier: 1, code: "DOC100-AAAAAAA", amount: 100000, min_amount: 500000, expires_at: inDays(20), used: false }];
    const db = cartDb({ rpc: { academy_default_voucher: null, challenge_me: CH({ rewards: rw }) } });
    const p = await cartPage(b, db, [{ id: "y1", t: Date.now() - 36e5 }], { rem: false });
    await p.waitForSelector("#mbCartT", { timeout: 6000 });
    const tx = await p.locator("#mbCartT").innerText();
    assert.match(tx, /mã giảm 100\.000 đ chưa dùng/);
    await p.locator("#mbCartT [data-x]").click();
    assert.equal(await p.locator("#mbCartT").count(), 0);
    await p.reload(); await p.waitForSelector("#mbCartB"); await p.waitForTimeout(2200);
    assert.equal(await p.locator("#mbCartT").count(), 0, "đã nhắc trong 24 giờ thì không nhắc lại");
  } finally { await b.close(); }
});

test("giỏ hàng: mã thưởng đã dùng, hết hạn hoặc đơn dưới mức tối thiểu thì không bị nhắc; dùng mã thì áp vào thanh toán", async () => {
  const b = await chromium.launch();
  try {
    const rw = [{ tier: 1, code: "USED-1", amount: 100000, min_amount: 500000, expires_at: inDays(20), used: true }, { tier: 2, code: "BIG-1", amount: 500000, min_amount: 6800000, expires_at: inDays(20), used: false }, { tier: 1, code: "OLD-1", amount: 100000, min_amount: 500000, expires_at: ago(24), used: false }];
    const p = await cartPage(b, cartDb({ rpc: { academy_default_voucher: null, challenge_me: CH({ rewards: rw }) } }), [{ id: "m6", t: Date.now() }]);
    await p.locator("#mbCartB").click();
    await p.waitForSelector("#mbCartD .mb-cd-t");
    await p.waitForTimeout(300);
    assert.equal(await p.locator(".mb-cd-hint").count(), 0, "không có mã dùng được và đã nhận mốc 1: không gợi ý ảo");
    await p.close();
    const ok = [{ tier: 1, code: "DOC100-AAAAAAA", amount: 100000, min_amount: 500000, expires_at: inDays(5), used: false }];
    const q = await cartPage(b, cartDb({ rpc: { academy_default_voucher: null, challenge_me: CH({ rewards: ok }) } }), [{ id: "m6", t: Date.now() }]);
    await q.locator("#mbCartB").click();
    await q.waitForSelector(".mb-cd-hint [data-ccode]");
    await q.locator(".mb-cd-hint [data-ccode]").click();
    await q.waitForSelector("#mbCo [data-vx]");
    assert.equal(await q.locator("#mbCo").getAttribute("data-plan"), "m6");
    assert.equal(await q.evaluate(() => window.__fn.filter(x => x[1].quote).pop()[1].vouchers[0]), "DOC100-AAAAAAA");
  } finally { await b.close(); }
});

test("giỏ hàng: chưa đủ tài liệu thì gợi ý đọc thêm đúng số còn thiếu; không gợi ý khi không có gói trong giỏ", async () => {
  const b = await chromium.launch();
  try {
    const p = await cartPage(b, cartDb(), [{ id: "y1", t: Date.now() }]);
    await p.locator("#mbCartB").click();
    await p.waitForSelector(".mb-cd-hint");
    assert.match(await p.locator(".mb-cd-hint").innerText(), /Đọc thêm 3 tài liệu miễn phí để nhận mã giảm 100\.000 đ/);
    await p.close();
    const q = await cartPage(b, cartDb(), [{ id: "prod:doc-a", t: Date.now() }]);
    await q.locator("#mbCartB").click(); await q.waitForSelector("#mbCartD .mb-cd-t"); await q.waitForTimeout(300);
    assert.equal(await q.locator(".mb-cd-hint").count(), 0);
  } finally { await b.close(); }
});

test("giỏ hàng: mua lẻ nhiều tài liệu đắt hơn gói thì nêu đúng số liệu; bản tiếng Anh không có giỏ hàng", async () => {
  const b = await chromium.launch();
  try {
    const p = await cartPage(b, cartDb(), [{ id: "prod:doc-a", t: Date.now() }, { id: "prod:doc-b", t: Date.now() }, { id: "prod:doc-c", t: Date.now() }]);
    await p.locator("#mbCartB").click();
    await p.waitForSelector(".mb-cd-hint");
    assert.match(await p.locator(".mb-cd-hint").innerText(), /Mua lẻ 3 tài liệu này hết 1\.797\.000 đ, cao hơn gói .*1\.014\.000 đ/);
    await p.close();
    const e = await cartPage(b, cartDb(), null, { lang: "en" });
    await e.waitForSelector(".mb-dash");
    assert.equal(await e.locator("#mbCartB").count(), 0);
  } finally { await b.close(); }
});

const OFFER_USD = [{ id: 1, price_m3_sale: 1014000, price_m3_list: 1014000, price_m6_sale: 1794000, price_m6_list: 1794000, price_y1_sale: 3668000, price_y1_list: 3668000, usd_m3_sale: 39, usd_m3_list: null, usd_m6_sale: 69, usd_m6_list: null, usd_y1_sale: 139, usd_y1_list: null, paypal_on: true }];
const CH_USD = (rw) => ({ settings: { open: true, t1_reads: 5, t1_amount: 100000, t1_min: 500000, t2_reads: 20, t2_amount: 500000, t2_min: 6800000, usd_t1_amount: 20, usd_t1_min: 70, usd_t2_amount: 100, usd_t2_min: 500 }, login: true, reads: [], rewards: rw });
const usdDb = (rw, extra = {}) => ({ offer: OFFER_USD, rpc: { academy_default_voucher: null, challenge_me: CH_USD(rw) },
  ppQuotes: { "y1|USD20-AAAAAAA": { amount: 139, total: 119, discount: 20, valid: true, code: "USD20-AAAAAAA" }, "m6|USD20-AAAAAAA": { amount: 69, total: 69, discount: 0, valid: false, reason: "min_amount" }, "m3|USD20-AAAAAAA": { amount: 39, total: 39, discount: 0, valid: false, reason: "min_amount" } },
  ppCreate: { approveUrl: "https://www.paypal.com/checkoutnow?token=T1", withVoucher: 119, plain: 139 }, ...extra });
const USD_RW = [{ tier: 1, code: "USD20-AAAAAAA", amount: 20, min_amount: 70, currency: "USD", expires_at: inDays(20), used: false }, { tier: 1, code: "DOC100-BBBBBBB", amount: 100000, min_amount: 500000, currency: "VND", expires_at: inDays(20), used: false }];

test("khách quốc tế: mã thưởng USD hiện ở ô mã, áp giá do máy chủ tính, tạo đơn PayPal kèm mã; không lộ mã VND", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, usdDb(USD_RW), "account.html", { lang: "en" });
    await p.waitForSelector("#mbEvc .mb-evc-use");
    const own = await p.locator("#mbEvc .mb-evc-own").innerText();
    assert.match(own, /\$20 off/); assert.match(own, /\$70 or more/); assert.ok(!/100,?000|₫|DOC100/.test(own), "không hiện mã VND cho khách quốc tế");
    await p.locator(".mb-evc-use").click();
    await p.waitForSelector(".mb-evc-m.is-ok");
    const msg = await p.locator(".mb-evc-m").innerText();
    assert.match(msg, /Lifetime \(-\$20\)/); assert.match(msg, /Not for 6 months and 3 years/);
    const y1 = (await p.locator('[data-pp="y1"]').innerText()).replace(/\s+/g, " ");
    assert.match(y1, /\$119/); assert.match(y1, /was \$139/);
    assert.match(await p.locator('[data-pp="m6"]').innerText(), /\$69/); assert.ok(!/was/.test(await p.locator('[data-pp="m6"]').innerText()), "gói chưa đủ mốc giữ giá cũ");
    const calls = await p.evaluate(() => window.__fn.filter(c => c[1].action === "quote").map(c => c[1].item + ":" + c[1].voucher));
    assert.deepEqual(calls.sort(), ["m3:USD20-AAAAAAA", "m6:USD20-AAAAAAA", "y1:USD20-AAAAAAA"]);
    const rec = []; await p.exposeFunction("__rec", (n, b) => { rec.push([n, b]); });
    await p.route("https://www.paypal.com/**", r => r.fulfill({ body: "<html>paypal</html>", contentType: "text/html" }));
    await p.locator("#mbAck").check();
    await p.locator('[data-pp="y1"]').click();
    await p.waitForURL(/paypal\.com\/checkoutnow/);   // giá máy chủ (119) khớp giá hiển thị nên được chuyển sang PayPal; lệch giá thì KHÔNG chuyển
    const cr = rec.filter(c => c[1].action === "create").pop()[1];
    assert.equal(cr.item, "y1"); assert.equal(cr.voucher, "USD20-AAAAAAA");
    await p.close();
  } finally { await b.close(); }
});

test("khách quốc tế: gói không đủ mốc không giảm; mã sai báo lỗi rõ; xoá mã trả về giá gốc; tiếng Việt không có ô mã USD", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, usdDb([]), "account.html", { lang: "en" });
    await p.waitForSelector("#mbEvcF");
    assert.equal(await p.locator(".mb-evc-own").count(), 0, "chưa có mã thưởng: không gợi ý mã");
    await p.fill("#mbEvcI", "nope"); await p.locator("#mbEvcF button[type=submit]").click();
    await p.waitForSelector(".mb-evc-m:not(:empty)");
    assert.match(await p.locator(".mb-evc-m").innerText(), /cannot be applied.*not valid/);
    assert.match(await p.locator('[data-pp="y1"]').innerText(), /\$139/);
    await p.fill("#mbEvcI", "usd20-aaaaaaa"); await p.locator("#mbEvcF button[type=submit]").click();
    await p.waitForSelector("[data-evc-clear]");
    await p.locator("[data-evc-clear]").click();
    await p.waitForSelector("#mbEvcF:not(:has([data-evc-clear]))");
    assert.ok(!/was/.test(await p.locator('[data-pp="y1"]').innerText()));
    await p.close();
    const vi = await acPage(b, usdDb(USD_RW), "account.html", { lang: "vi" });
    await vi.waitForSelector(".mb-dash, .mb-sec");
    assert.equal(await vi.locator("#mbEvc").count(), 0, "bản tiếng Việt dùng PayOS, không có ô mã USD");
    await vi.close();
  } finally { await b.close(); }
});

test("điện thoại 375/390/430: trang Academy và khung thanh toán không tràn ngang", async () => {
  const b = await chromium.launch();
  try {
    for (const w of [375, 390, 430]) {
      const p = await acPage(b, acDb(), "account.html", { intent: { plan: "y1" }, viewport: { width: w, height: 800 } });
      await p.waitForSelector("#mbCo [data-co=disc]");
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "account " + w);
      await p.goto("http://site.test/academy.html");
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "academy " + w);
      await p.close();
    }
  } finally { await b.close(); }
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

/* ===== v41: voucher chào mừng, Voucher của tôi, giỏ hàng nổi, thông báo hoạt động thật ===== */
const WEL_OFFER = { open: true, amount: 1000000, min_amount: 10000000, valid_hours: 168 };
async function restRoute(p, map) {   // khách (chưa đăng nhập) gọi REST trực tiếp: giả lập các hàm công khai
  await p.route(/qgmobyxanpfoclgpfwvm\.supabase\.co\/rest\/v1\/rpc\/(\w+)/, r => { const n = r.request().url().match(/rpc\/(\w+)/)[1]; if (!(n in map)) return r.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ code: "PGRST202" }) }); r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(map[n]) }); });
}
test("khách mới: lướt vài giây thì thấy lời mời nhận quà chào mừng, số tiền lấy từ máy chủ, đóng thì không hiện lại", async () => {
  const b = await chromium.launch();
  try {
    const p = await localPage(b, { lang: "vi" }); await restRoute(p, { welcome_offer: WEL_OFFER, activity_feed: { events: [], joined_24h: 0 } });
    await p.clock.install(); await p.goto("http://site.test/index.html?intro=1");
    await p.clock.fastForward(3000); assert.equal(await p.locator(".wlm-guest.on").count(), 0, "chưa tới 8 giây thì chưa hiện");
    await p.clock.fastForward(6000); await p.waitForSelector(".wlm-guest.on");
    const tx = (await p.locator(".wlm-guest").innerText()).replace(/\s+/g, " ");
    assert.match(tx, /1TR/); assert.match(tx, /10\.000\.000/); assert.match(tx, /7 ngày/); assert.doesNotMatch(tx, /còn \d+:\d+|đếm ngược/i, "khách chưa có tài khoản: không có đồng hồ giả");
    assert.ok(/account\.html|academy/.test(await p.locator(".wlm-guest .btn-primary").getAttribute("href")));
    await p.locator(".wlm-guest button.wl-l").click(); await p.waitForTimeout(400); assert.equal(await p.locator(".wlm-guest").count(), 0);
    await p.reload(); await p.clock.install(); await p.clock.fastForward(12000); assert.equal(await p.locator(".wlm-guest").count(), 0, "đã đóng: 3 ngày không hiện lại");
    const e = await localPage(b, { lang: "en" }); await restRoute(e, { welcome_offer: WEL_OFFER }); await e.clock.install(); await e.goto("http://site.test/index.html?intro=1"); await e.clock.fastForward(12000);
    assert.equal(await e.locator(".wlm-guest").count(), 0, "bản quốc tế không hiện (mã chào mừng là VND)");
    const n = await localPage(b, { lang: "vi" }); await restRoute(n, {}); await n.clock.install(); await n.goto("http://site.test/index.html?intro=1"); await n.clock.fastForward(12000);
    assert.equal(await n.locator(".wlm-guest").count(), 0, "chưa chạy SQL v41: không hiện gì");
  } finally { await b.close(); }
});

const WEL_RW = { tier: 3, code: "WELCOME100-ABCDEFG", amount: 100000, min_amount: 500000, currency: "VND", expires_at: new Date(Date.now() + 70 * 36e5).toISOString(), used: false };
test("Voucher của tôi: đếm số mã, hạn thật, mã chung + mã chào mừng + mã thử thách; Dùng mã nạp vào ô thanh toán; không hiện mã đã dùng hay hết hạn", async () => {
  const b = await chromium.launch();
  try {
    const rw = [WEL_RW, { tier: 1, code: "DOC100-USED001", amount: 100000, min_amount: 500000, currency: "VND", expires_at: inDays(10), used: true }, { tier: 2, code: "DOC500-OLD0001", amount: 500000, min_amount: 6800000, currency: "VND", expires_at: new Date(Date.now() - 864e5).toISOString(), used: false }, { tier: 1, code: "USD20-XXXXXXX", amount: 20, min_amount: 70, currency: "USD", expires_at: inDays(5), used: false }];
    const def = { code: "TUHAOVIETNAM", kind: "fixed", value: 1, plan_prices: { m3: 249000, m6: 568000, y1: 688000 }, plans: ["m3", "m6", "y1"], min_amount: 0, per_user: 1, expires_at: null };
    const p = await cartPage(b, cartDb({ rpc: { academy_default_voucher: def, challenge_me: Object.assign(CH(), { rewards: rw }) } }), null, { lang: "vi", rem: false });
    await p.waitForSelector("#mbWal");
    const tx = (await p.locator("#mbWal").innerText()).replace(/\s+/g, " ");
    assert.equal((await p.locator("#mbWal .mb-wal-n").innerText()).trim(), "2", "chỉ 2 mã dùng được: TUHAOVIETNAM và WELCOME");
    assert.match(tx, /TUHAOVIETNAM/); assert.match(tx, /WELCOME100-ABCDEFG/); assert.match(tx, /quà chào mừng/i); assert.match(tx, /Đơn từ 500\.000/);
    assert.doesNotMatch(tx, /DOC100-USED001|DOC500-OLD0001|USD20-XXXXXXX/);
    assert.match(tx, /tối đa 3 mã/i); assert.match(tx, /1 lần/);
    assert.match(tx, /\b\d+ ngày \d\d:\d\d:\d\d|\b[012]\d:\d\d:\d\d/, "đồng hồ đếm ngược theo hạn thật");
    assert.equal(await p.locator("#mbWal [data-wuse]").count(), 2);
  } finally { await b.close(); }
});

test("giỏ hàng nổi: nằm góc phải dưới, phía trên nút về đầu trang, hiện số mục và mở ngăn giỏ; không có ở bản quốc tế", async () => {
  const b = await chromium.launch();
  try {
    const p = await cartPage(b, cartDb(), [{ id: "m3", t: Date.now() - 1000 }], { lang: "vi", rem: false });
    await p.waitForSelector("#mbFab");
    const g = await p.evaluate(() => { const f = document.getElementById("mbFab").getBoundingClientRect(), t = document.querySelector(".to-top").getBoundingClientRect(), vw = innerWidth, vh = innerHeight; return { right: vw - f.right, bottom: vh - f.bottom, fabBottom: f.bottom, topTop: t.top, n: document.querySelector("#mbFab .mb-cart-n").textContent, nHidden: document.querySelector("#mbFab .mb-cart-n").hidden }; });
    assert.ok(g.right < 40 && g.bottom > 60, "góc phải dưới: " + JSON.stringify(g)); assert.ok(g.fabBottom <= g.topTop, "không đè nút về đầu trang"); assert.equal(g.n, "1"); assert.equal(g.nHidden, false);
    await p.locator("#mbFab").click(); await p.waitForSelector(".mb-cd-p");
    for (const vp of [{ width: 390, height: 844 }, { width: 360, height: 800 }]) { const m = await cartPage(b, cartDb(), null, { lang: "vi", rem: false, viewport: vp }); await m.waitForSelector("#mbFab"); const o = await m.evaluate(() => { const f = document.getElementById("mbFab").getBoundingClientRect(); return { sw: document.documentElement.scrollWidth - document.documentElement.clientWidth, w: f.width, r: innerWidth - f.right }; }); assert.equal(o.sw, 0); assert.ok(o.w >= 44 && o.r >= 8, JSON.stringify(o)); }
    const e = await cartPage(b, cartDb(), null, { lang: "en", rem: false }); await e.waitForSelector(".mb-dash"); assert.equal(await e.locator("#mbFab:not([hidden])").count(), 0);
  } finally { await b.close(); }
});

test("thông báo hoạt động: chỉ sự kiện thật, ẩn danh, bỏ sản phẩm bạn đã có, tối đa 1 lần mỗi lượt, đóng được; không có dữ liệu thì im lặng", async () => {
  const b = await chromium.launch();
  try {
    const ev = { events: [{ kind: "buy", item: "m6", ts: new Date(Date.now() - 5 * 6e4).toISOString() }, { kind: "wait", item: "m3", ts: new Date(Date.now() - 60e3).toISOString() }, { kind: "join", ts: new Date().toISOString() }], joined_24h: 3 };
    const p = await localPage(b, { lang: "vi" }); await restRoute(p, { welcome_offer: { open: false }, activity_feed: ev });
    await p.addInitScript(() => { localStorage.setItem("wc_own", encodeURIComponent(JSON.stringify({ a: "m6", ae: Date.now() + 1e10, s: "", n: 0 }))); });
    await p.clock.install(); await p.goto("http://site.test/index.html?intro=1");
    await p.clock.fastForward(14500); await p.waitForSelector(".sp-toast.on");
    const t1 = (await p.locator(".sp-toast").innerText()).replace(/\s+/g, " ");
    assert.match(t1, /3 người mới đăng ký/, "đã có gói Vàng: bỏ đơn Vàng và đơn Bạc, chỉ còn số người mới đăng ký (số thật từ máy chủ)"); assert.doesNotMatch(t1, /Gói Vàng|Gói Bạc/);
    const x = await localPage(b, { lang: "vi" }); await restRoute(x, { welcome_offer: { open: false }, activity_feed: ev }); await x.clock.install(); await x.goto("http://site.test/index.html?intro=1"); await x.clock.fastForward(14500); await x.waitForSelector(".sp-toast.on");
    assert.match((await x.locator(".sp-toast").innerText()).replace(/\s+/g, " "), /Một học viên vừa mua Gói Vàng · ?5 phút trước|Một học viên vừa mua Gói Vàng\s*5 phút trước/, "chưa có gói: thấy sự kiện thật, kèm thời gian thật");
    assert.doesNotMatch(t1, /@|gmail|[A-Z][a-z]+ [A-Z][a-z]+ vừa/, "ẩn danh");
    await p.locator(".sp-x").click(); await p.waitForTimeout(500); assert.equal(await p.locator(".sp-toast.on").count(), 0);
    const q = await localPage(b, { lang: "vi" }); await restRoute(q, { welcome_offer: { open: false }, activity_feed: { events: [], joined_24h: 0 } }); await q.clock.install(); await q.goto("http://site.test/index.html?intro=1"); await q.clock.fastForward(60000);
    assert.equal(await q.locator(".sp-toast").count(), 0, "không có sự kiện thật thì không bịa");
    const r = await localPage(b, { lang: "vi" }); await restRoute(r, {}); await r.clock.install(); await r.goto("http://site.test/index.html?intro=1"); await r.clock.fastForward(60000);
    assert.equal(await r.locator(".sp-toast").count(), 0, "chưa chạy v41: im lặng");
  } finally { await b.close(); }
});

test("tài khoản mới đăng nhập: nhận ngay voucher chào mừng (1 lần mỗi phiên), thấy thông báo kèm hạn; tài khoản cũ không bị gọi lại khi đã có mã", async () => {
  const b = await chromium.launch();
  try {
    const exp = new Date(Date.now() + 72 * 36e5).toISOString();
    const tok = () => localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", JSON.stringify({ access_token: "a", refresh_token: "r" }));
    const p = await mockPage(b, cartDb({ rpc: { academy_default_voucher: null, challenge_me: CH(), welcome_claim: { ok: true, again: false, code: "WELCOME1000-ZZZZZZZ", amount: 1000000, min_amount: 10000000, currency: "VND", expires_at: exp } } }), { lang: "vi" });
    await p.addInitScript(tok); await p.addInitScript(() => localStorage.setItem("wc_cart_rem", "0")); await p.goto("http://site.test/account.html");
    await p.waitForSelector(".wlm.on", { timeout: 8000 });
    const tx = (await p.locator(".wlm").innerText()).replace(/\s+/g, " "); assert.match(tx, /Chào mừng .*WISTONE CAPITAL/); assert.match(tx, /1TR/); assert.match(tx, /đơn Supreme từ 10\.000\.000/); assert.match(tx, /Voucher hết hạn sau/); assert.match(tx, /\d\d:\d\d:\d\d/); assert.match(tx, /Dùng voucher ngay/);
    assert.match(await p.locator('[data-wm="go"]').getAttribute("href"), /forum\.html\?vc=WELCOME1000-ZZZZZZZ/);
    await p.keyboard.press("Escape"); await p.waitForTimeout(500); assert.equal(await p.locator(".wlm").count(), 0);
    assert.equal(await p.evaluate(() => window.__rpc.filter(x => x[0] === "welcome_claim").length), 1);
    const q = await mockPage(b, cartDb({ rpc: { academy_default_voucher: null, challenge_me: CH({ rewards: [WEL_RW] }), welcome_claim: { ok: true } } }), { lang: "vi" });
    await q.addInitScript(tok); await q.addInitScript(() => localStorage.setItem("wc_cart_rem", "0")); await q.goto("http://site.test/account.html");
    await q.waitForSelector("#mbWal"); await q.waitForTimeout(800);
    assert.equal(await q.evaluate(() => window.__rpc.filter(x => x[0] === "welcome_claim").length), 0, "đã có mã chào mừng: không gọi lại");
  } finally { await b.close(); }
});

test("quà chào mừng quá hạn: đã đọc thêm thì máy chủ cấp lại (welcome_back), chưa đọc thì mời đi đọc; quà 100k cũ không còn được khoe", async () => {
  const b = await chromium.launch();
  try {
    const tok = () => { localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", JSON.stringify({ access_token: "a", refresh_token: "r" })); localStorage.setItem("wc_cart_rem", "0"); };
    const old = { tier: 3, code: "WELCOME1000-OLDOLD1", amount: 1000000, min_amount: 10000000, currency: "VND", expires_at: new Date(Date.now() - 36e5).toISOString(), used: false };
    const p = await mockPage(b, cartDb({ rpc: { academy_default_voucher: null, challenge_me: CH({ rewards: [old] }), welcome_back: { ok: false, reason: "need_read" }, welcome_remind: 1 } }), { lang: "vi" });
    await p.addInitScript(tok); await p.goto("http://site.test/account.html");
    await p.waitForSelector(".wl-rm.on", { timeout: 8000 });
    assert.match((await p.locator(".wl-rm").innerText()).replace(/\s+/g, " "), /cơ hội cuối/i);
    assert.equal(await p.locator('.wl-rm a[href="library.html"]').count(), 1);
    assert.equal(await p.evaluate(() => window.__rpc.filter(x => x[0] === "welcome_back").length), 1);
    const q = await mockPage(b, cartDb({ rpc: { academy_default_voucher: null, challenge_me: CH({ rewards: [WEL_RW] }) } }), { lang: "vi" });
    await q.addInitScript(tok); await q.goto("http://site.test/account.html"); await q.waitForSelector("#mbWal"); await q.waitForTimeout(800);
    assert.equal(await q.locator(".wlm").count(), 0, "mã 100k cũ: không bật hộp khoe quà");
  } finally { await b.close(); }
});

test("Admin > Đối tác: chi tiết (đăng ký, ngân hàng, giao dịch), mã giảm giá % hoặc số tiền, đối soát ghi bù; chưa chạy v42 thì vẫn dùng được", async () => {
  const b = await chromium.launch();
  try {
    const U = "11111111-1111-1111-1111-111111111111", now = new Date().toISOString();
    const partner = { user_id: U, code: "DOITAC1", status: "approved", full_name: "Nguyễn Văn Đối Tác", email: "dt@example.com", phone: "0900000001", channel: "YouTube", audience: "Nhà đầu tư dài hạn", bank_name: "Vietcombank", bank_account: "0123456789", bank_holder: "NGUYEN VAN DOI TAC", tax_id: "8000000001", admin_note: "", created_at: now, approved_at: now, rate_override: 12, clicks: 40, signups: 5, orders: 2, unpaid: 100000 };
    const com = { id: 1, partner_id: U, code: "DOITAC1", full_name: "Nguyễn Văn Đối Tác", order_id: 9, order_code: 1234, item: "m3", buyer_hint: "kh***@y.com", currency: "VND", order_amount: 1000000, base_vnd: 1000000, rate_pct: 12, amount_vnd: 120000, source: "code", status: "review", flags: [], created_at: now, order_status: "PAID", order_amount_now: 1000000, gateway_ref: "r1", provider: "payos" };
    const data = { partner_admin_data: { settings: { hold_days: 7, attribution_days: 90, min_payout: 500000, tax_threshold: 2000000, tax_rate: 10, open: true, tiers: [{ min: 0, pct: 10 }] }, partners: [partner], commissions: [com], payouts: [] },
      partner_admin_vouchers: [{ user_id: U, code: "DOITAC1", kind: "amount", value: 50000, min_amount: 500000, expires_at: null, active: true, used: 3 }],
      partner_admin_audit: { missing: [{ id: 77, order_code: 5555, item: "m6", amount: 2000000, currency: "VND", paid_at: now, voucher_code: "WELCOME100-AB", voucher_code2: "DOITAC1", partner_id: U, source: "code", partner_code: "DOITAC1", full_name: "Nguyễn Văn Đối Tác" }], errors: [{ id: 1, order_id: 77, err: "boom", created_at: now }] }, partner_admin_voucher: "ok", partner_admin_backfill: 1 };
    const tok = () => localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", JSON.stringify({ access_token: "a", refresh_token: "r" }));
    const p = await mockPage(b, { rpc: Object.assign({ is_admin: true }, data) }, { lang: "vi" });
    await p.addInitScript(tok); await p.goto("http://site.test/admin.html#partners");
    await p.waitForSelector("[data-pview]");
    await p.locator('[data-pview="list"]').click();
    assert.match(await p.locator("table.ql-t").first().innerText(), /50\.000/, "danh sách hiện mã giảm giá của đối tác");
    await p.locator('[data-pdet="' + U + '"]').click();
    const d = (await p.locator(".ql-detail").innerText()).replace(/\s+/g, " ");
    for (const s of ["Nguyễn Văn Đối Tác", "dt@example.com", "0900000001", "Vietcombank", "0123456789", "NGUYEN VAN DOI TAC", "8000000001", "#1234", "12%"]) assert.ok(d.includes(s), "chi tiết thiếu: " + s);
    await p.locator("#pvk").selectOption("percent"); await p.locator("#pvv").fill("15");
    await p.locator("[data-pvform] button[type=submit]").click();
    await p.waitForFunction(() => window.__rpc.some(x => x[0] === "partner_admin_voucher"));
    const call = await p.evaluate(() => window.__rpc.filter(x => x[0] === "partner_admin_voucher").pop()[1]);
    assert.deepEqual([call.p_user, call.p_kind, call.p_value, call.p_min_amount], [U, "percent", 15, 500000]);
    await p.locator('[data-pview="audit"]').click();
    assert.match((await p.locator(".ql-tw").first().innerText()).replace(/\s+/g, " "), /#5555.*WELCOME100-AB \+ DOITAC1.*DOITAC1/);
    await p.locator('[data-pfill="77"]').click();
    await p.waitForFunction(() => window.__rpc.some(x => x[0] === "partner_admin_backfill"));
    assert.equal(await p.evaluate(() => window.__rpc.filter(x => x[0] === "partner_admin_backfill").pop()[1].p_order), 77);
    // chưa chạy v42: các hàm mới báo lỗi, giao diện cũ vẫn chạy và chỉ cho giảm %
    const q = await mockPage(b, { rpc: { is_admin: true, partner_admin_data: data.partner_admin_data }, rpcMissing: ["partner_admin_vouchers", "partner_admin_audit"] }, { lang: "vi" });
    await q.addInitScript(tok);
    await q.goto("http://site.test/admin.html#partners"); await q.waitForSelector("[data-pview]");
    await q.locator('[data-pview="audit"]').click();
    assert.match(await q.locator(".ql-msg.is-warn").first().innerText(), /schema-v42/);
  } finally { await b.close(); }
});

test("liên kết #mục trên menu dừng đúng mục (không lệch sang nội dung khác dù trang còn đang đổi chiều cao)", async () => {
  const b = await chromium.launch();
  try {
    const p = await mockPage(b, {}, { lang: "vi" });
    await p.goto("http://site.test/index.html?intro=1"); await p.waitForTimeout(800);
    for (const [name, id] of [["Giới thiệu", "about"], ["Thư viện đầu tư", "library"]]) {
      await p.locator("#menu a", { hasText: name }).first().click();
      await p.evaluate(() => { const s = document.createElement("div"); s.id = "__shift"; s.style.height = "700px"; document.querySelector("#home, main, body").prepend(s); });   // giả lập khối phía trên đổi chiều cao khi đang cuộn
      await p.waitForTimeout(3500);
      const top = await p.evaluate(i => Math.round(document.getElementById(i).getBoundingClientRect().top), id);
      assert.ok(top >= 0 && top < 140, `#${id} phải nằm ngay dưới thanh menu, đang ở ${top}px`);
      await p.evaluate(() => document.getElementById("__shift").remove());
    }
  } finally { await b.close(); }
});

test("cộng dồn 3 loại mã: TUHAOVIETNAM + mã thưởng + mã chào mừng; đủ 3 mã thì ẩn ô nhập; gửi đủ 3 mã lên máy chủ", async () => {
  const b = await chromium.launch();
  try {
    const QTHREE = { valid: true, stack: true, code: "DEFX", codes: ["DEFX", "DOC100-AAAAAAA", "WELCOME100-ZZZZZZZ"], quote: { m3: { base: 1014000, discount: 0, total: 1014000 }, m6: { base: 1794000, discount: 0, total: 1794000 }, y1: { base: 2574000, discount: 2086000, total: 488000, steps: [{ code: "DEFX", discount: 1886000, total: 688000 }, { code: "DOC100-AAAAAAA", discount: 100000, total: 588000 }, { code: "WELCOME100-ZZZZZZZ", discount: 100000, total: 488000 }] } } };
    const p = await acPage(b, acDb({ quotes: { DEFX: QDEFX, "DEFX+DOC100-AAAAAAA": QBOTH, "DEFX+DOC100-AAAAAAA+WELCOME100-ZZZZZZZ": QTHREE } }), "account.html?vc=DOC100-AAAAAAA", { intent: { plan: "y1" } });
    await p.waitForSelector("#mbCo [data-co=disc2]");
    await p.locator("#mbVchT").click(); await p.locator("#mbVc").fill("welcome100-zzzzzzz"); await p.locator("#mbVchF button[type=submit]").click();
    await p.waitForSelector("#mbCo [data-co=disc3]");
    assert.equal(await p.locator("[data-co=disc3]").innerText(), "−100.000 đ");
    assert.equal(await p.locator("[data-co=total]").innerText(), "488.000 đ");
    assert.match(await p.locator("#mbCo").innerText(), /Quà chào mừng/);
    assert.equal(await p.locator("#mbVc").count(), 0, "đủ 3 mã thì ẩn ô nhập");
    await p.locator("#mbAck").check(); await p.locator(".mb-co-pay").click();
    await p.waitForFunction(() => (window.__fn || []).some(x => x[1].item));
    assert.deepEqual(await p.evaluate(() => window.__fn.find(x => x[1].item)[1]), { item: "y1", partner_ok: true, upgrade_ok: true, voucher: "DEFX", vouchers: ["DEFX", "DOC100-AAAAAAA", "WELCOME100-ZZZZZZZ"] });
  } finally { await b.close(); }
});

test("đã đăng nhập: trang Academy vẫn xem bình thường (có thanh vào khu thành viên); Supreme vẫn mở thẳng lớp học", async () => {
  const b = await chromium.launch();
  try {
    const tok = JSON.stringify({ refresh_token: "r" });
    const a = await localPage(b, { lang: "vi" });
    await a.addInitScript(t => localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", t), tok);
    await a.goto("http://site.test/academy.html");
    await a.waitForSelector(".lp-memb");
    assert.match(a.url(), /academy\.html$/, "không bị chuyển khỏi trang giới thiệu");
    assert.equal(await a.locator(".lp-memb a").getAttribute("href"), "account.html");
    assert.ok(await a.locator("#premium").count(), "vẫn thấy phần nội dung giới thiệu");
    const s = await localPage(b, { lang: "vi" });
    await s.addInitScript(t => localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", t), tok);
    await s.goto("http://site.test/supreme.html").catch(() => { });
    await s.waitForURL(/learn\.html/, { timeout: 5000 });
  } finally { await b.close(); }
});

test("chọn gói Academy (khu thành viên) có phần lợi ích: nội dung đọc được, 3 sai lầm, chu kỳ", async () => {
  const b = await chromium.launch();
  try {
    const p = await acPage(b, acDb(), "account.html");
    await p.waitForSelector("#mbPlans");
    const t = await p.locator("#mbPlans").innerText();
    assert.match(t, /Bạn sẽ thực sự đọc được gì bên trong/); assert.match(t, /Đu đỉnh vì sợ lỡ cơ hội/); assert.match(t, /Thị trường giảm: vận dụng để mua tài sản giá thấp/);
  } finally { await b.close(); }
});

test("mua lẻ tài liệu chưa tích đồng ý: hiện hộp xác nhận tại chỗ (không cuộn lên đầu trang), đồng ý thì tạo đơn", async () => {
  const b = await chromium.launch();
  try {
    const p = await cartPage(b, cartDb({ payOk: { amount: 299000 } }), null);
    await p.waitForSelector('[data-pay="prod:doc-a"]');
    const btn = p.locator('[data-pay="prod:doc-a"]'); await btn.scrollIntoViewIfNeeded();
    const y0 = await p.evaluate(() => scrollY);
    await btn.click();
    await p.waitForSelector("#mbAckM");
    assert.ok(Math.abs((await p.evaluate(() => scrollY)) - y0) < 40, "không bị kéo đi chỗ khác");
    assert.match(await p.locator("#mbAckM").innerText(), /Cẩm nang A/);
    await p.locator('#mbAckM [data-am="go"]').click();
    assert.ok(await p.locator("#mbAckM .mb-ack-err").isVisible(), "chưa tích thì báo cần đồng ý");
    await p.locator("#mbAckM1").check(); await p.locator('#mbAckM [data-am="go"]').click();
    await p.waitForSelector(".py-cancel");
  } finally { await b.close(); }
});

test("ô nhập mã: có mã gợi ý từ ví (mã chung, chào mừng, thử thách), bấm Thêm thì nạp mã", async () => {
  const b = await chromium.launch();
  try {
    const def = { code: "TUHAOVIETNAM", kind: "fixed", value: 1, plan_prices: { m3: 668000, m6: 888000, y1: 2668000 }, plans: ["m3", "m6", "y1"], min_amount: 0, per_user: 1, expires_at: null };
    const p = await acPage(b, acDb({ rpc: { academy_default_voucher: def, challenge_me: Object.assign(CH(), { rewards: [WEL_RW] }) } }), "account.html", { intent: { plan: "m3" } });
    await p.waitForSelector("#mbVch");
    const sg = p.locator("#mbVch [data-vsg]");
    assert.ok((await sg.count()) >= 1, "có gợi ý");
    assert.match(await p.locator("#mbVch").innerText(), /WELCOME|Quà chào mừng/i);
    assert.ok(await p.locator("#mbVch .mb-vch-in input").isVisible());
  } finally { await b.close(); }
});

test("mã chào mừng đã lưu dự phòng trên máy: máy chủ chưa trả về thì ví vẫn hiện mã", async () => {
  const b = await chromium.launch();
  try {
    const bk = { u1: { code: "WELCOME100-KEEPME1", amount: 100000, min_amount: 500000, expires_at: new Date(Date.now() + 50 * 36e5).toISOString() } };
    const p = await cartPage(b, cartDb({ rpc: { challenge_me: Object.assign(CH(), { rewards: [] }) } }), null, { lang: "vi", rem: false });
    await p.evaluate(v => localStorage.setItem("wc_wel_bk", v), JSON.stringify(bk));
    await p.reload(); await p.waitForSelector("#mbWal");
    assert.match(await p.locator("#mbWal").innerText(), /WELCOME100-KEEPME1/);
  } finally { await b.close(); }
});

test("Nhật ký giao dịch: nhập lệnh, tự tính R / đường vốn / thống kê, sửa, xóa, xuất sao lưu, tách theo tài khoản", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, {}, { lang: "vi" });
  const errs = []; p.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await p.goto("http://site.test/journal.html");
  await p.waitForSelector("#jnForm");
  const add = async (pair, res, rr, setup) => { await p.fill("#jnForm [name=pair]", pair); await p.selectOption("#jnForm [name=res]", res); await p.fill("#jnForm [name=rr]", String(rr)); await p.fill("#jnForm [name=setup]", setup || ""); await p.click("#jnForm [type=submit]"); await p.waitForSelector("#jnForm"); };
  await add("XAU/USD", "TP", 3, "Phương pháp A"); await add("EUR/USD", "SL", 2, "Phương pháp A"); await add("XAU/USD", "TP", 2, "Phương pháp B"); await add("BTC/USD", "BE", 1, "");
  const k = await p.locator(".jn-kpis").innerText();
  assert.match(k, /4\s*\n?.*TP 2 · SL 1 · BE 1/s); assert.match(k, /66,7%/); assert.match(k, /\+4R/);   /* 3 - 1 + 2 + 0 = 4R; thắng 2/3 */
  assert.equal(await p.locator(".jn-t:not(.jn-t-s) tbody tr").count(), 4);
  assert.ok(await p.locator(".jn-svg").count() === 1);
  /* vốn lãi kép: 200 -> 230 -> 218.5 -> 240.35 */
  const eq = await p.locator(".jn-t:not(.jn-t-s) tbody tr td:nth-child(7)").allInnerTexts(); assert.ok(eq.some(x => /240,35/.test(x)), eq.join("|"));
  /* không có mô hình dựng sẵn */
  assert.ok(!/IOB|BOB|Choch|OB HTF/i.test(await p.locator("#jnApp").innerText()));
  /* sửa */
  await p.locator("[data-a=edit]").first().click(); await p.fill("#jnForm [name=note]", "bài học X"); await p.click("#jnForm [type=submit]"); await p.waitForSelector("#jnForm");
  assert.match(await p.locator("#jnApp").innerText(), /bài học X/);
  /* xóa cần bấm 2 lần */
  await p.locator("[data-a=del]").first().click(); assert.equal(await p.locator("[data-a=del]").count(), 4);
  await p.locator("[data-a=del]").first().click(); await p.waitForTimeout(100);
  assert.match(await p.locator(".jn-kpis").innerText(), /3\s*\n?.*TP/s);
  /* sao lưu JSON */
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("[data-a=json]")]);
  const j = JSON.parse(fs.readFileSync(await dl.path(), "utf8")); assert.equal(j.journals[0].trades.length, 3);
  /* tải lại: dữ liệu còn */
  await p.reload(); await p.waitForSelector("#jnForm"); assert.match(await p.locator(".jn-kpis").innerText(), /3\s*\n?.*TP/s);
  /* XSS: ghi chú chứa HTML không được chạy */
  await p.fill("#jnForm [name=pair]", "<img src=x onerror=window.__x=1>"); await p.click("#jnForm [type=submit]"); await p.waitForSelector("#jnForm");
  assert.equal(await p.evaluate(() => window.__x), undefined);
  assert.deepEqual(errs, []);
  await b.close();
});

test("Nhật ký giao dịch: có lối vào từ hộp hồ sơ và khu thành viên", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, {}, { lang: "vi" });
  await p.goto("http://site.test/account.html"); await p.waitForSelector(".mb-jn");
  assert.equal(await p.locator(".mb-jn").getAttribute("href"), "journal.html");
  await p.click("#acProf2"); await p.waitForSelector(".pf-jn");
  assert.equal(await p.locator(".pf-jn").getAttribute("href"), "journal.html");
  await b.close();
});

const OKXDOC = { id: "premium-okx", title_vi: "Tài liệu OKX", title_en: "OKX Library", price_vnd: null, file_path: "premium-okx.json", category: "strategy", level: "beginner", pages: null, active: true };
test("Cổng OKX: chưa mở thì ẩn; mở thì có 3 bước, chỉ gọi máy chủ để xác minh, báo đúng từng trạng thái", async () => {
  const b = await chromium.launch();
  let p = await acPage(b, acDb({ products: [OKXDOC], rpc: { academy_default_voucher: DEFV, okx_my: { open: false, join_link: null, product_id: "premium-okx", link: null } } }), "account.html");
  await p.waitForSelector(".mb-top"); assert.equal(await p.locator("#okx").count(), 0);
  p = await acPage(b, acDb({ products: [OKXDOC], okxVerify: { status: "no_kyc" }, rpc: { academy_default_voucher: DEFV, okx_my: { open: true, join_link: "https://www.okx.com/join/WISTONE", product_id: "premium-okx", link: null } } }), "account.html");
  await p.waitForSelector("#okx");
  assert.equal(await p.locator("#okx .mb-okx-s li").count(), 3);
  assert.equal(await p.locator("#okx a[href^='https://www.okx.com/join/']").count(), 1);
  assert.match(await p.locator("#okx .mb-okx-d").innerText(), /hoa hồng giới thiệu/);
  assert.equal(await p.locator("#okx [data-open]").count(), 0);   /* chưa xác minh: không có nút mở tài liệu */
  await p.fill("#okxForm [name=uid]", "12ab"); await p.click("#okxForm button"); assert.match(await p.locator(".mb-okx-m").innerText(), /không hợp lệ/);
  assert.equal(await p.evaluate(() => (window.__fn || []).filter(f => f[0] === "okx-verify").length), 0);
  await p.fill("#okxForm [name=uid]", "123456789"); await p.click("#okxForm button"); await p.waitForFunction(() => /chưa thấy bạn hoàn tất KYC/.test(document.querySelector(".mb-okx-m")?.textContent || ""));
  assert.deepEqual(await p.evaluate(() => window.__fn.filter(f => f[0] === "okx-verify")[0][1]), { uid: "123456789" });
  assert.equal(await p.inputValue("#okxForm [name=uid]"), "123456789");
  await b.close();
});
test("Cổng OKX: đã xác minh thì hiện thẻ tài liệu OKX để mở", async () => {
  const b = await chromium.launch();
  const p = await acPage(b, acDb({ products: [OKXDOC], entitlements: [{ user_id: "u1", product_id: "premium-okx", source: "okx", expires_at: null, created_at: new Date().toISOString() }], rpc: { academy_default_voucher: DEFV, okx_my: { open: true, join_link: "https://www.okx.com/join/WISTONE", product_id: "premium-okx", link: { status: "verified", okx_uid: "123456789" } } } }), "account.html");
  await p.waitForSelector("#okx.is-ok"); assert.equal(await p.locator("#okx [data-open=premium-okx]").count(), 1);
  assert.equal(await p.locator("#okx form").count(), 0);
  await b.close();
});

test("Đối tác: có mục Đối tác trên menu, nút nổi kiếm thêm thu nhập (ẩn khi chương trình đóng, đổi chữ khi đã là đối tác), thẻ CTA trong hồ sơ", async () => {
  const b = await chromium.launch();
  const ps = open => p => p.route("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/partner_settings*", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ open }]) }));
  let p = await localPage(b, { lang: "vi" }); await ps(true)(p);
  await p.goto("http://site.test/library.html"); await p.waitForSelector("#wcPtFab");
  assert.equal(await p.locator(".menu-pt").first().getAttribute("href"), "partner.html");
  assert.match(await p.locator("#wcPtFab").innerText(), /KIẾM THÊM THU NHẬP/); assert.match(await p.locator("#wcPtFab").innerText(), /Trở thành đối tác/);
  assert.equal(await p.locator("#wcPtFab a").getAttribute("href"), "partner.html#apply");
  await p.click("#wcPtFab .wc-ptx", { force: true }); assert.equal(await p.locator("#wcPtFab").count(), 0);
  p = await localPage(b, { lang: "vi" }); await ps(false)(p);
  await p.goto("http://site.test/library.html"); await p.waitForTimeout(800); assert.equal(await p.locator("#wcPtFab").count(), 0);
  p = await localPage(b, { lang: "vi" }); await ps(true)(p); await p.addInitScript(() => localStorage.setItem("wc_pt", "approved"));
  await p.goto("http://site.test/library.html"); await p.waitForSelector("#wcPtFab");
  assert.match(await p.locator("#wcPtFab").innerText(), /Bảng điều khiển đối tác/); assert.equal(await p.locator("#wcPtFab a").getAttribute("href"), "partner.html");
  p = await mockPage(b, { products: [], rpc: { academy_default_voucher: DEFV } }, { lang: "vi" }); await ps(true)(p);
  await p.goto("http://site.test/account.html"); await p.waitForSelector("#acProf2"); await p.click("#acProf2"); await p.waitForSelector(".pf-pt");
  assert.match(await p.locator(".pf-pt").innerText(), /Trở thành đối tác/); assert.equal(await p.locator(".pf-pt").getAttribute("href"), "partner.html#apply");
  await b.close();
});

test("Đối tác sáng lập: trang đối tác có đếm số thứ tự + đồng hồ; nút nổi báo số suất còn lại; hết suất thì đổi lời", async () => {
  const b = await chromium.launch();
  const fd = body => p => p.route("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/partner_founder_public", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }));
  const base = { open: true, founder_open: true, slots: 20, pct: 20, base_pct: 10, taken: 7, ends_at: new Date(Date.now() + 3 * 864e5).toISOString(), now: new Date().toISOString() };
  let p = await localPage(b, { lang: "vi" }); await fd(base)(p);
  await p.goto("http://site.test/partner.html"); await p.waitForSelector("#ptFd:not([hidden])");
  assert.match(await p.locator("#ptFdBox").innerText(), /20 suất Đối tác sáng lập/); assert.match(await p.locator(".pt-fd-n").innerText(), /07\s*\/ 20/); assert.match(await p.locator(".pt-fd-n").innerText(), /Còn 13 suất/i);
  assert.equal(await p.locator(".pt-fd-chips li.is-on").count(), 7); assert.equal(await p.locator(".pt-fd-chips li").count(), 20);
  await p.waitForSelector("#ptFdClk span"); assert.equal(await p.locator("#ptFdClk span").count(), 4);
  const s1 = await p.locator("#ptFdClk span").last().innerText(); await p.waitForTimeout(1300); assert.notEqual(s1, await p.locator("#ptFdClk span").last().innerText());
  p = await localPage(b, { lang: "vi" }); await fd(base)(p);
  await p.goto("http://site.test/library.html"); await p.waitForSelector("#wcPtFab");
  assert.match(await p.locator("#wcPtFab").innerText(), /Còn 13\/20 suất hoa hồng 20%/);
  p = await localPage(b, { lang: "vi" }); await fd(Object.assign({}, base, { taken: 20, ends_at: null }))(p);
  await p.goto("http://site.test/partner.html"); await p.waitForSelector("#ptFd:not([hidden])");
  assert.match(await p.locator("#ptFdBox").innerText(), /Đã đủ 20 suất/); assert.match(await p.locator("#ptFdBox").innerText(), /người thứ 21/); assert.equal(await p.locator("#ptFdClk").count(), 0);
  p = await localPage(b, { lang: "vi" }); await fd(Object.assign({}, base, { founder_open: false }))(p);
  await p.goto("http://site.test/partner.html"); await p.waitForTimeout(1200); assert.equal(await p.locator("#ptFd").isHidden(), true);
  await b.close();
});

test("Supreme qua PayPal: nút PayPal USD chỉ hiện khi PayPal bật; chọn thì hỏi giá máy chủ rồi chuyển sang PayPal; mã VND được quy đổi", async () => {
  const b = await chromium.launch();
  const SO = [{ id: 1, open: true, rate: 26000, usd_sp1: 888, usd_sp3: 1268, usd_spl: 3568 }];
  const data = on => ({ supreme_offer: SO, offer: [{ id: 1, paypal_on: on, price_m3_sale: 668000, price_m6_sale: 888000, promo_end: null }], rpc: { my_supreme: null, academy_default_voucher: null },
    ppQuotes: { "sp1|": { amount: 888, total: 888, discount: 0, valid: true }, "sp1|THUONG1000-ABC": { amount: 888, total: 850, discount: 38, code: "THUONG1000-ABC", valid: true } },
    ppCreate: { approveUrl: "https://www.paypal.com/checkoutnow?token=T1", plain: 888, withVoucher: 850 } });
  let p = await mockPage(b, Object.assign({ supreme: false }, data(false)), { lang: "en" });
  await p.goto("http://site.test/forum.html"); await p.waitForSelector(".sp-buy"); await p.waitForTimeout(500);
  assert.equal(await p.locator(".sp-pp").count(), 0);
  p = await mockPage(b, Object.assign({ supreme: false }, data(true)), { lang: "en" });
  const calls = []; await p.exposeFunction("__rec", (n, bd) => { calls.push([n, bd]); });
  await p.goto("http://site.test/forum.html"); await p.waitForSelector(".sp-pp");
  assert.equal(await p.locator(".sp-pp").count(), 3); assert.match(await p.locator(".sp-pp").first().innerText(), /PayPal.*\$888/);
  await p.evaluate(() => { const a = document.querySelector(".sp-ack input"); if (a && !a.checked) a.click(); });
  const nav = p.waitForRequest(r => /paypal\.com\/checkoutnow/.test(r.url()), { timeout: 5000 }).catch(() => null);
  await p.locator(".sp-pp").first().click();
  await nav; const fns = calls;
  assert.deepEqual(fns.filter(f => f[0] === "paypal-pay").map(f => f[1].action), ["quote", "create"]); assert.equal(fns.find(f => f[1].action === "create")[1].item, "sp1");
  await b.close();
});

test("Supreme: thẻ ba gói + bảng so sánh lấy quyền lợi từ danh mục dùng chung, số buổi đúng brief, không nêu số người mỗi nhóm", async () => {
  const b = await chromium.launch();
  const SO = [{ id: 1, open: true, rate: 26000, usd_sp1: 888, usd_sp3: 1268, usd_spl: 3568 }];
  const p = await mockPage(b, { supreme: false, supreme_offer: SO, offer: [{ id: 1, paypal_on: false, price_m3_sale: 668000, price_m6_sale: 888000, promo_end: null }], rpc: { my_supreme: null, academy_default_voucher: null } }, { lang: "vi" });
  await p.goto("http://site.test/forum.html"); await p.waitForSelector(".sp-card"); await p.waitForSelector(".spb-tbl");
  const card = id => p.locator('.sp-card[data-id="' + id + '"] .sp-rows').innerText();
  const c1 = await card("sp1"), c3 = await card("sp3"), cl = await card("spl");
  assert.match(c1, /10 buổi học nhóm/); assert.match(c1, /Công cụ chỉ báo riêng trên TradingView.*thời hạn thành viên 1 năm/); assert.doesNotMatch(c1, /1:1/);
  assert.match(c3, /05 buổi đào tạo cá nhân 1:1/); assert.match(await p.locator('.sp-card[data-id="sp3"] .sp-inc').innerText(), /Mọi quyền lợi của Supreme/i); assert.doesNotMatch(c3, /10 buổi học nhóm/, "học nhóm không cộng dồn trùng");
  assert.match(cl, /tổng cộng 10 buổi đào tạo cá nhân 1:1/); assert.match(cl, /Công cụ chỉ báo riêng trên TradingView.*trọn đời/s); assert.match(cl, /Phân tích chuyên sâu danh mục/);
  const all = await p.locator(".sp-join").innerText();
  assert.match(await p.locator('.sp-card[data-id="sp3"] .sp-save').innerText(), /Bạn tiết kiệm 79\.328\.000/); assert.doesNotMatch(all, /so với gói (1|3) năm/);
  assert.doesNotMatch(all, /người (mỗi|trong mỗi) nhóm|thành viên mỗi nhóm|bán chạy nhất|24\/7 hỗ trợ/i);
  const s1 = await p.locator(".spb-s1").innerText();
  assert.match(s1, /\$368/); assert.match(s1, /60 phút/); assert.match(s1, /từng bước cùng ADMIN/i); assert.match(s1, /vùng cung cầu/);
  assert.match(c3, /5 buổi làm việc 1:1/); assert.match(c3, /\$1,840/); assert.match(cl, /10 buổi làm việc 1:1/); assert.match(cl, /\$3,680/); assert.doesNotMatch(c1, /trị giá \$/);
  assert.ok(await p.locator(".spb-s1").evaluate(el => el.compareDocumentPosition(document.querySelector(".sp-plans")) & Node.DOCUMENT_POSITION_FOLLOWING), "mục 1:1 nằm trước thẻ gói");
  assert.equal(await p.locator(".spb-tbl thead th").count(), 4);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true, "không cuộn ngang");
  await b.close();
});

test("Nút OKX nổi + dòng ưu đãi: chỉ hiện khi cổng mở; mở hộp có link, công bố rủi ro; có trong hồ sơ và khu thành viên", async () => {
  const b = await chromium.launch();
  const okx = body => p => p.route("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/okx_public", r => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }));
  let p = await localPage(b, { lang: "vi" }); await okx({ open: false, join_link: null })(p);
  await p.goto("http://site.test/library.html"); await p.waitForTimeout(800); assert.equal(await p.locator("#wcOkxFab").count(), 0);
  p = await localPage(b, { lang: "vi" }); await okx({ open: true, join_link: "https://www.okx.com/join/WISTONE", promo: null })(p);
  await p.goto("http://site.test/library.html"); await p.waitForSelector("#wcOkxFab");
  assert.equal(await p.locator("#wcOkxPop").isHidden(), true);
  await p.click("#wcOkxFab"); assert.equal(await p.locator("#wcOkxPop").isVisible(), true);
  assert.match(await p.locator(".wc-okxl").innerText(), /hoàn phí giao dịch \+ 100 USDT thưởng/);
  assert.equal(await p.locator(".wc-okxgo").getAttribute("href"), "https://www.okx.com/join/WISTONE");
  assert.match(await p.locator(".wc-okxf").innerText(), /hoa hồng giới thiệu/); assert.match(await p.locator(".wc-okxf").innerText(), /rủi ro/);
  await p.keyboard.press("Escape"); assert.equal(await p.locator("#wcOkxPop").isHidden(), true);
  /* link lạ (không phải okx.com) bị bỏ */
  p = await localPage(b, { lang: "vi" }); await okx({ open: true, join_link: "https://evil.example/x" })(p);
  await p.goto("http://site.test/library.html"); await p.waitForTimeout(800); assert.equal(await p.locator("#wcOkxFab").count(), 0);
  /* khu thành viên + hộp hồ sơ */
  p = await mockPage(b, { products: [], rpc: { academy_default_voucher: DEFV, okx_my: { open: true, join_link: "https://www.okx.com/join/WISTONE", promo: "Hoàn phí + 100 USDT", product_id: "premium-okx", link: null } } }, { lang: "vi" });
  await okx({ open: true, join_link: "https://www.okx.com/join/WISTONE", promo: "Hoàn phí + 100 USDT" })(p);
  await p.goto("http://site.test/account.html"); await p.waitForSelector(".mb-okxl");
  assert.match(await p.locator(".mb-okxl").innerText(), /Hoàn phí \+ 100 USDT/); assert.equal(await p.locator(".mb-okxl").getAttribute("href"), "https://www.okx.com/join/WISTONE");
  await p.click("#acProf2"); await p.waitForSelector(".pf-okx"); assert.match(await p.locator(".pf-okx").innerText(), /Hoàn phí \+ 100 USDT/);
  await b.close();
});

test("Cổng OKX theo UID: nhập UID thì gọi okx_submit_uid, báo đúng trạng thái; đã mở thì ghi rõ chờ đối soát", async () => {
  const b = await chromium.launch();
  const my = { open: true, join_link: "https://www.okx.com/join/WISTONE", product_id: "premium-okx", self_claim: true, link: null };
  let p = await acPage(b, acDb({ products: [OKXDOC], rpc: { academy_default_voucher: DEFV, okx_my: my, okx_submit_uid: "taken" } }), "account.html");
  await p.waitForSelector("#okxMail"); assert.equal(await p.locator("#okxForm").count(), 0);
  await p.fill("#okxMail [name=uid]", "abc12"); await p.click("#okxMail button"); assert.match(await p.locator(".mb-okx-m").innerText(), /không hợp lệ/);
  assert.equal(await p.evaluate(() => (window.__rpc || []).filter(r => r[0] === "okx_submit_uid").length), 0);
  await p.fill("#okxMail [name=uid]", "123456789"); await p.click("#okxMail button");
  await p.waitForFunction(() => /đã được dùng cho một tài khoản/.test(document.querySelector(".mb-okx-m")?.textContent || ""));
  assert.deepEqual(await p.evaluate(() => window.__rpc.filter(r => r[0] === "okx_submit_uid")[0][1]), { p_uid: "123456789" });
  p = await acPage(b, acDb({ products: [OKXDOC], entitlements: [{ user_id: "u1", product_id: "premium-okx", source: "okx", expires_at: null, created_at: new Date().toISOString() }], rpc: { academy_default_voucher: DEFV, okx_my: Object.assign({}, my, { link: { status: "self", okx_uid: "123456789" } }) } }), "account.html");
  await p.waitForSelector("#okx.is-ok"); assert.match(await p.locator("#okx .mb-lead2").innerText(), /duyệt/); assert.equal(await p.locator("#okx [data-open=premium-okx]").count(), 1);
  await b.close();
});

test("Cổng OKX chờ duyệt: gửi UID chỉ vào hàng chờ (không mở tài liệu), hiện trạng thái chờ / từ chối đúng", async () => {
  const b = await chromium.launch();
  const my = { open: true, join_link: "https://okx.com/join/WISTONE", product_id: "premium-okx", self_claim: true, link: null };
  let p = await acPage(b, acDb({ products: [OKXDOC], rpc: { academy_default_voucher: DEFV, okx_my: my, okx_submit_uid: "queued" } }), "account.html");
  await p.waitForSelector("#okxMail");
  await p.fill("#okxMail [name=uid]", "123456789"); await p.click("#okxMail button");
  await p.waitForFunction(() => /WISTONE đang đối chiếu/.test(document.querySelector(".mb-okx-m")?.textContent || ""));
  assert.equal(await p.locator("#okx [data-open]").count(), 0);   /* chưa được duyệt: tuyệt đối chưa có nút mở tài liệu */
  p = await acPage(b, acDb({ products: [OKXDOC], rpc: { academy_default_voucher: DEFV, okx_my: Object.assign({}, my, { link: { status: "review", okx_uid: "123456789", attempts: 1 } }) } }), "account.html");
  await p.waitForSelector(".mb-okx-w"); assert.match(await p.locator(".mb-okx-w").innerText(), /Đang chờ WISTONE duyệt[\s\S]*123456789/);
  assert.equal(await p.locator("#okx [data-open]").count(), 0); assert.equal(await p.locator("#okxMail").count(), 1);   /* còn sửa được UID */
  p = await acPage(b, acDb({ products: [OKXDOC], rpc: { academy_default_voucher: DEFV, okx_my: Object.assign({}, my, { link: { status: "rejected", okx_uid: "555555555", attempts: 1 } }) } }), "account.html");
  await p.waitForSelector(".mb-okx-w.is-rej"); assert.equal(await p.locator("#okxMail").count(), 0);   /* bị từ chối: không gửi lại được */
  p = await acPage(b, acDb({ products: [OKXDOC], rpc: { academy_default_voucher: DEFV, okx_my: Object.assign({}, my, { link: { status: "review", okx_uid: "555555555", attempts: 3 } }) } }), "account.html");
  await p.waitForSelector(".mb-okx-w"); assert.equal(await p.locator("#okxMail").count(), 0);   /* hết 3 lần */
  await b.close();
});

test("Lịch 1:1: thành viên Elite đặt giờ trong khung cho phép, thấy số buổi còn lại, ô kín không bấm được, ADMIN thấy tab Lịch 1:1", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: true, rpc: { b11_me: { plan: "sp3", quota: 5, used: 1, left: 4, bookings: [] }, b11_slots: [], b11_book: "OK" } }, { lang: "vi" });
  await p.goto("http://site.test/lich-1-1.html"); await p.waitForSelector(".bk-day");
  assert.equal(await p.locator(".bk-day").count(), 5, "chỉ 5 ngày trong tuần, không có T7 và CN");
  assert.match(await p.locator(".bk-top").innerText(), /4\/5 buổi|Còn 4\/5/);
  const days = await p.locator(".bk-day small").allInnerTexts(); assert.deepEqual(days.map(x => x.trim().toLowerCase()), ["t2", "t3", "t4", "t5", "t6"]);
  const slots = await p.locator(".bk-slot b").allInnerTexts(); assert.deepEqual(slots.map(x => x.slice(0, 2)), ["13", "14", "15", "16", "19", "20", "21"]);
  /* chọn ngày cuối tuần sau để chắc chắn đủ 12 giờ đặt trước */
  await p.click(".bk-nav[data-w='1']"); await p.waitForSelector(".bk-slot.is-free");
  await p.locator(".bk-slot.is-free").first().click();
  assert.match(await p.locator(".bk-sheet").innerText(), /Sẽ trừ 1 buổi, bạn còn 3 buổi/);
  await p.click("[data-yes]"); await p.waitForSelector(".bk-msg.is-ok");
  assert.equal(await p.locator(".bk-sheet").count(), 0, "hộp xác nhận đóng sau khi đặt xong");
  const call = await p.evaluate(() => window.__rpc.filter(r => r[0] === "b11_book").pop());
  assert.ok(call, "đã gọi b11_book"); const d = new Date(new Date(call[1].p_start).getTime() + 7 * 36e5);
  assert.ok(d.getUTCDay() >= 1 && d.getUTCDay() <= 5 && [13, 14, 15, 16, 19, 20, 21].includes(d.getUTCHours()) && d.getUTCMinutes() === 0, "giờ đặt nằm trong khung");
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true, "không cuộn ngang");
  await p.close();
  /* ô đã kín / của bạn */
  const mon = new Date(); const wd = (mon.getUTCDay() + 6) % 7; const nxt = Date.UTC(mon.getUTCFullYear(), mon.getUTCMonth(), mon.getUTCDate() - wd + 7, 14) - 7 * 36e5;
  const q = await mockPage(b, { supreme: true, rpc: { b11_me: { plan: "sp3", quota: 5, used: 5, left: 0, bookings: [] }, b11_slots: [{ starts_at: new Date(nxt).toISOString(), state: "taken", mine: false }] } }, { lang: "vi" });
  await q.goto("http://site.test/lich-1-1.html"); await q.waitForSelector(".bk-day");
  assert.match(await q.locator(".bk-note").innerText(), /hết số buổi/);
  assert.equal(await q.locator("button.bk-slot").count(), 0, "hết buổi thì không có ô nào bấm được");
  await q.close();
  /* thành viên gói 1 năm */
  const r = await mockPage(b, { supreme: true, rpc: { b11_me: { plan: "sp1", quota: 0, used: 0, left: 0, bookings: [] }, b11_slots: [] } }, { lang: "vi" });
  await r.goto("http://site.test/lich-1-1.html"); await r.waitForSelector(".bk-center");
  assert.match(await r.locator(".bk-center").innerText(), /Supreme Elite/);
  await r.close();
  /* ADMIN: tab Lịch 1:1 */
  const a = await mockPage(b, { supreme: true, rpc: { is_admin: true, b11_admin_list: [] } }, { lang: "vi" });
  await a.goto("http://site.test/admin.html#bk"); await a.waitForSelector("#qlBk .bk-day");
  await a.click("#qlBk .bk-nav[data-w='1']"); await a.waitForSelector("#qlBk button.bk-slot"); /* sang tuần sau: kết quả không phụ thuộc giờ chạy bài */
  assert.ok(await a.locator("#qlBk button.bk-slot").count() > 0, "admin thấy ô trống để báo bận");
  await a.click("[data-bday='1']"); assert.ok(await a.evaluate(() => window.__rpc.some(r => r[0] === "b11_admin_busy_day")));
  await a.close(); await b.close();
});

/* ===== Video riêng tư: website không còn phát video; Supreme = đăng ký, học viên xem qua link riêng tư ===== */
test("nút 'Vào học' trên menu của khách và người chưa có Supreme dẫn tới đăng ký Supreme, không phải lớp học video", async () => {
  const b = await chromium.launch();
  for (const f of ["index.html", "library.html", "partner.html", "supreme.html", "academy.html"]) {
    for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const p = await localPage(b, { viewport: vp, lang: "vi" }); await p.goto("http://site.test/" + f + "?intro=1");
      for (const sel of [".nav-cta", ".menu-cta"]) {
        assert.equal(await p.locator(sel).getAttribute("href"), "supreme.html#plans", f + " " + sel);
        assert.equal((await p.locator(sel).textContent()).trim(), "Đăng ký Supreme");
      }
      assert.equal(await p.locator('a[href="learn.html"]').count(), 0, f + ": còn liên kết tới lớp học video");
      await p.close();
    }
  }
  const e = await localPage(b, { lang: "en" }); await e.goto("http://site.test/index.html");
  assert.equal((await e.locator(".nav-cta").textContent()).trim(), "Join Supreme");
  const m = await localPage(b, { lang: "vi" });
  await m.addInitScript(() => localStorage.setItem("wc_own", encodeURIComponent(JSON.stringify({ s: "sp1", se: 0 }))));
  await m.goto("http://site.test/index.html");
  assert.equal(await m.locator(".nav-cta").getAttribute("href"), "learn.html");
  assert.equal((await m.locator(".nav-cta").textContent()).trim(), "Khu thành viên");
  await b.close();
});

test("trang Supreme không còn hứa video xem thử miễn phí và không có thẻ FREE giả trong hình minh họa", async () => {
  const b = await chromium.launch(); const p = await localPage(b, { lang: "vi" });
  await p.goto("http://site.test/supreme.html?intro=1"); await p.waitForSelector(".sup-strip");
  const body = await p.locator("body").innerText();
  for (const bad of [/xem bài học miễn phí/i, /học thử/i, /xem thử miễn phí/i, /bài học xem thử/i, /FREE PREVIEW/i, /Watch free lessons/i]) assert.doesNotMatch(body, bad);
  assert.equal(await p.locator(".sup-strip li").count(), 5);
  assert.match(body, /link xem riêng tư/i);
  /* trọn bộ quà tặng: đúng số buổi 1:1 theo gói, gói 1 năm không có buổi 1:1 */
  assert.match(await p.locator("#spbGift").innerText(), /5 buổi 1:1/);
  await p.click('[data-gf="spl"]'); assert.match(await p.locator("#spbGift").innerText(), /10 buổi 1:1[\s\S]*trọn đời/);
  await p.click('[data-gf="sp1"]'); assert.match(await p.locator("#spbGift li.off").innerText(), /Mở từ gói Elite/);
  assert.equal(await p.locator('a[href="learn.html"]').count(), 0);
  assert.equal(await p.locator(".lp-hero .lp-btn-gold").getAttribute("href"), "#plans");
  const h = await localPage(b, { lang: "en" }); await h.goto("http://site.test/index.html");
  const pts = await h.locator(".pil-pts").nth(2).innerText();
  assert.doesNotMatch(pts, /free preview/i); assert.match(pts, /Private videos/);
  await b.close();
});

test("learn.html: khách thấy cổng đăng ký Supreme, không có lớp học, bài mẫu hay video", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { guest: true, supreme_lessons: [{ id: 1, level: 1, title: "Bài thật", free: true, published: true, duration_s: 600, exp: 50, created_at: ago(5) }], supreme_lesson_media: [{ lesson_id: 1, provider: "youtube", ref: "abcdefghijk" }] }, { lang: "vi" });
  await p.goto("http://site.test/learn.html"); await p.waitForSelector(".ln-gate");
  assert.equal(await p.locator(".ln-pv, .ln-card, .ln-rc, .ln-demo, .ln-smp, iframe, video").count(), 0);
  assert.equal(await p.locator("text=/Bài mẫu|Bài 1 -|SAMPLE|MẪU/").count(), 0);
  assert.match(await p.locator(".ln-gate").innerText(), /Đăng ký Supreme/);
  assert.ok(await p.locator("#spJoin").count() === 1, "có khung chọn gói Supreme");
  for (const h of ["#l=1", "#t=class"]) { await p.goto("http://site.test/learn.html" + h); await p.reload(); await p.waitForSelector(".ln-gate"); assert.equal(await p.locator("iframe, video, .ln-pv").count(), 0); }
  const tables = await p.evaluate(() => window.__rpc.length); assert.ok(tables >= 0);
  await b.close();
});

test("learn.html: người đã đăng nhập nhưng chưa có Supreme cũng chỉ thấy cổng đăng ký", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: false, supreme_settings: [{ key: "video_url", value: "https://example.test/private-videos" }] }, { lang: "vi" });
  await p.goto("http://site.test/learn.html#t=class"); await p.waitForSelector(".ln-gate");
  assert.equal(await p.locator(".ln-pv").count(), 0);
  assert.equal(await p.locator('a[href^="https://example.test/private-videos"]').count(), 0, "không lộ link video cho người chưa có gói");
  await b.close();
});

test("learn.html: hội viên Supreme thấy thẻ Video riêng tư với link ADMIN đặt (https, tab mới) và không có iframe/video", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: true, supreme_lessons: [{ id: 1, level: 1, title: "Bài thật", free: false, published: true, duration_s: 600, exp: 50, created_at: ago(5) }], supreme_lesson_media: [{ lesson_id: 1, provider: "youtube", ref: "abcdefghijk" }],
    supreme_settings: [{ key: "video_url", value: "https://example.test/private-videos?k=1" }, { key: "chat_url", value: "https://t.me/+abc" }] }, { lang: "vi" });
  await p.goto("http://site.test/learn.html"); await p.waitForSelector(".ln-pv");
  const a = p.locator(".ln-pv a.ln-pv-go");
  assert.equal(await a.getAttribute("href"), "https://example.test/private-videos?k=1");
  assert.equal(await a.getAttribute("target"), "_blank"); assert.equal(await a.getAttribute("rel"), "noopener noreferrer");
  assert.match(await p.locator(".ln-pv").innerText(), /không còn được lưu trữ hay phát trên website/);
  assert.equal(await p.locator("iframe, video, .ln-card, .ln-rc, .ln-stats, .ln-hero, .ln-feat").count(), 0);
  assert.equal(await p.locator("text=Bài thật").count(), 0, "không hiện danh sách bài học");
  assert.ok(!(await p.evaluate(() => window.__rpc.map(x => x[0]))).includes("none"));
  await p.goto("http://site.test/learn.html#t=class"); await p.reload(); await p.waitForSelector(".ln-pv a.ln-pv-go");
  await p.goto("http://site.test/learn.html#l=1"); await p.reload(); await p.waitForSelector(".ln-pv");   // đường dẫn bài học cũ về trang chủ khu thành viên
  assert.equal(await p.evaluate(() => location.hash), "");
  const x = await p.evaluate(() => { document.querySelector('.ln-sbi[data-tab="exp"]').click(); return true; }); assert.ok(x);
  await p.waitForSelector(".ln-xp"); assert.equal(await p.locator(".ln-hist").count(), 0);
  await b.close();
});

test("learn.html: chưa đặt link thì hiện câu hướng dẫn nhận link qua email; link không https bị bỏ qua", async () => {
  const b = await chromium.launch();
  for (const sd of [[], [{ key: "video_url", value: "javascript:alert(1)" }], [{ key: "video_url", value: "http://insecure.test/v" }]]) {
    const p = await mockPage(b, { supreme: true, supreme_settings: sd }, { lang: "vi" });
    await p.goto("http://site.test/learn.html#t=class"); await p.waitForSelector(".ln-pv");
    assert.equal(await p.locator(".ln-pv a").count(), 0);
    assert.match(await p.locator(".ln-pv-none").innerText(), /ADMIN sẽ gửi link xem riêng tư qua email bạn đã đăng ký; nếu chưa nhận được, hãy nhắn ADMIN trong cộng đồng\./);
    await p.close();
  }
  const e = await mockPage(b, { supreme: true }, { lang: "en" }); await e.goto("http://site.test/learn.html#t=class"); await e.waitForSelector(".ln-pv-none");
  assert.match(await e.locator(".ln-pv-none").innerText(), /ADMIN will send the private viewing link/);
  await b.close();
});

test("learn.js không còn mã phát video hay đọc dữ liệu bài học", () => {
  const s = fs.readFileSync(path.join(ROOT, "learn.js"), "utf8");
  for (const bad of [/youtube-nocookie/, /player\.vimeo/, /<video/, /createSignedUrl/, /supreme_lesson_media/, /supreme_lessons/, /supreme_progress/, /sampleMode/, /ln-demo/]) assert.doesNotMatch(s, bad);
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, "learn.html"), "utf8"), /youtube|vimeo/);
});

test("quản trị: lưu link video riêng tư (https) vào supreme_settings.video_url, chặn link không https", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: true, supreme_lessons: [], supreme_settings: [{ key: "chat_url", value: "https://t.me/+abc" }], rpc: { is_admin: true } }, { lang: "vi" });
  await p.goto("http://site.test/admin.html#lessons"); await p.waitForSelector("#qlVideo");
  assert.match(await p.locator("#qlVideo").innerText(), /không phát trên website/);
  await p.fill("#vUrl", "http://khong-an-toan.test/v"); await p.click("#qlVideo button[type=submit]");
  await p.waitForSelector(".ql-msg.is-err, .ql-msg.err, .ql-msg", { timeout: 3000 }).catch(() => { });
  assert.ok(!(await p.evaluate(() => window.__writes || [])).some(w => w.payload && w.payload.key === "video_url"), "link http không được lưu");
  await p.fill("#vUrl", "https://example.test/private-videos"); await p.click("#qlVideo button[type=submit]");
  await p.waitForFunction(() => (window.__writes || []).some(w => w.table === "supreme_settings" && w.payload.key === "video_url" && w.payload.value === "https://example.test/private-videos"));
  assert.ok(!(await p.evaluate(() => window.__writes)).some(w => w.payload && w.payload.key === "chat_url"), "không đụng tới link nhóm chat");
  await b.close();
});

/* ===== Video YouTube riêng tư (SQL v63): quản trị danh mục + đối chiếu, cổng Video học nhóm cho thành viên ===== */
const YT_VIDS = [{ id: 1, title_vi: "Buổi 1 <b>x</b>", title_en: "Session 1", url: "https://youtu.be/abc123", session_date: "2026-12-01", group_tag: "Nhóm T12" }, { id: 2, title_vi: "Buổi XSS", title_en: "", url: "javascript:alert(1)", session_date: "2026-12-08", group_tag: "" }, { id: 3, title_vi: "Buổi 3", title_en: "", url: "https://www.youtube.com/watch?v=zzz", session_date: null, group_tag: "" }];

test("Video học nhóm: banner 'đã được cấp quyền' + danh sách link YouTube an toàn, không iframe/video", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: true, supreme_settings: [{ key: "video_url", value: "https://example.test/old" }], rpc: { yt_member_videos: { allowed: true, access: true, videos: YT_VIDS } } }, { lang: "vi" });
  await p.goto("http://site.test/learn.html"); await p.waitForSelector(".ln-yt");
  assert.equal(await p.locator(".ln-yt-b.is-ok").count(), 1); assert.match(await p.locator(".ln-yt-b").innerText(), /Đã được cấp quyền xem/);
  assert.match(await p.locator(".ln-yt-b").innerText(), /tester@example\.test/);
  assert.equal(await p.locator(".ln-yt-i").count(), 2, "link javascript: bị loại");
  const a = p.locator(".ln-yt-go").first();
  assert.equal(await a.getAttribute("href"), "https://youtu.be/abc123"); assert.equal(await a.getAttribute("target"), "_blank"); assert.equal(await a.getAttribute("rel"), "noopener noreferrer");
  assert.match(await a.innerText(), /Mở trên YouTube \(riêng tư\)/);
  assert.equal(await p.locator('.ln-yt a[href^="javascript"]').count(), 0);
  assert.equal(await p.locator(".ln-yt-m b").first().innerText(), "Buổi 1 <b>x</b>", "tiêu đề hiển thị dạng chữ");
  assert.equal(await p.locator("iframe, video").count(), 0);
  assert.equal(await p.locator(".ln-pv").count(), 0, "có video thì không hiện thẻ link dự phòng");
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await b.close();
});

test("Video học nhóm: chưa được thêm vào YouTube thì hiện cảnh báo + hướng dẫn nhắn ADMIN; bản tiếng Anh", async () => {
  const b = await chromium.launch();
  const p = await mockPage(b, { supreme: true, rpc: { yt_member_videos: { allowed: true, access: false, videos: YT_VIDS.slice(0, 1) } } }, { lang: "vi" });
  await p.goto("http://site.test/learn.html"); await p.waitForSelector(".ln-yt-b.is-no");
  assert.match(await p.locator(".ln-yt-b").innerText(), /ADMIN chưa thêm email Gmail của bạn vào YouTube/);
  assert.match(await p.locator(".ln-yt-b").innerText(), /nhắn ADMIN/);
  const e = await mockPage(b, { supreme: true, rpc: { yt_member_videos: { allowed: true, access: false, videos: YT_VIDS.slice(0, 1) } } }, { lang: "en" });
  await e.goto("http://site.test/learn.html"); await e.waitForSelector(".ln-yt-b.is-no");
  assert.match(await e.locator(".ln-yt-b").innerText(), /has not added your Gmail to YouTube/); assert.match(await e.locator(".ln-yt-go").innerText(), /Open on YouTube/);
  assert.equal(await e.locator(".ln-yt-m b").innerText(), "Session 1");
  await b.close();
});

test("Video học nhóm: RPC chưa có hoặc chưa có video thì giữ thẻ link riêng tư cũ; người chưa có Supreme không thấy cổng", async () => {
  const b = await chromium.launch();
  const miss = await mockPage(b, { supreme: true, rpcMissing: ["yt_member_videos"], supreme_settings: [{ key: "video_url", value: "https://example.test/old" }] }, { lang: "vi" });
  await miss.goto("http://site.test/learn.html"); await miss.waitForSelector(".ln-pv"); assert.equal(await miss.locator(".ln-yt").count(), 0);
  assert.equal(await miss.locator("a.ln-pv-go").getAttribute("href"), "https://example.test/old");
  const none = await mockPage(b, { supreme: true, rpc: { yt_member_videos: { allowed: true, access: true, videos: [] } } }, { lang: "vi" });
  await none.goto("http://site.test/learn.html"); await none.waitForSelector(".ln-yt"); assert.match(await none.locator(".ln-yt").innerText(), /Chưa có video nào/); assert.equal(await none.locator(".ln-pv").count(), 1);
  const gate = await mockPage(b, { supreme: false, rpc: { yt_member_videos: { allowed: true, access: true, videos: YT_VIDS } } }, { lang: "vi" });
  await gate.goto("http://site.test/learn.html"); await gate.waitForSelector(".ln-gate"); assert.equal(await gate.locator(".ln-yt, .ln-yt-go").count(), 0);
  await b.close();
});

const YT_MESSY = "\uFEFFTên;Email;Ghi chú\r\n\"Lan\";\"Lan.Nguyen@Gmail.com\";x\r\nMinh;MINH@gmail.com;ok\r\nDup;lan.nguyen@gmail.com;trùng\r\nBad;khong-phai-email;\r\nBad2;a@b;\r\nBob <bob+yt@gmail.com>, tran_van@gmail.com.\r\n";
const YT_REC = { limit: 50, yt_total: 3, active_total: 3, ok: [{ email: "lan.nguyen@gmail.com", plan: "sp1", expires_at: inDays(90) }], missing: [{ email: "minh@gmail.com", plan: "sp3", expires_at: inDays(300) }, { email: "life@gmail.com", plan: "spl", lifetime: true }], extra_expired: [{ email: "old@gmail.com", plan: "sp1", expires_at: ago(72) }], extra_unknown: [{ email: "ghost@gmail.com" }] };
const ytAdmin = (b, extra = {}) => mockPage(b, Object.assign({ supreme: true, rpc: Object.assign({ is_admin: true, yt_admin_videos: [{ id: 7, title_vi: "Buổi A", title_en: "", youtube_url: "https://youtu.be/aaa", session_date: "2026-12-01", group_tag: "T12", sort: 0, active: true }], yt_admin_reconcile: YT_REC, yt_admin_import: { mode: "replace", received: 5, valid: 4, invalid: 1, added: 4, total: 4 } }, extra.rpc || {}) }, extra.db || {}), { lang: "vi" });

test("quản trị YouTube: trích email từ tệp lộn xộn (BOM, ngoặc kép, chấm phẩy, HOA, trùng, rác) đúng và duy nhất", async () => {
  const b = await chromium.launch(); const p = await ytAdmin(b);
  await p.goto("http://site.test/admin.html#yt"); await p.waitForSelector("#ytFile");
  const out = await p.evaluate(t => window.WC_YT.extract(t), YT_MESSY);
  assert.deepEqual(out, ["lan.nguyen@gmail.com", "minh@gmail.com", "bob+yt@gmail.com", "tran_van@gmail.com"]);
  assert.deepEqual(await p.evaluate(() => window.WC_YT.extract("")), []);
  await b.close();
});

test("quản trị YouTube: chọn tệp -> xem trước đúng số email -> nhập gọi RPC với danh sách chữ thường đã bỏ trùng -> hiện 3 nhóm đối chiếu", async () => {
  const b = await chromium.launch(); const p = await ytAdmin(b);
  p.on("dialog", d => d.accept());
  await p.goto("http://site.test/admin.html#yt"); await p.waitForSelector("#ytFile"); await p.waitForSelector(".yt-gs");
  assert.match(await p.locator(".yt-t").innerText(), /Buổi A/);
  await p.setInputFiles("#ytFile", { name: "yt.csv", mimeType: "text/csv", buffer: Buffer.from(YT_MESSY, "utf8") });
  await p.waitForFunction(() => /4\s*email hợp lệ/.test(document.querySelector("#ytPrev").innerText));
  assert.match(await p.locator("#ytText").inputValue(), /Lan\.Nguyen@Gmail\.com/);
  await p.check('input[name=ytMode][value=merge]');
  await p.click("#ytGo");
  await p.waitForFunction(() => window.__rpc.some(x => x[0] === "yt_admin_import"));
  const call = await p.evaluate(() => window.__rpc.filter(x => x[0] === "yt_admin_import").pop()[1]);
  assert.deepEqual(call, { p_emails: ["lan.nguyen@gmail.com", "minh@gmail.com", "bob+yt@gmail.com", "tran_van@gmail.com"], p_mode: "merge" });
  await p.waitForSelector(".yt-g.is-add");
  assert.equal(await p.locator(".yt-g.is-ok li").count(), 1); assert.equal(await p.locator(".yt-g.is-add li").count(), 2); assert.equal(await p.locator(".yt-g.is-rm li").count(), 2);
  assert.match(await p.locator(".yt-g.is-add").innerText(), /minh@gmail\.com/); assert.match(await p.locator(".yt-g.is-rm").first().innerText(), /old@gmail\.com/); assert.match(await p.locator(".yt-g.is-rm").nth(1).innerText(), /ghost@gmail\.com/);
  assert.match(await p.locator(".ql-body").innerText(), /3\/50/);
  assert.ok((await p.evaluate(() => window.__rpc.map(x => x[0]))).includes("yt_admin_reconcile"));
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await b.close();
});

test("quản trị YouTube: nút sao chép danh sách cần thêm, cảnh báo giới hạn 50, xuất CSV", async () => {
  const b = await chromium.launch(); const big = Object.assign({}, YT_REC, { yt_total: 52, missing: Array.from({ length: 4 }, (_, i) => ({ email: `m${i}@gmail.com`, plan: "sp1", expires_at: inDays(9) })), ok: Array.from({ length: 48 }, (_, i) => ({ email: `o${i}@gmail.com`, plan: "sp1" })) });
  const p = await ytAdmin(b, { rpc: { yt_admin_reconcile: big } });
  await p.addInitScript(() => { window.__clip = null; Object.defineProperty(navigator, "clipboard", { value: { writeText: t => { window.__clip = t; return Promise.resolve(); } }, configurable: true }); });
  await p.goto("http://site.test/admin.html#yt"); await p.waitForSelector("#ytCopy");
  assert.match(await p.locator(".ql-msg.is-err").first().innerText(), /vượt giới hạn/);
  await p.click("#ytCopy"); await p.waitForFunction(() => window.__clip);
  assert.equal(await p.evaluate(() => window.__clip), "m0@gmail.com\nm1@gmail.com\nm2@gmail.com\nm3@gmail.com");
  assert.match(await p.locator(".ql-msg.is-ok").innerText(), /Đã sao chép 4 email/);
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#ytCsv")]);
  assert.match(dl.suggestedFilename(), /^doi-chieu-youtube-.*\.csv$/);
  await b.close();
});

test("quản trị YouTube: thêm/sửa/xóa video kiểm tra link YouTube https; RPC chưa có thì báo 'Chưa chạy SQL v63'", async () => {
  const b = await chromium.launch(); const p = await ytAdmin(b); p.on("dialog", d => d.accept());
  await p.goto("http://site.test/admin.html#yt"); await p.waitForSelector("#ytForm");
  await p.fill('#ytForm [name=title_vi]', "Buổi mới"); await p.fill('#ytForm [name=youtube_url]', "https://evil.test/youtu.be/x"); await p.click("#ytForm button[type=submit]");
  assert.equal(await p.evaluate(() => window.__rpc.filter(x => x[0] === "yt_admin_save_video").length), 0);
  await p.fill('#ytForm [name=youtube_url]', "javascript:alert(1)"); await p.click("#ytForm button[type=submit]");
  assert.equal(await p.evaluate(() => window.__rpc.filter(x => x[0] === "yt_admin_save_video").length), 0);
  await p.fill('#ytForm [name=youtube_url]', "https://youtu.be/newvid"); await p.fill('#ytForm [name=session_date]', "2026-12-15"); await p.click("#ytForm button[type=submit]");
  await p.waitForFunction(() => window.__rpc.some(x => x[0] === "yt_admin_save_video"));
  const sv = await p.evaluate(() => window.__rpc.find(x => x[0] === "yt_admin_save_video")[1].p);
  assert.equal(sv.title_vi, "Buổi mới"); assert.equal(sv.youtube_url, "https://youtu.be/newvid"); assert.equal(sv.session_date, "2026-12-15"); assert.equal(sv.id, null); assert.equal(sv.active, true);
  await p.waitForSelector("[data-ytedit]"); await p.click("[data-ytedit]"); await p.waitForFunction(() => document.querySelector('#ytForm [name=id]').value === "7");
  await p.click("[data-ytdel]"); await p.waitForFunction(() => window.__rpc.some(x => x[0] === "yt_admin_delete_video" && x[1].p_id === 7));
  const m = await ytAdmin(b, { db: { rpcMissing: ["yt_admin_videos", "yt_admin_reconcile"] } });
  await m.goto("http://site.test/admin.html#yt"); await m.waitForSelector(".ql-msg.is-warn");
  assert.match(await m.locator(".ql-body").innerText(), /Chưa chạy SQL v63/);
  assert.equal(await m.locator("#ytGo").count(), 0);
  await b.close();
});

test("quản trị YouTube: điện thoại 390px không tràn ngang, CSV chặn công thức, nút khoá khi đang bận; thành viên ADMIN thấy ghi chú trung tính", async () => {
  const b = await chromium.launch();
  const rec = Object.assign({}, YT_REC, { extra_unknown: [{ email: "=cmd@x.co" }] });
  const p = await ytAdmin(b, { rpc: { yt_admin_reconcile: rec } }); await p.setViewportSize({ width: 390, height: 844 });
  await p.goto("http://site.test/admin.html#yt"); await p.waitForSelector(".yt-gs");
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "không tràn ngang");
  assert.equal(await p.evaluate(() => [...document.querySelectorAll(".yt-sec")].every(s => s.getBoundingClientRect().right <= document.querySelector(".ql-body").getBoundingClientRect().right + 1)), true);
  const [dl] = await Promise.all([p.waitForEvent("download"), p.click("#ytCsv")]);
  const csv = fs.readFileSync(await dl.path(), "utf8"); assert.match(csv, /"'=cmd@x\.co"/);
  await b.close();
  const b2 = await chromium.launch();
  const a = await mockPage(b2, { supreme: true, rpc: { yt_member_videos: { allowed: true, access: true, admin: true, videos: YT_VIDS.slice(0, 1) } } }, { lang: "vi" });
  await a.goto("http://site.test/learn.html"); await a.waitForSelector(".ln-yt-b");
  assert.match(await a.locator(".ln-yt-b").innerText(), /tư cách ADMIN/); assert.doesNotMatch(await a.locator(".ln-yt-b").innerText(), /Đã được cấp quyền xem/);
  await b2.close();
});

test("admin > Người dùng: phễu, lọc, tìm; chưa chạy SQL v64 thì báo rõ; khách vào web được ghi nhận", async () => {
  const b = await chromium.launch();
  const now = new Date().toISOString();
  const users = [
    { id: "a", email: "mua@x.com", name: "Người Mua", created_at: now, provider: "google", source: "facebook.com", cart: ["m6"], cart_first: now, paid: 1, paid_vnd: 888000, paid_usd: 0, unpaid: 0, docs: 2, docs_done: 1, doc_list: [{ id: "lai-kep", kind: "library", done: true }], quiz_passed: 0, last_seen: now, items_paid: ["m3"] },
    { id: "b", email: "bogio@x.com", created_at: now, provider: "email", cart: ["sp1"], cart_first: now, paid: 0, unpaid: 1, docs: 0, quiz_passed: 0, last_seen: now },
    { id: "c", email: "<img src=x onerror=window.__x=1>@x.com", created_at: now, cart: null, paid: 0, unpaid: 0, docs: 0, quiz_passed: 0 },
  ];
  const data = { days: 30, tracking_since: now, summary: { visitors: 9, signups: 3, with_cart: 2, cart_not_bought: 1, bought: 1, read: 1, users_total: 12 }, daily: [{ day: "2026-12-23", visitors: 9, signups: 3 }], sources: [{ source: "facebook.com", visitors: 4, signups: 1 }], users };
  const p = await mockPage(b, { supreme: true, rpc: { is_admin: true, track_admin: data } }, { lang: "vi" });
  await p.goto("http://site.test/admin.html#users"); await p.waitForSelector("#usList tbody tr");
  assert.equal(await p.locator("#usList tbody tr").count(), 3);
  assert.equal(await p.evaluate(() => window.__x), undefined);
  await p.selectOption("#usSeg", "cart"); assert.equal(await p.locator("#usList tbody tr").count(), 1);
  await p.selectOption("#usSeg", "all"); await p.fill("#usQ", "nguoi mua"); assert.equal(await p.locator("#usList tbody tr").count(), 1);
  await p.selectOption("#usDays", "7"); await p.waitForFunction(() => window.__rpc.some(r => r[0] === "track_admin" && r[1].p_days === 7));
  const q = await mockPage(b, { supreme: true, rpc: { is_admin: true }, rpcMissing: ["track_admin"] }, { lang: "vi" });
  await q.goto("http://site.test/admin.html#users"); await q.waitForSelector("text=schema-v64");
  const g = await mockPage(b, { guest: true }, { lang: "vi" });
  const sent = [];
  await g.route("**/rest/v1/rpc/track_*", r => { sent.push([r.request().url().split("/").pop(), r.request().postDataJSON()]); r.fulfill({ body: "null", contentType: "application/json" }); });
  await g.addInitScript(() => { window.__wcTrackTest = true; });
  await g.goto("http://site.test/library.html?utm_source=zalo#doc-lai-kep");
  await g.waitForFunction(() => !document.querySelector("#libReader, .lib-reader")?.hidden);
  await g.waitForTimeout(500);
  const v = sent.find(x => x[0] === "track_visit"), d = sent.find(x => x[0] === "track_doc");
  assert.equal(v[1].p_source, "zalo"); assert.match(v[1].p_vid, /^[a-f0-9]{24}$/);
  assert.equal(d[1].p_doc, "lai-kep"); assert.equal(d[1].p_vid, v[1].p_vid);
  await b.close();
});

test("theo dõi: bỏ vào giỏ thì gửi danh sách giỏ kèm phiên đăng nhập", async () => {
  const b = await chromium.launch();
  try {
    const p = await mockPage(b, cartDb(), { lang: "vi" });
    const sent = [];
    await p.route("**/rest/v1/rpc/track_*", r => { sent.push([r.request().url().split("/").pop(), r.request().postDataJSON(), r.request().headers().authorization]); r.fulfill({ body: "null", contentType: "application/json" }); });
    await p.addInitScript(() => { window.__wcTrackTest = true; localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", JSON.stringify({ access_token: "tk", user: { id: "u1" } })); });
    await p.goto("http://site.test/account.html");
    await p.waitForSelector("#mbCartB");
    await p.locator('[data-cart="prod:doc-a"]').click();
    await p.waitForTimeout(300);
    const c = sent.filter(x => x[0] === "track_cart").pop();
    assert.deepEqual(c[1].p_items, ["prod:doc-a"]); assert.equal(c[2], "Bearer tk");
    assert.equal(sent.find(x => x[0] === "track_visit")[2], "Bearer tk");
  } finally { await b.close(); }
});

test("Hồ sơ phân tích: thẻ có giá mốc và nút mở khóa bằng OKX khi cổng mở; cổng đóng hoặc bị từ chối thì không", async () => {
  const b = await chromium.launch();
  const doc = { id: "premium-ho-so-phan-tich", title_vi: "Hồ sơ phân tích", title_en: "Analysis files", price_vnd: 739000, price_usd: null, file_path: "premium-ho-so-phan-tich.json", category: "strategy", level: "beginner", pages: null, active: true };
  const my = { open: true, join_link: "https://okx.com/join/WISTONE", product_id: doc.id, self_claim: true, link: null };
  const open = m => acPage(b, acDb({ products: [doc], rpc: { academy_default_voucher: DEFV, okx_my: m } }), "account.html");
  let p = await open(my); await p.waitForSelector(".mb-okx-card");
  const card = p.locator("#doc-" + doc.id);
  assert.match(await card.locator(".mb-price").innerText(), /739/); assert.equal(await card.locator(".mb-okx-card a").getAttribute("href"), "#okx");
  await card.locator(".mb-okx-card a").click(); assert.equal(await p.locator("#okx").count(), 1);
  if (process.env.SHOT) await card.screenshot({ path: process.env.SHOT });
  for (const m of [Object.assign({}, my, { open: false }), Object.assign({}, my, { link: { status: "rejected", okx_uid: "1", attempts: 1 } })]) {
    p = await open(m); await p.waitForSelector("#doc-" + doc.id); assert.equal(await p.locator(".mb-okx-card").count(), 0);
  }
  await b.close();
});

test("Khu học: thấy giỏ chưa thanh toán đã thêm ở trang tài khoản, đổi được sáng/tối, nút thanh toán mở giỏ", async () => {
  const b = await chromium.launch();
  try {
    const p = await mockPage(b, cartDb(), { lang: "vi" });
    await p.addInitScript(() => localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", JSON.stringify({ access_token: "tk", user: { id: "u1" } })));
    await p.setViewportSize({ width: 1280, height: 850 });
    await p.goto("http://site.test/account.html");
    await p.waitForSelector("#mbCartB");
    await p.locator('[data-cart="prod:doc-a"]').click();
    await p.goto("http://site.test/learn.html");
    const fab = p.locator(".lc-fab");
    await fab.click();
    assert.equal(await p.locator(".lc-box li").count(), 1);
    assert.equal(await p.locator(".lc-go").getAttribute("href"), "account.html#cart");
    const theme = () => p.evaluate(() => document.documentElement.getAttribute("data-theme"));
    const before = await theme();
    await p.locator(".ln-sbth").click();
    await p.waitForFunction(t => document.documentElement.getAttribute("data-theme") !== t, before);
    await p.locator(".lc-go").click();
    await p.waitForSelector("#mbCartD:not([hidden]) .mb-cd-i");
  } finally { await b.close(); }
});
