// Chạy: node --experimental-strip-types supabase/tests/paypal.test.mjs
import assert from "node:assert/strict";
import * as pp from "../functions/paypal-pay/index.ts";

const T = (iso) => new Date(iso).getTime();
const offer = { id: 1, promo_end: "2026-12-31", promo_cap: 100, usd_m3_sale: 39, usd_m3_list: 79, usd_m6_sale: 69, usd_m6_list: null, usd_y1_sale: 99, usd_y1_list: 199 };
// --- giá USD do máy chủ ---
assert.equal(pp.usdPlanAmount("y1", offer, 10, T("2026-12-20T10:00:00+07:00")), 99);
assert.equal(pp.usdPlanAmount("y1", offer, 100, T("2026-12-20T10:00:00+07:00")), 199, "hết suất -> niêm yết");
assert.equal(pp.usdPlanAmount("y1", offer, 0, T("2027-01-01T00:00:01+07:00")), 199, "quá hạn -> niêm yết");
assert.equal(pp.usdPlanAmount("m6", offer, 0, T("2027-02-01T00:00:00+07:00")), 69, "không có niêm yết -> vẫn giá bán");
assert.equal(pp.usdPlanAmount("y1", { ...offer, promo_end: null }, 9999), 99, "chưa đặt hạn -> giá bán");
assert.throws(() => pp.usdPlanAmount("zzz", offer, 0));
assert.equal(pp.paypalBase("live"), "https://api-m.paypal.com");
assert.equal(pp.paypalBase(undefined), "https://api-m.sandbox.paypal.com");
assert.equal(pp.paypalBase("Live"), "https://api-m.sandbox.paypal.com", "chỉ đúng chữ 'live' mới thu tiền thật");
assert.equal(pp.pickApproveUrl([{ rel: "self", href: "x" }, { rel: "payer-action", href: "https://p/pa" }]), "https://p/pa");
assert.equal(pp.pickApproveUrl([{ rel: "approve", href: "https://p/a" }, { rel: "payer-action", href: "https://p/pa" }]), "https://p/a");
assert.equal(pp.pickApproveUrl(undefined), "");
const now = Date.now();
assert.equal(new Date(pp.newExpiry(null, 365, now)).getTime(), now + 365 * 864e5);
assert.equal(new Date(pp.newExpiry(new Date(now + 10 * 864e5).toISOString(), 90, now)).getTime(), now + 100 * 864e5, "cộng dồn");
assert.equal(new Date(pp.newExpiry(new Date(now - 864e5).toISOString(), 90, now)).getTime(), now + 90 * 864e5, "hết hạn thì tính từ nay");
const okOrder = (code, amt, extra = {}) => ({ status: "COMPLETED", purchase_units: [{ reference_id: String(code), payments: { captures: [{ status: "COMPLETED", amount: { currency_code: "USD", value: amt.toFixed(2) }, ...extra }] } }] });
assert.equal(pp.checkCapture(okOrder(5, 99), { orderCode: 5, amount: 99 }).state, "completed");
assert.equal(pp.checkCapture(okOrder(6, 99), { orderCode: 5, amount: 99 }).state, "mismatch");
assert.equal(pp.checkCapture(okOrder(5, 9), { orderCode: 5, amount: 99 }).state, "mismatch");
assert.equal(pp.checkCapture({ status: "COMPLETED", purchase_units: [{ reference_id: "5", payments: { captures: [{ status: "COMPLETED", amount: { currency_code: "EUR", value: "99.00" } }] } }] }, { orderCode: 5, amount: 99 }).state, "mismatch", "sai loại tiền");
assert.equal(pp.checkCapture({ status: "COMPLETED", purchase_units: [{ reference_id: "5", payments: { captures: [{ status: "PENDING", amount: { currency_code: "USD", value: "99.00" } }] } }] }, { orderCode: 5, amount: 99 }).state, "pending");
assert.equal(pp.checkCapture({ status: "APPROVED", purchase_units: [{}] }, { orderCode: 5, amount: 99 }).state, "pending");
assert.equal(pp.checkCapture({ status: "COMPLETED", purchase_units: [{ reference_id: "5", payments: { captures: [{ status: "DECLINED" }] } }] }, { orderCode: 5, amount: 99 }).state, "declined");

// --- CSDL giả (đủ cho các truy vấn của hàm) ---
function makeDb(init, opts = {}) {
  const db = { offer: [{ ...offer, promo_end: null }], products: [], entitlements: [], orders: [], admins: [{ email: "a@b.c" }, { email: "x@y.z" }], ...init };
  const client = {
    auth: { getUser: async (t) => (t === "tok-u1" ? { data: { user: { id: "u1", email: "a@b.c" } }, error: null } : t === "tok-u2" ? { data: { user: { id: "u2", email: "x@y.z" } }, error: null } : { data: null, error: { message: "bad" } }) },
    from(table) {
      const rows = db[table]; const st = { f: [], op: "select", payload: null, head: false, count: false, ret: false, conflict: null };
      const run = () => {
        const m = rows.filter((r) => st.f.every(([k, v, op]) => (op === "ilike" ? String(r[k]).toLowerCase() === String(v).toLowerCase() : op ? String(r[k]) >= String(v) : r[k] === v)));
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
        ilike(k, v) { st.f.push([k, v, "ilike"]); return q; },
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
// --- PayPal giả ---
function makePayPal(cfg = {}) {
  const calls = []; const orders = new Map(); let n = 0;
  const fetch = async (url, init = {}) => {
    const u = new URL(url); const body = init.body && init.body.startsWith("{") ? JSON.parse(init.body) : init.body;
    calls.push({ path: u.pathname, host: u.host, method: init.method || "GET", headers: init.headers, body });
    const J = (s, d) => new Response(JSON.stringify(d), { status: s });
    if (u.pathname === "/v1/oauth2/token") return cfg.authFail ? J(401, { error: "invalid_client" }) : J(200, { access_token: "AT" });
    if (u.pathname === "/v2/checkout/orders" && init.method === "POST") {
      if (cfg.rejectRich && body.application_context.brand_name) return J(422, { details: [{ issue: "INVALID" }] });
      if (cfg.createFail) return J(400, { message: "no" });
      const id = "PPORDER" + ++n; orders.set(id, { id, status: "CREATED", unit: body.purchase_units[0] });
      return J(201, { id, links: [{ rel: "self", href: "x" }, { rel: cfg.rel || "approve", href: "https://www.sandbox.paypal.com/checkoutnow?token=" + id }] });
    }
    const m = u.pathname.match(/^\/v2\/checkout\/orders\/([A-Z0-9]+)(\/capture)?$/);
    if (m) {
      const o = orders.get(m[1]); if (!o) return J(404, { name: "RESOURCE_NOT_FOUND" });
      const full = () => ({ id: o.id, status: o.status, purchase_units: [{ reference_id: o.unit.reference_id, payments: o.cap ? { captures: [o.cap] } : undefined }] });
      if (m[2]) {
        if (o.status === "COMPLETED") return J(422, { name: "UNPROCESSABLE_ENTITY", details: [{ issue: "ORDER_ALREADY_CAPTURED" }] });
        if (cfg.captureFail) return J(422, { name: "UNPROCESSABLE_ENTITY", details: [{ issue: cfg.captureFail === true ? "INSTRUMENT_DECLINED" : cfg.captureFail }] });
        const amt = cfg.wrongAmount ? "1.00" : o.unit.amount.value;
        o.cap = { status: cfg.capStatus || "COMPLETED", amount: { currency_code: "USD", value: amt } }; o.status = o.cap.status === "DECLINED" ? "APPROVED" : "COMPLETED";
        return J(201, full());
      }
      return J(200, full());
    }
    return J(404, {});
  };
  return { fetch, calls, orders };
}
const env = (o = {}) => (k) => ({ SUPABASE_URL: "u", SUPABASE_SERVICE_ROLE_KEY: "k", PAYPAL_CLIENT_ID: "cid", PAYPAL_CLIENT_SECRET: "sec", ...o })[k];
const req = (body, tok = "tok-u1", method = "POST") => new Request("https://x/f", { method, headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: method === "POST" ? JSON.stringify(body) : undefined });
const call = async (body, ctx, tok) => { const r = await pp.handler(req(body, tok), { env: ctx.env || env(), fetch: ctx.pay.fetch, createClient: () => ctx.client }); return { status: r.status, body: await r.json() }; };
const mk = (init, opts, payCfg, envO) => { const d = makeDb(init, opts); return { ...d, pay: makePayPal(payCfg), env: env(envO) }; };

// 1) chưa đăng nhập / sai phương thức / OPTIONS / action sai
{ const c = mk(); let r = await call({ action: "create", item: "y1" }, c, "bad"); assert.equal(r.status, 401);
  r = await call({ action: "zzz" }, c); assert.equal(r.status, 400);
  const o = await pp.handler(req({}, "x", "OPTIONS"), { env: env(), fetch: c.pay.fetch, createClient: () => c.client }); assert.equal(o.status, 204);
  const g = await pp.handler(new Request("https://x/f", { method: "GET" }), { env: env(), fetch: c.pay.fetch, createClient: () => c.client }); assert.equal(g.status, 405); }

// 2) tạo đơn gói 12 tháng: giá máy chủ (không tin trình duyệt), ghi đơn USD/paypal
{ const c = mk(); const r = await call({ action: "create", item: "y1", amount: 1 }, c);
  assert.equal(r.status, 200); assert.equal(r.body.amount, 99); assert.match(r.body.approveUrl, /^https:\/\/www\.sandbox\.paypal\.com\//);
  const o = c.db.orders[0]; assert.equal(o.currency, "USD"); assert.equal(o.provider, "paypal"); assert.equal(o.status, "PENDING"); assert.equal(o.amount, 99); assert.ok(o.provider_ref.startsWith("PPORDER"));
  const cr = c.pay.calls.find((x) => x.path === "/v2/checkout/orders"); assert.equal(cr.body.purchase_units[0].amount.value, "99.00"); assert.equal(cr.body.purchase_units[0].amount.currency_code, "USD");
  assert.equal(cr.body.purchase_units[0].reference_id, String(o.order_code)); assert.ok(cr.headers["PayPal-Request-Id"]);
  assert.ok(c.pay.calls.every((x) => x.host === "api-m.sandbox.paypal.com"), "mặc định là sandbox"); }
// live chỉ khi PAYPAL_ENV=live
{ const c = mk({}, {}, {}, { PAYPAL_ENV: "live" }); await call({ action: "create", item: "m3" }, c); assert.ok(c.pay.calls.every((x) => x.host === "api-m.paypal.com")); }
// CHẾ ĐỘ THỬ (sandbox): người thường bị chặn, không tạo đơn; ADMIN vẫn thử được và đơn được đánh dấu sandbox
{ const c = mk({ admins: [] }); const r = await call({ action: "create", item: "y1" }, c); assert.equal(r.status, 403); assert.equal(r.body.error, "paypal_test_mode"); assert.equal(c.db.orders.length, 0, "không tạo đơn thử cho khách thường");
  const r2 = await call({ action: "capture", orderCode: 1, token: "PPORDER1" }, c); assert.equal(r2.status, 403, "không chốt được đơn thử"); }
{ const c = mk(); await call({ action: "create", item: "y1" }, c); assert.equal(c.db.orders[0].sandbox, true, "đơn thử của ADMIN được đánh dấu"); }
{ const c = mk({ admins: [] }, {}, {}, { PAYPAL_ENV: "live" }); const r = await call({ action: "create", item: "y1" }, c); assert.equal(r.status, 200, "live: khách thường mua bình thường"); assert.equal(c.db.orders[0].sandbox, undefined); }
// giá niêm yết khi hết hạn
{ const c = mk({ offer: [{ ...offer, promo_end: "2020-01-01" }] }); const r = await call({ action: "create", item: "y1" }, c); assert.equal(r.body.amount, 199); }
// tài liệu lẻ
{ const c = mk({ products: [{ id: "d1", title_en: "Doc", price_usd: 12, active: true }, { id: "d2", price_usd: null, active: true }, { id: "d3", price_usd: 5, active: false }] });
  let r = await call({ action: "create", item: "prod:d1" }, c); assert.equal(r.body.amount, 12);
  r = await call({ action: "create", item: "prod:d2" }, c); assert.equal(r.status, 400);
  r = await call({ action: "create", item: "prod:d3" }, c); assert.equal(r.status, 400);
  r = await call({ action: "create", item: "prod:none" }, c); assert.equal(r.status, 400);
  r = await call({ action: "create", item: "hack" }, c); assert.equal(r.status, 400);
  c.db.entitlements.push({ user_id: "u1", product_id: "d1", expires_at: null });
  r = await call({ action: "create", item: "prod:d1" }, c); assert.equal(r.status, 409); }
// PayPal từ chối bản đầy đủ -> thử bản tối giản; rel payer-action; lỗi tạo đơn
{ const c = mk({}, {}, { rejectRich: true }); const r = await call({ action: "create", item: "m3" }, c); assert.equal(r.status, 200); assert.equal(c.pay.calls.filter((x) => x.path === "/v2/checkout/orders").length, 2); }
{ const c = mk({}, {}, { rel: "payer-action" }); const r = await call({ action: "create", item: "m3" }, c); assert.equal(r.status, 200); }
{ const c = mk({}, {}, { createFail: true }); const r = await call({ action: "create", item: "m3" }, c); assert.equal(r.status, 502); assert.equal(c.db.orders[0].status, "CREATE_FAILED"); }
{ const c = mk({}, {}, { authFail: true }); const r = await call({ action: "create", item: "m3" }, c); assert.equal(r.status, 500); assert.equal(r.body.error, "server"); }
{ const c = mk({}, { failInsert: true }); const r = await call({ action: "create", item: "m3" }, c); assert.equal(r.status, 500); assert.equal(c.pay.calls.length, 0, "chưa ghi được đơn thì không gọi PayPal"); }

// 3) chốt thanh toán: luồng đúng
const created = async (c, item = "y1") => { const r = await call({ action: "create", item }, c); const o = c.db.orders.at(-1); return { code: o.order_code, id: o.provider_ref, r }; };
{ const c = mk(); const { code, id } = await created(c);
  const r = await call({ action: "capture", orderCode: code, token: id }, c); assert.deepEqual(r.body, { status: "paid" });
  assert.equal(c.db.orders[0].status, "PAID"); const e = c.db.entitlements.find((x) => x.product_id === "plan-all");
  assert.equal(e.user_id, "u1"); assert.equal(e.source, "paypal"); assert.ok(Math.abs(new Date(e.expires_at).getTime() - (Date.now() + 365 * 864e5)) < 5000);
  const cap = c.pay.calls.find((x) => x.path.endsWith("/capture")); assert.equal(cap.headers["PayPal-Request-Id"], "capture-" + code);
  // bấm lần hai: không cấp thêm, vẫn paid
  const r2 = await call({ action: "capture", orderCode: code, token: id }, c); assert.equal(r2.body.status, "paid"); assert.equal(c.db.entitlements.length, 1); }
// cộng dồn khi còn hạn
{ const c = mk({ entitlements: [{ user_id: "u1", product_id: "plan-all", source: "payos", expires_at: new Date(Date.now() + 30 * 864e5).toISOString() }] }); const { code, id } = await created(c, "m3");
  await call({ action: "capture", orderCode: code, token: id }, c); assert.ok(Math.abs(new Date(c.db.entitlements[0].expires_at).getTime() - (Date.now() + 120 * 864e5)) < 5000); }
// tài liệu lẻ được mở đúng sản phẩm
{ const c = mk({ products: [{ id: "d1", title_en: "Doc", price_usd: 12, active: true }] }); const { code, id } = await created(c, "prod:d1");
  await call({ action: "capture", orderCode: code, token: id }, c); const e = c.db.entitlements.find((x) => x.product_id === "d1"); assert.ok(e && e.expires_at === null); }
// đã chốt trước đó (tải lại trang): lấy đơn để đối chiếu, không báo lỗi
{ const c = mk(); const { code, id } = await created(c); await c.pay.fetch("https://api-m.sandbox.paypal.com/v2/checkout/orders/" + id + "/capture", { method: "POST", body: "{}" });
  const r = await call({ action: "capture", orderCode: code, token: id }, c); assert.equal(r.body.status, "paid"); assert.equal(c.db.orders[0].status, "PAID"); }
// 4) an toàn: đơn của người khác, token sai, đơn không phải paypal, đơn không còn PENDING
{ const c = mk(); const { code, id } = await created(c);
  assert.equal((await call({ action: "capture", orderCode: code, token: id }, c, "tok-u2")).status, 404, "người khác không chốt được đơn của mình");
  assert.equal((await call({ action: "capture", orderCode: code, token: "OTHERTOKEN1" }, c)).status, 404, "token không khớp");
  assert.equal((await call({ action: "capture", orderCode: "abc", token: id }, c)).status, 400);
  assert.equal((await call({ action: "capture", orderCode: code, token: "../x" }, c)).status, 400);
  c.db.orders[0].provider = "payos"; assert.equal((await call({ action: "capture", orderCode: code, token: id }, c)).status, 404); c.db.orders[0].provider = "paypal";
  c.db.orders[0].status = "AMOUNT_MISMATCH"; assert.equal((await call({ action: "capture", orderCode: code, token: id }, c)).status, 409);
  assert.equal(c.db.entitlements.length, 0); }
// 5) sai số tiền / bị từ chối / chưa xong / lỗi PayPal
{ const c = mk({}, {}, { wrongAmount: true }); const { code, id } = await created(c); const r = await call({ action: "capture", orderCode: code, token: id }, c);
  assert.equal(r.status, 409); assert.equal(r.body.status, "issue"); assert.equal(c.db.orders[0].status, "AMOUNT_MISMATCH"); assert.equal(c.db.entitlements.length, 0); }
{ const c = mk({}, {}, { capStatus: "DECLINED" }); const { code, id } = await created(c); const r = await call({ action: "capture", orderCode: code, token: id }, c);
  assert.equal(r.body.status, "declined"); assert.equal(c.db.entitlements.length, 0); }
{ const c = mk({}, {}, { capStatus: "PENDING" }); const { code, id } = await created(c); const r = await call({ action: "capture", orderCode: code, token: id }, c);
  assert.equal(r.body.status, "pending"); assert.equal(c.db.orders[0].status, "PENDING"); assert.equal(c.db.entitlements.length, 0); }
{ const c = mk({}, {}, { captureFail: "ORDER_NOT_APPROVED" }); const { code, id } = await created(c); const r = await call({ action: "capture", orderCode: code, token: id }, c);
  assert.equal(r.status, 502); assert.equal(r.body.status, "error"); assert.equal(r.body.detail, "ORDER_NOT_APPROVED"); assert.equal(c.db.orders[0].status, "PENDING", "đơn vẫn có thể thử lại"); }
{ const c = mk({}, {}, { captureFail: true }); const { code, id } = await created(c); const r = await call({ action: "capture", orderCode: code, token: id }, c);
  assert.equal(r.body.status, "declined"); assert.equal(c.db.entitlements.length, 0); }
// 5b) sync: đơn đã được PayPal chốt nhưng web chưa mở khóa (khách đóng trang) -> mở khóa; đơn chưa duyệt -> không đụng; đơn người khác -> không đụng
{ const c = mk(); const a = await created(c); const b = await created(c, "m3");
  await c.pay.fetch("https://api-m.sandbox.paypal.com/v2/checkout/orders/" + a.id + "/capture", { method: "POST", body: "{}" });   // chỉ đơn a được duyệt và chốt ở PayPal
  const r = await call({ action: "sync" }, c); assert.deepEqual(r.body, { status: "synced", paid: 1, waiting: 0, error: "" });
  assert.equal(c.db.orders[0].status, "PAID"); assert.equal(c.db.orders[1].status, "PENDING"); assert.equal(c.db.entitlements.length, 1);
  const r2 = await call({ action: "sync" }, c); assert.equal(r2.body.paid, 0, "chạy lại không cấp thêm"); assert.equal(c.db.entitlements.length, 1);
  const r3 = await call({ action: "sync" }, c, "tok-u2"); assert.equal(r3.body.paid, 0); }
{ const c = mk({}, {}, { capStatus: "PENDING" }); const a = await created(c); await c.pay.fetch("https://api-m.sandbox.paypal.com/v2/checkout/orders/" + a.id + "/capture", { method: "POST", body: "{}" });
  const r = await call({ action: "sync" }, c); assert.deepEqual(r.body, { status: "synced", paid: 0, waiting: 1, error: "" }); assert.equal(c.db.entitlements.length, 0); }
{ const c = mk({}, { failUpsert: true }); const a = await created(c); await c.pay.fetch("https://api-m.sandbox.paypal.com/v2/checkout/orders/" + a.id + "/capture", { method: "POST", body: "{}" });
  const r = await call({ action: "sync" }, c); assert.equal(r.body.paid, 0); assert.match(r.body.error, /grant_failed/); assert.equal(c.db.orders[0].status, "PENDING"); }
{ const c = mk(); const r = await call({ action: "sync" }, c); assert.equal(r.body.status, "synced"); assert.equal(c.pay.calls.length, 0, "không có đơn chờ thì không gọi PayPal"); }
// 6) cấp quyền lỗi -> hoàn đơn về PENDING để lần sau cấp lại (không mất tiền khách)
{ const o = { failUpsert: true }; const c = mk({}, o); const { code, id } = await created(c); const r = await call({ action: "capture", orderCode: code, token: id }, c);
  assert.equal(r.status, 500); assert.equal(c.db.orders[0].status, "PENDING"); assert.equal(c.db.orders[0].paid_at, null);
  o.failUpsert = false; const r2 = await call({ action: "capture", orderCode: code, token: id }, c);   // thử lại: PayPal báo ORDER_ALREADY_CAPTURED -> vẫn cấp quyền
  assert.equal(r2.body.status, "paid"); assert.equal(c.db.entitlements.length, 1); assert.equal(c.db.orders[0].status, "PAID"); }
console.log("paypal tests OK");

// === MÃ GIẢM GIÁ USD (thử thách quốc tế, SQL v39) ===
{
  const V = (o = {}) => ({ code: "USD20-AAAAAAA", kind: "amount", value: 20, min_amount: 70, plans: ["m3", "m6", "y1"], expires_at: new Date(Date.now() + 864e5).toISOString(), active: true, currency: "USD", max_uses: 1, per_user: 1, ...o });
  const ctx = (o = {}) => ({ item: "y1", base: 99, personal: true, used: 0, usedByUser: 0, ...o });
  // hàm thuần
  assert.deepEqual(pp.checkUsdVoucher(V(), ctx()), { ok: true, discount: 20, total: 79 });
  assert.equal(pp.checkUsdVoucher(V(), ctx({ item: "m6", base: 69 })).reason, "min_amount", "đơn 69 USD chưa đủ mốc 70");
  assert.equal(pp.checkUsdVoucher(V({ value: 100, min_amount: 500 }), ctx()).reason, "min_amount", "mã 100 USD cần đơn từ 500");
  assert.equal(pp.checkUsdVoucher(V({ currency: "VND" }), ctx()).reason, "invalid", "mã VND không dùng trên PayPal");
  assert.equal(pp.checkUsdVoucher(V(), ctx({ personal: false })).reason, "invalid", "mã của người khác / mã chung bị từ chối");
  assert.equal(pp.checkUsdVoucher(V({ expires_at: new Date(Date.now() - 1).toISOString() }), ctx()).reason, "expired");
  assert.equal(pp.checkUsdVoucher(V(), ctx({ used: 1 })).reason, "exhausted");
  assert.equal(pp.checkUsdVoucher(V({ max_uses: null }), ctx({ usedByUser: 1 })).reason, "user_limit");
  assert.equal(pp.checkUsdVoucher(V({ plans: ["m3"] }), ctx()).reason, "plan_not_allowed");
  assert.equal(pp.checkUsdVoucher(V({ active: false }), ctx()).reason, "invalid");
  assert.equal(pp.checkUsdVoucher(V({ kind: "percent" }), ctx()).reason, "invalid");
  assert.deepEqual(pp.checkUsdVoucher(V({ value: 500, min_amount: 0 }), ctx({ base: 99 })), { ok: true, discount: 98, total: 1 }, "luôn còn tối thiểu 1 USD");
  assert.equal(pp.checkUsdVoucher(null, ctx()).reason, "invalid");
  assert.equal(pp.checkUsdVoucher(V(), ctx({ item: "prod:x" })).reason, "plan_not_allowed");

  const base = (extra = {}) => ({ vouchers: [V()], challenge_rewards: [{ user_id: "u1", code: "USD20-AAAAAAA" }], voucher_tries: [], ...extra });
  const live = { PAYPAL_ENV: "live" };
  // quote: xem giá, không tạo đơn, không gọi PayPal
  { const c = mk(base(), {}, {}, live); const r = await call({ action: "quote", item: "y1", voucher: "usd20-aaaaaaa" }, c);
    assert.equal(r.status, 200); assert.deepEqual(r.body, { amount: 99, total: 79, discount: 20, code: "USD20-AAAAAAA", valid: true });
    assert.equal(c.db.orders.length, 0); assert.equal(c.pay.calls.length, 0, "quote không gọi PayPal"); }
  { const c = mk(base(), {}, {}, live); const r = await call({ action: "quote", item: "m6", voucher: "USD20-AAAAAAA" }, c);
    assert.equal(r.body.valid, false); assert.equal(r.body.reason, "min_amount"); assert.equal(r.body.total, 69); }
  { const c = mk(base(), {}, {}, live); const r = await call({ action: "quote", item: "y1" }, c); assert.deepEqual(r.body, { amount: 99, total: 99, discount: 0 }); }
  // tạo đơn có mã: PayPal nhận số tiền SAU giảm, đơn lưu mã và số giảm
  { const c = mk(base(), {}, {}, live); const r = await call({ action: "create", item: "y1", voucher: "USD20-AAAAAAA", amount: 1 }, c);
    assert.equal(r.status, 200); assert.equal(r.body.amount, 79); assert.equal(r.body.discount, 20); assert.equal(r.body.listPrice, 99);
    const o = c.db.orders[0]; assert.equal(o.amount, 79); assert.equal(o.voucher_code, "USD20-AAAAAAA"); assert.equal(o.discount, 20);
    const cr = c.pay.calls.find((x) => x.path === "/v2/checkout/orders"); assert.equal(cr.body.purchase_units[0].amount.value, "79.00");
    // chốt đơn: đối chiếu theo số tiền sau giảm
    const cap = await call({ action: "capture", orderCode: o.order_code, token: o.provider_ref }, c); assert.equal(cap.body.status, "paid"); assert.equal(c.db.orders[0].status, "PAID");
    // mã đã dùng: lần sau bị từ chối và KHÔNG tạo đơn mới
    const again = await call({ action: "create", item: "y1", voucher: "USD20-AAAAAAA" }, c); assert.equal(again.status, 400); assert.equal(again.body.reason, "exhausted"); assert.equal(c.db.orders.length, 1); }
  // mã sai / của người khác: không tạo đơn
  { const c = mk(base(), {}, {}, live); const r = await call({ action: "create", item: "y1", voucher: "NOPE" }, c); assert.equal(r.status, 400); assert.equal(r.body.reason, "invalid"); assert.equal(c.db.orders.length, 0); assert.equal(c.db.voucher_tries.length, 1, "ghi lượt dò mã"); }
  { const c = mk(base({ challenge_rewards: [{ user_id: "u2", code: "USD20-AAAAAAA" }] }), {}, {}, live); const r = await call({ action: "create", item: "y1", voucher: "USD20-AAAAAAA" }, c); assert.equal(r.status, 400); assert.equal(c.db.orders.length, 0, "mã của người khác không dùng được"); }
  // mã VND không áp trên PayPal
  { const c = mk(base({ vouchers: [V({ currency: "VND", code: "DOC100-AAAAAAA" })], challenge_rewards: [{ user_id: "u1", code: "DOC100-AAAAAAA" }] }), {}, {}, live); const r = await call({ action: "create", item: "y1", voucher: "DOC100-AAAAAAA" }, c); assert.equal(r.status, 400); assert.equal(c.db.orders.length, 0); }
  // sản phẩm lẻ không nhận mã
  { const c = mk(base({ products: [{ id: "p1", title_en: "Doc", price_usd: 10, active: true }] }), {}, {}, live); const r = await call({ action: "create", item: "prod:p1", voucher: "USD20-AAAAAAA" }, c); assert.equal(r.status, 400); assert.equal(r.body.reason, "plan_not_allowed"); assert.equal(c.db.orders.length, 0); }
  // chống dò mã: 10 lần sai thì khoá
  { const c = mk(base({ voucher_tries: Array.from({ length: 10 }, () => ({ user_id: "u1" })) }), {}, {}, live); const r = await call({ action: "quote", item: "y1", voucher: "USD20-AAAAAAA" }, c); assert.equal(r.body.valid, false); assert.equal(r.body.reason, "too_many"); }
  // chưa có SQL v39 (không có bảng thưởng): mã không dùng được, đơn không mã vẫn chạy
  { const c = mk({ vouchers: [V()], voucher_tries: [] }, {}, {}, live); delete c.db.challenge_rewards; const r = await call({ action: "create", item: "y1" }, c); assert.equal(r.status, 200); assert.equal(r.body.amount, 99); }
}
console.log("paypal: mã USD OK");
