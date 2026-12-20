-- Museo undr: sale, opere e spazi per i file.
-- Regola: tutti leggono, scrive solo la proprietaria (elencata in public.owners).

-- Chi può modificare il museo. Si aggiunge a mano l'id dell'unico account.
create table public.owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.owners enable row level security;
-- ognuno vede solo la propria riga: serve allo Studio per sapere se può scrivere
create policy "owners: vedo solo me stessa" on public.owners
  for select to authenticated
  using (user_id = (select auth.uid()));
grant select on public.owners to authenticated;

create table public.rooms (
  id text primary key,
  name text not null default 'Sala',
  width_cm numeric not null check (width_cm > 0),
  length_cm numeric not null default 0 check (length_cm >= 0),
  height_cm numeric not null check (height_cm > 0),
  sort integer not null default 0,
  updated_at timestamptz not null default now()
);

create table public.artworks (
  id text primary key,
  room_id text not null references public.rooms (id) on delete cascade,
  title text not null default '',
  technique text not null default '',
  story text not null default '',
  link text not null default '',
  image text not null default '',
  model text not null default '',
  display text not null check (display in ('wall', 'floor', 'case', 'pedestal')),
  size jsonb not null default '{}'::jsonb,
  position jsonb not null default '{}'::jsonb,
  sort integer not null default 0,
  updated_at timestamptz not null default now()
);
create index artworks_room_id_idx on public.artworks (room_id);

alter table public.rooms enable row level security;
alter table public.artworks enable row level security;

grant select on public.rooms, public.artworks to anon, authenticated;
grant insert, update, delete on public.rooms, public.artworks to authenticated;

-- lettura pubblica
create policy "rooms: tutti leggono" on public.rooms for select to anon, authenticated using (true);
create policy "artworks: tutti leggono" on public.artworks for select to anon, authenticated using (true);

-- scrittura solo per la proprietaria
create policy "rooms: la proprietaria inserisce" on public.rooms for insert to authenticated
  with check (exists (select 1 from public.owners o where o.user_id = (select auth.uid())));
create policy "rooms: la proprietaria modifica" on public.rooms for update to authenticated
  using (exists (select 1 from public.owners o where o.user_id = (select auth.uid())))
  with check (exists (select 1 from public.owners o where o.user_id = (select auth.uid())));
create policy "rooms: la proprietaria cancella" on public.rooms for delete to authenticated
  using (exists (select 1 from public.owners o where o.user_id = (select auth.uid())));

create policy "artworks: la proprietaria inserisce" on public.artworks for insert to authenticated
  with check (exists (select 1 from public.owners o where o.user_id = (select auth.uid())));
create policy "artworks: la proprietaria modifica" on public.artworks for update to authenticated
  using (exists (select 1 from public.owners o where o.user_id = (select auth.uid())))
  with check (exists (select 1 from public.owners o where o.user_id = (select auth.uid())));
create policy "artworks: la proprietaria cancella" on public.artworks for delete to authenticated
  using (exists (select 1 from public.owners o where o.user_id = (select auth.uid())));

-- Spazi per i file: pubblici in lettura (link diretto), con tipo e peso massimo.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('images', 'images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('models', 'models', true, 20971520, array['model/gltf-binary', 'application/octet-stream']);

-- Caricare, sostituire e cancellare file: solo la proprietaria.
create policy "file: la proprietaria vede" on storage.objects for select to authenticated
  using (bucket_id in ('images', 'models') and exists (select 1 from public.owners o where o.user_id = (select auth.uid())));
create policy "file: la proprietaria carica" on storage.objects for insert to authenticated
  with check (bucket_id in ('images', 'models') and exists (select 1 from public.owners o where o.user_id = (select auth.uid())));
create policy "file: la proprietaria sostituisce" on storage.objects for update to authenticated
  using (bucket_id in ('images', 'models') and exists (select 1 from public.owners o where o.user_id = (select auth.uid())))
  with check (bucket_id in ('images', 'models') and exists (select 1 from public.owners o where o.user_id = (select auth.uid())));
create policy "file: la proprietaria cancella" on storage.objects for delete to authenticated
  using (bucket_id in ('images', 'models') and exists (select 1 from public.owners o where o.user_id = (select auth.uid())));
