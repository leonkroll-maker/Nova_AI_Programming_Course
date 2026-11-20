import { test } from "node:test";
import assert from "node:assert/strict";
import { htmlToText, joinDescription, MAX_DESCRIPTION_CHARS } from "../lib/html-text.mjs";

test("strips tags, keeps paragraph and list structure, decodes entities", () => {
  const text = htmlToText("<h2>About</h2><p>We build &amp; ship</p><ul><li>Python</li><li>SQL</li></ul>");
  assert.match(text, /About\nWe build & ship/);
  assert.match(text, /• Python\n• SQL/);
  assert.doesNotMatch(text, /</);
});

test("handles entity-escaped HTML (Greenhouse style)", () => {
  const text = htmlToText("&lt;div&gt;&lt;p&gt;Requirements: &lt;strong&gt;TypeScript&lt;/strong&gt;&lt;/p&gt;&lt;/div&gt;");
  assert.equal(text, "Requirements: TypeScript");
});

test("removes script and style blocks entirely", () => {
  assert.equal(htmlToText("<style>p{color:red}</style><p>Hello</p><script>alert(1)</script>"), "Hello");
});

test("decodes numeric entities and ignores invalid ones", () => {
  assert.equal(htmlToText("caf&#233; &#x41; &#99999999; &unknown;"), "café A &#99999999; &unknown;");
});

test("returns null for empty or non-string input", () => {
  assert.equal(htmlToText(""), null);
  assert.equal(htmlToText("   <p> </p> "), null);
  assert.equal(htmlToText(undefined), null);
  assert.equal(htmlToText(42), null);
});

test("caps very long descriptions", () => {
  assert.equal(htmlToText("a".repeat(MAX_DESCRIPTION_CHARS + 500)).length, MAX_DESCRIPTION_CHARS);
});

test("joinDescription merges parts and skips empty ones", () => {
  assert.equal(joinDescription("<p>One</p>", null, "", "<p>Two</p>"), "One\n\nTwo");
  assert.equal(joinDescription(null, ""), null);
});
