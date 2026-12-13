import { WebSocketServer } from "ws";
import { readCafeHaltState, normalizeHaltState } from "./cafe-halt.mjs";
import { usesUpstashRedis } from "./upstash-redis.mjs";

export const CAFE_HALT_WS_PATH = "/ws/cafe-halt";

const clients = new Set();
let lastFanoutRevision = 0;
let fanoutTimer = null;

export function cafeHaltWirePayload(state) {
  const s = normalizeHaltState(state);
  return {
    type: "cafe_halt",
    ok: true,
    stopped: s.stopped,
    message: s.message,
    updatedAt: s.updatedAt,
    revision: s.revision
  };
}

function haltMessage(state) {
  return JSON.stringify(cafeHaltWirePayload(state));
}

export function broadcastCafeHaltState(state) {
  const normalized = normalizeHaltState(state);
  lastFanoutRevision = normalized.revision || 0;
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
  let state;
  try {
    state = await readCafeHaltState();
  } catch {
    return;
  }
  const rev = state.revision || 0;
  if (rev <= lastFanoutRevision) return;
  broadcastCafeHaltState(state);
}

export function startCafeHaltRedisFanout() {
  if (fanoutTimer != null || !usesUpstashRedis()) return;
  void readCafeHaltState().then((s) => {
    lastFanoutRevision = s.revision || 0;
  });
  const ms = Math.max(200, Math.round(Number(process.env.CAFE_HALT_FANOUT_MS) || 450));
  fanoutTimer = setInterval(() => {
    void fanoutTick();
  }, ms);
  if (typeof fanoutTimer.unref === "function") fanoutTimer.unref();
}