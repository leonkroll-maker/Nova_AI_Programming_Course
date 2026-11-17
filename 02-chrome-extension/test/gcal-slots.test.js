import { test } from "node:test";
import assert from "node:assert/strict";
import { findFreeSlot } from "../js/gcal.js";

const at = (h, m = 0) => new Date(2026, 0, 15, h, m);
const ev = (sh, eh, extra = {}) => ({
  start: at(sh).toISOString(), end: at(eh).toISOString(), allDay: false, ...extra,
});

test("empty day: slot starts at 09:00 when it is earlier", () => {
  const slot = findFreeSlot([], at(7), 90);
  assert.equal(slot.start.getTime(), at(9).getTime());
  assert.equal(slot.end.getTime(), at(10, 30).getTime());
});

test("starts at 'now' when later than 09:00", () => {
  const slot = findFreeSlot([], at(11, 15), 90);
  assert.equal(slot.start.getTime(), at(11, 15).getTime());
});

test("skips busy blocks that leave too small a gap", () => {
  const slot = findFreeSlot([ev(9, 10), ev(11, 12)], at(8), 90);
  assert.equal(slot.start.getTime(), at(12).getTime());
});

test("takes a big enough gap before a block", () => {
  const slot = findFreeSlot([ev(11, 12)], at(8), 90);
  assert.equal(slot.start.getTime(), at(9).getTime());
});

test("a gap shorter than the full duration is rejected", () => {
  // 60 minute gap only (09:00-10:00 free, then busy until 18:00)
  assert.equal(findFreeSlot([ev(10, 18)], at(8), 90), null);
});

test("ignores all-day events", () => {
  const allDay = { start: "2026-01-15", end: "2026-01-16", allDay: true };
  assert.ok(findFreeSlot([allDay], at(8), 90));
});

test("returns null when too late in the day", () => {
  assert.equal(findFreeSlot([], at(17), 90), null);
});

test("handles overlapping and unsorted events", () => {
  const slot = findFreeSlot([ev(11, 13), ev(9, 12)], at(8), 90);
  assert.equal(slot.start.getTime(), at(13).getTime());
});
