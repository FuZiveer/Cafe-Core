(function () {
  "use strict";

  const SETTINGS_STORAGE_KEY = "cafeCoreSettings";
  const THEME_IDS = ["raven", "arctic", "ember", "grove", "amethyst", "sakura"];

  const THEME_META = Object.freeze({
    raven: {
      name: "Raven",
      desc: "Default — fuchsia accent on void black."
    },
    arctic: {
      name: "Arctic",
      desc: "Cool cyan highlights on deep blue-gray."
    },
    ember: {
      name: "Ember",
      desc: "Warm amber glow on charcoal brown."
    },
    grove: {
      name: "Grove",
      desc: "Emerald accent on forest-tinted dark."
    },
    amethyst: {
      name: "Amethyst",
      desc: "Soft violet accent on midnight plum."
    },
    sakura: {
      name: "Sakura",
      desc: "Rose pink accent on warm charcoal."
    }
  });

  const SWATCH = Object.freeze({
    raven: { deep: "#0a0a0c", surface: "#131317", border: "#1a1a1e", accent: "#ff1e43" },
    arctic: { deep: "#070b10", surface: "#0e141c", border: "#15202d", accent: "#38bdf8" },
    ember: { deep: "#0c0907", surface: "#16110d", border: "#221a14", accent: "#fb923c" },
    grove: { deep: "#060c0a", surface: "#0d1612", border: "#14201a", accent: "#34d399" },
    amethyst: { deep: "#0a0810", surface: "#12101c", border: "#1a1728", accent: "#a78bfa" },
    sakura: { deep: "#0b090a", surface: "#151114", border: "#1e181c", accent: "#f472b6" }
  });

  function normalizeThemeId(raw) {
    const id = String(raw || "").trim().toLowerCase();
    return THEME_IDS.includes(id) ? id : "raven";
  }

  function readStoredThemeId() {
    try {
      const text = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!text) return "raven";
      const parsed = JSON.parse(text);
      return normalizeThemeId(parsed?.colorTheme);
    } catch {
      return "raven";
    }
  }

  function applyCafeTheme(themeId) {
    const id = normalizeThemeId(themeId);
    document.documentElement.dataset.cafeTheme = id;
    return id;
  }

  applyCafeTheme(readStoredThemeId());

  function readThemeAccentCss() {
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--theme-accent-500").trim();
    return accent || "#ff1e43";
  }

  window.CafeTheme = Object.freeze({
    ids: THEME_IDS,
    meta: THEME_META,
    swatch: SWATCH,
    normalize: normalizeThemeId,
    apply: applyCafeTheme,
    get() {
      return normalizeThemeId(document.documentElement.dataset.cafeTheme);
    },
    accentColor() {
      return readThemeAccentCss();
    }
  });
})();