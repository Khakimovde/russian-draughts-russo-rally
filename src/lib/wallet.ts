// Pure money rules shared by the screens; the database enforces the same rules in tg_withdraw.
export const BOT_USERNAME = "Checkersgold_bot";
export type Vip = "none" | "bronze" | "silver" | "gold";
export type Limits = Record<Vip, number>;

export function somValue(coins: number, somPer1000Coins: number): number {
  return Math.floor((coins * somPer1000Coins) / 1000);
}

export function weeklyLimit(vip: string, limits: Limits): number {
  return vip === "gold" || vip === "silver" || vip === "bronze" ? limits[vip] : limits.none;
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
  NO_PLAYER: "O‘yinchi topilmadi.",
  NO_REQUEST: "So‘rov topilmadi.",
  DONE: "Bu so‘rov allaqachon ko‘rib chiqilgan.",
};
