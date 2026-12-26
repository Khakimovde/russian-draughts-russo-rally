// Browser client for the game server. On the user's own file hosting the server lives on
// Lovable Cloud, so calls go to its address; on Lovable itself they stay same-origin.
const CLOUD_URL = "https://project--8e70c711-19e6-4fb5-8a58-76504789044d.lovable.app";

type TelegramWebApp = { initData?: string; ready?: () => void; expand?: () => void; openTelegramLink?: (url: string) => void };

export function telegramApp(): TelegramWebApp | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
}

function baseUrl(): string {
  const custom = import.meta.env["VITE_API_URL"] as string | undefined;
  if (custom) return custom.replace(/\/+$/, "");
  const host = window.location.hostname;
  if (host === "localhost" || host.endsWith(".lovable.app") || host.endsWith(".lovableproject.com")) return "";
  return CLOUD_URL;
}

// Inside Telegram the signed launch data proves who the player is. The dev preview has none,
// so it plays as a guest that the server accepts only in development.
export function authHeader(): string | null {
  const data = telegramApp()?.initData;
  if (data) return `tma ${data}`;
  return import.meta.env.DEV ? "dev" : null;
}

export async function api<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const auth = authHeader();
  if (!auth) throw new Error("Ilovani Telegram orqali oching.");
  const response = await fetch(`${baseUrl()}/api/public/app`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: auth },
    body: JSON.stringify({ action, ...payload }),
  });
  const json = (await response.json().catch(() => null)) as { error?: string } | null;
  if (!response.ok || !json) throw new Error(json?.error ?? "Server bilan bog‘lanib bo‘lmadi. Qayta urinib ko‘ring.");
  return json as T;
}

// Opens a t.me address inside Telegram when possible, otherwise in a new tab.
export function openTelegram(url: string) {
  const app = telegramApp();
  if (app?.openTelegramLink) app.openTelegramLink(url);
  else window.open(url, "_blank", "noopener");
}
