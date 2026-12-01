import { CompetitionGroupPolicy } from "./CompetitionGroupPolicy.js";
import { ApplicationDataRevision } from "./ApplicationDataRevision.js";
export class CompetitionMembershipService {
  constructor(userRepository, logger, policy = new CompetitionGroupPolicy(), revision = new ApplicationDataRevision()) { Object.assign(this, { userRepository, logger, policy, revision }); }
  async transferUser(userId, group, expectedGroup, actorId) {
    this.policy.validateGroup(group); this.policy.validateGroup(expectedGroup);
    if (!this.policy.isAdministrator(actorId)) throw Object.assign(Error("access_denied"), { statusCode: 403 });
    if (this.policy.isAdministrator(userId) && group !== "staff") throw Object.assign(Error("administrator_staff_only"), { statusCode: 403 });
    const user = await this.userRepository.updateCompetitionGroup(userId, group, expectedGroup);
    if (!user) return null;
    await this.revision.invalidateReports();
    this.logger?.info("competition_group_changed", { actorId: String(actorId), userId: String(userId), group });
    return user;
  }
}
