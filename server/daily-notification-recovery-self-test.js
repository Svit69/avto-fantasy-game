import assert from "node:assert/strict";
import { DailyDigestTimePolicy } from "./DailyDigestTimePolicy.js";
import { DailyPlayerPointsNotificationScheduler } from "./DailyPlayerPointsNotificationScheduler.js";
import { DailyPlayerPointsDigestBuilder } from "./DailyPlayerPointsDigestBuilder.js";
const policy = new DailyDigestTimePolicy();
const morning = Date.parse("2026-12-01T06:00:00Z");
const due = { notificationDate: "2026-12-01", matchDate: "2026-11-30" };
assert.deepEqual(policy.createDueWindow(morning), due);
assert.deepEqual(policy.createDueWindow(morning + 10 * 3600000), due, "Catch up late imports outside the old 65-minute window");
assert.deepEqual(policy.createDueWindow(morning + 23 * 3600000), due, "Restart before 09:00 MSK must still recover the previous daily batch");
assert.equal(policy.createDueWindow(morning + 24 * 3600000).notificationDate, "2026-12-02");
assert.equal(new DailyDigestTimePolicy(9, 3900000).createDueWindow(morning + 7200000), null);
let starts = 0, cycles = 0, releases = 0;
const scheduler = new DailyPlayerPointsNotificationScheduler({ rootDirectory: ".", botClient: { hasToken: () => true },
  logger: { info: () => { starts++; }, warn() {} }, lock: { acquireLock: async () => true, releaseLock: async () => { releases++; } },
  createWorker: () => ({ processDueNotifications: async () => { cycles++; return {}; } }) });
scheduler.start(); scheduler.start(); await new Promise((resolve) => setTimeout(resolve, 1100)); scheduler.stop();
assert.equal(starts, 1); assert.equal(cycles, 1); assert.equal(releases, 1);
const builder = new DailyPlayerPointsDigestBuilder({ createMessage: () => "Daily report" }, { calculateImpact: () => ({ before: 0, after: 1, players: new Map() }) });
const summary = { tour: { month: "November" }, match: { id: "game" }, stats: [{ playerId: "p", fantasyPoints: 1 }] };
const args = [[{ userId: 1, month: "November", status: "confirmed", slots: [{ playerId: "p" }] }], [summary], new Map(), due.notificationDate, due.matchDate, {}, {}];
assert.ok(builder.createUserJob({ id: "1" }, ...args), "Numeric legacy roster IDs must not omit an eligible user");
args[0][0].status = "editing"; assert.equal(builder.createUserJob({ id: "1" }, ...args), null);
console.log("Daily automatic scheduling, late/import restart catch-up, stable keys and legacy user ID matching self-test passed");
