import { DraftNotificationWorker } from "./DraftNotificationWorker.js";
import { DailyPlayerPointsNotificationPlanner } from "./DailyPlayerPointsNotificationPlanner.js";
export class DailyPlayerPointsWorkerFactory {
  createWorker(storage, dispatcher, logger) {
    return new DraftNotificationWorker({ userRepository: storage.createUserRepository(), calendarRepository: storage.createCalendarRepository(),
      planner: new DailyPlayerPointsNotificationPlanner({ rosterRepository: storage.createRosterRepository(), playerCatalogRepository: storage.createPlayerCatalogRepository(),
        matchDataRepository: storage.createMatchDataRepository(), windowMs: Number(process.env.DAILY_POINTS_WINDOW_MS || 86400000) }), dispatcher, logger });
  }
}
