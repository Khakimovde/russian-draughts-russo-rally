import { createFileRoute } from "@tanstack/react-router";

// Telegram calls this for every bot update; the secret header proves the caller is Telegram.
export const Route = createFileRoute("/api/public/telegram/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { webhookSecret } = await import("@/lib/telegram.server");
        const expected = await webhookSecret();
        const actual = request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? "";
        let diff = expected.length ^ actual.length;
        for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ (actual.charCodeAt(i) || 0);
        if (diff !== 0) return new Response("Unauthorized", { status: 401 });
        const update: unknown = await request.json().catch(() => null);
        const { handleUpdate } = await import("@/lib/bot.server");
        try {
          await handleUpdate(update, new URL(request.url).origin);
        } catch (error) {
          // Answer 200 anyway: Telegram would otherwise resend the same update for hours.
          console.error("Bot update failed", error);
        }
        return Response.json({ ok: true });
      },
    },
  },
});
