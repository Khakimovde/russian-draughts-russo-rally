import { describe, expect, it } from "vitest";

import { initDataCheckString, verifyInitData } from "@/lib/telegram.server";
import { giftAmount, activeVip, earningSom, vipExpiry, countdown, nextDayStart, nextWeekStart, playsLeft, somValue, weeklyLimit, withdrawProblem } from "@/lib/wallet";

const limits = { none: 20000, bronze: 50000, silver: 150000, gold: 500000 };
const base = { balance: 1_000_000, somPer1000Coins: 100, minSom: 10000, weekUsedSom: 0 };

describe("Coin value in so'm", () => {
  it("follows the admin's rate", () => {
    expect(somValue(12450, 100)).toBe(1245);
    expect(somValue(12450, 250)).toBe(3112);
  });
});

describe("Weekly withdrawal limits", () => {
  it("gives each higher VIP level a larger weekly limit", () => {
    expect(weeklyLimit("none", limits)).toBe(20000);
    expect(weeklyLimit("bronze", limits)).toBe(50000);
    expect(weeklyLimit("silver", limits)).toBe(150000);
    expect(weeklyLimit("gold", limits)).toBe(500000);
  });
  it("allows a withdrawal exactly up to the limit and blocks one so'm over", () => {
    expect(withdrawProblem({ ...base, coins: 200_000, weekLimitSom: 20000 })).toBeNull();
    expect(withdrawProblem({ ...base, coins: 200_010, weekLimitSom: 20000 })).toBe("LIMIT");
  });
  it("counts what was already withdrawn this week", () => {
    expect(withdrawProblem({ ...base, coins: 100_000, weekLimitSom: 20000, weekUsedSom: 10000 })).toBeNull();
    expect(withdrawProblem({ ...base, coins: 100_000, weekLimitSom: 20000, weekUsedSom: 10001 })).toBe("LIMIT");
  });
  it("lets a VIP withdraw what a regular player cannot", () => {
    expect(withdrawProblem({ ...base, coins: 400_000, weekLimitSom: weeklyLimit("none", limits) })).toBe("LIMIT");
    expect(withdrawProblem({ ...base, coins: 400_000, weekLimitSom: weeklyLimit("bronze", limits) })).toBeNull();
  });
  it("blocks more than the balance and less than the minimum", () => {
    expect(withdrawProblem({ ...base, coins: 2_000_000, weekLimitSom: 500000 })).toBe("BALANCE");
    expect(withdrawProblem({ ...base, coins: 50_000, weekLimitSom: 500000 })).toBe("MIN");
  });
});

describe("Daily game limit", () => {
  const plays = { none: 6, bronze: 10, silver: 20, gold: 40 };
  it("gives a regular player 6 games a day and each VIP level twice its old number", () => {
    expect(playsLeft("none", plays, 0)).toBe(6);
    expect(playsLeft("bronze", plays, 0)).toBe(10);
    expect(playsLeft("silver", plays, 0)).toBe(20);
    expect(playsLeft("gold", plays, 0)).toBe(40);
  });
  it("leaves nothing once the limit is used up", () => {
    expect(playsLeft("none", plays, 5)).toBe(1);
    expect(playsLeft("none", plays, 6)).toBe(0);
    expect(playsLeft("none", plays, 9)).toBe(0);
  });
  it("opens again at the next Tashkent midnight", () => {
    // Friday 25 Dec 2026, 20:06 in Tashkent
    const now = Date.UTC(2026, 11, 25, 15, 6, 0);
    expect(nextDayStart(now)).toBe(Date.UTC(2026, 11, 25, 19, 0, 0));
    expect(countdown(nextDayStart(now) - now)).toBe("03:54:00");
  });
});

describe("Weekly limit reset", () => {
  it("counts down to Monday midnight in Tashkent", () => {
    const now = Date.UTC(2026, 11, 25, 15, 6, 0);
    expect(nextWeekStart(now)).toBe(Date.UTC(2026, 11, 27, 19, 0, 0));
    expect(countdown(nextWeekStart(now) - now)).toBe("2 kun 03:54:00");
    // exactly at Monday midnight the next reset is a full week away
    expect(nextWeekStart(Date.UTC(2026, 11, 27, 19, 0, 0))).toBe(Date.UTC(2027, 0, 3, 19, 0, 0));
  });
});

describe("Telegram launch data", () => {
  it("accepts only data signed for this bot and not tampered with", async () => {
    const keys = (await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"])) as CryptoKeyPair;
    const publicHex = Buffer.from(await crypto.subtle.exportKey("raw", keys.publicKey)).toString("hex");
    const now = Date.now();
    const fields = new URLSearchParams({ auth_date: String(Math.floor(now / 1000)), user: JSON.stringify({ id: 5326022510, first_name: "Aziz" }) });
    const signature = Buffer.from(await crypto.subtle.sign({ name: "Ed25519" }, keys.privateKey, new TextEncoder().encode(initDataCheckString(fields.toString(), "777")))).toString("base64url");
    fields.set("signature", signature);
    const initData = fields.toString();

    expect((await verifyInitData(initData, "777", publicHex, now))?.id).toBe(5326022510);
    expect(await verifyInitData(initData, "778", publicHex, now)).toBeNull();
    expect(await verifyInitData(initData.replace("5326022510", "5326022511"), "777", publicHex, now)).toBeNull();
    expect(await verifyInitData(initData, "777", publicHex, now + 49 * 3600 * 1000)).toBeNull();
    expect(await verifyInitData(initData, "777")).toBeNull();
  });
});

describe("Earnings shown per level", () => {
  it("250 so'm per game and 20 games a day make 150 000 so'm a month", () => {
    expect(earningSom(20 * 30, 2500, 100)).toBe(150_000);
  });
});

describe("Paid level lasts one month", () => {
  it("ends on the same day of the next month", () => {
    expect(vipExpiry(Date.UTC(2026, 11, 26, 4, 19, 0))).toBe(Date.UTC(2027, 0, 26, 4, 19, 0));
    expect(vipExpiry(Date.UTC(2027, 0, 31, 10, 0, 0))).toBe(Date.UTC(2027, 1, 28, 10, 0, 0));
  });
  it("drops back to the ordinary level once the month is over", () => {
    const until = new Date(Date.UTC(2027, 0, 26, 4, 19, 0)).toISOString();
    expect(activeVip("gold", until, Date.UTC(2027, 0, 26, 4, 18, 59))).toBe("gold");
    expect(activeVip("gold", until, Date.UTC(2027, 0, 26, 4, 19, 0))).toBe("none");
    expect(activeVip("gold", null, Date.UTC(2030, 0, 1))).toBe("gold");
  });
});

describe("New Year gift", () => {
  it("is always between 50 000 and 200 000 so'm", () => {
    expect(giftAmount(0)).toBe(50_000);
    expect(giftAmount(0.5)).toBe(125_000);
    expect(giftAmount(0.999999)).toBe(200_000);
    expect(giftAmount(1)).toBe(200_000);
  });
});

describe("Bot texts edited by the admin", () => {
  it("uses the admin's wording and keeps the default for the rest", async () => {
    const { resolveTexts, defaultTexts } = await import("@/lib/bot-texts");
    const texts = resolveTexts({ btn_start: "🚀 O‘ynash", menu: "   " });
    expect(texts.btn_start).toBe("🚀 O‘ynash");
    expect(texts.menu).toBe(defaultTexts().menu);
    expect(texts.btn_about).toBe("📖 O‘yin haqida");
  });
  it("stores only changed, known texts", async () => {
    const { changedTexts, defaultTexts } = await import("@/lib/bot-texts");
    expect(changedTexts({ ...defaultTexts(), btn_contact: "📞 Bog‘lanish", unknown: "x" })).toEqual({ btn_contact: "📞 Bog‘lanish" });
  });
  it("fills real values into the marks", async () => {
    const { fillText } = await import("@/lib/bot-texts");
    expect(fillText("Sovg‘a: {summa} so‘m, ID {id}, {boshqa}", { summa: "120 000", id: 7 })).toBe("Sovg‘a: 120 000 so‘m, ID 7, {boshqa}");
  });
});
