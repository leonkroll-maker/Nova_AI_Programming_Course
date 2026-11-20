import { test } from "node:test";
import assert from "node:assert/strict";
import { useTempDb, sampleJob } from "./helpers.mjs";

useTempDb();
const { db } = await import("../lib/db.mjs");
const { mergeJobs, listJobsForUser, getJobForUser, setUserJobStatus } = await import("../lib/store.mjs");
const { saveBookmark, removeBookmark, listBookmarks, isBookmarked } = await import("../lib/bookmarks.mjs");
const { upsertApplication, listApplications, removeApplication, STAGES } = await import("../lib/applications.mjs");
const { createUser } = await import("../lib/users.mjs");
const { LIST_DESCRIPTION_CHARS } = await import("../lib/job-mapper.mjs");

const alice = createUser("alice@example.test", "password-alice");
const bob = createUser("bob@example.test", "password-bob");

test("mergeJobs inserts new jobs and reports counts", () => {
  const result = mergeJobs([sampleJob(1), sampleJob(2)]);
  assert.deepEqual(result, { newCount: 2, totalCount: 2 });
});

test("mergeJobs ignores known ids, duplicates inside one batch and malformed rows", () => {
  const result = mergeJobs([sampleJob(1), sampleJob(3), sampleJob(3), { id: "x" }, null, { ...sampleJob(4), title: "" }]);
  assert.equal(result.newCount, 1); // only job 3
  assert.equal(result.totalCount, 3);
});

test("mergeJobs keeps first_seen_at but fills in descriptions of known jobs later", () => {
  const before = db.prepare("SELECT first_seen_at, description FROM jobs WHERE id = ?").get(sampleJob(1).id);
  assert.equal(before.description, null);
  mergeJobs([{ ...sampleJob(1), description: "Now with a description", firstSeenAt: "2030-01-01T00:00:00Z" }]);
  const after = db.prepare("SELECT first_seen_at, description FROM jobs WHERE id = ?").get(sampleJob(1).id);
  assert.equal(after.description, "Now with a description");
  assert.equal(after.first_seen_at, before.first_seen_at);
});

test("a later fetch without description does not erase a stored one", () => {
  mergeJobs([{ ...sampleJob(1), description: null }]);
  assert.equal(getJobForUser(alice.id, sampleJob(1).id).description, "Now with a description");
});

test("list view sends an excerpt, detail view the full description", () => {
  const long = "word ".repeat(2000);
  mergeJobs([sampleJob(10, { description: long })]);
  const listed = listJobsForUser(alice.id).find((j) => j.id === sampleJob(10).id);
  assert.equal(listed.description.length, LIST_DESCRIPTION_CHARS);
  assert.equal(listed.hasDescription, true);
  assert.equal(getJobForUser(alice.id, sampleJob(10).id).description, long);
  assert.equal(listJobsForUser(alice.id).find((j) => j.id === sampleJob(2).id).hasDescription, false);
});

test("triage status is per user", () => {
  const id = sampleJob(2).id;
  setUserJobStatus(alice.id, id, "interesting");
  setUserJobStatus(bob.id, id, "discarded");
  assert.equal(getJobForUser(alice.id, id).status, "interesting");
  assert.equal(getJobForUser(bob.id, id).status, "discarded");
  setUserJobStatus(alice.id, id, "new"); // "new" clears the decision
  assert.equal(getJobForUser(alice.id, id).status, "new");
  assert.equal(getJobForUser(bob.id, id).status, "discarded");
});

test("setUserJobStatus validates input and unknown jobs", () => {
  assert.throws(() => setUserJobStatus(alice.id, sampleJob(2).id, "applied"), RangeError);
  assert.equal(setUserJobStatus(alice.id, "https://nope.test/1", "interesting"), null);
});

test("bookmarks are per user, need an existing job and carry the full description", async () => {
  assert.equal(await saveBookmark(alice.id, "https://nope.test/1"), false);
  assert.equal(await saveBookmark(alice.id, sampleJob(10).id), true);
  assert.equal(await isBookmarked(alice.id, sampleJob(10).id), true);
  assert.equal(await isBookmarked(bob.id, sampleJob(10).id), false);
  const [saved] = await listBookmarks(alice.id);
  assert.equal(saved.description.length, 10000); // not truncated like the list view
  assert.ok(saved.savedAt);
  assert.deepEqual(await listBookmarks(bob.id), []);
  await removeBookmark(alice.id, sampleJob(10).id);
  assert.deepEqual(await listBookmarks(alice.id), []);
});

test("applications: created as planned, partial updates keep other fields", () => {
  const id = sampleJob(1).id;
  const created = upsertApplication(alice.id, id);
  assert.equal(created.stage, "planned");
  assert.equal(created.notes, "");
  upsertApplication(alice.id, id, { notes: "Referral from Sam" });
  const moved = upsertApplication(alice.id, id, { stage: "applied" });
  assert.equal(moved.stage, "applied");
  assert.equal(moved.notes, "Referral from Sam");
  assert.equal(moved.job.id, id);
});

test("applications validate stage, notes and job", () => {
  const id = sampleJob(1).id;
  assert.throws(() => upsertApplication(alice.id, id, { stage: "hired" }), RangeError);
  assert.throws(() => upsertApplication(alice.id, id, { notes: "x".repeat(2001) }), RangeError);
  assert.throws(() => upsertApplication(alice.id, id, { notes: 42 }), RangeError);
  assert.equal(upsertApplication(alice.id, "https://nope.test/1", { stage: "applied" }), null);
  assert.deepEqual(STAGES, ["planned", "applied", "interview", "offer", "rejected"]);
});

test("applications are per user and removable", () => {
  const id = sampleJob(1).id;
  assert.equal(listApplications(bob.id).length, 0);
  assert.equal(listApplications(alice.id).length, 1);
  assert.equal(removeApplication(bob.id, id), false);
  assert.equal(removeApplication(alice.id, id), true);
  assert.equal(listApplications(alice.id).length, 0);
});

test("deleting a user removes their bookmarks, statuses and applications", () => {
  upsertApplication(bob.id, sampleJob(3).id, { stage: "offer" });
  setUserJobStatus(bob.id, sampleJob(3).id, "interesting");
  db.prepare("DELETE FROM users WHERE id = ?").run(bob.id);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM applications WHERE user_id = ?").get(bob.id).n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM user_job_status WHERE user_id = ?").get(bob.id).n, 0);
});
