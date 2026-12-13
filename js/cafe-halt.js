(function () {
  "use strict";

  const DEFAULT_MESSAGE = "FuZiveer stopped cafe core";
  const POLL_MS = 60000;
  const OVERLAY_RECONCILE_MS = 500;
  const HALT_VISIBLE_CLASS = "is-visible";
  const HALT_DISMISSED_CLASS = "is-dismissed";

  let haltStopped = false;
  let haltMessage = DEFAULT_MESSAGE;
  let haltRevision = 0;
  let pollTimer = null;
  let overlayReconcileTimer = null;
  let overlayReconcileFetchTick = 0;
  let haltWs = null;
  let haltWsReconnectTimer = null;
  let haltWsManualClose = false;
  let hideAfterTransitionTimer = null;
  let adminBound = false;
  let confirmModalBound = false;
  let overlayTemplateHtml = "";
  let haltGuardTimer = null;
  let haltGuardObserver = null;
  let haltOverlayAnimToken = 0;
  const HALT_SHELL_SKIP_IDS = new Set(["cafe-halt-overlay", "cafe-halt-confirm-modal"]);
  const HALT_BLOCK_EVENT_TYPES = ["wheel", "touchmove", "keydown", "keyup", "scroll", "click", "pointerdown"];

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

  function captureOverlayTemplate() {
    const el = overlayEl();
    if (el) overlayTemplateHtml = el.outerHTML;
  }

  function portalOverlayToBody(overlay) {
    if (!overlay || overlay.parentElement === document.body) return;
    document.body.appendChild(overlay);
  }

  function rebuildOverlay() {
    if (!overlayTemplateHtml) captureOverlayTemplate();
    if (!overlayTemplateHtml) return null;
    const wrap = document.createElement("div");
    wrap.innerHTML = overlayTemplateHtml.trim();
    const node = wrap.firstElementChild;
    if (!node) return null;
    document.body.appendChild(node);
    return node;
  }

  function lockAppShell(locked) {
    for (const child of document.body.children) {
      if (!(child instanceof HTMLElement)) continue;
      if (HALT_SHELL_SKIP_IDS.has(child.id)) continue;
      if (locked) {
        child.setAttribute("inert", "");
        child.setAttribute("aria-hidden", "true");
        child.dataset.cafeHaltInerted = "1";
      } else if (child.dataset.cafeHaltInerted === "1") {
        child.removeAttribute("inert");
        child.removeAttribute("aria-hidden");
        delete child.dataset.cafeHaltInerted;
      }
    }
    document.body.classList.toggle("cafe-halt-locked", locked);
  }

  function resetScrollPositions() {
    try {
      window.scrollTo(0, 0);
    } catch {
    }
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    document.querySelectorAll("#main-content, [data-main-scroll], .main-page").forEach((el) => {
      if (el instanceof HTMLElement) el.scrollTop = 0;
    });
  }

  function onHaltBlockEvent(event) {
    if (!shouldBlockVisitors()) return;
    const overlay = overlayEl();
    if (overlay && (overlay === event.target || overlay.contains(event.target))) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    enforceHaltIntegrity();
  }

  function setHaltBlockEventsActive(active) {
    for (const type of HALT_BLOCK_EVENT_TYPES) {
      document.removeEventListener(type, onHaltBlockEvent, true);
    }
    if (!active) return;
    for (const type of HALT_BLOCK_EVENT_TYPES) {
      const passive = type === "touchmove" || type === "wheel" || type === "scroll";
      document.addEventListener(type, onHaltBlockEvent, { capture: true, passive: !passive });
    }
  }

  function enforceHaltIntegrity() {
    if (!shouldBlockVisitors()) return;
    document.documentElement.classList.add("cafe-core-halted");
    let overlay = overlayEl();
    if (!overlay) overlay = rebuildOverlay();
    if (!overlay) return;
    portalOverlayToBody(overlay);
    overlay.hidden = false;
    overlay.removeAttribute("hidden");
    overlay.style.removeProperty("display");
    overlay.style.removeProperty("visibility");
    overlay.style.removeProperty("opacity");
    overlay.style.removeProperty("pointer-events");
    overlay.classList.add(HALT_VISIBLE_CLASS);
    overlay.setAttribute("aria-hidden", "false");
    const messageNode = overlay.querySelector("[data-cafe-halt-message]");
    if (messageNode) messageNode.textContent = haltMessage || DEFAULT_MESSAGE;
    lockAppShell(true);
    resetScrollPositions();
  }

  function startHaltGuard() {
    if (!shouldBlockVisitors()) return;
    if (haltGuardTimer != null) return;
    enforceHaltIntegrity();
    setHaltBlockEventsActive(true);
    haltGuardTimer = window.setInterval(enforceHaltIntegrity, 400);
    if (haltGuardObserver || typeof MutationObserver === "undefined") return;
    haltGuardObserver = new MutationObserver(() => {
      if (shouldBlockVisitors()) enforceHaltIntegrity();
    });
    haltGuardObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    haltGuardObserver.observe(document.body, { childList: true });
    const overlay = overlayEl();
    if (overlay) {
      haltGuardObserver.observe(overlay, {
        attributes: true,
        attributeFilter: ["class", "hidden", "style", "aria-hidden"]
      });
    }
  }

  function stopHaltGuard() {
    if (haltGuardTimer != null) {
      clearInterval(haltGuardTimer);
      haltGuardTimer = null;
    }
    if (haltGuardObserver) {
      haltGuardObserver.disconnect();
      haltGuardObserver = null;
    }
    setHaltBlockEventsActive(false);
    lockAppShell(false);
    document.body.classList.remove("cafe-halt-locked");
  }

  function clearOverlayForcedStyles(overlay) {
    if (!overlay) return;
    overlay.style.removeProperty("display");
    overlay.style.removeProperty("visibility");
    overlay.style.removeProperty("opacity");
    overlay.style.removeProperty("pointer-events");
  }

  function releaseHaltOverlay(overlay) {
    haltOverlayAnimToken += 1;
    stopHaltGuard();
    document.documentElement.classList.remove("cafe-core-halted");
    if (!overlay) return;
    clearOverlayForcedStyles(overlay);
    overlay.classList.remove(HALT_VISIBLE_CLASS);
    overlay.classList.add(HALT_DISMISSED_CLASS);
    overlay.setAttribute("aria-hidden", "true");
    const ms = transitionMs();
    if (ms <= 0) {
      overlay.hidden = true;
      overlay.classList.remove(HALT_DISMISSED_CLASS);
      return;
    }
    overlay.hidden = false;
    overlay.removeAttribute("hidden");
    hideAfterTransitionTimer = setTimeout(() => {
      if (!shouldBlockVisitors()) {
        overlay.hidden = true;
        overlay.classList.remove(HALT_DISMISSED_CLASS);
      }
    }, ms + 40);
  }

  function isVisitorHaltOverlayShown() {
    const overlay = overlayEl();
    if (!overlay || overlay.hidden) return false;
    return overlay.classList.contains(HALT_VISIBLE_CLASS);
  }

  function syncHaltOverlayToState() {
    const block = shouldBlockVisitors();
    const shown = isVisitorHaltOverlayShown();
    if (block && !shown) {
      applyHaltOverlay();
    } else if (!block && (shown || document.documentElement.classList.contains("cafe-core-halted"))) {
      releaseHaltOverlay(overlayEl());
    }
    if (shown) {
      overlayReconcileFetchTick += 1;
      if (overlayReconcileFetchTick % 6 === 0) void refreshCafeHalt();
    } else {
      overlayReconcileFetchTick = 0;
    }
  }

  function startOverlayReconcile() {
    if (overlayReconcileTimer != null) return;
    overlayReconcileTimer = window.setInterval(syncHaltOverlayToState, OVERLAY_RECONCILE_MS);
  }

  function stopOverlayReconcile() {
    if (overlayReconcileTimer == null) return;
    clearInterval(overlayReconcileTimer);
    overlayReconcileTimer = null;
  }

  function applyHaltOverlay() {
    clearTimeout(hideAfterTransitionTimer);
    const block = shouldBlockVisitors();
    let overlay = overlayEl();

    if (!block) {
      releaseHaltOverlay(overlay);
      return;
    }

    if (!overlay) overlay = rebuildOverlay();
    if (!overlay) return;

    const messageNode = overlay.querySelector("[data-cafe-halt-message]");
    if (messageNode) messageNode.textContent = haltMessage || DEFAULT_MESSAGE;

    overlay.classList.remove(HALT_DISMISSED_CLASS);
    document.documentElement.classList.add("cafe-core-halted");
    const showToken = ++haltOverlayAnimToken;
    requestAnimationFrame(() => {
      if (showToken !== haltOverlayAnimToken || !shouldBlockVisitors()) return;
      clearOverlayForcedStyles(overlay);
      overlay.classList.add(HALT_VISIBLE_CLASS);
      overlay.hidden = false;
      overlay.removeAttribute("hidden");
      overlay.setAttribute("aria-hidden", "false");
      startHaltGuard();
      startOverlayReconcile();
    });
  }

  function applyHaltState(next) {
    const rev = Math.max(0, Math.round(Number(next?.revision) || 0));
    if (haltRevision > 0 && rev < haltRevision) return;
    if (rev >= haltRevision) haltRevision = rev;
    haltStopped = next?.stopped === true;
    haltMessage =
      typeof next?.message === "string" && next.message.trim() ? next.message.trim() : DEFAULT_MESSAGE;
    applyHaltOverlay();
    if (shouldBlockVisitors() || isVisitorHaltOverlayShown()) {
      startOverlayReconcile();
    } else {
      stopOverlayReconcile();
    }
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
      syncHaltOverlayToState();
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
      const payload = await res.json();
      applyHaltState(payload);
      syncHaltOverlayToState();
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
    ws.onopen = () => {
      if (haltWs !== ws) return;
      void refreshCafeHalt();
    };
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
    const backdrop = document.getElementById("cafe-halt-confirm-backdrop");
    const noBtn = document.getElementById("cafe-halt-confirm-no");
    const yesBtn = document.getElementById("cafe-halt-confirm-yes");
    const onNo = () => closeHaltConfirmModal();
    backdrop?.addEventListener("click", onNo);
    noBtn?.addEventListener("click", onNo);
    yesBtn?.addEventListener("click", () => {
      closeHaltConfirmModal();
      const adminBtn = document.getElementById("settings-admin-halt-btn");
      if (adminBtn) adminBtn.disabled = true;
      void setCafeHaltStopped(true).finally(() => {
        syncAdminHaltUi();
      });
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
        void setCafeHaltStopped(false).finally(() => {
          syncAdminHaltUi();
        });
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
    void refreshCafeHalt().finally(schedulePoll);
    connectCafeHaltWebSocket();
    window.addEventListener("cafe-discord-auth-change", () => {
      applyHaltOverlay();
      syncHaltOverlayToState();
      syncAdminHaltUi();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        void refreshCafeHalt();
        connectCafeHaltWebSocket();
      }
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