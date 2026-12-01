import { VideoNoteNotificationDelivery } from "./VideoNoteNotificationDelivery.js";
import { TextNotificationDelivery } from "./TextNotificationDelivery.js";
export class DraftNotificationDispatcher {
  constructor(botClient, sentRepository, logger, rateLimiter, batchSize = 500, maxBatchDurationMs = 60000) {
    Object.assign(this, { botClient, sentRepository, logger, rateLimiter, batchSize, maxBatchDurationMs });
    this.videoDelivery = new VideoNoteNotificationDelivery(botClient, logger);
    this.textDelivery = new TextNotificationDelivery(botClient, sentRepository, logger);
  }

  async dispatchNotificationJobs(jobs) {
    const metrics = { planned: jobs.length, skipped: 0, attempted: 0, sent: 0, failed: 0, limited: 0 };
    const stopAt = Date.now() + this.maxBatchDurationMs;
    for (const job of jobs) {
      try { await this.#dispatchWithinBatch(job, metrics, stopAt); }
      catch (error) { metrics.failed += 1; this.logger.warn("draft_notification_failed", { userId: job.userId, key: job.key, errorMessage: error.message }); }
    }
    return metrics;
  }

  async #dispatchWithinBatch(job, metrics, stopAt) {
    if (job.videoNote && !await this.videoDelivery.isDeliveryPending(job)) { metrics.skipped += 1; return; }
    if (!job.videoNote && !await this.textDelivery.isDeliveryPending(job)) { metrics.skipped += 1; return; }
    if (metrics.attempted >= this.batchSize || Date.now() >= stopAt) { metrics.limited += 1; return; }
    if (await this.sentRepository.hasNotificationBeenSent(job.userId, job.key)) { metrics.skipped += 1; return; }
    metrics.attempted += 1;
    await this.rateLimiter.waitForNextDeliverySlot();
    if (job.isPending && !await job.isPending()) { metrics.skipped += 1; return; }
    if (job.videoNote) { metrics[await this.videoDelivery.deliver(job)] += 1; return; }
    metrics[await this.textDelivery.deliver(job)] += 1;
  }
}
