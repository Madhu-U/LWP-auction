create table public.auction_saves (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  change_id uuid not null unique,
  game jsonb not null check (jsonb_typeof(game) = 'object'),
  saved_at timestamptz not null default now(),
  primary key (owner_id, revision)
);

alter table public.auction_saves enable row level security;
revoke all on public.auction_saves from public, anon, authenticated;
grant select, insert (revision, change_id, game) on public.auction_saves to authenticated;

create policy "Hosts read their own snapshots" on public.auction_saves
for select to authenticated using (
  owner_id = (select auth.uid())
  and (select auth.jwt() -> 'app_metadata' ->> 'auction_host') = 'true'
);

create policy "Hosts append their own snapshots" on public.auction_saves
for insert to authenticated with check (
  owner_id = (select auth.uid())
  and (select auth.jwt() -> 'app_metadata' ->> 'auction_host') = 'true'
);
