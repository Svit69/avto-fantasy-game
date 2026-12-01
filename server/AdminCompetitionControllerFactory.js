import { AdminCompetitionController } from "./AdminCompetitionController.js";
import { MonthlyStandingsReportService } from "./MonthlyStandingsReportService.js";
export class AdminCompetitionControllerFactory {
  createController(repositories, logger) {
    return new AdminCompetitionController({ ...repositories, reports: new MonthlyStandingsReportService(repositories), logger });
  }
}
