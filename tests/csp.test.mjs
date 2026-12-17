/* Hồi quy bảo mật: mọi trang HTML có CSP, hash script nội tuyến khớp, không còn script nội tuyến không được cấp phép.
   Chạy: node --test tests/csp.test.mjs   (nếu sửa script nội tuyến: node tools/csp.mjs để cập nhật hash) */
import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import crypto from "node:crypto";
import path from "node:path"; import url from "node:url";
const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), "..");
for (const f of fs.readdirSync(ROOT).filter(f => f.endsWith(".html"))) test("CSP hợp lệ: " + f, () => {
  const s = fs.readFileSync(path.join(ROOT, f), "utf8");
  const m = s.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/); assert.ok(m, "thiếu meta CSP");
  const csp = m[1];
  for (const h of ["academy", "supreme", "vn", "en"]) assert.ok(new RegExp("script-src[^;]*https://" + h + "\\.wistonecapital\\.com").test(csp), "thiếu nguồn wc-ping " + h);
  assert.match(csp, /object-src 'none'/); assert.match(csp, /base-uri 'self'/);
  assert.doesNotMatch(csp, /script-src[^;]*'unsafe-(inline|eval)'/);
  for (const x of s.matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.ok(csp.includes("'sha256-" + crypto.createHash("sha256").update(x[1]).digest("base64") + "'"), "hash script nội tuyến không khớp");
  assert.doesNotMatch(s, /\son(click|load|error|submit|change)\s*=/i, "có trình xử lý sự kiện nội tuyến");
});
test("vercel.json không còn được phục vụ", () => assert.equal(fs.existsSync(path.join(ROOT, "vercel.json")), false));
