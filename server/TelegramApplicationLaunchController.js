export class TelegramApplicationLaunchController {
  constructor({ userRepository, miniAppReplyService, registrationView }) { Object.assign(this, { userRepository, miniAppReplyService, registrationView }); }
  async createReply(update) {
    const message = update.message;
    if (!message || !/^(?:открыть приложение|\/app(?:@\w+)?)$/iu.test((message.text || "").trim())) return null;
    if (String(message.chat?.id) !== String(message.from?.id)) return { method: "sendMessage", chat_id: message.chat.id, text: "Откройте личный чат с ботом и отправьте /app." };
    const user = await this.userRepository.findUserById(message.from.id);
    return user?.status === "active" ? this.miniAppReplyService.createMiniAppMessage(message.chat.id, user, message.text.trim().startsWith("/")) : this.registrationView.renderRegistrationRequired(message.chat.id);
  }
}
