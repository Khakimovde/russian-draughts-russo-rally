ALTER TABLE public.tg_users ADD COLUMN vip_until timestamptz;
UPDATE public.tg_users SET vip_until = now() + interval '1 month' WHERE vip <> 'none';