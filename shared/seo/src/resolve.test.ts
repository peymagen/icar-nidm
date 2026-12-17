import { test } from "node:test";
import assert from "node:assert/strict";
import { resolveMeta } from "./resolve.ts";
import type { Fetcher } from "./types.ts";

const never: Fetcher = async () => {
  throw new Error("static routes must not fetch");
};

test("static route resolves without fetching", async () => {
  const r = await resolveMeta("/inputs", "en", never);
  assert.equal(r.notFound, false);
  assert.ok(r.meta);
  assert.ok(r.meta!.title.startsWith("Dairy Inputs"));
});

test("dynamic animal: fetches its api path and maps", async () => {
  const calls: string[] = [];
  const fetch: Fetcher = async (p) => {
    calls.push(p);
    return { id: 42, title: "Sahiwal Cow", animal_type: "cow", breed: "Sahiwal", price: 95000 };
  };
  const r = await resolveMeta("/animals/42", "en", fetch);
  assert.deepEqual(calls, ["/animals/42"]);
  assert.equal(r.label, "animal");
  assert.equal(r.meta!.ogType, "product");
  assert.equal(r.meta!.canonicalPath, "/animals/42");
});

test("dynamic certificate: issued card via fetcher", async () => {
  const fetch: Fetcher = async () => ({ id: 1, status: "issued", certificate_no: "NDRI/BP/2025/KNL-1", breed: "Gir", animal_name: "A" });
  const r = await resolveMeta("/certificates/1", "hi", fetch);
  assert.equal(r.label, "certificate");
  assert.ok(r.meta!.title.includes("एनडीआरआई"));
});

test("dynamic route, entity not found → notFound, meta null", async () => {
  const r = await resolveMeta("/animals/999", "en", async () => null);
  assert.equal(r.notFound, true);
  assert.equal(r.meta, null);
  assert.equal(r.label, "animal");
});

test("id with slash/encoding is encoded into the api path", async () => {
  let got = "";
  await resolveMeta("/animals/a b", "en", async (p) => { got = p; return null; });
  assert.equal(got, "/animals/a%20b");
});

test("no match → meta null, not notFound", async () => {
  const r = await resolveMeta("/something/else", "en", never);
  assert.equal(r.meta, null);
  assert.equal(r.notFound, false);
});
