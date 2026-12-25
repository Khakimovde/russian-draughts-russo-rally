ALTER TABLE public.tg_users
  ADD COLUMN plays_day date,
  ADD COLUMN plays_count integer NOT NULL DEFAULT 0,
  ADD COLUMN game_open boolean NOT NULL DEFAULT false;

ALTER TABLE public.app_settings
  ADD COLUMN play_none integer NOT NULL DEFAULT 6,
  ADD COLUMN play_bronze integer NOT NULL DEFAULT 10,
  ADD COLUMN play_silver integer NOT NULL DEFAULT 20,
  ADD COLUMN play_gold integer NOT NULL DEFAULT 40;

CREATE OR REPLACE FUNCTION public.tg_game_start(_id bigint)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE p public.tg_users; today date := (now() AT TIME ZONE 'Asia/Tashkent')::date; used integer; lim integer;
BEGIN
  SELECT * INTO p FROM public.tg_users WHERE telegram_id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NO_PLAYER'; END IF;
  used := CASE WHEN p.plays_day = today THEN p.plays_count ELSE 0 END;
  SELECT CASE p.vip WHEN 'gold' THEN play_gold WHEN 'silver' THEN play_silver WHEN 'bronze' THEN play_bronze ELSE play_none END
    INTO lim FROM public.app_settings WHERE id = 1;
  IF used >= lim THEN RAISE EXCEPTION 'PLAY_LIMIT'; END IF;
  UPDATE public.tg_users SET plays_day = today, plays_count = used + 1, game_open = true WHERE telegram_id = _id;
  RETURN used + 1;
END $function$;

REVOKE ALL ON FUNCTION public.tg_game_start(bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tg_game_start(bigint) TO service_role;

CREATE OR REPLACE FUNCTION public.tg_game_result(_id bigint, _won boolean)
 RETURNS integer
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE p public.tg_users; reward integer := 0;
BEGIN
  SELECT * INTO p FROM public.tg_users WHERE telegram_id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NO_PLAYER'; END IF;
  IF NOT p.game_open THEN RAISE EXCEPTION 'NO_GAME'; END IF;
  IF p.last_result_at IS NOT NULL AND p.last_result_at > now() - interval '15 seconds' THEN RAISE EXCEPTION 'TOO_FAST'; END IF;
  IF _won THEN SELECT win_reward INTO reward FROM public.app_settings WHERE id = 1; END IF;
  UPDATE public.tg_users SET games = games + 1, wins = wins + (CASE WHEN _won THEN 1 ELSE 0 END), coins = coins + reward, last_result_at = now(), game_open = false WHERE telegram_id = _id;
  RETURN reward;
END $function$;