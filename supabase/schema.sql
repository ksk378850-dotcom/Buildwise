create table if not exists public.parts (
  id text primary key,
  category text not null check (category in ('CPU','GPU','MOBO','RAM','SSD','PSU','CASE')),
  name text not null,
  brand text not null,
  perf_score integer not null,
  price_inr integer not null,
  quality_tier smallint not null check (quality_tier between 1 and 5),
  in_stock boolean not null default true,
  release_year smallint not null,
  specs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.listings (
  part_id text not null references public.parts(id) on delete cascade,
  retailer text not null check (retailer in ('Vedant','MDComputers','PrimeABGB','EliteHubs','Amazon','Flipkart','Offline')),
  price_inr integer not null,
  in_stock boolean not null default true,
  url text not null,
  last_updated timestamptz not null default now(),
  primary key (part_id, retailer)
);

alter table public.parts enable row level security;
alter table public.listings enable row level security;

create policy "Public read parts" on public.parts for select using (true);
create policy "Public read listings" on public.listings for select using (true);
