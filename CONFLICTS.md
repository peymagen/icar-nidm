# DHENUHAAT — Conflicts & Open Issues (found while building)

Logged during development. Grouped by type. "Resolved" means I made a defensible
decision to keep moving; it still deserves your / NDRI's confirmation.

---

## A. SOW ↔ mockup contradictions (decided via your Round-1 corrections) 

1. **On-platform payments/escrow for animals — RESOLVED (removed).**
   The mockups (screens 3,4,8) built the portal into livestock money flows: NDRI treasury
   escrow, token deposits, "Release Final Escrow", DBT/PFMS payouts, sales history, live van
   tracking. The SOW explicitly says animal *payments, delivery and transactions are carried
   out directly between buyer and seller, **without involvement of the portal***. Your R1 note
   ("No sales will be on the platform") confirms this.
   → Built animals as **enquiry / lead-generation only**. No escrow, no sales history, no
   payment invoices, no live tracking anywhere in the animal flow.

2. **Invented government integrations — RESOLVED (removed).**
   Mockups asserted live PFMS, DBT, Aadhaar-INAPH linking, Parivahan / e-PashuHaat e-Transit
   passes, RTO e-Way, "National Database Synchronized", "NIC GIGW 3.0 realtime ledger". None are
   in the SOW (which names only Razorpay + "third-party services provided by NDRI") and
   presenting them as live is a credibility/impersonation risk.
   → Removed. Only **Razorpay** (subscriptions/certification/express-deal fee) and **OTP/SMS**
   remain as *integration points* — stubbed, not wired to a real gateway.

---

## B. Round-1 open questions — all decided (2026-12-14)

3. **Platform Trust Score — RESOLVED (dropped, client decision 2026-12-14).**
   Removed from the product. It had already been left out of the Figma-fidelity rebuild (§F);
   no trust-score field, badge or copy remains in the UI, API or seed data.

4. **"Gold Plan" vs "₹100 Express Animal Deal" — RESOLVED (merged, client decision 2026-12-14).**
   They are **one product: NDRI Gold = Express Animal Deal.** A seller gets Gold by paying
   `gold.price` (₹100, Admin → Site Content) or free on reaching `gold.points_threshold` (100 pts).
   While Gold is active the seller places any listing in the Express Deal with "Add to Deal" (no
   per-animal charge); a non-Gold seller pressing "Add to Deal" is taken through the ₹100 Gold
   purchase and the animal is placed immediately. The old ₹500/yr plan and the per-animal
   `express_deal` payment are gone. When Gold lapses the seller drops to Free and their animals
   leave the Deal automatically.
   Validity: **30 days** per purchase / redemption (confirmed by the client 2026-12-14;
   `gold.period_days` in Admin → Site Content).

5. **Point values per action — RESOLVED.**
   R1 fixes only: referral = **+25**, and **100 pts → free Gold**. It also says "add points on
   animals add" without a number. I used **+10 per new listing** (all three values editable in
   Admin → Site Content: `referral.points`, `listing.points`, `gold.points_threshold`).
   **Decided 2026-12-14:** when the threshold is reached the points are **redeemed** — Gold
   (= Express Animal Deal) is granted / extended for one period and the balance **resets to 0**,
   recorded as a negative ledger line. This repeats every time the threshold is reached, so Gold
   sellers keep earning towards their next free period.
   Point values stand as built: referral **+25**, new listing **+10**, threshold **100** (all editable
   in Admin → Site Content). No other action earns points.

6. **Checkout — RESOLVED (client decision 2026-12-14).**
   **The portal collects money only for NDRI Gold (= Express Animal Deal) and the Breed Purity
   Certificate fee (Razorpay).** Everything else is settled off-portal: dairy inputs are **Cash on
   Delivery or paid directly to the supplier by whatever method the supplier states** (e.g. a UPI
   QR code on the supplier's own website); animals are settled directly between buyer and seller.
   Built accordingly: the UPI / NetBanking / KCC options are gone; checkout offers **COD** or
   **"Pay the supplier directly"**, which shows each product's supplier payment instructions and
   website link (new `products.payment_info` / `supplier_url`, EN + हिन्दी, editable by admin);
   order e-mails/SMS and the FAQ / store copy say the same; existing orders with the old methods
   were migrated to "supplier". The GPS live photo stays **optional** (no instruction to the
   contrary).

7. **"Remove cart" — RESOLVED (client decision 2026-12-14: per-supplier grouping).**
   No cart page and no persistent basket. **Order Now** opens checkout with that product; on the
   checkout page the buyer can **add further items from the same supplier** (supplier account, or
   brand when no account is linked) and remove items. **One order = one supplier**, because each
   supplier delivers and collects payment separately; the API rejects mixed-supplier orders and
   stores the supplier on the order (shown on the buyer's order list). Items from another supplier
   are placed as a separate order.

8. **"Health Certificate" vs "NDRI Breed Purity Certificate" — RESOLVED (client decision 2026-12-14).**
   **The Breed Purity Certificate is the only certificate the portal issues.** The disease-free /
   health certificate from the SOW and mockups is dropped; no separate module will be built.
   Built flow: Apply → Submitted (fee paid) → Under Process → Issued → View / Download (EN/हिन्दी PDF,
   QR verification). Health information stays where it is today: free-text **vaccination** and
   **health status** fields on each listing, entered by the seller and shown as declarations, not
   as certified facts.

9. **Breed Purity Certificate — expanded to the committee-grading spec (client decisions 2026-12-15).**
   Rebuilt from the "Breed Purity Certificate" form PDF. Three points were confirmed with you:
   - **Fee ₹1,500 → ₹1,000.** The PDF's payment screen shows ₹1,000; it now overrides the earlier
     ₹1,500. Changed in `seed_content.sql` (`certificate.fee`) and applied to existing databases by an
     idempotent migration that only moves rows still at the old `1500` default, so a later admin edit in
     Site Content is preserved. Still admin-editable.
   - **Committee grade 1–5, reject retained.** The outcome is now a purity **grade 1 (lower) – 5 (highest)**
     set by the NDRI committee on issue, instead of a plain issue/reject. Reject stays for invalid or
     manipulated submissions. The grade appears on the certificate, the report and the dashboards.
   - **Full standalone application.** The applicant now enters farmer details (name + Village/VPO,
     District, State, PIN), uploads five angle photographs (Lateral/Front/Back/Udder/Ear-tag) + an optional
     video, and fills the animal particulars (type, tag **or** Aadhaar identity, breed, age, approx. weight,
     calvings, pregnancy, lactation + peak yield, in-milk/dry). It no longer requires a prior listing.
   Flow: Apply → Pay ₹1,000 → **NDRI committee review (≤10 days)** → Grading (1–5) → Certificate + evaluation
   **Report** generated. Both the certificate (Animal ID / Category / Breed / **Grade** / Date of Issue / QR)
   and the report are viewable and downloadable (EN/हिन्दी). The animal's Aadhaar, when used as the identity,
   is stored as last-4 only (same precedent as the listing form). *Note:* per the PDF disclaimer, manipulated/
   AI-generated images should lead to blacklisting — the form captures the declaration and consent, but no
   automated image-authenticity/AI-detection is implemented (manual committee review only).

---

## C. Added in the infrastructure pass (previously flagged / SOW items)

- **Captcha (SOW 1.24)** — DONE. Self-hosted SVG captcha on login + registration.
- **Login sessions** — DONE. Redis-backed server sessions with httpOnly cookies (was localStorage JWT).
- **Password hashing** — bcrypt (already in; confirmed centralised).
- **Razorpay** — wired for Express Deal (₹100), certificate fee (₹1,500) and Gold (₹500/yr).
  Add keys in `.env` to go live; mock mode auto-succeeds without keys.
- **Email (SMTP/nodemailer)** — OTP, enquiry, order and certificate-issued mails. Logs to
  console until SMTP is configured.
- **Redis** — sessions/OTP/captcha store (in-memory fallback when `REDIS_URL` is empty).
- **Admin CMS console** — user management/RBAC, certificate approvals, Latest-Updates CMS.
- **SOW info/policy pages** — Privacy, Terms, Copyright, Hyperlinking, Accessibility, Disclaimer,
  About NDRI, Contact, FAQ, Feedback, Sitemap, Help, KMS, Subscription.

## D. Still NOT built (needs more input or is ops/infra)

- **Bhashini credentials.** The ULCA/Dhruva pipeline is fully wired (see §G) but runs only once NDRI supplies
  `BHASHINI_API_KEY` / `BHASHINI_USER_ID`; until then Hindi comes from the dictionary and the seeded CMS Hindi only.
  NDRI's Hindi cell should still proofread machine output.
- **Cross-platform mobile app (Android/iOS).** SOW mandates it; this build is web-only.
- **GIGW 3.0 / STQC / SSL / VAPT + empanelled-cloud hosting + DR.** Certification/ops deliverables (NDRI to
  commission). **Code-side hardening done 2026-12-14** (see §H): security headers + HSTS + HTTPS redirect, per-IP rate
  limits, login/OTP lockout, CSRF guard, sanitised error responses, configurable admin path, skip link, dependency
  upgrades (nodemailer 10, react-router 7, zod removed), premature "GIGW compliant / Certified Portal" copy removed.
  Still required from NDRI: TLS 1.2+ configuration on the host, CERT-In empanelled VAPT, STQC CQW application.
- ~~**10-year archival, theme switching.**~~ **Built 2026-12-14** (see §I): soft-delete archive with admin restore/export
  and retention purge, dark theme toggle, scheduled maintenance job.

## E. Technical notes / assumptions
- Demo password `password1` is seeded with a real bcrypt hash; DB auto-seeds on first boot.
- The **15-day listing expiry** is enforced lazily (a sweep on each list request). Production
  should use a scheduled job (cron).
- Photos are free-licence placeholders (Unsplash / Wikimedia Commons) resized into `client/public/assets/img`; the director photo and product packshots must be replaced with NDRI media (SOW 1.2). **The official Director's Message
  (Dr. Dheer Singh) was received 2026-12-14**: full text on `/director-message` (EN + machine-assisted HI, to be proofread),
  excerpt + signature on the home page, editable in Admin → Static Pages / Site Content. The Director's photograph is
  still awaited (`director.photo` in Site Content). **The official DhenuHaat logo was received 2026-12-14** and is now used in the header, footer, sign-in / registration, About, e-mail header, favicon and touch icon (`client/public/assets/img/logo.jpg`, `logo-mark.png`, `favicon.png`). The ICAR-NDRI institutional emblem in the footer and on the certificate is still a placeholder. Product packshots are generated SVGs.
- Verified against live MySQL (AMPPS) + Redis (docker `dhenuhaat_redis`) on 2026-12-14: schema migrations, CMS seed, all API routes used by the client, and page-by-page screenshots of public, seller, buyer and certificate screens.

## F. Figma-fidelity rebuild (2026-12-14)
- The earlier client was an approximation of the mockups. It has been rebuilt page by page against the
  13 Figma screens: layout, components and the exact sampled palette (sky blue `#2ea3f2`, orange `#d98a25`,
  heading/price green `#0c4425`, page tint `#eef8ff`, chip blue `#d5edfc`, footer `#e1edf5`), Inter + Noto
  Sans Devanagari + Lora (Director's Message), tricolour stripe, inline SVG icon set.
- **Where Figma and the Round-1 corrections disagree, Round-1 wins** (Section A): no escrow/payments for
  animals, "NDRI Breed Purity Certificate" instead of health certificate, no INAPH badges / pedigree /
  trust score / live tracking, COD + no cart for inputs, KMD → KMS. Everything else follows Figma.
- **All page content now comes from MySQL** (no hard-coded copy, tiles or filter options in the UI):
  `site_content` (key/value copy EN+HI: hero, director, footer, fees, points, plans…), `research_centres`,
  `product_categories`, `breeds`, `regions`, `faqs`, `static_pages`, `kms_resources`, `animal_media`, plus
  `/api/animals/facets` for filter counts. Editable in `/ndri-console` → Site Content / Research Tiles / FAQs /
  Static Pages. New default keys added to `db/seed_content.sql` are applied on every API start
  (`INSERT IGNORE`), so admin edits are never overwritten.
- `feedback` table + `POST /api/feedback` back the Contact / Feedback forms.

## G. Hindi toggle (2026-12-14)
- The header **English / हिन्दी** toggle now translates every page. Three layers, all in MySQL:
  1. **UI dictionary** `ui_translations(en, hi)` (~900 rows, case-sensitive keys) served by `GET /api/translations`;
     every hard-coded label in the client is wrapped in `T("English text")`, which returns the Hindi row in Hindi
     mode and falls back to English when a row is missing/empty. Editable in `/ndri-console` → **Translations**
     (search, "only untranslated" filter, bulk save, add, delete); saves apply portal-wide immediately.
  2. **CMS rows** keep their own Hindi columns (`site_content.v_hi`, `static_pages.body_hi`, `faqs.*_hi`,
     `products.name_hi/description_hi/unit_hi`, `product_categories.description_hi`, `animals.description_hi`,
     enquiry/listing titles via `title_hi`) rendered through `pick(row, field)`.
  3. Dates use the `hi-IN` locale; parenthetical Hindi annotations (`.hi-annot`) are hidden in Hindi mode.
- Defaults live in `server/db/seed_hi.sql`, generated by `node server/db/i18n/gen.js` from `i18n/dict.js`.
  The seed is idempotent (`INSERT IGNORE` / fill-only-if-empty) and applied on every API start, so admin edits win.
- **Review needed:** the Hindi strings were machine-authored for the prototype; NDRI's Hindi cell should proofread
  them in the Translations tab before production.
- **Bhashini (MeitY ULCA / Dhruva) is the machine-translation layer** for everything the dictionary does not cover:
  `server/src/services/i18n.ts` resolves dictionary → `mt_cache` → Bhashini → source. It is used for (a) user-typed
  text in the Hindi UI (listing titles/descriptions without `title_hi`, enquiry messages, health notes, coat/horn/
  temperament, certificate `animal_name`/remarks, points-ledger reasons) through `POST /api/translate`, (b) the dynamic
  parts of e-mails, (c) auto-filling empty `*_hi` columns when sellers/admins save listings, products, updates, tiles,
  FAQs, pages and site copy, and (d) the admin **Auto-translate empty rows** / **Backfill CMS Hindi** actions. Without
  keys those paths return the English text unchanged.
- **E-mail notifications** (OTP, new enquiry, order placed, certificate issued / status change) are rendered in the
  recipient's language: the UI toggle is sent as `X-Lang`, stored on the account (`users.lang`, also set at login and
  registration) and read when the mail is composed (OTP uses the request language since there is no account yet).
  Hindi e-mails carry the original English listing title / message underneath for reference.
- **API error messages** (`{ error: "…" }`) are translated by `middleware/lang.ts` when the request is in Hindi, so
  login / OTP / listing validation messages surface in Hindi.
- **KMS resources** have `title_hi` + `description_hi`, rendered through `pick()` on `/kms`; the new Admin → **KMS
  Resources** tab adds / removes blogs, audio advisories, videos and guidelines with English + हिन्दी fields (Bhashini
  fills empty Hindi fields when configured; the CMS backfill covers them too).
- **SMS / OTP** (`server/src/services/sms.ts`): the registration OTP now goes to the mobile number (and to the e-mail
  when given) in the language of the toggle; new-enquiry, order-placed and certificate issued / status texts go to
  the seller's or buyer's phone in their stored language. Hindi texts are sent as Unicode SMS. Gateways supported:
  MSG91 (Flow API), Fast2SMS, and a generic HTTP template that fits the NIC SMS gateway; TRAI/DLT template ids are
  configured per message kind and language. **Pending from NDRI:** gateway account, approved sender id (e.g. NDRIKL)
  and DLT-registered English + Hindi templates — until then SMS are logged to the API console (`[DEV SMS]`).
- The admin console follows the same toggle: tab labels, table headers, stat cards, role/membership values, page
  selector and list items (updates, tiles, FAQs) switch to Hindi; admin tabs are addressable as `/ndri-console?tab=i18n` etc.
  Snapshot fields stored at application time (certificate `animal_name`) and user account names stay as entered.
- **Certificate PDF:** the certificate document has its own English / हिन्दी switch (toolbar above the preview),
  independent of the UI language, so a Hindi certificate can be printed from the English UI and vice versa. It is
  carried in the URL (`/certificates/:id?lang=hi`; dashboard Download links pass the current UI language), dates use
  the matching locale, the print stylesheet outputs only the document (A4), and the PDF filename includes the
  certificate number and language. The institution line stays bilingual on both versions.

## H. Security hardening (2026-12-14, towards NIC-CERT WSG / GIGW cybersecurity)
- `server/src/middleware/security.ts`: security headers (HSTS in production, nosniff, X-Frame-Options DENY, Referrer-
  Policy, Permissions-Policy, COOP/CORP, API CSP `default-src 'none'`, no-store, no X-Powered-By), HTTP→HTTPS redirect
  behind the proxy (`FORCE_HTTPS`), CSRF guard (state-changing requests need the `X-Requested-With: DhenuHaat` header
  the client always sends **and** an Origin matching `CLIENT_ORIGIN`; SameSite=lax cookies remain the first layer),
  per-IP fixed-window rate limits (Redis-backed; auth 30/15 min, captcha 60, translate 120, feedback 10/h, API 1200),
  and login / OTP lockout (`LOGIN_LOCKOUT_ATTEMPTS` = 5 per identifier+IP, `LOGIN_LOCKOUT_MINUTES` = 15; login returns
  the same "Invalid credentials" for unknown users and wrong passwords).
- Error handling: 404 no longer echoes the path; 5xx and database/driver messages are replaced by "Server error" in
  production (full detail stays in the server log).
- Admin console path is configurable (`VITE_ADMIN_PATH` on the client, `ADMIN_PATH` on the API for reference) so the
  stock `/admin` URL is not used: the console lives at `/ndri-console` (changed 2026-12-14; override via env).
- Front-end: Content-Security-Policy meta (self + Razorpay checkout + Google Fonts), referrer meta, "Skip to main
  content" link, `<main id="main">` focus target.
- Dependencies: `zod` removed (unused, high advisory), `nodemailer` 6 → 10, `react-router-dom` 6 → 7 (no API change for
  this app); `npm audit --omit=dev` is clean on both packages.
- Copy: "Govt. of India Certified Portal" → "Government of India · ICAR-NDRI Portal"; the listing assurance text no
  longer claims GIGW 3.0 compliance. Both can be restored from Site Content once certification is granted.
- **Not possible in code** (host / NDRI): TLS 1.2+ with strong ciphers, certificate procurement, WAF, CERT-In empanelled
  VAPT and its re-audits, STQC CQW audit, low-privilege web-server account, daily monitoring.

## I. Archival, dark theme, scheduled maintenance (2026-12-14)
- **10-year archival (SOW).** Nothing an admin or seller "deletes" leaves the database. Users, animal listings,
  products, Latest Updates, research tiles, KMS resources and FAQs carry `archived_at` / `archived_by`; every public
  and operational query filters them out (listing search, facets, breeds, product store, checkout, login, admin lists).
  Archiving a user also archives their listings and products in the same operation; restoring the user restores that
  set. Orders, certificates, enquiries, point ledger and feedback are never deleted. Expired 15-day listings stay as
  well. Admin → **Archive** tab lists everything archived with Restore and a JSON export
  (`GET /api/admin/archive/export`). Archived rows older than `ARCHIVE_RETENTION_YEARS` (default 10) are purged by the
  maintenance job; users are never purged because they anchor orders and certificates. Helpers in
  `server/src/utils/archive.ts`.
- **Dark theme.** Header toggle (moon/sun) next to High Contrast; stored in `localStorage.theme`, defaults to the
  OS `prefers-color-scheme`, applied before first paint by a hashed inline script (the production CSP allows exactly
  that hash). Implemented as token overrides under `[data-theme="dark"]` in `styles.css`; the certificate document
  stays paper-white. High Contrast remains an independent accessibility mode and wins when both are on.
- **Scheduled maintenance** (`server/src/jobs/scheduler.ts`) replaces the per-request lazy sweep: runs at boot and
  every `SWEEP_INTERVAL_MINUTES` (default 15) — expires listings older than 15 days, closes lapsed Gold memberships and
  pulls their animals out of the Express Deal, purges archive past retention, prunes stale OTP rows. Redis lock so
  several API instances never double-run; last result shown in Admin → Archive → *Scheduled maintenance* with a
  **Run now** button (`POST /api/admin/jobs/run`). Set `SWEEP_INTERVAL_MINUTES=0` to drive it from an external cron.
- **Also fixed on the way:** async route errors no longer crash the API process (`server/src/asyncErrors.ts` routes
  them to the sanitised 500 handler); the "GIGW 3.0 Live Service" chip on Buy Animals / certificate view now reads
  "ICAR-NDRI Live Service" (no compliance claim before certification).
