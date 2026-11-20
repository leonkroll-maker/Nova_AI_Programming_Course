import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dateKey, localHourNumber, quoteIndex } from "../js/dates.js";

const quotes = JSON.parse(readFileSync(new URL("../data/quotes.json", import.meta.url)));

test("dateKey uses the local date with zero padding", () => {
  assert.equal(dateKey(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
});

test("quote index is stable within an hour and changes at the full hour", () => {
  const a = quoteIndex(new Date(2026, 5, 1, 10, 0), quotes.length);
  const b = quoteIndex(new Date(2026, 5, 1, 10, 59), quotes.length);
  const c = quoteIndex(new Date(2026, 5, 1, 11, 0), quotes.length);
  assert.equal(a, b);
  assert.equal(c, (a + 1) % quotes.length);
});

test("hour number increases by 24 per day", () => {
  const d1 = localHourNumber(new Date(2026, 5, 1, 8));
  const d2 = localHourNumber(new Date(2026, 5, 2, 8));
  assert.equal(d2 - d1, 24);
});

test("quotes.json holds 50 unique, well-formed quotes", () => {
  assert.equal(quotes.length, 50);
  assert.equal(new Set(quotes.map((q) => q.text)).size, 50);
  for (const q of quotes) {
    assert.ok(typeof q.text === "string" && q.text.length > 5);
    assert.ok(q.author === null || (typeof q.author === "string" && q.author.length > 2));
  }
});
