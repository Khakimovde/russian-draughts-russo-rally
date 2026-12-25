CREATE TABLE public.tg_users (
  telegram_id bigint PRIMARY KEY,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  username text,
  photo_url text,
  phone text,
  subscribed boolean NOT NULL DEFAULT false,
  coins integer NOT NULL DEFAULT 0 CHECK (coins >= 0),
  wins integer NOT NULL DEFAULT 0,
  games integer NOT NULL DEFAULT 0,
  difficulty text NOT NULL DEFAULT 'medium',
  last_spin timestamptz,
  last_result_at timestamptz,
  vip text NOT NULL DEFAULT 'none' CHECK (vip IN ('none','bronze','silver','gold')),
  referred_by bigint,
  referral_paid boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tg_users_referred_by_idx ON public.tg_users (referred_by);
CREATE INDEX tg_users_coins_idx ON public.tg_users (coins DESC, telegram_id);
GRANT ALL ON public.tg_users TO service_role;
ALTER TABLE public.tg_users ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.app_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  som_per_1000_coins integer NOT NULL DEFAULT 100 CHECK (som_per_1000_coins >= 0),
  win_reward integer NOT NULL DEFAULT 100 CHECK (win_reward >= 0),
  referral_bonus integer NOT NULL DEFAULT 500 CHECK (referral_bonus >= 0),
  start_coins integer NOT NULL DEFAULT 0 CHECK (start_coins >= 0),
  min_withdraw_som integer NOT NULL DEFAULT 10000 CHECK (min_withdraw_som >= 0),
  limit_none integer NOT NULL DEFAULT 20000 CHECK (limit_none >= 0),
  limit_bronze integer NOT NULL DEFAULT 50000 CHECK (limit_bronze >= 0),
  limit_silver integer NOT NULL DEFAULT 150000 CHECK (limit_silver >= 0),
  limit_gold integer NOT NULL DEFAULT 500000 CHECK (limit_gold >= 0),
  channel text NOT NULL DEFAULT '@Checkers_Gold',
  webapp_url text NOT NULL DEFAULT ''
);
GRANT ALL ON public.app_settings TO service_role;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
INSERT INTO public.app_settings (id) VALUES (1);

CREATE TABLE public.withdrawals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint NOT NULL REFERENCES public.tg_users(telegram_id),
  coins integer NOT NULL CHECK (coins > 0),
  som integer NOT NULL CHECK (som > 0),
  card text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz
);
CREATE INDEX withdrawals_user_idx ON public.withdrawals (telegram_id, created_at DESC);
CREATE INDEX withdrawals_status_idx ON public.withdrawals (status, created_at DESC);
GRANT ALL ON public.withdrawals TO service_role;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.tg_admins (telegram_id bigint PRIMARY KEY);
GRANT ALL ON public.tg_admins TO service_role;
ALTER TABLE public.tg_admins ENABLE ROW LEVEL SECURITY;
INSERT INTO public.tg_admins (telegram_id) VALUES (5326022510);

COMMENT ON TABLE public.game_players IS 'DEPRECATED: replaced by tg_users (players are identified by Telegram ID)';

CREATE FUNCTION public.tg_week_start() RETURNS timestamptz LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT date_trunc('week', now() AT TIME ZONE 'Asia/Tashkent') AT TIME ZONE 'Asia/Tashkent'
$$;

CREATE FUNCTION public.tg_week_limit(_vip text) RETURNS integer LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT CASE _vip WHEN 'gold' THEN limit_gold WHEN 'silver' THEN limit_silver WHEN 'bronze' THEN limit_bronze ELSE limit_none END
  FROM public.app_settings WHERE id = 1
$$;

CREATE FUNCTION public.tg_week_used(_id bigint) RETURNS integer LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT COALESCE(SUM(som), 0)::integer FROM public.withdrawals
  WHERE telegram_id = _id AND status IN ('pending','approved') AND created_at >= public.tg_week_start()
$$;

CREATE FUNCTION public.tg_spin(_id bigint) RETURNS integer LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p public.tg_users; reward integer;
BEGIN
  SELECT * INTO p FROM public.tg_users WHERE telegram_id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NO_PLAYER'; END IF;
  IF p.last_spin IS NOT NULL AND p.last_spin > now() - interval '24 hours' THEN RAISE EXCEPTION 'SPIN_WAIT'; END IF;
  reward := (ARRAY[50,100,200,500,100,200])[1 + floor(random() * 6)::integer];
  UPDATE public.tg_users SET coins = coins + reward, last_spin = now() WHERE telegram_id = _id;
  RETURN reward;
END $$;

CREATE FUNCTION public.tg_game_result(_id bigint, _won boolean) RETURNS integer LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p public.tg_users; reward integer := 0;
BEGIN
  SELECT * INTO p FROM public.tg_users WHERE telegram_id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NO_PLAYER'; END IF;
  IF p.last_result_at IS NOT NULL AND p.last_result_at > now() - interval '15 seconds' THEN RAISE EXCEPTION 'TOO_FAST'; END IF;
  IF _won THEN SELECT win_reward INTO reward FROM public.app_settings WHERE id = 1; END IF;
  UPDATE public.tg_users SET games = games + 1, wins = wins + (CASE WHEN _won THEN 1 ELSE 0 END), coins = coins + reward, last_result_at = now() WHERE telegram_id = _id;
  RETURN reward;
END $$;

CREATE FUNCTION public.tg_withdraw(_id bigint, _coins integer, _card text) RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p public.tg_users; s public.app_settings; amount integer; wid uuid;
BEGIN
  SELECT * INTO p FROM public.tg_users WHERE telegram_id = _id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NO_PLAYER'; END IF;
  SELECT * INTO s FROM public.app_settings WHERE id = 1;
  IF _coins IS NULL OR _coins <= 0 THEN RAISE EXCEPTION 'AMOUNT'; END IF;
  IF _coins > p.coins THEN RAISE EXCEPTION 'BALANCE'; END IF;
  amount := floor(_coins::numeric * s.som_per_1000_coins / 1000)::integer;
  IF amount <= 0 OR amount < s.min_withdraw_som THEN RAISE EXCEPTION 'MIN'; END IF;
  IF public.tg_week_used(_id) + amount > public.tg_week_limit(p.vip) THEN RAISE EXCEPTION 'LIMIT'; END IF;
  UPDATE public.tg_users SET coins = coins - _coins WHERE telegram_id = _id;
  INSERT INTO public.withdrawals (telegram_id, coins, som, card) VALUES (_id, _coins, amount, _card) RETURNING id INTO wid;
  RETURN wid;
END $$;

CREATE FUNCTION public.tg_withdraw_process(_wid uuid, _approve boolean) RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
DECLARE w public.withdrawals;
BEGIN
  SELECT * INTO w FROM public.withdrawals WHERE id = _wid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'NO_REQUEST'; END IF;
  IF w.status <> 'pending' THEN RAISE EXCEPTION 'DONE'; END IF;
  IF _approve THEN
    UPDATE public.withdrawals SET status = 'approved', processed_at = now() WHERE id = _wid;
  ELSE
    UPDATE public.withdrawals SET status = 'rejected', processed_at = now() WHERE id = _wid;
    UPDATE public.tg_users SET coins = coins + w.coins WHERE telegram_id = w.telegram_id;
  END IF;
END $$;

CREATE FUNCTION public.tg_referral_pay(_id bigint) RETURNS bigint LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p public.tg_users; bonus integer;
BEGIN
  SELECT * INTO p FROM public.tg_users WHERE telegram_id = _id FOR UPDATE;
  IF NOT FOUND OR p.referred_by IS NULL OR p.referral_paid OR p.phone IS NULL OR NOT p.subscribed THEN RETURN NULL; END IF;
  SELECT referral_bonus INTO bonus FROM public.app_settings WHERE id = 1;
  UPDATE public.tg_users SET referral_paid = true WHERE telegram_id = _id;
  UPDATE public.tg_users SET coins = coins + bonus WHERE telegram_id = p.referred_by;
  RETURN p.referred_by;
END $$;

REVOKE EXECUTE ON FUNCTION public.tg_week_start(), public.tg_week_limit(text), public.tg_week_used(bigint), public.tg_spin(bigint), public.tg_game_result(bigint, boolean), public.tg_withdraw(bigint, integer, text), public.tg_withdraw_process(uuid, boolean), public.tg_referral_pay(bigint) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tg_week_start(), public.tg_week_limit(text), public.tg_week_used(bigint), public.tg_spin(bigint), public.tg_game_result(bigint, boolean), public.tg_withdraw(bigint, integer, text), public.tg_withdraw_process(uuid, boolean), public.tg_referral_pay(bigint) TO service_role;