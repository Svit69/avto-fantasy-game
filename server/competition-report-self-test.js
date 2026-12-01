import assert from "node:assert/strict";
import { SyntheticLoadFixture } from "./SyntheticLoadFixture.js";
import { MonthlyStandingsReportService } from "./MonthlyStandingsReportService.js";
import { RevisionedReportCache } from "./RevisionedReportCache.js";
import { CompetitionStandingsCalculator } from "./CompetitionStandingsCalculator.js";
import { CompetitionGroupPolicy } from "./CompetitionGroupPolicy.js";
const data = new SyntheticLoadFixture().createData(20); let revision = 0; let reads = 0;
data.users[1].competitionGroup = "staff";
const reports = new MonthlyStandingsReportService({
  calculator: new CompetitionStandingsCalculator(new CompetitionGroupPolicy(["1"])),
  cache: new RevisionedReportCache({ revision: { async readRevision() { return revision; } } }),
  userRepository: { async listUsers() { reads++; return data.users; } }, rosterRepository: { async listRosters() { return data.rosters; } },
  playerCatalogRepository: { async listPlayers() { return data.players; } }, calendarRepository: { async listCalendar() { return data.calendar; } },
  matchDataRepository: { async readDatabase() { return data.database; } } });
const [main, staff, all] = await Promise.all(["public", "staff", "all"].map((scope) => reports.loadMonthlyReport(data.month, scope)));
assert.equal(reads, 1); assert.equal(reports.builds, 1);
assert.equal(main.entries.length, 18); assert.equal(staff.entries.length, 2); assert.equal(all.entries.length, 20);
assert.notEqual(main.version, staff.version); assert.notEqual(all.version, main.version);
data.users[2].competitionGroup = "staff"; revision++;
const changed = await reports.loadMonthlyReport(data.month);
assert.equal(reads, 2); assert.equal(changed.entries.length, 17); assert.notEqual(main.version, changed.version);
assert.equal((await reports.loadMonthlyReport(data.month, "staff")).entries.length, 3);
await assert.rejects(() => reports.loadMonthlyReport(data.month, "invalid"), { statusCode: 400 });
console.log("Competition shared data build, isolated cache versions and membership invalidation self-test passed");
