import { z } from "zod";

import { supabaseAdmin as db } from "@/integrations/supabase/client.server";
import { loadSettings } from "./game-api.server";
import { displayName, tg } from "./telegram.server";
import { BOT_USERNAME, somValue } from "./wallet";

const from = z.object({ id: z.number().int().positive(), first_name: z.string().optional(), last_name: z.string().optional(), username: z.string().optional() });
const updateSchema = z.object({
  message: z.object({
    chat: z.object({ id: z.number(), type: z.string() }),
    from: from.optional(),
    text: z.string().optional(),
    contact: z.object({ phone_number: z.string(), user_id: z.number().optional() }).optional(),
  }).optional(),
  callback_query: z.object({ id: z.string(), from, data: z.string().optional() }).optional(),
});

const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const send = (chatId: number, text: string, markup?: Record<string, unknown>) =>
  tg("sendMessage", { chat_id: chatId, text, ...(markup ? { reply_markup: markup } : {}) });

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
  await send(id, "🏠 Asosiy menyu\n\nO‘ynang, tanga yig‘ing va do‘stlaringizni taklif qiling!", {
    inline_keyboard: [
      [{ text: "🎮 O‘yinni ochish", web_app: { url: appUrl } }],
      [{ text: "👥 Do‘stlarni taklif qilish", callback_data: "ref" }, { text: "💰 Balansim", callback_data: "bal" }],
    ],
  });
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
    if (callback.data === "ref" && user.phone) {
      const settings = await loadSettings();
      await send(id, `👥 Taklif havolangiz:\nhttps://t.me/${BOT_USERNAME}?start=ref_${id}\n\nHar bir ro‘yxatdan o‘tgan do‘stingiz uchun ${fmt(settings.referral_bonus)} tanga olasiz.`);
    } else if (callback.data === "bal" && user.phone) {
      const settings = await loadSettings();
      await send(id, `💰 Balansingiz: ${fmt(user.coins)} tanga\n≈ ${fmt(somValue(user.coins, settings.som_per_1000_coins))} so‘m`);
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
