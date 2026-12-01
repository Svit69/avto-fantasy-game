import { KhlMatchDataQueryService } from "./KhlMatchDataQueryService.js";
import { MonthlyPlayerPointsCalculator } from "./MonthlyPlayerPointsCalculator.js";
import { CompetitionStandingsCalculator } from "./CompetitionStandingsCalculator.js";
import { RevisionedReportCache } from "./RevisionedReportCache.js";
import crypto from "node:crypto";

export class MonthlyStandingsReportService {
  constructor({ userRepository, rosterRepository, playerCatalogRepository, calendarRepository, matchDataRepository,
    calculator = new CompetitionStandingsCalculator(), pointsCalculator = new MonthlyPlayerPointsCalculator(), cache = new RevisionedReportCache() }) {
    Object.assign(this, { userRepository, rosterRepository, playerCatalogRepository, calendarRepository, calculator, pointsCalculator, cache,
      query: new KhlMatchDataQueryService(matchDataRepository), builds: 0 });
  }
  async loadMonthlyReport(month, scope = "public") {
    if (!["public", "staff", "all"].includes(scope)) throw Object.assign(Error("invalid_standings_scope"), { statusCode: 400 });
    return (await this.cache.loadReport(month, () => this.#createReport(month)))[scope];
  }
  async #createReport(month) {
    this.builds += 1;
    const [users, rosters, players, calendar] = await Promise.all([this.userRepository.listUsers(),
      this.rosterRepository.listRostersByMonth ? this.rosterRepository.listRostersByMonth(month) : this.rosterRepository.listRosters(),
      this.playerCatalogRepository.listPlayers(), this.calendarRepository.listCalendar()]);
    const database = await this.query.readMonthlyMatchStats(month, calendar);
    const points = this.pointsCalculator.createPlayerPointsMap(players, month, calendar, database);
    return Object.fromEntries(["public", "staff", "all"].map((scope) => {
      const report = this.calculator.createMonthlyStandings(rosters, users, points, month, "", scope);
      return [scope, { ...report, version: crypto.createHash("sha256").update(scope + JSON.stringify(report)).digest("hex") }];
    }));
  }
}
