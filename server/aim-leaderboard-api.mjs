import { applyCors, getSessionUser, isBannedDiscordUser, sendJson } from "./discord-auth.mjs";
import { usesUpstashRedis } from "./upstash-redis.mjs";
import {
  listAimLeaderboardForTraining,
  personalAimLeaderboardForUser,
  readAimLeaderboardStore,
  submitAimLeaderboardScore
} from "./aim-leaderboard-store.mjs";

const MAX_BODY_BYTES = 16 * 1024;
const SUBMIT_RATE_MS = 12_000;
const submitRateByUser = new Map();

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new Error("body_too_large");
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString("utf8");
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function submitRateLimited(userId) {
  const uid = String(userId || "").trim();
  if (!uid) return false;
  const now = Date.now();
  const prev = submitRateByUser.get(uid) || 0;
  if (now - prev < SUBMIT_RATE_MS) return true;
  submitRateByUser.set(uid, now);
  return false;
}

export async function handleAimLeaderboardApiRequest(req, res, url, cfg) {
  const pathname = url.pathname;

  if (pathname === "/api/aim-trainer/leaderboard" && req.method === "GET") {
    applyCors(req, res, cfg);
    const trainingId = url.searchParams.get("trainingId")?.trim() || "";
    const limit = url.searchParams.get("limit");
    const user = getSessionUser(req);
    const store = await readAimLeaderboardStore();
    const rows = trainingId ? listAimLeaderboardForTraining(store, trainingId, limit) : [];
    const personal = user ? personalAimLeaderboardForUser(store, user.id) : {};
    let yourRank = null;
    let yourBest = null;
    if (user && trainingId) {
      yourBest = personal[trainingId] || null;
      const board = store.byTraining[trainingId];
      if (Array.isArray(board)) {
        const idx = board.findIndex((row) => row.userId === user.id);
        if (idx >= 0) {
          yourRank = idx + 1;
          yourBest = {
            ...yourBest,
            primary: board[idx].primary,
            accuracy: board[idx].accuracy,
            timerSec: board[idx].timerSec,
            sortKey: board[idx].sortKey,
            submittedAt: board[idx].submittedAt,
            rank: yourRank
          };
        }
      }
    }
    sendJson(res, 200, {
      trainingId: trainingId || null,
      rows,
      personalBests: personal,
      yourRank,
      yourBest,
      persistence: usesUpstashRedis() ? "redis" : "ephemeral",
      requireSignInToSubmit: true
    });
    return true;
  }

  if (pathname === "/api/aim-trainer/leaderboard" && req.method === "POST") {
    applyCors(req, res, cfg);
    const user = getSessionUser(req);
    if (!user) {
      sendJson(res, 401, { error: "sign_in_required" });
      return true;
    }
    if (isBannedDiscordUser(user)) {
      sendJson(res, 403, { error: "banned" });
      return true;
    }
    if (submitRateLimited(user.id)) {
      sendJson(res, 429, { error: "rate_limited" });
      return true;
    }
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      if (err?.message === "body_too_large") {
        sendJson(res, 413, { error: "body_too_large" });
        return true;
      }
      throw err;
    }
    if (body === null) {
      sendJson(res, 400, { error: "invalid_json" });
      return true;
    }
    const result = await submitAimLeaderboardScore(user, body);
    if (!result.ok) {
      sendJson(res, 400, { error: result.error || "invalid_payload" });
      return true;
    }
    sendJson(res, 200, {
      improvedPersonal: result.improvedPersonal,
      onBoard: result.onBoard,
      rank: result.rank,
      entry: {
        trainingId: result.entry.trainingId,
        primary: result.entry.primary,
        accuracy: result.entry.accuracy,
        timerSec: result.entry.timerSec,
        submittedAt: result.entry.submittedAt
      },
      persistence: usesUpstashRedis() ? "redis" : "ephemeral"
    });
    return true;
  }

  return false;
}