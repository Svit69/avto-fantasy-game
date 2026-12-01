import assert from "node:assert/strict";
import { RuntimeStateStore } from "./RuntimeStateStore.js";
import { PlayerVideoHistoryStore } from "./PlayerVideoHistoryStore.js";
import { VideoNoteNotificationDelivery } from "./VideoNoteNotificationDelivery.js";
import { PlayerVideoNotificationPlanner } from "./PlayerVideoNotificationPlanner.js";
import { createOperationsTestWorkspace } from "./operations-test-workspace.js";
const workspace = await createOperationsTestWorkspace();
try {
  const store = new RuntimeStateStore(workspace.directory), logger = { info() {}, warn() {} };
  const historyStore = new PlayerVideoHistoryStore(store); let sent = 0;
  const bot = { async callJson() { sent++; return { ok: true }; } };
  const job = { userId: "1", key: "player-video:november", playerId: "pimin", videoNote: "pimin-file", videoUniqueId: "pimin-clip" };
  assert.equal(await new VideoNoteNotificationDelivery(bot, logger, store).deliver(job), "sent");
  assert.equal(await new VideoNoteNotificationDelivery(bot, logger, store).deliver({ ...job, key: "player-video:december", videoNote: "new-file-id-same-clip" }), "skipped");
  assert.equal(sent, 1);
  const players = ["pimin", "other", "p3", "p4", "p5", "p6"].map((id) => ({ id, status: "active",
    videoNote: ["pimin", "other"].includes(id) ? { fileId: `${id}-file`, fileUniqueId: `${id}-clip`, uploadedAt: "2026-10-01" } : null }));
  const deadlineAt = "2026-12-01T10:00:00Z", now = Date.parse(deadlineAt);
  const calendar = { tours: [{ id: "december", month: "December", deadlineAt }] };
  const planner = new PlayerVideoNotificationPlanner({ historyStore, playerCatalogRepository: { listPlayers: async () => players },
    rosterRepository: { listRosters: async () => [{ userId: "1", month: "December", status: "confirmed", updated_at: "2026-11-30", slots: players.map((player) => ({ playerId: player.id })) }] } });
  const users = [{ id: "1", status: "active" }];
  const [alternative] = await planner.createNotificationJobs(calendar, users, now);
  assert.equal(alternative.playerId, "other");
  assert.equal(await new VideoNoteNotificationDelivery(bot, logger, store).deliver(alternative), "sent");
  assert.deepEqual(await planner.createNotificationJobs(calendar, users, now), []);
  assert.equal(await new VideoNoteNotificationDelivery(bot, logger, store).deliver({ ...job, key: "player-video:january", videoUniqueId: "new-pimin-clip" }), "sent");
  await store.writeState("video-delivery-aabb.json", { userId: "legacy", playerId: "pimin", key: "player-video:november", status: "sent" });
  const migrationStore = new RuntimeStateStore(store.resolveFile("migration"));
  await migrationStore.writeState("video-delivery-aabb.json", await store.readState("video-delivery-aabb.json"));
  assert.equal(await new VideoNoteNotificationDelivery(bot, logger, migrationStore).deliver({ ...job, userId: "legacy", key: "player-video:december" }), "skipped");
  assert.equal((await new PlayerVideoHistoryStore(migrationStore).readHistory()).users.legacy["legacy:pimin"].legacy, true);
  const knownStore = new RuntimeStateStore(store.resolveFile("known-migration"));
  await knownStore.writeState("video-delivery-aabb.json", { userId: "1", playerId: "pimin", key: "old-tour", status: "sent", attemptedAt: "2026-11-04" });
  const known = await new PlayerVideoHistoryStore(knownStore).readHistory(players);
  assert.ok(known.users["1"]["unique:pimin-clip"]); assert.ok(!known.users["1"]["legacy:pimin"]);
  assert.equal(await new VideoNoteNotificationDelivery(bot, logger, knownStore).deliver({ ...job, key: "new-tour", videoUniqueId: "genuinely-new-clip" }), "sent");
  const both = new PlayerVideoHistoryStore(store);
  const reservations = await Promise.all([both.reserve({ ...job, userId: "race", key: "one" }), both.reserve({ ...job, userId: "race", key: "two" })]);
  assert.equal(reservations.filter(Boolean).length, 1);
  await store.writeState("player-video-history.json", { version: 1, users: [] });
  await assert.rejects(both.readHistory(), /invalid_video_history/);
} finally { await workspace.close(); }
console.log("Video lifetime identity deduplication, alternate selection, replacement, legacy migration and atomic reservation self-test passed");
