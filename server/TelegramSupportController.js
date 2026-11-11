export class TelegramSupportController {
  constructor({ feedbackController, fallbackLinkController, applicationLaunchController, adminBrowserAccessController }) {
    Object.assign(this, { feedbackController, fallbackLinkController, applicationLaunchController, adminBrowserAccessController });
  }

  async createReply(update) {
    const reply = await this.adminBrowserAccessController?.createReply(update) || await this.applicationLaunchController?.createReply(update) || await this.fallbackLinkController.createReply(update);
    if (reply) { this.feedbackController.stateStore?.clearState(update.message?.chat?.id); return reply; }
    return this.feedbackController.createReply(update);
  }
}
