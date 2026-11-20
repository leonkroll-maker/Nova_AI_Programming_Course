// Thin fetch layer: in-memory cache, request timeout, 429 back-off, optional abort.
// TVmaze allows ~20 calls per 10 s per IP, so repeated views must not re-fetch.
const TVMAZE = "https://api.tvmaze.com";
const cache = new Map();
const TTL_MS = 5 * 60 * 1000;
const MAX_RETRIES = 3;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class HttpError extends Error {
  constructor(status, url) {
    super(`HTTP ${status}`);
    this.status = status;
    this.url = url;
  }
}

export async function fetchJson(url, { signal, ttl = TTL_MS } = {}) {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < ttl) return hit.value;

  for (let attempt = 0; ; attempt++) {
    const timeout = AbortSignal.timeout(10000);
    const combined = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const response = await fetch(url, { signal: combined });
    if (response.status === 429 && attempt < MAX_RETRIES) {
      const retryAfter = Number(response.headers.get("retry-after")) || 2 ** attempt;
      await sleep(retryAfter * 1000);
      continue;
    }
    if (!response.ok) throw new HttpError(response.status, url);
    const value = await response.json();
    cache.set(url, { at: Date.now(), value });
    return value;
  }
}

const tv = (path, opts) => fetchJson(`${TVMAZE}${path}`, opts);

export const searchShows = async (q, opts) => (await tv(`/search/shows?q=${encodeURIComponent(q)}`, opts)).map((r) => r.show);
export const getShow = (id, opts) => tv(`/shows/${id}?embed[]=episodes&embed[]=cast`, opts);
export const getEpisodes = (id, opts) => tv(`/shows/${id}/episodes`, opts);
export const getSchedule = (country, date, opts) => tv(`/schedule?country=${country}&date=${date}`, opts);
export const getWebSchedule = (country, date, opts) => tv(`/schedule/web?country=${country}&date=${date}`, opts);

// Wikipedia (keyless). Try "Name (TV series)" first, then the plain title.
export async function getWikipedia(name, opts) {
  const base = "https://en.wikipedia.org/api/rest_v1/page/summary/";
  for (const title of [`${name} (TV series)`, name]) {
    try {
      const data = await fetchJson(base + encodeURIComponent(title.replace(/ /g, "_")), { ...opts, ttl: 3600000 });
      if (data.type === "standard") return data;
    } catch (err) {
      if (!(err instanceof HttpError) || err.status !== 404) throw err;
    }
  }
  return null;
}

// Local proxy (server.mjs) that holds the OMDb / TMDB keys.
export const getConfig = () => fetchJson("/api/config", { ttl: 60000 });
export const getOmdb = (imdbId, opts) => fetchJson(`/api/omdb?i=${imdbId}`, { ...opts, ttl: 3600000 });
export const getTmdb = (imdbId, opts) => fetchJson(`/api/tmdb?i=${imdbId}`, { ...opts, ttl: 3600000 });
