function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function fieldScore(haystack, query) {
  if (!haystack) return 0;
  if (new RegExp(`\\b${escapeRegExp(query)}\\b`, "i").test(haystack)) return 2;
  if (haystack.includes(query)) return 1;
  return 0;
}

// Relevance = title x3 + company x2 + description x1. Most providers return a description
// (the list endpoint sends an excerpt), so jobs that merely mention the query rank below
// jobs that have it in the title.
export function scoreRelevance(job, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return 0;
  const title = (job.title || "").toLowerCase();
  const company = (job.company || "").toLowerCase();
  const description = (job.description || "").toLowerCase();

  return (
    fieldScore(title, q) * 3 +
    fieldScore(company, q) * 2 +
    fieldScore(description, q) * 1
  );
}
