import assert from "node:assert/strict";
import { createRosterPriceHttpFixture } from "./roster-prices-http-fixture.js";
import { UserEntity } from "./UserEntity.js";
import { WebLoginTokenService } from "./WebLoginTokenService.js";
const previous = process.env.TELEGRAM_ADMIN_IDS, originalFetch = globalThis.fetch;
process.env.TELEGRAM_ADMIN_IDS = "1";
const fixture = await createRosterPriceHttpFixture();
globalThis.fetch = async (url, options) => String(url).startsWith("https://api.telegram.org/")
  ? new Response(JSON.stringify({ ok: true, result: true })) : originalFetch.call(globalThis, url, options);
try {
  const users = fixture.storage.createUserRepository(), rosters = fixture.storage.createRosterRepository();
  for (const id of ["1", "2", "3"]) {
    await users.upsertUser(new UserEntity({ id, name: `User ${id}`, competitionGroup: id === "3" ? "staff" : "public" }));
    await rosters.saveRoster(id, "next", fixture.slots);
  }
  const headers = (id) => ({ "x-web-login": new WebLoginTokenService("price-test-secret").createToken(id) });
  const read = async (id, query = "") => {
    const response = await fetch(`${fixture.origin}/api/standings?month=next&limit=1${query}`, { headers: headers(id) });
    return { status: response.status, ...(await response.json()) };
  };
  const main = await read(2); assert.equal(main.status, 200); assert.equal(main.standings.totalEntries, 1);
  assert.equal(main.standings.currentUser.userId, "2"); assert.equal(main.standings.currentUser.place, 1);
  assert.equal((await read(3, "&summary=1")).standings.currentUser.userId, "3");
  assert.equal((await read(1)).standings.totalEntries, 2); assert.equal((await read(3)).standings.totalEntries, 2);
  assert.equal((await read(1, "&scope=all")).standings.totalEntries, 3);
  assert.equal((await read(2, "&scope=all")).status, 403); assert.equal((await read(3, "&scope=all")).standings.totalEntries, 3);
  assert.equal((await read(3, "&scope=public")).status, 403);
  assert.ok(!JSON.stringify(main).includes("competitionGroup"));
  const webhook = async (update_id, value, userId = 1) => {
    const requestHeaders = { "Content-Type": "application/json" };
    if (process.env.TELEGRAM_WEBHOOK_SECRET) requestHeaders["x-telegram-bot-api-secret-token"] = process.env.TELEGRAM_WEBHOOK_SECRET;
    const response = await fetch(`${fixture.origin}/api/telegram-webhook`, { method: "POST", headers: requestHeaders, body: JSON.stringify({ update_id,
      callback_query: { id: String(update_id), data: `admin:competition_apply:2:${value}`, from: { id: userId }, message: { chat: { id: userId, type: "private" }, message_id: 1 } } }) });
    assert.equal(response.status, 200); return response.json();
  };
  await webhook(5501, "staff:public", 2); assert.equal((await users.findUserById(2)).competitionGroup, "public");
  await webhook(5502, "staff:public"); assert.equal((await users.findUserById(2)).competitionGroup, "staff");
  assert.equal((await read(1, "&scope=public")).standings.totalEntries, 0);
  assert.equal((await read(2)).standings.totalEntries, 3);
  const stale = await webhook(5503, "public:public"); assert.ok(!JSON.stringify(stale).includes("admin:competition_move:"));
  assert.equal((await users.findUserById(2)).competitionGroup, "staff");
  await users.upsertUser(new UserEntity({ id: 2, name: "Relogin", competitionGroup: "public" }));
  assert.equal((await users.findUserById(2)).competitionGroup, "staff");
  assert.equal((await fetch(`${fixture.origin}/api/telegram-auth`, { headers: headers(2) })).status, 200);
  await webhook(5504, "public:staff"); assert.equal((await read(2)).standings.totalEntries, 1);
  console.log("Competition real HTTP own standings, forged scope denial, admin webhook transfer, immediate cache refresh and relogin self-test passed");
} finally {
  globalThis.fetch = originalFetch; await fixture.close();
  if (previous === undefined) delete process.env.TELEGRAM_ADMIN_IDS; else process.env.TELEGRAM_ADMIN_IDS = previous;
}
