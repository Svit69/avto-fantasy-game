import assert from "node:assert/strict";
import { StartupRosterApiClient } from "../src/services/StartupRosterApiClient.js";

const originalFetch = globalThis.fetch, originalWindow = globalThis.window;
const requests = []; let saved = { month: "current", slots: [{ playerId: "first", lockedPrice: 15 }] };
let failRead = false, failWrite = false;
globalThis.fetch = async (url, options) => {
  requests.push({ url, options });
  if (options.method === "POST") {
    if (failWrite) return Response.json({ error: "deadline_passed" }, { status: 409 });
    saved = { month: "current", slots: JSON.parse(options.body).slots }; return Response.json({ roster: saved });
  }
  if (failRead) { failRead = false; return Response.json({}, { status: 403 }); }
  const month = new URL(url, "https://example.com").searchParams.get("month");
  return Response.json({ roster: month === "empty" ? null : { ...saved, month } });
};
globalThis.window = {};
try {
  const createClient = () => new StartupRosterApiClient({ createAuthorizationHeaders: () => ({}), createJsonHeaders: () => ({ "Content-Type": "application/json" }) });
  const client = createClient();
  const first = await client.loadSavedRoster("current"); first.slots[0].playerId = "mutated";
  assert.equal((await client.loadSavedRoster("current")).slots[0].playerId, "first"); assert.equal(requests.length, 1);
  await client.loadSavedRoster("next"); assert.equal(requests.length, 2);
  assert.equal(await client.loadSavedRoster("empty"), null); assert.equal(await client.loadSavedRoster("empty"), null); assert.equal(requests.length, 3);
  client.finishStartupLoading(); await client.loadSavedRoster("current"); await client.loadSavedRoster("current"); assert.equal(requests.length, 5);
  const other = createClient(); await other.loadSavedRoster("current"); assert.equal(requests.length, 6);
  failRead = true; const recovering = createClient();
  await assert.rejects(recovering.loadSavedRoster("current"), /roster_load_failed/);
  assert.equal((await recovering.loadSavedRoster("current")).slots[0].playerId, "first");
  await other.submitConfirmedRoster([{ playerId: "updated" }], "current");
  assert.equal((await other.loadSavedRoster("current")).slots[0].playerId, "updated");
  const rejected = createClient(); await rejected.loadSavedRoster("current"); failWrite = true;
  await assert.rejects(rejected.submitConfirmedRoster([], "current"), { statusCode: 409 });
  const count = requests.length; await rejected.loadSavedRoster("current"); assert.equal(requests.length, count + 1);
} finally {
  globalThis.fetch = originalFetch;
  if (originalWindow === undefined) delete globalThis.window; else globalThis.window = originalWindow;
}
console.log("Startup roster reuse, isolated snapshots, null rosters, month separation, failed reads and save invalidation self-test passed");
