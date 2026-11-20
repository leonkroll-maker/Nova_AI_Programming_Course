import { test } from "node:test";
import assert from "node:assert/strict";
import { matchesTitleFilter } from "../lib/filter.mjs";
import { generateSlugCandidates } from "../lib/slugify.mjs";

const filter = { positive: ["Engineer", "Junior", "Praktikum"], negative: ["Sales"] };

test("title filter keeps titles with a positive term, case-insensitively", () => {
  assert.equal(matchesTitleFilter("Backend ENGINEER", filter), true);
  assert.equal(matchesTitleFilter("Junior Data Analyst", filter), true);
  assert.equal(matchesTitleFilter("Praktikum Softwareentwicklung (m/w/d)", filter), true);
});

test("title filter drops titles without a positive term or with a negative term", () => {
  assert.equal(matchesTitleFilter("Office Manager", filter), false);
  assert.equal(matchesTitleFilter("Sales Engineer", filter), false);
});

test("an empty filter accepts everything", () => {
  assert.equal(matchesTitleFilter("Anything at all"), true);
  assert.equal(matchesTitleFilter("Anything at all", { positive: [], negative: [] }), true);
});

test("slug candidates strip legal suffixes and transliterate umlauts", () => {
  const sap = generateSlugCandidates("SAP SE");
  assert.ok(sap.includes("sap"), "legal suffix 'SE' is stripped");
  const kaefer = generateSlugCandidates("Käfer GmbH");
  assert.ok(kaefer.includes("kaefer"));
});

test("slug candidates are deduplicated and cover hyphenated / joined forms", () => {
  const candidates = generateSlugCandidates("Delivery Hero");
  assert.ok(candidates.includes("delivery-hero"));
  assert.ok(candidates.includes("deliveryhero"));
  assert.equal(new Set(candidates).size, candidates.length);
});
