import { readFile } from "node:fs/promises";
import yaml from "js-yaml";
import { matchesTitleFilter } from "./filter.mjs";
import { mergeJobs } from "./store.mjs";
import { PROVIDERS, PROVIDER_PROBE_ORDER } from "./providers-registry.mjs";

function slugToName(slug) {
  return slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

// A config entry can be a plain slug string (provider auto-detected by probing
// each ATS in turn) or an object with an explicit provider/slug/name.
async function resolveCompany(entry) {
  const slug = typeof entry === "string" ? entry : entry.slug;
  const explicitName = typeof entry === "string" ? null : entry.name;
  const providersToTry = typeof entry === "string" || !entry.provider
    ? PROVIDER_PROBE_ORDER
    : [entry.provider];

  for (const providerName of providersToTry) {
    const fetchJobs = PROVIDERS[providerName];
    if (!fetchJobs) {
      console.error(`Unknown provider "${providerName}" for slug "${slug}"`);
      continue;
    }
    const jobs = await fetchJobs(slug);
    if (jobs === null) continue; // slug not found on this provider, try the next one

    const derivedName = providerName === "greenhouse" ? jobs[0]?.company : null;
    const name = explicitName || derivedName || slugToName(slug);
    return { slug, provider: providerName, name, jobs };
  }
  return null;
}

export async function runScan() {
  const configRaw = await readFile(new URL("../config.yml", import.meta.url), "utf-8");
  const config = yaml.load(configRaw);
  const companies = config.companies || [];
  const titleFilter = config.title_filter || {};

  let newCount = 0;

  for (const entry of companies) {
    const resolved = await resolveCompany(entry);
    if (!resolved) {
      const slug = typeof entry === "string" ? entry : entry.slug;
      console.error(`Could not find "${slug}" on any known provider (${PROVIDER_PROBE_ORDER.join("/")}) — skipping`);
      continue;
    }

    const { name, jobs } = resolved;
    const filtered = jobs.filter((job) => matchesTitleFilter(job.title, titleFilter));

    newCount += mergeJobs(filtered.map((job) => ({ ...job, company: name }))).newCount;
  }

  const { totalCount } = mergeJobs([]);
  console.log(`${newCount} new jobs found across ${companies.length} companies`);
  return { newCount, totalCount };
}

const isMain = process.argv[1] === new URL(import.meta.url).pathname;
if (isMain) {
  runScan().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
