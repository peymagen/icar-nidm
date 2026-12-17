import { readFile } from "node:fs/promises";
import path from "node:path";
import { config } from "./config.ts";
import { createApp } from "./app.ts";

async function main() {
  const templatePath = path.join(config.dist, "index.html");
  let template: string;
  try {
    template = await readFile(templatePath, "utf8");
  } catch {
    console.error(`Could not read ${templatePath}. Build the client first (npm --prefix client run build) or set DIST.`);
    process.exit(1);
    return;
  }

  const app = createApp(template);
  app.listen(config.port, () => {
    console.log(`DHENUHAAT web tier on http://localhost:${config.port}`);
    console.log(`  DIST=${config.dist}`);
    console.log(`  API_BASE=${config.apiBase}`);
    console.log(`  ORIGIN=${config.origin}`);
    console.log(`  INJECT_FOR=${config.injectFor}`);
    console.log(`  Try:  curl -s -A facebookexternalhit http://localhost:${config.port}/animals/1 | grep -i og:`);
  });
}

main();
