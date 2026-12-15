// Shared fetch helpers for the provider modules in providers/.

// Shared default User-Agent for provider fetches. Some ATS/job-board APIs
// silently block or return empty responses to requests with no User-Agent
// (RemoteOK is a confirmed case) — sending one everywhere avoids that failure
// mode looking identical to "this board has no jobs."
export const DEFAULT_HEADERS = {
  "User-Agent": "Nova_JobSearchTool (+https://github.com/leonkroll-maker/Nova_AI_Programming_Course)",
};

// Upper bound for one provider request. Without it, a single API that accepts the
// connection but never answers would stall the whole scan or search request.
export const FETCH_TIMEOUT_MS = 15_000;

// fetch() with the default headers and a hard timeout. A timeout rejects like a
// network error, so the providers' existing catch blocks handle both the same way.
export function providerFetch(url, { headers, timeoutMs = FETCH_TIMEOUT_MS, ...init } = {}) {
  return fetch(url, {
    ...init,
    headers: { ...DEFAULT_HEADERS, ...headers },
    signal: AbortSignal.timeout(timeoutMs),
  });
}

// One GET to a company job board (ATS) API. The return value is the contract the
// company lookup relies on for auto-detection:
//   null  -> HTTP 404, the slug does not exist on this provider
//   []    -> any other failure (HTTP error, timeout, unexpected shape)
//   Job[] -> success; an existing but empty board also gives []
export async function fetchBoard({ source, slug, url, map, isValid = () => true, timeoutMs }) {
  try {
    const res = await providerFetch(url, { timeoutMs });
    if (res.status === 404) return null;
    if (!res.ok) {
      console.error(`[${source}:${slug}] HTTP ${res.status}`);
      return [];
    }
    const data = await res.json();
    if (!isValid(data)) {
      console.error(`[${source}:${slug}] unexpected response shape`);
      return [];
    }
    return map(data, slug);
  } catch (err) {
    console.error(`[${source}:${slug}] fetch failed: ${err.message}`);
    return [];
  }
}
