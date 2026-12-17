import "./asyncErrors"; // must load before any router is built
import express from "express";
import cors from "cors";
import { config } from "./config";
import { sessionMiddleware } from "./session";
import { langMiddleware } from "./middleware/lang";
import { securityHeaders, forceHttps, csrfGuard, rateLimit } from "./middleware/security";
import { isDev } from "./config";
import translate from "./routes/translate.routes";
import auth from "./routes/auth.routes";
import animals from "./routes/animal.routes";
import vendors from "./routes/vendor.routes";
import products from "./routes/product.routes";
import enquiries from "./routes/enquiry.routes";
import certificates from "./routes/certificate.routes";
import orders from "./routes/order.routes";
import misc from "./routes/misc.routes";
import captcha from "./routes/captcha.routes";
import payments from "./routes/payment.routes";
import admin from "./routes/admin.routes";
import content from "./routes/content.routes";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(forceHttps);
  app.use(securityHeaders);
  app.use(cors({ origin: config.clientOrigin, credentials: true, allowedHeaders: ["Content-Type", "X-Lang", "X-Requested-With"] }));
  app.use(rateLimit("api", 1200, 15 * 60));                 // broad ceiling per IP
  app.use("/api/auth", rateLimit("auth", 60, 15 * 60, { writesOnly: true })); // login / OTP / register
  app.use("/api/captcha", rateLimit("captcha", 60, 15 * 60));
  app.use("/api/translate", rateLimit("translate", 120, 15 * 60));
  app.use("/api/feedback", rateLimit("feedback", 10, 60 * 60));
  app.use(express.json({ limit: "5mb" }));
  app.use(sessionMiddleware());
  app.use(csrfGuard);
  app.use(langMiddleware);

  app.get("/api/health", (_req, res) => res.json({ ok: true, service: "dhenuhaat-api" }));
  /** Public, non-secret runtime settings the front-end needs (admin console path). */
  app.get("/api/config", (_req, res) => res.json({ adminPath: config.security.adminPath }));

  app.use("/api/auth", auth);
  app.use("/api/captcha", captcha);
  app.use("/api/animals", animals);
  app.use("/api/vendors", vendors);
  app.use("/api/products", products);
  app.use("/api/enquiries", enquiries);
  app.use("/api/certificates", certificates);
  app.use("/api/orders", orders);
  app.use("/api/payments", payments);
  app.use("/api/admin", admin);
  app.use("/api/translate", translate);
  app.use("/api", content);
  app.use("/api", misc);

  // Custom error responses: never echo paths, stack traces or driver messages (NIC WSG).
  app.use((_req, res) => res.status(404).json({ error: "Route not found" }));

  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    const status = Number(err.status) || (err.type === "entity.too.large" ? 413 : err.type === "entity.parse.failed" ? 400 : 500);
    const generic = status >= 500 ? "Server error" : status === 413 ? "Request too large" : status === 400 ? "Invalid request body" : "Request failed";
    const safe = status < 500 && typeof err.message === "string" && !err.type && !/sql|mysql|ER_|ECONN|syntax/i.test(err.message);
    res.status(status).json({ error: safe ? err.message : isDev ? `${generic} (${err.message})` : generic });
  });

  return app;
}
