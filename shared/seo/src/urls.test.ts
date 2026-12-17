import { test } from "node:test";
import assert from "node:assert/strict";
import { langUrl, hreflangAlternates } from "./urls.ts";

const O = "https://dhenuhaat.ndri.res.in";

test("langUrl: en is bare, hi carries ?lang=hi", () => {
  assert.equal(langUrl(O, "/animals/42", "en"), "https://dhenuhaat.ndri.res.in/animals/42");
  assert.equal(langUrl(O, "/animals/42", "hi"), "https://dhenuhaat.ndri.res.in/animals/42?lang=hi");
});

test("hreflangAlternates: en-IN, hi-IN (?lang=hi), x-default", () => {
  const a = hreflangAlternates(O, "/buy-animals");
  assert.deepEqual(a, [
    { hreflang: "en-IN", href: "https://dhenuhaat.ndri.res.in/buy-animals" },
    { hreflang: "hi-IN", href: "https://dhenuhaat.ndri.res.in/buy-animals?lang=hi" },
    { hreflang: "x-default", href: "https://dhenuhaat.ndri.res.in/buy-animals" },
  ]);
});
