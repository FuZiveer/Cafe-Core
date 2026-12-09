import { applyCors, getSessionUser, isBannedDiscordUser, sendJson } from "./discord-auth.mjs";
import {
  getAimShareChannelId,
  isAimShareToDiscordConfigured,
  isMatchBotConfigured,
  isMatchBotReady,
  MATCH_BOT_KEY_CAFECORE,
  normalizeMatchBotKey,
  postAimTrainerShareToDiscord,
  startDiscordMatchBot
} from "./discord-match-bot.mjs";

const MAX_BODY_BYTES = 4 * 1024 * 1024;
const RATE_MS = 20_000;
const rateByUser = new Map();

async function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw new Error("body_too_large");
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

function rateLimited(userId) {
  const uid = String(userId || "").trim();
  if (!uid) return false;
  const now = Date.now();
  const prev = rateByUser.get(uid) || 0;
  if (now - prev < RATE_MS) return true;
  rateByUser.set(uid, now);
  return false;
}

export async function handleAimShareApiRequest(req, res, url, cfg) {
  const pathname = url.pathname;
  if (pathname !== "/api/aim-trainer/discord-share") return false;

  if (req.method === "OPTIONS") {
    const origin = req.headers.origin;
    if (origin && cfg.corsOrigins?.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
      res.setHeader("Vary", "Origin");
      res.writeHead(204);
      res.end();
      return true;
    }
    res.writeHead(403);
    res.end();
    return true;
  }

  applyCors(req, res, cfg);

  if (req.method === "GET") {
    const botKey = MATCH_BOT_KEY_CAFECORE;
    const botConfigured = isMatchBotConfigured(botKey);
    const channelConfigured = Boolean(getAimShareChannelId(botKey));
    if (botConfigured && !isMatchBotReady(botKey)) {
      await startDiscordMatchBot(botKey).catch(() => null);
    }
    sendJson(res, 200, {
      enabled: isAimShareToDiscordConfigured(botKey),
      botKey,
      botConfigured,
      channelConfigured,
      botReady: isMatchBotReady(botKey),
      requireSignIn: true
    });
    return true;
  }

  if (req.method !== "POST") {
    sendJson(res, 405, { error: "method_not_allowed" });
    return true;
  }

  const user = getSessionUser(req);
  if (!user) {
    sendJson(res, 401, { error: "sign_in_required" });
    return true;
  }
  if (isBannedDiscordUser(user)) {
    sendJson(res, 403, { error: "banned" });
    return true;
  }

  const botKey = normalizeMatchBotKey(MATCH_BOT_KEY_CAFECORE);
  if (!isAimShareToDiscordConfigured(botKey)) {
    sendJson(res, 503, { error: "aim_share_not_configured" });
    return true;
  }

  if (rateLimited(user.id)) {
    sendJson(res, 429, { error: "rate_limited" });
    return true;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch (err) {
    const code = err?.message === "body_too_large" ? "body_too_large" : "invalid_body";
    sendJson(res, err?.message === "body_too_large" ? 413 : 400, { error: code });
    return true;
  }
  if (body === null) {
    sendJson(res, 400, { error: "invalid_json" });
    return true;
  }

  const rawB64 = String(body.imageBase64 || "").trim();
  if (!rawB64) {
    sendJson(res, 400, { error: "image_required" });
    return true;
  }
  const imageBuffer = Buffer.from(rawB64, "base64");
  if (!imageBuffer.length) {
    sendJson(res, 400, { error: "image_invalid" });
    return true;
  }

  const summary = String(body.summary || "").trim();
  const filename =
    String(body.filename || "cafe-core-aim-trainer.png")
      .replace(/[^\w.-]+/g, "-")
      .slice(0, 96) || "cafe-core-aim-trainer.png";

  try {
    await startDiscordMatchBot(botKey);
    const result = await postAimTrainerShareToDiscord({
      imageBuffer,
      filename,
      displayName: user.displayName || user.username || "Player",
      discordUserId: user.id,
      summary
    });
    sendJson(res, 200, { ok: true, ...result });
  } catch (err) {
    const code = err?.message || "share_failed";
    const status =
      code === "bot_not_ready"
        ? 503
        : code === "image_too_large"
          ? 413
          : code === "aim_share_channel_not_found"
            ? 503
            : 500;
    const hint =
      code === "bot_not_ready"
        ? "Cafe Core bot is offline — redeploy with DISCORD_CAFECORE_BOT_TOKEN + DISCORD_CAFECORE_GUILD_ID, then wake the site"
        : undefined;
    sendJson(res, status, { error: code, ...(hint ? { hint } : {}) });
  }
  return true;
}