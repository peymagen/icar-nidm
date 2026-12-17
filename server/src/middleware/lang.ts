import { Request, Response, NextFunction } from "express";
import { asLang, tr, Lang } from "../services/i18n";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      /** Language of the current request: `X-Lang` header (set by the client from the toggle) or `?lang=`. */
      lang: Lang;
    }
  }
}

/**
 * Resolves the request language and localises API error messages:
 * any JSON response of the form { error: "…" } is translated when the request is in Hindi,
 * so the messages the client surfaces (login, OTP, listing errors…) follow the toggle too.
 */
export function langMiddleware(req: Request, res: Response, next: NextFunction) {
  req.lang = asLang((req.get("x-lang") || (req.query.lang as string) || "").toLowerCase());
  if (req.lang === "hi") {
    const orig = res.json.bind(res);
    res.json = ((body: any) => {
      if (body && typeof body === "object" && typeof body.error === "string" && body.error) {
        tr(body.error, "hi").then((hi) => orig({ ...body, error: hi })).catch(() => orig(body));
        return res;
      }
      return orig(body);
    }) as Response["json"];
  }
  next();
}
