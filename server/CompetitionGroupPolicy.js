import { AdminAccessPolicy } from "./AdminAccessPolicy.js";
export class CompetitionGroupPolicy {
  constructor(adminIds = (process.env.TELEGRAM_ADMIN_IDS || "").split(",")) { this.admins = new AdminAccessPolicy(adminIds); }
  isAdministrator(userId) { return this.admins.canManageBot(userId); }
  resolveGroup(user) { return this.isAdministrator(user.id) || user.competitionGroup === "staff" ? "staff" : "public"; }
  validateGroup(group) { if (!["public", "staff"].includes(group)) throw Object.assign(Error("invalid_competition_group"), { statusCode: 400 }); return group; }
  resolveScope(user, requested) {
    const own = this.resolveGroup(user);
    if (!requested) return own;
    if (!["public", "staff", "all"].includes(requested)) throw Object.assign(Error("invalid_standings_scope"), { statusCode: 400 });
    if (requested !== own && !(own === "staff" && requested === "all") && !this.isAdministrator(user.id)) throw Object.assign(Error("standings_scope_forbidden"), { statusCode: 403 });
    return requested;
  }
}
