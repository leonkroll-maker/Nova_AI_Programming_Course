// Pure data helpers (no DOM, no fetch) so they can be unit-tested with node --test.

export function episodeCode(ep) {
  const s = String(ep.season).padStart(2, "0");
  const n = ep.number == null ? "SP" : String(ep.number).padStart(2, "0");
  return `S${s}E${n}`;
}

// { 1: [ep, ep], 2: [...] } for regular and special episodes alike.
export function groupBySeason(episodes) {
  const groups = {};
  for (const ep of episodes) (groups[ep.season] ||= []).push(ep);
  return groups;
}

// [{ season, avg, count }] — average of non-null episode ratings, rounded to 1 decimal.
export function seasonAverages(episodes) {
  const groups = groupBySeason(episodes);
  return Object.keys(groups)
    .map(Number)
    .sort((a, b) => a - b)
    .map((season) => {
      const rated = groups[season].map((e) => e.rating?.average).filter((r) => typeof r === "number");
      const avg = rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : null;
      return { season, avg: avg == null ? null : Math.round(avg * 10) / 10, count: rated.length };
    });
}

// [{ label: "S01E01", rating }] for regular episodes only (specials have number == null).
export function episodeRatings(episodes) {
  return episodes
    .filter((e) => e.number != null)
    .map((e) => ({ label: episodeCode(e), rating: e.rating?.average ?? null }));
}

// Count items by a key function that returns a string or an array of strings.
export function distribution(items, keyFn) {
  const counts = {};
  for (const item of items) {
    const keys = [].concat(keyFn(item) ?? []);
    for (const key of keys) counts[key] = (counts[key] || 0) + 1;
  }
  return Object.entries(counts)
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

// Group schedule entries by airtime ("" last), keep the original order inside a slot.
export function groupByAirtime(entries) {
  const slots = new Map();
  for (const entry of entries) {
    const time = entry.airtime || "";
    if (!slots.has(time)) slots.set(time, []);
    slots.get(time).push(entry);
  }
  return [...slots.entries()]
    .sort(([a], [b]) => (a === "" ? 1 : b === "" ? -1 : a.localeCompare(b)))
    .map(([time, items]) => ({ time, items }));
}

// Parse a Watchlist JSON export; returns { shows, seen } or throws on invalid shape.
export function parseWatchlist(text) {
  const data = JSON.parse(text);
  if (!data || typeof data.shows !== "object" || Array.isArray(data.shows)) throw new Error("Invalid watchlist file");
  const shows = {};
  for (const [id, s] of Object.entries(data.shows)) {
    if (!/^\d+$/.test(id) || typeof s?.name !== "string") continue;
    shows[id] = {
      id: Number(id),
      name: s.name,
      image: typeof s.image === "string" ? s.image : null,
      status: typeof s.status === "string" ? s.status : null,
      genres: Array.isArray(s.genres) ? s.genres.filter((g) => typeof g === "string") : [],
      rating: typeof s.rating === "number" ? s.rating : null,
      premiered: typeof s.premiered === "string" ? s.premiered : null,
      network: typeof s.network === "string" ? s.network : null,
    };
  }
  const seen = {};
  for (const [id, list] of Object.entries(data.seen || {})) {
    if (shows[id] && Array.isArray(list)) seen[id] = list.filter(Number.isInteger);
  }
  return { shows, seen };
}
