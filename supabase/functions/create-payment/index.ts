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
export const PLAN_DAYS: Record<string, number | null> = { m3: 183, m6: 1095, y1: null };   // từ 2026-12-14: 6 tháng, 3 năm, trọn đời
// Đơn Academy đã trả TRƯỚC mốc này mang thời hạn cũ (3 tháng, 6 tháng, 12 tháng): dùng khi quy đổi bù trừ lên Supreme.
export const PLAN_CUTOVER = Date.parse("2026-12-14T00:00:00+07:00");
export const PLAN_DAYS_OLD: Record<string, number> = { m3: 90, m6: 183, y1: 365 };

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

// Tên miền được phép gọi hàm: trang chính, www, khu học viên (academy) và khu Supreme. Khác thì rơi về trang chính (trình duyệt sẽ chặn).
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

// ---------- MÃ GIẢM GIÁ ----------
export type Voucher = {
  code: string; kind: "percent" | "amount" | "fixed"; value: number; plan_prices?: Record<string, number> | null; max_uses: number | null; per_user: number; min_amount: number;
  plans: string[] | null; starts_at: string | null; expires_at: string | null; active: boolean; currency?: string;
};
export const SP_DAYS: Record<string, number | null> = { sp1: 365, sp3: 1095, spl: null };   // Supreme Lounge: 1 năm, 3 năm, trọn đời
export const SP_LABEL: Record<string, string> = { sp1: "Supreme Lounge 1 nam", sp3: "Supreme Lounge 3 nam", spl: "Supreme Lounge tron doi" };
export const MIN_PAY = 1000;   // payOS: số tiền tối thiểu
export function normalizeVoucherCode(s: unknown): string { return String(s ?? "").toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32); }
export type VoucherCheck = { ok: true; discount: number; total: number } | { ok: false; reason: string };
// Kiểm tra mã và tính số tiền giảm. Thuần túy (không gọi mạng) để kiểm thử được.
export function checkVoucher(v: Voucher | null | undefined, ctx: { item: string; base: number; minBase?: number; now?: number; used: number; usedByUser: number }): VoucherCheck {
  const now = ctx.now ?? Date.now();
  if (!v || !v.active) return { ok: false, reason: "invalid" };
  if (v.currency && v.currency !== "VND") return { ok: false, reason: "invalid" };   // mã USD (thử thách quốc tế) chỉ dùng trên PayPal, không bao giờ áp vào đơn VND
  if (v.starts_at && new Date(v.starts_at).getTime() > now) return { ok: false, reason: "invalid" };
  if (v.expires_at && new Date(v.expires_at).getTime() <= now) return { ok: false, reason: "expired" };
  if (v.plans && v.plans.length && !v.plans.includes(ctx.item)) return { ok: false, reason: "plan_not_allowed" };
  if (ctx.item in SP_DAYS && !(v.plans && v.plans.includes(ctx.item))) return { ok: false, reason: "plan_not_allowed" };   // Supreme chỉ giảm khi mã LIỆT KÊ rõ gói đó (mã chung không tự áp lên gói giá lớn)
  if (ctx.base < MIN_PAY + 1 || (ctx.minBase ?? ctx.base) < (v.min_amount || 0)) return { ok: false, reason: "min_amount" };   // minBase: khi cộng dồn 2 mã, "đơn tối thiểu" vẫn tính theo giá TRƯỚC mọi giảm giá
  if (v.max_uses != null && ctx.used >= v.max_uses) return { ok: false, reason: "exhausted" };
  if (ctx.usedByUser >= (v.per_user || 1)) return { ok: false, reason: "user_limit" };
  let d: number;
  if (v.kind === "fixed" || v.plan_prices) {   // giá cố định theo từng gói: đưa giá về đúng mức đã định (không bao giờ làm tăng giá)
    const target = v.plan_prices ? Number(v.plan_prices[ctx.item]) : NaN;
    if (!Number.isInteger(target) || target < MIN_PAY) return { ok: false, reason: "plan_not_allowed" };
    d = ctx.base - target;
  } else d = v.kind === "percent" ? Math.floor((ctx.base * v.value) / 100) : v.value;
  d = Math.min(d, ctx.base - MIN_PAY);   // luôn còn tối thiểu 1.000 đ để thanh toán được
  if (!Number.isInteger(d) || d <= 0) return { ok: false, reason: "invalid" };
  return { ok: true, discount: d, total: ctx.base - d };
}

// ---------- CỘNG DỒN MÃ (chỉ gói Academy m3/m6/y1) ----------
// Tối đa 3 mã, mỗi LOẠI tối đa một mã: mã chung (ví dụ TUHAOVIETNAM), mã thưởng cá nhân (thử thách đọc, mã đối tác), mã chào mừng (tặng khi tạo tài khoản).
// Hai mã cùng loại không cộng dồn. Thứ tự áp: mã chung trước (giá cố định / %), rồi mã thưởng, rồi mã chào mừng, mỗi mã trừ tiền trên số đã giảm. Giá Supreme, tài liệu lẻ: vẫn MỘT mã như cũ.
export const ACADEMY_ITEMS = ["m3", "m6", "y1"];
export function voucherCodes(body: any, item: string): string[] | "too_many_codes" {
  if (!ACADEMY_ITEMS.includes(item)) { const c = normalizeVoucherCode(body?.voucher); return c ? [c] : []; }   // hành vi cũ, giữ nguyên
  const raw: unknown[] = Array.isArray(body?.vouchers) ? body.vouchers : body?.voucher == null ? [] : [body.voucher];
  const out: string[] = [];
  for (const x of raw) { const c = normalizeVoucherCode(typeof x === "string" ? x : ""); if (c && !out.includes(c)) out.push(c); }
  return out.length > 3 ? "too_many_codes" : out;
}
export type Step = { code: string; discount: number; total: number };
export type StackResult = { steps: Step[]; reasons: Record<string, string>; stackError?: string };
// Pure: nhận các mã đã nạp (v, personal, used, usedByUser) và tính từng bước. strict=true (tạo đơn): mã nào lỗi thì dừng với lý do đó.
export function stackVouchers(loaded: { code: string; v: Voucher | null; personal: boolean; welcome?: boolean; used: number; usedByUser: number }[], ctx: { item: string; listBase: number; now?: number }, strict: boolean): StackResult {
  const res: StackResult = { steps: [], reasons: {} };
  const cls = (x: { personal: boolean; welcome?: boolean }) => (x.welcome ? 2 : x.personal ? 1 : 0);
  if (loaded.length >= 2 && loaded.every((x) => x.v) && new Set(loaded.map(cls)).size !== loaded.length) { res.stackError = "stack_not_allowed"; return res; }
  const ordered = [...loaded].sort((a, b) => cls(a) - cls(b));   // mã chung trước, rồi mã thưởng, cuối cùng mã chào mừng
  let running = ctx.listBase;
  for (const x of ordered) {
    const r = checkVoucher(x.v, { item: ctx.item, base: running, minBase: ctx.listBase, now: ctx.now, used: x.used, usedByUser: x.usedByUser });
    if (!r.ok) { res.reasons[x.code] = r.reason; if (strict) return res; continue; }
    res.steps.push({ code: x.code, discount: r.discount, total: r.total }); running = r.total;
  }
  return res;
}

// ---------- BÙ TRỪ ACADEMY KHI NÂNG CẤP LÊN SUPREME ----------
// Giá trị còn lại của Academy = với từng đơn Academy đã trả: (số tiền THỰC TRẢ / số ngày của gói) x số ngày CHƯA DÙNG.
// Các đơn nối tiếp nhau (gia hạn cộng dồn) nên dựng lại dòng thời gian NGƯỢC từ ngày hết hạn hiện tại: đơn mới nhất là đoạn cuối.
// Phần thời hạn không đến từ đơn trả tiền (tặng, cấp tay) không được quy ra tiền. Làm tròn XUỐNG tới 1.000 đ.
export type AcadOrder = { item: string; amount: number; currency?: string | null; paid_at: string; list_amount?: number | null; discount?: number | null };
export type AcadPart = { item: string; paid_at: string; paid: number; currency: string; days: number; unused: number; value: number };
export type AcadCredit = { amount: number; days: number; left: number; parts?: AcadPart[] };
export function academyCredit(orders: AcadOrder[], expiresAt: string | null | undefined, now: number, usdRate: number): AcadCredit {
  const none = { amount: 0, days: 0, left: 0 };
  if (!expiresAt) return none;   // không có Academy, hoặc Academy trọn đời (không quy đổi)
  const E = new Date(expiresAt).getTime();
  if (!(E > now)) return none;
  const left = (E - now) / 864e5;
  const list = orders.filter((o) => o && o.item in PLAN_DAYS && o.paid_at && Number(o.amount) > 0 && !(o as any).sandbox)   // đơn PayPal thử (tiền ảo) không quy ra tiền
    .sort((a, b) => new Date(b.paid_at).getTime() - new Date(a.paid_at).getTime());
  let end = E, value = 0, covered = 0; const parts: AcadPart[] = [];
  for (const o of list) {
    if (!(end > now)) break;
    const pd = new Date(o.paid_at).getTime() < PLAN_CUTOVER ? PLAN_DAYS_OLD[o.item] : PLAN_DAYS[o.item];
    if (pd == null) continue;   // gói trọn đời: không có thời hạn để quy đổi
    const span = pd * 864e5, start = end - span;
    const rem = Math.max(0, end - Math.max(start, now));
    // Số tiền THỰC TRẢ (đã trừ mọi mã giảm giá: TUHAOVIETNAM, mã thử thách, mã đối tác, mã tạo sau này...). Không bao giờ dùng giá niêm yết.
    // Chốt chặn thêm: không vượt quá (giá trước giảm - số tiền giảm) nếu đơn có ghi hai số này.
    let paid = Number(o.amount);
    const la = Number(o.list_amount), dc = Number(o.discount) || 0;
    if (la > 0 && la - dc > 0) paid = Math.min(paid, la - dc);
    const vnd = String(o.currency || "VND").toUpperCase() === "USD" ? paid * usdRate : paid;
    if (rem > 0 && vnd > 0) { value += (vnd * rem) / span; covered += rem; parts.push({ item: o.item, paid_at: o.paid_at, paid: paid, currency: String(o.currency || "VND").toUpperCase(), days: pd, unused: Math.round((rem / 864e5) * 10) / 10, value: Math.floor((vnd * rem) / span) }); }
    end = start;
  }
  const amount = Math.floor(value / 1000) * 1000;
  return { amount: amount > 0 ? amount : 0, days: amount > 0 ? Math.round((covered / 864e5) * 1e4) / 1e4 : 0, left: Math.round(left * 1e4) / 1e4, parts };
}
// Áp phần bù trừ lên số tiền (sau mã giảm giá). Luôn còn tối thiểu MIN_PAY để thanh toán được.
export const PENDING_HOLD_MS = 16 * 60_000;   // mã QR payOS hết hạn sau 15 phút; giữ thêm 1 phút cho chắc
// Hủy một link thanh toán payOS còn chờ. Trả về true nếu payOS xác nhận đã hủy (hoặc link đã hết hạn/đã hủy).
export async function cancelPayos(doFetch: typeof fetch, env: (k: string) => string | undefined, orderCode: number): Promise<boolean> {
  try {
    const r = await doFetch(`${PAYOS_URL}/${orderCode}/cancel`, { method: "POST", headers: { "Content-Type": "application/json", "x-client-id": env("PAYOS_CLIENT_ID")!, "x-api-key": env("PAYOS_API_KEY")! }, body: JSON.stringify({ cancellationReason: "Tao ma nang cap moi" }) });
    const out = await r.json().catch(() => ({}));
    const st = String(out?.data?.status || "").toUpperCase();
    return r.ok && out?.code === "00" && (st === "CANCELLED" || st === "EXPIRED");
  } catch { return false; }
}
export function applyCredit(total: number, credit: number): { credit: number; total: number } {
  const c = Math.max(0, Math.min(Math.floor(credit / 1000) * 1000, total - MIN_PAY));
  return { credit: c, total: total - c };
}

export async function handler(req: Request, deps: { env?: (k: string) => string | undefined; fetch?: typeof fetch; createClient?: any } = {}): Promise<Response> {
  const env = deps.env || ((k: string) => (globalThis as any).Deno.env.get(k) as string | undefined);
  const doFetch = deps.fetch || fetch;
  const site = (env("SITE_URL") || "https://wistonecapital.com").replace(/\/$/, "");
  const ch = cors(allowedOrigin(req.headers.get("Origin"), site));
  const academy = (env("ACADEMY_URL") || site).replace(/\/$/, "");   // nơi khách quay về sau khi trả tiền; mặc định = trang chính cho tới khi tên miền phụ chạy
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
    const nowMs = Date.now();

    // Giá gốc của một mặt hàng, do MÁY CHỦ quyết định.
    let offerCache: Offer | null = null, claimedCache = 0;
    const baseOf = async (it: string): Promise<{ amount: number; label: string } | { error: string; status: number }> => {
      if (it in PLAN_DAYS) {
        if (!offerCache) {
          const { data: offer, error: oe } = await admin.from("offer").select("*").eq("id", 1).single();
          if (oe || !offer) return { error: "offer_not_configured", status: 500 };
          const { count } = await admin.from("entitlements").select("id", { count: "exact", head: true }).eq("product_id", "plan-all");
          offerCache = offer as Offer; claimedCache = count ?? 0;
        }
        let amount = 0; try { amount = planAmount(it, offerCache, claimedCache); } catch { return { error: "offer_not_configured", status: 500 }; }
        return { amount, label: it === "m3" ? "Goi thanh vien 3 thang" : it === "m6" ? "Goi thanh vien 6 thang" : "Goi thanh vien 12 thang" };
      }
      if (it in SP_DAYS) {   // Supreme Lounge: giá USD x tỷ giá do máy chủ giữ (bảng supreme_offer)
        const { data: so, error: soe } = await admin.from("supreme_offer").select("*").eq("id", 1).maybeSingle();
        if (soe || !so) return { error: "supreme_not_configured", status: 500 };
        if (so.open !== true) return { error: "supreme_closed", status: 403 };
        const { data: cur } = await admin.from("entitlements").select("expires_at").eq("user_id", user.id).eq("product_id", "plan-forum").maybeSingle();
        if (cur && cur.expires_at === null) return { error: "already_owned", status: 409 };   // đã trọn đời
        const usd = Number(so[("usd_" + it) as keyof typeof so]), rate = Number(so.rate);
        const amount = Math.round((usd * rate) / 1000) * 1000;
        if (!(usd > 0) || !(rate > 0) || !(amount >= MIN_PAY)) return { error: "supreme_not_configured", status: 500 };
        return { amount, label: SP_LABEL[it] };
      }
      if (it.startsWith("prod:")) {
        const pid = it.slice(5);
        const { data: p } = await admin.from("products").select("id,title_vi,price_vnd,active").eq("id", pid).single();
        if (!p || !p.active || !(p.price_vnd > 0)) return { error: "product_unavailable", status: 400 };
        const { data: owned } = await admin.from("entitlements").select("id,expires_at").eq("user_id", user.id).eq("product_id", pid).maybeSingle();
        if (owned && (!owned.expires_at || new Date(owned.expires_at).getTime() > nowMs)) return { error: "already_owned", status: 409 };
        return { amount: p.price_vnd, label: String(p.title_vi || pid).slice(0, 60) };
      }
      return { error: "bad_item", status: 400 };
    };

    // Nạp một mã giảm giá. Chống dò mã: mỗi tài khoản tối đa 10 lần nhập sai trong 10 phút.
    type Loaded = { code: string; v: Voucher | null; personal: boolean; welcome?: boolean; used: number; usedByUser: number };
    const loadVoucher = async (code: string): Promise<Loaded | "too_many"> => {
      const since = new Date(nowMs - 10 * 60_000).toISOString();
      const { count: bad } = await admin.from("voucher_tries").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("at", since);
      if ((bad ?? 0) >= 10) return "too_many";
      let { data: v } = await admin.from("vouchers").select("*").eq("code", code).maybeSingle();
      let personal = false, welcome = false;
      if (v) {   // mã thưởng thử thách là mã CÁ NHÂN: chỉ chủ mã dùng được (chống mua bán, chuyển mã giữa nhiều tài khoản)
        try { const { data: own } = await admin.from("challenge_rewards").select("user_id,tier").eq("code", code).maybeSingle(); if (own && own.user_id) { if (own.user_id !== user.id) v = null; else if (Number(own.tier) === 3) welcome = true; else personal = true; } } catch { /* chưa có bảng thử thách */ }
      }
      if (v && !personal && !welcome) {   // mã ĐỐI TÁC đã duyệt cũng chiếm chỗ "mã thứ hai" để cộng dồn với mã chung (TUHAOVIETNAM) mà không mất hoa hồng của đối tác
        try { const { data: pt } = await admin.from("partners").select("user_id").eq("code", code).eq("status", "approved").maybeSingle(); if (pt && pt.user_id) personal = true; } catch { /* chưa có bảng đối tác */ }
      }

      const hold = new Date(nowMs - 35 * 60_000).toISOString();   // đơn đang chờ trả tiền trong 35 phút vẫn giữ chỗ lượt dùng
      const cnt = async (uid?: string) => {   // lượt đã dùng = đơn đã trả tiền + đơn còn chờ trả tiền trong 35 phút; mã có thể nằm ở cột voucher_code hoặc voucher_code2 (đơn cộng dồn, SQL v38)
        const q = (col: string, status: string, since?: string) => {
          let x = admin.from("orders").select("id", { count: "exact", head: true }).eq(col, code).eq("status", status);
          if (uid) x = x.eq("user_id", uid);
          if (since) x = x.gte("created_at", since);
          return x;
        };
        const [a, b] = await Promise.all([q("voucher_code", "PAID"), q("voucher_code", "PENDING", hold)]);
        let n = (a.count ?? 0) + (b.count ?? 0);
        for (const col of ["voucher_code2", "voucher_code3"]) {
          try { const [c, d] = await Promise.all([q(col, "PAID"), q(col, "PENDING", hold)]); if (!c.error && !d.error) n += (c.count ?? 0) + (d.count ?? 0); } catch { /* chưa có cột: chưa thể có đơn cộng dồn */ }
        }
        return n;
      };
      const used = v ? await cnt() : 0, usedByUser = v ? await cnt(user.id) : 0;
      return { code, v: v as Voucher | null, personal, welcome, used, usedByUser };
    };
    // Tính các mã cho một mặt hàng. strict: tạo đơn (một mã lỗi là dừng); không strict: báo giá (mã không áp dụng được cho gói này chỉ bị bỏ qua).
    const loadedWelcome = new Set<string>(), loadedPersonal = new Set<string>();
    const stackFor = async (codes: string[], it: string, listBase: number, strict: boolean): Promise<StackResult & { tooMany?: boolean }> => {
      const loaded: Loaded[] = [];
      for (const c of codes) { const l = await loadVoucher(c); if (l === "too_many") return { steps: [], reasons: {}, tooMany: true }; loaded.push(l); }
      for (const x of loaded) { if (x.welcome) loadedWelcome.add(x.code); else if (x.personal) loadedPersonal.add(x.code); }
      const r = stackVouchers(loaded, { item: it, listBase, now: nowMs }, strict);
      for (const x of loaded) if (r.reasons[x.code] === "invalid") await admin.from("voucher_tries").insert({ user_id: user.id });   // chống dò mã: chỉ tính mã không tồn tại / không hợp lệ
      return r;
    };

    // Phần Academy còn lại của khách (chỉ dùng cho gói Supreme). Bỏ qua các đơn Academy trước lần lên Supreme gần nhất (đã được tặng/bù rồi).
    let creditCache: AcadCredit | null = null;
    const creditFor = async (): Promise<AcadCredit> => {
      if (creditCache) return creditCache;
      creditCache = { amount: 0, days: 0, left: 0 };
      try {
        const { data: ent } = await admin.from("entitlements").select("expires_at").eq("user_id", user.id).eq("product_id", "plan-all").maybeSingle();
        if (!ent || !ent.expires_at) return creditCache;
        const { data: lastSp } = await admin.from("orders").select("paid_at").eq("user_id", user.id).eq("status", "PAID").in("item", Object.keys(SP_DAYS)).order("paid_at", { ascending: false }).limit(1);
        const { data: mem } = await admin.from("supreme_members").select("updated_at").eq("user_id", user.id).maybeSingle();
        const cut = Math.max(lastSp && lastSp[0]?.paid_at ? new Date(lastSp[0].paid_at).getTime() : 0, mem?.updated_at ? new Date(mem.updated_at).getTime() : 0);
        let q = admin.from("orders").select("item,amount,currency,paid_at,list_amount,discount,sandbox").eq("user_id", user.id).eq("status", "PAID").in("item", Object.keys(PLAN_DAYS));
        if (cut > 0) q = q.gt("paid_at", new Date(cut).toISOString());
        const { data: ords } = await q;
        const { data: so } = await admin.from("supreme_offer").select("rate").eq("id", 1).maybeSingle();
        creditCache = academyCredit((ords || []) as AcadOrder[], ent.expires_at, nowMs, Number(so?.rate) || 26000);
      } catch { /* lỗi đọc: không bù trừ, không chặn thanh toán */ }
      return creditCache;
    };

    // --- chỉ báo giá (không tạo đơn): dùng cho ô nhập mã để khách thấy giá sau giảm ---
    if (body.quote) {
      const items: string[] = Array.isArray(body.items) ? body.items.map(String).filter((x: string) => x in PLAN_DAYS || x in SP_DAYS).slice(0, 5) : [];
      const out: Record<string, unknown> = {};
      const codeOk: Record<string, boolean> = {}, codeWhy: Record<string, string> = {}, asked = new Set<string>();
      let reason = "", stackErr = "";
      const cr = items.some((x) => x in SP_DAYS) ? await creditFor() : null;
      const withCredit = (it: string, o: Record<string, unknown> & { total: number }) => {
        if (!(it in SP_DAYS)) return o;
        if (!cr || !(cr.amount > 0)) return { ...o, credit: 0 };
        const c = applyCredit(o.total, cr.amount); return { ...o, credit: c.credit, total: c.total };
      };
      for (const it of items) {
        const b = await baseOf(it);
        if ("error" in b) { out[it] = { error: b.error }; continue; }
        const codes = voucherCodes(body, it);
        if (codes === "too_many_codes") { stackErr = "too_many_codes"; out[it] = withCredit(it, { base: b.amount, discount: 0, total: b.amount, reason: stackErr }); continue; }
        codes.forEach((c) => asked.add(c));
        if (!codes.length) { out[it] = withCredit(it, { base: b.amount, discount: 0, total: b.amount }); continue; }
        const r = await stackFor(codes, it, b.amount, false);
        if (r.tooMany) { reason = reason || "too_many"; out[it] = withCredit(it, { base: b.amount, discount: 0, total: b.amount, reason: "too_many" }); continue; }
        if (r.stackError) { stackErr = r.stackError; out[it] = withCredit(it, { base: b.amount, discount: 0, total: b.amount, reason: r.stackError }); continue; }
        const last = r.steps.length ? r.steps[r.steps.length - 1].total : b.amount;
        r.steps.forEach((x) => { codeOk[x.code] = true; });
        for (const [c, w] of Object.entries(r.reasons)) { if (!(c in codeWhy)) codeWhy[c] = w; if (!reason) reason = w; }
        out[it] = withCredit(it, { base: b.amount, discount: b.amount - last, total: last, ...(r.steps.length > 1 ? { steps: r.steps } : {}), ...(Object.keys(r.reasons).length ? { reason: Object.values(r.reasons)[0], reasons: r.reasons } : {}) });
      }
      const anyOk = Object.values(out).some((x: any) => x && x.discount > 0);
      const academy = cr ? { credit: cr.amount, days: cr.days, left: cr.left, parts: cr.parts || [] } : null;   // chi tiết từng đơn: khách tự đối chiếu được
      const codes = [...asked], why: Record<string, string> = {};
      codes.forEach((c) => { if (!codeOk[c]) why[c] = codeWhy[c] || "plan_not_allowed"; });
      const first = normalizeVoucherCode(Array.isArray(body.vouchers) ? body.vouchers[0] : body.voucher);
      return json({ quote: out, code: first, codes: codes.filter((c) => codeOk[c]), rejected: why, stack: true, valid: anyOk, reason: anyOk ? (stackErr || "") : stackErr || reason || (codes.length ? "invalid" : "empty"), academy });
    }

    const item = String(body.item || "");
    const b = await baseOf(item);
    if ("error" in b) return json({ error: b.error }, b.status);
    let amount = b.amount; const label = b.label, listAmount = b.amount;
    let vcode: string | null = null, vcode2: string | null = null, vcode3: string | null = null, discount = 0, discount2 = 0, discount3 = 0, applied: string[] = [];
    const wantCodes = voucherCodes(body, item);
    if (wantCodes === "too_many_codes") return json({ error: "voucher", reason: "too_many_codes" }, 400);
    if (wantCodes.length) {
      const r = await stackFor(wantCodes, item, listAmount, true);
      if (r.tooMany) return json({ error: "voucher", reason: "too_many" }, 400);
      if (r.stackError) return json({ error: "voucher", reason: r.stackError }, 400);
      const bad = Object.entries(r.reasons)[0];
      if (bad || r.steps.length !== wantCodes.length) return json({ error: "voucher", reason: bad ? bad[1] : "invalid", code: bad ? bad[0] : undefined }, 400);   // mã không dùng được: KHÔNG lặng lẽ tính giá đầy đủ
      applied = r.steps.map((x) => x.code); discount = listAmount - r.steps[r.steps.length - 1].total; amount = listAmount - discount;
      if (r.steps.length === 1) vcode = r.steps[0].code;
      else {   // voucher_code = mã thưởng/cá nhân (để thống kê thử thách đúng), voucher_code2 = mã chung, voucher_code3 = mã chào mừng khi đơn có cả mã thưởng
        const cl = (c: string) => (loadedWelcome.has(c) ? 2 : loadedPersonal.has(c) ? 1 : 0);
        for (let i = 0; i < r.steps.length; i++) { const st = r.steps[i], prev = i ? r.steps[i - 1].total : listAmount, dd = prev - st.total, k = cl(st.code);
          if (k === 0) { vcode2 = st.code; discount2 = dd; } else if (k === 1 || !loadedPersonal.size) { vcode = st.code; } else { vcode3 = st.code; discount3 = dd; } }
        if (!vcode) { vcode = vcode3; vcode3 = null; discount3 = 0; }
      }
    }
    let credit = 0, creditDays = 0;
    if (item in SP_DAYS) {   // nâng cấp từ Academy: trừ giá trị còn lại theo ngày
      const cr = await creditFor();
      if (cr.amount > 0) { const c = applyCredit(amount, cr.amount); credit = c.credit; amount = c.total; creditDays = credit > 0 ? cr.days : 0; }
      if (credit > 0) {
        // Chống dùng phần bù trừ hai lần: mỗi lúc chỉ MỘT mã QR nâng cấp có bù trừ còn trả được.
        // Mã cũ còn hạn: hủy trên payOS trước (hủy được thì mã cũ không trả được nữa). Không hủy được thì chặn, khách dùng mã cũ hoặc đợi hết hạn.
        const since = new Date(nowMs - PENDING_HOLD_MS).toISOString();
        const { data: pend } = await admin.from("orders").select("order_code,created_at,payos_ref").eq("user_id", user.id).eq("status", "PENDING").gte("created_at", since).gt("credit_amount", 0);
        for (const o of pend || []) {
          const ok = await cancelPayos(doFetch, env, o.order_code);
          if (ok) await admin.from("orders").update({ status: "CANCELLED" }).eq("order_code", o.order_code).eq("status", "PENDING");
          else { const wait = Math.max(60, Math.ceil((new Date(o.created_at).getTime() + PENDING_HOLD_MS - nowMs) / 1000)); return json({ error: "pending_upgrade", wait }, 409); }
        }
      }
    }
    if (!Number.isInteger(amount) || amount < MIN_PAY) return json({ error: "bad_amount" }, 500);

    const orderCode = newOrderCode();
    const description = ("WS" + String(orderCode % 10_000_000)).slice(0, 9);
    const row: Record<string, unknown> = { order_code: orderCode, user_id: user.id, email: user.email, item, amount, status: "PENDING", voucher_code: vcode, discount, list_amount: listAmount };
    if (vcode2) { row.voucher_code2 = vcode2; row.discount2 = discount2; }   // cần schema-v38; chưa chạy thì không tạo đơn (không thanh toán sai giá)
    if (vcode3) { row.voucher_code3 = vcode3; row.discount3 = discount3; }   // cần schema-v43
    if (credit > 0) { row.credit_amount = credit; row.credit_days = creditDays; }   // cần schema-v30
    const { error: ie } = await admin.from("orders").insert(row);
    if (ie) return vcode2 || vcode3 ? json({ error: "voucher", reason: "stack_unavailable" }, 503) : json({ error: "order_insert" }, 500);

    const isSp = item in SP_DAYS, supreme = (env("SUPREME_URL") || site).replace(/\/$/, "");   // Supreme: quay về diễn đàn; còn lại về khu học viên
    const returnUrl = isSp ? `${supreme}/forum.html?order=${orderCode}` : `${academy}/account.html?order=${orderCode}`, cancelUrl = isSp ? `${supreme}/forum.html?cancel=1` : `${academy}/account.html?cancel=1`;
    const expiredAt = Math.floor(Date.now() / 1000) + 15 * 60;   // 15 phút: đủ để quét mã, đồng hồ trên giao diện chạy theo đúng mốc này
    const payload = {
      orderCode, amount, description, cancelUrl, returnUrl, buyerEmail: user.email,
      items: [{ name: credit > 0 ? (label + " (bu tru Academy)").slice(0, 60) : label, quantity: 1, price: amount }],
      expiredAt,
      signature: await hmacHex(env("PAYOS_CHECKSUM_KEY")!, requestSigString({ amount, cancelUrl, description, orderCode, returnUrl })),
    };
    const r = await doFetch(PAYOS_URL, { method: "POST", headers: { "Content-Type": "application/json", "x-client-id": env("PAYOS_CLIENT_ID")!, "x-api-key": env("PAYOS_API_KEY")! }, body: JSON.stringify(payload) });
    const out = await r.json().catch(() => ({}));
    if (!r.ok || out?.code !== "00" || !out?.data?.checkoutUrl) {
      await admin.from("orders").update({ status: "CREATE_FAILED" }).eq("order_code", orderCode);
      return json({ error: "payos", detail: out?.desc || r.status }, 502);
    }
    await admin.from("orders").update({ payos_ref: out.data.paymentLinkId || null }).eq("order_code", orderCode);
    const d = out.data;
    // qrCode (chuỗi VietQR) và thông tin tài khoản để giao diện tự vẽ mã QR; checkoutUrl vẫn trả về làm phương án dự phòng.
    return json({
      checkoutUrl: d.checkoutUrl, orderCode, amount, listAmount, discount, credit, voucher: vcode, vouchers: applied, expiresAt: expiredAt * 1000,
      qrCode: typeof d.qrCode === "string" ? d.qrCode : "", bin: d.bin || "", accountNumber: d.accountNumber || "", accountName: d.accountName || "",
      description: d.description || description, label,
    });
  } catch (e) {
    return json({ error: "server", detail: String((e as Error)?.message || e) }, 500);
  }
}

if (typeof (globalThis as any).Deno !== "undefined" && (globalThis as any).Deno.serve) (globalThis as any).Deno.serve(handler);
