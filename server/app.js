// Phusion Passenger entry point for cPanel's "Setup Node.js App".
//
// cPanel/Passenger loads this file (set it as the app's "Application startup
// file") at the app root. The real server is the TypeScript build in dist/,
// produced by `npm run build` (tsc) in CI and shipped next to this file.
//
// Passenger intercepts http.Server.listen(), so the port the app passes to
// app.listen() is ignored and Passenger supplies its own socket — no change
// needed in the app itself.
require('./dist/index.js');
