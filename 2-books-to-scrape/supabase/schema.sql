-- Flight price tracker: MUC -> GRU (Sao Paulo), one-way.
-- One collector run = one search_run; it has many day_price rows (cheapest-dates)
-- and many flight_offer rows (exact one-way search for the cheapest days).

create table public.search_run (
  id            bigint generated always as identity primary key,
  run_at        timestamptz not null default now(),
  origin        text not null,
  destination   text not null,
  window_start  date not null,
  window_end    date not null,
  requests_used integer not null default 0 check (requests_used >= 0)
);

create table public.day_price (
  id             bigint generated always as identity primary key,
  run_id         bigint not null references public.search_run(id) on delete cascade,
  departure_date date not null,
  price          numeric(10,2),             -- null if no fare found that day
  currency       text not null default 'USD',
  price_status   text,                      -- ignav: 'unverified' (estimate)
  unique (run_id, departure_date)
);

create table public.flight_offer (
  id               bigint generated always as identity primary key,
  run_id           bigint not null references public.search_run(id) on delete cascade,
  departure_date   date not null,
  ignav_id         text not null,
  price            numeric(10,2) not null,
  currency         text not null default 'USD',
  carrier          text,
  stops            smallint not null check (stops >= 0),
  duration_minutes integer,
  departs_local    timestamp,               -- local time at origin
  arrives_local    timestamp,               -- local time at destination
  segments         jsonb not null,
  unique (run_id, ignav_id)
);

create index day_price_date_idx    on public.day_price (departure_date);
create index flight_offer_run_idx  on public.flight_offer (run_id, price);

-- Security: public read-only (prices are not sensitive); writes only via the
-- secret key (formerly "service_role") used locally by the scripts (bypasses RLS, never in repo).
alter table public.search_run   enable row level security;
alter table public.day_price    enable row level security;
alter table public.flight_offer enable row level security;

create policy "public read" on public.search_run   for select to anon, authenticated using (true);
create policy "public read" on public.day_price    for select to anon, authenticated using (true);
create policy "public read" on public.flight_offer for select to anon, authenticated using (true);

-- HTML-scraped reference data: which airlines serve GRU from which city
-- (source: Wikipedia, CC BY-SA 4.0). Used to cross-check the API fares.
create table public.airline_route (
  id          bigint generated always as identity primary key,
  airline     text not null,
  origin_city text not null,
  note        text,                          -- e.g. "seasonal", "begins 5 June"
  destination text not null default 'GRU',
  source_url  text not null,
  scraped_at  timestamptz not null default now(),
  unique (airline, origin_city, destination)
);
alter table public.airline_route enable row level security;
create policy "public read" on public.airline_route for select to anon, authenticated using (true);
