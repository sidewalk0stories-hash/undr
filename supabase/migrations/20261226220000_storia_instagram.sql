-- Pagina della storia: link al profilo Instagram (vuoto = la sezione non si vede).
-- Le regole RLS della tabella lab restano le stesse.
alter table public.lab add column if not exists instagram text not null default ''
  check (char_length(instagram) <= 200);
