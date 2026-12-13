(function () {
  "use strict";

  const DEFAULT_MESSAGE = "FuZiveer stopped cafe core";
  const POLL_MS = 20000;
  const HALT_VISIBLE_CLASS = "is-visible";

  let haltStopped = false;
  let haltMessage = DEFAULT_MESSAGE;
  let pollTimer = null;
  let hideAfterTransitionTimer = null;
  let adminBound = false;

  function apiBase() {
    const o = window.__CAFE_AUTH_ORIGIN;
    if (typeof o === "string" && o.trim()) return o.trim().replace(/\/$/, "");
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      return window.location.origin;
    }
    return "";
  }

  function haltApiUrl() {
    const base = apiBase();
    return base ? `${base}/api/cafe-halt` : "/api/cafe-halt";
  }

  function isCafeHaltAdmin() {
    const user = typeof window.getDiscordAuthUser === "function" ? window.getDiscordAuthUser() : null;
    return String(user?.username || "").trim().toLowerCase() === "fuziveer";
  }

  function overlayEl() {
    return document.getElementById("cafe-halt-overlay");
  }

  function prefersReducedMotion() {
    return document.documentElement.classList.contains("reduce-motion");
  }

  function transitionMs() {
    if (prefersReducedMotion()) return 0;
    const raw = getComputedStyle(document.documentElement).getPropertyValue("--motion-duration").trim();
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n * (/ms$/i.test(raw) ? 1 : 1000) : 150;
  }

  function shouldBlockVisitors() {
    return haltStopped && !isCafeHaltAdmin();
  }

  function applyHaltOverlay() {
    const overlay = overlayEl();
    if (!overlay) return;
    const block = shouldBlockVisitors();
    const messageNode = overlay.querySelector("[data-cafe-halt-message]");
    if (messageNode) messageNode.textContent = haltMessage || DEFAULT_MESSAGE;

    clearTimeout(hideAfterTransitionTimer);

    if (block) {
      overlay.hidden = false;
      overlay.setAttribute("aria-hidden", "false");
      document.documentElement.classList.add("cafe-core-halted");
      requestAnimationFrame(() => {
        overlay.classList.add(HALT_VISIBLE_CLASS);
      });
      return;
    }

    overlay.classList.remove(HALT_VISIBLE_CLASS);
    document.documentElement.classList.remove("cafe-core-halted");
    const ms = transitionMs();
    if (ms <= 0) {
      overlay.hidden = true;
      overlay.setAttribute("aria-hidden", "true");
      return;
    }
    hideAfterTransitionTimer = setTimeout(() => {
      if (!overlay.classList.contains(HALT_VISIBLE_CLASS)) {
        overlay.hidden = true;
        overlay.setAttribute("aria-hidden", "true");
      }
    }, ms + 40);
  }

  function applyHaltState(next) {
    haltStopped = next?.stopped === true;
    haltMessage =
      typeof next?.message === "string" && next.message.trim() ? next.message.trim() : DEFAULT_MESSAGE;
    applyHaltOverlay();
    syncAdminHaltUi();
    window.dispatchEvent(
      new CustomEvent("cafe-halt-change", {
        detail: { stopped: haltStopped, message: haltMessage }
      })
    );
  }

  async function refreshCafeHalt() {
    try {
      const res = await fetch(haltApiUrl(), { method: "GET", credentials: "include", cache: "no-store" });
      if (!res.ok) return false;
      applyHaltState(await res.json());
      return true;
    } catch {
      return false;
    }
  }

  async function setCafeHaltStopped(stopped) {
    if (!isCafeHaltAdmin()) return false;
    try {
      const res = await fetch(haltApiUrl(), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stopped: stopped === true })
      });
      if (!res.ok) return false;
      applyHaltState(await res.json());
      return true;
    } catch {
      return false;
    }
  }

  function schedulePoll() {
    clearTimeout(pollTimer);
    pollTimer = setTimeout(() => {
      void refreshCafeHalt().finally(schedulePoll);
    }, POLL_MS);
  }

  function syncAdminHaltUi() {
    const btn = document.getElementById("settings-admin-halt-btn");
    const status = document.getElementById("settings-admin-halt-status");
    const admin = isCafeHaltAdmin();
    if (status) {
      const showStatus = admin && haltStopped;
      status.hidden = !showStatus;
      status.classList.toggle("hidden", !showStatus);
    }
    if (!btn) return;
    btn.disabled = !admin;
    if (!admin) {
      btn.textContent = "Disable Cafe Core";
      btn.classList.remove("settings-admin-halt-btn--live");
      return;
    }
    if (haltStopped) {
      btn.textContent = "Enable Cafe Core";
      btn.classList.add("settings-admin-halt-btn--live");
      btn.setAttribute("aria-pressed", "true");
    } else {
      btn.textContent = "Disable Cafe Core";
      btn.classList.remove("settings-admin-halt-btn--live");
      btn.setAttribute("aria-pressed", "false");
    }
  }

  function bindAdminHaltButton() {
    if (adminBound) return;
    const btn = document.getElementById("settings-admin-halt-btn");
    if (!btn) return;
    adminBound = true;
    btn.addEventListener("click", () => {
      if (!isCafeHaltAdmin()) return;
      const enabling = haltStopped;
      if (!enabling) {
        const ok = window.confirm(
          "Stop Café Core for all visitors? They will see a full-screen loading message until you enable it again."
        );
        if (!ok) return;
      }
      btn.disabled = true;
      void setCafeHaltStopped(!haltStopped).finally(() => {
        syncAdminHaltUi();
      });
    });
  }

  function init() {
    bindAdminHaltButton();
    syncAdminHaltUi();
    void refreshCafeHalt().finally(schedulePoll);
    window.addEventListener("cafe-discord-auth-change", () => {
      applyHaltOverlay();
      syncAdminHaltUi();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void refreshCafeHalt();
    });
  }

  window.CafeHalt = {
    refresh: refreshCafeHalt,
    setStopped: setCafeHaltStopped,
    isStopped() {
      return haltStopped;
    },
    syncAdminUi: syncAdminHaltUi
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();