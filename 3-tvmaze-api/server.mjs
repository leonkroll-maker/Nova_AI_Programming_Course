// Tiny local server: serves ./public and proxies OMDb / TMDB so API keys stay in .env.
// No dependencies. Binds to 127.0.0.1 only.
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Load .env if present (Node >= 20.12). Real environment variables take precedence.
try { process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), ".env")); } catch { /* no .env: keys stay optional */ }

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");
const PORT = Number(process.env.PORT) || 8001;
const HOST = "127.0.0.1";
const OMDB_KEY = process.env.OMDB_API_KEY || "";
const TMDB_KEY = process.env.TMDB_API_KEY || "";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

// Small in-memory cache so the free tiers (OMDb: 1000/day) last longer.
const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX = 500;
const cache = new Map();

function cacheGet(key) {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return hit.value;
}

function cacheSet(key, value) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(key, { at: Date.now(), value });
}

function sendJson(res, status, body) {
  res.writeHead(status, { "content-type": MIME[".json"], "cache-control": "no-store" });
  res.end(JSON.stringify(body));
}

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`upstream HTTP ${response.status}`);
  return response.json();
}

async function omdb(imdbId) {
  const url = `https://www.omdbapi.com/?i=${imdbId}&apikey=${encodeURIComponent(OMDB_KEY)}`;
  const data = await getJson(url);
  if (data.Response === "False") throw new Error(data.Error || "not found");
  return {
    imdbRating: data.imdbRating,
    imdbVotes: data.imdbVotes,
    metascore: data.Metascore,
    rated: data.Rated,
    awards: data.Awards,
    ratings: data.Ratings || [],
  };
}

async function tmdb(imdbId) {
  const key = encodeURIComponent(TMDB_KEY);
  const found = await getJson(`https://api.themoviedb.org/3/find/${imdbId}?external_source=imdb_id&api_key=${key}`);
  const tv = found.tv_results?.[0];
  if (!tv) throw new Error("not found");
  const [videos, providers] = await Promise.all([
    getJson(`https://api.themoviedb.org/3/tv/${tv.id}/videos?api_key=${key}`).catch(() => ({ results: [] })),
    getJson(`https://api.themoviedb.org/3/tv/${tv.id}/watch/providers?api_key=${key}`).catch(() => ({ results: {} })),
  ]);
  const trailer = (videos.results || []).find((v) => v.site === "YouTube" && v.type === "Trailer")
    || (videos.results || []).find((v) => v.site === "YouTube");
  const names = (region) => (region?.flatrate || []).map((p) => p.provider_name);
  return {
    tmdbId: tv.id,
    overview: tv.overview,
    voteAverage: tv.vote_average,
    voteCount: tv.vote_count,
    trailerKey: trailer?.key || null,
    providers: { US: names(providers.results?.US), DE: names(providers.results?.DE) },
  };
}

async function handleApi(url, res) {
  if (url.pathname === "/api/config") {
    return sendJson(res, 200, { omdb: Boolean(OMDB_KEY), tmdb: Boolean(TMDB_KEY) });
  }
  const service = { "/api/omdb": [OMDB_KEY, omdb], "/api/tmdb": [TMDB_KEY, tmdb] }[url.pathname];
  if (!service) return sendJson(res, 404, { error: "unknown endpoint" });

  const [key, fn] = service;
  const imdbId = url.searchParams.get("i") || "";
  if (!/^tt\d{5,10}$/.test(imdbId)) return sendJson(res, 400, { error: "invalid imdb id" });
  if (!key) return sendJson(res, 503, { error: "not_configured" });

  const cacheKey = `${url.pathname}:${imdbId}`;
  const cached = cacheGet(cacheKey);
  if (cached) return sendJson(res, 200, cached);
  try {
    const value = await fn(imdbId);
    cacheSet(cacheKey, value);
    return sendJson(res, 200, value);
  } catch (err) {
    // Never echo upstream URLs (they contain the key); only a short reason.
    return sendJson(res, 502, { error: String(err.message).replace(/apikey=[^&\s]*|api_key=[^&\s]*/gi, "") });
  }
}

async function handleStatic(url, res) {
  const rel = url.pathname === "/" ? "/index.html" : decodeURIComponent(url.pathname);
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, {
      "content-type": MIME[path.extname(file)] || "application/octet-stream",
      "x-content-type-options": "nosniff",
    });
    res.end(body);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("Not found");
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${HOST}`);
  const task = url.pathname.startsWith("/api/") ? handleApi(url, res) : handleStatic(url, res);
  task.catch(() => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
});

server.listen(PORT, HOST, () => {
  console.log(`TVmaze dashboard: http://localhost:${PORT}`);
  console.log(`OMDb key: ${OMDB_KEY ? "set" : "not set"} · TMDB key: ${TMDB_KEY ? "set" : "not set"}`);
});
