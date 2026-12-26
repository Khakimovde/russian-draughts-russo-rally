// Every text the bot sends, with its default wording. The admin panel stores only the texts that were changed.
type Def = { label: string; value: string; button?: true; vars?: string };

export const BOT_TEXTS = {
  welcome: { label: "Salomlashuv (telefon so‘rash)", value: "Assalomu alaykum! Checkers Gold o‘yiniga xush kelibsiz.\n\nDavom etish uchun telefon raqamingizni tasdiqlang 👇" },
  btn_phone: { label: "Tugma: telefonni tasdiqlash", value: "📱 Telefon raqamni tasdiqlash", button: true },
  phone_foreign: { label: "Boshqa odamning raqami yuborilganda", value: "Iltimos, faqat o‘z telefon raqamingizni pastdagi tugma orqali yuboring." },
  phone_ok: { label: "Telefon tasdiqlandi", value: "✅ Telefon raqamingiz tasdiqlandi." },
  subscribe: { label: "Kanalga obuna so‘rash", value: "O‘yinni boshlash uchun {kanal} kanaliga obuna bo‘ling, so‘ng «Obunani tekshirish» tugmasini bosing.", vars: "{kanal}" },
  btn_subscribe: { label: "Tugma: kanalga obuna", value: "📢 Kanalga obuna bo‘lish", button: true },
  btn_check: { label: "Tugma: obunani tekshirish", value: "✅ Obunani tekshirish", button: true },
  menu: { label: "Asosiy menyu matni", value: "🏠 Asosiy menyu\n\nO‘ynang, tanga yig‘ing va pulni kartangizga yeching!" },
  btn_start: { label: "Tugma: o‘yinni ochish", value: "❄️ Boshlash", button: true },
  btn_about: { label: "Tugma: o‘yin haqida", value: "📖 O‘yin haqida", button: true },
  btn_contact: { label: "Tugma: aloqa", value: "☃️ Aloqa", button: true },
  btn_gift: { label: "Tugma: sovg‘a", value: "🎁 Yangi yil sovg‘asi", button: true },
  btn_back: { label: "Tugma: orqaga", value: "⬅️ Orqaga", button: true },
  about: {
    label: "O‘yin haqida matni",
    value: "📖 Checkers Gold haqida\n\nShashkada kompyuterni yuting va tanga oling. Har g‘alaba: {tanga} tanga ≈ {som} so‘m.\n\nPul yechish: tangalar so‘mga almashtirilib kartangizga o‘tkaziladi. So‘rov 1 daqiqadan 24 soatgacha ko‘rib chiqiladi. Eng kam summa: {min} so‘m.\n\n{darajalar}\n\nVIP daraja olingan kundan boshlab 1 oy amal qiladi. Olish uchun: {admin}",
    vars: "{tanga} {som} {min} {darajalar} {admin}",
  },
  about_level: {
    label: "O‘yin haqida: bitta daraja qatori",
    value: "{nom} — {narx}\n🎮 Kuniga {oyin} ta o‘yin\n💰 Daromad: haftasiga {hafta} so‘mgacha, oyiga {oy} so‘mgacha\n💸 Yechish: haftasiga {limit} so‘mgacha",
    vars: "{nom} {narx} {oyin} {hafta} {oy} {limit}",
  },
  gift_intro: { label: "Sovg‘a: tabrik matni", value: "🎄 Yangi yil muborak!\n\nKirib kelayotgan yangi yil bilan sizni chin dildan tabriklaymiz. Checkers Gold jamoasi har bir o‘yinchiga bir martalik bayram sovg‘asi tayyorladi.\n\nSovg‘angizni bilish uchun tugmani bosing 👇" },
  btn_gift_open: { label: "Tugma: sovg‘ani bilish", value: "🎁 Sovg‘ani bilish", button: true },
  gift_result: { label: "Sovg‘a: summa chiqqanda", value: "🎁 Sizning Yangi yil sovg‘angiz: {summa} so‘m!\n\nOlish uchun adminga yozing: {admin}\nUnga ID raqamingizni yuboring: {id}\n\nPul 24 soat ichida kartangizga tushadi.", vars: "{summa} {admin} {id}" },
  btn_gift_admin: { label: "Tugma: adminga yozish", value: "☃️ Adminga yozish", button: true },
  referral_joined: { label: "Do‘st qo‘shilganda taklif qilganga", value: "🎉 Do‘stingiz {ism} o‘yinga qo‘shildi! Sizga {tanga} tanga berildi.", vars: "{ism} {tanga}" },
  withdraw_ok: { label: "Pul yechish tasdiqlanganda", value: "✅ {summa} so‘m yechish so‘rovingiz tasdiqlandi.", vars: "{summa}" },
  withdraw_no: { label: "Pul yechish rad etilganda", value: "❌ {summa} so‘m yechish so‘rovingiz rad etildi. Tangalar balansingizga qaytarildi.", vars: "{summa}" },
  vip_given: { label: "Daraja berilganda", value: "👑 Sizga {daraja} darajasi yoqildi. U {sana} gacha amal qiladi.", vars: "{daraja} {sana}" },
} satisfies Record<string, Def>;

export type BotTextKey = keyof typeof BOT_TEXTS;
export type BotTexts = Record<BotTextKey, string>;
export const BOT_TEXT_KEYS = Object.keys(BOT_TEXTS) as BotTextKey[];
export const botTextDef = (key: BotTextKey): Def => BOT_TEXTS[key];

// Telegram refuses longer texts: 64 characters on a button, 4096 in a message (room is left for the filled-in values).
export const maxLength = (key: BotTextKey) => (botTextDef(key).button ? 60 : 2500);

// The gift is always free; this line is added by the bot itself and cannot be edited away.
export const GIFT_FREE_LINE = "Sovg‘a mutlaqo bepul — hech qanday to‘lov yoki komissiya so‘ralmaydi.";

export function defaultTexts(): BotTexts {
  const out = {} as BotTexts;
  for (const key of BOT_TEXT_KEYS) out[key] = BOT_TEXTS[key].value;
  return out;
}

/** The admin's saved wording where there is one, the default everywhere else. */
export function resolveTexts(saved: unknown): BotTexts {
  const out = defaultTexts();
  if (!saved || typeof saved !== "object") return out;
  const record = saved as Record<string, unknown>;
  for (const key of BOT_TEXT_KEYS) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) out[key] = value;
  }
  return out;
}

/** What gets stored: only known texts that differ from the default; an emptied text falls back to the default. */
export function changedTexts(input: Record<string, string>): Partial<BotTexts> {
  const out: Partial<BotTexts> = {};
  for (const key of BOT_TEXT_KEYS) {
    const value = input[key]?.trim().slice(0, maxLength(key));
    if (value && value !== BOT_TEXTS[key].value) out[key] = value;
  }
  return out;
}

/** Puts real values in place of {name} marks; an unknown mark is left as written. */
export function fillText(template: string, values: Record<string, string | number> = {}): string {
  return template.replace(/\{([a-z_]+)\}/g, (mark, name: string) => (name in values ? String(values[name]) : mark));
}
