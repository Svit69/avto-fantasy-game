import assert from "node:assert/strict";
import { TourResultSnapshotService } from "./TourResultSnapshotService.js";
import { TourResultNotificationPlanner } from "./TourResultNotificationPlanner.js";
import { createTourResultTestScenario } from "./tour-result-test-scenario.js";
const previous = process.env.TELEGRAM_ADMIN_IDS; process.env.TELEGRAM_ADMIN_IDS = "1";
try {
  const scenario = createTourResultTestScenario(); scenario.users[1].competitionGroup = "staff"; scenario.database.playerStats[0].fantasyPoints = 50;
  for (const id of ["5", "6"]) {
    scenario.users.push({ id, name: `User ${id}`, status: "active" });
    scenario.rosters.push({ userId: id, month: scenario.tour.month, slots: [{ playerId: id === "5" ? "p2" : "p1" }] });
  }
  let saved; const stateStore = { async readTourState() { return saved; }, async writeTourState(id, state) { saved = state; }, async readActivationTime() { return scenario.end - 1; } };
  const service = new TourResultSnapshotService({ ...scenario.repositories, stateStore, settleMs: 100 });
  assert.equal((await service.readFinalResult(scenario.tour, scenario.calendar, scenario.users, scenario.end)).phase, "settling");
  scenario.users.find((user) => user.id === "5").competitionGroup = "staff";
  assert.equal((await service.readFinalResult(scenario.tour, scenario.calendar, scenario.users, scenario.end + 100)).phase, "settling");
  scenario.users.find((user) => user.id === "5").competitionGroup = "public";
  await service.readFinalResult(scenario.tour, scenario.calendar, scenario.users, scenario.end + 200);
  const result = await service.readFinalResult(scenario.tour, scenario.calendar, scenario.users, scenario.end + 300);
  assert.equal(result.phase, "final");
  assert.deepEqual(result.leaders.map(({ userId, place }) => [userId, place]), [["6", 1], ["5", 2], ["3", 3]]);
  const planner = new TourResultNotificationPlanner({ service, adminIds: ["1"] });
  const jobs = await planner.createNotificationJobs(scenario.calendar, scenario.users, scenario.end + 400);
  assert.deepEqual(jobs.filter((job) => job.key.endsWith(":winner")).map((job) => job.userId), ["6", "5", "3"]);
  assert.ok(jobs.some((job) => job.userId === "1" && job.key.includes(":admin:top3:")));
  assert.equal(await service.readFinalResult(scenario.tour, scenario.calendar, scenario.users, scenario.end + 500), result);
  const legacy = { ...result, leaders: [...result.leaders, { userId: "1", name: "Admin", place: 1, points: 99 }, { userId: "2", name: "Employee", place: 2, points: 90 }] };
  const oldPlanner = new TourResultNotificationPlanner({ service: { stateStore, async readFinalResult() { return legacy; } }, adminIds: [] });
  const legacyJobs = await oldPlanner.createNotificationJobs(scenario.calendar, scenario.users, scenario.end + 600);
  assert.ok(legacyJobs.every((job) => !["1", "2"].includes(job.userId)));
  console.log("Competition public-only top-three awards, administrator exclusion, stability reset and frozen historical results self-test passed");
} finally { if (previous === undefined) delete process.env.TELEGRAM_ADMIN_IDS; else process.env.TELEGRAM_ADMIN_IDS = previous; }
