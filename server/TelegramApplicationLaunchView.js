export class TelegramApplicationLaunchView {
  renderLaunchMessage(chatId, appUrl, browserUrl) {
    return { method: "sendMessage", chat_id: chatId,
      text: `Выберите способ входа в «Собери состав».\n\nЕсли кнопки не отображаются, откройте личную ссылку в браузере:\n${browserUrl}\n\nНе пересылайте эту ссылку другим. Новый вход можно получить командами /app или /browser.`,
      link_preview_options: { is_disabled: true }, reply_markup: { inline_keyboard: [
        [{ text: "Открыть в Telegram", web_app: { url: appUrl } }],
        [{ text: "Открыть в браузере", url: browserUrl }]
      ] } };
  }
  renderPrivateChatRequired(chatId) { return { method: "sendMessage", chat_id: chatId, text: "Для входа откройте личный чат с ботом и отправьте /start." }; }
}
