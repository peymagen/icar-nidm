import { test } from "node:test";
import assert from "node:assert/strict";
import { makeFetcher } from "./fetcher.ts";
import { makeCache } from "./cache.ts";
import { animalCacheKey } from "@dhenuhaat/seo";

const opts = (cache: ReturnType<typeof makeCache>, fetchImpl: typeof fetch) => ({
  apiBase: "http://api",
  timeoutMs: 1000,
  ttlMs: 300_000,
  negTtlMs: 30_000,
  cache,
  fetchImpl,
});

test("caches a successful row, then refetches after API-style invalidation", async () => {
  const cache = makeCache(); // in-memory
  let calls = 0;
  const fetchImpl = (async () => {
    calls++;
    return { ok: true, json: async () => ({ id: 42, title: "Sahiwal Cow", animal_type: "cow", breed: "Sahiwal", price: 1 }) };
  }) as unknown as typeof fetch;
  const f = makeFetcher(opts(cache, fetchImpl));

  const a = await f("/animals/42");
  const b = await f("/animals/42");
  assert.equal(calls, 1, "second read served from cache");
  assert.deepEqual(a, b);

  await cache.del(animalCacheKey(42)); // what the API does on a listing write
  await f("/animals/42");
  assert.equal(calls, 2, "refetched after invalidation");
});

test("caches an explicit 404 as a negative (no refetch on repeat)", async () => {
  const cache = makeCache();
  let calls = 0;
  const fetchImpl = (async () => { calls++; return { ok: false, json: async () => ({}) }; }) as unknown as typeof fetch;
  const f = makeFetcher(opts(cache, fetchImpl));

  assert.equal(await f("/animals/999"), null);
  assert.equal(await f("/animals/999"), null);
  assert.equal(calls, 1, "negative cached");
});

test("timeout / network error is NOT cached (fail-open, retried)", async () => {
  const cache = makeCache();
  let calls = 0;
  const fetchImpl = (async () => { calls++; throw new Error("boom"); }) as unknown as typeof fetch;
  const f = makeFetcher(opts(cache, fetchImpl));

  assert.equal(await f("/animals/1"), null);
  assert.equal(await f("/animals/1"), null);
  assert.equal(calls, 2, "errors are not cached");
});
