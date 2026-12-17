import { test } from "node:test";
import assert from "node:assert/strict";
import { certificateToMeta } from "./certificate.ts";

const issued = {
  id: 1, status: "issued", certificate_no: "NDRI/BP/2025/KNL-08492",
  animal_name: "Purebred Sahiwal Dairy Cow", breed: "Sahiwal",
  ear_tag: "HR-KNL-4092", valid_till: "2027-10-22",
};

test("cert issued EN: rich verification card", () => {
  const m = certificateToMeta(issued, "en");
  assert.ok(m.title.startsWith("NDRI Breed Purity Certificate · Purebred Sahiwal Dairy Cow"));
  assert.ok(m.description.includes("Certificate No. NDRI/BP/2025/KNL-08492"));
  assert.ok(m.description.includes("ear tag HR-KNL-4092"));
  assert.ok(m.description.includes("issued by ICAR-NDRI, Karnal"));
  assert.equal(m.canonicalPath, "/certificates/1");
  assert.equal(m.ogType, "website");
});

test("cert issued HI: localized labels + Hindi brand", () => {
  const m = certificateToMeta(issued, "hi");
  assert.ok(m.title.includes("एनडीआरआई नस्ल शुद्धता प्रमाणपत्र"));
  assert.ok(m.title.endsWith("धेनुहाट"));
  assert.ok(m.description.includes("प्रमाणपत्र क्रमांक"));
  assert.ok(m.description.includes("तक वैध"));
  assert.equal(m.locale, "hi_IN");
});

for (const status of ["applied", "submitted", "under_process", "rejected"]) {
  test(`cert ${status}: neutral card, no status/applicant leak`, () => {
    const m = certificateToMeta(
      { id: 5, status, certificate_no: null, animal_name: "Secret Applicant Cow", breed: "Gir" },
      "en",
    );
    const blob = JSON.stringify(m).toLowerCase();
    assert.ok(!blob.includes("reject"));
    assert.ok(!blob.includes("secret applicant")); // applicant's animal name not exposed
    assert.ok(!blob.includes(status)); // status word not broadcast
    assert.equal(m.title, "NDRI Breed Purity Certification · DHENUHAAT");
  });
}

test("cert issued but missing certificate_no → treated as not-yet-issued (neutral)", () => {
  const m = certificateToMeta({ id: 6, status: "issued", certificate_no: null, animal_name: "X", breed: "Sahiwal" }, "en");
  assert.equal(m.title, "NDRI Breed Purity Certification · DHENUHAAT");
});
