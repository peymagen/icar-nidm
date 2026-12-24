import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { createHash } from "crypto";
export default defineConfig(function (_a) {
    var command = _a.command, mode = _a.mode;
    // The front-end is served from a different origin than the API, so the API origin must be in
    // connect-src or the browser blocks every XHR with (blocked:csp). Derive it from VITE_API_URL
    // (e.g. https://ndri.peymagen.com/api -> https://ndri.peymagen.com) so the two never drift.
    var env = loadEnv(mode, process.cwd(), "");
    var apiOrigin = "";
    try {
        if (env.VITE_API_URL)
            apiOrigin = new URL(env.VITE_API_URL).origin;
    }
    catch (_b) {
        /* malformed VITE_API_URL: leave the API off the allowlist rather than break the build */
    }
    /**
     * Content-Security-Policy for the built site (NIC-CERT WSG). Injected only on `vite build`: the dev server needs
     * inline scripts for React Fast Refresh. Allowed third parties: the API origin, Razorpay checkout and Google Fonts.
     */
    var CSP = [
        "default-src 'self'",
        "script-src 'self' https://checkout.razorpay.com",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: blob: https:",
        "media-src 'self' blob:",
        "connect-src 'self'".concat(apiOrigin ? " ".concat(apiOrigin) : "", " https://api.razorpay.com https://lumberjack.razorpay.com"),
        "frame-src https://api.razorpay.com https://checkout.razorpay.com",
        "object-src 'none'", "base-uri 'self'", "form-action 'self'",
    ].join("; ");
    return {
        plugins: [
            react(),
            {
                name: "dhenuhaat-csp",
                transformIndexHtml: function (html) {
                    if (command !== "build")
                        return html.replace("<!--CSP-->", "");
                    // the only inline script is the no-flash theme bootstrap: allow exactly it by hash
                    var hashes = [];
                    var re = /<script>([\s\S]*?)<\/script>/g;
                    for (var m = re.exec(html); m; m = re.exec(html))
                        hashes.push("'sha256-".concat(createHash("sha256").update(m[1]).digest("base64"), "'"));
                    var csp = CSP.replace("script-src 'self'", "script-src 'self' ".concat(hashes.join(" ")).trim());
                    return html.replace("<!--CSP-->", "<meta http-equiv=\"Content-Security-Policy\" content=\"".concat(csp, "\" />"));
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
    };
});
