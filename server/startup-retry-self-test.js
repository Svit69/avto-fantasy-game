import assert from "node:assert/strict";
import { CapacityAwareApiRequest } from "../src/services/CapacityAwareApiRequest.js";
import { ApiReadRetryPolicy } from "../src/services/ApiReadRetryPolicy.js";

for (const failure of [502, 504, 500, 408, "network"]) {
  let calls = 0; const waits = [];
  const client = new CapacityAwareApiRequest(async () => {
    if (++calls === 1) { if (failure === "network") throw new TypeError("Failed to fetch"); return new Response("", { status: failure }); }
    return Response.json({ ok: true });
  }, async (delay) => waits.push(delay));
  assert.equal((await client.fetchResponse("/api/calendar")).status, 200);
  assert.equal(calls, 2); assert.equal(waits.length, 1);
}
for (const method of ["POST", "PUT", "DELETE", "PATCH"]) {
  let calls = 0;
  await assert.rejects(new CapacityAwareApiRequest(async () => { calls++; throw new TypeError("Failed to fetch"); }).fetchResponse("/api/roster", { method }));
  assert.equal(calls, 1);
}
let calls = 0;
await assert.rejects(new CapacityAwareApiRequest(async () => { calls++; throw new TypeError("offline"); }, async () => {}).fetchResponse("/api/players"));
assert.equal(calls, 3);
for (const status of [400, 401, 403, 404, 409, 413]) {
  calls = 0;
  assert.equal((await new CapacityAwareApiRequest(async () => { calls++; return new Response("", { status }); }).fetchResponse("/api/calendar")).status, status);
  assert.equal(calls, 1);
}
const signal = AbortSignal.abort(); calls = 0;
await assert.rejects(new CapacityAwareApiRequest(async () => { calls++; }).fetchResponse("/api/calendar", { signal }), { name: "AbortError" });
assert.equal(calls, 0);
await assert.rejects(new CapacityAwareApiRequest(async () => { throw new DOMException("cancelled", "AbortError"); }).fetchResponse("/api/calendar"), { name: "AbortError" });
calls = 0;
assert.equal((await new CapacityAwareApiRequest(async () => new Response("", { status: ++calls === 1 ? 502 : 200 }), async () => {}).fetchResponse("/api/telegram-auth", { method: "POST", body: "signed-data" })).status, 200);
assert.equal(calls, 2);
const policy = new ApiReadRetryPolicy();
assert.ok(policy.calculateDelay(new Response("", { headers: { "Retry-After": "3" } }), 0) >= 3000);
assert.ok(policy.calculateDelay(new Response("", { headers: { "Retry-After": "999" } }), 0) < 10250);
assert.equal(policy.canRetryRequest("/api/telegram-auth-unsafe", { method: "POST" }), false);
console.log("Startup bounded network/gateway retries, aborts, auth recovery and non-replayed writes self-test passed");
