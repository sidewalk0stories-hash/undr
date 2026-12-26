-- Laboratorio all'ingresso: il testo sulla parete, come nelle gallerie d'arte.
-- Le regole RLS della tabella lab restano le stesse (lettura per tutti, scrittura solo per la proprietaria).
alter table public.lab add column if not exists statement text not null default ''
  check (char_length(statement) <= 420);
