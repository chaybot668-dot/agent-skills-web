// Cloudflare Worker: nhận email từ form WISTONE CAPITAL và tự động gửi tài liệu.
// Cấu hình trong Cloudflare (Workers > Settings):
//   Variables:  DOC_URL_VI, DOC_URL_EN (link tải tài liệu), FROM (vd: docs@wistonecapital.com), ALLOW_ORIGIN (https://wistonecapital.com)
//   Binding:    EMAIL  -> dịch vụ gửi email của Cloudflare (Email Sending / send_email)
// Lưu ý: Email Routing chỉ CHUYỂN TIẾP thư đến; gửi thư ra cho khách cần dịch vụ gửi email (outbound).
const TXT = {
  vi: { s: "Tài liệu từ WISTONE CAPITAL", b: u => `Cảm ơn bạn đã đăng ký.\n\nTải tài liệu tại: ${u}\n\nNội dung chỉ mang tính giáo dục, không phải lời khuyên đầu tư.\n— WISTONE CAPITAL` },
  en: { s: "Your material from WISTONE CAPITAL", b: u => `Thank you for signing up.\n\nDownload here: ${u}\n\nFor educational purposes only, not investment advice.\n— WISTONE CAPITAL` },
};
export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": env.ALLOW_ORIGIN || "*", "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type" };
    if (req.method === "OPTIONS") return new Response(null, { headers: cors });
    if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
    let d; try { d = await req.json(); } catch { return new Response("Bad request", { status: 400, headers: cors }); }
    const email = String(d.email || "").trim(), lang = d.lang === "vi" ? "vi" : "en";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) return new Response("Invalid email", { status: 400, headers: cors });
    const url = lang === "vi" ? env.DOC_URL_VI : env.DOC_URL_EN;
    if (!url) return new Response("Not configured", { status: 500, headers: cors });
    try {
      await env.EMAIL.send({ to: email, from: env.FROM, subject: TXT[lang].s, text: TXT[lang].b(url) });
    } catch { return new Response("Send failed", { status: 502, headers: cors }); }
    return new Response("ok", { headers: cors });
  },
};
