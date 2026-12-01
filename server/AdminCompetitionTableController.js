export class AdminCompetitionTableController {
  constructor(calendarRepository, reports, view) { Object.assign(this, { calendarRepository, reports, view }); }
  async executeRoute({ route, chatId }) {
    const scope = route.playerId;
    if (!["public", "staff", "all"].includes(scope)) return this.view.message(chatId, "Неизвестная таблица.");
    const tours = (await this.calendarRepository.listCalendar()).tours;
    if (route.type === "competition_tours") return this.view.message(chatId, this.view.groupName(scope),
      tours.map((tour) => [{ text: tour.title || tour.month, callback_data: `admin:competition_table:${scope}:${tour.id}:0` }]));
    const [tourId, rawPage = "0"] = String(route.value || "").split(":");
    const tour = tours.find((tour) => tour.id === tourId);
    if (!tour || !/^\d{1,6}$/.test(rawPage)) return this.view.message(chatId, "Тур или страница не найдены.");
    const report = await this.reports.loadMonthlyReport(tour.month, scope);
    const pages = Math.max(1, Math.ceil(report.entries.length / 15)), page = Math.min(Number(rawPage), pages - 1);
    const rows = report.entries.slice(page * 15, page * 15 + 15).map((entry) => `${entry.place}. ${entry.name.slice(0, 60)} · ${entry.points} ИО\nID: ${entry.userId}`);
    const navigation = [];
    if (page) navigation.push({ text: "Назад", callback_data: `admin:competition_table:${scope}:${tour.id}:${page - 1}` });
    if (page + 1 < pages) navigation.push({ text: "Дальше", callback_data: `admin:competition_table:${scope}:${tour.id}:${page + 1}` });
    return this.view.message(chatId, `${this.view.groupName(scope)}\n${tour.title || tour.month} · ${report.entries.length} участников\nСтраница ${page + 1}/${pages}\n\n${rows.join("\n\n") || "Пока нет составов"}`,
      [...(navigation.length ? [navigation] : []), [{ text: "Выбрать тур", callback_data: `admin:competition_tours:${scope}` }]]);
  }
}
