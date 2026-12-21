-- Atmosfera di ogni sala: 'chiara' (luce diffusa) o 'candela' (scura, luci calde che tremolano).
-- Le regole di lettura e scrittura della tabella rooms restano quelle di prima.
alter table public.rooms
  add column mood text not null default 'chiara'
  check (mood in ('chiara', 'candela'));
