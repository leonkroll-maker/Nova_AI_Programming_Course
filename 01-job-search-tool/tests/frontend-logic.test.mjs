import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreRelevance } from "../public/rank.mjs";
import { deriveSeniority } from "../public/seniority.mjs";
import { escapeHtml, safeUrl } from "../public/util.mjs";
import { filterSavedJobs } from "../public/saved-jobs.mjs";

test("relevance: title beats company beats description", () => {
  const inTitle = { title: "Python Developer", company: "Acme", description: "" };
  const inCompany = { title: "Engineer", company: "Python GmbH", description: "" };
  const inDescription = { title: "Engineer", company: "Acme", description: "We use Python daily" };
  const none = { title: "Engineer", company: "Acme", description: "Java only" };
  const score = (job) => scoreRelevance(job, "python");
  assert.ok(score(inTitle) > score(inCompany));
  assert.ok(score(inCompany) > score(inDescription));
  assert.ok(score(inDescription) > score(none));
  assert.equal(score(none), 0);
});

test("relevance: empty query scores zero and regex characters are treated literally", () => {
  assert.equal(scoreRelevance({ title: "C++ Developer" }, ""), 0);
  assert.ok(scoreRelevance({ title: "C++ Developer" }, "c++") > 0);
});

test("seniority is derived from English and German title wording", () => {
  const cases = {
    "Praktikum Softwareentwicklung (m/w/d)": "internship",
    "Software Engineering Internship": "internship",
    "Werkstudent Data": "internship",
    "Junior Backend Developer": "entry",
    "Graduate Software Engineer": "entry",
    "Senior Engineer": "senior",
    "Head of Engineering": "lead",
    "Software Engineer": "unknown",
    "": "unknown",
  };
  for (const [title, level] of Object.entries(cases)) assert.equal(deriveSeniority(title), level, title);
  assert.equal(deriveSeniority(undefined), "unknown");
});

test("escapeHtml escapes markup characters", () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  assert.equal(escapeHtml(null), "");
});

test("safeUrl only lets http(s) through", () => {
  assert.equal(safeUrl("https://example.com/jobs/1?x=1"), "https://example.com/jobs/1?x=1");
  assert.equal(safeUrl("http://example.com/"), "http://example.com/");
  assert.equal(safeUrl("javascript:alert(1)"), "#");
  assert.equal(safeUrl("data:text/html,<script>alert(1)</script>"), "#");
  assert.equal(safeUrl("not a url"), "#");
  assert.equal(safeUrl(undefined), "#");
});

test("filterSavedJobs matches title or company", () => {
  const jobs = [{ title: "Backend", company: "Acme" }, { title: "Design", company: "Globex" }];
  assert.equal(filterSavedJobs("acm", jobs).length, 1);
  assert.equal(filterSavedJobs("", jobs).length, 2);
});
