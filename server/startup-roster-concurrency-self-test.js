import assert from "node:assert/strict";
import { StartupRosterApiClient } from "../src/services/StartupRosterApiClient.js";

const originalFetch = globalThis.fetch;
try {
  let resolveResponse, requests = 0;
  globalThis.fetch = async () => { requests++; return new Promise((resolve) => { resolveResponse = resolve; }); };
  const client = new StartupRosterApiClient({ createAuthorizationHeaders: () => ({}) });
  const first = client.loadSavedRoster("current"), second = client.loadSavedRoster("current");
  assert.equal(requests, 1);
  client.finishStartupLoading();
  resolveResponse(Response.json({ roster: { month: "current", slots: [] } }));
  const snapshots = await Promise.all([first, second]);
  assert.notEqual(snapshots[0], snapshots[1]);
  snapshots[0].slots.push({ playerId: "changed" }); assert.equal(snapshots[1].slots.length, 0);
  globalThis.fetch = async () => { requests++; return Response.json({ roster: null }); };
  assert.equal(await client.loadSavedRoster("current"), null);
  assert.equal(requests, 2, "Finishing during an in-flight request must not repopulate the startup cache");
  const emptyClient = new StartupRosterApiClient({ createAuthorizationHeaders: () => ({}) });
  await emptyClient.loadSavedRoster("current");
  emptyClient.finishStartupLoading(); emptyClient.finishStartupLoading();
  await emptyClient.loadSavedRoster("current"); assert.equal(requests, 4);
} finally { globalThis.fetch = originalFetch; }
console.log("Startup roster in-flight sharing, independent snapshots and finalization race self-test passed");
