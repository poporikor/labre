/*
 * LABRE Gateway — official domain switch
 * --------------------------------------
 * When the official LABRE site is ready, put its URL here (one line).
 * Every entry point (/ , /card/ , /id/ ) loads this file and redirects
 * immediately when OFFICIAL_URL is not empty.
 *
 * Example:
 *   const OFFICIAL_URL = "https://labre.kr";
 *   const OFFICIAL_URL = "https://labre.kr/ai";
 *
 * Leave it as "" to keep the gateway page live as it is.
 */
const OFFICIAL_URL = "";

(function () {
  var target = String(OFFICIAL_URL || "").trim();
  if (!target) return;

  // Carry the QR entry path through to the official site,
  // e.g. /card -> https://labre.kr/?src=card
  try {
    var src = new URLSearchParams(window.location.search).get("src");
    if (!src) {
      var m = window.location.pathname.match(/\/(card|id)(\/index\.html)?\/?$/);
      if (m) src = m[1];
    }
    if (src && target.indexOf("src=") === -1) {
      target += (target.indexOf("?") === -1 ? "?" : "&") + "src=" + encodeURIComponent(src);
    }
  } catch (e) {
    /* older browsers: redirect without the src parameter */
  }

  window.location.replace(target);
})();
