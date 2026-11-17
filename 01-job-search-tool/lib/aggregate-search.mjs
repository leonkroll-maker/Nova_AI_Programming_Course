import { readFile } from "node:fs/promises";
import yaml from "js-yaml";
import { matchesTitleFilter } from "./filter.mjs";
import { mergeJobs } from "./store.mjs";
import {
  AGGREGATORS,
  AGGREGATOR_REQUIRED_ENV,
  AGGREGATORS_BY_COUNTRY,
} from "./aggregator-registry.mjs";

// Providers with no keyword search param (arbeitnow, remoteok) return their
// whole feed regardless of `keywords` — calling them once is enough, the
// caller's title_filter does the matching. Providers with a search param
// (remotive, jooble, eures) are called once per configured keyword.
// Adzuna additionally requires one call per country (its API is per-country).
const KEYWORDLESS_PROVIDERS = new Set(["arbeitnow", "remoteok"]);

function missingEnvVars(providerName) {
  const required = AGGREGATOR_REQUIRED_ENV[providerName] || [];
  return required.filter((name) => !process.env[name]);
}

// Keywordless providers return their whole feed regardless of `keywords`
// (see note above), which is fine for the config-driven batch search where
// `title_filter` alone does the narrowing. For an ad-hoc single-query search
// (e.g. from the unified search bar) that whole feed would otherwise show up
// as "matches" for any query — so require the query to actually appear in
// the job's title or company name.
function matchesAdHocKeywords(job, keywords) {
  const haystack = `${job.title} ${job.company}`.toLowerCase();
  return keywords.some((k) => haystack.includes(k.toLowerCase()));
}

async function collectJobs(providerName, searchFn, { keywords, countries, location }) {
  const jobs = [];

  if (KEYWORDLESS_PROVIDERS.has(providerName)) {
    jobs.push(...(await searchFn()));
    return jobs;
  }

  if (AGGREGATORS_BY_COUNTRY.has(providerName)) {
    for (const country of countries.length ? countries : [null]) {
      if (!country) continue;
      for (const keyword of keywords.length ? keywords : [""]) {
        jobs.push(...(await searchFn({ keywords: keyword, location, country })));
      }
    }
    return jobs;
  }

  for (const keyword of keywords.length ? keywords : [""]) {
    jobs.push(...(await searchFn({ keywords: keyword, location, countryCode: null })));
  }
  return jobs;
}

export async function runAggregateSearch(overrides = {}) {
  const configRaw = await readFile(new URL("../config.yml", import.meta.url), "utf-8");
  const config = yaml.load(configRaw);
  const searchConfig = config.search || {};
  const titleFilter = config.title_filter || {};

  const isAdHoc = overrides.keywords !== undefined;
  const keywords = overrides.keywords ?? searchConfig.keywords ?? [];
  const countries = overrides.countries ?? searchConfig.countries ?? [];
  const location = overrides.location ?? searchConfig.location ?? "";
  const enabledProviders = overrides.providers ?? searchConfig.providers ?? Object.keys(AGGREGATORS);

  let newCount = 0;
  const providersRun = [];
  const providersSkipped = [];

  for (const providerName of enabledProviders) {
    const searchFn = AGGREGATORS[providerName];
    if (!searchFn) {
      console.error(`Unknown aggregator provider "${providerName}" — skipping`);
      continue;
    }

    const missing = missingEnvVars(providerName);
    if (missing.length) {
      providersSkipped.push({ provider: providerName, reason: `missing env: ${missing.join(", ")}` });
      continue;
    }

    const jobs = await collectJobs(providerName, searchFn, { keywords, countries, location });
    const keywordMatched = isAdHoc && KEYWORDLESS_PROVIDERS.has(providerName) && keywords.length
      ? jobs.filter((job) => matchesAdHocKeywords(job, keywords))
      : jobs;
    // The config's positive/negative title_filter only makes sense for the
    // config-driven batch scan (fixed keyword list) — an ad-hoc user query is
    // already scoped by the provider's own keyword param / matchesAdHocKeywords,
    // so re-applying the engineering-only whitelist here would silently drop
    // legitimate results for any non-"Engineer"/"Developer" search.
    const filtered = isAdHoc
      ? keywordMatched
      : keywordMatched.filter((job) => matchesTitleFilter(job.title, titleFilter));

    newCount += mergeJobs(filtered).newCount;
    providersRun.push({ provider: providerName, matched: filtered.length });
  }

  const { totalCount } = mergeJobs([]);
  console.log(`${newCount} new jobs found across ${providersRun.length} job board(s)`);
  return { newCount, totalCount, providersRun, providersSkipped };
}

const isMain = process.argv[1] === new URL(import.meta.url).pathname;
if (isMain) {
  runAggregateSearch().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
