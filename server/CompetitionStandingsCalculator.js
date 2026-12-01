import { StandingsCalculator } from "./StandingsCalculator.js";
import { CompetitionGroupPolicy } from "./CompetitionGroupPolicy.js";
export class CompetitionStandingsCalculator extends StandingsCalculator {
  constructor(policy = new CompetitionGroupPolicy()) { super(); this.policy = policy; }
  createMonthlyStandings(rosters, users, playerPoints, month, currentUserId, scope = "public") {
    if (!["public", "staff", "all"].includes(scope)) throw Error("invalid_standings_scope");
    const participants = users.filter((user) => scope === "all" || this.policy.resolveGroup(user) === scope).map((user) => ({ ...user, id: String(user.id) }));
    return super.createMonthlyStandings(rosters.map((roster) => ({ ...roster, userId: String(roster.userId) })), participants, playerPoints, month, currentUserId);
  }
}
