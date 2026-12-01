import { NotificationDeliveryJournal } from "./NotificationDeliveryJournal.js";
export class TextNotificationDelivery {
  constructor(botClient, sentRepository, logger, journal = new NotificationDeliveryJournal(sentRepository)) { Object.assign(this, { botClient, sentRepository, logger, journal }); }
  async isDeliveryPending(job) {
    const state = await this.journal.read(job);
    return state?.status !== "sent" && (!state?.retryAt || state.retryAt <= Date.now());
  }
  async deliver(job) {
    const previous = await this.journal.read(job);
    let response, result;
    try {
      const payload = { chat_id: job.userId, text: job.text };
      if (job.replyMarkup) payload.reply_markup = job.replyMarkup;
      if (job.parseMode) payload.parse_mode = job.parseMode;
      response = await this.botClient.callMethod("sendMessage", payload);
      result = await response.json();
    } catch (error) { return this.#reject(job, previous, response?.status || 0, error.name || "transport_error"); }
    if (!response.ok || result?.ok !== true) return this.#reject(job, previous, result?.error_code || response.status || 0, result?.description || "invalid_telegram_response", result?.parameters?.retry_after);
    await this.journal.write(job, { status: "sent", messageId: result.result?.message_id });
    await this.sentRepository.markNotificationAsSent(job.userId, job.key);
    this.logger.info("draft_notification_sent", { userId: job.userId, key: job.key });
    return "sent";
  }
  async #reject(job, previous, errorCode, description, retryAfter) {
    const attempts = (previous?.attempts || 0) + 1;
    const delay = errorCode === 429 ? Math.max(1000, Number(retryAfter || 60) * 1000)
      : [400, 403, 404].includes(errorCode) ? 3600000 : Math.min(900000, 60000 * (2 ** Math.min(attempts - 1, 4)));
    await this.journal.write(job, { status: "rejected", attempts, errorCode, description: String(description).slice(0, 300), retryAt: Date.now() + delay });
    this.logger.warn("draft_notification_rejected", { userId: job.userId, key: job.key, errorCode, description: String(description).slice(0, 300), retryAfterMs: delay });
    return "failed";
  }
}
