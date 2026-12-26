import { z } from "zod";

import { supabaseAdmin as db } from "@/integrations/supabase/client.server";
import { loadSettings } from "./game-api.server";
import { displayName, tg } from "./telegram.server";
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

function menu(appUrl: string): { text: string; markup: Markup } {
  return {
    text: "🏠 Asosiy menyu\n\nO‘ynang, tanga yig‘ing va pulni kartangizga yeching!",
    markup: {
      inline_keyboard: [
        [{ text: "❄️ Boshlash", web_app: { url: appUrl } }],
        [{ text: "📖 O‘yin haqida", callback_data: "about" }, { text: "☃️ Aloqa", url: `https://t.me/${ADMIN_USERNAME}` }],
        [{ text: "🎁 Yangi yil sovg‘asi", callback_data: "gift" }],
      ],
    },
  };
}

function aboutText(s: Settings): string {
  const perWin = somValue(s.win_reward, s.som_per_1000_coins);
  const levels = [
    { name: "⚪ Oddiy", price: 0, plays: s.play_none, limit: s.limit_none },
    { name: "🥉 Bronza", price: VIP_PRICES.bronze, plays: s.play_bronze, limit: s.limit_bronze },
    { name: "🥈 Kumush", price: VIP_PRICES.silver, plays: s.play_silver, limit: s.limit_silver },
    { name: "🥇 Oltin", price: VIP_PRICES.gold, plays: s.play_gold, limit: s.limit_gold },
  ];
  const rows = levels.map((l) =>
    [
      `${l.name} — ${l.price ? `${fmt(l.price)} so‘m / oy` : "bepul"}`,
      `🎮 Kuniga ${l.plays} ta o‘yin`,
      `💰 Daromad: haftasiga ${fmt(earningSom(l.plays * 7, s.win_reward, s.som_per_1000_coins))} so‘mgacha, oyiga ${fmt(earningSom(l.plays * 30, s.win_reward, s.som_per_1000_coins))} so‘mgacha`,
      `💸 Yechish: haftasiga ${fmt(l.limit)} so‘mgacha`,
    ].join("\n"),
  );
  return [
    "📖 Checkers Gold haqida",
    `Shashkada kompyuterni yuting va tanga oling. Har g‘alaba: ${fmt(s.win_reward)} tanga ≈ ${fmt(perWin)} so‘m.`,
    `Pul yechish: tangalar so‘mga almashtirilib kartangizga o‘tkaziladi. So‘rov 1 daqiqadan 24 soatgacha ko‘rib chiqiladi. Eng kam summa: ${fmt(s.min_withdraw_som)} so‘m.`,
    ...rows,
    `VIP daraja olingan kundan boshlab 1 oy amal qiladi. Olish uchun: @${ADMIN_USERNAME}`,
  ].join("\n\n");
}

const back = { text: "⬅️ Orqaga", callback_data: "menu" };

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
  if (!user.phone) {
    await send(id, "Assalomu alaykum! Checkers Gold o‘yiniga xush kelibsiz.\n\nDavom etish uchun telefon raqamingizni tasdiqlang 👇", {
      keyboard: [[{ text: "📱 Telefon raqamni tasdiqlash", request_contact: true }]],
      resize_keyboard: true,
      one_time_keyboard: true,
    });
    return;
  }
  const settings = await loadSettings();
  if (settings.channel) {
    const subscribed = await isSubscribed(settings.channel, id);
    if (subscribed !== user.subscribed) await db.from("tg_users").update({ subscribed }).eq("telegram_id", id);
    if (!subscribed) {
      await send(id, `O‘yinni boshlash uchun ${settings.channel} kanaliga obuna bo‘ling, so‘ng «Obunani tekshirish» tugmasini bosing.`, {
        inline_keyboard: [
          [{ text: "📢 Kanalga obuna bo‘lish", url: `https://t.me/${settings.channel.slice(1)}` }],
          [{ text: "✅ Obunani tekshirish", callback_data: "check" }],
        ],
      });
      return;
    }
  }
  const { data: referrer } = await db.rpc("tg_referral_pay", { _id: id });
  if (referrer) {
    await send(referrer, `🎉 Do‘stingiz ${displayName(user)} o‘yinga qo‘shildi! Sizga ${fmt(settings.referral_bonus)} tanga berildi.`).catch(() => undefined);
  }
  const appUrl = settings.webapp_url || origin;
  const main = menu(appUrl);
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
    if (callback.data === "about" && registered) {
      await show(id, messageId, aboutText(settings), { inline_keyboard: [[back]] });
    } else if (callback.data === "gift" && registered) {
      await show(id, messageId, "🎄 Yangi yil muborak!\n\nKirib kelayotgan yangi yil bilan sizni chin dildan tabriklaymiz. Checkers Gold jamoasi har bir o‘yinchiga bir martalik bayram sovg‘asi tayyorladi.\n\nSovg‘angizni bilish uchun tugmani bosing 👇", {
        inline_keyboard: [[{ text: "🎁 Sovg‘ani bilish", callback_data: "gift_open" }], [back]],
      });
    } else if (callback.data === "gift_open" && registered) {
      const amount = await giftFor(id);
      await show(id, messageId, `🎁 Sizning Yangi yil sovg‘angiz: ${fmt(amount)} so‘m!\n\nSovg‘a mutlaqo bepul — hech qanday to‘lov yoki komissiya so‘ralmaydi.\n\nOlish uchun adminga yozing: @${ADMIN_USERNAME}\nUnga ID raqamingizni yuboring: ${id}\n\nPul 24 soat ichida kartangizga tushadi.`, {
        inline_keyboard: [[{ text: "☃️ Adminga yozish", url: `https://t.me/${ADMIN_USERNAME}` }], [back]],
      });
    } else if (callback.data === "menu" && registered) {
      const main = menu(settings.webapp_url || origin);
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
    if (message.contact.user_id !== id) {
      await send(id, "Iltimos, faqat o‘z telefon raqamingizni pastdagi tugma orqali yuboring.");
      return;
    }
    const phone = message.contact.phone_number.startsWith("+") ? message.contact.phone_number : `+${message.contact.phone_number}`;
    const { error } = await db.from("tg_users").update({ phone }).eq("telegram_id", id);
    if (error) throw error;
    await send(id, "✅ Telefon raqamingiz tasdiqlandi.", { remove_keyboard: true });
  }
  await nextStep(id, origin);
}
