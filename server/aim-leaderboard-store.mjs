import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { usesUpstashRedis, upstashRedisGetJson, upstashRedisSetJson } from "./upstash-redis.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const MAX_BOARD_SIZE = 50;

function resolveDataPath() {
  const fromEnv = String(process.env.AIM_LEADERBOARD_PATH || process.env.CAFE_AIM_LEADERBOARD_PATH || "").trim();
  if (fromEnv) {
    return path.isAbsolute(fromEnv) ? fromEnv : path.join(ROOT, fromEnv);
  }
  return path.join(ROOT, "data", "aim-leaderboard.json");
}

export const AIM_LEADERBOARD_DATA_PATH = resolveDataPath();
const REDIS_KEY = String(process.env.AIM_LEADERBOARD_REDIS_KEY || "cafe:aim:leaderboard").trim();

function emptyStore() {
  return { version: 1, byTraining: {}, personalBests: {} };
}

export function normalizeAimLeaderboardStore(raw) {
  const base = emptyStore();
  if (!raw || typeof raw !== "object") return base;
  const byTraining = raw.byTraining && typeof raw.byTraining === "object" ? raw.byTraining : {};
  const personalBests = raw.personalBests && typeof raw.personalBests === "object" ? raw.personalBests : {};
  return { version: 1, byTraining, personalBests };
}

function readStoreFromFileSync() {
  try {
    if (!fs.existsSync(AIM_LEADERBOARD_DATA_PATH)) {
      const initial = emptyStore();
      fs.mkdirSync(path.dirname(AIM_LEADERBOARD_DATA_PATH), { recursive: true });
      fs.writeFileSync(AIM_LEADERBOARD_DATA_PATH, `${JSON.stringify(initial, null, 2)}\n`, "utf8");
      return initial;
    }
    const parsed = JSON.parse(fs.readFileSync(AIM_LEADERBOARD_DATA_PATH, "utf8"));
    return normalizeAimLeaderboardStore(parsed);
  } catch {
    return emptyStore();
  }
}

function writeStoreToFileSync(store) {
  const normalized = normalizeAimLeaderboardStore(store);
  fs.mkdirSync(path.dirname(AIM_LEADERBOARD_DATA_PATH), { recursive: true });
  fs.writeFileSync(AIM_LEADERBOARD_DATA_PATH, `${JSON.stringify(normalized, null, 2)}\n`, "utf8");
  return normalized;
}

export async function readAimLeaderboardStore() {
  if (!usesUpstashRedis()) {
    return readStoreFromFileSync();
  }
  try {
    const fromRedis = await upstashRedisGetJson(REDIS_KEY);
    if (fromRedis != null && typeof fromRedis === "object") {
      return normalizeAimLeaderboardStore(fromRedis);
    }
    const fromFile = readStoreFromFileSync();
    try {
      await upstashRedisSetJson(REDIS_KEY, fromFile);
    } catch {
    }
    return fromFile;
  } catch {
    return readStoreFromFileSync();
  }
}

export async function writeAimLeaderboardStore(store) {
  const normalized = normalizeAimLeaderboardStore(store);
  if (!usesUpstashRedis()) {
    return writeStoreToFileSync(normalized);
  }
  try {
    await upstashRedisSetJson(REDIS_KEY, normalized);
    return normalized;
  } catch {
    return writeStoreToFileSync(normalized);
  }
}

export function computeAimLeaderboardSortKey({ holdFire, score, hits, accuracy }) {
  const acc = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));
  if (holdFire) return Math.max(0, Math.round(Number(score) || 0));
  const h = Math.max(0, Math.round(Number(hits) || 0));
  return h * 10000 + acc;
}

export function formatAimLeaderboardPrimary({ holdFire, score, hits }) {
  if (holdFire) return `${Math.max(0, Math.round(Number(score) || 0))} pts`;
  const h = Math.max(0, Math.round(Number(hits) || 0));
  return `${h} hit${h === 1 ? "" : "s"}`;
}

function normalizeEntry(raw, user) {
  const userId = String(user?.id || raw?.userId || "").trim();
  if (!userId) return null;
  const trainingId = String(raw?.trainingId || "").trim().slice(0, 80);
  if (!trainingId) return null;
  const holdFire = Boolean(raw?.holdFire);
  const hits = Math.max(0, Math.round(Number(raw?.hits) || 0));
  const misses = Math.max(0, Math.round(Number(raw?.misses) || 0));
  const score = Math.max(0, Math.round(Number(raw?.score) || 0));
  const accuracy = Math.max(0, Math.min(100, Math.round(Number(raw?.accuracy) || 0)));
  const timerSec = Math.max(0, Math.round(Number(raw?.timerSec) || 0));
  if (timerSec <= 0) return null;
  const sortKey = computeAimLeaderboardSortKey({ holdFire, score, hits, accuracy });
  const displayName = String(user?.displayName || user?.globalName || raw?.displayName || user?.username || "Player").trim().slice(0, 64);
  const username = String(user?.username || raw?.username || "").trim().slice(0, 64);
  const trainingName = String(raw?.trainingName || trainingId).trim().slice(0, 120);
  return {
    userId,
    username,
    displayName: displayName || username || "Player",
    avatarUrl: String(user?.avatarUrl || raw?.avatarUrl || "").trim(),
    trainingId,
    trainingName,
    holdFire,
    hits,
    misses,
    score,
    accuracy,
    timerSec,
    sortKey,
    primary: formatAimLeaderboardPrimary({ holdFire, score, hits }),
    submittedAt: new Date().toISOString()
  };
}

function upsertBoardEntry(board, entry) {
  const list = Array.isArray(board) ? [...board] : [];
  const idx = list.findIndex((row) => row && row.userId === entry.userId);
  if (idx >= 0) {
    if (entry.sortKey <= (list[idx].sortKey || 0)) return list;
    list[idx] = entry;
  } else {
    list.push(entry);
  }
  list.sort((a, b) => (b.sortKey || 0) - (a.sortKey || 0) || String(b.submittedAt).localeCompare(String(a.submittedAt)));
  return list.slice(0, MAX_BOARD_SIZE);
}

export async function submitAimLeaderboardScore(user, payload) {
  const entry = normalizeEntry(payload, user);
  if (!entry) {
    return { ok: false, error: "invalid_payload" };
  }
  const store = await readAimLeaderboardStore();
  const personalForUser = store.personalBests[entry.userId] && typeof store.personalBests[entry.userId] === "object"
    ? store.personalBests[entry.userId]
    : {};
  const prevPersonal = personalForUser[entry.trainingId];
  const improvedPersonal = !prevPersonal || entry.sortKey > (prevPersonal.sortKey || 0);
  if (improvedPersonal) {
    personalForUser[entry.trainingId] = entry;
    store.personalBests[entry.userId] = personalForUser;
  }
  store.byTraining[entry.trainingId] = upsertBoardEntry(store.byTraining[entry.trainingId], entry);
  await writeAimLeaderboardStore(store);
  const board = store.byTraining[entry.trainingId] || [];
  const rank = board.findIndex((row) => row.userId === entry.userId) + 1;
  const onBoard = rank > 0;
  return {
    ok: true,
    improvedPersonal,
    onBoard,
    rank: onBoard ? rank : null,
    entry,
    personalBest: personalForUser[entry.trainingId] || null
  };
}

export function listAimLeaderboardForTraining(store, trainingId, limit = 25) {
  const id = String(trainingId || "").trim();
  if (!id) return [];
  const board = store.byTraining[id];
  if (!Array.isArray(board)) return [];
  const cap = Math.max(1, Math.min(50, Math.round(Number(limit) || 25)));
  return board.slice(0, cap).map((row, index) => ({
    rank: index + 1,
    userId: row.userId,
    displayName: row.displayName,
    username: row.username,
    avatarUrl: row.avatarUrl || "",
    primary: row.primary,
    accuracy: row.accuracy,
    timerSec: row.timerSec,
    submittedAt: row.submittedAt,
    sortKey: row.sortKey
  }));
}

export function personalAimLeaderboardForUser(store, userId) {
  const uid = String(userId || "").trim();
  if (!uid) return {};
  const map = store.personalBests[uid];
  if (!map || typeof map !== "object") return {};
  const out = {};
  for (const [trainingId, row] of Object.entries(map)) {
    if (!row || typeof row !== "object") continue;
    out[trainingId] = {
      trainingId,
      trainingName: row.trainingName,
      primary: row.primary,
      accuracy: row.accuracy,
      timerSec: row.timerSec,
      sortKey: row.sortKey,
      submittedAt: row.submittedAt,
      rank: null
    };
  }
  return out;
}