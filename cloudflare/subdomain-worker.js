/* WISTONE CAPITAL: Cloudflare Worker phục vụ các tên miền phụ từ CÙNG một website trên GitHub Pages.
     academy.wistonecapital.com  ->  mở landing academy.html ở gốc "/" (khu vực học viên: account.html)
     supreme.wistonecapital.com  ->  mở landing supreme.html ở gốc "/" (khu Supreme: forum.html, learn.html)
     vn.wistonecapital.com       ->  trang chủ ở gốc "/" (giao diện tiếng Việt; ngôn ngữ do trang tự chọn theo tên miền)
     en.wistonecapital.com       ->  trang chủ ở gốc "/" (giao diện tiếng Anh)
   Mọi đường dẫn khác (style.css, img/..., library.html...) được chuyển tiếp nguyên vẹn tới trang chính.
   GitHub Pages chỉ cho MỘT tên miền riêng cho mỗi site, nên cần lớp này để có thêm tên miền phụ mà không phải nhân đôi mã nguồn.
   Cách dựng: supabase/HUONG-DAN.md mục 18 và 21. Worker không lưu gì, không đọc cookie đăng nhập (cookie bị bỏ trước khi gọi trang gốc). */
const ORIGIN = "https://wistonecapital.com";
// Giá trị: trang mở ở gốc "/" của tên miền đó. Chuỗi rỗng = để nguyên (trang chủ).
const HOME = {
  "academy.wistonecapital.com": "/academy.html",
  "supreme.wistonecapital.com": "/supreme.html",
  "vn.wistonecapital.com": "",
  "en.wistonecapital.com": "",
};

export default {
  async fetch(req) {
    const u = new URL(req.url);
    if (!Object.prototype.hasOwnProperty.call(HOME, u.hostname)) return new Response("Not found", { status: 404 });
    const home = HOME[u.hostname];
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });

    let path = u.pathname;
    if (home && (path === "/" || path === "/index.html")) path = home;
    const target = new URL(path + u.search, ORIGIN);

    const h = new Headers(req.headers);
    h.delete("cookie");                       // cookie đăng nhập không đi tới máy chủ trang tĩnh
    h.delete("host");
    const res = await fetch(target.toString(), { method: req.method, headers: h, redirect: "manual" });

    const out = new Headers(res.headers);
    if (res.status >= 300 && res.status < 400) {   // nếu trang gốc chuyển hướng về chính nó, giữ khách ở tên miền phụ
      const loc = res.headers.get("location");
      if (loc) { const l = new URL(loc, target); if (l.origin === ORIGIN) { l.protocol = "https:"; l.host = u.host; out.set("location", l.toString()); } }
    }
    out.set("X-Content-Type-Options", "nosniff");
    out.set("Referrer-Policy", "strict-origin-when-cross-origin");
    out.set("Strict-Transport-Security", "max-age=31536000");
    if (home && path === home) out.set("Cache-Control", "no-cache");   // trang đăng nhập luôn lấy bản mới
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
  },
};
