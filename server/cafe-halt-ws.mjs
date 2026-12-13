import { WebSocketServer } from "ws";
import { readCafeHaltState, normalizeHaltState } from "./cafe-halt.mjs";
import { usesUpstashRedis, upstashRedisGetJson } from "./upstash-redis.mjs";

export const CAFE_HALT_WS_PATH = "/ws/cafe-halt";
const REDIS_KEY = "cafe:site-halt";

const clients = new Set();
let lastFanoutUpdatedAt = null;
let fanoutTimer = null;

export function cafeHaltWirePayload(state) {
  const s = normalizeHaltState(state);
  return {
    type: "cafe_halt",
    ok: true,
    stopped: s.stopped,
    message: s.message,
    updatedAt: s.updatedAt
  };
}

function haltMessage(state) {
  return JSON.stringify(cafeHaltWirePayload(state));
}

export function broadcastCafeHaltState(state) {
  const normalized = normalizeHaltState(state);
  lastFanoutUpdatedAt = normalized.updatedAt;
  const payload = haltMessage(normalized);
  if (clients.size === 0) return;
  for (const ws of clients) {
    if (ws.readyState !== 1) continue;
    try {
      ws.send(payload);
    } catch {
      clients.delete(ws);
    }
  }
}

const wss = new WebSocketServer({ noServer: true });

wss.on("connection", (ws) => {
  clients.add(ws);
  void readCafeHaltState().then((state) => {
    if (ws.readyState === 1) ws.send(haltMessage(state));
  }).catch(() => {
    if (ws.readyState === 1) {
      ws.send(haltMessage({ stopped: false, message: "", updatedAt: null }));
    }
  });
  ws.on("close", () => clients.delete(ws));
  ws.on("error", () => clients.delete(ws));
});

export function handleCafeHaltUpgrade(request, socket, head, pathname) {
  if (pathname !== CAFE_HALT_WS_PATH) return false;
  wss.handleUpgrade(request, socket, head, (ws) => {
    wss.emit("connection", ws, request);
  });
  return true;
}

async function fanoutTick() {
  if (!usesUpstashRedis() || clients.size === 0) return;
  let stored;
  try {
    stored = await upstashRedisGetJson(REDIS_KEY);
  } catch {
    return;
  }
  if (!stored || typeof stored !== "object") return;
  const at = typeof stored.updatedAt === "string" ? stored.updatedAt : null;
  if (!at || at === lastFanoutUpdatedAt) return;
  broadcastCafeHaltState(stored);
}

export function startCafeHaltRedisFanout() {
  if (fanoutTimer != null || !usesUpstashRedis()) return;
  void readCafeHaltState().then((s) => {
    lastFanoutUpdatedAt = s.updatedAt;
  });
  const ms = Math.max(200, Math.round(Number(process.env.CAFE_HALT_FANOUT_MS) || 450));
  fanoutTimer = setInterval(() => {
    void fanoutTick();
  }, ms);
  if (typeof fanoutTimer.unref === "function") fanoutTimer.unref();
}