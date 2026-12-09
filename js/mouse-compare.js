(function () {
  "use strict";
  const MOUSE_BY_ID = new Map();
  let pickParts = [];
  function catalog() {
    return Array.isArray(window.MICE_CATALOG) ? window.MICE_CATALOG : [];
  }

  function buildPickParts() {
    MOUSE_BY_ID.clear();
    pickParts = catalog().map((mouse, index) => {
      const id = `mouse-${index}`;
      MOUSE_BY_ID.set(id, mouse);
      return { id, name: mouse.name, score: 0 };
    });
    return pickParts;
  }

  function mouseFromPick(root) {
    if (!root?.dataset.value) return null;
    return MOUSE_BY_ID.get(root.dataset.value) || null;
  }

  function formatNum(value, suffix) {
    if (value == null || Number.isNaN(value)) return "—";
    return `${value}${suffix || ""}`;
  }

  function compareOutcome(self, other, bias) {
    if (!bias || self == null || other == null || Number.isNaN(self) || Number.isNaN(other)) return null;
    if (self === other) return null;
    const selfBetter = bias === "lower" ? self < other : self > other;
    return selfBetter ? "better" : "worse";
  }

  const SPEC_GROUPS = [
    {
      id: "performance",
      title: "Performance",
      rows: [
        {
          key: "weightG",
          label: "Weight",
          format: (v) => formatNum(v, " g"),
          compareBias: "lower"
        },
        {
          key: "sensor",
          label: "Sensor",
          format: (v) => v || "—"
        },
        {
          key: "maxDpi",
          label: "Max DPI",
          format: (v) => formatNum(v, ""),
          compareBias: "higher"
        },
        {
          key: "maxPollingHz",
          label: "Max polling",
          format: (v) => formatNum(v, " Hz"),
          compareBias: "higher"
        }
      ]
    },
    {
      id: "design",
      title: "Design",
      rows: [
        {
          key: "connection",
          label: "Connection",
          format: (v) => v || "—"
        },
        {
          key: "shape",
          label: "Shape",
          format: (v) => v || "—"
        },
        {
          key: "buttons",
          label: "Buttons",
          format: (v) => formatNum(v, ""),
          compareBias: "higher"
        }
      ]
    },
    {
      id: "dimensions",
      title: "Dimensions",
      rows: [
        {
          key: "lengthMm",
          label: "Length",
          format: (v) => formatNum(v, " mm")
        },
        {
          key: "widthMm",
          label: "Width",
          format: (v) => formatNum(v, " mm")
        },
        {
          key: "heightMm",
          label: "Height",
          format: (v) => formatNum(v, " mm")
        }
      ]
    }
  ];

  const openCompareSections = new Set();

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setVisible(el, show) {
    if (!el) return;
    el.classList.toggle("hidden", !show);
    el.hidden = !show;
    if (show) el.removeAttribute("hidden");
  }

  function syncCompareAccordionPanel(section, open) {
    const trigger = section.querySelector(".legal-accordion-trigger");
    const panelId = trigger?.getAttribute("aria-controls");
    const panel = panelId
      ? document.getElementById(panelId)
      : section.querySelector(":scope > .legal-accordion-panel");
    if (trigger) trigger.setAttribute("aria-expanded", open ? "true" : "false");
    if (panel) {
      panel.setAttribute("aria-hidden", open ? "false" : "true");
      if (open) panel.removeAttribute("inert");
      else panel.setAttribute("inert", "");
    }
  }

  function syncCompareAccordionOpenState() {
    document.querySelectorAll("#page-mouse-compare [data-compare-section]").forEach((section) => {
      const id = section.dataset.compareSection;
      if (!id) return;
      const open = openCompareSections.has(id);
      section.classList.toggle("is-open", open);
      syncCompareAccordionPanel(section, open);
    });
  }

  function toggleCompareSection(sectionId) {
    if (!sectionId) return;
    if (openCompareSections.has(sectionId)) openCompareSections.delete(sectionId);
    else openCompareSections.add(sectionId);
    syncCompareAccordionOpenState();
  }

  function bindCompareAccordions() {
    const page = document.getElementById("page-mouse-compare");
    if (!page || page.dataset.compareAccordionBound === "1") return;
    page.dataset.compareAccordionBound = "1";
    page.addEventListener("click", (event) => {
      if (event.target.closest("a")) return;
      const section = event.target.closest(".mouse-compare-accordion");
      if (!section || !page.contains(section)) return;
      toggleCompareSection(section.dataset.compareSection);
    });
    page.addEventListener("keydown", (event) => {
      const trigger = event.target.closest(".legal-accordion-trigger");
      if (!trigger || !page.contains(trigger)) return;
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      const section = trigger.closest(".mouse-compare-accordion");
      toggleCompareSection(section?.dataset.compareSection);
    });
  }

  function renderSpecCell(mouse, other, row) {
    const raw = mouse[row.key];
    const rawOther = other[row.key];
    const outcome = row.compareBias ? compareOutcome(raw, rawOther, row.compareBias) : null;
    const tone = outcome || "same";
    const valueHtml = escapeHtml(row.format(raw));
    return `
            <div class="mouse-compare-spec mouse-compare-spec--${tone}" role="listitem">
              <span class="mouse-compare-spec__label">${escapeHtml(row.label)}</span>
              <span class="mouse-compare-spec__val mouse-compare-spec__val--${tone}">${valueHtml}</span>
            </div>`;
  }

  function renderCompareResults(mouseA, mouseB) {
    const html = [];
    for (const group of SPEC_GROUPS) {
      const panelId = `mouse-compare-${group.id}`;
      const open = openCompareSections.has(group.id);
      const colA = [];
      const colB = [];
      for (const row of group.rows) {
        colA.push(renderSpecCell(mouseA, mouseB, row));
        colB.push(renderSpecCell(mouseB, mouseA, row));
      }
      html.push(
        `<section class="mouse-compare-accordion about-section legal-accordion mouse-compare-accordion--section p-6${open ? " is-open" : ""}" data-compare-section="${escapeHtml(group.id)}">`,
        `<h3 class="legal-accordion-heading">`,
        `<button type="button" class="legal-accordion-trigger ui-interactive" aria-expanded="${open ? "true" : "false"}" aria-controls="${panelId}">`,
        `<span class="legal-accordion-label">${escapeHtml(group.title)}</span>`,
        `<i class="fa-solid fa-chevron-down legal-accordion-chevron" aria-hidden="true"></i>`,
        `</button></h3>`,
        `<div class="legal-accordion-panel" id="${panelId}" role="region" aria-hidden="${open ? "false" : "true"}"${open ? "" : " inert"}>`,
        `<div class="legal-accordion-body mouse-compare-accordion-body">`,
        `<div class="sens-games-pair grid grid-cols-2 gap-3 relative mouse-compare-pair-grid">`,
        `<div class="flex flex-col gap-3 min-w-0 mouse-compare-pair-col" role="list" aria-label="Mouse A">`,
        colA.join(""),
        `</div>`,
        `<div class="flex flex-col gap-3 min-w-0 mouse-compare-pair-col" role="list" aria-label="Mouse B">`,
        colB.join(""),
        `</div>`,
        `</div></div></div></section>`
      );
    }
    return html.join("");
  }

  function partsExcludingPickId(excludePickId) {
    if (!excludePickId) return pickParts;
    return pickParts.filter((p) => p.id !== excludePickId);
  }

  function syncPicklistExclusions() {
    const pickA = document.getElementById("mouse-compare-a-pick");
    const pickB = document.getElementById("mouse-compare-b-pick");
    if (!pickA || !pickB || typeof updateToolPicklistOptions !== "function") return;
    const idA = pickA.dataset.value || "";
    const idB = pickB.dataset.value || "";
    const peerA = pickA.dataset.picklistExcludePeer ?? "";
    const peerB = pickB.dataset.picklistExcludePeer ?? "";
    if (peerA !== idB) {
      pickA.dataset.picklistExcludePeer = idB;
      updateToolPicklistOptions(pickA, partsExcludingPickId(idB), idA, { keepOpen: true });
    }
    if (peerB !== idA) {
      pickB.dataset.picklistExcludePeer = idA;
      updateToolPicklistOptions(pickB, partsExcludingPickId(idA), idB, { keepOpen: true });
    }
  }

  function renderComparison() {
    const pickA = document.getElementById("mouse-compare-a-pick");
    const pickB = document.getElementById("mouse-compare-b-pick");
    const mouseA = mouseFromPick(pickA);
    const mouseB = mouseFromPick(pickB);
    const emptyWrap = document.getElementById("mouse-compare-empty-wrap");
    const sameWarn = document.getElementById("mouse-compare-same-warning");
    const results = document.getElementById("mouse-compare-results");

    if (!emptyWrap || !results) return;

    const ready = Boolean(mouseA && mouseB);
    const same = ready && mouseA.id === mouseB.id;

    setVisible(emptyWrap, !ready);
    setVisible(sameWarn, ready && same);
    setVisible(results, ready && !same);

    if (!ready || same) return;

    results.innerHTML = renderCompareResults(mouseA, mouseB);
    syncCompareAccordionOpenState();
  }

  function swapPicks() {
    const pickA = document.getElementById("mouse-compare-a-pick");
    const pickB = document.getElementById("mouse-compare-b-pick");
    if (!pickA || !pickB || typeof setToolPicklistValue !== "function") return;
    const idA = pickA.dataset.value || "";
    const idB = pickB.dataset.value || "";
    const partA = idA ? pickParts.find((p) => p.id === idA) : null;
    const partB = idB ? pickParts.find((p) => p.id === idB) : null;
    setToolPicklistValue(pickA, partB);
    setToolPicklistValue(pickB, partA);
    syncPicklistExclusions();
    renderComparison();
  }

  function mountPicklists() {
    buildPickParts();
    const onChange = () => {
      syncPicklistExclusions();
      renderComparison();
    };
    const opts = {
      onChange,
      emptyMessage: "Couldn't find that mouse",
      liveOnInput: true,
      deferMenuRender: true,
      largeList: true,
      searchPrompt: "Type to search mice"
    };
    if (typeof initToolPicklistDismiss === "function") initToolPicklistDismiss();
    if (typeof initToolPicklist !== "function") return;

    const pickA = document.getElementById("mouse-compare-a-pick");
    const pickB = document.getElementById("mouse-compare-b-pick");

    if (pickA && pickA.dataset.toolPicklistInit !== "1") {
      initToolPicklist(pickA, pickParts, opts);
    }
    if (pickB && pickB.dataset.toolPicklistInit !== "1") {
      initToolPicklist(pickB, pickParts, opts);
    }
    syncPicklistExclusions();
    renderComparison();
  }

  function mountMouseComparePage() {
    bindCompareAccordions();
    mountPicklists();
    const swapBtn = document.getElementById("mouse-compare-swap");
    if (swapBtn && swapBtn.dataset.mouseCompareSwapBound !== "1") {
      swapBtn.dataset.mouseCompareSwapBound = "1";
      swapBtn.addEventListener("click", swapPicks);
    }
  }

  window.initMouseComparePage = function initMouseComparePage() {
    if (window.__mouseCompareMounted) {
      syncPicklistExclusions();
      renderComparison();
      return;
    }
    window.__mouseCompareMounted = true;
    const deferMount = () => {
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(() => requestAnimationFrame(mountMouseComparePage));
      } else {
        mountMouseComparePage();
      }
    };
    deferMount();
  };

  window.teardownMouseComparePage = function teardownMouseComparePage() {
    window.__mouseCompareMounted = false;
  };
})();