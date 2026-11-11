import { TelegramBrowserAccessService } from "./TelegramBrowserAccessService.js";
export class TelegramFallbackLinkController {
  constructor(options) {
    Object.assign(this, options); this.browserAccessService = options.browserAccessService || new TelegramBrowserAccessService(options);
  }

  async createReply(update) {
    if (update.callback_query?.data === "fallback_site") return this.#createCallbackReply(update.callback_query);
    if (this.#isFallbackRequest(update.message?.text)) return this.#createMessageReply(update.message);
    return null;
  }

  async #createCallbackReply(callback) {
    await this.view.answerCallback(callback.id);
    return this.#createLinkMessage(callback.message.chat.id, callback.from?.id);
  }

  #createMessageReply(message) {
    return this.#createLinkMessage(message.chat.id, message.from?.id);
  }

  async #createLinkMessage(chatId, userId) {
    if (String(chatId) !== String(userId)) return { method: "sendMessage", chat_id: chatId, text: "Для личной ссылки напишите /browser в личном чате с ботом." };
    return await this.browserAccessService.createAccessMessage(userId) || this.view.renderRegistrationRequired(chatId);
  }

  #isFallbackRequest(text = "") {
    return /^(?:не открывается приложение|\/browser(?:@\w+)?)$/iu.test(text.trim());
  }
}
