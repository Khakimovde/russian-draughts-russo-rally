import type { Limits } from "./wallet";

export type Player = {
  telegram_id: number;
  name: string;
  username: string | null;
  photo_url: string | null;
  coins: number;
  wins: number;
  games: number;
  difficulty: string;
  last_spin: string | null;
  vip: string;
  vip_until: string | null;
};
export type Info = {
  som_per_1000_coins: number;
  win_reward: number;
  referral_bonus: number;
  min_withdraw_som: number;
  limits: Limits;
  week_used: number;
  play_limits: Limits;
  plays_today: number;
  referrals: number;
  is_admin: boolean;
  registered: boolean;
};
export type MeResponse = { player: Player; info: Info };
export type Withdrawal = {
  id: string;
  telegram_id: number;
  coins: number;
  som: number;
  card: string;
  status: string;
  created_at: string;
  name?: string;
};
export type Leader = { telegram_id: number; name: string; photo_url: string | null; coins: number };
export type AdminSettings = {
  som_per_1000_coins: number;
  win_reward: number;
  referral_bonus: number;
  start_coins: number;
  min_withdraw_som: number;
  limit_none: number;
  limit_bronze: number;
  limit_silver: number;
  limit_gold: number;
  play_none: number;
  play_bronze: number;
  play_silver: number;
  play_gold: number;
  channel: string;
  webapp_url: string;
};
export type AdminUser = {
  telegram_id: number;
  name: string;
  username: string | null;
  phone: string | null;
  coins: number;
  vip: string;
  vip_until: string | null;
  wins: number;
  games: number;
};
export type AdminOverview = { settings: AdminSettings; users: number; pending: Withdrawal[] };
