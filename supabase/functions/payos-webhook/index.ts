// WISTONE CAPITAL: nhận thông báo thanh toán từ payOS và TỰ ĐỘNG mở khóa quyền xem.
// Secrets: PAYOS_CHECKSUM_KEY. Deploy với "Verify JWT" TẮT (payOS không gửi JWT; hàm tự xác minh chữ ký).
// Đăng ký URL của hàm này trong my.payos.vn (Cài đặt kênh thanh toán) rồi bấm xác nhận.

const enc = new TextEncoder();
export async function hmacHex(key: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function sortKeys(v: any): any {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === "object") return Object.keys(v).sort().reduce((a: any, k) => { a[k] = sortKeys(v[k]); return a; }, {});
  return v;
}
// Chuỗi cần ký theo tài liệu payOS: các khóa của `data` xếp theo chữ cái, dạng key=value nối bằng &.
// null, undefined và chuỗi "null"/"undefined" thành chuỗi rỗng; mảng/đối tượng lồng nhau được JSON hóa với khóa đã sắp xếp.
export function dataSigString(data: Record<string, unknown>): string {
  return Object.keys(data).sort().map((k) => {
    let v: any = data[k];
    if (v === null || v === undefined || v === "null" || v === "undefined") v = "";
    else if (typeof v === "object") v = JSON.stringify(sortKeys(v));
    return `${k}=${v}`;
  }).join("&");
}
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
export async function verifyWebhook(body: any, checksumKey: string): Promise<boolean> {
  if (!body || typeof body !== "object" || !body.data || typeof body.signature !== "string") return false;
  const expect = await hmacHex(checksumKey, dataSigString(body.data));
  return safeEqual(expect, String(body.signature).toLowerCase());
}
export const PLAN_DAYS: Record<string, number | null> = { m3: 183, m6: 1095, y1: null };
export const SP_DAYS: Record<string, number | null> = { sp1: 365, sp3: 1095, spl: null };   // Supreme Lounge qua payOS; spl = trọn đời (không hạn)
const SP_RANK: Record<string, number> = { sp1: 1, sp3: 2, spl: 3 };

// Tính ngày hết hạn mới: nếu còn hạn thì cộng thêm vào ngày hết hạn hiện tại (gia hạn), nếu không thì tính từ bây giờ.
export function newExpiry(existing: string | null | undefined, days: number, now = Date.now()): string {
  const base = existing && new Date(existing).getTime() > now ? new Date(existing).getTime() : now;
  return new Date(base + days * 864e5).toISOString();
}

// Mở quyền theo mặt hàng của đơn đã trả tiền. Trả về lỗi (nếu có) để webhook hoàn đơn và payOS gửi lại.
// Academy tặng kèm khi mua Supreme: sp1 -> 365 ngày, sp3 -> 1095 ngày, spl -> trọn đời (null).
// Nếu đơn có bù trừ (credit_days > 0): số ngày Academy đã quy ra tiền bị trừ khỏi thời hạn còn lại, phần chưa quy đổi (tặng, cấp tay) được giữ,
// rồi cộng quà tặng. Không có bù trừ: cộng dồn như gia hạn. Đã trọn đời thì giữ trọn đời.
export function giftAcademyExpiry(cur: { expires_at: string | null } | null | undefined, item: string, creditDays = 0, now = Date.now()): string | null {
  if (cur && cur.expires_at === null) return null;
  const gift = SP_DAYS[item];
  if (gift == null) return null;
  const curMs = cur?.expires_at ? new Date(cur.expires_at).getTime() : 0;
  if (creditDays > 0) {
    const keep = Math.max(0, (curMs - now) / 864e5 - creditDays);
    return new Date(now + (keep + gift) * 864e5).toISOString();
  }
  return newExpiry(cur?.expires_at, gift, now);
}

// Thời hạn gói Academy (từ 2026-12-14): m3 = 6 tháng (Bạc), m6 = 3 năm (Vàng), y1 = trọn đời (Kim cương, null = không hết hạn).
// Đã trọn đời thì mua gói nào cũng giữ trọn đời (không bao giờ hạ xuống có hạn).
export function planExpiry(cur: { expires_at: string | null } | null | undefined, item: string, now = Date.now()): string | null {
  if (cur && cur.expires_at === null) return null;
  const d = PLAN_DAYS[item];
  return d == null ? null : newExpiry(cur?.expires_at, d, now);
}

export async function grantForOrder(admin: any, order: { user_id: string; item: string; order_code?: number; credit_days?: number | string | null }): Promise<unknown> {
  let grantErr: unknown = null;
  if (order.item in PLAN_DAYS) {
    const { data: cur } = await admin.from("entitlements").select("expires_at").eq("user_id", order.user_id).eq("product_id", "plan-all").maybeSingle();
    const exp = planExpiry(cur, order.item);
    const r = await admin.from("entitlements").upsert({ user_id: order.user_id, product_id: "plan-all", source: "payos", expires_at: exp }, { onConflict: "user_id,product_id" });
    grantErr = r.error;
  } else if (order.item in SP_DAYS) {   // Supreme: mở quyền diễn đàn 'plan-forum' (gia hạn cộng dồn), ghi nhớ hạng cao nhất
    const { data: cur } = await admin.from("entitlements").select("expires_at").eq("user_id", order.user_id).eq("product_id", "plan-forum").maybeSingle();
    const lifetime = !!cur && cur.expires_at === null;
    const exp = lifetime || SP_DAYS[order.item] == null ? null : newExpiry(cur?.expires_at, SP_DAYS[order.item] as number);
    const r = await admin.from("entitlements").upsert({ user_id: order.user_id, product_id: "plan-forum", source: "payos", expires_at: exp }, { onConflict: "user_id,product_id" });
    grantErr = r.error;
    if (!grantErr) {
      const { data: mem } = await admin.from("supreme_members").select("plan").eq("user_id", order.user_id).maybeSingle();
      const keep = mem && (SP_RANK[mem.plan] || 0) > SP_RANK[order.item] ? mem.plan : order.item;
      const m = await admin.from("supreme_members").upsert({ user_id: order.user_id, plan: keep, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
      if (m.error) console.error("supreme_members upsert failed (khong chan cap quyen)", m.error);
      // Quà tặng Academy tương ứng. Lỗi ở bước này không làm hỏng quyền Supreme đã cấp: ghi gift_ok=false để ADMIN xử lý tay.
      let giftErr: unknown = null;
      try {
        const { data: ac } = await admin.from("entitlements").select("expires_at").eq("user_id", order.user_id).eq("product_id", "plan-all").maybeSingle();
        const g = await admin.from("entitlements").upsert({ user_id: order.user_id, product_id: "plan-all", source: "payos", expires_at: giftAcademyExpiry(ac, order.item, Number(order.credit_days) || 0) }, { onConflict: "user_id,product_id" });
        giftErr = g.error;
      } catch (e) { giftErr = e; }
      if (giftErr) console.error("academy gift failed", giftErr);
      if (order.order_code != null) { const u = await admin.from("orders").update({ gift_ok: !giftErr }).eq("order_code", order.order_code); if (u.error) console.error("gift_ok update failed (chua chay schema-v30?)", u.error); }
    }
  } else if (String(order.item).startsWith("prod:")) {
    const r = await admin.from("entitlements").upsert({ user_id: order.user_id, product_id: String(order.item).slice(5), source: "payos", expires_at: null }, { onConflict: "user_id,product_id" });
    grantErr = r.error;
  } else grantErr = new Error("unknown item");
  return grantErr;
}

export async function handler(req: Request): Promise<Response> {
  const env = (k: string) => (globalThis as any).Deno.env.get(k) as string | undefined;
  const ok = (b: unknown = { ok: true }, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
  if (req.method !== "POST") return ok({ error: "method" }, 405);
  let body: any; try { body = await req.json(); } catch { return ok({ error: "json" }, 400); }
  if (!(await verifyWebhook(body, env("PAYOS_CHECKSUM_KEY") || ""))) return ok({ error: "bad_signature" }, 400);

  const d = body.data || {};
  // Thông báo mẫu khi đăng ký webhook, hoặc giao dịch không thành công: xác nhận đã nhận, không làm gì thêm.
  if (!(body.success === true && String(body.code) === "00" && String(d.code) === "00")) return ok({ ok: true, note: "ignored" });
  try {
    const { createClient } = await import("npm:@supabase/supabase-js@2");
    const admin = createClient(env("SUPABASE_URL")!, env("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { data: order } = await admin.from("orders").select("*").eq("order_code", d.orderCode).maybeSingle();
    if (!order) return ok({ ok: true, note: "no_order" });             // ví dụ thông báo mẫu của payOS
    if (Number(d.amount) !== Number(order.amount)) {                   // số tiền không khớp: KHÔNG mở quyền, đánh dấu để xử lý tay
      await admin.from("orders").update({ status: "AMOUNT_MISMATCH" }).eq("order_code", order.order_code).eq("status", "PENDING");
      return ok({ ok: true, note: "amount_mismatch" });
    }
    // Chỉ một lần: chuyển PENDING -> PAID; nếu thông báo gửi lại thì không có dòng nào trả về và ta dừng (idempotent).
    const { data: claimed } = await admin.from("orders").update({ status: "PAID", paid_at: new Date().toISOString() }).eq("order_code", order.order_code).eq("status", "PENDING").select("*");
    if (!claimed || claimed.length === 0) return ok({ ok: true, note: "already_processed" });

    // Phần bù trừ Academy đã được dùng ở một đơn Supreme khác trả tiền trước đó (trường hợp hiếm do hai mã QR trả gần như cùng lúc):
    // vẫn mở quyền (khách đã trả tiền) nhưng KHÔNG trừ lại số ngày Academy lần hai, và đánh dấu để ADMIN xem lại.
    if (Number(order.credit_amount) > 0) {
      const { data: other } = await admin.from("orders").select("order_code").eq("user_id", order.user_id).eq("status", "PAID").gt("credit_amount", 0).gte("paid_at", order.created_at);
      if ((other || []).some((o: any) => o.order_code !== order.order_code)) {
        order.credit_days = 0;
        const u = await admin.from("orders").update({ credit_conflict: true }).eq("order_code", order.order_code); if (u.error) console.error("credit_conflict update failed", u.error);
      }
    }
    const grantErr = await grantForOrder(admin, order);
    if (grantErr) {   // cấp quyền lỗi: hoàn đơn về PENDING và trả 500 để payOS gửi lại, tránh khách trả tiền mà không được mở khóa
      await admin.from("orders").update({ status: "PENDING", paid_at: null }).eq("order_code", order.order_code);
      return ok({ error: "grant_failed" }, 500);
    }
    return ok({ ok: true });
  } catch (e) {
    return ok({ error: "server", detail: String((e as Error)?.message || e) }, 500);   // payOS có thể gửi lại
  }
}
if (typeof (globalThis as any).Deno !== "undefined" && (globalThis as any).Deno.serve) (globalThis as any).Deno.serve(handler);
