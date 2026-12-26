import { z } from "zod";

import { supabaseAdmin as db } from "@/integrations/supabase/client.server";
import { loadSettings } from "./game-api.server";
import { displayName, tg } from "./telegram.server";
import { GIFT_FREE_LINE, fillText, resolveTexts, type BotTexts } from "./bot-texts";
import { ADMIN_USERNAME, VIP_PRICES, earningSom, giftAmount, somValue } from "./wallet";

const from = z.object({ id: z.number().int().positive(), first_name: z.string().optional(), last_name: z.string().optional(), username: z.string().optional() });
const updateSchema = z.object({
  message: z.object({
    chat: z.object({ id: z.number(), type: z.string() }),
    from: from.optional(),
    text: z.string().optional(),
    contact: z.object({ phone_number: z.string(), user_id: z.number().optional() }).optional(),
  }).optional(),
  callback_query: z.object({ id: z.string(), from, data: z.string().optional(), message: z.object({ message_id: z.number() }).optional() }).optional(),
});

const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const send = (chatId: number, text: string, markup?: Record<string, unknown>) =>
  tg("sendMessage", { chat_id: chatId, text, ...(markup ? { reply_markup: markup } : {}) });

type Markup = Record<string, unknown>;
type Settings = Awaited<ReturnType<typeof loadSettings>>;

// Replaces the tapped message when there is one, so the chat keeps a single menu.
const show = (chatId: number, messageId: number | undefined, text: string, markup: Markup) =>
  messageId ? tg("editMessageText", { chat_id: chatId, message_id: messageId, text, reply_markup: markup }).catch(() => send(chatId, text, markup)) : send(chatId, text, markup);

function menu(appUrl: string, t: BotTexts): { text: string; markup: Markup } {
  return {
    text: t.menu,
    markup: {
      inline_keyboard: [
        [{ text: t.btn_start, web_app: { url: appUrl } }],
        [{ text: t.btn_about, callback_data: "about" }, { text: t.btn_contact, url: `https://t.me/${ADMIN_USERNAME}` }],
        [{ text: t.btn_gift, callback_data: "gift" }],
      ],
    },
  };
}

function aboutText(s: Settings, t: BotTexts): string {
  const perWin = somValue(s.win_reward, s.som_per_1000_coins);
  const levels = [
    { name: "⚪ Oddiy", price: 0, plays: s.play_none, limit: s.limit_none },
    { name: "🥉 Bronza", price: VIP_PRICES.bronze, plays: s.play_bronze, limit: s.limit_bronze },
    { name: "🥈 Kumush", price: VIP_PRICES.silver, plays: s.play_silver, limit: s.limit_silver },
    { name: "🥇 Oltin", price: VIP_PRICES.gold, plays: s.play_gold, limit: s.limit_gold },
  ];
  const rows = levels.map((l) =>
    fillText(t.about_level, {
      nom: l.name,
      narx: l.price ? `${fmt(l.price)} so‘m / oy` : "bepul",
      oyin: l.plays,
      hafta: fmt(earningSom(l.plays * 7, s.win_reward, s.som_per_1000_coins)),
      oy: fmt(earningSom(l.plays * 30, s.win_reward, s.som_per_1000_coins)),
      limit: fmt(l.limit),
    }),
  );
  return fillText(t.about, {
    tanga: fmt(s.win_reward),
    som: fmt(perWin),
    min: fmt(s.min_withdraw_som),
    darajalar: rows.join("\n\n"),
    admin: `@${ADMIN_USERNAME}`,
  });
}

// Every player gets one gift amount, fixed the first time they open it.
async function giftFor(id: number): Promise<number> {
  const amount = giftAmount(crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32);
  const { error } = await db.from("tg_users").update({ gift_som: amount }).eq("telegram_id", id).is("gift_som", null);
  if (error) throw error;
  const { data, error: readError } = await db.from("tg_users").select("gift_som").eq("telegram_id", id).single();
  if (readError) throw readError;
  return data.gift_som ?? amount;
}

async function getUser(id: number) {
  const { data, error } = await db.from("tg_users").select("*").eq("telegram_id", id).maybeSingle();
  if (error) throw error;
  return data;
}

async function isSubscribed(channel: string, userId: number): Promise<boolean> {
  try {
    const member = await tg<{ status: string; is_member?: boolean }>("getChatMember", { chat_id: channel, user_id: userId });
    return ["creator", "administrator", "member"].includes(member.status) || (member.status === "restricted" && member.is_member === true);
  } catch {
    // The bot cannot read members unless it is an admin of the channel; treat as not subscribed.
    return false;
  }
}

// Sends whichever step the player still has to finish: phone, channel, then the main menu.
async function nextStep(id: number, origin: string) {
  const user = await getUser(id);
  if (!user) return;
  const settings = await loadSettings();
  const t = resolveTexts(settings.bot_texts);
  if (!user.phone) {
    await send(id, t.welcome, {
      keyboard: [[{ text: t.btn_phone, request_contact: true }]],
      resize_keyboard: true,
      one_time_keyboard: true,
    });
    return;
  }
  if (settings.channel) {
    const subscribed = await isSubscribed(settings.channel, id);
    if (subscribed !== user.subscribed) await db.from("tg_users").update({ subscribed }).eq("telegram_id", id);
    if (!subscribed) {
      await send(id, fillText(t.subscribe, { kanal: settings.channel }), {
        inline_keyboard: [
          [{ text: t.btn_subscribe, url: `https://t.me/${settings.channel.slice(1)}` }],
          [{ text: t.btn_check, callback_data: "check" }],
        ],
      });
      return;
    }
  }
  const { data: referrer } = await db.rpc("tg_referral_pay", { _id: id });
  if (referrer) {
    await send(referrer, fillText(t.referral_joined, { ism: displayName(user), tanga: fmt(settings.referral_bonus) })).catch(() => undefined);
  }
  const appUrl = settings.webapp_url || origin;
  const main = menu(appUrl, t);
  await send(id, main.text, main.markup);
}

export async function handleUpdate(raw: unknown, origin: string) {
  const parsed = updateSchema.safeParse(raw);
  if (!parsed.success) return;
  const { message, callback_query: callback } = parsed.data;

  if (callback) {
    const id = callback.from.id;
    await tg("answerCallbackQuery", { callback_query_id: callback.id }).catch(() => undefined);
    const user = await getUser(id);
    if (!user) return;
    const settings = await loadSettings();
    const registered = !!user.phone && (user.subscribed || !settings.channel);
    const messageId = callback.message?.message_id;
    const t = resolveTexts(settings.bot_texts);
    const back = { text: t.btn_back, callback_data: "menu" };
    if (callback.data === "about" && registered) {
      await show(id, messageId, aboutText(settings, t), { inline_keyboard: [[back]] });
    } else if (callback.data === "gift" && registered) {
      await show(id, messageId, t.gift_intro, {
        inline_keyboard: [[{ text: t.btn_gift_open, callback_data: "gift_open" }], [back]],
      });
    } else if (callback.data === "gift_open" && registered) {
      const amount = await giftFor(id);
      await show(id, messageId, `${fillText(t.gift_result, { summa: fmt(amount), admin: `@${ADMIN_USERNAME}`, id })}\n\n${GIFT_FREE_LINE}`, {
        inline_keyboard: [[{ text: t.btn_gift_admin, url: `https://t.me/${ADMIN_USERNAME}` }], [back]],
      });
    } else if (callback.data === "menu" && registered) {
      const main = menu(settings.webapp_url || origin, t);
      await show(id, messageId, main.text, main.markup);
    } else {
      await nextStep(id, origin);
    }
    return;
  }

  if (!message?.from || message.chat.type !== "private") return;
  const id = message.from.id;
  const profile = { first_name: message.from.first_name ?? "", last_name: message.from.last_name ?? "", username: message.from.username ?? null };
  const existing = await getUser(id);
  if (!existing) {
    const settings = await loadSettings();
    // A referral counts only for a brand-new player who arrived through another player's link.
    let referredBy: number | null = null;
    const match = /^\/start ref_(\d{1,15})$/.exec(message.text ?? "");
    const refId = match?.[1] ? Number(match[1]) : null;
    if (refId && refId !== id && (await getUser(refId))) referredBy = refId;
    const { error } = await db.from("tg_users").upsert(
      { telegram_id: id, ...profile, coins: settings.start_coins, referred_by: referredBy },
      { onConflict: "telegram_id", ignoreDuplicates: true },
    );
    if (error) throw error;
  } else {
    await db.from("tg_users").update(profile).eq("telegram_id", id);
  }

  if (message.contact) {
    const t = resolveTexts((await loadSettings()).bot_texts);
    if (message.contact.user_id !== id) {
      await send(id, t.phone_foreign);
      return;
    }
    const phone = message.contact.phone_number.startsWith("+") ? message.contact.phone_number : `+${message.contact.phone_number}`;
    const { error } = await db.from("tg_users").update({ phone }).eq("telegram_id", id);
    if (error) throw error;
    await send(id, t.phone_ok, { remove_keyboard: true });
  }
  await nextStep(id, origin);
}
