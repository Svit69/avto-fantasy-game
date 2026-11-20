export class TelegramFallbackLinkView {
  constructor(botClient) {
    this.botClient = botClient;
  }

  renderFallbackLink(chatId, url) {
    return { ...this.#message(chatId, `Вход в «Собери состав» через браузер:\n\n${url}\n\nЕсли кнопка не видна, скопируйте ссылку в адресную строку браузера. Ссылка персональная, не пересылайте её другим.`, [[{ text: "Открыть в браузере", url }]]), link_preview_options: { is_disabled: true } };
  }

  renderRegistrationRequired(chatId) {
    return this.#message(chatId, "Сначала завершите регистрацию в боте: примите политику конфиденциальности и поделитесь номером телефона.");
  }

  answerCallback(callbackId) {
    return this.botClient.callMethod("answerCallbackQuery", { callback_query_id: callbackId }).catch(() => {});
  }

  #message(chatId, text, inlineKeyboard) {
    return { method: "sendMessage", chat_id: chatId, text, reply_markup: inlineKeyboard ? { inline_keyboard: inlineKeyboard } : undefined };
  }
}
