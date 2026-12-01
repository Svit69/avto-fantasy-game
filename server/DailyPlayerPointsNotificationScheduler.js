import path from "node:path";
import { ScheduledNotificationRunner } from "./ScheduledNotificationRunner.js";
import { NotificationWorkerLock } from "./NotificationWorkerLock.js";
import { ServerNotificationFactory } from "./ServerNotificationFactory.js";
export class DailyPlayerPointsNotificationScheduler extends ScheduledNotificationRunner {
  constructor({ rootDirectory, botClient, logger, lock, createWorker }) {
    super({ botClient, logger, lock: lock || new NotificationWorkerLock(path.join(rootDirectory, process.env.NOTIFICATION_LOCK_PATH || "storage/notification-worker.lock")),
      createWorker: createWorker || (() => new ServerNotificationFactory(rootDirectory, botClient, logger).createDailyPlayerPointsNotificationWorker()),
      isEnabled: () => process.env.DAILY_POINTS_NOTIFICATIONS_ENABLED !== "false", eventPrefix: "daily_points_scheduler" });
  }
}
