import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyCors, getSessionUser, sendJson } from "./discord-auth.mjs";
import { usesUpstashRedis, upstashRedisGetJson, upstashRedisSetJson } from "./upstash-redis.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(__dirname, "..", "data", "cafe-halt.json");
export const REDIS_HALT_KEY = "cafe:site-halt";
export const CAFE_HALT_DEFAULT_MESSAGE = "FuZiveer stopped cafe core";

function defaultHaltState() {
  return {
    stopped: false,
    message: CAFE_HALT_DEFAULT_MESSAGE,
    updatedAt: null,
    revision: 0
  };
}

export function normalizeHaltState(raw) {
  return {
    stopped: raw?.stopped === true,
    message:
      typeof raw?.message === "string" && raw.message.trim()
        ? raw.message.trim()
        : CAFE_HALT_DEFAULT_MESSAGE,
    updatedAt: typeof raw?.updatedAt === "string" ? raw.updatedAt : null,
    revision: Math.max(0, Math.round(Number(raw?.revision) || 0))
  };
}

function readHaltFromFile() {
  try {
    if (!fs.existsSync(DATA_PATH)) return defaultHaltState();
    return normalizeHaltState(JSON.parse(fs.readFileSync(DATA_PATH, "utf8")));
  } catch {
    return defaultHaltState();
  }
}

function writeHaltToFile(state) {
  const normalized = normalizeHaltState(state);
  fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
  fs.writeFileSync(DATA_PATH, `${JSON.stringify(normalized, null, 2)}\n`, "utf8");
  return normalized;
}

function pickNewerHaltState(a, b) {
  const revA = a.revision || 0;
  const revB = b.revision || 0;
  if (revA !== revB) return revB > revA ? b : a;
  const atA = a.updatedAt || "";
  const atB = b.updatedAt || "";
  if (atA && atB) return atB > atA ? b : a;
  if (atB) return b;
  if (atA) return a;
  return b;
}

async function readHaltFromRedis() {
  if (!usesUpstashRedis()) return null;
  try {
    const stored = await upstashRedisGetJson(REDIS_HALT_KEY);
    if (stored && typeof stored === "object") return normalizeHaltState(stored);
  } catch {
  }
  return null;
}

export async function readCafeHaltState() {
  const fileState = readHaltFromFile();
  const redisState = await readHaltFromRedis();
  if (!redisState) return fileState;
  return pickNewerHaltState(fileState, redisState);
}

export async function writeCafeHaltState(partial) {
  const current = await readCafeHaltState();
  const next = normalizeHaltState({
    ...current,
    ...partial,
    revision: (current.revision || 0) + 1,
    updatedAt: new Date().toISOString()
  });
  writeHaltToFile(next);
  if (usesUpstashRedis()) {
    try {
      await upstashRedisSetJson(REDIS_HALT_KEY, next);
    } catch (err) {
      console.warn("[cafe-halt] Upstash SET failed:", err?.message || err);
    }
  }
  return next;
}

function isSiteAdmin(user) {
  return String(user?.username || "").trim().toLowerCase() === "fuziveer";
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export async function handleCafeHaltApiRequest(req, res, url, cfg) {
  if (url.pathname !== "/api/cafe-halt") return false;
  if (req.method === "OPTIONS") {
    applyCors(req, res, cfg);
    res.writeHead(204);
    res.end();
    return true;
  }
  if (req.method === "GET") {
    applyCors(req, res, cfg);
    const state = await readCafeHaltState();
    sendJson(res, 200, {
      ok: true,
      stopped: state.stopped,
      message: state.message,
      updatedAt: state.updatedAt,
      revision: state.revision
    });
    return true;
  }
  if (req.method === "POST") {
    applyCors(req, res, cfg);
    const user = getSessionUser(req);
    if (!isSiteAdmin(user)) {
      sendJson(res, 403, { error: "not_authorized" });
      return true;
    }
    const body = await readJsonBody(req);
    if (body === null) {
      sendJson(res, 400, { error: "invalid_json" });
      return true;
    }
    const stopped = body.stopped === true;
    const state = await writeCafeHaltState({
      stopped,
      ...(typeof body.message === "string" ? { message: body.message } : {})
    });
    const { broadcastCafeHaltState } = await import("./cafe-halt-ws.mjs");
    broadcastCafeHaltState(state);
    sendJson(res, 200, {
      ok: true,
      stopped: state.stopped,
      message: state.message,
      updatedAt: state.updatedAt,
      revision: state.revision
    });
    return true;
  }
  return false;
}