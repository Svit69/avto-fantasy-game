import assert from "node:assert/strict";
import { CompetitionGroupPolicy } from "./CompetitionGroupPolicy.js";
import { CompetitionStandingsCalculator } from "./CompetitionStandingsCalculator.js";
import { StandingsPageFactory } from "./StandingsPageFactory.js";
const policy = new CompetitionGroupPolicy(["1"]);
const users = [{ id: 1, name: "Admin" }, { id: "2", name: "Employee", competitionGroup: "staff" },
  { id: "3", name: "Public" }, { id: "4", name: "Blocked", status: "blocked" }, { id: "5", name: "Other" }];
const rosters = users.map((user) => ({ userId: user.id, month: "test", slots: [{ playerId: String(user.id) }] }));
const points = new Map(users.map((user) => [String(user.id), 100 - Number(user.id)]));
const calculator = new CompetitionStandingsCalculator(policy);
const report = calculator.createMonthlyStandings(rosters, users, points, "test", "3");
assert.deepEqual(report.entries.map((entry) => [entry.userId, entry.place]), [["3", 1], ["5", 2]]);
assert.equal(report.currentUser.place, 1);
assert.deepEqual(calculator.createMonthlyStandings(rosters, users, points, "test", "1", "staff").entries.map((entry) => entry.userId), ["1", "2"]);
assert.equal(calculator.createMonthlyStandings(rosters, users, points, "test", "1", "all").entries.length, 4);
assert.equal(policy.resolveScope(users[0]), "staff"); assert.equal(policy.resolveScope(users[1]), "staff");
assert.equal(policy.resolveScope(users[2]), "public"); assert.equal(policy.resolveScope(users[0], "all"), "all");
assert.equal(policy.resolveScope(users[1], "all"), "all");
for (const [user, scope] of [[users[1], "public"], [users[2], "staff"], [users[2], "all"]]) {
  assert.throws(() => policy.resolveScope(user, scope), { statusCode: 403 });
}
assert.throws(() => policy.resolveScope(users[0], "unknown"), { statusCode: 400 });
const page = new StandingsPageFactory().createResponse(report, "3", new URLSearchParams("limit=1"));
assert.equal(page.totalEntries, 2); assert.equal(page.currentUser.place, 1); assert.equal(page.leaders[0].userId, "3");
assert.ok(!JSON.stringify(page).includes("competitionGroup"));
console.log("Competition independent rankings, private scopes, administrator exclusion and pagination self-test passed");
