import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { NotificationUserAudit } from "./NotificationUserAudit.js";
import { NotificationDeliveryJournal } from "./NotificationDeliveryJournal.js";
import { PostgresNotificationSentRepository } from "./PostgresNotificationSentRepository.js";
import { RuntimeStateStore } from "./RuntimeStateStore.js";
import { createOperationsTestWorkspace } from "./operations-test-workspace.js";
const workspace = await createOperationsTestWorkspace();
try {
  const store = new RuntimeStateStore(workspace.directory);
  await new NotificationDeliveryJournal(null, store).write({ userId: "1", key: "daily:test" }, { status: "rejected", errorCode: 403, retryAt: Date.now() + 60000 });
  const storage = { createUserRepository: () => ({ findUserById: async () => ({ status: "active", phone: "secret-phone" }) }),
    createRosterRepository: () => ({ listRosters: async () => [{ userId: 1, month: "November", status: "confirmed", slots: [] }] }),
    createNotificationSentRepository: () => ({ listNotificationsByUser: async () => [{ key: "tour:winner" }] }) };
  const before = await fs.readdir(workspace.directory);
  const report = await new NotificationUserAudit(storage, store).readReport("1");
  assert.equal(report.recentAttempts[0].errorCode, 403); assert.equal(report.rosters.length, 1);
  assert.equal(report.prizeRecipients, "top_three_places_including_ties"); assert.ok(!JSON.stringify(report).includes("secret-phone"));
  assert.deepEqual(await fs.readdir(workspace.directory), before, "Audit must not create activation state, history, jobs or deliveries");
  const repository = new PostgresNotificationSentRepository({ query: async (sql, params) => {
    assert.match(sql, /where user_id=\$1/); assert.deepEqual(params, ["1"]); return { rows: [{ key: "sent" }] };
  } });
  assert.equal((await repository.listNotificationsByUser(1))[0].key, "sent");
} finally { await workspace.close(); }
console.log("Notification per-user read-only audit, error visibility, PostgreSQL binding and contact privacy self-test passed");
