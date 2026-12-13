(function () {
  "use strict";

  const DEFAULT_MESSAGE = "FuZiveer stopped cafe core";
  const POLL_MS = 45000;
  const INTEGRITY_MS = 900;
  const HALT_VISIBLE_CLASS = "is-visible";

  let haltStopped = false;
  let haltMessage = DEFAULT_MESSAGE;
  let haltRevision = 0;
  let pollTimer = null;
  let integrityTimer = null;
  let overlayObserver = null;
  let haltWs = null;
  let haltWsReconnectTimer = null;
  let haltWsManualClose = false;
  let hideAfterTransitionTimer = null;
  let overlayShowToken = 0;
  let adminBound = false;
  let confirmModalBound = false;
  let overlayTemplateHtml = "";
  const HALT_SHELL_SKIP_IDS = new Set(["cafe-halt-overlay", "cafe-halt-confirm-modal"]);

  function apiBase() {
    const o = window.__CAFE_AUTH_ORIGIN;
    if (typeof o === "string" && o.trim()) return o.trim().replace(/\/$/, "");
    if (window.location.protocol === "http:" || window.location.protocol === "https://") {
      return window.location.origin;
    }
    return "";
  }

  function haltApiUrl() {
    const base = apiBase();
    return base ? `${base}/api/cafe-halt` : "/api/cafe-halt";
  }

  function wsBase() {
    const base = apiBase();
    if (!base) return "";
    if (base.startsWith("https://")) return `wss://${base.slice(8)}`;
    if (base.startsWith("http://")) return `ws://${base.slice(7)}`;
    return "";
  }

  function isCafeHaltAdmin() {
    const user = typeof window.getDiscordAuthUser === "function" ? window.getDiscordAuthUser() : null;
    return String(user?.username || "").trim().toLowerCase() === "fuziveer";
  }

  function shouldBlockVisitors() {
    return haltStopped && !isCafeHaltAdmin();
  }

  function overlayEl() {
    return document.getElementById("cafe-halt-overlay");
  }

  function confirmModalEl() {
    return document.getElementById("cafe-halt-confirm-modal");
  }

  function portalConfirmModal() {
    const modal = confirmModalEl();
    if (!modal || modal.parentElement === document.body) return;
    document.body.appendChild(modal);
  }

  function portalOverlayToBody(overlay) {
    if (!overlay || overlay.parentElement === document.body) return;
    document.body.appendChild(overlay);
  }

  function captureOverlayTemplate() {
    const el = overlayEl();
    if (el) overlayTemplateHtml = el.outerHTML;
  }

  function ensureOverlayNode() {
    let overlay = overlayEl();
    if (overlay) return overlay;
    if (!overlayTemplateHtml) captureOverlayTemplate();
    if (!overlayTemplateHtml) return null;
    const wrap = document.createElement("div");
    wrap.innerHTML = overlayTemplateHtml.trim();
    overlay = wrap.firstElementChild;
    if (!overlay) return null;
    document.body.appendChild(overlay);
    return overlay;
  }

  function transitionMs() {
    if (document.documentElement.classList.contains("reduce-motion")) return 0;
    const raw = getComputedStyle(document.documentElement).getPropertyValue("--motion-duration").trim();
    const n = parseFloat(raw);
    return Number.isFinite(n) ? n * (/ms$/i.test(raw) ? 1 : 1000) : 150;
  }

  function setShellInert(inert) {
    for (const child of document.body.children) {
      if (!(child instanceof HTMLElement)) continue;
      if (HALT_SHELL_SKIP_IDS.has(child.id)) continue;
      if (inert) {
        child.setAttribute("inert", "");
        child.setAttribute("aria-hidden", "true");
        child.dataset.cafeHaltInerted = "1";
      } else if (child.dataset.cafeHaltInerted === "1") {
        child.removeAttribute("inert");
        child.removeAttribute("aria-hidden");
        delete child.dataset.cafeHaltInerted;
      }
    }
    document.documentElement.classList.toggle("cafe-core-halted", inert);
  }

  function onVisitorHaltKeydown(event) {
    if (!shouldBlockVisitors()) return;
    const key = String(event.key || "");
    if (key === "F12") {
      event.preventDefault();
      return;
    }
    if (event.ctrlKey && event.shiftKey && (key === "I" || key === "J" || key === "C")) {
      event.preventDefault();
      return;
    }
    if (event.ctrlKey && (key === "u" || key === "U")) {
      event.preventDefault();
    }
  }

  function bindVisitorHaltKeys() {
    document.removeEventListener("keydown", onVisitorHaltKeydown, true);
    if (!shouldBlockVisitors()) return;
    document.addEventListener("keydown", onVisitorHaltKeydown, true);
  }

  function paintOverlayMessage(overlay) {
    const node = overlay.querySelector("[data-cafe-halt-message]");
    if (node) node.textContent = haltMessage || DEFAULT_MESSAGE;
  }

  function showVisitorHaltOverlay() {
    const overlay = ensureOverlayNode();
    if (!overlay) return;
    portalOverlayToBody(overlay);
    paintOverlayMessage(overlay);
    overlay.style.removeProperty("display");
    overlay.style.removeProperty("visibility");
    overlay.style.removeProperty("opacity");
    overlay.style.removeProperty("pointer-events");
    overlay.hidden = false;
    overlay.removeAttribute("hidden");
    overlay.setAttribute("aria-hidden", "false");
    setShellInert(true);
    bindVisitorHaltKeys();
    const token = ++overlayShowToken;
    requestAnimationFrame(() => {
      if (token !== overlayShowToken || !shouldBlockVisitors()) return;
      overlay.classList.add(HALT_VISIBLE_CLASS);
    });
    startIntegrityWatch();
  }

  function hideVisitorHaltOverlay() {
    overlayShowToken += 1;
    clearTimeout(hideAfterTransitionTimer);
    stopIntegrityWatch();
    bindVisitorHaltKeys();
    setShellInert(false);
    const overlay = overlayEl();
    if (!overlay) return;
    overlay.classList.remove(HALT_VISIBLE_CLASS);
    overlay.setAttribute("aria-hidden", "true");
    const ms = transitionMs();
    if (ms <= 0) {
      overlay.hidden = true;
      return;
    }
    hideAfterTransitionTimer = setTimeout(() => {
      if (!shouldBlockVisitors()) overlay.hidden = true;
    }, ms + 32);
  }

  function repairVisitorHaltOverlay() {
    if (!shouldBlockVisitors()) return;
    let overlay = overlayEl();
    if (!overlay) overlay = ensureOverlayNode();
    if (!overlay) return;
    portalOverlayToBody(overlay);
    if (!overlay.classList.contains(HALT_VISIBLE_CLASS) || overlay.hidden) {
      paintOverlayMessage(overlay);
      overlay.hidden = false;
      overlay.removeAttribute("hidden");
      overlay.classList.add(HALT_VISIBLE_CLASS);
      overlay.setAttribute("aria-hidden", "false");
    }
    setShellInert(true);
  }

  function startIntegrityWatch() {
    if (integrityTimer != null) return;
    repairVisitorHaltOverlay();
    integrityTimer = window.setInterval(repairVisitorHaltOverlay, INTEGRITY_MS);
    if (overlayObserver || typeof MutationObserver === "undefined") return;
    overlayObserver = new MutationObserver(() => repairVisitorHaltOverlay());
    const overlay = overlayEl();
    if (overlay) {
      overlayObserver.observe(overlay, {
        attributes: true,
        attributeFilter: ["class", "hidden", "style", "aria-hidden"]
      });
      overlayObserver.observe(document.body, { childList: true });
    }
  }

  function stopIntegrityWatch() {
    if (integrityTimer != null) {
      clearInterval(integrityTimer);
      integrityTimer = null;
    }
    if (overlayObserver) {
      overlayObserver.disconnect();
      overlayObserver = null;
    }
    document.removeEventListener("keydown", onVisitorHaltKeydown, true);
  }

  function syncVisitorHaltUi() {
    if (shouldBlockVisitors()) showVisitorHaltOverlay();
    else hideVisitorHaltOverlay();
  }

  function applyHaltState(next) {
    if (!next || next.ok === false) return;
    const nextStopped = next.stopped === true;
    const rev = Math.max(0, Math.round(Number(next?.revision) || 0));

    if (!nextStopped) {
      haltStopped = false;
      if (rev > haltRevision) haltRevision = rev;
      else if (haltRevision > 0) haltRevision += 1;
    } else {
      if (haltRevision > 0 && rev > 0 && rev < haltRevision) return;
      haltStopped = true;
      if (rev >= haltRevision) haltRevision = rev;
    }

    haltMessage =
      typeof next?.message === "string" && next.message.trim() ? next.message.trim() : DEFAULT_MESSAGE;

    syncVisitorHaltUi();
    syncAdminHaltUi();
    window.dispatchEvent(
      new CustomEvent("cafe-halt-change", {
        detail: { stopped: haltStopped, message: haltMessage, revision: haltRevision }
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

  function connectCafeHaltWebSocket() {
    const base = wsBase();
    if (!base) return;
    if (haltWs && (haltWs.readyState === WebSocket.OPEN || haltWs.readyState === WebSocket.CONNECTING)) {
      return;
    }
    haltWsManualClose = false;
    let ws;
    try {
      ws = new WebSocket(`${base}/ws/cafe-halt`);
    } catch {
      scheduleHaltWsReconnect();
      return;
    }
    haltWs = ws;
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data || ""));
        if (msg?.type !== "cafe_halt" || msg.ok !== true) return;
        applyHaltState(msg);
      } catch {
      }
    };
    ws.onclose = () => {
      if (haltWs === ws) haltWs = null;
      scheduleHaltWsReconnect();
    };
    ws.onerror = () => {
      try {
        ws.close();
      } catch {
      }
    };
  }

  function scheduleHaltWsReconnect() {
    if (haltWsManualClose) return;
    clearTimeout(haltWsReconnectTimer);
    haltWsReconnectTimer = setTimeout(() => {
      haltWsReconnectTimer = null;
      connectCafeHaltWebSocket();
    }, 3000);
  }

  function disconnectCafeHaltWebSocket() {
    haltWsManualClose = true;
    clearTimeout(haltWsReconnectTimer);
    haltWsReconnectTimer = null;
    const ws = haltWs;
    haltWs = null;
    if (!ws) return;
    ws.onclose = null;
    ws.onerror = null;
    try {
      ws.close();
    } catch {
    }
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

  function openHaltConfirmModal() {
    portalConfirmModal();
    const modal = confirmModalEl();
    if (!modal) return;
    modal.classList.remove("hidden");
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("cafe-halt-confirm-open");
    document.getElementById("cafe-halt-confirm-yes")?.focus();
  }

  function closeHaltConfirmModal() {
    const modal = confirmModalEl();
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.classList.add("hidden");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("cafe-halt-confirm-open");
  }

  function bindHaltConfirmModal() {
    if (confirmModalBound) return;
    const modal = confirmModalEl();
    if (!modal) return;
    confirmModalBound = true;
    portalConfirmModal();
    document.getElementById("cafe-halt-confirm-backdrop")?.addEventListener("click", closeHaltConfirmModal);
    document.getElementById("cafe-halt-confirm-no")?.addEventListener("click", closeHaltConfirmModal);
    document.getElementById("cafe-halt-confirm-yes")?.addEventListener("click", () => {
      closeHaltConfirmModal();
      const adminBtn = document.getElementById("settings-admin-halt-btn");
      if (adminBtn) adminBtn.disabled = true;
      void setCafeHaltStopped(true).finally(() => syncAdminHaltUi());
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (!modal.classList.contains("is-open")) return;
      event.preventDefault();
      closeHaltConfirmModal();
    });
  }

  function bindAdminHaltButton() {
    if (adminBound) return;
    const btn = document.getElementById("settings-admin-halt-btn");
    if (!btn) return;
    adminBound = true;
    btn.addEventListener("click", () => {
      if (!isCafeHaltAdmin()) return;
      if (haltStopped) {
        btn.disabled = true;
        void setCafeHaltStopped(false).finally(() => syncAdminHaltUi());
        return;
      }
      openHaltConfirmModal();
    });
  }

  function init() {
    captureOverlayTemplate();
    portalOverlayToBody(overlayEl());
    bindHaltConfirmModal();
    bindAdminHaltButton();
    syncAdminHaltUi();
    connectCafeHaltWebSocket();
    void refreshCafeHalt().finally(schedulePoll);
    window.addEventListener("cafe-discord-auth-change", () => {
      syncVisitorHaltUi();
      syncAdminHaltUi();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") void refreshCafeHalt();
    });
    window.addEventListener("pagehide", disconnectCafeHaltWebSocket);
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