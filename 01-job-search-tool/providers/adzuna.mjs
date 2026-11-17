import { DEFAULT_HEADERS } from "../lib/http.mjs";
import { htmlToText } from "../lib/html-text.mjs";

// Adzuna requires a free app_id/app_key pair (developer.adzuna.com) and is
// queried per country (ISO 2-letter code, e.g. "de", "fr", "nl"). Free tier
// is ~1000 calls/month, so the caller should keep keyword×country combos small.
const RESULTS_PER_PAGE = 50;
const MAX_PAGES = 5;

// Adzuna doesn't return a currency field directly — derive it from the
// per-country endpoint we already call.
const CURRENCY_BY_COUNTRY = {
  gb: "GBP", us: "USD", de: "EUR", fr: "EUR", nl: "EUR", ca: "CAD",
  au: "AUD", in: "INR", br: "BRL", pl: "PLN", za: "ZAR", ru: "RUB",
  sg: "SGD", mx: "MXN", it: "EUR", at: "EUR",
};

function mapEmploymentType(job) {
  if (job.contract_time === "full_time") return "full_time";
  if (job.contract_time === "part_time") return "part_time";
  if (job.contract_type === "contract") return "contract";
  return null;
}

export async function searchJobs({ keywords, location, country } = {}) {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;
  if (!appId || !appKey) {
    console.error("[adzuna] ADZUNA_APP_ID/ADZUNA_APP_KEY not set — skipping");
    return [];
  }
  if (!country) {
    console.error("[adzuna] no country code given — skipping");
    return [];
  }

  const jobs = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const url = new URL(`https://api.adzuna.com/v1/api/jobs/${country}/search/${page}`);
    url.searchParams.set("app_id", appId);
    url.searchParams.set("app_key", appKey);
    url.searchParams.set("results_per_page", String(RESULTS_PER_PAGE));
    url.searchParams.set("content-type", "application/json");
    if (keywords) url.searchParams.set("what", keywords);
    if (location) url.searchParams.set("where", location);

    try {
      const res = await fetch(url, { headers: DEFAULT_HEADERS });
      if (!res.ok) {
        console.error(`[adzuna:${country}] HTTP ${res.status} on page ${page}`);
        break;
      }
      const data = await res.json();
      const batch = data.results || [];
      if (batch.length === 0) break;
      for (const job of batch) {
        jobs.push({
          id: job.redirect_url,
          title: job.title,
          company: job.company?.display_name || "Unknown",
          location: job.location?.display_name || "",
          url: job.redirect_url,
          postedAt: job.created || null,
          source: "adzuna",
          employmentType: mapEmploymentType(job),
          description: htmlToText(job.description), // Adzuna only returns a ~500 character excerpt
          salaryMin: job.salary_min ?? null,
          salaryMax: job.salary_max ?? null,
          salaryCurrency: job.salary_min || job.salary_max ? CURRENCY_BY_COUNTRY[country] || null : null,
        });
      }
      if (batch.length < RESULTS_PER_PAGE) break;
    } catch (err) {
      console.error(`[adzuna:${country}] fetch failed on page ${page}: ${err.message}`);
      break;
    }
  }
  return jobs;
}
