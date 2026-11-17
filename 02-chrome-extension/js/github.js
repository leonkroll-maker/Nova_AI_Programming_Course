// GitHub API + caching. Fully optional: without a token nothing is requested.

import { get, set, remove } from "./storage.js";

const CACHE_MS = 10 * 60 * 1000;
const API = "https://api.github.com";
const TASK_ERROR = "GitHub: couldn't load your top task. Check your token in Settings.";
const STREAK_ERROR =
  "Streak unavailable with this token. GraphQL contribution data may need a classic token with read:user scope — see README.";

function isFresh(cache) {
  return !!cache && Date.now() - cache.fetchedAt < CACHE_MS;
}

async function getToken() {
  const stored = await get("github.token");
  return stored["github.token"] || null;
}

export async function getTopTask({ force = false } = {}) {
  const token = await getToken();
  if (!token) return { data: null, error: null, notConnected: true };

  const stored = await get("github.cache.topTask");
  const cache = stored["github.cache.topTask"];
  if (!force && isFresh(cache)) return cache;

  let entry;
  try {
    const res = await fetch(`${API}/issues?filter=assigned&state=open`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const issues = await res.json();
    const pick =
      issues.find((i) => (i.labels || []).some((l) => l.name === "focus")) ||
      [...issues].sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))[0];
    entry = {
      fetchedAt: Date.now(),
      data: pick ? { title: pick.title, html_url: pick.html_url, number: pick.number } : null,
      error: null,
    };
  } catch {
    // Errors are cached too, so a failure is not retried for 10 minutes.
    entry = { fetchedAt: Date.now(), data: null, error: TASK_ERROR };
  }
  await set({ "github.cache.topTask": entry });
  return entry;
}

const STREAK_QUERY = `query { viewer { contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }`;

export async function getStreak({ force = false } = {}) {
  const token = await getToken();
  if (!token) return { days: null, error: null, unsupported: false, notConnected: true };

  const stored = await get("github.cache.streak");
  const cache = stored["github.cache.streak"];
  if (!force && isFresh(cache)) return cache;

  let entry;
  try {
    const res = await fetch(`${API}/graphql`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: STREAK_QUERY }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const weeks = json?.data?.viewer?.contributionsCollection?.contributionCalendar?.weeks;
    if (!weeks) throw new Error("No contribution data");
    const allDays = weeks.flatMap((w) => w.contributionDays);
    let days = 0;
    for (let i = allDays.length - 1; i >= 0 && allDays[i].contributionCount > 0; i--) days++;
    entry = { fetchedAt: Date.now(), days, error: null, unsupported: false };
  } catch {
    entry = { fetchedAt: Date.now(), days: null, error: STREAK_ERROR, unsupported: true };
  }
  await set({ "github.cache.streak": entry });
  return entry;
}

export async function validateToken(token) {
  try {
    const res = await fetch(`${API}/issues?filter=assigned&state=open&per_page=1`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function clearGithubData() {
  await remove(["github.token", "github.cache.topTask", "github.cache.streak"]);
}
