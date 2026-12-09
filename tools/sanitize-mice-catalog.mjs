import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  loadCatalogFromJsFile,
  sanitizeCatalogEntries,
  writeMiceCatalogFile
} from "./mice-catalog-sanitize.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const catalogPath = path.join(__dirname, "..", "data", "mice-catalog.js");

const catalog = sanitizeCatalogEntries(loadCatalogFromJsFile(catalogPath));
writeMiceCatalogFile(catalogPath, catalog);
console.log(`Sanitized ${catalog.length} mice in ${catalogPath}`);