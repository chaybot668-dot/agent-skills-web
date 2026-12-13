// Chạy: node --experimental-strip-types supabase/tests/voucher.test.mjs
import assert from "node:assert/strict";
import * as cp from "../functions/create-payment/index.ts";

const V = (o = {}) => ({ code: "WISTONE10", kind: "percent", value: 10, max_uses: null, per_user: 1, min_amount: 0, plans: null, starts_at: null, expires_at: null, active: true, ...o });
const ctx = (o = {}) => ({ item: "y1", base: 799000, now: Date.parse("2026-12-10T00:00:00Z"), used: 0, usedByUser: 0, ...o });
// --- tính giảm giá (thuần túy) ---
assert.deepEqual(cp.checkVoucher(V(), ctx()), { ok: true, discount: 79900, total: 719100 }, "giảm 10%");
assert.deepEqual(cp.checkVoucher(V({ kind: "amount", value: 100000 }), ctx()), { ok: true, discount: 100000, total: 699000 }, "giảm số tiền cố định");
assert.equal(cp.checkVoucher(V({ kind: "amount", value: 900000 }), ctx()).total, 1000, "không bao giờ về 0: còn tối thiểu 1.000đ");
assert.equal(cp.checkVoucher(V({ kind: "percent", value: 33 }), ctx({ base: 299000 })).discount, 98670, "làm tròn xuống số nguyên đồng");
{ const TH = V({ kind: "fixed", value: 1, plans: ["m6", "y1"], plan_prices: { m6: 568000, y1: 688000 } });
  assert.deepEqual(cp.checkVoucher(TH, ctx({ item: "y1", base: 2475000 })), { ok: true, discount: 1787000, total: 688000 }, "giá cố định: gói 12 tháng về đúng 688.000");
  assert.deepEqual(cp.checkVoucher(TH, ctx({ item: "m6", base: 1725000 })), { ok: true, discount: 1157000, total: 568000 }, "giá cố định: gói 6 tháng về đúng 568.000");
  assert.equal(cp.checkVoucher(TH, ctx({ item: "m3", base: 975000 })).reason, "plan_not_allowed", "gói 3 tháng không thuộc mã");
  assert.equal(cp.checkVoucher(TH, ctx({ item: "prod:abc", base: 299000 })).reason, "plan_not_allowed", "tài liệu lẻ không thuộc mã");
  assert.equal(cp.checkVoucher(TH, ctx({ item: "y1", base: 650000 })).ok, false, "giá hiện tại đã thấp hơn mức cố định: mã không làm tăng giá");
  assert.equal(cp.checkVoucher(TH, ctx({ item: "y1", base: 688000 })).ok, false, "bằng mức cố định: không có gì để giảm"); }
assert.equal(cp.checkVoucher(null, ctx()).reason, "invalid");
assert.equal(cp.checkVoucher(V({ active: false }), ctx()).reason, "invalid", "mã bị tắt trông giống mã không tồn tại");
assert.equal(cp.checkVoucher(V({ starts_at: "2027-01-01T00:00:00Z" }), ctx()).reason, "invalid", "chưa tới ngày bắt đầu");
assert.equal(cp.checkVoucher(V({ expires_at: "2026-12-09T00:00:00Z" }), ctx()).reason, "expired");
assert.equal(cp.checkVoucher(V({ plans: ["m6"] }), ctx()).reason, "plan_not_allowed");
assert.equal(cp.checkVoucher(V({ plans: ["m6", "y1"] }), ctx()).ok, true);
assert.equal(cp.checkVoucher(V({ plans: ["m6"] }), ctx({ item: "prod:abc" })).reason, "plan_not_allowed", "mã chỉ cho gói không áp cho tài liệu lẻ");
assert.equal(cp.checkVoucher(V({ min_amount: 900000 }), ctx()).reason, "min_amount");
assert.equal(cp.checkVoucher(V({ max_uses: 5 }), ctx({ used: 5 })).reason, "exhausted");
assert.equal(cp.checkVoucher(V({ max_uses: 5 }), ctx({ used: 4 })).ok, true, "còn đúng 1 lượt");
assert.equal(cp.checkVoucher(V(), ctx({ usedByUser: 1 })).reason, "user_limit");
assert.equal(cp.checkVoucher(V({ per_user: 2 }), ctx({ usedByUser: 1 })).ok, true);
assert.equal(cp.checkVoucher(V(), ctx({ base: 1000 })).reason, "min_amount", "đơn quá nhỏ để giảm");
assert.equal(cp.normalizeVoucherCode("  wistone-10 \n"), "WISTONE-10");
assert.equal(cp.normalizeVoucherCode("a'; drop table--"), "ADROPTABLE--", "ký tự lạ bị loại");
assert.equal(cp.normalizeVoucherCode(null), "");
// --- CORS: chỉ các tên miền của mình ---
const site = "https://wistonecapital.com";
for (const o of ["https://wistonecapital.com", "https://www.wistonecapital.com", "https://academy.wistonecapital.com", "https://supreme.wistonecapital.com"]) assert.equal(cp.allowedOrigin(o, site), o);
assert.equal(cp.allowedOrigin("https://evil.com", site), site, "tên miền lạ không được phản chiếu");
assert.equal(cp.allowedOrigin("https://wistonecapital.com.evil.com", site), site);
assert.equal(cp.allowedOrigin(null, site), site);

// --- CSDL giả (đủ cho các truy vấn của hàm) ---
function makeDb(init, opts = {}) {
  const db = { offer: [], products: [], entitlements: [], orders: [], ...init };
  const client = {
    auth: { getUser: async (t) => (t === "tok-u1" ? { data: { user: { id: "u1", email: "a@b.c" } }, error: null } : t === "tok-u2" ? { data: { user: { id: "u2", email: "x@y.z" } }, error: null } : { data: null, error: { message: "bad" } }) },
    from(table) {
      const rows = db[table]; const st = { f: [], op: "select", payload: null, head: false, count: false, ret: false, conflict: null };
      const run = () => {
        const m = rows.filter((r) => st.f.every(([k, v, op]) => (op ? String(r[k]) >= String(v) : r[k] === v)));
        if (st.op === "insert") { if (opts.failInsert) return { data: null, error: { message: "x" } }; rows.push({ id: rows.length + 1, ...st.payload }); return { data: null, error: null }; }
        if (st.op === "update") { m.forEach((r) => Object.assign(r, st.payload)); return { data: st.ret ? m.map((r) => ({ ...r })) : null, error: null }; }
        if (st.op === "upsert") {
          if (opts.failUpsert && table === "entitlements") return { data: null, error: { message: "grant" } };
          const ks = st.conflict.split(","); const ex = rows.find((r) => ks.every((k) => r[k] === st.payload[k]));
          if (ex) Object.assign(ex, st.payload); else rows.push({ id: rows.length + 1, ...st.payload }); return { data: null, error: null };
        }
        return { data: m, error: null, count: m.length };
      };
      const q = {
        select(_c, o) { if (st.op === "update") st.ret = true; if (o?.count) st.count = true; return q; },
        eq(k, v) { st.f.push([k, v]); return q; },
        gte(k, v) { st.f.push([k, v, ">="]); return q; },
        insert(p) { st.op = "insert"; st.payload = p; return Promise.resolve(run()); },
        update(p) { st.op = "update"; st.payload = p; return q; },
        upsert(p, o) { st.op = "upsert"; st.payload = p; st.conflict = o.onConflict; return Promise.resolve(run()); },
        single() { const r = run(); return Promise.resolve({ data: r.data[0] ?? null, error: r.data[0] ? null : { message: "none" } }); },
        maybeSingle() { const r = run(); return Promise.resolve({ data: r.data[0] ?? null, error: null }); },
        then(res, rej) { return Promise.resolve(run()).then(res, rej); },
      };
      return q;
    },
  };
  return { db, client };
}

// --- chạy hàm thật với CSDL giả + payOS giả ---
const offerRow = { id: 1, promo_end: null, promo_cap: null, price_m3_sale: 249000, price_m3_list: 299000, price_m6_sale: 449000, price_m6_list: 549000, price_y1_sale: 799000, price_y1_list: 999000 };
const mkEnv = () => (k) => ({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "svc", PAYOS_CLIENT_ID: "cid", PAYOS_API_KEY: "key", PAYOS_CHECKSUM_KEY: "chk", ACADEMY_URL: "https://academy.wistonecapital.com" }[k]);
function payosOk(log) {
  return async (url, init) => {
    const body = JSON.parse(init.body); log.push(body);
    return new Response(JSON.stringify({ code: "00", desc: "success", data: { checkoutUrl: "https://pay.payos.vn/web/abc", paymentLinkId: "pl1", qrCode: "00020101021238...6304ABCD", bin: "970422", accountNumber: "0123456789", accountName: "CONG TY WISTONE", description: body.description } }), { status: 200 });
  };
}
async function call(db, body, { token = "tok-u1", origin = "https://academy.wistonecapital.com", log = [] } = {}) {
  const h = db.client;
  const req = new Request("https://fn/create-payment", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json", Origin: origin }, body: JSON.stringify(body) });
  const res = await cp.handler(req, { env: mkEnv(), fetch: payosOk(log), createClient: () => h });
  return { res, json: await res.json(), log };
}
const mk = (extra = {}) => makeDb({ offer: [offerRow], vouchers: [V({ code: "WISTONE10", plans: ["m6", "y1"] }), V({ code: "FIVEK", kind: "amount", value: 50000, per_user: 2 }), V({ code: "OFF", active: false })], voucher_tries: [], ...extra });

// 1) Không mã: giá đầy đủ, có dữ liệu QR, hạn 15 phút, return về academy
{ const d = mk(); const { res, json, log } = await call(d, { item: "y1" });
  assert.equal(res.status, 200); assert.equal(json.amount, 799000); assert.equal(json.discount, 0); assert.equal(json.voucher, null);
  assert.equal(json.qrCode, "00020101021238...6304ABCD"); assert.equal(json.accountNumber, "0123456789"); assert.equal(json.bin, "970422");
  assert.ok(json.expiresAt > Date.now() + 14 * 60_000 && json.expiresAt < Date.now() + 16 * 60_000, "hạn thanh toán ~15 phút");
  assert.ok(log[0].returnUrl.startsWith("https://academy.wistonecapital.com/account.html?order="), log[0].returnUrl);
  assert.equal(res.headers.get("Access-Control-Allow-Origin"), "https://academy.wistonecapital.com", "CORS cho tên miền phụ"); }
// 2) Có mã: máy chủ tính giảm, payOS nhận SỐ TIỀN SAU GIẢM, đơn lưu mã và số tiền trước giảm
{ const d = mk(); const { json, log } = await call(d, { item: "y1", voucher: "wistone10" });
  assert.equal(json.amount, 719100); assert.equal(json.discount, 79900); assert.equal(json.listAmount, 799000); assert.equal(json.voucher, "WISTONE10");
  assert.equal(log[0].amount, 719100, "payOS nhận số tiền sau giảm"); assert.equal(log[0].items[0].price, 719100);
  const o = d.db.orders[0]; assert.equal(o.amount, 719100); assert.equal(o.voucher_code, "WISTONE10"); assert.equal(o.discount, 79900); assert.equal(o.list_amount, 799000); }
// 3) Trình duyệt không thể tự đặt số tiền
{ const d = mk(); const { json } = await call(d, { item: "y1", amount: 1000, discount: 999999, total: 1 }); assert.equal(json.amount, 799000, "bỏ qua số tiền do khách gửi"); }
// 4) Mã sai/không dùng được -> lỗi rõ ràng, KHÔNG tạo đơn, KHÔNG tính giá đầy đủ ngầm
{ const d = mk(); const { res, json } = await call(d, { item: "y1", voucher: "NOPE" }); assert.equal(res.status, 400); assert.equal(json.error, "voucher"); assert.equal(json.reason, "invalid"); assert.equal(d.db.orders.length, 0); }
{ const d = mk(); const { json } = await call(d, { item: "m3", voucher: "WISTONE10" }); assert.equal(json.reason, "plan_not_allowed"); assert.equal(d.db.orders.length, 0); }
{ const d = mk(); const { json } = await call(d, { item: "y1", voucher: "OFF" }); assert.equal(json.reason, "invalid", "mã bị tắt không lộ là có tồn tại"); }
// 5) Mỗi tài khoản một lần (mã WISTONE10): đơn đã trả tiền hoặc đang chờ giữ chỗ; đơn quá cũ chưa trả thì nhả chỗ
{ const d = mk({ orders: [{ id: 1, order_code: 1, user_id: "u1", voucher_code: "WISTONE10", status: "PAID", created_at: new Date().toISOString() }] });
  const r1 = await call(d, { item: "y1", voucher: "WISTONE10" }); assert.equal(r1.json.reason, "user_limit");
  const r2 = await call(d, { item: "y1", voucher: "WISTONE10" }, { token: "tok-u2" }); assert.equal(r2.res.status, 200, "tài khoản khác vẫn dùng được"); }
{ const d = mk({ orders: [{ id: 1, order_code: 1, user_id: "u1", voucher_code: "WISTONE10", status: "PENDING", created_at: new Date(Date.now() - 60 * 60_000).toISOString() }] });
  const r = await call(d, { item: "y1", voucher: "WISTONE10" }); assert.equal(r.res.status, 200, "đơn chờ quá 35 phút không còn giữ lượt"); }
{ const d = mk({ orders: [{ id: 1, order_code: 1, user_id: "u1", voucher_code: "WISTONE10", status: "PENDING", created_at: new Date().toISOString() }] });
  const r = await call(d, { item: "y1", voucher: "WISTONE10" }); assert.equal(r.json.reason, "user_limit", "đơn đang chờ giữ lượt, chặn dùng đúp"); }
// 6) Tổng lượt giới hạn
{ const d = mk({ vouchers: [V({ code: "LIMIT1", max_uses: 1, per_user: 5 })], orders: [{ id: 1, order_code: 1, user_id: "u2", voucher_code: "LIMIT1", status: "PAID", created_at: new Date().toISOString() }] });
  const r = await call(d, { item: "y1", voucher: "LIMIT1" }); assert.equal(r.json.reason, "exhausted"); }
// 7) Chỉ báo giá (quote): không tạo đơn, trả giá cho từng gói
{ const d = mk(); const { json } = await call(d, { quote: true, items: ["m3", "m6", "y1"], voucher: "WISTONE10" });
  assert.equal(d.db.orders.length, 0, "báo giá không tạo đơn"); assert.equal(json.valid, true);
  assert.equal(json.quote.m3.discount, 0); assert.equal(json.quote.m3.reason, "plan_not_allowed");
  assert.deepEqual(json.quote.y1, { base: 799000, discount: 79900, total: 719100 }); assert.equal(json.quote.m6.total, 404100); }
{ const d = mk(); const { json } = await call(d, { quote: true, items: ["m3", "y1"] }); assert.equal(json.valid, false); assert.equal(json.reason, "empty"); assert.equal(json.quote.y1.total, 799000); }
{ const d = mk(); const { json } = await call(d, { quote: true, items: ["y1"], voucher: "ZZZ" }); assert.equal(json.valid, false); assert.equal(json.reason, "invalid"); }
// 8) Chống dò mã: sau 10 lần sai thì khóa tạm, kể cả mã đúng
{ const d = mk(); for (let i = 0; i < 10; i++) await call(d, { quote: true, items: ["y1"], voucher: "BAD" + i });
  const r = await call(d, { quote: true, items: ["y1"], voucher: "WISTONE10" }); assert.equal(r.json.valid, false); assert.equal(r.json.reason, "too_many");
  const r2 = await call(d, { quote: true, items: ["y1"], voucher: "WISTONE10" }, { token: "tok-u2" }); assert.equal(r2.json.valid, true, "khóa theo tài khoản, không ảnh hưởng người khác"); }
// 9) Chưa đăng nhập, sai phương thức
{ const d = mk(); const { res } = await call(d, { item: "y1" }, { token: "bad" }); assert.equal(res.status, 401); }
// 10) payOS lỗi -> đơn CREATE_FAILED nên KHÔNG giữ lượt mã
{ const d = mk(); const req = new Request("https://fn", { method: "POST", headers: { Authorization: "Bearer tok-u1" }, body: JSON.stringify({ item: "y1", voucher: "WISTONE10" }) });
  const res = await cp.handler(req, { env: mkEnv(), fetch: async () => new Response(JSON.stringify({ code: "20", desc: "x" }), { status: 200 }), createClient: () => d.client });
  assert.equal(res.status, 502); assert.equal(d.db.orders[0].status, "CREATE_FAILED");
  const r = await call(d, { item: "y1", voucher: "WISTONE10" }); assert.equal(r.res.status, 200, "đơn lỗi không chiếm lượt"); }
// 11) Supreme Lounge: giá USD x tỷ giá do máy chủ tính; trọn đời là liên hệ; mã chung KHÔNG tự áp lên Supreme
const spOffer = { id: 1, usd_sp1: 368, usd_sp3: 568, usd_spl: 1268, rate: 26000, open: true };
const mkSp = (extra = {}) => mk({ supreme_offer: [spOffer], vouchers: [V({ code: "ALLPLANS", plans: null, per_user: 5 }), V({ code: "SP10", plans: ["sp1", "sp3"], per_user: 5 }), V({ code: "WISTONE10", plans: ["m6", "y1"] })], ...extra });
{ const d = mkSp(); const { res, json, log } = await call(d, { item: "sp1" });
  assert.equal(res.status, 200); assert.equal(json.amount, 9568000, "368 USD x 26.000"); assert.equal(json.label, "Supreme Lounge 1 nam");
  assert.ok(log[0].returnUrl.startsWith("https://wistonecapital.com/forum.html?order="), "Supreme quay về diễn đàn: " + log[0].returnUrl);
  assert.equal(d.db.orders[0].item, "sp1"); assert.equal(d.db.orders[0].amount, 9568000); }
{ const d = mkSp(); const { json } = await call(d, { item: "sp3" }); assert.equal(json.amount, 14768000, "568 USD x 26.000"); }
{ const d = mkSp({ supreme_offer: [{ ...spOffer, rate: 26500 }] }); const { json } = await call(d, { item: "sp1" }); assert.equal(json.amount, 9752000, "đổi tỷ giá trong bảng là giá đổi theo, làm tròn 1.000"); }
{ const d = mkSp(); const { json } = await call(d, { item: "spl" }); assert.equal(json.amount, 32968000, "1.268 USD x 26.000"); assert.equal(d.db.orders.length, 1, "trọn đời tạo đơn QR"); }
{ const d = mkSp({ supreme_offer: [{ ...spOffer, open: false }] }); const { res, json } = await call(d, { item: "sp1" }); assert.equal(res.status, 403); assert.equal(json.error, "supreme_closed"); assert.equal(d.db.orders.length, 0); }
{ const d = mkSp({ supreme_offer: [] }); const { res, json } = await call(d, { item: "sp1" }); assert.equal(res.status, 500); assert.equal(json.error, "supreme_not_configured"); }
{ const d = mkSp({ entitlements: [{ user_id: "u1", product_id: "plan-forum", expires_at: null }] }); const { res, json } = await call(d, { item: "sp1" }); assert.equal(res.status, 409); assert.equal(json.error, "already_owned", "đã trọn đời thì không bán thêm"); }
{ const d = mkSp({ entitlements: [{ user_id: "u1", product_id: "plan-forum", expires_at: new Date(Date.now() + 30 * 864e5).toISOString() }] }); const { res } = await call(d, { item: "sp3" }); assert.equal(res.status, 200, "còn hạn vẫn mua thêm để gia hạn"); }
{ const d = mkSp(); const r1 = await call(d, { item: "sp1", voucher: "ALLPLANS" }); assert.equal(r1.json.reason, "plan_not_allowed", "mã chung (không liệt kê gói) không áp lên Supreme");
  const r2 = await call(d, { item: "sp1", voucher: "WISTONE10" }); assert.equal(r2.json.reason, "plan_not_allowed");
  const r3 = await call(d, { item: "sp1", voucher: "SP10" }); assert.equal(r3.res.status, 200); assert.equal(r3.json.discount, 956800); assert.equal(r3.json.amount, 8611200, "mã liệt kê rõ sp1: giảm 10%");
  assert.equal(r3.log[0].amount, 8611200, "payOS nhận số tiền sau giảm"); }
{ const d = mkSp(); const { json } = await call(d, { quote: true, items: ["m6", "sp1", "sp3", "spl"], voucher: "SP10" });
  assert.equal(json.quote.sp1.total, 8611200); assert.equal(json.quote.sp3.discount, 1476800); assert.equal(json.quote.m6.discount, 0); assert.equal(json.quote.spl.total, 32968000); assert.equal(json.quote.spl.discount, 0); }
// mã giá cố định không tự áp lên Supreme
assert.equal(cp.checkVoucher(V({ kind: "fixed", value: 1, plans: ["m6", "y1"], plan_prices: { m6: 568000, y1: 688000, sp1: 1000 } }), ctx({ item: "sp1", base: 9568000 })).reason, "plan_not_allowed");
// mã USD (thử thách quốc tế) không bao giờ áp vào đơn VND
assert.equal(cp.checkVoucher(V({ kind: "amount", value: 20, currency: "USD" }), ctx()).reason, "invalid", "mã USD bị từ chối ở PayOS");
assert.equal(cp.checkVoucher(V({ kind: "amount", value: 100000, currency: "VND" }), ctx()).ok, true, "mã VND vẫn dùng bình thường");

// --- cộng dồn 3 loại mã: chung + thưởng thử thách + chào mừng ---
{ const PUB = V({ code: "TUHAOVIETNAM", kind: "fixed", value: 1, plans: ["m3", "m6", "y1"], plan_prices: { m3: 668000 } });
  const CH = V({ code: "DOC100", kind: "amount", value: 100000 }), WL = V({ code: "WELCOME100-AB", kind: "amount", value: 100000, min_amount: 500000 });
  const L = (code, v, extra = {}) => ({ code, v, personal: false, used: 0, usedByUser: 0, ...extra });
  const c3 = { item: "m3", listBase: 1014000, now: Date.parse("2026-12-10T00:00:00Z") };
  const all = cp.stackVouchers([L("WELCOME100-AB", WL, { welcome: true }), L("DOC100", CH, { personal: true }), L("TUHAOVIETNAM", PUB)], c3, true);
  assert.deepEqual(all.steps.map((x) => x.code), ["TUHAOVIETNAM", "DOC100", "WELCOME100-AB"], "thứ tự: chung, thưởng, chào mừng");
  assert.equal(all.steps[2].total, 468000, "668.000 - 100.000 - 100.000");
  assert.equal(cp.stackVouchers([L("TUHAOVIETNAM", PUB), L("WELCOME100-AB", WL, { welcome: true })], c3, true).steps.length, 2, "chung + chào mừng");
  assert.equal(cp.stackVouchers([L("DOC100", CH, { personal: true }), L("WELCOME100-AB", WL, { welcome: true })], c3, true).steps.length, 2, "thưởng + chào mừng, không cần mã chung");
  assert.equal(cp.stackVouchers([L("A", PUB), L("B", PUB)], c3, true).stackError, "stack_not_allowed", "hai mã chung: không");
  assert.equal(cp.stackVouchers([L("A", CH, { personal: true }), L("B", CH, { personal: true })], c3, true).stackError, "stack_not_allowed", "hai mã thưởng: không");
  assert.equal(cp.stackVouchers([L("A", WL, { welcome: true }), L("B", WL, { welcome: true })], c3, true).stackError, "stack_not_allowed", "hai mã chào mừng: không");
  assert.equal(cp.voucherCodes({ vouchers: ["a", "b", "c"] }, "m3").length, 3); assert.equal(cp.voucherCodes({ vouchers: ["a", "b", "c", "d"] }, "m3"), "too_many_codes");
}
console.log("voucher tests OK");
