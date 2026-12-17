import { createApp } from "./app";
import { initDatabase } from "./db";
import { config } from "./config";
import { startScheduler } from "./jobs/scheduler";

async function main() {
  try {
    await initDatabase();
    console.log("✓ Database ready");
    startScheduler();
  } catch (e) {
    console.error("✗ Database init failed — is MySQL running? (docker compose up -d)");
    console.error((e as Error).message);
  }

  const app = createApp();
  app.listen(config.port, () => {
    console.log(`✓ DHENUHAAT API on http://localhost:${config.port}  (${config.env})`);
  });
}

main();
