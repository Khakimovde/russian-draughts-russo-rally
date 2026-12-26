// Pure money rules shared by the screens; the database enforces the same rules in tg_withdraw.
export const BOT_USERNAME = "Checkersgold_bot";
export const ADMIN_USERNAME = "Checkers_admin";
// Monthly price of each paid level, in so'm.
export const VIP_PRICES = { bronze: 29_000, silver: 59_000, gold: 99_000 } as const;
export type Vip = "none" | "bronze" | "silver" | "gold";
export type Limits = Record<Vip, number>;

export function somValue(coins: number, somPer1000Coins: number): number {
  return Math.floor((coins * somPer1000Coins) / 1000);
}

export function weeklyLimit(vip: string, limits: Limits): number {
  return vip === "gold" || vip === "silver" || vip === "bronze" ? limits[vip] : limits.none;
}

// Daily game limit: same level lookup as the weekly withdrawal limit.
export function playsLeft(vip: string, limits: Limits, usedToday: number): number {
  return Math.max(0, weeklyLimit(vip, limits) - usedToday);
}

// The most a player can earn from this many games if every one is won.
export function earningSom(games: number, winReward: number, somPer1000Coins: number): number {
  return somValue(games * winReward, somPer1000Coins);
}

// New Year gift: a whole-thousand amount from 50 000 to 200 000 so'm; `random` is in [0, 1).
export function giftAmount(random: number): number {
  return 50_000 + Math.min(150, Math.max(0, Math.floor(random * 151))) * 1000;
}

// A paid level lasts one month: until the same day of the next month (or its last day when shorter).
export function vipExpiry(now: number): number {
  const d = new Date(now);
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()));
  const lastDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  end.setUTCDate(Math.min(d.getUTCDate(), lastDay));
  return end.getTime();
}

export function activeVip(vip: string, until: string | null, now: number): string {
  return until && Date.parse(until) <= now ? "none" : vip;
}

export function dateText(iso: string): string {
  return new Date(Date.parse(iso) + 5 * 3_600_000).toISOString().slice(0, 10).split("-").reverse().join(".");
}

// Days and weeks turn over at Tashkent midnight (UTC+5, no daylight saving), as in the database.
const DAY_MS = 86_400_000;
const TASHKENT_MS = 5 * 3_600_000;

export function tashkentDay(now: number): string {
  return new Date(now + TASHKENT_MS).toISOString().slice(0, 10);
}

export function nextDayStart(now: number): number {
  return (Math.floor((now + TASHKENT_MS) / DAY_MS) + 1) * DAY_MS - TASHKENT_MS;
}

// Weeks start on Monday; day 0 of the epoch was a Thursday.
export function nextWeekStart(now: number): number {
  const day = Math.floor((now + TASHKENT_MS) / DAY_MS);
  return (day - ((day + 3) % 7) + 7) * DAY_MS - TASHKENT_MS;
}

export function countdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const clock = [Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60].map((v) => String(v).padStart(2, "0")).join(":");
  return days ? `${days} kun ${clock}` : clock;
}

export type WithdrawProblem = "AMOUNT" | "BALANCE" | "MIN" | "LIMIT";

export function withdrawProblem(input: {
  coins: number;
  balance: number;
  somPer1000Coins: number;
  minSom: number;
  weekLimitSom: number;
  weekUsedSom: number;
}): WithdrawProblem | null {
  if (!Number.isInteger(input.coins) || input.coins <= 0) return "AMOUNT";
  if (input.coins > input.balance) return "BALANCE";
  const som = somValue(input.coins, input.somPer1000Coins);
  if (som <= 0 || som < input.minSom) return "MIN";
  if (input.weekUsedSom + som > input.weekLimitSom) return "LIMIT";
  return null;
}

export const problemText: Record<string, string> = {
  AMOUNT: "Tanga miqdorini to‘g‘ri kiriting.",
  BALANCE: "Balansingizda buncha tanga yo‘q.",
  MIN: "Summa eng kam yechish miqdoridan kichik.",
  LIMIT: "Bu summa haftalik yechish limitingizdan oshib ketadi.",
  SPIN_WAIT: "Aylantirish hali tayyor emas. Keyinroq urinib ko‘ring.",
  TOO_FAST: "Natija juda tez yuborildi. Biroz kuting.",
  PLAY_LIMIT: "Bugungi o‘yinlar limiti tugadi. Ertaga qayting.",
  NO_GAME: "Avval o‘yinni boshlang.",
  NO_PLAYER: "O‘yinchi topilmadi.",
  NO_REQUEST: "So‘rov topilmadi.",
  DONE: "Bu so‘rov allaqachon ko‘rib chiqilgan.",
};
