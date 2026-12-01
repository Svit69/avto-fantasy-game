export class StandingsScopeView {
  render(standings) {
    if (!standings.availableScopes?.includes("all")) return "";
    return `<nav class="standings-scopes" aria-label="Выбор таблицы">${[["staff", "Сотрудники"], ["all", "Общая"]].map(([scope, title]) =>
      `<button type="button" data-standings-scope="${scope}" aria-pressed="${standings.scope === scope}">${title}</button>`).join("")}</nav>`;
  }
}
