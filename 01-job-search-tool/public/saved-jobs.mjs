import { apiFetch } from "./api.mjs";

const DESCRIPTION_KEY = "novaJobSearch.savedJobDescriptions.v1";

function readDescriptions() {
  try { return JSON.parse(localStorage.getItem(DESCRIPTION_KEY)) || {}; }
  catch { return {}; }
}

export async function getSavedJobs() {
  const res = await apiFetch("/api/bookmarks");
  const jobs = res.ok ? await res.json() : [];
  const descriptions = readDescriptions();
  // The server already provides the description of every saved job; a description the user
  // pasted by hand in this browser takes precedence (manual fallback / correction).
  return jobs.map((job) => {
    const manual = descriptions[job.id];
    return { ...job, description: typeof manual === "string" && manual.trim() ? manual : job.description };
  });
}

export async function saveJob(job) {
  await apiFetch(`/api/bookmarks/${encodeURIComponent(job.id)}`, { method: "POST" });
}

export async function unsaveJob(id) {
  await apiFetch(`/api/bookmarks/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export function filterSavedJobs(query, savedJobs) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return savedJobs;
  return savedJobs.filter(
    (job) =>
      (job.title || "").toLowerCase().includes(q) ||
      (job.company || "").toLowerCase().includes(q)
  );
}

export function updateSavedJobDescription(id, description) {
  try {
    const descriptions = readDescriptions();
    descriptions[id] = String(description);
    localStorage.setItem(DESCRIPTION_KEY, JSON.stringify(descriptions));
    window.dispatchEvent(new Event("saved-jobs-changed"));
    return true;
  } catch { return false; }
}
