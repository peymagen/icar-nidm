import { test } from "node:test";
import assert from "node:assert/strict";
import { animalToMeta } from "./animal.ts";
import type { AnimalMetaInput } from "./types.ts";

const base: AnimalMetaInput = {
  id: 42, title: "Sahiwal Cow", title_hi: "साहीवाल गाय",
  animal_type: "cow", breed: "Sahiwal", age_years: 4, age_months: 6,
  milk_yield_day: 14, calvings: 3, ndri_pure_breed: 1, price: 95000,
  district: "Karnal", state: "Haryana", photo_url: "/assets/img/cow-sahiwal.jpg",
};

test("animal EN: title, product type, structured description", () => {
  const m = animalToMeta(base, "en");
  assert.equal(m.title, "Sahiwal Cow · DHENUHAAT");
  assert.equal(m.canonicalPath, "/animals/42");
  assert.equal(m.ogType, "product");
  assert.equal(m.locale, "en_IN");
  assert.equal(m.price, 95000);
  assert.ok(m.description.includes("14 L/day milk yield"));
  assert.ok(m.description.includes("NDRI breed-purity certified"));
  assert.ok(m.description.includes("₹95,000"));
  assert.ok(m.description.includes("Karnal, Haryana"));
  assert.ok(m.description.endsWith("ICAR-NDRI dairy marketplace."));
});

test("animal HI: uses title_hi and localized labels; breed/place stay as stored", () => {
  const m = animalToMeta(base, "hi");
  assert.equal(m.title, "साहीवाल गाय · धेनुहाट");
  assert.equal(m.locale, "hi_IN");
  assert.ok(m.description.includes("ली/दिन दूध"));
  assert.ok(m.description.includes("एनडीआरआई नस्ल-शुद्धता प्रमाणित"));
  assert.ok(m.description.includes("Sahiwal")); // breed unchanged
  assert.ok(m.description.includes("Karnal, Haryana")); // place unchanged
});

test("animal defaults: no title → breed+type; no photo → type default image", () => {
  const m = animalToMeta({ id: 7, animal_type: "buffalo", breed: "Murrah", age_years: 5, milk_yield_day: 11, price: 120000, state: "Punjab" }, "en");
  assert.equal(m.title, "Murrah Buffalo · DHENUHAAT");
  assert.equal(m.image, "/assets/img/buffalo-murrah.jpg");
});

test("animal: absolute photo_url passes through as image", () => {
  const m = animalToMeta({ ...base, photo_url: "https://cdn.example/a.jpg" }, "en");
  assert.equal(m.image, "https://cdn.example/a.jpg");
});

test("animal: output is RAW (escaping is the renderer's job)", () => {
  const m = animalToMeta({ id: 9, title: `"><b>x</b>`, animal_type: "cow", breed: "Gir", price: 1 }, "en");
  assert.ok(m.title.includes(`"><b>x</b>`)); // not pre-escaped
});
