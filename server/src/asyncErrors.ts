/**
 * Express 4 does not catch rejected promises from async route handlers: an unexpected database error would become
 * an unhandled rejection and take the whole API process down (Node ≥ 15 exits on unhandled rejections).
 * This routes every rejected/thrown handler result to `next(err)` so the central error handler answers with a
 * sanitised 500 instead. Same technique as the `express-async-errors` package, without the dependency.
 */
// eslint-disable-next-line @typescript-eslint/no-var-requires
const Layer = require("express/lib/router/layer");

const original = Layer.prototype.handle_request;
Layer.prototype.handle_request = function handleRequest(req: unknown, res: unknown, next: (e?: unknown) => void) {
  const fn = this.handle;
  if (typeof fn !== "function" || fn.length > 3) return original.call(this, req, res, next);
  try {
    const out = fn(req, res, next);
    if (out && typeof out.catch === "function") out.catch(next);
  } catch (err) {
    next(err);
  }
};

export {};
