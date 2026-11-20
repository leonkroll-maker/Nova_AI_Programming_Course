import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as greenhouse from "../providers/greenhouse.mjs";
import * as ashby from "../providers/ashby.mjs";
import * as lever from "../providers/lever.mjs";
import * as arbeitnow from "../providers/arbeitnow.mjs";
import * as remotive from "../providers/remotive.mjs";
import * as remoteok from "../providers/remoteok.mjs";
import * as recruitee from "../providers/recruitee.mjs";
import * as teamtailor from "../providers/teamtailor.mjs";

// Fixtures are trimmed copies of real API responses (see tests/fixtures).
const fixture = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), "utf-8"));

function assertValidJobs(jobs, source) {
  assert.ok(jobs.length > 0);
  for (const job of jobs) {
    assert.equal(typeof job.id, "string");
    assert.ok(job.title, "title");
    assert.match(job.url, /^https?:\/\//);
    assert.equal(job.source, source);
    assert.ok(job.description && job.description.length > 20, `${source}: description present`);
    assert.doesNotMatch(job.description, /<\/?[a-z][^>]*>/i, `${source}: description is plain text`);
    assert.doesNotMatch(job.description, /&lt;|&gt;|&quot;/, `${source}: entities are decoded`);
  }
}

test("greenhouse maps fields and decodes the escaped HTML content", () => {
  const jobs = greenhouse.mapJobs(fixture("greenhouse"), "anthropic");
  assertValidJobs(jobs, "greenhouse");
  assert.equal(jobs[0].company, "Anthropic");
  assert.equal(jobs[0].id, jobs[0].url);
});

test("ashby maps plain-text descriptions", () => {
  const jobs = ashby.mapJobs(fixture("ashby"), "ramp");
  assertValidJobs(jobs, "ashby");
  assert.equal(jobs[0].company, "ramp");
});

test("ashby falls back to descriptionHtml when no plain text is given", () => {
  const [job] = ashby.mapJobs({ jobs: [{ id: "1", title: "T", jobUrl: "https://x.test/1", descriptionHtml: "<p>Hello <b>World</b></p>" }] }, "x");
  assert.equal(job.description, "Hello World");
});

test("lever joins intro, lists and closing text", () => {
  const jobs = lever.mapJobs(fixture("lever"), "palantir");
  assertValidJobs(jobs, "lever");
  assert.ok(jobs.every((j) => typeof j.postedAt === "string" || j.postedAt === null));
});

test("arbeitnow maps remote flag, unix timestamp and description", () => {
  const jobs = fixture("arbeitnow").data.map(arbeitnow.mapJob);
  assertValidJobs(jobs, "arbeitnow");
  for (const job of jobs) assert.match(job.postedAt, /^\d{4}-\d{2}-\d{2}T/);
});

test("remotive maps fields and description", () => {
  assertValidJobs(remotive.mapJobs(fixture("remotive")), "remotive");
});

test("remoteok skips the legal-notice element and maps descriptions", () => {
  const raw = fixture("remoteok");
  const jobs = remoteok.mapJobs(raw);
  assert.equal(jobs.length, raw.length - 1);
  assertValidJobs(jobs, "remoteok");
  assert.ok(jobs.every((j) => j.remoteType === "remote"));
});

test("recruitee combines description and requirements", () => {
  const [job] = recruitee.mapJobs({
    offers: [{ careers_url: "https://acme.recruitee.com/o/dev", title: "Dev", company_name: "Acme", description: "<p>Build things</p>", requirements: "<ul><li>Node.js</li></ul>" }],
  }, "acme");
  assert.match(job.description, /Build things/);
  assert.match(job.description, /• Node\.js/);
});

test("teamtailor reads the JSON Feed content_html", () => {
  const [job] = teamtailor.mapJobs({
    items: [{ url: "https://acme.teamtailor.com/jobs/1", title: "Dev", content_html: "<p>Join us</p>", _jobposting: { hiringOrganization: { name: "Acme" } } }],
  }, "acme");
  assert.equal(job.company, "Acme");
  assert.equal(job.description, "Join us");
});

test("providers tolerate empty responses", () => {
  assert.deepEqual(greenhouse.mapJobs({}, "x"), []);
  assert.deepEqual(recruitee.mapJobs({}, "x"), []);
  assert.deepEqual(teamtailor.mapJobs({}, "x"), []);
});
