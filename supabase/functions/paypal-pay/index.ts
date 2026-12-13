// WISTONE CAPITAL: thanh toán PayPal (USD) cho khách nói tiếng Anh. MỘT hàm, hai việc:
//   action "create"  : tạo đơn PayPal với GIÁ DO MÁY CHỦ quyết định, trả đường dẫn để khách sang PayPal trả tiền (thẻ hoặc tài khoản PayPal).
//   action "quote"   : xem giá sau khi nhập mã giảm giá USD (không tạo đơn).
//   action "capture" : sau khi khách quay về, máy chủ CHỐT thanh toán với PayPal, đối chiếu số tiền, rồi mới mở khóa quyền xem.
// Tiền chỉ bị trừ khi bước capture thành công, nên khách đóng trang giữa chừng thì không bị trừ.
// Secrets cần đặt trong Supabase: PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET. PAYPAL_ENV = "live" để thu tiền thật; bất kỳ giá trị khác (hoặc bỏ trống) = sandbox thử nghiệm.
// Tùy chọn: SITE_URL. Deploy với "Verify JWT" TẮT (hàm tự kiểm tra người dùng bên trong).

export const PLAN_DAYS: Record<string, number | null> = { m3: 183, m6: 1095, y1: null };   // 6 tháng, 3 năm, trọn đời (từ 2026-12-14)
export const PLAN_LABEL: Record<string, string> = { m3: "6 months", m6: "3 years", y1: "Lifetime" };

export type Offer = {
  promo_end: string | null; promo_cap: number | null;
  usd_m3_sale: number; usd_m3_list: number | null; usd_m6_sale: number; usd_m6_list: number | null; usd_y1_sale: number; usd_y1_list: number | null;
};

// Khuyến mãi đang chạy khi: có ngày kết thúc (giờ VN) chưa qua, và (không giới hạn suất hoặc còn suất).
export function promoActive(o: Offer, claimed: number, now = Date.now()): boolean {
  if (!o.promo_end) return false;
  const end = new Date(o.promo_end + "T23:59:59+07:00").getTime();
  if (!(end > now)) return false;
  const cap = o.promo_cap ?? 0;
  return cap <= 0 || claimed < cap;
}
// QUY TẮC GIÁ USD (phải GIỐNG HỆT giao diện, hàm enPrice trong members.js):
//  - Chưa đặt promo_end -> giá bán "sale".
//  - Có promo_end: còn hạn và còn suất -> "sale"; hết hạn hoặc hết suất -> giá niêm yết "list" nếu có, không có thì vẫn "sale".
export function usdPlanAmount(plan: string, o: Offer, claimed: number, now = Date.now()): number {
  if (!(plan in PLAN_DAYS)) throw new Error("unknown plan");
  const sale = (o as any)["usd_" + plan + "_sale"] as number, list = (o as any)["usd_" + plan + "_list"] as number | null;
  if (!o.promo_end) return sale;
  return promoActive(o, claimed, now) ? sale : (list ?? sale);
}
// ---------- MÃ GIẢM GIÁ USD (thử thách quốc tế, SQL v39) ----------
// Chỉ nhận mã thưởng CÁ NHÂN loại USD của chính khách, dùng 1 lần, cho gói Academy m3/m6/y1. Số tiền do máy chủ tính, khách không sửa được.
export type UsdVoucher = { code: string; kind: string; value: number; min_amount: number; plans: string[] | null; expires_at: string | null; active: boolean; currency?: string; max_uses: number | null; per_user: number };
export type UsdVoucherCheck = { ok: true; discount: number; total: number } | { ok: false; reason: string };
export function checkUsdVoucher(v: UsdVoucher | null | undefined, ctx: { item: string; base: number; personal: boolean; used: number; usedByUser: number; now?: number }): UsdVoucherCheck {
  const now = ctx.now ?? Date.now();
  if (!v || !v.active || v.currency !== "USD" || v.kind !== "amount" || !ctx.personal) return { ok: false, reason: "invalid" };
  if (v.expires_at && new Date(v.expires_at).getTime() <= now) return { ok: false, reason: "expired" };
  if (!(ctx.item in PLAN_DAYS) || !(v.plans || []).includes(ctx.item)) return { ok: false, reason: "plan_not_allowed" };
  if (ctx.base < 2 || ctx.base < (v.min_amount || 0)) return { ok: false, reason: "min_amount" };
  if (v.max_uses != null && ctx.used >= v.max_uses) return { ok: false, reason: "exhausted" };
  if (ctx.usedByUser >= (v.per_user || 1)) return { ok: false, reason: "user_limit" };
  const d = Math.min(Math.floor(Number(v.value)), ctx.base - 1);   // luôn còn tối thiểu 1 USD để thanh toán được
  if (!Number.isInteger(d) || d <= 0) return { ok: false, reason: "invalid" };
  return { ok: true, discount: d, total: ctx.base - d };
}
export function newOrderCode(now = Date.now(), rnd = Math.random()): number { return now * 1000 + Math.floor(rnd * 1000); }
export const paypalBase = (envName?: string) => (envName === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");
export function pickApproveUrl(links: Array<{ rel?: string; href?: string }> | undefined): string {
  const l = (links || []).find((x) => x.rel === "approve") || (links || []).find((x) => x.rel === "payer-action");
  return l?.href || "";
}
// Ngày hết hạn mới: còn hạn thì cộng dồn, không thì tính từ bây giờ.
export function newExpiry(existing: string | null | undefined, days: number, now = Date.now()): string {
  const base = existing && new Date(existing).getTime() > now ? new Date(existing).getTime() : now;
  return new Date(base + days * 864e5).toISOString();
}

// Thời hạn gói Academy (từ 2026-12-14): m3 = 6 tháng (Bạc), m6 = 3 năm (Vàng), y1 = trọn đời (Kim cương, null = không hết hạn).
// Đã trọn đời thì mua gói nào cũng giữ trọn đời (không bao giờ hạ xuống có hạn).
export function planExpiry(cur: { expires_at: string | null } | null | undefined, item: string, now = Date.now()): string | null {
  if (cur && cur.expires_at === null) return null;
  const d = PLAN_DAYS[item];
  return d == null ? null : newExpiry(cur?.expires_at, d, now);
}
// Đối chiếu kết quả chốt thanh toán với đơn của chúng ta. Chỉ "completed" mới được mở khóa.
export function checkCapture(order: any, expected: { orderCode: number; amount: number }): { state: "completed" | "pending" | "declined" | "mismatch"; reason?: string } {
  const pu = order?.purchase_units?.[0], cap = pu?.payments?.captures?.[0];
  if (!cap) return { state: "pending", reason: "no_capture" };
  if (cap.status === "DECLINED") return { state: "declined" };
  if (order.status !== "COMPLETED" || cap.status !== "COMPLETED") return { state: "pending", reason: String(cap.status || order.status) };
  if (String(pu.reference_id) !== String(expected.orderCode)) return { state: "mismatch", reason: "reference" };
  if (cap.amount?.currency_code !== "USD" || Number(cap.amount?.value) !== Number(expected.amount)) return { state: "mismatch", reason: "amount" };
  return { state: "completed" };
}

// Tên miền được phép gọi: trang chính, www, academy, supreme (giống create-payment).
export function allowedOrigin(origin: string | null, site: string): string {
  try {
    const host = new URL(site).host.replace(/^www\./, "");
    const ok = [site, `https://${host}`, `https://www.${host}`, `https://academy.${host}`, `https://supreme.${host}`];
    if (origin && ok.includes(origin.replace(/\/$/, ""))) return origin.replace(/\/$/, "");
  } catch { /* dùng site */ }
  return site;
}
function cors(origin: string) {
  return { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}

export async function handler(req: Request, deps: { env?: (k: string) => string | undefined; fetch?: typeof fetch; createClient?: any } = {}): Promise<Response> {
  const env = deps.env || ((k: string) => (globalThis as any).Deno.env.get(k) as string | undefined);
  const doFetch = deps.fetch || fetch;
  const site = (env("SITE_URL") || "https://wistonecapital.com").replace(/\/$/, "");
  const ch = cors(allowedOrigin(req.headers.get("Origin"), site));
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...ch, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: ch });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const createClient = deps.createClient || (await import("npm:@supabase/supabase-js@2")).createClient;
    const admin = createClient(env("SUPABASE_URL")!, env("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: ud, error: ue } = await admin.auth.getUser(token);
    if (ue || !ud?.user) return json({ error: "not_signed_in" }, 401);
    const user = ud.user;
    const body = await req.json().catch(() => ({}));
    const base = paypalBase(env("PAYPAL_ENV"));
    // CHẾ ĐỘ THỬ (sandbox): tiền PayPal thử nghiệm là tiền ảo. Chỉ ADMIN được dùng, để không ai mở quyền thật bằng tiền ảo.
    const live = env("PAYPAL_ENV") === "live";
    if (!live) {
      const { data: adm } = await admin.from("admins").select("email").ilike("email", String(user.email || "").toLowerCase()).maybeSingle();
      if (!adm) return json({ error: "paypal_test_mode" }, 403);
    }

    const getToken = async (): Promise<string> => {
      const r = await doFetch(base + "/v1/oauth2/token", { method: "POST", headers: { "Authorization": "Basic " + btoa(`${env("PAYPAL_CLIENT_ID")}:${env("PAYPAL_CLIENT_SECRET")}`), "Content-Type": "application/x-www-form-urlencoded" }, body: "grant_type=client_credentials" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.access_token) throw Object.assign(new Error("paypal_auth"), { detail: j.error_description || j.error || r.status });
      return j.access_token as string;
    };
    const pp = async (path: string, init: RequestInit, bearer: string) => {
      const r = await doFetch(base + path, { ...init, headers: { ...(init.headers || {}), "Authorization": "Bearer " + bearer, "Content-Type": "application/json" } });
      return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) as any };
    };


    // Đối chiếu kết quả PayPal rồi mới mở khóa. Dùng chung cho "capture" và "sync".
    const settle = async (order: any, details: any): Promise<{ http: number; body: any }> => {
      const orderCode = Number(order.order_code);
      const chk = checkCapture(details, { orderCode, amount: Number(order.amount) });
      if (chk.state === "pending") return { http: 200, body: { status: "pending" } };
      if (chk.state === "declined") { await admin.from("orders").update({ status: "CREATE_FAILED" }).eq("order_code", orderCode).eq("status", "PENDING"); return { http: 200, body: { status: "declined" } }; }
      if (chk.state === "mismatch") { await admin.from("orders").update({ status: "AMOUNT_MISMATCH" }).eq("order_code", orderCode).eq("status", "PENDING"); return { http: 409, body: { status: "issue", reason: chk.reason } }; }
      // Chỉ một lần: PENDING -> PAID (an toàn khi bấm hai lần hoặc tải lại trang)
      const { data: claimed } = await admin.from("orders").update({ status: "PAID", paid_at: new Date().toISOString() }).eq("order_code", orderCode).eq("status", "PENDING").select("*");
      if (!claimed || claimed.length === 0) return { http: 200, body: { status: "paid" } };
      let grantErr: unknown = null;
      if (order.item in PLAN_DAYS) {
        const { data: cur } = await admin.from("entitlements").select("expires_at").eq("user_id", order.user_id).eq("product_id", "plan-all").maybeSingle();
        const r = await admin.from("entitlements").upsert({ user_id: order.user_id, product_id: "plan-all", source: "paypal", expires_at: planExpiry(cur, order.item) }, { onConflict: "user_id,product_id" });
        grantErr = r.error;
      } else if (String(order.item).startsWith("prod:")) {
        const r = await admin.from("entitlements").upsert({ user_id: order.user_id, product_id: String(order.item).slice(5), source: "paypal", expires_at: null }, { onConflict: "user_id,product_id" });
        grantErr = r.error;
      } else grantErr = new Error("unknown item");
      if (grantErr) {   // mở khóa lỗi: hoàn đơn về PENDING để lần sau cấp lại, tránh khách trả tiền mà không được mở
        await admin.from("orders").update({ status: "PENDING", paid_at: null }).eq("order_code", orderCode);
        return { http: 500, body: { status: "error", detail: "grant_failed: " + String((grantErr as any)?.message || grantErr).slice(0, 100) } };
      }
      return { http: 200, body: { status: "paid" } };
    };

    // Tra mã USD của khách (máy chủ). Trả {code, check} hoặc null khi khách không nhập mã.
    const resolveVoucher = async (item: string, base: number): Promise<{ code: string; check: UsdVoucherCheck } | null> => {
      const code = String(body.voucher || "").trim().toUpperCase().slice(0, 40);
      if (!code) return null;
      const since = new Date(Date.now() - 10 * 60_000).toISOString();
      const { count: bad } = await admin.from("voucher_tries").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("at", since);
      if ((bad ?? 0) >= 10) return { code, check: { ok: false, reason: "too_many" } };
      const { data: v } = await admin.from("vouchers").select("*").eq("code", code).maybeSingle();
      let personal = false;
      if (v) { try { const { data: own } = await admin.from("challenge_rewards").select("user_id").eq("code", code).maybeSingle(); personal = !!own && own.user_id === user.id; } catch { /* chưa có bảng: không cho dùng */ } }
      const hold = new Date(Date.now() - 35 * 60_000).toISOString();   // đơn đang chờ trả tiền trong 35 phút vẫn giữ chỗ lượt dùng
      const cnt = async (uid?: string) => {
        const q = (status: string, from?: string) => { let x = admin.from("orders").select("id", { count: "exact", head: true }).eq("voucher_code", code).eq("status", status); if (uid) x = x.eq("user_id", uid); if (from) x = x.gte("created_at", from); return x; };
        const [a, b] = await Promise.all([q("PAID"), q("PENDING", hold)]);
        return (a.count ?? 0) + (b.count ?? 0);
      };
      const [used, usedByUser] = v ? await Promise.all([cnt(), cnt(user.id)]) : [0, 0];
      const check = checkUsdVoucher(v as UsdVoucher | null, { item, base, personal, used, usedByUser });
      if (!check.ok && check.reason === "invalid") await admin.from("voucher_tries").insert({ user_id: user.id });   // chống dò mã
      return { code, check };
    };
    const listAmount = async (item: string): Promise<number> => {
      const { data: offer, error: oe } = await admin.from("offer").select("*").eq("id", 1).single();
      if (oe || !offer) throw new Error("offer_not_configured");
      const { count } = await admin.from("entitlements").select("id", { count: "exact", head: true }).eq("product_id", "plan-all");
      return usdPlanAmount(item, offer as Offer, count ?? 0);
    };

    if (body.action === "quote") {   // xem giá sau mã, KHÔNG tạo đơn, không gọi PayPal
      const item = String(body.item || "");
      if (!(item in PLAN_DAYS)) return json({ error: "bad_item" }, 400);
      let base = 0; try { base = await listAmount(item); } catch { return json({ error: "offer_not_configured" }, 500); }
      const r = await resolveVoucher(item, base);
      if (!r) return json({ amount: base, total: base, discount: 0 });
      return json(r.check.ok ? { amount: base, total: r.check.total, discount: r.check.discount, code: r.code, valid: true } : { amount: base, total: base, discount: 0, code: r.code, valid: false, reason: r.check.reason });
    }

    if (body.action === "create") {
      const item = String(body.item || "");
      let amount = 0, label = "", listPrice = 0, discount = 0, vcode = "";
      if (item in PLAN_DAYS) {
        const { data: offer, error: oe } = await admin.from("offer").select("*").eq("id", 1).single();
        if (oe || !offer) return json({ error: "offer_not_configured" }, 500);
        const { count } = await admin.from("entitlements").select("id", { count: "exact", head: true }).eq("product_id", "plan-all");
        amount = usdPlanAmount(item, offer as Offer, count ?? 0);
        label = "WISTONE CAPITAL - " + PLAN_LABEL[item];
        const vr = await resolveVoucher(item, amount);
        if (vr) {
          if (!vr.check.ok) return json({ error: "voucher", reason: vr.check.reason }, 400);   // mã sai thì KHÔNG tạo đơn (không để khách trả giá đầy đủ khi tưởng đã giảm)
          listPrice = amount; discount = vr.check.discount; amount = vr.check.total; vcode = vr.code;
        }
      } else if (item.startsWith("prod:")) {
        if (String(body.voucher || "").trim()) return json({ error: "voucher", reason: "plan_not_allowed" }, 400);   // mã USD chỉ áp cho gói Academy
        const pid = item.slice(5);
        const { data: p } = await admin.from("products").select("id,title_en,price_usd,active").eq("id", pid).single();
        if (!p || !p.active || !(Number(p.price_usd) > 0)) return json({ error: "product_unavailable" }, 400);
        const { data: owned } = await admin.from("entitlements").select("id,expires_at").eq("user_id", user.id).eq("product_id", pid).maybeSingle();
        if (owned && (!owned.expires_at || new Date(owned.expires_at).getTime() > Date.now())) return json({ error: "already_owned" }, 409);
        amount = Number(p.price_usd); label = ("WISTONE CAPITAL - " + String(p.title_en || pid)).slice(0, 120);
      } else { if (String(body.voucher || "").trim()) return json({ error: "voucher", reason: "plan_not_allowed" }, 400); return json({ error: "bad_item" }, 400); }
      if (!Number.isInteger(amount) || amount < 1) return json({ error: "bad_amount" }, 500);

      const orderCode = newOrderCode();
      const { error: ie } = await admin.from("orders").insert({ order_code: orderCode, user_id: user.id, email: user.email, item, amount, currency: "USD", provider: "paypal", status: "PENDING", ...(vcode ? { voucher_code: vcode, discount } : {}), ...(live ? {} : { sandbox: true }) });   // đơn thử: không bao giờ được quy ra tiền (cần schema-v30)
      if (ie) return json({ error: "order_insert" }, 500);

      const bearer = await getToken();
      const unit = { reference_id: String(orderCode), custom_id: String(orderCode), description: label.slice(0, 127), amount: { currency_code: "USD", value: amount.toFixed(2) } };
      const ret = `${site}/account.html?pp=${orderCode}`, cancel = `${site}/account.html?pp_cancel=1`;
      const rich = { intent: "CAPTURE", purchase_units: [unit], application_context: { brand_name: "WISTONE CAPITAL", user_action: "PAY_NOW", shipping_preference: "NO_SHIPPING", landing_page: "GUEST_CHECKOUT", return_url: ret, cancel_url: cancel } };
      const plain = { intent: "CAPTURE", purchase_units: [unit], application_context: { return_url: ret, cancel_url: cancel } };
      let res = await pp("/v2/checkout/orders", { method: "POST", headers: { "PayPal-Request-Id": "create-" + orderCode }, body: JSON.stringify(rich) }, bearer);
      if (!res.ok && (res.status === 400 || res.status === 422))   // một số giá trị tùy chọn bị từ chối: thử lại với bản tối giản
        res = await pp("/v2/checkout/orders", { method: "POST", headers: { "PayPal-Request-Id": "create-b-" + orderCode }, body: JSON.stringify(plain) }, bearer);
      const url = pickApproveUrl(res.data?.links);
      if (!res.ok || !res.data?.id || !url) {
        await admin.from("orders").update({ status: "CREATE_FAILED" }).eq("order_code", orderCode);
        return json({ error: "paypal", detail: res.data?.details?.[0]?.issue || res.data?.message || res.status }, 502);
      }
      await admin.from("orders").update({ provider_ref: res.data.id }).eq("order_code", orderCode);
      return json({ approveUrl: url, orderCode, amount, ...(vcode ? { discount, listPrice } : {}) });
    }

    if (body.action === "capture") {
      const orderCode = Number(body.orderCode), paypalId = String(body.token || "");
      if (!Number.isFinite(orderCode) || !/^[A-Z0-9]{5,36}$/.test(paypalId)) return json({ error: "bad_request" }, 400);
      const { data: order } = await admin.from("orders").select("*").eq("order_code", orderCode).maybeSingle();
      if (!order || order.user_id !== user.id || order.provider !== "paypal" || order.provider_ref !== paypalId) return json({ error: "order_not_found" }, 404);
      if (order.status === "PAID") return json({ status: "paid" });
      if (order.status !== "PENDING") return json({ status: "issue", reason: String(order.status) }, 409);

      const bearer = await getToken();
      let cap = await pp(`/v2/checkout/orders/${paypalId}/capture`, { method: "POST", headers: { "PayPal-Request-Id": "capture-" + orderCode }, body: "{}" }, bearer);
      let details = cap.data;
      if (!cap.ok) {   // đã chốt trước đó (khách tải lại trang): lấy chi tiết đơn để đối chiếu thay vì báo lỗi
        const already = JSON.stringify(cap.data || {}).includes("ORDER_ALREADY_CAPTURED");
        if (JSON.stringify(cap.data || {}).includes("INSTRUMENT_DECLINED")) { await admin.from("orders").update({ status: "CREATE_FAILED" }).eq("order_code", orderCode).eq("status", "PENDING"); return json({ status: "declined" }); }
        if (!already) return json({ status: "error", detail: cap.data?.details?.[0]?.issue || cap.data?.name || cap.status }, 502);
        const g = await pp(`/v2/checkout/orders/${paypalId}`, { method: "GET" }, bearer);
        if (!g.ok) return json({ status: "error", detail: "get_order" }, 502);
        details = g.data;
      }
      const out = await settle(order, details);
      return json(out.body, out.http);
    }

    if (body.action === "sync") {   // kiểm tra lại các đơn PayPal còn "chờ" của chính người này (khách đóng trang giữa chừng, hoặc PayPal giữ tiền rồi mới báo hoàn tất)
      const since = new Date(Date.now() - 3 * 864e5).toISOString();
      const { data: pend } = await admin.from("orders").select("*").eq("user_id", user.id).eq("provider", "paypal").eq("status", "PENDING").gte("created_at", since);
      const list = (pend || []).filter((o: any) => o.provider_ref).slice(0, 5);
      let paid = 0, waiting = 0, error = "";
      if (list.length) {
        const bearer = await getToken();
        for (const o of list) {
          const g = await pp(`/v2/checkout/orders/${o.provider_ref}`, { method: "GET" }, bearer);
          if (!g.ok || !g.data?.purchase_units?.[0]?.payments?.captures?.[0]) continue;   // chưa được khách duyệt hoặc chưa chốt: không đụng vào
          const r = await settle(o, g.data);
          if (r.body.status === "paid") paid++; else if (r.body.status === "pending") waiting++;
          else error = String(r.body.detail || r.body.reason || r.body.status);
        }
      }
      return json({ status: "synced", paid, waiting, error });
    }
    return json({ error: "bad_action" }, 400);
  } catch (e) {
    const err = e as Error & { detail?: unknown };
    return json({ error: "server", detail: String(err?.detail || err?.message || e) }, 500);
  }
}

if (typeof (globalThis as any).Deno !== "undefined" && (globalThis as any).Deno.serve) (globalThis as any).Deno.serve((req: Request) => handler(req));
