(function () {
  "use strict";
  const PING_PATH = "/api/nav-flags";
  const PING_TIMEOUT_MS = 9000;
  const RECHECK_ONLINE_MS = 120000;
  const RECHECK_OFFLINE_MS = 25000;
  let reachable = null;
  let pollTimer = null;
  let pingInFlight = null;
  let lastNavFlagsFromPing = null;
  function normalizeNavFlagsPayload(data) {
    if (!data || data.ok !== true) return null;
    return {
      scrims: data.scrims === true,
      mouseCompare: data.mouseCompare !== false
    };
  }
  function apiBase() {
    const o = window.__CAFE_AUTH_ORIGIN;
    if (typeof o === "string" && o.trim()) return o.trim().replace(/\/$/, "");
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      return window.location.origin;
    }
    return "";
  }
  function shouldMonitorApi() {
    return Boolean(apiBase());
  }
  function pingUrl() {
    const base = apiBase();
    return base ? `${base}${PING_PATH}` : PING_PATH;
  }
  function badgeWrapEl() {
    return document.getElementById("topbar-cafe-api-status");
  }
  function badgeEl() {
    return document.getElementById("cafe-api-offline-badge");
  }
  function isWakeupBannerVisible() {
    const wrap = document.getElementById("topbar-bl-wakeup");
    if (!wrap) return false;
    return !wrap.classList.contains("hidden") && wrap.getAttribute("aria-hidden") === "false";
  }
  function scheduleRecheck() {
    clearTimeout(pollTimer);
    if (!shouldMonitorApi()) return;
    const delay = reachable === false ? RECHECK_OFFLINE_MS : RECHECK_ONLINE_MS;
    pollTimer = setTimeout(() => void checkApiReachability(), delay);
  }
  function setReachable(next, { reason } = {}) {
    if (!shouldMonitorApi()) {
      reachable = null;
      syncBadgeUi();
      return;
    }
    const value = next === true;
    if (reachable === value && !reason) {
      scheduleRecheck();
      return;
    }
    reachable = value;
    syncBadgeUi();
    window.dispatchEvent(
      new CustomEvent("cafe-api-status-change", {
        detail: { reachable: value, reason: reason || null, apiBase: apiBase() }
      })
    );
    scheduleRecheck();
  }
  function syncBadgeUi() {
    const wrap = badgeWrapEl();
    const el = badgeEl();
    if (!wrap || !el) return;
    const browserOffline = typeof navigator !== "undefined" && navigator.onLine === false;
    const needsBanner = shouldMonitorApi() && (browserOffline || reachable === false);
    const show = needsBanner && !isWakeupBannerVisible();
    wrap.classList.toggle("hidden", !show);
    wrap.hidden = !show;
    wrap.classList.toggle("flex", show);
    wrap.setAttribute("aria-hidden", show ? "false" : "true");
    const label = el.querySelector(".cafe-api-offline-badge__label");
    if (label) {
      label.textContent = browserOffline ? "Offline" : "Server unavailable";
    }
    const tip = browserOffline
      ? "You are offline. Cloud features need a connection."
      : "Discord sign-in, leaderboards, and live settings need the Café Core server. Static tools still work.";
    el.dataset.tooltip = tip;
  }
  async function checkApiReachability() {
    if (!shouldMonitorApi()) return true;
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      lastNavFlagsFromPing = null;
      setReachable(false, { reason: "browser-offline" });
      return false;
    }
    if (pingInFlight) return pingInFlight;
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId = controller
      ? setTimeout(() => controller.abort(), PING_TIMEOUT_MS)
      : null;
    pingInFlight = (async () => {
      try {
        const res = await fetch(pingUrl(), {
          method: "GET",
          credentials: "include",
          cache: "no-store",
          signal: controller?.signal
        });
        if (timeoutId) clearTimeout(timeoutId);
        if (!res.ok) {
          lastNavFlagsFromPing = null;
          setReachable(false, { reason: `http-${res.status}` });
          return false;
        }
        const data = await res.json();
        lastNavFlagsFromPing = normalizeNavFlagsPayload(data);
        setReachable(true, { reason: "ping" });
        return true;
      } catch {
        if (timeoutId) clearTimeout(timeoutId);
        lastNavFlagsFromPing = null;
        setReachable(false, { reason: "network" });
        return false;
      } finally {
        pingInFlight = null;
      }
    })();
    return pingInFlight;
  }
  function bindBadgeTooltip() {
    const el = badgeEl();
    if (!el || el.dataset.tipBound === "1") return;
    el.dataset.tipBound = "1";
    const show = () => {
      const text = el.dataset.tooltip || "";
      if (typeof positionTopbarActionTooltip === "function") positionTopbarActionTooltip(el, text);
    };
    const hide = () => {
      if (typeof hideTopbarActionTooltip === "function") hideTopbarActionTooltip();
    };
    el.addEventListener("mouseenter", show);
    el.addEventListener("focus", show);
    el.addEventListener("mouseleave", hide);
    el.addEventListener("blur", hide);
    window.addEventListener("resize", hide);
  }
  function init() {
    if (!shouldMonitorApi()) return;
    syncBadgeUi();
    bindBadgeTooltip();
    window.addEventListener("online", () => {
      syncBadgeUi();
      void checkApiReachability();
    });
    window.addEventListener("offline", () => setReachable(false, { reason: "browser-offline" }));
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void checkApiReachability();
    });
    window.addEventListener("cafe-scrim-ws-status", () => syncBadgeUi());
    window.syncCafeApiOfflineBadge = syncBadgeUi;
    void checkApiReachability();
  }
  window.CafeApiStatus = {
    apiBase,
    shouldMonitorApi,
    check: checkApiReachability,
    setReachable,
    isReachable() {
      return reachable === true;
    },
    getNavFlagsFromLastPing() {
      return lastNavFlagsFromPing;
    }
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();