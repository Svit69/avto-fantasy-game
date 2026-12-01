import { CompetitionGroupPolicy } from "./CompetitionGroupPolicy.js";
import { CompetitionMembershipService } from "./CompetitionMembershipService.js";
import { AdminCompetitionDirectoryView } from "./AdminCompetitionDirectoryView.js";
import { AdminCompetitionTableController } from "./AdminCompetitionTableController.js";
export class AdminCompetitionController {
  constructor({ userRepository, calendarRepository, reports, logger, policy = new CompetitionGroupPolicy() }) {
    Object.assign(this, { userRepository, policy, view: new AdminCompetitionDirectoryView() });
    this.membership = new CompetitionMembershipService(userRepository, logger, policy);
    this.tables = new AdminCompetitionTableController(calendarRepository, reports, this.view);
  }
  async executeRoute(source) {
    const { route, chatId, userId } = source;
    if (!this.policy.isAdministrator(userId) || String(chatId) !== String(userId)) return this.view.message(chatId, "Доступно только администратору в личном чате с ботом.");
    if (route.type === "competition") return this.view.renderMenu(chatId);
    if (["competition_tours", "competition_table"].includes(route.type)) return this.tables.executeRoute(source);
    if (route.type === "competition_users") {
      if (!["public", "staff"].includes(route.playerId) || !/^\d{1,6}$/.test(route.value || "0")) return this.view.message(chatId, "Список не найден.");
      const users = (await this.userRepository.listUsers()).filter((user) => this.policy.resolveGroup(user) === route.playerId);
      return this.view.renderUsers(chatId, users, route.playerId, Number(route.value || 0));
    }
    if (!/^[1-9]\d{0,19}$/.test(route.playerId || "")) return this.view.message(chatId, "Укажите Telegram ID: /participant 123456789");
    const user = await this.userRepository.findUserById(route.playerId);
    if (!user) return this.view.message(chatId, "Пользователь не найден.");
    const group = this.policy.resolveGroup(user), administrator = this.policy.isAdministrator(user.id);
    if (route.type === "competition_user") return this.view.renderUser(chatId, user, group, administrator);
    const [target, expected] = String(route.value || "").split(":");
    if (!["public", "staff"].includes(target)) return this.view.message(chatId, "Неизвестный зачёт.");
    if (administrator && target !== "staff") return this.view.message(chatId, "Администратор не может участвовать в основном зачёте.");
    if (route.type === "competition_move") return this.view.renderTransfer(chatId, user, target, group);
    if (route.type !== "competition_apply" || !["public", "staff"].includes(expected)) return this.view.message(chatId, "Операция не найдена.");
    try {
      const updated = await this.membership.transferUser(user.id, target, expected, userId);
      return updated ? this.view.renderUser(chatId, updated, this.policy.resolveGroup(updated), administrator) : this.view.message(chatId, "Пользователь не найден.");
    } catch (error) {
      if (error.statusCode === 409) return this.view.message(chatId, "Зачёт уже изменился. Откройте карточку пользователя заново.");
      throw error;
    }
  }
}
