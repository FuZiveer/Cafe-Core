import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAGE_FILES = {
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
};
function toJsString(value) {
  return JSON.stringify(value);
}
function writePageChunks() {
  const chunkDir = path.join(root, "js", "page-chunks");
  fs.mkdirSync(chunkDir, { recursive: true });
  const written = new Set();
  for (const [key, rel] of Object.entries(PAGE_FILES)) {
    const abs = path.join(root, rel);
    const html = fs.readFileSync(abs, "utf8").replace(/^\uFEFF/, "");
    const out = `(function () {
  'use strict';
  var store = window.__CAFE_PAGE_HTML__;
  if (!store || typeof store !== 'object') {
    store = window.__CAFE_PAGE_HTML__ = Object.create(null);
  }
  store[${toJsString(key)}] = ${toJsString(html)};
})();
`;
    const outPath = path.join(chunkDir, `${key}.js`);
    fs.writeFileSync(outPath, out, "utf8");
    written.add(`${key}.js`);
  }
  for (const name of fs.readdirSync(chunkDir)) {
    if (!written.has(name) && name.endsWith(".js")) {
      fs.unlinkSync(path.join(chunkDir, name));
    }
  }
  console.log("Wrote", path.relative(root, chunkDir), `(${written.size} pages)`);
  const legacyBundle = path.join(root, "js", "page-html-bundle.js");
  if (fs.existsSync(legacyBundle)) {
    fs.unlinkSync(legacyBundle);
    console.log("Removed legacy", path.relative(root, legacyBundle));
  }
}
function writeBottleneckPartsJs() {
  const jsonPath = path.join(root, "data", "bottleneck-parts.json");
  const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  const out = `(function () {
  'use strict';
  const BOTTLENECK_PARTS = ${JSON.stringify(data)};
  window.BOTTLENECK_PARTS = BOTTLENECK_PARTS;
})();
`;
  const outPath = path.join(root, "data", "bottleneck-parts.js");
  fs.writeFileSync(outPath, out, "utf8");
  console.log("Wrote", path.relative(root, outPath));
}
writePageChunks();
writeBottleneckPartsJs();
console.log("Offline assets ready.");
