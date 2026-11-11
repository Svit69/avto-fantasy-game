import { TelegramApplicationLaunchView } from "./TelegramApplicationLaunchView.js";

export class TelegramMiniAppReplyService {
  constructor({ appUrl, appUrlFactory, replyFactory, botClient = null, logger = null, launchView = new TelegramApplicationLaunchView() }) {
    Object.assign(this, { appUrl, appUrlFactory, replyFactory, botClient, logger, launchView });
  }

  async createMiniAppMessage(chatId, user, refreshMenu = true) {
    if (user?.status !== "active" || String(chatId) !== String(user.id)) return this.launchView.renderPrivateChatRequired(chatId);
    const url = this.appUrlFactory.createAuthorizedAppUrl(this.appUrl, user);
    if (this.botClient && refreshMenu) {
      const { method, ...payload } = this.replyFactory.createMiniAppMessage(chatId, this.appUrl);
      try { await this.botClient.callJson(method, payload); }
      catch (error) { this.logger?.warn("telegram_menu_refresh_failed", { errorName: error.name }); }
    }
    return this.launchView.renderLaunchMessage(chatId, this.appUrl, url);
  }
}
