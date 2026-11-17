// Thin fetch wrapper: if the session has expired (401 from any protected endpoint),
// reload so the login overlay is shown again instead of failing silently.
export async function apiFetch(url, options = {}) {
  const res = await fetch(url, options);
  if (res.status === 401 && !String(url).startsWith("/api/auth/")) window.location.reload();
  return res;
}

export function jsonRequest(method, body) {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body ?? {}) };
}
