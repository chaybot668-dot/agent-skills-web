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
assert.deepEqual(cp.PLAN_DAYS, { m3: 183, m6: 1095, y1: null }, "6 tháng, 3 năm, trọn đời"); assert.deepEqual(wh.PLAN_DAYS, cp.PLAN_DAYS, "webhook cấp đúng thời hạn như lúc tạo đơn");
{ const now = Date.parse("2026-12-20T00:00:00Z");
  assert.equal(wh.planExpiry(null, "m3", now), new Date(now + 183 * 864e5).toISOString(), "Bạc: 183 ngày");
  assert.equal(wh.planExpiry({ expires_at: new Date(now + 10 * 864e5).toISOString() }, "m6", now), new Date(now + (10 + 1095) * 864e5).toISOString(), "Vàng: cộng dồn 3 năm");
  assert.equal(wh.planExpiry({ expires_at: new Date(now + 10 * 864e5).toISOString() }, "y1", now), null, "Kim cương: trọn đời (không hết hạn)");
  assert.equal(wh.planExpiry({ expires_at: null }, "m3", now), null, "đã trọn đời thì không bao giờ bị hạ xuống có hạn");
  // bù trừ Supreme: đơn cũ (trước mốc 14/12/2026) tính theo thời hạn cũ, đơn y1 mới (trọn đời) không có gì để quy đổi
  const exp = new Date(Date.parse("2027-03-20T00:00:00Z")).toISOString(), n2 = Date.parse("2026-12-20T00:00:00Z");
  const old = cp.academyCredit([{ item: "y1", amount: 365000, paid_at: "2026-06-20T00:00:00Z" }], exp, n2, 26000);
  assert.ok(old.amount > 0 && old.days > 0, "đơn y1 cũ (12 tháng) vẫn được quy đổi");
  const fresh = cp.academyCredit([{ item: "y1", amount: 2668000, paid_at: "2026-12-15T00:00:00Z" }], exp, n2, 26000);
  assert.equal(fresh.amount, 0, "y1 mới là trọn đời: không quy đổi");
}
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
  const ac = f.db.entitlements.find(e => e.product_id === "plan-all"); const da = (new Date(ac.expires_at) - Date.now()) / 864e5;
  assert.ok(da > 1824 && da < 1826, "tặng Academy cộng dồn 365 + 1095 + 365 ngày: " + da); }
{ const f = fake({ entitlements: [{ user_id: "u", product_id: "plan-forum", expires_at: null }], supreme_members: [{ user_id: "u", plan: "spl" }] });
  await wh.grantForOrder(f, { user_id: "u", item: "sp1" }); assert.equal(f.db.entitlements[0].expires_at, null, "đã trọn đời thì vẫn trọn đời"); assert.equal(f.db.supreme_members[0].plan, "spl"); }
// --- Supreme tặng Academy tương ứng ---
{ const f = fake(); await wh.grantForOrder(f, { user_id: "u", item: "spl" }); assert.equal(f.db.entitlements.find(e => e.product_id === "plan-all").expires_at, null, "Supreme trọn đời -> Academy trọn đời"); }
{ const f = fake(); await wh.grantForOrder(f, { user_id: "u", item: "sp3" }); const d = (new Date(f.db.entitlements.find(e => e.product_id === "plan-all").expires_at) - Date.now()) / 864e5; assert.ok(d > 1094.9 && d < 1095.1, "Supreme 3 năm -> Academy 3 năm"); }
{ const f = fake({ entitlements: [{ user_id: "u", product_id: "plan-all", expires_at: null }] }); await wh.grantForOrder(f, { user_id: "u", item: "sp1" }); assert.equal(f.db.entitlements.find(e => e.product_id === "plan-all").expires_at, null, "Academy trọn đời giữ nguyên"); }
{ const now = Date.now(), exp = new Date(now + 200 * 864e5).toISOString();
  // Đã quy 200 ngày Academy ra tiền: không cộng lại, chỉ còn quà 365 ngày tính từ bây giờ
  let d = (new Date(wh.giftAcademyExpiry({ expires_at: exp }, "sp1", 200, now)) - now) / 864e5; assert.ok(Math.abs(d - 365) < 1e-6, "bù trừ: không hưởng hai lần " + d);
  // Chỉ 150 ngày đến từ đơn trả tiền, 50 ngày được tặng: 50 ngày đó được giữ
  d = (new Date(wh.giftAcademyExpiry({ expires_at: exp }, "sp1", 150, now)) - now) / 864e5; assert.ok(Math.abs(d - 415) < 1e-6, "giữ phần không quy đổi " + d);
  // Không bù trừ: cộng dồn
  d = (new Date(wh.giftAcademyExpiry({ expires_at: exp }, "sp3", 0, now)) - now) / 864e5; assert.ok(Math.abs(d - 1295) < 1e-6, "không bù trừ thì cộng dồn " + d);
  assert.equal(wh.giftAcademyExpiry({ expires_at: exp }, "spl", 200, now), null); }
// --- bù trừ Academy theo ngày, trên số tiền THỰC TRẢ ---
{ const now = Date.UTC(2026, 11, 1), day = 864e5, iso = ms => new Date(ms).toISOString();
  // Mua gói 12 tháng 2.574.000 đ, đã dùng 65 ngày, còn 300 ngày
  let c = cp.academyCredit([{ item: "y1", amount: 2574000, currency: "VND", paid_at: iso(now - 65 * day) }], iso(now + 300 * day), now, 26000);
  assert.equal(c.amount, Math.floor(2574000 * 300 / 365 / 1000) * 1000, "giá trị còn lại theo ngày: " + c.amount); assert.ok(Math.abs(c.days - 300) < 1e-3);
  // Mua bằng mã giảm giá chỉ trả 1.000.000 đ: bù theo số tiền thực trả, không theo giá niêm yết
  c = cp.academyCredit([{ item: "y1", amount: 1000000, paid_at: iso(now - 65 * day) }], iso(now + 300 * day), now, 26000);
  assert.equal(c.amount, Math.floor(1000000 * 300 / 365 / 1000) * 1000);
  // Hai đơn nối nhau: 3 tháng (đang dùng) + 12 tháng (chưa bắt đầu)
  c = cp.academyCredit([{ item: "m3", amount: 249000, paid_at: iso(now - 30 * day) }, { item: "y1", amount: 2574000, paid_at: iso(now - 10 * day) }], iso(now + 60 * day + 365 * day), now, 26000);
  assert.equal(c.amount, Math.floor((249000 * 60 / 90 + 2574000) / 1000) * 1000, "đơn 12 tháng chưa dùng ngày nào được bù đủ");
  // Đơn PayPal tính theo USD x tỷ giá
  c = cp.academyCredit([{ item: "y1", amount: 99, currency: "USD", paid_at: iso(now) }], iso(now + 365 * day), now, 26000);
  assert.equal(c.amount, 2574000);
  // Thời hạn dài hơn các đơn (có phần tặng/cấp tay): phần đó không quy ra tiền
  c = cp.academyCredit([{ item: "m3", amount: 249000, paid_at: iso(now - 10 * day) }], iso(now + 200 * day), now, 26000);
  assert.equal(c.amount, 249000, "chỉ đơn 3 tháng (chưa dùng) được bù"); assert.ok(Math.abs(c.days - 90) < 1e-3);
  // Hết hạn, trọn đời, không có Academy: không bù
  assert.equal(cp.academyCredit([{ item: "y1", amount: 2574000, paid_at: iso(now - 400 * day) }], iso(now - 35 * day), now, 26000).amount, 0);
  assert.equal(cp.academyCredit([{ item: "y1", amount: 2574000, paid_at: iso(now) }], null, now, 26000).amount, 0);
  assert.equal(cp.academyCredit([], iso(now + 100 * day), now, 26000).amount, 0, "cấp tay, không có đơn: không quy ra tiền");
  // Áp vào giá Supreme
  assert.deepEqual(cp.applyCredit(12168000, 2115000), { credit: 2115000, total: 10053000 });
  assert.deepEqual(cp.applyCredit(5000, 9000000), { credit: 4000, total: 1000 }, "luôn còn tối thiểu 1.000 đ");
  assert.deepEqual(cp.applyCredit(12168000, 0), { credit: 0, total: 12168000 }); }
{ const f = fake(); await wh.grantForOrder(f, { user_id: "u", item: "m6" }); assert.equal(f.db.entitlements[0].product_id, "plan-all", "gói thư viện vẫn như cũ"); }
{ const f = fake(); assert.ok(await wh.grantForOrder(f, { user_id: "u", item: "zzz" }), "mặt hàng lạ bị từ chối"); }
{ const f = fake(); assert.ok(!(await wh.grantForOrder(f, { user_id: "u", item: "spl" }))); assert.equal(f.db.entitlements[0].expires_at, null, "mua trọn đời: không hạn"); assert.equal(f.db.supreme_members[0].plan, "spl"); }
console.log("TẤT CẢ KIỂM THỬ ĐẠT");
