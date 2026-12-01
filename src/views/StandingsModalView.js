import { StandingsScopeView } from "./StandingsScopeView.js";
export class StandingsModalView {
  renderLoading(month) { return this.#renderStatus(month, '<span role="status">Загрузка таблицы…</span>'); }
  renderError(month) { return this.#renderStatus(month, '<b role="alert">Не удалось загрузить таблицу</b><button type="button" data-retry-standings>Повторить</button>'); }
  #renderStatus(month, content) {
    return `<div class="standings-scrim" data-close-standings></div><section class="standings-modal" role="dialog" aria-modal="true" aria-label="Таблица менеджеров">
      <header><button type="button" data-close-standings aria-label="Закрыть">×</button><span>${month}</span><h2>Таблица</h2></header><div class="standings-empty">${content}</div></section>`;
  }
  render(standings) {
    return `<div class="standings-scrim" data-close-standings></div>
      <section class="standings-modal" role="dialog" aria-modal="true" aria-label="Таблица менеджеров">
        <header><button type="button" data-close-standings>×</button><span>${standings.month}</span><h2>Таблица</h2></header>
        ${new StandingsScopeView().render(standings)}${this.#renderBody(standings)}
      </section>`;
  }

  #renderBody(standings) {
    if (!standings.entries.length) return `<div class="standings-empty"><b>Пока нет менеджеров</b><span>После сохранения первых составов здесь появится таблица тура.</span></div>`;
    const leaderIds = new Set(standings.leaders.map((entry) => entry.userId));
    const remainingEntries = standings.entries.filter((entry) => !leaderIds.has(entry.userId));
    return `<div class="standings-leaders">${standings.leaders.map((entry) => this.#renderCompactEntry(entry, standings.currentUser)).join("")}</div>
      ${this.#renderRemainingEntries(remainingEntries, standings.currentUser)}
      ${standings.nextOffset != null ? '<div class="standings-pagination"><button type="button" data-more-standings>Показать ещё</button></div>' : ""}`;
  }

  #renderRemainingEntries(entries, currentUser) {
    if (!entries.length) return "";
    return `<div class="standings-table">${entries.map((entry) => this.#renderTableEntry(entry, currentUser)).join("")}</div>`;
  }

  #renderCompactEntry(entry, currentUser) {
    return `<button class="standings-leader ${this.#currentClass(entry, currentUser)}" data-view-manager-roster="${entry.userId}" type="button">${this.#renderEntryContent(entry, false)}</button>`;
  }

  #renderTableEntry(entry, currentUser) {
    return `<button class="standings-row ${this.#currentClass(entry, currentUser)}" data-standing-user="${entry.userId}" data-view-manager-roster="${entry.userId}" type="button">${this.#renderEntryContent(entry, false)}</button>`;
  }

  #renderEntryContent(entry, isPinned) {
    return `<strong>${entry.place}</strong><span><b>${entry.name}</b><small>${entry.playersCount}/6 игроков</small></span><em>${entry.points} оч.</em>${isPinned ? "" : ""}`;
  }

  #currentClass(entry, currentUser) { return currentUser?.userId === entry.userId ? "is-current-user" : ""; }
}
