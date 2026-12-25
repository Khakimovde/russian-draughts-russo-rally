import { createFileRoute } from "@tanstack/react-router";

// The game's own API. It lives under /api/public so the Mini App can call it from the user's
// own hosting; every action verifies Telegram's signature on the caller's launch data.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
};

export const Route = createFileRoute("/api/public/app")({
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: cors }),
      POST: async ({ request }) => {
        const { handleApp } = await import("@/lib/game-api.server");
        const body: unknown = await request.json().catch(() => null);
        const result = await handleApp(request.headers.get("authorization"), body);
        return Response.json(result.json, { status: result.status, headers: cors });
      },
    },
  },
});
