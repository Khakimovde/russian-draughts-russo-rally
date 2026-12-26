import { z } from "zod";

import { supabaseAdmin as db } from "@/integrations/supabase/client.server";
import { changedTexts, fillText, resolveTexts } from "./bot-texts";
import type { AdminSettings, AdminUser, Info, Leader, Player, Withdrawal } from "./game-types";
import { displayName, getBotId, tg, verifyInitData, type TgUser } from "./telegram.server";
import { activeVip, dateText, problemText, tashkentDay, vipExpiry } from "./wallet";

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const vip = z.enum(["none", "bronze", "silver", "gold"]);
const count = z.number().int().min(0).max(1_000_000_000);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("me") }),
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("result"), won: z.boolean() }),
  z.object({ action: z.literal("difficulty"), difficulty: z.enum(["easy", "medium", "hard"]) }),
  z.object({ action: z.literal("spin") }),
  z.object({ action: z.literal("withdraw"), coins: z.number().int().positive().max(1_000_000_000), card: z.string().trim().regex(/^[0-9 ]{16,23}$/) }),
  z.object({ action: z.literal("withdrawals") }),
  z.object({ action: z.literal("leaderboard") }),
  z.object({ action: z.literal("admin_overview") }),
  z.object({
    action: z.literal("admin_settings"),
    settings: z.object({
      som_per_1000_coins: count, win_reward: count, referral_bonus: count, start_coins: count, min_withdraw_som: count,
      limit_none: count, limit_bronze: count, limit_silver: count, limit_gold: count,
      play_none: count, play_bronze: count, play_silver: count, play_gold: count,
      channel: z.string().trim().regex(/^(@[A-Za-z0-9_]{4,64})?$/),
      webapp_url: z.string().trim().max(300).regex(/^(https:\/\/\S+)?$/),
    }),
  }),
  z.object({ action: z.literal("admin_texts"), texts: z.record(z.string().max(40), z.string().max(4000)) }),
  z.object({ action: z.literal("admin_process"), id: z.string().uuid(), approve: z.boolean() }),
  z.object({ action: z.literal("admin_users"), q: z.string().trim().max(64) }),
  z.object({ action: z.literal("admin_user_set"), telegram_id: z.number().int().positive(), vip: vip.optional(), coins_delta: z.number().int().min(-1_000_000_000).max(1_000_000_000).optional() }),
]);

type Row = NonNullable<Awaited<ReturnType<typeof loadRow>>>;

async function loadRow(id: number) {
  const { data, error } = await db.from("tg_users").select("*").eq("telegram_id", id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function loadSettings() {
  const { data, error } = await db.from("app_settings").select("*").eq("id", 1).single();
  if (error) throw error;
  return data;
}

async function resolveUser(auth: string | null): Promise<{ user: TgUser; guest: boolean }> {
  // The dev preview runs outside Telegram: it gets one fixed guest player with no admin rights.
  if (auth === "dev" && import.meta.env.DEV) return { user: { id: 1, first_name: "Mehmon" }, guest: true };
  if (auth?.startsWith("tma ")) {
    const user = await verifyInitData(auth.slice(4), await getBotId());
    if (user) return { user, guest: false };
  }
  throw new ApiError(401, "Telegram orqali kirish tasdiqlanmadi. Ilovani botdan qayta oching.");
}

async function ensurePlayer(user: TgUser, guest: boolean): Promise<Row> {
  const profile = {
    first_name: user.first_name ?? "",
    last_name: user.last_name ?? "",
    username: user.username ?? null,
    ...(user.photo_url ? { photo_url: user.photo_url } : {}),
  };
  let row = await loadRow(user.id);
  if (!row) {
    const settings = await loadSettings();
    const { error } = await db.from("tg_users").upsert(
      { telegram_id: user.id, ...profile, coins: settings.start_coins, ...(guest ? { phone: "demo", subscribed: true } : {}) },
      { onConflict: "telegram_id", ignoreDuplicates: true },
    );
    if (error) throw error;
    row = await loadRow(user.id);
  } else if (row.first_name !== profile.first_name || row.last_name !== profile.last_name || row.username !== profile.username || (user.photo_url && row.photo_url !== user.photo_url)) {
    const { error } = await db.from("tg_users").update(profile).eq("telegram_id", user.id);
    if (error) throw error;
    row = { ...row, ...profile };
  }
  if (!row) throw new ApiError(500, "O‘yinchi yaratilmadi.");
  // A paid level ends by itself one month after it was given.
  if (row.vip !== "none" && activeVip(row.vip, row.vip_until, Date.now()) === "none") {
    const { error } = await db.from("tg_users").update({ vip: "none", vip_until: null }).eq("telegram_id", user.id);
    if (error) throw error;
    row = { ...row, vip: "none", vip_until: null };
  }
  return row;
}

async function isAdmin(id: number): Promise<boolean> {
  const { data, error } = await db.from("tg_admins").select("telegram_id").eq("telegram_id", id).maybeSingle();
  if (error) throw error;
  return !!data;
}

function toPlayer(row: Row): Player {
  return { telegram_id: row.telegram_id, name: displayName(row), username: row.username, photo_url: row.photo_url, coins: row.coins, wins: row.wins, games: row.games, difficulty: row.difficulty, last_spin: row.last_spin, vip: row.vip, vip_until: row.vip_until };
}

async function me(row: Row): Promise<{ player: Player; info: Info }> {
  const [settings, used, refs, admin] = await Promise.all([
    loadSettings(),
    db.rpc("tg_week_used", { _id: row.telegram_id }),
    db.from("tg_users").select("telegram_id", { count: "exact", head: true }).eq("referred_by", row.telegram_id).eq("referral_paid", true),
    isAdmin(row.telegram_id),
  ]);
  if (used.error) throw used.error;
  return {
    player: toPlayer(row),
    info: {
      som_per_1000_coins: settings.som_per_1000_coins,
      win_reward: settings.win_reward,
      referral_bonus: settings.referral_bonus,
      min_withdraw_som: settings.min_withdraw_som,
      limits: { none: settings.limit_none, bronze: settings.limit_bronze, silver: settings.limit_silver, gold: settings.limit_gold },
      week_used: used.data ?? 0,
      play_limits: { none: settings.play_none, bronze: settings.play_bronze, silver: settings.play_silver, gold: settings.play_gold },
      plays_today: row.plays_day === tashkentDay(Date.now()) ? row.plays_count : 0,
      referrals: refs.count ?? 0,
      is_admin: admin,
      registered: !!row.phone && (row.subscribed || !settings.channel),
    },
  };
}

function ruleError(error: { message: string }): never {
  const text = problemText[error.message];
  if (text) throw new ApiError(400, text);
  throw error;
}

async function notify(chatId: number, text: string) {
  try {
    await tg("sendMessage", { chat_id: chatId, text });
  } catch (error) {
    console.error("Bot notification failed", error);
  }
}

async function withNames(rows: Omit<Withdrawal, "name">[]): Promise<Withdrawal[]> {
  const ids = [...new Set(rows.map((r) => r.telegram_id))];
  if (!ids.length) return [];
  const { data, error } = await db.from("tg_users").select("telegram_id,first_name,last_name,username").in("telegram_id", ids);
  if (error) throw error;
  const names = new Map(data.map((u) => [u.telegram_id, displayName(u)]));
  return rows.map((r) => ({ ...r, name: names.get(r.telegram_id) ?? "" }));
}

const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

async function run(auth: string | null, body: unknown): Promise<unknown> {
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError(400, "So‘rov noto‘g‘ri to‘ldirilgan.");
  const input = parsed.data;
  const { user, guest } = await resolveUser(auth);
  const row = await ensurePlayer(user, guest);
  const id = row.telegram_id;
  if (input.action === "me") return me(row);

  if (input.action.startsWith("admin_")) {
    if (guest || !(await isAdmin(id))) throw new ApiError(403, "Bu bo‘lim faqat admin uchun.");
  } else if (!row.phone) {
    throw new ApiError(403, "Avval botda ro‘yxatdan o‘ting.");
  }

  switch (input.action) {
    case "start": {
      const { data, error } = await db.rpc("tg_game_start", { _id: id });
      if (error) ruleError(error);
      return { used: data ?? 0 };
    }
    case "result": {
      const { data, error } = await db.rpc("tg_game_result", { _id: id, _won: input.won });
      if (error) ruleError(error);
      return { reward: data ?? 0 };
    }
    case "difficulty": {
      const { error } = await db.from("tg_users").update({ difficulty: input.difficulty }).eq("telegram_id", id);
      if (error) throw error;
      return { ok: true };
    }
    case "spin": {
      const { data, error } = await db.rpc("tg_spin", { _id: id });
      if (error) ruleError(error);
      return { reward: data ?? 0 };
    }
    case "withdraw": {
      const card = input.card.replace(/\s+/g, "");
      const { data, error } = await db.rpc("tg_withdraw", { _id: id, _coins: input.coins, _card: card });
      if (error) ruleError(error);
      const { data: created } = await db.from("withdrawals").select("som").eq("id", data ?? "").maybeSingle();
      const { data: admins } = await db.from("tg_admins").select("telegram_id");
      for (const admin of admins ?? []) await notify(admin.telegram_id, `💸 Yangi pul yechish so‘rovi\n${displayName(row)} (ID ${id})\n${fmt(created?.som ?? 0)} so‘m · karta ${card}`);
      return { ok: true };
    }
    case "withdrawals": {
      const { data, error } = await db.from("withdrawals").select("id,telegram_id,coins,som,card,status,created_at").eq("telegram_id", id).order("created_at", { ascending: false }).limit(10);
      if (error) throw error;
      return { items: data };
    }
    case "leaderboard": {
      const { data, error } = await db.from("tg_users").select("telegram_id,first_name,last_name,username,photo_url,coins").not("phone", "is", null).order("coins", { ascending: false }).order("telegram_id").limit(10);
      if (error) throw error;
      const items: Leader[] = data.map((u) => ({ telegram_id: u.telegram_id, name: displayName(u), photo_url: u.photo_url, coins: u.coins }));
      return { items };
    }
    case "admin_overview": {
      const [settings, users, pending] = await Promise.all([
        loadSettings(),
        db.from("tg_users").select("telegram_id", { count: "exact", head: true }),
        db.from("withdrawals").select("id,telegram_id,coins,som,card,status,created_at").eq("status", "pending").order("created_at").limit(50),
      ]);
      if (pending.error) throw pending.error;
      const { id: _id, bot_texts: saved, ...rest } = settings;
      const view: AdminSettings = rest;
      return { settings: view, texts: resolveTexts(saved), users: users.count ?? 0, pending: await withNames(pending.data) };
    }
    case "admin_settings": {
      const { error } = await db.from("app_settings").update(input.settings).eq("id", 1);
      if (error) throw error;
      // Keep the bot's own "open app" button pointing at the same address as the menu button.
      if (input.settings.webapp_url) {
        await tg("setChatMenuButton", { menu_button: { type: "web_app", text: "O‘yin", web_app: { url: input.settings.webapp_url } } }).catch(() => undefined);
      }
      return { ok: true };
    }
    case "admin_texts": {
      const { error } = await db.from("app_settings").update({ bot_texts: changedTexts(input.texts) }).eq("id", 1);
      if (error) throw error;
      return { ok: true };
    }
    case "admin_process": {
      const { error } = await db.rpc("tg_withdraw_process", { _wid: input.id, _approve: input.approve });
      if (error) ruleError(error);
      const { data: w } = await db.from("withdrawals").select("telegram_id,som").eq("id", input.id).maybeSingle();
      if (w) {
        const t = resolveTexts((await loadSettings()).bot_texts);
        await notify(w.telegram_id, fillText(input.approve ? t.withdraw_ok : t.withdraw_no, { summa: fmt(w.som) }));
      }
      return { ok: true };
    }
    case "admin_users": {
      let query = db.from("tg_users").select("telegram_id,first_name,last_name,username,phone,coins,vip,vip_until,gift_som,wins,games").order("created_at", { ascending: false }).limit(20);
      const q = input.q.replace(/[^\p{L}\p{N}_ ]/gu, "");
      if (/^\d+$/.test(q)) query = query.eq("telegram_id", Number(q));
      else if (q) query = query.or(`username.ilike.%${q}%,first_name.ilike.%${q}%`);
      const { data, error } = await query;
      if (error) throw error;
      const items: AdminUser[] = data.map((u) => ({ telegram_id: u.telegram_id, name: displayName(u), username: u.username, phone: u.phone, coins: u.coins, vip: u.vip, vip_until: u.vip_until, gift_som: u.gift_som, wins: u.wins, games: u.games }));
      return { items };
    }
    case "admin_user_set": {
      const target = await loadRow(input.telegram_id);
      if (!target) throw new ApiError(404, "O‘yinchi topilmadi.");
      const until = input.vip && input.vip !== "none" ? new Date(vipExpiry(Date.now())).toISOString() : null;
      const { error } = await db.from("tg_users").update({
        ...(input.vip ? { vip: input.vip, vip_until: until } : {}),
        ...(input.coins_delta ? { coins: Math.max(0, target.coins + input.coins_delta) } : {}),
      }).eq("telegram_id", input.telegram_id);
      if (error) throw error;
      if (until) {
        const t = resolveTexts((await loadSettings()).bot_texts);
        const level = ({ bronze: "Bronza", silver: "Kumush", gold: "Oltin" } as Record<string, string>)[input.vip ?? ""] ?? "VIP";
        await notify(input.telegram_id, fillText(t.vip_given, { daraja: level, sana: dateText(until) }));
      }
      return { ok: true };
    }
  }
}

export async function handleApp(auth: string | null, body: unknown): Promise<{ status: number; json: unknown }> {
  try {
    return { status: 200, json: await run(auth, body) };
  } catch (error) {
    if (error instanceof ApiError) return { status: error.status, json: { error: error.message } };
    console.error("Game API failed", error);
    return { status: 500, json: { error: "Serverda xatolik yuz berdi. Qayta urinib ko‘ring." } };
  }
}
