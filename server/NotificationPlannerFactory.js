import { AuthorizedTelegramAppUrlFactory } from "./AuthorizedTelegramAppUrlFactory.js";
import { CompositeNotificationPlanner } from "./CompositeNotificationPlanner.js";
import { DailyPlayerPointsNotificationPlanner } from "./DailyPlayerPointsNotificationPlanner.js";
import { DraftNotificationMessageFactory } from "./DraftNotificationMessageFactory.js";
import { DraftNotificationPlanner } from "./DraftNotificationPlanner.js";
import { TourAvailabilityMessageFactory } from "./TourAvailabilityMessageFactory.js";
import { TourAvailabilityNotificationPlanner } from "./TourAvailabilityNotificationPlanner.js";
import { WebLoginTokenService } from "./WebLoginTokenService.js";
import { PlayerVideoNotificationPlanner } from "./PlayerVideoNotificationPlanner.js";
import { TourResultNotificationPlanner } from "./TourResultNotificationPlanner.js";

export class NotificationPlannerFactory {
  constructor(storage) { this.storage = storage; }

  createPlanner() {
    const rosterRepository = this.storage.createRosterRepository();
    const windowMs = Number(process.env.NOTIFICATION_WINDOW_MS || 3900000);
    return new CompositeNotificationPlanner([
      new DraftNotificationPlanner(rosterRepository, new DraftNotificationMessageFactory(), windowMs),
      this.#createTourAvailabilityPlanner(windowMs),
      this.createTourResultPlanner(),
      new PlayerVideoNotificationPlanner({ rosterRepository, playerCatalogRepository: this.storage.createPlayerCatalogRepository() }),
      new DailyPlayerPointsNotificationPlanner({ rosterRepository, windowMs: Number(process.env.DAILY_POINTS_WINDOW_MS || 86400000),
        matchDataRepository: this.storage.createMatchDataRepository(),
        playerCatalogRepository: this.storage.createPlayerCatalogRepository() }),
    ]);
  }
  createTourResultPlanner() {
    return new TourResultNotificationPlanner({ rosterRepository: this.storage.createRosterRepository(),
      playerCatalogRepository: this.storage.createPlayerCatalogRepository(), matchDataRepository: this.storage.createMatchDataRepository() });
  }
  createReminderPlanner() {
    return new DraftNotificationPlanner(this.storage.createRosterRepository(), new DraftNotificationMessageFactory(), Number(process.env.NOTIFICATION_WINDOW_MS || 3900000));
  }

  #createTourAvailabilityPlanner(windowMs) {
    return new TourAvailabilityNotificationPlanner({ windowMs,
      messageFactory: new TourAvailabilityMessageFactory(),
      appUrlFactory: new AuthorizedTelegramAppUrlFactory(new WebLoginTokenService(process.env.TELEGRAM_BOT_TOKEN)),
      appUrl: process.env.TELEGRAM_WEB_APP_URL || "http://localhost:3000" });
  }
}
