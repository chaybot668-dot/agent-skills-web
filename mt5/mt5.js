(() => {
  "use strict";
  const d = document.documentElement, btn = document.getElementById("lg"), title = document.querySelector("title");
  const get = () => { try { return localStorage.getItem("lang"); } catch { return null; } };
  function set(l) { d.lang = l; btn.textContent = l === "vi" ? "EN" : "VI"; document.title = title.dataset[l]; }
  const q = new URLSearchParams(location.search).get("lang"), saved = q || get();
  set(saved === "vi" || saved === "en" ? saved : /^vi/i.test(navigator.language) ? "vi" : "en");
  btn.addEventListener("click", () => { const l = d.lang === "vi" ? "en" : "vi"; set(l); try { localStorage.setItem("lang", l); localStorage.setItem("langSrc", "user"); } catch { } });

  /* Đăng ký mua: gửi vào hộp thư liên hệ có sẵn (contact_submit, SQL v69), máy chủ báo Telegram cho admin. Trang không cấp mã. */
  const f = document.getElementById("reg");
  if (!f) return;
  const msg = f.querySelector(".msg"), send = f.querySelector("button");
  const say = (vi, en) => { msg.textContent = d.lang === "vi" ? vi : en; };
  f.addEventListener("input", e => e.target.classList.remove("err"));
  f.addEventListener("submit", async e => {
    e.preventDefault();
    const v = n => f.elements[n].value.trim();
    const bad = ["name", "email", "contact", "account", "broker"].filter(n => !v(n) || (n === "email" && !/^\S+@\S+\.\S+$/.test(v(n))) || (n === "account" && !/^\d{4,15}$/.test(v(n))));
    bad.forEach(n => f.elements[n].classList.add("err"));
    if (bad.length) return say("Vui lòng điền đủ; email đúng dạng, số tài khoản MT5 chỉ gồm chữ số.", "Please fill in every field; a valid email, and digits only for the MT5 account.");
    send.disabled = true; say("Đang gửi...", "Sending...");
    const body = "[ĐĂNG KÝ MUA MT5] " + v("product") + "\nTài khoản MT5: " + v("account") + " · Sàn: " + v("broker") + "\nLiên hệ: " + v("contact");
    try {
      const r = await fetch("https://qgmobyxanpfoclgpfwvm.supabase.co/rest/v1/rpc/contact_submit", { method: "POST", signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined, headers: { "Content-Type": "application/json", apikey: "sb_publishable_IWf00NPmxrOtepvJa9GQag_FQOj5-71" }, body: JSON.stringify({ p_name: v("name"), p_email: v("email"), p_message: body, p_lang: d.lang }) });
      const j = r.ok ? await r.json() : null;
      if (j && j.ok) { f.reset(); say("Đã gửi. Admin sẽ liên hệ lại với bạn.", "Sent. The admin will contact you."); }
      else if (j && (j.error === "busy" || j.error === "closed_hour")) say("Hộp thư đang bận. Vui lòng thử lại sau.", "The inbox is busy. Please try again later.");
      else say("Chưa gửi được. Vui lòng thử lại sau ít phút.", "Not sent. Please try again in a few minutes.");
    } catch { say("Chưa gửi được. Kiểm tra mạng rồi thử lại.", "Not sent. Check your connection and try again."); }
    send.disabled = false;
  });
})();
