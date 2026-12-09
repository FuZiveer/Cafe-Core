(function() {
  const { Dom, freeze } = window.CafeCore;
  const mainPagePaths = freeze({
    default: "pages/default.html",
    apps: "pages/apps.html",
    branding: "pages/branding.html",
    fuziveer: "pages/fuziveer.html",
    "black-listed": "pages/black-listed.html",
    privacy: "pages/privacy.html",
    terms: "pages/terms.html",
    bottleneck: "pages/bottleneck.html",
    sensitivity: "pages/sensitivity.html",
    edpi: "pages/edpi.html",
    lineups: "pages/lineups.html",
    "aim-trainer": "pages/aim-trainer.html",
    "reaction-time": "pages/reaction-time.html",
    "cps-tester": "pages/cps-tester.html",
    "mpr-tester": "pages/mpr-tester.html",
    "keyboard-checker": "pages/keyboard-checker.html",
    "wifi-speed": "pages/wifi-speed.html",
    "mouse-compare": "pages/mouse-compare.html",
    scrims: "pages/scrims.html"
  });
  const htmlCache = new Map();
  const mountPromises = new Map();
  const preparePromises = new Map();
  const dependencyWarmPromises = new Map();
  const chunkLoadPromises = new Map();
  const loadedScripts = new Set();
  const scriptLoadPromises = new Map();
  const PAGE_FETCH_TIMEOUT_MS = 8000;
  function loadScript(src) {
    if (loadedScripts.has(src)) return Promise.resolve();
    const inFlight = scriptLoadPromises.get(src);
    if (inFlight) return inFlight;
    const promise = new Promise((resolve, reject) => {
      const scriptElement = document.createElement("script");
      scriptElement.src = src;
      scriptElement.defer = true;
      if (src.includes("page-chunks/")) {
        scriptElement.setAttribute("fetchpriority", "high");
      }
      const timeoutId = setTimeout(() => {
        scriptLoadPromises.delete(src);
        reject(new Error("Timed out loading " + src));
      }, PAGE_FETCH_TIMEOUT_MS);
      scriptElement.onload = () => {
        clearTimeout(timeoutId);
        loadedScripts.add(src);
        scriptLoadPromises.delete(src);
        resolve();
      };
      scriptElement.onerror = () => {
        clearTimeout(timeoutId);
        scriptLoadPromises.delete(src);
        reject(new Error("Failed to load " + src));
      };
      document.body.appendChild(scriptElement);
    });
    scriptLoadPromises.set(src, promise);
    return promise;
  }
  async function ensureSensitivityScripts() {
    await loadScript("data/sensitivity-games.js");
    await loadScript("js/sensitivity-engine.js");
  }
  function isHttpProtocol() {
    return location.protocol === "http:" || location.protocol === "https:";
  }
  function getEmbeddedPageHtml(pageKey) {
    const bundle = window.__CAFE_PAGE_HTML__;
    if (!bundle || typeof bundle !== "object") return null;
    const html = bundle[pageKey];
    return typeof html === "string" && html.length ? html : null;
  }
  async function ensureOfflinePageChunk(pageKey) {
    const cached = getEmbeddedPageHtml(pageKey);
    if (cached) return cached;
    if (chunkLoadPromises.has(pageKey)) {
      await chunkLoadPromises.get(pageKey);
      return getEmbeddedPageHtml(pageKey);
    }
    const src = `js/page-chunks/${pageKey}.js`;
    const promise = loadScript(src).finally(() => {
      chunkLoadPromises.delete(pageKey);
    });
    chunkLoadPromises.set(pageKey, promise);
    await promise;
    return getEmbeddedPageHtml(pageKey);
  }
  async function fetchPageHtml(pageKey) {
    if (htmlCache.has(pageKey)) return htmlCache.get(pageKey);
    const path = mainPagePaths[pageKey];
    if (!path) throw new Error("Unknown page: " + pageKey);
    if (isHttpProtocol()) {
      try {
        const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timeoutId = controller
          ? setTimeout(() => controller.abort(), PAGE_FETCH_TIMEOUT_MS)
          : null;
        const response = await fetch(path, controller ? { signal: controller.signal } : undefined);
        if (timeoutId) clearTimeout(timeoutId);
        if (response.ok) {
          const text = await response.text();
          htmlCache.set(pageKey, text);
          return text;
        }
      } catch {
      }
    }
    const embedded = await ensureOfflinePageChunk(pageKey);
    if (embedded) {
      htmlCache.set(pageKey, embedded);
      return embedded;
    }
    throw new Error(
      "Failed to load " + path + " (offline chunk missing \u2014 run node tools/embed-offline-assets.mjs)"
    );
  }
  async function ensureBlackListedScripts() {
    if (!window.CafeBlScrimDigit) {
      await loadScript("js/bl-scrim-digit.js");
    }
    await loadScript("data/black-listed-roster.js");
    await loadScript("js/black-listed.js");
  }
  function preparePageDependenciesWarm(pageKey) {
    if (!mainPagePaths[pageKey]) return Promise.resolve();
    const warmKey = `deps:${pageKey}`;
    if (dependencyWarmPromises.has(warmKey)) return dependencyWarmPromises.get(warmKey);
    const promise = preparePageDependencies(pageKey)
      .catch(() => {})
      .finally(() => {
        dependencyWarmPromises.delete(warmKey);
      });
    dependencyWarmPromises.set(warmKey, promise);
    return promise;
  }
  async function preparePageDependencies(pageKey) {
    if (pageKey === "sensitivity" || pageKey === "edpi") {
      await ensureSensitivityScripts();
    }
    if (pageKey === "black-listed") {
      await ensureBlackListedScripts();
    }
    if (pageKey === "aim-trainer") {
      await ensureAimTrainerScripts();
    }
    if (pageKey === "mpr-tester") {
      await ensureMprTesterScripts();
    }
    if (pageKey === "keyboard-checker") {
      await ensureKeyboardCheckerScripts();
    }
    if (pageKey === "wifi-speed") {
      await ensureWifiSpeedScripts();
    }
    if (pageKey === "scrims") {
      await ensureScrimsScripts();
    }
    if (pageKey === "mouse-compare") {
      await ensureMouseCompareScripts();
    }
  }
  async function preparePageForMount(pageKey) {
    if (!mainPagePaths[pageKey]) return;
    await preparePageForMountWarm(pageKey);
    await preparePageDependencies(pageKey);
  }
  function preparePageForMountWarm(pageKey) {
    if (!mainPagePaths[pageKey]) return Promise.resolve();
    if (htmlCache.has(pageKey)) return Promise.resolve();
    const warmKey = `warm:${pageKey}`;
    if (preparePromises.has(warmKey)) return preparePromises.get(warmKey);
    const promise = Promise.all([
      fetchPageHtml(pageKey).catch(() => {}),
      preparePageDependenciesWarm(pageKey)
    ]).finally(() => {
      preparePromises.delete(warmKey);
    });
    preparePromises.set(warmKey, promise);
    return promise;
  }
  async function ensureKeyboardCheckerScripts() {
    if (typeof window.initKeyboardCheckerPage !== "function") {
      await loadScript("js/keyboard-checker.js");
    }
  }
  async function ensureWifiSpeedScripts() {
    if (typeof window.initWifiSpeedPage !== "function") {
      await loadScript("js/wifi-speed.js");
    }
  }
  async function ensureMouseCompareScripts() {
    if (typeof window.MICE_CATALOG === "undefined") {
      await loadScript("data/mice-catalog.js");
    }
    if (typeof window.initMouseComparePage !== "function") {
      await loadScript("js/mouse-compare.js");
    }
  }
  async function ensureScrimsScripts() {
    if (!window.CafeBlScrimDigit) {
      await loadScript("js/bl-scrim-digit.js");
    }
    if (typeof window.initScrimsPage !== "function") {
      await loadScript("js/scrims.js");
    }
  }
  async function ensureMprTesterScripts() {
    if (typeof window.MprPollingEngine === "undefined") {
      await loadScript("js/mpr-polling-engine.js");
    }
    if (typeof window.initMprTesterPage !== "function") {
      await loadScript("js/mpr-tester.js");
    }
  }
  async function ensureAimTrainerScripts() {
    if (typeof SENS_GAMES_CATALOG === "undefined") {
      try {
        await loadScript("data/sensitivity-games.js");
      } catch {
      }
    }
    if (typeof gameDpc !== "function") {
      try {
        await loadScript("js/sensitivity-engine.js");
      } catch {
      }
    }
    await loadScript("js/aim-trainer-settings.js");
    await loadScript("js/aim-trainer.js");
  }
  async function loadAimTrainerThree() {
    if (typeof window.THREE !== "undefined") return;
    const sources = [
      "js/vendor/three.min.js",
      "https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js"
    ];
    let lastError = null;
    for (const src of sources) {
      try {
        await loadScript(src);
        if (typeof window.THREE !== "undefined") return;
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError || new Error("Failed to load THREE");
  }
  window.loadAimTrainerThree = loadAimTrainerThree;
  async function mountMainPageElement(pageKey) {
    const id = window.mainPageIds && window.mainPageIds[pageKey];
    if (!id) throw new Error("Unknown page key: " + pageKey);
    const existing = document.getElementById(id);
    if (existing) return existing;
    if (mountPromises.has(pageKey)) return mountPromises.get(pageKey);
    const promise = (async () => {
      await preparePageDependencies(pageKey);
      const html = await fetchPageHtml(pageKey);
      const host = Dom.byId("main-content-inner") || Dom.byId("main-content");
      if (!host) throw new Error("#main-content mount host missing");
      const htmlTemplate = document.createElement("template");
      htmlTemplate.innerHTML = html.trim();
      const pageElement = htmlTemplate.content.firstElementChild;
      if (!pageElement) throw new Error("Empty page fragment: " + pageKey);
      host.appendChild(pageElement);
      return pageElement;
    })();
    mountPromises.set(pageKey, promise);
    try {
      return await promise;
    } finally {
      mountPromises.delete(pageKey);
    }
  }
  function unmountMainPageElement(pageEl) {
    if (!pageEl || !pageEl.parentNode) return;
    let pageKey = null;
    if (window.mainPageIds) {
      for (const [key, id] of Object.entries(window.mainPageIds)) {
        if (pageEl.id === id) {
          pageKey = key;
          break;
        }
      }
    }
    if (pageKey) {
      if (typeof window.clearMainPageInitState === "function") {
        window.clearMainPageInitState(pageKey);
      }
    }
    pageEl.remove();
  }
  function pageKeyFromHash() {
    const raw = (location.hash || "").replace(/^#/, "").trim().toLowerCase();
    if (!raw || raw === "home") return "default";
    if (window.mainPageIds && raw in window.mainPageIds) return raw;
    return null;
  }
  function hashForPageKey(pageKey) {
    if (pageKey === "default") return "";
    return "#" + pageKey;
  }
  function syncLocationHash(pageKey) {
    const next = hashForPageKey(pageKey);
    const current = location.hash || "";
    if (next === current) return;
    const base = `${location.pathname}${location.search}` || location.href.split("#")[0];
    try {
      if (!next) {
        history.replaceState(null, "", base);
      } else {
        history.replaceState(null, "", base + next);
      }
    } catch {
      location.hash = next.replace(/^#/, "");
    }
  }
  const pageLoader = freeze({
    mountMainPageElement,
    unmountMainPageElement,
    preparePageForMount,
    preparePageForMountWarm,
    preparePageDependenciesWarm,
    pageKeyFromHash,
    syncLocationHash,
    mainPagePaths
  });
  window.pageLoader = pageLoader;
  window.CafeCore.mount("PageLoader", pageLoader);
})();
