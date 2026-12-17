# DHENUHAAT — Dairy Animal E-Commerce Portal (ICAR-NDRI, Karnal)

Full-stack implementation of the DHENUHAAT mockups with Round-1 corrections applied.

- **Frontend:** React + TypeScript (Vite, react-router)
- **Backend:** Node + TypeScript + Express
- **Database:** MySQL 8 (browse it with the bundled phpMyAdmin)
- **Sessions / cache:** Redis (login sessions, OTP, captcha store)
- **Auth:** Redis-backed login **sessions** (httpOnly cookie) + **bcrypt** password hashing + OTP
- **Captcha:** self-hosted SVG captcha (no external keys needed)
- **Payments:** Razorpay **only** for NDRI Gold (= Express Animal Deal ₹100 / 30 days) and the Breed Purity Certificate fee ₹1,000 (prices in Site Content) — add keys in `.env`; runs in mock mode without them. Inputs are COD or paid directly to the supplier, one supplier per order (no cart; add more of that supplier's items at checkout); animals are settled directly with the seller
- **Email:** nodemailer/SMTP (OTP, enquiry, order, certificate issued / status) in the recipient's language (EN/हिन्दी) — logs to console until SMTP is set
- **SMS:** OTP + the same notifications by SMS, in the recipient's language (Hindi as Unicode SMS) — MSG91 / Fast2SMS / any HTTP gateway (NIC SMS gateway) with DLT template ids; logs to console until a provider is set
- **Bhashini:** MeitY ULCA / Dhruva translation pipeline wired (e-mails, API errors, user-typed text, CMS Hindi backfill) — add the NDRI keys in `.env`; runs dictionary-only until then
- **Local infra:** Docker Compose (no XAMPP / local phpMyAdmin needed)

> Scope note: per the SOW + client corrections, **the portal does NOT process livestock
> payments or sales** — animal flows are *enquiry / lead-generation only*. Online
> ordering (COD) exists **only for dairy inputs & machinery**. Escrow, on-platform
> animal payments, sales history and live tracking were intentionally removed.

---

## 1. Prerequisites
- Node.js 18+ and npm
- Docker Desktop (for MySQL + phpMyAdmin)

## 2. Start the database
```bash
docker compose up -d
```
- MySQL → `localhost:3306`  (db `dhenuhaat`, user `dhenuhaat` / `dhenuhaat`, root `root`)
- phpMyAdmin → http://localhost:8081

- Redis → `localhost:6379`

The schema + seed data are applied automatically on first container boot. The API
also self-heals: on startup it creates tables and seeds demo data if the DB is empty.
Without Redis, sessions/OTP/captcha fall back to an in-memory store (dev only).

## 3. Run the API
```bash
cd server
cp .env.example .env
npm install
npm run dev          # http://localhost:4000  (health: /api/health)
```

## 4. Run the web app
```bash
cd client
npm install
npm run dev          # http://localhost:5173  (proxies /api -> :4000)
```

## 5. Demo logins (seeded)
| Role   | Email                 | Password   |
|--------|-----------------------|------------|
| Buyer  | rameshwar@demo.in     | password1  |
| Seller | grewal@demo.in        | password1  |
| Admin  | admin@ndri.res.in     | password1  |

Login/registration are captcha-gated and create a server session (cookie). In dev,
`/api/auth/request-otp` returns the OTP in the response (and emails it if SMTP is set).

## 6a. Security settings
`FORCE_HTTPS`, `RATE_LIMIT`, `LOGIN_LOCKOUT_ATTEMPTS`, `LOGIN_LOCKOUT_MINUTES` and `ADMIN_PATH` in `server/.env`
(see `.env.example`); set `VITE_ADMIN_PATH` in `client/.env` to the same value as `ADMIN_PATH` to move the admin console
off the shipped default `/ndri-console`. The API sends HSTS / CSP / frame-denial headers, rate-limits by IP, locks out repeated failed sign-ins and
rejects state-changing requests that do not come from the portal front-end. TLS itself terminates at the reverse proxy
(TLS 1.2+ only, per NIC-CERT guidelines).

## 6b. Archival and maintenance
Deleting from the admin console or removing a seller listing **archives** the record (10-year retention per SOW)
instead of deleting it. Admin → Archive lists, restores and exports archived records. The maintenance job
(`SWEEP_INTERVAL_MINUTES`, default 15) expires 15-day listings, closes lapsed Gold memberships and purges archived rows
older than `ARCHIVE_RETENTION_YEARS` (default 10); it can also be triggered with "Run now" or
`POST /api/admin/jobs/run`. A dark theme toggle sits in the header next to High Contrast.

## 7. Turning on the real integrations
Fill these in `server/.env`, then restart the API — no code changes needed:
- **Razorpay:** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` → hosted checkout goes live (otherwise mock).
- **Email:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` → real emails send.
- **SMS:** `SMS_PROVIDER` = `msg91` | `fast2sms` (+ `SMS_API_KEY`, `SMS_SENDER_ID`) or `http` (+ `SMS_HTTP_URL` / `SMS_HTTP_BODY`
  templates with `{to} {text} {sender} {unicode} {template} {key}`, which covers the NIC SMS gateway). Put the TRAI/DLT
  template ids in `SMS_DLT_TEMPLATES` (per message kind and language). Until then texts are logged as `[DEV SMS]`.
- **Redis:** `REDIS_URL` → sessions/OTP/captcha move off in-memory (required for production).
- **Bhashini:** `BHASHINI_API_KEY` (ulcaApiKey) + `BHASHINI_USER_ID` from the Bhashini/ULCA dashboard; `BHASHINI_PIPELINE_ID`
  is optional (defaults to the MeitY pipeline). Once set, `server/src/services/bhashini.ts` resolves the EN→HI service via
  `getModelsPipeline` and calls the Dhruva inference endpoint. Everything the dictionary does not cover (user-typed text,
  dynamic parts of e-mails, empty CMS Hindi columns) is then machine-translated and cached in `mt_cache`; Admin → Translations
  shows a connected / not-configured badge plus **Auto-translate empty rows** and **Backfill CMS Hindi** buttons.
  Without keys the same code paths return the English source, so nothing breaks.

Admin console: sign in as admin → `/ndri-console` (user management/RBAC, certificate approvals, Latest Updates,
**Site Content** (every heading, blurb, fee and points value, EN + हिन्दी), **Translations** (the English→हिन्दी
dictionary behind the header language toggle), Research Tiles, **KMS Resources** (blogs / audio / video / guidelines,
EN + हिन्दी), FAQs, Static Pages).
Nothing shown on the pages is hard-coded: copy comes from `site_content`, reference data from the CMS tables.

Language everywhere: the client sends `X-Lang` with every request; the API translates `{ error }` messages, e-mails go
out in the recipient's stored language (`users.lang`, updated by the header toggle and at login), SMS (OTP, enquiry,
order, certificate) follow the same rule, and `POST /api/translate`
serves the Hindi UI machine translations of user-typed text (listing titles, enquiry messages, health notes, remarks).

## 6. Project layout
```
docker-compose.yml       MySQL + phpMyAdmin
server/                  Express + TS API
  db/schema.sql          tables
  db/seed.sql            demo data
  db/seed_content.sql    CMS copy, tiles, breeds, regions, FAQs, policy pages (EN + HI)
  db/seed_hi.sql         Hindi UI dictionary + Hindi fill-ins (generated by db/i18n/gen.js; applied on every start)
  src/                   app, routes, middleware
client/                  React + TS (Vite)
  src/pages              screens (Home, BuyAnimals, Inputs, dashboards, certificates…)
  src/components         Header / Footer / cards / layout
```

See `CONFLICTS.md` for the design/requirement conflicts found during the build.
