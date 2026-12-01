import { DailyFantasyBreakdownFormatter } from "./DailyFantasyBreakdownFormatter.js";

export class DailyPlayerPointsMessageFactory {
  constructor(breakdownFormatter = new DailyFantasyBreakdownFormatter()) { this.breakdownFormatter = breakdownFormatter; }

  createMessage({ playerRows, matches, rosterBefore, rosterAfter, matchDate }) {
    const rows = playerRows.sort((first, second) => second.fantasyPoints - first.fantasyPoints)
      .map((row) => this.#renderPlayerRow(row)).join("\n\n");
    const heading = /^\d{4}-\d{2}-\d{2}$/.test(matchDate || "") ? `Результаты ваших хоккеистов за ${matchDate.split("-").reverse().join(".")}:` : "Вчера сыграли ваши хоккеисты:";
    return `${heading}\n\n${rows}\n\nВаш результат в туре: <b>${rosterBefore} → ${rosterAfter} ИО</b>\n${this.#renderMatches(matches)}`;
  }

  #renderPlayerRow(row) {
    const league = row.match.league || row.player?.league || "";
    return `<b>${this.#escape(row.name)}${league ? ` · ${this.#escape(league)}` : ""}</b>\n${this.breakdownFormatter.formatBreakdown(row)}\nСреднее за тур: <b>${row.before} → ${row.after} ИО</b>`;
  }

  #renderMatches(matches) {
    const lines = matches.map((match) => `«${this.#escape(match.homeTeam)}» — «${this.#escape(match.awayTeam)}»`);
    return `${lines.length === 1 ? "Матч" : "Матчи"}: ${lines.join("; ")}`;
  }

  #escape(value) {
    return String(value || "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  }
}
