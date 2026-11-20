import { test } from "node:test";
import assert from "node:assert/strict";
import { fitSize, isSafeImageUrl } from "../js/background-image.js";

test("fitSize downscales the longer side to 1920 and keeps the ratio", () => {
  assert.deepEqual(fitSize(3840, 2160), { width: 1920, height: 1080 });
  assert.deepEqual(fitSize(2000, 4000, 1000), { width: 500, height: 1000 });
});

test("fitSize never upscales", () => {
  assert.deepEqual(fitSize(800, 600), { width: 800, height: 600 });
});

test("isSafeImageUrl only accepts base64 image data-URLs", () => {
  assert.ok(isSafeImageUrl("data:image/jpeg;base64,AAAA"));
  assert.ok(!isSafeImageUrl('https://x.com/a.png'));
  assert.ok(!isSafeImageUrl('data:image/jpeg;base64,AA");background:red;("'));
  assert.ok(!isSafeImageUrl(undefined));
});
