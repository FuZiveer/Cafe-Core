(function () {
  "use strict";

  const CAFE_AUTH_ORIGIN = "https://cafe-core.onrender.com";
  const hostname = window.location.hostname;
  const port = window.location.port || "";
  const isLoopbackHost =
    hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
  const isLocalDevServer = isLoopbackHost && port === "8787";
  const onCanonicalAuthHost = window.location.origin === CAFE_AUTH_ORIGIN;

  if (!isLocalDevServer && !onCanonicalAuthHost) {
    window.__CAFE_AUTH_ORIGIN = CAFE_AUTH_ORIGIN;
  }
})();