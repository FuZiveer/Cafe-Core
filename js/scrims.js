(function () {
  "use strict";

  let queueCapacity = 2;
  let adminCapacity = 2;
  const MATCH_TEAM_SLOTS = 5;
  const MATCH_RECONCILE_MS = 5000;

  let slots = Array.from({ length: queueCapacity }, () => null);
  let adminSlots = Array.from({ length: adminCapacity }, () => null);
  let userQueued = false;
  let joinRolePending = null;
  let queueVersion = 0;
  let root = null;
  let onCreateLobbyClick = null;
  let onJoinAsPlayerClick = null;
  let onJoinAsAdminClick = null;
  let onCancelLobbyClick = null;
  let onLeaveLobbyClick = null;
  let onStartMatchClick = null;
  let onEndMatchClick = null;
  let onCopyLinkClick = null;
  let onSignInClick = null;
  let onAuthChange = null;
  let onLobbyPopState = null;
  let queueTimerId = null;
  let queueJoinedAt = null;
  let lastMatchVoice = null;
  let activeMatch = null;
  let matchVoiceError = null;
  let activeLobbyId = "";
  let youAreHost = false;
  let youAsAdmin = false;
  let youCanEndMatch = false;
  let lobbyRequestInFlight = false;
  let queuePendingAction = null;
  let queueToggleGeneration = 0;
  let queuePendingSafetyTimer = null;
  let queueWs = null;
  let queueWsLobbyId = "";
  let queueWsReconnectTimer = null;
  let queueWsManualClose = false;
  let queuePollTimer = null;
  let lobbyPollMode = "";
  let lastQueueFetchAt = 0;
  let publicActiveMatches = [];
  let publicMatchesPollTimer = null;
  let lastPublicMatchesFetchAt = 0;
  let matchLiveTimerTickId = null;
  let matchLiveTimerActive = false;
  let matchReconcileTimer = null;
  let onScrimsVisibilityChange = null;
  let onVetoClick = null;
  let vetoPaintKey = "";
  let vetoMatchId = "";
  let vetoSubmitLock = false;
  let vetoPendingChoice = null;
  let lastMatchPanelSignature = "";
  const matchTimerLastSecond = new WeakMap();
  let matchesActiveScrollAbort = null;
  let matchesActiveScrollbarDrag = false;
  let matchesActiveScrollSnapOn = true;

  const SCRIMS_MAP_THUMB_BASE = "https://static.stats.cc/siege/maps";
  const SCRIMS_MAP_THUMB_SLUGS = { clubhouse: "club-house" };
  const VETO_MAP_LAYOUT_MS = 280;

  function scrimsMapThumbUrl(map) {
    const fromApi = String(map?.image || "").trim();
    if (fromApi) return fromApi;
    let slug = String(map?.slug || map?.id || "")
      .trim()
      .toLowerCase();
    if (!slug) return "";
    slug = SCRIMS_MAP_THUMB_SLUGS[slug] || slug;
    return `${SCRIMS_MAP_THUMB_BASE}/${encodeURIComponent(slug)}_thumbnail.webp`;
  }

  function setScrimsVetoMapBackground(button, map) {
    const url = scrimsMapThumbUrl(map);
    if (!url || !button) return;
    const safe = url.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    button.style.setProperty("--scrims-veto-map-bg", `url("${safe}")`);
  }

  function vetoBanStepCount(veto) {
    return Math.max(0, (veto?.steps || []).length);
  }

  function vetoActionKindByMap(veto) {
    const used = new Map();
    for (const action of veto?.actions || []) {
      used.set(action.mapId, action.kind);
    }
    return used;
  }

  function vetoMapRemovedFromPool(kind) {
    return kind === "ban" || kind === "pick";
  }

  function activeVetoMaps(veto) {
    const byKind = vetoActionKindByMap(veto);
    return (veto?.maps || []).filter((map) => !vetoMapRemovedFromPool(byKind.get(map.id)));
  }

  function vetoMapsLayoutMod(activeCount) {
    if (activeCount <= 1) return "scrims-veto-maps--cols-1";
    if (activeCount === 2) return "scrims-veto-maps--cols-2";
    return "scrims-veto-maps--cols-3";
  }

  function flipReflowVetoMaps(mapsEl) {
    if (!mapsEl || document.documentElement.classList.contains("reduce-motion")) return;
    const tiles = [...mapsEl.querySelectorAll(".scrims-veto-map")];
    const first = new Map(tiles.map((el) => [el.dataset.vetoMap, el.getBoundingClientRect()]));
    void mapsEl.offsetHeight;
    for (const el of mapsEl.querySelectorAll(".scrims-veto-map")) {
      const id = el.dataset.vetoMap;
      const before = first.get(id);
      if (!before) continue;
      const after = el.getBoundingClientRect();
      const dx = before.left - after.left;
      const dy = before.top - after.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
      el.classList.add("is-veto-map-moving");
      el.style.transform = `translate(${dx}px, ${dy}px)`;
      void el.offsetHeight;
      el.style.transform = "";
      const clearMoving = (event) => {
        if (event.propertyName !== "transform") return;
        el.removeEventListener("transitionend", clearMoving);
        el.classList.remove("is-veto-map-moving");
      };
      el.addEventListener("transitionend", clearMoving);
    }
  }

  function removeVetoMapTile(btn, mapsEl, onDone) {
    if (!btn || btn.classList.contains("is-veto-map-exit")) {
      onDone?.();
      return;
    }
    const motion = !document.documentElement.classList.contains("reduce-motion");
    if (!motion) {
      btn.remove();
      onDone?.();
      return;
    }
    btn.classList.add("is-veto-map-exit");
    const finish = () => {
      btn.remove();
      onDone?.();
    };
    const onEnd = (event) => {
      if (event.propertyName !== "opacity" && event.propertyName !== "transform") return;
      btn.removeEventListener("transitionend", onEnd);
      finish();
    };
    btn.addEventListener("transitionend", onEnd);
    window.setTimeout(finish, VETO_MAP_LAYOUT_MS + 80);
  }

  function createVetoMapButton(map, phase, veto) {
    const turnSide = currentVetoTurnSide(phase);
    const actorId = turnSide === "right" ? veto.rightCaptainId : veto.leftCaptainId;
    const myTurn = Boolean(myDiscordId() && actorId && String(myDiscordId()) === String(actorId));
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.vetoMap = map.id;
    button.setAttribute("aria-label", map.name);
    setScrimsVetoMapBackground(button, map);
    const mapBg = document.createElement("span");
    mapBg.className = "scrims-veto-map-bg";
    mapBg.setAttribute("aria-hidden", "true");
    const name = document.createElement("span");
    name.className = "scrims-veto-map-name";
    name.textContent = map.name;
    const meta = document.createElement("span");
    meta.className = "scrims-veto-map-meta";
    if (phase.name === "side") {
      button.className = "scrims-veto-map is-decider";
      button.disabled = true;
      meta.textContent = "Decider map";
    } else {
      button.className = "scrims-veto-map ui-interactive";
      meta.textContent = "Click to ban";
      button.disabled = !myTurn || vetoSubmitLock;
    }
    if (vetoMapIsPending(map.id)) {
      button.classList.add("is-pending");
      button.setAttribute("aria-busy", "true");
    }
    button.append(mapBg, name, meta);
    return button;
  }

  function syncVetoMapTiles(phase, { animateRemoval } = {}) {
    const veto = activeMatch?.veto;
    const mapsEl = root?.querySelector(".scrims-veto-maps");
    if (!veto || !mapsEl) return;
    const activeMaps = activeVetoMaps(veto);
    const activeIds = new Set(activeMaps.map((m) => m.id));
    mapsEl.classList.remove(
      "scrims-veto-maps--cols-1",
      "scrims-veto-maps--cols-2",
      "scrims-veto-maps--cols-3",
      "scrims-veto-maps--decider"
    );
    mapsEl.classList.add(vetoMapsLayoutMod(activeMaps.length));
    const toRemove = [...mapsEl.querySelectorAll("[data-veto-map]")].filter(
      (btn) => !activeIds.has(btn.dataset.vetoMap)
    );
    const runUpdate = () => {
      for (const map of activeMaps) {
        let btn = mapsEl.querySelector(`[data-veto-map="${map.id}"]`);
        if (!btn) {
          btn = createVetoMapButton(map, phase, veto);
          mapsEl.appendChild(btn);
        } else {
          const turnSide = currentVetoTurnSide(phase);
          const actorId = turnSide === "right" ? veto.rightCaptainId : veto.leftCaptainId;
          const myTurn = Boolean(myDiscordId() && actorId && String(myDiscordId()) === String(actorId));
          const meta = btn.querySelector(".scrims-veto-map-meta");
          if (phase.name === "side") {
            btn.className = "scrims-veto-map is-decider";
            btn.disabled = true;
            if (meta) meta.textContent = "Decider map";
          } else {
            btn.className = "scrims-veto-map ui-interactive";
            btn.disabled = !myTurn || vetoSubmitLock;
            if (meta) meta.textContent = "Click to ban";
          }
          const pending = vetoMapIsPending(map.id);
          btn.classList.toggle("is-pending", pending);
          btn.toggleAttribute("aria-busy", pending);
        }
      }
      flipReflowVetoMaps(mapsEl);
    };
    if (animateRemoval && toRemove.length) {
      flipReflowVetoMaps(mapsEl);
      let pending = toRemove.length;
      const doneOne = () => {
        pending -= 1;
        if (pending <= 0) runUpdate();
      };
      for (const btn of toRemove) removeVetoMapTile(btn, mapsEl, doneOne);
    } else {
      for (const btn of toRemove) btn.remove();
      runUpdate();
    }
  }

  function scrimsMatchScrollBehavior() {
    return document.documentElement.classList.contains("reduce-motion") ? "auto" : "smooth";
  }

  function getScrimsMatchesScrollStep(listEl) {
    const card = listEl?.querySelector(".scrims-match-card");
    if (!card) return 0;
    const gapPx = parseFloat(getComputedStyle(listEl).rowGap || getComputedStyle(listEl).gap) || 0;
    return card.offsetHeight + gapPx;
  }

  function getScrimsMatchCardCount(listEl) {
    return listEl?.querySelectorAll(".scrims-match-card").length || 0;
  }

  function matchesActiveVisibleSlots(listEl) {
    return parseFloat(getComputedStyle(listEl).getPropertyValue("--scrims-matches-visible-count")) || 2;
  }

  function matchesActiveMaxScroll(listEl) {
    const visibleSlots = matchesActiveVisibleSlots(listEl);
    const count = getScrimsMatchCardCount(listEl);
    const step = getScrimsMatchesScrollStep(listEl);
    if (!step || count <= visibleSlots) return 0;
    return Math.max(0, (count - visibleSlots) * step);
  }

  function matchesActiveScrollbarGutterPx(listEl) {
    return Math.max(0, listEl.offsetWidth - listEl.clientWidth);
  }

  function matchesActivePointerOnScrollbar(listEl, clientX) {
    const gutter = matchesActiveScrollbarGutterPx(listEl);
    if (gutter <= 0) return false;
    const rect = listEl.getBoundingClientRect();
    return clientX >= rect.right - gutter - 1;
  }

  function disableMatchesActiveScrollSnap(listEl) {
    matchesActiveScrollSnapOn = false;
    listEl.classList.add("scrims-matches-active--no-snap");
  }

  function enableMatchesActiveScrollSnap(listEl) {
    matchesActiveScrollSnapOn = true;
    listEl.classList.remove("scrims-matches-active--no-snap");
  }

  function snapScrimsMatchesActiveScroll(listEl, { behavior } = {}) {
    if (!matchesActiveScrollSnapOn) return;
    const step = getScrimsMatchesScrollStep(listEl);
    const maxScroll = matchesActiveMaxScroll(listEl);
    if (!step) {
      if (listEl.scrollTop) listEl.scrollTop = 0;
      return;
    }
    let target = Math.round(listEl.scrollTop / step) * step;
    target = Math.max(0, Math.min(maxScroll, target));
    if (Math.abs(listEl.scrollTop - target) < 1) {
      if (listEl.scrollTop !== target) listEl.scrollTop = target;
      return;
    }
    listEl.scrollTo({ top: target, behavior: behavior ?? scrimsMatchScrollBehavior() });
  }

  function syncMatchesActiveScrollMode(listEl) {
    if (!listEl) return;
    const scrollable = getScrimsMatchCardCount(listEl) > matchesActiveVisibleSlots(listEl);
    listEl.classList.toggle("scrims-matches-active--scrollable", scrollable);
    if (!scrollable) {
      listEl.scrollTop = 0;
      enableMatchesActiveScrollSnap(listEl);
    }
  }

  function bindScrimsMatchesActiveScroll(listEl) {
    if (!listEl) return;
    matchesActiveScrollAbort?.abort();
    matchesActiveScrollAbort = null;
    matchesActiveScrollAbort = new AbortController();
    const { signal } = matchesActiveScrollAbort;
    let scrollSettleTimer = null;
    const onScrollSettle = () => {
      if (matchesActiveScrollbarDrag || !matchesActiveScrollSnapOn) return;
      snapScrimsMatchesActiveScroll(listEl);
    };
    const endMatchesActiveScrollbarDrag = () => {
      if (!matchesActiveScrollbarDrag) return;
      matchesActiveScrollbarDrag = false;
    };
    listEl.addEventListener(
      "mousedown",
      (event) => {
        if (event.button !== 0) return;
        if (!matchesActivePointerOnScrollbar(listEl, event.clientX)) return;
        matchesActiveScrollbarDrag = true;
        disableMatchesActiveScrollSnap(listEl);
      },
      { signal }
    );
    window.addEventListener("mouseup", endMatchesActiveScrollbarDrag, { signal });
    listEl.addEventListener(
      "wheel",
      (event) => {
        const visibleSlots = matchesActiveVisibleSlots(listEl);
        const count = getScrimsMatchCardCount(listEl);
        if (count <= visibleSlots) return;
        const step = getScrimsMatchesScrollStep(listEl);
        if (!step) return;
        const maxScroll = matchesActiveMaxScroll(listEl);
        const atTop = listEl.scrollTop <= 0;
        const atBottom = listEl.scrollTop >= maxScroll - 1;
        if ((event.deltaY < 0 && atTop) || (event.deltaY > 0 && atBottom)) return;
        enableMatchesActiveScrollSnap(listEl);
        event.preventDefault();
        const dir = event.deltaY > 0 ? 1 : -1;
        const next = Math.max(0, Math.min(maxScroll, listEl.scrollTop + dir * step));
        listEl.scrollTo({ top: next, behavior: scrimsMatchScrollBehavior() });
      },
      { passive: false, signal }
    );
    listEl.addEventListener(
      "scroll",
      () => {
        if (matchesActiveScrollbarDrag || !matchesActiveScrollSnapOn) return;
        if (scrollSettleTimer) clearTimeout(scrollSettleTimer);
        scrollSettleTimer = window.setTimeout(() => {
          scrollSettleTimer = null;
          onScrollSettle();
        }, 100);
      },
      { passive: true, signal }
    );
    listEl.addEventListener("scrollend", onScrollSettle, { signal });
    enableMatchesActiveScrollSnap(listEl);
  }

  function scrimsToast(message) {
    const text = String(message || "").trim();
    if (!text) return;
    window.CafeCore?.Toast?.show?.(text);
  }

  function authOriginOverride() {
    const o = window.__CAFE_AUTH_ORIGIN;
    return typeof o === "string" && o.trim() ? o.trim().replace(/\/$/, "") : "";
  }

  function apiBase() {
    const override = authOriginOverride();
    if (override) return override;
    if (window.location.protocol === "http:" || window.location.protocol === "https:") {
      return window.location.origin;
    }
    return "";
  }

  function wsBase() {
    const base = apiBase();
    if (!base) return "";
    if (base.startsWith("https://")) return `wss://${base.slice(8)}`;
    if (base.startsWith("http://")) return `ws://${base.slice(7)}`;
    return "";
  }

  function apiUrl(path) {
    const p = path.startsWith("/") ? path : `/${path}`;
    const base = apiBase();
    return base ? `${base}${p}` : p;
  }

  function normalizeLobbyCode(raw) {
    return String(raw || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 12);
  }

  function getLobbyCodeFromUrl() {
    return normalizeLobbyCode(new URLSearchParams(window.location.search).get("lobby"));
  }

  function setLobbyInUrl(code) {
    const url = new URL(window.location.href);
    const norm = normalizeLobbyCode(code);
    if (norm) url.searchParams.set("lobby", norm);
    else url.searchParams.delete("lobby");
    if (!url.hash || url.hash === "#") url.hash = "#scrims";
    history.replaceState(null, "", url.toString());
  }

  function buildLobbyInviteUrl(code) {
    const norm = normalizeLobbyCode(code);
    const path = window.location.pathname || "/";
    const url = new URL(`${window.location.origin}${path}`);
    url.searchParams.set("lobby", norm);
    url.hash = "scrims";
    return url.toString();
  }

  async function fetchQueueJson(path, options = {}, { timeoutMs = 15e3 } = {}) {
    const ctrl = new AbortController();
    const ms = Math.max(3e3, Number(timeoutMs) || 15e3);
    const tid = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(apiUrl(path), {
        credentials: "include",
        ...options,
        signal: ctrl.signal,
        headers: {
          Accept: "application/json",
          ...options.headers || {}
        }
      });
      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (!res.ok) {
        const err = new Error(`scrim_queue_${res.status}`);
        err.status = res.status;
        err.body = data;
        throw err;
      }
      return data;
    } catch (err) {
      if (err?.name === "AbortError") {
        const timeoutErr = new Error("scrim_queue_timeout");
        timeoutErr.code = "timeout";
        throw timeoutErr;
      }
      throw err;
    } finally {
      clearTimeout(tid);
    }
  }

  function amInActiveMatchFromPayload(payload) {
    const uid = myDiscordId();
    if (!uid || !payload?.activeMatch?.teams?.length) return false;
    for (const team of payload.activeMatch.teams) {
      for (const p of team.players || []) {
        if (p?.id && String(p.id) === uid) return true;
      }
    }
    return false;
  }

  function hasLiveMatch() {
    return Boolean(activeMatch?.teams?.length >= 2);
  }

  function resolveScrimsLiveMatch() {
    if (isMatchVisibleInLivePanel(activeMatch)) return activeMatch;
    const code = normalizeLobbyCode(activeLobbyId || getLobbyCodeFromUrl());
    if (!code) return null;
    for (const entry of publicActiveMatches) {
      if (normalizeLobbyCode(entry?.lobbyId) !== code) continue;
      const match = entry?.activeMatch;
      if (isMatchVisibleInLivePanel(match)) return match;
    }
    return null;
  }

  function scrimsUiMatchLive() {
    return Boolean(resolveScrimsLiveMatch());
  }

  function maybeHydrateActiveMatchFromPublic() {
    if (activeMatch?.teams?.length >= 2) return;
    const fromPublic = resolveScrimsLiveMatch();
    if (fromPublic) activeMatch = fromPublic;
  }

  function viewerInResolvedLiveMatch() {
    const match = resolveScrimsLiveMatch();
    if (!match) return false;
    return amInActiveMatchFromPayload({ activeMatch: match });
  }

  function isMatchVetoComplete(match) {
    const veto = match?.veto;
    if (!veto) return true;
    if (veto.complete === true) return true;
    const side = veto.startingSide;
    return side === "attack" || side === "defense";
  }

  function isMatchVisibleInLivePanel(match) {
    return Boolean(match?.teams?.length >= 2 && isMatchVetoComplete(match));
  }

  function viewerMayEndMatch() {
    if (!hasLiveMatch()) return false;
    if (youCanEndMatch) return true;
    if (adminCount() > 0) return youAsAdmin;
    return youAreHost;
  }

  function amInQueueFromPayload(payload) {
    if (payload?.youInQueue === true) return true;
    if (amInActiveMatchFromPayload(payload)) return true;
    const uid = myDiscordId();
    if (!uid) return false;
    if (Array.isArray(payload?.slots) && payload.slots.some((s) => s?.id && String(s.id) === uid)) {
      return true;
    }
    if (Array.isArray(payload?.adminSlots) && payload.adminSlots.some((s) => s?.id && String(s.id) === uid)) {
      return true;
    }
    return false;
  }

  function clearQueuePendingState() {
    lobbyRequestInFlight = false;
    queuePendingAction = null;
    joinRolePending = null;
    if (queuePendingSafetyTimer != null) {
      clearTimeout(queuePendingSafetyTimer);
      queuePendingSafetyTimer = null;
    }
  }

  function lobbyRosterDigestFromSlots(playerSlots, adminSource) {
    const ids = (playerSlots || []).map((s) => (s?.id ? String(s.id) : ""));
    const adminIds = (adminSource || []).map((s) => (s?.id ? String(s.id) : ""));
    return `${ids.join(",")}|${adminIds.join(",")}`;
  }

  function localLobbyRosterDigest() {
    return lobbyRosterDigestFromSlots(slots, adminSlots);
  }

  function payloadLobbyRosterDigest(payload) {
    return lobbyRosterDigestFromSlots(payload?.slots, payload?.adminSlots);
  }

  function removeSelfFromLocalRoster() {
    const uid = myDiscordId();
    if (!uid) return;
    let touched = false;
    slots = slots.map((s) => {
      if (s?.id && String(s.id) === uid) {
        touched = true;
        return null;
      }
      return s;
    });
    adminSlots = adminSlots.map((s) => {
      if (s?.id && String(s.id) === uid) {
        touched = true;
        return null;
      }
      return s;
    });
    if (!touched) return;
    userQueued =
      slots.some((m) => m?.you) ||
      adminSlots.some((m) => m?.you) ||
      viewerInResolvedLiveMatch();
    if (!userQueued) queueJoinedAt = null;
  }

  function beginQueuePending(action, role = null) {
    queuePendingAction =
      action === "leave"
        ? "leave"
        : action === "start"
          ? "start"
          : action === "end"
            ? "end"
            : "join";
    joinRolePending = role;
    if (action === "leave") removeSelfFromLocalRoster();
    if (queuePendingSafetyTimer != null) clearTimeout(queuePendingSafetyTimer);
    queuePendingSafetyTimer = window.setTimeout(() => {
      queuePendingSafetyTimer = null;
      clearQueuePendingState();
      void refreshScrimQueue({ force: true });
      if (root) renderQueue();
    }, 22e3);
  }

  function getDiscordUser() {
    return typeof window.getDiscordAuthUser === "function" ? window.getDiscordAuthUser() : null;
  }

  function discordAccountBanned() {
    return getDiscordUser()?.banned === true;
  }

  const DISCORD_BAN_MESSAGE = "Your Discord account is banned.";

  function tellDiscordBanned() {
    scrimsToast(DISCORD_BAN_MESSAGE);
  }

  function myDiscordId() {
    const id = getDiscordUser()?.id;
    return id ? String(id) : "";
  }

  function mapSlotFromServer(entry, index) {
    if (!entry?.id) return null;
    const you = myDiscordId() && String(entry.id) === myDiscordId();
    return {
      id: String(entry.id),
      displayName: entry.displayName || entry.username || "Discord",
      username: entry.username ? String(entry.username) : "",
      avatarUrl: entry.avatarUrl || "",
      teamName: entry.teamName ? String(entry.teamName) : "",
      joinedAt: entry.joinedAt || null,
      you,
      mock: false
    };
  }

  function resetScrimsLobbyView() {
    queueToggleGeneration += 1;
    clearQueuePendingState();
    disconnectScrimQueueWebSocket();
    activeLobbyId = "";
    userQueued = false;
    youAreHost = false;
    youAsAdmin = false;
    youCanEndMatch = false;
    activeMatch = null;
    lastMatchVoice = null;
    matchVoiceError = null;
    queueJoinedAt = null;
    queueVersion = 0;
    slots = Array.from({ length: queueCapacity }, () => null);
    adminSlots = Array.from({ length: adminCapacity }, () => null);
    setLobbyInUrl("");
    if (root) renderQueue();
  }

  function announceMatchFound(match, lastMatchVoice) {
    const teams = match?.teams || [];
    let toastShort =
      teams.length >= 2 ? `${teams[0].name} vs ${teams[1].name}` : "Match is live.";
    if (lastMatchVoice?.channels?.length) {
      toastShort += ` — ${lastMatchVoice.channels.length} team voice channel(s) in Discord`;
    }
    scrimsToast(`Match found — ${toastShort}`);
  }

  function applyServerQueuePayload(payload) {
    if (!payload || !Array.isArray(payload.slots)) return;
    const nextVersion = Number(payload.version) || 0;
    const nextDigest = payloadLobbyRosterDigest(payload);
    const localDigest = localLobbyRosterDigest();
    const versionBehind = nextVersion < queueVersion;
    if (versionBehind && nextDigest === localDigest) return;
    const prevQueueVersion = queueVersion;
    queueVersion = versionBehind ? Math.max(queueVersion, nextVersion) : nextVersion;
    const wasLive = hasLiveMatch();
    if (Number(payload.capacity) >= 2) {
      queueCapacity = Math.min(10, Math.round(Number(payload.capacity)));
    }
    if (Number(payload.adminCapacity) >= 1) {
      adminCapacity = Math.min(4, Math.round(Number(payload.adminCapacity)));
    }
    activeMatch = payload.activeMatch || null;
    slots = Array.from({ length: queueCapacity }, (_, i) =>
      mapSlotFromServer(payload.slots[i], i)
    );
    const srcAdmin = Array.isArray(payload.adminSlots) ? payload.adminSlots : [];
    adminSlots = Array.from({ length: adminCapacity }, (_, i) => mapSlotFromServer(srcAdmin[i], i));
    userQueued =
      payload.youInQueue === true ||
      slots.some((m) => m?.you) ||
      adminSlots.some((m) => m?.you) ||
      amInActiveMatchFromPayload(payload);
    if (payload.yourJoinedAt) {
      queueJoinedAt = Number(payload.yourJoinedAt) || queueJoinedAt;
    } else if (!userQueued) {
      queueJoinedAt = null;
    }
    lastMatchVoice = payload.lastMatchVoice || null;
    matchVoiceError = payload.matchVoiceError || null;
    const lobbyCode = payload.lobbyId ? normalizeLobbyCode(payload.lobbyId) : "";
    const tiedToLobby =
      payload.youInQueue === true ||
      payload.youAreHost === true ||
      amInQueueFromPayload(payload);
    const urlLobby = normalizeLobbyCode(getLobbyCodeFromUrl());
    const belongsToLobby =
      tiedToLobby ||
      amInQueueFromPayload(payload) ||
      Boolean(payload.matchLive && urlLobby && urlLobby === lobbyCode);
    if (lobbyCode && belongsToLobby) {
      activeLobbyId = lobbyCode;
      setLobbyInUrl(activeLobbyId);
    }
    const myId = myDiscordId();
    youAreHost =
      payload.youAreHost === true ||
      Boolean(myId && payload.hostId && String(payload.hostId) === myId);
    youAsAdmin = payload.youAsAdmin === true || adminSlots.some((m) => m?.you);
    youCanEndMatch = payload.youCanEndMatch === true;
    const nowLive = hasLiveMatch() || payload.matchLive === true;
    if (nowLive && !wasLive && prevQueueVersion > 0) {
      announceMatchFound(activeMatch, payload.lastMatchVoice);
    }
    renderQueue();
  }

  function queueCount() {
    return slots.filter(Boolean).length;
  }

  function lobbyOccupantCount() {
    return queueCount() + adminCount();
  }

  function elapsedHmsParts(ms) {
    const totalSec = Math.max(0, Math.floor(Number(ms) / 1000));
    return {
      h: Math.floor(totalSec / 3600),
      m: Math.floor((totalSec % 3600) / 60),
      s: totalSec % 60
    };
  }

  function formatMatchElapsedHms(ms) {
    const { h, m, s } = elapsedHmsParts(ms);
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function paintMatchTimerDigits(container, value, previousValue) {
    const paint = window.CafeBlScrimDigit?.paintAnimatedNumber;
    if (typeof paint === "function") {
      paint(container, value, previousValue, { minimumIntegerDigits: 2 });
      return;
    }
    container.textContent = String(Math.max(0, Math.round(Number(value) || 0))).padStart(2, "0");
  }

  function ensureMatchTimerShell(timeEl) {
    if (timeEl.querySelector(".scrims-match-timer-display")) return;
    timeEl.replaceChildren();
    const display = document.createElement("span");
    display.className = "scrims-match-timer-display";
    display.setAttribute("aria-hidden", "true");
    ["h", "m", "s"].forEach((seg, index) => {
      if (index > 0) {
        const colon = document.createElement("span");
        colon.className = "scrims-match-timer-colon";
        colon.textContent = ":";
        colon.setAttribute("aria-hidden", "true");
        display.appendChild(colon);
      }
      const segEl = document.createElement("span");
      segEl.className = "bl-scrim-counter-num scrims-match-timer-digit";
      segEl.dataset.timerSeg = seg;
      display.appendChild(segEl);
    });
    timeEl.appendChild(display);
  }

  function updateMatchTimerElement(timeEl, elapsedSec) {
    ensureMatchTimerShell(timeEl);
    const sec = Math.max(0, Math.floor(Number(elapsedSec) || 0));
    const prevSec = matchTimerLastSecond.get(timeEl);
    if (prevSec === sec) return;
    const snap =
      prevSec == null ||
      document.hidden ||
      Math.abs(sec - prevSec) !== 1;
    const { h, m, s } = elapsedHmsParts(sec * 1000);
    const prevHms = snap ? null : elapsedHmsParts(Math.max(0, prevSec) * 1000);
    const display = timeEl.querySelector(".scrims-match-timer-display");
    const segH = display?.querySelector('[data-timer-seg="h"]');
    const segM = display?.querySelector('[data-timer-seg="m"]');
    const segS = display?.querySelector('[data-timer-seg="s"]');
    if (segH) paintMatchTimerDigits(segH, h, prevHms ? prevHms.h : null);
    if (segM) paintMatchTimerDigits(segM, m, prevHms ? prevHms.m : null);
    if (segS) paintMatchTimerDigits(segS, s, prevHms ? prevHms.s : null);
    const label = formatMatchElapsedHms(sec * 1000);
    timeEl.setAttribute("aria-label", label);
    matchTimerLastSecond.set(timeEl, sec);
  }

  function syncMatchLiveTimers() {
    if (!root) return;
    const now = Date.now();
    root.querySelectorAll(".scrims-match-timer[data-match-started-at]").forEach((el) => {
      const started = Number(el.dataset.matchStartedAt) || 0;
      if (!started) {
        updateMatchTimerElement(el, 0);
        return;
      }
      const elapsedSec = Math.max(0, Math.floor((now - started) / 1000));
      updateMatchTimerElement(el, elapsedSec);
    });
  }

  function stopMatchLiveTimer() {
    matchLiveTimerActive = false;
    if (matchLiveTimerTickId != null) {
      clearInterval(matchLiveTimerTickId);
      matchLiveTimerTickId = null;
    }
  }

  function ensureMatchLiveTimer() {
    if (!root?.querySelector(".scrims-match-timer[data-match-started-at]")) return;
    syncMatchLiveTimers();
    matchLiveTimerActive = true;
    if (matchLiveTimerTickId != null) return;
    matchLiveTimerTickId = window.setInterval(() => {
      if (!matchLiveTimerActive) return;
      if (!root?.querySelector(".scrims-match-timer[data-match-started-at]")) {
        stopMatchLiveTimer();
        return;
      }
      syncMatchLiveTimers();
    }, 250);
  }

  function formatQueueElapsed(ms) {
    const total = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function stopQueueTimer() {
    if (queueTimerId == null) return;
    clearInterval(queueTimerId);
    queueTimerId = null;
  }

  function syncQueueTimer() {
    stopQueueTimer();
  }

  function adminCount() {
    return adminSlots.filter(Boolean).length;
  }

  function renderSlot(el, index, member, { kind = "player", showSub = true } = {}) {
    el.className = "scrims-roster-slot";
    if (kind === "admin") el.classList.add("scrims-roster-slot--admin");
    el.replaceChildren();

    if (!member) {
      el.classList.add("scrims-roster-slot--empty");
      const roleLabel = kind === "admin" ? "admin" : "player";
      el.setAttribute("aria-label", `${roleLabel} slot ${index + 1} open`);
      const icon = document.createElement("div");
      icon.className = "scrims-roster-slot-empty-icon";
      icon.innerHTML =
        kind === "admin"
          ? '<i class="fa-solid fa-shield-halved" aria-hidden="true"></i>'
          : '<i class="fa-solid fa-user" aria-hidden="true"></i>';
      const title = document.createElement("span");
      title.className = "scrims-roster-slot-empty-title";
      title.textContent = "Open";
      el.appendChild(icon);
      el.appendChild(title);
      return;
    }

    el.classList.add("scrims-roster-slot--filled");
    if (member.you) el.classList.add("scrims-roster-slot--you");
    el.setAttribute("aria-label", `${member.displayName}, slot ${index + 1}`);

    const avatar = document.createElement("img");
    avatar.className = "scrims-roster-slot-avatar";
    avatar.src = member.avatarUrl || "https://cdn.discordapp.com/embed/avatars/0.png";
    avatar.alt = "";
    avatar.width = 44;
    avatar.height = 44;
    avatar.loading = "lazy";
    avatar.decoding = "async";

    const name = document.createElement("span");
    name.className = "scrims-roster-slot-name";
    name.textContent = member.you ? "You" : member.displayName;

    el.appendChild(avatar);
    el.appendChild(name);
    if (showSub) {
      const sub = document.createElement("span");
      sub.className = "scrims-roster-slot-sub";
      sub.textContent =
        kind === "admin"
          ? "Admin"
          : member.teamName || (member.username ? `@${member.username}` : "Player");
      el.appendChild(sub);
    }
  }

  function matchPlayerToMember(p) {
    if (!p?.id) return null;
    const id = String(p.id);
    return {
      id,
      displayName: p.displayName || p.username || "Player",
      username: p.username ? String(p.username) : "",
      avatarUrl: p.avatarUrl || "",
      teamName: p.teamName ? String(p.teamName) : "",
      you: Boolean(myDiscordId() && id === myDiscordId())
    };
  }

  function renderMatchTeamSide(sideEl, team, side = "left") {
    sideEl.replaceChildren();
    sideEl.className = `scrims-match-side scrims-match-side--${side}`;

    const grid = document.createElement("div");
    grid.className = "scrims-roster-grid scrims-match-roster-grid";
    grid.style.setProperty("--scrims-roster-cols", String(MATCH_TEAM_SLOTS));
    grid.setAttribute("aria-label", `${team.name || "Team"} slots (${MATCH_TEAM_SLOTS})`);

    const players = rosterPlayersForSide(team);
    for (let i = 0; i < MATCH_TEAM_SLOTS; i++) {
      const slot = document.createElement("article");
      renderSlot(slot, i, matchPlayerToMember(players[i]), { kind: "player", showSub: false });
      grid.appendChild(slot);
    }

    sideEl.appendChild(grid);
  }

  function activeMatchesForPanel() {
    if (isMatchVisibleInLivePanel(activeMatch)) return [activeMatch];
    const fromPublic = publicActiveMatches
      .map((entry) => entry?.activeMatch)
      .filter((match) => isMatchVisibleInLivePanel(match));
    if (fromPublic.length > 0) return fromPublic;
    return [];
  }

  function createMatchCardElement(match) {
    const [left, right] = match.teams;
    const card = document.createElement("article");
    card.className = "scrims-match-card";
    card.setAttribute("aria-label", `${left.name} versus ${right.name}`);

    const namesRow = document.createElement("div");
    namesRow.className = "scrims-match-team-names";

    const leftName = document.createElement("p");
    leftName.className = "scrims-match-team-name scrims-match-team-name--left";
    leftName.textContent = left.name || "Team";

    const namesVs = document.createElement("div");
    namesVs.className = "scrims-match-team-names-gap";
    namesVs.setAttribute("aria-hidden", "true");

    const rightCol = document.createElement("div");
    rightCol.className = "scrims-match-team-names-right";

    const rightName = document.createElement("p");
    rightName.className = "scrims-match-team-name scrims-match-team-name--right";
    rightName.textContent = right.name || "Team";

    const matchTimer = document.createElement("time");
    matchTimer.className = "scrims-match-timer";
    const startedAt = Math.max(0, Number(match.startedAt) || 0);
    matchTimer.dataset.matchStartedAt = String(startedAt);
    matchTimer.setAttribute("datetime", startedAt ? new Date(startedAt).toISOString() : "");
    matchTimer.setAttribute("title", "Match duration");
    const initialSec = startedAt
      ? Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
      : 0;
    updateMatchTimerElement(matchTimer, initialSec);

    rightCol.appendChild(rightName);
    rightCol.appendChild(matchTimer);

    namesRow.appendChild(leftName);
    namesRow.appendChild(namesVs);
    namesRow.appendChild(rightCol);

    const versus = document.createElement("div");
    versus.className = "scrims-match-versus";

    const leftSide = document.createElement("div");
    const vs = document.createElement("div");
    vs.className = "scrims-match-vs";
    vs.setAttribute("aria-hidden", "true");
    vs.textContent = "VS";
    const rightSide = document.createElement("div");

    renderMatchTeamSide(leftSide, left, "left");
    renderMatchTeamSide(rightSide, right, "right");
    versus.appendChild(leftSide);
    versus.appendChild(vs);
    versus.appendChild(rightSide);

    card.appendChild(namesRow);
    card.appendChild(versus);
    return card;
  }

  function matchPanelSignature(matches) {
    return matches
      .map((match) => {
        const started = Math.max(0, Number(match?.startedAt) || 0);
        const teams = match?.teams || [];
        const left = teams[0]?.name || "";
        const right = teams[1]?.name || "";
        const leftIds = (teams[0]?.players || []).map((p) => p?.id || "").join(",");
        const rightIds = (teams[1]?.players || []).map((p) => p?.id || "").join(",");
        const parked = shouldParkCaptains(match) ? "1" : "0";
        return `${started}|${left}|${right}|${leftIds}|${rightIds}|${parked}`;
      })
      .join(";;");
  }

  function renderMatchesPanel() {
    const live = root?.querySelector("#scrims-matches-live");
    const emptyWrap = root?.querySelector("#scrims-matches-empty");
    const activeWrap = root?.querySelector("#scrims-matches-active");
    if (!live) return;

    const matches = activeMatchesForPanel();
    const hasMatch = matches.length > 0;
    root.querySelector(".scrims-matches-title-row")?.classList.toggle("is-live", hasMatch);
    if (hasMatch) {
      live.textContent = matches.length === 1 ? "1 live" : `${matches.length} live`;
      emptyWrap?.classList.add("hidden");
      if (emptyWrap) emptyWrap.hidden = true;
      activeWrap?.classList.remove("hidden");
      if (activeWrap) activeWrap.hidden = false;
      if (!activeWrap) return;

      const sig = matchPanelSignature(matches);
      if (sig !== lastMatchPanelSignature || !activeWrap.children.length) {
        lastMatchPanelSignature = sig;
        activeWrap.replaceChildren();
        for (const match of matches) {
          activeWrap.appendChild(createMatchCardElement(match));
        }
        activeWrap.scrollTop = 0;
      }
      syncMatchesActiveScrollMode(activeWrap);
      ensureMatchLiveTimer();
      stopPublicMatchesPoll();
      scheduleMatchReconcile();
      return;
    }

    lastMatchPanelSignature = "";
    stopMatchLiveTimer();
    stopMatchReconcile();
    live.textContent = "0 live";
    activeWrap?.classList.add("hidden");
    if (activeWrap) {
      activeWrap.hidden = true;
      activeWrap.replaceChildren();
    }
    emptyWrap?.classList.remove("hidden");
    if (emptyWrap) emptyWrap.hidden = false;
    syncPublicMatchesPoll();
  }

  function shouldParkCaptains(match) {
    const veto = activeMatch?.veto;
    if (!veto || veto.complete || veto.startingSide) return false;
    return Boolean(match && activeMatch && match.matchId === activeMatch.matchId);
  }

  function rosterPlayersForSide(team) {
    return Array.isArray(team?.players) ? team.players : [];
  }

  function vetoCaptain(side) {
    const veto = activeMatch?.veto;
    const team = (activeMatch?.teams || []).find((entry) => entry.side === side);
    const captainId = side === "right" ? veto?.rightCaptainId : veto?.leftCaptainId;
    const player =
      (team?.players || []).find((entry) => String(entry?.id || "") === String(captainId || "")) ||
      (team?.players || [])[0] ||
      null;
    return {
      id: player?.id || captainId || "",
      name: player?.displayName || "Captain",
      avatar: player?.avatarUrl || "https://cdn.discordapp.com/embed/avatars/0.png",
      team: team?.name || (side === "left" ? "Left" : "Right")
    };
  }

  function isMapVetoInProgress() {
    const veto = activeMatch?.veto;
    if (!veto) return false;
    if (veto.complete === true) return false;
    const side = veto.startingSide;
    return side !== "attack" && side !== "defense";
  }

  function getVetoPanelEl() {
    return root?.querySelector("#scrims-veto-panel");
  }

  function getVetoSectionEl() {
    return root?.querySelector("#scrims-veto");
  }

  function syncVetoPanelVisibility() {
    const panel = getVetoPanelEl();
    const section = getVetoSectionEl();
    const show = hasLiveMatch() && isMapVetoInProgress();
    for (const el of [panel, section]) {
      if (!el) continue;
      el.classList.toggle("hidden", !show);
      el.hidden = !show;
    }
    if (!show && panel) {
      panel.replaceChildren();
      vetoPaintKey = "";
    }
  }

  function vetoPhase() {
    const veto = activeMatch?.veto;
    if (!veto) return { name: "pending", key: "pending" };
    if (veto.complete || veto.startingSide) {
      return { name: "done", key: `done:${veto.startingSide}:${(veto.actions || []).map((action) => action.mapId).join(",")}` };
    }
    const step = (veto.actions || []).length;
    const banSteps = vetoBanStepCount(veto) || 8;
    return {
      name: step >= banSteps ? "side" : "veto",
      key: `step:${step}:${(veto.actions || []).map((action) => action.mapId).join(",")}:${vetoSubmitLock ? "1" : "0"}`,
      step
    };
  }

  function mapName(mapId) {
    return (activeMatch?.veto?.maps || []).find((map) => map.id === mapId)?.name || mapId;
  }

  function currentVetoTurnSide(phase) {
    const veto = activeMatch?.veto;
    if (!veto || !phase) return "";
    if (phase.name === "side") return veto.sideSelector;
    if (phase.name === "veto") return veto.steps?.[phase.step]?.side || "";
    return "";
  }

  function vetoStepFromPaintKey(key) {
    if (!key || !key.startsWith("step:")) return null;
    const step = Number(key.split(":")[1]);
    return Number.isFinite(step) ? step : null;
  }

  function setVetoArrowPoint(point) {
    const arrow = root?.querySelector("[data-veto-arrow]");
    if (!arrow) return;
    const next = point === "right" ? "right" : point === "left" ? "left" : "up";
    if (arrow.dataset.point === next) return;
    arrow.classList.add("is-aiming");
    void arrow.offsetWidth;
    arrow.dataset.point = next;
  }

  function vetoMapIsPending(mapId) {
    return (
      vetoSubmitLock &&
      vetoPendingChoice?.type === "map" &&
      vetoPendingChoice.id === String(mapId)
    );
  }

  function vetoSideIsPending(sideName) {
    return (
      vetoSubmitLock &&
      vetoPendingChoice?.type === "side" &&
      vetoPendingChoice.id === String(sideName)
    );
  }

  function patchVetoAfterTurn(phase) {
    const veto = activeMatch?.veto;
    if (!veto) return;
    const turnSide = currentVetoTurnSide(phase);
    if (turnSide === "left" || turnSide === "right") setVetoArrowPoint(turnSide);
    root?.querySelectorAll(".scrims-veto-captain").forEach((el) => {
      const side = el.classList.contains("scrims-veto-captain--right") ? "right" : "left";
      el.classList.toggle("is-turn", side === turnSide);
    });
    const status = root?.querySelector(".scrims-veto-status");
    if (status) status.textContent = vetoStatusText(phase);
    const prompt = root?.querySelector(".scrims-veto-prompt");
    if (prompt) prompt.textContent = vetoPrompt(phase);
    const progress = root?.querySelector(".scrims-veto-progress");
    if (progress) progress.textContent = vetoProgressLabel(phase);
    syncVetoMapTiles(phase, { animateRemoval: true });
    root?.querySelectorAll("[data-veto-side]").forEach((btn) => {
      const pending = vetoSideIsPending(btn.dataset.vetoSide);
      btn.classList.toggle("is-pending", pending);
      btn.toggleAttribute("aria-busy", pending);
    });
  }

  function vetoPrompt(phase) {
    const veto = activeMatch?.veto;
    if (!veto) return "Preparing the map ban.";
    const side =
      phase.name === "side" ? veto.sideSelector : veto.steps?.[phase.step]?.side || veto.firstSide;
    const actor = vetoCaptain(side);
    const who = myDiscordId() && String(actor.id) === myDiscordId() ? "You" : actor.team;
    if (phase.name === "side") return `${who} — Pick starting side`;
    return `${who} — Ban a map`;
  }

  function vetoProgressLabel(phase) {
    const veto = activeMatch?.veto;
    const banSteps = vetoBanStepCount(veto) || 8;
    const done = (veto?.actions || []).length;
    const total = banSteps + 1;
    const current = phase.name === "side" ? total : Math.min(done + 1, banSteps);
    return `${current} / ${total}`;
  }

  function buildVetoElement(phase) {
    const veto = activeMatch?.veto;
    const wrap = document.createElement("div");
    wrap.className = "scrims-veto-board";

    const head = document.createElement("div");
    head.className = "scrims-veto-head";
    const copy = document.createElement("div");
    copy.className = "scrims-veto-head-copy";
    const kicker = document.createElement("p");
    kicker.id = "scrims-veto-kicker";
    kicker.className = "scrims-veto-kicker";
    kicker.textContent = "Map veto & side selection";
    const prompt = document.createElement("h3");
    prompt.className = "scrims-veto-prompt";
    prompt.textContent = vetoPrompt(phase);
    copy.append(kicker, prompt);
    const progress = document.createElement("span");
    progress.className = "scrims-veto-progress";
    progress.textContent = vetoProgressLabel(phase);
    head.append(copy, progress);
    wrap.appendChild(head);

    const maps = document.createElement("div");
    maps.className = "scrims-veto-maps";
    wrap.appendChild(maps);

    if (phase.name === "side") {
      const picker = document.createElement("div");
      picker.className = "scrims-veto-side-picker";
      const sides = document.createElement("div");
      sides.className = "scrims-veto-sides";
      for (const sideName of ["attack", "defense"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = `scrims-veto-side scrims-veto-side--${sideName} ui-interactive`;
        button.dataset.vetoSide = sideName;
        button.textContent = sideName === "attack" ? "Attackers" : "Defenders";
        button.disabled = !myTurn || vetoSubmitLock;
        if (vetoSideIsPending(sideName)) {
          button.classList.add("is-pending");
          button.setAttribute("aria-busy", "true");
        }
        sides.appendChild(button);
      }
      picker.append(sides);
      wrap.appendChild(picker);
    }
    return wrap;
  }

  function vetoStatusText(phase) {
    const veto = activeMatch?.veto;
    if (!veto || phase.name === "pending") return "Preparing the map ban.";
    const actor = vetoCaptain(
      phase.name === "side" ? veto.sideSelector : veto.steps?.[phase.step]?.side || veto.firstSide
    );
    const mine = myDiscordId() && String(actor.id) === myDiscordId();
    if (phase.name === "side") {
      return mine
        ? "Choose your starting side on the decider map."
        : `${actor.team} chooses the starting side.`;
    }
    return mine ? "Your turn — ban a map." : `${actor.team} bans a map.`;
  }

  function renderVetoBoard() {
    syncVetoPanelVisibility();
    const panel = getVetoPanelEl();
    if (!panel || panel.hidden || !hasLiveMatch() || !isMapVetoInProgress()) {
      vetoMatchId = "";
      return;
    }
    const matchId = activeMatch?.matchId || "";
    if (matchId !== vetoMatchId) {
      vetoMatchId = matchId;
      vetoPaintKey = "";
    }
    const phase = vetoPhase();
    if (phase.name === "done") {
      syncVetoPanelVisibility();
      vetoPaintKey = phase.key;
      return;
    }
    const prevStep = vetoStepFromPaintKey(vetoPaintKey);
    const canPatchTurn =
      phase.name === "veto" &&
      vetoPaintKey.startsWith("step:") &&
      prevStep != null &&
      phase.step === prevStep + 1 &&
      panel.querySelector(".scrims-veto-maps");
    if (canPatchTurn) {
      patchVetoAfterTurn(phase);
      vetoPaintKey = phase.key;
      return;
    }
    if (phase.key === vetoPaintKey && panel.childElementCount) return;
    vetoPaintKey = phase.key;
    const hadMaps = Boolean(panel.querySelector(".scrims-veto-maps"));
    panel.replaceChildren(buildVetoElement(phase));
    syncVetoMapTiles(phase, { animateRemoval: hadMaps });
  }

  async function submitVeto(body) {
    if (discordAccountBanned()) {
      tellDiscordBanned();
      return;
    }
    if (vetoSubmitLock) return;
    const lobby = activeLobbyId || getLobbyCodeFromUrl();
    if (!lobby) return;
    if (body.mapId != null && body.mapId !== "") {
      vetoPendingChoice = { type: "map", id: String(body.mapId) };
    } else if (body.startingSide) {
      vetoPendingChoice = { type: "side", id: String(body.startingSide) };
    } else {
      vetoPendingChoice = null;
    }
    vetoSubmitLock = true;
    renderVetoBoard();
    try {
      const data = await fetchQueueJson(`/api/scrims/lobbies/${encodeURIComponent(lobby)}/veto`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      applyServerQueuePayload(data);
    } catch (err) {
      const code = err.body?.error;
      if (code === "banned") tellDiscordBanned();
      else if (code === "not_captain") scrimsToast("Only this team's captain can take this turn.");
      else if (code === "map_unavailable") scrimsToast("That map is already banned or picked.");
      else if (code === "veto_closed") scrimsToast("Map ban is already finished.");
      else scrimsToast("Couldn't update the map ban.");
      if (err.body?.activeMatch) {
        applyServerQueuePayload(err.body);
      }
    } finally {
      vetoSubmitLock = false;
      vetoPendingChoice = null;
      renderVetoBoard();
    }
  }

  function onVetoBoardClick(event) {
    const mapBtn = event.target.closest("[data-veto-map]");
    if (mapBtn && !mapBtn.disabled) {
      void submitVeto({ mapId: mapBtn.dataset.vetoMap });
      return;
    }
    const sideBtn = event.target.closest("[data-veto-side]");
    if (sideBtn && !sideBtn.disabled) {
      void submitVeto({ startingSide: sideBtn.dataset.vetoSide });
    }
  }

  function setCtaPending(button, pending, idleLabel) {
    if (!button) return;
    const showingLoader = button.classList.contains("is-pending");
    if (pending) {
      button.dataset.ctaLabel = idleLabel;
      if (!showingLoader) {
        const width = button.offsetWidth;
        const height = button.offsetHeight;
        if (width) button.style.width = `${width}px`;
        if (height) button.style.height = `${height}px`;
      }
      button.classList.add("is-pending");
      button.setAttribute("aria-busy", "true");
      button.setAttribute("aria-label", idleLabel);
      if (showingLoader) return;
      const spinner = document.createElement("span");
      spinner.className = "scrims-cta-loader";
      spinner.setAttribute("aria-hidden", "true");
      button.replaceChildren(spinner);
      return;
    }
    if (!showingLoader && button.textContent.trim() === idleLabel) return;
    button.classList.remove("is-pending");
    button.removeAttribute("aria-busy");
    button.removeAttribute("aria-label");
    button.style.width = "";
    button.style.height = "";
    button.textContent = idleLabel;
  }

  function renderQueue() {
    if (!root) return;
    maybeHydrateActiveMatchFromPublic();
    const matchStarted = hasLiveMatch();
    const liveMatchShowing = scrimsUiMatchLive();
    const count = queueCount();
    const discord = getDiscordUser();
    const queueSection = root.querySelector("#scrims-queue");
    const vetoPanel = getVetoPanelEl();
    const lobbyBody = root.querySelector("#scrims-queue-lobby-body");
    const lobbyActions = root.querySelector(".scrims-lobby-actions");
    const createBtn = root.querySelector("#scrims-create-lobby");
    const joinChoices = root.querySelector("#scrims-join-choices");
    const cancelLobbyBtn = root.querySelector("#scrims-cancel-lobby");
    const joinPlayerBtn = root.querySelector("#scrims-join-as-player");
    const joinAdminBtn = root.querySelector("#scrims-join-as-admin");
    const inviteManaged = root.querySelector("#scrims-invite-join-managed");
    const leaveBtn = root.querySelector("#scrims-leave-lobby");
    const copyLinkBtn = root.querySelector("#scrims-copy-lobby-link");
    const startMatchBtn = root.querySelector("#scrims-start-match");
    const liveActions = root.querySelector("#scrims-live-actions");
    const endMatchBtn = root.querySelector("#scrims-end-match");
    const adminSlotsEl = root.querySelector("#scrims-admin-slots");
    const adminCapLabel = root.querySelector("#scrims-admin-cap-label");
    const signInBtn = root.querySelector("#scrims-queue-sign-in");
    const slotsEl = root.querySelector("#scrims-queue-slots");
    const persistHint = root.querySelector("#scrims-lobby-persist-hint");
    if (queueSection) {
      queueSection.classList.toggle("scrims-glass--queue-live", liveMatchShowing);
    }
    if (persistHint) {
      const showPersistHint = Boolean(
        liveMatchShowing &&
          (userQueued || viewerInResolvedLiveMatch()) &&
          (activeLobbyId || getLobbyCodeFromUrl())
      );
      persistHint.classList.toggle("hidden", !showPersistHint);
      persistHint.hidden = !showPersistHint;
    }
    syncVetoPanelVisibility();
    if (matchStarted && isMapVetoInProgress() && vetoPanel && !vetoPanel.hidden) {
      renderVetoBoard();
    }
    if (lobbyBody) {
      lobbyBody.classList.remove("hidden");
      lobbyBody.hidden = false;
    }
    const playersFull = count >= queueCapacity;
    const adminsFull = adminCount() >= adminCapacity;
    const signedIn = Boolean(discord);
    const urlLobby = getLobbyCodeFromUrl();
    const viewingInviteLobby = Boolean(urlLobby && !userQueued);
    const lobbyContext = urlLobby || activeLobbyId;
    const showJoinChoices = Boolean(
      signedIn && lobbyContext && !userQueued && !matchStarted
    );
    const showCancelJoin = showJoinChoices;
    const showCreate = Boolean(
      signedIn && !matchStarted && !userQueued && !lobbyContext
    );
    const showSignIn = Boolean(!signedIn && !matchStarted);

    if (signInBtn) {
      signInBtn.classList.toggle("hidden", !showSignIn);
      signInBtn.hidden = !showSignIn;
    }
    if (lobbyActions) {
      const showActions = showSignIn || showCreate || showJoinChoices;
      lobbyActions.classList.toggle("hidden", !showActions);
      lobbyActions.hidden = !showActions;
    }
    if (joinChoices) {
      joinChoices.classList.toggle("hidden", !showJoinChoices);
      joinChoices.hidden = !showJoinChoices;
      joinChoices.classList.toggle("is-host", Boolean(showJoinChoices && youAreHost));
    }
    if (cancelLobbyBtn) {
      cancelLobbyBtn.classList.toggle("hidden", !showCancelJoin);
      cancelLobbyBtn.hidden = !showCancelJoin;
      cancelLobbyBtn.disabled = lobbyRequestInFlight;
      setCtaPending(
        cancelLobbyBtn,
        showCancelJoin && youAreHost && lobbyRequestInFlight && queuePendingAction === "leave",
        "Cancel"
      );
    }
    if (joinPlayerBtn) {
      joinPlayerBtn.disabled = lobbyRequestInFlight || playersFull;
      const joiningPlayer =
        lobbyRequestInFlight && queuePendingAction === "join" && joinRolePending === "player";
      setCtaPending(joinPlayerBtn, joiningPlayer, "Join as player");
    }
    if (joinAdminBtn) {
      joinAdminBtn.disabled = lobbyRequestInFlight || adminsFull;
      const joiningAdmin =
        lobbyRequestInFlight && queuePendingAction === "join" && joinRolePending === "admin";
      setCtaPending(joinAdminBtn, joiningAdmin, "Join as admin");
    }
    if (createBtn) {
      createBtn.classList.toggle("hidden", !showCreate);
      createBtn.hidden = !showCreate;
      createBtn.disabled = lobbyRequestInFlight;
      const creating =
        lobbyRequestInFlight && queuePendingAction === "join" && !joinRolePending;
      setCtaPending(createBtn, creating, "Create lobby");
    }
    const showManaged = Boolean(signedIn && userQueued && Boolean(activeLobbyId));
    if (inviteManaged) {
      inviteManaged.classList.toggle("hidden", !showManaged);
      inviteManaged.hidden = !showManaged;
    }
    const showLeave = Boolean(showManaged && !matchStarted);
    if (leaveBtn) {
      leaveBtn.classList.toggle("hidden", !showLeave);
      leaveBtn.hidden = !showLeave;
      leaveBtn.disabled = lobbyRequestInFlight;
      setCtaPending(
        leaveBtn,
        showLeave && lobbyRequestInFlight && queuePendingAction === "leave",
        "Leave lobby"
      );
    }
    const showStartMatch = Boolean(showManaged && (youAsAdmin || youAreHost) && !matchStarted);
    if (startMatchBtn) {
      startMatchBtn.classList.toggle("hidden", !showStartMatch);
      startMatchBtn.hidden = !showStartMatch;
      startMatchBtn.setAttribute("aria-hidden", showStartMatch ? "false" : "true");
      startMatchBtn.disabled = lobbyRequestInFlight || matchStarted || lobbyOccupantCount() < 2;
      setCtaPending(startMatchBtn, lobbyRequestInFlight && queuePendingAction === "start", "Start match");
    }
    if (liveActions) {
      liveActions.classList.add("hidden");
      liveActions.hidden = true;
    }
    if (endMatchBtn) {
      const allowedToEnd = viewerMayEndMatch();
      const showEnd = Boolean(matchStarted && showManaged && allowedToEnd);
      const ending = lobbyRequestInFlight && queuePendingAction === "end";
      endMatchBtn.classList.toggle("hidden", !showEnd);
      endMatchBtn.hidden = !showEnd;
      endMatchBtn.disabled = !showEnd || ending;
      setCtaPending(endMatchBtn, ending, "End match");
    }
    const showCopyLink = Boolean(showManaged && !matchStarted);
    if (copyLinkBtn) {
      copyLinkBtn.classList.toggle("hidden", !showCopyLink);
      copyLinkBtn.hidden = !showCopyLink;
    }

    if (slotsEl) {
      slotsEl.style.setProperty("--scrims-roster-cols", String(queueCapacity));
      slotsEl.setAttribute("aria-label", `Player slots (${queueCapacity})`);
      slotsEl.replaceChildren();
      for (let i = 0; i < queueCapacity; i++) {
        const slot = document.createElement("article");
        renderSlot(slot, i, slots[i], { kind: "player" });
        slotsEl.appendChild(slot);
      }
    }
    if (adminCapLabel) adminCapLabel.textContent = `(${adminCount()} / ${adminCapacity})`;
    if (adminSlotsEl) {
      adminSlotsEl.style.setProperty("--scrims-roster-cols", String(adminCapacity));
      adminSlotsEl.setAttribute("aria-label", `Admin slots (${adminCapacity})`);
      adminSlotsEl.replaceChildren();
      for (let i = 0; i < adminCapacity; i++) {
        const slot = document.createElement("article");
        renderSlot(slot, i, adminSlots[i], { kind: "admin" });
        adminSlotsEl.appendChild(slot);
      }
    }

    syncQueueTimer();
    renderMatchesPanel();
    if (scrimsUiMatchLive()) ensureMatchLiveTimer();
  }

  const PUBLIC_MATCHES_POLL_MS = 1e3;

  function activeMatchesPanelIsPopulated() {
    return activeMatchesForPanel().length > 0;
  }

  async function refreshPublicMatches({ force, reconcile } = {}) {
    if (!apiBase() || !root) return;
    if (activeMatchesPanelIsPopulated() && !reconcile) {
      stopPublicMatchesPoll();
      return;
    }
    const now = Date.now();
    if (!force && now - lastPublicMatchesFetchAt < PUBLIC_MATCHES_POLL_MS) return;
    lastPublicMatchesFetchAt = now;
    try {
      const data = await fetchQueueJson("/api/scrims/matches");
      publicActiveMatches = Array.isArray(data?.matches) ? data.matches : [];
    } catch {
      if (force && !reconcile) publicActiveMatches = [];
    }
    renderMatchesPanel();
    renderQueue();
  }

  function stopMatchReconcile() {
    if (matchReconcileTimer == null) return;
    clearTimeout(matchReconcileTimer);
    matchReconcileTimer = null;
  }

  function scheduleMatchReconcile() {
    if (matchReconcileTimer != null || document.hidden || !root) return;
    matchReconcileTimer = window.setTimeout(() => {
      matchReconcileTimer = null;
      if (!root || document.hidden || !activeMatchesPanelIsPopulated()) return;
      void refreshPublicMatches({ force: true, reconcile: true });
      scheduleMatchReconcile();
    }, MATCH_RECONCILE_MS);
  }

  function onScrimsPageVisibility() {
    if (!root || document.visibilityState !== "visible") return;
    void refreshPublicMatches({ force: true, reconcile: true });
    if (activeLobbyId || getLobbyCodeFromUrl()) {
      void refreshScrimQueue({ force: true });
    }
    ensureMatchLiveTimer();
  }

  function stopPublicMatchesPoll() {
    if (publicMatchesPollTimer == null) return;
    clearInterval(publicMatchesPollTimer);
    publicMatchesPollTimer = null;
  }

  function syncPublicMatchesPoll() {
    if (!root || !apiBase()) return;
    if (activeMatchesPanelIsPopulated()) {
      stopPublicMatchesPoll();
      return;
    }
    if (publicMatchesPollTimer != null) return;
    void refreshPublicMatches({ force: true });
    publicMatchesPollTimer = window.setInterval(() => {
      if (!root) return;
      if (activeMatchesPanelIsPopulated()) {
        stopPublicMatchesPoll();
        return;
      }
      void refreshPublicMatches();
    }, PUBLIC_MATCHES_POLL_MS);
  }

  async function refreshScrimQueue({ force } = {}) {
    if (!apiBase()) {
      if (root) renderQueue();
      return;
    }
    const lobby = activeLobbyId || getLobbyCodeFromUrl();
    if (!lobby) {
      renderQueue();
      void refreshPublicMatches({ force });
      return;
    }
    const now = Date.now();
    if (!force && now - lastQueueFetchAt < 800) return;
    lastQueueFetchAt = now;
    try {
      const data = await fetchQueueJson(`/api/scrims/lobbies/${encodeURIComponent(lobby)}`);
      applyServerQueuePayload(data);
    } catch (err) {
      if (err.status === 404) {
        activeLobbyId = "";
        slots = Array.from({ length: queueCapacity }, () => null);
        userQueued = false;
        renderQueue();
      }
      if (!force) return;
    }
  }

  function scheduleQueueWsReconnect() {
    if (queueWsManualClose) return;
    clearTimeout(queueWsReconnectTimer);
    queueWsReconnectTimer = setTimeout(() => {
      queueWsReconnectTimer = null;
      connectScrimQueueWebSocket();
    }, 3e3);
  }

  const LOBBY_STATE_POLL_MS = 1200;
  const LOBBY_WS_BACKUP_POLL_MS = 2800;

  function stopLobbyStatePoll() {
    if (queuePollTimer == null) return;
    clearInterval(queuePollTimer);
    queuePollTimer = null;
    lobbyPollMode = "";
  }

  function syncLobbyStatePoll() {
    const lobby = activeLobbyId || getLobbyCodeFromUrl();
    if (!root || !lobby || !apiBase()) {
      stopLobbyStatePoll();
      return;
    }
    const wsOpen =
      queueWs &&
      queueWsLobbyId === lobby &&
      queueWs.readyState === WebSocket.OPEN;
    const mode = wsOpen ? "backup" : "fast";
    if (queuePollTimer != null && lobbyPollMode === mode) return;
    stopLobbyStatePoll();
    lobbyPollMode = mode;
    const ms = mode === "backup" ? LOBBY_WS_BACKUP_POLL_MS : LOBBY_STATE_POLL_MS;
    queuePollTimer = window.setInterval(() => {
      if (!root) return;
      void refreshScrimQueue();
    }, ms);
  }

  function connectScrimQueueWebSocket() {
    const base = wsBase();
    const lobby = activeLobbyId || getLobbyCodeFromUrl();
    if (!base || !root || !lobby) return;
    if (
      queueWs &&
      queueWsLobbyId === lobby &&
      (queueWs.readyState === WebSocket.OPEN || queueWs.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }
    if (queueWs) disconnectScrimQueueWebSocket();
    queueWsManualClose = false;
    let ws;
    try {
      ws = new WebSocket(`${base}/ws/scrims/lobby/${encodeURIComponent(lobby)}`);
    } catch {
      scheduleQueueWsReconnect();
      syncLobbyStatePoll();
      return;
    }
    queueWs = ws;
    queueWsLobbyId = lobby;
    ws.onopen = () => {
      if (queueWs !== ws) return;
      syncLobbyStatePoll();
    };
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data || ""));
        if (msg?.type !== "scrim_queue") return;
        applyServerQueuePayload(msg);
      } catch {
      }
    };
    ws.onclose = () => {
      if (queueWs === ws) queueWs = null;
      if (!queueWsManualClose && root) {
        scheduleQueueWsReconnect();
        syncLobbyStatePoll();
      }
    };
    ws.onerror = () => {
      try {
        ws.close();
      } catch {
      }
    };
  }

  function disconnectScrimQueueWebSocket() {
    queueWsManualClose = true;
    clearTimeout(queueWsReconnectTimer);
    queueWsReconnectTimer = null;
    stopLobbyStatePoll();
    const ws = queueWs;
    queueWs = null;
    queueWsLobbyId = "";
    if (!ws) return;
    ws.onclose = null;
    ws.onerror = null;
    try {
      ws.close();
    } catch {
    }
  }

  async function lobbyRequest(path, action, { timeoutMs = 15e3, role = null } = {}) {
    if (!getDiscordUser()) {
      scrimsToast("Sign in with Discord first.");
      return;
    }
    if (discordAccountBanned()) {
      tellDiscordBanned();
      return;
    }
    if (!apiBase()) return;
    if (lobbyRequestInFlight) return;
    lobbyRequestInFlight = true;
    const gen = ++queueToggleGeneration;
    beginQueuePending(action, role);
    renderQueue();
    const joinBody =
      role === "admin" || role === "player" ? JSON.stringify({ role }) : "{}";
    try {
      const data = await fetchQueueJson(
        path,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: joinBody
        },
        { timeoutMs: action === "join" ? 45e3 : timeoutMs }
      );
      if (gen !== queueToggleGeneration) return;
      if (action === "leave") {
        if (Array.isArray(data.slots)) applyServerQueuePayload(data);
        resetScrimsLobbyView();
        return;
      }
      if (data.lobbyClosed) {
        if (Array.isArray(data.slots)) applyServerQueuePayload(data);
        resetScrimsLobbyView();
        return;
      }
      applyServerQueuePayload(data);
      if (action === "start" || action === "end" || action === "join") {
        void refreshScrimQueue({ force: true });
      }
      if (action === "end") scrimsToast("Match ended — voice channels are being cleaned up.");
      if (data.lobbyId) {
        activeLobbyId = normalizeLobbyCode(data.lobbyId);
        disconnectScrimQueueWebSocket();
        connectScrimQueueWebSocket();
        syncLobbyStatePoll();
      }
    } catch (err) {
      if (gen !== queueToggleGeneration) return;
      const body = err.body;
      if (body && Array.isArray(body.slots)) applyServerQueuePayload(body);
      else void refreshScrimQueue({ force: true });
      const code = body?.error;
      if (code === "queue_full") {
        window.pushCafeNotification?.({ title: "Players full", body: "All player slots are taken." });
      } else if (code === "admin_full") {
        window.pushCafeNotification?.({ title: "Admins full", body: "All 2 admin slots are taken." });
      } else if (code === "already_in_lobby") {
        window.pushCafeNotification?.({
          title: "Already in lobby",
          body: "Leave your current role before choosing another."
        });
      } else if (code === "not_authorized") {
        if (action === "end") {
          scrimsToast("Only match admins (or the lobby host if none) can end the match.");
        } else {
          scrimsToast("Only lobby admins can start the match.");
        }
      } else if (code === "no_live_match") {
        scrimsToast("This match is no longer live.");
      } else if (action === "end" && code === "end_failed") {
        scrimsToast("Couldn't end the match.");
      } else if (code === "not_enough_players") {
        scrimsToast("Need at least 2 players in the lobby to start.");
      } else if (code === "not_enough_lobby_members") {
        scrimsToast("Need at least 2 people in the lobby to start.");
      } else if (code === "lobby_not_found") {
        scrimsToast("Lobby not found — This invite link is invalid or expired.");
        setLobbyInUrl("");
      } else if (code === "banned") {
        tellDiscordBanned();
      } else if (err.status === 401) {
        window.pushCafeNotification?.({ title: "Sign in required", body: "Sign in with Discord first." });
      } else if (err.code === "timeout") {
        window.pushCafeNotification?.({ title: "Request timed out", body: "Try again if the button looks stuck." });
      }
    } finally {
      lobbyRequestInFlight = false;
      clearQueuePendingState();
      if (root) renderQueue();
    }
  }

  function requireDiscordSignIn() {
    if (discordAccountBanned()) {
      tellDiscordBanned();
      return false;
    }
    if (getDiscordUser()) return true;
    scrimsToast("Sign in with Discord first.");
    handleSignInClick();
    return false;
  }

  function handleCreateLobby() {
    if (!requireDiscordSignIn()) return;
    void lobbyRequest("/api/scrims/lobbies", "join");
  }

  function lobbyCodeForJoin() {
    return activeLobbyId || getLobbyCodeFromUrl();
  }

  function handleJoinAsPlayer() {
    if (!requireDiscordSignIn()) return;
    const code = lobbyCodeForJoin();
    if (!code) {
      scrimsToast("Open a lobby invite link first.");
      return;
    }
    activeLobbyId = code;
    void lobbyRequest(`/api/scrims/lobbies/${encodeURIComponent(code)}/join`, "join", { role: "player" });
  }

  function handleJoinAsAdmin() {
    if (!requireDiscordSignIn()) return;
    const code = lobbyCodeForJoin();
    if (!code) {
      scrimsToast("Open a lobby invite link first.");
      return;
    }
    activeLobbyId = code;
    void lobbyRequest(`/api/scrims/lobbies/${encodeURIComponent(code)}/join`, "join", { role: "admin" });
  }

  function dismissLobbyInviteView() {
    disconnectScrimQueueWebSocket();
    activeLobbyId = "";
    setLobbyInUrl("");
    slots = Array.from({ length: queueCapacity }, () => null);
    adminSlots = Array.from({ length: adminCapacity }, () => null);
    youAreHost = false;
    youAsAdmin = false;
    userQueued = false;
    queueJoinedAt = null;
    renderQueue();
    void refreshPublicMatches({ force: true });
  }

  function handleCancelLobby() {
    const code = normalizeLobbyCode(activeLobbyId || getLobbyCodeFromUrl());
    if (!code) return;
    if (youAreHost) {
      void lobbyRequest(`/api/scrims/lobbies/${encodeURIComponent(code)}/leave`, "leave");
      return;
    }
    dismissLobbyInviteView();
  }

  function handleLeaveLobby() {
    if (!activeLobbyId) return;
    void lobbyRequest(`/api/scrims/lobbies/${encodeURIComponent(activeLobbyId)}/leave`, "leave");
  }

  function handleStartMatch() {
    if (!activeLobbyId) return;
    if (lobbyOccupantCount() < 2 || queueCount() < 2) {
      scrimsToast("Need at least 2 people and 2 players in the lobby to start.");
      return;
    }
    void lobbyRequest(`/api/scrims/lobbies/${encodeURIComponent(activeLobbyId)}/start`, "start");
  }

  function handleEndMatch() {
    if (!activeLobbyId || !viewerMayEndMatch()) return;
    void lobbyRequest(`/api/scrims/lobbies/${encodeURIComponent(activeLobbyId)}/end`, "end");
  }

  function handleCopyLobbyLink() {
    const url = activeLobbyId ? buildLobbyInviteUrl(activeLobbyId) : "";
    if (!url || !navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(url).then(() => {
      scrimsToast("Link copied");
    }).catch(() => {});
  }

  function applyScrimsLobbyFromUrl() {
    if (!root) return;
    const fromUrl = getLobbyCodeFromUrl();
    if (!fromUrl) return;
    const lobbyChanged = fromUrl !== activeLobbyId;
    activeLobbyId = fromUrl;
    renderQueue();
    if (lobbyChanged) {
      disconnectScrimQueueWebSocket();
      connectScrimQueueWebSocket();
    }
    syncLobbyStatePoll();
    void refreshScrimQueue({ force: true });
  }

  window.applyScrimsLobbyFromUrl = applyScrimsLobbyFromUrl;

  function handleSignInClick() {
    if (typeof window.cafeStartDiscordLogin === "function") {
      window.cafeStartDiscordLogin();
      return;
    }
    const topbar = document.getElementById("discord-sign-in-btn");
    if (topbar) {
      topbar.click();
      return;
    }
    const host = document.getElementById("discord-auth-host");
    const link = host?.querySelector("a[href]");
    if (link) link.click();
  }

  async function handleAuthChange() {
    const discord = getDiscordUser();
    if (!discord && userQueued && activeLobbyId) {
      try {
        await fetchQueueJson(`/api/scrims/lobbies/${encodeURIComponent(activeLobbyId)}/leave`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: "{}"
        });
      } catch {
      }
    }
    void refreshScrimQueue({ force: true });
  }

  function onDiscordAuthChange() {
    if (!root) return;
    void handleAuthChange();
  }

  window.initScrimsPage = function initScrimsPage() {
    const page = document.getElementById("page-scrims");
    if (!page) return;

    if (root !== page) {
      teardownScrimsPage();
      root = page;
      onCreateLobbyClick = () => {
        void handleCreateLobby();
      };
      onJoinAsPlayerClick = () => {
        handleJoinAsPlayer();
      };
      onJoinAsAdminClick = () => {
        handleJoinAsAdmin();
      };
      onCancelLobbyClick = () => {
        handleCancelLobby();
      };
      onLeaveLobbyClick = () => {
        void handleLeaveLobby();
      };
      onStartMatchClick = () => {
        void handleStartMatch();
      };
      onEndMatchClick = () => {
        void handleEndMatch();
      };
      onCopyLinkClick = handleCopyLobbyLink;
      onSignInClick = handleSignInClick;
      onAuthChange = onDiscordAuthChange;
      page.querySelector("#scrims-create-lobby")?.addEventListener("click", onCreateLobbyClick);
      page.querySelector("#scrims-join-as-player")?.addEventListener("click", onJoinAsPlayerClick);
      page.querySelector("#scrims-join-as-admin")?.addEventListener("click", onJoinAsAdminClick);
      page.querySelector("#scrims-cancel-lobby")?.addEventListener("click", onCancelLobbyClick);
      page.querySelector("#scrims-leave-lobby")?.addEventListener("click", onLeaveLobbyClick);
      page.querySelector("#scrims-start-match")?.addEventListener("click", onStartMatchClick);
      page.querySelector("#scrims-end-match")?.addEventListener("click", onEndMatchClick);
      page.querySelector("#scrims-copy-lobby-link")?.addEventListener("click", onCopyLinkClick);
      page.querySelector("#scrims-queue-sign-in")?.addEventListener("click", onSignInClick);
      window.addEventListener("cafe-discord-auth-change", onAuthChange);
      onLobbyPopState = () => {
        applyScrimsLobbyFromUrl();
      };
      window.addEventListener("popstate", onLobbyPopState);
      onScrimsVisibilityChange = onScrimsPageVisibility;
      document.addEventListener("visibilitychange", onScrimsVisibilityChange);
      onVetoClick = onVetoBoardClick;
      page.querySelector("#scrims-veto-panel")?.addEventListener("click", onVetoClick);
      bindScrimsMatchesActiveScroll(page.querySelector("#scrims-matches-active"));
    }

    const fromUrl = getLobbyCodeFromUrl();
    if (fromUrl) activeLobbyId = fromUrl;
    renderQueue();
    syncPublicMatchesPoll();
    void refreshScrimQueue({ force: true });
    connectScrimQueueWebSocket();
    syncLobbyStatePoll();
    if (!getDiscordUser() && typeof window.refreshDiscordAuthUi === "function") {
      void window.refreshDiscordAuthUi();
    }
  };

  window.teardownScrimsPage = function teardownScrimsPage() {
    matchesActiveScrollAbort?.abort();
    matchesActiveScrollAbort = null;
    matchesActiveScrollbarDrag = false;
    matchesActiveScrollSnapOn = true;
    stopQueueTimer();
    queueToggleGeneration += 1;
    clearQueuePendingState();
    disconnectScrimQueueWebSocket();
    stopPublicMatchesPoll();
    stopMatchReconcile();
    stopMatchLiveTimer();
    vetoPaintKey = "";
    vetoMatchId = "";
    vetoSubmitLock = false;
    vetoPendingChoice = null;
    publicActiveMatches = [];
    if (!root) return;
    root.querySelector("#scrims-create-lobby")?.removeEventListener("click", onCreateLobbyClick);
    root.querySelector("#scrims-join-as-player")?.removeEventListener("click", onJoinAsPlayerClick);
    root.querySelector("#scrims-join-as-admin")?.removeEventListener("click", onJoinAsAdminClick);
    root.querySelector("#scrims-cancel-lobby")?.removeEventListener("click", onCancelLobbyClick);
    root.querySelector("#scrims-leave-lobby")?.removeEventListener("click", onLeaveLobbyClick);
    root.querySelector("#scrims-start-match")?.removeEventListener("click", onStartMatchClick);
    root.querySelector("#scrims-end-match")?.removeEventListener("click", onEndMatchClick);
    root.querySelector("#scrims-copy-lobby-link")?.removeEventListener("click", onCopyLinkClick);
    root.querySelector("#scrims-queue-sign-in")?.removeEventListener("click", onSignInClick);
    if (onAuthChange) window.removeEventListener("cafe-discord-auth-change", onAuthChange);
    if (onLobbyPopState) window.removeEventListener("popstate", onLobbyPopState);
    if (onScrimsVisibilityChange) {
      document.removeEventListener("visibilitychange", onScrimsVisibilityChange);
      onScrimsVisibilityChange = null;
    }
    if (onVetoClick) {
      root.querySelector("#scrims-veto-panel")?.removeEventListener("click", onVetoClick);
      onVetoClick = null;
    }
    onCreateLobbyClick = null;
    onJoinAsPlayerClick = null;
    onJoinAsAdminClick = null;
    onCancelLobbyClick = null;
    onLeaveLobbyClick = null;
    onStartMatchClick = null;
    onEndMatchClick = null;
    onCopyLinkClick = null;
    onSignInClick = null;
    onAuthChange = null;
    onLobbyPopState = null;
    root = null;
    delete window.applyScrimsLobbyFromUrl;
  };
})();