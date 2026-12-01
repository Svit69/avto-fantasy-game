import path from "node:path";
import { fileURLToPath } from "node:url";
import { EnvironmentFileLoader } from "./EnvironmentFileLoader.js";
import { StorageDriverFactory } from "./StorageDriverFactory.js";
import { NotificationUserAudit } from "./NotificationUserAudit.js";
const root = fileURLToPath(new URL("../", import.meta.url));
new EnvironmentFileLoader().loadEnvironmentFile(path.join(root, ".env"));
const args = process.argv.slice(2), userId = args[args.indexOf("--user") + 1];
if (!args.includes("--user") || !/^[1-9]\d{0,19}$/.test(userId || "")) {
  console.error("Usage: npm run notifications:audit -- --user TELEGRAM_ID"); process.exitCode = 1;
} else {
  const storage = new StorageDriverFactory((file) => path.join(root, file));
  try { console.log(JSON.stringify(await new NotificationUserAudit(storage).readReport(userId), null, 2)); }
  catch (error) { console.error(JSON.stringify({ error: error.message })); process.exitCode = 1; }
  finally { if (storage.database) await storage.database.pool.end(); }
}
