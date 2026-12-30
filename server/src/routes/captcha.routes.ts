import { Router } from "express";
import svgCaptcha from "svg-captcha";
import crypto from "crypto";
import { kv } from "../redis";
import { config } from "../config";

const router = Router();

// Brand-consistent captcha styling. We render the glyphs monochrome and recolour
// afterwards: svg-captcha forces random rainbow colours whenever `background` is set,
// which reads as noisy/unprofessional. Ink = deep navy glyphs; noise = faint slate lines.
const WIDTH = 180;
const HEIGHT = 58;
// Each glyph gets a different colour from this set of deep, desaturated tones:
// navy / maroon / charcoal / forest / slate-blue / aubergine. Distinct but muted, so the
// result reads as a serious security control rather than a bright cartoon.
const INK_COLORS = ["#12355b", "#6e2230", "#262f38", "#1f5137", "#2f4a74", "#4a2f5e"];
const NOISE = "#8aa6c0"; // decorative wavy lines
const PANEL = "#f4f9fd"; // light panel behind the glyphs

/** Recolour svg-captcha's greyscale output to the brand palette and add a rounded panel. */
function brandCaptcha(svg: string): string {
  // Shuffle so the colour order differs each time and adjacent glyphs rarely repeat.
  const palette = [...INK_COLORS].sort(() => Math.random() - 0.5);
  let g = 0;
  const body = svg
    // noise lines: visible slate curves crossing the glyphs, without overpowering them
    .replace(/stroke="#[0-9a-f]{3,6}"/g, `stroke="${NOISE}" stroke-width="1.5" stroke-opacity="0.8"`)
    // glyphs: cycle through the palette, one colour per character. Solid fill plus a thin
    // same-colour stroke — the entire letter is coloured (not a hollow outline) while the
    // stroke stays light enough to avoid the chunky, cartoonish look.
    .replace(/fill="#[0-9a-f]{3,6}"/g, () => {
      const col = palette[g++ % palette.length];
      return `fill="${col}" stroke="${col}" stroke-width="0.6"`;
    })
    .replace(/^<svg[^>]*>/, "")
    .replace(/<\/svg>$/, "");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" ` +
    `viewBox="0,0,${WIDTH},${HEIGHT}" role="img">` +
    `<rect width="100%" height="100%" rx="8" ry="8" fill="${PANEL}"/>` +
    body +
    `</svg>`
  );
}

/** Issue a captcha: returns an id + inline SVG. Answer stored in Redis (5 min). */
router.get("/", async (_req, res) => {
  if (!config.captchaEnabled) return res.json({ enabled: false });
  const c = svgCaptcha.create({
    size: 5,
    noise: 3,
    color: false,
    ignoreChars: "0o1il",
    width: WIDTH,
    height: HEIGHT,
    fontSize: 56,
  });
  const id = crypto.randomUUID();
  await kv.set(`captcha:${id}`, c.text.toLowerCase(), 300);
  res.json({ enabled: true, id, svg: brandCaptcha(c.data) });
});

export default router;

/** Validate a captcha answer. Returns true when captcha is disabled. */
export async function verifyCaptcha(id?: string, answer?: string): Promise<boolean> {
  if (!config.captchaEnabled) return true;
  if (!id || !answer) return false;
  const stored = await kv.get(`captcha:${id}`);
  if (!stored) return false;
  await kv.del(`captcha:${id}`); // single use
  return stored === String(answer).trim().toLowerCase();
}
