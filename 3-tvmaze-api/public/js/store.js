// Watchlist persistence in localStorage; every access is wrapped in try/catch (storage may be full or blocked).
import { parseWatchlist } from "./mappers.mjs";

const STORE_KEY = "tvmaze.watchlist.v1";
let state = load();
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return parseWatchlist(raw);
  } catch { /* corrupt or unavailable storage: start empty */ }
  return { shows: {}, seen: {} };
}

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* storage full/blocked */ }
  listeners.forEach((fn) => fn());
}

export const onChange = (fn) => listeners.add(fn);
export const offChange = (fn) => listeners.delete(fn);
export const has = (id) => String(id) in state.shows;
export const list = () => Object.values(state.shows);
export const count = () => Object.keys(state.shows).length;

export function snapshot(show) {
  return {
    id: show.id,
    name: show.name,
    image: show.image?.medium || null,
    status: show.status || null,
    genres: show.genres || [],
    rating: show.rating?.average ?? null,
    premiered: show.premiered || null,
    network: show.network?.name || show.webChannel?.name || null,
  };
}

export function toggle(show) {
  const key = String(show.id);
  if (key in state.shows) {
    delete state.shows[key];
    delete state.seen[key];
  } else {
    state.shows[key] = snapshot(show);
  }
  save();
  return key in state.shows;
}

export const seenSet = (showId) => new Set(state.seen[String(showId)] || []);

export function setSeen(showId, episodeId, seen) {
  const key = String(showId);
  const set = seenSet(key);
  if (seen) set.add(episodeId); else set.delete(episodeId);
  state.seen[key] = [...set];
  save();
}

export const exportJson = () => JSON.stringify(state, null, 2);

export function importJson(text) {
  state = parseWatchlist(text);
  save();
}
