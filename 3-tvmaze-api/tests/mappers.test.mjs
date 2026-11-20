import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  episodeCode, groupBySeason, seasonAverages, episodeRatings, distribution, groupByAirtime, parseWatchlist,
} from "../public/js/mappers.mjs";

const load = (name) => JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), "utf8"));
const episodes = load("episodes.json"); // trimmed real response of /shows/169/episodes
const schedule = load("schedule.json"); // trimmed real response of /schedule

test("episodeCode pads season and number, specials become SP", () => {
  assert.equal(episodeCode({ season: 1, number: 2 }), "S01E02");
  assert.equal(episodeCode({ season: 3, number: null }), "S03ESP");
});

test("groupBySeason keeps every episode", () => {
  const groups = groupBySeason(episodes);
  const total = Object.values(groups).reduce((n, list) => n + list.length, 0);
  assert.equal(total, episodes.length);
  assert.deepEqual(Object.keys(groups).sort(), ["1", "2"]);
});

test("seasonAverages computes rounded averages in season order", () => {
  const avgs = seasonAverages(episodes);
  assert.deepEqual(avgs.map((a) => a.season), [1, 2]);
  for (const a of avgs) assert.ok(a.avg >= 0 && a.avg <= 10, `avg ${a.avg} in range`);
  assert.equal(seasonAverages([{ season: 1, rating: { average: null } }])[0].avg, null);
  assert.equal(seasonAverages([{ season: 1, rating: { average: 8 } }, { season: 1, rating: { average: 9 } }])[0].avg, 8.5);
});

test("episodeRatings skips specials", () => {
  const list = episodeRatings([{ season: 1, number: 1, rating: { average: 7 } }, { season: 1, number: null, rating: { average: 9 } }]);
  assert.deepEqual(list, [{ label: "S01E01", rating: 7 }]);
});

test("distribution counts arrays and strings, sorted by count then label", () => {
  const rows = distribution([{ g: ["Drama", "Crime"] }, { g: ["Drama"] }, { g: [] }], (x) => x.g);
  assert.deepEqual(rows, [{ label: "Drama", count: 2 }, { label: "Crime", count: 1 }]);
  assert.deepEqual(distribution([{ s: "Ended" }, { s: "Ended" }, { s: "Running" }], (x) => x.s)[0], { label: "Ended", count: 2 });
});

test("groupByAirtime sorts by time and puts missing times last", () => {
  const slots = groupByAirtime(schedule);
  const times = slots.map((s) => s.time);
  const sorted = [...times].filter(Boolean).sort();
  assert.deepEqual(times.filter(Boolean), sorted);
  if (times.includes("")) assert.equal(times.at(-1), "");
  assert.equal(slots.reduce((n, s) => n + s.items.length, 0), schedule.length);
  assert.equal(groupByAirtime([{ airtime: "" }, { airtime: "20:00" }])[1].time, "");
});

test("parseWatchlist accepts a valid export and drops bad entries", () => {
  const text = JSON.stringify({
    shows: { 1: { name: "A", genres: ["Drama", 5], rating: 8 }, x: { name: "bad id" }, 2: { nope: true } },
    seen: { 1: [10, "x", 11], 2: [1] },
  });
  const { shows, seen } = parseWatchlist(text);
  assert.deepEqual(Object.keys(shows), ["1"]);
  assert.deepEqual(shows[1].genres, ["Drama"]);
  assert.deepEqual(seen, { 1: [10, 11] });
});

test("parseWatchlist rejects invalid files", () => {
  assert.throws(() => parseWatchlist("not json"));
  assert.throws(() => parseWatchlist(JSON.stringify({ shows: [] })));
  assert.throws(() => parseWatchlist("null"));
});
