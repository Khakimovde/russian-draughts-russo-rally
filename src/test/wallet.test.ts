import { describe, expect, it } from "vitest";

import { initDataCheckString, verifyInitData } from "@/lib/telegram.server";
import { somValue, weeklyLimit, withdrawProblem } from "@/lib/wallet";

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
