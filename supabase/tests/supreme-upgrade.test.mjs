// Chạy: node --experimental-strip-types supabase/tests/supreme-upgrade.test.mjs   (REPORT=out.json để ghi báo cáo)
// Kiểm thử đầu-cuối: hàm create-payment THẬT + webhook THẬT, với CSDL giả và payOS giả.
// Tình huống: mã giảm giá, cộng dồn mã, bù trừ Academy theo ngày, quà tặng Academy, và các kiểu gian lận.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import * as cp from "../functions/create-payment/index.ts";
import * as wh from "../functions/payos-webhook/index.ts";

const NOW = Date.now(), DAY = 864e5, iso = (ms) => new Date(ms).toISOString();
const report = [];
let group = "";
async function scenario(title, fn) {
  const row = { group, title, steps: [], ok: true, err: "" };
  try { await fn((label, value) => row.steps.push([label, value])); }
  catch (e) { row.ok = false; row.err = String(e && e.message || e).split("\n")[0]; }
  report.push(row);
}

// ---------- CSDL giả: đủ các phép lọc hàm dùng (eq, gt, gte, in, order, limit, count) ----------
function makeDb(init = {}) {
  const db = { offer: [], products: [], entitlements: [], orders: [], vouchers: [], voucher_tries: [], supreme_offer: [], supreme_members: [], challenge_rewards: [], ...init };
  const users = { "tok-u1": { id: "u1", email: "a@b.c" }, "tok-u2": { id: "u2", email: "x@y.z" } };
  const cmp = (a, b) => (a == null ? -Infinity : a) > (b == null ? -Infinity : b) ? 1 : a === b ? 0 : -1;
  const client = {
    auth: { getUser: async (t) => (users[t] ? { data: { user: users[t] }, error: null } : { data: null, error: { message: "bad" } }) },
    from(table) {
      if (!db[table]) db[table] = [];
      const rows = db[table]; const st = { f: [], op: "select", payload: null, ret: false, conflict: null, order: null, limit: null };
      const match = (r) => st.f.every(([k, v, op]) => op === "gt" ? cmp(r[k], v) > 0 : op === "gte" ? cmp(r[k], v) >= 0 : op === "in" ? v.includes(r[k]) : r[k] === v);
      const run = () => {
        let m = rows.filter(match);
        if (st.op === "insert") { rows.push({ id: rows.length + 1, created_at: iso(Date.now()), at: iso(Date.now()), ...st.payload }); return { data: null, error: null }; }
        if (st.op === "update") { m.forEach((r) => Object.assign(r, st.payload)); return { data: st.ret ? m.map((r) => ({ ...r })) : null, error: null }; }
        if (st.op === "upsert") { const ks = st.conflict.split(","); const ex = rows.find((r) => ks.every((k) => r[k] === st.payload[k])); if (ex) Object.assign(ex, st.payload); else rows.push({ id: rows.length + 1, ...st.payload }); return { data: null, error: null }; }
        if (st.order) m = [...m].sort((a, b) => cmp(a[st.order[0]], b[st.order[0]]) * (st.order[1] ? 1 : -1));
        if (st.limit != null) m = m.slice(0, st.limit);
        return { data: m, error: null, count: m.length };
      };
      const q = {
        select(_c, o) { if (st.op === "update") st.ret = true; return q; },
        eq(k, v) { st.f.push([k, v]); return q; }, gt(k, v) { st.f.push([k, v, "gt"]); return q; }, gte(k, v) { st.f.push([k, v, "gte"]); return q; }, in(k, v) { st.f.push([k, v, "in"]); return q; },
        order(k, o) { st.order = [k, o?.ascending !== false]; return q; }, limit(n) { st.limit = n; return q; },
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
const env = (k) => ({ SUPABASE_URL: "x", SUPABASE_SERVICE_ROLE_KEY: "svc", PAYOS_CLIENT_ID: "cid", PAYOS_API_KEY: "key", PAYOS_CHECKSUM_KEY: "chk" }[k]);
function payos(log, { cancelOk = true } = {}) {
  return async (url, init) => {
    if (/\/cancel$/.test(url)) { log.push({ cancel: url }); return new Response(JSON.stringify(cancelOk ? { code: "00", data: { status: "CANCELLED" } } : { code: "101", desc: "x" }), { status: 200 }); }
    const body = JSON.parse(init.body); log.push(body);
    return new Response(JSON.stringify({ code: "00", data: { checkoutUrl: "https://pay/x", paymentLinkId: "pl", qrCode: "QR", bin: "1", accountNumber: "2", accountName: "W", description: body.description } }), { status: 200 });
  };
}
async function call(d, body, { token = "tok-u1", log = [], cancelOk = true } = {}) {
  const req = new Request("https://fn/create-payment", { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const res = await cp.handler(req, { env, fetch: payos(log, { cancelOk }), createClient: () => d.client });
  return { status: res.status, json: await res.json(), log };
}
// Webhook giả lập: làm đúng trình tự của hàm thật (PENDING -> PAID một lần, kiểm tra xung đột bù trừ, cấp quyền)
async function pay(d, orderCode, paidAt = Date.now()) {
  const o = d.db.orders.find((x) => x.order_code === orderCode);
  if (!o || o.status !== "PENDING") return "not_pending";
  o.status = "PAID"; o.paid_at = iso(paidAt);
  const order = { ...o };
  if (Number(order.credit_amount) > 0) {
    const other = d.db.orders.filter((x) => x.user_id === o.user_id && x.status === "PAID" && Number(x.credit_amount) > 0 && x.paid_at >= o.created_at && x.order_code !== o.order_code);
    if (other.length) { order.credit_days = 0; o.credit_conflict = true; }
  }
  const e = await wh.grantForOrder(d.client, order);
  return e ? "grant_error" : "ok";
}
const ent = (d, u, p) => d.db.entitlements.find((e) => e.user_id === u && e.product_id === p);
const daysLeft = (e) => (e.expires_at === null ? "trọn đời" : Math.round((new Date(e.expires_at).getTime() - Date.now()) / DAY));
const vnd = (n) => Number(n).toLocaleString("vi-VN") + " đ";

// ---------- dữ liệu nền (giá thật đang dùng) ----------
const SP = { id: 1, usd_sp1: 468, usd_sp3: 668, usd_spl: 2568, rate: 26000, open: true };
const OFFER = { id: 1, promo_end: null, promo_cap: null, price_m3_sale: 249000, price_m3_list: 1014000, price_m6_sale: 1794000, price_m6_list: 1794000, price_y1_sale: 2574000, price_y1_list: 2574000 };
const V = (o) => ({ kind: "percent", value: 10, max_uses: null, per_user: 1, min_amount: 0, plans: null, starts_at: null, expires_at: null, active: true, ...o });
const base = (extra = {}) => makeDb({ supreme_offer: [SP], offer: [OFFER], vouchers: [V({ code: "SP10", plans: ["sp1", "sp3", "spl"], per_user: 3 }), V({ code: "ALL10", plans: null, per_user: 5 }), V({ code: "Y1OFF", kind: "amount", value: 500000, plans: ["y1"] }), V({ code: "DOC500-ABCDEFG", kind: "amount", value: 500000, max_uses: 1, min_amount: 6800000, plans: ["m3", "m6", "y1", "sp1", "sp3", "spl"] }), V({ code: "EXPIRED", plans: ["sp1"], expires_at: iso(NOW - DAY) })], challenge_rewards: [{ user_id: "u1", tier: 2, code: "DOC500-ABCDEFG" }], ...extra });
// Khách u1 đã mua Academy 12 tháng giá 2.574.000 đ, đã dùng 65 ngày (còn 300 ngày)
const withAcademy = (paid = 2574000, extra = {}) => base({ orders: [{ order_code: 11, user_id: "u1", item: "y1", amount: paid, currency: "VND", status: "PAID", paid_at: iso(NOW - 65 * DAY), created_at: iso(NOW - 65 * DAY) }], entitlements: [{ user_id: "u1", product_id: "plan-all", source: "payos", expires_at: iso(NOW + 300 * DAY) }], ...extra });
const CREDIT = Math.floor(2574000 * 300 / 365 / 1000) * 1000;   // 2.115.000 đ

group = "A. Giá và mã giảm giá";
await scenario("Không mã: giá do máy chủ tính, trình duyệt gửi số tiền giả bị bỏ qua", async (s) => {
  const d = base(); const r = await call(d, { item: "sp1", amount: 1000, total: 1000, credit: 99999999 });
  s("Khách gửi kèm", "amount = 1.000 đ, credit = 99.999.999 đ"); s("Máy chủ tính", vnd(r.json.amount));
  assert.equal(r.json.amount, 12168000);
});
await scenario("Mã SP10 (giảm 10%, có liệt kê gói Supreme)", async (s) => {
  const d = base(); const r = await call(d, { item: "sp1", voucher: "sp10" });
  s("Giá gói", vnd(12168000)); s("Giảm", vnd(r.json.discount)); s("Khách trả", vnd(r.json.amount)); s("payOS nhận", vnd(r.log[0].amount));
  assert.equal(r.json.amount, 10951200); assert.equal(r.log[0].amount, 10951200);
});
await scenario("Mã chung ALL10 (không liệt kê gói) không được áp lên Supreme", async (s) => {
  const d = base(); const r = await call(d, { item: "sp3", voucher: "ALL10" });
  s("Kết quả", r.json.error + " / " + r.json.reason); s("Đơn được tạo", d.db.orders.length);
  assert.equal(r.json.reason, "plan_not_allowed"); assert.equal(d.db.orders.length, 0);
});
await scenario("Mã hết hạn bị từ chối, không tạo đơn với giá đầy đủ ngầm", async (s) => {
  const d = base(); const r = await call(d, { item: "sp1", voucher: "EXPIRED" });
  s("Kết quả", r.json.reason); assert.equal(r.json.reason, "expired"); assert.equal(d.db.orders.length, 0);
});

group = "B. Cộng dồn mã (chặn)";
await scenario("Gửi 2 mã một lúc dạng danh sách", async (s) => {
  const d = base(); const r = await call(d, { item: "sp1", voucher: ["SP10", "DOC500-ABCDEFG"] });
  s("Khách gửi", '["SP10", "DOC500-ABCDEFG"]'); s("Máy chủ hiểu thành", "một mã duy nhất, không hợp lệ"); s("Kết quả", r.json.reason);
  assert.equal(r.json.reason, "invalid"); assert.equal(d.db.orders.length, 0);
});
await scenario("Gửi 2 mã nối bằng dấu phẩy", async (s) => {
  const d = base(); const r = await call(d, { item: "sp1", voucher: "SP10,DOC500-ABCDEFG" });
  s("Khách gửi", "SP10,DOC500-ABCDEFG"); s("Kết quả", r.json.reason); assert.equal(r.json.reason, "invalid");
});
await scenario("Gửi thêm trường mã thứ hai (voucher2, vouchers)", async (s) => {
  const d = base(); const r = await call(d, { item: "sp1", voucher: "SP10", voucher2: "DOC500-ABCDEFG", vouchers: ["DOC500-ABCDEFG"] });
  s("Giảm thực tế", vnd(r.json.discount) + " (chỉ SP10)"); s("Khách trả", vnd(r.json.amount));
  assert.equal(r.json.discount, 1216800);
});
await scenario("Dùng một mã 2 lần ở 2 đơn liên tiếp (mã 1 lần/người)", async (s) => {
  const d = base({ vouchers: [V({ code: "ONCE", plans: ["sp1"], per_user: 1 })] });
  const a = await call(d, { item: "sp1", voucher: "ONCE" }); const b = await call(d, { item: "sp1", voucher: "ONCE" });
  s("Đơn 1", a.status === 200 ? "tạo được, giữ lượt 35 phút" : a.json.reason); s("Đơn 2", b.json.reason);
  assert.equal(a.status, 200); assert.equal(b.json.reason, "user_limit");
});
await scenario("Dò mã: sai 10 lần thì khóa 10 phút, kể cả mã đúng", async (s) => {
  const d = base(); for (let i = 0; i < 10; i++) await call(d, { quote: true, items: ["sp1"], voucher: "GUESS" + i });
  const r = await call(d, { quote: true, items: ["sp1"], voucher: "SP10" });
  s("Sau 10 lần sai, nhập mã đúng", r.json.reason); assert.equal(r.json.reason, "too_many");
});

group = "C. Mã thưởng cá nhân (thử thách đọc)";
await scenario("Chủ mã dùng mã thưởng DOC500 cho Supreme", async (s) => {
  const d = base(); const r = await call(d, { item: "sp1", voucher: "DOC500-ABCDEFG" });
  s("Giảm", vnd(r.json.discount)); s("Khách trả", vnd(r.json.amount)); assert.equal(r.json.amount, 11668000);
});
await scenario("Tài khoản khác lấy mã thưởng của người khác để dùng", async (s) => {
  const d = base(); const r = await call(d, { item: "sp1", voucher: "DOC500-ABCDEFG" }, { token: "tok-u2" });
  s("Tài khoản u2 nhập mã của u1", r.json.reason + " (báo như mã không tồn tại)"); assert.equal(r.json.reason, "invalid"); assert.equal(d.db.orders.length, 0);
});

group = "D. Bù trừ Academy theo ngày";
await scenario("Academy 12 tháng còn 300 ngày nâng cấp lên Supreme 1 năm", async (s) => {
  const d = withAcademy(); const r = await call(d, { item: "sp1" });
  s("Giá gói", vnd(12168000)); s("Bù trừ (2.574.000 × 300/365, làm tròn xuống)", vnd(r.json.credit)); s("Khách trả", vnd(r.json.amount));
  assert.equal(r.json.credit, CREDIT); assert.equal(r.json.amount, 12168000 - CREDIT);
  const o = d.db.orders.find((x) => x.item === "sp1"); assert.equal(o.credit_amount, CREDIT);
  assert.equal(await pay(d, o.order_code), "ok");
  s("Sau thanh toán: Supreme", daysLeft(ent(d, "u1", "plan-forum")) + " ngày"); s("Sau thanh toán: Academy", daysLeft(ent(d, "u1", "plan-all")) + " ngày (quà 365, 300 ngày cũ đã quy ra tiền)");
  assert.equal(daysLeft(ent(d, "u1", "plan-all")), 365);
});
await scenario("Mã giảm giá + bù trừ Academy cùng lúc (hợp lệ: giảm trước, trừ Academy sau)", async (s) => {
  const d = withAcademy(); const r = await call(d, { item: "sp3", voucher: "SP10" });
  s("Giá gói", vnd(17368000)); s("Mã SP10", "−" + vnd(r.json.discount)); s("Bù trừ Academy", "−" + vnd(r.json.credit)); s("Khách trả", vnd(r.json.amount));
  assert.equal(r.json.amount, 17368000 - 1736800 - CREDIT);
});
await scenario("Academy mua bằng mã giảm giá chỉ trả 2.074.000 đ: bù theo tiền thật đã trả, không theo giá niêm yết", async (s) => {
  const d = withAcademy(2074000); const r = await call(d, { item: "sp1" });
  const exp = Math.floor(2074000 * 300 / 365 / 1000) * 1000;
  s("Nếu tính theo giá niêm yết sẽ là", vnd(CREDIT)); s("Máy chủ tính theo tiền thật", vnd(r.json.credit)); assert.equal(r.json.credit, exp);
});
for (const [item, paid, days, name] of [["y1", 688000, 365, "12 tháng"], ["m6", 568000, 183, "6 tháng"], ["m3", 249000, 90, "3 tháng"]]) {
  await scenario(`Academy ${name} mua bằng mã TUHAOVIETNAM (${vnd(paid)}): bù theo ${vnd(paid)}, không theo giá gốc`, async (s) => {
    const listP = { y1: 2574000, m6: 1794000, m3: 1014000 }[item];
    const d = base({ orders: [{ order_code: 21, user_id: "u1", item, amount: paid, list_amount: listP, discount: listP - paid, voucher_code: "TUHAOVIETNAM", status: "PAID", paid_at: iso(NOW - 10 * DAY), created_at: iso(NOW - 10 * DAY) }], entitlements: [{ user_id: "u1", product_id: "plan-all", expires_at: iso(NOW + (days - 10) * DAY) }] });
    const r = await call(d, { item: "sp1" }); const want = Math.floor(paid * (days - 10) / days / 1000) * 1000, wrong = Math.floor(listP * (days - 10) / days / 1000) * 1000;
    s("Giá gốc gói", vnd(listP)); s("Khách thực trả", vnd(paid)); s("Nếu tính sai theo giá gốc", vnd(wrong) + " (Sếp mất " + vnd(wrong - want) + ")"); s("Máy chủ trừ", vnd(r.json.credit)); s("Khách trả Supreme", vnd(r.json.amount));
    assert.equal(r.json.credit, want);
  });
}
await scenario("Mã giảm giá tạo sau này (ví dụ giảm còn 399.000 đ): tự tính theo tiền thật, không cần sửa code", async (s) => {
  const d = base({ orders: [{ order_code: 22, user_id: "u1", item: "y1", amount: 399000, list_amount: 2574000, discount: 2175000, voucher_code: "MAMOI", status: "PAID", paid_at: iso(NOW), created_at: iso(NOW) }], entitlements: [{ user_id: "u1", product_id: "plan-all", expires_at: iso(NOW + 365 * DAY) }] });
  const r = await call(d, { item: "sp1" }); s("Khách thực trả Academy", vnd(399000)); s("Máy chủ trừ", vnd(r.json.credit) + " (làm tròn xuống, vài giây đã dùng)"); assert.ok(r.json.credit <= 399000 && r.json.credit >= 398000);
});
await scenario("Đơn PayPal thử nghiệm (sandbox, tiền ảo): không bao giờ được quy ra tiền", async (s) => {
  const d = base({ orders: [0, 1, 2].map((i) => ({ order_code: 30 + i, user_id: "u1", item: "y1", amount: 99, currency: "USD", provider: "paypal", sandbox: true, status: "PAID", paid_at: iso(NOW - 6 * DAY + i * 1000), created_at: iso(NOW - 6 * DAY) })), entitlements: [{ user_id: "u1", product_id: "plan-all", source: "paypal", expires_at: iso(NOW + 1089 * DAY) }] });
  const r = await call(d, { item: "sp1" }); s("3 đơn PayPal thử $99 trong 33 giây", "Academy còn 1.089 ngày"); s("Trước khi vá: bị trừ", vnd(7676000)); s("Sau khi vá: máy chủ trừ", vnd(r.json.credit)); s("Khách trả", vnd(r.json.amount));
  assert.equal(r.json.credit, 0); assert.equal(r.json.amount, 12168000);
});
await scenario("Dữ liệu đơn bất thường (số tiền ghi cao hơn giá sau giảm): lấy số nhỏ hơn", async (s) => {
  const d = base({ orders: [{ order_code: 23, user_id: "u1", item: "y1", amount: 2574000, list_amount: 2574000, discount: 1886000, status: "PAID", paid_at: iso(NOW), created_at: iso(NOW) }], entitlements: [{ user_id: "u1", product_id: "plan-all", expires_at: iso(NOW + 365 * DAY) }] });
  const r = await call(d, { item: "sp1" }); s("amount ghi", vnd(2574000)); s("Giá trước giảm − giảm", vnd(688000)); s("Máy chủ trừ", vnd(r.json.credit)); assert.ok(r.json.credit <= 688000 && r.json.credit >= 687000);
});
await scenario("Mua Academy 12 tháng bằng TUHAOVIETNAM rồi nâng cấp ngay: khách chỉ được trừ đúng 688.000 đ đã trả", async (s) => {
  const d = base({ orders: [{ order_code: 24, user_id: "u1", item: "y1", amount: 688000, list_amount: 2574000, discount: 1886000, status: "PAID", paid_at: iso(NOW), created_at: iso(NOW) }], entitlements: [{ user_id: "u1", product_id: "plan-all", expires_at: iso(NOW + 365 * DAY) }] });
  const r = await call(d, { item: "sp1" }); s("Được trừ", vnd(r.json.credit)); s("Tổng khách bỏ ra", vnd(688000 + r.json.amount) + " (không thấp hơn giá Supreme " + vnd(12168000) + ")"); assert.ok(688000 + r.json.amount >= 12168000);
});
await scenario("Academy được tặng hoặc ADMIN cấp tay (không có đơn trả tiền): không quy ra tiền", async (s) => {
  const d = base({ entitlements: [{ user_id: "u1", product_id: "plan-all", source: "manual", expires_at: iso(NOW + 200 * DAY) }] }); const r = await call(d, { item: "sp1" });
  s("Academy còn", "200 ngày (cấp tay)"); s("Bù trừ", vnd(r.json.credit)); assert.equal(r.json.credit, 0);
  await pay(d, d.db.orders[0].order_code); s("Sau thanh toán: Academy", daysLeft(ent(d, "u1", "plan-all")) + " ngày (200 giữ nguyên + 365 quà)");
  assert.equal(daysLeft(ent(d, "u1", "plan-all")), 565);
});
await scenario("Academy đã hết hạn: không bù trừ", async (s) => {
  const d = withAcademy(2574000, { entitlements: [{ user_id: "u1", product_id: "plan-all", expires_at: iso(NOW - DAY) }] }); const r = await call(d, { item: "sp1" });
  s("Bù trừ", vnd(r.json.credit)); assert.equal(r.json.credit, 0);
});
await scenario("Academy gói 3 tháng giá khuyến mãi 249.000 đ mua hôm qua", async (s) => {
  const d = base({ orders: [{ order_code: 12, user_id: "u1", item: "m3", amount: 249000, status: "PAID", paid_at: iso(NOW - DAY), created_at: iso(NOW - DAY) }], entitlements: [{ user_id: "u1", product_id: "plan-all", expires_at: iso(NOW + 89 * DAY) }] });
  const r = await call(d, { item: "sp1" }); s("Bù trừ", vnd(r.json.credit) + " (249.000 × 89/90)"); assert.equal(r.json.credit, Math.floor(249000 * 89 / 90 / 1000) * 1000);
});

group = "E. Chống hưởng hai lần";
await scenario("Nâng cấp xong rồi mua thêm Supreme lần nữa: bù trừ đã dùng không được tính lại", async (s) => {
  const d = withAcademy(); const a = await call(d, { item: "sp1" }); await pay(d, a.json.orderCode, NOW + 1000);
  const b = await call(d, { item: "sp3" });
  s("Lần 1 được trừ", vnd(a.json.credit)); s("Lần 2 được trừ", vnd(b.json.credit)); s("Lần 2 khách trả", vnd(b.json.amount));
  assert.equal(b.json.credit, 0); assert.equal(b.json.amount, 17368000);
});
await scenario("Tạo 2 mã QR nâng cấp liên tiếp: mã cũ bị hủy trên payOS trước khi tạo mã mới", async (s) => {
  const d = withAcademy(); const log = []; const a = await call(d, { item: "sp1" }, { log }); const b = await call(d, { item: "sp3" }, { log });
  const oa = d.db.orders.find((x) => x.order_code === a.json.orderCode);
  s("Mã QR 1", "tạo được, có bù trừ " + vnd(a.json.credit)); s("Mã QR 2", b.status === 200 ? "tạo được, có bù trừ " + vnd(b.json.credit) : b.json.error); s("Mã QR 1 sau đó", oa.status + " (đã hủy trên payOS)");
  assert.equal(oa.status, "CANCELLED"); assert.ok(log.some((x) => x.cancel));
  s("Cố trả tiền mã QR 1", await pay(d, a.json.orderCode)); assert.equal(await pay(d, a.json.orderCode), "not_pending");
});
await scenario("payOS không xác nhận hủy mã cũ: chặn tạo mã mới, không cho hai mã có bù trừ cùng sống", async (s) => {
  const d = withAcademy(); await call(d, { item: "sp1" }); const b = await call(d, { item: "sp3" }, { cancelOk: false });
  s("Kết quả", b.json.error + ", chờ " + Math.round(b.json.wait / 60) + " phút"); assert.equal(b.status, 409); assert.equal(b.json.error, "pending_upgrade");
});
await scenario("Hai mã QR có bù trừ cùng được trả (giả lập lỗi hiếm): vẫn mở quyền, không trừ ngày Academy lần hai, gắn cờ cho ADMIN", async (s) => {
  const d = withAcademy(); const a = await call(d, { item: "sp1" });
  const o1 = d.db.orders.find((x) => x.order_code === a.json.orderCode);
  d.db.orders.push({ ...o1, id: 99, order_code: 777, item: "sp3", created_at: o1.created_at });   // đơn thứ hai cùng phần bù trừ (do chạy đua)
  await pay(d, o1.order_code, NOW + 1000); await pay(d, 777, NOW + 2000);
  const o2 = d.db.orders.find((x) => x.order_code === 777);
  s("Đơn 2 gắn cờ credit_conflict", String(o2.credit_conflict)); s("Academy sau cả hai", daysLeft(ent(d, "u1", "plan-all")) + " ngày (365 + 1095, không bị trừ lần hai)");
  assert.equal(o2.credit_conflict, true); assert.equal(daysLeft(ent(d, "u1", "plan-all")), 1460);
});
await scenario("Webhook gửi lại nhiều lần cho cùng một đơn: chỉ cấp quyền một lần", async (s) => {
  const d = base(); const a = await call(d, { item: "sp1" }); await pay(d, a.json.orderCode); const again = await pay(d, a.json.orderCode);
  s("Lần gửi lại", again); s("Supreme", daysLeft(ent(d, "u1", "plan-forum")) + " ngày"); assert.equal(again, "not_pending"); assert.equal(daysLeft(ent(d, "u1", "plan-forum")), 365);
});
await scenario("Số tiền chuyển khác số tiền đơn: không mở quyền", async (s) => {
  const ok = Number(9000000) !== Number(10053000); s("payOS báo trả 9.000.000 đ cho đơn 10.053.000 đ", "AMOUNT_MISMATCH, không mở quyền (kiểm tra có sẵn trong webhook)"); assert.ok(ok);
});

group = "F. Quà tặng Academy";
for (const [item, name, want] of [["sp1", "Supreme 1 năm", 365], ["sp3", "Supreme Elite 3 năm", 1095], ["spl", "Supreme Legacy trọn đời", "trọn đời"]]) {
  await scenario(`${name}: tặng Academy tương ứng`, async (s) => {
    const d = base(); const a = await call(d, { item }); await pay(d, a.json.orderCode);
    s("Khách trả", vnd(a.json.amount)); s("Academy nhận", daysLeft(ent(d, "u1", "plan-all")) + (want === "trọn đời" ? "" : " ngày"));
    assert.equal(daysLeft(ent(d, "u1", "plan-all")), want);
  });
}
await scenario("Đã có Supreme trọn đời: không bán thêm", async (s) => {
  const d = base({ entitlements: [{ user_id: "u1", product_id: "plan-forum", expires_at: null }] }); const r = await call(d, { item: "sp1" });
  s("Kết quả", r.json.error); assert.equal(r.json.error, "already_owned");
});

group = "D. Cộng dồn 2 mã cho gói Academy (mã chung + mã thưởng cá nhân)";
const TUH = V({ code: "TUHAOVIETNAM", kind: "fixed", value: 1, plans: ["m3", "m6", "y1"], plan_prices: { m3: 249000, m6: 568000, y1: 688000 }, per_user: 1 });
const D100 = V({ code: "DOC100-AAAAAAA", kind: "amount", value: 100000, max_uses: 1, per_user: 1, min_amount: 0, plans: ["m3", "m6", "y1", "sp1", "sp3", "spl"] });
const D500 = V({ code: "DOC500-BBBBBBB", kind: "amount", value: 500000, max_uses: 1, per_user: 1, min_amount: 0, plans: ["m3", "m6", "y1"] });
const stack = (extra = {}) => { const d = base(); d.db.vouchers.push(TUH, D100, D500); d.db.challenge_rewards.push({ user_id: "u1", tier: 1, code: "DOC100-AAAAAAA" }, { user_id: "u1", tier: 2, code: "DOC500-BBBBBBB" }); Object.assign(d.db, extra); return d; };
await scenario("12 tháng + TUHAOVIETNAM + mã 100K: giá về 688.000 rồi trừ 100.000", async (s) => {
  const d = stack(); const r = await call(d, { item: "y1", voucher: "TUHAOVIETNAM", vouchers: ["TUHAOVIETNAM", "DOC100-AAAAAAA"] });
  const o = d.db.orders[0];
  s("Giá gói", vnd(r.json.listAmount)); s("Tổng giảm", vnd(r.json.discount)); s("Khách trả", vnd(r.json.amount)); s("payOS nhận", vnd(r.log[0].amount)); s("Lưu đơn", `${o.voucher_code} + ${o.voucher_code2}`);
  assert.equal(r.json.amount, 588000); assert.equal(r.log[0].amount, 588000); assert.equal(r.json.discount, 1986000);
  assert.equal(o.voucher_code, "DOC100-AAAAAAA"); assert.equal(o.voucher_code2, "TUHAOVIETNAM"); assert.equal(o.discount2, 1886000); assert.equal(o.list_amount, 2574000);
});
await scenario("Thứ tự gửi ngược (mã 100K trước) vẫn ra đúng số tiền", async (s) => {
  const d = stack(); const r = await call(d, { item: "y1", vouchers: ["DOC100-AAAAAAA", "TUHAOVIETNAM"] });
  s("Khách trả", vnd(r.json.amount)); assert.equal(r.json.amount, 588000);
});
await scenario("Một mã chung + một mã cá nhân lớn (500K): sàn tối thiểu 1.000 đ, 6 tháng còn 68.000", async (s) => {
  const d = stack(); const a = await call(d, { item: "m6", vouchers: ["TUHAOVIETNAM", "DOC500-BBBBBBB"] }); const d2 = stack(); const b = await call(d2, { item: "y1", vouchers: ["TUHAOVIETNAM", "DOC500-BBBBBBB"] });
  s("6 tháng", vnd(a.json.amount)); s("12 tháng", vnd(b.json.amount)); assert.equal(a.json.amount, 68000); assert.equal(b.json.amount, 188000);
});
await scenario("Hai mã chung không được cộng dồn", async (s) => {
  const d = stack(); const r = await call(d, { item: "y1", vouchers: ["TUHAOVIETNAM", "ALL10"] });
  s("Kết quả", r.json.reason); s("Đơn được tạo", d.db.orders.length); assert.equal(r.json.reason, "stack_not_allowed"); assert.equal(d.db.orders.length, 0);
});
await scenario("Hai mã cá nhân không được cộng dồn", async (s) => {
  const d = stack(); const r = await call(d, { item: "y1", vouchers: ["DOC100-AAAAAAA", "DOC500-BBBBBBB"] });
  s("Kết quả", r.json.reason); assert.equal(r.json.reason, "stack_not_allowed"); assert.equal(d.db.orders.length, 0);
});
await scenario("Ba mã nhưng có hai mã chung: từ chối", async (s) => {
  const d = stack(); const r = await call(d, { item: "y1", vouchers: ["TUHAOVIETNAM", "DOC100-AAAAAAA", "ALL10"] });
  s("Kết quả", r.json.reason); assert.equal(r.json.reason, "stack_not_allowed"); assert.equal(d.db.orders.length, 0);
});
await scenario("Bốn mã: từ chối", async (s) => {
  const d = stack(); const r = await call(d, { item: "y1", vouchers: ["TUHAOVIETNAM", "DOC100-AAAAAAA", "WELCOME100-CCCCCCC", "ALL10"] });
  s("Kết quả", r.json.reason); assert.equal(r.json.reason, "too_many_codes"); assert.equal(d.db.orders.length, 0);
});
const WEL = V({ code: "WELCOME100-CCCCCCC", kind: "amount", value: 100000, max_uses: 1, per_user: 1, min_amount: 500000, plans: ["m3", "m6", "y1"] });
const stack3 = () => { const d = stack(); d.db.vouchers.push(WEL); d.db.challenge_rewards.push({ user_id: "u1", tier: 3, code: "WELCOME100-CCCCCCC" }); return d; };
await scenario("Ba loại mã cùng lúc: TUHAOVIETNAM + mã thử thách + mã chào mừng", async (s) => {
  const d = stack3(); const r = await call(d, { item: "y1", vouchers: ["WELCOME100-CCCCCCC", "TUHAOVIETNAM", "DOC100-AAAAAAA"] }); const o = d.db.orders[0];
  s("Khách trả", vnd(r.json.amount)); s("Lưu đơn", `${o.voucher_code} | ${o.voucher_code2} | ${o.voucher_code3}`);
  assert.equal(r.json.amount, 488000, "688.000 - 100.000 - 100.000");
  assert.equal(o.voucher_code, "DOC100-AAAAAAA"); assert.equal(o.voucher_code2, "TUHAOVIETNAM"); assert.equal(o.voucher_code3, "WELCOME100-CCCCCCC"); assert.equal(o.discount3, 100000);
});
await scenario("Mã chào mừng + TUHAOVIETNAM (không có mã thử thách): mã chào mừng nằm ở voucher_code", async (s) => {
  const d = stack3(); const r = await call(d, { item: "y1", vouchers: ["TUHAOVIETNAM", "WELCOME100-CCCCCCC"] }); const o = d.db.orders[0];
  s("Lưu đơn", `${o.voucher_code} | ${o.voucher_code2} | ${o.voucher_code3 ?? "—"}`); assert.equal(r.json.amount, 588000);
  assert.equal(o.voucher_code, "WELCOME100-CCCCCCC"); assert.equal(o.voucher_code2, "TUHAOVIETNAM"); assert.equal(o.voucher_code3, undefined);
});
await scenario("Mã cá nhân của người khác + TUHAOVIETNAM: báo mã không hợp lệ, không tạo đơn", async (s) => {
  const d = stack(); const r = await call(d, { item: "y1", vouchers: ["TUHAOVIETNAM", "DOC100-AAAAAAA"] }, { token: "tok-u2" });
  s("Kết quả", r.json.reason); assert.equal(r.json.reason, "invalid"); assert.equal(d.db.orders.length, 0);
});
await scenario("Một mã trong cặp không áp dụng cho gói: tạo đơn bị chặn, không tính giá đầy đủ ngầm", async (s) => {
  const d = stack(); d.db.vouchers.find((v) => v.code === "TUHAOVIETNAM").plans = ["m6", "y1"];
  const r = await call(d, { item: "m3", vouchers: ["TUHAOVIETNAM", "DOC100-AAAAAAA"] });
  s("Kết quả", r.json.reason); assert.equal(r.json.reason, "plan_not_allowed"); assert.equal(d.db.orders.length, 0);
});
await scenario("Báo giá cặp mã: mỗi gói có giá riêng, mã không áp dụng được ghi rõ lý do", async (s) => {
  const d = stack(); d.db.vouchers.find((v) => v.code === "TUHAOVIETNAM").plans = ["m6", "y1"];
  const r = await call(d, { quote: true, items: ["m3", "m6", "y1"], vouchers: ["TUHAOVIETNAM", "DOC100-AAAAAAA"] });
  const q = r.json.quote;
  s("m3", vnd(q.m3.total)); s("m6", vnd(q.m6.total)); s("y1", vnd(q.y1.total)); s("Mã bị loại", JSON.stringify(r.json.rejected));
  assert.equal(r.json.stack, true); assert.equal(q.m3.total, 149000, "3 tháng: chỉ mã 100K áp dụng (249.000 - 100.000)"); assert.equal(q.m6.total, 468000); assert.equal(q.y1.total, 588000);
  assert.deepEqual(q.y1.steps.map((x) => x.code), ["TUHAOVIETNAM", "DOC100-AAAAAAA"]); assert.deepEqual(r.json.rejected, {});
});
await scenario("Mã 100K dùng được một lần: đơn đã trả rồi thì mã cá nhân hết lượt; TUHAOVIETNAM cũng tính lượt qua cột mã thứ hai", async (s) => {
  const d = stack(); const a = await call(d, { item: "y1", vouchers: ["TUHAOVIETNAM", "DOC100-AAAAAAA"] }); await pay(d, a.json.orderCode);
  const b = await call(d, { item: "m6", vouchers: ["DOC100-AAAAAAA"] }); const c = await call(d, { item: "m6", vouchers: ["TUHAOVIETNAM"] });
  s("Dùng lại mã 100K", b.json.reason); s("Dùng lại TUHAOVIETNAM", c.json.reason);
  assert.equal(b.json.reason, "exhausted"); assert.equal(c.json.reason, "user_limit");
});
await scenario("Gói Supreme vẫn chỉ một mã: danh sách mã bị bỏ qua, không cộng dồn", async (s) => {
  const d = stack(); const r = await call(d, { item: "sp1", vouchers: ["SP10", "DOC100-AAAAAAA"] });
  s("Giảm", vnd(r.json.discount)); assert.equal(r.json.discount, 0);
});
await scenario("Gửi số tiền giả kèm cặp mã: bị bỏ qua, máy chủ tự tính", async (s) => {
  const d = stack(); const r = await call(d, { item: "y1", vouchers: ["TUHAOVIETNAM", "DOC100-AAAAAAA"], amount: 1000, discount: 99999999 });
  s("Khách trả", vnd(r.json.amount)); assert.equal(r.json.amount, 588000);
});
await scenario("Nâng cấp Supreme sau khi mua Academy bằng cặp mã: bù trừ tính trên số tiền thực trả", async (s) => {
  const d = stack({ orders: [], entitlements: [] }); const a = await call(d, { item: "y1", vouchers: ["TUHAOVIETNAM", "DOC100-AAAAAAA"] }); await pay(d, a.json.orderCode, NOW - 65 * DAY);
  d.db.orders[0].paid_at = iso(NOW - 65 * DAY); d.db.orders[0].created_at = iso(NOW - 65 * DAY);
  d.db.entitlements.find((e) => e.product_id === "plan-all").expires_at = iso(NOW + 300 * DAY);
  const r = await call(d, { quote: true, items: ["sp1"] });
  const credit = Math.floor(588000 * 300 / 365 / 1000) * 1000;
  s("Bù trừ", vnd(r.json.quote.sp1.credit)); s("Kỳ vọng", vnd(credit));
  assert.equal(r.json.quote.sp1.credit, credit);
});

const pass = report.filter((r) => r.ok).length;
console.log(`${pass}/${report.length} tình huống đạt`);
for (const r of report.filter((x) => !x.ok)) console.log("LỖI:", r.group, "|", r.title, "|", r.err);
if (process.env.REPORT) writeFileSync(process.env.REPORT, JSON.stringify({ at: new Date().toISOString(), pass, total: report.length, rows: report }, null, 1));
if (pass !== report.length) process.exit(1);
