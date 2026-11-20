# Proof: collector -> Supabase -> read back (2026-11-17)

- `python scraper/collect_flights.py` -> 11 day prices, 23 offers, 3 Ignav requests, `search_run id=2`
- Read via publishable key (REST): `search_run` id=2 (MUC->GRU), `day_price` 11 rows, `flight_offer` 23 rows
- Write via publishable key -> HTTP 401 (RLS: public read-only)
- Request counter: 8 of 300 (local cap); Ignav free quota is 1000
