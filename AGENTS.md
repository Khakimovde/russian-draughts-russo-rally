<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game architecture
- Keep the pure checkers engine in src/lib/checkers.ts, separate from rendering, so legal moves and computer play share the same rules.
- Players are identified by Telegram ID (tg_users); no Supabase Auth. The browser never touches the database: every read and write goes through POST /api/public/app, which verifies Telegram's Ed25519 signature on the Mini App launch data. Why: Telegram is the only identity and the frontend may be hosted elsewhere.
- Money rules (balance, weekly limits, spin, withdrawals) are enforced in Postgres functions (tg_*), mirrored by pure helpers in src/lib/wallet.ts for the UI. Why: checks must be atomic.
- The bot talks to Telegram only through the Lovable Telegram connector gateway (src/lib/telegram.server.ts); its webhook is /api/public/telegram/webhook.
- React + TypeScript only; `npm run build` must produce a `dist` folder the user uploads to plain file hosting, with the API staying on Lovable Cloud.
