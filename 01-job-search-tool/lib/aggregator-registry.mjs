import { searchJobs as searchArbeitnow } from "../providers/arbeitnow.mjs";
import { searchJobs as searchRemotive } from "../providers/remotive.mjs";
import { searchJobs as searchRemoteok } from "../providers/remoteok.mjs";
import { searchJobs as searchAdzuna } from "../providers/adzuna.mjs";
import { searchJobs as searchJooble } from "../providers/jooble.mjs";
import { searchJobs as searchEures } from "../providers/eures.mjs";
import { searchJobs as searchArbeitsagentur } from "../providers/arbeitsagentur.mjs";

// Unlike providers/*.mjs (which probe one company's board by slug), these
// take a { keywords, location, country, countryCode } query and search across
// many employers at once. They're wired separately in lib/aggregate-search.mjs.
export const AGGREGATORS = {
  arbeitnow: searchArbeitnow,
  remotive: searchRemotive,
  remoteok: searchRemoteok,
  adzuna: searchAdzuna,
  jooble: searchJooble,
  eures: searchEures,
  arbeitsagentur: searchArbeitsagentur,
};

// Providers that need an API key (env var) before they can return results.
export const AGGREGATOR_REQUIRED_ENV = {
  adzuna: ["ADZUNA_APP_ID", "ADZUNA_APP_KEY"],
  jooble: ["JOOBLE_API_KEY"],
};

// Adzuna and EURES are queried once per configured country code; the others
// run once (globally or per keyword) regardless of the country list.
export const AGGREGATORS_BY_COUNTRY = new Set(["adzuna", "eures"]);
