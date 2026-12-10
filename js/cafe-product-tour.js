(function () {
  "use strict";
  const { Storage } = window.CafeCore;
  const STORAGE_KEY = "cafe:product-tour-v1";
  const SPOT_PAD = 8;
  const STEPS = [
    {
      title: "Sidebar",
      body: "Primary navigation lives here. Home opens the hub; other sections with a chevron open a flyout menu beside the bar.",
      target: () => document.getElementById("sidebar-primary-nav"),
      prepare() {
        window.cafeTourShell?.closeFlyoutMenu?.();
      }
    },
    {
      title: "Tools",
      body: "Choose Tools to see converters, trainers, and checkers. Anything with a chevron expands a submenu instead of jumping straight to a page.",
      target: () =>
        document.querySelector("#sidebar-primary-nav button[onclick*=\"'tools'\"]") ||
        document.querySelector("#sidebar-primary-nav .parent-btn"),
      prepare() {
        window.cafeTourShell?.closeFlyoutMenu?.();
      }
    },
    {
      title: "Flyout menu",
      body: "Pick an item here to load that tool. The title matches the sidebar section; close the panel with × or by choosing Home.",
      target: () => document.getElementById("flyout-panel"),
      prepare() {
        window.cafeTourShell?.openFlyoutMenu?.("tools");
      },
      afterPrepareMs: 180
    },
    {
      title: "Main view",
      body: "Page content appears here. The top bar shows where you are and gives quick access to notifications and Discord sign-in.",
      target: () => document.querySelector("main.flex-1"),
      prepare() {
        window.cafeTourShell?.closeFlyoutMenu?.();
      }
    },
    {
      title: "Settings & more",
      body: "Settings controls sounds, motion, and layout. Use More for links, branding, and extras. Collapse frees horizontal space on desktop.",
      target: () => document.getElementById("sidebar-bottom-nav"),
      prepare() {
        window.cafeTourShell?.closeFlyoutMenu?.();
      }
    }
  ];
  let stepIndex = 0;
  let root = null;
  let scrimEl = null;
  let holeEl = null;
  let ringHostEl = null;
  let cardWrap = null;
  let arrowEl = null;
  let cardEl = null;
  let titleEl = null;
  let bodyEl = null;
  let kickerEl = null;
  let backBtn = null;
  let nextBtn = null;
  let skipBtn = null;
  let activeTarget = null;
  let layoutBound = false;
  let autoStartQueued = false;
  function tourState() {
    const raw = Storage.readJson(STORAGE_KEY, null);
    return raw && typeof raw === "object" ? raw : {};
  }
  function isComplete() {
    const state = tourState();
    return state.complete === true || state.dismissed === true;
  }
  function markComplete() {
    Storage.writeJson(STORAGE_KEY, {
      complete: true,
      dismissed: true,
      completedAt: new Date().toISOString()
    });
  }
  function reducedMotion() {
    return typeof isReducedMotionEnabled === "function" && isReducedMotionEnabled();
  }
  function ensureDom() {
    if (root) return;
    root = document.createElement("div");
    root.id = "cafe-product-tour";
    root.className = "cafe-product-tour hidden";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = `
      <div class="cafe-product-tour-hit" tabindex="-1" aria-hidden="true"></div>
      <svg class="cafe-product-tour-scrim" aria-hidden="true" focusable="false">
        <defs>
          <mask id="cafe-product-tour-hole-mask">
            <rect class="cafe-product-tour-mask-base" x="0" y="0" width="100%" height="100%" fill="white"></rect>
            <rect id="cafe-product-tour-hole" fill="black" rx="8"></rect>
          </mask>
        </defs>
        <rect class="cafe-product-tour-scrim-fill" x="0" y="0" width="100%" height="100%" mask="url(#cafe-product-tour-hole-mask)"></rect>
      </svg>
      <div id="cafe-product-tour-ring-host" class="cafe-product-tour-ring-host" aria-hidden="true"></div>
      <div class="cafe-product-tour-card-wrap">
        <span class="cafe-product-tour-arrow" aria-hidden="true"></span>
        <div class="cafe-product-tour-card" role="dialog" aria-modal="true" aria-labelledby="cafe-product-tour-title">
          <p id="cafe-product-tour-kicker" class="cafe-product-tour-kicker"></p>
          <h2 id="cafe-product-tour-title" class="cafe-product-tour-title"></h2>
          <p id="cafe-product-tour-body" class="cafe-product-tour-body"></p>
          <div class="cafe-product-tour-actions">
            <button type="button" id="cafe-product-tour-skip" class="cafe-product-tour-skip ui-interactive">Skip tour</button>
            <div class="cafe-product-tour-actions-main">
              <button type="button" id="cafe-product-tour-back" class="cafe-product-tour-back topbar-action-btn ui-interactive">Back</button>
              <button type="button" id="cafe-product-tour-next" class="cafe-product-tour-next ui-interactive">Next</button>
            </div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(root);
    scrimEl = root.querySelector(".cafe-product-tour-scrim");
    holeEl = root.querySelector("#cafe-product-tour-hole");
    ringHostEl = root.querySelector("#cafe-product-tour-ring-host");
    cardWrap = root.querySelector(".cafe-product-tour-card-wrap");
    arrowEl = root.querySelector(".cafe-product-tour-arrow");
    cardEl = root.querySelector(".cafe-product-tour-card");
    kickerEl = root.querySelector("#cafe-product-tour-kicker");
    titleEl = root.querySelector("#cafe-product-tour-title");
    bodyEl = root.querySelector("#cafe-product-tour-body");
    backBtn = root.querySelector("#cafe-product-tour-back");
    nextBtn = root.querySelector("#cafe-product-tour-next");
    skipBtn = root.querySelector("#cafe-product-tour-skip");
    skipBtn?.addEventListener("click", () => endTour(true));
    backBtn?.addEventListener("click", () => goStep(stepIndex - 1));
    nextBtn?.addEventListener("click", () => {
      if (stepIndex >= STEPS.length - 1) endTour(true);
      else goStep(stepIndex + 1);
    });
    root.querySelector(".cafe-product-tour-hit")?.addEventListener("click", (event) => {
      if (event.target === event.currentTarget) event.preventDefault();
    });
  }
  function bindLayout() {
    if (layoutBound) return;
    layoutBound = true;
    window.addEventListener(
      "resize",
      () => {
        if (root?.classList.contains("is-open")) layoutStep();
      },
      { passive: true }
    );
    window.addEventListener(
      "scroll",
      () => {
        if (root?.classList.contains("is-open")) layoutStep();
      },
      true
    );
  }
  function clearTargetRing() {
    if (activeTarget) activeTarget.classList.remove("cafe-tour-target-active");
    activeTarget = null;
  }
  function layoutScrim(spotBox) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (!scrimEl || !holeEl) return;
    scrimEl.setAttribute("width", String(vw));
    scrimEl.setAttribute("height", String(vh));
    scrimEl.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
    const maskBase = scrimEl.querySelector(".cafe-product-tour-mask-base");
    if (maskBase) {
      maskBase.setAttribute("width", String(vw));
      maskBase.setAttribute("height", String(vh));
    }
    const fills = scrimEl.querySelectorAll(".cafe-product-tour-scrim-fill");
    fills.forEach((el) => {
      el.setAttribute("width", String(vw));
      el.setAttribute("height", String(vh));
    });
    holeEl.setAttribute("x", String(spotBox.left));
    holeEl.setAttribute("y", String(spotBox.top));
    holeEl.setAttribute("width", String(spotBox.width));
    holeEl.setAttribute("height", String(spotBox.height));
    if (ringHostEl) {
      ringHostEl.style.top = `${spotBox.top}px`;
      ringHostEl.style.left = `${spotBox.left}px`;
      ringHostEl.style.width = `${spotBox.width}px`;
      ringHostEl.style.height = `${spotBox.height}px`;
    }
  }
  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
  function positionCard(spotBox) {
    if (!cardWrap || !cardEl || !arrowEl) return;
    const margin = 16;
    const arrowGap = 10;
    const arrowPad = 20;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const spotCenterX = spotBox.left + spotBox.width / 2;
    const spotCenterY = spotBox.top + spotBox.height / 2;
    cardWrap.style.visibility = "hidden";
    cardWrap.style.top = "0px";
    cardWrap.style.left = "0px";
    const cardRect = cardEl.getBoundingClientRect();
    const cardW = cardRect.width;
    const cardH = cardRect.height;
    const options = [];
    if (spotBox.right + margin + arrowGap + cardW <= vw - margin) options.push("right");
    if (spotBox.bottom + margin + arrowGap + cardH <= vh - margin) options.push("below");
    if (spotBox.top - margin - arrowGap - cardH >= margin) options.push("above");
    if (spotBox.left - margin - arrowGap - cardW >= margin) options.push("left");
    const placement = options[0] || "below";
    let top = margin;
    let left = margin;
    if (placement === "right") {
      left = spotBox.right + margin + arrowGap;
      top = spotCenterY - cardH / 2;
    } else if (placement === "left") {
      left = spotBox.left - margin - arrowGap - cardW;
      top = spotCenterY - cardH / 2;
    } else if (placement === "below") {
      top = spotBox.bottom + margin + arrowGap;
      left = spotCenterX - cardW / 2;
    } else {
      top = spotBox.top - margin - arrowGap - cardH;
      left = spotCenterX - cardW / 2;
    }
    top = Math.max(margin, Math.min(top, vh - cardH - margin));
    left = Math.max(margin, Math.min(left, vw - cardW - margin));
    cardWrap.style.top = `${top}px`;
    cardWrap.style.left = `${left}px`;
    cardWrap.dataset.placement = placement;
    if (placement === "right") {
      arrowEl.style.left = "0px";
      arrowEl.style.top = `${Math.max(arrowPad, Math.min(spotCenterY - top, cardH - arrowPad))}px`;
      arrowEl.style.transform = "translate(-50%, -50%) rotate(135deg)";
    } else if (placement === "left") {
      arrowEl.style.left = `${cardW}px`;
      arrowEl.style.top = `${Math.max(arrowPad, Math.min(spotCenterY - top, cardH - arrowPad))}px`;
      arrowEl.style.transform = "translate(-50%, -50%) rotate(-45deg)";
    } else if (placement === "below") {
      arrowEl.style.left = `${Math.max(arrowPad, Math.min(spotCenterX - left, cardW - arrowPad))}px`;
      arrowEl.style.top = "0px";
      arrowEl.style.transform = "translate(-50%, -50%) rotate(-135deg)";
    } else {
      arrowEl.style.left = `${Math.max(arrowPad, Math.min(spotCenterX - left, cardW - arrowPad))}px`;
      arrowEl.style.top = `${cardH}px`;
      arrowEl.style.transform = "translate(-50%, -50%) rotate(45deg)";
    }
    cardWrap.style.visibility = "";
  }
  function layoutStep() {
    const step = STEPS[stepIndex];
    const target = step?.target?.();
    if (!holeEl || !target) return;
    try {
      target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
    } catch {
    }
    const rect = target.getBoundingClientRect();
    const top = Math.max(0, rect.top - SPOT_PAD);
    const left = Math.max(0, rect.left - SPOT_PAD);
    const width = Math.min(window.innerWidth - left, rect.width + SPOT_PAD * 2);
    const height = Math.min(window.innerHeight - top, rect.height + SPOT_PAD * 2);
    clearTargetRing();
    activeTarget = target;
    target.classList.add("cafe-tour-target-active");
    const spotBox = { top, left, width, height, bottom: top + height, right: left + width };
    layoutScrim(spotBox);
    requestAnimationFrame(() => positionCard(spotBox));
  }
  async function goStep(index) {
    if (index < 0 || index >= STEPS.length) return;
    stepIndex = index;
    const step = STEPS[stepIndex];
    window.cafeTourShell?.prepareForTour?.();
    await step.prepare?.();
    const waitMs = step.afterPrepareMs || 0;
    if (waitMs > 0) await delay(waitMs);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (kickerEl) kickerEl.textContent = `Step ${stepIndex + 1} of ${STEPS.length}`;
        if (titleEl) titleEl.textContent = step.title;
        if (bodyEl) bodyEl.textContent = step.body;
        if (backBtn) backBtn.hidden = stepIndex === 0;
        if (nextBtn) nextBtn.textContent = stepIndex === STEPS.length - 1 ? "Done" : "Next";
        layoutStep();
        nextBtn?.focus();
      });
    });
  }
  function endTour(save) {
    if (save) markComplete();
    root?.classList.remove("is-open");
    root?.classList.add("hidden");
    root?.setAttribute("aria-hidden", "true");
    document.body.classList.remove("cafe-product-tour-active");
    clearTargetRing();
    window.cafeTourShell?.closeFlyoutMenu?.();
  }
  function startTour({ force = false } = {}) {
    if (!force && isComplete()) return;
    ensureDom();
    bindLayout();
    document.body.classList.add("cafe-product-tour-active");
    root.classList.remove("hidden");
    root.classList.add("is-open");
    root.setAttribute("aria-hidden", "false");
    stepIndex = 0;
    void goStep(0);
  }
  window.startCafeProductTour = function startCafeProductTour({ force = false } = {}) {
    if (!force && isComplete()) return;
    if (force) {
      const prev = tourState();
      Storage.writeJson(STORAGE_KEY, {
        complete: false,
        dismissed: false,
        completedAt: prev.completedAt || null
      });
    }
    startTour({ force });
  };
  window.maybeStartCafeProductTour = function maybeStartCafeProductTour() {
    if (autoStartQueued || isComplete()) return;
    autoStartQueued = true;
    window.cafeTourShell?.prepareForTour?.();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (isComplete()) return;
        startTour({ force: false });
      });
    });
  };
})();