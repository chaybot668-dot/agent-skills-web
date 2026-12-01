// WISTONE CAPITAL: tạo link thanh toán payOS cho một gói thành viên hoặc một tài liệu.
// Giá do MÁY CHỦ quyết định (bảng public.offer và public.products), không tin số tiền từ trình duyệt.
// Secrets cần đặt trong Supabase: PAYOS_CLIENT_ID, PAYOS_API_KEY, PAYOS_CHECKSUM_KEY. Tùy chọn: SITE_URL.
// Deploy với "Verify JWT" TẮT (hàm tự kiểm tra người dùng bên trong).

export const PAYOS_URL = "https://api-merchant.payos.vn/v2/payment-requests";

const enc = new TextEncoder();
export async function hmacHex(key: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Chữ ký tạo link theo tài liệu payOS: amount=..&cancelUrl=..&description=..&orderCode=..&returnUrl=.. (thứ tự chữ cái)
export function requestSigString(p: { amount: number; cancelUrl: string; description: string; orderCode: number; returnUrl: string }): string {
  return `amount=${p.amount}&cancelUrl=${p.cancelUrl}&description=${p.description}&orderCode=${p.orderCode}&returnUrl=${p.returnUrl}`;
}

export type Offer = {
  promo_end: string | null; promo_cap: number | null;
  price_m3_sale: number; price_m3_list: number; price_m6_sale?: number | null; price_m6_list?: number | null; price_y1_sale: number; price_y1_list: number;
};
export const PLAN_DAYS: Record<string, number> = { m3: 90, m6: 183, y1: 365 };

// Khuyến mãi đang chạy khi: có ngày kết thúc (giờ VN) chưa qua, và (không giới hạn suất hoặc còn suất).
export function promoActive(o: Offer, claimed: number, now = Date.now()): boolean {
  if (!o.promo_end) return false;
  const end = new Date(o.promo_end + "T23:59:59+07:00").getTime();
  if (!(end > now)) return false;
  const cap = o.promo_cap ?? 0;
  return cap <= 0 || claimed < cap;
}
// QUY TẮC GIÁ (phải GIỐNG HỆT giao diện, hàm priceNow trong members.js):
//  - Chưa đặt promo_end  -> không có khuyến mãi theo hạn: giá bán hiện hành là giá "sale".
//  - Có promo_end        -> còn hạn và còn suất: giá "sale"; hết hạn hoặc hết suất: giá niêm yết "list".
export function planAmount(plan: string, o: Offer, claimed: number, now = Date.now()): number {
  if (!(plan in PLAN_DAYS)) throw new Error("unknown plan");
  const sale = (plan === "m3" ? o.price_m3_sale : plan === "m6" ? o.price_m6_sale : o.price_y1_sale) as number;
  const list = (plan === "m3" ? o.price_m3_list : plan === "m6" ? o.price_m6_list : o.price_y1_list) as number;
  if (!Number.isInteger(sale) || !Number.isInteger(list)) throw new Error("price not configured");   // ví dụ gói 6 tháng khi chưa chạy schema-v14
  if (!o.promo_end) return sale;
  return promoActive(o, claimed, now) ? sale : list;
}
// orderCode: số nguyên duy nhất, nhỏ hơn 9.007e15 (Date.now() ~1.8e12, nhân 1000 cộng ngẫu nhiên)
export function newOrderCode(now = Date.now(), rnd = Math.random()): number {
  return now * 1000 + Math.floor(rnd * 1000);
}

function cors(origin: string) {
  return { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}

export async function handler(req: Request): Promise<Response> {
  const env = (k: string) => (globalThis as any).Deno.env.get(k) as string | undefined;
  const site = (env("SITE_URL") || "https://wistonecapital.com").replace(/\/$/, "");
  const ch = cors(site);
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...ch, "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: ch });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  try {
    const { createClient } = await import("npm:@supabase/supabase-js@2");
    const admin = createClient(env("SUPABASE_URL")!, env("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: ud, error: ue } = await admin.auth.getUser(token);
    if (ue || !ud?.user) return json({ error: "not_signed_in" }, 401);
    const user = ud.user;
    const body = await req.json().catch(() => ({}));
    const item = String(body.item || "");

    let amount = 0, label = "";
    if (item in PLAN_DAYS) {
      const { data: offer, error: oe } = await admin.from("offer").select("*").eq("id", 1).single();
      if (oe || !offer) return json({ error: "offer_not_configured" }, 500);
      const { count } = await admin.from("entitlements").select("id", { count: "exact", head: true }).eq("product_id", "plan-all");
      amount = planAmount(item, offer as Offer, count ?? 0);
      label = item === "m3" ? "Goi thanh vien 3 thang" : item === "m6" ? "Goi thanh vien 6 thang" : "Goi thanh vien 12 thang";
    } else if (item.startsWith("prod:")) {
      const pid = item.slice(5);
      const { data: p } = await admin.from("products").select("id,title_vi,price_vnd,active").eq("id", pid).single();
      if (!p || !p.active || !(p.price_vnd > 0)) return json({ error: "product_unavailable" }, 400);
      const { data: owned } = await admin.from("entitlements").select("id,expires_at").eq("user_id", user.id).eq("product_id", pid).maybeSingle();
      if (owned && (!owned.expires_at || new Date(owned.expires_at).getTime() > Date.now())) return json({ error: "already_owned" }, 409);
      amount = p.price_vnd; label = String(p.title_vi || pid).slice(0, 60);
    } else return json({ error: "bad_item" }, 400);
    if (!Number.isInteger(amount) || amount < 1000) return json({ error: "bad_amount" }, 500);

    const orderCode = newOrderCode();
    const description = ("WS" + String(orderCode % 10_000_000)).slice(0, 9);
    const { error: ie } = await admin.from("orders").insert({ order_code: orderCode, user_id: user.id, email: user.email, item, amount, status: "PENDING" });
    if (ie) return json({ error: "order_insert" }, 500);

    const returnUrl = `${site}/account.html?order=${orderCode}`, cancelUrl = `${site}/account.html?cancel=1`;
    const payload = {
      orderCode, amount, description, cancelUrl, returnUrl, buyerEmail: user.email,
      items: [{ name: label, quantity: 1, price: amount }],
      expiredAt: Math.floor(Date.now() / 1000) + 30 * 60,
      signature: await hmacHex(env("PAYOS_CHECKSUM_KEY")!, requestSigString({ amount, cancelUrl, description, orderCode, returnUrl })),
    };
    const r = await fetch(PAYOS_URL, { method: "POST", headers: { "Content-Type": "application/json", "x-client-id": env("PAYOS_CLIENT_ID")!, "x-api-key": env("PAYOS_API_KEY")! }, body: JSON.stringify(payload) });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || out?.code !== "00" || !out?.data?.checkoutUrl) {
      await admin.from("orders").update({ status: "CREATE_FAILED" }).eq("order_code", orderCode);
      return json({ error: "payos", detail: out?.desc || r.status }, 502);
    }
    await admin.from("orders").update({ payos_ref: out.data.paymentLinkId || null }).eq("order_code", orderCode);
    return json({ checkoutUrl: out.data.checkoutUrl, orderCode, amount });
  } catch (e) {
    return json({ error: "server", detail: String((e as Error)?.message || e) }, 500);
  }
}

if (typeof (globalThis as any).Deno !== "undefined" && (globalThis as any).Deno.serve) (globalThis as any).Deno.serve(handler);
