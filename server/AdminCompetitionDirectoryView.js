export class AdminCompetitionDirectoryView {
  message(chatId, text, rows = []) { return { method: "sendMessage", chat_id: chatId, text, reply_markup: { inline_keyboard: [...rows, [{ text: "В админ-меню", callback_data: "admin:menu" }]] } }; }
  groupName(group) { return { public: "Основной зачёт", staff: "Сотрудники", all: "Общая проверочная таблица" }[group]; }
  renderMenu(chatId) {
    return this.message(chatId, "Участники и таблицы\nПоиск по Telegram ID: /participant 123456789", [
      [{ text: "Участники основного зачёта", callback_data: "admin:competition_users:public:0" }], [{ text: "Сотрудники", callback_data: "admin:competition_users:staff:0" }],
      ...["public", "staff", "all"].map((group) => [{ text: `Таблица · ${this.groupName(group)}`, callback_data: `admin:competition_tours:${group}` }])]);
  }
  renderUsers(chatId, users, group, requestedPage = 0) {
    const pages = Math.max(1, Math.ceil(users.length / 8)), page = Math.min(Math.max(0, requestedPage), pages - 1);
    const rows = users.slice(page * 8, page * 8 + 8).map((user) => [{ text: `${user.name.slice(0, 40)} · ${user.id}`, callback_data: `admin:competition_user:${user.id}` }]);
    const navigation = [];
    if (page) navigation.push({ text: "Назад", callback_data: `admin:competition_users:${group}:${page - 1}` });
    if (page + 1 < pages) navigation.push({ text: "Дальше", callback_data: `admin:competition_users:${group}:${page + 1}` });
    if (navigation.length) rows.push(navigation);
    rows.push([{ text: "К разделу", callback_data: "admin:competition" }]);
    return this.message(chatId, `${this.groupName(group)} · ${users.length} участников\nСтраница ${page + 1}/${pages}`, rows);
  }
  renderUser(chatId, user, group, administrator) {
    const target = group === "public" ? "staff" : "public";
    return this.message(chatId, `${user.name}\nID: ${user.id}\nЗачёт: ${this.groupName(group)}${administrator ? "\nАдминистратор участвует только среди сотрудников." : ""}`,
      [...(administrator ? [] : [[{ text: `Перевести · ${this.groupName(target)}`, callback_data: `admin:competition_move:${user.id}:${target}` }]]), [{ text: "К участникам", callback_data: `admin:competition_users:${group}:0` }]]);
  }
  renderTransfer(chatId, user, target, expected) {
    return this.message(chatId, `${user.name}\nПеревести в «${this.groupName(target)}»?`, [[{ text: "Подтвердить", callback_data: `admin:competition_apply:${user.id}:${target}:${expected}` }], [{ text: "Отмена", callback_data: `admin:competition_user:${user.id}` }]]);
  }
}
