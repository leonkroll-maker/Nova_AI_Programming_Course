// Google Calendar: OAuth via chrome.identity, events API, free-slot finder.
// Optional: without a token nothing is requested and nothing prompts.

import { get, set, remove } from "./storage.js";
import { startOfDay } from "./dates.js";

const CACHE_MS = 5 * 60 * 1000;
const API = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
const LOAD_ERROR = "Google Calendar: couldn't load today's events. Try reconnecting in Settings.";
const DAY_START_HOUR = 9;
const DAY_END_HOUR = 18;

function isFresh(cache) {
  return !!cache && Date.now() - cache.fetchedAt < CACHE_MS;
}

export function getToken({ interactive = false } = {}) {
  return new Promise((resolve) => {
    chrome.identity.getAuthToken({ interactive }, (token) => {
      if (chrome.runtime.lastError || !token) resolve(null);
      else resolve(token);
    });
  });
}

function removeCachedToken(token) {
  return new Promise((resolve) =>
    chrome.identity.removeCachedAuthToken({ token }, resolve)
  );
}

async function fetchEventsWithToken(token) {
  const start = startOfDay(new Date());
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  const params = new URLSearchParams({
    timeMin: start.toISOString(),
    timeMax: end.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
  });
  const res = await fetch(`${API}?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    await removeCachedToken(token);
    throw new Error("Unauthorized");
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  return (json.items || []).map((item) => ({
    id: item.id,
    summary: item.summary || "(No title)",
    start: item.start?.dateTime || item.start?.date,
    end: item.end?.dateTime || item.end?.date,
    allDay: !item.start?.dateTime,
  }));
}

export async function getTodayEvents({ force = false } = {}) {
  const stored = await get("gcal.cache.events");
  const cache = stored["gcal.cache.events"];
  if (!force && isFresh(cache)) return cache;

  const token = await getToken({ interactive: false });
  if (!token) return { events: [], error: null, notConnected: true };

  let entry;
  try {
    const events = await fetchEventsWithToken(token);
    entry = { fetchedAt: Date.now(), events, error: null };
  } catch {
    entry = { fetchedAt: Date.now(), events: [], error: LOAD_ERROR };
  }
  await set({ "gcal.cache.events": entry });
  return entry;
}

export async function connect() {
  const token = await getToken({ interactive: true });
  return !!token;
}

export async function disconnect() {
  const token = await getToken({ interactive: false });
  if (token) await removeCachedToken(token);
  await remove("gcal.cache.events");
}

// Pure: finds the first gap of at least durationMinutes between
// max(now, 09:00 today) and 18:00 today. All-day events are ignored.
// Returns { start: Date, end: Date } or null.
export function findFreeSlot(events, now = new Date(), durationMinutes = 90) {
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), DAY_START_HOUR);
  const windowEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), DAY_END_HOUR);
  const durationMs = durationMinutes * 60000;
  let slotStart = new Date(Math.max(now.getTime(), dayStart.getTime()));

  const busy = events
    .filter((e) => !e.allDay)
    .map((e) => ({ start: new Date(e.start), end: new Date(e.end) }))
    .sort((a, b) => a.start - b.start);

  for (const block of busy) {
    const gapEnd = Math.min(block.start.getTime(), windowEnd.getTime());
    if (gapEnd - slotStart.getTime() >= durationMs) {
      return { start: slotStart, end: new Date(slotStart.getTime() + durationMs) };
    }
    if (block.end > slotStart) slotStart = block.end;
  }
  if (windowEnd.getTime() - slotStart.getTime() >= durationMs) {
    return { start: slotStart, end: new Date(slotStart.getTime() + durationMs) };
  }
  return null;
}

export async function blockDeepWork(durationMinutes = 90) {
  const token = await getToken({ interactive: false });
  if (!token) return { ok: false, error: "Not connected." };

  const { events } = await getTodayEvents({ force: true });
  const slot = findFreeSlot(events || [], new Date(), durationMinutes);
  if (!slot) return { ok: false, error: "No free slot before the end of the day." };

  try {
    const res = await fetch(API, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        summary: "Deep Work",
        start: { dateTime: slot.start.toISOString() },
        end: { dateTime: slot.end.toISOString() },
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await getTodayEvents({ force: true });
    return { ok: true, start: slot.start, end: slot.end };
  } catch {
    return { ok: false, error: "Couldn't create the event. Try again." };
  }
}
