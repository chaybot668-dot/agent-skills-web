/* Kiểm thử Smart Share. Chạy: node --test tests/share.test.mjs  (không cần mạng, không dùng tài khoản thật) */
import { test, after } from "node:test"; import assert from "node:assert/strict"; import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import url from "node:url";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json", ".webmanifest": "application/json" };
const DOC = "quy-tac-cot-loi";
const _launch = chromium.launch.bind(chromium), _bs = []; chromium.launch = async (...a) => { const b = await _launch(...a); _bs.push(b); return b; };
after(async () => { for (const b of _bs) await b.close().catch(() => { }); });
const CLIP = "window.__clip='';Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.__clip=t},readText:async()=>window.__clip}})";
async function page(b, o = {}) {
  const ctx = await b.newContext({ viewport: o.vp || { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  const p = await ctx.newPage(); p.events = [];
  await p.route("http://site.test/**", r => { const u = new URL(r.request().url()); let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith("/")) f += "index.html";
    if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: "" }); r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) }); });
  await p.route(/^https?:\/\/(?!site\.test)/, r => { const u = r.request().url(); if (/rpc\/growth_log/.test(u)) { p.events.push(JSON.parse(r.request().postData())); return r.fulfill({ status: 200, body: "null", contentType: "application/json" }); } r.abort(); });
  await p.addInitScript(s => { localStorage.setItem("lang", "vi"); localStorage.setItem("langSrc", "user"); for (const k in s) localStorage.setItem(k, s[k]); }, o.ls || {});
  await p.addInitScript(CLIP);
  if (o.init) await p.addInitScript(o.init);
  return p;
}
const openDoc = async p => { await p.goto("http://site.test/library.html?intro=1#doc-" + DOC); await p.waitForSelector(".wcs-cta"); };

test("CTA cuối bài + nút nhỏ có mặt, mở modal, không báo 'đã chia sẻ'", async () => {
  const b = await chromium.launch(); const p = await page(b); await openDoc(p);
  assert.match(await p.textContent(".wcs-cta h3"), /Kiến thức có giá trị hơn khi được chia sẻ\./);
  assert.match(await p.textContent(".wcs-cta"), /Chia sẻ bài viết/);
  assert.equal(await p.locator(".wcs-mini").count(), 1);
  await p.click(".wcs-cta-b"); await p.waitForSelector(".wcs-ov.is-on");
  assert.equal(await p.locator("[data-wcs-p]").count(), 6);
  const names = await p.$$eval(".wcs-pn", n => n.map(x => x.textContent));
  for (const n of ["Facebook", "Messenger", "Zalo", "Discord", "TikTok"]) assert.ok(names.includes(n), n);
  for (const id of ["zalo", "discord", "tiktok", "messenger", "copy"]) {
    await p.click(`[data-wcs-p=${id}]`); await p.waitForFunction(() => document.querySelector("[data-wcs-st]").textContent.length > 0);
    const st = await p.textContent("[data-wcs-st]"); assert.match(st, /Đã sao chép/); assert.doesNotMatch(st, /thành công|đã chia sẻ/i);
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), "http://site.test/s/" + DOC + ".html");
  }
  await b.close();
});

test("Facebook mở cửa sổ sharer đúng URL, thông báo chỉ nói đã mở cửa sổ", async () => {
  const b = await chromium.launch(); const p = await page(b, { init: "window.__w=[];window.open=(u)=>{__w.push(u);return {}}" }); await openDoc(p);
  await p.click(".wcs-cta-b"); await p.click("[data-wcs-p=facebook]");
  const w = await p.evaluate(() => window.__w); assert.equal(w.length, 1);
  assert.match(w[0], /^https:\/\/www\.facebook\.com\/sharer\/sharer\.php\?u=/);
  assert.match(await p.textContent("[data-wcs-st]"), /Đã mở cửa sổ Facebook/); assert.doesNotMatch(await p.textContent("[data-wcs-st]"), /thành công/i);
  await b.close();
});

test("Native Share: chỉ hiện khi có navigator.share; resolve không khẳng định ai nhận", async () => {
  const b = await chromium.launch(); let p = await page(b, { init: "delete navigator.share; Object.defineProperty(navigator,'share',{value:undefined,configurable:true})" }); await openDoc(p);
  await p.click(".wcs-cta-b"); assert.equal(await p.locator("[data-wcs-native]").count(), 0);
  p = await page(b, { init: "navigator.share=async d=>{window.__s=d}" }); await openDoc(p); await p.click(".wcs-cta-b"); await p.click("[data-wcs-native]");
  await p.waitForFunction(() => window.__s);
  assert.match((await p.evaluate(() => window.__s)).url, /\/s\/quy-tac-cot-loi\.html$/);
  assert.match(await p.textContent("[data-wcs-st]"), /Hệ thống đã nhận yêu cầu/);
  assert.ok(p.events.some(e => e.p_event === "native_share_resolved"));
  p = await page(b, { init: "navigator.share=async()=>{const e=new Error('x');e.name='AbortError';throw e}" }); await openDoc(p); await p.click(".wcs-cta-b"); await p.click("[data-wcs-native]");
  await p.waitForFunction(() => document.querySelector("[data-wcs-st]").textContent);
  assert.ok(!p.events.some(e => e.p_event === "native_share_resolved")); await b.close();
});

test("Bàn phím, focus, scroll lock; đóng xong trả focus và mở khóa cuộn", async () => {
  const b = await chromium.launch(); const p = await page(b); await openDoc(p);
  await p.focus(".wcs-cta-b"); await p.keyboard.press("Enter"); await p.waitForSelector(".wcs-ov.is-on");
  assert.ok(await p.evaluate(() => document.documentElement.classList.contains("wcs-lock")));
  for (let i = 0; i < 14; i++) await p.keyboard.press("Tab");
  assert.ok(await p.evaluate(() => !!document.activeElement.closest(".wcs-box")), "focus không được thoát khỏi hộp");
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  assert.ok(await p.evaluate(() => !document.documentElement.classList.contains("wcs-lock")));
  assert.ok(await p.evaluate(() => document.activeElement.classList.contains("wcs-cta-b")));
  assert.ok(await p.evaluate(() => !document.getElementById("libReader").hidden), "ESC không được đóng cả bài đọc");
  assert.equal(await p.evaluate(() => document.querySelector(".wcs-box").getAttribute("aria-modal")), "true"); await b.close();
});

test("Điện thoại: bottom sheet bám đáy, không tràn ngang", async () => {
  const b = await chromium.launch(); const p = await page(b, { vp: { width: 375, height: 700 } }); await openDoc(p);
  await p.click(".wcs-cta-b"); await p.waitForSelector(".wcs-ov.is-on"); await p.waitForTimeout(350);
  const r = await p.evaluate(() => { const x = document.querySelector(".wcs-box").getBoundingClientRect(); return { b: x.bottom, w: x.width, l: x.left, sw: document.documentElement.scrollWidth }; });
  assert.ok(Math.abs(r.b - 700) < 2, "bám đáy " + r.b); assert.ok(r.w <= 375 && r.l >= 0); assert.ok(r.sw <= 375); await b.close();
});

test("Trạng thái người dùng: khách / chờ duyệt / đối tác (không gắn mã nếu chưa chọn)", async () => {
  const b = await chromium.launch();
  let p = await page(b); await openDoc(p); await p.click(".wcs-cta-b");
  const t = await p.textContent("[data-wcs-aff-slot]");
  assert.match(t, /Chia sẻ giá trị\. Tạo thêm thu nhập\./); assert.match(t, /Trở thành đối tác/); assert.match(t, /Tìm hiểu chương trình đối tác/);
  assert.doesNotMatch(t, /\d\s?%/, "CTA không được nêu mức hoa hồng");
  p = await page(b, { ls: { wc_pt: "pending" } }); await openDoc(p); await p.click(".wcs-cta-b");
  assert.match(await p.textContent("[data-wcs-aff-slot]"), /đang chờ duyệt/);
  p = await page(b, { ls: { wc_pt: "approved", wc_pt_code: "ABCD12" } }); await openDoc(p); await p.click(".wcs-cta-b");
  assert.equal(await p.inputValue("[data-wcs-url]"), "http://site.test/s/" + DOC + ".html", "mặc định KHÔNG gắn mã");
  await p.check("[data-wcs-pt]"); assert.equal(await p.inputValue("[data-wcs-url]"), "http://site.test/s/" + DOC + ".html?ref=ABCD12");
  await p.uncheck("[data-wcs-pt]"); assert.equal(await p.inputValue("[data-wcs-url]"), "http://site.test/s/" + DOC + ".html");
  p = await page(b, { ls: { wc_pt: "none" }, init: "sessionStorage.setItem('wc_pt_pub',JSON.stringify({t:Date.now(),o:false}))" }); await openDoc(p); await p.click(".wcs-cta-b");
  assert.equal((await p.textContent("[data-wcs-aff-slot]")).trim(), "", "chương trình đóng: không mời đăng ký"); await b.close();
});

test("Sự kiện: phân biệt bấm CTA, mở hộp, chọn nền tảng, sao chép; không gửi nếu DNT", async () => {
  const b = await chromium.launch(); let p = await page(b); await openDoc(p); await p.click(".wcs-cta-b"); await p.click("[data-wcs-p=copy]");
  await p.waitForFunction(() => document.querySelector("[data-wcs-st]").textContent); await p.waitForTimeout(200);
  const ev = p.events.map(e => e.p_event);
  for (const e of ["share_cta_click", "share_modal_open", "share_platform_select", "share_link_copied"]) assert.ok(ev.includes(e), e);
  assert.ok(!ev.includes("share_intent"), "copy trực tiếp không phải share_intent"); assert.ok(p.events.every(e => /^[0-9a-f]{16}$/.test(e.p_sid)));
  p = await page(b, { init: "Object.defineProperty(navigator,'doNotTrack',{value:'1'})" }); await openDoc(p); await p.click(".wcs-cta-b"); await p.waitForTimeout(200);
  assert.equal(p.events.length, 0); await b.close();
});

test("Trang chia sẻ tĩnh: OG đủ, ảnh 1200x630, chuyển về bài, giữ ?ref hợp lệ", async () => {
  const b = await chromium.launch(); const p = await page(b);
  await p.goto("http://site.test/s/" + DOC + ".html?ref=ABCD12"); await p.waitForURL(/library\.html/);
  assert.equal(new URL(p.url()).search, "?ref=ABCD12"); assert.equal(new URL(p.url()).hash, "#doc-" + DOC);
  const html = fs.readFileSync(path.join(ROOT, "s", DOC + ".html"), "utf8");
  for (const k of ["og:title", "og:description", "og:image\"", "og:url", "twitter:card", "rel=\"canonical\"", "og:image:width\" content=\"1200\"", "og:image:height\" content=\"630\""]) assert.ok(html.includes(k), k);
  const dim = await p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }, "http://site.test/img/og/" + DOC + ".jpg"); assert.deepEqual(dim, [1200, 630]);
  const p2 = await page(b); await p2.goto("http://site.test/s/" + DOC + ".html?ref=<script>"); await p2.waitForURL(/library\.html/); assert.equal(new URL(p2.url()).search, "", "ref lạ bị bỏ");
  await b.close();
});

test("Mọi bài thư viện đều có trang chia sẻ vi + en và ảnh OG; không có nội dung trả phí", async () => {
  const b = await chromium.launch(); const p = await page(b); await p.goto("http://site.test/library.html?intro=1");
  const ids = await p.evaluate(() => WC_LIB_DOCS.map(d => d.id)); assert.ok(ids.length >= 40);
  for (const id of ids) for (const f of ["s/" + id + ".html", "s/en/" + id + ".html", "img/og/" + id + ".jpg"]) assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  const pages = fs.readdirSync(path.join(ROOT, "s")).filter(f => f.endsWith(".html")); assert.equal(pages.length, ids.length);
  assert.ok(!fs.readdirSync(path.join(ROOT, "s")).some(f => /premium|^pf-/i.test(f))); await b.close();
});

test("Admin > Tăng trưởng: hiện số liệu ẩn danh, nhắc rõ đây không phải số người nhận; chưa chạy v55 thì báo cách bật", async () => {
  const b = await chromium.launch(); const MOCK = fs.readFileSync(path.join(ROOT, "tests/mock-supabase.js"));
  const mk = async rpc => { const p = await page(b); await p.route("http://site.test/vendor/supabase.js", r => r.fulfill({ body: MOCK, contentType: "text/javascript" }));
    await p.addInitScript(d => { window.__db = d; localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", JSON.stringify({ access_token: "a", refresh_token: "r" })); }, rpc); return p; };
  let p = await mk({ rpc: { is_admin: true, growth_admin_summary: { by_event: { share_cta_view: 120, share_cta_click: 30, share_modal_open: 28, share_link_copied: 11 }, by_platform: [{ platform: "zalo", event: "share_link_copied", n: 7 }, { platform: "facebook", event: "share_intent", n: 4 }], top_docs: [{ doc: "quy-tac-cot-loi", n: 9 }] } } });
  await p.goto("http://site.test/admin.html#growth"); await p.waitForSelector("#grDays");
  const t = await p.innerText("main, body"); assert.match(t, /Lượt bấm nút chia sẻ/); assert.match(t, /KHÔNG phải số người đã nhận/); assert.match(t, /Zalo/); assert.match(t, /quy-tac-cot-loi/);
  p = await mk({ rpc: { is_admin: true }, rpcMissing: ["growth_admin_summary"] }); await p.goto("http://site.test/admin.html#growth"); await p.waitForFunction(() => /schema-v55/.test(document.body.innerText), null, { timeout: 8000 }); await b.close();
});

test("Đối tác: liên kết theo bài dùng mã của đối tác, chỉ bài công khai, đủ vi/en", async () => {
  const b = await chromium.launch(); const MOCK = fs.readFileSync(path.join(ROOT, "tests/mock-supabase.js"));
  const p = await page(b); await p.route("http://site.test/vendor/supabase.js", r => r.fulfill({ body: MOCK, contentType: "text/javascript" }));
  const me = { status: "approved", code: "MAUTEST1", full_name: "Đối Tác Thử", tier: 0, pct: 10, orders: 0, clicks: 0, signups: 0, holding: 0, approved: 0, paid_net: 0, paid_gross: 0, recent: [], payouts: [], bank_ok: false };
  await p.addInitScript(d => { window.__db = d; localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", JSON.stringify({ access_token: "a", refresh_token: "r" })); }, { rpc: { partner_me: me } });
  await p.goto("http://site.test/partner.html"); await p.waitForSelector("[data-pt-docs]");
  await p.click("[data-pt-docs] summary"); await p.waitForSelector("[data-pt-docl] button");
  const urls = await p.$$eval("[data-pt-docl] button", bs => bs.map(x => x.dataset.copy));
  assert.ok(urls.length >= 40); assert.ok(urls.every(u => /^https:\/\/wistonecapital\.com\/s\/[a-z0-9-]+\.html\?ref=MAUTEST1$/.test(u)), urls[0]);
  await p.fill("[data-pt-docq]", "quy tắc"); assert.ok((await p.locator("[data-pt-docl] button").count()) < urls.length);
  assert.match(await p.innerText("[data-pt-docs]"), /không mở khóa nội dung trả phí/);
  await p.click("[data-pt-docl] button"); assert.equal(await p.evaluate(() => window.__clip), (await p.$$eval("[data-pt-docl] button", bs => bs[0].dataset.copy)));
  await b.close();
});

test("Lượt vào từ link giới thiệu: ghi một lần mỗi phiên, không ghi mã sai, không ghi khi DNT", async () => {
  const b = await chromium.launch(); let p = await page(b);
  await p.goto("http://site.test/library.html?intro=1&ref=abcd12#doc-" + DOC); await p.waitForTimeout(600);
  let v = p.events.filter(e => e.p_event === "referral_visit"); assert.equal(v.length, 1); assert.equal(v[0].p_ref, "ABCD12"); assert.equal(v[0].p_doc, DOC); assert.match(v[0].p_sid, /^[0-9a-f]{16}$/);
  await p.reload(); await p.waitForTimeout(500); assert.equal(p.events.filter(e => e.p_event === "referral_visit").length, 1, "tải lại cùng phiên không đếm thêm");
  p = await page(b); await p.goto("http://site.test/library.html?intro=1&ref=%3Cx%3E"); await p.waitForTimeout(500); assert.equal(p.events.filter(e => e.p_event === "referral_visit").length, 0);
  p = await page(b, { init: "Object.defineProperty(navigator,'doNotTrack',{value:'1'})" }); await p.goto("http://site.test/library.html?intro=1&ref=ABCD12"); await p.waitForTimeout(500); assert.equal(p.events.filter(e => e.p_event === "referral_visit").length, 0);
  await b.close();
});

test("Rà soát hoa hồng: điểm rủi ro chỉ để sắp xếp/hiển thị, dòng rủi ro cao lên đầu, không tự đổi trạng thái", async () => {
  const b = await chromium.launch(); const MOCK = fs.readFileSync(path.join(ROOT, "tests/mock-supabase.js")); const U = "11111111-1111-1111-1111-111111111111", now = new Date().toISOString();
  const base = { partner_id: U, code: "DOITAC1", full_name: "Đối Tác", order_code: 1, item: "m3", buyer_hint: "a***@y.com", currency: "VND", order_amount: 1000000, base_vnd: 1000000, rate_pct: 10, amount_vnd: 100000, source: "code", status: "review", created_at: now, order_status: "PAID", order_amount_now: 1000000, gateway_ref: "g" };
  const coms = [{ ...base, id: 1, order_id: 1, order_code: 111, flags: [] }, { ...base, id: 2, order_id: 2, order_code: 222, flags: ["no_gateway_ref", "similar_email"], gateway_ref: null }, { ...base, id: 3, order_id: 3, order_code: 333, flags: ["repeat_buyer"] }];
  const p = await page(b); await p.route("http://site.test/vendor/supabase.js", r => r.fulfill({ body: MOCK, contentType: "text/javascript" }));
  await p.addInitScript(d => { window.__db = d; localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", JSON.stringify({ access_token: "a", refresh_token: "r" })); },
    { rpc: { is_admin: true, partner_admin_data: { settings: { hold_days: 7, attribution_days: 36500, min_payout: 500000, tax_threshold: 2000000, tax_rate: 10, open: true, tiers: [{ min: 0, pct: 10 }] }, partners: [], commissions: coms, payouts: [] } } });
  await p.goto("http://site.test/admin.html#partners"); await p.waitForSelector(".ql-risk-high");
  const rows = await p.$$eval("table.ql-t tbody tr", r => r.map(x => x.innerText));
  assert.match(rows[0], /222/); assert.match(rows[0], /Rủi ro cao · 70/); assert.match(rows[1] + rows[2], /Rủi ro thấp · 0/);
  assert.equal((await p.$$eval(".ql-risk-mid", e => e.length)), 0, "khách mua lại không tính điểm");
  assert.equal(await p.evaluate(() => (window.__rpc || []).filter(r => /admin_review|admin_pay|admin_set/.test(r[0])).length), 0, "không tự gọi duyệt/chi/khóa"); await b.close();
});

test("Facebook: cửa sổ thật mở ra (không giả lập window.open) và giao diện không báo bị chặn", async () => {
  const b = await chromium.launch(); const p = await page(b); await openDoc(p);
  await p.click(".wcs-cta-b"); const [pop] = await Promise.all([p.context().waitForEvent("page", { timeout: 8000 }), p.click("[data-wcs-p=facebook]")]);
  assert.match(pop.url() + (await pop.evaluate(() => location.href).catch(() => "")), /facebook\.com\/sharer\/sharer\.php\?u=http/);
  assert.match(await p.textContent("[data-wcs-st]"), /Đã mở cửa sổ Facebook/); assert.doesNotMatch(await p.textContent("[data-wcs-st]"), /chặn/);
  await b.close();
});

test("Trang chia sẻ tĩnh có CSP chặt, không script nội tuyến", async () => {
  for (const f of fs.readdirSync(path.join(ROOT, "s")).filter(f => f.endsWith(".html"))) { const h = fs.readFileSync(path.join(ROOT, "s", f), "utf8");
    assert.match(h, /Content-Security-Policy" content="default-src 'none'; script-src 'self'/, f); assert.doesNotMatch(h, /<script>/, f); }
});

test("Admin: cảnh báo hoa hồng đã chi/vào phiếu chi nhưng đơn đã hoàn; không tự trừ tiền, không gọi lệnh chi/hủy", async () => {
  const b = await chromium.launch(); const MOCK = fs.readFileSync(path.join(ROOT, "tests/mock-supabase.js")); const U = "11111111-1111-1111-1111-111111111111", now = new Date().toISOString();
  const base = { partner_id: U, code: "DOITAC1", full_name: "Đối Tác", item: "m3", buyer_hint: "a***@y.com", currency: "VND", order_amount: 1000000, base_vnd: 1000000, rate_pct: 10, amount_vnd: 100000, source: "code", created_at: now, order_amount_now: 1000000, gateway_ref: "g" };
  const coms = [{ ...base, id: 1, order_id: 1, order_code: 111, status: "paid", payout_id: 5, order_status: "REFUNDED" }, { ...base, id: 2, order_id: 2, order_code: 222, status: "approved", payout_id: 6, order_status: "CANCELLED" },
    { ...base, id: 3, order_id: 3, order_code: 333, status: "paid", payout_id: 5, order_status: "PAID" }, { ...base, id: 4, order_id: 4, order_code: 444, status: "void", payout_id: null, order_status: "REFUNDED" }];
  const p = await page(b); await p.route("http://site.test/vendor/supabase.js", r => r.fulfill({ body: MOCK, contentType: "text/javascript" }));
  await p.addInitScript(d => { window.__db = d; localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", JSON.stringify({ access_token: "a", refresh_token: "r" })); },
    { rpc: { is_admin: true, partner_admin_data: { settings: { hold_days: 7, attribution_days: 36500, min_payout: 500000, tax_threshold: 2000000, tax_rate: 10, open: true, tiers: [{ min: 0, pct: 10 }] }, partners: [], commissions: coms, payouts: [] } } });
  await p.goto("http://site.test/admin.html#partners"); await p.waitForSelector(".ql-claw");
  const t = await p.innerText(".ql-claw"); assert.match(t, /2 khoản hoa hồng/); assert.match(t, /#111/); assert.match(t, /#222/); assert.doesNotMatch(t, /#333|#444/); assert.match(t, /KHÔNG tự trừ tiền/);
  assert.equal(await p.evaluate(() => (window.__rpc || []).filter(r => /admin_(pay|cancel|review|set|build)/.test(r[0])).length), 0); await b.close();
});

test("Admin: ô 'Trần hoa hồng mỗi khách' chỉ hiện khi đã chạy SQL v58 (cột có trong cài đặt), để trống = không trần", async () => {
  const b = await chromium.launch(); const MOCK = fs.readFileSync(path.join(ROOT, "tests/mock-supabase.js"));
  for (const withCap of [false, true]) {
    const st = { hold_days: 7, attribution_days: 36500, min_payout: 500000, tax_threshold: 2000000, tax_rate: 10, open: true, tiers: [{ min: 0, pct: 10 }] }; if (withCap) st.cap_per_buyer_vnd = null;
    const p = await page(b); await p.route("http://site.test/vendor/supabase.js", r => r.fulfill({ body: MOCK, contentType: "text/javascript" }));
    await p.addInitScript(d => { window.__db = d; localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", JSON.stringify({ access_token: "a", refresh_token: "r" })); },
      { rpc: { is_admin: true, partner_admin_data: { settings: st, partners: [], commissions: [], payouts: [] } } });
    await p.goto("http://site.test/admin.html#partners"); await p.click("[data-pview=settings]"); await p.waitForSelector("#psA");
    assert.equal(await p.locator("#psCap").count(), withCap ? 1 : 0); if (withCap) assert.equal(await p.inputValue("#psCap"), ""); await p.close();
  }
  await b.close();
});

test("Admin: chọn nhanh gồm dòng chỉ có cờ khách-mua-lại/sáng-lập, bỏ dòng cờ nguy cơ; tab Tăng trưởng có phễu đối tác", async () => {
  const b = await chromium.launch(); const MOCK = fs.readFileSync(path.join(ROOT, "tests/mock-supabase.js")); const U = "11111111-1111-1111-1111-111111111111", now = new Date().toISOString();
  const base = { partner_id: U, code: "DOITAC1", full_name: "Đối Tác", item: "m3", buyer_hint: "a***@y.com", currency: "VND", order_amount: 1000000, base_vnd: 1000000, rate_pct: 10, amount_vnd: 100000, source: "code", status: "review", created_at: now, order_status: "PAID", order_amount_now: 1000000, gateway_ref: "g" };
  const coms = [{ ...base, id: 1, order_id: 1, order_code: 111, flags: [] }, { ...base, id: 2, order_id: 2, order_code: 222, flags: ["repeat_buyer", "founder"] }, { ...base, id: 3, order_id: 3, order_code: 333, flags: ["similar_email"] }];
  const partners = [{ user_id: U, code: "DOITAC1", full_name: "Đối Tác", email: "p@x.com", status: "approved", clicks: 40, signups: 7, orders: 3, unpaid: 0 }];
  const p = await page(b); await p.route("http://site.test/vendor/supabase.js", r => r.fulfill({ body: MOCK, contentType: "text/javascript" }));
  await p.addInitScript(d => { window.__db = d; localStorage.setItem("sb-qgmobyxanpfoclgpfwvm-auth-token", JSON.stringify({ access_token: "a", refresh_token: "r" })); },
    { rpc: { is_admin: true, growth_admin_summary: { by_event: { share_cta_click: 5 }, by_platform: [], top_docs: [] }, partner_admin_data: { settings: { hold_days: 14, attribution_days: 36500, min_payout: 500000, tax_threshold: 2000000, tax_rate: 10, open: true, tiers: [{ min: 0, pct: 10 }] }, partners, commissions: coms, payouts: [] } } });
  await p.goto("http://site.test/admin.html#partners"); await p.waitForSelector("[data-pall]"); await p.click("[data-pall]");
  assert.equal(await p.$$eval("[data-pck]:checked", e => e.map(x => x.dataset.pck).sort().join(",")), "1,2");
  await p.goto("http://site.test/admin.html#growth"); await p.waitForFunction(() => /Phễu từ link đối tác/.test(document.body.innerText), null, { timeout: 8000 });
  const t = await p.innerText("body"); assert.match(t, /40/); assert.match(t, /Khách đăng ký/); await b.close();
});

test("dải logo trang chủ có khung chuyển động", async () => {
  const { readFile } = await import("node:fs/promises");
  const css = await readFile(new URL("../fin.css", import.meta.url), "utf8");
  assert.match(css, /\.eco-row\{[^}]*animation:eco /);
  assert.match(css, /@keyframes eco\{/);
});
