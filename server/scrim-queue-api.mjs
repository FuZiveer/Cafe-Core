import { applyCors, getSessionUser, isBannedDiscordUser, sendJson } from "./discord-auth.mjs";
import {
  ADMIN_CAP,
  QUEUE_CAP,
  createLobby,
  joinLobby,
  leaveLobby,
  listLiveActiveMatches,
  purgeAllScrimsMatchStateOnBoot,
  startLobbyMatch,
  endLobbyMatch,
  ensureMapVeto,
  applyMapVeto,
  buildMapVeto,
  computeActiveMatch,
  shouldProvisionMatchVoice,
  normalizeLobbyId,
  queueCount,
  queueMemberIds,
  queuePayload,
  readLobby,
  writeLobby
} from "./scrim-queue-store.mjs";
import { broadcastScrimLobby } from "./scrim-queue-ws.mjs";
import {
  createMatchVoiceChannels,
  deleteMatchVoiceChannels,
  enrichScrimQueueTeamNames,
  defaultMatchBotKey,
  isMatchBotConfigured,
  normalizeMatchBotKey,
  startDiscordMatchBot
} from "./discord-match-bot.mjs";

function lobbyMatchBotKey(queue) {
  const fromLobby = queue?.matchBotKey?.trim();
  return normalizeMatchBotKey(fromLobby || defaultMatchBotKey());
}

function rejectBannedPlayer(res, user) {
  if (!isBannedDiscordUser(user)) return false;
  sendJson(res, 403, { error: "banned" });
  return true;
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

async function maybeProvisionMatchVoice(lobbyId) {
  const id = normalizeLobbyId(lobbyId);
  const pre = await readLobby(id);
  if (!pre) return null;
  const botKey = lobbyMatchBotKey(pre);
  if (!isMatchBotConfigured(botKey)) {
    console.warn(`[scrim-queue] Match voice skipped — bot "${botKey}" env not configured`);
    return null;
  }
  const queue = pre;
  if (queue.matchVoicePending) return queue;
  if (!shouldProvisionMatchVoice(queue)) return queue;
  if (queueCount(queue) < QUEUE_CAP) return queue;
  const ids = queueMemberIds(queue).filter((wid) => /^\d{17,20}$/.test(wid));
  if (ids.length < QUEUE_CAP) return queue;

  queue.matchVoicePending = true;
  queue.matchVoiceError = null;
  await writeLobby(id, queue);
  broadcastScrimLobby(id, queue);

  const roster = queue.slots
    .filter(Boolean)
    .map((m) => ({
      id: m.id,
      displayName: m.displayName,
      username: m.username
    }));

  try {
    const bot = await startDiscordMatchBot(botKey);
    if (!bot?.isReady?.()) {
      const fresh = await readLobby(id);
      if (!fresh) return null;
      fresh.matchVoicePending = false;
      fresh.matchVoiceError = { code: "bot_not_ready", message: "Discord bot is not online" };
      const saved = await writeLobby(id, fresh);
      broadcastScrimLobby(id, saved);
      return saved;
    }
    const matchId = `scrim-${Date.now().toString(36)}`;
    const result = await createMatchVoiceChannels({
      discordUserIds: ids,
      matchId,
      roster,
      botKey
    });
    const fresh = await readLobby(id);
    if (!fresh) return null;
    fresh.lastMatchVoice = result;
    fresh.matchVoicePending = false;
    fresh.matchVoiceError = null;
    const saved = await writeLobby(id, fresh);
    broadcastScrimLobby(id, saved);
    return saved;
  } catch (err) {
    console.error("[scrim-queue] match voice:", err?.message || err, err?.skipped || "");
    const fresh = await readLobby(id);
    if (!fresh) return null;
    fresh.matchVoicePending = false;
    fresh.matchVoiceError = {
      code: err?.message || "match_voice_failed",
      skipped: err?.skipped || []
    };
    const saved = await writeLobby(id, fresh);
    broadcastScrimLobby(id, saved);
    return saved;
  }
}

function lobbyPathId(pathname) {
  const m = pathname.match(/^\/api\/scrims\/lobbies\/([^/]+)/);
  return m ? normalizeLobbyId(m[1]) : "";
}

export async function handleScrimQueueApiRequest(req, res, url, cfg) {
  const pathname = url.pathname;

  if (pathname === "/api/scrims/matches" && req.method === "GET") {
    applyCors(req, res, cfg);
    const matches = await listLiveActiveMatches();
    sendJson(res, 200, { count: matches.length, matches });
    return true;
  }

  if (pathname === "/api/scrims/matches/purge" && req.method === "POST") {
    applyCors(req, res, cfg);
    const cleared = await purgeAllScrimsMatchStateOnBoot();
    for (const { lobbyId, queue } of cleared) {
      broadcastScrimLobby(lobbyId, queue);
    }
    sendJson(res, 200, {
      ok: true,
      cleared: cleared.length,
      lobbyIds: cleared.map((c) => c.lobbyId)
    });
    return true;
  }

  if (pathname === "/api/scrims/lobbies" && req.method === "POST") {
    applyCors(req, res, cfg);
    const user = getSessionUser(req);
    if (!user) {
      sendJson(res, 401, { error: "sign_in_required" });
      return true;
    }
    if (rejectBannedPlayer(res, user)) return true;
    const body = await readJsonBody(req);
    if (body === null) {
      sendJson(res, 400, { error: "invalid_json" });
      return true;
    }
    const requestedBotKey = body?.matchBotKey || body?.botKey || "";
    const matchBotKey = requestedBotKey ? normalizeMatchBotKey(requestedBotKey) : "";
    if (matchBotKey && !isMatchBotConfigured(matchBotKey)) {
      sendJson(res, 400, { error: "bot_not_configured", botKey: matchBotKey });
      return true;
    }
    const created = await createLobby(user, { matchBotKey });
    if (!created.ok) {
      sendJson(res, 400, { error: created.error || "create_failed" });
      return true;
    }
    let queue = created.queue;
    const botKey = lobbyMatchBotKey(queue);
    queue = await enrichScrimQueueTeamNames(queue, botKey);
    await writeLobby(created.lobbyId, queue);
    broadcastScrimLobby(created.lobbyId, queue);
    if (isMatchBotConfigured(botKey)) void startDiscordMatchBot(botKey).catch(() => {});
    sendJson(res, 200, { ok: true, ...queuePayload(queue, user.id) });
    return true;
  }

  const lobbyId = lobbyPathId(pathname);

  if (lobbyId && pathname === `/api/scrims/lobbies/${lobbyId}` && req.method === "GET") {
    applyCors(req, res, cfg);
    const user = getSessionUser(req);
    const queue = await readLobby(lobbyId);
    if (!queue) {
      sendJson(res, 404, { error: "lobby_not_found" });
      return true;
    }
    let enriched =
      queueCount(queue) > 0
        ? await enrichScrimQueueTeamNames(structuredClone(queue), lobbyMatchBotKey(queue))
        : queue;
    if (computeActiveMatch(enriched) && !enriched.mapVeto?.firstSide) {
      const ensured = await ensureMapVeto(lobbyId);
      if (ensured.queue) enriched = ensured.queue;
      if (ensured.created && ensured.queue) broadcastScrimLobby(lobbyId, ensured.queue);
    }
    sendJson(res, 200, queuePayload(enriched, user?.id));
    return true;
  }

  if (lobbyId && pathname === `/api/scrims/lobbies/${lobbyId}/join` && req.method === "POST") {
    applyCors(req, res, cfg);
    const user = getSessionUser(req);
    if (!user) {
      sendJson(res, 401, { error: "sign_in_required" });
      return true;
    }
    if (rejectBannedPlayer(res, user)) return true;
    const body = await readJsonBody(req);
    if (body === null) {
      sendJson(res, 400, { error: "invalid_json" });
      return true;
    }
    const joinRole = body?.role === "admin" ? "admin" : "player";
    const outcome = await joinLobby(lobbyId, user, joinRole);
    if (!outcome.ok) {
      const code = outcome.error || "join_failed";
      const status =
        code === "queue_full" || code === "admin_full"
          ? 409
          : code === "lobby_not_found"
            ? 404
            : 400;
      const fallback = outcome.queue || (await readLobby(lobbyId));
      sendJson(res, status, {
        error: code,
        ...(fallback ? queuePayload(fallback, user.id) : { lobbyId })
      });
      return true;
    }
    let queue = outcome.queue;
    const joinBotKey = lobbyMatchBotKey(queue);
    queue = await enrichScrimQueueTeamNames(queue, joinBotKey);
    await writeLobby(lobbyId, queue);
    broadcastScrimLobby(lobbyId, queue);
    if (isMatchBotConfigured(joinBotKey)) void startDiscordMatchBot(joinBotKey).catch(() => {});
    sendJson(res, 200, { ok: true, ...queuePayload(queue, user.id) });
    return true;
  }

  if (lobbyId && pathname === `/api/scrims/lobbies/${lobbyId}/start` && req.method === "POST") {
    applyCors(req, res, cfg);
    const user = getSessionUser(req);
    if (!user) {
      sendJson(res, 401, { error: "sign_in_required" });
      return true;
    }
    if (rejectBannedPlayer(res, user)) return true;
    if (await readJsonBody(req) === null) {
      sendJson(res, 400, { error: "invalid_json" });
      return true;
    }
    const outcome = await startLobbyMatch(lobbyId, user.id);
    if (!outcome.ok) {
      const code = outcome.error || "start_failed";
      const status =
        code === "not_authorized"
          ? 403
          : code === "lobby_not_found"
            ? 404
            : code === "not_enough_players" || code === "not_enough_lobby_members"
              ? 409
              : 400;
      const fallback = outcome.queue || (await readLobby(lobbyId));
      sendJson(res, status, {
        error: code,
        ...(fallback ? queuePayload(fallback, user.id) : { lobbyId })
      });
      return true;
    }
    let queue = outcome.queue;
    queue = await enrichScrimQueueTeamNames(queue, lobbyMatchBotKey(queue));
    if (!queue.mapVeto?.firstSide) {
      const built = buildMapVeto(queue);
      if (built) {
        queue.mapVeto = built;
        queue.version = (Number(queue.version) || 0) + 1;
      }
    }
    queue = await writeLobby(lobbyId, queue);
    broadcastScrimLobby(lobbyId, queue);
    sendJson(res, 200, { ok: true, ...queuePayload(queue, user.id) });
    return true;
  }

  if (lobbyId && pathname === `/api/scrims/lobbies/${lobbyId}/end` && req.method === "POST") {
    applyCors(req, res, cfg);
    const user = getSessionUser(req);
    if (!user) {
      sendJson(res, 401, { error: "sign_in_required" });
      return true;
    }
    if (rejectBannedPlayer(res, user)) return true;
    if (await readJsonBody(req) === null) {
      sendJson(res, 400, { error: "invalid_json" });
      return true;
    }
    const outcome = await endLobbyMatch(lobbyId, user.id);
    if (!outcome.ok) {
      const code = outcome.error || "end_failed";
      const status =
        code === "not_authorized"
          ? 403
          : code === "no_live_match"
            ? 409
            : code === "lobby_not_found"
              ? 404
              : 400;
      const fallback = outcome.queue || (await readLobby(lobbyId));
      sendJson(res, status, {
        error: code,
        ...(fallback ? queuePayload(fallback, user.id) : { lobbyId })
      });
      return true;
    }
    const channelIds = outcome.voiceChannelIds || [];
    const voiceBotKey = outcome.voiceBotKey ? normalizeMatchBotKey(outcome.voiceBotKey) : null;
    if (channelIds.length && isMatchBotConfigured(voiceBotKey || undefined)) {
      void deleteMatchVoiceChannels({ channelIds, botKey: voiceBotKey || undefined }).catch((err) => {
        console.error("[scrim-queue] end match voice cleanup:", err?.message || err);
      });
    }
    broadcastScrimLobby(lobbyId, outcome.queue);
    sendJson(res, 200, { ok: true, ...queuePayload(outcome.queue, user.id) });
    return true;
  }

  if (lobbyId && pathname === `/api/scrims/lobbies/${lobbyId}/veto` && req.method === "POST") {
    applyCors(req, res, cfg);
    const user = getSessionUser(req);
    if (!user) {
      sendJson(res, 401, { error: "sign_in_required" });
      return true;
    }
    if (rejectBannedPlayer(res, user)) return true;
    const body = await readJsonBody(req);
    if (body === null) {
      sendJson(res, 400, { error: "invalid_json" });
      return true;
    }
    const outcome = await applyMapVeto(lobbyId, user.id, body);
    if (!outcome.ok) {
      const code = outcome.error || "veto_failed";
      const status = code === "not_captain" ? 403 : code === "veto_closed" ? 409 : 400;
      const fallback = outcome.queue || (await readLobby(lobbyId));
      sendJson(res, status, {
        error: code,
        ...(fallback ? queuePayload(fallback, user.id) : { lobbyId })
      });
      return true;
    }
    broadcastScrimLobby(lobbyId, outcome.queue);
    if (shouldProvisionMatchVoice(outcome.queue)) {
      void maybeProvisionMatchVoice(lobbyId).catch((err) => {
        console.error("[scrim-queue] background match voice:", err?.message || err);
      });
    }
    sendJson(res, 200, { ok: true, ...queuePayload(outcome.queue, user.id) });
    return true;
  }

  if (lobbyId && pathname === `/api/scrims/lobbies/${lobbyId}/leave` && req.method === "POST") {
    applyCors(req, res, cfg);
    const user = getSessionUser(req);
    if (!user) {
      sendJson(res, 401, { error: "sign_in_required" });
      return true;
    }
    if (rejectBannedPlayer(res, user)) return true;
    if (await readJsonBody(req) === null) {
      sendJson(res, 400, { error: "invalid_json" });
      return true;
    }
    const outcome = await leaveLobby(lobbyId, user.id);
    if (!outcome.ok) {
      sendJson(res, 400, { error: outcome.error || "leave_failed" });
      return true;
    }
    if (outcome.deleted) {
      if (outcome.queue) {
        broadcastScrimLobby(lobbyId, { ...outcome.queue, lobbyId });
      }
      sendJson(res, 200, {
        ok: true,
        lobbyClosed: true,
        lobbyId,
        ...queuePayload(normalizeEmptyLobby(lobbyId), user.id)
      });
      return true;
    }
    broadcastScrimLobby(lobbyId, outcome.queue);
    sendJson(res, 200, { ok: true, ...queuePayload(outcome.queue, user.id) });
    return true;
  }

  return false;
}

function normalizeEmptyLobby(lobbyId) {
  return {
    version: 0,
    slots: Array.from({ length: QUEUE_CAP }, () => null),
    adminSlots: Array.from({ length: ADMIN_CAP }, () => null),
    lobbyId,
    hostId: "",
    matchVoicePending: false,
    lastMatchVoice: null,
    matchVoiceError: null
  };
}