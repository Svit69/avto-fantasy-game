import { MonthlyStandingsReportService } from "./MonthlyStandingsReportService.js";
import { StandingsPageFactory } from "./StandingsPageFactory.js";
import { CompetitionGroupPolicy } from "./CompetitionGroupPolicy.js";

export class StandingsController {
  constructor(options) {
    Object.assign(this, { jsonResponder: options.jsonResponder, profileResolver: options.profileResolver, userRepository: options.userRepository,
      reports: options.reports || new MonthlyStandingsReportService(options) });
  }

  async handleRequest(request, response) {
    if (request.method !== "GET") return this.jsonResponder.sendJson(response, 405, { error: "method_not_allowed" });
    const profile = await this.profileResolver.resolveProfile(request);
    if (!profile) return this.jsonResponder.sendJson(response, 401, { error: "invalid_init_data" });
    const params = new URL(request.url, `http://${request.headers.host}`).searchParams;
    const month = params.get("month") || "Сентябрь";
    const user = await this.userRepository?.findUserById(profile.id) || { id: profile.id };
    const scope = new CompetitionGroupPolicy().resolveScope(user, params.get("scope"));
    const report = await this.reports.loadMonthlyReport(month, scope);
    const standings = new StandingsPageFactory().createResponse(report, profile.id, params);
    if (new CompetitionGroupPolicy().resolveGroup(user) === "staff") Object.assign(standings, { scope, availableScopes: ["staff", "all"] });
    return this.jsonResponder.sendJson(response, 200, { ok: true, standings });
  }
}
