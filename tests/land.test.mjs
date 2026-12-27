// style.land.css phải được tạo từ style.css hiện tại; các trang mới phải có đủ phần chính và không trỏ tới liên kết hỏng.
import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs"; import crypto from "node:crypto";
const rd = f => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
test("style.land.css khớp style.css (nếu lỗi: chạy tools/css-land.mjs)", () => {
  assert.ok(rd("style.land.css").includes("nguồn:" + crypto.createHash("sha256").update(rd("style.css")).digest("hex").slice(0, 16)));
});
test("liên kết nội bộ và neo của trang giới thiệu đều tồn tại", () => {
  const bad = [];
  for (const f of ["index.html", "quant-trading.html", "nghien-cuu.html", "thi-quy.html", "404.html", "academy.html", "supreme.html"]) for (const [, h] of rd(f).matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|data:|#okx|#journey|#$)/.test(h)) continue;
    const [p, a] = h.replace(/^\//, "").split("#"), file = p.split("?")[0] || f;
    if (!fs.existsSync(new URL("../" + file, import.meta.url))) bad.push(f + " → " + h);
    else if (a && file.endsWith(".html") && !["account.html", "partner.html", "library.html"].includes(file) && !rd(file).includes(`id="${a}"`)) bad.push(f + " → " + h);
  }
  assert.deepEqual(bad, []);
});
test("chỉ số rủi ro khớp dữ liệu tháng", () => {
  for (const L of Object.values(JSON.parse(rd("data/qt-metrics.json")).levels)) {
    const r = L.months.map(m => m[1]), mu = r.reduce((a, b) => a + b) / r.length, sd = Math.sqrt(r.reduce((a, b) => a + (b - mu) ** 2, 0) / (r.length - 1)), dn = Math.sqrt(r.reduce((a, b) => a + Math.min(0, b) ** 2, 0) / r.length);
    assert.ok(Math.abs(mu / sd * Math.sqrt(12) - L.sharpe) < .01); assert.ok(Math.abs(mu / dn * Math.sqrt(12) - L.sortino) < .01); assert.ok(Math.abs(L.net / L.dd_equity - L.rf) < .01);
  }
});
