import { test } from "node:test";
import assert from "node:assert/strict";
import { seoCacheKey, animalCacheKey, certificateCacheKey } from "./keys.ts";

test("cache keys: web (by apiPath) and API (by id) agree", () => {
  assert.equal(seoCacheKey("/animals/42"), "seo:cache:/animals/42");
  assert.equal(animalCacheKey(42), "seo:cache:/animals/42");
  assert.equal(animalCacheKey(42), seoCacheKey("/animals/42"));
  assert.equal(certificateCacheKey(1), "seo:cache:/certificates/1");
});
