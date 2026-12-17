import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { createHash } from "crypto";

/**
 * Content-Security-Policy for the built site (NIC-CERT WSG). Injected only on `vite build`: the dev server needs
 * inline scripts for React Fast Refresh. Allowed third parties: Razorpay checkout and Google Fonts.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://checkout.razorpay.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob:",
  "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com",
  "frame-src https://api.razorpay.com https://checkout.razorpay.com",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join("; ");

export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    {
      name: "dhenuhaat-csp",
      transformIndexHtml: (html) => {
        if (command !== "build") return html.replace("<!--CSP-->", "");
        // the only inline script is the no-flash theme bootstrap: allow exactly it by hash
        const hashes: string[] = [];
        const re = /<script>([\s\S]*?)<\/script>/g;
        for (let m = re.exec(html); m; m = re.exec(html)) hashes.push(`'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`);
        const csp = CSP.replace("script-src 'self'", `script-src 'self' ${hashes.join(" ")}`.trim());
        return html.replace("<!--CSP-->", `<meta http-equiv="Content-Security-Policy" content="${csp}" />`);
      },
    },
  ],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:4000",
        changeOrigin: true,
      },
    },
  },
}));
