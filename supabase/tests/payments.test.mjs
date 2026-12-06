// Chạy: node --experimental-strip-types supabase/tests/payments.test.mjs
import assert from "node:assert/strict";
import * as cp from "../functions/create-payment/index.ts";
import * as wh from "../functions/payos-webhook/index.ts";

const offer = { promo_end: "2026-12-31", promo_cap: 100, price_m3_sale: 268000, price_m3_list: 668000, price_m6_sale: 449000, price_m6_list: 549000, price_y1_sale: 368000, price_y1_list: 1268000 };
const T = (iso) => new Date(iso).getTime();
// --- giá do máy chủ quyết định ---
assert.equal(cp.planAmount("y1", offer, 37, T("2026-12-20T10:00:00+07:00")), 368000, "đang ưu đãi");
assert.equal(cp.planAmount("y1", offer, 100, T("2026-12-20T10:00:00+07:00")), 1268000, "hết suất -> giá niêm yết");
assert.equal(cp.planAmount("y1", offer, 99, T("2026-12-20T10:00:00+07:00")), 368000, "còn đúng 1 suất");
assert.equal(cp.planAmount("m3", offer, 0, T("2027-01-01T00:00:01+07:00")), 668000, "quá hạn -> giá niêm yết");
assert.equal(cp.planAmount("m3", offer, 0, T("2026-12-31T23:59:00+07:00")), 268000, "phút cuối ngày vẫn còn ưu đãi");
assert.equal(cp.planAmount("y1", { ...offer, promo_end: null }, 0), 368000, "chưa đặt hạn khuyến mãi -> giá bán hiện hành (khớp giao diện)");
assert.equal(cp.planAmount("m3", { ...offer, promo_end: null, promo_cap: null }, 99999), 268000, "không hạn, không suất -> giá bán hiện hành");
assert.equal(cp.planAmount("y1", { ...offer, promo_end: "2026-01-01" }, 0, T("2026-06-01T00:00:00+07:00")), 1268000, "có hạn đã qua -> giá niêm yết");
assert.equal(cp.planAmount("y1", { ...offer, promo_cap: null }, 5000, T("2026-12-20T00:00:00+07:00")), 368000, "không giới hạn suất");
assert.throws(() => cp.planAmount("zzz", offer, 0));
// gói 6 tháng (VND)
assert.equal(cp.planAmount("m6", offer, 10, T("2026-12-20T10:00:00+07:00")), 449000, "6 tháng đang ưu đãi");
assert.equal(cp.planAmount("m6", offer, 100, T("2026-12-20T10:00:00+07:00")), 549000, "6 tháng hết suất -> niêm yết");
assert.equal(cp.planAmount("m6", { ...offer, promo_end: null }, 0), 449000, "6 tháng không hạn -> giá bán");
assert.throws(() => cp.planAmount("m6", { ...offer, price_m6_sale: undefined, price_m6_list: undefined }, 0), /not configured/, "chưa chạy v14 -> không bán 6 tháng với giá lạ");
assert.equal(cp.PLAN_DAYS.m6, 183); assert.equal(wh.PLAN_DAYS.m6, 183, "webhook cấp đúng 183 ngày cho gói 6 tháng");
// --- mã đơn: số nguyên an toàn, khác nhau ---
const codes = new Set(); const t0 = Date.now(); for (let i = 0; i < 2000; i++) codes.add(cp.newOrderCode(t0 + i, Math.random()));
for (const c of codes) { assert.ok(Number.isSafeInteger(c)); }
assert.equal(codes.size, 2000, "mỗi mili giây một mã khác nhau");
// --- chuỗi chữ ký tạo link đúng định dạng tài liệu ---
assert.equal(cp.requestSigString({ amount: 3000, cancelUrl: "https://a/c", description: "WS123", orderCode: 123, returnUrl: "https://a/r" }),
  "amount=3000&cancelUrl=https://a/c&description=WS123&orderCode=123&returnUrl=https://a/r");
// --- chữ ký webhook: sắp xếp khóa, null thành rỗng, HMAC-SHA256 hex ---
const data = { orderCode: 123, amount: 3000, description: "VQRIO123", accountNumber: "12345678", reference: "TF230204212323", transactionDateTime: "2023-02-04 18:25:00", currency: "VND", paymentLinkId: "124c33293c934a85be5b7f8761a27a07", code: "00", desc: "Thành công", counterAccountBankId: "", counterAccountBankName: "", counterAccountName: null, counterAccountNumber: null, virtualAccountName: "", virtualAccountNumber: "VQRIO123" };
const s = wh.dataSigString(data);
assert.ok(s.startsWith("accountNumber=12345678&amount=3000&code=00&"), s.slice(0, 60));
assert.ok(s.includes("counterAccountName=&counterAccountNumber=&"), "null thành chuỗi rỗng");
const KEY = "1a54716c8f0efb2744fb28b6e38b25da7f67a925d98bc1c18bd8faaecadd7675";
const sig = await wh.hmacHex(KEY, s);
assert.match(sig, /^[0-9a-f]{64}$/);
assert.equal(await wh.verifyWebhook({ code: "00", desc: "success", success: true, data, signature: sig }, KEY), true, "chữ ký đúng");
assert.equal(await wh.verifyWebhook({ data, signature: sig }, "khoa-sai"), false, "sai khóa");
assert.equal(await wh.verifyWebhook({ data: { ...data, amount: 1 }, signature: sig }, KEY), false, "bị sửa số tiền");
assert.equal(await wh.verifyWebhook({ data, signature: sig.toUpperCase() }, KEY), true, "không phân biệt hoa thường");
assert.equal(await wh.verifyWebhook({ data }, KEY), false, "thiếu chữ ký");
assert.equal(await wh.verifyWebhook(null, KEY), false);
assert.equal(wh.safeEqual("abc", "abd"), false);
// --- tính ngày hết hạn ---
const now = T("2026-12-01T00:00:00Z");
assert.equal(wh.newExpiry(null, 365, now), new Date(now + 365 * 864e5).toISOString(), "mới");
assert.equal(wh.newExpiry("2026-11-01T00:00:00Z", 90, now), new Date(now + 90 * 864e5).toISOString(), "đã hết hạn -> tính từ bây giờ");
assert.equal(wh.newExpiry("2027-03-01T00:00:00Z", 90, now), new Date(T("2027-03-01T00:00:00Z") + 90 * 864e5).toISOString(), "còn hạn -> cộng dồn");

// --- Supreme Lounge: mở quyền 'plan-forum', hạng cao nhất được giữ, gia hạn cộng dồn ---
function fake(init = {}) {
  const db = { entitlements: [], supreme_members: [], ...init };
  return { db, from(t) { const st = { f: [] }; const q = {
    select() { return q; }, eq(k, v) { st.f.push([k, v]); return q; },
    maybeSingle() { return Promise.resolve({ data: db[t].find(r => st.f.every(([k, v]) => r[k] === v)) ?? null, error: null }); },
    upsert(p, o) { const ks = o.onConflict.split(","); const ex = db[t].find(r => ks.every(k => r[k] === p[k])); if (ex) Object.assign(ex, p); else db[t].push({ ...p }); return Promise.resolve({ error: null }); },
  }; return q; } };
}
{ const f = fake(); assert.equal(await wh.grantForOrder(f, { user_id: "u", item: "sp1" }), null);
  const e = f.db.entitlements[0]; assert.equal(e.product_id, "plan-forum"); const d = (new Date(e.expires_at) - Date.now()) / 864e5; assert.ok(d > 364.9 && d < 365.1, "1 năm = 365 ngày");
  assert.equal(f.db.supreme_members[0].plan, "sp1");
  assert.equal(await wh.grantForOrder(f, { user_id: "u", item: "sp3" }), null);
  const d2 = (new Date(f.db.entitlements[0].expires_at) - Date.now()) / 864e5; assert.ok(d2 > 1459 && d2 < 1461, "cộng dồn 365 + 1095 ngày: " + d2);
  assert.equal(f.db.supreme_members[0].plan, "sp3", "lên hạng 3 năm");
  await wh.grantForOrder(f, { user_id: "u", item: "sp1" }); assert.equal(f.db.supreme_members[0].plan, "sp3", "mua gói thấp hơn không hạ hạng");
  assert.equal(f.db.entitlements.length, 1, "không tạo quyền thư viện"); assert.ok(!f.db.entitlements.some(e => e.product_id === "plan-all")); }
{ const f = fake({ entitlements: [{ user_id: "u", product_id: "plan-forum", expires_at: null }], supreme_members: [{ user_id: "u", plan: "spl" }] });
  await wh.grantForOrder(f, { user_id: "u", item: "sp1" }); assert.equal(f.db.entitlements[0].expires_at, null, "đã trọn đời thì vẫn trọn đời"); assert.equal(f.db.supreme_members[0].plan, "spl"); }
{ const f = fake(); await wh.grantForOrder(f, { user_id: "u", item: "m6" }); assert.equal(f.db.entitlements[0].product_id, "plan-all", "gói thư viện vẫn như cũ"); }
{ const f = fake(); assert.ok(await wh.grantForOrder(f, { user_id: "u", item: "zzz" }), "mặt hàng lạ bị từ chối"); }
{ const f = fake(); assert.ok(!(await wh.grantForOrder(f, { user_id: "u", item: "spl" }))); assert.equal(f.db.entitlements[0].expires_at, null, "mua trọn đời: không hạn"); assert.equal(f.db.supreme_members[0].plan, "spl"); }
console.log("TẤT CẢ KIỂM THỬ ĐẠT");
