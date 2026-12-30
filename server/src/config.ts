import dotenv from "dotenv";
dotenv.config();

const bool = (v: string | undefined, def = false) =>
  v == null ? def : /^(1|true|yes)$/i.test(v);

export const config = {
  port: Number(process.env.PORT || 4000),
  env: process.env.NODE_ENV || "development",
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",

  db: {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "dhenuhaat",
    password: process.env.DB_PASSWORD || "dhenuhaat",
    database: process.env.DB_NAME || "dhenuhaat",
  },

  redisUrl: process.env.REDIS_URL || "",

  session: {
    secret: process.env.SESSION_SECRET || "dev-session-secret-change-me",
    ttlHours: Number(process.env.SESSION_TTL_HOURS || 72),
    // Set when the front-end is served from a DIFFERENT origin than the API
    // (e.g. client on app.example.com, API on ndri.peymagen.com). Switches the
    // session cookie to SameSite=None; Secure so the browser attaches it to
    // cross-site requests. Leave off for same-origin deploys (SameSite=Lax).
    crossSite: bool(process.env.SESSION_CROSS_SITE, false),
  },

  captchaEnabled: bool(process.env.CAPTCHA_ENABLED, true),

  /** Hardening knobs (NIC-CERT WSG / GIGW cybersecurity). Defaults are production-safe. */
  security: {
    forceHttps: bool(process.env.FORCE_HTTPS, true),          // redirect http→https + HSTS (outside development)
    rateLimit: bool(process.env.RATE_LIMIT, true),
    lockoutAttempts: Number(process.env.LOGIN_LOCKOUT_ATTEMPTS || 5),
    lockoutMinutes: Number(process.env.LOGIN_LOCKOUT_MINUTES || 15),
    adminPath: process.env.ADMIN_PATH || "/ndri-console",     // front-end console path (non-default, per NIC guideline)
  },

  /** Housekeeping job + 10-year archival (SOW). */
  maintenance: {
    intervalMinutes: Number(process.env.SWEEP_INTERVAL_MINUTES ?? 15),   // 0 disables the scheduler
    retentionYears: Number(process.env.ARCHIVE_RETENTION_YEARS ?? 10),   // archived rows older than this are purged
  },

  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || "",
    keySecret: process.env.RAZORPAY_KEY_SECRET || "",
    // When no real keys are set the app runs a mock payment flow. OFF by default so a demo
    // user can't one-click a free Gold membership / subscription; turn on for local testing
    // with ALLOW_MOCK_PAYMENTS=1. Ignored once real keys are configured (never in production).
    allowMock: bool(process.env.ALLOW_MOCK_PAYMENTS, false),
    get enabled() {
      return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    },
  },

  smtp: {
    host: process.env.SMTP_HOST || "",
    port: Number(process.env.SMTP_PORT || 587),
    secure: bool(process.env.SMTP_SECURE, false),
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.MAIL_FROM || "DHENUHAAT <no-reply@ndri.res.in>",
    get enabled() {
      return !!process.env.SMTP_HOST;
    },
  },

  sms: {
    /** console | msg91 | fast2sms | http */
    provider: (process.env.SMS_PROVIDER || "console").toLowerCase(),
    apiKey: process.env.SMS_API_KEY || "",
    senderId: process.env.SMS_SENDER_ID || "NDRIKL",
    countryCode: process.env.SMS_COUNTRY_CODE || "91",
    /** DLT template ids per message kind (and optionally per language): {"otp":{"en":"…","hi":"…"}} */
    dltTemplates: ((): Record<string, string | Record<string, string>> => {
      try { return JSON.parse(process.env.SMS_DLT_TEMPLATES || "{}"); } catch { return {}; }
    })(),
    /** generic HTTP gateway (provider=http) */
    httpUrl: process.env.SMS_HTTP_URL || "",
    httpMethod: (process.env.SMS_HTTP_METHOD || "GET").toUpperCase(),
    httpBody: process.env.SMS_HTTP_BODY || "",
    httpHeaders: ((): Record<string, string> => {
      try { return JSON.parse(process.env.SMS_HTTP_HEADERS || "{}"); } catch { return {}; }
    })(),
  },

  bhashini: {
    apiKey: process.env.BHASHINI_API_KEY || "",
    userId: process.env.BHASHINI_USER_ID || "",
    pipelineId: process.env.BHASHINI_PIPELINE_ID || "",
    get enabled() {
      return !!process.env.BHASHINI_API_KEY;
    },
  },
};

export const isDev = config.env !== "production";
