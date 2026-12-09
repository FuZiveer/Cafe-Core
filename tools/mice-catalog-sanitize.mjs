import { createHash } from "node:crypto";
import fs from "node:fs";

export const MICE_CATALOG_KEYS = [
  "id",
  "name",
  "weightG",
  "sensor",
  "maxDpi",
  "maxPollingHz",
  "connection",
  "shape",
  "lengthMm",
  "widthMm",
  "heightMm",
  "buttons"
];

const URL_IN_VALUE = /https?:\/\/|www\.\w/i;

export function internalCatalogIdFromEntry(entry) {
  const seed = [
    entry.name,
    entry.weightG,
    entry.lengthMm,
    entry.widthMm,
    entry.heightMm,
    entry.maxDpi,
    entry.maxPollingHz
  ].join("|");
  return createHash("sha256").update(`cafe-core-mouse:${seed}`).digest("hex").slice(0, 24);
}

export function sanitizeCatalogEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id =
    typeof raw.id === "string" && /^[a-f0-9]{24}$/.test(raw.id)
      ? raw.id
      : internalCatalogIdFromEntry(raw);
  const name = String(raw.name || "").trim();
  if (!name || URL_IN_VALUE.test(name)) return null;
  const sensor = String(raw.sensor || "").trim() || "—";
  if (URL_IN_VALUE.test(sensor)) return null;
  const connection = String(raw.connection || "").trim() || "—";
  const shape = String(raw.shape || "").trim() || "—";
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const buttons = num(raw.buttons);
  return {
    id,
    name,
    weightG: num(raw.weightG),
    sensor,
    maxDpi: num(raw.maxDpi),
    maxPollingHz: num(raw.maxPollingHz),
    connection: URL_IN_VALUE.test(connection) ? "—" : connection,
    shape: URL_IN_VALUE.test(shape) ? "—" : shape,
    lengthMm: num(raw.lengthMm),
    widthMm: num(raw.widthMm),
    heightMm: num(raw.heightMm),
    buttons: buttons != null ? buttons : null
  };
}

export function sanitizeCatalogEntries(entries) {
  const out = [];
  const seen = new Set();
  for (const row of entries) {
    const entry = sanitizeCatalogEntry(row);
    if (!entry || seen.has(entry.id)) continue;
    for (const key of Object.keys(entry)) {
      const val = entry[key];
      if (typeof val === "string" && URL_IN_VALUE.test(val)) {
        entry[key] = key === "sensor" || key === "connection" || key === "shape" ? "—" : "";
      }
    }
    seen.add(entry.id);
    out.push(entry);
  }
  out.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  return out;
}

export function writeMiceCatalogFile(outPath, catalog) {
  const fileBody = `(function () {
  "use strict";
  window.MICE_CATALOG = ${JSON.stringify(catalog, null, 2)};
})();
`;
  fs.writeFileSync(outPath, fileBody, "utf8");
}

export function loadCatalogFromJsFile(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const match = text.match(/window\.MICE_CATALOG\s*=\s*(\[[\s\S]*\])\s*;/);
  if (!match) throw new Error(`Could not parse MICE_CATALOG from ${filePath}`);
  return JSON.parse(match[1]);
}