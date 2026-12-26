-- Aspetto di ogni sala scelto nello Studio: pavimento, pareti, soffitto e luci.
-- I campi che mancano seguono l'atmosfera (mood). Le regole RLS della tabella rooms restano le stesse.
alter table public.rooms add column if not exists look jsonb not null default '{}'::jsonb
  check (jsonb_typeof(look) = 'object' and pg_column_size(look) <= 2000);
