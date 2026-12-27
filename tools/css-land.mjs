// Tạo style.land.css: phần của style.css mà các trang giới thiệu thực sự dùng (nhẹ hơn, tải nhanh hơn).
// style.css vẫn là nguồn duy nhất. Sửa style.css, HTML hoặc JS của các trang dưới đây xong thì chạy lại:
//   npm i --no-save purgecss@7 esbuild && node tools/css-land.mjs
// tests/land.test.mjs báo lỗi nếu quên chạy lại sau khi đổi style.css.
import fs from "node:fs"; import crypto from "node:crypto"; import { createRequire } from "node:module";
const req = createRequire(process.env.TOOLS_DIR ? process.env.TOOLS_DIR + "/x.js" : import.meta.url);
const { PurgeCSS } = req("purgecss"), esbuild = req("esbuild");
export const PAGES = ["index.html", "quant-trading.html", "thi-quy.html", "nghien-cuu.html", "academy.html", "supreme.html"];
const pages = PAGES.filter(f => fs.existsSync(f)), js = new Set();
for (const f of pages) for (const m of fs.readFileSync(f, "utf8").matchAll(/<script src="([^"?]+)/g)) js.add(m[1]);
["profile.js", "share.js", "notify.js", "challenge.js", "library.js", "pay.js", "social.js"].forEach(f => js.add(f));   // nạp muộn
const src = fs.readFileSync("style.css", "utf8");
const out = await new PurgeCSS().purge({
  content: [...pages, ...js].filter(f => fs.existsSync(f) && !f.startsWith("vendor/")).map(f => ({ raw: fs.readFileSync(f, "utf8"), extension: f.split(".").pop() })),
  css: [{ raw: src }],
  // tách mọi từ trong HTML/JS; tên lớp ghép động ("wc-" + x) được giữ nhờ danh sách tiền tố
  defaultExtractor: s => [...(s.match(/[A-Za-z0-9_-]+/g) || []), ...(s.match(/[^<>"'`\s]+/g) || [])],
  safelist: { standard: [/^is-/, /^has-/, /^th-/, /^spk/, /^data-/], deep: [/data-theme/, /data-tier/, /:lang/] },
});
const min = esbuild.transformSync(out[0].css, { loader: "css", minify: true, target: ["chrome100", "safari15", "firefox100"] }).code;
fs.writeFileSync("style.land.css", `/* TỰ TẠO từ style.css bằng tools/css-land.mjs. Đừng sửa tay. nguồn:${crypto.createHash("sha256").update(src).digest("hex").slice(0, 16)} */\n` + min);
console.log("style.css", src.length, "→ style.land.css", min.length);
