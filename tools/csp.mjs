// Chèn/cập nhật <meta http-equiv="Content-Security-Policy"> cho từng trang, kèm hash SHA-256 của script nội tuyến.
// Chạy lại sau MỖI lần sửa script nội tuyến trong *.html:  node tools/csp.mjs
import fs from "node:fs"; import crypto from "node:crypto";
const SB = "https://qgmobyxanpfoclgpfwvm.supabase.co";
const base = h => [
  "default-src 'self'",
  `script-src 'self' ${h.map(x => `'sha256-${x}'`).join(" ")}`.trim(),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  `img-src 'self' data: blob: https:`,
  "media-src 'self' blob: https:",
  `connect-src 'self' ${SB} wss://qgmobyxanpfoclgpfwvm.supabase.co`,
  "frame-src https://www.youtube-nocookie.com https://player.vimeo.com",
  "worker-src 'self' blob:",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join("; ");
for (const f of fs.readdirSync(".").filter(f => f.endsWith(".html"))) {
  let s = fs.readFileSync(f, "utf8");
  const hs = [...s.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => crypto.createHash("sha256").update(m[1]).digest("base64"));
  const tag = `<meta http-equiv="Content-Security-Policy" content="${base(hs)}">`;
  if (/<meta http-equiv="Content-Security-Policy"[^>]*>/.test(s)) s = s.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, tag);
  else s = s.replace(/(<meta charset[^>]*>)/i, `$1\n${tag}`);
  fs.writeFileSync(f, s); console.log(f, hs.length, "hash");
}
