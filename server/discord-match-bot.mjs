import {
  AttachmentBuilder,
  ChannelType,
  Client,
  GatewayIntentBits,
  OverwriteType,
  PermissionFlagsBits
} from "discord.js";
import { getAuthConfig } from "./discord-auth.mjs";
import { discordBotTokenForKey } from "./secret-env.mjs";

const READY_TIMEOUT_MS = 45e3;
export const MATCH_BOT_KEY_DEFAULT = "default";
export const MATCH_BOT_KEY_CAFECORE = "cafecore";
const MATCH_BOT_KEYS = [MATCH_BOT_KEY_DEFAULT, MATCH_BOT_KEY_CAFECORE];

/** @type {Map<string, { client: import("discord.js").Client | null, botReady: Promise<import("discord.js").Client> | null, botStartPromise: Promise<import("discord.js").Client | null> | null, botLoggedIn: boolean, lastBotError: string | null }>} */
const botRuntimes = new Map();

function createBotRuntime() {
  return {
    client: null,
    botReady: null,
    botStartPromise: null,
    botLoggedIn: false,
    lastBotError: null
  };
}

function getBotRuntime(botKey) {
  const key = normalizeMatchBotKey(botKey);
  if (!botRuntimes.has(key)) botRuntimes.set(key, createBotRuntime());
  return botRuntimes.get(key);
}

function readCafeCoreGuildId() {
  return (
    process.env.DISCORD_CAFECORE_GUILD_ID?.trim() ||
    process.env.DISCORD_GUILD_ID_CAFECORE?.trim() ||
    process.env.DISCORD_GUILD_ID_2?.trim() ||
    ""
  );
}

function readMatchBotEnv(baseName, botKey) {
  const key = normalizeMatchBotKey(botKey);
  if (key === MATCH_BOT_KEY_CAFECORE) {
    if (baseName === "DISCORD_GUILD_ID") {
      const guildId = readCafeCoreGuildId();
      if (guildId) return guildId;
    }
    const named = process.env[`${baseName}_CAFECORE`]?.trim();
    const legacy = process.env[`${baseName}_2`]?.trim();
    return named || legacy || "";
  }
  return process.env[baseName]?.trim() || "";
}

export function warnCafeCoreBotEnvGaps() {
  const token = discordBotTokenForKey(MATCH_BOT_KEY_CAFECORE);
  const guildId = readCafeCoreGuildId();
  const channelId = getAimShareChannelId(MATCH_BOT_KEY_CAFECORE);
  if (token && !guildId) {
    console.warn(
      "[match-bot:cafecore] Bot token is set but guild id is missing — add DISCORD_CAFECORE_GUILD_ID (server id), then redeploy"
    );
  }
  if (token && guildId && !channelId) {
    console.warn(
      "[match-bot:cafecore] Aim share channel id missing — add DISCORD_CAFECORE_AIM_SHARE_CHANNEL_ID to post scores"
    );
  }
}

export function normalizeMatchBotKey(raw) {
  const key = String(raw || MATCH_BOT_KEY_DEFAULT)
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/é/g, "e");
  if (
    key === "cafecore" ||
    key === "cafe-core" ||
    key === "2" ||
    key === "secondary" ||
    key === "server2" ||
    key === "alt"
  ) {
    return MATCH_BOT_KEY_CAFECORE;
  }
  return MATCH_BOT_KEY_DEFAULT;
}

export function matchBotDisplayName(botKey = MATCH_BOT_KEY_DEFAULT) {
  return normalizeMatchBotKey(botKey) === MATCH_BOT_KEY_CAFECORE
    ? "Cafe Core"
    : "Default";
}

export function defaultMatchBotKey() {
  return normalizeMatchBotKey(process.env.SCRIM_MATCH_BOT_KEY || MATCH_BOT_KEY_DEFAULT);
}

export function listConfiguredMatchBotKeys() {
  return MATCH_BOT_KEYS.filter((key) => {
    const cfg = getMatchBotConfig(key);
    return Boolean(cfg.token && cfg.guildId);
  });
}

function parseTeamRoleNames(raw) {
  return String(raw || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getMatchBotConfig(botKey = MATCH_BOT_KEY_DEFAULT) {
  getAuthConfig();
  const key = normalizeMatchBotKey(botKey);
  const teamRoleNames = parseTeamRoleNames(
    readMatchBotEnv("DISCORD_TEAM_ROLES", key) ||
      (key === MATCH_BOT_KEY_DEFAULT ? process.env.DISCORD_TEAM_ROLES : "")
  );
  const teamRolePrefix =
    readMatchBotEnv("DISCORD_TEAM_ROLE_PREFIX", key) ||
    (key === MATCH_BOT_KEY_DEFAULT ? process.env.DISCORD_TEAM_ROLE_PREFIX?.trim() : "") ||
    "TEAM";
  const vcPrefix =
    readMatchBotEnv("DISCORD_MATCH_VC_PREFIX", key) ||
    process.env.DISCORD_MATCH_VC_PREFIX?.trim() ||
    "";
  const categoryName =
    readMatchBotEnv("DISCORD_MATCH_CATEGORY_NAME", key) ||
    (key === MATCH_BOT_KEY_DEFAULT
      ? process.env.DISCORD_MATCH_CATEGORY_NAME?.trim() || "LIVE MATCHES"
      : "LIVE MATCHES");
  return {
    key,
    displayName: matchBotDisplayName(key),
    token: discordBotTokenForKey(key),
    guildId: readMatchBotEnv("DISCORD_GUILD_ID", key),
    categoryName,
    categoryId: readMatchBotEnv("DISCORD_MATCH_CATEGORY_ID", key),
    teamRoleNames,
    teamRolePrefix,
    vcPrefix,
    aimShareChannelId: readMatchBotEnv("DISCORD_AIM_SHARE_CHANNEL_ID", key)
  };
}

export function getAimShareChannelId(botKey = MATCH_BOT_KEY_CAFECORE) {
  if (normalizeMatchBotKey(botKey) === MATCH_BOT_KEY_CAFECORE) {
    const cafeNamed = process.env.DISCORD_CAFECORE_AIM_SHARE_CHANNEL_ID?.trim();
    if (cafeNamed) return cafeNamed;
  }
  return readMatchBotEnv("DISCORD_AIM_SHARE_CHANNEL_ID", botKey);
}

export function isAimShareToDiscordConfigured(botKey = MATCH_BOT_KEY_CAFECORE) {
  const key = normalizeMatchBotKey(botKey);
  if (!isMatchBotConfigured(key)) return false;
  return Boolean(getAimShareChannelId(key));
}

function roleMatchesTeamConfig(roleName, cfg) {
  const name = String(roleName || "").trim();
  if (!name) return false;
  if (cfg.teamRoleNames?.length) {
    const upper = name.toUpperCase();
    return cfg.teamRoleNames.some((n) => n.toUpperCase() === upper);
  }
  const prefix = String(cfg.teamRolePrefix || "TEAM").toUpperCase();
  return name.toUpperCase().startsWith(prefix);
}

export function teamDisplayName(roleName, cfg = getMatchBotConfig()) {
  const name = String(roleName || "").trim();
  if (!name) return "";
  const prefix = String(cfg.teamRolePrefix || "TEAM").trim();
  const upper = name.toUpperCase();
  const pUpper = prefix.toUpperCase();
  if (!upper.startsWith(pUpper)) return name;
  let rest = name.slice(prefix.length).trim();
  if (/^[-–—:|·]/.test(rest)) rest = rest.slice(1).trim();
  return rest || name;
}

export function isMatchBotConfigured(botKey) {
  if (botKey != null && String(botKey).trim() !== "") {
    const c = getMatchBotConfig(botKey);
    return Boolean(c.token && c.guildId);
  }
  return listConfiguredMatchBotKeys().length > 0;
}

function isMatchBotReadyForKey(botKey = MATCH_BOT_KEY_DEFAULT) {
  const key = normalizeMatchBotKey(botKey);
  const rt = getBotRuntime(key);
  return Boolean(rt.botLoggedIn && rt.client?.isReady?.());
}

export function isMatchBotReady(botKey = MATCH_BOT_KEY_DEFAULT) {
  return isMatchBotReadyForKey(botKey);
}

function statusForMatchBotKey(botKey) {
  const key = normalizeMatchBotKey(botKey);
  const cfg = getMatchBotConfig(key);
  const rt = getBotRuntime(key);
  const configured = Boolean(cfg.token && cfg.guildId);
  return {
    key,
    displayName: matchBotDisplayName(key),
    configured,
    ready: isMatchBotReadyForKey(key),
    starting: Boolean(rt.botStartPromise) && !isMatchBotReadyForKey(key),
    lastError: rt.lastBotError,
    guildIdConfigured: Boolean(cfg.guildId),
    tokenConfigured: Boolean(cfg.token),
    botUsername: rt.client?.user?.tag || null,
    botId: rt.client?.user?.id || null,
    guildId: configured ? cfg.guildId : null,
    aimShareChannelConfigured: Boolean(getAimShareChannelId(key))
  };
}

export function getMatchBotStatus() {
  const bots = Object.fromEntries(MATCH_BOT_KEYS.map((key) => [key, statusForMatchBotKey(key)]));
  const primaryKey =
    listConfiguredMatchBotKeys().find((key) => bots[key]?.ready) ||
    listConfiguredMatchBotKeys()[0] ||
    MATCH_BOT_KEY_DEFAULT;
  const primary = bots[primaryKey] || statusForMatchBotKey(MATCH_BOT_KEY_DEFAULT);
  return {
    ...primary,
    primaryBotKey: primaryKey,
    bots,
    configuredBotKeys: listConfiguredMatchBotKeys()
  };
}

function warnTokenFormat(token) {
  if (!token) return;
  if (/\s/.test(token)) {
    console.warn("[match-bot] Bot token contains whitespace — paste as one line in Render env");
  }
  if (!token.includes(".")) {
    console.warn(
      "[match-bot] Bot token format looks invalid — use Bot token from Developer Portal (not Client Secret)"
    );
  }
}

function resetBotClient(botKey = MATCH_BOT_KEY_DEFAULT) {
  const key = normalizeMatchBotKey(botKey);
  const rt = getBotRuntime(key);
  rt.botLoggedIn = false;
  const prev = rt.client;
  rt.client = null;
  rt.botReady = null;
  rt.botStartPromise = null;
  if (prev) {
    try {
      prev.destroy();
    } catch {
    }
  }
}

function matchVoiceChannelPrefix(cfg = getMatchBotConfig()) {
  const fromEnv = cfg?.vcPrefix;
  if (fromEnv != null && String(fromEnv).trim() !== "") {
    return String(fromEnv);
  }
  return "⚔️┃";
}

function sanitizeVoiceChannelName(name) {
  return String(name || "Team")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 96);
}

function formatMatchVoiceChannelName(teamLabel, cfg = getMatchBotConfig()) {
  const prefix = matchVoiceChannelPrefix(cfg);
  const label = String(teamLabel || "Team").trim();
  const needsSpace =
    prefix.length > 0 && !/\s$/.test(prefix) && label.length > 0;
  return sanitizeVoiceChannelName(`${prefix}${needsSpace ? " " : ""}${label}`);
}

async function primaryTeamRole(guild, member, cfg) {
  const roleIds = [...member.roles.cache.keys()].filter((id) => id !== guild.id);
  const teamRoles = [];
  for (const roleId of roleIds) {
    let role = member.roles.cache.get(roleId);
    if (!role?.name) {
      role = await guild.roles.fetch(roleId).catch(() => null);
    }
    if (!role?.name) continue;
    if (roleMatchesTeamConfig(role.name, cfg)) teamRoles.push(role);
  }
  if (!teamRoles.length) return null;
  teamRoles.sort((a, b) => b.position - a.position);
  return teamRoles[0];
}

function teamVoiceOverwrites(guild, roleId) {
  if (!roleId) {
    throw new Error("team_role_required");
  }
  return [
    {
      id: guild.roles.everyone.id,
      type: OverwriteType.Role,
      allow: [PermissionFlagsBits.ViewChannel],
      deny: [PermissionFlagsBits.Connect, PermissionFlagsBits.Speak]
    },
    {
      id: roleId,
      type: OverwriteType.Role,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.Connect,
        PermissionFlagsBits.Speak
      ]
    }
  ];
}

export async function enrichScrimQueueTeamNames(queue, botKey = defaultMatchBotKey()) {
  if (!isMatchBotConfigured(botKey)) return queue;
  const { guild, cfg } = await getMatchGuild(botKey).catch(() => ({}));
  if (!guild) return queue;
  await guild.roles.fetch().catch(() => null);
  for (let i = 0; i < queue.slots.length; i++) {
    const slot = queue.slots[i];
    if (!slot?.id) continue;
    const member = await guild.members.fetch({ user: slot.id, force: true }).catch(() => null);
    if (!member) continue;
    const role = await primaryTeamRole(guild, member, cfg);
    if (role?.name) {
      queue.slots[i] = {
        ...slot,
        teamName: teamDisplayName(role.name, cfg),
        teamRoleId: role.id
      };
    }
  }
  return queue;
}

async function ensureMatchCategory(guild, cfg) {
  const categoryId = cfg.categoryId;
  if (categoryId) {
    const byId = await guild.channels.fetch(categoryId).catch(() => null);
    if (byId?.type === ChannelType.GuildCategory) return byId;
    throw new Error("match_category_id_not_found");
  }
  const categoryName = cfg.categoryName;
  const legacyCategoryNames = ["match channels"];
  const categoryNameMatches = (name) => {
    const lower = String(name || "").toLowerCase();
    if (lower === categoryName.toLowerCase()) return true;
    return legacyCategoryNames.includes(lower);
  };
  const existing = guild.channels.cache.find(
    (c) => c.type === ChannelType.GuildCategory && categoryNameMatches(c.name)
  );
  if (existing) {
    if (
      existing.name.toLowerCase() === "match channels" &&
      categoryName.toLowerCase() === "live matches" &&
      existing.name !== categoryName
    ) {
      await existing.setName(categoryName).catch(() => null);
    }
    return existing;
  }
  return guild.channels.create({
    name: categoryName,
    type: ChannelType.GuildCategory,
    reason: "Café Core matchmaking voice category"
  });
}

function uniqueNameInCategory(guild, categoryId, base) {
  const name = sanitizeVoiceChannelName(base);
  const taken = new Set(
    guild.channels.cache
      .filter((c) => c.parentId === categoryId && c.type === ChannelType.GuildVoice)
      .map((c) => c.name.toLowerCase())
  );
  if (!taken.has(name.toLowerCase())) return name;
  return `${name.slice(0, 88)} · ${Date.now().toString(36).slice(-4)}`;
}

export async function startDiscordMatchBot(botKey = MATCH_BOT_KEY_DEFAULT) {
  const key = normalizeMatchBotKey(botKey);
  const cfg = getMatchBotConfig(key);
  if (!cfg.token || !cfg.guildId) {
    console.warn(`[match-bot:${key}] Skipped — set bot token and guild id in Render Environment`);
    return null;
  }

  const rt = getBotRuntime(key);
  if (rt.client?.isReady?.()) return rt.client;
  if (rt.botStartPromise) return rt.botStartPromise;

  warnTokenFormat(cfg.token);
  console.log(`[match-bot:${key}] Connecting… guild=${cfg.guildId}`);

  rt.botStartPromise = (async () => {
    const c = new Client({
      intents: [GatewayIntentBits.Guilds]
    });
    rt.client = c;

    const ready = new Promise((resolve, reject) => {
      const tid = setTimeout(() => {
        reject(new Error("gateway_ready_timeout"));
      }, READY_TIMEOUT_MS);
      const onReady = () => {
        clearTimeout(tid);
        rt.botLoggedIn = true;
        rt.lastBotError = null;
        console.log(
          `[match-bot:${key}] Online as ${c.user?.tag || "bot"} (application id ${c.user?.id || "?"})`
        );
        resolve(c);
      };
      const onError = (err) => {
        clearTimeout(tid);
        reject(err);
      };
      c.once("ready", onReady);
      c.once("error", onError);
    });

    try {
      await c.login(cfg.token);
      await ready;
      rt.botReady = Promise.resolve(c);
      return c;
    } catch (err) {
      rt.lastBotError = err?.message || String(err);
      console.error(`[match-bot:${key}] Login failed:`, rt.lastBotError);
      resetBotClient(key);
      throw err;
    } finally {
      rt.botStartPromise = null;
    }
  })();

  try {
    return await rt.botStartPromise;
  } catch {
    return null;
  }
}

export async function startAllDiscordMatchBots() {
  const keys = listConfiguredMatchBotKeys();
  await Promise.all(keys.map((key) => startDiscordMatchBot(key).catch(() => null)));
}

export async function getMatchGuild(botKey = MATCH_BOT_KEY_DEFAULT) {
  const key = normalizeMatchBotKey(botKey);
  const rt = getBotRuntime(key);
  const started = await startDiscordMatchBot(key);
  if (!started || !rt.client?.isReady?.()) throw new Error("bot_not_ready");
  await rt.botReady;
  const cfg = getMatchBotConfig(key);
  const guild = await rt.client.guilds.fetch(cfg.guildId);
  if (!guild) throw new Error("guild_not_found");
  return { guild, cfg, botKey: key };
}

export async function createMatchVoiceChannels({
  discordUserIds,
  matchId,
  roster = [],
  botKey = defaultMatchBotKey()
} = {}) {
  const resolvedBotKey = normalizeMatchBotKey(botKey);
  const ids = [
    ...new Set(
      (Array.isArray(discordUserIds) ? discordUserIds : [])
        .map((id) => String(id).trim())
        .filter(Boolean)
    )
  ];
  if (!ids.length) throw new Error("no_participants");

  const { guild, cfg } = await getMatchGuild(resolvedBotKey);
  await guild.roles.fetch().catch(() => null);
  const category = await ensureMatchCategory(guild, cfg);

  const teams = new Map();
  const membersById = new Map();
  const skipped = [];

  for (const userId of ids) {
    let member;
    try {
      member = await guild.members.fetch({ user: userId, force: true });
    } catch {
      skipped.push({ userId, reason: "not_in_guild" });
      continue;
    }
    membersById.set(userId, member);
    const role = await primaryTeamRole(guild, member, cfg);
    if (!role) {
      skipped.push({ userId, reason: "no_team_role" });
      continue;
    }
    if (!teams.has(role.id)) {
      teams.set(role.id, { role, userIds: [] });
    }
    teams.get(role.id).userIds.push(userId);
  }

  const label = matchId ? String(matchId) : `match-${Date.now().toString(36)}`;
  const channels = [];

  const createVoice = async ({ channelName, teamName, roleId, memberIds }) => {
    const unique = uniqueNameInCategory(guild, category.id, channelName);
    const channel = await guild.channels.create({
      name: unique,
      type: ChannelType.GuildVoice,
      parent: category.id,
      permissionOverwrites: teamVoiceOverwrites(guild, roleId),
      reason: `Café Core match ${label} — ${teamName}`
    });
    channels.push({
      teamRoleId: roleId || null,
      teamName,
      channelId: channel.id,
      channelName: channel.name,
      memberIds
    });
  };

  if (teams.size) {
    for (const { role, userIds } of teams.values()) {
      const label = teamDisplayName(role.name, cfg);
      await createVoice({
        channelName: formatMatchVoiceChannelName(label, cfg),
        teamName: label,
        roleId: role.id,
        memberIds: userIds
      });
    }
  }

  if (!teams.size) {
    const err = new Error("no_team_roles");
    err.skipped = skipped;
    throw err;
  }

  if (!channels.length) {
    const err = new Error("no_channels_created");
    err.skipped = skipped;
    throw err;
  }

  if (skipped.length) {
    console.warn("[match-bot] Match voice skipped members:", JSON.stringify(skipped));
  }
  console.log(
    `[match-bot] Created ${channels.length} voice channel(s) for match ${label}`
  );

  return {
    botKey: resolvedBotKey,
    matchId: label,
    categoryId: category.id,
    categoryName: category.name,
    channels,
    skipped
  };
}

async function deleteMatchVoiceChannelsFromBot(botKey, ids) {
  const { guild } = await getMatchGuild(botKey);
  const deleted = [];
  for (const channelId of ids) {
    const ch = await guild.channels.fetch(channelId).catch(() => null);
    if (ch?.isVoiceBased?.()) {
      await ch.delete("Café Core match ended");
      deleted.push(channelId);
    }
  }
  return deleted;
}

export async function deleteMatchVoiceChannels({ channelIds, botKey } = {}) {
  const ids = [
    ...new Set(
      (Array.isArray(channelIds) ? channelIds : [])
        .map((id) => String(id).trim())
        .filter(Boolean)
    )
  ];
  if (!ids.length) return { deleted: [], botKey: null };

  const key = botKey != null && String(botKey).trim() !== "" ? normalizeMatchBotKey(botKey) : null;
  if (key) {
    const deleted = await deleteMatchVoiceChannelsFromBot(key, ids);
    return { deleted, botKey: key };
  }

  for (const configuredKey of listConfiguredMatchBotKeys()) {
    try {
      const deleted = await deleteMatchVoiceChannelsFromBot(configuredKey, ids);
      if (deleted.length) return { deleted, botKey: configuredKey };
    } catch {
      continue;
    }
  }
  return { deleted: [], botKey: null };
}

export async function postAimTrainerShareToDiscord({
  imageBuffer,
  filename = "cafe-core-aim-trainer.png",
  displayName = "Player",
  discordUserId = "",
  summary = ""
} = {}) {
  const botKey = MATCH_BOT_KEY_CAFECORE;
  const channelId = getAimShareChannelId(botKey);
  if (!channelId) throw new Error("aim_share_channel_not_configured");
  if (!imageBuffer?.length) throw new Error("image_required");
  if (imageBuffer.length > 3 * 1024 * 1024) throw new Error("image_too_large");

  const { guild } = await getMatchGuild(botKey);
  const channel = await guild.channels.fetch(channelId).catch(() => null);
  if (!channel?.isTextBased?.()) throw new Error("aim_share_channel_not_found");

  const safeName = String(displayName || "Player").replace(/[@*`]/g, "").slice(0, 64);
  const mention =
    discordUserId && /^\d{17,20}$/.test(String(discordUserId))
      ? `<@${discordUserId}>`
      : `**${safeName}**`;
  const detail = summary ? ` — ${String(summary).slice(0, 120)}` : "";
  const attachment = new AttachmentBuilder(imageBuffer, { name: filename });
  await channel.send({
    content: `${mention} shared Aim Trainer results${detail}`,
    files: [attachment]
  });
  return { channelId: channel.id, channelName: channel.name || null };
}

export function shutdownDiscordMatchBot() {
  for (const key of MATCH_BOT_KEYS) {
    resetBotClient(key);
    const rt = getBotRuntime(key);
    rt.lastBotError = null;
  }
}