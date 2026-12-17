import { Request, Response, NextFunction } from "express";

export type Role = "buyer" | "seller" | "vet" | "supplier" | "admin";
export interface SessionUser { id: number; role: Role; name: string }

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}

/** Require an authenticated session. Mirrors session.user onto req.user. */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.user) return res.status(401).json({ error: "Authentication required" });
  req.user = req.session.user;
  next();
}

/** Require one of the given roles (use after requireAuth). */
export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const u = req.session?.user;
    if (!u) return res.status(401).json({ error: "Authentication required" });
    if (!roles.includes(u.role)) return res.status(403).json({ error: "Not allowed for your role" });
    req.user = u;
    next();
  };
}

/** Attach the session user if present, but never fail. */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  if (req.session?.user) req.user = req.session.user;
  next();
}
