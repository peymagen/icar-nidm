import { test } from "node:test";
import assert from "node:assert/strict";
import { pickLang, truncate, absoluteUrl, formatINR, typeLabel, localeFor } from "./l10n.ts";

test("pickLang: explicit query wins over header", () => {
  assert.equal(pickLang("hi", "en-US,en;q=0.9"), "hi");
  assert.equal(pickLang("en", "hi-IN"), "en");
});

test("pickLang: falls back to Accept-Language", () => {
  assert.equal(pickLang(null, "hi-IN,hi;q=0.9,en;q=0.8"), "hi");
  assert.equal(pickLang(undefined, "en-GB,en"), "en");
});

test("pickLang: default en; ignores junk explicit", () => {
  assert.equal(pickLang(null, ""), "en");
  assert.equal(pickLang("fr", "fr-FR"), "en");
});

test("truncate: respects budget and adds ellipsis", () => {
  assert.equal(truncate("hello", 10), "hello");
  const t = truncate("abcdefghij", 5);
  assert.equal(t.length, 5);
  assert.ok(t.endsWith("…"));
});

test("absoluteUrl: joins root-relative, passes absolute through", () => {
  assert.equal(absoluteUrl("https://x.in", "/a/b.jpg"), "https://x.in/a/b.jpg");
  assert.equal(absoluteUrl("https://x.in/", "a.jpg"), "https://x.in/a.jpg");
  assert.equal(absoluteUrl("https://x.in", "https://cdn.example/c.jpg"), "https://cdn.example/c.jpg");
});

test("formatINR / typeLabel / localeFor", () => {
  assert.equal(formatINR(95000), "₹95,000");
  assert.equal(typeLabel("buffalo", "en"), "Buffalo");
  assert.equal(typeLabel("buffalo", "hi"), "भैंस");
  assert.equal(typeLabel(undefined, "en"), "Cow");
  assert.equal(localeFor("hi"), "hi_IN");
});
