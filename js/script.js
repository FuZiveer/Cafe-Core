const { Motion: CoreMotion, Storage: CoreStorage, freeze: coreFreeze } = window.CafeCore;
const MOTION_MS = CoreMotion.MS;
const MOTION_DURATION = CoreMotion.duration;
const MOTION_EASE = CoreMotion.EASE;
const motionTransition = (properties) => CoreMotion.transition(properties);
const MOTION_TRANSITION = CoreMotion.standardTransition;
const INDICATOR_LAYOUT_TRANSITION = CoreMotion.indicatorLayoutTransition;
let indicatorAnimToken = 0;
const TIPS_AND_TRICKS_PAGE_ENABLED = window.CafeCore.Features.tipsAndTricksPage;
const flyoutData = coreFreeze({
    tools: {
    title: "Tools Menu",
        items: [
      { id: "tool-sens", name: "Sensitivity Converter", icon: "fa-bolt" },
      { id: "tool-edpi", name: "EDPI Calculator", icon: "fa-calculator" },
      { id: "tool-aim", name: "Aim Trainer", icon: "fa-crosshairs" },
      { type: "divider" },
      { id: "tool-reaction", name: "RT Checker", icon: "fa-stopwatch" },
      { id: "tool-cps", name: "CPS Checker", icon: "fa-computer-mouse" },
      { id: "tool-mpr", name: "MPR Checker", icon: "fa-wave-square" },
      { type: "divider" },
      { id: "tool-bottleneck", name: "Bottleneck Checker", icon: "fa-microchip" },
      { id: "tool-keyboard", name: "Keyboard Checker", icon: "fa-keyboard" },
      { id: "tool-wifi-speed", name: "Wifi Speed Checker", icon: "fa-wifi" },
      { type: "divider" },
      { id: "tool-videos", name: "Strategies", icon: "fa-video" },
      { id: "tool-mouse-compare", name: "Mouse Compare", icon: "fa-arrow-right-arrow-left" },
      { id: "tool-apps", name: "Applications", icon: "fa-cubes" }
        ]
    },
    matchmaking: {
    title: "Matchmaking Menu",
        items: [
      { id: "mm-scrims", name: "Scrims", icon: "fa-trophy" },
      { id: "mm-looking-for-team", name: "Looking for team", icon: "fa-user-group" }
        ]
    },
    more: {
    title: "More Menu",
        items: [
      { id: "more-connect", name: "Connect", icon: "fa-envelope", href: "mailto:kyro.demooni@gmail.com" },
      { id: "more-discord", name: "Discord", icon: "fa-discord", iconFamily: "fa-brands", href: "https://discord.gg/3r2sMRq4Jy" },
      { id: "more-branding", name: "Branding", icon: "fa-paintbrush" },
      { id: "more-fuziveer", name: "FuZiveer", icon: "fa-user" },
      { id: "more-black-listed", name: "Black-Listed", icon: "fa-person-rifle" }
        ]
    }
});
function isMouseCompareNavEnabled() {
  return navFlags.mouseCompare !== false;
}
function isScrimsNavEnabled() {
  return navFlags.scrims === true;
}
function flyoutItemsForMenu(type) {
  return flyoutData[type]?.items || [];
}
const topBarLabels = coreFreeze({
  home: "Home",
  apps: "Applications",
  tools: "Tools",
  videos: "Strategies",
  matchmaking: "Matchmaking",
  more: "More"
});
let activeFlyoutType = null;
let navFlags = { scrims: false, mouseCompare: true };
let activeFlyoutParentBtn = null;
let flyoutTitleAnimToken = 0;
let flyoutContentAnimToken = 0;
let selectedSidebarBtn = null;
let selectedFlyoutItem = null;
let isCollapsed = false;
const brandColors = [
  { name: "Raven", hex: "#0a0a0c", usage: "App background" },
  { name: "Dark Void", hex: "#131317", usage: "Sidebar, header, panels" },
  { name: "Gluon Grey", hex: "#1a1a1e", usage: "Borders, hover surfaces" },
  { name: "Closed Shutter", hex: "#26262b", usage: "Strong borders, controls" },
  { name: "Future Fuchsia", hex: "#ff1e43", usage: "Primary accent" },
  { name: "Spanish Red", hex: "#e60026", usage: "Accent pressed / darker" },
  { name: "Bellflower Blue", hex: "#e2e8f0", usage: "Body text" },
  { name: "Blue Blouse", hex: "#94a3b8", usage: "Secondary text, icons" }
];
const BRAND_LOGO_SRC = "images/Caf%C3%A9%20Core.png";
const BRAND_LOGO_FALLBACK = "";
const brandLogoBackgrounds = [
  { name: "Raven", hex: "#0a0a0c" },
  { name: "Dark Void", hex: "#131317" },
  { name: "Blue Blouse", hex: "#94a3b8" }
];
const appsCatalog = [
    {
    id: "resolution-switcher",
    name: "Resolution Switcher",
    icon: "fa-display",
    status: "In Developement",
    summary: "Instantly swap display modes with a single hotkey.",
        features: [
      "Toggle between a native resolution and a stretched resolution you choose",
      "Pick both targets once \u2014 switch in-game without digging through Windows settings",
      "Global hotkey works on the desktop and in full-screen games"
    ]
  },
  {
    id: "color-manager",
    name: "Color Manager",
    icon: "fa-palette",
    status: "In development",
    summary: "Full control over how your display looks \u2014 per game, with every slider that matters in one place.",
        features: [
      "Set color management individually for each game \u2014 own profiles, own look",
      "Gamma, brightness, contrast, vibrance, hue, and more in one panel",
      "Fine-tune the full range of desktop color options, not a single knob"
    ]
  },
  {
    id: "pc-optimizer",
    name: "PC Optimizer",
    icon: "fa-gauge-high",
    status: "In development",
    summary: "Tune your system for stable frames and lower input lag.",
        features: [
      "Guided tweaks for gaming-focused Windows performance",
      "Clear before/after view of what each change affects",
      "Built for players who want speed without breaking their setup"
    ]
  }
];
const mainPageIds = coreFreeze({
  default: "page-default",
  apps: "page-apps",
  branding: "page-branding",
  fuziveer: "page-fuziveer",
  "black-listed": "page-black-listed",
  privacy: "page-privacy-policy",
  terms: "page-terms-of-service",
  bottleneck: "page-bottleneck",
  sensitivity: "page-sensitivity",
  edpi: "page-edpi",
  lineups: "page-lineups",
  "aim-trainer": "page-aim-trainer",
  "reaction-time": "page-reaction-time",
  "cps-tester": "page-cps-tester",
  "mpr-tester": "page-mpr-tester",
  "keyboard-checker": "page-keyboard-checker",
  "wifi-speed": "page-wifi-speed",
  "mouse-compare": "page-mouse-compare",
  scrims: "page-scrims"
});
window.mainPageIds = mainPageIds;
const CAFE_MOBILE_MAX_WIDTH_PX = 767;
function isAimTrainerMobileBlocked() {
  try {
    return window.matchMedia(`(max-width: ${CAFE_MOBILE_MAX_WIDTH_PX}px)`).matches;
  } catch {
    return false;
  }
}
function normalizeMainPageKey(pageKey) {
  if (pageKey === "scrims" && !isScrimsNavEnabled()) return "default";
  if (pageKey === "lineups" && !TIPS_AND_TRICKS_PAGE_ENABLED) return "default";
  if (pageKey === "aim-trainer" && isAimTrainerMobileBlocked()) return "default";
  return pageKey in mainPageIds ? pageKey : "default";
}
const SENS_GAME_BY_ID = new Map();
function getSensGamesCatalog() {
  return typeof SENS_GAMES_CATALOG !== "undefined" && Array.isArray(SENS_GAMES_CATALOG) ? SENS_GAMES_CATALOG : [];
}
function buildSensGamePicklistParts() {
    SENS_GAME_BY_ID.clear();
    return getSensGamesCatalog().map((game, index) => {
        const id = `sens-game-${index}`;
        SENS_GAME_BY_ID.set(id, game);
        return { id, name: game.name, score: 0 };
    });
}
function gameToolPicklistInitOptions(overrides = {}) {
  return {
    emptyMessage: "Couldn't find that game",
    liveOnInput: true,
    deferMenuRender: true,
    largeList: true,
    searchPrompt: "Type to search games",
    ...overrides
  };
}
function initGameToolPicklist(root, parts, { onChange, ...overrides } = {}) {
  if (!root) return;
  const opts = gameToolPicklistInitOptions(overrides);
  const wasInited = root.dataset.toolPicklistInit === "1";
  if (wasInited) {
    const wasLarge = root._picklistLargeList;
    root._picklistOnChange = onChange;
    root._picklistLiveOnInput = opts.liveOnInput;
    root._picklistEmptyMessage = opts.emptyMessage;
    root._picklistSearchPrompt = opts.searchPrompt;
    root._picklistLargeList = true;
    if (Array.isArray(parts)) root._picklistParts = parts;
    if (!wasLarge && root.dataset.picklistMenuRendered === "1") {
      const menu = getToolPicklistMenu(root);
      delete menu?.dataset.picklistOptionsBound;
      delete root.dataset.picklistMenuRendered;
    }
    return;
  }
  initToolPicklist(root, parts, { onChange, ...opts });
}
function getSensGameFromPick(root) {
    if (!root) return null;
    const catalog = getSensGamesCatalog();
  const input = root.querySelector(".tool-picklist-input");
    const selected = root.dataset.value ? SENS_GAME_BY_ID.get(root.dataset.value) : null;
  if (selected && !root._picklistEditing) return selected;
    return bnResolvePart(catalog, input && input.value, selected);
}
function picklistPartForSensGame(game) {
    if (!game) return null;
    const catalog = getSensGamesCatalog();
    const index = catalog.findIndex((entry) => entry === game || entry.name === game.name);
    if (index < 0) return null;
    return { id: `sens-game-${index}`, name: game.name, score: 0 };
}
function setSensPicklistGame(root, game, fallbackText) {
    if (!root) return;
    const part = picklistPartForSensGame(game);
    if (part) {
        setToolPicklistValue(root, part);
        return;
    }
  const input = root.querySelector(".tool-picklist-input");
  root.dataset.value = "";
  if (input) input.value = fallbackText || "";
    getToolPicklistOptions(root).forEach((btn) => {
    btn.classList.remove("is-selected");
    btn.setAttribute("aria-selected", "false");
    });
}
function swapSensitivityGamesAndDpi() {
    closeAllToolPicklists();
  const fromPick = document.getElementById("sens-from-pick");
  const toPick = document.getElementById("sens-to-pick");
  const valueInput = document.getElementById("sens-from-value");
  const fromDpiInput = document.getElementById("sens-from-dpi");
  const toDpiInput = document.getElementById("sens-to-dpi");
    if (!fromPick || !toPick) return;
    const from = getSensGameFromPick(fromPick);
    const to = getSensGameFromPick(toPick);
    const sens = parseDecimalInput(valueInput && valueInput.value);
    const fromDpiNum = Math.max(1, parseFloat(fromDpiInput && fromDpiInput.value) || 0);
    const toDpiNum = Math.max(1, parseFloat(toDpiInput && toDpiInput.value) || 0);
    let swappedSens = null;
    if (from && to && Number.isFinite(sens) && sens > 0 && fromDpiNum > 0 && toDpiNum > 0) {
        let raw = convertSensitivity(sens, from, to, fromDpiNum, toDpiNum);
        if (raw != null && Number.isFinite(raw)) {
            if (raw < 0 && raw > -1e-9) raw = 0;
            if (raw >= 0) swappedSens = snapToSensStep(raw, to.sens && to.sens.step);
        }
    }
    const nextFrom = to;
    const nextTo = from;
  const fromText = fromPick.querySelector(".tool-picklist-input")?.value || "";
  const toText = toPick.querySelector(".tool-picklist-input")?.value || "";
  const fromDpi = fromDpiInput ? fromDpiInput.value : "";
  const toDpi = toDpiInput ? toDpiInput.value : "";
    setSensPicklistGame(fromPick, nextFrom, toText);
    setSensPicklistGame(toPick, nextTo, fromText);
    if (fromDpiInput) fromDpiInput.value = toDpi;
    if (toDpiInput) toDpiInput.value = fromDpi;
    if (valueInput && swappedSens != null && Number.isFinite(swappedSens) && to) {
        valueInput.value = formatConvertedSensitivity(swappedSens, to);
    }
    updateSensitivityConversion();
}
function initToolPicklistDismiss() {
    if (window.__toolPicklistDismissBound) return;
  document.addEventListener("click", (event2) => {
    if (event2.target.closest(".tool-picklist")) return;
    if (event2.target.closest(".tool-picklist-menu")) return;
        closeAllToolPicklists();
    });
    window.__toolPicklistDismissBound = true;
}
const BOTTLENECK_PARTS_URL = "data/bottleneck-parts.json";
const BOTTLENECK_PARTS_SCRIPT = "data/bottleneck-parts.js";
let bottleneckCpus = [];
let bottleneckGpus = [];
let bottleneckPartsScriptPromise = null;
function normalizeBottleneckPartsList(parts) {
    if (!Array.isArray(parts)) return [];
  return parts.filter((p) => p && p.id && p.name).map((p) => ({
            id: String(p.id),
            name: String(p.name).trim(),
    score: Math.round(Number(p.score) || 50)
        }));
}
function loadBottleneckPartsScript() {
    if (window.BOTTLENECK_PARTS) return Promise.resolve(window.BOTTLENECK_PARTS);
    if (bottleneckPartsScriptPromise) return bottleneckPartsScriptPromise;
    bottleneckPartsScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
        script.src = BOTTLENECK_PARTS_SCRIPT;
        script.onload = () => {
            if (window.BOTTLENECK_PARTS) resolve(window.BOTTLENECK_PARTS);
      else reject(new Error("Bottleneck parts script loaded without data"));
        };
        script.onerror = () => {
            bottleneckPartsScriptPromise = null;
      reject(new Error("Failed to load bottleneck parts script"));
        };
        document.body.appendChild(script);
    });
    return bottleneckPartsScriptPromise;
}
async function fetchBottleneckParts() {
    const protocol = location.protocol;
  if (protocol === "http:" || protocol === "https:") {
        try {
            const response = await fetch(BOTTLENECK_PARTS_URL);
            if (response.ok) {
        const data2 = await response.json();
                return {
          cpus: normalizeBottleneckPartsList(data2.cpus),
          gpus: normalizeBottleneckPartsList(data2.gpus)
                };
            }
        } catch {
        }
    }
    const data = await loadBottleneckPartsScript();
    return {
        cpus: normalizeBottleneckPartsList(data.cpus),
    gpus: normalizeBottleneckPartsList(data.gpus)
    };
}
function setBottleneckPartsLoading(loading) {
  ["bottleneck-cpu-input", "bottleneck-gpu-input"].forEach((inputId) => {
        const input = document.getElementById(inputId);
        if (!input) return;
        if (loading) {
            if (!input.dataset.savedPlaceholder) {
        input.dataset.savedPlaceholder = input.placeholder || "";
            }
      input.placeholder = "Loading\u2026";
            input.readOnly = true;
      input.classList.add("tool-picklist-input--loading");
        } else {
            input.placeholder = input.dataset.savedPlaceholder || input.placeholder;
            input.readOnly = false;
      input.classList.remove("tool-picklist-input--loading");
        }
    });
}
function mountBottleneckPicklist(root, parts, emptyMessage) {
    if (!root) return;
    const onChange = () => updateBottleneckChart();
  if (root.dataset.toolPicklistInit === "1") {
    const prev = root.dataset.value || "";
    const selectedId = parts.some((p) => p.id === prev) ? prev : "";
        updateToolPicklistOptions(root, parts, selectedId);
        return;
    }
    initToolPicklist(root, parts, { onChange, emptyMessage });
}
function mountBottleneckPicklists() {
    mountBottleneckPicklist(
    document.getElementById("bottleneck-cpu-pick"),
        bottleneckCpus,
    "Couldn't find that CPU"
    );
    mountBottleneckPicklist(
    document.getElementById("bottleneck-gpu-pick"),
        bottleneckGpus,
    "Couldn't find that GPU"
    );
}
function getWebGLRendererString() {
    try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    if (!gl) return "";
    const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
        if (debugInfo) {
            const renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
            if (renderer) return String(renderer).trim();
        }
        const fallback = gl.getParameter(gl.RENDERER);
    return fallback ? String(fallback).trim() : "";
    } catch {
    return "";
    }
}
function normalizeBottleneckGpuDetectText(text) {
  return String(text ?? "").toLowerCase().replace(/\(tm\)|\(r\)/gi, "").replace(/\b(nvidia|geforce|amd|radeon|intel|graphics|direct3d|direct3d11|vs_5_0|ps_5_0|opengl|vulkan|angle|d3d11|microsoft|basic|render|driver|llvmpipe|swiftshader)\b/gi, " ").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function matchBottleneckGpuFromRenderer(renderer, gpus) {
    if (!renderer || !Array.isArray(gpus) || !gpus.length) return null;
    const rendererNorm = normalizeBottleneckGpuDetectText(renderer);
    if (!rendererNorm) return null;
    let best = null;
    let bestScore = 0;
    const consider = (gpu, label) => {
        const norm = normalizeBottleneckGpuDetectText(label);
        if (!norm || norm.length < 3) return;
        if (!rendererNorm.includes(norm)) return;
        const score = norm.length;
        if (score > bestScore) {
            best = gpu;
            bestScore = score;
        }
    };
    gpus.forEach((gpu) => {
        consider(gpu, gpu.name);
    consider(gpu, gpu.id.replace(/-/g, " "));
    });
    return best;
}
function selectBottleneckGpuPart(part) {
  const gpuPick = document.getElementById("bottleneck-gpu-pick");
    if (!gpuPick || !part) return false;
    setToolPicklistValue(gpuPick, part);
  filterToolPicklistOptions(gpuPick, "");
    closeAllToolPicklists();
  if (typeof gpuPick._picklistOnChange === "function") gpuPick._picklistOnChange();
    return true;
}
function initBottleneckHardwareDetect() {
  const btn = document.getElementById("bottleneck-detect-gpu-btn");
  if (!btn || btn.dataset.bound === "1") return;
  btn.dataset.bound = "1";
  const tipLabel = "Automatically Set GPU";
  const panel = btn.closest(".bottleneck-field");
  btn.setAttribute("aria-label", tipLabel);
  btn.addEventListener("mouseenter", () => {
    if (panel) positionPanelRailTooltip(btn, tipLabel, panel);
    else positionTopbarActionTooltip(btn, tipLabel);
  });
  btn.addEventListener("mouseleave", hideTopbarActionTooltip);
  btn.addEventListener("click", () => {
    hideTopbarActionTooltip();
        if (!bottleneckGpus.length) return;
        const renderer = getWebGLRendererString();
        if (!renderer) return;
        const part = matchBottleneckGpuFromRenderer(renderer, bottleneckGpus);
        if (part) selectBottleneckGpuPart(part);
  });
  if (panel && !window.__bottleneckGpuTipReposBound) {
    window.__bottleneckGpuTipReposBound = true;
    const repositionBottleneckGpuTip = () => {
      const target = bottleneckDetectGpuTipTarget;
      const tip = document.getElementById("topbar-action-tooltip");
      if (!target || !tip?.classList.contains("tooltip-open")) return;
      const field = target.closest(".bottleneck-field");
      if (!field) return;
      layoutPanelRailTooltip(target, field);
    };
    window.addEventListener("scroll", repositionBottleneckGpuTip, { passive: true, capture: true });
    window.addEventListener("resize", repositionBottleneckGpuTip);
    document.getElementById("main-content")?.addEventListener("scroll", repositionBottleneckGpuTip, {
      passive: true
    });
  }
}
let currentMainPageKey = "default";
function setCurrentMainPageKey(nextKey) {
  currentMainPageKey = nextKey;
}
let mainPageAnimToken = 0;
let mainPageTransitionHandler = null;
function getMainContentScrollHost() {
  return document.getElementById("main-content");
}
function resetMainContentScroll() {
  const host = getMainContentScrollHost();
  if (host) {
    host.scrollTop = 0;
    if (typeof host.scrollTo === "function") {
      host.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
  }
  window.scrollTo(0, 0);
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
  updateScrollToTopButton();
}
function resetMainContentScrollAfterSwap() {
  resetMainContentScroll();
  requestAnimationFrame(resetMainContentScroll);
}
function resetMainPageMotion(pageEl) {
    if (!pageEl) return;
  pageEl.classList.remove("main-page-exit", "main-page-enter-prep");
}
function getMainContentSideRails() {
  return document.querySelector(".main-content-side-rails");
}
function resetMainSideRailsMotion() {
  getMainContentSideRails()?.classList.remove("main-side-rails-exit", "main-side-rails-enter-prep");
}
function syncMainSideRailsExit() {
  const rails = getMainContentSideRails();
  if (!rails) return;
  resetMainSideRailsMotion();
  rails.classList.add("main-side-rails-exit");
}
function revealMainSideRails(token) {
  const rails = getMainContentSideRails();
  if (!rails) return;
  resetMainSideRailsMotion();
  if (isReducedMotionEnabled()) return;
  rails.classList.add("main-side-rails-enter-prep");
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (token !== mainPageAnimToken) return;
      rails.classList.remove("main-side-rails-enter-prep");
    });
  });
}
function mainPageKeyFromElement(pageEl) {
  if (!pageEl?.id || !mainPageIds) return null;
  for (const [key, id] of Object.entries(mainPageIds)) {
    if (id === pageEl.id) return key;
  }
  return null;
}
function runMainPageInit(pageKey) {
  if (!pageKey || typeof window.initMainPage !== "function") return;
  void window.initMainPage(pageKey);
  if (typeof window.maybeStartCafeProductTour === "function") {
    window.maybeStartCafeProductTour();
  }
}
function applyMainPageInstant(nextPage) {
    mainPageAnimToken += 1;
  if (mainPageTransitionHandler && nextPage) {
    nextPage.removeEventListener("transitionend", mainPageTransitionHandler);
        }
    mainPageTransitionHandler = null;
  resetMainContentScrollAfterSwap();
  resetMainPageMotion(nextPage);
  resetMainSideRailsMotion();
  nextPage.classList.add("main-page-active");
  runMainPageInit(mainPageKeyFromElement(nextPage));
}
function waitForMainPageExit(prevPage, token) {
    return new Promise((resolve) => {
        const onExitEnd = (e) => {
            if (token !== mainPageAnimToken) return;
      if (e && e.propertyName !== "transform") return;
      prevPage.removeEventListener("transitionend", onExitEnd);
            if (mainPageTransitionHandler === onExitEnd) {
                mainPageTransitionHandler = null;
            }
            resolve();
        };
        mainPageTransitionHandler = onExitEnd;
    prevPage.addEventListener("transitionend", onExitEnd);
        setTimeout(() => {
            if (token !== mainPageAnimToken) return;
            if (mainPageTransitionHandler !== onExitEnd) return;
      onExitEnd({ propertyName: "transform" });
        }, motionTimeoutMs(MOTION_MS + 40));
    });
}
function revealMainPage(nextPage, nextKey, token) {
    if (token !== mainPageAnimToken) return;
    resetMainPageMotion(nextPage);
  resetMainContentScrollAfterSwap();
  nextPage.classList.add("main-page-active", "main-page-enter-prep");
  revealMainSideRails(token);
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            if (token !== mainPageAnimToken) return;
      nextPage.classList.remove("main-page-enter-prep");
        });
    });
  setCurrentMainPageKey(nextKey);
    if (window.pageLoader) window.pageLoader.syncLocationHash(nextKey);
    syncPlaceholderPageView(nextKey);
  if (nextKey === "default") initHomeFeatureCardTilt();
  if (typeof scanModalCloseTooltipButtons === "function") scanModalCloseTooltipButtons(nextPage);
  runMainPageInit(nextKey);
}
async function animateDefaultPageInPlace() {
  const page = document.getElementById("page-default");
  if (!page || !page.classList.contains("main-page-active")) {
        syncDefaultPageView();
        initHomeFeatureCardTilt();
        return;
    }
    if (isReducedMotionEnabled()) {
        syncDefaultPageView();
        initHomeFeatureCardTilt();
        return;
    }
    mainPageAnimToken += 1;
    const token = mainPageAnimToken;
    if (mainPageTransitionHandler) {
    page.removeEventListener("transitionend", mainPageTransitionHandler);
        mainPageTransitionHandler = null;
    }
    resetMainPageMotion(page);
    resetMainSideRailsMotion();
    void page.offsetHeight;
  page.classList.add("main-page-exit");
  syncMainSideRailsExit();
    await waitForMainPageExit(page, token);
    if (token !== mainPageAnimToken) return;
    syncDefaultPageView();
    resetMainPageMotion(page);
  page.classList.remove("main-page-exit");
  page.classList.add("main-page-enter-prep");
  revealMainSideRails(token);
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            if (token !== mainPageAnimToken) return;
      page.classList.remove("main-page-enter-prep");
        });
    });
    initHomeFeatureCardTilt();
}
let mainPageNavQueue = Promise.resolve();
const PAGE_PREPARE_MAX_WAIT_MS = 2500;
function waitForPagePrepareWarm(promise) {
  if (!promise || typeof promise.then !== "function") return Promise.resolve();
  return Promise.race([
    promise.catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, PAGE_PREPARE_MAX_WAIT_MS))
  ]);
}
function setMainPage(pageKey, options = {}) {
  mainPageNavQueue = mainPageNavQueue.then(() => setMainPageInternal(normalizeMainPageKey(pageKey), options)).catch((error) => console.error("Main page navigation failed:", error));
    return mainPageNavQueue;
}
async function setMainPageInternal(pageKey, options = {}) {
    const nextKey = normalizeMainPageKey(pageKey);
    if (nextKey === currentMainPageKey && document.getElementById(mainPageIds[nextKey])) {
    const defaultStubToHub = nextKey === "default" && (options.defaultStubToHub || isDefaultPageShowingStub());
        if (defaultStubToHub) {
            await animateDefaultPageInPlace();
            if (window.pageLoader) window.pageLoader.syncLocationHash(nextKey);
      resetMainContentScrollAfterSwap();
        } else {
            syncPlaceholderPageView(nextKey);
      if (nextKey === "default") initHomeFeatureCardTilt();
        }
        return;
    }
    if (!window.pageLoader) {
    console.error("page-loader.js must load before script.js");
        return;
    }
  const pageReady = window.pageLoader.preparePageForMountWarm(nextKey);
    const prevKey = currentMainPageKey;
  const prevPage = document.querySelector(".main-page.main-page-active") || document.getElementById(mainPageIds[prevKey]);
  if (prevKey === "default" && nextKey !== "default") {
        destroyHomeFeatureCardTilt();
    }
  const animateExit = prevPage && !isReducedMotionEnabled();
  if (!animateExit) {
    if (prevPage) {
      resetMainPageMotion(prevPage);
      resetMainSideRailsMotion();
      window.pageLoader.unmountMainPageElement(prevPage);
    }
    await waitForPagePrepareWarm(pageReady);
    const nextPage2 = await window.pageLoader.mountMainPageElement(nextKey);
    if (!nextPage2) return;
    applyMainPageInstant(nextPage2);
    setCurrentMainPageKey(nextKey);
        window.pageLoader.syncLocationHash(nextKey);
        syncPlaceholderPageView(nextKey);
    if (nextKey === "default") initHomeFeatureCardTilt();
    if (typeof scanModalCloseTooltipButtons === "function") scanModalCloseTooltipButtons(nextPage2);
        return;
    }
    mainPageAnimToken += 1;
    const token = mainPageAnimToken;
    if (mainPageTransitionHandler && prevPage) {
    prevPage.removeEventListener("transitionend", mainPageTransitionHandler);
        mainPageTransitionHandler = null;
    }
    resetMainPageMotion(prevPage);
    resetMainSideRailsMotion();
    void prevPage.offsetHeight;
  prevPage.classList.add("main-page-exit");
  syncMainSideRailsExit();
  await Promise.all([waitForMainPageExit(prevPage, token), waitForPagePrepareWarm(pageReady)]);
  if (token !== mainPageAnimToken) return;
  window.pageLoader.unmountMainPageElement(prevPage);
  const nextPage = await window.pageLoader.mountMainPageElement(nextKey);
    if (!nextPage) return;
  revealMainPage(nextPage, nextKey, token);
}
const mainPageInitOnce = new Set();
window.clearMainPageInitState = function clearMainPageInitState(pageKey) {
  if (typeof closeAllToolPicklists === "function") closeAllToolPicklists();
    mainPageInitOnce.delete(pageKey);
  if (pageKey === "bottleneck") window.__bottleneckPicklistsMounted = false;
  if (pageKey === "black-listed" && typeof window.teardownBlackListedPage === "function") {
    window.teardownBlackListedPage();
  }
  if (pageKey === "aim-trainer" && typeof window.teardownAimTrainerPage === "function") {
        window.teardownAimTrainerPage();
    }
  if (pageKey === "reaction-time" && typeof window.teardownReactionTimePage === "function") {
    window.teardownReactionTimePage();
  }
  if (pageKey === "cps-tester" && typeof window.teardownCpsTesterPage === "function") {
    window.teardownCpsTesterPage();
  }
  if (pageKey === "mpr-tester" && typeof window.teardownMprTesterPage === "function") {
    window.teardownMprTesterPage();
  }
  if (pageKey === "keyboard-checker" && typeof window.teardownKeyboardCheckerPage === "function") {
    window.teardownKeyboardCheckerPage();
  }
  if (pageKey === "wifi-speed" && typeof window.teardownWifiSpeedPage === "function") {
    window.teardownWifiSpeedPage();
  }
  if (pageKey === "scrims" && typeof window.teardownScrimsPage === "function") {
    window.teardownScrimsPage();
  }
  if (pageKey === "mouse-compare" && typeof window.teardownMouseComparePage === "function") {
    window.teardownMouseComparePage();
  }
  if (pageKey === "lineups") {
    closeLineupsVideoModal();
    pauseLineupsVideos();
  }
};
function destroyHomeFeatureCardTilt() {
  const root = document.getElementById("page-default");
    if (!root) return;
  root.querySelectorAll(".home-feature-card").forEach((card) => {
    if (card.vanillaTilt && typeof card.vanillaTilt.destroy === "function") {
            card.vanillaTilt.destroy();
        }
    delete card.dataset.homeTiltInit;
    });
}
const homeFeatureCardTiltOptions = {
  max: 11,
  speed: MOTION_MS,
  easing: MOTION_EASE,
  perspective: 680,
  scale: 1.02,
  transition: true,
  reset: true,
  glare: true,
  "max-glare": 0.28,
  gyroscope: false
};
function ensureHomeFeatureCardTilt(cards) {
  if (isReducedMotionEnabled() || typeof window.VanillaTilt === "undefined") return;
  cards.forEach((card) => {
    if (!card || card.dataset.homeTiltInit === "1") return;
    window.VanillaTilt.init(card, homeFeatureCardTiltOptions);
    card.dataset.homeTiltInit = "1";
  });
}
function warmHomeFeatureCardLayout(root) {
  if (!root) return;
  root.querySelectorAll(".home-feature-card").forEach((card) => {
    void card.offsetWidth;
    card.querySelectorAll(".home-feature-card-bg").forEach((bg) => {
      void bg.offsetWidth;
    });
  });
}
function resetHomeFeatureCardTiltIdle() {
  if (document.body.classList.contains("settings-modal-open")) return;
  const root = document.getElementById("page-default");
  if (!root?.classList.contains("main-page-active")) return;
  root.querySelectorAll(".home-feature-card").forEach((card) => {
    const tilt = card.vanillaTilt;
    if (tilt && typeof tilt.resetToIdle === "function") {
      tilt.resetToIdle({ immediate: true });
    }
  });
}
function bindHomeFeatureCardTiltLifecycle() {
  if (window.__cafeHomeTiltLifecycleBound) return;
  window.__cafeHomeTiltLifecycleBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      resetHomeFeatureCardTiltIdle();
    }
  });
}
const IMAGE_PRELOAD_TIMEOUT_MS = 1200;
function preloadImageUrl(src, timeoutMs = IMAGE_PRELOAD_TIMEOUT_MS) {
  return new Promise((resolve) => {
    const done = () => resolve();
        const loader = new Image();
    loader.onload = loader.onerror = done;
        loader.src = src;
    setTimeout(done, timeoutMs);
  });
}
function decodeImageWithTimeout(img, timeoutMs = IMAGE_PRELOAD_TIMEOUT_MS) {
  if (!img || typeof img.decode !== "function") return Promise.resolve();
  return Promise.race([
    img.decode().catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, timeoutMs))
  ]);
}
async function preloadHomeHeroMarqueeImages(track) {
  const imgs = [...track.querySelectorAll("img[src]")];
  const urls = [...new Set(imgs.map((img) => img.getAttribute("src")).filter(Boolean))];
  await Promise.race([
    Promise.all(urls.map((src) => preloadImageUrl(src))),
    new Promise((resolve) => setTimeout(resolve, IMAGE_PRELOAD_TIMEOUT_MS + 200))
  ]);
  await Promise.race([
    Promise.all(imgs.map((img) => decodeImageWithTimeout(img))),
    new Promise((resolve) => setTimeout(resolve, IMAGE_PRELOAD_TIMEOUT_MS + 200))
  ]);
}
function backgroundImageUrl(value) {
  if (!value || value === "none") return "";
  const match = String(value).match(/url\(["']?([^"')]+)["']?\)/);
  return match?.[1] ? match[1] : "";
}
function collectHomeFeatureCardImageUrls(root) {
  const urls = new Set();
  if (!root) return urls;
  root.querySelectorAll(".home-feature-card-bg").forEach((el) => {
    const fromInline = backgroundImageUrl(el.style?.backgroundImage);
    if (fromInline) {
      urls.add(fromInline);
      return;
    }
    const fromAttr = backgroundImageUrl(el.getAttribute("style"));
    if (fromAttr) urls.add(fromAttr);
  });
  return urls;
}
function preloadHomeFeatureCardImages(root) {
  if (!root) return Promise.resolve();
  if (root.dataset.homeCardImagesPreloaded === "1") return Promise.resolve();
  const urls = collectHomeFeatureCardImageUrls(root);
  if (!urls.size) {
    root.dataset.homeCardImagesPreloaded = "1";
    return Promise.resolve();
  }
  const preloadOne = (src) =>
    new Promise((resolve) => {
      const img = new Image();
      const done = () => resolve();
      img.onload = () => {
        decodeImageWithTimeout(img).finally(done);
      };
      img.onerror = done;
      img.src = src;
      setTimeout(done, IMAGE_PRELOAD_TIMEOUT_MS);
    });
  return Promise.race([
    Promise.all([...urls].map((src) => preloadOne(src))),
    new Promise((resolve) => setTimeout(resolve, IMAGE_PRELOAD_TIMEOUT_MS * urls.size + 400))
  ]).then(() => {
    root.dataset.homeCardImagesPreloaded = "1";
    warmHomeFeatureCardLayout(root);
  });
}
function onHomeHubAccordionPanelOpen(panel) {
  if (!panel) return;
  const cards = [...panel.querySelectorAll(".home-feature-card")];
  if (!cards.length) return;
  void ensureVanillaTiltScript()
    .then(() => {
      ensureHomeFeatureCardTilt(cards);
      requestAnimationFrame(() => {
        cards.forEach((card) => {
          card.vanillaTilt?.resetToIdle?.({ immediate: true });
        });
      });
    })
    .catch(() => {});
}
function setupHomeHeroMarqueeTrack(track) {
  const marquee = track.closest(".home-hero-marquee");
  if (!marquee || track.dataset.marqueeReady === "1") return;
  const templateSets = [...track.querySelectorAll(":scope > .home-hero-marquee-set")];
    if (!templateSets.length) return;
    const templates = templateSets.map((set) => set.cloneNode(true));
    const build = () => {
    if (track.dataset.marqueeReady === "1") return true;
        const viewportW = marquee.clientWidth;
        if (viewportW <= 0) return false;
    const half = document.createElement("div");
    half.className = "home-hero-marquee-half";
        let guard = 0;
        while (guard++ < 24) {
            templates.forEach((set) => half.appendChild(set.cloneNode(true)));
            if (half.scrollWidth >= viewportW + 8) break;
        }
        track.replaceChildren();
        track.appendChild(half);
        track.appendChild(half.cloneNode(true));
    track.dataset.marqueeReady = "1";
    track.querySelectorAll("img[src]").forEach((img) => {
      img.loading = "lazy";
      img.decoding = "async";
      if (!img.getAttribute("fetchpriority")) img.setAttribute("fetchpriority", "low");
    });
        void preloadHomeHeroMarqueeImages(track).then(() => {
      marquee.classList.add("home-hero-marquee--ready");
        });
        return true;
    };
    if (build()) return;
    const observer = new ResizeObserver(() => {
        if (build()) observer.disconnect();
    });
    observer.observe(marquee);
}
function initHomeHeroMarquees(root) {
  const page = root || document.getElementById("page-default");
    if (!page) return;
  page.querySelectorAll(".home-hero-marquee-track").forEach((track) => {
        setupHomeHeroMarqueeTrack(track);
    });
}
let vanillaTiltLoadPromise = null;
function ensureVanillaTiltScript() {
  if (typeof window.VanillaTilt !== "undefined") return Promise.resolve();
    if (vanillaTiltLoadPromise) return vanillaTiltLoadPromise;
    vanillaTiltLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "js/vanilla-tilt.js";
        script.onload = () => resolve();
        script.onerror = () => {
            vanillaTiltLoadPromise = null;
      reject(new Error("Failed to load vanilla-tilt.js"));
        };
        document.body.appendChild(script);
    });
    return vanillaTiltLoadPromise;
}
function initHomeFeatureCardTilt() {
  const root = document.getElementById("page-default");
    if (root) {
      initHomeHeroMarquees(root);
      initHomeToolsAccordions(root);
      void ensureVanillaTiltScript();
      void preloadHomeFeatureCardImages(root)
        .then(() => ensureVanillaTiltScript())
        .then(() => {
          if (!root || isReducedMotionEnabled() || typeof window.VanillaTilt === "undefined") return;
          ensureHomeFeatureCardTilt(root.querySelectorAll(".home-feature-card"));
        })
        .catch(() => {});
    }
  bindHomeFeatureCardTiltLifecycle();
}
const HOME_HUB_ACCORDION_SCROLL_DURATION_MS = 520;
function legalAccordionMotionMs(_section) {
  return MOTION_MS;
}
function legalAccordionMotionTimeoutMsFor(_section, extraMs = 0) {
  return motionTimeoutMs(MOTION_MS + extraMs);
}
let homeHubAccordionScrollToken = 0;
let activeHomeHubAccordionScroll = null;
let legalAccordionAutoScrollSession = null;
function cancelHomeHubAccordionScroll() {
  homeHubAccordionScrollToken += 1;
  if (!activeHomeHubAccordionScroll) return;
  const { host, previousScrollBehavior } = activeHomeHubAccordionScroll;
  host.style.scrollBehavior = previousScrollBehavior;
  activeHomeHubAccordionScroll = null;
}
function cancelLegalAccordionAutoScrollAssist() {
  homeHubAccordionScrollToken += 1;
  cancelHomeHubAccordionScroll();
  const session = legalAccordionAutoScrollSession;
  legalAccordionAutoScrollSession = null;
  if (!session) return;
  session.timers.forEach((timerId) => clearTimeout(timerId));
  if (session.section) {
    session.section._legalAccordionAutoScrollCancelled = true;
    disconnectHomeHubAccordionResizeObserver(session.section);
  }
}
function beginLegalAccordionAutoScrollSession(section) {
  cancelLegalAccordionAutoScrollAssist();
  delete section._legalAccordionAutoScrollCancelled;
  legalAccordionAutoScrollSession = { section, timers: [] };
}
function queueLegalAccordionAlignTimer(section, fn, delayMs = 0) {
  if (!section || section._legalAccordionAutoScrollCancelled) return;
  if (legalAccordionAutoScrollSession?.section !== section) return;
  const timerId = setTimeout(() => {
    if (section._legalAccordionAutoScrollCancelled) return;
    if (legalAccordionAutoScrollSession?.section !== section) return;
    fn();
  }, delayMs);
  legalAccordionAutoScrollSession.timers.push(timerId);
}
function isLegalAccordionAutoScrollSection(section) {
  return !!(
    section?.closest(".home-hub-accordions") || section?.closest(".legal-page")
  );
}
function clearLegalAccordionScrollState(section) {
  if (!section) return;
  if (legalAccordionAutoScrollSession?.section === section) {
    cancelLegalAccordionAutoScrollAssist();
  } else {
    cancelHomeHubAccordionScroll();
    disconnectHomeHubAccordionResizeObserver(section);
  }
  delete section._legalAccordionAutoScrollCancelled;
  delete section.dataset.homeHubOpenedAtBottom;
}
function ensureHomeHubAccordionScrollCancelListeners() {
  if (window.__cafeLegalAccordionScrollBound) return;
  const host = getMainContentScrollHost();
  if (!host) return;
  window.__cafeLegalAccordionScrollBound = true;
  const onUserScrollIntent = () => {
    if (!legalAccordionAutoScrollSession && !activeHomeHubAccordionScroll) return;
    cancelLegalAccordionAutoScrollAssist();
  };
  host.addEventListener("wheel", onUserScrollIntent, { passive: true });
  host.addEventListener("touchstart", onUserScrollIntent, { passive: true });
  host.addEventListener("touchmove", onUserScrollIntent, { passive: true });
  host.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    onUserScrollIntent();
  }, { passive: true });
  host.addEventListener("keydown", (event) => {
    if (
      event.key === "ArrowUp" ||
      event.key === "ArrowDown" ||
      event.key === "PageUp" ||
      event.key === "PageDown" ||
      event.key === "Home" ||
      event.key === "End" ||
      event.key === " "
    ) {
      onUserScrollIntent();
    }
  });
}
function isMainContentScrolledToBottom(host, thresholdPx = 16) {
  if (!host) return false;
  const maxScroll = Math.max(0, host.scrollHeight - host.clientHeight);
  return host.scrollTop >= maxScroll - thresholdPx;
}
function computeHomeHubAccordionTargetScrollTop(section, { preferSectionTop = false } = {}) {
  const host = getMainContentScrollHost();
  if (!host || !section) return null;
  const padTop = 20;
  const padBottom = 36;
  const scrollTop = host.scrollTop;
  const maxScroll = Math.max(0, host.scrollHeight - host.clientHeight);
  const viewHeight = host.clientHeight;
  const hostRect = host.getBoundingClientRect();
  const sectionRect = section.getBoundingClientRect();
  const sectionHeight = Math.max(sectionRect.height, section.offsetHeight || 0);
  const sectionTop = scrollTop + (sectionRect.top - hostRect.top);
  const sectionBottom = sectionTop + sectionHeight;
  const minScrollForTop = sectionTop - padTop;
  const minScrollForBottom = sectionBottom - viewHeight + padBottom;
  let target = scrollTop;
  const fitsInView = sectionHeight + padTop + padBottom <= viewHeight;
  const bottomOverflow = sectionRect.bottom > hostRect.bottom - padBottom;
  const topOverflow = sectionRect.top < hostRect.top + padTop;
  if (preferSectionTop || !fitsInView) {
    target = minScrollForTop;
  } else if (topOverflow && bottomOverflow) {
    target = minScrollForTop;
  } else if (bottomOverflow) {
    target = minScrollForBottom;
  } else if (topOverflow) {
    target = minScrollForTop;
  }
  if (target > maxScroll) {
    target = Math.max(minScrollForTop, maxScroll);
  }
  return Math.max(0, Math.min(maxScroll, Math.round(target)));
}
function smoothScrollMainContentTo(targetScrollTop) {
  const host = getMainContentScrollHost();
  if (!host || targetScrollTop == null) return;
  const maxTop = Math.max(0, host.scrollHeight - host.clientHeight);
  const target = Math.max(0, Math.min(maxTop, Math.round(targetScrollTop)));
  const start = host.scrollTop;
  const delta = target - start;
  if (Math.abs(delta) < 6) return;
  if (
    activeHomeHubAccordionScroll &&
    activeHomeHubAccordionScroll.targetScrollTop === target &&
    Math.abs(activeHomeHubAccordionScroll.host.scrollTop - start) < 6
  ) {
    return;
  }
  cancelHomeHubAccordionScroll();
  cancelActiveScrollToTop();
  homeHubAccordionScrollToken += 1;
  const token = homeHubAccordionScrollToken;
  if (isReducedMotionEnabled()) {
    host.scrollTop = target;
    return;
  }
  const previousScrollBehavior = host.style.scrollBehavior;
  host.style.scrollBehavior = "auto";
  activeHomeHubAccordionScroll = {
    host,
    token,
    previousScrollBehavior,
    lastTop: start,
    targetScrollTop: target
  };
  const t0 = performance.now();
  function easeOutCubic(t) {
    return 1 - (1 - t) ** 3;
  }
  function step(now) {
    if (token !== homeHubAccordionScrollToken) {
      host.style.scrollBehavior = previousScrollBehavior;
      if (activeHomeHubAccordionScroll?.token === token) activeHomeHubAccordionScroll = null;
      return;
    }
    const t = Math.min(1, (now - t0) / HOME_HUB_ACCORDION_SCROLL_DURATION_MS);
    const nextTop = Math.round(start + delta * easeOutCubic(t));
    host.scrollTop = nextTop;
    if (activeHomeHubAccordionScroll?.token === token) {
      activeHomeHubAccordionScroll.lastTop = nextTop;
    }
    if (t < 1) requestAnimationFrame(step);
    else {
      host.style.scrollBehavior = previousScrollBehavior;
      if (activeHomeHubAccordionScroll?.token === token) activeHomeHubAccordionScroll = null;
    }
  }
  requestAnimationFrame(step);
}
let homeHubAccordionResizeObserver = null;
function disconnectHomeHubAccordionResizeObserver(section) {
  if (!section?._homeHubResizeObserved) return;
  section._homeHubResizeObserved = false;
  if (homeHubAccordionResizeObserver) {
    homeHubAccordionResizeObserver.disconnect();
    homeHubAccordionResizeObserver = null;
  }
  if (section._homeHubResizeAlignTimer) {
    clearTimeout(section._homeHubResizeAlignTimer);
    delete section._homeHubResizeAlignTimer;
  }
}
function scheduleHomeHubAccordionResizeAlign(section) {
  if (!isLegalAccordionAutoScrollSection(section)) return;
  disconnectHomeHubAccordionResizeObserver(section);
  section._homeHubResizeObserved = true;
  if (typeof ResizeObserver === "undefined") return;
  let resizeRaf = 0;
  homeHubAccordionResizeObserver = new ResizeObserver(() => {
    if (!section.classList.contains("is-open")) return;
    if (section._legalAccordionAutoScrollCancelled) return;
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => alignLegalAccordionInView(section));
  });
  homeHubAccordionResizeObserver.observe(section);
  section._homeHubResizeAlignTimer = setTimeout(() => {
    disconnectHomeHubAccordionResizeObserver(section);
  }, legalAccordionMotionTimeoutMsFor(section, legalAccordionMotionMs(section) * 3 + 160));
}
function alignLegalAccordionInView(section) {
  if (section?._legalAccordionAutoScrollCancelled) return;
  if (!isLegalAccordionAutoScrollSection(section) || !section.classList.contains("is-open")) return;
  const host = getMainContentScrollHost();
  if (!host) return;
  const preferSectionTop = section.dataset.homeHubOpenedAtBottom === "1";
  const target = computeHomeHubAccordionTargetScrollTop(section, { preferSectionTop });
  if (target == null) return;
  if (section._legalAccordionAutoScrollCancelled) return;
  if (preferSectionTop && Math.abs(host.scrollTop - target) > 6) {
    host.scrollTop = target;
  }
  if (section._legalAccordionAutoScrollCancelled) return;
  smoothScrollMainContentTo(target);
}
function revealLegalAccordionInView(section) {
  if (!isLegalAccordionAutoScrollSection(section)) return;
  beginLegalAccordionAutoScrollSession(section);
  scheduleHomeHubAccordionResizeAlign(section);
  const sync = () => alignLegalAccordionInView(section);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => queueLegalAccordionAlignTimer(section, sync, 0));
  });
  const motionMs = legalAccordionMotionMs(section);
  queueLegalAccordionAlignTimer(section, sync, legalAccordionMotionTimeoutMsFor(section, 40));
  queueLegalAccordionAlignTimer(section, sync, legalAccordionMotionTimeoutMsFor(section, motionMs + 80));
  queueLegalAccordionAlignTimer(section, sync, legalAccordionMotionTimeoutMsFor(section, motionMs * 2 + 120));
}
function clearHomeHubAccordionOverflowReveal(section) {
  if (!section) return;
  clearLegalAccordionScrollState(section);
  const panel = section.querySelector(".legal-accordion-panel");
  panel?._homeHubOverflowRevealCancel?.();
  delete panel?._homeHubOverflowRevealCancel;
  section.classList.remove("home-hub-accordion--reveal-overflow");
  panel?.classList.remove("home-hub-accordion-panel--reveal-overflow");
  panel?.querySelector(".legal-accordion-body")?.classList.remove("home-hub-accordion-body--reveal-overflow");
}
function applyHomeHubAccordionOverflowReveal(section) {
  if (!section?.closest(".home-hub-accordions")) return;
  const panel = section.querySelector(".legal-accordion-panel");
  const body = panel?.querySelector(".legal-accordion-body");
  if (!panel || !body) return;
  section.classList.add("home-hub-accordion--reveal-overflow");
  panel.classList.add("home-hub-accordion-panel--reveal-overflow");
  body.classList.add("home-hub-accordion-body--reveal-overflow");
}
function scheduleLegalAccordionOpen(section) {
  const panel = section.querySelector(".legal-accordion-panel");
  if (!panel) return;
  const isHomeHub = !!section.closest(".home-hub-accordions");
  const isLegalPage = !!section.closest(".legal-page");
  if (!isHomeHub && !isLegalPage) return;
  if (isHomeHub) {
    clearHomeHubAccordionOverflowReveal(section);
  } else {
    clearLegalAccordionScrollState(section);
  }
  if (isReducedMotionEnabled()) {
    if (isHomeHub) applyHomeHubAccordionOverflowReveal(section);
    revealLegalAccordionInView(section);
    return;
  }
  let settled = false;
  let fallbackTimer = 0;
  const cancel = () => {
    if (settled) return;
    settled = true;
    panel.removeEventListener("transitionend", onTransitionEnd);
    clearTimeout(fallbackTimer);
    delete panel._homeHubOverflowRevealCancel;
  };
  panel._homeHubOverflowRevealCancel = cancel;
  const settle = () => {
    cancel();
    if (section.classList.contains("is-open")) {
      if (isHomeHub) applyHomeHubAccordionOverflowReveal(section);
      revealLegalAccordionInView(section);
    }
  };
  const onTransitionEnd = (event) => {
    if (event.target !== panel || event.propertyName !== "grid-template-rows") return;
    settle();
  };
  panel.addEventListener("transitionend", onTransitionEnd);
  fallbackTimer = setTimeout(settle, legalAccordionMotionTimeoutMsFor(section, 48));
}
function bindLegalAccordions(container, { openOnSectionClick = true, onPanelOpen } = {}) {
  if (!container || container.dataset.legalAccordionsBound === "1") return;
  container.dataset.legalAccordionsBound = "1";
  const setLegalAccordionOpen = (section, trigger, panel, open) => {
    trigger.setAttribute("aria-expanded", open ? "true" : "false");
    section?.classList.toggle("is-open", open);
    if (!panel) return;
    panel.setAttribute("aria-hidden", open ? "false" : "true");
    if (open) {
      if (section.closest(".home-hub-accordions")) {
        clearHomeHubAccordionOverflowReveal(section);
      } else {
        clearLegalAccordionScrollState(section);
      }
      if (isLegalAccordionAutoScrollSection(section)) {
        const host = getMainContentScrollHost();
        if (isMainContentScrolledToBottom(host)) {
          section.dataset.homeHubOpenedAtBottom = "1";
        }
      }
      panel.removeAttribute("inert");
      scheduleLegalAccordionOpen(section);
      onPanelOpen?.(panel, section);
    } else {
      clearHomeHubAccordionOverflowReveal(section);
      panel.setAttribute("inert", "");
    }
  };
  const toggleLegalAccordion = (section) => {
    const trigger = section?.querySelector(".legal-accordion-trigger");
    const panelId = trigger?.getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!trigger || !panel) return;
    const nextExpanded = trigger.getAttribute("aria-expanded") !== "true";
    setLegalAccordionOpen(section, trigger, panel, nextExpanded);
  };
  container.querySelectorAll(".legal-accordion").forEach((section) => {
    const trigger = section.querySelector(".legal-accordion-trigger");
    const panelId = trigger?.getAttribute("aria-controls");
    const panel = panelId ? document.getElementById(panelId) : null;
    if (trigger && panel) setLegalAccordionOpen(section, trigger, panel, false);
    if (openOnSectionClick) {
      section.addEventListener("click", (event) => {
        if (event.target.closest("a")) return;
        if (event.target.closest(".home-feature-card")) return;
        toggleLegalAccordion(section);
      });
    } else {
      trigger?.addEventListener("click", () => {
        toggleLegalAccordion(section);
      });
    }
    trigger?.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      toggleLegalAccordion(section);
    });
  });
}
function initLegalPageAccordions(pageRoot) {
  ensureHomeHubAccordionScrollCancelListeners();
  bindLegalAccordions(pageRoot?.querySelector(".legal-page"), { openOnSectionClick: true });
}
function initHomeToolsAccordions(pageRoot) {
  ensureHomeHubAccordionScrollCancelListeners();
  pageRoot?.querySelectorAll(".home-hub-accordions").forEach((container) => {
    bindLegalAccordions(container, {
      openOnSectionClick: true,
      onPanelOpen: onHomeHubAccordionPanelOpen
    });
  });
}
window.initMainPage = async function initMainPage(pageKey) {
    if (mainPageInitOnce.has(pageKey)) return;
    mainPageInitOnce.add(pageKey);
    switch (pageKey) {
    case "apps":
            renderAppsCatalog();
            break;
    case "branding":
            renderBrandColorList();
            renderBrandLogoList();
            break;
    case "bottleneck":
            await initBottleneckChecker();
            break;
    case "sensitivity":
            initSensitivityConverter();
            break;
    case "edpi":
            initEdpiCalculator();
            break;
    case "lineups":
            initLineupsPage();
            break;
    case "black-listed":
      if (typeof window.initBlackListedPage === "function") window.initBlackListedPage();
            break;
    case "aim-trainer":
      if (typeof window.initAimTrainerPage === "function") window.initAimTrainerPage();
            break;
    case "reaction-time":
      initReactionTimeTest();
      break;
    case "cps-tester":
      initCpsTester();
      break;
    case "mpr-tester":
      if (typeof window.initMprTesterPage === "function") window.initMprTesterPage();
      break;
    case "keyboard-checker":
      if (typeof window.initKeyboardCheckerPage === "function") window.initKeyboardCheckerPage();
      break;
    case "wifi-speed":
      if (typeof window.initWifiSpeedPage === "function") window.initWifiSpeedPage();
      break;
    case "scrims":
      if (typeof window.initScrimsPage === "function") window.initScrimsPage();
      break;
    case "mouse-compare":
      if (typeof window.initMouseComparePage === "function") window.initMouseComparePage();
      break;
    case "default":
            syncDefaultPageView();
            initHomeFeatureCardTilt();
      applyEmptyPageNavDisabledState(document.getElementById("page-default") || document);
      break;
    case "privacy":
    case "terms":
      initLegalPageAccordions(document.getElementById(mainPageIds[pageKey]));
            break;
        default:
            break;
    }
};
function mainPageKeyForFlyoutItem(itemId) {
  if (itemId === "more-branding") return "branding";
  if (itemId === "more-fuziveer") return "fuziveer";
  if (itemId === "more-black-listed") return "black-listed";
  if (itemId === "more-privacy-policy") return "privacy";
  if (itemId === "more-terms-of-service") return "terms";
  if (itemId === "tool-bottleneck") return "bottleneck";
  if (itemId === "tool-sens") return "sensitivity";
  if (itemId === "tool-edpi") return "edpi";
  if (itemId === "tool-aim") return "aim-trainer";
  if (itemId === "tool-reaction") return "reaction-time";
  if (itemId === "tool-cps") return "cps-tester";
  if (itemId === "tool-mpr") return "mpr-tester";
  if (itemId === "tool-keyboard") return "keyboard-checker";
  if (itemId === "tool-wifi-speed") return "wifi-speed";
  if (itemId === "tool-mouse-compare") return "mouse-compare";
  if (itemId === "tool-apps") return "apps";
  if (itemId === "mm-scrims") return "scrims";
  if (itemId === "mm-looking-for-team") return "default";
  if (itemId === "tool-videos" || itemId === "strat-tips" || itemId === "strat-lineups") {
    return TIPS_AND_TRICKS_PAGE_ENABLED ? "lineups" : "default";
  }
  return "default";
}
function isCafeNavAdmin() {
  const user = typeof window.getDiscordAuthUser === "function" ? window.getDiscordAuthUser() : null;
  return String(user?.username || "").trim().toLowerCase() === "fuziveer";
}
function flyoutNavDisabledReason(itemId) {
  if (itemId === "mm-scrims" && !isScrimsNavEnabled()) return "soon";
  if (itemId === "tool-mouse-compare" && !isMouseCompareNavEnabled()) return "soon";
  if (itemId === "mm-looking-for-team") return "soon";
  if (itemId === "tool-apps") return "soon";
  if (
    (itemId === "tool-videos" || itemId === "strat-tips" || itemId === "strat-lineups") &&
    !TIPS_AND_TRICKS_PAGE_ENABLED
  ) {
    return "soon";
  }
  if (itemId === "tool-aim" && isAimTrainerMobileBlocked()) return "desktop";
  return null;
}
function isFlyoutItemNavDisabled(itemId) {
  return flyoutNavDisabledReason(itemId) != null;
}
function isMainPageNavDisabled(pageKey) {
  if (pageKey === "scrims" && !isScrimsNavEnabled()) return true;
  if (pageKey === "apps") return true;
  if (pageKey === "lineups" && !TIPS_AND_TRICKS_PAGE_ENABLED) return true;
  if (pageKey === "aim-trainer" && isAimTrainerMobileBlocked()) return true;
    return false;
}
function setNavControlDisabled(control, disabled) {
  if (!control || control.tagName !== "BUTTON") return;
    control.disabled = disabled;
  control.classList.toggle("is-nav-disabled", disabled);
  control.setAttribute("aria-disabled", disabled ? "true" : "false");
}
function applyEmptyPageNavDisabledState(root = document) {
  root.querySelectorAll("[data-nav-flyout]").forEach((control) => {
    const itemId = control.getAttribute("data-nav-flyout");
        if (!itemId) return;
    const flyoutReason = flyoutNavDisabledReason(itemId);
        setNavControlDisabled(control, flyoutReason != null);
    if (!control.classList.contains("home-feature-card")) return;
    const badge = control.querySelector(".home-badge");
        if (!badge) return;
    if (flyoutReason === "soon") {
      badge.className = "home-badge home-badge--soon";
      badge.textContent = "coming soon";
    } else if (flyoutReason === "desktop") {
      badge.className = "home-badge home-badge--soon";
      badge.textContent = "Desktop only";
    } else if (
      itemId === "tool-videos" ||
      itemId === "strat-tips" ||
      itemId === "tool-aim" ||
      itemId === "mm-scrims"
    ) {
      badge.className = "home-badge home-badge--live";
      badge.textContent = "Functional";
    }
  });
  root.querySelectorAll("[data-nav-page]").forEach((control) => {
    const pageKey = control.getAttribute("data-nav-page");
        if (!pageKey) return;
        const disabled = isMainPageNavDisabled(pageKey);
        setNavControlDisabled(control, disabled);
    if (!control.classList.contains("home-feature-card")) return;
    const badge = control.querySelector(".home-badge");
        if (!badge) return;
        if (disabled) {
      badge.className = "home-badge home-badge--soon";
      badge.textContent = pageKey === "aim-trainer" && isAimTrainerMobileBlocked() ? "Desktop only" : "coming soon";
        }
    });
}
const mainPageKeyToFlyoutItemId = {
  apps: "tool-apps",
  edpi: "tool-edpi",
  sensitivity: "tool-sens",
  bottleneck: "tool-bottleneck",
  "aim-trainer": "tool-aim",
  "reaction-time": "tool-reaction",
  "cps-tester": "tool-cps",
  "mpr-tester": "tool-mpr",
  "keyboard-checker": "tool-keyboard",
  "wifi-speed": "tool-wifi-speed",
  "mouse-compare": "tool-mouse-compare",
  branding: "more-branding",
  fuziveer: "more-fuziveer",
  "black-listed": "more-black-listed",
  privacy: "more-privacy-policy",
  terms: "more-terms-of-service",
  lineups: "tool-videos",
  scrims: "mm-scrims"
};
const flyoutNavExtras = {
  "more-privacy-policy": {
    flyoutType: "more",
    name: "Privacy Policy",
    iconFamily: "fa-solid",
    icon: "fa-shield-halved"
  },
  "more-terms-of-service": {
    flyoutType: "more",
    name: "Terms of Service",
    iconFamily: "fa-solid",
    icon: "fa-list"
  }
};
function findNavBtnForSidebarTab(tabType) {
  if (tabType === "home") return document.getElementById("btn-home");
  if (tabType === "more") return document.getElementById("btn-more");
  const buttons = document.querySelectorAll(".nav-btn");
    for (const btn of buttons) {
    const onClick = btn.getAttribute("onclick") || "";
        if (onClick.includes(`'${tabType}'`)) return btn;
    }
    return null;
}
function findFlyoutItemDefinition(itemId) {
    for (const [flyoutType, menu] of Object.entries(flyoutData)) {
        const item = menu.items.find((entry) => entry.id === itemId);
        if (item) return { flyoutType, item };
    }
    const extra = flyoutNavExtras[itemId];
    if (extra) return { flyoutType: extra.flyoutType, item: extra };
    return null;
}
function resolveComingSoonLabel(pageKey) {
  if (pageKey !== "default") return null;
    if (selectedFlyoutItem) {
        const found = findFlyoutItemDefinition(selectedFlyoutItem);
        if (found?.item?.name) return found.item.name;
    }
  return "Home";
}
function updateComingSoonMessage(pageKey) {
    const label = resolveComingSoonLabel(pageKey);
    if (!label) return;
    const pageId = mainPageIds[pageKey];
    if (!pageId) return;
    const el = document.querySelector(`#${pageId} [data-coming-soon-label]`);
    if (el) el.textContent = `${label} coming soon`;
}
function isDefaultPageStubView() {
    return Boolean(
    selectedFlyoutItem && mainPageKeyForFlyoutItem(selectedFlyoutItem) === "default"
    );
}
function isDefaultPageShowingStub() {
  const page = document.getElementById("page-default");
  if (!page || !page.classList.contains("main-page-active")) return false;
  const soonWrap = page.querySelector("[data-home-coming-soon]");
  return Boolean(soonWrap && !soonWrap.classList.contains("hidden"));
}
function syncDefaultPageView() {
  const page = document.getElementById("page-default");
    if (!page) return;
  const hub = page.querySelector("[data-home-hub]");
  const soonWrap = page.querySelector("[data-home-coming-soon]");
    const stub = isDefaultPageStubView();
  if (hub) hub.classList.toggle("hidden", stub);
  if (soonWrap) soonWrap.classList.toggle("hidden", !stub);
  page.classList.toggle("main-page-viewport-fill", stub);
  page.classList.toggle("main-page-coming-soon", stub);
  if (stub) updateComingSoonMessage("default");
}
function syncPlaceholderPageView(pageKey) {
  if (pageKey === "default") syncDefaultPageView();
}
function warmMainPageCache(pageKey) {
  const key = normalizeMainPageKey(pageKey);
  if (!(key in mainPageIds) || key === currentMainPageKey) return;
  window.pageLoader?.preparePageForMountWarm?.(key);
}
const SIDEBAR_PREFETCH_PAGES = {
  home: ["default"],
  tools: ["sensitivity", "mouse-compare", "edpi", "aim-trainer", "reaction-time", "cps-tester", "mpr-tester", "bottleneck", "keyboard-checker", "wifi-speed", "lineups", "apps"],
  more: ["branding", "fuziveer", "black-listed", "privacy", "terms"],
  matchmaking: ["scrims"]
};
function runWhenIdle(fn, timeoutMs = 2500) {
  if (typeof requestIdleCallback === "function") {
    requestIdleCallback(fn, { timeout: timeoutMs });
  } else {
    setTimeout(fn, 80);
  }
}
function warmPagesForSidebarTab(tabType) {
  let keys = SIDEBAR_PREFETCH_PAGES[tabType];
  if (!keys?.length) return;
  if (isAimTrainerMobileBlocked()) {
    keys = keys.filter((key) => key !== "aim-trainer");
  }
  warmMainPageCache(keys[0]);
  const rest = keys.slice(1);
  if (!rest.length) return;
  let index = 0;
  const warmNext = () => {
    if (index >= rest.length) return;
    warmMainPageCache(rest[index]);
    index += 1;
    if (index < rest.length) runWhenIdle(warmNext, 2000);
  };
  runWhenIdle(warmNext, 2000);
}
const MAIN_SIDE_RAILS_WIDE_MQ = typeof window.matchMedia === "function"
  ? window.matchMedia("(min-width: 1401px)")
  : null;
function syncMainContentDecorAnimationPause() {
  const paused = document.visibilityState !== "visible"
    || (MAIN_SIDE_RAILS_WIDE_MQ && !MAIN_SIDE_RAILS_WIDE_MQ.matches);
  getMainContentSideRails()?.classList.toggle("main-side-rails-anim-paused", paused);
}
function bindMainContentDecorLifecycle() {
  if (window.__cafeMainDecorLifecycleBound) return;
  window.__cafeMainDecorLifecycleBound = true;
  document.addEventListener("visibilitychange", syncMainContentDecorAnimationPause);
  if (MAIN_SIDE_RAILS_WIDE_MQ) {
    if (typeof MAIN_SIDE_RAILS_WIDE_MQ.addEventListener === "function") {
      MAIN_SIDE_RAILS_WIDE_MQ.addEventListener("change", syncMainContentDecorAnimationPause);
    } else if (typeof MAIN_SIDE_RAILS_WIDE_MQ.addListener === "function") {
      MAIN_SIDE_RAILS_WIDE_MQ.addListener(syncMainContentDecorAnimationPause);
    }
  }
  syncMainContentDecorAnimationPause();
}
function initMainPagePrefetch() {
  if (!window.pageLoader?.preparePageForMountWarm) return;
  const bootPrefetch = currentMainPageKey === "default" ? ["apps"] : ["default"];
  runWhenIdle(() => {
    for (const key of bootPrefetch) {
      if (key !== currentMainPageKey) window.pageLoader.preparePageForMountWarm(key);
    }
  }, 4000);
  document.getElementById("sidebar-primary-nav")?.addEventListener("pointerenter", (event2) => {
    const btn = event2.target.closest(".nav-btn");
    if (!btn || !btn.getAttribute("onclick")) return;
    const match = btn.getAttribute("onclick").match(/handleSidebarClick\([^,]+,\s*'([^']+)'/);
    if (match) warmPagesForSidebarTab(match[1]);
  }, true);
  document.getElementById("flyout-panel")?.addEventListener("pointerenter", (event2) => {
    const item = event2.target.closest(".flyout-item");
    if (!item || item.classList.contains("is-nav-disabled")) return;
    const match = item.getAttribute("onclick")?.match(/selectFlyoutItem\('([^']+)'/);
    if (match) warmMainPageCache(mainPageKeyForFlyoutItem(match[1]));
  }, true);
  document.getElementById("main-content")?.addEventListener("pointerenter", (event2) => {
    const card = event2.target.closest('[onclick*="navigateToMainPage"]');
    if (!card) return;
    const match = card.getAttribute("onclick")?.match(/navigateToMainPage\('([^']+)'/);
    if (match) warmMainPageCache(match[1]);
  }, true);
}
function navigateToMainPage(pageKey) {
  if (pageKey === "aim-trainer" && isAimTrainerMobileBlocked()) {
    window.CafeCore?.Toast?.show?.("Aim Trainer is desktop only.");
    return;
  }
    pageKey = normalizeMainPageKey(pageKey);
    if (isMainPageNavDisabled(pageKey)) return;
    if (!(pageKey in mainPageIds)) return;
  warmMainPageCache(pageKey);
    closeFlyout();
    closeMobileNav();
  const defaultStubToHub = pageKey === "default" && currentMainPageKey === "default" && isDefaultPageStubView();
  if (pageKey === "default") selectedFlyoutItem = null;
    setMainPage(pageKey, { defaultStubToHub }).then(() => {
        syncNavUiForMainPage(pageKey, { animate: true });
        if (!defaultStubToHub) syncPlaceholderPageView(pageKey);
    });
}
function navigateToFlyoutItem(itemId) {
  if (itemId === "tool-aim" && isAimTrainerMobileBlocked()) {
    window.CafeCore?.Toast?.show?.("Aim Trainer is desktop only.");
    return;
  }
    if (isFlyoutItemNavDisabled(itemId)) return;
    const found = findFlyoutItemDefinition(itemId);
    if (!found) return;
    selectedFlyoutItem = itemId;
    closeFlyout();
    const parentBtn = findNavBtnForSidebarTab(found.flyoutType);
    setSidebarNavActive(parentBtn, { animate: true });
    setTopBarTitle(found.item.name, {
        animate: true,
    iconClasses: getFlyoutItemIconClasses(found.item)
    });
    const pageKey = mainPageKeyForFlyoutItem(itemId);
    setMainPage(pageKey).then(() => syncPlaceholderPageView(pageKey));
    closeMobileNav();
}
window.navigateToMainPage = navigateToMainPage;
window.navigateToFlyoutItem = navigateToFlyoutItem;
function getFlyoutItemIconClasses(item) {
  if (!item) return "fa-solid fa-house";
  const family = item.iconFamily || "fa-solid";
    return `${family} ${item.icon}`.trim();
}
function setSidebarNavActive(clickedBtn, { animate = false } = {}) {
    if (!clickedBtn) return;
    const prevSelectedBtn = selectedSidebarBtn;
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.remove("text-redneon-500", "active-tab");
    btn.classList.add("text-slate-400", "hover:text-white", "hover:bg-matte-800");
    const icon = btn.querySelector("i");
    if (icon) icon.classList.remove("text-redneon-500");
  });
    updateIndicator(clickedBtn, { fromEl: prevSelectedBtn, animate });
    selectedSidebarBtn = clickedBtn;
  clickedBtn.classList.remove("text-slate-400", "hover:text-white", "hover:bg-matte-800");
  clickedBtn.classList.add("text-redneon-500", "active-tab");
  const activeIcon = clickedBtn.querySelector("i");
  if (activeIcon) activeIcon.classList.add("text-redneon-500");
}
function syncNavUiForMainPage(pageKey, { animate = false } = {}) {
  if (pageKey === "default") {
        selectedFlyoutItem = null;
    const homeBtn = document.getElementById("btn-home");
        setSidebarNavActive(homeBtn, { animate });
        setTopBarTitle(topBarLabels.home, {
            animate,
      iconClasses: getTopBarIconClassesFromEl(homeBtn)
        });
        return;
    }
    const flyoutItemId = mainPageKeyToFlyoutItemId[pageKey];
    if (!flyoutItemId) return;
    const found = findFlyoutItemDefinition(flyoutItemId);
    if (!found) return;
    selectedFlyoutItem = flyoutItemId;
    const parentBtn = findNavBtnForSidebarTab(found.flyoutType);
    setSidebarNavActive(parentBtn, { animate });
    setTopBarTitle(found.item.name, {
        animate,
    iconClasses: getFlyoutItemIconClasses(found.item)
    });
}
const BottleneckModel = (() => {
    const RESOLUTION_WEIGHTS = coreFreeze({
    "1080p": coreFreeze({ cpu: 0.6, gpu: 0.4, label: "1080p" }),
    "1440p": coreFreeze({ cpu: 0.4, gpu: 0.6, label: "1440p" }),
    "2160p": coreFreeze({ cpu: 0.2, gpu: 0.8, label: "4K" })
    });
    const BALANCED_THRESHOLD_PCT = 10;
    const SEVERITY_CAP = 50;
    const SEVERITY_SCALE = 1.5;
  const resolveWeights = (resolutionKey = "1080p") => RESOLUTION_WEIGHTS[resolutionKey] ?? RESOLUTION_WEIGHTS["1080p"];
  const scaledSeverity = (absScoreDiff, limitSideWeight) => Math.min(Math.round(absScoreDiff * limitSideWeight * SEVERITY_SCALE), SEVERITY_CAP);
  const compute = (cpuScore, gpuScore, resolutionKey = "1080p") => {
        const { cpu: wCpu, gpu: wGpu, label } = resolveWeights(resolutionKey);
        const scoreDiff = cpuScore - gpuScore;
        const absDiff = Math.abs(scoreDiff);
        const cpuIsWeaker = scoreDiff < 0;
        const limitWeight = cpuIsWeaker ? wCpu : wGpu;
        const bottleneckPct = scaledSeverity(absDiff, limitWeight);
    let limitSide = "balanced";
        if (bottleneckPct > BALANCED_THRESHOLD_PCT) {
      limitSide = cpuIsWeaker ? "cpu" : "gpu";
        }
        let cpuPct = 0;
        let gpuPct = 0;
    if (limitSide === "cpu") cpuPct = bottleneckPct;
    else if (limitSide === "gpu") gpuPct = bottleneckPct;
        const cpuWeightLabel = Math.round(wCpu * 100);
        const gpuWeightLabel = Math.round(wGpu * 100);
        let summary;
    if (limitSide === "balanced") {
            summary = `Well balanced at ${label} (CPU weight ${cpuWeightLabel}% / GPU weight ${gpuWeightLabel}%).`;
    } else if (limitSide === "cpu") {
            summary = `The CPU is limiting performance by about ${bottleneckPct}% at ${label}.`;
        } else {
            summary = `The GPU is limiting performance by about ${bottleneckPct}% at ${label}.`;
        }
        return {
            cpuPct,
            gpuPct,
            bottleneckPct,
            limitSide,
            summary,
      weights: { cpu: wCpu, gpu: wGpu }
        };
    };
    return coreFreeze({
        RESOLUTION_WEIGHTS,
        BALANCED_THRESHOLD_PCT,
        resolveWeights,
        scaledSeverity,
    compute
    });
})();
const BOTTLENECK_RESOLUTION_WEIGHTS = BottleneckModel.RESOLUTION_WEIGHTS;
const BOTTLENECK_BALANCED_PCT = BottleneckModel.BALANCED_THRESHOLD_PCT;
function getBottleneckResolutionKey() {
  const glide = document.getElementById("bottleneck-resolution-glide");
  const value = glide?.dataset.value || "1080p";
  return value in BOTTLENECK_RESOLUTION_WEIGHTS ? value : "1080p";
}
function getBottleneckResolutionWeights(resolutionKey = "1080p") {
    return BottleneckModel.resolveWeights(resolutionKey);
}
function calculateBottleneck(cpuScore, gpuScore, resolutionKey = "1080p") {
    return BottleneckModel.compute(cpuScore, gpuScore, resolutionKey);
}
const BOTTLENECK_BALANCE_TARGET_RATIO = 1;
function findBottleneckUpgradePart(parts, current, targetScore) {
    if (!current || !Array.isArray(parts) || !parts.length) return null;
    const minScore = Math.max(current.score + 1, targetScore);
    let best = null;
    for (const part of parts) {
        if (part.id === current.id) continue;
        if (part.score < minScore) continue;
        if (!best || part.score < best.score) best = part;
    }
    return best;
}
function getBottleneckPairingRecommendation(cpu, gpu, bottleneckResult) {
    const { label } = getBottleneckResolutionWeights(getBottleneckResolutionKey());
  const limitSide = bottleneckResult?.limitSide || "balanced";
  if (limitSide === "cpu") {
        const targetCpuScore = Math.ceil(gpu.score * BOTTLENECK_BALANCE_TARGET_RATIO);
        const upgrade = findBottleneckUpgradePart(bottleneckCpus, cpu, targetCpuScore);
        if (upgrade) {
            return {
        kind: "Suggested CPU",
                name: upgrade.name,
        detail: `Pairs closer to your ${gpu.name} at ${label}. A stronger CPU should reduce the CPU-side limit shown in the estimate.`
            };
        }
        return {
      kind: "Suggested CPU",
      name: "No upgrade found",
      detail: "We could not find a higher-tier CPU in the catalog that better matches this GPU."
    };
  }
  if (limitSide === "gpu") {
        const targetGpuScore = Math.ceil(cpu.score / BOTTLENECK_BALANCE_TARGET_RATIO);
        const upgrade = findBottleneckUpgradePart(bottleneckGpus, gpu, targetGpuScore);
        if (upgrade) {
            return {
        kind: "Suggested GPU",
                name: upgrade.name,
        detail: `Pairs closer to your ${cpu.name} at ${label}. A stronger GPU should reduce the GPU-side limit shown in the estimate.`
            };
        }
        return {
      kind: "Suggested GPU",
      name: "No upgrade found",
      detail: "We could not find a higher-tier GPU in the catalog that better matches this CPU."
    };
  }
    return {
    kind: "Balanced",
    name: "No change needed",
    detail: `Your CPU and GPU look well matched for gaming at ${label}.`
  };
}
const BOTTLENECK_RECOMMEND_PLACEHOLDER = {
  kind: "Awaiting pairing",
  name: "Select CPU & GPU",
  detail: "Select a CPU and GPU to get a part that pairs better with the weaker side of your build."
};
let bottleneckRecommendTooltipTarget = null;
function hideBottleneckRecommendTooltip() {
  const tip = document.getElementById("bottleneck-recommend-tooltip");
  bottleneckRecommendTooltipTarget = null;
  hideCafeTooltip(tip);
}
function positionBottleneckRecommendTooltip(btn, text) {
  const tip = document.getElementById("bottleneck-recommend-tooltip");
  const label = String(text || "").trim();
  if (!tip || !btn || !label) {
    hideBottleneckRecommendTooltip();
    return;
  }
  tip.textContent = label;
  const layout = () => {
    const rect = btn.getBoundingClientRect();
    const gap = 6;
    tip.style.left = `${rect.left + rect.width / 2}px`;
    tip.style.top = `${rect.top - gap}px`;
    tip.style.transform = "translate(-50%, -100%)";
  };
  tip.setAttribute("aria-hidden", "false");
  bottleneckRecommendTooltipTarget = btn;
  revealCafeTooltip(tip, layout);
}
function initBottleneckRecommendHelp() {
  if (window.__bottleneckRecommendHelpBound) return;
  const helpBtn = document.getElementById("bottleneck-recommend-help");
  if (!helpBtn) return;
  window.__bottleneckRecommendHelpBound = true;
  let tip = document.getElementById("bottleneck-recommend-tooltip");
  if (!tip) {
    tip = document.createElement("div");
    tip.id = "bottleneck-recommend-tooltip";
    tip.className = "cafe-ui-tooltip bottleneck-recommend-tooltip tooltip-closed hidden";
    tip.setAttribute("role", "tooltip");
    tip.setAttribute("aria-hidden", "true");
    document.body.appendChild(tip);
  }
  const show = () => {
    if (helpBtn.hidden) return;
    const text = helpBtn.getAttribute("data-tip") || "";
    if (!text.trim()) return;
    positionBottleneckRecommendTooltip(helpBtn, text);
  };
  helpBtn.addEventListener("mouseenter", show);
  helpBtn.addEventListener("mouseleave", hideBottleneckRecommendTooltip);
  helpBtn.addEventListener("focus", show);
  helpBtn.addEventListener("blur", hideBottleneckRecommendTooltip);
  window.addEventListener("resize", () => {
    if (bottleneckRecommendTooltipTarget !== helpBtn) return;
    const text = helpBtn.getAttribute("data-tip") || "";
    if (!text.trim()) return;
    positionBottleneckRecommendTooltip(helpBtn, text);
  });
  window.addEventListener(
    "scroll",
    () => {
      if (bottleneckRecommendTooltipTarget !== helpBtn) return;
      const text = helpBtn.getAttribute("data-tip") || "";
      if (!text.trim()) return;
      positionBottleneckRecommendTooltip(helpBtn, text);
    },
    true
  );
}
function updateBottleneckRecommendation(cpu, gpu, bottleneckResult) {
  const kindEl = document.getElementById("bottleneck-recommend-kind");
  const nameEl = document.getElementById("bottleneck-recommend-name");
  const detailEl = document.getElementById("bottleneck-recommend-detail");
  const helpBtn = document.getElementById("bottleneck-recommend-help");
    if (!kindEl || !nameEl || !detailEl) return;
    if (!cpu || !gpu) {
    kindEl.textContent = BOTTLENECK_RECOMMEND_PLACEHOLDER.kind;
    nameEl.textContent = BOTTLENECK_RECOMMEND_PLACEHOLDER.name;
    detailEl.textContent = BOTTLENECK_RECOMMEND_PLACEHOLDER.detail;
    if (helpBtn) {
      helpBtn.hidden = true;
      helpBtn.removeAttribute("data-tip");
    }
    hideBottleneckRecommendTooltip();
        return;
    }
    const rec = getBottleneckPairingRecommendation(cpu, gpu, bottleneckResult);
    kindEl.textContent = rec.kind;
    nameEl.textContent = rec.name;
    detailEl.textContent = rec.detail;
  if (helpBtn) {
    helpBtn.hidden = false;
    helpBtn.setAttribute("data-tip", rec.detail);
    helpBtn.setAttribute("aria-label", "Pairing details");
  }
}
function shouldUseGliderWrapAnimation(prevIndex, activeIndex, count) {
  if (prevIndex === activeIndex || count < 2) return false;
  const direct = Math.abs(activeIndex - prevIndex);
  const wrap = count - direct;
  return wrap < direct;
}
function glideSelectorAnimToken(root) {
  if (!root) return 0;
  return parseInt(root.dataset.glideAnimToken || "0", 10) || 0;
}
function nextGlideSelectorAnimToken(root) {
  const token = glideSelectorAnimToken(root) + 1;
  if (root) root.dataset.glideAnimToken = String(token);
  return token;
}
function readCssLengthPx(raw, contextEl) {
  const str = String(raw || "").trim();
  if (!str) return 0;
  if (str.endsWith("px")) return parseFloat(str) || 0;
  if (str.endsWith("rem")) {
    const basis =
      parseFloat(getComputedStyle(contextEl || document.documentElement).fontSize) ||
      parseFloat(getComputedStyle(document.documentElement).fontSize) ||
      16;
    return (parseFloat(str) || 0) * basis;
  }
  return parseFloat(str) || 0;
}
function getGlideGapPx(track) {
  const raw = getComputedStyle(track).columnGap || getComputedStyle(track).gap || "0";
  return readCssLengthPx(raw, track);
}
const VERTICAL_TAB_GLIDER_EXIT_SLACK_PX = 4;
function getSettingsTabGliderViewport(row, glider) {
  if (!row) return null;
  let viewport = row.querySelector(":scope > .settings-tab-glider-viewport");
  if (!viewport && glider?.parentElement === row) {
    viewport = document.createElement("div");
    viewport.className = "settings-tab-glider-viewport";
    viewport.setAttribute("aria-hidden", "true");
    row.insertBefore(viewport, glider);
    viewport.appendChild(glider);
  }
  return viewport;
}
function getVerticalTabGliderY(viewport, btn) {
  if (!viewport || !btn) return btn?.offsetTop ?? 0;
  const vRect = viewport.getBoundingClientRect();
  const bRect = btn.getBoundingClientRect();
  return Math.round(bRect.top - vRect.top);
}
function verticalTabGliderSlideBounds(viewport, glideHeight) {
  const h = Math.max(0, glideHeight || 0);
  const trackH = Math.max(0, viewport?.clientHeight ?? 0);
  const slack = VERTICAL_TAB_GLIDER_EXIT_SLACK_PX;
  return {
    topExit: -(h + slack),
    bottomExit: trackH + slack
  };
}
function getGlideThumbStepPx(track) {
  const thumb = track.querySelector(".glide-selector-thumb");
  const options = track.querySelectorAll(".glide-selector-option");
    if (options.length >= 2) {
        const delta = options[1].offsetLeft - options[0].offsetLeft;
        if (delta > 0) return delta;
    }
    if (!thumb) return 0;
    return thumb.offsetWidth + getGlideGapPx(track);
}
function getGlideThumbXForIndex(track, index, count, step) {
    if (index < 0) return -step;
    if (index >= count) return count * step;
    return index * step;
}
function finishManualGlide(track, thumb, toIndex) {
    if (!track) return;
  track.classList.remove("glide-selector-track--manual-thumb");
    if (thumb) {
    thumb.style.transition = "";
    thumb.style.transform = "";
    }
  track.style.setProperty("--glide-index", String(toIndex));
}
function animateGlideCross(root, track, thumb, fromIndex, toIndex, count) {
  const token = nextGlideSelectorAnimToken(root);
    const step = getGlideThumbStepPx(track);
    if (!step) {
    track.style.setProperty("--glide-index", String(toIndex));
        return;
    }
    const transition = `transform ${MOTION_MS}ms ${MOTION_EASE}`;
    const fromX = getGlideThumbXForIndex(track, fromIndex, count, step);
    const toX = getGlideThumbXForIndex(track, toIndex, count, step);
    const goingForward = toIndex > fromIndex;
  const exitX = goingForward ? getGlideThumbXForIndex(track, -1, count, step) : getGlideThumbXForIndex(track, count, count, step);
  const enterX = goingForward ? getGlideThumbXForIndex(track, count, count, step) : getGlideThumbXForIndex(track, -1, count, step);
  const settleGlide = () => {
    if (glideSelectorAnimToken(root) !== token) return;
    finishManualGlide(track, thumb, toIndex);
  };
  const fallbackMs = motionTimeoutMs(MOTION_MS * 3 + 80);
  const fallbackTimer = setTimeout(settleGlide, fallbackMs);
  track.classList.add("glide-selector-track--manual-thumb");
  thumb.style.transition = "none";
    thumb.style.transform = `translateX(${fromX}px)`;
    void thumb.offsetHeight;
    thumb.style.transition = transition;
    thumb.style.transform = `translateX(${exitX}px)`;
    const onExitEnd = (e) => {
    if (e.propertyName !== "transform") return;
    if (token !== glideSelectorAnimToken(root)) return;
    thumb.removeEventListener("transitionend", onExitEnd);
    thumb.style.transition = "none";
        thumb.style.transform = `translateX(${enterX}px)`;
        void thumb.offsetHeight;
        requestAnimationFrame(() => {
      if (token !== glideSelectorAnimToken(root)) return;
            thumb.style.transition = transition;
            thumb.style.transform = `translateX(${toX}px)`;
            const onEnterEnd = (e2) => {
        if (e2.propertyName !== "transform") return;
        if (token !== glideSelectorAnimToken(root)) return;
        thumb.removeEventListener("transitionend", onEnterEnd);
        clearTimeout(fallbackTimer);
                finishManualGlide(track, thumb, toIndex);
            };
      thumb.addEventListener("transitionend", onEnterEnd);
        });
    };
  thumb.addEventListener("transitionend", onExitEnd);
}
function getGlideValueKey(root) {
  return root?.dataset?.glideValueKey || "resolution";
}
function glideOptionDataAttrName(key) {
  return String(key).replace(/([A-Z])/g, "-$1").toLowerCase();
}
function getGlideOptionValue(btn, key) {
  if (!btn || !key) return "";
    const fromDataset = btn.dataset[key];
  if (fromDataset != null && fromDataset !== "") return fromDataset;
  return btn.getAttribute(`data-${glideOptionDataAttrName(key)}`) ?? "";
}
function applyGlideSelection(root, activeIndex, options) {
    const valueKey = getGlideValueKey(root);
    options.forEach((btn, index) => {
        const selected = index === activeIndex;
    btn.classList.toggle("is-selected", selected);
    btn.setAttribute("aria-checked", selected ? "true" : "false");
    });
    const active = options[activeIndex];
    if (active) {
        root.dataset.value = getGlideOptionValue(active, valueKey) || root.dataset.value;
    }
    root.dataset.glideIndex = String(activeIndex);
}
function syncGlideSelector(root, { fromIndex, instant = false } = {}) {
    if (!root) return;
  const track = root.querySelector(".glide-selector-track");
  const thumb = track?.querySelector(".glide-selector-thumb");
  const options = [...root.querySelectorAll(".glide-selector-option")];
    if (!track || !options.length) return;
    const valueKey = getGlideValueKey(root);
    const activeValue = root.dataset.value || getGlideOptionValue(options[0], valueKey);
    let activeIndex = options.findIndex((btn) => getGlideOptionValue(btn, valueKey) === activeValue);
    if (activeIndex < 0) activeIndex = 0;
  track.style.setProperty("--glide-count", String(options.length));
    const prevIndex = fromIndex ?? parseInt(root.dataset.glideIndex ?? String(activeIndex), 10);
    applyGlideSelection(root, activeIndex, options);
  if (instant || isReducedMotionEnabled()) {
    nextGlideSelectorAnimToken(root);
    finishManualGlide(track, thumb, activeIndex);
        return;
    }
  if (shouldUseGliderWrapAnimation(prevIndex, activeIndex, options.length) && thumb) {
    animateGlideCross(root, track, thumb, prevIndex, activeIndex, options.length);
    return;
  }
  if (prevIndex !== activeIndex) nextGlideSelectorAnimToken(root);
    finishManualGlide(track, thumb, activeIndex);
}
function unbindGlideSelectorRoot(root) {
  if (!root) return;
  root._glideClickAbort?.abort();
  root._glideClickAbort = null;
  delete root.dataset.glideBound;
}
function initGlideSelectorRoot(root, { onChange, valueKey = "resolution" } = {}) {
  if (!root) return;
  if (root.dataset.glideBound === "1") return;
  root._glideClickAbort?.abort();
  const clickAbort = new AbortController();
  root._glideClickAbort = clickAbort;
  root.dataset.glideBound = "1";
    root.dataset.glideValueKey = valueKey;
    syncGlideSelector(root);
  root.querySelectorAll(".glide-selector-option").forEach((btn) => {
    btn.addEventListener(
      "click",
      () => {
        if (btn.disabled) return;
        const nextValue = getGlideOptionValue(btn, valueKey) || "";
        if (nextValue === (root.dataset.value || "")) return;
        const prevIndex = parseInt(root.dataset.glideIndex ?? "0", 10);
        root.dataset.value = nextValue;
        syncGlideSelector(root, { fromIndex: prevIndex });
        if (onChange) onChange();
      },
      { signal: clickAbort.signal }
    );
    });
}
function initBottleneckResolutionGlide() {
  const root = document.getElementById("bottleneck-resolution-glide");
    if (!root) return;
  if (!root.dataset.value) root.dataset.value = "1080p";
    initGlideSelectorRoot(root, {
    valueKey: "resolution",
    onChange: updateBottleneckChart
  });
}
const LINEUPS_DEFAULT_GAME = "siege";
const LINEUPS_GAMES_CATALOG = [
  { id: "apex", name: "Apex Legends" },
  { id: "cs2", name: "Counter-Strike 2" },
  { id: "deadlock", name: "Deadlock" },
  { id: "destiny-2", name: "Destiny 2" },
  { id: "dota-2", name: "Dota 2" },
  { id: "helldivers-2", name: "Helldivers 2" },
  { id: "hunt", name: "Hunt: Showdown 1896" },
  { id: "marvel-rivals", name: "Marvel Rivals" },
  { id: "paladins", name: "Paladins" },
  { id: "pubg", name: "PUBG: BATTLEGROUNDS" },
  { id: "rust", name: "Rust" },
  { id: "siege", name: "Rainbow Six Siege" },
  { id: "splitgate", name: "SPLITGATE: Arena Reloaded" },
  { id: "tf2", name: "Team Fortress 2" },
  { id: "the-finals", name: "THE FINALS" },
  { id: "warframe", name: "Warframe" }
];
const LINEUPS_GAMES_BY_ID = new Map(LINEUPS_GAMES_CATALOG.map((game) => [game.id, game]));
const LINEUPS_FILTER_ALL_VALUE = "all";
const LINEUPS_DEFAULT_CLIP_TYPE = "lineups";
const LINEUPS_CLIP_TYPES = [
  { id: "lineups", name: "Lineups" },
  { id: "setups", name: "Setups" },
  { id: "tips", name: "Tips" }
];
const LINEUPS_CLIP_TYPE_IDS = new Set(LINEUPS_CLIP_TYPES.map((part) => part.id));
const LINEUPS_DIFFICULTY_MIN = 1;
const LINEUPS_DIFFICULTY_MAX = 5;
const LINEUPS_DIFFICULTY_LEGACY = { easy: 2, medium: 3, hard: 4 };
const LINEUPS_SIEGE_MAPS = [
  "Bank",
  "Bartlett University",
  "Border",
  "Calypso Casino",
  "Chalet",
  "Close Quarter",
  "Clubhouse",
  "Coastline",
  "Consulate",
  "District",
  "Emerald Plains",
  "Favela",
  "Fort Truth",
  "Fortress",
  "Hereford Base",
  "House",
  "Kafe Dostoyevsky",
  "Kanal",
  "Lair",
  "Neighborhood",
  "Nighthaven Labs",
  "Oregon",
  "Outback",
  "Presidential Plane",
  "Skyscraper",
  "Stadium Alpha",
  "Stadium Bravo",
  "Theme Park",
  "Tower",
  "Villa",
  "Yacht"
];
const LINEUPS_SIEGE_CLIPS = [
  {
    title: "Oregon Spawn Peek (Defense)",
    src: "videos/siege/oregon-garage-spawnpeek-1.mp4",
    type: "tips",
            difficulty: 1,
            requirements: {
      map: "Oregon",
      spot: "Garage window",
      needed: "Bionic arm, shotgun or impacts"
    }
  }
];
const LINEUPS_VIDEO_LIBRARY = Object.fromEntries(
  LINEUPS_GAMES_CATALOG.map(({ id }) => [id, id === LINEUPS_DEFAULT_GAME ? [...LINEUPS_SIEGE_CLIPS] : []])
);
function normalizeLineupsGameKey(gameKey) {
  const raw = String(gameKey ?? "").trim();
  if (!raw) return "";
  return LINEUPS_GAMES_BY_ID.has(raw) ? raw : "";
}
function getLineupsSelectedGameKey() {
  const pick = document.getElementById("lineups-game-pick");
  return normalizeLineupsGameKey(pick?.dataset.value ?? "");
}
function buildLineupsGamePicklistParts() {
  return [...LINEUPS_GAMES_CATALOG]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(({ id, name }) => ({ id, name }));
}
const LINEUPS_REQUIREMENT_ROWS = [
  { key: "map", label: "Map", icon: "fa-map" },
  { key: "spot", label: "Spot", icon: "fa-location-crosshairs" },
  { key: "needed", label: "Required", icon: "fa-toolbox" }
];
const DEFAULT_LINEUPS_REQUIREMENTS = {
  map: "Same as in the clip title",
  spot: "Follow the video for positioning",
  needed: "Standard ranked loadout"
};
let lineupsPendingClip = null;
function escapeHtmlAttr(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}
function escapeHtmlText(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function formatLineupsMediaTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const whole = Math.floor(seconds);
    const s = whole % 60;
    const m = Math.floor(whole / 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
let lineupsVideoModalCloseTimer = null;
let lineupsPlayerProgressDragging = false;
let lineupsPlayerWasPlayingBeforeScrub = false;
let lineupsScrubPendingTime = null;
let lineupsScrubVideoSeeking = false;
let lineupsVolumeDragging = false;
let lineupsProgressRafId = 0;
let lineupsSpeedMenuOpen = false;
let lineupsSpeedMenuOutsideListener = null;
const LINEUPS_PROGRESS_MIN_MAX = 1e4;
const LINEUPS_PROGRESS_STEPS_PER_SECOND = 120;
const LINEUPS_DEFAULT_PLAYBACK_SPEED = 2;
function computeLineupsProgressMaxForDuration(durationSec) {
    if (!Number.isFinite(durationSec) || durationSec <= 0) return LINEUPS_PROGRESS_MIN_MAX;
    return Math.max(LINEUPS_PROGRESS_MIN_MAX, Math.ceil(durationSec * LINEUPS_PROGRESS_STEPS_PER_SECOND));
}
function applyLineupsProgressRangeForDuration(durationSec) {
  const progress = document.getElementById("lineups-player-progress");
    if (!progress) return;
    const max = computeLineupsProgressMaxForDuration(durationSec);
    const maxStr = String(max);
    if (progress.max !== maxStr) progress.max = maxStr;
}
function getLineupsProgressMax() {
  const progress = document.getElementById("lineups-player-progress");
    const max = Number(progress?.max);
    return Number.isFinite(max) && max > 0 ? max : LINEUPS_PROGRESS_MIN_MAX;
}
function lineupsProgressRatioFromValue(value) {
    return Number(value) / getLineupsProgressMax();
}
function lineupsProgressRatioFromProgressElement(progress) {
    const min = Number(progress.min);
    const max = Number(progress.max);
    const val = Number(progress.value);
    const span = max - min;
    return span > 0 ? Math.min(1, Math.max(0, (val - min) / span)) : 0;
}
function syncLineupsProgressTrackFill(progress, { force = false } = {}) {
    if (!progress) return;
  const wrap = progress.closest(".lineups-player-progress-wrap");
    if (!wrap) return;
    const ratio = lineupsProgressRatioFromProgressElement(progress);
    const prev = Number(wrap.dataset.progressRatio);
    if (!force && Number.isFinite(prev) && Math.abs(prev - ratio) < 1e-6) return;
    wrap.dataset.progressRatio = String(ratio);
  wrap.style.setProperty("--lineups-progress-ratio", String(ratio));
}
function syncLineupsProgressThumbVisuals(progress, options) {
    syncLineupsProgressTrackFill(progress, options);
    if (lineupsPlayerProgressDragging) {
        positionLineupsScrubPreview(progress);
    }
}
function setLineupsProgressValue(progress, value) {
    if (!progress) return;
    const numNext = Number(value);
    const numCur = Number(progress.value);
    if (!Number.isFinite(numNext)) return;
    if (!Number.isFinite(numCur) || Math.abs(numCur - numNext) > 1e-7) {
        progress.value = String(numNext);
    }
    syncLineupsProgressTrackFill(progress);
    if (lineupsPlayerProgressDragging) {
        positionLineupsScrubPreview(progress);
    }
}
function syncLineupsProgressFromVideo() {
    const video = getLineupsModalVideo();
  const progress = document.getElementById("lineups-player-progress");
    if (!video || !progress || lineupsPlayerProgressDragging) return;
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    applyLineupsProgressRangeForDuration(duration);
    const max = getLineupsProgressMax();
    if (video.ended) {
        setLineupsProgressValue(progress, max);
        return;
    }
  setLineupsProgressValue(progress, video.currentTime / duration * max);
}
function initLineupsProgressLayoutSync() {
  const progress = document.getElementById("lineups-player-progress");
  const wrap = progress?.closest(".lineups-player-progress-wrap");
  if (!wrap || wrap.dataset.layoutBound === "1") return;
  wrap.dataset.layoutBound = "1";
    let layoutSyncRaf = 0;
    const sync = () => {
        invalidateLineupsRangeThumbSizeCache();
        if (progress) syncLineupsProgressThumbVisuals(progress, { force: true });
    };
    const scheduleSync = () => {
        if (layoutSyncRaf) return;
        layoutSyncRaf = requestAnimationFrame(() => {
            layoutSyncRaf = 0;
            sync();
        });
    };
  if (typeof ResizeObserver !== "undefined") {
        let lastWidth = 0;
        const observer = new ResizeObserver(() => {
            const width = wrap.getBoundingClientRect().width;
            if (Math.abs(width - lastWidth) < 0.5) return;
            lastWidth = width;
            scheduleSync();
        });
        observer.observe(wrap);
        lastWidth = wrap.getBoundingClientRect().width;
    }
  window.addEventListener("resize", scheduleSync);
}
function stopLineupsProgressSmoothTick() {
    if (!lineupsProgressRafId) return;
    cancelAnimationFrame(lineupsProgressRafId);
    lineupsProgressRafId = 0;
}
function tickLineupsProgressSmooth() {
    lineupsProgressRafId = 0;
    syncLineupsProgressFromVideo();
    const video = getLineupsModalVideo();
    if (video && !video.paused && !video.ended && !lineupsPlayerProgressDragging) {
        lineupsProgressRafId = requestAnimationFrame(tickLineupsProgressSmooth);
    }
}
function startLineupsProgressSmoothTick() {
    if (lineupsProgressRafId) return;
    lineupsProgressRafId = requestAnimationFrame(tickLineupsProgressSmooth);
}
function syncLineupsPlayerPlaybackClass() {
  const player = document.getElementById("lineups-player");
    const video = getLineupsModalVideo();
    if (!player || !video) return;
  player.classList.toggle("lineups-player--playing", Boolean(video.src) && !video.paused && !video.ended);
}
function getLineupsModalVideo() {
  return document.getElementById("lineups-modal-video");
}
function getLineupsScrubVideo() {
  return document.getElementById("lineups-modal-video-scrub");
}
function syncLineupsScrubVideoSource(src) {
    const scrubVideo = getLineupsScrubVideo();
    if (!scrubVideo) return;
    if (src) {
        scrubVideo.src = src;
        scrubVideo.load();
    } else {
        scrubVideo.pause();
    scrubVideo.removeAttribute("src");
        scrubVideo.load();
    }
}
let lineupsRangeThumbSizePxCache = null;
function invalidateLineupsRangeThumbSizeCache() {
    lineupsRangeThumbSizePxCache = null;
}
function getLineupsRangeThumbSizePx(input) {
    if (lineupsRangeThumbSizePxCache !== null) return lineupsRangeThumbSizePxCache;
    if (!input) return 10;
  const size = getComputedStyle(input).getPropertyValue("--lineups-range-thumb-size").trim();
    if (!size) return 10;
  const probe = document.createElement("span");
    probe.style.cssText = `position:absolute;visibility:hidden;width:${size};`;
    document.body.appendChild(probe);
    const px = probe.offsetWidth;
    probe.remove();
    lineupsRangeThumbSizePxCache = px || 10;
    return lineupsRangeThumbSizePxCache;
}
function getLineupsProgressTrackMetrics(input) {
    const width = input.getBoundingClientRect().width;
    const thumb = getLineupsRangeThumbSizePx(input);
    const travel = Math.max(0, width - thumb);
    return { width, thumb, travel };
}
function lineupsProgressRatioFromPointer(input, clientX) {
    const rect = input.getBoundingClientRect();
    const { thumb, travel } = getLineupsProgressTrackMetrics(input);
    if (travel <= 0) return 0;
    const x = clientX - rect.left - thumb / 2;
    return Math.min(1, Math.max(0, x / travel));
}
function getLineupsRangeThumbCenterX(input) {
    const { thumb, travel } = getLineupsProgressTrackMetrics(input);
    const min = Number(input.min);
    const max = Number(input.max);
    const val = Number(input.value);
    const span = max - min;
    const ratio = span > 0 ? (val - min) / span : 0;
    const clamped = Math.min(1, Math.max(0, ratio));
    return clamped * travel + thumb / 2;
}
function positionLineupsScrubPreview(progress) {
  const preview = document.getElementById("lineups-player-scrub-preview");
    if (!preview || !progress) return;
    preview.style.left = `${getLineupsRangeThumbCenterX(progress)}px`;
}
function drawLineupsScrubPreviewFrame(sourceVideo) {
  const canvas = document.getElementById("lineups-player-scrub-canvas");
    if (!canvas || !sourceVideo) return;
    const w = sourceVideo.videoWidth;
    const h = sourceVideo.videoHeight;
    if (!w || !h) return;
  const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(sourceVideo, 0, 0, canvas.width, canvas.height);
}
function flushLineupsScrubPreview() {
    const scrubVideo = getLineupsScrubVideo();
    if (!scrubVideo || !Number.isFinite(scrubVideo.duration)) return;
    if (lineupsScrubPendingTime === null) return;
    if (lineupsScrubVideoSeeking) return;
    const target = lineupsScrubPendingTime;
    lineupsScrubPendingTime = null;
    lineupsScrubVideoSeeking = true;
    try {
        scrubVideo.currentTime = target;
    } catch {
        lineupsScrubVideoSeeking = false;
    }
}
function queueLineupsScrubPreview(time) {
    lineupsScrubPendingTime = time;
    flushLineupsScrubPreview();
}
function setLineupsScrubPreviewVisible(visible) {
  const preview = document.getElementById("lineups-player-scrub-preview");
    if (!preview) return;
    preview.hidden = !visible;
}
function setLineupsVolumeTooltipVisible(visible) {
  const tooltip = document.getElementById("lineups-player-volume-tooltip");
    if (!tooltip) return;
  if (visible) revealCafeTooltip(tooltip);
  else hideCafeTooltip(tooltip);
}
function positionLineupsVolumeTooltip(volumeInput) {
  const tooltip = document.getElementById("lineups-player-volume-tooltip");
    if (!tooltip || !volumeInput) return;
    tooltip.style.left = `${getLineupsRangeThumbCenterX(volumeInput)}px`;
}
function syncLineupsVolumeLevelUi(volumeInput) {
    if (!volumeInput) return;
  const wrap = volumeInput.closest(".lineups-player-volume-wrap");
    if (!wrap) return;
    const min = Number(volumeInput.min);
    const max = Number(volumeInput.max);
    const val = Number(volumeInput.value);
    const span = max - min;
    const ratio = span > 0 ? Math.min(1, Math.max(0, (val - min) / span)) : 0;
  wrap.style.setProperty("--lineups-volume-ratio", String(ratio));
}
function updateLineupsVolumeTooltipUi(volumeInput) {
    if (!volumeInput) return;
    const percent = Math.min(100, Math.max(0, Math.round(Number(volumeInput.value))));
  const tooltip = document.getElementById("lineups-player-volume-tooltip");
    if (tooltip) tooltip.textContent = `${percent}%`;
    syncLineupsVolumeLevelUi(volumeInput);
    positionLineupsVolumeTooltip(volumeInput);
}
function beginLineupsVolumeAdjust(volumeInput) {
    closeLineupsSpeedMenu();
    lineupsVolumeDragging = true;
    setLineupsVolumeTooltipVisible(true);
    updateLineupsVolumeTooltipUi(volumeInput);
}
function endLineupsVolumeAdjust() {
    lineupsVolumeDragging = false;
    setLineupsVolumeTooltipVisible(false);
}
function getLineupsPlaybackSpeed() {
    const video = getLineupsModalVideo();
    const rate = video?.playbackRate;
    return Number.isFinite(rate) && rate > 0 ? rate : 1;
}
function applyLineupsPlaybackSpeed(rate) {
    const video = getLineupsModalVideo();
    if (!video) return;
    const parsed = Number(rate);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    video.playbackRate = parsed;
    syncLineupsSpeedMenuUi();
}
function syncLineupsSpeedMenuUi() {
  const menu = document.getElementById("lineups-player-speed-menu");
    if (!menu) return;
    const current = getLineupsPlaybackSpeed();
  menu.querySelectorAll(".lineups-player-speed-option[data-speed]").forEach((btn) => {
        const speed = Number(btn.dataset.speed);
    const selected = Math.abs(speed - current) < 1e-3;
    btn.classList.toggle("is-selected", selected);
    btn.setAttribute("aria-checked", selected ? "true" : "false");
  });
}
function setLineupsSpeedMenuOpen(open) {
  const menu = document.getElementById("lineups-player-speed-menu");
  const settingsBtn = document.getElementById("lineups-player-settings");
    if (!menu || !settingsBtn) return;
    if (lineupsSpeedMenuOpen === open) return;
    lineupsSpeedMenuOpen = open;
    menu.hidden = !open;
  settingsBtn.setAttribute("aria-expanded", open ? "true" : "false");
  settingsBtn.classList.toggle("is-active", open);
    if (open) {
        syncLineupsSpeedMenuUi();
    lineupsSpeedMenuOutsideListener = (event2) => {
      const wrap = settingsBtn.closest(".lineups-player-settings-wrap");
      if (wrap?.contains(event2.target)) return;
            setLineupsSpeedMenuOpen(false);
        };
    document.addEventListener("pointerdown", lineupsSpeedMenuOutsideListener, true);
        return;
    }
    if (lineupsSpeedMenuOutsideListener) {
    document.removeEventListener("pointerdown", lineupsSpeedMenuOutsideListener, true);
        lineupsSpeedMenuOutsideListener = null;
    }
}
function closeLineupsSpeedMenu() {
    setLineupsSpeedMenuOpen(false);
}
function resetLineupsPlaybackSpeed() {
    applyLineupsPlaybackSpeed(LINEUPS_DEFAULT_PLAYBACK_SPEED);
}
function exitLineupsPlayerFullscreenIfActive() {
  const player = document.getElementById("lineups-player");
    if (player && document.fullscreenElement === player) {
        document.exitFullscreen?.();
    }
}
function updateLineupsScrubPreviewUi(ratio) {
    const video = getLineupsModalVideo();
  const progress = document.getElementById("lineups-player-progress");
  const scrubTimeEl = document.getElementById("lineups-player-scrub-time");
  const timeEl = document.getElementById("lineups-player-time");
    if (!video || !progress || !Number.isFinite(video.duration) || video.duration <= 0) return;
    const clamped = Math.min(1, Math.max(0, ratio));
    const previewTime = clamped * video.duration;
    if (scrubTimeEl) scrubTimeEl.textContent = formatLineupsMediaTime(previewTime);
    if (timeEl) {
        timeEl.textContent = `${formatLineupsMediaTime(previewTime)} / ${formatLineupsMediaTime(video.duration)}`;
    }
    setLineupsProgressValue(progress, clamped * getLineupsProgressMax());
    queueLineupsScrubPreview(previewTime);
}
function beginLineupsProgressScrub() {
    const video = getLineupsModalVideo();
    if (!video?.src || !Number.isFinite(video.duration)) return;
    closeLineupsSpeedMenu();
    lineupsPlayerProgressDragging = true;
    lineupsPlayerWasPlayingBeforeScrub = !video.paused && !video.ended;
    if (lineupsPlayerWasPlayingBeforeScrub) video.pause();
    setLineupsScrubPreviewVisible(true);
    syncLineupsPlayerUi();
}
function endLineupsProgressScrub(commit) {
    const video = getLineupsModalVideo();
  const progress = document.getElementById("lineups-player-progress");
    if (!lineupsPlayerProgressDragging) return;
    lineupsPlayerProgressDragging = false;
    lineupsScrubPendingTime = null;
    lineupsScrubVideoSeeking = false;
    setLineupsScrubPreviewVisible(false);
    if (video && progress && commit && Number.isFinite(video.duration)) {
        const ratio = lineupsProgressRatioFromValue(progress.value);
        const target = ratio * video.duration;
        video.currentTime = target;
    }
    syncLineupsPlayerUi();
    if (video && commit && lineupsPlayerWasPlayingBeforeScrub) {
    video.play().catch(() => {
    });
    } else if (video && commit) {
        syncLineupsProgressFromVideo();
    }
    lineupsPlayerWasPlayingBeforeScrub = false;
}
function pauseLineupsVideos() {
  document.querySelectorAll("#lineups-video-grid video").forEach((video) => {
        video.pause();
    });
    const modalVideo = getLineupsModalVideo();
    if (modalVideo) modalVideo.pause();
}
function syncLineupsPlayerTimeLabel() {
    const video = getLineupsModalVideo();
  const timeEl = document.getElementById("lineups-player-time");
    if (!video || !timeEl) return;
    const duration = video.duration;
    timeEl.textContent = `${formatLineupsMediaTime(video.currentTime)} / ${formatLineupsMediaTime(duration)}`;
}
function handleLineupsVideoTimeUpdate() {
    const video = getLineupsModalVideo();
    if (video && !video.paused && !video.ended) {
        syncLineupsPlayerTimeLabel();
        return;
    }
    syncLineupsPlayerUi();
}
function syncLineupsPlayerUi() {
    const video = getLineupsModalVideo();
  const playBtn = document.getElementById("lineups-player-play");
  const centerPlay = document.getElementById("lineups-player-center-play");
  const timeEl = document.getElementById("lineups-player-time");
  const progress = document.getElementById("lineups-player-progress");
  const volume = document.getElementById("lineups-player-volume");
    if (!video || !playBtn) return;
    syncLineupsPlayerPlaybackClass();
    const playing = !video.paused && !video.ended;
  playBtn.querySelector(".lineups-icon-play")?.classList.toggle("hidden", playing);
  playBtn.querySelector(".lineups-icon-pause")?.classList.toggle("hidden", !playing);
  playBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    if (centerPlay) {
        const showCenter = video.paused || video.ended;
        centerPlay.hidden = !showCenter;
    centerPlay.setAttribute("aria-label", playing ? "Pause video" : "Play video");
    }
    const duration = video.duration;
    const current = video.currentTime;
    if (timeEl) {
        timeEl.textContent = `${formatLineupsMediaTime(current)} / ${formatLineupsMediaTime(duration)}`;
    }
    if (progress && !lineupsPlayerProgressDragging && Number.isFinite(duration) && duration > 0) {
        if (video.paused || video.ended) {
            syncLineupsProgressFromVideo();
        }
    }
    if (volume && document.activeElement !== volume) {
        const level = video.muted || video.volume === 0 ? 0 : video.volume;
        volume.value = String(level * 100);
        syncLineupsVolumeLevelUi(volume);
    }
}
function normalizeLineupsRequirementsPayload(requirements) {
  const empty = { map: "", spot: "", needed: "" };
  if (requirements && typeof requirements === "object" && !Array.isArray(requirements)) {
        return {
      map: String(requirements.map ?? "").trim(),
      spot: String(requirements.spot ?? "").trim(),
      needed: String(requirements.needed ?? "").trim()
    };
  }
    if (Array.isArray(requirements)) {
    const mapRaw = String(requirements[0] ?? "").trim();
        return {
      map: mapRaw.replace(/^map:\s*/i, "").trim(),
      spot: String(requirements[1] ?? "").trim(),
      needed: String(requirements[2] ?? "").trim()
    };
  }
    return { ...empty };
}
function resolveLineupsRequirementsDisplay(requirements) {
    const normalized = normalizeLineupsRequirementsPayload(requirements);
    const hasAny = normalized.map || normalized.spot || normalized.needed;
    if (!hasAny) return { ...DEFAULT_LINEUPS_REQUIREMENTS };
    return {
    map: normalized.map || "\u2014",
    spot: normalized.spot || "\u2014",
    needed: normalized.needed || "\u2014"
  };
}
function parseLineupsRequirementsAttr(raw) {
    if (!raw) return normalizeLineupsRequirementsPayload(null);
    try {
        return normalizeLineupsRequirementsPayload(JSON.parse(raw));
    } catch {
        return normalizeLineupsRequirementsPayload(null);
    }
}
function renderLineupsRequirementsList(requirements) {
  const listEl = document.getElementById("lineups-requirements-list");
    if (!listEl) return;
    const data = resolveLineupsRequirementsDisplay(requirements);
  listEl.innerHTML = LINEUPS_REQUIREMENT_ROWS.map(({ key, label, icon }) => `<li class="lineups-requirements-item">
            <span class="lineups-requirements-key">
                <i class="fa-solid ${icon} lineups-requirements-key-icon" aria-hidden="true"></i>
                ${label}
            </span>
            <span class="lineups-requirements-value">${escapeHtmlAttr(data[key] || "\u2014")}</span>
        </li>`).join("");
}
function setLineupsModalStep(step) {
  const requirementsEl = document.getElementById("lineups-video-requirements");
  const playerEl = document.getElementById("lineups-player");
  const backBtn = document.getElementById("lineups-video-modal-back");
  const showRequirements = step === "requirements";
  if (requirementsEl) requirementsEl.classList.toggle("hidden", !showRequirements);
  if (playerEl) playerEl.classList.toggle("hidden", showRequirements);
    if (backBtn) {
        backBtn.hidden = showRequirements;
    backBtn.classList.toggle("hidden", showRequirements);
    }
}
function returnToLineupsRequirements() {
    if (!lineupsPendingClip) return;
    exitLineupsPlayerFullscreenIfActive();
    closeLineupsSpeedMenu();
    endLineupsProgressScrub(false);
    endLineupsVolumeAdjust();
    const video = getLineupsModalVideo();
    if (video) {
        video.pause();
    video.removeAttribute("src");
        video.load();
    }
  syncLineupsScrubVideoSource("");
    resetLineupsPlaybackSpeed();
  setLineupsModalStep("requirements");
  document.getElementById("lineups-watch-video-btn")?.focus();
}
function resetLineupsModalContent() {
    lineupsPendingClip = null;
  setLineupsModalStep("requirements");
    renderLineupsRequirementsList([]);
  const listEl = document.getElementById("lineups-requirements-list");
  if (listEl) listEl.innerHTML = "";
}
function startLineupsVideoWatch() {
    const clip = lineupsPendingClip;
    const video = getLineupsModalVideo();
    if (!clip?.src || !video) return;
    pauseLineupsVideos();
  setLineupsModalStep("player");
    video.src = clip.src;
    syncLineupsScrubVideoSource(clip.src);
    video.muted = false;
    video.volume = 1;
    video.playbackRate = LINEUPS_DEFAULT_PLAYBACK_SPEED;
    video.currentTime = 0;
  const volume = document.getElementById("lineups-player-volume");
  if (volume) volume.value = "100";
    closeLineupsSpeedMenu();
    syncLineupsSpeedMenuUi();
    syncLineupsPlayerUi();
    video.play().catch(() => {
        syncLineupsPlayerUi();
    });
}
function setLineupsVideoModalOpen(open) {
  const modal = document.getElementById("lineups-video-modal");
  const closeBtn = document.getElementById("lineups-video-modal-close");
    if (!modal) return;
    clearTimeout(lineupsVideoModalCloseTimer);
    lineupsVideoModalCloseTimer = null;
    if (open) {
        portalAppModalToBody(modal);
    modal.classList.remove("hidden");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("lineups-video-modal-open");
        if (!isReducedMotionEnabled()) void modal.offsetHeight;
    modal.classList.add("is-open");
        closeBtn?.focus();
        return;
    }
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("lineups-video-modal-open");
    exitLineupsPlayerFullscreenIfActive();
    closeLineupsSpeedMenu();
    stopLineupsProgressSmoothTick();
    endLineupsProgressScrub(false);
    endLineupsVolumeAdjust();
  document.getElementById("lineups-player")?.classList.remove("lineups-player--playing");
    const video = getLineupsModalVideo();
    if (video) {
        video.pause();
    video.removeAttribute("src");
        video.load();
    }
  syncLineupsScrubVideoSource("");
    resetLineupsPlaybackSpeed();
    const closeDelay = isReducedMotionEnabled() ? 0 : MOTION_MS;
    lineupsVideoModalCloseTimer = setTimeout(() => {
    modal.classList.add("hidden");
        resetLineupsModalContent();
        lineupsVideoModalCloseTimer = null;
    }, closeDelay);
}
function openLineupsVideoModal({ title, src, requirements }) {
    const video = getLineupsModalVideo();
  const titleEl = document.getElementById("lineups-video-modal-title");
  const watchBtn = document.getElementById("lineups-watch-video-btn");
    if (!src) return;
    pauseLineupsVideos();
    closeLineupsSpeedMenu();
    endLineupsProgressScrub(false);
    endLineupsVolumeAdjust();
    if (video) {
        video.pause();
    video.removeAttribute("src");
        video.load();
    }
  syncLineupsScrubVideoSource("");
  const reqPayload = typeof requirements === "string" ? parseLineupsRequirementsAttr(requirements) : normalizeLineupsRequirementsPayload(requirements);
    lineupsPendingClip = {
    title: title || "Lineup",
        src,
    requirements: reqPayload
    };
  if (titleEl) titleEl.innerHTML = formatLineupsClipTitleHtml(lineupsPendingClip.title, "");
    renderLineupsRequirementsList(lineupsPendingClip.requirements);
  setLineupsModalStep("requirements");
    setLineupsVideoModalOpen(true);
    watchBtn?.focus();
}
function closeLineupsVideoModal() {
    setLineupsVideoModalOpen(false);
}
function initLineupsVideoModal() {
  const modal = document.getElementById("lineups-video-modal");
  if (!modal || modal.dataset.bound === "1") return;
  modal.dataset.bound = "1";
  const backdrop = document.getElementById("lineups-video-modal-backdrop");
  const closeBtn = document.getElementById("lineups-video-modal-close");
    const video = getLineupsModalVideo();
  const playBtn = document.getElementById("lineups-player-play");
  const centerPlay = document.getElementById("lineups-player-center-play");
  const progress = document.getElementById("lineups-player-progress");
  const volume = document.getElementById("lineups-player-volume");
  const fullscreenBtn = document.getElementById("lineups-player-fullscreen");
  const settingsBtn = document.getElementById("lineups-player-settings");
  const speedMenu = document.getElementById("lineups-player-speed-menu");
  backdrop?.addEventListener("click", closeLineupsVideoModal);
  closeBtn?.addEventListener("click", closeLineupsVideoModal);
  document.getElementById("lineups-watch-video-btn")?.addEventListener("click", startLineupsVideoWatch);
  document.getElementById("lineups-video-modal-back")?.addEventListener("click", returnToLineupsRequirements);
    const togglePlay = () => {
        if (!video?.src) return;
        if (video.paused || video.ended) {
      video.play().catch(() => {
      });
        } else {
            video.pause();
        }
        syncLineupsPlayerUi();
    };
  playBtn?.addEventListener("click", togglePlay);
  centerPlay?.addEventListener("click", togglePlay);
  video?.addEventListener("click", togglePlay);
  video?.addEventListener("play", () => {
        syncLineupsPlayerUi();
        startLineupsProgressSmoothTick();
    });
  video?.addEventListener("pause", () => {
        stopLineupsProgressSmoothTick();
        syncLineupsPlayerUi();
    });
  video?.addEventListener("timeupdate", handleLineupsVideoTimeUpdate);
  video?.addEventListener("loadedmetadata", syncLineupsPlayerUi);
  video?.addEventListener("volumechange", syncLineupsPlayerUi);
  video?.addEventListener("ended", () => {
        stopLineupsProgressSmoothTick();
        if (progress) {
            setLineupsProgressValue(progress, getLineupsProgressMax());
        }
        syncLineupsPlayerUi();
    });
    const scrubVideo = getLineupsScrubVideo();
  scrubVideo?.addEventListener("seeked", () => {
        lineupsScrubVideoSeeking = false;
        drawLineupsScrubPreviewFrame(scrubVideo);
        flushLineupsScrubPreview();
    });
  scrubVideo?.addEventListener("loadeddata", () => {
        if (lineupsPlayerProgressDragging) flushLineupsScrubPreview();
    });
  progress?.addEventListener("pointerdown", (event2) => {
        beginLineupsProgressScrub();
        try {
      progress.setPointerCapture(event2.pointerId);
    } catch {
    }
    updateLineupsScrubPreviewUi(lineupsProgressRatioFromPointer(progress, event2.clientX));
  });
  progress?.addEventListener("pointermove", (event2) => {
        if (!lineupsPlayerProgressDragging) return;
    updateLineupsScrubPreviewUi(lineupsProgressRatioFromPointer(progress, event2.clientX));
    });
  progress?.addEventListener("input", () => {
        if (!lineupsPlayerProgressDragging) return;
        updateLineupsScrubPreviewUi(lineupsProgressRatioFromValue(progress.value));
    });
  progress?.addEventListener("pointerup", (event2) => {
    if (progress.hasPointerCapture?.(event2.pointerId)) {
            try {
        progress.releasePointerCapture(event2.pointerId);
      } catch {
      }
        }
        endLineupsProgressScrub(true);
    });
  progress?.addEventListener("pointercancel", (event2) => {
    if (progress.hasPointerCapture?.(event2.pointerId)) {
            try {
        progress.releasePointerCapture(event2.pointerId);
      } catch {
      }
        }
        endLineupsProgressScrub(true);
    });
  volume?.addEventListener("pointerdown", (event2) => {
        beginLineupsVolumeAdjust(volume);
        try {
      volume.setPointerCapture(event2.pointerId);
    } catch {
    }
        updateLineupsVolumeTooltipUi(volume);
        requestAnimationFrame(() => updateLineupsVolumeTooltipUi(volume));
    });
  volume?.addEventListener("input", () => {
        syncLineupsVolumeLevelUi(volume);
        if (lineupsVolumeDragging) updateLineupsVolumeTooltipUi(volume);
        if (!video) return;
        const level = Number(volume.value) / 100;
        video.volume = level;
        video.muted = level === 0;
        syncLineupsPlayerUi();
    });
  volume?.addEventListener("pointerup", (event2) => {
    if (volume.hasPointerCapture?.(event2.pointerId)) {
            try {
        volume.releasePointerCapture(event2.pointerId);
      } catch {
      }
        }
        endLineupsVolumeAdjust();
    });
  volume?.addEventListener("pointercancel", (event2) => {
    if (volume.hasPointerCapture?.(event2.pointerId)) {
            try {
        volume.releasePointerCapture(event2.pointerId);
      } catch {
      }
        }
        endLineupsVolumeAdjust();
    });
  settingsBtn?.addEventListener("click", (event2) => {
    event2.stopPropagation();
        setLineupsSpeedMenuOpen(!lineupsSpeedMenuOpen);
    });
  speedMenu?.addEventListener("click", (event2) => {
    const option = event2.target.closest(".lineups-player-speed-option[data-speed]");
        if (!option) return;
        applyLineupsPlaybackSpeed(option.dataset.speed);
        setLineupsSpeedMenuOpen(false);
    });
  const player = document.getElementById("lineups-player");
  fullscreenBtn?.addEventListener("click", () => {
        closeLineupsSpeedMenu();
        if (!player) return;
        if (document.fullscreenElement === player) {
            document.exitFullscreen?.();
            return;
        }
        if (document.fullscreenElement) return;
    player.requestFullscreen?.().catch(() => {
    });
  });
  document.addEventListener("fullscreenchange", () => {
    const icon = fullscreenBtn?.querySelector("i");
    const playerFs = document.fullscreenElement?.id === "lineups-player";
        if (icon) {
      icon.classList.toggle("fa-expand", !playerFs);
      icon.classList.toggle("fa-compress", playerFs);
        }
        invalidateLineupsRangeThumbSizeCache();
        if (progress) {
            requestAnimationFrame(() => {
                syncLineupsProgressThumbVisuals(progress, { force: true });
            });
        }
    });
    initLineupsProgressLayoutSync();
    syncLineupsVolumeLevelUi(volume);
}
function initLineupsVideoGridDelegation() {
  const grid = document.getElementById("lineups-video-grid");
  if (!grid || grid.dataset.videoBound === "1") return;
  grid.dataset.videoBound = "1";
  grid.addEventListener("click", (event2) => {
    const opener = event2.target.closest(".lineups-video-open");
        if (!opener) return;
    const src = opener.dataset.src || "";
    const title = opener.dataset.title || "Lineup";
        if (!src) return;
        openLineupsVideoModal({
            title,
            src,
      requirements: opener.getAttribute("data-requirements") || "{}"
        });
    });
}
function getLineupsClipsForGame(gameKey) {
  const key = normalizeLineupsGameKey(gameKey);
  if (!key) return [];
    return LINEUPS_VIDEO_LIBRARY[key] || [];
}
function getLineupsClipMap(clip) {
    const req = clip?.requirements;
  if (req && typeof req === "object" && !Array.isArray(req)) {
    return String(req.map ?? "").trim();
    }
  return String(clip?.map ?? "").trim();
}
function getLineupsClipSpot(clip) {
    return normalizeLineupsRequirementsPayload(clip?.requirements).spot;
}
function getLineupsClipType(clip) {
  const haystack = `${clip?.title ?? ""} ${clip?.src ?? ""}`.toLowerCase().replace(/_/g, " ");
  if (haystack.includes("spawnpeek") || haystack.includes("spawn peek")) return "tips";
  const explicit = String(clip?.type ?? "").trim().toLowerCase();
  if (LINEUPS_CLIP_TYPE_IDS.has(explicit)) return explicit;
  return LINEUPS_DEFAULT_CLIP_TYPE;
}
function clampLineupsDifficultyStars(value) {
  const n = typeof value === "number" ? value : parseInt(String(value ?? "").trim(), 10);
    if (!Number.isFinite(n)) return LINEUPS_DIFFICULTY_MIN;
    return Math.max(LINEUPS_DIFFICULTY_MIN, Math.min(LINEUPS_DIFFICULTY_MAX, n));
}
function normalizeLineupsDifficultyStars(raw) {
  if (typeof raw === "number" && Number.isFinite(raw)) {
        return String(clampLineupsDifficultyStars(raw));
    }
  const text = String(raw ?? "").trim();
    if (!text) return String(Math.ceil((LINEUPS_DIFFICULTY_MIN + LINEUPS_DIFFICULTY_MAX) / 2));
    const asNum = parseInt(text, 10);
    if (Number.isFinite(asNum) && asNum >= LINEUPS_DIFFICULTY_MIN && asNum <= LINEUPS_DIFFICULTY_MAX) {
        return String(asNum);
    }
    const legacy = LINEUPS_DIFFICULTY_LEGACY[text.toLowerCase()];
    if (legacy != null) return String(legacy);
    return String(Math.ceil((LINEUPS_DIFFICULTY_MIN + LINEUPS_DIFFICULTY_MAX) / 2));
}
function getLineupsClipDifficulty(clip) {
    return normalizeLineupsDifficultyStars(clip?.difficulty);
}
function formatLineupsDifficultyPlain(stars) {
    const count = clampLineupsDifficultyStars(stars);
  return `${"\u2605".repeat(count)}${"\u2606".repeat(LINEUPS_DIFFICULTY_MAX - count)}`;
}
function formatLineupsDifficultyHtml(stars) {
    const count = clampLineupsDifficultyStars(stars);
    const icons = [];
    for (let i = 1; i <= LINEUPS_DIFFICULTY_MAX; i += 1) {
    const style = i <= count ? "solid" : "regular";
        icons.push(`<i class="fa-${style} fa-star lineups-difficulty-star" aria-hidden="true"></i>`);
    }
  return `<span class="lineups-difficulty-stars" aria-hidden="true">${icons.join("")}</span>`;
}
function buildLineupsDifficultyPicklistPart(stars) {
    const id = String(clampLineupsDifficultyStars(stars));
    return {
        id,
        name: formatLineupsDifficultyPlain(stars),
        labelHtml: formatLineupsDifficultyHtml(stars),
    searchText: `${id} ${formatLineupsDifficultyPlain(stars)}`,
    ariaLabel: `${id} out of ${LINEUPS_DIFFICULTY_MAX} stars`
    };
}
function getLineupsSearchTerms(query) {
  return String(query ?? "").trim().toLowerCase().split(/\s+/).filter(Boolean);
}
function clipMatchesLineupsSearch(clip, terms) {
    if (!terms.length) return true;
  const haystack = String(clip.title ?? "").toLowerCase();
    return terms.every((term) => haystack.includes(term));
}
function parseLineupsTitleSide(title) {
  const raw = String(title ?? "").trim();
    const match = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (!match) return { main: raw, side: "", sideLabel: "" };
    const side = match[2].trim();
    return { main: match[1].trim(), side, sideLabel: `(${side})` };
}
function getLineupsTitleSideModifier(side) {
  const key = String(side ?? "").trim().toLowerCase();
  if (key === "defense" || key === "defence") return "defense";
  if (key === "attack") return "attack";
  return "default";
}
function formatLineupsClipTitleHtml(title, query) {
    const { main, side, sideLabel } = parseLineupsTitleSide(title);
    const mainHtml = highlightLineupsTitleHtml(main, query);
    if (!sideLabel) return mainHtml;
    const mod = getLineupsTitleSideModifier(side);
    return `${mainHtml}<span class="lineups-video-title-side lineups-video-title-side--${mod}">${escapeHtmlText(sideLabel)}</span>`;
}
function highlightLineupsTitleHtml(title, query) {
  const raw = String(title ?? "");
    const terms = getLineupsSearchTerms(query);
    if (!terms.length) return escapeHtmlText(raw);
    const lower = raw.toLowerCase();
    const ranges = [];
    terms.forEach((term) => {
        let start = 0;
        while (start < lower.length) {
            const idx = lower.indexOf(term, start);
            if (idx === -1) break;
            ranges.push([idx, idx + term.length]);
            start = idx + term.length;
        }
    });
    if (!ranges.length) return escapeHtmlText(raw);
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    ranges.forEach(([start, end]) => {
        const last = merged[merged.length - 1];
        if (last && start <= last[1]) {
            last[1] = Math.max(last[1], end);
        } else {
            merged.push([start, end]);
        }
    });
  let html = "";
    let pos = 0;
    merged.forEach(([start, end]) => {
        html += escapeHtmlText(raw.slice(pos, start));
        html += `<mark class="lineups-video-card-title-mark">${escapeHtmlText(raw.slice(start, end))}</mark>`;
        pos = end;
    });
    html += escapeHtmlText(raw.slice(pos));
    return html;
}
function getLineupsVideoSearchQuery() {
  return document.getElementById("lineups-video-search")?.value ?? "";
}
function filterLineupsClips(clips, { map, difficulty, search, type }) {
    const terms = getLineupsSearchTerms(search);
  const filterByType = type && type !== LINEUPS_FILTER_ALL_VALUE;
  const clipTypeFilter = filterByType
    ? LINEUPS_CLIP_TYPE_IDS.has(type)
      ? type
      : LINEUPS_DEFAULT_CLIP_TYPE
    : null;
    return clips.filter((clip) => {
        const clipMap = getLineupsClipMap(clip);
        const clipDifficulty = getLineupsClipDifficulty(clip);
    const clipType = getLineupsClipType(clip);
    if (filterByType && clipType !== clipTypeFilter) return false;
        if (map && map !== LINEUPS_FILTER_ALL_VALUE && clipMap.toLowerCase() !== map.toLowerCase()) {
            return false;
        }
        if (difficulty && difficulty !== LINEUPS_FILTER_ALL_VALUE && clipDifficulty !== difficulty) {
            return false;
        }
        if (!clipMatchesLineupsSearch(clip, terms)) {
            return false;
        }
        return true;
    });
}
function getLineupsMapsForGame(gameKey) {
  const key = normalizeLineupsGameKey(gameKey);
  if (!key) return [];
  if (key === "siege") return [...LINEUPS_SIEGE_MAPS];
    const clips = getLineupsClipsForGame(key);
    return [...new Set(clips.map(getLineupsClipMap).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}
function buildLineupsMapPicklistParts(gameKey) {
  const key = normalizeLineupsGameKey(gameKey);
    const roster = getLineupsMapsForGame(key);
    const clipMaps = getLineupsClipsForGame(key).map(getLineupsClipMap).filter(Boolean);
  const maps = [... new Set([...roster, ...clipMaps])].sort((a, b) => a.localeCompare(b));
    return [
    { id: LINEUPS_FILTER_ALL_VALUE, name: "All maps", searchText: "all maps" },
    ...maps.map((map) => ({ id: map, name: map, searchText: map }))
    ];
}
function buildLineupsDifficultyPicklistParts(_gameKey) {
    const starLevels = [];
    for (let stars = LINEUPS_DIFFICULTY_MIN; stars <= LINEUPS_DIFFICULTY_MAX; stars += 1) {
        starLevels.push(buildLineupsDifficultyPicklistPart(stars));
    }
    return [
    { id: LINEUPS_FILTER_ALL_VALUE, name: "All difficulties", searchText: "all difficulties" },
    ...starLevels
  ];
}
function buildLineupsTypePicklistParts() {
  return [
    { id: LINEUPS_FILTER_ALL_VALUE, name: "All types", searchText: "all types" },
    ...LINEUPS_CLIP_TYPES
  ];
}
function getLineupsSelectedClipType() {
  const pick = document.getElementById("lineups-type-pick");
  const value = pick?.dataset.value || LINEUPS_FILTER_ALL_VALUE;
  if (value === LINEUPS_FILTER_ALL_VALUE) return LINEUPS_FILTER_ALL_VALUE;
  return LINEUPS_CLIP_TYPE_IDS.has(value) ? value : LINEUPS_FILTER_ALL_VALUE;
}
function getLineupsFilterValues() {
  const mapPick = document.getElementById("lineups-filter-map-pick");
  const difficultyPick = document.getElementById("lineups-filter-difficulty-pick");
    return {
        map: mapPick?.dataset.value || LINEUPS_FILTER_ALL_VALUE,
        difficulty: difficultyPick?.dataset.value || LINEUPS_FILTER_ALL_VALUE,
    type: getLineupsSelectedClipType()
  };
}
function resetLineupsTypePicklist() {
  const pick = document.getElementById("lineups-type-pick");
  if (!pick) return;
  const part =
    pick._picklistParts?.find((p) => p.id === LINEUPS_FILTER_ALL_VALUE) ||
    buildLineupsTypePicklistParts()[0];
  setToolPicklistValue(pick, part);
}
function resetLineupsFilters() {
  resetLineupsTypePicklist();
  const mapPick = document.getElementById("lineups-filter-map-pick");
  const difficultyPick = document.getElementById("lineups-filter-difficulty-pick");
    if (mapPick) {
    const part = mapPick._picklistParts?.find((p) => p.id === LINEUPS_FILTER_ALL_VALUE) || { id: LINEUPS_FILTER_ALL_VALUE, name: "All maps" };
        setToolPicklistValue(mapPick, part);
    }
    if (difficultyPick) {
    const part = difficultyPick._picklistParts?.find((p) => p.id === LINEUPS_FILTER_ALL_VALUE) || { id: LINEUPS_FILTER_ALL_VALUE, name: "All difficulties" };
        setToolPicklistValue(difficultyPick, part);
    }
  const searchInput = document.getElementById("lineups-video-search");
  if (searchInput) searchInput.value = "";
    syncLineupsVideoSearchClearButton();
}
function syncLineupsFilterPicklists(gameKey) {
  const mapPick = document.getElementById("lineups-filter-map-pick");
  const difficultyPick = document.getElementById("lineups-filter-difficulty-pick");
    if (!mapPick || !difficultyPick) return;
    const prevMap = mapPick.dataset.value || LINEUPS_FILTER_ALL_VALUE;
    const prevDifficulty = difficultyPick.dataset.value || LINEUPS_FILTER_ALL_VALUE;
    const mapParts = buildLineupsMapPicklistParts(gameKey);
    const difficultyParts = buildLineupsDifficultyPicklistParts(gameKey);
    const mapIds = new Set(mapParts.map((p) => p.id));
    const difficultyIds = new Set(difficultyParts.map((p) => p.id));
    updateToolPicklistOptions(mapPick, mapParts, mapIds.has(prevMap) ? prevMap : LINEUPS_FILTER_ALL_VALUE);
    updateToolPicklistOptions(
        difficultyPick,
        difficultyParts,
    difficultyIds.has(prevDifficulty) ? prevDifficulty : LINEUPS_FILTER_ALL_VALUE
    );
}
function renderLineupsVideoGrid(gameKey) {
  const grid = document.getElementById("lineups-video-grid");
    if (!grid) return;
    pauseLineupsVideos();
    closeLineupsVideoModal();
  const key = normalizeLineupsGameKey(gameKey);
  if (!key) {
    grid.innerHTML =
      '<p class="lineups-video-grid-empty text-sm text-slate-500 tracking-wide col-span-full">Choose a game to browse lineups and setups.</p>';
    return;
  }
    const searchQuery = getLineupsVideoSearchQuery();
    const clips = filterLineupsClips(getLineupsClipsForGame(key), {
        ...getLineupsFilterValues(),
    search: searchQuery
    });
    if (!clips.length) {
        grid.innerHTML = '<p class="lineups-video-grid-empty text-sm text-slate-500 tracking-wide col-span-full">No clips match these filters.</p>';
        return;
    }
    grid.innerHTML = clips.map((clip, index) => {
        const title = clip.title || `Lineup ${index + 1}`;
        const safeTitle = escapeHtmlAttr(title);
        const titleHtml = formatLineupsClipTitleHtml(title, searchQuery);
    const src = clip.src ? String(clip.src) : "";
        const titleAttr = escapeHtmlAttr(title);
        const spotRaw = getLineupsClipSpot(clip);
    const spotHtml = spotRaw ? highlightLineupsTitleHtml(spotRaw, searchQuery) : "View requirements and watch the clip.";
        const difficultyHtml = formatLineupsDifficultyHtml(getLineupsClipDifficulty(clip));
    const cardClasses = "lineups-video-card aim-trainer-card ui-interactive bg-matte-950 rounded-lg border border-matte-800 p-5 text-left flex flex-col gap-3 min-h-[140px] min-w-0 w-full";
    const openClass = src ? " lineups-video-open" : "";
    const dataAttrs = src ? ` data-src="${escapeHtmlAttr(src)}" data-title="${titleAttr}" data-requirements="${escapeHtmlAttr(JSON.stringify(clip.requirements || {}))}"` : "";
    const disabledAttrs = src ? "" : ' disabled aria-disabled="true"';
    const ariaLabel = src ? ` aria-label="Open clip: ${safeTitle}"` : ` aria-label="Clip unavailable: ${safeTitle}"`;
        return `
            <button type="button" class="${cardClasses}${openClass}"${dataAttrs}${disabledAttrs}${ariaLabel} role="listitem">
                <div class="lineups-video-card-header w-full min-h-10">
                    <span class="w-10 h-10 rounded-lg bg-matte-900 border border-matte-800 flex items-center justify-center text-redneon-500 shrink-0">
                        <i class="fa-solid fa-circle-play text-sm" aria-hidden="true"></i>
                    </span>
                    <span class="lineups-video-card-difficulty shrink-0">${difficultyHtml}</span>
                </div>
                <div class="min-w-0 mt-auto lineups-video-card-copy">
                    <div class="aim-trainer-card-title-row flex items-center gap-2 min-w-0 flex-wrap">
                        <h3 class="text-sm font-bold tracking-widest uppercase text-white min-w-0">${titleHtml}</h3>
                    </div>
                    <p class="text-xs text-slate-400 mt-2 tracking-wide leading-snug">${spotHtml}</p>
                </div>
            </button>
        `;
  }).join("");
}
function updateLineupsGamePanel({ resetFilters = false, syncFilters = true } = {}) {
  if (!document.getElementById("lineups-game-pick")) return;
  const key = getLineupsSelectedGameKey();
    if (resetFilters) resetLineupsFilters();
    if (syncFilters) syncLineupsFilterPicklists(key);
    renderLineupsVideoGrid(key);
}
function initLineupsTypePicklist() {
  const pick = document.getElementById("lineups-type-pick");
  if (!pick || pick.dataset.lineupsTypeBound === "1") return;
  pick.dataset.lineupsTypeBound = "1";
  const parts = buildLineupsTypePicklistParts();
  initToolPicklist(pick, parts, {
    onChange: () => updateLineupsGamePanel({ syncFilters: false }),
    emptyMessage: "Couldn't find that type"
  });
  const defaultPart = parts.find((p) => p.id === LINEUPS_FILTER_ALL_VALUE) || parts[0];
  setToolPicklistValue(pick, defaultPart);
}
function initLineupsGamePicklist() {
  const pick = document.getElementById("lineups-game-pick");
  if (!pick || pick.dataset.lineupsGameBound === "1") return;
  pick.dataset.lineupsGameBound = "1";
  initGameToolPicklist(pick, buildLineupsGamePicklistParts(), {
    onChange: () => updateLineupsGamePanel({ resetFilters: true })
  });
}
function syncLineupsVideoSearchClearButton() {
  const searchInput = document.getElementById("lineups-video-search");
  const clearBtn = document.getElementById("lineups-video-search-clear");
    if (!searchInput || !clearBtn) return;
  const hasQuery = String(searchInput.value ?? "").trim().length > 0;
    clearBtn.hidden = !hasQuery;
}
function runLineupsVideoSearch() {
    updateLineupsGamePanel({ syncFilters: false });
    syncLineupsVideoSearchClearButton();
}
function initLineupsVideoSearch() {
  const searchInput = document.getElementById("lineups-video-search");
  const clearBtn = document.getElementById("lineups-video-search-clear");
  if (!searchInput || searchInput.dataset.lineupsSearchBound === "1") return;
  searchInput.dataset.lineupsSearchBound = "1";
  searchInput.addEventListener("input", () => {
        runLineupsVideoSearch();
    });
  searchInput.addEventListener("keydown", (event2) => {
    if (event2.key === "Enter") {
      event2.preventDefault();
            searchInput.blur();
            runLineupsVideoSearch();
        }
    });
  clearBtn?.addEventListener("click", () => {
    searchInput.value = "";
        searchInput.blur();
        runLineupsVideoSearch();
    });
    syncLineupsVideoSearchClearButton();
}
function initLineupsFilters() {
  const mapPick = document.getElementById("lineups-filter-map-pick");
  const difficultyPick = document.getElementById("lineups-filter-difficulty-pick");
  if (!mapPick || !difficultyPick || mapPick.dataset.lineupsFilterBound === "1") return;
  mapPick.dataset.lineupsFilterBound = "1";
  const gameKey = getLineupsSelectedGameKey();
    const onFilterChange = () => updateLineupsGamePanel({ syncFilters: false });
    initToolPicklist(mapPick, buildLineupsMapPicklistParts(gameKey), {
        onChange: onFilterChange,
    emptyMessage: "Couldn't find that map"
    });
    initToolPicklist(difficultyPick, buildLineupsDifficultyPicklistParts(gameKey), {
        onChange: onFilterChange,
    emptyMessage: "Couldn't find that difficulty"
    });
  setToolPicklistValue(mapPick, { id: LINEUPS_FILTER_ALL_VALUE, name: "All maps" });
  setToolPicklistValue(difficultyPick, { id: LINEUPS_FILTER_ALL_VALUE, name: "All difficulties" });
}
function initLineupsPage() {
    initToolPicklistDismiss();
    initLineupsVideoGridDelegation();
  initLineupsGamePicklist();
  initLineupsTypePicklist();
    initLineupsVideoSearch();
    initLineupsFilters();
    updateLineupsGamePanel();
}
function getToolPicklistMenu(root) {
    if (!root) return null;
    if (root._picklistMenuEl?.isConnected) return root._picklistMenuEl;
  return root.querySelector(".tool-picklist-menu");
}
function restoreToolPicklistMenuHome(root, menu) {
    const home = root?._picklistMenuHome;
    if (!root || !menu || !home) return;
    if (menu.parentElement !== home) home.appendChild(menu);
    root._picklistMenuHome = null;
    root._picklistMenuEl = null;
}
function getToolPicklistMenuTransitionMs() {
  if (document.documentElement.classList.contains("reduce-motion")) return 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--motion-duration").trim();
  if (raw.endsWith("ms")) return Number.parseFloat(raw) || 150;
  if (raw.endsWith("s")) return (Number.parseFloat(raw) || 0.15) * 1000;
  return 150;
}
window.getCafeUiMotionDurationMs = getToolPicklistMenuTransitionMs;
function setDropdownPanelMotionClasses(el, open) {
  if (!el) return;
  if (open) {
    if (el._picklistCloseTimer) {
      clearTimeout(el._picklistCloseTimer);
      el._picklistCloseTimer = null;
    }
    el.classList.remove("dropdown-closed");
    el.classList.add("dropdown-open");
    return;
  }
  el.classList.remove("dropdown-open");
  el.classList.add("dropdown-closed");
  void el.offsetWidth;
}
function runDropdownPanelOpenMotion(el, layoutFn, shouldReveal) {
  if (!el) return;
  setDropdownPanelMotionClasses(el, false);
  layoutFn?.();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (typeof shouldReveal === "function" && !shouldReveal()) return;
      setDropdownPanelMotionClasses(el, true);
      layoutFn?.();
    });
  });
}
function runDropdownPanelCloseMotion(el) {
  if (!el?.classList.contains("dropdown-open")) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (!el.classList.contains("dropdown-open")) return;
      setDropdownPanelMotionClasses(el, false);
    });
  });
}
window.runDropdownPanelOpenMotion = runDropdownPanelOpenMotion;
window.runDropdownPanelCloseMotion = runDropdownPanelCloseMotion;
function setCafeTooltipMotionClasses(tip, open) {
  if (!tip) return;
  if (open) {
    if (tip._tooltipCloseTimer) {
      clearTimeout(tip._tooltipCloseTimer);
      tip._tooltipCloseTimer = null;
    }
    tip.classList.remove("tooltip-closed");
    tip.classList.add("tooltip-open");
    return;
  }
  tip.classList.remove("tooltip-open");
  tip.classList.add("tooltip-closed");
  void tip.offsetWidth;
}
function runCafeTooltipOpenMotion(tip, layoutFn) {
  if (!tip) return;
  const motionMs = getToolPicklistMenuTransitionMs();
  tip.classList.remove("hidden");
  tip.removeAttribute("hidden");
  if (motionMs <= 0) {
    layoutFn?.();
    tip.classList.remove("tooltip-closed");
    tip.classList.add("tooltip-open");
    return;
  }
  setCafeTooltipMotionClasses(tip, false);
  layoutFn?.();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      setCafeTooltipMotionClasses(tip, true);
      layoutFn?.();
    });
  });
}
function revealCafeTooltip(tip, layoutFn) {
  if (!tip) return;
  const shouldAnimate = tip.classList.contains("hidden") || !tip.classList.contains("tooltip-open");
  if (shouldAnimate) runCafeTooltipOpenMotion(tip, layoutFn);
  else {
    tip.classList.remove("hidden", "tooltip-closed");
    tip.removeAttribute("hidden");
    tip.classList.add("tooltip-open");
    layoutFn?.();
  }
}
function hideCafeTooltip(tip, done) {
  if (!tip) {
    done?.();
    return;
  }
  const finish = () => {
    tip.classList.add("hidden", "tooltip-closed");
    tip.classList.remove("tooltip-open");
    if (tip.id === "lineups-player-volume-tooltip") {
      tip.setAttribute("hidden", "");
    }
    tip.setAttribute("aria-hidden", "true");
    done?.();
  };
  if (tip.classList.contains("hidden") || !tip.classList.contains("tooltip-open")) {
    finish();
    return;
  }
  const motionMs = getToolPicklistMenuTransitionMs();
  if (motionMs <= 0) {
    finish();
    return;
  }
  setCafeTooltipMotionClasses(tip, false);
  tip.setAttribute("aria-hidden", "true");
  if (tip._tooltipCloseTimer) clearTimeout(tip._tooltipCloseTimer);
  tip._tooltipCloseTimer = setTimeout(() => {
    tip._tooltipCloseTimer = null;
    finish();
  }, motionMs + 20);
}
window.revealCafeTooltip = revealCafeTooltip;
window.hideCafeTooltip = hideCafeTooltip;
function clearToolPicklistMenuFixedLayout(root, menu) {
    const el = menu || getToolPicklistMenu(root);
    if (!el) return;
  if (el._picklistCloseTimer) {
    clearTimeout(el._picklistCloseTimer);
    el._picklistCloseTimer = null;
  }
  if (el.dataset.picklistFixed === "1") {
        delete el.dataset.picklistFixed;
    el.style.position = "";
    el.style.left = "";
    el.style.right = "";
    el.style.top = "";
    el.style.width = "";
    el.style.zIndex = "";
    }
    if (root) restoreToolPicklistMenuHome(root, el);
}
function deferToolPicklistMenuFixedTeardown(root, menu) {
  const el = menu || getToolPicklistMenu(root);
  if (!el || el.dataset.picklistFixed !== "1") {
    clearToolPicklistMenuFixedLayout(root, el);
    return;
  }
  if (el._picklistCloseTimer) clearTimeout(el._picklistCloseTimer);
  const delay = getToolPicklistMenuTransitionMs();
  if (delay <= 0) {
    clearToolPicklistMenuFixedLayout(root, el);
    return;
  }
  el._picklistCloseTimer = window.setTimeout(() => {
    el._picklistCloseTimer = null;
    clearToolPicklistMenuFixedLayout(root, el);
  }, delay);
}
function toolPicklistAncestorHasClipPath(root) {
  let el = root?.parentElement;
  while (el) {
    const clip = getComputedStyle(el).clipPath;
    if (clip && clip !== "none") return true;
    el = el.parentElement;
  }
  return false;
}
function getToolPicklistFixedLayoutContext(root) {
  if (!root) return null;
  const aimModal = root.closest("#aim-trainer-settings-modal");
  if (aimModal) {
    return { portal: aimModal, zIndex: "110", scrollRoot: aimModal.querySelector(".aim-trainer-settings-body") };
  }
  if (toolPicklistAncestorHasClipPath(root)) {
    const mainContent = document.getElementById("main-content");
    return { portal: document.body, zIndex: "10300", scrollRoot: mainContent || null };
  }
  return null;
}
function syncToolPicklistMenuLayout(root) {
    const menu = getToolPicklistMenu(root);
  const control = root?.querySelector(".tool-picklist-control") || root;
  if (!menu || !root?.classList.contains("is-open")) return;
  const ctx = getToolPicklistFixedLayoutContext(root);
  if (!ctx) {
        clearToolPicklistMenuFixedLayout(root, menu);
        return;
    }
    if (!root._picklistMenuHome) root._picklistMenuHome = menu.parentElement;
    root._picklistMenuEl = menu;
  if (menu.parentElement !== ctx.portal) ctx.portal.appendChild(menu);
    const anchor = control.getBoundingClientRect();
    const gap = 4;
  menu.dataset.picklistFixed = "1";
  menu.style.position = "fixed";
    menu.style.left = `${anchor.left}px`;
    menu.style.width = `${anchor.width}px`;
  menu.style.right = "auto";
  menu.style.zIndex = ctx.zIndex;
    menu.style.top = `${anchor.bottom + gap}px`;
}
function bindToolPicklistModalLayout(root) {
  const ctx = getToolPicklistFixedLayoutContext(root);
  if (!ctx) return;
  if (root.dataset.picklistLayoutBound === "1") return;
  root.dataset.picklistLayoutBound = "1";
    const reposition = () => {
    if (root.classList.contains("is-open")) syncToolPicklistMenuLayout(root);
  };
  window.addEventListener("resize", reposition);
  window.addEventListener("scroll", reposition, { passive: true, capture: true });
  ctx.scrollRoot?.addEventListener("scroll", reposition, { passive: true });
}
function setToolPicklistMenuOpen(root, menu, open) {
    const el = menu || getToolPicklistMenu(root);
    if (!el) return;
  if (open) {
    setDropdownPanelMotionClasses(el, true);
    return;
  }
  const teardown = () => {
    if (el.dataset.picklistFixed === "1") deferToolPicklistMenuFixedTeardown(root, el);
    else clearToolPicklistMenuFixedLayout(root, el);
  };
  if (el.classList.contains("dropdown-open")) {
    runDropdownPanelCloseMotion(el);
    teardown();
  } else {
    setDropdownPanelMotionClasses(el, false);
    teardown();
  }
}
function syncToolPicklistEmptyState(root, query) {
    const menu = getToolPicklistMenu(root);
  const emptyEl = menu?.querySelector(".tool-picklist-empty");
    if (!emptyEl) return;
  const q = String(query ?? root.querySelector(".tool-picklist-input")?.value ?? "").trim();
    const visibleCount = getToolPicklistVisibleOptionCount(menu);
    const show = q.length > 0 && visibleCount === 0;
  emptyEl.classList.toggle("hidden", !show);
}
function getToolPicklistQueryTokens(query) {
  return String(query ?? "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}
function getToolPicklistOptionMatchFields(optionBtn) {
  if (!optionBtn) return [];
  const search = (optionBtn.dataset.search || "").trim().toLowerCase();
  const label = (optionBtn.textContent || "").trim().toLowerCase();
  const id = (optionBtn.dataset.value || "").trim().toLowerCase();
  return [id, search, label].filter(Boolean);
}
function toolPicklistOptionMatchesQuery(optionBtn, query) {
  const tokens = getToolPicklistQueryTokens(query);
  if (!tokens.length) return true;
  const fields = getToolPicklistOptionMatchFields(optionBtn);
  if (!fields.length) return false;
  return tokens.every((token) => fields.some((field) => field.includes(token)));
}
function toolPicklistPartMatchesQuery(part, query) {
  const tokens = getToolPicklistQueryTokens(query);
  if (!tokens.length) return true;
  if (!part) return false;
  const fields = [
    String(part.id ?? "").trim().toLowerCase(),
    String(part.name ?? "").trim().toLowerCase(),
    String(part.searchText ?? "").trim().toLowerCase()
  ].filter(Boolean);
  return tokens.every((token) => fields.some((field) => field.includes(token)));
}
const TOOL_PICKLIST_LARGE_LIST_MIN = 150;
const TOOL_PICKLIST_LARGE_MAX_VISIBLE = 80;

function toolPicklistPartsMatchingQuery(parts, query, maxVisible = TOOL_PICKLIST_LARGE_MAX_VISIBLE) {
  const q = String(query ?? "").trim();
  if (!q || !Array.isArray(parts)) return [];
  const out = [];
  for (const part of parts) {
    if (toolPicklistPartMatchesQuery(part, q)) {
      out.push(part);
      if (out.length >= maxVisible) break;
    }
  }
  return out;
}
function mountToolPicklistSearchPrompt(viewport, message) {
  if (!viewport) return;
  viewport.innerHTML = "";
  const el = document.createElement("div");
  el.className = "tool-picklist-empty tool-picklist-search-prompt";
  el.setAttribute("role", "status");
  el.textContent = message;
  viewport.appendChild(el);
}
function toolPicklistOptionMarkup(part) {
  const searchAttr = part.searchText ? ` data-search="${escapeHtmlAttr(part.searchText)}"` : "";
  const ariaLabel = part.ariaLabel ? ` aria-label="${escapeHtmlAttr(part.ariaLabel)}"` : "";
  const body = part.labelHtml != null ? part.labelHtml : part.name;
  return `
        <button type="button" class="tool-picklist-option ui-interactive w-full text-left px-4 h-11 flex items-center text-sm font-semibold tracking-wide text-slate-300 hover:text-white hover:bg-matte-800 rounded-lg" data-value="${escapeHtmlAttr(part.id)}" role="option" aria-selected="false"${searchAttr}${ariaLabel}>
            ${body}
        </button>
    `;
}
function paintToolPicklistMenuOptions(root, parts, emptyMessage) {
  const menu = getToolPicklistMenu(root);
  if (!menu) return;
  const viewport = ensureToolPicklistMenuViewport(menu);
  viewport.innerHTML = parts.map((part) => toolPicklistOptionMarkup(part)).join("");
  let emptyEl = viewport.querySelector(".tool-picklist-empty");
  if (!emptyEl) {
    emptyEl = document.createElement("div");
    emptyEl.className = "tool-picklist-empty hidden";
    emptyEl.setAttribute("role", "status");
    viewport.appendChild(emptyEl);
  }
  emptyEl.textContent = emptyMessage;
  emptyEl.classList.toggle("hidden", parts.length > 0);
  bindToolPicklistMenuScroll(menu);
  syncToolPicklistEmptyState(root, root.querySelector(".tool-picklist-input")?.value ?? "");
  delete menu._picklistHitTestScrollTop;
  syncToolPicklistOptionHitTesting(menu, { force: true });
  if (root.classList.contains("is-open")) syncToolPicklistMenuLayout(root);
}
function filterToolPicklistOptionsLarge(root, query) {
  const menu = getToolPicklistMenu(root);
  if (!menu) return;
  const viewport = ensureToolPicklistMenuViewport(menu);
  const parts = root._picklistParts || [];
  const emptyMessage = root._picklistEmptyMessage || "Couldn't find that part";
  const prompt = root._picklistSearchPrompt || "Type to search\u2026";
  const q = String(query ?? "").trim();
  if (!q) {
    mountToolPicklistSearchPrompt(viewport, prompt);
    delete menu._picklistHitTestScrollTop;
    if (root.classList.contains("is-open")) syncToolPicklistMenuLayout(root);
    return;
  }
  const matches = toolPicklistPartsMatchingQuery(parts, q);
  if (!matches.length) {
    viewport.innerHTML = "";
    const emptyEl = document.createElement("div");
    emptyEl.className = "tool-picklist-empty";
    emptyEl.setAttribute("role", "status");
    emptyEl.textContent = emptyMessage;
    viewport.appendChild(emptyEl);
    delete menu._picklistHitTestScrollTop;
    if (root.classList.contains("is-open")) syncToolPicklistMenuLayout(root);
    return;
  }
  paintToolPicklistMenuOptions(root, matches, emptyMessage);
}
function filterToolPicklistOptions(root, query) {
  if (root?._picklistLargeList) {
    filterToolPicklistOptionsLarge(root, query);
    return;
  }
  const q = String(query ?? "").trim();
    getToolPicklistOptions(root).forEach((btn) => {
    btn.classList.toggle("is-filtered-out", q.length > 0 && !toolPicklistOptionMatchesQuery(btn, q));
    });
    syncToolPicklistEmptyState(root, query);
  if (root.classList.contains("is-open")) {
    syncToolPicklistMenuLayout(root);
    const menu = getToolPicklistMenu(root);
    snapToolPicklistMenuScroll(menu);
    syncToolPicklistOptionHitTesting(menu, { force: true });
  }
}
function syncToolPicklistInputDisplay(root) {
  const input = root.querySelector(".tool-picklist-input");
    const parts = root._picklistParts;
    if (!input || !Array.isArray(parts)) return;
    const part = parts.find((p) => p.id === root.dataset.value);
  input.value = part ? part.name : "";
}
function beginToolPicklistEdit(root, onChange) {
    if (!root.dataset.value) return;
    root._picklistRevertId = root.dataset.value;
    root._picklistEditing = true;
  const input = root.querySelector(".tool-picklist-input");
  root.dataset.value = "";
  if (input) input.value = "";
    getToolPicklistOptions(root).forEach((btn) => {
    btn.classList.remove("is-selected");
    btn.setAttribute("aria-selected", "false");
    });
  filterToolPicklistOptions(root, "");
    if (onChange) onChange();
}
function revertToolPicklistIfAborted(root) {
    if (!root._picklistRevertId || root.dataset.value) {
    root._picklistRevertId = "";
        root._picklistEditing = false;
        return;
    }
    const parts = root._picklistParts;
    const part = parts?.find((p) => p.id === root._picklistRevertId);
    if (part) setToolPicklistValue(root, part);
  root._picklistRevertId = "";
    root._picklistEditing = false;
    if (root._picklistOnChange) root._picklistOnChange();
}
function getToolPicklistMenuScrollEl(menu) {
  return menu?.querySelector(".tool-picklist-menu-viewport") || menu;
}
function ensureToolPicklistMenuViewport(menu) {
  if (!menu) return null;
  let viewport = menu.querySelector(".tool-picklist-menu-viewport");
  if (viewport) return viewport;
  viewport = document.createElement("div");
  viewport.className = "tool-picklist-menu-viewport";
  while (menu.firstChild) viewport.appendChild(menu.firstChild);
  menu.appendChild(viewport);
  return viewport;
}
function getToolPicklistVisibleSlots(menu) {
  if (!menu) return 5;
  const cached = menu.dataset.picklistVisibleSlots;
  if (cached) return parseFloat(cached) || 5;
  const slots = parseFloat(getComputedStyle(menu).getPropertyValue("--picklist-visible-count")) || 5;
  menu.dataset.picklistVisibleSlots = String(slots);
  return slots;
}
function getToolPicklistScrollStep(menu) {
  const scrollEl = getToolPicklistMenuScrollEl(menu);
  const opt = scrollEl.querySelector(".tool-picklist-option:not(.is-filtered-out)");
  if (!opt) return 0;
  const gapPx = parseFloat(getComputedStyle(scrollEl).rowGap || getComputedStyle(scrollEl).gap) || 0;
  return opt.offsetHeight + gapPx;
}
function snapToolPicklistMenuScroll(menu) {
  const scrollEl = getToolPicklistMenuScrollEl(menu);
  const step = getToolPicklistScrollStep(menu);
  if (!step) return;
  const count = getToolPicklistVisibleOptionCount(menu);
  const slots = getToolPicklistVisibleSlots(menu);
  const maxScroll = Math.max(0, (count - slots) * step);
  let target = Math.round(scrollEl.scrollTop / step) * step;
  target = Math.max(0, Math.min(maxScroll, target));
  if (Math.abs(scrollEl.scrollTop - target) > 0.5) scrollEl.scrollTop = target;
}
function resetToolPicklistMenuScrollPreview(menu) {
  const scrollEl = getToolPicklistMenuScrollEl(menu);
  if (!scrollEl) return;
  scrollEl.scrollTop = 0;
  syncToolPicklistOptionHitTesting(menu);
}
function isToolPicklistOptionFullyVisible(menu, btn) {
  const scrollEl = getToolPicklistMenuScrollEl(menu);
  const view = scrollEl.getBoundingClientRect();
  const rect = btn.getBoundingClientRect();
  const epsilon = 0.5;
  return rect.top >= view.top - epsilon && rect.bottom <= view.bottom + epsilon;
}
function syncToolPicklistOptionHitTesting(menu, { force = false } = {}) {
  if (!menu) return;
  const scrollEl = getToolPicklistMenuScrollEl(menu);
  const scrollTop = scrollEl?.scrollTop ?? 0;
  if (!force && menu._picklistHitTestScrollTop === scrollTop) return;
  menu._picklistHitTestScrollTop = scrollTop;
  menu.querySelectorAll(".tool-picklist-option").forEach((btn) => {
    if (btn.classList.contains("is-filtered-out")) {
      btn.style.pointerEvents = "";
      return;
    }
    const enabled = isToolPicklistOptionFullyVisible(menu, btn);
    btn.style.pointerEvents = enabled ? "" : "none";
  });
}
function getToolPicklistOptions(root) {
    const menu = getToolPicklistMenu(root);
    if (!menu) return [];
  return [...menu.querySelectorAll(".tool-picklist-option")];
}
function getToolPicklistVisibleOptionCount(menu) {
  return menu.querySelectorAll(".tool-picklist-option:not(.is-filtered-out)").length;
}
function getToolPicklistVisibleOptions(menu) {
  return [...menu.querySelectorAll(".tool-picklist-option:not(.is-filtered-out)")];
}
function clearToolPicklistActive(root) {
    getToolPicklistOptions(root).forEach((btn) => {
    btn.classList.remove("is-active");
    });
}
function setToolPicklistActive(root, menu, optionBtn, { scrollIntoView = false } = {}) {
    clearToolPicklistActive(root);
    if (!optionBtn) return;
  optionBtn.classList.add("is-active");
    if (scrollIntoView) {
    optionBtn.scrollIntoView({ block: "nearest", behavior: scrollBehaviorOption() });
    snapToolPicklistMenuScroll(menu);
    syncToolPicklistOptionHitTesting(menu);
  }
}
function syncToolPicklistActiveHighlight(
  root,
  menu,
  { preferSelected = true, allowFirstFallback = true } = {}
) {
    const options = getToolPicklistVisibleOptions(menu);
    if (!options.length) {
        clearToolPicklistActive(root);
        return;
    }
    let target = null;
    if (preferSelected) {
    target = options.find((btn) => btn.classList.contains("is-selected"));
    }
  const current = menu.querySelector(".tool-picklist-option.is-active:not(.is-filtered-out)");
    if (!target && current && options.includes(current)) {
        target = current;
    }
  if (!target && allowFirstFallback) {
    target = options[0];
  }
  if (!target) {
    clearToolPicklistActive(root);
    return;
  }
    setToolPicklistActive(root, menu, target);
}
function getToolPicklistActiveHighlightOptions(root, input) {
  const query = String(input?.value ?? "").trim();
  const hasCommittedValue = Boolean(root?.dataset.value);
  return {
    preferSelected: true,
    allowFirstFallback: query.length > 0 || hasCommittedValue
  };
}
function moveToolPicklistActive(root, menu, delta) {
    const options = getToolPicklistVisibleOptions(menu);
    if (!options.length) return;
  let index = options.findIndex((btn) => btn.classList.contains("is-active"));
    if (index < 0) {
        index = delta > 0 ? -1 : options.length;
    }
    index = Math.max(0, Math.min(options.length - 1, index + delta));
    setToolPicklistActive(root, menu, options[index], { scrollIntoView: true });
}
function setToolPicklistCommitted(root, part) {
  if (!root) return;
  root.dataset.value = part ? part.id : "";
  getToolPicklistOptions(root).forEach((btn) => {
    const selected = part && btn.dataset.value === part.id;
    btn.classList.toggle("is-selected", selected);
    btn.setAttribute("aria-selected", selected ? "true" : "false");
  });
}
function finalizeToolPicklistAfterClose(root) {
  if (!root) return;
  if (root._picklistCloseFinalizeTimer) {
    clearTimeout(root._picklistCloseFinalizeTimer);
    root._picklistCloseFinalizeTimer = null;
  }
  syncToolPicklistInputDisplay(root);
  filterToolPicklistOptions(root, "");
  resetToolPicklistMenuScrollPreview(getToolPicklistMenu(root));
}
function commitToolPicklistOption(root, parts, optionBtn, onChange) {
    const part = parts.find((p) => p.id === optionBtn.dataset.value);
  root._picklistRevertId = "";
    root._picklistEditing = false;
  const input = root.querySelector(".tool-picklist-input");
  setToolPicklistCommitted(root, part);
  if (input) input.value = part ? part.name : "";
    clearToolPicklistActive(root);
    closeAllToolPicklists();
    if (input) input.blur();
    if (onChange) onChange();
}
function bindToolPicklistMenuScroll(menu) {
  if (!menu || menu.dataset.picklistScrollBound === "1") return;
  menu.dataset.picklistScrollBound = "1";
  ensureToolPicklistMenuViewport(menu);
  const scrollEl = getToolPicklistMenuScrollEl(menu);
  let scrollSnapTimer = 0;
  scrollEl.addEventListener(
    "wheel",
    (event2) => {
      const visibleSlots = getToolPicklistVisibleSlots(menu);
      const count = getToolPicklistVisibleOptionCount(menu);
      if (count <= visibleSlots) return;
      const step = getToolPicklistScrollStep(menu);
      if (!step) return;
      event2.preventDefault();
      const maxScroll = Math.max(0, (count - visibleSlots) * step);
      const dir = event2.deltaY > 0 ? 1 : -1;
      const next = Math.max(0, Math.min(maxScroll, scrollEl.scrollTop + dir * step));
      scrollEl.scrollTo({ top: next, behavior: scrollBehaviorOption() });
      syncToolPicklistOptionHitTesting(menu);
    },
    { passive: false }
  );
  scrollEl.addEventListener(
    "scroll",
    () => {
      syncToolPicklistOptionHitTesting(menu);
      clearTimeout(scrollSnapTimer);
      scrollSnapTimer = window.setTimeout(() => {
        snapToolPicklistMenuScroll(menu);
        syncToolPicklistOptionHitTesting(menu);
      }, 80);
    },
    { passive: true }
  );
}
function openToolPicklist(root) {
  ensureToolPicklistMenuRendered(root);
  window.closeNotificationDropdown?.();
  window.closeDiscordProfileMenu?.();
    const menu = getToolPicklistMenu(root);
    closeAllToolPicklists(root);
  root.classList.add("is-open");
  const layout = () => {
    syncToolPicklistMenuLayout(root);
    if (menu) {
      ensureToolPicklistMenuViewport(menu);
      resetToolPicklistMenuScrollPreview(menu);
      syncToolPicklistOptionHitTesting(menu, { force: true });
    }
  };
  runDropdownPanelOpenMotion(menu, layout, () => root.classList.contains("is-open"));
}
function closeAllToolPicklists(exceptRoot = null) {
  document.querySelectorAll(".tool-picklist.is-open").forEach((root) => {
        if (exceptRoot && root === exceptRoot) return;
        revertToolPicklistIfAborted(root);
    root.classList.remove("is-open");
    const menu = getToolPicklistMenu(root);
    const hadOpenMenu = Boolean(menu?.classList.contains("dropdown-open"));
    setToolPicklistMenuOpen(root, menu, false);
        clearToolPicklistActive(root);
    if (root._picklistCloseFinalizeTimer) {
      clearTimeout(root._picklistCloseFinalizeTimer);
      root._picklistCloseFinalizeTimer = null;
    }
    const delay = hadOpenMenu ? getToolPicklistMenuTransitionMs() + 20 : 0;
    root._picklistCloseFinalizeTimer = window.setTimeout(() => {
      root._picklistCloseFinalizeTimer = null;
      finalizeToolPicklistAfterClose(root);
    }, delay);
    const input = root.querySelector(".tool-picklist-input");
        if (input && document.activeElement === input) input.blur();
    });
}
function resetToolPicklistRoot(root) {
  if (!root) return;
  if (root._picklistCloseFinalizeTimer) {
    clearTimeout(root._picklistCloseFinalizeTimer);
    root._picklistCloseFinalizeTimer = null;
  }
  closeAllToolPicklists();
  const menu = getToolPicklistMenu(root);
  clearToolPicklistMenuFixedLayout(root, menu);
  if (menu) delete menu.dataset.picklistOptionsBound;
  delete root.dataset.toolPicklistInit;
  delete root.dataset.picklistMenuRendered;
  delete root.dataset.picklistLayoutBound;
  root._picklistParts = null;
  root._picklistOnChange = null;
  root._picklistMenuEl = null;
  root._picklistMenuHome = null;
  root._picklistRevertId = "";
  root._picklistEditing = false;
}
function ensureToolPicklistMenuRendered(root) {
  if (!root || root.dataset.picklistMenuRendered === "1") return;
  const parts = root._picklistParts;
  if (!Array.isArray(parts)) return;
  const emptyMessage = root._picklistEmptyMessage || "Couldn't find that part";
  const onChange = root._picklistOnChange;
  bindToolPicklistMenuOptions(root, parts, onChange);
  if (root._picklistLargeList) {
    root.dataset.picklistMenuRendered = "1";
    filterToolPicklistOptionsLarge(root, root.querySelector(".tool-picklist-input")?.value ?? "");
    return;
  }
  renderToolPicklistMenu(root, parts, emptyMessage);
  root.dataset.picklistMenuRendered = "1";
}
function setToolPicklistValue(root, part) {
    if (!root) return;
  const input = root.querySelector(".tool-picklist-input");
  root.dataset.value = part ? part.id : "";
    if (input) {
    input.value = part ? part.name : "";
    input.placeholder = input.getAttribute("data-placeholder") || input.placeholder;
    }
  if (root.dataset.picklistMenuRendered !== "1") return;
    getToolPicklistOptions(root).forEach((btn) => {
        const selected = part && btn.dataset.value === part.id;
    btn.classList.toggle("is-selected", selected);
    btn.setAttribute("aria-selected", selected ? "true" : "false");
    });
}
function bindToolPicklistMenuOptions(root, parts, onChange) {
    const menu = getToolPicklistMenu(root);
  if (!menu || menu.dataset.picklistOptionsBound === "1") return;
  menu.dataset.picklistOptionsBound = "1";
  menu.addEventListener("click", (event2) => {
    const btn = event2.target.closest(".tool-picklist-option");
    if (!btn || !menu.contains(btn) || btn.classList.contains("is-filtered-out")) return;
    if (!isToolPicklistOptionFullyVisible(menu, btn)) return;
    event2.stopPropagation();
    const activeParts = root._picklistParts || parts;
    const activeOnChange = root._picklistOnChange || onChange;
    commitToolPicklistOption(root, activeParts, btn, activeOnChange);
  });
  menu.addEventListener("mouseover", (event2) => {
    const btn = event2.target.closest(".tool-picklist-option:not(.is-filtered-out)");
    if (!btn || !menu.contains(btn)) return;
    if (!root.classList.contains("is-open")) return;
    if (!isToolPicklistOptionFullyVisible(menu, btn)) return;
            setToolPicklistActive(root, menu, btn);
    });
}
function renderToolPicklistMenu(root, parts, emptyMessage) {
  paintToolPicklistMenuOptions(root, parts, emptyMessage);
}
function updateToolPicklistOptions(root, parts, selectedId, { keepOpen = false } = {}) {
    if (!root) return;
    const onChange = root._picklistOnChange;
    const emptyMessage = root._picklistEmptyMessage || "Couldn't find that part";
    root._picklistParts = parts;
    if (!keepOpen) closeAllToolPicklists();
    let selected = null;
    if (selectedId) {
        selected = parts.find((p) => p.id === selectedId) || null;
    } else if (parts.some((p) => p.id === LINEUPS_FILTER_ALL_VALUE)) {
        selected = parts.find((p) => p.id === LINEUPS_FILTER_ALL_VALUE) || null;
    }
    if (root.dataset.picklistMenuRendered === "1") {
      if (root._picklistLargeList) {
        filterToolPicklistOptions(root, root.querySelector(".tool-picklist-input")?.value ?? "");
        setToolPicklistValue(root, selected);
        return;
      }
      renderToolPicklistMenu(root, parts, emptyMessage);
      bindToolPicklistMenuOptions(root, parts, onChange);
      setToolPicklistValue(root, selected);
      return;
    }
    const keepId = selected?.id || root.dataset.value || "";
    const keep = keepId ? parts.find((p) => p.id === keepId) || null : null;
    setToolPicklistValue(root, keep);
}
function initToolPicklist(root, parts, {
  onChange,
  emptyMessage = "Couldn't find that part",
  liveOnInput = false,
  deferMenuRender = false,
  searchPrompt = "Type to search\u2026",
  largeList = false
} = {}) {
    if (!root) return;
  if (root.dataset.toolPicklistInit === "1") {
    root._picklistOnChange = onChange;
    if (liveOnInput) root._picklistLiveOnInput = true;
    if (Array.isArray(parts)) root._picklistParts = parts;
    if (emptyMessage) root._picklistEmptyMessage = emptyMessage;
    if (searchPrompt) root._picklistSearchPrompt = searchPrompt;
    if (largeList) root._picklistLargeList = true;
    return;
  }
    const menu = getToolPicklistMenu(root);
  const input = root.querySelector(".tool-picklist-input");
  const chevron = root.querySelector(".tool-picklist-chevron");
    if (!menu || !input) return;
  root.dataset.toolPicklistInit = "1";
    root._picklistParts = parts;
    root._picklistOnChange = onChange;
    root._picklistLiveOnInput = liveOnInput;
    root._picklistEmptyMessage = emptyMessage;
    root._picklistSearchPrompt = searchPrompt;
    root._picklistLargeList = Boolean(largeList || (Array.isArray(parts) && parts.length >= TOOL_PICKLIST_LARGE_LIST_MIN));
  root._picklistRevertId = "";
    root._picklistEditing = false;
    root._picklistMenuEl = menu;
  if (input.placeholder) input.setAttribute("data-placeholder", input.placeholder);
  if (deferMenuRender) {
    root.dataset.picklistMenuRendered = "0";
  } else {
    renderToolPicklistMenu(root, parts, emptyMessage);
    bindToolPicklistMenuOptions(root, parts, onChange);
    root.dataset.picklistMenuRendered = "1";
  }
    bindToolPicklistModalLayout(root);
  input.addEventListener("pointerdown", (event2) => {
    if (event2.button !== 0) return;
        if (root.dataset.value && !root._picklistEditing) {
            beginToolPicklistEdit(root, onChange);
        }
    });
  input.addEventListener("focus", () => {
        openToolPicklist(root);
        filterToolPicklistOptions(root, input.value);
    syncToolPicklistActiveHighlight(root, menu, getToolPicklistActiveHighlightOptions(root, input));
    });
  input.addEventListener("input", () => {
    if (!root.classList.contains("is-open")) openToolPicklist(root);
        filterToolPicklistOptions(root, input.value);
    const highlightOptions = getToolPicklistActiveHighlightOptions(root, input);
    syncToolPicklistActiveHighlight(root, menu, {
      preferSelected: false,
      allowFirstFallback: highlightOptions.allowFirstFallback
    });
        const selected = parts.find((p) => p.id === root.dataset.value);
    const query = input.value;
    const stillMatches = selected && toolPicklistPartMatchesQuery(selected, query);
        if (root.dataset.value && !stillMatches) {
      root.dataset.value = "";
            getToolPicklistOptions(root).forEach((btn) => {
        btn.classList.remove("is-selected");
        btn.setAttribute("aria-selected", "false");
            });
        }
    const liveChange = root._picklistOnChange || onChange;
    if (root._picklistLiveOnInput && liveChange) liveChange();
    });
  input.addEventListener("keydown", (event2) => {
    if (event2.key === "Escape") {
      event2.stopPropagation();
            revertToolPicklistIfAborted(root);
            closeAllToolPicklists();
            input.blur();
            return;
        }
    if (event2.key === "ArrowDown" || event2.key === "ArrowUp") {
      event2.preventDefault();
      if (!root.classList.contains("is-open")) {
                openToolPicklist(root);
                filterToolPicklistOptions(root, input.value);
            }
      if (event2.key === "ArrowDown") {
                moveToolPicklistActive(root, menu, 1);
            } else {
                moveToolPicklistActive(root, menu, -1);
            }
            return;
        }
    if (event2.key === "Enter") {
      if (!root.classList.contains("is-open")) {
                openToolPicklist(root);
                filterToolPicklistOptions(root, input.value);
        syncToolPicklistActiveHighlight(root, menu, getToolPicklistActiveHighlightOptions(root, input));
                return;
            }
      const active = menu.querySelector(".tool-picklist-option.is-active:not(.is-filtered-out)");
            if (active) {
        event2.preventDefault();
        const activeParts = root._picklistParts || parts;
        const activeOnChange = root._picklistOnChange || onChange;
                commitToolPicklistOption(root, activeParts, active, activeOnChange);
            }
        }
    });
    if (chevron) {
    chevron.addEventListener("click", (event2) => {
      event2.stopPropagation();
      if (root.classList.contains("is-open")) {
                closeAllToolPicklists();
                input.blur();
            } else {
                input.focus();
            }
        });
    }
}
function updateBottleneckChart() {
  const cpuPick = document.getElementById("bottleneck-cpu-pick");
  const gpuPick = document.getElementById("bottleneck-gpu-pick");
  const cpuBar = document.getElementById("bottleneck-cpu-bar");
  const gpuBar = document.getElementById("bottleneck-gpu-bar");
  const cpuPctEl = document.getElementById("bottleneck-cpu-pct");
  const gpuPctEl = document.getElementById("bottleneck-gpu-pct");
  if (!cpuPick || !gpuPick || !cpuBar || !gpuBar || !cpuPctEl || !gpuPctEl) return;
    const cpu = bottleneckCpus.find((p) => p.id === cpuPick.dataset.value);
    const gpu = bottleneckGpus.find((p) => p.id === gpuPick.dataset.value);
    if (!cpu || !gpu) {
    cpuBar.style.width = "0%";
    gpuBar.style.width = "0%";
    cpuPctEl.textContent = "0%";
    gpuPctEl.textContent = "0%";
        updateBottleneckRecommendation(null, null, { cpuPct: 0, gpuPct: 0 });
        return;
    }
    const bottleneckResult = calculateBottleneck(cpu.score, gpu.score, getBottleneckResolutionKey());
  const { cpuPct, gpuPct } = bottleneckResult;
    cpuBar.style.width = `${cpuPct}%`;
    gpuBar.style.width = `${gpuPct}%`;
    cpuPctEl.textContent = `${cpuPct}%`;
    gpuPctEl.textContent = `${gpuPct}%`;
    updateBottleneckRecommendation(cpu, gpu, bottleneckResult);
}
function parseDpiValue(raw) {
  const normalized = String(raw || "").trim().replace(",", ".");
    if (!normalized) return null;
    const value = Number(normalized);
    if (!Number.isFinite(value) || value <= 0) return null;
    return value;
}
function sanitizeToolNumericInput(raw, { allowDecimal = false } = {}) {
  const str = String(raw ?? "");
  let out = "";
    let hasDot = false;
    for (let i = 0; i < str.length; i += 1) {
        const ch = str[i];
    if (ch >= "0" && ch <= "9") {
            out += ch;
            continue;
        }
    if (ch === "-") {
            if (out.length === 0) out += ch;
            continue;
        }
    if (allowDecimal && (ch === "." || ch === ",") && !hasDot) {
      out += ".";
            hasDot = true;
        }
    }
    return out;
}
function bindNumericToolFieldLiveUpdate(input, handler, options = {}) {
    if (!input || !handler) return;
    const invokeHandler = () => {
        const activeHandler = input._toolNumericLiveHandler || handler;
        if (activeHandler) activeHandler();
    };
    const onInput = () => {
        const prev = input.value;
        const next = sanitizeToolNumericInput(prev, options);
        if (next !== prev) {
            const pos = input.selectionStart;
            input.value = next;
      const newPos = Math.max(0, Math.min(typeof pos === "number" ? pos : next.length, next.length));
            try {
                input.setSelectionRange(newPos, newPos);
      } catch {
      }
        }
        invokeHandler();
    };
  if (input.dataset.toolNumericLiveBound === "1") {
    input._toolNumericLiveHandler = handler;
    return;
  }
  input.dataset.toolNumericLiveBound = "1";
  input._toolNumericLiveHandler = handler;
  input.addEventListener("input", onInput);
  input.addEventListener("change", invokeHandler);
  input.addEventListener("paste", () => requestAnimationFrame(invokeHandler));
}
function sensitivityFeelLabel(cm360) {
  if (cm360 == null || !Number.isFinite(cm360)) return "\u2014";
  if (cm360 < 30) return "High sens";
  if (cm360 <= 50) return "Medium sens";
  return "Slow sens";
}
function sensFmt(n, digits = 4) {
  if (!Number.isFinite(n)) return "\u2014";
    const fixed = n.toFixed(digits);
  return fixed.replace(/\.?0+$/, "");
}
const SENS_RESULT_PLACEHOLDER = "0.00";
const TOOL_RESULT_EMPTY = "\u2014";
function isCompleteToolStat(value) {
  const text = String(value ?? "").trim();
  return Boolean(text) && text !== TOOL_RESULT_EMPTY;
}
function resetSensitivityResults() {
  const resultEl = document.getElementById("sens-result-value");
  const edpiEl = document.getElementById("sens-edpi-from");
  const cm360El = document.getElementById("sens-cm360");
  const feelEl = document.getElementById("sens-feel");
  if (resultEl) {
    resultEl.textContent = SENS_RESULT_PLACEHOLDER;
    delete resultEl.dataset.sensResultReady;
  }
  if (edpiEl) edpiEl.textContent = "\u2014";
  if (cm360El) cm360El.textContent = "\u2014";
  if (feelEl) feelEl.textContent = "\u2014";
  syncToolResultCopyButton("sens-result-value", "sens-result-copy-btn");
}
function updateSensitivityConversion() {
  const fromPick = document.getElementById("sens-from-pick");
  const toPick = document.getElementById("sens-to-pick");
  const valueInput = document.getElementById("sens-from-value");
  const fromDpiInput = document.getElementById("sens-from-dpi");
  const toDpiInput = document.getElementById("sens-to-dpi");
  const resultEl = document.getElementById("sens-result-value");
  const edpiEl = document.getElementById("sens-edpi-from");
  const cm360El = document.getElementById("sens-cm360");
  const feelEl = document.getElementById("sens-feel");
  if (!fromPick || !toPick || !valueInput || !resultEl) return;
    const fromGame = getSensGameFromPick(fromPick);
    const toGame = getSensGameFromPick(toPick);
    const fromSens = parseDecimalInput(valueInput.value);
    const fromDpiRaw = fromDpiInput ? parseDpiValue(fromDpiInput.value) : null;
    const toDpiRaw = toDpiInput ? parseDpiValue(toDpiInput.value) : null;
    if (!fromGame || !toGame) {
    resetSensitivityResults();
        return;
    }
    if (!Number.isFinite(fromSens) || fromSens <= 0) {
    resetSensitivityResults();
        return;
    }
    if (fromDpiRaw == null) {
    resetSensitivityResults();
        return;
    }
    if (toDpiRaw == null) {
    resetSensitivityResults();
        return;
    }
    const fromDpi = fromDpiRaw;
    const toDpi = toDpiRaw;
    let toSensRaw = convertSensitivity(fromSens, fromGame, toGame, fromDpi, toDpi);
    if (toSensRaw == null || !Number.isFinite(toSensRaw)) {
    resetSensitivityResults();
        return;
    }
    if (toSensRaw < 0 && toSensRaw > -1e-9) toSensRaw = 0;
    if (toSensRaw < 0) {
    resetSensitivityResults();
        return;
    }
    const toSens = snapToSensStep(toSensRaw, toGame.sens && toGame.sens.step);
    const edpiFrom = fromSens * fromDpi;
    const fromDpc = gameDpc(fromGame, fromSens);
    let cm360 = fromDpc != null ? cm360FromDpc(fromDpc, fromDpi) : null;
    if (cm360 == null) cm360 = calculateGameCm360Value(toGame, toSens, toDpi);
    const resultText = formatConvertedSensitivity(toSens, toGame);
    const edpiText = sensFmt(edpiFrom, 2);
    const cmText = formatCm360Number(cm360);
    const feel = sensitivityFeelLabel(cm360);
    if (!isCompleteToolStat(resultText) || !isCompleteToolStat(edpiText) || !isCompleteToolStat(cmText) || !isCompleteToolStat(feel)) {
    resetSensitivityResults();
        return;
    }
    resultEl.textContent = resultText;
  resultEl.dataset.sensResultReady = "1";
    if (edpiEl) edpiEl.textContent = edpiText;
    if (cm360El) cm360El.textContent = cmText;
    if (feelEl) feelEl.textContent = feel;
  syncToolResultCopyButton("sens-result-value", "sens-result-copy-btn");
}
function initSensitivityConverter() {
    initToolPicklistDismiss();
    const onChange = () => updateSensitivityConversion();
    const picklistGames = buildSensGamePicklistParts();
  initGameToolPicklist(document.getElementById("sens-from-pick"), picklistGames, { onChange });
  initGameToolPicklist(document.getElementById("sens-to-pick"), picklistGames, { onChange });
  const valueInput = document.getElementById("sens-from-value");
  const fromDpiInput = document.getElementById("sens-from-dpi");
  const toDpiInput = document.getElementById("sens-to-dpi");
    bindNumericToolFieldLiveUpdate(valueInput, onChange, { allowDecimal: true });
    bindNumericToolFieldLiveUpdate(fromDpiInput, onChange);
    bindNumericToolFieldLiveUpdate(toDpiInput, onChange);
  const swapBtn = document.getElementById("sens-swap-btn");
  if (swapBtn && swapBtn.dataset.sensSwapBound !== "1") {
    swapBtn.dataset.sensSwapBound = "1";
    swapBtn.addEventListener("click", swapSensitivityGamesAndDpi);
  }
    updateSensitivityConversion();
}
const EDPI_RESULT_PLACEHOLDER = "0.00";
function resetEdpiResults() {
  const resultEl = document.getElementById("edpi-result-value");
  const gameLabel = document.getElementById("edpi-game-label");
  const formulaEl = document.getElementById("edpi-formula");
  const cm360El = document.getElementById("edpi-cm360");
  const feelEl = document.getElementById("edpi-feel");
  if (resultEl) {
    resultEl.textContent = EDPI_RESULT_PLACEHOLDER;
    delete resultEl.dataset.edpiResultReady;
  }
  if (gameLabel) gameLabel.textContent = "";
  if (formulaEl) formulaEl.textContent = "\u2014";
  if (cm360El) cm360El.textContent = "\u2014";
  if (feelEl) feelEl.textContent = "\u2014";
  syncToolResultCopyButton("edpi-result-value", "edpi-result-copy-btn");
}
function updateEdpiCalculation() {
  const gamePick = document.getElementById("edpi-game-pick");
  const sensInput = document.getElementById("edpi-sens-value");
  const dpiInput = document.getElementById("edpi-dpi-value");
  const resultEl = document.getElementById("edpi-result-value");
  const gameLabel = document.getElementById("edpi-game-label");
  const formulaEl = document.getElementById("edpi-formula");
  const cm360El = document.getElementById("edpi-cm360");
  const feelEl = document.getElementById("edpi-feel");
  if (!sensInput || !dpiInput || !resultEl) return;
    const game = gamePick ? getSensGameFromPick(gamePick) : null;
    const sens = parseDecimalInput(sensInput.value);
    const dpiRaw = parseDpiValue(dpiInput.value);
    if (!game || dpiRaw == null || !Number.isFinite(sens) || sens <= 0) {
    resetEdpiResults();
        return;
    }
    const dpi = dpiRaw;
    const edpi = sens * dpi;
    const cm360 = calculateGameCm360Value(game, sens, dpi);
    const resultText = sensFmt(edpi, 2);
    const formulaText = `${Math.round(dpi)} \xD7 ${sensFmt(sens, 5)}`;
    const cmText = formatCm360Number(cm360);
    const feel = sensitivityFeelLabel(cm360);
    if (!isCompleteToolStat(resultText) || !isCompleteToolStat(formulaText) || !isCompleteToolStat(cmText) || !isCompleteToolStat(feel) || !isCompleteToolStat(game.name)) {
    resetEdpiResults();
        return;
    }
    resultEl.textContent = resultText;
  resultEl.dataset.edpiResultReady = "1";
  if (gameLabel) gameLabel.textContent = game.name;
  if (formulaEl) formulaEl.textContent = formulaText;
    if (cm360El) cm360El.textContent = cmText;
    if (feelEl) feelEl.textContent = feel;
  syncToolResultCopyButton("edpi-result-value", "edpi-result-copy-btn");
    }
function initEdpiCalculator() {
    initToolPicklistDismiss();
    const onChange = () => updateEdpiCalculation();
    const picklistGames = buildSensGamePicklistParts();
  initGameToolPicklist(document.getElementById("edpi-game-pick"), picklistGames, { onChange });
  const sensInput = document.getElementById("edpi-sens-value");
  const dpiInput = document.getElementById("edpi-dpi-value");
    bindNumericToolFieldLiveUpdate(sensInput, onChange, { allowDecimal: true });
    bindNumericToolFieldLiveUpdate(dpiInput, onChange);
    updateEdpiCalculation();
}
const REACTION_TIME_STORAGE_KEY = "cafe-reaction-time-scores-v1";
const REACTION_TIME_MIN_DELAY_MS = 1e3;
const REACTION_TIME_MAX_DELAY_MS = 5500;
const REACTION_TIME_MAX_SAVED = 50;
const REACTION_TIME_COLORS_KEY = "cafe-reaction-time-colors-v1";
const REACTION_TIME_COLOR_STATES = ["wait", "go", "result", "early"];
const REACTION_TIME_DEFAULT_PANEL_COLORS = {
  wait: "#b33030",
  go: "#3d9a4a",
  result: "#2471a3",
  early: "#b33030"
};
let reactionTimeSettingsCloseTimer = null;
function reactionTimeNormalizeHex(value, fallback) {
  if (typeof value !== "string") return fallback;
  let hex = value.trim().toLowerCase();
  if (!hex.startsWith("#")) hex = `#${hex}`;
  if (/^#[0-9a-f]{3}$/.test(hex)) {
    hex = `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
  }
  return /^#[0-9a-f]{6}$/.test(hex) ? hex : fallback;
}
function reactionTimeHexToRgb(hex) {
  const norm = reactionTimeNormalizeHex(hex, "#000000");
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16)
  };
}
function reactionTimeRgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${[clamp(r), clamp(g), clamp(b)]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("")}`;
}
function reactionTimeMixHex(baseHex, mixHex, amount) {
  const a = reactionTimeHexToRgb(baseHex);
  const b = reactionTimeHexToRgb(mixHex);
  const t = Math.max(0, Math.min(1, amount));
  return reactionTimeRgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t
  );
}
function reactionTimeReadableText(hex) {
  const { r, g, b } = reactionTimeHexToRgb(hex);
  const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return l > 0.62 ? "#0f172a" : "#ffffff";
}
function reactionTimeDeriveStateColors(bgHex) {
  const bg = reactionTimeNormalizeHex(bgHex, "#131317");
  return {
    bg,
    border: reactionTimeMixHex(bg, "#ffffff", 0.14),
    fg: reactionTimeReadableText(bg)
  };
}
function reactionTimeDefaultColorTheme() {
  const theme = Object.create(null);
  REACTION_TIME_COLOR_STATES.forEach((state) => {
    theme[state] = reactionTimeDeriveStateColors(REACTION_TIME_DEFAULT_PANEL_COLORS[state]);
  });
  return theme;
}
function loadReactionTimeColors() {
  const theme = reactionTimeDefaultColorTheme();
  try {
    const raw = localStorage.getItem(REACTION_TIME_COLORS_KEY);
    if (!raw) return theme;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return theme;
    REACTION_TIME_COLOR_STATES.forEach((state) => {
      const entry = parsed[state];
      if (entry && typeof entry.bg === "string") {
        theme[state] = reactionTimeDeriveStateColors(entry.bg);
      }
    });
  } catch {
    return theme;
  }
  return theme;
}
function reactionTimeColorStateFromInput(input) {
  if (!input) return "";
  const fromData = input.dataset.reactionColorState;
  if (fromData && REACTION_TIME_COLOR_STATES.includes(fromData)) return fromData;
  const fromId = String(input.id || "").replace("reaction-time-color-", "");
  return REACTION_TIME_COLOR_STATES.includes(fromId) ? fromId : "";
}
function saveReactionTimeColors(theme) {
  const payload = Object.create(null);
  REACTION_TIME_COLOR_STATES.forEach((state) => {
    const bg = theme[state]?.bg ?? REACTION_TIME_DEFAULT_PANEL_COLORS[state];
    payload[state] = { bg: reactionTimeNormalizeHex(bg, REACTION_TIME_DEFAULT_PANEL_COLORS[state]) };
  });
  try {
    localStorage.setItem(REACTION_TIME_COLORS_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}
function persistReactionTimeColorsFromInputs() {
  const theme = getReactionTimeColorTheme();
  let touched = false;
  const modal = document.getElementById("reaction-time-settings-modal");
  const scope = modal || document.getElementById("page-reaction-time") || document;
  scope.querySelectorAll(".reaction-time-color-input").forEach((input) => {
    const state = reactionTimeColorStateFromInput(input);
    if (!state) return;
    const bg = reactionTimeNormalizeHex(input.value, REACTION_TIME_DEFAULT_PANEL_COLORS[state]);
    input.value = bg;
    theme[state] = reactionTimeDeriveStateColors(bg);
    touched = true;
  });
  if (!touched) return theme;
  commitReactionTimeColorTheme(theme);
  return theme;
}
function getReactionTimeColorTheme() {
  if (!window.__reactionTimeColorTheme) {
    window.__reactionTimeColorTheme = loadReactionTimeColors();
  }
  return window.__reactionTimeColorTheme;
}
function commitReactionTimeColorTheme(theme) {
  window.__reactionTimeColorTheme = theme;
  saveReactionTimeColors(theme);
  applyReactionTimeTheme(theme);
}
function refreshReactionTimeColorThemeFromStorage() {
  const theme = loadReactionTimeColors();
  window.__reactionTimeColorTheme = theme;
  syncReactionTimeColorInputs(theme);
  applyReactionTimeTheme(theme);
  return theme;
}
function applyReactionTimeTheme(theme) {
  const arena = document.getElementById("reaction-time-arena");
  if (!arena || !theme) return;
  arena.style.removeProperty("--rt-idle-bg");
  arena.style.removeProperty("--rt-idle-border");
  arena.style.removeProperty("--rt-idle-fg");
  REACTION_TIME_COLOR_STATES.forEach((state) => {
    const colors = theme[state];
    if (!colors) return;
    arena.style.setProperty(`--rt-${state}-bg`, colors.bg);
    arena.style.setProperty(`--rt-${state}-border`, colors.border);
    arena.style.setProperty(`--rt-${state}-fg`, colors.fg);
  });
}
function syncReactionTimeColorInputs(theme) {
  REACTION_TIME_COLOR_STATES.forEach((state) => {
    const input = document.getElementById(`reaction-time-color-${state}`);
    if (!input || !theme[state]) return;
    input.value = theme[state].bg;
  });
}
function syncReactionTimeSettingsModalUi() {
  syncReactionTimeColorInputs(getReactionTimeColorTheme());
}
window.closeReactionTimeSettingsModal = function closeReactionTimeSettingsModal() {
  const modal = document.getElementById("reaction-time-settings-modal");
  const openBtn = document.getElementById("reaction-time-settings-open");
  if (!modal) return;
  if (modal.classList.contains("is-open")) persistReactionTimeColorsFromInputs();
  if (modal.classList.contains("hidden")) return;
  clearTimeout(reactionTimeSettingsCloseTimer);
  reactionTimeSettingsCloseTimer = null;
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("settings-modal-open");
  openBtn?.setAttribute("aria-expanded", "false");
  const closeDelay = typeof isReducedMotionEnabled === "function" && isReducedMotionEnabled() ? 0 : MOTION_MS;
  reactionTimeSettingsCloseTimer = setTimeout(() => {
    modal.classList.add("hidden");
    reactionTimeSettingsCloseTimer = null;
  }, closeDelay);
};
function removeOrphanReactionTimeSettingsModals() {
  const page = document.getElementById("page-reaction-time");
  const inPage = page?.querySelector("#reaction-time-settings-modal");
  const keep =
    inPage || document.querySelector("#page-reaction-time #reaction-time-settings-modal") || document.getElementById("reaction-time-settings-modal");
  document.querySelectorAll("#reaction-time-settings-modal").forEach((node) => {
    if (keep && node !== keep) node.remove();
  });
}
function bindReactionTimeColorInputs(modal, signal) {
  if (!modal) return;
  const onColorPick = (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.classList.contains("reaction-time-color-input")) return;
    if (!modal.contains(input)) return;
    const state = reactionTimeColorStateFromInput(input);
    if (!state) return;
    const theme = getReactionTimeColorTheme();
    const bg = reactionTimeNormalizeHex(input.value, REACTION_TIME_DEFAULT_PANEL_COLORS[state]);
    input.value = bg;
    theme[state] = reactionTimeDeriveStateColors(bg);
    commitReactionTimeColorTheme(theme);
  };
  const opts = signal ? { signal } : undefined;
  modal.addEventListener("input", onColorPick, opts);
  modal.addEventListener("change", onColorPick, opts);
}
function initReactionTimeSettingsModal(mountSignal) {
  removeOrphanReactionTimeSettingsModals();
  const modal = document.getElementById("reaction-time-settings-modal");
  const openBtn = document.getElementById("reaction-time-settings-open");
  const closeBtn = document.getElementById("reaction-time-settings-close");
  const backdrop = document.getElementById("reaction-time-settings-backdrop");
  const defaultsBtn = document.getElementById("reaction-time-colors-default");
  if (!modal || !openBtn) return;
  const signal = mountSignal || undefined;
  const open = () => {
    if (openBtn.disabled) return;
    clearTimeout(reactionTimeSettingsCloseTimer);
    reactionTimeSettingsCloseTimer = null;
    portalAppModalToBody(modal);
    syncReactionTimeSettingsModalUi();
    modal.classList.remove("hidden");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("settings-modal-open");
    if (typeof isReducedMotionEnabled !== "function" || !isReducedMotionEnabled()) void modal.offsetHeight;
    modal.classList.add("is-open");
    openBtn.setAttribute("aria-expanded", "true");
    closeBtn?.focus();
  };
  const close = () => {
    persistReactionTimeColorsFromInputs();
    window.closeReactionTimeSettingsModal();
  };
  openBtn.addEventListener("click", open, signal ? { signal } : undefined);
  closeBtn?.addEventListener("click", close, signal ? { signal } : undefined);
  backdrop?.addEventListener("click", close, signal ? { signal } : undefined);
  modal.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") close();
    },
    signal ? { signal } : undefined
  );
  bindReactionTimeColorInputs(modal, signal);
  defaultsBtn?.addEventListener(
    "click",
    () => {
      const defaults = reactionTimeDefaultColorTheme();
      const theme = getReactionTimeColorTheme();
      REACTION_TIME_COLOR_STATES.forEach((state) => {
        theme[state] = defaults[state];
      });
      commitReactionTimeColorTheme(theme);
      syncReactionTimeColorInputs(theme);
    },
    signal ? { signal } : undefined
  );
}
const REACTION_TIME_POP_MEAN_MS = 273;
const REACTION_TIME_POP_SIGMA_MS = 47;
const REACTION_TIME_CHART_MIN_MS = 130;
const REACTION_TIME_CHART_MAX_MS = 470;
const REACTION_TIME_CHART_BIN_MS = 10;
function reactionTimeNormalPdf(x, mu, sigma) {
  const z = (x - mu) / sigma;
  return (Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI)));
}
function msToReactionChartX(ms, plotX, plotW) {
  const span = REACTION_TIME_CHART_MAX_MS - REACTION_TIME_CHART_MIN_MS;
  const t = (ms - REACTION_TIME_CHART_MIN_MS) / span;
  return plotX + Math.max(0, Math.min(1, t)) * plotW;
}
function cafeThemeAccentHex() {
  const fromApi = window.CafeTheme?.accentColor?.();
  if (fromApi) return fromApi;
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--theme-accent-500").trim();
  return accent || "#ff1e43";
}
function reactionTimeScoreColor(ms) {
  if (ms <= 220) return "#4caf50";
  if (ms <= 280) return "#94a3b8";
  if (ms <= 340) return "#f59e0b";
  return cafeThemeAccentHex();
}
function renderReactionTimeDistributionChart(avgMs) {
  const svg = document.getElementById("reaction-time-distribution-svg");
  if (!svg) return;
  const w = 560;
  const h = 168;
  const pad = { l: 36, r: 16, t: 22, b: 28 };
  const plotW = w - pad.l - pad.r;
  const plotH = h - pad.t - pad.b;
  const bins = [];
  let peak = 0;
  for (let ms = REACTION_TIME_CHART_MIN_MS; ms <= REACTION_TIME_CHART_MAX_MS; ms += REACTION_TIME_CHART_BIN_MS) {
    const density = reactionTimeNormalPdf(ms, REACTION_TIME_POP_MEAN_MS, REACTION_TIME_POP_SIGMA_MS);
    bins.push({ ms, density });
    if (density > peak) peak = density;
  }
  const barW = plotW / bins.length;
  const parts = [
    `<rect width="${w}" height="${h}" fill="transparent"/>`,
    `<line x1="${pad.l}" y1="${pad.t + plotH}" x2="${pad.l + plotW}" y2="${pad.t + plotH}" stroke="#26262b" stroke-width="1"/>`
  ];
  bins.forEach((bin, i) => {
    const barH = peak > 0 ? (bin.density / peak) * (plotH - 6) : 0;
    const x = pad.l + i * barW;
    const y = pad.t + plotH - barH;
    parts.push(
      `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(barW - 0.75).toFixed(2)}" height="${barH.toFixed(2)}" fill="#3f3f46" rx="1"/>`
    );
  });
  const medianX = msToReactionChartX(REACTION_TIME_POP_MEAN_MS, pad.l, plotW);
  parts.push(
    `<line x1="${medianX.toFixed(2)}" y1="${pad.t}" x2="${medianX.toFixed(2)}" y2="${pad.t + plotH}" stroke="#64748b" stroke-width="1" stroke-dasharray="4 3"/>`,
    `<text x="${medianX.toFixed(2)}" y="${h - 8}" text-anchor="middle" fill="#64748b" font-size="10" font-family="inherit">273</text>`
  );
  for (let tick = 150; tick <= 450; tick += 100) {
    if (tick === 273) continue;
    const tx = msToReactionChartX(tick, pad.l, plotW);
    parts.push(
      `<text x="${tx.toFixed(2)}" y="${h - 8}" text-anchor="middle" fill="#64748b" font-size="10" font-family="inherit">${tick}</text>`
    );
  }
  if (avgMs != null) {
    const userX = msToReactionChartX(avgMs, pad.l, plotW);
    const accent = cafeThemeAccentHex();
    parts.push(
      `<line x1="${userX.toFixed(2)}" y1="${pad.t}" x2="${userX.toFixed(2)}" y2="${pad.t + plotH}" stroke="${accent}" stroke-width="2"/>`,
      `<text x="${userX.toFixed(2)}" y="10" text-anchor="middle" dominant-baseline="hanging" fill="${accent}" font-size="10" font-weight="600" font-family="inherit">YOU ${avgMs}</text>`
    );
    svg.setAttribute(
      "aria-label",
      `Typical reaction speed distribution with your average at ${avgMs} milliseconds`
    );
  } else {
    svg.setAttribute("aria-label", "Typical human reaction speed distribution");
  }
  svg.innerHTML = parts.join("");
}
function reactionTimeNiceAxisBounds(min, max) {
  const span = Math.max(40, max - min);
  const step = span <= 80 ? 20 : span <= 160 ? 40 : span <= 320 ? 50 : 100;
  const ymin = Math.floor((min - step * 0.5) / step) * step;
  const ymax = Math.ceil((max + step * 0.5) / step) * step;
  return { ymin: Math.max(80, ymin), ymax: Math.max(ymin + step, ymax), step };
}
function reactionTimeHistoryTicks(ymin, ymax, step) {
  const ticks = [];
  for (let v = ymin; v <= ymax + step * 0.001; v += step) ticks.push(Math.round(v));
  return ticks;
}
function reactionTimeHistoryY(ms, ymin, ymax, padT, plotH) {
  const span = ymax - ymin;
  const t = span > 0 ? (ms - ymin) / span : 0.5;
  return padT + plotH - Math.max(0, Math.min(1, t)) * plotH;
}
function reactionTimeHistoryX(index, count, padL, plotW) {
  if (count <= 1) return padL + plotW / 2;
  return padL + (index / (count - 1)) * plotW;
}
const REACTION_TIME_HISTORY_EMPTY_AXIS = { ymin: 180, ymax: 360, step: 40 };
function renderReactionTimeHistoryChart(scores) {
  const svg = document.getElementById("reaction-time-history-svg");
  if (!svg) return;
  const w = 560;
  const h = 168;
  const pad = { l: 40, r: 12, t: 14, b: 28 };
  const plotW = w - pad.l - pad.r;
  const plotH = h - pad.t - pad.b;
  const slots = Math.min(scores.length, 40);
  const slice = scores.slice(-slots);
  const axis =
    slice.length > 0
      ? reactionTimeNiceAxisBounds(Math.min(...slice), Math.max(...slice))
      : REACTION_TIME_HISTORY_EMPTY_AXIS;
  const ticks = reactionTimeHistoryTicks(axis.ymin, axis.ymax, axis.step);
  const parts = [
    `<rect width="${w}" height="${h}" fill="transparent"/>`,
    `<line x1="${pad.l}" y1="${pad.t + plotH}" x2="${pad.l + plotW}" y2="${pad.t + plotH}" stroke="#26262b" stroke-width="1"/>`,
    `<line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${pad.t + plotH}" stroke="#26262b" stroke-width="1"/>`
  ];
  ticks.forEach((tick) => {
    const y = reactionTimeHistoryY(tick, axis.ymin, axis.ymax, pad.t, plotH);
    parts.push(
      `<line x1="${pad.l}" y1="${y.toFixed(2)}" x2="${pad.l + plotW}" y2="${y.toFixed(2)}" stroke="#1f1f23" stroke-width="1"/>`,
      `<text x="${(pad.l - 6).toFixed(2)}" y="${(y + 3).toFixed(2)}" text-anchor="end" fill="#64748b" font-size="10" font-family="inherit">${tick}</text>`
    );
  });
  const points = slice.map((ms, i) => ({
    ms,
    x: reactionTimeHistoryX(i, slice.length, pad.l, plotW),
    y: reactionTimeHistoryY(ms, axis.ymin, axis.ymax, pad.t, plotH)
  }));
  if (points.length > 1) {
    const polyline = points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
    parts.push(`<polyline points="${polyline}" fill="none" stroke="#475569" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>`);
  }
  const avg = meanReactionTimeMs(scores);
  if (avg != null) {
    const ay = reactionTimeHistoryY(avg, axis.ymin, axis.ymax, pad.t, plotH);
    const accent = cafeThemeAccentHex();
    parts.push(
      `<line x1="${pad.l}" y1="${ay.toFixed(2)}" x2="${pad.l + plotW}" y2="${ay.toFixed(2)}" stroke="${accent}" stroke-width="1.5" stroke-dasharray="5 4" opacity="0.9"/>`
    );
  }
  points.forEach((p, i) => {
    const attempt = scores.length - slice.length + i + 1;
    parts.push(
      `<circle class="reaction-time-chart-point" data-attempt="${attempt}" data-ms="${p.ms}" cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="4" fill="${reactionTimeScoreColor(p.ms)}" stroke="#131317" stroke-width="2" tabindex="-1"/>`
    );
  });
  parts.push(
    `<text x="${(pad.l + plotW / 2).toFixed(2)}" y="${h - 8}" text-anchor="middle" fill="#475569" font-size="10" font-family="inherit">Attempt</text>`,
    `<text x="${(pad.l - 30).toFixed(2)}" y="${(pad.t + plotH / 2).toFixed(2)}" text-anchor="middle" fill="#475569" font-size="10" font-family="inherit" transform="rotate(-90 ${pad.l - 30} ${pad.t + plotH / 2})">ms</text>`
  );
  svg.innerHTML = parts.join("");
  svg.setAttribute(
    "aria-label",
    slice.length
      ? `Line graph of your last ${slice.length} reaction times in milliseconds`
      : "Empty line graph for your reaction times in milliseconds"
  );
}
function renderReactionTimeCharts(scores) {
  const avg = meanReactionTimeMs(scores);
  renderReactionTimeHistoryChart(scores);
  renderReactionTimeDistributionChart(avg);
}
let reactionTimeChartTooltipTarget = null;
function ensureReactionTimeChartTooltip() {
  let tip = document.getElementById("reaction-time-chart-tooltip");
  if (!tip) {
    tip = document.createElement("div");
    tip.id = "reaction-time-chart-tooltip";
    tip.className = "cafe-ui-tooltip reaction-time-chart-tooltip tooltip-closed hidden";
    tip.setAttribute("role", "tooltip");
    tip.setAttribute("aria-hidden", "true");
    document.body.appendChild(tip);
  }
  return tip;
}
function hideReactionTimeChartTooltip() {
  const tip = document.getElementById("reaction-time-chart-tooltip");
  reactionTimeChartTooltipTarget = null;
  hideCafeTooltip(tip);
}
function positionReactionTimeChartTooltip(target) {
  const tip = document.getElementById("reaction-time-chart-tooltip");
  if (!tip || !target) return;
  const rect = target.getBoundingClientRect();
  tip.style.left = `${rect.left + rect.width / 2}px`;
  tip.style.top = `${rect.top - 4}px`;
  tip.style.transform = "translate(-50%, -100%)";
}
function showReactionTimeChartTooltip(target) {
  const tip = ensureReactionTimeChartTooltip();
  const attempt = target.getAttribute("data-attempt") || "";
  const ms = target.getAttribute("data-ms") || "";
  tip.textContent = `Attempt ${attempt}: ${ms} ms`;
  const layout = () => positionReactionTimeChartTooltip(target);
  tip.setAttribute("aria-hidden", "false");
  reactionTimeChartTooltipTarget = target;
  revealCafeTooltip(tip, layout);
}
function bindReactionTimeChartTooltips() {
  const svg = document.getElementById("reaction-time-history-svg");
  if (!svg || svg.dataset.chartTipBound === "1") return;
  svg.dataset.chartTipBound = "1";
  const onPointerOver = (event) => {
    const point = event.target.closest?.(".reaction-time-chart-point");
    if (!point || !svg.contains(point)) {
      if (reactionTimeChartTooltipTarget) hideReactionTimeChartTooltip();
      return;
    }
    if (reactionTimeChartTooltipTarget === point) {
      positionReactionTimeChartTooltip(point);
      return;
    }
    showReactionTimeChartTooltip(point);
  };
  const onPointerOut = (event) => {
    const point = event.target.closest?.(".reaction-time-chart-point");
    if (!point || reactionTimeChartTooltipTarget !== point) return;
    const next = event.relatedTarget;
    if (next && (point === next || point.contains(next))) return;
    hideReactionTimeChartTooltip();
  };
  svg.addEventListener("pointerover", onPointerOver);
  svg.addEventListener("pointerout", onPointerOut);
  svg.addEventListener("pointerleave", hideReactionTimeChartTooltip);
  const onScroll = () => {
    if (!reactionTimeChartTooltipTarget) return;
    positionReactionTimeChartTooltip(reactionTimeChartTooltipTarget);
  };
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  window.addEventListener("resize", onScroll);
  svg._reactionChartTipOver = onPointerOver;
  svg._reactionChartTipOut = onPointerOut;
  svg._reactionChartTipLeave = hideReactionTimeChartTooltip;
  svg._reactionChartTipScroll = onScroll;
}
function unbindReactionTimeChartTooltips() {
  hideReactionTimeChartTooltip();
  const svg = document.getElementById("reaction-time-history-svg");
  if (!svg || svg.dataset.chartTipBound !== "1") return;
  if (svg._reactionChartTipOver) svg.removeEventListener("pointerover", svg._reactionChartTipOver);
  if (svg._reactionChartTipOut) svg.removeEventListener("pointerout", svg._reactionChartTipOut);
  if (svg._reactionChartTipLeave) svg.removeEventListener("pointerleave", svg._reactionChartTipLeave);
  if (svg._reactionChartTipScroll) {
    window.removeEventListener("scroll", svg._reactionChartTipScroll, true);
    window.removeEventListener("resize", svg._reactionChartTipScroll);
  }
  delete svg._reactionChartTipOver;
  delete svg._reactionChartTipOut;
  delete svg._reactionChartTipLeave;
  delete svg._reactionChartTipScroll;
  delete svg.dataset.chartTipBound;
}
function loadReactionTimeScores() {
  try {
    const raw = localStorage.getItem(REACTION_TIME_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((n) => typeof n === "number" && Number.isFinite(n) && n > 0 && n < 6e4);
  } catch {
    return [];
  }
}
function saveReactionTimeScores(scores) {
  try {
    localStorage.setItem(REACTION_TIME_STORAGE_KEY, JSON.stringify(scores.slice(-REACTION_TIME_MAX_SAVED)));
  } catch {
  }
}
function meanReactionTimeMs(scores) {
  if (!scores.length) return null;
  const sum = scores.reduce((acc, n) => acc + n, 0);
  return Math.round(sum / scores.length);
}
function renderReactionTimeStats(scores) {
  const avgEl = document.getElementById("reaction-time-average");
  const attemptsEl = document.getElementById("reaction-time-attempts");
  if (attemptsEl) attemptsEl.textContent = String(scores.length);
  if (!avgEl) return;
  const avg = meanReactionTimeMs(scores);
  avgEl.textContent = avg != null ? `${avg} ms` : "0 ms";
  renderReactionTimeCharts(scores);
}
function syncReactionTimeResetButton(scores) {
  const resetBtn = document.getElementById("reaction-time-reset");
  if (resetBtn) resetBtn.disabled = !scores.length;
}
function setReactionTimeArenaState(arena, primaryEl, secondaryEl, mode, primaryText, secondaryText, scoreMode) {
  arena.classList.remove(
    "reaction-time-arena--idle",
    "reaction-time-arena--wait",
    "reaction-time-arena--go",
    "reaction-time-arena--result",
    "reaction-time-arena--early"
  );
  arena.classList.add(`reaction-time-arena--${mode}`);
  primaryEl.classList.toggle("reaction-time-primary--score", Boolean(scoreMode));
  primaryEl.textContent = primaryText;
  if (secondaryText) {
    secondaryEl.hidden = false;
    secondaryEl.textContent = secondaryText;
  } else {
    secondaryEl.hidden = true;
    secondaryEl.textContent = "";
  }
}
function initReactionTimeTest() {
  if (window.__reactionTimeMounted) return;
  const arena = document.getElementById("reaction-time-arena");
  const primaryEl = document.getElementById("reaction-time-primary");
  const secondaryEl = document.getElementById("reaction-time-secondary");
  if (!arena || !primaryEl || !secondaryEl) return;
  window.__reactionTimeMountAbort?.abort();
  window.__reactionTimeMountAbort = new AbortController();
  const mountSignal = window.__reactionTimeMountAbort.signal;
  refreshReactionTimeColorThemeFromStorage();
  initReactionTimeSettingsModal(mountSignal);
  const scores = loadReactionTimeScores();
  renderReactionTimeStats(scores);
  syncReactionTimeResetButton(scores);
  bindReactionTimeChartTooltips();
  const resetBtn = document.getElementById("reaction-time-reset");
  const settingsOpenBtn = document.getElementById("reaction-time-settings-open");
  const setReactionTimeSettingsEnabled = (enabled) => {
    if (settingsOpenBtn) settingsOpenBtn.disabled = !enabled;
    if (!enabled) window.closeReactionTimeSettingsModal?.();
  };
  let phase = "idle";
  let waitTimer = null;
  let goStamp = 0;
  let goArmed = false;
  let suppressNextArenaClick = false;
  const clearWaitTimer = () => {
    if (waitTimer != null) {
      clearTimeout(waitTimer);
      waitTimer = null;
    }
  };
  const randomWaitMs = () =>
    REACTION_TIME_MIN_DELAY_MS + Math.random() * (REACTION_TIME_MAX_DELAY_MS - REACTION_TIME_MIN_DELAY_MS);
  const toIdle = () => {
    phase = "idle";
    clearWaitTimer();
    goArmed = false;
    goStamp = 0;
    suppressNextArenaClick = false;
    setReactionTimeSettingsEnabled(true);
    setReactionTimeArenaState(arena, primaryEl, secondaryEl, "idle", "Click to start", "", false);
  };
  const armGoStimulus = () => {
    goArmed = false;
    goStamp = 0;
    setReactionTimeArenaState(arena, primaryEl, secondaryEl, "go", "Click!", "", false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (phase !== "go") return;
        goStamp = performance.now();
        goArmed = true;
      });
    });
  };
  const startWait = () => {
    phase = "wait";
    clearWaitTimer();
    setReactionTimeSettingsEnabled(false);
    setReactionTimeArenaState(arena, primaryEl, secondaryEl, "wait", "Wait for green\u2026", "", false);
    waitTimer = setTimeout(() => {
      waitTimer = null;
      if (phase !== "wait") return;
      phase = "go";
      armGoStimulus();
    }, randomWaitMs());
  };
  const showEarly = () => {
    phase = "early";
    goArmed = false;
    clearWaitTimer();
    setReactionTimeSettingsEnabled(true);
    setReactionTimeArenaState(arena, primaryEl, secondaryEl, "early", "Too soon!", "Click to try again", false);
  };
  const showResult = (ms) => {
    phase = "result";
    goArmed = false;
    setReactionTimeSettingsEnabled(true);
    scores.push(ms);
    saveReactionTimeScores(scores);
    renderReactionTimeStats(scores);
    syncReactionTimeResetButton(scores);
    setReactionTimeArenaState(arena, primaryEl, secondaryEl, "result", `${ms} ms`, "Click to continue", true);
  };
  const onResetScores = (event) => {
    event.stopPropagation();
    if (!scores.length) return;
    scores.length = 0;
    saveReactionTimeScores(scores);
    renderReactionTimeStats(scores);
    syncReactionTimeResetButton(scores);
    clearWaitTimer();
    toIdle();
  };
  const recordGoReaction = () => {
    if (phase !== "go" || !goArmed) return false;
    const ms = Math.max(0, Math.round(performance.now() - goStamp));
    showResult(ms);
    return true;
  };
  const onArenaActivate = (event) => {
    if (event.type === "keydown") {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
    }
    if (event.type === "click" && suppressNextArenaClick) {
      suppressNextArenaClick = false;
      return;
    }
    if (phase === "go") {
      recordGoReaction();
      return;
    }
    if (phase === "idle" || phase === "result" || phase === "early") {
      startWait();
      return;
    }
    if (phase === "wait") {
      showEarly();
    }
  };
  const onArenaPointerDown = (event) => {
    if (event.button !== 0) return;
    if (phase === "go" && goArmed) {
      event.preventDefault();
      if (recordGoReaction()) suppressNextArenaClick = true;
    }
  };
  arena.addEventListener("pointerdown", onArenaPointerDown, { signal: mountSignal });
  arena.addEventListener("click", onArenaActivate);
  arena.addEventListener("keydown", onArenaActivate);
  if (resetBtn) resetBtn.addEventListener("click", onResetScores);
  const teardown = () => {
    clearWaitTimer();
    unbindReactionTimeChartTooltips();
    window.closeReactionTimeSettingsModal?.();
    window.__reactionTimeMountAbort?.abort();
    window.__reactionTimeMountAbort = undefined;
    const settingsModal = document.getElementById("reaction-time-settings-modal");
    if (settingsModal?.parentNode === document.body) settingsModal.remove();
    window.__reactionTimeColorTheme = undefined;
    arena.removeEventListener("pointerdown", onArenaPointerDown);
    arena.removeEventListener("click", onArenaActivate);
    arena.removeEventListener("keydown", onArenaActivate);
    if (resetBtn) resetBtn.removeEventListener("click", onResetScores);
    REACTION_TIME_COLOR_STATES.forEach((state) => {
      arena.style.removeProperty(`--rt-${state}-bg`);
      arena.style.removeProperty(`--rt-${state}-border`);
      arena.style.removeProperty(`--rt-${state}-fg`);
    });
    window.__reactionTimeMounted = false;
    window.teardownReactionTimePage = undefined;
    toIdle();
  };
  window.teardownReactionTimePage = teardown;
  window.__reactionTimeMounted = true;
  toIdle();
}
const CPS_TESTER_STORAGE_KEY = "cafe-cps-scores-v1";
const CPS_TESTER_DURATION_KEY = "cafe-cps-duration-v1";
const CPS_TESTER_MAX_SAVED = 50;
const CPS_TESTER_DEFAULT_DURATION_SEC = 5;
const CPS_TESTER_DURATION_OPTIONS = [1, 2, 5, 10, 15, 30, 60];
const CPS_TESTER_RESULT_COOLDOWN_MS = 2000;
const CPS_TESTER_PREP_SECONDS = 3;
let cpsTesterSettingsCloseTimer = null;
function loadCpsTesterDurationSec() {
  try {
    const raw = localStorage.getItem(CPS_TESTER_DURATION_KEY);
    const n = Number(raw);
    if (CPS_TESTER_DURATION_OPTIONS.includes(n)) return n;
  } catch {
  }
  return CPS_TESTER_DEFAULT_DURATION_SEC;
}
function saveCpsTesterDurationSec(sec) {
  try {
    localStorage.setItem(CPS_TESTER_DURATION_KEY, String(sec));
  } catch {
  }
}
window.closeCpsTesterSettingsModal = function closeCpsTesterSettingsModal() {
  const modal = document.getElementById("cps-tester-settings-modal");
  const openBtn = document.getElementById("cps-tester-settings-open");
  if (!modal) return;
  if (modal.classList.contains("hidden")) return;
  clearTimeout(cpsTesterSettingsCloseTimer);
  cpsTesterSettingsCloseTimer = null;
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("settings-modal-open");
  openBtn?.setAttribute("aria-expanded", "false");
  const closeDelay = typeof isReducedMotionEnabled === "function" && isReducedMotionEnabled() ? 0 : MOTION_MS;
  cpsTesterSettingsCloseTimer = setTimeout(() => {
    modal.classList.add("hidden");
    cpsTesterSettingsCloseTimer = null;
  }, closeDelay);
};
function removeOrphanCpsTesterSettingsModals() {
  const page = document.getElementById("page-cps-tester");
  const inPage = page?.querySelector("#cps-tester-settings-modal");
  const keep =
    inPage || document.querySelector("#page-cps-tester #cps-tester-settings-modal") || document.getElementById("cps-tester-settings-modal");
  document.querySelectorAll("#cps-tester-settings-modal").forEach((node) => {
    if (keep && node !== keep) node.remove();
  });
}
function initCpsTesterSettingsModal(mountSignal, beforeOpen, onClosePersist) {
  removeOrphanCpsTesterSettingsModals();
  const modal = document.getElementById("cps-tester-settings-modal");
  const openBtn = document.getElementById("cps-tester-settings-open");
  const closeBtn = document.getElementById("cps-tester-settings-close");
  const backdrop = document.getElementById("cps-tester-settings-backdrop");
  if (!modal || !openBtn) return;
  const signal = mountSignal || undefined;
  const open = () => {
    if (openBtn.disabled) return;
    clearTimeout(cpsTesterSettingsCloseTimer);
    cpsTesterSettingsCloseTimer = null;
    portalAppModalToBody(modal);
    beforeOpen?.();
    modal.classList.remove("hidden");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("settings-modal-open");
    if (typeof isReducedMotionEnabled !== "function" || !isReducedMotionEnabled()) void modal.offsetHeight;
    modal.classList.add("is-open");
    openBtn.setAttribute("aria-expanded", "true");
    closeBtn?.focus();
  };
  const close = () => {
    onClosePersist?.();
    window.closeCpsTesterSettingsModal();
  };
  openBtn.addEventListener("click", open, signal ? { signal } : undefined);
  closeBtn?.addEventListener("click", close, signal ? { signal } : undefined);
  backdrop?.addEventListener("click", close, signal ? { signal } : undefined);
  modal.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") close();
    },
    signal ? { signal } : undefined
  );
}
function loadCpsTesterScores() {
  try {
    const raw = localStorage.getItem(CPS_TESTER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && typeof entry.cps === "number" && Number.isFinite(entry.cps))
      .slice(-CPS_TESTER_MAX_SAVED);
  } catch {
    return [];
  }
}
function saveCpsTesterScores(scores) {
  try {
    localStorage.setItem(CPS_TESTER_STORAGE_KEY, JSON.stringify(scores.slice(-CPS_TESTER_MAX_SAVED)));
  } catch {
  }
}
function formatCpsValue(cps) {
  const n = Number(cps);
  if (!Number.isFinite(n)) return "—";
  return n.toFixed(1);
}
function renderCpsTesterStats(scores) {
  const bestEl = document.getElementById("cps-tester-best");
  const attemptsEl = document.getElementById("cps-tester-attempts");
  if (!bestEl || !attemptsEl) return;
  attemptsEl.textContent = String(scores.length);
  if (!scores.length) {
    bestEl.textContent = "0";
    return;
  }
  const best = scores.reduce((max, entry) => (entry.cps > max ? entry.cps : max), 0);
  bestEl.textContent = formatCpsValue(best);
}
function syncCpsTesterResetButton(scores) {
  const resetBtn = document.getElementById("cps-tester-reset");
  if (!resetBtn) return;
  resetBtn.disabled = !scores.length;
}
function setCpsTesterArenaState(arena, primaryEl, secondaryEl, mode, primaryText, secondaryText, scoreMode) {
  arena.classList.remove("cps-tester-arena--idle", "cps-tester-arena--active", "cps-tester-arena--result");
  arena.classList.add(`cps-tester-arena--${mode}`);
  primaryEl.classList.toggle("cps-tester-primary--score", Boolean(scoreMode));
  primaryEl.textContent = primaryText;
  if (secondaryText) {
    secondaryEl.hidden = false;
    secondaryEl.textContent = secondaryText;
  } else {
    secondaryEl.hidden = true;
    secondaryEl.textContent = "";
  }
}
function initCpsTester() {
  if (window.__cpsTesterMounted) return;
  const arena = document.getElementById("cps-tester-arena");
  const primaryEl = document.getElementById("cps-tester-primary");
  const secondaryEl = document.getElementById("cps-tester-secondary");
  const liveTimerEl = document.getElementById("cps-tester-live-timer");
  const liveCpsEl = document.getElementById("cps-tester-live-cps");
  const liveScoreEl = document.getElementById("cps-tester-live-score");
  const cooldownEl = document.getElementById("cps-tester-cooldown");
  const cooldownBarEl = document.getElementById("cps-tester-cooldown-bar");
  const durationGlide = document.getElementById("cps-tester-duration-glide");
  const resetBtn = document.getElementById("cps-tester-reset");
  const settingsOpenBtn = document.getElementById("cps-tester-settings-open");
  if (!arena || !primaryEl || !secondaryEl || !liveTimerEl || !liveCpsEl || !liveScoreEl || !durationGlide) return;
  window.__cpsTesterMountAbort?.abort();
  window.__cpsTesterMountAbort = new AbortController();
  const mountSignal = window.__cpsTesterMountAbort.signal;
  const scores = loadCpsTesterScores();
  renderCpsTesterStats(scores);
  syncCpsTesterResetButton(scores);
  let phase = "idle";
  let durationSec = loadCpsTesterDurationSec();
  let clicks = 0;
  let startedAt = 0;
  let endAt = 0;
  let tickTimer = null;
  let countdownTimer = null;
  let cooldownTimer = null;
  let resultUnlockAt = 0;
  let lastResultCpsLabel = "";
  const setCooldownBarVisible = (active) => {
    arena.classList.toggle("cps-tester-arena--cooldown", active);
    if (cooldownEl) {
      cooldownEl.hidden = !active;
      cooldownEl.setAttribute("aria-hidden", active ? "false" : "true");
    }
  };
  const resetCooldownBarFill = () => {
    if (!cooldownBarEl) return;
    cooldownBarEl.style.transition = "none";
    cooldownBarEl.style.transform = "scaleX(1)";
  };
  const syncLiveMetrics = () => {
    if (phase === "idle" || phase === "preparing") {
      liveTimerEl.textContent = "0";
      liveCpsEl.textContent = "0";
      liveScoreEl.textContent = "0";
      return;
    }
    if (phase === "running") {
      const left = Math.max(0, (endAt - performance.now()) / 1000);
      const elapsed = Math.max(0.001, (performance.now() - startedAt) / 1000);
      liveTimerEl.textContent = left <= 0 ? "0" : left.toFixed(1);
      liveScoreEl.textContent = String(clicks);
      liveCpsEl.textContent = formatCpsValue(clicks / elapsed);
      return;
    }
    if (phase === "result") {
      liveTimerEl.textContent = "0";
      liveScoreEl.textContent = String(clicks);
      liveCpsEl.textContent = formatCpsValue(clicks / durationSec);
    }
  };
  const syncCpsDurationGlide = (instant = true) => {
    if (!durationGlide) return;
    durationGlide.dataset.value = String(durationSec);
    syncGlideSelector(durationGlide, { instant });
  };
  const persistCpsDurationFromState = () => {
    if (!CPS_TESTER_DURATION_OPTIONS.includes(durationSec)) return;
    saveCpsTesterDurationSec(durationSec);
  };
  const readCpsDurationFromGlide = () => {
    if (!durationGlide) return null;
    const next = Number(durationGlide.dataset.value);
    return CPS_TESTER_DURATION_OPTIONS.includes(next) ? next : null;
  };
  const applyCpsDurationFromGlide = () => {
    if (phase === "running" || phase === "preparing" || !durationGlide) return;
    const next = readCpsDurationFromGlide();
    if (next == null) return;
    durationSec = next;
    persistCpsDurationFromState();
    if (phase === "idle") {
      setCpsTesterArenaState(arena, primaryEl, secondaryEl, "idle", "Click to start", "", false);
    }
  };
  const setDurationControlsEnabled = (enabled) => {
    if (!durationGlide) return;
    durationGlide.classList.toggle("glide-selector--locked", !enabled);
    durationGlide.querySelectorAll(".glide-selector-option").forEach((btn) => {
      btn.disabled = !enabled;
    });
    if (settingsOpenBtn) settingsOpenBtn.disabled = !enabled;
  };
  durationGlide.dataset.value = String(durationSec);
  initGlideSelectorRoot(durationGlide, {
    valueKey: "cpsDuration",
    onChange: applyCpsDurationFromGlide
  });
  syncCpsDurationGlide(true);
  persistCpsDurationFromState();
  initCpsTesterSettingsModal(
    mountSignal,
    () => {
      durationSec = loadCpsTesterDurationSec();
      syncCpsDurationGlide(true);
    },
    applyCpsDurationFromGlide
  );
  const clearTickTimer = () => {
    if (tickTimer != null) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
  };
  const clearCountdownTimer = () => {
    if (countdownTimer != null) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  };
  const clearCooldownTimer = () => {
    if (cooldownTimer != null) {
      clearTimeout(cooldownTimer);
      cooldownTimer = null;
    }
    setCooldownBarVisible(false);
    resetCooldownBarFill();
  };
  const canStartAfterResult = () => phase === "result" && performance.now() >= resultUnlockAt;
  const beginResultCooldown = (cpsLabel) => {
    clearCooldownTimer();
    lastResultCpsLabel = cpsLabel;
    const reducedMotion = typeof isReducedMotionEnabled === "function" && isReducedMotionEnabled();
    const cooldownMs = reducedMotion ? 0 : CPS_TESTER_RESULT_COOLDOWN_MS;
    resultUnlockAt = performance.now() + cooldownMs;
    setCpsTesterArenaState(arena, primaryEl, secondaryEl, "result", cpsLabel, "Click to continue", true);
    if (cooldownMs <= 0) return;
    setCooldownBarVisible(true);
    resetCooldownBarFill();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (phase !== "result" || !cooldownBarEl) return;
        cooldownBarEl.style.transition = `transform ${cooldownMs}ms linear`;
        cooldownBarEl.style.transform = "scaleX(0)";
      });
    });
    cooldownTimer = setTimeout(() => {
      cooldownTimer = null;
      if (phase !== "result") return;
      setCooldownBarVisible(false);
      resetCooldownBarFill();
    }, cooldownMs);
  };
  const updateTimerDisplay = () => {
    if (phase !== "running") return;
    const left = Math.max(0, (endAt - performance.now()) / 1000);
    syncLiveMetrics();
    if (left <= 0) finishRun();
  };
  const toIdle = () => {
    phase = "idle";
    clearTickTimer();
    clearCountdownTimer();
    clearCooldownTimer();
    resultUnlockAt = 0;
    clicks = 0;
    setDurationControlsEnabled(true);
    syncLiveMetrics();
    setCpsTesterArenaState(arena, primaryEl, secondaryEl, "idle", "Click to start", "", false);
  };
  const finishRun = () => {
    if (phase !== "running") return;
    phase = "result";
    clearTickTimer();
    setDurationControlsEnabled(true);
    const cps = clicks / durationSec;
    scores.push({
      cps,
      clicks,
      durationSec,
      at: Date.now()
    });
    saveCpsTesterScores(scores);
    renderCpsTesterStats(scores);
    syncCpsTesterResetButton(scores);
    const cpsLabel = formatCpsValue(cps);
    syncLiveMetrics();
    beginResultCooldown(`${cpsLabel} CPS`);
  };
  const startRun = (initialClicks = 0) => {
    clearCountdownTimer();
    clearCooldownTimer();
    resultUnlockAt = 0;
    const glideDuration = readCpsDurationFromGlide();
    if (glideDuration != null) durationSec = glideDuration;
    persistCpsDurationFromState();
    phase = "running";
    clicks = initialClicks;
    startedAt = performance.now();
    endAt = startedAt + durationSec * 1000;
    setDurationControlsEnabled(false);
    syncLiveMetrics();
    tickTimer = setInterval(updateTimerDisplay, 50);
    setCpsTesterArenaState(arena, primaryEl, secondaryEl, "active", "Keep clicking!", "", false);
  };
  const updatePrepCountdown = (remaining) => {
    setCpsTesterArenaState(
      arena,
      primaryEl,
      secondaryEl,
      "idle",
      String(remaining),
      "Click to cancel",
      true
    );
  };
  const cancelPrepCountdown = () => {
    clearCountdownTimer();
    setDurationControlsEnabled(true);
    toIdle();
  };
  const startPrepCountdown = () => {
    clearCooldownTimer();
    resultUnlockAt = 0;
    phase = "preparing";
    setDurationControlsEnabled(false);
    let remaining = CPS_TESTER_PREP_SECONDS;
    updatePrepCountdown(remaining);
    syncLiveMetrics();
    clearCountdownTimer();
    countdownTimer = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearCountdownTimer();
        startRun(0);
        return;
      }
      updatePrepCountdown(remaining);
    }, 1000);
  };
  const registerClick = () => {
    if (phase === "idle") {
      startPrepCountdown();
      return;
    }
    if (phase === "preparing") {
      cancelPrepCountdown();
      return;
    }
    if (phase === "result") {
      if (!canStartAfterResult()) return;
      startPrepCountdown();
      return;
    }
    if (phase !== "running") return;
    clicks += 1;
    syncLiveMetrics();
  };
  const onArenaPointerDown = (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    registerClick();
  };
  const onResetScores = (event) => {
    event.stopPropagation();
    if (!scores.length) return;
    scores.length = 0;
    saveCpsTesterScores(scores);
    renderCpsTesterStats(scores);
    syncCpsTesterResetButton(scores);
    clearTickTimer();
    toIdle();
  };
  const onArenaKeyDown = (event) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    registerClick();
  };
  arena.addEventListener("pointerdown", onArenaPointerDown, { signal: mountSignal });
  arena.addEventListener("keydown", onArenaKeyDown, { signal: mountSignal });
  arena.addEventListener("contextmenu", (event) => event.preventDefault(), { signal: mountSignal });
  if (resetBtn) resetBtn.addEventListener("click", onResetScores, { signal: mountSignal });
  const teardown = () => {
    clearTickTimer();
    clearCountdownTimer();
    clearCooldownTimer();
    window.closeCpsTesterSettingsModal?.();
    window.__cpsTesterMountAbort?.abort();
    window.__cpsTesterMountAbort = undefined;
    const settingsModal = document.getElementById("cps-tester-settings-modal");
    if (settingsModal?.parentNode === document.body) settingsModal.remove();
    unbindGlideSelectorRoot(durationGlide);
    window.__cpsTesterMounted = false;
    window.teardownCpsTesterPage = undefined;
    toIdle();
  };
  window.teardownCpsTesterPage = teardown;
  window.__cpsTesterMounted = true;
  toIdle();
}
async function initBottleneckChecker() {
    initBottleneckResolutionGlide();
    initToolPicklistDismiss();
  initBottleneckRecommendHelp();
    if (window.__bottleneckPicklistsMounted) return;
    setBottleneckPartsLoading(true);
    try {
        const parts = await fetchBottleneckParts();
        bottleneckCpus = parts.cpus;
        bottleneckGpus = parts.gpus;
    } catch (error) {
        console.error(error);
        bottleneckCpus = [];
        bottleneckGpus = [];
    } finally {
        setBottleneckPartsLoading(false);
        mountBottleneckPicklists();
        initBottleneckHardwareDetect();
        updateBottleneckChart();
        window.__bottleneckPicklistsMounted = true;
    }
}
function mainPageKeyForSidebarTab(tabType) {
  if (tabType === "videos") return "lineups";
  return "default";
}
function renderAppCard(app) {
    return `
        <article class="app-card bg-matte-900 rounded-lg p-5 flex flex-col gap-3 h-full">
            <div class="flex items-start justify-between gap-3">
                <div class="w-11 h-11 rounded-lg bg-matte-800 border border-matte-700 flex items-center justify-center shrink-0 text-redneon-500">
                    <i class="fa-solid ${app.icon} text-lg" aria-hidden="true"></i>
                </div>
                <span class="text-[10px] font-bold tracking-widest uppercase text-slate-500 border border-matte-700 rounded-lg px-2 py-1 shrink-0">${app.status}</span>
            </div>
            <div class="min-w-0">
                <h3 class="text-sm font-bold tracking-widest uppercase text-white">${app.name}</h3>
                <p class="text-xs text-slate-400 mt-2 tracking-wide leading-snug">${app.summary}</p>
            </div>
            <ul class="text-xs text-slate-300 space-y-2 tracking-wide leading-snug list-none pl-0">
                ${app.features.map((line) => `
                    <li class="flex gap-2">
                        <span class="text-redneon-500 shrink-0" aria-hidden="true">\u2014</span>
                        <span>${line}</span>
                    </li>
                `).join("")}
            </ul>
        </article>`;
}
function renderAppsCatalog() {
  const catalogEl = document.getElementById("apps-catalog");
    if (!catalogEl) return;
  catalogEl.innerHTML = appsCatalog.map((app) => renderAppCard(app)).join("");
}
function renderBrandColorRow(color) {
    return `
        <div class="brand-color-row bg-matte-900 rounded-lg p-4 flex flex-col gap-3 h-full">
            <div class="w-full h-16 rounded-lg border border-matte-700 shrink-0" style="background-color: ${color.hex};" aria-hidden="true"></div>
            <div class="min-w-0 flex-1">
                <p class="text-sm font-bold tracking-widest uppercase text-white">${color.name}</p>
                <p class="text-xs text-slate-500 mt-1 tracking-wide leading-snug">${color.usage}</p>
            </div>
            <div class="flex items-center justify-between gap-2 mt-auto">
                <p class="text-sm text-slate-300 font-semibold tracking-wider uppercase truncate">${color.hex}</p>
                <span class="brand-copy-btn-host shrink-0">
                    <button type="button" onclick="copyBrandColor('${color.hex}', this)" class="brand-copy-btn ui-interactive w-9 h-9 rounded-lg flex items-center justify-center text-slate-400 hover:text-redneon-500 hover:bg-matte-800" aria-label="Copy ${color.hex}">
                    <i class="fa-solid fa-copy text-sm"></i>
                </button>
                </span>
            </div>
        </div>`;
}
function renderBrandColorCenteredRow(colors) {
  if (!colors.length) return "";
  return `<div class="brand-color-list-centered-row col-span-3">${colors.map((color) => renderBrandColorRow(color)).join("")}</div>`;
}
function renderBrandColorList() {
  const listEl = document.getElementById("brand-color-list");
    if (!listEl) return;
    const topRow = brandColors.slice(0, 3);
    const middleRow = brandColors.slice(3, 5);
    const bottomRow = brandColors.slice(5, 8);
  listEl.innerHTML = topRow.map((color) => renderBrandColorRow(color)).join("") + renderBrandColorCenteredRow(middleRow) + renderBrandColorCenteredRow(bottomRow);
}
function slugifyBrandName(name) {
  return String(name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
let brandLogoPreviewIndex = null;
let brandLogoModalCloseTimer = null;
let brandLogoImageCache = null;
let brandLogoImageLoading = null;
function setBrandLogoModalOpen(open) {
  const modal = document.getElementById("brand-logo-modal");
  const closeBtn = document.getElementById("brand-logo-modal-close");
    if (!modal) return;
    clearTimeout(brandLogoModalCloseTimer);
    brandLogoModalCloseTimer = null;
    if (open) {
        portalAppModalToBody(modal);
    modal.classList.remove("hidden");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("brand-logo-modal-open");
        if (!isReducedMotionEnabled()) void modal.offsetHeight;
    modal.classList.add("is-open");
        if (closeBtn) closeBtn.focus();
        return;
    }
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("brand-logo-modal-open");
    brandLogoPreviewIndex = null;
    const closeDelay = isReducedMotionEnabled() ? 0 : MOTION_MS;
    brandLogoModalCloseTimer = setTimeout(() => {
    modal.classList.add("hidden");
        brandLogoModalCloseTimer = null;
    }, closeDelay);
}
function loadBrandLogoImage() {
    if (brandLogoImageCache) return Promise.resolve(brandLogoImageCache);
    if (brandLogoImageLoading) return brandLogoImageLoading;
    brandLogoImageLoading = new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
            brandLogoImageCache = img;
            brandLogoImageLoading = null;
            resolve(img);
        };
        img.onerror = () => {
            if (!BRAND_LOGO_FALLBACK) {
                brandLogoImageLoading = null;
        reject(new Error("Logo failed to load"));
                return;
            }
            const fallback = new Image();
      fallback.crossOrigin = "anonymous";
            fallback.onload = () => {
                brandLogoImageCache = fallback;
                brandLogoImageLoading = null;
                resolve(fallback);
            };
            fallback.onerror = () => {
                brandLogoImageLoading = null;
        reject(new Error("Logo failed to load"));
            };
            fallback.src = BRAND_LOGO_FALLBACK;
        };
        img.src = decodeURIComponent(BRAND_LOGO_SRC);
    });
    return brandLogoImageLoading;
}
function openBrandLogoPreview(index) {
    const surface = brandLogoBackgrounds[index];
    if (!surface) return;
    brandLogoPreviewIndex = index;
  const modal = document.getElementById("brand-logo-modal");
  const preview = document.getElementById("brand-logo-modal-preview");
  const img = document.getElementById("brand-logo-modal-img");
  const title = document.getElementById("brand-logo-modal-title");
    if (!modal || !preview || !img) return;
  if (title) title.textContent = `${surface.name} \u2014 Logo preview`;
    preview.style.backgroundColor = surface.hex;
    img.src = decodeURIComponent(BRAND_LOGO_SRC);
  img.alt = `Caf\xE9 Core logo on ${surface.name}`;
    img.onerror = () => {
        img.onerror = null;
        if (BRAND_LOGO_FALLBACK) img.src = BRAND_LOGO_FALLBACK;
        else img.hidden = true;
    };
    setBrandLogoModalOpen(true);
}
function closeBrandLogoPreview() {
    setBrandLogoModalOpen(false);
}
function drawBrandLogoComposite(ctx, surface, img, width, height) {
    ctx.fillStyle = surface.hex;
    ctx.fillRect(0, 0, width, height);
    const logoBox = height * (80 / 128);
    const scale = Math.min(logoBox / img.naturalWidth, logoBox / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    const x = (width - drawW) / 2;
    const y = (height - drawH) / 2;
    ctx.drawImage(img, x, y, drawW, drawH);
}
async function downloadBrandLogoPreview() {
    if (brandLogoPreviewIndex === null) return;
    const surface = brandLogoBackgrounds[brandLogoPreviewIndex];
    if (!surface) return;
    let img;
    try {
        img = await loadBrandLogoImage();
    } catch {
        return;
    }
    const width = 960;
    const height = 384;
  const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
  const ctx = canvas.getContext("2d");
    if (!ctx) return;
    try {
        drawBrandLogoComposite(ctx, surface, img, width, height);
        const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((b) => b ? resolve(b) : reject(new Error("Export failed")), "image/png");
        });
        const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
        link.href = url;
        link.download = `cafe-core-logo-${slugifyBrandName(surface.name)}.png`;
        link.click();
        URL.revokeObjectURL(url);
    } catch {
    const link = document.createElement("a");
        link.href = img.src;
        link.download = `cafe-core-logo-${slugifyBrandName(surface.name)}.png`;
    link.target = "_blank";
    link.rel = "noopener";
        link.click();
    }
}
function initBrandLogoPreviewModal() {
  const modal = document.getElementById("brand-logo-modal");
  const backdrop = document.getElementById("brand-logo-modal-backdrop");
  const closeBtn = document.getElementById("brand-logo-modal-close");
  const downloadBtn = document.getElementById("brand-logo-download-btn");
  if (!modal || modal.dataset.bound === "1") return;
  modal.dataset.bound = "1";
  document.addEventListener("click", (event2) => {
    const btn = event2.target.closest(".brand-logo-preview-btn");
        if (!btn) return;
    const index = Number.parseInt(btn.getAttribute("data-logo-index"), 10);
        if (!Number.isNaN(index)) openBrandLogoPreview(index);
    });
  if (backdrop) backdrop.addEventListener("click", closeBrandLogoPreview);
  if (closeBtn) closeBtn.addEventListener("click", closeBrandLogoPreview);
  if (downloadBtn) downloadBtn.addEventListener("click", () => downloadBrandLogoPreview());
}
function renderBrandLogoRow(surface, index) {
    return `
        <div class="brand-logo-row bg-matte-900 rounded-lg p-4 flex flex-col gap-3">
            <div class="brand-logo-preview w-full h-32 rounded-lg border border-matte-700 flex items-center justify-center" style="background-color: ${surface.hex};">
                <img src="${BRAND_LOGO_SRC}" alt="Caf\xE9 Core logo on ${surface.name}" class="brand-logo-preview-img w-20 h-20 object-contain" loading="lazy" decoding="async" onerror="this.onerror=null; this.src='${BRAND_LOGO_FALLBACK}';">
        </div>
            <button type="button" class="brand-logo-preview-btn ui-interactive w-full h-10 rounded-lg bg-matte-800 border border-matte-700 text-sm font-bold tracking-widest uppercase text-slate-300 hover:text-white hover:border-matte-700 hover:bg-matte-700" data-logo-index="${index}">
                Preview
            </button>
        </div>`;
}
function renderBrandLogoCenteredRow(surfaces, startIndex) {
  if (!surfaces.length) return "";
  return `<div class="brand-logo-list-centered-row col-span-3">${surfaces.map((surface, i) => renderBrandLogoRow(surface, startIndex + i)).join("")}</div>`;
}
function renderBrandLogoList() {
  const listEl = document.getElementById("brand-logo-list");
    if (!listEl) return;
    const topRow = brandLogoBackgrounds.slice(0, 2);
    const bottomRow = brandLogoBackgrounds.slice(2, 3);
    listEl.innerHTML = renderBrandLogoCenteredRow(topRow, 0) + renderBrandLogoCenteredRow(bottomRow, 2);
}
function setBrandCopyBtnCopied(buttonEl, copied) {
    if (!buttonEl) return;
  const icon = buttonEl.querySelector("i");
  const label = buttonEl.querySelector(".tool-result-copy-label");
  buttonEl.classList.toggle("copied", copied);
    if (label) {
    const defaultLabel = label.dataset.defaultLabel || label.textContent.trim() || "Copy result";
        if (!label.dataset.defaultLabel) label.dataset.defaultLabel = defaultLabel;
    label.textContent = copied ? "Copied" : defaultLabel;
    }
    if (!icon) return;
  icon.classList.toggle("fa-copy", !copied);
  icon.classList.toggle("fa-check", copied);
}
function showCopyToast(message) {
  window.CafeCore?.Toast?.show(message || "Copied to clipboard");
}
function showErrorToast(message) {
  window.CafeCore?.Toast?.show(message || "Something went wrong");
}
function copyTextToClipboard(text, { onSuccess, onFailure } = {}) {
    const succeed = () => {
        onSuccess?.();
    };
    const fail = () => {
        onFailure?.();
    };
    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(succeed).catch(() => {
            try {
                fallbackCopy(text);
                succeed();
            } catch {
                fail();
            }
        });
    } else {
        try {
            fallbackCopy(text);
            succeed();
        } catch {
            fail();
        }
    }
}
function copyTextWithToast(text, toastMessage) {
  const copiedValue = String(text ?? "").trim();
  const toast = toastMessage ?? (copiedValue ? `${copiedValue} copied` : "Copied to clipboard");
    copyTextToClipboard(text, {
        onSuccess: () => showCopyToast(toast),
    onFailure: () => showErrorToast("Could not copy to clipboard")
    });
}
function copyTextWithButtonFeedback(text, buttonEl, toastMessage) {
  if (!buttonEl || buttonEl.disabled || buttonEl.classList.contains("copied")) return;
    setBrandCopyBtnCopied(buttonEl, true);
    const resetTimer = window.setTimeout(() => setBrandCopyBtnCopied(buttonEl, false), 1500);
  const copiedValue = String(text ?? "").trim();
  const toast = toastMessage ?? (copiedValue ? `${copiedValue} copied` : "Copied to clipboard");
    copyTextToClipboard(text, {
        onSuccess: () => showCopyToast(toast),
        onFailure: () => {
            window.clearTimeout(resetTimer);
            setBrandCopyBtnCopied(buttonEl, false);
      showErrorToast("Could not copy to clipboard");
    }
    });
}
function copyBrandColor(hex, buttonEl) {
    copyTextWithButtonFeedback(hex, buttonEl);
}
function isToolResultCopyable(resultElementId) {
    const resultEl = document.getElementById(resultElementId);
    const text = resultEl?.textContent?.trim();
  if (!text || text === "\u2014") return false;
  if (resultElementId === "sens-result-value" && resultEl?.dataset.sensResultReady !== "1") {
    return false;
  }
  if (resultElementId === "edpi-result-value" && resultEl?.dataset.edpiResultReady !== "1") {
    return false;
  }
  return true;
}
function syncToolResultCopyButton(resultElementId, buttonId) {
    const buttonEl = document.getElementById(buttonId);
    if (!buttonEl) return;
    const copyable = isToolResultCopyable(resultElementId);
    buttonEl.disabled = !copyable;
    if (!copyable) setBrandCopyBtnCopied(buttonEl, false);
}
function copyToolResultValue(resultElementId, buttonEl) {
    if (!buttonEl || buttonEl.disabled) return;
    const resultEl = document.getElementById(resultElementId);
    const text = resultEl?.textContent?.trim();
  if (!text || text === "\u2014") return;
  if (resultElementId === "sens-result-value") {
    const resultReady = resultEl?.dataset.sensResultReady === "1";
    if (!resultReady) return;
  }
  if (resultElementId === "edpi-result-value") {
    const resultReady = resultEl?.dataset.edpiResultReady === "1";
    if (!resultReady) return;
  }
    copyTextWithToast(text);
}
function fallbackCopy(text) {
  const area = document.createElement("textarea");
    area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    try {
    document.execCommand("copy");
    } finally {
        document.body.removeChild(area);
    }
}
let currentTopBarTitle = "Home";
let currentTopBarIconClasses = "fa-solid fa-house";
let topBarTitleAnimToken = 0;
let topBarTitleTransitionHandler = null;
const TOPBAR_ICON_UTILITIES = "w-5 text-center shrink-0 text-sm text-redneon-500";
function getTopBarIconClassesFromEl(el) {
  if (!el) return "fa-solid fa-house";
  const icon = el.tagName === "I" ? el : el.querySelector("i:not(.chevron-icon)");
  if (!icon) return "fa-solid fa-house";
  const skipPrefix = ["w-", "h-", "text-", "flex-", "min-", "max-", "opacity-", "transition", "group-"];
  const skipExact = new Set(["text-center", "shrink-0", "flex-shrink-0"]);
    const faClasses = [...icon.classList].filter((c) => {
        if (skipExact.has(c)) return false;
        if (skipPrefix.some((p) => c.startsWith(p))) return false;
    return c.startsWith("fa-");
    });
  return faClasses.length ? faClasses.join(" ") : "fa-solid fa-house";
}
function applyTopBarIcon(iconEl, iconClasses) {
    if (!iconEl) return;
    iconEl.className = `${TOPBAR_ICON_UTILITIES} ${iconClasses}`.trim();
    currentTopBarIconClasses = iconClasses;
}
function applyModalTitleIcon(iconEl, iconClasses) {
  if (!iconEl) return;
  iconEl.className = `modal-title-icon ${TOPBAR_ICON_UTILITIES} ${iconClasses}`.trim();
}
function applyModalTitleContent(titleEl, iconEl, title, iconClasses) {
  if (titleEl) titleEl.textContent = title;
  applyModalTitleIcon(iconEl, iconClasses);
}
function modalTitleIconSignature(iconEl) {
  return getTopBarIconClassesFromEl(iconEl);
}
function normalizeFaIconClasses(iconClasses) {
  const probe = document.createElement("i");
  probe.className = String(iconClasses || "");
  return getTopBarIconClassesFromEl(probe);
}
function resetTopBarTitleMotion(titleRowEl) {
    if (!titleRowEl) return;
  titleRowEl.classList.remove("topbar-title-exit", "topbar-title-enter-prep");
  titleRowEl.style.transform = "";
  titleRowEl.style.opacity = "";
}
function applyTopBarContent(titleEl, iconEl, title, iconClasses) {
    if (titleEl) titleEl.textContent = title;
    applyTopBarIcon(iconEl, iconClasses);
    currentTopBarTitle = title;
}
function setTopBarTitle(title, { animate = true, iconClasses = "fa-solid fa-house" } = {}) {
  const titleRowEl = document.getElementById("topbar-title-row");
  const titleEl = document.getElementById("topbar-title");
  const iconEl = document.getElementById("topbar-icon");
    if (!titleRowEl || !titleEl) return;
    if (isReducedMotionEnabled()) animate = false;
    const nextTitle = title;
    const sameContent = nextTitle === currentTopBarTitle && iconClasses === currentTopBarIconClasses;
    if (!animate || sameContent) {
        topBarTitleAnimToken += 1;
        if (topBarTitleTransitionHandler) {
      titleRowEl.removeEventListener("transitionend", topBarTitleTransitionHandler);
            topBarTitleTransitionHandler = null;
        }
        applyTopBarContent(titleEl, iconEl, nextTitle, iconClasses);
        resetTopBarTitleMotion(titleRowEl);
        return;
    }
    topBarTitleAnimToken += 1;
    const token = topBarTitleAnimToken;
    if (topBarTitleTransitionHandler) {
    titleRowEl.removeEventListener("transitionend", topBarTitleTransitionHandler);
        topBarTitleTransitionHandler = null;
    }
    resetTopBarTitleMotion(titleRowEl);
    void titleRowEl.offsetHeight;
  titleRowEl.classList.add("topbar-title-exit");
    const finishExit = (e) => {
        if (token !== topBarTitleAnimToken) return;
    if (e && e.propertyName !== "transform") return;
    titleRowEl.removeEventListener("transitionend", finishExit);
        topBarTitleTransitionHandler = null;
        applyTopBarContent(titleEl, iconEl, nextTitle, iconClasses);
    titleRowEl.classList.remove("topbar-title-exit");
    titleRowEl.classList.add("topbar-title-enter-prep");
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                if (token !== topBarTitleAnimToken) return;
        titleRowEl.classList.remove("topbar-title-enter-prep");
            });
        });
    };
    topBarTitleTransitionHandler = finishExit;
  titleRowEl.addEventListener("transitionend", finishExit);
    setTimeout(() => {
        if (token !== topBarTitleAnimToken) return;
        if (topBarTitleTransitionHandler !== finishExit) return;
    finishExit({ propertyName: "transform" });
    }, motionTimeoutMs(MOTION_MS + 40));
}
let chevronRevealTimer = null;
function getSidebarMotionDurationMs() {
  if (isReducedMotionEnabled()) return 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--sidebar-motion-duration").trim();
  if (raw.endsWith("ms")) return Number.parseFloat(raw) || 150;
  if (raw.endsWith("s")) return (Number.parseFloat(raw) || 0.15) * 1000;
  return 150;
}
function getFlyoutMotionDurationMs() {
  if (isReducedMotionEnabled()) return 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--flyout-motion-duration").trim();
  if (raw.endsWith("ms")) return Number.parseFloat(raw) || 150;
  if (raw.endsWith("s")) return (Number.parseFloat(raw) || 0.15) * 1000;
  return 150;
}
function flyoutMotionEaseVar(whenOpen) {
  const prop = whenOpen ? "--motion-ease-open" : "--motion-ease-close";
  const ease = getComputedStyle(document.documentElement).getPropertyValue(prop).trim();
  return ease || (whenOpen ? "ease-out" : "ease-in");
}
function scheduleChevronFadeIn() {
  const aside = document.querySelector("aside");
    if (!aside) return;
    clearTimeout(chevronRevealTimer);
    if (isReducedMotionEnabled()) {
    document.body.classList.remove("chevrons-wait");
        return;
    }
    const finish = () => {
    document.body.classList.remove("chevrons-wait");
    };
    const onWidthDone = (e) => {
    if (e.target !== aside || e.propertyName !== "width") return;
    aside.removeEventListener("transitionend", onWidthDone);
        finish();
    };
  aside.addEventListener("transitionend", onWidthDone);
    chevronRevealTimer = setTimeout(() => {
    aside.removeEventListener("transitionend", onWidthDone);
        finish();
  }, motionTimeoutMs(getSidebarMotionDurationMs() + 20));
}
let sidebarNavTooltipBtn = null;
let sidebarNavFlyoutOverlapTimer = null;
let sidebarNavTooltipTrackRaf = 0;
let sidebarNavFlyoutOverlapClearToken = 0;
const CAFE_UI_TOOLTIP_GAP_PX = 4;
function getSidebarNavTooltipGapPx() {
  const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--modal-side-rail-gap").trim();
  if (raw.endsWith("rem")) return (parseFloat(raw) || 0.25) * rootPx;
  if (raw.endsWith("px")) return parseFloat(raw) || 0.25 * rootPx;
  return 0.25 * rootPx;
}
function shouldTrackSidebarNavTooltipLayout(tip) {
  if (!tip || tip.classList.contains("hidden")) return false;
  return tip.classList.contains("tooltip-open") || tip.classList.contains("tooltip-closed");
}
function layoutSidebarNavTooltip(btn) {
  const tip = document.getElementById("sidebar-nav-tooltip");
  const sidebar = document.getElementById("sidebar");
  if (!tip || !btn || !sidebar || !shouldTrackSidebarNavTooltipLayout(tip)) return;
  const sidebarRect = sidebar.getBoundingClientRect();
  const buttonRect = btn.getBoundingClientRect();
  tip.style.left = `${sidebarRect.right + getSidebarNavTooltipGapPx()}px`;
  tip.style.top = `${buttonRect.top + buttonRect.height / 2}px`;
  tip.style.transform = "translateY(-50%)";
}
function sidebarNavTooltipTrackFrame() {
  sidebarNavTooltipTrackRaf = 0;
  const tip = document.getElementById("sidebar-nav-tooltip");
  if (sidebarNavTooltipBtn && shouldTrackSidebarNavTooltipLayout(tip)) {
    layoutSidebarNavTooltip(sidebarNavTooltipBtn);
    checkSidebarNavFlyoutOverlap();
    sidebarNavTooltipTrackRaf = requestAnimationFrame(sidebarNavTooltipTrackFrame);
  }
}
function startSidebarNavTooltipTrack() {
  if (sidebarNavTooltipTrackRaf) return;
  sidebarNavTooltipTrackRaf = requestAnimationFrame(sidebarNavTooltipTrackFrame);
}
function stopSidebarNavTooltipTrack() {
  if (!sidebarNavTooltipTrackRaf) return;
  cancelAnimationFrame(sidebarNavTooltipTrackRaf);
  sidebarNavTooltipTrackRaf = 0;
}
function sidebarNavTooltipLabel(btn) {
  if (!btn) return "";
  const fromLabel = btn.querySelector(".btn-label")?.textContent?.trim();
  if (fromLabel) return fromLabel;
  if (btn.id === "btn-home") return topBarLabels.home;
  if (btn.id === "btn-more") return topBarLabels.more;
  if (btn.id === "btn-settings") return "Settings";
  if (btn.id === "btn-sidebar-collapse") return isCollapsed ? "Expand" : "Collapse";
  return "";
}
function shouldShowSidebarNavTooltip() {
  return document.body.classList.contains("sidebar-collapsed") && !isMobileLayout();
}
function isFlyoutPanelOpen() {
  const flyout = document.getElementById("flyout-panel");
  return Boolean(flyout && flyout.getAttribute("aria-hidden") === "false");
}
function stopSidebarNavTooltipPoll() {
  if (sidebarNavFlyoutOverlapTimer == null) return;
  clearInterval(sidebarNavFlyoutOverlapTimer);
  sidebarNavFlyoutOverlapTimer = null;
}
function startSidebarNavTooltipPoll() {
  if (sidebarNavFlyoutOverlapTimer != null) return;
  sidebarNavFlyoutOverlapTimer = setInterval(() => {
    const tip = document.getElementById("sidebar-nav-tooltip");
    if (!sidebarNavTooltipBtn || !shouldTrackSidebarNavTooltipLayout(tip)) {
      stopSidebarNavTooltipPoll();
      return;
    }
    layoutSidebarNavTooltip(sidebarNavTooltipBtn);
    checkSidebarNavFlyoutOverlap();
  }, 50);
}
function hideSidebarNavTooltip() {
  const tip = document.getElementById("sidebar-nav-tooltip");
  if (!tip) return;
  tip.classList.remove("sidebar-nav-tooltip--behind-flyout");
  const anchorBtn = sidebarNavTooltipBtn;
  if (anchorBtn && shouldTrackSidebarNavTooltipLayout(tip)) {
    layoutSidebarNavTooltip(anchorBtn);
  }
  if (anchorBtn) startSidebarNavTooltipTrack();
  hideCafeTooltip(tip, () => {
    stopSidebarNavTooltipTrack();
    stopSidebarNavTooltipPoll();
    sidebarNavTooltipBtn = null;
    checkSidebarNavFlyoutOverlap();
  });
}
function positionSidebarNavTooltip(btn) {
  const tip = document.getElementById("sidebar-nav-tooltip");
  const sidebar = document.getElementById("sidebar");
  if (!tip || !btn || !sidebar) return;
  if (btn.disabled || btn.classList.contains("is-nav-disabled")) {
    hideSidebarNavTooltip();
    return;
  }
  const text = sidebarNavTooltipLabel(btn);
  if (!text) {
    hideSidebarNavTooltip();
    return;
  }
  tip.textContent = text;
  if (activeFlyoutParentBtn === btn && isFlyoutPanelOpen()) {
    sidebarNavTooltipBtn = null;
    hideCafeTooltip(tip);
    return;
  }
  tip.classList.remove("sidebar-nav-tooltip--behind-flyout");
  sidebarNavTooltipBtn = btn;
  tip.setAttribute("aria-hidden", "false");
  revealCafeTooltip(tip, () => {
    layoutSidebarNavTooltip(btn);
    checkSidebarNavFlyoutOverlap();
  });
  startSidebarNavTooltipPoll();
}
function showSidebarNavTooltipForButton(btn) {
  if (!shouldShowSidebarNavTooltip() || !btn) return;
  if (activeFlyoutParentBtn === btn && isFlyoutPanelOpen()) {
    hideSidebarNavTooltip();
    return;
  }
  positionSidebarNavTooltip(btn);
}
function setFlyoutSidebarTooltipOverlapOpacity(flyout, opacity, { opening = false } = {}) {
  if (!flyout) return;
  const ms = getFlyoutMotionDurationMs();
  if (ms <= 0) {
    flyout.style.transition = "none";
    flyout.style.opacity = String(opacity);
    return;
  }
  flyout.style.transition = `opacity ${ms}ms ${flyoutMotionEaseVar(opening)}`;
  flyout.style.opacity = String(opacity);
}
function clearFlyoutSidebarTooltipOverlapDim() {
  const flyout = document.getElementById("flyout-panel");
  if (!flyout) return;
  const hadInlineOpacity = flyout.style.opacity !== "";
  const ms = getFlyoutMotionDurationMs();
  if (!hadInlineOpacity) {
    flyout.style.transition = "";
    flyout.style.opacity = "";
    return;
  }
  if (ms <= 0) {
    flyout.style.transition = "";
    flyout.style.opacity = "";
    return;
  }
  flyout.style.transition = `opacity ${ms}ms ${flyoutMotionEaseVar(true)}`;
  flyout.style.opacity = "";
  const token = (sidebarNavFlyoutOverlapClearToken += 1);
  setTimeout(() => {
    if (token !== sidebarNavFlyoutOverlapClearToken) return;
    if (flyout.style.opacity !== "") return;
    flyout.style.transition = "";
  }, ms);
}
function checkSidebarNavFlyoutOverlap() {
  const tip = document.getElementById("sidebar-nav-tooltip");
  const flyout = document.getElementById("flyout-panel");
  if (!flyout) return;
  if (flyout.getAttribute("aria-hidden") === "true") {
    clearFlyoutSidebarTooltipOverlapDim();
    return;
  }
  if (!tip || !shouldTrackSidebarNavTooltipLayout(tip)) {
    clearFlyoutSidebarTooltipOverlapDim();
    return;
  }
  if (sidebarNavTooltipBtn && activeFlyoutParentBtn && sidebarNavTooltipBtn === activeFlyoutParentBtn) {
    clearFlyoutSidebarTooltipOverlapDim();
    return;
  }
  const flyoutRect = flyout.getBoundingClientRect();
  const r = tip.getBoundingClientRect();
  const overlapping =
    r.left < flyoutRect.right &&
    r.right > flyoutRect.left &&
    r.top < flyoutRect.bottom &&
    r.bottom > flyoutRect.top;
  if (overlapping) {
    if (flyout.style.opacity !== "0.5") {
      setFlyoutSidebarTooltipOverlapOpacity(flyout, 0.5, { opening: false });
    }
    return;
  }
  clearFlyoutSidebarTooltipOverlapDim();
}
function restoreSidebarNavTooltipAfterFlyout(parentBtn) {
  if (!parentBtn || !shouldShowSidebarNavTooltip()) return;
  try {
    if (!parentBtn.matches(":hover")) return;
  } catch {
    return;
  }
  showSidebarNavTooltipForButton(parentBtn);
}
function restoreSidebarNavTooltipIfHovered() {
  if (!shouldShowSidebarNavTooltip()) return;
  const buttons = document.querySelectorAll("#sidebar-nav .nav-btn");
  for (const btn of buttons) {
    try {
      if (btn.matches(":hover")) {
        showSidebarNavTooltipForButton(btn);
        return;
      }
    } catch {
      return;
    }
  }
}
let bottleneckDetectGpuTipTarget = null;
function hideTopbarActionTooltip() {
  const tip = document.getElementById("topbar-action-tooltip");
  if (!tip) return;
  bottleneckDetectGpuTipTarget = null;
  hideCafeTooltip(tip);
}
function layoutPanelRailTooltip(btn, panel) {
  const tip = document.getElementById("topbar-action-tooltip");
  if (!tip || !btn || !panel) return;
  const panelRect = panel.getBoundingClientRect();
  const btnRect = btn.getBoundingClientRect();
  const gap = getSidebarNavTooltipGapPx();
  tip.style.left = `${btnRect.left + btnRect.width / 2}px`;
  tip.style.top = `${panelRect.top - gap}px`;
  tip.style.transform = "translate(-50%, -100%)";
}
function positionPanelRailTooltip(btn, text, panel) {
  const tip = document.getElementById("topbar-action-tooltip");
  if (!tip || !btn || !panel) return;
  const label = String(text || "").trim();
  if (!label) {
    hideTopbarActionTooltip();
    return;
  }
  tip.textContent = label;
  tip.setAttribute("aria-hidden", "false");
  bottleneckDetectGpuTipTarget = btn;
  revealCafeTooltip(tip, () => layoutPanelRailTooltip(btn, panel));
}
function clampCafeTooltipHorizontalCenter(tip, padPx = 8) {
  if (!tip) return;
  const rect = tip.getBoundingClientRect();
  let shift = 0;
  if (rect.left < padPx) shift = padPx - rect.left;
  else if (rect.right > window.innerWidth - padPx) shift = window.innerWidth - padPx - rect.right;
  tip.style.transform = shift ? `translateX(calc(-50% + ${shift}px))` : "translateX(-50%)";
}
function positionTopbarActionTooltip(btn, text) {
  const tip = document.getElementById("topbar-action-tooltip");
  if (!tip || !btn) return;
  const label = String(text || "").trim();
  if (!label) {
    hideTopbarActionTooltip();
    return;
  }
  tip.textContent = label;
  const layout = () => {
    const btnRect = btn.getBoundingClientRect();
    const topBar = document.getElementById("top-bar");
    const topBarRect = topBar?.getBoundingClientRect();
    const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const belowTopBarPx = topBarRect ? topBarRect.bottom + 0.25 * rootPx : btnRect.bottom + CAFE_UI_TOOLTIP_GAP_PX;
    tip.style.left = `${btnRect.left + btnRect.width / 2}px`;
    tip.style.top = `${belowTopBarPx}px`;
    tip.style.transform = "translateX(-50%)";
    clampCafeTooltipHorizontalCenter(tip);
  };
  tip.setAttribute("aria-hidden", "false");
  bottleneckDetectGpuTipTarget = null;
  revealCafeTooltip(tip, layout);
}
function shouldShowNotificationBtnTooltip(btn) {
  if (!btn) return false;
  if (btn.getAttribute("aria-expanded") === "true") return false;
  const dropdown = document.getElementById("notification-dropdown");
  if (dropdown?.classList.contains("dropdown-open")) return false;
  return true;
}
function restoreNotificationBtnTooltip() {
  const btn = document.getElementById("notification-btn");
  if (!btn || !shouldShowNotificationBtnTooltip(btn)) return;
  try {
    if (!btn.matches(":hover")) return;
  } catch {
    return;
  }
  positionTopbarActionTooltip(btn, btn.getAttribute("aria-label") || "Notifications");
}
const MODAL_CLOSE_PANEL_SELECTOR =
  ".settings-modal-panel, .lineups-video-modal-panel, .brand-logo-modal-panel, .bl-roster-player-modal-panel";
let modalCloseTooltipTarget = null;
function isAppModalCloseButton(btn) {
  if (!btn?.matches?.("button.topbar-action-btn")) return false;
  const id = btn.id || "";
  if (id.endsWith("-modal-close")) return true;
  if (id === "aim-trainer-settings-close") return true;
  if (id === "reaction-time-settings-close") return true;
  return false;
}
function hideModalCloseTooltip() {
  const tip = document.getElementById("modal-close-tooltip");
  if (!tip) return;
  modalCloseTooltipTarget = null;
  hideCafeTooltip(tip);
}
function modalCloseTooltipLabel(btn) {
  if (!btn) return "";
  const label = btn.getAttribute("aria-label");
  return label ? String(label).trim() : "Close";
}
function positionModalCloseTooltip(btn, text) {
  const tip = document.getElementById("modal-close-tooltip");
  const label = String(text || "").trim();
  if (!tip || !btn || !label) {
    hideModalCloseTooltip();
    return;
  }
  const panel = btn.closest(MODAL_CLOSE_PANEL_SELECTOR);
  if (!panel) {
    hideModalCloseTooltip();
    return;
  }
  tip.textContent = label;
  const layout = () => {
    const panelRect = panel.getBoundingClientRect();
    const btnRect = btn.getBoundingClientRect();
    const rootPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const gap = 0.25 * rootPx;
    tip.style.left = `${btnRect.left + btnRect.width / 2}px`;
    tip.style.top = `${panelRect.top - gap}px`;
    tip.style.transform = "translate(-50%, -100%)";
  };
  tip.setAttribute("aria-hidden", "false");
  modalCloseTooltipTarget = btn;
  revealCafeTooltip(tip, layout);
}
function shouldShowModalCloseTooltip(btn) {
  if (!btn) return false;
  const modal = btn.closest("[role='dialog']");
  if (!modal || modal.classList.contains("hidden")) return false;
  return true;
}
function bindModalCloseTooltipButton(btn) {
  if (!btn || btn.dataset.modalCloseTipBound === "1") return;
  if (!isAppModalCloseButton(btn)) return;
  btn.dataset.modalCloseTipBound = "1";
  btn.addEventListener("mouseenter", () => {
    if (!shouldShowModalCloseTooltip(btn)) return;
    positionModalCloseTooltip(btn, modalCloseTooltipLabel(btn));
  });
  btn.addEventListener("mouseleave", () => {
    if (modalCloseTooltipTarget === btn) hideModalCloseTooltip();
  });
  btn.addEventListener("click", hideModalCloseTooltip);
}
function scanModalCloseTooltipButtons(root = document) {
  root.querySelectorAll("button.topbar-action-btn").forEach((btn) => {
    bindModalCloseTooltipButton(btn);
  });
}
function initModalCloseTooltips() {
  if (document.body.dataset.modalCloseTipsBound === "1") return;
  document.body.dataset.modalCloseTipsBound = "1";
  scanModalCloseTooltipButtons();
  window.addEventListener("resize", () => {
    if (!modalCloseTooltipTarget) return;
    const label = modalCloseTooltipLabel(modalCloseTooltipTarget);
    if (!label) return;
    positionModalCloseTooltip(modalCloseTooltipTarget, label);
  });
  window.addEventListener(
    "scroll",
    () => {
      if (!modalCloseTooltipTarget) return;
      const label = modalCloseTooltipLabel(modalCloseTooltipTarget);
      if (!label) return;
      positionModalCloseTooltip(modalCloseTooltipTarget, label);
    },
    true
  );
}
window.hideModalCloseTooltip = hideModalCloseTooltip;
window.scanModalCloseTooltipButtons = scanModalCloseTooltipButtons;
function initNotificationBtnTooltip() {
  const btn = document.getElementById("notification-btn");
  if (!btn || btn.dataset.topbarTipBound === "1") return;
  btn.dataset.topbarTipBound = "1";
  const label = btn.getAttribute("aria-label") || "Notifications";
  btn.addEventListener("mouseenter", () => {
    if (!shouldShowNotificationBtnTooltip(btn)) return;
    positionTopbarActionTooltip(btn, label);
  });
  btn.addEventListener("mouseleave", hideTopbarActionTooltip);
  btn.addEventListener("click", hideTopbarActionTooltip);
  window.addEventListener("resize", hideTopbarActionTooltip);
  const dropdown = document.getElementById("notification-dropdown");
  dropdown?.addEventListener("mouseenter", hideTopbarActionTooltip);
}
function initSidebarNavTooltips() {
  const sidebar = document.getElementById("sidebar");
  const tip = document.getElementById("sidebar-nav-tooltip");
  const sidebarButtons = document.querySelectorAll("#sidebar-nav .nav-btn");
  if (!sidebar || !tip || tip.dataset.bound === "1") return;
  tip.dataset.bound = "1";
  sidebarButtons.forEach((button) => {
    button.addEventListener("mouseenter", () => {
      if (!shouldShowSidebarNavTooltip()) return;
      showSidebarNavTooltipForButton(button);
    });
    button.addEventListener("mouseleave", () => {
      if (!shouldShowSidebarNavTooltip()) return;
      hideSidebarNavTooltip();
    });
  });
  window.addEventListener(
    "scroll",
    () => {
      const tip = document.getElementById("sidebar-nav-tooltip");
      if (!sidebarNavTooltipBtn || !shouldTrackSidebarNavTooltipLayout(tip)) return;
      layoutSidebarNavTooltip(sidebarNavTooltipBtn);
    },
    true
  );
  window.addEventListener("resize", () => {
    const tip = document.getElementById("sidebar-nav-tooltip");
    if (!shouldShowSidebarNavTooltip()) {
      if (!shouldTrackSidebarNavTooltipLayout(tip)) hideSidebarNavTooltip();
    } else if (sidebarNavTooltipBtn && shouldTrackSidebarNavTooltipLayout(tip)) {
      layoutSidebarNavTooltip(sidebarNavTooltipBtn);
    }
  });
  sidebar.addEventListener("transitionstart", (event) => {
    if (event.target !== sidebar || event.propertyName !== "width") return;
    startSidebarNavTooltipTrack();
  });
  sidebar.addEventListener("transitionend", (event) => {
    if (event.target !== sidebar || event.propertyName !== "width") return;
    stopSidebarNavTooltipTrack();
    const tip = document.getElementById("sidebar-nav-tooltip");
    if (sidebarNavTooltipBtn && shouldTrackSidebarNavTooltipLayout(tip)) {
      layoutSidebarNavTooltip(sidebarNavTooltipBtn);
      checkSidebarNavFlyoutOverlap();
    }
  });
  if (sidebarNavTooltipBtn && shouldShowSidebarNavTooltip()) startSidebarNavTooltipPoll();
}
function setSidebarCollapsed(collapsed) {
    if (isCollapsed === collapsed) return;
    toggleSidebarCollapse();
}
function syncSidebarCollapseButtonUi() {
  const collapseBtn = document.getElementById("btn-sidebar-collapse");
  const collapseIcon = document.getElementById("sidebar-collapse-icon");
  const labelEl = collapseBtn?.querySelector(".btn-label");
  const actionLabel = isCollapsed ? "Expand" : "Collapse";
  if (labelEl) labelEl.textContent = actionLabel;
  if (collapseIcon) {
    collapseIcon.classList.toggle("fa-chevron-left", !isCollapsed);
    collapseIcon.classList.toggle("fa-chevron-right", isCollapsed);
  }
  if (collapseBtn) {
    collapseBtn.setAttribute("aria-label", `${actionLabel} sidebar`);
  }
  if (sidebarNavTooltipBtn === collapseBtn && shouldShowSidebarNavTooltip()) {
    positionSidebarNavTooltip(collapseBtn);
  }
}
function toggleSidebarCollapse() {
    isCollapsed = !isCollapsed;
    if (isCollapsed) {
        clearTimeout(chevronRevealTimer);
    document.body.classList.remove("chevrons-wait");
    document.body.classList.add("sidebar-collapsed");
    } else {
    document.body.classList.add("chevrons-wait");
    document.body.classList.remove("sidebar-collapsed");
    hideSidebarNavTooltip();
        scheduleChevronFadeIn();
    }
  syncSidebarCollapseButtonUi();
  if (isCollapsed) {
    restoreSidebarNavTooltipIfHovered();
  }
  syncIndicatorWithSidebarToggle();
}
function getSidebarNavIndicatorRoot() {
  return document.getElementById("sidebar-nav-viewport");
}
function getIndicatorY(element) {
    const root = getSidebarNavIndicatorRoot();
    if (!root || !element) return 0;
    const rootRect = root.getBoundingClientRect();
    const elRect = element.getBoundingClientRect();
    return Math.round(elRect.top - rootRect.top);
}
function getIndicatorTopExitY() {
  const indicator = document.getElementById("nav-indicator");
    return indicator ? -indicator.offsetHeight : -48;
}
function getIndicatorBottomExitY() {
    const root = getSidebarNavIndicatorRoot();
  return root ? root.clientHeight : 1e3;
}
function isBottomNavLink(el) {
  const bottomNav = document.getElementById("sidebar-bottom-nav");
    return !!(el && bottomNav && bottomNav.contains(el));
}
function isPrimaryNavLink(el) {
  const sidebarPrimaryNav = document.getElementById("sidebar-primary-nav");
    return !!(el && sidebarPrimaryNav && sidebarPrimaryNav.contains(el));
}
function isNavCrossGroup(fromEl, toEl) {
    if (!fromEl || !toEl || fromEl === toEl) return false;
  return isBottomNavLink(fromEl) && isPrimaryNavLink(toEl) || isPrimaryNavLink(fromEl) && isBottomNavLink(toEl);
}
function applyIndicatorSize() {
  const navIndicator = document.getElementById("nav-indicator");
    if (!navIndicator) return;
  navIndicator.style.width = "";
  navIndicator.style.left = "";
  navIndicator.style.right = "";
}
function setIndicatorY(y, { animate = true } = {}) {
  const navIndicator = document.getElementById("nav-indicator");
    if (!navIndicator) return;
    const yPx = Math.round(y);
    if (!animate) {
        navIndicator.style.transition = INDICATOR_LAYOUT_TRANSITION;
        navIndicator.style.transform = `translate3d(0, ${yPx}px, 0)`;
        void navIndicator.offsetHeight;
        navIndicator.style.transition = MOTION_TRANSITION;
    } else {
        navIndicator.style.transform = `translate3d(0, ${yPx}px, 0)`;
    }
}
function syncIndicatorWithSidebarToggle() {
  const navIndicator = document.getElementById("nav-indicator");
  const aside = document.getElementById("sidebar");
  const currentActive = selectedSidebarBtn || document.querySelector(".nav-btn.active-tab");
    if (!navIndicator || !currentActive) return;
  navIndicator.style.opacity = "1";
    updateIndicator(currentActive, { animate: true });
    if (!aside) return;
    const settle = () => {
        updateIndicator(currentActive, { animate: false });
    };
    if (isReducedMotionEnabled()) {
        settle();
        return;
    }
    const onWidthDone = (e) => {
    if (e.target !== aside || e.propertyName !== "width") return;
    aside.removeEventListener("transitionend", onWidthDone);
        settle();
    };
  aside.addEventListener("transitionend", onWidthDone);
    setTimeout(() => {
    aside.removeEventListener("transitionend", onWidthDone);
        settle();
  }, motionTimeoutMs(getSidebarMotionDurationMs() + 20));
}
function updateIndicator(element, options = {}) {
  const navIndicator = document.getElementById("nav-indicator");
    if (!navIndicator || !element) return;
    let { fromEl = null, animate = true } = options;
    if (isReducedMotionEnabled()) animate = false;
    const targetY = getIndicatorY(element);
    navIndicator.style.height = `${element.offsetHeight}px`;
    applyIndicatorSize();
    const crossing = animate && isNavCrossGroup(fromEl, element);
    if (!crossing) {
        indicatorAnimToken += 1;
        setIndicatorY(targetY, { animate });
        return;
    }
    const token = ++indicatorAnimToken;
    const goingToBottom = isBottomNavLink(element);
    const exitY = goingToBottom ? getIndicatorTopExitY() : getIndicatorBottomExitY();
    const enterY = goingToBottom ? getIndicatorBottomExitY() : getIndicatorTopExitY();
    setIndicatorY(exitY, { animate: true });
    const onExitEnd = (e) => {
    if (e.propertyName && e.propertyName !== "transform") return;
    navIndicator.removeEventListener("transitionend", onExitEnd);
        if (token !== indicatorAnimToken) return;
        applyIndicatorSize();
        setIndicatorY(enterY, { animate: false });
        requestAnimationFrame(() => {
            if (token !== indicatorAnimToken) return;
            setIndicatorY(getIndicatorY(element), { animate: true });
        });
    };
  navIndicator.addEventListener("transitionend", onExitEnd);
}
function getFlyoutIndicatorY(element) {
    return Math.round(element.offsetTop);
}
const FLYOUT_LEGAL_ITEM_BUTTON_IDS = {
  "more-privacy-policy": "flyout-privacy-policy",
  "more-terms-of-service": "flyout-terms-of-service"
};
function setFlyoutItemActiveVisual(itemEl, active) {
    if (!itemEl) return;
  const icon = itemEl.querySelector("i");
    if (active) {
    itemEl.classList.remove("text-slate-400", "hover:text-white", "hover:bg-matte-800");
    itemEl.classList.add("active-flyout", "text-redneon-500");
        if (icon) {
      icon.classList.remove("text-slate-400", "group-hover:text-white");
      icon.classList.add("text-redneon-500");
        }
        return;
    }
  itemEl.classList.remove("active-flyout", "text-redneon-500");
  itemEl.classList.add("text-slate-400", "hover:text-white", "hover:bg-matte-800");
    if (icon) {
    icon.classList.remove("text-redneon-500");
    icon.classList.add("text-slate-400", "group-hover:text-white");
    }
}
function resetFlyoutIndicatorLayout(indicator) {
  if (!indicator) return;
  indicator.style.width = "";
  indicator.style.left = "";
  indicator.style.right = "";
  indicator.style.height = "";
  indicator.style.transform = "";
}
function layoutFlyoutIndicatorForItem(indicator, element) {
  if (!indicator || !element) return;
  indicator.style.height = `${element.offsetHeight}px`;
  indicator.style.width = `${element.offsetWidth}px`;
  indicator.style.left = `${element.offsetLeft}px`;
  indicator.style.right = "auto";
  indicator.style.transform = `translate3d(0, ${getFlyoutIndicatorY(element)}px, 0)`;
}
function updateFlyoutIndicator(element) {
  const flyoutContent = document.getElementById("flyout-content");
  const flyoutIndicator = document.getElementById("flyout-indicator");
    if (!flyoutContent || !flyoutIndicator) return;
    if (!element) {
    flyoutContent.classList.remove("has-flyout-selection");
    resetFlyoutIndicatorLayout(flyoutIndicator);
        return;
    }
  flyoutContent.classList.add("has-flyout-selection");
  layoutFlyoutIndicatorForItem(flyoutIndicator, element);
}
function updateFlyoutFooterIndicator(element) {
  const flyoutFooter = document.getElementById("flyout-footer");
  const flyoutFooterIndicator = document.getElementById("flyout-footer-indicator");
    if (!flyoutFooter || !flyoutFooterIndicator) return;
    if (!element) {
    flyoutFooter.classList.remove("has-flyout-selection");
    resetFlyoutIndicatorLayout(flyoutFooterIndicator);
        return;
    }
  flyoutFooter.classList.add("has-flyout-selection");
  layoutFlyoutIndicatorForItem(flyoutFooterIndicator, element);
}
function syncFlyoutFooterLegalSelection() {
  const flyoutFooter = document.getElementById("flyout-footer");
    if (!flyoutFooter) return;
  flyoutFooter.querySelectorAll(".flyout-item").forEach((item) => {
        setFlyoutItemActiveVisual(item, false);
    });
    updateFlyoutFooterIndicator(null);
    const buttonId = FLYOUT_LEGAL_ITEM_BUTTON_IDS[selectedFlyoutItem];
    if (!buttonId) return;
    const activeBtn = document.getElementById(buttonId);
    if (!activeBtn) return;
    setFlyoutItemActiveVisual(activeBtn, true);
    updateFlyoutFooterIndicator(activeBtn);
}
function setFlyoutLegalFooterVisible(visible) {
  const footer = document.getElementById("flyout-footer");
    if (!footer) return;
  footer.classList.toggle("hidden", !visible);
}
function quoteJsSingleQuoted(value) {
  return `'${String(value).replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
}
function resetFlyoutTitleMotion(titleEl) {
  if (!titleEl) return;
  titleEl.classList.remove("flyout-title-exit", "flyout-title-enter-prep");
  titleEl.style.transform = "";
  titleEl.style.opacity = "";
}
function resetFlyoutSwapMotion(el) {
  if (!el) return;
  el.classList.remove("flyout-content-exit", "flyout-content-enter-prep");
}
function waitForFlyoutTitleExit(titleEl, token) {
  return new Promise((resolve) => {
    const onExitEnd = (e) => {
      if (token !== flyoutTitleAnimToken) return;
      if (e && e.propertyName !== "transform") return;
      titleEl.removeEventListener("transitionend", onExitEnd);
      resolve();
    };
    titleEl.addEventListener("transitionend", onExitEnd);
    setTimeout(() => {
      if (token !== flyoutTitleAnimToken) return;
      titleEl.removeEventListener("transitionend", onExitEnd);
      onExitEnd({ propertyName: "transform" });
    }, motionTimeoutMs(MOTION_MS + 40));
  });
}
function waitForFlyoutSwapExit(el, token) {
  return new Promise((resolve) => {
    if (!el) {
      resolve();
      return;
    }
    const onExitEnd = (e) => {
      if (token !== flyoutContentAnimToken) return;
      if (e && e.propertyName !== "transform") return;
      el.removeEventListener("transitionend", onExitEnd);
      resolve();
    };
    el.addEventListener("transitionend", onExitEnd);
    setTimeout(() => {
      if (token !== flyoutContentAnimToken) return;
      el.removeEventListener("transitionend", onExitEnd);
      onExitEnd({ propertyName: "transform" });
    }, motionTimeoutMs(MOTION_MS + 40));
  });
}
function applyFlyoutMenuContent(type) {
  const contentEl = document.getElementById("flyout-content");
  const flyoutIndicator = document.getElementById("flyout-indicator");
  if (!contentEl || !flyoutData[type]) return;
  const indicatorMarkup = flyoutIndicator ? flyoutIndicator.outerHTML : "";
  contentEl.innerHTML = indicatorMarkup + flyoutItemsForMenu(type).map((item) => {
    if (item.type === "divider") {
      return `<div class="flyout-rule flyout-rule--section" role="separator" aria-hidden="true"></div>`;
    }
        const flyoutReason = item.href ? null : flyoutNavDisabledReason(item.id);
        const navDisabled = flyoutReason != null;
        const isSelected = !item.href && !navDisabled && selectedFlyoutItem === item.id;
    const iconFamily = item.iconFamily || "fa-solid";
    const itemClasses = `flyout-item group relative z-10 w-full h-12 flex items-center space-x-2 px-4 rounded-lg text-slate-400 hover:text-white hover:bg-matte-800 text-left${navDisabled ? " flyout-item--disabled is-nav-disabled" : ""}${isSelected ? " active-flyout" : ""}`;
    const iconMarkup = `<i class="${iconFamily} ${item.icon} w-5 text-center flex-shrink-0 ${isSelected ? "text-redneon-500" : "text-slate-400 group-hover:text-white"}"></i>`;
        if (item.href) {
            return `
            <a href="${item.href}" target="_blank" rel="noopener noreferrer" onclick="closeFlyout()" class="${itemClasses}">
                ${iconMarkup}
                <span>${item.name}</span>
            </a>
        `;
        }
        if (navDisabled) {
            return `
            <button type="button" disabled class="${itemClasses}" aria-disabled="true">
                ${iconMarkup}
                <span>${escapeHtmlAttr(item.name)}</span>
            </button>
        `;
        }
        return `
            <button type="button" onclick="selectFlyoutItem('${item.id}', ${quoteJsSingleQuoted(item.name)})" class="${itemClasses}">
                ${iconMarkup}
                <span>${escapeHtmlAttr(item.name)}</span>
            </button>
        `;
  }).join("");
  const selectedBtn = selectedFlyoutItem ? contentEl.querySelector(".flyout-item.active-flyout") : null;
  if (type === "more") {
        syncFlyoutFooterLegalSelection();
        if (FLYOUT_LEGAL_ITEM_BUTTON_IDS[selectedFlyoutItem]) {
            updateFlyoutIndicator(null);
        } else {
            updateFlyoutFooterIndicator(null);
    updateFlyoutIndicator(selectedBtn || null);
        }
    } else {
        updateFlyoutFooterIndicator(null);
        updateFlyoutIndicator(selectedBtn || null);
    }
}
function animateFlyoutTitleSwap(nextTitle) {
  const titleEl = document.getElementById("flyout-title");
  if (!titleEl) return Promise.resolve();
  const next = String(nextTitle || "");
  if (isReducedMotionEnabled() || titleEl.textContent === next) {
    flyoutTitleAnimToken += 1;
    titleEl.textContent = next;
    resetFlyoutTitleMotion(titleEl);
    return Promise.resolve();
  }
  flyoutTitleAnimToken += 1;
  const token = flyoutTitleAnimToken;
  resetFlyoutTitleMotion(titleEl);
  void titleEl.offsetHeight;
  titleEl.classList.add("flyout-title-exit");
  return waitForFlyoutTitleExit(titleEl, token).then(() => {
    if (token !== flyoutTitleAnimToken) return;
    titleEl.textContent = next;
    titleEl.classList.remove("flyout-title-exit");
    titleEl.classList.add("flyout-title-enter-prep");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (token !== flyoutTitleAnimToken) return;
        titleEl.classList.remove("flyout-title-enter-prep");
      });
    });
  });
}
function animateFlyoutBodySwap(type, applyFn) {
  const contentEl = document.getElementById("flyout-content");
  const footerEl = document.getElementById("flyout-footer");
  const showFooter = type === "more";
  const footerWasVisible = !!(footerEl && !footerEl.classList.contains("hidden"));
  if (!contentEl) return Promise.resolve();
  if (isReducedMotionEnabled()) {
    flyoutContentAnimToken += 1;
    applyFn?.();
    setFlyoutLegalFooterVisible(showFooter);
    resetFlyoutSwapMotion(contentEl);
    resetFlyoutSwapMotion(footerEl);
    return Promise.resolve();
  }
  flyoutContentAnimToken += 1;
  const token = flyoutContentAnimToken;
  resetFlyoutSwapMotion(contentEl);
  resetFlyoutSwapMotion(footerEl);
  void contentEl.offsetHeight;
  contentEl.classList.add("flyout-content-exit");
  if (footerWasVisible) footerEl.classList.add("flyout-content-exit");
  const exitWaits = [waitForFlyoutSwapExit(contentEl, token)];
  if (footerWasVisible) exitWaits.push(waitForFlyoutSwapExit(footerEl, token));
  return Promise.all(exitWaits).then(() => {
    if (token !== flyoutContentAnimToken) return;
    applyFn?.();
    setFlyoutLegalFooterVisible(showFooter);
    resetFlyoutSwapMotion(contentEl);
    resetFlyoutSwapMotion(footerEl);
    contentEl.classList.add("flyout-content-enter-prep");
    if (showFooter) footerEl.classList.add("flyout-content-enter-prep");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (token !== flyoutContentAnimToken) return;
        contentEl.classList.remove("flyout-content-enter-prep");
        footerEl?.classList.remove("flyout-content-enter-prep");
      });
    });
  });
}
function setFlyoutParentChevron(parentBtn, open) {
  if (!parentBtn) return;
  const chevron = parentBtn.querySelector(".chevron-icon");
  if (!chevron) return;
  chevron.classList.toggle("rotate-90", open);
}
async function switchFlyout(type, parentBtn) {
  const flyout = document.getElementById("flyout-panel");
  if (!flyout || !flyoutData[type] || !isFlyoutPanelOpen()) {
    openFlyout(type, parentBtn);
    return;
  }
  if (activeFlyoutType === type) return;
  const prevParent = activeFlyoutParentBtn;
  setFlyoutParentChevron(prevParent, false);
  const nextTitle = flyoutData[type].title;
  await Promise.all([
    animateFlyoutTitleSwap(nextTitle),
    animateFlyoutBodySwap(type, () => applyFlyoutMenuContent(type))
  ]);
    activeFlyoutType = type;
    activeFlyoutParentBtn = parentBtn;
  setFlyoutParentChevron(parentBtn, true);
  hideSidebarNavTooltip();
}
function openFlyout(type, parentBtn) {
  const flyout = document.getElementById("flyout-panel");
  const titleEl = document.getElementById("flyout-title");
  if (!flyoutData[type]) return;
  if (isFlyoutPanelOpen() && activeFlyoutType && activeFlyoutType !== type) {
    void switchFlyout(type, parentBtn);
    return;
  }
  setFlyoutLegalFooterVisible(type === "more");
  flyoutTitleAnimToken += 1;
  flyoutContentAnimToken += 1;
  resetFlyoutTitleMotion(titleEl);
  resetFlyoutSwapMotion(document.getElementById("flyout-content"));
  resetFlyoutSwapMotion(document.getElementById("flyout-footer"));
  setFlyoutParentChevron(activeFlyoutParentBtn, false);
  activeFlyoutType = type;
  activeFlyoutParentBtn = parentBtn;
  if (titleEl) titleEl.textContent = flyoutData[type].title;
  applyFlyoutMenuContent(type);
  flyout.classList.remove("-translate-x-full", "opacity-0", "pointer-events-none");
  flyout.classList.add("translate-x-0", "opacity-100");
  flyout.setAttribute("aria-hidden", "false");
  clearFlyoutSidebarTooltipOverlapDim();
  stopSidebarNavTooltipPoll();
  stopSidebarNavTooltipTrack();
  hideSidebarNavTooltip();
  setFlyoutParentChevron(parentBtn, true);
}
window.cafeTourShell = {
  prepareForTour() {
    if (typeof closeSettingsModal === "function") closeSettingsModal();
    if (typeof window.closeNotificationDropdown === "function") window.closeNotificationDropdown();
    if (typeof window.closeDiscordProfileMenu === "function") window.closeDiscordProfileMenu();
    if (isMobileLayout() && !document.body.classList.contains("mobile-nav-open")) {
      setMobileNavOpen(true);
    }
  },
  openFlyoutMenu(type) {
    if (!flyoutData[type]) return;
    const parentBtn = findNavBtnForSidebarTab(type);
    if (!parentBtn) return;
    openFlyout(type, parentBtn);
  },
  closeFlyoutMenu() {
    if (isFlyoutPanelOpen()) closeFlyout();
  }
};
function closeFlyout() {
  const flyout = document.getElementById("flyout-panel");
  const parentBtn = activeFlyoutParentBtn;
    setFlyoutLegalFooterVisible(false);
  flyout.classList.add("-translate-x-full", "opacity-0", "pointer-events-none");
  flyout.classList.remove("translate-x-0", "opacity-100");
  flyout.setAttribute("aria-hidden", "true");
  clearFlyoutSidebarTooltipOverlapDim();
  setFlyoutParentChevron(parentBtn, false);
  flyoutTitleAnimToken += 1;
  flyoutContentAnimToken += 1;
  resetFlyoutTitleMotion(document.getElementById("flyout-title"));
  resetFlyoutSwapMotion(document.getElementById("flyout-content"));
  resetFlyoutSwapMotion(document.getElementById("flyout-footer"));
    activeFlyoutType = null;
    activeFlyoutParentBtn = null;
  restoreSidebarNavTooltipAfterFlyout(parentBtn);
}
const SETTINGS_STORAGE_KEY = "cafeCoreSettings";
const UI_SOUND_PRESET_IDS = ["standard", "soft", "bright"];
const UI_REFRESH_HZ_VALUES = [60, 120, 240];
const CAFE_THEME_IDS =
  window.CafeTheme?.ids || ["raven", "arctic", "ember", "grove", "amethyst", "sakura"];
const defaultSettings = {
    compactSidebar: null,
    systemSounds: false,
  uiSoundPreset: "standard",
    interfaceRefreshHz: 240,
  reducedMotion: false,
  colorTheme: "raven"
};
let appSettings = { ...defaultSettings };
let settingsModalOpen = false;
let settingsModalCloseTimer = null;
function isReducedMotionEnabled() {
    return !!appSettings.reducedMotion;
}
function scrollBehaviorOption() {
  return isReducedMotionEnabled() ? "auto" : "smooth";
}
const SCROLL_TO_TOP_SHOW_PX = 160;
const SCROLL_TO_TOP_DURATION_MS = 1000;
let scrollToTopBound = false;
let scrollToTopAnimToken = 0;
let activeScrollToTop = null;
function cancelActiveScrollToTop() {
  if (!activeScrollToTop) return;
  scrollToTopAnimToken += 1;
  activeScrollToTop.el.style.scrollBehavior = activeScrollToTop.previousScrollBehavior;
  activeScrollToTop = null;
}
function handleScrollToTopUserInterrupt() {
  const active = activeScrollToTop;
  if (!active) return;
  const expected = active.lastTop;
  if (expected == null) return;
  if (Math.abs(active.el.scrollTop - expected) <= 3) return;
  cancelActiveScrollToTop();
}
function isScrollToTopContextActive() {
  const host = getMainContentScrollHost();
  if (!host) return false;
  if (host.querySelector(".page-aim-trainer--session.main-page-active")) return false;
  return true;
}
function mainContentScrollTop() {
  const host = getMainContentScrollHost();
  return host ? host.scrollTop : 0;
}
function updateScrollToTopButton() {
  const btn = document.getElementById("scroll-to-top-btn");
  const host = getMainContentScrollHost();
  if (!btn || !host) return;
  const show = isScrollToTopContextActive() && mainContentScrollTop() > SCROLL_TO_TOP_SHOW_PX;
  btn.classList.toggle("is-visible", show);
  btn.setAttribute("aria-hidden", show ? "false" : "true");
  btn.tabIndex = show ? 0 : -1;
}
function smoothScrollElementToTop(el) {
  if (!el) return;
  cancelHomeHubAccordionScroll();
  cancelActiveScrollToTop();
  scrollToTopAnimToken += 1;
  const animToken = scrollToTopAnimToken;
  if (isReducedMotionEnabled()) {
    if (typeof el.scrollTo === "function") {
      el.scrollTo({ top: 0, left: 0, behavior: "auto" });
    } else {
      el.scrollTop = 0;
    }
    return;
  }
  const start = el.scrollTop;
  if (start <= 0) return;
  const durationMs = SCROLL_TO_TOP_DURATION_MS;
  const previousScrollBehavior = el.style.scrollBehavior;
  el.style.scrollBehavior = "auto";
  activeScrollToTop = { el, token: animToken, previousScrollBehavior, lastTop: start };
  const t0 = performance.now();
  function easeOutCubic(t) {
    return 1 - (1 - t) ** 3;
  }
  function setScrollToTopPosition(nextTop) {
    el.scrollTop = nextTop;
    if (activeScrollToTop?.token === animToken) activeScrollToTop.lastTop = el.scrollTop;
  }
  function finishScrollToTop() {
    if (animToken !== scrollToTopAnimToken) return;
    setScrollToTopPosition(0);
    el.style.scrollBehavior = previousScrollBehavior;
    if (activeScrollToTop?.token === animToken) activeScrollToTop = null;
  }
  function step(now) {
    if (animToken !== scrollToTopAnimToken) {
      if (activeScrollToTop?.token === animToken) activeScrollToTop = null;
      el.style.scrollBehavior = previousScrollBehavior;
      return;
    }
    const t = Math.min(1, (now - t0) / durationMs);
    const eased = easeOutCubic(t);
    setScrollToTopPosition(Math.max(0, Math.round(start * (1 - eased))));
    if (t < 1) requestAnimationFrame(step);
    else finishScrollToTop();
  }
  step(t0 + 1);
  requestAnimationFrame(step);
}
function scrollMainContentToTop() {
  const host = getMainContentScrollHost();
  if (!host) return;
  smoothScrollElementToTop(host);
}
const MAIN_CONTENT_EDGE_OVERSCROLL_MAX_PX = 14;
const MAIN_CONTENT_EDGE_OVERSCROLL_RESET_MS = 150;
const MAIN_CONTENT_EDGE_OVERSCROLL_CLASS = "main-page--bottom-overscroll";
function getMainContentOverscrollTargets() {
  const inner = document.getElementById("main-content-inner");
  if (!inner) return [];
  return Array.from(inner.querySelectorAll(".main-page.main-page-active"));
}
const mainContentNestedScrollableCache = new WeakMap();
function isMainContentNestedScrollableY(el) {
  if (!(el instanceof HTMLElement)) return false;
  if (mainContentNestedScrollableCache.has(el)) return mainContentNestedScrollableCache.get(el);
  const style = getComputedStyle(el);
  const oy = style.overflowY;
  if (oy !== "auto" && oy !== "scroll" && oy !== "overlay") {
    mainContentNestedScrollableCache.set(el, false);
    return false;
  }
  const scrollable = el.scrollHeight > el.clientHeight + 1;
  mainContentNestedScrollableCache.set(el, scrollable);
  return scrollable;
}
function isMainContentNestedScrollGesture(event, host) {
  const path = typeof event.composedPath === "function" ? event.composedPath() : null;
  if (path?.length) {
    for (const node of path) {
      if (node === host) break;
      if (isMainContentNestedScrollableY(node)) return true;
    }
    return false;
  }
  let el = event.target instanceof Element ? event.target : null;
  while (el && el !== host) {
    if (isMainContentNestedScrollableY(el)) return true;
    el = el.parentElement;
  }
  return false;
}
function initMainContentBottomOverscrollHint() {
  const host = getMainContentScrollHost();
  if (!host || window.__cafeMainContentBottomOverscrollBound) return;
  window.__cafeMainContentBottomOverscrollBound = true;
  let overscrollPx = 0;
  let wheelEndTimer = 0;
  function isMainContentAtTop() {
    return host.scrollTop <= 1;
  }
  function isMainContentAtBottom() {
    const maxScroll = Math.max(0, host.scrollHeight - host.clientHeight);
    return host.scrollTop >= maxScroll - 1;
  }
  function syncOverscrollTargets(px, motion) {
    const targets = getMainContentOverscrollTargets();
    const transform = px !== 0 ? `translate3d(0, ${-px}px, 0)` : "";
    const smooth = motion === "smooth" && !isReducedMotionEnabled();
    for (const el of targets) {
      el.classList.toggle(MAIN_CONTENT_EDGE_OVERSCROLL_CLASS, smooth);
      el.style.transform = transform;
    }
  }
  function clearOverscrollTargetStyles() {
    for (const el of getMainContentOverscrollTargets()) {
      el.classList.remove(MAIN_CONTENT_EDGE_OVERSCROLL_CLASS);
      el.style.transform = "";
    }
  }
  function setOverscroll(px) {
    const next = Math.max(
      -MAIN_CONTENT_EDGE_OVERSCROLL_MAX_PX,
      Math.min(MAIN_CONTENT_EDGE_OVERSCROLL_MAX_PX, px)
    );
    const entering = overscrollPx === 0 && next !== 0;
    overscrollPx = next;
    if (!next) {
      syncOverscrollTargets(0, "none");
      return;
    }
    syncOverscrollTargets(next, entering ? "smooth" : "none");
  }
  function resetOverscroll(animateReset = true) {
    if (!overscrollPx) return;
    clearTimeout(wheelEndTimer);
    overscrollPx = 0;
    if (animateReset && !isReducedMotionEnabled()) {
      syncOverscrollTargets(0, "smooth");
      window.setTimeout(clearOverscrollTargetStyles, MAIN_CONTENT_EDGE_OVERSCROLL_RESET_MS);
      return;
    }
    clearOverscrollTargetStyles();
  }
  function scheduleOverscrollReset() {
    clearTimeout(wheelEndTimer);
    wheelEndTimer = window.setTimeout(() => resetOverscroll(true), 110);
  }
  function nudgeEdgeOverscroll(deltaY) {
    if (isReducedMotionEnabled() || !deltaY) return;
    const resistance = 0.28;
    if (deltaY > 0) {
      if (overscrollPx < 0) {
        setOverscroll(overscrollPx + deltaY * resistance);
        scheduleOverscrollReset();
        return;
      }
      if (!isMainContentAtBottom()) {
        resetOverscroll(true);
        return;
      }
      setOverscroll(overscrollPx + deltaY * resistance);
      scheduleOverscrollReset();
      return;
    }
    if (overscrollPx > 0) {
      setOverscroll(overscrollPx + deltaY * resistance);
      scheduleOverscrollReset();
      return;
    }
    if (!isMainContentAtTop()) {
      resetOverscroll(true);
      return;
    }
    setOverscroll(overscrollPx + deltaY * resistance);
    scheduleOverscrollReset();
  }
  function handleOverscrollGesture(deltaY) {
    if (isReducedMotionEnabled() || !deltaY) return;
    if (overscrollPx > 0 && deltaY < 0) {
      nudgeEdgeOverscroll(deltaY);
      return;
    }
    if (overscrollPx < 0 && deltaY > 0) {
      nudgeEdgeOverscroll(deltaY);
      return;
    }
    if (!overscrollPx && deltaY > 0 && !isMainContentAtBottom()) return;
    if (!overscrollPx && deltaY < 0 && !isMainContentAtTop()) return;
    if (deltaY > 0 && isMainContentAtBottom()) {
      nudgeEdgeOverscroll(deltaY);
      return;
    }
    if (deltaY < 0 && isMainContentAtTop()) {
      nudgeEdgeOverscroll(deltaY);
      return;
    }
    if (overscrollPx) resetOverscroll(true);
  }
  function shouldIgnoreMainContentEdgeOverscroll(event) {
    if (isMainContentNestedScrollGesture(event, host)) {
      if (overscrollPx) resetOverscroll(true);
      return true;
    }
    return false;
  }
  host.addEventListener(
    "wheel",
    (event) => {
      if (shouldIgnoreMainContentEdgeOverscroll(event)) return;
      handleOverscrollGesture(event.deltaY);
    },
    { passive: true }
  );
  let touchLastY = 0;
  let touchGestureIgnoreNested = false;
  host.addEventListener(
    "touchstart",
    (event) => {
      touchLastY = event.touches[0]?.clientY ?? 0;
      touchGestureIgnoreNested = isMainContentNestedScrollGesture(event, host);
    },
    { passive: true }
  );
  host.addEventListener(
    "touchmove",
    (event) => {
      if (touchGestureIgnoreNested || isMainContentNestedScrollGesture(event, host)) {
        if (overscrollPx) resetOverscroll(true);
        const y = event.touches[0]?.clientY;
        if (y != null) touchLastY = y;
        return;
      }
      const y = event.touches[0]?.clientY;
      if (y == null) return;
      const deltaY = touchLastY - y;
      touchLastY = y;
      handleOverscrollGesture(deltaY * 2);
    },
    { passive: true }
  );
  host.addEventListener(
    "scroll",
    () => {
      if (overscrollPx > 0 && !isMainContentAtBottom()) resetOverscroll(true);
      if (overscrollPx < 0 && !isMainContentAtTop()) resetOverscroll(true);
    },
    { passive: true }
  );
  host.addEventListener(
    "touchend",
    () => {
      touchGestureIgnoreNested = false;
      if (overscrollPx) resetOverscroll(true);
    },
    { passive: true }
  );
  host.addEventListener(
    "touchcancel",
    () => {
      touchGestureIgnoreNested = false;
      if (overscrollPx) resetOverscroll(true);
    },
    { passive: true }
  );
}
function initScrollToTopButton() {
  const btn = document.getElementById("scroll-to-top-btn");
  const host = getMainContentScrollHost();
  if (!btn || !host || scrollToTopBound) return;
  scrollToTopBound = true;
  if (btn.parentElement !== document.body) {
    document.body.appendChild(btn);
  }
  btn.addEventListener("click", () => {
    scrollMainContentToTop();
  });
  const onScroll = () => {
    handleScrollToTopUserInterrupt();
    updateScrollToTopButton();
  };
  const onUserScrollIntent = () => {
    if (activeScrollToTop) cancelActiveScrollToTop();
  };
  host.addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("scroll", onScroll, { passive: true, capture: true });
  host.addEventListener("wheel", onUserScrollIntent, { passive: true });
  host.addEventListener("touchstart", onUserScrollIntent, { passive: true });
  host.addEventListener("pointerdown", onUserScrollIntent, { passive: true });
  window.addEventListener("resize", updateScrollToTopButton, { passive: true });
  updateScrollToTopButton();
}
function motionTimeoutMs(fallbackMs = MOTION_MS) {
    return isReducedMotionEnabled() ? 0 : fallbackMs;
}
function snapUiMotionInstant() {
  document.body.classList.remove("chevrons-wait");
  resetTopBarTitleMotion(document.getElementById("topbar-title-row"));
  const currentActive = selectedSidebarBtn || document.querySelector(".nav-btn.active-tab");
    if (currentActive) updateIndicator(currentActive, { animate: false });
}
function loadAppSettings() {
    const parsed = CoreStorage.readJson(SETTINGS_STORAGE_KEY);
  if (!parsed || typeof parsed !== "object") return { ...defaultSettings };
    return {
    compactSidebar: typeof parsed.compactSidebar === "boolean" ? parsed.compactSidebar : null,
    systemSounds: typeof parsed.systemSounds === "boolean" ? parsed.systemSounds : defaultSettings.systemSounds,
    uiSoundPreset: UI_SOUND_PRESET_IDS.includes(parsed.uiSoundPreset) ? parsed.uiSoundPreset : defaultSettings.uiSoundPreset,
    interfaceRefreshHz: UI_REFRESH_HZ_VALUES.includes(Number(parsed.interfaceRefreshHz)) ? Number(parsed.interfaceRefreshHz) : defaultSettings.interfaceRefreshHz,
    reducedMotion: !!parsed.reducedMotion,
    colorTheme: CAFE_THEME_IDS.includes(parsed.colorTheme) ? parsed.colorTheme : defaultSettings.colorTheme
  };
}
function saveAppSettings() {
    CoreStorage.writeJson(SETTINGS_STORAGE_KEY, appSettings);
}
function syncSettingsToggle(inputEl, enabled) {
    if (!inputEl) return;
    inputEl.checked = Boolean(enabled);
  inputEl.setAttribute("aria-checked", enabled ? "true" : "false");
}
function syncSettingsUiSoundGlide() {
  const root = document.getElementById("settings-ui-sound-glide");
    if (!root) return;
    root.dataset.value = appSettings.uiSoundPreset;
  if (root.dataset.glideBound === "1") {
    syncGlideSelector(root, { instant: true });
    }
    const locked = !appSettings.systemSounds;
  root.classList.toggle("glide-selector--locked", locked);
  root.setAttribute("aria-disabled", locked ? "true" : "false");
  root.querySelectorAll(".glide-selector-option").forEach((btn) => {
        btn.disabled = locked;
    });
}
function syncSettingsUiRefreshGlide() {
  const root = document.getElementById("settings-ui-refresh-glide");
  if (!root || root.dataset.glideBound !== "1") return;
  const prevIndex = parseInt(root.dataset.glideIndex ?? "0", 10);
    root.dataset.value = String(appSettings.interfaceRefreshHz);
    syncGlideSelector(root, { fromIndex: prevIndex });
}
function initSettingsUiRefreshGlide() {
  const root = document.getElementById("settings-ui-refresh-glide");
    if (!root) return;
    root.dataset.value = String(appSettings.interfaceRefreshHz);
    initGlideSelectorRoot(root, {
    valueKey: "refresh",
        onChange: () => {
            const next = Number(root.dataset.value);
            if (!UI_REFRESH_HZ_VALUES.includes(next)) return;
            appSettings.interfaceRefreshHz = next;
            saveAppSettings();
            window.CafeCore?.UiRefresh?.setHz?.(appSettings.interfaceRefreshHz);
    }
    });
}
function initSettingsUiSoundGlide() {
  const root = document.getElementById("settings-ui-sound-glide");
    if (!root) return;
    if (!root.dataset.value) root.dataset.value = appSettings.uiSoundPreset;
    initGlideSelectorRoot(root, {
    valueKey: "sound",
        onChange: () => {
            const next = root.dataset.value;
            if (!UI_SOUND_PRESET_IDS.includes(next)) return;
            appSettings.uiSoundPreset = next;
            saveAppSettings();
            window.CafeCore?.UiSound?.setPreset?.(appSettings.uiSoundPreset);
            window.CafeCore?.UiSound?.previewPreset?.();
    }
    });
    syncSettingsUiSoundGlide();
}
function syncSettingsThemePicker() {
  const grid = document.getElementById("settings-theme-grid");
  if (!grid) return;
  const active = CAFE_THEME_IDS.includes(appSettings.colorTheme) ? appSettings.colorTheme : "raven";
  grid.querySelectorAll(".settings-theme-card[data-cafe-theme]").forEach((btn) => {
    const selected = btn.dataset.cafeTheme === active;
    btn.classList.toggle("is-selected", selected);
    btn.setAttribute("aria-checked", selected ? "true" : "false");
  });
}
function buildSettingsThemePicker() {
  const grid = document.getElementById("settings-theme-grid");
  if (!grid || grid.dataset.themePickerBuilt === "1") return;
  grid.dataset.themePickerBuilt = "1";
  const meta = window.CafeTheme?.meta || {};
  const swatch = window.CafeTheme?.swatch || {};
  grid.replaceChildren();
  for (const id of CAFE_THEME_IDS) {
    const info = meta[id] || { name: id, desc: "" };
    const colors = swatch[id] || {};
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "settings-theme-card ui-interactive";
    btn.dataset.cafeTheme = id;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-checked", "false");
    const sw = document.createElement("span");
    sw.className = "settings-theme-swatch";
    sw.setAttribute("aria-hidden", "true");
    if (colors.deep) sw.style.setProperty("--swatch-deep", colors.deep);
    if (colors.surface) sw.style.setProperty("--swatch-surface", colors.surface);
    if (colors.border) sw.style.setProperty("--swatch-border", colors.border);
    if (colors.accent) sw.style.setProperty("--swatch-accent", colors.accent);
    for (let i = 0; i < 4; i++) {
      const cell = document.createElement("span");
      sw.appendChild(cell);
    }
    const copy = document.createElement("span");
    copy.className = "settings-theme-copy";
    const name = document.createElement("span");
    name.className = "settings-theme-name";
    name.textContent = info.name || id;
    const desc = document.createElement("span");
    desc.className = "settings-theme-desc";
    desc.textContent = info.desc || "";
    copy.append(name, desc);
    btn.append(sw, copy);
    btn.addEventListener("click", () => {
      const next = CAFE_THEME_IDS.includes(id) ? id : "raven";
      if (appSettings.colorTheme === next) return;
      appSettings.colorTheme = next;
      saveAppSettings();
      window.CafeTheme?.apply?.(next);
      syncSettingsThemePicker();
      if (typeof renderReactionTimeCharts === "function" && typeof loadReactionTimeScores === "function") {
        renderReactionTimeCharts(loadReactionTimeScores());
      }
    });
    grid.appendChild(btn);
  }
  syncSettingsThemePicker();
}
function applyAppSettings() {
  window.CafeTheme?.apply?.(appSettings.colorTheme);
  syncSettingsThemePicker();
  syncSettingsToggle(document.getElementById("settings-compact-sidebar"), appSettings.compactSidebar === true);
  syncSettingsToggle(document.getElementById("settings-system-sounds"), appSettings.systemSounds);
  syncSettingsToggle(document.getElementById("settings-reduced-motion"), appSettings.reducedMotion);
  document.documentElement.classList.toggle("ui-sounds-off", !appSettings.systemSounds);
    if (appSettings.systemSounds) {
        window.CafeCore?.UiSound?.unlockAudio?.();
    }
    window.CafeCore?.UiSound?.setPreset?.(appSettings.uiSoundPreset);
    syncSettingsUiSoundGlide();
    window.CafeCore?.UiRefresh?.setHz?.(appSettings.interfaceRefreshHz);
    syncSettingsUiRefreshGlide();
  document.documentElement.classList.toggle("reduce-motion", appSettings.reducedMotion);
    if (appSettings.reducedMotion) snapUiMotionInstant();
  if (currentMainPageKey === "default") {
        if (appSettings.reducedMotion) destroyHomeFeatureCardTilt();
        else initHomeFeatureCardTilt();
    }
}
function applyCompactSidebarStartupPreference() {
    if (isMobileLayout()) {
    document.body.classList.remove("sidebar-collapsed");
        return;
    }
    if (appSettings.compactSidebar === true) {
        setSidebarCollapsed(true);
    }
}
const MOBILE_LAYOUT_MQ = window.matchMedia(`(max-width: ${CAFE_MOBILE_MAX_WIDTH_PX}px)`);
function isMobileLayout() {
    return MOBILE_LAYOUT_MQ.matches;
}
function syncMobileMenuButton() {
  const btn = document.getElementById("mobile-menu-btn");
  const icon = document.getElementById("mobile-menu-icon");
  const open = document.body.classList.contains("mobile-nav-open");
    if (btn) {
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    if (icon) {
    icon.classList.toggle("fa-bars", !open);
    icon.classList.toggle("fa-xmark", open);
    }
}
function setMobileNavOpen(open) {
    if (!isMobileLayout()) {
    document.body.classList.remove("mobile-nav-open");
        syncMobileMenuButton();
        return;
    }
  document.body.classList.toggle("mobile-nav-open", open);
  const backdrop = document.getElementById("mobile-nav-backdrop");
  if (backdrop) backdrop.setAttribute("aria-hidden", open ? "false" : "true");
    syncMobileMenuButton();
    if (!open) closeFlyout();
    if (open) {
        requestAnimationFrame(() => syncIndicatorWithSidebarToggle());
    }
}
function closeMobileNav() {
    setMobileNavOpen(false);
}
function toggleMobileNav() {
  setMobileNavOpen(!document.body.classList.contains("mobile-nav-open"));
}
function applyResponsiveLayout() {
    const mobile = isMobileLayout();
  document.body.classList.toggle("layout-mobile", mobile);
    if (!mobile) {
        closeMobileNav();
    } else {
    document.body.classList.remove("sidebar-collapsed");
    hideSidebarNavTooltip();
        closeMobileNav();
    }
  applyEmptyPageNavDisabledState(document);
  if (mobile && currentMainPageKey === "aim-trainer") {
    if (typeof window.teardownAimTrainerPage === "function") window.teardownAimTrainerPage();
    void setMainPage("default").then(() => {
      syncNavUiForMainPage("default", { animate: false });
      syncPlaceholderPageView("default");
    });
    window.CafeCore?.Toast?.show?.("Aim Trainer is desktop only.");
  }
  if (mobile) {
    destroyHomeFeatureCardTilt();
  } else if (currentMainPageKey === "default") {
    initHomeFeatureCardTilt();
    }
    syncIndicatorWithSidebarToggle();
    syncMobileMenuButton();
}
function initResponsiveLayout() {
  const menuBtn = document.getElementById("mobile-menu-btn");
  const backdrop = document.getElementById("mobile-nav-backdrop");
  if (menuBtn) menuBtn.addEventListener("click", toggleMobileNav);
  if (backdrop) backdrop.addEventListener("click", closeMobileNav);
    applyResponsiveLayout();
  if (typeof MOBILE_LAYOUT_MQ.addEventListener === "function") {
    MOBILE_LAYOUT_MQ.addEventListener("change", applyResponsiveLayout);
  } else if (typeof MOBILE_LAYOUT_MQ.addListener === "function") {
        MOBILE_LAYOUT_MQ.addListener(applyResponsiveLayout);
    }
}
function setSettingsModalOpen(open) {
  const modal = document.getElementById("settings-modal");
  const settingsBtn = document.getElementById("btn-settings");
    if (!modal) return;
    clearTimeout(settingsModalCloseTimer);
    settingsModalCloseTimer = null;
    settingsModalOpen = open;
    if (open) {
        portalAppModalToBody(modal);
    modal.classList.remove("hidden");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("settings-modal-open");
        if (!isReducedMotionEnabled()) void modal.offsetHeight;
    modal.classList.add("is-open");
    if (settingsBtn) settingsBtn.setAttribute("aria-expanded", "true");
    const closeBtn = document.getElementById("settings-modal-close");
        if (closeBtn) closeBtn.focus();
        requestAnimationFrame(() => {
            syncSettingsUiSoundGlide();
            syncSettingsUiRefreshGlide();
            syncSettingsTabGlider({ instant: true });
        });
    resetFlyoutTitleMotion(document.getElementById("settings-modal-title-row"));
    resetFlyoutSwapMotion(document.querySelector("#settings-modal .settings-modal-body"));
    syncSettingsModalTitle(settingsTabId);
        return;
    }
  modal.classList.remove("is-open");
  modal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("settings-modal-open");
  if (settingsBtn) settingsBtn.setAttribute("aria-expanded", "false");
    const closeDelay = isReducedMotionEnabled() ? 0 : MOTION_MS;
    settingsModalCloseTimer = setTimeout(() => {
    modal.classList.add("hidden");
        settingsModalCloseTimer = null;
    }, closeDelay);
}
function closeSettingsModal() {
    if (!settingsModalOpen) return;
    setSettingsModalOpen(false);
}
function toggleSettingsModal() {
    setSettingsModalOpen(!settingsModalOpen);
}
function handleSettingsClick() {
    closeFlyout();
    closeMobileNav();
    closeLineupsVideoModal();
    toggleSettingsModal();
}
let settingsTabId = "system";
let settingsModalTitleAnimToken = 0;
let settingsModalBodyAnimToken = 0;
const SETTINGS_TAB_TITLES = Object.freeze({
  system: "System",
  visuals: "Visuals",
  sound: "Sound",
  admin: "Admin"
});
function normalizeSettingsTabId(tabId) {
  const id =
    tabId === "visuals" || tabId === "sound" || tabId === "admin" ? tabId : "system";
  if (id === "admin" && !isCafeNavAdmin()) return "system";
  return id;
}
function readTabBtnPanelLabel(btn, fallback) {
  const label = btn?.querySelector(".settings-tab-btn-label")?.textContent?.trim();
  return label || fallback || "";
}
function readTabBtnPanelIcon(btn, fallback) {
  const icon = btn?.querySelector(".settings-tab-btn-icon");
  if (icon) {
    const fa = getTopBarIconClassesFromEl(icon);
    if (fa) return fa;
  }
  return fallback || "fa-solid fa-gear";
}
function settingsTabPanelMeta(tabId) {
  const id = normalizeSettingsTabId(tabId);
  const btn = document.querySelector(`#settings-tab-row .settings-tab-btn[data-settings-tab="${id}"]`);
  return {
    title: readTabBtnPanelLabel(btn, SETTINGS_TAB_TITLES[id]),
    icon: readTabBtnPanelIcon(btn, SETTINGS_TAB_ICONS[id])
  };
}
const SETTINGS_TAB_ICONS = Object.freeze({
  system: "fa-solid fa-desktop",
  visuals: "fa-solid fa-palette",
  sound: "fa-solid fa-volume-high",
  admin: "fa-solid fa-shield-halved"
});
function waitForSettingsModalSwapExit(el, token, liveToken) {
  return new Promise((resolve) => {
    if (!el) {
      resolve();
      return;
    }
    const onExitEnd = (e) => {
      if (token !== liveToken()) return;
      if (e && e.propertyName !== "transform") return;
      el.removeEventListener("transitionend", onExitEnd);
      resolve();
    };
    el.addEventListener("transitionend", onExitEnd);
    setTimeout(() => {
      if (token !== liveToken()) return;
      el.removeEventListener("transitionend", onExitEnd);
      onExitEnd({ propertyName: "transform" });
    }, motionTimeoutMs(MOTION_MS + 40));
  });
}
function animateSettingsModalTitleSwap(nextTitle, iconClasses) {
  const row = document.getElementById("settings-modal-title-row");
  const titleEl = document.getElementById("settings-modal-title");
  const iconEl = document.getElementById("settings-modal-title-icon");
  const motionEl = row || titleEl;
  if (!motionEl) return Promise.resolve();
  const next = String(nextTitle || "");
  const nextIcon = String(iconClasses || SETTINGS_TAB_ICONS.system);
  const sameContent =
    titleEl?.textContent === next && modalTitleIconSignature(iconEl) === normalizeFaIconClasses(nextIcon);
  if (isReducedMotionEnabled() || sameContent) {
    settingsModalTitleAnimToken += 1;
    applyModalTitleContent(titleEl, iconEl, next, nextIcon);
    resetFlyoutTitleMotion(motionEl);
    return Promise.resolve();
  }
  settingsModalTitleAnimToken += 1;
  const token = settingsModalTitleAnimToken;
  resetFlyoutTitleMotion(motionEl);
  void motionEl.offsetHeight;
  motionEl.classList.add("flyout-title-exit");
  return waitForSettingsModalSwapExit(motionEl, token, () => settingsModalTitleAnimToken).then(() => {
    if (token !== settingsModalTitleAnimToken) return;
    applyModalTitleContent(titleEl, iconEl, next, nextIcon);
    motionEl.classList.remove("flyout-title-exit");
    motionEl.classList.add("flyout-title-enter-prep");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (token !== settingsModalTitleAnimToken) return;
        motionEl.classList.remove("flyout-title-enter-prep");
      });
    });
  });
}
function animateSettingsModalBodySwap(bodyEl, applyFn) {
  if (!bodyEl) {
    applyFn?.();
    return Promise.resolve();
  }
  if (isReducedMotionEnabled()) {
    settingsModalBodyAnimToken += 1;
    applyFn?.();
    resetFlyoutSwapMotion(bodyEl);
    return Promise.resolve();
  }
  settingsModalBodyAnimToken += 1;
  const token = settingsModalBodyAnimToken;
  resetFlyoutSwapMotion(bodyEl);
  void bodyEl.offsetHeight;
  bodyEl.classList.add("flyout-content-exit");
  return waitForSettingsModalSwapExit(bodyEl, token, () => settingsModalBodyAnimToken).then(() => {
    if (token !== settingsModalBodyAnimToken) return;
    applyFn?.();
    resetFlyoutSwapMotion(bodyEl);
    bodyEl.classList.add("flyout-content-enter-prep");
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (token !== settingsModalBodyAnimToken) return;
        bodyEl.classList.remove("flyout-content-enter-prep");
      });
    });
  });
}
function syncSettingsModalTitle(tabId) {
  const titleEl = document.getElementById("settings-modal-title");
  const iconEl = document.getElementById("settings-modal-title-icon");
  const row = document.getElementById("settings-modal-title-row");
  if (!titleEl) return;
  const id = normalizeSettingsTabId(tabId);
  const { title, icon } = settingsTabPanelMeta(id);
  applyModalTitleContent(titleEl, iconEl, title, icon);
  resetFlyoutTitleMotion(row || titleEl);
}
function syncSettingsTabButtons(tabId, { instant = false, fromIndex } = {}) {
  const id = normalizeSettingsTabId(tabId);
  document.querySelectorAll(".settings-tab-btn[data-settings-tab]").forEach((btn) => {
    const selected = btn.dataset.settingsTab === id;
    btn.classList.toggle("active", selected);
    btn.setAttribute("aria-selected", selected ? "true" : "false");
  });
  syncSettingsTabGlider({ instant, fromIndex });
}
function applySettingsTabContent(tabId) {
  const id = normalizeSettingsTabId(tabId);
  settingsTabId = id;
  document.querySelectorAll(".settings-modal-section[data-settings-section]").forEach((section) => {
    const show = section.dataset.settingsSection === id;
    section.hidden = !show;
    section.classList.toggle("hidden", !show);
  });
}
function verticalTabGliderAnimToken(row) {
  if (!row) return 0;
  return parseInt(row.dataset.tabGliderAnimToken || "0", 10) || 0;
}
function nextVerticalTabGliderAnimToken(row) {
  const token = verticalTabGliderAnimToken(row) + 1;
  row.dataset.tabGliderAnimToken = String(token);
  return token;
}
function finishVerticalTabGlider(glider, top, height) {
    if (!glider) return;
  glider.style.transition = "";
    glider.style.top = `${top}px`;
    glider.style.height = `${height}px`;
}
function animateVerticalTabGliderCross(row, glider, fromBtn, toBtn, fromIndex, toIndex) {
  const viewport = getSettingsTabGliderViewport(row, glider);
  if (!viewport) return;
  const token = nextVerticalTabGliderAnimToken(row);
    const transition = `top ${MOTION_MS}ms ${MOTION_EASE}`;
    const fromTop = getVerticalTabGliderY(viewport, fromBtn);
    const fromH = fromBtn.offsetHeight;
    const toTop = getVerticalTabGliderY(viewport, toBtn);
    const toH = toBtn.offsetHeight;
    const wrapH = fromH;
    const goingDown = toIndex > fromIndex;
    const { topExit, bottomExit } = verticalTabGliderSlideBounds(viewport, wrapH);
    const exitTop = goingDown ? topExit : bottomExit;
    const enterTop = goingDown ? bottomExit : topExit;
  const settleGlider = () => {
    if (verticalTabGliderAnimToken(row) !== token) return;
    finishVerticalTabGlider(glider, toTop, toH);
  };
  const fallbackMs = motionTimeoutMs(MOTION_MS * 3 + 80);
  const fallbackTimer = setTimeout(settleGlider, fallbackMs);
  row.classList.remove("is-instant");
  glider.style.transition = "none";
    glider.style.top = `${fromTop}px`;
    glider.style.height = `${wrapH}px`;
    void glider.offsetHeight;
    glider.style.transition = transition;
    glider.style.top = `${exitTop}px`;
    const onExitEnd = (e) => {
    if (e.propertyName !== "top") return;
    if (token !== verticalTabGliderAnimToken(row)) return;
    glider.removeEventListener("transitionend", onExitEnd);
    glider.style.transition = "none";
        glider.style.top = `${enterTop}px`;
        glider.style.height = `${wrapH}px`;
        void glider.offsetHeight;
        requestAnimationFrame(() => {
      if (token !== verticalTabGliderAnimToken(row)) return;
            glider.style.transition = transition;
            glider.style.top = `${toTop}px`;
            const onEnterEnd = (e2) => {
        if (e2.propertyName !== "top") return;
        if (token !== verticalTabGliderAnimToken(row)) return;
        glider.removeEventListener("transitionend", onEnterEnd);
        clearTimeout(fallbackTimer);
                finishVerticalTabGlider(glider, toTop, toH);
            };
      glider.addEventListener("transitionend", onEnterEnd);
        });
    };
  glider.addEventListener("transitionend", onExitEnd);
}
function syncVerticalTabGlider(row, glider, { instant = false, fromIndex } = {}) {
    if (!row || !glider) return;
  const viewport = getSettingsTabGliderViewport(row, glider);
  const buttons = [...row.querySelectorAll(".settings-tab-btn")];
  const activeBtn = row.querySelector(".settings-tab-btn.active");
    if (!activeBtn || !buttons.length) return;
    const activeIndex = buttons.indexOf(activeBtn);
    if (activeIndex < 0) return;
    const prevIndex = fromIndex ?? parseInt(row.dataset.glideIndex ?? String(activeIndex), 10);
    row.dataset.glideIndex = String(activeIndex);
    const toTop = viewport ? getVerticalTabGliderY(viewport, activeBtn) : activeBtn.offsetTop;
    const toH = activeBtn.offsetHeight;
    const reduceMotion = isReducedMotionEnabled();
    if (instant || reduceMotion) {
    nextVerticalTabGliderAnimToken(row);
    row.classList.add("is-instant");
        finishVerticalTabGlider(glider, toTop, toH);
    requestAnimationFrame(() => row.classList.remove("is-instant"));
        return;
    }
  if (shouldUseGliderWrapAnimation(prevIndex, activeIndex, buttons.length) && buttons[prevIndex]) {
        animateVerticalTabGliderCross(row, glider, buttons[prevIndex], activeBtn, prevIndex, activeIndex);
        return;
    }
  if (prevIndex !== activeIndex) nextVerticalTabGliderAnimToken(row);
  glider.style.transition = "";
    glider.style.top = `${toTop}px`;
    glider.style.height = `${toH}px`;
  glider.style.width = "";
  glider.style.left = "";
  glider.style.right = "";
}
function syncSettingsTabGlider({ instant = false, fromIndex } = {}) {
    syncVerticalTabGlider(
    document.getElementById("settings-tab-row"),
    document.getElementById("settings-tab-glider"),
        { instant, fromIndex }
    );
}
function setSettingsTab(tabId, { instant = false, fromIndex } = {}) {
  const id = normalizeSettingsTabId(tabId);
  const sameTab = settingsTabId === id;
  if (instant || isReducedMotionEnabled() || sameTab) {
    applySettingsTabContent(id);
    syncSettingsTabButtons(id, { instant: true, fromIndex });
    syncSettingsModalTitle(id);
    return;
  }
  const row = document.getElementById("settings-tab-row");
  const resolvedFrom = fromIndex ?? parseInt(row?.dataset.glideIndex ?? "0", 10);
  syncSettingsTabButtons(id, { instant: false, fromIndex: resolvedFrom });
  const bodyEl = document.querySelector("#settings-modal .settings-modal-body");
  const { title: nextTitle, icon: nextIcon } = settingsTabPanelMeta(id);
  animateSettingsModalTitleSwap(nextTitle, nextIcon);
  animateSettingsModalBodySwap(bodyEl, () => {
    applySettingsTabContent(id);
  });
}
function initSettingsModalTabs() {
  const row = document.getElementById("settings-tab-row");
  if (!row || row.dataset.settingsTabsBound === "1") return;
  row.dataset.settingsTabsBound = "1";
  row.querySelectorAll(".settings-tab-btn[data-settings-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.classList.contains("active")) return;
      const fromIndex = parseInt(row.dataset.glideIndex ?? "0", 10);
            setSettingsTab(btn.dataset.settingsTab, { fromIndex });
        });
    });
    setSettingsTab(settingsTabId, { instant: true });
  window.addEventListener("resize", () => syncSettingsTabGlider({ instant: true }));
}
function portalAppModalToBody(modal) {
    if (!modal || modal.parentElement === document.body) return;
    document.body.appendChild(modal);
}
function initAppModalPortals() {
  portalAppModalToBody(document.getElementById("settings-modal"));
  portalAppModalToBody(document.getElementById("lineups-video-modal"));
  portalAppModalToBody(document.getElementById("brand-logo-modal"));
}
function navFlagsApiUrl() {
  const origin = typeof window.__CAFE_AUTH_ORIGIN === "string" ? window.__CAFE_AUTH_ORIGIN.trim().replace(/\/$/, "") : "";
  return origin ? `${origin}/api/nav-flags` : "/api/nav-flags";
}
function applyNavFlags(next) {
  navFlags = {
    scrims: next?.scrims === true,
    mouseCompare: next?.mouseCompare !== false
  };
  applyEmptyPageNavDisabledState(document);
  const flyout = document.getElementById("flyout-panel");
  const flyoutOpen = flyout && !flyout.classList.contains("-translate-x-full") && flyout.getAttribute("aria-hidden") === "false";
  if (flyoutOpen && activeFlyoutType) applyFlyoutMenuContent(activeFlyoutType);
}
async function refreshNavFlags() {
  const api = window.CafeApiStatus;
  if (typeof api?.shouldMonitorApi === "function" && api.shouldMonitorApi()) {
    const cached = api.getNavFlagsFromLastPing?.();
    if (cached) {
      applyNavFlags(cached);
      return;
    }
    try {
      const ok = await api.check?.();
      if (ok) {
        const fromPing = api.getNavFlagsFromLastPing?.();
        if (fromPing) {
          applyNavFlags(fromPing);
          return;
        }
      }
    } catch {
    }
  }
  try {
    const res = await fetch(navFlagsApiUrl(), { credentials: "include", cache: "no-store" });
    if (res.ok) {
      applyNavFlags(await res.json());
      return;
    }
  } catch {
  }
  try {
    const res = await fetch("data/nav-flags.json", { cache: "no-store" });
    if (res.ok) applyNavFlags(await res.json());
  } catch {
  }
}
function syncAdminSettingsAccess() {
  const admin = isCafeNavAdmin();
  const btn = document.querySelector('.settings-tab-btn[data-settings-tab="admin"]');
  if (btn) {
    btn.hidden = !admin;
    btn.classList.toggle("hidden", !admin);
  }
  if (!admin && settingsTabId === "admin") setSettingsTab("system", { instant: true });
  syncSettingsTabGlider({ instant: true });
}
function initSettingsModal() {
  const modal = document.getElementById("settings-modal");
  const backdrop = document.getElementById("settings-modal-backdrop");
  const closeBtn = document.getElementById("settings-modal-close");
  const compactToggle = document.getElementById("settings-compact-sidebar");
  const soundsToggle = document.getElementById("settings-system-sounds");
  const motionToggle = document.getElementById("settings-reduced-motion");
    if (!modal) return;
    initSettingsModalTabs();
    buildSettingsThemePicker();
  if (backdrop) backdrop.addEventListener("click", closeSettingsModal);
  if (closeBtn) closeBtn.addEventListener("click", closeSettingsModal);
    if (compactToggle) {
    compactToggle.addEventListener("change", () => {
            if (appSettings.compactSidebar === null) {
                appSettings.compactSidebar = true;
            } else {
                appSettings.compactSidebar = compactToggle.checked;
            }
            saveAppSettings();
            applyAppSettings();
        });
    }
    if (soundsToggle) {
    soundsToggle.addEventListener("change", () => {
            appSettings.systemSounds = soundsToggle.checked;
            saveAppSettings();
            applyAppSettings();
        });
    }
    if (motionToggle) {
    motionToggle.addEventListener("change", () => {
            appSettings.reducedMotion = motionToggle.checked;
            saveAppSettings();
            applyAppSettings();
        });
    }
    initSettingsUiSoundGlide();
    initSettingsUiRefreshGlide();
  const replayTourBtn = document.getElementById("settings-replay-tour");
  replayTourBtn?.addEventListener("click", () => {
    closeSettingsModal();
    if (typeof window.startCafeProductTour === "function") {
      window.startCafeProductTour({ force: true });
    }
  });
}
function initModalEscapeClose() {
  document.addEventListener("keydown", (event2) => {
    if (event2.key !== "Escape") return;
    const lineupsVideoModal = document.getElementById("lineups-video-modal");
    if (lineupsVideoModal && !lineupsVideoModal.classList.contains("hidden")) {
      const speedMenuEl = document.getElementById("lineups-player-speed-menu");
            if (speedMenuEl && !speedMenuEl.hidden) {
                closeLineupsSpeedMenu();
                return;
            }
            closeLineupsVideoModal();
            return;
        }
    const settingsModal = document.getElementById("settings-modal");
    if (settingsModal && !settingsModal.classList.contains("hidden")) {
            closeSettingsModal();
            return;
        }
    const aimSettingsModal = document.getElementById("aim-trainer-settings-modal");
    if (aimSettingsModal && aimSettingsModal.classList.contains("is-open")) {
            window.AimTrainerSettings?.close?.();
            return;
        }
    const reactionSettingsModal = document.getElementById("reaction-time-settings-modal");
    if (reactionSettingsModal && reactionSettingsModal.classList.contains("is-open")) {
      window.closeReactionTimeSettingsModal?.();
      return;
    }
    const cpsSettingsModal = document.getElementById("cps-tester-settings-modal");
    if (cpsSettingsModal && cpsSettingsModal.classList.contains("is-open")) {
      window.closeCpsTesterSettingsModal?.();
      return;
    }
    const notificationDropdownEl = document.getElementById("notification-dropdown");
    if (notificationDropdownEl?.classList.contains("dropdown-open")) {
      window.closeNotificationDropdown?.();
      return;
    }
    const discordMenuEl = document.getElementById("discord-profile-menu");
    if (discordMenuEl?.classList.contains("dropdown-open")) {
      window.closeDiscordProfileMenu?.();
      return;
    }
    if (isMobileLayout() && document.body.classList.contains("mobile-nav-open")) {
            if (activeFlyoutType) {
                closeFlyout();
                return;
            }
            closeMobileNav();
            return;
        }
    const brandLogoModal = document.getElementById("brand-logo-modal");
    if (brandLogoModal && !brandLogoModal.classList.contains("hidden")) {
            closeBrandLogoPreview();
        }
    });
}
function handleSidebarClick(clickedBtn, tabType) {
    closeSettingsModal();
    closeLineupsVideoModal();
  if (tabType === "tools" || tabType === "more" || tabType === "matchmaking") {
    if (isMobileLayout() && !document.body.classList.contains("mobile-nav-open")) {
            setMobileNavOpen(true);
        }
        if (activeFlyoutType === tabType) {
            closeFlyout();
    } else if (activeFlyoutType && isFlyoutPanelOpen()) {
      void switchFlyout(tabType, clickedBtn);
        } else {
            openFlyout(tabType, clickedBtn);
        }
        return;
    }
    if (isMainPageNavDisabled(mainPageKeyForSidebarTab(tabType))) return;
    closeFlyout();
    closeMobileNav();
    const pageKey = mainPageKeyForSidebarTab(tabType);
  const defaultStubToHub = pageKey === "default" && isDefaultPageShowingStub();
    selectedFlyoutItem = null;
    const prevSelectedBtn = selectedSidebarBtn;
  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.remove("text-redneon-500", "active-tab");
    btn.classList.add("text-slate-400", "hover:text-white", "hover:bg-matte-800");
    const icon = btn.querySelector("i");
    if (icon) icon.classList.remove("text-redneon-500");
  });
    updateIndicator(clickedBtn, { fromEl: prevSelectedBtn, animate: true });
    selectedSidebarBtn = clickedBtn;
  clickedBtn.classList.remove("text-slate-400", "hover:text-white", "hover:bg-matte-800");
  clickedBtn.classList.add("text-redneon-500", "active-tab");
  const activeIcon = clickedBtn.querySelector("i");
  if (activeIcon) activeIcon.classList.add("text-redneon-500");
    setTopBarTitle(topBarLabels[tabType] || tabType, {
    iconClasses: getTopBarIconClassesFromEl(clickedBtn)
    });
    setMainPage(pageKey, { defaultStubToHub }).then(() => {
        if (!defaultStubToHub) syncPlaceholderPageView(pageKey);
    });
}
function selectFlyoutItem(itemId, itemName) {
  if (itemId === "tool-aim" && isAimTrainerMobileBlocked()) {
    window.CafeCore?.Toast?.show?.("Aim Trainer is desktop only.");
    return;
  }
  if (!findFlyoutItemDefinition(itemId) || isFlyoutItemNavDisabled(itemId)) return;
    selectedFlyoutItem = itemId;
    if (activeFlyoutParentBtn) {
        const prevSelectedBtn = selectedSidebarBtn;
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.remove("text-redneon-500", "active-tab");
      btn.classList.add("text-slate-400", "hover:text-white", "hover:bg-matte-800");
      const icon = btn.querySelector("i");
      if (icon) icon.classList.remove("text-redneon-500");
    });
        updateIndicator(activeFlyoutParentBtn, { fromEl: prevSelectedBtn, animate: true });
        selectedSidebarBtn = activeFlyoutParentBtn;
    selectedSidebarBtn.classList.remove("text-slate-400", "hover:text-white", "hover:bg-matte-800");
    selectedSidebarBtn.classList.add("text-redneon-500", "active-tab");
    const activeIcon = selectedSidebarBtn.querySelector("i");
    if (activeIcon) activeIcon.classList.add("text-redneon-500");
  }
  document.querySelectorAll(".flyout-item").forEach((btn) => {
        setFlyoutItemActiveVisual(btn, false);
    });
    const flyoutTarget = event && event.currentTarget;
    if (flyoutTarget) {
        setFlyoutItemActiveVisual(flyoutTarget, true);
    if (flyoutTarget.closest("#flyout-footer")) {
            updateFlyoutIndicator(null);
            updateFlyoutFooterIndicator(flyoutTarget);
        } else {
            updateFlyoutFooterIndicator(null);
            updateFlyoutIndicator(flyoutTarget);
        }
    }
    const flyoutBtn = flyoutTarget;
    setTopBarTitle(itemName, {
    iconClasses: getTopBarIconClassesFromEl(flyoutBtn)
    });
    const pageKey = mainPageKeyForFlyoutItem(itemId);
    setMainPage(pageKey).then(() => syncPlaceholderPageView(pageKey));
    closeFlyout();
    closeMobileNav();
}
let notifications = [];
function pushCafeNotification({ title, body, id } = {}) {
  if (!title) return;
  notifications.unshift({
    id: id || `n-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: String(title),
    body: body ? String(body) : "",
    read: false,
    createdAt: Date.now()
  });
  renderNotifications();
}
window.pushCafeNotification = pushCafeNotification;
function hasUnreadNotifications() {
    return notifications.some((n) => !n.read);
}
function updateNotificationDot() {
  const dotEl = document.getElementById("notification-dot");
    if (!dotEl) return;
  dotEl.classList.toggle("hidden", !hasUnreadNotifications());
}
function updateMarkAllReadButton() {
  const markReadBtn = document.getElementById("mark-notifications-read-btn");
  const clearBtn = document.getElementById("clear-notifications-btn");
    const empty = notifications.length === 0;
    if (markReadBtn) {
        markReadBtn.disabled = empty || !hasUnreadNotifications();
    }
    if (clearBtn) {
        clearBtn.disabled = empty;
    }
}
function renderNotifications() {
  const listEl = document.getElementById("notification-list");
    if (!listEl) return;
    if (notifications.length === 0) {
        listEl.innerHTML = '<div class="px-4 py-6 text-center text-xs text-slate-500">No notifications</div>';
        updateNotificationDot();
        updateMarkAllReadButton();
        return;
    }
  listEl.innerHTML = notifications.map((n) => `
        <button type="button" data-notification-id="${n.id}" class="notification-item ui-interactive w-full text-left px-4 py-3 hover:bg-matte-800 ${n.read ? "opacity-60" : ""}">
            <p class="text-sm font-semibold ${n.read ? "text-slate-400" : "text-white"}">${n.title}</p>
            <p class="text-xs text-slate-400 mt-1 leading-relaxed">${n.body}</p>
        </button>
    `).join("");
    updateNotificationDot();
    updateMarkAllReadButton();
}
function markAllNotificationsRead() {
    notifications.forEach((n) => {
        n.read = true;
    });
    renderNotifications();
}
let notificationDropdownPortaled = false;
let notificationDropdownPositionBound = false;
function portalNotificationDropdown() {
  const dropdown = document.getElementById("notification-dropdown");
  if (!dropdown || notificationDropdownPortaled) return;
  if (dropdown.parentElement !== document.body) {
    document.body.appendChild(dropdown);
  }
  dropdown.dataset.notificationPortaled = "1";
  notificationDropdownPortaled = true;
}
function layoutNotificationDropdown() {
  const dropdown = document.getElementById("notification-dropdown");
  const btn = document.getElementById("notification-btn");
  const topBar = document.getElementById("top-bar");
  if (!dropdown || !btn) return;
  portalNotificationDropdown();
  const btnRect = btn.getBoundingClientRect();
  const anchorBottom = topBar ? topBar.getBoundingClientRect().bottom : btnRect.bottom;
  dropdown.style.inset = "";
  dropdown.style.marginTop = "0";
  dropdown.style.top = `calc(${anchorBottom}px + var(--modal-side-rail-gap))`;
  dropdown.style.right = `${Math.round(window.innerWidth - btnRect.right)}px`;
  dropdown.style.left = "auto";
  dropdown.style.bottom = "auto";
}
function positionNotificationDropdown() {
  const dropdown = document.getElementById("notification-dropdown");
  if (!dropdown || !dropdown.classList.contains("dropdown-open")) return;
  layoutNotificationDropdown();
}
function bindNotificationDropdownPositionListeners() {
  if (notificationDropdownPositionBound) return;
  notificationDropdownPositionBound = true;
  window.addEventListener("resize", positionNotificationDropdown);
  window.addEventListener("scroll", positionNotificationDropdown, { passive: true, capture: true });
  document.getElementById("main-content")?.addEventListener("scroll", positionNotificationDropdown, {
    passive: true
  });
}
function setNotificationDropdownOpen(open) {
  const dropdown = document.getElementById("notification-dropdown");
  const btn = document.getElementById("notification-btn");
    if (!dropdown || !btn) return;
  bindNotificationDropdownPositionListeners();
  if (open) {
    hideTopbarActionTooltip();
    closeAllToolPicklists();
    window.closeDiscordProfileMenu?.();
    dropdown._notificationOpenToken = (dropdown._notificationOpenToken || 0) + 1;
    const openToken = dropdown._notificationOpenToken;
    runDropdownPanelOpenMotion(dropdown, layoutNotificationDropdown, () => {
      if (openToken !== dropdown._notificationOpenToken) return false;
      btn.setAttribute("aria-expanded", "true");
      hideTopbarActionTooltip();
      return true;
    });
    } else {
    dropdown._notificationOpenToken = (dropdown._notificationOpenToken || 0) + 1;
    hideTopbarActionTooltip();
    runDropdownPanelCloseMotion(dropdown);
    btn.setAttribute("aria-expanded", "false");
    const motionMs = getToolPicklistMenuTransitionMs();
    window.setTimeout(() => {
      restoreNotificationBtnTooltip();
    }, motionMs + 20);
  }
}
window.closeNotificationDropdown = function closeNotificationDropdown() {
  setNotificationDropdownOpen(false);
};
function initNotifications() {
  const notificationBtn = document.getElementById("notification-btn");
  const notificationDropdown = document.getElementById("notification-dropdown");
  const clearNotificationsBtn = document.getElementById("clear-notifications-btn");
  const markNotificationsReadBtn = document.getElementById("mark-notifications-read-btn");
  const listEl = document.getElementById("notification-list");
    renderNotifications();
  bindNotificationDropdownPositionListeners();
  listEl?.addEventListener("click", (event2) => {
    const btn = event2.target.closest(".notification-item[data-notification-id]");
        if (!btn) return;
    const id = btn.getAttribute("data-notification-id");
        const item = notifications.find((n) => n.id === id);
        if (item) item.read = true;
        renderNotifications();
    });
  initNotificationBtnTooltip();
    if (notificationBtn && notificationDropdown) {
    notificationBtn.addEventListener("click", (e) => {
            e.stopPropagation();
      const isOpen = notificationDropdown.classList.contains("dropdown-open");
            setNotificationDropdownOpen(!isOpen);
        });
    }
    if (markNotificationsReadBtn) {
    markNotificationsReadBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            markAllNotificationsRead();
        });
    }
    if (clearNotificationsBtn) {
    clearNotificationsBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            notifications = [];
            renderNotifications();
        });
    }
  function dismissTopbarOverlaysOnOutsideClick(e) {
    if (notificationDropdown?.classList.contains("dropdown-open")) {
      if (notificationBtn && notificationDropdown && !notificationBtn.contains(e.target) && !notificationDropdown.contains(e.target)) {
            setNotificationDropdownOpen(false);
        }
    }
    const discordBtn = document.getElementById("discord-profile-btn");
    const discordMenu = document.getElementById("discord-profile-menu");
    if (discordMenu?.classList.contains("dropdown-open")) {
      if (discordBtn && !discordBtn.contains(e.target) && !discordMenu.contains(e.target)) {
        window.closeDiscordProfileMenu?.();
      }
    }
  }
  document.addEventListener("click", dismissTopbarOverlaysOnOutsideClick, true);
}
function isTypingTarget(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.isContentEditable) return true;
  const field = el.closest("input, textarea, select");
    if (!field) return false;
  if (field.tagName === "SELECT") return true;
  if (field.tagName === "TEXTAREA") return true;
  const type = (field.type || "text").toLowerCase();
    const nonTyping = new Set([
    "button",
    "submit",
    "reset",
    "checkbox",
    "radio",
    "file",
    "image",
    "range",
    "color",
    "hidden"
    ]);
    return !nonTyping.has(type);
}
function removeFromTabOrder(root = document) {
  root.querySelectorAll("a[href], button, select, summary, [tabindex]").forEach((el) => {
    if (el.matches("input, textarea")) return;
    el.setAttribute("tabindex", "-1");
  });
}
function stripHtmlTitleAttributes(root) {
    if (!root || root.nodeType !== 1) return;
  if (root.hasAttribute("title")) root.removeAttribute("title");
  if (typeof root.querySelectorAll !== "function") return;
  root.querySelectorAll("[title]").forEach((el) => {
    el.removeAttribute("title");
  });
}
let lazyBgObserver = null;
let lazyMediaMutationObserver = null;
const BG_URL_IN_STYLE_RE = /background-image:\s*url\((['"]?)([^'")]+)\1\)/i;
function isHomeHeroPanelImage(img) {
  return !!(img && img.closest(".home-hero-panel"));
}
function applyImageLazyDefaults(img) {
  if (!img || img.tagName !== "IMG") return;
  if (!img.getAttribute("loading")) img.loading = "lazy";
  if (!img.hasAttribute("decoding")) img.decoding = "async";
  if (!img.getAttribute("fetchpriority") && !isHomeHeroPanelImage(img)) {
    img.setAttribute("fetchpriority", "low");
  }
}
function scanImageLazyDefaults(root = document) {
  const scope = root.nodeType === 1 ? root : document;
  if (scope.tagName === "IMG") applyImageLazyDefaults(scope);
  if (typeof scope.querySelectorAll !== "function") return;
  scope.querySelectorAll("img").forEach(applyImageLazyDefaults);
}
function getLazyBgObserver() {
  if (lazyBgObserver) return lazyBgObserver;
  lazyBgObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      loadLazyBackground(el);
      lazyBgObserver.unobserve(el);
    });
  }, { rootMargin: "240px 0px", threshold: 0.01 });
  return lazyBgObserver;
}
function loadLazyBackground(el) {
  if (!el || el.dataset.bgLoaded === "1") return;
  const url = el.dataset.bgUrl;
  if (!url) return;
  el.style.backgroundImage = `url(${JSON.stringify(url)})`;
  el.dataset.bgLoaded = "1";
}
function prepareLazyBackground(el) {
  if (!el || el.closest(".home-hero-panel")) return;
  if (el.dataset.bgLazyReady === "1") return;
  let url = el.getAttribute("data-bg-url") || "";
  if (!url) {
    const style = el.getAttribute("style") || "";
    const match = style.match(BG_URL_IN_STYLE_RE);
    url = match ? match[2] : "";
  }
  if (!url) return;
  el.dataset.bgUrl = url;
  el.style.backgroundImage = "";
  el.dataset.bgLazyReady = "1";
}
function observeLazyBackground(el) {
  if (!el || el.dataset.bgLoaded === "1" || !el.dataset.bgUrl) return;
  if (isReducedMotionEnabled()) {
    loadLazyBackground(el);
    return;
  }
  getLazyBgObserver().observe(el);
}
function scanLazyBackgrounds(root = document) {
  const scope = root.nodeType === 1 ? root : document;
  const scan = (el) => {
    if (el.closest(".home-hero-panel")) return;
    prepareLazyBackground(el);
    observeLazyBackground(el);
  };
  if (scope.matches?.('[style*="background-image"], [data-bg-url]')) scan(scope);
  if (typeof scope.querySelectorAll !== "function") return;
  scope.querySelectorAll('[style*="background-image"], [data-bg-url]').forEach(scan);
}
function initLazyMedia() {
  scanImageLazyDefaults(document);
  scanLazyBackgrounds(document);
  if (lazyMediaMutationObserver) return;
  lazyMediaMutationObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        scanImageLazyDefaults(node);
        scanLazyBackgrounds(node);
      });
    });
  });
  lazyMediaMutationObserver.observe(document.documentElement, { childList: true, subtree: true });
}
function initKeyboardRestrictions() {
    stripHtmlTitleAttributes(document.documentElement);
    removeFromTabOrder(document);
  document.addEventListener("focusin", (e) => {
        if (isTypingTarget(e.target)) return;
    if (typeof e.target.blur === "function") e.target.blur();
    }, true);
  document.addEventListener("keydown", (e) => {
        if (isTypingTarget(e.target)) return;
    if (e.key === "Tab" || e.key === "Enter") {
            e.preventDefault();
        }
    }, true);
    const observer = new MutationObserver((mutations) => {
        for (const m of mutations) {
      if (m.type === "attributes" && m.attributeName === "title" && m.target?.nodeType === 1) {
        m.target.removeAttribute("title");
                continue;
            }
            for (const node of m.addedNodes) {
                if (node.nodeType !== 1) continue;
                removeFromTabOrder(node);
                stripHtmlTitleAttributes(node);
            }
        }
    });
    observer.observe(document.documentElement, {
        subtree: true,
        childList: true,
        attributes: true,
    attributeFilter: ["title"]
    });
}
window.__cafeCorePicklist = {
    init: initToolPicklist,
    setValue: setToolPicklistValue,
    updateOptions: updateToolPicklistOptions,
    ensureDismiss: initToolPicklistDismiss,
    closeAll: closeAllToolPicklists,
  resetRoot: resetToolPicklistRoot
};
window.__cafeCoreGlide = {
    init: initGlideSelectorRoot,
    sync: syncGlideSelector,
  unbind: unbindGlideSelectorRoot
};
window.syncVerticalTabGlider = syncVerticalTabGlider;
window.shouldUseGliderWrapAnimation = shouldUseGliderWrapAnimation;
window.addEventListener("DOMContentLoaded", () => {
  initLazyMedia();
    initToolPicklistDismiss();
    initKeyboardRestrictions();
    appSettings = loadAppSettings();
    applyAppSettings();
    applyCompactSidebarStartupPreference();
    window.CafeCore?.UiSound?.initSidebarNavHoverSounds?.();
    window.CafeCore?.UiSound?.initLazerToggleSounds?.();
    initResponsiveLayout();
  initSidebarNavTooltips();
    initAppModalPortals();
  initScrollToTopButton();
  initMainContentBottomOverscrollHint();
  if (typeof window.initDiscordAuth === "function") window.initDiscordAuth();
  if (typeof window.initCafeAuthUiGuard === "function") window.initCafeAuthUiGuard();
  window.addEventListener("cafe-discord-auth-change", () => {
    syncAdminSettingsAccess();
    void refreshNavFlags();
  });
    initSettingsModal();
    syncAdminSettingsAccess();
    void refreshNavFlags();
    initLineupsVideoModal();
    initModalEscapeClose();
    initBrandLogoPreviewModal();
    applyEmptyPageNavDisabledState(document);
  let initialKey = window.pageLoader && window.pageLoader.pageKeyFromHash() || "default";
    initialKey = normalizeMainPageKey(initialKey);
  if (initialKey === "default" && (location.hash || "").replace(/^#/, "").trim().toLowerCase() === "lineups") {
        selectedFlyoutItem = null;
    if (window.pageLoader) window.pageLoader.syncLocationHash("default");
    }
    setMainPage(initialKey).then(() => {
        syncNavUiForMainPage(initialKey, { animate: false });
        syncPlaceholderPageView(initialKey);
    });
  window.addEventListener("hashchange", () => {
        if (!window.pageLoader) return;
    let key = window.pageLoader.pageKeyFromHash() || "default";
        key = normalizeMainPageKey(key);
        const syncNav = () => {
            syncNavUiForMainPage(key, { animate: false });
            syncPlaceholderPageView(key);
        };
        if (key !== currentMainPageKey) {
            setMainPage(key).then(syncNav);
        } else {
            syncNav();
        }
    });
    initNotifications();
  initModalCloseTooltips();
  initMainPagePrefetch();
  bindMainContentDecorLifecycle();
});
window.initGameToolPicklist = initGameToolPicklist;
window.CafeCore.mount("App", {
    mainPageIds,
    navigateToMainPage,
    navigateToFlyoutItem,
    BottleneckModel,
  tipsAndTricksPageEnabled: TIPS_AND_TRICKS_PAGE_ENABLED
});
window.resetFlyoutTitleMotion = resetFlyoutTitleMotion;
window.resetFlyoutSwapMotion = resetFlyoutSwapMotion;
window.applyModalTitleContent = applyModalTitleContent;
window.applyModalTitleIcon = applyModalTitleIcon;
window.modalTitleIconSignature = modalTitleIconSignature;
window.normalizeFaIconClasses = normalizeFaIconClasses;
window.readTabBtnPanelLabel = readTabBtnPanelLabel;
window.readTabBtnPanelIcon = readTabBtnPanelIcon;
