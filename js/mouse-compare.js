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

  function deltaShort(a, b, suffix) {
    if (a == null || b == null || Number.isNaN(a) || Number.isNaN(b)) return "";
    if (typeof a === "string" || typeof b === "string") return "";
    const diff = b - a;
    if (diff === 0) return "";
    const abs = Math.abs(diff);
    const rounded = Number.isInteger(abs) ? String(abs) : abs.toFixed(1);
    const sign = diff > 0 ? "+" : "−";
    return `${sign}${rounded}${suffix || ""}`;
  }

  function compareOutcome(self, other, bias) {
    if (!bias || self == null || other == null || Number.isNaN(self) || Number.isNaN(other)) return null;
    if (self === other) return null;
    const selfBetter = bias === "lower" ? self < other : self > other;
    return selfBetter ? "better" : "worse";
  }

  const SPEC_GROUPS = [
    {
      title: "Performance",
      rows: [
        {
          key: "weightG",
          label: "Weight",
          format: (v) => formatNum(v, " g"),
          deltaSuffix: " g",
          compareBias: "lower"
        },
        {
          key: "sensor",
          label: "Sensor",
          format: (v) => v || "—",
          deltaSuffix: null
        },
        {
          key: "maxDpi",
          label: "Max DPI",
          format: (v) => formatNum(v, ""),
          deltaSuffix: "",
          compareBias: "higher"
        },
        {
          key: "maxPollingHz",
          label: "Max polling",
          format: (v) => formatNum(v, " Hz"),
          deltaSuffix: " Hz",
          compareBias: "higher"
        }
      ]
    },
    {
      title: "Design",
      rows: [
        {
          key: "connection",
          label: "Connection",
          format: (v) => v || "—",
          deltaSuffix: null
        },
        {
          key: "shape",
          label: "Shape",
          format: (v) => v || "—",
          deltaSuffix: null
        },
        {
          key: "buttons",
          label: "Buttons",
          format: (v) => formatNum(v, ""),
          deltaSuffix: "",
          compareBias: "higher"
        }
      ]
    },
    {
      title: "Dimensions",
      rows: [
        {
          key: "lengthMm",
          label: "Length",
          format: (v) => formatNum(v, " mm"),
          deltaSuffix: " mm"
        },
        {
          key: "widthMm",
          label: "Width",
          format: (v) => formatNum(v, " mm"),
          deltaSuffix: " mm"
        },
        {
          key: "heightMm",
          label: "Height",
          format: (v) => formatNum(v, " mm"),
          deltaSuffix: " mm"
        }
      ]
    }
  ];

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

  function renderSpecColumn(mouse, other, side) {
    const html = [];
    for (const group of SPEC_GROUPS) {
      html.push(`<p class="mouse-compare-section">${escapeHtml(group.title)}</p>`);
      for (const row of group.rows) {
        const raw = mouse[row.key];
        const rawOther = other[row.key];
        const outcome = row.compareBias ? compareOutcome(raw, rawOther, row.compareBias) : null;
        const tone = outcome || "same";
        const deltaText =
          side === "b" && row.deltaSuffix != null
            ? deltaShort(other[row.key], raw, row.deltaSuffix)
            : "";
        const deltaClass = deltaText && outcome ? ` mouse-compare-spec__delta--${outcome}` : "";
        const deltaHtml = deltaText
          ? ` <span class="mouse-compare-spec__delta${deltaClass}">${escapeHtml(deltaText)}</span>`
          : "";
        html.push(`
          <div class="mouse-compare-spec mouse-compare-spec--${tone}" role="listitem">
            <span class="mouse-compare-spec__label">${escapeHtml(row.label)}</span>
            <span class="mouse-compare-spec__val mouse-compare-spec__val--${tone}">${escapeHtml(row.format(raw))}${deltaHtml}</span>
          </div>`);
      }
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
    updateToolPicklistOptions(pickA, partsExcludingPickId(idB), idA);
    updateToolPicklistOptions(pickB, partsExcludingPickId(idA), idB);
  }

  function renderComparison() {
    const pickA = document.getElementById("mouse-compare-a-pick");
    const pickB = document.getElementById("mouse-compare-b-pick");
    const mouseA = mouseFromPick(pickA);
    const mouseB = mouseFromPick(pickB);
    const emptyWrap = document.getElementById("mouse-compare-empty-wrap");
    const sameWarn = document.getElementById("mouse-compare-same-warning");
    const wrap = document.getElementById("mouse-compare-table-wrap");
    const rowsA = document.getElementById("mouse-compare-rows-a");
    const rowsB = document.getElementById("mouse-compare-rows-b");

    if (!emptyWrap || !wrap || !rowsA || !rowsB) return;

    const ready = Boolean(mouseA && mouseB);
    const same = ready && mouseA.id === mouseB.id;

    setVisible(emptyWrap, !ready);
    setVisible(sameWarn, ready && same);
    setVisible(wrap, ready && !same);

    if (!ready || same) return;

    rowsA.innerHTML = renderSpecColumn(mouseA, mouseB, "a");
    rowsB.innerHTML = renderSpecColumn(mouseB, mouseA, "b");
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
      deferMenuRender: true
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