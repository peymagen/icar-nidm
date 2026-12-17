import type { Request } from "express";

/** Social/link-unfurl crawlers (and major search bots) that do not run JS and
 *  therefore need server-rendered <head> tags. */
const BOT_RE =
  /facebookexternalhit|facebookcatalog|twitterbot|linkedinbot|slackbot|slack-imgproxy|whatsapp|telegrambot|discordbot|embedly|pinterest|redditbot|skypeuripreview|vkshare|googlebot|bingbot|duckduckbot|applebot|w3c_validator/i;

export const isBot = (ua: string | undefined): boolean => BOT_RE.test(ua || "");

/**
 * Whether to server-inject meta for this request.
 *  - INJECT_FOR=all → always;
 *  - otherwise only for crawler UAs, plus a `?_prerender=1` escape hatch so the
 *    bot path can be exercised in a normal browser / curl during testing.
 */
export function shouldInject(req: Request, mode: "bots" | "all"): boolean {
  if (mode === "all") return true;
  if (req.query && req.query._prerender === "1") return true;
  return isBot(req.get("user-agent"));
}
