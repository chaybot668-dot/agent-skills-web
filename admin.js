/* WISTONE CAPITAL: trang quản trị. Chọn PDF -> tự tải lên kho riêng tư và tạo sản phẩm.
   Quyền thật do MÁY CHỦ quyết định (bảng admins + Row Level Security, xem supabase/schema-v6-admin.sql).
   Trang này chỉ là giao diện: người không phải admin vào cũng không ghi được gì. */
(function () {
  "use strict";
  const AUTH = { url: "https://qgmobyxanpfoclgpfwvm.supabase.co", anonKey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71", bucket: "premium-pdfs", redirectPath: "admin.html" };
  const root = document.getElementById("adRoot");
  if (!root) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase();
  const slug = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "tai-lieu";
  const vnd = n => (n == null ? "" : Number(n).toLocaleString("vi-VN") + " đ");
  const CATS = [["foundation", "Nền tảng"], ["strategy", "Chiến lược"], ["risk", "Quản trị rủi ro"], ["tools", "Công cụ và mẫu biểu"]];
  const LEVELS = [["beginner", "Cơ bản"], ["intermediate", "Trung cấp"], ["advanced", "Nâng cao"]];

  if (!window.supabase) { root.innerHTML = `<div class="mb-box"><p>Không tải được thư viện Supabase.</p></div>`; return; }
  const sb = window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  let session = null, isAdmin = false, products = [], orders = [], msg = null, busy = false, pdfjs = null;

  const note = (type, text) => { msg = { type, text }; const m = $("#adMsg"); if (m) { m.className = "ad-msg is-" + type; m.textContent = text; m.hidden = false; } };

  function view() {
    if (!session) return `<div class="mb-box"><h1 class="mb-h2">Quản trị</h1><p>Đăng nhập bằng tài khoản Google quản trị để tiếp tục.</p><button type="button" class="btn btn-primary btn-lg" id="adLogin">Đăng nhập bằng Google</button></div>`;
    if (!isAdmin) return `<div class="mb-box"><h1 class="mb-h2">Không có quyền</h1><p>Tài khoản <b>${esc(session.user.email)}</b> không phải quản trị viên.</p><button type="button" class="btn btn-ghost" id="adOut">Đăng xuất</button></div>`;
    const opt = a => a.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("");
    const rows = products.map(p => `<tr><td><b>${esc(p.title_vi)}</b><br><small>${esc(p.id)} · ${esc(p.file_path)}</small></td><td>${esc(vnd(p.price_vnd))}</td><td>${esc(p.category || "")}</td><td>${p.active ? "Đang bán" : "Đang ẩn"}</td>
      <td class="ad-act"><button type="button" class="btn btn-ghost btn-sm" data-toggle="${esc(p.id)}">${p.active ? "Ẩn" : "Hiện"}</button><button type="button" class="btn btn-ghost btn-sm" data-del="${esc(p.id)}">Xóa</button></td></tr>`).join("");
    const grantOpts = `<option value="plan-all">Gói thành viên (toàn bộ kho)</option>` + products.map(p => `<option value="${esc(p.id)}">${esc(p.title_vi)}</option>`).join("");
    const ords = orders.map(o => `<tr><td>${esc(o.order_code)}</td><td>${esc(o.email || "")}</td><td>${esc(o.item)}</td><td>${esc(vnd(o.amount))}</td><td>${esc(o.status)}</td><td>${esc(new Date(o.created_at).toLocaleString("vi-VN"))}</td></tr>`).join("");
    return `<div class="ad-top"><h1 class="mb-h2">Quản trị WISTONE</h1><div><span class="ad-who">${esc(session.user.email)}</span><button type="button" class="btn btn-ghost btn-sm" id="adOut">Đăng xuất</button></div></div>
    <p id="adMsg" class="ad-msg${msg ? " is-" + msg.type : ""}" ${msg ? "" : "hidden"} role="status">${msg ? esc(msg.text) : ""}</p>
    <section class="mb-sec"><h2 class="mb-h2">Thêm tài liệu PDF mới</h2>
      <form id="adForm" class="ad-form" novalidate>
        <label>Tệp PDF<input type="file" id="adFile" accept="application/pdf" required></label>
        <label>Tên tiếng Việt<input type="text" id="adTv" maxlength="120" required></label>
        <label>Tên tiếng Anh<input type="text" id="adTe" maxlength="120"></label>
        <label>Mô tả tiếng Việt<textarea id="adDv" rows="2" maxlength="300"></textarea></label>
        <label>Mô tả tiếng Anh<textarea id="adDe" rows="2" maxlength="300"></textarea></label>
        <label>Giá (VND)<input type="number" id="adPrice" min="1000" step="1000" inputmode="numeric" required></label>
        <label>Nhóm<select id="adCat">${opt(CATS)}</select></label>
        <label>Cấp độ<select id="adLvl">${opt(LEVELS)}</select></label>
        <label>Số trang<input type="number" id="adPages" min="1" placeholder="tự đếm khi chọn tệp"></label>
        <label class="ad-chk"><input type="checkbox" id="adActive" checked> Hiện ngay trong kho (bỏ chọn nếu muốn ẩn tới khi sẵn sàng)</label>
        <button type="submit" class="btn btn-primary btn-lg" id="adGo">Tải lên và tạo sản phẩm</button>
      </form></section>
    <section class="mb-sec"><h2 class="mb-h2">Tài liệu (${products.length})</h2>${products.length ? `<div class="ad-tw"><table class="ad-t"><thead><tr><th>Tài liệu</th><th>Giá</th><th>Nhóm</th><th>Trạng thái</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="mb-empty">Chưa có tài liệu.</p>`}</section>
    <section class="mb-sec"><h2 class="mb-h2">Cấp quyền thủ công</h2>
      <form id="adGrant" class="ad-form ad-inline" novalidate>
        <label>Email khách<input type="email" id="gEmail" required></label>
        <label>Quyền<select id="gProd">${grantOpts}</select></label>
        <label>Số ngày (để trống = vĩnh viễn)<input type="number" id="gDays" min="1" placeholder="90 hoặc 365 cho gói"></label>
        <button type="submit" class="btn btn-primary">Cấp quyền</button>
      </form><p class="mb-fine">Khách phải đăng nhập Google ít nhất một lần để có tài khoản.</p></section>
    <section class="mb-sec"><h2 class="mb-h2">Đơn hàng gần đây</h2>${orders.length ? `<div class="ad-tw"><table class="ad-t"><thead><tr><th>Mã đơn</th><th>Email</th><th>Mua</th><th>Số tiền</th><th>Trạng thái</th><th>Thời gian</th></tr></thead><tbody>${ords}</tbody></table></div>` : `<p class="mb-empty">Chưa có đơn.</p>`}</section>`;
  }

  function paint() {
    root.innerHTML = view();
    const lg = $("#adLogin"); if (lg) lg.addEventListener("click", () => sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: new URL(AUTH.redirectPath, location.href).href } }));
    const out = $("#adOut"); if (out) out.addEventListener("click", async () => { await sb.auth.signOut(); });
    const f = $("#adFile"); if (f) f.addEventListener("change", onFile);
    const form = $("#adForm"); if (form) form.addEventListener("submit", onUpload);
    const g = $("#adGrant"); if (g) g.addEventListener("submit", onGrant);
    $$("[data-toggle]", root).forEach(b => b.addEventListener("click", () => toggle(b.dataset.toggle)));
    $$("[data-del]", root).forEach(b => b.addEventListener("click", () => remove(b.dataset.del)));
  }

  async function onFile() {   // điền tên từ tên tệp và tự đếm số trang
    const file = $("#adFile").files[0]; if (!file) return;
    if (!$("#adTv").value) $("#adTv").value = file.name.replace(/\.pdf$/i, "").replace(/[-_]+/g, " ").trim();
    try {
      if (!pdfjs) { pdfjs = await import("./vendor/pdf.min.mjs"); pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", location.href).href; }
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      $("#adPages").value = pdf.numPages;
    } catch (e) { note("warn", "Không đọc được số trang, bạn có thể nhập tay."); }
  }

  async function load() {
    const { data: sess } = await sb.auth.getSession(); session = sess && sess.session;
    isAdmin = false; products = []; orders = [];
    if (session) {
      const r = await sb.rpc("is_admin"); isAdmin = !!(r && r.data === true);
      if (isAdmin) {
        const [p, o] = await Promise.all([
          sb.from("products").select("*").neq("id", "plan-all").order("sort", { ascending: true }),
          sb.from("orders").select("order_code,email,item,amount,status,created_at").order("created_at", { ascending: false }).limit(20),
        ]);
        products = p.data || []; orders = o.data || [];
      }
    }
    paint();
  }

  async function onUpload(e) {
    e.preventDefault(); if (busy) return;
    const file = $("#adFile").files[0], tv = $("#adTv").value.trim(), price = Number($("#adPrice").value);
    if (!file || file.type !== "application/pdf") return note("err", "Hãy chọn một tệp PDF.");
    if (!tv) return note("err", "Hãy nhập tên tiếng Việt.");
    if (!Number.isInteger(price) || price < 1000) return note("err", "Giá phải là số nguyên từ 1.000 đ trở lên.");
    busy = true; const btn = $("#adGo"); btn.disabled = true; btn.textContent = "Đang tải lên…";
    let id = slug(tv); const taken = new Set(products.map(p => p.id)); for (let i = 2; taken.has(id); i++) id = slug(tv) + "-" + i;
    const path = id + ".pdf";
    try {
      const up = await sb.storage.from(AUTH.bucket).upload(path, file, { contentType: "application/pdf", upsert: false });
      if (up.error) throw new Error("Tải tệp lên thất bại: " + up.error.message);
      const row = { id, title_vi: tv, title_en: $("#adTe").value.trim() || tv, desc_vi: $("#adDv").value.trim() || null, desc_en: $("#adDe").value.trim() || null, price_vnd: price, file_path: path, pages: Number($("#adPages").value) || null, category: $("#adCat").value, level: $("#adLvl").value, active: $("#adActive").checked, sort: products.length + 1 };
      const ins = await sb.from("products").insert(row);
      if (ins.error) { await sb.storage.from(AUTH.bucket).remove([path]); throw new Error("Tạo sản phẩm thất bại: " + ins.error.message); }
      note("ok", `Đã tạo "${tv}" (mã ${id}, ${vnd(price)}).`); busy = false; await load(); note("ok", `Đã tạo "${tv}" (mã ${id}, ${vnd(price)}).`);
    } catch (err) { busy = false; note("err", err.message); btn.disabled = false; btn.textContent = "Tải lên và tạo sản phẩm"; }
  }

  async function toggle(id) {
    const p = products.find(x => x.id === id); if (!p) return;
    const r = await sb.from("products").update({ active: !p.active }).eq("id", id);
    if (r.error) return note("err", r.error.message); await load(); note("ok", `${p.active ? "Đã ẩn" : "Đã hiện"}: ${p.title_vi}`);
  }
  async function remove(id) {
    const p = products.find(x => x.id === id); if (!p) return;
    if (!confirm(`Xóa "${p.title_vi}" và tệp PDF của nó? Không hoàn tác được. Khách đã mua sẽ mất quyền xem.`)) return;
    const r = await sb.from("products").delete().eq("id", id);
    if (r.error) return note("err", r.error.message);
    await sb.storage.from(AUTH.bucket).remove([p.file_path]); await load(); note("ok", `Đã xóa: ${p.title_vi}`);
  }
  async function onGrant(e) {
    e.preventDefault();
    const email = $("#gEmail").value.trim(), prod = $("#gProd").value, d = $("#gDays").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return note("err", "Email không hợp lệ.");
    const r = await sb.rpc("admin_grant_access", { p_email: email, p_product: prod, p_days: d ? Number(d) : null });
    if (r.error) return note("err", r.error.message);
    note(r.data === "OK" ? "ok" : "warn", r.data === "OK" ? `Đã cấp quyền cho ${email}.` : String(r.data));
  }

  sb.auth.onAuthStateChange(ev => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") load(); });
  root.innerHTML = `<div class="mb-box"><p>Đang tải…</p></div>`; load();
})();
