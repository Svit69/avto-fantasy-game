import { AdminAccessPolicy } from "./AdminAccessPolicy.js";

export class TelegramAdminBrowserAccessController {
  constructor({ botClient, browserAccessService, adminIds, stateStore, logger }) {
    Object.assign(this, { botClient, browserAccessService, stateStore, logger, accessPolicy: new AdminAccessPolicy(adminIds) });
  }
  async createReply(update) {
    const callback = update.callback_query;
    const isCallback = callback?.data?.startsWith("feedback:browser:");
    const isCommand = /^\/browser_for(?:@\w+)?(?:\s|$)/i.test(update.message?.text || "");
    if (!isCallback && !isCommand) return null;
    const chatId = (callback?.message || update.message)?.chat?.id;
    const adminId = callback?.from?.id || update.message?.from?.id;
    const reply = (text) => ({ method: "sendMessage", chat_id: chatId, text });
    if (callback) await this.botClient.callMethod("answerCallbackQuery", { callback_query_id: callback.id }).catch(() => {});
    if (!this.accessPolicy.canManageBot(adminId) || String(chatId) !== String(adminId)) return reply("Отправить вход пользователю может только администратор в личном чате с ботом.");
    const targetId = isCallback ? callback.data.slice("feedback:browser:".length) : update.message.text.replace(/^\/browser_for(?:@\w+)?\s*/i, "").trim();
    if (!/^[1-9]\d{0,19}$/.test(targetId)) return reply("Укажите Telegram ID пользователя: /browser_for 123456789");
    const message = await this.browserAccessService.createAccessMessage(targetId);
    if (!message) return reply("Вход не отправлен: пользователь не завершил регистрацию или доступ отключён.");
    this.stateStore?.clearState(chatId);
    try {
      const { method, ...payload } = message;
      const result = await this.botClient.callJson(method, payload);
      if (!result.ok) return reply("Не удалось отправить вход. Возможно, пользователь заблокировал бота. Попробуйте повторить позже.");
      return reply(`Пользователю ${targetId} отправлены кнопка входа в браузере и личная ссылка текстом. Авторизация привязана к его аккаунту.`);
    } catch (error) {
      this.logger?.warn("telegram_browser_link_delivery_unconfirmed", { userId: targetId, errorName: error.name });
      return reply("Доставка ссылки не подтверждена. Проверьте соединение и при необходимости отправьте её повторно.");
    }
  }
}
