// Preloaded via `node --import ./lib/load-env.mjs ...` (see package.json scripts).
// Loads .env from the project root if it exists (Node >= 20.12); all keys are optional.
// Real environment variables take precedence over values in .env.
import { fileURLToPath } from "node:url";

try {
  process.loadEnvFile(fileURLToPath(new URL("../.env", import.meta.url)));
} catch (err) {
  // A missing .env is fine (keyless sources only); anything else is worth a warning.
  if (err.code !== "ENOENT") console.warn(`Could not load .env: ${err.message}`);
}
