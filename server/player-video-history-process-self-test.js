import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createOperationsTestWorkspace } from "./operations-test-workspace.js";
const workspace = await createOperationsTestWorkspace();
try {
  await Promise.all(["november", "december"].map((tour) => promisify(execFile)(process.execPath,
    ["server/player-video-delivery-test-child.js", workspace.directory, tour], { timeout: 15000, windowsHide: true })));
  assert.equal((await fs.readFile(path.join(workspace.directory, "video-events.txt"), "utf8")).trim(), "sent");
} finally { await workspace.close(); }
console.log("Separate worker processes cannot send the same video to one user under different tour keys self-test passed");
