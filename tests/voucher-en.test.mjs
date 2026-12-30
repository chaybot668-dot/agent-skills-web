/* v65: mã giảm giá cho khách tiếng Anh (quà chào mừng USD, mã chung WISTONE38). Dùng Supabase giả. */
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import path from "node:path"; import url from "node:url"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), ".."), MOCK = fs.readFileSync(path.join(ROOT, "tests/mock-supabase.js"));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp" };
async function open(b, db, file, lang) {
  const p = await b.newPage(); p.setDefaultTimeout(20000); const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.route(/.*/, r => { const u = new URL(r.request().url()); if (u.host !== "site.test") { if (/rpc\/welcome_offer/.test(u.href)) return r.fulfill({ json: db.offerPublic }); return r.abort(); }
    if (u.pathname === "/vendor/supabase.js") return r.fulfill({ body: MOCK, contentType: "text/javascript" });
    const f = path.join(ROOT, u.pathname); return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || "application/octet-stream" }) : r.fulfill({ status: 404, body: "" }); });
  await p.addInitScript(([d, l]) => { window.__db = d; localStorage.setItem("lang", l); localStorage.setItem("langSrc", "user"); }, [db, lang]);
  await p.goto("http://site.test/" + file + "?intro=1"); return { p, errs };
}
test("khách quốc tế chưa đăng nhập: chỉ mời quà từ $38; mức $4 (tương đương 100k) đã bỏ", async () => {
  const b = await chromium.launch(), offer = { open: true, amount: 100000, min_amount: 500000, valid_hours: 72, usd_amount: 4, usd_min: 19 };
  const a = await open(b, { guest: true, offerPublic: offer }, "supreme.html", "en"); await a.p.waitForTimeout(10000);
  assert.equal(await a.p.locator(".wlm-guest").count(), 0);
  const { p, errs } = await open(b, { guest: true, offerPublic: { ...offer, amount: 1000000, min_amount: 10000000, usd_amount: 38, usd_min: 385 } }, "supreme.html", "en");
  await p.waitForSelector(".wlm-guest"); assert.match(await p.textContent(".wlm-guest"), /\$38/); assert.deepEqual(errs, []); await b.close();
});
test("chưa chạy v65: khách tiếng Anh không thấy lời mời", async () => {
  const b = await chromium.launch(); const { p } = await open(b, { guest: true, offerPublic: { open: true, amount: 100000, min_amount: 500000, valid_hours: 72 } }, "supreme.html", "en");
  await p.waitForTimeout(10000); assert.equal(await p.locator(".wlm-guest").count(), 0); await b.close();
});
const SO = [{ id: 1, usd_sp1: 888, usd_sp3: 1268, usd_spl: 3568, rate: 26000, open: true }];
const q = (base) => ({ amount: base, total: base - 38, discount: 38, valid: true });
test("Supreme tiếng Anh: mã WISTONE38 giảm giá nút PayPal, giá VND giữ nguyên, không cho trả VND kèm mã USD", async () => {
  const b = await chromium.launch();
  const { p, errs } = await open(b, { supreme: false, rpc: { my_supreme: null }, supreme_offer: SO, offer: [{ id: 1, paypal_on: true }], ppQuotes: { "sp1|WISTONE38": q(888), "sp3|WISTONE38": q(1268), "spl|WISTONE38": q(3568) } }, "forum.html", "en");
  await p.waitForSelector("#spVc"); await p.fill("#spVc", "wistone38"); await p.click("[data-vf] button");
  await p.waitForSelector(".sp-vchip");
  assert.match(await p.textContent('[data-pp="sp1"]'), /\$850/);
  assert.match(await p.textContent('[data-id="sp1"] .sp-price'), /23[.,]088[.,]000/);
  await p.check("[data-ack]"); await p.click('[data-buy="sp1"]');
  assert.match(await p.textContent(".sp-err"), /PayPal button only/);
  assert.equal(await p.evaluate(() => (window.__fn || []).filter(x => x[0] === "create-payment" && x[1].item).length), 0);
  assert.deepEqual(errs, []); await b.close();
});
