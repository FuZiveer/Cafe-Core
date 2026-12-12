function read(name) {
  return String(process.env[name] ?? "").trim();
}

export function discordOAuthClientId() {
  return read("DISCORD_CAFECORE_CLIENT_ID") || read("DISCORD_CLIENT_ID");
}

export function discordClientSecret() {
  return read("DISCORD_CAFECORE_CLIENT_SECRET") || read("DISCORD_CLIENT_SECRET");
}

export function discordBotToken() {
  return read("DISCORD_BOT_TOKEN");
}

export function discordBotTokenForKey(botKey = "default") {
  if (botKey === "cafecore") {
    return read("DISCORD_CAFECORE_BOT_TOKEN") || read("DISCORD_BOT_TOKEN_2");
  }
  return discordBotToken();
}

export function sessionSecret() {
  return read("SESSION_SECRET");
}

export function upstashRedisRestUrl() {
  return read("UPSTASH_REDIS_REST_URL");
}

export function upstashRedisRestToken() {
  return read("UPSTASH_REDIS_REST_TOKEN");
}

export function statsCcApiKey() {
  return read("STATS_CC_API_KEY");
}

export function matchVoiceApiSecret() {
  return read("MATCH_VOICE_API_SECRET");
}