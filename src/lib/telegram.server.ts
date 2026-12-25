// Telegram Bot API through the Lovable connector gateway, plus Mini App launch-data checks.
const GATEWAY_URL = "https://connector-gateway.lovable.dev/telegram";
// Telegram's published Ed25519 key for third-party validation of Mini App launch data.
const TELEGRAM_PUBLIC_KEY = "e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d";
const MAX_AGE_MS = 48 * 3600 * 1000;

export type TgUser = { id: number; first_name?: string; last_name?: string; username?: string; photo_url?: string };

export async function tg<T = unknown>(method: string, body: Record<string, unknown> = {}): Promise<T> {
  const lovableKey = process.env["LOVABLE_API_KEY"];
  const telegramKey = process.env["TELEGRAM_API_KEY"];
  if (!lovableKey) throw new Error("LOVABLE_API_KEY is not configured");
  if (!telegramKey) throw new Error("TELEGRAM_API_KEY is not configured");
  const response = await fetch(`${GATEWAY_URL}/${method}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": telegramKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  let json: { ok?: boolean; result?: T } | null = null;
  try {
    json = JSON.parse(text) as { ok?: boolean; result?: T };
  } catch {
    json = null;
  }
  if (!response.ok || !json?.ok) {
    console.error(`Telegram ${method} failed [${response.status}]: ${text}`);
    throw new Error(`Telegram ${method} failed [${response.status}]: ${text}`);
  }
  return json.result as T;
}

let cachedBotId: string | undefined;
export async function getBotId(): Promise<string> {
  if (!cachedBotId) cachedBotId = String((await tg<{ id: number }>("getMe")).id);
  return cachedBotId;
}

function hexBytes(hex: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function base64UrlBytes(value: string): Uint8Array<ArrayBuffer> {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function initDataCheckString(initData: string, botId: string): string {
  const pairs = [...new URLSearchParams(initData).entries()]
    .filter(([key]) => key !== "hash" && key !== "signature")
    .map(([key, value]) => `${key}=${value}`)
    .sort();
  return `${botId}:WebAppData\n${pairs.join("\n")}`;
}

// Returns the Telegram user only when Telegram's signature over the launch data is valid and fresh.
export async function verifyInitData(
  initData: string,
  botId: string,
  publicKeyHex: string = TELEGRAM_PUBLIC_KEY,
  now: number = Date.now(),
): Promise<TgUser | null> {
  try {
    const params = new URLSearchParams(initData);
    const signature = params.get("signature");
    const authDate = Number(params.get("auth_date"));
    const userJson = params.get("user");
    if (!signature || !userJson || !Number.isFinite(authDate)) return null;
    if (now - authDate * 1000 > MAX_AGE_MS) return null;
    const key = await crypto.subtle.importKey("raw", hexBytes(publicKeyHex), { name: "Ed25519" }, false, ["verify"]);
    const ok = await crypto.subtle.verify(
      { name: "Ed25519" },
      key,
      base64UrlBytes(signature),
      new TextEncoder().encode(initDataCheckString(initData, botId)),
    );
    if (!ok) return null;
    const user = JSON.parse(userJson) as TgUser;
    return typeof user.id === "number" && Number.isSafeInteger(user.id) ? user : null;
  } catch {
    return null;
  }
}

export async function webhookSecret(): Promise<string> {
  const telegramKey = process.env["TELEGRAM_API_KEY"];
  if (!telegramKey) throw new Error("TELEGRAM_API_KEY is not configured");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`telegram-webhook:${telegramKey}`));
  let bin = "";
  for (const byte of new Uint8Array(digest)) bin += String.fromCharCode(byte);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function displayName(u: { first_name?: string | null; last_name?: string | null; username?: string | null }): string {
  return [u.first_name, u.last_name].filter(Boolean).join(" ").trim() || u.username || "O‘yinchi";
}
