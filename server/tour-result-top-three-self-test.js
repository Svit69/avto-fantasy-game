import assert from "node:assert/strict";
import path from "node:path";
import { TourResultNotificationPlanner } from "./TourResultNotificationPlanner.js";
import { DraftNotificationDispatcher } from "./DraftNotificationDispatcher.js";
import { NotificationSentRepository } from "./NotificationSentRepository.js";
import { createOperationsTestWorkspace } from "./operations-test-workspace.js";
const workspace = await createOperationsTestWorkspace();
const previous = process.env.TOUR_RESULTS_NOTIFICATIONS_ENABLED; delete process.env.TOUR_RESULTS_NOTIFICATIONS_ENABLED;
try {
  const leaders = [1, 2, 2, 3, 4, 0, 3].map((place, index) => ({ userId: String(index + 1), name: `Участник ${index + 1}`, place, points: 200 - index, phone: `private-phone-${index}` }));
  const users = leaders.map((entry) => ({ id: entry.userId, status: entry.userId === "7" ? "blocked" : "active" }));
  const tour = { id: "test-tour", month: "December", endsAt: new Date(1000).toISOString() };
  const result = { phase: "final", title: "Декабрьский тур", leaders };
  const planner = new TourResultNotificationPlanner({ adminIds: ["99"], service: {
    stateStore: { readActivationTime: async () => 0 }, readFinalResult: async () => result } });
  const jobs = await planner.createNotificationJobs({ tours: [tour] }, users, 2000);
  const personal = jobs.filter((job) => job.key.endsWith(":winner"));
  assert.deepEqual(personal.map((job) => job.userId), ["1", "2", "3", "4"]);
  assert.ok(personal.filter((job) => ["2", "3"].includes(job.userId)).every((job) => job.text.includes("Вы разделили") && job.text.includes("2-е место")));
  assert.ok(personal.every((job) => !job.text.includes("private-phone")));
  const repository = new NotificationSentRepository(path.join(workspace.directory, "sent.json"));
  await repository.markNotificationAsSent("1", "tour-result:test-tour:winner");
  await repository.markNotificationAsSent("99", "tour-result:test-tour:admin:top3:0");
  const delivered = [], logger = { info() {}, warn() {} };
  const bot = { callMethod: async (method, payload) => { delivered.push(payload); return Response.json({ ok: true }); } };
  const dispatcher = () => new DraftNotificationDispatcher(bot, repository, logger, { waitForNextDeliverySlot: async () => {} });
  assert.equal((await dispatcher().dispatchNotificationJobs(jobs)).sent, 3);
  assert.deepEqual(delivered.map((message) => message.chat_id), ["2", "3", "4"], "Upgrade must deliver newly eligible places without repeating old first-place or admin messages");
  assert.equal((await dispatcher().dispatchNotificationJobs(jobs)).skipped, jobs.length);
  assert.equal(delivered.length, 3);
  const next = await planner.createNotificationJobs({ tours: [{ ...tour, id: "next-tour" }] }, users, 2000);
  assert.equal((await dispatcher().dispatchNotificationJobs(next)).sent, 5, "New tour receipts must remain independent");
} finally {
  if (previous === undefined) delete process.env.TOUR_RESULTS_NOTIFICATIONS_ENABLED; else process.env.TOUR_RESULTS_NOTIFICATIONS_ENABLED = previous;
  await workspace.close();
}
console.log("Top-three recipients, second-place ties, blocked exclusions, contact privacy and legacy receipt migration self-test passed");
