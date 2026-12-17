import { test } from "node:test";
import assert from "node:assert/strict";
import { staticToMeta } from "./static-routes.ts";

test("home: full title override, website type", () => {
  const m = staticToMeta("/", "en");
  assert.ok(m);
  assert.equal(m!.title, "DHENUHAAT · Dairy Animal E-Commerce Portal · ICAR-NDRI Karnal");
  assert.equal(m!.ogType, "website");
  assert.equal(m!.canonicalPath, "/");
});

test("named route: '<name> · <brand>', brand localizes", () => {
  assert.equal(staticToMeta("/buy-animals", "en")!.title, "Buy Dairy Animals · DHENUHAAT");
  assert.equal(staticToMeta("/buy-animals", "hi")!.title, "Buy Dairy Animals · धेनुहाट");
});

test("trailing slash is normalised", () => {
  assert.equal(staticToMeta("/faq/", "en")!.canonicalPath, "/faq");
});

test("unknown path → null", () => {
  assert.equal(staticToMeta("/nope", "en"), null);
  assert.equal(staticToMeta("/animals/1", "en"), null); // dynamic, not static
});
