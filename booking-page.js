/* WISTONE CAPITAL · Trang Lịch 1:1 của thành viên: lấy phiên đăng nhập rồi gắn bộ lịch dùng chung (booking.js). */
(function () {
  "use strict";
  const AUTH = { url: "https://qgmobyxanpfoclgpfwvm.supabase.co", anonKey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" };
  function boot() {
    const el = document.getElementById("bkApp");
    if (!el || !window.WC_BK) return;
    const sb = window.supabase ? window.supabase.createClient(AUTH.url, AUTH.anonKey, { auth: Object.assign({ persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }, window.WC && WC.authStorage ? { storage: WC.authStorage } : {}) }) : null;
    const app = sb ? window.WC_BK.mount(el, sb, { admin: false }) : null;
    if (!app) return;
    sb.auth.getSession().then(r => app.start(r && r.data && r.data.session)).catch(() => app.start(null));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
