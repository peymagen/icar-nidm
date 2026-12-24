import axios from "axios";

// Cookie-based sessions: send the session cookie with every request.
// Base URL is configurable (VITE_API_URL); defaults to a same-origin "/api" so
// the app works behind any host without a rebuild.
export const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL as string) || "/api",
  withCredentials: true,
});

// The UI language travels with every request (X-Lang) so API error messages and
// the e-mails the server sends follow the English / हिन्दी toggle.
api.defaults.headers.common["X-Lang"] = localStorage.getItem("lang") === "hi" ? "hi" : "en";
// CSRF defence: the API only accepts state-changing requests that carry this custom header (see middleware/security.ts).
api.defaults.headers.common["X-Requested-With"] = "DhenuHaat";

/** Front-end path of the admin console. Configurable (VITE_ADMIN_PATH) (default /ndri-console; the stock /admin URL is not used, per NIC guideline). */
export const ADMIN_PATH: string = (import.meta.env.VITE_ADMIN_PATH as string) || "/ndri-console";
export const setApiLang = (lang: "en" | "hi") => { api.defaults.headers.common["X-Lang"] = lang; };
