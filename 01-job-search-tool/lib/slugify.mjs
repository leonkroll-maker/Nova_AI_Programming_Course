// Common legal-entity suffixes that real ATS slugs almost never include
// (e.g. "SAP SE" -> slug "sap", "Käfer GmbH" -> slug "kaefer").
const LEGAL_SUFFIXES = [
  "gmbh & co kg", "gmbh and co kg",
  "gmbh", "ag", "se", "kg", "ug", "mbh",
  "inc", "incorporated", "corp", "corporation", "ltd", "llc", "plc", "co",
  "group", "holding", "holdings",
  "deutschland", "germany", "europe",
];

function transliterateUmlauts(str) {
  return str
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

function stripLegalSuffix(lower) {
  let stripped = lower;
  let changed = true;
  while (changed) {
    changed = false;
    for (const suffix of LEGAL_SUFFIXES) {
      const re = new RegExp(`[\\s.,-]+${suffix}$`, "i");
      if (re.test(stripped)) {
        stripped = stripped.replace(re, "").trim();
        changed = true;
      }
    }
  }
  return stripped;
}

function toCandidates(lower) {
  const hyphenated = lower.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const noSeparator = lower.replace(/[^a-z0-9]+/g, "");
  const underscored = lower.replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return [hyphenated, noSeparator, underscored, lower];
}

// Turns free text like "BMW Group" into ordered, deduped slug candidates to
// try against each ATS provider: hyphenated, no-separator, underscored, and
// the raw lowercased trim (some real slugs are literally spaced/odd) — plus
// umlaut-transliterated and legal-suffix-stripped variants, since real ATS
// slugs rarely include a trailing "GmbH"/"SE"/"Inc" or raw umlauts.
export function generateSlugCandidates(name) {
  const lower = name.trim().toLowerCase();
  const transliterated = transliterateUmlauts(lower);
  const suffixStripped = stripLegalSuffix(lower);
  const suffixStrippedTransliterated = transliterateUmlauts(suffixStripped);

  const candidates = [
    ...toCandidates(lower),
    ...toCandidates(transliterated),
    ...toCandidates(suffixStripped),
    ...toCandidates(suffixStrippedTransliterated),
  ];

  return [...new Set(candidates)].filter(Boolean);
}
