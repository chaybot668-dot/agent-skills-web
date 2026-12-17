/* Trang chia sẻ tĩnh: chuyển người đọc về bài trong Thư viện, giữ ?ref (nếu có). Không chứa nội dung bài. */
(function () {
  var m = /\/s\/(?:en\/)?([a-z0-9-]{2,60})\.html$/.exec(location.pathname);
  if (!m) return;
  var q = "";
  try { var r = new URLSearchParams(location.search).get("ref"); if (r && /^[A-Za-z0-9]{4,20}$/.test(r)) q = "?ref=" + r; } catch (e) { }
  location.replace("/library.html" + q + "#doc-" + m[1]);
})();
