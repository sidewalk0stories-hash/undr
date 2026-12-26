-- Il laboratorio all'ingresso: la storia di undr in quattro tappe (titolo, una riga, foto).
-- Una sola riga (id = 1). Tutti leggono, scrive solo la proprietaria, come per sale e opere.
create table public.lab (
  id integer primary key default 1 check (id = 1),
  visible boolean not null default false,
  title text not null default 'Il laboratorio',
  subtitle text not null default '',
  steps jsonb not null default '[]'::jsonb check (jsonb_typeof(steps) = 'array'),
  updated_at timestamptz not null default now()
);

alter table public.lab enable row level security;

grant select on public.lab to anon, authenticated;
grant insert, update on public.lab to authenticated;

create policy "lab: tutti leggono" on public.lab for select to anon, authenticated using (true);
create policy "lab: la proprietaria inserisce" on public.lab for insert to authenticated
  with check (exists (select 1 from public.owners o where o.user_id = (select auth.uid())));
create policy "lab: la proprietaria modifica" on public.lab for update to authenticated
  using (exists (select 1 from public.owners o where o.user_id = (select auth.uid())))
  with check (exists (select 1 from public.owners o where o.user_id = (select auth.uid())));
