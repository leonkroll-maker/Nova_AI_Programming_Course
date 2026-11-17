import { readFile } from "node:fs/promises";
import yaml from "js-yaml";
import { matchesTitleFilter } from "./filter.mjs";
import { mergeJobs } from "./store.mjs";
import { generateSlugCandidates } from "./slugify.mjs";
import { PROVIDERS, PROVIDER_PROBE_ORDER } from "./providers-registry.mjs";

// Ashby/Lever job objects carry the raw slug as `company` (no real display
// name available from those APIs) — the other providers return a genuine
// company name, which is worth preferring over the user's typed input.
const PROVIDERS_WITH_REAL_NAMES = new Set([
  "greenhouse",
  "smartrecruiters",
  "workable",
  "recruitee",
  "teamtailor",
]);

function titleCase(name) {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

// Tries every provider in parallel; within a provider, its slug candidates
// are tried in sequence until one resolves (or all fail). Returns one entry
// per provider that found something, each carrying its own Job[].
async function probeAllProviders(name) {
  const candidates = generateSlugCandidates(name);

  const attempts = PROVIDER_PROBE_ORDER.map(async (providerName) => {
    const fetchJobs = PROVIDERS[providerName];
    for (const slug of candidates) {
      const jobs = await fetchJobs(slug);
      if (jobs !== null) {
        return { provider: providerName, slug, jobs };
      }
    }
    return null;
  });

  const results = await Promise.all(attempts);
  return results.filter(Boolean);
}

export async function lookupCompany(name) {
  const configRaw = await readFile(new URL("../config.yml", import.meta.url), "utf-8");
  const config = yaml.load(configRaw);
  const titleFilter = config.title_filter || {};

  const matches = await probeAllProviders(name);

  let newCount = 0;
  let totalMatched = 0;

  for (const match of matches) {
    const displayName = PROVIDERS_WITH_REAL_NAMES.has(match.provider)
      ? match.jobs[0]?.company || titleCase(name)
      : titleCase(name);
    const filtered = match.jobs.filter((job) => matchesTitleFilter(job.title, titleFilter));
    totalMatched += filtered.length;

    newCount += mergeJobs(filtered.map((job) => ({ ...job, company: displayName }))).newCount;
  }

  return {
    companyName: name,
    providersFound: matches.map((m) => m.provider),
    totalMatched,
    newCount,
  };
}
