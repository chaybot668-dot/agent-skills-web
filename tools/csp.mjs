// Chèn/cập nhật <meta http-equiv="Content-Security-Policy"> cho từng trang, kèm hash SHA-256 của script nội tuyến.
// Chạy lại sau MỖI lần sửa script nội tuyến trong *.html:  node tools/csp.mjs
import fs from "node:fs"; import crypto from "node:crypto";
// wc-host.js nạp wc-ping.js từ các tên miền phụ để kiểm tra "sẵn sàng" (academy/supreme/vn/en): phải cho phép đúng các nguồn này.
const SUBS = ["https://wistonecapital.com", "https://academy.wistonecapital.com", "https://supreme.wistonecapital.com", "https://vn.wistonecapital.com", "https://en.wistonecapital.com"].join(" ");
// Cloudflare tự chèn script thống kê (Web Analytics) trên tên miền phụ qua Worker: phải cho phép, nếu không thống kê của Sếp mất.
const CF = "https://static.cloudflareinsights.com";
const SB = "https://qgmobyxanpfoclgpfwvm.supabase.co";
const base = (h, f) => [
  "default-src 'self'",
  `script-src 'self' ${SUBS} ${CF} ${h.map(x => `'sha256-${x}'`).join(" ")}`.trim(),
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  `img-src 'self' data: blob: https:`,
  "media-src 'self' blob: https:",
  `connect-src 'self' ${SB} wss://qgmobyxanpfoclgpfwvm.supabase.co https://cloudflareinsights.com`,
  // chỉ trang quản trị còn nhúng khung xem trước video (khu thành viên không còn phát video trên website)
  f === "admin.html" ? "frame-src https://www.youtube-nocookie.com https://player.vimeo.com" : f === "learn.html" ? "frame-src https://widget.mfbcdn.net" : "frame-src 'none'",
  "worker-src 'self' blob:",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join("; ");
for (const f of fs.readdirSync(".").filter(f => f.endsWith(".html"))) {
  let s = fs.readFileSync(f, "utf8");
  const hs = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => crypto.createHash("sha256").update(m[1]).digest("base64"));
  const tag = `<meta http-equiv="Content-Security-Policy" content="${base(hs, f)}">`;
  if (/<meta http-equiv="Content-Security-Policy"[^>]*>/.test(s)) s = s.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, tag);
  else s = s.replace(/(<meta charset[^>]*>)/i, `$1\n${tag}`);
  fs.writeFileSync(f, s); console.log(f, hs.length, "hash");
}
