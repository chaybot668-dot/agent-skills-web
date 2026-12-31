/* Supabase GIẢ chỉ dùng trong kiểm thử (tests/e2e.test.mjs) — không bao giờ được nạp trên web thật.
   Dữ liệu lấy từ window.__db (đặt bằng addInitScript trước khi trang chạy). */
(function () {
  const db = window.__db || {};
  window.__rpc = []; window.__ch = [];
  const now = () => new Date().toISOString();
  const session = db.guest ? null : { access_token: "t", user: { id: "u1", email: "tester@example.test", user_metadata: { name: "Tester" } } };
  function q(table) {
    const st = { f: [], head: false, op: "select", payload: null, single: false };
    const api = {
      select(c, o) { if (o && o.head) st.head = true; return api; },
      eq(k, v) { st.f.push(r => r[k] === v); return api; }, is(k, v) { st.f.push(r => (r[k] == null ? null : r[k]) === v); return api; },
      in(k, v) { st.f.push(r => v.includes(r[k])); return api; }, order() { return api; }, limit() { return api; }, range() { return api; }, gte() { return api; }, lte() { return api; }, neq() { return api; }, or() { return api; }, not() { return api; },
      maybeSingle() { st.single = true; return api; }, single() { st.single = true; return api; },
      insert(p) { st.op = "insert"; st.payload = p; return api; }, delete() { st.op = "delete"; return api; },
      upsert(p) { st.op = "upsert"; st.payload = p; return api; }, update(p) { st.op = "update"; st.payload = p; return api; },
      then(res, rej) { return Promise.resolve().then(run).then(res, rej); },
    };
    function run() {
      if ((db.missing || []).includes(table)) return { data: null, error: { code: "42P01", message: 'relation "public.' + table + '" does not exist' } };
      const rows = db[table] || (db[table] = []);
      if (st.op === "insert") { const r = Object.assign({ id: 1000 + rows.length, user_id: "u1", author_name: "Tester", is_staff: false, created_at: now() }, st.payload); rows.push(r); return { data: st.single ? r : [r], error: null }; }
      if (st.op === "delete") { db[table] = rows.filter(r => !st.f.every(f => f(r))); return { data: null, error: null }; }
      if (st.op === "upsert" || st.op === "update") { window.__writes = (window.__writes || []).concat([{ table, payload: st.payload }]); return { data: null, error: null }; }
      const rs = rows.filter(r => st.f.every(f => f(r)));
      if (st.head) return { data: null, count: rs.length, error: null };
      return { data: st.single ? rs[0] || null : rs, error: null };
    }
    return api;
  }
  const RPC = Object.assign({ forum_ok: !!db.supreme, is_admin: false, my_supreme: db.supreme ? { plan: "sp1", active: true, expires_at: new Date(Date.now() + 200 * 864e5).toISOString() } : null, my_forum_xp: 0, partner_me: { status: db.partner || "none" }, notif_mark: 1, forum_people: [], forum_unread: [], challenge_me: null }, db.rpc || {});
  const client = {
    auth: { getSession: async () => ({ data: { session } }), getUser: async () => ({ data: { user: session && session.user } }), onAuthStateChange() { return { data: { subscription: { unsubscribe() { } } } }; }, signOut: async () => ({}), updateUser: async a => { window.__userUpdate = a; if (session) session.user.user_metadata = Object.assign({}, session.user.user_metadata, a.data); return { data: {}, error: null }; }, signInWithOAuth: async () => ({}) },
    from: q,
    rpc(n, a) { window.__rpc.push([n, a]);
      if ((db.rpcMissing || []).includes(n)) return Promise.resolve({ data: null, error: { code: "PGRST202", message: "Could not find the function public." + n } });
      if (n === "kh_feed") { if ((db.missing || []).includes("kh_posts")) return Promise.resolve({ data: null, error: { code: "PGRST202", message: "Could not find the function public.kh_feed" } });
        let rs = (db.kh_posts || []).filter(p => (!a.p_type || p.type === a.p_type) && (!a.p_symbol || p.asset_symbol === a.p_symbol) && (!a.p_q || (p.title + " " + p.body).toLowerCase().includes(a.p_q.toLowerCase())) && (a.p_filter !== "unanswered" || !p.reply_count) && (a.p_filter !== "mine" || p.user_id === "u1"));
        rs = rs.map(p => Object.assign({ excerpt: (p.body || "").slice(0, 220), reply_count: 0, useful_count: 0, visibility: "members", status: "open", author_name: "Tester", created_at: new Date().toISOString() }, p)).slice(a.p_offset || 0, (a.p_offset || 0) + (a.p_limit || 20));
        return Promise.resolve({ data: rs, error: null }); }
      if (n === "academy_default_voucher" && (db.missing || []).includes("v37")) return Promise.resolve({ data: null, error: { code: "PGRST202", message: "Could not find the function public.academy_default_voucher" } });
      if (n === "kh_disclosure") return Promise.resolve({ data: (db.disc || {})[a.p_post] || null, error: null }); if (n === "notif_mark") { (db.notifications || []).forEach(x => { if (a.p_id == null || x.id === a.p_id) x.read_at = now(); }); } return Promise.resolve({ data: n in RPC ? RPC[n] : null, error: null }); },
    channel(name) { const c = { name, subs: [], on(kind, f, cb) { c.subs.push({ f, cb }); return c; }, subscribe() { window.__ch.push(c); return c; } }; return c; },
    removeChannel() { },
    functions: { invoke: async (name, o) => { const body = (o && o.body) || {}; window.__fn = (window.__fn || []).concat([[name, body]]); if (window.__rec) window.__rec(name, body);
      if (name === "okx-verify") return { data: db.okxVerify || null, error: db.okxErr ? { context: { json: async () => db.okxErr } } : null };
      if (body.action === "quote" && db.ppQuotes) { const r = db.ppQuotes[body.item + "|" + (body.voucher || "")] || { amount: 0, total: 0, discount: 0, valid: false, reason: "invalid" }; return { data: r, error: null }; }
      if (body.action === "create" && db.ppCreate) return { data: { approveUrl: db.ppCreate.approveUrl, orderCode: 5, amount: body.voucher ? db.ppCreate.withVoucher : db.ppCreate.plain }, error: null };
      if (body.quote) { const list = body.vouchers || [body.voucher], key = list.join("+"), r = (db.quotes || {})[key]; return r ? { data: Object.assign(list.length > 1 || r.stack ? { stack: true } : {}, r), error: null } : { data: { quote: {}, code: list[0], valid: false, reason: "invalid" }, error: null }; }
      if (db.payOk && body.item) return { data: { checkoutUrl: "http://site.test/pay-stub", orderCode: 777, amount: db.payOk.amount, listAmount: db.payOk.amount, discount: 0, credit: 0, qrCode: "00020101021238570010A000000727", bin: "970422", accountNumber: "0123456789", accountName: "WISTONE", description: "WS777", expiresAt: Date.now() + 900000, label: "test" }, error: null };
      return { data: null, error: { context: { json: async () => ({ error: "test_stop" }) } } }; } },
    storage: { from() { return { createSignedUrl: async () => ({ data: null, error: { message: "mock" } }), upload: async () => ({ error: { message: "mock" } }) }; } },
  };
  window.__emit = (table, event, row) => window.__ch.forEach(c => c.subs.forEach(s => { if (s.f.table === table && s.f.event === event) s.cb(event === "DELETE" ? { old: row } : { new: row }); }));
  window.supabase = { createClient: () => client };
})();
