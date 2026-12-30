(() => {
  "use strict";
  const d = document.documentElement, btn = document.getElementById("lg"), title = document.querySelector("title");
  const get = () => { try { return localStorage.getItem("lang"); } catch { return null; } };
  function set(l) { d.lang = l; btn.textContent = l === "vi" ? "EN" : "VI"; document.title = title.dataset[l]; }
  const q = new URLSearchParams(location.search).get("lang"), saved = q || get();
  set(saved === "vi" || saved === "en" ? saved : /^vi/i.test(navigator.language) ? "vi" : "en");
  btn.addEventListener("click", () => { const l = d.lang === "vi" ? "en" : "vi"; set(l); try { localStorage.setItem("lang", l); localStorage.setItem("langSrc", "user"); } catch { } });

})();
